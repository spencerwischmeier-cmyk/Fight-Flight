// Fight Flight's service worker: keeps a copy of the game on the device, so it opens quickly and plays with no signal.
//
// The game's own pages and code are fetched fresh whenever there is a connection (so an update shows up straight
// away) and come from the saved copy when there is not. Sound, icons, fonts and the 3D library change rarely, so
// those come from the saved copy first. (lib/ holds the library, with its version in the folder's name.)
const VERSION = 'ff-2';                // change this when sound files or icons are replaced, so the old copies are dropped
const CODE = `${VERSION}-code`, KEPT = `${VERSION}-kept`;
const here = new URL('./', self.location).href;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const name of await caches.keys()) if (!name.startsWith(VERSION + '-')) await caches.delete(name);
  await self.clients.claim();
})()));

const mine = url => url.startsWith(here);
const rarelyChanges = url => !mine(url) || /\/(audio|icons|lib|art)\//.test(url.slice(here.length - 1));

async function keep(url) {
  const cache = await caches.open(rarelyChanges(url) ? KEPT : CODE);
  if (await cache.match(url)) return;          // code is refreshed as it is fetched; see below
  let res;
  // (force-cache: the browser's own copy will do. The page has only just fetched its scripts, and they were sent twice)
  try { res = await fetch(url, mine(url) ? { mode: 'same-origin', credentials: 'same-origin', cache: 'force-cache' } : { mode: 'cors', credentials: 'omit', cache: 'force-cache' }); }
  catch (e) { if (mine(url)) throw e; res = await fetch(url, { mode: 'no-cors', credentials: 'omit' }); }      // a style sheet from another site
  if (res.ok || res.type === 'opaque') await cache.put(url, res);
}

// The page lists everything it uses once it is up; fetch and keep whatever is not saved yet.
self.addEventListener('message', e => {
  if (e.data?.type !== 'keep') return;
  e.waitUntil((async () => {
    let kept = 0, failed = 0;
    const list = [...new Set(e.data.urls)].filter(u => /^https?:/.test(u));
    let i = 0;
    // (`few`: two at a time, for the long list of sounds, so whatever the player does next is not kept waiting)
    const worker = async () => { while (i < list.length) { const u = list[i++]; try { await keep(u); kept++; } catch (err) { failed++; } } };
    await Promise.all(e.data.few ? [worker(), worker()] : [worker(), worker(), worker(), worker()]);
    e.source?.postMessage({ type: 'kept', kept, failed, few: !!e.data.few });
  })());
});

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
    const cache = await caches.open(CODE);
    try {
      const res = await fetch(req);
      if (res.ok) e.waitUntil(cache.put(req.mode === 'navigate' ? here : url, res.clone()).catch(() => {}));
      return res;
    } catch (err) {
      const saved = await cache.match(req.mode === 'navigate' ? here : url) ?? await cache.match(url, { ignoreSearch: true });
      if (saved) return saved;
      throw err;
    }
  })());
});
