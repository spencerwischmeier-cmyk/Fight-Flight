// Every mission broken off in the middle of its own moment, five ways (restarted, left, shot down and flown on, shot down for the last time, won), in plain Node with the real fight, jet, islands and mission wiring: is
// anything of it left standing in the next flight, and does it begin again as if nothing had been? What is compared is everything small that the fight, the flight and its scene hold (clocks,
// chance and places left out) with the same flight in a game where no mission has been flown.
// usage: node tools/missionleave.node.mjs [mission,mission or all] [again,left,hit,down,won]          (LOUD=1: every check, not only the failed ones)
import * as THREE from 'three';
import { Flight } from '../src/flight.js';
import { Combat } from '../src/combat.js';
import { MISSIONS } from '../src/mission-data.js';
import { EXTRAS } from '../src/mission-needle.js';
import { ACT_TWO } from '../src/mission-act2.js';
import { keepOut, publish } from '../src/gorge.js';
import { DUELS } from '../src/mission-rivals.js';
import { buildIslands, heightAt, landBetween } from '../src/island-shape.js';
import { publishNorth } from '../src/north.js';

const el = () => ({ hidden: false, textContent: '', style: {}, dataset: {}, classList: { toggle() {}, add() {}, remove() {} }, firstChild: { textContent: '' }, lastChild: { textContent: '' }, children: [], firstElementChild: null,
  addEventListener(type, fn) { (this.heard ??= {})[type] = fn; }, append() {}, focus() {}, setAttribute() {}, closest() { return el(); }, querySelector() { return null; }, querySelectorAll() { return []; } });
const els = new Map();
globalThis.document = { getElementById: id => els.get(id) ?? (els.set(id, el()), els.get(id)), querySelector: () => el(), createElement: () => el() };
const { game, emit, on } = await import('../src/game.js');
const { install } = await import('../src/missions.js');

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
for (const s of isles) while (s.grow) s.grow(50);
on('mission:end', r => ended.push(r));
const C = combat, f = flight, M = game.missions, ALL = [...MISSIONS, ...ACT_TWO, ...EXTRAS, ...DUELS], tick = 1 / 30, still0 = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false }, inp = { ...still0 };
let bad = 0, now = 0; const check = (t, ok, more = '') => { if (!ok) bad++; if (!ok || process.env.LOUD) console.log(ok ? 'PASS' : 'FAIL', t, ok ? '' : more); return ok; };
const run = (n, done) => { for (let i = 0; i < n; i++) { Object.assign(inp, still0); if (f.pos.y < 700 && M.run) inp.y = Math.max(-1, Math.min(1, (900 - f.pos.y) / 600 - f.forward.y * 3)); f.update(tick, inp); if (f.shift.lengthSq() > 0) C.shift(f.shift); C.update(tick, inp, now); now += tick; if (game.started) emit('tick', tick, inp, now); if (done?.()) return true; } return false; };

// the moment of each: from which part, what to do to have it come at once, and when it is there
const near = (dy, back) => `const e = C.fortress; f.pos.copy(e.pos).addScaledVector(f.forward, -${back}); f.pos.y = e.pos.y + ${dy}; C.player.pos.copy(f.pos);`;
const MOMENTS = {
  'last-light': [[null, '', '!G.takeoff?.on && J.t > 2.5']],
  'harrow-watch': [[0, 'if (!J.sent1) { J.sent1 = 1; J.through({ fwd: { x: 0.8, z: -0.6 } }); }', 'J.sticks.length && J.sticks[0].i > 3']],
  'wasp-season': [[2, '', 'J.formT > 2'], [2, 'if (J.ace?.alive && J.formT > 1) C._hitEnemy(J.ace, 1e5);', 'J.blind > 0 && J.held.size']],
  'salt-road': [[1, 'if (J.state === "sails" && J.t > 1 && !J.h1) { J.h1 = 1; C._hitEnemy(J.e, 1e5); }', 'J.state !== "sails" && J.state'], [1, 'if (J.state === "sails" && J.t > 1 && !J.h1) { J.h1 = 1; C._hitEnemy(J.e, 1e5); }', 'J.state === "blown"']],
  'midnight-hold': [[[0, { t: 70, state: 'in', s: -3000, hp: 1, two: true }], '', 'J.f && J.t > 72'], [[0, { t: 70, state: 'in', s: -400, hp: 1, two: true }], '', 'J.state === "down"']],
  'cold-morning': [[[1, {}, [{ kind: 'missile', x: 300, z: 300 }, { kind: 'gun', x: -300, z: 400 }]], 'if (J.t < 12.8) J.t = 12.8;', 'J.state === "up" && J.t > 14'], [[1, {}, [{ kind: 'missile', x: 300, z: 300 }, { kind: 'gun', x: -300, z: 400 }]], 'if (J.t < 12.8) J.t = 12.8; if (J.state === "up" && J.left > 1) J.left = 0.5;', 'J.state === "flown"']],
  'long-shadows': [[1, '', 'J.state === "come" && J.t > 4'], [1, '', 'J.state === "beside" && J.held > 1'], [1, '', 'J.state === "away"']],
  'slow-freight': [[1, 'if (J.t < 12.8) J.t = 12.8;', 'J.state === "out" && J.t > 16'], [1, 'if (J.t < 12.8) J.t = 12.8; if (J.state === "out" && J.t < 33) J.t = 33;', 'J.load === 3']],
  'low-tide': [[null, 'M.run.lim.lives = 99; if (!G.takeoff?.on && !J.p1) { J.p1 = 1; const g = M.goal; f.pos.set(g.x, 95, g.z - 10500); C.player.pos.copy(f.pos); }', 'J.p1 && J.told']],
  nightwharf: [[null, 'if (M.hunt && !J.p1 && !G.takeoff?.on) { J.p1 = 1; f.pos.set(M.hunt.at.x + 500, 2380, M.hunt.at.z + 1500); C.player.pos.copy(f.pos); } if (C.fortress.up && M.run.phase === 1 && !J.p2) { J.p2 = 1; J.state = "glows"; J.left = 1; C.fortress.aloft = J.glow; ' + near(60, 1150) + ' }', 'J.state === "dark"'],
    [null, 'if (M.hunt && !J.p1 && !G.takeoff?.on) { J.p1 = 1; f.pos.set(M.hunt.at.x + 500, 2380, M.hunt.at.z + 1500); C.player.pos.copy(f.pos); } if (C.fortress.up && M.run.phase === 1 && !J.p2) { J.p2 = 1; J.state = "glows"; J.left = 3; C.fortress.aloft = J.glow; }', 'J.state === "glows" && J.left < 2'], [6, '', 'J.ours?.length && J.ours[0].shots > 1']],
  'long-swell': [[0, '', 'J.t > 3'], [1, '', 'J.t > 3'], [2, '', 'J.t > 3']], 'small-light': [[0, '', 'J.t > 3'], [1, '', 'J.t > 3'], [2, '', 'J.t > 3']],
  'following-sea': [[[2, { leg: 5, kept: 100, all: 100, noticed: 0 }], '', 'J.courier && J.t > 3'], [[3, { leg: 7, kept: 100, all: 100, noticed: 0 }], '', 'J.courier && J.t > 3']],
  'lights-out': [[null, '', '!G.takeoff?.on && M.run.phase === 0 && J.moored'], [1, '', 'J.t > 3'], [2, '', 'J.t > 3']], evensong: [[0, '', 'J.t > 3'], [1, '', 'J.t > 3'], [2, '', 'J.t > 3'], [3, '', 'J.t > 3']],
  'white-water': [[null, '', '!G.takeoff?.on && M.run.phase === 0 && J.list.length && M.run.time > 4']],
  'white-silence': [[null, 'const q = J.posts.find(x => x.real); if (q && !q.found && !G.takeoff?.on && M.run.phase === 0) { f.pos.set(q.at.x, q.at.y + 120, q.at.z); C.player.pos.copy(f.pos); }', 'J.posts.some(x => x.e)'], [1, '', 'J.pt > 3']],
  icebreaker: [[null, '', '!G.takeoff?.on && M.run.phase === 0 && J.lead && M.run.time > 4'], [[1, {}], '', 'J.held > 0']], 'candle-bay': [[null, 'if (J.quay && M.run.phase === 0 && !J.h1) { J.h1 = 1; J.quay.hp -= 10; }', '!G.takeoff?.on && J.dark > 0 && M.run.time > 3'], [1, '', 'J.pt > 4']],
  'under-the-ice': [[1, 'if (J.stood && !J.h1) { J.h1 = 1; C._hitEnemy(J.slabs[0].e, 1e5); }', 'J.slabs[0].down > 0.3'], [2, '', 'J.pt > 4']], 'the-cornice': [[null, 'if (J.stood && !J.h1 && !G.takeoff?.on) { J.h1 = 1; C._hitEnemy(J.lips[1].e, 1e5); }', 'J.lips[1].down > 0.4'], [1, '', 'J.pt > 4']],
  'needles-eye': [[1, '', 'M.run.time > 4']], ironwake: [[1, '', 'M.run.time > 4'], [2, '', 'M.run.time > 4']], 'long-arms': [[1, '', 'M.run.time > 4']], 'hard-frost': [[1, '', 'M.run.time > 4'], [2, '', 'M.run.time > 4']],
  'rival-magpie': [[null, 'const r = J.tell.rival?.(); if (r?.ace && r.alive && !J.h1 && M.run.phase === 0) { J.h1 = 1; r.hp = r.maxHp * 0.3; }', 'J.d && J.state === "two"']], 'rival-tollgate': [[null, '', 'J.state === "stands" && J.t > 3']],
};
const ev = (js, x) => new Function('G', 'C', 'f', 'M', `const J = M.job; ${x ? 'return !!(' + js + ')' : js}`)(game, C, f, M);

// everything small that is held: a list of path -> value
const SKIP = /(^|\.)(now|time|t|dt|frame|seed|id|uid|uuid|version|last\w*|next\w*|\w*T|\w*At|\w*Until|pos|vel|x|y|z|w|speed|alt|height|heading|throttle|elements|perf|stats|kills|cooldown|\w*Idx|n|i|k|head|orbit|score|serial|phase|matrix\w*|quat\w*|fps|agl|g|gs|aoa|seen|sprites\..*|groundIn|groundY|overLand|stick\.size|drawn|laid|glows|clock|aceN|accel|gunSide|targetHidden|lastKill.*|thrown.*|\w*meshes\.length|ends\.\w*(\.\w+)?|vy|pitch|bank|flareSide|touched|sit\..*|help\..*|target\..*|upN|gunN|flashN|strikeN|gunfire\..*|(fortress|cruiser|submarine)\.(?!up|dark|aloft|C)\w*(\.\w*)?|needsUpdate|renderOrder|frustumCulled)$/i;
function hold() {
  const out = new Map(), put = (k, v) => { if (!SKIP.test(k) && !/^(station|fortress|cruiser)\.C\./.test(k)) out.set(k, typeof v === 'number' ? Math.round(v * 20) / 20 : v); };
  const small = (o, name, deep = 0) => { if (!o) return; for (const k of Object.keys(o)) { const v = o[k], t = typeof v; if (t === 'number' || t === 'boolean' || t === 'string' || v === null) put(name + '.' + k, v); else if (Array.isArray(v)) { if (v.every(e => e && typeof e === 'object' && 'alive' in e)) put(name + '.' + k + '.alive', v.filter(e => e.alive).length); else put(name + '.' + k + '.length', v.length); } else if (v instanceof Map || v instanceof Set) put(name + '.' + k + '.size', v.size); else if (deep > 0 && t === 'object' && !v.isObject3D && !v.isMaterial && !v.isTexture && !v.isBufferGeometry && !v.isVector3 && !v.isQuaternion) small(v, name + '.' + k, deep - 1); } };
  small(C, 'combat', 1); small(C.player, 'player'); small(f, 'flight'); small(G.world, 'world'); small(G.carrier, 'carrier'); small(C.station, 'station', 1); small(C.fortress, 'fortress', 1); small(C.cruiser, 'cruiser', 1);
  for (const e of [...C.enemies, ...(C.friends ?? [])]) { for (const k of ['truce', 'aft', 'prey', 'pilot', 'plain', 'lagging', 'sinking', 'dark']) if (e[k]) put(`${C.enemies.includes(e) ? 'enemy' : 'friend'}.${k}`, e[k] && typeof e[k] === 'object' ? 'something' : typeof e[k] === 'function' ? 'something' : e[k]); if (e.k?.own) put('enemy.own', !e.alive ? 'left on one that is down' : 'alive'); }
  combat.jet.scene.traverseVisible(o => { if (o.name && !/ \d+$| far$| light$|^(Harrow|Stonewake|Lantern|The Tines|Gull|Kiln|Cleftmoor|Hoarfell)/.test(o.name) && (o.isMesh || o.isGroup || o.isPoints || o.isSprite)) put('scene.' + o.name, true); if (o.isLight) put('light.' + (o.name || o.type), Math.round(o.intensity * 10) / 10); });
  for (const id of ['objective', 'banner', 'mission-panel', 'low']) if (els.has(id)) put('page.' + id, !!els.get(id).hidden);
  return out;
}
const free = () => { seed(5); f.reset?.(); f.pos.set(20000, 2500, 20000); game.begin({ mode: 'free' }); run(20); const h = hold(); game.end(); run(6); return h; };
const start = (id, from) => { const [phase, job = null, sites = []] = Array.isArray(from) ? from : [from]; seed(7); f.pos.set(20000, 2500, 20000); if (phase == null) M.start(id); else game.begin({ mode: 'mission', mission: id, from: { id, phase, at: 0, tally: { sites: 0, placed: {}, time: 200 }, keep: { sites, awake: [], chased: 0, job } } }); };
const differ = (a, b, noise) => { const d = []; for (const k of new Set([...a.keys(), ...b.keys()])) if (a.get(k) !== b.get(k) && !noise.has(k) && (a.has(k) || /^(enemy|friend|scene|light|page)\./.test(k))) d.push(`${k}: ${a.get(k)} -> ${b.get(k)}`); return d; };

free(); els.get('objective').hidden = true; const base = free(), noise = new Set(); for (let i = 0; i < 5; i++) { const b = free(); for (const k of new Set([...base.keys(), ...b.keys()])) if (base.get(k) !== b.get(k)) noise.add(k); }
console.log(`     ${base.size} small things compared, ${noise.size} of them never the same: ${[...noise].slice(0, 30).join(' ')}`);
const which = !process.argv[2] || process.argv[2] === 'all' ? Object.keys(MOMENTS) : process.argv[2].split(','), ways = (process.argv[3] ?? 'again,left,hit,down,won').split(','), told = new Set();
for (const id of which) {
  seed(7); f.reset?.(); f.pos.set(20000, 2500, 20000); M.start(id); run(60); const fresh = hold(); game.end(); run(6);
  for (const [no, [from, js, when]] of MOMENTS[id].entries()) {
    if (from !== null && (Array.isArray(from) ? from[0] : from) >= ALL.find(m => m.id === id).phases.length) { console.log('     no such part', id, no + 1); continue; }
    for (const way of ways) {
      const name = `${id} (${no + 1}) ${way}`;
      try {
        start(id, from); run(3); const ok = run(30 * 60, () => { C.player.invuln = 5; if (js && M.run) ev(js); return !M.run || M.run.over || ev(when, true); });
        if (!check(`${name}: its moment comes`, ok && M.run && !M.run.over, `part ${(M.run?.phase ?? -9) + 1}, ${M.job?.state}, ${M.run?.result?.why}`)) { game.end(); run(6); break; }
        if (way === 'again') { seed(7); els.get('restart').heard.click(); run(60); check(`${name}: it is flown again from the top`, M.run && M.run.phase <= 0 && M.run.time < 4 && !M.run.over, `${M.run?.phase} ${M.run?.time}`); const d = M.run ? differ(fresh, hold(), new Set()).filter(x => !told.has(x)) : []; d.forEach(x => told.add(x)); check(`${name}: and begins as it did the first time`, !d.length, '\n       ' + d.slice(0, 14).join('\n       ')); game.end(); }
        else if (way === 'hit') { C.player.invuln = 0; C.player.damage = 99.9; C._hitPlayer(); check(`${name}: he is shot down`, C.player.dead); run(30 * 14); check(`  ${name}: and flies on`, M.run && !M.run.over && !C.player.dead, `${M.run?.result?.why}`); }
        else if (way === 'left') game.end();
        else if (way === 'down') { M.run.lim.lives = 0; C.player.invuln = 0; C.player.damage = 99.9; C._hitPlayer(); check(`${name}: he is shot down`, C.player.dead); check(`  ${name}: and the mission ends`, run(30 * 20, () => !game.started)); }
        else if (way === 'won') { M.run._end(true, 'won'); check(`  ${name}: the debrief comes`, run(30 * 20, () => !game.started) && ended.at(-1)?.won); }
        if (game.started) game.end(); run(6);
        const d = differ(base, free(), noise).filter(x => !told.has(x)); d.forEach(x => told.add(x)); check(`${name}: nothing is left in the next flight`, !d.length, '\n       ' + d.slice(0, 14).join('\n       '));
      } catch (e) { check(`${name}: a step`, false, String(e?.stack ?? e).slice(0, 500)); if (game.started) game.end(); run(6); }
    }
  }
  console.log('     done', id, `${Math.round(process.cpuUsage().user / 1e6)} s of the processor`);
}
console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
