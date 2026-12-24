import type { MapData, PathResult, SimplePathFind } from './pathDataTypes';
import { PriorityQueue } from './priorityQueue';

/**
 * DIJKSTRA'S ALGORITHM
 * Finds the best distance from the current location to every node of the map.
 * The names follow the version of the course:
 *   G = nodes and edges     w[u, v] = initialCost     s = currentLocation
 *   dist and pere = table   Q = queue
 */

interface Neighbour {
  id: string;
  /** w[u, v]: the cost to go from u to this neighbour. */
  cost: number;
}

/**
 * For each node, its neighbours and the cost to go there.
 * It replaces the matrix w: with 181 nodes, a matrix has 32,761 cells, and almost all of them are empty.
 */
function listNeighbours({ nodes, edges }: MapData): Map<string, Neighbour[]> {
  const neighbours = new Map<string, Neighbour[]>(nodes.map((node) => [node.id, []]));
  for (const { from, to, initialCost } of edges) {
    neighbours.get(from)!.push({ id: to, cost: initialCost });
    neighbours.get(to)!.push({ id: from, cost: initialCost }); // an edge works in both directions
  }
  return neighbours;
}

export const dijkstra: SimplePathFind = (map, { currentLocation }) => {
  const neighbours = listNeighbours(map);

  // Phase 1: we know nothing yet. Every node is infinitely far and has no parent.
  const table: PathResult['table'] = {};
  for (const node of map.nodes) table[node.id] = { dist: Infinity, parent: null };

  // Phase 2: the start is at distance 0, and all the nodes go in the queue.
  table[currentLocation].dist = 0;
  const queue = new PriorityQueue();
  for (const node of map.nodes) queue.insert(node.id, table[node.id].dist);

  while (!queue.isEmpty) {
    // Phase 3: take the closest node. Its distance is now final.
    const u = queue.extractMin();
    if (table[u].dist === Infinity) break; // the nodes that are left cannot be reached

    // Phase 4: is it shorter to reach its neighbours through u?
    for (const { id: v, cost } of neighbours.get(u)!) {
      const newDist = table[u].dist + cost;
      if (newDist < table[v].dist) {
        table[v] = { dist: newDist, parent: u };
        queue.decreaseKey(v, newDist);
      }
    }
  }

  // Phase 5: the table is complete.
  return { table };
};
