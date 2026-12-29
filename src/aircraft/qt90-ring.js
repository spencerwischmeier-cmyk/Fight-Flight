// The ring of the QT-90 Quoit: one wing without an end (round 42). From the shoulder it sweeps back like an arrow, goes round in one curve and closes behind, high over the tail. Its front
// half lies low and meets the air with its outer edge, its rear half climbs into an arch and meets it with its inner one: from behind, a bow over the pipes. All sizes in metres; `t` goes along it
// from the root (0) by the widest place (about 0.5) to the middle line over the tail (1); `c` across it, 0 the outer edge, 1 the inner one.
import * as K from '../airframe-kit.js';

const { lerp, clamp, uvTop, uvBottom, DARK_UV } = K;
//            outer [x, z]      inner [x, z]     thickness
const PAIRS = [[[0.35, -4.75], [0.35, -1.55], 0.34], [[1.15, -4.0], [1.1, -1.05], 0.31], [[2.55, -2.65], [2.15, -0.15], 0.26], [[4.2, -0.95], [3.45, 0.95], 0.215], [[5.7, 0.75], [4.6, 2.1], 0.18], [[6.72, 2.4], [5.32, 3.2], 0.16], [[7.08, 3.9], [5.5, 4.2], 0.15],
  [[6.8, 5.35], [5.2, 5.05], 0.15], [[5.85, 6.6], [4.45, 5.75], 0.15], [[4.4, 7.5], [3.4, 6.25], 0.15], [[2.7, 8.05], [2.15, 6.6], 0.15], [[1.2, 8.3], [1.0, 6.78], 0.15], [[0, 8.36], [0, 6.83], 0.15]];
const N = PAIRS.length - 1, cr = (a, b, c, d, u) => 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u);
// (smooth through the pairs; past the middle line it is mirrored, so that it crosses the tail without a corner)
const pair = i => (i > N ? PAIRS[2 * N - i].map(q => (Array.isArray(q) ? [-q[0], q[1]] : q)) : PAIRS[Math.max(0, i)]);
const at = (t, get) => { const f = clamp(t, 0, 1) * N, i = Math.min(N - 1, Math.floor(f)), u = f - i; return cr(get(pair(i - 1)), get(pair(i)), get(pair(i + 1)), get(pair(i + 2)), u); };
export const outer = t => [at(t, p => p[0][0]), at(t, p => p[0][1])], inner = t => [at(t, p => p[1][0]), at(t, p => p[1][1])], thick = t => at(t, p => p[2]);
// (how high it lies at each pair: flat to the widest place, then up; the same right across it, so that it meets the air level)
const HIGH = [-0.36, -0.36, -0.345, -0.30, -0.19, 0.03, 0.44, 1.06, 1.74, 2.3, 2.68, 2.89, 2.95], high = t => at(t, p => p[3]);
PAIRS.forEach((p, i) => p.push(HIGH[i]));
// half the thickness across it: a wing's section whose round nose goes over from the outer edge to the inner one where the ring turns
const foil = c => Math.pow(c, 0.6) * (1 - c) / 0.3466, flip = t => { const u = clamp((t - 0.36) / 0.28, 0, 1); return u * u * (3 - 2 * u); };
const section = (c, t) => lerp(foil(c), foil(1 - c), flip(t)) * 0.5;
export function point(t, c, f = 0, s = 1) { const a = outer(t), b = inner(t), x = lerp(a[0], b[0], c), z = lerp(a[1], b[1], c); return [s * x, high(t) + f * thick(t) * section(c, t), z]; }
const CS = [0, 0.015, 0.05, 0.11, 0.2, 0.32, 0.45, 0.58, 0.7, 0.8, 0.89, 0.95, 0.985, 1];

const up = (x, y, z) => uvTop(x, z), down = (x, y, z) => uvBottom(x, z);
// A sheet of it from t0 to t1 and c0 to c1, lit from its own curve.
function sheet(ts, cs, f, s) {
  const g = K.surface(ts.map(t => cs.map(c => point(t, c, f, s))), f > 0 ? up : down, [0, f, 0]), M = g.attributes.normal, e = 4e-3;
  ts.forEach((t, r) => cs.forEach((c, k) => {
    const c1 = clamp(c, 0.01, 0.99), t1 = clamp(t, 0.005, 0.995), p = point(t1, c1 - e, f, s), q = point(t1, c1 + e, f, s), a = point(t1 - e, c1, f, s), b = point(t1 + e, c1, f, s), u = q.map((v, i) => v - p[i]), v = b.map((w, i) => w - a[i]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) * (n[1] * f > 0 ? 1 : -1); let m = n.map(w => w / l);
    if (c === 0 || c === 1) { const w = point(t1, c === 0 ? 0 : 1, 0, s), i = point(t1, c === 0 ? 0.1 : 0.9, 0, s), d = w.map((v2, j) => v2 - i[j]), h = Math.hypot(...d); m = d.map(v2 => v2 / h); }      // (at an edge it looks straight outward: the light rolls round)
    M.setXYZ(r * cs.length + k, m[0], m[1], m[2]);
  }));
  return g;
}
// The moving pieces in its rear edge, three a side: from ta to tb along it, the outer `share` of its width.
export const FLAPS = [[0.60, 0.6925], [0.6925, 0.7875], [0.7875, 0.885]], SHARE = 0.36;
export function ring({ far = false } = {}) {
  const skin = [], movers = [], plain = K.GRADE.plain, fine = far ? [0, 0.17, 0.33, 0.45, 0.55, 0.68, 0.83, 1] : [0, 0.05, 0.1, 0.17, 0.24, 0.3, 0.345, 0.385, 0.42, 0.45, 0.475, 0.5, 0.525, 0.55, 0.575, 0.60, 0.6231, 0.6463, 0.6694, 0.6925, 0.7163, 0.74, 0.7638, 0.7875, 0.8119, 0.8363, 0.8606, 0.885, 0.9125, 0.94, 0.97, 1], cs = far ? [0, 0.3, 0.7, 1] : CS;
  for (const s of [1, -1]) {
    if (far) { for (const f of [1, -1]) skin.push(sheet(fine, cs, f, s)); continue; }
    const front = fine.filter(t => t <= 0.6001), rear = fine.filter(t => t >= 0.5999 && t <= 0.8851), last = fine.filter(t => t >= 0.8849);
    for (const f of [1, -1]) skin.push(sheet(front, cs, f, s), sheet(last, cs, f, s), sheet(rear, [SHARE - 0.002, ...cs.filter(c => c > SHARE + 0.02)], f, s));
    // (the wall the moving pieces stand before, and the two ends of the gap they fill)
    skin.push(K.surface([1, -1].map(f => rear.map(t => point(t, SHARE, f * 0.99, s))), DARK_UV, [0, 0, 1]));
    for (const [t, d] of [[0.6, 1], [0.885, -1]]) skin.push(K.surface([0, 0.05, 0.2, SHARE].map(c => [1, -1].map(f => point(t, c, f, s))), up, [s * -d, 0, 0]));
    FLAPS.forEach(([ta, tb], i) => {
      const a = ta + 0.0004, b = tb - 0.0004, ts = [0, 0.25, 0.5, 0.75, 1].map(u => lerp(a, b, u)), own = [0, 0.03, 0.12, 0.24, SHARE - 0.012], A = point(a, SHARE), B = point(b, SHARE), O = A.map((v, k) => (v + B[k]) / 2), g = K.merge([
        ...[1, -1].map(f => sheet(ts, own, f, 1)), K.surface([1, -1].map(f => ts.map(t => point(t, SHARE - 0.012, f))), DARK_UV, [0, 0, -1]), ...[[a, 1], [b, -1]].map(([t, d]) => K.surface(own.map(c => [1, -1].map(f => point(t, c, f))), up, [d, 0, 0]))]);
      if (s < 0) { const P = g.attributes.position, Q = g.attributes.normal, U = g.attributes.uv, I = g.index.array; for (let k = 0; k < P.count; k++) { P.setX(k, -P.getX(k)); Q.setX(k, -Q.getX(k)); const top = U.getX(k) < 0.5 ? 0.25 : 0.75; if (U.getY(k) < 0.9) U.setX(k, 2 * top - U.getX(k)); } for (let k = 0; k < I.length; k += 3) [I[k + 1], I[k + 2]] = [I[k + 2], I[k + 1]]; }
      g.translate(-s * O[0], -O[1], -O[2]);
      if (!plain) g.userData.gaps = [1, -1].flatMap(f => { const uv = f > 0 ? up : down; return [{ uv: ts.map(t => uv(...point(t, SHARE, f, s))), w: 0.024, kind: 'hinge' }, ...[a, b].map(t => ({ uv: [0, SHARE].map(c => uv(...point(t, c, f, s))), w: 0.02, kind: 'end' }))]; });
      const dir = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], l = Math.hypot(...dir) * (dir[0] > 0 ? 1 : -1);          // (the axis points to the right on both sides: a positive turn puts the rear edge down)
      movers.push({ name: `elevon${i + 1}${s > 0 ? 'R' : 'L'}`, side: s, i, g, O: [s * O[0], O[1], O[2]], A: [dir[0] / l, s * dir[1] / l, s * dir[2] / l] });
    });
  }
  return { skin, movers };
}
