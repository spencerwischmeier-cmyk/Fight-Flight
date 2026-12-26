// The CD-33 Larkspur's body pieces that the kit has no maker for (round 15): the trunk whose skin runs from the intake's lip
// into the body without a seam, the square back end that closes to a round one, and what is round the foreplane's pivot.
import * as K from '../airframe-kit.js';
import { ductUV } from './duct-look.js';

const { DEG, lerp, clamp, uvTop, uvBottom, DARK_UV } = K;
const LINING = [0.665, 0.975];          // (a flat patch of the paint sheet: near black, matt)
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

// A grid whose paint comes from two places of the sheet: the line of points `cols` (one or two of them) stands there twice, once
// for each, looking the same way, so that no triangle is stretched from one place to the other. `paint(k)` is what lies after k of those lines.
function seamed(rows, cols, paint, ...rest) {
  const wide = rows.map(r => r.flatMap((p, c) => (cols.includes(c) ? [p, p] : [p]))), C = wide[0].length, at = cols.map((c, k) => c + k);
  const g = K.surface(wide, (x, y, z, v, u) => { const c = Math.round(u * (C - 1)); return paint(at.filter(a => c > a).length)(x, z); }, ...rest), N = g.attributes.normal;
  for (let r = 0; r < rows.length; r++) for (const a of at) { const i = r * C + a, j = i + 1, n = unit([N.getX(i) + N.getX(j), N.getY(i) + N.getY(j), N.getZ(i) + N.getZ(j)]); N.setXYZ(i, ...n); N.setXYZ(j, ...n); }
  const I = g.index.array, keep = []; for (let t = 0; t < I.length; t += 3) if (!at.some(a => [0, 1, 2].every(k => I[t + k] % C === a || I[t + k] % C === a + 1))) keep.push(I[t], I[t + 1], I[t + 2]);
  g.setIndex(keep); return { g, C };
}

// How far out the body's side stands at height y.
export function sideX(body, z, y) {
  const f = body.fus(z), up = y >= f.yc; let a = 0, b = f.w;
  for (let i = 0; i < 22; i++) { const m = (a + b) / 2, h = up ? body.topY(z, m) - y : y - body.bottomY(z, m); if (h > 0) a = m; else b = m; }
  return (a + b) / 2;
}

// One intake: an upright letterbox standing off the body's side, `mouth` { x, y, w, h, r } its middle, half-sizes and corner
// radius, `z` its foremost corner (above, next to the body), raked back downward and outward. Its outer skin begins as that
// box and has become the body's own section at `to`: there is no scoop on a body, the trunk is the body.
export function trunk({ body, sign, mouth: M, z, rake = [0.3, 0.5], to, far = false }) {
  const n = far ? 8 : K.GRADE.plain ? 18 : 28;
  // round the box from its upper inner corner over the top, down the outside and back under it (u 0 to 1)
  const box = (u, k) => {
    const w = M.w * k, h = M.h * k, r = Math.min(M.r, w * 0.9), top = 2 * w - r, arc = r * Math.PI / 2, side = 2 * h - 2 * r, L = 2 * top + 2 * arc + side;
    let s = u * L;
    if (s <= top) return [M.x - w + s, M.y + h];
    if ((s -= top) <= arc) { const a = s / r; return [M.x + w - r + Math.sin(a) * r, M.y + h - r + Math.cos(a) * r]; }
    if ((s -= arc) <= side) return [M.x + w, M.y + h - r - s];
    if ((s -= side) <= arc) { const a = s / r; return [M.x + w - r + Math.cos(a) * r, M.y - h + r - Math.sin(a) * r]; }
    return [M.x + w - r - (s - arc), M.y - h];
  };
  const slant = (x, y) => (x - (M.x - M.w)) * rake[0] + (M.y + M.h - y) * rake[1];
  const skinRow = (k, dz) => Array.from({ length: n + 1 }, (_, i) => { const [x, y] = box(i / n, k); return [x, y, z + dz + slant(x, y)]; });
  // the way round the body's own section that belongs to each point of the box: from the shoulder down the side to under the belly
  const angle = u => lerp(66, -72, u) * DEG;
  const on = (zz, a) => { const x = body.fus(zz).w * Math.cos(a); return [x, a >= 0 ? body.topY(zz, x) : body.bottomY(zz, x)]; };
  const steps = far ? [0.5, 1] : [0.05, 0.12, 0.19, 0.27, 0.35, 0.44, 0.53, 0.63, 0.73, 0.83, 0.92, 1], back = steps.map(t => Array.from({ length: n + 1 }, (_, i) => {
    const u = i / n, [bx, by] = box(u, 1), zz = lerp(z + slant(bx, by), to, t), [px, py] = on(to, angle(u)), e = smooth(t * (1 + 0.25 * (1 - u)));          // (the top joins the shoulder first: the foreplane turns beside it)
    const lift = 0.006 * (1 - t);
    return [lerp(bx, px, e) + lift, lerp(by, py, e), zz];
  }));
  const rows = [skinRow(0.93, 0.34), skinRow(0.94, 0.12), skinRow(0.955, 0.025), skinRow(0.975, 0), skinRow(0.99, 0.008), skinRow(1, 0.03), ...back];
  // (both edges run on into the body, so that no crack shows along them)
  const flip = p => [sign * p[0], p[1], p[2]];
  // (at the lip roof and floor stop at the splitter plate; a hand further back they reach the body: that step is the wedge which
  // turns the slow air aside. On top the skin runs up the body in a hollow curve and lies down on it, looking the way it looks)
  const laid = [], under = [], foot = (p, way) => {
    let best = 9, a = 0; for (let k = 14; k < 96; k += 2) { const d = way * k, q = on(p[2], d * DEG), l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < best) { best = l; a = d; } }
    const far = clamp(best * 0.8, 0.05, 0.13), q0 = on(p[2], a * DEG); let e = a, q = q0; while (Math.hypot(q[0] - q0[0], q[1] - q0[1]) < far && Math.abs(e) < 100) q = on(p[2], (e += way) * DEG);
    const m = K.bodyNormal(body, p[2], e * DEG), A = [q[0] + m[0] * 0.002, q[1] + m[1] * 0.002, p[2]];
    return { m, A, B: [lerp((A[0] + p[0]) / 2, q0[0], 0.42), lerp((A[1] + p[1]) / 2, q0[1], 0.42), p[2]] };
  };
  const inward = rows.map((row, r) => {
    const first = row[0], last = row[n]; if (r < 7) return [first, first, ...row, last, last].map(flip);
    const f = foot(first, 1), g = foot(last, -1); laid[r] = f.m; under[r] = g.m;
    return [f.A, f.B, ...row, g.B, g.A].map(flip);
  });
  const mid = [sign * (M.x - M.w), M.y, (z + to) / 2];
  // (the belly's paint and the back's meet along the line that ends in the body's own edge: angle 0)
  const low = Math.round(n * 66 / 138);
  const { g: skin, C: wide } = seamed((far ? inward.slice(3) : inward).reverse(), [low + 2], k => (k ? uvBottom : uvTop), null, mid, false, back.length), own = c => (c > low + 2 ? c - 1 : c);
  // where it has become the body it looks the way the body looks
  {
    const N = skin.attributes.normal, cols = wide, R = rows.length, turn = (i, m, w) => { const v = [lerp(N.getX(i), sign * m[0], w), lerp(N.getY(i), m[1], w), lerp(N.getZ(i), m[2], w)], l = Math.hypot(...v) || 1; N.setXYZ(i, v[0] / l, v[1] / l, v[2] / l); };
    for (let c = 0; c < cols; c++) for (const [q, w] of [[0, 1], [1, 0.6], [2, 0.25]]) turn(q * cols + c, K.bodyNormal(body, lerp(to, z, q * 0.1), angle(clamp((own(c) - 2) / n, 0, 1))), w);
    for (let r = 7; r < R; r++) { turn((R - 1 - r) * cols, laid[r], 1); turn((R - 1 - r) * cols + 1, laid[r], 0.4); turn((R - r) * cols - 1, under[r], 1); turn((R - r) * cols - 2, under[r], 0.4); }
  }
  // inside: a dark duct that bends inward to the engine and ends out of sight
  const m = far ? 6 : 20, ring = (dz, k, rise = 0) => Array.from({ length: m + 1 }, (_, i) => { const a = 2 * Math.PI * i / m, p = q => Math.sign(q) * Math.abs(q) ** 0.3, x = M.x + p(Math.cos(a)) * M.w * k, y = M.y + p(Math.sin(a)) * M.h * k; return [sign * x, y + rise, z + dz + slant(x, y) * (dz < 0.6 ? 1 : 0.4)]; });
  const deep = [sign * M.x, M.y, far ? z - 0.5 : z + 0.5], duct = K.surface(far ? [ring(0.02, 0.96), ring(0.06, 0.02)] : [ring(0.33, 0.93), ring(0.52, 0.85, 0.025), ring(0.72, 0.72, 0.045), ring(0.86, 0.55, 0.05), ring(0.88, 0.02, 0.05)], far ? DARK_UV : ductUV([0.33, 0.52, 0.72, 0.86, 0.88]), null, deep, true);
  // how far out this skin (or the body behind it) stands at a place on its side: for what is fixed to it
  const cols = Array.from({ length: n + 1 }, (_, i) => [skinRow(1, 0.03)[i], ...back.map(r => r[i])]);
  const at = (c, zz) => { let j = 0; while (j < c.length - 2 && zz > c[j + 1][2]) j++; const a = c[j], b = c[j + 1], t = (zz - a[2]) / (b[2] - a[2]); return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; };
  const side = (zz, y) => {
    if (zz >= to) return sideX(body, zz, y);
    let best = 0; for (let i = 0, p = at(cols[0], zz); i < n; i++) { const q = at(cols[i + 1], zz); if ((p[1] - y) * (q[1] - y) <= 0 && p[1] !== q[1]) best = Math.max(best, lerp(p[0], q[0], (y - p[1]) / (q[1] - p[1]))); p = q; }
    return best || sideX(body, zz, y);
  };
  if (far) return { skin: [skin], dark: [duct], side };
  // the plate that keeps the slow air off the mouth: it stands a hand's width off the body and reaches out ahead of the lip
  // (round 19: its front corners are round and its edge as thick as a thumb: with the corners cut across it was a sheet of card)
  const px = M.x - M.w, t = K.GRADE.plain ? 0.012 : 0.018, hi = M.y + M.h, lo = M.y - M.h, ahead = 0.23, edge = (y, dz) => z + slant(px, y) + dz, tall = hi - lo - 0.02, bend = 0.17;
  const VS = K.GRADE.plain ? [0, 0.06, 0.5, 0.94, 1] : [0, 0.012, 0.05, 0.13, 0.5, 0.87, 0.95, 0.988, 1], cutAt = v => { const q = Math.min(1, Math.min(v, 1 - v) * tall / bend); return bend * (1 - Math.sqrt(1 - (1 - q) ** 2)); };
  const face = (x, dz0, dz1) => VS.map(v => { const y = lerp(lo + 0.01, hi - 0.01, v); return [[x, y, edge(y, dz0 + cutAt(v))], [x, y, edge(y, 0.02)], [x, y, edge(y, dz1)]].map(flip); });
  const front = f => f.map(r => r[0]), outF = face(px + t, -ahead, 0.34), inF = face(px - t, -ahead, 0.34), nose = front(face(px, -ahead - t, 0));
  const pale = (x, y, zz) => uvTop(x, zz), plate = [K.surface(outF, pale, [sign, 0, 0]), K.surface(inF, pale, [-sign, 0, 0]), K.surface([front(outF), nose, front(inF)], pale, [0, 0, -1])];
  for (const e of [0, VS.length - 1]) plate.push(K.surface([outF[e], inF[e]], pale, [0, e ? 1 : -1, 0]));
  // the slot between plate and body, shut in the dark a forearm's length in; and the rows of holes that drink the last of it
  const slot = K.surface([0, 1].map(v => { const y = lerp(lo + 0.04, hi - 0.01, v), zz = edge(y, 0.3); return [[sideX(body, zz, y) - 0.04, y, zz], [px, y, zz]].map(flip); }), DARK_UV, [0, 0, -1]);
  const bleed = K.GRADE.plain ? [] : holes({ nx: 3, ny: 13, r: 0.011, face: [sign, 0, 0], at: (i, j) => { const y = lerp(lo + 0.09, hi - 0.09, (j + (i % 2) * 0.5) / 12.5); return [sign * (px + t + 0.002), y, edge(y, -0.13 + i * 0.042)]; } }).map(g => K.flat(g, 0.665, 0.975));          // (sooty, not black: from ahead rows of black dots glittered)
  return { skin: [skin, ...plate, ...bleed], dark: [duct, slot], side };
}

// A wingtip's lamp: a small smooth glass on the tip's edge from z0 to z1 at (x, y), polished like bare steel.
export const lampGlass = (x, y, z0, z1, r = 0.034) => K.pod({ x, y, rx: r, ry: r * 0.8, n: 6, stations: [[z0, 0.1], [lerp(z0, z1, 0.25), 0.8], [lerp(z0, z1, 0.6), 1], [z1, 0.35]], uvTop: () => [0.605, 0.975], uvBottom: () => [0.605, 0.975] });

// The square-shouldered back end closing to a round one just over the pipe's ring: from the body's last section at `z0` to a
// circle of radius r at z1.
export function skirt({ body, y, r, z0, z1, n = 48, rows = 6 }) {
  const start = z0 - 0.05, grid = [];
  for (let i = 0; i <= rows; i++) {
    const t = i / rows, z = lerp(start, z1, t), e = t * t * (3 - 2 * t), row = [];
    for (let c = 0; c <= n; c++) {
      const a = 2 * Math.PI * c / n, w = body.fus(start).w, ca = Math.cos(a), sa = Math.sin(a);
      // (the section where a ray from the pipe's middle meets it: walked out until it is outside)
      let lo = 0, hi = 1.6; for (let k = 0; k < 20; k++) { const m = (lo + hi) / 2, x = m * ca, h = y + m * sa, inside = Math.abs(x) < w && h < body.topY(start, x) && h > body.bottomY(start, x); if (inside) lo = m; else hi = m; }
      const R = lerp(lo + 0.004, r, e);
      row.push([R * ca, y + R * sa, z]);
    }
    grid.push(row);
  }
  const inner = grid[rows].map(p => [p[0] * (1 - 0.03 / r), y + (p[1] - y) * (1 - 0.03 / r), p[2] - 0.004]);
  const { g } = seamed(grid, [n / 2], k => (k ? uvBottom : uvTop), null, [0, y, (z0 + z1) / 2]);
  return { skin: [g], dark: [K.surface([grid[rows], inner], DARK_UV, [0, 0, 1])] };
}

// A flat piece of ring lying on the body's side round a point (the foreplane's pivot): from radius r0 to r1, from angle a0 to a1
// (0 is straight back, 90 up), `lift` off the skin.
export function sideArc({ body, sign, z, y, r0, r1, a0, a1, lift = 0.004, n = 14, uv = DARK_UV, side = null }) {
  const x = side ?? ((zz, yy) => sideX(body, zz, yy)), row = r => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n) * DEG, zz = z + Math.cos(a) * r, yy = y + Math.sin(a) * r; return [sign * (x(zz, yy) + lift), yy, zz]; });
  return K.surface([row(r0), row((r0 + r1) / 2), row(r1)], uv, [sign, 0, 0]);
}

// Rows of small round holes on a surface: `at(i, j)` gives [x, y, z] of each, `face` the way they look, r their size.
export function holes({ at, face, nx, ny, r = 0.011 }) {
  const out = [], up = Math.abs(face[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0];
  const e1 = unit(cross(up, face)), e2 = cross(face, e1);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const p = at(i, j); if (!p) continue;
    const q = k => { const a = Math.PI * (k + 0.5) / 3; return [0, 1, 2].map(d => p[d] + (e1[d] * Math.cos(a) + e2[d] * Math.sin(a)) * r); };
    out.push(K.surface([[q(0), q(1), q(2)], [q(5), q(4), q(3)]], DARK_UV, face));
  }
  return out;
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };

// The fixed shoe the foreplane turns against: the foreplane's own root section, `grow` larger all round, standing out of the
// body's side to a flat face at `x1`. Between it and the foreplane there is a finger's width of dark. `side(z, y)` is the skin.
export function shoe({ sign, st, x1, grow = 0.035, side, K: k = 12 }) {
  const cs = Array.from({ length: k + 1 }, (_, i) => 0.5 - 0.5 * Math.cos(Math.PI * i / k)), L = K.chordOf(st), round = [];
  for (const [f, list] of [[1, cs], [-1, cs.slice(0, -1).reverse().slice(0, -1)]]) for (const c of list) round.push([st.le[1] + f * (K.halfThick(st, c) + grow * Math.min(1, 0.3 + 5 * c, 9 * (1 - c) + 0.15)), lerp(st.le[2], st.te[2], c) + (c < 0.1 ? -grow * (1 - 10 * c) : 0)]);
  round.push(round[0]);
  const ring = (x, s, d = 0) => round.map(([y, z]) => { const yy = st.le[1] + (y - st.le[1]) * s, zz = z + d; return [sign * (x ?? Math.min(side(zz, yy) - 0.02, x1 - 0.03)), yy, zz]; }), mid = [sign * (x1 - 0.1), st.le[1], (st.le[2] + st.te[2]) / 2];
  const outer = ring(x1 - 0.008, 1), face = ring(x1, 0.9);
  const uv = (x, y, z) => uvTop(x, z);
  return { skin: [K.surface([ring(null, 1.18), outer, face], uv, null, mid), K.surface([face, face.map(p => [p[0], st.le[1], p[2]])], uv, [sign, 0, 0])],
    dark: [K.surface([ring(x1 + 0.004, 0.72), ring(x1 + 0.004, 0.72).map(p => [p[0], st.le[1], p[2]])], DARK_UV, [sign, 0, 0])] };
}
