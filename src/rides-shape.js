// How the lorries of the third act are drawn (src/rides.js says where they are): one instanced shape a kind, a few hundred triangles, made the first time one is on its way.
// In Node nothing is drawn: there is no scene.
import * as THREE from 'three';
import { SandBuild } from './sand-build.js';

const STEEL = [0.2, 0.2, 0.19], OLIVE = [0.2, 0.2, 0.125], CANVAS = [0.33, 0.29, 0.2], TYRE = [0.03, 0.03, 0.03], GLASS = [0.03, 0.045, 0.055], WHITE = [0.5, 0.48, 0.43], LAMP = [0.9, 0.82, 0.6], RUST = [0.2, 0.11, 0.07], WOOD = [0.24, 0.17, 0.1];
export function buildRide(kind) {
  const B = new SandBuild(); B.dirt = 0.5;
  // what they all have: a frame, six wheels, a bonnet, a cab with its glass, a bumper and lamps
  B.box(0, 0.75, 0.4, 1.5, 0.35, 7.6, STEEL); for (const s of [-1, 1]) for (const z of [-2.7, 1.6, 3.0]) B.tube([s * 0.85, 0.62, z], [s * 1.28, 0.62, z], 0.62, 0.62, TYRE, 9, 1, STEEL);
  B.box(0, 1.1, -3.3, 1.7, 0.95, 1.6, OLIVE, [0.14, 0.12, 0]); B.box(0, 1.05, -4.15, 1.9, 0.3, 0.2, STEEL); for (const s of [-1, 1]) { B.box(s * 0.98, 1.05, -2.8, 0.5, 0.35, 1.7, OLIVE, [0.05, 0.4, 0.4]); B.box(s * 0.62, 1.45, -4.13, 0.3, 0.3, 0.1, LAMP); }
  B.box(0, 1.1, -1.75, 2.2, 1.15, 1.5, OLIVE); B.box(0, 2.25, -1.75, 2.15, 0.65, 1.45, GLASS, [0.16, 0.25, 0.05], OLIVE); B.box(0, 2.9, -1.7, 1.95, 0.08, 1.3, OLIVE);
  if (kind === 'tanker') { B.at(0, 2.05, 1.9); B.body([[-2.7, 0.7, 0.62, 0], [-2.55, 1.08, 0.95, 0], [2.5, 1.08, 0.95, 0], [2.65, 0.7, 0.62, 0]], 12, (k, i) => (i === 1 && k > 0.55 && k < 0.95 ? RUST : WHITE)); B.at(); B.box(0, 2.95, 1.9, 0.6, 0.18, 3.6, STEEL); for (const z of [0.4, 3.2]) B.tube([0, 3, z], [0, 3.3, z], 0.3, 0.3, STEEL, 7, 1); }
  else if (kind === 'guncar') {
    B.box(0, 1.1, 1.8, 2.4, 0.18, 4.6, WOOD); for (const s of [-1, 1]) B.box(s * 1.15, 1.28, 1.8, 0.1, 0.55, 4.6, OLIVE); B.box(0, 1.28, 4.05, 2.3, 0.55, 0.1, OLIVE);
    B.tube([0, 1.28, 2], [0, 1.95, 2], 0.42, 0.3, STEEL, 7, 1); B.box(0, 1.9, 2.05, 0.9, 0.5, 0.9, STEEL, 0.08); for (const s of [-1, 1]) { B.tube([s * 0.28, 2.3, 1.6], [s * 0.28, 3.5, -0.5], 0.075, 0.055, [0.07, 0.07, 0.075], 5, 1); B.box(s * 0.62, 1.95, 1.7, 0.5, 0.9, 0.08, OLIVE, [0.05, 0, 0], null, true); }
  } else {
    B.box(0, 1.1, 1.8, 2.45, 0.18, 4.7, WOOD); for (const s of [-1, 1]) B.box(s * 1.18, 1.28, 1.8, 0.08, 0.7, 4.7, OLIVE);
    // the canvas on its hoops, sagging a little between them
    for (let i = 0; i < 4; i++) { const z0 = -0.5 + i * 1.16, P = (z, d) => [[1.2, 1.95, z], [1.17, 2.9 - d, z], [0.75, 3.35 - d, z], [0, 3.48 - d, z], [-0.75, 3.35 - d, z], [-1.17, 2.9 - d, z], [-1.2, 1.95, z]]; for (const [a, da, b, db] of [[z0, 0, z0 + 0.58, 0.09], [z0 + 0.58, 0.09, z0 + 1.16, 0]]) { const p = P(a, da), q = P(b, db); for (let k = 0; k < 6; k++) B.face([p[k], p[k + 1], q[k + 1], q[k]], CANVAS, i % 2 ? 0.94 : 1.04); } }
    B.face([[-1.2, 1.95, -0.5], [-1.17, 2.9, -0.5], [-0.75, 3.35, -0.5], [0, 3.48, -0.5], [0.75, 3.35, -0.5], [1.17, 2.9, -0.5], [1.2, 1.95, -0.5]].reverse(), CANVAS, 0.7); B.face([[1.2, 1.3, 4.14], [1.17, 2.9, 4.14], [0.75, 3.35, 4.14], [0, 3.48, 4.14], [-0.75, 3.35, 4.14], [-1.17, 2.9, 4.14], [-1.2, 1.3, 4.14]].reverse(), CANVAS, 0.4);
  }
  return B.geometry();
}
const KIND = ['lorry', 'tanker', 'guncar'], BIG = 1.6, MOST = 16;          // (BIG: drawn this much larger than life, as the ground's other targets are, so that a pilot can find them)
const PAINT = [[1, 1, 1], [1.35, 0.98, 0.72], [0.12, 0.11, 0.1]];          // theirs, ours (a red-brown wash), and burnt out
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _r = new THREE.Quaternion(), _s = new THREE.Vector3(BIG, BIG, BIG), _p = new THREE.Vector3(), _n = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const drawn = C => !!C.world?.shared;          // (a real picture to draw in: the stand-ins in Node have none)
export function readyRides(C) { if (C.rideMesh || !drawn(C)) return; C.rideMesh = {}; for (const k of KIND) { const m = C.rideMesh[k] = C._many(buildRide(k), MOST); C.jet.scene.add(m); } }
export function layRides(R) {
  const C = R.C; readyRides(C); const M = C.rideMesh; if (!M) return; for (const k of KIND) M[k].count = 0;
  for (const r of R.list) { const m = M[r.kind] ?? M.lorry, e = r.e, i = m.count; if (i >= MOST) continue; m.count++; const c = PAINT[r.dead ? 2 : r.paint], a = m.instanceColor.array, hit = C.now < e.hitT ? 2 : 1; a[i * 3] = c[0] * hit; a[i * 3 + 1] = c[1] * hit; a[i * 3 + 2] = c[2] * hit;
    _q.setFromAxisAngle(UP, r.h); _n.set(e.tiltX, Math.sqrt(Math.max(0.05, 1 - e.tiltX ** 2 - e.tiltZ ** 2)), e.tiltZ); _q.premultiply(_r.setFromUnitVectors(UP, _n)); m.setMatrixAt(i, _m.compose(_p.set(e.pos.x, e.base - (r.dead ? 0.8 : 0.1), e.pos.z), _q, _s)); }
  for (const k of KIND) { const m = M[k]; m.visible = m.count > 0; if (m.count) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }
}
export function hideRides(R) { const M = R.C.rideMesh; if (M) for (const k of KIND) { M[k].count = 0; M[k].visible = false; } }
