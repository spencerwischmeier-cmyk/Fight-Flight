// The burst, the trails, the gun's hits and a great one's end on the real page, step by step: the fight's own clock is stood still and run on by hand between the pictures.
//   timeout 440 node tools/burstreal.chrome.mjs [names, or name*] ...      W, H: one picture (640 x 300); Q: quality (best). shots/burstreal.jpg, written again after every picture
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
fs.mkdirSync('shots/burstreal', { recursive: true });
const root = path.resolve(import.meta.dirname, '..'), t0 = Date.now(), w = +(process.env.W ?? 640), h = +(process.env.H ?? 300), O = [25600, 1500, 38400];
const foe = (kind, end, y = O[1]) => `const e = C.spawn(1, { kind: '${kind}', hold: 99 })[0]; e.pos.set(${O[0]}, ${y}, ${O[2]}); e.fwd.set(0.85, 0.05, -0.5).normalize(); e.vel.copy(e.fwd).multiplyScalar(230); e.speed = 230; C.ends.force = '${end}'; window.__e = e; const p = e.pos.clone();`;
const kill = (kind, end, k = 1.05) => foe(kind, end) + `C.explode(p, ${k}); C.ends.struck.copy(p); C.ends.struckAt = C.now; e.hp = 1; C._hitEnemy(e, 999, 'missile'); return () => p;`;
// name: [sky, kind of view { back, low, aside, fov }, what begins it, the seconds at which it is drawn]
const V = {
  hit300: ['noon', { back: 300, low: 25, fov: 45 }, kill('fighter', 'dive'), [0.03, 0.12, 0.3, 0.6, 1, 1.8, 3.2, 6]],
  ball: ['noon', { back: 260, low: 25, fov: 45 }, kill('fighter', 'ball'), [0.4, 1]],
  hit1000: ['noon', { back: 1000, low: 60, fov: 45 }, kill('fighter', 'dive'), [0.3]],
  trail: ['noon', { back: -260, low: 40, fov: 50 }, `C._launch(new V(${O[0] - 700}, ${O[1]}, ${O[2]}), new V(1, 0.1, 0).normalize(), 330, null, true); const p = new V(${O[0]}, ${O[1] + 30}, ${O[2]}); return () => p;`, [2.4, 5]],
  gun: ['noon', { back: -46, low: 8, aside: 26, fov: 40 }, foe('fighter', 'dive') + `e.hp = e.maxHp = 1e5; window.__each = n => { if (n % 4 === 0 && e.alive) C._strike(e.pos, 1, e.vel, e); }; return () => e.pos;`, [0.7]],
  great: ['noon', { back: 520, low: -60, fov: 45 }, `const p = new V(${O[0]}, 4, ${O[2]}); C.groundBlast(p, 2.1, true); const q = new V(${O[0]}, 90, ${O[2]}); return () => q;`, [0.6, 2]],
  high: ['noon', { back: 420, low: 60, fov: 40 }, foe('fighter', 'dive', 7400) + `const at = e.pos.clone(); window.__each = () => { e.pos.y = 7400; }; return () => e.pos;`, [6]],
  flak: ['dusk', { back: 160, low: 8, fov: 45 }, `const p = new V(${O[0]}, ${O[1]}, ${O[2]}); for (let i = 0; i < 5; i++) C._burst({ pos: p.clone().add(new V(i * 40 - 80, i % 2 * 24 - 8, -i * 25)), hit: 0, near: 1 }); return () => p;`, [0.1, 0.9]],
  dusk300: ['dusk', { back: 300, low: 25, fov: 45 }, kill('fighter', 'dive'), [0.05, 0.4, 1, 2.2]],
  dusk1000: ['dusk', { back: 1000, low: 60, fov: 45 }, kill('fighter', 'dive'), [0.4]],
  dusk3000: ['dusk', { back: 3000, low: 60, fov: 45 }, kill('fighter', 'dive'), [0.3]],
  falls: ['dusk', { back: 130, low: 8, aside: 50, fov: 45 }, kill('heavy', 'roll') + '', [2.4], '__e'],
  night300: ['night', { back: 300, low: 25, fov: 45 }, kill('fighter', 'dive'), [0.05, 0.4, 1]],
};
const want = process.argv.slice(2), names = Object.keys(V).filter(n => !want.length || want.some(q => q === n || (q.endsWith('*') && n.startsWith(q.slice(0, -1)))));
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => { const f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)); fs.readFile(f, (err, data) => { if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'text/javascript' }); res.end(data); }); });
await new Promise(r => server.listen(0, r));
const files = []; let errors = 0;
const sheet = () => files.length && spawnSync('python3', ['-c', "import sys\nfrom PIL import Image, ImageDraw\nf = [Image.open(x) for x in sys.argv[2:]]\nw, h = f[0].size\ns = Image.new('RGB', (w * 4, h * -(-len(f) // 4)))\nfor i, x in enumerate(f):\n    ImageDraw.Draw(x).text((5, 3), sys.argv[2 + i].split('/')[-1][:-4], fill=(255, 255, 255)); s.paste(x, (i % 4 * w, i // 4 * h))\ns.save(sys.argv[1], quality=88)", 'shots/burstreal.jpg', ...files]);
const say = (...a) => console.log(`${Math.round((Date.now() - t0) / 1000)} s`, ...a);
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, protocolTimeout: 200000, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--disable-dev-shm-usage', '--hide-scrollbars'] });
try {
  const page = await browser.newPage(); await page.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  page.on('pageerror', e => { errors++; say('[pageerror]', String(e).slice(0, 400)); });
  page.on('console', m => { if (m.type() === 'error' && !/404|Failed to load/.test(m.text())) { errors++; say('[console error]', m.text().slice(0, 300)); } });
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&q=${process.env.Q ?? 'best'}&nowarm=1&takeoff=0`, { waitUntil: 'load' });
  await page.waitForFunction('document.body.classList.contains("ready") && window.__game?.landing', { timeout: 160000 }); say('ready');
  await page.evaluate(async sky => {
    const G = window.__game, R = G.rig, M = G.camera, C = G.combat, up = R.update.bind(R), THREE = await import('three'), B = await import('/src/burst-picture.js'); window.__eye = null; window.__steps = 0; window.__n = 0;
    for (let i = 0; i < 400 && !B.READY.burst; i++) await new Promise(r => setTimeout(r, 25)); window.__came = B.READY.burst;
    R.update = (...a) => { const r = up(...a), e = window.__eye; if (e) { const p = e.on(), v = e.v; M.position.set(p.x + (v.aside ?? 0), p.y - (v.low ?? 0), p.z + v.back); M.up.set(0, 1, 0); M.lookAt(p.x, p.y, p.z); M.fov = v.fov; M.updateProjectionMatrix(); M.updateMatrixWorld(); } return r; };
    G.scenery.setHomeSky(sky); G.takeoff.from = null; G.begin({ mode: 'free' }); if (G.takeoff.on) G.takeoff.skip?.(); C.setEnabled(false); C.convoys = false; G.flight.update = () => {};
    const real = C.update.bind(C); C.update = (dt, i, t) => { C.player.invuln = 1e9; while (window.__steps > 0) { window.__steps--; window.__each?.(window.__n++); real(1 / 60, i, t); } };
    window.__go = (v, does, on) => {
      for (const q of C.enemies) { C._clear?.(q); q.alive = false; q.sink = 0; q.wreck = false; q.fall = 0; } C._sweep?.(); C.ends.clear(); for (const b of C.bits) b.alive = false; for (const m of C.missiles) m.alive = false; for (const p of C.parts) p.alive = false; for (const T of [C.ribbons, C.trails]) for (const r of T.items) { r.used = r.open = false; r.dirty = true; } for (const s of C.jet.moment?.blasts ?? []) s.born = -9;
      let a = 7; Math.random = () => (a = (a * 16807) % 2147483647) / 2147483647; window.__each = null; window.__n = 0;
      const f = G.flight; f.pos.set(25600 + (v.aside ?? 0) + 40, 1500 + 60, 38400 + v.back + 120); f._sync?.(); C.player.pos.copy(f.pos);
      const p = new Function('C', 'G', 'THREE', 'V', does)(C, G, THREE, THREE.Vector3); window.__eye = { v, on: on ? () => window[on].pos : p };
    };
    document.head.insertAdjacentHTML('beforeend', '<style>#hud, #ui, #touch, .btn, button, #radar, canvas ~ * { visibility: hidden !important }</style>');
  }, V[names[0]][0]); say('the pictures of the burst have come:', await page.evaluate('window.__came'));
  const draw = n => page.evaluate(n => new Promise(r => { let k = 0; const f = () => (++k > n ? r() : requestAnimationFrame(f)); f(); }), n);
  let sky = V[names[0]][0], first = true;
  for (const n of names) {
    const [s, v, does, at, on] = V[n]; if (s !== sky) { await page.evaluate(s => window.__game.scenery.setHomeSky(s), sky = s); await draw(16); }
    try { await page.evaluate((v, d, on) => window.__go(v, d, on), v, does, on); } catch (e) { errors++; say('FAIL', n, String(e).slice(0, 300)); continue; }
    if (first) { await draw(14); first = false; await page.evaluate((v, d, on) => window.__go(v, d, on), v, does, on); }
    let was = 0;
    for (const t of at) {
      await page.evaluate(k => { window.__steps = k; }, Math.max(1, Math.round((t - was) * 60))); was = t; await draw(3);
      const file = `shots/burstreal/${n}-${t}.jpg`; await page.screenshot({ path: file, type: 'jpeg', quality: 92 }); files.push(file); say(n, t, JSON.stringify(await page.evaluate(() => { const i = window.__game.renderer.info.render; return [i.calls, i.triangles]; }))); if (files.length % 4 === 0) sheet();
    }
  }
} catch (e) { errors++; say('FAIL', String(e).slice(0, 400)); }
sheet(); await browser.close(); server.close(); say(errors ? `${errors} errors` : 'no errors'); process.exit(errors ? 1 : 0);
