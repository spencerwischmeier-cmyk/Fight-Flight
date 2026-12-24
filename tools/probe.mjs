// Small one-off checks against the live page. usage: node tools/probe.mjs <w> <h> '<js to evaluate after Fly>'
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
fs.mkdirSync('shots', { recursive: true });      // screenshots land here
const root = path.resolve(import.meta.dirname, '..'), threeDir = path.resolve(import.meta.dirname, '../node_modules/three/build');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  let f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  fs.readFile(f, (err, data) => { if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); res.end(data); });
});
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--hide-scrollbars'] });
const page = await browser.newPage();
await page.setViewport({ width: +process.argv[2], height: +process.argv[3], deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await page.setRequestInterception(true);
page.on('request', req => {
  const m = req.url().match(/cdn\.jsdelivr\.net\/npm\/three@[^/]+\/build\/(.+)$/);
  if (m) return req.respond({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(threeDir, m[1])) });
  req.continue();
});
page.on('pageerror', err => console.log('[pageerror]', String(err).slice(0, 600)));
const sleep = ms => new Promise(r => setTimeout(r, ms));
await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&q=smooth`, { waitUntil: 'load' });
await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 240000 });
await sleep(600);
if (process.argv[5]) await page.screenshot({ path: process.argv[5] + '-start.jpg', type: 'jpeg', quality: 86 });
const b = await (await page.$('#fly')).boundingBox();
await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
await sleep(900);
console.log(JSON.stringify(await page.evaluate(process.argv[4] ?? '1')));
if (process.argv[6]) {
  for (const sel of process.argv[6].split(',')) {
    const r = await (await page.$(sel)).boundingBox();
    await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); await sleep(300);
    console.log(sel, JSON.stringify(await page.evaluate(() => { const c = window.__game.combat, P = c.player; return { now: +c.now.toFixed(2), flares: P.flares, flareT: +P.flareT.toFixed(2), ammo: P.ammo, wave: c.wave, pad: document.body.className }; })));
  }
}
if (process.argv[5]) await page.screenshot({ path: process.argv[5] + '-fly.jpg', type: 'jpeg', quality: 86 });
await browser.close(); server.close();
