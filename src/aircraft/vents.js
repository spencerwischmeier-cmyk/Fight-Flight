// Vents and scoops (round 13): the small openings that tell one aircraft's back from another's.
import * as K from '../airframe-kit.js';

// The kit's louvres. A friend's shape is thinned to a few triangles, and slats so fine melted into one dark wedge
// there: a friend gets one dark patch of the same size.
export function vents({ n = 5, gap = 0.12, deep = 0.045, ...rest }) {
  if (!K.GRADE.plain) return K.louvres({ ...rest, n, gap, deep });
  const { x0, x1, z, rake = 0, skinY, up = 1 } = rest, long = (n - 1) * gap + deep, xm = (x0 + x1) / 2, y = skinY(z + long / 2, xm) + up * 0.03;
  const dx = (skinY(z + long / 2, x1) - skinY(z + long / 2, x0)) / (x1 - x0), dz = (skinY(z + long, xm) - skinY(z, xm)) / long;          // (flat, and touching the skin at its middle: nothing for the thinning to fold)
  return [K.surface([0, 1].map(v => [x0, x1].map((x, i) => [x, y + (x - xm) * dx + (v - 0.5) * long * dz, z + v * long + rake * i])), K.DARK_UV, [0, up, 0])];
}

// A small scoop that stands on the skin with its mouth forward: half a hood, `wide` to each side and `high`, from z
// back over `long` metres, where it has sunk into the skin again. `skinY(z, x)` is the skin, `lean` how far the lip's top
// stands ahead of its feet. Gives pieces for the skin and for the dark parts: { skin, dark }.
export function scoop({ x, z, long = 0.7, wide = 0.1, high = 0.11, lean = 0.05, skinY, uv, n = 8 }) {
  const arc = (t, k, zz, sink = 0.012) => Array.from({ length: n + 1 }, (_, i) => {
    const a = Math.PI * i / n, c = Math.cos(a), s = Math.sin(a), px = x - Math.sign(c) * Math.pow(Math.abs(c), 0.6) * wide * k * (1 - 0.25 * t), pz = zz - lean * s * (1 - t);
    return [px, skinY(pz, px) - sink + Math.pow(s, 0.6) * high * k * (1 - t * t), pz];
  });
  const mouth = arc(0, 0.8, z + 0.05), floor = mouth.map(p => [p[0], skinY(p[2], p[0]) - 0.012, p[2]]);
  const skin = K.surface([arc(0, 0.8, z + 0.05), arc(0, 0.82, z + 0.004), arc(0, 0.92, z - 0.008), arc(0, 1, z + 0.012), ...[0.12, 0.35, 0.6, 0.8, 0.93, 1].map(t => arc(t, 1, z + long * t))].reverse(),
    uv, null, [x, skinY(z + long * 0.4, x) - 0.05, z + long * 0.4], false, 5);
  return { skin: [skin], dark: [K.surface([mouth, floor], K.DARK_UV, [0, 0, -1])] };
}

// A thick plate bolted to the outside of a body, with bevelled edges that catch the light: from z0 to z1 and from angle
// a0 to a1 round the section (0 is the right-hand edge, -90 degrees the keel; keep to one half, over or under). `sign`
// -1 puts it on the left.
export function plate({ body, sign = 1, z0, z1, a0, a1, proud = 0.025, bevel = 0.045, uv, across = 5, along = 3 }) {
  const line = (from, to, b, n) => [from, from + b, from + b * 1.4, ...Array.from({ length: n - 1 }, (_, i) => K.lerp(from + b * 1.4, to - b * 1.4, (i + 1) / n)), to - b * 1.4, to - b, to];
  const zm = (z0 + z1) / 2, round = body.fus(zm).w, zs = line(z0, z1, bevel, along), as = line(a0 * K.DEG, a1 * K.DEG, bevel / round, across);
  return K.surface(zs.map((z, r) => as.map((a, c) => {
    const x = body.fus(z).w * Math.cos(a), y = Math.sin(a) > 0 ? body.topY(z, x) : body.bottomY(z, x), n = K.bodyNormal(body, z, a), h = r && c && r < zs.length - 1 && c < as.length - 1 ? proud : -0.006;
    return [sign * (x + n[0] * h), y + n[1] * h, z + n[2] * h];
  })), uv, null, [0, body.fus(zm).yc, zm]);
}

// Aerials on an aircraft's back (round 14): the kit's one blade stood on all of them. A lens in section, like the blade: 'shark' is
// long, low and swept, 'mast' tall and thin as on an older aircraft; 'puck' is a flat round dome.
const COAT = K.COAT_UV(0.8), AERIALS = { shark: { high: 0.12, root: [-0.3, 0.22], tip: [0.06, 0.24], t: 0.022 }, mast: { high: 0.3, root: [-0.09, 0.07], tip: [0.05, 0.12], t: 0.012 } };
export function aerial(kind, z, skinY, x = 0) {
  const y = skinY(z, x);
  if (kind === 'puck') {
    const ring = (r, h) => Array.from({ length: 11 }, (_, i) => { const a = Math.PI * 2 * i / 10, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r * 1.2; return [px, skinY(pz, px) + h, pz]; });
    return K.surface([ring(0.13, -0.01), ring(0.105, 0.028), ring(0.004, 0.042)], COAT, [0, 1, 0]);
  }
  const { high, root, tip, t } = AERIALS[kind], row = (h, [a, b], w) => [[0, a], [w, K.lerp(a, b, 0.4)], [0, b], [-w, K.lerp(a, b, 0.4)], [0, a]].map(([dx, dz]) => [x + dx, h < 0 ? skinY(z + dz, x) + h : y + h, z + dz]);
  const top = row(high, tip, t * 0.5);
  return K.merge([K.surface([row(-0.03, root, t), top], COAT, null, [x, y + high * 0.45, z]), K.surface([[top[0], top[1]], [top[3], top[2]]], COAT, [0, 1, 0])]);
}
