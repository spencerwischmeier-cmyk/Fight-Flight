// How many things a frame draws, how many triangles, and how long the script takes to hand them over: seven staged views, small (320x148) and with the drawing itself
// left out for the timing, so it says nothing of the chip's work (tools/pixelcost.mjs does) and is done in a minute. tools/framecost.chrome.mjs says which thing took what.
// usage: flock -w 300 /tmp/chrome.lock timeout 240 node tools/drawcount.chrome.mjs <folder> [another folder ...]
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.css': 'text/css' };
const foes = [[-300, 40, 900, 10], [250, 90, 1200, 170], [-60, -40, 1500, 90], [500, 200, 1800, -60], [-700, 60, 1700, 30], [90, 260, 2200, 200], [-240, 160, 2600, 120], [380, -90, 700, -20]];
const VIEWS = {
  dusk: ['dusk', { cam: 'chase', pos: [25600, 45, 38400], boost: 1, speed: 330 }], noon: ['noon', { cam: 'chase', pos: [25600, 1500, 38400] }], low: ['noon', { cam: 'chase', pos: [34800, 230, 31600], hdg: 20 }],
  seat: ['noon', { cam: 'cockpit', pos: [25600, 1500, 38400] }], fight: ['noon', { cam: 'chase', pos: [25600, 1500, 38400], enemies: foes, advance: true, skip: 200, frames: 1, pilot: 'noflare', incoming: [300, 60, 1500, -1], explode: [40, 20, 260], explodeAt: 190, boostIn: 1 }],
  field: ['noon', { cam: 'chase', at: [-430, 0, 2.4, 0], gear: 1, speed: 0 }], final: ['noon', { cam: 'chase', at: [-900, 0, 60, 0], gear: 1, speed: 75 }],
};
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const t0 = Date.now(), out = {};
for (const folder of process.argv.slice(2)) {
  const root = path.resolve(folder), tag = path.basename(root), server = http.createServer((req, res) => fs.readFile(path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)), (e, d) => {
    if (e) { res.writeHead(404); return res.end(); }
    if (/src\/main\.js$/.test(req.url.split('?')[0])) d = String(d).replace('window.__ready = true;', 'window.__draw = draw; window.__ready = true;');
    res.writeHead(200, { 'content-type': mime[path.extname(req.url.split('?')[0])] ?? 'application/octet-stream' }); res.end(d);
  }));
  await new Promise(r => server.listen(0, r));
  const page = await browser.newPage(); await page.setViewport({ width: 320, height: 148, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { let s = 7; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; });
  page.on('pageerror', e => console.log(tag, 'page error', String(e).slice(0, 300)));
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&still=1&gov=0`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForFunction('window.__ready === true', { timeout: 200000, polling: 200 });
  console.log(tag, 'up after', ((Date.now() - t0) / 1000).toFixed(0), 's');
  for (const [name, [sky, o]] of Object.entries(VIEWS)) {
    const r = await page.evaluate(async (sky, o) => {
      const F = window.__flight, R = F.renderer, gl = R.getContext(), S = F.game.scenery, B = S.base, D = 180 / Math.PI, names = ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements'];
      const mute = on => { for (const n of names) if (on) gl[n] = () => {}; else delete gl[n]; };
      if (window.__sky !== sky) { S.setSky(sky); window.__sky = sky; }
      if (o.at) { const [u, v, up, off] = o.at, c = Math.cos(B.heading), s = Math.sin(B.heading); o = { ...o, pos: [B.x + c * u - s * v, B.height + up, B.z + s * u + c * v], hdg: Math.atan2(-c, -s) * D - off }; }
      mute(true);
      try {
        F.still({ w: 320, h: 148, ...o });
        if (o.at) for (let k = 0; k < 500; k++) window.__draw();
        for (let k = 0; k < 8; k++) window.__draw();
        R.info.autoReset = false; R.info.reset(); window.__draw(); const calls = R.info.render.calls, tris = R.info.render.triangles;
        const t = []; for (let k = 0; k < 60; k++) { const a = performance.now(); for (let j = 0; j < 4; j++) window.__draw(); t.push((performance.now() - a) / 4); }
        t.sort((a, b) => a - b); return { calls, tris, ms: t[6] };
      } finally { mute(false); }
    }, sky, o);
    (out[name] ??= {})[tag] = `${r.calls} draws, ${Math.round(r.tris / 1000)}k, ${r.ms.toFixed(2)} ms`;
  }
  await page.close(); server.close();
}
console.table(out);
await browser.close(); process.exit(0);
