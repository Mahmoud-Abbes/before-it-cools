import { cameraControls } from '../camera';
import { COLUMNS, isRoad, ROWS, TILE_SIZE, tiles } from '../map/layout';
import { shops } from '../map/shops';
import { player } from '../player';
import { drawMapOverlay, selectClosestNode } from './mapOverlay';

/**
 * THE MINIMAP
 * A 2D drawing of the city plan. Press M to open the big map.
 * The road graph, the doors and the clicked point are drawn on top by mapOverlay.ts.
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
  if (event.code !== 'KeyM' || event.repeat) return;
  isOpen = !isOpen;
  frame.classList.toggle('open', isOpen); // the size is changed in style.css
  if (isOpen) document.exitPointerLock(); // give the cursor back
});

/** How the last frame changed meters into pixels: position, rotation and zoom of the map. */
let metersToPixels = new DOMMatrix();

// Click on the map: do the same change backwards, from pixels to meters, then find the closest node.
canvas.addEventListener('click', (event) => {
  const pixel = new DOMPoint(event.offsetX * window.devicePixelRatio, event.offsetY * window.devicePixelRatio);
  const point = metersToPixels.inverse().transformPoint(pixel);
  selectClosestNode(point.x, point.y); // y on the canvas is z in the city
});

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
  drawMapOverlay(pen, rotation);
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
