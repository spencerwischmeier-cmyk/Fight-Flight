// A STAND-IN of BORE's until RAIL's file comes (his wins): the line as numbers, roughly by the map.
const P = [[-2150, 16150, 342], [-1650, 14900, 350], [-300, 12000, 470], [800, 9800, 590], [1500, 8000, 660], [1650, 6000, 790], [1500, 4000, 920], [900, 1500, 1090], [300, -900, 1230], [-150, -2250, 1330], [-900, -3000, 1360], [-1650, -3750, 1390], [-1700, -5200, 1500], [-300, -6900, 1700], [2400, -8000, 1900], [2700, -9500, 2040], [900, -10600, 2150], [1300, -11700, 2270], [3000, -12200, 2350], [4500, -13500, 2200], [4200, -15500, 1950], [5500, -20000, 1650]];
const PTS = [{ x: P[0][0], z: P[0][1], y: P[0][2], s: 0 }]; const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
for (let i = 0; i + 1 < P.length; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)], n = 60; for (let k = 1; k <= n; k++) { const t = k / n, q = PTS.at(-1), x = cr(a[0], b[0], c[0], d[0], t), z = cr(a[1], b[1], c[1], d[1], t), y = cr(a[2], b[2], c[2], d[2], t); PTS.push({ x, y, z, s: q.s + Math.hypot(x - q.x, z - q.z) }); } }
const length = PTS.at(-1).s;
export const LINE = {
  length,
  at(s, out = {}) { s = Math.max(0, Math.min(length - 0.01, s)); let a = 0, b = PTS.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (PTS[m].s <= s) a = m; else b = m; } const p = PTS[a], q = PTS[b], l = q.s - p.s || 1, t = (s - p.s) / l; out.x = p.x + (q.x - p.x) * t; out.y = p.y + (q.y - p.y) * t; out.z = p.z + (q.z - p.z) * t; out.heading = Math.atan2(-(q.x - p.x), -(q.z - p.z)); out.pitch = Math.atan2(q.y - p.y, l); return out; },
  near(x, z) { let b = 0, bd = 1e18; for (const p of PTS) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; b = p.s; } } return b; },
};
export const TUNNELS = [{ name: 'The Great Bore', from: LINE.near(2400, -8000), to: LINE.near(900, -10600) }], VIADUCTS = [{ name: 'The Harp', from: LINE.near(-150, -2250), to: LINE.near(-1650, -3750) }], STATIONS = [], SIGNALS = [];
