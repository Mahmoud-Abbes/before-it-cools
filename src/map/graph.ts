import { getNeighbours, isRoad, tiles, TILE_SIZE, type Tile } from './layout';

/**
 * THE ROAD GRAPH (for pathfinding algorithms such as Dijkstra or A*)
 * - a NODE is one road tile
 * - an EDGE is the link between two road tiles that touch each other
 * It is built from the city plan, so it always matches the roads you see.
 */
export interface MapNode {
  id: string;
  x: number;
  z: number;
}

/** Edges work in both directions: from -> to and to -> from. */
export interface MapEdge {
  id: string;
  from: string;
  to: string;
  /** Distance in meters. */
  initialCost: number;
  /** What the rider meets on the way, for example ['speed_bump']. Can add extra cost later. */
  currentElements: string[];
}

export const nodes: MapNode[] = [];
export const edges: MapEdge[] = [];

/** For each node id, the nodes you can reach directly from it. */
export const neighboursOf = new Map<string, MapNode[]>();

// Tiles that are more than a simple road.
const ELEMENTS: Record<string, string> = { '-': 'speed_bump', '=': 'bridge', '!': 'gate' };

const nodeId = (tile: Tile) => `n_${tile.column}_${tile.row}`;
const roadTiles = tiles.filter(isRoad);

// Step 1: one node per road tile.
for (const tile of roadTiles) {
  nodes.push({ id: nodeId(tile), x: tile.x, z: tile.z });
}

// Step 2: link each node to the road tiles around it.
for (const tile of roadTiles) {
  const roadsAround = getNeighbours(tile).filter((t) => t !== undefined && isRoad(t)) as Tile[];

  neighboursOf.set(
    nodeId(tile),
    roadsAround.map((t) => nodes.find((node) => node.id === nodeId(t))!)
  );

  for (const next of roadsAround) {
    // Only look south and east, otherwise every edge would be created twice.
    if (next.row < tile.row || next.column < tile.column) continue;

    edges.push({
      id: `e_${nodeId(tile)}_${nodeId(next)}`,
      from: nodeId(tile),
      to: nodeId(next),
      initialCost: TILE_SIZE,
      currentElements: [tile, next].filter((t) => ELEMENTS[t.letter]).map((t) => ELEMENTS[t.letter]),
    });
  }
}
