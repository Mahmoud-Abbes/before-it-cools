import * as THREE from 'three';
import { box, cylinder, merge, paint, rod, shape } from '../shapes';
import type { Shop } from './shops';

/**
 * THE SHOP SIGNS
 * Neon signs and hanging boards. Each one is drawn on a small 2D canvas,
 * and this canvas becomes the image (texture) of a 3D object.
 */

// Line drawings in a square of 100 x 100, in SVG path language (M = move, L = line, Q = curve, A = arc).
const circle = (x: number, y: number, r: number) => `M${x - r} ${y} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0`;
const ICONS: Record<string, string> = {
  pizza: `M10 28 Q50 4 90 28 L50 94 Z M17 40 Q50 20 83 40 ${circle(40, 46, 6)} ${circle(61, 48, 6)} ${circle(50, 67, 5)}`,
  burger: 'M14 42 Q16 14 50 14 Q84 14 86 42 Z M10 54 Q20 64 30 54 T50 54 T70 54 T90 54 M14 67 H86 Q86 86 72 86 H28 Q14 86 14 67 Z M36 28 h4 M52 24 h4 M64 32 h4',
  coffee: 'M16 42 H70 V62 Q70 84 50 84 H36 Q16 84 16 62 Z M70 48 H78 Q90 48 90 58 Q90 68 69 69 M10 93 H78 M34 32 Q27 25 34 18 T34 5 M53 32 Q46 25 53 18 T53 5',
  sushi: 'M14 62 H86 V72 Q86 82 76 82 H24 Q14 82 14 72 Z M8 60 Q14 30 52 30 Q84 30 92 60 Z M36 33 L28 58 M54 31 L48 58 M71 35 L68 58 M20 18 L88 6 M20 24 L90 18',
  ramen: 'M8 52 H92 Q88 84 64 88 H36 Q12 84 8 52 Z M34 42 L74 6 M46 42 L86 14 M14 42 Q22 32 30 42 M52 42 Q62 30 72 42 T88 42 M34 70 H66',
  taco: 'M8 78 A42 42 0 0 1 92 78 Z M16 48 Q12 34 26 32 Q30 18 44 24 Q56 12 66 26 Q82 24 82 40 Q90 44 86 52 M36 62 h5 M52 56 h5 M62 68 h5',
  gelato: 'M28 50 L50 96 L72 50 Z M26 50 A24 24 0 1 1 74 50 M36 66 L62 52 M64 66 L38 52 M50 14 Q54 4 64 6',
  donut: `${circle(50, 50, 40)} ${circle(50, 50, 13)} M27 36 l6 -5 M54 22 l7 2 M72 42 l2 7 M66 70 l-5 5 M36 72 l-6 -4 M23 54 l1 7`,
  bread: 'M12 44 Q12 22 50 22 Q88 22 88 44 Q88 54 80 56 V82 H20 V56 Q12 54 12 44 Z M34 34 L42 48 M50 32 L58 46 M66 34 L72 46',
  chicken: `M56 10 Q90 10 90 40 Q88 66 58 66 L42 68 L34 58 Q28 46 34 32 Q40 12 56 10 Z M36 62 L22 76 M42 68 L28 82 ${circle(17, 78, 7)} ${circle(25, 87, 7)} M58 22 Q74 22 78 36`,
  flower: `${circle(50, 32, 9)} M43 26 Q30 6 50 8 Q70 6 57 26 M58 27 Q80 20 76 36 Q74 52 57 38 M43 38 Q26 52 24 36 Q20 20 42 27 M44 40 Q38 58 50 56 Q62 58 56 40 M50 56 V94 M50 82 Q32 82 28 66 Q46 66 50 82 M50 88 Q68 86 72 72 Q56 72 50 88`,
  apple: 'M50 34 Q30 20 18 38 Q10 62 34 88 Q42 94 50 88 Q58 94 66 88 Q90 62 82 38 Q70 20 50 34 Z M50 34 Q50 20 58 8 M58 18 Q72 4 84 12 Q76 26 58 18',
};

const NEON_FONT = '"Arial Rounded MT Bold", "Trebuchet MS", sans-serif';
const SCRIPT_FONT = '"Segoe Script", "Snell Roundhand", cursive';

type Pen = CanvasRenderingContext2D;

function createCanvas(width: number, height: number): Pen {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const pen = canvas.getContext('2d')!;
  pen.lineCap = pen.lineJoin = 'round';
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  return pen;
}

function toTexture(pen: Pen): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(pen.canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8; // stays sharp when we look at it from the side
  return texture;
}

/** Writes a text as big as possible in a given width and height. */
function drawText(pen: Pen, text: string, x: number, y: number, width: number, height: number, font: string, outline: boolean) {
  pen.font = `700 100px ${font}`;
  const size = Math.min(height, (width / pen.measureText(text).width) * 100);
  pen.font = `700 ${size}px ${font}`;
  if (outline) pen.strokeText(text, x, y);
  else pen.fillText(text, x, y);
}

function drawIcon(pen: Pen, icon: string, x: number, y: number, size: number): void {
  const path = new Path2D();
  path.addPath(new Path2D(ICONS[icon]), new DOMMatrix().translate(x - size / 2, y - size / 2).scale(size / 100));
  pen.stroke(path);
}

/** Draws the same lines 3 times, like a real glass tube: a soft light, the color, then a white heart. */
function drawNeon(pen: Pen, color: string, thickness: number, draw: () => void): void {
  pen.strokeStyle = color;
  pen.shadowColor = color;
  pen.shadowBlur = thickness * 5;
  pen.lineWidth = thickness;
  draw();
  draw();
  pen.shadowBlur = 0;
  pen.strokeStyle = '#ffffff';
  pen.globalAlpha = 0.8;
  pen.lineWidth = thickness * 0.35;
  draw();
  pen.globalAlpha = 1;
}

/** Neon light is not changed by the sun or the shadows: that makes it look bright. */
function neonMaterial(pen: Pen): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({ map: toTexture(pen), toneMapped: false });
}

export interface NeonSign {
  model: THREE.Object3D;
  /** life.ts changes its brightness to make the neon flicker. */
  material: THREE.MeshBasicMaterial;
}

/** The big sign on the front of the shop: icon + name. */
export function createNeonSign(shop: Shop, width: number): NeonSign {
  const height = width * 0.28;
  const pen = createCanvas(1024, 288);
  pen.fillStyle = '#17131f';
  pen.fillRect(0, 0, 1024, 288);

  const [iconColor, nameColor] = shop.look.neon;
  drawNeon(pen, iconColor, 10, () => drawIcon(pen, shop.look.icon, 150, 144, 190));
  drawNeon(pen, nameColor, 9, () => drawText(pen, shop.shortName, 630, 135, 640, 170, SCRIPT_FONT, true));
  drawNeon(pen, iconColor, 7, () => {
    pen.beginPath();
    pen.moveTo(330, 248);
    pen.lineTo(930, 248);
    pen.stroke();
  });

  const material = neonMaterial(pen);
  const model = new THREE.Group();
  const face = shape(new THREE.PlaneGeometry(width, height), material, [0, 0, 0.07]);
  face.castShadow = false;
  model.add(box('#2a2433', [width + 0.12, height + 0.12, 0.12], [0, 0, 0]), face);
  return { model, material };
}

/** The small "we're OPEN" sign behind the window. */
export function createOpenSign(color: string): NeonSign {
  const pen = createCanvas(512, 320);
  drawNeon(pen, color, 8, () => {
    drawText(pen, "we're", 150, 70, 200, 80, SCRIPT_FONT, true);
    drawText(pen, 'OPEN', 256, 180, 430, 170, NEON_FONT, true);
    pen.beginPath();
    pen.moveTo(270, 76);
    pen.lineTo(470, 76);
    pen.moveTo(50, 285);
    pen.lineTo(462, 285);
    pen.stroke();
  });
  const material = neonMaterial(pen);
  material.transparent = true;
  const model = shape(new THREE.PlaneGeometry(1.6, 1), material);
  model.castShadow = false;
  return { model, material };
}

export interface HangingSign {
  model: THREE.Object3D;
  /** The part that swings in the wind. A "blade" sign is fixed, so it has none. */
  board?: THREE.Object3D;
  material?: THREE.MeshBasicMaterial;
}

/** A sign fixed on the wall at (0, 0, 0). It sticks out above the sidewalk, towards +z. */
export function createHangingSign(shop: Shop): HangingSign {
  return shop.look.sign.shape === 'blade' ? createBladeSign(shop) : createBoardSign(shop);
}

function createBoardSign(shop: Shop): HangingSign {
  const { shape: form, background, ink, text } = shop.look.sign;
  const SIZE = 2;
  const isRound = form === 'round';

  const pen = createCanvas(512, 512);
  pen.fillStyle = background;
  pen.fillRect(0, 0, 512, 512);
  pen.fillStyle = pen.strokeStyle = ink;
  pen.lineWidth = 8;
  pen.beginPath();
  if (isRound) pen.arc(256, 256, 232, 0, Math.PI * 2);
  else pen.roundRect(26, 26, 460, 460, 18);
  pen.stroke();
  pen.lineWidth = 11;
  drawIcon(pen, shop.look.icon, 256, isRound ? 190 : 185, 210);
  drawText(pen, text, 256, 348, isRound ? 360 : 400, 78, NEON_FONT, false);
  drawText(pen, shop.shortName, 256, 418, isRound ? 230 : 330, 44, SCRIPT_FONT, false);

  const face = new THREE.MeshStandardMaterial({ map: toTexture(pen), roughness: 0.6 });
  const iron = paint('#24242a', 0.5);
  const half = SIZE / 2;

  // The board is drawn facing +z, then turned to face people who come along the street.
  const board = new THREE.Group();
  const plate = isRound
    ? cylinder(iron, half + 0.05, half + 0.05, 0.12, [0, -half - 0.4, 0], 40)
    : box(iron, [SIZE + 0.1, SIZE + 0.1, 0.12], [0, -half - 0.4, 0]);
  if (isRound) plate.rotation.x = Math.PI / 2;
  const chainX = isRound ? 0.5 : 0.75;
  const chainEnd = isRound ? -0.55 : -0.4;
  board.add(plate, rod(iron, [-chainX, 0, 0], [-chainX, chainEnd, 0], 0.025), rod(iron, [chainX, 0, 0], [chainX, chainEnd, 0], 0.025));
  for (const side of [1, -1]) {
    const geometry = isRound ? new THREE.CircleGeometry(half, 40) : new THREE.PlaneGeometry(SIZE, SIZE);
    const picture = shape(geometry, face, [0, -half - 0.4, side * 0.065]);
    if (side === -1) picture.rotation.y = Math.PI;
    board.add(picture);
  }
  const swing = new THREE.Group();
  swing.add(merge(board));
  swing.rotation.order = 'YXZ';
  swing.rotation.y = Math.PI / 2;
  swing.position.z = half + 0.3;

  // The iron arm, with a support above and a ball at the end.
  const arm = new THREE.Group();
  arm.add(
    box(iron, [0.16, 0.9, 0.06], [0, 0.2, 0.03]),
    rod(iron, [0, 0, 0], [0, 0, SIZE + 0.5], 0.05),
    rod(iron, [0, 0.55, 0], [0, 0.03, 1.3], 0.03),
    shape(new THREE.SphereGeometry(0.09, 12, 8), iron, [0, 0, SIZE + 0.55])
  );

  const model = new THREE.Group();
  model.add(merge(arm), swing);
  return { model, board: swing };
}

/** A tall neon sign with the letters one below the other. */
function createBladeSign(shop: Shop): HangingSign {
  const { background, ink, text } = shop.look.sign;
  const letters = [...text];
  const step = 130;
  const canvasHeight = letters.length * step + 60;

  const pen = createCanvas(192, canvasHeight);
  pen.fillStyle = background;
  pen.fillRect(0, 0, 192, canvasHeight);
  drawNeon(pen, shop.look.neon[0], 5, () => {
    pen.beginPath();
    pen.roundRect(16, 16, 160, canvasHeight - 32, 24);
    pen.stroke();
  });
  drawNeon(pen, ink, 7, () => {
    letters.forEach((letter, i) => {
      // The long vowel "ー" is vertical when Japanese is written from top to bottom.
      pen.save();
      pen.translate(96, 36 + step * (i + 0.5));
      if (letter === 'ー') pen.rotate(Math.PI / 2);
      pen.font = `700 100px ${NEON_FONT}`;
      pen.strokeText(letter, 0, 0);
      pen.restore();
    });
  });

  const width = 1.1;
  const height = (width * canvasHeight) / 192;
  const material = neonMaterial(pen);
  const model = new THREE.Group();
  const frame = new THREE.Group();
  const iron = paint('#24242a', 0.5);
  frame.add(
    box(paint(background), [0.2, height + 0.1, width + 0.1], [0, 0, 0.95]),
    box(iron, [0.08, 0.08, 0.5], [0, height * 0.35, 0.2]),
    box(iron, [0.08, 0.08, 0.5], [0, -height * 0.35, 0.2])
  );
  model.add(merge(frame));
  for (const side of [1, -1]) {
    const picture = shape(new THREE.PlaneGeometry(width, height), material, [side * 0.11, 0, 0.95]);
    picture.rotation.y = (side * Math.PI) / 2;
    picture.castShadow = false;
    model.add(picture);
  }
  return { model, material };
}
