// The shape of the Highstair (act 5): three deep valleys cut by ice through mountains of three thousand metres, passes between them, dams, and more mountains to every horizon. Plain numbers: no page, no three.js.
// Metres from the country's middle, x to the east, z to the south.
//
// The land is worn, not drawn, and in the order the ice did it. First rivers: a net of streams that every slope runs down to, with the ridges left between them (`Wearing`: on a grid of 128 m for the whole world, then 80 m, then
// 40 m for the country). Then the ice: every valley of COURSES is a trough of the plan's own depth and width, laid through that; what came down from the sides before now ends in the air, half way up the wall. Then rain once more, for a short while: the couloirs
// that run down the walls. That takes some seconds, once: `node tools/wornland.mjs peaks` writes it into a file, and nobody wears it again (worn.js).
// On top of that, asked for point by point (`height`): ledges in the rock, the bed of the line (peaks-line.js), level ground for the places, the pillar of Nine Bells, the rivers.
// The three lakes are not in the heights but over them (LAKES, `levels`): they can sink.
import { noise } from './desert-shape.js';
import { rounded, pack, unpack } from './worn.js';
import { WORN } from './worn-files.js';
import { RIM_N, RIM_CELL, RIM_STEP } from './heights.js';

export const SIZE = 40960, HALF = SIZE / 2, WORLD = 65536, MID = 32768;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;

// ---- what missions, the map and the table know by name
export const PLACES = [
  { name: 'Stairfoot', x: -2200, z: 15500, radius: 1300, kind: 'town', peak: 345 },
  { name: 'The Door', x: 1400, z: 8000, radius: 900, kind: 'narrows', peak: 1500 },
  { name: 'Underledge', x: -2350, z: 800, radius: 600, kind: 'village', peak: 1130 },
  { name: 'The Harp', x: -900, z: -3000, radius: 1000, kind: 'viaduct', peak: 1360 },
  { name: 'High Halt', x: 3000, z: -12200, radius: 900, kind: 'pass', peak: 2360 },
  { name: 'The Elder', x: -1500, z: -13500, radius: 2200, kind: 'peak', peak: 3850 },
  { name: 'The Widow', x: 6800, z: -11500, radius: 2000, kind: 'peak', peak: 3600 },
  { name: 'The Third Step', x: 9200, z: -1800, radius: 700, kind: 'dam', peak: 1525 },
  { name: 'Overwater', x: 8900, z: -200, radius: 500, kind: 'village', peak: 1300 },
  { name: 'The Second Step', x: 9600, z: 4600, radius: 700, kind: 'dam', peak: 1245 },
  { name: 'The First Step', x: 8400, z: 10200, radius: 700, kind: 'dam', peak: 1035 },
  { name: 'Dynamo Hall', x: 8200, z: 10900, radius: 400, kind: 'works', peak: 930 },
  { name: 'Hollow Glen', x: -11600, z: 7000, radius: 3500, kind: 'valley', peak: 800 },
  { name: 'Ironside', x: -10800, z: 3200, radius: 900, kind: 'works', peak: 1010 },
  { name: 'Nine Bells', x: -9800, z: -2400, radius: 500, kind: 'monastery', peak: 1900 },
  { name: 'Lantern Saddle', x: -6000, z: -4200, radius: 700, kind: 'pass', peak: 2050 },
];

// ---- the valleys: [x, z, its floor, half the floor's width, how far over it the old valley lay that the ice cut into, how steep its walls stand], from the mouth to the head. The points of docs/AREAS.md are all in here and stand
export const COURSES = [
  { name: 'The Stair', line: [[6500, 32768, 520, 700, 200, 1.2], [1500, 26500, 230, 1100, 250, 1.3], [-1500, 20000, 300, 850, 350, 1.6], [-2200, 15500, 340, 1300, 420, 1.8], [-600, 11500, 430, 620, 520, 2.1], [1400, 8000, 560, 350, 800, 3.0], [900, 4200, 700, 610, 560, 2.2], [-1300, 800, 860, 640, 560, 2.2], [-900, -3000, 1060, 600, 560, 2.3], [1200, -6600, 1320, 500, 480, 2.1], [3150, -7850, 1470, 400, 380, 2.0], [3350, -8900, 1580, 370, 330, 1.9], [2600, -9800, 1700, 350, 260, 1.7], [2650, -11100, 2060, 240, 120, 1.3], [3000, -12200, 2350, 280, 20, 1.05], [3500, -13700, 2120, 230, 140, 1.3], [4200, -15500, 1750, 380, 300, 1.7], [5500, -20000, 1150, 600, 420, 1.8], [5800, -26000, 800, 700, 300, 1.4], [6500, -32768, 520, 700, 200, 1.2]] },
  { name: 'The Ladder', line: [[9800, -11600, 2780, 260, 60, 1.2], [9850, -10100, 2380, 380, 160, 1.4], [9800, -8500, 2000, 420, 260, 1.7], [9950, -7300, 1640, 430, 380, 1.9], [9900, -6000, 1505, 460, 460, 2.0], [9500, -3900, 1390, 430, 460, 1.9], [9200, -1800, 1300, 150, 420, 1.75], [8900, -200, 1285, 270, 420, 1.7], [9000, 1200, 1232, 380, 420, 1.8], [9500, 3000, 1150, 390, 420, 1.8], [9600, 4600, 1080, 140, 420, 1.6], [9800, 6000, 1022, 330, 420, 1.7], [9400, 8200, 965, 370, 420, 1.7], [8400, 10200, 910, 150, 420, 1.5], [8200, 10900, 900, 210, 420, 1.7], [7300, 12700, 720, 140, 560, 2.6], [6000, 14500, 520, 150, 600, 2.8], [3800, 15900, 380, 420, 420, 2.0], [1200, 16800, 322, 620, 380, 1.8], [-900, 18700, 308, 800, 350, 1.6]] },
  { name: 'Hollow Glen', line: [[-12700, 12400, 690, 200, 200, 1.6], [-12000, 10000, 620, 620, 420, 1.9], [-11300, 6500, 780, 620, 460, 2.0], [-10800, 3200, 1000, 560, 440, 2.0], [-9900, -500, 1180, 470, 440, 2.0], [-9800, -2400, 1250, 700, 440, 2.1], [-9000, -6500, 1600, 420, 360, 1.9], [-7600, -9000, 2180, 380, 220, 1.6], [-5800, -10500, 2620, 420, 100, 1.2], [-4000, -11000, 2900, 420, 40, 1.1]] },
  { name: 'Lantern Saddle', line: [[-9300, -2900, 1290, 160, 120, 1.4], [-8000, -3500, 1640, 90, 60, 1.2], [-6000, -4200, 2050, 110, 10, 0.95], [-4000, -4000, 1640, 90, 60, 1.2], [-1900, -3400, 1150, 150, 120, 1.4]] },
  { name: 'The ropeway', line: [[-10300, 3100, 1040, 200, 160, 1.4], [-8200, 2900, 1640, 80, 80, 1.2], [-6000, 2600, 2250, 90, 5, 0.9], [-3900, 1700, 1560, 80, 80, 1.3], [-2300, 1000, 1000, 120, 160, 1.5]] },
  { name: 'The Tread', line: [[1400, 8000, 560, 300, 800, 3.0], [-250, 11600, 428, 420, 520, 2.1], [-150, 13600, 376, 900, 420, 1.9], [150, 16000, 334, 1150, 380, 1.8], [-200, 18600, 306, 1100, 350, 1.6], [-1500, 20600, 292, 700, 300, 1.6]] },
  // (what nobody has named)
  { name: 'east', line: [[14500, 32768, 420, 700, 200, 1.2], [13600, 26000, 450, 650, 300, 1.4], [15900, 20500, 500, 560, 350, 1.6], [14300, 16200, 660, 460, 420, 1.8], [16200, 11800, 860, 420, 420, 1.9], [15300, 7600, 1080, 420, 420, 1.9], [17100, 3600, 1290, 380, 400, 1.9], [15600, -1300, 1520, 360, 380, 1.8], [16900, -5600, 1790, 320, 330, 1.7], [15500, -9400, 2080, 260, 240, 1.5], [15400, -12800, 2460, 180, 40, 1.1], [13000, -16000, 1960, 260, 260, 1.6], [13300, -18900, 1580, 340, 330, 1.7], [11600, -22500, 1200, 450, 350, 1.5], [14500, -32768, 420, 700, 200, 1.2]] },
  { name: 'south', line: [[8500, 24500, 330, 500, 300, 1.5], [8300, 20300, 480, 380, 350, 1.7], [10300, 17400, 660, 320, 400, 1.8], [10600, 14700, 960, 260, 330, 1.7], [12600, 12300, 1420, 180, 160, 1.4]] },
  { name: 'west', line: [[-17500, 32768, 420, 700, 200, 1.2], [-19200, 24500, 500, 640, 330, 1.5], [-17700, 19400, 610, 540, 350, 1.6], [-18900, 14600, 790, 460, 420, 1.8], [-16900, 10400, 940, 440, 420, 1.8], [-17900, 5200, 1180, 420, 400, 1.8], [-16100, 700, 1420, 380, 360, 1.8], [-17100, -4200, 1680, 350, 330, 1.7], [-15900, -8300, 2080, 260, 160, 1.4], [-16300, -11000, 2300, 200, 40, 1.1], [-14200, -14200, 1820, 290, 300, 1.6], [-14900, -17800, 1400, 380, 340, 1.6], [-13100, -22500, 1000, 460, 350, 1.5], [-17500, -32768, 420, 700, 200, 1.2]] },
  { name: 'south-west', line: [[-8300, 25500, 330, 600, 300, 1.5], [-7100, 20800, 440, 480, 360, 1.7], [-8600, 16700, 600, 380, 400, 1.8], [-6900, 13200, 880, 300, 380, 1.8], [-7600, 9700, 1330, 220, 240, 1.6], [-6900, 7800, 1720, 150, 90, 1.3]] },
  { name: 'north-west', line: [[-3300, -27000, 850, 520, 300, 1.4], [-5700, -21300, 1250, 420, 360, 1.7], [-4700, -18000, 1560, 340, 340, 1.7], [-6900, -15300, 2120, 250, 180, 1.4], [-9300, -12700, 2640, 150, 20, 1.0], [-11400, -14900, 2220, 200, 160, 1.3], [-14600, -15900, 1610, 300, 320, 1.6]] },
  { name: 'far east', line: [[26000, -32768, 700, 700, 200, 1.2], [23600, -24000, 900, 640, 280, 1.4], [26300, -15000, 1150, 560, 300, 1.4], [23900, -5500, 1340, 500, 300, 1.4], [26900, 4500, 1240, 500, 300, 1.4], [24300, 14500, 960, 600, 300, 1.4], [27200, 24000, 780, 640, 260, 1.3], [26000, 32768, 700, 700, 200, 1.2]] },
  { name: 'far west', line: [[-26500, -32768, 800, 700, 200, 1.2], [-24200, -22500, 1080, 640, 280, 1.4], [-27000, -12500, 1330, 540, 300, 1.4], [-24600, -2500, 1280, 500, 300, 1.4], [-27800, 7500, 1080, 520, 300, 1.4], [-24800, 17500, 880, 600, 300, 1.4], [-26500, 32768, 800, 700, 200, 1.2]] },
  { name: 'across, east', line: [[17100, 3600, 1290, 300, 380, 1.8], [19800, 5600, 1720, 180, 120, 1.3], [22900, 3900, 1420, 320, 250, 1.4], [26900, 4500, 1240, 460, 300, 1.4]] },
  { name: 'across, west', line: [[-17900, 5200, 1180, 300, 380, 1.8], [-20300, 3300, 1700, 170, 120, 1.3], [-23100, 5900, 1320, 320, 250, 1.4], [-27800, 7500, 1080, 460, 300, 1.4]] },
  { name: 'across, north', line: [[5800, -26000, 800, 600, 300, 1.4], [600, -28500, 1150, 380, 260, 1.4], [-5200, -27600, 880, 480, 300, 1.4], [-13100, -26800, 860, 500, 300, 1.4], [-20500, -25300, 1300, 330, 260, 1.4], [-24200, -22500, 1080, 500, 280, 1.4]] },
  { name: 'across, south', line: [[1500, 26500, 230, 900, 250, 1.3], [8000, 27800, 300, 700, 250, 1.3], [13600, 26000, 450, 600, 300, 1.4], [20500, 27900, 900, 360, 260, 1.4], [27200, 24000, 780, 560, 260, 1.3]] },
];
// ---- the summits: [x, z, metres, which way its ridges run, how far its foot reaches]. Three ridges and more to each, a face between
export const SUMMITS = [
  [-1500, -13500, 3850, 0.5, 2600], [6800, -11500, 3600, 1.2, 2300], [1050, -9150, 2950, 0.3, 1300], [-4100, -7200, 3240, 0.9, 1700], [-4700, -1300, 3010, 0.2, 1500], [-5300, 5200, 2880, 1.4, 1500], [-4200, 9800, 2560, 0.7, 1300], [5300, -4700, 3290, 0.1, 1800], [4900, 1300, 3080, 0.8, 1700], [5400, 6900, 2820, 1.1, 1500], [4300, 11700, 2480, 0.4, 1300],
  [12900, -4300, 3340, 0.6, 1800], [12600, 1900, 3130, 1.3, 1700], [12800, 7300, 2920, 0.2, 1500], [-13300, 700, 3090, 0.9, 1700], [-13000, -5200, 3280, 0.3, 1800], [-14700, 7900, 2830, 1.0, 1500], [-8200, 6300, 2790, 0.5, 1300], [-12300, -10700, 3420, 0.7, 2000], [-900, -18300, 3180, 0.2, 1700], [9300, -16200, 3390, 1.0, 1900], [12700, -10300, 3480, 0.4, 1900], [-6600, 14600, 2350, 0.8, 1200], [18800, 2200, 3150, 0.1, 1700], [19000, -13500, 3360, 0.9, 1900], [-19300, -15800, 3240, 0.5, 1800]];
// ---- the lakes behind the dams. The water ends on the plane through the dam's point, square to the way the river runs (ux, uz)
export const LAKES = [
  { name: 'The Third Step', dam: { x: 9200, z: -1800 }, level: 1520, high: 220, long: 620, from: -6900, to: -1800 },
  { name: 'The Second Step', dam: { x: 9600, z: 4600 }, level: 1240, high: 160, long: 540, from: 900, to: 4600 },
  { name: 'The First Step', dam: { x: 8400, z: 10200 }, level: 1030, high: 120, long: 520, from: 5400, to: 10200 },
];
// ---- where nothing is rough: walls that something is built against, and the open floor about it: [x, z, how far]
const CALM = [[9200, -1800, 520], [9600, 4600, 460], [8400, 10200, 460], [1400, 8000, 260], [-1750, -3000, 260], [-50, -3000, 260]];
// ---- level ground: [x, z, half as long, half as wide, which way it lies, height, how it goes over into the rest (metres)]
export const PADS = [
  [-2380, 800, 420, 95, 1.5708, 1110, 90, 'Underledge'], [-1900, 900, 130, 90, 0.4, 880, 120, 'the yard below Underledge'], [-10800, 3200, 360, 300, 0.3, 1000, 160, 'Ironside'], [8200, 10900, 130, 150, 0.2, 905, 90, 'Dynamo Hall'], [8900, -200, 260, 170, 1.4, 1290, 120, 'Overwater'], [3000, -12200, 420, 150, 1.15, 2350, 160, 'High Halt']];
export const PILLAR = { x: -9800, z: -2400, top: 1900, foot: 1250, wide: 135 };

// a line through a few points, a step every `step` metres: x and z along a smooth curve, the floor straight from point to point, the rest softly
function through(pts, step) {
  const out = [], n = pts.length;
  for (let i = 0; i < n - 1; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(n - 1, i + 2)], k = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
    for (let j = 0; j < k; j++) { const t = j / k, s = t * t * (3 - 2 * t), f = m => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t * t * t); out.push([f(0), f(1), mix(b[2], c[2], t), mix(b[3], c[3], s), mix(b[4], c[4], s), mix(b[5], c[5], s)]); }
  }
  out.push([...pts[n - 1]]); return out;
}
export const LINES = COURSES.map(c => ({ name: c.name, points: through(c.line, 110) }));
for (const L of LAKES) { const P = LINES[1].points; let k = 1; P.forEach((p, i) => { if (Math.hypot(p[0] - L.dam.x, p[1] - L.dam.z) < Math.hypot(P[k][0] - L.dam.x, P[k][1] - L.dam.z)) k = i; }); const a = P[k - 1], b = P[k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); L.dam.ux = (b[0] - a[0]) / l; L.dam.uz = (b[1] - a[1]) / l; }

// ---- the wearing of the land: a square of n x n heights; `ring`: it goes on where it began
const RISES = 9000;                                      // (its levels: half a metre each)
class Wearing {
  constructor(n, cell, ring) {
    const m = n * n; this.n = n; this.cell = cell; this.ring = ring; this.h = new Float32Array(m); this.fix = new Uint8Array(m); this.area = new Float32Array(m); this.to = new Int32Array(m); this.order = new Int32Array(m); this.next = new Int32Array(m); this.state = new Uint8Array(m); this.head = new Int32Array(RISES);
    this.soft = new Float32Array(m).fill(1);
  }
  // which way every square's water goes: from the fixed ones inward, the lowest first; over a hollow's lip if it lies in one
  *flood() {
    const { n, h, fix, to, order, next, state, head, ring, cell } = this, m = n * n; state.fill(0); head.fill(-1);
    for (let c = 0; c < m; c++) if (fix[c]) { const b = clamp(h[c] * 2 | 0, 0, RISES - 1); next[c] = head[b]; head[b] = c; state[c] = 1; to[c] = c; }
    const DX = [1, -1, 0, 0, 1, 1, -1, -1], DZ = [0, 0, 1, -1, 1, -1, 1, -1], D1 = 1 / cell, D2 = D1 / Math.SQRT2; let k = 0;
    for (let b = 0; b < RISES; b++) while (head[b] >= 0) {
      const c = head[b]; head[b] = next[c]; state[c] = 2; order[k++] = c; if ((k & 65535) === 0) yield;
      const i = c % n, j = (c / n) | 0, own = h[c], edge = i === 0 || j === 0 || i === n - 1 || j === n - 1; let best = 0, by = to[c];
      for (let q = 0; q < 8; q++) {
        let o; if (edge) { let x = i + DX[q], z = j + DZ[q]; if (ring) { x = (x + n) % n; z = (z + n) % n; } else if (x < 0 || z < 0 || x >= n || z >= n) continue; o = z * n + x; } else o = c + DX[q] + DZ[q] * n;
        const s = state[o]; if (s === 0) { state[o] = 1; to[o] = c; const v = h[o] * 2 | 0, e = v < b ? b : v >= RISES ? RISES - 1 : v; next[o] = head[e]; head[e] = o; }
        else if (s === 2) { const d = (own - h[o]) * (q < 4 ? D1 : D2); if (d > best) { best = d; by = o; } }
      }
      if (!fix[c]) to[c] = by;
    }
    this.many = k; const { area } = this; area.fill(cell * cell); for (let q = k - 1; q >= 0; q--) { const c = order[q]; if (!fix[c]) area[to[c]] += area[c]; }
  }
  // the slopes that such streams have worn: steep where little water comes together, never steeper than `cap`. `only`: it wears and never raises, and never deeper than `deep` under `floor`
  wear(force, cap, k, only = null, deep = 0) {
    const { n, h, fix, to, order, area, soft, cell } = this, far = n - 1;
    for (let q = 0; q < this.many; q++) {
      const c = order[q]; if (fix[c]) continue; const r = to[c], d = r - c, a = d < 0 ? -d : d, l = a === 1 || a === n || a === far * n || (this.ring && a === far && ((c / n) | 0) === ((r / n) | 0)) ? cell : cell * Math.SQRT2;
      const A = area[c]; let s = force * soft[c] / Math.sqrt(A); if (A > 5e5) s *= Math.sqrt(707 / Math.sqrt(A)); let m = cap * (0.72 + 0.28 * soft[c]); if (s > m) s = m; const v = h[r] + s * l; if (only) { if (v < h[c]) { const w = h[c] + (v - h[c]) * k, f = only[c] - deep * soft[c]; h[c] = w < f ? Math.min(h[c], f) : w; } } else h[c] += (v - h[c]) * k;
    }
  }
}
// a finer square out of a rougher one (a smooth curve through its points)
const cubicW = (t, w) => { w[0] = ((-0.5 * t + 1) * t - 0.5) * t; w[1] = (1.5 * t - 2.5) * t * t + 1; w[2] = ((-1.5 * t + 2) * t + 0.5) * t; w[3] = (0.5 * t - 0.5) * t * t; };
function* finer(from, n, cell, half, to, tn, tcell, ring) {
  const X = [0, 0, 0, 0], Z = [0, 0, 0, 0], row = new Float32Array(tn * 4), at = [-9, -9, -9, -9], ix = q => (ring ? (q + n) % n : clamp(q, 0, n - 1));
  for (let j = 0; j < tn; j++) {
    const v = (j * tcell - HALF + half) / cell, f = Math.floor(v); cubicW(v - f, Z);
    for (let q = 0; q < 4; q++) { const r = f - 1 + q, slot = ((r % 4) + 4) % 4; if (at[slot] !== r) { at[slot] = r; const o = ix(r) * n; for (let i = 0; i < tn; i++) { const u = (i * tcell - HALF + half) / cell, g = Math.floor(u); cubicW(u - g, X); row[slot * tn + i] = X[0] * from[o + ix(g - 1)] + X[1] * from[o + ix(g)] + X[2] * from[o + ix(g + 1)] + X[3] * from[o + ix(g + 2)]; } } }
    for (let i = 0; i < tn; i++) { let s = 0; for (let q = 0; q < 4; q++) s += Z[q] * row[(((f - 1 + q) % 4 + 4) % 4) * tn + i]; to[j * tn + i] = s; }
    if (j % 64 === 63) yield;
  }
}
// (water on a square net runs straight, or slantwise: so the net is bent)
function* bentBy(h, n, cell) {
  const was = h.slice(); for (let j = 1; j < n - 1; j++) { for (let i = 1; i < n - 1; i++) { const x = i * cell, z = j * cell, k = smooth(0, 1600, Math.min(x, z, SIZE - x, SIZE - z)) / cell, u = clamp(i + k * (230 * noise(x / 1130, z / 1130 + 31) + 95 * noise(x / 410 + 17, z / 410)), 0, n - 1.001), v = clamp(j + k * (230 * noise(x / 1130 + 57, z / 1130) + 95 * noise(x / 410, z / 410 + 43)), 0, n - 1.001), a = u | 0, b = v | 0, s = u - a, t = v - b, o = b * n + a; h[j * n + i] = (was[o] * (1 - s) + was[o + 1] * s) * (1 - t) + (was[o + n] * (1 - s) + was[o + n + 1] * s) * t; } if (j % 64 === 63) yield; }
}
// how far it is to the valleys, on such a square: `over`: metres past the edge of the nearest floor (under 0: on it), `floor`: how high the trough stands there, `lift`: ... of the old valley; and the lines themselves fixed
const calmAt = (x, z) => { let k = 1; for (let i = 0; i < CALM.length; i++) { const c = CALM[i], dx = x - c[0], dz = z - c[1], d = dx * dx + dz * dz; if (d < c[2] * c[2] * 2.25) k = Math.min(k, smooth(c[2], c[2] * 1.5, Math.sqrt(d))); } return k; };
const rise = (e, steep, soft) => (e <= 0 ? 0 : steep * (Math.sqrt(e * e + soft * soft) - soft));
function* troughs(n, cell, half, ring, reach) {
  const m = n * n, trough = new Float32Array(m).fill(1e5), over = new Float32Array(m).fill(1e5), old = new Float32Array(m);
  for (const { points: P } of LINES) for (let i = 1; i < P.length; i++) {
    if (i % 12 === 0) yield; const p = P[i - 1], q = P[i], dx = q[0] - p[0], dz = q[1] - p[1], ll = dx * dx + dz * dz, R = reach + Math.max(p[3], q[3]);
    const i0 = Math.ceil((Math.min(p[0], q[0]) - R + half) / cell), i1 = Math.floor((Math.max(p[0], q[0]) + R + half) / cell), j0 = Math.ceil((Math.min(p[1], q[1]) - R + half) / cell), j1 = Math.floor((Math.max(p[1], q[1]) + R + half) / cell);
    for (let j = j0; j <= j1; j++) { if (!ring && (j < 0 || j >= n)) continue; for (let k = i0; k <= i1; k++) {
      if (!ring && (k < 0 || k >= n)) continue; const x = k * cell - half, z = j * cell - half, t = clamp(((x - p[0]) * dx + (z - p[1]) * dz) / ll, 0, 1), e = x - p[0] - dx * t, f = z - p[1] - dz * t, d = Math.sqrt(e * e + f * f), w = p[3] + (q[3] - p[3]) * t; if (d - w > reach) continue; const c = calmAt(x, z), past = d - w + (c > 0 ? c * w / (w + 260) * (190 * noise(x / 1024 + 11, z / 1024) + 95 * noise(x / 430, z / 430 + 13)) : 0);
      const o = ((j + n) % n) * n + (k + n) % n, base = p[2] + (q[2] - p[2]) * t, steep = p[5] + (q[5] - p[5]) * t; if (past < over[o]) { over[o] = past; old[o] = base + p[4] + (q[4] - p[4]) * t; }
      // (buttresses and bays in the wall: the edge goes in and out, more the higher one comes)
      let out = past; if (past > 0) { const g = smooth(0, 420, past); out += c * g * (150 * noise(x / 1024, z / 1024 + 3) + 90 * noise(x / 470 + 7, z / 470) + 48 * noise(x / 210, z / 210 + 5)); if (out < 0) out = 0; }
      const y = base + (past < 0 ? 7 * (d / w) * (d / w) : 7) + rise(out, steep, Math.min(130, w * 0.25)); if (y < trough[o]) trough[o] = y;
    } }
  }
  return { trough, over, old };
}
// the old valleys' lines are fixed: all that lies about them is worn down to them
function lay(W, T, half, ring) { const { n, cell, h, fix } = W; for (const { points: P } of LINES) for (let i = 1; i < P.length; i++) { const p = P[i - 1], q = P[i], k = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / cell * 1.5); for (let s = 0; s <= k; s++) { const t = s / k; let x = Math.round((p[0] + (q[0] - p[0]) * t + half) / cell), z = Math.round((p[1] + (q[1] - p[1]) * t + half) / cell); if (ring) { x = (x + n) % n; z = (z + n) % n; } else if (x < 0 || z < 0 || x >= n || z >= n) continue; const o = z * n + x; h[o] = p[2] + p[4] + (q[2] + q[4] - p[2] - p[4]) * t; fix[o] = 1; } } }
// how high the ridges ought to stand (and more about the summits)
const crowned = (x, z) => { let k = 0; for (const [a, b, top] of SUMMITS) { const d = ((x - a) ** 2 + (z - b) ** 2) / 3.6e6; if (d < 6) k = Math.max(k, (top - 2850) * Math.exp(-d)); } return k; };
const wanted = (x, z) => 2780 + 520 * noise(x / 8192 + 0.3, z / 8192 + 0.7) + 330 * noise(x / 4096 + 9, z / 4096) - 380 * smooth(9000, 18000, z) * smooth(30000, 24000, z) + crowned(x, z);
function widest(a, n, r, ring, way) { const b = new Float32Array(n * n), c = new Float32Array(n * n), ix = q => (ring ? (q + n) % n : clamp(q, 0, n - 1)); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let m = a[j * n + i] * way; for (let q = -r; q <= r; q++) { const v = a[j * n + ix(i + q)] * way; if (v > m) m = v; } b[j * n + i] = m; } for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let m = b[j * n + i]; for (let q = -r; q <= r; q++) { const v = b[ix(j + q) * n + i]; if (v > m) m = v; } c[j * n + i] = m * way; } return c; }
const horn = (h, n, cell, half) => { for (const [x, z, top, way, foot] of SUMMITS) { const r = foot * 1.15; for (let j = Math.max(0, Math.ceil((z - r + half) / cell)); j <= Math.min(n - 1, (z + r + half) / cell); j++) for (let i = Math.max(0, Math.ceil((x - r + half) / cell)); i <= Math.min(n - 1, (x + r + half) / cell); i++) {
  const X = i * cell - half, Z = j * cell - half, dx = X - x + 90 * noise(X / 520, Z / 520 + 4), dz = Z - z + 90 * noise(X / 520 + 4, Z / 520), d = Math.sqrt(dx * dx + dz * dz), a = Math.atan2(dz, dx) + way + 0.35 * noise(d / 700 + way * 9, 3.3), k = Math.pow(Math.abs(Math.sin(a * 1.5)), 0.75), y = top - d * (0.80 + 0.75 * k) - 260 * (d / 900) * (d / 900) + 110 * k * noise(X / 300, Z / 300) * smooth(0, 300, d) + 60 * noise(X / 130, Z / 130) * smooth(60, 300, d); const o = j * n + i; if (y > h[o]) h[o] = y; } } };
// (side valleys had ice as well: smaller troughs along every stream that gathers more than a square kilometre and a bit)
function hollowed(W) { const { n, cell, h, fix, area, order, many } = W, was = h.slice(); for (let q = 0; q < many; q++) { const c = order[q]; if (fix[c] || area[c] < 1.1e6) continue; const w = clamp(34 * Math.pow(area[c] / 1e6, 0.45), 34, 150), R = Math.ceil((w + 330) / cell), i = c % n, j = (c / n) | 0, y = was[c]; if (i < R || j < R || i >= n - R || j >= n - R) continue; for (let v = -R; v <= R; v++) for (let u = -R; u <= R; u++) { const e = Math.sqrt(u * u + v * v) * cell - w, t = y + 4 + rise(e, 1.15, 70), o = c + u + v * n; if (t < h[o] && !fix[o]) h[o] = t; } } }

// ---- kept of it: the country, 1,025 x 1,025 heights 40 m apart (half a metre a step), and the world round it (heights.js asks `far`)
export const CELL = 40, N = SIZE / CELL + 1, FAR_N = RIM_N;
let land = null, farther = null, work = null;
function* wearing() {
  // the world, 128 m
  const W = new Wearing(RIM_N, RIM_CELL, true), n0 = RIM_N, T0 = yield* troughs(n0, RIM_CELL, MID, true, 1500);
  for (let j = 0, o = 0; j < n0; j++) for (let i = 0; i < n0; i++, o++) { const x = i * RIM_CELL - MID, z = j * RIM_CELL - MID; W.h[o] = 1500 + 500 * noise(x / 1024 + 0.5, z / 1024) + 200 * noise(x / 512, z / 512 + 0.5); W.soft[o] = clamp(1 + 0.55 * noise(x / 2048 + 5, z / 2048) + 0.6 * noise(x * 0.37 + 3, z * 0.29), 0.45, 1.7); }
  lay(W, T0, MID, true); const force = new Float32Array(n0 * n0).fill(1), own = W.soft.slice();
  for (let r = 0; r < 34; r++) { yield* W.flood(); W.wear(+(process.env.KS ?? 560), +(process.env.CAP ?? 0.9), r < 26 ? 1 : 0.6); yield;
    if (r === 9 || r === 15 || r === 21) { const top = widest(W.h, n0, 11, true, 1), low = widest(W.h, n0, 20, true, -1); yield; for (let j = 0, o = 0; j < n0; j++) for (let i = 0; i < n0; i++, o++) { const x = i * RIM_CELL - MID, z = j * RIM_CELL - MID, want = (wanted(x, z) - low[o]) / Math.max(60, top[o] - low[o]); force[o] = clamp(force[o] * clamp(want, 0.55, 1.8), 0.2, 2.5); } yield; for (let q = 0; q < 6; q++) { const g = force.slice(); for (let j = 0; j < n0; j++) for (let i = 0; i < n0; i++) { const o = j * n0 + i; force[o] = (g[o] * 2 + g[j * n0 + ((i + 1) & (n0 - 1))] + g[j * n0 + ((i + n0 - 1) & (n0 - 1))] + g[((j + 1) & (n0 - 1)) * n0 + i] + g[((j + n0 - 1) & (n0 - 1)) * n0 + i]) / 6; } } for (let o = 0; o < own.length; o++) W.soft[o] = own[o] * force[o]; } }
  yield;
  // the country, 80 m, then 40
  let from = W.h, fn = n0, fc = RIM_CELL, fh = MID, ring = true, V = null;
  for (const [cell, turns] of [[80, 14], [40, 3]]) {
    const n = SIZE / cell + 1; V = new Wearing(n, cell, false); yield* finer(from, fn, fc, fh, V.h, n, cell, ring); if (cell === 40) yield* bentBy(V.h, n, cell); yield* finer(force, n0, RIM_CELL, MID, V.soft, n, cell, true); yield;
    for (let j = 0, o = 0; j < n; j++) { for (let i = 0; i < n; i++, o++) { const x = i * cell - HALF, z = j * cell - HALF; V.h[o] += 14 * noise(x / 330, z / 330 + 9) + (cell === 80 ? 20 : 3) * noise(x * 0.31, z * 0.37); V.soft[o] *= clamp(1 + 0.55 * noise(x / 2048 + 5, z / 2048) + 0.35 * noise(x / 420, z / 420) + 0.6 * noise(x * 0.37 + 3, z * 0.29), 0.45, 1.8); if (i === 0 || j === 0 || i === n - 1 || j === n - 1) V.fix[o] = 1; } if (j % 128 === 127) yield; }
    lay(V, null, HALF, false); for (let r = 0; r < turns; r++) { yield* V.flood(); V.wear(+(process.env.KS ?? 560), +(process.env.CAP ?? 0.9) + 0.08, r < 3 ? 0.7 : 0.85); yield; }
    from = V.h; fn = n; fc = cell; fh = HALF; ring = false;
  }
  // the ice
  const T = yield* troughs(N, CELL, HALF, false, 1700), h = V.h, m = N * N; hollowed(V); yield; horn(h, N, CELL, HALF); yield;
  const soft = (a, b, k) => { const d = Math.abs(a - b); return Math.min(a, b) - (d < k ? (k - d) * (k - d) / (4 * k) : 0); };
  for (let o = 0; o < m; o++) if (T.trough[o] < 9e4) h[o] = soft(h[o], T.trough[o], 40);
  yield; const cut = h.slice(), depth = new Float32Array(m); for (let j = 0, o = 0; j < N; j++) for (let i = 0; i < N; i++, o++) { const x = i * CELL - HALF, z = j * CELL - HALF, c = calmAt(x, z); if (T.over[o] < 0) { V.fix[o] = 1; h[o] = cut[o] = T.trough[o]; } V.soft[o] = clamp(1 + 0.7 * noise(x / 300, z / 300 + 2) + 0.5 * noise(x * 0.41, z * 0.33), 0.35, 1.8); depth[o] = cut[o] - (c < 1 ? -1e4 * (1 - c) : 0); }
  yield; for (let r = 0; r < 7; r++) { yield* V.flood(); V.wear(105, 2.3, 0.55, cut, 85); yield; }
  for (let o = 0; o < m; o++) { const i = o % N, j = (o / N) | 0, c = calmAt(i * CELL - HALF, j * CELL - HALF); if (c < 1) h[o] = mix(cut[o], h[o], c); }
  // (floors from two valleys lie evenly into each other)
  for (let q = 0; q < 5; q++) { const g = h.slice(); for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const o = j * N + i; if (T.over[o] < -20) h[o] = (g[o] * 2 + g[o + 1] + g[o - 1] + g[o + N] + g[o - N]) / 6; } yield; }
  land = h;
  // the world past the edge, with the same ice
  const f = W.h; horn(f, n0, RIM_CELL, MID); for (let o = 0; o < f.length; o++) if (T0.trough[o] < 9e4) f[o] = soft(f[o], T0.trough[o], 60); farther = f;
  rounded(lists()); yield;
}
const lists = empty => (empty ? [{ a: new Float32Array(N * N), step: 0.5 }, { a: new Float32Array(FAR_N * FAR_N), step: 4 }] : [{ a: land, step: 0.5 }, { a: farther, step: 4 }]);
function* take(l) { land = l[0].a; farther = l[1].a; }
// (in Node, a mission's stand-ins and the tests take the worn land out of its file at once: nobody waits ten seconds for it)
function fromDisk() {
  try { const fs = globalThis.process?.getBuiltinModule?.('fs'), zlib = globalThis.process?.getBuiltinModule?.('zlib'); if (!fs || typeof document !== 'undefined' || !WORN.peaks || globalThis.process.env.WEAR) return false;
    const all = new Uint8Array(zlib.inflateRawSync(fs.readFileSync(new URL('../../' + WORN.peaks, import.meta.url)))), l = lists(true); for (const _ of unpack(all, [{ a: new Uint16Array(RIM_N * RIM_N), step: RIM_STEP }, ...l])); land = l[0].a; farther = l[1].a; return true; } catch (e) { return false; }
}
const all = () => { if (land || fromDisk()) return; work ??= wearing(); while (!work.next().done); work = null; };
export const Shape = { get ready() { return !!land; }, making: () => (land || fromDisk() ? [][Symbol.iterator]() : (work ??= wearing())), build: all, gone() { land = farther = work = null; }, lists, take };
export const LOOK = { get land() { if (!land) all(); return land; }, get far() { return farther; } };

// ---- and point by point
const at4 = (x, z) => {
  const u = clamp((x + HALF) / CELL, 0, N - 1), v = clamp((z + HALF) / CELL, 0, N - 1), i = Math.min(N - 2, u | 0), j = Math.min(N - 2, v | 0), a = u - i, b = v - j, o = j * N + i;
  if (a === 0 && b === 0) return land[o];
  const i0 = i > 0 ? -1 : 0, i3 = i < N - 2 ? 2 : 1, j0 = j > 0 ? -N : 0, j3 = j < N - 2 ? 2 * N : N;
  const w0 = ((-0.5 * a + 1) * a - 0.5) * a, w1 = (1.5 * a - 2.5) * a * a + 1, w2 = ((-1.5 * a + 2) * a + 0.5) * a, w3 = (0.5 * a - 0.5) * a * a;
  const row = q => w0 * land[q + i0] + w1 * land[q] + w2 * land[q + 1] + w3 * land[q + i3]; if (b === 0) return row(o);
  return (((-0.5 * b + 1) * b - 0.5) * b) * row(o + j0) + ((1.5 * b - 2.5) * b * b + 1) * row(o) + (((-1.5 * b + 2) * b + 0.5) * b) * row(o + N) + ((0.5 * b - 0.5) * b * b) * row(o + j3);
};
export function height(x, z) {
  if (!land) all(); return at4(x, z);
}
export const far = (x, z) => { if (!farther) all(); const M = FAR_N - 1; return farther[(Math.round((z + MID) / RIM_CELL) & M) * FAR_N + (Math.round((x + MID) / RIM_CELL) & M)]; };
