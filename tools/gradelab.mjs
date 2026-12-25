// Pictures of the game BEFORE the last pass, saved as plain numbers, so the glow and the grade can be tried over and over
// outside the browser (tools/gradelab.py draws them with any settings in a second or two). One browser run feeds it all.
// usage: flock -w 300 /tmp/chrome.lock node tools/gradelab.mjs <folder> '<json array of still options, with "name" and "sky">' [seconds allowed]
// Each picture gives <name>.hdr (half floats, RGBA, bottom row first) and <name>.png (as the game drew it, to check the copy against).
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
const root = path.resolve(import.meta.dirname, '..'), out = path.resolve(process.argv[2]), shots = JSON.parse(process.argv[3]), allowed = +(process.argv[4] ?? 105) * 1000;
fs.mkdirSync(out, { recursive: true });
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json' };
const server = http.createServer((q, s) => fs.readFile(path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)), (e, d) => {
  if (e) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'content-type': mime[path.extname(new URL(q.url, 'http://x').pathname)] ?? 'application/octet-stream' }); s.end(d);
}));
await new Promise(r => server.listen(0, r));
const t0 = Date.now();
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--hide-scrollbars'] });
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 1 });
  page.on('console', m => { const t = m.text(); if (!/GPU stall|Automatic fallback/.test(t)) console.log('[page]', t.slice(0, 400)); });
  page.on('pageerror', e => console.log('[pageerror]', String(e).slice(0, 400)));
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&still=1`, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction('window.__ready === true', { timeout: 120000 });
  console.log('ready', Date.now() - t0);
  for (const s of shots) {
    if (Date.now() - t0 > allowed) { console.log('out of time before', s.name); break; }
    const t = Date.now(), w = s.w ?? 844, h = s.h ?? 390;
    await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
    const b64 = await page.evaluate(async o => {
      const F = window.__flight;
      if (o.sky) F.game.scenery.setSky(o.sky);
      if (o.eval) await (0, eval)(o.eval);
      F.still(o);
      if (o.after) { await (0, eval)(o.after); }
      const rt = F.world.hdr, px = new Uint16Array(rt.width * rt.height * 4);
      F.renderer.readRenderTargetPixels(rt, 0, 0, rt.width, rt.height, px);
      const b = new Uint8Array(px.buffer); let str = '';
      for (let i = 0; i < b.length; i += 32768) str += String.fromCharCode.apply(null, b.subarray(i, i + 32768));
      return { w: rt.width, h: rt.height, d: btoa(str) };
    }, s);
    fs.writeFileSync(path.join(out, `${s.name}.hdr`), Buffer.from(b64.d, 'base64'));
    fs.writeFileSync(path.join(out, `${s.name}.json`), JSON.stringify({ w: b64.w, h: b64.h }));
    await (await page.$('#view')).screenshot({ path: path.join(out, `${s.name}.png`) });
    console.log(s.name, b64.w, b64.h, Date.now() - t, 'ms');
  }
} finally { await browser.close(); server.close(); }
