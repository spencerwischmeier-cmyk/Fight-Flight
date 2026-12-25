// The mix, heard and measured without a browser: a hot fight of 26 seconds flown on tools/soundchip.mjs with the real
// src/audio.js and the real recordings. Prints how loud each part of the mix is at each moment (loudness as
// broadcasters measure it, and again through a phone's small loudspeaker), what the limiter takes off, and can write it
// to a WAV to listen to.   usage: node tools/mixlab.mjs [chase|cockpit|nose] [out.wav]
import { bench, loud, levels, phone, wav, RATE } from './soundchip.mjs';

export const v3 = (x = 0, y = 0, z = 0) => ({ x, y, z });
export function sky(view = 'chase') {
  const flight = { boost: 0, speed: 300, spool: 0, brake: 0, stalled: false, highG: 0, buffet: 0, low: 0, g: 1, strain: 0, sonic: 0, aoa: 0, agl: 2000, mach: 0.9, floor: 40, pos: v3(0, 2000, 0), vel: v3(0, 0, -300), forward: v3(0, 0, -1), right: v3(1, 0, 0) };
  // (somebody is always three kilometres ahead: with nobody near the music rests, src/conductor.js)
  const combat = { player: { dead: false }, enemies: [{ kind: 'fighter', alive: true, ahead: 3000, speed: 300, pos: v3(0, 2000, -3000), fwd: v3(0, 0, -1) }], friends: [], missiles: [], gunT: null, now: 0, lock: 0, locked: false, target: null };
  return { flight, combat, camera: { matrixWorld: { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 2000, 12, 1] } }, view, started: true, input: { brake: 0 } };
}
// what happens, and when
export const FIGHT = [
  [3, 'burner lights', (s, w) => { w.flight.boost = 1; }],
  [5, 'Sundial speaks', s => s.say('start', { pri: 6 })],
  [9, 'the gun', (s, w) => { w.gun = 1.2; }],
  [11, 'own missile away', s => s.event('launch', { mine: true })],
  [13, 'hit at 700 m, a kill called', (s, w) => { s.event('explode', v3(150, 2000, w.flight.pos.z - 700), 1); s.event('kill', 3, 'missile'); }],
  [16, 'missile coming in', (s, w) => { w.combat.missiles.push(w.ms = { alive: true, mine: false, age: 1, target: { isPlayer: true }, pos: v3(900, 2000, w.flight.pos.z + 2600), vel: v3(-250, 0, -700) }); s.event('launch', w.ms); }],
  [20, 'it strikes', (s, w) => { w.ms.alive = false; w.combat.missiles.length = 0; s.event('explode', v3(5, 2000, w.flight.pos.z + 5), 1); s.event('hit', 40, 'missile'); }],
  [23, 'three blasts at once', (s, w) => { for (const x of [-200, 80, 260]) s.event('explode', v3(x, 2000, w.flight.pos.z - 350), 1.3); }],
];
export async function fly({ view = 'chase', secs = 26, script = FIGHT, setup, store } = {}) {
  const B = await bench({ store }), { s, chip } = B, w = sky(view);
  chip.tap('out', s.out); chip.tap('music', s.bus.music); chip.tap('voice', s.bus.voice); chip.tap('tone', s.bus.tone); chip.tap('fx', s.fxOut ?? s.bus.fx); chip.tap('engine', s.bus.engine); if (s.bus.seat) chip.tap('seat', s.bus.seat);
  (s.limiter ?? s.out).trace = []; s.trace = []; s.setScene('fight'); setup?.(s, w, chip);
  const todo = script.slice(), dt = 1 / 60;
  for (let t = 0; t < secs; t += dt) {
    while (todo.length && todo[0][0] <= t) todo.shift()[2](s, w);
    const f = w.flight, c = w.combat; c.now += dt; if (w.gun > 0) { w.gun -= dt; c.gunT = c.now; }
    f.spool += (f.boost - f.spool) * Math.min(1, dt * 3); f.speed += (f.boost ? 460 - f.speed : 300 - f.speed) * dt * 0.3; f.pos.z -= f.speed * dt; for (const e of c.enemies) if (e.ahead) e.pos.z = f.pos.z - e.ahead; w.camera.matrixWorld.elements[14] = f.pos.z + 12;
    for (const m of c.missiles) { m.age += dt; const k = Math.max(0.02, 1 - dt * 0.55); m.pos.x *= k; m.pos.z = f.pos.z + (m.pos.z - f.pos.z + f.speed * dt) * k; }
    w.each?.(s, w, t, dt);
    await B.step(dt, w);
  }
  return { ...B, w };
}
// one part of the mix between two moments: [as measured, through a phone's loudspeaker], in LUFS at the output (the
// main fader and the limiter's own make-up gain are added on, so the parts can be read against the whole)
export const DESK = s => 20 * Math.log10(s.master.gain.value * (s.limiter ? s.limiter.make * s.out.gain.value : s.out.make ?? 1));
export const cut = ({ L, R }, a, b) => ({ L: L.subarray(Math.round(a * RATE), Math.round(b * RATE)), R: R.subarray(Math.round(a * RATE), Math.round(b * RATE)) });

if (process.argv[1]?.endsWith('mixlab.mjs')) {
  const F = n => (n < -60 ? '    . ' : n.toFixed(1).padStart(6)), view = process.argv[2] || 'chase', { s, chip } = await fly({ view });
  const at = [[1, 3, 'cruise'], [4, 5, 'burner'], [5.3, 7, 'Sundial over burner'], [9.1, 10.2, 'gun'], [11, 12, 'own missile'], [13.2, 14.4, 'hit at 700 m'], [14.4, 15.8, 'kill called'], [16.1, 16.5, 'launch at us'], [17, 19.5, 'alarm + voices'], [20, 20.8, 'struck'], [23, 24, 'three blasts'], [25, 26, 'after']];
  const parts = ['music', 'engine', 'seat', 'fx', 'tone', 'voice', 'out'], got = Object.fromEntries(parts.map(p => [p, chip.take(p)])), small = Object.fromEntries(parts.map(p => [p, phone(got[p])]));
  console.log(view.padEnd(22) + parts.map(p => p.padStart(12)).join('') + '   limiter dB (each part: loudest 0.4 s | through a phone)');
  for (const [a, b, name] of at) {
    const k = DESK(s), red = s.limiter.trace.slice(Math.round(a * RATE / 128), Math.round(b * RATE / 128));
    console.log(name.padEnd(22) + parts.map(p => { const o = p === 'out' ? 0 : k; return F(Math.max(...levels(cut(got[p], a, b))) + o) + F(Math.max(...levels(cut(small[p], a, b))) + o); }).join('') + `   ${Math.min(...red).toFixed(1)} avg ${(red.reduce((x, y) => x + y, 0) / red.length).toFixed(1)}`);
  }
  const all = loud(got.out); console.log(`whole: ${all.avg.toFixed(1)} LUFS, peak ${all.peak.toFixed(1)} dB; nodes made ${chip.made}, sources started ${chip.started}`);
  if (process.argv[3]) wav(got.out, process.argv[3]);
}
