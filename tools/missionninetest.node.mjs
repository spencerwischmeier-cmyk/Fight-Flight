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
const isles = buildIslands(), G = (x, z) => heightAt(isles, x, z), said = [], toasts = [], ended = [], moods = [];
Object.assign(game, {
  scenery: { islands: isles.map(s => ({ name: s.name, x: s.x, z: s.z })), base: { x: 36900, z: 27700, height: 30, heading: 0, island: 'Harrow' }, setSky() { return true; }, prepareSky() {}, heightAt: G },
  flight, combat, world, rig: {}, ui: { start: el() }, params: new URLSearchParams(''), started: false,
  store: { get: (k, d) => kept.get(k) ?? d, set: (k, v) => kept.set(k, v) },
  toast(t) { toasts.push(t); }, sound: { say(key) { said.push(key); return true; }, sting() {}, setScene() {}, setMood(m) { moods.push(m); }, beep() {}, click() {}, radio: { queue: [] } },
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
const under = (reach = [0, 500, 1000, 1500, 2000]) => { const f = flight; let h = 0; for (const s of reach) h = Math.max(h, G(f.pos.x + f.forward.x * s, f.pos.z + f.forward.z * s)); return h; };
function flares() { const c = combat; if (c.inbound > 0 && c.player.flares > 0) for (const m of c.missiles) if (m.alive && m.target === PLAYER_TARGET && m.pos.distanceTo(flight.pos) < 1100) { c.flare(); break; } }

// the escort: whoever is nearest a transport, fighters and aces before drones
// (`tired`: one missile in every so many seconds and half the stick, a stand-in for somebody's first try)
let tired = 0, shotAt = -99;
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
    if (tired) { inp.x *= 0.5; inp.y *= 0.5; }
    if (c.locked && (!tired || c.now - shotAt > tired)) { shotAt = c.now; c.fireMissile(); }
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
      if (c.locked) c.fireMissile();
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
    if (show && run.seen > (run._s ?? 0)) { run._s = run.seen; console.log('  seen at', Math.round(now), 's, by', [...game.missions.awake].join(' '), 'from', Math.round(f.pos.x - 19000), Math.round(f.pos.z - 47800), 'agl', Math.round(f.agl)); }
    each?.(run, now);
    if (until?.(run)) break;
  }
  const r = run.result ?? run.abandon(), s = score(m, r), cp = r.checkpoint ?? run.checkpoint;
  const out = { ...r, checkpoint: cp, score: s.total, rows: s.rows, rank: rank(m, s.total, r.won, r.resumed, r.level), top: Math.round(top), toasts: toasts.slice(), said: said.slice() };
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
  if (m === m8) check(`${m.name}: the transports across are counted, paid for and on the debrief`, rs.every(r => !r.won || (r.wards === 3 && r.across === 3 - r.wardsLost && r.rows.some(x => x[0] === 'Transports across' && x[2] === r.across * 1200))), JSON.stringify(rs[0].rows.find(x => x[0] === 'Transports across')));
}

{
  // a first try: slow hands and one missile every six or nine seconds
  for (const t of [6, 9]) { tired = t; shotAt = -99; const r = fly(m8, t, escortPilot); tired = 0; console.log(`     one missile in ${t} s:`, line(m8, t, r).trim()); if (t === 6) check(`${m8.name}: a slow pilot can still get some of them across, and ranks lower for it`, r.won ? r.score < m8.flown[0].score : r.why === 'convoy', `${r.rank} ${r.score}`); }
}
const isFriend = f => f.pilot != null;
{
  // the escort, left alone: every transport is lost and the mission with them. And nobody's wingman: they take no orders
  let ordered = null, named = null;
  const r = fly(m8, 1, null, { idle: true, each: (run, now) => { if (now > 5 && ordered === null) { ordered = combat.order('cover'); named = combat.friends.filter(isFriend).map(f => f.name).join(', '); } } });
  console.log('     left alone:', line(m8, 1, r).trim());
  // (chance has a say: about one flight in forty leaves a single transport afloat. Two more flights then, and both must be lost)
  const gone = q => !q.won && q.why === 'convoy' && q.wardsLost === 3 && q.time > 60 && q.said.includes('m8Lost'), sunkAll = gone(r) || [2, 3].every(k => gone(fly(m8, k, null, { idle: true })));
  check(`${m8.name}: left alone the transports are all shot down, and that loses it`, sunkAll, JSON.stringify({ why: r.why, lost: r.wardsLost, time: Math.round(r.time) }));
  check(`${m8.name}: the transports have their own names, take no orders and are handed back as they were`, named === 'Drover One, Drover Two, Drover Three' && ordered === false && combat.friends.every(f => !f.pilot && /^Ember/.test(f.name) && f.k.burner), `${named}; ${combat.friends.map(f => f.name).join(', ')}`);
  check(`${m8.name}: a checkpoint is noted with the transports as they were`, r.checkpoint?.phase >= 1 && r.checkpoint.keep.convoy.hp.length === 3 && r.checkpoint.keep.convoy.along > 8000, JSON.stringify(r.checkpoint?.keep.convoy));
  const cp = r.checkpoint, up = cp.keep.convoy.hp.filter(h => h > 0).length;
  let began = null;
  const b = fly(m8, 2, escortPilot, { from: cp, each: run => { began ??= { along: game.missions.convoy.facts.along, alive: game.missions.convoy.alive, near: Math.round(game.missions.convoy.lead.pos.distanceTo(flight.pos)), phase: run.phase }; } });
  console.log('     from the checkpoint:', line(m8, 2, b).trim(), JSON.stringify(began));
  check(`${m8.name}: taken up again from there, it goes on with the transports that were left, and is no better than an A`, b.resumed && began.alive === up && Math.abs(began.along - cp.keep.convoy.along) < 200 && began.near < 2500 && b.wards === 3 && b.across <= up && b.rank !== 'S' && b.time > cp.tally.time, JSON.stringify({ began, up, rank: b.rank }));
}
{
  // the low run: flown high every post is woken, and it costs the rank; down on the deck and clear of the rings, none is
  const hi = fly(m9, 1, lowPilot(400)), lo = m9.flown[0];
  console.log('     flown high:', line(m9, 1, hi).trim());
  check(`${m9.name}: flown at 400 m the radars find the jet and fighters come; flown low nobody does`, hi.seen >= 3 && lo.seen === 0 && lo.unseen && !hi.unseen && hi.score < lo.score - 2500 && hi.said.includes('m9Seen') && !lo.said.includes('m9Seen'), `seen ${hi.seen} against ${lo.seen}, ${hi.score} points against ${lo.score}`);
  check(`${m9.name}: the debrief says whether the radars saw the jet`, lo.rows.some(x => x[0] === 'Seen by radar' && x[1] === 'Never' && x[2] === 1500) && hi.rows.some(x => x[0] === 'Seen by radar' && x[2] === -800 * Math.min(hi.seen, 2)));
  // asleep, nothing on the ground fires at a jet that flies right past; and one blast takes the three tanks
  let shots = 0, dozed = 0;
  const stop = on('foeGun', () => { if (!game.missions.awake.size) shots++; });
  const r = fly(m9, 2, lowPilot(), { each: () => { if (!game.missions.awake.size) dozed = Math.max(dozed, game.missions.targets.filter(e => dozing(e)).length); } });
  stop();
  check(`${m9.name}: twelve things on the ground, the armed ones asleep and silent until something wakes them`, dozed === 5 && shots === 0 && r.sites === undefined && r.wrecked >= 3, `${dozed} dozing, ${shots} rounds fired asleep`);
  // the quiet music goes with being hidden, and the usual music comes back when he is found or it is over
  moods.length = 0; fly(m9, 1, lowPilot()); const quiet = moods.join(' '); moods.length = 0; fly(m9, 1, lowPilot(400)); const loud = moods.join(' ');
  check(`${m9.name}: the low music plays while nobody has found the jet, once each way`, quiet === 'low ' && loud === 'low ', `"${quiet}" and "${loud}"`);
  check(`${m9.name}: Sundial says so when nobody saw a thing, and a low pass is called through the gap`, lo.said.includes('m9Ghost') && !hi.said.includes('m9Ghost') && lo.said.includes('m9Gap') && hi.said.includes('m9High'), lo.said.join(' '));
  // shot down on the way in: taken up again low, with nobody looking for a while
  let up = null, died = false;
  const d = fly(m9, 3, lowPilot(), { each: (run, now) => { if (!died && now > 20) { died = true; combat._hurt?.(200, 'hit'); } if (died && up === null && !combat.player.dead) up = { y: Math.round(flight.pos.y), rest: Math.round(game.missions.watch.rest), m: game.missions.watch.m }; } });
  check(`${m9.name}: shot down on the way in, it goes on low and unwatched, and can still be flown unseen`, up && up.y < 145 && up.rest >= 9 && up.m === 0 && d.won && d.seen === 0, JSON.stringify(up) + ` seen ${d.seen}`);
  // lost in the last part: taken up again there, with the island awake, the fuel gone and what was standing still standing
  const l = fly(m9, 1, lowPilot(), { each: run => { if (run.phase === 2 && run.st?.time > 3 && !run.over) { for (let i = 0; i < 9 && !run.over; i++) { combat.player.losses++; } } } });
  let had = null;
  const b = fly(m9, 2, lowPilot(), { from: l.checkpoint, each: run => { had ??= { phase: run.phase, targets: game.missions.targets.length, fuel: game.missions.targets.filter(e => e.kind === 'fuel').length, dozing: game.missions.targets.filter(e => dozing(e)).length, y: Math.round(flight.pos.y) }; } });
  console.log('     from the checkpoint:', line(m9, 2, b).trim(), JSON.stringify(had));
  check(`${m9.name}: lost on the way out, it is taken up again there: no fuel, everything awake, and an A at best`, !l.won && l.why === 'down' && l.checkpoint.phase === 2 && had.targets === 9 && had.fuel === 0 && had.dozing === 0 && had.y < 200 && b.won && b.rank !== 'S' && b.wrecked === 3, JSON.stringify({ why: l.why, rank: b.rank }));
}
{
  // checkpoints in the older missions: each of 4 to 7 can be taken up again where it had got to
  const kill = when => ({ each: run => { if (when(run) && !run.over) combat.player.losses = 9; } });
  const rows = [];
  for (const [id, when, want] of [['salt-road', run => run.phase === 1 && run.st?.time > 2, { phase: 1 }], ['midnight-hold', run => run.st?.time > 100, { phase: 0, at: 90 }], ['cold-morning', run => run.phase === 1 && run.st?.time > 2, { phase: 1 }], ['long-shadows', run => run.phase === 1 && run.st?.time > 2, { phase: 1 }]]) {
    const m = MISSIONS.find(x => x.id === id);
    let l = null, tidy = null;
    // (the first part is skipped by hand: what is wanted here is only how the mission stood when it was lost)
    l = fly(m, 1, () => { Object.assign(inp, still); }, { idle: true, limit: 700, each: (run, now) => {
      combat.player.invuln = 60;
      if (id !== 'midnight-hold' && run.phase === 0 && now > 6) { for (const e of combat.enemies) if (e.alive && (id !== 'cold-morning' || e.kind === 'radar' || !e.site) && (!e.ship || e.kind !== 'escort')) combat._kill(e, 'missile'); }
      if (when(run) && !run.over) combat.player.losses = 9;
    } });
    const cp = l.checkpoint, ok = !l.won && cp && cp.phase === want.phase && (cp.at || 0) === (want.at ?? 0);
    let had = null;
    const b = ok ? fly(m, 2, () => { Object.assign(inp, still); }, { idle: true, limit: 40, from: cp, each: (run, now) => { if (now > 6) had ??= { phase: run.phase, t: Math.round(run.st?.time ?? -1), ships: combat.shipsAlive - combat.sitesAlive, sites: game.missions.targets.length, jets: combat.alive, kills: run.kills, time: Math.round(run.time), lives: run.lim.lives, losses: run.losses }; } }) : null;
    console.log(`     ${m.name}: lost in part ${l.phase + 1}, taken up at part ${(cp?.phase ?? -1) + 1}${cp?.at ? ' + ' + cp.at + ' s' : ''}: ${JSON.stringify(had)}`);
    check(`${m.name}: lost part of the way through, it can be taken up again there, with the kills and the time so far`, ok && had?.phase === want.phase && had.kills === cp.tally.kills && had.time > cp.tally.time && (id !== 'midnight-hold' || had.t >= 92) && (id !== 'cold-morning' || had.sites === 7) && (id !== 'salt-road' || had.ships >= 1), l.why);
  }
  const early = fly(MISSIONS.find(m => m.id === 'long-shadows'), 1, null, { idle: true, limit: 20, each: (run, now) => { if (now > 5) combat.player.losses = 9; } });
  check('a mission lost in its first part has no checkpoint, and the first three missions have none at all', early.checkpoint === null && MISSIONS.slice(0, 3).every(m => !m.checkpoints) && MISSIONS.slice(3).every(m => m.checkpoints), String(early.checkpoint));
  check('the debrief: lost past a checkpoint it offers it first, and the start beside it', (() => {
    fly(m9, 1, lowPilot(), { each: run => { if (run.phase === 1) combat.player.losses = 9; } });
    const a = els.get('db-from').hidden === false && ui('db-again') === 'From the start' && /part 2 of 3/.test(ui('db-note')) && els.get('db-next').hidden === true;
    fly(MISSIONS[0], 1, null, { idle: true, limit: 20, each: (run, now) => { if (now > 5) combat.player.losses = 9; } });
    return a && els.get('db-from').hidden === true && ui('db-again') === 'Fly again';
  })(), ui('db-note'));
  const t = ended.filter(e => e.id === 'low-tide');
  check('how many tries a mission has taken goes with the news of it, and starts again after a win', t.length > 3 && t[0].tries === 1 && ended.some(e => e.tries > 1), t.map(e => e.tries).join(' '));
}
{
  // the sums, with no fight at all
  const w = new Watch(() => true, 'normal'), far = { x: 6000, z: 0, live: true }, r = { x: 1500, z: 0, live: true };
  let t = 0, by = null; while (!by && t < 30) { by = w.update(dt, 100, [r]); t += dt; }
  const low = t; w.m = 0; t = 0; by = null; while (!by && t < 30) { by = w.update(dt, 400, [far]); t += dt; }
  check('low, a radar close by takes about four or five seconds to be sure; high, one six kilometres off takes under three', low > 3.8 && low < 6 && t < 3 && w.update(dt, 100, [far]) === null, `${low.toFixed(1)} s and ${t.toFixed(1)} s`);
  w.m = 0.9; for (let i = 0; i < 60 * 8; i++) w.update(dt, 100, [{ x: 3000, z: 0, live: true }]);
  check('out of its beam it forgets in a few seconds; behind land it never saw the jet', w.m === 0 && (() => { const b = new Watch(() => false); for (let i = 0; i < 600; i++) if (b.update(dt, 900, [r])) return false; return b.m === 0; })());
  const L = new Line(m8.convoy, { x: 36900, z: 27700 }), a = L.place(0, 0, {}), z = L.place(0, L.length, {}), R = L.place(2, 190, {});
  check('the escort\'s line: from one end to the other, over the sea until the last of it, in about three and a half minutes', Math.round(a.x - 36900) === m8.convoy.from.x && Math.round(z.x - 36900) === m8.convoy.to.x && L.length / L.speed > 180 && L.length / L.speed < 230 && Array.from({ length: 80 }, (_, i) => L.place(0, i / 100 * L.length, {})).every(p => G(p.x, p.z) < 200) && Math.round(Math.hypot(R.x - a.x, R.z - a.z)) === 330, `${Math.round(L.length)} m, ${Math.round(L.length / L.speed)} s`);
  // the way in of the low run, walked at 110 m: clear of every ring except where the briefing says to be quick, and clear of the land
  const K = { x: 19000, z: 47800 }, ph = m9.phases[0], pts = [m9.start.at, ...ph.via, { x: -1400, z: 1000 }], dishes = ph.groups[0].sites.filter(s => s.kind === 'radar');
  let worst = 0, inBeam = 0, sound = true;
  for (let i = 1; i < pts.length; i++) { const p = pts[i - 1], q = pts[i], n = Math.ceil(Math.hypot(q.x - p.x, q.z - p.z) / 50); for (let j = 0; j <= n; j++) { const x = p.x + (q.x - p.x) * j / n, zz = p.z + (q.z - p.z) * j / n; worst = Math.max(worst, G(K.x + x, K.z + zz)); if (dishes.some(d => Math.hypot(d.x - x, d.z - zz) < BEAM.reach && !landBetween(isles, { x: K.x + d.x, y: G(K.x + d.x, K.z + d.z) + 30, z: K.z + d.z }, { x: K.x + x, y: 110, z: K.z + zz }))) inBeam++; } }
  check('the low run\'s way in, mark to mark: over water, and out of every radar\'s sight', worst < 60 && inBeam === 0, `highest ground under it ${Math.round(worst)} m, ${inBeam * 50} m of it in a beam`);
}
console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
