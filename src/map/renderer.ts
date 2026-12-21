import type { Building, CityMap, GreeneryProp, ScooterState } from '../types';
import { createTextureAtlas, type TextureAtlas } from './textures';

type Mat4 = Float32Array;
type TexKey = keyof TextureAtlas;

const FLOATS_PER_VERT = 11; // x, y, z, nx, ny, nz, u, v, r, g, b

function mat4Identity(): Mat4 {
  const m = new Float32Array(16);
  m[0] = 1;
  m[5] = 1;
  m[10] = 1;
  m[15] = 1;
  return m;
}

function mat4Multiply(a: Mat4, b: Mat4): Mat4 {
  const out = new Float32Array(16);
  for (let col = 0; col < 4; col++) {
    const b0 = b[col * 4];
    const b1 = b[col * 4 + 1];
    const b2 = b[col * 4 + 2];
    const b3 = b[col * 4 + 3];
    out[col * 4] = a[0] * b0 + a[4] * b1 + a[8] * b2 + a[12] * b3;
    out[col * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9] * b2 + a[13] * b3;
    out[col * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
    out[col * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
  }
  return out;
}

function mat4Perspective(fovRad: number, aspect: number, near: number, far: number): Mat4 {
  const f = 1 / Math.tan(fovRad / 2);
  const nf = 1 / (near - far);
  const out = new Float32Array(16);
  out[0] = f / aspect;
  out[5] = f;
  out[10] = (far + near) * nf;
  out[11] = -1;
  out[14] = 2 * far * near * nf;
  return out;
}

function mat4LookAt(
  ex: number,
  ey: number,
  ez: number,
  tx: number,
  ty: number,
  tz: number
): Mat4 {
  let zx = ex - tx;
  let zy = ey - ty;
  let zz = ez - tz;
  let len = Math.hypot(zx, zy, zz) || 1;
  zx /= len;
  zy /= len;
  zz /= len;

  // up = (0, 1, 0)
  let xx = zz;
  let xy = 0;
  let xz = -zx;
  len = Math.hypot(xx, xy, xz) || 1;
  xx /= len;
  xy /= len;
  xz /= len;

  const yx = zy * xz - zz * xy;
  const yy = zz * xx - zx * xz;
  const yz = zx * xy - zy * xx;

  const out = new Float32Array(16);
  out[0] = xx;
  out[4] = xy;
  out[8] = xz;
  out[12] = -(xx * ex + xy * ey + xz * ez);
  out[1] = yx;
  out[5] = yy;
  out[9] = yz;
  out[13] = -(yx * ex + yy * ey + yz * ez);
  out[2] = zx;
  out[6] = zy;
  out[10] = zz;
  out[14] = -(zx * ex + zy * ey + zz * ez);
  out[15] = 1;
  return out;
}

function mat4Translate(x: number, y: number, z: number): Mat4 {
  const m = mat4Identity();
  m[12] = x;
  m[13] = y;
  m[14] = z;
  return m;
}

function mat4RotateX(rad: number): Mat4 {
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  const m = mat4Identity();
  m[5] = c;
  m[6] = s;
  m[9] = -s;
  m[10] = c;
  return m;
}

function mat4RotateY(rad: number): Mat4 {
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  const m = mat4Identity();
  m[0] = c;
  m[2] = -s;
  m[8] = s;
  m[10] = c;
  return m;
}

function mat4RotateZ(rad: number): Mat4 {
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  const m = mat4Identity();
  m[0] = c;
  m[1] = s;
  m[4] = -s;
  m[5] = c;
  return m;
}

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

class MeshBuilder {
  private buckets = new Map<TexKey, number[]>();

  private get(tex: TexKey): number[] {
    let arr = this.buckets.get(tex);
    if (!arr) {
      arr = [];
      this.buckets.set(tex, arr);
    }
    return arr;
  }

  pushVert(
    tex: TexKey,
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    nz: number,
    u: number,
    v: number,
    rgb: [number, number, number]
  ): void {
    this.get(tex).push(x, y, z, nx, ny, nz, u, v, rgb[0], rgb[1], rgb[2]);
  }

  addQuad(
    tex: TexKey,
    p0: [number, number, number],
    p1: [number, number, number],
    p2: [number, number, number],
    p3: [number, number, number],
    n: [number, number, number],
    uMax: number,
    vMax: number,
    rgb: [number, number, number]
  ): void {
    // Counter-clockwise front face: p0->p1->p2, p0->p2->p3
    this.pushVert(tex, p0[0], p0[1], p0[2], n[0], n[1], n[2], 0, 0, rgb);
    this.pushVert(tex, p1[0], p1[1], p1[2], n[0], n[1], n[2], uMax, 0, rgb);
    this.pushVert(tex, p2[0], p2[1], p2[2], n[0], n[1], n[2], uMax, vMax, rgb);
    this.pushVert(tex, p0[0], p0[1], p0[2], n[0], n[1], n[2], 0, 0, rgb);
    this.pushVert(tex, p2[0], p2[1], p2[2], n[0], n[1], n[2], uMax, vMax, rgb);
    this.pushVert(tex, p3[0], p3[1], p3[2], n[0], n[1], n[2], 0, vMax, rgb);
  }

  addBox(
    tex: TexKey,
    cx: number,
    cy: number,
    cz: number,
    w: number,
    h: number,
    d: number,
    color: string | [number, number, number] = '#ffffff',
    uvScale = 0
  ): void {
    const rgb = typeof color === 'string' ? hexToRgb(color) : color;
    const hw = w / 2;
    const hh = h / 2;
    const hd = d / 2;
    const x0 = cx - hw;
    const x1 = cx + hw;
    const y0 = cy - hh;
    const y1 = cy + hh;
    const z0 = cz - hd;
    const z1 = cz + hd;

    const uX = uvScale > 0 ? w * uvScale : 1;
    const uZ = uvScale > 0 ? d * uvScale : 1;
    const vY = uvScale > 0 ? h * uvScale : 1;

    // +Z front
    this.addQuad(tex, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], uX, vY, rgb);
    // -Z back
    this.addQuad(tex, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], uX, vY, rgb);
    // +X right
    this.addQuad(tex, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], uZ, vY, rgb);
    // -X left
    this.addQuad(tex, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], uZ, vY, rgb);
    // +Y top
    this.addQuad(tex, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], uX, uZ, rgb);
    // -Y bottom
    this.addQuad(tex, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], uX, uZ, rgb);
  }

  addTopPlane(
    tex: TexKey,
    cx: number,
    y: number,
    cz: number,
    w: number,
    d: number,
    color: string,
    uMax: number,
    vMax: number
  ): void {
    const rgb = hexToRgb(color);
    const hw = w / 2;
    const hd = d / 2;
    this.addQuad(
      tex,
      [cx - hw, y, cz + hd],
      [cx + hw, y, cz + hd],
      [cx + hw, y, cz - hd],
      [cx - hw, y, cz - hd],
      [0, 1, 0],
      uMax,
      vMax,
      rgb
    );
  }

  /** Wheel oriented in the Y-Z plane (rolls around X axis) */
  addWheel(cx: number, cy: number, cz: number, radius: number, width: number, tireHex: string, rimHex: string): void {
    const segments = 10;
    const hw = width / 2;
    const tireRgb = hexToRgb(tireHex);
    const rimRgb = hexToRgb(rimHex);
    const rimR = radius * 0.56;

    for (let i = 0; i < segments; i++) {
      const a0 = (i / segments) * Math.PI * 2;
      const a1 = ((i + 1) / segments) * Math.PI * 2;
      const y0 = cy + Math.sin(a0) * radius;
      const z0 = cz + Math.cos(a0) * radius;
      const y1 = cy + Math.sin(a1) * radius;
      const z1 = cz + Math.cos(a1) * radius;
      const ny = Math.sin((a0 + a1) * 0.5);
      const nz = Math.cos((a0 + a1) * 0.5);

      // Tread quad (CCW outward normal)
      this.addQuad(
        'white',
        [cx + hw, y0, z0],
        [cx + hw, y1, z1],
        [cx - hw, y1, z1],
        [cx - hw, y0, z0],
        [0, ny, nz],
        1,
        1,
        tireRgb
      );

      // Right hub cap (+X)
      const ry0 = cy + Math.sin(a0) * rimR;
      const rz0 = cz + Math.cos(a0) * rimR;
      const ry1 = cy + Math.sin(a1) * rimR;
      const rz1 = cz + Math.cos(a1) * rimR;
      this.pushVert('white', cx + hw + 0.005, cy, cz, 1, 0, 0, 0.5, 0.5, rimRgb);
      this.pushVert('white', cx + hw + 0.005, y1, z1, 1, 0, 0, 0, 0, tireRgb);
      this.pushVert('white', cx + hw + 0.005, y0, z0, 1, 0, 0, 1, 0, tireRgb);
      this.pushVert('white', cx + hw + 0.015, cy, cz, 1, 0, 0, 0.5, 0.5, rimRgb);
      this.pushVert('white', cx + hw + 0.015, ry1, rz1, 1, 0, 0, 0, 0, rimRgb);
      this.pushVert('white', cx + hw + 0.015, ry0, rz0, 1, 0, 0, 1, 0, rimRgb);

      // Left hub cap (-X)
      this.pushVert('white', cx - hw - 0.005, cy, cz, -1, 0, 0, 0.5, 0.5, rimRgb);
      this.pushVert('white', cx - hw - 0.005, y0, z0, -1, 0, 0, 0, 0, tireRgb);
      this.pushVert('white', cx - hw - 0.005, y1, z1, -1, 0, 0, 1, 0, tireRgb);
      this.pushVert('white', cx - hw - 0.015, cy, cz, -1, 0, 0, 0.5, 0.5, rimRgb);
      this.pushVert('white', cx - hw - 0.015, ry0, rz0, -1, 0, 0, 0, 0, rimRgb);
      this.pushVert('white', cx - hw - 0.015, ry1, rz1, -1, 0, 0, 1, 0, rimRgb);
    }
  }

  build(gl: WebGLRenderingContext): GpuMesh[] {
    const meshes: GpuMesh[] = [];
    for (const [tex, data] of this.buckets.entries()) {
      if (data.length === 0) continue;
      const arr = new Float32Array(data);
      const buffer = gl.createBuffer()!;
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
      meshes.push({ tex, buffer, vertexCount: arr.length / FLOATS_PER_VERT });
    }
    return meshes;
  }
}

interface GpuMesh {
  tex: TexKey;
  buffer: WebGLBuffer;
  vertexCount: number;
}

interface PuffParticle {
  x: number;
  y: number;
  z: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
}

const VERT_SRC = `
attribute vec3 aPos;
attribute vec3 aNormal;
attribute vec2 aUv;
attribute vec3 aColor;

uniform mat4 uViewProj;
uniform mat4 uModel;

varying vec3 vNormal;
varying vec2 vUv;
varying vec3 vColor;
varying vec3 vWorldPos;

void main() {
  vec4 wp = uModel * vec4(aPos, 1.0);
  vWorldPos = wp.xyz;
  vNormal = normalize(mat3(uModel[0].xyz, uModel[1].xyz, uModel[2].xyz) * aNormal);
  vUv = aUv;
  vColor = aColor;
  gl_Position = uViewProj * wp;
}
`;

const FRAG_SRC = `
precision mediump float;

varying vec3 vNormal;
varying vec2 vUv;
varying vec3 vColor;
varying vec3 vWorldPos;

uniform sampler2D uTex;
uniform vec3 uCamPos;
uniform vec3 uFogColor;
uniform float uEmissive;

void main() {
  vec4 texel = texture2D(uTex, vUv);
  vec3 base = texel.rgb * vColor;

  // Warm late-afternoon sunlit key light + cozy sky/ground hemisphere ambient
  vec3 sunDir = normalize(vec3(0.58, 0.78, 0.42));
  float ndl = max(dot(normalize(vNormal), sunDir), 0.0);
  float hemi = 0.5 + 0.5 * normalize(vNormal).y;
  vec3 ambient = mix(vec3(0.46, 0.36, 0.31), vec3(0.68, 0.64, 0.58), hemi);
  vec3 sunLight = vec3(0.62, 0.54, 0.41) * ndl;
  vec3 lit = base * (ambient + sunLight);

  // Subtle unlit glow for lanterns, windows, headlight, taillight
  vec3 color = mix(lit, base * 1.15, uEmissive);

  // Gentle warm golden haze in the far background
  float dist = length(vWorldPos.xz - uCamPos.xz);
  float fog = smoothstep(38.0, 88.0, dist);
  color = mix(color, uFogColor, fog);

  gl_FragColor = vec4(color, 1.0);
}
`;

function compileShader(gl: WebGLRenderingContext, type: number, src: string): WebGLShader {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(s) || 'Shader compile failed');
  }
  return s;
}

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

function roofTexFor(style: Building['roofStyle']): TexKey {
  switch (style) {
    case 'terracotta':
      return 'terracottaRoof';
    case 'slate':
      return 'slateRoof';
    case 'warm_flat':
      return 'warmFlatRoof';
  }
}

function addBuildingDetails(
  mb: MeshBuilder,
  b: Building,
  emissiveMb: MeshBuilder
): void {
  const yBase = 0.22;
  const hw = b.width / 2;
  const hd = b.depth / 2;

  // Main brick body
  mb.addBox(wallTexFor(b.wallStyle), b.x, yBase + b.height / 2, b.z, b.width, b.height, b.depth, '#ffffff', 0.26);

  // Sandstone plinth / base trim (matches cozy brick foundation in reference)
  mb.addBox('white', b.x, yBase + 0.26, b.z, b.width + 0.16, 0.52, b.depth + 0.16, '#dfc49a');

  // Cream roof cornice band
  mb.addBox('white', b.x, yBase + b.height + 0.14, b.z, b.width + 0.34, 0.28, b.depth + 0.34, '#e9d3b0');

  // Stepped retro roof
  const rTex = roofTexFor(b.roofStyle);
  if (b.roofStyle === 'warm_flat') {
    // Flat parapet rooftop with warm sandstone rim
    mb.addBox(rTex, b.x, yBase + b.height + 0.34, b.z, b.width - 0.15, 0.22, b.depth - 0.15, '#ffffff', 0.22);
    mb.addBox('white', b.x, yBase + b.height + 0.5, b.z - hd + 0.18, b.width + 0.14, 0.28, 0.36, '#e6ceaa');
    mb.addBox('white', b.x, yBase + b.height + 0.5, b.z + hd - 0.18, b.width + 0.14, 0.28, 0.36, '#e6ceaa');
    mb.addBox('white', b.x - hw + 0.18, yBase + b.height + 0.5, b.z, 0.36, 0.28, b.depth - 0.3, '#e6ceaa');
    mb.addBox('white', b.x + hw - 0.18, yBase + b.height + 0.5, b.z, 0.36, 0.28, b.depth - 0.3, '#e6ceaa');
  } else {
    // Two-tier cozy hipped pixel roof
    mb.addBox(rTex, b.x, yBase + b.height + 0.52, b.z, b.width + 0.2, 0.52, b.depth + 0.2, '#ffffff', 0.24);
    mb.addBox(rTex, b.x, yBase + b.height + 1.0, b.z, b.width * 0.72, 0.48, b.depth * 0.72, '#f5e4d2', 0.24);
    // Cute small chimney
    mb.addBox('terracottaWall', b.x + hw * 0.42, yBase + b.height + 1.45, b.z - hd * 0.28, 0.9, 1.0, 0.9, '#ffffff', 0.35);
    mb.addBox('white', b.x + hw * 0.42, yBase + b.height + 1.98, b.z - hd * 0.28, 1.1, 0.16, 1.1, '#e8cfa6');
  }

  // Helper to attach facade elements on any cardinal side
  const placeOnFace = (
    face: Building['facing'],
    localU: number,
    localY: number,
    out: number,
    w: number,
    h: number,
    tex: TexKey,
    color: string,
    target: MeshBuilder = mb
  ) => {
    const t = 0.12;
    if (face === 'south') {
      target.addBox(tex, b.x + localU, localY, b.z + hd + out, w, h, t, color);
    } else if (face === 'north') {
      target.addBox(tex, b.x - localU, localY, b.z - hd - out, w, h, t, color);
    } else if (face === 'east') {
      target.addBox(tex, b.x + hw + out, localY, b.z - localU, t, h, w, color);
    } else {
      target.addBox(tex, b.x - hw - out, localY, b.z + localU, t, h, w, color);
    }
  };

  // Front wooden door & small sandstone stoop step
  const doorOffset = -0.8;
  placeOnFace(b.facing, doorOffset, yBase + 1.18, 0.04, 1.45, 2.25, 'woodDoor', '#ffffff');
  if (b.facing === 'south') {
    mb.addBox('white', b.x + doorOffset, yBase + 0.14, b.z + hd + 0.35, 2.1, 0.28, 0.72, '#e2c598');
  } else if (b.facing === 'north') {
    mb.addBox('white', b.x - doorOffset, yBase + 0.14, b.z - hd - 0.35, 2.1, 0.28, 0.72, '#e2c598');
  } else if (b.facing === 'east') {
    mb.addBox('white', b.x + hw + 0.35, yBase + 0.14, b.z - doorOffset, 0.72, 0.28, 2.1, '#e2c598');
  } else {
    mb.addBox('white', b.x - hw - 0.35, yBase + 0.14, b.z + doorOffset, 0.72, 0.28, 2.1, '#e2c598');
  }

  // Optional cozy shop awning on the front facade
  if (b.awningColor) {
    const awW = (b.facing === 'north' || b.facing === 'south' ? b.width : b.depth) * 0.62;
    if (b.facing === 'south') {
      mb.addBox('white', b.x, yBase + 2.65, b.z + hd + 0.52, awW, 0.22, 1.05, b.awningColor);
      mb.addBox('white', b.x, yBase + 2.52, b.z + hd + 0.98, awW, 0.18, 0.16, '#edd8b6');
    } else if (b.facing === 'north') {
      mb.addBox('white', b.x, yBase + 2.65, b.z - hd - 0.52, awW, 0.22, 1.05, b.awningColor);
      mb.addBox('white', b.x, yBase + 2.52, b.z - hd - 0.98, awW, 0.18, 0.16, '#edd8b6');
    } else if (b.facing === 'east') {
      mb.addBox('white', b.x + hw + 0.52, yBase + 2.65, b.z, 1.05, 0.22, awW, b.awningColor);
      mb.addBox('white', b.x + hw + 0.98, yBase + 2.52, b.z, 0.16, 0.18, awW, '#edd8b6');
    } else {
      mb.addBox('white', b.x - hw - 0.52, yBase + 2.65, b.z, 1.05, 0.22, awW, b.awningColor);
      mb.addBox('white', b.x - hw - 0.98, yBase + 2.52, b.z, 0.16, 0.18, awW, '#edd8b6');
    }
  }

  // Warm glowing wall lantern beside the door (straight from reference!)
  if (b.hasLanterns) {
    placeOnFace(b.facing, 0.35, yBase + 1.98, 0.18, 0.34, 0.44, 'white', '#ffcf5c', emissiveMb);
    placeOnFace(b.facing, 0.35, yBase + 2.26, 0.18, 0.46, 0.14, 'white', '#3a3430', mb);
  }

  // Windows across all 4 walls so every street feels lively from every angle
  const allFaces: Building['facing'][] = ['north', 'south', 'east', 'west'];
  for (const face of allFaces) {
    const faceWidth = face === 'north' || face === 'south' ? b.width : b.depth;
    const cols = Math.max(1, Math.floor((faceWidth - 1.4) / 2.6));
    for (let f = 0; f < b.floors; f++) {
      const winY = yBase + 1.65 + f * 2.55;
      if (winY + 0.9 > yBase + b.height) continue;
      for (let c = 0; c < cols; c++) {
        const u = cols === 1 ? (face === b.facing && f === 0 ? 1.55 : 0) : (c - (cols - 1) / 2) * 2.35;
        // Skip overlapping the door on ground floor front face
        if (face === b.facing && f === 0 && Math.abs(u - doorOffset) < 1.25) continue;
        placeOnFace(face, u, winY, 0.04, 1.32, 1.48, 'windowPane', '#ffffff');
      }
    }
  }
}

function addGreenery(mb: MeshBuilder, g: GreeneryProp): void {
  const yBase = 0.22;
  const s = g.scale;
  if (g.kind === 'bush') {
    mb.addBox('foliage', g.x, yBase + 0.44 * s, g.z, 1.35 * s, 0.88 * s, 1.15 * s, '#ffffff', 0.5);
    mb.addBox('foliage', g.x + 0.35 * s, yBase + 0.62 * s, g.z - 0.12 * s, 0.85 * s, 0.72 * s, 0.8 * s, '#f2f7e8', 0.5);
    mb.addBox('foliage', g.x - 0.32 * s, yBase + 0.55 * s, g.z + 0.15 * s, 0.78 * s, 0.64 * s, 0.74 * s, '#dcebd1', 0.5);
  } else if (g.kind === 'pot') {
    // Terracotta pot + leafy plant (straight from reference!)
    mb.addBox('white', g.x, yBase + 0.28 * s, g.z, 0.58 * s, 0.56 * s, 0.58 * s, '#ba603f');
    mb.addBox('white', g.x, yBase + 0.56 * s, g.z, 0.68 * s, 0.14 * s, 0.68 * s, '#cc734f');
    mb.addBox('foliage', g.x, yBase + 0.88 * s, g.z, 0.72 * s, 0.62 * s, 0.72 * s, '#ffffff', 0.7);
    mb.addBox('foliage', g.x, yBase + 1.24 * s, g.z, 0.42 * s, 0.38 * s, 0.42 * s, '#ecf7dc', 0.7);
  } else {
    // Compact retro blocky tree
    mb.addBox('white', g.x, yBase + 0.12, g.z, 1.15 * s, 0.24, 1.15 * s, '#634a36');
    mb.addBox('white', g.x, yBase + 1.35 * s, g.z, 0.58 * s, 2.3 * s, 0.58 * s, '#7d5034');
    mb.addBox('foliage', g.x, yBase + 2.85 * s, g.z, 2.35 * s, 1.65 * s, 2.35 * s, '#ffffff', 0.4);
    mb.addBox('foliage', g.x, yBase + 3.95 * s, g.z, 1.65 * s, 1.05 * s, 1.65 * s, '#eef7e4', 0.4);
    mb.addBox('foliage', g.x + 0.62 * s, yBase + 2.45 * s, g.z + 0.55 * s, 1.1 * s, 0.9 * s, 1.1 * s, '#e2edd4', 0.4);
  }
}

function buildCityMeshes(gl: WebGLRenderingContext, map: CityMap): { staticMeshes: GpuMesh[]; emissiveMeshes: GpuMesh[] } {
  const mb = new MeshBuilder();
  const emb = new MeshBuilder();

  // Warm base road ground plane
  const span = map.worldHalfSize * 2 + 24;
  mb.addTopPlane('asphalt', 0, 0, 0, span, span, '#ffffff', span / 4, span / 4);

  // Outer warm grass apron beyond buildings so horizon looks lush
  mb.addTopPlane('foliage', 0, -0.02, 0, span + 60, span + 60, '#c6cfa8', 18, 18);

  // Painted yellow/cream dashed road centerlines & white crosswalks
  for (const r of map.roadCoords) {
    // North-south dashed line
    for (let z = -34; z <= 34; z += 4.2) {
      if (map.roadCoords.some((rc) => Math.abs(z - rc) < map.roadWidth * 0.62)) continue;
      mb.addTopPlane('white', r, 0.025, z, 0.24, 1.8, '#e8cfa0', 1, 1);
    }
    // East-west dashed line
    for (let x = -34; x <= 34; x += 4.2) {
      if (map.roadCoords.some((rc) => Math.abs(x - rc) < map.roadWidth * 0.62)) continue;
      mb.addTopPlane('white', x, 0.025, r, 1.8, 0.24, '#e8cfa0', 1, 1);
    }
  }

  // Crisp crosswalk stripes at every intersection
  const cwOffset = map.roadWidth * 0.56;
  for (const rx of map.roadCoords) {
    for (const rz of map.roadCoords) {
      for (let i = -3; i <= 3; i++) {
        const s = i * 1.1;
        // North & south crosswalks
        mb.addTopPlane('white', rx + s, 0.03, rz - cwOffset, 0.52, 1.45, '#eadbc0', 1, 1);
        mb.addTopPlane('white', rx + s, 0.03, rz + cwOffset, 0.52, 1.45, '#eadbc0', 1, 1);
        // West & east crosswalks
        mb.addTopPlane('white', rx - cwOffset, 0.03, rz + s, 1.45, 0.52, '#eadbc0', 1, 1);
        mb.addTopPlane('white', rx + cwOffset, 0.03, rz + s, 1.45, 0.52, '#eadbc0', 1, 1);
      }
    }
  }

  // Speed bumps with yellow/dark retro hazard stripes
  for (const sb of map.speedBumps) {
    mb.addBox('speedBump', sb.x, 0.07, sb.z, sb.width, 0.14, sb.depth, '#ffffff', 0);
  }

  // Warm sandstone sidewalks with crisp raised curb edging
  for (const sw of map.sidewalks) {
    mb.addBox('sidewalk', sw.x, 0.11, sw.z, sw.width, 0.22, sw.depth, '#ffffff', 0.28);
  }

  // Cozy warm brick buildings
  for (const b of map.buildings) {
    addBuildingDetails(mb, b, emb);
  }

  // Greenery: trees, bushes, potted plants
  for (const g of map.greenery) {
    addGreenery(mb, g);
  }

  // Vintage street lamps
  for (const lp of map.lamps) {
    mb.addBox('white', lp.x, 0.34, lp.z, 0.42, 0.28, 0.42, '#40444a');
    mb.addBox('white', lp.x, 1.9, lp.z, 0.18, 3.0, 0.18, '#383d44');
    mb.addBox('white', lp.x, 3.68, lp.z, 0.56, 0.14, 0.56, '#2d3137');
    emb.addBox('white', lp.x, 3.42, lp.z, 0.36, 0.4, 0.36, '#ffd670');
  }

  return { staticMeshes: mb.build(gl), emissiveMeshes: emb.build(gl) };
}

/**
 * Vintage cream Vespa scooter + courier in brown jacket & tan open-face helmet
 * matching the user's reference illustration.
 * Local space: forward is -Z, up is +Y, origin is ground contact beneath center.
 */
function buildScooterMeshes(gl: WebGLRenderingContext): {
  body: GpuMesh[];
  emissive: GpuMesh[];
  frontFork: GpuMesh[];
  frontForkEmissive: GpuMesh[];
  wheel: GpuMesh[];
  shadow: GpuMesh[];
} {
  const body = new MeshBuilder();
  const em = new MeshBuilder();
  const fork = new MeshBuilder();
  const forkEm = new MeshBuilder();
  const wheel = new MeshBuilder();
  const shadow = new MeshBuilder();

  const cream = '#f1dbb4';
  const creamShade = '#d9bc8a';
  const seatDark = '#3a3b42';
  const chrome = '#cdd0d4';
  const jacket = '#8f5b38';
  const jacketLight = '#a86e46';
  const satchel = '#613b21';
  const jeans = '#3b4e66';
  const shoeBrown = '#78482c';
  const helmet = '#d5b786';
  const skin = '#ebb78c';

  // --- SCOOTER BODY ---
  // Floorboard step-through
  body.addBox('white', 0, 0.34, 0.02, 0.72, 0.12, 1.05, creamShade);
  body.addBox('white', 0, 0.41, 0.04, 0.58, 0.04, 0.88, '#413e3b'); // rubber mat

  // Rounded rear engine cowl / cream Vespa body
  body.addBox('white', 0, 0.66, 0.58, 0.78, 0.56, 0.88, cream);
  body.addBox('white', -0.42, 0.62, 0.64, 0.16, 0.44, 0.78, creamShade); // left rounded cowl
  body.addBox('white', 0.42, 0.62, 0.64, 0.16, 0.44, 0.78, creamShade); // right rounded cowl
  // Cute side vent strips
  body.addBox('white', -0.51, 0.66, 0.64, 0.03, 0.05, 0.46, '#b59465');
  body.addBox('white', 0.51, 0.66, 0.64, 0.03, 0.05, 0.46, '#b59465');

  // Rear fender curving over rear wheel
  body.addBox('white', 0, 0.78, 1.02, 0.46, 0.22, 0.28, cream);
  body.addBox('white', 0, 0.54, 1.12, 0.42, 0.28, 0.14, creamShade);
  // License plate & glowing ruby taillight
  body.addBox('white', 0, 0.5, 1.2, 0.24, 0.16, 0.04, '#eddcc2');
  em.addBox('white', 0, 0.78, 1.16, 0.22, 0.13, 0.08, '#e34b3b');

  // Front cream leg shield / apron
  body.addBox('white', 0, 0.86, -0.56, 0.74, 0.92, 0.22, cream);
  body.addBox('white', 0, 0.78, -0.68, 0.34, 0.64, 0.1, creamShade); // horn nose ridge
  body.addBox('white', 0, 0.52, -0.73, 0.16, 0.18, 0.06, '#b89668'); // little chrome horn badge

  // Dark cushioned Vespa seat
  body.addBox('white', 0, 1.01, 0.38, 0.54, 0.16, 0.86, seatDark);
  body.addBox('white', 0, 1.1, 0.38, 0.48, 0.08, 0.78, '#4a4c54');

  // Rear metal rack & strapped cardboard delivery box! (matches reference!)
  body.addBox('white', 0, 0.98, 1.04, 0.64, 0.06, 0.58, chrome);
  body.addBox('boxSide', 0, 1.32, 1.06, 0.78, 0.64, 0.72, '#ffffff');
  // Box lid overhanging slightly
  body.addBox('white', 0, 1.66, 1.06, 0.84, 0.1, 0.78, '#dfc090');
  // Dark lid straps
  body.addBox('white', -0.22, 1.715, 1.06, 0.08, 0.04, 0.8, '#362c25');
  body.addBox('white', 0.22, 1.715, 1.06, 0.08, 0.04, 0.8, '#362c25');

  // --- DELIVERY RIDER ---
  // Left & right legs (cuffed blue jeans + brown sneakers with white soles)
  for (const sx of [-1, 1]) {
    const xLeg = sx * 0.25;
    // Thigh
    body.addBox('white', xLeg, 1.02, 0.06, 0.22, 0.22, 0.44, jeans);
    // Lower leg / shin
    body.addBox('white', xLeg, 0.72, -0.14, 0.2, 0.46, 0.22, jeans);
    // Jean cuff
    body.addBox('white', xLeg, 0.52, -0.14, 0.22, 0.08, 0.24, '#7d92ad');
    // Brown sneaker + crisp white sole
    body.addBox('white', xLeg, 0.44, -0.22, 0.21, 0.1, 0.34, shoeBrown);
    body.addBox('white', xLeg, 0.4, -0.22, 0.22, 0.04, 0.36, '#efe6d6');
  }

  // Warm brown bomber jacket torso
  body.addBox('white', 0, 1.44, 0.22, 0.56, 0.66, 0.36, jacket);
  // Subtle lighter collar & shoulder trim
  body.addBox('white', 0, 1.78, 0.22, 0.42, 0.1, 0.32, jacketLight);
  // Crossbody brown satchel strap across back & bag at side!
  body.addBox('white', -0.06, 1.44, 0.41, 0.1, 0.64, 0.06, satchel);
  body.addBox('white', 0.34, 1.24, 0.32, 0.18, 0.34, 0.38, satchel);
  body.addBox('white', 0.44, 1.28, 0.32, 0.04, 0.16, 0.2, '#82512f'); // satchel flap buckle

  // Arms reaching forward to handlebars
  for (const sx of [-1, 1]) {
    body.addBox('white', sx * 0.34, 1.56, 0.04, 0.18, 0.18, 0.5, jacketLight);
    body.addBox('white', sx * 0.36, 1.48, -0.26, 0.16, 0.16, 0.24, jacket);
    // Warm skin hands
    body.addBox('white', sx * 0.38, 1.46, -0.42, 0.13, 0.13, 0.13, skin);
  }

  // Head + retro tan open-face helmet with dark visor band (matches reference!)
  body.addBox('white', 0, 1.98, 0.16, 0.38, 0.36, 0.38, skin);
  // Helmet dome
  body.addBox('white', 0, 2.13, 0.18, 0.48, 0.34, 0.5, helmet);
  body.addBox('white', 0, 2.31, 0.19, 0.36, 0.1, 0.38, '#e3caa0');
  // Helmet side ear pads covering back/sides nicely from third-person view
  body.addBox('white', -0.22, 1.98, 0.24, 0.1, 0.24, 0.28, helmet);
  body.addBox('white', 0.22, 1.98, 0.24, 0.1, 0.24, 0.28, helmet);
  body.addBox('white', 0, 1.98, 0.38, 0.44, 0.26, 0.12, '#bfa072');
  // Dark retro visor/trim band wrapping helmet
  body.addBox('white', 0, 2.09, -0.08, 0.42, 0.08, 0.06, '#362e29');

  // --- FRONT STEERING FORK (rotates with steerAngle around pivot (0, 0, -0.58)) ---
  fork.addBox('white', 0, 1.02, -0.02, 0.16, 0.88, 0.16, chrome); // steering column
  // Front fender over front wheel
  fork.addBox('white', 0, 0.68, -0.18, 0.36, 0.18, 0.62, cream);
  fork.addBox('white', 0, 0.54, -0.44, 0.32, 0.26, 0.18, creamShade);
  // Handlebar head & warm glowing round headlight
  fork.addBox('white', 0, 1.48, -0.02, 0.42, 0.24, 0.28, cream);
  forkEm.addBox('white', 0, 1.48, -0.17, 0.26, 0.2, 0.06, '#ffea9a');
  // Left & right handlebar grips
  fork.addBox('white', -0.38, 1.47, 0.06, 0.44, 0.09, 0.09, '#33312f');
  fork.addBox('white', 0.38, 1.47, 0.06, 0.44, 0.09, 0.09, '#33312f');
  // Chrome wing mirrors
  fork.addBox('white', -0.34, 1.66, 0.02, 0.05, 0.32, 0.05, chrome);
  fork.addBox('white', 0.34, 1.66, 0.02, 0.05, 0.32, 0.05, chrome);
  fork.addBox('white', -0.4, 1.82, 0.02, 0.18, 0.14, 0.06, '#e0e6eb');
  fork.addBox('white', 0.4, 1.82, 0.02, 0.18, 0.14, 0.06, '#e0e6eb');

  // --- WHEEL (shared mesh centered at origin, spun around X) ---
  wheel.addWheel(0, 0, 0, 0.32, 0.22, '#2d2f36', '#e0c69c');

  // --- SOFT GROUNDED SHADOW PAD ---
  shadow.addTopPlane('white', 0, 0.035, 0.14, 1.25, 2.35, '#2b241f', 1, 1);

  return {
    body: body.build(gl),
    emissive: em.build(gl),
    frontFork: fork.build(gl),
    frontForkEmissive: forkEm.build(gl),
    wheel: wheel.build(gl),
    shadow: shadow.build(gl),
  };
}

function buildPuffMesh(gl: WebGLRenderingContext): GpuMesh[] {
  const mb = new MeshBuilder();
  mb.addBox('white', 0, 0, 0, 1, 1, 1, '#f4ead8');
  return mb.build(gl);
}

export class RetroCityRenderer {
  private canvas: HTMLCanvasElement;
  private gl: WebGLRenderingContext;
  private program: WebGLProgram;
  private map: CityMap;
  private atlas: TextureAtlas;
  private cityStatic: GpuMesh[];
  private cityEmissive: GpuMesh[];
  private scooterMeshes: ReturnType<typeof buildScooterMeshes>;
  private puffMesh: GpuMesh[];

  private aPos: number;
  private aNormal: number;
  private aUv: number;
  private aColor: number;
  private uViewProj: WebGLUniformLocation;
  private uModel: WebGLUniformLocation;
  private uCamPos: WebGLUniformLocation;
  private uFogColor: WebGLUniformLocation;
  private uEmissive: WebGLUniformLocation;
  private uTex: WebGLUniformLocation;

  private camYaw = 0;
  private camPosX = 0;
  private camPosY = 10.5;
  private camPosZ = 29;
  private camInit = false;
  private visualGroundY = 0;

  private puffs: PuffParticle[] = [];
  private puffCooldown = 0;

  constructor(canvas: HTMLCanvasElement, map: CityMap) {
    this.canvas = canvas;
    this.map = map;
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false });
    if (!gl) {
      throw new Error('WebGL is required to render the 3D city map.');
    }
    this.gl = gl;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    const prog = gl.createProgram()!;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(prog) || 'Program link failed');
    }
    this.program = prog;
    gl.useProgram(prog);

    this.aPos = gl.getAttribLocation(prog, 'aPos');
    this.aNormal = gl.getAttribLocation(prog, 'aNormal');
    this.aUv = gl.getAttribLocation(prog, 'aUv');
    this.aColor = gl.getAttribLocation(prog, 'aColor');

    this.uViewProj = gl.getUniformLocation(prog, 'uViewProj')!;
    this.uModel = gl.getUniformLocation(prog, 'uModel')!;
    this.uCamPos = gl.getUniformLocation(prog, 'uCamPos')!;
    this.uFogColor = gl.getUniformLocation(prog, 'uFogColor')!;
    this.uEmissive = gl.getUniformLocation(prog, 'uEmissive')!;
    this.uTex = gl.getUniformLocation(prog, 'uTex')!;

    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);

    this.atlas = createTextureAtlas(gl);
    const builtCity = buildCityMeshes(gl, map);
    this.cityStatic = builtCity.staticMeshes;
    this.cityEmissive = builtCity.emissiveMeshes;
    this.scooterMeshes = buildScooterMeshes(gl);
    this.puffMesh = buildPuffMesh(gl);

    gl.uniform1i(this.uTex, 0);
    gl.uniform3f(this.uFogColor, 0.94, 0.85, 0.69); // Warm sunlit retro sky haze
    this.resize();
  }

  resize(): void {
    // Low internal resolution gives the exact crisp retro pixelated 3D aesthetic!
    const rect = this.canvas.getBoundingClientRect();
    const cssW = Math.max(320, rect.width || window.innerWidth);
    const cssH = Math.max(180, rect.height || window.innerHeight);
    const targetH = 300;
    const aspect = cssW / cssH;
    const targetW = Math.max(320, Math.round(targetH * aspect));

    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
  }

  resetCamera(scooter: ScooterState): void {
    this.camYaw = scooter.heading;
    this.camInit = false;
    this.visualGroundY = 0;
    this.puffs = [];
  }

  private drawMeshes(meshes: GpuMesh[], model: Mat4, emissive: number): void {
    const gl = this.gl;
    gl.uniformMatrix4fv(this.uModel, false, model);
    gl.uniform1f(this.uEmissive, emissive);

    const stride = FLOATS_PER_VERT * 4;
    for (const m of meshes) {
      gl.bindTexture(gl.TEXTURE_2D, this.atlas[m.tex]);
      gl.bindBuffer(gl.ARRAY_BUFFER, m.buffer);
      gl.enableVertexAttribArray(this.aPos);
      gl.vertexAttribPointer(this.aPos, 3, gl.FLOAT, false, stride, 0);
      gl.enableVertexAttribArray(this.aNormal);
      gl.vertexAttribPointer(this.aNormal, 3, gl.FLOAT, false, stride, 12);
      gl.enableVertexAttribArray(this.aUv);
      gl.vertexAttribPointer(this.aUv, 2, gl.FLOAT, false, stride, 24);
      gl.enableVertexAttribArray(this.aColor);
      gl.vertexAttribPointer(this.aColor, 3, gl.FLOAT, false, stride, 32);
      gl.drawArrays(gl.TRIANGLES, 0, m.vertexCount);
    }
  }

  private updatePuffs(scooter: ScooterState, dt: number): void {
    this.puffCooldown -= dt;
    const moving = Math.abs(scooter.speed) > 1.2;
    if (moving && this.puffCooldown <= 0) {
      this.puffCooldown = Math.max(0.08, 0.22 - Math.abs(scooter.speed) * 0.008);
      const backX = Math.sin(scooter.heading);
      const backZ = Math.cos(scooter.heading);
      const rightX = Math.cos(scooter.heading);
      const rightZ = -Math.sin(scooter.heading);
      this.puffs.push({
        x: scooter.x + backX * 1.18 + rightX * 0.28 + (Math.random() - 0.5) * 0.14,
        y: this.visualGroundY + 0.28 + Math.random() * 0.08,
        z: scooter.z + backZ * 1.18 + rightZ * 0.28 + (Math.random() - 0.5) * 0.14,
        vy: 0.55 + Math.random() * 0.35,
        life: 0.45,
        maxLife: 0.45,
        size: 0.18 + Math.random() * 0.1,
      });
    }

    for (let i = this.puffs.length - 1; i >= 0; i--) {
      const p = this.puffs[i];
      p.life -= dt;
      p.y += p.vy * dt;
      if (p.life <= 0) this.puffs.splice(i, 1);
    }
  }

  render(scooter: ScooterState, dt: number): void {
    const gl = this.gl;
    this.updatePuffs(scooter, dt);

    // Smooth shortest-angle follow for high third-person chase camera
    let diff = scooter.heading - this.camYaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;

    const camFollow = 1 - Math.exp(-5.5 * dt);
    if (!this.camInit) {
      this.camYaw = scooter.heading;
    } else {
      this.camYaw += diff * camFollow;
    }

    const backX = Math.sin(this.camYaw);
    const backZ = Math.cos(this.camYaw);
    // High third-person chase framing (elevated behind the rider, looking down the street ahead)
    const camDist = 10.6;
    const camHeight = 9.4;
    const lookAhead = 2.6;

    const desiredX = scooter.x + backX * camDist;
    const desiredY = camHeight;
    const desiredZ = scooter.z + backZ * camDist;

    if (!this.camInit) {
      this.camPosX = desiredX;
      this.camPosY = desiredY;
      this.camPosZ = desiredZ;
      this.camInit = true;
    } else {
      const posLerp = 1 - Math.exp(-9.0 * dt);
      this.camPosX += (desiredX - this.camPosX) * posLerp;
      this.camPosY += (desiredY - this.camPosY) * posLerp;
      this.camPosZ += (desiredZ - this.camPosZ) * posLerp;
    }

    const lookX = scooter.x - Math.sin(scooter.heading) * lookAhead;
    const lookZ = scooter.z - Math.cos(scooter.heading) * lookAhead;

    const aspect = this.canvas.width / this.canvas.height;
    const proj = mat4Perspective((48 * Math.PI) / 180, aspect, 0.5, 160);
    const view = mat4LookAt(this.camPosX, this.camPosY, this.camPosZ, lookX, 1.3, lookZ);
    const viewProj = mat4Multiply(proj, view);

    // Warm sunlit retro sky background matching reference warmth
    gl.clearColor(0.94, 0.85, 0.69, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    gl.useProgram(this.program);
    gl.uniformMatrix4fv(this.uViewProj, false, viewProj);
    gl.uniform3f(this.uCamPos, this.camPosX, this.camPosY, this.camPosZ);

    // 1. Static cozy 3D neighborhood
    const ident = mat4Identity();
    this.drawMeshes(this.cityStatic, ident, 0.0);
    this.drawMeshes(this.cityEmissive, ident, 0.82);

    // Keep scooter elevated cleanly when riding onto raised sandstone sidewalks
    let targetGroundY = 0;
    for (const sw of this.map.sidewalks) {
      if (
        Math.abs(scooter.x - sw.x) <= sw.width / 2 &&
        Math.abs(scooter.z - sw.z) <= sw.depth / 2
      ) {
        targetGroundY = 0.22;
        break;
      }
    }
    this.visualGroundY += (targetGroundY - this.visualGroundY) * (1 - Math.exp(-16 * dt));

    // 2. Scooter grounded shadow
    const baseTrans = mat4Multiply(
      mat4Translate(scooter.x, this.visualGroundY, scooter.z),
      mat4RotateY(scooter.heading)
    );
    this.drawMeshes(this.scooterMeshes.shadow, baseTrans, 0.0);

    // 3. Scooter body + rider (with idle hum bob, speed bump hop, turn lean, accel pitch)
    const speedBumpHop = scooter.bumpTimer > 0 ? Math.sin((scooter.bumpTimer / 0.24) * Math.PI) * 0.2 : 0;
    const idleBob = Math.sin(scooter.time * 9.5) * (Math.abs(scooter.speed) > 0.4 ? 0.015 : 0.025);

    let scooterMat = mat4Multiply(
      mat4Translate(scooter.x, this.visualGroundY + speedBumpHop + idleBob, scooter.z),
      mat4RotateY(scooter.heading)
    );
    scooterMat = mat4Multiply(scooterMat, mat4RotateZ(scooter.leanAngle));
    scooterMat = mat4Multiply(scooterMat, mat4RotateX(scooter.pitchAngle));

    this.drawMeshes(this.scooterMeshes.body, scooterMat, 0.0);
    this.drawMeshes(this.scooterMeshes.emissive, scooterMat, 0.9);

    // Rear wheel spins around X
    const rearWheelMat = mat4Multiply(
      mat4Multiply(scooterMat, mat4Translate(0, 0.32, 0.82)),
      mat4RotateX(scooter.wheelSpin)
    );
    this.drawMeshes(this.scooterMeshes.wheel, rearWheelMat, 0.0);

    // Front steering fork + handlebars + headlight + spinning front wheel
    const forkMat = mat4Multiply(
      mat4Multiply(scooterMat, mat4Translate(0, 0, -0.58)),
      mat4RotateY(scooter.steerAngle)
    );
    this.drawMeshes(this.scooterMeshes.frontFork, forkMat, 0.0);
    this.drawMeshes(this.scooterMeshes.frontForkEmissive, forkMat, 0.92);

    const frontWheelMat = mat4Multiply(
      mat4Multiply(forkMat, mat4Translate(0, 0.32, -0.14)),
      mat4RotateX(scooter.wheelSpin)
    );
    this.drawMeshes(this.scooterMeshes.wheel, frontWheelMat, 0.0);

    // 4. Tiny retro square exhaust puffs when moving
    for (const p of this.puffs) {
      const t = p.life / p.maxLife;
      const s = p.size * t;
      const pm = mat4Identity();
      pm[0] = s;
      pm[5] = s;
      pm[10] = s;
      pm[12] = p.x;
      pm[13] = p.y;
      pm[14] = p.z;
      this.drawMeshes(this.puffMesh, pm, 0.35);
    }
  }
}
