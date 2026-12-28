// Is "How it ran" (src/how-it-ran.js) right? The real game in Node (tools/wholepage.mjs), flights with hitches put in on purpose at known moments: a mission won, a free flight, one broken off from the
// pause, one put aside in the middle for five minutes and taken up again, one with the phone's own things pulled over it, one on a phone held at 30, a second one after "Restart". What the line under
// "Show frame rate" says is held against what was put in; and that the row is off while it is flown, turned on afterwards, and still tells of it. No browser; half a minute.
//   node tools/ranflight.node.mjs
import { openPage, startGame, frame, asked, clock, root } from './wholepage.mjs';
const { MISSIONS } = await import(root + '/src/mission-data.js'), P = 1000 / 60;
const { doc, store } = openPage('http://localhost/index.html?nosw=1&menus=1', { 'sft-flown': '1', 'sft-school': 'done', 'sft-missions': JSON.stringify(Object.fromEntries(MISSIONS.map(m => [m.id, { cleared: true, rank: 'C', score: 1 }]))) });
const errors = []; console.error = (...a) => errors.push(a.map(x => x?.stack ?? String(x)).join(' ').slice(0, 300)); console.warn = () => {};
await startGame(); const g = () => globalThis.__game, $ = id => doc.getElementById(id), run = async (n, done, ms = P) => { for (let i = 0; i < n; i++) { await frame(ms); if (done?.()) return true; } return false; };
let bad = 0; const check = (ok, t, more = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', t, more); }, plain = t => (t ?? '').replaceAll('\u00a0', ' ').replaceAll('\u2060', '');
await run(4000, () => doc.body.classList.contains('ready')); await run(3000, () => g().warm); await run(1500, () => g().skiesAsked && !g().ahead?.jobs?.length); await run(1200);
const says = flying => { if (flying) return plain($('rate-ran')?.textContent); $('settings-open').click(); const t = plain($('rate-ran')?.hidden === false ? $('rate-ran').textContent : ''); $('resume').click(); return t; };
const began = async () => { await run(600, () => !doc.body.classList.contains('holding')); };
// a flight of so many seconds, with [second, ms, what is told beforehand] put in. Gives what the line should say: the time flown, the moments
const fly = async (secs, put = [], pace = P) => { let t = 0, n = 0; put = put.slice(); while (t < secs * 1000) { let ms = pace; if (put.length && t >= put[0][0] * 1000) { const [, m, first] = put.shift(); first?.(); ms = m; } await frame(ms); t += ms; n++; } return [t, n]; };
const clockSays = ms => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000 % 60)).padStart(2, '0')}`, near = (line, ms) => { const m = /, (\d+):(\d\d)/.exec(line); return m && Math.abs(+m[1] * 60 + +m[2] - ms / 1000) <= 1.5; };
const rate = v => doc.querySelector(`[data-rate="${v}"]`).click(), quiet = () => { g().combat.enabled = false; };

// ---- the first flight, with the row off
check(store.get('sft-rate') !== '1' && says() === '', 'before the first flight, and with the row off, nothing is said', says());
{ g().begin({ mode: 'free' }); await began(); quiet(); const [t] = await fly(32, [[6, 84], [15, 140], [27, 52]]); g().end(); await run(120); check(says() === '', 'off: nothing under the row', says()); rate(1); const l = says();
  check(/^Last flight: free flight, /.test(l) && near(l, t), 'turned on after a free flight: that flight is there, as long as it was', `${l} (put in: ${clockSays(t)})`); check(/Longest hitches: 140 ms at 0:1[56][^,]*, 84 ms at 0:0[67][^,]*, 52 ms at 0:2[78]/.test(l), 'its three hitches, each at its time'); check(/ 0\.2% of them late/.test(l), 'three late of nineteen hundred'); }
// ---- a mission, and a cause; then won
{ g().missions.start('last-light'); await began(); const [t] = await fly(12, [[6, 200, () => g().scenery.changeSky?.('noon', 8)]]); g().setPaused(true); await run(5); const l = says(true); check(/^This flight: Last Light, /.test(l) && near(l, t) && /Longest hitch(es)?: 200 ms at 0:0[67]/.test(l), 'in the pause of a mission', l); g().setPaused(false); const [u] = await fly(4);
  const was = g().started; g().missions.run?._end?.(true, 'won'); let more = 0; while (g().started && more < 60 * 60) { await frame(P); more++; } await run(200); const m = says(); check(was && /^Last flight: Last Light, /.test(m) && near(m, t + u + more * P), 'and after its report', `${m.slice(0, 80)} (put in: ${clockSays(t + u + more * P)})`); $('db-menu')?.click(); await run(100); }
// ---- put aside in the middle for five minutes: neither time nor hitch
{ g().begin({ mode: 'free' }); await began(); quiet(); const [t] = await fly(12); asked.away = true; doc.dispatchEvent({ type: 'visibilitychange' }); check(g().paused, 'put aside: it waits'); const kept = JSON.parse(store.get('sft-ran')); check(kept.name === 'free flight' && kept.n > 650, 'and is written down there and then, should the phone close the page');
  clock.now += 300000; asked.away = false; doc.dispatchEvent({ type: 'visibilitychange' }); await run(60); g().setPaused(false); const [u] = await fly(12, [[6, 90]]); g().end(); await run(100); const l = says(); check(near(l, t + u) && /Longest hitch(es)?: 90 ms at 0:1[89]/.test(l) && !/300|299/.test(l), 'taken up again: the five minutes are not in it, the hitch after them is', l); }
// ---- the phone's own things over it for three seconds; then broken off from the pause
{ g().begin({ mode: 'free' }); await began(); quiet(); await fly(12, [[4, 70], [6, 3000, () => globalThis.dispatchEvent({ type: 'blur' })]]); g().setPaused(true); await run(5); $('quit').click(); await run(100); if (g().started) { $('quit').click(); await run(100); } const l = says(); check(!g().started && /Longest hitch(es)?: 70 ms at 0:0[45]/.test(l) && !/3000/.test(l) && /, 0:(08|09|10), 5\d\./.test(l.replace(' · ', ', ')), 'the app left for a moment is neither time nor hitch, and one broken off is told of', l); }
// ---- held at 30
{ g().begin({ mode: 'free' }); await began(); quiet(); await fly(3); await fly(24, [], 1000 / 30); g().setPaused(true); await run(5); const l = says(true); check(/3\d\.\d frames a second/.test(l), 'a phone that gives 30', l); g().setPaused(false); g().end(); await run(60); }
// ---- begun again
{ g().missions.start('last-light'); await began(); await fly(8, [[3, 120]]); g().setPaused(true); await run(5); $('restart').click(); await run(10); await began(); const [t] = await fly(8, [[4, 66]]); g().setPaused(true); await run(5); const m = says(true); check(near(m, t) && /Longest hitch(es)?: 66 ms at 0:0[45]/.test(m), 'begun again: counted from its own beginning', m); g().end(); await run(60); }
check(!errors.length, 'nothing went wrong', errors.slice(0, 3).join(' | ')); console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
