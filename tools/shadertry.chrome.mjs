// Other words in the shaders of the open page, and the same places photographed with each: for trying five ways in the time of one (WATER, round 38). The real page, no display, 844 x 390 points at two pictures' points each (PX=1: drawn half as fine).
//   node tools/shadertry.chrome.mjs <out folder> <jobs.json, as tools/survey.chrome.mjs has them> <names' beginnings, comma, or -> <variants, comma>
// A variant is a module `export default { bg: [[find, put], ...], cl: [...], ac: [...], js: 'code run in the page' }` (bg: sea and sky, cl: clouds, ac: their memory); "-" is the folder as it stands. Words that are not found are said.
// A job may have `cloud`: 0 puts the camera into the nearest cloud at its height, n > 0 so many metres before one. Pictures: <job>~<variant>.jpg
import puppeteer from 'puppeteer-core'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { pathToFileURL } from 'url';
const [out, file, filter = '-', vs = '-'] = process.argv.slice(2), root = process.env.ROOT ?? path.resolve(import.meta.dirname, '..'), jobs = JSON.parse(fs.readFileSync(file)).filter(j => filter === '-' || filter.split(',').some(n => j.name.startsWith(n))), mime = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg' }; fs.mkdirSync(out, { recursive: true });
const s = http.createServer((q, r) => fs.readFile(path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(new URL(q.url, 'http://x').pathname)] ?? 'application/octet-stream' }); r.end(d); })); await new Promise(r => s.listen(0, r));
await Promise.all([...new Set(jobs.map(j => j.area))].map(async area => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: true, protocolTimeout: 120000, args: ['--no-sandbox', '--mute-audio', '--disable-dev-shm-usage'] });
  try {
    const p = await b.newPage(); await p.setViewport({ width: 844, height: 390, deviceScaleFactor: 2 }); p.on('pageerror', e => console.log('ERROR', String(e).slice(0, 300))); p.on('console', m => { const t = m.text(); if (/error|shader/i.test(t) && !/404|parallel_shader|GL_INVALID|too many/.test(t)) console.log(t.slice(0, 1500)); });
    await p.goto(`http://localhost:${s.address().port}/index.html?nosw=1&still=1&gov=0&q=best&rough=5${area === 'home' ? '' : `&area=${area}`}`, { waitUntil: 'load' }); await p.waitForFunction('window.__ready === true', { timeout: 90000, polling: 300 });
    await p.evaluate(async () => { const S = window.__flight.game.scenery; S.pictures?.want?.('Harrow'); S.around?._photo?.(); await new Promise(r => setTimeout(r, 2000)); });
    for (const v of vs.split(',')) {
      const V = v === '-' ? {} : (await import(pathToFileURL(path.resolve(v)))).default, name = v === '-' ? '0' : path.basename(v, '.mjs');
      const miss = await p.evaluate(V => { const G = window.__flight.game, W = G.world ?? G.scenery.world, miss = []; for (const [k, pass] of [['bg', W.backdrop], ['cl', W.cloudPass], ['ac', W.accumPass]]) { const m = pass.material; m._was ??= m.fragmentShader; let t = m._was; for (const [a, z] of V[k] ?? []) { if (!t.includes(a)) miss.push(k + ': ' + a.slice(0, 60)); t = t.split(a).join(z); } if (t !== m.fragmentShader) { m.fragmentShader = t; m.needsUpdate = true; } } if (V.js) (0, eval)(V.js); return miss; }, V); if (miss.length) console.log(name, 'NOT FOUND', miss.join(' | '));
      for (const j of jobs.filter(j => j.area === area)) {
        j.px ??= +(process.env.PX ?? 2); const said = await p.evaluate(async j => {
          const F = window.__flight, G = F.game, S = G.scenery, W = G.world ?? S.world; if (S.sky !== j.sky) S.setSky(j.sky); for (let i = 0; i < 400 && G.areas?.up; i++) { G.areas.up.relight(1e4); if (!G.areas.up.shading) break; }
          const isl = j.near && S.islands.find(i => i.name === j.near), X0 = isl ? isl.x : j.at[0] + 32768, Z0 = isl ? isl.z : j.at[1] + 32768, a = (j.from ?? 180) * Math.PI / 180, X = X0 + Math.sin(a) * j.off, Z = Z0 - Math.cos(a) * j.off, g = Math.max(0, S.heightAt(X, Z)), y = (j.sea ? 0 : g) + j.over; let at = [X, y, Z], hdg = Math.atan2(-(X0 - X), -(Z0 - Z)) * 180 / Math.PI, say = y < g ? `stands ${Math.round(g - y)} m inside the ground` : '';
          if (j.cloud !== undefined) {
            const up = W.cloudAt.bind(W); let best = null; for (let r = 300; r < 16000 && !best; r += 300) for (let a = 0; a < 360 && !best; a += 7) { const x = X + Math.sin(a / 57.3) * r, z = Z - Math.cos(a / 57.3) * r; if ([-260, 0, 260].every(d => up(x + d, y, z) > 0.25 && up(x, y, z + d) > 0.25 && up(x, y + d * 0.5, z) > 0.25)) best = [x, y, z]; }
            if (!best) return 'no cloud'; const h = (j.from ?? 0) * Math.PI / 180; let k = 0; if (j.cloud > 0) { while (k < 9000 && up(best[0] - Math.sin(h) * k, y, best[2] + Math.cos(h) * k) > 0.02) k += 20; k += j.cloud; } at = [best[0] - Math.sin(h) * k, y, best[2] + Math.cos(h) * k]; hdg = -(j.from ?? 0); say = '';
          }
          const o = { w: 844 * j.px, h: 390 * j.px, pos: at, hdg, pitch: -(j.down ?? 6), cam: 'chase', frames: 10, t: 20 }; if (G.areas?.up) { G.areas.up.time = undefined; G.areas.up.up = Math.max(j.over, 2); } F.still({ ...o, frames: 3 }); await new Promise(r => setTimeout(r, 500)); for (let k = 0; k < 3; k++) { F.still(o); await new Promise(r => setTimeout(r, 100)); } return say;
        }, j); if (said) console.log(j.name, said);
        await p.screenshot({ path: `${out}/${j.name}~${name}.jpg`, type: 'jpeg', quality: 93 });
      }
    }
  } catch (e) { console.log(area, 'FAILED', String(e).slice(0, 300)); } await b.close();
})); s.close(); console.log('done');
