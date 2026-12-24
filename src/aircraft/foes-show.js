// For the model viewer only (nothing in the game imports this): the FOES bot's three aircraft side by side on one
// sheet, so one viewer run shows all of them.
//   node /home/claude/run/tools/modelshot.mjs <worktree> src/aircraft/foes-show.js:row shots/row.png '{"args":[{"input":{"pitch":1,"roll":1,"yaw":1,"brake":1,"flap":1}}]}'
import * as THREE from 'three';
import { assembleAircraft } from './index.js';

export function row(opts = {}) {
  const group = new THREE.Group();
  (opts.ids ?? ['fs17', 'aj8', 'cj3']).forEach((id, i, all) => {
    const a = assembleAircraft(id, opts);
    a.position.x = (i - (all.length - 1) / 2) * (opts.gap ?? 15.5);
    group.add(a);
  });
  return group;
}
// The same three one above the other, for close looks at noses or tails in a side or quarter view:
//   '{"args":[{}],"views":[[55,12],[-60,-10]],"zoom":1.7,"target":[0,0,-4.5],"w":1100,"h":1500,"cols":2}'
export function stack(opts = {}) {
  const group = new THREE.Group();
  (opts.ids ?? ['fs17', 'aj8', 'cj3']).forEach((id, i, all) => {
    const a = assembleAircraft(id, opts);
    a.position.y = ((all.length - 1) / 2 - i) * (opts.gap ?? 5.2);
    group.add(a);
  });
  return group;
}
// What hangs on the rails (stores.js), side by side, each under a short dark bar standing in for the rail:
//   '{"look":"clay","views":[[35,18],[90,0],[0,0],[-35,-25]],"cols":2}'
import { STORE_KINDS, buildStore } from './stores.js';
export function stores(opts = {}) {
  const group = new THREE.Group();
  STORE_KINDS.forEach((kind, i) => {
    const s = buildStore(kind), m = new THREE.Mesh(s.geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }));
    m.name = kind; m.position.x = (i - 1) * (opts.gap ?? 0.9);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.04, 1.6), new THREE.MeshStandardMaterial({ color: 0x303236 }));
    bar.name = 'rail'; bar.position.set(m.position.x, 0.02, 0);
    group.add(m, bar);
  });
  return group;
}
// The enemy's shapes in their own paint (vertex colours), side by side: '{"args":[{"kinds":["fighter","ace","drone"]}],"look":"clay"}'
import { buildEnemyShape } from '../enemy-shapes.js';
export function enemies(opts = {}) {
  const group = new THREE.Group(), kinds = opts.kinds ?? ['fighter', 'ace', 'drone'];
  kinds.forEach((kind, i) => {
    const m = new THREE.Mesh(buildEnemyShape(kind, !!opts.far), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.1 }));
    m.name = kind; m.position.x = (i - (kinds.length - 1) / 2) * (opts.gap ?? 13);
    group.add(m);
  });
  return group;
}
// An aircraft with a store hung at every rail anchor (what the drawing code does in the game), to see sizes and
// clearances: '{"args":["cj3",{"kinds":["short","long","pod"]}],"views":[[35,-14],[0,0],[90,0]]}'
import { buildAircraft } from './index.js';
export function armed(id = 'cj3', opts = {}) {
  const group = new THREE.Group(), rails = buildAircraft(id).anchors.rails, kinds = opts.kinds ?? ['short', 'long', 'pod'];
  group.add(assembleAircraft(id, opts));
  rails.forEach((p, i) => {
    const m = new THREE.Mesh(buildStore(kinds[(i >> 1) % kinds.length]).geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }));
    m.name = 'store' + i; m.position.copy(p);
    group.add(m);
  });
  return group;
}
