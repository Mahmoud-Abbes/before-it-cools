import { playClick, setSoundOn } from '../sound';
import type { MapDetails } from './mapOverlay';
import { setMapDetails } from './minimap';
import { hideTips } from './tips';

/**
 * THE SETTINGS
 * A button (top right) opens and closes a panel in the center. The key O (options) does the same,
 * and Esc closes it.
 * The button and the panel are plain HTML in index.html. This file only connects each setting to the game.
 * To add a setting: add a line in index.html, then connect it at the end of this file.
 */
const button = document.querySelector<HTMLButtonElement>('#settings-button')!;
const panel = document.querySelector<HTMLElement>('#settings')!;

function openOrClose(): void {
  panel.hidden = !panel.hidden;
  playClick();
  if (!panel.hidden) document.exitPointerLock(); // give the cursor back
}

button.addEventListener('click', openOrClose);
window.addEventListener('keydown', (event) => {
  if (event.code === 'KeyO' && !event.repeat) openOrClose();
  if (event.code === 'Escape' && !panel.hidden) openOrClose();
});

panel.addEventListener('change', () => playClick()); // any switch or radio button

/** Calls the function each time the player uses the switch. */
function onSwitch(id: string, change: (isOn: boolean) => void): void {
  const input = document.querySelector<HTMLInputElement>(id)!;
  input.addEventListener('change', () => change(input.checked));
}

/** Calls the function with the `value` of the radio button that the player chooses. */
function onChoice(name: string, change: (value: string) => void): void {
  for (const input of document.querySelectorAll<HTMLInputElement>(`input[name="${name}"]`)) {
    input.addEventListener('change', () => change(input.value));
  }
}

// --- The settings --------------------------------------------------------------------------------

onChoice('map-details', (value) => setMapDetails(value as MapDetails)); // the values are in index.html
onSwitch('#sound-on', setSoundOn);
onSwitch('#show-tips', (isOn) => hideTips(!isOn));
