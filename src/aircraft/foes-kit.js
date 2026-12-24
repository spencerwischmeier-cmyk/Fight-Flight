// What the FOES bot's three aircraft (fs17, aj8, cj3) share and the airframe kit does not have yet. The JETS bot
// folds this into src/airframe-kit.js next round; until then it only adds to the kit and changes nothing in it.
//   uvTop, uvBottom, uvTail   where each surface lands on the paint sheet (the first jet's layout)
//   sections, finSections     stations for a wing or a fin given as a short list of cross-sections (cranks allowed)
//   wingPanel, fin, allMoving a wing piece with its control surface, a fin with its rudder, a surface that tilts whole
//   halfFoil                  the top or the bottom half of a control surface, for ailerons that split open
//   plate, door               a panel with thickness lying on the skin (air brakes), built round its hinge
//   bubble, wellOf, hoop      a canopy shape sitting on a body, the cockpit opening under it, one more frame hoop
//   box, barrel, rail, fence  small hard parts: plates, gun barrels, a pylon with its missile rail, a wing fence
//   bodyStrip, finStrip, mover  a light strip on the body or on a fin; one line to register a moving piece
import * as THREE from 'three';
import * as K from '../airframe-kit.js';

const { lerp, clamp, mix3 } = K;
const neg = a => [-a[0], -a[1], -a[2]];
const dir = (a, b) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]) || 1; return [d[0] / l, d[1] / l, d[2] / l]; };
const vec = p => (p?.isVector3 ? p.clone() : new THREE.Vector3(p[0], p[1], p[2]));

// ---- the paint sheet (the same layout as src/jet-detail.js, with the fin kept on its own patch whatever its size)
export const uvTop = (x, z) => [0.25 + x * (0.5 / 14.4), (z + 10.5) * (0.74 / 21.0)];
export const uvBottom = (x, z) => [0.75 - x * (0.5 / 14.4), (z + 10.5) * (0.74 / 21.0)];
export const uvTail = (z, s, flip, inner) => {
  let u = clamp((z - 3.4) / 5.8, 0, 1);
  if (flip) u = 1 - u;
  return [(inner ? 0.25 : 0) + u * 0.25, 0.76 + clamp(s / 3.1, 0, 1) * 0.23];
};
export const up = (x, y, z) => uvTop(x, z), down = (x, y, z) => uvBottom(x, z);
export const gauss = x => Math.exp(-x * x);
export const ramp = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---- stations from a short list of cross-sections
// A wing: each section is [metres out from the middle, z of the leading edge, z of the trailing edge, height,
// thickness as a share of the chord]. Straight lines between sections, carried on past both ends.
export function sections(sign, list) {
  return s => {
    let i = 0;
    while (i < list.length - 2 && s > list[i + 1][0]) i++;
    const a = list[i], b = list[i + 1], f = (s - a[0]) / (b[0] - a[0]);
    const zl = lerp(a[1], b[1], f), zt = Math.max(zl + 0.12, lerp(a[2], b[2], f));
    return { le: [sign * s, lerp(a[3], b[3], f), zl], te: [sign * s, lerp(a[3], b[3], f), zt], t: Math.max(0.03, (zt - zl) * lerp(a[4], b[4], clamp(f, 0, 1))), s };
  };
}
// A fin standing on `root` ([x, y], x out from the middle) and leaning outward by `cant`: each section is
// [metres up the fin, z of the leading edge, z of the trailing edge, thickness share].
export function finSections(sign, root, cant, list) {
  const sx = Math.sin(cant) * sign, sy = Math.cos(cant);
  const at = s => {
    let i = 0;
    while (i < list.length - 2 && s > list[i + 1][0]) i++;
    const a = list[i], b = list[i + 1], f = (s - a[0]) / (b[0] - a[0]);
    const zl = lerp(a[1], b[1], f), zt = Math.max(zl + 0.12, lerp(a[2], b[2], f)), x = sign * root[0] + sx * s, y = root[1] + sy * s;
    return { le: [x, y, zl], te: [x, y, zt], t: Math.max(0.03, (zt - zl) * lerp(a[3], b[3], clamp(f, 0, 1))), s };
  };
  at.normal = [Math.cos(cant) * sign, -Math.sin(cant), 0];                          // the outward face
  at.up = (x, y) => (x - sign * root[0]) * sx + (y - root[1]) * sy;                 // how far up the fin a point is
  return at;
}

// ---- flying surfaces
// A piece of wing or tailplane with one control surface cut out of it. On both sides a positive angle puts the
// trailing edge DOWN.
export function wingPanel({ sign, at, spans, cut = null, far = false, rootWall = false, normal = [0, 1, 0], k = 14 }) {
  const w = K.flyingSurface({ at, spans, cut, far, K: far ? 2 : k, normal, rootWall, uvUp: up, uvDown: down });
  if (w.hinge && sign < 0) w.hinge.axis.negate();
  return w;
}
// A fin with its rudder. A positive angle puts the rudder's trailing edge to the RIGHT on every fin. Text reads
// left to right on an outer face, so a right-hand face's patch is mirrored; `single` is one fin on the middle line
// (both its faces are outer faces).
export function fin({ sign = 1, at, spans, cut = null, far = false, single = false, rootWall = false, k = 12 }) {
  return K.flyingSurface({
    at, spans, cut, far, K: far ? 2 : k, normal: at.normal, rootWall,
    uvUp: (x, y, z) => uvTail(z, at.up(x, y), sign > 0, false),
    uvDown: (x, y, z) => uvTail(z, at.up(x, y), sign < 0, !single),
  });
}
// A surface that tilts whole (a tailplane, a foreplane): closed at both ends and built round its pivot.
export function allMoving({ at, spans, pivot, far = false, normal = [0, 1, 0] }) {
  const s = K.flyingSurface({ at, spans, normal, K: far ? 2 : 12, rootWall: true, uvUp: up, uvDown: down });
  const g = K.merge(s.fixed);
  g.translate(-pivot[0], -pivot[1], -pivot[2]);
  return g;
}
// The top (side 1) or bottom (side -1) half of the control surface that K.flyingSurface would cut between spans a
// and b behind the chord fraction frac: the outside is the foil's own skin, the inside a flat dark face along the
// chord plane. Two of them lie closed as one aileron and open like a clam as an air brake. Built round `origin`.
export function halfFoil({ at, a, b, frac, normal, side, origin, n = 4 }) {
  const GAP = 0.014, sts = [a + GAP, lerp(a, b, 1 / 3), lerp(a, b, 2 / 3), b - GAP].map(at), outer = [], inner = [];
  for (const st of sts) {
    const o = [], i = [], f0 = frac(st) + GAP / K.chordOf(st);
    for (let k = 0; k <= n; k++) {
      const c = lerp(f0, 1, k / n), p = mix3(st.le, st.te, c), h = Math.max(0.005, K.halfThick(st, c)) * side;
      o.push([p[0] + normal[0] * h, p[1] + normal[1] * h, p[2] + normal[2] * h]);
      i.push([p[0] + normal[0] * side * 0.0015, p[1] + normal[1] * side * 0.0015, p[2] + normal[2] * side * 0.0015]);
    }
    outer.push(o); inner.push(i);
  }
  const face = side > 0 ? normal : neg(normal), uv = side > 0 ? up : down, last = sts.length - 1;
  const fwd = dir(sts[0].te, sts[0].le), span = dir(sts[0].le, sts[last].le), col = (rows, k) => rows.map(r => r[k]);
  const g = K.merge([
    K.surface(outer, uv, face), K.surface(inner, K.DARK_UV, neg(face)),
    K.surface([col(outer, 0), col(inner, 0)], uv, fwd), K.surface([col(outer, n), col(inner, n)], uv, neg(fwd)),
    K.surface([outer[0], inner[0]], uv, neg(span)), K.surface([outer[last], inner[last]], uv, span),
  ]);
  g.translate(-origin.x, -origin.y, -origin.z);
  return g;
}

// ---- panels that lie on the skin
// A panel with thickness over a grid of points on the skin (rows of [x, y, z]): `lift` clear of it, `thick` deep
// along `nrm`, closed all round, dark underneath.
export function plate(rows, nrm, uvFn, { lift = 0.014, thick = 0.03 } = {}) {
  const shift = (p, d) => [p[0] + nrm[0] * d, p[1] + nrm[1] * d, p[2] + nrm[2] * d];
  const out = rows.map(r => r.map(p => shift(p, lift + thick))), inn = rows.map(r => r.map(p => shift(p, lift)));
  const R = rows.length - 1, C = rows[0].length - 1, col = (g, c) => g.map(r => r[c]);
  const across = dir(rows[0][0], rows[0][C]), along = dir(rows[0][0], rows[R][0]);
  return [
    K.surface(out, uvFn, nrm), K.surface(inn, K.DARK_UV, neg(nrm)),
    K.surface([out[0], inn[0]], uvFn, neg(along)), K.surface([out[R], inn[R]], uvFn, along),
    K.surface([col(out, 0), col(inn, 0)], uvFn, neg(across)), K.surface([col(out, C), col(inn, C)], uvFn, across),
  ];
}
// The same panel as a moving piece built round `origin` (a point on its hinge line), and the dark well it leaves.
export function door(rows, nrm, uvFn, origin, opts) {
  const g = K.merge(plate(rows, nrm, uvFn, opts));
  g.translate(-origin[0], -origin[1], -origin[2]);
  const well = K.surface(rows.map(r => r.map(p => [p[0] + nrm[0] * 0.007, p[1] + nrm[1] * 0.007, p[2] + nrm[2] * 0.007])), K.DARK_UV, nrm);
  return { panel: g, well };
}

// ---- the canopy: a bubble `w` wide (half) and `h` high sitting on a body from z0 to z1. `peak` under 1 puts the
// highest point forward of the middle. Gives the two functions K.canopy asks for.
export function bubble({ z0, z1, w, h, topY, peak = 0.62, sill = 0.05 }) {
  const at = z => {
    const t = clamp((z - z0) / (z1 - z0), 0, 1);
    const ww = 0.03 + (w - 0.03) * Math.pow(Math.sin(Math.PI * Math.pow(t, peak)), 0.75);
    const hh = 0.02 + (h - 0.02) * Math.pow(Math.sin(Math.PI * Math.pow(t, peak - 0.07)), 0.9);
    return { w: ww, h: hh, base: topY(z, ww) - sill, mid: topY(z, 0) };
  };
  const point = (z, a) => { const c = at(z), s = Math.sin(a); return [-c.w * Math.cos(a), lerp(c.base, c.mid, s) + c.h * Math.pow(s, 0.85), z]; };
  return { at, point, z0, z1 };
}
// The cockpit opening under the glass, as the painter wants it: [x, z] points round the outline.
// (`sill` is how much skin is left between the opening and the edge of the glass)
export function wellOf(bub, z0, z1, n = 8, sill = 0.055) {
  const right = [], left = [];
  for (let i = 0; i <= n; i++) { const z = lerp(z0, z1, i / n), w = Math.max(0.06, bub.at(z).w - sill); right.push([w, z]); left.unshift([-w, z]); }
  return [...right, ...left];
}

// One more frame hoop over the glass at z (the kit's canopy gives a bow, a rear hoop and the sill rails).
export function hoop(bub, z, wide = 0.035, n = 18) {
  const LIFT = 0.012;
  const out = (zz, a) => { const p = bub.point(zz, a), dx = p[0], dy = p[1] - (bub.at(zz).base - 0.15), l = Math.hypot(dx, dy) || 1; return [p[0] + dx / l * LIFT, p[1] + dy / l * LIFT, zz]; };
  return K.surface([z - wide, z, z + wide].map(zz => { const row = []; for (let c = 0; c <= n; c++) row.push(out(zz, Math.PI * c / n)); return row; }), K.DARK_UV, [0, 1, 0]);
}

// ---- small hard parts
export const painted = (geo, fn) => { const p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) { const t = fn(p.getX(i), p.getY(i), p.getZ(i)); uv.setXY(i, t[0], t[1]); } return geo; };
// A box by its size and its middle: dark, or painted when `fn` (up or down) is given.
export function box(w, h, l, x, y, z, fn = null) { const g = new THREE.BoxGeometry(w, h, l); g.translate(x, y, z); return fn ? painted(g, fn) : K.flat(g); }
// A dark tube along Z (a gun barrel, a blast tube).
export function barrel(x, y, z0, z1, r, n = 10) { const g = new THREE.CylinderGeometry(r, r, z1 - z0, n); g.rotateX(Math.PI / 2); g.translate(x, y, (z0 + z1) / 2); return K.flat(g); }
// A pylon under a wing with a slim missile rail on it: (x, y) is the wing's underside, the rail runs z0 to z1.
export function rail(x, y, z0, z1, drop = 0.24) {
  const L = z1 - z0;
  return [
    box(0.055, drop + 0.08, L * 0.62, x, y - drop / 2 + 0.04, z0 + L * 0.56, down),
    K.pod({ x, y: y - drop, rx: 0.06, ry: 0.07, n: 8, phase: Math.PI / 8, uvTop: uvBottom, uvBottom, stations: [[z0, 0.05], [z0 + 0.14, 1], [z1 - 0.22, 1], [z1 - 0.05, 0.6], [z1, 0.05]] }),
  ];
}
// A fence: a thin plate standing on a wing's upper face and wrapped a little round its leading edge.
export function fence(st, height = 0.17, share = 0.62) {
  const c = st.te[2] - st.le[2], l = c * share + 0.07;
  return box(0.022, height + 0.1, l, st.le[0], st.le[1] + st.t * 0.5 + height / 2 - 0.05, st.le[2] - 0.07 + l / 2, up);
}
// A light strip lying on a body's upper skin: between z0 and z1, between the shares k0 and k1 of the half-width.
export function bodyStrip(body, sign, z0, z1, k0, k1, lift = 0.008) {
  const rows = [];
  for (let i = 0; i <= 6; i++) { const z = lerp(z0, z1, i / 6), w = body.fus(z).w; rows.push([k0, k1].map(k => [sign * w * k, body.topY(z, sign * w * k) + lift, z])); }
  return K.surface(rows, () => [0.5, 0.5], [0, 1, 0]);
}
// A formation-light strip on a fin's face (side 1 is the face `at.normal` looks out of), between s0 and s1 up the fin.
export function finStrip(at, s0, s1, side = 1, lift = 0.008) {
  const n = at.normal.map(v => v * side);
  const row = st => [0.3, 0.42, 0.54].map(c => { const p = mix3(st.le, st.te, c), h = K.halfThick(st, c) + lift; return [p[0] + n[0] * h, p[1] + n[1] * h, p[2] + n[2] * h]; });
  return K.surface([row(at(s0)), row(at(s1))], () => [0.5, 0.5], n);
}
// Register a moving piece: its geometry (built round the hinge), where the hinge is, and what turns it.
export function mover(out, name, geo, origin, axis, drive) {
  if (!geo) return;
  out[name] = geo;
  out.hinges[name] = { origin: vec(origin), axis: vec(axis).normalize() };
  out.drives[name] = drive;
}
