// A great fan let into a wing (round 42, for the Windlass): the skin with a round hole in it, the ring round the hole, the shaft with its walls, the fan and its struts, and the slats that shut over it.
//   pierced([top, bottom], { rows, cols, hole, skin })   takes a box of squares out of two sheets (as K.foil gives them) and lays a round-holed patch in, corner on corner
//   fanShaft({...})   { skin, dark, fan, slats }: the ring above and below, the walls, the struts; the fan (built round its hub) and each slat with the line it turns on
import * as THREE from 'three';
import * as K from '../airframe-kit.js';
import { wallUV } from './duct-look.js';

const { lerp } = K, TAU = Math.PI * 2;

// `skin(x, z, side)`: the height of the wing's skin; `hole`: { x, z, r }
export function pierced(sheets, { stations: R, across: C, box: [r0, r1, c0, c1], hole, skin, uvs, mid = 2 }) {
  return sheets.map((g, i) => {
    const side = i ? -1 : 1, P = g.attributes.position, N = g.attributes.normal, idx = g.index.array, keep = [], inBox = v => { const r = Math.floor(v / C), c = v % C; return r >= r0 && r <= r1 && c >= c0 && c <= c1; };
    for (let t = 0; t < idx.length; t += 3) if (!(inBox(idx[t]) && inBox(idx[t + 1]) && inBox(idx[t + 2]))) keep.push(idx[t], idx[t + 1], idx[t + 2]);
    g.setIndex(keep);
    const loop = []; for (let c = c0; c < c1; c++) loop.push(r0 * C + c); for (let r = r0; r < r1; r++) loop.push(r * C + c1); for (let c = c1; c > c0; c--) loop.push(r1 * C + c); for (let r = r1; r >= r0; r--) loop.push(r * C + c0);
    const e = 0.01, lit = (x, z) => { const a = -(skin(x + e, z, side) - skin(x - e, z, side)) / (2 * e), b = -(skin(x, z + e, side) - skin(x, z - e, side)) / (2 * e), l = Math.hypot(a, 1, b); return [a / l * side, side / l, b / l * side]; };
    const rows = [], light = [];
    for (let k = 0; k <= mid + 1; k++) { const f = k / (mid + 1), row = [], lr = []; for (const v of loop) { const x = P.getX(v), z = P.getZ(v), a = Math.atan2(z - hole.z, x - hole.x), hx = hole.x + Math.cos(a) * hole.r, hz = hole.z + Math.sin(a) * hole.r; if (!k) { row.push([x, P.getY(v), z]); lr.push([N.getX(v), N.getY(v), N.getZ(v)]); } else { const X = lerp(x, hx, f), Z = lerp(z, hz, f); row.push([X, skin(X, Z, side), Z]); lr.push(lit(X, Z)); } } rows.push(row); light.push(lr); }
    const p = K.surface(rows, uvs[i], [0, side, 0]), n = p.attributes.normal; let q = 0; for (const r of light) for (const v of r) n.setXYZ(q++, ...v);
    return K.merge([g, p]);
  });
}

const ring = (h, r, y, n, from = 0, to = TAU) => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(from, to, i / n), x = h.x + Math.cos(a) * r, z = h.z + Math.sin(a) * r; return [x, typeof y === 'function' ? y(x, z) : y, z]; });
// `bright`, `black`: two places on the paint's sheet for the ring's stripes; `inside`: one for the slats' backs, seen only when they stand; `slats`: [above, below] how many; `hinge`: where across a slat its axle lies (0 to 1, from the inner edge)
export function fanShaft({ hole: h, sign, skin, uvs, bright, black, inside = bright, metal = () => [0.855, 0.975], slats: [above, below] = [5, 4], blades = 14, fanY = 0, plain = false, stripes = 20, skirt = 0 }) {
  const out = { skin: [], dark: [], fan: null, slats: [] }, n = plain ? 24 : 40, R = h.r, mid = [h.x, 0, h.z];
  for (const side of [1, -1]) {
    const y = d => (x, z) => skin(x, z, side) + side * d;
    // the ring: it stands two fingers proud, rolls over into the shaft; painted in stripes, bright and black, for whoever walks near
    const prof = skirt ? [[R + 0.115, 0.036], [R + 0.015, 0.04], [R, -0.004]] : [[R + 0.13, -0.012], [R + 0.11, 0.02], [R + 0.015, 0.024], [R, -0.004]];
    // (`skirt`: a broad band of the bright color that slopes up to it, so many metres wide: from behind and a little above, as the player sees it, the two fans are two bright rings)
    if (skirt) out.skin.push(K.surface([[R + skirt, -0.01], [R + skirt * 0.62, 0.02], [R + 0.1, 0.045]].map(([r, d]) => ring(h, r, y(d), plain ? 16 : 24)), () => bright, [0, side, 0]));
    if (plain) out.skin.push(K.surface([prof[0], ...prof.slice(-2)].map(([r, d]) => ring(h, r, y(d), n)), () => bright, [0, side, 0]));
    else for (let s = 0; s < stripes; s++) out.skin.push(K.surface(prof.map(([r, d]) => ring(h, r, y(d), 2, TAU * s / stripes, TAU * (s + 1) / stripes)), () => (s % 2 ? black : bright), [0, side, 0]));
  }
  // the wall of the shaft, white inside as every duct, and the struts that carry the hub
  // (a seat goes round it under the slats' edges, a thumb wide: no light comes past them)
  for (const side of [1, -1]) out.dark.push(K.surface([R, R - 0.045].map(r => ring(h, r, (x, z) => skin(x, z, side) - side * 0.026, plain ? 16 : 32)), K.COAT_UV(0.5), [0, side, 0]));
  const wall = [0, 0.5, 1].map(f => ring(h, R - 0.001, (x, z) => lerp(skin(x, z, 1) - 0.004, skin(x, z, -1) + 0.004, f), n));
  out.dark.push(K.surface(wall, wallUV(0.05, 0.3), null, [h.x, fanY, h.z], true));
  if (!plain) for (let i = 0; i < 4; i++) { const a = TAU * (i / 4 + 0.125), c = Math.cos(a), s = Math.sin(a), at = (r, w, yy) => [h.x + c * r - s * w, yy, h.z + s * r + c * w]; for (const q of [1, -1]) out.dark.push(K.surface([[at(0.1, 0, fanY - 0.07), at(R, 0, fanY - 0.07)], [at(0.1, q * 0.028, fanY - 0.12), at(R, q * 0.028, fanY - 0.12)], [at(0.1, 0, fanY - 0.2), at(R, 0, fanY - 0.2)]], K.COAT_UV(0.35), [-s * q, 0, c * q])); }
  // the fan: a domed hub, broad twisted blades with light tips, a thin band that holds their ends together
  const parts = [], o = { x: 0, z: 0 }, cap = [[0.004, 0.13], [0.07, 0.12], [0.14, 0.085], [0.185, 0.03], [0.19, -0.04], [0.16, -0.075], [0.004, -0.08]];
  parts.push(K.surface(cap.map(([r, y]) => ring(o, r, y, plain ? 8 : 14)), metal, null, [0, 0, 0]));
  for (let i = 0; i < blades; i++) {
    const a = TAU * i / blades, c = Math.cos(a), s = Math.sin(a), rows = (plain ? [0.17, R - 0.03] : [0.17, 0.5, R - 0.03]).map(r => { const f = r / R, w = lerp(0.075, 0.135, f), t = lerp(0.95, 0.42, f), p = u => { const X = u * w * Math.cos(t), Y = -u * w * Math.sin(t) + 0.012 * (1 - u * u); return [c * r - s * X, Y, s * r + c * X]; }; return [-1, -0.2, 1].map(p); });
    for (const q of [1, -1]) parts.push(K.surface(rows, metal, [0, q, 0]));
  }
  parts.push(K.surface([0.035, -0.035].map(y => ring(o, R - 0.028, y, plain ? 16 : 28)), metal, null, [0, 0, 0], true));
  out.fan = { geo: K.merge(parts), at: [h.x, fanY, h.z], axis: [0, sign, 0] };
  // the slats, fore and aft, above and below: shut they are the wing's own skin, open they stand on edge and one sees the sky through the wing
  for (const [side, count] of [[1, above], [-1, below]]) for (let i = 0; i < count; i++) {
    const rr = R - 0.007, x0 = -rr + 2 * rr * i / count + (i ? 0.004 : 0.0), x1 = -rr + 2 * rr * (i + 1) / count - (i < count - 1 ? 0.004 : 0), m = plain ? 2 : i && i < count - 1 ? 1 : 5, k = plain ? 4 : 8, xs = Array.from({ length: m + 1 }, (_, j) => lerp(x0, x1, j / m));
    const end = x => Math.sqrt(Math.max(0, rr * rr - x * x)), pt = (x, f, d) => { const X = h.x + x, Z = h.z + end(x) * -Math.cos(Math.PI * f); return [X, skin(X, Z, side) + side * d, Z]; };
    const face = Array.from({ length: k + 1 }, (_, j) => xs.map(x => pt(x, j / k, 0.002))), back = face.map(r => r.map(([x, y, z]) => [x, y - side * 0.022, z])), ends = r => [r[0], r[r.length - 1]], uv = uvs[side > 0 ? 0 : 1];
    const g = [K.surface(face, uv, [0, side, 0]), K.surface(m > 2 ? back.filter((_, j) => j % 4 === 0) : back.filter((_, j) => j % 4 === 0).map(ends), () => inside, [0, -side, 0])];
    for (const [q, X] of [[0, -1], [m, 1]]) g.push(K.surface([face.map(r => r[q]), back.map(r => r[q])], () => black, [X, 0, 0]));
    for (const [j, Z] of [[0, -1], [k, 1]]) g.push(K.surface([face[j], back[j]], () => black, [0, 0, Z]));
    // (its axle a fifth of the way across from the edge nearest the body: open, it stands well out of the wing and leaves the fan alone)
    const inner = sign > 0 ? lerp(x0, x1, 0.2) : lerp(x1, x0, 0.2), e = end(inner) * 0.8, X = h.x + inner, A = new THREE.Vector3(X, skin(X, h.z - e, side) - side * 0.012, h.z - e), B = new THREE.Vector3(X, skin(X, h.z + e, side) - side * 0.012, h.z + e), geo = K.merge(g);
    geo.translate(-A.x, -A.y, -A.z);
    out.slats.push({ side, i, geo, at: A.toArray(), axis: B.sub(A).normalize().toArray() });
  }
  return out;
}
