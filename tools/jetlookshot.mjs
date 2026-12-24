// The LOOK bot's stills: tools/shot.mjs, at a phone's touch screen, and with "page": true the whole page (the hangar's
// panels over the picture) is saved, not the picture alone.
// usage: flock -w 300 /tmp/chrome.lock node tools/jetlookshot.mjs '<query string>' '<json array of {out, ...still options}>'
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
fs.mkdirSync('shots', { recursive: true });      // screenshots land here

const root = path.resolve(import.meta.dirname, '..');
const threeDir = path.resolve(import.meta.dirname, '../node_modules/three/build');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  let f = path.join(root, decodeURIComponent(u.pathname));
  if (f.endsWith('/')) f += 'index.html';
  fs.readFile(f, (err, data) => {
    if (err) { res.writeHead(404); res.end('nf'); return; }
    res.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(data);
  });
});
await new Promise(r => server.listen(0, r));
const port = server.address().port;

const query = process.argv[2] ?? '';
const shots = JSON.parse(process.argv[3] ?? '[]');
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true,
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--hide-scrollbars'],
});
const page = await browser.newPage();
await page.setViewport({ width: 960, height: 540, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
await page.setRequestInterception(true);
page.on('request', req => {
  const url = req.url();
  const m = url.match(/cdn\.jsdelivr\.net\/npm\/three@[^/]+\/build\/(.+)$/);
  if (m) { req.respond({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(threeDir, m[1])) }); return; }
  req.continue();
});
page.on('console', msg => { const t = msg.text(); if (!/GPU stall|Automatic fallback to software/.test(t)) console.log('[page]', msg.type(), t.slice(0, 600)); });
page.on('pageerror', err => console.log('[pageerror]', String(err).slice(0, 1200)));
const t0 = Date.now();
await page.goto(`http://localhost:${port}/index.html?nosw=1&still=1&${query}`, { waitUntil: 'load', timeout: 120000 });
await page.waitForFunction('window.__ready === true', { timeout: 300000 });
console.log('ready in', Date.now() - t0, 'ms', JSON.stringify(await page.evaluate('window.__flight.timings')));
for (const s of shots) {
  const w = s.w ?? 960, h = s.h ?? 540;
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  if (s.eval) await page.evaluate(s.eval);          // a line of JavaScript to run in the page first, e.g. to change a setting
  const r = await page.evaluate(o => window.__flight.still(o), s);
  const opt = { path: s.out, type: s.out.endsWith('.jpg') ? 'jpeg' : 'png', ...(s.out.endsWith('.jpg') ? { quality: 90 } : {}) };
  if (s.page) await page.screenshot(opt); else if (s.ui) { await new Promise(r => setTimeout(r, 650)); await page.screenshot(opt); } else await (await page.$('#view')).screenshot(opt);      // with the display on top, or the picture alone
  console.log('shot', s.out, JSON.stringify({ ...r, ms: Math.round(r.ms) }));
}
if (process.argv[4]) console.log('eval:', JSON.stringify(await page.evaluate(process.argv[4])));
// a fifth argument: JavaScript to run in the REAL game (no test hook) after Fly is pressed; the page is then saved
if (process.argv[5]) {
  await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await page.goto(`http://localhost:${port}/index.html?nosw=1&q=smooth`, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 120000 });
  await new Promise(r => setTimeout(r, 600));
  const b = await (await page.$('#fly')).boundingBox();
  await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
  await new Promise(r => setTimeout(r, 900));
  console.log('real game:', JSON.stringify(await page.evaluate(process.argv[5])));
  await page.screenshot({ path: 'shots/r6-real.jpg', type: 'jpeg', quality: 88 });
}
await browser.close();
server.close();
