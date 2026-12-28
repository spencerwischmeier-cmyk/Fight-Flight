// The arch over the Red Stair: a bar of rock from wall to wall, 190 m of air under it. Plain numbers (the country is made in a thread of its own): desert-arch.js builds the mesh from the same bar.
// Metres from the country's middle; s metres along the bar from its middle, u metres along the canyon.
import { ARCH } from './desert-shape.js';
export const HALF_SPAN = 268, TOP = ARCH.floor + 262;
const nx = -ARCH.dz, nz = ARCH.dx;
const lump = (s, k) => Math.sin(s / 41 + k) * 0.6 + Math.sin(s / 17.3 + k * 2.1) * 0.4;
export function bar(s, out) {                              // its top, its underside and half its breadth there
  const t = Math.min(1, Math.abs(s) / HALF_SPAN);
  out.top = TOP + 30 * t * t + 9 * lump(s, 1) + 5 * Math.sin(s / 90 + 1); out.low = TOP - 40 - 186 * Math.pow(t, 2.3) - 7 * lump(s, 4); out.wide = 24 + 46 * t * t + 5 * lump(s, 2); return out;
}
const b = { top: 0, low: 0, wide: 0 };
export function over(x, z, y) {                            // the top of the stone, for whoever is inside it; else 0
  const dx = x - ARCH.x, dz = z - ARCH.z; if (dx > 330 || dx < -330 || dz > 330 || dz < -330) return 0;
  const s = dx * nx + dz * nz, u = dx * ARCH.dx + dz * ARCH.dz; if (Math.abs(s) > HALF_SPAN || Math.abs(u) > 72) return 0;
  bar(s, b); return y < b.top && y > b.low && Math.abs(u) < b.wide ? b.top : 0;
}
