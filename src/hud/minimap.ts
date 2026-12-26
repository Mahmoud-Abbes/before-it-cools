import { cameraControls } from '../camera';
import { dijkstra } from '../map/dijkstra';
import type { MapNode } from '../map/graph';
import { COLUMNS, isRoad, ROWS, TILE_SIZE, tiles } from '../map/layout';
import type { PathResult } from '../map/pathDataTypes';
import { shops } from '../map/shops';
import { player } from '../player';
import { playClick, playWaypointAdded, playWaypointRemoved } from '../sound';
import { allEdges, allNodes, drawMapOverlay, findClosestNode, type MapDetails, type Point } from './mapOverlay';

/**
 * THE MINIMAP
 * A 2D drawing of the city plan. Press M to open the big map.
 * The road graph, the doors and the private routing are drawn on top by mapOverlay.ts.
 */
const frame = document.querySelector<HTMLElement>('#minimap')!;
const canvas = frame.querySelector('canvas')!;
const pen = canvas.getContext('2d')!;

const COLORS: Record<string, string> = {
  '~': '#4aa3d8', // river
  h: '#c98d5e', // house
  v: '#b48ac7', // villa
  V: '#e9d3f2', // villa entrance
  t: '#4c8a4c', // forest
  m: '#7d8a80', // mountain
  f: '#e3c05b', // wheat field
  o: '#8fd0ee', // fountain
  '.': '#a5cc7a', // grass
  p: '#a5cc7a', // park
  w: '#a5cc7a', // windmill
};
const BUILDING_COLOR = '#8d93a1'; // city buildings and shops
const ROAD_COLOR = '#f5f1e8';

let isOpen = false;

window.addEventListener('keydown', (event) => {
  // event.key is the letter on the key, so M works on AZERTY and QWERTY keyboards.
  const isMapKey = event.key.toLowerCase() === 'm' && !event.repeat;
  const isClosingKey = event.key === 'Escape' && isOpen;
  if (!isMapKey && !isClosingKey) return;
  isOpen = !isOpen;
  frame.classList.toggle('open', isOpen); // the size is changed in style.css
  playClick();
  if (isOpen) document.exitPointerLock(); // give the cursor back
});

/** How the last frame changed meters into pixels: position, rotation and zoom of the map. */
let metersToPixels = new DOMMatrix();

// Click on the big map: do the same change backwards, from pixels to meters, then start a routing to this point.
canvas.addEventListener('click', (event) => {
  if (!isOpen) return; // the small map is only for looking
  const pixel = new DOMPoint(event.offsetX * window.devicePixelRatio, event.offsetY * window.devicePixelRatio);
  const point = metersToPixels.inverse().transformPoint(pixel);
  const destination = { x: point.x, z: point.y }; // y on the canvas is z in the city

  // A click on the waypoint that is already there removes it.
  if (isOnPrivateWaypoint(destination)) {
    cancelPrivateRouting();
    playWaypointRemoved();
  } else {
    startPrivateRouting(player.model.position, destination);
    playWaypointAdded();
  }
});

/** True when the point is on the flag of the private routing, or when its closest node is the waypoint. */
function isOnPrivateWaypoint({ x, z }: Point): boolean {
  if (!waypoint) return false;
  // The flag is drawn above its node: 10 meters wide and 16 meters high (see drawWaypoint in mapOverlay.ts).
  const isOnFlag = x > waypoint.x - 2 && x < waypoint.x + 10 && z > waypoint.z - 16 && z < waypoint.z;
  return isOnFlag || findClosestNode(x, z) === waypoint;
}

/** What the player wants to see on top of the city picture. */
let mapDetails: MapDetails = 'all';

/** Used by settings.ts. It only changes the drawing: the clicks and the routing still work. */
export function setMapDetails(details: MapDetails): void {
  mapDetails = details;
}

// --- The private routing: the player clicks on the map and follows the yellow path -----------------

let isCurrentlyRoutingPrivately = false;
/** The number that the browser gives to the next turn of the loop. We need it to stop the loop. */
let loopId = 0;

// What is on the map now. null when there is no routing.
let waypoint: MapNode | null = null;
let pathTable: PathResult['table'] | null = null;

/**
 * Shows the shortest path from the player to a point of the map, until the player arrives.
 * `playerPosition` is the position object of the player, not a copy, so it always has the live position.
 */
export function startPrivateRouting(playerPosition: Point, destinationPosition: Point): void {
  // Only one private routing at a time.
  if (isCurrentlyRoutingPrivately) cancelPrivateRouting();
  isCurrentlyRoutingPrivately = true;

  let currentPosition = findClosestNode(playerPosition.x, playerPosition.z);
  const destination = findClosestNode(destinationPosition.x, destinationPosition.z);
  waypoint = destination;

  const loop = () => {
    currentPosition = findClosestNode(playerPosition.x, playerPosition.z);
    if (currentPosition === destination) return cancelPrivateRouting(); // arrived

    const { table } = dijkstra(
      { nodes: allNodes, edges: allEdges },
      { currentLocation: currentPosition.id, destinationLocation: destination.id }
    );
    if (table[destination.id].dist === Infinity) return cancelPrivateRouting(); // no road goes there

    pathTable = table; // drawn by updateMinimap
    loopId = requestAnimationFrame(loop); // next turn at the next frame, so the game does not freeze
  };
  loop();
}

/** Stops the loop, and removes the yellow path and the waypoint. */
export function cancelPrivateRouting(): void {
  cancelAnimationFrame(loopId);
  isCurrentlyRoutingPrivately = false;
  waypoint = null;
  pathTable = null;
}

// --- The external routing: started by another file, with a purple path ------------------------------

let isCurrentlyRoutingExternally = false;
let externalLoopId = 0;
let externalWaypoint: MapNode | null = null;
let externalPathTable: PathResult['table'] | null = null;

/** Gives the answer (true or false) to the code that called startExternalRouting. */
let answerExternalRouting: (hasArrived: boolean) => void = () => {};

/**
 * The same job as the private routing, but for the other files of the game. Both can be on the map together.
 * A new external routing replaces the old one.
 * The answer is true when the player arrives. But the routing does not stop there: the waypoint stays,
 * and the path comes back if the player leaves, until cancelExternalRouting is called.
 * The answer is false when it is cancelled or replaced before the arrival, or when no road goes there.
 */
export function startExternalRouting(playerPosition: Point, destinationPosition: Point): Promise<boolean> {
  // Only one external routing at a time: the newest one has the priority.
  if (isCurrentlyRoutingExternally) cancelExternalRouting();
  isCurrentlyRoutingExternally = true;

  let currentPosition = findClosestNode(playerPosition.x, playerPosition.z);
  const destination = findClosestNode(destinationPosition.x, destinationPosition.z);
  externalWaypoint = destination;

  const loop = () => {
    currentPosition = findClosestNode(playerPosition.x, playerPosition.z);
    if (currentPosition === destination) answerExternalRouting(true); // arrived. Only the first answer counts

    const { table } = dijkstra(
      { nodes: allNodes, edges: allEdges },
      { currentLocation: currentPosition.id, destinationLocation: destination.id }
    );
    if (table[destination.id].dist === Infinity) return cancelExternalRouting(); // no road goes there

    externalPathTable = table;
    externalLoopId = requestAnimationFrame(loop);
  };

  return new Promise((resolve) => {
    answerExternalRouting = resolve;
    loop();
  });
}

/**
 * Stops the loop, and removes the purple path and its waypoint. Can be called by any file.
 * startExternalRouting also calls it when a new request comes.
 */
export function cancelExternalRouting(): void {
  cancelAnimationFrame(externalLoopId);
  isCurrentlyRoutingExternally = false;
  externalWaypoint = null;
  externalPathTable = null;
  answerExternalRouting(false); // no effect if the player has already arrived
}

// --- The picture of the city --------------------------------------------------------------------------

// The city never changes, so draw it only once on a hidden canvas (1 meter = 2 pixels).
const cityWidth = COLUMNS * TILE_SIZE;
const cityHeight = ROWS * TILE_SIZE;
const cityImage = document.createElement('canvas');
cityImage.width = cityWidth * 2;
cityImage.height = cityHeight * 2;

const cityPen = cityImage.getContext('2d')!;
cityPen.scale(2, 2);
cityPen.translate(cityWidth / 2, cityHeight / 2); // the point (0, 0) is the middle of the city
for (const tile of tiles) {
  cityPen.fillStyle = isRoad(tile) ? ROAD_COLOR : (COLORS[tile.letter] ?? BUILDING_COLOR);
  cityPen.fillRect(tile.x - TILE_SIZE / 2, tile.z - TILE_SIZE / 2, TILE_SIZE, TILE_SIZE);
}

/** Called once per frame by main.ts. */
export function updateMinimap(): void {
  // Use as many pixels as the size on the screen.
  const width = (canvas.width = canvas.clientWidth * window.devicePixelRatio);
  const height = (canvas.height = canvas.clientHeight * window.devicePixelRatio);

  // Big map: the whole city, north at the top. Small map: around the player, turns with the camera.
  const { x, z } = player.model.position;
  const center = isOpen ? { x: 0, z: 0 } : { x, z };
  const rotation = isOpen ? 0 : cameraControls.azimuthAngle;
  const zoom = isOpen ? Math.min(width / cityWidth, height / cityHeight) : width / 110;

  // After these 4 lines we can draw with city positions (in meters) instead of pixels.
  pen.translate(width / 2, height / 2);
  pen.rotate(rotation);
  pen.scale(zoom, zoom);
  pen.translate(-center.x, -center.z);
  metersToPixels = pen.getTransform(); // remembered for the clicks

  pen.drawImage(cityImage, -cityWidth / 2, -cityHeight / 2, cityWidth, cityHeight);

  for (const shop of shops) drawShop(shop.emoji, shop.tile.x, shop.tile.z, rotation);
  // The purple path is wider and under the yellow one, so we see both when they use the same road.
  const externalRoute = {
    waypoint: externalWaypoint,
    table: externalPathTable,
    pathColor: '#9b30ff',
    pathWidth: 7,
    flagColor: '#9b30ff',
  };
  const privateRoute = { waypoint, table: pathTable, pathColor: '#ffd400', pathWidth: 4, flagColor: '#e6007e' };
  drawMapOverlay(pen, rotation, [externalRoute, privateRoute], mapDetails);
  drawPlayer(x, z);
}

function drawShop(emoji: string, x: number, z: number, rotation: number): void {
  pen.save(); // remember the drawing position...
  pen.translate(x, z);
  pen.rotate(-rotation); // keep the emoji upright when the map turns
  pen.font = '11px sans-serif';
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.fillStyle = '#000000';
  pen.fillText(emoji, 0, 0);
  pen.restore(); // ...and go back to it
}

/** A small arrow that shows where the player looks. */
function drawPlayer(x: number, z: number): void {
  pen.save();
  pen.translate(x, z);
  pen.rotate(-player.heading);
  pen.scale(isOpen ? 1.5 : 1, isOpen ? 1.5 : 1);
  pen.beginPath();
  pen.moveTo(0, 5);
  pen.lineTo(3.5, -4);
  pen.lineTo(0, -2);
  pen.lineTo(-3.5, -4);
  pen.closePath();
  pen.fillStyle = '#ff4d2e';
  pen.fill();
  pen.lineWidth = 0.8;
  pen.strokeStyle = '#ffffff';
  pen.stroke();
  pen.restore();
}
