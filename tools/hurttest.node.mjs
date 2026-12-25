// The player's aircraft when it is hurt (src/aircraft/hurt.js), in plain Node: three stages that add holes and nothing to
// draw calls, the wheel wells untouched, whole again to the last corner, and no long step.   node tools/hurttest.node.mjs
import * as THREE from 'three';
import { AIRFRAMES } from '../src/airframes.js';
import { buildAircraft } from '../src/aircraft/index.js';
import { mountAircraft, poseMovers } from '../src/jet-mount.js';
import { HURT_SPOTS, hurtStage, prepareHurt, wearHurt, showHurt } from '../src/aircraft/hurt.js';

let bad = 0, good = 0;
const check = (what, ok, more = '') => { ok ? good++ : bad++; if (!ok) console.log(`FAIL ${what} ${more}`); };
const mat = () => new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
check('the stages by damage', [0, 19, 20, 47, 48, 73, 74, 100].map(hurtStage).join() === '0,0,1,1,2,2,3,3');
for (const { id } of AIRFRAMES) {
  const spots = HURT_SPOTS[id];
  if (!spots) { console.log(`(${id} has no places yet: it stays whole)`); continue; }
  check(`${id}: every stage has places of its own`, [1, 2, 3].every(s => spots.some(p => p.stage === s)) && spots.length <= 8);
  const M = buildAircraft(id), body = mountAircraft(M, { skin: mat(), dark: mat(), nozzles: mat() }, null), jet = { model: M, mesh: body.mesh, movers: body.movers };
  const skin = body.mesh.skin.geometry, was = skin.index.array.slice(), open0 = { ...skin.userData.open }, n0 = skin.attributes.position.count, meshes = []; body.group.traverse(m => m.isMesh && meshes.push(m));
  const well = was.slice(open0.gear);
  let steps = 0; while (!prepareHurt(jet, 0) && steps < 5000) steps++;
  check(`${id}: made in many small steps`, steps > 20 && steps < 5000, String(steps));
  let k = 0; const flying = () => meshes.filter(m => !body.movers.some(v => v.mesh === m && (v.gearOnly || v.bayOnly))).reduce((s, m) => { const I = m.geometry.index; if (!I) return s + m.geometry.attributes.position.count / 3; for (let i = 0; i < I.count; i += 3) if (I.array[i] !== I.array[i + 1]) s++; return s; }, 0);
  const whole = flying(), counts = [whole];
  check(`${id}: whole when it is ready`, was.every((v, i) => skin.index.array[i] === v));
  for (let stage = 1; stage <= 3; stage++) {
    wearHurt(jet, stage); counts.push(flying());
    let odd = 0;
    for (const m of meshes) { const A = m.geometry.attributes, I = m.geometry.index; if (!I) continue; for (let i = 0; i < I.count; i++) { const v = I.array[i]; if (v >= A.position.count || !Number.isFinite(A.position.getX(v) + A.position.getY(v) + A.position.getZ(v) + A.uv.getX(v)) || Math.abs(Math.hypot(A.normal.getX(v), A.normal.getY(v), A.normal.getZ(v)) - 1) > 0.05) odd++; } }
    check(`${id} stage ${stage}: every corner is sound`, odd === 0, String(odd));
    const o = skin.userData.open;
    check(`${id} stage ${stage}: the skin over the wells is as it was`, well.every((v, i) => skin.index.array[o.gear + i] === v) && o.bay - o.gear === open0.bay - open0.gear);
    poseMovers(M, body.movers, { gear: 1 }, {}); const down = skin.drawRange.count; poseMovers(M, body.movers, {}, {});
    check(`${id} stage ${stage}: the wells still open`, down === o.gear && skin.drawRange.count === Infinity);
  }
  // a hole through a wing shows the sky: rays straight through it, some of them past the ribs
  body.group.updateMatrixWorld(true);
  for (const s of spots.filter(p => p.kind === 'through')) {
    const n = new THREE.Vector3(...s.n), u = new THREE.Vector3(0, 0, 1).addScaledVector(n, -n.z).normalize(), v = new THREE.Vector3().crossVectors(n, u), ray = new THREE.Raycaster(); ray.far = 0.8; let sky = 0;
    for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { ray.set(new THREE.Vector3(...s.at).addScaledVector(n, 0.4).addScaledVector(u, a * s.r * 0.13).addScaledVector(v, b * s.r * 0.13), n.clone().negate()); if (!ray.intersectObject(s.on ? body.movers.find(m => m.name === s.on).mesh : body.mesh.skin, false).length) sky++; }
    check(`${id}: one sees through the hole in the wing`, sky >= 10 && sky < 49, `${sky} of 49`);
    check(`${id}: that hole is clear of the missiles`, M.anchors.rails.every(r => r.bay || Math.abs(r.x - s.at[0]) > s.r * 0.95 || Math.abs(r.x) < 1.2), JSON.stringify(s.at));
  }
  check(`${id}: more torn at each stage, and never much heavier`, counts[1] > counts[0] && counts[2] > counts[1] && counts[3] > counts[2] && counts[3] - counts[0] < 3200 && counts[3] < 29000, counts.join());
  const more = skin.attributes.position.count - n0; k += more;
  check(`${id}: under a quarter of a megabyte`, k * 32 < 250000, `${k} corners`);
  wearHurt(jet, 0);
  check(`${id}: whole again to the last corner`, was.every((v, i) => skin.index.array[i] === v) && skin.index.array.subarray(was.length).every(v => v === 0) && skin.userData.open.gear === open0.gear && flying() === whole);
  // as the jet calls it: whole in the showroom whatever the fight says; torn in flight
  showHurt(jet, 90, true, 1 / 60); const a = flying(); showHurt(jet, 90, false, 1 / 60); const b = flying(); showHurt(jet, 0, false, 1 / 60);
  check(`${id}: whole in the showroom, torn in flight, whole for a new one`, a === whole && b === counts[3] && flying() === whole);
}
console.log(`hurt: ${good} passed, ${bad} failed`);
process.exit(bad ? 1 : 0);
