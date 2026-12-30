// The plan of the Charterlands (act 8) as numbers: the river, the fields, roads, railways, villages, the capital's walls and avenues, its lots, the factory town, the bells, the Fences, the landmarks. Everybody who builds
// in this country builds on this one file (docs/AREAS.md, "The map"). Runs in Node: no page, no three.js. Metres from the country's middle, x to the east, z to the SOUTH; the game's world is 32768 more (WORLD).
// `a`: radians; a thing's own long way (u) lies along (cos a, sin a) in (x, z), its depth (v) along (-sin a, cos a). a 0: u to the east, v to the south. `w`, `d` are always HALF of its length and depth, `r` a radius.
// `y`, `level`: metres over the sea (the country's own nought). For the ground anywhere: `height(x, z)` of charter-shape.js, or `heightAt` in the game. What is flat has its level in LEVEL.
import { noise } from './desert-shape.js';
import { FENCES9, COPSES9, HOPS9, NIBS9 } from './charter-fixed.js';          // (what takes long to lay out and never changes: node tools/charterplan.mjs writes it, after every change of what stands here)
export const SIZE = 40960, HALF = SIZE / 2, WORLD = 32768;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
/** dice that fall the same way every time: a function that gives 0 to 1 */
export const dice = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** whole numbers into 0 to 1; the ground's shader has the same one, bit for bit (GLSL_HASH) */
export const hash = (i, j, k = 0) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** metres to a piece of line, and how far along it (0 to 1): seg.t */
export const seg = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, ex = x - ax, ez = z - az, t = clamp((ex * dx + ez * dz) / (dx * dx + dz * dz || 1), 0, 1), u = ex - dx * t, v = ez - dz * t; seg.t = t; return Math.sqrt(u * u + v * v); }; seg.t = 0;
// a smooth line through points, a point every `step` metres; whatever numbers stand behind x and z go along
export const through = (P, step) => { const out = [], n = P.length; for (let i = 0; i < n - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(n - 1, i + 2)], k = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
  for (let j = 0; j < k; j++) { const t = j / k, q = [0, 1].map(m => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t * t * t)); for (let m = 2; m < b.length; m++) q.push(mix(b[m], c[m], t)); out.push(q); } } out.push([...P[n - 1]]); return out; };

/** how high the level places lie. water: the Quill from the Long Division to the east edge (in the forest it comes down from 34); lake: the Blotter; city: Signet's streets out to 6,000 m from its middle; quay: the river's walls in the city */
export const LEVEL = { water: 10, lake: 12, city: 17, quay: 16, overtime: 30, carry: 28, parade: 30, base: 38 };
/** the middle of everything: the Plinth */
export const MIDDLE = { x: 9000, z: -2000 };
/** metres from the middle of the capital */
export const outOf = (x, z) => Math.hypot(x - 9000, z + 2000);

// ---- the Quill. [x, z, how wide from bank to bank]. `line`: a point about every 80 m. At the Great Gate it squeezes under the wall through three low arches of its own, just NORTH of the gate
export const QUILL = {
  name: 'the Quill', wide: 240,
  points: [[-20480, -9800, 170], [-16500, -7600, 200], [-12500, -5200, 230], [-9000, -3300, 240], [-5600, -3600, 240], [-2200, -4400, 240], [1400, -3400, 240], [4400, -1700, 225], [4850, -1755, 200], [6400, -1900, 240]],
  arms: [{ name: 'the north arm', points: [[6400, -1900, 190], [7000, -3000, 140], [7700, -3900, 140], [9000, -4300, 140], [10400, -3900, 140], [11300, -2700, 140], [12000, -1900, 190]] }, { name: 'the south arm', points: [[6400, -1900, 190], [7000, -900, 140], [7700, 0, 140], [9000, 350, 140], [10400, 0, 140], [11300, -1200, 140], [12000, -1900, 190]] }],
  east: [[12000, -1900, 240], [13800, -1500, 240], [16400, 400, 240], [20480, 1600, 260], [24000, 2300, 270]],
};
const lead = P => [[2 * P[0][0] - P[1][0], 2 * P[0][1] - P[1][1], P[0][2]], ...P];      // (it goes on past the edge)
QUILL.line = through(lead(QUILL.points), 80); QUILL.arms.forEach(a => { a.line = through(a.points, 80); }); QUILL.eastLine = through(QUILL.east, 80);
/** all four pieces of the river */
export const COURSES = [QUILL.line, QUILL.arms[0].line, QUILL.arms[1].line, QUILL.eastLine];
/** the Blotter, and ponds in the fields: [x, z, r] or an oval { x, z, l, w, a } */
export const BLOTTER = { name: 'the Blotter', x: 13500, z: 8500, l: 1720, w: 1480, a: 0.5 };
export const PONDS = [[-4250, 1850, 70], [-7650, 5050, 55], [-1500, 3300, 80], [1950, 6100, 65], [-2050, 8450, 60], [2300, 9350, 75], [-5450, 8900, 60], [7000, 8600, 70], [9100, 10900, 85], [16900, 4900, 80], [-7100, -1300, 60], [-4400, 5200, 45], [600, 1650, 60], [5450, 13400, 80], [10600, 14600, 90], [-300, 11150, 40], [-6350, 10450, 60], [16300, -5600, 70], [3300, 2900, 55], [15200, 13400, 85]];
/** the river's surface at that x */
export const waterLevel = x => LEVEL.water + 24 * smooth(-9200, -20480, x);

// (what is asked four million times is asked only of the pieces near by: squares of 640 m)
const TQ = 640, tiles = (fill, reach) => { const T = new Map(); let full = false; return { T, add(o, x0, z0, x1, z1) { for (let j = Math.floor((Math.min(z0, z1) - reach) / TQ); j <= (Math.max(z0, z1) + reach) / TQ; j++) for (let i = Math.floor((Math.min(x0, x1) - reach) / TQ); i <= (Math.max(x0, x1) + reach) / TQ; i++) { const k = (j + 512) * 1024 + i + 512; let t = T.get(k); if (!t) T.set(k, t = []); t.push(o); } }, at(x, z) { if (!full) { full = true; fill(this); } return T.get((Math.floor(z / TQ) + 512) * 1024 + Math.floor(x / TQ) + 512); } }; };      // (filled when the first one asks: nobody waits for it as the game starts)
const wet = tiles(wet => { for (const L of COURSES) for (let i = 1; i < L.length; i++) { const p = L[i - 1], q = L[i]; wet.add([p[0], p[1], q[0], q[1], p[2] / 2, q[2] / 2, (q[0] - p[0]) / Math.hypot(q[0] - p[0], q[1] - p[1]), (q[1] - p[1]) / Math.hypot(q[0] - p[0], q[1] - p[1])], p[0], p[1], q[0], q[1]); } }, 1100);
const oval = (x, z, o) => { const dx = x - o.x, dz = z - o.z, c = Math.cos(o.a), s = Math.sin(o.a), u = dx * c + dz * s, v = dz * c - dx * s, k = Math.sqrt((u / o.l) ** 2 + (v / o.w) ** 2); return (1 - k) * o.w; };
/** metres to the nearest bank of the RIVER: over 0 in the water, under 0 on land; -1100 where it is farther off. river.east, river.south: which way it runs there (length 1) */
// (in the Margin nobody ever straightened it: there it wanders up to seventy metres to either side of its line, and its banks are ragged)
export function river(x, z) { const L = wet.at(x, z); let m = -1100, rag = 0; if (L && x < -9900) { const k = Math.min(1, (-9900 - x) / 1700), X = x, Z = z; rag = k * 15 * noise(X / 190, Z / 190); x += k * 115 * noise(X / 900 + 3, Z / 900); z += k * 140 * noise(X / 900, Z / 900 + 9); } if (L) for (let i = 0; i < L.length; i++) { const s = L[i], d = seg(x, z, s[0], s[1], s[2], s[3]), e = s[4] + (s[5] - s[4]) * seg.t - d; if (e > m) { m = e; river.east = s[6]; river.south = s[7]; } } return m + rag; } river.east = 1; river.south = 0;
/** the same for the lake and the ponds */
export function still(x, z) { let m = -1100; const b = oval(x, z, BLOTTER); if (b > m) m = b + (b > -700 && b < 400 ? 46 * noise(x / 210, z / 210) : 0); for (let i = 0; i < PONDS.length; i++) { const p = PONDS[i], dx = x - p[0], dz = z - p[1], e = p[2] - Math.sqrt(dx * dx + dz * dz * 1.7); if (e > m) m = e; } still.lake = m === b || b > -700; return m; } still.lake = false;
/** metres to the nearest water of any kind: over 0 in it */
export const shore = (x, z) => Math.max(river(x, z), still(x, z));

// ---- the land as it would lie without people: plains that roll 8 to 40 m, the hills of the Margin, the Overheads in the north, low hills in the south-west (the Slot). (charter-shape.js puts river, banks, cuttings and level places into it)
export const margin = (x, z) => smooth(-8800, -13500, x + 700 * noise(z / 4200, 3.7) + (z < -9000 ? (z + 9000) * 0.25 : 0));
/** three long low rises that lie across the Payroll Line: it goes through them in cuttings. l, w: halves */
export const RISES = [[-1380, 4470, 1500, 330, 1.35, 32], [-6050, 7260, 1700, 380, 0.75, 30], [-13200, 11530, 1900, 420, 1.15, 40]].map(([x, z, l, w, a, high]) => ({ x, z, l, w, a, high, c: Math.cos(a), s: Math.sin(a) }));
export function lie(x, z, plain) {
  const r = noise(x / 2300, z / 2300 + 5) * 32 + noise(x / 830 + 9, z / 830) * 15; let h = 31 + r; lie.low = 0.62 * smooth(-1, -16, r);
  if (!plain) for (let i = 0; i < 3; i++) { const q = RISES[i], dx = x - q.x, dz = z - q.z; if (dx * dx + dz * dz > 4.4e6) continue; const u = (dx * q.c + dz * q.s) / q.l, v = (dz * q.c - dx * q.s) / q.w, d = u * u + v * v; if (d < 1) h += q.high * (1 - d) * (1 - d) * (1 + 0.25 * noise(x / 300, z / 300)); }
  let m = margin(x, z); if (m > 0) { if (z > 6000) m *= 1 - 0.82 * smooth(3300, 500, seg(x, z, -8600, 8783, -17000, 13800)); const a = noise(x / 2900 + 3, z / 2900 + 1), b = 1 - 2 * Math.abs(noise(x / 1900 + 11, z / 1900 + 4)), c = noise(x / 760, z / 760 + 8); h += m * (74 + 150 * a + 66 * b + 26 * c); lie.low = Math.max(lie.low * (1 - m), m * smooth(44, -26, 150 * a + 66 * b + 40 * c)); }
  const n = smooth(-10200, -17600, z + 900 * noise(x / 3300, 8.1)); if (n > 0) { const q = 1 - 2 * Math.abs(noise(x / 3100 + 2, z / 3100 + 6)), p = noise(x / 1250 + 7, z / 1250); h += n * (330 + 300 * q + 95 * p); lie.low = Math.max(lie.low * (1 - n), n * 0.8 * smooth(80, -80, 300 * q + 95 * p)); }
  const s = smooth(3300, 700, Math.hypot(x + 18300, z - 14900)); if (s > 0) h += s * 190;
  return h < 13 ? 13 + (h - 13) * 0.15 : h;
}
lie.low = 0;      // (is it a hollow there? 0 to 1: where the mist lies)

// ---- the railways. `points`: [x, z, y]: y is the top of the RAILS over the sea; `line`: a point about every 25 m. `bank`: how high the bank stands over the fields where they are level (where a rise is in the way: a cutting). `wide`: the whole bed
const level1 = (P, bank, far = 48) => { const L = through(P, 25), n = L.length, raw = L.map(p => p[2] ?? lie(p[0], p[1], true) + bank), out = new Float64Array(n); for (let i = 0; i < n; i++) { let s = 0, w = 0; for (let j = -far; j <= far; j++) { const k = 1 - Math.abs(j) / (far + 1), q = clamp(i + j, 0, n - 1); s += raw[q] * k; w += k; } out[i] = s / w; } L.forEach((p, i) => { p[2] = out[i]; }); return L; };
// (points that say their y are kept; between them it goes evenly. The rest follows the land, smoothed over a kilometre)
const keepY = (L, K) => { for (const [x, z, y, r = 900] of K) for (const p of L) { const d = Math.hypot(p[0] - x, p[1] - z), k = smooth(r, r * 0.35, d); if (k > 0) p[2] = mix(p[2], y, k); } return L; };
export const RAILS = [
  { id: 'main', name: 'the Main Line', tracks: 2, wide: 14, bank: 3, fast: 40, points: [[6600, -5000], [4200, -6080], [2600, -6600], [700, -6350], [-2400, -5700], [-6500, -5000], [-9000, -3300], [-11500, -1100], [-14000, 800], [-20480, 4200]] },
  { id: 'payroll', name: 'the Payroll Line', tracks: 2, wide: 14, bank: 6, fast: 110, straight: { from: [4600, 900], to: [-17000, 13800] }, points: [[8250, -1515], [6700, -1515], [4850, -1515], [4400, -1440], [4215, -1120], [4330, -560], [4700, 60], [4890, 460], [4840, 720], [4600, 900], [3742, 1412], [2025, 2438], [-1408, 4488], [-6200, 7350], [-11000, 10217], [-17000, 13800]] },
  { id: 'spur', name: 'the Gate Spur', tracks: 1, wide: 9, bank: 3, fast: 36, points: [[2600, -6600], [1500, -6330], [1130, -5700], [1240, -4600], [1480, -3500], [1900, -2350], [2700, -1660], [3700, -1545], [4850, -1540], [6050, -1540]] },
];
const LAY = {
  main: M => keepY(level1(M.points, 3, 80), [[6600, -5000, 22], [4200, -6080, 27, 1200], [2450, -6590, LEVEL.carry + 0.6, 2600], [-2400, -5700, LEVEL.overtime + 0.8, 3000], [-9000, -3300, 70, 1500]]),
  payroll(P) { const L = keepY(level1(P.points, 6, 64), [[8250, -1515, 26, 1500], [6700, -1515, 25, 1500], [4850, -1515, 20, 900], [4215, -1120, 21, 900], [-17000, 13800, 62, 2200]]);
    // (the Payroll's 25 km are dead straight: no smooth line may swing there)
    const a = [4600, 900], b = [-17000, 13800], dx = b[0] - a[0], dz = b[1] - a[1], q = dx * dx + dz * dz; for (const p of L) { const t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / q; if (t >= 0 && p[0] < 4601) { p[0] = a[0] + dx * t; p[1] = a[1] + dz * t; } } return L; },
  spur: S => keepY(level1(S.points, 3), [[2600, -6600, LEVEL.carry + 0.6, 1500], [1480, -3330, 25, 900], [2700, -1660, 22, 900], [4850, -1540, 20, 1200], [6050, -1540, 20, 1200]]),
};
// (laid when somebody looks at them first: a hundredth of a second that nobody waits for as the game starts)
for (const r of RAILS) { let got = null; const lay = () => { if (got) return got; const line = LAY[r.id](r); let s = 0; const at = line.map((p, i) => (s += i ? Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) : 0)); return got = { line, at, long: s }; }; for (const k of ['line', 'at', 'long']) Object.defineProperty(r, k, { enumerable: true, get: () => lay()[k] }); }
{ let s0 = null; Object.defineProperty(RAILS[1].straight, 's', { enumerable: true, get: () => (s0 ??= RAILS[1].at[RAILS[1].line.findIndex(p => p[0] < 4590 && p[1] > 880)]) }); }
export const rail = id => RAILS.find(r => r.id === id);
/** a place on a line, `s` metres from its beginning: out = { x, z, y, dx, dz (the way it goes, length 1) } */
export function onRail(r, s, out = {}) { const A = r.at, L = r.line; let a = 0, b = A.length - 1; s = clamp(s, 0, r.long); while (b - a > 1) { const m = (a + b) >> 1; if (A[m] <= s) a = m; else b = m; } const p = L[a], q = L[b], w = A[b] - A[a] || 1, t = (s - A[a]) / w; out.x = mix(p[0], q[0], t); out.z = mix(p[1], q[1], t); out.y = mix(p[2], q[2], t); out.dx = (q[0] - p[0]) / w; out.dz = (q[1] - p[1]) / w; return out; }
const iron = tiles(iron => { for (const r of RAILS) for (let i = 1; i < r.line.length; i++) { const p = r.line[i - 1], q = r.line[i]; iron.add([p[0], p[1], q[0], q[1], p[2], q[2], r], p[0], p[1], q[0], q[1]); } }, 420);
/** metres to the middle of the nearest railway (400 where none is near); railD.y: its rails there, railD.of: which one */
export function railD(x, z) { const L = iron.at(x, z); let m = 400; if (L) for (let i = 0; i < L.length; i++) { const s = L[i], d = seg(x, z, s[0], s[1], s[2], s[3]); if (d < m) { m = d; railD.y = s[4] + (s[5] - s[4]) * seg.t; railD.of = s[6]; } } return m; } railD.y = 0; railD.of = null;
/** the bridges that carry rails or roads over water. from, to: where they stand on the ground; y: the deck; wide. who: builds it. (The capital's are NIBS) */
export const VIADUCT = { name: 'the Long Division', who: 'works', x: -9000, z: -3300, from: [-8485, -3650], to: [-9500, -2838], long: 1300, high: 60, y: 70, wide: 12 };
export const SLOT = { name: 'the Slot', who: 'works', x: -17000, z: 13800, a: Math.atan2(12900, -21600), wide: 26, high: 22 };
/** [name, s: metres along the Payroll Line from its beginning, kind]: farm bridges over it (deck 14 m over the rails) and cuttings (his way is up). From charter-fixed.js */
export const HOPS = HOPS9;

// ---- the capital: two rings of wall, avenues like spokes, the bridges
export const WALLS = [
  { id: 'outer', name: 'the Outer Wall', r: 4200, high: 55, thick: 26, every: 300, tower: { half: 21, high: 78 } },
  { id: 'middle', name: 'the Middle Wall', r: 2750, high: 70, thick: 30, every: 250, tower: { half: 23, high: 96 } },
];
/** the avenues. a: the way they go from the middle; from, to: metres from the middle; the first one is not a spoke but straight: from the Great Gate to the Plinth's west foot at z -1470. `road`: how far it goes on as a country road (ROADS has it) */
export const SPOKES = [
  { id: 'gate', name: 'Gate Avenue', x0: 8250, z0: -1470, x1: 4850, z1: -1470, wide: 34, nib: true }, ...[['Copper Avenue', -155], ['Bell Avenue', -100], ['Slate Avenue', -66, false], ['Seal Avenue', -33], ['Harvest Avenue', 22], ['Margaret Avenue', 72], ["Miller's Avenue", 125]].map(([name, g, nib = true]) => { const a = g * Math.PI / 180, r0 = nib ? 1130 : 2360; return { id: name.split(' ')[0].toLowerCase().replace("'", ''), name, a, x0: 9000 + r0 * Math.cos(a), z0: -2000 + r0 * Math.sin(a), x1: 9000 + 6100 * Math.cos(a), z1: -2000 + 6100 * Math.sin(a), wide: 44, nib }; }),
].map(s => ({ ...s, a: Math.atan2(s.z1 - s.z0, s.x1 - s.x0) }));
/** the ring streets between the walls, and the one inside the Middle Wall: their middle's radius */
export const RINGS = [{ name: 'the Long Ring', r: 3475, wide: 30 }];
/** the seven bridges over the river's arms: x, z the middle over the water, a: the way across, long: from quay to quay, deck: the road over the sea, clear: metres of air under it. The first carries the Payroll Line, the Gate Spur's end and Gate Avenue beside each other */
export const NIBS = NIBS9;
export const makeNibs = () => SPOKES.filter(s => s.nib).map((s, n) => { const c = Math.cos(s.a), q = Math.sin(s.a), L = Math.hypot(s.x1 - s.x0, s.z1 - s.z0); let a = null, b = 0; for (let t = 0; t < L; t += 4) if (river(s.x0 + c * t, s.z0 + q * t) > 0) { if (a === null) a = t; b = t; } else if (a !== null) break; return { name: ['First Nib', 'Second Nib', 'Third Nib', 'Fourth Nib', 'Fifth Nib', 'Sixth Nib', 'Seventh Nib'][n], who: 'signet', spoke: s.id, x: s.x0 + c * (a + b) / 2, z: s.z0 + q * (a + b) / 2 - (n ? 0 : 25), a: s.a, long: b - a + 8, wide: n ? 26 : 96, deck: n ? 27 : 24, clear: n ? 12 : 9 }; });
export const GATE = { name: 'the Great Gate', who: 'signet', x: 4850, z: -1500, wide: 120, high: 90, a: Math.PI / 2, axis: 0 };      // (one flies through it along x: axis 0 is east. In it from the north: the Gate Spur z -1540, the Payroll Line z -1515, Gate Avenue z -1470)
// gaps in the walls: a: where on the ring (radians), half: metres to each side, kind: 'gate' (an avenue: an arch 24 m wide), 'great', 'rail', 'water' (low arches: the wall goes on over them)
function gate9(w) { const G = [], P = 2 * Math.PI, at = (x, z) => Math.atan2(z + 2000, x - 9000); if (w.id === 'outer') G.push({ kind: 'great', a: at(4850, -1500), half: 60, name: 'the Great Gate' }); else G.push({ kind: 'gate', a: at(9000 - Math.sqrt(2750 ** 2 - 510 ** 2), -1490), half: 58, name: 'the Money Gate' });
    for (const s of SPOKES) if (s.id !== 'gate') G.push({ kind: 'gate', a: s.a, half: 14, name: s.name.replace('Avenue', 'Gate') });
    let on = null, was = null; for (let i = 0; i <= 3600; i++) { const a = i / 3600 * P - Math.PI, x = 9000 + w.r * Math.cos(a), z = -2000 + w.r * Math.sin(a), r = river(x, z) > 0; if (r) { on ??= a; was = a; } else if (on !== null) { G.push({ kind: 'water', a: (on + was) / 2, half: (was - on) / 2 * w.r + 6, name: 'the river' }); on = null; } } if (on !== null) G.push({ kind: 'water', a: (on + was) / 2, half: (was - on) / 2 * w.r + 6, name: 'the river' });
    { const L = G.filter(g => g.kind === 'water'), a = L.find(g => g.a < -3.05), b = L.find(g => g.a > 3.0); if (a && b && w.id === 'middle') { const h = a.half + b.half; G.splice(G.indexOf(a), 1); b.half = h; } }
    for (const r of RAILS) { if (r.id === 'payroll' || r.id === 'spur') continue; for (let i = 1; i < r.line.length; i++) { const p = r.line[i - 1], q = r.line[i], d = outOf(p[0], p[1]) - w.r, e = outOf(q[0], q[1]) - w.r; if (d * e < 0) G.push({ kind: 'rail', a: at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2), half: 13, name: r.name }); } }
    G.sort((a, b) => a.a - b.a);
    // its towers: even steps round the ring, never in a gap
    const n = Math.round(P * w.r / w.every); const towers = []; for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * P - Math.PI; if (G.some(g => Math.abs(Math.atan2(Math.sin(a - g.a), Math.cos(a - g.a))) * w.r < g.half + w.tower.half + 8)) continue; towers.push({ x: 9000 + w.r * Math.cos(a), z: -2000 + w.r * Math.sin(a), a: a + Math.PI / 2 }); } return { gaps: G, towers }; }
for (const w of WALLS) { let got = null; for (const k of ['gaps', 'towers']) Object.defineProperty(w, k, { enumerable: true, get: () => (got ??= gate9(w))[k] }); }
export const PLINTH = { name: 'the Plinth', who: 'count', x: 9000, z: -2000, w: 750, d: 750, a: 0, level: LEVEL.city, high: 240, square: 450, palace: { x: 9000, z: -2420, high: 330 } };
export const STATION = { name: 'Treasury Station', who: 'signet', x: 6600, z: -5000, w: 130, d: 60, a: Math.atan2(-1080, -2400), high: 48 };
/** the seven bells. half: half of the tower's width; high: its top over the street; free: nothing taller than 14 m nearer than that to its walls */
export const BELLS = [['First', 6100, -4600, 120, 13], ['Second', 7400, -5600, 135, 13], ['Third', 9300, -5900, 128, 14], ['Fourth', 11300, -5000, 146, 14], ['Fifth', 12400, -2600, 132, 13], ['Sixth', 11600, 700, 152, 15], ['Big Margaret', 8800, 1600, 210, 20]].map(([name, x, z, high, half], n) => ({ n: n + 1, name, who: 'signet', x, z, high, half, free: 60, level: LEVEL.city }));
/** open squares in the city: nothing stands in them but trees, a fountain */
export const SQUARES = [['Station Square', 6890, -4790, 95], ['Copper Square', 9000 + 3475 * Math.cos(SPOKES[1].a), -2000 + 3475 * Math.sin(SPOKES[1].a), 80], ['Bell Square', 9000 + 3475 * Math.cos(SPOKES[2].a), -2000 + 3475 * Math.sin(SPOKES[2].a), 85], ['Slate Square', 9000 + 3475 * Math.cos(SPOKES[3].a), -2000 + 3475 * Math.sin(SPOKES[3].a), 70], ['Seal Square', 9000 + 3475 * Math.cos(SPOKES[4].a), -2000 + 3475 * Math.sin(SPOKES[4].a), 90], ['Harvest Square', 9000 + 3475 * Math.cos(SPOKES[5].a), -2000 + 3475 * Math.sin(SPOKES[5].a), 80], ['Margaret Square', 9000 + 3475 * Math.cos(SPOKES[6].a), -2000 + 3475 * Math.sin(SPOKES[6].a), 90], ["Miller's Square", 9000 + 3475 * Math.cos(SPOKES[7].a), -2000 + 3475 * Math.sin(SPOKES[7].a), 80], ['Gate Square', 5150, -1400, 70]].map(([name, x, z, r]) => ({ name, x, z, r }));

// ---- the villages. `road`: the way their street lies; n: houses
export const VILLAGES = [
  { id: 'little', name: 'Little Debt', x: -6800, z: 3200, r: 330, n: 52, a: Math.atan2(-4670, 5300), church: [60, -75], mill: [-330, 210] }, { id: 'upper', name: 'Upper Debt', x: -3200, z: 6600, r: 360, n: 64, a: Math.atan2(-1000, 5700), church: [-70, 80], mill: [380, -230] },
  { id: 'lower', name: 'Lower Debt', x: -600, z: 9800, r: 380, n: 74, a: Math.atan2(1000, 4800), church: [80, 85], mill: [-420, -160] }, { id: 'halfpenny', name: 'Halfpenny', x: -9400, z: 6600, r: 250, n: 40, a: Math.PI / 2, church: [70, -60], mill: [-280, -150] },
  { id: 'tuppence', name: 'Tuppence', x: 4200, z: 10800, r: 760, n: 300, a: Math.atan2(1000, 4800), church: [105, -20], mill: [640, 520], square: 62, town: true },
];
const VA = Object.fromEntries(VILLAGES.map(v => [v.id, v]));
/** [x, z] of a village's church or mill (`church`, `mill` above are along and across its street) */
export const inVillage = (v, [u, w]) => { const c = Math.cos(v.a), s = Math.sin(v.a); return [v.x + u * c - w * s, v.z + u * s + w * c]; };

// ---- the country roads: dead straight, poplars on both sides (every 14 m, 9 m from the middle), 7 m of stone and gravel. { name, x0, z0, x1, z1, poplars }
export const ROADS = [
  ['the Great Road', 4850, -1470, -1500, -1470], ['the Little Debt Road', -1500, -1470, -6800, 3200], ['the Halfpenny Road', -6800, 3200, -9400, 6600], ['Halfpenny Lane', -9400, 6600, -9400, 7600], ['the Straight', -13200, 7600, -8900, 7600, 'field'], ['the Tent Road', -8900, 7600, -3200, 6600], ['the Upper Debt Road', -1500, -1470, -3200, 6600],
  ['the Debt Road', -6800, 3200, -3200, 6600], ['the Long Debt', -3200, 6600, -600, 9800], ['the Market Road', -600, 9800, 4200, 10800], ['the Field Road', 4200, 10800, 6350, 6900], ["Miller's Road", 6350, 6900, 9000 + 6100 * Math.cos(SPOKES[7].a), -2000 + 6100 * Math.sin(SPOKES[7].a)], ['the Lake Road', 4200, 10800, 11400, 9900], ["Margaret's Road", 11400, 9900, 9000 + 6100 * Math.cos(SPOKES[6].a), -2000 + 6100 * Math.sin(SPOKES[6].a)],
  ['the Harvest Road', 9000 + 6100 * Math.cos(SPOKES[5].a), -2000 + 6100 * Math.sin(SPOKES[5].a), 19800, 7400], ['the Seal Road', 9000 + 6100 * Math.cos(SPOKES[4].a), -2000 + 6100 * Math.sin(SPOKES[4].a), 19800, -9013], ['the Bell Road', 9000 + 6100 * Math.cos(SPOKES[2].a), -2000 + 6100 * Math.sin(SPOKES[2].a), 7290, -11700], ['the Copper Road', 9000 + 6100 * Math.cos(SPOKES[1].a), -2000 + 6100 * Math.sin(SPOKES[1].a), 2050, -5300],
  ['the Shift Road', 2050, -1470, 2050, -5300], ['the Works Road', 2050, -5300, 60, -5560], ['the South Road', 4200, 10800, 3000, 20400], ['the Pond Road', 11400, 9900, 13800, 20400],
].map(([name, x0, z0, x1, z1, field]) => ({ name, x0, z0, x1, z1, wide: 7, poplars: !field, field: !!field, a: Math.atan2(z1 - z0, x1 - x0), long: Math.hypot(x1 - x0, z1 - z0) }));
/** the one road bridge out in the country: over the Quill, on the Shift Road */
export const ROAD_BRIDGE = { name: 'Shift Bridge', who: 'works', x: 2050, z: -3060, a: Math.PI / 2, long: 330, wide: 9, y: 24 };
const ways = tiles(ways => { for (const r of ROADS) { const n = Math.ceil(r.long / 640); for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; ways.add(r, mix(r.x0, r.x1, a), mix(r.z0, r.z1, a), mix(r.x0, r.x1, b), mix(r.z0, r.z1, b)); } } }, 420);
/** metres to the middle of the nearest country road (400 where none is near); roadD.of: which one, roadD.side: 1 or -1 */
export function roadD(x, z) { const L = ways.at(x, z); let m = 400, was = null; if (L) for (let i = 0; i < L.length; i++) { const r = L[i]; if (r === was) continue; was = r; const d = seg(x, z, r.x0, r.z0, r.x1, r.z1); if (d < m) { m = d; roadD.of = r; } } if (m < 400) { const r = roadD.of; roadD.side = (x - r.x0) * (r.z1 - r.z0) - (z - r.z0) * (r.x1 - r.x0) > 0 ? 1 : -1; } return m; } roadD.of = null; roadD.side = 1;

// ---- airfields. heading: as in the game (0 north, turning left: 90 is west)
export const BASE = { name: 'Halfpenny Field', x: -10400, z: 7600, heading: Math.PI, length: 3000 };      // (heading: radians, as every airfield's, and so that the halls lie at -v (src/base.js). It said 90, meaning degrees: the take-off and the landing ran slantwise over the fields)
export const PARADE = { name: 'Parade Field', who: 'works', x: 5200, z: 5400, heading: 60, length: 2600, wide: 46, a: Math.PI / 6, box: { w: 1500, d: 420 } };      // (its runway lies along a; hangars, tower and the row of aircraft on its south-west side, v 90 to 400)
export const FLATS = { name: 'the Flats', x: -2750, z: 15250, x0: -8000, z0: 11500, x1: 2500, z1: 19000 };
export const MAST = { name: 'the Mast', who: 'works', x: -1500, z: -14500, high: 480 };

// ---- Overtime. Blocks for WORKS: { id, kind, x, z, w, d, a, high }; kinds: 'line' (the Line), 'saw' (a hall with a sawtooth roof), 'stack', 'cooler', 'holder', 'slag', 'power', 'gate', 'yard' (open ground), 'tank'. w, d: halves; round ones: r
export const OVERTIME = {
  name: 'Overtime', x0: -5200, z0: -9800, x1: 300, z1: -5400, level: LEVEL.overtime, wall: { x0: -5120, z0: -8760, x1: -1340, z1: -6180, high: 9 },
  line: { name: 'the Line', x0: -4500, x1: -2700, z: -7600, wide: 150, high: 85, long: 1800 },
  exit: { x0: -2700, x1: -1000, z: -7600, wide: 130 },      // (the strip the new ones take off from, to the east)
  gates: [{ n: 1, x: -5120, z: -7180, a: Math.PI / 2 }, { n: 2, x: -3600, z: -8760, a: 0 }, { n: 3, x: -1340, z: -8120, a: Math.PI / 2 }, { n: 4, x: -2900, z: -6180, a: 0 }], blocks: [],
};
{ const B = OVERTIME.blocks, r = dice(8108), add = (kind, x, z, w, d, high, more) => B.push({ id: B.length, kind, x, z, w, d, a: 0, high, ...more });
  add('line', -3600, -7600, 900, 75, 85, { name: 'the Line' });
  for (const [z, d, X] of [[-8060, 88, [[-4900, -4320], [-4270, -3520], [-3470, -2920], [-2870, -2260], [-2210, -1480]]], [-8300, 78, [[-4900, -4460], [-4410, -3700], [-3500, -2700], [-2650, -2050]]], [-8560, 92, [[-4900, -4200], [-4150, -3700], [-3480, -2760], [-2710, -2240], [-2190, -1600]]], [-7180, 84, [[-4860, -4420], [-4370, -3560], [-3510, -2820], [-2770, -2280], [-2230, -1460]]], [-6930, 76, [[-4680, -3990], [-3940, -3330], [-3120, -2460], [-2410, -1900]]], [-6660, 90, [[-4400, -3700], [-3650, -3060], [-2740, -2180], [-2130, -1480]]], [-6400, 70, [[-3760, -3080], [-2700, -1980]]]])
    for (const [a, b] of X) add('saw', (a + b) / 2, z, (b - a) / 2, d - 8, 17 + Math.round(13 * r()));
  for (const [x, z, h] of [[-4940, -8430, 165], [-4180, -8430, 190], [-3590, -8180, 150], [-2850, -8430, 175], [-2000, -8300, 140], [-1860, -8300, 140], [-1540, -8300, 160], [-4900, -7030, 130], [-3530, -6800, 180], [-3230, -6540, 122], [-2310, -7050, 155], [-1700, -6930, 145], [-740, -7990, 185], [-610, -7990, 185]]) add('stack', x, z, 6, 6, h, { r: 4 + h / 42 });
  for (const [x, z] of [[-1010, -8950], [-790, -9120], [-560, -8900], [-340, -9090]]) add('cooler', x, z, 50, 50, 130, { r: 50 });
  add('power', -690, -8080, 190, 62, 46); for (const [x, z, q] of [[-4930, -6620, 34], [-4840, -6480, 30], [-4700, -6560, 34]]) add('holder', x, z, q, q, 52, { r: q });
  for (const [x, z, q, h] of [[-4700, -9330, 260, 62], [-4080, -9520, 210, 48], [-3520, -9310, 230, 55]]) add('slag', x, z, q, q, h, { r: q }); for (const [x, z] of [[-1180, -7950], [-1180, -8040], [-1180, -8130]]) add('tank', x, z, 26, 26, 18, { r: 26 });
  add('yard', -1850, -7600, 850, 66, 0, { name: 'the exit strip' }); add('yard', -4860, -7600, 340, 74, 0); }
/** where workers' brick houses stand (SIGNET's): [x0, z0, x1, z1] */
export const WORKERS = [[-1130, -7300, 250, -5840], [-2900, -9720, -1330, -8960], [-300, -8700, 260, -7480]];
export const CARRY = { name: 'Carry', who: 'works', x0: 700, z0: -7400, x1: 4200, z1: -6000, level: LEVEL.carry, tracks: 40, yard: { x: 2450, z: -6800, w: 1500, d: 120, a: 0 }, hump: { x: 1050, z: -6800, high: 6 }, roundhouse: { x: 1250, z: -7170, r: 70 }, towers: [[1480, -7120], [2900, -7080], [3700, -7060]] };

// ---- what else stands by itself: who builds it; r: nothing else nearer
export const LANDMARKS = [PLINTH, { name: 'the Palace', who: 'count', x: 9000, z: -2420, high: 570, r: 0 }, GATE, STATION, ...BELLS, { name: 'Overtime', who: 'works', x: -2450, z: -7600, r: 2900, high: 190 }, { name: 'the Line', who: 'works', x: -3600, z: -7600, high: 85, r: 900 }, { name: 'Carry', who: 'works', x: 2450, z: -6700, r: 1700, high: 30 },
  VIADUCT, SLOT, MAST, PARADE, { name: 'Halfpenny Field', who: 'works', x: -10400, z: 7600, high: 12, r: 1600 }, { name: "Barley's barn", who: 'works', x: -9650, z: 7820, a: 0.12, high: 14, r: 60 }, { name: "Barley's old barn", who: 'works', x: -5150, z: 12650, a: 0.3, high: 13, r: 50 }];
export const landmark = name => LANDMARKS.find(l => l.name === name);

// ---- the fields. The country is cut into parishes (straight borders: whatever lies nearest to a parish's middle belongs to it); each has its own direction; in it furlongs, and in these strips side by side, never two alike.
// The ground's shader works out the very same (charter-ground.js), so a field's edge is as sharp as a ruler from any height, and hedges and trees stand on it.
export const PARISH = 1900, PN = 28;      // metres; PN x PN of them, from (-14, -14)
export const KINDS = ['stubble', 'barley', 'plough', 'winter', 'pasture', 'maize', 'pumpkins', 'meadow', 'orchard', 'wood'];
export const KIND = Object.fromEntries(KINDS.map((k, i) => [k, i]));
/** which kinds lie in a parish of each sort, sixteen strips round (neighbours are 5 apart in it): common land, the Flats, near a village, by the forest */
export const TURNS = [[1, 3, 4, 0, 1, 3, 6, 0, 1, 7, 0, 2, 7, 2, 5, 4], [0, 2, 0, 7, 0, 1, 0, 1, 0, 1, 0, 2, 0, 2, 0, 7], [6, 1, 7, 7, 0, 1, 2, 4, 3, 2, 8, 8, 3, 6, 5, 4], [7, 2, 0, 0, 3, 2, 0, 4, 3, 5, 4, 4, 3, 1, 1, 7]];
const PAR = [];
for (let j = 0; j < PN; j++) for (let i = 0; i < PN; i++) { const I = i - 14, J = j - 14, x = (I + 0.5 + 0.66 * (hash(I, J, 1) - 0.5)) * PARISH, z = (J + 0.5 + 0.66 * (hash(I, J, 2) - 0.5)) * PARISH;
  // (the way of the nearest road, or a slow turning of its own; now and then square to it)
  let a = 0.55 * noise(x / 9000 + 3, z / 9000) * 2 + 0.30 * (hash(I, J, 3) - 0.5), m = 1500; for (const r of ROADS) { const d = seg(x, z, r.x0, r.z0, r.x1, r.z1); if (d < m) { m = d; a = r.a; } } { const r = RAILS[1], d = seg(x, z, 4600, 900, -17000, 13800); if (d < m && d < 1300) a = Math.atan2(12900, -21600); }
  if (hash(I, J, 4) < 0.42) a += Math.PI / 2; a = a % Math.PI; if (a < 0) a += Math.PI;
  const flat = x > FLATS.x0 - 500 && x < FLATS.x1 + 700 && z > FLATS.z0 - 300 && z < FLATS.z1 + 1200, near = VILLAGES.some(v => Math.hypot(v.x - x, v.z - z) < 900 + v.r), kind = flat ? 1 : near ? 2 : x < -8000 || z < -9500 ? 3 : 0;
  PAR.push({ n: j * PN + i, i: I, j: J, x, z, a, c: Math.cos(a), s: Math.sin(a), kind, wide: flat ? 190 + 90 * hash(I, J, 5) : near ? 58 + 50 * hash(I, J, 5) : 66 + 190 * hash(I, J, 5) ** 2.2, long: flat ? 1150 : 400 + 700 * hash(I, J, 6) }); }
export const PARISHES = PAR;
const parAt = (i, j) => PAR[clamp(j + 14, 0, PN - 1) * PN + clamp(i + 14, 0, PN - 1)];
const F = { p: null, kind: 0, name: '', a: 0, i: 0, j: 0, id: 0, u: 0, v: 0, w: 0, l: 0, side: 0, end: 0, border: 0, edge: 0, seed: 0, x: 0, z: 0 };
// where a boundary between two strips (or furlongs) lies: every `step` metres, pushed to and fro by up to 0.3 of it
const cut = (n, i, step, k) => (i + 0.6 * (hash(n, i, k) - 0.5)) * step;
/** the forest: over 0.5 it is wood. The Margin in the west, the foot of the Overheads, the hills of the Slot, and here and there a wood in the plains. (A whole field is wood or it is not: `fieldAt`) */
export function woods(x, z) {
  const e = -10050 + 1900 * noise(z / 2300, 12.5) + 900 * noise(z / 800, 4.4); let w = smooth(e + 420, e - 420, x);
  w = Math.max(w, smooth(-10900, -12100, z + 800 * noise(x / 2100, 2.2)) * (0.42 + 0.9 * (noise(x / 1500, z / 1500 + 3) + 0.42)));
  const c = noise(x / 1350 + 21, z / 1350 + 8) + 0.35 * noise(x / 520, z / 520 + 31); w = Math.max(w, smooth(0.27, 0.45, c) * (x > FLATS.x0 - 200 && x < FLATS.x1 + 300 && z > FLATS.z0 && z < FLATS.z1 ? 0 : 1));
  const k = (x0, z0, rx, rz) => Math.hypot((x - x0) / rx, (z - z0) / rz); return Math.min(w, smooth(0.86, 1.06, Math.min(k(-10900, 7350, 2900, 1350), outOf(x, z) / 6300, k(-2450, -7600, 3300, 2700), k(2450, -6700, 2300, 1100), k(5200, 5400, 1900, 1100))));
}
/** the field at a place (one object, filled anew each time: do not keep it). kind (a number in KINDS), name, a: the way its strips run, i, j: which strip and furlong of the parish p, u, v: metres along and across it from the parish's middle, w, l: its width and length,
 *  side, end, border: metres to its long edge, its short edge, the parish's border; edge: the least of the three; seed: 0 to 1, x, z: its middle */
export function fieldAt(x, z) {
  const I = Math.floor(x / PARISH), J = Math.floor(z / PARISH); let p = null, q = null, m = 1e12, m2 = 1e12;
  for (let j = J - 1; j <= J + 1; j++) for (let i = I - 1; i <= I + 1; i++) { const o = parAt(i, j), d = (o.x - x) * (o.x - x) + (o.z - z) * (o.z - z); if (d < m) { m2 = m; q = p; m = d; p = o; } else if (d < m2 && o !== p) { m2 = d; q = o; } }
  const dx = x - p.x, dz = z - p.z, u = dx * p.c + dz * p.s, v = dz * p.c - dx * p.s, n = p.n; F.p = p; F.border = q ? (m2 - m) / (2 * Math.hypot(q.x - p.x, q.z - p.z)) : 900;
  let j = Math.floor(u / p.long + 0.5), b0 = cut(n, j, p.long, 7); if (u < b0) { j--; b0 = cut(n, j, p.long, 7); } const b1 = cut(n, j + 1, p.long, 7);
  const row = n * 64 + j + 32; let i = Math.floor(v / p.wide + 0.5), c0 = cut(row, i, p.wide, 8); if (v < c0) { i--; c0 = cut(row, i, p.wide, 8); } const c1 = cut(row, i + 1, p.wide, 8);
  F.i = i; F.j = j; F.u = u; F.v = v; F.a = p.a; F.w = c1 - c0; F.l = b1 - b0; F.side = Math.min(v - c0, c1 - v); F.end = Math.min(u - b0, b1 - u); F.edge = Math.min(F.side, F.end, F.border); F.seed = hash(row, i, 9); F.id = row * 256 + i + 128;
  const mu = (b0 + b1) / 2, mv = (c0 + c1) / 2; F.x = p.x + mu * p.c - mv * p.s; F.z = p.z + mu * p.s + mv * p.c;
  const k = F.id === F.was ? F.wood : (F.wood = hash(row, i, 12) > 0.022 && woods(F.x, F.z) > 0.30 + 0.4 * hash(row, i, 10)); F.was = F.id; F.kind = k ? 9 : TURNS[p.kind][(i * 5 + Math.floor(hash(row, 0, 11) * 16)) & 15]; F.name = KINDS[F.kind]; return F;
}
F.was = -1; F.wood = false;
/** round clumps of oak and beech in the fields besides: [x, z, r] */
export const COPSES = COPSES9;
export const makeCopses = () => { const r = dice(4711), out = []; for (let k = 0; out.length < 70 && k < 4000; k++) { const x = -8800 + 28000 * r(), z = -9500 + 28500 * r(), q = 28 + 60 * r() * r(); if (outOf(x, z) < 6500 || shore(x, z) > -q - 60 || roadD(x, z) < q + 30 || railD(x, z) < q + 60 || VILLAGES.some(v => Math.hypot(v.x - x, v.z - z) < v.r + 150 + q) || (x > -5700 && x < 4700 && z < -5000) || Math.hypot(x - 5200, z - 5400) < 1900 || (x < FLATS.x1 && z > FLATS.z0 && r() < 0.8)) continue; if (out.some(o => Math.hypot(o[0] - x, o[1] - z) < 700)) continue; out.push([x, z, q]); } return out; };

/** what has been cut out of the wood (71): the Common, a meadow with an arrow in it, and the Long Ride, a straight way between the trees from there to the edge of the fields, wide enough to fly in */
export const COMMON = { name: 'the Common', x: -12300, z: 1500, r: 390 }, RIDE = { name: 'the Long Ride', x0: -12300, z0: 1500, x1: -9600, z1: 1225, half: 82 };
/** how much of the wood is gone there: 0 to 1 */
export const cleared = (x, z) => { if (x < -12900 || x > -9200 || z < 900 || z > 2100) return 0; const w = 14 * noise(x / 60, z / 60); return Math.max(smooth(COMMON.r + 14, COMMON.r - 10, Math.hypot(x - COMMON.x, z - COMMON.z) + 2 * w), smooth(RIDE.half + 12, RIDE.half - 8, seg(x, z, RIDE.x0, RIDE.z0, RIDE.x1, RIDE.z1) + w)); };

// ---- is a place taken? What stands, runs or flows there, `pad` metres round it: null, or its name
export function taken(x, z, pad = 0) {
  if (shore(x, z) > -pad) return 'water'; if (railD(x, z) < 12 + pad) return 'rail'; if (roadD(x, z) < 11 + pad) return 'road'; for (const v of VILLAGES) if (Math.hypot(v.x - x, v.z - z) < v.r + pad) return 'village'; if (outOf(x, z) < 6000 + pad) return 'city';
  if (x > OVERTIME.x0 - pad && x < OVERTIME.x1 + pad && z > OVERTIME.z0 - pad && z < OVERTIME.z1 + pad) return 'works'; if (x > CARRY.x0 - pad && x < CARRY.x1 + pad && z > CARRY.z0 - pad && z < CARRY.z1 + pad) return 'yard';
  { const dx = x - 5200, dz = z - 5400, c = Math.cos(PARADE.a), s = Math.sin(PARADE.a); if (Math.abs(dx * c + dz * s) < 1500 + pad && Math.abs(dz * c - dx * s) < 420 + pad) return 'parade'; } if (Math.abs(x + 10400) < 1750 + pad && Math.abs(z - 7600) < 260 + pad) return 'base'; if (Math.hypot(x + 1500, z + 14500) < 160 + pad) return 'mast'; return null;
}

// ---- the Fences: three belts round (9000, -2000), each in stretches of about 3 km. { id, belt (0: the First), n, a (where on the ring), x, z (its middle), r, towers: [[x, z] ...] flak towers 40 m high, pits: guns in the ground, lights: searchlights, finders: two rangefinder towers, turn: which way their fronts look }
export const BELTS = [{ name: 'the First Fence', r: 18500, deep: 1800 }, { name: 'the Second Fence', r: 13000, deep: 1800 }, { name: 'the Third Fence', r: 8000, deep: 1500 }];
const spread = l => { const o = []; for (let i = 0; i < l.length; i += 2) o.push([l[i], l[i + 1]]); return o; };
export const FENCES = FENCES9.map(([belt, n, a, x, z, towers, finders, pits, lights], id) => ({ id, belt, n, a, x, z, r: BELTS[belt].r, towers: spread(towers), finders: spread(finders), pits: spread(pits), lights: spread(lights), turn: a }));
export const makeFences = () => { const out = [], r = dice(1800);
  for (let b = 0; b < 3; b++) { const R = BELTS[b].r, n = Math.round(2 * Math.PI * R / 3000); let k = 0; for (let i = 0; i < n; i++) { const a = Math.PI + (i - (n >> 1)) / n * 2 * Math.PI, x = 9000 + R * Math.cos(a), z = -2000 + R * Math.sin(a); if (Math.max(Math.abs(x), Math.abs(z)) > 19000) continue;
    const got = [], put = (along, deep, pad, apart) => { for (let t = 0; t < 60; t++) { const e = a + (along + (r() - 0.5) * (260 + t * 26)) / R, q = R + deep + (r() - 0.5) * (240 + t * 22), X = 9000 + q * Math.cos(e), Z = -2000 + q * Math.sin(e); if (taken(X, Z, pad) || got.some(g => Math.hypot(g[0] - X, g[1] - Z) < apart)) continue; if (t < 45 && fieldAt(X, Z).kind === 9) continue; const s = [Math.round(X), Math.round(Z)]; got.push(s); return s; } return null; }, many = (L, pad, apart) => L.map(([p, q]) => put(p, q, pad, apart)).filter(Boolean);
    const towers = many([[-1150, 420], [-380, -380], [420, 330], [1180, -300]], 45, 260), finders = many([[-720, -80], [760, 60]], 45, 200), pits = many([[-1350, -300], [-1000, -520], [-820, 560], [-160, 520], [60, -620], [560, -540], [840, 520], [1320, 330]], 40, 90), lights = many([[-560, 460], [980, -640]], 35, 80);
    out.push({ id: out.length, belt: b, n: k++, a, x: Math.round(x), z: Math.round(z), r: R, towers, finders, pits, lights, turn: a }); } } return out; };

// ---- the lots: what houses may stand on. BLOCKS.<quarter>: [{ q, x, z, w, d, a, high, kind, seed, n }], worked out when first asked for (or in small steps: yield* prepare()).
//   kinds: 'court' (a city block, houses round a yard: w, d 20 to 65 m), 'row' (a row of brick houses, 5 to 6 m deep each way), 'house', 'barn', 'pub', 'church', 'mill' (single ones, in the villages)
//   No lot touches water, a street of the plan, a wall, a railway, a bell's free ring or a square.
const deg = Math.PI / 180, ring = (id, name, r0, r1, a0, a1, high, kind) => ({ id, name, r0, r1, a0: a0 * deg, a1: a1 * deg, high, kind });
export const QUARTERS = [      // (between the avenues; a: from a0 to a1 round the middle, 0 east, 90 south, as SPOKES)
  ring('island', 'the Island', 1130, 2330, -180, 180, [18, 30], 'court'),
  ring('inkside', 'Inkside', 2240, 2700, -180, 180, [20, 34], 'court'),
  ring('clerks', 'the Clerks', 2800, 4150, 173 - 360, -155, [20, 34], 'court'), ring('copper', 'Copper End', 2800, 4150, -155, -100, [22, 40], 'court'), ring('slates', 'the Slates', 2800, 4150, -100, -66, [24, 45], 'court'), ring('bells', 'Bell Hill', 2800, 4150, -66, -33, [24, 42], 'court'),
  ring('seal', 'Sealgate', 2800, 4150, -33, 22, [20, 36], 'court'), ring('harvest', 'Harvest End', 2800, 4150, 22, 72, [18, 34], 'court'), ring('margaret', "Margaret's", 2800, 4150, 72, 125, [20, 38], 'court'), ring('candle', 'Candle Row', 2800, 4150, 125, 173, [18, 32], 'court'),
  ring('suburbs', 'the brick suburbs', 4270, 6000, -180, 180, [9, 14], 'row'),
  { id: 'workers', name: 'the Night Shift', high: [8, 11], kind: 'row' }, ...VILLAGES.map(v => ({ id: v.id, name: v.name, high: [6, 10], kind: 'house', village: v })),
];
const QA = SPOKES.map(s => [s.x0, s.z0, s.x1, s.z1, s.wide / 2]);
// (in the city: how much of a lot's point is in the way of something)
const busy = (x, z) => { const r = outOf(x, z); if (Math.abs(r - 4200) < 46 || Math.abs(r - 2750) < 48 || Math.abs(r - 3475) < 19 || (Math.abs(x - 9000) < 900 && Math.abs(z + 2000) < 900)) return true; if (river(x, z) > -26 || railD(x, z) < 17) return true; for (let i = 0; i < QA.length; i++) { const q = QA[i]; if (seg(x, z, q[0], q[1], q[2], q[3]) < q[4] + 3) return true; }
  for (let i = 0; i < 7; i++) { const b = BELLS[i]; if (Math.hypot(b.x - x, b.z - z) < b.half + b.free) return true; } for (let i = 0; i < SQUARES.length; i++) { const s = SQUARES[i]; if (Math.max(Math.abs(s.x - x), Math.abs(s.z - z)) < s.r) return true; } { const s = STATION, dx = x - s.x, dz = z - s.z, c = Math.cos(s.a), q = Math.sin(s.a); if (Math.abs(dx * c + dz * q) < s.w + 30 && Math.abs(dz * c - dx * q) < s.d + 24) return true; } return r > 4200 && roadD(x, z) < 14; };
// (a lot that touches something gives way on that side, six metres at a time; under `least` nothing is left of it)
function fit(l, bad, least) { const c = Math.cos(l.a), s = Math.sin(l.a), P = (u, v) => (bad(l.x + u * c - v * s, l.z + u * s + v * c) ? 1 : 0);
  for (let k = 0; k < 40; k++) { if (l.w * 2 < least || l.d * 2 < least) return null; let U0 = 0, U1 = 0, V0 = 0, V1 = 0; for (let i = 0; i <= 2; i++) { const t = i - 1; V0 += P(l.w * t, -l.d); V1 += P(l.w * t, l.d); U0 += P(-l.w, l.d * t); U1 += P(l.w, l.d * t); }
    const m = Math.max(U0, U1, V0, V1); if (!m) return l; let u = 0, v = 0; if (m === U0) { l.w -= 3; u = 3; } else if (m === U1) { l.w -= 3; u = -3; } else if (m === V0) { l.d -= 3; v = 3; } else { l.d -= 3; v = -3; } l.x += u * c - v * s; l.z += u * s + v * c; } return null; }
function* city(q) {      // straight streets, square to the way out from the middle; every eighth of the ring for itself
  const r = dice(q.id.length * 977 + q.high[1] * 31 + q.r0), out = [], whole = q.a1 - q.a0 > 6, parts = whole ? (q.r1 < 2400 ? 7 : 10) : Math.max(1, Math.round((q.a1 - q.a0) / (34 * deg)));
  for (let k = 0; k < parts; k++) { const a0 = mix(q.a0, q.a1, k / parts), a1 = mix(q.a0, q.a1, (k + 1) / parts), m = (a0 + a1) / 2, t = m + Math.PI / 2 + (r() - 0.5) * 0.16, c = Math.cos(t), s = Math.sin(t), reach = q.r1 * Math.sin((a1 - a0) / 2) + 120, lo = q.r0 * Math.cos((a1 - a0) / 2) - 60, row = q.kind === 'row';
    for (let R = lo; R < q.r1; ) { const d = row ? 5.6 : 24 + 14 * r(), street = row ? (r() < 0.5 ? 20 : 34) : 15 + 8 * r(); R += d;
      for (let u = -reach - 40 * r(); u < reach; ) { const w = row ? 16 + 34 * r() : 26 + 34 * r(), gap = r() < 0.16 ? 24 : row ? 11 : 14; u += w; const cx = 9000 + Math.cos(m) * R * 1 + u * c, cz = -2000 + Math.sin(m) * R * 1 + u * s, e = outOf(cx, cz), g = Math.atan2(cz + 2000, cx - 9000), off = Math.atan2(Math.sin(g - m), Math.cos(g - m)); u += w + gap;
        if (e < q.r0 + d || e > q.r1 - d || Math.abs(off) > (a1 - a0) / 2 - 8 / e) { r(); r(); continue; } const seed = r(), high = r(); if (row && r() < 0.16 + 0.75 * smooth(4700, 6000, e)) continue;
        const l = fit({ q: q.id, x: cx, z: cz, w, d, a: t, high: Math.round(mix(q.high[0], q.high[1], high * high)), kind: q.kind, seed, n: 0 }, busy, row ? 9 : 22); if (l) { l.n = out.length; out.push(l); } }
      R += d + street; yield; } }
  return out;
}
function* village(q) { const v = q.village, r = dice(v.x * 3 + v.z), out = [], c = Math.cos(v.a), s = Math.sin(v.a), at = (u, w) => [v.x + u * c - w * s, v.z + u * s + w * c], bad = (x, z) => shore(x, z) > -14 || roadD(x, z) < 9 || railD(x, z) < 22 || out.some(o => Math.hypot(o.x - x, o.z - z) < o.w + 3.5);
  const put = (kind, u, w, W, D, a, high) => { const [x, z] = at(u, w), l = { q: v.id, x, z, w: W, d: D, a: v.a + a, high, kind, seed: r(), n: out.length }; if (kind === 'house' || kind === 'barn') { const cc = Math.cos(l.a), ss = Math.sin(l.a); for (const [p, o] of [[-W, -D], [W, -D], [W, D], [-W, D], [0, 0]]) if (bad(x + p * cc - o * ss, z + p * ss + o * cc)) return false; } out.push(l); return true; };
  put('church', v.church[0], v.church[1], v.town ? 22 : 15, v.town ? 10 : 7, 0, v.town ? 58 : 34); put('mill', v.mill[0], v.mill[1], 5, 5, 0, 17); put('pub', v.town ? -v.square - 14 : 26, v.town ? 20 : 19, 9, 6, v.town ? Math.PI / 2 : 0, 9); yield;
  // lanes: the street itself, others beside it and across it; houses stand along them with their gables or their long sides
  const L = []; const R = v.r * 0.92, G = v.town ? 92 : 78; for (let k = -Math.floor(R / G); k <= R / G; k++) { const w = k * G + (k ? (r() - 0.5) * 22 : 0), h = Math.sqrt(Math.max(0, R * R - w * w)); if (k === 0 || r() < (v.town ? 0.95 : 0.7)) L.push([0, w, h]); if (k && Math.abs(k * G) < R * 0.8 && r() < (v.town ? 0.85 : 0.4)) L.push([1, w, h * 0.8]); }
  q.lanes = L.map(([x, w, h]) => { const [x0, z0] = x ? at(w, -h) : at(-h, w), [x1, z1] = x ? at(w, h) : at(h, w); return [x0, z0, x1, z1, 5]; });
  let n = 0; const S = v.square ?? 0; for (let go = 0; go < 6 && n < v.n; go++) for (const [x, w, h] of L) { for (const side of [-1, 1]) for (let u = -h + 20 * r(); u < h && n < v.n; ) { const W = 5.2 + 3.2 * r(), D = 4 + 1.4 * r(), turn = r() < 0.3, half = turn ? D : W, deep = turn ? W : D, p = u + half; u += half * 2 + 3 + 26 * r() * r() * (0.4 + Math.abs(u) / h) + go; if (r() < 0.2 + 0.5 * (Math.hypot(p, w) / R) ** 2) continue;
      const o = w + side * (6.5 + deep + 3 * r() + go * 1.5), P = x ? [o, p] : [p, o]; if (S && Math.max(Math.abs(P[0]), Math.abs(P[1])) < S) continue; if (put(r() < (v.town ? 0.05 : 0.14) ? 'barn' : 'house', P[0], P[1], W, D, (x ? Math.PI / 2 : 0) + (turn ? Math.PI / 2 : 0) + (r() - 0.5) * 0.09, 6 + Math.round(4 * r()))) n++; } yield; }
  return out; }
function* workers(q) { const r = dice(909), out = []; for (const [x0, z0, x1, z1] of WORKERS) for (let z = z0 + 12; z < z1 - 8; z += r() < 0.5 ? 26 : 40) { for (let x = x0; x < x1 - 20; ) { const w = 18 + 26 * r(), cx = x + w; x += w * 2 + (r() < 0.2 ? 26 : 9); if (cx + w > x1) break; const l = fit({ q: 'workers', x: cx, z, w, d: 5.4, a: 0, high: 8 + Math.round(3 * r()), kind: 'row', seed: r(), n: 0 }, (X, Z) => railD(X, Z) < 18 || roadD(X, Z) < 12 || OVERTIME.blocks.some(b => Math.abs(b.x - X) < b.w + 12 && Math.abs(b.z - Z) < b.d + 12), 9); if (l) { l.n = out.length; out.push(l); } } yield; } return out; }
const made = {}, work = q => q.village ? village(q) : q.id === 'workers' ? workers(q) : city(q);
const lots = q => { if (!made[q.id]) { const it = work(q); let r; do r = it.next(); while (!r.done); made[q.id] ??= r.value; } return made[q.id]; };
/** all lots in small steps, for who makes a picture meanwhile: yield* prepare() before the first BLOCKS */
export function* prepare() { for (const q of QUARTERS) { if (made[q.id]) continue; const it = work(q); let r; while (!(r = it.next()).done) yield; made[q.id] ??= r.value; yield; } }
export const LOTS = {}; for (const q of QUARTERS) Object.defineProperty(LOTS, q.id, { enumerable: true, get: () => lots(q) });
export const BLOCKS = LOTS;
/** the lanes of a village, drawn on the ground: [x0, z0, x1, z1, wide] */
export const lanesOf = id => { const q = QUARTERS.find(o => o.id === id); lots(q); return q.lanes ?? []; };

// ---- where bridges go over the Payroll Line, and where it runs in a cutting (WORKS builds the bridges; the land makes the cuttings)
export function makeHops() { const HOPS = [], P = rail('payroll'), o = {}; const s0 = P.at[P.line.findIndex(p => p[0] < 4590 && p[1] > 880)]; let was = 0;
  for (let s = s0; s < P.long; s += 25) { onRail(P, s, o); if (roadD(o.x, o.z) < 14 && s - was > 400) { HOPS.push({ kind: 'bridge', name: roadD.of.name, s, x: o.x, z: o.z, a: roadD.of.a, deck: 14 }); was = s; } }
  let on = null; for (let s = s0; s < P.long; s += 25) { onRail(P, s, o); const up = lie(o.x, o.z) - o.y; if (up > 7 && on === null) on = s; else if (up < 4 && on !== null) { if (s - on > 200) HOPS.push({ kind: 'cutting', name: 'a cutting', s: on, to: s, x: o.x, z: o.z }); on = null; } }
  HOPS.push({ kind: 'slot', name: 'the Slot', s: P.long, x: SLOT.x, z: SLOT.z }); HOPS.sort((a, b) => a.s - b.s); return HOPS; }
