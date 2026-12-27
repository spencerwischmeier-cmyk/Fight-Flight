// Fight Flight's service worker: keeps a copy of the game on the device, so it opens quickly and plays with no signal.
//
// The page itself is fetched fresh whenever there is a connection (so an update shows up straight away) and comes from the
// saved copy when there is none, or when three and a half seconds have brought nothing. Its scripts have addresses that say what is
// in them (?h=..., tools/preload.mjs): one that is saved under its address is the right one for ever and is handed out at once,
// and an update fetches only what has changed. Until round 20 all 279 were asked about at every start, and a weak signal held the game up for as long
// as it liked. Sound, icons, fonts and the 3D library change rarely, so those come from the saved copy first too.
// (lib/ holds the library, with its version in the folder's name.)
const VERSION = 'ff-2';                // change this when sound files or icons are replaced, so the old copies are dropped
const CODE = `${VERSION}-code-2`, KEPT = `${VERSION}-kept`, BEFORE = `${VERSION}-code`;      // (BEFORE: what the worker of before round 20 kept, without looking whether it was what its address says; it goes once a whole game is here)
const here = new URL('./', self.location).href;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const name of await caches.keys()) if (!name.startsWith(VERSION + '-')) await caches.delete(name);
  await self.clients.claim();
})()));

const mine = url => url.startsWith(here);
// A script under an address that says what is in it, and whether that is what came: only then is it kept under that address. (If the
// addresses were not written again after a change, or an old copy came from somewhere on the way, it is asked for afresh next time, as a plain one is.)
const stamp = url => (mine(url) ? /[?&]h=([0-9a-f]{10})$/.exec(url)?.[1] ?? null : null);
const plain = url => url.replace(/\?.*$/, '');
async function keepStamped(cache, url, res) {
  const body = await res.arrayBuffer(), sum = await crypto.subtle.digest('SHA-256', body);
  const right = [...new Uint8Array(sum, 0, 5)].map(b => b.toString(16).padStart(2, '0')).join('') === stamp(url);
  await cache.put(right ? url : plain(url), new Response(body, { status: 200, headers: { 'Content-Type': res.headers.get('Content-Type') || 'text/javascript' } }));
  return right;
}
// What has come under a plain address (the page, main.js) waits beside the saved one until everything the page lists is saved as well: with no signal, last week's whole game is better than half of today's.
const coming = url => (url.includes('?') ? url : url + '?coming');
const later = (ms, v) => new Promise(r => setTimeout(r, ms, v));
// (TRUST false: every script is asked about at every start, as before round 20)
const TRUST = true;
let opened = null; const codeCache = () => (opened ??= caches.open(CODE));      // (opened once: it is asked for some 280 times in the first second)
let fromSaved = false;                 // was the page last handed out from the saved copy? Then its plain scripts are too

const rarelyChanges = url => !mine(url) || /\/(audio|icons|lib|art)\//.test(url.slice(here.length - 1));

async function keep(url) {
  const cache = await caches.open(rarelyChanges(url) ? KEPT : CODE);
  if (url === here) return;                    // (the page: settled below)
  if (await cache.match(url)) return;          // code is refreshed as it is fetched; see below
  let res;
  // (force-cache: the browser's own copy will do. The page has only just fetched its scripts, and they were sent twice)
  try { res = await fetch(url, mine(url) ? { mode: 'same-origin', credentials: 'same-origin', cache: 'force-cache' } : { mode: 'cors', credentials: 'omit', cache: 'force-cache' }); }
  catch (e) { if (mine(url)) throw e; res = await fetch(url, { mode: 'no-cors', credentials: 'omit' }); }      // a style sheet from another site
  if (res.ok && stamp(url)) await keepStamped(cache, url, res);
  else if (res.ok || res.type === 'opaque') await cache.put(url, res);
}

// The page lists everything it uses once it is up; fetch and keep whatever is not saved yet.
self.addEventListener('message', e => {
  if (e.data?.type !== 'keep') return;
  e.waitUntil((async () => {
    let kept = 0, failed = 0, code = 0;
    const list = [...new Set(e.data.urls)].filter(u => /^https?:/.test(u));
    let i = 0;
    // (`few`: two at a time, for the long list of sounds, so whatever the player does next is not kept waiting)
    const worker = async () => { while (i < list.length) { const u = list[i++]; try { await keep(u); kept++; } catch (err) { failed++; if (!rarelyChanges(u)) code++; } } };
    await Promise.all(e.data.few ? [worker(), worker()] : [worker(), worker(), worker(), worker()]);
    if (list.includes(here) && !code) await settle(list).catch(() => {});
    e.source?.postMessage({ type: 'kept', kept, failed, few: !!e.data.few });
  })());
});

// All of a page's list is here: that page is the saved one now, and scripts of older ones go.
async function settle(list) {
  const cache = await caches.open(CODE), page = await cache.match(coming(here));
  // (a page that came too late to be shown lists scripts that nobody has fetched yet: it waits until it has been shown)
  const lists = page ? [...(await page.clone().text()).matchAll(/<link rel="modulepreload" href="(src\/[^"]+\?h=[^"]+)"/g)].map(m => new URL(m[1], here).href) : [];
  if (page && lists.every(u => list.includes(u))) for (const r of await cache.keys()) if (r.url.endsWith('?coming')) { const res = await cache.match(r); if (res) await cache.put(plain(r.url), res); await cache.delete(r); }
  if (!page && !await cache.match(here)) { const res = await fetch(here, { cache: 'no-cache' }); if (res.ok) await cache.put(here, res); }
  // (what the saved page can ask for: every address in its import map, also of what nobody has wanted yet)
  const now = new Map([...((await (await cache.match(here))?.text()) ?? '').matchAll(/"\.\/(src\/[^"?]+)(\?h=[^"]+)"/g)].map(m => [new URL(m[1], here).href, new URL(m[1] + m[2], here).href]));
  for (const r of await cache.keys()) { const u = r.url, n = now.get(plain(u)); if (stamp(u) ? now.size && u !== n : n && await cache.match(n)) await cache.delete(r); }
  if (await cache.match(here)) await caches.delete(BEFORE);
}

// A track that was never kept, and no connection: another one that was, of its own kind if there is one (their names begin with it:
// fight-, title-, storm-), else the same track every time, so that all the slices of one song come from one file.
const LOUD = /^(fight|boss|duel|storm|low|north)-/;
async function stand(cache, url) {
  const name = u => u.slice(u.lastIndexOf('/') + 1), kind = name(url).split('-')[0] + '-', loud = LOUD.test(name(url));
  const have = (await cache.keys()).map(r => r.url).filter(u => /\/audio\/music\/(?!sting-)/.test(u));
  const pick = have.find(u => name(u).startsWith(kind)) ?? have.find(u => LOUD.test(name(u)) === loud) ?? null;
  return pick && cache.match(pick);
}

// Music plays from an audio element, which asks for the file a slice at a time. Cut the slice from the saved copy.
async function slice(request, saved) {
  const m = /bytes=(\d*)-(\d*)/.exec(request.headers.get('range') || '');
  const body = await saved.arrayBuffer(), size = body.byteLength;
  if (!m) return new Response(body, { status: 200, headers: saved.headers });
  let start = m[1] === '' ? Math.max(0, size - Number(m[2])) : Number(m[1]);
  let end = m[1] === '' || m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1);
  if (start >= size || start > end) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  return new Response(body.slice(start, end + 1), {
    status: 206, statusText: 'Partial Content',
    headers: { 'Content-Type': saved.headers.get('Content-Type') || 'audio/mpeg', 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes' },
  });
}

self.addEventListener('fetch', e => {
  const req = e.request, url = req.url.split('#')[0];
  if (req.method !== 'GET' || !/^https?:/.test(url)) return;
  if (rarelyChanges(url)) {
    e.respondWith((async () => {
      const cache = await caches.open(KEPT), saved = await cache.match(url);
      if (saved) return req.headers.has('range') ? slice(req, saved) : saved;
      // (music not saved yet: pass the slice through. The whole file is not fetched beside it, which doubled the first
      // flight's downloads: the page asks for the music to be kept once a flight is over, see saveEverything in main.js)
      if (/\/audio\/music\/(?!sting-)/.test(url)) {
        try { return await fetch(req); } catch (err) { const other = await stand(cache, url); if (other) return slice(req, other); throw err; }
      }
      if (req.headers.has('range')) return fetch(req);
      const res = await fetch(req);
      if (res.ok || res.type === 'opaque') e.waitUntil(cache.put(url, res.clone()).catch(() => {}));
      return res;
    })());
    return;
  }
  e.respondWith((async () => {
    const cache = await codeCache(), page = req.mode === 'navigate', sum = !page && stamp(url);
    if (sum && TRUST) { const saved = await cache.match(url); if (saved) return saved; }
    if (!page && !sum && fromSaved) { const saved = await cache.match(url); if (saved) return saved; }
    try {
      const asked = fetch(req).then(res => {
        if (res.ok) { const copy = res.clone(); e.waitUntil((sum ? keepStamped(cache, url, copy) : cache.put(coming(page ? here : url), copy)).catch(() => {})); }
        return res;
      });
      if (page) {
        e.waitUntil(asked.then(() => {}, () => {}));                // (one that comes too late to be shown is kept for the next start)
        const saved = await cache.match(here);
        const res = saved ? await Promise.race([asked, later(3500, null)]) : await asked;
        fromSaved = !res; return res ?? saved;
      }
      return await asked;
    } catch (err) {
      if (page) fromSaved = true;
      const saved = await cache.match(page ? here : url) ?? await cache.match(plain(url), { ignoreSearch: true }) ?? await (await caches.open(BEFORE)).match(page ? here : plain(url), { ignoreSearch: true });
      if (saved) return saved;
      throw err;
    }
  })());
});
