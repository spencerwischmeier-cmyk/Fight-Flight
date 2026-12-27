// What the radio says in free flight, with the recordings' own lengths, and what it is saying when the cockpit warns him: the real fight, calls (src/calls.js), warning
// (src/warning.js) and radio (src/audio.js on the sound chip) in plain Node, flown by a stand-in.   usage: [LEVEL=normal] [BARE=1: no sound at all, ten times as quick, for the flight itself] node tools/callwords.node.mjs [minutes, 8] [dice, 3] [say: every line]
// And whether the flight goes on as it should: when each wave came, the longest wait with nobody to fight, the longest time one enemy was left over, a bonus counted along with it by its own rule.
import * as THREE from 'three';
import { bench } from './soundchip.mjs';
const [mins = '8', dice = '3', loud = ''] = process.argv.slice(2), dt = 1 / 60;
const { s, chip, step } = await bench({ store: { music: '0' } }); chip.run = secs => { chip.frame += Math.round(secs * 44100 / 128); for (const n of [...chip.live]) if (n.end != null && n.end <= chip.currentTime) { chip.live.delete(n); n.onended?.(); } };
Object.assign(globalThis.document ??= {}, { getElementById: () => null, addEventListener() {}, hidden: false });
const { setup, pilot, seed } = await import('./pilotwatch.node.mjs'), { game, emit, on } = await import('../src/game.js'), { installCalls, LINES } = await import('../src/calls.js'), { installWarning } = await import('../src/warning.js'), { VOICE } = await import('../src/sounds.js');
seed(+dice); const F = setup(process.env.LEVEL ?? 'normal', [34149, 2000, 42500]), C = F.combat, f = F.flight, kept = new Map([['free-best', '5'], ['free-call', dice]]); let t = 0;
const BARE = !!process.env.BARE; C.onEvent = (n, a, b, c) => { if (!BARE) s.event(n, a, b, c); emit(n, a, b, c); }; C.toast = () => {};
Object.assign(game, { combat: C, flight: f, sound: s, mode: 'free', started: true, params: new URLSearchParams(''), store: { get: (k, d) => kept.get(k) ?? d, set: (k, v) => kept.set(k, v) }, scenery: { base: { x: 36900, z: 27700 } }, hud: { marks: null }, toast() {} });
const K = installCalls(); installWarning(game, { label() {}, radio: (k, o) => VOICE[k] && s.say(k, { who: 'jet', ...o }) });
const lines = [], open = new Map(), say = s.say.bind(s), speak = s._speak.bind(s), cut = s._cut.bind(s);
s.say = (key, o) => { const ok = say(key, o); if (ok || LINES[key]) { const c = { key, asked: t, due: t + (o?.wait ?? 0), ok, own: !!LINES[key] }; lines.push(c); if (ok) open.set([...s.radio.queue, ...s.cockpit.queue].at(-1), c); } return ok; };
s._speak = (ch, item) => { const c = open.get(item); if (c) { c.at = t; c.jet = ch === s.cockpit; } ch.mine = c; speak(ch, item); };
s._cut = ch => { if (ch.cur && ch.mine) { ch.mine.cut = ch.cur.end - s.clock; } cut(ch); };
C.reset(); C.enabled = true; C.waveTimer = 3.5; emit('begin', { mode: 'free' });
const cam = new THREE.PerspectiveCamera(), w = { flight: f, combat: C, camera: cam, view: 'chase', started: true, input: F.inp, scenery: {} }, T = { warned: 0, over: 0, chased: 0, radio: 0, calls: {}, soon: 0, near: {}, starts: 0, quiet: 0, run: 0, longest: 0 }, by = {}, WARN = new Set(['bMissile', 'bLocked', 'bPullUp', 'bDamage', 'bStall', 'warn']);
let last = null, ended = 0; const W = { wave: 0, at: 0, waves: [], empty: 0, emptyMost: [0, 0], one: 0, oneMost: [0, 0, ''], far: 0, farMost: 0, calls: [], slowest: [0, 0], odd: [], paid: 0 };
on('bonus', (n, why) => { W.paid++; if (!Number.isFinite(n) || n < 0) W.odd.push(`bonus ${n} ${why}`); if (loud) console.log(`${Math.floor(t)} s`.padStart(6), `bonus ${n} (${why})`); }); on('call', (k, how) => { W.calls.push([Math.floor(t), k, how]); if (loud) console.log(`${Math.floor(t)} s`.padStart(6), `call ${k} ${how}`); });
while (t < mins * 60) {
  pilot(F, 'fight');
  // (the stand-in circles for ever over a ship right below it: this one flies on till it is three and a half kilometres off, and comes back at it)
  { const T = C.target, d = T ? Math.hypot(T.pos.x - f.pos.x, T.pos.z - f.pos.z) : 0; if (!T || !(T.site || T.ship)) W.off = false; else if (d < 900) W.off = true; else if (d > 3500) W.off = false; if (W.off && f.pos.y > 450 && !F.inp.gun) { F.inp.x = 0; F.inp.y = f.pos.y < 900 && f.forward.y < 0.1 ? 0.3 : 0; } if (T?.site && !W.off && d < 3000 && f.pos.y > 160 && Math.abs(F.inp.y) === 1 && F.inp.x === 0) F.inp.y = 0; }
  f.update(dt, C.player.dead ? { ...F.inp, x: 0, y: 0 } : F.inp); if (f.shift.lengthSq() > 0) C.shift(f.shift); C.update(dt, F.inp, t); t += dt; F.now = t; emit('tick', dt, F.inp, t);
  cam.position.copy(f.pos).addScaledVector(f.forward, -22); cam.quaternion.copy(f.quat); cam.updateMatrixWorld(true); if (!BARE) await step(dt, w);
  if (C.wave !== W.wave) { if (t - W.at > W.slowest[0]) W.slowest = [t - W.at, C.wave]; W.waves.push(Math.floor(t)); W.wave = C.wave; W.at = t; }
  { let n = 0, one = null; for (const e of C.enemies) if (e.alive && !e.site) { n++; one = e; if (![e.pos.x, e.pos.y, e.pos.z, e.hp].every(Number.isFinite)) W.odd.push(`${e.kind} is nowhere`); }
    W.empty = n || C.player.dead ? 0 : W.empty + dt; if (loud && W.empty > 20 && W.empty % 60 < dt) console.log(`${Math.floor(t)} s`.padStart(6), `nobody to fight for ${W.empty.toFixed(0)} s: alive ${C.alive}, next in ${C.waveTimer?.toFixed(1)}, call '${C.calls?.phase}' ${C.calls?.kind}, sites up ${C.enemies.filter(e => e.alive && e.site).map(e => `${e.k.id ?? e.kind} ${(e.dist / 1000).toFixed(0)} km hp ${Math.round(e.hp)}`)}, he at ${(f.pos.x / 1000).toFixed(0)} ${(f.pos.z / 1000).toFixed(0)}, ${Math.round(f.pos.y)} m, target ${C.target?.kind}, great ${[C.fortress, C.cruiser, C.submarine].map(x => x?.busy)}`); if (W.empty > W.emptyMost[0]) W.emptyMost = [W.empty, t]; W.one = n === 1 && one === W.who ? W.one + dt : 0; W.who = one; if (loud && W.one > 40 && W.one % 20 < dt) console.log(`${Math.floor(t)} s`.padStart(6), `one left for ${W.one.toFixed(0)} s: ${one.k.tag ?? ''} ${one.kind} ${(one.dist / 1000).toFixed(1)} km off, ${Math.round(one.pos.y)} m up (he ${Math.round(f.pos.y)}), ${one.mood} ${one.mv ?? ''} hp ${Math.round(one.hp)}, target ${C.target === one}, locked ${!!C.locked}, ammo ${C.player.ammo}`); if (W.one > W.oneMost[0]) W.oneMost = [W.one, t, `${one.k.tag ?? one.kind}, ${(one.dist / 1000).toFixed(1)} km off`]; }
  if (![f.pos.x, f.pos.y, f.pos.z, C.score ?? 0].every(Number.isFinite)) W.odd.push('he is nowhere');
  const R = s.radio.cur, J = s.cockpit.cur; if (R) T.radio += dt;
  // (what the time goes on, how soon one follows another, and how long nobody has spoken)
  if (R && R !== last) { const q = by[R.key] ??= [0, 0]; q[0]++; if (last && t - ended < 1.5) { T.soon++; T.near[R.key] = (T.near[R.key] ?? 0) + 1; } T.starts++; T.quiet = Math.max(T.quiet, t - ended); last = R; }
  if (R) { by[R.key][1] += dt; ended = t; T.run += dt; T.longest = Math.max(T.longest, T.run); } else if (t - ended > 1) T.run = 0;
  if (J && WARN.has(J.key)) { T.warned += dt; if (R && !WARN.has(R.key)) { T.over += dt; T.calls[R.key] = (T.calls[R.key] ?? 0) + dt; } }
}
const own = lines.filter(c => c.own), bad = own.filter(c => !c.ok || c.at == null || c.at - c.due > 4 || c.cut > 0.6);
if (loud) for (const c of lines) console.log(`${Math.floor(t = c.at ?? c.due, c.at ?? c.due)} s`.padStart(6), c.key.padEnd(12), !c.ok ? 'not taken' : c.at == null ? 'DROPPED' : c.cut > 0.6 ? `CUT with ${c.cut.toFixed(1)} s to go` : c.at - c.due > 0.4 ? `${(c.at - c.due).toFixed(1)} s late` : '');
console.log(`${mins} minutes: wave ${C.wave}, ${own.length} lines of the calls: ${bad.length ? bad.map(c => `${c.key} ${!c.ok ? 'not taken' : c.at == null ? 'dropped' : c.cut > 0.6 ? 'cut, ' + c.cut.toFixed(1) + ' s left' : 'late ' + (c.at - c.due).toFixed(1)}`).join('; ') : 'every one in its time'}`);
console.log(`the radio speaks ${Math.round(T.radio / mins / 0.6)}% of the time; ${T.warned.toFixed(0)} s of cockpit warnings, ${T.over.toFixed(1)} s of them with somebody talking: ${Object.entries(T.calls).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ')}`);
console.log(`${T.starts} lines, ${T.soon} of them within 1.5 s after another (${Object.entries(T.near).map(([k, v]) => `${k} ${v}`).join(', ')}); the longest stretch without a second's pause ${T.longest.toFixed(0)} s, the longest silence ${T.quiet.toFixed(0)} s`);
console.log(Object.entries(by).sort((a, b) => b[1][1] - a[1][1]).map(([k, v]) => `${k} ${v[0]}x ${v[1].toFixed(0)}s`).join(', '));
console.log(`${C.player.kills} shot down, ${C.player.losses} jets lost; waves at ${W.waves.join(' ')} s; the longest ${W.slowest[0].toFixed(0)} s (until wave ${W.slowest[1]}${t - W.at > W.slowest[0] ? `; and ${(t - W.at).toFixed(0)} s in wave ${C.wave} at the end` : ''}); nobody to fight for ${W.emptyMost[0].toFixed(1)} s at ${W.emptyMost[1].toFixed(0)}; one left over for ${W.oneMost[0].toFixed(0)} s at ${W.oneMost[1].toFixed(0)}: ${W.oneMost[2]}`);
console.log(`calls: ${W.calls.map(c => c.join(' ')).join(', ')}; bonus ${K?.pot ?? C.calls?.pot}, ${W.odd.length ? 'ODD: ' + [...new Set(W.odd)].slice(0, 5).join(', ') : 'nothing odd'}`);
