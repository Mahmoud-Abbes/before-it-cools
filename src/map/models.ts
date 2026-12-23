import type { Object3D } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/**
 * THE 3D MODELS
 * Every model is a ready-made file in public/models (free CC0 assets, see the README).
 * `await` at the top of this file means: files that import it wait until everything is loaded.
 */
const MODEL_NAMES = [
  'road_straight', 'road_corner', 'road_tsplit', 'road_junction', 'road_crossing',
  'building_A', 'building_B', 'building_C', 'building_D',
  'building_E', 'building_F', 'building_G', 'building_H',
  'house_A', 'house_B', 'windmill', 'wheat_field', 'fountain',
  'forest_A', 'forest_B', 'tree_A', 'tree_B', 'mountain_A', 'mountain_B', 'mountain_C',
  'streetlight', 'bench', 'bush', 'cloud',
  'car_taxi', 'car_sedan', 'car_police', 'car_stationwagon',
];

const loader = new GLTFLoader();
const models = new Map<string, Object3D>();

await Promise.all(
  MODEL_NAMES.map(async (name) => {
    const file = await loader.loadAsync(`${import.meta.env.BASE_URL}models/${name}.glb`);
    // Every part of the model gives and receives shadows.
    file.scene.traverse((part) => {
      part.castShadow = true;
      part.receiveShadow = true;
    });
    models.set(name, file.scene);
  })
);

/** Returns a new copy of a model, resized by `scale`. */
export function createModel(name: string, scale: number): Object3D {
  const model = models.get(name);
  if (!model) throw new Error(`Unknown model "${name}": add it to MODEL_NAMES`);

  const copy = model.clone();
  copy.scale.setScalar(scale);
  return copy;
}
