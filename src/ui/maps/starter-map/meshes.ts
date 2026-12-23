import {
  MeshBuilder,
  mat4Identity,
  mat4Multiply,
  mat4RotateY,
  mat4Translate,
  type GpuMesh,
  type Mat4,
  type TexKey,
} from './gl';
import { SHOPS } from './shops/shop-data';
import type {
  AwningTheme,
  Bridge,
  Building,
  CloudProp,
  Gate,
  GreeneryProp,
  MapData,
} from './types';

function wallTexFor(style: Building['wallStyle']): TexKey {
  switch (style) {
    case 'terracotta':
      return 'terracottaWall';
    case 'cream_brick':
      return 'creamBrickWall';
    case 'ochre_brick':
      return 'ochreBrickWall';
    case 'sage_plaster':
      return 'sagePlasterWall';
    case 'glass_blue':
      return 'glassBlue';
    case 'glass_teal':
      return 'glassTeal';
    case 'glass_gold':
      return 'glassGold';
    case 'marble':
      return 'marbleWall';
    case 'barn_red':
      return 'barnRed';
  }
}

function roofTexFor(mat: Building['roofMaterial']): TexKey {
  switch (mat) {
    case 'terracotta':
      return 'terracottaRoof';
    case 'slate':
      return 'slateRoof';
    case 'terrace':
      return 'terraceRoof';
  }
}

function awningTexFor(theme: AwningTheme): TexKey {
  switch (theme) {
    case 'terracotta':
      return 'awningTerracotta';
    case 'green':
      return 'awningGreen';
    case 'amber':
      return 'awningAmber';
  }
}

/** Creates a crisp pixel-art shop signboard texture with the shop's name. */
function createSignTexture(gl: WebGLRenderingContext, label: string, bgHex: string): WebGLTexture {
  const c = document.createElement('canvas');
  c.width = 192;
  c.height = 48;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  ctx.fillStyle = '#2b2018';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = bgHex;
  ctx.fillRect(4, 4, c.width - 8, c.height - 8);
  ctx.strokeStyle = '#fff5dc';
  ctx.lineWidth = 2;
  ctx.strokeRect(7, 7, c.width - 14, c.height - 14);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label.toUpperCase(), c.width / 2, c.height / 2 + 1, c.width - 20);

  const tex = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
  return tex;
}

/**
 * 3D striped beveled storefront canopy awning (matching classic shopfront awnings):
 * - Correct CCW upward-facing sloped canopy
 * - Striped hanging front valance lip
 * - Solid side triangular gussets
 * - Storefront sign backing frame
 */
function addShopAwningAndSign(
  mb: MeshBuilder,
  b: Building,
  yBase: number,
  theme: AwningTheme
): void {
  const hw = b.width / 2;
  const hd = b.depth / 2;
  const tex = awningTexFor(theme);
  const yTop = yBase + 2.85;
  const yBot = yBase + 2.25;
  const valanceH = 0.36;
  const reach = 1.45;

  if (b.facing === 'east' || b.facing === 'west') {
    const sign = b.facing === 'east' ? 1 : -1;
    const span = Math.min(b.depth * 0.76, 5.2);
    const fx = b.x + sign * hw;
    const z0 = b.z - span / 2;
    const z1 = b.z + span / 2;

    if (sign > 0) {
      // East (+X): CCW upward-facing sloped top
      mb.addQuad(tex, [fx, yTop, z0], [fx, yTop, z1], [fx + reach, yBot, z1], [fx + reach, yBot, z0], [0.7, 0.75, 0], 2.8, 1.0, [1, 1, 1]);
      // Hanging striped front valance
      mb.addQuad(tex, [fx + reach, yBot - valanceH, z1], [fx + reach, yBot - valanceH, z0], [fx + reach, yBot, z0], [fx + reach, yBot, z1], [1, 0, 0], 2.8, 0.25, [1, 1, 1]);
      // Side gussets
      mb.addTri(tex, [fx, yTop, z1], [fx, yBot, z1], [fx + reach, yBot, z1], [0, 1], [0, 0], [1, 0], [0, 0, 1], [1, 1, 1]);
      mb.addTri(tex, [fx, yTop, z0], [fx + reach, yBot, z0], [fx, yBot, z0], [0, 1], [1, 0], [0, 0], [0, 0, -1], [1, 1, 1]);
    } else {
      // West (-X): CCW upward-facing sloped top
      mb.addQuad(tex, [fx, yTop, z1], [fx, yTop, z0], [fx - reach, yBot, z0], [fx - reach, yBot, z1], [-0.7, 0.75, 0], 2.8, 1.0, [1, 1, 1]);
      // Hanging striped front valance
      mb.addQuad(tex, [fx - reach, yBot - valanceH, z0], [fx - reach, yBot - valanceH, z1], [fx - reach, yBot, z1], [fx - reach, yBot, z0], [-1, 0, 0], 2.8, 0.25, [1, 1, 1]);
      // Side gussets
      mb.addTri(tex, [fx, yTop, z1], [fx - reach, yBot, z1], [fx, yBot, z1], [0, 1], [1, 0], [0, 0], [0, 0, 1], [1, 1, 1]);
      mb.addTri(tex, [fx, yTop, z0], [fx, yBot, z0], [fx - reach, yBot, z0], [0, 1], [0, 0], [1, 0], [0, 0, -1], [1, 1, 1]);
    }

    // Storefront signboard frame above awning
    mb.addBox('white', fx + sign * 0.14, yTop + 0.62, b.z, 0.18, 0.85, span * 0.82, '#2b2420');
  } else {
    const sign = b.facing === 'south' ? 1 : -1;
    const span = Math.min(b.width * 0.76, 5.2);
    const fz = b.z + sign * hd;
    const x0 = b.x - span / 2;
    const x1 = b.x + span / 2;

    if (sign > 0) {
      // South (+Z)
      mb.addQuad(tex, [x1, yTop, fz], [x0, yTop, fz], [x0, yBot, fz + reach], [x1, yBot, fz + reach], [0, 0.75, 0.7], 2.8, 1.0, [1, 1, 1]);
      mb.addQuad(tex, [x0, yBot - valanceH, fz + reach], [x1, yBot - valanceH, fz + reach], [x1, yBot, fz + reach], [x0, yBot, fz + reach], [0, 0, 1], 2.8, 0.25, [1, 1, 1]);
      mb.addTri(tex, [x1, yTop, fz], [x1, yBot, fz + reach], [x1, yBot, fz], [0, 1], [1, 0], [0, 0], [1, 0, 0], [1, 1, 1]);
      mb.addTri(tex, [x0, yTop, fz], [x0, yBot, fz], [x0, yBot, fz + reach], [0, 1], [0, 0], [1, 0], [-1, 0, 0], [1, 1, 1]);
    } else {
      // North (-Z)
      mb.addQuad(tex, [x0, yTop, fz], [x1, yTop, fz], [x1, yBot, fz - reach], [x0, yBot, fz - reach], [0, 0.75, -0.7], 2.8, 1.0, [1, 1, 1]);
      mb.addQuad(tex, [x1, yBot - valanceH, fz - reach], [x0, yBot - valanceH, fz - reach], [x0, yBot, fz - reach], [x1, yBot, fz - reach], [0, 0, -1], 2.8, 0.25, [1, 1, 1]);
      mb.addTri(tex, [x1, yTop, fz], [x1, yBot, fz], [x1, yBot, fz - reach], [0, 1], [0, 0], [1, 0], [1, 0, 0], [1, 1, 1]);
      mb.addTri(tex, [x0, yTop, fz], [x0, yBot, fz - reach], [x0, yBot, fz], [0, 1], [1, 0], [0, 0], [-1, 0, 0], [1, 1, 1]);
    }

    mb.addBox('white', b.x, yTop + 0.62, fz + sign * 0.14, span * 0.82, 0.85, 0.18, '#2b2420');
  }
}

function addWindowsOnWall(
  mb: MeshBuilder,
  b: Building,
  yBase: number,
  side: 'north' | 'south' | 'east' | 'west',
  hasDoor: boolean
): void {
  const hw = b.width / 2;
  const hd = b.depth / 2;
  const isNS = side === 'north' || side === 'south';
  const span = isNS ? b.width : b.depth;
  const cols = span >= 8 ? 3 : 2;
  const spacing = span / (cols + 1);

  for (let f = 0; f < b.floors; f++) {
    const wy = yBase + 1.4 + f * 2.55;
    if (wy + 0.75 > yBase + b.height) continue;

    for (let c = 0; c < cols; c++) {
      const offset = -span / 2 + spacing * (c + 1);
      // Leave center ground-floor slot for the wooden delivery door
      if (hasDoor && f === 0 && Math.abs(offset) < 0.9) continue;

      if (isNS) {
        const zSign = side === 'south' ? 1 : -1;
        const fz = b.z + zSign * (hd + 0.03);
        mb.addBox('windowPane', b.x + offset, wy, fz, 1.0, 1.15, 0.06, '#ffffff', 0);
        if (b.hasFlowerBoxes && f === 0) {
          mb.addBox('white', b.x + offset, wy - 0.68, fz + zSign * 0.14, 1.05, 0.24, 0.26, '#9c4e35');
          mb.addBox('foliage', b.x + offset, wy - 0.5, fz + zSign * 0.14, 0.95, 0.22, 0.22, '#ffffff', 0.5);
        }
      } else {
        const xSign = side === 'east' ? 1 : -1;
        const fx = b.x + xSign * (hw + 0.03);
        mb.addBox('windowPane', fx, wy, b.z + offset, 0.06, 1.15, 1.0, '#ffffff', 0);
        if (b.hasFlowerBoxes && f === 0) {
          mb.addBox('white', fx + xSign * 0.14, wy - 0.68, b.z + offset, 0.26, 0.24, 1.05, '#9c4e35');
          mb.addBox('foliage', fx + xSign * 0.14, wy - 0.5, b.z + offset, 0.22, 0.22, 0.95, '#ffffff', 0.5);
        }
      }
    }
  }
}

function addBuilding(mb: MeshBuilder, b: Building, emb: MeshBuilder): void {
  const yBase = 0.22;
  const hw = b.width / 2;
  const hd = b.depth / 2;
  const wallTex = wallTexFor(b.wallStyle);
  const isGlass = b.wallStyle.startsWith('glass_');

  // Main body
  mb.addBox(wallTex, b.x, yBase + b.height / 2, b.z, b.width, b.height, b.depth, '#ffffff', 0.24);

  // Glass towers get sleek metallic rooftop trim & illuminated crown
  if (isGlass) {
    mb.addBox('white', b.x, yBase + b.height + 0.35, b.z, b.width + 0.35, 0.7, b.depth + 0.35, '#2c3a47');
    mb.addBox('white', b.x, yBase + b.height + 1.1, b.z, b.width * 0.6, 0.8, b.depth * 0.6, '#394b5c');
    emb.addBox('white', b.x, yBase + b.height + 1.6, b.z, b.width * 0.45, 0.28, b.depth * 0.45, '#8ad4ff');
    // Ground-floor glass entrance lobby door
    const zSign = b.facing === 'south' ? 1 : b.facing === 'north' ? -1 : 0;
    const xSign = b.facing === 'east' ? 1 : b.facing === 'west' ? -1 : 0;
    mb.addBox(
      'woodDoor',
      b.x + xSign * (hw + 0.04),
      yBase + 1.25,
      b.z + zSign * (hd + 0.04),
      xSign !== 0 ? 0.08 : 2.2,
      2.5,
      zSign !== 0 ? 0.08 : 2.2,
      '#9ad4f5',
      0
    );
    return;
  }

  // Non-wall buildings get a delivery door on `facing` + windows on ALL 4 sides!
  if (b.height >= 3.5) {
    if (b.facing === 'east' || b.facing === 'west') {
      const sign = b.facing === 'east' ? 1 : -1;
      mb.addBox('woodDoor', b.x + sign * (hw + 0.03), yBase + 1.1, b.z, 0.06, 2.2, 1.35, '#ffffff', 0);
    } else {
      const sign = b.facing === 'south' ? 1 : -1;
      mb.addBox('woodDoor', b.x, yBase + 1.1, b.z + sign * (hd + 0.03), 1.35, 2.2, 0.06, '#ffffff', 0);
    }

    addWindowsOnWall(mb, b, yBase, 'north', b.facing === 'north');
    addWindowsOnWall(mb, b, yBase, 'south', b.facing === 'south');
    addWindowsOnWall(mb, b, yBase, 'east', b.facing === 'east');
    addWindowsOnWall(mb, b, yBase, 'west', b.facing === 'west');
  }

  if (b.awning) {
    addShopAwningAndSign(mb, b, yBase, b.awning);
  }

  if (b.hasLanterns && b.height >= 3.5) {
    const ly = yBase + 2.45;
    if (b.facing === 'east' || b.facing === 'west') {
      const sign = b.facing === 'east' ? 1 : -1;
      emb.addBox('white', b.x + sign * (hw + 0.16), ly, b.z - 0.95, 0.18, 0.24, 0.18, '#ffd469');
      emb.addBox('white', b.x + sign * (hw + 0.16), ly, b.z + 0.95, 0.18, 0.24, 0.18, '#ffd469');
    } else {
      const sign = b.facing === 'south' ? 1 : -1;
      emb.addBox('white', b.x - 0.95, ly, b.z + sign * (hd + 0.16), 0.18, 0.24, 0.18, '#ffd469');
      emb.addBox('white', b.x + 0.95, ly, b.z + sign * (hd + 0.16), 0.18, 0.24, 0.18, '#ffd469');
    }
  }

  // Roofs
  const yTop = yBase + b.height;
  const roofTex = roofTexFor(b.roofMaterial);
  const overhang = 0.35;

  if (b.roofShape === 'flat') {
    mb.addBox(roofTex, b.x, yTop + 0.12, b.z, b.width + 0.3, 0.24, b.depth + 0.3, '#ffffff', 0.28);
    if (b.hasSkylight) {
      mb.addBox('skylight', b.x, yTop + 0.3, b.z, b.width * 0.44, 0.18, b.depth * 0.44, '#ffffff', 0);
    }
  } else if (b.roofShape === 'gable') {
    const axis = b.roofAxis ?? 'z';
    const ridgeH = Math.min(2.7, Math.max(1.75, (axis === 'x' ? b.depth : b.width) * 0.34));
    mb.addGableRoof(
      roofTex,
      wallTex,
      b.x,
      yTop,
      b.z,
      b.width,
      b.depth,
      ridgeH,
      overhang,
      axis,
      b.roofMaterial === 'slate' ? '#3d454f' : '#964028',
      '#e5d6ba'
    );
  } else {
    const ridgeH = Math.min(2.5, Math.max(1.65, Math.min(b.width, b.depth) * 0.33));
    mb.addHippedRoof(
      roofTex,
      b.x,
      yTop,
      b.z,
      b.width,
      b.depth,
      ridgeH,
      overhang,
      b.roofMaterial === 'slate' ? '#3d454f' : '#964028',
      '#e5d6ba'
    );
  }
}

function addBridge(mb: MeshBuilder, emb: MeshBuilder, br: Bridge): void {
  const halfL = br.length / 2;
  const flatHalf = halfL - br.rampLength;

  mb.addBox('asphalt', br.x, br.deckHeight - 0.18, br.z, br.width, 0.36, flatHalf * 2, '#ffffff', 0.22);
  mb.addBox('sidewalk', br.x - br.width / 2 + 0.4, br.deckHeight / 2 - 0.2, br.z - 5, 0.9, br.deckHeight + 0.6, 1.4, '#c9b492');
  mb.addBox('sidewalk', br.x + br.width / 2 - 0.4, br.deckHeight / 2 - 0.2, br.z - 5, 0.9, br.deckHeight + 0.6, 1.4, '#c9b492');
  mb.addBox('sidewalk', br.x - br.width / 2 + 0.4, br.deckHeight / 2 - 0.2, br.z + 5, 0.9, br.deckHeight + 0.6, 1.4, '#c9b492');
  mb.addBox('sidewalk', br.x + br.width / 2 - 0.4, br.deckHeight / 2 - 0.2, br.z + 5, 0.9, br.deckHeight + 0.6, 1.4, '#c9b492');

  mb.addBox('sidewalk', br.x - br.width / 2 + 0.25, br.deckHeight + 0.45, br.z, 0.45, 0.9, flatHalf * 2, '#e2ceb0');
  mb.addBox('sidewalk', br.x + br.width / 2 - 0.25, br.deckHeight + 0.45, br.z, 0.45, 0.9, flatHalf * 2, '#e2ceb0');

  for (const lz of [-6, 6]) {
    for (const lx of [-br.width / 2 + 0.3, br.width / 2 - 0.3]) {
      mb.addBox('white', br.x + lx, br.deckHeight + 1.5, br.z + lz, 0.16, 1.6, 0.16, '#383d44');
      emb.addBox('white', br.x + lx, br.deckHeight + 2.4, br.z + lz, 0.34, 0.36, 0.34, '#ffd670');
    }
  }

  const steps = 6;
  const stepLen = br.rampLength / steps;
  for (let i = 0; i < steps; i++) {
    const t = (i + 0.5) / steps;
    const h = t * br.deckHeight;
    const zOffset = halfL - (i + 0.5) * stepLen;
    mb.addBox('asphalt', br.x, h / 2, br.z - zOffset, br.width, h, stepLen + 0.08, '#ffffff', 0.2);
    mb.addBox('asphalt', br.x, h / 2, br.z + zOffset, br.width, h, stepLen + 0.08, '#ffffff', 0.2);
  }
}

function addGreenery(mb: MeshBuilder, g: GreeneryProp): void {
  const yBase = 0.22;
  const s = g.scale;
  if (g.kind === 'bush') {
    mb.addBox('foliage', g.x, yBase + 0.44 * s, g.z, 1.35 * s, 0.88 * s, 1.15 * s, '#ffffff', 0.48);
  } else if (g.kind === 'pot') {
    mb.addBox('white', g.x, yBase + 0.28 * s, g.z, 0.58 * s, 0.56 * s, 0.58 * s, '#ba603f');
    mb.addBox('foliage', g.x, yBase + 0.88 * s, g.z, 0.72 * s, 0.62 * s, 0.72 * s, '#ffffff', 0.65);
  } else {
    mb.addBox('white', g.x, yBase + 1.35 * s, g.z, 0.58 * s, 2.3 * s, 0.58 * s, '#7d5034');
    mb.addBox('foliage', g.x, yBase + 2.85 * s, g.z, 2.35 * s, 1.65 * s, 2.35 * s, '#ffffff', 0.38);
    mb.addBox('foliage', g.x, yBase + 3.95 * s, g.z, 1.65 * s, 1.05 * s, 1.65 * s, '#eef7e4', 0.38);
  }
}

export interface SignMesh {
  texture: WebGLTexture;
  mesh: GpuMesh;
}

export interface MapView {
  staticMeshes: GpuMesh[];
  emissiveMeshes: GpuMesh[];
  signMeshes: SignMesh[];
  gateLeafMeshes: GpuMesh[];
  cloudMeshes: GpuMesh[];
  drawDynamic(
    gates: readonly Gate[],
    clouds: readonly CloudProp[],
    time: number,
    drawFn: (meshes: GpuMesh[], model: Mat4, emissive: number) => void
  ): void;
}

/** Builds the 3D city, countryside, river, bridge, animated estate gates, and pixelated sky clouds. */
export function createMapView(gl: WebGLRenderingContext, map: MapData): MapView {
  const mb = new MeshBuilder();
  const emb = new MeshBuilder();
  const hx = map.worldHalfX;
  const hz = map.worldHalfZ;

  // 1. Extended lush earth & meadow skirt so the world never ends in an abrupt void
  mb.addTopPlane('grass', 0, -0.35, 0, hx * 2 + 180, hz * 2 + 180, '#c8dfb8', 40, 30);
  mb.addTopPlane('white', 0, -0.2, 0, hx * 2, hz * 2, '#d1bc96', 1, 1);

  // 2. Ground patches (countryside grass, dirt lanes, river water, estate pools & driveways)
  for (const gp of map.groundPatches) {
    const tex: TexKey =
      gp.kind === 'grass'
        ? 'grass'
        : gp.kind === 'dirt'
          ? 'dirtRoad'
          : gp.kind === 'water' || gp.kind === 'pool'
            ? 'water'
            : 'sidewalk';
    const tile = gp.kind === 'water' ? 0.14 : 0.25;
    mb.addTopPlane(tex, gp.x, gp.y ?? 0.01, gp.z, gp.width, gp.depth, '#ffffff', gp.width * tile, gp.depth * tile);
  }

  // 3. Varied road segments
  for (const r of map.roads) {
    const w = r.axis === 'x' ? r.length : r.width;
    const d = r.axis === 'x' ? r.width : r.length;
    mb.addTopPlane('asphalt', r.x, 0.018, r.z, w, d, '#ffffff', w / 6, d / 6);
  }

  // 4. Bridge over the river
  for (const br of map.bridges) {
    addBridge(mb, emb, br);
  }

  // 5. Speed bumps
  for (const sb of map.speedBumps) {
    mb.addBox('speedBump', sb.x, 0.07, sb.z, sb.width, 0.14, sb.depth, '#ffffff', 0);
  }

  // 6. Compact sidewalks
  for (const sw of map.sidewalks) {
    mb.addBox('sidewalk', sw.x, 0.11, sw.z, sw.width, 0.22, sw.depth, '#ffffff', 0.24);
  }

  // 7. Buildings (glass towers, shops with bevel umbrellas, residential, barns, villas, estate walls)
  for (const b of map.buildings) {
    addBuilding(mb, b, emb);
  }

  // 8. Gate pillars
  for (const g of map.gates) {
    mb.addBox('marbleWall', g.x - g.width / 2 - 0.35, 1.35, g.z, 0.7, 2.7, 0.7, '#ffffff');
    mb.addBox('marbleWall', g.x + g.width / 2 + 0.35, 1.35, g.z, 0.7, 2.7, 0.7, '#ffffff');
    emb.addBox('white', g.x - g.width / 2 - 0.35, 2.8, g.z, 0.4, 0.3, 0.4, '#ffe18a');
    emb.addBox('white', g.x + g.width / 2 + 0.35, 2.8, g.z, 0.4, 0.3, 0.4, '#ffe18a');
  }

  // 9. Greenery & Street Lamps
  for (const g of map.greenery) {
    addGreenery(mb, g);
  }
  for (const lp of map.lamps) {
    mb.addBox('white', lp.x, 1.9, lp.z, 0.18, 3.0, 0.18, '#383d44');
    emb.addBox('white', lp.x, 3.42, lp.z, 0.36, 0.4, 0.36, '#ffd670');
  }

  // 10. Scenic Map Borders: rolling green hills, dense perimeter treelines & road-end barriers
  const px = map.playableHalfX;
  const pz = map.playableHalfZ;
  // Rolling hillside ridges framing West, East, and North horizons
  for (let z = -hz; z <= hz; z += 26) {
    const hW = 7 + ((Math.abs(z) * 3) % 5);
    mb.addBox('grass', -hx - 14, hW / 2 - 0.5, z, 28, hW, 28, '#9ec487', 0.15);
    mb.addBox('grass', hx + 14, hW / 2 - 0.5, z, 28, hW, 28, '#9ec487', 0.15);
  }
  for (let x = -hx; x <= hx; x += 28) {
    const hN = 8 + ((Math.abs(x) * 5) % 6);
    mb.addBox('grass', x, hN / 2 - 0.5, -hz - 14, 30, hN, 28, '#96bd7e', 0.15);
    // Southern low stone seawall / embankment
    mb.addBox('sidewalk', x, 0.6, pz + 4, 28, 1.6, 4.5, '#d6c19e', 0.25);
  }
  // Dense perimeter trees along playable edges
  for (let x = -px; x <= px; x += 18) {
    addGreenery(mb, { x, z: -pz - 4, kind: 'tree', scale: 1.3 });
    if (Math.abs(x) > 10) addGreenery(mb, { x, z: pz + 7, kind: 'tree', scale: 1.15 });
  }
  for (let z = -pz; z <= pz; z += 18) {
    if (Math.abs(z - map.river.z) > 10) {
      addGreenery(mb, { x: -px - 5, z, kind: 'tree', scale: 1.25 });
      addGreenery(mb, { x: px + 5, z, kind: 'tree', scale: 1.25 });
    }
  }
  // Clean striped roadblock barriers at the ends of avenues
  for (const bx of [0, -86]) {
    mb.addBox('speedBump', bx, 0.55, pz + 0.8, 9.2, 1.1, 0.6, '#ffffff', 0);
    mb.addBox('speedBump', bx, 0.55, -pz - 0.8, 9.2, 1.1, 0.6, '#ffffff', 0);
  }
  for (const bz of [-9, 22, 46, 72]) {
    mb.addBox('speedBump', -px - 0.8, 0.55, bz, 0.6, 1.1, 8.2, '#ffffff', 0);
    mb.addBox('speedBump', px + 0.8, 0.55, bz, 0.6, 1.1, 8.2, '#ffffff', 0);
  }

  // Dynamic unit gate leaf (pivots around x = 0)
  const gateBuilder = new MeshBuilder();
  gateBuilder.addBox('white', 1.55, 1.15, 0, 3.1, 2.0, 0.16, '#2b323b');
  gateBuilder.addBox('white', 1.55, 2.2, 0, 3.1, 0.14, 0.2, '#d4af37');

  // Dynamic stepped/pixelated voxel cloud unit
  const cloudBuilder = new MeshBuilder();
  cloudBuilder.addBox('white', 0, 0, 0, 9.6, 1.6, 5.6, '#ffffff');
  cloudBuilder.addBox('white', -2.4, 1.2, 0.3, 4.8, 1.4, 4.2, '#f7fbff');
  cloudBuilder.addBox('white', 2.2, 1.0, -0.2, 5.2, 1.2, 4.4, '#eef6ff');
  cloudBuilder.addBox('white', 0.2, 2.1, 0.0, 3.2, 1.0, 3.0, '#ffffff');

  // Build readable text signboards for each shop in SHOPS
  const signMeshes: SignMesh[] = [];
  for (const shop of SHOPS) {
    const b = map.buildings.find((item) => item.id === shop.buildingId);
    if (!b) continue;
    const signBuilder = new MeshBuilder();
    const ySign = 0.22 + 2.85 + 0.62;
    const halfH = 0.36;
    const span = Math.min((b.facing === 'east' || b.facing === 'west' ? b.depth : b.width) * 0.76, 5.2);
    const halfW = (span * 0.76) / 2;

    if (b.facing === 'east') {
      const x = b.x + b.width / 2 + 0.25;
      signBuilder.addQuad('white', [x, ySign - halfH, b.z + halfW], [x, ySign - halfH, b.z - halfW], [x, ySign + halfH, b.z - halfW], [x, ySign + halfH, b.z + halfW], [1, 0, 0], 1, 1, [1, 1, 1]);
    } else if (b.facing === 'west') {
      const x = b.x - b.width / 2 - 0.25;
      signBuilder.addQuad('white', [x, ySign - halfH, b.z - halfW], [x, ySign - halfH, b.z + halfW], [x, ySign + halfH, b.z + halfW], [x, ySign + halfH, b.z - halfW], [-1, 0, 0], 1, 1, [1, 1, 1]);
    } else if (b.facing === 'south') {
      const z = b.z + b.depth / 2 + 0.25;
      signBuilder.addQuad('white', [b.x - halfW, ySign - halfH, z], [b.x + halfW, ySign - halfH, z], [b.x + halfW, ySign + halfH, z], [b.x - halfW, ySign + halfH, z], [0, 0, 1], 1, 1, [1, 1, 1]);
    } else {
      const z = b.z - b.depth / 2 - 0.25;
      signBuilder.addQuad('white', [b.x + halfW, ySign - halfH, z], [b.x - halfW, ySign - halfH, z], [b.x - halfW, ySign + halfH, z], [b.x + halfW, ySign + halfH, z], [0, 0, -1], 1, 1, [1, 1, 1]);
    }

    const built = signBuilder.build(gl);
    if (built[0]) {
      signMeshes.push({
        texture: createSignTexture(gl, shop.name, b.signColor ?? '#c45b3d'),
        mesh: built[0],
      });
    }
  }

  return {
    staticMeshes: mb.build(gl),
    emissiveMeshes: emb.build(gl),
    signMeshes,
    gateLeafMeshes: gateBuilder.build(gl),
    cloudMeshes: cloudBuilder.build(gl),

    drawDynamic(gates, clouds, time, drawFn) {
      for (const s of this.signMeshes) {
        // Drawn via renderer with custom texture; kept here for lifecycle
        void s;
      }
      const _ident = mat4Identity();
      void _ident;
      for (const g of gates) {
        const swing = g.openAmount * (Math.PI * 0.48);
        const leftModel = mat4Multiply(
          mat4Translate(g.x - g.width / 2, 0, g.z),
          mat4RotateY(-swing)
        );
        drawFn(this.gateLeafMeshes, leftModel, 0.0);

        const rightModel = mat4Multiply(
          mat4Translate(g.x + g.width / 2, 0, g.z),
          mat4RotateY(Math.PI + swing)
        );
        drawFn(this.gateLeafMeshes, rightModel, 0.0);
      }

      for (const c of clouds) {
        const span = 220;
        const cx = ((((c.x + time * c.speed) + span / 2) % span) + span) % span - span / 2;
        const cloudModel = mat4Translate(cx, c.y, c.z);
        drawFn(this.cloudMeshes, cloudModel, 0.85);
      }
    },
  };
}
