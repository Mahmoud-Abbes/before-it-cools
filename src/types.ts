/**
 * Plain data contracts and ports for the game.
 * No classes or implementation details live here—only shared shapes
 * so every module (map, player, camera, HUD, session) stays decoupled.
 */

export type WallStyle = 'terracotta' | 'cream_brick' | 'ochre_brick' | 'sage_plaster';
export type RoofMaterial = 'terracotta' | 'slate' | 'terrace';
export type RoofShape = 'gable' | 'hipped' | 'flat';
export type AwningTheme = 'terracotta' | 'green' | 'amber';
export type Facing = 'north' | 'south' | 'east' | 'west';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface Building {
  id: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  wallStyle: WallStyle;
  roofMaterial: RoofMaterial;
  roofShape: RoofShape;
  roofAxis?: 'x' | 'z';
  facing: Facing;
  awning?: AwningTheme;
  hasLanterns?: boolean;
  hasFlowerBoxes?: boolean;
  hasSkylight?: boolean;
  floors: number;
  solid?: boolean;
}

export interface SpeedBump {
  id: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  axis: 'x' | 'z';
}

export interface GreeneryProp {
  x: number;
  z: number;
  kind: 'bush' | 'pot' | 'tree';
  scale: number;
}

export interface LampProp {
  x: number;
  z: number;
}

export interface SidewalkRect {
  x: number;
  z: number;
  width: number;
  depth: number;
}

/** Plain city map definition (bounds, roads, sidewalks, buildings, and props). */
export interface MapData {
  roadCoords: number[];
  roadWidth: number;
  worldHalfSize: number;
  playableHalfSize: number;
  sidewalks: SidewalkRect[];
  buildings: Building[];
  speedBumps: SpeedBump[];
  greenery: GreeneryProp[];
  lamps: LampProp[];
  spawn: { x: number; z: number; heading: number };
}

/** Mutable scooter & courier state updated each simulation tick. */
export interface PlayerState {
  x: number;
  y: number;
  z: number;
  /** Radians. 0 faces -Z (north), +PI/2 faces -X (left), -PI/2 faces +X (right). */
  heading: number;
  speed: number;
  steerAngle: number;
  wheelSpin: number;
  leanAngle: number;
  pitchAngle: number;
  bumpTimer: number;
  time: number;
}

/** Mutable 360° orbit camera state updated each simulation tick. */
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

/** Per-frame snapshot of keyboard and mouse look input. */
export interface MovementInput {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  mouseDeltaX: number;
  mouseDeltaY: number;
  recenterRequested: boolean;
  resetRequested: boolean;
}

/** Port implemented by player/controls.ts and injected into the game session. */
export interface InputPort {
  consumeInput(): MovementInput;
  detach(): void;
}

/** Port implemented by ui/hud.ts and injected into the game session. */
export interface HudView {
  render(player: PlayerState, camera: CameraState): void;
}

/** Port implemented by ui/scene.ts so the session stays renderer-agnostic. */
export interface SceneRenderer {
  render(player: PlayerState, camera: CameraState, dt: number): void;
  resize(): void;
  resetEffects(): void;
  dispose(): void;
}
