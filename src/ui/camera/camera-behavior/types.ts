export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/** 360° GTA-style orbit & follow camera state. */
export interface CameraState {
  /** Free 360° orbit yaw around player (radians). 0 places camera behind -Z looking north. */
  yaw: number;
  /** Vertical elevation angle (radians, clamped). */
  pitch: number;
  /** Desired distance from player pivot. */
  distance: number;
  /** Collision-safe spring-arm distance used when rendering. */
  effectiveDistance: number;
  /** Seconds since the last mouse look input (drives auto-follow behind player). */
  idleLookTime: number;
  /** World-space target pivot height above the player's base. */
  targetY: number;
  pointerLocked: boolean;
}

/** Minimal player info the camera needs to follow. */
export interface CameraTarget {
  x: number;
  y: number;
  z: number;
  heading: number;
  speed: number;
}

/** Minimal input info the camera needs for orbit & turn-follow. */
export interface CameraInput {
  mouseDeltaX: number;
  mouseDeltaY: number;
  left: boolean;
  right: boolean;
}

/** Minimal building box shape for spring-arm wall collision. */
export interface CameraObstacle {
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  roofShape: 'gable' | 'hipped' | 'flat';
  roofAxis?: 'x' | 'z';
}
