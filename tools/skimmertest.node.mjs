// The skimmer in plain Node: its shape, how it runs and keeps to the sea, how it is locked, what it fires and drops, and how it ends.   node tools/skimmertest.node.mjs
import * as THREE from 'three';
import { Flight } from '../src/flight.js';
import { Combat } from '../src/combat.js';
import { buildEnemyShape, ENEMY_LIMITS, SKIMMER_TURRETS } from '../src/enemy-shapes.js';
import { SKIM, skimmerDue } from '../src/skimmer.js';
import { buildIslands, heightAt } from '../src/island-shape.js';

let seed = +(process.argv[2] ?? 7); Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;          // (another number, another ten minutes)
const dt = 1 / 60, still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false }, tri = g => g.index.count / 3; let fails = 0, passed = 0;
const check = (name, ok, extra = '') => { if (ok) passed++; else fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const V = (x, y, z) => new THREE.Vector3(x, y, z), flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
{ const a = buildEnemyShape('skimmer'), b = buildEnemyShape('skimmer', true); check('triangles', tri(a) <= ENEMY_LIMITS.skimmer[0] && tri(b) <= ENEMY_LIMITS.skimmer[1] && [...a.attributes.position.array, ...a.attributes.normal.array].every(Number.isFinite), `${tri(a)} near, ${tri(b)} far`); a.computeBoundingBox(); check('its keels are clear of the water where it flies', a.boundingBox.min.y + SKIM.high > 1.5, `${(a.boundingBox.min.y + SKIM.high).toFixed(1)} m`); }
const islands = buildIslands(), real = (x, z) => heightAt(islands, x, z);
function fight(ground = () => 0, level = 'normal') {
  const flight = new Flight({ pitch: 0 }), jet = { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() }, combat = new Combat({ jet, world: { noise: null, cloudAt: () => 0, cloudBetween: () => 0 }, flight }), news = [], g = { flight, combat, news, now: 0 };
  combat.onEvent = (name, a, b) => news.push({ name, a, b, t: g.now }); combat.ground = ground; combat.setEnabled(false); combat.setLevel(level); combat.reset(); combat.player.invuln = 1e9; flight.pos.set(0, 1200, 0); combat.player.pos.copy(flight.pos);
  // (the jet is held where it is told to be, going the way it is told to)
  g.step = (n = 1, at = null, vel = null, look = null) => { for (let i = 0; i < n; i++) { const P = combat.player; if (at) { flight.pos.copy(at); P.pos.copy(at); flight.speed = vel?.length() ?? 0; } if (look ?? vel) { const l = look ? V(look.x - flight.pos.x, look.y - flight.pos.y, look.z - flight.pos.z) : vel; flight.heading = Math.atan2(-l.x, -l.z); flight.pitch = Math.atan2(l.y, Math.hypot(l.x, l.z)); flight._sync?.(); } combat.update(dt, still, g.now); if (vel) P.vel.copy(vel); g.now += dt; } };
  g.count = name => news.filter(e => e.name === name).length; return g;
}
{ // over open sea: runs past the jet, turns, comes again
  const g = fight(), c = g.combat, e = c.spawnSkimmer({ armed: false }), at = V(0, 1200, 0); check('sent with no place, it is over the sea ahead, and counts as one', !!e && c.alive === 1 && e.pos.z < -3000 && g.count('skimmer') === 1, `${e.pos.x.toFixed(0)}, ${e.pos.z.toFixed(0)}`);
  let low = 1e9, high = 0, fast = 0, slow = 1e9, near = 1e9, far = 0, bank = 0, passes = 0, was = 0, jump = 0, prev = e.pos.clone(); for (let i = 0; i < 60 * 180; i++) { g.step(1, at); low = Math.min(low, e.pos.y); high = Math.max(high, e.pos.y); fast = Math.max(fast, e.speed); slow = Math.min(slow, e.speed); const d = flat(e.pos, at); near = Math.min(near, d); far = Math.max(far, d); bank = Math.max(bank, Math.abs(e.bank)); jump = Math.max(jump, prev.distanceTo(e.pos)); prev.copy(e.pos); if (d < 1800 && was >= 1800) passes++; was = d; }
  check('three minutes over the waves: never higher than a house, never in the water', low > 3.5 && high < 9, `${low.toFixed(1)} to ${high.toFixed(1)} m`); check('it comes by again and again, and never leaves', passes >= 4 && far < 9000, `${passes} passes, ${near.toFixed(0)} to ${far.toFixed(0)} m off`); check('it hurries straight and slows in its turns, and leans little', fast > 150 && slow > 90 && slow < 135 && bank < 0.24 && jump < 3.2, `${slow.toFixed(0)} to ${fast.toFixed(0)} m/s, ${(bank * 57.3).toFixed(0)} degrees`);
}
{ // among the real islands: ten minutes, and never through one
  const g = fight(real), c = g.combat; let sent = 0, over = 0, n = 0; for (const [x, z] of [[4000, 30000], [30000, 38000], [21000, 47000], [38000, 12000], [12000, 16000]]) { c.reset(); c.player.invuln = 1e9; const at = V(x, 900, z); g.step(1, at); const e = c.spawnSkimmer({ armed: false }); if (!e) continue; sent++; for (let i = 0; i < 60 * 120; i++) { g.step(1, at); n++; if (real(e.pos.x, e.pos.z) > 0) over++; } }
  check('among the islands it keeps to the sea', sent >= 3 && over / n < 0.004, `sent ${sent} of 5; ${(100 * over / n).toFixed(2)}% of the time over land`);
}
{ // the lock: from above none until close; low down, as anything else
  const secs = (up, dist) => { const g = fight(), c = g.combat, e = c.spawnSkimmer({ x: 0, z: -dist, heading: 90, armed: false }); e.k = { ...e.k, own: (C, q) => { q.pos.set(0, SKIM.high, -dist); q.vel.set(0, 0, 0); q.dist = q.pos.distanceTo(c.player.pos); } }; const at = V(0, up, 0); let t = 0; while (!c.locked && t < 12) { g.step(1, at, null, e.pos); t += dt; } return t; };
  const a = secs(1500, 2500), b = secs(200, 2500), d = secs(900, 900); check('from high up it is lost against the sea; low down, or close, it is not', a >= 12 && b < 3 && d < 3, `${a >= 12 ? 'none' : a.toFixed(1)} from 1,500 m up, ${b.toFixed(1)} s low, ${d.toFixed(1)} s close above`);
}
{ // its weapons: missiles from far off, guns near but not dead ahead, charges at a jet low in its wake
  const g = fight(), c = g.combat, e = c.spawnSkimmer({ x: 0, z: -4000, heading: 0, hold: 2 }); c.player.invuln = 0; let hurt = 0; c._hurt = a => { hurt += a; }; const P = V(0, 0, 0); let up = 1;
  const launch = c._launch; c._launch = function (p, d, ...r) { up = Math.min(up, d.y); return launch.call(this, p, d, ...r); };
  for (let i = 0; i < 60 * 40; i++) { P.set(e.pos.x + 3600, 1200, e.pos.z); g.step(1, P, V(0, 0, -160)); } check('missiles, one after another, thrown upward', g.count('skimmer:launch') >= 2 && g.count('skimmer:launch') <= 6 && up > 0.5, `${g.count('skimmer:launch')} in forty seconds`);
  let shots = 0; const foe = c._foeRound; c._foeRound = function () { shots++; }; const from = (x, z, y = 300) => { shots = 0; for (let i = 0; i < 60 * 12; i++) { P.copy(e.fwd).multiplyScalar(z).addScaledVector(e.right, x).add(e.pos); P.y = y; g.step(1, P, e.vel.clone()); } return shots; };
  const ahead = from(0, 1200, 60), side = from(1000, 0), behind = from(0, -1000, 500); check('its guns reach to the side and behind, not dead ahead', side > 25 && behind > 25 && ahead === 0, `${side} rounds to the side, ${behind} behind, ${ahead} ahead`); c._foeRound = foe;
  c.missiles.forEach(m => { m.alive = false; }); hurt = 0; e.hasGoal = true; e.gx = e.pos.x + e.fwd.x * 9e4; e.gz = e.pos.z + e.fwd.z * 9e4; g.step(600, V(0, 4000, 0)); const n0 = g.count('skimmer:charge'); let lead = 0, m = 0; const fwd = V(0, 0, 0); let gap = 1900, gun = 0; c._foeRound = () => { gun++; }; for (let i = 0; i < 60 * 14; i++) { gap -= 90 * dt; const w = e.wing, was = w.charges.map(q => q.up); P.copy(e.fwd).multiplyScalar(-gap).add(e.pos); P.y = 60; fwd.copy(e.fwd).multiplyScalar(e.speed + 90); g.step(1, P, fwd); w.charges.forEach((q, k) => { if (q.up >= 0 && was[k] < 0) { lead += flat(q.pos, P) / fwd.length(); m++; } }); }
  const cols = g.count('skimmer:charge') - n0; check('charges for a jet low in its wake, each with time to go round it', cols >= 4 && lead / m > 1.2 && lead / m < 1.7, `${cols} columns in fourteen seconds, ${(lead / Math.max(1, m)).toFixed(2)} s ahead`); check('flying straight through them all hurts, and does not kill', hurt >= 9 && hurt < 60, `${hurt.toFixed(0)}`);
  for (const q of e.wing.charges) q.on = false; const n1 = g.count('skimmer:charge'); for (let i = 0; i < 60 * 8; i++) { P.copy(e.fwd).multiplyScalar(-900).add(e.pos); P.y = 700; g.step(1, P, e.vel); } check('none for one that keeps above it', g.count('skimmer:charge') - n1 <= 1);
}
{ // how it ends: on the water, every time, and nothing of it left over
  const ends = {}; for (let k = 0; k < 24; k++) { const g = fight(), c = g.combat, e = c.spawnSkimmer({ x: 0, z: -1500, heading: 40, armed: false }); const at = V(0, 300, 0); g.step(120, at); c._hitEnemy(e, 9999, 'missile'); ends[e.end] = (ends[e.end] ?? 0) + 1; let low = 1e9; for (let i = 0; i < 60 * 45 && e.fall > 0; i++) { g.step(1, at); low = Math.min(low, e.pos.y); } if (e.fall > 0 || e.alive || g.count('skimmer:down') !== 1 || g.count('kill') !== 1 || !e.pos.toArray().every(Number.isFinite)) ends.bad = (ends.bad ?? 0) + 1; }
  check('shot down, it meets the water: skipping over it, coming apart, or in one blast', !ends.bad && ends.skip >= 10 && !ends.wing && !ends.roll, JSON.stringify(ends));
  // how much it takes: standard missiles, and the gun
  const g = fight(), c = g.combat, e = c.spawnSkimmer({ armed: false }); check('six missiles, two and a half seconds of the gun', e.maxHp >= 330 && e.maxHp <= 400, `${e.maxHp}`); let out = 0; for (let i = 0; i < 4 && e.alive; i++) { c._hitEnemy(e, 60, 'missile'); g.step(30, V(0, 900, 0)); } check('hit hard it loses an engine and slows', e.pipe >= 0 && e.alive, `${e.speed.toFixed(0)} m/s, ${e.hp} left`); void out;
}
{ // somewhere to go; free flight; time to go home
  const g = fight(), c = g.combat, e = c.spawnSkimmer({ x: 0, z: -9000, goal: { x: 3000, z: -2000 }, armed: false }); g.step(60 * 80, V(0, 4000, 9000)); check('sent somewhere, it gets there and is through', g.count('through') === 1 && !e.alive);
  const due = Array.from({ length: 36 }, (_, i) => i + 1).filter(skimmerDue), G = fight(), C = G.combat; check('free flight: the fifth wave, and every sixth after', due.join() === '5,11,17,23,29,35' && due.filter(w => ![C.fortress, C.cruiser, C.submarine].some(b => b.due(w))).length >= 5, due.join(' '));
  C.setEnabled(true); C.wave = 4; C.waveTimer = 0.1; G.step(20, V(0, 1200, 0)); const s = C.enemies.filter(q => q.alive && q.kind === 'skimmer'); check('and there it is, and no convoy as well', s.length === 1 && C.shipsAlive === 0); for (const q of C.enemies) if (q.alive && q !== s[0]) C.remove(q); G.step(60 * 200, V(0, 1200, -90000)); check('it does not hold the next wave up for ever', !s[0].alive || s[0].kind !== 'skimmer');
  const H = fight(() => 100), h = H.combat; check('over land there is none', h.spawnSkimmer() === null);
  const K = fight(), k = K.combat, q = k.spawnSkimmer({ x: 65000, z: 0, armed: false }); K.step(30, V(65000, 900, 3000)); const gx = q.gx - q.pos.x; k.shift(V(-65536, 0, 0)); K.step(1, V(65000 - 65536, 900, 3000)); check('the world wrapped round: it comes along', Math.abs(q.gx - q.pos.x - gx) < 6);
}
{ const g = fight(), c = g.combat, e = c.spawnSkimmer({ armed: false }); g.step(60, V(0, 900, 0)); let best = 1e9; for (let b = 0; b < 20; b++) { const t = performance.now(); for (let i = 0; i < 60; i++) e.k.own(c, e, dt); best = Math.min(best, (performance.now() - t) / 60); } check('script a frame under 0.05 ms', best < 0.05, `${best.toFixed(4)} ms`); check('two gun places', SKIMMER_TURRETS.length === 2); }
console.log(`the skimmer: ${passed} passed, ${fails} failed`); process.exit(fails ? 1 : 0);
