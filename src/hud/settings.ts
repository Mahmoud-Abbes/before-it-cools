import { hideMapDetails } from './minimap';
import { hideTips } from './tips';

/**
 * THE SETTINGS
 * A button (top right) opens and closes a panel in the center. The key O (options) does the same.
 * The button and the panel are plain HTML in index.html. This file only connects each setting to the game.
 * To add a setting: add a line in index.html, then connect it at the end of this file.
 */
const button = document.querySelector<HTMLButtonElement>('#settings-button')!;
const panel = document.querySelector<HTMLElement>('#settings')!;

function openOrClose(): void {
  panel.hidden = !panel.hidden;
  if (!panel.hidden) document.exitPointerLock(); // give the cursor back
}

button.addEventListener('click', openOrClose);
window.addEventListener('keydown', (event) => {
  if (event.code === 'KeyO' && !event.repeat) openOrClose();
});

/** Calls the function each time the player uses the switch. */
function onSwitch(id: string, change: (isOn: boolean) => void): void {
  const input = document.querySelector<HTMLInputElement>(id)!;
  input.addEventListener('change', () => change(input.checked));
}

// --- The settings --------------------------------------------------------------------------------

onSwitch('#show-map-details', (isOn) => hideMapDetails(!isOn));
onSwitch('#show-tips', (isOn) => hideTips(!isOn));
