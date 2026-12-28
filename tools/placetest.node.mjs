// The airfield and the ship's deck as they sound (src/place-sound.js): the real desk and recordings on the sound chip in plain Node.
// The first half counts and places; the second listens: the field round a jet that has rolled to a stop, against its engine.
// usage: node tools/placetest.node.mjs
import { spawnSync } from 'node:child_process';
import { bench, levels, phone } from './soundchip.mjs';
if (spawnSync('ffmpeg', ['-version']).status !== 0) { console.log('PASS (left out: there is no ffmpeg here to read the recordings with)'); process.exit(0); }
let fails = 0; const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const { game } = await import('../src/game.js'), { SFX } = await import('../src/sounds.js'), { layoutBase } = await import('../src/base.js'), P = await import('../src/place-sound.js');
const v = (x, y, z) => ({ x, y, z }), dt = 1 / 60;
const { s, chip, step } = await bench({ store: { music: '0' } }), run = chip.run.bind(chip); s.level.voices = false;
s.clips.ceiling = s.clips.total + 4 * 14e6;      // (a phone has 14 MB for the rare ones, 36 less the 22 always held; the chip holds every clip in two channels, twice a phone's weight)
const spot = { x: 32600, z: -900, height: 24, heading: 0.9 }, L = layoutBase(spot), base = { ...L, y: 24, length: 1000 };      // (across the edge of the world, so that the going round is tried too)
const f = { pos: v(spot.x, 27, spot.z), forward: v(0, 0, -1), speed: 0, boost: 0, spool: 0, g: 1, agl: 3, floor: 0, highG: 0, aoa: 0, gear: 1, wheels: 1 };
const m = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], ear = (x, y, z) => { m[12] = x; m[13] = y; m[14] = z; };
const w = { flight: f, combat: { player: { dead: false, pos: f.pos }, enemies: [], friends: [], missiles: [], target: null, now: 0 }, camera: { matrixWorld: { elements: m } }, view: 'chase', started: true, input: null, film: false, scenery: { base, sky: 'noon', rain: 0 } };
const heard = [], raw = s._note.bind(s); s._note = (k, n) => { raw(k, n); if (k === 'play') heard.push([n, s.clock]); };
const quick = () => { chip.run = secs => { chip.frame += Math.round(secs * 44100 / 128); }; }, go = async (secs, each) => { for (let i = 0; i < secs * 60; i++) { each?.(i / 60); w.combat.now = s.clock; await step(dt, w); } };
let ship = null; const lit = () => Object.fromEntries([...s.places.voices].sort((x, y) => x[1].L.level - y[1].L.level).map(([q, V]) => [q.name, { on: V.L.level, plays: V.L.name, side: V.L.side?.pan.value ?? 0, cut: V.L.dull?.frequency.value }]));
quick();

// ---- the field
const shed = L.parts.find(p => p.kind === 'hangar'), at = (p, off, up = 2) => ear(p.x + off, p.y - p.h / 2 + up, p.z);
at(shed, 60); await go(3); let l = lit();
check('by the sheds they are heard', l.shedLoop?.on > 0.3 && l.shedLoop.plays === (SFX.shedLoop ? 'shedLoop' : 'hangarLoop'), JSON.stringify(l.shedLoop));
check('...and they play', [...s.places.voices.values()].some(V => V.L.cur));
check('...on their own side', l.shedLoop?.side < -0.4);
check('nothing is asked for that has no recording', [...s.places.voices.values()].every(V => SFX[V.L.name]));
at(shed, 60 - 65536); await go(2); check('the same when the world has gone round', lit().shedLoop?.on > 0.3);
{ heard.length = 0; await go(60); const n = heard.length, same = heard.some((h, i) => i && h[0] === heard[i - 1][0] && !P.FIELD_NOW.some(q => q.or?.[0] === h[0])); check('now and then something happens there', n >= 5 && n <= 26 && !same, `${n} in a minute: ${[...new Set(heard.map(h => h[0]))].join(', ')}`); }
{ let x = 0; const p0 = m[12]; await go(3, () => { x += 260 * dt; m[12] = p0 + 200 - x % 400; }); check('from a jet at 260 m/s the wind has it all', Object.values(lit()).every(q => q.on < 0.02)); at(shed, 60); await go(3); check('...and it is back when the ear stands still', lit().shedLoop?.on > 0.3); }
w.view = 'cockpit'; await go(1); const inside = lit().shedLoop.on; w.view = 'chase'; await go(1); check('under the canopy there is less of it', inside < lit().shedLoop.on * 0.8);
// a source somebody else has set down, that moves
{ const pos = v(m[12] + 40, m[13], m[14]), q = s.places.from('truckLoop', pos, { or: ['rotorLoop', 0.5, 0.8], gone: 300 }); await go(2); const V = s.places.voices.get(q), one = V?.L.level, side = V?.L.side.pan.value; pos.x -= 80; await go(1); check('a truck set down by another part is followed', one > 0.2 && side > 0.5 && V.L.side.pan.value < -0.5); q.off(); await go(2); check('...and stops when it is taken away', V.L.level === 0 && !V.L.cur); }
// ---- the recordings asked for take their own places on the day they come
{ const made = { tannoy: 'gate', tannoyHome: 'gate', crewCheer: 'gulls', generatorLoop: 'rotorLoop', fieldDay: 'hangarLoop', fieldDusk: 'coldWind', shipHorn: 'gate', deckShout: 'gulls', catSteam: 'skim', wireBack: 'skim' };
  for (const k in made) if (SFX[k]) delete made[k]; else SFX[k] = { ...SFX[made[k]] };      // (all recorded since round 14)
  const hut = L.parts.find(p => p.kind === 'hut'); at(hut, 40); await go(3); l = lit(); check('a recorded generator runs by the huts', l.generatorLoop?.on > 0.4, JSON.stringify(l.generatorLoop)); check('...the day has its own air', l.fieldDay?.on > 0.3 && !(l.fieldDusk?.on > 0));
  w.scenery.sky = 'dusk'; await go(3); l = lit(); check('...and the evening', l.fieldDusk?.on > 0.3 && !(l.fieldDay?.on > 0)); w.scenery.sky = 'noon';
  at(L.parts.find(p => p.kind === 'tower'), 60); heard.length = 0; const t0 = s.clock; s.event('landing:touch', { landed: true }); await go(6); const got = heard.filter(h => ['tannoyHome', 'crewCheer'].includes(h[0])); check('home: the loudspeaker says so, then the crew', got.length === 2 && got[0][0] === 'tannoyHome' && got[0][1] - t0 > 2, got.map(h => h[0] + ' ' + (h[1] - t0).toFixed(1)).join(', '));
  // ---- the ship
  const h = 0.6, c = Math.cos(h), n = Math.sin(h); ship = { on: true, pos: v(4000, 0, 9000), heading: h, body: { elements: [c, 0, -n, 0, 0, 1, 0, 0, n, 0, c, 0, 4000, 0, 9000, 1] } }; game.carrier = ship;
  ear(4000, 22, 9000); f.pos.x = 4000; f.pos.z = 9000; await go(4); l = lit(); check('on the ship: wind, the island, the bow wave', l.deckWind?.on > 0.2 && l.islandLoop?.on > 0.3 && l.bowWash?.on > 0.05, Object.keys(l).join(', ')); check('the field is let go: only the ship has nodes now', [...s.places.voices.keys()].every(q => P.SHIP.includes(q)));
  heard.length = 0; game.takeoff = { on: true }; w.film = true; await go(0.2); s.play('deckClunk', { pos: v(4000, 20, 8960), gain: 0.8, ref: 300 }); await go(1.5); s.play('catapult', { pos: v(4000, 20, 8960), ref: 400 }); await go(3); w.film = false; game.takeoff = null; const o = heard.map(x => x[0]); check('the shot: hooked, a shout, away, steam', o.indexOf('deckShout') > o.indexOf('deckClunk') && o.indexOf('catSteam') > o.indexOf('catapult') && o.includes('catSteam'), o.join(', '));
  heard.length = 0; s.play('trap', { pos: v(4000, 20, 9080), ref: 300 }); await go(4); s.event('landing:touch', { landed: true, at: 'carrier' }); await go(6); const b = heard.map(x => x[0]); check('the wire is hauled in, and her horn at the end', b.includes('wireBack') && b.includes('shipHorn'), b.join(', '));
  ear(4000, 3000, 30000); await go(4); check('far off nothing is left: no sounds, no nodes', s.places.voices.size === 0); game.carrier = null; for (const k in made) delete SFX[k]; }

// ---- round 14: the horn before the shot, nobody talks over the radio, what drives is heard where it drives, the sheds throw the burner back, the joints of the runway
{ game.carrier = ship; ear(4000, 22, 9000); f.pos.x = 4000; f.pos.z = 9000; await go(3); s.places.nextAt = 1e9; heard.length = 0; game.takeoff = { on: true }; w.film = true; await go(0.35); const t0 = s.clock; s.play('deckClunk', { pos: v(4000, 20, 8960), gain: 0.8, ref: 300 }); await go(3); w.film = false; game.takeoff = null;
  const h = heard.filter(q => q[0] === 'deckHorn').map(q => q[1] - t0); check('two blasts of the horn before his burner lights', h.length === 2 && h[0] > 0.3 && h[1] < 1.15, h.map(x => x.toFixed(2)).join(', ')); game.carrier = null;
  const T = L.parts.find(p => p.kind === 'tower'); at(T, 60); f.pos.x = T.x; f.pos.z = T.z; await go(3); s.places.nextAt = 1e9; heard.length = 0; s.radio.cur = { gain: null, until: 1e9, test: true }; const ch = s._channel; s._channel = () => {}; s.event('landing:touch', { landed: true }); f.speed = 60; await go(4);
  const quiet = !heard.some(q => q[0] === 'tannoyHome'); s.radio.cur = null; s._channel = ch; await go(1); const said = heard.some(q => q[0] === 'tannoyHome'), early = heard.some(q => q[0] === 'crewCheer'); f.speed = 5; await go(1); check('the loudspeaker waits for the radio, the crew for the jet to slow', quiet && said && !early && heard.some(q => q[0] === 'crewCheer'), heard.map(q => q[0]).join(', ')); f.speed = 0; }
{ let clock = 0; Object.defineProperty(game, 'time', { get: () => clock, configurable: true }); const ride = () => s.places.rides?.find(q => q.name === 'truckLoop'); at(shed, 60); await go(1); const q = ride(); check('the lorry has a place', !!q && Number.isFinite(q.pos.x)); let seen = 0, far = 0;
  for (let i = 0; i < 24; i++) { clock += 6; await go(0.2); const x = q.pos.x, z = q.pos.z; ear(x + 25, 27, z); await go(1); const V = s.places.voices.get(q); if (V && V.L.level > 0.4) seen++; const du = Math.hypot(q.pos.x - x, q.pos.z - z); far = Math.max(far, du); } check('...and is heard wherever it has driven to', seen >= 22 && far < 1, `${seen} of 24`);
  const U = L.parts.find(p => p.kind === 'runway'); check('...on the field, not off it', Math.hypot(q.pos.x - U.x, q.pos.z - U.z) < 420); }
{ const c = L.at(-120, 0), e = L.at(-144, 5), P0 = s.places; f.pos.x = c.x; f.pos.y = 27; f.pos.z = c.z; f.forward = v(L.ax, 0, L.az); ear(e.x, 31, e.z); w.view = 'chase'; f.spool = f.boost = 1; f.speed = 0; await go(2); const X = P0.back; check('the sheds throw the burner back, a second late', X && X.late > 0.9 && X.late < 1.2 && X.out.gain.value > 0.3, X && `${X.late.toFixed(2)} s, ${X.out.gain.value.toFixed(2)}`);
  w.started = false; await go(3.5); check('the flight ends there: the place falls silent and lets go of its nodes', P0.back === null && P0.voices.size === 0); w.started = true; await go(2);
  const d = L.at(-120, -140); ear(d.x, 27, d.z); await go(1); check('...another camera: on from there, no glide', Math.abs(P0.back.late - P0.back.d.delayTime.value) < 0.02); ear(e.x + 9000, 900, e.z); f.pos.x += 9000; f.pos.y = 900; await go(3); check('...and away from there it has no nodes', P0.back === null); f.spool = f.boost = 0; }
{ const c = L.at(-120, 0); f.pos.x = c.x; f.pos.y = 27; f.pos.z = c.z; ear(c.x + 20, 31, c.z); s.rolling = 1; f.wheels = 1; const at0 = []; for (const sp of [75, 30, 0]) { f.speed = sp; await go(1); at0.push([s.eng.chop.frequency.value, s.eng.joint.gain.value, s.loops.roll.out.gain.value]); } check('the wheels beat over the joints, slower as it rolls out', Math.abs(at0[0][0] - 10) < 0.5 && Math.abs(at0[1][0] - 4) < 0.5 && at0[0][1] > 0.02 && at0.every(q => q[1] * 0.99 <= q[2] + 1e-3), at0.map(q => q.map(x => x.toFixed(2)).join('/')).join(' ')); f.wheels = 1; f.speed = 0; }

// ---- the own jet heard by a camera that stands by the runway: it swells, is higher as it comes and lower as it goes, and is far off at the end
{ game.carrier = null; const A = s.afar, c = L.at(0, 26), seen = []; ear(c.x, 27, c.z); f.speed = 90; f.spool = 1; f.boost = 1; f.forward = v(L.ax, 0, L.az); f.wheels = 0; w.film = true; w.view = 'cockpit';
  let u = -360; await go(8, () => { u += 90 * dt; const q = L.at(u, 0); f.pos.x = q.x; f.pos.y = 27; f.pos.z = q.z; seen.push([u, A.loud, A.bend, A.dull, A.front, s.loops.outside.level]); });
  const by = x => seen.reduce((a, b) => (Math.abs(b[0] - x) < Math.abs(a[0] - x) ? b : a)), pitch = (x, y) => (by(x)[2] / by(y)[2]).toFixed(2);
  check('a camera by the runway hears it from outside, whatever his own view', !s.seated && s.loops.outside.level > 0 && s.loops.inside.level === 0); check('...it swells as it comes', by(-300)[1] < 0.35 && by(0)[1] > 0.95 && by(300)[1] < 0.35, [-300, -100, 0, 100, 300].map(x => by(x)[1].toFixed(2)).join(' '));
  check('...higher coming than going', by(-120)[2] > 1.12 && by(120)[2] < 0.9, `${by(-120)[2].toFixed(2)}, ${by(0)[2].toFixed(2)}, ${by(120)[2].toFixed(2)}`); check('...dull from afar, the roar behind it', by(300)[3] < 14000 && by(-200)[4] > 0.8 && by(200)[4] === 0);
  // and the camera that flies along with it: as it always was
  w.film = false; w.view = 'chase'; let worst = 0; await go(6, k => { u += 250 * dt; f.speed = 250; const q = L.at(u, 0), e = L.at(u - 24 - 5 * Math.sin(k * 2), 0); f.pos.x = q.x; f.pos.z = q.z; ear(e.x, 32, e.z); if (k > 1) worst = Math.max(worst, Math.abs(A.bend - 1), 1 - A.loud, A.front); }); check('the chase camera hears nothing of it', worst < 0.005, worst.toFixed(4)); w.view = 'cockpit'; await go(0.5); check('nor does the seat', s.seated && A.loud === 1 && A.bend === 1); w.view = 'chase'; f.boost = f.spool = 0; f.speed = 0; f.wheels = 1; }

// ---- listening: how loud each place is round a jet that has rolled to a stop, with what is recorded today
chip.run = run; await go(3); chip.tap('out', s.out); chip.tap('engine', s.bus.engine); s.rolling = 1;
const last = (x, a, b) => { const n = x.L.length, cut = c => c.subarray(n - Math.round(a * 44100), n - Math.round(b * 44100)); return phone({ L: cut(x.L), R: cut(x.R) }); }, avg = x => { const l = levels(x); return l.reduce((q, y) => q + y, 0) / l.length; };
const places = { field: () => { const c = L.at(-120, -60); f.pos.x = c.x; f.pos.z = c.z; ear(c.x + 12, 27, c.z); }, ship: () => { game.carrier = ship; f.pos.x = 4000; f.pos.z = 9040; ear(4010, 22, 9050); } }, usual = s.places.update.bind(s.places);
for (const n in places) {
  places[n](); chip.take('out'); f.speed = 40; await go(2.5); const rolling = avg(last(chip.take('out'), 1, 0)); f.speed = 0; await go(9); check(`${n}: the music sinks as far as the engine`, s.sunk === 0.5); const dropped = s.clips.dropped; await go(3); const stood = avg(last(chip.take('out'), 3, 0)), lost = s.clips.dropped - dropped, w0 = s.clips.weigh();
  s.places.update = () => {}; for (const V of s.places.voices.values()) s._loop(V.L, 0, 1, s.ctx.currentTime); await go(3); const bare = avg(last(chip.take('out'), 2, 0)); s.places.update = usual;
  console.log(`${n}, through a phone: rolling ${rolling.toFixed(1)} LUFS, stopped ${stood.toFixed(1)}, the same without the place ${bare.toFixed(1)}; clips let go in three seconds: ${lost}, ready ${w0.ready} of ${(s.clips.ceiling / 1e6).toFixed(0)} MB`);
  check(`${n}: stopped, the engine sinks to an idle`, bare < rolling - 5.5); check(`${n}: the place is heard round it, and no louder than it should be`, stood > bare + 1.5 && stood < bare + 8, (stood - bare).toFixed(1) + ' dB'); check(`${n}: the store does not chase its tail`, lost < 6);
}
console.log(fails ? `${fails} checks FAILED` : 'all checks passed'); process.exit(fails ? 1 : 0);
