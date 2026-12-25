// The deck seen from close by, on the real page (src/carrier-deck.js; the browserless one is tools/deckview.mjs): the catapult's pictures, the way in, the
// trap. Pictures: shots/close-*.jpg, and what they cost.   node tools/deckclose.chrome.mjs [cat,trap,wire] [sky] [quality]
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
fs.mkdirSync('shots', { recursive: true });
const root = path.resolve(import.meta.dirname, '..'), what = (process.argv[2] ?? 'cat,trap,replay').split(','), sky = process.argv[3] ?? '', quality = process.argv[4] ?? 'best';
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => fs.readFile(path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)), (err, data) => {
  if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(new URL(req.url, 'http://x').pathname)] ?? 'application/octet-stream' }); res.end(data); }));
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
let fails = 0, errors = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const began = Date.now(), at = () => `${Math.round((Date.now() - began) / 1000)} s`;
try {
  const page = await browser.newPage(), size = (w, h) => page.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await size(844, 390);
  page.on('pageerror', e => { errors++; console.log('[pageerror]', String(e).slice(0, 400)); });
  page.on('console', m => { if (m.type() === 'error' && !/404|Failed to load/.test(m.text())) { errors++; console.log('[console error]', m.text().slice(0, 300)); } });
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&q=${quality}&nowarm=1&takeoff=1&carrier=1`, { waitUntil: 'load' });
  await page.waitForFunction('document.body.classList.contains("ready") && window.__game?.landing', { timeout: 100000 });
  console.log('ready', at());
  const draw = (n = 3) => page.evaluate(n => new Promise(r => { let k = 0; const f = () => (++k > n ? r() : requestAnimationFrame(f)); f(); }), n);
  const shot = async (name, n) => { await draw(n); await page.screenshot({ path: `shots/close-${name}.jpg`, type: 'jpeg', quality: 84 }); console.log(name, at()); };
  await page.evaluate(sky => {
    const G = window.__game, D = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), L = G.landing, F = G.takeoff, step = L.step, film = F.step;
    L.step = (dt, input) => step(Math.min(dt, 0.002), input); F.step = dt => film.call(F, Math.min(dt, 0.002));      // (held all but still while a picture is drawn)
    window.film = t => { while (F.on && F.t < t) { film.call(F, 1 / 60); G.jet.update(1 / 60, G.flight); } return { t: +F.t.toFixed(2), shot: F.shot, view: G.rig.mode, y: +G.flight.pos.y.toFixed(1), squat: G.flight.squat, on: F.on }; };
    window.pilot = until => {
      const inp = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, targetHold: false };
      for (let i = 0; i < 9000 && L.on && !until(L.run); i++) {
        const A = L.run, s = A.geo.slope;
        inp.x = clamp((clamp(-A.v / 380, -0.25, 0.25) - A.psi) * 5 - A.bank, -1, 1); inp.y = clamp((-s - clamp(A.off, -3, 4) * D - A.gam) * 12, -1, 1); inp.brake = A.spd > A.ref + 5 ? 0.6 : 0;
        step(1 / 60, inp); G.jet.update(1 / 60, G.flight);
      }
      return L.run && { d: Math.round(L.run.dist), h: +L.run.h.toFixed(1), phase: L.run.phase, wire: L.run.wire, on: L.on };
    };
    if (sky) G.scenery.setHomeSky(sky);
    G.begin({ mode: 'free' });
  }, sky);
  await draw(2);
  console.log(JSON.stringify(await page.evaluate(async () => { const G = window.__game, K = G.carrier.close; for (const _ of K.steps()) void _; const f = () => new Promise(r => requestAnimationFrame(r)); await f(); await f(); const t = performance.now(); let n = 0; while (K.job && n++ < 1e5) if (K.job.next().done) K.job = null; return { on: K.on, ready: K.ready, plain: K.plain, shadows: Math.round(performance.now() - t), photo: K.u.uHas.value, wet: K.u.uWet.value, lights: K.u.uLights.value, calls: G.renderer.info.render.calls, tris: G.renderer.info.render.triangles }; })), at());
  const s = await page.evaluate(() => { const G = window.__game, c = G.carrier; return { ship: !!c?.on, film: G.takeoff.on, onShip: !!G.takeoff.plan?.ship, far: c?.on ? Math.round(Math.hypot(c.pos.x - G.flight.pos.x, c.pos.z - G.flight.pos.z)) : -1, calls: G.renderer.info.render.calls }; });
  check('free flight begins on her catapult', s.ship && s.film && s.onShip && s.far < 100, JSON.stringify(s));
  if (what.includes('cat')) for (const [name, t] of [['cat1', 1.45], ['cat2', 3.1], ['cat3', 4.62], ['cat4', 5.9]]) { console.log(JSON.stringify(await page.evaluate(t => window.film(t), t))); await shot(name, 4); }
  await page.evaluate(() => window.film(99)); await draw(2);
  const off = await page.evaluate(() => { const G = window.__game, c = G.carrier; return { on: G.takeoff.on, y: Math.round(G.flight.pos.y), v: Math.round(G.flight.speed), far: Math.round(Math.hypot(c.pos.x - G.flight.pos.x, c.pos.z - G.flight.pos.z)), dead: G.combat.player.dead, damage: G.combat.player.damage }; });
  check('and goes on from her bow', !off.on && off.far < 1500 && !off.dead && !off.damage, JSON.stringify(off));
  if (what.includes('cat')) await shot('after', 4);
  if (what.some(w => /trap|wire|replay/.test(w))) {
    await page.evaluate(() => { const G = window.__game; for (let i = 0; i < 90; i++) { G.replay.tape.tick(1 / 12, G.flight, G.combat); G.flight.update(1 / 12, { x: 0, y: 0.2, yaw: 0, boost: 0, brake: 0 }); } });      // (a little flight to look back on)
    await page.evaluate(() => { const L = window.__game.landing; L.offer({ why: 'free', at: 'carrier' }); L.begin(); });
    if (what.includes('wire')) for (const [name, t] of [['touch', 0.12], ['wire', 0.9]]) { console.log(name, JSON.stringify(await page.evaluate(t => window.pilot(A => A.phase === 'roll' && A.caught && A.since > A.caught + t), t))); await shot(name, 4); }
    if (what.includes('trap')) {
      await shot('begin', 4);
      console.log(JSON.stringify(await page.evaluate(() => window.pilot(A => A.dist < 700)))); await shot('in', 4);
      await size(390, 844); await draw(3); await shot('tall', 4); await size(844, 390); await draw(3);
      console.log(JSON.stringify(await page.evaluate(() => window.pilot(A => A.dist < 150)))); await shot('low', 4);
      for (const [name, t] of [['touch', 0.12], ['wire', 0.9], ['stop', 2.2]]) { console.log(name, JSON.stringify(await page.evaluate(t => window.pilot(A => A.phase === 'roll' && A.caught && A.since > A.caught + t), t))); await shot(name, 4); }
    }
    await page.evaluate(() => window.pilot(() => false)); await draw(3);
    const end = await page.evaluate(() => { const G = window.__game; return { started: G.started, on: G.landing.on, result: G.landing.result, ship: G.carrier.on, trap: G.replay.tape.trap }; });
    check('aboard and paid', !end.started && end.result?.landed && end.result.at === 'carrier', JSON.stringify(end));
  }
} catch (e) { fails++; console.log('FAIL', String(e).slice(0, 400)); }
await browser.close(); server.close();
console.log(`${fails} failed, ${errors} page errors, ${at()}`);
process.exit(fails || errors ? 1 : 0);
