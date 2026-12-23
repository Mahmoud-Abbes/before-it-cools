import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';

/**
 * THE 3D STAGE
 * Three.js needs 3 things to show something:
 *   1. a scene     the world that contains every 3D object (this file)
 *   2. a camera    the eye that looks at the scene (camera.ts)
 *   3. a renderer  the painter that draws what the camera sees (this file)
 *
 * There is only one of each in the game, so other files simply import them.
 */
export const scene = new THREE.Scene();

export const canvas = document.querySelector<HTMLCanvasElement>('#game-canvas')!;

export const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
// Tone mapping makes bright colors look natural, like the exposure of a real camera.
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 0.75;

// --- Sun and sky ---------------------------------------------------------------

/** Direction of the sun, seen from the middle of the city (late afternoon). */
const SUN_DIRECTION = new THREE.Vector3(-0.6, 0.5, 0.6).normalize();

const sky = new Sky();
sky.scale.setScalar(4000);
sky.material.uniforms.sunPosition.value.copy(SUN_DIRECTION);
sky.material.uniforms.rayleigh.value = 1.2;
scene.add(sky);

// Fog hides the end of the world: far objects slowly take the color of the horizon.
scene.fog = new THREE.Fog('#dfe6ea', 120, 420);

// Soft light coming from everywhere (blue from the sky, green from the ground)...
scene.add(new THREE.HemisphereLight('#dcecff', '#b8b090', 3));

// ...and the strong light of the sun, which creates the shadows.
const sun = new THREE.DirectionalLight('#ffd9a0', 3.5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.normalBias = 0.1;
// Shadows are only computed in a square of 140 x 140 meters.
sun.shadow.camera.left = sun.shadow.camera.bottom = -70;
sun.shadow.camera.right = sun.shadow.camera.top = 70;
sun.shadow.camera.far = 300;
scene.add(sun, sun.target);

/** Moves the shadow square with the player, so there are always shadows around them. */
export function moveSunTo(position: THREE.Vector3): void {
  sun.target.position.copy(position);
  sun.position.copy(position).addScaledVector(SUN_DIRECTION, 150);
}
