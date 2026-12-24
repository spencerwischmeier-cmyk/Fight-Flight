// Compares the game's own "is there cloud here" sums with the drawn clouds: saves the picture and a map of the sums side by side.
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
fs.mkdirSync('shots', { recursive: true });      // screenshots land here
const root = path.resolve(import.meta.dirname, '..'), threeDir = path.resolve(import.meta.dirname, '../node_modules/three/build');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  let f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  fs.readFile(f, (err, data) => { if (err) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); res.end(data); });
});
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage'] });
const page = await browser.newPage();
await page.setViewport({ width: 640, height: 360, deviceScaleFactor: 1 });
await page.setRequestInterception(true);
page.on('request', req => {
  const m = req.url().match(/cdn\.jsdelivr\.net\/npm\/three@[^/]+\/build\/(.+)$/);
  if (m) req.respond({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(threeDir, m[1])) }); else req.continue();
});
page.on('pageerror', err => console.log('[pageerror]', String(err).slice(0, 800)));
await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&still=1&q=smooth`, { waitUntil: 'load' });
await page.waitForFunction('window.__ready === true', { timeout: 120000 });
const views = JSON.parse(process.argv[2] ?? '[{}]');
let k = 0;
for (const v of views) {
  await page.evaluate(o => window.__flight.still(o), { w: 640, h: 360, frames: 6, ...v });
  await (await page.$('#view')).screenshot({ path: `shots/cc-${k}-drawn.jpg`, type: 'jpeg', quality: 88 });
  const r = await page.evaluate(() => {
    const { world, camera } = window.__flight, W = 160, H = 90, c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d'), img = g.createImageData(W, H), s = world.shared, t0 = performance.now();
    const cam = s.uCamPos.value, R = s.uCamRight.value, U = s.uCamUp.value, F = s.uCamFwd.value, b = { x: 0, y: 0, z: 0 };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const nx = (x + 0.5) / W * 2 - 1, ny = 1 - (y + 0.5) / H * 2;
      let dx = F.x + R.x * nx + U.x * ny, dy = F.y + R.y * nx + U.y * ny, dz = F.z + R.z * nx + U.z * ny;
      const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
      // sum the cloud out to 4.8 km in 75 m steps, the way the lock-on test does
      b.x = cam.x + dx * 4800; b.y = cam.y + dy * 4800; b.z = cam.z + dz * 4800;
      const T = Math.exp(-world.cloudBetween(cam, b)), i = (y * W + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = 255 * (1 - T); img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    return { url: c.toDataURL('image/png'), ms: performance.now() - t0 };
  });
  fs.writeFileSync(`shots/cc-${k}-sums.png`, Buffer.from(r.url.split(',')[1], 'base64'));
  console.log('view', k, 'sums took', Math.round(r.ms), 'ms for', 160 * 90, 'rays');
  k++;
}
await browser.close(); server.close();
