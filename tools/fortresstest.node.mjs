// The Nightwharf in plain Node: its shape (sizes, holes, the way through between its engines), its parts in the real
// fight, and whole fights flown by a stand-in pilot in the first jet, timed.
//   node tools/fortresstest.node.mjs [easy|normal|hard] [flights]
import * as THREE from 'three';
import { Flight } from '../src/flight.js';
import { Combat, PLAYER_TARGET, MSL } from '../src/combat.js';
import * as S from '../src/fortress-shape.js';
import { FORT, FORT_PARTS, EVERY } from '../src/fortress.js';

const dt = 1 / 60, levels = process.argv[2] ? [process.argv[2]] : ['easy', 'normal', 'hard'], flights = +(process.argv[3] ?? 4);
let fails = 0, passed = 0;
const check = (name, ok, extra = '') => { if (ok) passed++; else fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
function seed(n) { Math.random = () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false };
const count = g => g.index.count / 3, _p = new THREE.Vector3(), _q = new THREE.Vector3();

// ---------------------------------------------------------------- the shape
{
  const near = [0, 1].map(h => S.buildFortressHull(h)), far = [0, 1].map(h => S.buildFortressHull(h, true));
  const pieces = 6 * count(S.buildFortressPiece('house')) + 6 * count(S.buildFortressPiece('barrels')) + count(S.buildFortressPiece('dish')) + 2 * count(S.buildFortressPiece('leaf'));
  const n = near.reduce((a, g) => a + count(g), 0) + pieces, f = far.reduce((a, g) => a + count(g), 0);
  check('triangles: near', n <= S.TOP_TRIANGLES, `${n} of ${S.TOP_TRIANGLES}`); check('triangles: far', f <= 1500, `${f}`);
  const box = new THREE.Box3(), fb = new THREE.Box3();
  for (const g of near) { g.computeBoundingBox(); box.union(g.boundingBox); } for (const g of far) { g.computeBoundingBox(); fb.union(g.boundingBox); }
  const span = box.max.x - box.min.x;
  check('150 to 220 m across', span >= 150 && span <= 220, `${span.toFixed(1)} m`);
  check('the far shape is as wide and as long as the near one', Math.abs(fb.max.x - box.max.x) < 2 && Math.abs(fb.min.z - box.min.z) < 3 && Math.abs(fb.max.z - box.max.z) < 4);
  for (const g of [...near, ...far, ...['house', 'barrels', 'dish', 'leaf'].map(S.buildFortressPiece)]) if (![...g.attributes.position.array].every(Number.isFinite) || ![...g.attributes.normal.array].every(Number.isFinite)) check('no broken numbers in the shape', false);
  // the two halves meet at the break and neither crosses it by more than the wing's trailing edge
  near[1].computeBoundingBox(); check('the stern half starts at the break', near[1].boundingBox.min.z > S.BREAK - 1, near[1].boundingBox.min.z.toFixed(1));
  // what stops a round is where the skin is: most corners are within a couple of metres of `solid` (masts, blowers and launcher covers stand proud of it: they stop nothing)
  let on = 0, all = 0;
  for (const g of near) { const p = g.attributes.position; for (let i = 0; i < p.count; i += 7) { all++; if (S.solid(p.getX(i), p.getY(i), p.getZ(i), 2.2)) on++; } }
  check('the solid outline follows the shape', on / all > 0.85, `${(100 * on / all).toFixed(1)}% of its corners`);
  // the ways through: a jet with seven metres clear all round flies between every pair of engines, and between the fins
  const E = S.PARTS.filter(p => p.kind === 'engine').map(p => p.at).sort((a, b) => a[0] - b[0]), gaps = [];
  const clear = (x, y, r) => { for (let z = -110; z <= 110; z += 2) for (let a = 0; a < 6.28; a += 0.5) if (S.solid(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.45, z, 0)) return false; return true; };
  for (let i = 0; i < E.length - 1; i++) { const x = i === 2 ? null : (E[i][0] + E[i + 1][0]) / 2; if (x !== null) gaps.push(clear(x, E[i][1] - 1, 8)); }
  gaps.push(clear(-24, -11, 7), clear(24, -11, 7));
  check('a jet can fly between any two engines, and between the hull and the inner ones', gaps.every(Boolean), gaps.join(' '));
  let fins = true; for (let z = 40; z <= 95; z += 2) for (const dx of [-4, 0, 4]) if (S.solid(dx, 21, z, 1)) fins = false;
  check('and between the fins, under the plane that joins them', fins);
  for (const [name, p] of [['the hull', [0, 0, 0]], ['the wing', [50, S.PARTS[3].at[1] - 3.4, 6]], ['an engine', E[4]], ['the tower', [6.5, 20, -12]], ['a fin', [13.5, 21, 70]], ['the keel', [0, -13, -10]]]) check(`${name} is solid`, S.solid(...p, 0), p.map(v => v.toFixed(1)).join(','));
  for (const [name, p] of [['open air beside the tower', [-8, 20, -12]], ['open air under the wing', [54, -14, 6]], ['open air over the deck', [0, 14, -40]]]) check(name, !S.solid(...p, 0));
}

// ---------------------------------------------------------------- the fight
function fight(level = 'normal', dice = 1) {
  seed(dice);
  const flight = new Flight({ pitch: 0 }), world = { noise: null, cloudAt: () => 0, cloudBetween: () => 0 };
  const jet = { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() }, combat = new Combat({ jet, world, flight }), news = [];
  combat.onEvent = (name, a, b) => { if (/^fortress|kill|crash|launch|clear|wave/.test(name)) news.push({ name, a: name === 'launch' ? a.mine : a, b, t: g.now }); };
  combat.setEnabled(false); combat.setLevel(level); combat.reset();
  const g = { flight, combat, news, now: 0, step(input = still) { flight.update(dt, combat.player.dead ? still : input); if (flight.shift.lengthSq() > 0) combat.shift(flight.shift); combat.update(dt, input, g.now); g.now += dt; }, count: name => news.filter(n => n.name === name).length };
  return g;
}
{
  const g = fight(), c = g.combat, F = c.fortress;
  check('there is room for its parts and none is up', c.enemies.filter(e => e.own === F).length === FORT_PARTS && !F.up && c.sites.length === 0);
  const f = c.spawnFortress({ x: g.flight.pos.x, z: g.flight.pos.z - 6000, y: 2500, heading: 90 });
  check('spawnFortress gives the ship, flying', f === F && f.up && f.phase === 'armoured' && f.parts.length === FORT_PARTS - 1 && f.health === 1, `${f.parts.length} parts`);
  check('its parts are not counted as jets, ships or ground sites', c.alive === 0 && c.shipsAlive === 0 && c.sitesAlive === 0);
  c.spawnSites([{ kind: 'gun', x: 0, z: 0 }]); check('and a ground site never takes the place of one', f.parts.length === FORT_PARTS - 1 && c.sitesAlive === 1);
  c.player.invuln = 1e9;
  const at = f.pos.clone(); for (let i = 0; i < 600; i++) g.step();
  check('it flies the way it points', f.pos.x < at.x - 600 && Math.abs(f.pos.y - 2500) < 200, `${(at.x - f.pos.x).toFixed(0)} m in 10 s`);
  const e = f.parts[0]; _p.fromArray(e.fort.at).applyMatrix4(f.body); check('its parts go with it', _p.distanceTo(e.pos) < 0.01);
  { const rel = e.pos.clone().sub(g.flight.pos), v = new THREE.Vector3(-65536, 0, 65536); g.flight.pos.add(v); c.shift(v); check('the world wrapped round: it comes along', e.pos.clone().sub(g.flight.pos).distanceTo(rel) < 0.02 && f.pos.distanceTo(g.flight.pos) < 20000); }
  // engines lost: slower, leaning
  const top = f.speed; for (const x of f.slots) if (x.alive && x.fort.kind === 'engine' && x.fort.at[0] < 0) c._hitEnemy(x, 9999);
  for (let i = 0; i < 1500; i++) g.step();
  check('three engines gone on one side: slower, and it leans', f.speed < top * 0.75 && Math.abs(f.bank) > 0.05, `${top.toFixed(0)} to ${f.speed.toFixed(0)} m/s, ${(f.bank * 57.3).toFixed(1)} degrees`);
  check('each part sends fortress:part', g.count('fortress:part') === 3 && news(g, 'fortress:part').at(-1).a.left === 3);
  // the core
  const core = f.slots[S.CORE];
  check('the core is shut', !core.alive && f.phase === 'armoured');
  for (const x of f.slots) if (f.phase === 'armoured' && x.alive && x.fort.kind !== 'engine') c._hitEnemy(x, 9999);
  check('enough gone: the core opens', f.phase === 'open' && core.alive && f.parts.length > 1, `${FORT_PARTS - 1 - (f.parts.length - 1)} parts gone`);
  c._hitEnemy(core, 9999);
  check('the core gone: it breaks up, and nothing on it can be shot at', f.phase === 'falling' && !c.enemies.some(x => x.fort && x.alive));
  let low = 1e9, apart = 0, secs = 0; while (f.busy && secs < 60) { g.step(); secs += dt; low = Math.min(low, f.pos.y); apart = Math.max(apart, f.world([0, 0, S.BREAK - 1], _p, 0).distanceTo(f.world([0, 0, S.BREAK + 1], _q, 1))); }
  check('it falls to the sea in two halves in about twenty seconds, then is gone', secs > 17 && secs < 24 && low < 20 && apart > 60 && f.phase === 'none', `${secs.toFixed(1)} s, ${apart.toFixed(0)} m apart`);
  check('fortress:down once, one kill for it', g.count('fortress:down') === 1 && c.player.kills === 1);
}
{
  // its turrets keep to their arcs, and nothing it fires starts inside it
  const g = fight(), c = g.combat, f = c.spawnFortress({ x: 0, z: 0, y: 2500, heading: 0, route: [{ x: 0, z: -40000 }] });
  const seen = side => { g.flight.pos.set(f.pos.x + 900, f.pos.y + side * 700, f.pos.z); c.player.invuln = 0; c.player.damage = 0; for (let i = 0; i < 90; i++) { c.player.damage = 0; c.now = g.now; c.player.vel.set(0, 0, 0); f.update(dt); g.now += dt; g.flight.pos.set(f.pos.x + 900, f.pos.y + side * 700, f.pos.z); } return f.slots.filter(e => e.alive && e.see).map(e => e.fort.up); };
  const over = seen(1), under = seen(-1);
  check('from above only the turrets on top can reach the jet, from below only those underneath', over.length > 0 && under.length > 0 && over.every(u => u === 1) && under.every(u => u === -1), `${over.length} above, ${under.length} below`);
  // into it, and between its engines
  const fly = (x, y) => { c.reset(); const s = c.spawnFortress({ x: 0, z: 0, y: 2500, heading: 0, route: [{ x: 0, z: -40000 }], speed: 0 }); for (const e of s.slots) e.alive = false; let hurt = 0; c.player.damage = 0; c.player.dead = false; c.player.invuln = 0;
    for (let z = 160; z > -160; z -= 5) { g.flight.pos.set(x, y, z).applyMatrix4(s.body); s._touch(); hurt = Math.max(hurt, c.player.damage); } return hurt; };
  check('flying into the hull ends the jet', fly(0, 0) >= 100); check('flying between two engines costs nothing', fly(54.5, -11) === 0 && fly(-24, -11) === 0 && fly(84, -11) === 0, `${fly(54.5, -11)} ${fly(-24, -11)} ${fly(84, -11)}`);
}
{
  const g = fight(), c = g.combat; c.setEnabled(true); c.wave = EVERY - 1; c.waveTimer = 0; g.step();
  check(`wave ${EVERY} of free flight is the Nightwharf`, c.fortress.up && c.alive === 0 && news(g, 'fortress').length === 1 && news(g, 'wave').length === 0);
  c.reset(); check('reset clears it away', !c.fortress.busy && !c.enemies.some(e => e.alive));
}
{
  // a wingman ordered to attack a part goes for it, and a kill of its own is its own
  const g = fight('normal', 5), c = g.combat; c.spawnFriends(1, {}); const F = c.spawnFortress({ x: g.flight.pos.x, z: g.flight.pos.z - 5000, y: g.flight.pos.y + 100, heading: 0, speed: 200 }), e = F.slots[1];
  c.player.invuln = 1e9; c.target = e; c.picked = true; c.order('attack');
  let hit = 0, inside = 0; for (let i = 0; i < 60 * 150 && e.alive; i++) { g.step(); if (e.hp < e.maxHp) hit++; const f = c.friends[0]; if (f.alive) { _p.copy(f.pos).applyMatrix4(F.inv); if (S.solid(_p.x, _p.y, _p.z, -0.5)) inside++; } }
  check('a wingman ordered onto a turret takes it out, and does not live inside the ship', !e.alive && c.friends[0].kills === 1 && inside < 20, `${g.now.toFixed(0)} s, ${inside} frames inside, ${c.friends[0].kills} kills`);
}
function news(g, name) { return g.news.filter(n => n.name === name); }

// ---------------------------------------------------------------- a whole fight, flown
function duel(level, dice) {
  const g = fight(level, dice), c = g.combat, f = g.flight, inp = { ...still }, v = new THREE.Vector3(), w = new THREE.Vector3(), F = c.spawnFortress();
  let out = false, opened = 0, lost = 0, aim = null;
  const T = { shots: 0, gun: 0 };
  while (F.up && g.now < 900) {
    // the pilot: runs in at one part, missiles when locked and the gun when close, breaks off up and away, comes back
    if (!aim?.alive) aim = null;
    if (!aim || (out && Math.random() < 0.002)) { const L = F.parts; aim = F.phase === 'open' ? F.slots[S.CORE] : L[(Math.random() * L.length) | 0]; c.target = aim; c.lock = 0; c.locked = false; c.picked = true; }
    v.copy(aim.pos).addScaledVector(F.vel, Math.min(1.2, aim.dist / 1050)).sub(f.pos);
    const d = v.length();
    if (d < 420) out = true; else if (d > 3000) out = false;
    if (out) { w.copy(v).setY(0).normalize().negate(); v.copy(w).multiplyScalar(1000); v.y = (F.pos.y + 500 - f.pos.y); }
    const ex = Math.atan2(v.dot(f.right), v.dot(f.forward)), ey = Math.asin(Math.max(-1, Math.min(1, v.dot(f.up) / v.length())));
    inp.x = Math.max(-1, Math.min(1, ex * 3)); inp.y = Math.max(-1, Math.min(1, ey * 3)); inp.boost = d > 2000 ? 1 : 0; inp.gun = !out && d < 1050 && Math.hypot(ex, ey) < 0.05;
    if (F.pos.distanceTo(f.pos) < 260 && !out) { out = true; inp.y = 1; }
    if (f.pos.y < 600 && f.forward.y < 0.1) { inp.y = 1; inp.x = 0; }
    if (c.locked && !out && d < 4200) c.fireMissile();
    if (c.inbound > 0 && c.player.flares > 0) for (const m of c.missiles) if (m.alive && m.target === PLAYER_TARGET && m.pos.distanceTo(f.pos) < 1100) { c.flare(); break; }
    g.step(inp); c.emit; if (!opened && F.phase === 'open') opened = g.now;
  }
  return { won: F.phase === 'falling', time: g.now, opened, losses: c.player.losses, crashes: news(g, 'crash').length, theirs: news(g, 'launch').filter(n => !n.a).length, ammo: c.player.ammo, left: F.parts.length };
}
const mmss = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
for (const level of levels) {
  const R = []; for (let k = 1; k <= flights; k++) R.push(duel(level, k * 7));
  for (const r of R) console.log(`     ${level}: ${r.won ? 'won' : 'not won'} in ${mmss(r.time)} (core open at ${mmss(r.opened)}), shot down ${r.losses}, ${r.crashes} collisions, ${r.theirs} missiles at the pilot, ${r.ammo} missiles left, ${r.left} parts left`);
  const mean = R.reduce((a, r) => a + r.time, 0) / R.length;
  if (level === 'normal') check('a stand-in in the first jet brings it down in four to seven minutes', R.every(r => r.won) && mean > 240 && mean < 420, mmss(mean)); else check(`${level}: it can be brought down`, R.every(r => r.won) && mean < 660, mmss(mean));
}
console.log(`fortress: ${passed} passed, ${fails} failed`);
process.exit(fails ? 1 : 0);
