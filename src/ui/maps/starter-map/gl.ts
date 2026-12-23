import type { TextureAtlas } from './textures';

export type Mat4 = Float32Array;
export type TexKey = keyof TextureAtlas;

export const FLOATS_PER_VERT = 11; // x, y, z, nx, ny, nz, u, v, r, g, b

export interface GpuMesh {
  tex: TexKey;
  buffer: WebGLBuffer;
  vertexCount: number;
}

export function mat4Identity(): Mat4 {
  const m = new Float32Array(16);
  m[0] = 1;
  m[5] = 1;
  m[10] = 1;
  m[15] = 1;
  return m;
}

export function mat4Multiply(a: Mat4, b: Mat4): Mat4 {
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

export function mat4Perspective(fovRad: number, aspect: number, near: number, far: number): Mat4 {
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

export function mat4LookAt(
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

export function mat4Translate(x: number, y: number, z: number): Mat4 {
  const m = mat4Identity();
  m[12] = x;
  m[13] = y;
  m[14] = z;
  return m;
}

export function mat4RotateX(rad: number): Mat4 {
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  const m = mat4Identity();
  m[5] = c;
  m[6] = s;
  m[9] = -s;
  m[10] = c;
  return m;
}

export function mat4RotateY(rad: number): Mat4 {
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  const m = mat4Identity();
  m[0] = c;
  m[2] = -s;
  m[8] = s;
  m[10] = c;
  return m;
}

export function mat4RotateZ(rad: number): Mat4 {
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  const m = mat4Identity();
  m[0] = c;
  m[1] = s;
  m[4] = -s;
  m[5] = c;
  return m;
}

export function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function normalize3(x: number, y: number, z: number): [number, number, number] {
  const l = Math.hypot(x, y, z) || 1;
  return [x / l, y / l, z / l];
}

export function compileShader(gl: WebGLRenderingContext, type: number, src: string): WebGLShader {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(s) || 'Shader compile failed');
  }
  return s;
}

export class MeshBuilder {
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

  addTri(
    tex: TexKey,
    p0: [number, number, number],
    p1: [number, number, number],
    p2: [number, number, number],
    uv0: [number, number],
    uv1: [number, number],
    uv2: [number, number],
    n: [number, number, number],
    rgb: [number, number, number]
  ): void {
    this.pushVert(tex, p0[0], p0[1], p0[2], n[0], n[1], n[2], uv0[0], uv0[1], rgb);
    this.pushVert(tex, p1[0], p1[1], p1[2], n[0], n[1], n[2], uv1[0], uv1[1], rgb);
    this.pushVert(tex, p2[0], p2[1], p2[2], n[0], n[1], n[2], uv2[0], uv2[1], rgb);
  }

  addQuadUV(
    tex: TexKey,
    p0: [number, number, number],
    p1: [number, number, number],
    p2: [number, number, number],
    p3: [number, number, number],
    uv0: [number, number],
    uv1: [number, number],
    uv2: [number, number],
    uv3: [number, number],
    n: [number, number, number],
    rgb: [number, number, number]
  ): void {
    this.addTri(tex, p0, p1, p2, uv0, uv1, uv2, n, rgb);
    this.addTri(tex, p0, p2, p3, uv0, uv2, uv3, n, rgb);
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
    this.addQuadUV(tex, p0, p1, p2, p3, [0, 0], [uMax, 0], [uMax, vMax], [0, vMax], n, rgb);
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

    this.addQuad(tex, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], uX, vY, rgb);
    this.addQuad(tex, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], uX, vY, rgb);
    this.addQuad(tex, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], uZ, vY, rgb);
    this.addQuad(tex, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], uZ, vY, rgb);
    this.addQuad(tex, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], uX, uZ, rgb);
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

  /** Real sloped gable roof with overhanging eaves, triangular brick end walls, soffit & ridge cap */
  addGableRoof(
    roofTex: TexKey,
    gableTex: TexKey,
    cx: number,
    yBase: number,
    cz: number,
    wallW: number,
    wallD: number,
    roofH: number,
    overhang: number,
    axis: 'x' | 'z',
    ridgeHex: string,
    trimHex: string
  ): void {
    const white = hexToRgb('#ffffff');
    const trim = hexToRgb(trimHex);
    const yPeak = yBase + roofH;
    const uvTile = 0.42;

    const eaveW = wallW + overhang * 2;
    const eaveD = wallD + overhang * 2;
    const x0 = cx - eaveW / 2;
    const x1 = cx + eaveW / 2;
    const z0 = cz - eaveD / 2;
    const z1 = cz + eaveD / 2;
    const wx0 = cx - wallW / 2;
    const wx1 = cx + wallW / 2;
    const wz0 = cz - wallD / 2;
    const wz1 = cz + wallD / 2;

    // Underside soffit so looking up from street level is cleanly sealed
    this.addQuad('white', [x0, yBase, z0], [x1, yBase, z0], [x1, yBase, z1], [x0, yBase, z1], [0, -1, 0], 1, 1, trim);

    if (axis === 'x') {
      const slopeLen = Math.hypot(eaveD / 2, roofH);
      const nS = normalize3(0, eaveD / 2, roofH);
      const nN = normalize3(0, eaveD / 2, -roofH);
      const uLen = eaveW * uvTile;
      const vLen = slopeLen * uvTile;

      // South & North sloped tiled planes
      this.addQuad(roofTex, [x0, yBase, z1], [x1, yBase, z1], [x1, yPeak, cz], [x0, yPeak, cz], nS, uLen, vLen, white);
      this.addQuad(roofTex, [x1, yBase, z0], [x0, yBase, z0], [x0, yPeak, cz], [x1, yPeak, cz], nN, uLen, vLen, white);

      // Triangular masonry gable end walls
      this.addTri(gableTex, [wx1, yBase, wz1], [wx1, yBase, wz0], [wx1, yPeak, cz], [0, 0], [wallD * 0.28, 0], [wallD * 0.14, roofH * 0.28], [1, 0, 0], white);
      this.addTri(gableTex, [wx0, yBase, wz0], [wx0, yBase, wz1], [wx0, yPeak, cz], [0, 0], [wallD * 0.28, 0], [wallD * 0.14, roofH * 0.28], [-1, 0, 0], white);

      // Fascia lip along eaves + crisp ridge cap beam
      this.addBox('white', cx, yBase - 0.08, z1 - 0.05, eaveW + 0.04, 0.22, 0.12, trimHex);
      this.addBox('white', cx, yBase - 0.08, z0 + 0.05, eaveW + 0.04, 0.22, 0.12, trimHex);
      this.addBox('white', cx, yPeak + 0.06, cz, eaveW + 0.08, 0.24, 0.34, ridgeHex);
    } else {
      const slopeLen = Math.hypot(eaveW / 2, roofH);
      const nE = normalize3(roofH, eaveW / 2, 0);
      const nW = normalize3(-roofH, eaveW / 2, 0);
      const uLen = eaveD * uvTile;
      const vLen = slopeLen * uvTile;

      // East & West sloped tiled planes
      this.addQuad(roofTex, [x1, yBase, z1], [x1, yBase, z0], [cx, yPeak, z0], [cx, yPeak, z1], nE, uLen, vLen, white);
      this.addQuad(roofTex, [x0, yBase, z0], [x0, yBase, z1], [cx, yPeak, z1], [cx, yPeak, z0], nW, uLen, vLen, white);

      // Triangular masonry gable end walls
      this.addTri(gableTex, [wx0, yBase, wz1], [wx1, yBase, wz1], [cx, yPeak, wz1], [0, 0], [wallW * 0.28, 0], [wallW * 0.14, roofH * 0.28], [0, 0, 1], white);
      this.addTri(gableTex, [wx1, yBase, wz0], [wx0, yBase, wz0], [cx, yPeak, wz0], [0, 0], [wallW * 0.28, 0], [wallW * 0.14, roofH * 0.28], [0, 0, -1], white);

      // Fascia lip along eaves + crisp ridge cap beam
      this.addBox('white', x1 - 0.05, yBase - 0.08, cz, 0.12, 0.22, eaveD + 0.04, trimHex);
      this.addBox('white', x0 + 0.05, yBase - 0.08, cz, 0.12, 0.22, eaveD + 0.04, trimHex);
      this.addBox('white', cx, yPeak + 0.06, cz, 0.34, 0.24, eaveD + 0.08, ridgeHex);
    }
  }

  /** Real 4-sided sloped hipped roof with undistorted tile UVs, soffit & ridge cap */
  addHippedRoof(
    roofTex: TexKey,
    cx: number,
    yBase: number,
    cz: number,
    wallW: number,
    wallD: number,
    roofH: number,
    overhang: number,
    ridgeHex: string,
    trimHex: string
  ): void {
    const white = hexToRgb('#ffffff');
    const trim = hexToRgb(trimHex);
    const yPeak = yBase + roofH;
    const uvTile = 0.42;

    const eaveW = wallW + overhang * 2;
    const eaveD = wallD + overhang * 2;
    const x0 = cx - eaveW / 2;
    const x1 = cx + eaveW / 2;
    const z0 = cz - eaveD / 2;
    const z1 = cz + eaveD / 2;

    // Sealed soffit underside
    this.addQuad('white', [x0, yBase, z0], [x1, yBase, z0], [x1, yBase, z1], [x0, yBase, z1], [0, -1, 0], 1, 1, trim);
    // Fascia skirt
    this.addBox('white', cx, yBase - 0.08, z1 - 0.05, eaveW + 0.04, 0.22, 0.12, trimHex);
    this.addBox('white', cx, yBase - 0.08, z0 + 0.05, eaveW + 0.04, 0.22, 0.12, trimHex);
    this.addBox('white', x1 - 0.05, yBase - 0.08, cz, 0.12, 0.22, eaveD + 0.04, trimHex);
    this.addBox('white', x0 + 0.05, yBase - 0.08, cz, 0.12, 0.22, eaveD + 0.04, trimHex);

    if (eaveW >= eaveD) {
      const ridgeHalf = Math.max(0.08, (eaveW - eaveD) * 0.5);
      const rx0 = cx - ridgeHalf;
      const rx1 = cx + ridgeHalf;
      const slopeLenNS = Math.hypot(eaveD / 2, roofH);
      const slopeLenEW = Math.hypot((eaveW / 2 - ridgeHalf), roofH);
      const uInset = (rx0 - x0) * uvTile;
      const uFull = eaveW * uvTile;
      const vNS = slopeLenNS * uvTile;
      const vEW = slopeLenEW * uvTile;
      const uEW = eaveD * uvTile;

      this.addQuadUV(
        roofTex,
        [x0, yBase, z1],
        [x1, yBase, z1],
        [rx1, yPeak, cz],
        [rx0, yPeak, cz],
        [0, 0],
        [uFull, 0],
        [uFull - uInset, vNS],
        [uInset, vNS],
        normalize3(0, eaveD / 2, roofH),
        white
      );
      this.addQuadUV(
        roofTex,
        [x1, yBase, z0],
        [x0, yBase, z0],
        [rx0, yPeak, cz],
        [rx1, yPeak, cz],
        [0, 0],
        [uFull, 0],
        [uFull - uInset, vNS],
        [uInset, vNS],
        normalize3(0, eaveD / 2, -roofH),
        white
      );
      this.addTri(
        roofTex,
        [x1, yBase, z1],
        [x1, yBase, z0],
        [rx1, yPeak, cz],
        [0, 0],
        [uEW, 0],
        [uEW * 0.5, vEW],
        normalize3(roofH, eaveW / 2 - ridgeHalf, 0),
        white
      );
      this.addTri(
        roofTex,
        [x0, yBase, z0],
        [x0, yBase, z1],
        [rx0, yPeak, cz],
        [0, 0],
        [uEW, 0],
        [uEW * 0.5, vEW],
        normalize3(-roofH, eaveW / 2 - ridgeHalf, 0),
        white
      );

      this.addBox('white', cx, yPeak + 0.05, cz, ridgeHalf * 2 + 0.28, 0.24, 0.34, ridgeHex);
    } else {
      const ridgeHalf = Math.max(0.08, (eaveD - eaveW) * 0.5);
      const rz0 = cz - ridgeHalf;
      const rz1 = cz + ridgeHalf;
      const slopeLenEW = Math.hypot(eaveW / 2, roofH);
      const slopeLenNS = Math.hypot((eaveD / 2 - ridgeHalf), roofH);
      const uInset = (rz0 - z0) * uvTile;
      const uFull = eaveD * uvTile;
      const vEW = slopeLenEW * uvTile;
      const vNS = slopeLenNS * uvTile;
      const uNS = eaveW * uvTile;

      this.addQuadUV(
        roofTex,
        [x1, yBase, z1],
        [x1, yBase, z0],
        [cx, yPeak, rz0],
        [cx, yPeak, rz1],
        [0, 0],
        [uFull, 0],
        [uFull - uInset, vEW],
        [uInset, vEW],
        normalize3(roofH, eaveW / 2, 0),
        white
      );
      this.addQuadUV(
        roofTex,
        [x0, yBase, z0],
        [x0, yBase, z1],
        [cx, yPeak, rz1],
        [cx, yPeak, rz0],
        [0, 0],
        [uFull, 0],
        [uFull - uInset, vEW],
        [uInset, vEW],
        normalize3(-roofH, eaveW / 2, 0),
        white
      );
      this.addTri(
        roofTex,
        [x0, yBase, z1],
        [x1, yBase, z1],
        [cx, yPeak, rz1],
        [0, 0],
        [uNS, 0],
        [uNS * 0.5, vNS],
        normalize3(0, eaveD / 2 - ridgeHalf, roofH),
        white
      );
      this.addTri(
        roofTex,
        [x1, yBase, z0],
        [x0, yBase, z0],
        [cx, yPeak, rz0],
        [0, 0],
        [uNS, 0],
        [uNS * 0.5, vNS],
        normalize3(0, eaveD / 2 - ridgeHalf, -roofH),
        white
      );

      this.addBox('white', cx, yPeak + 0.05, cz, 0.34, 0.24, ridgeHalf * 2 + 0.28, ridgeHex);
    }
  }

  /** Wheel oriented in Y-Z plane (spins around X axis) */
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
