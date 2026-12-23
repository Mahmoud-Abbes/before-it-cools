import type { CameraState } from '../camera/camera-behavior/renderer';
import type { Shop } from '../maps/starter-map/shops/shop-types';
import type { MapData } from '../maps/starter-map/types';
import type { PlayerState } from '../players/starter-player/types';
import { createMinimap } from './minimap/renderer';
import { createTipsHud } from './tips/renderer';

export interface HudRenderer {
  render(player: PlayerState, camera: CameraState): void;
  toggleMap(): void;
  destroy(): void;
}

export interface HudParams {
  map: MapData;
  shops: readonly Shop[];
}

/**
 * Single general HUD renderer combining the minimap, tips overlay,
 * and future HUD widgets behind one consumable interface.
 */
export function createHud({ map, shops }: HudParams): HudRenderer {
  const root = document.createElement('div');
  root.id = 'hud-root';
  document.body.appendChild(root);

  const minimap = createMinimap(root, map, shops);
  const tips = createTipsHud(root);

  return {
    render(player, camera) {
      tips.render(camera.pointerLocked);
      minimap.render(player, camera);
    },

    toggleMap() {
      minimap.toggleExpanded();
    },

    destroy() {
      minimap.destroy();
      tips.destroy();
      root.remove();
    },
  };
}
