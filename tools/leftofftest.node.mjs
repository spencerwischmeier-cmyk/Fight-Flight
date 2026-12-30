// A mission the page went away in the middle of (src/left-off.js, src/missions.js): the real game in plain Node (tools/wholepage.mjs), a fresh page for each case. Is where he stood written down as the
// checkpoint is made, gone again when the flight ends by itself; and at the next start, with that note, is he asked on the main menu, taken back in from the checkpoint (or left alone), once; does a note
// that is nonsense or too old do nothing?      usage: node tools/leftofftest.node.mjs
import { spawnSync } from 'node:child_process';
const ID = 'slow-freight', KEY = 'sft-left-off';
if (process.argv[2]) {
  const [how, savedJson] = process.argv.slice(2); process.env.SCREEN ??= '844x390';
  const { openPage, startGame, frame } = await import('./wholepage.mjs'), { MISSIONS } = await import('../src/mission-data.js'), errs = [];
  const ce = console.error, cw = console.warn; console.error = (...a) => errs.push('error: ' + a.map(x => String(x?.stack ?? x)).join(' ').slice(0, 300)); console.warn = (...a) => { const t = a.map(String).join(' '); if (/left|taken up/i.test(t)) errs.push('warn: ' + t.slice(0, 300)); };
  process.on('unhandledRejection', e => errs.push('unhandled: ' + String(e?.stack ?? e).slice(0, 400))); process.on('uncaughtException', e => errs.push('uncaught: ' + String(e?.stack ?? e).slice(0, 400)));
  const { doc, store } = openPage('http://localhost/index.html?nosw=1&menus=1', { 'sft-missions': JSON.stringify(Object.fromEntries(MISSIONS.map(m => [m.id, { cleared: true, rank: 'C', score: 1 }]))), 'sft-school': 'done', ...JSON.parse(savedJson ?? '{}') });
  await startGame(); const g = () => globalThis.__game, run = async (n, f) => { for (let i = 0; i < n; i++) { await frame(); if (f?.()) return true; } return !f; }, out = { how };
  await run(4000, () => doc.body.classList.contains('ready')); await run(300); doc.getElementById('front-go')?.click(); await run(80);
  const note = () => store.get(KEY) ?? '', page = () => { const e = doc.getElementById('left-ask'); return e?.parentNode ? e : null; },      // (the stand-in page remembers an element by its id after it has been taken away)
   fly = async () => { await run(40); g().takeoff?.skip?.(); await run(600, () => g().started && !g().takeoff?.on); await run(60); };
  if (how === 'fly') {      // into a mission, through its first part, away; then to its end
    g().missions.start(ID); await fly(); const M = g().missions, c = g().combat; out.first = note();
    await run(4000, () => { if (M.run?.phase >= 1) return true; const e = c.enemies.find(e => e.alive); if (e) c._kill(e, 'missile'); return false; }); await run(30); out.second = note(); out.phase = M.run?.phase;
    g().end(); await run(200); out.left = note();
    g().missions.shut?.(); g().missions.start('last-light'); await fly(); out.other = note(); await run(4000, () => { if (!M.run || M.run.over) return true; const e = c.enemies.find(e => e.alive); if (e) c._kill(e, 'missile'); return false; }); await run(30); out.won = note();
  } else {
    await run(200, () => !!g().leftOff); out.installed = !!g().leftOff; g().leftOff?.look(); await run(10); out.behind = !!page();      // (what he has won since last time has its page first: the question waits behind it)
    { const h = doc.getElementById('honours'); if (h && !h.hidden) { out.honours = true; doc.getElementById('hn-menu')?.click(); await run(60); } } g().leftOff?.look(); await run(10); const p = page(); out.asked = !!p; out.words = p ? p.textContent : '';
    if (how === 'yes') { p?.querySelector('.main')?.click(); await fly(); await run(900, () => (g().missions.run?.phase ?? -1) >= (g().missions.run?.resumed ? 1 : 0)); const r = g().missions.run;      // (a flight taken up again stands one part back for a moment, then steps into its own)
      out.flying = g().started; out.mission = r?.mission.id; out.phase = r?.phase; out.resumed = !!r?.resumed; out.note = note(); out.gone = !page(); g().leftOff?.look(); await run(5); out.again = !!page(); g().end(); await run(200); out.after = note(); }
    if (how === 'no') { p?.querySelector('[data-back]')?.click(); await run(60); out.flying = g().started; out.note = note(); out.gone = !page(); g().leftOff?.look(); await run(5); out.again = !!page(); }
    if (how === 'free') { if (p) out.early = true; g().begin(); await fly(); out.note = note(); out.gone = !page(); g().end(); await run(100); }
    if (how === 'bad') { out.note = note(); }
  }
  out.errs = errs; console.error = ce; console.warn = cw; process.stdout.write('RESULT ' + JSON.stringify(out) + '\n'); process.exit(0);
}
let bad = 0; const check = (what, ok, more = '') => { if (!ok) bad++; console.log(`${ok ? 'PASS' : 'FAIL'} ${what}${ok ? '' : ' ' + (typeof more === 'string' ? more : JSON.stringify(more)).slice(0, 700)}`); };
const one = (how, saved = {}) => { const r = spawnSync('node', [import.meta.filename, how, JSON.stringify(saved)], { encoding: 'utf8', timeout: 280000, maxBuffer: 1 << 26 }), m = /RESULT (.*)/.exec(r.stdout ?? ''); return m ? JSON.parse(m[1]) : { errs: ['no result: ' + (r.stderr ?? '').slice(-600)] }; };
const A = one('fly'), first = (() => { try { return JSON.parse(A.first); } catch { return null; } })(), second = (() => { try { return JSON.parse(A.second); } catch { return null; } })();
check('a mission begun is written down, with no checkpoint yet', first?.id === ID && first.c === null && Date.now() - first.t < 6e5, A.first);
check('its first part done: the checkpoint is written with it', second?.id === ID && second.c?.id === ID && second.c.phase === 1 && A.phase === 1 && !!second.c.tally, A.second);
check('he leaves by the menu: the note goes', A.left === '', A.left);
check('another mission has its own note, and it goes when the mission is won', (() => { try { return JSON.parse(A.other).id === 'last-light'; } catch { return false; } })() && A.won === '', [A.other, A.won]);
check('no errors on that flight', !A.errs.length, A.errs);
const withNote = c => ({ [KEY]: JSON.stringify({ id: ID, c, t: Date.now() - 60000 }) }), cp = JSON.parse(JSON.stringify(second?.c ?? null));
const Y = one('yes', withNote(cp));
check('at the next start he is asked, with the mission\'s name and the part', Y.installed && Y.asked && /Slow Freight/.test(Y.words) && /part 2/.test(Y.words) && /From the checkpoint/.test(Y.words) && /Not now/.test(Y.words), Y);
check('yes: he flies it again from the checkpoint', Y.flying && Y.mission === ID && Y.phase === 1 && Y.resumed && Y.gone, Y);
check('the flight has its note again, he is not asked twice, and at its end the note goes', (() => { try { return JSON.parse(Y.note).c.phase === 1; } catch { return false; } })() && !Y.again && Y.after === '', Y);
check('no errors on the way back in', !Y.errs.length, Y.errs);
const N = one('no', withNote(cp));
check('no: he stays on the menu, the note is gone, and he is not asked again', N.asked && !N.flying && N.note === '' && N.gone && !N.again && !N.errs.length, N);
const T = one('yes', withNote(null));
check('left in its first part: asked, and flown from the top', T.asked && /Fly it again/.test(T.words) && !/part/.test(T.words) && T.flying && T.mission === ID && T.phase <= 0 && !T.resumed && !T.errs.length, T);
const F = one('free', withNote(cp));
check('he goes flying by himself instead: the note goes, nothing is left on the screen', F.note === '' && F.gone && !F.errs.length, F);
for (const [name, v] of [['of a mission there is none of', JSON.stringify({ id: 'nope', c: null, t: Date.now() })], ['a day old', JSON.stringify({ id: ID, c: cp, t: Date.now() - 26 * 3600e3 })], ['cut off in the middle', '{"id":"slow-fr'], ['a list', '[]'], ['with a checkpoint of another mission', JSON.stringify({ id: ID, c: { ...cp, id: 'low-tide' }, t: Date.now() })], ['with a part the mission does not have', JSON.stringify({ id: ID, c: { ...cp, phase: 9 }, t: Date.now() })]]) {
  const B = one(/checkpoint|part the/.test(name) ? 'yes' : 'bad', { [KEY]: v });
  if (/checkpoint|part the/.test(name)) check(`a note ${name}: asked, and flown from the top`, B.asked && B.flying && B.mission === ID && B.phase <= 0 && !B.resumed && !B.errs.length, B);
  else check(`a note ${name}: nothing is asked, nothing goes wrong, and it is thrown away`, B.installed !== undefined && !B.asked && B.note === '' && !B.errs.length, B);
}
console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
