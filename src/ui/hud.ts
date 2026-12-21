import type { CameraState, HudView, PlayerState } from '../types';

/**
 * DOM overlay HUD adapter implementing `HudView`.
 * Updates the `#controls-hint` overlay (pointer-lock badge & status label).
 * Swappable for a canvas HUD or richer telemetry overlay without touching `session.ts`.
 */
export function createHudView(hintEl: HTMLElement | null): HudView {
  let lastLocked: boolean | null = null;
  const statusLabel = hintEl?.querySelector('.cam-status') ?? null;

  return {
    render(_player: PlayerState, camera: CameraState): void {
      if (!hintEl) return;

      if (camera.pointerLocked !== lastLocked) {
        lastLocked = camera.pointerLocked;
        hintEl.dataset.locked = camera.pointerLocked ? 'true' : 'false';
        if (statusLabel) {
          statusLabel.textContent = camera.pointerLocked
            ? 'Mouse 360° · Esc unlock'
            : 'Click to hide cursor & look 360°';
        }
      }
    },
  };
}
