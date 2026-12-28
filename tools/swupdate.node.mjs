// A player who has one version of the game kept on his phone gets the next one: with the real joined files of both (game/, index.html, sw.js), a stand-in store and network, in plain Node, a second.
// No signal, the signal gone half way, one file that does not come, a page still open in a flight while the new version goes live; and that every script a joined file asks for is one the page names.
//   node tools/swupdate.node.mjs [the version he has: a commit, origin/main] [the new one: a commit or a folder, this one]      (after `node tools/preload.mjs join`, before going live)
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
const root = path.resolve(import.meta.dirname, '..'), base = 'https://game.example/', big = { cwd: root, maxBuffer: 1 << 27, stdio: ['ignore', 'pipe', 'ignore'] };
let fails = 0; const check = (name, ok, more = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, more); };
const at = where => (fs.existsSync(path.resolve(root, where)) ? f => fs.readFileSync(path.resolve(root, where, f), 'utf8') : f => execFileSync('git', ['show', `${where}:${f}`], big).toString('utf8'));
function version(where) {
  const get = at(where), page = get('index.html'), J = JSON.parse(/window\.__joined = (\{[\s\S]*?\});<\/script>/.exec(page)?.[1] ?? 'null'); if (!J) throw new Error(where + ': no joined files named in its page');
  const files = new Map([[base, page]]); for (const [f] of J.files) files.set(`${base}game/${f}`, get('game/' + f)); return { where, page, sw: get('sw.js'), names: J.files.map(f => f[0]), first: J.files.filter(f => f[2]).map(f => f[0]), files, J };
}
const A = version(process.argv[2] ?? 'origin/main'), B = version(process.argv[3] ?? '.');
console.log(`he has ${A.where} (${A.J.main}), the new one is ${B.where} (${B.J.main}): ${B.names.filter(n => !A.names.includes(n)).length} of ${B.names.length} files are new, ${Math.round(B.names.filter(n => !A.names.includes(n)).reduce((s, n) => s + B.files.get(`${base}game/${n}`).length, 0) / 1024)} KB unpacked`);
for (const V of new Set([A, B])) {
  const lost = [], half = []; for (const n of V.names) { const t = V.files.get(`${base}game/${n}`); if (!t.trimEnd().endsWith('/*whole*/')) half.push(n); for (const m of t.matchAll(/(?:from|import)\s*\(?\s*["']\.\/([\w.-]+\.js)["']/g)) if (!V.names.includes(m[1])) lost.push(`${n} asks for ${m[1]}`); }
  check(`${V.where}: every joined file whole, and all they ask for named by the page`, !lost.length && !half.length, [...half, ...lost].slice(0, 4).join('; '));
}
// ---- the store, the network, the worker
const stores = new Map(), url = r => (typeof r === 'string' ? r : r.url); let server = A, online = true, gone = new Set(), asked = [], left = Infinity;
class Store { constructor() { this.m = new Map(); } async match(r) { return this.m.get(url(r))?.clone(); } async put(r, x) { this.m.set(url(r), x); } async delete(r) { return this.m.delete(url(r)); } async keys() { return [...this.m.keys()].map(u => ({ url: u })); } }
const caches = { open: async n => { if (!stores.has(n)) stores.set(n, new Store()); return stores.get(n); }, keys: async () => [...stores.keys()], delete: async n => stores.delete(n), has: async n => stores.has(n) };
const fetch = async r => { const u = url(r); if (!online || left-- <= 0) throw new TypeError('Load failed'); asked.push(u); const t = gone.has(u) ? undefined : server.files.get(u); return t === undefined ? new Response('not found', { status: 404, headers: { 'Content-Type': 'text/plain' } }) : new Response(t, { status: 200, headers: { 'Content-Type': /\.js$/.test(u) ? 'text/javascript; charset=utf-8' : 'text/html' } }); };
const worker = async code => { const on = {}, self = { location: base + 'sw.js', addEventListener: (k, f) => { on[k] = f; }, skipWaiting() {}, clients: { claim: async () => {} } };      // (a new worker takes over at once: skipWaiting)
  vm.runInNewContext(code, { self, caches, fetch, URL, Response, Set, Map, Promise, Number, Math, String, console, setTimeout, clearTimeout, Object, Array, Uint8Array, crypto, TextEncoder, Headers }); const l = []; on.activate?.({ waitUntil: p => l.push(p) }); await Promise.all(l); return on; };
let on = await worker(A.sw);
const ask = async (u, mode = 'cors') => { let r; const l = []; on.fetch({ request: { url: u, method: 'GET', mode, headers: new Headers() }, respondWith: p => { r = p; }, waitUntil: p => l.push(p) }); const res = await (r ?? fetch(u)); const t = res.ok ? await res.text() : null; await Promise.allSettled(l); return t; };
const say = async V => { const l = []; on.message({ data: { type: 'keep', urls: [base, ...V.names.map(n => `${base}game/${n}`)] }, source: null, waitUntil: p => l.push(p) }); await Promise.all(l); };
const open = async () => { asked = []; const page = await ask(base, 'navigate').catch(() => null), V = [A, B].find(v => v.page === page); if (!V) return { V: null }; const bad = []; for (const n of V.names) if (await ask(`${base}game/${n}`).catch(() => null) !== V.files.get(`${base}game/${n}`)) bad.push(n); return { V, bad }; };
const begins = async V => { const page = await ask(base, 'navigate'); for (const n of V.first) await ask(`${base}game/${n}`); return page === V.page; };      // (what the title waits for; the rest is still on its way)
const whole = (o, V) => o.V === V && !o.bad.length, joinedKept = async () => [...stores.entries()].flatMap(([k, s]) => (/code-3/.test(k) ? [...s.m.keys()] : [])).filter(u => /\/game\//.test(u)).map(u => u.split('/').pop());

// he has the old one
await begins(A); await say(A); online = false; check('he has the old one, and it plays with no signal', whole(await open(), A)); online = true;
// the new one goes live while he is in a flight of the old
server = B; on = await worker(B.sw); const still = []; for (const n of A.names) if (await ask(`${base}game/${n}`) !== A.files.get(`${base}game/${n}`)) still.push(n);
check('a flight of the old one goes on as the new one goes live: every file of it can still be had', !still.length, still.join(' '));
online = false; check('...and with no signal the old one, whole', whole(await open(), A)); online = true;
// the signal goes in the middle of the update, at every fifth file
let bad = []; const fresh = B.names.filter(n => !A.names.includes(n)); for (let k = 1; k < fresh.length; k += 5) { const was = new Map([...stores].map(([n, s]) => [n, new Map(s.m)])); left = k; await ask(base, 'navigate').catch(() => {}); for (const n of B.first) await ask(`${base}game/${n}`).catch(() => {}); await say(B); left = Infinity; online = false; const o = await open(); online = true; if (!whole(o, A) && !whole(o, B)) bad.push(k); for (const [n, m] of was) { stores.set(n, new Store()); stores.get(n).m = m; } on = await worker(B.sw); }
check('the signal gone in the middle of the update, wherever: one whole version, never two halves', !bad.length, bad.length ? 'after ' + bad.join(', ') : `${Math.ceil((fresh.length - 1) / 5)} places tried`);
// one file does not come
if (fresh.length) { gone = new Set([`${base}game/${fresh.at(-1)}`]); await begins(B); await say(B); online = false; check('one of the new files is not to be had: the old one stays, whole', whole(await open(), A)); online = true; gone = new Set(); }
// and all of it
check('the start that finds it plays what is here, without waiting', !await begins(B)); await say(B); check('the next one is the new one', await begins(B)); online = false; check('all of it here: the new one plays with no signal', whole(await open(), B)); online = true;
asked = []; await open(); check('the start after that asks the network for the page alone', asked.length === 1 && asked[0] === base, `${asked.length} asked`);
{ const k = await joinedKept(), names = new Set([...A.names, ...B.names]); check('kept: this version and the one before it (somebody may have it open), nothing else', k.every(n => names.has(n)) && B.names.every(n => k.includes(n)), `${k.length} files`); }
// the one after that: what was thrown away
{ const C = { ...B, page: B.page.replace(B.J.main, 'main-ZZZZZZZZ.js').replaceAll(B.J.main, 'main-ZZZZZZZZ.js'), names: B.names.map(n => (n === B.J.main ? 'main-ZZZZZZZZ.js' : n)), first: B.first.map(n => (n === B.J.main ? 'main-ZZZZZZZZ.js' : n)), files: new Map(B.files) }; C.files.set(base, C.page); C.files.set(`${base}game/main-ZZZZZZZZ.js`, B.files.get(`${base}game/${B.J.main}`));
  server = C; await begins(C); await say(C); const k = await joinedKept(), old = A.names.filter(n => !B.names.includes(n)); check('at the next version the files of the one before the last are thrown away', !k.some(n => old.includes(n)) && k.includes('main-ZZZZZZZZ.js') && k.includes(B.J.main), `${old.length} gone, ${k.length} kept`); }
console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0);
