// The player's moving pieces drawn a kind at a time (src/jet-join.js), held against the same aircraft with each piece by itself:
// every corner in the same place and facing the same way whatever the stick does, the same triangles, none of the pieces drawn twice, and a torn
// piece out of the joint while it is torn. Also counts the draws won.   node tools/jetjointest.node.mjs
import * as THREE from 'three';
import { buildAircraft } from '../src/aircraft/index.js';
import { HURT_SPOTS } from '../src/aircraft/hurt-spots.js';
import { wearHurt } from '../src/aircraft/hurt.js';
import { mountAircraft, poseMovers, showWicks, dropShape } from '../src/jet-mount.js';
import { withMoves, places, MOST } from '../src/jet-join.js';
let bad = 0; const check = (what, ok, more = '') => { if (!ok) bad++; if (!ok) console.log('FAIL', what, more); };
const mat = () => new THREE.MeshBasicMaterial(), shown = m => m.visible && m.layers.mask === 1;
const area = g => { const I = g.index.array, P = g.attributes.position, end = Math.min(I.length, g.drawRange.count); let n = 0; for (let i = 0; i < end; i += 3) if (I[i] !== I[i + 1]) n++; return n; };
const won = [], kinds = () => { const legs = places(), M = { skin: withMoves(mat()), gear: withMoves(mat(), legs), tyre: withMoves(mat(), legs), dark: mat(), blade: withMoves(mat()), blur: mat(), nozzles: mat(), lights: mat(), frame: withMoves(mat(), legs) }; return M; };
const ALL = { gear: 1, bay: 1 }, POSES = [ALL, { roll: 1, pitch: -1, yaw: 0.6, flap: 1, brake: 1, thrust: 0.5, sweep: 0.7, gear: 0.4, bay: 0.4 }, { roll: -0.7, pitch: 1, yaw: -1, sweep: 1, gear: 1, bay: 1 }];
for (const id of Object.keys(HURT_SPOTS)) {
  const M = buildAircraft(id), mats = kinds(), skin = mats.skin, body = mountAircraft(M, mats, null), joints = body.movers.joints ?? [], v = new THREE.Vector3(), w = new THREE.Vector3(), nm = new THREE.Matrix3();
  check(`${id}: flaps, doors, legs and tyres each have a joint`, joints.length >= 4 && joints.some(j => j.mesh.name === 'surfaces' && j.mesh.material === skin), joints.map(j => j.mesh.name).join());
  body.group.position.set(100, 50, -30); body.group.rotation.set(0.3, 1, -0.4);
  const lone = body.movers.filter(m => m.mesh.material.moves && !joints.some(j => j.list.includes(m)));
  check(`${id}: every piece in one joint, none in two, no place used twice`, lone.length <= 2 && new Set(joints.flatMap(j => j.list)).size === joints.reduce((n, j) => n + j.list.length, 0) && new Set(joints.flatMap(j => j.list.map((m, i) => (j.places === skin.moves.value ? 100 : j.places === mats.blade.moves.value ? 200 : 0) + j.first + i))).size === joints.reduce((n, j) => n + j.list.length, 0) && joints.every(j => j.first + j.list.length <= MOST), lone.map(m => m.name).join());
  let far0 = 0; body.group.traverse(m => { if (m.isMesh && m.material.moves && !joints.some(j => j.mesh === m) && (m.geometry.attributes.aMove?.count !== 1 || m.geometry.attributes.aMove.getX(0) !== 0)) far0++; }); check(`${id}: what is fixed says so`, far0 === 0, far0);
  for (const input of POSES) {
    poseMovers(M, body.movers, input, {}); body.group.updateMatrixWorld(true);
    for (const j of joints) {
      const J = j.mesh.geometry, P = J.attributes.position, N = J.attributes.normal, U = J.attributes.uv, A = J.attributes.aMove, H = J.attributes.aHome;
      let from = 0, off = 0, turned = 0, home = 0, sheet = 0;
      for (const [i, m] of j.list.entries()) {
        const g = m.mesh.geometry, p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, h = g.attributes.aHome; nm.setFromMatrix4(m.mesh.matrixWorld);
        const g3 = new THREE.Matrix3().setFromMatrix4(j.places[j.first + i]), b3 = new THREE.Matrix3().setFromMatrix4(body.group.matrixWorld);
        for (let k = 0; k < p.count; k++, from++) {
          if (A.getX(from) !== j.first + i + 1) off = 1e9;
          v.fromBufferAttribute(P, from).applyMatrix4(j.places[A.getX(from) - 1]).applyMatrix4(body.group.matrixWorld); w.fromBufferAttribute(p, k).applyMatrix4(m.mesh.matrixWorld); off = Math.max(off, v.distanceTo(w));
          v.fromBufferAttribute(N, from).applyMatrix3(g3).applyMatrix3(b3); w.fromBufferAttribute(n, k).applyMatrix3(nm); turned = Math.max(turned, v.distanceTo(w));
          if (h) home = Math.max(home, Math.abs(H.getX(from) - h.getX(0)), Math.abs(H.getY(from) - h.getY(0)), Math.abs(H.getZ(from) - h.getZ(0)));
          sheet = Math.max(sheet, Math.abs(U.getX(from) - u.getX(k)), Math.abs(U.getY(from) - u.getY(k)));
        }
      }
      check(`${id} ${j.mesh.name}: every corner where its own piece has it`, from === P.count && off < 3e-5 && turned < 1e-5 && home === 0 && sheet === 0, [off, turned, home, sheet]);
    }
  }
  const j = joints.find(x => x.mesh.name === 'surfaces' && x.mesh.material === skin), J = j.mesh.geometry, count = l => l.reduce((n, m) => n + (m.mesh.geometry.index ?? m.mesh.geometry.attributes.position).count / 3, 0), all = count(j.list);
  for (const x of joints) check(`${id} ${x.mesh.name}: the same triangles, none twice`, area(x.mesh.geometry) === count(x.list) && x.list.every(m => !shown(m.mesh)) && shown(x.mesh), [area(x.mesh.geometry), count(x.list)]);
  check(`${id}: in view with the aircraft`, joints.every(({ mesh: m }) => m.geometry.boundingSphere?.radius > 5 && m.castShadow && m.receiveShadow && m.customDepthMaterial === m.material.moves.depth));
  const seen = () => joints.filter(x => shown(x.mesh) && x.mesh.material !== mats.blade).map(x => x.mesh.name + (x.mesh.material === skin ? '' : '*')).join();
  poseMovers(M, body.movers, {}, {}); const up = seen(), flying = joints.filter(x => shown(x.mesh)).length; poseMovers(M, body.movers, { bay: 1 }, {}); const bay = seen(); poseMovers(M, body.movers, { gear: 1 }, {}); const down = joints.filter(x => shown(x.mesh)).length;
  check(`${id}: legs and doors are drawn only when out`, up === 'surfaces' && bay === (joints.some(x => x.mesh.name === 'bay') ? 'surfaces,bay,bay*' : 'surfaces') && down === joints.length, [up, bay, down]);
  const lines = 2 * (joints.reduce((n, x) => n + x.list.length, 0) - joints.length); poseMovers(M, body.movers, {}, {});
  showWicks(body.wicks, 0.5); const far = area(J); showWicks(body.wicks, 5); check(`${id}: its rods go when far off and come back`, area(J) === all && (J.userData.wicks ? far === J.userData.wicks / 3 : far === all), [far, all]);
  check(`${id}: a second one (the floor's reflection) has the same shapes`, mountAircraft(M, mats, null).movers.joints.every((x, i) => x.mesh.geometry === joints[i].mesh.geometry));
  // torn: the piece by itself, the rest joined, each triangle once; and whole again
  const jet = { model: M, mesh: body.mesh, movers: body.movers }, on = new Set((HURT_SPOTS[id] ?? []).map(s => s.on).filter(k => j.list.some(m => m.name === k)));
  wearHurt(jet, 3); const alone = j.list.filter(m => shown(m.mesh)), D = J.userData;
  check(`${id}: a torn piece is drawn by itself`, alone.length === on.size && alone.every(m => on.has(m.name)) && area(J) === all - alone.reduce((n, m) => n + D.at[j.list.indexOf(m)][1] / 3 + D.at[j.list.indexOf(m)][3] / 3, 0), [alone.map(m => m.name).join(), [...on].join()]);
  if (on.size) { const again = mountAircraft(M, mats, null).movers.joints[joints.indexOf(j)]; check(`${id}: ...also in one mounted meanwhile`, again.list.filter(m => shown(m.mesh)).length === on.size); }
  wearHurt(jet, 0); check(`${id}: whole again, in the joint again`, j.list.every(m => !shown(m.mesh)) && area(J) === all);
  let gone = 0; for (const x of joints) x.mesh.geometry.addEventListener('dispose', () => gone++); for (const m of M.movers) dropShape(m.geo); check(`${id}: given back with the aircraft`, gone === joints.length, gone);
  won.push(`${id} ${2 * (j.list.length - 1)} (${lines})`);
}
check('a material that cannot turn corners: nothing joined', !mountAircraft(buildAircraft('sf26'), { skin: mat() }, null).movers.joints);
{ // what it costs a frame
  const M = buildAircraft('st44'), b = mountAircraft(M, kinds(), null), pose = {}; let t = [];
  for (const gear of [0, 1]) { t = []; for (let k = 0; k < 40; k++) { const a = performance.now(); for (let i = 0; i < 200; i++) poseMovers(M, b.movers, { roll: Math.sin(i), pitch: 0.2, gear }, pose); t.push((performance.now() - a) / 200 * 1000); } t.sort((x, y) => x - y); console.log(`posing it, wheels ${gear ? 'down' : 'up'}: ${t[4].toFixed(1)} us a frame`); }
}
console.log('draws a frame fewer (picture and shadow), in flight (and with everything down):', won.join(', '));
console.log(bad ? `${bad} checks FAILED` : 'all checks passed'); process.exitCode = bad ? 1 : 0;
