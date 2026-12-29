// Where things stand in the Highstair (act 5): plain numbers, for whoever flies among them (missions, tests, the table), for the land (LEVEL: ground that has to be level, and how high) and for those that build them (peaks-things*.js).
// No three.js, no page, nothing imported: peaks-shape.js may read it. Metres from the country's middle, x to the east, z to the south, heights over the sea. `a` is a builder's turn: its own u lies along (cos a, sin a), its own v along (-sin a, cos a).
// `h` is the game's heading in radians: it goes toward (-sin h, -cos h).
export const wayOf = a => Math.atan2(-Math.cos(a), -Math.sin(a));                      // (from a builder's turn to a heading)
export const spotAt = (o, u, v) => { const c = Math.cos(o.a), s = Math.sin(o.a); return { x: o.x + u * c - v * s, z: o.z + u * s + v * c }; };
export const insideOf = (o, x, z) => { const c = Math.cos(o.a), s = Math.sin(o.a), dx = x - o.x, dz = z - o.z; return [dx * c + dz * s, -dx * s + dz * c]; };

// ---- Stairfoot: u goes up the valley, v to the east. The river at the town's western edge, then the town, then the yard, then the eastern wall
export const FOOT = { x: -2200, z: 15500, a: -1.190, y: 342, river: -640, town: [-560, 110], yard: [150, 400], long: [-760, 760], tracks: 12, gauge: 24, round: { u: -560, v: 470 }, church: { u: 60, v: -330 }, coal: { u: 420, v: 470 },
  guns: [[-420, 1010, 120], [120, 1040, 130], [640, 1010, 120], [-300, -1110, 110], [330, -1120, 120], [820, -1080, 110]] };      // (gun places on the terraces: u, v, metres over the floor)
// ---- Underledge: three terraces on the west wall of the Stair, looking east, a roof of rock over the upper one; the yard at its foot, where the ropeway ends
export const LEDGE = { x: -2210, z: 560, a: Math.PI / 2, long: 560, steps: [[-28, 1092], [-62, 1116], [-98, 1140]], deep: 36, roof: 1196, yard: { x: -1880, z: 900, a: Math.PI / 2, y: 880 }, lift: { x: -1935, z: 640, y: 870 } };
// ---- Overwater: right under the Third Step, on both banks of the Anvil
export const OVER = { x: 8900, z: -200, a: -1.40, y: 1290, half: [300, 210], church: { u: -60, v: -105 }, square: { u: -30, v: -60 } };
// ---- Nine Bells, on its pillar. `top` the level of its court, `r` how wide the pillar's head is; the towers stand on the rim, one for each direction, the great one in the middle
export const BELLS = { x: -9800, z: -2400, a: 0, top: 1900, r: 78, foot: 1250, towers: ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'above'].map((name, i) => { const t = i * Math.PI / 4, R = i < 8 ? 58 : 0; return { i, name, x: -9800 + R * Math.sin(t), z: -2400 - R * Math.cos(t), high: i < 8 ? 26 + (i % 2 ? 0 : 5) : 52 }; }) };
// ---- High Halt on the pass: the station lies along the line (peaks-line.js); `box` is signal box nine
export const HALT = { x: 3000, z: -12200, a: -0.0736, y: 2349, half: [420, 110], tower: { s: -210, side: 48 } };
// ---- Ironside: a quarry cut into the western wall in steps, its works before it, the ropeway's lower house
export const IRON = { x: -10800, z: 3200, a: 0, y: 1000, half: [260, 230], benches: { x: -11060, step: 28, deep: 34, n: 6 }, house: { x: -10560, z: 3150 } };
// ---- the ropeway: from Ironside over the ridge to the yard under Underledge. Where its pylons stand (their feet on the ground, 90 m high and more where the ground asks for it)
export const ROPE = { from: { x: -10540, z: 3140, y: 1026 }, to: { x: -1905, z: 905, y: 904 }, ridge: { x: -6000, z: 2600, y: 2250 }, high: 90, apart: 26, every: 500, speed: 26, box: [15, 9, 8], hang: 13,
  pylons: [[-9900, 3067], [-9200, 2988], [-8500, 2909], [-7800, 2807], [-7100, 2728], [-6500, 2655], [-6000, 2600], [-5450, 2372], [-4800, 2102], [-4150, 1833], [-3500, 1564], [-2850, 1296], [-2350, 1090]] };
// ---- the footpath from Nine Bells over Lantern Saddle to the Harp's western end: down the stair in the rock, over the bridge, up the valley's side, over the snow
export const PATH = [[-9722, -2400], [-9560, -2420], [-9360, -2560], [-9080, -2760], [-8720, -2940], [-8340, -3240], [-7900, -3420], [-7480, -3700], [-7040, -3820], [-6620, -4060], [-6300, -4120], [-6000, -4200], [-5640, -4160], [-5240, -3990], [-4800, -3960], [-4360, -3760], [-3900, -3700], [-3460, -3500], [-3020, -3440], [-2560, -3280], [-2120, -3180], [-1800, -3080]];
// ---- roads on the valleys' floors
export const ROADS = {
  stair: [[-1700, 19800], [-1950, 18200], [-2250, 16700], [-2560, 15500], [-2150, 14300], [-1500, 13000], [-950, 11800], [-450, 10600], [200, 9600], [900, 8700], [1180, 7900], [1050, 6900], [700, 5600], [600, 4200], [100, 3000], [-600, 1900], [-1150, 1000], [-1450, 100], [-1250, -1200], [-1050, -2600], [-600, -4000], [100, -5300], [1200, -6600], [2420, -6480], [3360, -7150], [3560, -8250], [3340, -9150], [2700, -9700]],
  ladder: [[-1950, 17200], [-1720, 17900], [-1380, 18450], [-1010, 18640], [-650, 18350], [-250, 17800], [120, 17400], [480, 17050], [850, 16700], [1400, 16500], [2500, 16300], [3800, 16000], [5000, 15250], [6000, 14600], [6800, 13550], [7350, 12650], [7900, 11600], [8120, 11050]],
  step: [[9200, 1250], [9120, 700], [8990, 250], [8940, -150], [9000, -600], [9100, -1150], [9150, -1500]],
};
// ---- level ground these ask of the land: a middle, a turn, half the length and half the width, the level, metres over which it gives way to the land round it. (terraces: narrower than its usual net: `edge` sheer on the side it looks to)
export const LEVEL = [
  { name: 'Stairfoot, the town', ...spotAt(FOOT, -20, -225), a: FOOT.a, half: [620, 345], y: FOOT.y, soft: 120 },
  { name: 'Stairfoot, the yard', ...spotAt(FOOT, 0, 300), a: FOOT.a, half: [840, 230], y: FOOT.y, soft: 90 },
  ...FOOT.guns.map(([u, v, up], i) => ({ name: `Stairfoot, terrace ${i + 1}`, ...spotAt(FOOT, u, v), a: FOOT.a, half: [55, 34], y: FOOT.y + up, soft: 40 })),
  ...LEDGE.steps.map(([dx, y], i) => ({ name: `Underledge, terrace ${i + 1}`, x: LEDGE.x + dx + 28, z: LEDGE.z, a: LEDGE.a, half: [LEDGE.long / 2, LEDGE.deep / 2], y, soft: 12 })),
  { name: 'Underledge, the yard', x: -1840, z: 880, a: LEDGE.a, half: [200, 90], y: 880, soft: 60 },
  { name: 'Overwater', x: OVER.x, z: OVER.z, a: OVER.a, half: OVER.half, y: OVER.y, soft: 90 },
  { name: 'High Halt', x: HALT.x, z: HALT.z, a: HALT.a, half: HALT.half, y: HALT.y, soft: 110 },
  { name: 'Ironside', x: IRON.x, z: IRON.z, a: 0, half: IRON.half, y: IRON.y, soft: 60 },
];
// how much a place is trodden, driven and spilt on, 0 to 1: gravel, cinders and paving where the meadow would be (FIR's ground asks it: `trod`). Quick: far from all of them it says 0 at once
const inside = (o, x, z, u0, u1, v0, v1, soft) => { const c = Math.cos(o.a), s = Math.sin(o.a), dx = x - o.x, dz = z - o.z, u = dx * c + dz * s, v = -dx * s + dz * c, d = Math.min(u - u0, u1 - u, v - v0, v1 - v) + 9 * Math.sin(u / 23) * Math.cos(v / 17); return d <= 0 ? 0 : d >= soft ? 1 : d / soft; };
export function trod(x, z) {
  if (x > -3600 && x < -1000 && z > 14300 && z < 16700) return Math.max(inside(FOOT, x, z, -790, 790, 126, 548, 30), 0.72 * inside(FOOT, x, z, -430, 380, -420, 130, 190), 0.4 * inside(FOOT, x, z, -620, 560, -560, 130, 120));
  if (x > -2400 && x < -1500 && z > 200 && z < 1250) return Math.max(x < -2170 ? 0.75 * inside(LEDGE, x, z, -285, 285, 0, 125, 14) : 0, inside({ x: -1840, z: 890, a: 0 }, x, z, -95, 130, -115, 125, 26));
  if (x > 8500 && x < 9300 && z > -650 && z < 250) return 0.6 * inside(OVER, x, z, -230, 240, -120, 120, 60);
  if (x < -10400 && x > -11500 && z > 2700 && z < 3660) return Math.max(inside(IRON, x, z, -300, 270, -230, 210, 50), inside(IRON, x, z, -640, -230, -420, 400, 40));
  return 0;
}
