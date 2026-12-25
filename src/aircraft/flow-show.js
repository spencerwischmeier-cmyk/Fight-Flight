// For looking at whole aircraft in the model viewer: the nine one behind another, 60 m apart, each with the middle of
// its box at (0, 0, -60 * its place in the list), its surfaces turned for `input`. The game does not load this file.
// `tools/flowviews.mjs` writes the cameras to go with it.
import * as THREE from 'three';
import { assembleAircraft } from './index.js';

export const NINE = ['sf26', 'vg31', 'bw52', 'tb12', 'dl9', 'st44', 'fs17', 'aj8', 'cj3'];
export function whole(ids = NINE, input = {}) {
  const all = new THREE.Group();
  ids.forEach((id, i) => {
    const a = assembleAircraft(id, { input: { gear: 0, ...input } }), c = a.userData.model.size.box.getCenter(new THREE.Vector3());
    a.position.set(-c.x, -c.y, -c.z - 60 * i); all.add(a);
  });
  return all;
}
