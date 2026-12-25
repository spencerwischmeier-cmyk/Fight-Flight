// For the model viewer only (nothing in the game imports this): the FOES bot's three aircraft side by side on one
// sheet, so one viewer run shows all of them.
//   node /home/claude/run/tools/modelshot.mjs <worktree> src/aircraft/foes-show.js:row shots/row.png '{"args":[{"input":{"pitch":1,"roll":1,"yaw":1,"brake":1,"flap":1}}]}'
import { buildFriendMid } from '../friend-shape.js';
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
// Every cockpit (cockpits.js) as its pilot sees it, the nine set far apart in a row, for the viewer's views from a place:
//   node tools/seatviews.mjs prints the options (a view from each eye); the tub is brightened so its shapes can be read.
import { cockpitFor } from './index.js';
export const SEAT_IDS = ['sf26', 'fs17', 'bw52', 'st44', 'vg31', 'aj8', 'dl9', 'tb12', 'cj3'], SEAT_GAP = 40;
export function seats(opts = {}) {
  const group = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), plain = new THREE.MeshStandardMaterial();
  (opts.ids ?? SEAT_IDS).forEach((id, i) => {
    const s = cockpitFor(id); if (!s) return;
    const g = new THREE.Group(); g.position.x = i * SEAT_GAP; group.add(g);
    const tub = s.tub.clone(), c = tub.attributes.color;
    for (let k = 0; k < c.array.length; k++) c.array[k] = Math.min(1, Math.sqrt(c.array[k]) * (opts.bright ?? 1.25));
    const put = (geo, name, m = plain) => { const mesh = new THREE.Mesh(geo, m); mesh.name = name; g.add(mesh); return mesh; };
    put(tub, 'tub', mat);
    const quad = q => { const geo = new THREE.BufferGeometry(), p = []; for (const k of [0, 1, 2, 0, 2, 3]) p.push(...q[k]); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.computeVertexNormals(); return geo; };
    for (const [name, q] of Object.entries(s.screens ?? {})) put(quad(q.map(p => [p[0], p[1], p[2] + 0.002])), name);
    for (const d of s.dials ?? []) { const m = put(new THREE.CircleGeometry(d.radius, 20), d.kind === 'attitude' ? 'attitude' : 'dial'); m.position.set(d.centre[0], d.centre[1], d.centre[2] + 0.003); }
    if (s.glass) { const q = s.glass.corners; for (let k = 0; k < 4; k++) { const a = q[k], b = q[(k + 1) % 4], w = 0.004; put(quad([[a[0] - w, a[1] - w, a[2]], [b[0] + w, b[1] - w, b[2]], [b[0] + w, b[1] + w, b[2]], [a[0] - w, a[1] + w, a[2]]]), 'hud'); } }
    for (const L of [s.stick, s.throttle]) if (L) { const a = new THREE.Vector3(...L.base), b = new THREE.Vector3(...L.top), m = put(new THREE.BoxGeometry(0.03, a.distanceTo(b), 0.03), 'lever'); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); }
    if (opts.frame) put(buildAircraft(id).parts.frame, 'outframe');
  });
  return group;
}

// The friends' middle versions side by side (src/friend-shape.js), in rows of three
//   modelshot.mjs <worktree> src/aircraft/foes-show.js:friends shots/x.png '{"args":[["sf26","vg31"]]}'
export function friends(ids = ['sf26', 'dl9', 'st44', 'cj3', 'tb12', 'aj8', 'vg31', 'fs17', 'bw52']) {
  const group = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.2 });
  ids.forEach((id, i) => { const m = new THREE.Mesh(buildFriendMid(id), mat); m.name = id; m.position.set((i % 3 - 1) * 19, 0, (Math.floor(i / 3) - 1) * 26); group.add(m); });
  return group;
}
