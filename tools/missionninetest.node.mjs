// Missions 8 and 9 (the escort and the low run) and the checkpoints of missions 4 to 9, flown in plain Node: the real
// fight, the real jet, the real islands and the real mission wiring behind a stand-in page.
//   the escort's stand-in goes for whichever enemy is nearest a transport; the low run's follows the display's mark a
//   hundred metres up, goes round the red rings only as far as the marks take it, and fires when it has a lock.
// usage: node tools/missionninetest.node.mjs [level, default normal] [flights of each, default 2] [show: a line a second]
import * as THREE from 'three';
import { Flight } from '../src/flight.js';
import { Combat, PLAYER_TARGET } from '../src/combat.js';
import { MISSIONS } from '../src/mission-data.js';
import { score, rank, clock, wrap, MissionRun } from '../src/mission-logic.js';
import { Watch, BEAM, sleep, wake, dozing } from '../src/mission-low.js';
import { Line } from '../src/mission-convoy.js';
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
const world = { noise: null, cloudAt: () => 0, cloudBetween: () => 0, reset: false };
const combat = new Combat({ jet: { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() }, world, flight });
combat.onEvent = (name, a, b, c) => emit(name, a, b, c);
combat.setEnabled(false); combat.setLevel(level);
const kept = new Map([['missions', JSON.stringify(Object.fromEntries(MISSIONS.map(m => [m.id, { cleared: true, rank: 'C', score: 1 }])))]]);
const isles = buildIslands(), G = (x, z) => heightAt(isles, x, z), said = [], toasts = [], ended = [];
Object.assign(game, {
  scenery: { islands: isles.map(s => ({ name: s.name, x: s.x, z: s.z })), base: { x: 36900, z: 27700, height: 30, heading: 0, island: 'Harrow' }, setSky() { return true; }, prepareSky() {}, heightAt: G },
  flight, combat, world, rig: {}, ui: { start: el() }, params: new URLSearchParams(''), started: false,
  store: { get: (k, d) => kept.get(k) ?? d, set: (k, v) => kept.set(k, v) },
  toast(t) { toasts.push(t); }, sound: { say(key) { said.push(key); return true; }, sting() {}, setScene() {}, beep() {}, click() {}, radio: { queue: [] } },
  arsenal: { get level() { return combat.level.id; }, kinds: ['fighter', 'ace', 'heavy', 'drone'] },
  begin(opts) { game.started = true; combat.reset(); combat.enabled = false; emit('begin', opts); },
  end() { if (!game.started) return; game.started = false; combat.reset(); emit('end'); },
});
install();
combat.ground = G; combat.landBetween = (a, b) => landBetween(isles, a, b); flight.ground = G;
on('mission:end', r => ended.push(r));

const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), v = new THREE.Vector3(), inp = { ...still };
// steer at a place: the stick for it
function toward(p) {
  const f = flight;
  v.set(p.x - f.pos.x, p.y - f.pos.y, p.z - f.pos.z);
  const d = v.length(), ex = Math.atan2(v.dot(f.right), v.dot(f.forward)), ey = Math.asin(clamp(v.dot(f.up) / Math.max(d, 1), -1, 1));
  inp.x = clamp(ex * 3, -1, 1); inp.y = clamp(ey * 3, -1, 1);
  return { d, ex, ey };
}
// the ground here and for the next few seconds
const under = () => { const f = flight; let h = 0; for (const s of [0, 500, 1000, 1500, 2000]) h = Math.max(h, G(f.pos.x + f.forward.x * s, f.pos.z + f.forward.z * s)); return h; };
function flares() { const c = combat; if (c.inbound > 0 && c.player.flares > 0) for (const m of c.missiles) if (m.alive && m.target === PLAYER_TARGET && m.pos.distanceTo(flight.pos) < 1100) { c.flare(); break; } }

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
    if (c.locked) c.fireMissile();
  } else if (ships[0]) { const t = ships[0]; const a = toward({ x: t.pos.x + t.fwd.x * 600, y: t.pos.y + 300, z: t.pos.z + t.fwd.z * 600 }); if (a.d < 2500) inp.brake = 1; }
  if (f.pos.y - under() < 500 && f.forward.y < 0.1) { inp.y = f.up.y > 0 ? 1 : -1; inp.x = 0; }
  flares();
}
// the low run: `high`: metres up it flies (110 unless a test wants it seen)
let off = 0;
const lowPilot = (high = 110) => () => {
  const c = combat, f = flight, run = game.missions.run, mk = game.missions.marks[0];
  inp.x = inp.y = inp.boost = inp.brake = 0;
  const land = under(), want = land > 0 ? land + 90 : high;
  let to = mk;
  if (run.phase === 1) {
    const tank = game.missions.targets.find(e => e.alive && e.kind === 'fuel');
    if (tank) {
      if (c.target !== tank) { c.target = tank; c.lock = 0; c.locked = false; c.picked = true; }
      const d = tank.pos.distanceTo(f.pos);
      if (d < 700) off = 1; else if (d > 3500) off = 0;
      to = off ? { x: f.pos.x + f.forward.x * 3000, z: f.pos.z + f.forward.z * 3000 } : tank.pos;
      if (c.locked) c.fireMissile();
    }
  }
  if (to) {
    const d = Math.hypot(wrap(to.x - f.pos.x), wrap(to.z - f.pos.z));
    const a = toward({ x: f.pos.x + wrap(to.x - f.pos.x), y: f.pos.y + (want - f.pos.y) * clamp(d / 900, 0.6, 3), z: f.pos.z + wrap(to.z - f.pos.z) });
    if (Math.abs(a.ex) < 0.3 && run.phase !== 1) inp.boost = 1;
  }
  if (f.pos.y - land < 60 && f.forward.y < 0.05) { inp.y = f.up.y > 0 ? 1 : -1; inp.x = 0; }
  flares();
};

function fly(m, dice, pilot, { idle = false, from = null, until = null, limit = 900, each = null } = {}) {
  seed(dice); said.length = toasts.length = 0; off = 0;
  if (!game.missions.start(m.id, from)) return null;
  const c = combat, f = flight, run = game.missions.run;
  let now = 0, top = 0;
  while (!run.over && now < limit) {
    if (idle) { c.player.invuln = 60; Object.assign(inp, still); } else pilot();
    f.update(dt, c.player.dead ? still : inp);
    if (f.shift.lengthSq() > 0) c.shift(f.shift);
    c.update(dt, inp, now);
    now += dt;
    if (f.agl > top) top = f.agl;
    if (show && Math.round(now * 60) % 300 === 0) { const M = game.missions; console.log(`  ${Math.round(now)} s ph ${run.phase} pos ${Math.round(f.pos.x)},${Math.round(f.pos.y)},${Math.round(f.pos.z)} v ${Math.round(f.speed)} dmg ${c.player.damage} alive ${c.alive} ${M.convoy ? 'hp ' + M.convoy.ships.map(s => (s?.alive ? Math.round(s.hp) : 0)).join('/') : ''} ${M.watch ? 'beam ' + M.watch.m.toFixed(2) + ' awake ' + [...M.awake].join(' ') + ' to ' + (M.marks[0]?.name ?? '') : ''} ${ui('ob-count')}`); }
    emit('tick', dt, inp, now);
    each?.(run, now);
    if (until?.(run)) break;
  }
  const r = run.result ?? run.abandon(), s = score(m, r), cp = r.checkpoint ?? run.checkpoint;
  const out = { ...r, checkpoint: cp, score: s.total, rows: s.rows, rank: rank(m, s.total, r.won, r.resumed), top: Math.round(top), toasts: toasts.slice(), said: said.slice() };
  game.end();
  return out;
}
const ui = id => els.get(id)?.textContent ?? '';
const line = (m, k, r) => `     ${m.name}, flight ${k} (${level}): ${r.won ? 'won, rank ' + r.rank : 'lost: ' + r.why + ' in phase ' + (r.phase + 1)}, ${clock(r.time)}, ${r.score} points, ${r.kills} kills${r.wards ? `, ${r.wards - r.wardsLost} of ${r.wards} transports` : ''}${m.low ? `, seen ${r.seen}, wrecked ${r.wrecked}, top ${r.top} m` : ''}, damage ${Math.round(r.damage)}, shot down ${r.losses}`;

const m8 = MISSIONS.find(m => m.id === 'slow-freight'), m9 = MISSIONS.find(m => m.id === 'low-tide');
for (const [m, pilot] of [[m8, escortPilot], [m9, lowPilot()]]) {
  const rs = [];
  for (let k = 1; k <= flights; k++) { const r = fly(m, k, pilot); rs.push(r); console.log(line(m, k, r)); }
  check(`${m.name}: the stand-in wins it on ${level} (${rs.filter(r => r.won).length} of ${rs.length})`, rs.filter(r => r.won).length * 2 > rs.length, rs.map(r => r.why).join(' '));
  m.flown = rs;
}
export { fly, escortPilot, lowPilot, m8, m9 };
