import type {
  Building,
  CityMapData,
  GreeneryProp,
  LampProp,
  MapEdge,
  MapNode,
  SidewalkRect,
  SpeedBump,
} from '../types';

export const ROAD_COORDS = [-28, 0, 28];
export const ROAD_WIDTH = 9.2;
const WORLD_HALF_SIZE = 44;
const PLAYABLE_HALF_SIZE = 36.2;

const nodes: MapNode[] = [
  { id: 'n_nw', x: -28, z: -28 },
  { id: 'n_n', x: 0, z: -28 },
  { id: 'n_ne', x: 28, z: -28 },
  { id: 'n_w', x: -28, z: 0 },
  { id: 'n_c', x: 0, z: 0 },
  { id: 'n_e', x: 28, z: 0 },
  { id: 'n_sw', x: -28, z: 28 },
  { id: 'n_s', x: 0, z: 28 },
  { id: 'n_se', x: 28, z: 28 },
];

const edges: MapEdge[] = [
  { id: 'e_nw_n', from: 'n_nw', to: 'n_n', baseCost: 28 },
  { id: 'e_n_ne', from: 'n_n', to: 'n_ne', baseCost: 28 },
  { id: 'e_w_c', from: 'n_w', to: 'n_c', baseCost: 28 },
  { id: 'e_c_e', from: 'n_c', to: 'n_e', baseCost: 28 },
  { id: 'e_sw_s', from: 'n_sw', to: 'n_s', baseCost: 28 },
  { id: 'e_s_se', from: 'n_s', to: 'n_se', baseCost: 28 },
  { id: 'e_nw_w', from: 'n_nw', to: 'n_w', baseCost: 28 },
  { id: 'e_w_sw', from: 'n_w', to: 'n_sw', baseCost: 28 },
  { id: 'e_n_c', from: 'n_n', to: 'n_c', baseCost: 28 },
  { id: 'e_c_s', from: 'n_c', to: 'n_s', baseCost: 28 },
  { id: 'e_ne_e', from: 'n_ne', to: 'n_e', baseCost: 28 },
  { id: 'e_e_se', from: 'n_e', to: 'n_se', baseCost: 28 },
];

const blockCenters = [-14, 14];
const blockSize = 28 - ROAD_WIDTH; // 18.8

const sidewalks: SidewalkRect[] = [];
for (const bx of blockCenters) {
  for (const bz of blockCenters) {
    sidewalks.push({ x: bx, z: bz, width: blockSize, depth: blockSize });
  }
}

const outerCenter = 35.3;
const outerThick = 5.4;
const fullSpan = 76;
sidewalks.push(
  { x: 0, z: -outerCenter, width: fullSpan, depth: outerThick },
  { x: 0, z: outerCenter, width: fullSpan, depth: outerThick },
  { x: -outerCenter, z: 0, width: outerThick, depth: fullSpan - outerThick * 2 },
  { x: outerCenter, z: 0, width: outerThick, depth: fullSpan - outerThick * 2 }
);

const buildings: Building[] = [
  // NW block
  {
    id: 'b_nw_1',
    x: -17.2,
    z: -16.8,
    width: 7.4,
    depth: 7.8,
    height: 7.0,
    wallStyle: 'terracotta',
    roofMaterial: 'terracotta',
    roofShape: 'gable',
    roofAxis: 'z',
    facing: 'east',
    awning: 'terracotta',
    hasLanterns: true,
    hasFlowerBoxes: true,
    floors: 2,
    solid: true,
  },
  {
    id: 'b_nw_2',
    x: -9.8,
    z: -10.8,
    width: 6.4,
    depth: 6.6,
    height: 5.8,
    wallStyle: 'cream_brick',
    roofMaterial: 'slate',
    roofShape: 'hipped',
    facing: 'south',
    awning: 'green',
    hasLanterns: true,
    floors: 2,
    solid: true,
  },
  {
    id: 'b_nw_3',
    x: -17.4,
    z: -9.2,
    width: 6.6,
    depth: 5.2,
    height: 4.8,
    wallStyle: 'ochre_brick',
    roofMaterial: 'terrace',
    roofShape: 'flat',
    hasSkylight: true,
    facing: 'south',
    hasLanterns: true,
    hasFlowerBoxes: true,
    floors: 1,
    solid: true,
  },

  // NE block
  {
    id: 'b_ne_1',
    x: 11.2,
    z: -11.0,
    width: 7.6,
    depth: 6.8,
    height: 6.2,
    wallStyle: 'terracotta',
    roofMaterial: 'terrace',
    roofShape: 'flat',
    hasSkylight: true,
    facing: 'west',
    awning: 'amber',
    hasLanterns: true,
    hasFlowerBoxes: true,
    floors: 2,
    solid: true,
  },
  {
    id: 'b_ne_2',
    x: 18.0,
    z: -16.8,
    width: 6.8,
    depth: 7.4,
    height: 8.2,
    wallStyle: 'ochre_brick',
    roofMaterial: 'terracotta',
    roofShape: 'hipped',
    facing: 'east',
    hasLanterns: true,
    floors: 3,
    solid: true,
  },
  {
    id: 'b_ne_3',
    x: 10.6,
    z: -18.2,
    width: 6.2,
    depth: 5.4,
    height: 5.4,
    wallStyle: 'sage_plaster',
    roofMaterial: 'slate',
    roofShape: 'gable',
    roofAxis: 'x',
    facing: 'north',
    hasLanterns: true,
    hasFlowerBoxes: true,
    floors: 2,
    solid: true,
  },

  // SW block (flanking spawn view)
  {
    id: 'b_sw_1',
    x: -10.8,
    z: 10.8,
    width: 7.2,
    depth: 7.0,
    height: 6.4,
    wallStyle: 'terracotta',
    roofMaterial: 'terracotta',
    roofShape: 'gable',
    roofAxis: 'z',
    facing: 'east',
    awning: 'amber',
    hasLanterns: true,
    hasFlowerBoxes: true,
    floors: 2,
    solid: true,
  },
  {
    id: 'b_sw_2',
    x: -17.6,
    z: 16.8,
    width: 6.8,
    depth: 7.4,
    height: 7.6,
    wallStyle: 'cream_brick',
    roofMaterial: 'terrace',
    roofShape: 'flat',
    hasSkylight: true,
    facing: 'west',
    hasLanterns: true,
    floors: 2,
    solid: true,
  },
  {
    id: 'b_sw_3',
    x: -10.6,
    z: 18.2,
    width: 6.6,
    depth: 5.4,
    height: 5.0,
    wallStyle: 'ochre_brick',
    roofMaterial: 'slate',
    roofShape: 'hipped',
    facing: 'east',
    hasLanterns: true,
    hasFlowerBoxes: true,
    floors: 1,
    solid: true,
  },

  // SE block (flanking spawn view)
  {
    id: 'b_se_1',
    x: 11.0,
    z: 11.2,
    width: 7.4,
    depth: 7.2,
    height: 6.2,
    wallStyle: 'ochre_brick',
    roofMaterial: 'terrace',
    roofShape: 'flat',
    hasSkylight: true,
    facing: 'west',
    awning: 'green',
    hasLanterns: true,
    hasFlowerBoxes: true,
    floors: 2,
    solid: true,
  },
  {
    id: 'b_se_2',
    x: 11.0,
    z: 18.2,
    width: 7.0,
    depth: 5.6,
    height: 5.4,
    wallStyle: 'terracotta',
    roofMaterial: 'terracotta',
    roofShape: 'gable',
    roofAxis: 'x',
    facing: 'west',
    hasLanterns: true,
    floors: 2,
    solid: true,
  },
  {
    id: 'b_se_3',
    x: 18.0,
    z: 14.2,
    width: 6.2,
    depth: 9.2,
    height: 8.0,
    wallStyle: 'sage_plaster',
    roofMaterial: 'slate',
    roofShape: 'gable',
    roofAxis: 'z',
    facing: 'east',
    hasLanterns: true,
    hasFlowerBoxes: true,
    floors: 3,
    solid: true,
  },
];

// Decorative outer skyline framing the neighborhood
const outerBuildings: Array<{
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  wall: Building['wallStyle'];
  mat: Building['roofMaterial'];
  shape: Building['roofShape'];
  axis?: 'x' | 'z';
  facing: Building['facing'];
  floors: number;
}> = [
  { x: -34, z: -41.5, w: 10, d: 6.5, h: 8.2, wall: 'cream_brick', mat: 'terracotta', shape: 'hipped', facing: 'south', floors: 3 },
  { x: -20, z: -41.5, w: 11, d: 6.5, h: 6.8, wall: 'terracotta', mat: 'terrace', shape: 'flat', facing: 'south', floors: 2 },
  { x: -7, z: -41.8, w: 9, d: 6.5, h: 8.8, wall: 'ochre_brick', mat: 'slate', shape: 'gable', axis: 'x', facing: 'south', floors: 3 },
  { x: 6, z: -41.5, w: 10, d: 6.5, h: 7.4, wall: 'terracotta', mat: 'terracotta', shape: 'gable', axis: 'x', facing: 'south', floors: 2 },
  { x: 20, z: -41.5, w: 10, d: 6.5, h: 6.4, wall: 'sage_plaster', mat: 'terrace', shape: 'flat', facing: 'south', floors: 2 },
  { x: 34, z: -41.5, w: 10, d: 6.5, h: 8.0, wall: 'cream_brick', mat: 'terracotta', shape: 'hipped', facing: 'south', floors: 2 },

  { x: -32, z: 41.5, w: 10, d: 6.5, h: 7.4, wall: 'ochre_brick', mat: 'terrace', shape: 'flat', facing: 'north', floors: 2 },
  { x: -16, z: 41.5, w: 11, d: 6.5, h: 6.8, wall: 'terracotta', mat: 'terracotta', shape: 'gable', axis: 'x', facing: 'north', floors: 2 },
  { x: 16, z: 41.5, w: 11, d: 6.5, h: 7.2, wall: 'cream_brick', mat: 'slate', shape: 'hipped', facing: 'north', floors: 2 },
  { x: 32, z: 41.5, w: 10, d: 6.5, h: 8.0, wall: 'sage_plaster', mat: 'terrace', shape: 'flat', facing: 'north', floors: 2 },

  { x: -41.5, z: -18, w: 6.5, d: 11, h: 7.6, wall: 'terracotta', mat: 'terracotta', shape: 'gable', axis: 'z', facing: 'east', floors: 2 },
  { x: -41.5, z: 16, w: 6.5, d: 11, h: 8.2, wall: 'ochre_brick', mat: 'terrace', shape: 'flat', facing: 'east', floors: 3 },

  { x: 41.5, z: -16, w: 6.5, d: 11, h: 7.2, wall: 'cream_brick', mat: 'slate', shape: 'gable', axis: 'z', facing: 'west', floors: 2 },
  { x: 41.5, z: 18, w: 6.5, d: 11, h: 7.8, wall: 'terracotta', mat: 'terracotta', shape: 'hipped', facing: 'west', floors: 2 },
];

outerBuildings.forEach((b, i) => {
  buildings.push({
    id: `b_out_${i}`,
    x: b.x,
    z: b.z,
    width: b.w,
    depth: b.d,
    height: b.h,
    wallStyle: b.wall,
    roofMaterial: b.mat,
    roofShape: b.shape,
    roofAxis: b.axis,
    facing: b.facing,
    hasLanterns: i % 2 === 0,
    hasSkylight: b.shape === 'flat' && i % 2 === 1,
    floors: b.floors,
    solid: false,
  });
});

const speedBumps: SpeedBump[] = [
  { id: 'sb_n', x: 0, z: -14, width: ROAD_WIDTH - 0.8, depth: 1.5, axis: 'x' },
  { id: 'sb_e', x: 14, z: 0, width: 1.5, depth: ROAD_WIDTH - 0.8, axis: 'z' },
];

const greenery: GreeneryProp[] = [
  { x: -6.1, z: -6.1, kind: 'tree', scale: 1.05 },
  { x: 6.1, z: -6.1, kind: 'tree', scale: 0.95 },
  { x: -6.1, z: 6.1, kind: 'tree', scale: 1.0 },
  { x: 6.1, z: 6.1, kind: 'tree', scale: 1.08 },
  { x: -21.8, z: -21.8, kind: 'tree', scale: 1.0 },
  { x: 21.8, z: -21.8, kind: 'tree', scale: 1.1 },
  { x: -21.8, z: 21.8, kind: 'tree', scale: 0.96 },
  { x: 21.8, z: 21.8, kind: 'tree', scale: 1.04 },
  { x: -34, z: 0, kind: 'tree', scale: 1.0 },
  { x: 34, z: 0, kind: 'tree', scale: 1.0 },
  { x: 0, z: -34, kind: 'tree', scale: 0.95 },
  { x: 0, z: 34, kind: 'tree', scale: 0.95 },

  { x: -6.3, z: 14.5, kind: 'bush', scale: 1.0 },
  { x: -6.3, z: 16.2, kind: 'bush', scale: 0.82 },
  { x: 6.3, z: 14.8, kind: 'bush', scale: 0.95 },
  { x: 6.3, z: 8.6, kind: 'bush', scale: 0.85 },
  { x: -6.3, z: -13.6, kind: 'bush', scale: 0.95 },
  { x: 6.3, z: -14.2, kind: 'bush', scale: 0.9 },
  { x: -13.6, z: -6.3, kind: 'bush', scale: 0.92 },
  { x: 14.5, z: -6.3, kind: 'bush', scale: 0.88 },
  { x: -14.4, z: 6.3, kind: 'bush', scale: 0.9 },
  { x: 14.6, z: 6.3, kind: 'bush', scale: 0.96 },

  { x: -6.4, z: 9.2, kind: 'pot', scale: 1.0 },
  { x: 6.4, z: 12.6, kind: 'pot', scale: 1.0 },
  { x: 6.4, z: -9.8, kind: 'pot', scale: 1.0 },
  { x: -6.4, z: -9.6, kind: 'pot', scale: 1.0 },
  { x: -6.4, z: 19.6, kind: 'pot', scale: 0.95 },
  { x: 6.4, z: 19.6, kind: 'pot', scale: 0.95 },
  { x: -12.6, z: -21.8, kind: 'pot', scale: 1.0 },
  { x: 12.8, z: -21.8, kind: 'pot', scale: 1.0 },
];

const lamps: LampProp[] = [
  { x: -5.4, z: 5.4 },
  { x: 5.4, z: -5.4 },
  { x: -5.4, z: 22.4 },
  { x: 5.4, z: 22.4 },
  { x: -5.4, z: -22.4 },
  { x: 5.4, z: -22.4 },
  { x: -22.4, z: -5.4 },
  { x: 22.4, z: 5.4 },
  { x: -22.4, z: 5.4 },
  { x: 22.4, z: -5.4 },
];

export const cityData: CityMapData = {
  roadCoords: ROAD_COORDS,
  roadWidth: ROAD_WIDTH,
  worldHalfSize: WORLD_HALF_SIZE,
  playableHalfSize: PLAYABLE_HALF_SIZE,
  nodes,
  edges,
  sidewalks,
  buildings,
  speedBumps,
  greenery,
  lamps,
  spawn: { x: 0, z: 18, heading: 0 },
};

export function sampleGroundHeight(x: number, z: number, map: CityMapData): number {
  for (const sw of map.sidewalks) {
    if (
      Math.abs(x - sw.x) <= sw.width / 2 &&
      Math.abs(z - sw.z) <= sw.depth / 2
    ) {
      return 0.22;
    }
  }
  return 0;
}
