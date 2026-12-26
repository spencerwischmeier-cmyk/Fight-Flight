// The shapes round 13 added to the aircraft, on their own: tips, fences, slot exhausts, plain pipes, flat windscreens.
//   node tools/tipstest.node.mjs
import * as K from '../src/airframe-kit.js';
import { fence, tipped, tipSpans } from '../src/aircraft/tips.js';
import { boxed } from '../src/aircraft/slot.js';
import { KINDS, petalled, plainPipe } from '../src/aircraft/pipes.js';
import { plate, scoop, vents } from '../src/aircraft/vents.js';
import * as THREE from 'three';
import { buildAircraft, poseOf } from '../src/aircraft/index.js';
let good = 0, bad = 0;
const ok = (c, what, more = '') => { if (c) good++; else { bad++; console.log('FAIL', what, more); } };
const fine = g => ['position', 'normal', 'uv'].every(n => g.attributes[n].array.every(Number.isFinite));
const tris = list => list.reduce((s, g) => s + g.index.count / 3, 0);
// ---- a tip: untouched inside the run, gone back by just so much at the end, and never back out again on the way
const at = x => ({ le: [x, 0, x * 0.5], te: [x, 0, 3], t: 0.1, s: x });
for (const round of [true, false]) {
  const w = tipped(at, 4, { run: 0.5, lead: 0.4, trail: 0.2, round }), S = tipSpans(4, 0.5, round).map(w), name = round ? 'round' : 'straight';
  ok(JSON.stringify(w(3.4)) === JSON.stringify(at(3.4)), `${name}: nothing changes inside the run`);
  ok(Math.abs(S.at(-1).le[2] - 2.4) < 1e-9 && Math.abs(S.at(-1).te[2] - 2.8) < 1e-9, `${name}: the corners go back by lead and trail`, `${S.at(-1).le[2]} ${S.at(-1).te[2]}`);
  ok(S.every((st, i) => !i || (K.chordOf(st) < K.chordOf(S[i - 1]) && st.t <= S[i - 1].t && st.t > 0.01)), `${name}: chord and thickness only shrink`);
  ok(S[0].s === 3.5 && S.at(-1).s === 4, `${name}: the span stays`);
}
{ const g = fence({ at, s: 2, uv: K.uvTop }), P = g.attributes.position; let low = 9, high = -9; for (let i = 0; i < P.count; i++) { low = Math.min(low, P.getY(i)); high = Math.max(high, P.getY(i)); } ok(fine(g) && low < 0 && high > 0.1 && high < 0.17, 'a fence stands on the wing and starts under its skin', `${low.toFixed(3)} to ${high.toFixed(3)}`); }
// ---- pipes
const PIPE = { x: 0.7, y: 0.1, start: 4, exit: 5, r0: 0.5, r1: 0.4 };
{ const a = K.nozzle({ ...PIPE, pipeEnd: 3 }), r = g => { const P = g.attributes.position; let w = 0, h = 0; for (let i = 0; i < P.count; i++) { w = Math.max(w, Math.abs(P.getX(i) - 0.7)); h = Math.max(h, Math.abs(P.getY(i) - 0.1)); } return [w, h]; }, [w0] = r(a.shell[0]);
  boxed(a.shell, 0.7, 0.1, { wide: 1.1, flat: 0.35 }); const [w, h] = r(a.shell[0]), N = a.shell[0].attributes.normal; let l = 0; for (let i = 0; i < N.count; i++) l = Math.max(l, Math.abs(Math.hypot(N.getX(i), N.getY(i), N.getZ(i)) - 1));
  ok(a.shell.every(fine) && Math.abs(w - 1.1 * w0) < 0.02 && Math.abs(h - 0.35 * w0) < 0.02 && l < 1e-5, 'a boxed pipe is as wide and as high as asked, with true normals', `${w.toFixed(3)} ${h.toFixed(3)}`); }
{ const k = K.nozzle({ ...PIPE, pipeEnd: 3, inner: false }), was = tris(k.shell), p = plainPipe(k, PIPE); ok(p.shell.every(fine) && tris(p.shell) < 0.8 * was, 'a plain pipe has fewer triangles than one with petals', `${tris(p.shell)} of ${was}`); }
for (const kind in KINDS) { const k = K.nozzle({ ...PIPE, pipeEnd: 3 }), was = tris(k.shell), p = petalled(k, { ...PIPE, kind }); let far = 0, wide = 0; for (const g of p.shell) { const P = g.attributes.position; for (let i = 0; i < P.count; i++) { far = Math.max(far, P.getZ(i)); wide = Math.max(wide, Math.hypot(P.getX(i) - 0.7, P.getY(i) - 0.1)); } }
  ok(p.shell.every(fine) && tris(p.shell) <= was && far <= PIPE.exit + 1e-6 && far > PIPE.exit - 0.01 && wide < 0.54, `${kind} petals: whole, no dearer than the kit's, no longer and no wider`, `${tris(p.shell)} of ${was}, ${far.toFixed(3)}, ${wide.toFixed(3)}`); }
// ---- vents, scoops, armour, on a plain round body
{ const B = K.makeBody([[-3, 1, 1, -1, 0, 2, 0.5], [0, 1, 1, -1, 0, 2, 0.5], [3, 1, 1, -1, 0, 2, 0.5]], null, [2, 0.5]), V = { x0: 0.2, x1: 0.6, z: 0, n: 5, skinY: B.topY };
  const list = vents(V), all = () => vents(V), was = tris(list); K.GRADE.plain = true; const p = all(); K.GRADE.plain = false; const ink = list.flatMap(g => g.userData.gaps ?? []); ok(ink.length === 5 && ink.every(l => l.kind === 'slat' && l.uv.length === 2) && was === 0 && p.length === 1 && tris(p) === 2, 'five slats close by (the painter draws them since round 16), one patch of two triangles on a friend');
  const sc = scoop({ x: 0.3, z: 0, long: 0.7, wide: 0.1, high: 0.12, skinY: B.topY, uv: K.uvTop }), P = sc.skin[0].attributes.position; let h = 0; for (let i = 0; i < P.count; i++) h = Math.max(h, P.getY(i) - B.topY(P.getZ(i), P.getX(i))); ok([...sc.skin, ...sc.dark].every(fine) && h > 0.1 && h < 0.13 && tris([...sc.skin, ...sc.dark]) < 200, 'a scoop stands as high as asked', h.toFixed(3));
  for (const sign of [1, -1]) { const g = plate({ body: B, sign, z0: -1, z1: 1, a0: -60, a1: -8, uv: K.uvBottom }), Q = g.attributes.position, N = g.attributes.normal; let hi = -9, lo = 9, odd = 0; for (let i = 0; i < Q.count; i++) { const r = Math.hypot(Q.getX(i), Q.getY(i)) - 1; hi = Math.max(hi, r); lo = Math.min(lo, r); if (N.getX(i) * Q.getX(i) + N.getY(i) * Q.getY(i) < 0) odd++; } ok(fine(g) && !odd && lo < 0 && Math.abs(hi - 0.025) < 0.002, 'an armour plate lies on the body, faces out and has its edges under the skin', `${lo.toFixed(3)} ${hi.toFixed(3)} ${odd}`); } }
// ---- on the aircraft: who has what
for (const id of ['aj8', 'cj3', 'st44', 'bw52', 'vg31']) { const S = buildAircraft(id).parts.canopy.userData.hood?.screen; ok(S && (S.split === (id === 'bw52')), `${id} has a windscreen of flat panes`); }
for (const id of ['sf26', 'dl9', 'tb12', 'fs17', 'vt70']) ok(!buildAircraft(id).parts.canopy.userData.hood?.screen, `${id} keeps its bubble`);
{ const n = buildAircraft('st44').triangles; ok(n < 31900, 'the ST-44 keeps a little room (its hook is counted)', n); }
// ---- the first jet's belly and tips (round 14)
{ const D = await import('../src/jet-detail.js'), A = await import('../src/aircraft/ashwing.js'), u = A.underside({ body: { bottomY: D.bottomY }, uv: K.uvBottom });
  ok([...u.skin, ...u.dark].every(fine) && tris([...u.skin, ...u.dark]) <= 180, 'the Ashwing\'s doors, strakes and eye cost 180 triangles at most');
  // nose up on the main wheels (gear.js: z 1.9, the ground 1.9 m below): the pipes and the belly's end touch before a strake does
  const M = buildAircraft('sf26'), up = (g, from, to) => { const P = g.attributes.position; let a = 9; for (let i = 0; i < P.count; i++) if (P.getZ(i) > from && P.getZ(i) < to) a = Math.min(a, Math.atan2(P.getY(i) + 1.9, P.getZ(i) - 1.9)); return a * 180 / Math.PI; };
  const belly = up(M.parts.skin, 7.3, 8.6), strakes = Math.min(...u.skin.map(g => up(g, 4.8, 7.2)));
  ok(strakes > belly - 0.3 && strakes > 9, 'the strakes do not touch the runway first', `strakes ${strakes.toFixed(1)}, belly ${belly.toFixed(1)} degrees`); }
// ---- the CJ-3's eyelids: shut, each lies level all round against the end of the pipe (they left a wedge of daylight there)
{ const M = buildAircraft('cj3'), pose = poseOf(M, {}), open = poseOf(M, { thrust: 1 }), q = new THREE.Quaternion(), v = new THREE.Vector3();
  for (const name of ['eyelidTop', 'eyelidBottom']) {
    const m = M.movers.find(x => x.name === name), P = m.geo.attributes.position, front = (angle, X) => { let z = 9; q.setFromAxisAngle(m.axis, angle); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyQuaternion(q).add(m.origin); if (Math.abs(v.x) < X) z = Math.min(z, v.z); } return z; };
    const crown = front(pose[name], 0.09), whole = front(pose[name], 1), wide = front(open[name], 0.09);
    ok(crown < 7.83 && Math.abs(crown - whole) < 0.04, `${name} shut: its front edge is level and laps the pipe's end`, `${crown.toFixed(3)} ${whole.toFixed(3)}`);
    ok(wide < crown - 0.08, `${name} open: it slides forward over the pipe`, wide.toFixed(3));
  } }
console.log(`tips and panes: ${good} passed, ${bad} failed`);
process.exit(bad ? 1 : 0);
