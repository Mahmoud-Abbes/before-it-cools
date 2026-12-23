import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * SIMPLE SHAPES
 * Small helpers to build our own 3D models (rider, shops, villas) from boxes, balls and rods.
 * Positions and sizes are always [x, y, z], in meters.
 */
export type Vec3 = [x: number, y: number, z: number];

const materials = new Map<string, THREE.MeshStandardMaterial>();

/** Returns the paint of this color. The same color always gives the same material. */
export function paint(color: string, roughness = 0.85, glow = 0): THREE.MeshStandardMaterial {
  const key = `${color} ${roughness} ${glow}`;
  let material = materials.get(key);
  if (!material) {
    material = new THREE.MeshStandardMaterial({ color, roughness });
    material.side = THREE.DoubleSide;
    if (glow > 0) {
      material.emissive.set(color);
      material.emissiveIntensity = glow;
    }
    materials.set(key, material);
  }
  return material;
}

/** Makes a mesh from any geometry. `look` is a color or a material. */
export function shape(geometry: THREE.BufferGeometry, look: string | THREE.Material, position: Vec3 = [0, 0, 0]) {
  const mesh = new THREE.Mesh(geometry, typeof look === 'string' ? paint(look) : look);
  mesh.position.set(...position);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

export const box = (look: string | THREE.Material, size: Vec3, position: Vec3) =>
  shape(new THREE.BoxGeometry(...size), look, position);

/** A ball, or an egg when the 3 radiuses are different. */
export function ball(look: string | THREE.Material, radius: Vec3, position: Vec3) {
  // Small balls need fewer triangles: nobody sees the difference.
  const isSmall = Math.max(...radius) < 0.2;
  const mesh = shape(new THREE.SphereGeometry(1, isSmall ? 10 : 20, isSmall ? 6 : 14), look, position);
  mesh.scale.set(...radius);
  return mesh;
}

export const cylinder = (look: string | THREE.Material, top: number, bottom: number, height: number, position: Vec3, sides = 20) =>
  shape(new THREE.CylinderGeometry(top, bottom, height, sides), look, position);

/** A rod with round ends between two points: arms, legs, pipes, chains... */
export function rod(look: string | THREE.Material, from: Vec3, to: Vec3, radius: number) {
  const start = new THREE.Vector3(...from);
  const direction = new THREE.Vector3(...to).sub(start);
  const mesh = shape(new THREE.CapsuleGeometry(radius, direction.length(), radius < 0.05 ? 1 : 4, radius < 0.05 ? 6 : 12), look);
  mesh.position.copy(start).addScaledVector(direction, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  return mesh;
}

/** A pyramid roof with 4 sides. With topScale > 0 the top is cut flat. */
export function hipRoof(color: string, size: Vec3, position: Vec3, topScale = 0) {
  const geometry = new THREE.CylinderGeometry(topScale * Math.SQRT1_2, Math.SQRT1_2, 1, 4);
  geometry.rotateY(Math.PI / 4);
  const mesh = shape(geometry.toNonIndexed(), color, position);
  mesh.geometry.computeVertexNormals(); // sharp edges
  mesh.scale.set(...size);
  return mesh;
}

/** A triangle with thickness: the end of a roof with two slopes. */
export function gableRoof(color: string, size: Vec3, position: Vec3) {
  const triangle = new THREE.Shape([
    new THREE.Vector2(-0.5, 0), new THREE.Vector2(0.5, 0), new THREE.Vector2(0, 1),
  ]);
  const geometry = new THREE.ExtrudeGeometry(triangle, { depth: 1, bevelEnabled: false });
  geometry.translate(0, 0, -0.5);
  const mesh = shape(geometry, color, position);
  mesh.scale.set(...size);
  return mesh;
}

/**
 * Glues together all the parts that have the same material.
 * A house of 200 parts becomes 10 parts, which is much faster to draw.
 * Do not use it on parts that must move separately.
 */
export function merge(group: THREE.Object3D): THREE.Group {
  group.updateMatrixWorld(true);
  const toLocal = group.matrixWorld.clone().invert();
  const parts = new Map<THREE.Material, THREE.BufferGeometry[]>();

  group.traverse((part) => {
    if (!(part instanceof THREE.Mesh)) return;
    const geometry = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry.clone();
    geometry.applyMatrix4(toLocal.clone().multiply(part.matrixWorld));
    parts.set(part.material, [...(parts.get(part.material) ?? []), geometry]);
  });

  const result = new THREE.Group();
  for (const [material, geometries] of parts) result.add(shape(mergeGeometries(geometries), material));
  return result;
}
