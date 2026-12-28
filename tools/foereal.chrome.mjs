// The other side on the real page: its aircraft, ships and ground sites, whole, hit and dying, each staged by `stage` in tools/foedies.mjs (what the words mean stands there).
// One sheet a sky, shots/foereal-noon.jpg and -dusk.jpg, written again after every picture, so that a run that is cut short still leaves one; fails on any error from the page.
//   timeout 280 node tools/foereal.chrome.mjs ['fly-fighter:1,gun:0,cargo:14:two,radar:3@dusk'] [quality] [w] [h]
// Without a browser: tools/foedies.mjs (the same pictures, no shadows), tools/foeeye.mjs.
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import { stage } from './foedies.mjs';
fs.mkdirSync('shots', { recursive: true });
// (a wreck comes last: its fire goes on lighting whatever is staged in the same place after it)
const ALL = 'fly-jammer:0:side,fly-heli:0:front,fly-lifter:0:front,cruiser:0,submarine:0,fortress:0,gun:0,hulk-Mortar:0.5:wing,hulk-Gannet:0.6,fly-fighter:0.6:side@dusk,fly-heavy:0.5:side@dusk,submarine:0:bow@dusk,cruiser:4:sinks12@dusk,hulk-Pike:0.8@dusk,hulk-fighter:0.8@dusk';
const [list = ALL, quality = 'best', w = '640', h = '300'] = process.argv.slice(2), root = path.resolve(process.env.GAME ?? path.resolve(import.meta.dirname, '..')), t0 = Date.now(), at = () => `${Math.round((Date.now() - t0) / 1000)} s`;
const views = list.split(',').map(s => ({ name: s, ...stage(s, true) })).sort((a, b) => (a.sky === 'dusk') - (b.sky === 'dusk'));
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => { const f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)); fs.readFile(f, (err, data) => { if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); res.end(data); }); });
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, protocolTimeout: 200000, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--disable-dev-shm-usage'] });
let errors = 0;
const sheet = sky => { const own = views.filter(v => v.sky === sky && v.file).map(v => v.file); if (own.length) spawnSync('python3', ['-c', "import sys\nfrom PIL import Image\nf = [Image.open(x) for x in sys.argv[2:]]\nw, h = f[0].size\ns = Image.new('RGB', (w * 3 + 8, (h + 4) * ((len(f) + 2) // 3)))\n[s.paste(p, (i % 3 * (w + 4), i // 3 * (h + 4))) for i, p in enumerate(f)]\ns.save(sys.argv[1], quality=90)", `shots/foereal-${sky}.jpg`, ...own]); };
try {
  const page = await browser.newPage(); await page.setViewport({ width: +w, height: +h, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  page.on('pageerror', e => { errors++; console.log('[pageerror]', String(e).slice(0, 400)); });
  page.on('console', m => { if (m.type() === 'error' && !/404|Failed to load/.test(m.text())) { errors++; console.log('[console error]', m.text().slice(0, 300)); } });
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&q=${quality}${process.env.IDLE ? '' : '&nowarm=1'}&takeoff=0`, { waitUntil: 'load' });
  await page.waitForFunction('document.body.classList.contains("ready") && window.__game?.landing', { timeout: 140000 }); await page.waitForFunction('window.__game.combat.cruiser?.look', { timeout: 40000 }).catch(() => console.log('no cruiser, no submarine')); console.log('ready', at());
  if (process.env.IDLE) await new Promise(r => setTimeout(r, +process.env.IDLE));      // (IDLE=25000: so long on the title first, while src/spent.js lets go of what is on the chip; GAME=<another copy>)
  const draw = n => page.evaluate(n => new Promise(r => { let k = 0; const f = () => (++k > n ? r() : requestAnimationFrame(f)); f(); }), n);
  await page.evaluate(async sky => {
    const G = window.__game, R = G.rig, M = G.camera, C = G.combat, up = R.update.bind(R), THREE = await import('three'); window.__eye = null;
    R.update = (...a) => { const r = up(...a), e = window.__eye; if (e) { M.position.fromArray(e.at); M.up.set(0, 1, 0); M.lookAt(...e.look); M.fov = e.fov; M.updateProjectionMatrix(); M.updateMatrixWorld(); } return r; };
    G.scenery.setHomeSky(sky); G.takeoff.from = null; G.begin({ mode: 'free' }); if (G.takeoff.on) G.takeoff.skip?.(); C.setEnabled(false); C.player.invuln = 1e9; C.update = () => {}; G.flight.update = () => {}; C.convoys = false;
    window.__go = v => {
      const f = G.flight; f.pos.set(v.at[0] * 2 - v.look[0], v.at[1] + 160, v.at[2] * 2 - v.look[2]); f._sync?.(); C.player.pos.copy(f.pos);
      new Function('C', 'G', 'THREE', v.does)(C, G, THREE); C.player.pos.copy(f.pos); window.__eye = v;
    };
    document.head.insertAdjacentHTML('beforeend', '<style>#hud, #ui, #touch, .btn, button, #radar, canvas ~ * { visibility: hidden !important }</style>');
  }, views[0].sky);
  let sky = views[0].sky, first = true;
  for (const v of views) {
    if (v.sky !== sky) { await page.evaluate(s => window.__game.scenery.setHomeSky(s), sky = v.sky); await draw(20); }
    try { await page.evaluate(v => window.__go(v), { at: v.at, look: v.look, fov: v.fov, does: v.does }); } catch (e) { errors++; console.log('FAIL', v.name, String(e).slice(0, 300)); continue; }
    await draw(first ? 24 : 4); first = false; const file = `shots/foereal-${v.name.replace(/\W/g, '_')}.jpg`; await page.screenshot({ path: file, type: 'jpeg', quality: 92 }); v.file = file; sheet(v.sky);
    console.log(v.name, at(), JSON.stringify(await page.evaluate(() => { const i = window.__game.renderer.info.render; return [i.calls, i.triangles]; })));
  }
} catch (e) { errors++; console.log('FAIL', String(e).slice(0, 400)); }
await browser.close(); server.close(); console.log(errors ? `${errors} errors` : 'no errors'); process.exit(errors ? 1 : 0);
