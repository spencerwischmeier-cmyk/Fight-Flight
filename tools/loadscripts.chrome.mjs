// The start on a phone's network, as far as the game beginning to set itself up: all the scripts here, read, and "Painting the sky" on the screen. No drawing is waited
// for, so it takes seconds, and two copies can be set side by side. The network is stood in for by the server itself: 10 megabits a second for everything together, 70 ms
// before each answer, over one HTTP/2 connection. (tools/loadtest.chrome.mjs slows the browser instead, and since the list grew past 200 scripts it stops dead there.)
// usage: flock -w 300 /tmp/chrome.lock timeout 200 node tools/loadscripts.chrome.mjs <folder> [<folder> ...]      JET=dl9: a pilot who flies that one
import puppeteer from 'puppeteer-core';
import http2 from 'node:http2';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
const here = path.resolve(import.meta.dirname, '..'), roots = process.argv.slice(2); if (!roots.length) roots.push(here);
fs.mkdirSync(path.join(here, 'shots'), { recursive: true });
const key = path.join(here, 'shots/key.pem'), cert = path.join(here, 'shots/cert.pem');
if (!fs.existsSync(cert)) execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', key, '-out', cert, '-days', '30', '-subj', '/CN=localhost'], { stdio: 'ignore' });
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.json': 'application/json', '.webp': 'image/webp' }, small = new Map(), RATE = 10e6 / 8 / 1000, WAIT = 70;
let root, log = [], T0 = 0, free = 0;
const server = http2.createSecureServer({ key: fs.readFileSync(key), cert: fs.readFileSync(cert) }, (req, res) => {
  const p = new URL(req.url, 'https://x').pathname, f = path.join(root, p === '/' ? 'index.html' : decodeURIComponent(p)); let d;
  try { d = small.get(f) ?? zlib.gzipSync(fs.readFileSync(f)); small.set(f, d); } catch (e) { res.writeHead(404); return res.end(); }
  const now = performance.now(), from = Math.max(now + WAIT, free); free = from + d.length / RATE; const r = { url: p, n: d.length, done: free - T0 }; log.push(r);
  setTimeout(() => { res.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream', 'content-encoding': 'gzip', 'cache-control': 'no-store' }); res.end(d); }, free - now);
});
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-certificate-errors', '--no-proxy-server', '--mute-audio'] });
let bad = 0;
for (const r of [...roots, ...roots]) {          // (each twice: the least counts)
  root = path.resolve(r); log = []; free = 0;
  const ctx = await browser.createBrowserContext(), page = await ctx.newPage(); page.on('pageerror', e => { bad++; console.log('[pageerror]', String(e).slice(0, 300)); });
  await page.evaluateOnNewDocument(id => {
    if (id) try { localStorage.setItem('sft-pilot', JSON.stringify({ v: 4, owned: { jets: ['sf26', id], paints: ['grey'] }, selected: { jet: id, paint: 'grey' } })); } catch (e) { /* none */ }
    new MutationObserver(() => { const s = document.getElementById('status')?.textContent ?? ''; if (/sky/i.test(s) && !window.__begun) window.__begun = performance.now(); }).observe(document, { subtree: true, childList: true, characterData: true });
  }, process.env.JET ?? '');
  T0 = performance.now(); await page.goto(`https://localhost:${server.address().port}/`, { waitUntil: [], timeout: 60000 }).catch(() => {});
  let at = 0; for (const end = performance.now() + 45000; !at && performance.now() < end;) { await new Promise(q => setTimeout(q, 150)); at = await Promise.race([page.evaluate(() => window.__begun ?? 0).catch(() => 0), new Promise(q => setTimeout(q, 8000, 0))]); }
  const js = log.filter(q => q.url.endsWith('.js')), own = js.filter(q => /aircraft\/[a-z]+\d+\.js$/.test(q.url));
  console.log(`${r}: set up begins ${Math.round(at)} ms; ${js.length} scripts asked for, ${(js.reduce((a, q) => a + q.n, 0) / 1024).toFixed(0)} KB, the last sent by ${Math.round(Math.max(...js.map(q => q.done)))} ms; aircraft's own shapes: ${own.map(q => path.basename(q.url, '.js')).join(' ') || 'none'}`);
  if (!at) bad++; await ctx.close();
}
console.log(`errors: ${bad}`); await browser.close(); server.close(); process.exit(bad ? 1 : 0);
