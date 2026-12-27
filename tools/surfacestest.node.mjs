// Every aircraft (or those named: ID=cd33 or on the command line): every surface that answers the stick moves the right way, far enough to be seen, and the joins
// between wing and body hold together. Plain Node, no page.
//   node tools/surfacestest.node.mjs            (--list prints how far each surface moves)
import * as THREE from 'three';
import * as K from '../src/airframe-kit.js';
import { buildAircraft, poseOf } from '../src/aircraft/index.js';

let failed = 0, passed = 0;
const list = process.argv.includes('--list');
const ok = (cond, what) => { if (cond) passed++; else { failed++; console.log('FAIL ' + what); } };
import { IDS } from './ids.mjs';

// how far the back edge of a mover goes for an input, in metres, and its middle at rest
function moves(m, v, input) {
  const p = v.geo.attributes.position, q = new THREE.Quaternion().setFromAxisAngle(v.axis, poseOf(m, input)[v.name]), a = new THREE.Vector3(), d = new THREE.Vector3(), at = new THREE.Vector3();
  let zMax = -Infinity, n = 0, most = 0;
  for (let i = 0; i < p.count; i++) zMax = Math.max(zMax, p.getZ(i));
  for (let i = 0; i < p.count; i++) { if (p.getZ(i) < zMax - 0.35) continue; a.fromBufferAttribute(p, i); at.add(a); const r = a.clone(); d.sub(a).add(a.applyQuaternion(q)); most = Math.max(most, r.distanceTo(a)); n++; }
  return { most, d: d.multiplyScalar(1 / n), at: at.multiplyScalar(1 / n).add(v.rest) };
}
for (const id of IDS) {
  const m = buildAircraft(id), stick = m.movers.filter(v => ['pitch', 'roll', 'yaw', 'brake'].some(k => v.by[k]) && !v.by.gear);
  const most = { pitch: 0, roll: 0, yaw: 0, brake: 0 };
  for (const v of stick) for (const k of Object.keys(most)) {
    if (!v.by[k]) continue;
    const { d, at, most: far } = moves(m, v, { [k]: 1 });      // (far: the corner that goes furthest, for a narrow wing's flap is all back edge)
    most[k] = Math.max(most[k], far);
    if (list) console.log(`${id} ${k.padEnd(5)} ${v.name.padEnd(15)} ${far.toFixed(2)} m  (${d.x.toFixed(2)} ${d.y.toFixed(2)} ${d.z.toFixed(2)})`);
    const small = /slat/.test(v.name) || (k === 'pitch' && /flap/.test(v.name));      // (manoeuvre droop: the front of the wing down with the stick back, and no elevator)
    const fore = /foreplane/.test(v.name);                                              // (ahead of the wing it is the front edge that must come up, so its back edge goes down)
    if (k === 'pitch' && fore) ok(d.y < -0.03, `${id}: stick back lowers the back edge of ${v.name} (${d.y.toFixed(2)})`);
    else if (k === 'pitch' && !small) ok(d.y > 0.03, `${id}: stick back lifts the back edge of ${v.name} (${d.y.toFixed(2)})`);
    if (k === 'roll' && far === 0 && Array.isArray(v.by.roll)) continue;      // (a spoiler: it comes up on the side rolled into, and only there)
    if (k === 'roll') ok(d.y * Math.sign(at.x) > 0.02, `${id}: stick right lifts what is on the right and lowers what is on the left: ${v.name} (${d.y.toFixed(2)})`);
    if (k === 'yaw' && !/split/.test(v.name)) ok(d.x > 0.03, `${id}: yaw right swings ${v.name} to the right (${d.x.toFixed(2)})`);
  }
  for (const k of ['pitch', 'roll', 'yaw']) ok(most[k] > 0.12, `${id}: something is seen to move for ${k} (${most[k].toFixed(2)} m)`);
  // the lift a pull and a roll make must not cancel: both sides together, and against each other
  // (an aircraft with nothing behind its wing for it pitches by its foreplanes alone: there a pull is their back edges going down)
  const canard = !stick.some(v => v.by.pitch && !/slat|flap|foreplane/.test(v.name));
  const sum = input => stick.filter(v => !(canard ? /slat|split|spoiler/ : /slat|split|spoiler|foreplane/).test(v.name)).reduce((s, v) => { const r = moves(m, v, input); if (canard && v.by.pitch && /foreplane/.test(v.name)) r.d.negate(); s.y += r.d.y; s.roll += r.d.y * Math.sign(r.at.x); return s; }, { y: 0, roll: 0 });
  const pull = sum({ pitch: 1 }), roll = sum({ roll: 1 });
  ok(pull.y > 0.15 && Math.abs(pull.roll) < 1e-3, `${id}: a pull is the same on both sides`);
  ok(roll.roll > 0.15 && Math.abs(roll.y) < 0.02, `${id}: a roll is equal and opposite`);
}

// ---- the soft joins: on a plain body and a plain wing, where the right answer is known
{
  const body = K.makeBody([[-6, 0.9, 0.7, -0.7, 0, 2, 0.5], [0, 0.9, 0.7, -0.7, 0, 2, 0.5], [6, 0.9, 0.7, -0.7, 0, 2, 0.5]], null, [2, 0.5]);
  const at = x => ({ le: [x, 0.1, -2], te: [x, 0.1, 2], t: 0.2, s: x }), uv = () => [0.5, 0.5];
  const made = K.fillet({ body, at, normal: [0, 1, 0], from: 0.3, r: 0.25, out: 0.3, uvUp: uv, uvDown: uv });
  ok(made.length === 2, 'a wing through a tube gets a join above and one below');
  for (const [i, g] of made.entries()) {
    const p = g.attributes.position, n = g.attributes.normal, I = g.index.array, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), e = new THREE.Vector3();
    let wrong = 0, sunk = 0, bad = 0;
    for (let k = 0; k < I.length; k += 3) {
      a.fromBufferAttribute(p, I[k]); b.fromBufferAttribute(p, I[k + 1]).sub(a); c.fromBufferAttribute(p, I[k + 2]).sub(a); e.crossVectors(b, c);
      if (e.length() > 1e-5 && e.dot(a.fromBufferAttribute(n, I[k])) < 0) wrong++;
    }
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k), y = p.getY(k), z = p.getZ(k), t = K.halfThick(at(1), (z + 2) / 4);
      if (x < 0.9 && y < body.topY(z, x) - 2e-3 && y > body.bottomY(z, x) + 2e-3) sunk++;
      if (Math.abs(y - 0.1) < t - (k % 5 === 4 ? 5e-3 : 2e-3) && z > -1.95 && z < 1.95) sunk++;      // (its outer rim alone, the last of each five, lies 4 mm in the wing, on purpose: over it there was a slit, round 20)
      if (Math.abs(Math.hypot(n.getX(k), n.getY(k), n.getZ(k)) - 1) > 1e-3) bad++;
    }
    ok(!wrong, `join ${i}: every triangle faces out (${wrong})`); ok(!sunk, `join ${i}: no point of it is under either skin (${sunk})`); ok(!bad, `join ${i}: its normals are whole`);
  }
  // the edge on the body looks the way the body does there, so no line is seen
  const g = made[0], n = g.attributes.normal, p = g.attributes.position, M = 5, mid = Math.floor(p.count / M / 2) * M, ang = Math.atan2(p.getY(mid) / 0.7, p.getX(mid) / 0.9), want = K.bodyNormal(body, p.getZ(mid), ang);
  ok(n.getX(mid) * want[0] + n.getY(mid) * want[1] + n.getZ(mid) * want[2] > 0.999, 'the join takes over the body\'s own light at its edge');
}
// ---- a right-hand intake's plate and its left-hand twin are mirror images, and stay by the mouth
{
  const body = K.makeBody([[-6, 1.1, 0.6, -0.7, 0, 2.6, 0.9], [0, 1.5, 0.7, -0.8, 0, 2.6, 0.9], [6, 1.5, 0.7, -0.8, 0, 2.6, 0.9]]), uv = () => [0.5, 0.5];
  const box = sign => { const g = K.merge(Object.values(K.splitter({ sign, centre: [1.22, 0.22], half: [0.4, 0.34], rakeFrom: [0.85, 0.5], rake: [0.7, 0.2], body, lip: -3.2, uv })).flat()); g.computeBoundingBox(); return g.boundingBox; };
  const R = box(1), L = box(-1);
  ok(R.min.x > 0.6 && R.max.x < 1.9, `a shoulder intake's plate stays on its own side (${R.min.x.toFixed(2)} to ${R.max.x.toFixed(2)})`);
  ok(Math.abs(R.min.x + L.max.x) < 1e-6 && Math.abs(R.max.x + L.min.x) < 1e-6 && Math.abs(R.min.y - L.min.y) < 1e-6, 'and the left one is its mirror image');
}
console.log(`surfaces: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
