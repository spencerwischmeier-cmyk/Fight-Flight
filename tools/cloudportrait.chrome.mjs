// Portraits of clouds (WATER, round 37): under every sky the greatest clouds near the start, each seen from `away` metres at a share of its height, with the light from behind the eye, from the side and from beyond the cloud.
//   node tools/cloudportrait.chrome.mjs <out folder> [skies, comma] [away, 3200] [area]      (844 x 390 points at two pictures' points each, the real page, no display)
import puppeteer from 'puppeteer-core'; import http from 'http'; import fs from 'fs'; import path from 'path';
const [out = 'shots/portraits', skies = 'noon,dusk,dawn,night,rainbow,front,storm,overcast', away = '3200', area = 'home'] = process.argv.slice(2), root = path.resolve(import.meta.dirname, '..'), mime = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg' }; fs.mkdirSync(out, { recursive: true });
const s = http.createServer((q, r) => fs.readFile(path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(new URL(q.url, 'http://x').pathname)] ?? 'application/octet-stream' }); r.end(d); })); await new Promise(r => s.listen(0, r));
const list = skies.split(','), many = Math.min(3, list.length);
await Promise.all(Array.from({ length: many }, async (_, w) => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: true, protocolTimeout: 120000, args: ['--no-sandbox', '--mute-audio', '--disable-dev-shm-usage'] });
  try {
    const p = await b.newPage(); await p.setViewport({ width: 844, height: 390, deviceScaleFactor: 2 }); p.on('pageerror', e => console.log('ERROR', String(e).slice(0, 200)));
    await p.goto(`http://localhost:${s.address().port}/index.html?nosw=1&still=1&gov=0&q=best&rough=5${area === 'home' ? '' : `&area=${area}`}`, { waitUntil: 'load' }); await p.waitForFunction('window.__ready === true', { timeout: 90000, polling: 300 });
    for (let k = w; k < list.length; k += many) for (const [name, turn] of [['a-lit', 25], ['b-side', 100], ['c-against', 170]]) {
      const said = await p.evaluate(async (sky, turn, away) => {
        const F = window.__flight, G = F.game, S = G.scenery, W = G.world ?? S.world; if (S.sky !== sky) S.setSky(sky);
        const d = W.weather.texture.image.data, N = W.weather.N; let best = null, most = 0;      // (the tallest within 14 km)
        for (let j = 0; j < N; j += 2) for (let i = 0; i < N; i += 2) { const o = (j * N + i) * 4, x = (i + 0.5) * 128, z = (j + 0.5) * 128, r = Math.hypot(x - 25600, z - 38400); if (r > 14000 || d[o] < 190) continue; const v = d[o + 1] * (1 - r / 40000); if (v > most) { most = v; best = [x, z, d[o + 1] / 255 * 5000]; } }
        if (!best) return 'none'; const L = W.shared.uSunDir.value, sun = Math.atan2(L.x, -L.z) * 180 / Math.PI, low = 1400 + W.field.uCloudLook.value.x, h = low + 0.42 * best[2], look = sun + 180 + turn, a = look * Math.PI / 180;      // (look: the heading of the eye; the sun behind it at 0)
        const o = { w: 844, h: 390, pos: [best[0] + 0.12 * best[2] - Math.sin(a) * away, h, best[1] + 0.05 * best[2] + Math.cos(a) * away], hdg: -look, pitch: 0, cam: 'chase', frames: 14, t: 20 }; F.still({ ...o, frames: 3 }); await new Promise(r => setTimeout(r, 700)); for (let k = 0; k < 3; k++) { F.still(o); await new Promise(r => setTimeout(r, 120)); } return best.map(Math.round).join(' ');
      }, list[k], turn, +away);
      await p.screenshot({ path: `${out}/${list[k]}-${name}.jpg`, type: 'jpeg', quality: 93 }); console.log(list[k], name, said);
    }
  } catch (e) { console.log('FAILED', String(e).slice(0, 300)); } await b.close();
})); s.close();
