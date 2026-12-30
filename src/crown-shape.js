// The shape of the Crown, the seventh act's boss (src/crown.js): plain numbers and one list of triangles. Runs in Node.
// A ring 1,600 m across, its band 150 m thick and 110 high, out of which two dozen black spires grow, up and down; under every fourth of them hangs a Needle, which comes down on cables into the streets. In the middle, over nothing,
// held by strings alone, the Counting Room: a bud of twelve iron leaves; in it, in a round, twelve jars. Eleven are full.
// Metres of its own: the middle of the ring is 0, y is up, an angle w stands for (sin w, -cos w) as everywhere in the game. A corner knows what it is made of (aLook.x: the kinds below), where on it (aLook.yz, metres), how dark it stands (aLook.w),
// which bone carries it (aWho.x), which part it belongs to (aWho.y) and one number more (aWho.z: which jar, which lens, how far along).
import * as THREE from 'three';
import { Bag } from './bellows-shape.js';

const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, h1 = x => { const q = Math.sin(x * 12.9898 + 4.1) * 43758.5453; return q - Math.floor(q); };
export const NAME = 'The Crown', OUT = 800, IN = 650, MIDR = 725, HALF = 55, HOME = [-600, -2800], SPIRES = 24, NEEDLES = 6, LENSES = 10, JARS = 12, LEAVES = 12;
export const HALO = 2700, BARE = 1700, LOW = 1050, LEAST = 800;          // how high its middle hangs: in the cloud, bare over the city, in the last mission, and as far as it can sit down
// what a corner is made of
export const IRON = 0, GLASS = 1, GALLERY = 2, SLIT = 3, LENS = 4, JAR = 5, LID = 6, VEIN = 7, LAMP = 8, MOUTH = 9, INSIDE = 10;
export const B = { ring: 0, spire: 1, needle: 1 + SPIRES, room: 1 + SPIRES + NEEDLES, leaf: 2 + SPIRES + NEEDLES }, BONES = 2 + SPIRES + NEEDLES + LEAVES;
export const spireAt = i => i / SPIRES * TAU, lensAt = k => (k + 0.5) / LENSES * TAU + 0.131, jarAt = k => k / JARS * TAU;
// how tall each spire stands, how deep it hangs, how stout it is. Every fourth carries a Needle instead of its lower half
export const SPIRE = Array.from({ length: SPIRES }, (_, i) => { const n = i % 4, a = h1(i * 3.7), b = h1(i * 9.1 + 2); return n === 0 ? { up: 214 + 30 * a, down: 46, R: 28, needle: i / 4 } : n === 2 ? { up: 244 + 26 * a, down: 190 + 26 * b, R: 32 } : { up: 146 + 56 * a, down: 154 + 60 * b, R: 20 }; });
export const NEEDLE = { long: 250, joint: 205, claw: 36, hang: -48 };          // (from its head to its tip; where its claws are hinged; how far they stand out; how far under the band its head hangs at home)
export const JARR = 60, JARR0 = 12.5, ROOM = { r: 78, h: 62, shut: 101, top: 97 };
const lensPos = k => { const w = lensAt(k); return [Math.sin(w) * 640, -8, -Math.cos(w) * 640]; };
export const PARTS = [
  ...Array.from({ length: NEEDLES }, (_, k) => ({ kind: 'launcher', at: [Math.sin(spireAt(k * 4)) * MIDR, NEEDLE.hang - NEEDLE.joint, -Math.cos(spireAt(k * 4)) * MIDR], up: 1, k })),
  ...Array.from({ length: LENSES }, (_, k) => ({ kind: 'engine', at: lensPos(k), nozzle: lensPos(k), up: 1, k })),
  { kind: 'core', at: [0, 0, 0], up: 1, k: 0 },
].map((p, i) => ({ ...p, tag: i + 1, half: 0, name: '' }));
export const CORE = PARTS.length - 1, FIRST_LENS = NEEDLES;

// ---------------------------------------------------------------- one spire, standing on y = 0 of where the bag is: `up` high (dir 1) or hanging (dir -1), R its foot
const flip = (rows, dir) => dir > 0 ? rows : rows.map(([r, y, k, s]) => [r, -y, k, s]).reverse();
function shaft(G, high, R, dir, simple) {
  const n = simple ? 5 : 8, y0 = 40, u = q => y0 + (high - y0) * q;
  // (rows on a lathe carry the kind of the face that begins there; hanging, the list runs the other way, so the kind moves on by one)
  const rows = simple ? [[R * 1.05, 30, SLIT, 0.7], [R * 0.68, u(0.42), SLIT], [R * 0.36, u(0.70), IRON], [0.4, high, IRON]]
    : [[R * 1.12, 30, IRON, 0.5], [R * 1.18, y0 + 6, IRON], [R * 0.92, y0 + 11, SLIT, 0.8], [R * 0.74, u(0.36), IRON], [R * 0.90, u(0.375), IRON], [R * 0.88, u(0.395), IRON, 0.6], [R * 0.62, u(0.41), SLIT, 0.8], [R * 0.44, u(0.62), IRON], [R * 0.56, u(0.63), IRON], [R * 0.36, u(0.65), SLIT, 0.8], [R * 0.17, u(0.84), IRON], [R * 0.23, u(0.845), IRON], [R * 0.10, u(0.86), IRON], [0.25, high, IRON]];
  const L = flip(rows, dir); if (dir < 0) for (let i = 0; i < L.length - 1; i++) L[i][2] = L[i + 1][2]; G.lathe(L, n); if (simple) return;
  // pinnacles at its corners, two storeys of them, and fins that run from the band up to it: a cathedral grown out of a hedge
  const P = (r, a, y, h, t) => { const x = Math.sin(a) * r, z = Math.cos(a) * r, c = k => [x + Math.sin(a + k * TAU / 4) * t, y * dir, z + Math.cos(a + k * TAU / 4) * t], m = k => [x + Math.sin(a + k * TAU / 4) * t * 0.72, (y + h * 0.45) * dir, z + Math.cos(a + k * TAU / 4) * t * 0.72], top = [x, (y + h) * dir, z]; for (let k = 0; k < 4; k++) { const f = [Math.sin(a + (k + 0.5) * TAU / 4), 0.12 * dir, Math.cos(a + (k + 0.5) * TAU / 4)]; G.quad([c(k), f, 0, 0], [c(k + 1), f, t * 1.4, 0], [m(k + 1), f, t * 1.4, h * 0.45], [m(k), f, 0, h * 0.45]); G.tri([m(k), f, 0, h * 0.45], [m(k + 1), f, t, h * 0.45], [top, f, t / 2, h]); } };
  for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * TAU; P(R * (k % 2 ? 1.05 : 1.28), a, 34, (high - y0) * (k % 2 ? 0.40 : 0.27), R * 0.17); if (k % 2) P(R * 0.66, a, u(0.36), (high - y0) * 0.30, R * 0.10); }
  for (let k = 0; k < 4; k++) { const a = k / 4 * TAU, s = Math.sin(a), c = Math.cos(a), q = (r, y, w) => [s * r + c * w, y * dir, c * r - s * w], e = 1.6; for (const w of [-1, 1]) { const f = [c * w, 0, -s * w]; G.quad([q(R * 0.9, 30, e * w), f, 0, 0], [q(R * 2.1, 26, e * w), f, 30, 0], [q(R * 1.32, u(0.20), e * w), f, 20, 40], [q(R * 0.8, u(0.34), e * w), f, 0, 60]); } const f = [s, 0.3 * dir, c]; G.quad([q(R * 2.1, 26, -e), f, 0, 0], [q(R * 2.1, 26, e), f, 3, 0], [q(R * 1.32, u(0.20), e), f, 3, 40], [q(R * 1.32, u(0.20), -e), f, 0, 40]); G.quad([q(R * 1.32, u(0.20), -e), f, 0, 40], [q(R * 1.32, u(0.20), e), f, 3, 40], [q(R * 0.8, u(0.34), e), f, 3, 60], [q(R * 0.8, u(0.34), -e), f, 0, 60]); }
}
// a thorn: bent, three-sided. a: where it grows; d: the way and length; bend: how it bends; t: how stout
function thorn(G, a, d, bend, t) {
  const L = Math.hypot(...d), y = d.map(v => v / L), up = Math.abs(y[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0], x = [up[1] * y[2] - up[2] * y[1], up[2] * y[0] - up[0] * y[2], up[0] * y[1] - up[1] * y[0]], xl = Math.hypot(...x) || 1, X = x.map(v => v / xl), Z = [X[1] * y[2] - X[2] * y[1], X[2] * y[0] - X[0] * y[2], X[0] * y[1] - X[1] * y[0]];
  const p = (u, r, k) => [0, 1, 2].map(i => a[i] + d[i] * u + bend[i] * u * u + (X[i] * Math.sin(k * TAU / 3) + Z[i] * Math.cos(k * TAU / 3)) * r), n = k => [0, 1, 2].map(i => X[i] * Math.sin((k + 0.5) * TAU / 3) + Z[i] * Math.cos((k + 0.5) * TAU / 3)), tip = [0, 1, 2].map(i => a[i] + d[i] + bend[i]);
  for (let k = 0; k < 3; k++) { G.quad([p(0, t, k), n(k), 0, 0, 0.5], [p(0, t, k + 1), n(k), t, 0, 0.5], [p(0.5, t * 0.62, k + 1), n(k), t, L / 2], [p(0.5, t * 0.62, k), n(k), 0, L / 2]); G.tri([p(0.5, t * 0.62, k), n(k), 0, L / 2], [p(0.5, t * 0.62, k + 1), n(k), t, L / 2], [tip, n(k), t / 2, L]); }
}

// ---------------------------------------------------------------- the band
// its section, once round it: [radius, height, kind of the face that begins there, shade]
const BAND = [[762, -55, IRON, 0.7], [790, -42, IRON], [800, -16, IRON], [787, -15, GALLERY], [787, 7, IRON], [801, 8, IRON], [796, 31, GLASS], [772, 53, IRON], [742, 60, IRON], [738, 50, IRON, 0.6], [700, 50, IRON, 0.6], [695, 60, IRON], [668, 52, GLASS], [652, 24, IRON], [664, 23, GALLERY], [664, 3, IRON], [650, 2, VEIN], [654, -30, IRON], [684, -54, IRON, 0.7], [698, -48, GLASS, 0.6], [748, -48, IRON, 0.7], [762, -55, IRON, 0.7]];
const BAND_FAR = [[762, -55, IRON, 0.7], [800, -16, GALLERY], [800, 7, IRON], [796, 31, GLASS], [742, 60, IRON, 0.7], [668, 52, GLASS], [655, 23, GALLERY], [655, 3, VEIN], [656, -30, IRON], [684, -54, IRON, 0.6], [762, -55, IRON, 0.7]];
function band(G, simple, from, to, seg) { G.at().as(IRON, B.ring); G.lathe(simple ? BAND_FAR : BAND, seg, { from, to }); }
function ribs(G, i0, i1) {
  G.at().as(IRON, B.ring);
  for (let i = i0; i < i1; i++) {          // (ninety-six ribs, a hand's breadth outside the band, that draw together over it; and thorns out of every knee)
    const w = (i + 0.5) / 96 * TAU, s = Math.sin(w), c = -Math.cos(w), e = i % 4 === 1 ? 4.2 : 2.4, P = [[766, -62], [798, -47], [812, -14], [812, 10], [804, 36], [775, 62]], q = (p, k, d = 0) => [s * (p[0] + d) + -c * e * k, p[1], c * (p[0] + d) + s * e * k];
    for (let j = 0; j < P.length - 1; j++) { const a = P[j], b = P[j + 1], n = [(b[1] - a[1]), -(b[0] - a[0])], l = Math.hypot(...n), f = [s * n[0] / l, n[1] / l, c * n[0] / l], L = Math.hypot(b[0] - a[0], b[1] - a[1]); G.quad([q(a, -1), f, 0, j * 30], [q(a, 1), f, 5, j * 30], [q(b, 1), f, 5, j * 30 + L], [q(b, -1), f, 0, j * 30 + L]); for (const k of [-1, 1]) { const g = [-c * k, 0, s * k]; G.quad([q(a, k), g, 0, 0, 1], [q(b, k), g, 0, L, 1], [q(b, k, -12), g, 12, L, 0.35], [q(a, k, -12), g, 12, 0, 0.35]); } }
    const r = h1(i * 1.31), r2 = h1(i * 2.17 + 5); G.as(IRON, B.ring, 0, 0, 0.9); thorn(G, [s * 806, 22, c * 806], [s * (16 + 30 * r), 14 + 34 * r2, c * (16 + 30 * r)], [0, 22 * r, 0], 3.4); if (i % 2) thorn(G, [s * 804, -34, c * 804], [s * (14 + 22 * r2), -18 - 38 * r, c * (14 + 22 * r2)], [0, -20 * r2, 0], 3.6); else thorn(G, [s * 700, -52, c * 700], [s * 6 * (r - 0.5), -34 - 66 * r2, c * 6 * (r - 0.5)], [-s * 10 * r, 0, -c * 10 * r], 4.2); if (i % 3 === 0) thorn(G, [s * 720, 50, c * 720], [-c * 8 * (r - 0.5), 30 + 58 * r, s * 8 * (r - 0.5)], [s * 12 * r2, 0, c * 12 * r2], 3.8);
  }
}
// the lenses along its inner side: an iron collar and an eye of glass as wide as a street
function lenses(G, simple, one = -1) {
  for (let k = 0; k < LENSES; k++) { if (one >= 0 && k !== one) continue; const w = lensAt(k); G.at(Math.sin(w) * 652, -8, -Math.cos(w) * 652, -w, Math.PI / 2); G.as(IRON, B.ring, FIRST_LENS + k + 1, k); const n = simple ? 8 : 14;          // (y of the lathe looks inward: to the middle)
    if (!simple) G.lathe([[26, -4, IRON, 0.6], [27, 6, IRON], [23, 14, IRON], [19.5, 15, IRON, 0.4], [18.5, 9, IRON, 0.3]], n); G.as(LENS, B.ring, FIRST_LENS + k + 1, k); G.lathe(simple ? [[22, 6, LENS], [0.1, 16, LENS]] : [[18.5, 9, LENS], [14, 13.2, LENS], [7.5, 15.6, LENS], [0.05, 16.4, LENS]], n, { keep: true });
    if (!simple) { G.as(IRON, B.ring, FIRST_LENS + k + 1, k); for (let j = 0; j < 6; j++) { const a = j / 6 * TAU; thorn(G, [Math.sin(a) * 25, 4, Math.cos(a) * 25], [Math.sin(a) * 11, 17, Math.cos(a) * 11], [-Math.sin(a) * 6, 6, -Math.cos(a) * 6], 2.4); } }
  }
}
function needle(G, k, simple) {
  const b = B.needle + k, tag = k + 1; G.at().as(IRON, b, tag, 0); const N = simple ? 5 : 8, J = NEEDLE.joint;
  const rows = simple ? [[9, 0, IRON], [15, -20, IRON], [9, -112, VEIN], [14, -140, VEIN], [6, -172, IRON], [12, -J, IRON], [0.3, -NEEDLE.long, IRON]]
    : [[7, 2, IRON], [17, -4, IRON], [17, -13, IRON], [11, -20, SLIT], [9, -104, IRON], [15, -110, IRON], [13.5, -116, VEIN], [14.5, -136, VEIN], [12, -158, IRON], [14, -161, IRON], [6.5, -168, SLIT], [5.5, -J + 13, IRON], [14, -J + 7, IRON], [15, -J - 3, IRON], [7, -J - 12, IRON], [4, -J - 22, IRON], [0.3, -NEEDLE.long, IRON]];
  const L = rows.slice().reverse(); G.lathe(L.map((q, i) => [q[0], q[1], i < L.length - 1 ? L[i + 1][2] : q[2]]), N, { keep: true });
  if (!simple) for (let j = 0; j < 4; j++) { const a = (j + 0.5) / 4 * TAU, s = Math.sin(a), c = Math.cos(a); G.as(IRON, b, tag, 0); G.tube([[s * 15, -108, c * 15, 1.5], [s * 19, -137, c * 19, 1.5], [s * 14, -163, c * 14, 1.5]], 4); thorn(G, [s * 9, -24, c * 9], [s * 14, 26, c * 14], [0, 10, 0], 2.6); }
  for (let j = 0; j < 6; j++) { const a = j / 6 * TAU, s = Math.sin(a), c = Math.cos(a), C = NEEDLE.claw; G.as(IRON, b, tag, 0); G.tube(simple ? [[s * 10, -J, c * 10, 4], [s * C, -J + 6, c * C, 3], [s * C * 0.82, -NEEDLE.long + 1, c * C * 0.82, 0.5]] : [[s * 9, -J + 2, c * 9, 4.4], [s * C * 0.68, -J + 15, c * C * 0.68, 3.8], [s * C, -J + 1, c * C, 3.3], [s * C * 1.04, -J - 24, c * C * 1.04, 2.3], [s * C * 0.86, -NEEDLE.long + 1, c * C * 0.86, 0.4]], simple ? 3 : 5); }
}
function room(G, simple) {
  G.at().as(INSIDE, B.room); const N = simple ? 10 : 24, up = (r0, y0, r1, y1, k, s = 1) => G.lathe([[r0, y0, k, s], [r1, y1, k, s]], N);
  // what holds the jars: a pillar, a floor and a ceiling; over it the tallest spire of all, and under it the mouth
  up(40, -56, 40, 56, INSIDE, 0.8); up(78, -55, 40, -55, INSIDE, 0.8); up(40, 52, 78, 52, INSIDE, 0.5); G.as(IRON, B.room); up(72, -68, 82, -60, IRON); up(82, -60, 78, -55, IRON); up(78, 52, 84, 57, IRON); up(84, 57, 74, 66, IRON); up(74, 66, 34, 96, GLASS); up(30, -98, 72, -68, GLASS, 0.7);
  G.at(0, 60, 0).as(IRON, B.room); shaft(G, 292, 34, 1, simple); G.at().as(IRON, B.room); if (!simple) for (let j = 0; j < 12; j++) { const a = (j + 0.5) / 12 * TAU, s = Math.sin(a), c = Math.cos(a); thorn(G, [s * 66, 72, c * 66], [s * 26, 44 + 22 * (j % 2), c * 26], [-s * 14, 16, -c * 14], 4.4); }
  G.as(IRON, B.room); G.lathe([[62, -150, IRON, 0.8], [66, -146, IRON], [44, -112, IRON], [30, -98, IRON, 0.6]], N); G.as(MOUTH, B.room); G.lathe([[61, -149, MOUTH], [40, -114, MOUTH], [4, -104, MOUTH]], N, { keep: true, inward: true });
  for (let k = 0; k < JARS; k++) {
    const w = jarAt(k), x = Math.sin(w) * JARR, z = -Math.cos(w) * JARR, n = simple ? 6 : 12, R = JARR0; G.at(x, 0, z, -w); G.as(JAR, B.room, CORE + 1, k); const body = simple ? [[R, -46, JAR], [R, 14, JAR], [0.1, 28, JAR]] : [[R, -46, JAR], [R, -16, JAR], [R, 12, JAR], [R * 0.82, 21, JAR], [R * 0.45, 26.5, JAR], [0.1, 28, JAR]]; G.lathe(body, n, { keep: true });
    G.as(IRON, B.room, CORE + 1, k); if (!simple) G.lathe([[R + 4, -55, IRON], [R + 3.6, -47, IRON], [R - 0.4, -45, IRON]], n);
    if (k === JARS - 1) continue; G.as(LID, B.room, CORE + 1, k); G.lathe(simple ? [[R + 2.5, 4, LID], [R, 26, LID], [0.1, 36, LID]] : [[R + 2.6, 2, LID, 0.7], [R + 3, 9, LID], [R + 0.8, 20, LID], [R * 0.6, 30, LID], [4, 33, LID], [4.6, 38, LID], [0.1, 41, LID]], n, { keep: true });
    if (!simple) for (let j = 0; j < 3; j++) { const a = (j + 0.5) / 3 * TAU + Math.PI, s = Math.sin(a), c = Math.cos(a); G.tube([[s * (R + 2), 6, c * (R + 2), 1.1], [s * (R + 2), -30, c * (R + 2), 0.9]], 4); }
  }
}
// its twelve leaves, six from above and six from below: shut they are a bud, open an eye. Their own metres: the hinge is 0, -z looks out
export const leafAt = k => (k >> 1) / 6 * TAU + (k % 2 ? TAU / 12 : 0);
function leaves(G, simple) {
  for (let k = 0; k < LEAVES; k++) {
    const dir = k % 2 ? -1 : 1, W = TAU / 12 * 1.02; G.at().as(IRON, B.leaf + k); const prof = simple ? [[30, 97], [92, 58], [101, -3]] : [[30, 97], [62, 84], [90, 60], [99, 30], [101, -3]], n = simple ? 2 : 4, P = (j, i, d) => { const [r, y] = prof[j], a = (i / n * 2 - 1) * W * (j === prof.length - 1 ? 0.55 : 1), rr = r - d; return [Math.sin(a) * rr, (y - 97 - d * 0.4) * dir, -Math.cos(a) * rr + 30]; };
    for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < n; i++) for (const side of [0, 1]) { const d = side * 4, a = P(j, i, d), b = P(j, i + 1, d), c = P(j + 1, i + 1, d), e = P(j + 1, i, d), m = [0, 1, 2].map(q => (a[q] + b[q] + c[q] + e[q]) / 4), f = [m[0], m[1] + 97 * dir, m[2] - 30], l = Math.hypot(...f) * (side ? -1 : 1), g = f.map(v => v / l); G.kind = side ? INSIDE : IRON; G.quad([a, g, i * 14, j * 26, side ? 0.6 : 0.8], [b, g, i * 14 + 14, j * 26, side ? 0.6 : 0.8], [c, g, i * 14 + 14, j * 26 + 26], [e, g, i * 14, j * 26 + 26]); }
    G.kind = IRON; if (!simple) { thorn(G, [0, -20 * dir, -66 + 30], [0, -34 * dir, -34], [0, 24 * dir, -8], 4); }
  }
}
// Near by it lies in twelve pieces round the ring, one after another in the list, and what is in its middle and its Needles after them: `userData.marks` says where each begins (corners), so that what is behind his back is not drawn (src/crown-look.js)
export const SLICES = 12, sliceAt = k => (k * 30 + 7.5) * Math.PI / 180;          // (the middle of a piece)
export function* crownSteps(simple = false) {
  const G = new Bag(), marks = []; const spire = i => { const S = SPIRE[i]; G.at().as(IRON, B.spire + i, 0, i / SPIRES); shaft(G, S.up, S.R, 1, simple); if (S.needle == null) shaft(G, S.down, S.R * 0.94, -1, simple); else if (!simple) G.lathe([[6, -62, IRON], [S.R * 0.9, -44, IRON], [S.R * 1.05, -30, IRON]], 8); };
  if (simple) { band(G, true, 0, TAU, 60); yield; for (let i = 0; i < SPIRES; i++) { spire(i); if (i % 4 === 3) yield; } lenses(G, true); yield; }
  else for (let k = 0; k < SLICES; k++) { marks.push(G.p.length / 3); const w0 = sliceAt(k) - TAU / 24, w1 = w0 + TAU / 12; band(G, false, Math.PI - w1, Math.PI - w0, 11); for (let i = 0; i < 96; i++) { const w = ((i + 0.5) / 96 * TAU - w0 + TAU * 2) % TAU; if (w < TAU / 12) ribs(G, i, i + 1); } yield; spire(k * 2); spire(k * 2 + 1); for (let j = 0; j < LENSES; j++) if ((lensAt(j) - w0 + TAU * 2) % TAU < TAU / 12) lenses(G, false, j); yield; }
  marks.push(G.p.length / 3); for (let k = 0; k < NEEDLES; k++) { needle(G, k, simple); if (k % 2) yield; } marks.push(G.p.length / 3); room(G, simple); yield; leaves(G, simple); marks.push(G.p.length / 3); yield; const g = G.mesh(); g.userData.marks = marks; return g;
}
export function buildCrown(simple = false) { const s = crownSteps(simple); let r = s.next(); while (!r.done) r = s.next(); return r.value; }
// The strings: [from (x, y, z), a number of its own], [to, kind]: 0 the harp between the band and the room; 1 + k: the three cables of needle k (their lower ends are where it is: worked out by the chip)
export const HARP = 72;
export function strings() {
  const A = [], C = []; for (let i = 0; i < HARP; i++) { const w = (i + 0.5) / HARP * TAU, up = i % 2 ? 1 : -1, t = w + up * 0.42; A.push(Math.sin(w) * 655, up > 0 ? 34 : -34, -Math.cos(w) * 655, h1(i)); C.push(Math.sin(t) * 74, up > 0 ? 66 : -66, -Math.cos(t) * 74, 0); }
  for (let k = 0; k < NEEDLES; k++) for (let j = 0; j < 3; j++) { const w = spireAt(k * 4) + (j - 1) * 0.022, r = MIDR + (j === 1 ? 20 : -9); A.push(Math.sin(w) * r, -46, -Math.cos(w) * r, h1(k * 3 + j)); C.push((j - 1) * 7, 0, j === 1 ? 7 : -4, 1 + k); }
  return [new Float32Array(A), new Float32Array(C)];
}

// ---------------------------------------------------------------- how it stands
const _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _m = new THREE.Matrix4(), _v = new THREE.Vector3(), _one = new THREE.Vector3(1, 1, 1), _y = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export const makeBones = () => Array.from({ length: BONES }, () => new THREE.Matrix4());
// st: fold (0 to 1: the spires lean out like a hand that opens), off[i] (a Matrix4 for one that has let go, or null), needles[k]: null (at home) or { at: Vector3 (its head, the Crown's own metres), tip: Vector3 (which way it hangs, a unit step) }, open (the eye)
export function pose(M, st) {
  M[B.ring].identity(); M[B.room].identity(); const t = st.t ?? 0;
  for (let i = 0; i < SPIRES; i++) { const w = spireAt(i), o = st.off?.[i]; if (o) { M[B.spire + i].copy(o); continue; } const f = 0.66 * clamp((st.fold ?? 0) * 1.35 - 0.35 * h1(i * 5.1), 0, 1) * (i % 2 ? 1.12 : 0.92) + 0.004 * Math.sin(t * 0.4 + i); M[B.spire + i].compose(_v.set(Math.sin(w) * MIDR, 0, -Math.cos(w) * MIDR), _q.setFromEuler(_e.set(-f, -w, 0)), _one); }
  for (let k = 0; k < NEEDLES; k++) { const n = st.needles?.[k]; if (n) { _q.setFromUnitVectors(_y, _d.copy(n.tip).negate()); M[B.needle + k].compose(n.at, _q, _one); } else M[B.needle + k].copy(M[B.spire + k * 4]).multiply(_m.makeTranslation(0, NEEDLE.hang, 0)); }
  for (let k = 0; k < LEAVES; k++) { const w = leafAt(k), dir = k % 2 ? -1 : 1, a = 1.95 * clamp((st.open ?? 0) * 1.25 - 0.25 * h1(k * 3.3)); M[B.leaf + k].compose(_v.set(Math.sin(w) * 30, 97 * dir, -Math.cos(w) * 30), _q.setFromEuler(_e.set(-a * dir, -w, 0)), _one); }
}

// Is a point (its own metres) in it, or within `pad` of it? The gaps between its spires, the strings and the air inside the ring are open. I: the bones turned round (inverse matrices), or null: as it hangs at home; st: { open, off }
const spireR = (S, y) => { const up = y >= 0, H = up ? S.up : S.down, u = Math.abs(y) / H; return u >= 1 ? -1 : S.R * (u < 0.4 ? 1.12 - 0.9 * u : u < 0.72 ? 0.76 - 1.1 * (u - 0.4) : 0.41 - 1.4 * (u - 0.72)); };
const needleR = y => { const d = -y; return d < 0 || d > NEEDLE.long ? -1 : d < 22 ? 17 : d < 104 ? 11 : d < 163 ? 16 : d < NEEDLE.joint - 14 ? 7 : NEEDLE.claw + 3; };
export function solid(x, y, z, pad = 0, I = null, st = null) {
  const r = Math.hypot(x, z), ay = Math.abs(y);
  if (r > IN - 3 - pad && r < OUT + 12 + pad && ay < 63 + pad) { const h = r > 770 ? lerp(58, 26, clamp((r - 770) / 36)) : r < 684 ? lerp(34, 56, clamp((r - IN) / 34)) : 58; if (ay < h + pad) return true; }
  if (r < ROOM.shut + 4 + pad && y > -152 - pad && y < 355 + pad) { if (y > 62) { if (r < (y < 100 ? 80 - (y - 62) : Math.max(1, 34 * (1 - (y - 100) / 255))) + pad) return true; } else if (y < -62) { if (r < (y > -100 ? 76 + (y + 62) : 34 + 32 * clamp((-100 - y) / 45)) + pad) return true; } else if (r < ((st?.open ?? 0) > 0.55 ? ROOM.r - 2 : ROOM.shut - 0.09 * ay) + pad) return true; }
  if (r > 480 - pad && r < 1080 + pad && y < 260 + pad && y > -330 - pad) {
    const w = Math.atan2(x, -z), n = Math.round(w / TAU * SPIRES);
    for (let k = -1; k <= 1; k++) { const i = ((n + k) % SPIRES + SPIRES) % SPIRES, S = SPIRE[i]; if (st?.off?.[i]) continue; if (I) _v.set(x, y, z).applyMatrix4(I[B.spire + i]); else { const a = spireAt(i); _v.set(x - Math.sin(a) * MIDR, y, z + Math.cos(a) * MIDR); } const R = spireR(S, _v.y); if (R > 0 && _v.x * _v.x + _v.z * _v.z < (R + pad) ** 2) return true; }
  }
  if (!I) return false;
  for (let k = 0; k < NEEDLES; k++) { _v.set(x, y, z).applyMatrix4(I[B.needle + k]); const R = needleR(_v.y); if (R > 0 && _v.x * _v.x + _v.z * _v.z < (R + pad) ** 2) return true; }
  if (st?.off) for (let i = 0; i < SPIRES; i++) if (st.off[i]) { _v.set(x, y, z).applyMatrix4(I[B.spire + i]); const R = spireR(SPIRE[i], _v.y); if (R > 0 && _v.x * _v.x + _v.z * _v.z < (R + pad) ** 2) return true; }
  return false;
}
