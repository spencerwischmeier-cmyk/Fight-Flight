// Is anything missed that src/in-sight.js leaves out? The same staged moment drawn twice in one page, as it is and with everything drawn (SIGHT.all), from many places round the airfield and the ship, under several skies: how far the
// two pictures differ, view by view, beside how far two pictures of the same thing do. The worst are kept side by side, with the difference.
//   (through run/shot.sh) [DPR=2] [W=844 H=390] node tools/sightsame.chrome.mjs <folder for pictures> [group,group: way, field, ship, long, woods] [sky,sky: noon] [seconds, 270]
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
const [out = 'shots/sight', groups = 'way,field,ship', skies = 'noon', secs = '270'] = process.argv.slice(2), root = path.resolve(import.meta.dirname, '..'), t0 = Date.now(), W = +(process.env.W ?? 844), H = +(process.env.H ?? 390), DPR = +(process.env.DPR ?? 2);
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.css': 'text/css' };
const server = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } if (f.endsWith('src/main.js')) d = String(d).replace('window.__ready = true;', 'window.__draw = draw; window.__jet = jet; window.__ready = true;'); r.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); r.end(d); }); });
await new Promise(r => server.listen(0, r)); fs.mkdirSync(out, { recursive: true });
// (at: along the runway, across it, up, and how far to the right of its line the nose points; ship: across and along her, up)
const VIEWS = {
  way: [[-3200, 40, 190, 1], [-2300, 0, 140, 0], [-1700, -60, 100, 4], [-1200, 0, 75, 0], [-800, 20, 52, -2], [-560, 0, 34, 0]].map(at => ({ at, speed: 75 })),
  field: [[-430, 0, 2.4, 0], [-200, 0, 2.4, -25], [40, 0, 2.4, -60], [200, -10, 2.4, -100], [330, 30, 2.4, 160], [120, -260, 120, 140], [-600, -300, 200, 60], [400, 500, 260, -150], [-30, -95, 2.4, 20]].map(at => ({ at, speed: 0 })),
  long: [[-900, 0, 60, 0], [-430, 0, 2.4, -14], [330, 30, 2.4, -150]].map(at => ({ at, speed: 0, fov: 11 })),
  // (over: along and across the runway, metres above the ground there: the woods' own trees, src/trees.js)
  woods: [[2600, 300, 60, 0], [2600, 300, 60, 120], [3200, 1900, 90, -70], [-2400, 2400, 150, 40], [4200, -900, 45, 200], [1500, 3200, 300, 150], [-1200, 4300, 110, -20], [5200, 1200, 700, 90]].map(over => ({ over, speed: 200, gear: 0 })),
  ship: [[-6, 110, 21.4], [-6, 60, 21.4], [8, -90, 26, 170], [-12, 40, 25, -70], [14, 20, 30, 80], [-8, 170, 34, 0], [-4, 420, 45], [-10, 900, 80], [-10, 1250, 100], [-300, 40, 60, 90], [260, -200, 90, -130]].map(ship => ({ ship, speed: 0 })),
};
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, protocolTimeout: 280000, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage'] });
const page = await browser.newPage(); await page.setViewport({ width: W, height: H, deviceScaleFactor: DPR }); page.on('pageerror', e => console.log('page error', String(e).slice(0, 300)));
await page.evaluateOnNewDocument(() => { let s = 7; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; });
await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&still=1&gov=0`, { waitUntil: 'load' }); await page.waitForFunction('window.__ready === true', { timeout: 200000, polling: 200 }); console.log('up after', ((Date.now() - t0) / 1000).toFixed(0), 's');
const LOOK = async (sky, o, w, h) => {
  const F = window.__flight, R = F.renderer, gl = R.getContext(), S = F.game.scenery, { SIGHT } = window.__sight ??= await import('/src/in-sight.js'), names = ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced'], D = 180 / Math.PI, B = S.base, C = F.game.carrier;
  if (window.__sky !== sky) { S.setSky(sky); window.__sky = sky; }
  if (o.at) { const [u, v, up, off] = o.at, c = Math.cos(B.heading), s = Math.sin(B.heading); o = { ...o, pos: [B.x + c * u - s * v, B.height + up, B.z + s * u + c * v], hdg: Math.atan2(-c, -s) * D - off }; }
  if (o.over) { const [u, v, up, off] = o.over, c = Math.cos(B.heading), s = Math.sin(B.heading), x = B.x + c * u - s * v, z = B.z + s * u + c * v; o = { ...o, pos: [x, Math.max(0, S.heightAt(x, z)) + up, z], hdg: Math.atan2(-c, -s) * D - off }; }
  if (o.ship) { C.place({ x: 25600, z: 38400, heading: 0, speed: 0 }); o = { ...o, pos: [25600 + o.ship[0], o.ship[2], 38400 + o.ship[1]], hdg: o.ship[3] ?? 0 }; }
  F.still({ w, h, cam: 'chase', gear: 1, ...o }); const cam = F.game.camera; if (o.fov) { cam.fov = o.fov; cam.updateProjectionMatrix(); }
  const made = 'made' + !!o.ship; if (!window[made]) { window[made] = true; for (let q = 0; q < 2; q++) { for (const n of names) gl[n] = () => {}; try { for (let k = 0; k < 700 - 400 * q; k++) window.__draw(); } finally { for (const n of names) delete gl[n]; } await new Promise(r => setTimeout(r, 2500)); } for (let k = 0; k < 6; k++) window.__draw(); }
  const T = {}, shot = all => { SIGHT.all = all; R.info.autoReset = false; window.__draw(); R.info.reset(); window.__draw(); T[all] = R.info.render.triangles; const c = document.createElement('canvas'), v = document.querySelector('#view'); c.width = v.width; c.height = v.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(v, 0, 0); return { c, d: g.getImageData(0, 0, c.width, c.height).data }; };
  const a = shot(false), b = shot(true), a2 = shot(false); SIGHT.all = false;
  const diff = (p, q) => { const n = p.c.width, m = p.c.height, bl = new Map(); let sum = 0, over = 0; for (let i = 0; i < p.d.length; i += 4) { const e = (Math.abs(p.d[i] - q.d[i]) + Math.abs(p.d[i + 1] - q.d[i + 1]) + Math.abs(p.d[i + 2] - q.d[i + 2])) / 3; if (!e) continue; sum += e; if (e > 12) over++; const k = ((i / 4 / n) / 24 | 0) * 1000 + ((i / 4 % n) / 24 | 0), z = bl.get(k) ?? [0, 0, 0]; for (let c = 0; c < 3; c++) z[c] += p.d[i + c] - q.d[i + c]; bl.set(k, z); } let worst = 0, where = 0; for (const [k, z] of bl) { const e = (Math.abs(z[0]) + Math.abs(z[1]) + Math.abs(z[2])) / 3 / 576; if (e > worst) { worst = e; where = k; } } return { mean: sum / (n * m), worst, x: where % 1000 * 24, y: (where / 1000 | 0) * 24, over }; };
  const d = diff(a, b), e = diff(a, a2), x = Math.max(0, Math.min(a.c.width - 300, d.x - 138)), y = Math.max(0, Math.min(a.c.height - 150, d.y - 63)), s = document.createElement('canvas'); s.width = 1212; s.height = 300; const g = s.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(a.c, x, y, 300, 150, 0, 0, 600, 300); g.drawImage(b.c, x, y, 300, 150, 606, 0, 600, 300);
  return { d, e, on: T[false], all: T[true], crop: s.toDataURL('image/jpeg', 0.9).split(',')[1] };
};
let bad = 0; const rows = [];
for (const sky of skies.split(',')) for (const G of groups.split(',')) for (const o of VIEWS[G]) {
  if (Date.now() - t0 > +secs * 1000) { console.log('(out of time)'); break; }
  const r = await page.evaluate(LOOK, sky, o, W, H), name = `${sky} ${G} ${(o.at ?? o.ship ?? o.over).join(' ')}`; if (r.d.worst > r.e.worst + 4 || r.d.mean > r.e.mean + 0.2) bad++;      // (the sea, the clouds and the grass move from one drawing to the next)
  console.log(`${name.padEnd(34)} ${(r.all / 1000).toFixed(0).padStart(4)}k triangles, now ${(r.on / 1000).toFixed(0).padStart(4)}k   mean ${r.d.mean.toFixed(3)} (twice the same ${r.e.mean.toFixed(3)})   worst block ${r.d.worst.toFixed(1).padStart(5)} (${r.e.worst.toFixed(1)}) at ${r.d.x}, ${r.d.y}   ${r.d.over} points over 12`); rows.push([r.d.worst - r.e.worst, name, r.crop]);
}
rows.sort((a, b) => b[0] - a[0]); for (const [i, [w, name, crop]] of rows.slice(0, 6).entries()) { fs.writeFileSync(path.join(out, `worst-${i}.jpg`), Buffer.from(crop, 'base64')); console.log(`worst-${i}.jpg: ${name}, ${w.toFixed(1)} more than twice the same (left as it is now, right with everything drawn, twice as large)`); }
console.log(bad ? `${bad} views where something can be seen to be missing` : 'nothing is missed'); await browser.close(); server.close(); process.exit(0);
