// Where things stand in the Thousand Mouths: plain numbers, for whoever flies among them (missions, tests, the table) and for those that build them (delta-things*.js). No three.js, no page, nothing imported: delta-shape.js may read it.
// Metres from the country's middle, x to the east, z to the south. `h` is the game's heading in radians: it goes toward (-sin h, -cos h). `a` is a builder's turn: its own x lies along (cos a, sin a).
export const wayOf = a => Math.atan2(-Math.cos(a), -Math.sin(a));                      // (from a builder's turn to a heading)
const spot = (o, u, v) => { const c = Math.cos(o.a), s = Math.sin(o.a); return { x: o.x + u * c - v * s, z: o.z + u * s + v * c }; };
export const spotAt = spot;

// ---- the boats: long, wide, high (metres over the water, awning and all), draught: how far one goes down between empty and full; size: the half of its length that a gun has to find; speed: what it makes, metres a second
export const BOATS = {
  dugout: { long: 7, wide: 0.9, high: 1.2, draught: 0.15, size: 3, speed: 3 },
  fisher: { long: 11, wide: 2.9, high: 3.2, draught: 0.35, size: 5, speed: 7 },         // (an awning, nets over the side, somebody in the bow)
  longboat: { long: 19, wide: 2.7, high: 2.9, draught: 0.4, size: 8, speed: 13 },       // (narrow, quick, an engine on a long shaft)
  ferry: { long: 26, wide: 5.6, high: 5.4, draught: 0.6, size: 11, speed: 8 },          // (two decks full of people)
  tug: { long: 21, wide: 6.4, high: 8.2, draught: 0.5, size: 9, speed: 7 },
  barge: { long: 58, wide: 11.5, high: 5.6, draught: 1.7, size: 24, speed: 5 },         // (nets over whatever it carries)
  gunboat: { long: 34, wide: 6.8, high: 9.5, draught: 0.5, size: 14, speed: 17 },       // (the Charter's: grey, a gun before and behind)
};

// ---- the Stiltmarket: four hundred huts over the water of the East Mouth, x 2220 to 3180. `shore` the bank, `edge` how far out the last huts stand, and the south bank's own row
export const MARKET = {
  x: 2700, z: 8780, shore: 8805, west: 2215, east: 3185, edge: 8985, far: 9145,
  ways: [8826, 8872, 8918, 8964],                                                       // the four long plank ways, along the shore
  canals: [2392, 2578, 2790, 2985],                                                     // the water streets between the quarters: 22 m wide, from the bank to the channel
  channel: { z: 9042, wide: 76 },                                                       // the boats' road past the town
  bridges: [                                                                            // what boats go under: across the channel (long, humped) and across the mouths of the water streets. clear: metres of room over the water
    { x: 2484, z: 9042, a: 1.5708, long: 122, clear: 11, wide: 4.5 }, { x: 2888, z: 9042, a: 1.5708, long: 122, clear: 11, wide: 4.5 },
    ...[2392, 2578, 2790, 2985].flatMap(x => [8872, 8964].map(z => ({ x, z, a: 0, long: 30, clear: 5.5, wide: 3 }))),
  ],
  temple: { x: 2684, z: 8776 },                                                         // the tin church on the bank: 34 m to its top
  piers: [2300, 2470, 2684, 2880, 3080].map(x => ({ x, z: 8996 })),                     // where people get into boats
  fires: [2264, 2350, 2436, 2532, 2624, 2738, 2836, 2936, 3034, 3130].flatMap((x, i) => [{ x, z: 8849 }, { x: x + (i & 1 ? 14 : -10), z: 8895 }, { x: x + (i & 1 ? -8 : 12), z: 8941 }]),      // where a hit sets huts alight: thirty clusters
  // the ways out, for boats full of people: from a pier into the channel, under a bridge, away
  out: [[[2470, 9004], [2440, 9036], [2300, 9046], [2060, 9010], [1700, 9000], [1300, 8700], [700, 8000]], [[2684, 9004], [2700, 9036], [2560, 9046], [2300, 9048], [1900, 9080], [2300, 9900], [3100, 10700]], [[2880, 9004], [2920, 9038], [3200, 9048], [3900, 8990], [4700, 9100], [6400, 9700]], [[3080, 9004], [3110, 9034], [3500, 9010], [4300, 9040], [5600, 9400], [8200, 10500]], [[2300, 9004], [2260, 9036], [1900, 9030], [1500, 9000], [1500, 9600], [2100, 9900]]],
};

// ---- Lantern Island: the camp. Its own frame: u along the island, v across it (`spotAt(CAMP, u, v)`)
export const CAMP = (() => {
  const o = { x: 500, z: -900, a: 2.6 }, at = (u, v, more) => ({ ...spot(o, u, v), u, v, ...more });
  return { ...o, h: wayOf(2.6), fence: [-196, -74, 188, 30],                            // [u0, v0, u1, v1]
    towers: [[-196, -74], [-4, -78], [188, -74], [188, 30], [-4, 34], [-196, 30]].map(([u, v]) => at(u, v, { high: 17 })),
    huts: Array.from({ length: 12 }, (_, i) => at(-150 + (i % 6) * 52, i < 6 ? -52 : -26, { w: 36, d: 8.5, high: 5 })),
    yard: at(-10, 5), house: at(150, 4), power: at(-168, 4),                            // the open yard; the commandant's house; the shed with the engine for all the lamps
    guns: [at(-222, -20), at(214, -36), at(-60, 78), at(100, 78)],                      // four gun pits outside the fence
    strip: { ...at(-4, 56), h: wayOf(2.6), long: 400, wide: 24 }, plane: at(168, 56),   // the grass strip; where the little aircraft stands that Whistler takes
    landing: { ...at(24, -152), to: at(24, -196) }, gate: at(24, -74),                  // the landing: from the bank out into the river; the gate toward it
    drover: at(24, -262) };                                                             // where a flying boat can lie: deep water, off the landing
})();

// ---- Cutgrass: the strip under nets
export const STRIP = (() => {
  const o = { x: 12600, z: 5200, a: 1.25 }, at = (u, v, more) => ({ ...spot(o, u, v), u, v, ...more });
  return { ...o, h: wayOf(1.25), long: 1560, wide: 34, nets: { from: -760, to: 760, half: 50, high: 17 },      // the nets hang over it from masts, so high, and draw back to both sides
    hangars: [[-520, -72], [-300, -72], [-80, 72], [160, -72], [380, 72], [560, -72]].map(([u, v]) => at(u, v, { w: 34, d: 30, high: 10 })),      // under the trees, each with a taxiway on to the strip
    fuel: [[-410, 66], [-190, -66], [270, 68]].map(([u, v]) => at(u, v, { n: 6 })), guns: [[-700, 52], [-250, 54], [90, -54], [470, -54], [700, 50]].map(([u, v]) => at(u, v)),
    tower: at(20, -62, { high: 21 }), radar: at(-600, 64) };
})();

// ---- Hundred Steps: nine floors and a tower. Its front, with the great stair and the court, looks along its own +v. Built in numbers of its own (`made`), and everything `scale` times as large
export const TEMPLE = (() => {
  const K = 1.45, o = { x: -9300, z: 4200, a: 0.3 }, at = (u, v, more = {}) => ({ ...spot(o, u * K, v * K), u: u * K, v: v * K, ...more });
  return { ...o, y: 93.4, scale: K, made: { base: 150, rise: 6.6, step: 13.6, court: { u: 0, v: 128, w: 120, d: 92 }, pool: { u: 0, v: 128, w: 66, d: 36 } }, h: wayOf(0.3 + Math.PI / 2), floors: 9,
    base: 150 * K, rise: 6.6 * K, step: 13.6 * K, high: 97 * K,                          // (as it stands: 217 m wide, 140 m high; each floor `step` metres narrower than the one below, `rise` high; the tower on top)
    court: at(0, 128, { w: 120 * K, d: 92 * K }), pool: at(0, 128, { w: 66 * K, d: 36 * K }), faces: [at(-62, 62), at(62, 62), at(-62, -62), at(62, -62)] };
})();
// The temple's stone in the land's own heights (delta-shape.js): metres over the sea of a pyramid that lies a little under what is drawn, so that he cannot fly through it, no shot goes through it, and it throws its shadow; 0 beside it
export function stoneAt(x, z) {
  const O = TEMPLE, dx = x - O.x, dz = z - O.z; if (dx * dx + dz * dz > 25000) return 0; const c = Math.cos(O.a), s = Math.sin(O.a), d = Math.max(Math.abs(dx * c + dz * s), Math.abs(dz * c - dx * s)); if (d > O.base / 2 + 3) return 0;
  return O.y + (d < 7 ? O.high - 18 : Math.min(O.rise * O.floors - 7, (O.base / 2 - d) / (O.step / 2) * O.rise - 6));
}

// ---- behind the Long Veil: only what stands in the nave; the nave itself is delta-cave.js's
export const WORKS = { cranes: [130, 330, 540, 700], ships: [[190, -1], [400, 1], [600, -1]] };       // (metres past the water; which side)

// ---- landings along the rivers, a few huts each (delta-life.js): [x, z (some 15 m from the water), the way inland from there (x, z)]
export const LANDINGS = [[-3982, -9044, 0.691, -0.723], [-1151, -7778, 0.325, -0.946], [1616, -6439, 0.643, -0.766], [-1415, 260, 0.493, 0.870], [-3200, 2987, 0.996, -0.089], [795, 7081, 0.768, -0.640], [2723, 10561, -0.797, 0.604], [4407, 13562, 0.960, -0.281], [4309, 15700, -0.966, 0.260], [-2467, 11691, -0.826, -0.564], [-3087, 15651, 0.991, 0.132], [-6629, 12712, 0.587, 0.810], [6891, 9569, 0.376, -0.927], [9410, 12396, -0.868, 0.496], [11406, 15474, 0.944, -0.331], [13419, 11395, -0.434, 0.901], [16581, 13984, -0.814, 0.580], [-12542, -5090, 0.604, -0.797], [-9014, -2235, 0.412, -0.911], [-7825, -275, 0.806, -0.592], [-5366, 1083, 0.413, -0.911]];

// ---- open places in the forest that these things need beside the land's own: [x, z, half as long, half as wide, which way, how much of the grass is mud]
export const POCKETS = [
  ...STRIP.hangars.map(p => [p.x, p.z, 27, 26, 1.25, 0.6]), ...STRIP.fuel.map(p => [p.x, p.z, 26, 14, 1.25, 0.5]), [STRIP.tower.x, STRIP.tower.z, 12, 12, 1.25, 0.2], [STRIP.radar.x, STRIP.radar.z, 14, 14, 1.25, 0.2], ...STRIP.guns.map(p => [p.x, p.z, 11, 11, 1.25, 0.4]),
  [CAMP.landing.x, CAMP.landing.z, 12, 60, 2.6, 0.8], ...CAMP.guns.map(p => [p.x, p.z, 13, 13, 2.6, 0.5]),
  [TEMPLE.court.x, TEMPLE.court.z, 104, 80, 0.3, 0.3],
  ...LANDINGS.map(([x, z, nx, nz]) => [x - nx * 8, z - nz * 8, 40, 24, Math.atan2(nx, -nz), 0.75]),
];

// ---- what is hit of all this: round things [x, z, r (metres), top (metres over the ground or the water there)], for whoever asks with a height (AREA.over: delta.js)
export const HARD = [
  ...CAMP.towers.map(p => [p.x, p.z, 4, p.high + 4]), [MARKET.temple.x, MARKET.temple.z, 9, 34], [STRIP.tower.x, STRIP.tower.z, 4, 24],
];
