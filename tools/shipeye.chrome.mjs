// The carrier, the fleet's small ships, the helicopters and the station on the real page, from any place, no aircraft in the way:
// pictures shots/ship-<name>.jpg, each with its draw calls and triangles; fails on any error from the page.
//   flock -w 300 /tmp/chrome.lock timeout 240 node tools/shipeye.chrome.mjs [names, comma between; none: all] [quality]
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
fs.mkdirSync('shots', { recursive: true });
const [only = '', quality = 'best'] = process.argv.slice(2), root = path.resolve(import.meta.dirname, '..'), t0 = Date.now(), at = () => `${Math.round((Date.now() - t0) / 1000)} s`;
// name: [sky, what is there, from (metres off the ship's middle, or off the first of the convoy, the helicopters, the station), to, field of view]
const VIEWS = {
  astern: ['noon', 'ship', [130, 60, 520], [0, 8, 40], 42], stern: ['noon', 'ship', [60, 26, 262], [2, 8, 130], 48], bow: ['noon', 'ship', [-95, 16, -285], [0, 12, -60], 46],
  near1250: ['noon', 'ship', [-820, 130, -935], [0, 12, 0], 15], near1350: ['noon', 'ship', [-886, 140, -1010], [0, 12, 0], 13.9], far2350: ['noon', 'ship', [-1542, 244, -1757], [0, 12, 0], 8], far2450: ['noon', 'ship', [-1607, 254, -1830], [0, 12, 0], 7.7],
  convoy: ['noon', 'convoy', [420, 520, 900], [-100, 0, 60], 50], cargo: ['noon', 'convoy', [230, 34, 210], [0, 10, 40], 48],
  station: ['noon', 'station', [-150, 62, 190], [10, 6, 0], 46], domes: ['noon', 'station', [70, 16, 120], [0, 10, -10], 50],
  duskway: ['dusk', 'ship', [-30, 85, 1050], [0, 10, 100], 40], duskconvoy: ['dusk', 'convoy', [260, 160, 700], [-60, 0, 60], 50],
  helis: ['noon', 'helis', [38, -9, 62], [0, 0, 0], 48],
};
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => { const f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)); fs.readFile(f, (err, data) => { if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); res.end(data); }); });
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, protocolTimeout: 200000, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--disable-dev-shm-usage'] });
let errors = 0;
try {
  const page = await browser.newPage(); await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  page.on('pageerror', e => { errors++; console.log('[pageerror]', String(e).slice(0, 400)); });
  page.on('console', m => { if (m.type() === 'error' && !/404|Failed to load/.test(m.text())) { errors++; console.log('[console error]', m.text().slice(0, 300)); } });
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&q=${quality}&nowarm=1&takeoff=0`, { waitUntil: 'load' });
  await page.waitForFunction('document.body.classList.contains("ready") && window.__game?.landing', { timeout: 140000 }); console.log('ready', at());
  const draw = n => page.evaluate(n => new Promise(r => { let k = 0; const f = () => (++k > n ? r() : requestAnimationFrame(f)); f(); }), n);
  await page.evaluate(() => {
    const G = window.__game, R = G.rig, M = G.camera, C = G.combat, up = R.update.bind(R); window.__eye = null;
    R.update = (...a) => { const r = up(...a), e = window.__eye; if (e) { M.position.fromArray(e.from); M.up.set(0, 1, 0); M.lookAt(...e.to); M.fov = e.fov; M.updateProjectionMatrix(); M.updateMatrixWorld(); } return r; };
    G.scenery.setHomeSky('noon'); G.takeoff.from = null; G.begin({ mode: 'free' }); if (G.takeoff.on) G.takeoff.skip?.(); C.setEnabled(false); C.player.invuln = 1e9; const step = C.update; C.update = () => {}; G.flight.update = () => {};
    const X = 25600, Z = 38400; G.carrier.place({ x: X, z: Z, heading: 0, speed: 13 }); for (const _ of G.carrier.close.steps()) void _; G.carrier.run = 700; const ship = G.carrier.pos.clone();
    const L = C.spawnShips([{ kind: 'cargo', x: X - 7000, z: Z + 500, heading: 0 }, { kind: 'escort', x: X - 6640, z: Z + 400, heading: 0 }, { kind: 'cargo', x: X - 7000, z: Z + 1100, heading: 0 }]); const ground = C.ground; C.ground = null; L[0].course = L[1].course = 1.4;
    for (let i = 0; i < 60 * 62; i++) { for (const e of L) C._ship(e, 1 / 60); C.fleet.begin(); for (const e of L) C.fleet.add(e); C.fleet.finish(); }
    C.ground = ground; window.__station = () => { const f = G.flight, S = G.scenery.north?.station ?? G.scenery.sites?.station; if (S) { f.pos.set(S.x, 900, S.z); C.player.pos.copy(f.pos); } const r = C.spawnStation({ radio: false }); window.__at.station = C.station.pos; return r && r.sites.length; };
    window.__at = { ship, convoy: L[0].pos.clone().setY(0) }; window.__helis = () => { const H = C.spawnHelis({ n: 2, lifters: 1 }); window.__at.helis = H[0].pos; return H.length; };
    window.__go = ([, what, from, to, fov]) => {
      const p = window.__at[what], h = what === 'convoy' ? L[0].heading : what === 'helis' ? G.combat.enemies.find(e => e.pos === p)?.heading ?? 0 : 0, c = Math.cos(h), s = Math.sin(h), w = q => [p.x + q[0] * c + q[2] * s, p.y + q[1], p.z - q[0] * s + q[2] * c], a = w(from), b = w(to);
      window.__eye = { from: a, to: b, fov }; const f = G.flight; f.pos.set(a[0] - (b[0] - a[0]) * 0.3, a[1] + 260, a[2] - (b[2] - a[2]) * 0.3); f._sync?.(); C.player.pos.copy(f.pos);
    };
    document.head.insertAdjacentHTML('beforeend', '<style>#hud, #ui, #touch, .btn, button, #radar { visibility: hidden !important }</style>');
  });
  let sky = 'noon', first = true;
  for (const [name, v] of Object.entries(VIEWS).filter(([n]) => !only || only.split(',').includes(n))) {
    if (v[0] !== sky) { await page.evaluate(s => window.__game.scenery.setHomeSky(s), sky = v[0]); await draw(30); }
    if (v[1] === 'station' && !(await page.evaluate(() => !!window.__at.station))) { console.log('station:', await page.evaluate(() => window.__station())); await draw(40); }
    if (v[1] === 'helis') console.log('helicopters:', await page.evaluate(() => { const G = window.__game; G.flight.pos.set(36000, 500, 36500); G.combat.player.pos.copy(G.flight.pos); return window.__helis(); }));
    await page.evaluate(v => window.__go(v), v); await draw(first ? 60 : 8); first = false; await page.screenshot({ path: `shots/ship-${name}.jpg`, type: 'jpeg', quality: 90 });
    console.log(name, at(), JSON.stringify(await page.evaluate(() => { const i = window.__game.renderer.info.render, K = window.__game.carrier; return { calls: i.calls, tris: i.triangles, close: !!K.close.on, hull: K.hull.visible, far: K.simple.visible }; })));
  }
} catch (e) { errors++; console.log('FAIL', String(e).slice(0, 400)); }
await browser.close(); server.close(); console.log(errors ? `${errors} errors` : 'no errors'); process.exit(errors ? 1 : 0);
