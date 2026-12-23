import './style.css';
import {
  createStarterMapRenderer,
  mapData,
  sampleGroundHeight,
} from './ui/maps/starter-map/renderer';
import { SHOPS } from './ui/maps/starter-map/shops/shop-data';
import {
  createStarterPlayer,
  createStarterPlayerView,
} from './ui/players/starter-player/renderer';
import { createGameSession } from './ui/session';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const mapRenderer = createStarterMapRenderer(canvas);

createGameSession({
  canvas,
  map: {
    data: mapData,
    renderer: mapRenderer,
    sampleGroundHeight,
  },
  shops: SHOPS,
  player: {
    state: createStarterPlayer({
      ...mapData.spawn,
      y: sampleGroundHeight(mapData.spawn.x, mapData.spawn.z, mapData),
    }),
    view: createStarterPlayerView(mapRenderer.gl),
  },
});
