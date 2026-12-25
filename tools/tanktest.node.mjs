// The drop tanks (src/aircraft/tanks.js), in plain Node: where they hang nothing is in their way, they go by themselves when
// the first fight begins and not before, fall away behind and below, and leave nothing.   node tools/tanktest.node.mjs
import * as THREE from 'three';
import { buildAircraft } from '../src/aircraft/index.js';
import { TANKS, R, DROP, buildTank, tankPlace, Tanks } from '../src/aircraft/tanks.js';

let bad = 0, good = 0;
const check = (what, ok, more = '') => { ok ? good++ : bad++; if (!ok) console.log(`FAIL ${what} ${more}`); };
const geo = buildTank();
check('a tank is light', geo.index.count / 3 < 460, String(geo.index.count / 3));
for (const id in TANKS) {
  const M = buildAircraft(id), at = tankPlace(M), W = M.paint.WING, low = at.y - DROP - R * 1.94, half = 2.3 * at.k;
  check(`${id}: under the wing, ahead of its trailing edge`, at.x > W[0][0] * 0.9 && at.x < W[1][0] && at.z + half < W[W.length - 1][1] + 0.9, JSON.stringify(at));
  check(`${id}: clear of every missile`, M.anchors.rails.every(r => r.bay || Math.abs(Math.abs(r.x) - at.x) > R + 0.3), JSON.stringify(at));
  check(`${id}: clear of the ground by a hand's breadth or three`, low > M.anchors.gear[0].y + 0.3, `${low.toFixed(2)} ${M.anchors.gear[0].y}`);
  check(`${id}: clear of the wheels`, M.anchors.gear.every(g => Math.abs(Math.abs(g.x) - at.x) > R + 0.16), JSON.stringify(M.anchors.gear));
}
// a flight: film, five seconds alone, then an enemy comes near
const news = {}, on = (n, f) => (news[n] ??= []).push(f), emit = (n, ...a) => (news[n] ?? []).forEach(f => f(...a));
const group = new THREE.Group(), foe = { alive: false, pos: new THREE.Vector3() }, puffs = [];
const jet = { model: buildAircraft('sf26'), group, stores: { mesh: { short: { material: new THREE.MeshBasicMaterial() } } } };
const game = { combat: { enemies: [foe], missiles: [], player: {}, _spawn: (...a) => puffs.push(a) } }, T = new Tanks(jet, game, on);
const f = { speed: 260, forward: new THREE.Vector3(0, 0, -1), path: new THREE.Vector3(0, 0, -1) };
const fly = (s, flying = true, studio = false) => { for (let i = 0; i < s * 60; i++) { if (flying) group.position.addScaledVector(f.path, f.speed / 60); T.update(1 / 60, studio, f, flying); } };
group.position.set(20000, 3000, 20000);
fly(1); check('none before a flight begins', !T.mesh);
emit('begin'); foe.alive = true; foe.pos.copy(group.position); fly(4, false);
check('they hang there all through the take-off film', T.on && T.mesh.visible && T.mesh.count === 2);
foe.alive = false; fly(5); check('and while nobody is about', T.on);
foe.alive = true; foe.pos.copy(group.position).add(new THREE.Vector3(0, 0, -5000)); fly(0.1);
check('the first fight: they are let go, with a puff at each', !T.on && T.loose?.length === 2 && puffs.length === 2);
const m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), where = i => { T.mesh.getMatrixAt(i, m); m.decompose(p, q, s); return p.clone(); };
const first = where(0); check('they start where they hung', first.distanceTo(new THREE.Vector3(T.at.x, T.at.y, T.at.z)) < 0.9, first.toArray().join());
fly(1); const one = where(0); fly(1); const two = where(0), twoL = where(1);
check('they fall below and behind, and never up through the wing', one.y < -4 && two.y < one.y - 5 && one.z > 3 && two.z > one.z && Math.abs(two.x - twoL.x) > 2 * T.at.x - 0.5, `${one.toArray().map(v => v.toFixed(1))} ${two.toArray().map(v => v.toFixed(1))}`);
check('turning over', Math.abs(q.w) < 0.97 && Number.isFinite(q.w));
fly(9); check('and then nothing of them is left', !T.mesh.visible && !T.loose);
emit('begin'); check('a new flight has them again', T.on && T.mesh.visible); fly(0.1, true, true); check('not in the showroom', !T.mesh.visible && !T.on);
jet.model = buildAircraft('bw52'); emit('begin'); check('an aircraft without room carries none', !T.on);
console.log(`drop tanks: ${good} passed, ${bad} failed`);
process.exit(bad ? 1 : 0);
