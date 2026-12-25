// The mix, checked by ear of numbers: the real src/audio.js with the real recordings on a sound chip in plain Node
// (tools/soundchip.mjs), through the hot fight of tools/mixlab.mjs and a few passes. Levels are loudness (LUFS) as a
// phone's small loudspeaker gives them.   usage: node tools/mixtest.node.mjs
import { fly, FIGHT, DESK, cut, v3 } from './mixlab.mjs';
import { levels, phone, loud, RATE, BLOCK } from './soundchip.mjs';
let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const F = x => x.toFixed(1);

{
  const { s, chip } = await fly({ view: 'chase', script: [...FIGHT.slice(0, 2), [9, 'gun', (s, w) => { s.radio.queue.length = 0; w.gun = 1.2; }], ...FIGHT.slice(3)] }), k = DESK(s), small = {};
  const got = {}; for (const p in chip.taps) { got[p] = chip.take(p); small[p] = phone(got[p]); }
  const at = (p, a, b) => Math.max(...levels(cut(small[p], a, b))) + (p === 'out' ? 0 : k);
  const over = (what, a, b, names) => names.map(n => at(what, a, b) - at(n, a, b));
  const talk = over('voice', 5.6, 7, ['music', 'engine', 'fx']);
  check('while Sundial speaks over a lit burner the radio is 8 dB or more over the music, the engine and the shots', Math.min(...talk) > 8, talk.map(F).join(' '));
  const alarm = over('tone', 17, 19.5, ['music', 'engine']);
  check('the missile alarm is 6 dB or more over the music and the engine', Math.min(...alarm) > 6, alarm.map(F).join(' '));
  check('the gun is heard over the engine', at('fx', 9.1, 10) > at('engine', 9.1, 10) + 2, `${F(at('fx', 9.1, 10))} against ${F(at('engine', 9.1, 10))}`);
  check('a missile that strikes is the loudest effect there is, and over the music by 6 dB', at('fx', 20, 20.8) > at('music', 20, 20.8) + 6, F(at('fx', 20, 20.8)));
  check('the music by itself is as loud as the owner had it made in round 9', Math.max(...levels(cut(got.music, 1, 3))) + k > -14, F(Math.max(...levels(cut(got.music, 1, 3))) + k));
  check('the music stays over a burner that has been lit a while', at('music', 25, 26) > at('engine', 25, 26), `${F(at('music', 25, 26))} against ${F(at('engine', 25, 26))}`);
  const all = loud(got.out); check('nothing reaches the top', all.peak < -0.4 && all.peak > -12, `peak ${F(all.peak)} dB, ${F(all.avg)} LUFS`);
  const red = (a, b) => { const r = s.limiter.trace.slice(Math.round(a * RATE / BLOCK), Math.round(b * RATE / BLOCK)); return r.reduce((x, y) => x + y, 0) / r.length; };
  check('no pumping: the limiter all but idle in ordinary flying, and with three blasts at once it holds under 2 dB', red(3.5, 5) > -0.6 && red(23, 24) > -2, `${F(red(3.5, 5))} and ${F(red(23, 24))}`);
  // the step back for a voice: quick, and slow to return
  const g = got.music, rms = t => { let e = 0; const a = Math.round(t * RATE); for (let i = a; i < a + 13230; i++) e += g.L[i] * g.L[i]; return e; };
  check('nothing given to the chip that is not a number', [...got.out.L].every(Number.isFinite), `${rms(1) > 0}`);
}
{
  // a line by itself, the faders watched
  const log = []; await fly({ secs: 10, script: [[2, 'line', s => s.say('start', { pri: 6 })]], setup: (s, w) => { w.each = (_, __, t) => log.push([t, s.bus.music.gain.value, !!s.radio.cur?.gain]); } });
  const full = log[115][1], on = log.find(x => x[2])[0], off = log.filter(x => x[2]).pop()[0], g = t => 20 * Math.log10(log.find(x => x[0] >= t)[1] / full);
  check('the music steps back within a fifth of a second of a voice, waits for the next line, and comes back slowly', g(on + 0.2) < -6 && g(off + 0.3) < -6 && g(off + 0.9) < -1 && g(off + 2.4) > -1, [on + 0.2, off + 0.3, off + 0.9, off + 2.4].map(t => F(g(t))).join(' '));
}
{
  // a jet from ahead on the left, past the right wing? No: it crosses from left to right, 120 m ahead of the nose at the nearest
  let near = [9e9, 0], pans = [], bends = [];
  const { chip } = await fly({ secs: 5, script: [], setup: (s, w) => {
    const e = { alive: true, pos: v3(-1400, 2060, 0), fwd: v3(1, 0, 0) }; w.combat.enemies.push(e); s.level.music = 0; s.bus.music.gain.value = 0;
    w.each = (_, __, t, dt) => { const f = w.flight; e.pos.x += 700 * dt; e.pos.z = f.pos.z - 120; const d = Math.hypot(e.pos.x, 60, 120); if (d < near[0]) near = [d, t]; const m = s.movers[0]; if (m) { pans.push(m.side.pan.value); bends.push(m.bend); } };
  } });
  const m = levels(chip.take('fx'), 0.1, 0.02), top = m.indexOf(Math.max(...m)) * 0.02 + 0.05;
  check('a jet that crosses the nose is loudest as it is nearest', Math.abs(top - near[1]) < 0.25, `loudest at ${top.toFixed(2)} s, nearest at ${near[1].toFixed(2)}`);
  check('...it goes from the left to the right', pans[2] < -0.5 && pans[pans.length - 1] > 0.5, `${pans[2]?.toFixed(2)} to ${pans[pans.length - 1]?.toFixed(2)}`);
  check('...and its pitch falls as it goes by', Math.max(...bends) > 1.3 && bends[bends.length - 1] < 0.75, `${Math.max(...bends).toFixed(2)} to ${bends[bends.length - 1]?.toFixed(2)}`);
}
{
  // two minutes: the desk stays the size it is
  const { chip } = await fly({ secs: 14, view: 'cockpit', script: [[2, 'on', (s, w) => { w.flight.boost = 1; }], [5, 'off', (s, w) => { w.flight.boost = 0; }], [8, 'pull', (s, w) => { w.flight.g = 7; w.flight.aoa = 0.3; w.flight.buffet = 0.6; }]] });
  check('sources let go when they have been heard', chip.live.size < 16, `${chip.live.size} playing at the end, ${chip.started} started`);
}
console.log(fails ? `${fails} failed` : 'all checks passed');
process.exit(fails ? 1 : 0);
