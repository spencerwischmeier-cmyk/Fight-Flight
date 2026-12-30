// What is said in a mission, in the order it falls in a real flight: the real fight, mission and radio (src/audio.js on the sound chip, with the
// recordings' own lengths) in plain Node, flown by the stand-in pilots of tools/missionpilots.mjs. One line a call: when it was asked for, when it
// was begun, the part of the mission, who, the words. And what went wrong: a line dropped because it waited too long, one cut short by another,
// one that began more than five seconds after it was asked for (it may no longer be true), one of the story never heard at all. (Late, since the bug sweep: the seconds a line waits while another of the mission's
// own lines is talking are its turn in a conversation and not counted, `(its turn came 6.8 s on)`; what it waits for anything else is, and twelve seconds are late whatever it waited for. And a line that was asked to be said within a few seconds or not at all, and found
// somebody of the story talking for all of them, is not wrong for going unsaid: `(its moment passed: somebody was talking)`.)
// usage: node tools/missionwords.node.mjs [mission of the second act, or all] [level, normal] [dice, 7] [sharp|fair|slow] [how]      ALL=1: the fight's own calls too      WHY=1: what became of each line that was never said
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { bench } from './soundchip.mjs';
const [want = 'all', level = 'normal', dice = '7', by = 'sharp', how = null] = process.argv.slice(2);
if (want === 'all') {          // (each in a page of its own)
  const { spawnSync } = await import('node:child_process'), { ACT_TWO } = await import('../src/mission-act2.js'); let bad = 0;
  for (const m of ACT_TWO) { const r = spawnSync(process.execPath, [import.meta.filename, m.id, level, dice, by], { encoding: 'utf8' }); console.log(r.stdout + r.stderr.slice(0, 1500)); bad += r.status ? 1 : 0; } process.exit(bad ? 1 : 0);
}
const { s, chip, step } = await bench({ store: { music: '0' } }); chip.run = secs => { chip.frame += Math.round(secs * 44100 / 128); for (const n of [...chip.live]) if (n.end != null && n.end <= chip.currentTime) { chip.live.delete(n); n.onended?.(); } };
const el = () => ({ hidden: false, textContent: '', style: {}, dataset: {}, classList: { toggle() {}, add() {}, remove() {} }, firstChild: { textContent: '' }, lastChild: { textContent: '' }, children: [], firstElementChild: null,
  addEventListener(type, fn) { (this.heard ??= {})[type] = fn; }, append(...x) { this.children.push(...x); }, focus() {}, setAttribute() {}, closest() { return el(); }, querySelector() { return null; }, querySelectorAll() { return []; } });
const els = new Map(); globalThis.document = { getElementById: id => els.get(id) ?? (els.set(id, el()), els.get(id)), querySelector: () => el(), createElement: () => el(), addEventListener() {}, hidden: false };
const { Flight } = await import('../src/flight.js'), { Combat, PLAYER_TARGET } = await import('../src/combat.js'), { MISSIONS } = await import('../src/mission-data.js'), { ACT_TWO } = await import('../src/mission-act2.js'), { DUELS } = await import('../src/mission-rivals.js'), { EXTRAS } = await import('../src/mission-needle.js');
const { buildIslands, heightAt, landBetween } = await import('../src/island-shape.js'), { act2Pilots } = await import('./missionpilots.mjs'), { LINES } = await import('../src/mission-lines.js'), { VOICE } = await import('../src/sounds.js');
const { game, emit } = await import('../src/game.js'), { install } = await import('../src/missions.js');
const dt = 1 / 60, still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false }, flight = new Flight({ pitch: 0 });
const deck = (a, b) => { const lo = Math.min(a.y, b.y), hi = Math.max(a.y, b.y), t = Math.max(0, Math.min(hi, 1700) - Math.max(lo, 950)); return hi - lo < 1 ? 0 : t / (hi - lo) * a.distanceTo(b) / 220; };
const world = { noise: null, cloudAt: () => 0, cloudBetween: want === 'following-sea' ? deck : () => 0, reset: false }, combat = new Combat({ jet: { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() }, world, flight });
let t = 0; combat.onEvent = (name, a, b, c) => { s.event(name, a, b, c); emit(name, a, b, c); }; combat.setEnabled(false); combat.setLevel(level);
const kept = new Map([['missions', JSON.stringify(Object.fromEntries([...MISSIONS, ...ACT_TWO, ...EXTRAS, ...DUELS].map(m => [m.id, { cleared: true, rank: 'C', score: 1 }])))]]), isles = buildIslands(), G = (x, z) => heightAt(isles, x, z), toasts = [];
const carrier = { on: false, pos: new THREE.Vector3(), vel: new THREE.Vector3(), place(o) { this.on = true; this.pos.set(o.x, 0, o.z); this.vel.set(-Math.sin(o.heading) * o.speed, 0, -Math.cos(o.heading) * o.speed); }, remove() { this.on = false; } };
Object.assign(game, { carrier, scenery: { islands: isles.map(i => ({ name: i.name, x: i.x, z: i.z })), base: { x: 36900, z: 27700, height: 30, heading: 0, island: 'Harrow' }, setSky() { return true; }, changeSky() { return true; }, prepareSky() {}, heightAt: G },
  flight, combat, world, rig: {}, ui: { start: el() }, params: new URLSearchParams(''), started: false, store: { get: (k, d) => kept.get(k) ?? d, set: (k, v) => kept.set(k, v) }, toast(x) { toasts.push([t, x]); }, sound: s,
  arsenal: { get level() { return combat.level.id; }, kinds: ['fighter', 'ace', 'heavy', 'drone', 'heli', 'lifter', 'jammer', 'gunship'] },
  begin(o) { game.started = true; combat.reset(); combat.enabled = false; emit('begin', o); }, end() { if (!game.started) return; game.started = false; combat.reset(); emit('end'); } });
combat.toast = x => toasts.push([t, x]); install(); combat.ground = G; combat.landBetween = (a, b) => landBetween(isles, a, b); flight.ground = G;
// ---- what is asked of the radio, and what it says
const calls = [], open = new Map(), run = () => game.missions.run; const say = s.say.bind(s), speak = s._speak.bind(s), cut = s._cut.bind(s);
s.say = (key, o) => { const ok = say(key, o), mine = !!LINES[key]; if (mine || (ok && process.env.ALL)) { const q = [...s.radio.queue, ...s.cockpit.queue].findLast(x => x.key === key), c = { key, mine, asked: t, due: t + (o?.wait ?? 0), ttl: o?.ttl ?? 2.5, part: run()?.phase, ok }; calls.push(c); if (ok && q) open.set(q, c); } return ok; };
s._speak = (ch, item) => { const c = open.get(item); if (c) { c.at = t; c.partAt = run()?.phase; c.cur = ch; ch.mine = c; } else ch.mine = null; speak(ch, item); };
s._cut = ch => { if (ch.cur && ch.mine) { ch.mine.cutAt = t; ch.mine.left = ch.cur.end - s.clock; } cut(ch); };
// (how long each line waited behind one of the mission's own that was talking, `behind`: that is a conversation, and its turn comes; how long for anything else. WHY=1: what became of each that was never said)
{ const ch0 = s._channel.bind(s); s._channel = ch => { const before = process.env.WHY ? [...ch.queue] : null, was = ch.cur?.key; if (ch === s.radio && ch.cur && (ch.cur.story ?? ch.mine?.mine)) for (const q of ch.queue) { const c = open.get(q); if (c && c.at == null && q.at <= s.clock) c.behind = (c.behind ?? 0) + dt; } ch0(ch); if (before) for (const q of before) if (!ch.queue.includes(q) && ch.cur?.key !== q.key && open.get(q)?.mine) console.log(`   WHY ${t.toFixed(1)} ${q.key} left the queue unsaid: due ${q.at.toFixed(1)}, until ${q.until.toFixed(1)}, ${was ?? 'nobody'} talking`); }; }
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), v = new THREE.Vector3(), inp = { ...still }, skill = { sharp: { stick: 1, wait: 0 }, fair: { stick: 0.8, wait: 2.5 }, slow: { stick: 0.6, wait: 5 } }[by]; let shot = -99;
const toward = p => { const f = flight; v.set(p.x - f.pos.x, p.y - f.pos.y, p.z - f.pos.z); const d = v.length(), ex = Math.atan2(v.dot(f.right), v.dot(f.forward)), ey = Math.asin(clamp(v.dot(f.up) / Math.max(d, 1), -1, 1)); inp.x = clamp(ex * 3, -1, 1); inp.y = clamp(ey * 3, -1, 1); return { d, ex, ey }; };
const P = act2Pilots({ game, combat, flight, inp, toward, skill: () => skill, fire: () => { if (combat.now - shot >= skill.wait) { shot = combat.now; combat.fireMissile(); } }, flares: () => { if (combat.inbound > 0 && combat.player.flares > 0) for (const m of combat.missiles) if (m.alive && m.target === PLAYER_TARGET && m.pos.distanceTo(flight.pos) < 1100) { combat.flare(); break; } } });
{ let n = +dice; Math.random = () => { n = (n + 0x6D2B79F5) | 0; let q = Math.imul(n ^ (n >>> 15), 1 | n); q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q; return ((q ^ (q >>> 14)) >>> 0) / 4294967296; }; }
const m = [...ACT_TWO, ...MISSIONS, ...EXTRAS].find(x => x.id === want); s.setScene('fight'); if (!game.missions.start(m.id)) { console.log('no such mission'); process.exit(1); }
// (the Nightwharf's own pilot is the ranks' : its words, out of that file)
function hunter() { const src = readFileSync(new URL('./missionranks.node.mjs', import.meta.url), 'utf8'), a = src.indexOf('function hunter()'), L = 65536, aim = {}; return new Function('combat', 'flight', 'game', 'inp', 'toward', 'v', 'w', 'skill', 'SKILLS', 'fire', 'flares', 'wrap', 'clamp', 'G', `let aim = null, out = false; ${src.slice(a, src.indexOf('// the escort:', a))} return hunter;`)(combat, flight, game, inp, toward, v, new THREE.Vector3(), skill, {}, () => { if (combat.now - shot >= skill.wait) { shot = combat.now; combat.fireMissile(); } }, () => { if (combat.inbound > 0 && combat.player.flares > 0) combat.flare(); }, x => x - L * Math.round(x / L), clamp, G); }
const cam = new THREE.PerspectiveCamera(), w = { flight, combat, camera: cam, view: 'chase', started: true, input: inp, scenery: {} }, R = run(), fly = m.fort ? hunter() : P.of(m, how), parts = []; let was = -1, after = 0;
while (t < 1200 && after < 12) {
  if (R.over) after += dt; else fly(); inp.x *= skill.stick; inp.y *= skill.stick;
  flight.update(dt, combat.player.dead ? still : inp); if (flight.shift.lengthSq() > 0) { combat.shift(flight.shift); carrier.pos.add(flight.shift); } if (carrier.on) carrier.pos.addScaledVector(carrier.vel, dt);
  combat.update(dt, inp, t); t += dt; if (!R.over && R.phase !== was) { was = R.phase; parts.push([t, R.phase]); } emit('tick', dt, inp, t);
  cam.position.copy(flight.pos).addScaledVector(flight.forward, -22); cam.quaternion.copy(flight.quat); cam.updateMatrixWorld(true); await step(dt, w);
}
// ---- the order it fell in
const at = x => `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, '0')}`, LATE = 5, TURN = 12, all = [...calls.filter(c => c.ok || c.mine).map(c => [c.at ?? c.due, c]), ...parts.map(([a, p]) => [a - 0.001, { head: `-- part ${p + 1}: ${m.phases[p]?.goal}` }]), ...(process.env.TOASTS ? toasts.map(([a, x]) => [a, { head: `        [${x}]` }]) : [])].sort((a, b) => a[0] - b[0]);
console.log(`== ${m.name}, ${level}, ${by}${how ? ', ' + how : ''}, dice ${dice}: ${R.result?.won ? 'won' : 'lost'} at ${at(R.result?.time ?? t)}`); const bad = [];
for (const [x, c] of all) {
  if (c.head) { console.log(at(x), c.head); continue; }
  const L = LINES[c.key], wait = c.at != null ? c.at - c.due : null, note = !c.ok ? 'NOT TAKEN' : c.at == null ? (c.ttl < 5 && (c.behind ?? 0) > c.ttl - 0.7 ? '(its moment passed: somebody was talking)' : 'DROPPED') : c.cutAt != null && c.left > 0.4 ? `CUT with ${c.left.toFixed(1)} s to go` : wait - (c.behind ?? 0) > LATE || wait > TURN ? `LATE by ${wait.toFixed(1)} s` : wait > LATE ? `(its turn came ${wait.toFixed(1)} s on)` : c.partAt !== c.part ? `(asked in part ${c.part + 1})` : '';
  if (c.mine && /^[A-Z]/.test(note) && !((note === 'NOT TAKEN' || note === 'DROPPED') && calls.some(o => o !== c && o.key === c.key && o.at != null))) bad.push(`${c.key} ${note}`);
  console.log(at(x), ' ', c.key.padEnd(11), (L?.who ?? VOICE[c.key]?.who ?? '').padEnd(9), note.padEnd(note ? 22 : 0), (L?.text ?? '').slice(0, 110));
}
const story = Object.keys(LINES).filter(k => (m.act === 2 ? k.slice(1, 3) === m.brief[0].slice(1, 3) : new RegExp(`^[a-z]${MISSIONS.includes(m) ? MISSIONS.indexOf(m) + 1 : 11 + EXTRAS.indexOf(m)}[A-Z]`).test(k)) && !/Brief|End/.test(k)), never = story.filter(k => !calls.some(c => c.key === k && c.at != null));
console.log(`   ${bad.length ? 'wrong: ' + bad.join(', ') : 'every line in its time'}${never.length ? `; not heard: ${never.join(' ')}` : ''}`); process.exit(bad.length ? 1 : 0);
