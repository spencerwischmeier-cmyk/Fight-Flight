// The eight evenings behind the good night (src/goodnight.js): one quiet picture of every country, no aircraft in it. After tools/survey.chrome.mjs.
//   VW=1280 VH=640 DPR=2 node tools/evenings.chrome.mjs <out folder> tools/evenings.json      then: convert <x>.jpg -resize 1280x640 -modulate <light>,<color> -quality 88 art/night-<country>.webp
//   jobs: [{ area, name, sky, over: metres over the ground (or `sea`: over the water), near: 'Harrow' or at: [x, z] metres from the country's middle, from: degrees round it, off: metres away, down: degrees }]
import puppeteer from 'puppeteer-core'; import http from 'http'; import fs from 'fs'; import path from 'path';
const [out, file] = process.argv.slice(2), root = path.resolve(import.meta.dirname, '..'), jobs = JSON.parse(fs.readFileSync(file)), mime = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg' }; fs.mkdirSync(out, { recursive: true });
const s = http.createServer((q, r) => fs.readFile(path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(new URL(q.url, 'http://x').pathname)] ?? 'application/octet-stream' }); r.end(d); })); await new Promise(r => s.listen(0, r));
await Promise.all([...new Set(jobs.map(j => j.area))].map(async area => {
  const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, protocolTimeout: 120000, args: ['--no-sandbox', '--mute-audio', '--disable-dev-shm-usage'] });
  try {
    const p = await b.newPage(); await p.setViewport({ width: +(process.env.VW ?? 844), height: +(process.env.VH ?? 390), deviceScaleFactor: +(process.env.DPR ?? 2) }); p.on('pageerror', e => console.log(area, 'ERROR', String(e).slice(0, 200)));
    await p.goto(`http://localhost:${s.address().port}/index.html?nosw=1&still=1&gov=0&q=best&rough=8${area === 'home' ? '' : `&area=${area}`}`, { waitUntil: 'load' }); await p.waitForFunction('window.__ready === true', { timeout: 90000, polling: 300 });
    await p.evaluate(async () => { const S = window.__flight.game.scenery; S.pictures?.want?.('Harrow'); S.around?._photo?.(); await new Promise(r => setTimeout(r, 2500)); }); if (process.env.LIST) console.log(area, await p.evaluate(() => window.__flight.game.scenery.islands.map(i => `${i.name} ${Math.round(i.x - 32768)} ${Math.round(i.z - 32768)} r${Math.round(i.radius ?? i.size ?? 0)}`).join('; ')));
    for (const j of jobs.filter(j => j.area === area)) {
      const said = await p.evaluate(async (j, W, H) => {
        const F = window.__flight, G = F.game, S = G.scenery; if (S.sky !== j.sky) S.setSky(j.sky); for (let i = 0; i < 400 && G.areas?.up; i++) { G.areas.up.relight(1e4); if (!G.areas.up.shading) break; }
        const isl = j.near && S.islands.find(i => i.name === j.near), X0 = isl ? isl.x : j.at[0] + 32768, Z0 = isl ? isl.z : j.at[1] + 32768, a = (j.from ?? 180) * Math.PI / 180, X = X0 + Math.sin(a) * j.off, Z = Z0 - Math.cos(a) * j.off, g = j.sea ? 0 : Math.max(0, S.heightAt(X, Z)), y = g + j.over, to = Math.atan2(-(X0 - X), -(Z0 - Z)) * 180 / Math.PI;
        const o = { w: +W, h: +H, pos: [X, y, Z], hdg: to, pitch: -(j.down ?? 6), cam: j.cam ?? 'nose', frames: 10, t: 20 }; if (G.areas?.up) { G.areas.up.time = undefined; G.areas.up.up = Math.max(j.over, 2); } F.still({ ...o, frames: 3 }); await new Promise(r => setTimeout(r, 1200)); for (let k = 0; k < 3; k++) { F.still(o); await new Promise(r => setTimeout(r, 250)); } return [Math.round(g), Math.round(y)]; }, j, process.env.VW ?? 844, process.env.VH ?? 390);
      await p.screenshot({ path: `${out}/${j.name}.jpg`, type: 'jpeg', quality: 93 }); console.log(area, j.name, said.join(' '));
    }
  } catch (e) { console.log(area, 'FAILED', String(e).slice(0, 300)); } await b.close();
})); s.close();
