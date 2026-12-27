// The menus, the hall and the briefing table by ear of numbers: the real src/audio.js with the real recordings on the sound chip in plain Node (tools/soundchip.mjs). Loudness as a phone's small
// loudspeaker gives it, at the output.   usage: node tools/menusoundtest.node.mjs
import { fly, DESK, cut } from './mixlab.mjs';
import { levels, phone } from './soundchip.mjs';
import { SFX } from '../src/sounds.js';
if (!SFX.tableHum || !SFX.hallNight) { console.log('PASS (left out: the menus\' and the table\'s recordings are not in this copy yet)'); process.exit(0); }
let fails = 0; const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); }, F = x => x.toFixed(1), max = l => Math.max(...l);
const ground = (scene, place) => (s, w) => { w.started = false; w.place = place; s.setScene(scene); };
const lvl = (r, part, a, b) => max(levels(cut(phone(r.got[part]), a, b))) + (part === 'out' ? 0 : r.k);
const run = async (secs, setup, script = []) => { const r = await fly({ secs, setup, script }); r.got = Object.fromEntries(['out', 'music', 'engine', 'voice'].map(p => [p, r.chip.take(p)])); r.k = DESK(r.s); return r; };
{
  const line = Object.keys((await import('../src/mission-lines.js')).LINES).find(k => /^m1/.test(k)) ?? 'start';
  const r = await run(12, ground('brief', 'table'), [[5, 'Sundial', s => s.say(line, { pri: 6 })]]), hum = lvl(r, 'engine', 3, 5), said = lvl(r, 'voice', 5.5, 8), under = lvl(r, 'engine', 6, 8), music = lvl(r, 'music', 3, 5);
  check('the table hums, well under its music, and is no louder than a room', hum > -46 && hum < music - 9, `hum ${F(hum)}, music ${F(music)}`);
  check('Sundial stands 20 dB and more over it, and it steps back while he speaks', said > under + 20 && under < hum - 3, `voice ${F(said)}, hum ${F(under)}`);
}
{
  const hall = async (scene, place) => { const r = await run(5, ground(scene, place)); return lvl(r, 'engine', 3, 5); }, choose = await hall('hangar', 'choose'), page = await hall('brief', 'page'), hangar = await hall('hangar', ''), title = await hall('title', '');
  check('a quiet hall behind the choosing page, fainter behind the lists, the hangar\'s own noise in the hangar, at the title only the aircraft far off', choose > -46 && choose < -28 && page < choose && page > -52 && hangar > -46 && title < -36, [choose, page, hangar, title].map(F).join(' '));
}
if (SFX.hallRain) {      // (rain on the hall's tin roof: only under a storm, soft, and softer behind the lists)
  const hall = async (scene, place, sky) => { const r = await run(5, (s, w) => { ground(scene, place)(s, w); s.level.music = 0; w.scenery = { ...w.scenery, sky }; }); return lvl(r, 'engine', 3, 5); };
  const dry = await hall('hangar', 'choose', 'dusk'), wet = await hall('hangar', 'choose', 'storm'), page = await hall('brief', 'page', 'storm'), hangar = await hall('hangar', '', 'storm');
  check('rain on the roof under a storm: more than the quiet hall, no louder than a room in the rain, fainter behind the lists', wet > dry + 2 && wet < -22 && page < wet - 1 && hangar > dry && hangar < -20, [dry, wet, page, hangar].map(F).join(' '));
}
{
  const quiet = (s, w) => { ground('off', '')(s, w); s.level.music = 0; }, names = ['ui-move', 'uiStart', 'uiOpen', 'uiNext', 'uiLaunch', 'uiStamp', 'tableWake', 'tableOff', 'tableScan', 'tableHit', 'markFoe', 'markFriend', 'markGoal'], r = await run(names.length * 3 + 5, quiet, [[0.1, '', (s, w) => { w.place = 'table'; }], ...names.map((n, i) => [4 + i * 3, n, s => s.ui(n)])]);
  const L = Object.fromEntries(names.map((n, i) => [n, lvl(r, 'out', 4 + i * 3, 6.9 + i * 3)])); console.log('     ' + names.map(n => `${n} ${F(L[n])}`).join(', '));
  check('every one of them is heard on a phone, none is a bang', names.every(n => L[n] > -31 && L[n] < -9), names.filter(n => !(L[n] > -31 && L[n] < -9)).join(' '));
  check('what stands on the table is softer than the buttons that matter', ['markFoe', 'markFriend', 'markGoal', 'tableHit', 'tableScan'].every(n => L[n] < L.uiLaunch - 2));
  const before = r.s.trace.length; r.s.ui('noSuchSound'); check('a name with no recording is silent', r.s.trace.length === before);
}
console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0);
