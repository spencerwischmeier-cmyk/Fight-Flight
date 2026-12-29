// What the Cinnabar's land costs, copies of the game side by side:   SOFT=1 node tools/desertcost.chrome.mjs <jobs.json> <folder> [<folder> ...]
// The places are those of tools/desert-jobs.json (ONLY=regex takes some). For each: triangles and pieces of the land laid out, draws and triangles of the whole picture, and the middle time of nine draws with the chip waited for after each
// (drawn in software every look at a picture counts, much as on a phone; the milliseconds are not a phone's, the share between two copies is). And how long the country took to be made, twice.
import puppeteer from 'puppeteer-core'; import http from 'http'; import fs from 'fs'; import path from 'path';
const [file, ...roots] = process.argv.slice(2), only = new RegExp(process.env.ONLY ?? '.'), jobs = JSON.parse(fs.readFileSync(file)).filter(j => only.test(j.name)), mime = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg' }, all = [];
for (const root of roots) {
  const s = http.createServer((q, r) => fs.readFile(path.join(path.resolve(root), decodeURIComponent(new URL(q.url, 'http://x').pathname)), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(new URL(q.url, 'http://x').pathname)] ?? 'application/octet-stream' }); r.end(d); })); await new Promise(r => s.listen(0, r));
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: true, protocolTimeout: 180000, args: ['--no-sandbox', '--mute-audio', '--disable-dev-shm-usage'] }), out = {}; all.push(out);
  try {
    const p = await b.newPage(); await p.setViewport({ width: 844, height: 390, deviceScaleFactor: +(process.env.DPR ?? 1) }); p.on('pageerror', e => console.log(root, 'ERROR', String(e).slice(0, 200)));
    await p.goto(`http://localhost:${s.address().port}/index.html?nosw=1&still=1&gov=0&q=best&rough=5&area=desert`, { waitUntil: 'load' }); await p.waitForFunction('window.__ready === true', { timeout: 120000, polling: 300 }); console.log(root, 'made in', await p.evaluate(() => window.__flight.game.areas.up.tookMs), 'ms, of it the numbers', await p.evaluate(() => window.__flight.game.areas.up.madeIn));
    for (const j of jobs) out[j.name] = await p.evaluate(async j => {
      const F = window.__flight, G = F.game, S = G.scenery; if (S.sky !== j.sky) S.setSky(j.sky); for (let i = 0; i < 400; i++) { G.areas.up.relight(1e4); if (!G.areas.up.shading) break; }
      const isl = j.near && S.islands.find(i => i.name === j.near), X0 = isl ? isl.x : j.at[0] + 32768, Z0 = isl ? isl.z : j.at[1] + 32768, a = (j.from ?? 180) * Math.PI / 180, X = X0 + Math.sin(a) * j.off, Z = Z0 - Math.cos(a) * j.off, y = Math.max(0, S.heightAt(X, Z)) + j.over, to = Math.atan2(-(X0 - X), -(Z0 - Z)) * 180 / Math.PI;
      const o = { w: 844, h: 390, pos: [X, y, Z], hdg: to, pitch: -(j.down ?? 6), cam: 'chase', frames: 1, t: 20 }, R = G.renderer, gl = R.getContext(), px = new Uint8Array(4), wait = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px), ms = []; for (let k = 0; k < 4; k++) F.still(o); wait();
      R.info.autoReset = false; R.info.reset(); F.still(o); const draws = R.info.render.calls, tris = R.info.render.triangles; R.info.autoReset = true; for (let k = 0; k < 9; k++) { const t = performance.now(); F.still(o); wait(); ms.push(performance.now() - t); } ms.sort((a, b) => a - b); return { land: G.areas.up.laid.triangles, draws, tris, ms: ms[4] };
    }, j);
  } catch (e) { console.log(root, 'FAILED', String(e).slice(0, 300)); } await b.close(); s.close();
}
for (const j of jobs) console.log(j.name.padEnd(24), all.map((o, i) => o[j.name] ? `${o[j.name].ms.toFixed(1)} ms${i ? ` (${(o[j.name].ms / all[0][j.name].ms * 100).toFixed(0)} %)` : ''}  land ${(o[j.name].land / 1000).toFixed(1)}k  all ${(o[j.name].tris / 1000).toFixed(0)}k in ${o[j.name].draws}` : '-').join('   |   '));
