// The shape of the Highstair (act 5): three deep valleys cut by ice through mountains of three thousand metres, passes between them, dams, and more mountains to every horizon. Plain numbers: no page, no three.js.
// Metres from the country's middle, x to the east, z to the south.
//
// The land is worn, not drawn, and in the order the ice did it. First rivers: a net of streams that every slope runs down to, with the ridges left between them (`Wearing`: on a grid of 128 m for the whole world, then 80 m, then
// 40 m for the country). Then the ice: every valley of COURSES is a trough of the plan's own depth and width, laid through that; what came down from the sides before now ends in the air, half way up the wall. Then rain once more, for a short while: the couloirs
// that run down the walls. That takes some seconds, once: `node tools/wornland.mjs peaks` writes it into a file, and nobody wears it again (worn.js).
// On top of that, asked for point by point (`height`): ledges in the rock, the bed of the line (peaks-line.js), level ground for the places, the pillar of Nine Bells, the rivers.
// The three lakes are not in the heights but over them (peaks-dams-plan.js, LAKES): they can sink.
import { noise } from './desert-shape.js';
import { pack, unpack } from './worn.js';
import { WORN } from './worn-files.js';
import { RIM_N, RIM_CELL, RIM_STEP } from './heights.js';
import { LINE, TUNNELS } from './peaks-line.js';          // (RAIL's: the line, and what it does to the ground)
import { DAMS, LAKES } from './peaks-dams-plan.js';          // (STEPS': the walls, the lakes and how high they stand)
import { LEVEL, LEDGE, BELLS, IRON } from './peaks-things-plan.js';          // (TOWNS': where the ground has to be level)
export { LINE, DAMS, LAKES, LEVEL };

export const SIZE = 40960, HALF = SIZE / 2, WORLD = 65536, MID = 32768;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;

// ---- what missions, the map and the table know by name
export const PLACES = [
  { name: 'Stairfoot', x: -2200, z: 15500, radius: 1300, kind: 'town', peak: 345 },
  { name: 'The Door', x: 1400, z: 8000, radius: 900, kind: 'narrows', peak: 1500 },
  { name: 'Underledge', x: -2260, z: 560, radius: 600, kind: 'village', peak: 1120 },
  { name: 'The Harp', x: -900, z: -3000, radius: 1000, kind: 'viaduct', peak: 1360 },
  { name: 'The Great Bore', x: 2400, z: -8000, radius: 1600, kind: 'tunnel', peak: 2600 },
  { name: 'High Halt', x: 3000, z: -12200, radius: 900, kind: 'pass', peak: 2360 },
  { name: 'The Elder', x: -1500, z: -13500, radius: 2200, kind: 'peak', peak: 3850 },
  { name: 'The Widow', x: 6800, z: -11500, radius: 2000, kind: 'peak', peak: 3600 },
  { name: 'Third Step', x: 9200, z: -1800, radius: 700, kind: 'dam', peak: 1530 },
  { name: 'Second Step', x: 9600, z: 4600, radius: 700, kind: 'dam', peak: 1248 },
  { name: 'First Step', x: 8400, z: 10200, radius: 700, kind: 'dam', peak: 1038 },
  { name: 'Overwater', x: 8900, z: -200, radius: 500, kind: 'village', peak: 1300 },
  { name: 'Dynamo Hall', x: 8200, z: 10900, radius: 400, kind: 'works', peak: 930 },
  { name: 'Hollow Glen', x: -11600, z: 7000, radius: 3500, kind: 'valley', peak: 800 },
  { name: 'Ironside', x: -10800, z: 3200, radius: 900, kind: 'works', peak: 1010 },
  { name: 'Nine Bells', x: -9800, z: -2400, radius: 500, kind: 'monastery', peak: 1900 },
  { name: 'Lantern Saddle', x: -6000, z: -4200, radius: 700, kind: 'pass', peak: 2050 },
];

// ---- the valleys: [x, z, its floor, half the floor's width, how far over it the old valley lay that the ice cut into, how steep its walls stand], from the mouth to the head. The points of docs/AREAS.md are all in here and stand
export const COURSES = [
  { name: 'The Stair', line: [[6500, 32768, 520, 700, 200, 1.2], [1500, 26500, 230, 1100, 250, 1.3], [-1500, 20000, 300, 950, 350, 1.6], [-2200, 17400, 322, 1050, 400, 1.7], [-2200, 15500, 337, 890, 420, 1.8], [-1480, 13300, 384, 930, 480, 2.0], [-600, 11500, 430, 640, 560, 2.1], [170, 9800, 492, 480, 700, 2.4], [1400, 8000, 560, 350, 800, 3.0], [1180, 6200, 628, 440, 700, 2.8], [900, 4200, 700, 500, 560, 2.4], [-80, 2500, 778, 470, 560, 2.4], [-1300, 800, 860, 670, 560, 2.3], [-900, -3000, 1060, 560, 560, 2.3], [330, -5300, 1225, 420, 520, 2.7], [1200, -6600, 1320, 345, 520, 2.8], [2420, -6480, 1380, 350, 500, 2.7], [3360, -7150, 1440, 370, 440, 2.4], [3560, -8250, 1520, 370, 400, 2.3], [3340, -9150, 1610, 330, 380, 2.3], [2600, -9800, 1700, 345, 330, 2.5], [2650, -11100, 2060, 240, 120, 1.4], [3000, -12200, 2345, 300, 20, 1.05], [3500, -13700, 2120, 230, 140, 1.3], [4200, -15500, 1750, 360, 300, 1.9], [4880, -17700, 1430, 310, 420, 2.4], [5500, -20000, 1150, 400, 440, 2.2], [5800, -26000, 800, 700, 300, 1.4], [6500, -32768, 520, 700, 200, 1.2]] },
  { name: 'The Ladder', line: [[9800, -11600, 2780, 260, 60, 1.2], [9850, -10100, 2380, 380, 160, 1.4], [9800, -8500, 2000, 420, 260, 1.7], [9950, -7300, 1660, 400, 380, 1.9], [9900, -6000, 1530, 300, 460, 2.0], [9680, -4600, 1440, 320, 460, 1.9], [9420, -3400, 1372, 300, 460, 1.9], [9200, -1800, 1304, 150, 420, 1.75], [8900, -200, 1286, 270, 420, 1.7], [9000, 1200, 1244, 260, 420, 1.8], [9180, 2300, 1184, 290, 420, 1.8], [9400, 3200, 1140, 300, 420, 1.8], [9600, 4600, 1082, 110, 420, 1.6], [9750, 5300, 1056, 220, 420, 1.7], [9800, 6000, 1034, 240, 420, 1.7], [9640, 6700, 1006, 230, 420, 1.7], [9300, 7500, 976, 280, 420, 1.7], [8800, 8500, 946, 290, 420, 1.7], [8480, 9500, 922, 200, 420, 1.6], [8400, 10200, 907, 95, 420, 1.5], [8200, 10900, 902, 210, 420, 1.7], [7300, 12700, 720, 140, 560, 2.6], [6000, 14500, 520, 150, 600, 2.8], [4100, 15800, 385, 330, 420, 2.1], [1200, 16800, 325, 520, 380, 1.8], [-200, 18000, 311, 700, 350, 1.6], [-1000, 19300, 302, 800, 350, 1.6]] },
  { name: 'Hollow Glen', line: [[-12700, 12400, 690, 200, 200, 1.6], [-12000, 10000, 620, 620, 420, 1.9], [-11300, 6500, 780, 600, 460, 2.0], [-10640, 3200, 995, 430, 440, 2.0], [-9900, -500, 1180, 470, 440, 2.0], [-9800, -2400, 1250, 700, 440, 2.1], [-9000, -6500, 1600, 420, 360, 1.9], [-7600, -9000, 2180, 380, 220, 1.6], [-5800, -10500, 2620, 420, 100, 1.2], [-4000, -11000, 2900, 420, 40, 1.1]] },
  { name: 'Lantern Saddle', line: [[-9300, -2900, 1290, 160, 120, 1.4], [-8000, -3500, 1640, 90, 60, 1.2], [-6000, -4200, 2045, 120, 10, 0.95], [-4900, -4400, 1830, 170, 60, 1.3], [-3900, -4550, 1590, 470, 160, 1.7], [-2900, -4530, 1480, 600, 260, 1.9], [-1900, -4500, 1400, 590, 300, 1.9], [-1000, -4430, 1350, 540, 300, 1.9]] },
  { name: 'The ropeway', line: [[-10300, 3100, 1040, 200, 160, 1.4], [-8200, 2900, 1640, 80, 80, 1.2], [-6000, 2600, 2245, 90, 5, 0.9], [-3900, 1700, 1560, 80, 80, 1.3], [-2600, 1150, 1180, 90, 160, 1.5]] },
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
  [12900, -4300, 3340, 0.6, 1800], [12600, 1900, 3130, 1.3, 1700], [12800, 7300, 2920, 0.2, 1500], [-13300, 700, 3090, 0.9, 1700], [-13000, -5200, 3280, 0.3, 1800], [-14700, 7900, 2830, 1.0, 1500], [-8200, 6300, 2790, 0.5, 1300], [-12300, -10700, 3420, 0.7, 2000], [-900, -18300, 3180, 0.2, 1700], [9300, -16200, 3390, 1.0, 1900], [12700, -10300, 3480, 0.4, 1900], [-6600, 14600, 2350, 0.8, 1200], [18800, 2200, 3150, 0.1, 1700], [19000, -13500, 3360, 0.9, 1900], [-19300, -15800, 3240, 0.5, 1800], [-2800, -9800, 3370, 1.3, 1500], [-5900, -12500, 3430, 0.2, 1600], [-8100, -14300, 3290, 0.8, 1600], [8200, -9300, 3260, 0.6, 1300]];
// ---- where nothing is rough: walls that something is built against, and the open floor about it: [x, z, how far]
const CALM = [[9200, -1800, 520], [9600, 4600, 460], [8400, 10200, 460], [1400, 8000, 260], [-1750, -3000, 260], [-50, -3000, 260]];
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
      const c = order[q]; if (fix[c] || (only && area[c] < 9 * cell * cell)) continue; const r = to[c], d = r - c, a = d < 0 ? -d : d, l = a === 1 || a === n || a === far * n || (this.ring && a === far && ((c / n) | 0) === ((r / n) | 0)) ? cell : cell * Math.SQRT2;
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
function* troughs(n, cell, half, ring, reach, was = false) {      // (was: with the walls of round 36, narrow gullies and even ones: `iced`)
  const m = n * n, trough = new Float32Array(m).fill(1e5), over = new Float32Array(m).fill(1e5), old = new Float32Array(m), dist = new Float32Array(m), own = new Float32Array(m);
  for (const { points: P } of LINES) { dist.fill(1e9); own.fill(1e5); let gone = -P[0][1]; for (let i = 1; i < P.length; i++) {
    gone += Math.hypot(P[i - 1][0] - P[Math.max(0, i - 2)][0], P[i - 1][1] - P[Math.max(0, i - 2)][1]); if (i % 12 === 0) yield; const p = P[i - 1], q = P[i], dx = q[0] - p[0], dz = q[1] - p[1], ll = dx * dx + dz * dz, long = Math.sqrt(ll), R = reach + Math.max(p[3], q[3]);
    const i0 = Math.ceil((Math.min(p[0], q[0]) - R + half) / cell), i1 = Math.floor((Math.max(p[0], q[0]) + R + half) / cell), j0 = Math.ceil((Math.min(p[1], q[1]) - R + half) / cell), j1 = Math.floor((Math.max(p[1], q[1]) + R + half) / cell);
    for (let j = j0; j <= j1; j++) { if (!ring && (j < 0 || j >= n)) continue; for (let k = i0; k <= i1; k++) {
      if (!ring && (k < 0 || k >= n)) continue; const x = k * cell - half, z = j * cell - half, t = clamp(((x - p[0]) * dx + (z - p[1]) * dz) / ll, 0, 1), e = x - p[0] - dx * t, f = z - p[1] - dz * t, d = Math.sqrt(e * e + f * f), w = p[3] + (q[3] - p[3]) * t; if (d - w > reach) continue; const c = calmAt(x, z), past = d - w + (c > 0 ? c * w / (w + 260) * (190 * noise(x / 1024 + 11, z / 1024) + 95 * noise(x / 430, z / 430 + 13)) : 0);
      const o = ((j + n) % n) * n + (k + n) % n, base = p[2] + (q[2] - p[2]) * t, steep = p[5] + (q[5] - p[5]) * t; if (past < over[o]) { over[o] = past; old[o] = base + p[4] + (q[4] - p[4]) * t; }
      // (buttresses and bays in the wall: the edge goes in and out, more the higher one comes)
      let out = past; if (past > 0) { const g = smooth(0, 420, past); out += c * g * (150 * noise(x / 1024, z / 1024 + 3) + 60 * noise(x / 470 + 7, z / 470)); }
      // (and down the fall line: a couloir every few hundred metres, deep and narrow, broad buttresses between them, lesser ones in those. Told by the way along the valley, so that they run straight down)
      let cone = 0.5; if (c > 0 && past > -500) { const hand = e * dz - f * dx > 0 ? 31.7 : 4.2, way = (gone + t * long) + 60 * noise(x / 520, z / 520 + 8) + (past > 0 && !was ? past * 0.55 * noise(x / 1400 + 9, z / 1400) : 0), n1 = Math.abs(noise(way / 470, hand)), n2 = Math.abs(noise(way / (was ? 205 : 270) + 50, hand)), k = 0.55 + 0.9 * noise(way / 1500, hand + 9); cone = smooth(0.34, 0.02, n1) * clamp(0.6 + k * 0.5, 0.4, 1.2);
        // (deep enough that one side of each lies in its own shade and the other in the sun, and wide enough, 150 metres and more, that the net of 40 metres holds them: cut a hand wide they were smoothed away again, and every wall was one even sheet. Round 38)
        if (past > 0 && was) out -= c * smooth(0, 240, past) * (125 * clamp(k, 0.25, 1.1) * smooth(0.15, 0.0, n1) + 42 * smooth(0.19, 0.0, n2) - 60 * noise(way / 900, hand + 3));
        else if (past > 0) { const v1 = 1 - Math.min(1, n1 / 0.30), v2 = 1 - Math.min(1, n2 / 0.34); out -= c * smooth(0, 200, past) * (205 * clamp(k, 0.25, 1.15) * v1 * Math.sqrt(v1) + 68 * clamp(0.5 + 1.7 * noise(way / 610 + 7, hand + 5), 0, 1) * v2 - 60 * noise(way / 900, hand + 3)); } if (out < 0) out = 0; }
      // (at the foot of every wall what has come down from it, in fans, as steep as loose stone lies; and in the wall, once or twice on the way up, a shelf that one could walk on)
      const heap = c * Math.min(250, w * 0.5) * clamp(0.36 + 0.85 * cone + 0.5 * noise(x / 640 + 3, z / 640), 0.12, 1.4), back = 0.36 * heap / 0.66, fan = heap - 0.66 * (back - past); let wall = rise(out - back, steep, c < 1 ? mix(Math.min(130, w * 0.25), 45, c) : 45) + 0.5 * heap;
      if (wall > 60 && c > 0) { const T = 640, f0 = wall / T + 0.55 * noise(x / 1900 + 6, z / 1900) + 0.12 * noise(x / 380, z / 380) + 0.5, f = f0 - Math.floor(f0); wall += c * smooth(60, 200, wall) * T * (0.62 + 0.55 * noise(x / 820 + 1, z / 820 + 5)) * (f * f * (3 - 2 * f) - f); }
      const up1 = past < -back * 3 ? 0 : heap > 0 ? Math.max(0, Math.max(fan, wall * smooth(-30, 30, out - back)) + (Math.abs(fan - wall) < 60 ? (60 - Math.abs(fan - wall)) ** 2 / 240 : 0)) : wall, y = base + (past < 0 ? 7 * (d / w) * (d / w) : 7) + up1; if (d < dist[o]) { dist[o] = d; own[o] = y; }      // (of one valley the nearest place counts, of two the deeper)
    } }
  } for (let o = 0; o < m; o++) if (own[o] < trough[o]) trough[o] = own[o]; yield; }
  return { trough, over, old };
}
// the old valleys' lines are fixed: all that lies about them is worn down to them
function lay(W, T, half, ring) { const { n, cell, h, fix } = W; for (const { points: P } of LINES) for (let i = 1; i < P.length; i++) { const p = P[i - 1], q = P[i], k = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / cell * 1.5); for (let s = 0; s <= k; s++) { const t = s / k; let x = Math.round((p[0] + (q[0] - p[0]) * t + half) / cell), z = Math.round((p[1] + (q[1] - p[1]) * t + half) / cell); if (ring) { x = (x + n) % n; z = (z + n) % n; } else if (x < 0 || z < 0 || x >= n || z >= n) continue; const o = z * n + x; h[o] = p[2] + p[4] + (q[2] + q[4] - p[2] - p[4]) * t; fix[o] = 1; } } }
// how high the ridges ought to stand (and more about the summits)
const crowned = (x, z) => { let k = 0; for (const [a, b, top] of SUMMITS) { const d = ((x - a) ** 2 + (z - b) ** 2) / 3.6e6; if (d < 6) k = Math.max(k, (top - 2850) * Math.exp(-d)); } return k; };
const wanted = (x, z) => 2780 + 520 * noise(x / 8192 + 0.3, z / 8192 + 0.7) + 330 * noise(x / 4096 + 9, z / 4096) - 380 * smooth(9000, 18000, z) * smooth(30000, 24000, z) + crowned(x, z);
function widest(a, n, r, ring, way) { const b = new Float32Array(n * n), c = new Float32Array(n * n), ix = q => (ring ? (q + n) % n : clamp(q, 0, n - 1)); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let m = a[j * n + i] * way; for (let q = -r; q <= r; q++) { const v = a[j * n + ix(i + q)] * way; if (v > m) m = v; } b[j * n + i] = m; } for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let m = b[j * n + i]; for (let q = -r; q <= r; q++) { const v = b[ix(j + q) * n + i]; if (v > m) m = v; } c[j * n + i] = m * way; } return c; }
function evened(a, n, r) { const b = new Float32Array(n * n), c = new Float32Array(n * n), one = 1 / (2 * r + 1); for (let j = 0; j < n; j++) { const o = j * n; let s = 0; for (let q = -r; q <= r; q++) s += a[o + clamp(q, 0, n - 1)]; for (let i = 0; i < n; i++) { b[o + i] = s * one; s += a[o + (i + r + 1 < n ? i + r + 1 : n - 1)] - a[o + (i - r > 0 ? i - r : 0)]; } } const s = new Float32Array(n); for (let q = -r; q <= r; q++) { const o = clamp(q, 0, n - 1) * n; for (let i = 0; i < n; i++) s[i] += b[o + i]; } for (let j = 0; j < n; j++) { const o = j * n, u = (j + r + 1 < n ? j + r + 1 : n - 1) * n, d = (j - r > 0 ? j - r : 0) * n; for (let i = 0; i < n; i++) { c[o + i] = s[i] * one; s[i] += b[u + i] - b[d + i]; } } return c; }
const horn = (h, n, cell, half) => { for (const [x, z, top, way, foot] of SUMMITS) { const r = foot * 1.15; for (let j = Math.max(0, Math.ceil((z - r + half) / cell)); j <= Math.min(n - 1, (z + r + half) / cell); j++) for (let i = Math.max(0, Math.ceil((x - r + half) / cell)); i <= Math.min(n - 1, (x + r + half) / cell); i++) {
  const X = i * cell - half, Z = j * cell - half, m1 = smooth(80, 700, Math.hypot(X - x, Z - z)), dx = X - x + 230 * m1 * noise(X / 700, Z / 700 + 4), dz = Z - z + 230 * m1 * noise(X / 700 + 4, Z / 700), d = Math.sqrt(dx * dx + dz * dz), a = Math.atan2(dz, dx) + way + 0.35 * noise(d / 700 + way * 9, 3.3), k = Math.pow(Math.abs(Math.sin(a * 1.5)), 0.75), y = top - d * (0.56 + 0.78 * k) - (d > 700 ? 300 * ((d - 700) / 900) * ((d - 700) / 900) : 0) + 170 * k * noise(X / 420, Z / 420) * smooth(0, 400, d) + 70 * noise(X / 150, Z / 150) * smooth(60, 300, d); const o = j * n + i; if (y > h[o]) h[o] = y; } } };
// (side valleys had ice as well: smaller troughs along every stream that gathers more than a square kilometre and a bit)
function hollowed(W) { const { n, cell, h, fix, area, order, many } = W, was = h.slice(); for (let q = 0; q < many; q++) { const c = order[q]; if (fix[c] || area[c] < 1.1e6) continue; const w = clamp(34 * Math.pow(area[c] / 1e6, 0.45), 34, 150), R = Math.ceil((w + 330) / cell), i = c % n, j = (c / n) | 0, y = was[c]; if (i < R || j < R || i >= n - R || j >= n - R) continue; for (let v = -R; v <= R; v++) for (let u = -R; u <= R; u++) { const e = Math.sqrt(u * u + v * v) * cell - w, t = y + 4 + rise(e, 1.15, 70), o = c + u + v * n; if (t < h[o] && !fix[o]) h[o] = t; } } }

// ---- kept of it: the country, 1,025 x 1,025 heights 40 m apart (half a metre a step), and the world round it (heights.js asks `far`)
export const CELL = 40, N = SIZE / CELL + 1, FAR_N = RIM_N;
const OPEN = 20, OPENS = Math.ceil(Math.sqrt((Math.ceil(LINE.length / OPEN) + 1) * 2)); let opens = null;      // (where the line runs open to the valley: findOpens)
export const FC = 80, FN = SIZE / FC + 1;          // (how far it is to a valley's floor, twelve metres a step, 128: its edge)
let land = null, farther = null, floors = null, work = null;
function* wearing() {
  // the world, 128 m
  const W = new Wearing(RIM_N, RIM_CELL, true), n0 = RIM_N, T0 = yield* troughs(n0, RIM_CELL, MID, true, 1500);
  for (let j = 0, o = 0; j < n0; j++) for (let i = 0; i < n0; i++, o++) { const x = i * RIM_CELL - MID, z = j * RIM_CELL - MID; W.h[o] = 1500 + 500 * noise(x / 1024 + 0.5, z / 1024) + 200 * noise(x / 512, z / 512 + 0.5); W.soft[o] = clamp(1 + 0.55 * noise(x / 2048 + 5, z / 2048) + 0.6 * noise(x * 0.37 + 3, z * 0.29), 0.45, 1.7); }
  lay(W, T0, MID, true); const force = new Float32Array(n0 * n0).fill(1), own = W.soft.slice();
  for (let r = 0; r < 34; r++) { yield* W.flood(); W.wear(560, 0.9, r < 26 ? 1 : 0.6); yield;
    if (r === 9 || r === 15 || r === 21) { const top = widest(W.h, n0, 11, true, 1), low = widest(W.h, n0, 20, true, -1); yield; for (let j = 0, o = 0; j < n0; j++) for (let i = 0; i < n0; i++, o++) { const x = i * RIM_CELL - MID, z = j * RIM_CELL - MID, want = (wanted(x, z) - low[o]) / Math.max(60, top[o] - low[o]); force[o] = clamp(force[o] * clamp(want, 0.55, 1.8), 0.2, 2.5); } yield; for (let q = 0; q < 6; q++) { const g = force.slice(); for (let j = 0; j < n0; j++) for (let i = 0; i < n0; i++) { const o = j * n0 + i; force[o] = (g[o] * 2 + g[j * n0 + ((i + 1) & (n0 - 1))] + g[j * n0 + ((i + n0 - 1) & (n0 - 1))] + g[((j + 1) & (n0 - 1)) * n0 + i] + g[((j + n0 - 1) & (n0 - 1)) * n0 + i]) / 6; } } for (let o = 0; o < own.length; o++) W.soft[o] = own[o] * force[o]; } }
  yield;
  // the country, 80 m, then 40
  let from = W.h, fn = n0, fc = RIM_CELL, fh = MID, ring = true, V = null;
  for (const [cell, turns] of [[80, 14], [40, 3]]) {
    const n = SIZE / cell + 1; V = new Wearing(n, cell, false); yield* finer(from, fn, fc, fh, V.h, n, cell, ring); if (cell === 40) yield* bentBy(V.h, n, cell); yield* finer(force, n0, RIM_CELL, MID, V.soft, n, cell, true); yield;
    for (let j = 0, o = 0; j < n; j++) { for (let i = 0; i < n; i++, o++) { const x = i * cell - HALF, z = j * cell - HALF; V.h[o] += 14 * noise(x / 330, z / 330 + 9) + (cell === 80 ? 20 : 3) * noise(x * 0.31, z * 0.37); V.soft[o] *= clamp(1 + 0.55 * noise(x / 2048 + 5, z / 2048) + 0.35 * noise(x / 420, z / 420) + 0.6 * noise(x * 0.37 + 3, z * 0.29), 0.45, 1.8); if (i === 0 || j === 0 || i === n - 1 || j === n - 1) V.fix[o] = 1; } if (j % 128 === 127) yield; }
    lay(V, null, HALF, false); for (let r = 0; r < turns; r++) { yield* V.flood(); V.wear(560, 0.98, r < 3 ? 0.7 : 0.85); yield; }
    from = V.h; fn = n; fc = cell; fh = HALF; ring = false;
  }
  // the ice
  const iced = function* (was) {
    const T = yield* troughs(N, CELL, HALF, false, 1700, was), h = V.h, m = N * N; hollowed(V); yield; horn(h, N, CELL, HALF); yield;
    const soft = (a, b, k) => { const d = Math.abs(a - b); return Math.min(a, b) - (d < k ? (k - d) * (k - d) / (4 * k) : 0); };
    for (let o = 0; o < m; o++) if (T.trough[o] < 9e4) h[o] = soft(h[o], T.trough[o], 40);
    yield; const cut = h.slice(), depth = new Float32Array(m); for (let j = 0, o = 0; j < N; j++) for (let i = 0; i < N; i++, o++) { const x = i * CELL - HALF, z = j * CELL - HALF, c = calmAt(x, z); if (T.over[o] < 0) { V.fix[o] = 1; h[o] = cut[o] = T.trough[o]; } if (was) V.soft[o] = clamp(1 + 0.7 * noise(x / 300, z / 300 + 2) + 0.5 * noise(x * 0.41, z * 0.33), 0.35, 1.8); else { const whole = smooth(-0.22, 0.30, noise(x / 1500 + 21, z / 1500 + 4) + 0.35 * noise(x / 420 + 3, z / 420 + 17)); V.soft[o] = clamp((0.16 + 1.25 * whole) * (1 + 0.8 * noise(x / 260, z / 260 + 2) + 0.5 * noise(x * 0.41, z * 0.33)), 0.10, 1.9); } depth[o] = cut[o] - (c < 1 ? -1e4 * (1 - c) : 0); }
    yield; for (let r = 0; r < 7; r++) { yield* V.flood(); V.wear(95, 2.3, 0.55, cut, 100); yield; }
    for (let o = 0; o < m; o++) { const i = o % N, j = (o / N) | 0, c = calmAt(i * CELL - HALF, j * CELL - HALF); if (c < 1) h[o] = mix(cut[o], h[o], c); }
    // (what is narrower than two squares is the net's and not the mountain's)
    for (let q = 0; q < 2; q++) { const g = h.slice(); for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const o = j * N + i, k = q ? 0.35 : 0.8; if (T.over[o] > 0) h[o] += k * ((4 * g[o] + 2 * (g[o + 1] + g[o - 1] + g[o + N] + g[o - N]) + g[o + N + 1] + g[o + N - 1] + g[o - N + 1] + g[o - N - 1]) / 16 - g[o]); } yield; }
    // (frost: crests are edges and not backs, gullies are cut and not dents: what stands over its surroundings stands out more)
    { const g = evened(evened(h, N, 4), N, 3); yield; for (let j = 0, o = 0; j < N; j++) { for (let i = 0; i < N; i++, o++) { const e = T.over[o]; if (e < 60) continue; const d = h[o] - g[o], k = smooth(60, 260, e) * calmAt(i * CELL - HALF, j * CELL - HALF); h[o] += k * (d > 0 ? Math.min(75, 1.15 * d) : Math.max(-45, 0.6 * d)); } if (j % 128 === 127) yield; } }
    // (a crest one square wide that runs slantwise over the net is a row of needles there, eighty metres high: none stands more than this over the four beside it. Round 38)
    if (!was) for (let q = 0; q < 2; q++) { const g = h.slice(); for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const o = j * N + i, d = g[o] - (g[o + 1] + g[o - 1] + g[o + N] + g[o - N]) / 4; if (d > 44 && T.over[o] > 0) h[o] -= 0.85 * (d - 44) * calmAt(i * CELL - HALF, j * CELL - HALF); } yield; }
    // (floors from two valleys lie evenly into each other)
    for (let q = 0; q < 5; q++) { const g = h.slice(); for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const o = j * N + i; if (T.over[o] < -20) h[o] = (g[o] * 2 + g[o + 1] + g[o - 1] + g[o + N] + g[o - N]) / 6; } yield; }
    return T;
  };
  // (missions were laid through the valleys as they were in round 36, some of them close along a wall. So the walls may stand back from there as far as they like, and nowhere come forward by more than one square of the net: the old ones are worn as well, once)
  const base = V.h.slice(), hard = V.fix.slice(); yield* iced(true); const old = V.h.slice(), most = widest(V.h, N, 1, false, 1);
  for (let q = 0; q < 2; q++) { const g = old.slice(); for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const o = j * N + i, d = g[o] - (g[o + 1] + g[o - 1] + g[o + N] + g[o - N]) / 4; if (d > 44) old[o] -= 0.85 * (d - 44); } yield; }      // (but without its needles: a crest one square wide)
  V.h.set(base); V.fix.set(hard); yield; const T = yield* iced(false), h = V.h; for (let o = 0; o < h.length; o++) if (h[o] > most[o] + 4) h[o] = most[o] + 4; yield;
  // (about Nine Bells and Lantern Saddle, where one turns behind gliders between the walls, and from High Halt down to the Harp, where one comes round again and again for the Stairkeeper, it is round 36's land as it was, to the metre: with the walls a hundred
  // metres further back he who flies as low as the ground lets him came in lower, and met the far side twice as often. Many flights of tools/act5many.mjs, STRIKES=1, round 39)
  for (let j = 0, o = 0; j < N; j++) for (let i = 0; i < N; i++, o++) { const x = i * CELL - HALF, z = j * CELL - HALF, k = smooth(600, 0, Math.min(Math.max(-11000 - x, x + 2600, -8000 - z, z + 700), Math.max(-4500 - x, x - 900, -6200 - z, z + 1200), Math.max(-2200 - x, x - 5200, -14500 - z, z + 5200))); if (k > 0) h[o] = mix(h[o], old[o], k); } yield;
  const soft = (a, b, k) => { const d = Math.abs(a - b); return Math.min(a, b) - (d < k ? (k - d) * (k - d) / (4 * k) : 0); };
  // (a glacier's floor lies as high as the plan has it, and at the head of one it ended in the air: a blade of ice one square thick, six hundred metres down on its far side. What is beside a high floor and lies lower comes down from it as steep as ice and
  // rubble stand, and not all in one step. Round 38)
  { const v = new Float32Array(N * N).fill(-1e9), low = (o, p, d) => { const w = v[p] - d; if (w > v[o]) v[o] = w; }; for (let o = 0; o < v.length; o++) if (T.over[o] < 0 && h[o] > 2560) v[o] = h[o]; yield;
    for (let q = 0; q < 2; q++) { for (let j = 1; j < N - 1; j++) for (let i = 1, o = j * N + 1; i < N - 1; i++, o++) { const d = 52 + 26 * noise(i / 7, j / 7) + 14 * noise(i / 2.7 + 5, j / 2.7); low(o, o - 1, d); low(o, o - N, d); low(o, o - N - 1, 1.41 * d); low(o, o - N + 1, 1.41 * d); } yield;
      for (let j = N - 2; j > 0; j--) for (let i = N - 2, o = j * N + N - 2; i > 0; i--, o--) { const d = 52 + 26 * noise(i / 7, j / 7) + 14 * noise(i / 2.7 + 5, j / 2.7); low(o, o + 1, d); low(o, o + N, d); low(o, o + N + 1, 1.41 * d); low(o, o + N - 1, 1.41 * d); } yield; }
    for (let o = 0; o < v.length; o++) if (T.over[o] >= 0 && v[o] > h[o]) h[o] = v[o]; yield; }
  land = h; floors = new Uint8Array(FN * FN); for (let j = 0; j < FN; j++) for (let i = 0; i < FN; i++) floors[j * FN + i] = clamp(Math.round(128 + T.over[j * 2 * N + i * 2] / 12), 0, 255);
  // the world past the edge, with the same ice
  const f = W.h; horn(f, n0, RIM_CELL, MID); for (let o = 0; o < f.length; o++) if (T0.trough[o] < 9e4) f[o] = soft(f[o], T0.trough[o], 60); farther = f;
  // (kept as whole numbers from here on, half a metre and four metres a step: two and a half megabytes less for the whole flight, in the page and in every thread. Round 38)
  land = whole(land, 0.5); farther = whole(farther, 4); yield; yield* findOpens();
}
const whole = (a, step) => { const b = new Uint16Array(a.length); for (let i = 0; i < b.length; i++) b[i] = Math.round(a[i] / step); return b; };
const lists = empty => (empty ? [{ a: new Uint16Array(N * N) }, { a: new Uint16Array(FAR_N * FAR_N) }, { a: new Uint8Array(FN * FN) }, { a: new Uint8Array(OPENS * OPENS) }] : [{ a: land }, { a: farther }, { a: floors }, { a: opens }]);
function* take(l) { land = l[0].a; farther = l[1].a; floors = l[2].a; opens = l[3].a; }
// (in Node, a mission's stand-ins and the tests take the worn land out of its file at once: nobody waits ten seconds for it)
function fromDisk() {
  try { const fs = globalThis.process?.getBuiltinModule?.('fs'), zlib = globalThis.process?.getBuiltinModule?.('zlib'); if (!fs || typeof document !== 'undefined' || !WORN.peaks || globalThis.process.env.WEAR) return false;
    const all = new Uint8Array(zlib.inflateRawSync(fs.readFileSync(new URL('../../' + WORN.peaks, import.meta.url)))), l = lists(true); for (const _ of unpack(all, [{ a: new Uint16Array(RIM_N * RIM_N), step: RIM_STEP }, ...l])); land = l[0].a; farther = l[1].a; floors = l[2].a; opens = l[3].a; return true; } catch (e) { return false; }
}
const all = () => { if (land || fromDisk()) return; work ??= wearing(); while (!work.next().done); work = null; };
function* making() { if (!land && !fromDisk()) yield* (work ??= wearing()); if (!shoreM) yield* (laying ??= layRivers()); laying = work = null; }
export const Shape = { get ready() { return !!land; }, making: () => making(), build: all, gone() { land = farther = floors = work = segs = inSq = shoreM = blocks = level = runX = runZ = laying = opens = null; last.fill(NaN); }, lists, take };
export const LOOK = { get land() { if (!land) all(); return land; }, get far() { return farther; } };          // (in steps of half a metre, and of four)

// ---- the rivers: down the lowest of the valleys' floors. [x, z, half the width]; `run`: metres a second. How high each stands comes from the land itself (`bed`), and it never runs uphill
export const RIVERS = [
  { name: 'The Tread', run: 2.6, line: [[2700, -10700, 7], [2800, -9750, 9], [3440, -9050, 11], [3620, -8200, 13], [3370, -7150, 14], [2420, -6480, 14], [1250, -6540, 15], [480, -5350, 16], [120, -4200, 17], [-480, -3000, 18], [-780, -1500, 19], [-900, -100, 19], [-700, 1000, 20], [0, 2200, 20], [640, 3200, 21], [1200, 4300, 21], [1420, 5600, 21], [1540, 6900, 20], [1540, 8000, 19], [1180, 8900, 21], [420, 9900, 22], [-120, 10900, 23], [-760, 12100, 24], [-1720, 13250, 25], [-2580, 14250, 26], [-2790, 15260, 27], [-2860, 16300, 28], [-2620, 17500, 30], [-1900, 18500, 34], [-1600, 19400, 40], [-1300, 20700, 44], [200, 23500, 48]] },
  { name: 'The Anvil', run: 2.4, line: [[9850, -7500, 7], [9900, -6700, 9], [9880, -6000, 10], [9560, -4000, 11], [9250, -2400, 11], [9190, -1500, 12], [8980, -700, 13], [8900, -200, 14], [8940, 500, 15], [9000, 1200, 16], [9180, 2300, 16], [9400, 3200, 16], [9560, 4000, 16], [9620, 4900, 17], [9720, 5400, 17], [9800, 6000, 17], [9640, 6700, 17], [9300, 7500, 17], [8800, 8500, 17], [8480, 9500, 17], [8380, 10500, 18], [8330, 11100, 18], [7700, 12000, 17], [6800, 13300, 16], [6000, 14500, 17], [4600, 15500, 20], [2900, 16250, 22], [1200, 16800, 24], [-200, 17900, 26], [-1000, 18900, 28], [-1600, 19400, 30]] },
  { name: 'The Glen', run: 1.6, line: [[-9000, -6700, 7], [-9250, -5200, 9], [-9320, -3400, 10], [-9330, -2200, 10], [-9640, -1000, 11], [-9980, 400, 11], [-10330, 2300, 12], [-10380, 3400, 12], [-10800, 4900, 13], [-11300, 6500, 14], [-11560, 7700, 16], [-11850, 8900, 60], [-12020, 9700, 270], [-12060, 10250, 210]] },
  ...['east', 'west', 'north-west', 'south-west'].map((n, k) => { const L = COURSES.find(c => c.name === n).line.filter(p => Math.abs(p[1]) < 27000), top = L.reduce((a, p) => (p[2] > a[2] ? p : a)), at = L.indexOf(top), half = a => a.map((p, i) => [p[0] + p[3] * 0.45 * Math.sin(i * 1.9 + k), p[1], 9 + Math.min(14, i * 3)]); return [L.slice(0, at).reverse(), L.slice(at + 1)].filter(a => a.length > 2).map((a, i) => ({ name: `${n} ${i + 1}`, run: 2.2, line: half(a) })); }).flat(),
];
export const ICE = [[-6200, -10100, 3600, 2060], [9850, -9400, 2500, 1830], [-9600, -13000, 1900, 2300], [15400, -12400, 1700, 2220]];          // (glaciers lie on the floors within so far of these points, down to so high)

// how far it is to the nearest river's shore (over 0: in it), how high that river stands there, and which way it runs: every 40 m, laid when first asked, in a twentieth of a second
const RC = 40, RN = SIZE / RC + 2, NEAR = 260, SQ1 = 160, SN = SIZE / SQ1; const BN = (RN + 15) >> 4; let blocks = null, segs = null, inSq = null, shoreM = null, level = null, runX = null, runZ = null, laying = null;
function* layRivers() {
  const list = [], S1 = Array.from({ length: SN * SN }, () => null), s = new Float32Array(RN * RN).fill(-900), y = new Float32Array(RN * RN), a = new Float32Array(RN * RN), b = new Float32Array(RN * RN); yield;
  for (const R of RIVERS) {
    const P = through(R.line.map(p => [p[0], p[1], p[2], 0, 0, 0]), 40), n = P.length, h = new Float32Array(n); let low = 1e9;
    for (let i = 0; i < n; i++) { const p = P[i], k = Math.min(1, i / 12, (n - 1 - i) / 12) * calmAt(p[0], p[1]), q = P[Math.min(n - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, w = k * (p[2] > 50 ? 0 : 46 * noise(i / 14 + p[2] * 0.01, 3.7) + 20 * noise(i / 5.5, 9.2)); p[6] = p[0] - (q[1] - p[1]) / l * w; p[7] = p[1] + (q[0] - p[0]) / l * w; }
    yield; for (let i = 0; i < n; i++) { if (i % 120 === 119) yield; const p = P[i], g = Math.abs(p[6]) > HALF || Math.abs(p[7]) > HALF ? low : padded(p[6], p[7], at4(p[6], p[7])); low = Math.min(low, g - 3.2); h[i] = low; }
    for (let r = 0; r < 6; r++) for (let i = 1; i < n - 1; i++) h[i] = Math.min(h[i - 1], (h[i - 1] + 2 * h[i] + h[i + 1]) / 4);
    yield;
    // (and every stretch by itself, with the squares of 160 m it is near: a river is narrower than the points are apart, so whoever wants its shore to the metre asks the line itself)
    for (let i = 1; i < n; i++) { const p = P[i - 1], q = P[i], id = list.length / 8, G = 105 + Math.max(p[2], q[2]); list.push(p[6], p[7], q[6], q[7], p[2], q[2], h[i - 1], h[i]); for (let j = Math.max(0, Math.floor((Math.min(p[7], q[7]) - G + HALF) / SQ1)); j <= Math.min(SN - 1, (Math.max(p[7], q[7]) + G + HALF) / SQ1); j++) for (let k = Math.max(0, Math.floor((Math.min(p[6], q[6]) - G + HALF) / SQ1)); k <= Math.min(SN - 1, (Math.max(p[6], q[6]) + G + HALF) / SQ1); k++) (S1[j * SN + k] ??= []).push(id); }
    for (let i = 1; i < n; i++) {
      if (i % 16 === 0) yield; const p = P[i - 1], q = P[i], dx = q[6] - p[6], dz = q[7] - p[7], ll = dx * dx + dz * dz || 1, l = Math.sqrt(ll), G = NEAR + Math.max(p[2], q[2]);
      const i0 = Math.max(0, Math.ceil((Math.min(p[6], q[6]) - G + HALF) / RC)), i1 = Math.min(RN - 1, (Math.max(p[6], q[6]) + G + HALF) / RC), j0 = Math.max(0, Math.ceil((Math.min(p[7], q[7]) - G + HALF) / RC)), j1 = Math.min(RN - 1, (Math.max(p[7], q[7]) + G + HALF) / RC);
      for (let j = j0; j <= j1; j++) for (let k = i0; k <= i1; k++) { const x = k * RC - HALF - p[6], z = j * RC - HALF - p[7], t = clamp((x * dx + z * dz) / ll, 0, 1), e = x - dx * t, f = z - dz * t, d = p[2] + (q[2] - p[2]) * t - Math.sqrt(e * e + f * f), o = j * RN + k; if (d > s[o]) { s[o] = d; y[o] = h[i - 1] + (h[i] - h[i - 1]) * t; a[o] = dx / l; b[o] = dz / l; } }
    }
  }
  // (kept as whole numbers, a thirty-second and a sixteenth of a metre a step, and the way it runs in 127ths: sixteen megabytes of them were kept by the page for the whole flight, and are six)
  const S = new Int16Array(RN * RN); for (let o = 0; o < s.length; o++) { S[o] = Math.round(clamp(s[o], -900, 1000) * 32); if (o % 30000 === 29999) yield; }
  // (how high it stands and which way it runs only in squares of sixteen by sixteen that have one near, some hundreds of four thousand: four megabytes were nearly all noughts)
  let many = 0; blocks = new Int16Array(BN * BN).fill(-1); for (let o = 0; o < s.length; o++) if (s[o] > -899) { const q = ((o / RN | 0) >> 4) * BN + ((o % RN) >> 4); if (blocks[q] < 0) blocks[q] = many++; } yield;
  const Y = new Uint16Array(many * 256), A = new Int8Array(many * 256), B = new Int8Array(many * 256); for (let j = 0, o = 0; j < RN; j++) { for (let i = 0; i < RN; i++, o++) { const q = blocks[(j >> 4) * BN + (i >> 4)]; if (q < 0) continue; const t = q * 256 + ((j & 15) << 4) + (i & 15); Y[t] = Math.round(clamp(y[o], 0, 4095) * 16); A[t] = Math.round(a[o] * 127); B[t] = Math.round(b[o] * 127); } if (j % 64 === 63) yield; }
  segs = Float64Array.from(list); inSq = S1; level = Y; runX = A; runZ = B; shoreM = S;
}
// the nearest stretch of river to a place: N1.s metres to its shore (over 0: in the water), y how high it stands there, dx dz the way to its middle, half its width there. False if it is farther than a hundred metres
const N1 = { s: -900, y: 0, dx: 0, dz: 0, half: 0 };
function toRiver(x, z) {
  const l = inSq[clamp(Math.floor((z + HALF) / SQ1), 0, SN - 1) * SN + clamp(Math.floor((x + HALF) / SQ1), 0, SN - 1)]; N1.s = -900; if (l === null) return false; let best = -900;
  for (let i = 0; i < l.length; i++) { const o = l[i] * 8, ax = segs[o], az = segs[o + 1], ex = segs[o + 2] - ax, ez = segs[o + 3] - az, px = x - ax, pz = z - az; let t = (px * ex + pz * ez) / (ex * ex + ez * ez || 1); t = t < 0 ? 0 : t > 1 ? 1 : t; const dx = ex * t - px, dz = ez * t - pz, w = segs[o + 4] + (segs[o + 5] - segs[o + 4]) * t, s = w - Math.sqrt(dx * dx + dz * dz); if (s > best) { best = s; N1.dx = dx; N1.dz = dz; N1.half = w; N1.y = segs[o + 6] + (segs[o + 7] - segs[o + 6]) * t; } }
  // (its banks go in and out a little, a lake's a good deal)
  if (best > -100) { const k = (N1.half > 45 ? 58 : 5) * noise(x / 210 + 5, z / 210) + (N1.half > 45 ? 20 : 3.5) * noise(x / 64, z / 64 + 9); N1.half += k; best += k; }
  N1.s = best; return best > -100;
}
// ...for the land's shader (land.js, streamWay): the way to its middle and half its width; false: none near
export function stream(x, z, out) { if (!land) all(); if (!shoreM) rivers(); if (!toRiver(x, z)) return false; out[0] = N1.dx; out[1] = N1.dz; out[2] = N1.half; return true; }
const rivers = () => { if (shoreM) return; laying ??= layRivers(); while (!laying.next().done); laying = null; };
const at2 = (A, n, c, x, z) => { const u = clamp((x + HALF) / c, 0, n - 1.001), v = clamp((z + HALF) / c, 0, n - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * n + i; return (A[o] * (1 - a) + A[o + 1] * a) * (1 - b) + (A[o + n] * (1 - a) + A[o + n + 1] * a) * b; };

const cellOf = (A, i, j) => { const q = blocks[(j >> 4) * BN + (i >> 4)]; return q < 0 ? 0 : A[q * 256 + ((j & 15) << 4) + (i & 15)]; };
const near2 = (A, x, z) => { const u = clamp((x + HALF) / RC, 0, RN - 1.001), v = clamp((z + HALF) / RC, 0, RN - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j; return (cellOf(A, i, j) * (1 - a) + cellOf(A, i + 1, j) * a) * (1 - b) + (cellOf(A, i, j + 1) * (1 - a) + cellOf(A, i + 1, j + 1) * a) * b; };

// ---- and point by point
const G = { slope: 0 };
const at4 = (x, z) => {
  const u = clamp((x + HALF) / CELL, 0, N - 1), v = clamp((z + HALF) / CELL, 0, N - 1), i = Math.min(N - 2, u | 0), j = Math.min(N - 2, v | 0), a = u - i, b = v - j, o = j * N + i;
  { const p = land[o], q = land[o + 1], r = land[o + N], s = land[o + N + 1], e = (q - p + s - r) / (4 * CELL), f = (r - p + s - q) / (4 * CELL); G.slope = Math.sqrt(e * e + f * f); }
  if (a === 0 && b === 0) return 0.5 * land[o];
  const i0 = i > 0 ? -1 : 0, i3 = i < N - 2 ? 2 : 1, j0 = j > 0 ? -N : 0, j3 = j < N - 2 ? 2 * N : N;
  const w0 = ((-0.5 * a + 1) * a - 0.5) * a, w1 = (1.5 * a - 2.5) * a * a + 1, w2 = ((-1.5 * a + 2) * a + 0.5) * a, w3 = (0.5 * a - 0.5) * a * a;
  const row = q => 0.5 * (w0 * land[q + i0] + w1 * land[q] + w2 * land[q + 1] + w3 * land[q + i3]); if (b === 0) return row(o);
  return (((-0.5 * b + 1) * b - 0.5) * b) * row(o + j0) + ((1.5 * b - 2.5) * b * b + 1) * row(o) + (((-1.5 * b + 2) * b + 0.5) * b) * row(o + N) + ((0.5 * b - 0.5) * b * b) * row(o + j3);
};
// beds of hard and soft rock: a wall goes up in steps, sheer and then a ledge where snow lies and firs stand; and what frost has broken out of it
function ledged(x, z, h) {
  const k = smooth(0.75, 1.5, G.slope); let y = h; const c = G.slope > 0.35 ? calmAt(x, z) : 0;
  if (k > 0 && c > 0) { const T = 118, p = (h + 520 * noise(x / 4100 + 2, z / 4100) + 95 * noise(x / 640, z / 640 + 1) + 30 * noise(x / 170, z / 170 + 7)) / T, f = p - Math.floor(p); y += c * k * T * (0.12 + 0.78 * smooth(-0.15, 0.4, noise(x / 760 + 4, z / 760) + 0.5 * noise(x / 210, z / 210 + 6))) * (f * f * (3 - 2 * f) - f) * 0.95; }
  if (c > 0) { const m = c * smooth(0.35, 1.2, G.slope); y += m * (21 * noise(x / 118, z / 118 + 8) + 14 * noise(x / 53 + 3, z / 53)); }
  else if (G.slope < 0.2) y += (1 - G.slope * 5) * (6 * noise(x / 420, z / 420 + 3) + 2.5 * noise(x / 130 + 1, z / 130));
  return y;
}
// level ground for what people have built (LEVEL: a middle, a turn, half its length and width, and how far it takes to give way)
const pads = LEVEL.filter(q => !/^Underledge, terrace/.test(q.name)).map(q => ({ ...q, c: Math.cos(q.a), s: Math.sin(q.a), far: (Math.hypot(q.half[0], q.half[1]) + q.soft + 30) ** 2 })), padNear = new Map(), PQ = 1280;
for (const q of pads) { const R = Math.sqrt(q.far); for (let j = Math.floor((q.z - R) / PQ); j <= (q.z + R) / PQ; j++) for (let i = Math.floor((q.x - R) / PQ); i <= (q.x + R) / PQ; i++) { const k = j * 1000 + i; if (!padNear.has(k)) padNear.set(k, []); padNear.get(k).push(q); } }
const L0 = LEDGE, HEAD = BELLS.r + 6;
function padded(x, z, h) {
  // Underledge: a shelf in the west wall that slopes a little, open to the valley, sheer rock behind it
  if (x > -2420 && x < -1900 && z > L0.z - 420 && z < L0.z + 420) {
    const along = smooth(L0.long / 2 + 135, L0.long / 2 + 40, Math.abs(z - L0.z) + 52 * noise(x / 120, z / 120) + 18 * noise(x / 45, z / 45)), t = (-2208 - x) / 118; let y = t < 0 ? mix(1085, 882, clamp(-t * 118 / 272, 0, 1)) : t < 1 ? 1085 + 60 * t : 1145 + (x + 2326 < 0 ? (-2326 - x) * 7 : 0); if (y < h) h = mix(h, y, along); else if (t >= -0.1 && t <= 1.05) h = mix(h, y, along);
  }
  const list = padNear.get(Math.floor(z / PQ) * 1000 + Math.floor(x / PQ));
  if (list) for (let i = 0; i < list.length; i++) { const q = list[i], dx = x - q.x, dz = z - q.z; if (dx * dx + dz * dz > q.far) continue; const u = Math.abs(dx * q.c + dz * q.s) - q.half[0], v = Math.abs(dz * q.c - dx * q.s) - q.half[1], d = u > 0 && v > 0 ? Math.sqrt(u * u + v * v) : u > v ? u : v; if (d < q.soft + 14) h = mix(q.y, h, smooth(14, q.soft + 14, d)); }
  // Ironside: its quarry goes into the western wall in benches
  if (x < IRON.benches.x + 10 && x > -11560 && z > 2880 && z < 3520) { const B = IRON.benches, k = smooth(320, 250, Math.abs(z - 3200)), n = clamp(Math.ceil((B.x - x) / B.deep), 0, B.n), y = 1000 + n * B.step + (n === B.n ? Math.max(0, B.x - B.n * B.deep - x) * 2.6 : 0); if (y < h) h = mix(h, y, k); else if (n > 0) h = mix(h, y, k * smooth(-11420, -11300, x)); }
  // Nine Bells: a pillar that the ice has left standing
  { const dx = x - BELLS.x, dz = z - BELLS.z, d2 = dx * dx + dz * dz; if (d2 < 160000) { const d = Math.sqrt(d2), n = noise(x / 90 + 2, z / 90), e = d - HEAD, y = e < 4 ? BELLS.top : e < 74 ? BELLS.top - (e - 4) * 5.8 - 26 * n * smooth(4, 40, e) : BELLS.top - 406 - (e - 74) * 2.1 - 26 * n + 0.0024 * (e - 74) * (e - 74) + 22 * noise(x / 60, z / 60 + 4); if (y > h) h = y; } }
  return h;
}
// the line's bed, as RAIL's LINE.ground asks for it, but in rock as rock is cut: steep walls beside it above and below, no plane that runs up a mountain; and over a tunnel a nose of rock, not a block
const _b = {}, NINE = LINE.kinds.find(k => k.id === 'nine'), HARP = LINE.kinds.find(k => k.id === 'harp');
const steeper = e => (e > 46 ? 15.84 + 2.64 * (e - 46) : e > 34 ? (e - 34) * (e - 34) * 0.11 : 0);      // (no cutting runs up a mountain for ever; but one that grew steeper and steeper stood six hundred metres high in two squares, and its edge on the sky was a comb: round 38)
// (every slope begins softly: a corner between level ground and a wall is the teeth of a saw in a net of twenty metres)
const goesUp = e => (e < 30 ? e * e * 0.055 : 49.5 + (e - 30) * 3.3), goesDown = e => (e < 20 ? e * e * 0.0575 : 23 + (e - 20) * 2.3);
function onLine(x, z, h) {
  const b = LINE.beside(x, z, 0, _b); if (!b) return h; const s = b.s, side = b.side, y = b.y, n = noise(x / 74, z / 74 + 11), d = Math.abs(side); if (d > 560 && !(side > 0 && s > 31640 && s < 33000)) return h; const k = LINE.kind(s), bed = y - (k.kind === 'tunnel' ? 3.6 : 1.6); let flat = k.kind === 'station' ? (k.id === 'halt' ? 100 : 160) : k.kind === 'shed' ? 60 : 42;
  // (the lower mouth of the great Bore stands in an open wall: on the valley's side of the line, before it, the spur is gone, so that somebody can fly at it out of the valley, and see what comes out of it: BORE)
  if (side > 0 && s > 31640 && s < 33000) { const k = clamp((s - 31640) / 160, 0, 1), up = Math.max(0, s - 32640), open = bed - Math.max(0, side - 62) * (0.42 + 0.16 * n) + up * 2.6 + (up > 0 ? Math.max(0, 300 - side) * 5 : 0) + (1 - k) * 700 + Math.max(0, side - 610) * 9; if (open < h) h = open; if (up === 0 && side > 62 && k === 1 || d > 560) return h; }
  // (before a mouth as wide as the tunnel, for him who flies in; the rock begins 26 m inside it, behind the portal's face: RAIL)
  for (let i = 0; i < TUNNELS.length; i++) { const t = TUNNELS[i], e = Math.max(t.from + 26 - s, s - t.to + 26); if (e > 0 && e < 330) flat = Math.max(flat, 42 + (t.w / 2 - 32) * clamp((330 - e) / 130, 0, 1)); }
  if (k.kind === 'tunnel') {
    const t = LINE.tunnelAt(s), deep = Math.min(s - t.from, t.to - s), w = t.w / 2 + 30 + (t.hall && s > t.hall.from - 40 && s < t.hall.to + 40 && side > 0 ? t.hall.deep : 0), e = Math.max(0, d - w + 22 * n * smooth(0, 60, deep));
    // (over the first hundred metres the hill climbs in one even slope behind the portal's roof: in a step of the grid its edges would be seen from inside, across the opening: RAIL, whose stone block covers it)
    if (deep >= 26) { const most = t.h + 26 + Math.min(deep, 160) * 0.35 + 16 * n, up = (deep - 26) * 2.1 - 4; return Math.min(Math.max(h, y + Math.min(up, most) - e * 1.9), y + up + Math.max(0, d - w) * 1.75 + steeper(d - w)); }
  }
  if (k === NINE) { const e = Math.min(s - k.from, k.to - s), low = bed - Math.min(112, 6 + Math.max(0, e - 8) * 1.5); return Math.min(h, low + Math.max(0, side - 54 + 14 * n) * (1.15 + 0.4 * noise(x / 160, z / 160)) + steeper(side - 170)); }
  if (k === HARP) { const e = Math.min(s - k.from, k.to - s), low = bed - Math.min(60, 6 + Math.max(0, e - 8) * 2.5); return Math.min(h, low + goesUp(Math.max(0, d - 78 + 16 * n)) * 0.75 + steeper(d - 86)); }
  const e = Math.max(0, d - flat); if (side < 0 && s > 1700 && s < 20300) return clamp(h, bed - goesDown(e), bed - Math.min(e, 220) * (0.26 + 0.10 * n) + Math.max(0, e - 260) * 3);          // (up the east wall it is a shelf, open to the valley: one sees the trains from there. CLIMB)
  let most = bed + goesUp(Math.max(0, e + Math.min(e, 30) * 0.5 * n)) * (1 + 0.25 * n) + steeper(e); const o = h > bed ? opened(s, side) : 0; if (o > 0) most = mix(most, Math.min(most, bed - Math.min(e, 220) * (0.26 + 0.10 * n) + Math.max(0, e - 260) * 3), o); return clamp(h, bed - goesDown(e), most);
}
// Where the line is cut through the side of a mountain, what was left standing between it and the open valley was a fin of rock, one square thick, three hundred metres high and with teeth along its top. There is none now: the line runs on a shelf there, as it does
// up the east wall, and one sees the trains (round 38). Asked once, every twenty metres of the line to either hand: does the land come up beside it and is gone again within so many metres?
function* findOpens() {
  const n = Math.ceil(LINE.length / OPEN) + 1, raw = new Float32Array(n * 2), out = new Uint8Array(OPENS * OPENS), q = {};
  for (let i = 0; i < n; i++) {
    if (i % 24 === 23) yield; const s = Math.min(i * OPEN, LINE.length), k = LINE.kind(s); if (k.kind !== 'ground') continue; const bed = LINE.at(s, q).y; if (Math.abs(q.x) > HALF - 700 || Math.abs(q.z) > HALF - 700) continue;
    for (let w = 0; w < 2; w++) { let up = 0; for (let d = 60; d <= 300; d += 24) { LINE.place(s, w ? d : -d, 0, q); const h = padded(q.x, q.z, ledged(q.x, q.z, at4(q.x, q.z))) - bed; if (h > 10) up = 1; if (h < -24) { raw[i * 2 + w] = up; break; } } }
  }
  yield; const reach = 9; for (let i = 0; i < n; i++) { let far = 1; for (const t of TUNNELS) { const s = i * OPEN, e = Math.max(t.from - s, s - t.to); far = Math.min(far, smooth(70, 230, e)); } for (let w = 0; w < 2; w++) { let m = 0; for (let j = Math.max(0, i - 2 * reach); j <= Math.min(n - 1, i + 2 * reach); j++) { let one = 0; for (let k = Math.max(0, j - 5); k <= Math.min(n - 1, j + 5) && !one; k++) one = raw[k * 2 + w]; if (one) m += Math.max(0, 1 - Math.abs(j - i) / reach); } out[i * 2 + w] = Math.round(250 * far * smooth(0.1, 0.9, m / reach)); } if (i % 200 === 199) yield; }
  opens = out;
}
const opened = (s, side) => { const u = Math.max(0, s / OPEN), i = u | 0, w = side > 0 ? 1 : 0; return (opens[i * 2 + w] * (1 - u + i) + opens[i * 2 + 2 + w] * (u - i)) / 250; };
const last = new Float64Array(4).fill(NaN);
export const before = (x, z) => { height(x, z); return last[3]; };          // (the land without the line, for the tests)
export function height(x, z) {
  if (x === last[0] && z === last[1]) return last[2]; if (!land) all(); if (!shoreM) rivers();
  let h = padded(x, z, ledged(x, z, at4(x, z)));
  // (a river lies three metres under its banks, and what stands beside it comes down to it)
  let s = at2(shoreM, RN, RC, x, z) / 32; if (s > -NEAR + 60) { let y = near2(level, x, z) / 16; if (s > -80 && toRiver(x, z)) { s = N1.s; y = N1.y; } if (s > 0) h = y; else { const d = -s; h = clamp(h, y + Math.min(2.6, d * 0.2), y + 2.6 + d * 0.16 + Math.max(0, d - 60) * 0.6); if (d > 150) h = h; } }
  last[3] = h; h = onLine(x, z, h);
  last[0] = x; last[1] = z; return last[2] = h;
}
export const far = (x, z) => { if (!farther) all(); const M = FAR_N - 1; return 4 * farther[(Math.round((z + MID) / RIM_CELL) & M) * FAR_N + (Math.round((x + MID) / RIM_CELL) & M)]; };
// ---- water that is not the sea: metres to the nearest river's shore (over 0: in it), which way it runs, how white it is. The lakes are STEPS': they lie over the land
const lakeIn = (x, z) => { for (let i = 0; i < LAKES.length; i++) { const L = LAKES[i], b = L.box; if (x > b[0] && x < b[2] && z > b[1] && z < b[3] && L.inside(x, z)) return L; } return null; };
export function water(x, z, o) {
  if (!land) all(); if (!shoreM) rivers(); let s = at2(shoreM, RN, RC, x, z) / 32; if (s > -80 && toRiver(x, z)) s = N1.s; o.white = 0; o.east = o.south = 0; if (s < -40) return s;
  const L = lakeIn(x, z); if (L && height(x, z) < L.level + 1) return -128;
  const e = o.east = near2(runX, x, z) / 127, f = o.south = near2(runZ, x, z) / 127, fall = (near2(level, x - e * 60, z - f * 60) - near2(level, x + e * 60, z + f * 60)) / 1920, v = 1.4 + clamp(fall * 40, 0, 5); o.east *= v; o.south *= v; o.white = smooth(0.030, 0.11, fall + 0.02 * noise(x / 70, z / 70)) * (0.22 + 0.78 * smooth(-0.12, 0.30, noise(x / 190 + 8, z / 190))); return s;      // (rapids, and still reaches between them: white from end to end a river was gravel)
}
export const shore = (x, z) => { if (!land) all(); if (!shoreM) rivers(); const L = lakeIn(x, z); if (L) { const d = L.level - height(x, z); if (d > -30) return clamp(d * 1.2, -60, 127); } const s = at2(shoreM, RN, RC, x, z) / 32; return s > -80 && toRiver(x, z) ? N1.s : s; };
// how far past the floor of a valley (metres; under 0: on it)
export const over = (x, z) => (at2(floors, FN, FC, x, z) - 128) * 12;
export const ice = (x, z) => { for (let i = 0; i < ICE.length; i++) { const g = ICE[i], dx = x - g[0], dz = z - g[1]; if (dx * dx + dz * dz < g[2] * g[2]) { const o = over(x, z), h = height(x, z); return smooth(70, -50, o + 60 * noise(x / 260, z / 260)) * smooth(g[3] - 40, g[3] + 60, h) * smooth(g[2], g[2] * 0.85, Math.sqrt(dx * dx + dz * dz)); } } return 0; };
// where no wood may grow: the line, the towns, the dams, the bed of a lake
export const bare = (x, z) => {
  let k = LINE.bare(x, z);          // (the bed, and before the mouths as wide as the cutting is: RAIL)
  const list = padNear.get(Math.floor(z / PQ) * 1000 + Math.floor(x / PQ)); if (list) for (const q of list) { const dx = x - q.x, dz = z - q.z, d = Math.max(Math.abs(dx * q.c + dz * q.s) - q.half[0], Math.abs(dz * q.c - dx * q.s) - q.half[1]); k = Math.max(k, smooth(40, 0, d)); }
  if (x > -2420 && x < -1960 && Math.abs(z - L0.z) < 400) {      // (the shelf of Underledge: open where the houses stand; below and beside them the wood comes in tongues, and was cut off by a ruler)
    const a = Math.abs(z - L0.z), n = noise(z / 74 + 3, x / 74), m = noise(z / 23, x / 23 + 7); k = Math.max(k, x < -2150 && a < 300 ? 1 : smooth(14, -14, Math.max(x + 2035 + 85 * n, a - 318 - 80 * n) + 16 * m)); } if (Math.hypot(x - BELLS.x, z - BELLS.z) < 200) k = 1; if (x < -10900 && x > -11500 && Math.abs(z - 3200) < 330) k = 1;
  for (const D of DAMS) if (Math.abs(x - D.x) < D.half + 40 && Math.abs(z - D.z) < 170) k = 1; const L = lakeIn(x, z); if (L && height(x, z) < L.level + 6) k = 1; return k;
};
