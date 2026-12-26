import './style.css';
import './hud/settings';
import './hud/tips';
import { MathUtils, Timer } from 'three';
import { camera, updateCamera } from './camera';
import { throwConfetti, updateConfetti } from './deliveries/confetti';
import { createDelivery } from './deliveries/createDelivery';
import type { DeliveryState } from './deliveries/deliveryTypes';
import { meetPersonAt, updateMeetingPoint } from './deliveries/meetingPoint';
import { showDelivery, showWaiting } from './hud/deliveryStatsHud';
import { cancelExternalRouting, startExternalRouting, updateMinimap } from './hud/minimap';
import { showPoints } from './hud/pointsHud';
import { updateLife } from './map/life';
import { player, updatePlayer } from './player';
import { moveSunTo, renderer, scene } from './scene';
import { updateSmoke } from './smoke';
import { playDelivered, playNewOrder, playPickup } from './sound';

/**
 * THE GAME LOOP
 * Importing the files above builds the whole game (city, player, camera, HUD).
 * Then the browser calls this function about 60 times per second, and each call is one "frame".
 */
const timer = new Timer();

renderer.setAnimationLoop(() => {
  timer.update();
  // Seconds since the last frame. Limited, so the player does not jump after a slow frame.
  const dt = Math.min(timer.getDelta(), 0.05);

  updatePlayer(dt); // 1. move the player
  updateSmoke(dt);
  updateLife(dt); //   2. move the traffic, the gates, the clouds...
  updateMeetingPoint(dt); // 3. the person at the door: is the player holding E?
  updateConfetti(dt);
  updateCamera(dt); // 4. follow the player
  moveSunTo(player.model.position);
  updateMinimap(); //  5. draw the minimap
  renderer.render(scene, camera); // 6. draw the 3D picture
});

// Everything is ready: hide the loading screen.
document.querySelector('#loading')!.remove();

// --- THE DELIVERIES -----------------------------------------------------------------------------------

/** The points of the player. Other files can read them, but only this file changes them. */
export let playerPoints = 0;

let isCurrentlyDelivering = false;
let deliveryState: DeliveryState = 'not_picked';

/**
 * One delivery, from the order to the points. At the end, it calls itself again after a random time.
 * `await` waits for the player here, but the game loop continues.
 */
async function startDelivery(): Promise<void> {
  if (isCurrentlyDelivering) return;
  const delivery = createDelivery();
  isCurrentlyDelivering = true;
  playNewOrder();

  // 1. Go to the store and take the package.
  deliveryState = 'not_picked';
  showDelivery(delivery, deliveryState);
  startExternalRouting(player.model.position, delivery.storeLocation);
  await meetPersonAt(delivery.storeLocation, true);
  playPickup();
  cancelExternalRouting();

  // 2. Go to the house and give it to the customer.
  deliveryState = 'picked';
  showDelivery(delivery, deliveryState);
  startExternalRouting(player.model.position, delivery.houseLocation);
  await meetPersonAt(delivery.houseLocation, false);
  cancelExternalRouting();

  // 3. Celebrate, and win between 10 and 30 points.
  throwConfetti(player.model.position);
  playDelivered();
  playerPoints += MathUtils.randInt(10, 30);
  showPoints(playerPoints);
  isCurrentlyDelivering = false;

  // 4. The next order comes after 15 to 20 seconds.
  const waitingTime = MathUtils.randInt(15, 20);
  showWaiting(waitingTime);
  setTimeout(startDelivery, waitingTime * 1000);
}

startDelivery();
