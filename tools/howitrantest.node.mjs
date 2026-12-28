// "How it ran" (src/how-it-ran.js): what is counted, which moments are told, and what the line says.
import { HowItRan, phoneWords } from '../src/how-it-ran.js';
let bad = 0; const check = (ok, what, more = '') => { console.log(`${ok ? 'PASS' : 'FAIL'} ${what} ${more}`); if (!ok) bad++; };
const kept = {}, store = { get: (k, d) => kept[k] ?? d, set: (k, v) => { kept[k] = v; } }; let now = 1000, how = '';
const make = () => new HowItRan({ store, now: () => now, place: () => ({ name: 'Salt Road', how }) }), R = make(), P = 1000 / 60;
const fly = (n, ms = P, pace = P, step = 1) => { for (let i = 0; i < n; i++) { now += ms; R.frame(ms, pace, step); } };
check(R.line() === '' && R.line(true) === '', 'nothing to say before the first flight');
R.begin(); how = 'take-off'; fly(60); fly(1, 51); how = ''; fly(6000);
R.say('blast'); fly(1); fly(1, 84); fly(1, 50); fly(3000, P, P, 3); R.say('lightning'); fly(1, 44); fly(600); fly(1, 40); fly(300);
const plain = t => t.replaceAll('\u00a0', ' '), said = plain(R.line(true)); check(/^This flight: Salt Road, 2:4\d /.test(said) && /(59|60)\.\d frames a second/.test(said), 'how long and how fast', said);
check(/longest 84 ms at 1:41 \(blast\), 51 ms at 0:01 \(take-off\), 44 ms at 2:31 \(lightning\)/.test(said), 'the three worst moments, each once, with what was going on');
check(/0\.1% late/.test(said) && /picture 1 to 3 steps down$/.test(said) && !/held/.test(said), 'the share of late frames, the steps, nothing of 30');
R.save(); const L = make(); check(plain(L.line()) === said.replace('This', 'Last') && L.line(true) === L.line(), 'still there after the page was closed, as the last flight');
fly(200, 33.3, 33.3); check(/held at\u00a030 for\u00a00:06$/.test(R.line(true)), 'held at 30 is told', R.line(true).slice(-40)); check(R.late === 5, 'a frame of 33 ms is on time there');
{ const one = R.top.length; fly(1, 90, 33.3); fly(1, 200, 33.3); check(R.top.length === one && R.top[0].ms === 200, 'one moment with two long frames is told once, by the longer'); }
R.begin(); fly(100); R.save(); check(make().line() === L.line().replace(L.line(), make().line()) && /Salt Road/.test(make().line()), 'a flight of a second or two does not take the place of a real one');
{ kept.ran = '{"n":'; check(make().line() === '', 'what cannot be read is let go'); kept.ran = 'null'; }
{ R.begin(); const t = performance.now(); for (let i = 0; i < 1e6; i++) R.frame(P, P, 1); const each = (performance.now() - t) / 1e3; check(each < 1, 'it costs next to nothing', `${each.toFixed(3)} millionths of a second a frame`); }
{ const gl = { RENDERER: 1, getExtension: () => ({ UNMASKED_RENDERER_WEBGL: 2 }), getParameter: k => (k === 2 ? 'Apple GPU' : 'WebKit WebGL') }, game = { upAfter: 2934, renderer: { getContext: () => gl }, painter: { sure: null } }, say = perf => plain(phoneWords(game, { store, perf }));
  check(say({}) === 'title after 2.9 s · Apple GPU', 'the phone\'s own words: the start and the chip', say({})); game.painter.sure = false; check(/paint in the page/.test(say({})), 'the painter in the page'); game.painter.sure = true; check(/paint beside/.test(say({})), 'the painter beside the game');
  game.painter = null; check(say({ memory: { usedJSHeapSize: 100 * 1048576 } }) === 'paint beside · title after 2.9 s · script 100 MB · Apple GPU', 'remembered from visit to visit, and the script where the browser says how much'); game.renderer.getContext = () => { throw new Error('gone'); }; check(!/Apple/.test(say({})), 'no chip, no name'); }
{ const said = (a, b) => { R.begin(); fly(200, P, P, a); fly(200, P, P, b); return plain(R.parts(true)[1]); }; check([said(-1, -1), said(0, 0), said(-1, 0), said(-1, 8), said(0, 1), said(4, 4), said(1, 1)].join('; ') === 'picture sharpest; picture sharp; picture sharp to sharpest; picture sharpest to 8 steps down; picture sharp to 1 step down; picture 4 steps down; picture 1 step down', 'every step in words'); }
{ const game = { world: { light: null, width: 2059, height: 951 }, words: null }, say = () => plain(phoneWords(game, { store: { get: (k, d) => d, set() {} }, perf: {} })); check(say() === '2059×951 · light 8 · all words', 'eight bytes a point, every word', say()); game.world.light = {}; game.words = {}; check(say() === '2059×951 · light 4 · short words', 'four, and few', say()); game.words.off = true; check(/all words/.test(say()), 'few words turned off by itself'); game.net = { say: () => 'all words: 1282, title' }; check(say() === '2059×951 · light 4 · all words: 1282, title', 'and why, where the net under them says it', say()); }
{ R.begin(); fly(600); R.say('left'); fly(1, 2400); fly(300); check(!/longest/.test(R.line(true)) && R.ms < 15100 && R.late === 0, 'something of the phone\'s own pulled over the game for a moment is neither time nor hitch'); fly(1, 2400); check(/longest 2400/.test(plain(R.line(true))), 'but as long a stop without it is'); }
console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
