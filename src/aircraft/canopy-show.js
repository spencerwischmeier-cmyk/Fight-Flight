// For looking at the canopies in the model viewer: the nine aircraft one behind another, 40 m apart (none gets into
// another's picture), each moved so that its pilot's head is at (0, 0, -40 * its place in the list). The game does
// not load this file. `canopyViews` in tools/canopyviews.mjs writes the cameras to go with it.
import * as THREE from 'three';
import { assembleAircraft } from './index.js';

export const NINE = ['sf26', 'vg31', 'bw52', 'tb12', 'dl9', 'st44', 'fs17', 'aj8', 'cj3'];
export function nose(ids = NINE, input = {}) {
  const all = new THREE.Group();
  ids.forEach((id, i) => {
    const a = assembleAircraft(id, { input: { gear: 0, ...input } }), h = a.userData.model.anchors.head;
    a.position.set(-h.x, -h.y, -h.z - 40 * i); all.add(a);
  });
  return all;
}
// The same, moved so that the end of the right-hand (or only) jet pipe is at that place.
export function tails(ids = NINE, input = {}) {
  const all = new THREE.Group();
  ids.forEach((id, i) => {
    const a = assembleAircraft(id, { input: { gear: 0, ...input } }), f = a.userData.model.anchors.flames[0];
    a.position.set(-f.x, -f.y, -f.z - 40 * i); all.add(a);
  });
  return all;
}
// The same in paint, one 40 m behind another, for {"ownMaterials":true}: list is [[id, scheme], ...]; heads at the zero point.
export async function painted(list, input = { gear: 0 }) {
  const { lookPreview } = await import('../jet.js'), { buildAircraft } = await import('./index.js'), all = new THREE.Group();
  for (const [i, [id, paint]] of list.entries()) { const g = await lookPreview(id, { paint, input }), h = buildAircraft(id).anchors.head; g.position.set(-h.x, -h.y, -h.z - 40 * i); all.add(g); }
  return all;
}
