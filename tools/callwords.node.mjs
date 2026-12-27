// What the radio says in free flight, with the recordings' own lengths, and what it is saying when the cockpit warns him: the real fight, calls (src/calls.js), warning
// (src/warning.js) and radio (src/audio.js on the sound chip) in plain Node, flown by a stand-in.   usage: node tools/callwords.node.mjs [minutes, 8] [dice, 3] [say: every line]
import * as THREE from 'three';
import { bench } from './soundchip.mjs';
const [mins = '8', dice = '3', loud = ''] = process.argv.slice(2), dt = 1 / 60;
const { s, chip, step } = await bench({ store: { music: '0' } }); chip.run = secs => { chip.frame += Math.round(secs * 44100 / 128); for (const n of [...chip.live]) if (n.end != null && n.end <= chip.currentTime) { chip.live.delete(n); n.onended?.(); } };
Object.assign(globalThis.document ??= {}, { getElementById: () => null, addEventListener() {}, hidden: false });
const { setup, pilot, seed } = await import('./pilotwatch.node.mjs'), { game, emit, on } = await import('../src/game.js'), { installCalls, LINES } = await import('../src/calls.js'), { installWarning } = await import('../src/warning.js'), { VOICE } = await import('../src/sounds.js');
seed(+dice); const F = setup('normal', [34149, 2000, 42500]), C = F.combat, f = F.flight, kept = new Map([['free-best', '5'], ['free-call', dice]]); let t = 0;
C.onEvent = (n, a, b, c) => { s.event(n, a, b, c); emit(n, a, b, c); }; C.toast = () => {};
Object.assign(game, { combat: C, flight: f, sound: s, mode: 'free', started: true, params: new URLSearchParams(''), store: { get: (k, d) => kept.get(k) ?? d, set: (k, v) => kept.set(k, v) }, scenery: { base: { x: 36900, z: 27700 } }, hud: { marks: null }, toast() {} });
const K = installCalls(); installWarning(game, { label() {}, radio: (k, o) => VOICE[k] && s.say(k, { who: 'jet', ...o }) });
const lines = [], open = new Map(), say = s.say.bind(s), speak = s._speak.bind(s), cut = s._cut.bind(s);
s.say = (key, o) => { const ok = say(key, o); if (ok || LINES[key]) { const c = { key, asked: t, due: t + (o?.wait ?? 0), ok, own: !!LINES[key] }; lines.push(c); if (ok) open.set([...s.radio.queue, ...s.cockpit.queue].at(-1), c); } return ok; };
s._speak = (ch, item) => { const c = open.get(item); if (c) { c.at = t; c.jet = ch === s.cockpit; } ch.mine = c; speak(ch, item); };
s._cut = ch => { if (ch.cur && ch.mine) { ch.mine.cut = ch.cur.end - s.clock; } cut(ch); };
C.reset(); C.enabled = true; C.waveTimer = 3.5; emit('begin', { mode: 'free' });
const cam = new THREE.PerspectiveCamera(), w = { flight: f, combat: C, camera: cam, view: 'chase', started: true, input: F.inp, scenery: {} }, T = { warned: 0, over: 0, chased: 0, radio: 0, calls: {} }, WARN = new Set(['bMissile', 'bLocked', 'bPullUp', 'bDamage', 'bStall', 'warn']);
while (t < mins * 60) {
  pilot(F, 'fight'); f.update(dt, C.player.dead ? { ...F.inp, x: 0, y: 0 } : F.inp); if (f.shift.lengthSq() > 0) C.shift(f.shift); C.update(dt, F.inp, t); t += dt; F.now = t; emit('tick', dt, F.inp, t);
  cam.position.copy(f.pos).addScaledVector(f.forward, -22); cam.quaternion.copy(f.quat); cam.updateMatrixWorld(true); await step(dt, w);
  const R = s.radio.cur, J = s.cockpit.cur; if (R) T.radio += dt;
  if (J && WARN.has(J.key)) { T.warned += dt; if (R && !WARN.has(R.key)) { T.over += dt; T.calls[R.key] = (T.calls[R.key] ?? 0) + dt; } }
}
const own = lines.filter(c => c.own), bad = own.filter(c => !c.ok || c.at == null || c.at - c.due > 4 || c.cut > 0.6);
if (loud) for (const c of lines) console.log(`${Math.floor(t = c.at ?? c.due, c.at ?? c.due)} s`.padStart(6), c.key.padEnd(12), !c.ok ? 'not taken' : c.at == null ? 'DROPPED' : c.cut > 0.6 ? `CUT with ${c.cut.toFixed(1)} s to go` : c.at - c.due > 0.4 ? `${(c.at - c.due).toFixed(1)} s late` : '');
console.log(`${mins} minutes: wave ${C.wave}, ${own.length} lines of the calls: ${bad.length ? bad.map(c => `${c.key} ${!c.ok ? 'not taken' : c.at == null ? 'dropped' : c.cut > 0.6 ? 'cut, ' + c.cut.toFixed(1) + ' s left' : 'late ' + (c.at - c.due).toFixed(1)}`).join('; ') : 'every one in its time'}`);
console.log(`the radio speaks ${Math.round(T.radio / mins / 0.6)}% of the time; ${T.warned.toFixed(0)} s of cockpit warnings, ${T.over.toFixed(1)} s of them with somebody talking: ${Object.entries(T.calls).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ')}`);
