// The hangar's hall in the real game (round 16): it stands, what it costs, what is given back, and six pictures of it (shots/hall-*.jpg).
// usage: flock -w 300 /tmp/chrome.lock timeout 240 node tools/hangarhalltest.chrome.mjs [closer] [dark] [won] [port]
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
const base = `http://localhost:${server.address().port}/index.html`;
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--hide-scrollbars'] });
let errors = 0, fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function newPage(w, h) {
  const page = await browser.newPage();
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await page.setRequestInterception(true);
  page.on('request', req => {
    const m = req.url().match(/cdn\.jsdelivr\.net\/npm\/three@[^/]+\/build\/(.+)$/);
    if (m) return req.respond({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(threeDir, m[1])) });
    req.continue();
  });
  page.on('pageerror', err => { errors++; console.log('[pageerror]', String(err).slice(0, 600)); });
  page.on('console', msg => { const t = msg.text(); if (msg.type() === 'error' && !/404|GPU stall|ERR_/.test(t)) { errors++; console.log('[console error]', t.slice(0, 400)); } });
  return page;
}


// the hall in the real game: what it costs, that all of it is given back, and how it looks
const [w, h] = [844, 390], page = await newPage(w, h), t0 = Date.now(), note = s => console.log(Math.round((Date.now() - t0) / 1000) + ' s', s);
await page.goto(`${base}?nosw=1&still=1`, { waitUntil: 'load', timeout: 120000 });
await page.waitForFunction('window.__ready === true', { timeout: 300000 }); note('ready');
const mem = () => page.evaluate(() => { const r = window.__flight.game.renderer ?? window.__flight.game.jet.renderer; return { ...r.info.memory }; });
await page.evaluate(() => window.__flight.game.hangar.works.fetchHall().then(r => !!r?.ok)); note('the hall is here'); const before = await mem();
const see = async (file, o = {}, port) => { if (port) await page.setViewport({ width: port[0], height: port[1], deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const r = await page.evaluate(async (w, h, o) => { const g = window.__flight.game, H = g.hangar; if (o.open) H.open({ tab: 'jets', snap: true, ...(o.jet ? { jet: o.jet } : {}) }); if (o.show) { if (H.closer) { H.lookCloser(false); H.view.look = 0; } const b = document.querySelector(`[data-jet="${o.show}"]`); b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); b.focus(); b.click(); await new Promise(r => setTimeout(r, 60)); } if (o.closer) { H.lookCloser(true); H.view.look = 1; await new Promise(r => setTimeout(r, 380)); } if (o.lamps) { H.works.lampsUp(); }
    for (let k = 0; k < (o.settle ?? 12); k++) { g.jet.update(0.05, g.flight); } let r; for (let k = 0; k < (o.frames ?? 2); k++) { H.works.frame(o.dt ?? 0.05, g.camera); r = window.__flight.still({ w, h, cam: 'orbit', orbit: o.orbit ?? g.rig.orbit, dt: o.dt ?? 0.05 }); }
    const R = g.renderer ?? g.jet.renderer; return { calls: R.info.render.calls, tris: R.info.render.triangles, up: !!H.works.room?.up, sees: H.works.room?.sees, clouds: g.world?.cloudsOn, jet: g.jet.airframe, paint: g.jet.paintId, cam: g.camera ? g.camera.position.distanceTo(g.flight.pos).toFixed(1) : null, mem: { ...R.info.memory } }; }, ...(port ?? [w, h]), o);
  if (file) { if (o.ui !== 0) await new Promise(r => setTimeout(r, 400)); await page.screenshot({ path: 'shots/' + file, type: 'jpeg', quality: 88 }); } note((file ?? '-') + ' ' + JSON.stringify(r)); return r; };
const only = process.argv.slice(2), on = n => !only.length || only.includes(n);
const a = await see('hall-1.jpg', { open: 1, orbit: 2.5, frames: 2 });
check('the hall stands round the aircraft, and no cloud is drawn behind it', a.up && a.clouds === false, JSON.stringify(a));
if (on('dark')) { await see('hall-3.jpg', { show: 'sv21', settle: 60, orbit: 2.3, frames: 3, dt: 0.4 }); }
if (on('won')) { await see('hall-4.jpg', { lamps: 1, orbit: 2.3, frames: 2, dt: 0.3 }); await see('hall-5.jpg', { orbit: 2.3, frames: 3, dt: 1.6 }); }
if (on('closer')) await see('hall-2.jpg', { closer: 1, orbit: 0.7, frames: 3, dt: 0.4 });
if (on('port')) await see('hall-6.jpg', { show: 'sf26', settle: 60, orbit: 2.0, frames: 3, dt: 0.5 }, [390, 844]);
const after = await page.evaluate(() => { const g = window.__flight.game; g.hangar.close(); window.__flight.still({ w: 390, h: 844, cam: 'orbit', orbit: 1, dt: 0.05 }); const R = g.renderer ?? g.jet.renderer; return { up: !!g.hangar.works.room?.up, clouds: g.world?.cloudsOn, env: g.jet.studioEnv === g.hangar.works.room?.was, ...R.info.memory }; });
check('shut: the hall is gone, the clouds are back, its pictures are given back', !after.up && after.clouds !== false && after.env, JSON.stringify({ before, after }));
check('no page errors', errors === 0, String(errors));
await browser.close(); server.close(); console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0);
