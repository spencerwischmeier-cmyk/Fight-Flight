// The shape of the Charterlands (act 8): plains that roll a little, the hills of the Margin with their forest, the Overheads, the Quill between its meadows; level where the capital, the factory town, the yard and the airfields lie; berms and cuttings for the railways.
// The trees of a closed wood are part of the height, as in the delta: what he sees is what he hits. So is the water: in a river the height is its surface (`water` says where). Plain numbers: no page, no three.js. Metres from the country's middle.
// Where everything lies says charter-plan.js.
import { SIZE, HALF, LEVEL, lie, outOf, river, still, BLOTTER, PONDS, waterLevel, railD, roadD, fieldAt, VIADUCT, SLOT, VILLAGES, OVERTIME, CARRY, PARADE, BASE, PLINTH, MAST, FENCES, margin, seg, cleared } from './charter-plan.js';
import { noise } from './desert-shape.js';
export { SIZE, HALF };
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;

// (the names missions, the map and the table know)
export const PLACES = [['The Plinth', 9000, -2000, 1100, 'castle', 570], ['Signet', 9000, -2000, 6000, 'city', 120], ['The Great Gate', 4850, -1500, 260, 'gate', 105], ['Treasury Station', 6600, -5000, 260, 'house', 65], ['Overtime', -2450, -7600, 2700, 'works', 220], ['The Line', -3600, -7600, 950, 'works', 115], ['Carry', 2450, -6700, 1600, 'works', 45],
  ['The Long Division', -9000, -3300, 700, 'bridge', 72], ['The Slot', SLOT.x, SLOT.z, 400, 'hills', 200], ['Little Debt', -6800, 3200, 420, 'town', 70], ['Upper Debt', -3200, 6600, 450, 'town', 70], ['Lower Debt', -600, 9800, 460, 'town', 70], ['Tuppence', 4200, 10800, 850, 'town', 90], ['Halfpenny', -9400, 6600, 330, 'town', 70],
  ['Halfpenny Field', BASE.x, BASE.z, 1700, 'field', 40], ['Parade Field', PARADE.x, PARADE.z, 1500, 'field', 50], ['The Blotter', BLOTTER.x, BLOTTER.z, 1750, 'lake', 14], ['The Margin', -15000, 1000, 5500, 'hills', 330], ['The Columns', -2500, 4500, 5500, 'plain', 60], ['The Flats', -2750, 15250, 4800, 'plain', 60], ['The Overheads', 0, -16500, 5500, 'mountains', 900], ['The Mast', MAST.x, MAST.z, 300, 'light', 1200], ['The First Fence', -9400, -2600, 1800, 'plain', 60], ['The Second Fence', -3900, -2600, 1800, 'plain', 60], ['The Third Fence', 1100, -2600, 1500, 'plain', 60], ['Big Margaret', 8800, 1600, 200, 'church', 227],
].map(([name, x, z, radius, kind, peak]) => ({ name, x, z, radius, kind, peak }));

const POND = PONDS.map(p => ({ x: p[0], z: p[1], r: p[2], y: lie(p[0], p[1]) - 1.8 }));
/** how high the still water at a place stands: the lake, or the pond that is nearest */
export const stillLevel = (x, z) => { let y = LEVEL.lake, m = 1e9; const dx = x - BLOTTER.x, dz = z - BLOTTER.z; if (dx * dx + dz * dz < 6.2e6) return y; for (let i = 0; i < POND.length; i++) { const p = POND[i], d = (x - p.x) ** 2 + (z - p.z) ** 2; if (d < m) { m = d; y = p.y; } } return y; };
const PADS = [      // (level places: [x0, z0, x1, z1, level, soft]; Parade Field lies aslant)
  [OVERTIME.x0 - 560, OVERTIME.z0 - 60, OVERTIME.x1 + 60, OVERTIME.z1 + 40, LEVEL.overtime, 620], [CARRY.x0, CARRY.z0, CARRY.x1, CARRY.z1, LEVEL.carry, 520], [BASE.x - 1750, BASE.z - 150, BASE.x + 1750, BASE.z + 330, LEVEL.base, 520],
];
const VILL = VILLAGES.map(v => ({ x: v.x, z: v.z, r: v.r, y: Math.max(20, lie(v.x, v.z)) }));
// what stands in the open and must have no wood over it: a flak tower, a gun, a searchlight (squares of 640 m)
const open = new Map(); for (const f of FENCES) for (const [L, r] of [[f.towers, 42], [f.finders, 34], [f.pits, 30], [f.lights, 24]]) for (const [x, z] of L) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const k = (Math.floor(z / 640) + j + 512) * 1024 + Math.floor(x / 640) + i + 512; if (!open.has(k)) open.set(k, []); const l = open.get(k); if (!l.some(o => o[0] === x && o[1] === z)) l.push([x, z, r]); }
const bare = (x, z) => { const l = open.get((Math.floor(z / 640) + 512) * 1024 + Math.floor(x / 640) + 512); if (l) for (let i = 0; i < l.length; i++) { const o = l[i], d = Math.hypot(o[0] - x, o[1] - z) - o[2]; if (d < 0) return 0; if (d < 20) return d / 20; } return 1; };

const G = { h: 0, bed: 0, river: 0, still: 0, city: 0, built: 0, wood: 0, low: 0, rail: 0, road: 0, trees: 0 }; let lx = NaN, lz = NaN;
function solve(x, z) {
  if (x === lx && z === lz) return G; lx = x; lz = z; const out = outOf(x, z); let h, built = 0, flat = 0; G.wood = G.trees = 0;
  const s = G.river = river(x, z), q = G.still = still(x, z);
  if (out < 6000) { h = LEVEL.city; built = 1; flat = 1; G.low = 0; }
  else {
    h = lie(x, z); G.low = lie.low; if (out < 8600) h = mix(LEVEL.city, h, smooth(6000, 8600, out));
    for (let i = 0; i < PADS.length; i++) { const p = PADS[i], d = Math.max(p[0] - x, x - p[2], p[1] - z, z - p[3]); if (d < p[5]) { const k = 1 - smooth(0, p[5], Math.max(d, 0)); h = mix(h, p[4], k); if (d < 0) built = i < 2 ? 1 : 0; if (k > flat) flat = k; } }
    { const dx = x - PARADE.x, dz = z - PARADE.z, c = 0.8660254, w = 0.5, d = Math.max(Math.abs(dx * c + dz * w) - 1550, Math.abs(dz * c - dx * w) - 450); if (d < 620) { const k = 1 - smooth(0, 620, Math.max(d, 0)); h = mix(h, LEVEL.parade, k); if (k > flat) flat = k; } }
    for (let i = 0; i < VILL.length; i++) { const v = VILL[i], dx = x - v.x, dz = z - v.z, d = dx * dx + dz * dz, R = v.r + 260; if (d < R * R) { const k = 1 - smooth(v.r * 0.5, R, Math.sqrt(d)); h = mix(h, v.y, 0.85 * k); } }
  }
  // the river: meadows a little over it, then the land as it lies; in the city walls of stone (SIGNET's), and the ground ends behind them
  if (s > -950) { const w = waterLevel(x);
    if (out < 6000) h = s > -9 ? w : h;
    else { const inn = -s, bank = w + 1.4 + 2.6 * smooth(4, 46, inn) + 0.006 * Math.max(0, inn - 40) + 1.0 * noise(x / 120, z / 120) * smooth(10, 60, inn), wild = smooth(-9500, -12500, x); h = s > -5 ? w : mix(bank, Math.max(h, bank), smooth(mix(120, 40, wild), mix(820, 430, wild), inn + 60 * noise(x / 300, z / 300))); G.low = Math.max(G.low, 0.85 * smooth(620, 60, inn)); } }
  if (q > -420) { const w = stillLevel(x, z), big = w === LEVEL.lake, inn = -q; if (!(big && x < BLOTTER.x - 2300)) { h = q > -3 ? w : mix(Math.min(h, w + 1.2 + inn * (big ? 0.022 : 0.10)), h, smooth(big ? 60 : 8, big ? 420 : 90, inn)); if (big) G.low = Math.max(G.low, 0.8 * smooth(420, 20, inn)); } }
  // the railways: under the rails the ground lies between a metre and six and a half beneath them (WORKS lays the bank itself on it), at the sides it goes back to where it was: berms and cuttings
  const d = G.rail = railD(x, z); if (d < 260 && s < -6 && out > 5200) { const y = railD.y, u = Math.max(0, d - 17), up = y - 1.1 + u * 0.62, down = y - 6.6 - u * 0.30; if (h > up) h = up; else if (h < down) { const over = seg(x, z, VIADUCT.from[0], VIADUCT.from[1], VIADUCT.to[0], VIADUCT.to[1]); if (over > 60) { const near = s > -160 ? smooth(-12, -160, s) : 1; h = mix(h, down, near * smooth(60, 200, over)); } } }
  G.road = out > 5200 ? roadD(x, z) : 400;
  // woods
  if (!built && s < -9 && q < -9 && flat < 0.9) { const f = fieldAt(x + 62 * noise(x / 170, z / 170 + 3) + 30 * noise(x / 61 + 5, z / 61), z + 62 * noise(x / 170 + 9, z / 170) + 30 * noise(x / 61, z / 61 + 7)); if (f.kind === 9) {      /* (torn: a wood does not end where the ruler does) */ let k = smooth(15, 34, d) * smooth(9, 24, G.road) * smooth(9, 26, -s) * smooth(9, 24, -q); if (k > 0) k *= bare(x, z) * (1 - cleared(x, z)); if (k > 0) { const t = (12 + 5 * noise(x / 95, z / 95) + 5 * noise(x / 37, z / 37)) * k; G.wood = k; G.trees = t; h += t; } } }
  G.city = out; G.built = built; G.h = h; return G;
}
export const height = (x, z) => solve(x, z).h;
/** what `height` found on its way: metres to the river and to still water (over 0: in it), out of the city's middle, to the railway, to a road; wood 0 to 1, trees: metres they stand; built; low: a hollow, 0 to 1 */
export const lieOf = (x, z) => solve(x, z);
/** metres of trees at that place */
export const treesAt = (x, z) => solve(x, z).trees;
export function water(x, z, out) { const g = solve(x, z); out.white = 0; if (g.river > g.still) { out.east = river.east * 0.9; out.south = river.south * 0.9; return g.river; } out.east = 0.05; out.south = 0.02; return g.still; }
/** mist in the hollows, on the river and over the meadows; how much of it there is says the sky (SKIES' mistBy) */
export const mist = (x, z) => { const g = solve(x, z); if (g.city < 5600) return g.river > -260 ? 0.55 * smooth(-260, -30, g.river) : 0.12; return clamp(g.low * (1 - 0.35 * g.wood) * (0.75 + 0.7 * noise(x / 700, z / 700)), 0, 1); };
// past the edge: the same land goes on, hills north and west, plains south and east, and grows even before the world begins again
export const far = (x, z) => { const m = Math.max(Math.abs(x), Math.abs(z)); if (m <= HALF) return solve(x, z).h; const X = clamp(x, -HALF, HALF), Z = clamp(z, -HALF, HALF), d = m - HALF, k = smooth(12000, 5200, d), e = smooth(0, 1500, d), own = lie(x, z) + 14 * margin(x, z); return mix(e < 1 ? mix(solve(X, Z).h, own, e) : own, 60, 1 - k); };
