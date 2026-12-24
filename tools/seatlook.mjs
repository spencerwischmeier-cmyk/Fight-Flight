// The view from every seat in the real page, in one short run of headless Chrome (round 8): each aircraft's own
// cockpit at dusk and at noon with the flight display on its plate, how far inside the plate's edges the tapes and
// the heading sit (and where they sat before the display was fitted to the plate), the strength of the instrument
// lighting, and the Settings sheet with a controller's Rumble row. The page's frames are stepped by hand.
// usage: flock -w 300 /tmp/chrome.lock node tools/seatlook.mjs [ids, comma separated] [name] [skies]   -> shots/<name>-<sky>-<id>.jpg, shots/<name>-<sky>.jpg, one line of numbers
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
const ids = (process.argv[2] || 'sf26,dl9,st44,cj3,tb12,aj8,vg31,fs17,bw52').split(','), name = process.argv[3] ?? 'seat', skies = (process.argv[4] ?? 'dusk,noon').split(','), W = 844, H = 390;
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
const sleep = ms => new Promise(r => setTimeout(r, ms));
const t0 = Date.now(), out = {};
await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&takeoff=0&q=smooth`, { waitUntil: 'load' });
await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 200000 });
out.loadS = +((Date.now() - t0) / 1000).toFixed(1);
await page.waitForFunction('window.__game.skiesAsked', { timeout: 30000 }).catch(() => {});
// the Settings sheet from the title, a phone on its side: as it is, then with a controller's Rumble row (and the sky row and Full screen)
const fit = () => page.evaluate(() => { const m = document.getElementById('menu'), s = m.querySelector('.sheet').getBoundingClientRect(), seen = e => e.getClientRects().length > 0, box = id => { const r = document.getElementById(id).getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; };
  return { h: innerHeight, sheet: [Math.round(s.top), Math.round(s.bottom)], scrolls: m.scrollHeight > m.clientHeight + 1, rows: [...m.querySelectorAll('.col')].map(c => [...c.querySelectorAll('.row')].filter(seen).length), rumble: box('row-rumble'), takeoff: box('row-takeoff'),
    small: [...m.querySelectorAll('button')].filter(seen).filter(b => { const q = b.getBoundingClientRect(); return q.height < 43.5 || q.width < 43.5; }).length }; });
await page.evaluate(() => document.getElementById('settings-open').click()); await sleep(250);
out.settings = await fit();
await page.evaluate(() => { for (const id of ['row-rumble', 'row-sky', 'fullscreen']) { const e = document.getElementById(id); e.dataset.was = e.hidden ? '1' : ''; e.hidden = false; } }); await sleep(150);
out.settingsRumble = await fit();
await page.screenshot({ path: `shots/${name}-settings.jpg`, type: 'jpeg', quality: 85 });
await page.setViewport({ width: 667, height: 375, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); await sleep(300);
out.settingsRumble667 = await fit();
await page.setViewport({ width: W, height: H, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); await sleep(300);
await page.evaluate(() => { for (const id of ['row-rumble', 'row-sky', 'fullscreen']) { const e = document.getElementById(id); e.hidden = e.dataset.was === '1'; } document.getElementById('resume').click(); });
for (const sky of skies) {
  out[sky] = {};
  for (const id of ids) {
    out[sky][id] = await page.evaluate((id, sky) => {
      const G = window.__game, P = G.progress;
      if (P && !P.owns('jet', id)) P.record.owned.jets.push(id);
      P?.select('jet', id);
      G.begin({ mode: 'free' });
      G.combat.setEnabled?.(false);
      const change = G.scenery?.sky !== sky; if (change) G.scenery?.setSky(sky);
      G.rig.mode = 'cockpit';
      const C = G.jet.cockpit, v0 = C.screens.map(s => s.tex.version);
      window.__step(1, 16.7, 1);
      const first = C.screens.map((s, i) => s.tex.version - v0[i]);       // (1 for every screen this cockpit shows: drawn on the first look)
      window.__step(change ? 14 : 3, 16.7, 0); window.__step(5, 8, 5);
      const H = G.hud;
      return { jet: G.jet.airframe ?? G.jet.airframeId, kx: +H._kx.toFixed(3), ky: +H._ky.toFixed(3), sight: H.sight, lamp: +C.flood.intensity.toFixed(2), first, live: C.live, fit: window.__fitOf() };
    }, id, sky);
    await page.screenshot({ path: `shots/${name}-${sky}-${id}.jpg`, type: 'jpeg', quality: 88, clip: { x: 222, y: 30, width: 400, height: 360 } });
    await page.evaluate(() => { window.__game.end(); window.__step(1, 16.7, 0); });
  }
}
out.tookS = +((Date.now() - t0) / 1000).toFixed(1);
console.log(JSON.stringify(out));
console.log(`errors: ${errors}`);
await browser.close(); server.close();
