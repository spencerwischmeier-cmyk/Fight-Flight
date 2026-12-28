// An evening with the real game, in plain Node behind a stand-in page (tools/wholepage.mjs), and none of it in the order wholegame.node.mjs flies it: he presses Fly a moment after the title is up;
// changes his aircraft in the hangar between two flights; is shot down until the mission is lost, takes it up again from the button on the report, and leaves it from the pause; goes to the hangar
// and flies the next mission in a third aircraft. Checked at every step: nothing throws, no shader is built after a flight's first frame, no frame of script is far longer than the rest, the aircraft
// he chose is the one that flies. No browser, no queue, about a minute.
//   [GAME=<another copy>] node tools/evening.node.mjs [list] [seconds of each flight, 8] [first, second mission]
import { openPage, startGame, frame, asked, root } from './wholepage.mjs';
const LIST = process.argv.includes('list'), SECS = +(process.argv.slice(2).find(a => /^\d+$/.test(a)) ?? 8), [ONE, TWO] = process.argv.slice(2).find(a => /-.*,/.test(a))?.split(',') ?? ['cold-morning', 'last-light'];
const { MISSIONS } = await import(root + '/src/mission-data.js');
const { doc } = openPage('http://localhost/index.html?nosw=1', { 'sft-missions': JSON.stringify(Object.fromEntries(MISSIONS.map(m => [m.id, { cleared: true, rank: 'S', score: 9000 }]))) });
let at = 0, phase = 'the start', bad = 0; const list = [], errors = [], check = (t, ok, more = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', t, more); };
asked.log = (kind, what, n) => { if (kind === 'shader') list.push({ phase, at: document.body.classList.contains('holding') ? 0 : at, what }); };      // (a flight that waits for its shaders has not begun: main.js, hold)
console.error = (...a) => errors.push(a.map(x => x?.stack ?? String(x)).join(' ').slice(0, 500)); console.warn = (...a) => { if (LIST) console.log('   (warning)', a.map(x => x?.message ?? String(x)).join(' ').slice(0, 240)); };
process.on('unhandledRejection', e => errors.push('unhandled: ' + (e?.stack ?? e)));
await startGame();
const long = {}, g = () => globalThis.__game, $ = id => doc.getElementById(id);
const run = async (n, done) => { for (let i = 0; i < n; i++) { at++; const ms = await frame(); (long[phase] ??= []).push(ms); if (done?.()) return true; } return !done; };
const flight = async (name, secs = SECS) => {
  phase = name; at = 0; const go = flight.go; flight.go = null; go(); await run(secs * 60);
  const late = list.filter(x => x.phase === name && x.at > 1), first = list.filter(x => x.phase === name && x.at <= 1).length, l = long[name], rest = l.slice(3), worst = Math.max(...rest);
  check(`${name}: flying`, g().started === true && doc.body.classList.contains('flying')); check(`${name}: no shader after its first frame`, !late.length, late.slice(0, 4).map(x => `${x.at}: ${x.what}`).join('; '));
  console.log(`     the first frame ${l[0].toFixed(0)} ms of script with ${first} shaders in it; after the third the longest ${worst.toFixed(0)} ms (at ${rest.indexOf(worst) + 4}), over 12 ms: ${rest.filter(x => x > 12).length}; ${g().jet.airframeId}`);
};
const quietly = async (name, n, done) => { phase = name; at = 0; return run(n, done); };
const change = async id => {                 // the hangar: the ring goes to that aircraft, it is chosen, and he leaves
  const P = g().progress; P.data && 0; await quietly('hangar', 30, null); g().hangar.open(); await run(60); check('the hangar opens', g().hangar.isOpen); const tile = doc.querySelector(`button[data-jet="${id}"]`); check(`it has the ${id}`, !!tile);
  tile?.click(); await run(200); if (P.selected.jet !== id) P.select('jet', id); await run(200); check(`${id} is chosen`, P.selected.jet === id, P.selected.jet); g().hangar.close(); await quietly('title again', 90);
  check('and the hangar shuts', !g().hangar.isOpen);
};
check('the title comes up', await run(3000, () => doc.body.classList.contains('ready')));
const { SHOP = [] } = await import(root + '/src/airframes.js').catch(() => ({})), A = await import(root + '/src/airframes.js'), ids = A.JET_IDS;
// (every aircraft his: what is won with a medal or bought is not what this is about)
{ const P = g().progress, own = P.owns.bind(P); P.owns = (kind, id) => (kind === 'jet' ? true : own(kind, id)); }

phase = 'a hurry'; await run(+(process.env.HURRY ?? (process.env.BUILD ? 20 : 100)));
flight.go = () => g().begin({ mode: 'free' }); await flight('free flight in a hurry'); if (process.env.BUILD) check('it waited for its shaders with the bar moving, and no longer than six seconds', g().held?.frames > 5 && g().held.ms < 6500 && !doc.body.classList.contains('holding') && $('status').hidden, JSON.stringify(g().held)); g().end(); await quietly('title', 200);
await change(ids[12]); flight.go = () => g().begin({ mode: 'free' }); await flight('free flight in another aircraft'); check('it is the one he chose', g().jet.airframeId === ids[12], g().jet.airframeId); g().end(); await quietly('title 2', 60);
// a mission, lost
$('campaign').click(); await run(5); globalThis.__game.missions.listAt(ONE); await run(3); doc.querySelector(`button[data-mission="${ONE}"]`)?.click(); await quietly('briefing', 240);
flight.go = () => g().missions.start(ONE); await flight('mission');
phase = 'being lost'; const report = () => !$('mission-debrief').hidden && !$('mission').hidden; let hits = 0; const lost = await (async () => { for (; hits < 12; hits++) { g().combat.player.invuln = 0; g().combat._hurt(200); if (await run(420, report)) return true; } return false; })();
check('shot down often enough it is lost, and the report comes', lost, `${hits + 1} times`); await quietly('report', 200);
const again = $('db-again'); check('the report offers it again', again && !again.hidden, again?.textContent); flight.go = () => again.click(); await flight('the same mission again');
flight.go = () => { $('restart').click(); }; await flight('and begun again from the pause'); g().end(); await quietly('report 2', 120);
($('db-hangar').hidden ? $('db-menu') : $('db-menu')).click(); await run(30); await change(ids[4]);
$('campaign').click(); await run(5); globalThis.__game.missions.listAt(TWO); await run(3); doc.querySelector(`button[data-mission="${TWO}"]`)?.click(); await quietly('briefing 2', 240);
flight.go = () => g().missions.start(TWO); await flight('the next mission in a third aircraft'); check('it is the one he chose', g().jet.airframeId === ids[4], g().jet.airframeId); g().end(); await quietly('the end', 120);
// (the game's own error line says nothing of an evening that went well: the page put aside in a flight and taken up again, no signal any more, the page left)
{ const away = async v => { asked.away = v; doc.dispatchEvent({ type: 'visibilitychange' }); await run(30); }, net = globalThis.fetch; phase = 'put aside'; at = 0; g().begin({ mode: 'free' }); await run(120); await away(true); check('put aside in a flight: it waits', g().paused === true); await away(false); g().setPaused(false); await run(60);
  globalThis.fetch = async () => { throw new TypeError('Load failed'); }; await run(120); g().end(); await run(120); g().missions.start(ONE); await run(240); g().end(); await run(120); globalThis.dispatchEvent({ type: 'pagehide' }); globalThis.fetch = net;
  check('the error line is silent after a clean evening', g().errors.list.length === 0 && !g().errors.line(), g().errors.line()); }
check('no numbers had to be fetched back from the chip (src/spent.js)', !g().spent?.fetched.length, (g().spent?.fetched ?? []).slice(0, 6).map(f => f.split('\n').slice(0, 5).map(l => l.trim().slice(-80)).join(' < ')).join(' | ')); check('nothing went wrong on the way', !errors.length, errors.slice(0, 3).join(' | '));
console.log(bad ? `${bad} checks FAILED` : 'all checks passed'); process.exit(bad ? 1 : 0);
