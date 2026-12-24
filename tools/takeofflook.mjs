// The take-off film in the real page, in one short run of headless Chrome: five stills along it for each of three
// aircraft (a small one, the swing-wing, the flying wing), with the page's frames stepped by hand so nine seconds
// of film take a few (frames nobody looks at are worked out and not drawn).
// usage: flock -w 300 /tmp/chrome.lock node tools/takeofflook.mjs [ids, comma separated] [name] [brief]   -> shots/<name>-<id>-<n>.jpg, one line of numbers
// ('brief', round 8: two stills an aircraft, so all nine fit one short run: the tracking shot, and in the air with the
// legs half way home; then the tracking shot upright for the last aircraft, the tool buttons during the film, a press on
// the first frame, and a Restart)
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
const ids = (process.argv[2] ?? 'tb12,vg31,bw52').split(','), name = process.argv[3] ?? 'takeoff', brief = process.argv[4] === 'brief', W = 844, H = 390;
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
    return { on: F.on, t: +F.t.toFixed(2), shot: F.shot, phase: F.now.phase, v: Math.round(f.speed), up: +(F.now.up ?? 0).toFixed(1), pitch: +(f.pitch * 57.3).toFixed(1), gear: +f.gear.toFixed(3), tools: getComputedStyle(document.querySelector('.tools') ?? document.body).opacity, legs: +(j.pose?.gear ?? j.mount?.now?.gear ?? -1).toFixed?.(2), view: window.__game.rig.mode };
  };
});
const t0 = Date.now(), out = {};
await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&takeoff=1`, { waitUntil: 'load' });
await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 200000 });
out.loadS = +((Date.now() - t0) / 1000).toFixed(1);
out.row = await page.evaluate(() => { const r = document.getElementById('row-takeoff'); return { there: !!r, on: document.querySelector('[data-takeoff="1"]')?.getAttribute('aria-pressed'), webdriver: navigator.webdriver }; });
// the Settings sheet from the title: the Take-off row is there, the sheet fits, the switch is kept
const fit = () => page.evaluate(() => { const m = document.getElementById('menu'), s = m.querySelector('.sheet').getBoundingClientRect(), r = document.getElementById('row-takeoff'), seen = e => e.getClientRects().length > 0;
  return { h: innerHeight, sheet: [Math.round(s.top), Math.round(s.bottom)], scrolls: m.scrollHeight > m.clientHeight + 1, row: seen(r), rows: [...m.querySelectorAll('.col')].map(c => [...c.querySelectorAll('.row')].filter(seen).length),
    small: [...m.querySelectorAll('button')].filter(seen).filter(b => { const q = b.getBoundingClientRect(); return q.height < 43.5 || q.width < 43.5; }).length }; });
await page.evaluate(() => document.getElementById('settings-open').click());
await new Promise(r => setTimeout(r, 250));
out.settings844 = await fit();
await page.screenshot({ path: `shots/${name}-settings.jpg`, type: 'jpeg', quality: 85 });
out.switch = await page.evaluate(() => { const off = document.querySelector('[data-takeoff="0"]'), on = document.querySelector('[data-takeoff="1"]'); off.click(); const a = [off.getAttribute('aria-pressed'), window.__game.store.get('takeoff', '?')]; on.click(); return { off: a, on: [on.getAttribute('aria-pressed'), window.__game.store.get('takeoff', '?')] }; });
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); await new Promise(r => setTimeout(r, 500));
out.settings390 = await fit();
await page.setViewport({ width: W, height: H, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); await new Promise(r => setTimeout(r, 500));
await page.evaluate(() => document.getElementById('resume').click());
for (const id of ids) {
  const o = out[id] = { stills: [] };
  o.begun = await page.evaluate(id => {
    const G = window.__game, P = G.progress, before = { x: Math.round(G.flight.pos.x), y: Math.round(G.flight.pos.y), z: Math.round(G.flight.pos.z) };
    if (P && !P.owns('jet', id)) P.record.owned.jets.push(id);
    P?.select('jet', id);
    G.begin({ mode: 'free' });
    window.__step(2, 16.7, 0);
    const F = G.takeoff, pl = F.plan;
    return { on: F.on, jet: G.jet.airframe ?? G.jet.airframeId, before, plan: pl ? { brakes: pl.brakes, rotate: +pl.rotate.toFixed(2), lift: +pl.lift.toFixed(2), gearUp: +pl.gearUp.toFixed(2), end: +pl.end.toFixed(2) } : null, film: document.body.classList.contains('film'), skipShown: !document.getElementById('film-skip').hidden, card: !document.getElementById('takeoff').hidden };
  }, id);
  const pl = o.begun.plan;
  if (!o.begun.on || !pl) continue;
  const at = brief ? [pl.brakes + 0.9 + 0.55 * (pl.rotate - pl.brakes - 0.9), pl.gearUp + 1.25] : [1.0, pl.brakes + 0.9 + 0.55 * (pl.rotate - pl.brakes - 0.9), pl.lift - 0.04, pl.lift + 0.7, pl.gearUp + 0.8];
  for (let i = 0; i < at.length; i++) {
    o.stills.push(await page.evaluate((t, d) => window.__filmTo(t, d), at[i], brief ? 4 : 6));
    await page.screenshot({ path: `shots/${name}-${id}-${i + 1}.jpg`, type: 'jpeg', quality: 88 });
  }
  // to the end of the film, then the first frames of the flight itself
  o.after = await page.evaluate(() => {
    const G = window.__game; window.__filmTo(99, 0); window.__step(3, 16.7, 3);
    const f = G.flight;
    return { on: G.takeoff.on, gear: f.gear, pos: { x: Math.round(f.pos.x), y: Math.round(f.pos.y), z: Math.round(f.pos.z) }, v: Math.round(f.speed), view: G.rig.mode, film: document.body.classList.contains('film'), skipShown: !document.getElementById('film-skip').hidden, hud: getComputedStyle(document.getElementById('hud')).display };
  });
  if (id === ids[0] && !brief) await page.screenshot({ path: `shots/${name}-${id}-6.jpg`, type: 'jpeg', quality: 88 });
  await page.evaluate(() => { window.__game.end(); window.__step(2, 16.7, 0); });
}
if (brief) {
  // upright: the tracking shot holds the whole aircraft (the last one asked for)
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); await new Promise(r => setTimeout(r, 400));
  out.upright = await page.evaluate(() => { const G = window.__game; G.begin({ mode: 'free' }); window.__step(2, 16.7, 0); const pl = G.takeoff.plan; return pl ? window.__filmTo(pl.brakes + 0.9 + 0.6 * (pl.rotate - pl.brakes - 0.9), 4) : null; });
  await page.screenshot({ path: `shots/${name}-upright.jpg`, type: 'jpeg', quality: 86 });
  await page.evaluate(() => { window.__game.end(); window.__step(2, 16.7, 0); });
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); await new Promise(r => setTimeout(r, 400));
  // a press on the very first frame ends it; a Restart (the flight ended and begun again in one breath) shows no film; a flight begun later does
  out.first = await page.evaluate(() => { const G = window.__game; G.begin({ mode: 'free' }); const was = G.takeoff.on; window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ' })); const on = G.takeoff.on; window.__step(2, 16.7, 0); return { was, on, film: document.body.classList.contains('film'), gear: G.flight.gear, y: Math.round(G.flight.pos.y) }; });
  out.restart = await page.evaluate(() => { const G = window.__game; G.end(); G.begin({ mode: 'free' }); const r = { on: G.takeoff.on, film: document.body.classList.contains('film') }; window.__step(2, 16.7, 0); G.end(); return r; });
  await new Promise(r => setTimeout(r, 450));
  out.later = await page.evaluate(() => { const G = window.__game; G.begin({ mode: 'free' }); const r = { on: G.takeoff.on }; window.__step(2, 16.7, 0); G.end(); window.__step(1, 16.7, 0); return r; });
  await new Promise(r => setTimeout(r, 450));
}
// a skip: a key half way down the runway goes straight to the flight
out.skip = await page.evaluate(() => {
  const G = window.__game; G.begin({ mode: 'free' }); window.__step(2, 16.7, 0); window.__filmTo(3, 0);
  const was = G.takeoff.on; window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ' })); window.__step(2, 16.7, 0);
  const r = { was, on: G.takeoff.on, gear: G.flight.gear, y: Math.round(G.flight.pos.y), film: document.body.classList.contains('film') }; G.end(); return r;
});
// a real low pass: held down over open water for six seconds, then a picture from the chase view
out.low = await page.evaluate(() => {
  const G = window.__game, f = G.flight; G.begin({ mode: 'free' }); window.__step(2, 16.7, 0); window.__filmTo(3, 0);
  window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ' })); window.__step(2, 16.7, 0);
  G.combat.setEnabled?.(false);
  const sea = G.scenery?.heightAt?.(f.pos.x, f.pos.z) ?? 0;
  f.pos.y = 200; f.pitch = -0.2; f._sync();
  const push = { x: 0, y: -0.45, yaw: 0, boost: 1, brake: 0, level: false, highG: false, gun: false, lookX: 0, lookY: 0, lookActive: false, lookDX: 0, lookDY: 0 };
  let low = Infinity;
  for (let i = 0; i < 480; i++) { f.update(1 / 60, push); G.jet.update(1 / 60, f); low = Math.min(low, f.pos.y); }
  window.__step(40, 16.7, 8);
  const r = { sea, low: +low.toFixed(2), y: +f.pos.y.toFixed(1), floor: +f.floor.toFixed(1), cam: +G.camera.position.y.toFixed(1), wet: +(G.jet.wet ?? -1).toFixed(2), v: Math.round(f.speed), view: G.rig.mode, pauseRow: (G.setPaused(true), document.getElementById('row-takeoff').getClientRects().length) };
  G.setPaused(false); return r;
});
await page.screenshot({ path: `shots/${name}-low.jpg`, type: 'jpeg', quality: 88 });
out.tookS = +((Date.now() - t0) / 1000).toFixed(1);
console.log(JSON.stringify(out));
console.log(`errors: ${errors}`);
await browser.close(); server.close();
