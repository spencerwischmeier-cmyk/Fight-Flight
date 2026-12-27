// Round ten's enemies and weapons in the real game: the real page, Fly pressed, the game's own loop run by hand. Wave six
// (four fighters and a jammer), the target control to the jammer, the beam on it, the bomb on a ship, a gunship close by.
//   flock -w 300 /tmp/chrome.lock node tools/weaponnewtest.chrome.mjs
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
fs.mkdirSync('shots', { recursive: true });
const root = path.resolve(import.meta.dirname, '..'), threeDir = path.resolve(import.meta.dirname, '../node_modules/three/build');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  const f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  fs.readFile(f, (err, data) => { if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); res.end(data); });
});
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--hide-scrollbars', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage();
await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
await page.setRequestInterception(true);
page.on('request', req => {
  const m = req.url().match(/cdn\.jsdelivr\.net\/npm\/three@[^/]+\/build\/(.+)$/);
  if (m) return req.respond({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(threeDir, m[1])) });
  req.continue();
});
let errors = 0, fails = 0;
page.on('pageerror', err => { errors++; console.log('[pageerror]', String(err).slice(0, 600)); });
page.on('console', msg => { if (msg.type() === 'error' && !/GPU stall|Automatic fallback|404|Failed to load resource/.test(msg.text())) console.log('[page]', msg.text().slice(0, 300)); });
const check = (ok, text) => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'} ${text}`); };
const t0 = Date.now(), took = () => `${((Date.now() - t0) / 1000).toFixed(0)}s`;

// The page's frames are ours to call: until the game is ready they run on a timer as usual, then only when asked.
await page.evaluateOnNewDocument(() => {
  const q = [];
  window.requestAnimationFrame = cb => { q.push(cb); return q.length; };
  window.cancelAnimationFrame = () => {};
  const pump = now => { for (const cb of q.splice(0)) cb(now); };
  setInterval(() => { if (!window.__manual) pump(performance.now()); }, 16);
  // n frames of ms each; only the last `draw` of them are drawn (the rest are worked out and thrown away)
  window.__step = (n, ms = 50, draw = 1) => {
    const R = window.__game.renderer, render = R.render;
    window.__manual = true;
    window.__now = window.__now || performance.now();
    for (let i = 0; i < n; i++) {
      R.render = i >= n - draw ? render : () => {};
      window.__now += ms;
      try { pump(window.__now); } finally { R.render = render; }
    }
  };
});
await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&calls=0&q=smooth&sites=0`, { waitUntil: 'load' });
await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 240000 });
console.log('ready', took());
const step = (n, draw = 0, ms = 33) => page.evaluate(`window.__step(${n}, ${ms}, ${draw})`), ask = js => page.evaluate(js);
const shot = name => page.screenshot({ path: `shots/new-${name}.png` });
const tap = async sel => { const q = await (await page.$(sel)).boundingBox(); await page.touchscreen.tap(q.x + q.width / 2, q.y + q.height / 2); await new Promise(r => setTimeout(r, 120)); };
await ask(`window.__at = (x, y, z) => { const f = window.__game.flight; return f.pos.clone().addScaledVector(f.right, x).addScaledVector(f.up, y).addScaledVector(f.forward, z); }`);
await tap('#fly');
await ask(`{ const c = window.__game.combat; window.__game.flight.pos.y = 2600; c.wave = 5; c.waveTimer = 0.05; }`); await step(8);
check(await ask(`window.__game.combat.wave === 6 && !!window.__game.combat.jammer && window.__game.combat.enemies.filter(e => e.alive && e.jammed).length === 4`), 'wave six is four fighters hidden by a jammer');
// the sky held still for the picture: the others at 3 km, the jammer at 4.5
await ask(`{ const c = window.__game.combat, F = c.enemies.filter(e => e.alive && e.jammed); window.__hold = () => { F.forEach((e, i) => { if (e.alive) e.pos.copy(window.__at(-300 + i * 200, 60 - i * 40, 2900)); }); if (c.jammer) c.jammer.pos.copy(window.__at(350, 260, 4500)); c.player.damage = 0; }; c.target = F[1]; window.__J = c.jammer; }`);
for (let i = 0; i < 30; i++) { await ask('window.__hold()'); await step(1); }
await ask('window.__hold()'); await step(1, 1); await shot('a-jammer');
check(await ask('window.__game.combat.targetJammed && !window.__game.combat.locked'), 'the chosen fighter cannot be locked');
await tap('#target'); await step(2);
check(await ask('window.__game.combat.target === window.__J'), 'the Target button goes to the jammer');
// the beam, by the fire button
await ask(`window.__game.arsenal.select('noonfire'); window.__game.combat.setWeapon('special'); window.__game.combat.sp.ready = 0; window.__J.hp = Math.min(window.__J.hp, 130);`); await step(2);      // (one press takes 150: a whole one needs two)
const near = `if (window.__J.alive) window.__J.pos.copy(window.__at(30, 20, 900)); window.__game.combat.player.damage = 0;`;
await ask(near); await step(1); await tap('#missile');
for (let i = 0; i < 20; i++) { await ask(near); await step(1); }
await ask(near); await step(1, 1); await shot('b-beam');
for (let i = 0; i < 90 && await ask('window.__J.alive || window.__game.combat.beam.left > 0'); i++) { await ask(near); await step(1); }
await step(3);
check(await ask('!window.__J.alive && !window.__game.combat.jammer && window.__game.combat.beam.left === 0'), 'the beam burns through the jammer, and the others can be seen again');
await step(1, 1); await shot('c-after');
// the bomb, on a ship
await ask(`{ const c = window.__game.combat; for (const e of c.enemies) if (e.alive) c.remove(e); c.waveTimer = 900; window.__game.flight.levelOut(); window.__game.arsenal.select('millstone'); c.setWeapon('special'); c.sp.ready = 0; }`); await step(3);
await ask(`{ const c = window.__game.combat, D = c.drop, k = 330; window.__S = c.spawnShips([{ kind: 'cargo', x: D.x + D.dx * k, z: D.z + D.dz * k, heading: 40 }])[0]; }`); await step(4, 1); await shot('d-circle');
const on = await ask('!!window.__S && window.__game.combat.drop.target === window.__S');
check(on, 'the circle finds the ship'); await tap('#missile');
for (let i = 0; i < 45 && await ask('window.__S?.alive'); i++) await step(20);
check(await ask('!window.__S.alive'), 'and the bomb sinks it'); await step(14, 1); await shot('e-sunk');
await ask(`{ const c = window.__game.combat; c.setWeapon('standard'); const [g] = c.spawn(1, { kind: 'gunship' }); window.__G = g; }`);
for (let i = 0; i < 70; i++) { await ask(`window.__G.pos.copy(window.__at(120, -60, 420)); window.__game.combat.player.damage = 0;`); await step(1); }
await step(1, 1); await shot('f-gunship');
check(await ask('window.__game.combat.tracers.items.some(t => t.alive && t.foe)'), 'the gunship fires at a jet above and beside it');
check(errors === 0, `${errors} page errors`);
console.log(fails ? `${fails} checks FAILED` : 'all passed', took());
await browser.close(); server.close(); process.exit(fails ? 1 : 0);
