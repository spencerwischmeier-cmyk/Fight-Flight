// The start on a poor line, as it is felt: the real joined page on a chip that draws nothing (so only the script and the line count), with what it asked the network for, one after the other, up to the title.
//   first     nothing kept yet, a line of RATE megabits (1.5) and WAIT ms before each answer (300, and three times that before the first)
//   kept      everything kept (one start before it on a good line), the same poor line
//   dead      everything kept, and a line that takes the question and never answers
//   gone      everything kept, no line at all
//   update    he has <copy A>, <copy B> has gone live; on a good line (20 megabits, 40 ms) and on the poor one: which one he gets, when
// usage: /home/claude/run/shot.sh 280 node tools/poorline.chrome.mjs <copy> [<new copy>] [only=first,dead] [list]      (joined copies: tools/preload.mjs join in each)
import puppeteer from 'puppeteer-core';
import http2 from 'node:http2';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
const args = process.argv.slice(2), only = args.find(a => a.startsWith('only='))?.slice(5).split(','), list = args.includes('list'), [A, B] = args.filter(a => a !== 'list' && !a.startsWith('only=')).map(a => path.resolve(a));
const here = path.resolve(import.meta.dirname, '..'), key = path.join(here, 'shots/key.pem'), cert = path.join(here, 'shots/cert.pem'); fs.mkdirSync(path.join(here, 'shots'), { recursive: true });
if (!fs.existsSync(cert)) execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', key, '-out', cert, '-days', '30', '-subj', '/CN=localhost'], { stdio: 'ignore' });
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.json': 'application/json', '.webp': 'image/webp', '.mp3': 'audio/mpeg' }, small = new Map();
const GOOD = { rate: 20, wait: 40 }, POOR = { rate: +(process.env.RATE ?? 1.5), wait: +(process.env.WAIT ?? 300) }, sleep = ms => new Promise(r => setTimeout(r, ms));
let root = A, line = GOOD, free = 0, log = [], T0 = 0, met = false;
const server = http2.createSecureServer({ key: fs.readFileSync(key), cert: fs.readFileSync(cert) }, (req, res) => {
  const p = new URL(req.url, 'https://x').pathname, f = path.join(root, p === '/' ? 'index.html' : decodeURIComponent(p)), r = { url: p, at: performance.now() - T0, done: null, n: 0 }; log.push(r); if (line.dead) return;
  let d; try { d = small.get(f); if (!d) { d = fs.readFileSync(f); if (/\.(html|js|json)$/.test(f)) d = zlib.gzipSync(d); small.set(f, d); } } catch (e) { res.writeHead(404); return res.end(); }
  const now = performance.now(), from = Math.max(now + line.wait * (met ? 1 : 3), free); met = true; free = from + d.length / (line.rate * 125); r.n = d.length; r.done = free - T0;
  setTimeout(() => { try { res.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream', ...(/\.(html|js|json)$/.test(f) ? { 'content-encoding': 'gzip' } : {}), 'cache-control': /\/game\//.test(p) ? 'public, max-age=31536000' : 'public, max-age=0' }); res.end(d); } catch (e) { /* the page has gone */ } }, free - now);
});
await new Promise(r => server.listen(0, r)); const at = `https://localhost:${server.address().port}/?joined=1&menus=1`;
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, protocolTimeout: 250000, args: ['--no-sandbox', '--disable-gpu', '--ignore-certificate-errors', '--no-proxy-server', '--mute-audio', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost'] });
let bad = 0; const nothing = fs.readFileSync(path.join(here, 'tools/blankchip.js'), 'utf8');
const open = async (ctx, offline) => {      // one start: how long until something is seen, the setting up, the title, its buttons
  const page = await ctx.newPage(); page.on('pageerror', e => { bad++; console.log('[pageerror]', String(e).slice(0, 300)); }); await page.setViewport({ width: 844, height: 390 }); if (offline) await page.setOfflineMode(true);
  await page.evaluateOnNewDocument(nothing); await page.evaluateOnNewDocument(() => {
    let n = 0; try { n = +sessionStorage.n || 0; sessionStorage.n = n + 1; } catch (e) { /* none */ } window.__patience = 20000;      /* (this machine is slower than any phone: how long the page may still begin again with an update) */ const T = window.__T = { again: n }; navigator.serviceWorker?.addEventListener('message', e => { if (e.data?.type === 'newer') T.newer = Date.now(); });
    const see = () => { const t = Date.now(), b = document.body, f = document.getElementById('first'); if (b && !T.page) T.page = t; if (/sky/i.test(document.getElementById('status')?.textContent ?? '') && !T.begun) T.begun = t; if (b && T.begun && (!f || f.classList.contains('gone')) && !T.title) T.title = t; if (b?.classList.contains('ready') && !T.ready) { T.ready = t; T.main = window.__joined?.main; return; } setTimeout(see, 15); }; see();
  });
  log = []; free = 0; met = false; T0 = performance.now(); const t0 = Date.now(); await page.goto(at, { waitUntil: [], timeout: 60000 }).catch(() => {});
  let T = null; for (const end = performance.now() + 60000; performance.now() < end;) { T = await Promise.race([page.evaluate(() => window.__T).catch(() => null), sleep(5000).then(() => null)]); if (T?.ready) break; await sleep(120); }
  for (const k of ['page', 'begun', 'title', 'ready', 'newer']) if (T?.[k]) T[k] -= t0;
  return { page, T, log: log.slice() };
};
const tell = (name, { T, log }) => { const until = log.filter(q => q.at < (T?.title ?? 1e9)); console.log(`${name.padEnd(34)} page ${T?.page} · setting up ${T?.begun} · title ${T?.title} · buttons ${T?.ready} ms${T?.newer ? ` · heard of the newer one at ${T.newer}` : ''}${T?.again ? ' · began again ' + T.again : ''} · ${T?.main} · asked before the title: ${until.length}, ${(until.reduce((a, q) => a + q.n, 0) / 1024).toFixed(0)} KB, unanswered ${until.filter(q => q.done == null).length}`);
  if (list) for (const q of log) console.log(`      ${String(Math.round(q.at)).padStart(6)} ${q.done == null ? '     -' : String(Math.round(q.done)).padStart(6)} ${(q.n / 1024).toFixed(0).padStart(5)} KB  ${q.url}`); if (!T?.ready) bad++; };
const keep = async ({ page }) => page.evaluate(async () => { for (let i = 0; i < 300; i++) { for (const n of await caches.keys()) if (/code-3/.test(n) && (await (await caches.open(n)).keys()).filter(r => /\/game\//.test(r.url)).length >= window.__joined.files.length && await (await caches.open(n)).match(location.origin + '/')) return true; await new Promise(r => setTimeout(r, 200)); } return false; });
const want = n => !only || only.includes(n);
if (want('first')) for (const n of [1, 2]) { root = A; line = POOR; const c = await browser.createBrowserContext(), o = await open(c); tell(`first start, poor line (${n})`, o); await c.close(); }
if (['kept', 'dead', 'gone'].some(want)) {
  const c = await browser.createBrowserContext(); root = A; line = GOOD; const o = await open(c); tell('first start, good line', o); if (!await keep(o)) { bad++; console.log('not kept'); } await sleep(1500); await o.page.close();
  for (const [n, l, off] of [['kept', POOR], ['dead', { dead: true }], ['gone', GOOD, true], ['kept', POOR], ['dead', { dead: true }]]) if (want(n)) { line = l; const o = await open(c, off); tell({ kept: 'all kept, poor line', dead: 'all kept, a line that never answers', gone: 'all kept, no line' }[n], o); await o.page.close(); }
  await c.close();
}
if (B && want('update')) for (const [n, l] of [['good', GOOD], ['poor', POOR]].filter(q => !process.env.LINE || q[0] === process.env.LINE)) {
  const c = await browser.createBrowserContext(); root = A; line = GOOD; let o = await open(c); if (!await keep(o)) { bad++; console.log('not kept'); } await o.page.close();
  root = B; line = l; o = await open(c); tell(`an update, ${n} line`, o); await keep(o); await sleep(l === POOR ? 14000 : 2500); await o.page.close(); o = await open(c); tell('      the start after it', o); await c.close();
}
console.log(`errors: ${bad}`); await browser.close(); server.close(); process.exit(bad ? 1 : 0);
