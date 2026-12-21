import { sampleGroundHeight } from '../map/cityData';
import type { CameraState, CityMapData, MovementInput, PlayerState } from '../types';

const MAX_SPEED = 14.5;
const MAX_REVERSE = -5.5;
const ACCEL = 21.0;
const BRAKE_DECEL = 26.0;
const COAST_DRAG = 11.5;
const MAX_STEER_VISUAL = 0.42;
const SCOOTER_RADIUS = 0.8;

const MOUSE_SENSITIVITY = 0.0028;
const DEFAULT_CAM_PITCH = 0.56; // High third-person starting view (~32°)
const MIN_CAM_PITCH = 0.08; // Low street-level orbit
const MAX_CAM_PITCH = 1.18; // High aerial orbit (~68°)
const DEFAULT_CAM_DISTANCE = 12.2;
const MIN_CAM_DISTANCE = 0.6;
const CAM_COLLISION_PAD = 0.45; // Matches the 0.4 near plane so walls never clip
const TURN_FOLLOW_DELAY = 0.28;
const CRUISE_FOLLOW_DELAY = 0.65;

export function createInitialPlayer(map: CityMapData): PlayerState {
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

export function createInitialCamera(heading = 0): CameraState {
  return {
    yaw: heading,
    pitch: DEFAULT_CAM_PITCH,
    distance: DEFAULT_CAM_DISTANCE,
    effectiveDistance: DEFAULT_CAM_DISTANCE,
    idleLookTime: 1,
    targetY: 1.65,
    pointerLocked: false,
  };
}

export interface MovementController {
  consumeInput(): MovementInput;
  dispose(): void;
}

/**
 * Centralizes ALL keyboard bindings, pointer lock (hides cursor on click),
 * and raw 360° GTA-style mouse delta collection.
 */
export function createMovementController(
  canvas: HTMLCanvasElement,
  onRecenterCamera?: () => void
): MovementController {
  const input: MovementInput = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    mouseDeltaX: 0,
    mouseDeltaY: 0,
    resetRequested: false,
  };

  const setKey = (code: string, pressed: boolean): boolean => {
    switch (code) {
      case 'KeyW':
      case 'ArrowUp':
        input.forward = pressed;
        return true;
      case 'KeyS':
      case 'ArrowDown':
        input.backward = pressed;
        return true;
      case 'KeyA':
      case 'ArrowLeft':
        input.left = pressed;
        return true;
      case 'KeyD':
      case 'ArrowRight':
        input.right = pressed;
        return true;
      default:
        return false;
    }
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.code === 'KeyR') {
      input.resetRequested = true;
      return;
    }
    if (e.code === 'KeyC') {
      onRecenterCamera?.();
      return;
    }
    if (setKey(e.code, true)) {
      e.preventDefault();
    }
  };

  const onKeyUp = (e: KeyboardEvent) => {
    setKey(e.code, false);
  };

  const onMouseMove = (e: MouseEvent) => {
    // Only rotate camera when cursor is hidden via Pointer Lock (GTA style)
    if (document.pointerLockElement !== canvas) return;
    input.mouseDeltaX += e.movementX;
    input.mouseDeltaY += e.movementY;
  };

  const onCanvasClick = () => {
    if (document.pointerLockElement !== canvas) {
      canvas.requestPointerLock?.();
    }
  };

  const onWheel = (e: WheelEvent) => {
    // Prevent page bounce if pointer locked or focused on canvas
    e.preventDefault();
  };

  const onBlur = () => {
    input.forward = false;
    input.backward = false;
    input.left = false;
    input.right = false;
    input.mouseDeltaX = 0;
    input.mouseDeltaY = 0;
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('click', onCanvasClick);
  canvas.addEventListener('wheel', onWheel, { passive: false });

  return {
    consumeInput() {
      const snap: MovementInput = {
        forward: input.forward,
        backward: input.backward,
        left: input.left,
        right: input.right,
        mouseDeltaX: input.mouseDeltaX,
        mouseDeltaY: input.mouseDeltaY,
        resetRequested: input.resetRequested,
      };
      input.mouseDeltaX = 0;
      input.mouseDeltaY = 0;
      input.resetRequested = false;
      return snap;
    },

    dispose() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('blur', onBlur);
      canvas.removeEventListener('click', onCanvasClick);
      canvas.removeEventListener('wheel', onWheel);
    },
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

  const penX = halfW + radius - Math.abs(px - bx);
  const penZ = halfD + radius - Math.abs(pz - bz);
  if (penX < penZ) {
    return [px + (px >= bx ? penX : -penX), pz];
  }
  return [px, pz + (pz >= bz ? penZ : -penZ)];
}

function wrapAngle(angle: number): number {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

/** 3D slab ray-vs-AABB test returning nearest hit distance t in [0, maxDist], or null. */
function raycastAabb(
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  maxDist: number,
  minX: number,
  minY: number,
  minZ: number,
  maxX: number,
  maxY: number,
  maxZ: number
): number | null {
  let tMin = 0;
  let tMax = maxDist;

  if (Math.abs(dx) < 1e-6) {
    if (ox < minX || ox > maxX) return null;
  } else {
    const inv = 1 / dx;
    let t1 = (minX - ox) * inv;
    let t2 = (maxX - ox) * inv;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return null;
  }

  if (Math.abs(dy) < 1e-6) {
    if (oy < minY || oy > maxY) return null;
  } else {
    const inv = 1 / dy;
    let t1 = (minY - oy) * inv;
    let t2 = (maxY - oy) * inv;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return null;
  }

  if (Math.abs(dz) < 1e-6) {
    if (oz < minZ || oz > maxZ) return null;
  } else {
    const inv = 1 / dz;
    let t1 = (minZ - oz) * inv;
    let t2 = (maxZ - oz) * inv;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return null;
  }

  return tMin >= 0 && tMin <= maxDist ? tMin : null;
}

function computeSafeCameraDistance(
  player: PlayerState,
  camera: CameraState,
  map: CityMapData
): number {
  const ox = player.x;
  const oy = player.y + camera.targetY;
  const oz = player.z;

  const cosPitch = Math.cos(camera.pitch);
  const dx = Math.sin(camera.yaw) * cosPitch;
  const dy = Math.sin(camera.pitch);
  const dz = Math.cos(camera.yaw) * cosPitch;

  let safeDist = camera.distance;

  for (const b of map.buildings) {
    const roofMargin =
      b.roofShape === 'flat'
        ? 0.9
        : b.roofShape === 'gable'
          ? Math.min(2.7, Math.max(1.75, (b.roofAxis === 'x' ? b.depth : b.width) * 0.34)) + 0.35
          : Math.min(2.5, Math.max(1.65, Math.min(b.width, b.depth) * 0.33)) + 0.35;

    const hit = raycastAabb(
      ox,
      oy,
      oz,
      dx,
      dy,
      dz,
      safeDist,
      b.x - b.width / 2 - CAM_COLLISION_PAD,
      0,
      b.z - b.depth / 2 - CAM_COLLISION_PAD,
      b.x + b.width / 2 + CAM_COLLISION_PAD,
      0.22 + b.height + roofMargin,
      b.z + b.depth / 2 + CAM_COLLISION_PAD
    );

    if (hit !== null && hit < safeDist) {
      safeDist = hit;
    }
  }

  return Math.max(MIN_CAM_DISTANCE, safeDist);
}

/**
 * Updates free 360° GTA orbit camera:
 * - Mouse movement immediately orbits freely 360°.
 * - When driving forward / turning without touching the mouse, smoothly swings behind the scooter.
 * - Spring-arm raycast against every building & roof keeps the camera from clipping inside walls.
 */
export function stepCameraOrbit(
  camera: CameraState,
  player: PlayerState,
  input: MovementInput,
  map: CityMapData,
  dt: number
): void {
  const movedMouse = input.mouseDeltaX !== 0 || input.mouseDeltaY !== 0;

  if (movedMouse) {
    // Moving mouse right turns view right (clockwise from above)
    camera.yaw = wrapAngle(camera.yaw - input.mouseDeltaX * MOUSE_SENSITIVITY);
    camera.pitch = Math.max(
      MIN_CAM_PITCH,
      Math.min(MAX_CAM_PITCH, camera.pitch + input.mouseDeltaY * MOUSE_SENSITIVITY)
    );
    camera.idleLookTime = 0;
  } else {
    camera.idleLookTime += dt;
    const steerActive = input.left !== input.right;
    const delay = steerActive ? TURN_FOLLOW_DELAY : CRUISE_FOLLOW_DELAY;

    if (player.speed > 0.45 && camera.idleLookTime >= delay) {
      const diff = wrapAngle(player.heading - camera.yaw);
      const followRate =
        (steerActive ? 4.8 : 2.8) + Math.min(1.8, player.speed * 0.12);
      const alpha = 1 - Math.exp(-followRate * dt);
      camera.yaw = wrapAngle(camera.yaw + diff * alpha);
    }
  }

  // Spring-arm collision: snap IN immediately to prevent clipping; ease OUT smoothly
  const safeDist = computeSafeCameraDistance(player, camera, map);
  if (safeDist < camera.effectiveDistance) {
    camera.effectiveDistance = safeDist;
  } else {
    camera.effectiveDistance += (safeDist - camera.effectiveDistance) * (1 - Math.exp(-6.5 * dt));
  }
}

/** Updates scooter physics, steering, wall sliding, sidewalk curb height, and wheel/lean animations. */
export function stepPlayerMovement(
  player: PlayerState,
  input: MovementInput,
  map: CityMapData,
  dt: number
): void {
  player.time += dt;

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

  const steerInput = (input.left ? 1 : 0) - (input.right ? 1 : 0);
  const targetSteer = steerInput * MAX_STEER_VISUAL;
  player.steerAngle = approach(player.steerAngle, targetSteer, 4.8 * dt);

  if (steerInput !== 0) {
    const absSpeed = Math.abs(player.speed);
    const turnDir = player.speed < -0.25 ? -1 : 1;
    const turnFactor = absSpeed > 0.3 ? Math.min(1, 0.42 + absSpeed / 7.5) : 0.42;
    player.heading += steerInput * turnDir * 2.45 * turnFactor * dt;
  }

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

  // Smooth ground height elevation when riding onto raised sandstone sidewalks
  const targetGroundY = sampleGroundHeight(player.x, player.z, map);
  player.y += (targetGroundY - player.y) * (1 - Math.exp(-16 * dt));

  // Speed bump slowdown & bounce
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

  // Wheel roll (negative X rotation rolls forward along -Z), turn lean & pitch
  player.wheelSpin -= (player.speed * dt) / 0.32;
  const speedRatio = Math.min(1, Math.abs(player.speed) / MAX_SPEED);
  const targetLean = steerInput * 0.16 * speedRatio * (player.speed < 0 ? -0.5 : 1);
  player.leanAngle = approach(player.leanAngle, targetLean, 2.4 * dt);

  const accel = (player.speed - prevSpeed) / dt;
  const targetPitch = Math.max(-0.07, Math.min(0.07, accel * 0.0032));
  player.pitchAngle = approach(player.pitchAngle, targetPitch, 1.5 * dt);
}
