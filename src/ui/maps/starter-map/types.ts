/** Plain data types for the expanded 3D city + countryside starter map. */

export type WallStyle =
  | 'terracotta'
  | 'cream_brick'
  | 'ochre_brick'
  | 'sage_plaster'
  | 'glass_blue'
  | 'glass_teal'
  | 'glass_gold'
  | 'marble'
  | 'barn_red';

export type RoofMaterial = 'terracotta' | 'slate' | 'terrace';
export type RoofShape = 'gable' | 'hipped' | 'flat';
export type AwningTheme = 'terracotta' | 'green' | 'amber';
export type Facing = 'north' | 'south' | 'east' | 'west';

export interface RoadSegment {
  x: number;
  z: number;
  width: number;
  length: number;
  axis: 'x' | 'z';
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
  /** Draws a storefront sign + outdoor striped bevel umbrella in front of the shop. */
  isShop?: boolean;
  signColor?: string;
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

export interface GroundPatch {
  x: number;
  z: number;
  width: number;
  depth: number;
  kind: 'grass' | 'dirt' | 'water' | 'pool' | 'driveway';
  y?: number;
}

export interface Bridge {
  x: number;
  z: number;
  width: number;
  /** Span length along Z. */
  length: number;
  deckHeight: number;
  rampLength: number;
}

export interface RiverBand {
  z: number;
  width: number;
}

export interface Gate {
  id: string;
  x: number;
  z: number;
  width: number;
  axis: 'x' | 'z';
  /** 0 = closed, 1 = fully open. */
  openAmount: number;
}

export interface CloudProp {
  x: number;
  y: number;
  z: number;
  scale: number;
  speed: number;
}

export interface MapNode {
  id: string;
  x: number;
  z: number;
  kind?: 'intersection' | 'bridge' | 'gate' | 'estate' | 'countryside' | 'endpoint';
}

export interface MapEdge {
  id: string;
  from: string;
  to: string;
  initialCost: number;
  currentElements: string[];
}

export interface MapData {
  roads: RoadSegment[];
  nodes: MapNode[];
  edges: MapEdge[];
  river: RiverBand;
  worldHalfX: number;
  worldHalfZ: number;
  playableHalfX: number;
  playableHalfZ: number;
  sidewalks: SidewalkRect[];
  groundPatches: GroundPatch[];
  bridges: Bridge[];
  gates: Gate[];
  clouds: CloudProp[];
  buildings: Building[];
  speedBumps: SpeedBump[];
  greenery: GreeneryProp[];
  lamps: LampProp[];
  spawn: { x: number; z: number; heading: number };
}
