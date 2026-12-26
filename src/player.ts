import * as THREE from 'three';
import { Capsule } from 'three/addons/math/Capsule.js';
import { Octree } from 'three/addons/math/Octree.js';
import { solids } from './map/city';
import { findTile } from './map/layout';
import { backWheel, frontWheel, riderModel, steering, WHEEL_RADIUS } from './rider';
import { scene } from './scene';
import { playBump, updateScooterSound } from './sound';

/**
 * THE PLAYER
 * The keyboard, the collisions and the movement of the delivery rider (the 3D model is in rider.ts).
 */

const MAX_SPEED = 17; // meters per second
const MAX_REVERSE_SPEED = 5;
const ACCELERATION = 14;
const BRAKING = 30;
const TURN_SPEED = 2.4; // radians per second
const GRAVITY = 30;
const BODY_RADIUS = 0.7;
const STEPS_PER_FRAME = 5;

// --- 1. The 3D model ------------------------------------------------------------------------

const model = new THREE.Group();
model.add(riderModel);
model.rotation.order = 'YXZ'; // turn first, then lean
scene.add(model);

// For collisions, the player is a simple capsule (the shape of a pill).
const body = new Capsule(new THREE.Vector3(), new THREE.Vector3(), BODY_RADIUS);

/** The state of the player. Other files import it to know where the player is. */
export const player = {
  model,
  body,
  speed: 0,
  /** True when the player gives gas. For the smoke. */
  isAccelerating: false,
  /** Direction in radians. 0 looks south, Math.PI looks north. */
  heading: Math.PI,
};

// --- 2. The keyboard --------------------------------------------------------------------------

// Names of the keys that are pressed right now, for example 'KeyW'.
// event.code is the position of the key, so WASD also works as ZQSD on a French keyboard.
const pressedKeys = new Set<string>();

window.addEventListener('keydown', (event) => {
  pressedKeys.add(event.code);
  if (event.code === 'KeyR') respawn();
});
window.addEventListener('keyup', (event) => pressedKeys.delete(event.code));
window.addEventListener('blur', () => pressedKeys.clear());

/** Returns 1 when one of these keys is pressed, otherwise 0. */
const isPressed = (...codes: string[]) => (codes.some((code) => pressedKeys.has(code)) ? 1 : 0);

// --- 3. The collisions --------------------------------------------------------------------------

// The octree cuts the world into small cubes, to quickly find the walls close to the player.
const world = new Octree().fromGraphNode(solids);
let verticalSpeed = 0;

/** Puts the player back on the '@' of the city plan. */
function respawn(): void {
  const start = findTile('@');
  body.start.set(start.x, BODY_RADIUS, start.z);
  body.end.set(start.x, BODY_RADIUS + 0.8, start.z);
  verticalSpeed = 0;
  player.speed = 0;
  player.heading = Math.PI;
}
respawn();

/** Moves the body forward, then pushes it out of the walls and the ground. */
function moveBody(dt: number): void {
  verticalSpeed -= GRAVITY * dt;
  body.translate(
    new THREE.Vector3(
      Math.sin(player.heading) * player.speed * dt,
      verticalSpeed * dt,
      Math.cos(player.heading) * player.speed * dt
    )
  );

  const hit = world.capsuleIntersect(body);
  if (!hit) return;

  // "normal" is the direction to get out of the wall and "depth" is the distance.
  body.translate(hit.normal.clone().multiplyScalar(hit.depth));

  const isGround = hit.normal.y > 0.5;
  if (isGround) verticalSpeed = 0;
  else {
    // How fast the player goes into the wall: 0 when they ride along it.
    const intoWall = -(hit.normal.x * Math.sin(player.heading) + hit.normal.z * Math.cos(player.heading)) * player.speed;
    playBump(intoWall);
    player.speed = THREE.MathUtils.damp(player.speed, 0, 6, dt); // rubbing against a wall slows down
  }
}

// --- 4. The movement: called once per frame by main.ts ---------------------------------------------

/** dt is the time since the last frame, in seconds. "speed * dt" is the distance of this frame. */
export function updatePlayer(dt: number): void {
  const { clamp, damp } = THREE.MathUtils;
  const forward = isPressed('KeyW', 'ArrowUp') - isPressed('KeyS', 'ArrowDown'); // 1, 0 or -1
  const turn = isPressed('KeyA', 'ArrowLeft') - isPressed('KeyD', 'ArrowRight'); // 1, 0 or -1

  // Speed: accelerate or brake with the keys, or slow down slowly without them.
  const isBraking = forward * player.speed < 0;
  player.isAccelerating = forward !== 0 && !isBraking;
  updateScooterSound(dt, Math.abs(player.speed) / MAX_SPEED, isBraking && Math.abs(player.speed) > 5);
  if (forward !== 0) {
    player.speed += forward * (isBraking ? BRAKING : ACCELERATION) * dt;
    player.speed = clamp(player.speed, -MAX_REVERSE_SPEED, MAX_SPEED);
  } else {
    player.speed = damp(player.speed, 0, 1.5, dt);
  }

  // Direction: a motorcycle that does not move cannot turn.
  player.heading += turn * TURN_SPEED * clamp(player.speed / 6, -1, 1) * dt;

  // Move the body in small steps: with one big step, a fast player could jump through a wall.
  const oldHeight = body.start.y;
  for (let i = 0; i < STEPS_PER_FRAME; i++) moveBody(dt / STEPS_PER_FRAME);

  // Put the 3D model where the body is.
  model.position.copy(body.start);
  model.position.y -= BODY_RADIUS;

  // Visual effects: point the nose up on slopes, lean in turns, roll the wheels.
  const climb = body.start.y - oldHeight;
  const slope = Math.atan2(climb, Math.max(Math.abs(player.speed) * dt, 0.05)) * Math.sign(player.speed);
  const lean = -turn * 0.35 * clamp(player.speed / MAX_SPEED, 0, 1);
  model.rotation.x = damp(model.rotation.x, -slope, 10, dt);
  model.rotation.y = player.heading;
  model.rotation.z = damp(model.rotation.z, lean, 6, dt);

  steering.rotation.y = damp(steering.rotation.y, turn * 0.3, 10, dt);
  frontWheel.rotation.x += (player.speed / WHEEL_RADIUS) * dt;
  backWheel.rotation.x = frontWheel.rotation.x;
}
