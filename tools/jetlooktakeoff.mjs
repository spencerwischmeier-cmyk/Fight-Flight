// The LOOK bot's own look at the take-off film (the FEEL bot's tools/takeofflook.mjs, cut down): for each aircraft
// the landing lamp from the first shot's low camera, the legs on their way up at five moments, and the first frame
// of the flight after the cut. One short run of headless Chrome; the page's frames are stepped by hand.
// usage: flock -w 300 /tmp/chrome.lock node tools/jetlooktakeoff.mjs [ids, comma separated] [name]   -> shots/<name>-<id>-<n>.jpg, one line of numbers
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
const ids = (process.argv[2] ?? 'tb12,vg31,bw52').split(','), name = process.argv[3] ?? 'takeoff', W = 844, H = 390;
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
// The page's frames are ours to call (the arsenal bot's trick): on a timer until the game is ready, then only when asked.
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
  // step the film on to `t` seconds in (or to its end), then draw
  window.__filmTo = (t, draw = 6) => {
    const F = window.__game.takeoff; let n = 0;
    while (F.on && F.t < t - 0.034 && n++ < 900) window.__step(1, 33.3, 0);
    if (F.on) window.__step(draw, 4, draw);          // (drawn a few times over, close together: the cloud picture needs frames to settle after a cut)
    const f = window.__game.flight, j = window.__game.jet;
    return { on: F.on, t: +F.t.toFixed(2), shot: F.shot, phase: F.now.phase, v: Math.round(f.speed), up: +(F.now.up ?? 0).toFixed(1), pitch: +(f.pitch * 57.3).toFixed(1), gear: f.gear, legs: +j.inputs.now.gear.toFixed(3), drawn: j.movers.filter(m => m.gearOnly && m.mesh.visible).length, lamp: +(j.landingOn ?? -1).toFixed(2), view: window.__game.rig.mode };
  };
});
const t0 = Date.now(), out = {};
await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&takeoff=1`, { waitUntil: 'load' });
await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 200000 });
out.loadS = +((Date.now() - t0) / 1000).toFixed(1);
for (const id of ids) {
  const o = out[id] = { stills: [] };
  o.begun = await page.evaluate(id => {
    const G = window.__game, P = G.progress, before = { x: Math.round(G.flight.pos.x), y: Math.round(G.flight.pos.y), z: Math.round(G.flight.pos.z) };
    if (P && !P.owns('jet', id)) P.record.owned.jets.push(id);
    P?.select('jet', id);
    G.begin({ mode: 'free' });
    window.__step(2, 16.7, 0);
    const F = G.takeoff, pl = F.plan;
    // (the legs sent up evenly over two and a half seconds from just after the wheels leave the ground, as the film
    // will send them from round 8: the film in this copy may still send them all at once)
    if (pl && !pl.evenGear) { const at0 = pl.at; pl.evenGear = true; pl.at = (t, out) => { const o = at0(t, out); o.gear = Math.min(1, Math.max(0, 1 - (t - pl.lift - 0.1) / 2.5)); return o; }; }
    return { on: F.on, jet: G.jet.airframe ?? G.jet.airframeId, before, plan: pl ? { brakes: pl.brakes, rotate: +pl.rotate.toFixed(2), lift: +pl.lift.toFixed(2), gearUp: +pl.gearUp.toFixed(2), end: +pl.end.toFixed(2) } : null, film: document.body.classList.contains('film'), skipShown: !document.getElementById('film-skip').hidden, card: !document.getElementById('takeoff').hidden };
  }, id);
  const pl = o.begun.plan;
  if (!o.begun.on || !pl) continue;
  const at = [1.0, pl.lift + 0.1, pl.lift + 0.7, pl.lift + 1.3, pl.lift + 1.9, pl.lift + 2.5, pl.end - 0.04];
  for (let i = 0; i < at.length; i++) {
    o.stills.push(await page.evaluate(t => window.__filmTo(t), at[i]));
    await page.screenshot({ path: `shots/${name}-${id}-${i + 1}.jpg`, type: 'jpeg', quality: 88 });
  }
  // to the end of the film, then the first frames of the flight itself
  o.after = await page.evaluate(() => {
    const G = window.__game; window.__filmTo(99, 0); window.__step(3, 16.7, 3);
    const f = G.flight;
    return { on: G.takeoff.on, gear: f.gear, legs: +G.jet.inputs.now.gear.toFixed(3), drawn: G.jet.movers.filter(m => m.gearOnly && m.mesh.visible).length, lamp: +(G.jet.landingOn ?? -1).toFixed(2), pos: { x: Math.round(f.pos.x), y: Math.round(f.pos.y), z: Math.round(f.pos.z) }, v: Math.round(f.speed), view: G.rig.mode, film: document.body.classList.contains('film'), skipShown: !document.getElementById('film-skip').hidden, hud: getComputedStyle(document.getElementById('hud')).display };
  });
  await page.screenshot({ path: `shots/${name}-${id}-8.jpg`, type: 'jpeg', quality: 88 });
  await page.evaluate(() => { window.__game.end(); window.__step(2, 16.7, 0); });
}
// a skip: a key half way down the runway goes straight to the flight
out.skip = await page.evaluate(() => {
  const G = window.__game; G.begin({ mode: 'free' }); window.__step(2, 16.7, 0); window.__filmTo(3, 0);
  const was = G.takeoff.on; window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ' })); window.__step(2, 16.7, 0);
  const r = { was, on: G.takeoff.on, gear: G.flight.gear, legs: +G.jet.inputs.now.gear.toFixed(3), drawn: G.jet.movers.filter(m => m.gearOnly && m.mesh.visible).length, y: Math.round(G.flight.pos.y), film: document.body.classList.contains('film') }; G.end(); return r;
});
out.tookS = +((Date.now() - t0) / 1000).toFixed(1);
console.log(JSON.stringify(out));
console.log(`errors: ${errors}`);
await browser.close(); server.close();
