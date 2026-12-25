// The first jet's last touches (round 14; the jet itself is src/jet-detail.js): the tips of its fins and tailplanes, and
// something to see on its belly, which was one bare sheet from the nose to the pipes. (`door` serves the FS-17 as well.)
import * as K from '../airframe-kit.js';
import { tipped } from './tips.js';

// Straight cuts, in line with the wing's own edges: it hides from radar, so nothing on it is round. The front corner of
// a fin's top is cut off, and the rear corner of a tailplane's tip. (No more triangles than before: the last
// station but one moves to where the cut begins, FIN_CUT and STAB_CUT.)
export const FIN_CUT = 2.42, STAB_CUT = 2.2;
export const finTip = at => tipped(at, 2.75, { run: 2.75 - FIN_CUT, lead: 0.5, trail: 0.05, round: false });
export const stabTip = at => tipped(at, 2.6, { run: 2.6 - STAB_CUT, lead: 0, trail: 0.42, round: false });

const flat = (rows, uv, n) => K.surface(rows, uv, n);

// A door bolted over an engine: a sheet that stands `proud` of the belly and a bevel all round it, each a surface of its
// own so that the bevel is a clean line of light. x0 to x1 out from the middle, z0 to z1 along.
export function door({ sign, x0, x1, z0, z1, body, uv, proud = 0.014, bevel = 0.03 }) {
  const at = (x, z, d) => [sign * x, body.bottomY(z, x) - d, z];
  const xs = [0, 1 / 3, 2 / 3, 1].map(t => K.lerp(x0 + bevel, x1 - bevel, t)), zs = [0, 0.5, 1].map(t => K.lerp(z0 + bevel, z1 - bevel, t));
  const loop = (X, Z) => [...X.map(x => [x, Z[0]]), ...Z.slice(1).map(z => [X[3], z]), ...X.slice(0, 3).reverse().map(x => [x, Z[2]]), [X[0], Z[1]], [X[0], Z[0]]];
  const inner = loop(xs, zs), outer = loop([x0, xs[1], xs[2], x1], [z0, zs[1], z1]);
  return [flat(zs.map(z => xs.map(x => at(x, z, proud))), uv, [0, -1, 0]), flat([outer.map(p => at(...p, -0.006)), inner.map(p => at(...p, proud))], uv, [0, -1, 0])];
}

// The eye under the nose: a low box of flat dark panes in a painted rim, pointed at both ends.
function eye({ z, long, wide, deep, body, uv }) {
  const ring = (k, d) => [[0, -0.5], [1, -0.2], [1, 0.16], [0, 0.5], [-1, 0.16], [-1, -0.2], [0, -0.5]].map(([x, t]) => { const px = x * wide * k, pz = z + t * long * K.lerp(1, k, 0.75); return [px, body.bottomY(pz, px) - d, pz]; });
  const a = ring(1, -0.006), b = ring(0.86, deep * 0.24), c = ring(0.5, deep), skin = [], dark = [], centre = [0, body.bottomY(z, 0) + 0.1, z];
  for (let i = 0; i < 6; i++) {          // (each pane a sheet of its own: flat, with a hard edge)
    skin.push(K.surface([[a[i], a[i + 1]], [b[i], b[i + 1]]], uv, null, centre));
    dark.push(K.surface([[b[i], b[i + 1]], [c[i], c[i + 1]]], K.DARK_UV, null, centre));
  }
  dark.push(K.surface([[c[1], c[0], c[5]], [c[2], c[3], c[4]]], K.DARK_UV, [0, -1, 0]));
  return { skin, dark };
}

// A strake under the tail: a thin plate that leans outward. Short and well forward, so that the pipes still touch the
// runway first when the nose is pulled up too soon.
function strake({ sign, x, z0, z1, deep, lean, body, uv }) {
  const top = z => body.bottomY(z, x) + 0.03, n = [Math.cos(lean), Math.sin(lean)];          // (the way its outer face looks)
  const p = (z, d, side) => [sign * (x + Math.sin(lean) * d + n[0] * side), top(z) - Math.cos(lean) * d + n[1] * side, z];
  const root = [z0, z1], tip = [z0 + (z1 - z0) * 0.48, z1 - 0.1], h = 0.013;
  const face = s => K.surface([root.map(z => p(z, 0, s * h * 1.6)), tip.map(z => p(z, deep, s * h))], uv, [sign * n[0] * s, n[1] * s, 0]);
  const rim = [[root[0], 0, 1.6], [tip[0], deep, 1], [tip[1], deep, 1], [root[1], 0, 1.6]];
  return [face(1), face(-1), K.surface([1, -1].map(s => rim.map(([z, d, k]) => p(z, d, s * h * k))), uv, null, p((z0 + z1) / 2, deep * 0.4, 0))];
}

export function underside({ body, uv }) {
  const e = eye({ z: -7.55, long: 0.95, wide: 0.16, deep: 0.13, body, uv }), skin = [...e.skin];
  for (const sign of [1, -1]) {
    for (const [z0, z1] of [[4.0, 5.75], [5.8, 7.6]]) skin.push(...door({ sign, x0: 0.42, x1: 1.4, z0, z1, body, uv }));
    skin.push(...strake({ sign, x: 1.66, z0: 4.95, z1: 7.05, deep: 0.27, lean: 24 * K.DEG, body, uv }));
  }
  return { skin, dark: e.dark };
}
