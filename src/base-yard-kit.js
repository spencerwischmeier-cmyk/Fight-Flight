// What the airfield's close shapes are built with (base-near.js, base-yard.js, base-crew.js): base.js's builder with round things, bevelled
// bodies, figures and wheels, and the colours. Plain numbers only, no page and no graphics chip.
//
// The fourth number of a corner's colour says what it is made of (scenery.js, the CLOSE part of the land's shader):
//   0 to 1 plain, and how much it glows after dark; 2.4 a concrete wall with windows; 3 cast concrete; 4 to 5 a beacon that flashes (the
//   fraction: when); -0.35 glossy paint; -1 glass (-1.3: one sees into the room behind it; must be made after what is in there); -2 corrugated sheet; -3 to -4 cloth that moves in the wind, more toward -4; -5 riveted plating; -6 wire netting.
import { strokes } from './base.js';

export const GLOSS = -0.35, PANE = -1, SHEET = -2, WINDOWS = 2.4, CAST = 3, BEACON = 4, PLATE = -5, CLEAR = -1.3;
export const CONCRETE = [0.40, 0.385, 0.35], PALE = [0.455, 0.440, 0.402], SHED = [0.205, 0.25, 0.225], ROOFING = [0.25, 0.275, 0.265], DOOR = [0.31, 0.345, 0.335], STEEL = [0.17, 0.175, 0.18], BLACK = [0.02, 0.02, 0.022];
export const GLASS = [0.02, 0.032, 0.036], WHITE = [0.62, 0.62, 0.6], YELLOW = [0.48, 0.32, 0.035], ORANGE = [0.62, 0.17, 0.02], RED = [0.34, 0.032, 0.024], OLIVE = [0.13, 0.15, 0.075], LIT = [0.9, 0.85, 0.75], FLOOR = [0.17, 0.17, 0.165];

// what is drawn into: base.js's builder with a few more solids
export function kit(B, field) {
  const { pos, nor, tint, idx } = B, dim = B.dim = [], bone = B.bone = [];
  const K = { inside: 1, bone: 0 };                                   // (inside: how much daylight gets in; corners are marked with it as they are made)
  const mark = () => { while (dim.length < pos.length / 3) { dim.push(K.inside); bone.push(K.bone); } };
  // stand at a point of the field, turned by `a` radians (a thing's own +u then points that way)
  K.at = (u = 0, v = 0, a = 0, y = 0) => { const w = field.at(u, v), h = field.heading + a; B.at(w.x, w.z, field.height + y, Math.cos(h), Math.sin(h)); return K; };
  K.face = (m, pts, col, a = 0) => { B.solid(...m); B.face(pts, col, a); mark(); return K; };
  K.box = (u, v, y0, y1, su, sv, col, a = 0, under = false) => {
    B.box(u, v, y0, y1, su, sv, col, a);
    if (under) { const p = u - su / 2, q = u + su / 2, r = v - sv / 2, s = v + sv / 2; B.solid(u, (y0 + y1) / 2, v); B.face([[p, y0, r], [q, y0, r], [q, y0, s], [p, y0, s]], col, a); }
    mark(); return K;
  };
  // a corner with a normal of its own, for round things; and a strip of them
  const world = (p, n, col, a) => {
    const o = pos.length / 3; B.point(p, n); tint.push(col[0], col[1], col[2], a); return o;
  };
  // a round upright thing whose outline is given as [radius, height] pairs; smooth all round
  K.turn = (u, v, prof, n, col, a = 0) => {
    for (let k = 0; k < prof.length - 1; k++) {
      const [r0, y0] = prof[k], [r1, y1] = prof[k + 1], l = Math.hypot(r1 - r0, y1 - y0) || 1, nr = (y1 - y0) / l, ny = (r0 - r1) / l;
      let last = null;
      for (let i = 0; i <= n; i++) {
        const t = i / n * 6.2832, c = Math.cos(t), s = Math.sin(t), nn = [c * nr, ny, s * nr];
        const e = [world([u + c * r0, y0, v + s * r0], nn, col, a), world([u + c * r1, y1, v + s * r1], nn, col, a)];
        if (last) { if (r0 > 0.001) idx.push(last[0], e[0], e[1]); if (r1 > 0.001) idx.push(last[0], e[1], last[1]); }
        last = e;
      }
    }
    mark(); return K;
  };
  // a round thing lying down, from a to b ([u, y, v] each), with its ends
  K.log = (a, b, r, n, col, m = 0, end = col) => {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1; d.forEach((x, i) => { d[i] = x / l; });
    const p = Math.abs(d[1]) < 0.9 ? [d[2], 0, -d[0]] : [1, 0, 0], q = [d[1] * p[2] - d[2] * p[1], d[2] * p[0] - d[0] * p[2], d[0] * p[1] - d[1] * p[0]], pl = Math.hypot(...p), ql = Math.hypot(...q);
    let last = null;
    const ends = [world(a, d.map(x => -x), end, m), world(b, d, end, m)];
    for (let i = 0; i <= n; i++) {
      const t = i / n * 6.2832, c = Math.cos(t), s = Math.sin(t), o = p.map((x, k) => x / pl * c + q[k] / ql * s), A = a.map((x, k) => x + o[k] * r), C = b.map((x, k) => x + o[k] * r);
      const e = [world(A, o, col, m), world(C, o, col, m), world(A, d.map(x => -x), end, m), world(C, d, end, m)];
      if (last) idx.push(last[0], e[0], e[1], last[0], e[1], last[1], ends[0], last[2], e[2], ends[1], last[3], e[3]);
      last = e;
    }
    mark(); return K;
  };
  // paint on an upright face that looks toward +v: 7-stroke figures, `h` metres high, their middle at (u, y)
  K.figure = (n, u, y, v, h, col, a = 0) => {
    const w = h * 0.55, t = h * 0.15, bar = (cu, cy, su, sy) => K.face([u, y, v - 1], [[cu - su / 2, cy - sy / 2, v], [cu + su / 2, cy - sy / 2, v], [cu + su / 2, cy + sy / 2, v], [cu - su / 2, cy + sy / 2, v]], col, a);
    for (const [s, q, ss, sq] of strokes(n)) bar(u + s * w / 2, y + q * h / 2, ss ? w + t : t, sq ? h / 2 : t);
    return K;
  };
  // a round thing on an axle lying across (along v): its outline as [along the axle, radius] pairs, smooth all round
  K.spin = (c, prof, n, col, a = 0) => {
    for (let k = 0; k < prof.length - 1; k++) {
      const [x0, r0] = prof[k], [x1, r1] = prof[k + 1], l = Math.hypot(r1 - r0, x1 - x0) || 1, nr = (x1 - x0) / l, nx = (r0 - r1) / l; let last = null;
      for (let i = 0; i <= n; i++) {
        const t = i / n * 6.2832, p = Math.cos(t), s = Math.sin(t), nn = [p * nr, s * nr, nx], e = [world([c[0] + p * r0, c[1] + s * r0, c[2] + x0], nn, col, a), world([c[0] + p * r1, c[1] + s * r1, c[2] + x1], nn, col, a)];
        if (last) { if (r0 > 0.001) idx.push(last[0], e[0], e[1]); if (r1 > 0.001) idx.push(last[0], e[1], last[1]); }
        last = e;
      }
    }
    mark(); return K;
  };
  // an upright body of oval rings, each [height, half length, half width, its middle's u, v]; col may be a function of the ring's number
  K.tube = (rings, n, col, a = 0) => {
    const slope = (k, i) => { const p = rings[Math.max(0, k - 1)], q = rings[Math.min(rings.length - 1, k + 1)], d = q[0] - p[0] || 1e-3; return (q[i] - p[i]) / d; };
    for (let k = 0; k < rings.length - 1; k++) {
      const C = typeof col === 'function' ? col(k) : col; let last = null;
      for (let i = 0; i <= n; i++) {
        const t = i / n * 6.2832, c = Math.cos(t), s = Math.sin(t), at = j => { const [y, ru, rv, cu = 0, cv = 0] = rings[j], m = [c * Math.max(rv, 0.01), -(slope(j, 1) * c * c + slope(j, 2) * s * s) * Math.max(ru, rv, 0.01) - (c * (rings[Math.min(j + 1, rings.length - 1)][3] ?? 0) - c * (rings[Math.max(j - 1, 0)][3] ?? 0)) * 0.5, s * Math.max(ru, 0.01)], l = Math.hypot(...m) || 1; return world([cu + c * ru, y, cv + s * rv], m.map(x => x / l), C, a); };
        const e = [at(k), at(k + 1)]; if (last) idx.push(last[0], e[0], e[1], last[0], e[1], last[1]); last = e;
      }
    }
    mark(); return K;
  };
  // a body as seen from its side: an outline of [u, y] going round, from -w to w across, its long edges broken by a bevel of b metres
  K.hull = (out, w, b, col, a = 0, cv = 0) => {
    const m = out.length, cu = out.reduce((s, p) => s + p[0], 0) / m, cy = out.reduce((s, p) => s + p[1], 0) / m, ins = out.map(([u, y]) => { const du = cu - u, dy = cy - y, l = Math.hypot(du, dy) || 1; return [u + Math.sign(du) * Math.min(b, Math.abs(du)), y + Math.sign(dy) * Math.min(b, Math.abs(dy))]; });
    B.solid(cu, cy, cv);
    for (let k = 0; k < m; k++) {
      const p = out[k], q = out[(k + 1) % m], r = ins[k], s = ins[(k + 1) % m];
      B.face([[p[0], p[1], cv - w + b], [q[0], q[1], cv - w + b], [q[0], q[1], cv + w - b], [p[0], p[1], cv + w - b]], col, a);
      for (const z of [-1, 1]) { B.face([[p[0], p[1], cv + z * (w - b)], [q[0], q[1], cv + z * (w - b)], [s[0], s[1], cv + z * w], [r[0], r[1], cv + z * w]], col, a); B.solid(cu, cy, cv); B.face([[cu, cy, cv + z * w], [r[0], r[1], cv + z * w], [s[0], s[1], cv + z * w]], col, a); }
    }
    mark(); return K;
  };
  // a box with its edges broken
  K.block = (u, v, y0, y1, su, sv, col, a = 0, b = 0.05) => K.hull([[u - su / 2 + b, y0], [u + su / 2 - b, y0], [u + su / 2, y0 + b], [u + su / 2, y1 - b], [u + su / 2 - b, y1], [u - su / 2 + b, y1], [u - su / 2, y1 - b], [u - su / 2, y0 + b]], sv / 2, b, col, a, v);
  // a bar from one point to another, square, `t` thick
  K.bar = (p, q, t, col, a = 0) => {
    const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d) || 1, e = Math.abs(d[1]) / l < 0.9 ? [d[2] / l, 0, -d[0] / l] : [1, 0, 0], el = Math.hypot(...e) || 1, s = e.map(x => x / el * t / 2), f = [d[1] * s[2] - d[2] * s[1], d[2] * s[0] - d[0] * s[2], d[0] * s[1] - d[1] * s[0]].map(x => x / l);
    const c = (o, i, j) => [o[0] + s[0] * i + f[0] * j, o[1] + s[1] * i + f[1] * j, o[2] + s[2] * i + f[2] * j]; B.solid((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2);
    for (const [i, j, m, n] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) B.face([c(p, i, j), c(p, m, n), c(q, m, n), c(q, i, j)], col, a);
    mark(); return K;
  };
  K.raw = (p, n, col, a) => world(p, n, col, a); K.mark = mark; K.idx = idx;
  // what throws a shadow on the ground: [u, v, half length, half width, height, from how high up it begins, its turn], in the field's metres
  K.casts = [];
  K.cast = (u, v, hu, hv, h, from = 0, a = 0) => { K.casts.push([u, v, hu, hv, h, from, Math.cos(a), Math.sin(a)]); return K; };
  return K;
}
export const railing = (K, pts, y, h = 1.1) => {                    // posts and two rails along a line of [u, v]
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b] = pts[i], [c, d] = pts[i + 1];
    K.box(a, b, y, y + h, 0.07, 0.07, STEEL);
    for (const q of [0.5, 1]) K.face([(a + c) / 2, -50, (b + d) / 2], [[a, y + h * q, b], [c, y + h * q, d], [c, y + h * q + 0.06, d], [a, y + h * q + 0.06, b]], STEEL);
  }
};
export const ring = (u, v, r, n, turn = 0) => Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * 6.2832 + turn; return [u + Math.cos(t) * r, v + Math.sin(t) * r]; });
// a wheel with a rounded tyre, a dished rim and a hub, standing at (u, v)
export const wheel = (K, u, v, r = 0.5, w = 0.34, rim = [0.16, 0.165, 0.17]) => {
  const h = w / 2, f = 0.58 * r, o = v < 0 ? -1 : 1, turned = l => (o > 0 ? l : l.map(([x, y]) => [-x, y]).reverse());      // (the side one sees is made in full)
  K.spin([u, r, v], turned([[h * 0.55, f], [h * 0.3, 0.32 * r], [h * 0.62, 0.22 * r], [h * 0.68, 0]]), 8, rim); K.spin([u, r, v], turned([[-h * 0.8, 0.72 * r], [-h * 0.8, 0]]), 6, BLACK);
  K.spin([u, r, v], turned([[-h * 0.85, 0.97 * r], [h * 0.72, r], [h, 0.84 * r], [h * 0.5, f]]), 12, BLACK);
};
export const wheels = (K, list, r = 0.5, w = 0.34, rim) => { for (const [u, v] of list) wheel(K, u, v, r, w, rim); };

