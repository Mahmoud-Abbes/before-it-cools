import * as THREE from 'three';
import { player } from './player';
import { scene } from './scene';

/**
 * THE SMOKE
 * Small gray puffs behind the exhaust pipe. Each puff goes up, gets bigger and disappears.
 * There are always the same puffs: when a new one is needed, we use the oldest one again.
 */
const COUNT = 24;
const LIFE = 0.9; // seconds
const PUFFS_PER_SECOND = 5; // when the engine waits
const PUFFS_PER_SECOND_WITH_GAS = 18;
const OPACITY = 0.6;
/** The end of the exhaust pipe, seen from the scooter (see rider.ts). */
const PIPE_END = new THREE.Vector3(-0.27, 0.28, -0.95);

/** A soft gray disc: visible in the middle, invisible on the border. */
function createPuffPicture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const pen = canvas.getContext('2d')!;
  const gradient = pen.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'rgb(225 225 228 / 100%)');
  gradient.addColorStop(1, 'rgb(225 225 228 / 0%)');
  pen.fillStyle = gradient;
  pen.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

const picture = createPuffPicture();
const puffs = Array.from({ length: COUNT }, () => {
  const material = new THREE.SpriteMaterial({ map: picture, transparent: true, opacity: 0, depthWrite: false });
  const sprite = new THREE.Sprite(material);
  sprite.visible = false;
  sprite.raycast = () => {}; // smoke is not ground: meetingPoint.ts must not find it
  scene.add(sprite);
  return { sprite, velocity: new THREE.Vector3(), age: LIFE };
});

let next = 0;
let timeToNextPuff = 0;

function addPuff(): void {
  const { randFloatSpread } = THREE.MathUtils;
  const puff = puffs[next];
  next = (next + 1) % COUNT;

  player.model.updateMatrixWorld();
  player.model.localToWorld(puff.sprite.position.copy(PIPE_END));
  // Up, and slower than the scooter: so the smoke stays behind it, but not too far to be seen.
  const forward = player.speed * 0.8 - 0.8;
  puff.velocity.set(
    Math.sin(player.heading) * forward + randFloatSpread(0.4),
    0.6,
    Math.cos(player.heading) * forward + randFloatSpread(0.4)
  );
  puff.age = 0;
  puff.sprite.visible = true;
}

/** Called once per frame by main.ts. */
export function updateSmoke(dt: number): void {
  timeToNextPuff -= dt;
  if (timeToNextPuff <= 0) {
    addPuff();
    timeToNextPuff = 1 / (player.isAccelerating ? PUFFS_PER_SECOND_WITH_GAS : PUFFS_PER_SECOND);
  }

  for (const puff of puffs) {
    if (!puff.sprite.visible) continue;
    puff.age += dt;
    const progress = puff.age / LIFE; // from 0 to 1
    puff.sprite.position.addScaledVector(puff.velocity, dt);
    puff.sprite.scale.setScalar(0.2 + progress * 0.6);
    puff.sprite.material.opacity = OPACITY * (1 - progress);
    if (progress >= 1) puff.sprite.visible = false;
  }
}
