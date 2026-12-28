// Is the picture the same with its light in four bytes a point (lightFormat in src/textures.js)? One page; each view is staged once, and that one moment drawn six ways: eight bytes (twice: how far it is from itself), four as a phone's tile
// does it (blended in sixteen bits, shaken, rounded once: here the eight-byte picture copied into a four-byte one before the last passes), to the nearest (`near`) or down (`cut`: this machine's own way), `bare`: near
// without the shake, and `coarse`: four as this machine blends (rounded down at every layer: what a chip that fails askChip would show).
// And what the picture holds, read from the eight bytes: how dark, how bright (a small float ends at 65,024, blue at 64,512), how many points are under nought or no number at all. The pages, too: title, hangar (own), choosing
// an aircraft (choose), the table (table), of the real page with its clock stopped.
//   [W=1266 H=585] [WAYS=near] shot.sh 290 node tools/lightlook.chrome.mjs <copy> [out folder] [views]
import puppeteer from 'puppeteer-core'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { spawnSync } from 'child_process';
const [folder, out = 'shots/light', only = ''] = process.argv.slice(2), W = +(process.env.W ?? 1266), H = +(process.env.H ?? 585); fs.mkdirSync(out, { recursive: true });
const foes = [[-300, 40, 900, 10], [250, 90, 1200, 170], [-60, -40, 1500, 90], [500, 200, 1800, -60], [-700, 60, 1700, 30]];
const VIEWS = {
  dusk: ['dusk', { pos: [25600, 900, 38400], pitch: 10, hdg: 200 }], sunset: ['dusk', { pos: [25600, 60, 38400], pitch: 3, hdg: -20 }], night: ['night', { pos: [25600, 900, 38400], pitch: 8, hdg: 40 }], noon: ['noon', { pos: [25600, 1500, 38400], pitch: 12, hdg: 90 }],
  storm: ['storm', { pos: [25600, 900, 38400] }], seat: ['dusk', { cam: 'cockpit', pos: [25600, 900, 38400], hdg: 110 }], mist: ['mist', { pos: [25600, 300, 38400], hdg: 30 }],
  close: ['noon', { cam: 'orbit', orbit: 0.9, dist: 11, height: 3, pos: [25600, 1500, 38400] }],
  fight: ['noon', { pos: [25600, 1500, 38400], enemies: foes, advance: true, skip: 420, frames: 2, pilot: 'noflare', incoming: [300, 60, 1500, -1], explode: [40, 20, 260], explodeAt: 400, boostIn: 1 }],
  smoke: ['dusk', { pos: [25600, 1500, 38400], enemies: foes, advance: true, skip: 470, frames: 2, pilot: 'noflare', incoming: [300, 60, 1500, -1], explode: [10, 6, 120], explodeAt: 400, boostIn: 1 }],
  // (asked for by name: what is brightest, what is darkest, what is close)
  sun: ['noon', { pos: [25600, 1500, 38400], sun: 0.1 }], sunhigh: ['noon', { cam: 'nose', pos: [25600, 6000, 38400], sun: 0, up: 1 }], flash: ['storm', { pos: [25600, 900, 38400], flash: [0, 1400, -2500, 3] }], sunlow: ['dusk', { pos: [25600, 300, 38400], sun: 0.1 }], sunsea: ['dawn', { pos: [25600, 60, 38400], sun: 0.2 }], burner: ['night', { cam: 'orbit', orbit: 0.25, dist: 13, height: 2, pos: [25600, 900, 38400], boost: 1, speed: 330 }],
  burst: ['noon', { pos: [25600, 1500, 38400], advance: true, skip: 100, frames: 2, explode: [6, 3, 45], explodeAt: 92 }], burstnight: ['night', { pos: [25600, 1500, 38400], advance: true, skip: 100, frames: 2, explode: [6, 3, 45], explodeAt: 95 }], gun: ['dusk', { cam: 'cockpit', pos: [25600, 900, 38400], advance: true, skip: 30, frames: 2, gun: 1 }],
  incloud: ['storm', { pos: [25600, 1500, 38400] }], clouds: ['noon', { pos: [25600, 3000, 38400], pitch: -6 }], low: ['noon', { at: [60, -20, 4, -70], gear: 1, speed: 0 }], field: ['night', { at: [-430, 0, 2.4, 0], gear: 1, speed: 0 }], ship: ['dusk', { ship: [-6, 110], gear: 1, speed: 0 }],
};
const PAGES = ['title', 'own', 'choose', 'table'], WAYS = (process.env.WAYS ?? 'near,cut,bare,coarse').split(','), ASKED = ['sunhigh', 'flash', 'sun', 'sunlow', 'sunsea', 'burner', 'burst', 'burstnight', 'gun', 'incloud', 'clouds', 'low', 'field', 'ship'];
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.css': 'text/css' }, root = path.resolve(folder), names = Object.keys(VIEWS).filter(n => (only ? only.split(',').includes(n) : !ASKED.includes(n))), pages = PAGES.filter(n => only.split(',').includes(n));
const server = http.createServer((q, res) => { const f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); res.end(d); }); }); await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage'], protocolTimeout: 240000 }), t0 = Date.now(), page = await browser.newPage();
await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 1 }); await page.evaluateOnNewDocument(() => { let s = 7; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; }); page.on('pageerror', e => console.log('page error', String(e).slice(0, 300)));
// (in the page: the ways, and what the picture holds)
const INSTALL = async () => {
  const THREE = await import('three'), T = await import('./src/textures.js'), F = window.__flight ?? { world: window.__game.world, post: window.__game.post, renderer: window.__game.jet.renderer }, w = F.world, P = F.post, R = F.renderer, real = P.render, shake = { near: T.shakePass(false), cut: T.shakePass(true) }, copy = new T.Pass('precision highp float; uniform sampler2D uSeen; uniform float uNear; out vec4 fragColor; void main() { vec3 c = max(texelFetch(uSeen, ivec2(gl_FragCoord.xy), 0).rgb, 6.2e-5), s = exp2(floor(log2(c) + 1e-5)) * vec3(0.015625, 0.015625, 0.03125); fragColor = vec4(uNear > 0.5 ? (floor(c / s + 0.5) + 0.01) * s : c, 1.0); }', { uSeen: { value: null }, uNear: { value: 0 } });
  let way = 'full', small = null;
  P.render = function (hdr, t) {
    if (window.__read) { window.__read = false; const gl = R.getContext(), n = hdr.width * hdr.height, d = new Float32Array(n * 4); R.setRenderTarget(hdr); gl.readPixels(0, 0, hdr.width, hdr.height, gl.RGBA, gl.FLOAT, d);
      let lo = 9e9, hi = -9e9, blue = -9e9, under = 0, deep = 0, none = 0, dark = 0; for (let i = 0; i < d.length; i++) { if (i % 4 === 3) continue; const v = d[i]; if (!Number.isFinite(v)) { none++; continue; } if (v < lo) lo = v; if (v > hi) hi = v; if (i % 4 === 2 && v > blue) blue = v; if (v < 0) { under++; if (v < -0.002) deep++; } if (v < 6.1e-5) dark++; }
      window.__held = `lowest ${lo.toPrecision(3)}, highest ${hi.toFixed(1)} (blue ${blue.toFixed(1)}), under nought ${(under / n * 100).toFixed(3)} % (${(deep / n * 100).toFixed(3)} by more than 0.002), darker than a small float is exact ${(dark / n * 100).toFixed(3)} %, no number ${none}`; }
    if (way === 'full' || way === 'coarse') return real.call(this, hdr, t);
    if (small?.width !== hdr.width || small.height !== hdr.height) { small?.dispose(); small = new THREE.WebGLRenderTarget(hdr.width, hdr.height, { ...T.SMALL_LIGHT, depthBuffer: false }); small.texture.minFilter = small.texture.magFilter = THREE.LinearFilter; }
    copy.u.uSeen.value = hdr.texture; copy.u.uNear.value = way === 'cut' ? 0 : 1; copy.render(R, small); return real.call(this, small, t);
  };
  window.__way = k => { way = k; w.shake = k === 'near' ? shake.near : k === 'cut' || k === 'coarse' ? shake.cut : null; w.turns = 0; const light = k === 'coarse' ? T.SMALL_LIGHT : null; if (light !== w.light) { w.light = light; const a = w.width, b = w.height; w.resize(a, b); } };
};
// (a point that is no number, 0 / 0 or the power of something under nought, is a black or white dot on a phone: where, and which thing draws it. Things are left out by halves until one remains)
const SEEK = () => {
  const F = window.__flight ?? { ...window.__game, renderer: window.__game.jet.renderer, game: window.__game }, R = F.renderer, gl = R.getContext(), P = F.post, real = P.render, hdr = F.world.hdr, W = hdr.width, H = hdr.height; let odd = [];
  const look = () => { odd = []; P.render = () => { R.setRenderTarget(hdr); const d = new Float32Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.FLOAT, d); for (let i = 0; i < d.length; i++) if (!Number.isFinite(d[i]) && i % 4 < 3) { const p = i >> 2; if (odd.at(-1)?.[2] !== p) odd.push([p % W, H - 1 - Math.floor(p / W), p]); } }; try { F.game.draw(); } finally { P.render = real; } return odd.length; };
  const n = look(); if (!n) return 'gone again'; const at = odd.slice(0, 6).map(q => q.slice(0, 2).join(',')), things = []; F.game.jet.scene.traverseVisible(m => { if ((m.isMesh || m.isPoints || m.isLine || m.isSprite) && m.material) things.push(m); });
  const word = m => { const up = []; for (let p = m; p && up.length < 4; p = p.parent) if (p.name) up.push(p.name); return `${up.join(' < ')} (${[].concat(m.material).map(x => x.name || x.type).join()}, ${m.geometry?.name ?? ''} ${m.geometry?.attributes.position?.count} corners)`; }, hide = (l, on) => { for (const m of l) for (const x of [].concat(m.material)) x.visible = !on; };
  let part = things; while (part.length > 1) { const a = part.slice(0, part.length >> 1), b = part.slice(part.length >> 1); hide(a, true); const k = look(); hide(a, false); part = k < n ? a : b; }
  hide(part, true); const k = look(); hide(part, false); return `${n} points: ${at.join(' ')}; without ${word(part[0])}: ${k}`;
};
const ALL = ['settle', 'full', ...WAYS, 'again'];
if (names.length) {
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&still=1&gov=0&light=full`, { waitUntil: 'load' }); await page.waitForFunction('window.__ready === true', { timeout: 200000, polling: 200 }); await page.evaluate(INSTALL); console.log('up', ((Date.now() - t0) / 1000).toFixed(0), 's');
  for (const n of names) for (const way of ALL) {
    const got = await page.evaluate((way, sky, o, W, H) => {
      const F = window.__flight, S = F.game.scenery, B = S.base, C = F.game.carrier, D = 180 / Math.PI; window.__way(/again|settle/.test(way) ? 'full' : way); if (F.sky !== sky) { S.setSky(sky); F.sky = sky; } let s = 7; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647;
      if (way === 'settle') {
        if (o.at) { const [u, v, up, off] = o.at, c = Math.cos(B.heading), s = Math.sin(B.heading); o = { ...o, pos: [B.x + c * u - s * v, B.height + up, B.z + s * u + c * v], hdg: Math.atan2(-c, -s) * D - off }; }
        if (o.ship) { C.place({ x: 25600, z: 38400, heading: 0, speed: 0 }); o = { ...o, pos: [25600 + o.ship[0], 21.4, 38400 + o.ship[1]], hdg: 0 }; }
        if (o.sun !== undefined) { F.still({ w: W, h: H, cam: 'chase', ...o }); const d = F.atmo.sunDir; o = { ...o, hdg: Math.atan2(-d.x, -d.z) * D + o.sun * 40, pitch: Math.asin(d.y) * D * (o.up ?? 0.8) }; }
        F.still({ w: W, h: H, cam: 'chase', ...o }); const gl = F.renderer.getContext(), names = ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced'];
        if (o.at || o.ship) { for (const n of names) gl[n] = () => {}; try { for (let k = 0; k < 500; k++) F.game.draw(); } finally { for (const n of names) delete gl[n]; } F.world.reset = true; }      // (what stands there is made a piece a frame)
        delete F.world.setFlash; if (o.flash) { const [x, y, z, k] = o.flash; F.world.setFlash(o.pos[0] + x, y, o.pos[2] + z, k); F.world.setFlash = () => {}; }      // (held: the storm says its own every frame)
        for (let i = 0; i < 18; i++) F.game.draw(); return 'data:'; }
      window.__read = way === 'full'; for (let i = 0; i < 2; i++) F.game.draw(); return document.querySelector('#view').toDataURL('image/png'); }, way, ...VIEWS[n], W, H).catch(e => String(e));
    if (way === 'settle') continue; if (!got.startsWith('data:')) { console.log(n, way, got.slice(0, 300)); continue; } fs.writeFileSync(`${out}/${n}-${way}.png`, Buffer.from(got.split(',')[1], 'base64'));
    if (way === 'full') { const held = await page.evaluate(() => window.__held); console.log(n.padEnd(10), held, ((Date.now() - t0) / 1000).toFixed(0), 's'); if (!/no number 0$/.test(held)) console.log('   ', await page.evaluate(SEEK).catch(e => String(e))); }
  }
}
if (pages.length) {      // (the real page: its frames are held back while one of its moments is drawn all the ways)
  const real = await browser.newPage(); await page.close(); await real.setViewport({ width: 844, height: 390, deviceScaleFactor: +(process.env.DPR ?? 2), isMobile: true, hasTouch: true }); real.on('pageerror', e => console.log('page error', String(e).slice(0, 300)));
  await real.evaluateOnNewDocument(() => { const next = window.requestAnimationFrame.bind(window), kept = []; window.requestAnimationFrame = f => (window.__stop ? (kept.push(f), 0) : next(f)); window.__go = on => { window.__stop = !on; if (on) for (const f of kept.splice(0)) next(f); }; localStorage.setItem('sft-school', 'done'); localStorage.setItem('sft-flown', '1'); localStorage.setItem('sft-missions', JSON.stringify(Object.fromEntries(['last-light', 'harrow-watch', 'wasp-season', 'salt-road', 'midnight-hold', 'cold-morning'].map(id => [id, { cleared: true, rank: 'A', score: 6000, time: 200 }])))); });
  await real.goto(`http://localhost:${server.address().port}/index.html?menus=1&nosw=1&nowarm=1&gov=0&light=full`, { waitUntil: 'domcontentloaded' }); await real.waitForFunction(`document.body.classList.contains("ready") && ${pages.includes('table') ? 'window.__game?.table' : 'window.__game'}`, { timeout: 250000 }); await real.evaluate(INSTALL); console.log('page ready', ((Date.now() - t0) / 1000).toFixed(0), 's');
  const frames = n => real.evaluate(n => new Promise(r => { let k = 0; const f = () => (++k > n ? r() : requestAnimationFrame(f)); f(); }), n);
  for (const n of pages) {
    await real.evaluate(async n => {
      const G = window.__game, H = G.hangar;
      if (n === 'own' || n === 'choose') { document.getElementById('front')?.click?.(); await H.works.fetchHall(); if (n === 'own') H.open({ snap: true, tab: 'jets' }); else { if (H.isOpen) H.close({ snap: true }); G.menus.pick({ name: 'Cold morning', say: 'Stonewake', launch: 'Launch', go() {}, back() {} }); } }
      if (n === 'table') { if (H.isOpen) H.close({ snap: true }); G.missions.brief('cold-morning'); }
    }, n);
    if (n === 'table') { await real.waitForFunction('window.__game.table.on', { timeout: 40000 }); await real.evaluate(async () => { const T = window.__game.table; await new Promise(r => requestAnimationFrame(r)); for (let k = 0; k < 400 && !T.ground.ready; k++) T.ground.work(20); for (let i = 0; i < 180; i++) { T.measure(); T.step(0.05); T.aim(); T.label(0.05); } }); }
    await frames(n === 'table' ? 6 : 16); await real.evaluate(() => window.__go(false)); await new Promise(r => setTimeout(r, 300));
    for (const way of ALL.slice(1)) {
      const got = await real.evaluate((way, table) => { window.__way(way === 'again' ? 'full' : way); window.__read = way === 'full'; const G = window.__game; for (let i = 0; i < 2; i++) if (table) G.table.draw(0); else G.draw(); return document.querySelector('#view').toDataURL('image/png'); }, way, n === 'table').catch(e => String(e));
      if (!got.startsWith('data:')) { console.log(n, way, got.slice(0, 300)); continue; } fs.writeFileSync(`${out}/${n}-${way}.png`, Buffer.from(got.split(',')[1], 'base64')); if (way === 'full') console.log(n.padEnd(10), await real.evaluate(() => window.__held), ((Date.now() - t0) / 1000).toFixed(0), 's');
    }
    await real.evaluate(() => { window.__way('full'); window.__go(true); }); names.push(n);
  }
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
    for way in ('again', 'near', 'cut', 'bare', 'coarse', 'eight'):
        f = f'{out}/{n}-{way}.png'
        if not os.path.exists(f): continue
        d = L(n + '-' + way) - A; b = np.abs(low(d, 24)); m = d.mean((0, 1)); s = np.abs(low(d, 8))
        print(f"{n:7} {way:6} mean {np.abs(d).mean():.3f}  whole picture red {m[0]:+.2f} green {m[1]:+.2f} blue {m[2]:+.2f}  worst 24x24 {b.max():.2f}  8x8: a hundredth over {np.percentile(s.max(2), 99):.2f}, worst {s.max():.2f}  over 6: {(np.abs(d).max(2) > 6).mean() * 100:.2f} %")
`, out, ...names], { encoding: 'utf8' }); console.log(r.stdout + r.stderr.slice(-800)); process.exit(0);
