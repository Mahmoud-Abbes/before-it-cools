import { createPlayerView } from './meshes';
import type { PlayerState } from './types';

export { createPlayerView, type PlayerView } from './meshes';
export type { PlayerState } from './types';

/** Creates the initial player scooter state at the given spawn point. */
export function createStarterPlayer(spawn: {
  x: number;
  y?: number;
  z: number;
  heading: number;
}): PlayerState {
  return {
    x: spawn.x,
    y: spawn.y ?? 0,
    z: spawn.z,
    heading: spawn.heading,
    speed: 0,
    steerAngle: 0,
    wheelSpin: 0,
    leanAngle: 0,
    pitchAngle: 0,
    bumpTimer: 0,
    time: 0,
  };
}

export { createPlayerView as createStarterPlayerView };
