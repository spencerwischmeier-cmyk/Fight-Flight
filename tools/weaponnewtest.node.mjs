// Checks the two special weapons of round ten in plain Node, no browser: Millstone (the circle, what it goes for, what
// it does, a miss) and Noonfire (a second on one target, its cone, what stops it, how it cools), that they are priced
// and listed, and that the blast on the ground stays inside the particle pool.
// usage: node tools/weaponnewtest.node.mjs
import * as THREE from 'three';
import { Flight } from '../src/flight.js';
import { Combat } from '../src/combat.js';
import { SPECIALS } from '../src/weapon-data.js';
import { WEAPON_PRICES, weaponPrice } from '../src/upgrades.js';
const dt = 1 / 60;
let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
let n = 3; const seed = k => { n = k * 7919; };
Math.random = () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false };
function fight(ground = null, cloud = 0) {
  const flight = new Flight({ pitch: 0 }), veil = { v: cloud };
  const world = { noise: null, cloudAt: () => 0, cloudBetween: () => veil.v, shared: { uSunDir: { value: new THREE.Vector3(0.3, 0.8, 0.5).normalize() } } };
  const combat = new Combat({ jet: { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() }, world, flight });
  const news = [], toasts = [];
  combat.onEvent = (name, a, b) => news.push([name, a, b]); combat.onToast = t => toasts.push(t);
  combat.setEnabled(false); combat.ground = ground; combat.convoys = false;
  let now = 0;
  const camera = new THREE.PerspectiveCamera(60, 2, 1, 60000);
  const step = (secs, each) => { for (let i = 0; i < Math.round(secs * 60); i++) { flight.update(dt, still); if (flight.shift.lengthSq() > 0) combat.shift(flight.shift); combat.update(dt, still, now); now += dt; each?.(); } };
  const draw = () => { camera.position.copy(flight.pos).addScaledVector(flight.forward, -20); camera.lookAt(flight.pos); camera.updateMatrixWorld(); combat.prepare(camera); };
  const at = (x, y, z) => new THREE.Vector3(x, y, -z).applyQuaternion(flight.quat).add(flight.pos);
  return { flight, combat, news, toasts, step, draw, at, veil };
}
// ---- Millstone
{
  const F = fight(), c = F.combat; F.flight.pos.y = 1500;
  c.setSpecial('millstone'); c.setWeapon('special'); F.step(1.1);
  const D = c.drop, want = SPECIALS.millstone.near + F.flight.pos.y * SPECIALS.millstone.glide;
  check('the circle lies ahead on the ground, further from higher up', D.on && Math.abs(Math.hypot(D.x - F.flight.pos.x, D.z - F.flight.pos.z) - want) < 10 && !D.target, `${Math.round(want)} m`);
  const there = F.at(200, 0, want + 500), [ship] = c.spawnShips([{ kind: 'cargo', x: there.x, z: there.z, heading: 90, speed: 0 }]);
  F.step(1);
  check('a ship in it is what it goes for', D.target === ship && !c.locked);
  check('one leaves on a press', c.fireMissile() && (F.step(0.2), c.rounds.millstone === 7) && c.missiles.some(m => m.alive && m.bomb));
  let t = 0, near = 1e9; while (ship.alive && t < 30) { F.step(dt); t += dt; const m = c.missiles.find(x => x.bomb && x.alive); if (m) near = Math.min(near, m.pos.distanceTo(ship.pos)); }
  check('it finds the ship and one sinks a freighter', !ship.alive && t > 4 && t < 22 && c.lastKill.how === 'ship' && F.news.some(x => x[0] === 'bomb'), `${t.toFixed(1)} s`);
  F.draw();
  check('what is drawn for a blast on the sea is there', c.parts.some(p => p.alive && p.kind === 'spout') && c.parts.some(p => p.alive && p.kind === 'foam'));
}
{
  const F = fight(() => 60), c = F.combat; F.flight.pos.y = 1400;
  c.setSpecial('millstone'); c.setWeapon('special');
  const a = F.at(0, 0, 6700), sites = c.spawnSites([{ kind: 'gun', x: a.x, z: a.z }, { kind: 'missile', x: a.x + 100, z: a.z }, { kind: 'radar', x: a.x - 600, z: a.z }]);
  F.step(1.1); c.fireMissile(); F.step(22);
  check('on land it takes the site and what stands beside it, and leaves what is 600 m off', (!sites[0].alive || !sites[1].alive) && sites[0].hp < 60 && sites[1].hp < 60 && sites[2].hp === sites[2].maxHp, `${sites.map(s => Math.round(s.hp))}`);
  const G = fight(), g = G.combat; g.setSpecial('millstone'); g.setWeapon('special'); G.step(1.1); g.fireMissile(); G.step(25);
  check('with nothing in the circle it goes off in the sea: a miss', G.toasts.includes('Miss') && !g.missiles.some(m => m.alive));
}
{
  // from high up, at the slow frame rate the Chrome check steps at: the longest glide there is; and a gunship's first burst
  const F = fight(), c = F.combat; F.flight.pos.y = 2600; c.setSpecial('millstone'); c.setWeapon('special'); F.step(1.1);
  const D = c.drop, [s] = c.spawnShips([{ kind: 'cargo', x: D.x + D.dx * 330, z: D.z + D.dz * 330, heading: 40 }]); F.step(0.1); c.fireMissile();
  let t = 0; while (s.alive && t < 40) { F.step(dt); t += dt; }
  check('the longest glide still arrives', !s.alive && t < 28, `${t.toFixed(1)} s for ${Math.round(Math.hypot(D.x - F.flight.pos.x, D.z - F.flight.pos.z))} m`);
  const [g] = c.spawn(1, { kind: 'gunship' }); let first = 0, u = 0;
  F.step(4, () => { u += dt; g.pos.copy(F.at(120, -60, 420)); c.player.damage = 0; if (!first && c.tracers.items.some(q => q.alive && q.foe)) first = u; });
  check('a gunship that has a jet beside it opens fire in two seconds or so', first > 0 && first < 2.2, `${first.toFixed(1)} s`);
}
// ---- Noonfire
const beam = (kind, x, y, z, secs, o = {}) => {
  seed(2);
  const F = fight(null, o.cloud ?? 0), c = F.combat; F.flight.pos.y = 3000;
  c.setSpecial('noonfire'); c.setWeapon('special'); F.step(1.1);
  const [e] = c.spawn(1, { kind, hold: 999 }); if (o.with) c.spawn(1, { kind: o.with, hold: 999 })[0].pos.copy(F.at(0, 0, 3500));
  const hold = () => { if (e.alive) { e.pos.copy(F.at(x, y, z)); e.quat.identity(); } };
  hold(); F.step(0.3, hold); const lit = c.fireMissile(); let end = 0, t = 0;
  F.step(secs, () => { hold(); t += dt; if (!e.alive && !end) end = t; });
  return { F, c, e, lit, end };
};
{
  const r = beam('fighter', 30, 10, 1500, 1.5);
  check('a second on a fighter burns through it', r.lit && !r.e.alive && Math.abs(r.end - SPECIALS.noonfire.through) < 0.1 && r.c.lastKill.how === 'beam' && r.c.rounds.noonfire === SPECIALS.noonfire.carried - 1, `${r.end.toFixed(2)} s`);
  check('then it goes out, and has only that much to cool', r.c.beam.left === 0 && r.c.sp.ready - r.c.now < 5 && r.c.fireMissile() === false, `${(r.c.sp.ready - r.c.now).toFixed(1)} s`);
  r.F.step(5); check('cooled, it lights again', r.c.beam.heat === 0 && r.c.fireMissile() === true);
  r.F.step(1); r.F.draw(); check('it is drawn while it burns, and only then', r.c.beamMesh.mesh.visible && (r.F.step(3), r.F.draw(), r.F.draw(), r.F.draw(), r.F.draw(), r.F.draw(), r.F.draw(), !r.c.beamMesh.mesh.visible));
}
check('a jet fifteen degrees off the nose is not touched', (() => { const r = beam('fighter', 400, 0, 1500, 3); return r.e.alive && r.e.hp === 100; })());
check('nor one out of its reach, nor one behind a cloud', beam('fighter', 0, 0, 3000, 3).e.hp === 100 && beam('fighter', 0, 0, 1500, 3, { cloud: 5 }).e.hp === 100);
check('a heavy takes most of a burn', (() => { const r = beam('heavy', 0, 0, 1500, 3.2); return !r.e.alive && r.end > 1.8; })());
check('a jammer does not hide a jet from it', (() => { const r = beam('fighter', 0, 0, 2300, 1.6, { with: 'jammer' }); return !r.e.alive; })());
// ---- the shop
check('both are listed after the first three, and priced in order', Object.keys(SPECIALS).join() === 'quartet,sunlance,cinder,millstone,noonfire' && [0, 1, 2, 3, 4].every(i => i === 0 || weaponPrice(i) > weaponPrice(i - 1)) && WEAPON_PRICES.length === 5);
{
  // the blast on the ground, at its largest, in the middle of a fight: inside the pool
  const F = fight(() => 60), c = F.combat; c.player.pos.y = 900;
  for (let i = 0; i < 3; i++) c.groundBlast(F.at(i * 60, -800, 900), 2.6);
  F.step(0.1); const used = c.parts.filter(p => p.alive).length;
  check('three great blasts at once fit the pool', used < 260, `${used} of ${c.parts.length}`);
}
console.log(fails ? `${fails} checks FAILED` : 'all checks passed');
process.exit(fails ? 1 : 0);
