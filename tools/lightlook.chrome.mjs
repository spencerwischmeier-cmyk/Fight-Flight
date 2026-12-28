// Is the picture the same with its light in four bytes a point (lightFormat in src/textures.js)? One page; each view is staged once, and that one moment drawn six ways: eight bytes (twice: how far it is from itself), four as a phone's tile
// does it (blended in sixteen bits, shaken, rounded once: here the eight-byte picture copied into a four-byte one before the last passes), to the nearest (`near`) or down (`cut`: this machine's own way), `bare`: near
// without the shake, and `coarse`: four as this machine blends (rounded down at every layer: what a chip that fails askChip would show).
//   [W=1266 H=585] shot.sh 290 node tools/lightlook.chrome.mjs <copy> [out folder] [views]
import puppeteer from 'puppeteer-core'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { spawnSync } from 'child_process';
const [folder, out = 'shots/light', only = ''] = process.argv.slice(2), W = +(process.env.W ?? 1266), H = +(process.env.H ?? 585); fs.mkdirSync(out, { recursive: true });
const foes = [[-300, 40, 900, 10], [250, 90, 1200, 170], [-60, -40, 1500, 90], [500, 200, 1800, -60], [-700, 60, 1700, 30]];
const VIEWS = {
  dusk: ['dusk', { pos: [25600, 900, 38400], pitch: 10, hdg: 200 }], sunset: ['dusk', { pos: [25600, 60, 38400], pitch: 3, hdg: -20 }], night: ['night', { pos: [25600, 900, 38400], pitch: 8, hdg: 40 }], noon: ['noon', { pos: [25600, 1500, 38400], pitch: 12, hdg: 90 }],
  storm: ['storm', { pos: [25600, 900, 38400] }], seat: ['dusk', { cam: 'cockpit', pos: [25600, 900, 38400], hdg: 110 }], mist: ['mist', { pos: [25600, 300, 38400], hdg: 30 }],
  close: ['noon', { cam: 'orbit', orbit: 0.9, dist: 11, height: 3, pos: [25600, 1500, 38400] }],
  fight: ['noon', { pos: [25600, 1500, 38400], enemies: foes, advance: true, skip: 420, frames: 2, pilot: 'noflare', incoming: [300, 60, 1500, -1], explode: [40, 20, 260], explodeAt: 400, boostIn: 1 }],
  smoke: ['dusk', { pos: [25600, 1500, 38400], enemies: foes, advance: true, skip: 470, frames: 2, pilot: 'noflare', incoming: [300, 60, 1500, -1], explode: [10, 6, 120], explodeAt: 400, boostIn: 1 }],
};
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.css': 'text/css' }, root = path.resolve(folder), names = Object.keys(VIEWS).filter(n => !only || only.split(',').includes(n));
const server = http.createServer((q, res) => { const f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); res.end(d); }); }); await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage'], protocolTimeout: 240000 }), t0 = Date.now(), page = await browser.newPage();
await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 1 }); await page.evaluateOnNewDocument(() => { let s = 7; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; }); page.on('pageerror', e => console.log('page error', String(e).slice(0, 300)));
await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&still=1&gov=0&light=full`, { waitUntil: 'load' }); await page.waitForFunction('window.__ready === true', { timeout: 200000, polling: 200 });
await page.evaluate(async () => {
  const THREE = await import('three'), T = await import('./src/textures.js'), F = window.__flight, w = F.world, P = F.post, real = P.render, shake = { near: T.shakePass(false), cut: T.shakePass(true) }, copy = new T.Pass('precision highp float; uniform sampler2D uSeen; uniform float uNear; out vec4 fragColor; void main() { vec3 c = max(texelFetch(uSeen, ivec2(gl_FragCoord.xy), 0).rgb, 6.2e-5), s = exp2(floor(log2(c) + 1e-5)) * vec3(0.015625, 0.015625, 0.03125); fragColor = vec4(uNear > 0.5 ? (floor(c / s + 0.5) + 0.01) * s : c, 1.0); }', { uSeen: { value: null }, uNear: { value: 0 } });
  let way = 'full', small = null;
  P.render = function (hdr, t) {
    if (way === 'full' || way === 'coarse') return real.call(this, hdr, t);
    if (small?.width !== hdr.width || small.height !== hdr.height) { small?.dispose(); small = new THREE.WebGLRenderTarget(hdr.width, hdr.height, { ...T.SMALL_LIGHT, depthBuffer: false }); small.texture.minFilter = small.texture.magFilter = THREE.LinearFilter; }
    copy.u.uSeen.value = hdr.texture; copy.u.uNear.value = way === 'cut' ? 0 : 1; copy.render(F.renderer, small); return real.call(this, small, t);
  };
  window.__way = k => { way = k; w.shake = k === 'near' ? shake.near : k === 'cut' || k === 'coarse' ? shake.cut : null; w.turns = 0; const light = k === 'coarse' ? T.SMALL_LIGHT : null; if (light !== w.light) { w.light = light; const a = w.width, b = w.height; w.resize(a, b); } };
});
for (const n of names) for (const way of ['settle', 'full', 'near', 'cut', 'bare', 'coarse', 'again']) {
  const got = await page.evaluate((way, sky, o, W, H) => { const F = window.__flight; window.__way(/again|settle/.test(way) ? 'full' : way); if (F.sky !== sky) { F.game.scenery.setSky(sky); F.sky = sky; } let s = 7; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; if (way === 'settle') { F.still({ w: W, h: H, cam: 'chase', ...o }); for (let i = 0; i < 24; i++) F.game.draw(); return 'data:'; } for (let i = 0; i < 2; i++) F.game.draw(); return document.querySelector('#view').toDataURL('image/png'); }, way, ...VIEWS[n], W, H).catch(e => String(e));
  if (way === 'settle') continue; if (!got.startsWith('data:')) { console.log(n, way, got.slice(0, 300)); continue; } fs.writeFileSync(`${out}/${n}-${way}.png`, Buffer.from(got.split(',')[1], 'base64'));
}
await browser.close(); console.log(((Date.now() - t0) / 1000).toFixed(0), 's');
const r = spawnSync('python3', ['-c', `
import sys, os, numpy as np
from PIL import Image
out = sys.argv[1]
def L(f): return np.asarray(Image.open(f'{out}/{f}.png').convert('RGB')).astype(np.float32)
def low(d, n): h, w = d.shape[0] // n * n, d.shape[1] // n * n; return d[:h, :w].reshape(h // n, n, w // n, n, 3).mean((1, 3))
for n in sys.argv[2:]:
    A = L(n + '-full')
    for way in ('again', 'near', 'cut', 'bare', 'coarse'):
        f = f'{out}/{n}-{way}.png'
        if not os.path.exists(f): continue
        d = L(n + '-' + way) - A; b = np.abs(low(d, 24)); m = d.mean((0, 1)); s = np.abs(low(d, 8))
        print(f"{n:7} {way:6} mean {np.abs(d).mean():.3f}  whole picture red {m[0]:+.2f} green {m[1]:+.2f} blue {m[2]:+.2f}  worst 24x24 {b.max():.2f}  8x8: a hundredth over {np.percentile(s.max(2), 99):.2f}, worst {s.max():.2f}  over 6: {(np.abs(d).max(2) > 6).mean() * 100:.2f} %")
`, out, ...names], { encoding: 'utf8' }); console.log(r.stdout + r.stderr.slice(-800)); process.exit(0);
