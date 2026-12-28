// Which scripts the page starts (index.html, in the head and at the end): the page's own small scripts run in plain Node with a stand-in page. The joined files for a player, the sources on the machine the
// game is made on and with ?src=1; and when a joined file is missing or does not run, the sources instead, once.
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { joinedOf } from './join.mjs';
import { sources } from './preload.mjs';
const root = path.resolve(import.meta.dirname, '..'), html = fs.readFileSync(path.join(root, 'index.html'), 'utf8'), own = joinedOf(html), J = own ?? { from: '', main: 'main-AAAAAAAA.js', files: [['main-AAAAAAAA.js', 17, 1], ['chunk-BBBBBBBB.js', 178, 1], ['flight-CCCCCCCC.js', 700, 2], ['qm88-DDDDDDDD.js', 9, 0]], at: { 'aircraft/qm88.js': 'qm88-DDDDDDDD.js' } }; let fails = 0;      // (a page whose joined files are out of date names none: then made-up ones)
const check = (name, ok, more = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, more); };
const head = [...html.slice(0, html.indexOf('<style>')).matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]), begin = /<script id="begin">([\s\S]*?)<\/script>/.exec(html)[1];
if (!own) head[0] = `window.__joined = ${JSON.stringify(J)};`;
check('the page has its two scripts in the head', head.length === 2 && head[0].startsWith('window.__joined'), `${head.length}`);
function open(address, { signal = true, jet = null, joined = true, worker = null, more = {} } = {}) {
  const url = new URL(address), on = {}, written = [], went = [], cls = new Set(), status = { classList: { add() {} } }, w = { URL, URLSearchParams, JSON, Date, performance: { setResourceTimingBufferSize() {} }, console: { warn() {} }, localStorage: jet ? { 'sft-pilot': JSON.stringify({ selected: { jet } }) } : {},
    location: Object.assign(url, { replace: u => went.push(u), reload: () => went.push('again') }), addEventListener: (k, f) => { (on[k] ??= []).push(f); }, fetch: async u => { if (!signal) throw new Error('no signal'); return { ok: true, u }; },
    document: { write: t => written.push(t), body: { classList: { contains: c => cls.has(c) }, append: e => { w.began = e; } }, createElement: () => ({}), getElementById: () => status } };
  Object.assign(w, more); if (worker) w.navigator = { serviceWorker: worker };
  w.window = w; vm.createContext(w); for (const s of joined ? head : ['window.__joined = null;', head[1]]) vm.runInContext(s, w);
  if (written.join().includes('src/sources.js')) vm.runInContext(fs.readFileSync(path.join(root, 'src/sources.js'), 'utf8'), w);
  vm.runInContext(begin, w);
  return { w, went, status, cls, tell: (k, e) => { for (const f of on[k] ?? []) f(e); }, links: [...written.join('').matchAll(/<link rel="modulepreload" href="([^"]+)" data-kb="\d+"/g)].map(m => m[1]), text: written.join('') };
}
const live = 'https://game.example/', soon = J.files.filter(f => f[2]).map(f => 'game/' + f[0]), later = () => new Promise(r => setTimeout(r, 20));
// the page came from the phone at once and a newer one is whole (sw.js): it begins again with it, once, and only while the still picture stands
{ const begins = ({ at = 900, up = false, last = 0, tapped = false } = {}) => { const ears = [], asked = [], store = last ? { 'sft-newer': last } : {}, still = { classList: { contains: c => up && c === 'gone', add() {} } };
    const p = open(live, { worker: { controller: { postMessage: m => asked.push(m.type) }, addEventListener: (k, f) => ears.push(f), startMessages() {} }, more: { sessionStorage: store, performance: { setResourceTimingBufferSize() {}, now: () => at } } });
    p.w.document.getElementById = () => still; p.w.document.body.matches = () => tapped; for (const f of ears) { f({ data: { type: 'kept' } }); f({ data: { type: 'newer' } }); f({ data: { type: 'newer' } }); } return [asked.join(), p.went.length]; };
  check('a page out of the phone asks for a newer one, and begins again with it, once', begins().join() === 'newer?,1', begins().join());
  check('...not once the title stands, nor when it was tapped, nor after four seconds, nor twice in a minute', [{ up: true }, { tapped: true }, { at: 5000 }, { last: Date.now() - 5000 }].every(o => begins(o)[1] === 0)); }
{ const p = open(live); check('a player gets the joined files, all at once', p.w.began.src === 'game/' + J.main && p.w.began.type === 'module' && p.links.join() === soon.join() && !p.text.includes('importmap'), `${p.links.length} of them`); }
{ const p = open(live, { jet: 'qm88' }); check('...and the shape of the aircraft he flies with them', p.links.length === soon.length + 1 && p.links.at(-1) === 'game/' + J.at['aircraft/qm88.js']); }
{ const p = open(live, { jet: 'constructor' }); check('...and nothing odd for one that does not exist', p.links.length === soon.length && !p.text.includes('undefined')); }
for (const [name, at, o] of [['on the machine it is made on', 'http://localhost:8123/index.html?still=1&nosw=1', {}], ['with ?src=1', live + '?src=1', {}], ['and where there are no joined files', live, { joined: false }]]) {
  const p = open(at, o), S = sources(); check(`the sources ${name}`, p.w.began.src === 'src/main.js' && !p.w.began.onerror && p.links.length === S.list.length && p.links[0] === 'src/main.js' && p.links.every(l => fs.existsSync(path.join(root, l.split('?')[0]))) && p.text.indexOf('importmap') < p.text.indexOf('modulepreload') && !/<script[^>]*>[^<]*undefined/.test(p.text)); }
{ const p = open('http://localhost:8123/?joined=1'); check('?joined=1 starts the joined ones there too', p.w.began.src === 'game/' + J.main); }
{ const p = open(live + '?clouds=1'); p.w.began.onerror(); p.w.began.onerror(); await later(); check('a file that does not come: the sources, once, with what the address asked for', p.went.length === 1 && p.went[0] === live + '?clouds=1&src=1', p.went.join(' ')); }
{ const p = open(live); p.tell('error', { filename: live + 'game/chunk-AAAAAAAA.js', message: 'Unexpected token' }); await later(); check('a file that cannot be read: the sources', p.went.join() === live + '?src=1'); check('...and it is told of in the error line', !!p.w.localStorage['sft-fellback']); }
{ const p = open(live); p.tell('error', { filename: 'https://other.example/x.js', message: 'x' }); p.w.__main = true; p.tell('error', { filename: live + 'game/a.js', message: 'x' }); await later(); check('a slip elsewhere, or once the game has begun, changes nothing', !p.went.length); }
{ const p = open(live, { signal: false }); p.w.began.onerror(); await later(); const said = p.status.textContent; p.tell('click', {}); check('no signal: it says so, and a tap tries again', /connection/i.test(said) && p.went.join() === 'again', said); check('...which is no error to tell of later', !p.w.localStorage['sft-fellback']); }
{ const p = open(live); p.cls.add('ready'); const going = await p.w.__sources('late'); await later(); check('once the title is whole nobody is sent away', going === false && !p.went.length); }
{ const p = open(live + '?src=1'); check('the sources never go looking for other sources', !p.w.__sources); }
console.log(fails ? `${fails} checks FAILED` : 'all checks passed'); process.exit(fails ? 1 : 0);
