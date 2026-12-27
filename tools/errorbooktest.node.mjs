// The error book (src/error-book.js): what it keeps, how it is read out, and in the real game (tools/wholepage.mjs): something thrown in a flight is found on the pause menu's line, and again at the next start.
import { openPage, startGame, frame, asked } from './wholepage.mjs';
const run = async n => { for (let i = 0; i < n; i++) await frame(); };
let bad = 0; const check = (t, ok, more = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', t, more); };
const loud = console.error; let told = 0; console.error = () => { told++; };
const { doc, store } = openPage('http://localhost/index.html?nosw=1&menus=1', { 'sft-alive': JSON.stringify([Date.now() - 12000, 'Salt road 5:12']) });
const { ErrorBook, placesIn } = await import('../src/error-book.js');
// ---- by itself
const safari = 'step@https://x.example/game/chunk-MY7QZZ4B.js:3:188213\n@https://x.example/game/main-F56B5FEG.js:2:11', chrome = 'TypeError: a is null\n    at step (http://localhost:8080/src/hud.js?v=2:214:12)\n    at http://localhost:8080/src/main.js:9:1';
check('the places in a stack, Safari\'s way and Chrome\'s', placesIn(safari) === 'MY7Q 3:188213 < main 2:11' && placesIn(chrome) === 'hud 214:12 < main 9:1', placesIn(safari) + ' | ' + placesIn(chrome));
{
  const S = new Map(), st = { get: (k, d) => S.get(k) ?? d, set: (k, v) => { S.set(k, v); st.n = (st.n ?? 0) + 1; } }; let t = new Date(2026, 11, 27, 12, 41).getTime(), at = 'Salt road 3:34';
  const mk = () => new ErrorBook({ store: st, clock: () => t, place: () => at, version: 'A' }), B = mk(); check('nothing wrong, nothing said', B.line() === '');
  const e = new TypeError('null is not an object'); e.stack = safari; B.note(e); check('one error, as he would read it out', B.line() === '1 error: 12:41, Salt road 3:34: TypeError: null is not an object [MY7Q 3:188213 < main 2:11]', B.line());
  st.n = 0; for (let i = 0; i < 600; i++) { t += 16; B.note(e); } check('the same in every frame: one entry, counted, written down every other second', B.list.length === 1 && B.list[0].n === 601 && st.n <= 6, `${B.list[0].n}, ${st.n} times written`);
  for (let i = 0; i < 14; i++) { t += 5000; B.note('other ' + i); } check('ten are kept, the newest first', B.list.length === 10 && B.list[0].m === 'other 13'); B.save();
  const C = mk(); check('they are there at the next start', C.list.length === 10 && /^10 errors: 12:4\d, .*other 13$/.test(C.line()), C.line()); C.next(); check('...and one after another', /no\. 2.*other 12/.test(C.line()), C.line());
  t += 3 * 864e5; check('another day is named', /Dec 27 /.test(mk().line()), mk().line()); t += 30 * 864e5; check('after three weeks they are forgotten', mk().line() === '');
  const D = mk(); D.beat(); D.gone(); check('a page that was left as it should be: nothing', !mk().lastVisit()); const E = mk(); E.beat(); const F = mk(); check('one that ended without a word is told of', F.lastVisit() && /ended without a word/.test(F.line()), F.line()); check('...once', !mk().lastVisit() || false);
  const L = mk(); L.beat(); t += 60000; check('one swiped away and begun again later is no error', !mk().lastVisit() && mk().line() === F.line());
  { const Q = new ErrorBook({ store: { get: (k, d) => d, set() {} }, clock: () => t }); Q.graphicsGone(true); check('the graphics taken from a page put aside: nothing', Q.line() === ''); const R = new ErrorBook({ store: { get: (k, d) => d, set() {} }, clock: () => t }); t += 2000; R.graphicsGone(false); check('...or from one he has only just come back to, and nothing of what comes of it', (R.note('Shader Error 0'), R.line() === ''));
    const V = new ErrorBook({ store: { get: (k, d) => d, set() {} }, clock: () => t }); t += 60000; V.graphicsGone(false); V.note('Shader Error 0'); check('...but before his eyes: one line', /^1 error: .*graphics were taken away$/.test(V.line()), V.line()); }
  const G = mk(); G.place = () => { throw new Error('x'); }; G.note('during it'); check('what goes wrong in the book itself stays there', true); G.note({}); G.note(null); G.note(undefined); check('odd things thrown are taken too', G.line().length > 10, G.line());
  const H = new ErrorBook({ store: { get: () => '{{', set() {} } }); H.note('x'.repeat(5000)); check('an unreadable store; a very long message is cut', H.line().length < 140, String(H.line().length));
}
// ---- in the game
await startGame(); const g = () => globalThis.__game; for (let i = 0; i < 900 && !doc.body.classList.contains('ready'); i++) await frame();
const said = () => doc.getElementById('row-rate').querySelector('span').dataset.say; check('the title stands; the visit before ended without a word, and the menu says so', doc.body.classList.contains('ready') && /^1 error: .*Salt road 5:12: the page ended/.test(said() ?? ''), said());
const here = JSON.parse(store.get('sft-errors') ?? '[]').length; check('the start itself wrote nothing down', here === 1, store.get('sft-errors'));
g().begin({ mode: 'free' }); for (let i = 0; i < 400; i++) await frame();
const { on } = await import('../src/game.js'), off = on('tick', () => { const none = null; none.speed = 1; }); for (let i = 0; i < 30; i++) await frame(); off();
g().setPaused(true); for (let i = 0; i < 5; i++) await frame();
check('a listener that fails in a flight: on the pause menu', /^2 errors: \d+:\d\d, free flight 0:\d+: A listener for "tick" failed: TypeError: .*\[errorbooktest\.node|^2 errors: .*free flight 0:\d+: A listener for "tick" failed: TypeError/.test(said() ?? ''), said());
check('the console still hears of it', told >= 30, String(told));
globalThis.dispatchEvent({ type: 'error', message: 'Script went wrong', filename: 'https://x/game/chunk-MY7QZZ4B.js', lineno: 3, colno: 99 }); globalThis.dispatchEvent({ type: 'unhandledrejection', reason: new Error('a picture did not come') }); await frame();
check('thrown and not caught, and a promise broken', g().errors.list[1].w === 'MY7Q 3:99' && /did not come/.test(said()), said());
doc.querySelector('[data-rate="1"]').click(); await frame(); const one = said(); doc.querySelector('[data-rate="1"]').click(); await frame(); check('"On" again goes on to the one before', one !== said() && /no\. 2/.test(said()), said());
{ // the fight breaks for good: the picture must not stand still
  g().setPaused(false); await frame(); const C = g().combat, own = Object.hasOwn(C, 'update'), real = C.update; C.update = () => { throw new Error('the fight broke'); }; let drawn = 0, thrown = 0, x = g().flight.pos.clone();
  for (let i = 0; i < 150; i++) { asked.draws = 0; try { await frame(); } catch (e) { thrown++; } if (asked.draws > 5) drawn++; }
  check('a step that fails in every frame: the picture goes on', drawn > 140 && g().flight.pos.distanceTo(x) > 200, `${drawn} of 150 drawn, ${thrown} told`); check('...it is told once a second, not in every frame, and he is told what to do', thrown >= 2 && thrown <= 4 && /come to a stop/.test(doc.getElementById('status').textContent), doc.getElementById('status').textContent);
  if (own) C.update = real; else delete C.update; await run(30); check('...and when it is over the flight goes on', g().started && !g().paused); }
globalThis.dispatchEvent({ type: 'unhandledrejection', reason: Object.assign(new Error('The operation was aborted.'), { name: 'AbortError' }) }); check('a sound called off is no error', !/aborted/.test(g().errors.list[0].m));
g().errors.since -= 9000; g().canvas.dispatchEvent({ type: 'webglcontextlost' }); check('the graphics taken away are noted', /graphics were taken away/.test(g().errors.list[0].m)); check('it is in the store', /taken away/.test(store.get('sft-errors') ?? ''));
globalThis.dispatchEvent({ type: 'pagehide' }); check('and the page left as it should be leaves no mark', !store.get('sft-alive'));
console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
