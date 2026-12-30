// How much fire is under a place of Smokeholm (LAND): `hotAt(x, z)`, 0 to 1, metres from the country's middle: 1 over running lava, less over crusted, 0 from some sixty metres beside it. For the heat, the smoke, the light; the picture of
// the lava (fire-lava.js) is painted from the same sums. What can be opened and shut (`lava.set(name, k)`: the side channels of the Burn, the Seam) is `OPEN`: 0 to 1, how far down its bed the front has come. Runs in Node.
import { ALL, SMOKE, HEARTH, KETTLE } from './fire-lines.js';
export const OPEN = Object.fromEntries(ALL.map(L => [L.name, L.open]));
// every line in short pieces, sorted into squares of 512 m
const SQ = 512, REACH = 110, squares = new Map(), key = (i, j) => (j + 64) * 256 + i + 64;
export const LINES = ALL.map((L, k) => { const P = L.line, s = [0]; for (let i = 1; i < P.length; i++) s.push(s[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const long = s.at(-1);
  for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], R = Math.max(a[2], b[2]) + REACH, q = { L, k, ax: a[0], az: a[1], dx: b[0] - a[0], dz: b[1] - a[1], ll: (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2, w0: a[2], w1: b[2], s0: s[i - 1], s1: s[i] };
    for (let v = Math.floor((Math.min(a[1], b[1]) - R) / SQ); v <= (Math.max(a[1], b[1]) + R) / SQ; v++) for (let u = Math.floor((Math.min(a[0], b[0]) - R) / SQ); u <= (Math.max(a[0], b[0]) + R) / SQ; u++) { const n = key(u, v); if (!squares.has(n)) squares.set(n, []); squares.get(n).push(q); } }
  return { L, long, s }; });
// the nearest fire: out.d: metres inside its bank (over 0) or outside (under), out.w: half its width, out.hot, out.x, out.z: which way it runs, out.s: how far down its bed, out.k: which line (-1: a lake). false: none near
export function fireAt(x, z, out, dry = false) {
  let best = -1e9, B = null, bt = 0; const list = squares.get(key(Math.floor(x / SQ), Math.floor(z / SQ)));
  if (list) for (let i = 0; i < list.length; i++) { const q = list[i], o = OPEN[q.L.name]; if (o <= 0 && !dry) continue; let t = ((x - q.ax) * q.dx + (z - q.az) * q.dz) / q.ll; t = t < 0 ? 0 : t > 1 ? 1 : t; const e = Math.hypot(x - q.ax - q.dx * t, z - q.az - q.dz * t), s = q.s0 + (q.s1 - q.s0) * t; let w = q.w0 + (q.w1 - q.w0) * t, d = w - e;
    if (!dry && o < 1) { const front = o * (LINES[q.k].long + 40), past = front - s; if (past < 0) continue; if (past < 60) { const c = Math.sqrt(1 - (1 - past / 60) ** 2); d = w * c - e; } }      // (a front is round: it comes down its bed like a tongue)
    if (d > best) { best = d; B = q; bt = t; } }
  // the lakes: in the mountain, and the ring in the Hearth
  let lake = 0; { const r = Math.hypot(x - SMOKE.x, z - SMOKE.z), d = SMOKE.lake - r; if (d > best && d > -REACH) { best = d; lake = 1; } } if (x > HEARTH.x - 1300 && x < HEARTH.x + 1300 && z > HEARTH.z - 1300 && z < HEARTH.z + 1300) { const r = Math.hypot(x - HEARTH.x, z - HEARTH.z), d = Math.min(r - HEARTH.ring[0], HEARTH.ring[1] - r); if (d > best) { best = d; lake = 2; } }
  { const r = Math.hypot(x - KETTLE.x, z - KETTLE.z), d = KETTLE.r - 22 - r; if (d > best && d > -REACH) { best = d; lake = 3; } }
  if (best < -REACH) return false; out.d = best; out.k = lake ? -lake : B.k;
  if (lake) { const at = lake === 1 ? SMOKE : lake === 2 ? HEARTH : KETTLE, cx = at.x, cz = at.z, r = Math.hypot(x - cx, z - cz) || 1, run = lake === 2 ? 2.4 : 1.6; out.w = lake === 1 ? SMOKE.lake : lake === 2 ? 250 : KETTLE.r - 22; out.hot = lake === 1 ? 0.8 : lake === 2 ? 0.72 : KETTLE.hot; out.x = -(z - cz) / r * run; out.z = (x - cx) / r * run; out.s = 0; }
  else { const l = Math.sqrt(B.ll); out.w = B.w0 + (B.w1 - B.w0) * bt; out.hot = B.L.hot; out.x = B.dx / l * B.L.run; out.z = B.dz / l * B.L.run; out.s = B.s0 + (B.s1 - B.s0) * bt; }
  return true;
}
const F = {};
export function hotAt(x, z) { if (!fireAt(x, z, F)) return 0; const k = F.d >= 0 ? 1 : 1 + F.d / 60; return k <= 0 ? 0 : k * (0.45 + 0.55 * F.hot); }
