// What hangs on the rails (src/aircraft/stores.js): is each store what the drawing code was promised? Plain Node.
//   three kinds; { geo, length, radius }; true size (the missiles the very size of the ones that fly); nose along
//   -Z; the origin on the top of the shoe with nothing on the middle line above it; 300 triangles at most; closed
//   and facing outward; uv on the paint sheet's dark patch; a colour at every corner (white body, dark, a ring).
import * as THREE from 'three';
import { STORE_KINDS, STORE_LIMIT, STORE_UV, buildStore } from '../src/aircraft/stores.js';
import { buildMissileShape, missileAnchors } from '../src/enemy-shapes.js';

let fails = 0, passes = 0;
const check = (name, ok, extra = '') => { if (ok) passes++; else { fails++; console.log('FAIL', name, extra); } };
const near = (a, b, e = 1e-3) => Math.abs(a - b) <= e;

check('the three kinds, by these names', JSON.stringify(STORE_KINDS) === JSON.stringify(['short', 'long', 'pod']), JSON.stringify(STORE_KINDS));
for (const kind of STORE_KINDS) {
  const s = buildStore(kind), g = s.geo, P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, U = g.attributes.uv, I = g.index;
  const tris = I.count / 3;
  check(`${kind}: geometry, length and radius`, g?.isBufferGeometry && s.length > 0 && s.radius > 0);
  check(`${kind}: ${tris} triangles, at most ${STORE_LIMIT}`, tris > 40 && tris <= STORE_LIMIT, String(tris));
  check(`${kind}: position, normal, colour and uv at every corner`, !!(P && N && C && U) && N.count === P.count && C.count === P.count && U.count === P.count);
  let bad = 0;
  // (a missile's say where on it they lie: src/aircraft/store-look.js; a pod's lie on the dark patch)
  if (kind !== 'pod') { for (let i = 0; i < U.count; i++) { const k = Math.floor(U.getX(i) / 10), z = U.getX(i) - k * 10; if (k ? k !== (kind === 'short' ? 1 : 2) || Math.abs(z - P.getZ(i) - s.length / 2) > 1e-3 || !near(U.getY(i), s.drop, 1e-6) : U.getY(i) !== 0) bad++; } }
  else for (let i = 0; i < U.count; i++) if (!near(U.getX(i), STORE_UV[0], 1e-6) || !near(U.getY(i), STORE_UV[1], 1e-6)) bad++;
  check(`${kind}: every uv where its paint wants it`, bad === 0 && STORE_UV[0] === 0.985 && STORE_UV[1] === 0.985, String(bad));
  for (let i = 0; i < P.array.length; i++) if (!Number.isFinite(P.array[i])) bad++;
  for (let i = 0; i < N.count; i++) if (!near(Math.hypot(N.getX(i), N.getY(i), N.getZ(i)), 1, 0.02)) bad++;
  check(`${kind}: no broken numbers, normals of length one`, bad === 0, String(bad));

  // size and place
  g.computeBoundingBox();
  const b = g.boundingBox, len = b.max.z - b.min.z;
  check(`${kind}: as long as it says (${len.toFixed(2)} m against ${s.length})`, near(len, s.length, 0.03), len.toFixed(3));
  check(`${kind}: its middle straight below the origin`, near((b.max.z + b.min.z) / 2, 0, 0.02) && near((b.max.x + b.min.x) / 2, 0, 0.01));
  check(`${kind}: hangs below the rail (axis ${s.drop.toFixed(3)} m down)`, s.drop > s.radius && s.drop < s.radius + 0.2 && b.min.y < -s.drop - s.radius * 0.9);
  // nothing near the middle line rises above the origin, and the shoe's top is exactly there
  let top = -9, topMid = -9, shoeTop = 0;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i);
    top = Math.max(top, y);
    if (Math.abs(x) < 0.06) topMid = Math.max(topMid, y);
    if (near(y, 0, 1e-6) && Math.abs(x) < 0.06 && Math.abs(P.getZ(i)) < 1) shoeTop++;
  }
  check(`${kind}: the origin is the top of the shoe`, shoeTop >= 4 && near(topMid, 0, 1e-6), `${shoeTop} corners, top ${topMid.toFixed(4)}`);
  check(`${kind}: fin tips stand at most 10 cm above the rail's underside, and only out to the sides`, top <= 0.1, top.toFixed(3));
  // the nose is the -Z end: the front tenth is slimmer than the middle (missiles), or carries the dark tube mouths (the pod)
  let front = 0, mid = 0, dark = 0, pale = 0, ring = 0;
  for (let i = 0; i < P.count; i++) {
    const z = P.getZ(i), rad = Math.hypot(P.getX(i), P.getY(i) + s.drop);
    if (z < b.min.z + len * 0.015) front = Math.max(front, rad);
    if (Math.abs(P.getX(i)) < 0.02 && P.getY(i) < -s.drop) mid = Math.max(mid, rad);            // straight below the axis: the body's underside
    const r = C.getX(i), gg = C.getY(i), bl = C.getZ(i);
    if (r > 0.7 && gg > 0.7 && bl > 0.7) pale++; else if (r < 0.3 && gg < 0.3 && bl < 0.3) dark++; else if (r > gg + 0.1 && gg > bl + 0.1) ring++;
  }
  if (kind === 'pod') {
    let mouths = 0;
    for (let i = 0; i < P.count; i++) if (P.getZ(i) < b.min.z + 0.001 && C.getX(i) < 0.05 && N.getZ(i) < -0.9) mouths++;
    check('pod: dark tube mouths in the front face, looking forward', mouths >= 7 * 7, String(mouths));
  } else check(`${kind}: the nose is the -Z end`, front < mid * 0.75, `${front.toFixed(3)} against ${mid.toFixed(3)}`);
  check(`${kind}: paint of its own: a white body, dark parts, a brown ring`, pale > 20 && dark > 8 && ring >= 8, `${pale} ${dark} ${ring}`);
  check(`${kind}: the body is as thick as it says`, near(mid, s.radius, 0.012), mid.toFixed(3));

  // closed and facing outward: every edge is shared by two triangles going opposite ways (corners matched by place)
  const key = i => `${Math.round(P.getX(i) * 1e4)},${Math.round(P.getY(i) * 1e4)},${Math.round(P.getZ(i) * 1e4)}`;
  const edges = new Map(); let vol = 0;
  const a = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3();
  for (let t = 0; t < I.count; t += 3) {
    const v = [I.getX(t), I.getX(t + 1), I.getX(t + 2)];
    for (let e = 0; e < 3; e++) { const k = key(v[e]) + '>' + key(v[(e + 1) % 3]); edges.set(k, (edges.get(k) ?? 0) + 1); }
    a.fromBufferAttribute(P, v[0]); c.fromBufferAttribute(P, v[1]); d.fromBufferAttribute(P, v[2]);
    vol += a.dot(c.cross(d)) / 6;
  }
  let open = 0;
  for (const [k, n] of edges) { const [p, q] = k.split('>'); if ((edges.get(q + '>' + p) ?? 0) !== n) open++; }
  // (the pod's tube mouths are flat discs lying on its face: their rims are the only open edges allowed)
  check(`${kind}: closed`, open <= (kind === 'pod' ? 7 * 6 : 0), String(open));
  check(`${kind}: faces look outward`, vol > 0, vol.toFixed(4));
  check(`${kind}: built once and kept`, buildStore(kind) === s);
}
// the two missiles are the very shapes that fly
for (const kind of ['short', 'long']) {
  const s = buildStore(kind), m = buildMissileShape(kind); m.computeBoundingBox();
  check(`${kind}: the size of the missile that flies`, near(s.length, missileAnchors(kind).length) && near(s.length, m.boundingBox.max.z - m.boundingBox.min.z, 0.01));
}
check('an unknown kind gives the short missile', buildStore('nonsense') === buildStore('short'));

console.log(`stores: ${passes} passed, ${fails} failed`);
process.exit(fails ? 1 : 0);
