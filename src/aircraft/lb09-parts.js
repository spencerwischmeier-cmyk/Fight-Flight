// The LB-09's own small parts: what the smallest aircraft has and no other does.
//   foldJoint   where the wing's outer third folds: hinge knuckles along the upper skin, the locking pins' covers underneath
//   cover       the lug it is carried by, on its back, between two sprung doors
//   pegs        small pressed-in things: the carrier's two locating cups, the filler caps, the earthing point
import * as THREE from 'three';
import * as K from '../airframe-kit.js';
import * as F from './foes-kit.js';

const { lerp, DARK_UV } = K;
const STEEL = [0.605, 0.975];          // (a flat patch of the paint sheet: bare steel)

// a short round bar from p to q with flat ends, in bare metal or in the skin's paint
function bar(p, q, r, n = 8, uv = null) {
  const g = K.rod(p, q, r, n);
  if (uv) F.painted(g, uv); else K.flat(g, ...STEEL);
  return g;
}

// (half the gap between the two pieces of the wing: a hair where the painter can draw the line, K.inked, else wide enough to be seen)
export const FOLD_GAP = plain => (K.inked && !plain ? 0.0015 : 0.008);
export function foldJoint({ sign, at, x, normal, plain }) {
  const st = at(x), skin = [], dark = [], outer = [], on = (c, side, h) => { const p = K.mix3(st.le, st.te, c), t = K.halfThick(st, c) * side + h; return [p[0] + normal[0] * t, p[1] + normal[1] * t, p[2] + normal[2] * t]; };
  // the dark of the gap, a little inside both skins
  const line = Array.from({ length: 9 }, (_, i) => 0.015 + 0.955 * i / 8), gap = side => [-0.007, 0.007].map(o => line.map(c => { const p = on(c, side, -side * 0.004); return [p[0] + o, p[1], p[2]]; }));
  dark.push(K.surface(gap(1), DARK_UV, normal), K.surface(gap(-1), DARK_UV, normal.map(v => -v)));
  if (plain) return { skin, dark, outer };
  if (K.inked) dark.push(K.inked([F.up, F.down].map(uv => ({ uv: [line[0], line.at(-1)].map(c => uv(...K.mix3(st.le, st.te, c))), w: 0.016, kind: 'end' }))));
  // the hinge: a row of knuckles let into the upper skin, every other one on the outer wing
  for (let i = 0; i < 6; i++) { const c = 0.13 + i * 0.09, a = on(c, 1, 0.001), b = on(c + 0.076, 1, 0.001), o = (i % 2 ? 1 : -1) * 0.004 * sign; (i % 2 ? outer : skin).push(bar([a[0] + o, a[1], a[2]], [b[0] + o, b[1], b[2]], 0.0135, 7, F.up)); }
  // two locking pins underneath: a round cover either side of the seam, with the pin's head in it
  for (const c of [0.2, 0.55]) for (const o of [-0.045, 0.045]) { const p = on(c, -1, -0.004); (o > 0 ? outer : skin).push(bar([p[0] + sign * o, p[1] + 0.012, p[2]], [p[0] + sign * o - normal[0] * 0.012, p[1] - 0.008, p[2]], 0.022, 9, F.down)); }
  // what the fold uncovers: on each end wall a dark hollow, and on the inner one the two steel pins the wing locks on
  for (const [list, side] of [[skin, 1], [outer, -1]]) {
    const wx = x - side * (FOLD_GAP(plain) - 0.0008), end = at(wx), cs = [0.1, 0.2, 0.34, 0.5, 0.66, 0.78], edge = k => cs.map(c => { const p = K.mix3(end.le, end.te, c), t = K.halfThick(end, c) * 0.68 * k; return [p[0] + sign * side * 0.0006, p[1] + t, p[2]]; });
    list.push(K.surface([edge(1), edge(-1)], DARK_UV, [sign * side, 0, 0]));
  }
  for (const c of [0.2, 0.55]) { const p = K.mix3(st.le, st.te, c); skin.push(bar([p[0] - sign * 0.05, p[1], p[2]], [p[0] + sign * 0.005, p[1] + 1e-4, p[2]], 0.016, 8)); }
  return { skin, dark, outer };
}

export function cover({ z, skinY, uv, plain }) {
  const skin = [], dark = [], y = (zz, x) => skinY(zz, x), at = (x, zz, h) => [x, y(zz, x) + h, zz];
  // a low collar round the slot, its edge bevelled
  const ring = (a, b, h) => Array.from({ length: 21 }, (_, i) => { const t = Math.PI * 2 * i / 20, c = Math.cos(t), s = Math.sin(t); return at(Math.sign(c) * Math.abs(c) ** 0.55 * a, z + Math.sign(s) * Math.abs(s) ** 0.7 * b, h); });
  const flat = (x, _, zz) => uv(x, zz);
  if (plain) return { skin, dark: [K.surface([ring(0.09, 0.2, 0.008), ring(0.002, 0.002, 0.008)], DARK_UV, [0, 1, 0])] };
  skin.push(K.surface([ring(0.17, 0.3, -0.006), ring(0.15, 0.28, 0.016), ring(0.105, 0.22, 0.019)], flat, [0, 1, 0]));
  dark.push(K.surface([ring(0.106, 0.221, 0.0185), ring(0.098, 0.212, 0.004), ring(0.002, 0.002, 0.004)], DARK_UV, [0, 1, 0]));
  // two sprung doors, each hinged along its outer side, held a little open by the lug that stands between them
  for (const s of [1, -1]) {
    const rows = [-0.195, -0.06, 0.06, 0.195].map(dz => [0.1, 0.066, 0.034].map((x, i) => at(s * x, z + dz, [0.012, 0.024, 0.034][i])));
    for (const g of F.plate(rows, [0, 1, 0], flat, { lift: 0.002, thick: 0.008 })) skin.push(g);
    for (const dz of [-0.12, 0.12]) skin.push(bar(at(s * 0.106, z + dz - 0.035, 0.018), at(s * 0.106, z + dz + 0.035, 0.018), 0.009, 6));
  }
  // the lug: two cheeks of forged steel with a pin through them
  for (const s of [1, -1]) {
    const cheek = [[-0.085, 0.0], [-0.06, 0.07], [-0.02, 0.095], [0.02, 0.095], [0.06, 0.07], [0.085, 0.0]], x = s * 0.019, face = o => cheek.map(([dz, h]) => [x + o, y(z + dz, 0) + h, z + dz]);
    const foot = o => cheek.map(([dz]) => [x + o, y(z + dz, 0) - 0.002, z + dz]), metal = () => STEEL;
    skin.push(K.surface([foot(0.008), face(0.008)], metal, [1, 0, 0]), K.surface([foot(-0.008), face(-0.008)], metal, [-1, 0, 0]), K.surface([face(-0.008), face(0.008)], metal, [0, 1, 0]));
  }
  skin.push(bar([-0.036, y(z, 0) + 0.066, z], [0.036, y(z, 0) + 0.066, z], 0.015, 9));
  return { skin, dark };
}

export function pegs({ topY, bottomY }) {
  const out = [], cup = (x, z, r, up) => { const f = up ? topY : bottomY, n = up ? 1 : -1, ring = (q, h) => Array.from({ length: 11 }, (_, i) => { const a = Math.PI * 2 * i / 10, px = x + Math.cos(a) * q, pz = z + Math.sin(a) * q; return [px, f(pz, px) + n * h, pz]; }); out.push(K.surface([ring(r, 0.004), ring(r * 0.1, 0.004)], DARK_UV, [0, n, 0])); };
  for (const s of [1, -1]) cup(s * 0.2, 1.28, 0.028, true);           // where the carrier's two feet locate, behind the lug
  cup(0.36, 0.98, 0.03, true); cup(-0.3, -0.35, 0.026, false);         // the filler cap and the earthing point
  return out;
}

// A short blade under the wing that follows its curve, with a launch rail on it: `y` the rail's middle, `low(z)` the wing's underside.
export function hanger({ x, z0, z1, y, low }) {
  const a = z0 + 0.3, b = z1 - 0.2, zs = [0, 0.05, 0.16, 0.36, 0.6, 0.82, 1], half = [0.002, 0.014, 0.024, 0.027, 0.024, 0.013, 0.002];
  const side = s => K.surface(zs.map((f, i) => [low(lerp(a, b, f)) + 0.012, y + 0.02].map((h, k) => [x + s * half[i], h, lerp(a, b, f) - (k ? 0.09 * (1 - f) : 0)])), F.down, [s, 0, 0]);
  return [side(1), side(-1), ...K.launcher({ x, y, w: 0.045, h: 0.052, z0, z1, uv: F.uvBottom })];
}
// A small smooth dome (a satellite aerial)
export function dome({ z, r, skinY, uv }) {
  const ring = (q, h) => Array.from({ length: 15 }, (_, i) => { const a = Math.PI * 2 * i / 14, px = Math.cos(a) * q, pz = z + Math.sin(a) * q * 1.25; return [px, skinY(pz, px) + h, pz]; });
  return K.surface([ring(r, -0.004), ring(r * 0.94, 0.012), ring(r * 0.6, 0.021), ring(0.003, 0.024)], uv, [0, 1, 0]);
}
// The gun in the body's sharp edge: a slim blister along it, open in front, with the barrel's end standing in the mouth. { skin, dark }
export function gunPort({ at: [x, y, z] }) {
  const pod = K.pod({ x, y, rx: 0.062, ry: 0.052, n: 12, stations: [[z, 0.66], [z + 0.03, 0.8], [z + 0.12, 0.96], [z + 0.3, 1], [z + 0.62, 0.62], [z + 0.86, 0.04]], uvTop: F.uvTop, uvBottom: F.uvBottom });
  const ring = (r, zz) => Array.from({ length: 13 }, (_, i) => { const a = Math.PI * 2 * i / 12; return [x + Math.cos(a) * r * 1.19, y + Math.sin(a) * r, zz]; });
  return { skin: [pod], dark: [K.surface([ring(0.0345, z - 0.001), ring(0.028, z + 0.004), ring(0.002, z + 0.03)], DARK_UV, [0, 0, -1]), F.barrel(x, y, z - 0.035, z + 0.05, 0.0165, 10)] };
}
// The tip of the nose, from the section at z on: a blunt round end `long` metres deep, closed (a body's own rings end in a point there, pinched like a pea pod).
export function noseCap({ z, long, body, uv, plain }) {
  const f = body.fus(z), n = plain ? 5 : 14, made = [];
  for (const h of [1, -1]) {
    // (its first ring lies a finger behind and just under the skin: no crack where the two meet)
    const nor = [], grid = (plain ? [1, 0.6, 0.02] : [1.001, 1, 0.88, 0.72, 0.52, 0.3, 0.1, 0.002]).map(k => Array.from({ length: n + 1 }, (_, i) => {
      const a = h * Math.PI * i / n, x = f.w * Math.cos(a), y = h > 0 ? body.topY(z, x) : body.bottomY(z, x), m = K.bodyNormal(body, z, a, h > 0); nor.push([m[0] * k, m[1] * k, m[2] * k - (1 - k)]);
      if (k > 1) { const b = body.fus(z + 0.01), X = b.w * Math.cos(a), Y = h > 0 ? body.topY(z + 0.01, X) : body.bottomY(z + 0.01, X); return [X * 0.998, b.yc + (Y - b.yc) * 0.998, z + 0.01]; }
      const o = k * (1 + 0.014 * k);
      return [x * o, f.yc + (y - f.yc) * o, z - long * (1 - k * k)]; }));
    const g = K.surface(grid, uv[h > 0 ? 0 : 1], [0, 0, -1]), N = g.attributes.normal; nor.forEach((m, i) => { const l = Math.hypot(...m); N.setXYZ(i, m[0] / l, m[1] / l, m[2] / l); }); made.push(g);
  }
  return K.merge(made);
}
// The trunk behind each mouth (round 16; it was a pod laid on the back, with a point behind and a crease all round): the mouth's own outline
// carried aft while it sinks into the body, the two run together like clay, so it has no end and no edge. Its front edge stands in the
// mouth's lip. `mouth`: { centre, half, square, rakeFrom, rake } as the intake has them, `lip` its z, `z1` where nothing is left of it.
export function trunk({ body, sign, mouth: { centre: [cx, cy], half: [hx, hy], square, rakeFrom, rake }, lip, z1, uv, plain }) {
  const p = 2 / square, sink = z => 0.56 * F.ramp(-0.62, z1, z), slim = z => 1 - 0.12 * F.ramp(-0.2, z1, z);
  // the outline over the body: the mouth's upper half, and outside it a steep wall down; `soft` metres of clay in the corner
  const roof = (z, x) => { const X = Math.abs(x - cx) / (hx * slim(z)), m = cy - sink(z); return X < 1 ? m + hy * Math.pow(1 - Math.pow(X, p), 1 / p) : m - (X - 1) * hx * 9; };
  const y = (z, x) => { const a = body.topY(z, x), b = roof(z, x), soft = 0.03 + 0.15 * F.ramp(lip + 0.1, 0.5, z), h = Math.max(0, soft - Math.abs(a - b)) / soft; return Math.max(a, b) + h * h * soft * 0.25; };
  const xs = plain ? [0.14, 0.235, 0.3, 0.5, 0.7, 0.775, 0.86, 1.0] : [0.1, 0.17, 0.215, 0.232, 0.25, 0.29, 0.36, 0.45, 0.54, 0.62, 0.68, 0.72, 0.745, 0.763, 0.785, 0.82, 0.87, 0.93, 0.99], ts = plain ? [0, 0.1, 0.3, 0.6, 1] : [0, 0.03, 0.08, 0.15, 0.23, 0.32, 0.42, 0.53, 0.65, 0.78, 0.9, 1];
  // (at the lip the wall follows the mouth's own lower half in, to where that goes into the body)
  const ringZ = (x, h) => lip + 0.045 + (x - rakeFrom[0]) * rake[0] + (rakeFrom[1] - h) * rake[1], low = q => { const X = cx + hx * Math.pow(Math.cos(q), square), h = cy - hy * Math.pow(Math.sin(q), square); return [X, h, ringZ(X, h)]; };
  let q = 0; while (q < 1.5) { const [X, h, z] = low(q); if (body.topY(z, X) >= h) break; q += 0.02; }
  const wall = xs.findIndex(x => x > cx + hx - 0.02), foot = low(q), n = xs.length - 1;
  const start = i => { const k = (i - wall) / 2, x = Math.max(cx - hx, xs[i]); if (i < wall) return [xs[i], null, ringZ(x, Math.max(cy, roof(lip, x)))]; if (k <= 1) return low(q * k); const X = lerp(foot[0], xs[n], (i - wall - 2) / (n - wall - 2)); return [X, body.topY(foot[2], X), foot[2]]; };
  // (the paint is taken along the skin, not from above: a wall this steep would draw one dot of the sheet out into a streak)
  const grid = [], nor = [], paint = [], over = [];
  for (const t of ts) {
    const row = [], long = [0];
    xs.forEach((x, i) => {
      const at = start(i), z = lerp(at[2], z1, t), px = t ? x : at[0], h = t ? y(z, x) : at[1] ?? y(z, x), e = 0.004; over.push(h - body.topY(z, px));
      const side = !t && i >= wall && i <= wall + 1, f = !t && i > wall ? body.topY : y, a = q * (i - wall) / 2;
      nor.push(side ? [sign * Math.cos(a), 0.15 - Math.sin(a), 0] : [-sign * (f(z, px + e) - f(z, px - e)) / (2 * e), 1, -(f(z + e, px) - f(z - e, px)) / (2 * e)]);
      row.push([sign * px, h - (i === 0 || i === xs.length - 1 || t === 1 ? 0.003 : 0), z]); if (i) long.push(long[i - 1] + Math.hypot(x - xs[i - 1], h - row[i - 1][1]));
    });
    grid.push(row); paint.push(long.map(l => sign * lerp(xs[0], xs.at(-1), l / long.at(-1))));
  }
  const g = K.surface(grid, (x, _, z, r, c) => uv(paint[Math.round(r * (ts.length - 1))][Math.round(c * (xs.length - 1))], 0, z), [0, 1, 0]), N = g.attributes.normal;
  nor.forEach((n, i) => { const l = Math.hypot(...n); N.setXYZ(i, n[0] / l, n[1] / l, n[2] / l); });
  // (where nothing is left of it the body's own skin shows: two skins in one place would flicker)
  const ix = [...g.index.array], keep = []; for (let i = 0; i < ix.length; i += 3) if (Math.max(over[ix[i]], over[ix[i + 1]], over[ix[i + 2]]) > 4e-4) keep.push(ix[i], ix[i + 1], ix[i + 2]);
  g.setIndex(keep); return g;
}
