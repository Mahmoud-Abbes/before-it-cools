/**
 * THE CITY PLAN
 * Each character is one square tile of the city (10 x 10 meters).
 * Change a letter, save, and the 3D city, the minimap and the road graph all follow.
 *
 *   ROADS                      NATURE               BUILDINGS
 *   #  road                    .  grass             b  city building
 *   -  road with speed bump    t  forest            h  house
 *   =  bridge over the river   p  park              w  windmill
 *   !  road with a gate        o  fountain          v  villa garden
 *   @  road, player start      f  wheat field       V  villa entrance (next to a road)
 *                              ~  river
 *                              m  mountain          other capital letters: shops (see shops.ts)
 *
 * The top of the text is the north of the city.
 */
const CITY_PLAN = [
  'mmmmmmmmmmmmmmmmmmmmmmmmmmmmmm',
  'mtttt.ffhtttfffhttth#htttttttm',
  'mt.ffffw.t.hfft.t.hh!hh.t.httm',
  'm..h######################t.tm',
  'mttf#Mfht.t.wff#ttt.t.ttt#h.tm',
  'mt.f#fft...tfff#.tth.t..t#ttmm',
  'mtt.#.tt.tt..t.#t..tt.tt.#.ttm',
  '~~~~=~~~~~~~~~~=~~~~~~~~~=~~~~',
  'mppp#pppppppppp#ppppppppp#pppm',
  'm############################m',
  'mbbK#bbbbD#Fbbb#bbbG#Tppp#bbbm',
  'mbbb#bbbbb#bbbb#bbbb#popp#bbbm',
  'm######-####################-m',
  'mhhb#bbbbR#bbbb-bbbb#bbbb#vvvm',
  'mhhb#bbbbb#bbbP#Bbbb#Lbbb#vVvm',
  'm##############@#############m',
  'mhhh#hvvvh#bbbC#Sbbb#hvvv#vVvm',
  'mhhh#hvVvh#bbbb#bbbb#hvVv#vvvm',
  'm############################m',
  'mmmmmmmmmmmmmmmmmmmmmmmmmmmmmm',
];

/** Width of one tile, in 3D units (1 unit = 1 meter). */
export const TILE_SIZE = 10;
export const COLUMNS = CITY_PLAN[0].length;
export const ROWS = CITY_PLAN.length;

/** One square of the city. x and z are the position of its center in the 3D world. */
export interface Tile {
  letter: string;
  column: number;
  row: number;
  x: number;
  z: number;
}

/** All the tiles in one simple list. */
export const tiles: Tile[] = [];

for (let row = 0; row < ROWS; row++) {
  for (let column = 0; column < COLUMNS; column++) {
    tiles.push({
      letter: CITY_PLAN[row][column],
      column,
      row,
      // The middle of the city is the point (0, 0).
      x: (column - (COLUMNS - 1) / 2) * TILE_SIZE,
      z: (row - (ROWS - 1) / 2) * TILE_SIZE,
    });
  }
}

/** Finds the first tile with this letter, for example findTile('P') for the pizzeria. */
export function findTile(letter: string): Tile {
  const tile = tiles.find((t) => t.letter === letter);
  if (!tile) throw new Error(`The city plan has no "${letter}" tile`);
  return tile;
}

export function isRoad(tile: Tile | undefined): boolean {
  return tile !== undefined && '#-=!@'.includes(tile.letter);
}

/**
 * The 4 tiles around a tile, always in the order: north, west, south, east.
 * A neighbour is `undefined` when it would be outside of the city.
 */
export function getNeighbours(tile: Tile): (Tile | undefined)[] {
  const tileAt = (column: number, row: number) =>
    tiles.find((t) => t.column === column && t.row === row);

  return [
    tileAt(tile.column, tile.row - 1), // north
    tileAt(tile.column - 1, tile.row), // west
    tileAt(tile.column, tile.row + 1), // south
    tileAt(tile.column + 1, tile.row), // east
  ];
}
