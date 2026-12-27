// The SKY's eye in the real game: clouds, sea and weather in flight, every drawn frame exactly 1/30 s after the last, so that a row of pictures shows how things MOVE.
//   timeout 440 node tools/skyreal.chrome.mjs shots/x.jpg '[{shot}, ...]' [columns]      one sheet, 640 wide each. VW, VH: the window. CLOUD=1.4: how many times smaller than the window the clouds' picture is (a phone's is about 1.5 of 844 wide)
// a shot, all but the name kept from the shot before: name, sky, jet, put [x, metres up, z, heading, pitch, bank] (null: fly on from where the last shot was; the game counts its heading the other way round from sceneryview and skysoft: toward noon's sun is -65, dusk's -20, the moon's -44), wait (frames drawn before the picture), from / at / fov (the camera, in the aircraft's coordinates; from null: the game's own), seat 1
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
  const page = await browser.newPage(); await page.setViewport({ width: +(process.env.VW ?? 844), height: +(process.env.VH ?? 460), deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  // (the page draws only as many frames as it is asked for: it went on flying while a picture was being taken, and a row of pictures was not a row of frames)
  await page.evaluateOnNewDocument(() => {
    const real = window.requestAnimationFrame.bind(window); let t = 0, q = [], on = false;
    const pump = () => { if (window.S && !(window.GO > 0)) { real(pump); return; } on = false; if (window.S) { window.GO--; t += 1000 / 30; } else t = performance.now(); const l = q; q = []; for (const g of l) g(t); };
    window.requestAnimationFrame = f => { q.push(f); if (!on) { on = true; real(pump); } return 1; };
  });
  page.on('pageerror', e => { errors++; console.log('[pageerror]', String(e).slice(0, 400)); });
  page.on('console', m => { if (m.type() === 'error' && !/404|Failed to load/.test(m.text())) { errors++; console.log('[console error]', m.text().slice(0, 600)); } });
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&shapes=1&q=best&nowarm=1&takeoff=1`, { waitUntil: 'load' });
  await page.waitForFunction('document.body.classList.contains("ready") && window.__game?.landing', { timeout: 240000 });
  console.log('ready', ((Date.now() - t0) / 1000).toFixed(1), 's');
  const draw = n => page.evaluate(n => new Promise(r => { let k = 0; window.GO = n; const f = () => (++k > n ? r() : requestAnimationFrame(f)); f(); }), n);
  await page.evaluate(cloud => {
    const G = window.__game, F = G.takeoff, film = F.step, R = G.rig, M = G.camera, C = G.combat, V = M.position.constructor;
    if (cloud) { const set = G.world.setCost.bind(G.world); G.world.setCost = () => {}; set({ cloudScale: cloud, steps: 80, lightSteps: 5, stride: 1 }); }
    window.S = {}; F.step = dt => film.call(F, Math.min(dt, 0.002));
    const place = (v, a) => v.set(...a).applyQuaternion(G.jet.group.quaternion).add(G.jet.group.position), b = new V();
    const put = () => { const s = window.S; if (!s.from) return; place(M.position, s.from); place(b, s.at ?? [0, 0, 0]); M.up.set(0, 1, 0); if (M.fov !== (s.fov ?? 45)) { M.fov = s.fov ?? 45; M.updateProjectionMatrix(); } M.lookAt(b); M.updateMatrixWorld(); };
    const up = R.update, look = F.look; R.update = function (...a) { const r = up.apply(this, a); put(); return r; }; F.look = function (...a) { const r = look.apply(this, a); put(); return r; };
    const fight = C.update, stand = (e, a) => { Object.assign(e, { alive: true, hp: (a[3] ?? 0.4) * (e.maxHp || 100), timer: 9, cooldown: 99, turn: 0, bank: 0, speed: G.flight.speed }); place(e.pos, a); e.fwd.copy(G.flight.forward).applyAxisAngle(new V(0, 1, 0), (a[4] ?? 0) / 57.3); e.vel.copy(e.fwd).multiplyScalar(e.speed); };
    C.update = function (...a) { const s = window.S, go = () => { if (s.foe) stand(C.enemies[0], s.foe); if (s.friend) { const f = C.friends.find(x => x.alive) ?? C.spawnFriends(1, { bearing: 0, distance: 60 })?.[0]; if (f) stand(f, s.friend); } }; go(); if (s.damage != null) C.player.damage = s.damage; const r = fight.apply(this, a); go(); return r; };
    window.film = t => { while (F.on && F.t < t) { film.call(F, 1 / 60); G.jet.update(1 / 60, G.flight); } };
    document.head.insertAdjacentHTML('beforeend', '<style>#hud, #ui, #touch, .btn, button, #radar, canvas ~ * { visibility: hidden !important }</style>');
  }, +(process.env.CLOUD ?? 1.4));
  let s = { sky: 'noon', film: 2 }, was = {};
  for (const next of JSON.parse(list)) {
    s = { wait: 14, ...s, foe: null, friend: null, put: null, ...next };
    const scheme = /^[\d.]+$/.test(s.paint ?? '') ? schemeOf(decode(s.paint)) : null;
    await page.evaluate(async (s, was, scheme) => {
      const G = window.__game; window.S = s.room ? {} : s;
      if (s.sky !== was.sky) { G.scenery.setHomeSky(s.sky); }
      if (s.film && was.film !== s.film && !s.room) { if (!G.takeoff.on) { G.begin({ mode: 'free' }); } }
      if (s.sky !== was.sky) G.scenery.setSky(s.sky);
      if (!s.film && !s.room && G.takeoff.on) { G.takeoff.skip?.(); }
      if (!s.film && !s.room && was.film !== 0) { G.flight.pos.y = s.high ?? 900; G.flight._sync?.(); }
      if (s.put) { G.flight.pos.set(s.put[0], s.put[1], s.put[2]); G.flight.heading = s.put[3] * Math.PI / 180; G.flight.pitch = (s.put[4] ?? 0) * Math.PI / 180; G.flight.bank = (s.put[5] ?? 0) * Math.PI / 180; G.flight._sync?.(); }      // (find 400 (over cloud with the sun behind, its top 400 m off), put [x, metres up, z, heading, pitch, bank]: anywhere in the world)
      if (s.inside) {      // (LIGHT, round 19: `inside` 0.4: from there out to the nearest place that lies in cloud that thick, and stays in it)
        const q = G.flight.pos, x = q.x, z = q.z, f = G.flight.forward, thick = () => Math.min(...[-20, 40, 100, 170, 240].map(m => G.world.cloudAt(q.x + f.x * m, q.y + f.y * m, q.z + f.z * m)));
        for (let r = 0, a = 0; r < 24000 && thick() < s.inside; r += 12) { a += 0.4; q.x = x + Math.cos(a) * r; q.z = z + Math.sin(a) * r; } G.flight._sync?.(); G.world.reset = true; console.log('in cloud', thick());
      }
      if (!s.film && !s.room) G.rig.mode = s.seat ? 'cockpit' : 'chase';      // (`seat` 1, with "from": null: the pilot's own view)
      if (s.find) {      // (over cloud, with the sun behind and the cloud's top `find` metres off along its light: for the aircraft's shadow and its rings, src/glory.js)
        const { cloudBehind } = await import('/src/glory.js'), W = G.world, S = G.jet.atmo.sunDir, q = G.flight.pos.clone(), low = 1400 + (W.cloudLift ?? 0); let best = 1e9, at = null;
        for (let i = 0; i < 2500 && best > 40; i++) { q.set((i % 50) * 500 + 9000, low + 500 + (i % 3) * 350, Math.floor(i / 50) * 500 + 20000); const d = cloudBehind(W, q, S), g = d ? Math.abs(d - s.find) : 1e9; if (g < best) { best = g; at = q.clone(); } }
        console.log('found', best, at?.toArray().join(' ')); if (at) { G.flight.pos.copy(at); G.flight.heading = Math.atan2(S.x, S.z); G.flight.pitch = -Math.max(0, Math.asin(S.y) - 0.12); G.flight.bank = 0; G.flight._sync?.(); }
      }
      const paint = scheme ?? (s.paint && (await import('/src/paint-own.js')).paintFor(s.paint, s.jet ?? 'sf26')); if (s.jet !== was.jet) G.jet.setAirframe(s.jet ?? 'sf26', paint || undefined); if (!s.room && was.room) G.hangar.close({ snap: true }); if (s.room && !was.room) { G.hangar.open({ snap: true }); await new Promise(r => setTimeout(r, 400)); } if (paint) G.jet.setPaint(paint);
      for (const c of [G.scenery.around]) while (c?.tasks?.length) c.tasks.shift()();
      G.jet.paintNow(); if (s.film && !s.room) window.film(s.film);
    }, s, was, scheme);
    await draw(was.film === undefined ? s.first ?? 90 : s.wait); 
    const f = `/tmp/skyreal-${files.length}-${s.name.replace(/\W+/g, '-')}.jpg`; await page.screenshot({ path: f, type: 'jpeg', quality: 90 }); files.push(f); was = s;
    console.log(s.name, ((Date.now() - t0) / 1000).toFixed(1), 's', JSON.stringify(await page.evaluate(() => { const i = window.__game.renderer.info.render, G = window.__game; return { calls: i.calls, tris: i.triangles, y: Math.round(G.flight.pos.y), film: G.takeoff.on, rain: G.scenery.rain }; })));
  }
} catch (e) { errors++; console.log('FAIL', String(e).slice(0, 400)); }
sheet(); await browser.close(); server.close(); process.exit(errors ? 1 : 0);
