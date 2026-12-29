// How the campaign's missions are scored by pilots of three skills, at three levels: the table the ranks are set from.
// The real fight, jet, islands and mission wiring, in plain Node. The pilots differ in three things only: how much of the
// stick they use, how long they wait between missiles, and how often they answer a missile with a flare.
//   sharp   every lock is a missile, the whole stick, every missile answered: S is for flying like this, or better
//   fair    0.8 of the stick, a missile every 2.5 s at most, three missiles in four answered: an A on a good day
//   slow    0.6 of the stick, a missile every 5 s, half of them answered: somebody's first week
//   TRAIT=cl29 in front of it: in that aircraft, with a hand on its trait's button (tools/traitshand.mjs); TRAIT=cl29:0 the same aircraft without
//   FIRST=1 in front of it flies one pilot only, worse than the slow one: somebody's first hour. BY=slow: one of the three only
// usage: node tools/missionranks.node.mjs [level,level or all] [flights of each, default 4] [mission id,id: default all; or daily:14, the daily sortie of fourteen days; or rivals, the six duels]
import * as THREE from 'three';
import { Flight } from '../src/flight.js';
import { Combat, PLAYER_TARGET } from '../src/combat.js';
import { MISSIONS } from '../src/mission-data.js';
import { EXTRAS } from '../src/mission-needle.js';
import { ACT_TWO } from '../src/mission-act2.js';
import { keepOut, publish } from '../src/gorge.js';
import { DUELS } from '../src/mission-rivals.js';
import { score, rank, clock, wrap } from '../src/mission-logic.js';
import { buildIslands, heightAt, landBetween } from '../src/island-shape.js';
import { publishNorth } from '../src/north.js';
import { seaPilots, act2Pilots } from './missionpilots.mjs';
import { Scrape, between } from '../src/scrape.js';

const el = () => ({ hidden: false, textContent: '', style: {}, dataset: {}, classList: { toggle() {}, add() {}, remove() {} }, firstChild: { textContent: '' }, lastChild: { textContent: '' }, children: [], firstElementChild: null,
  addEventListener(type, fn) { (this.heard ??= {})[type] = fn; }, append() {}, focus() {}, setAttribute() {}, closest() { return el(); }, querySelector() { return null; }, querySelectorAll() { return []; } });
const els = new Map();
globalThis.document = { getElementById: id => els.get(id) ?? (els.set(id, el()), els.get(id)), querySelector: () => el(), createElement: () => el() };
const { game, emit, on } = await import('../src/game.js');
const { install } = await import('../src/missions.js');

const dt = 1 / 60, levels = process.argv[2] && process.argv[2] !== 'all' ? process.argv[2].split(',') : ['easy', 'normal', 'hard'], flights = +(process.argv[3] ?? 4), only = process.argv[4]?.split(',') ?? null;
function seed(n) { Math.random = () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false };

const flight = new Flight({ pitch: 0 });
// the storm's deck, as a plain slab from 950 to 1,700 m: enough for what hides behind it
const deck = (a, b) => { const lo = Math.min(a.y, b.y), hi = Math.max(a.y, b.y), t = Math.max(0, Math.min(hi, 1700) - Math.max(lo, 950)); return hi - lo < 1 ? (lo > 950 && lo < 1700 ? 9 : 0) : t / (hi - lo) * Math.hypot(a.x - b.x, hi - lo, a.z - b.z) / 220; };
let turned = null;       // (weather that turns in flight: { name, at }, the slab of cloud there from six tenths of the way)
const world = { noise: null, cloudAt: () => 0, cloudBetween: deck, reset: false };
const combat = new Combat({ jet: { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() }, world, flight });
combat.onEvent = (name, a, b, c) => emit(name, a, b, c);
combat.setEnabled(false); 
const kept = new Map([['missions', JSON.stringify(Object.fromEntries([...MISSIONS, ...ACT_TWO, ...EXTRAS, ...DUELS].map(m => [m.id, { cleared: true, rank: 'C', score: 1 }])))]]);
const isles = buildIslands(), G = (x, z) => heightAt(isles, x, z), said = [], toasts = [], ended = [], skies = [];
Object.assign(game, {
  scenery: { islands: isles.map(s => ({ name: s.name, x: s.x, z: s.z })), base: { x: 36900, z: 27700, height: 30, heading: 0, island: 'Harrow' }, setSky(s) { skies.push(s); return true; }, changeSky(name, s) { turned = { name, at: combat.now + s * 0.6 }; return true; }, prepareSky() {}, heightAt: G },
  flight, combat, world, rig: {}, ui: { start: el() }, params: new URLSearchParams(''), started: false,
  store: { get: (k, d) => kept.get(k) ?? d, set: (k, v) => kept.set(k, v) },
  toast(t) { toasts.push(t); }, sound: { say(key) { said.push(key); return true; }, sting() {}, setScene() {}, setMood() {}, beep() {}, click() {}, play() {}, radio: { queue: [] } },
  arsenal: { get level() { return combat.level.id; }, kinds: ['fighter', 'ace', 'heavy', 'drone', 'jammer', 'gunship', ...(combat.spawnHelis ? ['heli', 'lifter'] : []), ...(combat.spawnSkimmer ? ['skimmer'] : [])] },
  begin(opts) { game.started = true; combat.reset(); combat.enabled = false; emit('begin', opts); },
  end() { if (!game.started) return; game.started = false; combat.reset(); emit('end'); },
});
combat.toast = t => toasts.push(t);
install();
combat.ground = G; combat.landBetween = (a, b) => landBetween(isles, a, b); flight.ground = G; { const cleft = isles.find(s => s.name === 'Cleftmoor'); if (cleft) { flight.walls = f => keepOut(f, cleft, G); game.scenery.gorge = publish(cleft, G, []); } }
game.scenery.north = publishNorth(); game.carrier = { on: false, pos: new THREE.Vector3(), vel: new THREE.Vector3(), place(o) { this.on = true; this.pos.set(o.x, 0, o.z); this.vel.set(-Math.sin(o.heading) * o.speed, 0, -Math.cos(o.heading) * o.speed); }, remove() { this.on = false; } };
if (!only || only.includes('hard-frost')) for (const s of isles) while (s.grow) s.grow(50);
on('mission:end', r => ended.push(r));

const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), v = new THREE.Vector3(), w = new THREE.Vector3(), inp = { ...still };
function toward(p) {
  const f = flight;
  v.set(p.x - f.pos.x, p.y - f.pos.y, p.z - f.pos.z);
  const d = v.length(), ex = Math.atan2(v.dot(f.right), v.dot(f.forward)), ey = Math.asin(clamp(v.dot(f.up) / Math.max(d, 1), -1, 1));
  inp.x = clamp(ex * 3, -1, 1); inp.y = clamp(ey * 3, -1, 1);
  return { d, ex, ey };
}
const under = (reach = [0, 500, 1000, 1500, 2000]) => { const f = flight; let h = 0; for (const s of reach) h = Math.max(h, G(f.pos.x + f.forward.x * s, f.pos.z + f.forward.z * s)); return h; };
const SKILLS = { sharp: { stick: 1, wait: 0, flare: 1 }, fair: { stick: 0.8, wait: 2.5, flare: 0.75 }, slow: { stick: 0.6, wait: 5, flare: 0.5 }, late: { stick: 0.5, wait: 5, flare: 0.3, react: 0.8 } };          // (late: his hands do what he saw eight tenths of a second ago; only in free flight, WHO=late)
if (process.env.BY) for (const k in SKILLS) if (k !== process.env.BY) delete SKILLS[k];
if (process.env.FIRST) for (const k in SKILLS) { if (k !== 'slow') delete SKILLS[k]; else SKILLS[k] = { stick: 0.45, wait: 8, flare: 0.25 }; }       // (FIRST=1: somebody's first hour, alone: half the stick, a missile every eight seconds, one warning in four answered)
const why = {}; { const h = combat._hurt.bind(combat); combat._hurt = (n, w = 'hit') => { const was = combat.player.damage; h(n, w); if (process.env.PARTS === '2' && w === 'crash') console.log(`       crash ${Math.round(n)} in part ${game.missions.run?.phase + 1}, jet ${Math.round(flight.pos.y)} m, ship ${Math.round(combat.fortress.dist)} m off at ${Math.round(combat.fortress.pos.y)} m, ${combat.fortress.phase}, out ${out}, aim ${aim?.fort?.kind ?? aim?.kind}`); why[w] = (why[w] ?? 0) + combat.player.damage - was; }; }       // what the damage came from
let skill = SKILLS.sharp, shotAt = -99;
const hand = process.env.TRAIT ? await (await import('./traitshand.mjs')).traitHand(process.env.TRAIT, { game, on, emit, skill: () => skill }) : null;          // (TRAIT=cl29: he flies that one of the third series, and uses what it alone can do; TRAIT=cl29:0 the same without it)
const met = new Map();       // the missiles seen coming, and whether this pilot answers each
function fire() { const c = combat; if (c.now - shotAt >= skill.wait) { shotAt = c.now; c.fireMissile(); } }
function flares() {
  const c = combat;
  if (!(c.inbound > 0 && c.player.flares > 0)) { met.clear(); return; }
  for (const m of c.missiles) if (m.alive && m.target === PLAYER_TARGET && m.pos.distanceTo(flight.pos) < 1100) { if (!met.has(m)) met.set(m, Math.random() < skill.flare); if (met.get(m)) { c.flare(); break; } }
}
// The pilot: jets inside five kilometres first; else the part of the ship the mission wants; missiles on a lock, the gun
// close in, away at 450 m and round again. `lazy` seconds between missiles and half the stick: somebody's first try.
let out = false, aim = null;
function hunter() {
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
    else if (d < 480 / skill.stick ** 2) out = true; else if (d > 2600 / skill.stick) out = false;       // (slower hands break off sooner and come round wider)
    if (F.up && F.pos.y < 940 && aim.fort) {       // (under the storm he turns flat, below the cloud, not up into it)
      const go = Math.atan2(-(w.x - f.pos.x), -(w.z - f.pos.z)) + (out ? Math.PI : 0), hd = Math.atan2(-f.forward.x, -f.forward.z), turn = Math.atan2(Math.sin(go - hd), Math.cos(go - hd));
      if (out || Math.abs(turn) > 0.6) { const b = hd + clamp(turn, -0.8, 0.8); toward({ x: f.pos.x - Math.sin(b) * 1500, y: clamp(F.pos.y + 110, 500, 850), z: f.pos.z - Math.cos(b) * 1500 }); }
    } else if (out) toward({ x: f.pos.x - v.x, y: F.pos.y + (F.pos.y < 900 ? 130 : 500), z: f.pos.z - v.z });
    inp.boost = d > 2200 ? 1 : 0; inp.gun = !out && d < 1050 && Math.hypot(a.ex, a.ey) < 0.05;
    if (c.locked && !out) fire();
    if (F.up && F.pos.distanceTo(f.pos) < 260 / skill.stick && !out) { out = true; inp.y = 1; }
  } else if (mk) { const a = toward({ x: f.pos.x + wrap(mk.x - f.pos.x), y: ph.to ? 1500 : 2300, z: f.pos.z + wrap(mk.z - f.pos.z) }); inp.boost = Math.abs(a.ex) < 0.4 ? 1 : 0; }
  const low = f.pos.y - G(f.pos.x + f.forward.x * 900, f.pos.z + f.forward.z * 900);
  if (low + f.forward.y * f.speed * 2.6 < 240) { toward({ x: f.pos.x + f.forward.x * 900, y: f.pos.y + 700, z: f.pos.z + f.forward.z * 900 }); inp.boost = 0; }       // (heading for the water: nothing else matters)
  flares();
}

// the escort: whoever is nearest a transport, fighters and aces before drones
function escortPilot() {
  const c = combat, f = flight, ships = game.missions.convoy?.ships.filter(t => t?.alive) ?? [];
  inp.x = inp.y = inp.boost = inp.brake = 0;
  let best = null, bs = Infinity;
  for (const e of c.enemies) {
    if (!e.alive || e.ship) continue;
    let near = 1e9;
    for (const t of ships) near = Math.min(near, t.pos.distanceTo(e.pos));
    const s = near * 0.6 + e.pos.distanceTo(f.pos) - (c.target === e ? 1500 : 0);
    if (s < bs) { bs = s; best = e; }
  }
  if (best && c.target !== best) { c.target = best; c.lock = 0; c.locked = false; c.picked = true; }
  if (best) {
    const a = toward(best.pos);
    if (a.d > 2600 && Math.abs(a.ex) < 0.5) inp.boost = 1;
    if (a.d < 900 && Math.abs(a.ex) > 0.6) inp.brake = 1;
    if (c.locked) fire();
  } else if (ships[0]) { const t = ships[0]; const a = toward({ x: t.pos.x + t.fwd.x * 600, y: t.pos.y + 300, z: t.pos.z + t.fwd.z * 600 }); if (a.d < 2500) inp.brake = 1; }
  if (f.pos.y - under() < 500 && f.forward.y < 0.1) { inp.y = f.up.y > 0 ? 1 : -1; inp.x = 0; }
  flares();
}
// the low run: `high`: metres up it flies (110 unless a test wants it seen)
let off = 0;
const lowPilot = (high = 110) => () => {
  const c = combat, f = flight, run = game.missions.run, mk = game.missions.marks[0];
  inp.x = inp.y = inp.boost = inp.brake = 0;
  const land = under([0, 300, 600, 900]), want = land > 0 ? land + 70 : high;
  let to = mk;
  if (run.phase === 1) {
    const tank = game.missions.targets.find(e => e.alive && e.kind === 'fuel');
    if (tank) {
      if (c.target !== tank) { c.target = tank; c.lock = 0; c.locked = false; c.picked = true; }
      const d = tank.pos.distanceTo(f.pos);
      if (d < 700) off = 1; else if (d > 3500) off = 0;
      to = off ? { x: f.pos.x + f.forward.x * 3000, z: f.pos.z + f.forward.z * 3000 } : tank.pos;
      if (c.locked) fire();
    }
  }
  if (to) {
    const d = Math.hypot(wrap(to.x - f.pos.x), wrap(to.z - f.pos.z));
    const a = toward({ x: f.pos.x + wrap(to.x - f.pos.x), y: f.pos.y, z: f.pos.z + wrap(to.z - f.pos.z) });
    // (height is held by the nose against the horizon, not by where the mark is: a hard turn low down must not climb)
    inp.y = clamp((clamp((want - f.pos.y) / 500, -0.12, 0.35) - f.forward.y) * 5, -1, 1);
    if (Math.abs(a.ex) > 0.6 && f.speed > 330) inp.brake = 1;
    if (Math.abs(a.ex) < 0.3 && run.phase !== 1) inp.boost = 1;
  }
  if (f.pos.y - land < 45 && f.forward.y < 0.05) { inp.y = f.up.y > 0 ? 1 : -1; inp.x = 0; }
  flares();
};


// the gorge: from mark to mark in the middle of the water, `high` metres over it; at the yard the tanks, then up over the falls
let over = false;
const gorgePilot = high => () => {
  const c = combat, f = flight, M = game.missions, run = M.run, mk = M.marks[0];
  const tank = run.phase === 1 ? M.targets.find(e => e.alive && e.kind === 'dock') ?? M.targets.find(e => e.alive && e.kind === 'fuel') : null;
  if (run.phase < 1 || c.player.dead) over = out = false;       // (the yard may go up while he is still climbing out of its dead end: he climbs on)
  if (tank) { if (c.target !== tank) { c.target = tank; c.lock = 0; c.locked = false; c.picked = true; } if (Math.hypot(f.pos.x - tank.pos.x, f.pos.z - tank.pos.z) < 1150) over = true; }
  // (straight up out of the dead end, back over the top to the south of the fork, and down the arm again)
  if (over) {
    inp.boost = inp.brake = 0; inp.gun = false; if (tank && c.locked) fire(); flares();
    if (f.pos.y > 560) out = true;
    if (!out) { inp.x = 0; inp.y = f.forward.y < 0.8 ? 1 : 0; inp.boost = 1; return; }
    const I = M.goal, a = toward({ x: f.pos.x + wrap(I.x - 900 - f.pos.x), y: 640, z: f.pos.z + wrap(I.z + 2300 - f.pos.z) });
    if (a.d < 700 || (!tank && f.pos.y > 560 && f.forward.y < 0.2)) over = out = false; else return;
  }
  inp.x = inp.y = inp.boost = inp.brake = 0; inp.gun = false;
  if (tank && c.locked) fire();
  if (mk) {
    const to = { x: f.pos.x + wrap(mk.x - f.pos.x), z: f.pos.z + wrap(mk.z - f.pos.z) }, a = toward({ x: to.x, y: f.pos.y, z: to.z });
    let land = 0; const L = Math.min(1, 2200 / Math.max(a.d, 1)); for (let i = 0; i <= 14; i++) land = Math.max(land, G(f.pos.x + (to.x - f.pos.x) * L * i / 14, f.pos.z + (to.z - f.pos.z) * L * i / 14), i < 8 ? G(f.pos.x + f.forward.x * i * 90, f.pos.z + f.forward.z * i * 90) * (run.phase === 2 && f.pos.y > 180 ? 1 : 0) : 0);       // (out over the top of the island he stays over it until there is water below)
    const want = land > 60 ? land + 110 : f.pos.y > 300 && a.d > 700 ? 420 : high;          // (up over the rim he stays over it until the water is under him)
    inp.y = clamp((clamp((want - f.pos.y) / 300, -0.35, 0.6) - f.forward.y) * 5, -1, 1);
    if (Math.abs(a.ex) > 0.5) inp.brake = 1; else if (tank) inp.brake = f.speed > 270 ? 1 : 0; else if (Math.abs(a.ex) < 0.12 && a.d > 700) inp.boost = 1;
  }
  if (f.pos.y < 45 && f.forward.y < 0.05) { inp.y = f.up.y > 0 ? 1 : -1; inp.x = 0; }
  flares();
};

// everything else: bombers first, then jets, then the cargo ships or the ground targets, the radar before the rest
let away = false;
function pilot() {
  const c = combat, f = flight, M = game.missions, near = list => { let b = null; for (const e of list) if (e.alive && (!b || e.pos.distanceToSquared(f.pos) < b.pos.distanceToSquared(f.pos))) b = e; return b; };
  const pick = (e, by) => { if (e && c.target !== e) { c.target = e; c.lock = 0; c.locked = false; if (by) c.picked = true; } };
  if (M.bombers.length && c.target?.kind !== 'heavy') pick(near(M.bombers));
  if (M.job?.state === 'in' && M.job.hunters?.list.length && !process.env.LEAVE) { const e = near(M.job.hunters.list.map(h => h.e)); if (e && !M.job.hunters.list.some(h => h.e === c.target)) pick(e, true); }          // (whoever is behind Drover in the hold; LEAVE=1: he is left to it)
  if (M.cargo.length && c.alive === 0 && c.target?.kind !== 'cargo') pick(near(M.cargo), true);
  if (M.targets.length && c.alive === 0 && (!c.target?.site || !c.target.alive)) pick(M.targets.find(e => e.alive && e.kind === 'radar') ?? near(M.targets), true);
  const J = M.job, S = process.env.LEAVE ? '' : J?.state;          // (the moments of src/mission-moments.js: he holds his fire for a salute, burns the big missile, keeps off the ammunition ship once it burns)
  if ((S === 'come' || S === 'beside') && J.e) { inp.x = inp.y = inp.boost = inp.brake = 0; inp.gun = false; c.target = null; inp.x = clamp(-f.bank * 0.01, -0.3, 0.3); inp.y = clamp(-f.forward.y * 3, -1, 1); return; }
  if (J?.e?.alive && (S === 'up' && J.left < 50 || S === 'flown')) pick(J.e, true);
  if (S === 'burns') { const a = toward({ x: 2 * f.pos.x - J.place.x, y: f.pos.y + 900, z: 2 * f.pos.z - J.place.z }); void a; inp.boost = 1; inp.brake = 0; inp.gun = false; return; }
  const t = c.target;
  inp.x = inp.y = inp.boost = inp.brake = 0; inp.gun = false;
  if (t) {
    // (with the gun he aims where a jet will be when the rounds get there)
    const a = toward(c.weapon === 'special' && !t.site ? w.copy(t.pos).addScaledVector(t.vel, Math.min(1, t.pos.distanceTo(f.pos) / 1050)) : t.pos), d = a.d;
    if (d > 2600 && Math.abs(a.ex) < 0.5) inp.boost = 1;
    if (d < 900 && Math.abs(a.ex) > 0.6) inp.brake = 1;
    const low = t.site || (S === 'up' && t === J.e); if (!low) away = false; else if (d < (c.weapon === 'special' ? 520 : 1300)) away = true; else if (d > 3500) away = false;
    if (low && away) { const w = Math.atan2(-v.dot(f.right), -v.dot(f.forward)); inp.x = clamp(w * 3, -1, 1); inp.y = clamp((1400 - f.pos.y) / 600 - f.forward.y * 3, -1, 1); inp.boost = 1; inp.brake = 0; }
    if (c.weapon === 'special') { const on = Math.hypot(a.ex, a.ey) < 0.06; inp.gun = on && d < 950; if (on && d < 1250 && c.now >= c.sp.ready && c.rounds[c.special.id] > 0) fire(); }       // (a day of gun and rockets only)
    else if (c.locked) fire();
  }
  if (t?.kind === 'skimmer') {          // (as the pilot of White Water: low enough to lock it, from ahead if he can, past it and round again)
    const dx = t.pos.x - f.pos.x, dz = t.pos.z - f.pos.z, d = Math.hypot(dx, dz), T = Math.min(7, d / 700), astern = dx * t.fwd.x + dz * t.fwd.z > 0.7 * d, a = toward({ x: t.pos.x + (d > 1500 ? t.vel.x * T : 0), y: Math.max(t.pos.y, Math.min(380, d * (astern ? 0.2 : 0.12))), z: t.pos.z + (d > 1500 ? t.vel.z * T : 0) });
    inp.boost = d > 2500 && Math.abs(a.ex) < 0.5 ? 1 : 0; inp.brake = d < 1200 && Math.abs(a.ex) > 0.7 ? 1 : 0; inp.gun = d < 1000 && Math.hypot(a.ex, a.ey) < 0.06; if (c.locked) fire();
    if (f.pos.y - under([0, 700, 1400]) < 60 + Math.max(0, -f.forward.y) * f.speed * 1.6 && f.forward.y < 0.1) { inp.y = f.up.y > 0 ? 1 : -1; inp.x = 0; }
    flares(); return;
  }
  if (f.pos.y - under([0, 700, 1400]) < 500 && f.forward.y < 0.1) { inp.y = f.up.y > 0 ? 1 : -1; inp.x = 0; }
  flares();
}

const act2 = act2Pilots({ game, combat, flight, inp, toward, fire, flares, skill: () => skill });
const sea = seaPilots({ game, combat, flight, inp, toward, fire, flares, skill: () => skill });
const rock = new Scrape();       // (the gorge's walls cost what they cost in the game: main.js, scraping())
function fly(m, dice) {
  seed(dice); over = out = away = false; aim = null; shotAt = -99; off = 0; met.clear();
  turned = null; sea.reset(); act2.reset();
  world.cloudBetween = m.sky === 'storm' ? deck : m.cruiser ? (a, b) => (turned?.name === 'storm' && combat.now >= turned.at ? deck(a, b) : 0) : () => 0;
  hand?.begin(); game.missions.start(m.id); hand?.begin();
  const c = combat, f = flight, run = game.missions.run, fn = m.act === 2 || m.id === 'white-water' ? act2.of(m) : m.cruiser ? sea.raider(skill === SKILLS.slow ? ['turret', 'launcher', 'radar', 'engine'] : undefined) : m.boat ? sea.catcher() : m.ship ? sea.frost() : m.convoy ? escortPilot : m.gorge ? gorgePilot(skill === SKILLS.sharp ? 105 : skill === SKILLS.fair ? 125 : 145) : m.low ? lowPilot(skill === SKILLS.sharp ? 110 : skill === SKILLS.fair ? 135 : 160) : m.fort ? hunter : pilot;
  for (const k in why) delete why[k];
  let now = 0, was = -1, begun = [];
  while (!run.over && now < 1500) {
    if (run.phase !== was) { was = run.phase; begun.push(clock(now)); }
    fn(); inp.x *= skill.stick; inp.y *= skill.stick; hand?.step(); const dt = 1 / 60 * (hand?.slow ?? 1);
    f.update(dt, c.player.dead ? still : inp);
    if (m.gorge || m.rival) {
      f.rocky = !c.player.dead && rock.judge(between(game.scenery.gorge, f.pos), now);
      const what = c.player.dead ? '' : rock.step(dt, f, G);
      if (what === 'crash') c._hurt(100, 'crash'); else if (what && rock.cost > 0) c._hurt(rock.cost * c.level.hit * c.up.hit, 'rock');
    } else f.rocky = false;
    if (f.shift.lengthSq() > 0) c.shift(f.shift), game.carrier.pos.add(f.shift);
    if ((m.act || m.id === 'white-water') && game.carrier.on) game.carrier.pos.addScaledVector(game.carrier.vel, dt);
    c.update(dt, inp, now); now += dt;
    emit('tick', dt, inp, now);
  }
  const r = run.result ?? run.abandon(), s = score(m, r); if (process.env.PARTS === '3') console.log(s.rows.map(x => x.join(' ')).join(' | '));
  game.end();
  if (process.env.PARTS) console.log(`     ${r.won ? 'won' : 'lost'} ${s.total} parts begun ${begun.join(' ')} end ${clock(r.time)}, down ${r.losses}, ${r.kills} jets, ${r.parts} parts, by friends ${r.friendParts}, seen ${r.seen}, wrecked ${r.wrecked}, damage ${JSON.stringify(why)}`);
  return { won: r.won, total: s.total, time: r.time, losses: r.losses, damage: r.damage, rank: r.won ? rank(m, s.total, true, false, r.level) : null };
}
if (process.env.FAIR) { await (await import('./fairwatch.mjs')).audit({ game, combat, flight, fly, pilot, inp, levels, flights, only, setSkill: k => { skill = SKILLS[k]; }, stick: () => skill.stick, react: () => skill.react ?? 0, fresh: () => { shotAt = -99; off = 0; away = false; aim = null; met.clear(); }, list: [...MISSIONS, ...ACT_TWO, ...EXTRAS, ...DUELS], tag: process.env.TAG ?? 'all', seed }); process.exit(0); }          // (the fairness audit: tools/fairwatch.mjs)
if (/^daily/.test(only?.[0] ?? '')) {
  // the daily sortie: so many days from 25 December 2026, each skill once a day
  const { dailyFor, dayKey } = await import('../src/mission-daily.js'), days = +(only[0].split(':')[1] ?? 14), first = +(only[0].split(':')[2] ?? 0), got = {};       // (daily:1:3 is one day, the fourth)
  for (const level of levels) for (const k in SKILLS) {
    combat.setLevel(level); skill = SKILLS[k];
    const out = [];
    for (let i = 0; i < days; i++) {
      const key = dayKey(new Date(2026, 11, 25 + first + i));
      game.params = new URLSearchParams(`day=${key}`);
      const m = game.missions.daily.mission, r = fly(m, i * 17 + 3);
      out.push(`${key.slice(5)} ${m.daily.job}/${m.daily.twist} ${r.won ? r.rank + ' ' + r.total + ' of ' + m.ranks.S : 'lost ' + r.total} ${clock(r.time)} ${r.losses}x`);
      got[`${level} ${k}`] = (got[`${level} ${k}`] ?? '') + (r.rank ?? '-');
    }
    if (process.env.PARTS) console.log(`${level} ${k}\n  ` + out.join('\n  '));
  }
  console.log(got);
  process.exit(0);
}
const table = {};
for (const level of levels) {
  combat.setLevel(level);
  for (const m of [...MISSIONS, ...ACT_TWO, ...EXTRAS, ...DUELS]) {
    if (only ? !only.includes(m.id) && !(m.rival && only.includes('rivals')) : m.rival) continue;
    let row = `${level.padEnd(6)} ${m.name.padEnd(14)}`;
    for (const k in SKILLS) {
      skill = SKILLS[k];
      const R = Array.from({ length: flights }, (_, i) => fly(m, i * 17 + 3)), W = R.filter(r => r.won), tot = W.map(r => r.total).sort((a, b) => a - b);
      (table[m.id] ??= {})[`${level} ${k}`] = tot;
      row += ` | ${k}: ${W.length}/${flights} ${tot.length ? `${tot[0]} ${tot[tot.length >> 1]} ${tot.at(-1)}` : '-'} ${clock(W.reduce((n, r) => n + r.time, 0) / (W.length || 1))} ${(R.reduce((n, r) => n + r.losses, 0) / flights).toFixed(1)}x ${R.map(r => r.rank ?? '-').join('')}`;
    }
    console.log(row);
  }
}
if (process.env.JSON) (await import('fs')).writeFileSync(process.env.JSON, JSON.stringify(table));       // (every score, for whoever sets the ranks)
process.exit(0);
