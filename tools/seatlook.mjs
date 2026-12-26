// The view from the seat in the real page, in one short run of headless Chrome: any aircraft, sky, heading and look, each picture as the player has it
// (flight display and all), on one sheet, with a line of numbers. The page's frames are stepped by hand. (Without a browser, any time: tools/seatlab.mjs.)
// usage: timeout 280 node tools/seatlook.mjs shots/x.jpg '[{"id":"sj50","sky":"noon","hdg":60,"bank":20,"climb":2,"yaw":-30,"pitch":-15,"wet":1,"damage":70,"high":1800}]' [columns]     W=640 H=300 before it: the size of one picture
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
fs.mkdirSync('shots', { recursive: true });
const root = path.resolve(import.meta.dirname, '..'), threeDir = path.resolve(import.meta.dirname, '../node_modules/three/build');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  const f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  fs.readFile(f, (err, data) => { if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); res.end(data); });
});
await new Promise(r => server.listen(0, r));
const [, , sheet = 'shots/seats.jpg', listText = '[{}]', cols = '2'] = process.argv, list = JSON.parse(listText), W = +(process.env.W ?? 640), H = +(process.env.H ?? 300);
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--hide-scrollbars', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage();
await page.setViewport({ width: W, height: H, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
await page.setRequestInterception(true);
page.on('request', req => {
  const m = req.url().match(/cdn\.jsdelivr\.net\/npm\/three@[^/]+\/build\/(.+)$/);
  if (m) return req.respond({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(threeDir, m[1])) });
  req.continue();
});
let errors = 0;
page.on('pageerror', err => { errors++; console.log('[pageerror]', String(err).slice(0, 600)); });
page.on('console', msg => { if (msg.type() === 'error' && !/GPU stall|fallback to software|Automatic fallback|404|Failed to load resource/.test(msg.text())) console.log('[console error]', msg.text().slice(0, 300)); });
await page.evaluateOnNewDocument(() => {
  const q = [];
  window.requestAnimationFrame = cb => { q.push(cb); return q.length; };
  window.cancelAnimationFrame = () => {};
  const pump = now => { for (const cb of q.splice(0)) cb(now); };
  setInterval(() => { if (!window.__manual) pump(performance.now()); }, 16);
  // n frames of ms each; only the last `draw` of them are drawn
  window.__step = (n, ms = 33.3, draw = 0) => {
    const R = window.__game.renderer, render = R.render;
    window.__manual = true;
    window.__now = window.__now || performance.now();
    for (let i = 0; i < n; i++) {
      R.render = i >= n - draw ? render : () => {};
      window.__now += ms;
      try { pump(window.__now); } finally { R.render = render; }
    }
  };
  // how far inside the plate's edges the display's boxes sit, in px (negative: cut off), with the fit and without it
  window.__fitOf = () => {
    const G = window.__game, H = G.hud, c = H._c, f = G.flight, cam = G.camera, D = Math.PI / 180;
    if (!H.glass) return null;
    const gw = Math.hypot(c[2] - c[0], c[3] - c[1]), V = f.pos.clone(), sp = gw * 0.055;
    const at = (az, el) => { const ce = Math.cos(el); V.set(Math.sin(az) * ce, Math.sin(el), -Math.cos(az) * ce).applyQuaternion(f.quat).multiplyScalar(3000).add(cam.position); const p = H._project(V, cam); return [p.x, p.y]; };
    const onLine = (x0, y0, x1, y1, y) => x0 + (x1 - x0) * (y - y0) / (y1 - y0);
    const m = (kx, ky) => { const L = at(-9.2 * D * kx, -0.8 * D), R = at(8.9 * D * kx, -0.8 * D), T = at(0, 9.3 * D * ky);
      return { left: Math.round(L[0] - gw * 0.095 - 1 - onLine(c[0], c[1], c[6], c[7], L[1])), right: Math.round(onLine(c[2], c[3], c[4], c[5], R[1]) - (R[0] + gw * 0.1225 + 1)), top: Math.round((T[1] - gw * 0.05 - 1) - (c[5] + c[7]) / 2), foot: Math.round((c[1] + c[3]) / 2 - (L[1] + 3.2 * sp)) }; };
    return { gw: Math.round(gw), fs: H._fs, now: m(H._kx, H._ky), was: m(1, 1) };
  };
});
const t0 = Date.now(), files = [], since = () => ((Date.now() - t0) / 1000).toFixed(1);
const lay = () => files.length && spawnSync('montage', [...files, '-tile', cols + 'x', '-geometry', '+2+2', '-quality', '92', sheet]);
process.on('SIGTERM', () => { lay(); browser.close(); process.exit(1); });
await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&takeoff=0${process.env.Q ? '&q=' + process.env.Q : ''}`, { waitUntil: 'load' });
await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 200000 });
console.log('loaded', since(), 's'); let sky = null;
for (const [i, s] of list.entries()) {
  const fresh = s.sky !== sky; sky = s.sky;
  const said = await page.evaluate(async (s, fresh) => {
    const G = window.__game, P = G.progress, id = s.id ?? 'sf26', D = Math.PI / 180, F = G.flight;
    const here = (await import('/src/aircraft/index.js')); await here.wantShape(id);
    if (P && !P.owns('jet', id)) P.record.owned.jets.push(id);
    if (fresh) { G.scenery?.setHomeSky?.(s.sky ?? 'noon'); }
    P?.select('jet', id); G.begin({ mode: 'free' }); G.combat.setEnabled?.(!!s.foes);
    if (fresh) G.scenery?.setSky(s.sky ?? 'noon');
    if (G.jet.airframe !== id) G.jet.setAirframe(id);
    G.jet.paintNow?.(); G.rig.mode = 'cockpit';
    const lie = () => { F.heading = (s.hdg ?? 0) * D; F.pitch = (s.climb ?? 1) * D; F.bank = (s.bank ?? 0) * D; F._sync?.(); G.rig.q?.copy(F.quat); G.rig.lookYaw = -(s.yaw ?? 0) * D; G.rig.lookPitch = (s.pitch ?? 0) * D; if (s.damage != null) G.combat.player.damage = s.damage; if (s.wet != null && G.scenery) try { G.scenery.wet = s.wet; } catch (e) {} };
    F.pos.y = s.high ?? 1500; if (s.at) { F.pos.x = s.at[0]; F.pos.z = s.at[1]; } lie(); window.__step(fresh ? 10 : 3, 16.7, 0); for (let k = 0; k < (s.draw ?? 3); k++) { lie(); window.__step(1, 8, 1); }
    const r = G.renderer.info.render; return JSON.stringify({ id: G.jet.airframe, lamp: +G.jet.cockpit.flood.intensity.toFixed(2), fit: window.__fitOf(), calls: r.calls, tris: r.triangles });
  }, s, fresh);
  const f = `/tmp/seatlook-${i}.jpg`; await page.screenshot({ path: f, type: 'jpeg', quality: 92 }); files.push(f); console.log(since(), s.sky ?? '', said); lay();
  await page.evaluate(() => { window.__game.end(); window.__step(1, 16.7, 0); });
}
console.log(`errors: ${errors}`); lay(); await browser.close(); server.close(); process.exit(errors ? 1 : 0);
