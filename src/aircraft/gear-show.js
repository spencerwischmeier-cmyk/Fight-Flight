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

// One aircraft with its gear going up, for the viewer looking from the right side (views [[90, 0]]): along the top
// its side four times over, at gear 0.8, 0.6, 0.4 and 0.2 (nose to the right); underneath, the same four turned
// belly to the camera and the light, as seen from below and ahead (that row is upside down: the sky is at the foot).
//   node /home/claude/run/tools/modelshot.mjs <worktree> src/aircraft/gear-show.js:goingUp shots/up.png '{"args":["dl9"],"views":[[90,0]],"w":3800,"h":1100,"cols":1}'
export function goingUp(id, opts = {}) {
  const all = new THREE.Group(), stages = opts.stages ?? [0.8, 0.6, 0.4, 0.2];
  stages.forEach((gear, i) => {
    for (const below of [false, true]) {
      const a = standing(id, { floor: false, stores: opts.stores !== false, input: { gear } }), m = a.userData.model, box = m.size.box;
      const step = Math.max(m.size.length, m.size.span * 0.9) + 1, yaw = new THREE.Group(), tip = new THREE.Group();
      a.position.set(0, -(box.min.y + box.max.y) / 2, -(box.min.z + box.max.z) / 2);                 // (turned about its own middle)
      yaw.add(a); tip.add(yaw); all.add(tip);
      if (below) { yaw.rotation.y = -(opts.yaw ?? 55) * Math.PI / 180; tip.rotation.z = (180 - (opts.tilt ?? 50)) * Math.PI / 180; }
      tip.position.set(0, below ? -(m.size.height / 2 + m.size.span * 0.45 + 1) : 0, -i * step);
    }
  });
  return all;
}

// Several aircraft in a row, wing tip to wing tip with their noses in line, for looking down through every canopy
// at once in the viewer (views from above, a wide picture).
export function row(...ids) {
  const all = new THREE.Group();
  let x = 0;
  for (const id of ids) {
    const a = assembleAircraft(id, { input: { gear: 0 } }), m = a.userData.model;
    a.position.set(x + m.size.span / 2, 0, -m.size.box.min.z); all.add(a);
    x += m.size.span + 0.5;
  }
  return all;
}
