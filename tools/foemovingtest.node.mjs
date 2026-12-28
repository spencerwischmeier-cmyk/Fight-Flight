// What turns by itself on the big aircraft (src/foe-moving.js), in the real fight without a browser.
//   node tools/foemovingtest.node.mjs
import * as THREE from 'three';
import { Flight } from '../src/flight.js';
import { Combat } from '../src/combat.js';
import { GUNSHIP_TURRETS, buildEnemyShape, buildMoving } from '../src/enemy-shapes.js';
const dt = 1 / 60, still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false }, tri = g => g.index.count / 3; let fails = 0, passed = 0;
const check = (name, ok, extra = '') => { if (ok) passed++; else fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
check('the bare shapes and what turns make up the whole ones', tri(buildEnemyShape('gunship', false, true)) + 4 * tri(buildMoving('turret')) === tri(buildEnemyShape('gunship')) && tri(buildEnemyShape('jammer', false, true)) + tri(buildMoving('disc')) === tri(buildEnemyShape('jammer')), `turret ${tri(buildMoving('turret'))}, disc ${tri(buildMoving('disc'))}, fan ${tri(buildMoving('fan'))}`);
check('no broken numbers', ['turret', 'disc', 'fan'].every(k => [...buildMoving(k).attributes.position.array].every(Number.isFinite)));
const flight = new Flight({ pitch: 0 }), c = new Combat({ jet: { far: {}, paint: {}, scene: new THREE.Scene() }, world: { noise: null, cloudAt: () => 0, cloudBetween: () => 0 }, flight });
let now = 0; c.setEnabled(false); c.setLevel('normal'); c.reset(); c.player.invuln = 1e9;
const step = n => { for (let i = 0; i < n; i++) { c.update(dt, still, now); for (const m of c.jetMeshes) m.count = 0; c._layJets(flight.pos, now); now += dt; } };
c.player.pos.copy(flight.pos); const [g] = c.spawn(1, { kind: 'gunship' }), [j] = c.spawn(1, { kind: 'jammer' }); g.pos.copy(flight.pos).add(new THREE.Vector3(300, 0, -300)); j.pos.copy(flight.pos).add(new THREE.Vector3(-300, 0, -500));
step(1); const M = c.movingParts;
check('four turrets and one disc are drawn beside them', M.turret.count === 4 && M.disc.count === 1 && M.fan.count === 0);
const before = g.turrets.at.map(a => [...a]);
const worst = () => { let w = 9; const v = new THREE.Vector3().subVectors(c.player.pos, g.pos).applyQuaternion(g.quat.clone().invert()).normalize(); g.turrets.at.forEach(([h, t], k) => { const s = GUNSHIP_TURRETS[k], d = new THREE.Vector3(-Math.sin(h) * Math.cos(t), Math.sin(t), -Math.cos(h) * Math.cos(t)); w = Math.min(w, d.angleTo(v)); void s; }); return w; };
step(180); check('they turn toward the jet: one at least looks straight at it', worst() < 0.12 && g.turrets.at.some((a, k) => Math.abs(a[0] - before[k][0]) > 0.1), `${(worst() * 57.3).toFixed(1)} degrees off`);
check('each keeps to its own arc', g.turrets.at.every(([h, v], k) => { const T = GUNSHIP_TURRETS[k], off = Math.atan2(Math.sin(h + T.yaw * Math.PI / 180), Math.cos(h + T.yaw * Math.PI / 180)); return Math.abs(off) <= T.swing * Math.PI / 180 + 0.01 && v * 57.3 >= T.low - 0.1 && v * 57.3 <= T.high + 0.1; }));
const m = c._turret(g, 1, new THREE.Vector3()); check('its rounds leave the barrels that are drawn', m.distanceTo(g.pos) < 13 && m.distanceTo(g.pos) > 3);
const a = j.discAt; step(30); check('the disc turns', j.discAt > a);
c.spawnFriends(1, { aircraft: 'transport' }); const f = c.friends.find(x => x.alive); f.pos.copy(flight.pos).add(new THREE.Vector3(60, 0, -60)); step(3); f.pos.copy(flight.pos).add(new THREE.Vector3(60, 0, -60)); for (const q of c.jetMeshes) q.count = 0; c._layJets(flight.pos, now);
check('four fans in the engines of a friendly transport close by', M.fan.count === 4, String(M.fan.count));
console.log(`foe moving: ${passed} passed, ${fails} failed`); process.exit(fails ? 1 : 0);
