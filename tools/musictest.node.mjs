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
{ // a calm piece goes on from where he left it (round 21)
  const S = Object.create(Sound.prototype), loaded = [], el = { src: '', currentTime: 0, duration: 120, addEventListener: (k, f) => { loaded.push(f); } }, calm = { el, kind: '', track: '' }; Object.assign(S, { deck: { calm, fight: {}, next: {} }, past: true, _note() {} });
  const to = (scene, at) => { if (at != null) el.currentTime = at; loaded.length = 0; S.scene = scene; calm.kind = ''; S._cue(calm, 'calm'); el.currentTime = 0; for (const f of loaded) f(); return [calm.track, el.currentTime]; };
  const had = [MUSIC.menu, MUSIC.hangar]; MUSIC.menu = [['menu-x', 1]]; MUSIC.hangar = [['hangar-x', 1]];
  const a = to('title'), b = to('hangar', 40), c = to('title', 12), d = to('hangar', 118), e = to('title', 119.5), f = to('hangar', 2); [MUSIC.menu, MUSIC.hangar] = had;
  check('a calm piece left for another goes on where it was left, one nearly over begins anew', a[1] === 0 && b[1] === 0 && c.join() === 'menu-x,39' && d.join() === 'hangar-x,11' && e.join() === 'menu-x,0', [a, b, c, d, e, f].map(x => x.join(' ')).join('; ')); }
for (const k in kept) if (kept[k]) MUSIC[k] = kept[k]; else delete MUSIC[k];
console.log(bad ? `${bad} checks FAILED` : 'all checks passed'); process.exit(bad ? 1 : 0);
