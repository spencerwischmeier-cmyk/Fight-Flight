// A real fight, heard: the real jet and the real enemies (src/flight.js, src/combat.js) flown for four minutes by a
// simple pilot, with the real src/audio.js on the sound chip in plain Node. The first forty seconds are worked out sample by
// sample and measured; the rest only looks at what is asked for.   usage: node tools/soundsortietest.node.mjs
import * as THREE from 'three';
import { spawnSync } from 'node:child_process';
import { bench, loud, levels, phone, RATE, BLOCK } from './soundchip.mjs';
if (spawnSync('ffmpeg', ['-version']).status !== 0) { console.log('PASS (left out: there is no ffmpeg here to read the recordings with)'); process.exit(0); }
let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const { VOICE } = await import('../src/sounds.js'), { CHATTER } = await import('../src/chatter-lines.js');
// (the small talk counts as recorded, under borrowed recordings)
const chat = Object.values(CHATTER).flatMap(t => t.lines); for (const [k, who, text] of chat) VOICE[k] ??= { who, lines: [[text, 'kill-1a']] };
const { s, chip, step } = await bench({ store: { music: '2' } });
const { Flight } = await import('../src/flight.js'), { Combat, PLAYER_TARGET } = await import('../src/combat.js');
const flight = new Flight({ pitch: 0 }), world = { noise: null, cloudAt: () => 0, cloudBetween: () => 0, reset: false };
const c = new Combat({ jet: { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() }, world, flight });
const news = {}; c.onEvent = (name, a, b, d) => { news[name] = (news[name] ?? 0) + 1; s.event(name, a, b, d); }; c.setLevel('normal'); c.setEnabled(true); c.reset();
const cam = new THREE.PerspectiveCamera(), w = { flight, combat: c, camera: cam, view: 'chase', started: true, input: null, scenery: {} };
const inp = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false }, v = new THREE.Vector3();
s.trace = []; s.limiter.trace = []; s.setScene('fight'); chip.tap('out', s.out); chip.tap('music', s.bus.music);
const said = [], over = []; const speak = s._speak.bind(s); s._speak = (ch, item) => { said.push([s.clock, item.key]); if (/^ch[A-Z]/.test(item.key) && item.pri < 1 && (ch.cur || c.missiles.some(m => m.alive && !m.mine && m.target === PLAYER_TARGET))) over.push(item.key); speak(ch, item); };
let quiet = 0, talked = 0, longest = 0, spell = 0;      // how much of the time somebody talks, and the longest stretch without a pause of a second
if (process.env.OLD) Object.defineProperty(s, 'filled', { get: () => 0, set() {} });      // (OLD=1: as it was before the small calls gave way)
// what the music does all the while (src/conductor.js)
const tune = [], look = s.conductor.look.bind(s.conductor); s.conductor.look = (d, o) => { const r = look(d, o); if (r) tune.push([s.clock, r + (s.conductor.next ? '+' : '')]); return r; };
const dt = 1 / 60, real = chip.run.bind(chip); let now = 0, bad = 0;
for (let i = 0; i < 60 * 240; i++) {
  if (i === 2400) chip.run = secs => { chip.frame += Math.round(secs * RATE / BLOCK); for (const k of ['fight', 'next', 'calm']) { const el = s.deck[k].el; if (el.playing && el.buf) { el.pos += secs * RATE; if (el.currentTime >= el.duration) { el.pos = 0; el.done = true; el.playing = false; for (const f of el.on.ended ?? []) f(); } } } for (const x of chip.live) if (chip.currentTime >= x.stopAt || (x.buffer && !x.loop && chip.currentTime > x.startAt + x.buffer.duration + 0.5)) x.over(Infinity); };
  const t = c.target; inp.x = inp.y = inp.boost = inp.brake = 0; inp.gun = false;
  if (t) {
    v.copy(t.pos).sub(flight.pos); const d = v.length(), ex = Math.atan2(v.dot(flight.right), v.dot(flight.forward)), ey = Math.asin(Math.max(-1, Math.min(1, v.dot(flight.up) / Math.max(d, 1))));
    inp.x = Math.max(-1, Math.min(1, ex * 3)); inp.y = Math.max(-1, Math.min(1, ey * 3)); if (d > 2600 && Math.abs(ex) < 0.5) inp.boost = 1; if (d < 900 && Math.abs(ex) > 0.6) inp.brake = 1;
    if (c.locked) c.fireMissile(); inp.gun = d < 900 && Math.hypot(ex, ey) < 0.05;
  }
  if (flight.pos.y < 500 && flight.forward.y < 0.1) { inp.y = flight.up.y > 0 ? 1 : -1; inp.x = 0; }
  if (c.inbound > 0 && c.player.flares > 0) c.flare();
  flight.update(dt, inp); c.update(dt, inp, (now += dt));
  cam.position.copy(flight.pos).addScaledVector(flight.forward, -22); cam.quaternion.copy(flight.quat); cam.updateMatrixWorld(true);
  w.input = inp; const a = process.hrtime.bigint(); if (s.radio.cur) { talked += dt; spell += dt; quiet = 0; longest = Math.max(longest, spell); } else if ((quiet += dt) > 1) spell = 0;
  try { await step(dt, w); } catch (e) { if (!bad++) console.log(e.stack.slice(0, 500)); }
}
const kills = c.player.kills, talk = said.filter(x => /^ch[A-Z]/.test(x[1])), n = {}; for (const x of talk) n[x[1]] = (n[x[1]] ?? 0) + 1;
check('four minutes of a real fight with no error', bad === 0, `${kills} kills, ${c.player.losses} losses, ${said.length} lines on the radio, ${chip.started} sounds started`);
check('small talk: some, not much, never twice, and never over a voice or a missile', talk.length >= 2 && talk.length <= 21 && Object.values(n).every(x => x === 1) && !over.length, talk.map(x => `${x[0].toFixed(0)}s ${x[1]}`).join(', '));
check('the radio leaves room: in the hottest of fights there are pauses in the talk (without this: 81% and 81 s)', talked / 240 < 0.7 && longest < 50, `${(talked / 2.4).toFixed(0)}% of the time, the longest stretch without a second's pause ${longest.toFixed(0)} s`);
const all = loud(chip.take('out')), red = s.limiter.trace; const held = red.filter(x => x < -3).length / red.length;
check('forty seconds of it: nothing at the top, and the limiter leaning hard for only a moment now and then', all.peak < -0.4 && held < 0.05, `peak ${all.peak.toFixed(1)} dB, ${all.avg.toFixed(1)} LUFS, over 3 dB held ${(held * 100).toFixed(1)}% of the time`);
check('sounds are let go as they end', chip.live.size < 40, `${chip.live.size}`);
{ const m = {}; for (const x of said) m[x[1]] = (m[x[1]] ?? 0) + 1; console.log('on the radio:', Object.entries(m).sort((a, b) => b[1] - a[1]).map(x => x.join(' ')).join(', ')); }
console.log([...new Set(s.trace)].filter(x => /^(play|tone)/.test(x)).join(' '));
console.log('music:', tune.map(([t, k]) => `${t.toFixed(0)} s ${k}`).join(', '));
{ const T = [[0, 'fight'], ...tune], held = T.slice(1).map((x, i) => x[0] - T[i][0]), at = k => T.reduce((n, x, i) => n + (x[1].startsWith(k) ? (T[i + 1]?.[0] ?? 240) - x[0] : 0), 0); check('the music follows without fidgeting', tune.length >= 3 && tune.length <= 30 && held.filter(x => x < 2).length <= 2, `${tune.length} changes in four minutes; as made or lifted ${at('fight') + at('lift') | 0} s, resting ${at('rest') | 0}, silent ${at('still') | 0}`); }
console.log(fails ? `${fails} failed` : 'all checks passed');
process.exit(fails ? 1 : 0);
