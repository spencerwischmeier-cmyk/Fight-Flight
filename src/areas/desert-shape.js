// The shape of the Cinnabar (act 3): red canyons, dunes, a salt lake, pillars, a coast in the south-west. Plain numbers: no page, no three.js.
//
// The land is worn, not drawn: a rough first form (plains, a tableland with the canyon cut into it, hills) is rained on. Every drop runs downhill,
// joins others and cuts (the usual "stream power" sum, on grids of 160, 80 and 40 m), so the side canyons branch as real ones do and every stream
// bed leads to the sea, the salt or the river. That takes about a second and is made in steps (`making()`, see ../in-steps.js); whoever asks for a height before it is done waits
// for all of it. On top of that, asked for point by point: beds of hard and soft rock (steps in every wall), the canyon's own walls, the
// dunes, the pillars, the salt. Metres from the country's middle, x to the east, z to the south.
import { whole } from '../in-steps.js';
import { rounded } from './worn.js';

export const SIZE = 40960, HALF = SIZE / 2, SALT = 40;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

// ---- noise: gradients on a lattice of 128, the same every time. About -0.7 to 0.7, waves about as long as what x and z are divided by
const GX = new Float32Array(16384), GZ = new Float32Array(16384), RND = new Float32Array(4096);
{ let s = 20261228; const r = () => { s = (Math.imul(s, 1664525) + 1013904223) | 0; return (s >>> 8) / 16777216; };
  for (let i = 0; i < 16384; i++) { const a = r() * 6.283185; GX[i] = Math.cos(a); GZ[i] = Math.sin(a); }
  for (let i = 0; i < 4096; i++) RND[i] = r(); }
export function noise(x, z) {
  const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, i0 = i & 127, i1 = (i + 1) & 127, j0 = (j & 127) << 7, j1 = ((j + 1) & 127) << 7;
  const a = GX[j0 + i0] * u + GZ[j0 + i0] * v, b = GX[j0 + i1] * (u - 1) + GZ[j0 + i1] * v, c = GX[j1 + i0] * u + GZ[j1 + i0] * (v - 1), d = GX[j1 + i1] * (u - 1) + GZ[j1 + i1] * (v - 1);
  const p = u * u * u * (u * (u * 6 - 15) + 10), q = v * v * v * (v * (v * 6 - 15) + 10), e = a + (b - a) * p;
  return e + (c + (d - c) * p - e) * q;
}
const fbm = (x, z, n) => { let s = 0, a = 1; for (let i = 0; i < n; i++) { s += a * noise(x, z); a *= 0.5; x = x * 2.03 + 17.3; z = z * 2.03 - 9.1; } return s; };

// ---- where things are: missions, meshes and the map all take them from here
export const PLACES = [
  { name: 'Dustwater Roads', x: -17500, z: 16500, radius: 3500, kind: 'sea', peak: 0 },
  { name: 'Kettle Point', x: -13500, z: 13800, radius: 1500, kind: 'harbour', peak: 30 },
  { name: 'Ninewells', x: -3000, z: 12500, radius: 2200, kind: 'field', peak: 130 },
  { name: 'The Red Stair', x: -1500, z: -500, radius: 9000, kind: 'canyon', peak: 640 },
  { name: 'Fort Tamar', x: -11500, z: -9500, radius: 1500, kind: 'town', peak: 150 },
  { name: 'The Organ', x: 4000, z: -14500, radius: 3500, kind: 'rocks', peak: 640 },
  { name: 'The Long Dunes', x: 13500, z: -9500, radius: 6000, kind: 'dunes', peak: 340 },
  { name: 'The Saltglass', x: 11000, z: 7500, radius: 5000, kind: 'salt', peak: 60 },
  { name: 'Cairn Ridge', x: -2000, z: -9500, radius: 3000, kind: 'ridge', peak: 900 },
];

// ---- the canyon's line: [x, z, half its width at the floor], through the points of the plan; between them it swings, never tighter than a jet at 500 knots can turn
const CANYON = [[-9500, 6500, 260], [-8150, 4500, 200], [-6500, 3000, 165], [-4900, 2450, 128], [-3200, 1200, 118], [-2450, -350, 122], [-1200, -1800, 112], [500, -2150, 150], [2200, -3000, 175], [3050, -4550, 128], [4200, -5800, 112], [5700, -6500, 118], [6800, -7600, 150]];
function through(pts, step) {                              // a smooth line through a few points, a point every `step` metres
  const out = [], n = pts.length;
  for (let i = 0; i < n - 1; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(n - 1, i + 2)], k = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
    for (let j = 0; j < k; j++) { const t = j / k, f = m => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t * t * t); out.push([f(0), f(1), f(2)]); }
  }
  out.push([...pts[n - 1]]); return out;
}
export const LINE = through(CANYON, 60);                   // [x, z, half width, metres from the mouth, height of the floor]
{ let s = 0; LINE.forEach((p, i) => { if (i) s += Math.hypot(p[0] - LINE[i - 1][0], p[1] - LINE[i - 1][1]); p[3] = s; p[4] = 27 + 0.0052 * s + 22 * smooth(12500, 13400, s) * smooth(0, 1, 1); }); }
export const LONG = LINE[LINE.length - 1][3];
// The river leaves the mouth for the sea over the plain
const RIVER = through([[-9500, 6500, 120], [-10700, 7900, 110], [-12100, 8800, 120], [-13400, 10100, 150], [-14900, 10900, 220], [-16400, 12000, 380]], 80);
{ let s = 0; RIVER.forEach((p, i) => { if (i) s += Math.hypot(p[0] - RIVER[i - 1][0], p[1] - RIVER[i - 1][1]); p[3] = -s; }); const l = -RIVER[RIVER.length - 1][3]; RIVER.forEach(p => { p[4] = 27 * (1 + p[3] / l) - 1.5; }); }

// The arch over the canyon (desert-arch.js builds it): where it stands, the way of the canyon there, and the opening under it
export const ARCH = (() => { let k = 0, best = 1e9; LINE.forEach((p, i) => { const d = Math.hypot(p[0] + 1200, p[1] + 1800); if (d < best) { best = d; k = i; } });
  const a = LINE[k - 1], b = LINE[k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return { x: -1200, z: -1800, dx: (b[0] - a[0]) / l, dz: (b[1] - a[1]) / l, s: LINE[k][3], floor: LINE[k][4], half: LINE[k][2] }; })();

// The pillars of the Organ: [x, z, radius (its foot of fallen stone and all), height, radius of the column, squeeze, turn, seed]: 260 m of level floor between any two, and an open middle
export const PILLARS = (() => {
  const out = [], o = PLACES[5]; let s = 77; const r = () => { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  for (let k = 0; out.length < 40 && k < 60000; k++) {
    const a = r() * 6.2832, big = out.length < 8, q = big ? 900 + 2200 * r() : Math.sqrt(r()) * 3420, x = o.x + Math.cos(a) * q, z = o.z + Math.sin(a) * q * 0.94, rad = big ? 165 + 95 * r() : 68 + 46 * r() * r() + 12 * r(), tall = big ? 200 + 180 * r() : 110 + 250 * r(), foot = rad * 1.45 + 34;
    if (Math.hypot(x - o.x, z - o.z) < 260 + foot) continue;
    if (out.every(p => Math.hypot(p[0] - x, p[1] - z) > p[2] + foot + 262)) out.push([x, z, foot, tall, rad, 0.66 + 0.32 * r(), r() * 3.14, r() * 100]);
  }
  return out;
})();

// The oil field's nine derricks, the Charter's runway on the salt (from, to, hangars), the harbour's jetties (root on the shore, head in the water), the ways that lorries drive
export const WELLS = Array.from({ length: 9 }, (_, i) => [-3000 + 900 * Math.sin(i * 40 * Math.PI / 180), 12500 - 900 * Math.cos(i * 40 * Math.PI / 180)]);
export const FIELD = { x: 11000, z: 3700, from: [9000, 3700], to: [13000, 3700], wide: 60, hangars: Array.from({ length: 6 }, (_, i) => [9600 + i * 560, 3150]) };
export const WORKS = { x: 6480, z: 8200, turn: 0.175 };      // (the salt works on the lake's west shore: their pans are drawn by the ground's shader, desert.js, the rest is desert-left.js)
export const PATIENCE = [[14500, 10800], [7600, 5400]];
export const JETTIES = [{ from: [-13820, 14010], to: [-14400, 14420] }, { from: [-13350, 14560], to: [-13960, 15070] }];
export const ROADS = [
  // (what lorries, tracks and the train go on: every one is level from side to side, 1 in 9 at the steepest)
  { name: 'ridge', pts: [[-2200, -13900], [-5200, -13400], [-8000, -11600], [-10800, -10000]] },
  { name: 'dunes', pts: [[9000, -12400], [11500, -10600], [14000, -9700], [17600, -7000]] },
  { name: 'pipe', pts: [[-3700, 12700], [-6500, 12300], [-9600, 12500], [-12200, 12900], [-13200, 13300]] },
  { name: 'salt', pts: [[-2200, -13900], [0, -11700], [3800, -10700], [7600, -9700], [9800, -7200], [10100, -3500], [9700, -200], [10200, 2900]] },
];

// Levelled ground: [x, z, radius that is level, metres to the land about it, height (null: what is there)]
export const PADS = [[-2000, -9500, 70, 900, 896], [-11500, -9500, 900, 700, 118], [-3000, 12500, 1500, 900, null], [-13350, 13750, 520, 420, 7]];

// the railway from the oil field to the harbour, some way north of the pipeline: long straights, one bend of a kilometre
export const RAIL = [[-2400, 11300], [-5200, 11000], [-8600, 11100], [-11000, 11900], [-12500, 12800], [-13150, 13420]];

// ---- the first form, before the rain
const KP = PLACES[1];
const coastN = (x, z) => 950 * noise(x / 5200 + 3, z / 5200) + 330 * noise(x / 1700, z / 1700 + 5) + 110 * noise(x / 620 + 9, z / 620);
const coast0 = coastN(KP.x, KP.z);
export const inland = (x, z) => (x - z) * 0.70710678 + 19304 + (coastN(x, z) - coast0) * smooth(500, 3000, Math.hypot(x - KP.x, z - KP.z)) + 560 * smooth(1900, 500, Math.hypot(x - KP.x, z - KP.z));      // metres from the shore, under 0: sea
// (a way as lorries drive it: straight, its corners cut)
const straight = pts => { const out = []; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], k = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 40)); for (let j = i === 1 ? 0 : 1; j <= k; j++) out.push([a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k]); } return out; };
const LEVELS = [[-9500, 6500, 42], [-3000, 12500, 66], [11000, 7500, 40], [4600, 16500, 92], [17500, 17500, 128], [19500, 8000, 104], [19300, -1500, 150], [13500, -9500, 178], [4000, -14500, 222], [-2000, -9500, 262], [12000, -18500, 214], [-4500, -18500, 236],
  [-11500, -9500, 118], [-18000, -16000, 150], [-18500, -3000, 66], [-14000, 1500, 60], [-17500, 7500, 14], [2500, 9500, 72], [5500, 2500, 96]];
function plain(x, z) {                                     // how high the open ground lies
  let s = 0, w = 0;
  for (let i = 0; i < LEVELS.length; i++) { const p = LEVELS[i], d = (x - p[0]) * (x - p[0]) + (z - p[1]) * (z - p[1]) + 4e6, k = 1 / (d * d); s += k * p[2]; w += k; }
  return s / w;
}
// how far outside the tableland's first outline (metres; under 0: on it)
let byLine = 1e9;
function outOfTable(x, z) {
  let best = 1e9; byLine = 1e9;
  for (let i = 0; i < CANYON.length - 1; i++) {
    const a = CANYON[i], b = CANYON[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1), k = (i + t) / (CANYON.length - 1);
    const d0 = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t), d = d0 - (1700 + 3600 * Math.sin(Math.PI * Math.pow(k, 0.72)) * (1 - 0.2 * k));
    if (d < best) best = d; if (k > 0.035 && d0 < byLine) byLine = d0;
  }
  return best;
}
// lone tables and buttes in front of the scarp, and hills that close the view: [x, z, radius, height over the plain, 1: hills, not a table]
const LONE = [[1700, 8300, 420, 210], [3000, 7300, 260, 240], [-5900, 8700, 300, 190], [-600, 7700, 520, 180], [4700, 5900, 330, 230], [-13800, -1900, 700, 190], [-15600, -3300, 330, 170], [-12700, -3600, 260, 210], [-16500, 1300, 420, 120],
  [15600, 15800, 3400, 420, 1], [19000, 13200, 2300, 300, 1], [-9500, -17600, 3300, 520, 1], [-17500, -18800, 2600, 380, 1], [18200, 1200, 1900, 260, 1], [-19000, -9000, 1800, 240, 1], [6500, 18300, 900, 170], [8700, 17200, 420, 190], [1200, 18600, 520, 140]];
const tableTop = (x, z) => 238 + 0.0128 * ((x + 9500) * 0.756 - (z - 6500) * 0.654);
let rockThere = 0, hillThere = 0, firm = 0;                          // (how much of the last answer of first() is bedded rock, and how much is hill)
function first(x, z) {
  const q = inland(x, z), p0 = plain(x, z);
  let h = q < 0 ? Math.max(-55, q * 0.03 - 1.5 * smooth(0, 60, -q)) : Math.min(p0, 2.2 * smooth(0, 90, q) + 0.0085 * q) ;
  if (q > 0) h += 5 * noise(x / 1500, z / 1500 + 40) * smooth(300, 3000, q);
  rockThere = hillThere = firm = 0;
  if (q < 500) return h;
  // the tableland, its edge bitten into at every size, with a second storey standing back from the rim
  const w = 1100 * noise(x / 3100 + 7, z / 3100) + 520 * noise(x / 1150, z / 1150 + 13), out = Math.min(outOfTable(x, z) + w, byLine - 1500 + 0.3 * w);
  if (out < 700) {
    const t = smooth(420, -260, out), top = tableTop(x, z) + 34 * smooth(1500, 500, byLine) + 26 * noise(x / 1900, z / 1900), up = smooth(-1250, -1900, out + 700 * noise(x / 1400 + 31, z / 1400)) * 105;
    h = mix(h, top + up, t); rockThere = t; firm = smooth(1500, 700, byLine);
  }
  for (let i = 0; i < LONE.length; i++) {
    const l = LONE[i], dx = x - l[0], dz = z - l[1], far = l[2] * 1.7; if (dx > far || dx < -far || dz > far || dz < -far) continue;
    const r = Math.sqrt(dx * dx + dz * dz) / l[2];
    if (l[4]) { const k = smooth(1.45, 0, r + 0.45 * noise(x / 1500 + i, z / 1500)); h += l[3] * k * (0.8 + 1.2 * Math.abs(noise(x / 900, z / 900 + i)) + 0.5 * noise(x / 380, z / 380 + i)); hillThere = Math.max(hillThere, smooth(0, 0.25, k)); }
    else { const t = smooth(1.12, 0.80, r + 0.5 * noise(x / 500 + i, z / 500)); h += l[3] * 1.12 * t; if (t > rockThere) rockThere = t; firm = Math.max(firm, 1.84 * smooth(0, 0.3, t)); }      // (small as they are they would be gone with the first rain: what still stands is the hardest there is)
  }
  // Cairn Ridge: hills, longer than wide
  { const dx = x + 2000, dz = z + 9500, r = Math.sqrt(dx * dx * 0.72 + dz * dz * 1.5) / 3300; if (r < 1.5) { const k = smooth(1.35, 0, r + 0.3 * noise(x / 1700, z / 1700 + 3)); h += 760 * k * (0.86 + (0.7 * Math.abs(noise(x / 1000 + 5, z / 1000)) + 0.35 * noise(x / 400, z / 400)) * smooth(0, 0.35, r)); hillThere = Math.max(hillThere, smooth(0, 0.2, k)); } }
  return h;
}

// ---- the rain. One level: n x n squares of dx metres
const M = 0.5, WAYS = [[1, 0, 1], [0, 1, 1], [-1, 0, 1], [0, -1, 1], [1, 1, 1.41421], [-1, 1, 1.41421], [-1, -1, 1.41421], [1, -1, 1.41421]];
const BUCKETS = 4600;
function level(n) {
  const c = n * n;
  return { n, dx: SIZE / n, h: new Float32Array(c), fix: new Uint8Array(c), soft: new Float32Array(c), hill: new Float32Array(c), firm: new Float32Array(c), to: new Int32Array(c), order: new Int32Array(c), area: new Float32Array(c), state: new Uint8Array(c), next: new Int32Array(c), head: new Int32Array(BUCKETS), at: 0, bucket: 0, turn: 0 };
}
const bucketOf = h => clamp(((h + 60) * 4) | 0, 0, BUCKETS - 1);
function* floodStart(L) {                                  // water finds its way out from the sea, the salt, the river and the rim inward: the lowest square first
  L.head.fill(-1); L.state.fill(0); yield; L.area.fill(L.dx * L.dx); L.at = 0; L.bucket = 0; L.turn += 977; yield;
  for (let i = L.n * L.n - 1; i >= 0; i -= 65536) { mouths(L, i, Math.max(0, i - 65535)); if (L.n > 600) yield; }
}
function mouths(L, from, till) { const { fix, h, next, head, state, to } = L; for (let i = from; i >= till; i--) if (fix[i]) { const b = bucketOf(h[i]); next[i] = head[b]; head[b] = i; state[i] = 1; to[i] = i; } }
function floodSome(L, most) {                              // true when every square knows where its water goes
  const { n, h, to, order, state, next, head, turn } = L; let b = L.bucket, k = L.at; const end = k + most;
  while (k < end) {
    while (b < BUCKETS && head[b] < 0) b++;
    if (b >= BUCKETS) { L.bucket = b; L.at = k; return true; }
    const c = head[b]; head[b] = next[c]; state[c] = 2; order[k++] = c;
    const x = c % n, z = (c / n) | 0, hc = h[c]; let best = 0;
    for (let w = 0; w < 8; w++) {
      const W = WAYS[w], i = x + W[0], j = z + W[1]; if (i < 0 || j < 0 || i >= n || j >= n) continue;
      const o = j * n + i, st = state[o];
      if (st === 0) { let q = bucketOf(h[o]); if (q < b) q = b; next[o] = head[q]; head[q] = o; state[o] = 1; to[o] = c; }
      else if (st === 2 && !L.fix[c]) { const s = (hc - h[o]) / W[2] * (0.55 + 0.9 * RND[(c * 7 + w * 131 + turn) & 4095]); if (s > best) { best = s; to[c] = o; } }
    }
  }
  L.bucket = b; L.at = k; return false;
}
function gather(L, from, till) { const { order, to, area, fix } = L; for (let k = from; k > till; k--) { const c = order[k]; if (!fix[c]) area[to[c]] += area[c]; } }
// Hard beds wear slowly and soft ones fast, so tables keep their caps and stand on steep feet
export const TILT = [0.0046, -0.0031];
const HARD = new Float32Array(1200);
function wear(L, from, till, force) {
  const { n, dx, h, order, to, area, fix, soft, hill, firm } = L;
  for (let k = from; k < till; k++) {
    const c = order[k]; if (fix[c]) continue;
    const r = to[c], d = h[c] - h[r]; if (d <= 0) continue;
    const di = c - r, far = di === 1 || di === -1 || di === n || di === -n ? dx : dx * 1.41421;
    const bed = HARD[clamp((h[c] + ((c % n) * dx - HALF) * TILT[0] + (((c / n) | 0) * dx - HALF) * TILT[1] + 100) | 0, 0, 1199)], s = hill[c];
    const f = force * firm[c] * (soft[c] * bed * (1 - s) + s * 1.1) * Math.sqrt(area[c]) / far;
    const v = h[r] + d / (1 + f); h[c] = v < 1.2 ? Math.min(h[c], 1.2) : v;
  }
}

// Loose ground creeps: every square goes some of the way to the middle of its neighbours, hills more than tables
function settle(L, from, till, much, hills) {
  const { n, h, fix, hill } = L;
  for (let j = from; j < till; j++) for (let c = j * n + 1, e = c + n - 2; c < e; c++) if (!fix[c]) { const k = much + hills * hill[c]; h[c] += ((h[c - 1] + h[c + 1] + h[c - n] + h[c + n]) * 0.1875 + (h[c - n - 1] + h[c - n + 1] + h[c + n - 1] + h[c + n + 1]) * 0.0625 - h[c]) * k; }
}

// ---- the beds: from the height the rain left to the height that stands there: cliffs in the hard ones, benches in the soft
// (thickness of the soft bed, of the hard one over it)
const BEDS = [[34, 14], [30, 30], [26, 46], [40, 20], [22, 60], [36, 16], [30, 34], [24, 52], [44, 18], [28, 40], [30, 26], [26, 44], [40, 20], [30, 50], [30, 20], [60, 30], [60, 30], [60, 30]];
const STEP = new Float32Array(1202);
{ let y = -100; for (const [s, c] of BEDS) {
    const all = s + c, foot = y;                            // a bench takes three quarters of the way on the ground and a quarter of the climb
    for (let t = 0; t < all && foot + t < 1100; t++) { const k = t / all, e = k < 0.7 ? 0.3 * smooth(0, 1, k / 0.7) * 0.6 + 0.4 * 0.3 * k / 0.7 : 0.3 + 0.7 * smooth(0.7, 1, k), i = Math.round(foot + t + 100); if (i < 1202) { STEP[i] = foot + e * all; HARD[Math.min(1199, i)] = k > 0.62 ? 0.32 : 1.25; } }
    y += all;
  }
  for (let i = 1; i < 1202; i++) if (STEP[i] === 0 && i !== 100) STEP[i] = i - 100; }
function stepped(h, off) { const t = clamp(h + off + 100, 0, 1200), i = t | 0; return STEP[i] + (STEP[i + 1] - STEP[i]) * (t - i) - off; }

// ---- what is kept: the worn heights at 40 m, where rock is bare, how much water has passed, and the canyon's own measure (metres to the side of its line, metres along it)
const N = 1024, CELL = SIZE / N, N2 = 512, C2 = SIZE / N2;
let foot = null, land = null, rock = null, hills = null, flow = null, side = null, along = null, ways = null, pans = null, rained = null;      // (rained: the water's way as the rain left it; flow: with the pans taken out)
const FAR = 9999;
function* lineInto(pts, reach, sideA, alongA, way = 1) {             // lays a line's measures into the 80 m grid
  for (let i = 1; i < pts.length; i++) {
    if (i % 64 === 63) yield; const a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l;
    const x0 = clamp(Math.floor((Math.min(a[0], b[0]) - reach + HALF) / C2), 0, N2 - 1), x1 = clamp(Math.ceil((Math.max(a[0], b[0]) + reach + HALF) / C2), 0, N2 - 1), z0 = clamp(Math.floor((Math.min(a[1], b[1]) - reach + HALF) / C2), 0, N2 - 1), z1 = clamp(Math.ceil((Math.max(a[1], b[1]) + reach + HALF) / C2), 0, N2 - 1);
    for (let j = z0; j <= z1; j++) for (let k = x0; k <= x1; k++) {
      const px = k * C2 - HALF - a[0], pz = j * C2 - HALF - a[1], t = px * ux + pz * uz, tc = clamp(t, 0, l), ex = px - ux * tc, ez = pz - uz * tc, d = Math.sqrt(ex * ex + ez * ez), c = j * N2 + k;
      if (d < Math.abs(sideA[c])) { sideA[c] = (px * uz - pz * ux > 0 ? d : -d) * way; alongA[c] = mix(a[3], b[3], tc / l); }
    }
  }
}
// tables along the line, every 60 m: half width and floor
const WIDE = new Float32Array(Math.ceil(LONG / 60) + 3), FLOOR = new Float32Array(WIDE.length);
{ let k = 1; for (let i = 0; i < WIDE.length; i++) { const s = Math.min(i * 60, LONG); while (k < LINE.length - 1 && LINE[k][3] < s) k++; const a = LINE[k - 1], b = LINE[k], t = clamp((s - a[3]) / (b[3] - a[3]), 0, 1); WIDE[i] = mix(a[2], b[2], t); FLOOR[i] = mix(a[4], b[4], t); } }
const RIVERLONG = -RIVER[RIVER.length - 1][3];
const table = (T, s) => { const t = clamp(s / 60, 0, T.length - 2), i = t | 0; return T[i] + (T[i + 1] - T[i]) * (t - i); };
const floorAt = s => s >= 0 ? table(FLOOR, s) : 27 * (1 + s / RIVERLONG) - 1.5 * smooth(0, -600, s);

const toLine = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
// where the river runs between the walls: metres to the side of the canyon's line, `s` metres along it
export const meander = s => table(WIDE, s) * (0.52 * Math.sin(s / 410) * Math.sin(s / 1370 + 0.6) + 0.22 * Math.sin(s / 173 + 2));
export const floorOf = s => table(FLOOR, s);
export const saltOut = (x, z) => {                         // metres outside the salt's edge; the runway and the way of Old Patience lie well inside it
  const dx = x - 11000, dz = z - 7500, r = Math.sqrt(dx * dx * 0.94 + dz * dz * 1.06); if (r > 7000) return r - 4800;
  const n = 620 * noise(x / 2600 + 60, z / 2600) + 210 * noise(x / 800, z / 800 + 60), a = r - 4800 + n; if (a < -900) return a;
  return Math.min(a, Math.hypot(Math.max(0, Math.abs(dx) - 2350), Math.max(0, 3150 - z, z - 6000)) - 260 + 0.25 * n, toLine(x, z, PATIENCE[0], PATIENCE[1]) - 700 + 0.4 * n);
};
export const duneIn = (x, z) => { const dx = x - 13500, dz = z + 9500, r = Math.sqrt(dx * dx + dz * dz); return r > 8000 ? 0 : smooth(6500, 5000, r + 900 * noise(x / 2300 + 80, z / 2300)); };                       // 1: in the sea of sand

// Water that runs on a grid runs along its lines. So the grid the rain falls on is a bent one: square (i, j) lies some 200 m aside of where a straight grid has it, and the streams come out crooked as streams are.
// `bend` is the other way about: where on the grid a place of the world is, less where a straight one has it (every 160 m)
const N3 = 257, C3 = SIZE / (N3 - 1);
let bendX = null, bendZ = null;
const wx = (x, z) => (330 * noise(x / 2500 + 21, z / 2500) + 125 * noise(x / 880, z / 880 + 21)) * smooth(HALF, HALF - 1500, Math.max(Math.abs(x), Math.abs(z))), wz = (x, z) => (330 * noise(x / 2500 + 71, z / 2500) + 125 * noise(x / 880, z / 880 + 71)) * smooth(HALF, HALF - 1500, Math.max(Math.abs(x), Math.abs(z)));
function* bend() {
  bendX = new Float32Array(N3 * N3); bendZ = new Float32Array(N3 * N3);
  for (let j = 0; j < N3; j++) for (let i = 0; i < N3; i++) { const x = i * C3 - HALF, z = j * C3 - HALF; let a = 0, b = 0; for (let k = 0; k < 5; k++) { const p = -wx(x + a, z + b); b = -wz(x + a, z + b); a = p; } bendX[j * N3 + i] = a; bendZ[j * N3 + i] = b; if (i === 0 && j % 32 === 31) yield; }
}

const bent = (A, x, z) => { const u = clamp((x + HALF) / C3, 0, N3 - 1.001), v = clamp((z + HALF) / C3, 0, N3 - 1.001); return byte2(A, N3, u, v); };

// one row of a grid before the rain: the first form, or what the coarser grid has
function row(G, up, j, warpX, warpZ) {
  const n = G.n;
  for (let i = 0; i < n; i++) {
    const gx = i * G.dx - HALF, gz = j * G.dx - HALF, c = j * n + i, x = gx + bent(warpX, gx, gz), z = gz + bent(warpZ, gx, gz); let h;
    if (!up) { h = first(x, z) + 9 * noise(x / 420, z / 420) + 5 * noise(x / 230 + 4, z / 230); G.soft[c] = 0.3 + rockThere * 0.7; G.firm[c] = 1 - 0.5 * firm; G.hill[c] = hillThere * (1 - rockThere); }
    else {                                             // what the coarser grid has, and a little unevenness for the smaller streams to find
      const m = up.n, u = i / 2, v = j / 2, i0 = u | 0, j0 = v | 0, i1 = Math.min(m - 1, i0 + 1), j1 = Math.min(m - 1, j0 + 1), a = u - i0, b = v - j0, q = (1 - a) * (1 - b), r = a * (1 - b), s = (1 - a) * b, t = a * b;
      h = up.h[j0 * m + i0] * q + up.h[j0 * m + i1] * r + up.h[j1 * m + i0] * s + up.h[j1 * m + i1] * t;
      G.firm[c] = up.firm[Math.round(v - 0.01) * m + Math.round(u - 0.01)]; G.soft[c] = up.soft[j0 * m + i0] * q + up.soft[j0 * m + i1] * r + up.soft[j1 * m + i0] * s + up.soft[j1 * m + i1] * t;
      const H = G.hill[c] = up.hill[j0 * m + i0] * q + up.hill[j0 * m + i1] * r + up.hill[j1 * m + i0] * s + up.hill[j1 * m + i1] * t, R = G.soft[c] + H;
      h += (n === 512 ? 5 : 2.6) * (RND[(i * 71 + j * 1031) & 4095] - 0.5) * R + (n === 512 ? 6 * noise(x / 190, z / 190) : 3 * noise(x / 95, z / 95)) * R;
    }
    const o2 = clamp(Math.round((z + HALF) / C2), 0, N2 - 1) * N2 + clamp(Math.round((x + HALF) / C2), 0, N2 - 1), cs = side[o2], al = along[o2];
    let fix = 0;
    if (i === 0 || j === 0 || i === n - 1 || j === n - 1) fix = 1;
    else if (h < 0) fix = 1;
    else if (Math.abs(cs) < (al >= 0 ? table(WIDE, al) * 0.9 : 60 + G.dx * 0.5)) { fix = 1; h = Math.min(h, floorAt(al)); }
    else if (x > 4500 && z > 1200 && z < 14000 && x < 17500 && saltOut(x, z) < 0) { fix = 1; h = SALT; }
    else if (x > 6000 && z < -2500 && duneIn(x, z) > 0.55) { fix = 1; }
    G.h[c] = h; G.fix[c] = fix;
  }
}

const keep = (L, from, till) => { for (let c = from; c < till; c++) { rock[c] = Math.round(255 * clamp((L.soft[c] - 0.3) / 0.7, 0, 1)); hills[c] = Math.round(255 * L.hill[c]); flow[c] = clamp(Math.log2(L.area[c] / 1600) * 14, 0, 255); } };
function broaden(was, from, till) { for (let j = from; j < till; j++) for (let c = j * N + 1, e = c + N - 2; c < e; c++) { const m = (was[c - 1] + was[c + 1] + was[c - N] + was[c + N]) * 0.17 + (was[c - N - 1] + was[c - N + 1] + was[c + N - 1] + was[c + N + 1]) * 0.08; flow[c] = m > was[c] ? m : was[c] * 0.6 + m * 0.4; } }

function* making() {
  yield* bend(); yield;
  const warpX = new Float32Array(N3 * N3), warpZ = new Float32Array(N3 * N3); for (let j = 0; j < N3; j++) for (let i = 0; i < N3; i++) { const x = i * C3 - HALF, z = j * C3 - HALF; warpX[j * N3 + i] = wx(x, z); warpZ[j * N3 + i] = wz(x, z); }
  yield;
  side = new Float32Array(N2 * N2).fill(FAR); along = new Float32Array(N2 * N2);
  yield* lineInto(LINE, 1500, side, along); yield; yield* lineInto(RIVER, 900, side, along, -1);      // (it runs the other way: its left is the canyon's right)
  yield;
  let L = null;
  for (const [n, times, twice, force] of [[256, 14, 2, 0.05], [512, 4, 2, 0.045], [1024, 1, 2, 0.04]]) {
    const G = level(n), up = L; yield;
    for (let j = 0; j < n; j++) {
      row(G, up, j, warpX, warpZ);
      if (j % (n === 256 ? 4 : 8) === 3) yield;
    }
    if (up) for (let j = 1; j < n - 1; j += 128) { settle(G, j, Math.min(n - 1, j + 128), 0.6, 0.15); yield; }        // (the corners of the coarser squares go)
    for (let t = 0; t < times; t++) {
      yield* floodStart(G); yield;
      while (!floodSome(G, 24000)) yield;
      const all = G.at; yield;
      for (let k = all - 1; k > 0; k -= 200000) { gather(G, k, Math.max(0, k - 200000)); yield; }
      for (let q = 0; q < twice; q++) for (let k = 0; k < all; k += 120000) { wear(G, k, Math.min(all, k + 120000), force); yield; }
      for (let j = 1; j < n - 1; j += 128) { settle(G, j, Math.min(n - 1, j + 128), 0.02, 0.1); yield; }
    }
    L = G;
  }
  // kept small: the heights, how bare the rock is, the water's way (its area, as a logarithm, in a byte)
  rock = new Uint8Array(N * N); rained = flow = new Uint8Array(N * N); hills = new Uint8Array(N * N);
  for (let c = 0; c < N * N; c += 131072) { keep(L, c, c + 131072); yield; }
  // (a stream one square wide is a string of beads between the squares: it is made twice as wide and soft)
  for (let r = 0; r < 2; r++) { const was = flow.slice(); yield; for (let j = 1; j < N - 1; j += 256) { broaden(was, j, Math.min(N - 1, j + 256)); yield; } }
  // (how near the foot of bare rock a place lies: 160 m squares, spread by a few passes of its neighbours')
  { let a = new Float32Array(N3 * N3), b = new Float32Array(N3 * N3); for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) { let s = 0; for (let k = 0; k < 16; k++) s += rock[(j * 4 + (k >> 2)) * N + i * 4 + (k & 3)]; a[j * N3 + i] = s / 4080; } yield;
    for (let r = 0; r < 26; r++) { for (let j = 1; j < 256; j++) for (let c = j * N3 + 1, e = c + 255; c < e; c++) b[c] = (a[c] * 2 + a[c - 1] + a[c + 1] + a[c - N3] + a[c + N3]) / 6; const t = a; a = b; b = t; if (r & 1) yield; } foot = a; }
  land = L.h; L = null; yield; rounded(lists()); yield;
  yield* layRoads();
}
// what the rain has left, as it is kept in a file (worn.js: after any change to what `making` does: node tools/wornland.mjs desert). The canyon's own measure is quickly laid again
const lists = empty => { const f = (was, n, lo, step) => ({ a: empty ? new Float32Array(n * n) : was, lo, step }), b = (was, step) => ({ a: empty ? new Uint8Array(N * N) : was, step }); return [f(land, N, -200, 1 / 16), f(bendX, N3, -1000, 1 / 8), f(bendZ, N3, -1000, 1 / 8), f(foot, N3, 0, 1 / 8192), b(rock, 3), b(hills, 3), b(rained, 5)]; };
function* take(l) {
  side = new Float32Array(N2 * N2).fill(FAR); along = new Float32Array(N2 * N2); yield; yield* lineInto(LINE, 1500, side, along); yield; yield* lineInto(RIVER, 900, side, along, -1); yield;
  [land, bendX, bendZ, foot, rock, hills, rained] = l.map(q => q.a); yield* layRoads();
}

// Where the plain is so level that water found no way, its way was reckoned to and fro, square by square, and lay there like a key pattern. In a desert such a place is a pan: what runs in stands there, dries, and leaves clay, cracked and pale.
// How much of a pan a place is, every 80 m; and the streams end at its edge
function* layPans() {
  const a = new Uint16Array(N2 * N2), b = new Uint16Array(N2 * N2), R = 2; pans = new Uint8Array(N2 * N2); flow = rained.slice(); yield;
  for (let j = 0; j < N2; j++) { for (let i = 0, o = j * N2, c = 2 * j * N; i < N2; i++, o++, c += 2) a[o] = flow[c] + flow[c + 1] + flow[c + N] + flow[c + N + 1]; if (j % 128 === 127) yield; }
  for (let j = R; j < N2 - R; j++) { for (let i = R, o = j * N2 + R; i < N2 - R; i++, o++) b[o] = (a[o - 2] + a[o - 1] + a[o] + a[o + 1] + a[o + 2]) / 5; if (j % 128 === 127) yield; }
  for (let j = R; j < N2 - R; j++) { for (let i = R, o = j * N2 + R; i < N2 - R; i++, o++) { const m = (b[o - 2 * N2] + b[o - N2] + b[o] + b[o + N2] + b[o + 2 * N2]) / 5100; pans[o] = 255 * smooth(PANS[0], PANS[1], m) * (1 - rock[2 * j * N + 2 * i] / 255) * (1 - hills[2 * j * N + 2 * i] / 255); } if (j % 64 === 63) yield; }
  for (let j = 1; j < N2 - 1; j++) { for (let i = 1, o = j * N2 + 1; i < N2 - 1; i++, o++) if (pans[o]) { const k = 1 - pans[o] / 255, c = 2 * j * N + 2 * i; for (const q of [c, c + 1, c + N, c + N + 1]) if (flow[q] > 50) flow[q] = 50 + (flow[q] - 50) * k; } if (j % 64 === 63) yield; }
}
const PANS = [0.232, 0.275];

// The lorries' ways: each has a level of its own, the ground's with the humps taken out (never steeper than 1 in 9), and the ground comes to meet it. A table of which stretches matter to which square of 320 m
const WAY = 320;
function* layRoads() {
  yield* layPans(); ranX = NaN; const all = new Map(); ways = null;
  for (const road of ROADS) {
    const p = straight(road.pts), h = [], m = p.length; for (const q of p) { if (h.push(height(q[0], q[1], true)) % 400 === 0) yield; } yield;
    for (let r = 0; r < 60; r++) for (let i = 1; i < m - 1; i++) h[i] = (h[i - 1] + h[i] * 2 + h[i + 1]) / 4;
    for (let i = 1; i < m; i++) h[i] = clamp(h[i], h[i - 1] - 4.4, h[i - 1] + 4.4); for (let i = m - 2; i >= 0; i--) h[i] = clamp(h[i], h[i + 1] - 4.4, h[i + 1] + 4.4);
    for (let i = 1; i < m; i++) { const a = p[i - 1], b = p[i], seg = [a[0], a[1], b[0] - a[0], b[1] - a[1], 1 / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2), h[i - 1], h[i] - h[i - 1]];
      for (let v = Math.floor((Math.min(a[1], b[1]) - 160) / WAY); v <= (Math.max(a[1], b[1]) + 160) / WAY; v++) for (let u = Math.floor((Math.min(a[0], b[0]) - 160) / WAY); u <= (Math.max(a[0], b[0]) + 160) / WAY; u++) { const k = v * 1000 + u; if (!all.has(k)) all.set(k, []); all.get(k).push(seg); } }
  }
  ways = all;
}
// metres to the nearest of those ways within 160 m (999: none), and how high it lies there
const near1 = { d: 999, h: 0 };
export function wayAt(x, z) {
  near1.d = 999; const list = ways?.get(Math.floor(z / WAY) * 1000 + Math.floor(x / WAY));
  if (list) for (let i = 0; i < list.length; i++) { const s = list[i], ax = x - s[0], az = z - s[1], t = clamp((ax * s[2] + az * s[3]) * s[4], 0, 1), d = Math.hypot(ax - s[2] * t, az - s[3] * t); if (d < near1.d) { near1.d = d; near1.h = s[5] + s[6] * t; } }
  return near1;
}
const DUNEWAYS = [ROADS[1].pts, ROADS[3].pts.slice(3, 6)];
const lane = (x, z) => { let d = 1e9; for (const w of DUNEWAYS) for (let i = 1; i < w.length; i++) d = Math.min(d, toLine(x, z, w[i - 1], w[i])); return smooth(80, 640, d + 150 * noise(x / 700, z / 700 + 33)); };       // (a lane through the dunes, as wind leaves them: 0 on it, 1 where they stand in full)

let work = null;
export const Shape = {                                     // (LAND carries it in small steps before it asks for the first height; anybody may ask at once and wait)
  get ready() { return !!ways; },
  making: () => ways ? [][Symbol.iterator]() : (work ??= making()),
  build() { if (!ways) { whole(work ??= making()); work = null; } },
  lists, take,
  gone() { ranX = NaN; foot = land = rock = hills = bendX = bendZ = flow = side = along = ways = pans = rained = work = null; },        // everything given back; it is made again when asked for
};

const byte2 = (A, n, u, v) => { const i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * n + i; return (A[o] * (1 - a) + A[o + 1] * a) * (1 - b) + (A[o + n] * (1 - a) + A[o + n + 1] * a) * b; };
function cubic(A, n, u, v) {                               // smooth between the squares
  const i = u | 0, j = v | 0, a = u - i, b = v - j, a2 = a * a, a3 = a2 * a, b2 = b * b, b3 = b2 * b;
  const w0 = -0.5 * a3 + a2 - 0.5 * a, w1 = 1.5 * a3 - 2.5 * a2 + 1, w2 = -1.5 * a3 + 2 * a2 + 0.5 * a, w3 = 0.5 * a3 - 0.5 * a2, o = (j - 1) * n + i - 1;
  const p = o + n, q = p + n, r = q + n;
  return (A[o] * w0 + A[o + 1] * w1 + A[o + 2] * w2 + A[o + 3] * w3) * (-0.5 * b3 + b2 - 0.5 * b) + (A[p] * w0 + A[p + 1] * w1 + A[p + 2] * w2 + A[p + 3] * w3) * (1.5 * b3 - 2.5 * b2 + 1)
    + (A[q] * w0 + A[q + 1] * w1 + A[q + 2] * w2 + A[q + 3] * w3) * (-1.5 * b3 + 2 * b2 + 0.5 * b) + (A[r] * w0 + A[r + 1] * w1 + A[r + 2] * w2 + A[r + 3] * w3) * (0.5 * b3 - 0.5 * b2);
}

// The dunes: long backs toward the wind (it blows from the west-north-west), short steep fronts, crests that wander, run out and take over from each other
const WX = 0.927, WZ = 0.375;
const saw = t => { t -= Math.floor(t); if (t < 0.76) { t /= 0.76; return t * (0.55 + 0.45 * t) * (1.18 - 0.18 * t * t); } t = (t - 0.76) / 0.24; return 1 - t * t * (3 - 2 * t); };
export function dune(x, z) {
  const a = x * WX + z * WZ, c = z * WX - x * WZ;
  const n1 = noise(a / 2300 + 3, c / 1500), n2 = noise(a / 900, c / 620 + 9), wander = 760 * n1 + 330 * n2 + 70 * noise(a / 380, c / 260);
  // two trains of dunes, each strong where the other is weak: where they meet, crests fork and overtake
  const k = clamp(0.5 + 1.5 * noise(a / 1900 + 50, c / 1250), 0, 1), p = saw((a + wander) / 1060) * k, q = saw((a + 0.55 * wander - 480 * n2 + 420) / 860) * (1 - k);
  const t2 = (a + 0.7 * wander + 210 * noise(a / 600 + 20, c / 420)) / 290, k2 = clamp(0.5 + 1.2 * noise(a / 800, c / 600 + 70), 0, 1);
  return (p + q) * (104 + 60 * n1) + saw(t2) * 17 * k2 + 2;
}

const SQ = 640, near = new Map();
for (const p of PILLARS) { const r = p[2] + 60; for (let j = Math.floor((p[1] - r) / SQ); j <= (p[1] + r) / SQ; j++) for (let i = Math.floor((p[0] - r) / SQ); i <= (p[0] + r) / SQ; i++) { const k = j * 1000 + i; if (!near.has(k)) near.set(k, []); near.get(k).push(p); } }
function pillars(x, z, h) {
  const list = near.get(Math.floor(z / SQ) * 1000 + Math.floor(x / SQ)); if (!list) return h;
  let up = 0;
  for (let i = 0; i < list.length; i++) {
    const p = list[i], dx = x - p[0], dz = z - p[1]; if (dx * dx + dz * dz > (p[2] + 40) * (p[2] + 40)) continue;
    const c = Math.cos(p[6]), s = Math.sin(p[6]), u = dx * c + dz * s, v = (dz * c - dx * s) / p[5], r = Math.sqrt(u * u + v * v), rad = p[4];
    // its wall: in and out by buttresses and alcoves, and fluted all the way round, as sandstone parts along its joints
    const e = r - rad * (1 + 0.38 * noise(x / 120 + p[7], z / 120)) - 7 * noise(x / 52, z / 52 + p[7]) + 9 * Math.abs(noise(x / 47 + p[7], z / 47 + 5)) - 2;       // metres outside it
    const wide = rad * 0.45 + 34, foot = clamp((wide - e) / wide, 0, 1), skirt = foot * (0.45 + 0.55 * foot) * Math.min(wide * 0.95, p[3] * 0.42);         // what has fallen from it leans against it
    // (every third has a shoulder: a lower storey on one side, where the rest has come down; and no top is a table: broken steps, and a cap that stands back)
    const k = clamp(-e / 23 + 0.35, 0, 1), own = p[7] * 7.13 % 1, side = own < 0.38 ? smooth(-0.15, 0.30, (u * Math.cos(own * 40) + v * Math.sin(own * 40)) / rad + 0.35 * noise(x / 60, z / 60 + own)) : 0, step = noise(x / 74 + p[7], z / 74), top = p[3] * (0.95 + 0.05 * noise(x / 110 + 3, z / 110) + 0.05 * smooth(0.02, 0.10, step) - 0.36 * side) - 12 * smooth(-10, -40, -e - 30), body = k <= 0 ? 0 : skirt + (top - skirt) * Math.min(1, 1.12 * k);
    up = Math.max(up, skirt, body);
  }
  return h + up;
}

// The stream beds of the open plain. The water's way is known every 40 m; between those it goes crooked, as water does. `ran`: how much has gone by, 0 to about 0.6
let ranX = NaN, ranZ = NaN, ranIs = 0;      // (the same place is asked for four times running)
const ranAt = (x, z, u, v) => { ranX = x; ranZ = z; return ranIs = byte2(flow, N, clamp(u + 1.25 * noise(x / 215 + 17, z / 215), 0, N - 2), clamp(v + 1.25 * noise(x / 215 + 51, z / 215), 0, N - 2)) / 255; };      // (u, v: where on the bent grid it lies)
const ran = (x, z) => x === ranX && z === ranZ ? ranIs : ranAt(x, z, (x + bent(bendX, x, z) + HALF) / CELL, (z + bent(bendZ, x, z) + HALF) / CELL);
// ...and what it has made of the plain: the ground between two beds is a low back, some metres higher than the beds are; the greater ones have banks a man could not climb and a level floor of sand. Under a sun that stands on the horizon each throws a shadow
const bankOf = f => smooth(0.255, 0.335, f);      // (1: on the floor of a wadi. The ground's shader reckons the same: desert.js, floor4)
function worn(x, z, u, v) {
  const f = ranAt(x, z, u, v), bank = bankOf(f);
  return 7.5 * (1 - smooth(0, 0.27, f)) + 2.9 * noise(x / 240 + 9, z / 240) * (1 - 0.6 * bank) - bank * (1.8 + 11 * clamp(f - 0.28, 0, 0.4)) - 3;
}

// ---- the height of the ground at a point
export function height(x, z) {
  if (!ways && !arguments[2]) Shape.build();      // (the ways themselves are laid by asking for it half done)
  const u = (x + bent(bendX, x, z) + HALF) / CELL, v = (z + bent(bendZ, x, z) + HALF) / CELL;
  if (u < 1 || v < 1 || u >= N - 3 || v >= N - 3) return first(x, z);        // (past the edge: the open plain or the sea, unworn)
  let h = cubic(land, N, u, v);
  if (h < -6) return h;
  const bare = byte2(rock, N, u, v) / 255, hill = byte2(hills, N, u, v) / 255, crisp = bare + hill;
  if (crisp > 0.02) {                                       // crinkled: buttresses and alcoves
    const w = 15 * Math.min(1, crisp), dx = w * (noise(x / 130, z / 130) + 0.5 * noise(x / 61, z / 61 + 8)) / CELL, dz = w * (noise(x / 130 + 50, z / 130) + 0.5 * noise(x / 61 + 9, z / 61)) / CELL;
    h = cubic(land, N, clamp(u + dx, 1, N - 3), clamp(v + dz, 1, N - 3));
    if (hill > 0.02) h += hill * (13 * (0.3 - Math.abs(noise(x / 210, z / 210 + 3))) + 7 * (0.3 - Math.abs(noise(x / 95 + 7, z / 95))));
  }
  if (h > 3 && crisp < 0.7 && x > -HALF + 900) {             // (the open plain: not in the rock, not on the salt, nor in the sea of sand, and not where the canyon is)
    const ex = x - 13500, ez = z + 9500, gx = x - 11000, gz = z - 7500; let k = (1 - smooth(0.05, 0.7, crisp)) * smooth(3, 16, h);
    if (ex * ex + ez * ez < 6.4e7) k *= 1 - duneIn(x, z); if (gx * gx + gz * gz < 4e7) k *= smooth(150, 900, saltOut(x, z)); if (k > 0) h += worn(x, z, u, v) * k;
  }
  // the canyon's own walls
  const u2 = (x + HALF) / C2, v2 = (z + HALF) / C2, o2 = (v2 | 0) * N2 + (u2 | 0), s0 = side[o2];
  let low = 0;
  if (s0 < 1200 && s0 > -1200 && Math.abs(side[o2 + N2 + 1]) < 1300 && Math.abs(side[o2 + 1]) < 1300 && Math.abs(side[o2 + N2]) < 1300) {
    const cs = byte2(side, N2, u2, v2), al = byte2(along, N2, u2, v2);
    if (al > 0) {
      const f = table(FLOOR, al), wide = table(WIDE, al), bite = 1 + noise(x / 640 + 11, z / 640) * 1.1 + 0.5 * noise(x / 190, z / 190 + 21), gate = smooth(620, 150, Math.abs(al - ARCH.s)), e = Math.abs(cs) - wide - 40 * Math.max(0, bite) * (1 - gate), foot = 60 - 30 * gate;
      let bed = f + 2.5 + 2.5 * noise(x / 160, z / 160) + smooth(-wide * 0.55, 0, e) * 9;
      if (e < 20) { const r = Math.abs(cs - meander(al)); if (r < 62) bed += (f + 0.4 - bed) * smooth(62, 20, r); }      // (the river's own level: a flat strip for it to lie in)
      const wall = e < 0 ? bed : e < foot ? bed + 38 * (e / foot) * (0.5 + 0.5 * e / foot) : bed + 38 + (e - foot) * (2.65 + 2.6 * gate) + Math.max(0, e - 190) * 3;
      const in1 = al > 400 ? 1 : smooth(0, 400, al);          // (from the mouth on, not all at once)
      if (wall < h) h += (wall - h) * in1;
      else if (e < 0 && h < bed) h += (bed - h) * in1;
      low = f + 34;
    }
  }
  if (bare > 0.02) { const off = x * TILT[0] + z * TILT[1] + 7 * noise(x / 900, z / 900), k = Math.min(1, bare * 1.6) * smooth(low + 6, low + 46, h); if (k > 0) h += (stepped(h, off) - h) * k; }
  // the salt, dead level, and the ground that comes down to it
  const dx = x - 11000, dz = z - 7500, rs = dx * dx + dz * dz;
  if (rs < 5.6e7) { const out = saltOut(x, z); if (out <= 0) return SALT; if (out < 1500) h = SALT + Math.max(0.0016 * out, (h - SALT) * smooth(-60, 1500, out)); }
  const ex = x - 13500, ez = z + 9500; if (ex * ex + ez * ez < 6.4e7) { const k = duneIn(x, z); if (k > 0) h += dune(x, z) * k * lane(x, z); }
  const ox = x - 4000, oz = z + 14500; if (ox * ox + oz * oz < 1.5e7) h = pillars(x, z, h);
  for (let i = 0; i < PADS.length; i++) { const p = PADS[i], ax = x - p[0], az = z - p[1], r = p[2] + p[3]; if (ax < r && ax > -r && az < r && az > -r) { const d = Math.sqrt(ax * ax + az * az), k = smooth(r, p[2], d); if (k > 0) h += ((p[4] ?? cubicLow(x, z)) - h) * k; } }
  if (ways) { const w = wayAt(x, z); if (w.d < 150) h += (w.h - h) * smooth(150, 26, w.d); }
  return h;
}
const cubicLow = (x, z) => 66 + (x + 3000) * 0.0012 - (z - 12500) * 0.0016 + 1.2 * noise(x / 400, z / 400);     // (the oil field's plain)

// How much water has passed here, 0 (none) to about 1 (the great streams); how bare the rock is, 0 to 1; metres to the side of the canyon's line and along it (9999: not near)
export const water = (x, z) => { if (!ways) Shape.build(); return ran(x, z); };
// how near the foot of the tables a place on the plain lies, 0 to about 0.5 at their feet: what falls and is washed from them lies there in fans
export const footOf = (x, z) => { if (!ways) Shape.build(); const u = clamp((x + bent(bendX, x, z) + HALF) / C3 - 0.4, 0, N3 - 1.001), v = clamp((z + bent(bendZ, x, z) + HALF) / C3 - 0.4, 0, N3 - 1.001); return byte2(foot, N3, u, v); };
export const bareness = (x, z) => { if (!ways) Shape.build(); const u = clamp((x + bent(bendX, x, z) + HALF) / CELL, 0, N - 2), v = clamp((z + bent(bendZ, x, z) + HALF) / CELL, 0, N - 2); return byte2(rock, N, u, v) / 255; };
// how far the ground lies under the ground round it (metres; under 0: a crest): sand gathers there
export const hollow = (x, z) => { if (!ways) Shape.build(); const u = clamp((x + bent(bendX, x, z) + HALF) / CELL, 4, N - 6), v = clamp((z + bent(bendZ, x, z) + HALF) / CELL, 4, N - 6), i = u | 0, j = v | 0, a = u - i, b = v - j, c = j * N + i, d = o => (land[o - 3] + land[o + 3] + land[o - 3 * N] + land[o + 3 * N]) * 0.25 - land[o]; return (d(c) * (1 - a) + d(c + 1) * a) * (1 - b) + (d(c + N) * (1 - a) + d(c + N + 1) * a) * b; };
export const hilly = (x, z) => { if (!ways) Shape.build(); const u = clamp((x + bent(bendX, x, z) + HALF) / CELL, 0, N - 2), v = clamp((z + bent(bendZ, x, z) + HALF) / CELL, 0, N - 2); return byte2(hills, N, u, v) / 255; };
export const canyonAt = (x, z, out) => { if (!ways) Shape.build(); const u = clamp((x + HALF) / C2, 0, N2 - 2), v = clamp((z + HALF) / C2, 0, N2 - 2); out.side = byte2(side, N2, u, v); out.along = byte2(along, N2, u, v); return out; };
export const pan = (x, z) => { if (!ways) Shape.build(); const u = clamp((x + bent(bendX, x, z) + HALF) / C2 - 0.25, 0, N2 - 2), v = clamp((z + bent(bendZ, x, z) + HALF) / C2 - 0.25, 0, N2 - 2); return byte2(pans, N2, u, v) / 255; };
export const LOOK = { get land() { return land; }, get flow() { return flow; }, get rock() { return rock; } };       // (for the painter)
