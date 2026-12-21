import './style.css';
import { createInitialCamera } from './camera/camera';
import { createGameSession } from './game/session';
import { mapData } from './map/data';
import { createPlayerControls } from './player/controls';
import { createInitialPlayer } from './player/physics';
import { createHudView } from './ui/hud';
import { createGameScene } from './ui/scene';

/**
 * Entry point: grabs DOM elements, constructs & injects all dependencies
 * into `createGameSession(...)`, and runs the `requestAnimationFrame` loop.
 */

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const hintEl = document.getElementById('controls-hint');

const player = createInitialPlayer(mapData);
const camera = createInitialCamera(player.heading);

const input = createPlayerControls(canvas, (locked) => {
  camera.pointerLocked = locked;
});
const hud = createHudView(hintEl);
const renderer = createGameScene(canvas, mapData);

const session = createGameSession({
  map: mapData,
  player,
  camera,
  input,
  hud,
  renderer,
});

let lastTime = performance.now();

function frame(now: number): void {
  const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
  lastTime = now;

  session.update(dt);
  session.render(dt);

  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
