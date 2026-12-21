import './style.css';
import { startLoop } from './engine/loop';
import { createScooterState, stepScooterPhysics } from './engine/physics';
import { cityMap } from './map/graph';
import { RetroCityRenderer } from './map/renderer';
import type { InputState } from './types';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const renderer = new RetroCityRenderer(canvas, cityMap);

let scooter = createScooterState(cityMap);

const input: InputState = {
  forward: false,
  backward: false,
  left: false,
  right: false,
};

function setKey(code: string, pressed: boolean): boolean {
  switch (code) {
    case 'KeyW':
    case 'ArrowUp':
      input.forward = pressed;
      return true;
    case 'KeyS':
    case 'ArrowDown':
      input.backward = pressed;
      return true;
    case 'KeyA':
    case 'ArrowLeft':
      input.left = pressed;
      return true;
    case 'KeyD':
    case 'ArrowRight':
      input.right = pressed;
      return true;
    default:
      return false;
  }
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyR') {
    scooter = createScooterState(cityMap);
    renderer.resetCamera(scooter);
    return;
  }
  if (setKey(e.code, true)) {
    e.preventDefault();
  }
});

window.addEventListener('keyup', (e) => {
  setKey(e.code, false);
});

window.addEventListener('blur', () => {
  input.forward = false;
  input.backward = false;
  input.left = false;
  input.right = false;
});

window.addEventListener('resize', () => {
  renderer.resize();
});

startLoop((dt) => {
  stepScooterPhysics(scooter, input, cityMap, dt);
  renderer.render(scooter, dt);
});
