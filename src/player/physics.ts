import { sampleGroundHeight } from '../map/data';
import type { MapData, MovementInput, PlayerState } from '../types';

/**
 * Scooter physics & handling:
 * - Acceleration, braking, reverse, and coasting drag
 * - Steering, wheel spin, turn lean, and acceleration pitch
 * - Circle-vs-AABB building collision with wall sliding
 * - Smooth curb height transitions and speed bump bounce
 */

const MAX_SPEED = 14.5;
const MAX_REVERSE = -5.5;
const ACCEL = 21.0;
const BRAKE_DECEL = 26.0;
const COAST_DRAG = 11.5;
const MAX_STEER_VISUAL = 0.42;
const SCOOTER_RADIUS = 0.8;

export function createInitialPlayer(map: MapData): PlayerState {
  return {
    x: map.spawn.x,
    y: sampleGroundHeight(map.spawn.x, map.spawn.z, map),
    z: map.spawn.z,
    heading: map.spawn.heading,
    speed: 0,
    steerAngle: 0,
    wheelSpin: 0,
    leanAngle: 0,
    pitchAngle: 0,
    bumpTimer: 0,
    time: 0,
  };
}

/** Resets the player scooter back to the map spawn point. */
export function resetPlayer(player: PlayerState, map: MapData): void {
  Object.assign(player, createInitialPlayer(map));
}

/** Advances scooter movement, collisions, and visual lean/pitch for one frame. */
export function stepPlayer(
  player: PlayerState,
  input: MovementInput,
  map: MapData,
  dt: number
): void {
  player.time += dt;

  // 1. Throttle, brake, reverse, and coasting drag
  const prevSpeed = player.speed;
  if (input.forward && !input.backward) {
    const rate = player.speed < 0 ? BRAKE_DECEL : ACCEL;
    player.speed = Math.min(MAX_SPEED, player.speed + rate * dt);
  } else if (input.backward && !input.forward) {
    const rate = player.speed > 0 ? BRAKE_DECEL : ACCEL * 0.65;
    player.speed = Math.max(MAX_REVERSE, player.speed - rate * dt);
  } else {
    player.speed = approach(player.speed, 0, COAST_DRAG * dt);
  }

  // 2. Steering & heading rotation
  const steerInput = (input.left ? 1 : 0) - (input.right ? 1 : 0);
  const targetSteer = steerInput * MAX_STEER_VISUAL;
  player.steerAngle = approach(player.steerAngle, targetSteer, 4.8 * dt);

  if (steerInput !== 0) {
    const absSpeed = Math.abs(player.speed);
    const turnDir = player.speed < -0.25 ? -1 : 1;
    const turnFactor = absSpeed > 0.3 ? Math.min(1, 0.42 + absSpeed / 7.5) : 0.42;
    player.heading += steerInput * turnDir * 2.45 * turnFactor * dt;
  }

  // 3. Forward integration + solid building collision + playable bounds clamp
  const forwardX = -Math.sin(player.heading);
  const forwardZ = -Math.cos(player.heading);
  let nextX = player.x + forwardX * player.speed * dt;
  let nextZ = player.z + forwardZ * player.speed * dt;

  for (const b of map.buildings) {
    if (b.solid === false) continue;
    [nextX, nextZ] = resolveCircleAabb(
      nextX,
      nextZ,
      SCOOTER_RADIUS,
      b.x,
      b.z,
      b.width / 2,
      b.depth / 2
    );
  }

  const limit = map.playableHalfSize;
  const clampedX = Math.max(-limit, Math.min(limit, nextX));
  const clampedZ = Math.max(-limit, Math.min(limit, nextZ));

  const movedDist = Math.hypot(clampedX - player.x, clampedZ - player.z);
  const expectedDist = Math.abs(player.speed) * dt;
  if (expectedDist > 0.001 && movedDist < expectedDist * 0.55) {
    player.speed *= 0.72;
  }

  player.x = clampedX;
  player.z = clampedZ;

  // 4. Smooth ground height elevation when riding onto raised sandstone sidewalks
  const targetGroundY = sampleGroundHeight(player.x, player.z, map);
  player.y += (targetGroundY - player.y) * (1 - Math.exp(-16 * dt));

  // 5. Speed bump slowdown & bounce timer
  let onBump = false;
  for (const sb of map.speedBumps) {
    if (
      Math.abs(player.x - sb.x) <= sb.width / 2 + 0.3 &&
      Math.abs(player.z - sb.z) <= sb.depth / 2 + 0.3
    ) {
      onBump = true;
      break;
    }
  }
  if (onBump && Math.abs(player.speed) > 1.8) {
    player.speed *= Math.max(0.7, 1 - 1.9 * dt);
    if (player.bumpTimer <= 0) player.bumpTimer = 0.24;
  }
  if (player.bumpTimer > 0) {
    player.bumpTimer = Math.max(0, player.bumpTimer - dt);
  }

  // 6. Visual wheel roll, turn lean, and acceleration pitch
  player.wheelSpin -= (player.speed * dt) / 0.32;
  const speedRatio = Math.min(1, Math.abs(player.speed) / MAX_SPEED);
  const targetLean = steerInput * 0.16 * speedRatio * (player.speed < 0 ? -0.5 : 1);
  player.leanAngle = approach(player.leanAngle, targetLean, 2.4 * dt);

  const accel = (player.speed - prevSpeed) / dt;
  const targetPitch = Math.max(-0.07, Math.min(0.07, accel * 0.0032));
  player.pitchAngle = approach(player.pitchAngle, targetPitch, 1.5 * dt);
}

function approach(current: number, target: number, maxDelta: number): number {
  if (Math.abs(target - current) <= maxDelta) return target;
  return current + Math.sign(target - current) * maxDelta;
}

function resolveCircleAabb(
  px: number,
  pz: number,
  radius: number,
  bx: number,
  bz: number,
  halfW: number,
  halfD: number
): [number, number] {
  const closestX = Math.max(bx - halfW, Math.min(px, bx + halfW));
  const closestZ = Math.max(bz - halfD, Math.min(pz, bz + halfD));
  const dx = px - closestX;
  const dz = pz - closestZ;
  const distSq = dx * dx + dz * dz;

  if (distSq >= radius * radius) return [px, pz];

  if (distSq > 0.00001) {
    const dist = Math.sqrt(distSq);
    const push = radius - dist;
    return [px + (dx / dist) * push, pz + (dz / dist) * push];
  }

  const penX = halfW + radius - Math.abs(px - bx);
  const penZ = halfD + radius - Math.abs(pz - bz);
  if (penX < penZ) {
    return [px + (px >= bx ? penX : -penX), pz];
  }
  return [px, pz + (pz >= bz ? penZ : -penZ)];
}
