// How loud everything on the airfield and on the deck is, one by one, where he hears it: the jet stopped on the runway by the sheds, or on the deck by the wires,
// the camera behind it. The real desk and recordings on the sound chip (no browser). LUFS through a phone's loudspeaker, the loudest 0.4 s, beside the idling engine.
// usage: node tools/placelab.mjs [echo]    (echo: only the burner lit by the sheds, and what they throw back)
import { bench, clip, levels, phone } from './soundchip.mjs';
import { layoutBase } from '../src/base.js';
import * as P from '../src/place-sound.js';
import { game } from '../src/game.js';
import { readFileSync } from 'node:fs';
import { SFX } from '../src/sounds.js';
const src = readFileSync(new URL('../src/audio.js', import.meta.url), 'utf8'), table = n => Function('return ' + new RegExp('const ' + n + ' = (\\{[\\s\\S]*?\\});').exec(src)[1])(), TRIM = table('TRIM'), EVEN = table('EVEN');
const v = (x, y, z) => ({ x, y, z }), dt = 1 / 60, { s, chip, step } = await bench({ store: { music: '0' } }); s.level.voices = false; s.clips.ceiling = 400e6;
const L = layoutBase({ x: 3000, z: -900, height: 24, heading: 0.9 }), base = { ...L, y: 24, length: 1000 }, m = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const f = { pos: v(0, 27, 0), forward: v(L.ax, 0, L.az), speed: 0, boost: 0, spool: 0, g: 1, agl: 3, floor: 0, highG: 0, aoa: 0, gear: 1, wheels: 1 };
const w = { flight: f, combat: { player: { dead: false, pos: f.pos }, enemies: [], friends: [], missiles: [], target: null, now: 0 }, camera: { matrixWorld: { elements: m } }, view: 'chase', started: true, input: null, film: false, scenery: { base, sky: 'noon', rain: 0 } };
let clock = 0; Object.defineProperty(game, 'time', { get: () => clock, configurable: true });
const go = async (secs, each) => { for (let i = 0; i < secs * 60; i++) { each?.(i / 60); clock += dt; await step(dt, w); } }, top = x => Math.max(...levels(phone(x))), say = (n, x, more = '') => console.log(`  ${n.padEnd(16)} ${x.toFixed(1).padStart(6)}  ${more}`);
const put = (x, y, z) => { m[12] = x; m[13] = y; m[14] = z; };
const fresh = () => chip.tap('out', s.out); fresh(); 
const ship = { on: true, pos: v(4000, 0, 9000), heading: 0, body: { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 4000, 0, 9000, 1] } };
const spots = { field: [() => { const c = L.at(-60, 0), e = L.at(-84, 6); f.pos.x = c.x; f.pos.z = c.z; put(e.x, 32, e.z); }, P.FIELD_NOW, P.ANSWERS.field], deck: [() => { game.carrier = ship; f.pos.x = 4000; f.pos.y = 22; f.pos.z = 9040; f.forward = v(0, 0, -1); put(4008, 27, 9062); }, P.SHIP_NOW, P.ANSWERS.ship] };
// (each recording measured by itself, then set down by what the desk gives it there: quick, and every take is seen. +2 dB: the limiter's own, and the last fader)
const run = chip.run.bind(chip), quick = () => { chip.run = secs => { chip.frame += Math.round(secs * 44100 / 128); }; }, db = x => 20 * Math.log10(Math.max(x, 1e-6)), known = {};
const own = file => (known[file] ??= (() => { const b = clip(`sfx/${file}.mp3`), x = { L: b.getChannelData(0), R: b.getChannelData(1) }; return Math.max(...levels(phone(x), Math.min(0.4, b.duration * 0.6))); })()) + 2;
const only = process.argv[2]; if (only !== 'echo') for (const [name, [place, now, answers]] of Object.entries(spots)) {
  chip.run = run; place(); s.rolling = 1; const upd = s.places.update.bind(s.places); s.places.update = () => {}; await go(7); fresh(); await go(1.5); console.log(`${name}: the engine idling`); say('idle', top(chip.take('out'))); quick();
  s.places.update = (d, q) => { s.places.nextAt = 1e9; upd(d, q); }; const done = new Set();
  for (const sky of name === 'field' ? ['dusk', 'noon'] : ['noon']) { w.scenery.sky = sky; for (let i = 0; i < 12; i++) { await go(3); for (const [q, V] of s.places.voices) { const x = own(SFX[V.L.name].files[0]) + db(V.L.level * SFX[V.L.name].gain * V.L.trim); if (!(q.top > x)) q.top = x; done.add(q); } } }
  let all = 0; for (const q of [...done].sort((a, b) => b.top - a.top)) { if (q.when !== 'night') all += 10 ** (q.top / 10); say(q.name, q.top, `standing${q.path ? ', drives (nearest)' : q.taxi ? ', taxies (nearest)' : ''}`); } say('all standing', 10 * Math.log10(all));
  for (const q of [...now, ...Object.values(answers).flat().map(([n, or, , q]) => ({ ...q, name: n, or, loud: 1 }))]) {
    const l = [], play = s.play; let gain = 0; for (const file of SFX[q.name]?.files ?? []) { const t = s._gain; s.play = (n, o) => { const E = s.ear, d = Math.hypot(o.pos.x - E.x, o.pos.y - E.y, o.pos.z - E.z); gain = SFX[n].gain * (TRIM[n] ?? 1) * (EVEN[file] ?? 1) * o.gain / (1 + (d / o.ref) ** 1.25) * 0.5; return null; }; s.places._shot(q, 1); s.play = play; l.push(own(file) + db(gain)); }
    say(q.name, Math.max(...l), l.map(x => x.toFixed(1)).join(' ')); }
  s.places.update = upd;
}
chip.run = run;
// the burner lit on the runway, and put out again: how loud its echo is beside it
game.carrier = null; { const c = L.at(-60, 0), e = L.at(-84, 6); f.pos.x = c.x; f.pos.y = 27; f.pos.z = c.z; f.forward = v(L.ax, 0, L.az); put(e.x, 32, e.z); }
s.places.nextAt = 1e9; await go(5); const X = s.places.back; console.log('the burner by the sheds:', X ? `echo ${X.late.toFixed(2)} s late` : 'NO ECHO');
if (X) { f.boost = 1; for (let k = 0; k < 7; k++) { fresh(); chip.tap('echo', X.side); if (k === 4) f.boost = 0; await go(1, () => { f.spool += (f.boost - f.spool) * 0.06; }); say(`second ${k + 1}`, top(chip.take('out')), `echo alone ${top(chip.take('echo')).toFixed(1)}`); } }
process.exit(0);
