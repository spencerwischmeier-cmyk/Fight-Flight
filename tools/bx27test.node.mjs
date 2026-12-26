// The BX-27's signature, measured: one S along the wing's leading edge and no corner in it, tips that hang, intake trunks that end on the
// body's own skin looking the same way, and one wing without a break over the body.   node tools/bx27test.node.mjs
import { PARTS as P, build } from '../src/aircraft/bx27.js';
import { cowl } from '../src/aircraft/bx27-body.js';
let bad = 0; const ok = (y, what, more = '') => { if (!y) bad++; console.log(y ? 'PASS' : 'FAIL', what, more); };
// ---- the leading edge seen from above
const N = 500, X = Array.from({ length: N + 1 }, (_, i) => 1.6 + (P.TIP_X - 1.6) * i / N), dir = i => Math.atan2(P.LE(X[i + 1]) - P.LE(X[i]), X[i + 1] - X[i]) * 180 / Math.PI;
let sharp = 0, turns = 0, way = 0;
for (let i = 1; i < N; i++) { const d = dir(i) - dir(i - 1), l = Math.hypot(X[i + 1] - X[i], P.LE(X[i + 1]) - P.LE(X[i])) * 100; sharp = Math.max(sharp, Math.abs(d) / l); if (i % 20 === 0 && i > 20) { const w = Math.sign(dir(i) - dir(i - 20)); if (Math.abs(dir(i) - dir(i - 20)) > 0.6) { if (way && w !== way) turns++; way = w; } } }
ok(sharp < 1, 'the leading edge has no corner', `${sharp.toFixed(2)} degrees a centimetre at the sharpest`);
ok(turns === 1, 'and bends one way, then the other: an S', `${turns} change of bend`);
ok(P.wingY(P.TIP_X) < P.wingY(3) - 0.5 && Math.abs(P.wingY(3) - P.wingY(1.6)) < 0.02, 'the wing lies level and its tips hang', `${(P.wingY(P.TIP_X) - P.wingY(3)).toFixed(2)} m`);
// ---- the trunks: the back row of each lies on the body and has its light
for (const sign of [1, -1]) {
  const n = 36, g = cowl({ body: P.AFT, sign, mouth: P.MOUTH, lip: P.LIP, rake: P.RAKE, to: P.TRUNK_TO, uv: () => [0.5, 0.5], n, rows: 6 }).skin, Q = g.attributes.position; let out = 0, on = 0;
  for (let c = 0; c <= n; c++) { const x = Q.getX(c), y = Q.getY(c), z = Q.getZ(c), t = P.BODY.topY(z, x), b = P.BODY.bottomY(z, x), w = P.BODY.fus(z).w; out = Math.max(out, Math.abs(x) - w, y - t, b - y); if (Math.min(t - y, y - b, w - Math.abs(x)) < 0.01) on++; }
  ok(out < 0.004 && on > n * 0.5, `the ${sign > 0 ? 'right' : 'left'} trunk ends on the body's own skin`, `${(out * 1000).toFixed(1)} mm proud, ${on} of ${n + 1} points on it`);
}
// ---- the whole: same on both sides
{ const S = build().skin.attributes.position; let l = 0, r = 0; for (let i = 0; i < S.count; i++) { l = Math.min(l, S.getX(i)); r = Math.max(r, S.getX(i)); } ok(Math.abs(l + r) < 0.01, 'as far out on the left as on the right', `${l.toFixed(2)} ${r.toFixed(2)}`); }
console.log(bad ? `${bad} FAILED` : 'all checks passed'); process.exit(bad ? 1 : 0);
