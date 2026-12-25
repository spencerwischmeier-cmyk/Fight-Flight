// The two sea missions among the extras, flown in plain Node with the real fight, jet, ship and mission wiring behind a stand-in
// page: Heavy Weather (the Ironwake in the storm) and Long Arms (the submarine and her winged missiles).
// usage: node tools/missionextratest.node.mjs [level, default normal] [flights, default 2] [show]
import * as THREE from 'three';
import { Flight } from '../src/flight.js';
import { Combat, PLAYER_TARGET } from '../src/combat.js';
import { MISSIONS } from '../src/mission-data.js';
import { EXTRAS } from '../src/mission-needle.js';
import { score, clock, wrap } from '../src/mission-logic.js';
import { buildIslands, heightAt, landBetween } from '../src/island-shape.js';
import { seaPilots } from './missionpilots.mjs';

const el = () => ({ hidden: false, textContent: '', style: {}, dataset: {}, classList: { toggle() {}, add() {}, remove() {} }, firstChild: { textContent: '' }, lastChild: { textContent: '' }, children: [], firstElementChild: null,
  addEventListener(type, fn) { (this.heard ??= {})[type] = fn; }, append() {}, focus() {}, setAttribute() {}, closest() { return el(); }, querySelector() { return null; }, querySelectorAll() { return []; } });
const els = new Map();
globalThis.document = { getElementById: id => els.get(id) ?? (els.set(id, el()), els.get(id)), querySelector: () => el(), createElement: () => el() };
const { game, emit, on } = await import('../src/game.js');
const { install } = await import('../src/missions.js');

const dt = 1 / 60, level = ['easy', 'normal', 'hard'].includes(process.argv[2]) ? process.argv[2] : 'normal', flights = +(process.argv[3] ?? 2), show = process.argv.includes('show');
let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : extra); };
function seed(n) { Math.random = () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false };

const flight = new Flight({ pitch: 0 });
// the weather: a plain slab of cloud from 950 to 1,700 m while it storms, there from six tenths of the way through a change (src/sky-change.js)
const slab = (a, b) => { const lo = Math.min(a.y, b.y), hi = Math.max(a.y, b.y), t = Math.max(0, Math.min(hi, 1700) - Math.max(lo, 950)); return hi - lo < 1 ? (lo > 950 && lo < 1700 ? 9 : 0) : t / (hi - lo) * Math.hypot(a.x - b.x, hi - lo, a.z - b.z) / 60; };
let sky = null, turned = null, clockT = 0;
const world = { noise: null, cloudAt: () => 0, cloudBetween: (a, b) => (turned && clockT > turned.at + turned.s * 0.6 ? turned.name : sky) === 'storm' ? slab(a, b) : 0, reset: false };
const combat = new Combat({ jet: { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() }, world, flight });
combat.onEvent = (name, a, b, c) => emit(name, a, b, c);
combat.setEnabled(false); combat.setLevel(level);
const kept = new Map([['missions', JSON.stringify(Object.fromEntries(MISSIONS.map(m => [m.id, { cleared: true, rank: 'C', score: 1 }])))]]);
const isles = buildIslands(), G = (x, z) => heightAt(isles, x, z), said = [], toasts = [], ended = [], skies = [], moods = [];
Object.assign(game, {
  scenery: { islands: isles.map(s => ({ name: s.name, x: s.x, z: s.z })), base: { x: 36900, z: 27700, height: 30, heading: 0, island: 'Harrow' }, setSky(s) { sky = s; turned = null; skies.push(s); return true; }, changeSky(name, s) { turned = { name, s, at: clockT }; skies.push(`${name} over ${s}`); return true; }, prepareSky() {}, heightAt: G },
  flight, combat, world, rig: {}, ui: { start: el() }, params: new URLSearchParams(''), started: false,
  store: { get: (k, d) => kept.get(k) ?? d, set: (k, v) => kept.set(k, v) },
  toast(t) { toasts.push(t); }, sound: { say(key) { said.push(key); return true; }, sting() {}, setScene() {}, setMood(m) { moods.push(m); }, beep() {}, click() {}, play() {}, radio: { queue: [] } },
  arsenal: { get level() { return combat.level.id; }, kinds: ['fighter', 'ace', 'heavy', 'drone'] },
  begin(opts) { game.started = true; combat.reset(); combat.enabled = false; emit('begin', opts); },
  end() { if (!game.started) return; game.started = false; combat.reset(); emit('end'); },
});
combat.toast = t => toasts.push(t);
install();
combat.ground = G; combat.landBetween = (a, b) => landBetween(isles, a, b); flight.ground = G;
on('mission:end', r => ended.push(r));

const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), v = new THREE.Vector3(), inp = { ...still };
function toward(p) {
  const f = flight;
  v.set(p.x - f.pos.x, p.y - f.pos.y, p.z - f.pos.z);
  const d = v.length(), ex = Math.atan2(v.dot(f.right), v.dot(f.forward)), ey = Math.asin(clamp(v.dot(f.up) / Math.max(d, 1), -1, 1));
  inp.x = clamp(ex * 3, -1, 1); inp.y = clamp(ey * 3, -1, 1);
  return { d, ex, ey };
}
const SKILLS = { sharp: { stick: 1, wait: 0 }, slow: { stick: 0.6, wait: 5 } };
let skill = SKILLS.sharp, shot = -99;
const pilots = seaPilots({ game, combat, flight, inp, toward, skill: () => skill, fire: () => { if (combat.now - shot >= skill.wait) { shot = combat.now; combat.fireMissile(); } },
  flares: () => { if (combat.inbound > 0 && combat.player.flares > 0) for (const m of combat.missiles) if (m.alive && m.target === PLAYER_TARGET && m.pos.distanceTo(flight.pos) < 1100) { combat.flare(); break; } } });

function fly(id, dice, { by = 'sharp', pilot = null, from = null, until = null, each = null, limit = 1200, idle = false } = {}) {
  const m = EXTRAS.find(x => x.id === id);
  seed(dice); said.length = toasts.length = skies.length = moods.length = 0; shot = -99; skill = SKILLS[by]; clockT = 0; turned = null; pilots.reset();
  if (!game.missions.start(id, from)) return null;
  const c = combat, f = flight, run = game.missions.run, fn = pilot ?? (m.cruiser ? pilots.raider() : pilots.catcher()), parts = [];
  let now = 0, was = -1;
  while (!run.over && now < limit) {
    if (idle) { c.player.invuln = 60; Object.assign(inp, still); } else { fn(); inp.x *= skill.stick; inp.y *= skill.stick; }
    f.update(dt, c.player.dead ? still : inp);
    if (f.shift.lengthSq() > 0) c.shift(f.shift);
    c.update(dt, inp, now); now += dt; clockT = now;
    if (run.phase !== was) { was = run.phase; parts.push(Math.round(now)); }
    emit('tick', dt, inp, now);
    if (show && Math.round(now * 60) % (+process.env.STEP || 600) === 0) { const h = game.missions.hunt, b = game.missions.boat; console.log(`  ${Math.round(now)} s part ${run.phase + 1} jet ${Math.round(f.pos.y)} m ${Math.round(Math.asin(f.forward.y) * 57)} deg, foes ${c.alive}, damage ${Math.round(c.player.damage)}, ammo ${c.player.ammo}, ${h ? `ship ${h.state} ${Math.round(h.facts.dist)} m, sure ${h.m.toFixed(2)}, worn ${h.facts.worn}` : b ? JSON.stringify(b.facts) : ''}`); }
    each?.(run, now);
    if (until?.(run, now)) break;
  }
  const r = run.result ?? run.abandon(), s = score(m, r);
  game.end();
  return { won: r.won, why: r.why, time: r.time, total: s.total, rows: s.rows, losses: r.losses, damage: Math.round(r.damage), kills: r.kills, parts, pieces: r.parts, friends: r.friendParts, seen: r.seen, unseen: r.unseen, leaks: r.leaks, sunk: r.sunk, checkpoint: r.checkpoint, said: [...said], toasts: [...toasts], skies: [...skies], moods: [...moods] };
}
if (process.env.ONLY) { const [id, dice, order, high] = process.env.ONLY.split(':'); const r = fly(id, +dice, { by: process.env.BY ?? 'sharp', pilot: id === 'ironwake' ? pilots.raider(order ? order.split('+') : undefined, +(high || 2300)) : null }); console.log(r.won, r.total, clock(r.time), r.toasts.join(' / ')); process.exit(0); }
const line = r => `${r.won ? 'won' : 'lost: ' + r.why} ${r.total}, ${clock(r.time)}, parts begun at ${r.parts.map(t => clock(t)).join(' ')}, shot down ${r.losses}, damage ${r.damage}, ${r.kills} jets, ${r.pieces} pieces, ${r.friends} by the wingman, seen ${r.seen}${r.unseen ? ' (came in unseen)' : ''}, ${r.leaks} through, ${r.sunk} sunk`;
const sum = r => Math.abs(r.rows.reduce((n, x) => n + x[2], 0) - r.total) < 2;

{
  const R = []; for (let k = 1; k <= flights; k++) { const r = fly('ironwake', k * 7); R.push(r); console.log('     Heavy Weather, sharp, radar first:', line(r)); }
  const r = R.find(x => x.won);
  check('Heavy Weather: the sharp stand-in sinks her and gets home', !!r);
  if (r) {
    check('the storm comes in as he closes, and the rainbow as he goes home', r.skies.join(', ') === 'overcast, storm over 40, rainbow over 30', r.skies.join(', '));
    check('over the cloud he comes in unseen, and it pays', r.unseen && r.rows.some(x => x[0] === 'Seen by radar' && x[2] === 1500), JSON.stringify(r.rows));
    const calls = /called in two|on her radar's word|Her radar is still up/, late = R.filter(x => x.toasts.includes('Radar destroyed') && x.toasts.slice(x.toasts.indexOf('Radar destroyed')).some(t => calls.test(t)));
    check('once her radar is gone no more fighters come, and those never called in are worth points', !late.length && R.some(x => x.rows.some(q => q[0] === 'Jets never called in' && q[2] > 0)), `${late.length} late; ${R.map(x => x.kills)} jets`);
    check('Sundial is heard all the way', ['m13Storm', 'm13Stop', 'm13Light', 'm13Win'].every(k => r.said.includes(k)) || r.said.includes('mFlawless'), r.said.join(' '));
    check('the table adds up', sum(r), JSON.stringify(r.rows));
  }
  const T = fly('ironwake', 9, { pilot: pilots.raider(['turret', 'launcher', 'engine', 'radar']) }); console.log('     turrets first:', line(T));
  check('two turrets gone, and Ember Two comes in; her radar goes on calling fighters', T.said.includes('w13Two') && T.toasts.includes('Her radar has called in two fighters'), T.toasts.join(' / '));
  const H = fly('ironwake', 11, { pilot: pilots.raider(undefined, 640, true), until: run => run.phase >= 1 }); console.log('     straight in under the cloud, at full tilt:', line(H));
  check('straight in under the cloud her radar finds him, and it costs', H.seen === 1 && H.toasts.includes('Her radar has found you') && H.toasts.includes('Her radar is on you: get into the cloud') && H.said.includes('crArrive'), H.toasts.join(' / '));
  const slow = fly('ironwake', 13, { by: 'slow' }); console.log('     slow:', line(slow));
  let gone = null;
  const lost = fly('ironwake', 5, { each: run => { const h = game.missions.hunt; if (run.phase === 1 && h?.gone.turret < 1) { const e = combat.cruiser.slots.find(x => x.alive && x.fort.kind === 'turret'); combat.cruiser.stops; e && (combat._damage ?? combat._hitEnemy)?.call(combat, e, 9999, 'missile'); } if (run.phase === 2) { gone ??= { ...h.gone }; combat.player.losses = 9; } } });
  console.log('     lost with her open:', lost.why, JSON.stringify(lost.checkpoint?.keep.fort?.gone));
  if (lost.checkpoint) {
    let back = null;
    const again = fly('ironwake', 6, { from: lost.checkpoint, each: (run, now) => { if (!back && now > 2.6) back = { gone: { ...game.missions.hunt.gone }, dist: game.missions.hunt.facts.dist, open: combat.cruiser.phase, awake: game.missions.hunt.awake }; } });
    console.log('     from the checkpoint:', line(again));
    check('taken up again: the same parts are gone, she lies open, it storms from the start, and it can be won', JSON.stringify(back.gone) === JSON.stringify(gone) && back.open === 'open' && back.awake && again.skies[0] === 'storm' && again.won, JSON.stringify([back, gone, again.skies]));
  } else check('a checkpoint is kept', false);
}
{
  const R = []; for (let k = 1; k <= flights; k++) { const r = fly('long-arms', k * 7); R.push(r); console.log(`     Long Arms (${combat.spawnSubmarine ? 'the boat' : 'a stand-in for the boat'}), sharp:`, line(r)); }
  const r = R.find(x => x.won);
  check('Long Arms: the sharp stand-in stops the missiles, sinks the boat and gets home', !!r);
  if (r) { check('its lines are heard and the table adds up', ['m12Boat'].every(k => r.said.includes(k)) && sum(r), r.said.join(' ') + JSON.stringify(r.rows)); }
  const idle = fly('long-arms', 3, { idle: true, limit: 500 }); console.log('     left alone:', line(idle));
  check('left alone, the missiles get through and it is lost', !idle.won && idle.why === 'leak', idle.why);
  const slow = fly('long-arms', 13, { by: 'slow' }); console.log('     slow:', line(slow));
}
{
  // coming home: a won mission that ends with the way home offers the landing (src/landing.js) before the debrief, whatever becomes of it
  const asked = []; let up = true;
  const win = (id, done) => { asked.length = 0; seed(1); game.missions.start(id); const run = game.missions.run; emit('tick', dt, inp, 0); run._end(true, 'won'); for (let i = 0; i < 8 / dt && game.started && !asked.length; i++) emit('tick', dt, inp, i * dt); const waits = game.started; done?.(asked[0]?.onDone); const over = !game.started; if (game.started) game.end(); return { waits, over, earned: els.get('db-earned')?.textContent ?? '' }; };
  game.landing = { offer(w) { if (!up) return false; asked.push(w); return true; } };
  const a = win('ironwake', d => d({ landed: true, why: 'landed', pay: 131, marks: { name: 'Clean landing', speed: 45, line: 48, soft: 38 } }));
  check('home: the landing is offered, the sortie waits for it, and the debrief shows its marks and pay', a.waits && a.over && asked[0].why === 'mission' && /Clean landing: speed 45, line 48, softness 38, 131 credits/.test(a.earned), JSON.stringify(a));
  const b = win('long-arms', d => { d({ landed: false, why: 'no', pay: 0, marks: null }); d({ landed: false }); });
  check('home: Not now goes straight to the debrief', b.waits && b.over && !/landing/i.test(b.earned), JSON.stringify(b));
  up = false; const c = win('nightwharf'); up = true; const n = win('last-light');
  check('home: nothing changes where no landing is to be had, or where a mission does not end on the way home', !c.waits && c.over && !n.waits && n.over && !asked.length, JSON.stringify([c, n]));
  delete game.landing;
  const l = win('last-light'); check('home: and nothing where there is no landing in the game', !l.waits && l.over);
}
check('nothing of either is left when a sortie is over', !game.missions.hunt && !game.missions.boat && !combat.cruiser.busy);
console.log(fails ? `FAILED ${fails}` : 'all passed');
process.exit(fails ? 1 : 0);
