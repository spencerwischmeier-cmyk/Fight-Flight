// Every aircraft off the runway, onto the runway, off the catapult and into the wire, on the real page, from beside it: are its wheels on the ground, is its nose clear, does its hook reach?
//   node tools/wheelsall.chrome.mjs <ids> [out.jpg] [field|ship]      four pictures an aircraft on the field, three on the ship, in a row, and a line of numbers for each (begins every film and landing anew: tools/lookreal.mjs swaps aircraft in the middle of one, and they float)
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
const ids = process.argv[2].split(','), out = process.argv[3] ?? 'shots/wheelsall.jpg', ship = process.argv[4] === 'ship', N = ship ? 3 : 4, root = path.resolve(import.meta.dirname, '..'), files = [], t0 = Date.now(); fs.mkdirSync('shots', { recursive: true });
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => fs.readFile(path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)), (err, data) => { if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(new URL(req.url, 'http://x').pathname)] ?? 'application/octet-stream' }); res.end(data); }));
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, protocolTimeout: 200000, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
let errors = 0;
try {
  const page = await browser.newPage(); await page.setViewport({ width: 480, height: 230, deviceScaleFactor: 1.4, isMobile: true, hasTouch: true });
  page.on('pageerror', e => { errors++; console.log('[pageerror]', String(e).slice(0, 300)); }); page.on('console', m => { if (m.type() === 'error' && !/404|Failed to load/.test(m.text())) { errors++; console.log('[console error]', m.text().slice(0, 300)); } });
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&q=best&gov=0&nowarm=1&takeoff=1${ship ? '&carrier=1' : ''}&soon=1`, { waitUntil: 'load' });
  await page.waitForFunction('document.body.classList.contains("ready") && window.__game?.landing', { timeout: 100000 });
  const draw = n => page.evaluate(n => new Promise(r => { let k = 0; const f = () => (++k > n ? r() : requestAnimationFrame(f)); f(); }), n);
  const shot = async (id, name, said) => { await draw(5); const f = `/tmp/wa-${process.pid}-${files.length}-${id}-${name}.jpg`; await page.screenshot({ path: f, type: 'jpeg', quality: 86 }); files.push(f); console.log(id, name, JSON.stringify(said)); };
  await page.evaluate(() => {
    const G = window.__game, F = G.takeoff, L = G.landing, R = G.rig, M = G.camera, V = M.position.constructor, D = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), film = F.step, step = L.step, b = new V(), q = new G.jet.group.quaternion.constructor();
    G.scenery.setHomeSky('noon'); G.scenery.setSky('noon'); document.head.insertAdjacentHTML('beforeend', '<style>#hud, #ui, #touch, .btn, button, #radar, canvas ~ * { visibility: hidden !important }</style>');
    window.S = { from: [-17, 0.4, 2.5], at: [0, -0.2, 0.5], fov: 50 };
    const put = () => { const s = window.S; q.setFromAxisAngle(new V(0, 1, 0), Math.atan2(-G.flight.forward.x, -G.flight.forward.z)); const g = G.jet.group.position; M.position.set(...s.from).applyQuaternion(q).add(g); b.set(...s.at).applyQuaternion(q).add(g); M.up.set(0, 1, 0); if (M.fov !== s.fov) { M.fov = s.fov; M.updateProjectionMatrix(); } M.lookAt(b); M.updateMatrixWorld(); };
    for (const o of [F, L]) { const was = o.look; o.look = function (...a) { const r = was.apply(this, a); put(); return r; }; } const up = R.update; R.update = function (...a) { const r = up.apply(this, a); put(); return r; };
    F.step = dt => film.call(F, Math.min(dt, 0.0005)); L.step = (dt, i) => step.call(L, Math.min(dt, 0.0005), i); G.combat.setEnabled?.(false);
    const said = () => ({ y: +G.flight.pos.y.toFixed(2), pitch: +(G.flight.pitch / D).toFixed(1), v: Math.round(G.flight.speed), jet: G.jet.airframeId ?? G.jet.model?.id });
    window.go = async (id, from) => { if (L.on) L.leave?.(); if (G.started) G.end(); const o = G.progress.record.owned.jets; if (!o.includes(id)) o.push(id); G.progress.select('jet', id); await new Promise(r => setTimeout(r, 450)); F.from = from; G.begin({ mode: 'free' }); G.combat.setEnabled?.(false); G.jet.paintNow?.(); G.jet.tanks?.away?.(); return { on: F.on, ship: !!F.plan?.ship }; };
    window.film = t => { const P = F.plan; if (typeof t === 'string') { const [k, d] = t.split('+'); t = P[k] + +d; } while (F.on && F.t < t) { film.call(F, 1 / 60); G.jet.update(1 / 60, G.flight); } return { t: +F.t.toFixed(2), ...said(), up: +(G.flight.pos.y - (P.ground ?? 0)).toFixed(2) }; };
    window.land = at => { while (F.on) film.call(F, 1 / 60); L.offer(at ? { why: 'free', at } : { why: 'free' }); L.begin(); return { on: L.on }; };
    window.pilot = (kind, more) => { const inp = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, targetHold: false }, until = A => (kind === 'near' ? A.dist < more : A.phase === 'roll' && (A.deck ? A.caught && A.since > A.caught + more : A.since > more));
      for (let i = 0; i < 9000 && L.on && !until(L.run); i++) { const A = L.run, s = A.geo.slope; inp.x = clamp((clamp(-A.v / 380, -0.25, 0.25) - A.psi) * 5 - A.bank, -1, 1); inp.y = clamp((-s - clamp(A.off, -3, 4) * D - A.gam) * 12, -1, 1); inp.brake = A.spd > A.ref + 5 ? 0.6 : 0; step.call(L, 1 / 60, inp); G.jet.update(1 / 60, G.flight); }
      return { ...said(), on: L.on, phase: L.run?.phase, h: L.run && +L.run.h.toFixed(2), wire: L.run?.wire }; };
  });
  for (const id of ids) {
    try {
      if (!ship) {
        console.log(id, JSON.stringify(await page.evaluate(i => window.go(i, null), id))); await draw(3);
        await shot(id, 'stand', await page.evaluate(() => window.film(1.2)));
        await shot(id, 'rotate', await page.evaluate(() => window.film('rotate+0.75')));
        await shot(id, 'up', await page.evaluate(() => window.film('lift+0.7')));
        await page.evaluate(() => window.land(null)); await shot(id, 'touch', await page.evaluate(() => window.pilot('roll', 0.15)));
        continue;
      }
      console.log(id, JSON.stringify(await page.evaluate(i => window.go(i, 'carrier'), id))); await draw(3);
      await shot(id, 'cat', await page.evaluate(() => window.film(1.45)));
      await page.evaluate(() => window.land('carrier')); await shot(id, 'in', await page.evaluate(() => window.pilot('near', 60)));
      await shot(id, 'wire', await page.evaluate(() => window.pilot('roll', 0.35)));
    } catch (e) { errors++; console.log('FAIL', id, String(e).slice(0, 300)); while (files.length % N) files.push(files.at(-1)); }
  }
} catch (e) { errors++; console.log('FAIL', String(e).slice(0, 400)); }
if (files.length) spawnSync('montage', ['-label', '%t', ...files, '-tile', (2 * N) + 'x', '-geometry', '400x+2+2', '-pointsize', '9', out]);
await browser.close(); server.close(); console.log(`${errors} errors, ${((Date.now() - t0) / 1000).toFixed(0)} s`); process.exit(errors ? 1 : 0);
