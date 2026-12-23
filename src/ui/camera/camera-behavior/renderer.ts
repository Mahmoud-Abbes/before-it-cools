import { mat4LookAt, mat4Multiply, mat4Perspective, type Mat4 } from '../../maps/starter-map/gl';
import type { CameraInput, CameraObstacle, CameraState, CameraTarget, Vec3 } from './types';

export type { CameraInput, CameraObstacle, CameraState, CameraTarget, Vec3 } from './types';

/**
 * 360° GTA-style orbit & follow camera:
 * - Mouse movement orbits freely around the player.
 * - Driving without touching the mouse smoothly swings the camera behind the player.
 * - A spring-arm raycast against buildings prevents the camera from clipping inside walls.
 */

const MOUSE_SENSITIVITY = 0.0028;
const DEFAULT_CAM_PITCH = 0.56; // High third-person starting view (~32°)
const MIN_CAM_PITCH = 0.08; // Low street-level orbit
const MAX_CAM_PITCH = 1.18; // High aerial orbit (~68°)
const DEFAULT_CAM_DISTANCE = 12.2;
const MIN_CAM_DISTANCE = 0.6;
const CAM_COLLISION_PAD = 0.45; // Matches the 0.4 near plane so walls never clip
const TURN_FOLLOW_DELAY = 0.28;
const CRUISE_FOLLOW_DELAY = 0.65;

export function createCamera(heading = 0): CameraState {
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

/** Returns the camera's current orbit yaw in radians for HUD/minimap consumers. */
export function getCameraYaw(camera: CameraState): number {
  return camera.yaw;
}

/** Exits Pointer Lock so the user's cursor returns to normal (e.g. when opening the map). */
export function unlockCameraCursor(): void {
  if (document.pointerLockElement) {
    document.exitPointerLock?.();
  }
}

/** Snaps the camera directly behind the target's current heading. */
export function recenterCamera(camera: CameraState, heading: number): void {
  camera.yaw = heading;
  camera.pitch = DEFAULT_CAM_PITCH;
  camera.idleLookTime = 1;
}

/** Resets camera state back to the given heading and default orbit distance. */
export function resetCamera(camera: CameraState, heading: number): void {
  const fresh = createCamera(heading);
  fresh.pointerLocked = camera.pointerLocked;
  Object.assign(camera, fresh);
}

/** Converts spherical camera orbit angles into world-space eye and target coordinates. */
export function computeCameraEye(
  camera: CameraState,
  targetPos: { x: number; y: number; z: number }
): { eye: Vec3; target: Vec3 } {
  const cosPitch = Math.cos(camera.pitch);
  const offsetX = Math.sin(camera.yaw) * cosPitch * camera.effectiveDistance;
  const offsetY = Math.sin(camera.pitch) * camera.effectiveDistance;
  const offsetZ = Math.cos(camera.yaw) * cosPitch * camera.effectiveDistance;

  const target: Vec3 = {
    x: targetPos.x,
    y: targetPos.y + camera.targetY,
    z: targetPos.z,
  };

  const eye: Vec3 = {
    x: target.x + offsetX,
    // Never let camera sink beneath the asphalt
    y: Math.max(0.85, target.y + offsetY),
    z: target.z + offsetZ,
  };

  return { eye, target };
}

/** Computes the combined perspective * lookAt matrix for the WebGL renderer. */
export function computeCameraViewProj(
  camera: CameraState,
  targetPos: { x: number; y: number; z: number },
  aspect: number
): { viewProj: Mat4; eye: Vec3 } {
  const { eye, target } = computeCameraEye(camera, targetPos);
  const proj = mat4Perspective((48 * Math.PI) / 180, aspect, 0.4, 320);
  const view = mat4LookAt(eye.x, eye.y, eye.z, target.x, target.y, target.z);
  return { viewProj: mat4Multiply(proj, view), eye };
}

/** Updates camera orbit, auto-follow behind the player, and spring-arm collision distance. */
export function stepCamera(
  camera: CameraState,
  player: CameraTarget,
  input: CameraInput,
  obstacles: readonly CameraObstacle[],
  dt: number
): void {
  const movedMouse = input.mouseDeltaX !== 0 || input.mouseDeltaY !== 0;

  if (movedMouse) {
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
      const followRate = (steerActive ? 4.8 : 2.8) + Math.min(1.8, player.speed * 0.12);
      const alpha = 1 - Math.exp(-followRate * dt);
      camera.yaw = wrapAngle(camera.yaw + diff * alpha);
    }
  }

  // Spring-arm collision: snap IN immediately to prevent clipping; ease OUT smoothly
  const safeDist = computeSafeCameraDistance(player, camera, obstacles);
  if (safeDist < camera.effectiveDistance) {
    camera.effectiveDistance = safeDist;
  } else {
    camera.effectiveDistance += (safeDist - camera.effectiveDistance) * (1 - Math.exp(-6.5 * dt));
  }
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
  player: CameraTarget,
  camera: CameraState,
  obstacles: readonly CameraObstacle[]
): number {
  const ox = player.x;
  const oy = player.y + camera.targetY;
  const oz = player.z;

  const cosPitch = Math.cos(camera.pitch);
  const dx = Math.sin(camera.yaw) * cosPitch;
  const dy = Math.sin(camera.pitch);
  const dz = Math.cos(camera.yaw) * cosPitch;

  let safeDist = camera.distance;

  for (const b of obstacles) {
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
