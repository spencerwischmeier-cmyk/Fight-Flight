// The TD-28's seeds: each outer wing is a whole small aircraft, joined along a straight seam. (SEAM: the mother's wing ends a hand inside the seed's flank, so that no groove stands open along it.) This file builds one, in its place on the wing (`sign` 1 right, -1 left):
//   seedPieces(sign)   its fixed pieces and its aileron, in the mother's own coordinates: they ride one mover, `seedR` or `seedL`
//   flying()           the same flying by itself, with two wings: one geometry round its own middle, with colours, for the trait
//   seamFace(sign, wing)  what one sees of the mother's wing end when they are gone
import * as THREE from 'three';
import * as K from '../airframe-kit.js';
import * as F from './foes-kit.js';
import * as B from './bx27-body.js';
import { tipped, tipSpans } from './tips.js';

const { DEG, lerp, clamp } = K;
export const SEAM = 4.38, SX = 4.6, TIP_X = 7.16, WY = 0.0, MID = 2.6;
// its body: the same thin edge as the mother's, a round back, a flat belly; z as it lies on the wing
export const BODY = B.blended({ base: [
  // z     w     yt    yb     yc    a    b    under
  [-0.95, 0.012, 0.012, -0.012, 0.0, 2, 0.8, 2, 0.8],
  [-0.75, 0.085, 0.06, -0.06, 0.0, 2, 0.85, 2, 0.8],
  [-0.2, 0.2, 0.13, -0.13, 0.0, 2, 1.0, 2, 0.9],
  [0.7, 0.33, 0.2, -0.19, 0.0, 1.9, 1.15, 2, 1.0],
  [1.9, 0.4, 0.25, -0.22, 0.0, 1.9, 1.2, 2, 1.05],
  [3.2, 0.4, 0.25, -0.21, 0.0, 2.0, 1.15, 2, 1.0],
  [4.5, 0.37, 0.21, -0.18, 0.0, 2.2, 1.0, 2.2, 0.95],
  [5.55, 0.29, 0.155, -0.145, 0.0, 2.4, 0.85, 2.4, 0.85],
] });
const RINGS = [-0.95, -0.9, -0.78, -0.55, -0.15, 0.4, 1.1, 1.9, 2.9, 3.9, 4.7, 5.2, 5.55];
const SLE = B.line1([[4.7, 0.55], [5.0, 1.2], [5.35, 1.85], [5.8, 2.5], [6.4, 3.3], [7.0, 4.12], [TIP_X, 4.5]]), STE = B.line1([[4.7, 5.05], [5.0, 4.86], [5.5, 4.8], [6.2, 4.95], [7.0, 5.16], [TIP_X, 5.2]]);
const wingY = x => WY + (x - SX) * 0.045;
export const wingAt = sign => x => { const st = { le: [sign * x, wingY(x), SLE(x)], te: [sign * x, wingY(x), STE(x)], s: x }; st.t = Math.max(0.026, K.chordOf(st) * lerp(0.05, 0.04, clamp((x - 5) / 2, 0, 1))); return st; };
export const EDGE = { SLE, STE, wingY };
// its outline from above, for the painter: from where the mother's front edge meets it round to her rear edge
export const OUTLINE = [[4.33, 0.6], [4.45, -0.4], [4.6, -0.95], [4.76, -0.4], [4.92, 0.6], ...[5.35, 5.8, 6.4, 7.0, TIP_X].map(x => [x, SLE(x)]), ...[TIP_X, 6.2, 5.5, 5.0].map(x => [x, STE(x)]), [4.88, 5.55], [4.32, 5.55]];
export const AILERON = { a: 5.55, b: 6.75, frac: st => 1 - 0.42 / K.chordOf(st) };
export const FIN = { h: 1.7, cant: 9 * DEG, foot: 0.17, le0: 2.75, te0: 5.05, le1: 4.62, te1: 5.62 }, KEEL = { h: 0.9, cant: 6 * DEG, foot: 0.15, le0: 3.5, te0: 5.0, le1: 4.6, te1: 5.3 };
export const finUp = sign => tipped(F.finSections(sign, [SX, FIN.foot], FIN.cant, [[-0.1, FIN.le0 - 0.11, FIN.te0 - 0.03, 0.05], [0, FIN.le0, FIN.te0, 0.05], [FIN.h, FIN.le1, FIN.te1, 0.045]]), FIN.h, { run: 0.2, lead: 0.34, trail: 0.03, round: false });
export const keelAt = sign => tipped(F.finSections(sign, [SX, -KEEL.foot], Math.PI - KEEL.cant, [[-0.1, KEEL.le0 - 0.12, KEEL.te0 - 0.03, 0.05], [0, KEEL.le0, KEEL.te0, 0.05], [KEEL.h, KEEL.le1, KEEL.te1, 0.045]]), KEEL.h, { run: 0.13, lead: 0.2, trail: 0.02, round: false });
// (its fin stands further forward than the sheet's strip for fins begins: it is painted SHIFT metres further back)
const SHIFT = 1.9, finPaint = (at, outer, sign) => (x, y, z) => F.uvTail(z + SHIFT, Math.max(0, at.up(x, y)), (sign > 0) === outer, !outer);
export const FINPAINT = { TAIL: [[FIN.le0 + SHIFT, 0], [FIN.le1 + SHIFT, FIN.h], [FIN.te1 + SHIFT, FIN.h], [FIN.te0 + SHIFT, 0]], tailFull: [[FIN.le0 + SHIFT - 0.11, -0.1], [FIN.le0 + SHIFT, 0], [FIN.le1 + SHIFT, FIN.h], [FIN.te1 + SHIFT, FIN.h], [FIN.te0 + SHIFT, 0], [FIN.te0 + SHIFT, -0.1]],
  finMark: { x: 6.02, y: 0.6, sx: 5.6, sy: 0.22, rx: 6.74, ry: 1.12 } };
const RUDDER = { a: 0.28, b: 1.42, frac: st => 1 - lerp(0.56, 0.36, st.s / FIN.h) / K.chordOf(st) };

const moved = (g, dx) => { g.translate(dx, 0, 0); return g; };
// the body's skin where it lies on the wing: painted with the paint of that place
const skinOf = (sign, zs, cols) => [1, -1].map(up => {
  const rows = zs.map(z => { const w = BODY.sec(z).w; return Array.from({ length: cols }, (_, c) => { const x = -w * Math.cos(Math.PI * c / (cols - 1)); return [x, (up > 0 ? BODY.topY : BODY.bottomY)(z, x), z]; }); });
  const g = K.surface(rows, (x, y, z) => (up > 0 ? K.uvTop : K.uvBottom)(x + sign * SX, z), [0, up, 0]), N = g.attributes.normal;
  if (!K.GRADE.plain) zs.forEach((z, r) => { for (let c = 0; c < cols; c++) N.setXYZ(r * cols + c, ...K.bodyNormal(BODY, z, up * Math.PI * (1 - c / (cols - 1)), up > 0)); });
  return moved(g, sign * SX);
});
export const OFF = sign => ({ cx: sign * SX, fus: BODY.fus, sec: BODY.sec, topY: (z, x) => BODY.topY(z, x - sign * SX), bottomY: (z, x) => BODY.bottomY(z, x - sign * SX), noseZ: BODY.noseZ, tailZ: BODY.tailZ });

export const LINES = [
  { pts: [[4.3, 0.75], [4.9, 0.75]], mirror: true }, { pts: [[SX - 0.17, -0.2], [SX + 0.17, -0.2]], mirror: true }, { pts: [[4.25, 4.35], [4.95, 4.35]], mirror: true },      // its body's joints
  { pts: [[4.46, 1.1], [4.74, 1.1], [4.74, 2.3], [4.46, 2.3]], closed: true, mirror: true },
  { pts: [[AILERON.a, STE(AILERON.a) - 0.42], [AILERON.b, STE(AILERON.b) - 0.42]], mirror: true }, { pts: [[5.35, SLE(5.35) + 0.2], [6.9, SLE(6.9) + 0.14]], mirror: true },
];
export function seedPieces(sign, { far = false } = {}) {
  const skin = [], dark = [], plain = K.GRADE.plain, k = far ? 2 : plain ? 8 : 9, spans = [4.8, 5.05, 5.3, 5.55, 5.9, 6.35, 6.75, 7.02, TIP_X];
  skin.push(...skinOf(sign, far ? [RINGS[0], 0.8, 3.4, 5.55] : RINGS, far ? 5 : plain ? 11 : 15));
  const w = F.wingPanel({ sign, at: wingAt(sign), far, k, spans: far ? [4.8, 5.9, TIP_X] : spans, cut: AILERON, wicks: 2 }); skin.push(...w.fixed);
  const at = finUp(sign), f = K.flyingSurface({ at, far, K: far ? 2 : 9, normal: at.normal, spans: far ? [-0.1, FIN.h] : [-0.1, 0.28, ...tipSpans(FIN.h, 0.2, false)], cut: RUDDER, wicks: 1, uvUp: finPaint(at, true, sign), uvDown: finPaint(at, false, sign) }); skin.push(...f.fixed);
  // (the keel wears the paint of the seed's underside, laid out flat beside it)
  const ka = keelAt(sign), flat = (x, y, z) => K.uvBottom(sign * (5.05 + 0.8 * Math.max(0, ka.up(x, y))), z + 0.35); skin.push(...K.flyingSurface({ at: ka, far, K: far ? 2 : 8, normal: ka.normal, spans: far ? [-0.1, KEEL.h] : [-0.1, ...tipSpans(KEEL.h, 0.13, false)], uvUp: flat, uvDown: flat }).fixed);
  if (far) return { skin, dark, aileron: w, rudder: f };
  skin.push(...K.fillet({ body: OFF(sign), at: K.meshed(wingAt(sign), spans), normal: [0, 1, 0], from: 4.8, r: 0.12, out: 0.16, to: 5.5, K: k, M: 3, uvUp: F.up, uvDown: F.down }));
  // ---- its hot end: the skin closes round a flat pipe, scorched outside and black within
  const X = sign * SX, end = BODY.tailZ, sec = BODY.sec(end), rim = Array.from({ length: 21 }, (_, i) => { const a = 2 * Math.PI * i / 20, x = sec.w * Math.cos(a); return [x, Math.sin(a) >= 0 ? BODY.topY(end, x) : BODY.bottomY(end, x)]; }), ring = (k, z, r = 0) => rim.map(([x, y]) => { const l = Math.hypot(x / 0.2, y / 0.105) || 1; return [X + lerp(x * k, x / l, r), lerp(y * k, y / l, r), z]; });
  const HOT = () => [0.665, 0.975];
  skin.push(K.surface([ring(1, end - 0.002), ring(0.99, end + 0.05, 0.25), ring(1, end + 0.17, 1), ring(0.9, end + 0.175, 1)], HOT, null, [X, 0, end]));
  skin.push(K.surface([ring(1, end + 0.17, 1).map(p => [lerp(X, p[0], 0.9), p[1] * 0.88, p[2]]), rim.map(([x, y]) => [X + x * 0.5, y * 0.4, end - 0.5]), rim.map(() => [X, 0, end - 0.52])], K.DARK_UV, null, [X, 0, end - 0.1], true));
  if (plain) return { skin, dark, aileron: w, rudder: f };
  // ---- its mouth: a flat slot on the back behind the nose, and the eye it looks with: a dark band round the nose
  const back = (z, x) => BODY.topY(z, x), slot = (z, wide, h) => Array.from({ length: 9 }, (_, i) => { const u = i / 4 - 1, x = u * wide; return [X + x, back(z, x) + h * (1 - u ** 6) - 0.006, z]; });
  skin.push(K.surface([slot(0.62, 0.15, 0.062), slot(0.6, 0.155, 0.07), slot(0.615, 0.158, 0.076), slot(0.9, 0.16, 0.074), slot(1.3, 0.15, 0.045), slot(1.75, 0.12, -0.004)], F.up, [0, 1, 0]));
  skin.push(K.surface([slot(0.62, 0.15, 0.062), slot(0.62, 0.15, 0.002)], K.DARK_UV, [0, 0, -1]));
  // (a cap of dark glass over the nose, on the skin's own points and four millimetres off it, its rear edge gone into the skin)
  for (const up of [1, -1]) skin.push(K.surface([-0.965, -0.9, -0.78, -0.55, -0.535].map((z, r) => { const q = Math.max(z, BODY.noseZ), w = BODY.sec(q).w; return Array.from({ length: 15 }, (_, c) => { const a = up * Math.PI * (1 - c / 14), x = -w * Math.cos(Math.PI * c / 14), y = (up > 0 ? BODY.topY : BODY.bottomY)(q, x), n = K.bodyNormal(BODY, Math.max(q, BODY.noseZ + 0.01), a, up > 0), h = [0.004, 0.006, 0.007, 0.006, -0.003][r]; return [X + x + n[0] * h, y + n[1] * h, z]; }); }), K.DARK_UV, [0, up, 0]));
  return { skin, dark, aileron: w, rudder: f };
}

// The face the seam leaves open on the mother's wing, seen only when they are gone: a rib of bare metal, two sockets and the plug between them.
export function seamFace(sign, wing) {
  const st = wing(SEAM), X = sign * (SEAM + 0.003), n = [sign, 0, 0], on = (z, h) => [X, WY + h, z], L = st.te[2] - st.le[2], out = [];
  const cs = [0.02, 0.08, 0.18, 0.32, 0.48, 0.64, 0.8, 0.92], up = cs.map(c => on(st.le[2] + c * L, K.halfThick(st, c) * 0.86)), dn = up.map(p => [p[0], 2 * WY - p[1], p[2]]);
  out.push(K.surface([up, dn], () => [0.855, 0.975], n));
  for (const c of [0.22, 0.4, 0.6]) { const z = st.le[2] + c * L, r = c === 0.4 ? [0.17, 0.045] : [0.05, 0.05]; out.push(K.surface([1, 0.02].map(k => Array.from({ length: 11 }, (_, i) => { const a = 2 * Math.PI * i / 10; return [X + sign * 0.004, WY + Math.sin(a) * r[1] * k, z + Math.cos(a) * r[0] * k]; })), K.DARK_UV, n)); }
  return out;
}

// A seed by itself, for the trait (src/traits/td28.js): the wing that lay inside the mother's is out, so it has two. Nose along -Z round its own middle (`anchors.trait` of the mother is where that
// middle sits on her), some 900 triangles with colours at their corners, for a mesh drawn twice. Its pipe ends at [0, 0, 3.12], its gun is at [0, -0.1, -2.6].
export function flying() {
  const was = K.GRADE.plain; K.GRADE.plain = true; let list;
  try {
    const at = wingAt(1), one = K.flyingSurface({ at, K: 7, normal: [0, 1, 0], spans: [4.7, 5.05, 5.45, 5.9, 6.4, 7.0, TIP_X], uvUp: F.up, uvDown: F.down }).fixed;
    const fin = finUp(1), keel = keelAt(1);
    list = [...skinOf(1, [RINGS[0], -0.78, -0.55, -0.15, 0.6, 1.9, 3.4, 4.7, BODY.tailZ], 11), ...one, ...one.map(g => { const q = g.clone(), P = q.attributes.position, N = q.attributes.normal, I = q.index.array; for (let i = 0; i < P.count; i++) { P.setX(i, 2 * SX - P.getX(i)); N.setX(i, -N.getX(i)); } for (let i = 0; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } return q; }),
      ...K.flyingSurface({ at: fin, K: 6, normal: fin.normal, spans: [-0.1, FIN.h - 0.2, FIN.h], uvUp: F.up, uvDown: F.down }).fixed, ...K.flyingSurface({ at: keel, K: 6, normal: keel.normal, spans: [-0.1, KEEL.h], uvUp: F.up, uvDown: F.down }).fixed];
  } finally { K.GRADE.plain = was; }
  const end = BODY.tailZ, w = BODY.sec(end).w, rim = Array.from({ length: 13 }, (_, i) => { const a = 2 * Math.PI * i / 12, x = w * Math.cos(a); return [SX + x, Math.sin(a) >= 0 ? BODY.topY(end, x) : BODY.bottomY(end, x), end]; });
  const pipe = K.surface([rim, rim.map(p => [lerp(SX, p[0], 0.68), p[1] * 0.72, end + 0.17]), rim.map(p => [lerp(SX, p[0], 0.6), p[1] * 0.62, end + 0.17]), rim.map(() => [SX, 0, end - 0.2])], K.DARK_UV, null, [SX, 0, end - 1]);
  const g = K.merge([...list, pipe]), P = g.attributes.position, n = P.count, col = new Float32Array(n * 3), tail = n - 13 * 4;
  for (let i = 0; i < n; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), c = i >= tail ? [0.02, 0.02, 0.022] : z < -0.5 ? [0.012, 0.013, 0.016] : y > FIN.foot + (FIN.h - 0.3) * Math.cos(FIN.cant) || Math.abs(Math.abs(x - SX) - 0.36) < 0.05 && z > 1.6 && z < 4.8 ? [0.48, 0.088, 0.05] : y < -0.12 ? [0.055, 0.058, 0.062] : [0.044, 0.048, 0.054];
    col.set(c, i * 3);
  }
  g.deleteAttribute('uv'); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.translate(-SX, -WY, -MID); g.userData = {}; return g;
}
