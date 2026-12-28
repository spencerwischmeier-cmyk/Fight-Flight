// A country on the real page (src/areas/), from anywhere: through shot.sh
//   /home/claude/run/shot.sh 280 env VW=844 VH=390 DPR=1 AREA=desert node tools/areareal.chrome.mjs shots/x.jpg '[{shot}, ...]' [columns]
// a shot: name, sky "noon", at [x, metres over the GROUND there (or, with `sea` 1, over the water), z, heading (0 north, 90 WEST: it turns to the left), pitch, bank] (x, z metres from the country's middle), cam "nose" (chase, cockpit), fov, js "..." (run before it, G the game),
//   frames 14 (for the clouds to settle), o {...} (more for the staged picture: installTestHook in src/main.js: enemies, ui, advance). Prints for each what was drawn, and at the end how long the country took to make. ASK='js expression' prints it at the end (G the game; may be a promise).
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
fs.mkdirSync('shots', { recursive: true });
const [out = 'shots/area.jpg', list = '[]', cols = '3'] = process.argv.slice(2), root = path.resolve(process.env.ROOT ?? path.join(import.meta.dirname, '..')), E = process.env, W = +(E.VW ?? 844), H = +(E.VH ?? 390);
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json' };
const server = http.createServer((q, r) => fs.readFile(path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(new URL(q.url, 'http://x').pathname)] ?? 'application/octet-stream' }); r.end(d); }));
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: E.CHROME || '/usr/bin/google-chrome', headless: true, protocolTimeout: 250000, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--disable-dev-shm-usage'] });
const files = [], t0 = Date.now(), secs = () => ((Date.now() - t0) / 1000).toFixed(1); let errors = 0;
const sheet = () => files.length && spawnSync('montage', ['-label', '%t', ...files, '-tile', cols + 'x', '-geometry', `${Math.min(W, 844)}x+2+2`, '-quality', '88', out]);
process.on('SIGTERM', () => { sheet(); browser.close(); process.exit(1); });
try {
  const page = await browser.newPage(); await page.setViewport({ width: W, height: H, deviceScaleFactor: +(E.DPR ?? 1) });
  page.on('pageerror', e => { errors++; console.log('[pageerror]', String(e.stack ?? e).slice(0, 600)); });
  page.on('console', m => { const t = m.text(); if (m.type() === 'error' && !/404|Failed to load/.test(t)) { errors++; console.log('[console error]', t.slice(0, 1500)); if (/SyntaxError|does not provide an export/.test(t)) { browser.close(); process.exit(1); } } else if (m.type() === 'warn' && !/GPU stall|swiftshader|AudioContext|preloaded using/i.test(t)) console.log('[warn]', t.slice(0, 1200)); });
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&still=1&gov=0&q=${E.Q ?? 'best'}&area=${E.AREA ?? 'desert'}${E.MORE ?? ''}`, { waitUntil: 'load' });
  await page.waitForFunction('window.__ready === true', { timeout: 200000, polling: 300 }); console.log('ready', secs(), 's', await page.evaluate(() => { const L = window.__flight.game.areas?.up; return L ? { tookMs: L.tookMs, madeIn: L.madeIn } : 'home'; }));
  await page.evaluate(async () => { Error.stackTraceLimit = 40; const G = window.__flight.game; G.scenery.pictures?.want?.('Harrow'); G.scenery.around?._photo?.(); await new Promise(r => setTimeout(r, 2500)); });      // (the photographs of ground and rock)
  let was = {};
  for (const next of JSON.parse(list)) {
    const s = { sky: 'noon', cam: 'nose', frames: 14, ...was, js: null, ...next }; was = s;
    const said = await page.evaluate(async (s, W, H) => {
      const F = window.__flight, G = F.game, S = G.scenery, [x, y, z, hdg = 0, pitch = 0, bank = 0] = s.at, X = x + 32768, Z = z + 32768, g = s.sea ? 0 : S.heightAt(X, Z);
      if (S.sky !== s.sky) S.setSky(s.sky); for (let i = 0; i < 400 && G.areas?.up; i++) { G.areas.up.relight(1e4); if (!G.areas.up.shading) break; }
      if (s.js) await new Function('G', `return (async () => { ${s.js} })()`)(G);
      if (G.areas?.up) { if (!s.film) { G.areas.up.time = undefined; G.areas.up.up = Math.max(g + y - S.heightAt(X, Z), 2); } }
      const r = F.still({ w: W, h: H, pos: [X, g + y, Z], hdg, pitch, bank, cam: s.cam, frames: s.frames, t: s.t ?? 20, exp: s.exp, ...(s.o ?? {}) }), i = F.renderer.info.render, L = G.areas?.up;
      return { ms: Math.round(r.ms), ground: Math.round(g), calls: i.calls, tris: i.triangles, laid: L?.laid };
    }, s, W, H);
    const f = `/tmp/area-${files.length}-${s.name.replace(/\W+/g, '-')}.jpg`; await page.screenshot({ path: f, type: 'jpeg', quality: 92 }); files.push(f); console.log(s.name, secs(), 's', JSON.stringify(said));
  }
  if (E.ASK) console.log('asked:', JSON.stringify(await page.evaluate(async js => { const G = window.__flight.game; return await new Function('G', `return (${js})`)(G); }, E.ASK)));
} catch (e) { errors++; console.log('FAIL', String(e.stack ?? e).split('\n').filter(l => !/puppeteer/.test(l)).join('\n').slice(0, 1500)); }
sheet(); await browser.close(); server.close(); process.exit(errors ? 1 : 0);
