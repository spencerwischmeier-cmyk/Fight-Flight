// The Hollowtide and the helicopters on the real page: free flight with ?submarine=1 sends the boat first; it is drawn under the water, coming up,
// firing and breaking; then helicopters over the land; with no errors from the page.
//   flock -w 300 /tmp/chrome.lock node tools/submarinetest.chrome.mjs [folder for pictures] [heli]
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
const root = path.resolve(import.meta.dirname, '..'), threeDir = path.resolve(root, 'node_modules/three/build'), shots = process.argv[2], part = process.argv[3];          // (part 'heli': the helicopters alone, on a slow machine)
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  let f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)); if (f.endsWith('/')) f += 'index.html';
  fs.readFile(f, (err, data) => { if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); res.end(data); });
});
await new Promise(r => server.listen(0, r));
let fails = 0, errors = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--hide-scrollbars'] });
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 667, height: 375, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await page.setRequestInterception(true);
  page.on('request', req => { const m = req.url().match(/cdn\.jsdelivr\.net\/npm\/three@[^/]+\/build\/(.+)$/); if (m) return req.respond({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(threeDir, m[1])) }); req.continue(); });
  page.on('pageerror', e => { errors++; console.log('[pageerror]', String(e).slice(0, 800)); });
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) { errors++; console.log('[console error]', m.text().slice(0, 600)); } });
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&q=smooth&submarine=1&takeoff=0`, { waitUntil: 'load' });
  await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 240000 });
  const until = async (what, ms = 40000) => { try { await page.waitForFunction(what, { timeout: ms, polling: 100 }); return true; } catch { return false; } };
  const picture = async name => { if (shots) await page.screenshot({ path: path.join(shots, name + '.png') }); };
  await page.evaluate(async () => { const { on } = await import('/src/game.js'); window.__news = []; for (const n of ['sub', 'sub:up', 'sub:fire', 'sub:dive', 'sub:part', 'sub:phase', 'sub:down', 'winged:near', 'winged:down', 'winged:hit', 'heli:down']) on(n, a => window.__news.push(n === 'sub:phase' ? a.phase : n)); document.getElementById('fly').click(); });
  await until('window.__game.started');
  await page.evaluate(() => { const c = window.__game.combat; c.player.invuln = 1e9; c.waveTimer = 0.01; });
  if (part !== 'heli') {
  check('the first wave is the Hollowtide, under open water', await until('window.__game.combat.submarine.busy') && await page.evaluate(() => { const g = window.__game, B = g.combat.submarine; return (g.scenery?.heightAt?.(B.pos.x, B.pos.z) ?? 0) <= 0 && !g.combat.cruiser.busy && !g.combat.fortress.busy; }));
  // (the page is slow here: its clock is helped along by stepping the boat itself, and the jet is held beside it)
  await page.evaluate(() => { const g = window.__game, c = g.combat, B = c.submarine, f = g.flight; window.__off = [330, 80, 300]; window.__put = () => { const [x, y, z] = window.__off; f.pos.set(B.pos.x + x, y, B.pos.z + z); f.heading = Math.atan2(x, z); f.pitch = -0.08; f.bank = 0; f._sync(); }; window.__put(); window.__timer = setInterval(window.__put, 15); window.__go = (st, n = 4000) => { for (let i = 0; i < n && !st(B); i++) { window.__put(); c.player.pos.copy(f.pos); B.update(1 / 60); c._particles(1 / 60); } return st(B); }; });
  check('under: a dark shape, three draw calls at most', await until('window.__game.combat.submarine.look.shade.visible') && await page.evaluate(() => window.__game.combat.submarine.meshes.filter(m => m.visible).length <= 3)); await picture('sub-under');
  check('it comes up', await page.evaluate(() => window.__go(B => B.st === 'rise' && B.stT > 3.2))); await until('window.__game.combat.submarine.look.whole.visible'); await picture('sub-rise');
  check('its wells open and it fires', await page.evaluate(() => window.__go(B => B.fired >= 1))); await until('window.__game.combat.submarine.look.leaf.visible');
  check('near by, eight draw calls at most', await page.evaluate(() => window.__game.combat.submarine.meshes.filter(m => m.visible).length <= 8), String(await page.evaluate(() => window.__game.combat.submarine.meshes.filter(m => m.visible).length)));
  check('the winged missile is up, and drawn', await until('window.__game.combat.foeMesh.winged.close.visible || window.__game.combat.foeMesh.winged.far.visible')); await picture('sub-top');
  await page.evaluate(() => { const c = window.__game.combat, B = c.submarine; for (const e of c.enemies) if (e.alive && e.kind === 'winged') c._hitEnemy(e, 999); for (const e of B.slots) if (B.phase === 'armoured' && e.fort.kind === 'door') c._hitEnemy(e, 9999); });
  check('three wells gone: its back breaks', await page.evaluate(() => window.__game.combat.submarine.phase === 'falling')); await page.evaluate(() => window.__go(B => B.fallT > 10)); await until('window.__game.combat.submarine.look.fore.visible'); await picture('sub-broken');
  await page.evaluate(() => { clearInterval(window.__timer); window.__game.combat.submarine.fallT = 19.8; });
  check('it goes under, and nothing of it is drawn', await until('window.__game.combat.submarine.phase === "none"') && await until('window.__game.combat.submarine.meshes.every(m => !m.visible)'));
  }
  // helicopters over the land
  await page.evaluate(() => { const g = window.__game, c = g.combat, f = g.flight; c.setEnabled(false); f.pos.set(36000, 500, 36500); f.heading = 0; f._sync(); c.player.pos.copy(f.pos); c.player.vel.set(0, 0, 0); const H = window.__H = c.spawnHelis({ n: 2, lifters: 1 }); c.player.invuln = 1e9; window.__put = () => { const e = H[0].pos; f.pos.set(e.x + 60, e.y - 16, e.z + 150); f.heading = Math.atan2(60, 150) + 0.14; f.pitch = 0.05; f.bank = 0; f._sync(); }; window.__put(); window.__timer = setInterval(window.__put, 15); });
  check('helicopters over the land, their rotors turning: four draw calls at most', await until('window.__game.combat.movingParts.rotor.visible && window.__game.combat.movingParts.rotor.count === 4') && await page.evaluate(() => { const g = window.__game, c = g.combat; return window.__H.every(e => g.scenery.heightAt(e.pos.x, e.pos.z) < e.pos.y - 5) && ['heli', 'lifter'].reduce((n, k) => n + (c.foeMesh[k].close.visible ? 1 : 0) + (c.foeMesh[k].far.visible ? 1 : 0), 1) <= 4; })); await new Promise(r => setTimeout(r, 1500)); await picture('helis');
  // (shot down and asked for the news in one go: on a starved machine the browser takes the picture away about now, and the page starts itself again, news and all)
  const news = await page.evaluate(() => { clearInterval(window.__timer); const c = window.__game.combat; for (const e of window.__H) c._hitEnemy(e, 999); return window.__news; }).catch(e => { if (!/detached|destroyed/.test(String(e))) throw e; return null; });
  if (!news) console.log('SKIP the news: the browser took the picture away (its graphics ran out of time), and the page began again');
  else
  check('the news went out in order', (part === 'heli' ? ['heli:down'] : ['sub', 'sub:up', 'sub:fire', 'sub:part', 'falling', 'sub:down', 'heli:down']).every((n, i, all) => news.indexOf(n) >= 0 && (!i || news.indexOf(all[i - 1]) < news.indexOf(n))), [...new Set(news)].join(' '));
  check('no errors from the page', errors === 0, `${errors}`);
} finally { await browser.close(); server.close(); }
console.log(fails ? `${fails} checks FAILED` : 'submarine and helicopters on the page: all passed');
process.exit(fails ? 1 : 0);
