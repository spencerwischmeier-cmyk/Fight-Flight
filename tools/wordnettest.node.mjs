// The net under the few words (src/word-net.js), with every fault put in on purpose: the real game in Node on a chip that refuses what it is told to, the page begun again as often as the game asks for it.
//   node --expose-gc tools/wordnettest.node.mjs            (some two minutes; `quick`: only what needs no game)
import { WordNet } from '../src/word-net.js';
import { inOneList } from '../src/one-list.js';
let bad = 0; const ok = (n, t, w = '') => { if (!t) bad++; console.log(t ? 'PASS' : 'FAIL', n, w); };
const shop = () => { const m = new Map(); return { m, get: (k, d) => m.get(k) ?? d, set: (k, v) => m.set(k, v) }; };
// ---- its judgement, on a chip of straw. `errors`: { place of the run: number }
const S = o => ({ flying: false, paused: false, calm: true, table: false, hangar: false, warm: false, title: true, first: true, front: true, ...o });
function visit(store, { version = 'a', errors = {}, full = {}, sums = '', hold = true, plain = null } = {}) {      // one start of the game: title, all drawn once, a flight, the menu again
  let again = 0; const notes = [], net = new WordNet({ store, version, again: () => again++, note: w => notes.push(w) }); let now = '', asks = []; if (!hold) net.store = { get: () => 'null', set() {} };
  const E = net.full ? full : errors, gl = { getError: () => { asks.push(now); const e = E[now] ?? 0; if (Array.isArray(e)) return e.shift() ?? 0; E[now] = 0; return e; } }; if (!net.full) net.words = { list: { back: 0, shaders: 110, why: 'x', ...plain } };
  net.prove = function () { if (this.proof === false) return; this.proof = false; const w = this.full ? '' : sums; if (w) this.refused('sums', 'title'); else { this.mark.ok = 1; this.keep(); } };
  const run = (name, s, o) => { now = name; for (let t = 0; t < s && !again; t += 1 / 60) net.step(1 / 60, gl, S(o)); };
  run('title', 3, {}); run('warm', 6, { warm: true }); run('hangar', 4, { warm: true, hangar: true, first: false, front: false }); run('flight', 20, { warm: true, flying: true, calm: true, title: false, first: false, front: false }); run('fight', 60, { warm: true, flying: true, calm: false, title: false, first: false, front: false });
  run('after', 2, { warm: true, first: false }); run('menu', 8, { warm: true, first: false }); return { net, again, notes, asks, mark: { ...net.mark }, say: net.say() };
}
{ const s = shop(), a = visit(s), b = visit(s), c = visit(s, { version: 'b' });
  ok('a chip that takes it all: nothing said, nothing begun again', !a.again && !a.notes.length && a.say === 'short words', a.say); ok('it was asked at the title, when all had been drawn, in the hangar, twice in the first flight and after it', a.asks.join() === 'title,warm,hangar,flight,flight,after', a.asks.join()); ok('never in a fight', !a.asks.includes('fight'));
  ok('and from the second start on only at the title and after a flight', b.asks.join() === 'warm,after', b.asks.join()); ok('a new version is looked at afresh', c.asks.length === a.asks.length); }
{ const s = shop(), a = visit(s, { errors: { title: 1282 } }), b = visit(s), c = visit(s); ok('an error at the title: the page begins again, once', a.again === 1 && a.asks.length <= 8 && a.notes.length === 1, a.notes[0]); ok('and then all is said in full, that start and the next', b.net.full && c.net.full && !b.again && !c.again && !b.net.lists === false, b.say);
  const d = visit(s, { version: 'b' }); ok('until another version is played', !d.net.full && d.say === 'short words'); }
{ const s = shop(), a = visit(s, { errors: { flight: 1281 } }); ok('an error in the flight: not in the middle of it, but on the menu, once nothing is touched', a.again === 1 && a.asks.includes('flight') && a.mark.why === '1281, flight', a.mark.why); }
{ const s = shop(), a = visit(s, { errors: { warm: 1282 } }), b = visit(s, { full: { warm: 1282 } }), c = visit(s, { errors: { warm: 1282 } }), d = visit(s, { errors: { warm: 1282, hangar: 1281 } }), e = visit(s); ok('the same error with all said in full: the words were not to blame', a.again === 1 && b.net.full && b.mark.same === 1 && !b.again, b.say); ok('they are given back at the next start, and that error is let be', !c.net.full && !c.again, c.say); ok('another one ends it for this version, with no second start', !d.again && d.mark.last === 1 && e.net.full, e.say); }
{ const a = visit(shop(), { errors: { title: 1282 }, hold: false }); ok('where nothing can be kept the page does not go round in circles', a.again === 0); }
{ const a = visit(shop(), { errors: { title: 0x9242, warm: 0x0505 } }); ok('no memory, or the picture taken away, is no matter of words', !a.again && !a.mark.full); }
{ const s = shop(), a = visit(s, { sums: 'wrong' }), b = visit(s); ok('a wrong sum without an error does the same', a.again === 1 && b.net.full, b.say); }
{ const s = shop(), a = visit(s, { plain: { back: 5 } }), b = visit(s, { plain: { back: 40 } }), c = visit(s); ok('five shaders refused: nothing more to do', !a.mark.plain && a.say.includes('5 of 110')); ok('forty: from the next start on the numbers go one by one', !b.again && !c.net.lists && !c.net.full, `${b.say} / ${c.say}`); }
{ const s = shop(); s.set('words', '{"v":"a","fu'); ok('a mark that cannot be read is none', !visit(s).net.full); s.set('words', '7'); ok('nor is a number', !visit(s).net.full); }
// ---- a text and the room there is for it
const V = (n, more = '') => `#version 300 es\nuniform mat4 modelViewMatrix;\nuniform vec4 uBig[${n}];\nuniform vec3 uWind;\n${more}void main(){ gl_Position = modelViewMatrix * vec4(uWind, 1.0) + uBig[1]; }`, P = '#version 300 es\nprecision highp float;\nuniform vec3 uSun; uniform float uTime; out vec4 c;\nvoid main(){ c = vec4(uSun, uTime); }';
ok('a list that has room is made', inOneList(V(200), P, [256, 224])?.fours === 6, inOneList(V(200), P, [256, 224])?.fours); ok('one that has not is left', inOneList(V(251), P, [256, 224]) === null && !!inOneList(V(250), P, [256, 224])); ok('the points\u2019 half is counted by itself', inOneList(V(200), P, [256, 5]) === null);
if (process.argv.includes('quick')) { console.log(bad ? `${bad} wrong` : 'all right'); process.exit(bad ? 1 : 0); }

// ---- the real game: every shader it makes
const { openPage, startGame, frame, chip, asked } = await import('./wholepage.mjs'), warn = [], errors = []; console.warn = (...a) => warn.push(a.map(String).join(' ')); console.error = (...a) => errors.push(a.map(String).join(' '));
const special = asked.special, src = new Map(), link = special.linkProgram, REFUSE = 9, refused = new WeakSet(); let n = 0, short = 0, odd = [], room = 0;
special.linkProgram = p => { link(p); const l = asked.of.get(p), t = (l?.parts ?? []).slice(-2);      // (built again, it has the old two before the new)
  if (t.some(x => x.includes('uList['))) { short++; if (++n % REFUSE === 0) refused.add(p); look(t, l.name); } else refused.delete(p); };      // (every ninth of the short texts is refused)
const status = special.getProgramParameter; special.getProgramParameter = (p, w) => (w === chip.LINK_STATUS && refused.has(p) ? false : status(p, w)); special.getProgramInfoLog = p => (refused.has(p) ? 'put in on purpose' : '');
function look(t, name) {
  const sizes = t.map(x => /uniform (\w+) vec4 uList\[(\d+)\];/.exec(x)).filter(Boolean); if (sizes.length === 2 && (sizes[0][1] !== 'highp' || sizes[1][1] !== 'highp' || sizes[0][2] !== sizes[1][2])) odd.push(`${name}: the two halves differ`);
  for (const x of t) { const names = [...x.matchAll(/^#define (\w+) .*uList\[/gm)].map(m => m[1]), set = new Set(names), lines = x.split('\n'); if (!names.length) continue; for (const l of lines) { if (/^\s*#\s*(if|elif|undef)/.test(l)) for (const [w] of l.matchAll(/\w+/g)) if (set.has(w)) odd.push(`${name}: ${l.trim()}`); if (l.includes('##')) odd.push(`${name}: ${l.trim()}`); if (/^\s*#\s*define/.test(l) && !/uList\[/.test(l)) { const m = /define\s+(\w+)(\([^)]*\))?/.exec(l); for (const [w] of (m?.[0] ?? '').matchAll(/\w+/g)) if (set.has(w)) odd.push(`${name}: ${l.trim()}`); } }
    for (const w of set) if (new RegExp(`\\b(?:float|vec[234]|mat[234]|int|bool|uint)\\s+(?:\\w+\\s*(?:=[^;,()]*)?,\\s*)*${w}\\b`).test(x)) odd.push(`${name}: ${w} is also a name of its own`); for (const m of x.matchAll(/uList\[(\d+)\]/g)) if (+m[1] >= +(sizes[0]?.[2] ?? 0) + (/uniform highp vec4 $/.test(x.slice(Math.max(0, m.index - 30), m.index)) ? 1 : 0)) { odd.push(`${name}: past the end of the list`); break; } } }
let reloads = 0; const { doc } = openPage('http://localhost/index.html?nosw=1', {}); try { globalThis.location.reload = () => { reloads++; }; } catch { /* its own */ }
await startGame(); const g = () => globalThis.__game, run = async (n, done) => { for (let i = 0; i < n; i++) { await frame(); if (done?.()) return true; } return false; };
await run(3000, () => doc.body.classList.contains('ready')); await run(1200, () => g()?.warm); await run(400); g().begin({ mode: 'free' }); await run(500); g().end(); await run(120); g().hangar.open?.({ snap: true }); await run(300);
const L = g().words.list; ok(`${short} shaders were built in their short text, nothing in them amiss`, short > 100 && !odd.length, odd.slice(0, 6).join('\n   '));
ok(`every ninth refused: ${L.back} built again as they were, none lost, no error written down`, L.back >= Math.floor(short / REFUSE) - 2 && L.back > 8 && !L.lost && !errors.length, errors.slice(0, 3).join(' | ')); ok('the word says how many', g().net.say().includes(`${L.back} of`), g().net.say());
ok('no fresh start for that', !reloads); ok('the net asked the chip a few times, no more', g().net.asks >= 4 && g().net.asks <= 8, g().net.asks); ok('and no sum was judged where nothing is drawn', g().net.proved === 'no answer' && !g().net.mark.full, g().net.proved);
console.log(bad ? `${bad} wrong` : 'all right'); process.exit(bad ? 1 : 0);
