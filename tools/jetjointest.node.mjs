// The player's moving surfaces drawn as one (src/jet-join.js), held against the same aircraft with each piece by itself:
// every corner in the same place and facing the same way whatever the stick does, the same triangles, none of the pieces drawn twice, and a torn
// piece out of the joint while it is torn. Also counts the draws won.   node tools/jetjointest.node.mjs
import * as THREE from 'three';
import { buildAircraft } from '../src/aircraft/index.js';
import { HURT_SPOTS } from '../src/aircraft/hurt-spots.js';
import { wearHurt } from '../src/aircraft/hurt.js';
import { mountAircraft, poseMovers, showWicks, dropShape } from '../src/jet-mount.js';
import { withMoves, MOST } from '../src/jet-join.js';
let bad = 0; const check = (what, ok, more = '') => { if (!ok) bad++; if (!ok) console.log('FAIL', what, more); };
const mat = () => new THREE.MeshBasicMaterial(), shown = m => m.visible && m.layers.mask === 1;
const area = g => { const I = g.index.array, P = g.attributes.position, end = Math.min(I.length, g.drawRange.count); let n = 0; for (let i = 0; i < end; i += 3) if (I[i] !== I[i + 1]) n++; return n; };
const won = [];
for (const id of Object.keys(HURT_SPOTS)) {
  const M = buildAircraft(id), skin = withMoves(mat()), mats = { skin, dark: mat(), nozzles: mat(), gear: mat(), tyre: mat(), lights: mat() }, body = mountAircraft(M, mats, null), j = body.movers.joint;
  check(`${id}: has a joint`, !!j); if (!j) continue;
  const J = j.mesh.geometry, P = J.attributes.position, N = J.attributes.normal, U = J.attributes.uv, A = J.attributes.aMove, H = J.attributes.aHome, v = new THREE.Vector3(), w = new THREE.Vector3(), nm = new THREE.Matrix3();
  body.group.position.set(100, 50, -30); body.group.rotation.set(0.3, 1, -0.4);
  check(`${id}: at most ${MOST} pieces`, j.list.length <= MOST && j.list.length === body.movers.filter(m => m.mesh.material === skin && !m.gearOnly && !m.bayOnly).length, j.list.length);
  for (const input of [{}, { roll: 1, pitch: -1, yaw: 0.6, flap: 1, brake: 1, thrust: 0.5, sweep: 0.7 }, { roll: -0.7, pitch: 1, yaw: -1, sweep: 1, gear: 1, bay: 1 }]) {
    poseMovers(M, body.movers, input, {}); body.group.updateMatrixWorld(true);
    let from = 0, off = 0, turned = 0, home = 0, sheet = 0;
    for (const [i, m] of j.list.entries()) {
      const g = m.mesh.geometry, p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, h = g.attributes.aHome; nm.setFromMatrix4(m.mesh.matrixWorld); const g3 = new THREE.Matrix3().setFromMatrix4(j.places[i]), b3 = new THREE.Matrix3().setFromMatrix4(body.group.matrixWorld);
      for (let k = 0; k < p.count; k++, from++) {
        if (A.getX(from) !== i + 1) off = 1e9;
        v.fromBufferAttribute(P, from).applyMatrix4(j.places[A.getX(from) - 1]).applyMatrix4(body.group.matrixWorld); w.fromBufferAttribute(p, k).applyMatrix4(m.mesh.matrixWorld); off = Math.max(off, v.distanceTo(w));
        v.fromBufferAttribute(N, from).applyMatrix3(g3).applyMatrix3(b3); w.fromBufferAttribute(n, k).applyMatrix3(nm); turned = Math.max(turned, v.distanceTo(w));
        home = Math.max(home, Math.abs(H.getX(from) - h.getX(0)), Math.abs(H.getY(from) - h.getY(0)), Math.abs(H.getZ(from) - h.getZ(0))); sheet = Math.max(sheet, Math.abs(U.getX(from) - u.getX(k)), Math.abs(U.getY(from) - u.getY(k)));
      }
    }
    check(`${id}: every corner where its own piece has it`, from === P.count && off < 2e-5 && turned < 1e-5 && home === 0 && sheet === 0, [off, turned, home, sheet]);
  }
  const all = j.list.reduce((n, m) => n + (m.mesh.geometry.index ?? m.mesh.geometry.attributes.position).count / 3, 0);
  check(`${id}: the same triangles, none twice`, area(J) === all && j.list.every(m => !shown(m.mesh)) && shown(j.mesh), [area(J), all]);
  check(`${id}: in view with the aircraft`, J.boundingSphere?.radius > 5 && j.mesh.castShadow && j.mesh.receiveShadow && j.mesh.customDepthMaterial === skin.moves.depth);
  showWicks(body.wicks, 0.5); const far = area(J); showWicks(body.wicks, 5); check(`${id}: its rods go when far off and come back`, area(J) === all && (J.userData.wicks ? far === J.userData.wicks / 3 : far === all), [far, all]);
  check(`${id}: a second one (the floor's reflection) has the same shape`, mountAircraft(M, mats, null).movers.joint.mesh.geometry === J);
  // torn: the piece by itself, the rest joined, each triangle once; and whole again
  const jet = { model: M, mesh: body.mesh, movers: body.movers }, on = new Set((HURT_SPOTS[id] ?? []).map(s => s.on).filter(k => j.list.some(m => m.name === k)));
  wearHurt(jet, 3); const alone = j.list.filter(m => shown(m.mesh));
  check(`${id}: a torn piece is drawn by itself`, alone.length === on.size && alone.every(m => on.has(m.name)) && area(J) === all - alone.reduce((n, m) => n + J.userData.at[j.list.indexOf(m)][1] / 3 + J.userData.at[j.list.indexOf(m)][3] / 3, 0), [alone.map(m => m.name).join(), [...on].join()]);
  if (on.size) { const again = mountAircraft(M, mats, null).movers.joint; check(`${id}: ...also in one mounted meanwhile`, again.list.filter(m => shown(m.mesh)).length === on.size); }
  wearHurt(jet, 0); check(`${id}: whole again, in the joint again`, j.list.every(m => !shown(m.mesh)) && area(J) === all);
  let gone = 0; J.addEventListener('dispose', () => gone++); dropShape(M.movers.find(m => m.name === j.list[0].name).geo); check(`${id}: given back with the aircraft`, gone === 1, gone);
  won.push(`${id} ${2 * (j.list.length - 1)}`);
}
check('a material that cannot turn corners: nothing joined', !mountAircraft(buildAircraft('sf26'), { skin: mat() }, null).movers.joint);
{ // what it costs a frame
  const M = buildAircraft('st44'), b = mountAircraft(M, { skin: withMoves(mat()) }, null), pose = {}, t = []; for (let k = 0; k < 40; k++) { const a = performance.now(); for (let i = 0; i < 200; i++) poseMovers(M, b.movers, { roll: Math.sin(i), pitch: 0.2 }, pose); t.push((performance.now() - a) / 200 * 1000); }
  t.sort((x, y) => x - y); console.log(`posing eleven pieces: ${t[4].toFixed(1)} us a frame`);
}
console.log('draws a frame fewer (picture and shadow):', won.join(', '));
console.log(bad ? `${bad} checks FAILED` : 'all checks passed'); process.exitCode = bad ? 1 : 0;
