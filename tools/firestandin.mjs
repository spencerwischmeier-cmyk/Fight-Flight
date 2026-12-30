// Smokeholm in a few lines, for whoever builds on it before LAND's land is there: the plan's points as cones and plateaus, the level places level, the sea round it (tools/firethings.node.mjs)
import { LEVEL, WET } from '../src/areas/fire-things-plan.js';
const s = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function standin(x, z) {
  let y = -40; const isle = (cx, cz, rx, rz, top) => { const d = Math.hypot((x - cx) / rx, (z - cz) / rz); y = Math.max(y, -40 + (40 + top) * s(1.12, 0.86, d)); }; isle(-850, -5250, 10650, 8250, 60); isle(-12500, 11500, 2500, 2000, 30); { const d = Math.hypot(x + 12500, z - 11000); y += y > 0 ? 270 * s(1800, 0, d) : 0; }
  if (y > 0) { const m = Math.hypot(x + 3800, z + 7600); y = Math.max(y, 2100 - Math.max(0, m - 350) * 0.58, 60 + 380 * s(9000, 2500, Math.hypot(x + 1500, z + 5200))); if (m < 350) y = 2100 - 260 * s(350, 200, m); const t = Math.hypot(x + 6400, z + 6600); y = Math.max(y, 1180 - Math.max(0, t - 260) * 0.6); const c = Math.hypot(x - 5600, z + 6200); if (c < 2600) y = c < 1580 ? 60 + 600 * s(1420, 1600, c) : Math.max(y, 660 * s(2600, 1700, c)); if (Math.abs(x - 5200) < 300 && z > -5200 && z < -3400) y = Math.min(y, 80); }
  { const d = Math.hypot(x - 14500, z + 3500), a = Math.atan2(z + 3500, x - 14500), open = Math.abs(a - Math.PI / 2) < 0.38; y = Math.max(y, open && d > 300 ? -30 : d < 620 ? -30 : -40 + 680 * s(1900, 760, d) * s(600, 700, d)); }
  for (const l of LEVEL) { const c = Math.cos(l.a), q = Math.sin(l.a), dx = x - l.x, dz = z - l.z, u = Math.abs(dx * c + dz * q) - l.half[0], v = Math.abs(-dx * q + dz * c) - l.half[1], d = Math.max(0, u, v), k = s(l.soft, 0, d); y += (l.y - y) * k; }
  if (x > 3700 && x < 5600 && z > 2150) y = Math.min(y, -14); for (const w of WET) if (Math.hypot(x - w.x, z - w.z) < w.r) y = Math.min(y, -w.deep - 1); return y;
}
