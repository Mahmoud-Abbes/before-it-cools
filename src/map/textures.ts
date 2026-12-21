export interface TextureAtlas {
  asphalt: WebGLTexture;
  sidewalk: WebGLTexture;
  terracottaWall: WebGLTexture;
  creamBrickWall: WebGLTexture;
  ochreBrickWall: WebGLTexture;
  sagePlasterWall: WebGLTexture;
  terracottaRoof: WebGLTexture;
  slateRoof: WebGLTexture;
  warmFlatRoof: WebGLTexture;
  woodDoor: WebGLTexture;
  windowPane: WebGLTexture;
  speedBump: WebGLTexture;
  boxSide: WebGLTexture;
  foliage: WebGLTexture;
  white: WebGLTexture;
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
  // Crisp retro pixel-art look: nearest filtering, no blur
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  const wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
  return tex;
}

function makeBrickCanvas(
  basePalette: string[],
  mortar: string,
  seed: number
): HTMLCanvasElement {
  const size = 32;
  const [c, ctx] = makeCanvas(size, size);
  ctx.fillStyle = mortar;
  ctx.fillRect(0, 0, size, size);

  const brickH = 4;
  const brickW = 8;
  for (let row = 0; row < size / brickH; row++) {
    const offset = row % 2 === 0 ? 0 : brickW / 2;
    for (let col = -1; col <= size / brickW; col++) {
      const bx = col * brickW + offset;
      const by = row * brickH;
      const r = hash2d(col + 10, row, seed);
      const color = basePalette[Math.floor(r * basePalette.length) % basePalette.length];
      ctx.fillStyle = color;
      ctx.fillRect(bx + 1, by + 1, brickW - 1, brickH - 1);

      // Subtle warm top highlight pixel edge for crisp retro brick feel
      ctx.fillStyle = 'rgba(255,240,210,0.12)';
      ctx.fillRect(bx + 1, by + 1, brickW - 1, 1);
      // Subtle lower shadow
      ctx.fillStyle = 'rgba(52,22,12,0.16)';
      ctx.fillRect(bx + 1, by + brickH - 1, brickW - 1, 1);
    }
  }
  return c;
}

function makeSagePlasterCanvas(): HTMLCanvasElement {
  const size = 32;
  const [c, ctx] = makeCanvas(size, size);
  const colors = ['#b9c0a8', '#aeb69d', '#c3c9b2', '#a5ad94'];
  for (let y = 0; y < size; y += 2) {
    for (let x = 0; x < size; x += 2) {
      const r = hash2d(x, y, 41);
      ctx.fillStyle = colors[Math.floor(r * colors.length)];
      ctx.fillRect(x, y, 2, 2);
    }
  }
  // Faint horizontal plaster molding band
  ctx.fillStyle = '#dfd0b4';
  ctx.fillRect(0, 0, size, 2);
  ctx.fillStyle = '#9aa188';
  ctx.fillRect(0, 2, size, 1);
  return c;
}

function makeSidewalkCanvas(): HTMLCanvasElement {
  const size = 32;
  const [c, ctx] = makeCanvas(size, size);
  const tiles = ['#e7cca0', '#dfc192', '#ebd4ae', '#d9b988'];
  ctx.fillStyle = '#b99768';
  ctx.fillRect(0, 0, size, size);

  const step = 8;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      const r = hash2d(x, y, 17);
      ctx.fillStyle = tiles[Math.floor(r * tiles.length)];
      ctx.fillRect(x + 1, y + 1, step - 1, step - 1);
      // Warm corner glint
      ctx.fillStyle = 'rgba(255,248,225,0.22)';
      ctx.fillRect(x + 1, y + 1, step - 2, 1);
      // Tiny speck
      if (hash2d(x, y, 91) > 0.65) {
        ctx.fillStyle = '#c9a878';
        ctx.fillRect(x + 3, y + 4, 1, 1);
      }
    }
  }
  return c;
}

function makeAsphaltCanvas(): HTMLCanvasElement {
  const size = 32;
  const [c, ctx] = makeCanvas(size, size);
  const tones = ['#3e4149', '#454851', '#383b43', '#494c56'];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const r = hash2d(x, y, 7);
      ctx.fillStyle = tones[Math.floor(r * tones.length)];
      ctx.fillRect(x, y, 1, 1);
    }
  }
  return c;
}

function makeRoofTileCanvas(palette: string[], line: string, seed: number): HTMLCanvasElement {
  const size = 32;
  const [c, ctx] = makeCanvas(size, size);
  ctx.fillStyle = line;
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 4) {
    const off = (y / 4) % 2 === 0 ? 0 : 4;
    for (let x = -4; x < size; x += 8) {
      const r = hash2d(x, y, seed);
      ctx.fillStyle = palette[Math.floor(r * palette.length)];
      ctx.fillRect(x + off + 1, y, 7, 3);
      ctx.fillStyle = 'rgba(255,235,200,0.14)';
      ctx.fillRect(x + off + 1, y, 7, 1);
    }
  }
  return c;
}

function makeDoorCanvas(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(16, 24);
  // Sandstone cream trim frame
  ctx.fillStyle = '#e8cfab';
  ctx.fillRect(0, 0, 16, 24);
  ctx.fillStyle = '#c8aa80';
  ctx.fillRect(1, 1, 14, 23);
  // Warm brown wooden door (matches reference!)
  ctx.fillStyle = '#8b4e2b';
  ctx.fillRect(2, 2, 12, 22);
  ctx.fillStyle = '#a36138';
  ctx.fillRect(3, 3, 10, 20);
  // Two recessed wood panels
  ctx.fillStyle = '#733e20';
  ctx.fillRect(4, 4, 8, 7);
  ctx.fillRect(4, 13, 8, 8);
  ctx.fillStyle = '#b46f43';
  ctx.fillRect(5, 5, 6, 5);
  ctx.fillRect(5, 14, 6, 6);
  // Brass mail slot + doorknob
  ctx.fillStyle = '#ecc268';
  ctx.fillRect(6, 12, 4, 1);
  ctx.fillRect(11, 13, 2, 2);
  return c;
}

function makeWindowCanvas(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(16, 18);
  // Warm cream frame
  ctx.fillStyle = '#edd8b6';
  ctx.fillRect(0, 0, 16, 18);
  ctx.fillStyle = '#c9ab80';
  ctx.fillRect(1, 1, 14, 15);
  // Window sill at bottom
  ctx.fillStyle = '#f2e0c4';
  ctx.fillRect(0, 15, 16, 3);
  ctx.fillStyle = '#b8966b';
  ctx.fillRect(0, 17, 16, 1);
  // Muted sage-teal cozy glass + warm interior reflection
  ctx.fillStyle = '#6c8d8b';
  ctx.fillRect(2, 2, 12, 12);
  ctx.fillStyle = '#82a7a2';
  ctx.fillRect(3, 3, 10, 10);
  // Cozy warm glow corner & diagonal glint
  ctx.fillStyle = '#f0cc84';
  ctx.fillRect(3, 9, 4, 4);
  ctx.fillStyle = 'rgba(255,250,235,0.45)';
  ctx.fillRect(4, 3, 2, 5);
  ctx.fillRect(9, 3, 1, 4);
  // Cream mullions
  ctx.fillStyle = '#ebd5b0';
  ctx.fillRect(7, 2, 2, 12);
  ctx.fillRect(2, 7, 12, 2);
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
  const [c, ctx] = makeCanvas(16, 16);
  // Warm cardboard/insulated tan box matching the scooter rear box in reference
  ctx.fillStyle = '#d6b482';
  ctx.fillRect(0, 0, 16, 16);
  ctx.fillStyle = '#c4a06d';
  ctx.fillRect(0, 12, 16, 4);
  // Lid seam
  ctx.fillStyle = '#9c7b4f';
  ctx.fillRect(0, 5, 16, 1);
  // Dark brown straps
  ctx.fillStyle = '#3a3029';
  ctx.fillRect(3, 0, 2, 16);
  ctx.fillRect(11, 0, 2, 16);
  // Little warm label patch
  ctx.fillStyle = '#edd8b6';
  ctx.fillRect(6, 7, 4, 4);
  ctx.fillStyle = '#c45e38';
  ctx.fillRect(7, 8, 2, 2);
  return c;
}

function makeFoliageCanvas(): HTMLCanvasElement {
  const size = 16;
  const [c, ctx] = makeCanvas(size, size);
  const greens = ['#4e7d45', '#649752', '#3d6636', '#72a85c'];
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

export function createTextureAtlas(gl: WebGLRenderingContext): TextureAtlas {
  return {
    asphalt: uploadTexture(gl, makeAsphaltCanvas(), true),
    sidewalk: uploadTexture(gl, makeSidewalkCanvas(), true),
    terracottaWall: uploadTexture(
      gl,
      makeBrickCanvas(['#b95d3e', '#c96f4d', '#a85136', '#c26545'], '#d6b38b', 11),
      true
    ),
    creamBrickWall: uploadTexture(
      gl,
      makeBrickCanvas(['#d9bc92', '#e4ca9f', '#cca97b', '#dec196'], '#bfa076', 23),
      true
    ),
    ochreBrickWall: uploadTexture(
      gl,
      makeBrickCanvas(['#c7884e', '#d1955b', '#b97b43', '#cc8d52'], '#dfc297', 37),
      true
    ),
    sagePlasterWall: uploadTexture(gl, makeSagePlasterCanvas(), true),
    terracottaRoof: uploadTexture(
      gl,
      makeRoofTileCanvas(['#a64b33', '#b8573c', '#98412b'], '#6e2d1d', 51),
      true
    ),
    slateRoof: uploadTexture(
      gl,
      makeRoofTileCanvas(['#535c69', '#5e6877', '#49515e'], '#373d47', 67),
      true
    ),
    warmFlatRoof: uploadTexture(
      gl,
      makeRoofTileCanvas(['#b89e7d', '#c5ab8b', '#ad9270'], '#8f7556', 79),
      true
    ),
    woodDoor: uploadTexture(gl, makeDoorCanvas(), false),
    windowPane: uploadTexture(gl, makeWindowCanvas(), false),
    speedBump: uploadTexture(gl, makeSpeedBumpCanvas(), true),
    boxSide: uploadTexture(gl, makeDeliveryBoxCanvas(), false),
    foliage: uploadTexture(gl, makeFoliageCanvas(), true),
    white: uploadTexture(gl, makeWhiteCanvas(), false),
  };
}
