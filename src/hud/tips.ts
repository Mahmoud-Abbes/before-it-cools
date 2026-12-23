import { canvas } from '../scene';

/**
 * THE TIPS
 * The text itself is plain HTML in index.html.
 * This file only updates the last line when the mouse is captured or released.
 */
const status = document.querySelector('#mouse-status')!;

document.addEventListener('pointerlockchange', () => {
  const isLocked = document.pointerLockElement === canvas;
  status.textContent = isLocked ? 'Mouse: look around · Esc: free the cursor' : 'Click to look around with the mouse';
});
