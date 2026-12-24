// What hangs on the rails: a short-range missile, a long-range missile and a rocket pod, each with the small shoe
// that joins it to the rail. The drawing code (src/jet-mount.js) hangs one at each of an aircraft's `anchors.rails`.
//   buildStore(kind) -> { geo, length, radius, drop, triangles }
// TRUE SIZE, metres, nose along -Z, and the ORIGIN IS THE POINT THAT SITS ON THE RAIL: the middle of the top of the
// shoe. The store hangs below it (its long axis is `drop` under the origin, its middle straight below the origin).
// The two missiles are the very shapes that fly (buildMissileShape in src/enemy-shapes.js), so what leaves the
// rail is what hung there; only the short one's steering fins are turned 45 degrees, so that every fin passes
// either side of the rail. Nothing within 6 cm of the middle line rises above the origin; fin tips stand up to
// 10 cm above it, 15 to 30 cm out to each side (a rail must be slimmer than that, and the wing higher).
// Every corner has `uv` on the paint sheet's dark patch and a colour of its own (`color`: white body, dark nose,
// a brown ring, grey fins), and no store is more than 300 triangles.
// Invented stores: no real weapon is copied.
import * as THREE from 'three';
import { buildRailMissileShape, missileAnchors, Part, hull, finish } from '../enemy-shapes.js';

export const STORE_KINDS = ['short', 'long', 'pod'];
export const STORE_LIMIT = 300;                    // triangles a store
export const STORE_UV = [0.985, 0.985];            // the paint sheet's dark patch

const WHITE = [0.80, 0.81, 0.82], NOSE = [0.10, 0.10, 0.11], RING = [0.52, 0.34, 0.10], GREY = [0.34, 0.35, 0.37], SHOE = [0.22, 0.23, 0.25], BORE = [0.015, 0.015, 0.018];
// how tall each shoe is, how wide (half), and where it sits along the store: [front, back] from the store's middle
const SHOES = { short: { h: 0.075, z: [-0.42, 0.62], w: 0.028 }, long: { h: 0.1, z: [-0.75, 0.6], w: 0.034 }, pod: { h: 0.085, z: [-0.42, 0.42], w: 0.04 } };
const POD = { len: 1.9, r: 0.19, tubes: 7, tube: 0.045 };

// one flat face with corners of its own, so its edges stay crisp: a, b, c, d go round anticlockwise seen from outside
function face(P, a, b, c, d, col) { const i = P.v(a, col); P.v(b, col); P.v(c, col); P.v(d, col); P.quad(i, i + 1, i + 2, i + 3); }

// The shoe: a slim block, longer along the rail than where it grips the store, its top face on y = 0.
function shoe({ h, z, w }, sink) {
  const P = new Part(), y1 = -h - sink, cut = Math.min(0.09, (z[1] - z[0]) * 0.18);
  const T = [[-w, 0, z[0]], [w, 0, z[0]], [w, 0, z[1]], [-w, 0, z[1]]];                                // the top, on the rail
  const B = [[-w, y1, z[0] + cut], [w, y1, z[0] + cut], [w, y1, z[1] - cut * 0.6], [-w, y1, z[1] - cut * 0.6]];
  face(P, T[0], T[3], T[2], T[1], SHOE);                 // up
  face(P, B[0], B[1], B[2], B[3], SHOE);                 // down (inside the store)
  face(P, T[0], T[1], B[1], B[0], SHOE);                 // the raked front
  face(P, T[2], T[3], B[3], B[2], SHOE);                 // the back
  face(P, T[1], T[2], B[2], B[1], SHOE);                 // right
  face(P, T[3], T[0], B[0], B[3], SHOE);                 // left
  return P;
}

// The rocket pod: a drum with a ring of launch tubes showing in its flat face and a cone at the back.
function pod(y) {
  const { len, r, tubes, tube } = POD, h = len / 2, parts = [];
  const at = (z, f) => [z, r * f, r * f, r * f, y, 2];
  const rows = [at(-h, 0.9), at(-h + 0.07, 1), at(-h + 0.4, 1), at(-h + 0.49, 1), at(h - 0.62, 1), at(h - 0.2, 0.62), at(h, 0.34)];
  parts.push(hull(rows, 12, WHITE, true, { bands: [[-99, NOSE], [-h + 0.07, WHITE], [-h + 0.4, RING], [-h + 0.49, WHITE], [h - 0.62, GREY]] }));
  // the mouths of the tubes: one in the middle and the rest round it, dark, a hair proud of the face
  const P = new Part(), zf = -h - 0.004, ringR = r * 0.56;
  for (let t = 0; t < tubes; t++) {
    const a = (t - 1) / (tubes - 1) * Math.PI * 2, cx = t ? Math.cos(a) * ringR : 0, cy = y + (t ? Math.sin(a) * ringR : 0);
    const mid = P.v([cx, cy, zf], BORE), rim = [];
    for (let k = 0; k < 6; k++) { const b = k / 6 * Math.PI * 2; rim.push(P.v([cx + Math.cos(b) * tube, cy + Math.sin(b) * tube, zf], BORE)); }
    for (let k = 0; k < 6; k++) P.tri(mid, rim[(k + 1) % 6], rim[k]);          // (this way round they look forward)
  }
  parts.push(P);
  return parts;
}

// several finished geometries into one (position, normal, colour, uv on the dark patch)
function join(list) {
  let nv = 0, ni = 0;
  for (const g of list) { nv += g.attributes.position.count; ni += g.index.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = new Uint16Array(ni);
  let ov = 0, oi = 0;
  for (const g of list) {
    pos.set(g.attributes.position.array, ov * 3); nor.set(g.attributes.normal.array, ov * 3); col.set(g.attributes.color.array, ov * 3);
    for (let k = 0; k < g.index.count; k++) idx[oi + k] = g.index.array[k] + ov;
    ov += g.attributes.position.count; oi += g.index.count;
  }
  for (let k = 0; k < nv; k++) { uv[k * 2] = STORE_UV[0]; uv[k * 2 + 1] = STORE_UV[1]; }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  out.computeBoundingBox(); out.computeBoundingSphere();
  return out;
}

const _made = {};
// One store, built once and kept: the same object comes back each time (do not change it: clone it).
export function buildStore(kind = 'short') {
  const k = STORE_KINDS.includes(kind) ? kind : 'short', S = SHOES[k];          // (anything unknown is the short missile)
  if (_made[k]) return _made[k];
  let body, length, radius;
  if (k === 'pod') { length = POD.len; radius = POD.r; body = finish(pod(-(S.h + POD.r))); }
  else {
    length = missileAnchors(k).length; radius = missileAnchors(k).nozzleRadius / 0.8;
    body = buildRailMissileShape(k); body.translate(0, -(S.h + radius), 0);
  }
  const geo = join([body, finish([shoe(S, radius * 0.3)])]);
  return (_made[k] = { kind: k, geo, length, radius, drop: S.h + radius, triangles: geo.index.count / 3 });
}
