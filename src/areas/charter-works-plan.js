// Where WORKS' things stand in the Charterlands (act 8): Overtime with its halls, chimneys, cooling towers and gates, Carry, the viaduct, mills, barns, the Mast, both fields. Plain numbers, metres from the country's middle (x east, z south); no page: it runs in Node.
// What of it is hit: charter-works-solid.js. The hall one flies through: charter-line-solid.js. Rails run where LAND laid their beds (charter-plan.js).
export const LEVEL = 34;          // Overtime's ground, dead flat
export const dice = s => () => { s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x6D2B79F5 | 0; return ((s ^ (s >>> 13)) >>> 0) / 4294967296; };
/** u along a thing's own way, v to its right hand, in the country's metres */
export const spotAt = (o, u, v, out = []) => { const c = Math.cos(o.a), s = Math.sin(o.a); out[0] = o.x + u * c - v * s; out[1] = o.z + u * s + v * c; return out; };

// ---- Overtime. Its wall, and the corridor through the middle of it (z -7600): the Line stands in it, and beyond both its ends lies concrete, for what it makes to take off from
export const WALL = { x0: -5200, x1: 250, z0: -9750, z1: -6350, high: 11, thick: 1.6 }, APRON = { z: -7600, half: 130, x0: -6900, x1: 1600 };
export const LINE_OUT = { x: -3600, z: -7600, long: 1800, deep: 156, eaves: 78, high: 94 };
// the four gates (72): a gatehouse, two iron doors with a lock on them, and which way the people run (dx, dz)
export const GATES = [
  { name: 'North Gate', x: -1400, z: -9750, dx: 0, dz: -1 }, { name: 'West Gate', x: -5200, z: -8550, dx: -1, dz: 0 }, { name: 'South Gate', x: -2240, z: -6350, dx: 0, dz: 1 }, { name: 'East Gate', x: 250, z: -8550, dx: 1, dz: 0 },
].map(g => ({ ...g, wide: 26 }));
const COLS = Array.from({ length: 13 }, (_, k) => -4970 + 420 * k), NORTH = [-7885, -8145, -8405, -8665], SOUTH = [-7315, -7055, -6795, -6535];
// Halls in rows, streets 80 to 90 m wide between them: { x, z, w (along x), d, high (its eaves), saw (teeth; 0: a flat roof, storeys), n (its number) }
export const HALLS = [], CHIMNEYS = [], TANKS = [];
export const TOWERS4 = [[-4560, -9330], [-4360, -9330], [-4560, -9110], [-4360, -9110]].map(([x, z]) => ({ x, z, r: 50, high: 130 }));
export const POWER = { x: -4010, z: -9200, w: 220, d: 330, high: 52 };          // the works' own power station beside them
export const GASHOLDERS = [[-420, -9440, 0.85], [-330, -9320, 0.55], [-250, -9440, 0.95], [-160, -9320, 0.7]].map(([x, z, k]) => ({ x, z, r: 37, frame: 52, high: 52 * k }));
export const HEAPS = [{ x: -3420, z: -9530, r: 92, high: 58 }, { x: -3250, z: -9440, r: 74, high: 42 }, { x: -3560, z: -9400, r: 60, high: 34 }, { x: -3120, z: -9560, r: 66, high: 30 }];
export const CONVEYORS = [{ from: [-3560, 36, -9400], to: [-3890, 50, -9300] }, { from: [-3250, 40, -9440], to: [-2860, 24, -9200] }, { from: [-2240, 24, -8230], to: [-2240, 24, -8320] }, { from: [-3080, 26, -8580], to: [-2660, 26, -8580] }];
export const CRANES2 = [{ x: -1400, z: -9330, a: 0.35, high: 78, reach: 74 }, { x: -1010, z: -9480, a: 2.5, high: 86, reach: 80 }, { x: -2000, z: -9560, a: -0.7, high: 70, reach: 66 }];          // (over the yards where steel is stacked)
export const YARDS = [{ x: -1950, z: -9420, w: 520, d: 420 }, { x: -1010, z: -9400, w: 560, d: 420 }];
{
  const r = dice(7207); let n = 1;
  for (const [j, z] of [...NORTH, ...SOUTH].entries()) for (const [k, x] of COLS.entries()) {
    const south = j > 3, w0 = 326, back = j === 3 || j === 7; if (z === -8665 && (k < 3 || k > 9 && r() < 0.4)) continue;
    if (r() < (back ? 0.16 : 0.05)) { TANKS.push({ x: x - 90, z, r: 21, high: 22 }, { x: x - 30, z, r: 21, high: 22 }, { x: x + 40, z: z + 30, r: 16, high: 30 }, { x: x + 100, z: z - 20, r: 25, high: 18 }); continue; }
    const tall = r() < 0.2, w = w0 - Math.floor(4 * r()) * 14, d = (south && j === 7 ? 140 : 168) - Math.floor(3 * r()) * 8, high = tall ? 34 + 6 * r() : 19 + 8 * r(); HALLS.push({ x: x + (w0 - w) / 2 * (r() < 0.5 ? -1 : 1), z, w, d, high: Math.round(high), saw: r() < 0.84 ? Math.round(d / 17) : 0, n: n++, seed: r() });
  }
  // chimneys stand in the streets, where two rows meet: the great ones by the power station, the rest where the furnaces are
  for (const [k, z, high] of [[0, -8015, 150], [1, -8275, 122], [2, -8015, 138], [4, -8535, 164], [6, -8275, 128], [7, -8015, 146], [9, -8275, 158], [10, -8535, 132], [11, -8015, 120], [1, -7185, 134], [3, -6925, 124], [5, -7185, 152], [8, -7185, 140], [9, -6925, 126], [11, -6665, 144]]) CHIMNEYS.push({ x: COLS[k] + 210, z, r0: 7.4 + high * 0.012, r1: 4.4, high });
  for (const u of [-70, -10, 50]) CHIMNEYS.push({ x: POWER.x + u, z: POWER.z - 205, r0: 10.5, r1: 7, high: 190, great: true });
}
export const STREET = -2240;          // the street that runs from the South Gate to the Line, between two columns of halls

// ---- Carry, the marshalling yard: forty tracks five metres apart, the hump at its west end, the roundhouse, water towers, lights on tall masts
export const CARRY = { x: 2450, z: -6700, long: 3300, tracks: 40, gap: 5.6, a: 0 }, HOUSE2 = { x: 1050, z: -7180, r0: 34, r1: 78, from: 0.35, to: 5.4 }, WATER2 = [[1230, -7120], [1230, -7060], [3900, -6500]], COAL2 = { x: 1290, z: -7230 };
export const MASTS2 = [[1200, -6560], [1900, -6560], [2600, -6560], [3300, -6560], [1500, -6850], [2200, -6850], [2900, -6850], [3600, -6850]].map(([x, z]) => ({ x, z, high: 42 }));

// ---- the country round it
export const MAST = { x: -1500, z: -14500, high: 480, feet: 26 };
export const MILLS = [{ x: -6420, z: 2900, a: 0.7 }, { x: -2830, z: 6330, a: -0.4 }, { x: -190, z: 9560, a: 1.2 }, { x: 4760, z: 10350, a: 0.2 }, { x: -7720, z: 4650, a: 0.5 }, { x: 1900, z: 7200, a: -0.8 }, { x: -4700, z: 9300, a: 0.9 }];          // windmills: beside each village one, and three by themselves
export const BARNS = [{ x: -8420, z: 5300 }, { x: -5200, z: 4850 }, { x: -4400, z: 2100 }, { x: -1900, z: 4300 }, { x: 700, z: 5900 }, { x: 1300, z: 9200 }, { x: -2500, z: 9100 }, { x: -5900, z: 8000 }, { x: 2900, z: 2600 }, { x: -900, z: 1700 }].map((b, i) => ({ ...b, a: (i * 0.7) % 3.1, w: 22 + (i * 5) % 9, d: 11 + i % 3 }));
/** Halfpenny Field, ours: a straight of country road, 3,000 m, and what stands beside it. Barley's barn, his tractor, the biscuit tin on the bench */
export const HALFPENNY = { x: -10400, z: 7600, long: 3000, heading: 90, barn: { x: -10040, z: 7690, a: 0.06 }, tents: [[-10560, 7672], [-10510, 7672], [-10460, 7672], [-10600, 7712], [-10550, 7712]], trucks: [[-10370, 7655, 0.1], [-10340, 7657, 0.0], [-10300, 7654, -0.1], [-10410, 7700, 1.5]], tower: { x: -10220, z: 7668 } };
/** Parade Field, theirs: runway 60/240, hangars in a row, a tower, twelve of theirs parked before them */
export const PARADE = { x: 5200, z: 5400, long: 2600, heading: 60, hangars: [-900, -640, -380, -120, 140, 400], row: 12 };
