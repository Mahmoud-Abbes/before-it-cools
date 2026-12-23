import { edges as roadEdges, nodes as roadNodes, type MapEdge, type MapNode } from './graph';
import { getNeighbours, isRoad, rotationTowardsRoad, tiles, villaLandOf, type Tile } from './layout';
import { shops } from './shops';
import { VILLA_DOOR_FROM_BACK } from './villas';

/**
 * THE LOCATION DATA
 * Everything the pathfinding needs to know about the city, in 4 lists:
 *   - the nodes and the edges of the road graph
 *   - the stores, where the rider picks up the food
 *   - the houses, where the rider delivers it
 * The lists are made once, at the start, from the city plan (layout.ts).
 * Other files read them with the "get" functions at the end of this file.
 */

/** A place where the rider can go. x and z are in meters, like the nodes. */
export interface MapLocation {
  id: string;
  x: number;
  z: number;
  /** The road node in front of it: the start or the goal of a path. */
  nodeId: string;
}

export interface StoreLocation extends MapLocation {
  name: string;
}

export interface HouseLocation extends MapLocation {
  kind: 'house' | 'villa';
}

/** From the center of a tile to the front wall of the building, in meters. */
const STORE_FRONT = 3.3;
const HOUSE_FRONT = 3;
/** The door of a house is a little to the right of the middle. */
const HOUSE_DOOR_SIDE = 0.4;

// --- Small helpers ---------------------------------------------------------------------------

/** Moves from the center of a tile: `front` meters towards its road, and `side` meters to the right. */
function pointInFrontOf(tile: Tile, front: number, side = 0): { x: number; z: number } {
  const rotation = rotationTowardsRoad(tile);
  return {
    x: tile.x + Math.sin(rotation) * front + Math.cos(rotation) * side,
    z: tile.z + Math.cos(rotation) * front - Math.sin(rotation) * side,
  };
}

/** The road node that the building looks at. Without a road next to it, the closest node. */
function nodeInFrontOf(tile: Tile): string {
  const target = getNeighbours(tile).find(isRoad) ?? tile;
  const distanceTo = (node: MapNode) => Math.hypot(node.x - target.x, node.z - target.z);
  return roadNodes.reduce((best, node) => (distanceTo(node) < distanceTo(best) ? node : best)).id;
}

/** The door of the villa itself, at the end of the garden (not the gate). */
function villaDoor(entrance: Tile): { x: number; z: number } {
  const rotation = rotationTowardsRoad(entrance);
  const land = villaLandOf(entrance);
  const isNorthOrSouth = Math.abs(Math.cos(rotation)) > 0.5;
  const depth = isNorthOrSouth ? land.depth : land.width;

  // The door is straight behind the gate. First go to the middle of the land, then to the door.
  const toMiddle = (land.x - entrance.x) * Math.sin(rotation) + (land.z - entrance.z) * Math.cos(rotation);
  return pointInFrontOf(entrance, toMiddle - depth / 2 + VILLA_DOOR_FROM_BACK);
}

// --- The 4 lists ----------------------------------------------------------------------------------

const nodes: readonly MapNode[] = roadNodes;

/** The cost of each edge is `initialCost`, in meters. */
const edges: readonly MapEdge[] = roadEdges;

const stores: readonly StoreLocation[] = shops.map(({ id, name, tile }) => ({
  id,
  name,
  ...pointInFrontOf(tile, STORE_FRONT),
  nodeId: nodeInFrontOf(tile),
}));

const houses: readonly HouseLocation[] = tiles
  .filter((tile) => tile.letter === 'h' || tile.letter === 'V')
  .map((tile) => {
    const isVilla = tile.letter === 'V';
    return {
      id: `${isVilla ? 'villa' : 'house'}_${tile.column}_${tile.row}`,
      kind: isVilla ? 'villa' : 'house',
      ...(isVilla ? villaDoor(tile) : pointInFrontOf(tile, HOUSE_FRONT, HOUSE_DOOR_SIDE)),
      nodeId: nodeInFrontOf(tile),
    };
  });

// --- The getters -------------------------------------------------------------------------------------

export const getNodes = () => nodes;
export const getEdges = () => edges;
export const getStores = () => stores;
export const getHouses = () => houses;
