// Does flying mission after mission leave anything behind? Every mission in turn, SECONDS of each, twice round to fill what is kept on purpose, then twice more: what the
// scene holds, the heap, the arrays and the listeners must stand where they stood. The real fight and missions behind a stand-in page (as tools/missionflytest.node.mjs), no browser.
//   node --expose-gc tools/growthtest.node.mjs [seconds of each: 40]
import * as THREE from 'three';
import { Flight } from '../src/flight.js';
import { Combat } from '../src/combat.js';
import { MISSIONS } from '../src/mission-data.js';
import { score, rank, clock, wrap, limits } from '../src/mission-logic.js';
import { buildIslands, heightAt, landBetween } from '../src/island-shape.js';
import { readFileSync } from 'node:fs';

// a stand-in page: every element takes whatever is done to it and shows nothing
const el = () => ({ hidden: false, textContent: '', dataset: {}, classList: { toggle() {}, add() {}, remove() {} }, firstChild: { textContent: '' }, lastChild: { textContent: '' }, children: [], firstElementChild: null,
  addEventListener(type, fn) { (this.heard ??= {})[type] = fn; }, append() {}, focus() {}, setAttribute() {}, closest() { return el(); }, querySelector() { return null; }, querySelectorAll() { return []; } });
const els = new Map();
globalThis.document = { getElementById: id => els.get(id) ?? (els.set(id, el()), els.get(id)), querySelector: () => el(), createElement: () => el() };
const { game, emit } = await import('../src/game.js');
if (!globalThis.gc) { const { spawnSync } = await import('node:child_process'); process.exit(spawnSync(process.execPath, ['--expose-gc', ...process.argv.slice(1)], { stdio: 'inherit' }).status); }
const { install } = await import('../src/missions.js');

const dt = 1 / 60, level = 'normal';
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
const kept = new Map([['missions', JSON.stringify(Object.fromEntries(MISSIONS.map(m => [m.id, { cleared: true, rank: 'C', score: 1 }])))]]);      // every mission open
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
// The real islands, for the flights that want the ground under them (the others fly over a flat sea, as before):
// the scenery's answers, handed to the mission, the fight and the jet the way the real game hands them on.
const isles = buildIslands(), G = (x, z) => heightAt(isles, x, z);
let land = false;
function ground(on) {
  land = on;
  game.scenery.heightAt = on ? G : undefined;
  combat.ground = on ? G : undefined; combat.landBetween = on ? (a, b) => landBetween(isles, a, b) : undefined;
  flight.ground = on ? G : undefined;
}
const { on } = await import('../src/game.js');
on('mission:end', r => ended.push(r));
on('mission:objective', o => told.push({ text: o.text, done: o.done, total: o.total, at: (o.at ?? []).map(p => ({ ...p })) }));       // (a copy: the places move)

const SECONDS = +(process.argv[2] ?? 40), scene = combat.jet.scene, up = new THREE.Vector3();
function fly(m, dice) {
  seed(dice); if (!game.missions.start(m.id)) return false;
  const c = combat, f = flight, inp = { ...still }, v = up, run = game.missions.run; c.player.invuln = 1e6;
  for (let now = 0; now < SECONDS && !run.over; now += dt) {
    const t = c.target; inp.x = inp.y = inp.boost = 0; c.player.invuln = 60;
    if (t) { v.copy(t.pos).sub(f.pos); const d = v.length(), ex = Math.atan2(v.dot(f.right), v.dot(f.forward)), ey = Math.asin(Math.max(-1, Math.min(1, v.dot(f.up) / Math.max(d, 1)))); inp.x = Math.max(-1, Math.min(1, ex * 3)); inp.y = Math.max(-1, Math.min(1, ey * 3)); inp.gun = d < 900 && Math.abs(ex) < 0.1; if (c.locked) c.fireMissile(); }
    if (f.pos.y < 500 && f.forward.y < 0.1) { inp.y = f.up.y > 0 ? 1 : -1; inp.x = 0; }
    f.update(dt, inp); if (f.shift.lengthSq() > 0) c.shift(f.shift); c.update(dt, inp, now); emit('tick', dt, inp, now);
  }
  run.result ?? run.abandon?.(); game.end(); said.length = told.length = ended.length = skies.length = prepared.length = 0; return true;
}
const state = () => { for (let i = 0; i < 4; i++) gc(); const u = process.memoryUsage(), shapes = new Set(); let n = 0; scene.traverse(o => { n++; if (o.geometry) shapes.add(o.geometry.uuid); }); return { n, shapes: shapes.size, heap: u.heapUsed / 1048576, arrays: u.arrayBuffers / 1048576 }; };
const say = s => `${s.n} things in the scene, ${s.shapes} shapes, heap ${s.heap.toFixed(1)} MB, arrays ${s.arrays.toFixed(1)} MB`;
const round = k => { let flown = 0; for (const m of MISSIONS) if (fly(m, 100 * k + flown)) flown++; return flown; };
const s0 = state(); const flown = round(1); round(2); const a = state(); round(3); round(4); const b = state();
console.log(`before: ${say(s0)}\nafter ${2 * flown} flights: ${say(a)}\nafter ${4 * flown}: ${say(b)}`);
check('nothing is left in the scene', b.n <= a.n && b.shapes <= a.shapes, `${a.n} -> ${b.n}, ${a.shapes} -> ${b.shapes}`);
check('nor in memory', b.heap - a.heap < 1.5 && b.arrays - a.arrays < 1.5, `heap ${(b.heap - a.heap).toFixed(2)} MB more, arrays ${(b.arrays - a.arrays).toFixed(2)}`);
console.log(fails ? `${fails} checks FAILED` : 'all checks passed'); process.exit(fails ? 1 : 0);
