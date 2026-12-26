// The Nightwharf on the real page: free flight with ?fortress=1 sends it first, it is drawn near and far, a friend beside the
// jet gets its close-up shape, the core opens, the ship falls and is gone, with no errors from the page.
//   flock -w 300 /tmp/chrome.lock node tools/fortresstest.chrome.mjs [folder for pictures]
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
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&q=smooth&fortress=1&takeoff=0`, { waitUntil: 'load' });
  await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 240000 });
  const until = async (what, ms = 40000) => { try { await page.waitForFunction(what, { timeout: ms, polling: 100 }); return true; } catch { return false; } };
  const picture = async name => { if (shots) await page.screenshot({ path: path.join(shots, name + '.png') }); };
  await page.evaluate(async () => { const { on } = await import('/src/game.js'); window.__news = []; for (const n of ['fortress', 'fortress:part', 'fortress:phase', 'fortress:down']) on(n, a => window.__news.push(n === 'fortress:phase' ? a.phase : n)); document.querySelector('#fly').click(); });
  await until('window.__game.started');
  await page.evaluate(() => { const c = window.__game.combat; c.waveTimer = 0.01; });
  check('the first wave is the Nightwharf', await until('window.__game.combat.fortress.up'));
  await until('window.__game.combat.fortress.look.simple[0].visible');
  check('far off it is two draw calls', await page.evaluate(() => { const F = window.__game.combat.fortress; return F.meshes.filter(m => m.visible).length === 2 && F.near === false; }));
  // bring it close, ahead and a little to the right, flying the jet's way; and a friend alongside
  await page.evaluate(() => { const g = window.__game, c = g.combat, F = c.fortress, P = c.player; P.invuln = 1e9; F.route = []; F.heading = g.flight.heading; F.arrived = true; F.pos.copy(P.pos).addScaledVector(g.flight.forward, 620); F.pos.x += 60; F.pos.y -= 60; F.height = F.pos.y; F.speed = F.top = 200; c.spawnFriends(1, { aircraft: 'tb12', distance: 70, bearing: 40 }); });
  check('close by it is drawn in full, in eight draw calls at most', await until('window.__game.combat.fortress.near === true') && await page.evaluate(() => window.__game.combat.fortress.meshes.filter(m => m.visible).length <= 8), String(await page.evaluate(() => window.__game.combat.fortress.meshes.filter(m => m.visible).length)));
  check('its six engines burn with the shared plume', await until('window.__game.combat.plume?.mesh.count >= 6'), String(await page.evaluate(() => window.__game.combat.plume?.mesh.count)));
  await picture('fortress-near');
  check('the friend alongside gets its close-up shape', await until('Object.values(window.__game.combat.friendMids.kinds).some(k => k?.mesh?.count === 1)'));
  await page.evaluate(() => { const c = window.__game.combat; for (const i of [2, 3, 6, 7, 9, 10, 11, 0, 8]) if (c.fortress.slots[i].alive) c._hitEnemy(c.fortress.slots[i], 9999); });
  check('enough shot away: the core opens', await until('window.__game.combat.fortress.phase === "open" && window.__game.combat.fortress.open > 0.7'));
  await picture('fortress-open');
  await page.evaluate(() => { const c = window.__game.combat; c._hitEnemy(c.fortress.slots[16], 9999); });
  await until('window.__game.combat.fortress.fallT > 5', 30000); await picture('fortress-fall');
  await page.evaluate(() => { window.__game.combat.fortress.fallT = 19; });
  check('it falls, is gone, and nothing of it is drawn', await until('window.__game.combat.fortress.phase === "none"') && await until('window.__game.combat.fortress.meshes.every(m => !m.visible)'));
  const news = await page.evaluate(() => window.__news);
  check('the news went out in order', news[0] === 'fortress' && news.indexOf('armoured') < news.indexOf('open') && news.indexOf('open') < news.indexOf('falling') && news.at(-1) === 'fortress:down', news.join(' '));
  // round 10: the three big shapes near by (flown here as bombers, so this holds whatever the fight makes of their kinds), a
  // transport among the friends, and a fighter in a turn with its ailerons over
  await page.evaluate(() => {
    const g = window.__game, c = g.combat, P = c.player, f = g.flight.forward; c.setEnabled(false);
    const E = [...c.spawn(2, { kind: 'heavy' }), ...c.spawn(1, { kind: 'fighter' })]; E[0].kind = 'jammer'; E[1].kind = 'gunship';
    const [t] = c.spawnFriends(1, { aircraft: 'transport', distance: 120, bearing: 20 });
    window.__put = () => { [...E, t].forEach((e, i) => { e.pos.copy(P.pos).addScaledVector(f, 95 + i * 12).addScaledVector(g.flight.right, [-38, 2, 26, 44][i]); e.pos.y += [6, -14, 10, -2][i]; }); };
    window.__foes = E; window.__t = t; window.__put(); window.__timer = setInterval(window.__put, 15);
  });
  const M = k => `(window.__game.combat.foeMesh.${k}.close.count === 1)`;
  check('the jammer and the gunship are drawn close up, and the transport in the friends\' colours', await until(`${M('jammer')} && ${M('gunship')} && window.__game.combat.friendMids.kinds.transport?.mesh?.count === 1`));
  await picture('big-ones');
  check('an enemy\'s surfaces are moving', await until('window.__foes[2].sway && Math.abs(window.__foes[2].sway.roll) + Math.abs(window.__foes[2].sway.pull) > 0.02', 15000));
  await page.evaluate(() => clearInterval(window.__timer));
  check('no errors from the page', errors === 0, `${errors}`);
} finally { await browser.close(); server.close(); }
console.log(fails ? `${fails} checks FAILED` : 'fortress on the page: all passed');
process.exit(fails ? 1 : 0);
