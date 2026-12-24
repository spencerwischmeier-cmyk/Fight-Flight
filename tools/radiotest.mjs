// A live fight flown by a stand-in pilot, with the sound on: lists what the radio said and when, and counts the effects.
// usage: node tools/radiotest.mjs <seconds>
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
await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&q=smooth`, { waitUntil: 'load' });
await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 240000 });
const fly = await (await page.$('#fly')).boundingBox();
await page.touchscreen.tap(fly.x + fly.width / 2, fly.y + fly.height / 2);          // a real tap, so the sound may start
await page.waitForFunction('window.__game.sound.state === "ready"', { timeout: 30000 });
await page.evaluate(() => { const G = window.__game, S = G.sound; window.__log = []; S._note = (kind, name) => window.__log.push([+G.combat.now.toFixed(1), kind, name]);
  const sub = S.onSubtitle; window.__subs = 0; S.onSubtitle = (...a) => { if (a[0]) window.__subs++; sub(...a); }; });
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
    if (!document.body.classList.contains('flying')) return;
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

const seconds = +(process.argv[2] ?? 60);
await sleep(seconds * 1000);
const out = await page.evaluate(() => ({ log: window.__log, now: +window.__game.combat.now.toFixed(1), subs: window.__subs, kills: window.__game.combat.player.kills, losses: window.__game.combat.player.losses, wave: window.__game.combat.wave, voices: window.__game.sound.bytes.size }));
const said = out.log.filter(e => e[1] === 'say'), played = {}, tones = {};
for (const e of out.log) if (e[1] === 'play') played[e[2]] = (played[e[2]] ?? 0) + 1; else if (e[1] === 'tone') tones[e[2]] = (tones[e[2]] ?? 0) + 1;
console.log(`${out.now} s of flying: wave ${out.wave}, ${out.kills} kills, ${out.losses} losses; ${said.length} lines spoken (${(said.length / out.now * 60).toFixed(1)} a minute), ${out.subs} shown on screen; ${out.voices} voice clips downloaded`);
console.log('radio:', said.map(e => `${e[0]} ${e[2]}`).join(' | '));
console.log('effects:', JSON.stringify(played), 'tones:', JSON.stringify(tones));
console.log('errors:', errors);
await browser.close();
server.close();
