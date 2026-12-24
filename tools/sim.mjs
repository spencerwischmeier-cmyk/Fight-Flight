// Runs a fight with the stand-in pilot and no drawing, and prints what happened.
// usage: node tools/sim.mjs <seconds> [pilot] [runs] ['{"level":"hard", ...other options for the test hook}']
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
await page.setRequestInterception(true);
page.on('request', req => {
  const m = req.url().match(/cdn\.jsdelivr\.net\/npm\/three@[^/]+\/build\/(.+)$/);
  if (m) req.respond({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(threeDir, m[1])) }); else req.continue();
});
page.on('console', msg => { const t = msg.text(); if (!/GPU stall|Automatic fallback|404/.test(t)) console.log('[page]', msg.type(), t.slice(0, 400)); });
page.on('pageerror', err => console.log('[pageerror]', String(err).slice(0, 800)));
await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&still=1&q=smooth`, { waitUntil: 'load' });
await page.waitForFunction('window.__ready === true', { timeout: 120000 });
const secs = +(process.argv[2] ?? 120);
const runs = +(process.argv[4] ?? 1), extra = JSON.parse(process.argv[5] ?? '{}');
// the difficulty to fight at ('easy', 'normal' or 'hard': give it as "level" in the options); Normal unless said
console.log('level:', await page.evaluate(l => { const a = window.__flight.game.arsenal; a?.setLevel(l, false); return a?.level ?? 'no arsenal'; }, extra.level ?? 'normal'));
for (let k = 0; k < runs; k++) {
  const r = await page.evaluate(o => window.__flight.still(o), { w: 320, h: 180, advance: true, waves: true, pilot: process.argv[3] ?? 'on', log: true, skip: secs * 60, frames: 1, ...extra });
  const n = re => r.log.filter(l => re.test(l)).length;
  if (runs === 1) console.log(r.log.join('\n'));
  console.log(JSON.stringify({ kills: r.kills, losses: r.losses, wave: r.wave, ammo: r.ammo, enemyShots: n(/enemy fires/), hitsTaken: n(/You are hit|Shot down/), evaded: n(/evaded/), misses: n(/Miss$/), hits: n(/ Hit$/) }));
}
await browser.close(); server.close();
