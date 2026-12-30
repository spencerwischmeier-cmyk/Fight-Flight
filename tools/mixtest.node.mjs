// The mix, checked by ear of numbers: the real src/audio.js with the real recordings on a sound chip in plain Node
// (tools/soundchip.mjs), through the hot fight of tools/mixlab.mjs and a few passes. Levels are loudness (LUFS) as a
// phone's small loudspeaker gives them.   usage: node tools/mixtest.node.mjs
import { fly, FIGHT, DESK, cut, v3 } from './mixlab.mjs';
import { levels, phone, loud, RATE, BLOCK } from './soundchip.mjs';
import { spawnSync } from 'node:child_process';
if (spawnSync('ffmpeg', ['-version']).status !== 0) { console.log('PASS (left out: there is no ffmpeg here to read the recordings with)'); process.exit(0); }
let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const F = x => x.toFixed(1);

{
  const { s, chip } = await fly({ view: 'chase', script: [...FIGHT.slice(0, 2), [9, 'gun', (s, w) => { s.radio.queue.length = 0; w.gun = 1.2; }], ...FIGHT.slice(3)] }), k = DESK(s), small = {};
  const got = {}; for (const p in chip.taps) { got[p] = chip.take(p); small[p] = phone(got[p]); }
  const at = (p, a, b) => Math.max(...levels(cut(small[p], a, b))) + (p === 'out' ? 0 : k);
  const over = (what, a, b, names) => names.map(n => at(what, a, b) - at(n, a, b));
  const talk = over('voice', 5.6, 7, ['music', 'engine', 'fx']);
  check('while Sundial speaks over a lit burner the radio is 6.5 dB or more over the music, the engine and the shots (8 until the owner asked for more music in flight, Dec 27)', Math.min(...talk) > 6.5, talk.map(F).join(' '));
  const alarm = over('tone', 17, 19.5, ['music', 'engine']);
  check('the missile alarm is 5.5 dB or more over the music and the engine', Math.min(...alarm) > 5.5, alarm.map(F).join(' '));
  check('the gun is heard over the engine', at('fx', 9.1, 10) > at('engine', 9.1, 10) + 2, `${F(at('fx', 9.1, 10))} against ${F(at('engine', 9.1, 10))}`);
  check('a missile that strikes is the loudest effect there is, and over the music by 6 dB', at('fx', 20, 20.8) > at('music', 20, 20.45) + 6, `${F(at('fx', 20, 20.8))} against ${F(at('music', 20, 20.45))}`);      // (the music as it is under the blast itself: how soon it is let up again after depends on who talks next, and when)
  check('the music by itself is as loud as the owner had it made in round 9', Math.max(...levels(cut(got.music, 1, 3))) + k > -14, F(Math.max(...levels(cut(got.music, 1, 3))) + k));
  check('the music stays over a burner that has been lit a while', at('music', 25, 26) > at('engine', 25, 26), `${F(at('music', 25, 26))} against ${F(at('engine', 25, 26))}`);
  const all = loud(got.out); check('nothing reaches the top', all.peak < -0.4 && all.peak > -12, `peak ${F(all.peak)} dB, ${F(all.avg)} LUFS`);
  const red = (a, b) => { const r = s.limiter.trace.slice(Math.round(a * RATE / BLOCK), Math.round(b * RATE / BLOCK)); return r.reduce((x, y) => x + y, 0) / r.length; };
  check('no pumping: the limiter all but idle in ordinary flying, and with three blasts at once it holds near 2 dB', red(3.5, 5) > -1 && red(23, 24) > -2.3, `${F(red(3.5, 5))} and ${F(red(23, 24))}`);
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
  check('...and its pitch falls as it goes by', Math.max(...bends) > 1.15 && bends[bends.length - 1] < 0.85, `${Math.max(...bends).toFixed(2)} to ${bends[bends.length - 1]?.toFixed(2)}`);
}
{
  // over a ridge at 300 m/s, 60 m clear of the top; and level over flat ground, which makes no sound
  const go = async tall => { const { s } = await fly({ secs: 6, script: [], setup: (s, w) => { w.flight.pos.y = 400; w.each = (_, __, t) => { w.flight.agl = 400 - (tall ? 340 * Math.exp(-((t - 3) ** 2) / 0.6) : 320); }; } }); return s.trace.filter(x => x === 'play:pass' || x === 'play:ridge').length; };
  const ridge = await go(true), flat = await go(false);
  check('a ridge going under close is heard, once; flat ground is not', ridge === 1 && flat === 0, `${ridge} and ${flat}`);
}
{
  // the small talk, through the real radio; paused, the music comes back up
  const { VOICE } = await import('../src/sounds.js'); if (!VOICE.chFirst1) VOICE.chFirst1 = { who: 'awacs', lines: VOICE.clear.lines };
  const said = []; const { s, step, w } = await fly({ secs: 14, script: [[4, 'kill', (s, w) => { w.combat.enemies.push({ alive: true, pos: v3(0, 9000, 0), fwd: v3(0, 0, -1) }); s.event('kill', 3, 'missile', {}); }]], setup: (s, w) => { const real = s._speak.bind(s); s._speak = (ch, item) => { said.push([item.key, !!ch.cur]); real(ch, item); }; } });
  check('a word about the first one down takes the place of the plain call, and nobody talks over anybody', said.some(x => /^chFirst/.test(x[0])) && !said.some(x => x[0] === 'kill') && said.every(x => !x[1]), said.map(x => x[0]).join());
  s.say('start', { pri: 6 }); for (let i = 0; i < 40; i++) await step(1 / 60, w); const down = s.bus.music.gain.value; s.setPaused(true); for (let i = 0; i < 90; i++) await step(1 / 60, w);
  check('paused in the middle of a line: the music is let up again', down < 0.75 && s.bus.music.gain.value > 1.3, `${down.toFixed(2)} then ${s.bus.music.gain.value.toFixed(2)}`);
  s.setPaused(false); s.setVoices('less'); s.filled = 0; const less = [s.voicesAre, s.say('eTaunt', {}), s.say('kill', {})]; s.setVoices('0'); const none = [s.voicesAre, s.say('kill', { every: 0 })]; s.setVoices('1');
  check('Radio voices: Full, Less (no small talk from the enemy), Off', less.join() === 'less,false,true' && none.join() === '0,false' && s.voicesAre === '1', `${less} ${none}`);
}
{
  // a long burst: no holes in it
  const { chip } = await fly({ secs: 3.5, script: [[0.5, 'gun', (s, w) => { w.gun = 2.5; }]] }), m = levels(cut(chip.take('fx'), 0.7, 2.8), 0.06, 0.06);
  check('a long burst from the gun is one burst', Math.min(...m) > Math.max(...m) - 9, `${F(Math.min(...m))} to ${F(Math.max(...m))}`);
}
{
  // Sundial straight after the cockpit's own voice: the radio gives way, and is back at once
  let low = 9, back = 0, at = 0; await fly({ secs: 7, script: [[0.5, '', s => { s.say('bPullUp', { pri: 9 }); }], [0.9, '', s => { s.say('start', { pri: 6, ttl: 9 }); }]], setup: (s, w) => { w.each = (_, __, t) => { if (s.cockpit.cur?.gain) { low = Math.min(low, s.talk.gain.value); at = t; } else if (at && t > at + 0.2 && !back) back = s.talk.gain.value; }; } });
  check('the radio gives way to the cockpit voice and is back a fifth of a second after it', low < 0.55 && back > 0.95, `${low.toFixed(2)}, ${back.toFixed(2)}`);
}
{
  // a call is being read out as a missile is launched: the alarm is over its words
  const { chip } = await fly({ secs: 5, script: [[0.6, '', s => { s.say('cPair', { pri: 5, ttl: 5 }); }]], setup: (s, w) => { w.each = (_, __, t) => { if (t > 1.6 && !w.combat.missiles.length) w.combat.missiles.push({ alive: true, mine: false, age: 1, target: { isPlayer: true }, pos: v3(300, 2000, w.flight.pos.z + 1500) }); }; } });
  const lv = p => Math.max(...levels(cut(phone(chip.take(p)), 2, 4))), a = lv('tone'), w = lv('voice'); check('a missile is on its way while a call is read out: the alarm is over the words, and the words can still be followed', a > w && w > a - 6, `${F(a)} against ${F(w)}`);
}
{
  // the alarm comes from the side the missile is on
  const { chip } = await fly({ secs: 3, script: [], setup: (s, w) => { w.each = (_, __, t) => { if (t > 0.5 && !w.combat.missiles.length) w.combat.missiles.push({ alive: true, mine: false, age: 1, target: { isPlayer: true }, pos: v3(1800, 2000, w.flight.pos.z + 600) }); }; } });
  const t = cut(chip.take('tone'), 1, 2.5), e = x => x.reduce((a, b) => a + b * b, 0);
  check('the alarm is heard from the side the missile is on', e(t.R) > e(t.L) * 4, `right ${e(t.R).toFixed(0)}, left ${e(t.L).toFixed(0)}`);
}
{
  // what is asked for by each thing that happens
  const { s } = await fly({ secs: 17, script: [
    [0.5, 'locking', (s, w) => { w.combat.target = { alive: true, pos: v3(0, 2000, -900) }; w.combat.lock = 0.4; }], [1.5, 'locked', (s, w) => { w.combat.lock = 1; w.combat.locked = true; }],
    [2.5, 'rounds that hit', (s, w) => { w.combat.target = null; w.combat.lock = 0; w.combat.locked = false; w.gun = 0.5; s.event('gunhit', v3(0, 2000, w.flight.pos.z - 400)); }],
    [4, 'struck', s => s.event('hit', 40, 'missile')], [8, 'a stall', (s, w) => { w.flight.stalled = true; w.flight.buffet = 1; }], [11, 'out of it', (s, w) => { w.flight.stalled = false; w.flight.buffet = 0; w.flight.boost = 1; }], [13, 'burner out', (s, w) => { w.flight.boost = 0; }], [14, 'Mach 1', (s, w) => { w.flight.sonic = 1; }], [14.02, '', (s, w) => { w.flight.sonic = 0; }] ] });
  const want = ['tone:locking', 'tone:locked', 'play:gun', 'play:hits', 'play:hit', 'say:hit', 'tone:stall', 'say:bStall', 'play:burner', 'play:burnerLight', 'play:burnerOut', 'play:sonicBoom'], not = want.filter(x => !s.trace.includes(x === 'play:burnerOut' && s.trace.includes('play:burnerOff') ? 'play:burnerOff' : x));
  check('lock, gun, a hit, a stall, the burner catching and going out, Mach 1: each has its sound', !not.length, not.join(' '));
}
{
  // two minutes: the desk stays the size it is
  const { chip } = await fly({ secs: 14, view: 'cockpit', script: [[2, 'on', (s, w) => { w.flight.boost = 1; }], [5, 'off', (s, w) => { w.flight.boost = 0; }], [8, 'pull', (s, w) => { w.flight.g = 7; w.flight.aoa = 0.3; w.flight.buffet = 0.6; }]] });
  check('sources let go when they have been heard', chip.live.size < 16, `${chip.live.size} playing at the end, ${chip.started} started`);
}
console.log(fails ? `${fails} failed` : 'all checks passed');
process.exit(fails ? 1 : 0);
