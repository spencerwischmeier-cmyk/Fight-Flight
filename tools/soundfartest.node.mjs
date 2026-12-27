// What is far off is heard late, dull and quietly, and what the world does near by has its sound (round 13): the real src/audio.js on the
// sound chip in plain Node, with a stand-in fight.   usage: node tools/soundfartest.node.mjs
import { spawnSync } from 'node:child_process';
import { bench } from './soundchip.mjs';
if (spawnSync('ffmpeg', ['-version']).status !== 0) { console.log('PASS (left out: there is no ffmpeg here to read the recordings with)'); process.exit(0); }
let fails = 0; const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const { behind } = await import('../src/audio.js'), { Front } = await import('../src/sky-front.js');
const { s, chip, step } = await bench({ store: { music: '0' } });
chip.run = secs => { chip.frame += Math.round(secs * 44100 / 128); };      // (only what is asked for, and when: nothing is worked out)
const v = (x, y, z) => ({ x, y, z }), f = { pos: v(0, 1000, 0), forward: v(0, 0, -1), speed: 250, mach: 0.8, boost: 0, g: 1, agl: 900, floor: 0, highG: 0, aoa: 0 };
const m = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1000, 0, 1], cb = { player: { dead: false, pos: f.pos }, enemies: [], friends: [], missiles: [], target: null, now: 0 };
const w = { flight: f, combat: cb, camera: { matrixWorld: { elements: m } }, view: 'chase', started: true, input: null, scenery: {} };
s.level.voices = false; s.trace = []; const dt = 1 / 60;
const heard = [], raw = s._note.bind(s); s._note = (k, n) => { raw(k, n); if (k === 'play') heard.push([n, s.clock]); };
const go = async (secs, each) => { for (let i = 0; i < secs * 60; i++) { each?.(i / 60); cb.now = s.clock; await step(dt, w); } };
await go(0.5);
const after = async (what, wait, act, each) => { heard.length = 0; const t = s.clock; act(); await go(wait, each); const h = heard.find(x => x[0] === what); return h ? h[1] - t : -1; };

// ---- far bangs
console.log('metres → seconds late: ' + [100, 300, 500, 700, 1000, 1500, 2000, 3000, 6000].map(d => `${d} → ${behind(d).toFixed(2)}`).join(', '));
check('inside a dogfight a bang goes with its flash', behind(300) <= 0.2 && behind(700) < 0.6);
check('beyond a mile it is as late as sound is, three seconds at most', Math.abs(behind(2000) - 3) < 0.01 && behind(9000) === 3 && behind(1500) > 2.2);
{ let ok = true; for (let d = 0; d < 9000; d += 20) if (behind(d + 20) < behind(d)) ok = false; check('...and never sooner from farther off', ok); }
for (const d of [150, 700, 1200, 2600]) { const what = d > 1900 ? 'boomFar' : 'boomB', t = await after(what, 4, () => s.event('explode', v(0, 1000, -d), 1)); check(`a blast at ${d} m`, Math.abs(t - (behind(d) > 0.2 ? behind(d) : 0)) < 0.06, t.toFixed(2) + ' s after it'); }
{ const t = await after('boomFar', 4, () => s.event('explode', v(0, 1000, -2600), 1), k => { m[14] = -k * 600; }); m[14] = 0; check('flying at it, it comes sooner', t > 1 && t < 2.8, t.toFixed(2)); }
{ heard.length = 0; for (let i = 0; i < 40; i++) s.event('explode', v(i * 30, 1000, -2600), 1); const kept = s.late.length; await go(4); check('forty at once: sixteen are kept, and none is left over', kept === 16 && s.late.every(q => !q.name), `${heard.length} heard`); }
{ s.event('explode', v(0, 1000, -2600), 1); s.hush(); heard.length = 0; await go(4); check('the sortie is over: nothing comes after it', !heard.length); }
{ const t = await after('hits', 0.2, () => s.event('gunhit', v(0, 1000, -900))); check('rounds seen to strike are heard at once', t >= 0 && t < 0.03); }

// ---- the ends of things
{ const e = { kind: 'fighter', pos: v(0, 5, -500), alive: false }; check('a jet that meets the sea throws it up', await after('splashBig', 4, () => s.event('breakup', e, true)) > 0); }
{ const e = { kind: 'fighter', pos: v(0, 205, -500), alive: false }; check('...one that meets a hill does not', await after('splashBig', 4, () => s.event('breakup', e, true)) < 0); }
{ const e = { kind: 'heli', pos: v(0, 205, -500), alive: false }; check('a helicopter has its own end', await after('heliCrash', 4, () => s.event('breakup', e, true)) > 0); }
{ const t = await after('wells', 8, () => s.event('sub:up', { pos: v(0, 0, -2500), alive: true })); check('the submarine is up and its wells open', t > 4 && t < 7, t.toFixed(1)); }

// ---- the world
{ const F = new Front(); F.begin(0, 0, 0, 1, 40); w.scenery = { front: F }; heard.length = 0; await go(40, t => F.at(t / 40)); const l = heard.filter(x => x[0] === 'gustFront'); w.scenery = {}; await go(0.2); check('a front goes over: one gust', l.length === 1, `${l.length}`); }
{ const N = { x: 60000, z: 9000, glacier: [{ x: 62000, z: 8000 }] }; w.scenery = { north: N }; f.pos.x = -4000; f.pos.z = 8600; m[12] = f.pos.x; m[14] = f.pos.z; f.agl = 200; f.pos.y = m[13] = 200; heard.length = 0; await go(120);      // (round the edge of the world: 61536)
  const l = heard.filter(x => x[0] === 'iceFall'); check('by the glacier ice falls now and then', l.length >= 2 && l.length <= 7, `${l.length} in two minutes`); check('...and the cold wind blows', s.loops.cold.level > 0.6 && !!s.loops.cold.cur, s.loops.cold.level.toFixed(2));
  f.pos.x = m[12] = 0; f.pos.z = m[14] = 0; f.pos.y = m[13] = 1000; f.agl = 900; await go(2); check('...and nowhere else', s.loops.cold.level === 0 && !s.loops.cold.cur); w.scenery = {}; }
{ const e = { kind: 'heli', alive: true, pos: v(200, 1000, 0), fwd: v(1, 0, 0), speed: 60 }; cb.enemies = [e]; await go(2); const L = s.loops.rotor; check('a helicopter near by is heard, on its own side', L.level > 0.5 && !!L.cur && L.side.pan.value > 0.4, `${L.level.toFixed(2)} pan ${L.side.pan.value.toFixed(2)}`); e.pos.x = -1200; await go(1); check('...far off, less, on the other', L.level < 0.15 && L.side.pan.value < -0.4); cb.enemies = []; await go(2); check('...gone, silent', L.level === 0 && !L.cur); }
{ const e = { kind: 'ace', alive: true, pos: v(-1400, 1000, -260), fwd: v(1, 0, 0), speed: 420 }; cb.enemies = [e]; heard.length = 0; const t0 = s.clock; let nearAt = 0; await go(6, () => { e.pos.x += 420 * dt; if (!nearAt && e.pos.x >= 0) nearAt = s.clock; });
  const b = heard.find(x => x[0] === 'sonicBoom'); check('a jet going by faster than sound: its crack comes after it', !!b && b[1] > nearAt + 0.1 && b[1] < nearAt + 0.9, b ? (b[1] - nearAt).toFixed(2) + ' s after' : 'none');
  s.cool = {}; Object.assign(e, { speed: 300, heardAt: 0 }); e.pos.x = -1200; heard.length = 0; await go(6, () => { e.pos.x += 300 * dt; }); check('...a slower one has none', !heard.some(x => x[0] === 'sonicBoom') && heard.some(x => x[0] === 'flyby')); cb.enemies = []; }

// ---- into a cloud: said by src/hurt-show.js with the bump in the hands (arsenal.js plays it); until round 22 it was played from here as well, twice at once
{ let thick = 0; cb.world = { cloudAt: () => thick }; cb.enemies = []; f.speed = 320; await go(2.5); heard.length = 0; thick = 0.6; await go(3); check('into a cloud: the rush of air is not played a second time', !heard.some(x => x[0] === 'cloudIn')); thick = 0; f.speed = 250; await go(1); }
// ---- behind a missile, and a skimmer
{ w.ride = 1; await go(1.5); const L = s.loops.ride; check('riding behind a missile: its motor is heard', L.level > 0.9 && !!L.cur, L.level.toFixed(2)); const r = L.cur.rate; w.ride = 0.35; await go(0.5); check('...lower as time slows', L.cur.rate < r - 0.05); w.ride = 0; await go(1.6); check('...and gone with it', L.level === 0 && !L.cur); }
{ const e = { kind: 'skimmer', alive: true, pos: v(60, 940, -1200), fwd: v(0, 0, -1), speed: 60 }; cb.enemies = [e]; heard.length = 0; await go(7, () => { e.pos.z += 220 * dt; }); check('low over a skimmer: its own four engines and the torn water', heard.some(x => x[0] === 'skimmerBy') && !heard.some(x => x[0] === 'flybyHeavy'), heard.map(x => x[0]).join()); cb.enemies = []; }

// ---- the names other parts ask for
for (const n of ['catapult', 'trap', 'deckClunk', 'tankDrop', 'tyres', 'gearDown']) { heard.length = 0; const r = s.play(n, { gain: 1 }); await go(0.1); check(`play('${n}')`, !!r && heard.length === 1, heard.map(x => x[0]).join()); }
console.log(fails ? `${fails} checks FAILED` : 'all checks passed'); process.exit(fails ? 1 : 0);
