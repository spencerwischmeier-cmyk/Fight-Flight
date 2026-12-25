// The Hollowtide in plain Node: its shape, how it comes up, fires, dives and is broken; its winged missiles; whole fights flown.
//   node tools/submarinetest.node.mjs [easy|normal|hard]
import * as THREE from 'three';
import { Flight } from '../src/flight.js';
import { Combat, PLAYER_TARGET } from '../src/combat.js';
import * as S from '../src/submarine-shape.js';
import { SUB_PARTS, SUB_WAVE } from '../src/submarine.js';
import { CRUISE } from '../src/winged.js';

const dt = 1 / 60, still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false }, tri = g => g.index.count / 3; let fails = 0, passed = 0;
const check = (name, ok, extra = '') => { if (ok) passed++; else fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
{
  const near = S.buildSubHull(), far = S.buildSubHull(true), gun = S.buildSubPiece('gun'), leaf = S.buildSubPiece('leaf'), n = tri(near) + 2 * tri(gun) + 6 * tri(leaf);
  check('triangles, in the budget of the cruiser', n <= 9500 && tri(far) <= 600, `${n} near, ${tri(far)} far`);
  check('no broken numbers', [near, far, gun, leaf, S.buildShade()].every(g => [...g.attributes.position.array, ...g.attributes.normal.array].every(Number.isFinite)));
  check('its two halves share one shape', near.cut > 0 && near.cut < near.index.count && near.cut % 3 === 0);
  let on = 0, count = 0; { const p = near.attributes.position; for (let i = 0; i < p.count; i += 5) if (p.getY(i) > 0 && Math.abs(p.getX(i)) < 12) { count++; if (S.solid(p.getX(i), p.getY(i), p.getZ(i), 2.2)) on++; } }
  check('the solid outline follows the shape', on / count > 0.8, `${(100 * on / count).toFixed(0)}%`);
}
function fight(ground = null) {
  const flight = new Flight({ pitch: 0 }), jet = { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() }, combat = new Combat({ jet, world: { noise: null, cloudAt: () => 0, cloudBetween: () => 0 }, flight }), news = [], g = { flight, combat, news, now: 0 };
  combat.onEvent = (name, a, b, c) => { if (/^sub|^winged|kill|crash|launch|clear|wave/.test(name)) news.push({ name, a, b, c, mine: a?.mine, t: g.now }); }; combat.ground = ground; combat.setEnabled(false); combat.setLevel('normal'); combat.reset(); combat.player.invuln = 1e9;
  g.step = (n = 1) => { for (let i = 0; i < n; i++) { flight.update(dt, still); if (flight.shift.lengthSq() > 0) combat.shift(flight.shift); combat.update(dt, still, g.now); g.now += dt; } }; g.count = n => news.filter(q => q.name === n).length;
  g.till = (f, most = 120) => { const t = g.now; while (!f() && g.now - t < most) g.step(); return g.now - t; };
  return g;
}
{
  const g = fight(), c = g.combat, B = c.submarine, cam = new THREE.PerspectiveCamera(), calls = () => { B.draw(cam); return B.look.all.filter(m => m.visible).length; };
  check('there is room for its parts, and the cruiser and the Nightwharf keep theirs', B.slots.length === SUB_PARTS && B.slots.every(e => e.own === B) && c.cruiser.slots.every(e => e.own === c.cruiser) && c.fortress.slots.every(e => e.own === c.fortress));
  const to = { x: g.flight.pos.x + 9000, z: g.flight.pos.z - 9000 }, s = c.spawnSubmarine({ target: to, salvos: 2, after: 4, x: g.flight.pos.x, z: g.flight.pos.z - 4000 });
  check('sent, it is under the water: nothing to lock, and a dark shape', s === B && s.busy && s.under && !s.up && !s.parts.length && !g.count('sub:up'));
  g.step(5); check('under: one or two draw calls', calls() <= 2 && B.look.shade.visible, String(calls()));
  g.till(() => g.count('sub:up')); check('it comes up when it was asked to', g.now > 4 && g.now < 13, `${g.now.toFixed(1)} s`);
  g.till(() => B.st === 'top'); check('up: guns, tower and stern can be hit, the shut wells cannot', B.parts.length === 4 && Math.abs(B.pos.y) < 1.5, B.parts.map(e => e.k.name).join(', '));
  g.till(() => g.count('sub:fire') === 1); check('the wells open and the first missile goes', B.parts.length === 7 && B.open === 1); cam.position.copy(B.pos).add(new THREE.Vector3(200, 100, 200)); check('near by: seven draw calls or fewer', calls() <= 7, String(calls()));
  g.till(() => g.count('sub:fire') === 3); const W = c.enemies.filter(e => e.alive && e.kind === 'winged'); check('three of them, one after another', W.length === 3, `${W.length}`);
  g.step(60 * 14); check('low, level and about 700 km/h', W.every(e => e.pos.y > 25 && e.pos.y < 90 && Math.abs(e.speed - CRUISE) < 12), W.map(e => `${e.pos.y.toFixed(0)} m at ${(e.speed * 3.6).toFixed(0)} km/h`).join(', '));
  { const line = W.map(e => Math.atan2(e.vel.x, e.vel.z)); check('in a line', Math.max(...line) - Math.min(...line) < 0.15); }
  check('they count as jets, not as ships', c.alive === 3 && c.shipsAlive === 0);
  c._hitEnemy(W[0], 999); check('one shot down: winged:down, two left', g.count('winged:down') === 1 && g.news.at(-1).name !== 'clear' && g.news.find(q => q.name === 'winged:down').b === 2);
  { const rel = s.pos.clone().sub(g.flight.pos), v = new THREE.Vector3(65536, 0, 0), gx = W[1].gx - g.flight.pos.x; g.flight.pos.add(v); c.shift(v); check('the world wrapped round: all of it comes along', s.pos.clone().sub(g.flight.pos).distanceTo(rel) < 0.02 && Math.abs(W[1].gx - g.flight.pos.x - gx) < 0.02); }
  g.till(() => g.count('sub:dive')); check('its salvo gone, it dives by itself', g.count('sub:dive') === 1 && !g.news.find(q => q.name === 'sub:dive').a.hurt);
  const at = s.pos.clone(); g.till(() => s.st === 'deep'); check('under again: nothing left to hit', !s.parts.length && s.pos.y < -20);
  g.till(() => g.count('sub:up') === 2); const d = Math.hypot(s.pos.x - at.x, s.pos.z - at.z); check('and comes up somewhere else', d > 700 && d < 3200, `${d.toFixed(0)} m off`);
  g.till(() => g.count('winged:hit') === 2, 200); check('those nobody stopped get through: near, then hit', g.count('winged:near') >= 2 && g.count('winged:hit') === 2 && c.player.kills === 1);
  g.till(() => g.count('sub:fire') === 6, 90); g.till(() => false, 25); check('its last salvo gone, it stays up with its wells open', s.st === 'top' && s.open === 1 && s.parts.length === 7);
  const hurt = s.slots.find(e => e.fort.kind === 'turret'); c._hitEnemy(hurt, 9999); check('a gun gone', g.count('sub:part') === 1 && s.parts.length === 6 && s.health < 1);
  for (const e of s.slots) if (s.phase === 'armoured' && e.fort.kind === 'door') c._hitEnemy(e, 9999); check('three wells gone: its back breaks', s.phase === 'falling' && !s.parts.length, `${s.phase}`);
  let sane = true; for (let i = 0; i < 24 * 60; i++) { g.step(); s.draw(cam); if (![s.pos.x, s.pos.y, s.halves[1].elements[13]].every(Number.isFinite)) sane = false; } check('and it goes down for good: sub:down once', sane && !s.busy && g.count('sub:down') === 1);
}
{ // hurt, it dives before its salvo is gone
  const g = fight(), c = g.combat, s = c.spawnSubmarine({ target: { x: 0, z: 30000 }, after: 1 }); g.till(() => s.st === 'top'); for (const e of s.slots) if (e.fort.kind === 'turret') c._hitEnemy(e, 9999); check('two parts gone: it dives, hurt', g.news.find(q => q.name === 'sub:dive')?.a.hurt === true && s.salvos === 3);
  g.till(() => g.count('sub:up') === 2); g.till(() => s.st === 'top'); check('what was lost stays lost', s.parts.length === 2, s.parts.map(e => e.k.name).join(', ')); c.reset(); check('cleared away with the rest', !s.busy && s.slots.every(e => !e.alive));
  const ship = { pos: new THREE.Vector3(3000, 0, -20000), alive: true }; c.spawnSubmarine({ target: ship, after: 1, each: 1, x: 0, z: -8000 }); g.till(() => g.count('sub:fire')); ship.pos.x += 2500; g.till(() => g.count('winged:hit'), 200); check('sent at a ship, they follow it', g.count('winged:hit') === 1 && Math.abs(g.news.find(q => q.name === 'winged:hit').a.pos.x - ship.pos.x) < 80);
  { c.reset(); const F = [0, 1, 2].map(k => ({ pos: new THREE.Vector3(k * 900, 0, -22000), alive: k !== 1 })); c.spawnSubmarine({ target: F, after: 1, each: 3, x: 0, z: -8000 }); const n = g.count('sub:fire'); g.till(() => g.count('sub:fire') === n + 3); const T = c.enemies.filter(e => e.alive && e.kind === 'winged').map(e => F.indexOf(e.wing.to)); check('sent at a fleet, each goes for the next ship afloat', T.length === 3 && T.includes(0) && T.includes(2) && !T.includes(1), T.join(' ')); }
  c.reset(); const e = c.spawnWinged({ x: 0, z: 0 }, { x: 0, z: -8000 }); check('one by itself, already on its way', e?.kind === 'winged' && e.speed === CRUISE); g.till(() => !e.alive, 60); check('gets there', g.count('winged:hit') === 2, String(g.count('winged:hit')));
}
{ // the radar's hint of where it will come up
  const g = fight(), c = g.combat, s = c.submarine; check('no hint while there is no boat', s.hint === null);
  c.spawnSubmarine({ target: { x: 0, z: 30000 }, after: 20, x: 0, z: -5000 }); g.step(60); const a = { ...s.hint }, off = Math.hypot(a.x - s.goal.x, a.z - s.goal.z); g.step(60 * 15); const b = { ...s.hint }, near = Math.hypot(b.x - s.goal.x, b.z - s.goal.z);
  check('it starts vague and closes in', a.k < 0.1 && off > 700 && b.k > 0.7 && near < 300, `${off.toFixed(0)} m out, then ${near.toFixed(0)}`); g.till(() => s.st === 'top'); check('none once it is up', s.hint === null && Math.hypot(s.pos.x - b.x, s.pos.z - b.z) < 700);
}
{ // over land: they fly over a hill and not through it
  const hill = (x, z) => 700 * Math.exp(-((x / 2500) ** 2) - (((z + 9000) / 2500) ** 2)) - 20, g = fight(hill), c = g.combat, e = c.spawnWinged({ x: 0, z: 0 }, { x: 0, z: -18000 }); let low = 1e9; g.till(() => { if (e.alive && (e.wing?.left ?? 0) > 1000) low = Math.min(low, e.pos.y - Math.max(0, hill(e.pos.x, e.pos.z))); return !e.alive; }, 140); check('over a hill, never into it', low > 15 && g.count('winged:hit') === 1, `${low.toFixed(0)} m at the least`);
}
{ // free flight: its own wave
  const g = fight(), c = g.combat; c.setEnabled(true); c.wave = SUB_WAVE - 1; c.waveTimer = 0.1; g.step(20); check(`it is wave ${SUB_WAVE} in free flight, by itself`, c.submarine.busy && !c.fortress.busy && !c.cruiser.busy && c.alive === 0 && c.wave === SUB_WAVE);
  g.till(() => c.submarine.up); let best = 1e9; const cam = new THREE.PerspectiveCamera(); for (let b = 0; b < 20; b++) { const t = performance.now(); for (let i = 0; i < 100; i++) { c.submarine.update(dt); c.submarine.draw(cam); } best = Math.min(best, (performance.now() - t) / 100); } check('script a frame under 0.1 ms', best < 0.1, `${best.toFixed(3)} ms`);
}
// ---- a whole fight, flown by a stand-in in the first jet: the missiles first, then what can be hit of the boat
function duel(level, dice) {
  let n = dice; Math.random = () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const g = fight(), c = g.combat, f = g.flight, inp = { ...still }, v = new THREE.Vector3(), w = new THREE.Vector3(); c.setLevel(level); c.player.invuln = 0; f.pos.y = 1200; c.player.pos.copy(f.pos);
  const F = c.spawnSubmarine({ radio: false, target: { x: f.pos.x + 14000, z: f.pos.z - 8000 } }); let out = false, aim = null;
  while (F.phase !== 'falling' && F.busy && g.now < 900) {
    const W = c.enemies.filter(e => e.alive && e.kind === 'winged').sort((a, b) => a.dist - b.dist)[0];
    if (!aim?.alive || (W && aim.fort && W.dist < 5000)) { const L = F.parts, D = L.filter(e => e.fort.kind === 'door'); aim = W && (W.dist < 5000 || !L.length) ? W : (D.length ? D : L)[0] ?? null; if (aim) { c.target = aim; c.lock = 0; c.locked = false; c.picked = true; } }
    if (aim) v.copy(aim.pos).addScaledVector(aim.vel, Math.min(1.5, aim.dist / 1050)); else v.copy(F.pos).setY(700); v.sub(f.pos); const d = v.length();
    if (d < (aim?.fort ? 480 : 160)) out = true; else if (d > 2600 || (out && aim && !aim.fort && d > 500)) out = false;
    if (out) { w.copy(v).setY(0).normalize().negate(); v.copy(w).multiplyScalar(1000); v.y = 900 - f.pos.y; }
    const ex = Math.atan2(v.dot(f.right), v.dot(f.forward)), ey = Math.asin(Math.max(-1, Math.min(1, v.dot(f.up) / v.length())));
    inp.x = Math.max(-1, Math.min(1, ex * 3)); inp.y = Math.max(-1, Math.min(1, ey * 3)); inp.boost = d > 2000 ? 1 : 0; inp.gun = !!aim && !out && d < 1100 && Math.hypot(ex, ey) < 0.05;
    if (f.pos.y + f.forward.y * f.speed * 2.6 < 60) { inp.y = 1; inp.x = Math.max(-1, Math.min(1, f.right.y * 3)); }
    if (c.locked && !out && d < 4200) c.fireMissile();
    f.update(dt, c.player.dead ? still : inp); if (f.shift.lengthSq() > 0) c.shift(f.shift); c.update(dt, inp, g.now); g.now += dt;
  }
  return { won: F.phase === 'falling', time: g.now, ups: g.count('sub:up'), fired: g.count('sub:fire'), through: g.count('winged:hit'), losses: c.player.losses, crashes: g.count('crash') };
}
for (const level of process.argv[2] ? [process.argv[2]] : ['easy', 'normal', 'hard']) {
  const R = [7, 14, 21].map(k => duel(level, k)), mean = R.reduce((a, r) => a + r.time, 0) / R.length, mmss = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  for (const r of R) console.log(`     ${level}: ${r.won ? 'won' : 'not won'} in ${mmss(r.time)}, up ${r.ups} times, ${r.fired} missiles sent, ${r.through} got through, shot down ${r.losses}, ${r.crashes} collisions`);
  check(`${level}: a stand-in in the first jet sinks it in under seven minutes`, R.every(r => r.won) && mean < 420, mmss(mean));
}
console.log(`submarine: ${passed} passed, ${fails} failed`); process.exit(fails ? 1 : 0);
