// The shapes round 13 added to the aircraft, on their own: tips, fences, slot exhausts, plain pipes, flat windscreens.
//   node tools/tipstest.node.mjs
import * as K from '../src/airframe-kit.js';
import { fence, tipped, tipSpans } from '../src/aircraft/tips.js';
import { boxed } from '../src/aircraft/slot.js';
import { plainPipe } from '../src/aircraft/pipes.js';
import { buildAircraft } from '../src/aircraft/index.js';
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
// ---- on the aircraft: who has what
for (const id of ['aj8', 'cj3', 'st44', 'bw52', 'vg31']) { const S = buildAircraft(id).parts.canopy.userData.hood?.screen; ok(S && (S.split === (id === 'bw52')), `${id} has a windscreen of flat panes`); }
for (const id of ['sf26', 'dl9', 'tb12', 'fs17', 'vt70']) ok(!buildAircraft(id).parts.canopy.userData.hood?.screen, `${id} keeps its bubble`);
{ const n = buildAircraft('st44').triangles; ok(n < 31700, 'the ST-44 leaves room for a hook', n); }
console.log(`tips and panes: ${good} passed, ${bad} failed`);
process.exit(bad ? 1 : 0);
