// The shape of the Thousand Mouths (act 4): a high green tableland in the north that breaks off in a wall, a brown river that falls over it and winds down to the
// sea in five arms, limestone teeth, low hills, and one closed roof of trees over all of it. Plain numbers: no page, no three.js. Metres from the country's middle, x to the east, z to the south.
//
// The trees are part of the height (`roof`): what he sees is what he hits, and between the walls of a river the forest stands twenty-five metres high. So is the water: in a river the height is the water's surface, and `water` says where that is.
import { noise } from './desert-shape.js';
import { stoneAt, POCKETS } from './delta-things-plan.js';      // (the open places that what stands there needs: RIVER's)

export const SIZE = 40960, HALF = SIZE / 2;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;

// (what depends on x alone is worked out once for each of the grid's two thousand columns: four million points ask for it, some three times)
const column = f => { const C = new Float64Array(2050).fill(NaN); return x => { const i = (x + HALF) / 20; if (i >= 0 && i < 2050 && i === Math.floor(i)) { const v = C[i]; return v === v ? v : (C[i] = f(x)); } return f(x); }; };
// ---- the wall of the tableland: how far south it stands at x
export const edgeAt = column(x => -10600 + 900 * Math.sin(x / 4300) + 620 * noise(x / 2600 + 5, 3.3) + 170 * noise(x / 700, 9.1) + 45 * noise(x / 210, 2.2));
export const FALLS = [{ x: -5200, wide: 330 }, { x: 9600, wide: 90 }, { x: -14800, wide: 70 }, { x: 5600, wide: 44 }].map(f => ({ ...f, z: edgeAt(f.x) }));

// ---- the rivers: [x, z, half the width], from the source to the sea; `run`: metres a second
const up = f => [f.x, f.z, f.wide / 2];
export const RIVERS = [
  { name: 'The Amber', run: 1.6, line: [[-8600, -20800, 90], [-6900, -18700, 100], [-7400, -16500, 110], [-5600, -13200, 140], up(FALLS[0]), [-4700, -9600, 190], [-3300, -8300, 170], [-900, -7500, 150], [1500, -6300, 160], [2900, -4300, 170], [2500, -2400, 190], [500, -900, 330], [-1900, 300, 200], [-3300, 2100, 180], [-3000, 4100, 190], [-600, 6200, 640], [900, 7900, 300], [1500, 9000, 260]] },
  { name: 'Middle Mouth', run: 1.0, line: [[1500, 9000, 260], [3100, 10700, 210], [4000, 13200, 260], [5000, 16800, 420]] },
  { name: 'West Mouth', run: 1.0, line: [[900, 7900, 200], [-1100, 10300, 190], [-2900, 13000, 230], [-3600, 16800, 380]] },
  { name: 'Far West Mouth', run: 0.8, line: [[-1100, 10300, 130], [-4600, 11400, 110], [-7600, 13400, 150], [-8600, 16600, 300]] },
  { name: 'East Mouth', run: 0.9, line: [[1500, 9000, 180], [4700, 9100, 150], [8200, 10500, 170], [10300, 13600, 220], [11600, 17000, 360]] },
  { name: 'Far East Mouth', run: 0.8, line: [[8200, 10500, 110], [12600, 10900, 120], [16200, 13200, 170], [18300, 16600, 320]] },
  { name: 'The Little Amber', run: 2.0, line: [[11200, -20800, 40], [12100, -18300, 42], [10200, -16100, 45], [10700, -13400, 45], up(FALLS[1]), [9300, -8800, 60], [7200, -7000, 65], [4300, -6300, 70], [1700, -6250, 80]] },
  { name: 'The Black Water', run: 1.4, line: [[-16800, -20800, 30], [-15200, -18200, 32], [-16300, -15900, 34], [-14900, -13300, 34], up(FALLS[2]), [-13700, -8300, 60], [-14000, -6300, 64], [-12000, -4500, 70], [-10900, -2700, 72], [-8800, -2000, 75], [-7800, -100, 78], [-6000, 900, 80], [-3300, 2100, 90]] },
];
// (the crooked arms between the mouths, and an old loop of the river that it has left: water that stands)
// (streams without a name, thirty steps across: each has worn a valley for itself, and they are what one steers by between the rivers. They wander: `wandered`)
const STREAMS = [[[-14200, 9300, 22], [-11200, 9500, 25], [-8600, 10700, 27], [-6600, 10500, 30], [-4700, 11350, 34]], [[-14300, 1200, 22], [-12000, 2300, 24], [-8600, 1900, 26], [-5700, 3100, 30], [-3050, 3900, 34]], [[5250, 4550, 36], [3700, 4700, 30], [2200, 5700, 32], [500, 6200, 40]], [[17200, 700, 20], [15300, 2700, 24], [15700, 5900, 26], [13900, 8300, 28], [12700, 10850, 34]],
  [[19000, -7600, 20], [16200, -5600, 24], [14600, -2700, 26], [12000, -500, 28], [9400, 1550, 34]], [[-19000, -6600, 20], [-16800, -4900, 22], [-14100, -5100, 26], [-12100, -4500, 32]], [[-9300, -8900, 20], [-8000, -6700, 24], [-7700, -4100, 26], [-6700, -1700, 28], [-6100, 800, 34]], [[2600, -9500, 20], [900, -8300, 26], [-850, -7550, 34]], [[7200, 5900, 20], [5500, 7300, 26], [4750, 9050, 34]],
  [[2300, -20000, 20], [100, -17800, 24], [-2800, -16200, 28], [-5700, -14300, 36]], [[8200, -19500, 20], [6700, -17000, 24], [4600, -14600, 26], [5500, -12600, 24], up(FALLS[3]), [5950, -9000, 30], [4900, -7600, 30], [4250, -6350, 36]], [[-19500, 6200, 20], [-16000, 7100, 24], [-13600, 11200, 26], [-10700, 13900, 30], [-10300, 16000, 44]]];
const wandered = pts => { const P = through(pts, 60), n = P.length; return P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = Math.min(1, i / 9, (n - 1 - i) / 9) * smooth(260, 900, Math.abs(p[0] - FALLS[3].x) + Math.abs(p[1] - FALLS[3].z)), q = (190 * noise(i * 60 / 640 + pts[0][0], 4.4) + 70 * noise(i * 60 / 230 + pts[0][0], 8.8)) * k; return [p[0] - (b[1] - a[1]) / l * q, p[1] + (b[0] - a[0]) / l * q, p[2] + 13]; }); };
const LOOPS = [[[3100, 10700, 70], [6200, 12300, 60], [10300, 13600, 70]], [[-2900, 13000, 60], [300, 12000, 55], [4000, 13200, 60]], [[-4600, 11400, 50], [-5600, 14200, 60], [-3500, 15300, 60]], [[4900, 1000, 120], [6400, 2100, 130], [6500, 3700, 130], [5200, 4600, 110]], [[12600, 10900, 55], [13600, 13900, 60], [11600, 15600, 60]], [[7000, -4800, 40], [8300, -2900, 55], [9800, -1300, 60], [9400, 1600, 45], [6400, 2100, 60]]];
// (one long wooded island in the Sleeping Pool is not the land's: it is the Ferryman himself, src/ferryman.js. The last ones, with a 1 behind them, are bars of sand: nothing grows there)
export const ISLANDS = [[500, -900, 330, 150, 2.6], [-4650, -9500, 120, 45, 1.0], [4300, 14600, 420, 130, 1.4], [-3300, 15200, 380, 120, 1.75], [10900, 15300, 360, 110, 1.3], [2700, -3400, 260, 60, 1.6],
  [-2100, -7820, 150, 26, 0.35, 1], [2360, -5500, 130, 24, 0.95, 1], [-2650, 1050, 170, 30, 2.25, 1], [-3260, 3150, 150, 24, 1.6, 1], [3420, 11650, 190, 34, 1.25, 1], [-1950, 11700, 160, 30, 2.2, 1], [9200, 12000, 150, 30, 0.95, 1], [-6100, 12300, 120, 22, 0.6, 1], [4720, 16100, 260, 50, 1.4, 1]];      // [x, z, half as long, half as wide, which way it lies, 1: sand]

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
// ---- bare places in the forest: [x, z, half as long, half as wide, which way, how much of the grass is mud, what it is (none: grass; 1: burnt; 2: rice under water)]
export const BARE = [[12600, 5200, 830, 64, 1.25, 0.25], [500, -900, 210, 85, 2.6, 0.7], [2700, 8770, 380, 110, -0.02, 0.6], [-9300, 4200, 118, 118, 0.3, 0.3], [-5650, FALLS[0].z + 1500, 60, 40, 0, 0.4], ...POCKETS];
const bareNear = new Map(), BQ = 512, sown = b => { const q = { x: b[0], z: b[1], l: b[2], w: b[3], c: Math.cos(b[4]), s: Math.sin(b[4]), kind: b[6] }, R = Math.hypot(b[2], b[3]) + 70; for (let j = Math.floor((b[1] - R) / BQ); j <= (b[1] + R) / BQ; j++) for (let i = Math.floor((b[0] - R) / BQ); i <= (b[0] + R) / BQ; i++) { const k = j * 1000 + i; if (!bareNear.has(k)) bareNear.set(k, []); bareNear.get(k).push(q); } };
// the teeth: [x, z, how wide, how high, squeeze, turn, seed]
export const TEETH = (() => { let s = 4242; const r = () => { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; return s / 0x7fffffff; }, o = PLACES[6], out = [];
  for (let k = 0; out.length < 58 && k < 4000; k++) { const a = r() * 6.2832, q = Math.sqrt(r()) * 3250, x = o.x + Math.cos(a) * q, z = o.z + Math.sin(a) * q, w = 62 + 95 * r() * r() + 20 * r(); if (out.every(p => Math.hypot(p[0] - x, p[1] - z) > p[2] + w + 150)) out.push([x, z, w, 95 + 190 * Math.pow(r(), 1.3), 0.6 + 0.4 * r(), r() * 3.14, r() * 100]); } return out; })();
const SQ = 640, near = new Map(); for (const p of TEETH) { const R = p[2] + 130; for (let j = Math.floor((p[1] - R) / SQ); j <= (p[1] + R) / SQ; j++) for (let i = Math.floor((p[0] - R) / SQ); i <= (p[0] + R) / SQ; i++) { const k = j * 1000 + i; if (!near.has(k)) near.set(k, []); near.get(k).push(p); } }

// ---- how far it is to the nearest shore (over 0: in the water) and which way the water runs, every 80 m; laid once, in a few hundredths of a second
const N = 514, C = 80, H1 = HALF + C / 2;
let shore = null, runX = null, runZ = null;
function through(pts, step) { const out = [], n = pts.length; for (let i = 0; i < n - 1; i++) { const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(n - 1, i + 2)], k = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / step)); for (let j = 0; j < k; j++) { const t = j / k; out.push([0, 1].map(m => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t * t * t)).concat(mix(b[2], c[2], smooth(0, 1, t)))); } } out.push([...pts[n - 1]]); return out; }
export const COURSES = RIVERS.map(r => ({ ...r, points: through(r.line, 160) }));
// ...and what people have cut out of the forest along the rivers, a field here and there: meadows, burnt ones, rice about the Stiltmarket and down the arms. Never near a place that has a mission of its own
export const FIELDS = (() => { let n = 977; const r = () => { n = (Math.imul(n, 1103515245) + 12345) & 0x7fffffff; return n / 0x7fffffff; }, out = [], far = [['Lantern Island', 1100], ['Hundred Steps', 1000], ['Cutgrass', 1900], ['The Long Veil', 1700], ['The Teeth', 3900], ['The Sleeping Pool', 900], ['Stiltmarket', 620]].map(([k, d]) => [PLACES.find(p => p.name === k), d]);
  for (let k = 0; out.length < 44 && k < 3000; k++) {
    const c = COURSES[Math.floor(r() * COURSES.length)], q = c.points[Math.floor(r() * c.points.length)], a = r() * 6.2832, d = q[2] + 110 + 520 * r() * r(), x = q[0] + Math.cos(a) * d, z = q[1] + Math.sin(a) * d, wet = z > 7300 && r() < 0.62, l = wet ? 130 + 210 * r() : 50 + 95 * r(), w = l * (0.45 + 0.3 * r());
    if (z < -9300 || z > 14300 || Math.abs(x) > 18000 || far.some(([p, m]) => Math.hypot(p.x - x, p.z - z) < m + l) || out.some(f => Math.hypot(f[0] - x, f[1] - z) < 500 + f[2] + l)) continue; if (COURSES.some(o => o.points.some(p => Math.hypot(p[0] - x, p[1] - z) < p[2] + w * 0.7 + 25))) continue;
    out.push([x, z, l, w, r() * 3.14, wet ? 0.5 : 0.15 + 0.4 * r(), wet ? 2 : r() < 0.45 ? 1 : 0]); } return out; })();
for (const b of BARE) sown(b); for (const b of FIELDS) sown(b);

function* lay() {
  const s = new Float32Array(N * N).fill(-3000), a = new Float32Array(N * N), b = new Float32Array(N * N);
  for (const { points: P, run } of [...COURSES, ...LOOPS.map(l => ({ points: through(l, 160), run: 0.15 })), ...STREAMS.map(l => ({ points: wandered(l), run: 0.9 }))]) for (let i = 1; i < P.length; i++) {
    if (i % 24 === 0) yield; const p = P[i - 1], q = P[i], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz) || 1, R = (p[2] < 50 ? 1000 : 1500) + Math.max(p[2], q[2]), i0 = clamp(Math.floor((Math.min(p[0], q[0]) - R + H1) / C), 0, N - 1), i1 = clamp(Math.ceil((Math.max(p[0], q[0]) + R + H1) / C), 0, N - 1), j0 = clamp(Math.floor((Math.min(p[1], q[1]) - R + H1) / C), 0, N - 1), j1 = clamp(Math.ceil((Math.max(p[1], q[1]) + R + H1) / C), 0, N - 1);
    for (let j = j0; j <= j1; j++) for (let k = i0; k <= i1; k++) { const x = k * C - H1 - p[0], z = j * C - H1 - p[1], t = clamp((x * dx + z * dz) / (l * l), 0, 1), e = x - dx * t, f = z - dz * t, d = p[2] + (q[2] - p[2]) * t - Math.sqrt(e * e + f * f), o = j * N + k; if (d > s[o]) { s[o] = d; a[o] = dx / l * run; b[o] = dz / l * run; } }
  }
  yield; runX = a; runZ = b; shore = s;
}
let work = null; const all = () => { if (!shore) { work ??= lay(); while (!work.next().done); work = null; } };
export const Shape = { get ready() { return !!shore; }, making: () => (shore ? [][Symbol.iterator]() : (work ??= lay())), build: all, gone() { shore = runX = runZ = work = null; } };
const at2 = (A, u, v) => { const i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * N + i; return (A[o] * (1 - a) + A[o + 1] * a) * (1 - b) + (A[o + N] * (1 - a) + A[o + N + 1] * a) * b; };
// metres to the shore of a river or a pool, over 0 in the water; its line goes in and out as banks do, and islands lie in it
const ISLES = ISLANDS.map(([x, z, l, w, t, sand]) => ({ x, z, l, w, c: Math.cos(t), e: Math.sin(t), far: (l + 300) ** 2, sand: sand ?? 0 }));      // (no lists taken apart where four million points pass)
export function shoreAt(x, z) {
  if (!shore) all(); const u = clamp((x + H1) / C, 0, N - 1.01), v = clamp((z + H1) / C, 0, N - 1.01); let s = at2(shore, u, v); if (s < -900) return s;
  s += 22 * noise(x / 260 + 7, z / 260) + 8 * noise(x / 85, z / 85 + 3);
  if (s > 0) for (let i = 0; i < ISLES.length; i++) { const q = ISLES[i], dx = x - q.x, dz = z - q.z; if (dx * dx + dz * dz > q.far) continue; const { l, w, c, e, sand } = q, u = (dx * c + dz * e) / l, v = (dz * c - dx * e) / w, r = Math.sqrt(u * u + v * v), d = (r - 1) * w + (sand ? 7 : 16) * noise(x / 110, z / 110 + 8); if (sand && d < 130) G.isle = 1; if (d < s) { s = d; if (sand) G.sand = 1; } }
  return s;
}
// metres inland of the coast (under 0: the sea)
const coastAt = column(x => 15300 + 700 * noise(x / 5200 + 2, 1.7) + 260 * noise(x / 1500, 4.2) + 900 * Math.cos(x / 9000)); export const inland = (x, z) => { const c = coastAt(x) - z; return c + 60 * noise(x / 420, z / 420); };
// 1: up on the tableland. The wall comes down in two steps with a ledge of trees between them, higher here and lower there; sheer and in one where water falls over it
// (between the great fall and x = -3300 the wall and what lies on it stay as they were when the hall behind the water was measured into them: src/areas/delta-cave.js)
const kept = (x, z) => (z < -10300 ? smooth(-5900, -5650, x) * smooth(-2950, -3250, x) * smooth(-10300, -10600, z) : 0);
const SHEER = FALLS.map(f => [f.x, f.wide / 2]), high = (x, z) => {
  const e = edgeAt(x) - z; G.wall = 0; if (e > 200) return 1; if (e < -200) return 0; let one = smooth(-6000, -5750, x) * smooth(-2900, -3200, x), w = 82; for (let i = 0; i < SHEER.length; i++) { const d = Math.abs(x - SHEER[i][0]) - SHEER[i][1]; if (d < 260) { one = Math.max(one, smooth(260, 60, d)); w = 30 + 52 * smooth(20, 260, d); } }
  { const q = smooth(17500, 19300, Math.abs(x)); if (q > 0) { one = Math.max(one, q); w = mix(w, 130, q); } }      // (where the world begins again no cliff)
  const n = e + 20 * noise(x / 160, z / 160), t0 = one > 0 ? smooth(-w, w, n) : 0; if (one >= 1) { G.wall = 4 * t0 * (1 - t0); return t0; }
  const m = n + 34 * (0.3 - Math.abs(noise(x / 170, 5.5))), a = 0.34 + 0.55 * noise(x / 620 + 3, 7.7), t1 = smooth(-126, -46, m), t2 = smooth(-32, 48, m), k2 = a * t1 + (1 - a) * t2;
  G.wall = Math.max(4 * t1 * (1 - t1) * Math.min(1, a * 3), 4 * t2 * (1 - t2)) * (1 - one) + 4 * t0 * (1 - t0) * one; return mix(k2, t0, one); };
// the level of the water, and of the ground beside it: down from the wall to the sea, one in two hundred and fifty
const last = new Float64Array(5).fill(NaN);      // (the last row's level, and the last point's height: a list, for a number kept by itself is made anew each time it changes)
export const levelAt = (x, z, k = high(x, z)) => { if (z !== last[0]) { last[0] = z; last[1] = 0.9 + 99.4 * Math.pow(clamp((15600 - z) / 26000, 0, 1), 1.2); } const low = last[1]; return k > 0 ? low + (300 + clamp(edgeAt(x) - z, 0, 9000) * 0.006 - low) * k : low; };
const bareIn = (x, z) => { const list = bareNear.get(Math.floor(z / BQ) * 1000 + Math.floor(x / BQ)); if (!list) return 0; let k = 0; for (let i = 0; i < list.length; i++) { const { x: a, z: b, l, w, c, s, kind } = list[i], dx = x - a, dz = z - b, R = l + 60; if (dx * dx + dz * dz > R * R + w * w) continue; const u = Math.abs(dx * c + dz * s) - l, v = Math.abs(dz * c - dx * s) - w, q = 1 - smooth(-10, 34, Math.max(u, v) + 34 * noise(x / 170, z / 170) + 14 * noise(x / 60, z / 60)); if (q > k) { k = q; G.kind = kind ?? 0; } } return k; };
// (a tooth: sheer to a shoulder, a ledge here and there, a crooked head; its foot in a skirt of fallen rock and trees)
const teeth = (x, z) => { const list = near.get(Math.floor(z / SQ) * 1000 + Math.floor(x / SQ)); let up1 = 0, side = 0; if (list) for (const p of list) {
  const dx = x - p[0], dz = z - p[1], c = Math.cos(p[5]), s = Math.sin(p[5]), r = Math.hypot(dx * c + dz * s, (dz * c - dx * s) / p[4]) - p[2] * (1 + 0.34 * noise(x / 95 + p[6], z / 95)) - 9 * noise(x / 42, z / 42 + p[6]); if (r > 110) continue;
  const a = 0.30 + 0.22 * noise(p[6], x / 210 + z / 330), t1 = smooth(24, -6, r), t2 = smooth(-10, -36, r), k = p[2] < 78 ? smooth(20, -18, r) : a * t1 + (1 - a) * t2, head = 0.80 + 0.20 * smooth(-10, -p[2], r + 40 * noise(x / 80 + 9, z / 80 + p[6])), foot = 30 * smooth(110, 10, r), h = Math.max(foot, p[3] * head * k); if (h > up1) { up1 = h; side = p[2] < 78 ? 4 * k * (1 - k) : Math.max(4 * t1 * (1 - t1), 4 * t2 * (1 - t2)); } } return [up1, side]; };
const G = { bare: 0, roof: 0, shore: 0, cliff: 0, sea: 0, wall: 0, trees: 0, kind: 0, bar: 0, sand: 0, isle: 0 };                      // (what `height` has found on its way: `ground` asks for the same point)
// how high the trees stand there: 0 none
function solve(x, z) { if (x === last[2] && z === last[3]) return last[4]; last[2] = x; last[3] = z; return last[4] = solve1(x, z); }
function solve1(x, z) {
  G.sand = G.isle = 0; const s = G.shore = shoreAt(x, z), c = G.sea = inland(x, z), k = high(x, z); G.cliff = G.wall; G.bare = G.roof = G.trees = 0; G.kind = 0; G.bar = 0;
  if (c < 0) { G.roof = 0; return Math.max(-70, c * 0.03 - 0.4 - 3 * smooth(-60, -400, c)); }
  const w = levelAt(x, z, k), b = G.bare = s < 90 ? bareIn(x, z) : 0; if (s > 0) return Math.max(w, 0.9);
  // (beaches: here and there the trees stand back from the water by the width of a field, and mud and sand lie bare)
  const bar = G.bar = G.sand ? 1.6 : s > -240 ? smooth(0.10, 0.40, noise(x / 640 + 21, z / 640)) * (1 - k) : 0, away = smooth(-60, -900, s), bank = (2.6 * smooth(0, -9, s) * (1 - 0.55 * Math.min(1, bar)) + 3 * smooth(-20 - 60 * bar, -200, s) + 2.5 * noise(x / 300, z / 300) * smooth(-10 - 60 * bar, -120, s)) * (G.sand ? 0.6 : 1);
  const old = kept(x, z); let hill = 0; if (away > 0) { const n = noise(x / 2700 + 40, z / 2700) + 0.5 * noise(x / 1150, z / 1150 + 9), m = noise(x / 520 + 5, z / 520), v = 1 - 2 * Math.abs(noise(x / 980 + 3, z / 980 + 17)); hill = away * smooth(200, 2500, c) * (Math.max(0, n + 0.04) * (235 + 25 * old) * (1 + 0.35 * m) + 9 * (m + 0.4) + 24 * (1 - old) * v * smooth(-0.35, 0.25, n)); if (k > 0) hill += k * away * ((0.5 + noise(x / 3100 + 11, z / 3100) + 0.5 * Math.abs(noise(x / 1500, z / 1500 + 5))) * 210 + 40 * m); }
  if (k < 1 && z < -9200 && old < 1) { const e = edgeAt(x) - z; if (e > -380) { let d = 999; for (const [a, r] of SHEER) d = Math.min(d, Math.abs(x - a) - r); hill += 34 * smooth(-360, -100, e) * (1 - k) * smooth(60, 330, d) * (1 - old); } }      // (what has fallen from the wall)
  const T = x > 5000 && x < 13400 && z > -7400 && z < 1000 ? teeth(x, z) : null; if (T) { hill = Math.max(hill * mix(0.3, 1, smooth(3000, 4300, Math.hypot(x - 9200, z + 3200))), T[0]); G.cliff = Math.max(G.cliff, T[1]); }
  { const dx = x + 9300, dz = z - 4200, d = dx * dx + dz * dz; if (d < 490000) { const r = Math.sqrt(d); hill = hill * smooth(240, 700, r) + 52 * smooth(700, 200, r); } }      // (the hill the temple stands on)
  { const dx = x - 12600, dz = z - 5200; if (dx * dx + dz * dz < 2.4e6 && hill > 0) hill *= smooth(140, 640, Math.max(Math.abs(dx * 0.3153 + dz * 0.9490) - 780, Math.abs(dz * 0.3153 - dx * 0.9490) - 40)); }      // (level ground about the strip at Cutgrass)
  const grown = G.sand ? 0 : smooth(-2 - 72 * bar, -28 - 72 * bar, s) * smooth(18, 70, c) * (1 - b) * (1 - 0.82 * G.cliff); G.roof = grown;
  // (mangroves by the sea are low; along the rivers stand the great ones, a wall of them forty metres high from its foot)
  const tall = mix(9, 24, smooth(300, 2600, c)) + 5 * noise(x / 190 + 2, z / 190) + 1.3 * noise(x / 60, z / 60 + 6) + (s > -190 ? 11 * smooth(-190, -80, s) * smooth(1200, 5200, c) * (1 - 0.6 * k) * (1 - old) : 0);
  if (x > -9470 && x < -9130 && z > 4030 && z < 4370) { const on = stoneAt(x, z); if (on > 90) { G.roof = G.trees = 0; return on; } }      // (the temple's own stone: delta-things-plan.js, stoneAt)
  return Math.min(w + bank, 0.5 + c * 0.06) + hill + (G.trees = grown * tall);
}
// (the ground under the trees: what stands among them stands on it)
export const floorAt = (x, z) => { const h = solve(x, z); return G.shore > 0 ? h : h - G.trees; };
export const height = (x, z) => solve(x, z);
// ---- its four grounds: the roof of trees, rock, grass, mud and sand
// (and what the land's shader reads out of them, delta.js: rock where it is level is burnt ground; grass and mud in halves, away from the water, rice under water)
export function ground(x, z, h, slope, out) {
  solve(x, z); const { shore: s, bare, roof, cliff, sea, kind, bar } = G; if (s > 24 || sea < -200) { out[3] = 1; return out; }
  if (bare > 0.4 && kind && s < -30) { const k = smooth(0.4, 0.8, bare); out[0] = 1 - k; if (kind === 1) { out[1] = 0.8 * k; out[3] = 0.2 * k; } else { out[2] = 0.5 * k; out[3] = 0.5 * k; } return out; }
  const rock = cliff > 0.25 ? smooth(0.25, 0.65, cliff + 0.3 * noise(x / 60, z / 60)) : 0, mud = Math.max(smooth(-15 - 72 * bar, -5 - 60 * bar, s), smooth(60, 24, sea), bare * 0.5 * smooth(-0.2, 0.4, noise(x / 60, z / 60 + 4)));
  out[1] = rock; out[0] = smooth(0.04, 0.40, roof) * (1 - rock); out[3] = mud * (1 - rock) * (1 - out[0]); out[2] = Math.max(0, 1 - out[0] - out[1] - out[3]); return out;
}
// ---- water that is not the sea (areas: AREA.water)
export function water(x, z, o) {
  solve(x, z); const s = Math.min(G.shore, G.sea + 30), u = clamp((x + H1) / C, 0, N - 1.01), v = clamp((z + H1) / C, 0, N - 1.01); o.east = at2(runX, u, v); o.south = at2(runZ, u, v); o.white = 0; if (s < -40) return s;
  if (z < -8800 && z > -12400) for (let i = 0; i < FALLS.length; i++) { const f = FALLS[i], dx = x - f.x, dz = z - f.z; if (Math.abs(dx) < f.wide + 200 && dz > -260 && dz < 900) { o.white = Math.max(o.white, dz < 0 ? smooth(-240, -20, dz) * 0.7 : smooth(760, 40, dz)); const k = 1 + 2.5 * smooth(500, 0, Math.abs(dz)); o.east *= k; o.south *= k; } }
  return s;
}
// ---- mist (AREA.mist): over the upper river, in the pockets of the tableland, and thick where the great water comes down
export function mist(x, z, h) {
  let m = 0; solve(x, z); const s = G.shore, k = high(x, z); m = smooth(-520, 40, s) * mix(0.62, 0.52, smooth(-7000, 6000, z)) * (1 - k); { const up1 = h - levelAt(x, z, k); if (up1 < 90 && s < 0) m = Math.max(m, 0.36 * smooth(88, 40, up1) * (1 - k)); } if (k > 0) m = Math.max(m, k * 0.6 * smooth(70, 0, h - levelAt(x, z, k) - 30));
  if (z < -8800 && z > -12400) for (let i = 0; i < FALLS.length; i++) { const f = FALLS[i], u = x - f.x, v = z - f.z - 160, d = Math.sqrt(u * u + v * v); if (d < 950) m = Math.max(m, smooth(950, 60, d) * (0.4 + 0.45 * Math.min(1, f.wide / 200))); } const u = x + 9300, v = z - 4200, t = u * u + v * v;
  return m * smooth(300, 1500, inland(x, z)) * (t < 1e6 ? smooth(380, 1000, Math.sqrt(t)) : 1);          // (thin round Hundred Steps: who is on its steps is to be seen from a kilometre; RIVER)
}
export const roofAt = (x, z) => { solve(x, z); return G.roof; }, treesAt = (x, z) => { solve(x, z); return G.trees; }, bankAt = (x, z) => { solve(x, z); return G.sea < 4 ? -999 : G.bare > 0.3 ? -998 : G.shore; }, inAt = (x, z) => { solve(x, z); return G.sea; };
// (is the last place asked a beach, or somewhere the forest does not come down to the water?)
export const sandAt = () => G.sand > 0;
export const cliffAt = () => G.cliff;
export const nearFall = (x, z) => z < -9000 && z > -12400 && FALLS.some(f => Math.abs(x - f.x) < f.wide / 2 + 70 && Math.abs(z - f.z) < 110);
export const beachAt = () => G.bar > 0.35 || G.isle > 0 || G.bare > 0.2;
