import {
  getCameraYaw,
  unlockCameraCursor,
  type CameraState,
} from '../../camera/camera-behavior/renderer';
import type { Shop } from '../../maps/starter-map/shops/shop-types';
import type { MapData } from '../../maps/starter-map/types';

export interface MinimapRenderer {
  render(player: { x: number; z: number; heading: number }, camera: CameraState): void;
  toggleExpanded(): boolean;
  isExpanded(): boolean;
  destroy(): void;
}

interface LoadedBlip {
  shop: Shop;
  img: HTMLImageElement;
  ready: boolean;
}

function loadShopBlips(shops: readonly Shop[]): LoadedBlip[] {
  return shops.map((shop) => {
    const img = new Image();
    const entry: LoadedBlip = { shop, img, ready: false };
    img.onload = () => {
      entry.ready = true;
    };
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(shop.logoSvg)}`;
    return entry;
  });
}

/**
 * GTA-style minimap & expandable full map on the right side of the screen:
 * - Consumes `getCameraYaw(camera)` and `unlockCameraCursor()` from `camera-behavior`
 * - Renders black terrain, dark-gray building squares, gray roads/bridges
 * - Renders each shop's `logoSvg` directly as a map blip (no white circle)
 * - Pressing `M` expands/collapses the map and restores the normal mouse cursor
 */
export function createMinimap(
  root: HTMLElement,
  map: MapData,
  shops: readonly Shop[]
): MinimapRenderer {
  const frame = document.createElement('div');
  frame.id = 'minimap-frame';
  frame.dataset.expanded = 'false';
  frame.setAttribute('aria-label', 'Minimap');

  const header = document.createElement('div');
  header.className = 'minimap-header';
  header.textContent = 'CITY MAP · Press M to close';

  const canvas = document.createElement('canvas');
  canvas.id = 'minimap-canvas';

  frame.appendChild(header);
  frame.appendChild(canvas);
  root.appendChild(frame);

  const ctx = canvas.getContext('2d');
  const blips = loadShopBlips(shops);
  let expanded = false;

  const syncCanvasSize = (): { w: number; h: number; dpr: number } => {
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth || (expanded ? 640 : 224);
    const h = canvas.clientHeight || (expanded ? 420 : 144);
    const targetW = Math.round(w * dpr);
    const targetH = Math.round(h * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    return { w, h, dpr };
  };

  const drawWorldGeometry = (c: CanvasRenderingContext2D): void => {
    // River channel (darker band)
    c.fillStyle = '#090909';
    c.fillRect(
      -map.worldHalfX - 40,
      map.river.z - map.river.width / 2,
      map.worldHalfX * 2 + 80,
      map.river.width
    );

    // Gray squares for buildings in the black zones
    c.fillStyle = '#2a2a2a';
    c.strokeStyle = '#3c3c3c';
    c.lineWidth = 0.4;
    for (const b of map.buildings) {
      c.fillRect(b.x - b.width / 2, b.z - b.depth / 2, b.width, b.depth);
      c.strokeRect(b.x - b.width / 2, b.z - b.depth / 2, b.width, b.depth);
    }

    // Dirt lanes & estate driveways
    c.fillStyle = '#525252';
    for (const gp of map.groundPatches) {
      if (gp.kind !== 'dirt' && gp.kind !== 'driveway') continue;
      c.fillRect(gp.x - gp.width / 2, gp.z - gp.depth / 2, gp.width, gp.depth);
    }

    // Road outlines + gray road surfaces
    c.fillStyle = '#3d3d3d';
    for (const r of map.roads) {
      const rw = (r.axis === 'x' ? r.length : r.width) + 1.2;
      const rd = (r.axis === 'x' ? r.width : r.length) + 1.2;
      c.fillRect(r.x - rw / 2, r.z - rd / 2, rw, rd);
    }

    c.fillStyle = '#8a8a8a';
    for (const r of map.roads) {
      const rw = r.axis === 'x' ? r.length : r.width;
      const rd = r.axis === 'x' ? r.width : r.length;
      c.fillRect(r.x - rw / 2, r.z - rd / 2, rw, rd);
    }

    // Bridges
    c.fillStyle = '#a3a3a3';
    for (const br of map.bridges) {
      c.fillRect(br.x - br.width / 2, br.z - br.length / 2, br.width, br.length);
    }
  };

  const drawShopBlips = (
    c: CanvasRenderingContext2D,
    counterRotateRad: number,
    iconWorldSize: number
  ): void => {
    for (const blip of blips) {
      if (!blip.ready) continue;
      c.save();
      c.translate(blip.shop.x, blip.shop.z);
      c.rotate(counterRotateRad);
      c.drawImage(
        blip.img,
        -iconWorldSize / 2,
        -iconWorldSize / 2,
        iconWorldSize,
        iconWorldSize
      );
      c.restore();
    }
  };

  return {
    toggleExpanded(): boolean {
      expanded = !expanded;
      frame.dataset.expanded = expanded ? 'true' : 'false';
      if (expanded) {
        unlockCameraCursor();
      }
      return expanded;
    },

    isExpanded(): boolean {
      return expanded;
    },

    render(player, camera) {
      if (!ctx) return;
      const { w, h, dpr } = syncCanvasSize();
      const cameraYaw = getCameraYaw(camera);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#121212';
      ctx.fillRect(0, 0, w, h);

      if (expanded) {
        // Full North-up city map overview
        const pad = 16;
        const scale = Math.min(
          (w - pad * 2) / (map.playableHalfX * 2),
          (h - pad * 2) / (map.playableHalfZ * 2)
        );
        ctx.save();
        ctx.translate(w / 2, h / 2);
        ctx.scale(scale, scale);

        drawWorldGeometry(ctx);
        drawShopBlips(ctx, 0, 12);

        // Player arrow in world coordinates
        ctx.save();
        ctx.translate(player.x, player.z);
        ctx.rotate(-player.heading);
        ctx.beginPath();
        ctx.moveTo(0, -5.2);
        ctx.lineTo(4.0, 4.4);
        ctx.lineTo(0, 2.2);
        ctx.lineTo(-4.0, 4.4);
        ctx.closePath();
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = '#101010';
        ctx.stroke();
        ctx.restore();

        ctx.restore();
        return;
      }

      // Compact right-side GTA radar
      const zoom = 2.0;
      const centerX = w / 2;
      const centerY = h * 0.6;

      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(cameraYaw);
      ctx.scale(zoom, zoom);
      ctx.translate(-player.x, -player.z);

      drawWorldGeometry(ctx);
      drawShopBlips(ctx, -cameraYaw, 7.5);

      ctx.restore();

      // Player arrow
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(cameraYaw - player.heading);
      ctx.beginPath();
      ctx.moveTo(0, -7);
      ctx.lineTo(5.5, 6);
      ctx.lineTo(0, 3);
      ctx.lineTo(-5.5, 6);
      ctx.closePath();
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = '#101010';
      ctx.stroke();
      ctx.restore();

      // North ('N') perimeter indicator
      const nAngle = cameraYaw - Math.PI / 2;
      const nx = Math.max(12, Math.min(w - 12, centerX + Math.cos(nAngle) * (w * 0.46)));
      const ny = Math.max(12, Math.min(h - 12, centerY + Math.sin(nAngle) * (h * 0.46)));
      ctx.beginPath();
      ctx.arc(nx, ny, 7.5, 0, Math.PI * 2);
      ctx.fillStyle = '#101010';
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = '#8a8a8a';
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('N', nx, ny + 0.5);
    },

    destroy() {
      frame.remove();
    },
  };
}
