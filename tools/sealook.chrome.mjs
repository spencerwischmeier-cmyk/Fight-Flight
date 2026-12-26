// The sea on the real page, from any place, no aircraft in the way: one sheet, shots/sea-real.jpg, the most wanted first (what there is when time runs out is on the sheet).
//   W=640 H=300 timeout 280 node tools/sealook.chrome.mjs [names, comma between; none: all] [quality] [sheet]
// (the page is staged as in tools/shipeye.chrome.mjs: the carrier at 25,600, 38,400, three ships off her port side)
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
fs.mkdirSync('shots', { recursive: true });
const [only = '', quality = 'best', out = 'shots/sea-real.jpg'] = process.argv.slice(2), root = path.resolve(import.meta.dirname, '..'), t0 = Date.now(), at = () => `${Math.round((Date.now() - t0) / 1000)} s`;
// name: [sky, what is there, from (metres off the ship's middle, or off the first of the convoy, the helicopters, the station), to, field of view]
const VIEWS = {
  bow: ['noon', 'ship', [-60, 14, -190], [-10, 2, -110], 46], low: ['noon', 'world', [21000, 16, 47000], [21700, 0, 46300], 52], wake: ['noon', 'ship', [60, 30, 330], [0, 0, 150], 50],
  wash: ['noon', 'wash', [28, 9, 26], [-60, -14, -6], 52], coast: ['noon', 'world', [34800, 200, 31900], [35000, 0, 31300], 50], shallows: ['noon', 'world', [34900, 1500, 32500], [34000, 0, 31000], 50], high: ['noon', 'world', [21000, 900, 47000], [24000, 0, 45000], 52],
  convoy: ['noon', 'convoy', [230, 60, 260], [0, 0, 40], 48],
  duskway: ['dusk', 'ship', [30, 75, 860], [-20, 0, 400], 50], duskbow: ['dusk', 'ship', [-26, 7, -185], [-6, 4, -130], 46], dusklow: ['dusk', 'world', [21000, 30, 47000], [21340, -60, 46060], 52],
  island: ['noon', 'world', [30500, 60, 21500], [33000, 100, 25500], 52],
  storm: ['storm', 'world', [21000, 30, 47000], [21500, -120, 47860], 52], stormwake: ['storm', 'ship', [60, 30, 330], [0, 0, 150], 50],
};
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => { const f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)); fs.readFile(f, (err, data) => { if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); res.end(data); }); });
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, protocolTimeout: 200000, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--disable-dev-shm-usage'] });
let errors = 0; const files = [], sheet = () => files.length && spawnSync('montage', ['-label', '%t', ...files, '-tile', '3x', '-geometry', '+2+2', out]);
process.on('SIGTERM', () => { sheet(); browser.close(); process.exit(1); });
try {
  const page = await browser.newPage(); await page.setViewport({ width: +(process.env.W ?? 640), height: +(process.env.H ?? 300), deviceScaleFactor: 1, isMobile: true, hasTouch: true });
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
    window.__at = { world: new M.position.constructor(), wash: new M.position.constructor(21060, 18, 46900), ship, convoy: L[0].pos.clone().setY(0) }; window.__helis = () => { const H = C.spawnHelis({ n: 2, lifters: 1 }); window.__at.helis = H[0].pos; return H.length; };
    window.__go = ([, what, from, to, fov]) => {
      const p = window.__at[what], h = what === 'convoy' ? L[0].heading : what === 'helis' ? G.combat.enemies.find(e => e.pos === p)?.heading ?? 0 : 0, c = Math.cos(h), s = Math.sin(h), w = q => [p.x + q[0] * c + q[2] * s, p.y + q[1], p.z - q[0] * s + q[2] * c], a = w(from), b = w(to);
      window.__eye = { from: a, to: b, fov }; const f = G.flight; f.pos.set(a[0] - (b[0] - a[0]) * 0.3, a[1] + 260, a[2] - (b[2] - a[2]) * 0.3); f._sync?.();
      if (what === 'wash') { f.pos.copy(p); f.vel?.set(235, 0, 0); f.heading = -Math.PI / 2; f._sync?.(); const q = p.clone(), vel = q.clone().set(235, 0, 0); for (let i = 240; i >= 0; i--) G.jet.seaWash?.(1 / 60, { pos: q.set(p.x - i * 235 / 60, 18, p.z), forward: vel, shift: null }, 1); }
      C.player.pos.copy(f.pos); for (const c of [G.scenery.around]) while (c?.tasks?.length) c.tasks.shift()();
    };
    document.head.insertAdjacentHTML('beforeend', '<style>#hud, #ui, #touch, .btn, button, #radar { visibility: hidden !important }</style>');
  });
  let sky = 'noon', first = true;
  for (const [name, v] of Object.entries(VIEWS).filter(([n]) => !only || only.split(',').includes(n))) {
    if (v[0] !== sky) { await page.evaluate(s => window.__game.scenery.setHomeSky(s), sky = v[0]); await draw(24); }
    await page.evaluate(v => window.__go(v), v); await draw(first ? 40 : 8); first = false; { const f = `/tmp/sea-${name}.jpg`; await page.screenshot({ path: f, type: 'jpeg', quality: 92 }); files.push(f); }
    console.log(name, at(), JSON.stringify(await page.evaluate(() => { const i = window.__game.renderer.info.render, K = window.__game.carrier; return { calls: i.calls, tris: i.triangles, close: !!K.close.on, hull: K.hull.visible, far: K.simple.visible }; })));
  }
} catch (e) { errors++; console.log('FAIL', String(e).slice(0, 400)); }
sheet(); await browser.close(); server.close(); console.log(errors ? `${errors} errors` : 'no errors'); process.exit(errors ? 1 : 0);
