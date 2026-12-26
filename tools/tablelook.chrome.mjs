// One run, three questions: does the picture with the tone table (src/tone-table.js) look as it did with the sums, on the real page; does a
// flight's frame rate fit into the pause menu's heading on the smallest phone; do any errors come. usage: flock -w 300 /tmp/chrome.lock timeout 240 node tools/tablelook.chrome.mjs [folder]
import puppeteer from 'puppeteer-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const here = path.resolve(import.meta.dirname, '..'), root = path.resolve(process.argv[2] ?? here), mime = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.json': 'application/json', '.webp': 'image/webp', '.mp3': 'audio/mpeg' }; fs.mkdirSync(path.join(here, 'shots'), { recursive: true });
const server = http.createServer((q, r) => fs.readFile(path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')), (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': mime[path.extname(new URL(q.url, 'http://x').pathname)] ?? (q.url.startsWith('/?') ? 'text/html' : 'application/octet-stream') }); r.end(d); }));
await new Promise(r => server.listen(0, r)); let bad = 0; const check = (n, ok, x = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', n, x); };
const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, protocolTimeout: 200000, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--hide-scrollbars', '--mute-audio'] });
const p = await b.newPage(); await p.setViewport({ width: 667, height: 375, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
p.on('pageerror', e => check('no page errors', false, String(e).slice(0, 300)));
await p.goto(`http://localhost:${server.address().port}/index.html?still=1&nosw=1&gov=0`, { waitUntil: 'load', timeout: 120000 }); await p.waitForFunction('window.__ready === true', { timeout: 170000 });
for (const [name, o] of Object.entries({ dusk: { sky: 'dusk', cam: 'chase', w: 667, h: 375 }, noon: { sky: 'noon', cam: 'chase', pitch: -20, w: 667, h: 375 } })) {
  const r = await p.evaluate(async o => {
    const F = window.__flight, post = F.game.post ?? F.post, S = await import('./src/shaders.js'), T = await import('./src/textures.js'), cv = document.getElementById('view'); F.game.scenery?.setSky?.(o.sky);
    const shot = async () => { await F.still(o); const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(cv, 0, 0); return [c, g.getImageData(0, 0, c.width, c.height).data]; };
    await shot(); const [ca, a] = await shot(), [, a2] = await shot(), was = post.final, sums = new T.Pass(S.FINAL_FRAG, was.u, { vertexShader: S.FINAL_VERT }); post.final = sums; const [cb, d] = await shot(); post.final = was;
    const off = (x, y) => { let n = 0, m = 0, far = 0; for (let i = 0; i < x.length; i += 4) { const e = Math.max(Math.abs(x[i] - y[i]), Math.abs(x[i + 1] - y[i + 1]), Math.abs(x[i + 2] - y[i + 2])); n += e; if (e > m) m = e; if (e > 6) far++; } return [n / (x.length / 4), m, far / (x.length / 4)]; };
    const both = document.createElement('canvas'); both.width = ca.width; both.height = ca.height * 2 + 4; const g = both.getContext('2d'); g.drawImage(ca, 0, 0); g.drawImage(cb, 0, ca.height + 4);
    return { table: off(a, d), twice: off(a, a2), made: post.table?.made, img: both.toDataURL('image/png').split(',')[1] };
  }, o);
  fs.writeFileSync(path.join(here, `shots/table-${name}.png`), Buffer.from(r.img, 'base64'));
  check(`${name}: with the table and with the sums, the same picture`, r.table[0] < r.twice[0] + 1 && r.table[2] < r.twice[2] + 0.002, `mean ${r.table[0].toFixed(2)}, most ${r.table[1]}, over 6 of 255: ${(100 * r.table[2]).toFixed(2)}% (the same thing drawn twice: ${r.twice[0].toFixed(2)}, ${r.twice[1]}, ${(100 * r.twice[2]).toFixed(2)}%); made ${r.made} times`);
}
for (const [w, h] of [[667, 375], [390, 844]]) {
  await p.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const r = await p.evaluate(() => { const $ = i => document.getElementById(i); document.body.classList.add('ready', 'flying'); $('start').hidden = true; $('status').hidden = true; $('menu').hidden = false; for (const x of ['row-sky', 'row-rumble']) $(x).hidden = false; $('rate-said').textContent = '98.6% on time \u00b7 step 1 \u00b7 1688\u00d7780'; document.body.classList.add('pad'); const q = $('menu').querySelector('h2').getBoundingClientRect(), s = $('rate-said').getBoundingClientRect(), k = $('menu').querySelector('.padhint').getBoundingClientRect(); return { row: [q.width, q.height].map(Math.round), said: [s.left, s.top, s.width, s.height].map(Math.round), over: (k.width > 0 && s.bottom > k.top && k.bottom > s.top && s.right > k.left + 1) || s.right > innerWidth }; });
  await p.screenshot({ path: path.join(here, `shots/rate-${w}.png`) }); check(`a flight's frame rate in the pause menu's heading at ${w}x${h}`, !r.over && r.said[3] < 20 && r.row[1] < 60, JSON.stringify(r));
}
console.log(`errors: ${bad}`); await b.close(); server.close(); process.exit(bad ? 1 : 0);
