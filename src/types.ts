export type NodeId = string;
export type EdgeId = string;

export interface MapNode {
  id: NodeId;
  x: number;
  z: number;
}

export interface MapEdge {
  id: EdgeId;
  from: NodeId;
  to: NodeId;
  baseCost: number;
  isAlley?: boolean;
}

export type WallStyle = 'terracotta' | 'cream_brick' | 'ochre_brick' | 'sage_plaster';
export type RoofMaterial = 'terracotta' | 'slate' | 'terrace';
export type RoofShape = 'gable' | 'hipped' | 'flat';
export type AwningTheme = 'terracotta' | 'green' | 'amber';
export type Facing = 'north' | 'south' | 'east' | 'west';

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

export interface CityMapData {
  roadCoords: number[];
  roadWidth: number;
  worldHalfSize: number;
  playableHalfSize: number;
  nodes: MapNode[];
  edges: MapEdge[];
  sidewalks: SidewalkRect[];
  buildings: Building[];
  speedBumps: SpeedBump[];
  greenery: GreeneryProp[];
  lamps: LampProp[];
  spawn: { x: number; z: number; heading: number };
}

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

export interface CameraState {
  /** Free 360° orbit yaw around player (radians). 0 places camera behind -Z looking north. */
  yaw: number;
  /** Vertical elevation angle (radians, clamped). */
  pitch: number;
  /** Desired distance from player pivot. */
  distance: number;
  /** Collision-safe spring-arm distance used when rendering. */
  effectiveDistance: number;
  /** Seconds since the last mouse look input (drives GTA turn-follow). */
  idleLookTime: number;
  /** World-space target pivot height. */
  targetY: number;
  pointerLocked: boolean;
}

export interface MovementInput {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  mouseDeltaX: number;
  mouseDeltaY: number;
  resetRequested: boolean;
}

export interface RenderFrame {
  dt: number;
  player: PlayerState;
  camera: CameraState;
}

export interface SceneCallbacks {
  onPointerLockChange?: (locked: boolean) => void;
}
