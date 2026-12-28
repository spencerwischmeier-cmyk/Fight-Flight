// Fight Flight's service worker: keeps a copy of the game on the device, so it opens quickly and plays with no signal.
//
// The page itself comes from the saved copy at once (round 30: it used to wait for the network, up to three and a half seconds of a
// black picture on a poor line), and the newest one is asked for beside it. If that is another one, its files are fetched right away; the page
// asks for word of it ('newer?', index.html) and begins again with it if it was all here before the title stood, else it is there at the
// next start. With nothing saved yet the network is waited for. Its scripts are a few joined files
// (game/, tools/join.mjs) whose names say what is in them: one that is saved is the right one for ever and is handed out at once,
// and an update fetches only what has another name. A page is saved as the one to play with no signal only once every file it names is here
// too, so half of one version and half of another is never kept. Sound, icons, fonts and pictures change rarely, so those come from the saved copy first too.
// (The sources, src/, are for the machine the game is made on and for the day a joined file fails: they are not kept.)
const VERSION = 'ff-2';                // change this when sound files or icons are replaced, so the old copies are dropped
const CODE = `${VERSION}-code-3`, KEPT = `${VERSION}-kept`;
const BEFORE = [`${VERSION}-code-2`, `${VERSION}-code`];      // what the workers of round 20 and before kept: a whole game of 280 scripts, for playing with no signal until a whole new one is here
const here = new URL('./', self.location).href, NEXT = here + '?coming';      // (NEXT: the newest page, waiting for its files)

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const name of await caches.keys()) if (!name.startsWith(VERSION + '-')) await caches.delete(name);
  await self.clients.claim();
})()));

const mine = url => url.startsWith(here);
const later = (ms, v) => new Promise(r => setTimeout(r, ms, v));
let opened = null; const codeCache = () => (opened ??= caches.open(CODE));
const rarelyChanges = url => !mine(url) || /\/(audio|icons|lib|art)\//.test(url.slice(here.length - 1));

// A joined file, and whether what came is one, to its last word (not a page saying "not found", nor half a file): only then is it kept.
const joined = url => mine(url) && /^game\/[\w.-]+-[A-Z0-9]{8}\.js$/.test(url.slice(here.length));
async function keepJoined(cache, url, res) {
  const all = await res.arrayBuffer(), end = String.fromCharCode(...new Uint8Array(all, Math.max(0, all.byteLength - 40)));      // (as bytes: five megabytes were made into words and back)
  if (!/javascript/.test(res.headers.get('Content-Type') ?? '') || !end.trimEnd().endsWith('/*whole*/')) return false;
  await cache.put(url, new Response(all, { status: 200, headers: { 'Content-Type': 'text/javascript; charset=utf-8' } }));
  return true;
}
// the joined files a page names (index.html has the list, in the head)
const named = html => [...(/window\.__joined = \{[\s\S]*?\};<\/script>/.exec(html)?.[0] ?? '').matchAll(/\["([\w.-]+-[A-Z0-9]{8}\.js)",/g)].map(m => new URL('game/' + m[1], here).href);

async function keep(url, priority = 'auto') {
  if (url === here || (mine(url) && /^(src\/|sw\.js|index\.html)/.test(url.slice(here.length)))) return;                    // (the page: settled below)
  const cache = rarelyChanges(url) ? await caches.open(KEPT) : await codeCache();
  if (await cache.match(url)) return;
  let res;
  // (force-cache: the browser's own copy will do. The page has only just fetched its scripts, and they were sent twice)
  try { res = await fetch(url, mine(url) ? { mode: 'same-origin', credentials: 'same-origin', cache: 'force-cache', priority } : { mode: 'cors', credentials: 'omit', cache: 'force-cache' }); }
  catch (e) { if (mine(url)) throw e; res = await fetch(url, { mode: 'no-cors', credentials: 'omit' }); }      // a style sheet from another site
  if (joined(url)) { if (!res.ok || !await keepJoined(cache, url, res)) throw new Error('not here: ' + url); }
  else if (res.ok || res.type === 'opaque') await cache.put(url, res);
}

// The page lists everything it uses once it is up; fetch and keep whatever is not saved yet.
self.addEventListener('message', e => {
  if (e.data?.type === 'newer?') { const c = coming; e.waitUntil((async () => { if (c && await c) e.source?.postMessage({ type: 'newer' }); })()); return; }
  if (e.data?.type !== 'keep') return;
  e.waitUntil((async () => {
    let kept = 0, failed = 0;
    const list = [...new Set(e.data.urls)].filter(u => /^https?:/.test(u));
    let i = 0;
    // (`few`: two at a time, for the long list of sounds, so whatever the player does next is not kept waiting)
    const worker = async () => { while (i < list.length) { const u = list[i++]; try { await keep(u); kept++; } catch (err) { failed++; } } };
    await Promise.all(e.data.few ? [worker(), worker()] : [worker(), worker(), worker(), worker()]);
    let whole = false; if (list.includes(here)) whole = await settle().catch(() => false);
    e.source?.postMessage({ type: 'kept', kept, failed, whole, few: !!e.data.few });
  })());
});

// The newest page, once every joined file it names is here: that page is the saved one now. The files of the page before it stay (it may still be open somewhere), those of older ones go.
let settling = null;
const settle = () => (settling ??= (async () => {
  const cache = await codeCache(), saved = await cache.match(here), was = saved ? await saved.text() : '';
  let next = await cache.match(NEXT);
  // (the first visit: the page came before this worker was there)
  if (!next && !was) { const res = await fetch(here, { cache: 'no-cache' }); if (res.ok) { await cache.put(NEXT, res); next = await cache.match(NEXT); } }
  if (!next) return !!was;
  const html = await next.text(), files = named(html);
  if (!files.length) return false;                 // (not the game's page, or one that starts the sources)
  if (html !== was) {
    let i = 0; const some = async () => { while (i < files.length) await keep(files[i++], 'low'); };      // (six at a time: one after another the forty-five of an update took as many times there and back)
    await Promise.all([some(), some(), some(), some(), some(), some()]);          // (throws if one does not come: then the one before stays, whole, and this is tried again at the next start)
    await cache.put(here, new Response(html, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }));
    const stay = new Set([...files, ...named(was)]);
    for (const r of await cache.keys()) if (joined(r.url) && !stay.has(r.url)) await cache.delete(r);
  }
  if ((await (await cache.match(NEXT))?.text()) === html) await cache.delete(NEXT);      // (a newer one may have come meanwhile)
  for (const name of BEFORE) await caches.delete(name);
  return true;
})().finally(() => { settling = null; }));

// Has the network another page than the one that was just handed out? Then all of it is fetched now, and whoever asks is told once it is the saved one. (`coming`: the answer for the page handed out last, or null)
let coming = null;
async function fresher(cache) {
  const next = await cache.match(NEXT), saved = next && await cache.match(here); if (!saved) return false;
  return await next.text() !== await saved.text() && await settle();
}

// A script or page of round 20 or before, with no signal and no whole new game here yet (`old`: such a page was the last one handed out)
let old = null;
async function before(url, exactly = false) {
  const page = url.split('?')[0] === here || url.split('?')[0] === here + 'index.html';
  for (const name of BEFORE) if (await caches.has(name)) { const res = await (await caches.open(name)).match(page ? here : exactly ? url : url.replace(/\?.*$/, ''), { ignoreSearch: !exactly }); if (res) return res; }
  return null;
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
  if (joined(url)) {
    e.respondWith((async () => {
      const cache = await codeCache(), saved = await cache.match(url); if (saved) return saved;
      const res = await fetch(req);
      if (res.ok) e.waitUntil(keepJoined(cache, url, res.clone()).catch(() => {}));
      return res;
    })());
    return;
  }
  const own = mine(url) ? url.slice(here.length).split('?')[0] : null;
  if (req.mode === 'navigate' && (own === '' || own === 'index.html')) {
    e.respondWith((async () => {
      const cache = await codeCache();
      // (the newest page is asked for in any case, and kept for the next start if it comes too late for this one)
      const asked = fetch(req), put = asked.then(res => (res.ok ? cache.put(NEXT, res.clone()) : null)); e.waitUntil(put.then(() => {}, () => {}));
      const s = await cache.match(here); old = null;
      if (s) { coming = put.then(() => fresher(cache)).catch(() => false); e.waitUntil(coming); return s; }
      coming = null;
      const saved = async () => (old = await before(here));      // (a whole game of round 20, null if there is none)
      try { const res = await Promise.race([asked, later(3500).then(async () => await saved() ?? asked)]); return res.ok ? res : await saved() ?? res; }
      catch (err) { const s = await saved(); if (s) return s; throw err; }
    })());
    return;
  }
  // everything else here (the manifest, the sources) comes from the network; with no signal, what an older worker kept of it
  if (/^src\/|^manifest\.json$/.test(own ?? '') && !url.includes('alive=')) e.respondWith((async () => {
    if (old || url.includes('?h=')) { const s = await before(url, !old); if (s) return s; }      // (this worker may take over while a page of round 20 is still loading: its scripts are those of its own addresses, and the network has newer ones)
    try { return await fetch(req); } catch (err) { const s = await (await codeCache()).match(url) ?? await before(url); if (s) return s; throw err; }
  })());
});
