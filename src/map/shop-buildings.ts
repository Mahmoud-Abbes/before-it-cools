import * as THREE from 'three';
import { ball, box, cylinder, gableRoof, hipRoof, merge, paint, rod, shape, type Vec3 } from '../shapes';
import type { Shop, ShopLook } from './shops';
import { createHangingSign, createNeonSign, createOpenSign } from './signs';

/**
 * THE SHOP BUILDINGS
 * There are 6 kinds of buildings. The colors come from the "look" of each shop (shops.ts).
 * The front is always on the +z side, 3.3 meters from the center of the tile.
 */
const FRONT = 3.3;
const GLASS = paint('#33454f', 0.15);
const WARM_LIGHT = paint('#ffd48a', 0.8, 0.55);
const DARK = '#2a2a30';

/** What a building function returns: the parts, and where to fix the signs. */
interface Building {
  parts: THREE.Group;
  neon: Vec3;
  neonWidth: number;
  open: Vec3;
  hanging: Vec3;
  /** The invisible box around it: width, height, depth. */
  solid: Vec3;
  roof: number;
}

// --- Parts that several buildings use ---------------------------------------------------------

/** A window with a frame. The position is the center of the glass. */
function addWindow(parts: THREE.Group, trim: string, width: number, height: number, [x, y, z]: Vec3, bars = 1) {
  parts.add(
    box(GLASS, [width, height, 0.08], [x, y, z]),
    box(trim, [width + 0.3, 0.16, 0.24], [x, y + height / 2, z]),
    box(trim, [width + 0.4, 0.16, 0.36], [x, y - height / 2, z + 0.04])
  );
  for (const side of [-1, 1]) parts.add(box(trim, [0.14, height, 0.2], [x + (side * width) / 2, y, z]));
  for (let i = 1; i <= bars; i++) {
    parts.add(box(trim, [0.07, height, 0.12], [x - width / 2 + (width * i) / (bars + 1), y, z]));
  }
}

function addDoor(parts: THREE.Group, trim: string, x: number, z: number) {
  parts.add(
    box(trim, [1.5, 2.6, 0.14], [x, 1.45, z]),
    box('#7a4a2b', [1.2, 2.35, 0.2], [x, 1.33, z]),
    box(GLASS, [0.8, 1.2, 0.24], [x, 1.75, z]),
    ball('#e8c15a', [0.06, 0.06, 0.06], [x + 0.48, 1.25, z + 0.13]),
    box('#8b9097', [1.7, 0.16, 0.7], [x, 0.2, z + 0.35])
  );
}

/** A striped awning: thin boxes side by side, each one with a small flap in front. */
function addAwning(parts: THREE.Group, colors: [string, string], width: number, [x, y, z]: Vec3) {
  const count = Math.round(width / 0.7);
  const stripe = width / count;
  for (let i = 0; i < count; i++) {
    const stripeX = x - width / 2 + stripe * (i + 0.5);
    const top = box(colors[i % 2], [stripe, 0.07, 1.35], [stripeX, y, z + 0.6]);
    top.rotation.x = 0.42;
    const flap = cylinder(colors[i % 2], stripe / 2, stripe / 2, 0.06, [stripeX, y - 0.3, z + 1.21], 16);
    flap.rotation.x = Math.PI / 2;
    parts.add(top, flap);
  }
}

/** An old wall lamp, like the one next to the door on our first logo. */
function addWallLamp(parts: THREE.Group, x: number, y: number, z: number) {
  parts.add(
    rod(DARK, [x, y + 0.25, z], [x, y + 0.25, z + 0.25], 0.03),
    hipRoof(DARK, [0.32, 0.16, 0.32], [x, y + 0.2, z + 0.25], 0.3),
    box(paint('#ffe6a8', 0.5, 1), [0.18, 0.28, 0.18], [x, y, z + 0.25]),
    box(DARK, [0.22, 0.06, 0.22], [x, y - 0.16, z + 0.25])
  );
}

function addPlant(parts: THREE.Group, x: number, z: number, size = 1) {
  parts.add(cylinder('#b5623a', 0.28 * size, 0.2 * size, 0.45 * size, [x, 0.15 + 0.22 * size, z]));
  for (let i = 0; i < 7; i++) {
    const angle = (i / 7) * Math.PI * 2;
    const leaf = ball('#4d8f4a', [0.08 * size, 0.42 * size, 0.04 * size], [
      x + Math.sin(angle) * 0.17 * size, 0.7 * size + 0.12, z + Math.cos(angle) * 0.17 * size,
    ]);
    leaf.rotation.set(0.45, angle, 0, 'YXZ');
    parts.add(leaf);
  }
}

/** The ground floor of a classic shop: big window on the right, door on the left, awning above. */
function addShopFront(parts: THREE.Group, look: ShopLook, width: number) {
  const windowWidth = width - 3.6;
  addWindow(parts, look.trim, windowWidth, 1.9, [1.2, 1.75, FRONT], 1);
  parts.add(box(WARM_LIGHT, [windowWidth - 0.2, 0.35, 0.1], [1.2, 1.0, FRONT + 0.01])); // the lit counter
  addDoor(parts, look.trim, -width / 2 + 1.35, FRONT);
  addAwning(parts, look.awning, width - 0.2, [0, 3.15, FRONT]);
  addWallLamp(parts, -width / 2 + 0.35, 2.2, FRONT);
}

// --- The buildings ------------------------------------------------------------------------------

/** Two floors, a flat roof and the neon sign between the floors. */
function buildTownhouse({ wall, trim, ...look }: ShopLook): Building {
  const parts = new THREE.Group();
  const W = 8.6;
  parts.add(
    box(wall, [W, 7.6, 6.6], [0, 3.8, 0]),
    box(trim, [W + 0.12, 0.55, 6.72], [0, 0.4, 0]),
    box(trim, [W + 0.4, 0.4, 7], [0, 7.6, 0]),
    box('#767b80', [W - 0.4, 0.1, 6.2], [0, 7.8, 0]),
    box('#a3a8ad', [1.3, 0.8, 1], [-2.8, 8.2, -1.6]) // air conditioner
  );
  // Some bricks that stick out, and light corners.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 9; i++) parts.add(box(trim, [i % 2 ? 0.4 : 0.6, 0.34, 0.1], [side * (W / 2 - 0.25), 1 + i * 0.75, FRONT]));
  }
  addShopFront(parts, { wall, trim, ...look }, W);
  for (const x of [-2.6, 0, 2.6]) addWindow(parts, trim, 1.15, 1.3, [x, 6.35, FRONT]);
  return { parts, neonWidth: 5.4, neon: [-0.4, 4.6, FRONT + 0.1], open: [2.4, 1.68, FRONT + 0.09], hanging: [3.9, 5.9, FRONT], solid: [W, 8, 6.6], roof: 7.8 };
}

/** One floor under a high roof with two slopes, flowers and a chimney. */
function buildCottage({ wall, trim, ...look }: ShopLook): Building {
  const parts = new THREE.Group();
  const W = 8.2;
  const roof = gableRoof(wall, [W, 3.4, 6.6], [0, 5, 0]);
  parts.add(box(wall, [W, 5, 6.6], [0, 2.5, 0]), box('#9a8f86', [W + 0.1, 0.5, 6.7], [0, 0.4, 0]), roof);
  // The two slopes of the roof, a little bigger than the walls.
  const slope = Math.atan2(3.4, W / 2);
  for (const side of [-1, 1]) {
    const tiles = box('#8c4433', [5.9, 0.22, 7.7], [side * 2.15, 6.72, 0]);
    tiles.rotation.z = -side * slope;
    parts.add(tiles);
    parts.add(rod(trim, [side * 4.35, 4.85, FRONT + 0.42], [0, 8.45, FRONT + 0.42], 0.12));
  }
  parts.add(
    box('#a65a42', [0.9, 2.6, 0.9], [2.2, 7.9, -1.4]),
    box('#8b9097', [1.1, 0.2, 1.1], [2.2, 9.2, -1.4])
  );
  addShopFront(parts, { wall, trim, ...look }, W);
  addWindow(parts, trim, 1.1, 1.1, [0, 6.6, FRONT]);
  addPlant(parts, 3.6, 4.2, 1.2);
  if (look.icon === 'flower') addFlowerBuckets(parts);
  else addBreadBaskets(parts);
  return { parts, neonWidth: 5, neon: [-0.3, 4.6, FRONT + 0.1], open: [2.2, 1.68, FRONT + 0.09], hanging: [3.7, 5.2, FRONT], solid: [W, 8, 6.6], roof: 8 };
}

function addFlowerBuckets(parts: THREE.Group) {
  const colors = ['#ff6f91', '#ffd23f', '#ffffff', '#b06ee0', '#ff8c42'];
  colors.forEach((color, i) => {
    const x = -0.9 + i * 0.85;
    parts.add(cylinder('#9fb0b8', 0.3, 0.22, 0.5, [x, 0.4, 4.15]), ball('#4d8f4a', [0.3, 0.22, 0.3], [x, 0.72, 4.15]));
    for (let j = 0; j < 7; j++) {
      const angle = j * 2.4;
      const distance = 0.09 * Math.sqrt(j) + 0.02;
      parts.add(ball(color, [0.1, 0.09, 0.1], [x + Math.cos(angle) * distance, 0.95 - distance * 0.4, 4.15 + Math.sin(angle) * distance]));
    }
  });
}

function addBreadBaskets(parts: THREE.Group) {
  for (const x of [0.2, 2]) {
    parts.add(box('#8a5a34', [1.3, 0.5, 0.7], [x, 0.42, 4.1]));
    for (let i = 0; i < 5; i++) {
      const top = 1.35 + (i % 2) * 0.12;
      parts.add(rod('#d9963f', [x - 0.45 + i * 0.22, 0.6, 4.1], [x - 0.55 + i * 0.27, top, 4.05], 0.09));
    }
  }
}

/** An American diner from the 50s: low, round corners, chrome lines and a long window. */
function buildDiner({ wall, trim, awning }: ShopLook): Building {
  const parts = new THREE.Group();
  const chrome = paint('#cfd5da', 0.25);
  const W = 9;

  /** One layer of the building: a box with round corners in front. */
  const layer = (look: string | THREE.Material, y: number, height: number, extra: number) => {
    const r = 1.2;
    const w = W / 2 + extra;
    // `extra` also counts in front. Two layers on exactly the same plane would flicker.
    const front = FRONT + extra;
    const outline = new THREE.Shape();
    outline.moveTo(-w, front);
    outline.lineTo(-w, -FRONT - extra + r);
    outline.quadraticCurveTo(-w, -FRONT - extra, -w + r, -FRONT - extra);
    outline.lineTo(w - r, -FRONT - extra);
    outline.quadraticCurveTo(w, -FRONT - extra, w, -FRONT - extra + r);
    outline.lineTo(w, front);
    outline.closePath();
    const geometry = new THREE.ExtrudeGeometry(outline, { depth: height, bevelEnabled: false, curveSegments: 8 });
    geometry.rotateX(Math.PI / 2); // the drawing is flat on the ground, with its front at +z
    parts.add(shape(geometry, look, [0, y + height, 0]));
  };
  layer(wall, 0.1, 1.1, 0);
  layer(GLASS, 1.2, 1.5, -0.06);
  layer(wall, 2.7, 1.1, 0);
  for (const y of [0.35, 0.65, 0.95]) layer(chrome, y, 0.1, 0.05);
  layer(trim, 2.75, 0.4, 0.08);
  layer(chrome, 3.7, 0.18, 0.2);
  layer(trim, 3.88, 0.12, 0.12);

  for (let x = -3; x <= 3; x += 1.5) if (x !== 0) parts.add(box(chrome, [0.12, 1.5, 0.14], [x, 1.95, FRONT]));
  parts.add(box(WARM_LIGHT, [6.4, 0.25, 0.06], [0, 1.4, FRONT]));
  addDoor(parts, trim, 0, FRONT + 0.05);
  addAwning(parts, awning, 2.4, [0, 3.1, FRONT + 0.1]);

  // Two posts hold the neon sign on the roof.
  for (const x of [-2, 2]) parts.add(rod(DARK, [x, 3.8, 2.4], [x, 5.4, 2.4], 0.07));
  // Red stools and tables outside.
  for (const x of [-3.4, 3.4]) {
    parts.add(cylinder(chrome, 0.05, 0.05, 0.75, [x, 0.5, 4.2]), cylinder(trim, 0.42, 0.42, 0.06, [x, 0.9, 4.2]));
    for (const side of [-0.65, 0.65]) parts.add(cylinder(chrome, 0.04, 0.12, 0.4, [x + side, 0.35, 4.2]), cylinder(trim, 0.2, 0.2, 0.1, [x + side, 0.6, 4.2]));
  }
  return { parts, neonWidth: 5.6, neon: [0, 5.1, 2.5], open: [2.2, 2.05, FRONT + 0.12], hanging: [4.3, 5.1, FRONT - 0.4], solid: [W, 5, 6.6], roof: 4 };
}

/** Dark wood, red lanterns, a curtain above the door and curved roofs. */
function buildJapanese({ wall, trim, awning, icon }: ShopLook): Building {
  const parts = new THREE.Group();
  const W = 8.4;
  const floors = icon === 'ramen' ? 2 : 1;
  const TILES = '#3c4a57';

  const addRoof = (y: number, width: number, depth: number, height: number) => {
    parts.add(
      hipRoof(TILES, [width + 2, 0.45, depth + 2], [0, y + 0.2, 0], 0.86), // wide and almost flat...
      hipRoof(TILES, [width * 0.86 + 1.7, height, depth * 0.86 + 1.7], [0, y + 0.4 + height / 2, 0], 0.45) // ...then steep
    );
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        // The corners point to the sky.
        const [cx, cz] = [sx * (width / 2 + 0.95), sz * (depth / 2 + 0.95)];
        parts.add(rod(trim, [cx - sx * 0.5, y + 0.05, cz - sz * 0.5], [cx + sx * 0.12, y + 0.42, cz + sz * 0.12], 0.08));
      }
    }
  };

  parts.add(box(wall, [W, 3.9, 6.4], [0, 1.95, 0.1]), box('#7b7f83', [W + 0.1, 0.45, 6.5], [0, 0.35, 0.1]));
  for (const x of [-W / 2, -1.3, 1.3, W / 2]) parts.add(box(trim, [0.24, 3.9, 0.24], [x, 1.95, FRONT]));
  parts.add(box(trim, [W, 0.22, 0.24], [0, 2.85, FRONT]));

  // Paper windows with a wooden grid, lit from inside.
  for (const x of [-2.75, 2.75]) {
    parts.add(box(paint('#ffe2ad', 0.9, 0.45), [2.5, 1.7, 0.08], [x, 1.8, FRONT]));
    for (let i = 0; i <= 5; i++) parts.add(box(trim, [0.07, 1.7, 0.14], [x - 1.25 + i * 0.5, 1.8, FRONT]));
    for (let i = 0; i <= 3; i++) parts.add(box(trim, [2.5, 0.07, 0.14], [x, 0.95 + i * 0.57, FRONT]));
  }
  // Sliding door, and the short curtain (noren) made of 4 pieces.
  parts.add(box(trim, [2.4, 2.5, 0.12], [0, 1.4, FRONT]), box(GLASS, [2, 1.6, 0.14], [0, 1.5, FRONT]), box(trim, [0.12, 2.5, 0.18], [0, 1.4, FRONT]));
  for (let i = 0; i < 4; i++) parts.add(box(awning[0], [0.56, 0.85, 0.05], [-0.9 + i * 0.6, 2.4, FRONT + 0.3]));
  parts.add(rod(trim, [-1.3, 2.85, FRONT + 0.3], [1.3, 2.85, FRONT + 0.3], 0.04));

  if (floors === 2) {
    addRoof(3.9, W - 0.4, 6.2, 0.7);
    parts.add(box(wall, [W - 1.6, 3, 5], [0, 6.2, 0]));
    for (const x of [-2.3, 2.3]) addWindow(parts, trim, 1.4, 1, [x, 6.75, 2.5], 3);
    addRoof(7.5, W - 1.6, 5, 1.7);
  } else {
    addRoof(3.9, W - 0.4, 6.2, 2);
  }

  // Red paper lanterns.
  for (const x of [-3.9, -1.6, 1.6, 3.9]) {
    const lantern = paint('#e63a2c', 0.7, 0.45);
    parts.add(
      rod(DARK, [x, 3.9, 4.1], [x, 3.3, 4.1], 0.015),
      ball(lantern, [0.27, 0.32, 0.27], [x, 3.05, 4.1]),
      cylinder(DARK, 0.14, 0.14, 0.07, [x, 3.36, 4.1]),
      cylinder(DARK, 0.14, 0.14, 0.07, [x, 2.74, 4.1])
    );
  }
  const neon: Vec3 = floors === 2 ? [0, 5.75, 3.35] : [0, 5.35, 3.6];
  // Two small posts, because this sign stands on the roof.
  for (const x of [-1.8, 1.8]) parts.add(rod(DARK, [x, 4.2, neon[2] - 0.05], [x, neon[1], neon[2] - 0.05], 0.06));
  return { parts, neonWidth: 4.8, neon, open: [0, 1.35, FRONT + 0.12], hanging: floors === 2 ? [3.3, 6.2, 2.5] : [4.15, 6.3, 3.2], solid: [W, 5, 6.4], roof: 7 };
}

/** A food truck in the park, with a parasol and small lights. */
function buildTruck({ wall, trim, awning }: ShopLook): Building {
  const parts = new THREE.Group();
  const chrome = paint('#cfd5da', 0.25);
  parts.add(
    box(wall, [5.6, 2.5, 2.6], [-0.5, 2, 1]),
    box(trim, [5.64, 0.35, 2.64], [-0.5, 1.35, 1]),
    box('#fff6e2', [5.7, 0.16, 2.7], [-0.5, 3.3, 1]),
    box(wall, [1.5, 1.4, 2.5], [3, 1.45, 1]), // the driver's cab
    box(GLASS, [1.1, 0.85, 2.3], [2.8, 2.5, 1]),
    box(wall, [1.2, 0.12, 2.4], [2.8, 2.98, 1]),
    box(chrome, [0.2, 0.25, 2.6], [3.8, 0.8, 1]),
    // The window where they sell the food.
    box(paint('#3a2a24'), [3.4, 1.15, 0.06], [-0.8, 2.35, 2.31]),
    box(WARM_LIGHT, [3.2, 0.3, 0.06], [-0.8, 2.7, 2.34]),
    box('#e9d3a6', [3.7, 0.1, 0.6], [-0.8, 1.72, 2.55]),
    // The menu, written with chalk.
    box('#26262b', [0.8, 1.2, 0.08], [-4, 0.85, 3.4])
  );
  for (let i = 0; i < 4; i++) parts.add(box('#f1ead8', [0.5 - (i % 2) * 0.15, 0.05, 0.1], [-4, 1.2 - i * 0.22, 3.4]));
  for (const side of [0.55, 2.15]) parts.add(ball(paint('#fff3c4', 0.2, 0.9), [0.06, 0.15, 0.15], [3.77, 1.4, side - 0.35]));
  for (const x of [-2.4, 2.7]) {
    for (const z of [-0.2, 2.2]) {
      const wheel = cylinder(DARK, 0.45, 0.45, 0.3, [x, 0.6, z]);
      const rim = cylinder(chrome, 0.22, 0.22, 0.32, [x, 0.6, z]);
      wheel.rotation.x = rim.rotation.x = Math.PI / 2;
      parts.add(wheel, rim);
    }
  }
  addAwning(parts, awning, 3.8, [-0.8, 3.0, 2.3]);
  // A parasol with a table.
  parts.add(rod('#f4efe6', [2.9, 0.1, 3.9], [2.9, 2.5, 3.9], 0.04), cylinder('#e9d3a6', 0.6, 0.6, 0.07, [2.9, 0.95, 3.9]));
  const parasol = shape(new THREE.ConeGeometry(1.4, 0.6, 8), awning[0], [2.9, 2.55, 3.9]);
  parts.add(parasol, ball(trim, [0.08, 0.08, 0.08], [2.9, 2.88, 3.9]));
  // A line of small lights between two poles.
  parts.add(rod('#7a4f2c', [-4.6, 0, 4.4], [-4.6, 3.6, 4.4], 0.06), rod('#7a4f2c', [4.6, 0, 4.4], [4.6, 3.6, 4.4], 0.06));
  const heightAt = (x: number) => 3 + 0.6 * (x / 4.6) ** 2;
  for (let i = 0; i < 12; i++) {
    const [a, b] = [-4.6 + (i * 9.2) / 12, -4.6 + ((i + 1) * 9.2) / 12];
    parts.add(rod(DARK, [a, heightAt(a), 4.4], [b, heightAt(b), 4.4], 0.015), ball(paint('#ffe08a', 0.5, 1), [0.09, 0.12, 0.09], [b, heightAt(b) - 0.12, 4.4]));
  }
  for (const x of [-2.4, 1.2]) parts.add(rod(DARK, [x, 3.3, 1.6], [x, 4.4, 1.6], 0.05));
  return { parts, neonWidth: 4.6, neon: [-0.6, 4.3, 1.7], open: [1.45, 2.3, 2.34], hanging: [4.6, 3.1, 1.2], solid: [7.2, 4, 3], roof: 3.4 };
}

/** A wooden stand in the countryside, with boxes of fruits and hay. */
function buildStand({ wall, trim, awning }: ShopLook): Building {
  const parts = new THREE.Group();
  parts.add(
    box(wall, [6.4, 3, 3.4], [0, 1.5, -0.6]),
    box('#3a2a24', [5.2, 1.4, 0.1], [0, 1.9, 1.12]),
    box(WARM_LIGHT, [5, 0.2, 0.1], [0, 2.45, 1.15]),
    gableRoof('#a8433a', [7.6, 1.9, 5], [0, 3, -0.2])
  );
  for (let i = 0; i < 9; i++) parts.add(box(trim, [0.06, 3, 0.05], [-3.2 + i * 0.8, 1.5, 1.1]));
  addAwning(parts, awning, 6.2, [0, 2.9, 1.1]);
  // Boxes of fruits and vegetables, on a table that goes down towards the customers.
  const colors = ['#d8322f', '#ff9130', '#7cb342', '#f3cf3a', '#8e44ad'];
  colors.forEach((color, i) => {
    const x = -2.4 + i * 1.2;
    const crate = box(trim, [1.05, 0.35, 1.2], [x, 0.85, 2]);
    crate.rotation.x = 0.25;
    parts.add(crate, box(trim, [0.1, 0.7, 0.1], [x, 0.35, 2]));
    for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) parts.add(ball(color, [0.14, 0.13, 0.14], [x - 0.36 + a * 0.24, 1.2 - b * 0.07, 1.6 + b * 0.27]));
  });
  for (const [x, z] of [[4, 1.6], [4, 3], [-4.1, 2]]) {
    const hay = cylinder('#e0b64a', 0.6, 0.6, 1.1, [x, 0.6, z]);
    hay.rotation.z = Math.PI / 2;
    parts.add(hay);
  }
  for (const x of [-1.8, 1.8]) parts.add(rod(trim, [x, 2.9, 2.6], [x, 4.6, 2.6], 0.07));
  // The hanging sign has its own wooden post.
  parts.add(box(trim, [0.2, 4, 0.2], [-4.4, 2, 2.4]));
  return { parts, neonWidth: 4.6, neon: [0, 4.35, 2.7], open: [-1.7, 1.75, 1.2], hanging: [-4.4, 3.7, 2.45], solid: [6.6, 4, 4.4], roof: 4.9 };
}

const BUILDERS: Record<ShopLook['building'], (look: ShopLook) => Building> = {
  townhouse: buildTownhouse,
  cottage: buildCottage,
  diner: buildDiner,
  japanese: buildJapanese,
  truck: buildTruck,
  stand: buildStand,
};

// --- The giant food on the roof ---------------------------------------------------------------------

function createRoofFood(food: NonNullable<ShopLook['roofFood']>): THREE.Group {
  const parts = new THREE.Group();
  if (food === 'burger') {
    const bun = shape(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), '#dc9440', [0, 1.35, 0]);
    bun.scale.set(1.5, 1.05, 1.5);
    parts.add(
      cylinder('#dc9440', 1.5, 1.3, 0.5, [0, 0.35, 0]),
      cylinder('#6a3a22', 1.6, 1.6, 0.4, [0, 0.8, 0]),
      box('#ffc93c', [2.5, 0.08, 2.5], [0, 1.03, 0]),
      cylinder('#d8322f', 1.45, 1.45, 0.14, [0, 1.14, 0]),
      cylinder('#6fb53c', 1.7, 1.62, 0.13, [0, 1.27, 0], 9),
      bun
    );
    for (let i = 0; i < 16; i++) {
      const angle = i * 2.4;
      const d = 0.24 * Math.sqrt(i + 0.5);
      parts.add(ball('#fff0c4', [0.07, 0.05, 0.1], [Math.cos(angle) * d, 1.38 + 1.05 * Math.sqrt(1 - (d / 1.5) ** 2), Math.sin(angle) * d]));
    }
  } else if (food === 'donut') {
    const ring = (color: string, radius: number, z: number) => shape(new THREE.TorusGeometry(1.15, radius, 16, 32), color, [0, 1.75, z]);
    parts.add(ring('#dda55a', 0.56, 0), ring('#ff8fc0', 0.54, 0.09));
    const sprinkles = ['#ffffff', '#ffd23f', '#4fc3f7', '#7ed957', '#ff4b3e'];
    for (let i = 0; i < 30; i++) {
      const angle = i * 2.4;
      const d = 0.85 + ((i * 7) % 10) * 0.065;
      const depth = 0.1 + Math.sqrt(0.54 ** 2 - (d - 1.15) ** 2);
      const sprinkle = box(sprinkles[i % 5], [0.22, 0.07, 0.06], [Math.cos(angle) * d, 1.75 + Math.sin(angle) * d, depth]);
      sprinkle.rotation.z = i;
      parts.add(sprinkle);
    }
  } else if (food === 'gelato') {
    parts.add(
      cylinder('#d99a4e', 0.75, 0.08, 1.9, [0, 0.95, 0], 12),
      cylinder('#c07f36', 0.82, 0.78, 0.2, [0, 1.85, 0], 12),
      ball('#a8d672', [0.82, 0.72, 0.82], [0, 2.25, 0]),
      ball('#ff9fbe', [0.68, 0.62, 0.68], [0, 3.05, 0]),
      ball('#fff3da', [0.5, 0.46, 0.5], [0, 3.7, 0]),
      ball('#d8322f', [0.17, 0.17, 0.17], [0, 4.22, 0])
    );
  } else if (food === 'coffee') {
    const handle = shape(new THREE.TorusGeometry(0.5, 0.13, 10, 20), '#fdf8ef', [1.25, 1.05, 0]);
    parts.add(
      cylinder('#fdf8ef', 1.7, 1.2, 0.16, [0, 0.12, 0]),
      cylinder('#fdf8ef', 1.2, 0.8, 1.5, [0, 0.95, 0]),
      cylinder('#5b3420', 1.08, 1.08, 0.04, [0, 1.7, 0]),
      cylinder('#d9b48a', 0.5, 0.5, 0.05, [0, 1.71, 0]),
      handle
    );
  } else if (food === 'chicken') {
    parts.add(cylinder('#f4efe6', 1.35, 0.95, 1.8, [0, 0.9, 0]));
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      parts.add(box('#c22f27', [0.42, 1.75, 0.06], [Math.sin(angle) * 1.15, 0.9, Math.cos(angle) * 1.15]));
      const stripe = parts.children.at(-1)!;
      stripe.rotation.set(0.22, angle, 0, 'YXZ');
    }
    for (const [x, z, tilt] of [[-0.6, 0.2, 0.5], [0.5, 0.3, -0.4], [0, -0.4, 0.1]]) {
      const [tipX, tipZ] = [x - tilt * 1.5, z];
      parts.add(ball('#b8682a', [0.5, 0.6, 0.45], [x, 2, z]), rod('#fdf3e0', [x, 2.3, z], [tipX, 3.1, tipZ], 0.11), ball('#fdf3e0', [0.2, 0.15, 0.17], [tipX, 3.2, tipZ]));
    }
  } else {
    // A slice of pizza that stands on its tip.
    const slice = new THREE.Shape();
    slice.moveTo(0, 0);
    slice.lineTo(1.35, 2.7);
    slice.quadraticCurveTo(0, 3.35, -1.35, 2.7);
    slice.closePath();
    parts.add(shape(new THREE.ExtrudeGeometry(slice, { depth: 0.25, bevelEnabled: false }), '#ffcb52', [0, 0.2, -0.12]));
    for (let i = 0; i < 6; i++) {
      const x = (t: number) => -1.4 + t * 2.8;
      const y = (t: number) => 2.95 + Math.sin(t * Math.PI) * 0.32;
      parts.add(rod('#cf8a3c', [x(i / 6), y(i / 6), 0], [x((i + 1) / 6), y((i + 1) / 6), 0], 0.23));
    }
    for (const [x, y] of [[-0.45, 2.35], [0.5, 2.5], [0.15, 1.6], [-0.05, 0.95]]) {
      const pepperoni = cylinder('#c9302c', 0.25, 0.25, 0.42, [x, y, 0]);
      pepperoni.rotation.x = Math.PI / 2;
      parts.add(pepperoni);
    }
    parts.add(rod(DARK, [0, 0, -0.2], [0, 2.2, -0.2], 0.07));
  }
  return parts;
}

// --- Everything together -------------------------------------------------------------------------------

export interface ShopModel {
  model: THREE.Group;
  /** Size of the invisible box that stops the player: width, height, depth. */
  solid: Vec3;
  /** Lights that flicker and boards that swing, for life.ts. */
  neons: THREE.MeshBasicMaterial[];
  board?: THREE.Object3D;
}

export function createShop(shop: Shop): ShopModel {
  const { look } = shop;
  const building = BUILDERS[look.building](look);

  // The sidewalk, or a stone floor in the park and in the countryside.
  building.parts.add(box(look.building === 'stand' ? '#c9ae7c' : '#8a9096', [10, 0.4, 10], [0, -0.05, 0]));
  if (look.roofFood) {
    const food = createRoofFood(look.roofFood);
    // On a diner the food stands behind the neon sign, so it must be higher.
    const isDiner = look.building === 'diner';
    food.position.set(isDiner ? 0 : 1, building.roof, isDiner ? -0.6 : 0.8);
    food.scale.setScalar(isDiner ? 1.6 : 1);
    building.parts.add(food);
  }

  const neon = createNeonSign(shop, building.neonWidth);
  neon.model.position.set(...building.neon);
  const open = createOpenSign('#ff2d3d');
  open.model.position.set(...building.open);
  const hanging = createHangingSign(shop);
  hanging.model.position.set(...building.hanging);

  const model = merge(building.parts);
  model.add(neon.model, open.model, hanging.model);

  const neons = [neon.material, open.material];
  if (hanging.material) neons.push(hanging.material);
  return { model, solid: building.solid, neons, board: hanging.board };
}
