// Ten engines, not one, and the sounds wired in round 12: each aircraft has a sort of engine (src/audio.js ENGINES), and through a
// phone's loudspeaker the heavy one lies low and flutters, the light one high, the prototype highest, all about as loud as each
// other; the bay's doors, the seat leaving, a missile on stone, the hideout's gates, the inside of a cloud, the wheels; and the
// rivals' radios. On tools/soundchip.mjs, no browser.   usage: node tools/enginetest.node.mjs
import { spawnSync } from 'node:child_process';
if (spawnSync('ffmpeg', ['-version']).status !== 0) { console.log('PASS (left out: there is no ffmpeg here to read the recordings with)'); process.exit(0); }
const { fly, cut, v3, DESK } = await import('./mixlab.mjs');
const { levels, phone } = await import('./soundchip.mjs');
const { shape } = await import('./enginelab.mjs');
const { ENGINES, characterOf } = await import('../src/audio.js');
const { AIRFRAMES } = await import('../src/airframes.js');
let fails = 0; const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const F = x => x.toFixed(1);

const sorts = Object.fromEntries(AIRFRAMES.map(a => [a.short, characterOf(a)]));
check('every aircraft has a sort of engine, five sorts or more between the ten', Object.values(sorts).every(k => ENGINES[k]) && new Set(Object.values(sorts)).size >= 5, JSON.stringify(sorts));
check('the Bulwark growls, the Wolfsbane whistles', sorts.Bulwark === 'growl' && sorts.Wolfsbane === 'whistle');
const got = {};
for (const name of ['Ashwing', 'Bulwark', 'Quickthorn', 'Wolfsbane']) {
  const { s, chip } = await fly({ secs: 4, script: [], setup: s => s.setEngine(AIRFRAMES.find(a => a.short === name)) }), k = DESK(s);
  const part = cut(phone(chip.take('engine')), 1.5, 4); got[name] = { loud: Math.max(...levels(part)) + k, ...shape(part) };
}
const show = Object.entries(got).map(([n, g]) => `${n} ${F(g.loud)} LUFS, middle ${g.hz.toFixed(0)} Hz, flutter ${g.flutter.toFixed(2)}`).join('; ');
check('heard apart: low, middle, high, highest', got.Bulwark.hz < got.Ashwing.hz * 0.75 && got.Ashwing.hz < got.Quickthorn.hz * 0.8 && got.Quickthorn.hz < got.Wolfsbane.hz * 1.05, show);
check('...the heavy one flutters, the first jet does not', got.Bulwark.flutter > 0.13 && got.Ashwing.flutter < 0.08);
check('...and all about as loud', Object.values(got).every(g => Math.abs(g.loud - got.Ashwing.loud) < 2.5));

const heard = async (secs, script, setup) => { const at = []; const B = await fly({ secs, script, setup: (s, w) => { const note = s._note.bind(s); s._note = (k, n) => { at.push([+s.clock.toFixed(2), n]); note(k, n); }; setup?.(s, w); } }); return { ...B, at, n: k => at.filter(x => x[1] === k).length }; };
{
  const ship = { pos: v3(0, 1900, -4000), alive: false };
  const E = await heard(9, [[0.5, '', (s, w) => { w.bay = 1; }], [2, '', (s, w) => { w.bay = 0; }], [3, '', (s, w) => s.event('eject', null, v3(200, 2000, w.flight.pos.z - 400))], [4, '', (s, w) => s.event('rock', v3(-150, 1900, w.flight.pos.z - 500))],
    [5, '', (s, w) => { ship.pos.z = w.flight.pos.z - 500; s.event('hideout:gates', true); }], [6, '', (s, w) => { w.scenery = { wet: 0.9, rain: 0 }; }], [7.5, '', (s, w) => { w.scenery = { wet: 0.8, rain: 0.8 }; }]],
    (s, w) => { w.combat.hideout = { ship }; w.each = (_, __, t) => { if (t > 7 && t < 7.05) w.murk = s.loopState().cloud.level; if (t > 8.5 && t < 8.55) w.inRain = s.loopState().cloud.level; }; });
  check('the bay doors: once as they open, once as they shut', E.n('bayDoor') === 2, JSON.stringify(E.at.filter(x => x[1] === 'bayDoor')));
  check('a seat leaving, a missile on stone, the steel gates', E.n('eject') === 1 && E.n('rockHit') === 1 && E.n('gates') === 1);
  check('inside a cloud it hisses; rain alone is not a cloud', E.w.murk > 0.4 && E.w.inRain === 0, `${E.w.murk} and ${E.w.inRain}`);
  const k = DESK(E.s), fx = phone(E.chip.take('fx')), seat = phone(E.chip.take('seat')), en = phone(E.chip.take('engine')), over = (a, b) => Math.max(...levels(cut(fx, a, b))) + k, under = Math.max(...levels(cut(en, 1, 6))) + k;
  const l = [Math.max(...levels(cut(seat, 0.5, 1.6))) + k, over(3, 4), over(4, 5), over(5, 6)]; check('...each heard over the engine or beside it', l.every((x, i) => x > under - (i ? 1 : 4)), `door ${F(l[0])}, seat ${F(l[1])}, stone ${F(l[2])}, gates ${F(l[3])}; engine ${F(under)}`);
}
{
  const E = await heard(7, [[0.2, '', (s, w) => { w.flight.gear = 1; }], [3.5, '', s => { s.play('tyres', { gain: 0.8 }); s.event('landing:wheels', 0.8, false); }], [3.9, '', s => s.event('landing:wheels', 0.5, true)]], (s, w) => { w.flight.speed = 70; w.flight.agl = 3; });
  const fx = phone(E.chip.take('fx')), en = phone(E.chip.take('engine')), k = DESK(E.s), at = (x, a, b) => Math.max(...levels(cut(x, a, b))) + k;
  check('the wheels come down once', E.n('gearUp') + E.n('gearDown') === 1 && E.s.rolling === 1);
  check('the landing: legs down, wheels on, and rolling', at(fx, 0.2, 3.4) > -27 && at(fx, 3.5, 4.1) > -18 && at(en, 5, 6.5) > at(en, 1.5, 2.8) + 1.5, `legs ${F(at(fx, 0.2, 3.4))}, wheels ${F(at(fx, 3.5, 4.1))}, rolling ${F(at(en, 5, 6.5))} over ${F(at(en, 1.5, 2.8))}`);
}
{
  const who = ['Magpie', 'Tollgate', 'Wren', 'Lamplighter', 'Daybreak', 'Oldseven'], lv = {}, ref = await heard(5, [[0.2, '', s => s.say('start', { pri: 6 })]]);
  const loud = E => { const v = phone(E.chip.take('voice')); return Math.max(...levels(cut(v, 0.3, 4.8))) + DESK(E.s); }, sundial = loud(ref);
  let sets = 0; for (const n of who) { const E = await heard(5, [[0.2, '', s => s.say(`rv${n}Half`, { pri: 6 })]]); lv[n] = loud(E); sets = Math.max(sets, Object.keys(E.s.set).length); }
  check("each rival's radio is a set of its own, about as loud as Sundial's", sets === 6 && Object.values(lv).every(x => x < sundial + 1 && x > sundial - 4), `Sundial ${F(sundial)}; ${Object.entries(lv).map(([n, x]) => `${n} ${F(x)}`).join(', ')}`);
}
console.log(fails ? `${fails} FAILED` : 'all checks passed'); process.exit(fails ? 1 : 0);
