// What round 15 taught the shared aircraft code, on made-up shapes: a pusher's rings of blades, sweep by speed, a wing that is all one
// piece on a friend, four wheels on a beam, a belly fin that folds with the wheels, a small aircraft's larger sheet.   node tools/ringstest.node.mjs
import * as THREE from 'three';
import * as K from '../src/airframe-kit.js';
import { Inputs } from '../src/jet-mount.js';
import { bladeRing, ringUniforms, spinRings } from '../src/aircraft/rings.js';
import { onSheet, outlinesOnSheet } from '../src/aircraft/sheet.js';
import { lowestOf } from '../src/aircraft/gear.js';
let good = 0, bad = 0;
const ok = (c, what, more = '') => { if (c) good++; else { bad++; console.log('FAIL', what, more); } }, near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;
const fly = (speed, spool, more = {}) => ({ speed, spool, tune: {}, ...more });

// ---- the rings
{ const run = (speed, spool) => { const I = new Inputs(); for (let i = 0; i < 300; i++) I.update(1 / 60, fly(speed, spool)); const a = I.now.turn; I.update(1 / 60, fly(speed, spool)); return { rate: I.ring, step: I.now.turn - a }; };
  const stand = run(0, 0), start = run(0, 1), cruise = run(200, 0), full = run(200, 1);
  ok(near(stand.rate, 4, 0.1) && start.rate > 11 && cruise.rate > 13 && full.rate > cruise.rate + 4, 'slow standing, faster with the throttle, fast in flight', [stand, start, cruise, full].map(r => r.rate.toFixed(1)).join(' '));
  ok(near(full.step, full.rate / 60, 1e-6) && full.step < Math.PI * 2 / 8 / 2, 'a frame moves no blade of eight half way to the next (it would seem to turn back)', full.step.toFixed(3));
  const I = new Inputs(); let last = 0, back = 0; for (let i = 0; i < 9000; i++) { I.update(1 / 60, fly(200, 1)); if (I.now.turn < last) back++; last = I.now.turn; }
  ok(back >= 1 && last < Math.PI * 200, 'it starts again after whole turns, before the number grows coarse', `${back} ${last.toFixed(0)}`);
  const s = new Inputs(); s.now.turn = 2.5; s.ease(1 / 60, { ...s.want, turn: undefined }); ok(s.now.turn === 2.5, 'on show, where nobody turns them, they stay');
  const U = ringUniforms(), mats = { blur: {}, blade: {} }; ok(spinRings(U, mats, 4, 1) === 0 && mats.blur.visible === false && spinRings(U, mats, 18, 1) === 1 && mats.blur.visible === true && mats.blade.depthWrite === false, 'idling: blades and no blur; in flight: all blur'); }
for (const way of [1, -1]) {
  const { blades: b, blur } = bladeRing({ z: 6, n: 8, hub: 0.35, tip: 1.6, way }), P = b.attributes.position, N = b.attributes.normal, T = b.attributes.uv, I = b.index.array, v = [0, 1, 2].map(() => new THREE.Vector3()), e = new THREE.Vector3(); let vol = 0, r = 0, lead = 0;
  for (let i = 0; i < I.length; i += 3) { v.forEach((w, k) => w.fromBufferAttribute(P, I[i + k])); vol += v[0].dot(e.copy(v[1]).cross(v[2])) / 6; }
  for (let i = 0; i < P.count; i++) { r = Math.max(r, Math.hypot(P.getX(i), P.getY(i))); }
  // (seen from behind along -Z, +1 turns from +X toward +Y: the leading edge is on that side of the trailing one)
  for (let i = 0; i < P.count; i += 6) { const a = Math.atan2(P.getY(i), P.getX(i)), c = Math.atan2(P.getY(i + 5), P.getX(i + 5)); let d = a - c; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; if (d * way > 0) lead++; }
  ok(vol > 0.005 && near(r, 1.6, 0.03) && T.array.every(x => x >= 0 && x <= 1) && N.array.every(Number.isFinite), `blades ${way}: solid, facing outward, as long as asked`, `${vol.toFixed(4)} ${r.toFixed(2)}`);
  ok(lead > P.count / 6 * 0.95, `blades ${way}: the leading edge goes first`, `${lead} of ${P.count / 6}`);
  ok(I.length / 3 <= 1200 && blur.index.count / 3 <= 160 && blur.attributes.position.array.filter((x, i) => i % 3 === 2).every(z => z === 6), `blades ${way}: cheap, and the blur is one flat ring`, `${I.length / 3} ${blur.index.count / 3}`);
}
// ---- sweep by speed
{ const at = (speed, sweepAt) => { const I = new Inputs(); I.sweepAt = sweepAt; return I.update(0, fly(speed, 0)).sweep; };
  ok(at(180, [180, 420]) === 0 && at(420, [180, 420]) === 1 && near(at(300, [180, 420]), 0.5), 'an askew wing goes from straight at 180 to its full angle at 420');
  ok(at(180, null) === 0 && at(525, null) === 1, 'a swing wing keeps its own rule'); }
// ---- four wheels on a beam
{ const g = K.gearLeg({ top: [1.6, -0.6, 2], foot: [1.7, -2.1, 2], r: 0.36, w: 0.22, wheels: 4, base: 0.95, foot2: true });
  const z = g.contacts.map(c => c[2]); ok(g.contacts.length === 4 && near(Math.max(...z) - Math.min(...z), 0.95) && g.pairs.length === 2 && g.pairs.every((p, i) => near(p.at[2], 2 + (i ? 0.475 : -0.475)) && p.contacts.length === 2), 'two pairs, 0.95 m from axle to axle, each with its own tyres');
  const low = q => { q.computeBoundingBox(); return q.boundingBox.min.y; }; ok(g.pairs.every(p => near(low(p.tyre), -2.1, 0.01)) && low(g.foot) > -2.1, 'all four stand on the ground, and nothing else does'); }
// ---- a belly fin that folds with the wheels
{ const fin = new THREE.BoxGeometry(0.05, 1, 1).translate(0, -0.5, 0), shape = { finLowR: fin, hinges: { finLowR: { origin: [1, -0.5, 5], axis: [0, 0, 1] } }, drives: { finLowR: { gear: 1.4, max: 1.5, stays: true } }, anchors: {} };
  const folded = lowestOf(shape), out = lowestOf({ ...shape, drives: {} }); ok(near(out, -1.5, 0.01) && folded > -0.85, 'the legs are measured with it folded', `${out.toFixed(2)} ${folded.toFixed(2)}`); }
// ---- a small aircraft painted larger
{ const [u, v] = K.uvTop(1.2, -2), [p, q] = K.uvBottom(-1.2, 3), g = new THREE.BufferGeometry(); g.setAttribute('uv', new THREE.Float32BufferAttribute([u, v, p, q, 0.9, 0.98], 2)); onSheet(g, 1.6); onSheet(g, 1.6);
  const U = g.attributes.uv, a = K.uvTop(1.92, -3.2), b = K.uvBottom(-1.92, 4.8); ok(near(U.getX(0), a[0]) && near(U.getY(0), a[1]) && near(U.getX(1), b[0]) && near(U.getY(1), b[1]) && near(U.getX(2), 0.9), 'its skin lies 1.6 times as large on the sheet, once; flat patches stay');
  const P = { k: 1.6, fus: z => ({ w: 1 - z * 0.1 }), NOSE_Z: -4, TAIL_Z: 4, WING: [[1, 0], [2, 1], [1, 2]], mark: { x: 1, z: 2 }, more: [{ pts: [[1, 1]], w: 0.02 }], gun: [0.5, -2, -0.4] }, Q = outlinesOnSheet(P);
  ok(near(Q.WING[1][0], 3.2) && near(Q.fus(1.6).w, 0.9 * 1.6) && near(Q.mark.z, 3.2) && Q.gun[2] === -0.4 && Q.more[0].w === 0.02 && outlinesOnSheet(Q) === Q && P.WING[1][0] === 2, 'and so do its outlines, once, and the aircraft\'s own stay in metres'); }
// ---- a wing that is all one piece, with a flap on it, at a friend's speed: both go round together
{ const { carried, cruisePose } = await import('../src/aircraft/index.js'), box = new THREE.BoxGeometry(12, 0.1, 1), flap = new THREE.BoxGeometry(2, 0.05, 0.4), V = (...a) => new THREE.Vector3(...a);
  const wing = { name: 'wing', geo: box, by: { sweep: -1 }, max: 1.2, axis: V(0, 1, 0), rest: V(0, 1, 0), parent: null }, fl = { name: 'flapR', geo: flap, by: { flap: 0.4 }, max: 1, axis: V(1, 0, 0), rest: V(4, 1, 0.5), parent: 'wing' };
  const M = { sweepAt: [180, 420], movers: [wing, fl], moverByName: { wing, flapR: fl } }, pose = cruisePose(M), middle = r => { r.geo.computeBoundingBox(); return r.geo.boundingBox.getCenter(V()).add(r.at); };
  const c = middle(carried(M, fl, pose)), a = pose.wing, w = V(4, 0, 0.5).applyAxisAngle(V(0, 1, 0), a).add(V(0, 1, 0));
  ok(a < -0.2 && a > -0.5 && c.distanceTo(w) < 1e-6 && carried({ ...M, sweepAt: null }, fl, cruisePose({ ...M, sweepAt: null })).geo === flap, 'a friend\'s askew wing carries its flap; an ordinary one is left as it is', `${a.toFixed(2)} ${c.distanceTo(w).toFixed(3)}`); }
console.log(`rings and the rest: ${good} passed, ${bad} failed`);
process.exit(bad ? 1 : 0);
