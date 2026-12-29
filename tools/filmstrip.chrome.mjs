// Ten seconds of flight as rows of pictures, and what jumps in them (WATER, round 39): the real page flown at 1/60 s a frame, no display, 844 x 390 points at the two points each his phone draws.
//   node tools/filmstrip.chrome.mjs <out folder> <jobs.json> [names' beginnings, comma, or -]
// A job: { area, name, sky, at: [x, height, z] metres from the country's middle, hdg, pitch, speed, x, y (the stick), warm: frames before the first picture, n: pictures, every: frames between them, cam, q: more words for still(), px: picture's points to one of the screen's (2, as his phone draws it), cut: [x, y, w, h] of those, w: wide on the sheet, js: run before }
//   `cloud`: metres before the nearest cloud at that height, along hdg; `skip`: that near a cloud at any height given.
// Each gives <name>.jpg, one sheet of n pictures, and a line: how far the brightness of a sixteenth of the picture jumps between two frames beyond what it does before and after (a flash), and the greatest such frame.
import puppeteer from 'puppeteer-core'; import http from 'http'; import fs from 'fs'; import path from 'path';
const [out, file, filter = '-'] = process.argv.slice(2), root = process.env.ROOT ?? path.resolve(import.meta.dirname, '..'), jobs = JSON.parse(fs.readFileSync(file)).filter(j => filter === '-' || filter.split(',').some(n => j.name.startsWith(n))), mime = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg' }; fs.mkdirSync(out, { recursive: true });
const s = http.createServer((q, r) => fs.readFile(path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(new URL(q.url, 'http://x').pathname)] ?? 'application/octet-stream' }); r.end(d); })); await new Promise(r => s.listen(0, r));
await Promise.all([...new Set(jobs.map(j => (j.area ?? 'home') + '|' + (j.port ? 1 : 0)))].map(async key => {
  const [area, port] = key.split('|'), W = +port ? 390 : 844, H = +port ? 844 : 390, b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: true, protocolTimeout: 160000, args: ['--no-sandbox', '--mute-audio', '--disable-dev-shm-usage'] });
  try {
    const p = await b.newPage(); await p.setViewport({ width: W, height: H, deviceScaleFactor: 2 }); p.on('pageerror', e => console.log('ERROR', String(e).slice(0, 300)));
    await p.goto(`http://localhost:${s.address().port}/index.html?nosw=1&still=1&gov=0&q=best&rough=5${area === 'home' ? '' : `&area=${area}`}`, { waitUntil: 'load' }); await p.waitForFunction('window.__ready === true', { timeout: 90000, polling: 300 });
    await p.evaluate(async () => { const S = window.__flight.game.scenery; S.pictures?.want?.('Harrow'); S.around?._photo?.(); await new Promise(r => setTimeout(r, 2000)); });
    for (const j of jobs.filter(j => (j.area ?? 'home') + '|' + (j.port ? 1 : 0) === key)) {
      const got = await p.evaluate(async (j, W, H) => {
        const F = window.__flight, G = F.game, S = G.scenery, World = G.world ?? S.world, V = document.querySelector('#view'); if (S.sky !== j.sky) S.setSky(j.sky); for (let i = 0; i < 400 && G.areas?.up; i++) { G.areas.up.relight(1e4); if (!G.areas.up.shading) break; }
        const pos = [j.at[0] + 32768, j.at[1], j.at[2] + 32768]; let said = '';
        if (j.cloud !== undefined) {
          const up = World.cloudAt.bind(World), y = pos[1]; let best = null; for (let r = 0; r < 16000 && !best; r += 300) for (let a = 0; a < 360 && !best; a += 7) { const x = pos[0] + Math.sin(a / 57.3) * r, z = pos[2] - Math.cos(a / 57.3) * r; if ([-260, 0, 260].every(d => up(x + d, y, z) > 0.25 && up(x, y, z + d) > 0.25 && up(x, y + d * 0.5, z) > 0.25)) best = [x, y, z]; }
          if (!best) return { said: 'no cloud' }; const h = -(j.hdg ?? 0) * Math.PI / 180; let k = 0; while (k < 9000 && up(best[0] - Math.sin(h) * k, y, best[2] + Math.cos(h) * k) > 0.02) k += 20; k += j.cloud; pos[0] = best[0] - Math.sin(h) * k; pos[2] = best[2] + Math.cos(h) * k; said = `cloud of ${k - j.cloud} m`;
        }
        if (j.js) (0, eval)(j.js);
        const o = { w: Math.round(W * (j.px ?? 2)), h: Math.round(H * (j.px ?? 2)), pos, hdg: j.hdg ?? 0, pitch: j.pitch ?? 0, cam: j.cam ?? 'chase', speed: j.speed ?? 220, x: j.x ?? 0, y: j.y ?? 0, t: 20, ...(j.q ?? {}) }; if (G.areas?.up) { G.areas.up.time = undefined; G.areas.up.up = Math.max(50, 2); } F.still({ ...o, frames: 3 }); await new Promise(r => setTimeout(r, 1200)); F.still({ ...o, frames: 3 }); await new Promise(r => setTimeout(r, 300));
        const warm = j.warm ?? 40, n = j.n ?? 8, every = j.every ?? 30, cut = j.cut ?? [0, 0, o.w, o.h], w = j.w ?? 560, h = Math.round(w * cut[3] / cut[2]), cols = j.cols ?? 4, c = document.createElement('canvas'), C = c.getContext('2d'); c.width = cols * (w + 4); c.height = Math.ceil(n / cols) * (h + 4); C.imageSmoothingQuality = 'high';
        const small = document.createElement('canvas'); small.width = 32; small.height = 16; const M = small.getContext('2d', { willReadFrequently: true }), was = F.rig.update, L = []; let k = -1;
        const look = () => { k++; if (k < 1) return; const f = k - 1 - warm; if (f < 0) return; if (f % every === 0 && f / every < n) { const i = f / every; C.drawImage(V, cut[0], cut[1], cut[2], cut[3], (i % cols) * (w + 4), Math.floor(i / cols) * (h + 4), w, h); } if (!j.quick) { M.drawImage(V, 0, 0, 32, 16); const d = M.getImageData(0, 0, 32, 16).data, l = new Float32Array(32); for (let y = 0; y < 16; y++) for (let x = 0; x < 32; x++) { const q = (y * 32 + x) * 4; l[(y >> 2) * 8 + (x >> 2)] += (d[q] * 0.3 + d[q + 1] * 0.59 + d[q + 2] * 0.11) / 16; } L.push(l); } };
        F.rig.update = function (...x) { look(); return was.apply(this, x); }; F.still({ ...o, advance: true, frames: warm + (n - 1) * every + 1 }); look(); F.rig.update = was;
        let worst = 0, where = ''; for (let i = 2; i < L.length - 1; i++) for (let q = 0; q < 32; q++) { const a = L[i][q] - L[i - 1][q], v = Math.abs(a) - 1.5 * Math.max(Math.abs(L[i - 1][q] - L[i - 2][q]), Math.abs(L[i + 1][q] - L[i][q])); if (v > worst) { worst = v; where = `frame ${warm + i}, column ${q % 8} row ${q >> 3}: ${L[i - 1][q].toFixed(0)} to ${L[i][q].toFixed(0)}`; } }
        const mean = L.map(l => l.reduce((a, v) => a + v, 0) / 32), f = F.flight; return { url: c.toDataURL('image/jpeg', 0.92), said, worst: +worst.toFixed(1), where, light: [mean[0], mean[mean.length >> 1], mean.at(-1)].map(v => Math.round(v)), end: [f.pos.x - 32768, f.pos.y, f.pos.z - 32768].map(Math.round) };
      }, j, W, H);
      if (got.url) fs.writeFileSync(`${out}/${j.name}.jpg`, Buffer.from(got.url.split(',')[1], 'base64')); delete got.url; console.log(j.name.padEnd(18), JSON.stringify(got));
    }
  } catch (e) { console.log(key, 'FAILED', String(e).slice(0, 400)); } await b.close();
})); s.close(); console.log('done');
