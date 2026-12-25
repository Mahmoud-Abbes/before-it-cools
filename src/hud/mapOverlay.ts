import type { MapNode } from '../map/graph';
import { getEdges, getHouses, getNodes, getStores } from '../map/location.data';

/**
 * THE MAP OVERLAY
 * What minimap.ts draws on top of the city picture, on the small map and on the big map:
 *   - the road graph: all the nodes and the edges
 *   - the doors: all the stores and the houses, each with a dashed line to its road node
 *   - the last click, and the closest node to it
 * All the positions come from location.data.ts, in meters.
 */
const GRAPH_COLOR = '#2b1d2f';
const STORE_COLOR = '#cf4a17';
const HOUSE_COLOR = '#1f6f9f';
const VILLA_COLOR = '#8e44ad';
const SELECTION_COLOR = '#e6007e';

/** A position on the ground, in meters. */
interface Point {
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
const nodeDots = dotsOn(nodes, 1.5);
const doorDots = [
  { color: STORE_COLOR, dots: dotsOn(stores, 2) },
  { color: HOUSE_COLOR, dots: dotsOn(houses.filter((house) => house.kind === 'house'), 2) },
  { color: VILLA_COLOR, dots: dotsOn(houses.filter((house) => house.kind === 'villa'), 2) },
];

// --- 2. The click -------------------------------------------------------------------------------

/** The last click on the map and the closest node to it. null before the first click. */
let selection: { click: Point; node: MapNode } | null = null;

/** Looks at every node and keeps the one with the smallest distance to the point (x, z). */
export function findClosestNode(x: number, z: number): MapNode {
  const distanceTo = (node: MapNode) => Math.hypot(node.x - x, node.z - z);
  return nodes.reduce((best, node) => (distanceTo(node) < distanceTo(best) ? node : best));
}

/** Called by minimap.ts when the player clicks on the map. x and z are in meters. */
export function selectClosestNode(x: number, z: number): void {
  selection = { click: { x, z }, node: findClosestNode(x, z) };
}

// --- 3. The drawing: called once per frame by minimap.ts --------------------------------------------

/** The pen must already work in meters. `rotation` is the angle of the map, to keep the text upright. */
export function drawMapOverlay(pen: CanvasRenderingContext2D, rotation: number): void {
  pen.save();

  // The graph.
  pen.strokeStyle = GRAPH_COLOR;
  pen.fillStyle = GRAPH_COLOR;
  pen.lineWidth = 0.7;
  pen.stroke(edgeLines);
  pen.fill(nodeDots);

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

  if (selection) drawSelection(pen, rotation, selection.click, selection.node);
  pen.restore();
}

/** A small disc on the click, a line to the closest node, a ring around this node, and its id. */
function drawSelection(pen: CanvasRenderingContext2D, rotation: number, click: Point, node: MapNode): void {
  pen.strokeStyle = SELECTION_COLOR;
  pen.fillStyle = SELECTION_COLOR;
  pen.lineWidth = 1;
  pen.stroke(linesBetween([{ from: click, to: node }]));
  pen.fill(dotsOn([click], 1.3));
  pen.lineWidth = 1.4;
  pen.stroke(dotsOn([node], 3.5));

  // The id goes on the other side of the node, so it never hides the line.
  const clickIsAbove = (click.x - node.x) * Math.sin(rotation) + (click.z - node.z) * Math.cos(rotation) < 0;
  const textHeight = clickIsAbove ? 11 : -6;
  pen.translate(node.x, node.z);
  pen.rotate(-rotation);
  pen.font = 'bold 8px sans-serif';
  pen.textAlign = 'center';
  pen.lineWidth = 2.5;
  pen.lineJoin = 'round';
  pen.strokeStyle = '#ffffff';
  pen.strokeText(node.id, 0, textHeight); // a white border, to read the text on any color
  pen.fillText(node.id, 0, textHeight);
}
