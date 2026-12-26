// The Foxglove's small parts (round 15): the saw-toothed frame of its glass, slanted slats, flush panes.
// Every edge seen from above keeps to one of the aircraft's two directions (`sweep`: metres back for a metre out).
import * as K from '../airframe-kit.js';

const { lerp } = K;

// The frame round the back of the glass, saw-toothed: teeth of skin laid forward over the glass from its last edge, and a thin
// dark seal showing all along them. `edge(a)` is where the glass ends at the turn a (0 to PI over the top).
export function sawFrame({ hood, edge, teeth = 9, deep = 0.13, band = 0.05, uv }) {
  const n = teeth * 2, line = (d, lift) => Array.from({ length: n + 1 }, (_, i) => {
    const a = Math.PI * i / n, z = edge(a) - d(i), p = hood.point(z, a), q = hood.normal(z, a, p), m = Math.hypot(q[0], q[1]) || 1;
    return [p[0] + q[0] / m * lift, p[1] + q[1] / m * lift, z];
  });
  const tip = i => band + (i & 1 ? deep : 0), up = [0, 1, 0];
  return {
    skin: K.surface([line(() => -0.09, 0.009), line(() => -0.046, 0.0195), line(() => band * 0.6, 0.021), line(tip, 0.0165)], uv, up),
    seal: K.surface([line(tip, 0.0165), line(i => tip(i) + 0.014, 0.004)], K.DARK_UV, up),
  };
}

// A grille of slats that lie along one of the two directions: a slanted patch from x0 to x1, its first slat's inner end at z.
export function slats({ x0, x1, z, n = 6, gap = 0.1, deep = 0.045, sweep, y, rim }) {
  const at = (x, d, h) => [x, y(z + d + sweep * Math.abs(x - x0), x) + h, z + d + sweep * Math.abs(x - x0)], xs = [0, 0.5, 1].map(t => lerp(x0, x1, t)), out = [];
  // (dark and thinner than a dot of the picture from the chase camera, they came out as dashes: the painter draws them, where the kit can hand him lines)
  if (rim && K.inked) return { dark: [K.inked(Array.from({ length: n }, (_, i) => ({ uv: xs.map(x => { const p = at(x, i * gap + deep / 2, 0); return rim(p[0], p[1], p[2]); }), w: deep, kind: 'slat' })))], skin: [] };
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
