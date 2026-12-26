// An aircraft in every place it is ever seen, in the REAL game and in one run (round 16): on the runway, on the ship's catapult, in the air, from its own seat,
// each as the game puts it there (a flight ended and begun afresh with that aircraft: so its own wheels, tank and legs, unlike lookreal's second one).
//   flock -w 300 /tmp/chrome.lock timeout 240 node tools/planelook.mjs shots/x.jpg '[{shot}, ...]' [columns]
// a shot, all but the name kept from the one before: name, jet "bx27", place "air" (or "runway", "deck"), t 1.2 (seconds into the take-off film), sky "noon",
//   cam "chase" (the player's own camera), "cockpit" (his seat, with the flight display), or [[from x, y, z], [at x, y, z], fov] in the aircraft's metres, nose toward -Z;
//   place "hall": the hangar, its own camera, with `work` ("fold", "bay" ...: src/hangar-works.js) done; W, H before the command: the window's size
//   stick [x, y] (held for the frames drawn: a turn, a pull), throttle -1..1 (brake to burner), wait (frames drawn first, 10), crop [x, y, w, h] of the 844 x 460 page
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
fs.mkdirSync('shots', { recursive: true });
const [out = 'shots/plane.jpg', list = '[]', cols = '3'] = process.argv.slice(2), root = path.resolve(import.meta.dirname, '..');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => fs.readFile(path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)), (err, data) => {
  if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(new URL(req.url, 'http://x').pathname)] ?? 'application/octet-stream' }); res.end(data); }));
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, protocolTimeout: 200000, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
let errors = 0; const files = [], t0 = Date.now(), at = () => ((Date.now() - t0) / 1000).toFixed(1) + ' s';
const sheet = () => files.length && spawnSync('montage', ['-label', '%t', ...files, '-tile', cols + 'x', '-geometry', '640x+2+2', out]);
process.on('SIGTERM', () => { sheet(); browser.close(); process.exit(1); });
try {
  const page = await browser.newPage(); await page.setViewport({ width: +(process.env.W ?? 844), height: +(process.env.H ?? 460), deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  page.on('pageerror', e => { errors++; console.log('[pageerror]', String(e).slice(0, 400)); });
  page.on('console', m => { if (m.type() === 'error' && !/404|Failed to load/.test(m.text())) { errors++; console.log('[console error]', m.text().slice(0, 600)); } });
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&shapes=1&q=best&nowarm=1&takeoff=1`, { waitUntil: 'load' });
  await page.waitForFunction('document.body.classList.contains("ready") && window.__game?.landing', { timeout: 100000 });
  console.log('ready', at());
  const draw = n => page.evaluate(n => new Promise(r => { let k = 0; const f = () => (++k > n ? r() : requestAnimationFrame(f)); f(); }), n);
  await page.evaluate(() => {
    const G = window.__game, F = G.takeoff, film = F.step, R = G.rig, M = G.camera, V = M.position.constructor, b = new V();
    window.S = {}; F.step = dt => film.call(F, Math.min(dt, 0.002));      // (held all but still while a picture is drawn)
    const place = (v, a) => v.set(...a).applyQuaternion(G.jet.group.quaternion).add(G.jet.group.position);
    const put = () => { const c = window.S.cam; if (!Array.isArray(c)) return; place(M.position, c[0]); place(b, c[1] ?? [0, 0, 0]); M.up.set(0, 1, 0); if (M.fov !== (c[2] ?? 45)) { M.fov = c[2] ?? 45; M.updateProjectionMatrix(); } M.lookAt(b); M.updateMatrixWorld(); };
    const up = R.update, look = F.look; R.update = function (...a) { const r = up.apply(this, a); put(); return r; }; F.look = function (...a) { const r = look.apply(this, a); put(); return r; };
    const fly = G.flight.update; G.flight.update = function (dt, inp, ...a) { const s = window.S, k = s.stick; if (k || s.throttle != null) inp = { ...inp, x: k?.[0] ?? 0, y: k?.[1] ?? 0, boost: Math.max(0, s.throttle ?? 0), brake: Math.max(0, -(s.throttle ?? 0)) }; return fly.call(this, dt, inp, ...a); };
    window.film = t => { while (F.on && F.t < t) { film.call(F, 1 / 60); G.jet.update(1 / 60, G.flight); } };
    document.head.insertAdjacentHTML('beforeend', '<style>#ui, #touch, .btn, button, #radar { visibility: hidden !important } body:not(.seat) canvas ~ * { visibility: hidden !important }</style>');
  });
  let s = { sky: 'noon', place: 'air', jet: 'sf26', cam: 'chase', t: 1.2 }, was = {};
  for (const next of JSON.parse(list)) {
    s = { wait: 10, ...s, stick: null, throttle: null, crop: null, ...next };
    if (s.place === 'hall') { await page.evaluate(async s => { const G = window.__game; window.S = {}; if (G.takeoff.on) G.takeoff.skip(); if (G.started) { G.end(); await new Promise(r => setTimeout(r, 420)); } G.jet.setAirframe(s.jet); G.hangar.open({ snap: true }); await new Promise(r => setTimeout(r, 500)); G.jet.paintNow(); if (s.work && !G.hangar.works.isOn(s.work)) G.hangar.works.work(s.work); for (let i = 0; i < 200; i++) G.hangar.works.frame(1 / 30, G.camera); }, s); await draw(s.wait); const f = `/tmp/planelook-${process.pid}-${files.length}-${s.name.replace(/\W+/g, '-')}.jpg`; await page.screenshot({ path: f, type: 'jpeg', quality: 90 }); files.push(f); was = { jet: s.jet, place: 'hall', sky: was.sky }; console.log(s.name, at(), JSON.stringify(await page.evaluate(() => ({ fold: window.__game.jet.inputs?.fold, works: window.__game.hangar.works.on })))); continue; }
    if (was.place === 'hall') await page.evaluate(() => { window.__game.hangar.close({ snap: true }); });
    const fresh = s.jet !== was.jet || s.place !== was.place || (s.place !== 'air' && s.t < was.t);
    await page.evaluate(async (s, was, fresh) => {
      const G = window.__game, F = G.takeoff;
      if (fresh) {
        window.S = {}; if (F.on) F.skip(); if (G.started) { G.end(); await new Promise(r => setTimeout(r, 420)); }
        G.jet.setAirframe(s.jet); G.setSeat(); F.ship = s.place === 'deck';
      }
      if (s.sky !== was.sky) G.scenery.setHomeSky(s.sky);
      if (fresh) { G.begin({ mode: 'free' }); if (s.place === 'air') F.skip(); }
      if (s.sky !== was.sky) G.scenery.setSky(s.sky);
      if (fresh && s.place === 'air') { G.flight.pos.y = 900; G.flight._sync?.(); }
      while (G.scenery.around?.tasks?.length) G.scenery.around.tasks.shift()();
      G.jet.paintNow(); if (s.place !== 'air') window.film(s.t);
      const seat = s.cam === 'cockpit'; document.body.classList.toggle('seat', seat); if (s.place === 'air') { G.rig.mode = seat ? 'cockpit' : 'chase'; if (typeof s.cam === 'string') G.rig.started = false; }
      window.S = s;
    }, s, was, fresh);
    await draw(files.length ? s.wait : 40);
    const f = `/tmp/planelook-${process.pid}-${files.length}-${s.name.replace(/\W+/g, '-')}.jpg`, [x, y, width, height] = s.crop ?? [0, 0, +(process.env.W ?? 844), +(process.env.H ?? 460)]; await page.screenshot({ path: f, type: 'jpeg', quality: 90, clip: { x, y, width, height } }); files.push(f); was = s;
    console.log(s.name, at(), JSON.stringify(await page.evaluate(() => { const G = window.__game, i = G.renderer.info.render; return { jet: G.jet.airframeId, calls: i.calls, tris: i.triangles, y: Math.round(G.flight.pos.y * 10) / 10, film: G.takeoff.on, ship: !!G.takeoff.plan?.ship, view: G.rig.mode, turn: +(G.jet.inputs?.turn ?? 0).toFixed?.(1) }; })));
  }
} catch (e) { errors++; console.log('FAIL', String(e).slice(0, 400)); }
sheet(); await browser.close(); server.close(); process.exit(errors ? 1 : 0);
