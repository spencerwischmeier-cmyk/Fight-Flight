// The CD-33's and the GW-34's bot's eye in the REAL game: the air, the runway, the ship's catapult and trap, and the pilot's seat, all in one run.
//   flock -w 300 /tmp/chrome.lock timeout 240 node tools/cdgwlook.mjs shots/x.jpg '[{shot}, ...]' [columns]      one sheet, 640 wide each (CARRIER=1: begins on the ship)
// a shot, all but the name optional and kept from the shot before unless said: name, sky, jet, from [x, y, z], at [x, y, z] (metres, the aircraft's own coordinates, nose toward -Z), fov,
//   seat 1 (from the pilot's eye), pose {pitch, roll, flap, fold, ...} (held; not kept), damage, wait (frames drawn first, 3: on a busy machine each takes a second or two),
//   go: "deck" the catapult film, "land" the airfield's, both at `film` seconds; "air" flying at `high` metres; "trap" or "home" the landing on the ship or the airfield, until `until`: "in" (700 m), "low" (150 m), "touch", "rest"
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
fs.mkdirSync('shots', { recursive: true });
const [out = 'shots/cdgw.jpg', list = '[]', cols = '3'] = process.argv.slice(2), root = path.resolve(import.meta.dirname, '..');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => fs.readFile(path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)), (err, data) => {
  if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(new URL(req.url, 'http://x').pathname)] ?? 'application/octet-stream' }); res.end(data); }));
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, protocolTimeout: 200000, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
let errors = 0; const files = [], t0 = Date.now(), at = () => ((Date.now() - t0) / 1000).toFixed(1) + ' s';
const sheet = () => files.length && spawnSync('montage', ['-label', '%t', ...files, '-tile', cols + 'x', '-geometry', '640x+2+2', out]);
process.on('SIGTERM', () => { sheet(); browser.close(); process.exit(1); });
try {
  const page = await browser.newPage(); await page.setViewport({ width: 720, height: 392, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  page.on('pageerror', e => { errors++; console.log('[pageerror]', String(e).slice(0, 400)); });
  page.on('console', m => { if (m.type() === 'error' && !/404|Failed to load/.test(m.text())) { errors++; console.log('[console error]', m.text().slice(0, 600)); } });
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&q=${process.env.Q ?? 'smooth'}&nowarm=1&takeoff=1${process.env.CARRIER ? '&carrier=1' : ''}`, { waitUntil: 'load' });
  await page.waitForFunction('document.body.classList.contains("ready") && window.__game?.landing', { timeout: 100000 });
  console.log('ready', at());
  const draw = n => page.evaluate(n => new Promise(r => { let k = 0; const f = () => (++k > n ? r() : requestAnimationFrame(f)); f(); }), n);
  await page.evaluate(async () => {
    const { on } = await import('./src/game.js'), G = window.__game, F = G.takeoff, L = G.landing, M = G.camera, V = M.position.constructor, D = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), b = new V();
    const film = F.step, step = L.step, fly = G.flight.update, turn = G.jet.inputs.constructor.prototype.update; window.S = {};
    F.step = dt => film.call(F, Math.min(dt, 0.002)); L.step = (dt, input) => step(Math.min(dt, 0.002), input);
    const place = (v, a) => v.set(...a).applyQuaternion(G.jet.group.quaternion).add(G.jet.group.position);
    on('camera', () => { const s = window.S; if (!s.from || s.seat) return; place(M.position, s.from); place(b, s.at ?? [0, 0, 0]); M.up.set(0, 1, 0); if (M.fov !== (s.fov ?? 45)) { M.fov = s.fov ?? 45; M.updateProjectionMatrix(); } M.lookAt(b); M.updateMatrixWorld(); });
    if (turn) G.jet.inputs.constructor.prototype.update = function (...a) { const r = turn.apply(this, a); if (window.S.pose) { Object.assign(this.now, window.S.pose); Object.assign(this.want, window.S.pose); } return r; };
    const fight = G.combat.update; G.combat.update = function (...a) { if (window.S.damage != null) G.combat.player.damage = window.S.damage; return fight.apply(this, a); };
    window.film = t => { while (F.on && F.t < t) { film.call(F, 1 / 60); G.jet.update(1 / 60, G.flight); } return { t: +F.t.toFixed(2), y: +G.flight.pos.y.toFixed(1) }; };
    window.pilot = until => {
      const inp = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, targetHold: false };
      for (let i = 0; i < 9000 && L.on && !until(L.run); i++) {
        const A = L.run, s = A.geo.slope;
        inp.x = clamp((clamp(-A.v / 380, -0.25, 0.25) - A.psi) * 5 - A.bank, -1, 1); inp.y = clamp((-s - clamp(A.off, -3, 4) * D - A.gam) * 12, -1, 1); inp.brake = A.spd > A.ref + 5 ? 0.6 : 0;
        step(1 / 60, inp); G.jet.update(1 / 60, G.flight);
      }
      return L.run ? { d: Math.round(L.run.dist), h: +L.run.h.toFixed(1), phase: L.run.phase, wire: L.run.wire, on: L.on } : { over: G.landing.result };
    };
    document.head.insertAdjacentHTML('beforeend', '<style>#hud, #ui, #touch, .btn, button, #radar, canvas ~ * { visibility: hidden !important }</style>');
  });
  let s = { sky: 'noon', go: process.env.CARRIER ? 'deck' : 'air', film: 1.2, high: 900 }, was = {};
  for (const next of JSON.parse(list)) {
    s = { wait: 3, ...s, pose: null, seat: 0, damage: null, ...next };
    const say = await page.evaluate(async (s, was) => {
      const G = window.__game, F = G.takeoff, L = G.landing, UNTIL = { in: A => A.dist < 700, low: A => A.dist < 150, touch: A => A.phase === 'roll' && (A.caught ? A.since > A.caught + 0.12 : A.since > 0.5), rest: A => A.phase === 'roll' && (A.caught ? A.since > A.caught + 4 : A.since > 7) }; let say = {};
      window.S = s;
      if (s.sky !== was.sky) { G.scenery.setHomeSky(s.sky); }
      if (s.jet !== was.jet) await (await import('./src/aircraft/shapes.js')).wantShape(s.jet);
      if (s.jet !== was.jet) G.jet.setAirframe(s.jet ?? 'sf26');
      const film = s.go === 'deck' || s.go === 'land', down = s.go === 'trap' || s.go === 'home';
      if (L.on && (!down || s.go !== was.go)) { window.pilot(() => false); await new Promise(r => setTimeout(r, 300)); }
      if (film && (s.go !== was.go || s.jet !== was.jet)) { if (F.on) F.skip(); if (G.started) G.end(); await new Promise(r => setTimeout(r, 300)); if (s.go === 'deck') G.params.set('carrier', '1'); else G.params.delete('carrier'); F.take = 0; G.begin({ mode: 'free' }); }
      else if (!G.started) G.begin({ mode: 'free' });
      if (s.sky !== was.sky) G.scenery.setSky(s.sky);
      if (film) say = window.film(s.film);
      else { if (F.on) F.skip?.(); if (s.go === 'air' && was.go !== 'air') { G.flight.pos.y = s.high; G.flight._sync?.(); }
        if (down && s.go !== was.go) { L.offer({ why: 'free', at: s.go === 'trap' ? 'carrier' : 'land' }); L.begin(); }
        if (L.on) say = window.pilot(UNTIL[s.until ?? 'low']); }
      if (G.jet.model?.id !== s.jet) { G.jet.setAirframe(s.jet); G.jet.update(1 / 60, G.flight); }          // (the game puts the player's own aircraft back when a landing or a flight begins)
      G.rig.mode = s.seat ? 'cockpit' : 'chase';
      for (const c of [G.scenery.around]) while (c?.tasks?.length) c.tasks.shift()();
      G.jet.paintNow(); return say;
    }, s, was);
    await draw(files.length ? s.wait : s.wait + 6);
    const f = `/tmp/cdgw-${String(files.length).padStart(2, '0')}-${s.name.replace(/\W+/g, '-')}.jpg`; await page.screenshot({ path: f, type: 'jpeg', quality: 90 }); files.push(f); was = s;
    console.log(s.name, at(), JSON.stringify(say), JSON.stringify(await page.evaluate(() => { const i = window.__game.renderer.info.render, G = window.__game; return { calls: i.calls, tris: i.triangles, y: Math.round(G.flight.pos.y), film: G.takeoff.on, land: G.landing.on, jet: G.jet.model?.id }; })));
  }
} catch (e) { errors++; console.log('FAIL', String(e).slice(0, 400)); }
sheet(); await browser.close(); server.close(); process.exit(errors ? 1 : 0);
