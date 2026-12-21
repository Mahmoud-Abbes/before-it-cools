import type { AwningTheme, Building, CityMapData, GreeneryProp } from '../types';
import { MeshBuilder, type GpuMesh, type TexKey } from './gl';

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

function addSlopedAwning(
  mb: MeshBuilder,
  b: Building,
  yBase: number,
  theme: AwningTheme
): void {
  const hw = b.width / 2;
  const hd = b.depth / 2;
  const awSpan = (b.facing === 'north' || b.facing === 'south' ? b.width : b.depth) * 0.64;
  const out = 1.15;
  const yTop = yBase + 2.92;
  const yLow = yBase + 2.38;
  const tex = awningTexFor(theme);
  const white: [number, number, number] = [1, 1, 1];
  const uMax = awSpan * 0.55;

  if (b.facing === 'south') {
    const z0 = b.z + hd;
    const z1 = z0 + out;
    mb.addQuad(tex, [b.x - awSpan / 2, yLow, z1], [b.x + awSpan / 2, yLow, z1], [b.x + awSpan / 2, yTop, z0], [b.x - awSpan / 2, yTop, z0], [0, 0.9, 0.43], uMax, 1, white);
    mb.addBox(tex, b.x, yLow - 0.1, z1 - 0.04, awSpan, 0.2, 0.08, '#ffffff');
  } else if (b.facing === 'north') {
    const z0 = b.z - hd;
    const z1 = z0 - out;
    mb.addQuad(tex, [b.x + awSpan / 2, yLow, z1], [b.x - awSpan / 2, yLow, z1], [b.x - awSpan / 2, yTop, z0], [b.x + awSpan / 2, yTop, z0], [0, 0.9, -0.43], uMax, 1, white);
    mb.addBox(tex, b.x, yLow - 0.1, z1 + 0.04, awSpan, 0.2, 0.08, '#ffffff');
  } else if (b.facing === 'east') {
    const x0 = b.x + hw;
    const x1 = x0 + out;
    mb.addQuad(tex, [x1, yLow, b.z + awSpan / 2], [x1, yLow, b.z - awSpan / 2], [x0, yTop, b.z - awSpan / 2], [x0, yTop, b.z + awSpan / 2], [0.43, 0.9, 0], uMax, 1, white);
    mb.addBox(tex, x1 - 0.04, yLow - 0.1, b.z, 0.08, 0.2, awSpan, '#ffffff');
  } else {
    const x0 = b.x - hw;
    const x1 = x0 - out;
    mb.addQuad(tex, [x1, yLow, b.z - awSpan / 2], [x1, yLow, b.z + awSpan / 2], [x0, yTop, b.z + awSpan / 2], [x0, yTop, b.z - awSpan / 2], [-0.43, 0.9, 0], uMax, 1, white);
    mb.addBox(tex, x1 + 0.04, yLow - 0.1, b.z, 0.08, 0.2, awSpan, '#ffffff');
  }
}

function addBuilding(mb: MeshBuilder, b: Building, emissiveMb: MeshBuilder): void {
  const yBase = 0.22;
  const hw = b.width / 2;
  const hd = b.depth / 2;
  const wallTex = wallTexFor(b.wallStyle);
  const roofTex = roofTexFor(b.roofMaterial);
  const trimCream = '#ecd7b4';
  const plinthStone = '#dfc49a';

  // Main masonry body (clean world-scaled 64x64 pixel brick/stucco UVs)
  mb.addBox(wallTex, b.x, yBase + b.height / 2, b.z, b.width, b.height, b.depth, '#ffffff', 0.22);

  // Sandstone plinth / base course
  mb.addBox('white', b.x, yBase + 0.26, b.z, b.width + 0.18, 0.52, b.depth + 0.18, plinthStone);

  // Subtle cream corner pilasters for rich architectural silhouette
  const qW = 0.34;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      mb.addBox(
        'white',
        b.x + sx * (hw - qW * 0.35),
        yBase + b.height / 2,
        b.z + sz * (hd - qW * 0.35),
        qW,
        b.height,
        qW,
        '#e8d2ae'
      );
    }
  }

  // Horizontal belt molding between ground floor and upper floors
  if (b.floors >= 2) {
    mb.addBox('white', b.x, yBase + 3.05, b.z, b.width + 0.18, 0.18, b.depth + 0.18, trimCream);
  }

  // Upper cornice under roofline
  const yTop = yBase + b.height;
  mb.addBox('white', b.x, yTop - 0.1, b.z, b.width + 0.26, 0.24, b.depth + 0.26, trimCream);

  // --- UPGRADED REAL 3D ROOFS ---
  const ridgeHex = b.roofMaterial === 'slate' ? '#363d49' : '#8f3923';

  if (b.roofShape === 'gable') {
    const axis = b.roofAxis ?? (b.width >= b.depth ? 'x' : 'z');
    const span = axis === 'x' ? b.depth : b.width;
    const roofH = Math.min(2.7, Math.max(1.75, span * 0.34));
    mb.addGableRoof(roofTex, wallTex, b.x, yTop, b.z, b.width, b.depth, roofH, 0.45, axis, ridgeHex, trimCream);
    // Cozy brick chimney with terracotta pot
    const chX = b.x + hw * 0.42;
    const chZ = b.z - hd * 0.22;
    mb.addBox('terracottaWall', chX, yTop + roofH * 0.72 + 0.5, chZ, 0.88, 1.35, 0.88, '#ffffff', 0.3);
    mb.addBox('white', chX, yTop + roofH * 0.72 + 1.2, chZ, 1.08, 0.16, 1.08, trimCream);
    mb.addBox('white', chX, yTop + roofH * 0.72 + 1.42, chZ, 0.44, 0.3, 0.44, '#a64d32');
  } else if (b.roofShape === 'hipped') {
    const minSpan = Math.min(b.width, b.depth);
    const roofH = Math.min(2.5, Math.max(1.65, minSpan * 0.33));
    mb.addHippedRoof(roofTex, b.x, yTop, b.z, b.width, b.depth, roofH, 0.45, ridgeHex, trimCream);
    // Chimney offsetting the hipped slope
    const chX = b.x - hw * 0.32;
    const chZ = b.z + hd * 0.26;
    mb.addBox('terracottaWall', chX, yTop + roofH * 0.65 + 0.45, chZ, 0.82, 1.25, 0.82, '#ffffff', 0.3);
    mb.addBox('white', chX, yTop + roofH * 0.65 + 1.1, chZ, 1.0, 0.15, 1.0, trimCream);
  } else {
    // Detailed flat European townhouse rooftop terrace
    mb.addBox('terraceRoof', b.x, yTop + 0.12, b.z, b.width - 0.16, 0.24, b.depth - 0.16, '#ffffff', 0.24);
    // Crisp parapet walls with stone coping cap
    const pT = 0.34;
    const pH = 0.56;
    mb.addBox(wallTex, b.x, yTop + pH / 2, b.z - hd + pT / 2, b.width + 0.08, pH, pT, '#f3e7d5', 0.24);
    mb.addBox(wallTex, b.x, yTop + pH / 2, b.z + hd - pT / 2, b.width + 0.08, pH, pT, '#f3e7d5', 0.24);
    mb.addBox(wallTex, b.x - hw + pT / 2, yTop + pH / 2, b.z, pT, pH, b.depth - pT * 2, '#f3e7d5', 0.24);
    mb.addBox(wallTex, b.x + hw - pT / 2, yTop + pH / 2, b.z, pT, pH, b.depth - pT * 2, '#f3e7d5', 0.24);
    // Sandstone coping lip crowning parapet
    mb.addBox('white', b.x, yTop + pH + 0.07, b.z - hd + pT / 2, b.width + 0.22, 0.14, pT + 0.12, trimCream);
    mb.addBox('white', b.x, yTop + pH + 0.07, b.z + hd - pT / 2, b.width + 0.22, 0.14, pT + 0.12, trimCream);
    mb.addBox('white', b.x - hw + pT / 2, yTop + pH + 0.07, b.z, pT + 0.12, 0.14, b.depth - pT * 1.4, trimCream);
    mb.addBox('white', b.x + hw - pT / 2, yTop + pH + 0.07, b.z, pT + 0.12, 0.14, b.depth - pT * 1.4, trimCream);

    // Rooftop details so high-angle & 360° camera views look alive
    if (b.hasSkylight) {
      mb.addBox('white', b.x - hw * 0.18, yTop + 0.34, b.z - hd * 0.12, 2.2, 0.24, 1.85, '#474e59');
      mb.addTopPlane('skylight', b.x - hw * 0.18, yTop + 0.47, b.z - hd * 0.12, 2.0, 1.65, '#ffffff', 1, 1);
    }
    // Small roof vent / chimney stack & terracotta planter
    mb.addBox('white', b.x + hw * 0.36, yTop + 0.56, b.z - hd * 0.32, 0.95, 0.72, 0.85, '#b6a994');
    mb.addBox('white', b.x + hw * 0.36, yTop + 0.94, b.z - hd * 0.32, 1.04, 0.1, 0.94, '#6b655c');
    mb.addBox('terracottaWall', b.x + hw * 0.28, yTop + 0.44, b.z + hd * 0.32, 0.78, 0.44, 0.78, '#ffffff', 0.35);
    mb.addBox('foliage', b.x + hw * 0.28, yTop + 0.78, b.z + hd * 0.32, 0.82, 0.42, 0.82, '#ffffff', 0.55);
  }

  // Facade placement helper
  const placeOnFace = (
    face: Building['facing'],
    localU: number,
    localY: number,
    out: number,
    w: number,
    h: number,
    thick: number,
    tex: TexKey,
    color: string,
    target: MeshBuilder = mb
  ) => {
    if (face === 'south') {
      target.addBox(tex, b.x + localU, localY, b.z + hd + out, w, h, thick, color);
    } else if (face === 'north') {
      target.addBox(tex, b.x - localU, localY, b.z - hd - out, w, h, thick, color);
    } else if (face === 'east') {
      target.addBox(tex, b.x + hw + out, localY, b.z - localU, thick, h, w, color);
    } else {
      target.addBox(tex, b.x - hw - out, localY, b.z + localU, thick, h, w, color);
    }
  };

  // Wooden door + cream sandstone stoop step
  const doorOffset = -0.8;
  placeOnFace(b.facing, doorOffset, yBase + 1.18, 0.04, 1.48, 2.28, 0.12, 'woodDoor', '#ffffff');
  if (b.facing === 'south') {
    mb.addBox('white', b.x + doorOffset, yBase + 0.14, b.z + hd + 0.36, 2.1, 0.28, 0.74, '#e2c598');
  } else if (b.facing === 'north') {
    mb.addBox('white', b.x - doorOffset, yBase + 0.14, b.z - hd - 0.36, 2.1, 0.28, 0.74, '#e2c598');
  } else if (b.facing === 'east') {
    mb.addBox('white', b.x + hw + 0.36, yBase + 0.14, b.z - doorOffset, 0.74, 0.28, 2.1, '#e2c598');
  } else {
    mb.addBox('white', b.x - hw - 0.36, yBase + 0.14, b.z + doorOffset, 0.74, 0.28, 2.1, '#e2c598');
  }

  // Real sloped striped café awning
  if (b.awning) {
    addSlopedAwning(mb, b, yBase, b.awning);
  }

  // Cozy warm glowing wall lantern beside the door
  if (b.hasLanterns) {
    placeOnFace(b.facing, 0.34, yBase + 1.98, 0.2, 0.32, 0.44, 0.32, 'white', '#ffd15c', emissiveMb);
    placeOnFace(b.facing, 0.34, yBase + 2.26, 0.2, 0.46, 0.14, 0.44, 'white', '#3a3430', mb);
  }

  // Windows on all 4 facades + optional window flower boxes
  const allFaces: Building['facing'][] = ['north', 'south', 'east', 'west'];
  for (const face of allFaces) {
    const faceWidth = face === 'north' || face === 'south' ? b.width : b.depth;
    const cols = Math.max(1, Math.floor((faceWidth - 1.5) / 2.6));
    for (let f = 0; f < b.floors; f++) {
      const winY = yBase + 1.65 + f * 2.55;
      if (winY + 0.92 > yTop - 0.2) continue;
      for (let c = 0; c < cols; c++) {
        const u = cols === 1 ? (face === b.facing && f === 0 ? 1.55 : 0) : (c - (cols - 1) / 2) * 2.35;
        if (face === b.facing && f === 0 && Math.abs(u - doorOffset) < 1.25) continue;
        placeOnFace(face, u, winY, 0.04, 1.32, 1.48, 0.12, 'windowPane', '#ffffff');

        // Cute terracotta flower box with greenery & warm flowers under front upper windows
        if (b.hasFlowerBoxes && face === b.facing && f >= 1) {
          placeOnFace(face, u, winY - 0.88, 0.2, 1.26, 0.26, 0.32, 'white', '#b55d3d');
          placeOnFace(face, u, winY - 0.68, 0.2, 1.12, 0.22, 0.28, 'foliage', '#ffffff');
        }
      }
    }
  }
}

function addGreenery(mb: MeshBuilder, g: GreeneryProp): void {
  const yBase = 0.22;
  const s = g.scale;
  if (g.kind === 'bush') {
    mb.addBox('foliage', g.x, yBase + 0.44 * s, g.z, 1.35 * s, 0.88 * s, 1.15 * s, '#ffffff', 0.48);
    mb.addBox('foliage', g.x + 0.35 * s, yBase + 0.62 * s, g.z - 0.12 * s, 0.85 * s, 0.72 * s, 0.8 * s, '#f2f7e8', 0.48);
    mb.addBox('foliage', g.x - 0.32 * s, yBase + 0.55 * s, g.z + 0.15 * s, 0.78 * s, 0.64 * s, 0.74 * s, '#dcebd1', 0.48);
  } else if (g.kind === 'pot') {
    mb.addBox('white', g.x, yBase + 0.28 * s, g.z, 0.58 * s, 0.56 * s, 0.58 * s, '#ba603f');
    mb.addBox('white', g.x, yBase + 0.56 * s, g.z, 0.68 * s, 0.14 * s, 0.68 * s, '#cc734f');
    mb.addBox('foliage', g.x, yBase + 0.88 * s, g.z, 0.72 * s, 0.62 * s, 0.72 * s, '#ffffff', 0.65);
    mb.addBox('foliage', g.x, yBase + 1.24 * s, g.z, 0.42 * s, 0.38 * s, 0.42 * s, '#ecf7dc', 0.65);
  } else {
    mb.addBox('white', g.x, yBase + 0.12, g.z, 1.15 * s, 0.24, 1.15 * s, '#634a36');
    mb.addBox('white', g.x, yBase + 1.35 * s, g.z, 0.58 * s, 2.3 * s, 0.58 * s, '#7d5034');
    mb.addBox('foliage', g.x, yBase + 2.85 * s, g.z, 2.35 * s, 1.65 * s, 2.35 * s, '#ffffff', 0.38);
    mb.addBox('foliage', g.x, yBase + 3.95 * s, g.z, 1.65 * s, 1.05 * s, 1.65 * s, '#eef7e4', 0.38);
    mb.addBox('foliage', g.x + 0.62 * s, yBase + 2.45 * s, g.z + 0.55 * s, 1.1 * s, 0.9 * s, 1.1 * s, '#e2edd4', 0.38);
  }
}

export interface MapView {
  staticMeshes: GpuMesh[];
  emissiveMeshes: GpuMesh[];
}

/** Builds ONLY the plain 3D city map geometry (no player, no physics). */
export function createMapView(gl: WebGLRenderingContext, map: CityMapData): MapView {
  const mb = new MeshBuilder();
  const emb = new MeshBuilder();

  const span = map.worldHalfSize * 2 + 24;
  mb.addTopPlane('asphalt', 0, 0, 0, span, span, '#ffffff', span / 4, span / 4);
  mb.addTopPlane('foliage', 0, -0.02, 0, span + 60, span + 60, '#c6cfa8', 18, 18);

  // Dashed lane lines
  for (const r of map.roadCoords) {
    for (let z = -34; z <= 34; z += 4.2) {
      if (map.roadCoords.some((rc) => Math.abs(z - rc) < map.roadWidth * 0.62)) continue;
      mb.addTopPlane('white', r, 0.025, z, 0.24, 1.8, '#e8cfa0', 1, 1);
    }
    for (let x = -34; x <= 34; x += 4.2) {
      if (map.roadCoords.some((rc) => Math.abs(x - rc) < map.roadWidth * 0.62)) continue;
      mb.addTopPlane('white', x, 0.025, r, 1.8, 0.24, '#e8cfa0', 1, 1);
    }
  }

  // Intersection crosswalks
  const cwOffset = map.roadWidth * 0.56;
  for (const rx of map.roadCoords) {
    for (const rz of map.roadCoords) {
      for (let i = -3; i <= 3; i++) {
        const s = i * 1.1;
        mb.addTopPlane('white', rx + s, 0.03, rz - cwOffset, 0.52, 1.45, '#eadbc0', 1, 1);
        mb.addTopPlane('white', rx + s, 0.03, rz + cwOffset, 0.52, 1.45, '#eadbc0', 1, 1);
        mb.addTopPlane('white', rx - cwOffset, 0.03, rz + s, 1.45, 0.52, '#eadbc0', 1, 1);
        mb.addTopPlane('white', rx + cwOffset, 0.03, rz + s, 1.45, 0.52, '#eadbc0', 1, 1);
      }
    }
  }

  // Speed bumps
  for (const sb of map.speedBumps) {
    mb.addBox('speedBump', sb.x, 0.07, sb.z, sb.width, 0.14, sb.depth, '#ffffff', 0);
  }

  // Raised sandstone sidewalks
  for (const sw of map.sidewalks) {
    mb.addBox('sidewalk', sw.x, 0.11, sw.z, sw.width, 0.22, sw.depth, '#ffffff', 0.24);
  }

  // Buildings with upgraded brick textures & real sloped/detailed roofs
  for (const b of map.buildings) {
    addBuilding(mb, b, emb);
  }

  // Greenery
  for (const g of map.greenery) {
    addGreenery(mb, g);
  }

  // Street lamps
  for (const lp of map.lamps) {
    mb.addBox('white', lp.x, 0.34, lp.z, 0.42, 0.28, 0.42, '#40444a');
    mb.addBox('white', lp.x, 1.9, lp.z, 0.18, 3.0, 0.18, '#383d44');
    mb.addBox('white', lp.x, 3.68, lp.z, 0.56, 0.14, 0.56, '#2d3137');
    emb.addBox('white', lp.x, 3.42, lp.z, 0.36, 0.4, 0.36, '#ffd670');
  }

  return {
    staticMeshes: mb.build(gl),
    emissiveMeshes: emb.build(gl),
  };
}
