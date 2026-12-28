// Clouds in flight on the real page, two copies of the game side by side: the same thirty frames, flown, each at 1/60 s, at step 0 of the governor's ladder (or RUNG=; GRAIN=37 gives B another throw of the grain: how far a copy is from itself), and of each copy the last picture and the
// one before it. Prints for the sky's part of the picture how far the two copies are apart, how sharp each is, and how much each changes from one frame to the next (its boiling, and what flies by, which is the same for both).
//   W=1266 H=585 /home/claude/run/shot.sh 290 node tools/cloudfilm.chrome.mjs <copy A, or - for its pictures of the last time> <copy B> [out folder] [views]
import puppeteer from 'puppeteer-core'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { spawnSync } from 'child_process';
const [a, b, out = 'shots/film', only = ''] = process.argv.slice(2), W = +(process.env.W ?? 1266), H = +(process.env.H ?? 585), N = +(process.env.N ?? 28); fs.mkdirSync(out, { recursive: true });
const VIEWS = { noon: ['noon', { pos: [25600, 1450, 38400], pitch: 9 }], above: ['noon', { pos: [25600, 3400, 38400], pitch: -5, hdg: 60, x: 0.25 }], dusk: ['dusk', { pos: [25600, 2300, 38400], pitch: 4, hdg: -20 }], turn: ['dusk', { pos: [25600, 2300, 38400], pitch: 4, hdg: 100, x: 0.6, y: 0.5 }], storm: ['storm', { pos: [25600, 1900, 38400], pitch: 5, hdg: 60 }],
  // (a view that holds still, as on the runway: N=60, and only by name)
  heldnoon: ['noon', { advance: false, pos: [25600, 25, 38400], pitch: 14, gear: 1, dt: 0 }], helddusk: ['dusk', { advance: false, pos: [25600, 25, 38400], pitch: 14, hdg: 60, gear: 1, dt: 0 }],
  // (from the seat, for the cockpit's own light: Q='&clouds=0' N=2, and only by name)
  seatnight: ['night', { cam: 'cockpit', pos: [25600, 900, 38400], hdg: 40, lookPitch: -18 }], seatdusk: ['dusk', { cam: 'cockpit', pos: [25600, 900, 38400], hdg: 110, lookYaw: 35, lookPitch: -25 }], seatleft: ['noon', { cam: 'cockpit', pos: [25600, 900, 38400], hdg: 200, bank: 25, lookYaw: -50, lookPitch: -30 }], seatstorm: ['storm', { cam: 'cockpit', pos: [25600, 900, 38400], hdg: 60, lookPitch: -12 }] };
// (the first frames after a cut: AFTER=1,4,8,9,12 films each view that many times, each time from a cut on: name@frames. `cut` and `cutseat` are framecost's noon and seat)
Object.assign(VIEWS, { cut: ['noon', { pos: [25600, 1500, 38400] }], cutseat: ['noon', { cam: 'cockpit', pos: [25600, 1500, 38400] }], cutdusk: ['dusk', { pos: [25600, 2300, 38400], pitch: 4, hdg: -20 }] });
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.css': 'text/css' };
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage'], protocolTimeout: 240000 }), t0 = Date.now();
const names = Object.keys(VIEWS).filter(n => (only ? only.split(',').includes(n) : !/^(seat|held|cut)/.test(n))).flatMap(n => (process.env.AFTER ? process.env.AFTER.split(',').map(k => `${n}@${k}`) : [n])), pages = [];
for (const [i, folder] of [a, b].entries()) {
  if (folder === '-') { pages.push(null); continue; }      // (the pictures of A that are there already)
  const root = path.resolve(folder), server = http.createServer((q, res) => { const f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); res.end(d); }); }); await new Promise(r => server.listen(0, r));
  const page = await browser.newPage(); await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 1 }); await page.evaluateOnNewDocument(() => { let s = 7; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; }); page.on('pageerror', e => console.log('page error', String(e).slice(0, 300))); page.on('console', m => { if (m.type() === 'error' && !/404|Failed to load/.test(m.text())) console.log('[console]', m.text().slice(0, 400)); });
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&still=1&gov=0&shapes=1${process.env.Q ?? ''}`, { waitUntil: 'load' }); await page.waitForFunction('window.__ready === true', { timeout: 200000, polling: 200 }); pages.push(page);
}
for (const n of names) for (const [i, page] of pages.entries()) {
  if (!page) continue;
  await page.bringToFront();
  const got = await page.evaluate((sky, o, W, H, N, rung, grain) => {
    const F = window.__flight, V = document.querySelector('#view'), was = F.rig.update; if (grain && !F.other) { F.other = F.world.render; F.world.render = function (c, t, f) { return F.other.call(this, c, t, f + grain); }; } F.game.scenery.setSky(sky); let k = 0; const c = document.createElement('canvas'); c.width = W; c.height = H;
    F.rig.update = function (...x) { if (++k === N) c.getContext('2d').drawImage(V, 0, 0, W, H); return was.apply(this, x); };
    F.still({ w: W, h: H, cam: 'chase', advance: true, frames: N, rung, speed: 260, ...o }); F.rig.update = was; const w = F.world; return [V.toDataURL('image/png'), c.toDataURL('image/png'), [w.cloudRT.width, w.accum[0].width, V.width]];
  }, ...VIEWS[n.split('@')[0]], W, H, +(n.split('@')[1] ?? N), +(process.env.RUNG ?? 0), i ? +(process.env.GRAIN ?? 0) : 0);
  fs.writeFileSync(`${out}/${i ? 'B' : 'A'}-${n}.png`, Buffer.from(got[0].split(',')[1], 'base64')); fs.writeFileSync(`${out}/${i ? 'B' : 'A'}-${n}-before.png`, Buffer.from(got[1].split(',')[1], 'base64')); if (n === names[0]) console.log(i ? 'B' : 'A', 'rays, memory, picture across:', ...got[2]);
}
await browser.close(); console.log(((Date.now() - t0) / 1000).toFixed(0), 's');
const r = spawnSync('python3', ['-c', `
import sys, numpy as np
from PIL import Image
out = sys.argv[1]
def L(f): return np.asarray(Image.open(out + '/' + f + '.png').convert('RGB')).astype(np.float32)
def hp(a):
    g = a @ np.array([.3, .59, .11], np.float32); s = sum(np.roll(np.roll(g, i, 0), j, 1) for i in range(-3, 4) for j in range(-3, 4)) / 49.0; return (g - s)[4:-4, 4:-4]
for n in sys.argv[2:]:
    A, B, a, b = L('A-' + n), L('B-' + n), L('A-' + n + '-before'), L('B-' + n + '-before'); top = slice(0, int(A.shape[0] * .45)); A, B, a, b = [x[top] for x in (A, B, a, b)]
    sa, sb = hp(A), hp(B); across = [np.abs(np.diff(x.mean(2), axis=1)).mean() for x in (A, B)]; print(f"{n:6} sharpness as samelook has it {across[0]:.3f} {across[1]:.3f} ({across[1] / across[0]:.3f})  apart {abs(A - B).mean():.2f} (worst block {abs(A - B).mean(2)[:A.shape[0] // 16 * 16, :A.shape[1] // 16 * 16].reshape(A.shape[0] // 16, 16, -1, 16).mean((1, 3)).max():.1f})   fine detail A {sa.std():.2f} B {sb.std():.2f} ({sb.std() / sa.std():.3f}), of it the same in both {max((sa * sb).mean(), 0) ** .5:.2f}   from frame to frame A {abs(A - a).mean():.2f} B {abs(B - b).mean():.2f}")
`, out, ...names], { encoding: 'utf8' }); console.log(r.stdout + r.stderr.slice(-600)); process.exit(0);
