// What an aircraft needs for a ship's deck (the DETAIL bot's, round 13): the hook under its tail, and the bar on its nose
// leg that the catapult pulls. src/aircraft/gear.js adds both to every aircraft that has a line in HOOKS.
//   hook      a banded shank on a pivot in the belly, driven by the input `hook` (flight.hook: 0 up, 1 trailing). Up, it
//             lies inside the skin over a dark slot and is not drawn at all; down, its claw is just off the deck with
//             the aircraft on its wheels, and so hangs half a metre under them with the nose up on the way in.
//   launchBar on the nose leg's foot, up against the leg until the input `bar` (flight.bar) lets it down to the deck.
//             `squat` (flight.squat) pushes the foot up its leg by SQUAT metres (the aircraft's nose comes down).
import * as THREE from 'three';
import { addFits } from './fits.js';
import * as K from '../airframe-kit.js';

// z: where its pivot is, len: pivot to claw (metres). The belly there must be plain skin: behind every bay and
// ahead of the pipes. (Printed by tools/hooktest.node.mjs: how far each one turns to reach the deck.)
export const HOOKS = {
  sf26: { z: 5.4, len: 1.8 }, vg31: { z: 5.4, len: 1.8 }, bw52: { z: 2.2, len: 1.5 }, tb12: { z: 0.85, len: 1.15 }, dl9: { z: 3.45, len: 1.5 },
  st44: { z: 5.2, len: 1.8 }, fs17: { z: 5.4, len: 1.8 }, aj8: { z: 4.5, len: 1.6 }, cj3: { z: 4.4, len: 1.6 }, vt70: { z: 5.45, len: 1.85 },
};
addFits(HOOKS, 'hook');
export const SQUAT = 0.15;                  // how far the nose leg gives on the catapult, in metres
export const OVER_DECK = 0.02;              // the claw's height over the deck with the wheels on it and the hook down
const PALE = [0.795, 0.975], BLACK = [0.985, 0.985], METAL = [0.855, 0.975];      // (flat patches of the paint sheet)
const BANDS = 5;

// a flat outline in the plane x = 0 (points [y, z], counter-clockwise seen from the right), made `wide` metres thick
function plate(points, wide) {
  const pos = [], nor = [], uv = [], idx = [], n = points.length, add = (x, p, N) => { pos.push(x, p[0], p[1]); nor.push(...N); uv.push(...METAL); return pos.length / 3 - 1; };
  const area = points.reduce((s, p, i) => { const q = points[(i + 1) % n]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), pts = area > 0 ? points : [...points].reverse();
  for (let i = 0; i < n; i++) {
    const p = pts[i], q = pts[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]), N = [0, (q[1] - p[1]) / l, -(q[0] - p[0]) / l];
    const a = add(-wide / 2, p, N), b = add(wide / 2, p, N), c = add(wide / 2, q, N), d = add(-wide / 2, q, N);
    idx.push(a, c, b, a, d, c);
  }
  const faces = THREE.ShapeUtils.triangulateShape(pts.map(p => new THREE.Vector2(p[0], p[1])), []);
  for (const s of [1, -1]) { const at = pts.map(p => add(s * wide / 2, p, [s, 0, 0])); for (const [a, b, c] of faces) { if (s > 0) idx.push(at[a], at[b], at[c]); else idx.push(at[a], at[c], at[b]); } }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}

// The hook: { moving, hinge, turn, bite, slot }. `skinY(x, z)` is the belly, `ground` where the wheels meet the deck.
// (`x`: a hook under each of two hulls, that far out; both are one piece and turn as one: the or66)
export function tailHook({ x = 0, skinY, ...own }) {
  if (!x) return oneHook({ skinY, ...own });
  const h = oneHook({ skinY: (u, w) => skinY(u + x, w), ...own }), both = g => { const c = g.clone(); g.translate(x, 0, 0); c.translate(-x, 0, 0); return K.merge([g, c]); };
  return { ...h, moving: both(h.moving), slot: both(h.slot) };
}
function oneHook({ z, len, skinY, ground, slot = 0.066 }) {
  const P = [0, skinY(0, z) + 0.06, z], T = [0, skinY(0, z + len) + 0.17, z + len], L = Math.hypot(T[1] - P[1], len), d = [0, (T[1] - P[1]) / L, len / L], n = [0, -d[2], d[1]];      // (d along the shank, n square to it, downward)
  const at = (a, b = 0) => [0, P[1] + d[1] * a + n[1] * b, P[2] + d[2] * a + n[2] * b], pieces = [];
  pieces.push(K.flat(K.rod([-0.1, P[1], P[2]], [0.1, P[1] + 1e-3, P[2]], 0.05, 6), ...METAL));
  for (let i = 0; i < BANDS; i++) pieces.push(K.flat(K.rod(at(K.lerp(0.02, L - 0.1, i / BANDS)), at(K.lerp(0.02, L - 0.1, (i + 1) / BANDS)), K.lerp(0.046, 0.036, i / (BANDS - 1)), 6, i > 0 && i < BANDS - 1), ...(i % 2 ? BLACK : PALE)));
  // the claw: a shoe on the shank's end, curling down and forward again round the wire
  const claw = [[-0.14, -0.035], [0.04, -0.035], [0.09, 0.01], [0.075, 0.105], [0.0, 0.13], [-0.06, 0.105], [-0.02, 0.075], [0.005, 0.04], [-0.14, 0.035]].map(([a, b]) => at(L + a, b).slice(1));
  pieces.push(plate(claw, 0.1));
  // how far it turns for the claw to come down to the deck
  const low = t => Math.min(...claw.map(([y, w]) => P[1] + (y - P[1]) * Math.cos(t) - (w - P[2]) * Math.sin(t)));
  let a = 0, b = 80 * K.DEG; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (low(m) > ground + OVER_DECK) a = m; else b = m; }
  const s = K.swing(pieces, P, [1, 0, 0]);
  // the slot it lies in: a dark strip on the belly, `slot` metres either side of the middle, its ends drawn in round (it was a black ruler, and where the belly curves it dipped into the skin)
  const edge = s => [0, 0.05, 0.34, 0.66, 0.95, 1].map((t, i) => { const w = K.lerp(z - 0.08, z + len + 0.12, t), x = s * slot * (i % 5 ? 1 : 0.4); return [x, skinY(x, w), w]; });
  const [y, w] = [claw[7][0] - P[1], claw[7][1] - P[2]], bite = [0, P[1] + y * Math.cos(a) - w * Math.sin(a), P[2] + y * Math.sin(a) + w * Math.cos(a)];      // (the claw's throat, down)
  return { moving: s.moving, hinge: s.hinge, turn: a, bite, slot: K.strip(edge(-1), edge(1), [0, -1, 0], () => [0.665, 0.975], 0.012) };
}

// The bar on the nose leg's foot, built hanging DOWN to the deck: { pieces, pivot, up } (up: the angle about +X that lays it
// against the leg). `C` is the middle of the axle, `end` where the leg ends, r and w the tyre, `fork`: one wheel in a fork.
export function launchBar({ C, r, w, fork }) {
  const X = C[0], ground = C[1] - r, pivot = fork ? [X, C[1], C[2]] : [X, C[1] + 0.09, C[2] - 0.05], len = fork ? r + 0.27 : 0.6, drop = pivot[1] - ground - 0.07, run = Math.sqrt(len * len - drop * drop);
  const tip = [X, pivot[1] - drop, pivot[2] - run], on = (k, x = 0) => [pivot[0] + x, K.lerp(pivot[1], tip[1], k), K.lerp(pivot[2], tip[2], k)], pieces = [];
  if (fork) { const fx = w / 2 + 0.085, k = (r + 0.07) / len; for (const s of [-1, 1]) pieces.push(K.bar(on(0, s * fx), on(k, s * fx * 0.9), 0.025, 0.05)); pieces.push(K.bar(on(k, -fx), on(k, fx).map((v, i) => (i === 1 ? v + 1e-3 : v)), 0.05, 0.04), K.bar(on(k), tip, 0.05, 0.03)); }
  else pieces.push(K.bar(pivot, tip, 0.055, 0.035));
  pieces.push(K.bar([X - 0.075, tip[1], tip[2]], [X + 0.075, tip[1] + 1e-3, tip[2]], 0.05, 0.05));                        // the head the shuttle takes
  const down = Math.asin(drop / len);                       // (up, it lies as near the leg as a quarter turn takes it)
  return { pieces, pivot, up: Math.min(62 * K.DEG + down, 88 * K.DEG) };
}

// The aircraft leans on its shortened nose leg: `group` (already where the flight has it) turned about where the main wheels
// stand, so that all its wheels stay on the deck. `gear`: anchors.gear, `k`: how far the leg has given, 0 to 1.
const _m = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion(), ACROSS = new THREE.Vector3(1, 0, 0);
export function leanOnNose(group, gear, k) {
  if (gear.length < 3) return;
  let front = gear[0], back = gear[0];
  for (const p of gear) { if (p.z < front.z) front = p; if (p.z > back.z) back = p; }
  _m.set(0, back.y, back.z);
  group.position.add(_w.copy(_m).applyQuaternion(group.quaternion));
  group.quaternion.multiply(_q.setFromAxisAngle(ACROSS, -Math.asin(SQUAT * k / (back.z - front.z))));
  group.position.sub(_w.copy(_m).applyQuaternion(group.quaternion));
}
