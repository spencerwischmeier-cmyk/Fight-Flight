// Signet, the capital, as numbers (act 8, SIGNET): its middle, the walls, avenues, bridges, the seven bells, the Great Gate, and which places no house may stand in. No page, no three.js: runs in Node. Metres from the country's middle; x east, z south.   docs/CHARTER-CITY.md
export const MIDDLE = { x: 9000, z: -2000 }, OUTER = { r: 4200, high: 55, thick: 16 }, INNER = { r: 2750, high: 70, thick: 18 }, SUBURB = 6000, PLINTH = 750;
/** the river: a line and half its width */
export const RIVERS = [
  { half: 120, line: [[-20480, -9800], [-16500, -7600], [-12500, -5200], [-9000, -3300], [-5600, -3600], [-2200, -4400], [1400, -3400], [4400, -1700], [6400, -1900]] },
  { half: 70, line: [[6400, -1900], [7000, -3000], [7700, -3900], [9000, -4300], [10400, -3900], [11300, -2700], [12000, -1900]] },
  { half: 70, line: [[6400, -1900], [7000, -900], [7700, 0], [9000, 350], [10400, 0], [11300, -1200], [12000, -1900]] },
  { half: 120, line: [[12000, -1900], [13800, -1500], [16400, 400], [20480, 1600]] },
];
export const GATE = { x: 4850, z: -1500, wide: 120, high: 90, a: Math.atan2(500, -4150) + Math.PI / 2 };      // (a: which way the opening lies along)
/** the seven bells (78): h how high all of it is, bell how high the bell hangs over the ground, form which of the seven it is */
export const BELLS = [
  { name: 'First', x: 6100, z: -4600, h: 128, bell: 84, form: 0 }, { name: 'Second', x: 7400, z: -5600, h: 118, bell: 82, form: 1 }, { name: 'Third', x: 9300, z: -5900, h: 122, bell: 88, form: 2 }, { name: 'Fourth', x: 11300, z: -5000, h: 150, bell: 92, form: 3 },
  { name: 'Fifth', x: 12400, z: -2600, h: 116, bell: 80, form: 4 }, { name: 'Sixth', x: 11600, z: 700, h: 140, bell: 90, form: 5 }, { name: 'Big Margaret', x: 8800, z: 1600, h: 210, bell: 118, form: 6 },
];
/** the avenues: from the middle outward, radians (0 is east, a quarter of a circle is south) */
export let SPOKES = [0.22, 0.75, 1.27, 1.80, 2.30, 2.76, 3.52, 3.98, 4.45, 4.98, 5.50, 6.02];
export const AVENUE = 56;      // metres from house to house
export const STATION = { x: 6600, z: -5000, a: 0.42, long: 260, wide: 92, high: 38 };
/** lines where nothing may stand: railways through the town */
export let RAILS = [{ half: 20, line: [[6600, -5000], [2600, -6600]] }, { half: 16, line: [[8250, -1900], [6700, -1500], [4850, -1500], [4600, 900]] }];
export const plan = o => { if (o.spokes) SPOKES = o.spokes; if (o.rails) RAILS = o.rails; };

export const toLine = (l, x, z) => { let best = 1e9; for (let i = 1; i < l.length; i++) { const [ax, az] = l[i - 1], [bx, bz] = l[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), d = Math.hypot(x - ax - dx * t, z - az - dz * t); if (d < best) best = d; } return best; };
/** metres from the nearest river bank: over 0 on land */
export const bank = (x, z) => { let d = 1e9; for (const r of RIVERS) d = Math.min(d, toLine(r.line, x, z) - r.half); return d; };
const SQUARES = [[7550, 700, 95], [10350, 1050, 85], [11250, -3900, 90], [7900, -4650, 90], [12350, -650, 80], [6550, -300, 85], [5650, 350, 80], [9900, -5150, 85], [9000, -3350, 120], [9000, -640, 100]];      // (squares with nothing on them but cobbles and a few trees: x, z, how far out)
export { SQUARES };
/** is there room for something r metres round (x, z)? */
export function free(x, z, r) {
  if (Math.abs(x - MIDDLE.x) < PLINTH + 95 + r * 0.7 && Math.abs(z - MIDDLE.z) < PLINTH + 95 + r * 0.7) return false;
  if (bank(x, z) < 26 + r * 0.8) return false;
  for (const b of BELLS) if (Math.hypot(x - b.x, z - b.z) < (b.form === 6 ? 112 : 96) + r * 0.7) return false;
  for (const s of SQUARES) if (Math.hypot(x - s[0], z - s[1]) < s[2] + r * 0.5) return false;
  if (Math.hypot(x - GATE.x, z - GATE.z) < 190 + r * 0.5) return false;
  if (Math.hypot(x - STATION.x, z - STATION.z) < STATION.long * 0.5 + 20 + r * 0.6) return false;
  for (const q of RAILS) if (toLine(q.line, x, z) < q.half + r * 0.85) return false;
  return true;
}
/** where a circle of radius r round the middle crosses a river: [[angle, half the angle it takes], ...] */
export function crossings(r) {
  const out = []; let in1 = false, a0 = 0; const N = 1440; for (let i = 0; i <= N; i++) { const a = i / N * 2 * Math.PI, w = bank(MIDDLE.x + Math.cos(a) * r, MIDDLE.z + Math.sin(a) * r) < 4; if (w && !in1) { a0 = a; in1 = true; } if (!w && in1) { in1 = false; out.push([(a0 + a) / 2, (a - a0) / 2]); } } return out;
}
/** the Nibs, seven: six avenues that go over the water, and the fast railway: { x, z, a (the way it goes), long, wide, rail } */
export function nibs() {
  const out = [], over = (x, z, dx, dz, far, wide, rail) => { let from = -1; for (let t = 0; t <= far; t += 6) { const w = bank(x + dx * t, z + dz * t) < 2; if (w && from < 0) from = t; if (!w && from >= 0) { const m = (from + t) / 2, long = t - from + 24; if (long < 420) out.push({ x: x + dx * m, z: z + dz * m, a: Math.atan2(dz, dx), long, wide, rail }); from = -1; } } };
  for (const i of [1, 3, 5, 6, 8, 10]) over(MIDDLE.x, MIDDLE.z, Math.cos(SPOKES[i]), Math.sin(SPOKES[i]), OUTER.r - 60, 30, false);
  { const l = RAILS[1].line; for (let i = 1; i < l.length; i++) { const d = Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]); over(l[i - 1][0], l[i - 1][1], (l[i][0] - l[i - 1][0]) / d, (l[i][1] - l[i - 1][1]) / d, d, 18, true); } } return out;
}
