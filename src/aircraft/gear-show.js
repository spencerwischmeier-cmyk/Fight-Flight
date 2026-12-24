// An aircraft standing on its wheels on a floor, with a plain missile under each rail: for the model viewer and for
// the gear checks (the JETS bot's; the game does not load this file).
//   node /home/claude/run/tools/modelshot.mjs <worktree> src/aircraft/gear-show.js:standing shots/x.png '{"args":["vg31"]}'
import * as THREE from 'three';
import { assembleAircraft, poseOf, anchorNow } from './index.js';

export const STORE = { drop: 0.35, radius: 0.09, length: 2.9 };        // how the LOOK bot hangs a missile under a rail
export function standing(id, opts = {}) {
  const input = { gear: 1, ...(opts.input ?? {}) }, group = assembleAircraft(id, { input }), m = group.userData.model;
  const pose = poseOf(m, input), box = m.size.box, y = m.anchors.gear[0]?.y ?? box.min.y - 1;
  if (opts.floor !== false) {
    const floor = new THREE.Mesh(new THREE.BoxGeometry(m.size.span + 1.5, 0.04, m.size.length + 1.5));
    floor.position.set(0, y - 0.02, (box.min.z + box.max.z) / 2); floor.name = 'floor'; group.add(floor);
  }
  if (opts.stores !== false) for (const r of m.anchors.rails) {
    const p = anchorNow(m, pose, r), s = new THREE.Mesh(new THREE.CylinderGeometry(STORE.radius, STORE.radius, STORE.length, 10));
    s.rotation.x = Math.PI / 2; s.position.set(p.x, p.y - STORE.drop, p.z + STORE.length * 0.3); s.name = 'store'; group.add(s);
  }
  return group;
}
