// The tree photographs of a country come late (a poor line): does the country come without them, and do they take their place when they are there?   node tools/arealate.chrome.mjs [delta] [seconds late]
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
const id = process.argv[2] ?? 'delta', late = +(process.argv[3] ?? 14), root = path.resolve(import.meta.dirname, '..'), mime = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json' };
let asked = 0; const server = http.createServer((q, r) => { const name = decodeURIComponent(new URL(q.url, 'http://x').pathname), slow = /(delta|peaks)-(heads|roof)/.test(name), nth = slow ? ++asked : 0;
  setTimeout(() => { if (nth === 1) { r.writeHead(500); r.end(); return; } fs.readFile(path.join(root, name), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(name)] ?? 'application/octet-stream' }); r.end(d); }); }, slow ? (nth === 1 ? 300 : late * 1000) : 0); });      // (the first asked for fails outright)
await new Promise(r => server.listen(0, r)); let fails = 0; const check = (n, ok, more = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', n, more); };
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, protocolTimeout: 250000, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--disable-dev-shm-usage'] });
try {
  const page = await browser.newPage(), errors = []; await page.setViewport({ width: 420, height: 194, deviceScaleFactor: 1 }); page.on('pageerror', e => errors.push(String(e).slice(0, 300))); page.on('console', m => { if (m.type() === 'error' && !/404|500|Failed to load/.test(m.text())) errors.push(m.text().slice(0, 400)); });
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&still=1&gov=0&q=best&area=${id}`, { waitUntil: 'load' }); await page.waitForFunction('window.__ready === true', { timeout: 120000, polling: 300 });
  const look = () => page.evaluate(() => { const F = window.__flight, L = F.game.areas.up; F.still({ w: 420, h: 194, pos: [26768, 200, 34268], hdg: 290, frames: 1 }); const k = L.scatter.kinds.map(k => k.body.material.uniforms.uPics?.value?.image?.width); return { roof: L.T.crowns.image.width, heads: L.T.heads.image.width, id: L.T.heads.uuid, worn: L.scatter.kinds.filter(k => k.body.material.uniforms.uPics?.value === L.T.heads).length, kinds: k, same: L.u.uCrowns.value === L.T.crowns, took: L.tookMs, textures: F.renderer.info.memory.textures }; });
  const first = await look(); await page.evaluate(() => { const T = window.__flight.game.areas.up.T; window.__gone = 0; for (const t of [T.crowns, T.heads]) t.addEventListener('dispose', () => window.__gone++); });      // (the stand-ins: are they given back?)
  check('the country comes without them', first.roof === 512 && first.heads === 1024, JSON.stringify(first));
  let then = first; for (let i = 0; i < 60 && (then.roof === 512 || then.id === first.id); i++) { await new Promise(r => setTimeout(r, 1000)); then = await look(); } await new Promise(r => setTimeout(r, 6000)); then = await look(); const gone = await page.evaluate(() => window.__gone);
  check('they take their place when they come', then.roof === 768 && then.same && then.id !== first.id && then.worn === first.worn && gone === 2, JSON.stringify({ ...then, gone })); check('no errors on the page', !errors.length, errors.join(' | '));
} catch (e) { check('the page', false, String(e).slice(0, 500)); }
console.log(fails ? `${fails} FAILED` : 'all checks passed'); await browser.close(); server.close(); process.exit(fails ? 1 : 0);
