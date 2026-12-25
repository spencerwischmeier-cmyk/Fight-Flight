// The Ironwake and the Underquay on the real page: free flight with ?cruiser=1 sends the ship first, it is drawn near and far, opens,
// goes under; then the hideout stands in the gorge at night and its ship goes up; with no errors from the page.
//   flock -w 300 /tmp/chrome.lock node tools/cruisertest.chrome.mjs [folder for pictures]
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
const root = path.resolve(import.meta.dirname, '..'), threeDir = path.resolve(root, 'node_modules/three/build'), shots = process.argv[2];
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
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&q=smooth&cruiser=1&takeoff=0`, { waitUntil: 'load' });
  await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 240000 });
  const until = async (what, ms = 40000) => { try { await page.waitForFunction(what, { timeout: ms, polling: 100 }); return true; } catch { return false; } };
  const picture = async name => { if (shots) await page.screenshot({ path: path.join(shots, name + '.png') }); };
  await page.evaluate(async () => { const { on } = await import('/src/game.js'); window.__news = []; for (const n of ['cruiser', 'cruiser:part', 'cruiser:phase', 'cruiser:down', 'hideout', 'hideout:gates', 'hideout:down']) on(n, a => window.__news.push(n === 'cruiser:phase' ? a.phase : n)); document.getElementById('fly').click(); });
  await until('window.__game.started');
  await page.evaluate(() => { const c = window.__game.combat; c.player.invuln = 1e9; c.waveTimer = 0.01; });
  check('the first wave is the Ironwake, on the water', await until('window.__game.combat.cruiser.up') && await page.evaluate(() => { const g = window.__game, B = g.combat.cruiser; return (g.scenery?.heightAt?.(B.pos.x, B.pos.z) ?? 0) <= 0 && Math.abs(B.pos.y) < 3 && !g.combat.fortress.busy; }));
  await until('window.__game.combat.cruiser.look.simple.visible');
  check('far off it is five draw calls at most', await page.evaluate(() => window.__game.combat.cruiser.meshes.filter(m => m.visible).length <= 5), String(await page.evaluate(() => window.__game.combat.cruiser.meshes.filter(m => m.visible).length)));
  // the jet low over the water beside it, held there
  await page.evaluate(() => { const g = window.__game, B = g.combat.cruiser, f = g.flight; window.__put = () => { f.pos.set(B.pos.x + 420, 90, B.pos.z + 330); f.heading = Math.atan2(420, 330) + 0.35; f.pitch = 0; f.bank = 0; f._sync(); }; window.__put(); window.__timer = setInterval(window.__put, 15); });
  check('close by it is drawn in full, in seven draw calls at most', await until('window.__game.combat.cruiser.near && window.__game.combat.cruiser.look.hull.visible') && await page.evaluate(() => window.__game.combat.cruiser.meshes.filter(m => m.visible).length <= 7), String(await page.evaluate(() => window.__game.combat.cruiser.meshes.filter(m => m.visible).length)));
  await picture('cruiser-near');
  await page.evaluate(() => { const c = window.__game.combat; for (const i of [0, 1, 3, 5, 6]) c._hitEnemy(c.cruiser.slots[i], 9999); });
  check('enough shot away: the magazine opens', await until('window.__game.combat.cruiser.phase === "open"'));
  await page.evaluate(() => { const c = window.__game.combat; c._hitEnemy(c.cruiser.slots[7], 9999); c.cruiser.fallT = 13; });
  await until('window.__game.combat.cruiser.fallT > 14.5', 30000); await picture('cruiser-fall');
  await page.evaluate(() => { window.__game.combat.cruiser.fallT = 23.8; });
  check('it goes under, and nothing of it is drawn', await until('window.__game.combat.cruiser.phase === "none"') && await until('window.__game.combat.cruiser.meshes.every(m => !m.visible)'));
  // the gorge, at night
  await page.evaluate(() => { clearInterval(window.__timer); const g = window.__game, c = g.combat, G = g.scenery.gorge, f = g.flight, L = G.arms[0].line; c.setEnabled(false); g.scenery.setSky('night'); const p = L[15], q = L[L.length - 1]; window.__put = () => { f.pos.set(p.x, 95, p.z); f.heading = Math.atan2(p.x - q.x, p.z - q.z) + 0.08; f.pitch = 0; f.bank = 0; f._sync(); }; window.__put(); c.player.pos.copy(f.pos); c.player.invuln = 1e9; window.__sent = c.spawnHideout({ gates: 'open' }); window.__timer = setInterval(window.__put, 15); });
  check('the hideout stands in the gorge: eleven sites', await page.evaluate(() => window.__sent?.sites.length === 11));
  check('it is drawn, in seven calls at most', await until('window.__game.combat.hideout.look.dock.visible && window.__game.combat.hideout.look.nest.visible') && await page.evaluate(() => window.__game.combat.hideout.meshes.filter(m => m.visible).length <= 7), String(await page.evaluate(() => window.__game.combat.hideout.meshes.filter(m => m.visible).length)));
  await until('window.__game.combat.hideout.gate === 1'); await picture('hideout');
  await page.evaluate(() => { const c = window.__game.combat; c._hitEnemy(c.hideout.ship, 9999); });
  check('its ship goes up', await until('window.__game.combat.hideout.torn')); await page.evaluate(() => clearInterval(window.__timer));
  const news = await page.evaluate(() => window.__news);
  check('the news went out in order', ['cruiser', 'armoured', 'cruiser:part', 'open', 'falling', 'cruiser:down', 'hideout', 'hideout:down'].every((n, i, all) => news.indexOf(n) >= 0 && (!i || news.indexOf(all[i - 1]) < news.indexOf(n))), [...new Set(news)].join(' '));
  check('no errors from the page', errors === 0, `${errors}`);
} finally { await browser.close(); server.close(); }
console.log(fails ? `${fails} checks FAILED` : 'cruiser and hideout on the page: all passed');
process.exit(fails ? 1 : 0);
