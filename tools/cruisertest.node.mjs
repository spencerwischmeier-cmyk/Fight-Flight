// The Ironwake in plain Node: its shape, its parts in the real fight, how it sails and how it goes down.
//   node tools/cruisertest.node.mjs
import * as THREE from 'three';
import { Flight } from '../src/flight.js';
import { Combat, PLAYER_TARGET } from '../src/combat.js';
import * as S from '../src/cruiser-shape.js';
import { CRUISER_PARTS, WAVE, KINDS } from '../src/cruiser.js';

const dt = 1 / 60, still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false }, tri = g => g.index.count / 3; let fails = 0, passed = 0;
const check = (name, ok, extra = '') => { if (ok) passed++; else fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
{
  const near = S.buildCruiserHull(), far = S.buildCruiserHull(true), P = Object.fromEntries(['house', 'barrels', 'dish', 'leaf'].map(k => [k, S.buildCruiserPiece(k)])), all = [near, far, ...Object.values(P)];
  const n = tri(near) + 3 * tri(P.house) + 3 * tri(P.barrels) + tri(P.dish) + 2 * tri(P.leaf);
  check('triangles', n <= 12000 && tri(far) <= 800, `${n} near, ${tri(far)} far and ${3 * tri(P.house) + 3 * tri(P.barrels)} in its turrets`);
  check('no broken numbers', all.every(g => [...g.attributes.position.array, ...g.attributes.normal.array].every(Number.isFinite)));
  near.computeBoundingBox(); far.computeBoundingBox(); const b = near.boundingBox;
  check('300 m long, 38 m across, its mast near 70 m', Math.abs(b.max.z - b.min.z - 300) < 6 && b.max.x < 21 && b.max.y > 60 && b.max.y < 72, `${(b.max.z - b.min.z).toFixed(0)} x ${(b.max.x * 2).toFixed(0)} x ${b.max.y.toFixed(0)}`);
  check('the far shape is as long', Math.abs(far.boundingBox.min.z - b.min.z) < 3 && Math.abs(far.boundingBox.max.z - b.max.z) < 3);
  let on = 0, count = 0; { const p = near.attributes.position; for (let i = 0; i < p.count; i += 5) if (p.getY(i) > 0) { count++; if (S.solid(p.getX(i), p.getY(i), p.getZ(i), 2.2)) on++; } }
  check('the solid outline follows the shape', on / count > 0.8, `${(100 * on / count).toFixed(0)}%`);
  check('open air over the foredeck and between tower and funnels', !S.solid(0, 30, -90) && !S.solid(0, 30, 8) && S.solid(0, 30, -20) && S.solid(6.6, 40, 34) && !S.solid(0, 30, 95));
}
function fight() {
  const flight = new Flight({ pitch: 0 }), jet = { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() }, combat = new Combat({ jet, world: { noise: null, cloudAt: () => 0, cloudBetween: () => 0 }, flight }), news = [], g = { flight, combat, news, now: 0 };
  combat.onEvent = (name, a, b) => { if (/^cruiser|^fortress|kill|crash|launch|clear|wave/.test(name)) news.push({ name, a, b, mine: a?.mine, t: g.now }); }; combat.setEnabled(false); combat.setLevel('normal'); combat.reset(); combat.player.invuln = 1e9;
  g.step = (n = 1) => { for (let i = 0; i < n; i++) { flight.update(dt, still); if (flight.shift.lengthSq() > 0) combat.shift(flight.shift); combat.update(dt, still, g.now); g.now += dt; } }; g.count = n => news.filter(q => q.name === n).length;
  return g;
}
{
  const g = fight(), c = g.combat, B = c.cruiser, cam = new THREE.PerspectiveCamera();
  check('there is room for its parts, and the Nightwharf keeps its own', c.enemies.filter(e => e.own === B).length === CRUISER_PARTS && c.fortress.slots.every(e => e.own === c.fortress) && !B.up);
  const s = c.spawnCruiser({ x: g.flight.pos.x, z: g.flight.pos.z - 6000, heading: 90 });
  check('spawnCruiser gives the ship, afloat', s === B && s.up && s.pos.y === 0 && s.parts.length === CRUISER_PARTS - 1 && g.count('cruiser') === 1 && g.count('fortress') === 0, `${s.parts.length} parts`);
  check('nothing of it is counted as a jet, a ship or a site', c.alive === 0 && c.shipsAlive === 0 && c.sitesAlive === 0);
  const x = s.pos.x; g.step(600); check('it sails the way it points and stays on the water', s.pos.x < x - 100 && Math.abs(s.pos.y) < 1.5, `${(x - s.pos.x).toFixed(0)} m in ten seconds`);
  { const rel = s.pos.clone().sub(g.flight.pos), v = new THREE.Vector3(65536, 0, 0); g.flight.pos.add(v); c.shift(v); check('the world wrapped round: it comes along', s.pos.clone().sub(g.flight.pos).distanceTo(rel) < 0.02); }
  // a turret follows a jet low on its beam, and fires
  c.player.invuln = 0; let shots = 0; const foe = c._foeRound; c._foeRound = function (...a) { shots++; return foe.apply(this, a); };
  for (let i = 0; i < 500; i++) { g.flight.pos.set(s.pos.x + 200, 160, s.pos.z + 1200 - i); c.player.damage = 0; c.player.dead = false; c.player.pos.copy(g.flight.pos); c.update(dt, still, g.now); g.now += dt; }
  check('its turrets come round and fire', shots > 5 && s.slots.some(e => e.laid), `${shots} rounds`); c._foeRound = foe; c.player.invuln = 1e9; c.player.dead = false;
  s.draw(cam); check('it is drawn in six calls or fewer', s.meshes.filter(m => m.visible).length <= 7, `${s.meshes.filter(m => m.visible).length}`);
  { // from astern the tower stands between the two forward turrets and the jet, as Sundial says
    const P = c.player.pos.clone(), at = s.world([0, 200, 1500], new THREE.Vector3()); for (let i = 0; i < 200; i++) { s.world([0, 200, 1500], at); c.player.pos.copy(at); g.flight.pos.copy(at); g.flight.heading = s.heading; g.flight.pitch = 0; g.flight._sync(); c.player.dead = false; c.player.invuln = 0; c.player.damage = 0; c.update(dt, still, g.now); g.now += dt; }
    check('from astern only one turret can see the jet', s.slots.filter(e => e.fort.kind === 'turret' && e.see).map(e => e.fort.tag).join() === '3', s.slots.filter(e => e.see).map(e => e.fort.kind + e.fort.tag).join(' ')); c.player.pos.copy(P); g.flight.pos.copy(P); c.player.invuln = 1e9; c.player.dead = false; }
  // a round into its side stops there
  const t = { prev: s.world([60, 8, 0], new THREE.Vector3()), pos: s.world([0, 8, 0], new THREE.Vector3()), fat: 1 }; check('a round into its side stops there', !!s.stops(t));
  const v = s.speed, engine = s.slots.find(e => e.fort.kind === 'engine'); c._hitEnemy(engine, 9999); g.step(1500);
  check('its engine room gone: it loses way and leans', s.speed < v * 0.4 && Math.abs(s.list) > 0.005, `${v.toFixed(0)} to ${s.speed.toFixed(1)} m/s`);
  for (const e of s.slots) if (s.phase === 'armoured' && e.alive) c._hitEnemy(e, 9999);
  const core = s.slots[S.CORE]; check('five points gone: the magazine opens', s.phase === 'open' && core.alive && g.count('cruiser:phase') === 2, `${s.parts.length} parts left`);
  g.step(120); c._hitEnemy(core, 9999); check('and with that it is going down', s.phase === 'falling' && !s.parts.length);
  let sane = true, low = 0; for (let i = 0; i < 26 * 60; i++) { g.step(); s.draw(cam); if (s.busy) low = Math.min(low, s.pos.y); if (![s.pos.x, s.pos.y, s.bank].every(Number.isFinite)) sane = false; }
  check('it rolls, goes under and is gone: cruiser:down once', sane && low < -50 && !s.busy && g.count('cruiser:down') === 1, `${low.toFixed(0)} m`);
  check('its points', c.player.score >= KINDS.core.score + 1000, String(c.player.score));
  c.spawnCruiser({}); check('sent with no place it is on the water ahead', s.up && s.pos.distanceTo(g.flight.pos) > 4000); c.reset(); check('cleared away with the rest', !s.busy && s.slots.every(e => !e.alive));
}
{ // free flight: its own wave
  const g = fight(), c = g.combat; c.setEnabled(true); c.wave = WAVE - 1; c.waveTimer = 0.1; g.step(20);
  check(`it is wave ${WAVE} in free flight, by itself`, c.cruiser.up && !c.fortress.busy && c.alive === 0 && c.wave === WAVE); g.step(300); check('and no other wave comes while it is afloat', c.wave === WAVE && c.alive === 0);
  let best = 1e9; const cam = new THREE.PerspectiveCamera(); for (let b = 0; b < 20; b++) { const t = performance.now(); for (let i = 0; i < 100; i++) { c.cruiser.update(dt); c.cruiser.draw(cam); } best = Math.min(best, (performance.now() - t) / 100); } check('script a frame under 0.1 ms', best < 0.1, `${best.toFixed(3)} ms`);
}
// ---- a whole fight, flown by a stand-in pilot in the first jet: runs in at one part, missiles when locked, the gun when close, off and up, and back
function duel(level, dice) {
  let n = dice; Math.random = () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const g = fight(), c = g.combat, f = g.flight, inp = { ...still }, v = new THREE.Vector3(), w = new THREE.Vector3(); c.setLevel(level); c.player.invuln = 0; f.pos.y = 1200; c.player.pos.copy(f.pos);
  const F = c.spawnCruiser({ radio: false }); let out = false, opened = 0, aim = null;
  while (F.up && g.now < 900) {
    if (!aim?.alive) { const L = F.parts; aim = F.phase === 'open' ? F.slots[S.CORE] : L[(Math.random() * L.length) | 0]; c.target = aim; c.lock = 0; c.locked = false; c.picked = true; }
    v.copy(aim.pos).addScaledVector(F.vel, Math.min(1.2, aim.dist / 1050)).sub(f.pos); const d = v.length();
    if (d < 480) out = true; else if (d > 3000) out = false;
    if (out) { w.copy(v).setY(0).normalize().negate(); v.copy(w).multiplyScalar(1000); v.y = 900 - f.pos.y; }
    const ex = Math.atan2(v.dot(f.right), v.dot(f.forward)), ey = Math.asin(Math.max(-1, Math.min(1, v.dot(f.up) / v.length())));
    inp.x = Math.max(-1, Math.min(1, ex * 3)); inp.y = Math.max(-1, Math.min(1, ey * 3)); inp.boost = d > 2000 ? 1 : 0; inp.gun = !out && d < 1100 && Math.hypot(ex, ey) < 0.05;
    if (f.pos.y + f.forward.y * f.speed * 2.6 < 90) { inp.y = 1; inp.x = Math.max(-1, Math.min(1, f.right.y * 3)); }
    if (c.locked && !out && d < 4200) c.fireMissile();
    if (c.inbound > 0 && c.player.flares > 0) for (const m of c.missiles) if (m.alive && m.target === PLAYER_TARGET && m.pos.distanceTo(f.pos) < 1100) { c.flare(); break; }
    f.update(dt, c.player.dead ? still : inp); if (f.shift.lengthSq() > 0) c.shift(f.shift); c.update(dt, inp, g.now); g.now += dt; if (!opened && F.phase === 'open') opened = g.now;
  }
  return { won: F.phase === 'falling', time: g.now, opened, losses: c.player.losses, crashes: g.count('crash'), theirs: g.news.filter(q => q.name === 'launch' && !q.mine).length };
}
for (const level of process.argv[2] ? [process.argv[2]] : ['easy', 'normal', 'hard']) {
  const R = [7, 14, 21].map(k => duel(level, k)), mean = R.reduce((a, r) => a + r.time, 0) / R.length, mmss = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  for (const r of R) console.log(`     ${level}: ${r.won ? 'won' : 'not won'} in ${mmss(r.time)} (open at ${mmss(r.opened)}), shot down ${r.losses}, ${r.crashes} collisions, ${r.theirs} missiles at the pilot`);
  check(`${level}: a stand-in in the first jet sinks it in under seven minutes`, R.every(r => r.won) && mean < 420, mmss(mean));
}
console.log(`cruiser: ${passed} passed, ${fails} failed`); process.exit(fails ? 1 : 0);
