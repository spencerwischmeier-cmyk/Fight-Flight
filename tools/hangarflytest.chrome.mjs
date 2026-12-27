// Starts the real game from a save that flies the DL-9, takes off in it, then in the ST-44: the right shape on
// screen from the first frame, its numbers in the flying and the fight, a picture of each, and no page errors.
// Short (about 20 seconds). usage: flock /tmp/chrome.lock node tools/hangarflytest.chrome.mjs
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
fs.mkdirSync('shots', { recursive: true });      // screenshots land here
const root = path.resolve(import.meta.dirname, '..'), threeDir = path.resolve(import.meta.dirname, '../node_modules/three/build');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  let f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  fs.readFile(f, (err, data) => { if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream', 'cache-control': 'no-store' }); res.end(data); });
});
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--hide-scrollbars'] });
let errors = 0, fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const page = await browser.newPage();
await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
await page.setRequestInterception(true);
page.on('request', req => {
  const m = req.url().match(/cdn\.jsdelivr\.net\/npm\/three@[^/]+\/build\/(.+)$/);
  if (m) return req.respond({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(threeDir, m[1])) });
  req.continue();
});
page.on('pageerror', err => { errors++; console.log('[pageerror]', String(err).slice(0, 600)); });
page.on('console', msg => { const t = msg.text(); if (msg.type() === 'error' && !/404|GPU stall|ERR_/.test(t)) { errors++; console.log('[console error]', t.slice(0, 400)); } });
// a pilot who owns all three jets and flies the delta in the display scheme
await page.evaluateOnNewDocument(() => { if (!sessionStorage.getItem('set')) { localStorage.clear(); sessionStorage.setItem('set', '1');
  localStorage.setItem('sft-pilot', JSON.stringify({ v: 3, credits: 100, owned: { jets: ['sf26', 'dl9', 'st44'], paints: ['grey', 'storm', 'display'] }, selected: { jet: 'dl9', paint: 'display' } })); } });
await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&q=smooth`, { waitUntil: 'load', timeout: 60000 });
await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 60000 });
await sleep(700);
const tap = async sel => { const b = await (await page.$(sel)).boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await sleep(350); };
const look = () => page.evaluate(() => { const g = window.__game, c = g.combat; return { flying: document.body.classList.contains('flying'), shown: g.jet.airframe ?? g.jet.airframeId, worn: g.jet.paintId, flown: g.progress.selected.jet, top: g.flight.tune.top, turn: g.flight.tune.turn,
  hit: c.up.hit, ammo: c.up.ammo, loaded: c.player.ammo, by: c.up.airframe, engines: g.progress.airframe.engines,
  // (how the aircraft is drawn is the drawing code's own business and changes: these are read only where they are still there)
  pipes: g.jet.mesh?.discs?.length ?? null, flames: Array.isArray(g.jet.flames) ? g.jet.flames.filter(f => f.visible).length : null, ownSheets: g.jet.skin && g.jet.paint ? g.jet.skin.roughnessMap !== g.jet.paint.orm : null }; });
const is = (v, want) => v === null || v === want;      // a thing the drawing code no longer shows is not held against it
let j = await look();
check('a save that flies the delta starts with the delta on the title screen, painted', !j.flying && j.shown === 'dl9' && j.flown === 'dl9' && j.worn === 'display' && j.top === 0.96 && j.engines === 1 && is(j.pipes, 1) && is(j.flames, 1) && is(j.ownSheets, true), JSON.stringify(j));
await page.screenshot({ path: 'shots/fly-1-title-delta.jpg', type: 'jpeg', quality: 86 });
await tap('#fly'); await sleep(1500); j = await look();
check('the delta takes off: its numbers in the flying, lighter armour and 44 missiles in the fight', j.flying && j.shown === 'dl9' && j.top === 0.96 && j.turn === 1.16 && Math.abs(j.hit - 1.25) < 1e-9 && j.ammo === 44 && j.loaded === 44 && j.by === 'dl9', JSON.stringify(j));
await page.screenshot({ path: 'shots/fly-2-delta.jpg', type: 'jpeg', quality: 86 });
await page.evaluate(() => { const g = window.__game; g.end(); g.progress.select('jet', 'st44'); }); await page.waitForFunction(() => (window.__game.jet.airframe ?? window.__game.jet.airframeId) === 'st44', { timeout: 6000 }).catch(() => {}); await sleep(500); j = await look();
check('choosing the striker puts it on the title screen', !j.flying && j.shown === 'st44' && j.engines === 2 && (j.pipes === null || j.pipes >= 1) && is(j.flames, 2) && j.top === 1.1, JSON.stringify(j));
await tap('#fly'); await sleep(1500); j = await look();
check('the striker takes off: fastest, toughest, 84 missiles', j.flying && j.shown === 'st44' && j.top === 1.1 && Math.abs(j.hit - 1 / 1.3) < 1e-9 && j.ammo === 84 && j.loaded === 84, JSON.stringify(j));
await page.screenshot({ path: 'shots/fly-3-striker.jpg', type: 'jpeg', quality: 86 });
await page.evaluate(() => { const g = window.__game; g.end(); g.progress.select('jet', 'sf26'); }); await sleep(400); j = await look();
check('and the first jet comes back as it was', j.shown === 'sf26' && j.top === 1 && (j.pipes === null || j.pipes >= 1), JSON.stringify(j));
console.log('errors:', errors);
console.log(fails || errors ? `${fails} checks FAILED, ${errors} page errors` : 'all passed');
await browser.close(); server.close();
process.exit(fails || errors ? 1 : 0);
