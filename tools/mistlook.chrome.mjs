// The aircraft in cloud, two copies of the game side by side: flown through the edges and the insides of clouds, some frames of each (what VEIL_MAIN in src/jet.js draws; round 31). One sheet: A over B, moment by moment.
//   shot.sh 290 node tools/mistlook.chrome.mjs <copy A> <copy B> [out.jpg]
import puppeteer from 'puppeteer-core'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { spawnSync } from 'child_process';
const [a, b, out = 'shots/mist/sheet.jpg'] = process.argv.slice(2), dir = path.dirname(out); fs.mkdirSync(dir, { recursive: true });
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.css': 'text/css' };
// (sky, how thick the cloud is to be where the aircraft is at the start, camera, frames flown)
const SHOTS = [['noon', 0.10, { cam: 'chase' }, 4], ['noon', 0.10, { cam: 'chase' }, 5], ['noon', 0.10, { cam: 'chase' }, 12], ['noon', 0.5, { cam: 'chase' }, 6], ['dusk', 0.15, { cam: 'chase' }, 6], ['dusk', 0.6, { cam: 'chase' }, 8], ['storm', 0.3, { cam: 'chase' }, 8], ['noon', 0.15, { cam: 'orbit', orbit: 0.9, dist: 14, height: 4 }, 3], ['dusk', 0.15, { cam: 'orbit', orbit: 2.2, dist: 22, height: 5 }, 3], ['noon', 0.2, { cam: 'cockpit' }, 4]];
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage'], protocolTimeout: 240000 }), t0 = Date.now();
for (const [i, folder] of [a, b].entries()) {
  const root = path.resolve(folder), server = http.createServer((q, res) => { const f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); res.end(d); }); }); await new Promise(r => server.listen(0, r));
  const page = await browser.newPage(); await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 1 }); await page.evaluateOnNewDocument(() => { let s = 7; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; }); page.on('pageerror', e => console.log('page error', String(e).slice(0, 300)));
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&still=1&gov=0&light=full`, { waitUntil: 'load' }); await page.waitForFunction('window.__ready === true', { timeout: 200000, polling: 200 });
  for (const [k, s] of SHOTS.entries()) {
    const got = await page.evaluate(([sky, thick, cam, frames]) => {
      const F = window.__flight, W = F.world; if (F.sky !== sky) { F.game.scenery.setSky(sky); F.sky = sky; F.still({ w: 844, h: 390, cam: 'chase', pos: [25600, 1500, 38400] }); }
      let at = null, best = 1e9; const low = 1400 + W.cloudLift;
      for (let y = low + 60; y < low + 900 && best > 0.02; y += 90) for (let j = 0; j < 4000; j++) { const r = 40 * Math.sqrt(j) * 3, x = 25600 + r * Math.cos(j * 2.39996), z = 38400 + r * Math.sin(j * 2.39996), d = W.cloudAt(x, y, z); if (d > 0 && Math.abs(d - thick) < best) { best = Math.abs(d - thick); at = [x, y, z]; if (best < 0.02) break; } }
      F.still({ w: 844, h: 390, pos: at, advance: true, frames, speed: 240, ...cam }); const m = F.game.jet?.shared?.uMistOn;
      return [document.querySelector('#view').toDataURL('image/png'), at?.map(Math.round).join(' '), m ? m.value : ''];
    }, s); fs.writeFileSync(`${dir}/${i ? 'B' : 'A'}${k}.png`, Buffer.from(got[0].split(',')[1], 'base64')); if (i) console.log(k, s[0], s[1], got[1], ' mist', got[2]);
  }
  await page.close();
}
await browser.close(); console.log(((Date.now() - t0) / 1000).toFixed(0), 's');
const r = spawnSync('python3', ['-c', `
import sys, numpy as np
from PIL import Image
d, out, n = sys.argv[1], sys.argv[2], int(sys.argv[3]); cells = []
for k in range(n):
    A, B = [Image.open(f'{d}/{t}{k}.png').convert('RGB') for t in 'AB']; x, y = np.asarray(A).astype(float), np.asarray(B).astype(float); e = np.abs(x - y); print(k, 'mean', round(e.mean(), 3), 'middle', round(e[90:310, 220:630].mean(), 3), 'whole shift there', (y - x)[90:310, 220:630].mean((0, 1)).round(2))
    box = (222, 90, 622, 300); c = Image.new('RGB', (400, 424)); c.paste(A.crop(box), (0, 0)); c.paste(B.crop(box), (0, 212)); cells.append(c)
W = 5; s = Image.new('RGB', (W * 404, -(-n // W) * 430)); [s.paste(c, (i % W * 404, i // W * 430)) for i, c in enumerate(cells)]; s.save(out, quality=92)
`, dir, out, String(SHOTS.length)], { encoding: 'utf8' }); console.log(r.stdout + r.stderr.slice(-600)); process.exit(0);
