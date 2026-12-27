// The service worker (sw.js) in plain Node, with a stand-in store and network: what it keeps and where, that a list of
// sounds comes two at a time, that music not yet saved is passed through and fetched once, and that everything is
// answered from the saved copy with no connection.
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
let fails = 0; const check = (name, ok, more = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, more); };
const base = 'https://game.example/', on = {}, stores = new Map(), asked = []; let online = true, busy = 0, most = 0, files = null;
const url = r => (typeof r === 'string' ? r : r.url);
class Store { constructor() { this.m = new Map(); } async match(r, o) { const u = url(r), bare = x => x.split('?')[0]; return (o?.ignoreSearch ? this.m.get([...this.m.keys()].find(k => bare(k) === bare(u))) : this.m.get(u))?.clone(); } async put(r, res) { this.m.set(url(r), res); } async delete(r) { return this.m.delete(url(r)); } async keys() { return [...this.m.keys()].map(url => ({ url })); } }
const caches = { open: async n => { if (!stores.has(n)) stores.set(n, new Store()); return stores.get(n); }, keys: async () => [...stores.keys()], delete: async n => stores.delete(n) };
const net = { go: null }, fetch = r => net.go(r); net.go = async r => { const u = url(r); if (!online) throw new Error('no connection'); asked.push(u); most = Math.max(most, ++busy); await new Promise(f => setTimeout(f, 3)); busy--; return new Response(files?.get(u) ?? '0123456789 ' + u, { status: 200 }); };
const self = { location: base + 'sw.js', addEventListener: (k, f) => { on[k] = f; }, skipWaiting() {}, clients: { claim: async () => {} } };
vm.runInNewContext(fs.readFileSync(path.resolve(import.meta.dirname, '../sw.js'), 'utf8'), { self, caches, fetch, URL, Response, Set, Map, Promise, Number, Math, String, console, crypto, Uint8Array, setTimeout: (f, ms) => setTimeout(f, ms / 100) });
const wait = async f => { const l = []; f({ waitUntil: p => l.push(p) }); for (const p of l) await p; };
const say = data => wait(e => on.message(Object.assign(e, { data, source: null })));
const ask = async (u, headers = {}, mode = 'cors') => { let r; const l = [], req = { url: u, method: 'GET', mode, headers: new Headers(headers) }; on.fetch({ request: req, respondWith: p => { r = p; }, waitUntil: p => l.push(p) }); const res = await r; await Promise.all(l); return res; };
await say({ type: 'keep', urls: [base, base + 'src/main.js', base + 'lib/three-0.187.0/three.core.js', base + 'icons/icon-192.png'] });
const code = stores.get('ff-2-code-2'), kept = stores.get('ff-2-kept');
check('the page and scripts go with the code, the library and icons with what rarely changes', code.m.has(base) && code.m.has(base + 'src/main.js') && kept.m.has(base + 'lib/three-0.187.0/three.core.js') && kept.m.has(base + 'icons/icon-192.png') && kept.m.size === 2);
most = 0; const list = Array.from({ length: 12 }, (_, i) => `${base}audio/sfx/a${i}.mp3`); await say({ type: 'keep', few: true, urls: list });
check('a long list of sounds comes two at a time, and all of it', most === 2 && list.every(u => kept.m.has(u)), `${most} at once`);
asked.length = 0; await say({ type: 'keep', few: true, urls: list }); check('what is saved is not fetched again', asked.length === 0);
const song = base + 'audio/music/one.mp3'; asked.length = 0; await ask(song, { range: 'bytes=0-1' });
check('music not saved yet is passed through, and fetched once', asked.length === 1 && !kept.m.has(song));
await say({ type: 'keep', few: true, urls: [song] }); online = false;
const part = await ask(song, { range: 'bytes=2-5' }); check('saved music is cut to the slice asked for, with no connection', part.status === 206 && await part.text() === '2345' && part.headers.get('content-range').startsWith('bytes 2-5/'));
check('with no connection the page, a script and the library come from the saved copy', (await Promise.all([ask(base + '?x=1', {}, 'navigate'), ask(base + 'src/main.js'), ask(base + 'lib/three-0.187.0/three.core.js')])).every(r => r.status === 200));
const other = await ask(base + 'audio/music/fight-never.mp3', { range: 'bytes=0-3' }).catch(() => null);
check('a track never kept, with no connection: nothing of its sort is kept either, so it stays silent', other === null);
online = true; await say({ type: 'keep', few: true, urls: ['fight-a', 'title-b', 'sting-win'].map(f => `${base}audio/music/${f}.mp3`) }); online = false;
const text = async f => (await ask(`${base}audio/music/${f}.mp3`, { range: 'bytes=0-' })).text();
check('...and with some kept another of its kind plays, or one as loud', /fight-a/.test(await text('fight-never')) && /fight-a/.test(await text('boss-x')) && /title-b|one/.test(await text('hangar-y')));
// ---- scripts whose addresses say what is in them (tools/preload.mjs)
{
  const { createHash } = await import('node:crypto'), h = s => createHash('sha256').update(s).digest('hex').slice(0, 10), at = (f, s) => `${base}src/${f}.js?h=${h(s)}`;
  const page = (a, b) => `<script type="importmap">{"imports":{"./src/a.js":"./src/a.js?h=${h(a)}",\n"./src/b.js":"./src/b.js?h=${h(b)}"}}</script><link rel="modulepreload" href="src/main.js"><link rel="modulepreload" href="${at('a', a).slice(base.length)}"><link rel="modulepreload" href="${at('b', b).slice(base.length)}">`;
  const serve = (a, b) => { files = new Map([[base, page(a, b)], [base + 'src/main.js', 'main ' + a], [at('a', a), a], [at('b', b), b]]); }, text = async (...x) => (await ask(...x)).text(), code = stores.get('ff-2-code-2');
  const start = async (a, b) => { asked.length = 0; const p = await text(base, {}, 'navigate'); await text(base + 'src/main.js'); const got = [await text(at('a', a)), await text(at('b', b))]; return [p, ...got]; }, keep = (a, b) => say({ type: 'keep', urls: [base, base + 'src/main.js', at('a', a), at('b', b)] });
  online = true; serve('one', 'two'); await start('one', 'two'); await keep('one', 'two'); await start('one', 'two');
  check('the second start asks the network for the page and main.js, and for no other script', asked.length === 2 && asked.every(u => u === base || u === base + 'src/main.js'), asked.join(' '));
  serve('one', 'three'); files.set(base + 'src/main.js', 'main one b'); const got = await start('one', 'three'); check('an update fetches the one script that has changed', asked.length === 3 && got[2] === 'three', asked.slice(2).join(' '));
  online = false; check('with the signal gone before all of the update is here, the whole game of before is handed out', (await text(base, {}, 'navigate')) === page('one', 'two') && await text(at('b', 'two')) === 'two' && await text(base + 'src/main.js') === 'main one');
  online = true; await start('one', 'three'); await keep('one', 'three'); check('once it is here the older script goes', !code.m.has(at('b', 'two')) && code.m.has(at('b', 'three')) && [...code.m.keys()].filter(k => /src\/b/.test(k)).length === 1);
  online = false; check('...and that is the game with no signal', (await start('one', 'three')).join() === [page('one', 'three'), 'one', 'three'].join() && await text(base + 'src/main.js') === 'main one b'); online = true;
  files.set(at('b', 'four'), 'not four'); await text(at('b', 'four')); asked.length = 0; await text(at('b', 'four')); check('a script that is not what its address says is asked for every time', asked.length === 1 && !code.m.has(at('b', 'four')));
  // a signal so weak that nothing comes
  serve('five', 'six'); const slow = files; let let_go; files = { get: () => undefined }; const real = files; const held = new Promise(r => { let_go = r; }); const wasFetch = net.go; net.go = async r => { await held; files = slow; return wasFetch(r); };
  const t = Date.now(); let r; const l = []; on.fetch({ request: { url: base, method: 'GET', mode: 'navigate', headers: new Headers() }, respondWith: p => { r = p; }, waitUntil: p => l.push(p) });
  check('a signal that brings nothing: the saved page after three and a half seconds, and its main.js', await (await r).text() === page('one', 'three') && Date.now() - t < 1000); net.go = wasFetch; asked.length = 0; check('...without asking for that', await text(base + 'src/main.js') === 'main one b' && !asked.length);
  let_go(); await Promise.all(l); await keep('one', 'three'); online = false; check('the page that came too late waits until its scripts have come', (await text(base, {}, 'navigate')) === page('one', 'three'));
}
console.log(fails ? `${fails} checks FAILED` : 'all checks passed'); process.exit(fails ? 1 : 0);
