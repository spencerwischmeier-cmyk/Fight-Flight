// The governor's steps in the real page, one under the other: the middle of a phone's picture at its own fineness, among clouds and low over land, each step drawn at its own size and brought back as the page does it.
// And, with what time is left, the storm, the runway and the first opening of the hangar, with every error the page makes on the way. One run, some four minutes at the most.
//   timeout 280 node tools/steps.chrome.mjs [shots/steps.jpg] [seconds, 265] [steps, 0,2,4,6,8]
import puppeteer from 'puppeteer-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { rung } from '../src/governor.js';
const [out = 'shots/steps.jpg', secs = '265', steps = '0,2,4,6,8'] = process.argv.slice(2), root = path.resolve(import.meta.dirname, '..'), T0 = Date.now(), left = () => +secs * 1000 - (Date.now() - T0), W = +(process.env.W ?? 640), H = +(process.env.H ?? 300);
fs.mkdirSync(path.join(root, 'shots'), { recursive: true });
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json' };
const server = http.createServer((q, r) => fs.readFile(path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)), (err, d) => { if (err) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': mime[path.extname(q.url.split('?')[0])] ?? 'application/octet-stream' }); r.end(d); }));
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, protocolTimeout: 200000, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--hide-scrollbars'] });
let errors = 0; const files = [], url = `http://localhost:${server.address().port}/index.html`, say = t => console.log(`${((Date.now() - T0) / 1000).toFixed(0).padStart(4)} s  ${t}`);
const sheet = () => { if (files.length) spawnSync('montage', [...files.flatMap(f => ['-label', path.basename(f, '.png'), f]), '-tile', '2x', '-geometry', `${W}x${H}+2+2`, '-quality', '88', path.join(root, out)]); };
const bye = async () => { sheet(); console.log(`${files.length} pictures, errors: ${errors}`); await browser.close().catch(() => {}); server.close(); process.exit(errors ? 1 : 0); };
process.on('SIGTERM', bye); setTimeout(bye, +secs * 1000);
const listen = p => { p.on('pageerror', e => { errors++; say('[pageerror] ' + String(e).slice(0, 400)); }); p.on('console', m => { if (m.type() === 'error' && !/GPU stall|software|404|Failed to load/i.test(m.text())) { errors++; say('[console error] ' + m.text().slice(0, 500)); } }); };
try {
  const page = await browser.newPage(); listen(page); await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
  await page.goto(url + '?nosw=1&still=1', { waitUntil: 'load', timeout: 120000 }); await page.waitForFunction('window.__ready === true', { timeout: 150000 }); say('ready');
  await page.evaluate(() => { const F = __flight, up = F.rig.update; F.rig.update = function (...a) { const r = up.apply(this, a); if (window.FOV) { F.camera.fov = window.FOV; F.camera.updateProjectionMatrix(); } return r; }; });
  // a: the staged picture (main.js, installTestHook), at a step's own size
  const take = async (name, a, k = null) => {
    if (left() < 9000) return; const s = k == null ? { size: 1 } : rung(k), w = Math.round(W * s.size), h = Math.round(H * s.size), t = Date.now();
    await page.evaluate(({ sky, fov }) => { window.FOV = fov; if (sky && window.SKY !== sky) { window.SKY = sky; __flight.game.scenery.setSky(sky); } }, a);
    await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 }); await page.evaluate(o => window.__flight.still(o), { ...a, w, h, ...(k == null ? {} : { rung: k }) });
    const f = path.join(root, `shots/step-${name}.png`); await (await page.$('#view')).screenshot({ path: f }); if (s.size !== 1) spawnSync('mogrify', ['-filter', 'Triangle', '-resize', `${W}x${H}!`, f]); files.push(f); say(`${name} (${((Date.now() - t) / 1000).toFixed(1)} s)`);
  };
  const near = 2 * Math.atan(Math.tan(30 * Math.PI / 180) * H / 780) * 180 / Math.PI, half = 2 * Math.atan(Math.tan(30 * Math.PI / 180) * H / 520) * 180 / Math.PI;
  await take('storm', { sky: 'storm', pos: [25600, 400, 38400], hdg: 20, pitch: 2, frames: 6, rung: 0 });
  const A = { sky: 'dusk', pos: [25600, 1500, 38400], hdg: 60, pitch: 3, frames: 7, fov: near }, B = { sky: 'noon', pos: [34800, 330, 31600], hdg: 20, pitch: -5, frames: 4, fov: half };
  for (const k of steps.split(',').map(Number)) await take(`dusk, step ${k}`, A, k);
  await take('noon among heaps, step 2', { ...A, sky: 'noon', hdg: 20 }, 2);
  for (const k of steps.split(',').map(Number).filter((_, i) => i % 2 === 0)) await take(`low, step ${k}`, B, k);
  await take('low, whole', { ...B, fov: 0, hdg: 60 }, 0); await page.close();
  if (left() > 70000) {      // the real page: the hall's shaders are ordered behind the title; then it opens
    const p = await browser.newPage(); listen(p); await p.setViewport({ width: W, height: H, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    await p.goto(url + '?nosw=1&q=smooth', { waitUntil: 'load', timeout: 60000 }); await p.waitForFunction('document.body.classList.contains("ready")', { timeout: Math.max(1000, left() - 15000) }); say('the real title'); await new Promise(r => setTimeout(r, Math.min(12000, Math.max(0, left() - 45000))));
    const n = await p.evaluate(() => { const g = window.__game, n = g.renderer.info.programs.length, t = performance.now(); g.hangar.open(); return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r([n, g.renderer.info.programs.length, Math.round(performance.now() - t)])))); }); say(`the hangar opens: ${n[0]} shaders before, ${n[1]} after, two frames in ${n[2]} ms`);
    await new Promise(r => setTimeout(r, 4000)); const f = path.join(root, 'shots/step-hangar.png'); await p.screenshot({ path: f }); files.push(f);
  }
} catch (e) { errors++; say('stopped: ' + String(e).slice(0, 300)); }
await bye();
