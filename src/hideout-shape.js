// The Underquay: an invented yard hidden in the cliffs of Cleftmoor's gorge. This file is its shapes and where they
// stand, nothing else (src/hideout.js fights it, src/hideout-look.js draws it). Metres, true size.
//
//   the dock      a mouth of cast concrete in a shoulder of rock at the dead end of the falls' arm, two steel gates that
//                 swing out over the water, and behind them a lit hall with a half-built ship in it, bow to the gates.
//                 Its own frame: the middle of the mouth on the water; -Z out down the gorge, +X to its right seen from inside.
//   the bridge    a rope bridge from ledge to ledge across the arm, to fly under (or over). Along X, the water at y 0.
//   the nests     a cast shelf on a ledge with boulders round its lip and a net over its back. -Z looks out over the gorge.
//
// Corners carry `aTag` as the Nightwharf's do: which part (its `life`), and the light it gives; below 0 the second number
// says instead what it is made of: ROCK, CAST (concrete) or NET, which the shader draws by sums, with no picture.
import * as THREE from 'three';
import { Piece, block, drum, tag, merge, STEEL, RUST, CREAM, DARK, METAL, WARM } from './fortress-shape.js';
import { hull, rowsOf } from './enemy-shapes.js';

export const HIDEOUT = 'The Underquay';
export const ROCK = -1, CAST = -2, NET = -3;
export const MOUTH = { w: 25, h: 40, back: 82, brow: 54 };          // half its width, its height, how deep the hall is, the top of the concrete
export const SHIP = 1, HALL = 2;                                    // numbers in `life`: the ship's, and all else that stands in the light of the hall
export const LAMPS = [[-31, 47, -3], [31, 47, -3]];                  // the two searchlights on the mouth's face
const SAND = [0.40, 0.295, 0.19], CONC = [0.255, 0.245, 0.225], GREEN = [0.135, 0.15, 0.08], PLATE = [0.20, 0.21, 0.22], PRIMER = [0.33, 0.085, 0.035], YELLOW = [0.55, 0.34, 0.03];

const hash = (a, b, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
const lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
function bumps(x, y, s) { const i = Math.floor(x), j = Math.floor(y), u = ease(x - i), v = ease(y - j); return lerp(lerp(hash(i, j, s), hash(i + 1, j, s), u), lerp(hash(i, j + 1, s), hash(i + 1, j + 1, s), u), v) * 2 - 1; }
const rough = (x, y, s) => bumps(x, y, s) * 0.62 + bumps(x * 2.3, y * 2.3, s + 9) * 0.38;

// A lump of rock: a ball of rings pulled about, flat-footed, w wide, h high, l deep
function boulder(x, y, z, w, h, l, seed, n = 7) {
  const P = new Piece(), R = n > 7 ? 4 : 3, id = (r, k) => r * n + (k % n);
  for (let r = 0; r <= R; r++) for (let k = 0; k < n; k++) {
    const u = r / R, a = k / n * Math.PI * 2 + seed, f = Math.pow(Math.cos(u * 1.45), 0.6) * (0.82 + 0.36 * hash(k, r, seed)), t = 0.82 + 0.3 * hash(k * 3, r, seed + 4);
    P.p.push(x + Math.cos(a) * f * w / 2, y + h * (r ? Math.sin(u * 1.5) * t : -0.35), z + Math.sin(a) * f * l / 2); P.c.push(SAND[0] * t, SAND[1] * t, SAND[2] * t);
  }
  for (let r = 0; r < R; r++) for (let k = 0; k < n; k++) { const a = id(r, k), b = id(r, k + 1), c = id(r + 1, k + 1), d = id(r + 1, k); P.i.push(a, d, c, a, c, b); }
  for (let k = 1; k < n - 1; k++) P.i.push(id(R, 0), id(R, k + 1), id(R, k));
  return tag(P, 0, ROCK);
}
// A net: a sheet between four corners, sagging between its poles
function net(a, b, c, d, sag, n = 5) {
  const P = new Piece();
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
    const u = i / n, v = j / n, q = m => lerp(lerp(a[m], b[m], u), lerp(d[m], c[m], u), v), k = 0.7 + 0.6 * hash(i, j, 3);
    P.p.push(q(0), q(1) - sag * (Math.sin(u * Math.PI) * 0.6 + Math.sin(v * Math.PI) * 0.6) - 0.5 * hash(i, j, 7), q(2)); P.c.push(GREEN[0] * k, GREEN[1] * k, GREEN[2] * k);
  }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const p = j * (n + 1) + i; P.i.push(p, p + 1, p + n + 2, p, p + n + 2, p + n + 1); }
  // (seen from both sides: the same again, facing the other way)
  const m = P.p.length / 3, t = P.i.length; P.p.push(...P.p); P.c.push(...P.c); for (let k = 0; k < t; k += 3) P.i.push(P.i[k] + m, P.i[k + 2] + m, P.i[k + 1] + m);
  return tag(P, 0, NET);
}
const cast = (...a) => tag(block(...a), 0, CAST);
// a bar from one point to another, t thick (a cable, a strut)
function bar(a, b, t, col) {
  const P = new Piece(), d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, u = Math.abs(d[1]) / l > 0.9 ? [1, 0, 0] : [0, 1, 0];
  let s = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]]; const m = Math.hypot(...s); s = s.map(v => v / m * t / 2);
  const w = [(s[1] * d[2] - s[2] * d[1]) / l, (s[2] * d[0] - s[0] * d[2]) / l, (s[0] * d[1] - s[1] * d[0]) / l], at = (p, i, j) => [p[0] + s[0] * i + w[0] * j, p[1] + s[1] * i + w[1] * j, p[2] + s[2] * i + w[2] * j];
  const c = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
  for (let k = 0; k < 4; k++) { const [i, j] = c[k], [p, q] = c[(k + 1) % 4]; P.quad(at(a, i, j), at(b, i, j), at(b, p, q), at(a, p, q), col); }
  return P;
}

// ---------------------------------------------------------------- the dock
// Its shoulder of rock: a roughened vault from the mouth's face back into the cliff. (x, y) of its skin `t` of the way
// over (0 the right foot, 1 the left) and z metres in
const DEEP = 150;
function shoulder(t, z, smooth = false) {
  const u = Math.max(0, z + 6) / (DEEP + 6), half = 54 + 24 * u, top = 70 + 40 * Math.pow(u, 1.3), a = (t * 1.12 - 0.06) * Math.PI, c = Math.cos(a), s = Math.sin(a);
  const x = half * Math.sign(c) * Math.pow(Math.abs(c), 0.8), y = top * Math.sign(s) * Math.pow(Math.abs(s), 0.6), k = smooth ? 0 : rough(t * 7, z / 17, 21) * 7 + rough(t * 21, z / 6, 5) * 2.4 + (hash(Math.floor((y + 5 * rough(t * 5, z / 30, 4)) / 8.5), 3) - 0.5) * 4;          // (the last: beds that stand out, and beds worn back)
  return [x + k * c, y + k * Math.max(0, s) * 1.2, z];
}
export function buildDock(far = false) {
  const out = [], put = (P, part = 0, glow = 0) => { for (const q of Array.isArray(P) ? P : [P]) out.push(q.glow === undefined ? tag(q, part, glow) : q); };
  const { w, h, back, brow } = MOUTH, N = far ? 6 : 24, M = far ? 5 : 28;
  { // the rock, and its front, which comes in to the edge of the concrete and hangs over it as a brow
    const P = new Piece(), at = (i, j) => i * (M + 1) + j;
    for (let i = -1; i <= N; i++) for (let j = 0; j <= M; j++) {
      const t = j / M;
      let p;
      if (i >= 0) p = shoulder(t, -5 + (DEEP + 5) * Math.pow(i / N, 1.25) + (far ? 0 : rough(t * 11, i * 0.5, 33) * 3), far);
      else { const e = shoulder(t, -5, far), f = Math.min(1, 38 / Math.max(1, Math.abs(e[0])), 53 / Math.max(1, e[1])); p = [e[0] * f, e[1] * f, 1.5]; }
      const k = (0.86 + 0.2 * rough(t * 14, i * 0.8, 2)) * (i < 0 ? 0.55 : 1);
      P.p.push(...p); P.c.push(SAND[0] * k, SAND[1] * k, SAND[2] * k);
    }
    for (let i = 0; i <= N; i++) for (let j = 0; j < M; j++) { const a = at(i, j), b = at(i, j + 1), c = at(i + 1, j + 1), d = at(i + 1, j); P.i.push(a, b, c, a, c, d); }
    // (outward: the crown's faces must look up)
    { const m = at(N >> 1, M >> 1) * 3, q = at(N >> 1, (M >> 1) + 1) * 3, r = at((N >> 1) + 1, (M >> 1) + 1) * 3, v = P.p; if ((v[q + 2] - v[m + 2]) * (v[r] - v[m]) - (v[q] - v[m]) * (v[r + 2] - v[m + 2]) < 0) for (let i = 0; i < P.i.length; i += 3) [P.i[i + 1], P.i[i + 2]] = [P.i[i + 2], P.i[i + 1]]; }
    out.push(tag(P, 0, ROCK));
  }
  // the face: two piers and the lintel over the mouth
  for (const s of [1, -1]) { put(cast(s * (w + 7.5), -4, 3, 15, brow + 2, 8, CONC, 0.94)); if (!far) { put(cast(s * (w + 8), -4, -2.5, 7, 36, 6, CONC, 0.7, CONC, 0.35)); } }
  put(cast(0, h, 3, w * 2 + 6, brow - h, 8, CONC, 0.98));
  // the hall behind it: walls, a roof with ribs, a back wall, all looking inward, darker the deeper; its lamps give it its light
  { const P = new Piece(), rows = far ? 1 : 5;
    for (let i = 0; i < rows; i++) {
      const z0 = 6 + (back - 6) * i / rows, z1 = 6 + (back - 6) * (i + 1) / rows, k = far ? 0.3 : 0.42 - 0.05 * i, c = CONC.map(v => v * k);
      P.quad([w, -3, z0], [w, h, z0], [w, h, z1], [w, -3, z1], c); P.quad([-w, -3, z1], [-w, h, z1], [-w, h, z0], [-w, -3, z0], c); P.quad([-w, h, z0], [-w, h, z1], [w, h, z1], [w, h, z0], c.map(v => v * 0.7));
    }
    P.quad([w, -3, back], [w, h, back], [-w, h, back], [-w, -3, back], CONC.map(v => v * 0.35));
    for (let k = 0; k < P.i.length; k += 3) [P.i[k + 1], P.i[k + 2]] = [P.i[k + 2], P.i[k + 1]];
    out.push(tag(P, HALL, CAST)); }
  const lit = (x, y, z, l, t, d, glow) => put(block(x, y, z, l, t, d, WARM), 0, glow), hung = P => put(P, HALL);
  if (far) { lit(0, h - 2, 40, 30, 1.2, 60, 1.1); }
  else {
    for (let z = 14; z < back; z += 13) { for (const s of [1, -1]) hung(block(s * (w - 1), 0, z, 2, h, 2, STEEL, 0.9)); hung(block(0, h - 2.4, z, w * 2, 2.4, 2, STEEL)); for (const x of [-14, 0, 14]) lit(x, h - 2.9, z, 5, 0.5, 1.2, 3.4); }
    for (const s of [1, -1]) {
      // a quay down each side with a cream edge, bollards, crates, lamps along the wall and a rail for the crane
      out.push(tag(block(s * (w - 5.5), -3, 44, 11, 7.5, 76, CONC), HALL, CAST)); put(block(s * (w - 10.6), 4.5, 44, 0.6, 0.12, 76, CREAM), 0, 0.12);
      for (let z = 12; z < 80; z += 11) { put(drum(s * (w - 9.6), 4.5, z, 0.5, 0.65, 1, METAL, 8)); lit(s * (w - 0.5), 17, z + 4, 0.4, 0.7, 5, 2.2); if (hash(z, s, 1) > 0.35) hung(block(s * (w - 4), 4.5, z + 3, 3.4, 2 + 2 * hash(z, s), 4, hash(z, s, 5) > 0.5 ? RUST : [0.16, 0.2, 0.12])); }
      hung(block(s * (w - 2.4), 29, 44, 1.2, 1.4, 74, STEEL)); put(block(s * (w + 0.4), h * 0.5, -1.2, 1.6, h * 0.5 - 1, 1, YELLOW)); put(block(s * (w + 0.4), 0, -1.2, 1.6, h * 0.24, 1, YELLOW));
      lit(s * (w + 6), 44, -1.3, 3, 1.4, 0.5, 2.6);
      // the gates' hinge posts, a lamp housing on each pier, nets hung from the brow, boulders at the foot
      put(drum(s * (w + 1.4), -2, -2.6, 1.2, 1.2, h + 4, METAL, 10)); put(block(s * 31, 44.4, -2.6, 4, 4.4, 3.4, METAL, 0.8));
      put(net([s * 56, 58, -5], [s * 37, 67, -7], [s * 39.5, 42, -6], [s * 57, 26, -9], 2, 6));
      put([boulder(s * 45, 0, -9, 17, 13, 14, 1 + s), boulder(s * 36, 0, -11, 9, 6, 9, 5 + s), boulder(s * 52, 0, -2, 18, 22, 16, 8 + s)]);
    }
    // the crane over the ship, with its hook, and a rail along the lintel
    hung(block(0, 30.4, 30, w * 2 - 4, 2.2, 2.4, YELLOW)); hung(block(0, 30.4, 34, w * 2 - 4, 2.2, 1.2, YELLOW)); hung(block(5, 28.2, 32, 4, 2.4, 5, METAL)); put(bar([5, 28, 32], [5, 20, 32], 0.3, DARK));
    for (const y of [55.4, 56.6]) put(bar([-w, y - 1.4, -0.6], [w, y - 1.4, -0.6], 0.16, STEEL));
    // and the yard's own marks over the mouth: a black band with a cream bar between two diamonds
    put(block(0, 45, -1.25, 26, 5, 0.5, DARK)); put(block(0, 46.9, -1.6, 13, 1.2, 0.3, CREAM)); for (const s of [1, -1]) put(diamond(s * 9.6, 47.5, -1.7, 1.7, CREAM));
  }
  put(ship(far), SHIP);
  return merge(out);
}
function diamond(x, y, z, r, col) { return new Piece().quad([x - r, y, z], [x, y + r, z], [x + r, y, z], [x, y - r, z], col); }

// The ship on the stocks: her bow plated and in red primer, her waist still ribs, a scaffold down each side
function ship(far) {
  const out = [], keel = [[9, 0.7, 7.4, 6, 6.2, 2], [15, 3.4, 6.4, 7.4, 6.2, 2.2], [26, 7.4, 5.4, 8.6, 6.2, 3], [44, 9.4, 4.6, 9, 6.2, 4], [60, 9.6, 4.6, 9, 6.2, 4]];
  const paint = (k, n) => (Math.sin(k / n * Math.PI * 2) > -0.25 ? PLATE : PRIMER);
  out.push(...[hull(rowsOf(keel, far, 3), far ? 8 : 18, paint, far)].flat());
  out.push(block(0, 10.6, 38, 11, 5, 14, PRIMER, 0.92), block(0, 15.6, 40, 8, 4.4, 8, PLATE, 0.9));
  if (far) return out;
  for (let z = 62; z < 81; z += 3.4) { for (const s of [1, -1]) { out.push(bar([s * 9.4, 10.6, z], [s * 9.2, 2, z], 0.55, PRIMER), bar([s * 9.2, 2, z], [0, -2, z], 0.6, PRIMER)); } out.push(bar([-9.4, 10.6, z], [9.4, 10.6, z], 0.4, PRIMER)); }
  for (let i = 0; i < 3; i++) out.push(bar([(i - 1) * 6, 20, 37 + i], [(i - 1) * 6, 25.5, 37 + i], 0.3, STEEL));
  out.push(drum(0, 11.2, 23, 3.4, 3.2, 1.6, METAL, 14, DARK), block(0, 12.6, 22, 4.4, 2.6, 5, PLATE, 0.75));          // (her first turret, its barrels not yet in)
  for (const s of [1, -1]) {
    for (let z = 18; z < 60; z += 7) out.push(bar([s * 12.6, 0, z], [s * 12.6, 17, z], 0.28, YELLOW), bar([s * 12.6, 5, z], [s * 12.6, 12, z + 7], 0.18, STEEL));
    for (const y of [6, 11.4, 16.6]) out.push(block(s * 12.2, y, 39, 1.8, 0.25, 42, [0.24, 0.17, 0.1]));
  }
  return out;
}
// One gate, hinged on its X = 0 edge, reaching to +X; steel plates on a frame, a warning edge, a wheel's worth of ribs
export function buildGate() {
  const w = MOUTH.w - 0.3, h = MOUTH.h, out = [block(w / 2, -3, 0, w, h + 3, 1.6, PLATE)];
  for (let i = 0; i < 4; i++) for (const s of [1, -1]) out.push(block(w * (i + 0.5) / 4, 1, s * 1, w / 4 - 1.1, h - 3.4, 0.5, i % 2 ? [0.165, 0.175, 0.18] : [0.185, 0.19, 0.195], 0.97));
  for (const y of [2, 14, 26, 37]) for (const s of [1, -1]) out.push(block(w / 2, y, s * 1.3, w, 1.2, 0.9, STEEL));
  for (let y = 0; y < h - 2; y += 4) for (const s of [1, -1]) out.push(block(w - 0.8, y, s * 1.5, 1.5, 2, 0.3, YELLOW), block(w - 0.8, y + 2, s * 1.5, 1.5, 2, 0.3, DARK));
  for (const s of [1, -1]) out.push(bar([1, 3, s * 1.6], [w - 2, 36, s * 1.6], 0.7, METAL));
  for (const P of out) tag(P); const g = merge(out); g.deleteAttribute('aTag'); return g;
}

// ---------------------------------------------------------------- the nests
export const NEST = { w: 17, front: -15, back: 15 };
export function buildNest(far = false) {
  const out = [cast(0, -22, 1, 36, 22.2, 31, CONC, 1.04, CONC, 1.04)];
  if (far) { out.push(boulder(-14, 0, -13, 15, 7, 9, 2, 5), boulder(14, 0, -13, 14, 6.4, 9, 4, 5), boulder(0, -15, 1, 48, 12, 44, 9, 5)); return merge(out); }
  // boulders round the lip, low in the middle where the guns look out; the foot of it buried in fallen rock
  for (const [x, z, w, h, l, s] of [[-15.5, -13, 12, 8, 9, 1], [15.5, -13.5, 13, 7, 10, 2], [-6, -16, 10, 3, 6, 3], [5.5, -16.4, 11, 2.7, 6, 4], [-18.5, -2, 9, 9, 13, 5], [18.6, -1, 9, 8, 14, 6], [-18, 11, 10, 11, 12, 7], [18, 12, 10, 12, 11, 8], [-14, -18, 15, 5, 12, 9], [13, -19, 16, 5.4, 11, 10]]) out.push(boulder(x, z < -17 ? -9 : -0.6, z, w, h, l, s, 7));
  out.push(boulder(-6, -20, -15, 30, 13, 16, 13, 9), boulder(9, -21, -14, 28, 14, 18, 15, 9));
  // the net over its back half, on poles, and what is kept under it
  const pole = [[-15, 13, 14], [15, 13, 14], [16, 9.6, 1], [-16, 9.6, 1]];
  out.push(net([-19, 12, 18], [19, 12.6, 18], [18, 9, 0], [-18, 9.4, 0], 1.5, 5), net([-19, 12, 18], [-18, 9.4, 0], [-21, 1, -1], [-22, 2, 17], 0.8, 3), net([18, 9, 0], [19, 12.6, 18], [22, 2, 17], [21, 1, -1], 0.8, 3));
  for (const [x, y, z] of pole) out.push(tag(bar([x, 0, z], [x, y - 0.4, z], 0.35, METAL)));
  for (const [x, z, c] of [[-8, 11.5, RUST], [-3.6, 12, [0.16, 0.2, 0.12]], [6, 12, [0.16, 0.2, 0.12]], [9.4, 11, CREAM]]) out.push(tag(block(x, 1.7, z, 3.4, 1.6 + hash(x, z) * 1.4, 2.4, c)));
  for (let k = 0; k < 9; k++) { const x = -11 + k * 2.75; out.push(tag(block(x, 1.7, -12.6 - Math.sin(k / 8 * Math.PI) * 1.4, 2.7, 1.5, 1.3, [0.33, 0.27, 0.17], 0.8))); }          // (sandbags)
  return merge(out);
}

// ---------------------------------------------------------------- the bridge
// half: how far from the middle its ends lie; deck: the height it hangs at
export const TOWER = 34;
export const sagAt = (x, half, deck) => deck + 4 + (TOWER - 4) * (x / half) * (x / half);
export function buildBridge(half = 190, deck = 100, far = false) {
  const out = [], put = (P, glow = 0) => out.push(tag(P, 0, glow)), wood = [0.23, 0.165, 0.10], step = far ? half / 4 : half / 13;
  // (it dips a little in the middle, as such a bridge does)
  const y = x => deck - 3.2 * (1 - (x / half) ** 2);
  for (let x = -half; x < half - 1; x += step) {
    const x1 = Math.min(half, x + step), a = y(x), b = y(x1);
    for (const s of [1, -1]) {
      put(bar([x, a, s * 2.9], [x1, b, s * 2.9], far ? 1.3 : 0.7, STEEL)); put(bar([x, sagAt(x, half, deck), s * 3.4], [x1, sagAt(x1, half, deck), s * 3.4], far ? 0.8 : 0.42, DARK));
      if (far) continue;
      put(bar([x, a - 2, s * 2.4], [x1, b - 2, s * 2.4], 0.4, STEEL)); put(bar([x, a - 2, s * 2.4], [x1, b, s * 2.9], 0.24, STEEL));
      put(bar([x, a, s * 3.1], [x, sagAt(x, half, deck), s * 3.4], 0.16, DARK));
    }
    const P = new Piece(), w = 2.8;
    P.quad([x, a + 0.35, w], [x1, b + 0.35, w], [x1, b + 0.35, -w], [x, a + 0.35, -w], wood); P.quad([x, a, -w], [x1, b, -w], [x1, b, w], [x, a, w], wood.map(v => v * 0.6)); put(P);
    if (!far && Math.round((x + half) / step) % 4 === 2) for (const s of [1, -1]) put(block(x, a + 1.6, s * 3, 0.7, 0.5, 0.7, WARM), 3);
  }
  for (const e of [1, -1]) {
    // a tower at each end: two legs, crossed, on a cast foot; its stays run back into the cliff
    const x = e * half;
    for (const s of [1, -1]) { put(bar([x, deck - 30, s * 6], [x, deck + TOWER + 1, s * 3.4], far ? 1.8 : 1.5, RUST)); put(bar([x, deck + TOWER, s * 3.4], [x + e * 60, deck + 2, s * 5], far ? 0.8 : 0.42, DARK)); }
    for (const [a, b] of far ? [[TOWER, TOWER]] : [[TOWER, TOWER], [16, 28], [28, 16], [6, 6]]) put(bar([x, deck + a, -3.8], [x, deck + b, 3.8], 0.9, RUST));
    out.push(cast(x + e * 3, deck - 34, 0, 17, 33.4, 17, CONC, 0.8)); put(bar([x, y(half), 0], [x + e * 26, y(half) + 0.2, 0], 5, wood));
    if (!far) { put(block(x, deck + TOWER + 1, 0, 1.4, 1.2, 1.4, [1, 0.12, 0.06]), 4); out.push(boulder(x + e * 9, deck - 6, 10, 14, 9, 13, 3 + e), boulder(x + e * 8, deck - 6, -11, 13, 10, 12, 6 + e)); put(block(x + e * 9, deck, 5.6, 5, 3, 4, PLATE)); }
  }
  return merge(out);
}

// ---------------------------------------------------------------- where it all stands
// What is where, worked out from the gorge the scenery publishes (game.scenery.gorge) and its heights, so nothing here
// has to be told again if the rock is moved. on: 'main' or 'arm'; i: which point of that line; side: 1 or -1 of it.
// A gun wants a ledge between 60 and 125 m up; a launcher the rim. One that finds none tries the next points along.
const POSTS = [
  { kind: 'gun', on: 'arm', i: 5, side: 1 }, { kind: 'gun', on: 'arm', i: 8, side: -1 }, { kind: 'gun', on: 'arm', i: 13, side: -1 }, { kind: 'gun', on: 'arm', i: 18, side: -1 },
  { kind: 'gun', on: 'main', i: 20, side: -1 }, { kind: 'gun', on: 'main', i: 28, side: -1, or: 32 },
  { kind: 'missile', on: 'arm', i: 16, side: -1, ledge: true }, { kind: 'missile', on: 'arm', i: 7, side: 1, rim: true }, { kind: 'missile', on: 'arm', i: 14, side: 1, rim: true },
  { kind: 'radar', on: 'arm', i: 12, side: -1, rim: true },
];
export const BRIDGE_AT = 11;
const across = p => [-Math.sin(p.heading), Math.cos(p.heading)];
function shelf(line, i, side, G, rim) {
  const p = line[i]; if (!p) return null;
  const [nx, nz] = across(p), at = d => G(p.x + nx * side * d, p.z + nz * side * d);
  for (let d = p.width / 2 + 40; d < p.width / 2 + (rim ? 420 : 190); d += 4) {
    const h = at(d), n = 30;
    if (rim ? h < 300 : h < 66 || h > 128) continue;
    if (Math.abs(at(d + n) - h) > (rim ? 14 : 7) || Math.abs(at(d + n / 2) - h) > (rim ? 12 : 6)) continue;
    const s = d + 13, x = p.x + nx * side * s, z = p.z + nz * side * s;
    // (level along the ledge too, or the shelf hangs in the air at one end)
    const t = [Math.cos(p.heading), Math.sin(p.heading)], a = G(x + t[0] * 15, z + t[1] * 15), b = G(x - t[0] * 15, z - t[1] * 15), y = G(x, z);
    if (Math.min(a, b) < y - 13 || Math.max(a, b) > y + 9) continue;
    return { x, z, y: Math.max(y, at(d + 2), (a + b) / 2) + 0.8, out: Math.atan2(nx * side, nz * side) };          // (out: its heading, looking over the gorge)
  }
  return null;
}
export function layout(gorge, G) {
  const arm = gorge?.arms?.find(a => !a.open)?.line; if (!arm) return null;
  const e = arm[arm.length - 1], b = arm[arm.length - 2], l = Math.hypot(e.x - b.x, e.z - b.z), dx = (e.x - b.x) / l, dz = (e.z - b.z) / l;
  const posts = [], used = new Set();
  for (const P of POSTS) {
    const line = P.on === 'arm' ? arm : gorge;
    let s = null, i = P.i;
    for (let k = 0; !s && k < 9; k++) { i = P.i + (k % 2 ? 1 : -1) * Math.ceil(k / 2); const key = P.on + i + P.side; if (used.has(key) || used.has(P.on + (i + 1) + P.side) || used.has(P.on + (i - 1) + P.side)) continue; s = shelf(line, i, P.side, G, P.rim); if (s) used.add(key); }
    if (s) posts.push({ kind: P.kind, rim: !!P.rim, i, on: P.on, ...s });
  }
  // the dock: 45 m to the left of the arm's last point, a little way on, turned 17 degrees away from the water that falls beside it
  const a = 17 * Math.PI / 180, ax = dx * Math.cos(a) + dz * Math.sin(a), az = dz * Math.cos(a) - dx * Math.sin(a), dock = { x: e.x + dx * 20 + dz * 45, z: e.z + dz * 20 - dx * 45, heading: Math.atan2(ax, az) };
  // the bridge: straight across the arm at its middle, from the ledge on one side to the ledge on the other
  const p = arm[BRIDGE_AT], [nx, nz] = across(p), reach = s => { let d = p.width / 2; while (d < 330 && G(p.x + nx * s * d, p.z + nz * s * d) < 84) d += 3; return d; }, r = reach(1), q = reach(-1), mid = (r - q) / 2;
  const bridge = { x: p.x + nx * mid, z: p.z + nz * mid, half: (r + q) / 2, deck: 97, heading: Math.atan2(-nz, nx) };
  return { posts, dock, bridge, line: arm };
}

// Is a point inside something hard, or within pad of it? (the dock's own frame; gate: how far open, 0 to 1)
export function dockSolid(x, y, z, pad = 0, gate = 0) {
  const { w, h, back, brow } = MOUTH, ax = Math.abs(x);
  if (z < -28 - pad || z > DEEP || ax > 78 + pad || y > 112 + pad) return false;
  if (gate < 0.12 && ax < w + pad && y < h + pad && Math.abs(z) < 1.5 + pad) return true;
  if (gate >= 0.12) { const t = gate * GATE_SWING, along = (w - ax) * Math.cos(t) - z * Math.sin(t), off = -(w - ax) * Math.sin(t) - z * Math.cos(t); if (along > 0 && along < w + pad && Math.abs(off) < 1 + pad && y < h + pad) return true; }
  if (z < -5 - pad) return false;
  if (ax < w - pad && y < h - pad && z < back - pad) return ax > w - 11 - pad && y < 4.5 + pad && z > 6;          // (the open hall: only its quays)
  if (z < 7) return ax < 44 + pad && y < brow + 8 + pad;
  const u = (z + 6) / (DEEP + 6), half = 52 + 24 * u + pad, top = 68 + 40 * Math.pow(u, 1.3) + pad;
  return ax < half && y < top && Math.pow(ax / half, 2.5) + Math.pow(Math.max(0, y) / top, 3.3) < 1;
}
export const GATE_SWING = 1.85;          // how far round a gate swings, in radians
export function bridgeSolid(x, y, z, half, deck, pad = 0) {
  if (Math.abs(x) > half + 6 || Math.abs(z) > 8 + pad) return false;
  if (Math.abs(z) < 3.2 + pad && Math.abs(y - (deck - 0.9 - 3.2 * (1 - (x / half) ** 2))) < 1.5 + pad) return true;
  return Math.abs(Math.abs(x) - half) < 1.2 + pad && y < deck + TOWER + 1 + pad && Math.abs(z) < 5 + pad;
}
export { boulder, net, bar, cast, hash };          // (the station in the snow is built with these too: src/hideout-station-shape.js)
