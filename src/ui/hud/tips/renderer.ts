export interface TipsHud {
  render(pointerLocked: boolean): void;
  destroy(): void;
}

/**
 * Controls & camera status overlay mounted inside the HUD root.
 */
export function createTipsHud(root: HTMLElement): TipsHud {
  const el = document.createElement('div');
  el.id = 'controls-hint';
  el.dataset.locked = 'false';
  el.setAttribute('aria-label', 'Controls');
  el.innerHTML = `
    <div class="hint-title">BEFORE IT COOLS</div>
    <div class="hint-row">
      <span class="key">W</span><span class="key">A</span><span class="key">S</span><span class="key">D</span>
      <span>Ride</span>
      <span class="sep">·</span>
      <span class="key">C</span>
      <span>Recenter</span>
      <span class="sep">·</span>
      <span class="key">R</span>
      <span>Reset</span>
      <span class="sep">·</span>
      <span class="key">M</span>
      <span>Map</span>
    </div>
    <div class="cam-status">Click to hide cursor &amp; look 360°</div>
  `;
  root.appendChild(el);

  const statusLabel = el.querySelector('.cam-status');
  let lastLocked: boolean | null = null;

  return {
    render(pointerLocked: boolean) {
      if (pointerLocked === lastLocked) return;
      lastLocked = pointerLocked;
      el.dataset.locked = pointerLocked ? 'true' : 'false';
      if (statusLabel) {
        statusLabel.textContent = pointerLocked
          ? 'Mouse 360° · Esc unlock'
          : 'Click to hide cursor & look 360°';
      }
    },
    destroy() {
      el.remove();
    },
  };
}
