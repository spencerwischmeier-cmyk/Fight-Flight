// Can the aircraft's shorter shadow (src/shade-shape.js) be told from the whole one? The same staged moment drawn in one page with both, then the first once more: how far apart, aircraft by aircraft and light by light, beside how far two
// drawings of one thing lie apart; the worst are kept side by side, the difference six times over beneath them.
//   (through run/shot.sh) [DPR=3] node tools/shadesame.chrome.mjs <folder> [aircraft,aircraft] [seconds, 270]
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
const [out = 'shots/shade', ids = 'sf26,pa60,cd33,qm88,lb09', secs = '270'] = process.argv.slice(2), root = path.resolve(import.meta.dirname, '..'), t0 = Date.now(), W = +(process.env.W ?? 844), H = +(process.env.H ?? 390), DPR = +(process.env.DPR ?? 3);
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.css': 'text/css' };
const server = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } if (f.endsWith('src/main.js')) d = String(d).replace('window.__ready = true;', 'window.__draw = draw; window.__jet = jet; window.__ready = true;'); r.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); r.end(d); }); });
await new Promise(r => server.listen(0, r)); fs.mkdirSync(out, { recursive: true });
// (up: metres over the runway; from: where the eye is, in the aircraft's own metres; the lens as long as `fov` says)
const VIEWS = [['runway, from the side', { up: 2.1, gear: 1, from: [13, 3.2, 3], fov: 40 }], ['runway, behind', { up: 2.1, gear: 1, from: [-6, 5, 15], fov: 44 }], ['in the air', { up: 900, gear: 0, from: [9, 6, 10], fov: 40, bank: 25 }], ['close by the wing', { up: 900, gear: 0, from: [4.5, 3, 4.5], fov: 46 }], ['from the seat', { up: 900, gear: 0, cam: 'cockpit' }]];
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, protocolTimeout: 280000, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage'] });
const page = await browser.newPage(); await page.setViewport({ width: W, height: H, deviceScaleFactor: DPR }); page.on('pageerror', e => console.log('page error', String(e).slice(0, 300)));
await page.evaluateOnNewDocument(() => { let s = 7; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; });
await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&still=1&gov=0&shapes=1`, { waitUntil: 'load' }); await page.waitForFunction('window.__ready === true', { timeout: 200000, polling: 200 }); console.log('up after', ((Date.now() - t0) / 1000).toFixed(0), 's');
const LOOK = async (sky, id, o, w, h) => {
  const F = window.__flight, R = F.renderer, G = F.game, S = G.scenery, J = window.__jet, B = S.base, cam = G.camera, SHORT = G.shade.short;
  if (window.__sky !== sky) { S.setSky(sky); window.__sky = sky; }
  if (J.airframeId !== id) { const { wantShape, shapeHere } = await import('/src/aircraft/index.js'); wantShape(id); for (let k = 0; k < 100 && !shapeHere(id); k++) await new Promise(r => setTimeout(r, 100)); J.setAirframe(id); for (let k = 0; k < 60 && J.job; k++) { J.work?.(50); await new Promise(r => setTimeout(r, 20)); } }
  F.still({ w, h, cam: 'chase', speed: 0, hdg: 40, pos: [B.x, B.height + o.up, B.z], ...o });
  const place = () => { if (o.from) { const v = new cam.position.constructor(...o.from).applyQuaternion(J.group.quaternion).add(J.group.position); cam.position.copy(v); cam.up.set(0, 1, 0); cam.lookAt(J.group.position); cam.fov = o.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); } };
  const T = {}, shot = on => { SHORT.on = on; R.info.autoReset = false; place(); window.__draw(); R.info.reset(); place(); window.__draw(); T[on] = R.info.render.triangles; const c = document.createElement('canvas'), v = document.querySelector('#view'); c.width = v.width; c.height = v.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(v, 0, 0); return { c, d: g.getImageData(0, 0, c.width, c.height).data }; };
  shot(true); const a = shot(true), b = shot(false), a2 = shot(true); SHORT.on = true;
  const diff = (p, q) => { const n = p.c.width, bl = new Map(); let sum = 0, over = 0; for (let i = 0; i < p.d.length; i += 4) { const e = (Math.abs(p.d[i] - q.d[i]) + Math.abs(p.d[i + 1] - q.d[i + 1]) + Math.abs(p.d[i + 2] - q.d[i + 2])) / 3; if (!e) continue; sum += e; if (e > 12) over++; const x = (i / 4 % n) >> 4, y = Math.floor(i / 4 / n) >> 4, k = y * 4096 + x; bl.set(k, (bl.get(k) ?? 0) + e / 256); } let worst = 0, at = 0; for (const [k, v] of bl) if (v > worst) { worst = v; at = k; } return { mean: sum / (p.d.length / 4), worst, over, x: (at % 4096) * 16, y: Math.floor(at / 4096) * 16 }; };
  const d = diff(a, b), e = diff(a, a2), x = Math.max(0, Math.min(a.c.width - 320, d.x - 152)), y = Math.max(0, Math.min(a.c.height - 200, d.y - 92)), s = document.createElement('canvas'); s.width = 1284; s.height = 400; const g = s.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(a.c, x, y, 320, 200, 0, 0, 640, 400); g.drawImage(b.c, x, y, 320, 200, 644, 0, 640, 400);
  return { d, e, on: T[true], all: T[false], crop: s.toDataURL('image/jpeg', 0.92).split(',')[1], whole: a.c.toDataURL('image/jpeg', 0.8).split(',')[1], id: J.airframeId };
};
let bad = 0; const rows = [];
for (const id of ids.split(',')) for (const [sky, V] of [['noon', VIEWS], ['dusk', VIEWS.slice(0, 3)]]) for (const [what, o] of V) {
  if (Date.now() - t0 > +secs * 1000) { console.log('(out of time)'); break; }
  const r = await page.evaluate(LOOK, sky, id, o, W, H); if (r.d.worst > r.e.worst + 6 || r.d.mean > r.e.mean + 0.15) bad++;
  console.log(`${`${r.id} ${sky}, ${what}`.padEnd(38)} ${(r.all / 1000).toFixed(0)}k triangles, now ${(r.on / 1000).toFixed(0)}k   mean ${r.d.mean.toFixed(3)} (twice the same ${r.e.mean.toFixed(3)})   worst block ${r.d.worst.toFixed(1)} (${r.e.worst.toFixed(1)})   ${r.d.over} points over 12 (${r.e.over})`); rows.push([r.d.worst - r.e.worst, `${id} ${sky}, ${what}`, r.crop, r.whole]);
}
rows.sort((a, b) => b[0] - a[0]); for (const [i, [w, name, crop, whole]] of rows.slice(0, 6).entries()) { fs.writeFileSync(path.join(out, `worst-${i}.jpg`), Buffer.from(crop, 'base64')); fs.writeFileSync(path.join(out, `whole-${i}.jpg`), Buffer.from(whole, 'base64')); console.log(`worst-${i}.jpg: ${name}, ${w.toFixed(1)} more than twice the same (left the short list, right the whole one, twice as large)`); }
console.log(bad ? `${bad} views where the shadow differs` : 'no view where the shadow differs'); await browser.close(); server.close(); process.exit(0);
