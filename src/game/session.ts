import { recenterCamera, resetCamera, stepCamera } from '../camera/camera';
import { resetPlayer, stepPlayer } from '../player/physics';
import type {
  CameraState,
  HudView,
  InputPort,
  MapData,
  PlayerState,
  SceneRenderer,
} from '../types';

export interface GameSession {
  update(dt: number): void;
  render(dt: number): void;
  destroy(): void;
}

export interface GameSessionDeps {
  map: MapData;
  player: PlayerState;
  camera: CameraState;
  input: InputPort;
  hud: HudView;
  renderer: SceneRenderer;
}

/**
 * Central game orchestrator.
 * Receives all dependencies from `main.ts` so map, player, camera, input, HUD,
 * and renderer can be swapped independently (Open/Closed-safe).
 */
export function createGameSession({
  map,
  player,
  camera,
  input,
  hud,
  renderer,
}: GameSessionDeps): GameSession {
  return {
    update(dt: number): void {
      const move = input.consumeInput();

      if (move.resetRequested) {
        resetPlayer(player, map);
        resetCamera(camera, player.heading);
        renderer.resetEffects();
      } else {
        if (move.recenterRequested) {
          recenterCamera(camera, player);
        }
        stepPlayer(player, move, map, dt);
        stepCamera(camera, player, move, map, dt);
      }

      hud.render(player, camera);
    },

    render(dt: number): void {
      renderer.render(player, camera, dt);
    },

    destroy(): void {
      input.detach();
      renderer.dispose();
    },
  };
}
