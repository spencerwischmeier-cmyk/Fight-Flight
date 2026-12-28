// The shape of the Thousand Mouths (act 4): a first rough form (LAND, round 34), whole enough to fly over: a high green tableland in the north that breaks off in a wall, a brown river that falls over it and winds down to the
// sea in five arms, limestone teeth, low hills, and one closed roof of trees over all of it. Plain numbers: no page, no three.js. Metres from the country's middle, x to the east, z to the south.
//
// The trees are part of the height (`roof`): what he sees is what he hits, and between the walls of a river the forest stands twenty-five metres high. So is the water: in a river the height is the water's surface, and `water` says where that is.
import { noise } from './desert-shape.js';

export const SIZE = 40960, HALF = SIZE / 2;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;

// ---- the wall of the tableland: how far south it stands at x
export const edgeAt = x => -10600 + 900 * Math.sin(x / 4300) + 620 * noise(x / 2600 + 5, 3.3) + 170 * noise(x / 700, 9.1) + 45 * noise(x / 210, 2.2);
export const FALLS = [{ x: -5200, wide: 330 }, { x: 9600, wide: 90 }, { x: -14800, wide: 70 }].map(f => ({ ...f, z: edgeAt(f.x) }));

// ---- the rivers: [x, z, half the width], from the source to the sea; `run`: metres a second
const up = f => [f.x, f.z, f.wide / 2];
export const RIVERS = [
  { name: 'The Amber', run: 1.6, line: [[-8600, -20800, 90], [-7000, -16500, 110], [-5600, -13200, 140], up(FALLS[0]), [-4700, -9600, 190], [-3300, -8300, 170], [-900, -7500, 150], [1500, -6300, 160], [2900, -4300, 170], [2500, -2400, 190], [500, -900, 330], [-1900, 300, 200], [-3300, 2100, 180], [-3000, 4100, 190], [-600, 6200, 640], [900, 7900, 300], [1500, 9000, 260]] },
  { name: 'Middle Mouth', run: 1.0, line: [[1500, 9000, 260], [3100, 10700, 210], [4000, 13200, 260], [5000, 16800, 420]] },
  { name: 'West Mouth', run: 1.0, line: [[900, 7900, 200], [-1100, 10300, 190], [-2900, 13000, 230], [-3600, 16800, 380]] },
  { name: 'Far West Mouth', run: 0.8, line: [[-1100, 10300, 130], [-4600, 11400, 110], [-7600, 13400, 150], [-8600, 16600, 300]] },
  { name: 'East Mouth', run: 0.9, line: [[1500, 9000, 180], [4700, 9100, 150], [8200, 10500, 170], [10300, 13600, 220], [11600, 17000, 360]] },
  { name: 'Far East Mouth', run: 0.8, line: [[8200, 10500, 110], [12600, 10900, 120], [16200, 13200, 170], [18300, 16600, 320]] },
  { name: 'The Little Amber', run: 2.0, line: [[11200, -20800, 40], [10300, -15000, 45], up(FALLS[1]), [9300, -8800, 60], [7200, -7000, 65], [4300, -6300, 70], [1700, -6250, 80]] },
  { name: 'The Black Water', run: 1.4, line: [[-16800, -20800, 30], [-15600, -14000, 34], up(FALLS[2]), [-13900, -7600, 60], [-12200, -4200, 70], [-8900, -1300, 75], [-6000, 900, 80], [-3300, 2100, 90]] },
];
// (the crooked arms between the mouths, and an old loop of the river that it has left: water that stands)
const LOOPS = [[[3100, 10700, 70], [6200, 12300, 60], [10300, 13600, 70]], [[-2900, 13000, 60], [300, 12000, 55], [4000, 13200, 60]], [[-4600, 11400, 50], [-5600, 14200, 60], [-3500, 15300, 60]], [[4900, 1000, 120], [6400, 2100, 130], [6500, 3700, 130], [5200, 4600, 110]], [[12600, 10900, 55], [13600, 13900, 60], [11600, 15600, 60]], [[7000, -4800, 40], [8300, -2900, 55], [9800, -1300, 60], [9400, 1600, 45], [6400, 2100, 60]]];
export const ISLANDS = [[500, -900, 330, 150, 2.6], [-700, 6150, 300, 120, 0.8], [-4650, -9500, 120, 45, 1.0], [4300, 14600, 420, 130, 1.4], [-3300, 15200, 380, 120, 1.75], [10900, 15300, 360, 110, 1.3], [2700, -3400, 260, 60, 1.6]];      // [x, z, half as long, half as wide, which way it lies]

export const PLACES = [
  { name: 'Amber Roads', x: -1000, z: 18200, radius: 3000, kind: 'sea', peak: 0 },
  { name: 'The Mouths', x: 4000, z: 13000, radius: 6500, kind: 'delta', peak: 30 },
  { name: 'Stiltmarket', x: 2700, z: 8780, radius: 800, kind: 'town', peak: 25 },
  { name: 'The Sleeping Pool', x: -600, z: 6200, radius: 1300, kind: 'lake', peak: 30 },
  { name: 'Lantern Island', x: 500, z: -900, radius: 500, kind: 'camp', peak: 80 },
  { name: 'The Long Veil', x: FALLS[0].x, z: FALLS[0].z, radius: 1500, kind: 'falls', peak: 340 },
  { name: 'The Teeth', x: 9200, z: -3200, radius: 3300, kind: 'rocks', peak: 330 },
  { name: 'Hundred Steps', x: -9300, z: 4200, radius: 1100, kind: 'ruins', peak: 190 },
  { name: 'Cutgrass', x: 12600, z: 5200, radius: 1200, kind: 'field', peak: 45 },
  { name: 'The High Green', x: 3000, z: -15500, radius: 4500, kind: 'highland', peak: 620 },
];
// ---- bare places in the forest: [x, z, half as long, half as wide, which way, how much of the grass is mud]
export const BARE = [[12600, 5200, 780, 45, 1.25, 0.2], [500, -900, 210, 85, 2.6, 0.7], [2700, 8770, 380, 110, -0.02, 0.6], [-9300, 4200, 210, 190, 0.3, 0.3], [-5650, FALLS[0].z + 1500, 60, 40, 0, 0.4]];
// the teeth: [x, z, how wide, how high, squeeze, turn, seed]
export const TEETH = (() => { let s = 4242; const r = () => { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; return s / 0x7fffffff; }, o = PLACES[6], out = [];
  for (let k = 0; out.length < 58 && k < 4000; k++) { const a = r() * 6.2832, q = Math.sqrt(r()) * 3250, x = o.x + Math.cos(a) * q, z = o.z + Math.sin(a) * q, w = 62 + 95 * r() * r() + 20 * r(); if (out.every(p => Math.hypot(p[0] - x, p[1] - z) > p[2] + w + 150)) out.push([x, z, w, 95 + 190 * Math.pow(r(), 1.3), 0.6 + 0.4 * r(), r() * 3.14, r() * 100]); } return out; })();
const SQ = 640, near = new Map(); for (const p of TEETH) { const R = p[2] + 130; for (let j = Math.floor((p[1] - R) / SQ); j <= (p[1] + R) / SQ; j++) for (let i = Math.floor((p[0] - R) / SQ); i <= (p[0] + R) / SQ; i++) { const k = j * 1000 + i; if (!near.has(k)) near.set(k, []); near.get(k).push(p); } }

// ---- how far it is to the nearest shore (over 0: in the water) and which way the water runs, every 80 m; laid once, in a few hundredths of a second
const N = 514, C = 80, H1 = HALF + C / 2;
let shore = null, runX = null, runZ = null;
function through(pts, step) { const out = [], n = pts.length; for (let i = 0; i < n - 1; i++) { const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(n - 1, i + 2)], k = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / step)); for (let j = 0; j < k; j++) { const t = j / k; out.push([0, 1].map(m => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t * t * t)).concat(mix(b[2], c[2], smooth(0, 1, t)))); } } out.push([...pts[n - 1]]); return out; }
export const COURSES = RIVERS.map(r => ({ ...r, points: through(r.line, 160) }));
function* lay() {
  const s = new Float32Array(N * N).fill(-3000), a = new Float32Array(N * N), b = new Float32Array(N * N);
  for (const { points: P, run } of [...COURSES, ...LOOPS.map(l => ({ points: through(l, 160), run: 0.15 }))]) for (let i = 1; i < P.length; i++) {
    if (i % 24 === 0) yield; const p = P[i - 1], q = P[i], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz) || 1, R = 1500 + Math.max(p[2], q[2]), i0 = clamp(Math.floor((Math.min(p[0], q[0]) - R + H1) / C), 0, N - 1), i1 = clamp(Math.ceil((Math.max(p[0], q[0]) + R + H1) / C), 0, N - 1), j0 = clamp(Math.floor((Math.min(p[1], q[1]) - R + H1) / C), 0, N - 1), j1 = clamp(Math.ceil((Math.max(p[1], q[1]) + R + H1) / C), 0, N - 1);
    for (let j = j0; j <= j1; j++) for (let k = i0; k <= i1; k++) { const x = k * C - H1 - p[0], z = j * C - H1 - p[1], t = clamp((x * dx + z * dz) / (l * l), 0, 1), d = mix(p[2], q[2], t) - Math.hypot(x - dx * t, z - dz * t), o = j * N + k; if (d > s[o]) { s[o] = d; a[o] = dx / l * run; b[o] = dz / l * run; } }
  }
  yield; runX = a; runZ = b; shore = s;
}
let work = null; const all = () => { if (!shore) { work ??= lay(); while (!work.next().done); work = null; } };
export const Shape = { get ready() { return !!shore; }, making: () => (shore ? [][Symbol.iterator]() : (work ??= lay())), build: all, gone() { shore = runX = runZ = work = null; } };
const at2 = (A, u, v) => { const i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * N + i; return (A[o] * (1 - a) + A[o + 1] * a) * (1 - b) + (A[o + N] * (1 - a) + A[o + N + 1] * a) * b; };
// metres to the shore of a river or a pool, over 0 in the water; its line goes in and out as banks do, and islands lie in it
export function shoreAt(x, z) {
  if (!shore) all(); const u = clamp((x + H1) / C, 0, N - 1.01), v = clamp((z + H1) / C, 0, N - 1.01); let s = at2(shore, u, v); if (s < -900) return s;
  s += 22 * noise(x / 260 + 7, z / 260) + 8 * noise(x / 85, z / 85 + 3);
  if (s > 0) for (const [a, b, l, w, t] of ISLANDS) { const dx = x - a, dz = z - b; if (dx * dx + dz * dz > (l + 300) ** 2) continue; const c = Math.cos(t), e = Math.sin(t), r = Math.hypot((dx * c + dz * e) / l, (dz * c - dx * e) / w), d = (r - 1) * w + 16 * noise(x / 110, z / 110 + 8); if (d < s) s = d; }
  return s;
}
// metres inland of the coast (under 0: the sea)
export const inland = (x, z) => 15300 + 700 * noise(x / 5200 + 2, 1.7) + 260 * noise(x / 1500, 4.2) + 900 * Math.cos(x / 9000) - z + 60 * noise(x / 420, z / 420);
const high = (x, z) => { const e = edgeAt(x) - z; if (e > 200) return 1; if (e < -200) return 0; let w = 82; for (const f of FALLS) { const d = Math.abs(x - f.x) - f.wide / 2; if (d < 260) w = 30 + 52 * smooth(20, 260, d); } return smooth(-w, w, e + 20 * noise(x / 160, z / 160)); };          // 1: up on the tableland
// the level of the water, and of the ground beside it: down from the wall to the sea, one in two hundred and fifty
export const levelAt = (x, z, k = high(x, z)) => { const t = clamp((15600 - z) / 26000, 0, 1), low = 0.35 + 100 * Math.pow(t, 1.2); return k > 0 ? low + (300 + clamp(edgeAt(x) - z, 0, 9000) * 0.006 - low) * k : low; };
const bareIn = (x, z) => { let k = 0; for (const [a, b, l, w, t] of BARE) { const dx = x - a, dz = z - b; if (dx * dx + dz * dz > (l + 200) ** 2) continue; const c = Math.cos(t), s = Math.sin(t), u = Math.abs(dx * c + dz * s) - l, v = Math.abs(dz * c - dx * s) - w; k = Math.max(k, 1 - smooth(-10, 34, Math.max(u, v) + 34 * noise(x / 170, z / 170) + 14 * noise(x / 60, z / 60))); } return k; };
const teeth = (x, z) => { const list = near.get(Math.floor(z / SQ) * 1000 + Math.floor(x / SQ)); let up1 = 0, side = 0; if (list) for (const p of list) { const dx = x - p[0], dz = z - p[1], c = Math.cos(p[5]), s = Math.sin(p[5]), r = Math.hypot(dx * c + dz * s, (dz * c - dx * s) / p[4]) - p[2] * (1 + 0.3 * noise(x / 95 + p[6], z / 95)) - 6 * noise(x / 40, z / 40); if (r > 110) continue; const k = smooth(26, -20, r), dome = p[3] * (0.80 + 0.20 * smooth(0, -p[2], r)), foot = 26 * smooth(110, 10, r); const h = Math.max(foot, dome * k); if (h > up1) { up1 = h; side = k * (1 - k) * 4; } } return [up1, side]; };
const G = { bare: 0, roof: 0, shore: 0, cliff: 0, sea: 0 };                      // (what `height` has found on its way: `ground` asks for the same point)
// how high the trees stand there: 0 none
let X0 = NaN, Z0 = NaN, H0 = 0; function solve(x, z) { if (x === X0 && z === Z0) return H0; X0 = x; Z0 = z; return H0 = solve1(x, z); }
function solve1(x, z) {
  const s = G.shore = shoreAt(x, z), c = G.sea = inland(x, z), k = high(x, z); G.cliff = k * (1 - k) * 4; G.bare = 0; G.roof = 0;
  if (c < 0) { G.roof = 0; return Math.max(-70, c * 0.03 - 0.4 - 3 * smooth(-60, -400, c)); }
  const w = levelAt(x, z, k), b = G.bare = s < 90 ? bareIn(x, z) : 0; if (s > 0) return Math.max(w, 0.35);
  const away = smooth(-60, -900, s), bank = 2.6 * smooth(0, -9, s) + 3 * smooth(-20, -200, s) + 2.5 * noise(x / 300, z / 300) * smooth(-10, -120, s);
  let hill = 0; if (away > 0 && b < 1) { const n = noise(x / 2700 + 40, z / 2700) + 0.5 * noise(x / 1150, z / 1150 + 9), m = noise(x / 520 + 5, z / 520); hill = away * smooth(200, 2500, c) * (Math.max(0, n + 0.04) * 260 * (1 + 0.35 * m) + 9 * (m + 0.4)); if (k > 0) hill += k * away * ((0.5 + noise(x / 3100 + 11, z / 3100) + 0.5 * Math.abs(noise(x / 1500, z / 1500 + 5))) * 210 + 40 * m); }
  const T = x > 5000 && x < 13400 && z > -7400 && z < 1000 ? teeth(x, z) : null; if (T) { hill = Math.max(hill * mix(0.3, 1, smooth(3000, 4300, Math.hypot(x - 9200, z + 3200))), T[0]); G.cliff = Math.max(G.cliff, T[1]); }
  { const dx = x + 9300, dz = z - 4200, d = dx * dx + dz * dz; if (d < 490000) hill += (52 - hill * 0.4) * smooth(700, 130, Math.sqrt(d)); }      // (the hill the temple stands on)
  const grown = smooth(-2, -30, s) * smooth(18, 70, c) * (1 - b) * (1 - 0.72 * G.cliff); G.roof = grown;
  const tall = mix(9, 24, smooth(300, 2600, c)) + 5 * noise(x / 190 + 2, z / 190) + 1.3 * noise(x / 60, z / 60 + 6);          // (mangroves by the sea are low)
  return Math.min(w + bank, 0.5 + c * 0.06) + hill + grown * tall;
}
export const height = (x, z) => solve(x, z);
// ---- its four grounds: the roof of trees, rock, grass, mud and sand
export function ground(x, z, h, slope, out) {
  solve(x, z); const { shore: s, bare, roof, cliff, sea } = G; if (s > 24 || sea < -200) { out[3] = 1; return out; }
  const rock = cliff > 0.25 ? smooth(0.25, 0.65, cliff + 0.3 * noise(x / 60, z / 60)) : 0, mud = Math.max(smooth(-15, -5, s), smooth(60, 24, sea), bare * 0.5 * smooth(-0.2, 0.4, noise(x / 60, z / 60 + 4)));
  out[1] = rock; out[0] = smooth(0.04, 0.40, roof) * (1 - rock); out[3] = mud * (1 - rock) * (1 - out[0]); out[2] = Math.max(0, 1 - out[0] - out[1] - out[3]); return out;
}
// ---- water that is not the sea (areas: AREA.water)
export function water(x, z, o) {
  solve(x, z); const s = Math.min(G.shore, G.sea + 30), u = clamp((x + H1) / C, 0, N - 1.01), v = clamp((z + H1) / C, 0, N - 1.01); o.east = at2(runX, u, v); o.south = at2(runZ, u, v); o.white = 0; if (s < -40) return s;
  for (const f of FALLS) { const dx = x - f.x, dz = z - f.z; if (Math.abs(dx) < f.wide + 200 && dz > -260 && dz < 900) { o.white = Math.max(o.white, dz < 0 ? smooth(-240, -20, dz) * 0.7 : smooth(760, 40, dz)); const k = 1 + 2.5 * smooth(500, 0, Math.abs(dz)); o.east *= k; o.south *= k; } }
  return s;
}
// ---- mist (AREA.mist): over the upper river, in the pockets of the tableland, and thick where the great water comes down
export function mist(x, z, h) {
  let m = 0; solve(x, z); const s = G.shore, k = high(x, z); m = smooth(-520, 40, s) * mix(0.55, 0.12, smooth(-7000, 6000, z)) * (1 - k); if (k > 0) m = Math.max(m, k * 0.6 * smooth(70, 0, h - levelAt(x, z, k) - 30));
  for (const f of FALLS) { const d = Math.hypot(x - f.x, z - f.z - 160); if (d < 1100) m = Math.max(m, smooth(1100, 120, d) * (0.5 + 0.5 * Math.min(1, f.wide / 200))); } return m * smooth(300, 1500, inland(x, z));
}
export const roofAt = (x, z) => { solve(x, z); return G.roof; }, bankAt = (x, z) => { solve(x, z); return G.sea < 4 ? -999 : G.bare > 0.3 ? -998 : G.shore; }, inAt = (x, z) => { solve(x, z); return G.sea; };
