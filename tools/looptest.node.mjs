// The recorded engine loops (src/audio.js), in plain Node on a stand-in sound chip that writes down every source
// started: each loop is two sources cross-fading over 0.3 s (never `loop = true`), booked ahead on the chip's own
// clock; the inside loops are heard from the seat, the outside one in the chase views, the burner with the engine's
// spool, the wind with speed; all silent behind the title and with the effects off; pitch moved only a little.
// usage: node tools/looptest.node.mjs
// (each loop starts at a random place in its recording; the same places on every run, or a check that counts sources fails now and then)
Math.random = () => 0.25;
globalThis.document = { addEventListener() {} };
const { Sound, insideLoopFor, outsideLoopFor } = await import('../src/audio.js');
const { AIRFRAMES } = await import('../src/airframes.js');
const { SFX } = await import('../src/sounds.js');

let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };

let now = 0;
const started = [];
let nonFinite = 0;                          // numbers given to the sound chip that were not numbers (it throws on those)
const param = v => ({ value: v, log: [], setTargetAtTime(x, t) { if (!Number.isFinite(x) || !Number.isFinite(t)) nonFinite++; this.value = x; this.log.push(['to', x, t]); }, setValueCurveAtTime(c, t, d) { this.log.push([c[0] < c[c.length - 1] ? 'in' : 'out', t, d]); }, setValueAtTime(x) { this.value = x; }, cancelScheduledValues() {} });
const node = more => ({ connect() {}, disconnect() {}, gain: param(1), frequency: param(1), Q: param(1), ...more });
const ctx = {
  get currentTime() { return now; },
  createGain: () => node(), createBiquadFilter: () => node(),
  createBufferSource: () => { const s = node({ playbackRate: param(1), loop: false, buffer: null, start(t, from) { s.startAt = t; s.from = from; started.push(s); }, stop(t) { s.stopAt = t; } }); return s; },
};
const D = 8;
const make = () => {
  const s = new Sound({ store: { get: (k, d) => d, set() {} } });
  s.ctx = ctx; s.bus = { engine: node(), seat: node() }; s.cabin = node(); s.eng = new Proxy({}, { get: () => node() });
  s._loops();
  for (const k of ['engineLoop', 'burnerLoop', 'engineSmallLoop', 'engineOldLoop', 'engineOutLoop', 'engineSmallOutLoop', 'engineOldOutLoop', 'windLoop']) s.buffers.set(SFX[k].files[0], { duration: D });
  return s;
};
const flight = (more = {}) => ({ boost: 0, speed: 260, spool: 0, brake: 0, stalled: false, highG: 0, ...more });
const fly = (s, seconds, state, step = 0.05) => { for (let t = 0; t < seconds; t += step) { now += step; s._engineUpdate({ flight: state.flight, started: state.started ?? true, view: state.view, input: {}, dead: state.dead ?? false }); } };
const of = name => started.filter(x => x.buffer && x.name === name);
// (name each source by the loop it was started for)
const tag = s => { const real = s._loop.bind(s); s._loop = (L, level, rate, t) => { const n = started.length; real(L, level, rate, t); for (let i = n; i < started.length; i++) started[i].name = L.name; }; };

check('all six loops are in the list of sounds, each marked as a loop', ['engineLoop', 'burnerLoop', 'engineSmallLoop', 'engineOldLoop', 'engineOutLoop', 'windLoop'].every(k => SFX[k]?.loop === true && SFX[k].files.length === 1));

// ---- behind the title: nothing
let s = make(); tag(s);
fly(s, 3, { flight: flight(), view: 'chase', started: false });
check('silent in the menus: no loop is started behind the title', started.length === 0 && Object.values(s.loopState()).every(l => l.level === 0 && !l.playing));

// ---- from the seat, thirty seconds at cruise
fly(s, 30, { flight: flight(), view: 'cockpit' });
let st = s.loopState();
check('from the seat: the inside engine and the wind, not the outside engine, no burner at cruise', st.inside.playing && st.inside.level > 0.4 && st.wind.playing && st.wind.level > 0.1 && st.outside.level === 0 && !st.outside.playing && st.burner.level === 0 && !st.burner.playing, JSON.stringify(st));
const ins = of('engineLoop'), rate = ins[0].playbackRate.value;
check('never played with loop = true', started.every(x => x.loop === false));
check('pitch is within a few per cent of the recording', started.every(x => x.playbackRate.value > 0.92 && x.playbackRate.value < 1.08), `the engine at ${rate.toFixed(3)}`);
{
  let ok = ins.length >= 4, worst = 0;
  for (let i = 1; i < ins.length; i++) {
    const a = ins[i - 1], b = ins[i], ends = a.startAt + (D - a.from) / rate, over = ends - b.startAt;
    worst = Math.max(worst, Math.abs(over - 0.3));
    const fadeIn = b.connected ?? true;
    if (Math.abs(over - 0.3) > 0.02 || b.from !== 0 || !(a.stopAt >= b.startAt + 0.3)) ok = false;
  }
  check('each next source comes in 0.3 s before the last one ends, and the last is let run that long', ok, `${ins.length} sources in 30 s, worst ${(worst * 1000).toFixed(0)} ms off`);
}

// ---- a slow machine: two and a half looks a second
started.length = 0; s = make(); tag(s);
fly(s, 30, { flight: flight(), view: 'chase' }, 0.4);
{
  const out = of('engineOutLoop'), r = out[0]?.playbackRate.value ?? 1;
  let gap = 0;
  for (let i = 1; i < out.length; i++) gap = Math.max(gap, out[i].startAt - (out[i - 1].startAt + (D - out[i - 1].from) / r - 0.3));
  st = s.loopState();
  check('in the chase view: the outside engine, not the inside one', st.outside.playing && st.outside.level > 0.3 && st.inside.level === 0 && !st.inside.playing && out.length >= 4);
  check('at 2.5 frames a second the cross-fade is still on time (booked ahead on the chip\'s clock)', out.length >= 4 && gap < 0.02, `latest ${(gap * 1000).toFixed(0)} ms`);
}

// ---- the burner follows the engine's spool, the wind follows speed
fly(s, 1, { flight: flight({ spool: 0.5, boost: 1 }), view: 'chase' });
const half = s.loopState().burner.level;
fly(s, 1, { flight: flight({ spool: 1, boost: 1 }), view: 'chase' });
const full = s.loopState().burner.level;
check('the burner loop comes up with the engine\'s spool', half > 0.1 && full > half * 3 && s.loopState().burner.playing, `${half} at half, ${full} at full`);
fly(s, 0.5, { flight: flight({ speed: 120 }), view: 'cockpit' }); const slow = s.loopState().wind.level;
fly(s, 0.5, { flight: flight({ speed: 480 }), view: 'cockpit' }); const fast = s.loopState().wind.level;
check('the wind over the canopy rises with speed', fast > slow * 5, `${slow} at 120 m/s, ${fast} at 480`);
fly(s, 2, { flight: flight(), view: 'cockpit' });
check('a loop not heard for a second is let go', !s.loopState().outside.playing && s.loopState().inside.playing);

// ---- effects off, and the pilot gone
s.level.effects = false; fly(s, 0.2, { flight: flight({ spool: 1, boost: 1 }), view: 'cockpit' });
check('under the Sound setting: effects off, every loop at nothing', Object.values(s.loopState()).every(l => l.level === 0));
s.level.effects = true; fly(s, 0.2, { flight: flight(), view: 'chase', dead: true });
check('...and with the jet shot down', Object.values(s.loopState()).every(l => l.level === 0));

// ---- the weather and the fortress (round 10): by the scenery's rain and gusts, and by how far the fortress is
{
  const w = make(); tag(w); for (const k of ['rainLoop', 'stormLoop', 'fortressLoop']) w.buffers.set(SFX[k].files[0], { duration: D });
  const run = o => { for (let t = 0; t < 1.5; t += 0.05) { now += 0.05; w._engineUpdate({ flight: flight(), started: o.started ?? true, view: 'chase', dead: false, scenery: o.sky, combat: { fortress: { dist: o.far ?? Infinity } } }); } const l = w.loopState(); return [l.rain, l.storm, l.fortress].map(x => x.level); };
  const dry = run({ sky: { rain: 0, gust: { k: 0 } } }), wet = run({ sky: { rain: 1, gust: { k: 0.2 } } }), gusty = run({ sky: { rain: 1, gust: { k: 1 } } }), near = run({ far: 800 }), off = run({ far: 20000 }), title = run({ started: false, sky: { rain: 1, gust: { k: 1 } }, far: 500 });
  check('dry and alone: no rain, no storm, no fortress', dry.every(x => x === 0));
  check('rain and the storm come up with the weather, the storm with its gusts', wet[0] > 0.4 && wet[1] > 0.05 && gusty[1] > wet[1] * 2 && wet[2] === 0, `${wet} then ${gusty}`);
  check('the fortress is loud close to and silent far off', near[2] > 0.6 && off[2] === 0);
  check('none of them behind the title', title.every(x => x === 0));
}

// ---- the Thousand Mouths (round 35): five loops by the numbers of src/areas/delta-life.js (HEARD), and the rain on leaves in place of the plain rain; before they are in the list they are silent and nothing falls over
{
  const five = { jungle: 'jungleLoop', jungleNight: 'jungleNightLoop', greatFall: 'greatFallLoop', market: 'marketLoop' }, had = { ...SFX }, HEARD = (o = {}) => ({ jungle: 0, jungleNight: 0, frogs: 0, greatFall: 0, market: 0, leaf: 1, ...o });
  const run = (w, heard, s = 1.5) => { for (let t = 0; t < s; t += 0.05) { now += 0.05; w._engineUpdate({ flight: flight(), started: true, view: 'chase', dead: false, scenery: { rain: 1, heard }, combat: {} }); } return w.loopState(); };
  const names = [...Object.values(five), 'leafRainLoop'], kept = Object.fromEntries(names.map(n => [n, SFX[n]])); for (const n of names) delete SFX[n];
  { const w = make(); tag(w); w.buffers.set(SFX.rainLoop.files[0], { duration: D }); const L = run(w, HEARD({ jungle: 1, greatFall: 1 })); check('the delta before its sounds are in the list: silent, and the plain rain falls', L.rain.level > 0.4 && L.rain.playing && !L.jungle && w.loops.rain.name === 'rainLoop'); }
  for (const n of names) SFX[n] = kept[n] ?? { gain: 0.5, files: [`${n.toLowerCase()}-1`], loop: true };
  const w = make(); tag(w); for (const n of [...names, 'rainLoop']) w.buffers.set(SFX[n].files[0], { duration: D });
  const day = run(w, HEARD({ jungle: 0.8, market: 0.5 })), leaf = w.loops.rain.name, a = [day.jungle.level, day.market.level, day.jungleNight.level], night = run(w, HEARD({ jungleNight: 1 })), b = night.jungleNight.level, still = run(w, HEARD(), 0.1).jungleNight.level, fall = run(w, HEARD({ greatFall: 1 })).greatFall.level, home = run(w, HEARD({ leaf: 0 })).rain.level;
  check('its loops go by its numbers; the frogs are gone within a tenth of a second', a[0] > 0.5 && a[1] > 0.2 && a[2] === 0 && b > 0.6 && still === 0 && fall > 0.6, `${a} ${b} ${still} ${fall}`);
  check('its rain falls on leaves, and at home it is the plain rain again', leaf === 'leafRainLoop' && w.loops.rain.name === 'rainLoop' && home > 0.4, leaf);
  for (const n of names) if (had[n]) SFX[n] = had[n]; else delete SFX[n];
}

// ---- falling water (round 11): by the scenery's word for how near; and the loops still to be recorded join by themselves
{
  const had = { ...SFX }; for (const [k, f] of [['waterfall', 'waterfall-1'], ['buffetLoop', 'buffetloop-1'], ['cabinLoop', 'cabinloop-1']]) SFX[k] ??= { gain: 0.5, files: [f], loop: true };
  const w = make(); tag(w); for (const k of ['waterfall', 'buffetLoop', 'cabinLoop']) w.buffers.set(SFX[k].files[0], { duration: D });
  const run = (falls, view = 'chase', buffet = 0) => { for (let t = 0; t < 1.5; t += 0.05) { now += 0.05; w._engineUpdate({ flight: flight({ buffet }), started: true, view, dead: false, scenery: { falls }, combat: {} }); } const L = w.loopState(); return [L.falls.level, L.shudder.level, L.cabinAir.level]; };
  const none = run(undefined), list = run([1, 2]), near = run(1), half = run(0.5), seat = run(0, 'cockpit', 0.7);
  check('falling water: silent with no word from the scenery, louder the nearer', none[0] === 0 && list[0] === 0 && near[0] > 0.8 && half[0] > 0 && half[0] < near[0] / 2, `${none[0]} ${half[0]} ${near[0]}`);
  check('a loop asked for joins the desk once it is in the list: the shudder with the buffet, the cabin\'s air from the seat only', seat[1] > 0.5 && seat[2] === 1 && near[1] === 0 && near[2] === 0, seat.join(' '));
  for (const k of ['waterfall', 'buffetLoop', 'cabinLoop']) if (!had[k]) delete SFX[k];
}

// ---- each aircraft its own loop from the seat
check('a twin gets the twin, a single the small single, an early jet the early turbojet', insideLoopFor({ engines: 2 }) === 'engineLoop' && insideLoopFor({ engines: 1 }) === 'engineSmallLoop' && insideLoopFor({ engines: 1 }, { old: true }) === 'engineOldLoop' && insideLoopFor({ engines: 2, kind: 'Early jet' }) === 'engineOldLoop' && insideLoopFor({ engines: 1, age: 1954 }) === 'engineOldLoop' && insideLoopFor(null) === 'engineLoop');
// ---- and from outside (round 7): the same three kinds, recorded from behind; the hangar's `era` decides when it is there
check('from outside: the twin, the small single, the early jet', outsideLoopFor({ engines: 2 }) === 'engineOutLoop' && outsideLoopFor({ engines: 1 }) === 'engineSmallOutLoop' && outsideLoopFor({ engines: 1 }, { old: true }) === 'engineOldOutLoop' && outsideLoopFor({ engines: 1, kind: 'Early swept-wing jet' }) === 'engineOldOutLoop' && outsideLoopFor(null) === 'engineOutLoop');
check('the era, when the hangar gives one, decides: early is the early jet, classic and modern are not, whatever else is said', outsideLoopFor({ engines: 1, era: 'early' }) === 'engineOldOutLoop' && insideLoopFor({ engines: 2, era: 'early' }) === 'engineOldLoop' && outsideLoopFor({ engines: 2, era: 'classic', kind: 'Early jet' }, { old: true }) === 'engineOutLoop' && insideLoopFor({ engines: 2, era: 'classic' }) === 'engineLoop' && outsideLoopFor({ engines: 1, era: 'modern' }, { old: true }) === 'engineSmallOutLoop');
{
  const got = Object.fromEntries(AIRFRAMES.map(a => [a.id, outsideLoopFor(a)]));
  check('the nine: the Pennant the early jet, the three small singles theirs, the twins the twin', got.cj3 === 'engineOldOutLoop' && got.dl9 === 'engineSmallOutLoop' && got.tb12 === 'engineSmallOutLoop' && ['sf26', 'st44', 'aj8', 'vg31', 'fs17', 'bw52'].every(id => got[id] === 'engineOutLoop') && AIRFRAMES.every(a => SFX[got[a.id]]?.loop === true), JSON.stringify(got));
}
started.length = 0; s = make(); tag(s);
fly(s, 1, { flight: flight(), view: 'chase' });
s.setEngine({ engines: 1, fly: { mass: 0.8 } });
fly(s, 1, { flight: flight(), view: 'chase' });
check('changing aircraft changes the outside loop too, cross-faded', of('engineOutLoop').length === 1 && of('engineSmallOutLoop').length === 1 && of('engineOutLoop')[0].stopAt > 0 && s.loopState().outside.name === 'engineSmallOutLoop' && of('engineSmallLoop').length === 0);
started.length = 0; s = make(); tag(s);
fly(s, 1, { flight: flight(), view: 'cockpit' });
s.setEngine({ engines: 1, fly: { mass: 0.8 } });
fly(s, 1, { flight: flight(), view: 'cockpit' });
check('changing aircraft changes the loop, cross-faded', of('engineLoop').length === 1 && of('engineSmallLoop').length === 1 && of('engineLoop')[0].stopAt > 0 && s.loopState().inside.name === 'engineSmallLoop');
// ---- standing on the runway in the take-off film (round 7): no speed at all, the engine winding up
nonFinite = 0; started.length = 0; s = make(); tag(s);
for (const sp of [0, 0.2, 0.5, 1]) fly(s, 0.5, { flight: flight({ speed: 0, spool: sp, boost: sp > 0.5 ? 1 : 0, mach: 0, accel: 0, g: 1 }), view: 'chase' });
check('standing still on the runway with the engine winding up: every number given to the sound chip is a number, and the outside loop is heard', nonFinite === 0 && s.loopState().outside.level > 0, `${nonFinite} bad, level ${s.loopState().outside.level.toFixed(2)}`);
// ---- no recordings (not loaded yet, or the file missing): the made voice carries on alone
started.length = 0; s = make(); tag(s); s.buffers.clear();
fly(s, 2, { flight: flight(), view: 'cockpit' });
check('with no recording loaded nothing is started and nothing breaks', started.length === 0);

console.log(fails ? `${fails} checks FAILED` : 'loops: all checks passed');
process.exit(fails ? 1 : 0);
