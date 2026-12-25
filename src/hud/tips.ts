import { canvas } from '../scene';

/**
 * THE TIPS
 * The text itself is plain HTML in index.html.
 * This file updates the last line when the mouse is captured or released, and can hide the tips.
 */
const tips = document.querySelector<HTMLElement>('#tips')!;
const status = document.querySelector('#mouse-status')!;

/** Used by settings.ts. */
export function hideTips(isHidden: boolean): void {
  tips.hidden = isHidden;
}

document.addEventListener('pointerlockchange', () => {
  const isLocked = document.pointerLockElement === canvas;
  status.textContent = isLocked ? 'Mouse: look around · Esc: free the cursor' : 'Click to look around with the mouse';
});
