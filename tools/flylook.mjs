// tools/lookreal.mjs with four things more (round 16): speed (metres a second: a wing that turns stands where it does at that speed), view 'cockpit' (the pilot's own eye: no `from`),
// ship 1 with film (the take-off from the ship's catapult), set {gear, hook, brake, flap, ...} (inputs held), land 1 (on the final approach, u metres before the runway's end: `u`).
// The LOOK bot's eye in the REAL game (full quality, no test hook): the paint on the runway and in the air, from any place about the aircraft.
//   flock -w 300 /tmp/chrome.lock timeout 240 node tools/flylook.mjs shots/x.jpg '[{shot}, ...]' [columns]      one sheet of pictures, 640 wide each
// a shot, all but the name optional and kept from the shot before: name, sky "noon", jet "sf26", paint "grey" (or an own design's code), film 2 (seconds into the take-off film; 0: in the air),
//   (W=720 H=400 in the environment: a smaller window; first: frames drawn before the first picture, 90)
//   from [x, y, z], at [x, y, z] (metres in the aircraft's coordinates, nose toward -Z), fov, foe [x, y, z, life 0..1, heading], friend [x, y, z, life], damage 0..100, high (metres up), room 1 (the hangar's showroom, its own camera; put these first), wait (frames drawn first, 14)
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import { decode, schemeOf } from '../src/paint-own.js';
fs.mkdirSync('shots', { recursive: true });
const [out = 'shots/real.jpg', list = '[]', cols = '3'] = process.argv.slice(2), root = path.resolve(import.meta.dirname, '..');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => fs.readFile(path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)), (err, data) => {
  if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(new URL(req.url, 'http://x').pathname)] ?? 'application/octet-stream' }); res.end(data); }));
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, protocolTimeout: 200000, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
let errors = 0; const files = [], t0 = Date.now();
const sheet = () => files.length && spawnSync('montage', ['-label', '%t', ...files, '-tile', cols + 'x', '-geometry', '640x+2+2', out]);
process.on('SIGTERM', () => { sheet(); browser.close(); process.exit(1); });
try {
  const page = await browser.newPage(); await page.setViewport({ width: +(process.env.W ?? 844), height: +(process.env.H ?? 460), deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  page.on('pageerror', e => { errors++; console.log('[pageerror]', String(e).slice(0, 400)); });
  page.on('console', m => { if (m.type() === 'error' && !/404|Failed to load/.test(m.text())) { errors++; console.log('[console error]', m.text().slice(0, 600)); } });
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&shapes=1&q=best&nowarm=1&takeoff=1`, { waitUntil: 'load' });
  await page.waitForFunction('document.body.classList.contains("ready") && window.__game?.landing', { timeout: 100000 });
  console.log('ready', ((Date.now() - t0) / 1000).toFixed(1), 's');
  const draw = n => page.evaluate(n => new Promise(r => { let k = 0; const f = () => (++k > n ? r() : requestAnimationFrame(f)); f(); }), n);
  await page.evaluate(() => {
    const G = window.__game, F = G.takeoff, film = F.step, R = G.rig, M = G.camera, C = G.combat, V = M.position.constructor;
    window.S = {}; F.step = dt => film.call(F, Math.min(dt, 0.002));
    const place = (v, a) => v.set(...a).applyQuaternion(G.jet.group.quaternion).add(G.jet.group.position), b = new V();
    const put = () => { const s = window.S; if (s.set && G.jet.inputs) Object.assign(G.jet.inputs.now, s.set); if (!s.from) return; place(M.position, s.from); place(b, s.at ?? [0, 0, 0]); M.up.set(0, 1, 0); if (M.fov !== (s.fov ?? 45)) { M.fov = s.fov ?? 45; M.updateProjectionMatrix(); } M.lookAt(b); M.updateMatrixWorld(); };
    const up = R.update, look = F.look; R.update = function (...a) { const r = up.apply(this, a); put(); return r; }; F.look = function (...a) { const r = look.apply(this, a); put(); return r; };
    const fight = C.update, stand = (e, a) => { Object.assign(e, { alive: true, hp: (a[3] ?? 0.4) * (e.maxHp || 100), timer: 9, cooldown: 99, turn: 0, bank: 0, speed: G.flight.speed }); place(e.pos, a); e.fwd.copy(G.flight.forward).applyAxisAngle(new V(0, 1, 0), (a[4] ?? 0) / 57.3); e.vel.copy(e.fwd).multiplyScalar(e.speed); };
    C.update = function (...a) { const s = window.S, go = () => { if (s.foe) stand(C.enemies[0], s.foe); if (s.friend) { const f = C.friends.find(x => x.alive) ?? C.spawnFriends(1, { bearing: 0, distance: 60 })?.[0]; if (f) stand(f, s.friend); } }; go(); if (s.damage != null) C.player.damage = s.damage; const r = fight.apply(this, a); go(); return r; };
    window.film = t => { while (F.on && F.t < t) { film.call(F, 1 / 60); G.jet.update(1 / 60, G.flight); } };
    document.head.insertAdjacentHTML('beforeend', '<style>#hud, #ui, #touch, .btn, button, #radar, canvas ~ * { visibility: hidden !important }</style>');
  });
  let s = { sky: 'noon', film: 2 }, was = {};
  for (const next of JSON.parse(list)) {
    s = { wait: 14, ...s, foe: null, friend: null, set: null, view: null, speed: 0, land: null, from: null, ...next };
    const scheme = /^[\d.]+$/.test(s.paint ?? '') ? schemeOf(decode(s.paint)) : null;
    await page.evaluate(async (s, was, scheme) => {
      const G = window.__game; window.S = s.room ? {} : s;
      if (s.sky !== was.sky) { G.scenery.setHomeSky(s.sky); }
      if (s.jet && s.jet !== was.jet) G.jet.setAirframe(s.jet, scheme ?? (s.paint && (await import('/src/paint-own.js')).paintFor(s.paint, s.jet)) ?? undefined);      // (before the film begins: its wheels are measured then)
      if (s.film && was.film !== s.film && !s.room) { if (!G.takeoff.on) { if (s.ship) G.takeoff.ship = true; else G.takeoff.ship = false; G.begin({ mode: 'free' }); } }
      if (s.sky !== was.sky) G.scenery.setSky(s.sky);
      if (!s.film && !s.room && G.takeoff.on) { G.takeoff.skip?.(); }
      if (!s.film && !s.room && was.film !== 0) { G.flight.pos.y = s.high ?? 900; G.flight._sync?.(); }
      const paint = scheme ?? (s.paint && (await import('/src/paint-own.js')).paintFor(s.paint, s.jet ?? 'sf26')); if (!s.room && was.room) G.hangar.close({ snap: true }); if (s.room && !was.room) { G.hangar.open({ snap: true }); await new Promise(r => setTimeout(r, 400)); } if (paint) G.jet.setPaint(paint);
      for (const c of [G.scenery.around]) while (c?.tasks?.length) c.tasks.shift()();
      if (s.view) { G.rig.mode = s.view; G.rig.started = false; } if (s.speed) { G.flight.speed = s.speed; G.flight.vel?.setLength?.(s.speed); if (G.jet.inputs) G.jet.inputs.fresh = true; }
      if (s.land && !G.landing.on) { G.landing.offer({ why: 'free' }); G.landing.begin(); } if (s.land && G.landing.run) Object.assign(G.landing.run, s.land);
      G.jet.paintNow(); if (s.film && !s.room) window.film(s.film);
    }, s, was, scheme);
    await draw(was.film === undefined ? (s.first ?? 90) : s.wait); 
    const f = `/tmp/flylook-${files.length}-${s.name.replace(/\W+/g, '-')}.jpg`; await page.screenshot({ path: f, type: 'jpeg', quality: 90 }); files.push(f); was = s;
    console.log(s.name, ((Date.now() - t0) / 1000).toFixed(1), 's', JSON.stringify(await page.evaluate(() => { const i = window.__game.renderer.info.render, G = window.__game; return { calls: i.calls, tris: i.triangles, y: Math.round(G.flight.pos.y), film: G.takeoff.on, rain: G.scenery.rain }; })));
  }
} catch (e) { errors++; console.log('FAIL', String(e).slice(0, 400)); }
sheet(); await browser.close(); server.close(); process.exit(errors ? 1 : 0);
