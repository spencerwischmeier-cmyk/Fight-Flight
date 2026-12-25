// The governor and the frame-rate readout on the real page: under a processor drawing the picture (a very slow phone)
// it must step down by itself and leave the game running, the Settings rows must work and fit, and nothing may go wrong.
// usage: flock -w 300 /tmp/chrome.lock node tools/ratetest.chrome.mjs      -> shots/rate-*.jpg
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
fs.mkdirSync('shots', { recursive: true });
const root = path.resolve(import.meta.dirname, '..'), threeDir = path.resolve(import.meta.dirname, '../node_modules/three/build');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  const f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  fs.readFile(f, (err, data) => { if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); res.end(data); });
});
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--hide-scrollbars'] });
const page = await browser.newPage(), T0 = Date.now();
await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
await page.setRequestInterception(true);
page.on('request', req => {
  const m = req.url().match(/cdn\.jsdelivr\.net\/npm\/three@[^/]+\/build\/(.+)$/);
  if (m) return req.respond({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(threeDir, m[1])) });
  req.continue();
});
let errors = 0, bad = 0;
page.on('pageerror', err => { errors++; console.log('[pageerror]', String(err).slice(0, 600)); });
page.on('console', msg => { if (msg.type() === 'error' && !/GPU stall|fallback to software|404/.test(msg.text())) { errors++; console.log('[console error]', msg.text().slice(0, 400)); } });
const check = (what, ok, more = '') => { if (!ok) bad++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${what}${more !== '' ? '  (' + more + ')' : ''}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1`, { waitUntil: 'load' });
await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 200000 });
check('nobody has chosen a picture: Auto is on, and nothing is written down as chosen', await page.evaluate(() => document.querySelector('[data-quality="auto"]').getAttribute('aria-pressed') === 'true' && localStorage.getItem('sft-picture') === null));
// the Settings sheet at three sizes, with the rumble row showing as with a controller
await page.evaluate(() => { document.getElementById('settings-open').click(); document.getElementById('row-rumble').hidden = false; });
for (const [w, h] of [[844, 390], [667, 375], [390, 844]]) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); await sleep(500);
  const r = await page.evaluate(() => { const s = document.querySelector('#menu .sheet').getBoundingClientRect(), m = document.getElementById('menu'), small = [...document.querySelectorAll('#menu button')].filter(b => { const q = b.getBoundingClientRect(); return q.width && (q.height < 43.5 || q.width < 43.5); }).map(b => b.id || b.textContent), wide = [...document.querySelectorAll('#menu .row')].filter(q => q.scrollWidth > q.clientWidth + 1).map(q => q.textContent.slice(0, 20)); return { top: Math.round(s.top), bottom: Math.round(s.bottom), scrolls: m.scrollHeight > m.clientHeight + 1, small, wide }; });
  await page.screenshot({ path: `shots/rate-${w}.jpg`, type: 'jpeg', quality: 80 });
  check(`Settings at ${w}x${h}: rows fit, buttons are big enough`, !r.small.length && !r.wide.length, JSON.stringify(r));
  if (w > h) check(`Settings at ${w}x${h} does not scroll`, !r.scrolls && r.top >= 0 && r.bottom <= h, `${r.top} to ${r.bottom}`);
}
await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
await page.evaluate(() => { document.querySelector('[data-rate="1"]').click(); document.getElementById('resume').click(); });
await sleep(300);
const from = await page.evaluate(() => { window.__game.begin({ mode: 'free' }); return window.__game.pace.step; });
await sleep(9000);
const got = await page.evaluate(() => { const G = window.__game, f = document.getElementById('fps'); return { text: f.textContent, seen: !f.hidden && f.getBoundingClientRect().width > 0, pace: { ...G.pace }, kept: localStorage.getItem('sft-gov-auto'), shadowMap: G.renderer.shadowMap.autoUpdate, alive: G.combat.alive }; });
await page.screenshot({ path: 'shots/rate-fly.jpg', type: 'jpeg', quality: 88 });
check('the readout shows, with all it promises', got.seen && /^\d+ fps · longest \d+ ms · \d+×\d+ · step \d/.test(got.text), got.text);
check('drawn by a processor, it has stepped down and made the picture smaller', got.pace.step >= 6 && got.pace.w < 560, JSON.stringify({ from, ...got }));
await page.evaluate(() => { const b = document.querySelector('[data-quality="best"]'); window.__game.setPaused(true); b.click(); });
await sleep(1500);
check('a choice in the pause menu is taken and remembered', await page.evaluate(() => localStorage.getItem('sft-picture') === 'best' && window.__game.world.width > 700));
await page.evaluate(() => { document.querySelector('[data-quality="auto"]').click(); window.__game.setPaused(false); window.__game.rig.mode = 'cockpit'; });
await sleep(3500);
await page.screenshot({ path: 'shots/rate-seat.jpg', type: 'jpeg', quality: 88 });
check('no errors from the page', errors === 0, `errors: ${errors}`);
await browser.close(); server.close();
console.log(`${bad ? bad + ' checks FAILED' : 'all checks passed'}; errors: ${errors}; took ${Math.round((Date.now() - T0) / 1000)} s`);
process.exit(bad || errors ? 1 : 0);
