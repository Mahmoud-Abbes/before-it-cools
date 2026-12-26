import type { MapEdge, MapNode } from '../map/graph';
import { getEdges, getHouses, getNodes, getStores } from '../map/location.data';
import type { PathResult } from '../map/pathDataTypes';

/**
 * THE MAP OVERLAY
 * What minimap.ts draws on top of the city picture, on the small map and on the big map:
 *   - the road graph: a line for each edge, and a black dot for each node
 *   - the doors: all the stores and the houses, each with a dashed line to its road node
 *   - the routes: the private one (yellow) and the external one (purple), each with its waypoint
 * All the positions come from location.data.ts, in meters.
 */
const GRAPH_COLOR = '#2b1d2f';
const STORE_COLOR = '#cf4a17';
const HOUSE_COLOR = '#1f6f9f';
const VILLA_COLOR = '#8e44ad';

/** A position on the ground, in meters. */
export interface Point {
  x: number;
  z: number;
}

/**
 * What to draw. The player chooses it in the settings:
 *   - all: the full graph, with a black dot on each road node
 *   - places: the same without the black dots, so only the stores and the houses have a circle
 *   - nothing: no graph at all
 * The routes are always drawn.
 */
export type MapDetails = 'all' | 'places' | 'nothing';

/** One route to draw. `waypoint` and `table` (the answer of Dijkstra) are null when there is no routing. */
export interface Route {
  waypoint: MapNode | null;
  table: PathResult['table'] | null;
  pathColor: string;
  /** In meters. A road is 10 meters wide. */
  pathWidth: number;
  flagColor: string;
}

const stores = getStores();
const houses = getHouses();
const places = [...stores, ...houses];

// The full graph: the roads, and also the stores and the houses.
// Each door is a node, and its dashed line is an edge to the road node in front of it.
export const allNodes: readonly MapNode[] = [...getNodes(), ...places];
const nodeById = new Map(allNodes.map((node) => [node.id, node]));

const doorEdges: MapEdge[] = places.map((place) => {
  const roadNode = nodeById.get(place.nodeId)!;
  return {
    id: `e_${place.id}`,
    from: place.id,
    to: place.nodeId,
    initialCost: Math.hypot(place.x - roadNode.x, place.z - roadNode.z),
    currentElements: [],
  };
});
export const allEdges: readonly MapEdge[] = [...getEdges(), ...doorEdges];

// --- 1. The shapes ----------------------------------------------------------------------------
// The graph and the doors never change. So we prepare each shape once, and draw it again at each frame.

/** One shape with a line for each edge. */
function linesOf(edges: readonly MapEdge[]): Path2D {
  const shape = new Path2D();
  for (const edge of edges) {
    const from = nodeById.get(edge.from)!;
    const to = nodeById.get(edge.to)!;
    shape.moveTo(from.x, from.z);
    shape.lineTo(to.x, to.z);
  }
  return shape;
}

/** One shape with a small disc on each point. */
function dotsOn(points: readonly Point[], radius: number): Path2D {
  const shape = new Path2D();
  for (const { x, z } of points) {
    shape.moveTo(x + radius, z); // without this, a line would link the discs together
    shape.arc(x, z, radius, 0, Math.PI * 2);
  }
  return shape;
}

const edgeLines = linesOf(getEdges());
const roadDots = dotsOn(getNodes(), 1.5);
const doorLines = linesOf(doorEdges);
const doorDots = [
  { color: STORE_COLOR, dots: dotsOn(stores, 2) },
  { color: HOUSE_COLOR, dots: dotsOn(houses.filter((house) => house.kind === 'house'), 2) },
  { color: VILLA_COLOR, dots: dotsOn(houses.filter((house) => house.kind === 'villa'), 2) },
];

// --- 2. The closest node ------------------------------------------------------------------------

/** Looks at every node (roads, stores and houses) and keeps the one with the smallest distance to the point (x, z). */
export function findClosestNode(x: number, z: number): MapNode {
  const distanceTo = (node: MapNode) => Math.hypot(node.x - x, node.z - z);
  return allNodes.reduce((best, node) => (distanceTo(node) < distanceTo(best) ? node : best));
}

// --- 3. The drawing: called once per frame by minimap.ts --------------------------------------------

/**
 * The pen must already work in meters. `rotation` is the angle of the map, to keep the waypoint upright.
 * `routes` are drawn in the order of the list: the last one is on top.
 * `details` is the choice of the player in the settings (see MapDetails).
 */
export function drawMapOverlay(
  pen: CanvasRenderingContext2D,
  rotation: number,
  routes: Route[],
  details: MapDetails
): void {
  pen.save();

  if (details !== 'nothing') drawRoadLines(pen);
  if (details === 'all') drawRoadDots(pen);
  for (const route of routes) drawPath(pen, route);
  if (details !== 'nothing') drawDoors(pen);
  for (const route of routes) drawWaypoint(pen, rotation, route);
  pen.restore();
}

function drawRoadLines(pen: CanvasRenderingContext2D): void {
  pen.strokeStyle = GRAPH_COLOR;
  pen.lineWidth = 0.7;
  pen.stroke(edgeLines);
}

/** A black dot on each road node. */
function drawRoadDots(pen: CanvasRenderingContext2D): void {
  pen.fillStyle = GRAPH_COLOR;
  pen.fill(roadDots);
}

/** The dashed lines, then the circles of the stores and the houses. */
function drawDoors(pen: CanvasRenderingContext2D): void {
  pen.strokeStyle = GRAPH_COLOR;
  pen.lineWidth = 0.5;
  pen.setLineDash([1.2, 1]);
  pen.stroke(doorLines);
  pen.setLineDash([]);
  pen.strokeStyle = '#ffffff';
  for (const { color, dots } of doorDots) {
    pen.fillStyle = color;
    pen.fill(dots);
    pen.stroke(dots);
  }
}

/** The colored path. It is drawn backwards: from the destination, parent after parent, to the start. */
function drawPath(pen: CanvasRenderingContext2D, { waypoint, table, pathColor, pathWidth }: Route): void {
  if (!waypoint || !table) return;

  pen.beginPath();
  let id: string | null = waypoint.id;
  while (id !== null) {
    const node = nodeById.get(id)!;
    pen.lineTo(node.x, node.z);
    id = table[id].parent; // null when we are at the start
  }
  pen.lineJoin = 'round';
  pen.strokeStyle = GRAPH_COLOR;
  pen.lineWidth = pathWidth + 2;
  pen.stroke(); // a dark border, to see the color on the light roads
  pen.strokeStyle = pathColor;
  pen.lineWidth = pathWidth;
  pen.stroke();
}

/** A small flag on the destination. */
function drawWaypoint(pen: CanvasRenderingContext2D, rotation: number, { waypoint, flagColor }: Route): void {
  if (!waypoint) return;

  pen.save();
  pen.translate(waypoint.x, waypoint.z);
  pen.rotate(-rotation);
  pen.beginPath();
  pen.moveTo(0, 0);
  pen.lineTo(0, -16);
  pen.lineTo(10, -12);
  pen.lineTo(0, -8);
  pen.lineJoin = 'round';
  pen.strokeStyle = '#ffffff';
  pen.lineWidth = 3.5;
  pen.stroke(); // a white border
  pen.strokeStyle = flagColor;
  pen.fillStyle = flagColor;
  pen.lineWidth = 1.5;
  pen.stroke();
  pen.fill();
  pen.restore();
}
