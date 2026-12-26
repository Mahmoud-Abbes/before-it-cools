import * as THREE from 'three';
import { rotationTowardsRoad, TILE_SIZE, tiles } from '../map/layout';
import { getNodes, type MapLocation } from '../map/location.data';
import { player } from '../player';
import { scene } from '../scene';
import { updateHoldSound } from '../sound';
import { createPerson, setOpacity } from './person';

/**
 * THE MEETING POINT
 * What the player sees at the door of a store or a house: a person, a purple circle on the ground,
 * and a floating E. The player goes into the circle and holds E until the border around the E is full.
 * There is only one meeting point in the game: it moves from door to door.
 */
const PURPLE = '#9b30ff'; // same color as the external routing on the map
const CIRCLE_RADIUS = 3; // meters
const HOLD_TIME = 1.5; // seconds
const FADE_TIME = 1; // seconds, for the person to disappear
const DISTANCE_TO_DOOR = 1.6; // meters between the door and the person: in front of the awnings

// --- 1. The 3D objects ------------------------------------------------------------------------

const storeWorker = createPerson('#cf4a17', true);
const customer = createPerson('#1f6f9f', false);

/** A flat purple disc with a stronger border. */
function createCircle(): THREE.Group {
  const flat = (geometry: THREE.BufferGeometry, opacity: number) => {
    const material = new THREE.MeshBasicMaterial({ color: PURPLE, transparent: true, opacity, depthWrite: false });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.rotation.x = -Math.PI / 2; // lay it on the ground
    return mesh;
  };
  const circle = new THREE.Group();
  circle.add(
    flat(new THREE.CircleGeometry(CIRCLE_RADIUS - 0.2, 48), 0.45),
    flat(new THREE.RingGeometry(CIRCLE_RADIUS - 0.2, CIRCLE_RADIUS, 48), 0.95)
  );
  circle.position.y = 0.16; // a little above the ground and the border of the road
  return circle;
}

// The E is a 2D drawing. A sprite is a flat picture that always turns to the camera.
const BADGE_SIZE = 256; // pixels
const badgeCanvas = document.createElement('canvas');
badgeCanvas.width = badgeCanvas.height = BADGE_SIZE;
const pen = badgeCanvas.getContext('2d')!;
const badgePicture = new THREE.CanvasTexture(badgeCanvas);
badgePicture.colorSpace = THREE.SRGBColorSpace;

const badge = new THREE.Sprite(new THREE.SpriteMaterial({ map: badgePicture, toneMapped: false, fog: false }));
badge.scale.setScalar(1.1);
badge.position.y = 2.9; // above the head

/** Draws the E and its gray border. `progress` goes from 0 to 1: the purple part of the border. */
function drawBadge(progress: number): void {
  const middle = BADGE_SIZE / 2;
  const top = -Math.PI / 2; // the border starts to fill at the top

  pen.clearRect(0, 0, BADGE_SIZE, BADGE_SIZE);
  pen.beginPath();
  pen.arc(middle, middle, 120, 0, Math.PI * 2);
  pen.fillStyle = '#ffffff';
  pen.fill();

  pen.lineWidth = 20;
  pen.beginPath();
  pen.arc(middle, middle, 110, 0, Math.PI * 2);
  pen.strokeStyle = '#dcdcdc';
  pen.stroke();
  pen.beginPath();
  pen.arc(middle, middle, 110, top, top + progress * Math.PI * 2);
  pen.strokeStyle = PURPLE;
  pen.stroke();

  pen.font = '130px system-ui, sans-serif';
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.fillStyle = '#000000';
  pen.fillText('E', middle, middle + 8);
  badgePicture.needsUpdate = true; // send the new drawing to the graphics card
}

const meetingPoint = new THREE.Group();
meetingPoint.add(createCircle(), badge); // the person is added by meetPersonAt

// --- 2. The key E -------------------------------------------------------------------------------

let isHoldingE = false;
window.addEventListener('keydown', (event) => {
  if (event.code === 'KeyE') isHoldingE = true;
});
window.addEventListener('keyup', (event) => {
  if (event.code === 'KeyE') isHoldingE = false;
});
window.addEventListener('blur', () => (isHoldingE = false));

// --- 3. Show it, then wait for the player ---------------------------------------------------------

let isActive = false;
let secondsHeld = 0;

/** The person of this meeting. */
let person = storeWorker;
/** The person of the last meeting, while they fade out. */
let leavingPerson: THREE.Group | null = null;
let leavingOpacity = 0;

/** Tells the code that called meetPersonAt that the player has finished. */
let finish: () => void = () => {};

/** The height of the ground, because a villa has steps in front of its door. */
function groundHeightAt(x: number, z: number): number {
  const ray = new THREE.Raycaster(new THREE.Vector3(x, 1.2, z), new THREE.Vector3(0, -1, 0));
  return ray.intersectObjects(scene.children)[0]?.point.y ?? 0;
}

/** The direction that the door looks at, in radians. */
function doorDirection(place: MapLocation): number {
  const isInside = (center: number, position: number) => Math.abs(center - position) <= TILE_SIZE / 2;
  const tile = tiles.find((t) => isInside(t.x, place.x) && isInside(t.z, place.z))!;

  // The door of a villa looks at its gate, and the gate is in front of the road node.
  if (tile.letter === 'v' || tile.letter === 'V') {
    const road = getNodes().find((node) => node.id === place.nodeId)!;
    return Math.atan2(road.x - place.x, road.z - place.z);
  }
  return rotationTowardsRoad(tile); // the same rule as the 3D buildings in city.ts
}

/**
 * Puts a person in front of this door. The promise is resolved when the player has held E in the circle.
 * The circle and the E then disappear, and the person fades out.
 */
export function meetPersonAt(place: MapLocation, hasPackage: boolean): Promise<void> {
  // The person stands in front of the door.
  const angle = doorDirection(place);
  const x = place.x + Math.sin(angle) * DISTANCE_TO_DOOR;
  const z = place.z + Math.cos(angle) * DISTANCE_TO_DOOR;

  scene.remove(meetingPoint); // it must not be measured as ground
  meetingPoint.position.set(x, groundHeightAt(x, z), z);
  meetingPoint.rotation.y = angle;
  scene.add(meetingPoint);

  meetingPoint.remove(person); // the person of the last meeting
  person = hasPackage ? storeWorker : customer;
  person.position.set(0, 0, 0);
  person.rotation.set(0, 0, 0);
  setOpacity(person, 1);
  meetingPoint.add(person);

  secondsHeld = 0;
  drawBadge(0);
  isActive = true;
  return new Promise((resolve) => (finish = resolve));
}

function fadeOut(dt: number): void {
  if (!leavingPerson) return;
  leavingOpacity -= dt / FADE_TIME;
  setOpacity(leavingPerson, Math.max(leavingOpacity, 0));
  if (leavingOpacity <= 0) {
    scene.remove(leavingPerson);
    leavingPerson = null;
  }
}

/** Called once per frame by main.ts: fills the border while the player holds E in the circle. */
export function updateMeetingPoint(dt: number): void {
  fadeOut(dt);
  if (!isActive) return;

  const { x, z } = player.model.position;
  const isInCircle = Math.hypot(x - meetingPoint.position.x, z - meetingPoint.position.z) < CIRCLE_RADIUS;
  const before = secondsHeld;
  secondsHeld = isInCircle && isHoldingE ? secondsHeld + dt : 0; // start again if the player stops too early
  if (secondsHeld !== before) {
    const progress = Math.min(secondsHeld / HOLD_TIME, 1);
    drawBadge(progress);
    updateHoldSound(progress);
  }

  if (secondsHeld >= HOLD_TIME) {
    isActive = false;
    // The meeting point can already go to the next door. The person stays here, and fades out.
    scene.attach(person);
    leavingPerson = person;
    leavingOpacity = 1;
    scene.remove(meetingPoint);
    finish();
  }
}
