// The service worker (sw.js) in plain Node, with a stand-in store and network: what it keeps and where, that a list of
// sounds comes two at a time, that music not yet saved is passed through and fetched once, and that everything is
// answered from the saved copy with no connection.
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
let fails = 0; const check = (name, ok, more = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, more); };
const base = 'https://game.example/', on = {}, stores = new Map(), asked = []; let online = true, busy = 0, most = 0;
const url = r => (typeof r === 'string' ? r : r.url);
class Store { constructor() { this.m = new Map(); } async match(r, o) { let u = url(r); if (o?.ignoreSearch) u = u.split('?')[0]; return this.m.get(u)?.clone(); } async put(r, res) { this.m.set(url(r), res); } async keys() { return [...this.m.keys()].map(url => ({ url })); } }
const caches = { open: async n => { if (!stores.has(n)) stores.set(n, new Store()); return stores.get(n); }, keys: async () => [...stores.keys()], delete: async n => stores.delete(n) };
const fetch = async r => { const u = url(r); if (!online) throw new Error('no connection'); asked.push(u); most = Math.max(most, ++busy); await new Promise(f => setTimeout(f, 3)); busy--; return new Response('0123456789 ' + u, { status: 200 }); };
const self = { location: base + 'sw.js', addEventListener: (k, f) => { on[k] = f; }, skipWaiting() {}, clients: { claim: async () => {} } };
vm.runInNewContext(fs.readFileSync(path.resolve(import.meta.dirname, '../sw.js'), 'utf8'), { self, caches, fetch, URL, Response, Set, Promise, Number, Math, String, console });
const wait = async f => { const l = []; f({ waitUntil: p => l.push(p) }); for (const p of l) await p; };
const say = data => wait(e => on.message(Object.assign(e, { data, source: null })));
const ask = async (u, headers = {}, mode = 'cors') => { let r; const l = [], req = { url: u, method: 'GET', mode, headers: new Headers(headers) }; on.fetch({ request: req, respondWith: p => { r = p; }, waitUntil: p => l.push(p) }); const res = await r; await Promise.all(l); return res; };
await say({ type: 'keep', urls: [base, base + 'src/main.js', base + 'lib/three-0.187.0/three.core.js', base + 'icons/icon-192.png'] });
const code = stores.get('ff-2-code'), kept = stores.get('ff-2-kept');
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
console.log(fails ? `${fails} checks FAILED` : 'all checks passed'); process.exit(fails ? 1 : 0);
