// The service worker (sw.js) in plain Node, with a stand-in store and network: what it keeps and where, that a list of
// sounds comes two at a time, that music not yet saved is passed through and fetched once, and that everything is
// answered from the saved copy with no connection.
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
let fails = 0; const check = (name, ok, more = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, more); };
const base = 'https://game.example/', on = {}, stores = new Map(), asked = []; let missing = 404, online = true, busy = 0, most = 0, files = null;
const url = r => (typeof r === 'string' ? r : r.url);
class Store { constructor() { this.m = new Map(); } async match(r, o) { const u = url(r), bare = x => x.split('?')[0]; return (o?.ignoreSearch ? this.m.get([...this.m.keys()].find(k => bare(k) === bare(u))) : this.m.get(u))?.clone(); } async put(r, res) { this.m.set(url(r), res); } async delete(r) { return this.m.delete(url(r)); } async keys() { return [...this.m.keys()].map(url => ({ url })); } }
const caches = { open: async n => { if (!stores.has(n)) stores.set(n, new Store()); return stores.get(n); }, keys: async () => [...stores.keys()], delete: async n => stores.delete(n), has: async n => stores.has(n) };
const net = { go: null }, fetch = r => net.go(r); net.go = async r => { const u = url(r); if (!online) throw new Error('no connection'); asked.push(u); most = Math.max(most, ++busy); await new Promise(f => setTimeout(f, 3)); busy--; const got = files ? files.get(u) : undefined; if (files && got === undefined && /\/game\//.test(u)) return new Response('<title>not found</title>', { status: missing, headers: { 'Content-Type': 'text/html' } }); return new Response(got ?? '0123456789 ' + u, { status: 200, headers: { 'Content-Type': u.endsWith('.js') ? 'text/javascript' : 'text/html' } }); };
const self = { location: base + 'sw.js', addEventListener: (k, f) => { on[k] = f; }, skipWaiting() {}, clients: { claim: async () => {} } };
vm.runInNewContext(fs.readFileSync(path.resolve(import.meta.dirname, '../sw.js'), 'utf8'), { self, caches, fetch, URL, Response, Set, Map, Promise, Number, Math, String, console, crypto, Uint8Array, setTimeout: (f, ms) => setTimeout(f, ms / 100) });
const wait = async f => { const l = []; f({ waitUntil: p => l.push(p) }); for (const p of l) await p; };
const say = data => wait(e => on.message(Object.assign(e, { data, source: null })));
const ask = async (u, headers = {}, mode = 'cors') => { let r; const l = [], req = { url: u, method: 'GET', mode, headers: new Headers(headers) }; on.fetch({ request: req, respondWith: p => { r = p; }, waitUntil: p => l.push(p) }); const res = await r; await Promise.all(l); return res; };
await say({ type: 'keep', urls: [base, base + 'manifest.json', base + 'lib/three-0.187.0/three.core.js', base + 'icons/icon-192.png'] });
const code = stores.get('ff-2-code-3'), kept = stores.get('ff-2-kept');
check('the manifest goes with the code, the library and icons with what rarely changes', code.m.has(base + 'manifest.json') && kept.m.has(base + 'lib/three-0.187.0/three.core.js') && kept.m.has(base + 'icons/icon-192.png') && kept.m.size === 2);
most = 0; const list = Array.from({ length: 12 }, (_, i) => `${base}audio/sfx/a${i}.mp3`); await say({ type: 'keep', few: true, urls: list });
check('a long list of sounds comes two at a time, and all of it', most === 2 && list.every(u => kept.m.has(u)), `${most} at once`);
asked.length = 0; await say({ type: 'keep', few: true, urls: list }); check('what is saved is not fetched again', asked.length === 0);
const song = base + 'audio/music/one.mp3'; asked.length = 0; await ask(song, { range: 'bytes=0-1' });
check('music not saved yet is passed through, and fetched once', asked.length === 1 && !kept.m.has(song));
await say({ type: 'keep', few: true, urls: [song] }); online = false;
const part = await ask(song, { range: 'bytes=2-5' }); check('saved music is cut to the slice asked for, with no connection', part.status === 206 && await part.text() === '2345' && part.headers.get('content-range').startsWith('bytes 2-5/'));
check('with no connection the manifest and the library come from the saved copy', (await Promise.all([ask(base + 'manifest.json'), ask(base + 'lib/three-0.187.0/three.core.js')])).every(r => r.status === 200));
const other = await ask(base + 'audio/music/fight-never.mp3', { range: 'bytes=0-3' }).catch(() => null);
check('a track never kept, with no connection: nothing of its sort is kept either, so it stays silent', other === null);
online = true; await say({ type: 'keep', few: true, urls: ['fight-a', 'title-b', 'sting-win'].map(f => `${base}audio/music/${f}.mp3`) }); online = false;
const text = async f => (await ask(`${base}audio/music/${f}.mp3`, { range: 'bytes=0-' })).text();
check('...and with some kept another of its kind plays, or one as loud', /fight-a/.test(await text('fight-never')) && /fight-a/.test(await text('boss-x')) && /title-b|one/.test(await text('hangar-y')));
// ---- the joined files (tools/join.mjs): a page and the files it names, whole or not at all
{
  const END = '/*whole*/\n', page = (...n) => `<html><script>window.__joined = ${JSON.stringify({ main: n[0] + '.js', files: n.map((f, i) => [f + '.js', 9, i ? 2 : 1]), at: {} }).replaceAll('],[', '],\n[')};</script>\n<body>${n.join()}`;
  const at = n => `${base}game/${n}.js`, serve = (...n) => { files = new Map([[base, page(...n)], ...n.map(f => [at(f), f + END])]); }, text = async (...x) => (await ask(...x)).text();
  const start = async (...n) => { asked.length = 0; const p = await text(base, {}, 'navigate'), got = []; for (const f of n) got.push((await text(at(f))).replace(END, '')); return [p, ...got]; }, keep = (...n) => say({ type: 'keep', urls: [base, ...n.map(at)] });
  const is = (got, ...n) => got.join() === [page(...n), ...n].join(), A = 'main-AAAAAAAA', B = 'chunk-BBBBBBBB', B2 = 'chunk-B2B2B2B2', A2 = 'main-A2A2A2A2', L = 'later-LLLLLLLL', A3 = 'main-A3A3A3A3', B3 = 'chunk-B3B3B3B3';
  // somebody who comes from round 20: a page and its scripts in the older store
  const before = await caches.open('ff-2-code-2'); await before.put(base, new Response('the page of round 20')); await before.put(base + 'src/main.js', new Response('its main')); await before.put(base + 'src/a.js?h=0123456789', new Response('its a'));
  online = false; check('from round 20, no signal, nothing new here yet: the whole game of then', await text(base, {}, 'navigate') === 'the page of round 20' && await text(base + 'src/main.js') === 'its main' && await text(base + 'src/a.js?h=0123456789') === 'its a');
  online = true; files = new Map([[base + 'src/a.js?h=0123456789', 'a newer one'], [base + 'src/b.js?h=1234567890', 'b']]); await (async () => { const p = ask(base, {}, 'navigate'); files.set(base, 'x'); await p; })(); await (await caches.open('ff-2-code-3')).delete(base + '?coming');
  check('a page of round 20 still loading as this worker takes over: its own scripts, not newer ones under their names', await text(base + 'src/a.js?h=0123456789') === 'its a' && await text(base + 'src/b.js?h=1234567890') === 'b');
  serve(A, B, L); files.delete(at(L)); check('the new page comes from the network', is([...await start(A, B), L], A, B, L)); await keep(A, B, L);
  check('one of its files is not to be had: what was kept of round 20 stays', stores.has('ff-2-code-2') && !code.m.has(base) && !code.m.has(at(L)));
  online = false; check('...and is what plays with no signal', await text(base, {}, 'navigate') === 'the page of round 20'); online = true;
  serve(A, B, L); await start(A, B); await keep(A, B, L); check('all of it here: it is the kept one, and round 20 goes', code.m.has(base) && code.m.has(at(L)) && !stores.has('ff-2-code-2'));
  await start(A, B, L); check('the second start asks the network for the page and nothing else', asked.length === 1 && asked[0] === base, asked.join(' '));
  online = false; check('and with no signal for nothing at all', is(await start(A, B, L), A, B, L)); online = true;
  // an update: this start plays what is here without waiting, the new one's files come beside it, and whoever asks hears of it once it is whole
  const newer = async () => { let told = 0; await wait(e => on.message(Object.assign(e, { data: { type: 'newer?' }, source: { postMessage: m => { told += m.type === 'newer'; } } }))); return told; };
  check('nothing new: whoever asks hears nothing', await newer() === 0);
  serve(A2, B2, L); files.delete(at(B2)); check('an update goes live: the saved game at once', is(await start(A, B, L), A, B, L) && asked.includes(base) && asked.includes(at(A2)), asked.join(' '));
  check('one of its files is not to be had: nobody is told, the game of before stays whole', await newer() === 0 && is(await start(A, B, L), A, B, L));
  online = false; check('the signal goes before all of the update is here: the whole game of before', is(await start(A, B, L), A, B, L) && await newer() === 0); online = true;
  serve(A2, B2, L); const got = await start(A, B, L); check('...and once it is there, still what is here first, and only the files with another name are fetched', is(got, A, B, L) && asked.filter(u => u !== base).join() === [at(B2)].join(), asked.join(' '));
  check('now whoever asks is told', await newer() === 1);
  check('somebody still on the page of before: a file asked for later is there, from the kept copy, though the server has it no more', await text(at(L)) === L + END && await text(at(B)) === B + END);
  await start(A2, B2); await keep(A2, B2, L); online = false; check('the next start is the update, with no signal too', is(await start(A2, B2, L), A2, B2, L)); online = true;
  check('the files of the page before it stay for whoever still has it open', code.m.has(at(A)) && code.m.has(at(B)));
  serve(A3, B3, L); await start(A2, B2); await start(A3, B3); check('those of the page before that go', !code.m.has(at(A)) && !code.m.has(at(B)) && code.m.has(at(A2)) && code.m.has(at(A3)));
  // what must never be kept
  files.set(at('half-HHHHHHHH'), 'half a fi'); await text(at('half-HHHHHHHH')); check('half a file is not kept', !code.m.has(at('half-HHHHHHHH')));
  missing = 200; await text(at('none-NNNNNNNN')); check('nor a page that says "not found" in a file\'s place', !code.m.has(at('none-NNNNNNNN'))); missing = 404;
  files.set(base + 'src/hud.js?h=1', 'x'); await text(base + 'src/hud.js?h=1'); check('nor the sources', ![...code.m.keys()].some(k => /\/src\//.test(k)));
  files.set(base, 'Down for repairs'); await text(base, {}, 'navigate'); await keep(); online = false; check('nor another page in the game\'s place', is(await start(A3, B3, L), A3, B3, L)); online = true;
  await ask(base + 'docs/page.html', {}, 'navigate').catch(() => {}); check('nor any other page of the place', !(await code.match(base + '?coming').then(r => r?.text()))?.includes('docs'));
  // a signal so weak that nothing comes
  serve(A, B2, L); let let_go; const slow = files; const held = new Promise(r => { let_go = r; }), wasFetch = net.go; net.go = async r => { await held; files = slow; return wasFetch(r); };
  const t = Date.now(); let r; const l = []; on.fetch({ request: { url: base, method: 'GET', mode: 'navigate', headers: new Headers() }, respondWith: p => { r = p; }, waitUntil: p => l.push(p) });
  check('a signal that brings nothing: the saved page and its files at once', await (await r).text() === page(A3, B3, L) && Date.now() - t < 20 && await text(at(A3)) === A3 + END); net.go = wasFetch;
  let_go(); await Promise.all(l); online = false; check('the page that came late, and its files, are there at the next start', is(await start(A, B2, L), A, B2, L)); online = true;
  // a server that answers the page with an error
  const go = net.go; net.go = async r => (url(r) === base ? new Response('oh', { status: 503 }) : go(r)); check('a server in trouble: the kept page', (await text(base, {}, 'navigate')) === page(A, B2, L)); net.go = go;
}
// the page as it is: does the worker read out of it what tools/join.mjs wrote into it?
{ const { page: write, joinedOf } = await import('./join.mjs'), html = fs.readFileSync(path.resolve(import.meta.dirname, '../index.html'), 'utf8'), J = joinedOf(html) ?? { from: 'x', main: 'main-AAAAAAAA.js', files: [['main-AAAAAAAA.js', 1, 1], ['hangar-room-light-B2B2B2B2.js', 2, 0]], at: { 'hangar-room-light.js': 'hangar-room-light-B2B2B2B2.js' } };
  stores.clear(); online = true; files = new Map([[base, write(html, J)], ...J.files.map(([n]) => [`${base}game/${n}`, 'x' + '/*whole*/'])]); const again = {}; vm.runInNewContext(fs.readFileSync(path.resolve(import.meta.dirname, '../sw.js'), 'utf8'), { self: { ...self, addEventListener: (k, f) => { again[k] = f; } }, caches, fetch, URL, Response, Set, Map, Promise, Number, Math, String, console, setTimeout });
  await wait(e => again.message(Object.assign(e, { data: { type: 'keep', urls: [base] }, source: null }))); const c = stores.get('ff-2-code-3'); check('the real page: every file it names is kept, and then the page', J.files.every(([n]) => c.m.has(`${base}game/${n}`)) && c.m.has(base), `${J.files.length} files`); }
console.log(fails ? `${fails} checks FAILED` : 'all checks passed'); process.exit(fails ? 1 : 0);
