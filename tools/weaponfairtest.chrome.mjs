// A missile at the player in the real game (round 9): the real page, Fly pressed, the game's own loop run by hand.
// A jet is put behind and left to lock on and fire three times: the player breaks across the first with the keyboard,
// drops a flare for the second with the button on the screen, and does nothing about the third. Pictures of each step.
//   flock -w 300 /tmp/chrome.lock node tools/weaponfairtest.chrome.mjs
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
await page.evaluate(async () => {
  const G = await import('/src/game.js'), g = window.__game, log = window.__log = [];
  for (const n of ['threat', 'launch', 'evaded', 'hit', 'flare', 'flareBack', 'down']) G.on(n, (a, b) => log.push([+g.time.toFixed(1), n, n === 'threat' ? (a ? a.kind : null) : n === 'launch' ? !!a?.mine : a ?? '', typeof b === 'object' ? '' : b ?? '']));
  window.__state = () => { const c = g.combat, P = c.player, m = c.missiles.find(x => x.alive && x.target?.isPlayer); return { t: +g.time.toFixed(1), threat: c.threat ? +c.threat.t.toFixed(1) : null, inbound: c.inbound, m: m ? [Math.round(m.pos.distanceTo(P.pos)), +m.eta.toFixed(1), +m.slip.toFixed(2)] : null, damage: P.damage, flares: P.flares, lesson: { ...g.arsenal.lesson } }; };
  // a fighter on the player's tail, ready to fire
  window.__foe = () => { const c = g.combat, f = g.flight; for (const e of c.enemies) if (e.alive && !e.ship) c.remove(e); c.waveTimer = 600; f.levelOut(); f.pos.y = 2600; const [e] = c.spawn(1, { kind: 'fighter', hold: 0 }); e.pos.copy(f.pos).addScaledVector(f.forward, -1700).addScaledVector(f.right, 500); e.fwd.subVectors(f.pos, e.pos).normalize(); e.cooldown = 0; };
});
const shot = async name => { await page.screenshot({ path: `shots/fair-${name}.png` }); };
const state = () => page.evaluate('window.__state()'), step = (n, draw = 0, ms = 33) => page.evaluate(`window.__step(${n}, ${ms}, ${draw})`);
const tap = async sel => { const q = await (await page.$(sel)).boundingBox(); await page.touchscreen.tap(q.x + q.width / 2, q.y + q.height / 2); await new Promise(r => setTimeout(r, 120)); };
const until = async (js, most = 400) => { for (let i = 0; i < most; i++) { await step(1); if (await page.evaluate(js)) return true; } return false; };

await tap('#fly');
await page.evaluate('window.__game.combat.waveTimer = 600'); await step(60);
await page.evaluate('window.__foe()');
check(await until('window.__game.combat.threat && window.__game.combat.threat.t > 1'), 'a jet behind locks on, and says so');
await until('Math.sin(window.__game.combat.now * 23) > 0', 20); await step(1, 1); await shot('a-locked');
check(await until('window.__game.combat.inbound > 0'), 'then it launches');
await until('Math.sin(window.__game.combat.now * 17) > 0.2 && window.__game.combat.missiles.some(m => m.alive && m.target?.isPlayer && m.lit && m.eta < 3)', 200); await step(1, 1); await shot('b-missile');
console.log('missile', JSON.stringify(await state()));
await page.keyboard.down('ArrowRight'); await step(36); await step(1, 1); await shot('c-break');
check(await until('window.__game.combat.inbound === 0', 160), 'the break beats it'); await page.keyboard.up('ArrowRight');
let s = await state(); console.log('after the break', JSON.stringify(s)); check(s.damage === 0 && s.lesson.beaten === 1, `no harm done, and the lesson counts it (${s.damage}%, ${s.lesson.beaten})`);
await step(60); await page.evaluate('window.__foe()');
await until('window.__game.combat.missiles.some(m => m.alive && m.target?.isPlayer && m.eta < 2.6)', 500);
await tap('#flare'); await step(12); await step(1, 1); await shot('d-flare');
await until('window.__game.combat.inbound === 0', 160);
s = await state(); console.log('after the flare', JSON.stringify(s)); check(s.damage === 0 && s.flares === 2, `the flare beats it (${s.damage}%, ${s.flares} flares left)`);
await step(60); await page.evaluate('window.__foe()');
check(await until('window.__game.combat.player.damage > 0', 600), 'doing nothing is hit'); await step(1, 1); await shot('e-hit');
s = await state(); console.log('after the hit', JSON.stringify(s)); check(s.lesson.line !== '' && !s.lesson.now, 'by then the lesson is over: two were evaded');
console.log('plumes', await page.evaluate('!!window.__game.combat.plume'));
console.log('log', JSON.stringify(await page.evaluate('window.__log')));
check(errors === 0, `no page errors (${errors})`);
console.log(`${fails ? 'FAILED' : 'ok'}: ${fails} failed, ${took()}`);
await browser.close(); server.close();
process.exit(fails ? 1 : 0);
