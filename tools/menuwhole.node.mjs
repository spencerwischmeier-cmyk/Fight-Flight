// The menus on the real page in plain Node (tools/wholepage.mjs): the way from the title to a mission and back with the music each page should have, the end of a free flight on its own page (again, back,
// to the hangar), and a mission's debrief. No browser, no queue: half a minute by itself.
// usage: node tools/menuwhole.node.mjs
import { openPage, frame, root } from './wholepage.mjs';
const { doc } = openPage('http://localhost/index.html?nosw=1&menus=1', { 'sft-flown': '1', 'sft-school': 'done', 'sft-missions': JSON.stringify({ 'last-light': { cleared: true, rank: 'S', score: 5000, time: 130 } }) });
// (the stand-in page has no eyes for what changes: here it is told once a frame of what is shown and what is put away, which is most of what the menus go by)
const eyes = []; globalThis.MutationObserver = globalThis.window.MutationObserver = class { constructor(f) { this.f = f; } observe(e, o = {}) { if (o.attributes) eyes.push({ f: this.f, e, was: e.hidden }); } disconnect() {} };
const look = () => { for (let k = 0; k < 4; k++) { const told = new Map(); for (const x of eyes) if (x.e.hidden !== x.was) { x.was = x.e.hidden; told.has(x.f) ? told.get(x.f).push({ target: x.e }) : told.set(x.f, [{ target: x.e }]); } if (!told.size) return; for (const [f, l] of told) f(l); } };
const errors = []; console.error = (...a) => errors.push(a.map(x => x?.stack ?? String(x)).join(' ').slice(0, 400)); console.warn = (...a) => errors.push('(warning) ' + a.map(x => x?.message ?? String(x)).join(' ').slice(0, 200)); process.on('unhandledRejection', e => errors.push(String(e?.stack ?? e).slice(0, 400)));
let bad = 0; const check = (t, ok, more = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', t, ok ? '' : more); };
const run = async (n, done) => { for (let i = 0; i < n; i++) { look(); await frame(); if (done?.()) return true; } return false; }, g = () => globalThis.__game, $ = id => doc.getElementById(id), text = id => $(id).textContent.trim(), figs = () => [...$('af-figs').children].map(d => [...d.children].map(x => x.textContent));
await import(root + '/src/main.js'); const { emit } = await import(root + '/src/game.js');
await run(3000, () => doc.body.classList.contains('ready')); await run(900, () => g().menus?.after && g().menus?.pages.path); check('the page has come behind the title', !!g().menus.after);
await run(900, () => g().table);
// ---- the music of each page
const S = () => g().sound, piece = (what, want) => check(`${what}: ${want}`, S()._calm() === want, `${S().scene}, ${S()._calm()}`);
piece('the title', 'title'); $('front-go').click(); await run(60); piece('the main menu', 'menu'); $('campaign').click(); await run(10); piece('the eight acts', 'menu'); g().missions.listAt('last-light'); await run(10); piece('the list of missions', 'menu');
{ const lv = () => $('ml-level').lastChild.textContent, was = lv(); $('ml-level').click(); await run(2); const then = lv() + g().combat.level.id; $('ml-level').click(); $('ml-level').click(); await run(2); check('how hard it is stands by the mission, and a press changes it', was === 'Normal' && then === 'Hardhard' && lv() === 'Normal', [was, then, lv()]); }
const row = doc.querySelector('#mission-rows button[data-mission="last-light"]'); row.click(); await run(4); if (!g().missions.briefed) { row.click(); await run(4); } piece('a briefing', 'brief'); $('br-next').click(); await run(30); check('then the aircraft', !$('pick').hidden); piece('choosing for it', 'brief');
g().progress.record.owned.jets.push('fs17'); $('pk-back').click(); await run(5); $('br-next').click(); await run(20); doc.querySelector('#pk-jets button[data-jet="fs17"]').click(); await run(5); check('beside another aircraft the bars are marked with his own', /your Ashwing/.test(text('pk-kind')) && !$('pk-bars').children[0].children[1].children[1].hidden, text('pk-kind')); doc.querySelector('#pk-jets button[data-jet="sf26"]').click(); await run(5); check('and not beside itself', !/your/.test(text('pk-kind')));
$('pk-back').click(); await run(10); piece('back at the briefing', 'brief'); $('br-back').click(); await run(10); piece('back at the list', 'menu'); $('mission-close').click(); await run(20); $('ac-back').click(); await run(20); piece('back at the main menu', 'menu');
$('hangar-open').click(); await run(30); piece('the hangar', 'hangar'); $('hg-back').click(); await run(30); piece('and back from it', 'menu');
// ---- the end of a free flight
const fly = async (secs, fight) => {
  await run(Math.round(secs * 60), () => !g().started);
  if (fight) { emit('wave', 1, 2); for (let i = 0; i < 3; i++) { if (i) emit('chain', i + 1, null); emit('kill', 2 - i, 'missile', { kind: 'fighter', pos: { ...g().flight.pos } }); } emit('clear'); }
  await run(30); g().end(); await run(120);
};
g().menus.free(); await run(10); const foes = k => doc.querySelector(`#free button[data-fr-foes="${k}"]`), lit = () => [...doc.querySelectorAll('#free button[data-fr-foes]')].filter(b => b.getAttribute('aria-pressed') === 'true').map(b => b.dataset.frFoes).join(); foes('hard').click(); await run(2); const hard = lit() + g().combat.level.id; foes('0').click(); await run(2); const off = lit(); foes('normal').click(); await run(2);
check('enemies: off, or how hard', /^hard/.test(hard) && off === '0' && lit() === 'normal', [hard, off, lit()]); $('fr-go').click(); await run(60); check('he is flying', g().started); await fly(16, true);
check('a flight ends on its own page, not on the main menu', !$('after').hidden && $('start').hidden && $('sortie').hidden, [$('after').hidden, $('start').hidden, $('sortie').hidden]);
check('what it came to', figs()[0]?.[0] === '3' && figs()[1]?.[0] === '3' && figs()[2]?.[0] === '1' && /^0:1\d$/.test(figs()[3]?.[0]) && figs().every(f => !f[2]), JSON.stringify(figs()));
check('which flight it was', /^Free flight · .+ · .+/.test(text('af-sub')) && text('af-title') === 'Flight over', text('af-sub')); check('what is within reach', $('af-near').children.length >= 1 && $('af-near').children.length <= 3, $('af-near').children.length);
check('where he flew', !$('af-path').hidden && /nautical miles flown/.test(text('af-flown')), text('af-flown')); check('its music is the debrief\u2019s', g().sound.scene === 'debrief', g().sound.scene);
console.log('     ', text('af-sub'), '|', figs().map(f => f.join(' ')).join(' | '), '|', [...$('af-near').children].map(p => p.children[0].textContent + ', ' + p.children[1].textContent).join(' | '), '|', $('af-won').hidden ? 'nothing brought' : [...$('af-won').children].map(c => c.textContent).join(' | '));
$('af-again').click(); await run(60); check('Fly again flies again', g().started && $('after').hidden); await fly(14, false);
check('the second is set against the first', figs()[0]?.[2]?.startsWith('Best') || figs()[0]?.[1] === 'In the air', JSON.stringify(figs())); check('kept', /"kills":3/.test(g().store.get('freeBest', '')), g().store.get('freeBest', ''));
// ---- what the two flights won stands on a page of its own before the main menu, and one press leads on
const honours = () => !$('honours').hidden, lines = () => [...$('hn-rows').children].filter(r => !r.hidden && r.className === 'hn').map(r => r.children[1].children[0].textContent), won = async () => { await run(50); if (honours()) { $('hn-menu').click(); await run(10); } };
$('af-menu').click(); await run(50); check('what was won has its page first', $('after').hidden && $('start').hidden && honours(), [$('after').hidden, $('start').hidden, $('honours').hidden]);
console.log('     ', $('honours').dataset.hero, '|', text('hn-sub'), '|', text('hn-name'), '|', text('hn-say'), '|', $('hn-rail').hidden ? '' : $('hn-rail').lastChild.textContent, '|', lines().join(', '));
check('a rise and the medals, on one page', $('honours').dataset.hero === 'grade' && text('hn-sub') === 'Promoted' && lines().includes('First kill') && $('hn-fly').hidden && !$('hn-rail').hidden, [$('hn-fly').hidden, $('honours').dataset.hero, lines()]);
$('hn-menu').click(); await run(10); check('one press and he is at the main menu, and it does not come again', !honours() && !$('start').hidden && !g().menus.honours.waiting); await run(40);
check('Main menu leads to the main menu', $('after').hidden && !$('start').hidden && g().sound.scene === 'title', g().sound.scene);
g().menus.free(); await run(10); $('fr-go').click(); await run(60); await fly(14, true); $('af-hangar').click(); await run(60); check('and Hangar to the hangar', $('after').hidden && g().hangar.isOpen); g().hangar.close(); await won();
check('from there to the main menu', !$('start').hidden && $('after').hidden);
// ---- a mission's debrief: dressed, with the flight's path, and Back
g().missions.start('last-light'); await run(60); g().progress.earn(500, 'test'); g().progress.record.owned.jets.push('hd90'); await run(900); g().missions.run?._end?.(true, 'won'); await run(1800, () => !$('mission-debrief').hidden); if ($('mission-debrief').hidden) g().end(); await run(60);
check('a mission ends on the debrief', !$('mission').hidden && !$('mission-debrief').hidden && $('after').hidden, [$('mission').hidden, $('mission-debrief').hidden]); piece('the debrief', 'debrief');
check('it is dressed: what was won, and the two sides', $('db-won').children.length >= 1 && !$('db-tabs').hidden && !$('db-path').hidden, [$('db-won').children.length, $('db-tabs').hidden, $('db-path').hidden]);
check('the ranks stand under the points, and what the next one takes', $('db-rail')?.children.length === 4 && !$('db-rail').hidden && /more for an? [BAS]\./.test(text('db-note')), text('db-note'));
const card = [...$('db-won').children].find(c => c.dataset.kind === 'jet'); card?.click(); await run(40); check('a press on the aircraft won is a look at it in the hall', g().hangar.isOpen && $('mission').hidden); $('hg-back').click(); await run(30); check('and Back leads back to the debrief', !$('mission').hidden && !$('mission-debrief').hidden && $('start').hidden && !g().hangar.isOpen); piece('there again', 'debrief');
// (flown again from there, and then a duel: each debrief is dressed anew, not left in the words of the one before)
{
  const won_ = async () => { await run(700); g().missions.run?._end?.(true, 'won'); await run(1800, () => !$('mission').hidden && !$('mission-debrief').hidden); if ($('mission').hidden) g().end(); await run(60); }, chips = () => [...$('db-won').children].map(c => c.dataset.kind + ':' + c.textContent).join('|'), first = chips();
  $('db-again').click(); await run(90); check('Fly again puts the page away', g().started && $('mission').hidden && $('mission-debrief').hidden, [g().started, $('mission').hidden, $('mission-debrief').hidden]); await won_();
  check('the second debrief has what the second flight won', !$('mission-debrief').hidden && !/jet:/.test(chips()) && chips() !== first && $('db-next').dataset.say === g().missions.about($('db-next').dataset.mission)?.name, [first, chips(), $('db-next').dataset.say]);
  g().missions.start('rival-magpie'); await won_(); const next = $('db-next'); check('a duel after it leads on to the next rival, by name', /^rival-/.test(next.dataset.mission) && next.textContent === 'Next rival' && next.dataset.say === g().missions.about(next.dataset.mission).name, [next.dataset.mission, next.textContent, next.dataset.say]); console.log('     ', text('db-sub'), '|', next.textContent, next.dataset.say, '|', chips());
}
$('db-menu').click(); await won(); check('and leads back to the main menu', !$('start').hidden && $('mission').hidden); piece('there', 'menu');
// ---- an aircraft won: it stands in the hall, with its name; Hangar leads to it there, Fly it flies it
{
  const P = g().progress, give = async id => { $('start').hidden = true; await run(2); P.record.owned.jets.push(id); P.record.fresh[id] = 1; P.news.push({ prize: id }, { grade: 2, name: 'Pilot', pay: 250 }); $('start').hidden = false; await run(60); };
  await give('sv21'); console.log('     ', $('honours').dataset.hero, '|', text('hn-sub'), '|', text('hn-name'), '|', text('hn-say'), '|', lines().join(', '));
  check('an aircraft won stands in the hall under its name', honours() && $('honours').dataset.hero === 'jet' && g().hangar.isOpen && /Foxglove/.test(text('hn-name')) && $('hn-pic').hidden && !$('hn-fly').hidden && lines().join() === 'Promoted: pilot' && $('start').hidden, [honours(), g().hangar.isOpen, text('hn-name'), lines()]);
  $('hn-hangar').click(); await run(40); check('Hangar leads to it there', !honours() && g().hangar.isOpen && text('hg-on') === text('hn-name'), text('hg-on')); $('hg-back').click(); await run(60); check('and back from there to the main menu, no second page', !$('start').hidden && !honours());
  await give('qm88'); $('hn-fly').click(); await run(90); check('Fly it flies it', g().started && P.selected.jet === 'qm88' && !honours() && !g().hangar.isOpen, [g().started, P.selected.jet]);
}
const real = [...new Set(errors)]; if (real.length) { bad++; console.log('errors:', real.slice(0, 5).join('\n  ')); }
console.log(bad ? `${bad} checks FAILED` : 'all checks passed'); process.exit(bad ? 1 : 0);
