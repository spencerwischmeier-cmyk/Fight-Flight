// The four-byte picture (lightFormat in src/textures.js) on the real page, forced on, through everything that changes what is drawn into or what is made of it: a flight, the phone turned upright and back, the governor's
// smallest and finest sizes, the seat, the kill camera, photo mode with its shutter (sideways and upright), the replay, the title. The same moments with eight bytes and with four, side by side; and at every one that the picture
// drawn into is of the kind it should be and as big as it should be. (Here four bytes are rounded down at every layer, which a phone that is let have them does not do: up to 1 of 255 darker. What is looked for is anything broken.)
//   [DPR=2] shot.sh 290 node tools/lighttrips.chrome.mjs [folder]          shots/lighttrips.jpg
import puppeteer from 'puppeteer-core'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { spawnSync } from 'child_process';
const root = path.resolve(process.argv[2] ?? path.resolve(import.meta.dirname, '..')), out = 'shots/lighttrips', dpr = +(process.env.DPR ?? 2), t0 = Date.now(), said = (...a) => console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s`, ...a); fs.mkdirSync(out, { recursive: true });
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.css': 'text/css' }, sleep = ms => new Promise(r => setTimeout(r, ms));
const server = http.createServer((q, res) => { const f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); res.end(d); }); }); await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--mute-audio'], protocolTimeout: 240000 }); let bad = 0; const names = [];
for (const light of ['full', 'small']) {
  const page = await browser.newPage(), size = (w, h) => page.setViewport({ width: w, height: h, deviceScaleFactor: dpr, isMobile: true, hasTouch: true }); await size(844, 390); page.on('pageerror', e => { bad++; console.log('page error', String(e).slice(0, 300)); }); page.on('console', m => { if (/error|warn/.test(m.type()) && !/404|Failed to load/.test(m.text())) console.log(light, m.type(), m.text().slice(0, 200)); });
  await page.evaluateOnNewDocument(() => { let s = 7; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; const next = window.requestAnimationFrame.bind(window), kept = []; window.requestAnimationFrame = f => (window.__stop ? (kept.push(f), 0) : next(f)); window.__go = on => { window.__stop = !on; if (on) for (const f of kept.splice(0)) next(f); }; localStorage.setItem('sft-school', 'done'); localStorage.setItem('sft-flown', '1'); });
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&calls=0&nowarm=1&gov=0&light=${light}`, { waitUntil: 'load' }); await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 200000 }); said(light, 'up');
  // one moment: the picture's size put right, some frames drawn by hand with the clock standing, and what it was drawn into
  const pic = async (name, n = 10) => {
    const got = await page.evaluate((n, small) => { const G = window.__game, w = G.world, t = w.hdr; for (let i = 0; i < n; i++) G.draw(); const c = document.querySelector('#view'); return { ok: !!w.light === small && !!w.shake === small && w.hdr.texture.type === (small ? 35899 : 1016) && w.hdr.width === c.width && w.hdr.height === c.height, size: `${c.width} x ${c.height}`, url: c.toDataURL('image/png'), same: t === w.hdr }; }, n, light === 'small').catch(e => ({ ok: false, size: String(e).slice(0, 200) }));
    if (!got.ok) bad++; said(got.ok ? 'PASS' : 'FAIL', light, name, got.size); if (got.url) { fs.writeFileSync(`${out}/${name}-${light}.png`, Buffer.from(got.url.split(',')[1], 'base64')); if (!names.includes(name)) names.push(name); } };
  const turn = async (w, h) => { await size(w, h); await page.evaluate(() => { window.__go(true); return new Promise(r => { let k = 0; const f = () => (++k > 3 ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }); }); await page.evaluate(() => window.__go(false)); };
  await page.evaluate(() => window.__go(false)); await pic('title');
  await page.evaluate(async () => { const { emit } = await import('./src/game.js'), G = window.__game; G.begin(); G.flight.pos.y = 1500; G.flight.levelOut?.();
    window.fly = (secs, done) => { const f = G.flight, C = G.combat, inp = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false }; for (let t = 0; t < secs && G.started && !done?.(); t += 1 / 60) { C.player.damage = 0; f.update(1 / 60, inp); if (f.shift.lengthSq() > 0) C.shift(f.shift); C.update(1 / 60, inp, C.now + 1 / 60); emit('tick', 1 / 60, inp, C.now); } }; window.fly(12); });
  await turn(844, 390); await pic('flight'); await turn(390, 844); await pic('upright'); await turn(844, 390); await pic('turned-back');
  for (const [name, k] of [['smallest', 0.6], ['finest', 1.12]]) { await page.evaluate(k => { const G = window.__game, w = G.world, W = Math.round(w.width * k), H = Math.round(w.height * k); window.__was = [w.width, w.height]; const c = document.querySelector('#view'); G.jet.renderer.setSize(W, H, false); w.resize(W, H); G.post.resize(W, H); }, k); await pic(name); await page.evaluate(() => { const G = window.__game, [W, H] = window.__was; G.jet.renderer.setSize(W, H, false); G.world.resize(W, H); G.post.resize(W, H); }); }
  await page.evaluate(() => { const G = window.__game, C = G.combat, f = G.flight; C.setEnabled(false); G.killcam.wanted = true; f.pos.y = 2200; f.levelOut(); const [e] = C.spawn(1, { kind: 'ace', hold: 999 }); e.pos.copy(f.pos).addScaledVector(f.forward, 2200); e.fwd.copy(f.forward); e.vel.copy(e.fwd).multiplyScalar(e.speed); e.hp = 30; e.k = { ...e.k, spoof: 0, evade: false }; C._launch(f.pos.clone().addScaledVector(f.forward, 12), f.forward, 400, e, true); window.fly(6, () => G.killcam.on); window.__cam = G.killcam.on; });
  await turn(844, 390); said('kill camera on:', await page.evaluate(() => window.__cam)); await pic('killcam'); await page.evaluate(() => window.fly(4, () => !window.__game.killcam.on));
  await page.evaluate(() => { const G = window.__game; G.setPaused(true); document.getElementById('photo-open').click(); }); await turn(844, 390); await pic('photo');
  said('the shutter:', await page.evaluate(async () => { let file = null; navigator.canShare = d => !!d.files; navigator.share = async d => { file = d.files[0]; }; const came = await window.__game.photo.shoot(); if (!file) return came; const b = await createImageBitmap(file), c = new OffscreenCanvas(32, 32), g = c.getContext('2d'); g.drawImage(b, 0, 0, 32, 32); const p = g.getImageData(0, 0, 32, 32).data; let lo = 255, hi = 0; for (let i = 0; i < p.length; i += 4) { lo = Math.min(lo, p[i]); hi = Math.max(hi, p[i]); } return `${came} ${b.width} x ${b.height}, from ${lo} to ${hi}`; }));
  await turn(390, 844); await pic('photo-upright'); await turn(844, 390);
  await page.evaluate(() => { document.getElementById('photo-back').click(); const G = window.__game; G.setPaused(false); window.fly(8); G.end(); }); await turn(844, 390); said('replay:', await page.evaluate(() => { document.getElementById('so-replay')?.click(); const R = window.__game.replay; return R.on; })); await turn(844, 390); await pic('replay');
  await page.close();
}
await browser.close(); server.close();
const r = spawnSync('python3', ['-c', `
import sys, numpy as np
from PIL import Image, ImageDraw
out = sys.argv[1]; rows = []
for n in sys.argv[2:]:
    try: A, B = (Image.open(f'{out}/{n}-{k}.png').convert('RGB') for k in ('full', 'small'))
    except OSError: continue
    if A.size != B.size: print(n, 'other size', A.size, B.size); continue
    a, b = (np.asarray(q).astype(np.float32) for q in (A, B)); d = b - a; print(f'{n:14s} mean {np.abs(d).mean():.2f}   red {d[..., 0].mean():+.2f} green {d[..., 1].mean():+.2f} blue {d[..., 2].mean():+.2f}   over 6: {(np.abs(d).max(2) > 6).mean() * 100:.2f} %')
    h = 420; w = round(A.width * h / A.height); s = Image.new('RGB', (w * 2 + 6, h)); s.paste(A.resize((w, h)), (0, 0)); s.paste(B.resize((w, h)), (w + 6, 0)); ImageDraw.Draw(s).text((6, 4), n + ': eight bytes, four', fill=(255, 255, 255)); rows.append(s)
W = 1830; x = y = tall = 0; at = []
for s in rows:
    if x + s.width > W: x = 0; y += tall + 6; tall = 0
    at.append((s, x, y)); x += s.width + 12; tall = max(tall, s.height)
S = Image.new('RGB', (W, y + tall)); [S.paste(s, (x, y)) for s, x, y in at]; S.save('shots/lighttrips.jpg', quality=88)
`, out, ...names], { encoding: 'utf8' }); console.log(r.stdout + r.stderr.slice(-600)); console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
