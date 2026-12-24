/**
 * THE PRIORITY QUEUE (file de priorité)
 * A list of node ids. Each one has a key (its distance), and the smallest key always comes out first.
 *
 * It is a binary heap: a tree stored in an array, where each parent has a smaller key than its children.
 * The children of the place i are at the places 2i + 1 and 2i + 2.
 * Each operation follows only one branch of the tree, so it takes about log(n) steps instead of n.
 */
export class PriorityQueue {
  private heap: string[] = [];
  private keys = new Map<string, number>();
  /** Where each id is in the heap, to find it immediately in decreaseKey. */
  private places = new Map<string, number>();

  get isEmpty(): boolean {
    return this.heap.length === 0;
  }

  insert(id: string, key: number): void {
    this.keys.set(id, key);
    this.put(id, this.heap.length);
    this.moveUp(this.heap.length - 1);
  }

  /** extraireMinClé: removes the id with the smallest key, and returns it. */
  extractMin(): string {
    const min = this.heap[0];
    if (min === undefined) throw new Error('The priority queue is empty');

    // The last id takes the first place, then goes down to its right place.
    const last = this.heap.pop()!;
    this.places.delete(min);
    if (last !== min) {
      this.put(last, 0);
      this.moveDown(0);
    }
    return min;
  }

  /** diminuerClé: gives a smaller key to an id that is in the queue. It moves towards the exit. */
  decreaseKey(id: string, key: number): void {
    const place = this.places.get(id);
    if (place === undefined) throw new Error(`"${id}" is not in the priority queue`);
    this.keys.set(id, key);
    this.moveUp(place);
  }

  private keyAt(place: number): number {
    return this.keys.get(this.heap[place])!;
  }

  private put(id: string, place: number): void {
    this.heap[place] = id;
    this.places.set(id, place);
  }

  private swap(a: number, b: number): void {
    const [idA, idB] = [this.heap[a], this.heap[b]];
    this.put(idA, b);
    this.put(idB, a);
  }

  /** While the key is smaller than the key of its parent, exchange them. */
  private moveUp(place: number): void {
    while (place > 0) {
      const parent = Math.floor((place - 1) / 2);
      if (this.keyAt(parent) <= this.keyAt(place)) return;
      this.swap(place, parent);
      place = parent;
    }
  }

  /** While a child has a smaller key, exchange with the smallest child. */
  private moveDown(place: number): void {
    while (true) {
      let smallest = place;
      for (const child of [2 * place + 1, 2 * place + 2]) {
        if (child < this.heap.length && this.keyAt(child) < this.keyAt(smallest)) smallest = child;
      }
      if (smallest === place) return;
      this.swap(place, smallest);
      place = smallest;
    }
  }
}
