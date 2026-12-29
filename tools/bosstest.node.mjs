// The stage of the bosses (src/boss.js) and the Long Night (src/airship.js) in plain Node: is the bar what is left of it, do the steps fall by themselves, does the great blow warn, can it always be got away
// from, does it take what docs/BOSSES.md says of him who stays, is the ship whole to the eye and to a missile, can she be brought down, and is everything given back when she is gone?
// usage: node tools/bosstest.node.mjs
import * as THREE from 'three';
import { Flight } from '../src/flight.js';
import { Combat } from '../src/combat.js';
import { game, emit } from '../src/game.js';
import { stage, stepLeft, BOSSES } from '../src/boss.js';
import * as A from '../src/airship-shape.js';
import { FALLS } from '../src/airship.js';
let fails = 0, n = 0; const check = (name, ok, extra = '') => { n++; if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : extra); };
const still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, gun: false, highG: false, level: true };

function seed(n) { Math.random = () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function fight(level, dice) {
  seed(dice); const flight = new Flight({ pitch: 0 }), world = { noise: null, cloudAt: () => 0, cloudBetween: () => 0 }, jet = { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() }, combat = new Combat({ jet, world, flight }); combat.setEnabled(false); combat.setLevel(level); combat.reset(); combat.player.invuln = 1e9;
  const g = { flight, combat, now: 0, step(input) { flight.update(1 / 60, input); if (flight.shift.lengthSq() > 0) combat.shift(flight.shift); combat.update(1 / 60, input, g.now); g.now += 1 / 60; } }; return g;
}
// ---- her shape
{
  const near = A.buildAirship(false), far = A.buildAirship(true), bones = A.buildBones(); near.computeBoundingBox(); const b = near.boundingBox;
  check('620 m long, and more than a hundred high with her keel', Math.abs(b.max.z - b.min.z - 620) < 8 && b.max.y - b.min.y > 180, JSON.stringify(b)); check('under 45,000 triangles near by, ribs and all, and few from far off', (near.index.count + bones.index.count) / 3 < 40000 && far.index.count / 3 < 2000, `${near.index.count / 3} ${far.index.count / 3}`);
  let nan = 0; for (const g of [near, far, bones]) for (const k of ['position', 'normal', 'color']) for (const v of g.attributes[k].array) if (!Number.isFinite(v)) nan++; check('no broken numbers in it', nan === 0, String(nan));
  check('seventeen parts, her heart the last', A.PARTS.length === 17 && A.PARTS[A.CORE].kind === 'core' && A.PARTS.filter(p => p.kind === 'engine').length === 6 && A.PARTS.filter(p => ['turret', 'launcher', 'radar'].includes(p.kind)).length >= 8);
  check('solid where she is, open where she is not', A.solid(0, 0, 0) && A.solid(0, -75, -150) && A.solid(...A.PARTS[10].at) && !A.solid(0, 90, 0) && !A.solid(85, 20, -40) && !A.solid(0, -100, 0) && !A.solid(60, -72, 40));
}
// ---- the stage on the Nightwharf
const step = (g, s, f = () => {}) => { for (let i = 0; i < s * 60; i++) { g.step(still); emit('tick', 1 / 60, still, g.now); f(i / 60); } };
{
  const g = fight('normal', 5), c = g.combat, F = c.spawnFortress({ calm: true, radio: false, opens: Infinity }); game.combat = c; game.flight = g.flight; step(g, 0.2);
  check('the stage sees it by itself', stage.on && stage.F === F && stage.steps === 3 && stage.health > 0.99, `${stage.on} ${stage.health}`);
  const e = F.slots[0], was = stage.health; e.hp *= 0.5; check('every hit moves the bar', stage.health < was);
  for (const i of [0, 1, 6, 9]) F.lose(F.slots[i], 'gun'); step(g, 0.1); check('four guns gone: the first step has fallen, and time is slow for a breath', stage.now === 1 && stage.slow < 0.5, `${stage.now} ${stage.slow}`); step(g, 1.5); check('  and itself again', stage.slow === 1);
  for (const i of [10, 11, 12]) F.lose(F.slots[i], 'gun'); step(g, 0.1); check('three engines: the second', stage.now === 2); F.unfold(); F.slots[16].hp *= 0.5; check('its heart is the last third of the bar', Math.abs(stage.health - 1 / 6) < 0.02, String(stage.health));
  F.lose(F.slots[16], 'gun'); step(g, 0.1); check('its fall is known', stage.falling > 0); step(g, 22); check('and the stage is empty when it is down', !stage.on && !stage.filming);
  c.reset(); stage.clear();
}
// ---- the great blows: who stays is hit once for 60 to 80, who does what he is told is not hit at all
for (const [name, spawn, bear, away] of [['the Nightwharf\'s gun', c => c.spawnFortress({ calm: true, radio: false, x: 0, y: 2300, z: -6000, heading: 0 }), 20, 'side'], ['the Long Night\'s broadside', c => c.spawnLongNight({ calm: true, radio: false, x: 0, y: 2300, z: -6000, heading: 0 }), 85, 'up']]) for (const flee of [false, true]) {
  const g = fight('normal', 9), c = g.combat, f = g.flight, P = c.player; game.combat = c; game.flight = f; const F = spawn(c); step(g, 0.1); const T = stage.T.blow, y0 = F.pos.y + (T.kind === 'side' ? T.from[1] : 0);
  const at = (d, up, turn = 0) => { const h = F.heading + (bear + turn) * Math.PI / 180; f.pos.set(F.pos.x - Math.sin(h) * d, y0 + up, F.pos.z - Math.cos(h) * d); f.path?.copy?.(f.forward); P.pos.copy(f.pos); P.vel.set(0, 0, 0); };
  at(1800, 0); F.hush = 99; P.damage = 0; P.invuln = 0; stage.peace = 0; const ok = stage.blow(); check(`${name} begins`, ok && stage.b.wait > 3.3); const wait = stage.b.wait; let t = 0, most = 0, fixed = 99, done = 0;
  while (stage.b && t < 14) { const went = Math.max(0, t - (away === 'side' ? wait - T.fix + 0.25 : 1)) * (away === 'side' ? 260 : 190); if (flee && away === 'up') at(1800, went); else if (flee) at(1800, 0, went / 1800 * 57.3); else at(1800, 0); for (const m of c.missiles) if (m.alive) c._end(m); for (const b of c.flak) b.t = 0; for (const r of c.tracers.items) r.alive = false; stage.tick(1 / 60); F.update(1 / 60); c.now += 1 / 60; g.now += 1 / 60; t += 1 / 60; if (stage.b?.fixed) fixed = Math.min(fixed, t); most = Math.max(most, P.damage); done = t; }
  check(flee ? '  who does as he is told is not touched (with 260 or 190 m a second across it, a second after the warning)' : '  who stays loses 60 to 80', flee ? most === 0 : most >= 55 && most <= 82, `${most} after ${done.toFixed(1)} s`); check('  after it there is a gap', stage.gap > 5 && F.hush > 5, `${stage.gap} ${F.hush}`);
  stage.clear(); c.reset();
}
// ---- the Long Night, flown
{
  const g = fight('normal', 3), c = g.combat, lent = c.fortress; game.combat = c; game.flight = g.flight; const F = c.spawnLongNight({ calm: true, radio: false, x: 2000, y: 2700, z: -9000 }), news = [];
  check('she takes the Nightwharf\'s place', c.fortress === F && c.longnight === F && F.up && F.slots.every(e => e.own === F)); const say = (k, a) => news.push([k, a]); const real = c.emit; c.emit = (k, a, b, d) => { say(k, a); return real.call(c, k, a, b, d); };
  step(g, 4); const y = F.pos.y; for (let i = 10; i < 13; i++) F.lose(F.slots[i], 'missile'); step(g, 20); check('with three engines gone she comes lower', F.pos.y < y - 100, `${y} ${F.pos.y}`); F.unfold(); step(g, 3); check('her skin tears open and she is lit from inside', F.look.skin.value.z > 0.9 && F.look.skin.value.y > 0.3);
  const core = F.slots[16]; F.lose(core, 'missile'); let t = 0; while (F.busy && t < 60) { step(g, 0.1); t += 0.1; } check(`she burns from bow to stern and is on the sea after ${FALLS} s, and lies there`, Math.abs(t - FALLS) < 1 && F.hulk && F.pos.y < 60, `${t} ${F.pos.y}`);
  check('news under her own name', ['longnight:part', 'longnight:phase', 'longnight:down'].every(k => news.some(n => n[0] === k))); c.reset(); check('and the Nightwharf has its place again', c.fortress === lent && lent.slots.every(e => e.own === lent), String(c.fortress === lent));
}
// ---- the film of its coming: nothing hits him, no missile is left in the air, it can be left after two seconds and not before, and the second time it is short
{
  const g = fight('normal', 4), c = g.combat; game.combat = c; game.flight = g.flight; game.rig = { knock() {}, hit() {}, feel: 1, mode: 'chase' }; game.started = true; const cls = new Set(); globalThis.document = { body: { classList: { add: k => cls.add(k), remove: k => cls.delete(k), toggle: (k, v) => (v ? cls.add(k) : cls.delete(k)) } }, getElementById: () => null };
  const F = c.spawnFortress({ calm: false, radio: false }); c._launch(g.flight.pos.clone().add(new THREE.Vector3(900, 0, 0)), new THREE.Vector3(-1, 0, 0), 300, c.playerTarget, false); c.player.invuln = 0; stage.seen.clear(); const store = {}; game.store = { get: (k, d) => store[k] ?? d, set: (k, v) => { store[k] = v; } };
  stage.raise({ id: 'nightwharf', F, film: true }); check('the film begins, and the air is empty', stage.filming && cls.has('bossfilm') && !c.missiles.some(m => m.alive)); const h0 = g.flight.heading; let hurt = 0, i = 0;
  for (; i < 60 && stage.filming; i++) { c.update(1 / 60, still, g.now); stage.tick(1 / 60); g.now += 1 / 60; } stage.skip(); check('in the first two seconds nobody leaves it', stage.filming); for (; i < 150; i++) { c.update(1 / 60, still, g.now); stage.tick(1 / 60); g.now += 1 / 60; hurt = Math.max(hurt, c.player.damage); } check('nothing hits him meanwhile', hurt === 0 && c.player.invuln > 0); stage.skip(); check('then any button ends it, and he has two seconds of peace', !stage.filming && stage.peace > 1.5 && c.player.invuln > 1.5 && !cls.has('bossfilm'));
  check('his aircraft has come round toward it', g.flight.heading !== h0); stage.raise({ id: 'nightwharf', F, film: true }); check('the second time it is three seconds and a bit', stage.film?.all === 3.4, String(stage.film?.all)); c.target = null; const sound = F.slots.reduce((n, e) => n + (e.alive ? e.hp : 0), 0); let t = 0; while (stage.filming && t < 12) { c.update(1 / 60, still, g.now); stage.tick(1 / 60); g.now += 1 / 60; t += 1 / 60; } check('  and ends by itself', Math.abs(t - 3.4) < 0.1, String(t)); check('  his gun has not gone off by itself at what he was shown', F.slots.reduce((n, e) => n + (e.alive ? e.hp : 0), 0) === sound); check('  and a part the step is about is chosen', c.target?.own === F && stage.about(c.target), c.target?.kind);
  { stage.eyeAt = g.flight.pos.clone(); const f = g.flight, on = F.pos.clone().addScaledVector(f.right, 40), off = F.pos.clone().addScaledVector(f.right, 900), back = f.pos.clone().addScaledVector(f.forward, -500); check('  nothing is drawn over its body, and all beside it is', stage.over(on) && !stage.over(off) && !stage.over(back)); }
  { const k = stage.shareFrom(g.flight, 844 / 390), to = new THREE.Vector3().subVectors(F.pos, g.flight.pos).normalize().dot(g.flight.forward); check('  and hands him over right in front of it: more than a third of the width, over a thousand metres off, his nose on it, clear of its parts, and flying: over 380 knots', k > 0.33 && F.dist > 1000 && g.flight.speed * 1.944 > 380 && to > 0.97 && F.slots.every(e => !e.alive || e.pos.distanceTo(g.flight.pos) > 150), `${k.toFixed(2)} ${to.toFixed(2)} ${F.dist.toFixed(0)} m`); console.log(`     ${F.dist.toFixed(0)} m from its middle, ${(100 * k).toFixed(0)} % of the width; upright ${(100 * stage.shareFrom(g.flight, 390 / 844)).toFixed(0)}, from the seat ${(100 * stage.shareFrom(g.flight, 844 / 390, true)).toFixed(0)}`); let hit = false; for (let i = 0; i < 300; i++) { const inp = stage.eased({ ...still }); g.flight.update(1 / 60, inp); c.update(1 / 60, inp, g.now); stage.tick(1 / 60); g.now += 1 / 60; const v = g.flight.pos.clone().applyMatrix4(F.inv); if (F.S.solid(v.x, v.y, v.z, 0)) hit = true; } check('  with his hands off the stick he does not fly into it', !hit); }
  stage.clear(); { const cam = new THREE.PerspectiveCamera(50, 2, 1, 1e5), eye = new THREE.Vector3(100, 200, 300), at = new THREE.Vector3(0, 0, 0); check('a look at something that is no boss', stage.glimpse({ s: 2, eye, at }) && stage.filming && !stage.on); stage.tick(1 / 60); stage.camera(cam, 1 / 60); check('  the eye stands there', cam.position.distanceTo(eye) < 0.01 && c.player.invuln > 0); let q = 0; while (stage.filming && q < 9) { stage.tick(1 / 60); q += 1 / 60; } check('  and it ends by itself', Math.abs(q - 2) < 0.1, String(q)); }
  stage.clear(); check('nothing of it is left on the page', !cls.size); c.reset(); delete globalThis.document;
}
check('every boss has a name, a way in and a blow with a word on how to get away', Object.values(BOSSES).every(b => b.name && b.film.length && b.short.length && b.blow.word && b.steps.length === 3)); void stepLeft; void THREE;
console.log(`boss: ${n - fails} passed, ${fails} failed`); process.exit(fails ? 1 : 0);
