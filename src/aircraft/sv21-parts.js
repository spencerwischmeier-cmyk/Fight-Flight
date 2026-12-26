// The Foxglove's small parts (round 15): ceramic tiles, the saw-toothed frame of its glass, slanted slats, flush panes.
// Every edge seen from above keeps to one of the aircraft's two directions (`sweep`: metres back for a metre out).
import * as K from '../airframe-kit.js';

const { lerp } = K;

// Ceramic tiles laid as diamonds over a deck: each stands `high` proud of a dark bed, with bevelled sides and a finger of
// joint round it. `inside(x, z)` says where the deck is, `y(z, x)` its skin. Each wears the
// paint of its own place on the deck, soot and all; a few, put in later, take one flat spot of the sheet (`other`).
export function tiles({ sweep, half = 0.115, x1, z0, z1, inside, y, uv, other = [], high = 0.012, joint = 0.008 }) {
  const long = half * sweep, pos = [], nor = [], uvs = [], idx = [], bed = [], bev = 0.008;
  const push = (p, n, t) => { pos.push(...p); nor.push(...n); uvs.push(...t); return pos.length / 3 - 1; };
  const rows = Math.ceil((z1 - z0) / long), cols = Math.ceil(x1 / half) + 1;
  for (let r = 0; r <= rows; r++) for (let c = -cols; c <= cols; c++) {
    if ((r + c) & 1) continue;
    const x = c * half, z = z0 + r * long, corner = k => [[x, z - long * k], [x + half * k, z], [x, z + long * k], [x - half * k, z]];
    if (!corner(0.98).every(([a, b]) => inside(a, b))) continue;
    // (no two lie at quite the same height: a hair up or down, as fitted by hand)
    const odd = Math.abs(Math.sin(c * 12.9898 + r * 78.233) * 43758.5453) % 1, h = high + (odd - 0.5) * 0.004, k0 = 1 - joint / half, k1 = k0 - bev / half, mark = other[Math.floor(odd * 20)], t = mark ?? uv(x, z);          // (`other`: spots of the sheet for the ones put in later: one in twenty takes each)
    const top = corner(k1), low = corner(k0), e = 0.02, s = [-(y(z, x + e) - y(z, x - e)) / (2 * e), 1, -(y(z + e, x) - y(z - e, x)) / (2 * e)], l = Math.hypot(...s), n = s.map(v => v / l), T = (p, i) => (mark ? [t[0] + (i & 1) * 2e-4, t[1] + (i >> 1) * 2e-4] : uv(p[0], p[1]));
    const a = top.map((p, i) => push([p[0], y(p[1], p[0]) + h, p[1]], n, T(p, i)));
    idx.push(a[0], a[2], a[1], a[0], a[3], a[2]);
    for (let i = 0; i < 4; i++) {          // its four bevelled sides
      const j = (i + 1) % 4, mx = (top[i][0] + top[j][0]) / 2 - x, mz = (top[i][1] + top[j][1]) / 2 - z, m = Math.hypot(mx, mz), q = [mx / m * 0.35, 0.937, mz / m * 0.35];          // (rounded, not sharp: a steep bevel this thin would glitter from the chase camera)
     
      const v = [push([top[i][0], y(top[i][1], top[i][0]) + h, top[i][1]], q, t), push([top[j][0], y(top[j][1], top[j][0]) + h, top[j][1]], q, t), push([low[j][0], y(low[j][1], low[j][0]) + 0.002, low[j][1]], q, t), push([low[i][0], y(low[i][1], low[i][0]) + 0.002, low[i][1]], q, t)];
      idx.push(v[0], v[1], v[2], v[0], v[2], v[3]);
    }
    bed.push(corner(1.02));
  }
  return { tops: raw(pos, nor, uvs, idx), bed: bed.length ? K.merge(bed.map(q => K.surface([[q[0], q[1]], [q[3], q[2]]].map(r => r.map(([a, b]) => [a, y(b, a) + 0.004, b])), K.DARK_UV, [0, 1, 0]))) : null };
}
// (a piece from bare lists, in the kit's own format: borrow a surface's geometry and give it these points)
function raw(pos, nor, uvs, idx) {
  const g = K.surface([[[0, 0, 0], [1, 0, 0]], [[0, 0, 1], [1, 0, 1]]], K.DARK_UV, [0, 1, 0]), A = g.attributes, make = (a, list) => new a.constructor(new a.array.constructor(list), a.itemSize);
  g.setAttribute('position', make(A.position, pos)); g.setAttribute('normal', make(A.normal, nor)); g.setAttribute('uv', make(A.uv, uvs)); g.setIndex(idx);
  return g;
}

// The frame round the back of the glass, saw-toothed: teeth of skin laid forward over the glass from its last edge, and a thin
// dark seal showing all along them. `edge(a)` is where the glass ends at the turn a (0 to PI over the top).
export function sawFrame({ hood, edge, teeth = 9, deep = 0.13, band = 0.05, uv }) {
  const n = teeth * 2, line = (d, lift) => Array.from({ length: n + 1 }, (_, i) => {
    const a = Math.PI * i / n, z = edge(a) - d(i), p = hood.point(z, a), q = hood.normal(z, a, p), m = Math.hypot(q[0], q[1]) || 1;
    return [p[0] + q[0] / m * lift, p[1] + q[1] / m * lift, z];
  });
  const tip = i => band + (i & 1 ? deep : 0), up = [0, 1, 0];
  return {
    skin: K.surface([line(() => -0.05, 0.013), line(() => band * 0.6, 0.015), line(tip, 0.0135)], uv, up),
    seal: K.surface([line(tip, 0.0135), line(i => tip(i) + 0.014, 0.004)], K.DARK_UV, up),
  };
}

// A grille of slats that lie along one of the two directions: a slanted patch from x0 to x1, its first slat's inner end at z.
export function slats({ x0, x1, z, n = 6, gap = 0.1, deep = 0.045, sweep, y, rim }) {
  const at = (x, d, h) => [x, y(z + d + sweep * Math.abs(x - x0), x) + h, z + d + sweep * Math.abs(x - x0)], xs = [0, 0.5, 1].map(t => lerp(x0, x1, t)), out = [];
  for (let i = 0; i < n; i++) out.push(K.surface([xs.map(x => at(x, i * gap, 0.012)), xs.map(x => at(x, i * gap + deep, 0.006))], K.DARK_UV, [0, 1, 0]));
  // (each slat's lit upper edge, in the skin's paint, stands a finger over the dark behind it)
  const lit = rim ? Array.from({ length: n }, (_, i) => K.surface([xs.map(x => at(x, i * gap + deep, 0.007)), xs.map(x => at(x, i * gap + deep + 0.014, 0.020)), xs.map(x => at(x, (i + 1) * gap - 0.006, 0.013))], rim, [0, 1, 0])) : [];
  return { dark: out, skin: lit };
}

// A flush diamond pane or panel on the skin: middle, half its width; `at` 1 on top, -1 underneath.
export const diamond = ({ x, z, half, sweep, y, up = 1, lift = 0.006, uv }) => {
  const p = (dx, dz) => [x + dx, y(z + dz, x + dx) + up * lift, z + dz], l = half * sweep;
  return K.surface([[p(0, -l), p(half / 2, -l / 2), p(half, 0)], [p(-half / 2, -l / 2), p(0, 0), p(half / 2, l / 2)], [p(-half, 0), p(-half / 2, l / 2), p(0, l)]], uv, [0, up, 0]);
};

// A door or a blanket of soft covering that stands a few millimetres proud of the skin: long sides along the flow, both ends
// saw-toothed (`teeth` of them from x0 to x1), its rim catching the light. `y(z, x)` is the skin, up -1 underneath.
export function plateau({ x0, x1, z0, z1, teeth = 2, sweep, y, up = 1, proud = 0.008, uv }) {
  const n = teeth * 2, w = Math.abs(x1 - x0) / n, end = i => (i & 1 ? 0 : w * sweep), rows = [0, 0.33, 0.67, 1].map(t => Array.from({ length: n + 1 }, (_, i) => { const x = lerp(x0, x1, i / n), z = lerp(z0 + end(i), z1 - end(i), t); return [x, y(z, x) + up * proud, z]; }));
  return K.slab(rows, 0.016, uv, [0, up, 0]);
}
