// The Broadleaf's exhaust (round 13): a flying wing hides its jets in flat slots, not in round pipes pressed oval.
//   boxed    takes a round pipe's pieces and squares them: every ring becomes a flat box with round corners
//   lips     the body's own skin carried over and under the slot: a short lip above, a long pointed deck below
import * as K from '../airframe-kit.js';

const { lerp } = K;

// `wide`, `flat`: how the pipe's radius goes sideways and up; `p`: how square (2 is an ellipse, 5 a box with round corners)
export function boxed(pieces, x, y, { wide, flat, p = 5 }) {
  const map = (X, Y) => { const dx = X - x, dy = Y - y, r = Math.hypot(dx, dy); if (r < 1e-6) return [x, y]; const c = dx / r, s = dy / r, k = 1 / (Math.abs(c) ** p + Math.abs(s) ** p) ** (1 / p); return [x + dx * k * wide, y + dy * k * flat]; };
  for (const g of pieces) {
    const P = g.attributes.position, N = g.attributes.normal, h = 1e-3;
    for (let i = 0; i < P.count; i++) {
      const X = P.getX(i), Y = P.getY(i), n = [N.getX(i), N.getY(i), N.getZ(i)], q = map(X, Y);
      // the normal goes with the surface: by the map's own slopes, turned inside out
      const a = map(X + h, Y), b = map(X, Y + h), xx = (a[0] - q[0]) / h, yx = (a[1] - q[1]) / h, xy = (b[0] - q[0]) / h, yy = (b[1] - q[1]) / h, D = xx * yy - xy * yx || 1e-6;
      const nx = (yy * n[0] - yx * n[1]) / D, ny = (-xy * n[0] + xx * n[1]) / D, l = Math.hypot(nx, ny, n[2]) || 1;
      P.setXY(i, q[0], q[1]); N.setXYZ(i, nx / l, ny / l, n[2] / l);
    }
  }
  return pieces;
}

// `x` the slot's middle, `half` its half-width, `y`, `h` its middle and half-height at the exit; `z0` where the body's skin stops,
// `over`, `under` where the two lips end; `point`: how much further back the lower one goes in the middle.
export function lips({ body, sign, x, y, half, h, z0, over, under, point = 0.2, uvTop, uvBottom }) {
  const ks = [-1, -0.5, 0, 0.5, 1], at = k => sign * (x + k * half);
  const sheet = (up, z1, tip, thick) => K.slab([0, 0.3, 0.6, 1].map(t => ks.map(k => { const X = at(k), z = lerp(z0 - 0.12, z1(k), t), a = (up > 0 ? body.topY : body.bottomY)(z0 - 0.12, X) + up * 0.006, e = t * t * (3 - 2 * t); return [X, lerp(a, tip, e), z]; })),
    thick, up > 0 ? (px, py, pz) => uvTop(px, pz) : (px, py, pz) => uvBottom(px, pz), [0, up, 0], up > 0 ? null : (px, py, pz) => uvTop(px, pz));
  return [sheet(1, () => over, y + h + 0.03, 0.022), sheet(-1, k => under - point * Math.abs(k), y - h - 0.022, 0.018)];
}
