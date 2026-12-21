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
export type RoofStyle = 'terracotta' | 'slate' | 'warm_flat';
export type Facing = 'north' | 'south' | 'east' | 'west';

export interface Building {
  id: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  wallStyle: WallStyle;
  roofStyle: RoofStyle;
  facing: Facing;
  awningColor?: string;
  hasLanterns?: boolean;
  floors: number;
  solid?: boolean;
}

export interface SpeedBump {
  id: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  /** 'x' = bars run along X (road goes north-south), 'z' = bars run along Z (road goes east-west) */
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

export interface ScooterState {
  x: number;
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

export interface InputState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
}

export interface CityMap {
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
