// The second act (src/mission-act2.js) flown in plain Node: the real fight, jet, islands and mission wiring behind a stand-in page, by the
// pilots of tools/missionpilots.mjs. Long Swell (two ways: the tenders first, and staying with the ship), Small Light.
// usage: node tools/missionact2test.node.mjs [level, default normal] [flights, default 2] [show]    ONLY=long-swell:dice:how BY=slow for one
import * as THREE from 'three';
import { Flight } from '../src/flight.js';
import { Combat, PLAYER_TARGET } from '../src/combat.js';
import { MISSIONS } from '../src/mission-data.js';
import { ACT_TWO } from '../src/mission-act2.js';
import { score, clock, wrap } from '../src/mission-logic.js';
import { buildIslands, heightAt, landBetween } from '../src/island-shape.js';
import { glide } from '../src/mission-drover.js';
import { act2Pilots } from './missionpilots.mjs';

const el = () => ({ hidden: false, textContent: '', style: {}, dataset: {}, classList: { toggle() {}, add() {}, remove() {} }, firstChild: { textContent: '' }, lastChild: { textContent: '' }, children: [], firstElementChild: null,
  addEventListener(type, fn) { (this.heard ??= {})[type] = fn; }, append(...x) { this.children.push(...x); }, focus() {}, setAttribute() {}, closest() { return el(); }, querySelector() { return null; }, querySelectorAll() { return []; } });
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
combat.onEvent = (name, a, b, c) => emit(name, a, b, c); combat.setEnabled(false); combat.setLevel(level);
const kept = new Map([['missions', JSON.stringify(Object.fromEntries([...MISSIONS, ...ACT_TWO].map(m => [m.id, { cleared: true, rank: 'C', score: 1 }])))]]);
const isles = buildIslands(), G = (x, z) => heightAt(isles, x, z), said = [], toasts = [], skies = [], ended = [];
const carrier = { on: false, pos: new THREE.Vector3(), vel: new THREE.Vector3(), place(o) { this.on = true; this.pos.set(o.x, 0, o.z); this.vel.set(-Math.sin(o.heading) * o.speed, 0, -Math.cos(o.heading) * o.speed); }, remove() { this.on = false; } };
Object.assign(game, {
  carrier, scenery: { islands: isles.map(s => ({ name: s.name, x: s.x, z: s.z })), base: { x: 36900, z: 27700, height: 30, heading: 0, island: 'Harrow' }, setSky(s) { skies.push(s); return true; }, changeSky(n, s) { skies.push(`${n} over ${s}`); return true; }, prepareSky() {}, heightAt: G },
  flight, combat, world, rig: {}, ui: { start: el() }, params: new URLSearchParams(''), started: false, store: { get: (k, d) => kept.get(k) ?? d, set: (k, v) => kept.set(k, v) },
  toast(t) { toasts.push(t); }, sound: { say(key) { said.push(key); return true; }, sting() {}, setScene() {}, setMood() {}, beep() {}, click() {}, play() {}, radio: { queue: [] } },
  arsenal: { get level() { return combat.level.id; }, kinds: ['fighter', 'ace', 'heavy', 'drone', 'heli', 'lifter', 'jammer', 'gunship'] },
  begin(opts) { game.started = true; combat.reset(); combat.enabled = false; emit('begin', opts); }, end() { if (!game.started) return; game.started = false; combat.reset(); emit('end'); },
});
combat.toast = t => toasts.push(t); install();
combat.ground = G; combat.landBetween = (a, b) => landBetween(isles, a, b); flight.ground = G; on('mission:end', r => ended.push(r)); if (show) on('crash', (v, what) => console.log(`  CRASH ${what} at ${Math.round(flight.pos.x)} ${Math.round(flight.pos.y)} ${Math.round(flight.pos.z)}, ground ${Math.round(G(flight.pos.x, flight.pos.z))}`));

const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), v = new THREE.Vector3(), inp = { ...still };
function toward(p) { const f = flight; v.set(p.x - f.pos.x, p.y - f.pos.y, p.z - f.pos.z); const d = v.length(), ex = Math.atan2(v.dot(f.right), v.dot(f.forward)), ey = Math.asin(clamp(v.dot(f.up) / Math.max(d, 1), -1, 1)); inp.x = clamp(ex * 3, -1, 1); inp.y = clamp(ey * 3, -1, 1); return { d, ex, ey }; }
const SKILLS = { sharp: { stick: 1, wait: 0 }, fair: { stick: 0.8, wait: 2.5 }, slow: { stick: 0.6, wait: 5 } };
let skill = SKILLS.sharp, shot = -99;
const pilots = act2Pilots({ game, combat, flight, inp, toward, skill: () => skill, fire: () => { if (combat.now - shot >= skill.wait) { shot = combat.now; combat.fireMissile(); } },
  flares: () => { if (combat.inbound > 0 && combat.player.flares > 0) for (const m of combat.missiles) if (m.alive && m.target === PLAYER_TARGET && m.pos.distanceTo(flight.pos) < 1100) { combat.flare(); break; } } });

function fly(id, dice, { by = 'sharp', how = null, from = null, until = null, each = null, limit = 900, idle = false } = {}) {
  const m = [...ACT_TWO, ...MISSIONS].find(x => x.id === id); seed(dice); said.length = toasts.length = skies.length = 0; shot = -99; skill = SKILLS[by]; pilots.reset();
  if (!game.missions.start(id, from)) return null;
  const c = combat, f = flight, run = game.missions.run, fn = pilots.of(m, how), parts = []; let now = 0, was = -1, worth = 1;
  while (!run.over && now < limit) {
    if (idle) { c.player.invuln = 60; Object.assign(inp, still); } else { fn(); inp.x *= skill.stick; inp.y *= skill.stick; }
    f.update(dt, c.player.dead ? still : inp);
    if (f.shift.lengthSq() > 0) { c.shift(f.shift); carrier.pos.add(f.shift); }
    if (carrier.on) carrier.pos.addScaledVector(carrier.vel, dt);
    c.update(dt, inp, now); now += dt; if (run.phase !== was) { was = run.phase; parts.push(Math.round(now)); }
    emit('tick', dt, inp, now); worth = Math.min(worth, game.missions.job?.worth ?? 1);
    if (show && Math.round(now * 60) % (+process.env.STEP || 600) === 0) { const j = game.missions.job; console.log(`  ${Math.round(now)} s part ${run.phase + 1} jet ${Math.round(f.pos.x)} ${Math.round(f.pos.y)} ${Math.round(f.pos.z)}, foes ${c.alive}, damage ${Math.round(c.player.damage)}, ammo ${c.player.ammo}; ${id === 'long-swell' ? `worth ${j?.worth?.toFixed(2)} alone ${Math.round(j?.alone ?? 0)} hits ${j?.hits} tenders ${j?.afloat} sent ${j?.sent} wings ${j?.wings.map(w => `${w.alive ? Math.round(w.hp) : 'gone'}/${w.kills}/${Math.round(w.dist)}`)} three ${j?.three.map(e => e.alive ? Math.round(e.dist) : 'x')} hunters ${j?.hunters.list.length}` : id === 'following-sea' ? `leg ${j?.leg} range ${Math.round(j?.range ?? 0)} sure ${(j?.m1 ?? 0).toFixed(2)} noticed ${j?.noticed} look ${(j?.look ?? 0).toFixed(1)} at ${j?.courier ? [j.courier.pos.x, j.courier.pos.y, j.courier.pos.z, j.courier.speed].map(Math.round) : '-'} speed ${Math.round(f.speed)}` : id === 'lights-out' ? `lit ${(j?.lit ?? 0).toFixed(1)} in light ${j?.inLight.toFixed(0)} lamps ${j?.lights.left} hulls ${j?.hulls.filter(e => e.alive).length} targets ${game.missions.targets.filter(e => e.alive).map(e => e.kind)} boat ${j?.boat.stage} hp ${Math.round(j?.drover?.hp ?? 0)}` : id === 'evensong' ? `sent ${j?.sent} leaving ${j?.leaving.size} home ${j?.spared} scared ${Math.max(0, j?.scared ?? 0).toFixed(0)} boss ${j?.boss ? Math.round(j.boss.hp) : '-'} ${j?.his} friends ${c.friends.filter(x => x.alive).map(x => x.name)}` : `${j?.stage ?? 'seek'} s ${Math.round(j?.s ?? 0)} heard ${(j?.sure ?? 0).toFixed(2)} hp ${Math.round(j?.drover?.hp ?? 0)} helis ${j?.helis?.filter(e => e.alive).length} facts ${JSON.stringify(j?.facts)} home ${j?.home} up ${c.enemies.filter(e => e.alive && !e.ship).map(e => e.kind + Math.round(e.dist))}`}`); }
    each?.(run, now); if (until?.(run, now)) break;
  }
  const r = run.result ?? run.abandon(), s = score(m, r); game.end();
  return { won: r.won, why: r.why, time: r.time, total: s.total, rows: s.rows, losses: r.losses, damage: Math.round(r.damage), kills: r.kills, friends: r.friendKills, parts, leaks: r.leaks, sunk: r.sunk, extra: r.extra, checkpoint: r.checkpoint, worth, said: [...said], toasts: [...toasts], skies: [...skies] };
}
const line = r => `${r.won ? 'won' : 'lost: ' + r.why} ${r.total}, ${clock(r.time)}, parts at ${r.parts.map(t => clock(t)).join(' ')}, shot down ${r.losses}, damage ${r.damage}, ${r.kills} jets (${r.friends} by friends), ${r.sunk} sunk, ${r.leaks} hits, ${(r.extra ?? []).map(x => x.join(' ')).join(', ')}`;
const now0 = run => run.st?.time > 2;          // (they fall asleep in the first second of it)
const sum = r => Math.abs(r.rows.reduce((n, x) => n + x[2], 0) - r.total) < 2;
if (process.env.ONLY) { const [id, dice, how] = process.env.ONLY.split(':'), r = fly(id, +dice, { by: process.env.BY ?? 'sharp', how, idle: how === 'idle' }); console.log(line(r), id === 'long-swell' ? `(her two were worth ${r.worth.toFixed(2)} at the least)` : ''); console.log(r.toasts.join(' / ')); console.log(r.said.join(' ')); console.log(r.rows.map(x => x.join(' ')).join(' | ')); process.exit(0); }

// ---- the list: the second act's numbers go on from the first's, and Nightwharf opens it
{
  const L = game.missions.list; check('the list has both acts, numbered on', L.length >= MISSIONS.length + ACT_TWO.length && L[10]?.number === 11 && L[10].act === 2 && L[11].number === 12, JSON.stringify(L.slice(9).map(x => [x.number, x.id])));
  check('the first act alone is the campaign still (nobody who had finished it has it taken away)', game.missions.campaign.done && game.missions.campaign.missions === MISSIONS.length);
  check('each is marked as of the second act, with checkpoints and a way home', ACT_TWO.every(m => m.act === 2 && m.checkpoints && m.phases.at(-1).mood === 'home' && m.phases.at(-1).to));
}
const PART = process.env.PART, part = id => !PART || PART === id;          // (PART=evensong: that mission's checks only)
// ---- Long Swell
if (part('long-swell')) {
  const A = []; for (let k = 1; k <= flights; k++) { const r = fly('long-swell', k * 7); A.push(r); console.log('     Long Swell, tenders first, sharp:', line(r)); }
  const r = A.find(x => x.won); check('Long Swell: whoever goes for the tenders can win it', !!r);
  if (r) {
    check('  its story is heard, in both voices', ['a21Go', 'w21Stay', 'v21All', 'a21All', 'v21Home', 'a21Three', 'w21Hit', 'a21Quiet', 'a21Home'].every(k => r.said.includes(k)), ['a21Go', 'w21Stay', 'v21All', 'a21All', 'v21Home', 'a21Three', 'w21Hit', 'a21Quiet', 'a21Home'].filter(k => !r.said.includes(k)).join(' '));
    check('  Ember Two goes down, whatever he does', r.toasts.includes('Ember Two is down')); check('  the table adds up', sum(r), JSON.stringify(r.rows));
  }
  const B = fly('long-swell', 9, { how: 'stay' }); console.log('     staying with the ship until the sky is clear, then the tenders:', line(B)); check('  and whoever stays with her can win it too', B.won, B.why);
  const idle = fly('long-swell', 3, { idle: true, limit: 1500 }); console.log('     left alone:', line(idle)); check('  left alone the Morrow is lost, with a reason in words', !idle.won && idle.why === 'leak', idle.why);
  check('  and in some five minutes', idle.time > 200 && idle.time < 420, clock(idle.time)); check('  who plays never notices that they tire', A.every(x => x.worth === 1), A.map(x => x.worth).join(' '));
  const slow = fly('long-swell', 13, { by: 'slow' }); console.log('     slow:', line(slow));
  const lost = fly('long-swell', 5, { each: run => { if (run.phase === 1) combat.player.losses = 9; } }), k = lost.checkpoint; check('  a checkpoint stands after the tenders, with her hits', k?.phase === 1 && k.keep.job.hits === lost.leaks, JSON.stringify(k?.keep));
  if (k) { const again = fly('long-swell', 6, { from: k }); console.log('     from the checkpoint:', line(again)); check('  taken up again it can be won, and its first part is not flown twice', again.won && !again.said.includes('a21Go') && again.said.includes('w21Hit'), again.said.join(' ')); }
}
// ---- Small Light
if (part('small-light')) {
  let up = true; for (let s = -7000; s < 0; s += 10) if (glide(s + 10) > glide(s) + 1e-9 || glide(s) < 4.5) up = false; check('Small Light: the way down to the water only ever goes down, and ends on it', up && glide(-100) < 5.2);
  const A = []; for (let k = 1; k <= Math.max(flights, 3); k++) { let low = 1e9, sat = 0, still0 = 1e9; const r = fly('small-light', k * 7, { each: () => { const j = game.missions.job, d = j?.drover; if (d?.alive) { low = Math.min(low, d.pos.y); if (j.stage === 'sat') { sat += dt; still0 = Math.min(still0, Math.hypot(d.pos.x - j.raft.x, d.pos.z - j.raft.z)); } } } }); r.low = low; r.sat = sat; r.off = still0; A.push(r); console.log('     Small Light, sharp:', line(r), `; Drover ${low.toFixed(1)} m at the lowest, ${sat.toFixed(0)} s on the water, ${still0.toFixed(0)} m from the raft`); }
  const r = A.find(x => x.won); check('Small Light: found, fetched and home', !!r);
  if (r) {
    check('  Drover comes down on the water beside him, sits, and goes', r.low > 3.5 && r.low < 5.5 && r.sat > 30 && r.off < 25, `${r.low} ${r.sat} ${r.off}`);
    check('  its story is heard, in all four voices', ['a22Go', 'w22Found', 'd22In', 'v22Name', 'a22Voice', 'd22Down', 'd22Aboard', 'd22Up', 'w22Tea', 'v22Courier', 'a22Think'].every(k => r.said.includes(k)), r.said.join(' ')); check('  the mist lifts as they go', r.skies.includes('dusk over 40')); check('  the table adds up', sum(r), JSON.stringify(r.rows));
  }
  const idle = fly('small-light', 3, { idle: true, limit: 500 }); console.log('     left alone:', line(idle)); check('  left alone, their helicopters get there first', !idle.won && idle.why === 'taken', idle.why);
  const duck = fly('small-light', 21, { how: 'idle after' }); console.log('     found, and then nobody covers Drover:', line(duck)); check('  and nobody covering him loses Drover', !duck.won && duck.why === 'drover', duck.why);
  const slow = fly('small-light', 13, { by: 'slow' }); console.log('     slow:', line(slow));
  const lost = fly('small-light', 5, { each: run => { if (run.phase === 2) combat.player.losses = 9; } }), k = lost.checkpoint; check('  a checkpoint stands as he leaves the water', k?.phase === 2 && k.keep.job.hp > 0, JSON.stringify(k));
  if (k) { const again = fly('small-light', 6, { from: k }); console.log('     from the checkpoint:', line(again)); check('  taken up again it can be won', again.won && !again.said.includes('a22Go'), again.said.join(' ')); }
}
// ---- Following Sea
if (part('following-sea')) {
  const A = []; for (let k = 1; k <= Math.max(flights, 3); k++) { let near = 1e9, far = 0; const r = fly('following-sea', k * 7, { each: run => { const j = game.missions.job; if (run.phase >= 1 && run.phase <= 3 && j?.courier) { near = Math.min(near, j.range); far = Math.max(far, j.range); } } }); A.push(r); console.log('     Following Sea, sharp:', line(r), `; between ${Math.round(near)} and ${Math.round(far)} m behind it`); }
  const r = A.find(x => x.won); check('Following Sea: followed all the way, and home', !!r);
  if (r) { const all = ['a23Off', 'a23Rules', 'v23Boy', 'a23Round', 'a23Sound', 'a23Two', 'c23Behind', 'v23Nobody', 'a23Lied', 'v23After', 'a23There', 'a23Polite', 'a23Home']; check('  its story is heard, in all three voices', all.every(k => r.said.includes(k)), all.filter(k => !r.said.includes(k)).join(' ')); check('  the table adds up', sum(r), JSON.stringify(r.rows)); check('  it gets dark as he goes home', r.skies.includes('dusk over 40')); }
  const crowd = fly('following-sea', 7, { how: 'crowd' }); console.log('     right behind it:', line(crowd)); check('  whoever sits on its tail is seen', !crowd.won && crowd.why === 'seen', crowd.why);
  const slowly = fly('following-sea', 7, { how: 'dawdle' }); console.log('     too far behind:', line(slowly)); check('  and whoever dawdles loses it', !slowly.won && slowly.why === 'gone', slowly.why);
  const slow = fly('following-sea', 13, { by: 'slow' }); console.log('     slow:', line(slow));
  const lost = fly('following-sea', 5, { each: run => { if (run.phase === 2 && run.time > 140) combat.player.losses = 9; } }), k = lost.checkpoint; check('  a checkpoint stands at the north cliffs', k?.phase === 2 && k.keep.job.leg >= 3, JSON.stringify(k?.keep.job));
  if (k) { let first = null; const again = fly('following-sea', 6, { from: k, each: (run, now) => { if (now > 3) first ??= game.missions.job.range; } }); console.log('     from the checkpoint:', line(again), `; ${Math.round(first)} m behind it as it begins`); check('  taken up again he is behind it, and it can be won', again.won && first > 900 && first < 3200, String(first)); }
}
// ---- Lights Out
if (part('lights-out')) {
  const A = []; for (let k = 1; k <= Math.max(flights, 3); k++) { let awake = 0, dark = 0; const r = fly('lights-out', k * 7, { each: run => { const j = game.missions.job; if (run.phase === 0 && now0(run)) for (const e of j.warships) if (e.alive) { if (e.k.gunRange > 0) { awake++; if (j.lit <= 0) dark++; } } } }); r.dark = dark; A.push(r); console.log('     Lights Out, sharp:', line(r)); }
  const r = A.find(x => x.won); check('Lights Out: in, the hulls, the mole, and home', !!r);
  if (r) { const all = ['a24Go', 'v24Mind', 'a24Dark', 'a24Hulls', 'v24Found', 'd24In', 'd24Down', 'd24Aboard', 'a24Hello', 'v24Hello', 'c24Lost', 'a24Out', 'a24Home']; check('  its story is heard, in all four voices', all.every(k => r.said.includes(k)), all.filter(k => !r.said.includes(k)).join(' ')); check('  the table adds up', sum(r), JSON.stringify(r.rows)); }
  check('  gunners who have no light on him are asleep', A.every(x => x.dark === 0), A.map(x => x.dark).join(' '));
  let lit = [0, 0]; for (const [i, how] of [null, 'bold'].entries()) for (let k = 1; k <= 3; k++) { const x = fly('lights-out', 30 + k, { how, until: run => run.phase === 1 }); lit[i] += +x.extra[0][1].replace(/\D/g, '') || 0; } console.log(`     as far as the power house, three times each: ${lit[0]} s in the light slowly and dry, ${lit[1]} s at full burner`); check('  a burner draws the lamps', lit[1] > lit[0], lit.join(' '));
  const slow = fly('lights-out', 13, { by: 'slow' }); console.log('     slow:', line(slow));
  const lost = fly('lights-out', 5, { each: run => { if (run.phase === 2) combat.player.losses = 9; } }), k = lost.checkpoint; check('  a checkpoint stands once the hulls are gone', k?.phase === 2 && k.keep.job.dark && k.keep.job.hulls === 0, JSON.stringify(k?.keep.job));
  if (k) { let left = null; const again = fly('lights-out', 6, { from: k, each: (run, now) => { if (now > 3) left ??= game.missions.job.lights.left; } }); console.log('     from the checkpoint:', line(again)); check('  taken up again the four lamps are still out, and it can be won', left === 2 && again.won, `${left} ${again.why}`); }
}
// (before Evensong's part, which installs the missions a second time)
// ---- the courier's turn back (round 21): low on the water he is not seen, high up he is; and it always ends with him behind it
if (part('following-sea')) {
  world.cloudBetween = () => 0; const turn = how => { let most = 0, near = 1e9, unseen = null, far = 0, back = 0; fly('following-sea', 7, { how, until: run => run.phase === 4, each: run => { const j = game.missions.job; if (!(j?.back > 0)) return; if (j.back < 4) { most = Math.max(most, j.caught ? 1 : j.m1); near = Math.min(near, j.range); back += dt; } else { unseen = j.unseen; far = Math.max(far, j.range); } } }); return { most, near, unseen, far, back }; };
  const low = turn(null), proud = turn('proud'); check('Following Sea: it turns back over him, low on the water, and sees only weather', low.unseen === true && low.near < 900 && low.back > 14 && low.back < 45 && low.far < 5600, JSON.stringify(low)); check('  who stays high is as good as seen', proud.most > 0.55 && proud.most > low.most + 0.3, JSON.stringify([low, proud]));
}
// ---- Midnight Hold: Drover One, on fire; Wasp Season: the wedge, and the drones without their ace
if (part('midnight-hold')) {
  const how = { down: 0, lost: 0 }; let end = null, told = true; for (let k = 1; k <= 3; k++) { let at = null; const r = fly('midnight-hold', k * 7, { each: () => { const j = game.missions.job; if (j?.state === 'down' && !(j.v > 0) && !at) at = { ...j.f.pos, y: j.f.pos.y, alive: j.f.alive }; } }), row = r.extra?.[0]; if (row) how[/safely/.test(row[1]) ? 'down' : 'lost']++; end ??= at; told &&= r.said.includes('d5Call') && r.said.includes('a5Drover') && (r.said.includes('d5Down') || r.said.includes('a5Lost')); if (!sum(r)) told = false; }
  check('Midnight Hold: Drover comes in from the sea every time, and it is said how it ended', told && how.down + how.lost === 3, JSON.stringify(how)); check('  whoever covers him brings him down on the runway, stopped, and whole', how.down >= 1 && end?.alive && Math.hypot(end.x - 36900, end.z - 27700) < 520 && Math.abs(end.y - 32.6) < 2, JSON.stringify([how, end]));
  let wedge = 0, tight = 0, blind = 0, fired = 0, w = null; for (const k of [7, 8, 9]) { let now1 = 0; w = fly('wasp-season', k, { each: () => { const j = game.missions.job; if (!j) return; if (j.formT > 4) { wedge = Math.max(wedge, j.wedge.filter(e => e.alive).length); tight = Math.max(tight, ...j.wedge.map(e => e.pos.distanceTo(j.ace.pos))); } if (j.blind > 0) { blind = Math.max(blind, now1 += dt); for (const m of combat.missiles) if (m.alive && !m.mine && m.age < dt * 1.5 && j.held.has(m.by)) fired++; } } }); if (blind > 3) break; }          // (his may be the last of the twenty-four: then there is nobody left to be blind)
  check('Wasp Season: five drones come in a wedge behind their ace', w.won && wedge === 5 && tight < 420, `${wedge} ${tight}`); check('  and without him they are blind for a while', blind > 3 && blind < 15.1 && !fired && w.said.includes('a3Blind') && !combat.enemies.some(e => e.alive && e.k?.own && e.kind === 'drone'), `${blind} ${fired}`);
}
// ---- Evensong
if (part('evensong')) {
  const A = []; for (let k = 1; k <= Math.max(flights, 2); k++) { const r = fly('evensong', k * 7); A.push(r); console.log('     Evensong, letting them go:', line(r)); }
  const r = A.find(x => x.won), home = x => +x.extra[0][1]; check('Evensong: won by letting go whoever goes, and by bringing down the Long Night', !!r && home(r) >= 4 && r.toasts.includes('The Long Night is down'), r && String(home(r)));
  if (r) { const all = ['a25Go', 'w25Two', 'v25Speak', 'a25Look', 'v25Last', 'w25Stars', 'a25What', 'v25Night', 'c25In', 'a25Decks', 'c25Half', 'a25Engines', 'v25Come', 'c25No', 'a25Heart', 'a25Fall', 'c25Go', 'v25Heading', 'v25Sea', 'a25Papers', 'a25Empty', 'w25Home']; check('  its story is heard, in all four voices', all.every(k => r.said.includes(k)), all.filter(k => !r.said.includes(k)).join(' ')); check('  the table adds up', sum(r), JSON.stringify(r.rows)); check('  it gets light as she falls', r.skies.includes('dawn over 40')); }
  const hard = fly('evensong', 9, { how: 'hard' }); console.log('     shooting at everybody:', line(hard)); check('  whoever shoots at the leaving has fewer of them leave, and hears about it', (hard.said.includes('a25Scared') || hard.extra.some(x => x[0] === 'Shot while leaving')) && home(hard) < Math.max(...A.map(home)), `${home(hard)} ${A.map(home)}`);
  check('  who lets them go never frightens them: not by a wingman, nor by a missile already on its way', A.every(x => !x.said.includes('a25Scared')), A.map(x => x.said.filter(k => k === 'a25Scared').length).join(' '));
  kept.set('missions', JSON.stringify({ ...JSON.parse(kept.get('missions')), 'rival-magpie': { cleared: true, time: 50 }, 'rival-wren': { cleared: true, time: 50 } })); install();
  let came = []; const old = fly('evensong', 7, { each: run => { if (run.phase === 3 && came.length < 4) came = combat.friends.filter(x => x.alive).map(x => x.name); }, until: run => run.phase === 4 }); check('  rivals he has beaten come and fight beside him, and say so', came.includes('Magpie') && came.includes('Wren') && old.said.includes('r25Magpie') && old.said.includes('r25Wren'), came.join());
  const slow = fly('evensong', 13, { by: 'slow' }); console.log('     slow:', line(slow));
  const lost = fly('evensong', 5, { each: run => { if (run.phase === 4) combat.player.losses = 9; } }), k = lost.checkpoint; check('  a checkpoint stands once her gun decks burn', k?.phase === 4 && k.keep.job.night?.gone.turret > 0, JSON.stringify(k?.keep.job));
  if (k) { const again = fly('evensong', 6, { from: k }); console.log('     from the checkpoint:', line(again)); check('  taken up again it can be won', again.won && !again.said.includes('v25Speak') && !again.said.includes('c25In'), again.why); }
}
check('nothing is left when a sortie is over', !game.missions.job && !combat.friends.some(f => f.pilot) && !carrier.on);
console.log(fails ? `FAILED ${fails}` : 'all passed');
process.exit(fails ? 1 : 0);
