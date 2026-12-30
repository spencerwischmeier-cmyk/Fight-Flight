// Every house of Halcyon as plain numbers (act 7, TOWERS): where it stands, how high, how wide, which front it wears, what lies on its roof. One long list, sixteen numbers a piece (a tower is one to eight pieces: foot, shaft, steps, crown, tanks). No page, no
// three.js: runs in Node (what is hit: city-solid.js) and on the page (what is seen: city-towers.js). The same dice every time. Metres from the country's middle, x to the east, z to the south. The lots are LAND's (city-plan.js).   docs/CITY-TOWERS.md
//   houses(ground) -> { P: Float32Array (N numbers each), n, chunks, lamps, tall, hits (x, z, foot, height, half width, half depth, cos, sin, is it One Charter Place) }      all of them; ground(x, z): metres over the water
//   housesIn(ground)     the same as a generator that stops for breath
//   towers()                                                                                 the same form, only what a jet can meet: the Stacks, the Glasshouse, the Spire, One Charter Place
import { BLOCKS, LEVEL, QUARTER, riverX } from './city-plan.js';
export const N = 8;
// a piece: x, z, foot, height | half its width and depth (each in whole steps of 5 cm: width + 4096 * depth), which way it lies (radians), look (front + 16 * quarter + 128 * roof + 512 * kind + 4096 * its seed, 0 to 255 + 2^20 if it is of One Charter Place, 2^21 if its foot), colour (three bytes, 128: as the picture has it)
export const BOX = 0, ROUND = 1, GABLE = 2;                                      // shapes
export const WALL = 0, MAST = 1, PLAIN = 2, CROWN = 3, TILES = 4, SHED = 5;      // kinds (WALL: windows; PLAIN: a painted box; CROWN: one that is lit from inside after dark; TILES: a gable with a tiled roof)
export const FRONT = { glass: 0, bronze: 1, stone: 2, brick: 3, balconies: 4, concrete: 5, oldtown: 6, roofs: 7, mirror: 8, black: 9, ribbon: 10, fins: 11, plaster: 12 };
export const CELL = { glass: [2.6, 4.0], bronze: [2.9, 3.9], stone: [3.4, 3.8], brick: [2.5, 3.3], balconies: [7.4, 3.1], concrete: [3.35, 3.7], oldtown: [7.6, 3.7], roofs: [9, 9], mirror: [3.0, 4.0], black: [3.0, 4.2], ribbon: [3.2, 3.9], fins: [1.6, 4.0], plaster: [3.0, 3.1] };
export const CHUNK = 400;
let seed = 1; const R = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const start = b => { seed = Math.floor(b.seed * 2147483647) ^ Math.round(b.x * 7.3) ^ Math.round(b.z * 3.1) << 8; R(); }, among = (a, b) => a + (b - a) * R(), pick = l => l[Math.floor(R() * l.length)], clamp = (x, a, b) => (x < a ? a : x > b ? b : x), chance = p => R() < p;
const pickOf = o => { let s = 0; for (const k in o) s += o[k]; s *= R(); for (const k in o) if ((s -= o[k]) <= 0) return k; return Object.keys(o)[0]; };

let list = [], lamps = [], tall = [], Q = 0;
// one piece. cls: 0 it stands (seen from everywhere), 1 a small thing, seen from near only, 2 near by in place of 3, which is the same from afar, 4 in place of that from farther still
function put(shape, x, z, a, y, h, w, d, front, tint, { kind = WALL, roof = 0, cls = 0, s = R(), hit = cls === 0 } = {}) { list.push({ shape, cls, hit, x, z, y, h, hw: w / 2, hd: d / 2, c: Math.cos(a), s: Math.sin(a), a, look: FRONT[front] + 16 * Q + 128 * roof + 512 * kind + 4096 * Math.floor(s * 255.99), tint }); }
const at = (o, u, v) => [o.x + u * Math.cos(o.a) - v * Math.sin(o.a), o.z + u * Math.sin(o.a) + v * Math.cos(o.a)];
const GLASS = [[0.62, 0.78, 0.86], [0.50, 0.70, 0.86], [0.66, 0.84, 0.80], [0.74, 0.80, 0.84], [0.42, 0.52, 0.62], [0.56, 0.72, 0.68], [0.80, 0.86, 0.90]], STONE = [[1.02, 0.99, 0.95], [0.88, 0.86, 0.82], [1.05, 0.96, 0.84], [0.78, 0.78, 0.78], [0.95, 0.86, 0.76]], BRICK = [[0.74, 0.70, 0.68], [0.62, 0.66, 0.70], [0.86, 0.90, 0.78], [0.50, 0.50, 0.52], [0.95, 1.05, 1.0]], BRONZE = [[1, 1, 1], [0.72, 0.78, 0.86], [0.55, 0.56, 0.60], [1.1, 1.02, 0.92]], CONCRETE = [[1, 1, 1], [1.16, 1.12, 1.06], [0.82, 0.84, 0.88], [1.2, 1.16, 1.12]], WHITE = [[1, 1, 1], [0.96, 0.93, 0.88], [0.86, 0.90, 0.94], [1.0, 0.95, 0.86]];
const TINTS = { glass: GLASS, mirror: GLASS, fins: GLASS, ribbon: WHITE, bronze: BRONZE, stone: STONE, brick: BRICK, concrete: CONCRETE, balconies: WHITE, black: [[0.10, 0.105, 0.115]], oldtown: [[1, 1, 1]], plaster: WHITE }, GREY = [0.20, 0.20, 0.205], PALE = [0.42, 0.42, 0.41];

// what lies on a roof: a stair's house, tanks, boxes with fans; seen from near
function top(x, z, a, y, w, d, front) {
  const o = { x, z, a }, n = Math.min(4, 1 + Math.floor(w * d / 520)); if (w < 11 || d < 11) return;
  for (let i = 0; i < n; i++) {
    const u = (R() - 0.5) * (w - 9), v = (R() - 0.5) * (d - 9), [px, pz] = at(o, u, v), old = front === 'brick' || front === 'stone';
    if (old && i === 0 && chance(0.7)) { put(ROUND, px, pz, a, y + 2.6, 4.8, 4.6, 4.6, 'plaster', [0.17, 0.11, 0.07], { kind: PLAIN, cls: 1 }); put(BOX, px, pz, a, y, 2.6, 3.4, 3.4, 'plaster', [0.06, 0.055, 0.05], { kind: PLAIN, cls: 1 }); }
    else if (i === 1) put(BOX, px, pz, a, y, among(3, 5), among(5, 9), among(4, 7), 'plaster', pick([GREY, PALE, [0.30, 0.29, 0.27]]), { kind: PLAIN, cls: 1 });
    else put(BOX, px, pz, a, y, among(1.6, 3.2), among(3, 8), among(2.5, 5), 'plaster', pick([PALE, GREY, [0.36, 0.37, 0.38]]), { kind: PLAIN, cls: 1 });
  }
}
const mast = (x, z, y, h, w = 1.6) => { put(BOX, x, z, 0, y, h, w, w, 'plaster', [0.32, 0.32, 0.33], { kind: MAST, hit: false }); lamps.push([x, y + h, z, 1]); };
const beacon = (o, u, v, y) => { const p = at(o, u, v); lamps.push([p[0], y + 1.5, p[1], 0]); };

// one tower, w by d (whole metres) and h metres high
function tower(o, w, d, h, style) {
  const y = (LEVEL[o.q] ?? 12) - 1, a = o.a ?? 0, front = style ?? (h > 330 ? pickOf({ glass: 42, fins: 20, mirror: 14, bronze: 10, stone: 11, ribbon: 3 }) : h > 150 ? pickOf({ glass: 25, bronze: 14, stone: 21, concrete: 13, ribbon: 9, balconies: 9, fins: 9 }) : pickOf({ brick: 34, stone: 22, concrete: 20, balconies: 14, glass: 10 })), k0 = among(0.92, 1.08), tint = pick(TINTS[front]).map(c => c * k0), s = R(), roof = Math.floor(R() * 4);
  const T = { s, roof }, big = h > 200; tall.push({ x: o.x, z: o.z, h: y + h, w, d, a, q: Q, front });
  if (big && Math.min(w, d) > 50 && chance(0.45)) { const p = among(14, 30); put(BOX, o.x, o.z, a, y, p, w, d, chance(0.5) ? 'stone' : front === 'mirror' || front === 'fins' ? 'glass' : front, tint, { roof: 3 }); w *= among(0.74, 0.88); d *= among(0.74, 0.88); }
  if (front === 'stone' || front === 'brick') {      // steps back as it climbs, as they built in 1930
    const k = h > 260 ? 5 : h > 120 ? 3 + Math.floor(R() * 2) : h > 60 && chance(0.5) ? 2 : 1; let y0 = y, ww = w, dd = d, left = h;
    for (let i = 0; i < k; i++) { const hh = i === k - 1 ? left : left * among(0.40, 0.58); put(BOX, o.x, o.z, a, y0, hh, ww, dd, front, tint, T); y0 += hh; left -= hh; if (i < k - 1) { ww *= among(0.72, 0.86); dd *= among(0.72, 0.86); } }
    if (h > 260) { put(BOX, o.x, o.z, a, y0, 16, ww * 0.55, dd * 0.55, front, tint, { ...T, kind: chance(0.35) ? CROWN : WALL }); put(BOX, o.x, o.z, a, y0 + 16, 12, ww * 0.30, dd * 0.30, 'plaster', [0.12, 0.20, 0.17], { kind: PLAIN }); mast(o.x, o.z, y0 + 28, among(24, 52), 1.8); } else top(o.x, o.z, a, y0, ww, dd, front); return;
  }
  const form = big ? pickOf(front === 'balconies' ? { plain: 1 } : { plain: 30, twin: 18, taper: 16, round: front === 'bronze' || front === 'concrete' ? 0 : 13, notch: 20 }) : pickOf({ plain: 70, twin: 30 });
  let ty = y + h, tw = w, td = d, tx = o.x, tz = o.z;
  if (form === 'round') { put(ROUND, o.x, o.z, a, y, h, w, d, front, tint, T); tw *= 0.6; td *= 0.6; }
  else if (form === 'twin') { const h2 = h * among(0.70, 0.90), [x1, z1] = at(o, -w * 0.24, 0), [x2, z2] = at(o, w * 0.24, d * 0.05); put(BOX, x1, z1, a, y, h, w * 0.52, d, front, tint, T); put(BOX, x2, z2, a, y, h2, w * 0.52, d * 0.84, front, tint, { ...T, roof: (roof + 1) % 4 }); top(x2, z2, a, y + h2, w * 0.5, d * 0.8, front); tx = x1; tz = z1; tw = w * 0.5; }
  else if (form === 'taper') { const h1 = h * among(0.42, 0.58), h2 = h * among(0.24, 0.30); put(BOX, o.x, o.z, a, y, h1, w, d, front, tint, T); put(BOX, o.x, o.z, a, y + h1, h2, w * 0.84, d * 0.84, front, tint, T); put(BOX, o.x, o.z, a, y + h1 + h2, h - h1 - h2, w * 0.66, d * 0.66, front, tint, T); tw = w * 0.62; td = d * 0.62; }
  else if (form === 'notch') { put(BOX, o.x, o.z, a, y, h, w, d * 0.72, front, tint, T); put(BOX, o.x, o.z, a, y, h - 13, w * 0.72, d, front, tint, T); tw = w * 0.7; td = d * 0.7; }
  else put(BOX, o.x, o.z, a, y, h, w, d, front, tint, T);
  if (big) {      // the storey of machines on top, dark or lit from inside; some with a mast
    const c = among(7, 16); put(BOX, tx, tz, a, ty, c, tw * 0.78, td * 0.78, front === 'balconies' ? 'plaster' : 'fins', tint.map(q => q * 0.8), { kind: chance(0.13) ? CROWN : PLAIN, roof: 1 }); ty += c; const o2 = { x: tx, z: tz, a }; beacon(o2, tw * 0.38, td * 0.38, ty); beacon(o2, -tw * 0.38, -td * 0.38, ty);
    if (h > 380 && chance(0.6)) mast(tx, tz, ty, among(30, 85), among(1.6, 3)); else top(tx, tz, a, ty, tw * 0.78, td * 0.78, front);
  } else top(tx, tz, a, ty, tw, td, front);
}
// (the bridges' ramps come down to the streets: a strip of sixty metres, five hundred inland on either bank, stays free)
const RAMPS = [-1100, -2200, -3500, -4900], ramp = (x, z, r) => { for (const q of RAMPS) if (Math.abs(z - q) < 30 + r) { const d = Math.abs(x - riverX(q)) - 230; if (d < 500 + r) return true; } return false; };
// downtown is a mountain: round the Rond 450 to 600 m and slim, 90 to 200 at its edges, with sky between; along the avenues a wall all the same
const peak = (x, z) => { const d = Math.hypot((x + 1500) * 0.92, z + 3000); return Math.exp(-((d / 1500) ** 2)); };
function stacks(b) {
  if (b.kind === 'plaza' || ramp(b.x, b.z, b.d)) return; start(b); let w = 2 * b.w - among(3, 9), d = 2 * b.d - among(3, 9); const k = peak(b.x, b.z), r = R(), h0 = b.kind === 'low' ? among(26, 70) : (105 + 400 * k) * (r < 0.16 ? among(0.34, 0.55) : r > 0.90 ? among(1.18, 1.34) : among(0.74, 1.16)), h = Math.min(h0, 612);
  if (h > 340) { const q = Math.min(1, 62 / Math.min(w, d)); w = Math.min(w * Math.max(q, 0.62), 84); d = Math.min(d * Math.max(q, 0.62), 84); } if (h > 90 && Math.min(w, d) > 24) tower(b, Math.min(w, 128), Math.min(d, 128), Math.min(h, Math.min(w, d) * 9.8)); else tower(b, w, d, Math.min(h, Math.min(w, d) * 9.5));
}
function glasshouse(b) { if (b.kind === 'plaza' || ramp(b.x, b.z, Math.max(b.w, b.d))) return; start(b); const w = 2 * b.w - among(4, 14), d = 2 * b.d - among(4, 14); tower(b, Math.min(w, 122), Math.min(d, 122), Math.min(b.high, Math.min(w, d) * 9.5), pickOf({ mirror: 58, glass: 20, fins: 14, ribbon: 5, balconies: 5 })); }

// houses in rows with tiled roofs; a deep lot has a yard in its middle. Seen from afar a lot is one low lump, or two
const TILE = [[0.23, 0.115, 0.072], [0.19, 0.115, 0.082], [0.29, 0.175, 0.118], [0.20, 0.150, 0.118], [0.150, 0.095, 0.068], [0.098, 0.102, 0.108], [0.080, 0.077, 0.076], [0.27, 0.215, 0.165], [0.110, 0.160, 0.130]];      // (clay, dust, pale clay, weathered, brown, slate, tar, sand, old copper: LAND, 23:30, for the lead: from afar it was one red carpet)
let land = () => 6;
function oldwater(b) {
  if (b.kind === 'plaza') return; start(b); const y = land(b.x, b.z) - 1, W = 2 * b.w, D = 2 * b.d, rows = D > 27 ? 2 : 1, deep = rows === 2 ? Math.min(13.5, D * 0.36) : D * 0.92, T0 = pick(TILE), H0 = b.high * 0.78, off = rows === 2 ? D / 2 - deep / 2 : 0;
  for (let r = 0; r < rows; r++) {
    const v = r ? off : -off; let t = 0; while (t < W - 4) { let l = among(15, 33); if (W - t - l < 9) l = W - t; const h = clamp(H0 + among(-3.5, 5) + (chance(0.05) ? 8 : 0), 10, 33), [x, z] = at(b, t + l / 2 - b.w, v); put(GABLE, x, z, b.a, y, h, l, deep, 'oldtown', (k => (chance(0.45) ? T0 : pick(TILE)).map(c => c * k))(among(0.82, 1.18)), { kind: TILES, cls: 2 }); t += l; }
  }
  put(GABLE, b.x, b.z, b.a, y, H0 + 1, W, rows === 2 ? D * 0.94 : deep, 'oldtown', T0, { kind: TILES, cls: 3 }); put(BOX, b.x, b.z, b.a, y, H0 - 2, W, rows === 2 ? D * 0.94 : deep, 'oldtown', T0.map(c => c * 0.95), { kind: TILES, cls: 4 });      // (from afar: one; from farther: a box)
  if (rows === 2 && W > 46) for (const s of [-1, 1]) { const [x, z] = at(b, s * (b.w - 5.5), 0); put(GABLE, x, z, b.a + Math.PI / 2, y, H0 - 2, D - 2 * deep, 10, 'oldtown', T0, { kind: TILES, cls: 2 }); }
}
// white houses in a row, in steps up the hill, a smaller one on the roof of some
function terraces(b) {
  start(b); const W = 2 * b.w, D = 2 * b.d; let t = 0; while (t < W - 5) { let l = among(14, 27); if (W - t - l < 8) l = W - t; const v = among(-2, 2), [x, z] = at(b, t + l / 2 - b.w, v), y = land(x, z), h = clamp(b.high * among(0.6, 1.05), 5, 17), k = among(0.86, 1.04), c = pick(WHITE).map(q => q * k); put(BOX, x, z, b.a, y - 7, h + 7, l - (chance(0.3) ? 3 : 0), D - among(0, 5), 'plaster', c, { roof: 3, cls: 2 }); if (chance(0.3)) put(BOX, x, z, b.a, y + h, 3.1, l * among(0.45, 0.7), D * among(0.35, 0.6), 'plaster', c, { roof: 3, cls: 1 }); t += l; }
  put(BOX, b.x, b.z, b.a, land(b.x, b.z) - 7, b.high * 0.8 + 7, W, D - 3, 'plaster', [0.95, 0.93, 0.90], { roof: 3, cls: 5 });
}
function ironside(b) { if (b.kind !== 'shed') return; start(b); put(GABLE, b.x, b.z, b.a, land(b.x, b.z) - 1, b.high, 2 * b.w - 6, 2 * b.d - 8, 'plaster', pick([[0.30, 0.32, 0.34], [0.24, 0.29, 0.33], [0.36, 0.20, 0.14], [0.38, 0.37, 0.34], [0.20, 0.27, 0.24]]), { kind: SHED, hit: false }); }
function greenhead(b) { start(b); const y = Math.min(land(b.x, b.z), land(b.x + 6, b.z), land(b.x, b.z + 6)); if (y < 4) return; put(GABLE, b.x, b.z, b.a, y - 3, b.high + 1, 2 * b.w, 2 * b.d, 'plaster', pick(TILE), { kind: TILES, hit: false }); if (chance(0.4)) { const [x, z] = at(b, b.w + 2, 0); put(GABLE, x, z, b.a + Math.PI / 2, y - 3, b.high * 0.75, 2 * b.d * 0.9, 9, 'plaster', pick(TILE), { kind: TILES, cls: 1, hit: false }); } }
function mercy(b) { start(b); const y = land(b.x, b.z); put(BOX, b.x, b.z, b.a, y - 6, b.high + 6, 2 * b.w - 8, 2 * b.d - 5, chance(0.5) ? 'balconies' : 'brick', pick([[1, 1, 1], [1.1, 1.1, 1.0]]), { roof: Math.floor(R() * 4), hit: false }); top(b.x, b.z, b.a, y + b.high, 2 * b.w - 8, 2 * b.d - 5, 'brick'); }
const BUILD = { stacks, glasshouse, oldwater, terraces, ironside, greenhead, mercy };
// the two that everybody knows
export const SPIRE = { x: -1500, z: -3000, high: 880, r: 45 }, CHARTER = { x: 2050, z: -760, high: 720, w: 78, d: 78 };
function known() {
  Q = QUARTER.stacks; seed = 77; const s = SPIRE, y = LEVEL.stacks - 1, t = [0.86, 0.92, 0.96], r1 = (h0, h, d, front, tint, o = {}) => put(ROUND, s.x, s.z, 0, y + h0, h, d, d, front, tint, { roof: 1, s: 0.31, ...o });
  r1(0, 22, 170, 'glass', t, { roof: 3 }); r1(0, 300, 90, 'mirror', t); r1(300, 190, 76, 'mirror', t); r1(490, 120, 60, 'mirror', t); r1(610, 22, 88, 'ribbon', [1, 1, 1], { kind: CROWN }); r1(632, 78, 38, 'fins', t); r1(710, 14, 50, 'ribbon', [1, 1, 1], { kind: CROWN }); r1(724, 66, 16, 'plaster', [0.62, 0.64, 0.66], { kind: PLAIN }); r1(790, 90, 6, 'plaster', [0.5, 0.5, 0.52], { kind: MAST });
  for (const h of [300, 490, 632, 724, 800, 879]) for (let i = 0; i < (h > 750 ? 1 : 3); i++) lamps.push([s.x + (h > 750 ? 0 : Math.cos(i * 2.1) * 44 * (h < 600 ? 1 : 0.6)), y + h + 2, s.z + (h > 750 ? 0 : Math.sin(i * 2.1) * 44 * (h < 600 ? 1 : 0.6)), h > 850 ? 2 : 0]);
  tall.push({ x: s.x, z: s.z, h: y + 880, w: 90, d: 90, a: 0, q: Q, front: 'spire' });
  Q = QUARTER.glasshouse; const c = CHARTER, k = [0.10, 0.105, 0.115], g = LEVEL.glasshouse - 1, CUT = 90; put(BOX, c.x, c.z, 0, g, CUT, c.w, c.d, 'black', k, { roof: 1, s: 0.2 }); list.at(-1).charter = 2; const from = list.length, tier = (h0, h, w, d) => put(BOX, c.x + (c.w - w) / 2, c.z + (c.d - d) / 2, 0, g + h0, h, w, d, 'black', k, { roof: 1, s: 0.2 }); tier(CUT, 430 - CUT, c.w, c.d); tier(430, 190, c.w, 54); tier(620, 100, 44, 44); const belt = (h0, w, d) => put(BOX, c.x + (c.w - w) / 2, c.z + (c.d - d) / 2, 0, g + h0, 2.4, w + 1.8, d + 1.8, 'black', [0.12, 0.125, 0.135], { kind: PLAIN, roof: 1, s: 0.2, hit: false }); for (const h of [176, 262, 348, 426.6]) belt(h, c.w, c.d); belt(524, c.w, 54); belt(616.6, c.w, 54); belt(716.6, 44, 44); lamps.push([c.x + 38, g + 721, c.z + 38, 3], [c.x - 4, g + 721, c.z + 38, 3], [c.x + 38, g + 721, c.z - 4, 3]);      // (the lowest ninety metres are a piece of their own: they go down under it when it is felled, mission 67. Set back twice, and one corner sheer from the street to the top: the red line runs up it)
  for (const q of list.slice(from)) q.charter = 1; tall.push({ x: c.x, z: c.z, h: g + 720, w: c.w, d: c.d, a: 0, q: Q, front: 'black' });
}
// (in steps: a second of a phone's time otherwise)
function* packed() {
  // place by place, in each the shapes one after the other, in each shape what is seen from everywhere first
  const by = new Map(), all = list; for (let i = 0; i < all.length; i++) { const q = all[i], k = Math.floor((q.x + 32768) / CHUNK) * 256 + Math.floor((q.z + 32768) / CHUNK); let l = by.get(k); if (!l) by.set(k, l = []); l.push(q); if (i % 4000 === 3999) yield; }
  const P = new Float32Array(all.length * N), chunks = [], hits = [], keys = [...by.keys()].sort((a, b) => a - b); let i = 0, n = 0; yield;
  for (const key of keys) {
    const l = by.get(key).sort((a, b) => a.shape - b.shape || a.cls - b.cls || a.x - b.x), c = { key, x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9, y0: 1e9, y1: 0, runs: [] }; chunks.push(c);
    for (const q of l) {
      const o = i * N, t = q.tint, by1 = v => Math.max(0, Math.min(255, Math.round(v * 128))); P[o] = q.x; P[o + 1] = q.z; P[o + 2] = q.y; P[o + 3] = q.h; P[o + 4] = Math.round(q.hw * 20) + 4096 * Math.round(q.hd * 20); P[o + 5] = q.a; P[o + 6] = q.look + 1048576 * (q.charter ?? 0); P[o + 7] = by1(t[0]) + 256 * by1(t[1]) + 65536 * by1(t[2]); if (q.hit) hits.push(q.x, q.z, q.y, q.h, q.hw, q.hd, q.c, q.s, q.charter ? 1 : 0);
      const r = Math.hypot(q.hw, q.hd); c.x0 = Math.min(c.x0, q.x - r); c.x1 = Math.max(c.x1, q.x + r); c.z0 = Math.min(c.z0, q.z - r); c.z1 = Math.max(c.z1, q.z + r); c.y0 = Math.min(c.y0, q.y); c.y1 = Math.max(c.y1, q.y + q.h); const u = c.runs.at(-1); if (u && u.shape === q.shape && u.cls === q.cls) u.to = i + 1; else c.runs.push({ shape: q.shape, cls: q.cls, from: i, to: i + 1 }); i++;
    }
    c.x = (c.x0 + c.x1) / 2; c.z = (c.z0 + c.z1) / 2; c.y = (c.y0 + c.y1) / 2; c.r = Math.hypot(c.x1 - c.x0, c.z1 - c.z0, c.y1 - c.y0) / 2; if ((n += l.length) > 1500) { n = 0; yield; }
  }
  return { P, n: all.length, chunks, lamps, tall, hits: Float32Array.from(hits) };
}
function* fill(names) { list = []; lamps = []; tall = []; known(); for (const n of names) { const B = BLOCKS[n]; yield; for (let i = 0; i < B.length; i++) { Q = QUARTER[n]; BUILD[n](B[i]); if (i % 60 === 59) yield; } } const out = yield* packed(); list = []; lamps = []; tall = []; return out; }
const whole = it => { let r; do r = it.next(); while (!r.done); return r.value; };
let few = null; export const towers = () => few ??= whole(fill(['stacks', 'glasshouse']));
export function* housesIn(ground) { land = ground; const all = yield* fill(Object.keys(BUILD)); few = all; return all; }      // (whoever asks for the towers from now on has them out of these)
export const houses = ground => whole(housesIn(ground));
