// How long it takes from a briefing's opening until its country lies on the table, on the real page with the act live: node tools/act7table.chrome.mjs brown-water,above-the-weather,nine-bells      (SLOW=4: a processor four times slower, as a phone's)
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { rough, story } from '../src/acts.js';
await rough(7); const root = path.resolve(import.meta.dirname, '..'), mime = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2' }, ids = story().map(m => m.id);
const server = http.createServer((q, r) => { const p = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = path.join(root, p); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } if (/\/src\/(acts|areas\/areas)\.js$/.test(p)) d = String(d).replace(/^(.*id: 'peaks'.*)ready: false/m, '$1ready: true'); r.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); r.end(d); }); });
await new Promise(r => server.listen(0, r)); const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, protocolTimeout: 200000, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
for (const id of (process.argv[2] ?? 'above-the-weather,nine-bells').split(',')) {
  const page = await browser.newPage(); await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); page.on('pageerror', e => console.log('[pageerror]', String(e).slice(0, 300)));
  await page.evaluateOnNewDocument(won => { localStorage.setItem('sft-school', 'done'); localStorage.setItem('sft-flown', '1'); localStorage.setItem('sft-missions', JSON.stringify(Object.fromEntries(won.map(id => [id, { cleared: true, rank: 'A', score: 9000, time: 200 }])))); }, ids);
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&menus=1`, { waitUntil: 'load' }); await page.waitForFunction('document.body.classList.contains("ready") && window.__game?.landing', { timeout: 150000 }); await new Promise(r => setTimeout(r, 1500)); if (process.env.SLOW) await page.emulateCPUThrottling(+process.env.SLOW);
  const said = await page.evaluate(async id => { const G = window.__game, t = performance.now(), T = G.table ?? G.holo; G.missions.brief(id); const out = []; let last = ''; while (performance.now() - t < 40000) { await new Promise(r => requestAnimationFrame(r)); out.n = (out.n ?? 0) + 1; const s = `${!!G.missions.briefed?.phases ? 'mission' : '-'} ${document.body.classList.contains('holo') ? 'glass' : '-'} ${T?.ground?.ready ? 'LAND' : '-'}`; if (s !== last) { out.push(`${((performance.now() - t) / 1000).toFixed(1)} s ${s}`); last = s; } if (/LAND/.test(s)) break; } return out.join(', ') + `, ${out.n} frames, ${''}`; }, id);
  console.log(id, said); await page.close();
}
await browser.close(); server.close();
