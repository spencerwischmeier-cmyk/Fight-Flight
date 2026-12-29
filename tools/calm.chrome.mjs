// How restless is the ground in slow flight? The same short runs in two copies of the game, a sixtieth of a second a frame, 130 m/s, in the real page; and how far every point of a frame stands off the mean of the frame before and the one after
// (what merely moves does that too, but alike in both copies: the second number against the first is what counts). NORTH, round 39.
// STEP=0.04 in front: four centimetres a frame, less than a point of the picture: then nothing should jump at all, and what does are flecks that flash.
//   node tools/calm.chrome.mjs <copy A> <copy B> [names] [frames, 7]      jumps: points in a thousand more than 14 of 255 off their neighbours in time, in the lower half
import puppeteer from 'puppeteer-core'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { spawnSync } from 'child_process'; import os from 'os';
const [A, B, pick = '', n = '7'] = process.argv.slice(2), N = +n, mime = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json' };
const RUNS = [      // world metres to look at, from where (degrees), how far off, how high over the ground there, how far down, in whose light
  { name: 'hill', at: [35600, 28700], from: 200, off: 1300, over: 80, down: 3, in: 'noon' }, { name: 'heath', at: [37600, 28200], from: 90, off: 1500, over: 60, down: 5, in: 'noon' }, { name: 'coast', at: [33400, 27200], from: 285, off: 1500, y: 110, down: 4, in: 'noon' },
  { name: 'slab', at: [25000, 12700], from: 120, off: 1300, over: 70, down: 4, in: 'noon' }, { name: 'dusk', at: [35600, 28700], from: 200, off: 1700, over: 120, down: 3, in: 'dusk' },
  { name: 'nsnow', at: [57265, 8680], from: 240, off: 420, over: 55, down: 9, in: 'the-cornice' }, { name: 'nslope', at: [57880, 9180], from: 200, off: 700, over: 32, down: 4, in: 'noon' }, { name: 'nrock', at: [59388, 8300], from: 255, off: 800, y: 700, down: 5, in: 'dawn' }, { name: 'nwall', at: [57780, 8080], from: 285, off: 900, y: 460, down: 3, in: 'the-cornice' }, { name: 'nshore', at: [57180, 10880], from: 240, off: 1300, y: 160, down: 5, in: 'long-swell' },
].filter(r => !pick || pick.split(',').some(p => r.name.includes(p)));
const film = async root => {
  const s = http.createServer((q, r) => fs.readFile(path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(new URL(q.url, 'http://x').pathname)] ?? 'application/octet-stream' }); r.end(d); })); await new Promise(r => s.listen(0, r)); const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'calm-'));
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: true, protocolTimeout: 120000, args: ['--no-sandbox', '--mute-audio', '--disable-dev-shm-usage'] }), p = await b.newPage(); await p.setViewport({ width: 844, height: 390, deviceScaleFactor: 2 });
  await p.goto(`http://localhost:${s.address().port}/index.html?nosw=1&still=1&gov=0&q=best&rough=5`, { waitUntil: 'load' }); await p.waitForFunction('window.__ready === true', { timeout: 90000, polling: 300 });
  for (const j of RUNS) for (let i = 0; i < N; i++) {
    await p.evaluate(async (j, i, step) => {
      const F = window.__flight, G = F.game, S = G.scenery, { ACT_TWO } = await import('./src/mission-act2.js'), m = ACT_TWO.find(m => m.id === j.in), rest = ms => new Promise(r => setTimeout(r, ms));
      if (!i) { S.light(m ?? null); S.setSky(m?.sky ?? j.in, true, true); for (const l of S.islands) if (Math.hypot(l.x - j.at[0], l.z - j.at[1]) < l.radius * 1.5) S.pictures?.want?.(l.name); await rest(1200); }
      const a = j.from * Math.PI / 180, X = j.at[0] + Math.sin(a) * j.off, Z = j.at[1] - Math.cos(a) * j.off, y = Math.max(j.y ?? Math.max(0, S.heightAt(X, Z)) + j.over, Math.max(0, S.heightAt(X, Z)) + 25), k = i * step, o = { w: 844, h: 390, pos: [X - Math.sin(a) * k, y, Z + Math.cos(a) * k], hdg: Math.atan2(-(j.at[0] - X), -(j.at[1] - Z)) * 180 / Math.PI, pitch: -j.down, cam: 'chase', frames: 1, t: 20 + i / 60 };
      if (!i) { F.still({ ...o, frames: 3 }); await rest(1000); for (let q = 0; q < 4; q++) { F.still({ ...o, frames: 6 }); await rest(150); } } F.still(o);
    }, j, i, +(process.env.STEP ?? 130 / 60));
    await p.screenshot({ path: `${dir}/${j.name}-${i}.png` });
  }
  await b.close(); s.close(); return dir;
};
const [a, b] = await Promise.all([film(A), film(B)]);
{ const r = spawnSync('python3', ['-I', '-c', `
import sys, numpy as np
from PIL import Image
A,B,N=sys.argv[1],sys.argv[2],int(sys.argv[3])
for n in sys.argv[4].split(','):
    r=[]
    for d in (A,B):
        L=[np.asarray(Image.open('%s/%s-%d.png'%(d,n,i)).convert('L')).astype(np.float32)[330:] for i in range(N)]
        for l in L: l[90:330,560:1130]=0
        j=[np.abs(L[i]-0.5*(L[i-1]+L[i+1])) for i in range(1,N-1)]; r+=[np.mean([x.mean() for x in j]),1000*np.mean([(x>14).mean() for x in j])]
    print(n.ljust(8),'mean %.2f -> %.2f (%+.0f %%)   jumps %.1f -> %.1f in a thousand (%+.0f %%)'%(r[0],r[2],100*(r[2]/r[0]-1),r[1],r[3],100*(r[3]/max(r[1],1e-6)-1)))
`, a, b, String(N), RUNS.map(r => r.name).join(',')], { encoding: 'utf8' }); console.log(r.stdout + r.stderr); } fs.rmSync(a, { recursive: true, force: true }); fs.rmSync(b, { recursive: true, force: true }); process.exit(0);
