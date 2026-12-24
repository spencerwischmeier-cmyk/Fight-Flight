// Starts the real game in headless Chrome, flies, and checks the islands: drawn without errors, solid under the
// jet, and steady when the jet crosses the seam of the repeating world. Slow here; run it under the Chrome lock:
// usage: flock /tmp/chrome.lock node tools/scenerytest.chrome.mjs [w] [h] [picture prefix]
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
fs.mkdirSync('shots', { recursive: true });
const root = path.resolve(import.meta.dirname, '..'), threeDir = path.resolve(import.meta.dirname, '../node_modules/three/build');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  fs.readFile(f, (err, data) => { if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); res.end(data); });
});
await new Promise(r => server.listen(0, r));
const [w, h, prefix] = [+(process.argv[2] ?? 844), +(process.argv[3] ?? 390), process.argv[4] ?? 'shots/scenery'];
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--hide-scrollbars'] });
const page = await browser.newPage();
await page.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
await page.setRequestInterception(true);
page.on('request', req => {
  const m = req.url().match(/cdn\.jsdelivr\.net\/npm\/three@[^/]+\/build\/(.+)$/);
  if (m) return req.respond({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(threeDir, m[1])) });
  req.continue();
});
let errors = 0, fails = 0;
page.on('pageerror', err => { errors++; console.log('[pageerror]', String(err).slice(0, 600)); });
page.on('console', msg => { const t = msg.text(); if (msg.type() === 'error' && !/404|GPU stall/.test(t)) { errors++; console.log('[console error]', t.slice(0, 400)); } });
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&enemies=0`, { waitUntil: 'load' });
await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 240000 });
await sleep(1500);
await page.screenshot({ path: prefix + '-title.jpg', type: 'jpeg', quality: 86 });
const info = await page.evaluate(() => { const s = window.__game.scenery; return { islands: s.islands.map(i => i.name), triangles: s.triangles, buildMs: s.buildMs, start: s.heightAt(25600, 38400) }; });
check('the islands are in place on the title screen', info.islands.length === 5 && info.triangles > 1000 && info.start === 0, JSON.stringify(info));

const b = await (await page.$('#fly')).boundingBox();
await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
await sleep(800);

// drop the jet onto the mountain's flank, below ground level: the next frames must lift it clear
const skim = await page.evaluate(async () => {
  const g = window.__game, f = g.flight, s = g.scenery, peak = s.islands[0];
  f.pos.set(peak.x - 1500, 60, peak.z - 300); f.heading = -Math.PI / 2; f.pitch = 0; f.bank = 0; f._sync();
  let least = 1e9, frames = 0, top = 0;
  const t0 = performance.now();
  await new Promise(done => { const step = () => { frames++; const c = f.pos.y - s.heightAt(f.pos.x, f.pos.z); if (frames > 1) least = Math.min(least, c); top = Math.max(top, s.heightAt(f.pos.x, f.pos.z)); performance.now() - t0 > 5000 ? done() : requestAnimationFrame(step); }; requestAnimationFrame(step); });
  return { least: +least.toFixed(1), frames, ground: Math.round(top), alt: Math.round(f.pos.y) };
});
check('the jet rides over the land instead of through it', skim.least > 39 && skim.ground > 100, JSON.stringify(skim));
await page.screenshot({ path: prefix + '-skim.jpg', type: 'jpeg', quality: 86 });

// fly across the seam of the world: every island must stay where the camera last saw it
const seam = await page.evaluate(async () => {
  const g = window.__game, f = g.flight, W = 65536, mesh = g.jet.scene.getObjectByName('Harrow');
  f.pos.set(W - 40, 2500, 30000); f.heading = -Math.PI / 2; f.pitch = 0; f.bank = 0; f._sync();       // heading for +x, 40 m short of the edge
  const seen = [];
  await new Promise(done => { let n = 0; const step = () => { seen.push([f.pos.x, mesh.position.x - g.camera.position.x, mesh.visible]); ++n > 400 || (f.pos.x < 1000 && f.pos.x > 300) ? done() : requestAnimationFrame(step); }; requestAnimationFrame(step); });
  let crossed = false, jump = 0;
  for (let i = 1; i < seen.length; i++) {
    if (seen[i][0] < seen[i - 1][0] - 1000) crossed = true;
    jump = Math.max(jump, Math.abs(seen[i][1] - seen[i - 1][1]));       // the island's place as seen from the camera, frame to frame
  }
  return { crossed, jump: Math.round(jump), frames: seen.length, x: Math.round(f.pos.x), rel: Math.round(seen[seen.length - 1][1]), visible: seen[seen.length - 1][2] };
});
check('crossing the seam: the islands stay put', seam.crossed && seam.jump < 200, JSON.stringify(seam));
await page.screenshot({ path: prefix + '-seam.jpg', type: 'jpeg', quality: 86 });
console.log('errors:', errors, fails ? `${fails} FAILED` : 'all passed');
await browser.close(); server.close();
process.exit(errors || fails ? 1 : 0);
