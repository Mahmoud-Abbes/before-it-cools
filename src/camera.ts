import CameraControls from 'camera-controls';
import * as THREE from 'three';
import { solids } from './map/city';
import { player } from './player';
import { canvas, renderer } from './scene';

/**
 * THE CAMERA
 * The "camera-controls" library does the hard work: turning around the player with the mouse,
 * zooming with the wheel, smooth moves, and not going through walls.
 */
CameraControls.install({ THREE });

export const camera = new THREE.PerspectiveCamera(55, 1, 0.3, 5000);
export const cameraControls = new CameraControls(camera, canvas);

const START_TILT = 1.15; // radians. 0 looks straight down, Math.PI / 2 looks straight ahead

cameraControls.minDistance = 4;
cameraControls.maxDistance = 30;
cameraControls.minPolarAngle = 0.3;
cameraControls.maxPolarAngle = 1.5; // stay above the ground
cameraControls.mouseButtons.right = CameraControls.ACTION.NONE;
cameraControls.mouseButtons.middle = CameraControls.ACTION.NONE;
cameraControls.colliderMeshes = solids.children;

// Start behind the player.
cameraControls.rotateTo(player.heading + Math.PI, START_TILT, false);
cameraControls.dollyTo(11, false);

// Click on the game: hide the cursor, and the mouse turns the camera.
canvas.addEventListener('click', () => {
  if (document.pointerLockElement !== canvas) cameraControls.lockPointer();
});

// Remember when the mouse moved for the last time.
let lastMouseMove = 0;
cameraControls.addEventListener('control', () => (lastMouseMove = performance.now()));

/** Angle between where the camera is and "right behind the player", between -PI and PI. */
function angleToPlayerBack(): number {
  const difference = player.heading + Math.PI - cameraControls.azimuthAngle;
  return Math.atan2(Math.sin(difference), Math.cos(difference));
}

// C (camera) and R (restart): go back behind the player.
window.addEventListener('keydown', (event) => {
  if (event.code !== 'KeyC' && event.code !== 'KeyR') return;
  cameraControls.rotateTo(cameraControls.azimuthAngle + angleToPlayerBack(), START_TILT, true);
});

/** The picture must have the same size as the window. */
function resize(): void {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', resize);
resize();

/** Called once per frame by main.ts. */
export function updateCamera(dt: number): void {
  // Look at the player, a little above the ground.
  const { x, y, z } = player.model.position;
  cameraControls.moveTo(x, y + 1.8, z, false);

  // Slowly go back behind the player when they drive without touching the mouse.
  const mouseIsQuiet = performance.now() - lastMouseMove > 1000;
  if (mouseIsQuiet && player.speed > 1) {
    const step = angleToPlayerBack() * Math.min(1, 3 * dt);
    cameraControls.rotateAzimuthTo(cameraControls.azimuthAngle + step, false);
  }

  cameraControls.update(dt);
}
