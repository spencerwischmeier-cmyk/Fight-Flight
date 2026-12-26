// The BX-27's wing: one line without a corner from the front root round the end plate to the rear root (src/aircraft/bx27-loop.js),
// and the two wings on ground of their own on the paint sheet.   node tools/bx27test.node.mjs
import { LOOP, lineAt, station, endPlate, frontAt, rearAt, onLoop } from '../src/aircraft/bx27-loop.js';
import { build } from '../src/aircraft/bx27.js';
let bad = 0; const ok = (y, what, more = '') => { if (!y) bad++; console.log(y ? 'PASS' : 'FAIL', what, more); };
const N = 2000, S = Array.from({ length: N + 1 }, (_, i) => 0.8 + (LOOP.end - 0.85) * i / N), P = S.map(s => station(s));
for (const edge of ['le', 'te']) {
  let worst = 0; for (let i = 5; i < N - 5; i += 5) { const d = (a, b) => { const v = a[edge].map((x, k) => b[edge][k] - x), l = Math.hypot(...v); return v.map(x => x / l); }, u = d(P[i - 5], P[i]), w = d(P[i], P[i + 5]); worst = Math.max(worst, Math.acos(Math.min(1, u[0] * w[0] + u[1] * w[1] + u[2] * w[2])) * 180 / Math.PI / ((S[i + 5] - S[i]) * 100)); }
  ok(worst < 1.6, `the ${edge === 'le' ? 'leading' : 'trailing'} edge has no corner`, `${worst.toFixed(2)} degrees a centimetre at the sharpest`);
}
const high = lineAt(LOOP.s2)[1] - lineAt(LOOP.s1)[1], wide = 2 * Math.max(...S.map(s => lineAt(s)[0]));
ok(Math.abs(high - 1.5) < 0.1, 'the end plate is a metre and a half high', high.toFixed(2)); ok(Math.abs(wide - 9.6) < 0.1, 'and the span 9.6 m', wide.toFixed(2));
// the plate's first and last rows lie on the ends of the two straight wings, looking the same way
const gap = Math.max(...[1, -1].flatMap(f => [0.1, 0.4, 0.8].flatMap(c => [[LOOP.s1, frontAt(1).normal], [LOOP.s2, rearAt(1).normal.map(v => -v)]].map(([s, n]) => { const e = 1e-4, a = onLoop(s, c, f, 1), b = onLoop(s, c, -f, 1), v = a.map((x, k) => x - b[k]), l = Math.hypot(...v) || e; return 1 - Math.abs(v[0] * n[0] + v[1] * n[1]) / l; }))));
ok(gap < 1e-6, 'it leaves both wings without a step');
{ let turn = 0; for (const g of endPlate(1)) { const n = g.attributes.normal, C = 15; for (let i = 0; i + C < n.count; i++) { if (i % C === 0) continue; turn = Math.max(turn, Math.acos(Math.min(1, n.getX(i) * n.getX(i + C) + n.getY(i) * n.getY(i + C) + n.getZ(i) * n.getZ(i + C))) * 180 / Math.PI); } } ok(turn < 11, 'no facet: from row to row the light turns a little', `${turn.toFixed(1)} degrees at most`); }
{ const p = build().paint; ok(Math.min(...p.STAB.map(q => q[1])) > 3 && p.STAB[0][1] > p.TAIL_Z, 'on the sheet the rear wing lies clear of the burnt tail', p.STAB[0][1].toFixed(2)); }
console.log(bad ? `${bad} FAILED` : 'all checks passed'); process.exit(bad ? 1 : 0);
