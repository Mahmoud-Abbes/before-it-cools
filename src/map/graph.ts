import type {
  Building,
  CityMap,
  GreeneryProp,
  LampProp,
  MapEdge,
  MapNode,
  SidewalkRect,
  SpeedBump,
} from '../types';

export const ROAD_COORDS = [-28, 0, 28];
export const ROAD_WIDTH = 9.2;
const HALF_ROAD = ROAD_WIDTH / 2;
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

// Four inner block sidewalks between roads [-28, 0] and [0, 28]
const blockCenters = [-14, 14];
const blockSize = 28 - ROAD_WIDTH; // 18.8

const sidewalks: SidewalkRect[] = [];
for (const bx of blockCenters) {
  for (const bz of blockCenters) {
    sidewalks.push({ x: bx, z: bz, width: blockSize, depth: blockSize });
  }
}

// Outer perimeter sidewalks wrapping the outer roads (out to ±38)
const outerCenter = 35.3;
const outerThick = 5.4;
const fullSpan = 76;
sidewalks.push(
  { x: 0, z: -outerCenter, width: fullSpan, depth: outerThick },
  { x: 0, z: outerCenter, width: fullSpan, depth: outerThick },
  { x: -outerCenter, z: 0, width: outerThick, depth: fullSpan - outerThick * 2 },
  { x: outerCenter, z: 0, width: outerThick, depth: fullSpan - outerThick * 2 }
);

// Cozy buildings styled after the warm brick townhouse reference
const buildings: Building[] = [
  // NW block (-14, -14): brick café & warm townhouse
  {
    id: 'b_nw_1',
    x: -17.2,
    z: -16.8,
    width: 7.4,
    depth: 7.8,
    height: 7.2,
    wallStyle: 'terracotta',
    roofStyle: 'terracotta',
    facing: 'east',
    awningColor: '#c95c3f',
    hasLanterns: true,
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
    roofStyle: 'slate',
    facing: 'south',
    awningColor: '#4f7d52',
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
    roofStyle: 'warm_flat',
    facing: 'south',
    hasLanterns: true,
    floors: 1,
    solid: true,
  },

  // NE block (14, -14): cozy corner bakery & apartments
  {
    id: 'b_ne_1',
    x: 11.2,
    z: -11.0,
    width: 7.6,
    depth: 6.8,
    height: 6.4,
    wallStyle: 'terracotta',
    roofStyle: 'warm_flat',
    facing: 'west',
    awningColor: '#b85a3a',
    hasLanterns: true,
    floors: 2,
    solid: true,
  },
  {
    id: 'b_ne_2',
    x: 18.0,
    z: -16.8,
    width: 6.8,
    depth: 7.4,
    height: 8.6,
    wallStyle: 'ochre_brick',
    roofStyle: 'terracotta',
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
    roofStyle: 'slate',
    facing: 'north',
    hasLanterns: true,
    floors: 2,
    solid: true,
  },

  // SW block (-14, 14): hero neighborhood brick houses flanking the spawn view
  {
    id: 'b_sw_1',
    x: -10.8,
    z: 10.8,
    width: 7.2,
    depth: 7.0,
    height: 6.6,
    wallStyle: 'terracotta',
    roofStyle: 'terracotta',
    facing: 'east',
    awningColor: '#d17b42',
    hasLanterns: true,
    floors: 2,
    solid: true,
  },
  {
    id: 'b_sw_2',
    x: -17.6,
    z: 16.8,
    width: 6.8,
    depth: 7.4,
    height: 7.8,
    wallStyle: 'cream_brick',
    roofStyle: 'warm_flat',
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
    height: 5.2,
    wallStyle: 'ochre_brick',
    roofStyle: 'slate',
    facing: 'east',
    hasLanterns: true,
    floors: 1,
    solid: true,
  },

  // SE block (14, 14): cozy pizzeria / burger shop & terracotta house
  {
    id: 'b_se_1',
    x: 11.0,
    z: 11.2,
    width: 7.4,
    depth: 7.2,
    height: 6.2,
    wallStyle: 'ochre_brick',
    roofStyle: 'warm_flat',
    facing: 'west',
    awningColor: '#4c7c57',
    hasLanterns: true,
    floors: 2,
    solid: true,
  },
  {
    id: 'b_se_2',
    x: 11.0,
    z: 18.2,
    width: 7.0,
    depth: 5.6,
    height: 5.6,
    wallStyle: 'terracotta',
    roofStyle: 'terracotta',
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
    height: 8.2,
    wallStyle: 'sage_plaster',
    roofStyle: 'slate',
    facing: 'east',
    hasLanterns: true,
    floors: 3,
    solid: true,
  },
];

// Decorative outer skyline row (beyond playable bounds so the horizon feels cozy and enclosed)
const outerBuildings: Array<{
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  wall: Building['wallStyle'];
  roof: Building['roofStyle'];
  facing: Building['facing'];
  floors: number;
}> = [
  // North side (behind -28 road)
  { x: -34, z: -41.5, w: 10, d: 6.5, h: 8.5, wall: 'cream_brick', roof: 'terracotta', facing: 'south', floors: 3 },
  { x: -20, z: -41.5, w: 11, d: 6.5, h: 7.0, wall: 'terracotta', roof: 'warm_flat', facing: 'south', floors: 2 },
  { x: -7, z: -41.8, w: 9, d: 6.5, h: 9.4, wall: 'ochre_brick', roof: 'slate', facing: 'south', floors: 3 },
  { x: 6, z: -41.5, w: 10, d: 6.5, h: 7.6, wall: 'terracotta', roof: 'terracotta', facing: 'south', floors: 2 },
  { x: 20, z: -41.5, w: 10, d: 6.5, h: 6.4, wall: 'sage_plaster', roof: 'warm_flat', facing: 'south', floors: 2 },
  { x: 34, z: -41.5, w: 10, d: 6.5, h: 8.2, wall: 'cream_brick', roof: 'terracotta', facing: 'south', floors: 2 },
  // South side
  { x: -32, z: 41.5, w: 10, d: 6.5, h: 7.4, wall: 'ochre_brick', roof: 'warm_flat', facing: 'north', floors: 2 },
  { x: -16, z: 41.5, w: 11, d: 6.5, h: 6.8, wall: 'terracotta', roof: 'terracotta', facing: 'north', floors: 2 },
  { x: 16, z: 41.5, w: 11, d: 6.5, h: 7.2, wall: 'cream_brick', roof: 'slate', facing: 'north', floors: 2 },
  { x: 32, z: 41.5, w: 10, d: 6.5, h: 8.0, wall: 'sage_plaster', roof: 'warm_flat', facing: 'north', floors: 2 },
  // West side
  { x: -41.5, z: -18, w: 6.5, d: 11, h: 7.8, wall: 'terracotta', roof: 'terracotta', facing: 'east', floors: 2 },
  { x: -41.5, z: 16, w: 6.5, d: 11, h: 8.4, wall: 'ochre_brick', roof: 'warm_flat', facing: 'east', floors: 3 },
  // East side
  { x: 41.5, z: -16, w: 6.5, d: 11, h: 7.2, wall: 'cream_brick', roof: 'slate', facing: 'west', floors: 2 },
  { x: 41.5, z: 18, w: 6.5, d: 11, h: 8.0, wall: 'terracotta', roof: 'terracotta', facing: 'west', floors: 2 },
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
    roofStyle: b.roof,
    facing: b.facing,
    hasLanterns: i % 2 === 0,
    floors: b.floors,
    solid: false,
  });
});

// Two subtle retro speed bumps so the rider can feel the road surface
const speedBumps: SpeedBump[] = [
  { id: 'sb_n', x: 0, z: -14, width: ROAD_WIDTH - 0.8, depth: 1.5, axis: 'x' },
  { id: 'sb_e', x: 14, z: 0, width: 1.5, depth: ROAD_WIDTH - 0.8, axis: 'z' },
];

// Cozy greenery: bushes, potted plants by doorsteps, and compact pixel trees on block corners
const greenery: GreeneryProp[] = [
  // Corner trees (on sidewalk corners, away from road & building collisions)
  { x: -6.1, z: -6.1, kind: 'tree', scale: 1.05 },
  { x: 6.1, z: -6.1, kind: 'tree', scale: 0.95 },
  { x: -6.1, z: 6.1, kind: 'tree', scale: 1.0 },
  { x: 6.1, z: 6.1, kind: 'tree', scale: 1.08 },
  { x: -21.8, z: -21.8, kind: 'tree', scale: 1.0 },
  { x: 21.8, z: -21.8, kind: 'tree', scale: 1.1 },
  { x: -21.8, z: 21.8, kind: 'tree', scale: 0.96 },
  { x: 21.8, z: 21.8, kind: 'tree', scale: 1.04 },
  // Outer border trees filling gaps along the far edges
  { x: -34, z: 0, kind: 'tree', scale: 1.0 },
  { x: 34, z: 0, kind: 'tree', scale: 1.0 },
  { x: 0, z: -34, kind: 'tree', scale: 0.95 },
  { x: 0, z: 34, kind: 'tree', scale: 0.95 },

  // Cozy bushes along brick walls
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

  // Potted plants near doorways (straight from the reference vibe!)
  { x: -6.4, z: 9.2, kind: 'pot', scale: 1.0 },
  { x: 6.4, z: 12.6, kind: 'pot', scale: 1.0 },
  { x: 6.4, z: -9.8, kind: 'pot', scale: 1.0 },
  { x: -6.4, z: -9.6, kind: 'pot', scale: 1.0 },
  { x: -6.4, z: 19.6, kind: 'pot', scale: 0.95 },
  { x: 6.4, z: 19.6, kind: 'pot', scale: 0.95 },
  { x: -12.6, z: -21.8, kind: 'pot', scale: 1.0 },
  { x: 12.8, z: -21.8, kind: 'pot', scale: 1.0 },
];

// Warm vintage street lamps on intersections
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

export const cityMap: CityMap = {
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
  // Start facing straight north (-Z) up the central brick-lined avenue
  spawn: { x: 0, z: 18, heading: 0 },
};

export const HALF_ROAD_WIDTH = HALF_ROAD;
