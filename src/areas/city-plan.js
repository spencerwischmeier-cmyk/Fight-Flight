// The plan of Halcyon (act 7) as numbers: where the water is, the streets, the squares, the Loop, the bridges, the quarters, the lots houses stand on, the landmarks. Everybody who builds
// in the city builds on this one file (docs/AREAS.md, "The map"). Runs in Node: no page, no three.js. Metres from the country's middle, x to the east, z to the SOUTH; the game's world is 32768 more.
// `a`: radians; a thing's own long way (u) lies along (cos a, sin a) in (x, z), its depth (v) along (-sin a, cos a). a 0: u to the east, v to the south.

export const SIZE = 40960, HALF = SIZE / 2;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** dice that fall the same way every time: a function that gives 0 to 1 */
export const dice = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// ---- the water. The coast from the west to the east (the sea is south of it), quays drawn as straight lines, two basins cut into Ironside
export const COAST = [[-60000, 2600], [-20480, 2600], [-17500, 2900], [-15200, 2300], [-13300, 1700], [-12000, 1640], [-10600, 1950], [-9700, 2300], [-9250, 2560], [-8880, 2590], [-8600, 2350], [-8050, 2480], [-7550, 2920], [-7240, 3100], [-7010, 3010], [-6950, 2500], [-7080, 1800], [-6980, 900], [-7040, 200],
  [-6980, -340], [-4860, -340], [-4860, 90], [-4000, 90], [-4000, -500], [900, -500], [1230, -500], [1230, -960], [1845, -960], [1845, -560], [5600, -560],
  [5600, -260], [7900, -260], [7900, 20], [5600, 20], [5600, 620], [7700, 620], [7700, 900], [5600, 900], [5600, 1900], [5620, 2500], [5640, 3180], [5800, 3330], [6040, 3290], [6500, 2950], [7600, 2350], [9000, 2100], [10500, 2200], [12500, 2900], [14500, 2600], [17000, 3300], [20480, 2600], [60000, 2600], [60000, 60000], [-60000, 60000]];
/** the Lull: its points from the north to the bay, and how wide it is from quay to quay */
export const RIVER = { wide: 460, points: [[2600, -20400], [1800, -16500], [2900, -13500], [2200, -10800], [400, -9000], [300, -7200], [1500, -5600], [1400, -4200], [900, -2900], [1000, -1600], [1000, -400]] };
export const CANALS = [      // (Oldwater: 100 m from wall to wall, a ring round the Old Lady and two ways out into the bay)
  { name: 'the Long Canal', wide: 100, points: [[-5320, -200], [-5360, -1150], [-5080, -1950], [-5200, -2950], [-5640, -3600], [-5560, -4250]] },
  { name: 'the Ropewalk', wide: 100, points: [[-7100, -160], [-7180, -820], [-6300, -1230], [-5360, -1150], [-4420, -1320]] },
  { name: 'the Candle', wide: 100, points: [[-7180, -820], [-7620, -1900], [-7300, -2950], [-6300, -3330], [-5200, -2950]] },
];
export const ISLANDS = [{ name: 'Bell Island', x: -600, z: 4200, l: 450, w: 300, a: 0, high: 34 }, { name: 'Sandbar Field', x: -11800, z: 6200, l: 2050, w: 460, a: 0, high: 5, flat: true }];
/** Lull Park's lake: an oval */
export const LAKE = { name: "the Swan's Bath", x: -2250, z: -7350, l: 520, w: 250, a: 0.35, level: 12 };

// (the river's middle for every ten metres of z: a smooth line through its points)
const RZ0 = -21000, RN = 2090, RX = new Float64Array(RN), RC = new Float64Array(RN);
{ const P = RIVER.points, n = P.length, lean = j => (P[j + 1][0] - P[j][0]) / (P[j + 1][1] - P[j][1]), d = j => { if (j <= 0) return lean(0); if (j >= n - 1) return 0; const a = lean(j - 1), b = lean(j); return a * b <= 0 ? 0 : 2 * a * b / (a + b); };
  const at = z => { if (z <= P[0][1]) return P[0][0] + (z - P[0][1]) * lean(0); if (z >= P[n - 1][1]) return P[n - 1][0]; let i = 0; while (z > P[i + 1][1]) i++;
    const h = P[i + 1][1] - P[i][1], t = (z - P[i][1]) / h, u = t * t * (3 - 2 * t); return P[i][0] + (P[i + 1][0] - P[i][0]) * u + h * (t * (1 - t) * (1 - t) * d(i) - t * t * (1 - t) * d(i + 1)); };
  for (let i = 0; i < RN; i++) RX[i] = at(RZ0 + i * 10); for (let i = 0; i < RN; i++) { const s = (RX[Math.min(RN - 1, i + 1)] - RX[Math.max(0, i - 1)]) / 20; RC[i] = 1 / Math.sqrt(1 + s * s); } }
const lie = (A, z) => { const u = clamp((z - RZ0) / 10, 0, RN - 1.001), i = u | 0; return A[i] + (A[i + 1] - A[i]) * (u - i); };
/** the middle of the river at that z */
export const riverX = z => lie(RX, z);
/** which way one goes straight ACROSS it there, radians (0: due east) */
export const riverTurn = z => Math.atan2(-(riverX(z + 40) - riverX(z - 40)), 80);

const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], ex = x - a[0], ez = z - a[1], t = clamp((ex * dx + ez * dz) / (dx * dx + dz * dz || 1), 0, 1), u = ex - dx * t, v = ez - dz * t; return Math.sqrt(u * u + v * v); };
const lineD = (x, z, P) => { let m = 1e9; for (let i = 1; i < P.length; i++) { const d = segD(x, z, P[i - 1], P[i]); if (d < m) m = d; } return m; };
// (the coast, square by square of 640 m: only the pieces that can be the nearest are asked)
const TQ = 640, coastTiles = new Map(), inPoly = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
function coastTile(x, z) { const i = Math.floor(x / TQ), j = Math.floor(z / TQ), k = (j + 512) * 1024 + i + 512; let t = coastTiles.get(k); if (t) return t; const cx = (i + 0.5) * TQ, cz = (j + 0.5) * TQ, D = COAST.map((p, n) => segD(cx, cz, p, COAST[(n + 1) % COAST.length])), m = Math.min(...D);
  t = { list: D.map((d, n) => [d, n]).filter(q => q[0] <= m + 910).map(q => q[1]), sign: m > 455 ? (inPoly(cx, cz, COAST) ? 1 : -1) : 0 }; coastTiles.set(k, t); return t; }
const coast = (x, z) => { const t = coastTile(x, z), L = t.list; let m = 1e9; for (let i = 0; i < L.length; i++) { const n = L[i], d = segD(x, z, COAST[n], COAST[n + 1 < COAST.length ? n + 1 : 0]); if (d < m) m = d; } return m * (t.sign || (inPoly(x, z, COAST) ? 1 : -1)); };
const oval = (x, z, o) => { const dx = x - o.x, dz = z - o.z, c = Math.cos(o.a), s = Math.sin(o.a), u = dx * c + dz * s, v = dz * c - dx * s; if (o.flat) return o.w - Math.hypot(Math.max(Math.abs(u) - o.l + o.w, 0), v); return (1 - Math.sqrt((u / o.l) ** 2 + (v / o.w) ** 2)) * o.w; };
/** metres to the nearest quay or beach: over 0 IN the water (sea, bay, river, canals), under 0 on land. Lull Park's lake is not in it (`lake`) */
export function shore(x, z) {
  let d = coast(x, z);
  if (z < 600 && d < 230) { const r = 230 - Math.abs(x - lie(RX, z)) * lie(RC, z), e = z > -400 ? Math.min(r, -170 - z) : r; if (e > d) d = e; }
  if (x < -4000 && x > -8300 && z < 300 && z > -4800) for (const c of CANALS) { const e = 50 - lineD(x, z, c.points); if (e > d) d = e; }
  if (d > 0 && z > 3000) for (const i of ISLANDS) { const e = oval(x, z, i); if (-e < d) d = -e; }
  return d;
}
/** the same for Lull Park's lake */
export const lake = (x, z) => oval(x, z, LAKE);
/** is it in the river (and not in the bay)? */
export const inRiver = (x, z) => z < -500 && Math.abs(x - riverX(z)) * lie(RC, z) < 230;

// ---- the streets one can fly in: from wall to wall `wide`. The last two are LAND's: the ways in and out of the Crescent
export const AVENUES = [
  { name: 'First Avenue', x0: -3000, z0: -5560, x1: -3000, z1: -500, wide: 200 }, { name: "Founders' Avenue", x0: -1500, z0: -5480, x1: -1500, z1: -500, wide: 240 }, { name: 'Third Avenue', x0: 0, z0: -5560, x1: 0, z1: -500, wide: 200 },
  { name: 'Market Street', x0: -3820, z0: -1500, x1: 780, z1: -1500, wide: 200 }, { name: 'Cross Street', x0: -3820, z0: -3000, x1: 700, z1: -3000, wide: 200 }, { name: 'North Street', x0: -3820, z0: -4500, x1: 1200, z1: -4500, wide: 200 },
  { name: 'Mirror Lane', x0: 1290, z0: -3300, x1: 2300, z1: -3300, wide: 170 }, { name: 'Glass Walk', x0: 3400, z0: -2200, x1: 3400, z1: -560, wide: 170 },
];
/** two crooked old streets that run slantwise through the blocks: narrow, for the brave */
export const SLANTS = [{ name: 'the Slant', x0: -1330, z0: -1670, x1: -170, z1: -2830, wide: 70 }, { name: 'Needle Row', x0: -1720, z0: -3220, x1: -2830, z1: -4330, wide: 70 }];
/** the squares where avenues cross: r is HALF of their side (the Rond: its radius) */
export const SQUARES = [
  { name: 'Cooper Square', x: -3000, z: -1500, r: 210 }, { name: 'Clock Square', x: -1500, z: -1500, r: 210 }, { name: 'Ferry Square', x: 0, z: -1500, r: 210 }, { name: 'Penny Square', x: -3000, z: -3000, r: 210 }, { name: 'the Rond', x: -1500, z: -3000, r: 360, round: true },
  { name: 'Landing Square', x: 0, z: -3000, r: 210 }, { name: 'Garden Square', x: -3000, z: -4500, r: 210 }, { name: 'Court Square', x: -1500, z: -4500, r: 210 }, { name: 'Station Square', x: 0, z: -4500, r: 210 },
];
export const CRESCENT = { name: 'the Crescent', x: 3400, z: -3300, r: 1100, wide: 220 };
/** the elevated freeway, a closed line: [x, z, metres the deck stands over the water] */
export const LOOP = { name: 'the Loop', wide: 45, deck: 40, points: [[-3850, -650, 40], [-3850, -5600, 40], [-3500, -5890, 40], [-1500, -5950, 40], [500, -5900, 48], [1420, -5880, 58], [2300, -5830, 48], [4950, -5740, 40], [5300, -5400, 40], [5300, -1050, 40], [5080, -780, 40], [3000, -650, 40], [2050, -555, 52], [1500, -500, 64], [600, -468, 64], [-300, -440, 48], [-1500, -430, 40], [-3560, -430, 40]] };

// ---- the bridges. The Six run from bank to bank (from, to: where they land, 40 m inland); `clear`: metres of air under the middle, `deck`: metres the road stands over the water
const over = (name, z, kind, clear, deck, wide, more) => { const x = riverX(z), a = more?.square ? riverTurn(z) : 0, l = 230 / (more?.square ? 1 : Math.max(0.5, Math.cos(riverTurn(z)))) + 40, c = Math.cos(a), s = Math.sin(a); return { name, z, x, kind, clear, deck, wide, a, from: [x - c * l, z - s * l], to: [x + c * l, z + s * l], ...more }; };
export const BRIDGES = [
  over('First Bridge', -1100, 'draw', 14, 18, 34), over('Second Bridge', -2200, 'arch', 62, 68, 30), over('Third Bridge', -3500, 'stone', 48, 58, 32, { middle: 120, arches: 5 }), over('Fourth Bridge', -4900, 'pylon', 52, 56, 36, { high: 240 }),
  over('Fifth Bridge', -6300, 'truss', 50, 54, 18, { rail: true }), over('Sixth Bridge', -9700, 'freeway', 70, 76, 45, { square: true }),
];
/** the Long One: its deck's line, its four towers */
export const LONG_ONE = { name: 'the Long One', kind: 'suspension', deck: 80, wide: 40, high: 340, points: [[-7200, 3000], [-5000, 3400], [-2800, 3800], [-600, 3990], [1600, 3900], [3800, 3550], [5800, 3200]], towers: [[-5000, 3400], [-2800, 3800], [1600, 3900], [3800, 3550]] };

// ---- things that stand by themselves. r: metres round it that stay free of other houses; foot: half as wide as its foot; who builds it
export const LANDMARKS = [
  { name: 'The Spire', x: -1500, z: -3000, high: 880, foot: 45, r: 0, who: 'works' }, { name: 'City Hall', x: -1500, z: -5650, high: 95, foot: 90, r: 170, who: 'works' }, { name: 'One Charter Place', x: 2050, z: -760, high: 720, foot: 46, r: 120, who: 'works' },
  { name: 'The Old Lady', x: -6200, z: -2300, high: 150, foot: 70, r: 150, who: 'works' }, { name: 'The Wheel', x: -4400, z: 860, high: 160, foot: 30, r: 90, who: 'works' }, { name: 'The Pier', x: -4400, z: 500, l: 400, high: 8, foot: 30, r: 0, who: 'works' },
  { name: 'The Candlesticks', x: 7400, z: -3500, high: 260, foot: 130, r: 330, who: 'works' }, { name: 'Mercy General', x: -6300, z: -7800, high: 70, foot: 110, r: 210, who: 'works' }, { name: 'Greenhead Light', x: -9000, z: 2300, high: 46, foot: 8, r: 80, who: 'works' },
  { name: "Founders' Landing", x: 700, z: -3000, high: 6, foot: 60, r: 130, who: 'works' }, { name: 'Bell Island', x: -600, z: 4200, high: 40, foot: 120, r: 450, who: 'works' }, { name: 'Oldwater Market', x: -4760, z: -2380, high: 22, foot: 70, r: 120, who: 'works' },
];
export const landmark = name => LANDMARKS.find(l => l.name === name);

// ---- the quarters (the light goes by them: `scenery.city.lights`). `box`: x0, z0, x1, z1 of the houses as the plan has it; `edge`: how far its light and its ground reach (a closed line)
export const QUARTERS = [
  { id: 'stacks', name: 'the Stacks', box: [-3700, -5500, 650, -550], edge: [[-4000, -6000], [900, -6000], [1500, -5600], [1400, -4200], [900, -2900], [1000, -1600], [1000, -380], [-4000, -380]], high: [220, 640] },
  { id: 'glasshouse', name: 'the Glasshouse', box: [1700, -5600, 5100, -900], edge: [[900, -6000], [5450, -6000], [5450, -380], [1000, -380], [1000, -1600], [900, -2900], [1400, -4200], [1500, -5600]], high: [200, 520] },
  { id: 'oldwater', name: 'Oldwater', box: [-8200, -4200, -4300, -350], edge: [[-8350, -4500], [-4000, -4500], [-4000, 1100], [-4900, 1100], [-8000, -200], [-8350, -600]], high: [20, 35] },
  { id: 'ironside', name: 'Ironside', box: [5700, -2600, 10400, 1900], edge: [[5450, -4300], [10600, -4300], [10600, 2300], [6000, 3400], [5450, 3400]], high: [10, 24] },
  { id: 'mercy', name: 'Mercy Hill', box: [-7500, -9000, -5100, -6600], edge: [[-7900, -9300], [-4300, -9300], [-4300, -6300], [-7900, -6300]], high: [12, 40] },
  { id: 'terraces', name: 'the Terraces', box: [3500, -12500, 10500, -6200], edge: [[3300, -12800], [10800, -12800], [10800, -6000], [3300, -6000]], high: [9, 18] },
  { id: 'greenhead', name: 'Greenhead', box: [-12500, -6000, -8800, 1500], edge: [[-12800, -6200], [-8350, -6200], [-8350, 2000], [-7000, 3200], [-9400, 2700], [-12800, 1700]], high: [7, 12] },
  { id: 'suburbs', name: 'the suburbs', box: [-14000, -17000, 14000, 2500], edge: [[-14600, -17500], [14600, -17500], [14600, 3200], [-14600, 3200]], high: [6, 10] },
];
/** its number in QUARTERS (and in the light's list) by its id */
export const QUARTER = Object.fromEntries(QUARTERS.map((q, i) => [q.id, i]));
const EDGES = QUARTERS.map(q => { const X = q.edge.map(p => p[0]), Z = q.edge.map(p => p[1]); return [Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)]; });
/** which quarter a place belongs to (its number in QUARTERS), -1: none, out in the hills or the sea. The river and the streets belong to what lies beside them */
export function quarterAt(x, z) { for (let i = 0; i < 8; i++) { const b = EDGES[i]; if (x >= b[0] && x < b[2] && z >= b[1] && z < b[3] && (i === 7 || inPoly(x, z, QUARTERS[i].edge))) return i === 7 && shore(x, z) > 400 ? -1 : i; } return -1; }

// ---- how far inside a street, a square, the Loop or the water a place is: metres over 0 inside, under 0 outside. `street.of`: which one (its entry above, or 'water'), `street.kind`
const WATER = { name: 'water' }, LP = LOOP.points;
export function street(x, z) {
  let d = shore(x, z), of = WATER, kind = 'water';
  if (x > -3900 && x < 5500 && z > -6000 && z < 0) {
    for (let i = 0; i < AVENUES.length; i++) { const a = AVENUES[i], e = a.x0 === a.x1 ? Math.min(a.wide / 2 - Math.abs(x - a.x0), z - a.z0, a.z1 - z) : Math.min(a.wide / 2 - Math.abs(z - a.z0), x - a.x0, a.x1 - x); if (e > d) { d = e; of = a; kind = 'avenue'; } }
    for (let i = 0; i < SQUARES.length; i++) { const q = SQUARES[i], e = q.round ? q.r - Math.hypot(x - q.x, z - q.z) : q.r - Math.max(Math.abs(x - q.x), Math.abs(z - q.z)); if (e > d) { d = e; of = q; kind = 'square'; } }
    for (let i = 0; i < SLANTS.length; i++) { const a = SLANTS[i], dx = a.x1 - a.x0, dz = a.z1 - a.z0, t = clamp(((x - a.x0) * dx + (z - a.z0) * dz) / (dx * dx + dz * dz), 0, 1), e = a.wide / 2 - Math.hypot(x - a.x0 - dx * t, z - a.z0 - dz * t); if (e > d) { d = e; of = a; kind = 'slant'; } }
    { const e = CRESCENT.wide / 2 - Math.abs(Math.hypot(x - CRESCENT.x, z - CRESCENT.z) - CRESCENT.r); if (e > d) { d = e; of = CRESCENT; kind = 'crescent'; } }
    { const e = LOOP.wide / 2 - loopD(x, z); if (e > d) { d = e; of = LOOP; kind = 'loop'; } }
  }
  street.of = of; street.kind = kind; return d;
}
street.of = null; street.kind = '';
/** metres from the middle of the Loop's deck */
export function loopD(x, z) { let m = 1e9; for (let i = 0; i < LP.length; i++) { const d = segD(x, z, LP[i], LP[(i + 1) % LP.length]); if (d < m) m = d; } return m; }

// ---- the lots: what houses may stand on. { q: id of its quarter, x, z: its middle, w, d: HALF its width and depth, a: how it is turned, high: metres the plan wants there, kind, seed: 0 to 1, n: its number },
//   and, where it lies square to north (the Stacks, Ironside), x0, z0, x1, z1 as well.
//   kinds: 'tower' (220 m and more), 'mid' (60 to 200), 'low' (old houses left between the towers), 'plaza' (nothing stands: trees, a fountain), 'glass' (the Glasshouse), 'tile' (Oldwater: a row under one tiled roof), 'shed', 'boxes' (stacks of containers: WORKS'), 'terrace', 'villa', 'mercy'
//   No lot touches a street, a square, water, the Loop or a landmark's own ground. LANES: the smaller streets between them, [x0, z0, x1, z1, wide]; from 50 m on one can fly through.
const made = {}, lanes = {};
/** the four corners of a lot (`k`: so many metres farther out) */
export const outline = (l, k = 0) => { const c = Math.cos(l.a), s = Math.sin(l.a), w = l.w + k, d = l.d + k; return [[-w, -d], [w, -d], [w, d], [-w, d]].map(([u, v]) => [l.x + u * c - v * s, l.z + u * s + v * c]); };
/** what else stays free of houses: the bridges' ramps, 60 m wide and 500 m inland on both banks; the places where the Crown's needles come down (70) */
export const RAMPS = [-1100, -2200, -3500, -4900], NEEDLES = [[-1500, -1500], [-3000, -3000], [0, -4500], [2300, -3300], [-4600, -1900], [700, -3000]];
const kept = (x, z) => { for (let i = 0; i < 4; i++) if (Math.abs(z - RAMPS[i]) < 31 && Math.abs(x - riverX(z)) < 770) return true; for (let i = 0; i < 6; i++) { const n = NEEDLES[i]; if (Math.abs(x - n[0]) < 62 && Math.abs(z - n[1]) < 62) return true; } return false; };
const marked = (x, z) => { for (let i = 0; i < LANDMARKS.length; i++) { const m = LANDMARKS[i], dx = x - m.x, dz = z - m.z; if (dx * dx + dz * dz < m.r * m.r) return true; } return false; };
const taken = (x, z, quay) => { const s = street(x, z); if (s > 0.5) return true; return (s > -quay && shore(x, z) > -quay) || (x > -4000 && x < 5500 && z < 0 && z > -6200 && loopD(x, z) < 38) || lake(x, z) > -20 || marked(x, z) || kept(x, z); };
// (a lot that touches something gives way on that side, six metres at a time; under `least` nothing is left of it)
function fit(l, quay, least) {
  const c = Math.cos(l.a), s = Math.sin(l.a), P = (u, v) => (taken(l.x + u * c - v * s, l.z + u * s + v * c, quay) ? 1 : 0);
  for (let k = 0; k < 60; k++) { if (l.w * 2 < least || l.d * 2 < least) return null; let U0 = 0, U1 = 0, V0 = 0, V1 = 0;
    for (let i = 0; i <= 4; i++) { const t = i / 2 - 1; V0 += P(l.w * t, -l.d); V1 += P(l.w * t, l.d); U0 += P(-l.w, l.d * t); U1 += P(l.w, l.d * t); }
    const m = Math.max(U0, U1, V0, V1); if (!m) return l; let u = 0, v = 0; if (m === U0) { l.w -= 3; u = 3; } else if (m === U1) { l.w -= 3; u = -3; } else if (m === V0) { l.d -= 3; v = 3; } else { l.d -= 3; v = -3; } l.x += u * c - v * s; l.z += u * s + v * c; }
  return null;
}
const MAKE = {
  // downtown: every block between the avenues is cut in two, and each half again, never in the middle: two slots a man can fly, then alleys
  * stacks() { const r = dice(7001), out = [], L = lanes.stacks = [], X = [[-3700, -3100], [-2900, -1620], [-1380, -100], [100, 1260]], Z = [[-1400, -560], [-2900, -1600], [-4400, -3100], [-5520, -4600]];
    const cut = function* (x0, z0, x1, z1, n) { const w = x1 - x0, d = z1 - z0, long = Math.max(w, d), stop = n < 3 ? 230 : 112 + 78 * r();
      if (long <= stop || Math.min(w, d) < 40) { const l = fit({ q: 'stacks', x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: w / 2, d: d / 2, a: 0 }, 46, 40); if (!l || l.x > riverX(l.z) - 230) return;
        const heart = Math.max(Math.exp(-(((l.x + 1500) / 900) ** 2 + ((l.z + 3000) / 1100) ** 2)), 0.75 * Math.exp(-(((l.x + 1500) / 420) ** 2)), 0.6 * Math.exp(-((l.x / 380) ** 2 + ((l.z + 1500) / 700) ** 2))), size = Math.min(l.w, l.d) * 2, k = r();
        l.seed = r(); l.kind = k < 0.055 && size > 60 ? 'plaza' : k < 0.20 ? 'low' : k < 0.34 || size < 52 ? 'mid' : 'tower';
        l.high = l.kind === 'plaza' ? 0 : l.kind === 'low' ? 18 + 26 * r() : l.kind === 'mid' ? 70 + 130 * r() : Math.min(640, 220 + (120 + 300 * heart) * Math.pow(r(), 0.8) + 170 * heart * smooth(60, 110, size) * r()); out.push(l); yield; return; }
      const g = n === 0 ? 58 + 12 * r() : n === 1 ? 50 + 10 * r() : n < 4 ? 30 + 10 * r() : 24, t = 0.40 + 0.20 * r();
      if (w >= d) { const m = x0 + w * t; L.push([m, z0, m, z1, g]); yield* cut(x0, z0, m - g / 2, z1, n + 1); yield* cut(m + g / 2, z0, x1, z1, n + 1); } else { const m = z0 + d * t; L.push([x0, m, x1, m, g]); yield* cut(x0, z0, x1, m - g / 2, n + 1); yield* cut(x0, m + g / 2, x1, z1, n + 1); } };
    for (const [x0, x1] of X) for (const [z0, z1] of Z) yield* cut(x0, z0, x1, z1, 0);
    return out; },
  // mirror towers on rings about the Crescent's middle, far apart; eight ways lead out like spokes. In the middle a round garden
  * glasshouse() { const r = dice(7002), out = [], L = lanes.glasshouse = [], C = CRESCENT, RINGS = [[330, 62], [600, 66], [880, 74], [1322, 78], [1545, 76], [1780, 74], [2020, 74], [2270, 72], [2520, 70]];
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.39; L.push([C.x + Math.cos(a) * 230, C.z + Math.sin(a) * 230, C.x + Math.cos(a) * 980, C.z + Math.sin(a) * 980, 56], [C.x + Math.cos(a) * 1220, C.z + Math.sin(a) * 1220, C.x + Math.cos(a) * 2300, C.z + Math.sin(a) * 2300, 60]); }
    for (const [R, half] of RINGS) { yield; const n = Math.floor(6.2832 * R / (half * 2 + 74)), off = r(); for (let i = 0; i < n; i++) { const a = (i + off) / n * 6.2832 + (r() - 0.5) * 0.02, x = C.x + Math.cos(a) * R, z = C.z + Math.sin(a) * R, u = r(), v = r(), k = r(); if (x < 1500 || x > 5200 || z < -5700 || z > -620) continue; let s = ((a - 0.39) / (Math.PI / 4) % 1 + 1) % 1; s = Math.min(s, 1 - s) * Math.PI / 4 * R; if (s < 58) continue;
        const l = fit({ q: 'glasshouse', x, z, w: half * (0.62 + 0.36 * u), d: half * (0.62 + 0.34 * v), a: a + Math.PI / 2 }, 46, 46); if (!l) continue; l.seed = r(); const near = Math.exp(-(((R - 1100) / 420) ** 2)); l.kind = k < 0.07 ? 'plaza' : k < 0.15 ? 'mid' : 'glass'; l.high = l.kind === 'plaza' ? 0 : l.kind === 'mid' ? 60 + 90 * r() : 200 + 320 * Math.pow(r(), 1.1) * (0.55 + 0.45 * near); out.push(l); } }
    return out; },
  // the old town: three lies of streets, one between each pair of canals; rows under one roof, courts, crooked lanes
  * oldwater() { const r = dice(7003), out = [], P = [-6200, -2300]; lanes.oldwater = [];
    const part = (x, z) => { const e = Math.hypot((x - P[0]) / 1.15, z - P[1]); return e < 1020 ? 0 : x > -5250 ? 1 : 2; };
    for (const [n, t] of [0.21, -0.09, 0.52].entries()) { const c = Math.cos(t), s = Math.sin(t); let v = -3600; while (v < 3600) { yield; const deep = 17 + 9 * r(), gap = r() < 0.22 ? 30 + 10 * r() : 15 + 7 * r(); let u = -3600 + 60 * r(); v += deep; while (u < 3600) { const w = 26 + 34 * r(); u += w; const x = -6250 + u * c - v * s, z = -2275 + u * s + v * c; u += w + (r() < 0.24 ? 22 + 10 * r() : 9); if (x < -8200 || x > -4100 || z < -4250 || z > 20 || part(x, z) !== n) continue;
          const l = fit({ q: 'oldwater', x, z, w, d: deep, a: t + (r() - 0.5) * 0.05 }, 13, 18); if (!l) continue; l.seed = r(); l.kind = r() < 0.03 ? 'plaza' : 'tile'; l.high = l.kind === 'plaza' ? 0 : 20 + 15 * Math.pow(r(), 1.5); out.push(l); } v += deep + gap; } }
    return out; },
  // the docks: long sheds in the back rows, containers by the quays
  * ironside() { const r = dice(7004), out = []; lanes.ironside = [];
    for (let z = -2560; z < 1900; z += 118) for (let x = 5700; x < 10400;) { if (out.length % 8 === 0) yield; const w = 60 + 70 * r(), d = 34 + 12 * r(), l = fit({ q: 'ironside', x: x + w, z: z + 44, w, d, a: 0 }, 62, 34); x += w * 2 + (r() < 0.3 ? 62 : 26); if (!l) continue; const s = shore(l.x, l.z); l.seed = r(); l.kind = s > -330 && l.x < 8200 ? 'boxes' : r() < 0.06 ? 'plaza' : 'shed'; l.high = l.kind === 'boxes' ? 8 + 10 * r() : l.kind === 'plaza' ? 0 : 11 + 12 * r(); out.push(l); }
    return out; },
  * mercy() { const r = dice(7005), out = []; lanes.mercy = [];
    for (let k = 0; k < 9; k++) { const R = 330 + k * 118, n = Math.floor(6.2832 * R / 118); for (let i = 0; i < n; i++) { if (r() < 0.16) continue; const a = (i + 0.5 * (k & 1)) / n * 6.2832, l = fit({ q: 'mercy', x: -6300 + Math.cos(a) * R, z: -7800 + Math.sin(a) * R, w: 26 + 18 * r(), d: 13 + 8 * r(), a: a + Math.PI / 2 }, 20, 18); if (!l || quarterAt(l.x, l.z) !== 4) continue; l.seed = r(); l.kind = 'mercy'; l.high = 12 + 28 * r() * r(); out.push(l); } }
    return out; },
  // house over house up the hill: rows along it, bent as the hill is
  * terraces() { const r = dice(7006), out = []; lanes.terraces = [];
    for (let j = 0; j < 62; j++) { if (j % 4 === 0) yield; let x = 3500 + 90 * r(); const z0 = -6260 - j * 100; while (x < 10500) { const w = 24 + 34 * r(), a = 0.16 * Math.sin(x / 900 + j * 0.05) + 0.05 * Math.sin(x / 310), z = z0 + 210 * Math.cos(x / 1300) - 60; x += w; if (r() < 0.74 && z > -12500) { const l = fit({ q: 'terraces', x, z: z + 30 * (r() - 0.5), w: w * (0.6 + 0.4 * r()), d: 9 + 5 * r(), a: a + 0.10 * (r() - 0.5) }, 20, 16); if (l && quarterAt(l.x, l.z) === 5) { l.seed = r(); l.kind = 'terrace'; l.high = 9 + 9 * r(); out.push(l); } } x += w + (r() < 0.2 ? 34 : 12); } }
    return out; },
  * greenhead() { const r = dice(7007), out = []; lanes.greenhead = [];
    for (let z = -5900; z < 1900; z += 150) for (let x = -12500; x < -8500; x += 150) { if (r() < 0.45) continue; const l = fit({ q: 'greenhead', x: x + 90 * r(), z: z + 90 * r(), w: 9 + 9 * r(), d: 7 + 5 * r(), a: r() * 3.14 }, 40, 12); if (!l || quarterAt(l.x, l.z) !== 6) continue; l.seed = r(); l.kind = 'villa'; l.high = 7 + 5 * r(); out.push(l); }
    return out; },
  * suburbs() { lanes.suburbs = []; return []; },      // (the small houses out there are no list: `suburb` says where they stand, `parishTurn` how)
};
/** four corners in the Stacks where the Charter has put a gun on the roof (61, Rush Hour): the house there is 110 to 150 m high whatever else grows around it (`fixed` on its lot: high as it says) */
export const ROOFS = [[225, -1612, 128], [-112, -3225, 142], [-3225, -2888, 118], [-1262, -4612, 136]];
const making = {}, work = id => making[id] ??= MAKE[id](), kept1 = (id, L) => { made[id] = L; making[id] = null; made[id].forEach((l, n) => { l.n = n; if (l.a === 0) { l.x0 = l.x - l.w; l.x1 = l.x + l.w; l.z0 = l.z - l.d; l.z1 = l.z + l.d; } }); if (id === 'stacks') for (const [x, z, h] of ROOFS) { let b = null, m = 1e9; for (const l of L) { const d = Math.hypot(Math.max(l.x0 - x, 0, x - l.x1), Math.max(l.z0 - z, 0, z - l.z1)); if (d < m) { m = d; b = l; } } b.kind = 'mid'; b.high = h; b.fixed = true; } };
const lots = id => { if (!made[id]) { const it = work(id); let r; do r = it.next(); while (!r.done); if (!made[id]) kept1(id, r.value); } return made[id]; };
/** the same in small steps, for who makes a picture meanwhile: yield* prepare() before the first BLOCKS */
export function* prepare() { for (const q of QUARTERS) while (!made[q.id]) { const r = work(q.id).next(); if (r.done) { if (!made[q.id]) kept1(q.id, r.value); } else yield; } }
/** BLOCKS.stacks, BLOCKS.glasshouse ...: the lots of a quarter (worked out when first asked for: some hundredths of a second) */
export const BLOCKS = {}; export const LANES = {};
for (const q of QUARTERS) { Object.defineProperty(BLOCKS, q.id, { enumerable: true, get: () => lots(q.id) }); Object.defineProperty(LANES, q.id, { enumerable: true, get: () => (lots(q.id), lanes[q.id]) }); }

// ---- the suburbs: streets 18 m wide round blocks of 204 x 92 m, two rows of houses back to back; the blocks lie another way in each parish of 1,600 m. The ground's picture has the same streets, the same roofs
export const PARISH = 1600, YARD = { block: [204, 92], street: 18, lot: 24 };
const hash = (i, j, k = 0) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// (here and there a wood or a common has been left between the houses)
const wave = (x, z) => { const u = x / 760, v = z / 760, i = Math.floor(u), j = Math.floor(v), a = smooth(0, 1, u - i), b = smooth(0, 1, v - j), h = (p, q) => hash(p, q, 9); return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b - 0.10; };
/** which way the blocks lie in the parish of that place, radians */
export const parishTurn = (x, z) => (hash(Math.floor(x / PARISH), Math.floor(z / PARISH), 5) - 0.5) * 1.1;
/** is it built over with small houses there? 0 to 1 (none in the other quarters, the water, the park, the high hills) */
export function suburb(x, z) { if (quarterAt(x, z) !== 7 || shore(x, z) > -60) return 0; if (x > -3700 && x < 100 && z > -8700 && z < -5950) return 0; const out = Math.max(Math.abs(x) - 11500, -14500 - z, 0); return smooth(3000, 300, out) * smooth(0.055, 0.11, wave(x, z)); }
/** Lull Park */
export const PARK = { name: 'Lull Park', x0: -3600, z0: -8600, x1: 0, z1: -6000 };
export const BASE = { name: 'Sandbar Field', x: -11800, z: 6200, heading: 0, height: 5.3, length: 3000 };      // (height: the top of the slab, city-things-shore.js. heading: radians, as every airfield's, and so that the halls lie at -v (src/base.js). It said 90, meaning degrees: the take-off and the landing ran slantwise over open water)
export const MORROW = { x: -1000, z: 12500 };
/** where the Crown hangs, and the ring of cloud before it is seen */
export const CROWN = { x: -600, z: -2800, halo: 2700, bare: 1700, low: 1050 };
/** the ground a street or a lot stands on: metres over the water, and the quays' edge. (The hills are city-shape.js's) */
export const LEVEL = { stacks: 12, glasshouse: 12, oldwater: 6, ironside: 6, quay: 4 };
