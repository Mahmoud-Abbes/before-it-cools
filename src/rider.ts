import * as THREE from 'three';
import { ball, box, cylinder, merge, paint, rod, shape } from './shapes';

/**
 * THE RIDER AND THE SCOOTER
 * Built from simple shapes. The front looks at +z, and +x is the left hand of the rider.
 * player.ts moves the parts that this file exports.
 */
const CREAM = paint('#f0dcb0', 0.35);
const CHROME = paint('#c9ced3', 0.25);
const BLACK = paint('#23232b', 0.6);
const TIRE = paint('#26262c', 0.95);
const HELMET = paint('#dca85c', 0.3);
const JACKET = paint('#9c5828');
const JACKET_DARK = paint('#6b3a1a');
const JEANS = paint('#3c5d80');
const DENIM_CUFF = paint('#7f9bb5');
const SKIN = paint('#f2b48a');
const LEATHER = paint('#6b3a1c', 0.6);
const CARDBOARD = '#d29a5b';

export const WHEEL_RADIUS = 0.29;

function createWheel(): THREE.Group {
  const parts = new THREE.Group();
  const tire = shape(new THREE.TorusGeometry(WHEEL_RADIUS - 0.08, 0.08, 10, 24), TIRE);
  tire.rotation.y = Math.PI / 2;
  const rim = cylinder(CHROME, 0.16, 0.16, 0.1, [0, 0, 0]);
  rim.rotation.z = Math.PI / 2;
  parts.add(tire, rim);
  // Five bolts, so that we can see the wheel turn.
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2;
    const bolt = box(BLACK, [0.115, 0.035, 0.035], [0, Math.sin(angle) * 0.1, Math.cos(angle) * 0.1]);
    parts.add(bolt);
  }
  return merge(parts);
}

export const frontWheel = createWheel();
export const backWheel = createWheel();

// --- The part that turns with the handlebar --------------------------------------------------

function createSteering(): THREE.Group {
  const parts = new THREE.Group();

  const fender = shape(new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), CREAM, [0, 0.33, 0.1]);
  fender.scale.set(0.15, 0.31, 0.37);
  fender.rotation.x = -0.12;

  const lamp = cylinder(CHROME, 0.125, 0.11, 0.08, [0, 1.04, -0.02]);
  const light = cylinder(paint('#fff3c4', 0.2, 0.9), 0.1, 0.1, 0.09, [0, 1.04, -0.01]);
  lamp.rotation.x = light.rotation.x = Math.PI / 2;

  parts.add(
    fender,
    rod(CREAM, [0, 0.55, 0.0], [0, 0.98, -0.16], 0.055),
    ball(CREAM, [0.17, 0.12, 0.17], [0, 1.04, -0.13]),
    lamp,
    light
  );
  for (const side of [-1, 1]) {
    parts.add(
      rod(CHROME, [side * 0.09, 0.55, 0.05], [side * 0.09, 0.3, 0.12], 0.025), // fork
      rod(CREAM, [side * 0.1, 1.05, -0.15], [side * 0.27, 1.08, -0.2], 0.035),
      rod(BLACK, [side * 0.27, 1.08, -0.2], [side * 0.42, 1.08, -0.24], 0.035), // grip
      ball(SKIN, [0.055, 0.06, 0.07], [side * 0.35, 1.1, -0.22]), // hand
      rod(CHROME, [side * 0.24, 1.1, -0.17], [side * 0.36, 1.36, -0.12], 0.012) // mirror
    );
    const mirror = cylinder(CHROME, 0.085, 0.085, 0.025, [side * 0.37, 1.42, -0.12]);
    mirror.rotation.x = Math.PI / 2;
    parts.add(mirror);
  }
  return merge(parts);
}

/** Turns left and right. The front wheel is inside, so it follows. */
export const steering = new THREE.Group();
steering.position.z = 0.6;
frontWheel.position.set(0, WHEEL_RADIUS, 0.12);
steering.add(createSteering(), frontWheel);

// --- The scooter ---------------------------------------------------------------------------------

function createScooter(): THREE.Group {
  const parts = new THREE.Group();

  // The big shield that protects the legs.
  const shield = ball(CREAM, [0.33, 0.44, 0.07], [0, 0.64, 0.43]);
  shield.rotation.x = -0.3;

  parts.add(
    shield,
    box(CREAM, [0.42, 0.07, 0.62], [0, 0.29, 0.12]), // floor
    box(BLACK, [0.34, 0.02, 0.5], [0, 0.335, 0.1]),
    ball(CREAM, [0.22, 0.27, 0.5], [0, 0.52, -0.5]), // body
    ball(BLACK, [0.18, 0.08, 0.36], [0, 0.78, -0.36]), // seat
    rod(CHROME, [-0.22, 0.25, -0.4], [-0.24, 0.25, -0.82], 0.045), // exhaust pipe
    ball(paint('#d92a2a', 0.3, 0.5), [0.07, 0.05, 0.04], [0, 0.6, -0.99]), // tail light
    box('#f4efe6', [0.2, 0.12, 0.02], [0, 0.44, -0.99]) // number plate
  );
  for (const side of [-1, 1]) {
    parts.add(ball(CREAM, [0.14, 0.2, 0.36], [side * 0.17, 0.46, -0.6])); // round sides
    for (const y of [0.42, 0.46, 0.5]) {
      parts.add(box(LEATHER, [0.02, 0.012, 0.16], [side * 0.305, y, -0.6])); // air grille
    }
    parts.add(rod(CHROME, [side * 0.16, 0.7, -0.75], [side * 0.16, 0.8, -1.15], 0.015)); // rack
  }

  // The delivery box, with two black straps.
  const [boxY, boxZ] = [1.02, -0.95];
  parts.add(
    box(CARDBOARD, [0.58, 0.4, 0.5], [0, boxY, boxZ]),
    box('#e0ad70', [0.62, 0.11, 0.54], [0, boxY + 0.2, boxZ])
  );
  for (const side of [-1, 1]) {
    parts.add(box(BLACK, [0.05, 0.54, 0.56], [side * 0.17, boxY + 0.01, boxZ]));
  }
  return merge(parts);
}

// --- The rider ---------------------------------------------------------------------------------------

function createRider(): THREE.Group {
  const parts = new THREE.Group();

  for (const side of [-1, 1]) {
    // Leg: hip, knee, ankle. Then the rolled cuff and the shoe.
    parts.add(
      rod(JEANS, [side * 0.11, 0.9, -0.3], [side * 0.17, 0.86, 0.1], 0.095),
      rod(JEANS, [side * 0.17, 0.86, 0.1], [side * 0.16, 0.5, 0.16], 0.08),
      cylinder(DENIM_CUFF, 0.095, 0.095, 0.08, [side * 0.16, 0.47, 0.165]),
      ball(LEATHER, [0.07, 0.065, 0.14], [side * 0.16, 0.4, 0.21]),
      box('#f7f3ea', [0.135, 0.035, 0.27], [side * 0.16, 0.36, 0.21])
    );
    // Arm: shoulder, elbow, hand. The hand itself is on the handlebar.
    parts.add(
      rod(JACKET, [side * 0.21, 1.33, -0.3], [side * 0.36, 1.12, -0.06], 0.08),
      rod(JACKET, [side * 0.36, 1.12, -0.06], [side * 0.35, 1.11, 0.27], 0.068),
      cylinder(JACKET_DARK, 0.072, 0.072, 0.05, [side * 0.35, 1.11, 0.29])
    );
    parts.children.at(-1)!.rotation.x = Math.PI / 2;
  }

  // The jacket: wide shoulders, elastic band at the bottom, collar, patches.
  const chest = ball(JACKET, [0.25, 0.3, 0.17], [0, 1.2, -0.31]);
  parts.add(
    chest,
    cylinder(JACKET, 0.22, 0.2, 0.3, [0, 1.05, -0.32]),
    cylinder(JACKET_DARK, 0.205, 0.195, 0.08, [0, 0.9, -0.32]),
    cylinder(JACKET_DARK, 0.1, 0.13, 0.1, [0, 1.46, -0.3]),
    box(JACKET_DARK, [0.02, 0.36, 0.02], [0, 1.18, -0.135]),
    box('#f0dcb0', [0.1, 0.04, 0.02], [0.11, 1.28, -0.16]),
    box('#f0dcb0', [0.02, 0.08, 0.08], [0.3, 1.27, -0.2])
  );

  // The messenger bag on the left hip, with the strap across the back and the chest.
  const strap = shape(new THREE.TorusGeometry(0.3, 0.022, 6, 32), LEATHER, [0.02, 1.14, -0.31]);
  strap.scale.set(1.12, 1, 0.66);
  strap.rotation.set(Math.PI / 2, 0.85, 0, 'ZYX');
  parts.add(
    strap,
    box(LEATHER, [0.12, 0.25, 0.32], [0.3, 0.9, -0.36]),
    box(JACKET, [0.14, 0.13, 0.33], [0.305, 0.97, -0.36]),
    box('#e8c15a', [0.02, 0.05, 0.05], [0.375, 0.9, -0.36])
  );

  // The head: face, hair, then the helmet with its black visor.
  const head = new THREE.Group();
  head.position.set(0, 1.67, -0.27);
  const smile = shape(new THREE.TorusGeometry(0.045, 0.009, 6, 12, Math.PI), JACKET_DARK, [0, -0.075, 0.185]);
  smile.rotation.z = Math.PI;
  const shell = shape(new THREE.SphereGeometry(0.255, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.6), HELMET);
  shell.scale.set(0.98, 1.02, 1.08);
  shell.rotation.x = -0.52; // open in front, closed behind
  const rim = shape(new THREE.TorusGeometry(0.242, 0.018, 8, 32), BLACK, [0, -0.07, 0.045]);
  rim.rotation.x = Math.PI / 2 - 0.52;
  const visor = shape(new THREE.CylinderGeometry(0.27, 0.29, 0.03, 24, 1, false, -1.15, 2.3), BLACK, [0, 0.085, 0.045]);
  visor.rotation.x = 0.22;
  const stripe = box(paint('#f0dcb0', 0.35), [0.05, 0.02, 0.2], [0, 0.262, -0.02]);
  head.add(
    ball(SKIN, [0.2, 0.21, 0.2], [0, -0.02, 0.01]),
    ball(SKIN, [0.025, 0.025, 0.025], [0, -0.03, 0.21]),
    ball(paint('#4a2a18'), [0.17, 0.05, 0.06], [0, 0.07, 0.165]),
    smile, shell, rim, visor, stripe
  );
  for (const side of [-1, 1]) {
    head.add(
      ball(paint('#1d1b22', 0.3), [0.02, 0.032, 0.015], [side * 0.075, 0.0, 0.197]),
      rod(BLACK, [side * 0.2, -0.06, 0.06], [side * 0.1, -0.21, 0.09], 0.016), // chin strap
      ball(BLACK, [0.03, 0.06, 0.06], [side * 0.235, -0.03, 0.02])
    );
  }
  parts.add(head);
  return merge(parts);
}

backWheel.position.set(0, WHEEL_RADIUS, -0.66);

export const riderModel = new THREE.Group();
riderModel.add(createScooter(), createRider(), steering, backWheel);
riderModel.scale.setScalar(1.1);
