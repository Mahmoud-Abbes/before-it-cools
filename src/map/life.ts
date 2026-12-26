import * as THREE from 'three';
import { player } from '../player';
import { scene } from '../scene';
import { playBump } from '../sound';
import { clouds, gates, hangingBoards, neonLights, roadHeightAt, villaGates, windmillFans } from './city';
import { neighboursOf, nodes, type MapNode } from './graph';
import { createModel } from './models';

/**
 * THE LIFE OF THE CITY
 * Everything that moves by itself: traffic, gates, windmills, clouds and shop signs.
 */

// --- Traffic: cars that follow the road graph --------------------------------------------

interface Car {
  model: THREE.Object3D;
  from: MapNode;
  to: MapNode;
  /** The place where the car is, or where it is going (see below). */
  place: string;
  /** The place it is leaving. Empty when the car has completely left it. */
  placeBehind: string;
  /** Seconds spent waiting for the player to move. */
  waiting: number;
}

const CAR_SPEED = 7;
// Half of the size of a car, seen from above, and the space that the scooter needs around it.
const CAR_HALF_WIDTH = 0.95;
const CAR_HALF_LENGTH = 2.1;
const CAR_HEIGHT = 0.27; // the origin of the model is above the tires
const WHEEL_DISTANCE = 1.3; // from the middle of the car to its front or back wheels
const SCOOTER_RADIUS = 0.45;
const PATIENCE = 5; // seconds a car waits for the player before it pushes them gently
const LANE_OFFSET = 1.5; // cars drive on the right side of the road
const pickRandom = <T>(list: T[]): T => list[Math.floor(Math.random() * list.length)];

/**
 * HOW CARS NEVER DRIVE INTO EACH OTHER
 * The road is cut in "places", and there is never more than one car in a place.
 * A car keeps the place where it is, and it must also take the next one before it drives there.
 * If the next place is taken, the car waits.
 */
const takenPlaces = new Set<string>();

/** The name of the place where a car arrives when it drives from one node to the next. */
function placeAt(from: MapNode, to: MapNode): string {
  const neighbours = neighboursOf.get(to.id)!;
  const isStraight = neighbours.length === 2 && (neighbours[0].x === neighbours[1].x || neighbours[0].z === neighbours[1].z);
  // On a straight road there are two places side by side, one in each direction.
  // In a corner or a crossroads the paths cross, so there is only one place for everybody.
  return isStraight ? `${to.id} from ${from.id}` : to.id;
}

/** The point where a car arrives: next to the node, on the right side of the road. */
function laneAt(from: MapNode, to: MapNode): THREE.Vector3 {
  const direction = new THREE.Vector3(to.x - from.x, 0, to.z - from.z).normalize();
  return new THREE.Vector3(to.x - direction.z * LANE_OFFSET, CAR_HEIGHT, to.z + direction.x * LANE_OFFSET);
}

const cars: Car[] = [];
while (cars.length < 14) {
  // Start on a random road, in a place that is still free.
  const from = pickRandom(nodes);
  const to = pickRandom(neighboursOf.get(from.id)!);
  const place = placeAt(from, to);
  if (takenPlaces.has(place)) continue;
  takenPlaces.add(place);

  const model = createModel(pickRandom(['car_taxi', 'car_sedan', 'car_police', 'car_stationwagon']), 4.5);
  model.position.copy(laneAt(from, to));
  model.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);
  scene.add(model);
  cars.push({ model, from, to, place, placeBehind: '', waiting: 0 });
}

/** The car is at a node: choose a free road at random, and only turn back in a dead end. */
function chooseNextRoad(car: Car): void {
  takenPlaces.delete(car.placeBehind); // the road behind is free for the next car
  car.placeBehind = '';

  const ahead = neighboursOf.get(car.to.id)!.filter((node) => node !== car.from);
  const choices = ahead.length > 0 ? ahead : [car.from];
  const free = choices.filter((node) => !takenPlaces.has(placeAt(car.to, node)));
  if (free.length === 0) return; // wait here, and try again in the next frame

  const next = pickRandom(free);
  car.placeBehind = car.place;
  car.place = placeAt(car.to, next);
  takenPlaces.add(car.place);
  car.from = car.to;
  car.to = next;
}

/** Pushes the player out of a car. Only the real shape of the car counts, so we can ride close to it. */
function collideWithPlayer(car: THREE.Object3D, dt: number): void {
  const { clamp, damp } = THREE.MathUtils;
  const { body } = player;

  // Position of the player seen from the car: x = to its side, z = in front of it.
  const toCarView = car.quaternion.clone().invert();
  const local = body.start.clone().sub(car.position).setY(0).applyQuaternion(toCarView);
  const width = CAR_HALF_WIDTH + SCOOTER_RADIUS;
  const length = CAR_HALF_LENGTH + SCOOTER_RADIUS;
  const insideX = width - Math.abs(local.x);
  const insideZ = length - Math.abs(local.z);
  if (insideX <= 0 || insideZ <= 0) return;

  // Go out by the closest side.
  const push = insideX < insideZ
    ? new THREE.Vector3(Math.sign(local.x) || 1, 0, 0)
    : new THREE.Vector3(0, 0, Math.sign(local.z) || 1);
  push.applyQuaternion(car.quaternion).setY(0);
  body.translate(push.clone().multiplyScalar(Math.min(insideX, insideZ)));

  // Riding straight into the car stops the scooter. Sliding along its side does not.
  const movesTo = new THREE.Vector3(Math.sin(player.heading), 0, Math.cos(player.heading)).multiplyScalar(Math.sign(player.speed));
  const impact = clamp(-movesTo.dot(push), 0, 1);
  playBump(impact * Math.abs(player.speed));
  player.speed = damp(player.speed, 0, 12 * impact ** 2, dt);
}

function moveCar(car: Car, dt: number): void {
  const { model, from, to } = car;
  const position = model.position;

  // Direction of the road: a vector of length 1 that goes from one node to the next.
  const direction = new THREE.Vector3(to.x - from.x, 0, to.z - from.z).normalize();
  const target = laneAt(from, to);

  collideWithPlayer(model, dt);

  // Brake only when the player is really in the way: in front of the car, and as wide as the car.
  const toPlayer = player.body.start.clone().sub(position);
  const ahead = toPlayer.dot(direction) - CAR_HALF_LENGTH;
  const aside = Math.abs(toPlayer.x * direction.z - toPlayer.z * direction.x);
  const isInTheWay = ahead > 0 && ahead < 5 && aside < CAR_HALF_WIDTH + SCOOTER_RADIUS;

  // The car only loses patience when the player stands still, not when they ride in front of it.
  if (!isInTheWay) car.waiting = 0;
  else if (Math.abs(player.speed) < 0.5) car.waiting += dt;
  if (isInTheWay && car.waiting < PATIENCE) return;

  const distanceLeft = Math.hypot(target.x - position.x, target.z - position.z);
  const step = (car.waiting > 0 ? CAR_SPEED / 4 : CAR_SPEED) * dt;

  if (distanceLeft <= step) {
    chooseNextRoad(car);
    return;
  }

  position.lerp(target, step / distanceLeft);

  // The front and the back wheels follow the road: on a bridge, the car goes up and tilts.
  const heightAt = (distance: number) => roadHeightAt(position.x + direction.x * distance, position.z + direction.z * distance);
  const frontHeight = heightAt(WHEEL_DISTANCE);
  const backHeight = heightAt(-WHEEL_DISTANCE);
  position.y = CAR_HEIGHT + (frontHeight + backHeight) / 2;
  const tilt = Math.atan2(frontHeight - backHeight, WHEEL_DISTANCE * 2);

  // Turn the car smoothly in the direction it drives.
  const goal = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(-tilt, Math.atan2(target.x - position.x, target.z - position.z), 0, 'YXZ')
  );
  model.quaternion.rotateTowards(goal, 4 * dt);
}

// --- Called once per frame by main.ts -------------------------------------------------------

export function updateLife(dt: number): void {
  const seconds = performance.now() / 1000;

  for (const car of cars) moveCar(car, dt);

  for (const gate of gates) {
    const someoneIsClose = [player, ...cars].some(({ model }) => gate.position.distanceTo(model.position) < 16);
    const angle = someoneIsClose ? Math.PI / 2.2 : 0;
    // damp() moves a value smoothly towards a goal.
    gate.rotation.z = THREE.MathUtils.damp(gate.rotation.z, angle, 4, dt);
  }

  for (const { left, right, light, center } of villaGates) {
    const isOpen = center.distanceTo(player.model.position) < 14;
    const angle = isOpen ? 1.65 : 0; // the doors open towards the garden
    left.rotation.y = THREE.MathUtils.damp(left.rotation.y, angle, 5, dt);
    right.rotation.y = -left.rotation.y;
    light.color.set(isOpen ? '#34e07a' : '#ff3b30');
    light.emissive.copy(light.color);
  }

  for (const fan of windmillFans) fan.rotation.z += dt;

  for (const cloud of clouds) {
    cloud.position.x += 2 * dt;
    if (cloud.position.x > 220) cloud.position.x = -220; // start again on the other side
  }

  // The hanging signs swing in the wind, each one at its own moment.
  hangingBoards.forEach((board, i) => (board.rotation.z = Math.sin(seconds * 1.6 + i * 2) * 0.07));

  // Neon lights: most of the time bright, sometimes one of them flickers a little.
  neonLights.forEach((neon, i) => {
    const isFlickering = Math.sin(seconds * 0.7 + i * 5) > 0.97;
    neon.color.setScalar(isFlickering && Math.sin(seconds * 15) > 0 ? 0.5 : 1);
  });
}
