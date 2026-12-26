// One run of the real page, one sheet of the carrier: node tools/decksheet.chrome.mjs [out.jpg] [name,name]     (round 17; W and H: the size of one picture)
// Each view: [name, sky, what]. what: { film: t } the catapult's film at t; { at, look, fov } an eye in the ship's own metres; { trap: until } somebody flown in until then, seen from his seat (`seat`) or behind; once he is down it is the film's picture
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
const out = process.argv[2] ?? 'shots/decksheet.jpg', only = process.argv[3]?.split(','), W = +(process.env.W ?? 640), H = +(process.env.H ?? 300), root = path.resolve(import.meta.dirname, '..'); fs.mkdirSync('shots', { recursive: true });
const VIEWS = [          // (first what an eye of my own sees: from the trap on the landing's film holds the camera). hour: the clock of steam and spray stands at that second; wet: the deck is
  ['film4', 'noon', { film: 6.0 }], ['escort', 'noon', { at: [-1690, 34, -800], look: [-1750, 18, -905], fov: 48 }], ['escortbow', 'noon', { at: [-1815, 15, -1055], look: [-1750, 15, -940], fov: 42 }], ['group', 'noon', { at: [-2700, 190, 260], look: [-700, 0, -250], fov: 40 }],
  ['squadron', 'noon', { at: [1000, 170, 1300], look: [0, 18, 0], fov: 10 }], ['astern', 'dusk', { at: [34, 27, 300], look: [0, 14, 150], fov: 45 }], ['escortdusk', 'dusk', { at: [-1590, 22, -1010], look: [-1750, 18, -905], fov: 48 }],
  ['stormdeck', 'storm', { at: [-14, 23, 60], look: [14, 20, 20], fov: 60, wet: 1 }], ['stormbow', 'storm', { at: [-70, 34, -215], look: [4, 18, -110], fov: 48, wet: 1, hour: 9.35 }], ['escortnight', 'night', { at: [-1600, 40, -700], look: [-1750, 18, -905], fov: 45 }],
  ['approach', 'dusk', { trap: 'A.dist < 420' }], ['trap', 'night', { trap: 'A.phase === "roll" && A.caught && A.since > A.caught + 0.35' }],
  // (earlier rounds; by name only)
  ['cat1', 'noon', { film: 1.3 }, 1], ['bow', 'noon', { at: [-34, 13, -245], look: [4, 16, -100], fov: 22 }, 1], ['port', 'noon', { at: [-150, 22, 30], look: [0, 15, 10], fov: 60 }, 1], ['wings', 'noon', { at: [8, 24, -20], look: [24.5, 21, -34], fov: 50, wings: 5 }, 1], ['shield', 'noon', { at: [1, 20.6, -41], look: [9.5, 20.6, -27], fov: 50 }, 1],
  ['tow', 'noon', { at: [-2, 22, 20], look: [12, 20.5, 44], fov: 45, tow: 46 }, 1], ['nightdeck', 'night', { at: [-14, 24, 30], look: [20, 22, 4], fov: 60 }, 1], ['quarter', 'dusk', { at: [-240, 30, 260], look: [0, 14, 40], fov: 35 }, 1], ['nightseat', 'night', { trap: 'A.dist < 60', seat: 1 }, 1],
];
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => { const f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)); fs.readFile(f, (err, data) => { if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); res.end(data); }); });
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, protocolTimeout: 200000, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--disable-dev-shm-usage'] });
let errors = 0; const files = [], began = Date.now(), at = () => `${Math.round((Date.now() - began) / 1000)} s`;
const sheet = () => files.length && spawnSync('montage', ['-label', '%t', ...files, '-tile', '3x', '-geometry', `${W}x+2+2`, out]);
process.on('SIGTERM', () => { sheet(); browser.close(); process.exit(1); });
try {
  const page = await browser.newPage(); await page.setViewport({ width: W, height: H, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  page.on('pageerror', e => { errors++; console.log('[pageerror]', String(e).slice(0, 400)); });
  page.on('console', m => { if (m.type() === 'error' && !/404|Failed to load/.test(m.text())) { errors++; console.log('[console error]', m.text().slice(0, 500)); } });
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&q=best&nowarm=1&takeoff=1&carrier=1`, { waitUntil: 'load' });
  await page.waitForFunction('document.body.classList.contains("ready") && window.__game?.landing', { timeout: 100000 }); console.log('ready', at());
  const draw = n => page.evaluate(n => new Promise(r => { let k = 0; const f = () => (++k > n ? r() : requestAnimationFrame(f)); f(); }), n);
  await page.evaluate(() => {
    const G = window.__game, D = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), L = G.landing, F = G.takeoff, R = G.rig, M = G.camera, step = L.step, film = F.step, up = R.update, look = F.look, V = M.position.constructor, a = new V(), b = new V(); window.__eye = null;
    L.step = (dt, input) => step(Math.min(dt, 0.002), input); F.step = dt => film.call(F, Math.min(dt, 0.002));          // (all but still while a picture is drawn)
    const put = () => { const e = window.__eye; if (!e) return; G.carrier.toWorld(e.at, a); G.carrier.toWorld(e.look, b); M.position.copy(a); M.up.set(0, 1, 0); M.lookAt(b); if (M.fov !== e.fov) { M.fov = e.fov; M.updateProjectionMatrix(); } M.updateMatrixWorld(); };
    R.update = function (...q) { const r = up.apply(this, q); put(); return r; }; F.look = function (...q) { const r = look.apply(this, q); put(); return r; };
    window.film = t => { while (F.on && F.t < t) { film.call(F, 1 / 60); G.jet.update(1 / 60, G.flight); } };
    window.pilot = until => { const inp = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, targetHold: false }; for (let i = 0; i < 9000 && L.on && !until(L.run); i++) { const A = L.run, s = A.geo.slope; inp.x = clamp((clamp(-A.v / 380, -0.25, 0.25) - A.psi) * 5 - A.bank, -1, 1); inp.y = clamp((-s - clamp(A.off, -3, 4) * D - A.gam) * 12, -1, 1); inp.brake = A.spd > A.ref + 5 ? 0.6 : 0; step(1 / 60, inp); G.jet.update(1 / 60, G.flight); } return L.run && { d: Math.round(L.run.dist), phase: L.run.phase, on: L.on }; };
    document.head.insertAdjacentHTML('beforeend', '<style>#hud, #ui, #touch, .btn, button, #radar, canvas ~ * { visibility: hidden !important }</style>');
    G.scenery.setHomeSky('noon'); F.take = 0; G.begin({ mode: 'free' }); const K = G.carrier.close; for (const _ of K.steps()) void _; for (const _ of G.carrier._finer()) void _; const glow = K.glow; K.glow = (S, cam, now) => glow.call(K, S, cam, window.__hour ?? now);
  });
  let sky = 'noon', first = true;
  for (const [name, s, v, old] of VIEWS) {
    if (only ? !only.includes(name) : old) continue;
    if (s !== sky) { await page.evaluate(s => { const G = window.__game; G.scenery.setHomeSky(s); G.scenery.setSky(s); }, sky = s); await draw(6); }
    const says = await page.evaluate(v => {
      const G = window.__game, K = G.carrier.close; window.__eye = v.at ? v : null; window.__hour = v.hour; if (v.wet) K.u.uWet.value = v.wet; if (v.film) window.film(v.film); let r = '';
      if (v.trap) { if (G.takeoff.on) { window.film(99); } if (!G.landing.on) { G.landing.offer({ why: 'free', at: 'carrier' }); G.landing.begin(); } G.rig.mode = v.seat ? 'cockpit' : 'chase'; r = JSON.stringify(window.pilot(new Function('A', 'return ' + v.trap))); }
      if (v.tow) { const T = K.stage.tow; T.z = v.tow; T.want = v.tow > 40 ? 12 : 72; T.hold = 0; T.v = 1.3; } if (v.wings) K.wing0 = K.then - v.wings;
      let n = 0; while (K.job && n++ < 1e5) if (K.job.next().done) K.job = null; return r;
    }, v);
    await draw(first ? 16 : 4); first = false; const f = `/tmp/decksheet-${files.length}-${name}.jpg`; await page.screenshot({ path: f, type: 'jpeg', quality: 90 }); files.push(f);
    console.log(name, at(), says);
  }
} catch (e) { errors++; console.log('FAIL', String(e).slice(0, 400)); }
sheet(); await browser.close(); server.close(); console.log(errors ? `${errors} errors` : 'no errors', at()); process.exit(errors ? 1 : 0);
