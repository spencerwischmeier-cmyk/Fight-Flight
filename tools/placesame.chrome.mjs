// The built places from close to, in one copy of the game, as pictures that tools like run/samelook.py lay beside another copy's (the same moment, the same dice): the two towns, the hidden harbour, the viaduct, a village, the
// northern houses, the airfield's people and parked aircraft, boats. For a change of how their numbers are written (src/short-numbers.js), or of what is built.
//   (through run/shot.sh, one copy a run) [DPR=2] node tools/placesame.chrome.mjs <copy> <folder for pictures> <tag> [view,view] [sky,sky: noon]
import puppeteer from 'puppeteer-core'; import http from 'http'; import fs from 'fs'; import path from 'path';
const [copy = '.', out = 'shots/pl', tag = 'a', only = '', skies = 'noon'] = process.argv.slice(2), root = path.resolve(copy), t0 = Date.now(), W = 844, H = 390, DPR = +(process.env.DPR ?? 1);
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp' };
const server = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } if (f.endsWith('src/main.js')) d = String(d).replace('window.__ready = true;', 'window.__draw = draw; window.__jet = jet; window.__ready = true;'); r.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); r.end(d); }); });
await new Promise(r => server.listen(0, r)); fs.mkdirSync(out, { recursive: true });
// name: x, z of what is looked at, from how far, from which side (degrees), how high above the ground there, and how narrow (degrees)
const VIEWS = { quay: [34149, 30523, 420, 200, 45, 40], quayclose: [34149, 30523, 190, 250, 24, 40], quayfar: [34149, 30523, 2600, 230, 260, 30], stonewake: [23411, 12886, 380, 30, 40, 40], hidden: [57000, 45600, 520, 100, 60, 40], viaduct: [39230, 28570, 330, 150, 60, 45], village: [50420, 49050, 150, 300, 22, 40], crew: ['field', 40, -40, 6, 45], north: ['northern houses', 0, 380, 60, 60, 40], rocks: ['Harrow rocks', 0, 900, 40, 160, 30] };
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, protocolTimeout: 280000, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage'] });
const page = await browser.newPage(); await page.setViewport({ width: W, height: H, deviceScaleFactor: DPR }); page.on('pageerror', e => console.log('page error', String(e).slice(0, 300)));
await page.evaluateOnNewDocument(() => { let s = 7; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; });
await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&still=1&gov=0`, { waitUntil: 'load' }); await page.waitForFunction('window.__ready === true', { timeout: 200000, polling: 200 }); console.log(tag, 'up after', ((Date.now() - t0) / 1000).toFixed(0), 's');
const LOOK = async (sky, v, w, h) => {
  const F = window.__flight, gl = F.renderer.getContext(), S = F.game.scenery, D = 180 / Math.PI, B = S.base, names = ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']; if (window.__sky !== sky) { S.setSky(sky); window.__sky = sky; }
  let [x, z, far, side, up, fov] = v;
  if (x === 'field') { const [, u, a, high, f] = v, c = Math.cos(B.heading), s = Math.sin(B.heading); fov = f; F.still({ w, h, cam: 'chase', gear: 1, speed: 0, pos: [B.x + c * u - s * a, B.height + high, B.z + s * u + c * a], hdg: Math.atan2(-c, -s) * D + 90 }); }
  else { if (typeof x === 'string') { let m = null; window.__jet.scene.traverse(o => { if (o.name === x) m = o; }); if (!m) return null; m.geometry.computeBoundingSphere(); const c = m.geometry.boundingSphere.center; x = c.x; z = c.z; }
    const a = side / D, px = x + Math.sin(a) * far, pz = z + Math.cos(a) * far, y = Math.max(0, S.heightAt(x, z), S.heightAt(px, pz)) + up; F.still({ w, h, cam: 'chase', pos: [px, y, pz], hdg: -side, speed: 200 }); }
  for (const n of names) gl[n] = () => {}; try { for (let k = 0; k < 420; k++) window.__draw(); } finally { for (const n of names) delete gl[n]; } await new Promise(r => setTimeout(r, 700));
  const cam = F.game.camera; cam.fov = fov; cam.updateProjectionMatrix(); for (let k = 0; k < 4; k++) window.__draw();
  const c = document.createElement('canvas'), q = document.querySelector('#view'); c.width = q.width; c.height = q.height; c.getContext('2d').drawImage(q, 0, 0); return c.toDataURL('image/png').split(',')[1];
};
for (const sky of skies.split(',')) for (const n of only ? only.split(',') : Object.keys(VIEWS)) { const d = await page.evaluate(LOOK, sky, VIEWS[n], W, H).catch(e => (console.log(n, String(e).slice(0, 200)), null)); if (d) fs.writeFileSync(path.join(out, `${tag}-${n}${sky === 'noon' ? '' : '_' + sky}.png`), Buffer.from(d, 'base64')); console.log(tag, sky, n, d ? 'ok' : 'nothing', ((Date.now() - t0) / 1000).toFixed(0), 's'); }
await browser.close(); server.close(); process.exit(0);
