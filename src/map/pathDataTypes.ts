import type { MapEdge, MapNode } from './graph';

/**
 * THE TYPES OF THE PATHFINDING
 * The contract between the game (the frontend) and the algorithm:
 *   - what the algorithm receives: the map, the current location and the destination
 *   - what it gives back: a table with the distance and the parent of each node
 * This file only describes the data. There is no algorithm here.
 */

// --- What the algorithm receives -------------------------------------------------------------

/** The road graph: getNodes() and getEdges() in location.data.ts. */
export interface MapData {
  nodes: readonly MapNode[];
  edges: readonly MapEdge[];
}

/** A simple request: from one store to one client. Both locations are the `id` of a node. */
export interface SimplePathRequest {
  /** Where the path starts: the `nodeId` of the store. */
  currentLocation: string;
  /** Where the path ends: the `nodeId` of the client's house. */
  destinationLocation: string;
}

// --- What the algorithm gives back --------------------------------------------------------------

/** One column of the table: what the algorithm knows about one node. */
export interface PathStep {
  /** The cost of the best path from the current location to this node. Infinity when there is no path. */
  dist: number;
  /** The node just before this one on that path. null for the current location, or when there is no path. */
  parent: string | null;
}

/**
 * The table, with one entry per node id. For example, when the current location is A:
 *
 *   node     A   B   C   D   E   F   G   H
 *   dist     0   1   1   2   2   2   3   3
 *   parent   -   A   A   B   B   C   F   D
 *
 * To read the path to G, follow the parents back to the start: G, F, C, A. The path is A, C, F, G.
 */
export interface PathResult {
  table: Record<string, PathStep>;
}

/** The shape of the function that answers a simple request. */
export type SimplePathFind = (map: MapData, request: SimplePathRequest) => PathResult;
