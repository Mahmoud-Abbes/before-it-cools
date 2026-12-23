import {
  computeCameraViewProj,
  createCamera,
  recenterCamera,
  resetCamera,
  stepCamera,
} from './camera/camera-behavior/renderer';
import { createHud } from './hud/renderer';
import type { StarterMapRenderer } from './maps/starter-map/renderer';
import type { Shop } from './maps/starter-map/shops/shop-types';
import type { MapData } from './maps/starter-map/types';
import {
  createMovementControls,
  resetPlayerMovement,
  stepPlayerMovement,
} from './players/movements/movements';
import type { PlayerState, PlayerView } from './players/starter-player/renderer';

export interface GameSession {
  destroy(): void;
}

export interface GameSessionParams {
  canvas: HTMLCanvasElement;
  map: {
    data: MapData;
    renderer: StarterMapRenderer;
    sampleGroundHeight: (x: number, z: number, map: MapData) => number;
  };
  shops: readonly Shop[];
  player: {
    state: PlayerState;
    view: PlayerView;
  };
}

/**
 * Wires the 360° GTA camera behavior, player movements, and general HUD around the injected
 * `map`, `shops`, and `player`, then runs the `requestAnimationFrame` loop.
 */
export function createGameSession({
  canvas,
  map,
  shops,
  player,
}: GameSessionParams): GameSession {
  const camera = createCamera(player.state.heading);
  const hud = createHud({ map: map.data, shops });

  const controls = createMovementControls(canvas, (locked) => {
    camera.pointerLocked = locked;
  });

  let rafId = 0;
  let lastTime = performance.now();

  const frame = (now: number): void => {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    const input = controls.consumeInput();

    if (input.mapToggleRequested) {
      hud.toggleMap();
    }

    if (input.resetRequested) {
      resetPlayerMovement(player.state, map.data, map.sampleGroundHeight);
      resetCamera(camera, player.state.heading);
      player.view.resetEffects();
    } else {
      if (input.recenterRequested) {
        recenterCamera(camera, player.state.heading);
      }
      stepPlayerMovement(player.state, input, map.data, map.sampleGroundHeight, dt);
      stepCamera(camera, player.state, input, map.data.buildings, dt);
    }

    const aspect = map.renderer.resize();
    const { viewProj, eye } = computeCameraViewProj(camera, player.state, aspect);
    map.renderer.render(viewProj, eye, player.state, dt, (drawMeshes) => {
      player.view.draw(player.state, dt, drawMeshes);
    });

    hud.render(player.state, camera);

    rafId = requestAnimationFrame(frame);
  };

  rafId = requestAnimationFrame(frame);

  return {
    destroy(): void {
      cancelAnimationFrame(rafId);
      controls.detach();
      hud.destroy();
    },
  };
}
