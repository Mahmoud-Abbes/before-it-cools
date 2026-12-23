export interface TextureAtlas {
  asphalt: WebGLTexture;
  sidewalk: WebGLTexture;
  terracottaWall: WebGLTexture;
  creamBrickWall: WebGLTexture;
  ochreBrickWall: WebGLTexture;
  sagePlasterWall: WebGLTexture;
  terracottaRoof: WebGLTexture;
  slateRoof: WebGLTexture;
  terraceRoof: WebGLTexture;
  awningTerracotta: WebGLTexture;
  awningGreen: WebGLTexture;
  awningAmber: WebGLTexture;
  woodDoor: WebGLTexture;
  windowPane: WebGLTexture;
  skylight: WebGLTexture;
  speedBump: WebGLTexture;
  boxSide: WebGLTexture;
  foliage: WebGLTexture;
  white: WebGLTexture;
  glassBlue: WebGLTexture;
  glassTeal: WebGLTexture;
  glassGold: WebGLTexture;
  marbleWall: WebGLTexture;
  barnRed: WebGLTexture;
  grass: WebGLTexture;
  water: WebGLTexture;
  dirtRoad: WebGLTexture;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

function hash2d(x: number, y: number, seed: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function uploadTexture(gl: WebGLRenderingContext, canvas: HTMLCanvasElement, repeat = true): WebGLTexture {
  const tex = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  const wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
  return tex;
}

/** Crisp 64x64 running-bond pixel brickwork with rich kiln variation & mortar bevels */
function makeBrickCanvas(
  palette: string[],
  accentDark: string,
  mortar: string,
  brickW: number,
  brickH: number,
  seed: number
): HTMLCanvasElement {
  const size = 64;
  const [c, ctx] = makeCanvas(size, size);
  ctx.fillStyle = mortar;
  ctx.fillRect(0, 0, size, size);

  for (let row = 0; row < size / brickH; row++) {
    const offset = row % 2 === 0 ? 0 : Math.floor(brickW / 2);
    for (let col = -1; col <= Math.ceil(size / brickW); col++) {
      const bx = col * brickW + offset;
      const by = row * brickH;
      const r = hash2d(col + 17, row + 3, seed);
      const isDark = r > 0.89;
      ctx.fillStyle = isDark ? accentDark : palette[Math.floor(r * palette.length) % palette.length];
      ctx.fillRect(bx + 1, by + 1, brickW - 1, brickH - 1);

      // Sunlit top bevel
      ctx.fillStyle = 'rgba(255,244,218,0.16)';
      ctx.fillRect(bx + 1, by + 1, brickW - 2, 1);
      // Warm left bevel pixel
      ctx.fillStyle = 'rgba(255,240,210,0.08)';
      ctx.fillRect(bx + 1, by + 2, 1, brickH - 3);
      // Deep bottom shadow edge
      ctx.fillStyle = 'rgba(46,20,10,0.22)';
      ctx.fillRect(bx + 1, by + brickH - 1, brickW - 1, 1);

      // Subtle micro texture speck inside brick
      if (hash2d(col + 31, row + 19, seed + 5) > 0.62) {
        const sx = bx + 2 + Math.floor(hash2d(col, row, seed + 9) * Math.max(1, brickW - 4));
        const sy = by + 2 + Math.floor(hash2d(row, col, seed + 13) * Math.max(1, brickH - 3));
        ctx.fillStyle = 'rgba(55,28,16,0.18)';
        ctx.fillRect(sx, sy, 2, 1);
      }
    }
  }
  return c;
}

function makeSagePlasterCanvas(): HTMLCanvasElement {
  const size = 64;
  const [c, ctx] = makeCanvas(size, size);
  const tones = ['#bcc3ac', '#b1b9a1', '#c6ccb6', '#a8b097', '#b5bca5'];
  for (let y = 0; y < size; y += 2) {
    for (let x = 0; x < size; x += 2) {
      const r = hash2d(x, y, 41);
      ctx.fillStyle = tones[Math.floor(r * tones.length)];
      ctx.fillRect(x, y, 2, 2);
    }
  }
  // Soft sunlit stucco patches
  for (let i = 0; i < 18; i++) {
    const px = Math.floor(hash2d(i, 1, 88) * 56);
    const py = Math.floor(hash2d(i, 2, 88) * 56);
    ctx.fillStyle = 'rgba(235,226,202,0.18)';
    ctx.fillRect(px, py, 6, 4);
  }
  // Subtle masonry frieze bands
  ctx.fillStyle = '#dfd0b4';
  ctx.fillRect(0, 0, size, 2);
  ctx.fillStyle = '#9aa188';
  ctx.fillRect(0, 2, size, 1);
  return c;
}

/** Authentic Mediterranean barrel-tile terracotta roof (64x64) */
function makeTerracottaTileRoofCanvas(): HTMLCanvasElement {
  const size = 64;
  const [c, ctx] = makeCanvas(size, size);
  ctx.fillStyle = '#5e2415';
  ctx.fillRect(0, 0, size, size);

  const colW = 8;
  const rowH = 16;
  for (let row = 0; row < size / rowH; row++) {
    const ry = row * rowH;
    for (let col = 0; col < size / colW; col++) {
      const rx = col * colW;
      const v = hash2d(col + 5, row + 7, 131);
      const bright = v > 0.72 ? '#d77249' : v > 0.35 ? '#c7613d' : '#b75232';
      const mid = v > 0.65 ? '#bd5634' : '#aa462a';
      const shadow = '#87331e';

      // Barrel tile vertical ribs (bright sunlit crest, mid curve, deep side trough)
      ctx.fillStyle = shadow;
      ctx.fillRect(rx + 1, ry, 1, rowH - 2);
      ctx.fillStyle = mid;
      ctx.fillRect(rx + 2, ry, 2, rowH - 2);
      ctx.fillStyle = bright;
      ctx.fillRect(rx + 3, ry + 1, 2, rowH - 3);
      ctx.fillStyle = mid;
      ctx.fillRect(rx + 5, ry, 1, rowH - 2);
      ctx.fillStyle = shadow;
      ctx.fillRect(rx + 6, ry, 1, rowH - 2);
      // Deep gutter seam
      ctx.fillStyle = '#521e12';
      ctx.fillRect(rx, ry, 1, rowH);
      ctx.fillRect(rx + 7, ry, 1, rowH);

      // Scalloped rounded overlap lip casting dark row shadow
      ctx.fillStyle = '#e0895c';
      ctx.fillRect(rx + 2, ry + rowH - 3, 4, 1);
      ctx.fillStyle = '#4c1b10';
      ctx.fillRect(rx + 1, ry + rowH - 2, 6, 2);
      ctx.fillRect(rx + 2, ry + rowH - 1, 4, 1);
    }
  }
  return c;
}

/** Staggered overlapping scalloped slate shingle roof (64x64) */
function makeSlateShingleRoofCanvas(): HTMLCanvasElement {
  const size = 64;
  const [c, ctx] = makeCanvas(size, size);
  ctx.fillStyle = '#2d333d';
  ctx.fillRect(0, 0, size, size);

  const shW = 8;
  const shH = 8;
  for (let row = 0; row < size / shH; row++) {
    const off = row % 2 === 0 ? 0 : shW / 2;
    for (let col = -1; col <= size / shW; col++) {
      const sx = col * shW + off;
      const sy = row * shH;
      const r = hash2d(col + 9, row + 11, 173);
      const base = r > 0.7 ? '#636d7d' : r > 0.35 ? '#555e6e' : '#48505f';

      ctx.fillStyle = base;
      ctx.fillRect(sx + 1, sy, shW - 1, shH - 1);
      // Top bevel highlight
      ctx.fillStyle = '#7c8798';
      ctx.fillRect(sx + 1, sy, shW - 2, 1);
      // Subtle lower overlap bevel + dark seam
      ctx.fillStyle = '#3c4350';
      ctx.fillRect(sx + 1, sy + shH - 2, shW - 1, 1);
      ctx.fillStyle = '#252a33';
      ctx.fillRect(sx, sy + shH - 1, shW, 1);
      ctx.fillRect(sx, sy, 1, shH);

      // Tiny cozy moss fleck on occasional shingles
      if (r > 0.91) {
        ctx.fillStyle = '#5c7a52';
        ctx.fillRect(sx + 2, sy + 4, 2, 2);
      }
    }
  }
  return c;
}

/** Warm tiled flat rooftop terrace (64x64) */
function makeTerraceRoofCanvas(): HTMLCanvasElement {
  const size = 64;
  const [c, ctx] = makeCanvas(size, size);
  ctx.fillStyle = '#92785b';
  ctx.fillRect(0, 0, size, size);

  const step = 16;
  const tiles = ['#c2a785', '#b99c7a', '#c9af8e', '#b19472'];
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      const r = hash2d(x, y, 211);
      ctx.fillStyle = tiles[Math.floor(r * tiles.length)];
      ctx.fillRect(x + 1, y + 1, step - 2, step - 2);
      ctx.fillStyle = 'rgba(255,244,220,0.18)';
      ctx.fillRect(x + 1, y + 1, step - 2, 1);
      ctx.fillStyle = 'rgba(92,66,42,0.16)';
      ctx.fillRect(x + 1, y + step - 2, step - 2, 1);

      // Fine warm pebble texture dots
      for (let i = 0; i < 6; i++) {
        const dx = 2 + Math.floor(hash2d(x + i, y, 307) * (step - 5));
        const dy = 2 + Math.floor(hash2d(x, y + i, 311) * (step - 5));
        ctx.fillStyle = i % 2 === 0 ? '#a68866' : '#d5be9e';
        ctx.fillRect(x + dx, y + dy, 1, 1);
      }
    }
  }
  return c;
}

function makeStripedAwningCanvas(stripeA: string, stripeB: string, shadeA: string): HTMLCanvasElement {
  const size = 32;
  const [c, ctx] = makeCanvas(size, size);
  for (let x = 0; x < size; x += 4) {
    const isA = (x / 4) % 2 === 0;
    ctx.fillStyle = isA ? stripeA : stripeB;
    ctx.fillRect(x, 0, 4, size);
    if (isA) {
      ctx.fillStyle = shadeA;
      ctx.fillRect(x + 3, 0, 1, size);
    }
  }
  // Subtle lower seam shadow
  ctx.fillStyle = 'rgba(40,22,12,0.22)';
  ctx.fillRect(0, 0, size, 3);
  return c;
}

function makeSidewalkCanvas(): HTMLCanvasElement {
  const size = 64;
  const [c, ctx] = makeCanvas(size, size);
  const tiles = ['#e7cca0', '#dfc192', '#ecd6b1', '#d9b988'];
  ctx.fillStyle = '#b99768';
  ctx.fillRect(0, 0, size, size);

  const step = 16;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      const r = hash2d(x, y, 17);
      ctx.fillStyle = tiles[Math.floor(r * tiles.length)];
      ctx.fillRect(x + 1, y + 1, step - 1, step - 1);
      ctx.fillStyle = 'rgba(255,248,225,0.25)';
      ctx.fillRect(x + 1, y + 1, step - 2, 1);
      ctx.fillRect(x + 1, y + 1, 1, step - 2);
      ctx.fillStyle = 'rgba(130,96,56,0.16)';
      ctx.fillRect(x + 2, y + step - 1, step - 2, 1);
      if (hash2d(x, y, 91) > 0.55) {
        ctx.fillStyle = '#c8a675';
        ctx.fillRect(x + 5, y + 7, 2, 1);
      }
    }
  }
  return c;
}

function makeAsphaltCanvas(): HTMLCanvasElement {
  const size = 64;
  const [c, ctx] = makeCanvas(size, size);
  const tones = ['#3d4048', '#444750', '#383b43', '#484b55', '#40434c'];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const r = hash2d(x, y, 7);
      ctx.fillStyle = tones[Math.floor(r * tones.length)];
      ctx.fillRect(x, y, 1, 1);
    }
  }
  return c;
}

function makeDoorCanvas(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 48);
  // Warm cream sandstone pilaster frame matching reference image
  ctx.fillStyle = '#eed8b6';
  ctx.fillRect(0, 0, 32, 48);
  ctx.fillStyle = '#caa97c';
  ctx.fillRect(2, 3, 28, 45);
  // Top lintel highlight
  ctx.fillStyle = '#f5e4c8';
  ctx.fillRect(0, 0, 32, 3);
  // Warm timber door
  ctx.fillStyle = '#7c4324';
  ctx.fillRect(4, 5, 24, 43);
  ctx.fillStyle = '#9a5a34';
  ctx.fillRect(6, 7, 20, 39);
  // Upper & lower recessed panels
  ctx.fillStyle = '#6c381c';
  ctx.fillRect(8, 9, 16, 15);
  ctx.fillRect(8, 28, 16, 15);
  ctx.fillStyle = '#ad683d';
  ctx.fillRect(10, 11, 12, 11);
  ctx.fillRect(10, 30, 12, 11);
  // Vertical wood grain streaks
  ctx.fillStyle = '#8e512d';
  ctx.fillRect(14, 11, 1, 11);
  ctx.fillRect(18, 30, 1, 11);
  // Brass ring knocker, mail slot & doorknob
  ctx.fillStyle = '#f0c869';
  ctx.fillRect(14, 16, 4, 4);
  ctx.fillStyle = '#9a5a34';
  ctx.fillRect(15, 17, 2, 2);
  ctx.fillStyle = '#ecc268';
  ctx.fillRect(12, 25, 8, 2);
  ctx.fillStyle = '#6b491c';
  ctx.fillRect(13, 25, 6, 1);
  ctx.fillStyle = '#f5d27a';
  ctx.fillRect(22, 26, 3, 3);
  return c;
}

function makeWindowCanvas(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 36);
  // Cream frame + deep stone sill
  ctx.fillStyle = '#f0dcba';
  ctx.fillRect(0, 0, 32, 36);
  ctx.fillStyle = '#c8aa7f';
  ctx.fillRect(2, 2, 28, 29);
  // Projecting windowsill
  ctx.fillStyle = '#f6e6cb';
  ctx.fillRect(0, 30, 32, 4);
  ctx.fillStyle = '#b49063';
  ctx.fillRect(0, 34, 32, 2);
  // Muted sage-teal glass matching reference image
  ctx.fillStyle = '#648583';
  ctx.fillRect(4, 4, 24, 25);
  ctx.fillStyle = '#7ba09b';
  ctx.fillRect(5, 5, 22, 23);
  // Cozy warm interior curtain glow in lower corner
  ctx.fillStyle = '#e7c178';
  ctx.fillRect(5, 19, 9, 9);
  ctx.fillStyle = '#f5d996';
  ctx.fillRect(6, 21, 5, 6);
  // Crisp glass reflection streak
  ctx.fillStyle = 'rgba(255,252,240,0.48)';
  ctx.fillRect(7, 6, 3, 10);
  ctx.fillRect(11, 6, 2, 7);
  ctx.fillRect(19, 6, 2, 8);
  // Cream wooden mullions
  ctx.fillStyle = '#eed8b5';
  ctx.fillRect(14, 4, 4, 25);
  ctx.fillRect(4, 15, 24, 3);
  return c;
}

function makeSkylightCanvas(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  ctx.fillStyle = '#3d454f';
  ctx.fillRect(0, 0, 32, 32);
  ctx.fillStyle = '#7aa4ab';
  ctx.fillRect(3, 3, 11, 11);
  ctx.fillRect(18, 3, 11, 11);
  ctx.fillRect(3, 18, 11, 11);
  ctx.fillRect(18, 18, 11, 11);
  ctx.fillStyle = '#a8ced1';
  ctx.fillRect(4, 4, 4, 4);
  ctx.fillRect(19, 4, 4, 4);
  ctx.fillRect(4, 19, 4, 4);
  ctx.fillRect(19, 19, 4, 4);
  return c;
}

function makeSpeedBumpCanvas(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 8);
  for (let x = 0; x < 32; x += 4) {
    ctx.fillStyle = (x / 4) % 2 === 0 ? '#f0c44d' : '#32343a';
    ctx.fillRect(x, 0, 4, 8);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(0, 3, 32, 2);
  return c;
}

function makeDeliveryBoxCanvas(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  ctx.fillStyle = '#d6b482';
  ctx.fillRect(0, 0, 32, 32);
  ctx.fillStyle = '#c4a06d';
  ctx.fillRect(0, 24, 32, 8);
  ctx.fillStyle = '#9c7b4f';
  ctx.fillRect(0, 10, 32, 2);
  ctx.fillStyle = '#3a3029';
  ctx.fillRect(6, 0, 4, 32);
  ctx.fillRect(22, 0, 4, 32);
  ctx.fillStyle = '#edd8b6';
  ctx.fillRect(12, 14, 8, 8);
  ctx.fillStyle = '#c45e38';
  ctx.fillRect(14, 16, 4, 4);
  return c;
}

function makeFoliageCanvas(): HTMLCanvasElement {
  const size = 32;
  const [c, ctx] = makeCanvas(size, size);
  const greens = ['#4c7a44', '#639651', '#3b6334', '#71a85b', '#558649'];
  for (let y = 0; y < size; y += 2) {
    for (let x = 0; x < size; x += 2) {
      const r = hash2d(x, y, 63);
      ctx.fillStyle = greens[Math.floor(r * greens.length)];
      ctx.fillRect(x, y, 2, 2);
    }
  }
  return c;
}

function makeWhiteCanvas(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(2, 2);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 2, 2);
  return c;
}

function makeGlassCurtainCanvas(base: string, sheen: string, mullion: string): HTMLCanvasElement {
  const size = 64;
  const [c, ctx] = makeCanvas(size, size);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  // Reflective diagonal sky sheen across glass panes
  ctx.fillStyle = sheen;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      if ((row + col) % 2 === 0) {
        ctx.fillRect(col * 16 + 2, row * 16 + 2, 12, 12);
      }
    }
  }

  // Dark metallic curtain-wall mullions
  ctx.fillStyle = mullion;
  for (let i = 0; i <= 4; i++) {
    const p = Math.min(size - 2, i * 16);
    ctx.fillRect(p, 0, 2, size);
    ctx.fillRect(0, p, size, 2);
  }
  return c;
}

function makeMarbleCanvas(): HTMLCanvasElement {
  const size = 64;
  const [c, ctx] = makeCanvas(size, size);
  ctx.fillStyle = '#f3eee5';
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#e5ded2';
  for (let y = 0; y < size; y += 16) {
    ctx.fillRect(0, y, size, 1);
  }
  for (let x = 0; x < size; x += 32) {
    ctx.fillRect(x, 0, 1, size);
  }
  return c;
}

function makeBarnRedCanvas(): HTMLCanvasElement {
  const size = 64;
  const [c, ctx] = makeCanvas(size, size);
  ctx.fillStyle = '#9e342b';
  ctx.fillRect(0, 0, size, size);
  for (let x = 0; x < size; x += 8) {
    ctx.fillStyle = x % 16 === 0 ? '#8c2b23' : '#ab3c32';
    ctx.fillRect(x, 0, 7, size);
    ctx.fillStyle = '#6b1e18';
    ctx.fillRect(x + 7, 0, 1, size);
  }
  return c;
}

function makeGrassCanvas(): HTMLCanvasElement {
  const size = 64;
  const [c, ctx] = makeCanvas(size, size);
  const shades = ['#6ba353', '#75ad5b', '#62984b', '#7fb564'];
  for (let y = 0; y < size; y += 4) {
    for (let x = 0; x < size; x += 4) {
      const r = hash2d(x, y, 91);
      ctx.fillStyle = shades[Math.floor(r * shades.length)];
      ctx.fillRect(x, y, 4, 4);
    }
  }
  return c;
}

function makeWaterCanvas(): HTMLCanvasElement {
  const size = 64;
  const [c, ctx] = makeCanvas(size, size);
  ctx.fillStyle = '#3c8fc4';
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#58a8db';
  for (let y = 4; y < size; y += 12) {
    for (let x = 2; x < size; x += 16) {
      ctx.fillRect(x + ((y / 12) % 2) * 6, y, 8, 2);
    }
  }
  return c;
}

function makeDirtRoadCanvas(): HTMLCanvasElement {
  const size = 64;
  const [c, ctx] = makeCanvas(size, size);
  const shades = ['#b89468', '#c29e72', '#ad885c', '#c8a67b'];
  for (let y = 0; y < size; y += 4) {
    for (let x = 0; x < size; x += 4) {
      const r = hash2d(x, y, 47);
      ctx.fillStyle = shades[Math.floor(r * shades.length)];
      ctx.fillRect(x, y, 4, 4);
    }
  }
  return c;
}

export function createTextureAtlas(gl: WebGLRenderingContext): TextureAtlas {
  return {
    asphalt: uploadTexture(gl, makeAsphaltCanvas(), true),
    sidewalk: uploadTexture(gl, makeSidewalkCanvas(), true),
    terracottaWall: uploadTexture(
      gl,
      makeBrickCanvas(['#b95c3e', '#c96d4b', '#ab5035', '#c26342'], '#93412b', '#d9b892', 16, 8, 11),
      true
    ),
    creamBrickWall: uploadTexture(
      gl,
      makeBrickCanvas(['#dbbe94', '#e6cca3', '#ceb083', '#e0c49a'], '#bfa076', '#b8986d', 16, 8, 23),
      true
    ),
    ochreBrickWall: uploadTexture(
      gl,
      makeBrickCanvas(['#c7884e', '#d2945a', '#b97b43', '#cc8d52'], '#a46936', '#e2c59c', 16, 8, 37),
      true
    ),
    sagePlasterWall: uploadTexture(gl, makeSagePlasterCanvas(), true),
    terracottaRoof: uploadTexture(gl, makeTerracottaTileRoofCanvas(), true),
    slateRoof: uploadTexture(gl, makeSlateShingleRoofCanvas(), true),
    terraceRoof: uploadTexture(gl, makeTerraceRoofCanvas(), true),
    awningTerracotta: uploadTexture(gl, makeStripedAwningCanvas('#c75639', '#f2e2c6', '#9e3f27'), true),
    awningGreen: uploadTexture(gl, makeStripedAwningCanvas('#477850', '#f0e2c9', '#355c3c'), true),
    awningAmber: uploadTexture(gl, makeStripedAwningCanvas('#d4863b', '#f5e7ce', '#b06927'), true),
    woodDoor: uploadTexture(gl, makeDoorCanvas(), false),
    windowPane: uploadTexture(gl, makeWindowCanvas(), false),
    skylight: uploadTexture(gl, makeSkylightCanvas(), false),
    speedBump: uploadTexture(gl, makeSpeedBumpCanvas(), true),
    boxSide: uploadTexture(gl, makeDeliveryBoxCanvas(), false),
    foliage: uploadTexture(gl, makeFoliageCanvas(), true),
    white: uploadTexture(gl, makeWhiteCanvas(), false),
    glassBlue: uploadTexture(gl, makeGlassCurtainCanvas('#4f86b8', '#7fb4e3', '#233b54'), true),
    glassTeal: uploadTexture(gl, makeGlassCurtainCanvas('#3f8f8c', '#74c2bf', '#1f4543'), true),
    glassGold: uploadTexture(gl, makeGlassCurtainCanvas('#b58d46', '#e3bd74', '#4d3a1c'), true),
    marbleWall: uploadTexture(gl, makeMarbleCanvas(), true),
    barnRed: uploadTexture(gl, makeBarnRedCanvas(), true),
    grass: uploadTexture(gl, makeGrassCanvas(), true),
    water: uploadTexture(gl, makeWaterCanvas(), true),
    dirtRoad: uploadTexture(gl, makeDirtRoadCanvas(), true),
  };
}
