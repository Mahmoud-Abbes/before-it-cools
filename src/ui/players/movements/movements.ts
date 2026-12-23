import type { CameraInput } from '../../camera/camera-behavior/renderer';
import type { MapData } from '../../maps/starter-map/types';
import type { PlayerState } from '../starter-player/types';

/**
 * Player input & scooter physics:
 * - AZERTY/QWERTY-safe keyboard bindings (`KeyboardEvent.code`)
 * - Pointer Lock mouse deltas for 360° camera look
 * - Scooter acceleration, braking, reverse, steering, building collision,
 *   sidewalk curb height, speed bumps, and visual lean/pitch.
 */

export interface MovementInput extends CameraInput {
  forward: boolean;
  backward: boolean;
  recenterRequested: boolean;
  resetRequested: boolean;
  mapToggleRequested: boolean;
}

export interface MovementControls {
  consumeInput(): MovementInput;
  detach(): void;
}

const MAX_SPEED = 14.5;
const MAX_REVERSE = -5.5;
const ACCEL = 21.0;
const BRAKE_DECEL = 26.0;
const COAST_DRAG = 11.5;
const MAX_STEER_VISUAL = 0.42;
const SCOOTER_RADIUS = 0.8;

/** Attaches keyboard & Pointer Lock listeners to the canvas. */
export function createMovementControls(
  canvas: HTMLCanvasElement,
  onPointerLockChange?: (locked: boolean) => void
): MovementControls {
  const state: MovementInput = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    mouseDeltaX: 0,
    mouseDeltaY: 0,
    recenterRequested: false,
    resetRequested: false,
    mapToggleRequested: false,
  };

  const setDriveKey = (code: string, pressed: boolean): boolean => {
    switch (code) {
      case 'KeyW':
      case 'ArrowUp':
        state.forward = pressed;
        return true;
      case 'KeyS':
      case 'ArrowDown':
        state.backward = pressed;
        return true;
      case 'KeyA':
      case 'ArrowLeft':
        state.left = pressed;
        return true;
      case 'KeyD':
      case 'ArrowRight':
        state.right = pressed;
        return true;
      default:
        return false;
    }
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.code === 'KeyR') {
      state.resetRequested = true;
      return;
    }
    if (e.code === 'KeyC') {
      state.recenterRequested = true;
      return;
    }
    if (e.code === 'KeyM' && !e.repeat) {
      state.mapToggleRequested = true;
      return;
    }
    if (setDriveKey(e.code, true)) {
      e.preventDefault();
    }
  };

  const onKeyUp = (e: KeyboardEvent) => {
    setDriveKey(e.code, false);
  };

  const onMouseMove = (e: MouseEvent) => {
    if (document.pointerLockElement !== canvas) return;
    state.mouseDeltaX += e.movementX;
    state.mouseDeltaY += e.movementY;
  };

  const onCanvasClick = () => {
    if (document.pointerLockElement !== canvas) {
      canvas.requestPointerLock?.();
    }
  };

  const onPointerLock = () => {
    onPointerLockChange?.(document.pointerLockElement === canvas);
  };

  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
  };

  const onBlur = () => {
    state.forward = false;
    state.backward = false;
    state.left = false;
    state.right = false;
    state.mouseDeltaX = 0;
    state.mouseDeltaY = 0;
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('blur', onBlur);
  document.addEventListener('pointerlockchange', onPointerLock);
  canvas.addEventListener('click', onCanvasClick);
  canvas.addEventListener('wheel', onWheel, { passive: false });

  return {
    consumeInput(): MovementInput {
      const snapshot: MovementInput = { ...state };
      state.mouseDeltaX = 0;
      state.mouseDeltaY = 0;
      state.recenterRequested = false;
      state.resetRequested = false;
      state.mapToggleRequested = false;
      return snapshot;
    },

    detach(): void {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('pointerlockchange', onPointerLock);
      canvas.removeEventListener('click', onCanvasClick);
      canvas.removeEventListener('wheel', onWheel);
    },
  };
}

/** Resets player position and motion back to the map spawn point. */
export function resetPlayerMovement(
  player: PlayerState,
  map: MapData,
  getGroundHeight: (x: number, z: number, map: MapData) => number
): void {
  player.x = map.spawn.x;
  player.y = getGroundHeight(map.spawn.x, map.spawn.z, map);
  player.z = map.spawn.z;
  player.heading = map.spawn.heading;
  player.speed = 0;
  player.steerAngle = 0;
  player.wheelSpin = 0;
  player.leanAngle = 0;
  player.pitchAngle = 0;
  player.bumpTimer = 0;
  player.time = 0;
}

/** Advances scooter movement, building collisions, curb height, and lean/pitch for one frame. */
export function stepPlayerMovement(
  player: PlayerState,
  input: MovementInput,
  map: MapData,
  getGroundHeight: (x: number, z: number, map: MapData) => number,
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

  // Bridge railings & river collision:
  // If already on a bridge, clamp X inside the bridge railings so you cannot fall off or teleport.
  // Otherwise, block Z at the riverbanks unless entering cleanly on a bridge.
  const currentBridge = map.bridges.find(
    (br) =>
      Math.abs(player.x - br.x) <= br.width / 2 &&
      Math.abs(player.z - br.z) <= br.length / 2
  );

  if (currentBridge) {
    const railMinX = currentBridge.x - currentBridge.width / 2 + SCOOTER_RADIUS + 0.35;
    const railMaxX = currentBridge.x + currentBridge.width / 2 - SCOOTER_RADIUS - 0.35;
    nextX = Math.max(railMinX, Math.min(railMaxX, nextX));
  } else {
    const enteringBridge = map.bridges.some(
      (br) => Math.abs(nextX - br.x) <= br.width / 2 - SCOOTER_RADIUS - 0.35
    );
    if (!enteringBridge) {
      const riverHalf = map.river.width / 2;
      const riverMinZ = map.river.z - riverHalf - SCOOTER_RADIUS;
      const riverMaxZ = map.river.z + riverHalf + SCOOTER_RADIUS;
      if (nextZ > riverMinZ && nextZ < riverMaxZ) {
        nextZ = player.z <= map.river.z ? riverMinZ : riverMaxZ;
      }
    }
  }

  const clampedX = Math.max(-map.playableHalfX, Math.min(map.playableHalfX, nextX));
  const clampedZ = Math.max(-map.playableHalfZ, Math.min(map.playableHalfZ, nextZ));

  const movedDist = Math.hypot(clampedX - player.x, clampedZ - player.z);
  const expectedDist = Math.abs(player.speed) * dt;
  if (expectedDist > 0.001 && movedDist < expectedDist * 0.55) {
    player.speed *= 0.72;
  }

  player.x = clampedX;
  player.z = clampedZ;

  // Smooth ground height elevation when riding onto raised sandstone sidewalks
  const targetGroundY = getGroundHeight(player.x, player.z, map);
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

  // Wheel roll, turn lean, and acceleration pitch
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
