// The wrecks of friends and named aces (src/ends.js, cutCraft), in plain Node: every one of the player's aircraft cut, far off and close: a fin and an engine of its own, nothing lost,
// nothing dear; and in the fight the close one takes the place of the far-off one, in the coat of whoever flew it.     node tools/acewrecktest.node.mjs [show]
import { IDS } from './ids.mjs';
import { FITS } from '../src/aircraft/fits.js';
import * as THREE from 'three';
import { buildAircraft } from '../src/aircraft/index.js';
import { middle } from '../src/friend-shape.js';
import { cutCraft, NOSE, RIGHT, LEFT, TAIL, FIN, ENGINE } from '../src/ends.js';
import { Combat } from '../src/combat.js';
import { Flight } from '../src/flight.js';
let fails = 0, passed = 0; const show = process.argv[2];
const check = (name, ok, extra = '') => { if (ok) passed++; else fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const run = g => { let r; do r = g.next(); while (!r.done); return r.value; }, FINLESS = ['bw52', 'vt70', 'dl9', 'hd90', 'tb12', 'cd33', 'lb09', 'pa60', 'hl12'];          // (flying wings, winglets, fins that stand on the wing and go with it, ring tails; the third lot say `finless: true` in fit-<id>.js)
const bad = [], rows = []; let slow = 0;
for (const id of IDS) {
  const model = buildAircraft(id, { plain: true }), g = run(middle(model)), whole = g.attributes.position.count / 3, A = model.anchors, t0 = performance.now(), S = cutCraft(g, A.flames?.length ? A.flames : [new THREE.Vector3(0, 0, 8)], 0.33), ms = performance.now() - t0; slow = Math.max(slow, ms);
  const P = S.geometry.attributes.position, Q = S.geometry.attributes.aPart, K = S.geometry.attributes.aTear, I = S.geometry.index, area = [0, 0, 0, 0, 0, 0], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); let was = 0, finTall = [9, -9], mixed = 0;
  const G = g.attributes.position; for (let i = 0; i < G.count; i += 3) { a.fromBufferAttribute(G, i); b.fromBufferAttribute(G, i + 1).sub(a); c.fromBufferAttribute(G, i + 2).sub(a); was += b.cross(c).length() / 2; }
  for (let i = 0; i < I.count; i += 3) { const [x, y, z] = [I.getX(i), I.getX(i + 1), I.getX(i + 2)], p = Q.getX(x); if (Q.getX(y) !== p || Q.getX(z) !== p) mixed++; if (K.getX(x) < 0 && K.getX(x) !== -0) continue; a.fromBufferAttribute(P, x); b.fromBufferAttribute(P, y).sub(a); c.fromBufferAttribute(P, z).sub(a); area[p] += b.cross(c).length() / 2; if (p === FIN) for (const v of [x, y, z]) finTall = [Math.min(finTall[0], P.getY(v)), Math.max(finTall[1], P.getY(v))]; }
  const kept = (area[NOSE] + area[RIGHT] + area[LEFT] + area[TAIL] + area[FIN]) / was, fine = Object.values(S.geometry.attributes).every(v => v.array.every(Number.isFinite));
  rows.push(`${id}: ${whole} to ${S.tris} triangles, ${ms.toFixed(0)} ms, skin kept ${kept.toFixed(3)}, fin ${S.has[FIN] ? `${(finTall[1] - finTall[0]).toFixed(1)} m tall from ${finTall[0].toFixed(2)}, ${area[FIN].toFixed(1)} m2` : 'none'}, wings ${area[RIGHT].toFixed(0)} and ${area[LEFT].toFixed(0)}`);
  if (!fine || mixed || kept < 0.985 || kept > 1.03 || S.tris > 5000 || !S.has[ENGINE] || !S.has[RIGHT] || !S.has[LEFT] || !S.has[FIN] && !(FINLESS.includes(id) || FITS[id]?.finless)) bad.push(rows.at(-1));
}
if (show) console.log(rows.join('\n'));
check(`all ${IDS.length} aircraft: five parts and an engine, all of the skin on one or another, at most 5,000 triangles`, !bad.length, bad.join('\n'));
{
  const flight = new Flight({ pitch: 0 }), world = { noise: null, cloudAt: () => 0, cloudBetween: () => 0 }, C = new Combat({ jet: { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() }, world, flight }); C.setEnabled(false);
  const e = C.spawnAce({ name: 'Mortar', aircraft: 'sf26', paint: '#6b1f1a' }), id = e.craft.id, key = '*' + id, M = C.friendMids, m = C.ends.mesh[key]; let laid = 1; const draw = () => C.ends.draw(false, laid += 2);
  for (let i = 0; i < 400 && C.ends.soon.length; i++) draw(); const rough = m.shape.tris; check('as soon as he is expected there is a broken shape of his aircraft', m.cut && rough > 100, `${rough} triangles`);
  M.mesh(e, id, e.pos); for (let i = 0; i < 9000 && M.job; i++) M.work(5);
  let frames = 0, most = 0; for (; frames < 900 && C.ends.rough.includes(key); frames++) { const t = performance.now(); draw(); most = Math.max(most, performance.now() - t); }
  check('once his close shape is made that is cut instead, a little a frame', m.shape.tris > rough && frames > 10, `${m.shape.tris} triangles, ${frames} steps, the longest ${most.toFixed(1)} ms`);
  C.ends.force = 'parts'; e.alive = false; C._fallStart(e, 'missile'); C.ends.take(e); C.ends.apart(e); draw(); const A = m.geometry.attributes;
  check('and he breaks up in his own coat, as an enemy, sooty', m.visible && Math.abs(A.aCoat.array[3] - e.tint.coat[3]) < 1e-6 && A.aCoat.array[0] === Math.fround(e.tint.coat[0]) && Math.abs(Math.abs(A.aStick.array[3] - 4) - 0.45) < 0.01);
}
console.log(`${passed} passed, ${fails} failed`); process.exit(fails ? 1 : 0);
