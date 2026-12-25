// The helicopters in plain Node: their shapes, how they fly, hide and shoot, how hard they are to lock, and what brings one down.
//   node tools/helitest.node.mjs
import * as THREE from 'three';
import { Flight } from '../src/flight.js';
import { Combat } from '../src/combat.js';
import { buildEnemyShape, buildRotor, ROTORS, ENEMY_LIMITS } from '../src/enemy-shapes.js';
import { HELI, isHeli, heliDue } from '../src/heli.js';

const dt = 1 / 60, still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false }, tri = g => g.index.count / 3; let fails = 0, passed = 0;
const check = (name, ok, extra = '') => { if (ok) passed++; else fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
for (const k of ['heli', 'lifter', 'winged']) { const a = buildEnemyShape(k), b = buildEnemyShape(k, true); check(`${k}: triangles`, tri(a) <= ENEMY_LIMITS[k][0] && tri(b) <= ENEMY_LIMITS[k][1] && [...a.attributes.position.array, ...a.attributes.normal.array].every(Number.isFinite), `${tri(a)} near, ${tri(b)} far`); }
check('a rotor is a blur of a few triangles, with a strength at each corner', tri(buildRotor()) <= 260 && buildRotor().attributes.color.itemSize === 4 && ROTORS.lifter.length === 2, `${tri(buildRotor())}`);
const land = (x, z) => 60 + 45 * Math.sin(x / 700) * Math.cos(z / 900) - (z > -1500 ? 200 : 0);          // rolling land from 1.5 km ahead on
function fight(ground = land) {
  const flight = new Flight({ pitch: 0 }), jet = { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() }, combat = new Combat({ jet, world: { noise: null, cloudAt: () => 0, cloudBetween: () => 0 }, flight }), news = [], g = { flight, combat, news, now: 0 };
  combat.onEvent = (name, a, b) => news.push({ name, a, b, t: g.now }); combat.ground = ground; combat.setEnabled(false); combat.setLevel('normal'); combat.reset(); combat.player.invuln = 1e9; flight.pos.set(0, 1200, 0); combat.player.pos.copy(flight.pos);
  // (the jet is held where it is told to be, so that only the helicopters move)
  g.step = (n = 1, at = null, look = null) => { for (let i = 0; i < n; i++) { if (at) { flight.pos.copy(at); combat.player.pos.copy(at); flight.speed = 0; } if (look) { flight.heading = Math.atan2(-(look.x - flight.pos.x), -(look.z - flight.pos.z)); flight.pitch = Math.atan2(look.y - flight.pos.y, Math.hypot(look.x - flight.pos.x, look.z - flight.pos.z)); flight._sync?.(); } combat.update(dt, still, g.now); g.now += dt; } }; g.count = n => news.filter(q => q.name === n).length;
  return g;
}
{
  const g = fight(), c = g.combat, H = c.spawnHelis({ n: 2, lifters: 1 }); check('sent with no place, they are over low land ahead', H.length === 3 && H.every(e => isHeli(e) && land(e.pos.x, e.pos.z) > 0 && e.pos.z < -2000), H.map(e => `${e.pos.x.toFixed(0)},${e.pos.z.toFixed(0)}`).join(' '));
  check('they count as jets', c.alive === 3); let low = 1e9, high = 0, fast = 0, from = H[0].pos.clone(), wander = 0; const far = new THREE.Vector3(0, 4000, 9000);
  for (let i = 0; i < 60 * 60; i++) { g.step(1, far); for (const e of H) { const h = e.pos.y - Math.max(0, land(e.pos.x, e.pos.z)); low = Math.min(low, h); high = Math.max(high, h); fast = Math.max(fast, e.speed); wander = Math.max(wander, e.pos.distanceTo(from)); } }
  check('a minute on station: low, never in the ground, never far away', low > 15 && high < 160 && wander < 1800, `${low.toFixed(0)} to ${high.toFixed(0)} m up, ${wander.toFixed(0)} m off at most, ${fast.toFixed(0)} m/s`);
  const e = H[0], P = new THREE.Vector3(); let shots = 0, faced = 0, hover = 1e9, n = 0; const foe = c._foeRound; c._foeRound = function (...a) { shots++; return foe.apply(this, a); }; c.player.invuln = 0; const orig = c._hurt; let hurt = 0; c._hurt = a => { hurt += a; };
  for (let i = 0; i < 60 * 30; i++) { P.set(e.pos.x + 1200 * Math.sin(1), e.pos.y + 200, e.pos.z + 1200 * Math.cos(1)); g.step(1, P); if (i > 300) { n++; const a = Math.atan2(-(P.x - e.pos.x), -(P.z - e.pos.z)); if (Math.abs(Math.atan2(Math.sin(a - e.wing.h), Math.cos(a - e.wing.h))) < 0.25) faced++; hover = Math.min(hover, e.speed); } }
  check('with the jet near, it turns to face it and fires rockets', faced / n > 0.9 && g.count('heli:rockets') >= 2 && shots > 12, `${(100 * faced / n).toFixed(0)}% of the time, ${shots} rounds, slowest ${hover.toFixed(0)} m/s`); check('a jet that hangs still in front of three of them is hurt, not killed at once', hurt < 300, `${hurt.toFixed(0)} in thirty seconds`); c._foeRound = foe; c._hurt = orig; c.player.invuln = 1e9;
  check('one burst brings it down', e.maxHp / (c.constructor && 150) < 0.5, `${(e.maxHp / 150).toFixed(2)} s of the gun`); c._hitEnemy(e, 999); check('shot down: kill, then heli:down', g.count('heli:down') === 1 && c.alive === 2);
}
{ // locking: low over the ground it takes longer, and only from close by
  const secs = (up, dist) => { const g = fight(() => -50), c = g.combat, [e] = c.spawnHelis({ n: 1, x: 0, z: -3000, armed: false }); e.k = { ...e.k, own: () => { e.pos.y = up; e.vel.set(0, 0, 0); e.dist = e.pos.distanceTo(c.player.pos); } }; e.pos.y = up; e.wing.land = 0; const at = new THREE.Vector3(e.pos.x, up + 60, e.pos.z + dist); let t = 0; while (!c.locked && t < 20) { g.step(1, at, e.pos); t += dt; } return t; };
  const high = secs(400, 2500), low = secs(60, 2500), far = secs(60, 3700); check('low down a lock takes two and a half times as long, and none from far off', low > high * 2 && low < high * 3.2 && far >= 20, `${high.toFixed(1)} s high, ${low.toFixed(1)} s low, ${far >= 20 ? 'none' : far.toFixed(1)} from 3.7 km`);
}
{ // a missile coming: it drops, and throws flares
  const g = fight(), c = g.combat, [e] = c.spawnHelis({ n: 1, x: 0, z: -5000 }); const at = new THREE.Vector3(0, 900, -2200); g.step(60, at); c._launch(at, new THREE.Vector3().subVectors(e.pos, at), 300, e, true); let low = 1e9; for (let i = 0; i < 240 && e.alive; i++) { g.step(1, at); low = Math.min(low, e.pos.y - land(e.pos.x, e.pos.z)); }
  check('a missile coming: it goes down among the hills and throws flares', low < 50 && g.count('enemyFlare') >= 1, `${low.toFixed(0)} m`);
}
{ // a carrier with somewhere to go, a path, a ship to look after, and a plain spawn
  const g = fight(), c = g.combat, [e] = c.spawnHelis({ n: 0, lifters: 1, x: 0, z: -3000, goal: { x: 0, z: -5400 } }); const far = new THREE.Vector3(0, 4000, 9000); g.step(60 * 50, far); check('a carrier flies to where it was sent and is through', g.count('through') === 1 && !e.alive);
  const [f] = c.spawnHelis({ n: 1, x: 0, z: -3000, path: [{ x: 0, z: -3000 }, { x: 1500, z: -3000 }, { x: 1500, z: -4500 }] }); let a = 0, b = 0; for (let i = 0; i < 60 * 80; i++) { g.step(1, far); if (Math.hypot(f.pos.x - 1500, f.pos.z + 3000) < 200) a++; if (Math.hypot(f.pos.x - 1500, f.pos.z + 4500) < 200) b++; } check('one with a path flies it', a > 0 && b > 0 && f.alive);
  c.reset(); const ship = { pos: new THREE.Vector3(500, 0, 3000), alive: true }, [s] = c.spawnHelis({ n: 1, around: ship }); for (let i = 0; i < 60 * 60; i++) { ship.pos.z += 12 * dt; g.step(1, far); } check('one that looks after a ship goes with it', s.pos.distanceTo(ship.pos) < 900, `${s.pos.distanceTo(ship.pos).toFixed(0)} m`);
  c.reset(); const W = c.spawn(2, { kind: 'heli', distance: 8000 }); g.step(60 * 40, new THREE.Vector3(0, 1200, 0)); check('spawn(n, { kind }) works too: they come in', W.every(q => q.alive && q.pos.length() < 6500), W.map(q => q.pos.length().toFixed(0)).join(', '));
  { const at = s.pos.clone(), v = new THREE.Vector3(65536, 0, 0), gx = W[0].gx - W[0].pos.x; c.shift(v); g.step(1, new THREE.Vector3(65536, 1200, 0)); check('the world wrapped round: they come along', Math.abs(W[0].gx - W[0].pos.x - gx) < 5); void at; }
}
{ // between the walls of the real gorge
  const { buildIslands, heightAt } = await import('../src/island-shape.js'), { airMesh, publish } = await import('../src/gorge.js'), islands = buildIslands(), isl = islands.find(i => i.kind === 'gorge'), ground = (x, z) => heightAt(islands, x, z), gorge = publish(isl, ground, airMesh((x, z) => ground(isl.x + x, isl.z + z)).falls);
  const g = fight(ground), c = g.combat, H = c.spawnHelis({ n: 2, lifters: 1, path: 'gorge', gorge }), far = new THREE.Vector3(isl.x, 6000, isl.z + 9000); check('sent up the gorge', H.length === 3 && H.every(e => e.wing.walls), `${H[0]?.wing.path?.length} points`);
  let top = 0, low = 1e9, wall = 1e9, jump = 0, gone = 0; const was = H.map(e => e.pos.clone()), from = H.map(e => e.pos.clone()); for (let i = 0; i < 60 * 120; i++) { g.step(1, far); H.forEach((e, k) => { const h = ground(e.pos.x, e.pos.z); top = Math.max(top, e.pos.y); low = Math.min(low, e.pos.y - Math.max(0, h)); jump = Math.max(jump, Math.abs(e.pos.y - was[k].y)); gone = Math.max(gone, e.pos.distanceTo(from[k])); was[k].copy(e.pos); for (const [x, z] of [[30, 0], [-30, 0], [0, 30], [0, -30]]) wall = Math.min(wall, e.pos.y - ground(e.pos.x + x, e.pos.z + z)); }); }
  check('two minutes between the walls: below the rim, never through rock', top < 330 && low > 6.9 && jump < 1.2 && gone > 1000, `${top.toFixed(0)} m at the most, ${low.toFixed(0)} m clear under, ${gone.toFixed(0)} m along, quickest climb ${(jump * 60).toFixed(0)} m/s, ${wall.toFixed(0)} m clear of the rock within 30 m`);
}
{ // free flight: near land some waves from the fourth bring them, over open sea none do
  { const c = fight(land).combat, due = Array.from({ length: 30 }, (_, i) => i + 1).filter(w => heliDue(w) && ![c.fortress, c.cruiser, c.submarine].some(b => b.due(w))); check('helicopters come at least every fifth wave that is not a great ship\'s', due[0] === 4 && due.length >= 9 && due.every((w, i) => !i || w - due[i - 1] <= 5), due.join(' ')); }
  for (const [G, want] of [[land, true], [() => -50, false]]) { const g = fight(G), c = g.combat; c.setEnabled(true); c.wave = 3; c.waveTimer = 0.1; g.step(20, new THREE.Vector3(0, 1200, 0)); const n = c.enemies.filter(e => e.alive && isHeli(e)).length; check(want ? 'free flight, land near: helicopters with wave 4' : 'over open sea: none', want ? n >= 2 : n === 0, String(n)); }
  const g = fight(), c = g.combat; c.spawnHelis({ n: 4, lifters: 2 }); const cam = new THREE.PerspectiveCamera(); cam.position.set(0, 300, -4000); let best = 1e9; for (let b = 0; b < 20; b++) { const t = performance.now(); for (let i = 0; i < 60; i++) for (const e of c.enemies) if (e.alive) e.k.own(c, e, dt); best = Math.min(best, (performance.now() - t) / 60); } check('six of them: script a frame under 0.1 ms', best < 0.1, `${best.toFixed(3)} ms`);
}
console.log(`helicopters: ${passed} passed, ${fails} failed`); process.exit(fails ? 1 : 0);
