// The player's aircraft when it is hurt (src/aircraft/hurt.js), in plain Node: three stages that add holes and nothing to
// draw calls, the wheel wells untouched, whole again to the last corner, and no long step.   node tools/hurttest.node.mjs
import { IDS as THESE } from './ids.mjs';
import * as THREE from 'three';
import { AIRFRAMES } from '../src/airframes.js';
import { buildAircraft } from '../src/aircraft/index.js';
import { mountAircraft, poseMovers } from '../src/jet-mount.js';
import { HURT_SPOTS, hurtStage, prepareHurt, wearHurt, showHurt, mirrored, sideHit } from '../src/aircraft/hurt.js';

let bad = 0, good = 0;
const check = (what, ok, more = '') => { ok ? good++ : bad++; if (!ok) console.log(`FAIL ${what} ${more}`); };
const mat = () => new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
check('the stages by damage', [0, 19, 20, 47, 48, 73, 74, 100].map(hurtStage).join() === '0,0,1,1,2,2,3,3');
for (const { id } of AIRFRAMES.filter(x => THESE.includes(x.id))) {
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
  check(`${id}: both sides together under 420 KB`, k * 32 < 420000, `${k} corners`);
  // the other way round (a first hit from the left): as torn, just as sound, and the hole is in the other wing
  for (let stage = 1; stage <= 3; stage++) {
    wearHurt(jet, stage, -1); const n = flying(); let odd = 0;
    for (const m of meshes) { const A = m.geometry.attributes, I = m.geometry.index; if (I) for (let i = 0; i < I.count; i++) { const v = I.array[i]; if (v >= A.position.count || !Number.isFinite(A.position.getX(v) + A.uv.getX(v)) || Math.abs(Math.hypot(A.normal.getX(v), A.normal.getY(v), A.normal.getZ(v)) - 1) > 0.05) odd++; } }
    check(`${id} mirrored, stage ${stage}: sound, and as torn as the other way`, odd === 0 && Math.abs((n - whole) / (counts[stage] - whole) - 1) < 0.25, `${odd} odd, ${n - whole} against ${counts[stage] - whole}`);
    check(`${id} mirrored, stage ${stage}: the skin over the wells is as it was`, well.every((v, i) => skin.index.array[skin.userData.open.gear + i] === v));
  }
  const through = p => { const n = new THREE.Vector3(...p.n), u = new THREE.Vector3(0, 0, 1).addScaledVector(n, -n.z).normalize(), v = new THREE.Vector3().crossVectors(n, u), ray = new THREE.Raycaster(); ray.far = 0.8; let sky = 0; for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { ray.set(new THREE.Vector3(...p.at).addScaledVector(n, 0.4).addScaledVector(u, a * p.r * 0.13).addScaledVector(v, b * p.r * 0.13), n.clone().negate()); if (!ray.intersectObject(p.on ? body.movers.find(m => m.name === p.on).mesh : body.mesh.skin, false).length) sky++; } return sky; };
  for (const s of spots.filter(p => p.kind === 'through' && !spots.some(q => q !== p && Math.abs(q.at[0] + p.at[0]) < q.r + p.r && Math.abs(q.at[2] - p.at[2]) < q.r + p.r))) check(`${id} mirrored: the hole is in the other wing, and this one is whole`, through(mirrored(s)) >= 10 && through(s) === 0, `${through(mirrored(s))} and ${through(s)}`);
  wearHurt(jet, 0);
  check(`${id}: whole again to the last corner`, was.every((v, i) => skin.index.array[i] === v) && skin.index.array.subarray(was.length).every(v => v === 0) && skin.userData.open.gear === open0.gear && flying() === whole);
  // as the jet calls it: whole in the showroom whatever the fight says; torn in flight
  showHurt(jet, 90, true, 1 / 60); const a = flying(); showHurt(jet, 90, false, 1 / 60); const b = flying(); showHurt(jet, 0, false, 1 / 60);
  check(`${id}: whole in the showroom, torn in flight, whole for a new one`, a === whole && b === counts[3] && flying() === whole);
}
{ // which side, and what flies off
  const M = buildAircraft('sf26'), body = mountAircraft(M, { skin: mat() }, null), jet = { model: M, mesh: body.mesh, movers: body.movers, group: new THREE.Group() }, V = (x, y, z) => new THREE.Vector3(x, y, z);
  const bits = Array.from({ length: 20 }, () => ({ alive: false, pos: V(0, 0, 0), vel: V(0, 0, 0), quat: new THREE.Quaternion(), axis: V(1, 0, 0), scale: V(1, 1, 1), ribbon: -1 }));
  const C = { hitFrom: V(0, 0, 0), player: { vel: V(0, 0, -250) }, enemies: [], bits }, game = { combat: C }, off = () => bits.filter(b => b.alive).length, clear = () => { for (const b of bits) b.alive = false; };
  C.hitFrom.set(-0.7, 0, 0.7); showHurt(jet, 34, false, 1 / 60, game);
  check('a hit from the left opens the left', jet.hurtSide === -1); const n = off(); check('a few plates fly off, on that side', n > 1 && n <= 6 && bits.filter(b => b.alive && b.scale.x < 1.3 && b.vel.z < -200).length === n && bits[0].pos.x < 0, String(n)); clear();
  C.hitFrom.set(0.7, 0, 0.7); showHurt(jet, 60, false, 1 / 60, game); check('a second hit from the right does not turn it round', jet.hurtSide === -1 && off() > 0); clear();
  showHurt(jet, 60, false, 1 / 60, game); check('nothing more flies off until the next stage', off() === 0);
  showHurt(jet, 0, false, 1 / 60, game); showHurt(jet, 80, false, 1 / 60, game); check('a new flight chooses anew', jet.hurtSide === 1);
  showHurt(jet, 0, false, 1 / 60, game); C.enemies.push({ alive: true, pos: V(-900, 0, 300) }); showHurt(jet, 25, false, 1 / 60, game); check('guns: the side the nearest enemy is on', jet.hurtSide === -1);
  showHurt(jet, 0, false, 1 / 60, game); clear(); C.hitFrom.set(1, 0, 0); showHurt(jet, 90, false, 1 / 60, { combat: C, replay: { on: true } }); check('a replay shows the side that was, and throws nothing', jet.hurtSide === -1 && off() === 0);
  jet.group.rotation.y = Math.PI; jet.group.updateMatrixWorld(); showHurt(jet, 0, false, 1 / 60, game); C.hitFrom.set(0.99, 0.1, 0); showHurt(jet, 25, false, 1 / 60, game); check('left and right are the aircraft\'s own', jet.hurtSide === -1);
}
console.log(`hurt: ${good} passed, ${bad} failed`);
process.exit(bad ? 1 : 0);
