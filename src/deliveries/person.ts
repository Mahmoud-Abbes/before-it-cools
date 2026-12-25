import * as THREE from 'three';
import { ball, box, cylinder, merge, paint, rod } from '../shapes';

/**
 * THE PERSON AT THE DOOR
 * Built from simple shapes, like the rider. The feet are at height 0 and the face looks at +z.
 */
const SKIN = paint('#f2b48a');
const HAIR = paint('#4a2a18');
const EYES = paint('#1d1b22', 0.3);
const TROUSERS = paint('#37475e');
const SHOES = paint('#23232b', 0.6);
const CARDBOARD = '#d29a5b';
const TAPE = '#f0dcb0';

/** With a package: both hands hold it in front of the body. Without: the arms are down. */
export function createPerson(shirtColor: string, hasPackage: boolean): THREE.Group {
  const parts = new THREE.Group();

  parts.add(
    ball(shirtColor, [0.25, 0.34, 0.17], [0, 1.2, 0]), // chest
    cylinder(shirtColor, 0.22, 0.2, 0.35, [0, 1, 0]),
    cylinder(SKIN, 0.07, 0.08, 0.14, [0, 1.53, 0]), // neck
    ball(SKIN, [0.18, 0.21, 0.19], [0, 1.74, 0]), // head
    ball(HAIR, [0.195, 0.16, 0.2], [0, 1.85, -0.035]),
    ball(SKIN, [0.025, 0.03, 0.03], [0, 1.72, 0.19]) // nose
  );

  for (const side of [-1, 1]) {
    parts.add(
      rod(TROUSERS, [side * 0.1, 0.88, 0], [side * 0.12, 0.16, 0], 0.09),
      ball(SHOES, [0.08, 0.07, 0.15], [side * 0.12, 0.07, 0.05]),
      ball(EYES, [0.02, 0.03, 0.015], [side * 0.07, 1.76, 0.178])
    );

    // Arm: shoulder, elbow, hand.
    const shoulder: [number, number, number] = [side * 0.24, 1.37, 0];
    const elbow: [number, number, number] = hasPackage ? [side * 0.33, 1.08, 0.08] : [side * 0.33, 1.1, 0];
    const hand: [number, number, number] = hasPackage ? [side * 0.27, 1.02, 0.36] : [side * 0.34, 0.84, 0.06];
    parts.add(rod(shirtColor, shoulder, elbow, 0.07), rod(SKIN, elbow, hand, 0.055), ball(SKIN, [0.07, 0.07, 0.07], hand));
  }

  if (hasPackage) {
    parts.add(box(CARDBOARD, [0.46, 0.34, 0.36], [0, 1.09, 0.4]), box(TAPE, [0.08, 0.35, 0.37], [0, 1.09, 0.4]));
  }

  // The materials are shared with the rider and the city. Copy them, so only this person can fade out.
  const person = merge(parts);
  for (const part of person.children as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>[]) {
    part.material = part.material.clone();
    part.material.transparent = true;
    part.material.side = THREE.FrontSide;
  }
  return person;
}

/** 1 = normal, 0 = invisible. */
export function setOpacity(person: THREE.Group, opacity: number): void {
  for (const part of person.children as THREE.Mesh<THREE.BufferGeometry, THREE.Material>[]) {
    part.material.opacity = opacity;
  }
}
