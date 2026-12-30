// Where fire runs in Smokeholm (act 6) and where its land lies: plain numbers for the wearing of the land (fire-wear.js), the picture of the lava (fire-lava.js), the missions, the smoke. Nothing imported but numbers. Metres from the country's
// middle, x to the east, z to the south.
import { WORKS, spotAt, ROWS } from './fire-things-plan.js';

export const SMOKE = { x: -3800, z: -7600, top: 2100, crater: 350, floor: 1840, lake: 215 }, THUMB = { x: -6400, z: -6600, top: 1180, crater: 275, floor: 1055 };
export const HEARTH = { x: 5600, z: -6200, inner: 1600, floor: 60, ring: [500, 1000], level: 57 };
export const KILN = { x: 14500, z: -3500, top: 640, inner: 580 }, BASINS = { x: -14500, z: -12000, r: 1500, top: 90 }, SISTERS = [{ x: 3000, z: -17200, top: 380, r: 1050 }, { x: 6200, z: -17900, top: 290, r: 820 }], NEWBORN = { x: 11500, z: 10800, r: 650, top: 190, bank: -9, far: 1500 };
const toBack = i => { const p = spotAt(WORKS[i], -302, -20); return [p.x, p.z]; };
// (a river winds: between two points of the plan its bed swings to one side and the other, and is wider here and narrower there; at the points themselves it is where the plan says)
const wound = (P, much = 34) => { const out = []; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)], l = Math.hypot(c[0] - b[0], c[1] - b[1]), n = l < 260 ? 1 : Math.round(l / 85), side = [-(c[1] - b[1]) / l, (c[0] - b[0]) / l];
  for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t, on = Math.sin(Math.PI * t), s = i * 2.3 + b[0] * 0.013, off = n > 1 ? much * Math.min(1, l / 700) * on * (Math.sin(t * 6.3 + s) + 0.6 * Math.sin(t * 13.1 + s * 2.1)) : 0, q = m => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t2 + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t3), line = m => b[m] + (c[m] - b[m]) * t;
    out.push([(n > 1 ? 0.6 * q(0) + 0.4 * line(0) : b[0]) + side[0] * off, (n > 1 ? 0.6 * q(1) + 0.4 * line(1) : b[1]) + side[1] * off, line(2) * (1 + 0.22 * on * Math.sin(t * 9.7 + s * 1.7)), line(3)]); } } out.push(P.at(-1)); return out; };
// ---- the rivers: [x, z, half its width, height of its bed]. `open`: how much of it runs as the act begins (0: a dry black bed), `hot`: how fresh it is (1 white-yellow at its middle, 0.3 crusted over), `run`: metres a second
export const LAVA = [
  { name: 'burn', open: 1, hot: 1, run: 9, line: [[-2700, -5680, 16, 925], [-2600, -5600, 24, 900], [-2050, -5180, 24, 806], [-1620, -4800, 27, 716], [-1500, -4700, 30, 700], [-1440, -4612, 34, 582], [-1150, -4290, 28, 505], [-800, -3900, 27, 430], [-250, -3300, 26, 340], [300, -2700, 30, 260], [620, -2200, 27, 219], [900, -1700, 30, 180], [1330, -1150, 28, 141], [1700, -600, 32, 105], [2030, 60, 31, 70], [2200, 700, 35, 40], [2420, 1400, 42, 14], [2600, 1900, 62, 1], [2670, 2090, 95, -2]] },
  { name: 'one', open: 0, hot: 1, run: 7, line: [[300, -2700, 22, 260], [560, -2850, 20, 254], [800, -2905, 20, 248], [...toBack(0), 20, 241]] },
  { name: 'two', open: 0, hot: 1, run: 7, line: [[900, -1700, 22, 180], [1200, -1700, 20, 175], [1500, -1790, 20, 169], [...toBack(1), 20, 163]] },
  { name: 'three', open: 0, hot: 1, run: 7, line: [[1700, -600, 22, 105], [2050, -590, 20, 101], [2400, -650, 20, 96], [...toBack(2), 20, 91]] },
  // (the wrong way: over the west bank, toward the Rows)
  { name: 'rows1', open: 0, hot: 0.9, run: 6, line: [[300, -2700, 20, 260], [40, -2540, 20, 240], [-170, -2280, 22, 214], [-330, -1990, 24, 182], [-450, -1760, 30, 154]] },
  { name: 'rows2', open: 0, hot: 0.9, run: 6, line: [[900, -1700, 20, 180], [620, -1560, 20, 172], [330, -1540, 22, 164], [20, -1440, 24, 157], [-230, -1340, 30, 152]] },
  // the stream that leaves the Hearth by the Grate, east of the road
  { name: 'grate', open: 1, hot: 0.8, run: 5, line: [[5590, -5230, 26, 57], [5585, -4800, 21, 56], [5600, -4350, 20, 53], [5700, -3700, 20, 47], [6150, -2700, 20, 38], [6800, -1500, 22, 26], [7250, -300, 24, 14], [7480, 600, 34, 5], [7600, 1050, 70, -1]] },
  // five tongues that came down over the Cinders and cross Black Strand into the sea, one between every two of the batteries
  { name: 'tongue1', open: 1, hot: 0.62, run: 2.5, line: [[-9150, -560, 16, 58], [-9330, -60, 24, 44], [-9420, 500, 32, 26], [-9490, 900, 46, 10], [-9530, 1240, 72, 1], [-9540, 1420, 96, -3]] },
  { name: 'tongue2', open: 1, hot: 0.7, run: 3, line: [[-7850, -300, 16, 60], [-7990, 250, 26, 44], [-8190, 760, 36, 25], [-8260, 1160, 52, 9], [-8290, 1480, 80, 1], [-8300, 1660, 105, -3]] },
  { name: 'tongue3', open: 1, hot: 0.6, run: 2.5, line: [[-6700, -500, 15, 66], [-6880, 100, 24, 48], [-6960, 760, 30, 28], [-7040, 1290, 44, 10], [-7050, 1700, 72, 1], [-7060, 1890, 95, -3]] },
  { name: 'tongue4', open: 1, hot: 0.7, run: 3, line: [[-5380, 200, 16, 62], [-5490, 600, 24, 47], [-5600, 990, 32, 31], [-5710, 1560, 48, 10], [-5770, 1960, 76, 1], [-5800, 2190, 100, -3]] },
  { name: 'tongue5', open: 1, hot: 0.62, run: 2.5, line: [[-4080, 480, 15, 64], [-4300, 1010, 24, 46], [-4430, 1500, 32, 27], [-4510, 1980, 46, 9], [-4540, 2280, 74, 1], [-4550, 2460, 96, -3]] },
];
for (const L of LAVA) L.line = wound(L.line, L.name === 'burn' ? 46 : L.name === 'grate' ? 60 : L.name.startsWith('tongue') ? 30 : 16);
// ---- small red veins down the mountain's flanks: which way (radians, 0 east, turning to the south), from and to how far from its middle, half their width. (The gully they run in is worn with them)
export const VEINS = [[0.98, 372, 1900, 9], [0.62, 380, 1150, 7], [1.62, 372, 1500, 8], [2.32, 380, 1000, 7], [-0.35, 372, 1650, 8], [-1.3, 380, 1250, 7], [3.05, 378, 1700, 8], [-2.2, 380, 900, 7]].map(([a, r0, r1, w], i) => {
  const line = []; for (let r = r0; r < r1; r += 60) { const t = a + 0.055 * Math.sin(r / 190 + i * 2.1) + 0.035 * Math.sin(r / 83 + i), k = (r - r0) / (r1 - r0); line.push([SMOKE.x + Math.cos(t) * r, SMOKE.z + Math.sin(t) * r, w * (1 - 0.35 * k), null]); } return { name: 'vein' + (i + 1), open: 1, hot: 0.95 - 0.1 * (i % 3), run: 12, line, vein: true }; });
// ---- the crack over the Cinders: [x, z], from the west; it is dark until mission 57 opens it (`lava.set('seam', k)`)
export const SEAM = [[-10600, -4300], [-10180, -4060], [-9850, -3790], [-9300, -3500], [-8800, -3130], [-8250, -2800], [-7900, -2490], [-7430, -2260], [-7000, -2000], [-6540, -1640], [-5900, -1300]];
export const SEAM_LAVA = { name: 'seam', open: 0, hot: 1, run: 0, line: SEAM.map(p => [p[0], p[1], 11, null]) };
// ---- the Newborn: how much of it there is (0 the bank under pale water, 1 the whole island). `newborn.set(k)` on game.scenery; the land's shader and whoever asks for a height take the same sum
export const BORN = { value: { x: NEWBORN.x, y: NEWBORN.z, z: NEWBORN.far, w: 0 } };      // (a uniform as it stands: place, how far, k)
export const newborn = { get k() { return BORN.value.w; }, set(k) { BORN.value.w = Math.min(1, Math.max(0, k)); }, x: NEWBORN.x, z: NEWBORN.z, r: NEWBORN.r, top: NEWBORN.top, bank: NEWBORN.bank };
export function grown(x, z, h) { const B = BORN.value; if (B.w >= 1 || h <= NEWBORN.bank) return h; const dx = x - B.x, dz = z - B.y; return dx * dx + dz * dz > B.z * B.z ? h : NEWBORN.bank + (h - NEWBORN.bank) * B.w; }
export const ALL = [...LAVA, ...VEINS, SEAM_LAVA];

// ---- the coast of Holm, round by the north; [x, z, how much it frays: 1 cliffs of lava, 0 a beach]
export const COAST = [[-11300, 300, 0.5], [-11500, -1200, 1], [-11050, -3000, 1], [-11450, -4600, 1], [-10750, -6200, 1], [-9900, -7700, 1], [-9450, -9500, 1], [-8300, -11700, 1], [-5600, -13250, 1], [-2500, -13450, 1], [-300, -12350, 1], [1800, -11750, 1], [4300, -11250, 1], [6600, -10600, 1], [8300, -9050, 1], [9500, -7000, 1], [9800, -4800, 1], [9050, -2800, 1], [8700, -900, 1], [8000, 500, 1], [7300, 1080, 0.5], [6300, 1500, 1], [5500, 2100, 0.3], [5080, 2150, 0], [4600, 2150, 0], [4120, 2150, 0], [3700, 2030, 0.3], [3150, 1960, 0.5], [2600, 1940, 0.3], [2000, 2080, 0.6], [1300, 2650, 1], [200, 2950, 1], [-900, 2800, 1], [-1600, 2900, 0.7], [-2130, 3010, 0.2], [-2170, 3225, 0.1], [-2430, 3225, 0.1], [-2480, 3010, 0.2], [-2900, 2800, 0.2],
  [-3200, 2700, 0], [-4100, 2470, 0], [-5000, 2230, 0], [-6000, 1950, 0], [-7000, 1720, 0], [-8000, 1500, 0], [-9000, 1300, 0], [-9800, 1100, 0], [-10500, 900, 0]];
export const STRAND = COAST.slice(-9).concat();      // (from the Staves to the west)
export const LAMB = [[-14700, 10300, 1], [-13900, 9500, 1], [-12600, 9450, 1], [-11200, 9800, 1], [-10250, 10700, 1], [-10050, 11800, 1], [-10700, 12800, 0.8], [-11500, 13250, 0.6], [-11800, 13180, 0], [-11880, 12985, 0], [-12150, 12950, 0], [-12370, 13010, 0], [-12480, 13260, 0.3], [-13000, 13500, 0.8], [-14000, 13200, 1], [-14900, 12300, 1], [-15100, 11200, 1]];
// ---- twelve stacks of basalt off the beach: [x, z, how wide, how high]
export const STOKERS = [[-7700, 3560, 62, 96], [-7420, 3830, 48, 71], [-7180, 3520, 74, 128], [-6930, 3910, 55, 88], [-6760, 3620, 46, 64], [-6560, 3990, 82, 140], [-6330, 3700, 52, 83], [-6110, 4080, 66, 112], [-5880, 3790, 44, 60], [-7050, 4260, 50, 76], [-6480, 4390, 58, 101], [-5960, 4440, 47, 68]];
// ---- the Eyelet: the sea goes through the Staves' headland under a bridge of rock: from the cliff (z 3225) to the pillar (z 3375 on)
export const EYELET = { x: -2300, z: 3300, half: 74, wide: 62, top: 104, low: 74, pillar: [-2300, 3455, 92, 100] };
// ---- small red cones on the black plain: [x, z, how wide at the foot, how high]
export const CONES = [[-10350, -3300, 210, 88], [-9900, -2780, 150, 52], [-9650, -4350, 190, 74], [-9150, -2560, 240, 104], [-8950, -4050, 160, 60], [-8620, -2050, 170, 66], [-8300, -3560, 220, 92], [-7720, -3150, 150, 54], [-7500, -1420, 230, 98], [-7100, -2900, 180, 70], [-6750, -1080, 140, 46], [-6420, -2450, 200, 82], [-6150, -640, 170, 58], [-9950, -1500, 180, 64], [-9250, -1150, 130, 42], [-8150, -980, 160, 55], [-10600, -2350, 150, 50], [-5650, -2150, 190, 76], [-7950, -4420, 170, 62], [-5350, -950, 150, 48]];
// ---- the Kettle: a cone of cinders with a mouth 230 m across and a hole straight down to a round floor with fire in it (mission 52's third hole)
export const KETTLE = { x: -4700, z: -500, top: 262, mouth: 115, foot: 430, floor: 72, r: 86, hot: 0.5 };
export const PLACES = [
  { name: 'Old Smoke', x: -3800, z: -7600, radius: 3200, kind: 'volcano', peak: 2110 }, { name: 'The Thumb', x: -6400, z: -6600, radius: 900, kind: 'crater', peak: 1190 }, { name: 'The Perch', x: -6300, z: -6350, radius: 200, kind: 'hut', peak: 1180 },
  { name: 'The Red Fall', x: -1500, z: -4700, radius: 400, kind: 'falls', peak: 740 }, { name: 'First Fork', x: 300, z: -2700, radius: 300, kind: 'river', peak: 285 }, { name: 'Second Fork', x: 900, z: -1700, radius: 300, kind: 'river', peak: 205 }, { name: 'Third Fork', x: 1700, z: -600, radius: 300, kind: 'river', peak: 130 },
  { name: 'Hissing Bay', x: 2600, z: 1900, radius: 900, kind: 'sea', peak: 20 }, { name: 'Number One', x: 1300, z: -3100, radius: 450, kind: 'works', peak: 290 }, { name: 'Number Two', x: 2100, z: -1900, radius: 450, kind: 'works', peak: 210 }, { name: 'Number Three', x: 3000, z: -700, radius: 450, kind: 'works', peak: 140 },
  { name: 'The Rows', x: -600, z: -1500, radius: 400, kind: 'town', peak: 170 }, { name: 'Hammer Quay', x: 4600, z: 2100, radius: 900, kind: 'harbour', peak: 40 }, { name: 'The Hearth', x: 5600, z: -6200, radius: 2200, kind: 'crater', peak: 960 }, { name: 'The Grate', x: 5200, z: -4350, radius: 500, kind: 'pass', peak: 120 },
  { name: 'The Cinders', x: -8200, z: -2500, radius: 3300, kind: 'plain', peak: 210 }, { name: 'The Kettle', x: -4700, z: -500, radius: 430, kind: 'crater', peak: 268 }, { name: 'The Seam', x: -8250, z: -2800, radius: 2800, kind: 'plain', peak: 130 }, { name: 'Black Strand', x: -6850, z: 1800, radius: 4000, kind: 'beach', peak: 20 }, { name: 'The Stokers', x: -6800, z: 3900, radius: 1100, kind: 'rocks', peak: 142 }, { name: 'The Eyelet', x: -2300, z: 3300, radius: 350, kind: 'arch', peak: 108 },
  { name: 'Lamb Holm', x: -12500, z: 11500, radius: 2700, kind: 'island', peak: 312 }, { name: 'Greyling', x: -12100, z: 12900, radius: 600, kind: 'town', peak: 60 }, { name: 'Kiln', x: 14500, z: -3500, radius: 1700, kind: 'crater', peak: 645 }, { name: 'The Basins', x: -14500, z: -12000, radius: 1600, kind: 'springs', peak: 95 },
  { name: 'The Sisters', x: 3000, z: -17200, radius: 1300, kind: 'volcano', peak: 385 }, { name: 'The Shallows', x: 11500, z: 10800, radius: 1600, kind: 'sea', peak: 0 },
];
