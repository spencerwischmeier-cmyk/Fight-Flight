// The airfield (or the ship's deck) on the real page from any place, no aircraft in the way: pictures shots/eye-<name>.jpg.
//   node tools/fieldeye.mjs <sky> '<json: {"name":[u, v, up, toU, toV, toUp, fov], ...}>' [quality]        u along the runway, v across it (the sheds are at -v), up: metres
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
fs.mkdirSync('shots', { recursive: true });
const [sky = 'noon', views = '{}', quality = 'best'] = process.argv.slice(2), root = path.resolve(import.meta.dirname, '..');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => fs.readFile(path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)), (err, data) => {
  if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(new URL(req.url, 'http://x').pathname)] ?? 'application/octet-stream' }); res.end(data); }));
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, protocolTimeout: 200000, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
let errors = 0;
try {
  const page = await browser.newPage(); await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  page.on('pageerror', e => { errors++; console.log('[pageerror]', String(e).slice(0, 400)); });
  page.on('console', m => { if (m.type() === 'error' && !/404|Failed to load/.test(m.text())) { errors++; console.log('[console error]', m.text().slice(0, 300)); } });
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&q=${quality}&nowarm=1`, { waitUntil: 'load' });
  await page.waitForFunction('document.body.classList.contains("ready") && window.__game?.landing', { timeout: 100000 });
  const draw = n => page.evaluate(n => new Promise(r => { let k = 0; const f = () => (++k > n ? r() : requestAnimationFrame(f)); f(); }), n);
  await page.evaluate(sky => {
    const G = window.__game, R = G.rig, M = G.camera, up = R.update.bind(R), B = G.scenery.base, f = { x: B.x, z: B.z, height: B.height, ax: Math.cos(B.heading), az: Math.sin(B.heading) }; window.__eye = null;
    const put = () => { const e = window.__eye; if (!e) return; const at = (u, v) => [f.x + f.ax * u - f.az * v, f.z + f.az * u + f.ax * v], a = at(e[0], e[1]), b = at(e[3], e[4]); M.position.set(a[0], f.height + e[2], a[1]); M.up.set(0, 1, 0); M.lookAt(b[0], f.height + e[5], b[1]); if (e[6]) { M.fov = e[6]; M.updateProjectionMatrix(); } M.updateMatrixWorld(); };
    R.update = (...a) => { const r = up(...a); put(); return r; };
    G.scenery.setHomeSky(sky); for (const c of [G.scenery.around]) while (c?.tasks?.length) c.tasks.shift()();
G.takeoff.from = null; G.begin({ mode: 'free' }); if (G.takeoff.on) G.takeoff.skip?.(); G.combat.update = () => {}; G.flight.update = () => {};
    document.head.insertAdjacentHTML('beforeend', '<style>#hud, #ui, #touch, .btn, button, #radar { visibility: hidden !important }</style>');
  }, sky);
  let first = true;
  for (const [name, v] of Object.entries(JSON.parse(views))) {
    await page.evaluate(v => { window.__eye = v; }, v); await draw(first ? 170 : 12); first = false;
    await page.screenshot({ path: `shots/eye-${name}.jpg`, type: 'jpeg', quality: 88 }); console.log(name, JSON.stringify(await page.evaluate(() => { const i = window.__game.renderer.info.render, f = window.__game.flight.pos; return { calls: i.calls, tris: i.triangles }; })));
  }
} catch (e) { errors++; console.log('FAIL', String(e).slice(0, 400)); }
await browser.close(); server.close(); process.exit(errors ? 1 : 0);
