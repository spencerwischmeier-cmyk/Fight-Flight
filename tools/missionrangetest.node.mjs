// The range (the proving flight of the three heavy aircraft) flown in plain Node: the real fight, the real jet and
// the real mission wiring behind a stand-in page, over the real Kiln Head, each aircraft with its own fighting
// numbers fitted the way the arsenal fits them. The stand-in flies at the nearest target, fires a missile whenever
// it has a lock and a rail, turns away close in and comes round again; with no missiles left it strafes.
// usage: node tools/missionrangetest.node.mjs [all: fly all nine and print the table] [flights of each, default 1] [level, default normal]
import * as THREE from 'three';
import { Flight } from '../src/flight.js';
import { Combat, PLAYER_TARGET } from '../src/combat.js';
import { buildIslands, heightAt, landBetween } from '../src/island-shape.js';
import { AIRFRAMES } from '../src/airframes.js';
import { COURSES, ORDER, isBuilt, courseFor, fliesFor, total, aims, asks, medalFor, CourseRun, forLevel } from '../src/mission-proving.js';

const el = () => ({ hidden: false, textContent: '', dataset: {}, classList: { toggle() {}, add() {}, remove() {} }, firstChild: { textContent: '' }, lastChild: { textContent: '' }, children: [], firstElementChild: null,
  addEventListener(type, fn) { (this.heard ??= {})[type] = fn; }, append() {}, focus() {}, setAttribute() {}, closest() { return el(); }, querySelector() { return null; }, querySelectorAll() { return []; } });
const els = new Map();
globalThis.document = { getElementById: id => els.get(id) ?? (els.set(id, el()), els.get(id)), querySelector: () => el(), createElement: () => el() };
const { game, emit, on } = await import('../src/game.js');
const { install } = await import('../src/missions.js');

const dt = 1 / 60, all = process.argv[2] === 'all', flights = +(process.argv[3] ?? 1), level = ['easy', 'normal', 'hard'].includes(process.argv[4]) ? process.argv[4] : 'normal';
let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
function seed(n) { Math.random = () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false };

const flight = new Flight({ pitch: 0 });
const world = { noise: null, cloudAt: () => 0, cloudBetween: () => 0, reset: false };
const combat = new Combat({ jet: { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() }, world, flight });
combat.onEvent = (name, a, b, c) => emit(name, a, b, c);
combat.setEnabled(false); combat.setLevel(level);
const kept = new Map();
const isles = buildIslands(), G = (x, z) => heightAt(isles, x, z);
Object.assign(game, {
  scenery: { islands: [{ name: 'Kiln Head', x: 19000, z: 47800 }], base: { x: 36900, z: 27700, height: 30, heading: 0, island: 'Harrow' }, setSky() { return true; }, prepareSky() {}, heightAt: G },
  flight, combat, world, rig: {}, ui: { start: el() }, params: new URLSearchParams(''), started: false,
  store: { get: (k, d) => kept.get(k) ?? d, set: (k, v) => kept.set(k, v) },
  toast() {}, sound: { say() { return true; }, sting() {}, setScene() {}, beep() {}, click() {}, play() { return true; }, radio: { queue: [] } },
  arsenal: { get level() { return combat.level.id; }, kinds: ['fighter', 'ace', 'heavy', 'drone'] },
  begin(opts) { game.started = true; combat.reset(); combat.enabled = false; emit('begin', opts); },
  end() { if (!game.started) return; game.started = false; combat.reset(); emit('end'); },
});
install();
combat.ground = G; combat.landBetween = (a, b) => landBetween(isles, a, b); flight.ground = G;

// One flight of the range in aircraft `a`. idle: the pilot does nothing (to see that nothing ends by itself).
export function flyRange(a, dice = 1, idle = false) {
  const kit = { id: a.id, armour: a.armour ?? 1, missiles: a.missiles ?? 60, special: a.special ?? 1, gun: a.gun ?? 1, engines: a.engines ?? 1 };
  seed(dice);
  game.progress = { airframe: a };
  flight.setAirframe?.(a.fly);
  let res = null, now = 0, out = false, built = 0, ships = 0, fired = 0, carried = 0, dryAt = null, was = 0;
  const stop = on('proving:end', r => { res = r; });
  if (game.missions.prove('range')) {
    combat.setUpgrades?.(null, kit);
    const c = combat, f = flight, inp = { ...still }, v = new THREE.Vector3();
    built = game.missions.targets.length; ships = game.missions.targets.filter(e => !e.site).length;
    carried = was = c.player.ammo;
    while (game.started && now < R.limit + 60) {
      const list = game.missions.targets;
      if (!idle && list.length && (!c.target || !c.target.ship || !c.target.alive)) {
        let best = null;
        for (const e of list) if (e.alive && (!best || e.pos.distanceToSquared(f.pos) < best.pos.distanceToSquared(f.pos))) best = e;
        if (best) { c.target = best; c.lock = 0; c.locked = false; c.picked = true; }
      }
      const t = idle ? null : c.target, dry = c.player.ammo <= 0;
      if (dry && dryAt == null) dryAt = Math.round(now);
      if (c.player.ammo < was) fired += was - c.player.ammo;
      was = c.player.ammo;
      inp.x = 0; inp.y = 0; inp.boost = 0; inp.brake = 0;
      if (idle) c.player.invuln = 60;
      if (t) {
        v.copy(t.pos).sub(f.pos);
        const d = v.length(), ex = Math.atan2(v.dot(f.right), v.dot(f.forward)), ey = Math.asin(Math.max(-1, Math.min(1, v.dot(f.up) / Math.max(d, 1))));
        inp.x = Math.max(-1, Math.min(1, ex * 3)); inp.y = Math.max(-1, Math.min(1, ey * 3));
        if (d > 5200 && Math.abs(ex) < 0.5) inp.boost = 1;
        // with missiles left and a target in reach it slows right down, so the rails keep up with the targets coming
        if (!dry && d < 4600) inp.brake = 1;
        // with missiles: away at 900 m and round again from 3,000 m. Dry: a strafing run, off at 400 m, round from 2,200 m
        if (d < (dry ? 400 : 600)) out = true; else if (d > (dry ? 2200 : 3000)) out = false;
        if (out) { const away = Math.atan2(-v.dot(f.right), -v.dot(f.forward)); inp.x = Math.max(-1, Math.min(1, away * 3)); inp.y = Math.max(-1, Math.min(1, (600 - f.pos.y) / 600 - f.forward.y * 3)); inp.boost = 1; inp.brake = 0; }
        if (!out && c.locked) c.fireMissile();
      }
      const under = Math.max(G(f.pos.x, f.pos.z), G(f.pos.x + f.forward.x * 700, f.pos.z + f.forward.z * 700), G(f.pos.x + f.forward.x * 1400, f.pos.z + f.forward.z * 1400));
      if (f.pos.y - under < 140 && f.forward.y < 0.1) { inp.y = f.up.y > 0 ? 1 : -1; inp.x = 0; }
      if (c.inbound > 0 && c.player.flares > 0) for (const mm of c.missiles) if (mm.alive && mm.target === PLAYER_TARGET && mm.pos.distanceTo(f.pos) < 1100) { c.flare(); break; }
      f.update(dt, c.player.dead ? still : inp);
      if (f.shift.lengthSq() > 0) c.shift(f.shift);
      c.update(dt, inp, now);
      now += dt;
      emit('tick', dt, inp, now);
    }
  }
  const left = game.missions.targets.length;
  if (game.started) game.end();
  stop(); game.progress = null; flight.setAirframe?.({ top: 1, thrust: 1, turn: 1, roll: 1 }); combat.setUpgrades?.(null, null);
  return res ? { ...res, built, ships, carried, fired, dryAt, losses: combat.player.losses, left } : { won: false, time: null, built, ships, carried, fired, dryAt, left, none: true };
}

// The course is given medal times for the flights when it has none (switched off), so it can be flown and measured.
const R = forLevel(COURSES.range, level), off = !isBuilt('range'), keptMedals = R.medals;
if (off) R.medals = { gold: 1, silver: 2, bronze: 3 };
const HEAVY = ['st44', 'aj8', 'bw52', 'pa60', 'qm88'], LATER = a => !!a.trait && a.armour >= 1.2;          // (the third lot, round 42: those with the thick skins)
const who = all ? AIRFRAMES : AIRFRAMES.filter(a => ['sf26', 'aj8', 'cj3'].includes(a.id));
const rows = [];
for (const a of who) {
  const os = Array.from({ length: flights }, (_, i) => flyRange(a, i + 1));
  const times = os.map(o => (o.won ? o.time : null)), mean = times.every(t => t != null) ? Math.round(times.reduce((s, t) => s + t, 0) / times.length * 10) / 10 : null;
  rows.push({ a, os, mean, worst: times.every(t => t != null) ? Math.max(...times) : null, best: Math.min(...times.filter(t => t != null), Infinity) });
  console.log(`     ${a.id.padEnd(5)} ${a.short.padEnd(11)} carries ${String(os[0].carried).padStart(3)}  ` + os.map(o => `${o.won ? o.time.toFixed(1) + ' s' : 'out of time ' + o.gates + '/' + total(R)} (fired ${o.fired}, dry at ${o.dryAt ?? '-'} s, +${o.added} s damage, down ${o.losses})`).join(' | '));
}
if (off) R.medals = keptMedals;
const by = id => rows.find(r => r.a.id === id), first = rows[0].os[0];
check('range: eighteen targets are put out, six of them ships at anchor, the rest on Kiln Head', first.built === 18 && first.ships === 6 && total(R) === 18 && aims(R) === 18, JSON.stringify({ built: first.built, ships: first.ships }));
check('range: every aircraft starts with its own missiles', rows.every(r => r.os[0].carried === r.a.missiles), rows.map(r => r.os[0].carried).join(' '));
check('range: it is the heavy aircraft\'s own course, and nobody else\'s', AIRFRAMES.every(a => (courseFor(a) === 'range') === (HEAVY.includes(a.id) || LATER(a))) && ORDER.includes('range') && !ORDER.includes('strike'), AIRFRAMES.map(a => `${a.id}:${courseFor(a)}`).join(' '));
check('range: the card says what it asks in three short lines', asks(R).length === 3 && asks(R).every(t => t.length < 120) && /18 targets/.test(asks(R)[0]));
{
  // the rules of a course of ships and sites, without the fight
  const run = new CourseRun({ ...R, medals: { gold: 100, silver: 120, bronze: 150 } });
  run.update(1, { x: 0, y: 0, z: 0 }, 0, 5, 10);
  const mid = { next: run.next, over: run.over };
  run.update(89, { x: 0, y: 0, z: 0 }, 0, 18, 30);
  check('range: the clock runs from the start, counts ships and sites alike, and damage taken adds to the time', mid.next === 5 && !mid.over && run.over && run.result.won && run.result.time === 90 + 30 * R.hurt && run.result.gates === 18 && run.result.medal === medalFor({ medals: { gold: 100, silver: 120, bronze: 150 } }, run.result.time), JSON.stringify(run.result));
}
if (all) {
  // the table: gold is for the three heavy aircraft and no other
  const g = R.medals.gold;
  console.log('     gold ' + g + ' s: ' + rows.map(r => `${r.a.short} ${r.worst ?? 'none'}${r.worst != null && r.worst <= g ? ' GOLD' : ''}`).join(', '));
  // (on Easy the first jet makes it in some flights as well: there is little armour to get through and less coming back)
  const spare = level === 'easy' ? ['sf26', 'vg31'] : [];
  if (isBuilt('range')) check(`range: on ${level} each of the three heavy aircraft makes gold in every flight and none of the others does in any`, rows.every(r => (HEAVY.includes(r.a.id) ? r.worst != null && r.worst <= g : spare.includes(r.a.id) || LATER(r.a) || !(r.best <= g))), rows.map(r => `${r.a.id} ${r.best}..${r.worst}`).join(' '));
} else {
  const idle = (off && (R.medals = { gold: 1, silver: 2, bronze: 3 }), flyRange(AIRFRAMES[0], 1, true));
  if (off) R.medals = keptMedals;
  check('range: left alone nothing is destroyed and the clock runs out', idle.won === false && idle.gates === 0 && idle.left === 0, JSON.stringify(idle));
  if (isBuilt('range')) check('range: the Ironbark makes gold, the first jet and the Pennant do not', by('aj8').os[0].medal === 'Gold' && by('sf26').os[0].medal !== 'Gold' && by('cj3').os[0].medal !== 'Gold', rows.map(r => `${r.a.id} ${r.os[0].time} ${r.os[0].medal}`).join(', '));
  else check('range (switched off): it is not offered to the player until it has medal times', !isBuilt('range') && AIRFRAMES.every(a => isBuilt(fliesFor(a))));
}
{
  // and on the page: flown on Hard, the card and the end card go by Hard's times, and the time is kept for Hard alone
  const was = combat.level.id;
  combat.setLevel('hard'); game.progress = { airframe: AIRFRAMES.find(a => a.id === 'aj8') }; kept.delete('proving');
  game.missions.openProving('range');
  const note = els.get('pv-note').textContent;
  game.missions.prove('range');
  for (let i = 0; i < 90; i++) emit('tick', 1 / 60, {}, i / 60);
  for (const e of [...game.missions.targets]) combat._kill(e, 'missile');
  for (let i = 0; i < 60 * 5 && game.started; i++) emit('tick', 1 / 60, {}, i / 60);
  const mine = JSON.parse(kept.get('proving') ?? '{}').aj8 ?? {};
  check("the range's card and end card on Hard: Hard's medal times, a medal, and a time kept apart from Normal's", /medal times for Hard/.test(note) && !game.started && els.get('pv-medal').textContent === 'Gold medal' && mine['range:hard'] > 0 && mine.range === undefined, `${note} / ${els.get('pv-medal').textContent} / ${JSON.stringify(mine)}`);
  combat.setLevel(was); game.progress = undefined;
}
check('range: nothing of it is left behind', game.missions.targets.length === 0 && game.missions.goal === null && game.missions.course === null && !game.started);
console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
