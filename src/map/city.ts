import * as THREE from 'three';
import { scene } from '../scene';
import { findTile, getNeighbours, isRoad, rotationTowardsRoad, tiles, TILE_SIZE, villaLandOf, type Tile } from './layout';
import { createModel } from './models';
import { createShop } from './shop-buildings';
import { shops, type Shop } from './shops';
import { createVilla, type VillaGate } from './villas';

/**
 * THE 3D CITY
 * Reads the city plan (layout.ts) tile by tile and puts the right 3D models at the right place.
 * This file runs once, when the game starts. Everything that moves afterwards is in life.ts.
 *
 * Reminder about 3D axes: x = west/east, y = down/up, z = north/south.
 */

/**
 * Invisible boxes that stop the player and the camera.
 * Testing simple boxes is much faster than testing every triangle of the beautiful models.
 */
export const solids = new THREE.Group();
solids.visible = false;
scene.add(solids);

// Objects that life.ts will animate.
export const gates: THREE.Object3D[] = [];
export const clouds: THREE.Object3D[] = [];
export const hangingBoards: THREE.Object3D[] = [];
export const neonLights: THREE.MeshBasicMaterial[] = [];
export const villaGates: (VillaGate & { center: THREE.Vector3 })[] = [];
export const windmillFans: THREE.Object3D[] = [];

const QUARTER_TURN = Math.PI / 2;

// --- Small helpers ---------------------------------------------------------------

// A "random" that gives the same city every time the game starts.
THREE.MathUtils.seededRandom(12);
const random = () => THREE.MathUtils.seededRandom();
const pickRandom = (names: string[]) => names[Math.floor(random() * names.length)];

/** Adds a 3D model to the scene. */
function place(name: string, scale: number, x: number, z: number, rotation = 0): THREE.Object3D {
  const model = createModel(name, scale);
  model.position.set(x, 0, z);
  model.rotation.y = rotation;
  scene.add(model);
  return model;
}

/**
 * Same as place(), for models that fill a whole tile (roads and city buildings).
 * In these models the street is 0.35 meter high, so push them down to have the street at height 0.
 * The sidewalk is then 0.15 meter high.
 */
function placeTile(name: string, tile: Tile, rotation = 0): void {
  place(name, TILE_SIZE / 2, tile.x, tile.z, rotation).position.y = -0.35;
}

/** Adds an invisible box that blocks the way. */
function addSolid(x: number, z: number, width: number, height: number, depth: number, rotation = 0) {
  const box = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth));
  box.position.set(x, height / 2, z);
  box.rotation.y = rotation;
  solids.add(box);
}

/** Adds a visible box with one color. */
function addBox(color: string, width: number, height: number, depth: number, x: number, y: number, z: number) {
  const box = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    new THREE.MeshStandardMaterial({ color, roughness: 1 })
  );
  box.position.set(x, y, z);
  box.castShadow = box.receiveShadow = true;
  scene.add(box);
  return box;
}

// --- Roads -------------------------------------------------------------------------

/** Chooses the road model from the number of roads around: straight, corner, T or crossroads. */
function buildRoad(tile: Tile): void {
  const roads = getNeighbours(tile).map(isRoad); // [north, west, south, east]
  const count = roads.filter(Boolean).length;

  let model = 'road_straight'; // this model goes from north to south
  let turns = roads[0] || roads[2] ? 0 : 1;

  if (count === 4) {
    model = 'road_junction';
  } else if (count === 3) {
    model = 'road_tsplit'; // this model has no exit on its west side
    turns = roads.indexOf(false) - 1;
  } else if (count === 2 && roads[0] !== roads[2]) {
    model = 'road_corner'; // this model links south and east
    const firstExit = roads.findIndex((road, side) => road && roads[(side + 1) % 4]);
    turns = firstExit - 2;
  }

  if (tile.letter === '-') {
    model = 'road_crossing';
    buildSpeedBump(tile, turns);
  }
  if (tile.letter === '!') buildGate(tile);
  if (model === 'road_straight' && tile.letter === '#') decorateRoad(tile, turns);

  placeTile(model, tile, turns * QUARTER_TURN);
}

/** True when the road continues only on two opposite sides. */
function isStraightRoad(tile: Tile): boolean {
  const [north, west, south, east] = getNeighbours(tile).map(isRoad);
  return north === south && west === east && north !== west;
}

/** Streetlights and parked cars on the side of the road. */
function decorateRoad(tile: Tile, turns: number): void {
  const side = random() < 0.5 ? 1 : -1;
  const rotation = turns * QUARTER_TURN;
  // Position on the side of the road: along x for a north-south road, along z otherwise.
  const sideX = turns === 0 ? side : 0;
  const sideZ = turns === 0 ? 0 : -side;

  // Nothing in front of a shop or a villa: we want to see the signs and to enter by the gate.
  const besideRoad = getNeighbours(tile).filter((next) => next && !isRoad(next)) as Tile[];
  if (besideRoad.some((next) => next.letter === 'V' || shops.some((shop) => shop.tile === next))) return;

  if ((tile.column + tile.row) % 3 === 0) {
    place('streetlight', 5, tile.x + sideX * 4.8, tile.z + sideZ * 4.8, rotation + (side === 1 ? 0 : Math.PI));
  }

  // No parking in a dead end or next to a crossroads: cars need space there to turn.
  const hasSpace =
    isStraightRoad(tile) && getNeighbours(tile).every((next) => !next || !isRoad(next) || isStraightRoad(next));
  const isDowntown = tile.row > 9;
  if (isDowntown && hasSpace && random() < 0.3) {
    const car = pickRandom(['car_taxi', 'car_sedan', 'car_stationwagon']);
    const carX = tile.x - sideX * 3.95;
    const carZ = tile.z - sideZ * 3.95;
    place(car, 4.5, carX, carZ, rotation).position.y = 0.27; // the origin is above the tires
    addSolid(carX, carZ, 1.9, 1.7, 4.2, rotation);
  }
}

function buildSpeedBump(tile: Tile, turns: number): void {
  // A cylinder lying on the road, mostly buried: only a small bump is visible.
  const bump = new THREE.Mesh(
    new THREE.CylinderGeometry(2, 2, 7.6, 32),
    new THREE.MeshStandardMaterial({ color: '#ffc53d', roughness: 0.8 })
  );
  bump.rotation.set(0, turns * QUARTER_TURN, QUARTER_TURN);
  bump.position.set(tile.x, -1.82, tile.z);
  bump.receiveShadow = true;
  scene.add(bump);
  solids.add(bump.clone());
}

/** A red and white barrier. It opens in life.ts when the player comes close. */
function buildGate(tile: Tile): void {
  const left = tile.x - 4.4;
  addBox('#5b6470', 0.6, 1.8, 0.6, left, 0.9, tile.z);
  addBox('#5b6470', 0.6, 1.4, 0.6, tile.x + 4.4, 0.7, tile.z);

  // The parts of the bar start at x = 0, so the bar turns around its left end like a real one.
  const bar = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const part = addBox(i % 2 === 0 ? '#e5383b' : '#ffffff', 1.45, 0.3, 0.2, 0.7 + i * 1.45, 0, 0);
    bar.add(part);
  }
  bar.position.set(left, 1.5, tile.z);
  scene.add(bar);
  gates.push(bar);
}

const BRIDGE_LENGTH = 18;
const BRIDGE_HEIGHT = 1.8;
/** The bridge is a small part of a very big cylinder: this is the radius of the cylinder. */
const BRIDGE_RADIUS = (BRIDGE_LENGTH ** 2 / 4 + BRIDGE_HEIGHT ** 2) / (2 * BRIDGE_HEIGHT);

/** The height of the road at this point: 0 everywhere, and the curve of the arch on a bridge. For the cars. */
export function roadHeightAt(x: number, z: number): number {
  const isOnBridge = (tile: Tile) =>
    tile.letter === '=' && Math.abs(x - tile.x) < TILE_SIZE / 2 && Math.abs(z - tile.z) < BRIDGE_LENGTH / 2;
  const bridge = tiles.find(isOnBridge);
  return bridge ? BRIDGE_HEIGHT - BRIDGE_RADIUS + Math.sqrt(BRIDGE_RADIUS ** 2 - (z - bridge.z) ** 2) : 0;
}

/** An arched bridge. */
function buildBridge(tile: Tile): void {
  const LENGTH = BRIDGE_LENGTH;
  const HEIGHT = BRIDGE_HEIGHT;
  const radius = BRIDGE_RADIUS;
  const angle = Math.asin(LENGTH / 2 / radius);

  const deck = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, 8, 24, 1, true, QUARTER_TURN - angle, angle * 2),
    new THREE.MeshStandardMaterial({ color: '#9a7b5f', roughness: 1, side: THREE.DoubleSide })
  );
  deck.rotation.z = QUARTER_TURN;
  deck.position.set(tile.x, HEIGHT - radius + 0.02, tile.z);
  deck.castShadow = deck.receiveShadow = true;
  scene.add(deck);
  solids.add(deck.clone());

  for (const side of [-4, 4]) {
    // Two curved rails on each side...
    for (const railHeight of [0, 0.8]) {
      const rail = new THREE.Mesh(
        new THREE.TorusGeometry(radius + railHeight, 0.16, 8, 24, angle * 2),
        new THREE.MeshStandardMaterial({ color: '#f4efe6' })
      );
      rail.rotation.set(0, QUARTER_TURN, QUARTER_TURN - angle, 'YXZ');
      rail.position.set(tile.x + side, HEIGHT - radius, tile.z);
      rail.castShadow = true;
      scene.add(rail);
    }
    // ...and an invisible wall, so the player cannot fall into the river.
    addSolid(tile.x + side, tile.z, 0.4, 4, LENGTH);
  }
}

// --- Buildings -----------------------------------------------------------------------

function buildShop(tile: Tile, shop: Shop): void {
  const rotation = rotationTowardsRoad(tile);
  const { model, solid, neons, board } = createShop(shop);
  model.position.set(tile.x, 0, tile.z);
  model.rotation.y = rotation;
  scene.add(model);
  addSolid(tile.x, tile.z, solid[0], solid[1], solid[2], rotation);
  addSolid(tile.x, tile.z, TILE_SIZE, 0.15, TILE_SIZE); // the sidewalk

  neonLights.push(...neons);
  if (board) hangingBoards.push(board);
}

/** Builds one villa on all the 'v' tiles that touch this entrance ('V'). */
function buildVilla(entrance: Tile): void {
  const { x, z, width, depth } = villaLandOf(entrance);

  // The villa is drawn with its gate on the south side. Turn it when the road is somewhere else.
  const rotation = rotationTowardsRoad(entrance);
  const roadIsNorthOrSouth = Math.abs(Math.cos(rotation)) > 0.5;
  const offset = new THREE.Vector3(entrance.x - x, 0, entrance.z - z).applyAxisAngle(new THREE.Vector3(0, 1, 0), -rotation);
  const style = villaGates.length % 2 === 0 ? 'mansion' : 'modern';
  const villa = roadIsNorthOrSouth
    ? createVilla(width, depth, offset.x, style)
    : createVilla(depth, width, offset.x, style);

  villa.model.position.set(x, 0, z);
  villa.model.rotation.y = rotation;
  scene.add(villa.model);
  for (const wall of villa.walls) {
    const position = new THREE.Vector3(wall.x, 0, wall.z).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotation);
    addSolid(x + position.x, z + position.z, ...wall.size, rotation);
  }

  villa.model.updateMatrixWorld(true);
  const { left, right } = villa.gate;
  const center = left.getWorldPosition(new THREE.Vector3()).lerp(right.getWorldPosition(new THREE.Vector3()), 0.5);
  villaGates.push({ ...villa.gate, center });
}

function buildWindmill(tile: Tile): void {
  const windmill = place('windmill', 9, tile.x, tile.z);
  windmillFans.push(windmill.getObjectByName('building_windmill_top_fan_green')!);
  addSolid(tile.x, tile.z, 5, 12, 5);
}

/**
 * A mountain is wider than its tile. It can cover the other mountains, but not the roads and the houses:
 * so we push it away from them, until its side is on the border of the tile.
 */
function buildMountain(tile: Tile): void {
  const { x, z } = tile;
  const mountain = place(pickRandom(['mountain_A', 'mountain_B', 'mountain_C']), 6 + random() * 5, x, z, random() * 6);
  addSolid(x, z, TILE_SIZE, 20, TILE_SIZE);

  // True when one of the 3 tiles on this side is not a mountain. (Outside of the city, there is only grass.)
  const mustStayFree = (stepX: number, stepZ: number) =>
    [-1, 0, 1].some((i) => {
      const column = tile.column + (stepX || i);
      const row = tile.row + (stepZ || i);
      const next = tiles.find((t) => t.column === column && t.row === row);
      return next !== undefined && next.letter !== 'm';
    });

  const { min, max } = new THREE.Box3().setFromObject(mountain, true);
  const half = TILE_SIZE / 2;
  if (mustStayFree(1, 0)) mountain.position.x -= Math.max(0, max.x - (x + half)); // east
  if (mustStayFree(-1, 0)) mountain.position.x += Math.max(0, x - half - min.x); // west
  if (mustStayFree(0, 1)) mountain.position.z -= Math.max(0, max.z - (z + half)); // south
  if (mustStayFree(0, -1)) mountain.position.z += Math.max(0, z - half - min.z); // north
}

/** Puts a tree somewhere in the tile. */
function plantTree(tile: Tile): void {
  const x = tile.x + (random() - 0.5) * 6;
  const z = tile.z + (random() - 0.5) * 6;
  place(pickRandom(['tree_A', 'tree_B']), 4 + random() * 2, x, z);
  addSolid(x, z, 0.8, 5, 0.8);
}

// --- Build every tile ------------------------------------------------------------------

for (const tile of tiles) {
  const { x, z, letter } = tile;
  const shop = shops.find((s) => s.tile === tile);

  if (letter === '=') buildBridge(tile);
  else if (isRoad(tile)) buildRoad(tile);
  else if (shop) buildShop(tile, shop);
  else if (letter === 'V') buildVilla(tile);
  else if (letter === 'v') continue; // already built with the 'V' tile
  else if (letter === 'w') buildWindmill(tile);
  else if (letter === '~') addSolid(x, z, TILE_SIZE, 2, TILE_SIZE); // no swimming!
  else if (letter === 'f') place('wheat_field', 5, x, z);
  else if (letter === 'b') {
    const rotation = rotationTowardsRoad(tile);
    const name = pickRandom(['building_B', 'building_C', 'building_D', 'building_E', 'building_F', 'building_G', 'building_H']);
    placeTile(name, tile, rotation);
    addSolid(x, z, 9.6, 14, 6.6, rotation);
    addSolid(x, z, TILE_SIZE, 0.15, TILE_SIZE); // the sidewalk
  } else if (letter === 'h') {
    const rotation = rotationTowardsRoad(tile);
    place(pickRandom(['house_A', 'house_B']), 7, x, z, rotation);
    addSolid(x, z, 5.6, 7, 6, rotation);
  } else if (letter === 't') {
    place(pickRandom(['forest_A', 'forest_B']), 5, x, z, random() * 6);
    addSolid(x, z, 7.5, 4, 7.5);
  } else if (letter === 'm') {
    buildMountain(tile);
  } else if (letter === 'o') {
    place('fountain', TILE_SIZE, x, z).position.y = -0.5;
    addSolid(x, z, 4.5, 3, 4.5);
  } else if (letter === 'p') {
    plantTree(tile);
    place('bench', 5, x + 2, z + 4, Math.PI);
    place('bush', 4, x - 3, z + 4);
  } else if (random() < 0.4) {
    plantTree(tile); // some lonely trees on the grass
  }
}

// --- Ground, river and clouds --------------------------------------------------------------

const riverZ = findTile('~').z;
const GRASS = '#86b84f';
const GROUND_SIZE = 900;

// Two big pieces of grass: one north and one south of the river.
const bank = (GROUND_SIZE + TILE_SIZE) / 2;
addBox(GRASS, GROUND_SIZE, 4, GROUND_SIZE, 0, -2.05, riverZ - bank);
addBox(GRASS, GROUND_SIZE, 4, GROUND_SIZE, 0, -2.05, riverZ + bank);

const water = new THREE.Mesh(
  new THREE.PlaneGeometry(GROUND_SIZE, TILE_SIZE),
  new THREE.MeshStandardMaterial({ color: '#3fa7d6', roughness: 0.15, metalness: 0.1 })
);
water.rotation.x = -QUARTER_TURN; // planes are vertical by default, so lay it down
water.position.set(0, -0.7, riverZ);
water.receiveShadow = true;
scene.add(water);

// The invisible floor that keeps the player from falling.
const floor = new THREE.Mesh(new THREE.BoxGeometry(GROUND_SIZE, 2, GROUND_SIZE));
floor.position.y = -1;
solids.add(floor);

for (let i = 0; i < 16; i++) {
  const cloud = place('cloud', 6 + random() * 6, (random() - 0.5) * 400, (random() - 0.5) * 300);
  cloud.position.y = 45 + random() * 20;
  clouds.push(cloud);
}

// Compute the final positions now, because the player uses them before the first image is drawn.
solids.updateMatrixWorld(true);
