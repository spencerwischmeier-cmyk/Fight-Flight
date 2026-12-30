// The shape of Halcyon (act 7): level ground with walls of stone at the water, a hillside of terraces, the hospital's hill, green headlands, the Shoulders behind it all. Plain numbers: no page, no three.js.
// Metres from the country's middle, x to the east, z to the south. Where the water, the streets and the quarters are says city-plan.js.
// A quay: the heights have a point every twenty metres, so a wall drawn from them is a slope. Here the ground ends fourteen metres short of the water's edge and drops straight to the bed; the wall itself and the walk along it are a thing (city-quays.js).
import { noise } from './desert-shape.js';
import { shore, lake, LAKE, CANALS, riverX, BASE, HALF, SIZE } from './city-plan.js';
export { SIZE, HALF };
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
export const QUAY = 4, SET = 14;      // metres a quay stands over the water; how far behind its edge the ground begins

// (the names and points of the missions' own map, src/mission-halcyon.js: a mission's goal is one of these)
export const PLACES = [['The Rond', -1500, -3000, 380, 'square', 880], ['The Spire', -1500, -3000, 200, 'tower', 880], ['The Stacks', -1500, -2400, 2500, 'city', 640], ['City Hall', -1500, -5650, 260, 'house', 95], ['Lull Park', -1800, -7300, 1500, 'park', 14], ['The Glasshouse', 3400, -3300, 2200, 'city', 520],
  ['One Charter Place', 2050, -760, 200, 'tower', 720], ['Oldwater', -6200, -1900, 1900, 'town', 40], ['The Old Lady', -6200, -2300, 220, 'church', 150], ['The Pier', -4400, 500, 420, 'pier', 30], ['The Wheel', -4400, 900, 180, 'wheel', 165], ['Ironside', 7800, -400, 2500, 'docks', 130], ['The Candlesticks', 7400, -3500, 500, 'works', 260],
  ['Mercy Hill', -6300, -7800, 1300, 'hill', 310], ['The Terraces', 7000, -9300, 3300, 'town', 560], ['Greenhead', -10600, -2200, 2800, 'hills', 420], ['Greenhead Light', -9000, 2300, 220, 'light', 86], ['Greenhead Point', -7200, 3000, 400, 'cape', 75], ['Ironside Point', 5800, 3200, 400, 'cape', 75], ['Halcyon Bay', -800, 2000, 3600, 'bay', 0],
  ['Bell Island', -600, 4200, 500, 'island', 72], ['The Long One', -600, 3850, 1500, 'bridge', 340], ['Sandbar Field', BASE.x, BASE.z, 2100, 'field', 5], ["Founders' Landing", 700, -3000, 300, 'quay', 8], ['The Halo', -600, -2800, 1200, 'cloud', 0], ['The Shoulders', 13500, -15500, 5000, 'mountains', 1500]].map(([name, x, z, radius, kind, peak]) => ({ name, x, z, radius, kind, peak }));

// is the coast wild there (a beach, rocks), or a wall of stone? 0 to 1
export const wild = (x, z) => { if (z > 3300) return Math.abs(x + 600) < 700 ? 0.6 : 1; const n = smooth(-10300, -10900, z); if (z < -1500) return n; return Math.max(n, x < -7020 && z > 60 ? 1 : 0, x > 5900 && z > 1930 ? 1 : x > 5400 && z > 2100 ? 1 : 0); };
const hump = (x, z, a, b, r, in1) => { const dx = x - a, dz = z - b, d = Math.sqrt(dx * dx + dz * dz); return d > r ? 0 : smooth(r, in1, d); };
const G = { s: 0, wild: 0, built: 0, park: 0, rock: 0, lake: false }, last = new Float64Array(3).fill(NaN);

// the hills far off: ridges one behind the other
const ridges = (x, z) => { const n = noise(x / 5200 + 4, z / 5200) + 0.5 * noise(x / 2600, z / 2600 + 7), v = 1 - 2 * Math.abs(noise(x / 2300 + 9, z / 2300)), w = 1 - 2 * Math.abs(noise(x / 900 + 3, z / 900 + 5)); return 0.60 + 0.60 * n + 0.24 * v + 0.05 * w; };
/** the hillside of the Terraces: 0 at its foot, 1 at its top row; steps as deep as a row of houses */
const terrace = (x, z) => { if (z > -5850 || x < 2500) return 0; const e = smooth(2700 + 500 * noise(z / 900, 6.5), 4300 + 700 * noise(z / 900, 6.5), x); if (e <= 0) return 0; const at = (-6170 - z + 210 * Math.cos(x / 1300)) / 100, i = Math.floor(at), t = at - i, row = i + smooth(0.62, 0.98, t); return e * mix(0, 60 + clamp(mix(at, row, 0.8), 0, 64) * 7.4, smooth(-5900, -6330, z)); };

function land(x, z, s) {
  const inn = -s; let h = QUAY + 8 * smooth(60, 170, inn);
  if (x < -4000) h = mix(h, 4.4 + 1.6 * smooth(40, 120, inn), smooth(-3950, -4100, x) * smooth(-5200, -4700, z));      // (Oldwater lies low by its canals)
  if (x > 5400 && z > -4600) h = mix(h, 6, smooth(5420, 5600, x) * smooth(-4500, -4000, z));                          // (and so do the docks)
  if (z > 3300 && x < -9000) return Math.min(5, 4 + inn * 0.02);
  if (z > 3300 && Math.abs(x + 600) < 700) { const r = smooth(6, 150, inn); return 3 + 15 * smooth(0, 40, inn) + 14 * r + 5 * noise(x / 90, z / 90) * r * smooth(330, 200, Math.hypot(x + 600, z - 4200)); }
  const w = G.wild;
  // country behind the city rises slowly, in folds
  const back = Math.max(smooth(-5800, -9500, z), smooth(10400, 12500, x), smooth(-8300, -9200, x)); let hill = 0;
  if (back > 0) hill += back * ((-z - 5800 > 0 ? (-z - 5800) * 0.0052 : 0) + (26 + 30 * back) * (noise(x / 1700, z / 1700 + 3) + 0.35) + 7 * noise(x / 520 + 2, z / 520)) * smooth(60, 700, inn);
  // the Shoulders
  { const far = Math.max((-z - 14600) / 3600, (x - 12300) / 3900 * smooth(2500, -2500, z), (-x - 14600) / 5200 * smooth(1500, -7000, z)); if (far > 0) { const k = smooth(0, 1, far); hill += k * ridges(x, z) * mix(620, 1230, smooth(0.6, 1.7, far)) * smooth(0, 900, inn + 200); G.rock = k; } }
  { const t = terrace(x, z); if (t > 0) { const k = clamp(smooth(9900, 12600, x) + smooth(-12500, -14600, z), 0, 1); hill = Math.max(hill, t * (1 - k) + k * smooth(-5850, -7600, z) * (t * 0.45 + 260 * (noise(x / 1500, z / 1500 + 11) + 0.45) + 60 * noise(x / 600, z / 600 + 4))); } }
  // Mercy Hill: a round top for the hospital
  { const m = hump(x, z, -6300, -7800, 1500, 190); if (m > 0) hill = Math.max(hill * (1 - m), 232 * m + 0.6 * hill * (1 - m)); }
  // Greenhead: three green humps and a ridge between them; its cape stands thirty metres over the sea
  if (x < -8350) { const g = smooth(-8350, -9500, x) * smooth(-13600, -11600, x) * smooth(-7400, -5200, z) * smooth(2300, 200, z); if (g > 0) { const a = hump(x, z, -10900, -3600, 2600, 0) * 330 + hump(x, z, -10100, -900, 2000, 0) * 270 + hump(x, z, -11900, -1200, 1900, 0) * 210; hill = Math.max(hill * (1 - g), g * (a * (1 + 0.45 * noise(x / 1300, z / 1300) + 0.16 * noise(x / 480, z / 480)) + 40)); } if (z > 200) hill = Math.max(hill, 34 * hump(x, z, -9000, 2150, 900, 120)); }
  // the two heads the Long One is tied to
  if (z > 1500) { hill = Math.max(hill, 72 * hump(x, z, -7360, 2720, 760, 170), 72 * hump(x, z, 5960, 2960, 720, 150)); }
  // Lull Park: a bowl round its lake, level lawns
  if (x > -3900 && x < 300 && z < -5700 && z > -9000) { const p = smooth(-3900, -3400, x) * smooth(300, -200, x) * smooth(-5700, -6100, z) * smooth(-9000, -8500, z); G.park = p; hill *= 1 - p; h = mix(h, 12 + 2.5 * noise(x / 260, z / 260), p); const l = lake(x, z); if (l > -260) { if (l > -SET) G.lake = true; } if (l > -260) h = l > -SET ? -4 - 13 * smooth(-SET, 60, l) : mix(h, 2.4, smooth(-260, -20, l)); }
  if (G.lake) return h; h += hill; return w > 0 ? mix(h, Math.min(h, 0.6 + inn * mix(0.10, 0.42, smooth(8, 60, h)) + Math.max(0, inn - 350) * 0.9), w) : h;
}
function solve(x, z) {
  if (x === last[0] && z === last[1]) return last[2]; last[0] = x; last[1] = z; const s = G.s = shore(x, z); G.park = G.rock = 0; G.lake = false; const w = G.wild = s > -1900 ? wild(x, z) : 0;
  if (s > 0 || (w < 0.5 && s > -SET)) return last[2] = w > 0.5 ? -0.5 - Math.min(24, s * 0.045) : -17 - Math.min(8, Math.max(0, s - 40) * 0.02);      // (deep right under the wall: what lies so deep under this water is not drawn at all)
  const h = land(x, z, s); return last[2] = G.lake ? h : Math.max(h, w > 0.5 ? 0.4 : 3.2);
}
export const height = (x, z) => solve(x, z);
/** what `height` found on its way: metres to the water, a wild coast, the park, how far into the hills */
export const lieOf = (x, z) => { solve(x, z); return G; };
// past the edge: the Shoulders go on in the north, the east and the west and sink away before the world begins again; the sea in the south
export const far = (x, z) => { if (Math.abs(x) <= HALF && Math.abs(z) <= HALF) return solve(x, z); const X = clamp(x, -HALF, HALF), Z = clamp(z, -HALF, HALF), d = Math.max(Math.abs(x) - HALF, Math.abs(z) - HALF), edge = solve(X, Z), k = smooth(11200, 5200, d) * smooth(4200, 1500, z);
  const out = z > 2700 || k <= 0 ? -40 : mix(-40, Math.max(6, ridges(x, z) * 1230), k * smooth(2700, 1200, z)); return mix(edge, out, smooth(0, 2600, d)); };
