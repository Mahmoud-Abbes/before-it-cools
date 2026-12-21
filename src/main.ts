import './style.css';
import { GameEngine } from './engine/gameEngine';
import { createMovementController } from './engine/movement';
import { cityData } from './map/cityData';
import { GameScene } from './ui/scene';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const hintEl = document.getElementById('controls-hint');

let engine: GameEngine | null = null;

// UI layer: groups the plain 3D map and player view
const scene = new GameScene(canvas, cityData, hintEl, {
  onPointerLockChange(locked) {
    engine?.setPointerLocked(locked);
  },
});

// Input & movement behavior: all keys + pointer lock (hides cursor) + 360° mouse deltas
const movement = createMovementController(canvas, () => {
  engine?.recenterCameraBehindPlayer();
});

// Engine layer: drives state & sends RenderFrame snapshots to the UI scene
engine = new GameEngine(cityData, movement, {
  onFrame(frame) {
    scene.render(frame);
  },
  onReset() {
    scene.resetPlayerEffects();
  },
});

window.addEventListener('resize', () => {
  scene.resize();
});

engine.start();
