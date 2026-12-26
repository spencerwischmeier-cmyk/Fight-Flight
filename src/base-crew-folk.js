// The people of the airfield as shapes (base-crew.js makes them stand, walk and wave): modelled bodies, not peeled cylinders. Each part is one skin
// drawn over a short table of outlines, with creases pressed into it, and the shade that gathers in armpits, under hems and chins is painted in.
// The same tables make three kinds of a man: `fine` 2 for the few a camera stands beside, 1 for the rest, 0 for those too far off to have a face.
import { PANE, BLACK, GLASS } from './base-yard-kit.js';

const TAU = Math.PI * 2, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), bell = (x, m, w) => Math.exp(-(((x - m) / w) ** 2)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const TRADE = { yellow: [[0.44, 0.42, 0.05], [0.42, 0.36, 0.05]], green: [[0.055, 0.15, 0.065], [0.06, 0.14, 0.065]], red: [[0.29, 0.04, 0.03], [0.29, 0.045, 0.035]], brown: [[0.24, 0.13, 0.06], [0.22, 0.13, 0.07]], blue: [[0.045, 0.085, 0.19], [0.05, 0.09, 0.19]], white: [[0.42, 0.42, 0.40], [0.45, 0.45, 0.43]], orange: [[0.50, 0.15, 0.025], [0.46, 0.14, 0.025]], pilot: [[0.15, 0.17, 0.10], [0.42, 0.43, 0.42]] };
const SKINS = [[0.42, 0.25, 0.165], [0.36, 0.20, 0.125], [0.17, 0.085, 0.05], [0.45, 0.28, 0.19]], BAND = [0.60, 0.61, 0.55], BOOT = [0.035, 0.030, 0.026], STRAP = [0.05, 0.05, 0.05], CUP = [0.55, 0.33, 0.03], SHINE = 0.7, SHELL_COAT = -0.25;      // (SHINE: the tape on their clothes throws the lamps' light back after dark); SHELL_COAT: a helmet is smooth paint, not cloth

// one row of a table: height, how far it goes forward, back and to each side, and where its middle is. Between the rows a smooth curve
const row = (T, t, i) => {
  const n = T.length - 1, k = Math.min(n - 1, Math.max(0, Math.floor(t))), f = t - k, at = j => T[clamp(j, 0, n)][i] ?? 0, a = at(k - 1), b = at(k), c = at(k + 1), d = at(k + 2);
  if (i === 0) return b + (c - b) * f;                       // (heights stay in their order)
  const m0 = (c - a) / 2, m1 = (d - b) / 2; return b + f * (m0 + f * (3 * (c - b) - 2 * m0 - m1 + f * (m0 + m1 - 2 * (c - b))));
};
// a skin over table T: `down` steps from one row to the next (or a list of the places to cut at), `round` corners; `e` below 1 is boxier than an oval; press(a, y) metres in or out;
// col(y, a, t) its colour; `cut` heights where the colour changes sharply
function skin(K, T, down, round, col, { e = 1, press, a = 0, from = 0, to = TAU } = {}) {
  const n = T.length - 1, at = Array.isArray(down) ? down : null, steps = at ? at.length - 1 : Math.max(1, Math.round(n * down)), ring = t => [0, 1, 2, 3, 4, 5].map(i => row(T, t, i)), on = (r, g) => {
    const y = r[0], c = Math.cos(g), s = Math.sin(g), p = press ? press(g, y) : 0, w = Math.max(0.004, r[c > 0 ? 1 : 2] + p), z = Math.max(0.004, r[3] + p);
    return [r[4] + Math.sign(c) * Math.abs(c) ** e * w, y, r[5] + Math.sign(s) * Math.abs(s) ** e * z];
  }, P = (t, g) => on(ring(t), g), first = [];
  for (let i = 0; i <= steps; i++) {
    const t = at ? at[i] : i / steps * n, here = ring(t), under = ring(Math.max(0, t - 0.06)), over = ring(Math.min(n, t + 0.06)), y = here[0]; first.push(-1);
    for (let j = 0; j <= round; j++) {
      const g = from + (to - from) * j / round, p = on(here, g), A = on(under, g), B = on(over, g), C = on(here, g - 0.06), D = on(here, g + 0.06), x = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], z = [D[0] - C[0], D[1] - C[1], D[2] - C[2]];
      let N = [x[1] * z[2] - x[2] * z[1], x[2] * z[0] - x[0] * z[2], x[0] * z[1] - x[1] * z[0]]; const l = Math.hypot(...N); N = l > 1e-9 ? N.map(q => q / l) : [0, i ? 1 : -1, 0];
      const o = K.raw(p, N, col(y, g, t), a); if (!j) first[i] = o;
    }
    if (i) for (let j = 0; j < round; j++) { const p = first[i - 1] + j, q = first[i] + j; K.idx.push(p, p + 1, q + 1, p, q + 1, q); }
  }
  K.mark(); return P;
}
// a round thing along a line of points, thick as `r` says at each
export function pipe(K, pts, r, n, col, a = 0) {
  let last = 0; pts.forEach((p, i) => {
    const q = pts[Math.max(0, i - 1)], s = pts[Math.min(pts.length - 1, i + 1)], d = [s[0] - q[0], s[1] - q[1], s[2] - q[2]], l = Math.hypot(...d) || 1, D = d.map(x => x / l), e = Math.abs(D[2]) < 0.8 ? [D[1], -D[0], 0] : [0, D[2], -D[1]], m = Math.hypot(...e), E = e.map(x => x / m), F = [D[1] * E[2] - D[2] * E[1], D[2] * E[0] - D[0] * E[2], D[0] * E[1] - D[1] * E[0]];
    for (let j = 0; j <= n; j++) { const t = j / n * TAU, c = Math.cos(t), z = Math.sin(t), N = E.map((x, k) => x * c + F[k] * z), o = K.raw(p.map((x, k) => x + N[k] * r[i]), N, typeof col === 'function' ? col(i) : col, a); if (!j) { if (i) for (let k = 0; k < n; k++) K.idx.push(last + k, last + k + 1, o + k + 1, last + k, o + k + 1, o + k); last = o; } }
  });
  K.mark();
}
// the same line with bends in place of corners, `m` steps to a stretch
export const bent = (pts, m) => Array.from({ length: (pts.length - 1) * m + 1 }, (_, i) => { const t = i / m, k = Math.min(pts.length - 2, Math.floor(t)), f = t - k, p = j => pts[clamp(j, 0, pts.length - 1)]; return [0, 1, 2].map(q => { const a = p(k - 1)[q], b = p(k)[q], c = p(k + 1)[q], d = p(k + 2)[q]; return b + f * ((c - a) / 2 + f * (a - 2.5 * b + 2 * c - d / 2 + f * (1.5 * (b - c) + (d - a) / 2))); }); });
// a strip of cloth or tape lying on a skin P along a line of [t, angle] points, `w` wide across
function tape(K, P, pts, w, col, lift = 0.004, a = 0) {
  let last = -1; for (let i = 0; i < pts.length; i++) {
    const [t, g] = pts[i], p = P(t, g), q = P(...pts[Math.min(pts.length - 1, i + 1)]), o = P(...pts[Math.max(0, i - 1)]), A = P(t, g - 0.05), B = P(t, g + 0.05), z = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], up = P(Math.min(t + 0.1, 99), g), dn = P(Math.max(t - 0.1, 0), g), y = [up[0] - dn[0], up[1] - dn[1], up[2] - dn[2]];
    let N = [y[1] * z[2] - y[2] * z[1], y[2] * z[0] - y[0] * z[2], y[0] * z[1] - y[1] * z[0]]; const l = Math.hypot(...N) || 1; N = N.map(x => x / l);
    const d = [q[0] - o[0], q[1] - o[1], q[2] - o[2]], s = [d[1] * N[2] - d[2] * N[1], d[2] * N[0] - d[0] * N[2], d[0] * N[1] - d[1] * N[0]], m = Math.hypot(...s) || 1, at = k => K.raw(p.map((x, r) => x + N[r] * lift + s[r] / m * k * w / 2), N, col, a), e = at(-1); at(1);
    if (last >= 0) K.idx.push(last, last + 1, e + 1, last, e + 1, e); last = e;
  }
  K.mark();
}
const dim = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

// ---- the tables, in metres from each part's own joint
const TORSO = [[0.055, 0.118, 0.128, 0.170], [0.075, 0.136, 0.140, 0.186], [0.13, 0.130, 0.130, 0.176], [0.20, 0.127, 0.122, 0.168], [0.28, 0.136, 0.128, 0.180], [0.36, 0.146, 0.136, 0.195], [0.43, 0.140, 0.140, 0.203], [0.48, 0.118, 0.134, 0.212], [0.52, 0.092, 0.116, 0.188], [0.55, 0.074, 0.098, 0.128], [0.575, 0.064, 0.078, 0.080], [0.60, 0.060, 0.066, 0.066, 0.004]];
const HIPS = [[-0.13, 0.055, 0.06, 0.10], [-0.10, 0.098, 0.110, 0.150], [-0.04, 0.114, 0.136, 0.176], [0.02, 0.114, 0.130, 0.172], [0.07, 0.108, 0.112, 0.160], [0.10, 0.108, 0.108, 0.158]];
const NECK = [[0.55, 0.058, 0.062, 0.060, 0.0], [0.60, 0.052, 0.058, 0.055, 0.004], [0.66, 0.050, 0.058, 0.054, 0.010]];
const UPPER_ARM = [[-0.335, 0.004, 0.004, 0.004], [-0.322, 0.036, 0.038, 0.036], [-0.285, 0.047, 0.049, 0.047], [-0.22, 0.049, 0.049, 0.047], [-0.14, 0.056, 0.055, 0.052], [-0.06, 0.066, 0.065, 0.060, 0, 0.004], [0.0, 0.070, 0.071, 0.064, 0, 0.015], [0.04, 0.060, 0.062, 0.056, 0, 0.027], [0.062, 0.036, 0.038, 0.034, 0, 0.036], [0.070, 0.004, 0.004, 0.004, 0, 0.040]];
const FOREARM = [[-0.268, 0.030, 0.030, 0.030], [-0.262, 0.039, 0.039, 0.038], [-0.235, 0.036, 0.036, 0.035], [-0.17, 0.041, 0.041, 0.038], [-0.08, 0.048, 0.047, 0.045], [0.0, 0.047, 0.048, 0.046], [0.034, 0.036, 0.036, 0.035], [0.046, 0.004, 0.004, 0.004]];
const PALM = [[-0.352, 0.030, 0.030, 0.010], [-0.340, 0.041, 0.041, 0.014], [-0.30, 0.044, 0.042, 0.017], [-0.268, 0.034, 0.034, 0.020], [-0.25, 0.031, 0.031, 0.025], [-0.225, 0.042, 0.042, 0.040]];
const THIGH = [[-0.505, 0.004, 0.004, 0.004], [-0.492, 0.046, 0.044, 0.046], [-0.45, 0.071, 0.067, 0.067], [-0.38, 0.075, 0.072, 0.071], [-0.26, 0.083, 0.086, 0.081], [-0.12, 0.093, 0.100, 0.090], [-0.02, 0.098, 0.112, 0.093], [0.05, 0.092, 0.108, 0.082], [0.09, 0.05, 0.06, 0.05], [0.10, 0.004, 0.004, 0.004]];
const SHIN = [[-0.405, 0.062, 0.064, 0.060], [-0.397, 0.080, 0.084, 0.076], [-0.355, 0.080, 0.084, 0.076], [-0.31, 0.071, 0.077, 0.070], [-0.22, 0.068, 0.078, 0.070], [-0.12, 0.067, 0.082, 0.071], [-0.03, 0.069, 0.071, 0.068], [0.02, 0.067, 0.062, 0.065], [0.05, 0.04, 0.04, 0.04], [0.06, 0.004, 0.004, 0.004]];
const SHOE = [[-0.4625, 0.150, 0.072, 0.047, 0.022], [-0.461, 0.158, 0.078, 0.053, 0.022], [-0.437, 0.160, 0.078, 0.053, 0.022], [-0.432, 0.150, 0.072, 0.048, 0.022], [-0.405, 0.138, 0.070, 0.047, 0.018], [-0.378, 0.092, 0.066, 0.045, 0.010], [-0.35, 0.062, 0.062, 0.046, 0.002], [-0.32, 0.058, 0.060, 0.050, 0]];
const HEAD = [[-0.030, 0.020, 0.030, 0.020, 0.050], [-0.022, 0.044, 0.050, 0.036, 0.046], [0.002, 0.060, 0.072, 0.052, 0.036], [0.035, 0.074, 0.088, 0.063, 0.022], [0.075, 0.085, 0.099, 0.070, 0.012], [0.115, 0.091, 0.105, 0.076, 0.005], [0.155, 0.094, 0.107, 0.078, 0.001], [0.195, 0.088, 0.104, 0.075, -0.002], [0.228, 0.068, 0.085, 0.062, -0.004], [0.250, 0.034, 0.044, 0.034, -0.006], [0.256, 0.004, 0.004, 0.004, -0.006]];
const SHELL = [[0.122, 0.106, 0.122, 0.094, -0.001], [0.130, 0.112, 0.128, 0.099, -0.001], [0.165, 0.112, 0.127, 0.099, -0.001], [0.205, 0.105, 0.122, 0.093, -0.003], [0.240, 0.084, 0.101, 0.076, -0.004], [0.264, 0.045, 0.055, 0.044, -0.006], [0.271, 0.004, 0.004, 0.004, -0.006]];

// ---- a glove with fingers. `out`: which side of him it is; how: 'rest', 'grip' (round a wand), 'thumb', 'flat'
function glove(K, out, how, col, fine) {
  skin(K, PALM, fine > 1 ? 1 : [0.6, 2, 5], fine > 1 ? 7 : 4, y => dim(col, y > -0.245 ? 0.8 : 1)); const inn = -out, n = 4, many = fine > 1 ? 4 : 1;
  const bend = { rest: [0.35, 0.95, 1.25], grip: [1.45, 2.95, 4.2], thumb: [1.5, 3.0, 4.3], flat: [0.03, 0.06, 0.08] }[how];
  for (let f = 0; f < many; f++) {
    const u = many > 1 ? 0.030 - f * 0.020 : 0, len = [0.031, 0.034, 0.032, 0.026][f], pts = [[u, -0.335, 0]]; let y = -0.352, v = 0; pts.push([u, y, v]);
    for (let j = 0; j < 3; j++) { const b = bend[j] * (1 + 0.08 * f); y -= Math.cos(b) * len; v += inn * Math.sin(b) * len; pts.push([u, y, v]); }
    pipe(K, fine > 1 ? pts : [pts[0], pts[2], pts[4]], fine > 1 ? [0.010, 0.0112, 0.0105, 0.0098, 0.004] : [0.030, 0.026, 0.012], n, i => dim(col, i > 1 ? 0.92 : 0.8));
  }
  const T = { rest: [[0.026, -0.275, 0], [0.048, -0.305, inn * 0.012], [0.052, -0.335, inn * 0.022], [0.046, -0.358, inn * 0.028]], grip: [[0.026, -0.275, 0], [0.050, -0.300, inn * 0.018], [0.044, -0.330, inn * 0.036], [0.024, -0.345, inn * 0.040]], thumb: [[0.022, -0.280, 0], [0.050, -0.305, inn * 0.008], [0.078, -0.312, inn * 0.008], [0.106, -0.306, inn * 0.006]], flat: [[0.026, -0.275, 0], [0.050, -0.300, 0], [0.056, -0.330, 0], [0.050, -0.355, 0]] }[how];
  pipe(K, fine > 1 ? T : [T[0], T[1], T[3]], fine > 1 ? [0.014, 0.0135, 0.012, 0.005] : [0.014, 0.013, 0.007], n, col);
}

// ---- the whole man, on ten bones from K.bone on. `hands`: left and right; `wands`: two lit sticks; `k` sets him apart from the next
export function folk(K, trade, { fine = 1, pose = '', wands = false, hands = ['rest', 'rest'], k = 0 } = {}) {
  const [vest, hat] = TRADE[trade], pilot = trade === 'pilot', cloth = pilot ? [0.115, 0.13, 0.075] : k % 3 === 1 ? [0.085, 0.085, 0.075] : [0.040, 0.047, 0.070], face = SKINS[(k * 7 + 1) % 4], base = K.bone, best = fine > 1, some = fine > 0, R = (a, b, c) => [a, b, c][fine];
  const sleeve = pilot ? cloth : vest, hand = trade === 'yellow' || trade === 'white' ? [0.10, 0.09, 0.07] : trade === 'pilot' ? [0.16, 0.16, 0.10] : [0.055, 0.05, 0.045];
  // the seat of his trousers and the shirt over it
  skin(K, HIPS, R([0, 2, 4], [0, 1.5, 3, 5], 0.8), R(5, 7, 14), (y, a) => dim(cloth, 0.45 + 0.55 * smooth(-0.13, -0.03, y) * (1 - 0.35 * smooth(0.04, 0.09, y))), { e: 0.92 });
  const crease = (a, y) => 0.0042 * Math.sin(y * 95 + 2.2 * Math.sin(a * 2 + k)) * bell(y, 0.17, 0.09) + 0.0035 * Math.sin(a * 9 + y * 26 + k) * bell(y, 0.085, 0.05) + 0.004 * Math.sin((y * 60 - Math.abs(Math.sin(a)) * 9)) * bell(y, 0.40, 0.06) * Math.abs(Math.cos(a));
  const chest = (y, a) => { const armpit = bell(Math.abs(Math.sin(a)), 1, 0.35) * bell(y, 0.37, 0.08); return dim(!some && (y > 0.15 && y < 0.22 || y > 0.33 && y < 0.38) ? BAND : vest, (1 - 0.32 * armpit) * (0.72 + 0.28 * smooth(0.06, 0.14, y)) * (1 - 0.35 * smooth(0.55, 0.60, y)) * (best ? 1 + 24 * crease(a, y) : 1)); };
  const P = skin(K, TORSO, R([0, 4, 6.7, 9.5], [0, 1, 3, 5, 7, 8.5, 10.5], 1.25), R(5, 9, 20), chest, { e: 0.88, press: best ? crease : null });
  if (some) skin(K, NECK, 0.5, R(5, 5, 9), y => dim(face, 0.55 + 0.3 * smooth(0.6, 0.66, y)), { a: 0.001 });
  if (some) {
    const N = best ? 20 : 9, round = t => Array.from({ length: N + 1 }, (_, i) => [t, i / N * TAU]), up = (g, a, b, n = best ? 7 : 3) => Array.from({ length: n + 1 }, (_, i) => [a + (b - a) * i / n, g(i / n)]);
    if (!pilot) {
      for (const t of [2.75, 5.0]) { if (best) tape(K, P, round(t), 0.064, dim(vest, 0.55), 0.0075); tape(K, P, round(t), 0.050, BAND, 0.0105, SHINE); }                                                   // two pale bands round him and one over each shoulder
      if (best) for (const s of [-1, 1]) { tape(K, P, up(q => s * (0.62 + 0.28 * q * q), 2.9, 8.6), 0.045, BAND, 0.0125, SHINE); tape(K, P, up(q => Math.PI - s * (0.62 + 0.28 * q * q), 2.9, 8.6), 0.045, BAND, 0.0125, SHINE); }
      tape(K, P, up(() => 0, 0.4, 10.4), best ? 0.010 : 0.014, dim(vest, 0.35), 0.0135);                                        // the zip
      if (best) K.box(-0.139, 0.0, 0.405, 0.47, 0.016, 0.17, dim(vest, 0.6));
      K.box(-0.02, 0.180, 0.02, 0.135, 0.06, 0.035, BLACK); if (best) { pipe(K, [[-0.035, 0.13, 0.180], [-0.037, 0.27, 0.186]], [0.007, 0.004], 5, BLACK); pipe(K, [[0.0, 0.13, 0.186], [0.05, 0.20, 0.168], [0.09, 0.33, 0.13], [0.10, 0.42, 0.11]], [0.004, 0.004, 0.004, 0.004], 4, BLACK); K.box(0.132, 0.10, 0.40, 0.455, 0.022, 0.038, BLACK); }
    } else {
      for (const s of [-1, 1]) { tape(K, P, up(q => s * (0.5 + 0.3 * q), 1.4, 8.6), 0.055, STRAP, 0.010); tape(K, P, up(q => Math.PI - s * (0.4 + 0.3 * q), 1.4, 8.6), 0.055, STRAP, 0.010); K.block(0.140, s * 0.085, 0.17, 0.27, 0.05, 0.10, dim(vest, 0.8), 0, 0.012); }
      tape(K, P, round(3.7), 0.045, STRAP, 0.010); tape(K, P, round(1.4), 0.040, STRAP, 0.008); skin(K, [[0.555, 0.085, 0.095, 0.105], [0.585, 0.092, 0.100, 0.100], [0.61, 0.080, 0.090, 0.088]], 1, best ? 14 : 8, () => dim(vest, 0.75));
    }
    if (best) skin(K, [[0.040, 0.116, 0.121, 0.168], [0.060, 0.116, 0.120, 0.168]], 1, 14, () => STRAP);      // the belt under the hem
    const y = 0.578; if (best) skin(K, [[y, 0.066, 0.078, 0.080], [y + 0.022, 0.070, 0.078, 0.078, 0.002], [y + 0.036, 0.062, 0.070, 0.068, 0.006]], 1, 14, q => dim(vest, 0.62 + 6 * (q - y)));      // his collar
  }
  // ---- the head, turning about the top of the neck
  K.bone = base + 1;
  const brow = (a, y) => { const f = Math.cos(a) > 0 ? 1 : 0; return f * (0.004 * bell(y, 0.152, 0.018) * bell(Math.sin(a), 0, 0.6) - 0.009 * bell(y, 0.118, 0.016) * (bell(Math.sin(a), 0.42, 0.22) + bell(Math.sin(a), -0.42, 0.22)) + 0.005 * bell(y, 0.075, 0.025) * (bell(Math.sin(a), 0.6, 0.25) + bell(Math.sin(a), -0.6, 0.25)) + 0.006 * bell(y, 0.050, 0.010) * bell(Math.sin(a), 0, 0.3) + 0.006 * bell(y, 0.004, 0.014) * bell(Math.sin(a), 0, 0.35)); };
  const look = (y, a) => { const f = Math.cos(a) > 0.2, s = Math.sin(a); let q = dim(face, 0.62 + 0.38 * smooth(-0.03, 0.06, y)); if (f && best) { const lip = bell(y, 0.050, 0.009) * bell(s, 0, 0.32); q = [q[0] * (1 - 0.18 * lip), q[1] * (1 - 0.45 * lip), q[2] * (1 - 0.40 * lip)]; const chin = bell(y, 0.012, 0.035) * (k % 2 ? 0.28 : 0.1); q = dim(q, 1 - chin); } if (!f && y > 0.03) q = dim(k % 3 ? [0.05, 0.035, 0.025] : [0.12, 0.08, 0.045], 1); return q; };
  skin(K, HEAD, R([1, 3.5, 6], [0, 1, 2.5, 4, 6], [0, 0.5, 1, 1.5, 2, 2.6, 3.2, 3.8, 4.4, 5, 5.6, 6.4]), R(5, 7, 18), look, { e: 0.96, press: best ? brow : null, a: 0.001 });
  if (best) { pipe(K, [[0.094, 0.128, 0], [0.108, 0.103, 0], [0.114, 0.084, 0], [0.094, 0.070, 0]], [0.007, 0.010, 0.0145, 0.009], 7, i => dim(face, i === 3 ? 0.55 : 1.04), 0.001); if (!pilot) for (const s of [-1, 1]) pipe(K, [[0.004, 0.075, s * 0.074], [0.010, 0.02, s * 0.066], [0.045, -0.024, s * 0.034], [0.062, -0.026, 0]], [0.005, 0.005, 0.005, 0.005], 4, STRAP); }
  // helmet: a shell with a dark rubber edge, lower at the back than over the eyes
  const cap = skin(K, SHELL, R([0, 2.5, 4.5, 6], [0, 1, 2.5, 4, 5, 6], [0, 0.9, 1, 2, 3, 3.6, 4.2, 5, 6]), R(5, 8, 18), (y, a, t) => (t < 0.9 && some ? STRAP : dim(hat, 0.8 + 0.25 * smooth(0.13, 0.25, y))), { e: 0.95, a: SHELL_COAT });
  skin(K, [[pilot ? 0.035 : 0.06, -0.02, 0.118, 0.090], [0.10, -0.02, 0.124, 0.096], [0.135, -0.02, 0.127, 0.098]], 1, R(3, 4, 10), y => dim(hat, 0.62 + 4 * (y - 0.06)), { from: Math.PI * 0.5, to: Math.PI * 1.5, a: SHELL_COAT });      // the flap at his nape
  if (best) { tape(K, cap, Array.from({ length: 17 }, (_, i) => [4.6 * Math.sin(i / 16 * Math.PI) + 0.9, i < 8.5 ? 0 : Math.PI]), 0.03, BAND, 0.006, SHINE); }
  if (some) {
    // goggles: a black frame that lies on the face, glass in it, a strap round the helmet
    if (best) skin(K, [[0.084, 0.100, 0.05, 0.082, 0.004], [0.092, 0.115, 0.05, 0.091, 0.004], [0.142, 0.118, 0.05, 0.093, 0.004], [0.152, 0.106, 0.05, 0.084, 0.004]], 1, best ? 14 : 8, () => STRAP, { from: -1.35, to: 1.35, e: 0.9 });
    skin(K, [[0.098, 0.1180, 0.05, 0.0930, 0.004], [0.117, 0.1235, 0.05, 0.0960, 0.004], [0.136, 0.1205, 0.05, 0.0950, 0.004]], best ? 1 : [0, 2], best ? 12 : 5, () => (pilot ? [0.03, 0.03, 0.03] : k % 2 ? [0.07, 0.045, 0.012] : GLASS), { from: -1.05, to: 1.05, e: 0.9, a: PANE });
    if (!pilot && best) skin(K, [[0.128, 0.115, 0.131, 0.102], [0.150, 0.115, 0.131, 0.102]], 1, best ? 14 : 8, () => STRAP, { from: 1.2, to: TAU - 1.2 });
    // ear defenders with a cushion, and a microphone before the mouth
    for (const s of [-1, 1]) { const f = l => (s < 0 ? l.map(([x, r]) => [-x, r]).reverse() : l), c = [0.004, 0.092, s * 0.082]; if (best) K.spin(c, f([[0.0, 0.034], [0.016, 0.043], [0.017, 0.038]]), 12, STRAP); K.spin(c, f(best ? [[0.014, 0.039], [0.036, 0.040], [0.047, 0.030], [0.050, 0]] : [[0, 0.041], [0.040, 0.038], [0.048, 0]]), best ? 12 : 6, pilot ? dim(hat, 0.6) : CUP); }
    if (pose === 'glasses') for (const s of [-1, 1]) K.log([0.12, 0.118, s * 0.034], [0.24, 0.124, s * 0.040], 0.030, 9, BLACK);      // binoculars at his eyes
    if (pilot) { skin(K, [[-0.020, 0.040, 0.02, 0.030, 0.075], [0.03, 0.062, 0.02, 0.044, 0.070], [0.078, 0.050, 0.02, 0.034, 0.072]], 1, best ? 12 : 7, () => [0.045, 0.05, 0.05], { from: -1.7, to: 1.7 }); if (best) pipe(K, [[0.13, 0.0, 0], [0.145, -0.06, 0.01], [0.13, -0.14, 0.05], [0.13, -0.20, 0.10]], [0.016, 0.016, 0.016, 0.014], 7, [0.06, 0.065, 0.06]); }
    else if (best) pipe(K, [[0.02, 0.070, -0.122], [0.075, 0.046, -0.092], [0.112, 0.044, -0.030], [0.114, 0.045, -0.012]], [0.0035, 0.0035, 0.0035, 0.010], 5, BLACK);
  }
  // ---- arms
  for (const [j, s] of [[2, -1], [4, 1]]) {
    const mir = T => T.map(r => [r[0], r[1], r[2], r[3], r[4] ?? 0, -s * (r[5] ?? 0)]), fold = (a, y) => 0.0045 * Math.sin(y * 150 + 1.8 * Math.sin(a + k) + s) * (bell(y, -0.25, 0.07) + 0.5 * bell(y, -0.06, 0.05)), fold2 = (a, y) => 0.0038 * Math.sin(y * 165 + 2 * Math.sin(a + k * 2)) * (bell(y, -0.02, 0.06) + 0.8 * bell(y, -0.21, 0.04));
    K.bone = base + j; skin(K, mir(UPPER_ARM), R([2, 5.5, 8.4], [1, 2.4, 5, 7, 8.4], 1.25), R(4, 6, 11), (y, a) => dim(sleeve, (1 - 0.30 * bell(Math.sin(a), -s, 0.7) * smooth(-0.24, -0.10, y) * (1 - smooth(-0.05, 0.02, y))) * (best ? 1 + 26 * fold(a, y) : 1)), { press: best ? fold : null });
    if (best && !pilot) { const Q = (t, g) => [Math.cos(g) * 0.0635, -0.115 + (t - 1) * 0.05, Math.sin(g) * 0.0605 - s * 0.002]; tape(K, Q, Array.from({ length: 13 }, (_, i) => [1, i / 12 * TAU]), 0.045, BAND, 0.002, SHINE); }
    K.bone = base + j + 1; skin(K, FOREARM, R([1, 5.3], [0.8, 3, 5, 6.4], 1.3), R(4, 6, 11), (y, a) => dim(sleeve, best ? (1 + 26 * fold2(a, y)) * (0.8 + 0.2 * smooth(-0.262, -0.22, y)) : 1), { press: best ? fold2 : null });
    if (some) glove(K, s, wands ? 'grip' : hands[s < 0 ? 0 : 1], hand, fine); else skin(K, [[-0.40, 0.022, 0.022, 0.012], [-0.33, 0.044, 0.042, 0.020], [-0.25, 0.034, 0.034, 0.028]], 0.5, 4, () => hand);
    if (wands) { const v = -s * 0.026; K.turn(0.02, v, [[0, -0.44], [0.034, -0.43], [0.030, -0.40], [0.019, -0.385], [0.018, -0.24], [0, -0.235]], best ? 10 : 6, BLACK); K.turn(0.02, v, [[0, -0.80], [0.018, -0.795], [0.026, -0.77], [0.031, -0.43]], best ? 12 : 7, [1, 0.16, 0.03], 1); }
  }
  // ---- legs
  for (const [j, s] of [[6, -1], [8, 1]]) {
    const inside = (y, a) => bell(Math.sin(a), -s, 0.8), f1 = (a, y) => 0.0075 * Math.sin(y * 105 + 2.4 * Math.sin(a * 1 + k + s)) * (bell(y, -0.44, 0.06) + 0.7 * bell(y, 0.0, 0.06)) + 0.0045 * Math.sin(a * 3 + y * 34 + k) * bell(y, -0.22, 0.16), f2 = (a, y) => 0.0085 * Math.sin(y * 125 + 1.6 * Math.sin(a + s + k)) * bell(y, -0.345, 0.05) + 0.006 * Math.sin(y * 115 + 2 * Math.sin(a)) * bell(y, -0.02, 0.06) + 0.0045 * Math.sin(a * 2 + y * 38 + k) * bell(y, -0.18, 0.1);
    K.bone = base + j; skin(K, THIGH, R([1.6, 5, 8], [1, 2.4, 5, 7, 8.5], 1.2), R(5, 7, 13), (y, a) => dim(cloth, (1 - 0.45 * inside(y, a) * smooth(-0.4, -0.02, y)) * (best ? 1 + 34 * f1(a, y) : 1)), { press: best ? f1 : null });
    if (best) { K.block(-0.005, s * 0.071, -0.37, -0.20, 0.13, 0.030, dim(cloth, 0.9), 0, 0.009); K.box(-0.005, s * 0.078, -0.225, -0.185, 0.138, 0.024, dim(cloth, 0.75)); }
    K.bone = base + j + 1; skin(K, SHIN, R([1, 7.6], [0, 1, 3.4, 5.4, 7.6], 1.25), R(5, 7, 13), (y, a) => dim(cloth, (0.7 + 0.3 * smooth(-0.40, -0.35, y)) * (best ? 1 + 34 * f2(a, y) : 1)), { press: best ? f2 : null });
    skin(K, SHOE, R([1, 3, 6.6], [1, 2.4, 4.4, 7], 1), R(5, 7, 13), (y, a) => (y < -0.434 ? dim(BOOT, 0.55) : dim(BOOT, 1 + 0.5 * bell(Math.cos(a), 1, 0.3) * bell(y, -0.415, 0.02))), { e: 0.86 });
    if (best) for (let q = 0; q < 4; q++) K.box(0.092 - q * 0.013, 0, -0.392 + q * 0.012, -0.386 + q * 0.012, 0.012, 0.052 - q * 0.003, dim(BOOT, 1.9));      // laces
    if (best && !pilot) { const Q = (t, g) => [Math.cos(g) * (Math.cos(g) > 0 ? 0.0755 : 0.087), -0.20 + (t - 1) * 0.05, Math.sin(g) * 0.0785]; tape(K, Q, Array.from({ length: 13 }, (_, i) => [1, i / 12 * TAU]), 0.045, BAND, 0.002, SHINE); }
  }
  K.bone = base;
}
