import './style.css';
import './hud/settings';
import './hud/tips';
import { Timer } from 'three';
import { camera, updateCamera } from './camera';
import { updateMinimap } from './hud/minimap';
import { updateLife } from './map/life';
import { player, updatePlayer } from './player';
import { moveSunTo, renderer, scene } from './scene';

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
  updateLife(dt); //   2. move the traffic, the gates, the clouds...
  updateCamera(dt); // 3. follow the player
  moveSunTo(player.model.position);
  updateMinimap(); //  4. draw the minimap
  renderer.render(scene, camera); // 5. draw the 3D picture
});

// Everything is ready: hide the loading screen.
document.querySelector('#loading')!.remove();
