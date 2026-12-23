/** Mutable state of the starter player scooter & courier. */
export interface PlayerState {
  x: number;
  y: number;
  z: number;
  /** Radians. 0 faces -Z (north). */
  heading: number;
  speed: number;
  steerAngle: number;
  wheelSpin: number;
  leanAngle: number;
  pitchAngle: number;
  bumpTimer: number;
  time: number;
}
