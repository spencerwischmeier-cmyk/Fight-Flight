// Mission 10, Nightwharf: the hunt for the flying fortress, flown in plain Node with the real fight, the real jet, the
// real ship and the real mission wiring behind a stand-in page.
// usage: node tools/missiontentest.node.mjs [level, default normal] [flights, default 2] [show: a line every five seconds]
import * as THREE from 'three';
import { Flight } from '../src/flight.js';
import { Combat, PLAYER_TARGET } from '../src/combat.js';
import { MISSIONS } from '../src/mission-data.js';
import { score, clock, wrap } from '../src/mission-logic.js';
import { buildIslands, heightAt, landBetween } from '../src/island-shape.js';

const el = () => ({ hidden: false, textContent: '', style: {}, dataset: {}, classList: { toggle() {}, add() {}, remove() {} }, firstChild: { textContent: '' }, lastChild: { textContent: '' }, children: [], firstElementChild: null,
  addEventListener(type, fn) { (this.heard ??= {})[type] = fn; }, append() {}, focus() {}, setAttribute() {}, closest() { return el(); }, querySelector() { return null; }, querySelectorAll() { return []; } });
const els = new Map();
globalThis.document = { getElementById: id => els.get(id) ?? (els.set(id, el()), els.get(id)), querySelector: () => el(), createElement: () => el() };
const { game, emit, on } = await import('../src/game.js');
const { install } = await import('../src/missions.js');

const dt = 1 / 60, level = ['easy', 'normal', 'hard'].includes(process.argv[2]) ? process.argv[2] : 'normal', flights = +(process.argv[3] ?? 2), show = process.argv[4] === 'show';
let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
function seed(n) { Math.random = () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false };

const flight = new Flight({ pitch: 0 });
// the storm's deck, as a plain slab from 950 to 1,700 m: enough for what hides behind it
const deck = (a, b) => { const lo = Math.min(a.y, b.y), hi = Math.max(a.y, b.y), t = Math.max(0, Math.min(hi, 1700) - Math.max(lo, 950)); return hi - lo < 1 ? (lo > 950 && lo < 1700 ? 9 : 0) : t / (hi - lo) * Math.hypot(a.x - b.x, hi - lo, a.z - b.z) / 220; };
const world = { noise: null, cloudAt: () => 0, cloudBetween: deck, reset: false };
const combat = new Combat({ jet: { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() }, world, flight });
combat.onEvent = (name, a, b, c) => emit(name, a, b, c);
combat.setEnabled(false); combat.setLevel(level);
const kept = new Map([['missions', JSON.stringify(Object.fromEntries(MISSIONS.map(m => [m.id, { cleared: true, rank: 'C', score: 1 }])))]]);
const isles = buildIslands(), G = (x, z) => heightAt(isles, x, z), said = [], toasts = [], ended = [], skies = [];
Object.assign(game, {
  scenery: { islands: isles.map(s => ({ name: s.name, x: s.x, z: s.z })), base: { x: 36900, z: 27700, height: 30, heading: 0, island: 'Harrow' }, setSky(s) { skies.push(s); return true; }, prepareSky() {}, heightAt: G },
  flight, combat, world, rig: {}, ui: { start: el() }, params: new URLSearchParams(''), started: false,
  store: { get: (k, d) => kept.get(k) ?? d, set: (k, v) => kept.set(k, v) },
  toast(t) { toasts.push(t); }, sound: { say(key) { said.push(key); return true; }, sting() {}, setScene() {}, setMood() {}, beep() {}, click() {}, play() {}, radio: { queue: [] } },
  arsenal: { get level() { return combat.level.id; }, kinds: ['fighter', 'ace', 'heavy', 'drone'] },
  begin(opts) { game.started = true; combat.reset(); combat.enabled = false; emit('begin', opts); },
  end() { if (!game.started) return; game.started = false; combat.reset(); emit('end'); },
});
combat.toast = t => toasts.push(t);
install();
combat.ground = G; combat.landBetween = (a, b) => landBetween(isles, a, b); flight.ground = G;
on('mission:end', r => ended.push(r));

const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), v = new THREE.Vector3(), w = new THREE.Vector3(), inp = { ...still };
function toward(p) {
  const f = flight;
  v.set(p.x - f.pos.x, p.y - f.pos.y, p.z - f.pos.z);
  const d = v.length(), ex = Math.atan2(v.dot(f.right), v.dot(f.forward)), ey = Math.asin(clamp(v.dot(f.up) / Math.max(d, 1), -1, 1));
  inp.x = clamp(ex * 3, -1, 1); inp.y = clamp(ey * 3, -1, 1);
  return { d, ex, ey };
}
// The pilot: jets inside five kilometres first; else the part of the ship the mission wants; missiles on a lock, the gun
// close in, away at 450 m and round again. `lazy` seconds between missiles and half the stick: somebody's first try.
let out = false, aim = null, shot = 0;
export function hunter(lazy = 0) {
  const c = combat, f = flight, F = c.fortress, run = game.missions.run, ph = run.mission.phases[Math.max(0, run.phase)], type = ph.objective.type;
  inp.x = inp.y = inp.boost = inp.brake = 0; inp.gun = false;
  const G0 = game.missions.goal, mk = game.missions.marks[0] ?? (ph.to ? { x: G0.x + ph.to.x, z: G0.z + ph.to.z } : null), hunt = game.missions.hunt;
  let jet = null;
  for (const e of c.enemies) if (e.alive && !e.site && !e.ship && (!jet || e.pos.distanceTo(f.pos) < jet.pos.distanceTo(f.pos))) jet = e;
  if (jet && jet.pos.distanceTo(f.pos) > 5000 && F.up) jet = null;
  if (hunt.state === 'falling') { toward({ x: f.pos.x + (f.pos.x - F.pos.x), y: Math.max(f.pos.y, 700), z: f.pos.z + (f.pos.z - F.pos.z) }); inp.boost = 1; aim = null; }
  else if (jet || F.up) {
    const kinds = ph.objective.kinds ?? (type === 'core' ? ['core'] : ['turret', 'launcher']);
    if (jet) aim = jet;
    else if (!aim?.alive || !aim.fort || (out && Math.random() < 0.002) || !kinds.includes(aim.fort.kind)) { const L = F.parts.filter(e => kinds.includes(e.fort.kind)); aim = L[(Math.random() * L.length) | 0] ?? F.parts[0]; }
    if (c.target !== aim) { c.target = aim; c.lock = 0; c.locked = false; c.picked = true; }
    w.copy(aim.pos).addScaledVector(aim.vel, Math.min(1.2, aim.pos.distanceTo(f.pos) / 1050));
    const a = toward(w), d = a.d;
    if (!aim.fort) { out = false; if (d < 900 && Math.abs(a.ex) > 0.6) inp.brake = 1; }
    else if (d < 450) out = true; else if (d > +(process.env.BACK ?? 1800)) out = false;          // (he turns back as soon as there is room to: a boss' parts lock from 2,600 m, so further off he can do nothing. BACK=2600: as until round 34)
    if (F.up && F.pos.y < 940 && aim.fort) {       // (under the storm he turns flat, below the cloud, not up into it)
      const go = Math.atan2(-(w.x - f.pos.x), -(w.z - f.pos.z)) + (out ? Math.PI : 0), hd = Math.atan2(-f.forward.x, -f.forward.z), turn = Math.atan2(Math.sin(go - hd), Math.cos(go - hd));
      if (out || Math.abs(turn) > 0.6) { const b = hd + clamp(turn, -0.8, 0.8); toward({ x: f.pos.x - Math.sin(b) * 1500, y: clamp(F.pos.y + 110, 500, 850), z: f.pos.z - Math.cos(b) * 1500 }); }
    } else if (out) toward({ x: f.pos.x - v.x, y: F.pos.y + (F.pos.y < 900 ? 130 : 500), z: f.pos.z - v.z });
    inp.boost = d > 2200 ? 1 : 0; inp.gun = !out && d < 1050 && Math.hypot(a.ex, a.ey) < 0.05;
    if (c.locked && !out && c.now - shot > lazy) { shot = c.now; c.fireMissile(); }
    if (F.up && F.pos.distanceTo(f.pos) < 260 && !out) { out = true; inp.y = 1; }
  } else if (mk) { const a = toward({ x: f.pos.x + wrap(mk.x - f.pos.x), y: ph.to ? 1500 : 2300, z: f.pos.z + wrap(mk.z - f.pos.z) }); inp.boost = Math.abs(a.ex) < 0.4 ? 1 : 0; }
  if (lazy) { inp.x *= 0.55; inp.y *= 0.55; }
  const low = f.pos.y - G(f.pos.x + f.forward.x * 900, f.pos.z + f.forward.z * 900);
  if (low + f.forward.y * f.speed * 2.6 < 240) { toward({ x: f.pos.x + f.forward.x * 900, y: f.pos.y + 700, z: f.pos.z + f.forward.z * 900 }); inp.boost = 0; }       // (heading for the water: nothing else matters)
  if (c.inbound > 0 && c.player.flares > 0) for (const m of c.missiles) if (m.alive && m.target === PLAYER_TARGET && m.pos.distanceTo(f.pos) < 1100) { c.flare(); break; }
}

const M10 = MISSIONS.find(m => m.id === 'nightwharf');
function fly(dice, { lazy = 0, from = null, idle = false, until = null, limit = 1500, flash = 0, each = null } = {}) {
  seed(dice); said.length = toasts.length = 0; out = false; aim = null; shot = -99;
  if (!game.missions.start(M10.id, from)) return null;
  const c = combat, f = flight, run = game.missions.run, parts = [];
  let now = 0, was = -1;
  while (!run.over && now < limit) {
    if (idle) { c.player.invuln = 60; Object.assign(inp, still); } else hunter(lazy);
    f.update(dt, c.player.dead ? still : inp);
    if (f.shift.lengthSq() > 0) c.shift(f.shift);
    c.update(dt, inp, now); now += dt;
    if (flash && Math.abs(now - flash) < dt / 2) emit('lightning', { distance: 5000 });
    if (run.phase !== was) { was = run.phase; parts.push(Math.round(now)); }
    if (show && Math.round(now * 60) % 300 === 0) console.log(`  ${Math.round(now)} s part ${run.phase + 1} ${game.missions.hunt.state} dist ${Math.round(game.missions.hunt.facts.dist)} jet ${Math.round(f.pos.y)} m, ship ${Math.round(c.fortress.pos.y)} m, dmg ${c.player.damage} lost ${c.player.losses} alive ${c.alive} ${els.get('ob-goal').textContent} ${els.get('ob-count').textContent}`);
    emit('tick', dt, inp, now);
    each?.(run, now);
    if (until?.(run, now)) break;
  }
  const r = run.result ?? run.abandon(), s = score(M10, r), rk = ended.at(-1);
  game.end();
  const last = ended.at(-1);
  return { won: r.won, why: r.why, time: r.time, total: s.total, rows: s.rows, rank: r.won ? last.rank : null, losses: r.losses, damage: Math.round(r.damage), kills: r.kills, parts, shot: r.parts, friends: r.friendParts, checkpoint: r.checkpoint, said: [...said], toasts: [...toasts], phase: r.phase };
}
const line = r => `${r.won ? 'won ' + r.rank : 'lost: ' + r.why} ${r.total}, ${clock(r.time)}, parts begun at ${r.parts.map(t => clock(t)).join(' ')}, shot down ${r.losses}, damage ${r.damage}, ${r.kills} jets, ${r.shot} pieces, ${r.friends} by the wingman`;

{
  const R = []; for (let k = 1; k <= flights; k++) { const r = fly(k * 7); R.push(r); console.log('     sharp:', line(r)); }
  check(`the sharp stand-in brings it down and gets home (${level})`, R.filter(r => r.won).length * 2 > R.length);
  const r = R.find(x => x.won);
  if (r) {
    check('it is the seven parts in their order, and the sky changes on the way home', r.parts.length === 7 && skies.at(-1) === 'dawn' && skies.includes('storm'), skies.join(' '));
    check('Sundial, the captain and the wingman are heard', ['m10Echo', 'w10Two', 'm10Guns', 'm10Engines', 'm10Sink', 'e10Down', 'm10Light', 'w10Home', 'm10Win'].every(k => r.said.includes(k)), r.said.filter(k => /10/.test(k)).join(' '));
    check('the table adds up', Math.abs(r.rows.reduce((n, x) => n + x[2], 0) - r.total) < 2, JSON.stringify(r.rows));
  }
  const Z = []; for (let k = 1; k <= flights; k++) { const z = fly(k * 13, { lazy: 6 }); Z.push(z); console.log('     slow: ', line(z)); }
}
{
  // a flash shows the ship; left alone nothing is lost and nothing won; a checkpoint puts the ship back as it was
  const r = fly(3, { flash: 6, until: (run, now) => now > 7 });
  check('a flash near it shows where it is', r.toasts.some(t => /lightning/.test(t)) && r.said.includes('m10Flash'));
  const idle = fly(4, { idle: true, limit: 200 });
  check('left alone, the ship flies on and nothing ends', idle.why === 'quit' && idle.phase <= 1 && idle.losses === 0, JSON.stringify([idle.why, idle.phase]));
  // Hand the flight on to the engines, lose it there, and take it up again
  let gone = null, tag = null;
  const lost = fly(5, { each: run => { const F = combat.fortress; if (run.phase === 1 && F.up) for (const e of F.slots) if (e.alive && run.phase === 1 && ['turret', 'launcher'].includes(e.fort.kind) && game.missions.hunt.gone.turret + game.missions.hunt.gone.launcher < 4) combat._hitEnemy(e, 9999); if (run.phase === 2 && run.st?.time > 3) { gone = F.slots.filter(e => e.fort.kind !== 'core').map(e => e.alive); combat.player.losses = 9; } } });
  check('lost at the engines, the checkpoint is there', lost.why === 'down' && lost.checkpoint?.phase === 2 && lost.checkpoint.keep.fort.gone.turret === 4, JSON.stringify(lost.checkpoint?.keep.fort?.gone));
  let back = null;
  const again = fly(6, { from: lost.checkpoint, each: (run, now) => { if (!back && now > 2.4) back = { alive: combat.fortress.slots.filter(e => e.fort.kind !== 'core').map(e => e.alive), dist: combat.fortress.dist, phase: run.phase, up: combat.fortress.up, high: flight.pos.y }; } });
  console.log('     from the checkpoint:', line(again));
  check('taken up again: the same pieces are gone, five kilometres off, and it can be won (an A at best)', back.up && back.phase === 2 && back.dist > 3500 && back.dist < 6500 && JSON.stringify(back.alive) === JSON.stringify(gone) && again.won && again.rank !== 'S', JSON.stringify({ ...back, alive: 0 }));
}
console.log(fails ? `FAILED ${fails}` : 'all passed');
process.exit(fails ? 1 : 0);
