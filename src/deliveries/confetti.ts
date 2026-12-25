import * as THREE from 'three';
import { scene } from '../scene';

/**
 * THE CONFETTI
 * A small celebration when an order is delivered. The pieces jump up, then fall slowly.
 * All the pieces are one InstancedMesh: the same small rectangle, drawn many times in one go.
 */
const COLORS = ['#ff4d2e', '#ffb84d', '#ffd400', '#34c77b', '#2f9bff', '#9b30ff', '#ff6fa8'];
const COUNT = 140;
const DURATION = 2.5; // seconds
const GRAVITY = 9;
const AIR_BRAKE = 1.4; // the air slows down the light paper

interface Piece {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  rotation: THREE.Euler;
  /** Turns per second, in radians. */
  spin: number;
}

const pieces: Piece[] = Array.from({ length: COUNT }, () => ({
  position: new THREE.Vector3(),
  velocity: new THREE.Vector3(),
  rotation: new THREE.Euler(),
  spin: 0,
}));

const mesh = new THREE.InstancedMesh(
  new THREE.PlaneGeometry(0.13, 0.2),
  new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }),
  COUNT
);
mesh.frustumCulled = false; // the pieces move, so three.js does not know where they are
pieces.forEach((_, i) => mesh.setColorAt(i, new THREE.Color(COLORS[i % COLORS.length])));

let groundHeight = 0;
let secondsLeft = 0;

/** Throws the confetti from this place on the ground. */
export function throwConfetti({ x, y, z }: THREE.Vector3): void {
  const { randFloat, randFloatSpread } = THREE.MathUtils;
  for (const piece of pieces) {
    piece.position.set(x, y + 1.5, z);
    piece.velocity.set(randFloatSpread(9), randFloat(5, 11), randFloatSpread(9));
    piece.rotation.set(randFloat(0, 6), randFloat(0, 6), 0);
    piece.spin = randFloatSpread(20);
  }
  groundHeight = y + 0.05;
  secondsLeft = DURATION;
  scene.add(mesh);
}

const model = new THREE.Object3D(); // gives the position, rotation and size of one piece to the mesh

/** Called once per frame by main.ts. */
export function updateConfetti(dt: number): void {
  if (secondsLeft <= 0) return;
  secondsLeft -= dt;

  pieces.forEach(({ position, velocity, rotation, spin }, i) => {
    velocity.y -= GRAVITY * dt;
    velocity.multiplyScalar(Math.exp(-AIR_BRAKE * dt));
    position.addScaledVector(velocity, dt);
    position.y = Math.max(position.y, groundHeight);
    if (position.y > groundHeight) rotation.x += spin * dt; // on the ground, it does not turn

    model.position.copy(position);
    model.rotation.copy(rotation);
    model.scale.setScalar(Math.max(0, Math.min(secondsLeft / 0.5, 1))); // smaller during the last half second
    model.updateMatrix();
    mesh.setMatrixAt(i, model.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;

  if (secondsLeft <= 0) scene.remove(mesh);
}
