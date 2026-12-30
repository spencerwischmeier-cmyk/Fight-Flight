// The eighth act (src/mission-act8.js) flown in plain Node: the real fight, jet and mission wiring behind a stand-in page, over the Charterlands's own heights (tools/act8land.mjs), by the pilots of
// tools/act8pilots.mjs (each bot's in a file of his own). `points`: broken off in every part, and from every checkpoint.   usage: node tools/act8test.node.mjs [level] [flights] [mission,mission or land|signet|works|count|skies or all] [show]    BY=slow HOW=careless DICE=7 for one flight told in full
import * as THREE from 'three';
import { Flight } from '../src/flight.js';
import { Combat, PLAYER_TARGET } from '../src/combat.js';
import { LINES } from '../src/mission-lines.js';
import { LINES_EIGHT } from '../src/mission-lines-8.js';
import { score, clock, rank } from '../src/mission-logic.js';
import { islands, isReal, scenery, lay } from './act8land.mjs';
import { act8Pilots } from './act8pilots.mjs';

const el = () => ({ hidden: false, textContent: '', style: {}, dataset: {}, classList: { toggle() {}, add() {}, remove() {} }, firstChild: { textContent: '' }, lastChild: { textContent: '' }, children: [], firstElementChild: null, addEventListener() {}, append(...x) { this.children.push(...x); }, focus() {}, setAttribute() {}, closest() { return el(); }, querySelector() { return null; }, querySelectorAll() { return []; } });
const els = new Map(); globalThis.document = { getElementById: id => els.get(id) ?? (els.set(id, el()), els.get(id)), querySelector: () => el(), createElement: () => el(), body: el() };
const { game, emit, on } = await import('../src/game.js'), { install } = await import('../src/missions.js'); const ACT = (await (await import('../src/acts.js')).rough(8)).missions, { JOBS_EIGHT: JOBS_ACT } = await import('../src/mission-act8.js');
const dt = 1 / 60, LEVELS = ['easy', 'normal', 'hard'], level = LEVELS.includes(process.argv[2]) ? process.argv[2] : 'normal', flights = +(process.argv[3] ?? 2), which = process.argv[4] ?? 'all', show = process.argv.includes('show');
let fails = 0; const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : extra); };
function seed(n) { Math.random = () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false };
const flight = new Flight({ pitch: 0 }), world = { noise: null, cloudAt: () => 0, cloudBetween: () => 0, reset: false };
const combat = new Combat({ jet: { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() }, world, flight }); combat.onEvent = (n, a, b, c) => emit(n, a, b, c); combat.setEnabled(false);
const kept = new Map(), said = [], toasts = [], errors = [];
const oops = console.error; console.error = (...a) => { errors.push(a.map(x => x?.stack ?? String(x)).join(' ')); if (errors.length < 4) oops(...a); };
const carrier = { on: false, pos: new THREE.Vector3(), vel: new THREE.Vector3(), fwd: new THREE.Vector3(0, 0, -1), place(o) { this.on = true; this.pos.set(o.x, 0, o.z); this.vel.set(-Math.sin(o.heading) * o.speed, 0, -Math.cos(o.heading) * o.speed); }, remove() { this.on = false; } };
Object.assign(game, {
  carrier, scenery: scenery(), flight, combat, world, rig: {}, ui: { start: el() }, params: new URLSearchParams(''), started: false, store: { get: (k, d) => kept.get(k) ?? d, set: (k, v) => kept.set(k, v) },
  toast(t) { toasts.push([game.missions.run?.time ?? 0, t]); }, sound: { say(key) { said.push([game.missions.run?.time ?? 0, key]); return true; }, sting() {}, setScene() {}, setMood() {}, beep() {}, click() {}, play() {}, radio: { queue: [] } },
  arsenal: { get level() { return combat.level.id; }, kinds: ['fighter', 'ace', 'heavy', 'drone', 'heli', 'lifter', 'jammer', 'gunship'] },
  begin(opts) { game.started = true; combat.reset(); combat.enabled = false; emit('begin', opts); }, end() { if (!game.started) return; game.started = false; combat.reset(); emit('end'); },
});
combat.toast = t => toasts.push([game.missions.run?.time ?? 0, t]); install(); const land = lay(flight, combat, game.scenery);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), v = new THREE.Vector3(), inp = { ...still };
function toward(p) { const f = flight; v.set(p.x - f.pos.x, p.y - f.pos.y, p.z - f.pos.z); const d = v.length(), ex = Math.atan2(v.dot(f.right), v.dot(f.forward)), ey = Math.asin(clamp(v.dot(f.up) / Math.max(d, 1), -1, 1)); inp.x = clamp(ex * 3, -1, 1); inp.y = clamp(ey * 3, -1, 1); return { d, ex, ey }; }
const SKILLS = { sharp: { stick: 1, wait: 0 }, fair: { stick: 0.8, wait: 2.5 }, slow: { stick: 0.6, wait: 5 } }; let skill = SKILLS.sharp, shot = -99;
const hand = process.env.TRAIT ? await (await import('./traitshand.mjs')).traitHand(process.env.TRAIT, { game, on, emit, skill: () => skill }) : null;          // (TRAIT=wr35: he flies that aircraft and uses what it alone can do; wr35:0 the same without)
const pilots = await act8Pilots({ game, combat, flight, inp, toward, skill: () => skill, fire: () => { if (combat.now - shot >= skill.wait) { shot = combat.now; combat.fireMissile(); } }, flares: () => { if (combat.inbound > 0 && combat.player.flares > 0) for (const m of combat.missiles) if (m.alive && m.target === PLAYER_TARGET && m.pos.distanceTo(flight.pos) < 1100) { combat.flare(); break; } } });

function fly(id, dice, { by = 'sharp', how = null, from = null, idle = false, limit = +(process.env.LIMIT || 900), each = null, lv = level } = {}) {
  const m = ACT.find(x => x.id === id); combat.setLevel(lv); seed(dice); said.length = toasts.length = 0; shot = -99; skill = SKILLS[by]; Object.assign(inp, still); pilots.reset(); hand?.begin(); game.begin({ mode: 'mission', mission: id, from }); hand?.begin();
  const c = combat, f = flight, run = game.missions.run, fn = pilots.of(m, how), parts = [], why = {}; let now = 0, was = -1, died = 0;
  while (!run.over && now < limit) {
    if (idle) { c.player.invuln = 60; Object.assign(inp, still); const g = game.missions.goal, a = Math.atan2(f.pos.z - g.z, f.pos.x - g.x) + 0.4; toward({ x: g.x + Math.cos(a) * 5500, y: 2600, z: g.z + Math.sin(a) * 5500 }); } else { fn(); inp.x *= skill.stick; inp.y *= skill.stick; }
    hand?.step(); const dt = 1 / 60 * (hand?.slow ?? 1); f.update(dt, c.player.dead ? still : inp); if (f.shift.lengthSq() > 0) { c.shift(f.shift); carrier.pos.add(f.shift); } if (carrier.on) carrier.pos.addScaledVector(carrier.vel, dt);
    land(dt); c.update(dt, inp, now); now += dt; if (run.phase !== was) { was = run.phase; parts.push(Math.round(now)); }
    if (c.player.losses > died) { died = c.player.losses; parts.push(`(down ${Math.round(now)})`); if (process.env.STRIKES) console.log(`STRIKE ${id} ${by} ${dice} ${Math.round(now)} part ${run.phase + 1} ${/Crashed/.test(toasts.at(-1)?.[1]) ? 'crash' : 'shot'} ${Math.round(f.pos.x - 32768)} ${Math.round(f.pos.y)} ${Math.round(f.pos.z - 32768)} over ${Math.round(f.pos.y - flight.ground(f.pos.x, f.pos.z))} way ${Math.round(Math.atan2(f.path.x, -f.path.z) * 57.3)} climb ${Math.round(Math.asin(f.path.y) * 57.3)}`); }
    emit('tick', dt, inp, now); each?.(run, now);
    if (show && Math.round(now * 60) % (+process.env.STEP || 600) === 0) { const j = game.missions.job; console.log(`  ${Math.round(now)} s part ${run.phase + 1} ${run.shown.text} ${run.shown.done}/${run.shown.total} left ${Math.round(run.shown.left ?? -1)} far ${Math.round(run.shown.far ?? -1)}, jet ${Math.round(f.pos.x - 32768)} ${Math.round(f.pos.y)} ${Math.round(f.pos.z - 32768)} foes ${c.alive} sites ${c.sitesAlive} damage ${Math.round(c.player.damage)} ammo ${c.player.ammo} target ${c.target?.k?.name ?? '-'} ${Math.round(c.target?.dist ?? 0)} lock ${c.lock.toFixed(1)} ${j?.tellTest?.() ?? ''}`); }
  }
  const r = run.result ?? run.abandon(), s = score(m, r); game.end(); void why;
  return { won: r.won, why: now >= limit ? 'too long' : r.why, time: r.time, total: s.total, rank: rank(m, s.total, r.won, r.resumed, lv), rows: s.rows, losses: r.losses, damage: Math.round(r.damage), kills: r.kills, parts, extra: r.extra, checkpoint: r.checkpoint, said: [...said], toasts: [...toasts] };
}
const line = r => `${r.won ? 'won ' + r.rank : 'LOST: ' + r.why} ${r.total} ${clock(r.time)}, parts at ${r.parts.map(t => (typeof t === 'number' ? clock(t) : t)).join(' ')}, down ${r.losses}, damage ${r.damage}, ${r.kills} jets, ${(r.extra ?? []).map(x => x.join(' ')).join(', ')}`;
const OF = { land: [0, 2], signet: [7, 8], works: [1, 4], count: [5, 9], skies: [3, 6] }, list = which === 'all' ? ACT : OF[which] ? OF[which].map(i => ACT[i]) : ACT.filter(m => which.split(',').includes(m.id));
if (!isReal) console.log('note: there is no the Charterlands yet: flown over the stand-in of tools/act8land.mjs');
if (process.env.DICE) { for (const m of list) { const r = fly(m.id, +process.env.DICE, { by: process.env.BY ?? 'sharp', how: process.env.HOW ?? null, idle: process.env.HOW === 'idle' }); console.log(m.name, line(r)); console.log(r.toasts.map(([t, w]) => `${Math.round(t)} ${w}`).join(' / ')); console.log(r.said.map(([t, k]) => `${Math.round(t)} ${k}`).join(' ')); console.log(r.rows.map(x => x.join(' ')).join(' | ')); } process.exit(0); }
// `points`: broken off in the middle of every part, and taken up again from every checkpoint
if (process.argv.includes('points')) {
  const clean = () => !game.missions.job && !combat.friends.some(f => f.pilot) && !carrier.on && !combat.enemies.some(e => e.ghost || e.alive) && combat.cruiser?.constructor.name === 'Cruiser' && combat.cruiser.slots.every((e, i) => e.own === combat.cruiser && e.fort === combat.cruiser.S.parts[i]) && combat.submarine.slots.every(e => e.own === combat.submarine);
  for (const m of list) for (let k = 0; k < m.phases.length; k++) {
    let n = 0; const lost = fly(m.id, 5 + k, { each: run => { if (run.phase === k && (run.st?.time ?? 0) > 6 && ++n > 0) combat.player.losses = 9; } }), c = lost.checkpoint; check(`${m.name}: broken off in part ${k + 1}, nothing of it is left`, clean() && lost.why === 'down', `${lost.why} ${game.missions.job} ${combat.cruiser?.constructor.name} ${combat.enemies.filter(e => e.alive || e.ghost).map(e => e.kind)}`);
    if (!k) { check('  and there is no checkpoint yet', !c); continue; } if (c?.phase !== k) { check(`  a checkpoint stands at part ${k + 1}`, false, JSON.stringify(c?.phase)); continue; }
    JSON.stringify(c); const again = fly(m.id, 6 + k, { from: c }); console.log(`     from part ${k + 1}: ${line(again)}`); check('  taken up again it can be won, and its first words are not said twice', again.won && !again.said.some(([, w]) => w === m.phases[0].start?.say), again.why);
  }
  check('no errors on the way', !errors.length, errors[0]); console.log(fails ? `FAILED ${fails}` : 'all passed'); process.exit(fails ? 1 : 0);
}
for (const m of list) {
  check(`${m.name}: its data is whole`, m.act === 8 && m.area === 'charter' && islands.some(i => i.name === m.goal.island) && m.medal?.name && m.medal.text && typeof m.plan === 'function' && JOBS_ACT[m.id] && m.checkpoints && m.ranks.hard, m.id);
  const keys = JSON.stringify(m).match(/"[a-z]\d\d[A-Z]\w*"/g) ?? [], lost = [...new Set(keys.map(k => k.slice(1, -1)))].filter(k => !LINES[k]); check('  every line it speaks is written', !lost.length, lost.join(' '));
  const p = m.plan(m); check('  its plan has a page for every line of the briefing, and an aim for every objective', p.lines.length === m.brief.length && p.aims.length === m.phases.filter(x => x.plan !== false).length, `${p.lines.length} ${m.brief.length} ${p.aims.length}`);
  const long = [], say = (w, n) => { if (w && w.length > n) long.push(`${w} (${w.length})`); }; for (const q of m.phases) { say(q.goal, 26); say(q.start?.toast, 36); say(q.done?.toast, 36); for (const t of q.tips ?? []) say(t.toast, 36); for (const g of q.groups ?? []) say(g.toast, 36); } say(m.suits.text, 100);
  check('  its words fit: goals 26 letters, notices 36, three lines of briefing', !long.length && m.brief.length >= 2 && m.brief.length <= 3 && !/must|only|locked|cannot|can't/i.test(m.suits.text), long.join(' | ') + ` ${m.brief.length}`); const wide = new Set();
  const all = new Set(); let won = 0, slowWon = 0;
  for (const by of ['sharp', 'fair', 'slow']) for (let k = 1; k <= flights; k++) { const r = fly(m.id, k * 7, { by }); if (r.won && by !== 'slow') won++; if (r.won && by === 'slow') slowWon++; for (const [, s] of r.said) all.add(s); for (const [, t] of r.toasts) if (t.length > 36 && !/you.re down|^Hit from|^Low over/.test(t)) wide.add(`${t} (${t.length})`); console.log(`     ${by}: ${line(r)}`); if (r.won && Math.abs(r.rows.reduce((n, x) => n + x[2], 0) - r.total) > 2) check('  the table adds up', false, JSON.stringify(r.rows)); }
  check(`  won by who can fly (${won} of ${2 * flights}), and by the slow one ${slowWon} of ${flights}`, won >= 2 * flights - Math.max(1, flights / 2) && (level === 'hard' || slowWon >= flights / 2));
  check('  nor is any notice of its class too long', !wide.size, [...wide].join(' | '));
  const idle = fly(m.id, 3, { idle: true, limit: 700 }); console.log('     left alone:', line(idle)); check('  nobody wins it by looking on', !idle.won, clock(idle.time));
  const pack = +m.brief[0].slice(1, 3), mute = Object.keys(LINES_EIGHT).filter(k => +k.slice(1, 3) === pack && !/Brief|End/.test(k) && !all.has(k)); if (mute.length) console.log('     not heard in these flights:', mute.join(' '));
  check('  nothing of it is left when it is over', !game.missions.job && !combat.friends.some(f => f.pilot) && !carrier.on);
}
check('no errors on the way', !errors.length, errors[0]);
console.log(fails ? `FAILED ${fails}` : 'all passed'); process.exit(fails ? 1 : 0);
