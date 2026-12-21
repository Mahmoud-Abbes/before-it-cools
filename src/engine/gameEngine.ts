import type { CameraState, CityMapData, PlayerState, RenderFrame } from '../types';
import {
  createInitialCamera,
  createInitialPlayer,
  stepCameraOrbit,
  stepPlayerMovement,
  type MovementController,
} from './movement';

export interface EngineCallbacks {
  onFrame: (frame: RenderFrame) => void;
  onReset?: () => void;
}

/**
 * Simulation engine: owns the loop, player state, and camera state.
 * Consumes movement input and sends read-only RenderFrame snapshots to the UI scene.
 */
export class GameEngine {
  private mapData: CityMapData;
  private movement: MovementController;
  private callbacks: EngineCallbacks;
  private player: PlayerState;
  private camera: CameraState;
  private rafId = 0;
  private lastTime = 0;
  private running = false;

  constructor(
    mapData: CityMapData,
    movement: MovementController,
    callbacks: EngineCallbacks
  ) {
    this.mapData = mapData;
    this.movement = movement;
    this.callbacks = callbacks;
    this.player = createInitialPlayer(mapData);
    this.camera = createInitialCamera(this.player.heading);
  }

  setPointerLocked(locked: boolean): void {
    this.camera.pointerLocked = locked;
  }

  recenterCameraBehindPlayer(): void {
    this.camera.yaw = this.player.heading;
    this.camera.pitch = 0.56;
    this.camera.idleLookTime = 1;
  }

  private reset(): void {
    this.player = createInitialPlayer(this.mapData);
    this.camera = createInitialCamera(this.player.heading);
    this.callbacks.onReset?.();
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();

    const tick = (now: number) => {
      if (!this.running) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;

      const input = this.movement.consumeInput();
      if (input.resetRequested) {
        this.reset();
      } else {
        stepPlayerMovement(this.player, input, this.mapData, dt);
        stepCameraOrbit(this.camera, this.player, input, this.mapData, dt);
      }

      this.callbacks.onFrame({
        dt,
        player: this.player,
        camera: this.camera,
      });

      this.rafId = requestAnimationFrame(tick);
    };

    this.rafId = requestAnimationFrame(tick);
  }

  stop(): void {
    this.running = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    this.movement.dispose();
  }
}
