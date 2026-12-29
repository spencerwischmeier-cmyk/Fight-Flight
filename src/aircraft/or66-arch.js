// The arch of the OR-66 Outrigger: the one wing that joins its two hulls, curved from side to side, with the pilot, two mouths for the air and nothing else in its
// front edge. From ahead it is one band from hull to hull: strut, mouth, sensor strip under the glass, mouth, strut; the brow over it and the chin under it are two
// unbroken lines. Behind the band it is a thick wing that closes to an edge. All sizes in metres, `x` out from the middle line.
import * as K from '../airframe-kit.js';
import { ductUV } from './duct-look.js';

const { lerp, clamp, uvTop, uvBottom } = K;
export const ARCH = { zL: -3.9, back: 0.36, chord: 5.25, y: 0.42, fall: 0.0958, T: 0.385, G: 0.205, peak: 0.38, SA: 0.86, SB: 1.48, nose: 0.34 };
const A = ARCH;
export const front = x => A.zL + A.back * x * x, rear = x => front(x) + A.chord, midY = x => A.y - A.fall * x * x;
// half the thickness there is at a share `c` of the way back: G at the brow, T at its thickest, a hair at the rear edge
export const half = c => (c <= A.peak ? A.G + (A.T - A.G) * (1 - (1 - c / A.peak) ** 2.2) : 0.006 + (A.T - 0.006) * (1 - ((c - A.peak) / (1 - A.peak)) ** 1.75));
// how far the closed front stands out before the brow: full in the middle, rounded off beside each mouth
export const nose = x => { const u = Math.abs(x); return u <= A.SA ? A.nose * (1 - 0.86 * (u / A.SA) ** 6) : 0.05 + 0.2 * clamp((u - A.SB) / 0.25, 0, 1); };
export const skinAt = (x, c, f = 1) => [x, midY(x) + f * half(c), front(x) + c * A.chord];
const over = f => (z, x) => { const c = (z - front(x)) / A.chord; return c >= 0 ? midY(x) + f * half(Math.min(1, c)) : midY(x) + f * A.G * Math.sqrt(Math.max(0, 1 - (c * A.chord / nose(x)) ** 2)); };
export const topY = over(1), bottomY = over(-1);
const up = (x, y, z) => uvTop(x, z), down = (x, y, z) => uvBottom(x, z);

// The light of the two skins from their own curve, so that few points show no facets.
function lit(geo, f) {
  const P = geo.attributes.position, N = geo.attributes.normal, e = 3e-3, Y = f > 0 ? topY : bottomY;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), c = clamp((P.getZ(i) - front(x)) / A.chord, 0.004, 0.996), z = front(x) + c * A.chord, nx = -(Y(z, x + e) - Y(z, x - e)) / (2 * e), nz = -(Y(z + e, x) - Y(z - e, x)) / (2 * e), l = Math.hypot(nx, 1, nz);
    N.setXYZ(i, f * nx / l, f / l, f * nz / l);
  }
  return geo;
}
export function arch({ far = false, reach = 2.1 } = {}) {
  const skin = [], dark = [], plain = K.GRADE.plain;
  const xs0 = far ? [0, A.SA, reach] : [0, 0.3, 0.58, A.SA, 1.17, A.SB, 1.7, reach], xs = [...xs0.slice(1).reverse().map(x => -x), ...xs0];
  const cs = far ? [0, 0.38, 1] : [0, 0.03, 0.08, 0.15, 0.24, 0.34, 0.45, 0.56, 0.67, 0.77, 0.86, 0.94, 1];
  for (const f of [1, -1]) skin.push(lit(K.surface(cs.map(c => xs.map(x => skinAt(x, c, f))), f > 0 ? up : down, [0, f, 0]), f));
  skin.push(K.surface([1, -1].map(f => xs.map(x => skinAt(x, 1, f))), up, [0, 0, 1]));
  // the closed parts of the front: the middle under the glass, and a strut beside each hull
  // (its first row lies a finger's width in under the sheet beside it: edge to edge, sky came through in specks)
  const strip = (list, n) => { for (const f of [1, -1]) skin.push(K.surface([list.map(x => [x, midY(x) + f * (half(0.012) - 0.004), front(x) + 0.012 * A.chord]), ...Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI / 2 * i / n; return list.map(x => [x, midY(x) + f * A.G * Math.cos(a), front(x) - nose(x) * Math.sin(a)]); })], f > 0 ? up : down, null, [0, 0.3, 0])); };
  const mid = far ? [0, A.SA] : [0, 0.25, 0.46, 0.62, 0.74, 0.81, A.SA];
  strip([...mid.slice(1).reverse().map(x => -x), ...mid], far ? 2 : 6);
  for (const s of [1, -1]) {
    strip((far ? [A.SB, reach] : [A.SB, 1.58, 1.7, reach]).map(x => s * x), far ? 2 : 5);
    // a mouth: from the sheet's own edge, a square with round corners, round a lip two fingers thick and back into the dark; the duct bends out into the hull
    const n = far ? 8 : plain ? 16 : 32, ring = (d, k, q, move = 0) => Array.from({ length: n + 1 }, (_, i) => {
      const a = 2 * Math.PI * i / n, c = Math.cos(a), t = Math.sin(a), m = q > 0 ? q : 1, g = q > 0 ? 1 / (Math.abs(c) ** (2 / m) + Math.abs(t) ** (2 / m)) ** (m / 2) : 1 / Math.max(Math.abs(c), Math.abs(t));
      const u = c * g, v = t * g, xm = (A.SA + A.SB) / 2 + move, x = xm + u * (A.SB - A.SA) / 2 * k[0], xf = clamp(x, A.SA, A.SB);
      return [s * x, midY(Math.min(x, 1.75)) + v * A.G * k[1], front(xf) + d];
    });
    if (far) { dark.push(K.surface([ring(0.02, [1, 1], 0), ring(0.4, [0.05, 0.05], 0)], K.DARK_UV, [0, 0, -1])); continue; }
    const centre = [s * (A.SA + A.SB) / 2, midY(1.17), front(1.17) + 0.8];
    skin.push(K.surface([ring(0.02, [1.02, 1.01], 0), ring(-0.012, [0.985, 0.97], 0.3), ring(-0.02, [0.955, 0.93], 0.3), ring(-0.005, [0.93, 0.89], 0.3), ring(0.05, [0.92, 0.87], 0.3)], (x, y, z) => (y > midY(x) ? uvTop(x, z) : uvBottom(x, z)), [0, 0, -1]));
    const deep = [[0.05, 0.92, 0.87, 0.3, 0], [0.5, 0.92, 0.9, 0.4, 0.02], [1.1, 0.95, 0.98, 0.6, 0.12], [1.8, 1.0, 1.1, 0.8, 0.34], [2.3, 0.9, 1.1, 1, 0.55], [2.32, 0.05, 0.06, 1, 0.55]];
    dark.push(K.surface(deep.map(([d, a, b, q, m]) => ring(d, [a, b], q, m)), ductUV(deep.map(l => centre[2] + l[0])), null, centre, true));
  }
  return { skin, dark };
}
