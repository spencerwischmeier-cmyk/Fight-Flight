// Does anything grow from mission to mission? Every mission is begun, flown for a while and left, several times over, in plain Node (the
// real fight, jet and mission wiring behind the stand-in page of missionflytest), and what the script holds is counted after each
// time round: a phone closes a page that takes too much, without a word.
// usage: node --expose-gc tools/growtest.node.mjs [times round, 9] [seconds each, 8]
import * as THREE from 'three';
import { execFileSync } from 'node:child_process';
if (!globalThis.gc) { try { process.stdout.write(execFileSync(process.execPath, ['--expose-gc', ...process.argv.slice(1)], { encoding: 'utf8' })); process.exit(0); } catch (e) { process.stdout.write(e.stdout ?? String(e)); process.exit(1); } }
import { Flight } from '../src/flight.js';
import { Combat, PLAYER_TARGET } from '../src/combat.js';
import { MISSIONS } from '../src/mission-data.js';
import { DUELS } from '../src/mission-rivals.js';
import { EXTRAS } from '../src/mission-needle.js';

// a stand-in page: every element takes whatever is done to it and shows nothing
const el = () => ({ hidden: false, textContent: '', dataset: {}, classList: { toggle() {}, add() {}, remove() {} }, firstChild: { textContent: '' }, lastChild: { textContent: '' }, children: [], firstElementChild: null,
  addEventListener(type, fn) { (this.heard ??= {})[type] = fn; }, append() {}, focus() {}, setAttribute() {}, closest() { return el(); }, querySelector() { return null; }, querySelectorAll() { return []; } });
const els = new Map();
globalThis.document = { getElementById: id => els.get(id) ?? (els.set(id, el()), els.get(id)), querySelector: () => el(), createElement: () => el() };
const { game, emit } = await import('../src/game.js');
const { install } = await import('../src/missions.js');

const dt = 1 / 60, rounds = +(process.argv[2] ?? 9), secs = +(process.argv[3] ?? 8), level = 'normal';
let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
// The fight throws dice. Here they are loaded, so a flight can be repeated exactly.
function seed(n) { Math.random = () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false };

const flight = new Flight({ pitch: 0 });
const world = { noise: null, cloudAt: () => 0, cloudBetween: () => 0, reset: false };
const combat = new Combat({ jet: { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() }, world, flight });
combat.onEvent = (name, a, b, c) => emit(name, a, b, c);
combat.setEnabled(false); combat.setLevel(level);
const kept = new Map([['missions', JSON.stringify(Object.fromEntries([...MISSIONS, ...DUELS, ...EXTRAS].map(m => [m.id, { cleared: true, rank: 'C', score: 1 }])))]]);      // every mission open
const said = [], ended = [], skies = [], told = [], prepared = [];
Object.assign(game, {
  scenery: { islands: [{ name: 'Harrow', x: 36200, z: 28400 }, { name: 'Kiln Head', x: 19000, z: 47800 }, { name: 'Stonewake', x: 25350, z: 12750 }], base: { x: 36900, z: 27700, height: 30, heading: 0, island: 'Harrow' }, setSky(name) { skies.push(name); return true; }, prepareSky(name) { prepared.push(name); } },
  flight, combat, world, rig: {}, ui: { start: el() }, params: new URLSearchParams(''), started: false,
  store: { get: (k, d) => kept.get(k) ?? d, set: (k, v) => kept.set(k, v) },
  toast() {}, sound: { say(key) { said.push(key); return true; }, sting() {}, setScene() {}, beep() {}, click() {}, radio: { queue: [] } },
  arsenal: { get level() { return combat.level.id; }, kinds: ['fighter', 'ace', 'heavy', 'drone'] },
  begin(opts) { game.started = true; combat.reset(); combat.enabled = false; emit('begin', opts); },
  end() { if (!game.started) return; game.started = false; combat.reset(); emit('end'); },
});
install();

const inp = { ...still }, rows = [], ids = [...MISSIONS, ...DUELS, ...EXTRAS].map(m => m.id).concat(null);      // (null: free flight)
let began = 0;
function things() { let n = 0; combat.jet?.scene?.traverse(() => n++); return n; }
function lists() {          // every list and table hanging off the fight, and how long it is
  const out = {};
  for (const [k, v] of Object.entries(combat)) { const n = Array.isArray(v) ? v.length : v instanceof Map || v instanceof Set ? v.size : -1; if (n >= 0) out[k] = n; }
  return out;
}
for (let r = 0; r < rounds; r++) {
  for (const id of ids) {
    seed(7 + began);
    if (id) { if (!game.missions.start(id)) { game.missions.close?.(); continue; } } else { game.begin({ mode: 'free' }); combat.setEnabled(true); }
    began++;
    let now = 0;
    for (let i = 0; i < secs * 60; i++) {
      combat.player.invuln = 60;
      inp.x = Math.sin(now * 0.4) * 0.6; inp.y = Math.max(-1, Math.min(1, (1800 - flight.pos.y) / 500 - flight.forward.y * 3)); inp.gun = i % 90 < 20;
      flight.update(dt, inp); if (flight.shift.lengthSq() > 0) combat.shift(flight.shift);
      combat.update(dt, inp, now); now += dt; emit('tick', dt, inp, now);
      if (i % 200 === 0) { if (combat.locked) combat.fireMissile(); if (combat.inbound) combat.flare(); }
    }
    const run = game.missions.run; if (run && !run.over) run.abandon();
    game.end(); combat.setEnabled(false);
  }
  said.length = ended.length = skies.length = told.length = prepared.length = 0;
  gc(); gc(); await new Promise(f => setTimeout(f, 20)); gc();
  const m = process.memoryUsage();
  rows.push({ heap: m.heapUsed / 1048576, arrays: m.arrayBuffers / 1048576, things: things(), lists: lists() });
  const L = rows[r]; console.log(`     round ${r + 1}: ${began} flights so far, script ${L.heap.toFixed(2)} MB, arrays ${L.arrays.toFixed(2)} MB, ${L.things} things in the scene`);
}
check('every mission was begun', began === rounds * ids.length, `${began} of ${rounds * ids.length}`);
const a = rows[Math.max(1, rows.length - 3)] ?? rows[0], z = rows[rows.length - 1], per = (z.heap - a.heap) / Math.max(1, rows.length - 1 - rows.indexOf(a)) / ids.length * 1024;
check('the script holds no more after each time round than before it (under 6 KB a flight)', per < 6, `${per.toFixed(1)} KB a flight`);
check('no more numbers in arrays, once every mission has been seen', z.arrays - a.arrays < 0.3, `${(z.arrays - a.arrays).toFixed(2)} MB`);
check('nothing is left behind in the scene', z.things === a.things, `${a.things} ${z.things}`);
const longer = Object.keys(z.lists).filter(k => z.lists[k] > (a.lists[k] ?? 0));
check('no list of the fight gets longer', longer.length === 0, longer.map(k => `${k} ${a.lists[k]} to ${z.lists[k]}`).join(', '));
console.log(fails ? `${fails} failed` : 'all passed'); process.exit(fails ? 1 : 0);
