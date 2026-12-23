import type {
  Bridge,
  Building,
  CloudProp,
  Gate,
  GreeneryProp,
  GroundPatch,
  LampProp,
  MapData,
  MapEdge,
  MapNode,
  RiverBand,
  RoadSegment,
  SidewalkRect,
  SpeedBump,
} from './types';

/**
 * Wide X-axis starter map (`playableHalfX = 148`, `playableHalfZ = 96`):
 * - Far West: Brick warehouse & arts quarter + West Countryside Bridge (x = -86)
 * - West-Center: Old Town & Market Quarter
 * - Center: Downtown Glass Financial District + Midtown Shops + Grand Central Bridge (x = 0)
 * - East-Center: Central City Park with pond + Gelateria + Residential
 * - Far East: Suburban hillside cottages
 * - North-West: Countryside meadows, dirt lanes, red barn, silo & cottages
 * - North-East: 3 fully enclosed gated rich estates with animated gates
 */

const WORLD_HALF_X = 160;
const WORLD_HALF_Z = 108;
const PLAYABLE_HALF_X = 148;
const PLAYABLE_HALF_Z = 96;

const river: RiverBand = {
  z: -24,
  width: 14,
};

const roads: RoadSegment[] = [
  // Main North-South Grand Avenue (crosses Grand Central Bridge at x = 0)
  { x: 0, z: -2, width: 9.2, length: 184, axis: 'z' },
  // West Countryside Road (crosses West Bridge at x = -86)
  { x: -86, z: -4, width: 8.0, length: 172, axis: 'z' },
  // Riverside Drive (South bank, spans most of the X-axis)
  { x: 0, z: -9, width: 8.2, length: 288, axis: 'x' },
  // Market Street (busy shop & midtown corridor)
  { x: -16, z: 22, width: 8.0, length: 220, axis: 'x' },
  // Old Town Lane (offset T-junction)
  { x: 18, z: 46, width: 7.4, length: 204, axis: 'x' },
  // South Boulevard
  { x: -4, z: 72, width: 8.2, length: 268, axis: 'x' },
  // West Market Cross-Street
  { x: -24, z: 18.5, width: 7.2, length: 55, axis: 'z' },
  // Mid-West Street
  { x: -58, z: 31.5, width: 7.4, length: 81, axis: 'z' },
  // Far West Harbor Street
  { x: -126, z: 31.5, width: 7.6, length: 81, axis: 'z' },
  // East Financial Street
  { x: 22, z: 6.5, width: 7.6, length: 31, axis: 'z' },
  // East Parkside Street
  { x: 44, z: 32.5, width: 7.2, length: 83, axis: 'z' },
  // East Suburban Street
  { x: 84, z: 31.5, width: 7.4, length: 81, axis: 'z' },
  // Far East Cul-de-sac Street
  { x: 128, z: 18.5, width: 7.4, length: 55, axis: 'z' },
  // North Estates Road (North of river, East side, reaches all 3 villas)
  { x: 64, z: -48, width: 7.8, length: 128, axis: 'x' },
];

const groundPatches: GroundPatch[] = [
  // Countryside green meadows (North-West & North-Center)
  { x: -72, z: -64, width: 146, depth: 66, kind: 'grass', y: 0.01 },
  // Countryside winding dirt lanes
  { x: -44, z: -44, width: 88, depth: 5.0, kind: 'dirt', y: 0.025 },
  { x: -44, z: -64, width: 5.2, depth: 40, kind: 'dirt', y: 0.025 },
  { x: -96, z: -72, width: 58, depth: 4.8, kind: 'dirt', y: 0.025 },
  { x: -116, z: -56, width: 5.0, depth: 34, kind: 'dirt', y: 0.025 },

  // Central City Park (East-Center, x: 50..78, z: -2..16)
  { x: 64, z: 7, width: 28, depth: 20, kind: 'grass', y: 0.03 },
  { x: 64, z: 7, width: 10, depth: 6.5, kind: 'pool', y: 0.05 },

  // Rich estates lawns (North-East, inside the 3 enclosed 4-sided walls)
  { x: 24, z: -73, width: 26, depth: 32, kind: 'grass', y: 0.01 },
  { x: 60, z: -73, width: 26, depth: 32, kind: 'grass', y: 0.01 },
  { x: 104, z: -73, width: 28, depth: 32, kind: 'grass', y: 0.01 },
  // Estate driveways from North Estates Road (z = -48) through gates (z = -56.6)
  { x: 24, z: -60, width: 7.2, depth: 18, kind: 'driveway', y: 0.03 },
  { x: 60, z: -60, width: 7.2, depth: 18, kind: 'driveway', y: 0.03 },
  { x: 104, z: -60, width: 7.2, depth: 18, kind: 'driveway', y: 0.03 },
  // Luxury pools inside each estate
  { x: 30, z: -80, width: 7.6, depth: 4.8, kind: 'pool', y: 0.04 },
  { x: 66, z: -80, width: 7.6, depth: 4.8, kind: 'pool', y: 0.04 },
  { x: 111, z: -80, width: 8.2, depth: 5.0, kind: 'pool', y: 0.04 },

  // Cool blue river running East-West at z = -24
  { x: 0, z: river.z, width: WORLD_HALF_X * 2 + 80, depth: river.width, kind: 'water', y: -0.25 },
];

const bridges: Bridge[] = [
  { x: 0, z: -24, width: 9.2, length: 26, deckHeight: 2.6, rampLength: 7 },
  { x: -86, z: -24, width: 8.0, length: 24, deckHeight: 2.2, rampLength: 6 },
];

const gates: Gate[] = [
  { id: 'gate_villa_1', x: 24, z: -56.6, width: 6.4, axis: 'x', openAmount: 0 },
  { id: 'gate_villa_2', x: 60, z: -56.6, width: 6.4, axis: 'x', openAmount: 0 },
  { id: 'gate_villa_3', x: 104, z: -56.6, width: 6.4, axis: 'x', openAmount: 0 },
];

const clouds: CloudProp[] = [
  { x: -135, y: 21, z: -62, scale: 1.4, speed: 1.1 },
  { x: -85, y: 23, z: -48, scale: 1.5, speed: 0.9 },
  { x: -28, y: 21, z: -68, scale: 1.5, speed: 1.0 },
  { x: 28, y: 22, z: -70, scale: 1.4, speed: 1.15 },
  { x: 88, y: 24, z: -52, scale: 1.6, speed: 0.95 },
  { x: 138, y: 20, z: -22, scale: 1.3, speed: 1.2 },
  { x: -112, y: 22, z: 14, scale: 1.4, speed: 1.05 },
  { x: -42, y: 24, z: 26, scale: 1.3, speed: 1.1 },
  { x: 34, y: 22, z: 38, scale: 1.4, speed: 1.0 },
  { x: 102, y: 23, z: 32, scale: 1.5, speed: 1.25 },
];

const sidewalks: SidewalkRect[] = [
  // Downtown West & East blocks
  { x: -12, z: 6.5, width: 14.8, depth: 23 },
  { x: 11, z: 6.5, width: 12.8, depth: 23 },
  { x: -41, z: 6.5, width: 26.8, depth: 23 },
  { x: 33, z: 6.5, width: 14.4, depth: 23 },
  // Midtown West & East blocks
  { x: -12, z: 34, width: 14.8, depth: 16.4 },
  { x: 22, z: 34, width: 34.8, depth: 16.4 },
  { x: -41, z: 34, width: 26.8, depth: 16.4 },
  // Old Town South blocks
  { x: -24, z: 59, width: 38.8, depth: 18 },
  { x: 22, z: 59, width: 34.8, depth: 18 },
  // Far West Harbor / Brick Quarter
  { x: -72, z: 6.5, width: 19.6, depth: 23 },
  { x: -106, z: 6.5, width: 32, depth: 23 },
  { x: -106, z: 34, width: 32, depth: 16.4 },
  { x: -92, z: 59, width: 58, depth: 18 },
  // Far East Suburban & Parkside Quarter
  { x: 64, z: 34, width: 32, depth: 16.4 },
  { x: 64, z: 59, width: 32, depth: 18 },
  { x: 106, z: 6.5, width: 34, depth: 23 },
  { x: 106, z: 34, width: 34, depth: 16.4 },
  // Riverbank stone promenades (South)
  { x: -43, z: -15, width: 76, depth: 3.8 },
  { x: 68, z: -15, width: 126, depth: 3.8 },
  { x: -116, z: -15, width: 50, depth: 3.8 },
];

const buildings: Building[] = [
  // === DOWNTOWN GLASS COMPANIES ===
  {
    id: 'b_corp_blue',
    x: -11.5,
    z: 3,
    width: 9.2,
    depth: 9.5,
    height: 21,
    wallStyle: 'glass_blue',
    roofMaterial: 'terrace',
    roofShape: 'flat',
    hasSkylight: true,
    facing: 'east',
    floors: 6,
    solid: true,
  },
  {
    id: 'b_corp_teal',
    x: 11,
    z: 3,
    width: 9.2,
    depth: 9.8,
    height: 25,
    wallStyle: 'glass_teal',
    roofMaterial: 'terrace',
    roofShape: 'flat',
    hasSkylight: true,
    facing: 'west',
    floors: 7,
    solid: true,
  },
  {
    id: 'b_corp_gold',
    x: -12,
    z: 13.5,
    width: 8.2,
    depth: 7.5,
    height: 16,
    wallStyle: 'glass_gold',
    roofMaterial: 'terrace',
    roofShape: 'flat',
    hasSkylight: true,
    facing: 'east',
    floors: 5,
    solid: true,
  },
  {
    id: 'b_corp_east_tower',
    x: 32,
    z: 3,
    width: 8.8,
    depth: 9.2,
    height: 18.5,
    wallStyle: 'glass_blue',
    roofMaterial: 'terrace',
    roofShape: 'flat',
    hasSkylight: true,
    facing: 'west',
    floors: 5,
    solid: true,
  },

  // === TOWN SHOPS (exact (x, z) matching shops/shop-data.ts) ===
  {
    id: 'b_shop_pizza',
    x: -10.5,
    z: 31,
    width: 8.4,
    depth: 7.6,
    height: 6.2,
    wallStyle: 'terracotta',
    roofMaterial: 'terracotta',
    roofShape: 'gable',
    roofAxis: 'z',
    facing: 'east',
    awning: 'terracotta',
    isShop: true,
    signColor: '#e8563a',
    hasLanterns: true,
    hasFlowerBoxes: true,
    floors: 2,
    solid: true,
  },
  {
    id: 'b_shop_burger',
    x: 10.5,
    z: 31,
    width: 8.4,
    depth: 7.6,
    height: 6.0,
    wallStyle: 'ochre_brick',
    roofMaterial: 'terrace',
    roofShape: 'flat',
    hasSkylight: true,
    facing: 'west',
    awning: 'amber',
    isShop: true,
    signColor: '#f2b138',
    hasLanterns: true,
    floors: 2,
    solid: true,
  },
  {
    id: 'b_shop_coffee',
    x: -10.5,
    z: 57,
    width: 8.2,
    depth: 7.6,
    height: 5.8,
    wallStyle: 'cream_brick',
    roofMaterial: 'slate',
    roofShape: 'hipped',
    facing: 'east',
    awning: 'green',
    isShop: true,
    signColor: '#569c65',
    hasLanterns: true,
    hasFlowerBoxes: true,
    floors: 2,
    solid: true,
  },
  {
    id: 'b_shop_sushi',
    x: 10.5,
    z: 57,
    width: 8.2,
    depth: 7.6,
    height: 6.4,
    wallStyle: 'sage_plaster',
    roofMaterial: 'slate',
    roofShape: 'gable',
    roofAxis: 'z',
    facing: 'west',
    awning: 'terracotta',
    isShop: true,
    signColor: '#e66c5c',
    hasLanterns: true,
    floors: 2,
    solid: true,
  },
  {
    id: 'b_shop_taco',
    x: -34,
    z: 14,
    width: 8.0,
    depth: 7.0,
    height: 5.2,
    wallStyle: 'ochre_brick',
    roofMaterial: 'terracotta',
    roofShape: 'flat',
    facing: 'east',
    awning: 'amber',
    isShop: true,
    signColor: '#f29e38',
    hasLanterns: true,
    floors: 1,
    solid: true,
  },
  {
    id: 'b_shop_gelato',
    x: 32,
    z: 14,
    width: 8.0,
    depth: 7.0,
    height: 5.4,
    wallStyle: 'cream_brick',
    roofMaterial: 'terracotta',
    roofShape: 'hipped',
    facing: 'west',
    awning: 'green',
    isShop: true,
    signColor: '#76c77c',
    hasLanterns: true,
    hasFlowerBoxes: true,
    floors: 1,
    solid: true,
  },

  // === RESIDENTIAL TOWNHOUSES & APARTMENTS ===
  { id: 'b_res_1', x: 11, z: 13.5, width: 8.4, depth: 7.2, height: 9.0, wallStyle: 'cream_brick', roofMaterial: 'terracotta', roofShape: 'hipped', facing: 'west', hasFlowerBoxes: true, hasLanterns: true, floors: 3, solid: true },
  { id: 'b_res_2', x: 21, z: 31, width: 8.4, depth: 7.8, height: 8.4, wallStyle: 'sage_plaster', roofMaterial: 'slate', roofShape: 'gable', roofAxis: 'x', facing: 'north', hasFlowerBoxes: true, floors: 3, solid: true },
  { id: 'b_res_3', x: 32, z: 31, width: 8.2, depth: 7.8, height: 7.8, wallStyle: 'terracotta', roofMaterial: 'terracotta', roofShape: 'hipped', facing: 'north', hasFlowerBoxes: true, floors: 2, solid: true },
  { id: 'b_res_4', x: -34, z: 32, width: 8.2, depth: 8.0, height: 8.8, wallStyle: 'cream_brick', roofMaterial: 'slate', roofShape: 'gable', roofAxis: 'z', facing: 'east', hasFlowerBoxes: true, hasLanterns: true, floors: 3, solid: true },
  { id: 'b_res_5', x: -46, z: 32, width: 8.4, depth: 8.0, height: 7.2, wallStyle: 'terracotta', roofMaterial: 'terracotta', roofShape: 'hipped', facing: 'west', hasFlowerBoxes: true, floors: 2, solid: true },
  { id: 'b_res_6', x: -46, z: 6, width: 8.8, depth: 9.2, height: 9.6, wallStyle: 'ochre_brick', roofMaterial: 'slate', roofShape: 'hipped', facing: 'west', hasFlowerBoxes: true, floors: 3, solid: true },
  { id: 'b_res_7', x: -22, z: 57, width: 8.8, depth: 8.2, height: 8.6, wallStyle: 'terracotta', roofMaterial: 'terracotta', roofShape: 'gable', roofAxis: 'x', facing: 'north', hasFlowerBoxes: true, floors: 3, solid: true },
  { id: 'b_res_8', x: -34, z: 59, width: 9.0, depth: 8.6, height: 7.4, wallStyle: 'sage_plaster', roofMaterial: 'slate', roofShape: 'hipped', facing: 'south', hasFlowerBoxes: true, floors: 2, solid: true },
  { id: 'b_res_9', x: 22, z: 58, width: 8.6, depth: 8.0, height: 8.4, wallStyle: 'cream_brick', roofMaterial: 'terracotta', roofShape: 'gable', roofAxis: 'x', facing: 'north', hasFlowerBoxes: true, floors: 3, solid: true },
  { id: 'b_res_10', x: 33, z: 59, width: 8.4, depth: 8.4, height: 9.2, wallStyle: 'ochre_brick', roofMaterial: 'slate', roofShape: 'hipped', facing: 'east', hasFlowerBoxes: true, floors: 3, solid: true },

  // === FAR WEST HARBOR / WAREHOUSE & BRICK QUARTER ===
  { id: 'b_west_wh1', x: -72, z: 4, width: 12, depth: 10, height: 8.2, wallStyle: 'terracotta', roofMaterial: 'slate', roofShape: 'gable', roofAxis: 'x', facing: 'west', floors: 2, solid: true },
  { id: 'b_west_wh2', x: -104, z: 4, width: 13, depth: 10.5, height: 9.4, wallStyle: 'ochre_brick', roofMaterial: 'terrace', roofShape: 'flat', hasSkylight: true, facing: 'east', floors: 2, solid: true },
  { id: 'b_west_loft1', x: -108, z: 32, width: 10, depth: 8.5, height: 10.2, wallStyle: 'cream_brick', roofMaterial: 'slate', roofShape: 'hipped', facing: 'north', hasFlowerBoxes: true, floors: 3, solid: true },
  { id: 'b_west_loft2', x: -72, z: 58, width: 11, depth: 9.0, height: 8.6, wallStyle: 'terracotta', roofMaterial: 'terracotta', roofShape: 'gable', roofAxis: 'z', facing: 'south', hasFlowerBoxes: true, floors: 3, solid: true },
  { id: 'b_west_loft3', x: -106, z: 58, width: 11, depth: 8.8, height: 7.4, wallStyle: 'sage_plaster', roofMaterial: 'terracotta', roofShape: 'hipped', facing: 'north', hasFlowerBoxes: true, floors: 2, solid: true },

  // === FAR EAST PARKSIDE & SUBURBAN QUARTER ===
  { id: 'b_east_apt1', x: 58, z: 33, width: 9.6, depth: 8.2, height: 8.8, wallStyle: 'cream_brick', roofMaterial: 'terracotta', roofShape: 'hipped', facing: 'north', hasFlowerBoxes: true, floors: 3, solid: true },
  { id: 'b_east_apt2', x: 70, z: 34, width: 9.0, depth: 8.0, height: 7.6, wallStyle: 'sage_plaster', roofMaterial: 'slate', roofShape: 'gable', roofAxis: 'x', facing: 'east', hasFlowerBoxes: true, floors: 2, solid: true },
  { id: 'b_east_sub1', x: 104, z: 6, width: 10.5, depth: 8.6, height: 6.4, wallStyle: 'terracotta', roofMaterial: 'terracotta', roofShape: 'hipped', facing: 'south', hasFlowerBoxes: true, hasLanterns: true, floors: 2, solid: true },
  { id: 'b_east_sub2', x: 104, z: 34, width: 10.0, depth: 8.2, height: 5.8, wallStyle: 'cream_brick', roofMaterial: 'slate', roofShape: 'gable', roofAxis: 'z', facing: 'west', hasFlowerBoxes: true, floors: 2, solid: true },
  { id: 'b_east_sub3', x: 64, z: 58, width: 10.5, depth: 8.8, height: 7.2, wallStyle: 'ochre_brick', roofMaterial: 'terracotta', roofShape: 'hipped', facing: 'south', hasFlowerBoxes: true, floors: 2, solid: true },

  // === COUNTRYSIDE (North-West: barns, silo & cottages) ===
  { id: 'b_country_barn1', x: -56, z: -62, width: 11.5, depth: 8.5, height: 6.8, wallStyle: 'barn_red', roofMaterial: 'slate', roofShape: 'gable', roofAxis: 'x', facing: 'east', floors: 1, solid: true },
  { id: 'b_country_barn2', x: -108, z: -62, width: 11.0, depth: 8.2, height: 6.4, wallStyle: 'barn_red', roofMaterial: 'slate', roofShape: 'gable', roofAxis: 'z', facing: 'south', floors: 1, solid: true },
  { id: 'b_country_cottage_1', x: -32, z: -56, width: 7.6, depth: 6.8, height: 4.8, wallStyle: 'cream_brick', roofMaterial: 'terracotta', roofShape: 'gable', roofAxis: 'z', facing: 'west', hasFlowerBoxes: true, hasLanterns: true, floors: 1, solid: true },
  { id: 'b_country_cottage_2', x: -68, z: -48, width: 7.4, depth: 6.6, height: 4.6, wallStyle: 'sage_plaster', roofMaterial: 'terracotta', roofShape: 'hipped', facing: 'south', hasFlowerBoxes: true, floors: 1, solid: true },
  { id: 'b_country_cottage_3', x: -128, z: -48, width: 7.8, depth: 6.8, height: 4.8, wallStyle: 'ochre_brick', roofMaterial: 'terracotta', roofShape: 'hipped', facing: 'east', hasFlowerBoxes: true, floors: 1, solid: true },

  // === RICH HOUSES / 3 FULLY ENCLOSED 4-WALL GATED ESTATES (North-East) ===
  { id: 'b_villa_1', x: 24, z: -74, width: 13.0, depth: 9.2, height: 7.6, wallStyle: 'marble', roofMaterial: 'terracotta', roofShape: 'hipped', facing: 'south', hasLanterns: true, hasFlowerBoxes: true, floors: 2, solid: true },
  { id: 'b_villa_2', x: 60, z: -74, width: 13.0, depth: 9.2, height: 7.8, wallStyle: 'marble', roofMaterial: 'slate', roofShape: 'hipped', facing: 'south', hasLanterns: true, hasFlowerBoxes: true, floors: 2, solid: true },
  { id: 'b_villa_3', x: 104, z: -74, width: 14.0, depth: 9.6, height: 8.2, wallStyle: 'marble', roofMaterial: 'terracotta', roofShape: 'hipped', facing: 'south', hasLanterns: true, hasFlowerBoxes: true, floors: 2, solid: true },

  // Estate 1 walls (x: 11..37, z: -89..-56.6)
  { id: 'v1_front_l', x: 15.8, z: -56.6, width: 9.6, depth: 1.0, height: 2.3, wallStyle: 'marble', roofMaterial: 'terrace', roofShape: 'flat', facing: 'south', floors: 1, solid: true },
  { id: 'v1_front_r', x: 32.2, z: -56.6, width: 9.6, depth: 1.0, height: 2.3, wallStyle: 'marble', roofMaterial: 'terrace', roofShape: 'flat', facing: 'south', floors: 1, solid: true },
  { id: 'v1_west', x: 11.0, z: -72.8, width: 1.0, depth: 32.4, height: 2.3, wallStyle: 'marble', roofMaterial: 'terrace', roofShape: 'flat', facing: 'west', floors: 1, solid: true },
  { id: 'v1_east', x: 37.0, z: -72.8, width: 1.0, depth: 32.4, height: 2.3, wallStyle: 'marble', roofMaterial: 'terrace', roofShape: 'flat', facing: 'east', floors: 1, solid: true },
  { id: 'v1_back', x: 24.0, z: -89.0, width: 27.0, depth: 1.0, height: 2.3, wallStyle: 'marble', roofMaterial: 'terrace', roofShape: 'flat', facing: 'north', floors: 1, solid: true },

  // Estate 2 walls (x: 47..73, z: -89..-56.6)
  { id: 'v2_front_l', x: 51.8, z: -56.6, width: 9.6, depth: 1.0, height: 2.3, wallStyle: 'marble', roofMaterial: 'terrace', roofShape: 'flat', facing: 'south', floors: 1, solid: true },
  { id: 'v2_front_r', x: 68.2, z: -56.6, width: 9.6, depth: 1.0, height: 2.3, wallStyle: 'marble', roofMaterial: 'terrace', roofShape: 'flat', facing: 'south', floors: 1, solid: true },
  { id: 'v2_west', x: 47.0, z: -72.8, width: 1.0, depth: 32.4, height: 2.3, wallStyle: 'marble', roofMaterial: 'terrace', roofShape: 'flat', facing: 'west', floors: 1, solid: true },
  { id: 'v2_east', x: 73.0, z: -72.8, width: 1.0, depth: 32.4, height: 2.3, wallStyle: 'marble', roofMaterial: 'terrace', roofShape: 'flat', facing: 'east', floors: 1, solid: true },
  { id: 'v2_back', x: 60.0, z: -89.0, width: 27.0, depth: 1.0, height: 2.3, wallStyle: 'marble', roofMaterial: 'terrace', roofShape: 'flat', facing: 'north', floors: 1, solid: true },

  // Estate 3 walls (x: 90..118, z: -89..-56.6)
  { id: 'v3_front_l', x: 95.3, z: -56.6, width: 10.6, depth: 1.0, height: 2.3, wallStyle: 'marble', roofMaterial: 'terrace', roofShape: 'flat', facing: 'south', floors: 1, solid: true },
  { id: 'v3_front_r', x: 112.7, z: -56.6, width: 10.6, depth: 1.0, height: 2.3, wallStyle: 'marble', roofMaterial: 'terrace', roofShape: 'flat', facing: 'south', floors: 1, solid: true },
  { id: 'v3_west', x: 90.0, z: -72.8, width: 1.0, depth: 32.4, height: 2.3, wallStyle: 'marble', roofMaterial: 'terrace', roofShape: 'flat', facing: 'west', floors: 1, solid: true },
  { id: 'v3_east', x: 118.0, z: -72.8, width: 1.0, depth: 32.4, height: 2.3, wallStyle: 'marble', roofMaterial: 'terrace', roofShape: 'flat', facing: 'east', floors: 1, solid: true },
  { id: 'v3_back', x: 104.0, z: -89.0, width: 29.0, depth: 1.0, height: 2.3, wallStyle: 'marble', roofMaterial: 'terrace', roofShape: 'flat', facing: 'north', floors: 1, solid: true },
];

const speedBumps: SpeedBump[] = [
  { id: 'sb_ave_mid', x: 0, z: 38, width: 8.4, depth: 1.5, axis: 'x' },
  { id: 'sb_ave_n', x: 0, z: 8, width: 8.4, depth: 1.5, axis: 'x' },
  { id: 'sb_estate', x: 14, z: -48, width: 1.5, depth: 7.0, axis: 'z' },
  { id: 'sb_west', x: -72, z: 22, width: 1.5, depth: 7.0, axis: 'z' },
];

const greenery: GreeneryProp[] = [
  // City & Park trees
  { x: -5.6, z: 16, kind: 'tree', scale: 0.95 },
  { x: 5.6, z: 16, kind: 'tree', scale: 1.0 },
  { x: -5.6, z: 40, kind: 'tree', scale: 1.0 },
  { x: 5.6, z: 40, kind: 'tree', scale: 0.95 },
  { x: 54, z: 2, kind: 'tree', scale: 1.15 },
  { x: 74, z: 2, kind: 'tree', scale: 1.1 },
  { x: 54, z: 12, kind: 'tree', scale: 1.1 },
  { x: 74, z: 12, kind: 'tree', scale: 1.15 },
  { x: -94, z: 16, kind: 'tree', scale: 1.0 },
  { x: 118, z: 16, kind: 'tree', scale: 1.05 },

  // Countryside orchards & forest
  { x: -16, z: -38, kind: 'tree', scale: 1.2 },
  { x: -30, z: -38, kind: 'tree', scale: 1.25 },
  { x: -48, z: -38, kind: 'tree', scale: 1.15 },
  { x: -72, z: -60, kind: 'tree', scale: 1.3 },
  { x: -128, z: -72, kind: 'tree', scale: 1.3 },
  { x: -136, z: -40, kind: 'tree', scale: 1.25 },
  { x: -40, z: -82, kind: 'tree', scale: 1.2 },
  { x: -20, z: -76, kind: 'tree', scale: 1.15 },

  // Estate garden trees & pots
  { x: 15, z: -64, kind: 'tree', scale: 1.1 },
  { x: 33, z: -64, kind: 'tree', scale: 1.1 },
  { x: 51, z: -64, kind: 'tree', scale: 1.1 },
  { x: 69, z: -64, kind: 'tree', scale: 1.1 },
  { x: 95, z: -64, kind: 'tree', scale: 1.1 },
  { x: 113, z: -64, kind: 'tree', scale: 1.1 },
  { x: 19.8, z: -55.2, kind: 'pot', scale: 1.05 },
  { x: 28.2, z: -55.2, kind: 'pot', scale: 1.05 },
  { x: 55.8, z: -55.2, kind: 'pot', scale: 1.05 },
  { x: 64.2, z: -55.2, kind: 'pot', scale: 1.05 },
  { x: 99.8, z: -55.2, kind: 'pot', scale: 1.05 },
  { x: 108.2, z: -55.2, kind: 'pot', scale: 1.05 },
];

const lamps: LampProp[] = [
  { x: -5.2, z: 12 },
  { x: 5.2, z: 12 },
  { x: -5.2, z: 34 },
  { x: 5.2, z: 34 },
  { x: -5.2, z: 58 },
  { x: 5.2, z: 58 },
  { x: -5.2, z: -42 },
  { x: 5.2, z: -42 },
  { x: -81, z: 12 },
  { x: 18, z: -43.5 },
  { x: 54, z: -43.5 },
  { x: 96, z: -43.5 },
];

/** Public consumable graph nodes for the starter map road network. */
export const mapNodes: MapNode[] = [
  // Grand Avenue (x = 0)
  { id: 'n_grand_n', x: 0, z: -94, kind: 'endpoint' },
  { id: 'n_grand_estates', x: 0, z: -48, kind: 'intersection' },
  { id: 'n_grand_dirt', x: 0, z: -44, kind: 'countryside' },
  { id: 'n_bridge_center_n', x: 0, z: -37, kind: 'bridge' },
  { id: 'n_bridge_center_s', x: 0, z: -11, kind: 'bridge' },
  { id: 'n_ave_riverside', x: 0, z: -9, kind: 'intersection' },
  { id: 'n_ave_market', x: 0, z: 22, kind: 'intersection' },
  { id: 'n_ave_oldtown', x: 0, z: 46, kind: 'intersection' },
  { id: 'n_ave_south', x: 0, z: 72, kind: 'intersection' },
  { id: 'n_grand_s', x: 0, z: 90, kind: 'endpoint' },

  // West Countryside Road (x = -86)
  { id: 'n_west_n', x: -86, z: -90, kind: 'endpoint' },
  { id: 'n_west_dirt_n', x: -86, z: -72, kind: 'countryside' },
  { id: 'n_west_dirt_s', x: -86, z: -44, kind: 'countryside' },
  { id: 'n_bridge_west_n', x: -86, z: -36, kind: 'bridge' },
  { id: 'n_bridge_west_s', x: -86, z: -12, kind: 'bridge' },
  { id: 'n_west_riverside', x: -86, z: -9, kind: 'intersection' },
  { id: 'n_west_market', x: -86, z: 22, kind: 'intersection' },
  { id: 'n_west_oldtown', x: -86, z: 46, kind: 'intersection' },
  { id: 'n_west_south', x: -86, z: 72, kind: 'intersection' },
  { id: 'n_west_s', x: -86, z: 82, kind: 'endpoint' },

  // Countryside dirt lane junctions (North-West)
  { id: 'n_dirt_mid_s', x: -44, z: -44, kind: 'countryside' },
  { id: 'n_dirt_mid_n', x: -44, z: -84, kind: 'countryside' },
  { id: 'n_dirt_far_nw', x: -116, z: -72, kind: 'countryside' },
  { id: 'n_dirt_far_sw', x: -116, z: -39, kind: 'countryside' },
  { id: 'n_dirt_far_e', x: -67, z: -72, kind: 'countryside' },

  // North Estates Road & gated villas (z = -48, -56.6, -69)
  { id: 'n_estates_v1', x: 24, z: -48, kind: 'intersection' },
  { id: 'n_estates_v2', x: 60, z: -48, kind: 'intersection' },
  { id: 'n_estates_v3', x: 104, z: -48, kind: 'intersection' },
  { id: 'n_estates_e', x: 128, z: -48, kind: 'endpoint' },
  { id: 'n_gate_v1', x: 24, z: -56.6, kind: 'gate' },
  { id: 'n_gate_v2', x: 60, z: -56.6, kind: 'gate' },
  { id: 'n_gate_v3', x: 104, z: -56.6, kind: 'gate' },
  { id: 'n_villa_1', x: 24, z: -69, kind: 'estate' },
  { id: 'n_villa_2', x: 60, z: -69, kind: 'estate' },
  { id: 'n_villa_3', x: 104, z: -69, kind: 'estate' },

  // Riverside Drive (z = -9)
  { id: 'n_riv_w_end', x: -144, z: -9, kind: 'endpoint' },
  { id: 'n_riv_harbor', x: -126, z: -9, kind: 'intersection' },
  { id: 'n_riv_midw', x: -58, z: -9, kind: 'intersection' },
  { id: 'n_riv_wmarket', x: -24, z: -9, kind: 'intersection' },
  { id: 'n_riv_fin', x: 22, z: -9, kind: 'intersection' },
  { id: 'n_riv_park', x: 44, z: -9, kind: 'intersection' },
  { id: 'n_riv_sub', x: 84, z: -9, kind: 'intersection' },
  { id: 'n_riv_cul', x: 128, z: -9, kind: 'intersection' },
  { id: 'n_riv_e_end', x: 144, z: -9, kind: 'endpoint' },

  // Market Street (z = 22)
  { id: 'n_mkt_harbor', x: -126, z: 22, kind: 'intersection' },
  { id: 'n_mkt_midw', x: -58, z: 22, kind: 'intersection' },
  { id: 'n_mkt_wmarket', x: -24, z: 22, kind: 'intersection' },
  { id: 'n_mkt_fin', x: 22, z: 22, kind: 'intersection' },
  { id: 'n_mkt_park', x: 44, z: 22, kind: 'intersection' },
  { id: 'n_mkt_sub', x: 84, z: 22, kind: 'intersection' },
  { id: 'n_mkt_e_end', x: 94, z: 22, kind: 'endpoint' },

  // Old Town Lane (z = 46)
  { id: 'n_old_midw', x: -58, z: 46, kind: 'intersection' },
  { id: 'n_old_wmarket', x: -24, z: 46, kind: 'intersection' },
  { id: 'n_old_park', x: 44, z: 46, kind: 'intersection' },
  { id: 'n_old_sub', x: 84, z: 46, kind: 'intersection' },
  { id: 'n_old_e_end', x: 120, z: 46, kind: 'endpoint' },

  // South Boulevard (z = 72)
  { id: 'n_sth_w_end', x: -138, z: 72, kind: 'endpoint' },
  { id: 'n_sth_harbor', x: -126, z: 72, kind: 'intersection' },
  { id: 'n_sth_midw', x: -58, z: 72, kind: 'intersection' },
  { id: 'n_sth_park', x: 44, z: 72, kind: 'intersection' },
  { id: 'n_sth_sub', x: 84, z: 72, kind: 'intersection' },
  { id: 'n_sth_e_end', x: 130, z: 72, kind: 'endpoint' },

  // Far East Cul-de-sac (x = 128)
  { id: 'n_cul_mkt', x: 128, z: 22, kind: 'endpoint' },
  { id: 'n_cul_old', x: 128, z: 46, kind: 'endpoint' },
];

const nodeById = new Map(mapNodes.map((n) => [n.id, n]));

function makeEdge(
  id: string,
  from: string,
  to: string,
  currentElements: string[] = []
): MapEdge {
  const a = nodeById.get(from)!;
  const b = nodeById.get(to)!;
  return {
    id,
    from,
    to,
    initialCost: Number(Math.hypot(b.x - a.x, b.z - a.z).toFixed(2)),
    currentElements,
  };
}

/** Public consumable graph edges with `initialCost` and `currentElements`. */
export const mapEdges: MapEdge[] = [
  // Grand Avenue (North-South, x = 0)
  makeEdge('e_grand_1', 'n_grand_n', 'n_grand_estates'),
  makeEdge('e_grand_2', 'n_grand_estates', 'n_grand_dirt'),
  makeEdge('e_grand_3', 'n_grand_dirt', 'n_bridge_center_n'),
  makeEdge('e_grand_bridge', 'n_bridge_center_n', 'n_bridge_center_s', ['bridge']),
  makeEdge('e_grand_4', 'n_bridge_center_s', 'n_ave_riverside'),
  makeEdge('e_grand_5', 'n_ave_riverside', 'n_ave_market', ['speed_bump:sb_ave_n']),
  makeEdge('e_grand_6', 'n_ave_market', 'n_ave_oldtown', ['speed_bump:sb_ave_mid', 'shop:shop_pizza_bella', 'shop:shop_burger_dock']),
  makeEdge('e_grand_7', 'n_ave_oldtown', 'n_ave_south', ['shop:shop_espresso_corner', 'shop:shop_sakura_sushi']),
  makeEdge('e_grand_8', 'n_ave_south', 'n_grand_s'),

  // West Countryside Road (North-South, x = -86)
  makeEdge('e_west_1', 'n_west_n', 'n_west_dirt_n'),
  makeEdge('e_west_2', 'n_west_dirt_n', 'n_west_dirt_s'),
  makeEdge('e_west_3', 'n_west_dirt_s', 'n_bridge_west_n'),
  makeEdge('e_west_bridge', 'n_bridge_west_n', 'n_bridge_west_s', ['bridge']),
  makeEdge('e_west_4', 'n_bridge_west_s', 'n_west_riverside'),
  makeEdge('e_west_5', 'n_west_riverside', 'n_west_market'),
  makeEdge('e_west_6', 'n_west_market', 'n_west_oldtown'),
  makeEdge('e_west_7', 'n_west_oldtown', 'n_west_south'),
  makeEdge('e_west_8', 'n_west_south', 'n_west_s'),

  // Countryside Dirt Lanes
  makeEdge('e_dirt_1', 'n_grand_dirt', 'n_dirt_mid_s', ['dirt_lane']),
  makeEdge('e_dirt_2', 'n_dirt_mid_s', 'n_west_dirt_s', ['dirt_lane']),
  makeEdge('e_dirt_3', 'n_dirt_mid_s', 'n_dirt_mid_n', ['dirt_lane']),
  makeEdge('e_dirt_4', 'n_west_dirt_n', 'n_dirt_far_e', ['dirt_lane']),
  makeEdge('e_dirt_5', 'n_west_dirt_n', 'n_dirt_far_nw', ['dirt_lane']),
  makeEdge('e_dirt_6', 'n_dirt_far_nw', 'n_dirt_far_sw', ['dirt_lane']),

  // North Estates Road & Gated Driveways
  makeEdge('e_est_1', 'n_grand_estates', 'n_estates_v1', ['speed_bump:sb_estate']),
  makeEdge('e_est_2', 'n_estates_v1', 'n_estates_v2'),
  makeEdge('e_est_3', 'n_estates_v2', 'n_estates_v3'),
  makeEdge('e_est_4', 'n_estates_v3', 'n_estates_e'),
  makeEdge('e_v1_gate', 'n_estates_v1', 'n_gate_v1', ['driveway', 'gate:gate_villa_1']),
  makeEdge('e_v1_drive', 'n_gate_v1', 'n_villa_1', ['driveway']),
  makeEdge('e_v2_gate', 'n_estates_v2', 'n_gate_v2', ['driveway', 'gate:gate_villa_2']),
  makeEdge('e_v2_drive', 'n_gate_v2', 'n_villa_2', ['driveway']),
  makeEdge('e_v3_gate', 'n_estates_v3', 'n_gate_v3', ['driveway', 'gate:gate_villa_3']),
  makeEdge('e_v3_drive', 'n_gate_v3', 'n_villa_3', ['driveway']),

  // Riverside Drive (z = -9)
  makeEdge('e_riv_1', 'n_riv_w_end', 'n_riv_harbor'),
  makeEdge('e_riv_2', 'n_riv_harbor', 'n_west_riverside'),
  makeEdge('e_riv_3', 'n_west_riverside', 'n_riv_midw'),
  makeEdge('e_riv_4', 'n_riv_midw', 'n_riv_wmarket'),
  makeEdge('e_riv_5', 'n_riv_wmarket', 'n_ave_riverside'),
  makeEdge('e_riv_6', 'n_ave_riverside', 'n_riv_fin'),
  makeEdge('e_riv_7', 'n_riv_fin', 'n_riv_park'),
  makeEdge('e_riv_8', 'n_riv_park', 'n_riv_sub'),
  makeEdge('e_riv_9', 'n_riv_sub', 'n_riv_cul'),
  makeEdge('e_riv_10', 'n_riv_cul', 'n_riv_e_end'),

  // Market Street (z = 22)
  makeEdge('e_mkt_1', 'n_mkt_harbor', 'n_west_market'),
  makeEdge('e_mkt_2', 'n_west_market', 'n_mkt_midw', ['speed_bump:sb_west']),
  makeEdge('e_mkt_3', 'n_mkt_midw', 'n_mkt_wmarket', ['shop:shop_taco_plaza']),
  makeEdge('e_mkt_4', 'n_mkt_wmarket', 'n_ave_market'),
  makeEdge('e_mkt_5', 'n_ave_market', 'n_mkt_fin'),
  makeEdge('e_mkt_6', 'n_mkt_fin', 'n_mkt_park', ['shop:shop_gelato_park']),
  makeEdge('e_mkt_7', 'n_mkt_park', 'n_mkt_sub'),
  makeEdge('e_mkt_8', 'n_mkt_sub', 'n_mkt_e_end'),

  // Old Town Lane (z = 46)
  makeEdge('e_old_1', 'n_west_oldtown', 'n_old_midw'),
  makeEdge('e_old_2', 'n_old_midw', 'n_old_wmarket'),
  makeEdge('e_old_3', 'n_old_wmarket', 'n_ave_oldtown'),
  makeEdge('e_old_4', 'n_ave_oldtown', 'n_old_park'),
  makeEdge('e_old_5', 'n_old_park', 'n_old_sub'),
  makeEdge('e_old_6', 'n_old_sub', 'n_old_e_end'),

  // South Boulevard (z = 72)
  makeEdge('e_sth_1', 'n_sth_w_end', 'n_sth_harbor'),
  makeEdge('e_sth_2', 'n_sth_harbor', 'n_west_south'),
  makeEdge('e_sth_3', 'n_west_south', 'n_sth_midw'),
  makeEdge('e_sth_4', 'n_sth_midw', 'n_ave_south'),
  makeEdge('e_sth_5', 'n_ave_south', 'n_sth_park'),
  makeEdge('e_sth_6', 'n_sth_park', 'n_sth_sub'),
  makeEdge('e_sth_7', 'n_sth_sub', 'n_sth_e_end'),

  // Cross Streets
  makeEdge('e_harbor_1', 'n_riv_harbor', 'n_mkt_harbor'),
  makeEdge('e_harbor_2', 'n_mkt_harbor', 'n_sth_harbor'),
  makeEdge('e_midw_1', 'n_riv_midw', 'n_mkt_midw'),
  makeEdge('e_midw_2', 'n_mkt_midw', 'n_old_midw'),
  makeEdge('e_midw_3', 'n_old_midw', 'n_sth_midw'),
  makeEdge('e_wmarket_1', 'n_riv_wmarket', 'n_mkt_wmarket'),
  makeEdge('e_wmarket_2', 'n_mkt_wmarket', 'n_old_wmarket'),
  makeEdge('e_fin_1', 'n_riv_fin', 'n_mkt_fin'),
  makeEdge('e_park_1', 'n_riv_park', 'n_mkt_park'),
  makeEdge('e_park_2', 'n_mkt_park', 'n_old_park'),
  makeEdge('e_park_3', 'n_old_park', 'n_sth_park'),
  makeEdge('e_sub_1', 'n_riv_sub', 'n_mkt_sub'),
  makeEdge('e_sub_2', 'n_mkt_sub', 'n_old_sub'),
  makeEdge('e_sub_3', 'n_old_sub', 'n_sth_sub'),
  makeEdge('e_cul_1', 'n_riv_cul', 'n_cul_mkt'),
  makeEdge('e_cul_2', 'n_cul_mkt', 'n_cul_old'),
];

export const mapData: MapData = {
  roads,
  nodes: mapNodes,
  edges: mapEdges,
  river,
  worldHalfX: WORLD_HALF_X,
  worldHalfZ: WORLD_HALF_Z,
  playableHalfX: PLAYABLE_HALF_X,
  playableHalfZ: PLAYABLE_HALF_Z,
  sidewalks,
  groundPatches,
  bridges,
  gates,
  clouds,
  buildings,
  speedBumps,
  greenery,
  lamps,
  spawn: { x: 0, z: 42, heading: 0 },
};

/** Returns ground elevation: bridge deck/ramps, raised sidewalks (0.22), or road (0). */
export function sampleGroundHeight(x: number, z: number, map: MapData): number {
  for (const br of map.bridges) {
    const halfW = br.width / 2;
    const halfL = br.length / 2;
    if (Math.abs(x - br.x) <= halfW && Math.abs(z - br.z) <= halfL) {
      const distFromEdge = halfL - Math.abs(z - br.z);
      if (distFromEdge >= br.rampLength) {
        return br.deckHeight;
      }
      return (distFromEdge / br.rampLength) * br.deckHeight;
    }
  }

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
