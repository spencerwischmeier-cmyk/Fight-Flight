// The body between two jet pipes (src/aircraft/boattail.js), in plain Node: on every aircraft with a pair of pipes it goes on
// behind the end of the body, gets thinner all the way to its edge, and never touches a pipe.   node tools/boattailtest.node.mjs
import * as THREE from 'three';
import * as K from '../src/airframe-kit.js';
import { AIRFRAMES } from '../src/airframes.js';
import { buildAircraft } from '../src/aircraft/index.js';
import { boatTail } from '../src/aircraft/boattail.js';

let bad = 0, good = 0;
const check = (what, ok, more = '') => { ok ? good++ : bad++; if (!ok) console.log(`FAIL ${what} ${more}`); };

// ---- the piece alone, on a plain body: round pipes, flat pipes, nearly square pipes
const BODY = K.makeBody([[-2, 1.4, 0.7, -0.7, 0, 2.6, 1], [0, 1.5, 0.6, -0.7, 0, 2.6, 1], [2, 1.4, 0.5, -0.6, 0, 2.6, 1]]);
for (const [name, o] of Object.entries({ round: {}, flat: { flat: 0.42 }, square: { flat: 0.56, p: 4 } })) {
  const r0 = 0.6, r1 = 0.46, x = 0.76, y = 0, F = { flat: 1, p: 2, ...o };
  const g = K.merge(boatTail({ body: BODY, x, y, r0, r1, start: 1.7, exit: 3.2, z0: 2, z1: 3.3, uvTop: K.uvTop, uvBottom: K.uvBottom, ...o })), P = g.attributes.position, N = g.attributes.normal;
  let into = 0, step = 0, odd = 0;
  for (let i = 0; i < P.count; i++) {
    const px = Math.abs(P.getX(i)), py = P.getY(i), pz = P.getZ(i), r = pz < 2.4 ? r0 : r1;          // (r0 to where the petals begin, then narrower)
    if ((Math.abs(px - x) / r) ** F.p + (Math.abs(py - y) / (r * F.flat)) ** F.p < 1 && px > 0.007) into++;
    if (pz < 1.99) step = Math.max(step, Math.min(Math.abs(py - BODY.topY(1.98, px)), Math.abs(py - BODY.bottomY(1.98, px)), Math.abs(N.getX(i)) > 0.3 ? 0 : 9));
    if (!(Math.abs(Math.hypot(N.getX(i), N.getY(i), N.getZ(i)) - 1) < 0.05)) odd++;
  }
  check(`${name} pipes: no corner of it lies inside one`, into === 0, `${into} of ${P.count}`);
  check(`${name} pipes: it starts on the body's own skin`, step < 0.01, `${step.toFixed(3)} m`);
  check(`${name} pipes: whole, and cheap`, odd === 0 && g.index.count / 3 < 320, `${odd} ${g.index.count / 3}`);
}

// ---- on the aircraft: seen from above and below on the middle line, behind the body's end
const ray = new THREE.Raycaster(), hit = (mesh, z, up) => { ray.set(new THREE.Vector3(0.01, up * 9, z), new THREE.Vector3(0, -up, 0)); return ray.intersectObject(mesh)[0]?.point.y ?? null; };
for (const { id } of AIRFRAMES) {
  const M = buildAircraft(id); if (M.anchors.flames.length < 2 || id === 'sf26') continue;          // (the first jet's own is still to be put in: docs/AIRCRAFT.md)
  const mesh = new THREE.Mesh(M.parts.skin, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), end = M.paint.TAIL_Z, thick = [0.05, 0.4, 0.75].map(d => { const a = hit(mesh, end + d, 1), b = hit(mesh, end + d, -1); return a === null || b === null ? 0 : a - b; });
  check(`${id}: skin between the pipes behind the body's end, thinner toward the back`, thick[0] > 0.3 && thick[0] > thick[1] && thick[1] > thick[2] && thick[2] > 0.04, thick.map(t => t.toFixed(2)).join(' '));
}
console.log(`boat tails: ${good} passed, ${bad} failed`);
process.exit(bad ? 1 : 0);
