// The body between two jet pipes (src/aircraft/boattail.js), in plain Node: on every aircraft with a pair of pipes it goes on
// behind the end of the body, gets thinner all the way to its edge, and never touches a pipe.   node tools/boattailtest.node.mjs
import * as THREE from 'three';
import * as K from '../src/airframe-kit.js';
import { IDS } from './ids.mjs';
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
  check(`${name} pipes: whole, and cheap`, odd === 0 && g.index.count / 3 < 360, `${odd} ${g.index.count / 3}`);
}

// ---- on the aircraft: seen from above and below on the middle line, behind the body's end
const ray = new THREE.Raycaster(), hit = (mesh, z, up) => { ray.set(new THREE.Vector3(0.01, up * 9, z), new THREE.Vector3(0, -up, 0)); return ray.intersectObject(mesh)[0]?.point.y ?? null; };
// (a pair one beside the other and close together, not in pods of their own on a wing, `anchors.podded`: four in two stacks with a tunnel between them have no body there)
for (const id of IDS) {
  const M = buildAircraft(id), F = M.anchors.flames; if (F.length < 2 || Math.abs(F[0].x - F[1].x) > 2.6 || Math.abs(F[0].y - F[1].y) > 0.3 || M.anchors.podded) continue;
  const mesh = new THREE.Mesh(M.parts.skin, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), end = M.paint.TAIL_Z, thick = [0.05, 0.4, 0.75].map(d => { const a = hit(mesh, end + d, 1), b = hit(mesh, end + d, -1); return a === null || b === null ? 0 : a - b; });
  check(`${id}: skin between the pipes behind the body's end, thinner toward the back`, thick[0] > 0.3 && thick[0] > thick[1] && thick[1] > thick[2] && thick[2] > 0.04, thick.map(t => t.toFixed(2)).join(' '));
}
// ---- inside and round the pipes (round 13): nothing of the skin stands in a pipe (the roots of fins did, white against the dark), and just
// ahead of the body's end the skin covers the pipe's head all round (it stood out through it in a ragged line)
for (const id of IDS) {
  const M = buildAircraft(id), b = new THREE.Box3().setFromBufferAttribute(M.discs[0].attributes.position), flat = (b.max.y - b.min.y) / (b.max.x - b.min.x);
  if (id === 'bw52' || id === 'vt70' || flat < 0.75 || M.anchors.flameless) continue;                    // (flat pipes, with tests of their own; and a pusher, that has none)
  const { skin, nozzles } = M.parts, P = skin.attributes.position, ix = skin.index, end = M.anchors.podded ?? M.paint.TAIL_Z, v = [0, 1, 2].map(() => new THREE.Vector3()), q = new THREE.Vector3(); let into = 0;
  for (let t = 0; t < ix.count; t += 3) {
    v.forEach((w, k) => w.fromBufferAttribute(P, ix.getX(t + k)));
    for (const f of M.anchors.flames) for (let a = 0; a <= 6; a++) for (let b = 0; b <= 6 - a; b++) { q.set(0, 0, 0).addScaledVector(v[0], a / 6).addScaledVector(v[1], b / 6).addScaledVector(v[2], (6 - a - b) / 6); if (q.z > f.z - 1.9 && q.z < f.z && Math.hypot(q.x - f.x, q.y - f.y) < Math.min(0.36, 0.53 * (typeof M.anchors.flameWide === 'number' ? M.anchors.flameWide : 1))) into++; }
  }
  check(`${id}: no skin inside a jet pipe`, into === 0, `${into} places`);
  const f = M.anchors.flames[0], z = end - 0.05, N = nozzles.attributes.position, mesh = new THREE.Mesh(skin, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); let r = 0, out = 0;
  for (let i = 0; i < N.count; i++) if (N.getZ(i) < end && Math.sign(N.getX(i) || 1) === Math.sign(f.x || 1) && !(M.anchors.flames.length === 3 && Math.hypot(N.getX(i) - f.x, N.getY(i) - f.y) > 0.9))      // (three abreast: only its own)
    r = Math.max(r, Math.hypot(N.getX(i) - f.x, N.getY(i) - f.y));
  for (let a = 0; a < 360; a += 10) { ray.set(new THREE.Vector3(f.x, f.y, z), new THREE.Vector3(Math.cos(a * K.DEG), Math.sin(a * K.DEG), 0)); const h = ray.intersectObject(mesh).at(-1); if (h && h.distance < r - 0.04) out++; }
  check(`${id}: the skin covers the head of its pipe`, out === 0, `${out} of 36 directions, head ${r.toFixed(2)}`);
}
// (round 20: at cruise the pipes are drawn in toward their middle, by the shader, a fifth at the end. Where that reached the collar the body's black end wall stood open round it)
globalThis.document ??= { createElement: () => ({ getContext: () => null }) }; const { pinchFrom } = await import('../src/jet.js');
for (const id of IDS) {
  const M = buildAircraft(id), f = M.anchors.flames?.[0], P = M.parts.skin.attributes.position, U = M.parts.skin.attributes.uv; if (!f || M.anchors.flameless || M.movers.some(m => m.by?.thrust)) continue;
  const from = pinchFrom(M), rows = {}; for (let i = 0; i < P.count; i++) if (Math.abs(U.getX(i) - 0.665) < 0.002 && Math.abs(U.getY(i) - 0.975) < 0.002 && P.getZ(i) < f.z - 0.3 && Math.hypot(P.getX(i) - f.x, P.getY(i) - f.y) < 1.1) { const z = P.getZ(i).toFixed(2); rows[z] = (rows[z] ?? 0) + 1; }
  const wall = Object.entries(rows).sort((a, b) => b[1] - a[1])[0], t = wall ? THREE.MathUtils.smoothstep(+wall[0] + 0.005, f.z - from, f.z + 0.15) * 0.2 * 0.7 : 0;
  check(`${id}: drawn in, the pipe's collar stays where the skin ends`, t < 0.004, `${(t * 100).toFixed(1)} cm of the end wall open at ${wall?.[0]}, the pipe begins to close ${from.toFixed(2)} m ahead of its end`);
}
console.log(`boat tails: ${good} passed, ${bad} failed`);
process.exit(bad ? 1 : 0);
