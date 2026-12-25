import type { MapNode } from '../map/graph';
import { getEdges, getHouses, getNodes, getStores } from '../map/location.data';
import type { PathResult } from '../map/pathDataTypes';

/**
 * THE MAP OVERLAY
 * What minimap.ts draws on top of the city picture, on the small map and on the big map:
 *   - the road graph: a line for each edge (the nodes are not drawn)
 *   - the doors: all the stores and the houses, each with a dashed line to its road node
 *   - the private routing: the yellow path and the waypoint
 * All the positions come from location.data.ts, in meters.
 */
const GRAPH_COLOR = '#2b1d2f';
const STORE_COLOR = '#cf4a17';
const HOUSE_COLOR = '#1f6f9f';
const VILLA_COLOR = '#8e44ad';
const PATH_COLOR = '#ffd400';
const WAYPOINT_COLOR = '#e6007e';

/** A position on the ground, in meters. */
export interface Point {
  x: number;
  z: number;
}

const nodes = getNodes();
const nodeById = new Map(nodes.map((node) => [node.id, node]));

// --- 1. The shapes ----------------------------------------------------------------------------
// The graph and the doors never change. So we prepare each shape once, and draw it again at each frame.

/** One shape with a line for each pair of points. */
function linesBetween(pairs: { from: Point; to: Point }[]): Path2D {
  const shape = new Path2D();
  for (const { from, to } of pairs) {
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

const stores = getStores();
const houses = getHouses();

const edgeLines = linesBetween(
  getEdges().map((edge) => ({ from: nodeById.get(edge.from)!, to: nodeById.get(edge.to)! }))
);
const doorLines = linesBetween(
  [...stores, ...houses].map((place) => ({ from: place, to: nodeById.get(place.nodeId)! }))
);
const doorDots = [
  { color: STORE_COLOR, dots: dotsOn(stores, 2) },
  { color: HOUSE_COLOR, dots: dotsOn(houses.filter((house) => house.kind === 'house'), 2) },
  { color: VILLA_COLOR, dots: dotsOn(houses.filter((house) => house.kind === 'villa'), 2) },
];

// --- 2. The closest node ------------------------------------------------------------------------

/** Looks at every node and keeps the one with the smallest distance to the point (x, z). */
export function findClosestNode(x: number, z: number): MapNode {
  const distanceTo = (node: MapNode) => Math.hypot(node.x - x, node.z - z);
  return nodes.reduce((best, node) => (distanceTo(node) < distanceTo(best) ? node : best));
}

// --- 3. The drawing: called once per frame by minimap.ts --------------------------------------------

/**
 * The pen must already work in meters. `rotation` is the angle of the map, to keep the waypoint upright.
 * `waypoint` and `table` (the answer of Dijkstra) are null when there is no routing.
 */
export function drawMapOverlay(
  pen: CanvasRenderingContext2D,
  rotation: number,
  waypoint: MapNode | null,
  table: PathResult['table'] | null
): void {
  pen.save();

  // The graph.
  pen.strokeStyle = GRAPH_COLOR;
  pen.lineWidth = 0.7;
  pen.stroke(edgeLines);

  if (waypoint && table) drawPath(pen, table, waypoint);

  // The doors.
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

  if (waypoint) drawWaypoint(pen, rotation, waypoint);
  pen.restore();
}

/** The yellow path. It is drawn backwards: from the destination, parent after parent, to the start. */
function drawPath(pen: CanvasRenderingContext2D, table: PathResult['table'], destination: MapNode): void {
  pen.beginPath();
  let id: string | null = destination.id;
  while (id !== null) {
    const node = nodeById.get(id)!;
    pen.lineTo(node.x, node.z);
    id = table[id].parent; // null when we are at the start
  }
  pen.lineJoin = 'round';
  pen.lineWidth = 6;
  pen.stroke(); // a dark border, to see the yellow on the light roads
  pen.strokeStyle = PATH_COLOR;
  pen.lineWidth = 4;
  pen.stroke();
  pen.strokeStyle = GRAPH_COLOR;
}

/** A small flag on the destination. */
function drawWaypoint(pen: CanvasRenderingContext2D, rotation: number, node: MapNode): void {
  pen.translate(node.x, node.z);
  pen.rotate(-rotation);
  pen.beginPath();
  pen.moveTo(0, 0);
  pen.lineTo(0, -16);
  pen.lineTo(10, -12);
  pen.lineTo(0, -8);
  pen.lineJoin = 'round';
  pen.lineWidth = 3.5;
  pen.stroke(); // a white border
  pen.strokeStyle = WAYPOINT_COLOR;
  pen.fillStyle = WAYPOINT_COLOR;
  pen.lineWidth = 1.5;
  pen.stroke();
  pen.fill();
}
