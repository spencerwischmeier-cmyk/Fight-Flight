// Which music plays when (src/audio.js): the kinds that may or may not have been made yet, and what each falls back to.
import { Sound } from '../src/audio.js';
import { MUSIC } from '../src/sounds.js';
let bad = 0;
const check = (what, ok, more = '') => { if (!ok) bad++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${what}${more ? '  (' + more + ')' : ''}`); };
globalThis.document ??= { hidden: false };
const kept = {}; for (const k of ['boss', 'storm', 'low', 'brief']) { kept[k] = MUSIC[k]; delete MUSIC[k]; }
const make = () => { const s = Object.create(Sound.prototype); Object.assign(s, { level: { music: 2, effects: true, voices: true }, order: [], ctx: null, scene: 'off', _note() {} }); return s; };
const deck = () => ({ el: { src: '' }, level: 1, kind: null });
let s = make();
s.setScene('boss'); check('a boss with no music of its own gets the fight\'s', s._loud() === 'fight' && s._wants('fight') && !s._wants('calm'));
s.setScene('brief'); check('a briefing with none gets the hangar\'s', s._calm() === 'hangar' && s._wants('calm') && !s._wants('fight'));
for (const k of ['boss', 'storm', 'low', 'brief']) MUSIC[k] = [[k + '-a', 0.6], [k + '-b', 0.6]];
s = make();
for (const k of ['boss', 'storm', 'low']) { s.setScene(k); const d = deck(); s._cue(d, 'fight'); check(`${k}: its own music, on the flying's deck`, d.kind === k && d.el.src.includes(k + '-') && s._wants('fight') && !s._wants('calm'), d.el.src); }
{ const d = deck(); s.setScene('fight'); s._cue(d, 'fight'); const a = d.el.src; s._cue(d, 'fight'); check('the same scene does not change the track', d.el.src === a); s._cue(d, 'fight', true); check('...a track that ends does, and to another of its kind', d.el.src !== a && MUSIC.fight.some(t => d.el.src.includes(t[0]))); }
s.setScene('brief'); check('a briefing: its own', s._calm() === 'brief');
s.setScene('storm'); s.setScene('pause'); check('paused: the calm music', s._wants('calm') && !s._wants('fight')); s.ctx = null;
check('...and the storm\'s again after it', s.flown === 'storm' && s._loud() === 'storm');
s.setScene('title'); check('the title: nothing of the last flight is kept', s.flown === null && s._loud() === 'fight' && s._calm() === 'title');
s.setScene('off'); check('off is off', !s._wants('calm') && !s._wants('fight'));
let threw = false; try { s.endSting(); await s.sting('takeoff'); } catch (e) { threw = true; } check('a sting that does not exist, or a stop with none playing, does nothing', !threw);
for (const k in kept) if (kept[k]) MUSIC[k] = kept[k]; else delete MUSIC[k];
console.log(bad ? `${bad} checks FAILED` : 'all checks passed'); process.exit(bad ? 1 : 0);
