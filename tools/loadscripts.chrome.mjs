// The start on a phone's network, as far as the game beginning to set itself up: all the scripts here, read, and "Painting the sky" on the screen. No drawing is waited
// for, so it takes seconds, and two copies can be set side by side. The network is stood in for by the server itself: 10 megabits a second for everything together, 70 ms
// before each answer, over one HTTP/2 connection. (tools/loadtest.chrome.mjs goes on to the title and a flight.)
// usage: flock -w 300 /tmp/chrome.lock timeout 200 node tools/loadscripts.chrome.mjs [<folder>:]joined|src ...      (the joined files of game/, or the sources; nothing said: both of this copy)      JET=dl9: a pilot who flies that one
// AGAIN=1: the second start as well: the service worker is put in on a bare page and told to keep what the page lists, as the title does, then the page is opened again with it there.
// RATE=3: megabits a second, 10 unless said. WAIT=150: milliseconds before each answer. ONCE=1: each copy once.
import puppeteer from 'puppeteer-core';
import http2 from 'node:http2';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
const here = path.resolve(import.meta.dirname, '..'), roots = process.argv.slice(2); if (!roots.length) roots.push('joined', 'src');
fs.mkdirSync(path.join(here, 'shots'), { recursive: true });
const key = path.join(here, 'shots/key.pem'), cert = path.join(here, 'shots/cert.pem');
if (!fs.existsSync(cert)) execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', key, '-out', cert, '-days', '30', '-subj', '/CN=localhost'], { stdio: 'ignore' });
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.json': 'application/json', '.webp': 'image/webp' }, small = new Map(), RATE = +(process.env.RATE ?? 10) * 125, WAIT = +(process.env.WAIT ?? 70), AGAIN = !!process.env.AGAIN;
let root, log = [], T0 = 0, free = 0;
const server = http2.createSecureServer({ key: fs.readFileSync(key), cert: fs.readFileSync(cert) }, (req, res) => {
  const p = new URL(req.url, 'https://x').pathname, f = path.join(root, p === '/' ? 'index.html' : decodeURIComponent(p)); let d;
  if (p === '/bare') { res.writeHead(200, { 'content-type': 'text/html' }); return res.end('<title>bare</title>'); }
  try { d = small.get(f) ?? zlib.gzipSync(fs.readFileSync(f)); small.set(f, d); } catch (e) { res.writeHead(404); return res.end(); }
  const same = `"${d.length}-${d[20]}-${d[d.length >> 1]}"`, had = AGAIN && req.headers['if-none-match'] === same, all = d; if (had) d = Buffer.alloc(0);
  const now = performance.now(), from = Math.max(now + WAIT, free); free = from + d.length / RATE; const r = { url: p, n: d.length, done: free - T0, had }; log.push(r);
  setTimeout(() => { if (had) { res.writeHead(304, { etag: same }); return res.end(); } res.writeHead(200, { etag: same, 'content-type': mime[path.extname(f)] ?? 'application/octet-stream', 'content-encoding': 'gzip', 'cache-control': AGAIN ? 'public, max-age=0' : 'no-store' }); res.end(all); }, free - now);
});
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-certificate-errors', '--no-proxy-server', '--mute-audio', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1'] });
let bad = 0;
for (const r of process.env.ONCE ? roots : [...roots, ...roots]) {          // (each twice: the least counts)
  const what = r.split(':').at(-1), start = /^(joined|src)$/.test(what) ? `?${what}=1` : ''; root = r.includes(':') || !start ? path.resolve(r.split(':')[0]) : here; log = []; free = 0;
  const ctx = await browser.createBrowserContext(), page = await ctx.newPage(); page.on('pageerror', e => { bad++; console.log('[pageerror]', String(e).slice(0, 300)); });
  await page.evaluateOnNewDocument(id => {
    if (id) try { localStorage.setItem('sft-pilot', JSON.stringify({ v: 4, owned: { jets: ['sf26', id], paints: ['grey'] }, selected: { jet: id, paint: 'grey' } })); } catch (e) { /* none */ }
    new MutationObserver(() => { const s = document.getElementById('status')?.textContent ?? ''; if (/sky/i.test(s) && !window.__begun) window.__begun = performance.now(); }).observe(document, { subtree: true, childList: true, characterData: true });
  }, process.env.JET ?? '');
  T0 = performance.now(); await page.goto(`https://localhost:${server.address().port}/${start}`, { waitUntil: [], timeout: 60000 }).catch(() => {});
  let at = 0; for (const end = performance.now() + 45000; !at && performance.now() < end;) { await new Promise(q => setTimeout(q, 150)); at = await Promise.race([page.evaluate(() => window.__begun ?? 0).catch(() => 0), new Promise(q => setTimeout(q, 8000, 0))]); }
  const js = log.filter(q => q.url.endsWith('.js')), own = js.filter(q => /aircraft\/[a-z]+\d+\.js$/.test(q.url));
  console.log(`${r}: set up begins ${Math.round(at)} ms; ${js.length} scripts asked for, ${(js.reduce((a, q) => a + q.n, 0) / 1024).toFixed(0)} KB, the last sent by ${Math.round(Math.max(...js.map(q => q.done)))} ms; aircraft's own shapes: ${own.map(q => path.basename(q.url, '.js')).join(' ') || 'none'}`);
  if (!at) bad++;
  if (AGAIN) {
    await page.goto(`https://localhost:${server.address().port}/bare`).catch(() => {});
    const kept = await page.evaluate(async () => {      // (what src/shell.js sends once the title is up: the page and all it lists)
      const text = await (await fetch('./')).text(), list = [...text.matchAll(/\["([\w.-]+-[A-Z0-9]{8}\.js)",/g)].map(m => new URL('game/' + m[1], location.origin + '/').href);
      await navigator.serviceWorker.register('sw.js'); const reg = await navigator.serviceWorker.ready; if (!navigator.serviceWorker.controller) await new Promise(r => { navigator.serviceWorker.oncontrollerchange = r; setTimeout(r, 3000); });
      return new Promise(r => { navigator.serviceWorker.addEventListener('message', e => { if (e.data?.type === 'kept') r(e.data); }); navigator.serviceWorker.startMessages?.(); reg.active.postMessage({ type: 'keep', urls: [location.origin + '/', ...list] }); setTimeout(r, 40000, null); });
    }).catch(e => String(e).slice(0, 200));
    for (const which of ['second', 'third']) {
      await page.goto('about:blank'); log = []; free = 0; T0 = performance.now(); await page.goto(`https://localhost:${server.address().port}/${start}`, { waitUntil: [], timeout: 60000 }).catch(() => {});
      let t = 0; for (const end = performance.now() + 45000; !t && performance.now() < end;) { await new Promise(q => setTimeout(q, 100)); t = await Promise.race([page.evaluate(() => window.__begun ?? 0).catch(() => 0), new Promise(q => setTimeout(q, 8000, 0))]); }
      const here = await page.evaluate(() => { const l = performance.getEntriesByType('resource').filter(e => /\.js(\?|$)/.test(e.name)); return [l.length, Math.round(Math.max(...l.map(e => e.responseEnd)))]; }).catch(() => []), end = log.filter(q => q.url.endsWith('.js') || q.url === '/');
      console.log(`    ${which} start (kept ${kept?.kept ?? JSON.stringify(kept)}): set up begins ${Math.round(t)} ms, all ${here[0]} scripts read by ${here[1]} ms; the network was asked for ${end.length}, ${end.filter(q => q.had).length} of them unchanged`); if (!t) bad++;
    }
  }
  await ctx.close();
}
console.log(`errors: ${bad}`); await browser.close(); server.close(); process.exit(bad ? 1 : 0);
