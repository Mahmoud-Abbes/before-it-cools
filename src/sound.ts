/**
 * THE SOUNDS
 * All the sounds of the game. The other files only call the functions at the end, for example playPickup().
 * Two kinds of sounds:
 *   - files from public/sounds: the engine, the tires, the bumps, the clicks... (free, see the README)
 *   - sounds made by our code: the new order, the victory, the points
 * The browser allows sound only after the first click or key, so the game starts silent.
 */
import { MathUtils } from 'three';

const { damp } = MathUtils;
const context = new AudioContext();

/** Every sound goes through this "volume button". */
const MAIN_VOLUME = 0.6;
const master = context.createGain();
master.gain.value = MAIN_VOLUME;
master.connect(context.destination);

/** Used by settings.ts. */
export function setSoundOn(isOn: boolean): void {
  master.gain.value = isOn ? MAIN_VOLUME : 0;
}

// The first click or key starts the sound. When the player looks at another tab, the sound stops.
const start = () => void context.resume();
window.addEventListener('pointerdown', start);
window.addEventListener('keydown', start);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) void context.suspend();
  else start();
});

// --- 1. Small helpers ---------------------------------------------------------------------------

/** Loads one file of public/sounds. When it does not work, the game continues without this sound. */
async function load(name: string): Promise<AudioBuffer | null> {
  try {
    const file = await fetch(`${import.meta.env.BASE_URL}sounds/${name}.ogg`);
    return await context.decodeAudioData(await file.arrayBuffer());
  } catch {
    console.warn(`The sound "${name}" could not be loaded`);
    return null;
  }
}

/** Prepares a short sound. The result is a function that plays it. */
function shortSound(name: string, volume: number): (strength?: number) => void {
  let buffer: AudioBuffer | null = null;
  void load(name).then((loaded) => (buffer = loaded));

  return (strength = 1) => {
    if (!buffer || context.state !== 'running') return;
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(createVolume(volume * strength));
    source.start();
  };
}

/** Prepares a sound that never stops. Its volume is 0 at the start. */
function endlessSound(name: string): { source: AudioBufferSourceNode; volume: GainNode } {
  const source = context.createBufferSource();
  const volume = createVolume(0);
  source.loop = true;
  source.connect(volume);
  void load(name).then((buffer) => {
    source.buffer = buffer;
    source.start();
  });
  return { source, volume };
}

function createVolume(volume: number): GainNode {
  const gain = context.createGain();
  gain.gain.value = volume;
  gain.connect(master);
  return gain;
}

/** Plays one note like a small bell: loud at the start, then it fades out. `delay` and `length` are in seconds. */
function playNote(frequency: number, delay: number, length: number, volume: number): void {
  if (context.state !== 'running') return;
  const startTime = context.currentTime + delay;
  const gain = createVolume(0);
  gain.gain.setValueAtTime(volume, startTime);
  gain.gain.exponentialRampToValueAtTime(0.001, startTime + length);

  const note = context.createOscillator();
  note.type = 'triangle';
  note.frequency.value = frequency;
  note.connect(gain);
  note.start(startTime);
  note.stop(startTime + length);
}

/** Changes a value smoothly. Without this, we hear small "clicks". A bigger `time` is slower (seconds). */
function changeTo(value: AudioParam, goal: number, time = 0.08): void {
  value.setTargetAtTime(goal, context.currentTime, time);
}

// --- 2. The scooter -------------------------------------------------------------------------------

const engine = endlessSound('engine');
const skid = endlessSound('skid');

const ENGINE_STANDING = 0.03; // volume when the scooter stands still
const ENGINE_RIDING = 0.3; // volume at full speed
const GEARS = 3;

/** The scooter is at full speed after 1 second: too fast for the gears. So they use this speed, which follows slowly. */
let slowSpeed = 0;

/** Called at each frame by player.ts. `speed` goes from 0 (stopped) to 1 (maximum). */
export function updateScooterSound(dt: number, speed: number, isBrakingHard: boolean): void {
  slowSpeed = damp(slowSpeed, speed, speed > slowSpeed ? 0.45 : 2, dt); // goes up slowly, comes down faster
  const gear = Math.min(Math.floor(slowSpeed * GEARS), GEARS - 1); // 0, 1 or 2
  const inGear = slowSpeed * GEARS - gear; // 0 = start of this gear, 1 = end

  // In each gear the note goes up slowly, then it drops a little for the next gear.
  // The last number is the time to change, in seconds: long, so we never hear a jump.
  changeTo(engine.source.playbackRate, 0.76 + gear * 0.06 + inGear * 0.18, 0.25);
  changeTo(engine.volume.gain, ENGINE_STANDING + speed * (ENGINE_RIDING - ENGINE_STANDING), 0.3);
  changeTo(skid.volume.gain, isBrakingHard ? 0.3 : 0);
}

const playImpact = shortSound('impact', 0.6);
let lastBump = 0;

/** The scooter hits a wall or a car. `impactSpeed` is in meters per second. */
export function playBump(impactSpeed: number): void {
  const now = performance.now();
  const isTooSoon = now - lastBump < 500; // staying against the wall is not a new bump
  if (impactSpeed < 4) return;
  lastBump = now;
  if (!isTooSoon) playImpact(Math.min(impactSpeed / 15, 1));
}

// --- 3. The deliveries ------------------------------------------------------------------------------

/** Two notes, like a doorbell. */
export function playNewOrder(): void {
  playNote(880, 0, 0.4, 0.25);
  playNote(659, 0.18, 0.6, 0.25);
}

const holdNote = context.createOscillator();
const holdVolume = createVolume(0);
holdNote.type = 'triangle';
holdNote.connect(holdVolume);
holdNote.start();

/** The note goes up while the border of the E fills up. `progress` goes from 0 (silent) to 1. */
export function updateHoldSound(progress: number): void {
  changeTo(holdVolume.gain, progress > 0 && progress < 1 ? 0.12 : 0);
  if (progress > 0) holdNote.frequency.value = 260 + progress * 520;
}

export const playPickup = shortSound('pickup', 1.2);

/** A short victory: four notes that go up. */
export function playDelivered(): void {
  [523, 659, 784, 1047].forEach((frequency, i) => playNote(frequency, i * 0.11, i === 3 ? 0.9 : 0.35, 0.22));
}

export function playPoint(): void {
  playNote(1568, 0, 0.05, 0.05);
}

// --- 4. The map and the settings ----------------------------------------------------------------------

export const playClick = shortSound('click', 0.3);
export const playWaypointAdded = shortSound('waypoint-add', 0.5);
export const playWaypointRemoved = shortSound('waypoint-remove', 0.4);
