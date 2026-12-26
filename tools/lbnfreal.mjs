// One aircraft (or two) in every place the player sees it, in the REAL game, on one sheet: on the runway, in the air from the game's own cameras and from any other
// place, from its own seat, on the ship with its wings folded. As tools/lookreal.mjs, which keeps to one take-off a run; this one ends a flight and begins the next.
//   flock -w 300 /tmp/chrome.lock timeout 240 node tools/lbnfreal.mjs shots/x.jpg '[{shot}, ...]' [columns]
// a shot, all kept from the shot before but name, from, view, foe: name, jet, on "run" "deck" "air", t (seconds into the film), sky, from [x, y, z], at [x, y, z], fov (metres in the aircraft's
//   coordinates, nose toward -Z), view "chase" "close" "cockpit" (instead of from), stick [x, y], boost, brake, fold 0..1, hook 0..1, damage, wait (frames drawn first), high
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
fs.mkdirSync('shots', { recursive: true });
const [out = 'shots/lbnf.jpg', list = '[]', cols = '3'] = process.argv.slice(2), root = path.resolve(import.meta.dirname, '..');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => fs.readFile(path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)), (err, data) => {
  if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(new URL(req.url, 'http://x').pathname)] ?? 'application/octet-stream' }); res.end(data); }));
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, protocolTimeout: 200000, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
let errors = 0; const files = [], t0 = Date.now();
const sheet = () => files.length && spawnSync('montage', ['-label', '%t', ...files, '-tile', cols + 'x', '-geometry', '640x+2+2', out]);
process.on('SIGTERM', () => { sheet(); browser.close(); process.exit(1); });
try {
  const page = await browser.newPage(); await page.setViewport({ width: 844, height: 460, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  page.on('pageerror', e => { errors++; console.log('[pageerror]', String(e).slice(0, 400)); });
  page.on('console', m => { if (m.type() === 'error' && !/404|Failed to load/.test(m.text())) { errors++; console.log('[console error]', m.text().slice(0, 600)); } });
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&shapes=1&q=best&nowarm=1&takeoff=1`, { waitUntil: 'load' });
  await page.waitForFunction('document.body.classList.contains("ready") && window.__game?.landing', { timeout: 100000 });
  console.log('ready', ((Date.now() - t0) / 1000).toFixed(1), 's');
  const draw = n => page.evaluate(n => new Promise(r => { let k = 0; const f = () => (++k > n ? r() : requestAnimationFrame(f)); f(); }), n);
  await page.evaluate(() => {
    const G = window.__game, F = G.takeoff, film = F.step, R = G.rig, M = G.camera, L = G.flight, V = M.position.constructor;
    window.S = {}; F.step = dt => film.call(F, Math.min(dt, 0.002));
    const place = (v, a) => v.set(...a).applyQuaternion(G.jet.group.quaternion).add(G.jet.group.position), b = new V();
    const put = () => { const s = window.S; if (!s.from) return; place(M.position, s.from); place(b, s.at ?? [0, 0, 0]); M.up.set(0, 1, 0); if (M.fov !== (s.fov ?? 45)) { M.fov = s.fov ?? 45; M.updateProjectionMatrix(); } M.lookAt(b); M.updateMatrixWorld(); };
    const up = R.update, look = F.look; R.update = function (...a) { const r = up.apply(this, a); put(); return r; }; F.look = function (...a) { const r = look.apply(this, a); put(); return r; };
    const fly = L.update, own = {}; L.update = function (dt, input, ...a) { const s = window.S; Object.assign(own, input, s.stick && { x: s.stick[0], y: s.stick[1] }, s.boost != null && { boost: s.boost }, s.brake != null && { brake: s.brake }); return fly.call(this, dt, own, ...a); };
    const jet = G.jet.update; G.jet.update = function (...a) { const s = window.S; L.fold = s.fold ?? 0; if (s.hook != null) L.hook = s.hook; return jet.apply(this, a); };
    window.film = t => { while (F.on && F.t < t) { film.call(F, 1 / 60); G.jet.update(1 / 60, G.flight); } };
    document.head.insertAdjacentHTML('beforeend', '<style>#hud, #ui, #touch, .btn, button, #radar, canvas ~ * { visibility: hidden !important }</style>');
  });
  let s = { sky: 'noon', on: 'run', t: 2, jet: 'lb09' }, was = {}, first = true;
  for (const next of JSON.parse(list)) {
    s = { ...s, wait: 9, from: null, view: null, stick: null, boost: null, brake: null, fold: 0, hook: null, damage: null, ...next };
    const anew = s.on !== 'air' && (s.on !== was.on || s.jet !== was.jet || s.t < was.t), quit = anew && !first;
    if (quit) { await page.evaluate(() => { window.S = {}; window.__game.end(); }); await new Promise(r => setTimeout(r, 400)); }
    await page.evaluate(async (s, was, anew) => {
      const G = window.__game;
      if (s.sky !== was.sky) G.scenery.setHomeSky(s.sky);
      if (s.jet !== was.jet) G.jet.setAirframe(s.jet);
      if (anew) { G.takeoff.ship = s.on === 'deck'; G.begin({ mode: 'free' }); }
      if (s.sky !== was.sky) G.scenery.setSky(s.sky);
      if (s.on === 'air' && G.takeoff.on) { G.takeoff.skip?.(); }
      if (s.on === 'air' && was.on !== 'air') { G.flight.pos.y = s.high ?? 900; G.flight._sync?.(); }
      window.S = s; if (s.damage != null) G.combat.player.damage = s.damage;
      if (s.view) { G.rig.mode = s.view; G.rig.started = false; }
      for (const c of [G.scenery.around]) while (c?.tasks?.length) c.tasks.shift()();
      G.jet.paintNow(); if (s.on !== 'air') window.film(s.t);
    }, s, was, anew);
    await draw(first ? 60 : anew || s.sky !== was.sky || s.on !== was.on ? 26 : s.wait); first = false;
    const f = `/tmp/lbnfreal-${files.length}-${s.name.replace(/\W+/g, '-')}.jpg`; await page.screenshot({ path: f, type: 'jpeg', quality: 92 }); files.push(f); was = s;
    console.log(s.name, ((Date.now() - t0) / 1000).toFixed(1), 's', JSON.stringify(await page.evaluate(() => { const G = window.__game, i = G.renderer.info.render; return { calls: i.calls, tris: i.triangles, y: +G.flight.pos.y.toFixed(1), film: G.takeoff.on, ship: !!G.carrier?.on, mode: G.rig.mode, squat: G.flight.squat }; })));
  }
} catch (e) { errors++; console.log('FAIL', String(e).slice(0, 400)); }
sheet(); await browser.close(); server.close(); process.exit(errors ? 1 : 0);
