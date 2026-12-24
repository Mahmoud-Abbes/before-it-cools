import * as THREE from 'three';
import { ball, box, cylinder, gableRoof, hipRoof, merge, paint, rod, shape, type Vec3 } from '../shapes';

/**
 * THE VILLAS
 * Big houses with a garden, a pool, and a fence all around.
 * The only way in is the gate: life.ts opens it when the delivery rider comes close.
 * The gate is always on the +z side; city.ts turns the villa towards its road.
 */
const GATE_WIDTH = 6;
const IRON = paint('#22252b', 0.5);
const GOLD = paint('#d9ae4c', 0.35);
const STONE = '#d8cdb8';
const GLASS = paint('#3b5866', 0.12);
const WARM_GLASS = paint('#ffd48a', 0.4, 0.4);
const HEDGE = '#3f7d3c';

export interface VillaGate {
  /** The two doors. Each one turns around its hinge. */
  left: THREE.Object3D;
  right: THREE.Object3D;
  /** The light on the gate: red when closed, green when open. */
  light: THREE.MeshStandardMaterial;
}

export interface Villa {
  model: THREE.Group;
  gate: VillaGate;
  /** Invisible boxes that stop the player: position on the ground, then size. */
  walls: { x: number; z: number; size: Vec3 }[];
}

// --- The fence and the gate -----------------------------------------------------------------------

/** A low stone wall with iron bars on top, between two points on the ground. */
function addFence(villa: Villa, parts: THREE.Group, x1: number, z1: number, x2: number, z2: number): void {
  const length = Math.hypot(x2 - x1, z2 - z1);
  const isAlongX = z1 === z2;
  const [x, z] = [(x1 + x2) / 2, (z1 + z2) / 2];
  const size = (thickness: number, height: number): Vec3 => (isAlongX ? [length, height, thickness] : [thickness, height, length]);

  parts.add(
    box(STONE, size(0.4, 0.7), [x, 0.35, z]),
    box('#efe6d4', size(0.5, 0.1), [x, 0.74, z]),
    box(IRON, size(0.06, 0.07), [x, 1.05, z]),
    box(IRON, size(0.06, 0.07), [x, 1.95, z])
  );
  const bars = Math.round(length / 0.4);
  for (let i = 1; i < bars; i++) {
    const t = i / bars;
    const [barX, barZ] = [x1 + (x2 - x1) * t, z1 + (z2 - z1) * t];
    parts.add(box(IRON, [0.05, 1.5, 0.05], [barX, 1.5, barZ]), hipRoof('#d9ae4c', [0.12, 0.2, 0.12], [barX, 2.33, barZ]));
  }
  const pillars = Math.max(1, Math.round(length / 5));
  for (let i = 0; i <= pillars; i++) addPillar(parts, x1 + ((x2 - x1) * i) / pillars, z1 + ((z2 - z1) * i) / pillars, 2.3, 0.6);
  villa.walls.push({ x, z, size: size(0.6, 2.2) });
}

function addPillar(parts: THREE.Group, x: number, z: number, height: number, width: number): void {
  parts.add(
    box(STONE, [width, height, width], [x, height / 2, z]),
    box('#efe6d4', [width + 0.2, 0.16, width + 0.2], [x, height, z]),
    hipRoof('#efe6d4', [width, 0.22, width], [x, height + 0.18, z])
  );
}

/** One door of the gate. Its hinge is at x = 0 and it goes towards x = width. */
function createGateDoor(width: number): THREE.Group {
  const parts = new THREE.Group();
  // The top of the gate is a curve, higher in the middle of the entrance.
  const topAt = (x: number) => 2.1 + 0.9 * Math.sin((x / width) * (Math.PI / 2));
  const bars = 9;
  for (let i = 0; i <= bars; i++) {
    const x = (i / bars) * width;
    const isEdge = i === 0 || i === bars;
    parts.add(
      box(IRON, [isEdge ? 0.1 : 0.05, topAt(x) - 0.15, isEdge ? 0.1 : 0.05], [x, 0.15 + (topAt(x) - 0.15) / 2, 0]),
      ball(GOLD, [0.06, 0.11, 0.06], [x, topAt(x) + 0.08, 0])
    );
    if (i > 0) {
      const before = ((i - 1) / bars) * width;
      parts.add(rod(IRON, [before, topAt(before), 0], [x, topAt(x), 0], 0.035));
    }
  }
  for (const y of [0.25, 1.1]) parts.add(box(IRON, [width, 0.08, 0.07], [width / 2, y, 0]));
  parts.add(box(IRON, [width, 0.85, 0.03], [width / 2, 0.67, 0])); // closed at the bottom
  const ring = shape(new THREE.TorusGeometry(0.36, 0.045, 8, 28), GOLD, [width / 2, 1.65, 0]);
  parts.add(ring);
  return merge(parts);
}

function addGate(villa: Villa, parts: THREE.Group, x: number, z: number): void {
  const half = GATE_WIDTH / 2;
  for (const side of [-1, 1]) {
    const pillarX = x + side * (half + 0.45);
    addPillar(parts, pillarX, z, 3, 0.9);
    // A lantern on each big pillar.
    parts.add(
      box(IRON, [0.1, 0.25, 0.1], [pillarX, 3.35, z]),
      box(paint('#ffe6a8', 0.5, 1), [0.3, 0.45, 0.3], [pillarX, 3.7, z]),
      hipRoof('#22252b', [0.55, 0.25, 0.55], [pillarX, 4.05, z])
    );
    villa.walls.push({ x: pillarX, z, size: [0.9, 3, 0.9] });
  }

  const { left, right, light } = villa.gate;
  left.position.set(x - half, 0, z);
  right.position.set(x + half, 0, z);
  left.add(createGateDoor(half - 0.04));
  const rightDoor = createGateDoor(half - 0.04);
  rightDoor.scale.x = -1; // the same door, seen in a mirror
  right.add(rightDoor);

  // The intercom, with its light.
  parts.add(box(IRON, [0.4, 0.6, 0.08], [x + half + 0.45, 1.5, z + 0.48]), box('#c9ced3', [0.24, 0.2, 0.1], [x + half + 0.45, 1.4, z + 0.49]));
  villa.model.add(left, right, ball(light, [0.09, 0.09, 0.06], [x + half + 0.45, 1.67, z + 0.53]));
}

// --- The two kinds of houses. The front door is at (0, 0, 0) and the house goes towards -z ---------------

const HOUSE_WIDTH = 14;
const HOUSE_DEPTH = 6.5;
/** From the back of the land to the front door, in meters. */
export const VILLA_DOOR_FROM_BACK = 2.3 + HOUSE_DEPTH;

function addHouseWindow(parts: THREE.Group, x: number, y: number, z: number, width: number, height: number) {
  parts.add(
    box('#ffffff', [width + 0.28, height + 0.28, 0.12], [x, y, z]),
    box(GLASS, [width, height, 0.16], [x, y, z]),
    box('#ffffff', [0.07, height, 0.2], [x, y, z]),
    box('#ffffff', [width, 0.07, 0.2], [x, y + height * 0.18, z]),
    box('#efe6d4', [width + 0.5, 0.14, 0.34], [x, y - height / 2 - 0.12, z + 0.05])
  );
}

/** A classic mansion: columns, a triangle above the entrance, and two wings. */
function createMansion(): THREE.Group {
  const parts = new THREE.Group();
  const WALL = '#f3e6cd';
  const WHITE = '#fffaf0';
  const ROOF = '#4d5b6b';
  const D = HOUSE_DEPTH;

  parts.add(
    box(WALL, [8, 6.8, D], [0, 3.4, -D / 2]),
    box(WHITE, [8.4, 0.35, D + 0.4], [0, 6.85, -D / 2]),
    hipRoof(ROOF, [8.8, 2.2, D + 0.8], [0, 8.1, -D / 2], 0.45)
  );
  for (const side of [-1, 1]) {
    parts.add(
      box(WALL, [3, 5.4, D - 1], [side * 5.5, 2.7, -D / 2 - 0.5]),
      box(WHITE, [3.3, 0.3, D - 0.6], [side * 5.5, 5.45, -D / 2 - 0.5]),
      hipRoof(ROOF, [3.6, 1.5, D - 0.3], [side * 5.5, 6.3, -D / 2 - 0.5], 0.4),
      box('#a65a42', [0.7, 2.4, 0.9], [side * 2.9, 8.6, -D / 2 - 0.6]),
      box(WHITE, [0.95, 0.2, 1.1], [side * 2.9, 9.8, -D / 2 - 0.6])
    );
    addHouseWindow(parts, side * 5.5, 1.9, -1, 1.5, 1.9);
    addHouseWindow(parts, side * 5.5, 4.2, -1, 1.3, 1.3);
    addHouseWindow(parts, side * 3.1, 1.9, 0, 1, 1.9);
    addHouseWindow(parts, side * 3.1, 5, 0, 1, 1.5);
  }
  addHouseWindow(parts, 0, 5, 0, 1.6, 1.8);

  // The entrance: steps, columns and a triangle above.
  parts.add(
    box('#d9d2c4', [5.4, 0.2, 2.6], [0, 0.1, 1.1]),
    box('#e5dfd2', [5, 0.2, 2.1], [0, 0.28, 0.9]),
    box(WHITE, [5, 0.45, 2], [0, 3.95, 0.95]),
    gableRoof(WHITE, [5.3, 1.2, 2.2], [0, 4.17, 0.95]),
    cylinder(GOLD, 0.32, 0.32, 0.1, [0, 4.6, 2.05])
  );
  parts.children.at(-1)!.rotation.x = Math.PI / 2;
  for (const x of [-2.1, -1.25, 1.25, 2.1]) {
    parts.add(
      cylinder(WHITE, 0.17, 0.21, 3.2, [x, 2, 1.65]),
      box(WHITE, [0.55, 0.15, 0.55], [x, 0.45, 1.65]),
      box(WHITE, [0.55, 0.15, 0.55], [x, 3.67, 1.65])
    );
  }
  parts.add(
    box(WHITE, [2, 2.9, 0.14], [0, 1.8, 0.02]),
    box('#6b2f24', [1.6, 2.4, 0.2], [0, 1.58, 0.02]),
    box(WARM_GLASS, [1.6, 0.35, 0.2], [0, 2.97, 0.02]),
    box(WHITE, [0.05, 2.4, 0.24], [0, 1.58, 0.02]),
    box('#8c4433', [1.6, 0.04, 0.8], [0, 0.4, 1]) // doormat, for the deliveries
  );
  for (const side of [-1, 1]) parts.add(ball(GOLD, [0.06, 0.06, 0.06], [side * 0.14, 1.55, 0.16]));
  return parts;
}

/** A modern villa: white blocks on top of each other, wood, and huge windows. */
function createModernHouse(): THREE.Group {
  const parts = new THREE.Group();
  const WHITE = '#f7f5f0';
  const DARK = '#3a3d44';
  const WOOD = '#a86b3c';
  const D = HOUSE_DEPTH;

  parts.add(
    box(WHITE, [HOUSE_WIDTH, 3.2, D], [0, 1.6, -D / 2]),
    box(DARK, [HOUSE_WIDTH + 0.4, 0.3, D + 0.4], [0, 3.3, -D / 2]),
    // The upper floor is not centered, and it goes over the entrance.
    box(WHITE, [8.6, 3, D + 0.8], [2.4, 5, -D / 2 + 1]),
    box(DARK, [9.2, 0.28, D + 1.6], [2.4, 6.6, -D / 2 + 1]),
    box(WARM_GLASS, [6.6, 2, 0.12], [2.9, 5, 1.67]),
    box(WARM_GLASS, [5, 2.4, 0.12], [4, 1.6, 0.02]),
    // Garage
    box(DARK, [3.8, 2.4, 0.12], [-4.8, 1.25, 0.02]),
    // Entrance
    box(WOOD, [2.6, 3.1, 0.14], [-0.5, 1.6, 0.02]),
    box(DARK, [1.3, 2.5, 0.2], [-0.4, 1.35, 0.03]),
    box(GOLD, [0.06, 1.2, 0.1], [0.08, 1.35, 0.18]),
    box('#d9d2c4', [3.2, 0.2, 2.4], [-0.4, 0.1, 1.1]),
    box('#8c4433', [1.4, 0.04, 0.7], [-0.4, 0.22, 1]),
    // Thin column under the upper floor
    box(DARK, [0.2, 3.4, 0.2], [6.4, 1.7, 1.4]),
    // Solar panels
    box(paint('#1d3557', 0.2), [3, 0.08, 1.8], [2, 6.95, -2.6])
  );
  parts.children.at(-1)!.rotation.x = 0.2;
  for (let i = 0; i < 4; i++) parts.add(box('#4b4e56', [3.7, 0.05, 0.16], [-4.8, 0.55 + i * 0.55, 0.05]));
  for (let i = 0; i <= 4; i++) parts.add(box(DARK, [0.09, 2, 0.2], [-0.4 + i * 1.65, 5, 1.67]));
  for (let i = 0; i <= 3; i++) parts.add(box(DARK, [0.09, 2.4, 0.2], [1.5 + i * 1.667, 1.6, 0.02]));
  for (let i = 0; i < 10; i++) parts.add(box(WOOD, [0.14, 3, 0.12], [-1.75 + i * 0.13, 5, 1.72]));

  // The terrace on the roof of the garage, with a glass fence, a table and a plant.
  parts.add(
    box(paint('#9fc7d4', 0.1), [4.6, 0.8, 0.05], [-4.4, 3.9, 0.05]),
    box(paint('#9fc7d4', 0.1), [0.05, 0.8, D], [-6.85, 3.9, -D / 2]),
    box(DARK, [4.6, 0.06, 0.1], [-4.4, 4.32, 0.05]),
    cylinder(WOOD, 0.6, 0.6, 0.08, [-4.5, 4.1, -2.5]),
    cylinder(DARK, 0.06, 0.06, 0.6, [-4.5, 3.8, -2.5]),
    ball(HEDGE, [0.4, 0.6, 0.4], [-6.1, 4.1, -1])
  );
  return parts;
}

// --- The garden ---------------------------------------------------------------------------------------------

function addPool(villa: Villa, parts: THREE.Group, x: number, z: number): void {
  parts.add(
    box('#efe6d4', [5, 0.16, 8.4], [x, 0.04, z]),
    box(paint('#35b8dc', 0.08), [3.6, 0.06, 7], [x, 0.12, z])
  );
  // Steps, ladder, a rubber ring and two beach chairs.
  for (const side of [-0.25, 0.25]) parts.add(rod('#dfe4e8', [x + side, 0.1, z - 3.4], [x + side, 0.85, z - 3.6], 0.03));
  const ring = shape(new THREE.TorusGeometry(0.42, 0.15, 10, 20), '#ff6f91', [x + 0.7, 0.22, z + 1.2]);
  ring.rotation.x = Math.PI / 2;
  parts.add(ring);
  villa.walls.push({ x, z, size: [3.8, 0.9, 7.2] });
}

function addSpiralTree(parts: THREE.Group, x: number, z: number): void {
  parts.add(cylinder('#efe6d4', 0.42, 0.32, 0.55, [x, 0.27, z]));
  [0.55, 0.42, 0.29].forEach((radius, i) => parts.add(ball(HEDGE, [radius, radius, radius], [x, 0.95 + i * 0.72, z])));
}

/** Builds a villa on a piece of land. `gateX` is the position of the gate on the front side. */
export function createVilla(width: number, depth: number, gateX: number, style: 'mansion' | 'modern'): Villa {
  const light = new THREE.MeshStandardMaterial({ color: '#ff3b30', emissive: '#ff3b30', emissiveIntensity: 1 });
  const villa: Villa = {
    model: new THREE.Group(),
    gate: { left: new THREE.Group(), right: new THREE.Group(), light },
    walls: [],
  };
  const parts = new THREE.Group();

  // Where the fence is: 70 centimeters inside the land.
  const [right, front] = [width / 2 - 0.7, depth / 2 - 0.7];
  const [left, back] = [-right, -front];
  const gateSide = GATE_WIDTH / 2 + 0.9;

  addFence(villa, parts, left, front, gateX - gateSide, front);
  addFence(villa, parts, gateX + gateSide, front, right, front);
  addFence(villa, parts, left, back, right, back);
  addFence(villa, parts, left, back, left, front);
  addFence(villa, parts, right, back, right, front);
  addGate(villa, parts, gateX, front);

  // A tall hedge behind the fence, except in front: we want to see the house from the street.
  parts.add(
    box(HEDGE, [width - 3, 1.9, 0.8], [0, 0.95, back + 0.8]),
    box(HEDGE, [0.8, 1.9, depth - 4], [left + 0.8, 0.95, -0.8]),
    box(HEDGE, [0.8, 1.9, depth - 4], [right - 0.8, 0.95, -0.8])
  );

  // The house, at the back of the garden.
  const houseZ = -depth / 2 + VILLA_DOOR_FROM_BACK;
  const house = style === 'mansion' ? createMansion() : createModernHouse();
  house.position.set(gateX, 0, houseZ);
  parts.add(house);
  villa.walls.push({ x: gateX, z: houseZ - HOUSE_DEPTH / 2, size: [HOUSE_WIDTH, 7, HOUSE_DEPTH] });
  if (style === 'mansion') {
    for (const side of [-1, 1]) villa.walls.push({ x: gateX + side * 1.7, z: houseZ + 1.65, size: [1.3, 4, 0.5] }); // columns
  }

  // The driveway: from the road to a large place in front of the door, where the rider can turn.
  const PAVING = style === 'mansion' ? '#cdbb98' : '#b9bcc0';
  const yardZ = houseZ + 4.6;
  parts.add(
    box(PAVING, [GATE_WIDTH, 0.12, depth / 2 - yardZ], [gateX, -0.03, (depth / 2 + yardZ) / 2]),
    box(PAVING, [HOUSE_WIDTH, 0.12, yardZ - houseZ], [gateX, -0.03, (yardZ + houseZ) / 2])
  );
  for (const side of [-1, 1]) {
    for (const z of [yardZ + 1, front - 1.6]) addSpiralTree(parts, gateX + side * (GATE_WIDTH / 2 + 0.8), z);
    parts.add(box(HEDGE, [3.6, 0.6, 0.6], [gateX + side * 5.7, 0.3, yardZ + 0.5]));
    // Flowers along the fence.
    for (let i = 0; i < 9; i++) {
      const color = ['#ff6f91', '#ffffff', '#ffd23f'][i % 3];
      const x = gateX + side * (GATE_WIDTH / 2 + 1.9 + i * 0.6);
      parts.add(ball(HEDGE, [0.32, 0.25, 0.3], [x, 0.18, front - 0.9]), ball(color, [0.16, 0.14, 0.16], [x, 0.45, front - 0.85]));
    }
  }
  if (width >= 30) {
    addPool(villa, parts, 10.8, -0.5);
    for (const z of [-2.2, 0.4]) {
      const chair = box('#ffffff', [0.8, 0.12, 1.5], [7.75, 0.35, z + 3.6]);
      const chairBack = box('#ffffff', [0.8, 0.1, 0.8], [7.75, 0.6, z + 2.65]);
      chairBack.rotation.x = 0.8;
      parts.add(chair, chairBack);
    }
  }

  villa.model.add(merge(parts));
  return villa;
}
