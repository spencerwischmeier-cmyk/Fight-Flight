// A live fight: the real frame loop, a stand-in controller, and a simple pilot that works the sticks and buttons.
// usage: node tools/fight.mjs <seconds> <width> <height> [prefix]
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
const secs = +(process.argv[2] ?? 40), W = +(process.argv[3] ?? 640), H = +(process.argv[4] ?? 296), prefix = process.argv[5] ?? 'shots/live';
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage'] });
const page = await browser.newPage();
await page.setViewport({ width: W, height: H, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
await page.setRequestInterception(true);
page.on('request', req => {
  const m = req.url().match(/cdn\.jsdelivr\.net\/npm\/three@[^/]+\/build\/(.+)$/);
  if (m) return req.respond({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(threeDir, m[1])) });
  req.continue();
});
const errors = [];
page.on('pageerror', err => { errors.push(String(err).slice(0, 600)); console.log('[pageerror]', String(err).slice(0, 600)); });
page.on('console', msg => { const t = msg.text(); if (msg.type() === 'error' && !/404|GPU stall/.test(t)) { errors.push(t.slice(0, 400)); console.log('[console error]', t.slice(0, 400)); } });
await page.evaluateOnNewDocument(() => {
  window.__pad = { id: 'DualSense Wireless Controller (STANDARD GAMEPAD)', connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 18 }, () => ({ pressed: false, value: 0 })) };
  navigator.getGamepads = () => [window.__pad];
});
const sleep = ms => new Promise(r => setTimeout(r, ms));
await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&q=smooth&rate=1`, { waitUntil: 'load' });
await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 240000 });
await sleep(500);
await page.screenshot({ path: `${prefix}-0-start.jpg`, type: 'jpeg', quality: 85 });
// the pilot: runs inside the page once a frame, and only touches the stand-in controller
await page.evaluate(() => {
  const pad = window.__pad, set = (i, v) => { pad.buttons[i] = { pressed: v > 0.5, value: v }; };
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  let n = 0, started = false;
  window.__events = [];
  const pilot = () => {
    requestAnimationFrame(pilot);
    n++;
    const G = window.__game;
    if (!G) return;
    if (!started) { set(0, n % 20 < 10 ? 1 : 0); if (document.body.classList.contains('flying')) { started = true; set(0, 0); } return; }
    const { flight, combat } = G, t = combat.target;
    let x = 0, y = 0, boost = 0, brake = 0;
    if (t) {
      // steer by where the target sits from the cockpit
      const v = t.pos.clone().sub(flight.pos), d = v.length();
      const ex = Math.atan2(v.dot(flight.right), v.dot(flight.forward)), ey = Math.asin(Math.max(-1, Math.min(1, v.dot(flight.up) / Math.max(d, 1))));
      x = Math.max(-1, Math.min(1, ex * 3)); y = Math.max(-1, Math.min(1, ey * 3));
      if (d > 2600 && Math.abs(ex) < 0.5) boost = 1;
      if (d < 900 && Math.abs(ex) > 0.6) brake = 1;
    }
    if (flight.pos.y < 500 && flight.forward.y < 0.1) { y = flight.up.y > 0 ? 1 : -1; x = 0; }
    let near = 1e9;
    for (const m of combat.missiles) if (m.alive && m.target && m.target.isPlayer) near = Math.min(near, m.pos.distanceTo(flight.pos));
    if (near < 1500) { x = x >= 0 ? 1 : -1; y = 0.3; }                // break
    pad.axes = [x, y, 0, 0];
    set(7, boost); set(6, brake);
    set(1, combat.locked && n % 6 < 3 ? 1 : 0);                        // circle: missile
    set(2, near < 900 && n % 30 < 3 ? 1 : 0);                          // square: flares
  };
  requestAnimationFrame(pilot);
});
const info = () => page.evaluate(() => {
  const G = window.__game, P = G.combat.player;
  return { t: +G.combat.now.toFixed(1), fps: document.getElementById('fps').textContent.trim(), wave: G.combat.wave, alive: G.combat.alive, kills: P.kills, losses: P.losses, dmg: P.damage, ammo: P.ammo, flares: P.flares,
    inbound: G.combat.inbound, locked: G.combat.locked, pos: G.flight.pos.toArray().map(Math.round), cls: document.body.className, toast: document.getElementById('toast').textContent,
    stat: document.getElementById('stat').innerText.replace(/\s+/g, ' ') };
});
const t0 = Date.now();
let k = 1;
while (Date.now() - t0 < secs * 1000) {
  await sleep(+(process.argv[6] ?? 5000));
  const i = await info();
  console.log(JSON.stringify(i));
  await page.screenshot({ path: `${prefix}-${k++}.jpg`, type: 'jpeg', quality: 85 });
}
console.log('errors:', errors.length);
await browser.close(); server.close();
