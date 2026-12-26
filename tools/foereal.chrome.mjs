// The other side on the real page, from where the player sees it: its aircraft, a pair in borrowed ones, ships, ground sites.
// Pictures shots/foe-<name>.jpg with draw calls and triangles; fails on any error from the page.   (without a browser: tools/foeeye.mjs)
//   flock -w 300 /tmp/chrome.lock timeout 240 node tools/foereal.chrome.mjs [names, comma between; none: all] [quality]
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
fs.mkdirSync('shots', { recursive: true });
const [only = '', quality = 'best'] = process.argv.slice(2), root = path.resolve(import.meta.dirname, '..'), t0 = Date.now(), at = () => `${Math.round((Date.now() - t0) / 1000)} s`;
// name: [sky, kind, from (metres off it: right of it, up, behind it), field of view]
const VIEWS = {
  fighter: ['noon', 'fighter', [9, 7, 24], 50], fighterfar: ['noon', 'fighter', [30, 25, 90], 50], ace: ['noon', 'ace', [-13, 6, -20], 50], below: ['noon', 'fighter', [6, -13, 14], 55], borrowed: ['noon', 'cd33', [12, 8, 24], 50], borrowed2: ['noon', 'gw34', [-11, 7, 22], 50],
  heavy: ['noon', 'heavy', [26, 14, 52], 50], gunship: ['noon', 'gunship', [24, 9, -34], 50], jammer: ['noon', 'jammer', [20, 8, -26], 50], heli: ['noon', 'heli', [12, 4, -16], 50],
  escort: ['noon', 'escort', [130, 60, 170], 45], cargo: ['noon', 'cargo', [-150, 50, -210], 45], gun: ['noon', 'gun', [30, 18, 52], 45], missile: ['noon', 'missile', [48, 22, -40], 45], radar: ['noon', 'radar', [-40, 24, 58], 45],
  duskfighter: ['dusk', 'fighter', [9, 6, 24], 50], duskfriend: ['dusk', 'friend', [-10, 6, 22], 50], duskescort: ['dusk', 'escort', [-130, 50, 170], 45],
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
  await page.evaluate(async () => {
    const G = window.__game, R = G.rig, M = G.camera, C = G.combat, up = R.update.bind(R); window.__eye = null;
    R.update = (...a) => { const r = up(...a), e = window.__eye; if (e) { M.position.fromArray(e.from); M.up.set(0, 1, 0); M.lookAt(...e.to); M.fov = e.fov; M.updateProjectionMatrix(); M.updateMatrixWorld(); } return r; };
    G.scenery.setHomeSky('noon'); G.takeoff.from = null; G.begin({ mode: 'free' }); if (G.takeoff.on) G.takeoff.skip?.(); C.setEnabled(false); C.player.invuln = 1e9; C.update = () => {}; G.flight.update = () => {};
    const { wantShape } = await import('/src/aircraft/shapes.js'), { borrow } = await import('/src/foe-look.js'), mids = C.friendMids;
    const ready = async id => { await wantShape(id); C._friendKind(id); while (mids.job) mids.work(50); if (!mids.kinds[id]) mids._begin(id); while (mids.job) mids.work(50); };
    window.__go = async ([, kind, from, fov]) => {
      for (const e of C.enemies) if (!e.site) { e.alive = false; e.fall = 0; e.sink = 0; } for (const f of C.friends) f.alive = false; C.convoys = false;
      let e, at = [25600, 1200, 38400], turn = 0;
      if (kind === 'escort' || kind === 'cargo') { [e] = C.spawnShips([{ kind, x: 25600, z: 38400, heading: 0 }]); const g = C.ground; C.ground = null; for (let i = 0; i < 1800; i++) { C._ship(e, 1 / 60); if (i % 6 === 0) { C.fleet.begin(); C.fleet.add(e); C.fleet.finish(); } } C.ground = g; at = [e.pos.x, 6, e.pos.z]; turn = e.heading; }
      else if (['gun', 'missile', 'radar'].includes(kind)) { e = C.enemies.find(x => x.alive && x.site && x.kind === kind); at = [e.pos.x, (e.base ?? e.pos.y) + 6, e.pos.z]; }
      else if (kind === 'friend') { await ready('gw34'); [e] = C.spawnFriends(1, { aircraft: 'gw34' }); }
      else { const own = kind === 'cd33' || kind === 'gw34'; if (own) await ready(kind); [e] = C.spawn(1, { kind: own ? 'fighter' : kind }); if (own) { C.wave = kind === 'cd33' ? 4 : 2; borrow(C, e); } }
      if (e.quat && at[1] === 1200) { e.pos.set(...at); e.quat.set(0, 0, 0, 1).setFromAxisAngle(M.position.clone().set(0, 0, 1), -0.38); e.fwd.set(0, 0, -1); e.sway = null; e.burn = 0.5; e.hitT = -9; }
      const c = Math.cos(turn), s = Math.sin(turn), a = [at[0] + from[0] * c + from[2] * s, at[1] + from[1], at[2] - from[0] * s + from[2] * c]; window.__eye = { from: a, to: at, fov };
      const f = G.flight; f.pos.set(a[0] - (at[0] - a[0]) * 0.8, a[1] + 160, a[2] - (at[2] - a[2]) * 0.8); f._sync?.(); C.player.pos.copy(f.pos); return `${e.kind} ${e.craft?.id ?? ''}`;
    };
    document.head.insertAdjacentHTML('beforeend', '<style>#hud, #ui, #touch, .btn, button, #radar { visibility: hidden !important }</style>');
  });
  let sky = 'noon', first = true;
  for (const [name, v] of Object.entries(VIEWS).filter(([n]) => !only || only.split(',').includes(n))) {
    if (v[0] !== sky) { await page.evaluate(s => window.__game.scenery.setHomeSky(s), sky = v[0]); await draw(24); }
    const what = await page.evaluate(v => window.__go(v), v); await draw(first ? 40 : 5); first = false; await page.screenshot({ path: `shots/foe-${name}.jpg`, type: 'jpeg', quality: 90 });
    console.log(name, what, at(), JSON.stringify(await page.evaluate(() => { const i = window.__game.renderer.info.render; return [i.calls, i.triangles]; })));
  }
} catch (e) { errors++; console.log('FAIL', String(e).slice(0, 400)); }
await browser.close(); server.close(); console.log(errors ? `${errors} errors` : 'no errors'); process.exit(errors ? 1 : 0);
