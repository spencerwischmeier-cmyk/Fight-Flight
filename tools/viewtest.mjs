// Steps through the views with the camera button by touch, checks the cockpit view, and that the chosen view is kept for next time.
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
await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await page.setRequestInterception(true);
page.on('request', req => {
  const m = req.url().match(/cdn\.jsdelivr\.net\/npm\/three@[^/]+\/build\/(.+)$/);
  if (m) return req.respond({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(threeDir, m[1])) });
  req.continue();
});
let errors = 0;
page.on('pageerror', err => { errors++; console.log('[pageerror]', String(err).slice(0, 600)); });
page.on('console', msg => { const t = msg.text(); if (msg.type() === 'error' && !/404|GPU stall/.test(t)) { errors++; console.log('[console error]', t.slice(0, 400)); } });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const tapEl = async sel => { const b = await (await page.$(sel)).boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await sleep(350); };
const check = (name, ok, extra = '') => console.log(ok ? 'PASS' : 'FAIL', name, extra);
const mode = () => page.evaluate(() => window.__game.rig.mode);
const url = `http://localhost:${server.address().port}/index.html?nosw=1&q=smooth&rate=1`;
await page.goto(url, { waitUntil: 'load' });
await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 240000 });
await sleep(400); await tapEl('#fly'); await sleep(500);
await page.waitForFunction(() => window.__game.started && !document.body.classList.contains('holding'), { timeout: 30000 }).catch(() => {}); await sleep(200);      // (its buttons wait with it for the shaders)
const seen = [await mode()];
for (let i = 0; i < 5; i++) { await tapEl('#btn-cam'); seen.push(await mode()); if (seen.at(-1) === 'cockpit') { await sleep(1200); await page.screenshot({ path: 'shots/view-cockpit.jpg', type: 'jpeg', quality: 86 }); } }
check('the camera button steps through chase, close, cockpit, nose, circling and back', seen.join(' ') === 'chase close cockpit nose orbit chase', seen.join(' > '));
await tapEl('#btn-cam'); await tapEl('#btn-cam');
check('back in the cockpit', await mode() === 'cockpit');
// look around with a drag on the right side of the screen
const cdp = await page.createCDPSession();
const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
await touch('touchStart', [{ x: 600, y: 150, id: 1 }]);
for (let i = 1; i <= 8; i++) { await touch('touchMove', [{ x: 600 - i * 35, y: 150 + i * 6, id: 1 }]); await sleep(40); }
await sleep(300);
const yaw = await page.evaluate(() => window.__game.rig.lookYaw);
await page.screenshot({ path: 'shots/view-look.jpg', type: 'jpeg', quality: 86 });
await touch('touchEnd', []);
check('dragging the screen turns the pilot\'s head', Math.abs(yaw) > 0.5, `${(yaw * 57.3).toFixed(0)} degrees`);
// the view is remembered
await page.goto(url, { waitUntil: 'load' });
await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 240000 });
await sleep(400); await tapEl('#fly'); await sleep(400);
check('the cockpit view is kept for next time', await mode() === 'cockpit', await mode());
await sleep(1500);
const fps = await page.evaluate(() => document.getElementById('fps').textContent.trim());
console.log('frame rate here (software drawing, not a phone):', fps, '| errors:', errors);
await browser.close(); server.close();
