import type { CityMap, InputState, ScooterState } from '../types';

const MAX_SPEED = 14.5;
const MAX_REVERSE = -5.5;
const ACCEL = 21.0;
const BRAKE_DECEL = 26.0;
const COAST_DRAG = 11.5;
const MAX_STEER_VISUAL = 0.42;
const SCOOTER_RADIUS = 0.8;

export function createScooterState(map: CityMap): ScooterState {
  return {
    x: map.spawn.x,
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

  // Fallback if center ever lands inside box
  const penX = halfW + radius - Math.abs(px - bx);
  const penZ = halfD + radius - Math.abs(pz - bz);
  if (penX < penZ) {
    return [px + (px >= bx ? penX : -penX), pz];
  }
  return [px, pz + (pz >= bz ? penZ : -penZ)];
}

export function stepScooterPhysics(
  scooter: ScooterState,
  input: InputState,
  map: CityMap,
  dt: number
): void {
  scooter.time += dt;

  // Throttle / brake / reverse
  const prevSpeed = scooter.speed;
  if (input.forward && !input.backward) {
    const rate = scooter.speed < 0 ? BRAKE_DECEL : ACCEL;
    scooter.speed = Math.min(MAX_SPEED, scooter.speed + rate * dt);
  } else if (input.backward && !input.forward) {
    const rate = scooter.speed > 0 ? BRAKE_DECEL : ACCEL * 0.65;
    scooter.speed = Math.max(MAX_REVERSE, scooter.speed - rate * dt);
  } else {
    scooter.speed = approach(scooter.speed, 0, COAST_DRAG * dt);
  }

  // Steering input: +1 = left (increases heading CCW around Y), -1 = right
  const steerInput = (input.left ? 1 : 0) - (input.right ? 1 : 0);
  const targetSteer = steerInput * MAX_STEER_VISUAL;
  scooter.steerAngle = approach(scooter.steerAngle, targetSteer, 4.8 * dt);

  if (steerInput !== 0) {
    const absSpeed = Math.abs(scooter.speed);
    const turnDir = scooter.speed < -0.25 ? -1 : 1;
    // Snappy turning while rolling; gentle pivot steering at low speed
    const turnFactor = absSpeed > 0.3 ? Math.min(1, 0.42 + absSpeed / 7.5) : 0.42;
    scooter.heading += steerInput * turnDir * 2.45 * turnFactor * dt;
  }

  // Move along facing direction (heading 0 faces -Z)
  const forwardX = -Math.sin(scooter.heading);
  const forwardZ = -Math.cos(scooter.heading);
  let nextX = scooter.x + forwardX * scooter.speed * dt;
  let nextZ = scooter.z + forwardZ * scooter.speed * dt;

  // Collide smoothly against solid buildings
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

  // Keep rider cleanly inside playable street/sidewalk bounds
  const limit = map.playableHalfSize;
  const clampedX = Math.max(-limit, Math.min(limit, nextX));
  const clampedZ = Math.max(-limit, Math.min(limit, nextZ));

  // Slightly damp speed when scraping walls or world boundary
  const dxMove = clampedX - scooter.x;
  const dzMove = clampedZ - scooter.z;
  const movedDist = Math.hypot(dxMove, dzMove);
  const expectedDist = Math.abs(scooter.speed) * dt;
  if (expectedDist > 0.001 && movedDist < expectedDist * 0.55) {
    scooter.speed *= 0.72;
  }

  scooter.x = clampedX;
  scooter.z = clampedZ;

  // Gentle speed bump slow-down & hop feedback
  let onBump = false;
  for (const sb of map.speedBumps) {
    if (
      Math.abs(scooter.x - sb.x) <= sb.width / 2 + 0.3 &&
      Math.abs(scooter.z - sb.z) <= sb.depth / 2 + 0.3
    ) {
      onBump = true;
      break;
    }
  }
  if (onBump && Math.abs(scooter.speed) > 1.8) {
    scooter.speed *= Math.max(0.7, 1 - 1.9 * dt);
    if (scooter.bumpTimer <= 0) scooter.bumpTimer = 0.24;
  }
  if (scooter.bumpTimer > 0) {
    scooter.bumpTimer = Math.max(0, scooter.bumpTimer - dt);
  }

  // Visual animations: wheel roll (negative X rotation rolls forward along -Z), lean, pitch
  scooter.wheelSpin -= (scooter.speed * dt) / 0.32;
  const speedRatio = Math.min(1, Math.abs(scooter.speed) / MAX_SPEED);
  const targetLean = steerInput * 0.16 * speedRatio * (scooter.speed < 0 ? -0.5 : 1);
  scooter.leanAngle = approach(scooter.leanAngle, targetLean, 2.4 * dt);

  const accel = (scooter.speed - prevSpeed) / dt;
  const targetPitch = Math.max(-0.07, Math.min(0.07, accel * 0.0032));
  scooter.pitchAngle = approach(scooter.pitchAngle, targetPitch, 1.5 * dt);
}
