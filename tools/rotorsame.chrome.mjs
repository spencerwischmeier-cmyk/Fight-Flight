// Is a helicopter's rotor the same drawn once (src/foe-moving.js, `once`) as drawn twice, its far side and then its near one? The same staged moment on the real page: once, twice, once again; how far the
// second lies from the first, beside how far the third does (sea and clouds go on moving).   /home/claude/run/shot.sh 200 node tools/rotorsame.chrome.mjs ['fly-heli:0:front,fly-heli:0:side@dusk']
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import { stage } from './foedies.mjs';
fs.mkdirSync('shots', { recursive: true });
// (a wreck comes last: its fire goes on lighting whatever is staged in the same place after it)
const ALL = 'fly-heli:0:front,fly-heli:0:side,fly-heli:0:front@dusk';
const [list = ALL, quality = 'best', w = '640', h = '300'] = process.argv.slice(2), root = path.resolve(import.meta.dirname, '..'), t0 = Date.now(), at = () => `${Math.round((Date.now() - t0) / 1000)} s`;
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
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&q=${quality}&nowarm=1&takeoff=0`, { waitUntil: 'load' });
  await page.waitForFunction('document.body.classList.contains("ready") && window.__game?.landing', { timeout: 140000 }); await page.waitForFunction('window.__game.combat.cruiser?.look', { timeout: 40000 }).catch(() => console.log('no cruiser, no submarine')); console.log('ready', at());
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
  await page.evaluate(() => { const C = window.__game.combat, lay = C._layJets.bind(C); C._layJets = (eye, now) => { lay(eye, now); for (const e of C.enemies) if (e.kind === 'heli' && e.alive && !e.wing) C.movingParts.rotors(e, 1.7); }; });      // (staged, it hangs from nobody's orders and would stand there without its rotors)
  let sky = views[0].sky, first = true;
  const V = () => page.evaluate(() => { let m = null; window.__game.jet.scene.traverse(o => { if (o === window.__game.combat.movingParts.rotor) m = o; }); return [m?.count, m?.visible, m?.material.forceSinglePass]; }), pass = once => page.evaluate(once => { const m = window.__game.combat.movingParts.rotor.material; m.forceSinglePass = once; m.needsUpdate = true; }, once);
  const pics = [];
  for (const v of views) {
    if (v.sky !== sky) { await page.evaluate(s => window.__game.scenery.setHomeSky(s), sky = v.sky); await draw(20); }
    await page.evaluate(v => window.__go(v), { at: v.at, look: v.look, fov: v.fov * 0.6, does: v.does }); await draw(first ? 24 : 6); first = false; const set = [];
    for (const [k, once] of [['once', true], ['twice', false], ['again', true]]) { await pass(once); await draw(3); const file = `shots/rotor-${v.name.replace(/\W/g, '_')}-${k}.png`; await page.screenshot({ path: file }); set.push(file); if (k !== 'again') console.log(v.name, k, JSON.stringify(await V())); }
    pics.push(set);
  }
  spawnSync('python3', ['-c', "import sys\nfrom PIL import Image, ImageChops, ImageStat\nf = sys.argv[1:]\nrows = []\nfor i in range(0, len(f), 3):\n    a, b, c = [Image.open(x).convert('RGB') for x in f[i:i+3]]\n    d, e = ImageChops.difference(a, b), ImageChops.difference(a, c)\n    print(f[i], 'once and twice: mean %.3f, most %d; once and once: mean %.3f, most %d' % (sum(ImageStat.Stat(d).mean) / 3, max(x[1] for x in d.getextrema()), sum(ImageStat.Stat(e).mean) / 3, max(x[1] for x in e.getextrema())))\n    rows.append([a, b, d.point(lambda x: min(255, x * 6))])\nw, h = rows[0][0].size\ns = Image.new('RGB', (w * 3, h * len(rows)))\n[s.paste(p, (k * w, j * h)) for j, r in enumerate(rows) for k, p in enumerate(r)]\ns.save('shots/rotorsame.jpg', quality=90)", ...pics.flat()], { stdio: 'inherit' });
} catch (e) { errors++; console.log('FAIL', String(e).slice(0, 400)); }
await browser.close(); server.close(); console.log(errors ? `${errors} errors` : 'no errors'); process.exit(errors ? 1 : 0);
