// Hard Frost (src/mission-hardfrost.js) flown in plain Node: off the ship, up the Long Sound under the radar, the station, the pair over
// the glacier, and home to the ship. The real fight, jet, land and mission wiring behind a stand-in page; the ship is a plain stand-in.
// usage: node tools/missionfrosttest.node.mjs [level, default normal] [flights, default 2] [show]
import * as THREE from 'three';
import { Flight } from '../src/flight.js';
import { Combat, PLAYER_TARGET } from '../src/combat.js';
import { MISSIONS } from '../src/mission-data.js';
import { EXTRAS } from '../src/mission-needle.js';
import { HARDFROST, pairLine } from '../src/mission-hardfrost.js';
import { LINES } from '../src/mission-lines.js';
import { score, rank, clock, wrap } from '../src/mission-logic.js';
import { buildIslands, heightAt, landBetween } from '../src/island-shape.js';
import { publishNorth } from '../src/north.js';
import { seaPilots } from './missionpilots.mjs';

const el = () => ({ hidden: false, textContent: '', style: {}, dataset: {}, classList: { toggle() {}, add() {}, remove() {} }, firstChild: { textContent: '' }, lastChild: { textContent: '' }, children: [], firstElementChild: null,
  addEventListener() {}, append() {}, focus() {}, setAttribute() {}, closest() { return el(); }, querySelector() { return null; }, querySelectorAll() { return []; } });
const els = new Map();
globalThis.document = { getElementById: id => els.get(id) ?? (els.set(id, el()), els.get(id)), querySelector: () => el(), createElement: () => el() };
const { game, emit, on } = await import('../src/game.js');
const { install } = await import('../src/missions.js');

const dt = 1 / 60, level = ['easy', 'normal', 'hard'].includes(process.argv[2]) ? process.argv[2] : 'normal', flights = +(process.argv[3] ?? 2), show = process.argv.includes('show');
let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : extra); };
function seed(n) { Math.random = () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false };

const flight = new Flight({ pitch: 0 }), world = { noise: null, cloudAt: () => 0, cloudBetween: () => 0, reset: false };
const combat = new Combat({ jet: { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() }, world, flight });
combat.onEvent = (name, a, b, c) => emit(name, a, b, c);
combat.setEnabled(false); combat.setLevel(level);
const kept = new Map([['missions', JSON.stringify(Object.fromEntries(MISSIONS.map(m => [m.id, { cleared: true, rank: 'C', score: 1 }])))]]);
const isles = buildIslands(), G = (x, z) => heightAt(isles, x, z), said = [], toasts = [], ended = [], turns = [], moods = [], offers = [];
for (const s of isles) while (s.grow) s.grow(50);
// the ship, as src/carrier.js answers to its name: she keeps her heading and her speed
const carrier = { on: false, pos: new THREE.Vector3(), heading: 0, speed: 0, puts: 0, place(o) { this.on = true; this.puts++; this.pos.set(o.x, 0, o.z); this.heading = o.heading; this.speed = o.speed; }, remove() { this.on = false; }, deckAt: () => null };
Object.assign(game, {
  scenery: { islands: isles.map(s => ({ name: s.name, x: s.x, z: s.z })), base: { x: 36900, z: 27700, height: 30, heading: 0, island: 'Harrow' }, north: publishNorth(), setSky() { return true; }, changeSky(name) { turns.push(name); return true; }, prepareSky() {}, heightAt: G },
  flight, combat, world, carrier, takeoff: { from: null }, rig: {}, ui: { start: el() }, params: new URLSearchParams(''), started: false,
  landing: { offer(o) { offers.push(o); setTimeout(() => o.onDone?.({ landed: true, pay: 100, marks: null })); return true; } },
  store: { get: (k, d) => kept.get(k) ?? d, set: (k, v) => kept.set(k, v) },
  toast(t) { toasts.push(t); }, sound: { say(key) { said.push(key); return true; }, sting() {}, setScene() {}, setMood(m) { moods.push(m); }, beep() {}, click() {}, play() {}, radio: { queue: [] } },
  arsenal: { get level() { return combat.level.id; }, kinds: ['fighter', 'ace', 'heavy', 'drone', 'heli', 'lifter'] },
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
const SKILLS = { sharp: { stick: 1, wait: 0, flare: 1 }, fair: { stick: 0.8, wait: 2.5, flare: 0.75 }, slow: { stick: 0.6, wait: 5, flare: 0.5 } };
let now = 0, skill = SKILLS.sharp, shot = -99;
const met = new Map();       // (each missile he answers, or does not)
const pilots = seaPilots({ game, combat, flight, inp, toward, skill: () => skill, fire: () => { if (combat.now - shot >= skill.wait) { shot = combat.now; combat.fireMissile(); } },
flares: () => { if (!(combat.inbound > 0 && combat.player.flares > 0)) { met.clear(); return; } for (const m of combat.missiles) if (m.alive && m.target === PLAYER_TARGET && m.pos.distanceTo(flight.pos) < 1100) { if (!met.has(m)) met.set(m, Math.random() < skill.flare); if (met.get(m)) { combat.flare(); break; } } } });

function fly(n, who, from = null) {
  seed(n); skill = SKILLS[who]; shot = now - 99; said.length = toasts.length = ended.length = turns.length = moods.length = offers.length = 0;
  flight.pos.set(0, 2500, 0); flight.levelOut(); flight.speed = 250;
  game.begin({ mode: 'mission', mission: 'hard-frost', from: from ?? undefined });
  pilots.reset(); const fd = pilots.frost(), parts = []; let last = -1, low = 0, lowN = 0, t = 0, over = null;
  for (; t < 900 && game.started; t += dt) {
    const R = game.missions.run;
    if (R && R.phase !== last) { last = R.phase; parts.push(`${clock(R.time)}(${combat.player.losses})`); }
    if (!combat.player.dead) fd(); else Object.assign(inp, still);
    const s = skill.stick; inp.x *= s; inp.y *= s;
    flight.update(dt, inp);
    if (flight.shift.lengthSq() > 0) { combat.shift(flight.shift); carrier.pos.add(flight.shift); }
    carrier.pos.x -= Math.sin(carrier.heading) * carrier.speed * dt; carrier.pos.z -= Math.cos(carrier.heading) * carrier.speed * dt;
    combat.update(dt, inp, now += dt); emit('tick', dt);
    if (R?.phase === 0) { low += flight.pos.y; lowN++; }
    if (show && Math.floor(t / 5) !== Math.floor((t - dt) / 5)) console.log(`      ${clock(t)} part ${R?.phase} at ${Math.round(wrap(flight.pos.x - 60480))},${Math.round(flight.pos.y)},${Math.round(wrap(flight.pos.z - 9980))} ${Math.round(flight.speed)} m/s dmg ${Math.round(combat.player.damage)} lost ${combat.player.losses} up ${combat.alive} marks ${game.missions.marks.map(m => m.name)} ${document.getElementById('ob-goal').textContent} ${document.getElementById('ob-count').textContent}`);
    if (R?.over && !over) over = R.result;
    if (offers.length) { offers[0].onDone({ landed: true, pay: 100, marks: null }); }
  }
  const r = ended[0] ?? null;
  return { r, parts, low: low / Math.max(1, lowN), t, over, said: [...said], turns: [...turns], moods: [...moods], offers: offers.length, at: offers[0]?.at };
}

// ---- the data
check('the fourth of the extras, and it hangs together', EXTRAS.at(-1) === HARDFROST && HARDFROST.phases.every(p => p.goal && p.plan && p.objective) && HARDFROST.from === 'carrier' && HARDFROST.home === 'carrier');
const wants = [...HARDFROST.brief, ...Object.values(HARDFROST.calls), ...HARDFROST.phases.flatMap(p => [p.start?.say, p.done?.say, ...(p.tips ?? []).map(x => x.say), ...(p.groups ?? []).map(g => g.say)]).filter(Boolean), ...['hunt', 'swap', 'alone'].flatMap(k => ['Flint', 'Tinder'].flatMap(n => ['left', 'right'].map(s => pairLine(k, n, s))))];
check('every line it says has its words', wants.every(k => LINES[k]?.text), wants.filter(k => !LINES[k]));
{ const words = EXTRAS.flatMap(m => m.phases.flatMap(p => [p.start, p.done, ...(p.tips ?? []), ...(p.groups ?? []), p.friends, p.friends?.gone])).map(x => x?.toast).filter(t => t?.length > 42);
  check('the extras\' notices are short enough', !words.length, words.join(' | ')); }
{ const at = (x, z) => G(60480 + x, 9980 + z), S = HARDFROST.ship;
  let wet = true; for (let a = 0; a < 24; a++) for (const d of [0, 400, 1200, 2500]) if (at(S.x + Math.cos(a * 0.262) * d, S.z + Math.sin(a * 0.262) * d) > 0) wet = false;
  const far = Math.min(...publishNorth().bergs.map(b => Math.hypot(b.x - 60480 - S.x, b.z - 9980 - S.z) - b.r));
  check('the ship lies in open water, clear of the ice', wet && far > 3000, `${wet} ${far}`);
  check('the marks up the Sound are over water', HARDFROST.phases[0].via.every(p => at(p.x, p.z) <= 0)); }

// ---- flown
const pilotsN = { sharp: [], fair: [], slow: [] };
for (const who of Object.keys(pilotsN)) for (let i = 0; i < flights; i++) {
  const f = fly(100 + i * 7, who), r = f.r; pilotsN[who].push(f);
  console.log(`      ${who}: ${r ? `${r.won ? 'won' : 'LOST'} ${clock(r.time)} score ${r.score} ${r.rank ?? '-'} down ${r.losses} damage ${r.damage}` : 'NEVER ENDED'} parts ${f.parts.join(' ')} height ${Math.round(f.low)} said ${f.said.length}`);
}
const all = Object.values(pilotsN).flat(), won = all.filter(f => f.r?.won);
check('every flight ends', all.every(f => f.r)); check('the sharp and the fair one win it', [...pilotsN.sharp, ...pilotsN.fair].every(f => f.r?.won));
check('the landing on the ship is offered, and the ship is taken away afterwards', won.length > 0 && won.every(f => f.offers === 1 && f.at === 'carrier') && !carrier.on && game.takeoff.from === null);
check('it gets light on the way home, and the music goes with it', won.every(f => f.turns.join() === 'dawn' && f.moods.includes('north') && f.moods.includes('boss') && f.moods.includes('home')));
check('the pair says something', won.some(f => f.said.some(k => k.startsWith('e14') && k !== 'e14Hello' && k !== 'e14Answer')));
// taken up again from each checkpoint
{ const seen = new Map(); const keepOf = f => f.r?.checkpoint; let bad = [];
  seed(5); game.begin({ mode: 'mission', mission: 'hard-frost' }); game.end();
  for (const ph of [1, 2, 3]) {
    const from = { id: 'hard-frost', phase: ph, at: 0, tally: { sites: 8, placed: { radar: 2, dome: 2, gun: 3 }, time: 60 }, keep: ph === 1 ? { post: !!combat.spawnStation, sites: HARDFROST.phases[0].groups[0].sites, awake: [], chased: 0 } : { sites: [], awake: ['farwatch'], chased: 0 } };
    const f = fly(40 + ph, 'fair', from); console.log(`      from part ${ph + 1}: ${f.r?.won ? 'won' : 'LOST'} ${clock(f.r?.time ?? 0)}`); if (!f.r?.won) bad.push(ph);
  }
  check('it can be taken up again from each part', !bad.length, bad.join()); }
console.log(fails ? `${fails} failed` : 'all passed'); process.exit(fails ? 1 : 0);
