// Where things stand in Smokeholm (act 6): plain numbers, for whoever flies among them (missions, tests, the table), for the land (LEVEL: ground that has to be level, and how high; WET: where ships need water) and for those that build them (fire-things*.js).
// No three.js, no page, nothing imported: fire-shape.js may read it. Metres from the country's middle, x to the east, z to the south, heights over the sea. `a` is a builder's turn: its own u lies along (cos a, sin a), its own v along (-sin a, cos a).
// `h` is the game's heading in radians: it goes toward (-sin h, -cos h).
export const wayOf = a => Math.atan2(-Math.cos(a), -Math.sin(a));                      // (from a builder's turn to a heading)
export const spotAt = (o, u, v) => { const c = Math.cos(o.a), s = Math.sin(o.a); return { x: o.x + u * c - v * s, z: o.z + u * s + v * c }; };
export const insideOf = (o, x, z) => { const c = Math.cos(o.a), s = Math.sin(o.a), dx = x - o.x, dz = z - o.z; return [dx * c + dz * s, -dx * s + dz * c]; };

// ---- The Works: three foundries, each on a bench east of the Burn, its fork straight behind its back: u goes away from the river, so the lava comes in at u = -300 (`mouth`), the moulds lie along u at v > 60
export const WORKS = [
  { n: 1, name: 'Number One', x: 1300, z: -3100, a: -0.3805, y: 240, half: [310, 235], fork: [300, -2700] },
  { n: 2, name: 'Number Two', x: 2100, z: -1900, a: -0.1651, y: 162, half: [310, 235], fork: [900, -1700] },
  { n: 3, name: 'Number Three', x: 3000, z: -700, a: -0.0768, y: 90, half: [310, 235], fork: [1700, -600] },
];
// one foundry in its own u, v: the great hall, the low hall, where the channel enters, the moulds (each as long as a street), the chimneys, the furnaces, the heaps
export const HALL = { hall: { u: 10, v: -20, w: 300, d: 84, eaves: 40, rise: 17 }, low: { u: 30, v: -118, w: 230, d: 56, eaves: 23, rise: 10 }, mouth: { u: -300, v: -20 }, moulds: [48, 80, 112, 144, 176].map((v, i) => ({ v, u0: -118 + 14 * (i % 2), u1: 236 - 22 * (i % 3), wide: 13 })), chimneys: [[-96, -178, 132], [-30, -182, 150], [36, -178, 126], [102, -184, 142]], furnaces: [[-196, -46, 74], [-196, 26, 66]], heaps: [[262, -128, 46, 30], [282, -44, 38, 24], [240, -196, 40, 26]] };
// ---- the Rows: forty huts (four rows of ten) on the Burn's other bank, a yard in the middle where they are counted
export const ROWS = { x: -600, z: -1500, a: 1.030, y: 150, half: [255, 165], hut: { w: 40, d: 9 }, rows: [-118, -66, 66, 118], n: 10, step: 48, yard: { half: [230, 32] } };
// ---- Hammer Quay: u along the shore to the east, v out to sea. The quay's front is v = 60; two piers go out from it
export const QUAY = { x: 4600, z: 2340, a: 0, y: 6, front: 60, half: [470, 200], piers: [{ u: -170, long: 330, wide: 46 }, { u: 190, long: 330, wide: 46 }], cranes: [[-170, 150], [-170, 300], [190, 150], [190, 300]], tanks: [[-400, -60, 26, 22], [-340, -60, 26, 22], [-400, -122, 26, 22], [-340, -122, 26, 22], [-280, -92, 20, 18]], berths: [[-228, 215], [-112, 225], [132, 215], [250, 230]] };
// ---- Kiln: the drowned crater (open to the south) with its jetties, the radar on its rim
export const KILN = { x: 14500, z: -3500, basin: 560, mouth: 380, ships: [[14250, -3560, 0.35], [14470, -3760, 1.35], [14760, -3520, -0.30], [14620, -3180, 0.1]], jetty: { x: 14030, z: -3480, a: 0 }, radar: { x: 14900, z: -4120 } };
// ---- Greyling: houses up the slope over its harbour. u along the shore to the west, v up the hill (inland, to the north); the quay's edge is v = -20, the mole goes out from its eastern end and bends round
export const GREYLING = { x: -12155, z: 12703, a: 2.868, y: 3, half: [230, 130], church: { u: 60, v: 215 }, mole: [[-175, -10], [-196, -90], [-190, -170], [-140, -236], [-60, -262]], houses: 160, falls: null };
// ---- the Perch: Tremor's hut on the Thumb's rim, her door to the south, the mast behind it
export const PERCH = { x: -6300, z: -6350, a: 0.35, y: 1176, half: [26, 18] };
// ---- the coast batteries of 51 on Black Strand, west to east, a little inland of the sand (STRAND's: he may move them); h: they look out to sea
export const BATTERIES = [[-10150, 620], [-8900, 700], [-7650, 1010], [-6400, 1330], [-5150, 1760], [-3900, 2180]].map(([x, z], i) => ({ i, x, z, y: null, h: Math.PI - 0.24, r: 26 }));
// ---- roads for lorries: from the quay up past the three foundries to the Grate and to the Bellows' foot; the bucket railway from the quay up to the same three
export const ROADS = {
  works: [[4600, 2150], [4500, 1850], [4300, 1500], [3950, 1000], [3650, 450], [3440, -150], [3390, -720], [3180, -1250], [2760, -1600], [2520, -2000], [2320, -2500], [1980, -2850], [1760, -3260], [2150, -3560], [2900, -3640], [3700, -3700], [4500, -3850], [5020, -4080], [5290, -4420], [5400, -4850], [5450, -5250]],
  rows: [[2520, -2000], [1800, -2150], [1250, -2050]],
};
export const BUCKETS = { from: { x: 4380, z: 2110, y: 24 }, to: { x: 1640, z: -2900, y: 262 }, by: [[3330, -470], [2440, -1690]], high: 34, every: 260, apart: 16, speed: 14 };
// ---- the outside of the Hearth: a ring of cranes on the rim, their ropes to the Bellows' shoulder (height 520, 470 m out), lifts down the wall, pipes. The middle belongs to FORGE: nothing of ours stands nearer to it than 640 m
export const HEARTH = { x: 5600, z: -6200, rim: 1600, floor: 60, free: 640, shoulder: { r: 470, y: 520 }, cranes: 10, lifts: [0.5, 2.3, 4.4], gate: { x: 5200, z: -4350, wide: 600 } };
// ---- the Newborn's place, for 55
export const SHALLOWS = { x: 11500, z: 10800, r: 650, high: 190 };

// ---- level ground these ask of the land: a middle, a turn, half the length and half the width, the level, metres over which it gives way to the land round it
export const LEVEL = [
  ...WORKS.map(w => ({ name: w.name, x: w.x, z: w.z, a: w.a, half: w.half, y: w.y, soft: 110 })),
  { name: 'the Rows', x: ROWS.x, z: ROWS.z, a: ROWS.a, half: ROWS.half, y: ROWS.y, soft: 120 },
  { name: 'Hammer Quay', x: 4600, z: 2226, a: 0, half: [480, 154], y: 5, soft: 130 },                          // (its southern edge, z = 2380, is a quay: the land has to be under water, 9 m and more, twenty metres on)
  { name: 'Greyling, the quay', ...spotAt(GREYLING, 0, 8), a: GREYLING.a, half: [205, 26], y: 3, soft: 90 },     // (its seaward side, v < -26, is the harbour: water 5 m deep and more; behind it the hill goes up at one in seven or eight, houses to v = 330)
  { name: 'the Perch', x: PERCH.x, z: PERCH.z, a: PERCH.a, half: PERCH.half, y: PERCH.y, soft: 40 },
  { name: 'the Grate, the road', x: 5400, z: -4600, a: Math.PI / 2, half: [420, 60], y: 74, soft: 90 },
];
// ---- water ships lie in: a middle, how far, how deep at least
export const WET = [
  { name: 'Hammer Quay', x: 4600, z: 2930, r: 520, deep: 14 }, { name: 'Hammer Quay, the piers', x: 4430, z: 2570, r: 165, deep: 12 }, { name: 'Hammer Quay, the piers', x: 4790, z: 2570, r: 165, deep: 12 },
  { name: 'Kiln', x: 14480, z: -3480, r: KILN.basin, deep: 18 }, { name: 'Kiln, the way in', x: 14480, z: -2750, r: 190, deep: 18 },
  { name: 'Greyling, the harbour', ...spotAt(GREYLING, -40, -150), r: 120, deep: 6 },
];
// how much a place is trodden, driven and spilt on, 0 to 1 (cinders and slag where the lava's own ground would be): for the ground's paint. Quick: far from all of them it says 0 at once
const inside = (o, x, z, hu, hv, soft) => { const c = Math.cos(o.a), s = Math.sin(o.a), dx = x - o.x, dz = z - o.z, u = dx * c + dz * s, v = -dx * s + dz * c, d = Math.min(hu - Math.abs(u), hv - Math.abs(v)) + 9 * Math.sin(u / 23) * Math.cos(v / 17); return d <= 0 ? 0 : d >= soft ? 1 : d / soft; };
export function trod(x, z) {
  if (x < -1000 || x > 5200 || z < -3600 || z > 2440) return 0; let k = 0;
  for (const w of WORKS) if (Math.abs(x - w.x) < 420 && Math.abs(z - w.z) < 420) k = Math.max(k, inside(w, x, z, w.half[0] + 10, w.half[1] + 10, 50));
  if (Math.abs(x - ROWS.x) < 340 && Math.abs(z - ROWS.z) < 340) k = Math.max(k, 0.8 * inside(ROWS, x, z, 250, 155, 40)); if (z > 1780) k = Math.max(k, inside(QUAY, x, z, 480, 270, 40)); return k;
}
