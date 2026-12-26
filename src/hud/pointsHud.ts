import { playPoint } from '../sound';

/**
 * THE POINTS HUD
 * The points of the player (top right, next to the settings), always visible.
 * The box is plain HTML in index.html. This file only changes the number.
 */
const pointsText = document.querySelector('#points-value')!;
const TIME_PER_POINT = 50; // milliseconds

let shownPoints = 0;
let timer = 0;

/** The number on the screen goes to `points` one by one. */
export function showPoints(points: number): void {
  window.clearInterval(timer);
  timer = window.setInterval(() => {
    if (shownPoints === points) return window.clearInterval(timer);
    shownPoints += Math.sign(points - shownPoints); // +1, or -1 if the player loses points
    pointsText.textContent = String(shownPoints);
    playPoint();
  }, TIME_PER_POINT);
}
