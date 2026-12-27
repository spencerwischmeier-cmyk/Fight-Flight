// The wingman in the real game (round 6): the real page, Fly pressed, and the game's own loop run by hand, so
// half a minute of flying takes a second (frames that nobody looks at are worked out but not drawn).
//   flock -w 300 /tmp/chrome.lock node tools/weaponwingtest.chrome.mjs [what]
// what: 'wing' (the default: the row, the switch, joining, marks, words, a loss and the return, low over the sea)
// or 'orders' (the order button and both orders). Pictures land in shots/wing-*.png; PASS / FAIL lines are printed.
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
fs.mkdirSync('shots', { recursive: true });
const what = process.argv[2] ?? 'wing';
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
  window.__sum = () => {
    const g = window.__game, c = g.combat, P = c.player, f = c.friends.find(x => x.alive), r = document.getElementById('radio'), fl = g.flight;
    let rel = null;
    if (f) { const dx = f.pos.x - fl.pos.x, dy = f.pos.y - fl.pos.y, dz = f.pos.z - fl.pos.z; rel = [Math.round(dx * fl.right.x + dy * fl.right.y + dz * fl.right.z), Math.round(dy), Math.round(dx * fl.forward.x + dy * fl.forward.y + dz * fl.forward.z)]; }
    return { t: +g.time.toFixed(1), friends: c.friendsAlive, f: f ? { name: f.name, rel, y: Math.round(f.pos.y), hp: Math.round(f.hp), on: f.on, sx: Math.round(f.sx), sy: Math.round(f.sy), tgt: f.target?.kind ?? null, home: f.home, kills: f.kills, order: f.order ?? null } : null,
      kills: P.kills, losses: P.losses, jets: c.alive, radio: r.hidden ? null : [r.dataset.who ?? '', r.textContent], py: Math.round(P.pos.y), dead: P.dead, order: g.arsenal.ordered ?? null };
  };
  // turn the player's nose to its wingman, so a picture has it in the middle
  window.__face = () => {
    const g = window.__game, f = g.combat.friends.find(x => x.alive), fl = g.flight;
    if (!f) return false;
    const x = f.pos.x - fl.pos.x, y = f.pos.y - fl.pos.y, z = f.pos.z - fl.pos.z, l = Math.hypot(x, y, z) || 1;
    fl.heading = Math.atan2(-x, -z); fl.pitch = Math.asin(Math.max(-1, Math.min(1, y / l))) * 0.9; fl.bank = 0; fl._sync();
    return Math.round(l);
  };
});
await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&calls=0&q=smooth&wingman=1${what === 'orders' ? '&ships=1' : ''}`, { waitUntil: 'load' });
await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 240000 });
console.log('ready', took());
// what the fight and the radio say, kept as a list
await page.evaluate(async () => {
  const G = await import('/src/game.js'), g = window.__game, log = window.__log = [];
  for (const n of ['friends', 'friend:launch', 'friend:kill', 'friend:home', 'friend:gone', 'friend:down', 'wingman:change', 'kill', 'wave', 'down', 'order'])
    G.on(n, (a, b) => log.push([+g.time.toFixed(1), n, a?.name ?? a?.by?.name ?? (typeof a === 'object' ? '' : a), typeof b === 'object' ? b?.kind ?? '' : b ?? '']));
  const S = g.sound, say = S.say.bind(S);
  S.say = (k, o) => { const r = say(k, o); if (/^w[A-Z]/.test(k)) log.push([+g.time.toFixed(1), 'say', k, String(!!r)]); return r; };
  // which effects are asked for (the gun's, for the heavy gun's check)
  const play = S.play.bind(S), played = window.__played = {};
  S.play = (n, o) => { const r = play(n, o); played[n] = (played[n] ?? 0) + 1; if (r) played[n + '+'] = (played[n + '+'] ?? 0) + 1; return r; };
});
const tap = async sel => { const b = await (await page.$(sel)).boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await new Promise(r => setTimeout(r, 120)); return b; };
const shot = async name => { await page.screenshot({ path: `shots/wing-${name}.png` }); };
const sum = () => page.evaluate('window.__sum()');
const step = (n, draw = 1, ms = 50) => page.evaluate(`window.__step(${n}, ${ms}, ${draw})`);

await tap('#fly');
// (the first wave is held off for this look: with an enemy to go for the wingman leaves its place at once, as it
// did in round 6's third run, four seconds in, and the look said nothing about its place)
await page.evaluate('window.__game.combat.waveTimer = 14');
await step(160, 2);
let s = await sum();
console.log('a', took(), JSON.stringify(s));
check(s.friends === 1, `a wingman is in the sky as free flight starts (${s.friends})`);
check(!!s.f && s.f.on && s.f.rel[2] > 20 && s.f.sx > 440 && s.f.sx < 830 && s.f.sy > 40 && s.f.sy < 330, `eight seconds in, with no enemy yet, it is in the picture, ahead on the right (${JSON.stringify(s.f?.rel)} at ${s.f?.sx}, ${s.f?.sy})`);
await shot('a-join');

if (what === 'wing') {
  // the pause menu: the row, its size, the switch off and on
  await page.evaluate('window.__game.setPaused(true)');
  await step(4, 4);
  const row = await page.evaluate(() => { const r = document.getElementById('row-wingman'); if (!r) return null; r.scrollIntoView({ block: 'center' }); const b = [...r.querySelectorAll('button')].map(x => { const q = x.getBoundingClientRect(); return [Math.round(q.left), Math.round(q.top), Math.round(q.width), Math.round(q.height), x.getAttribute('aria-pressed')]; }); const q = r.getBoundingClientRect(); return { box: [Math.round(q.left), Math.round(q.top), Math.round(q.width), Math.round(q.height)], b, h: innerHeight }; });
  console.log('row', JSON.stringify(row));
  check(!!row && row.b.length === 2 && row.b.every(x => x[2] >= 44 && x[3] >= 44), 'the Wingman row has two buttons of 44 px or more');
  await step(2, 2); await shot('b-menu');
  await tap('#row-wingman [data-wing="off"]');
  s = await sum(); check(s.friends === 0, `Off takes the wingman away (${s.friends})`);
  await tap('#row-wingman [data-wing="on"]');
  s = await sum(); check(s.friends === 1, `On brings one back (${s.friends})`);
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await new Promise(r => setTimeout(r, 300));
  await step(5, 5);
  await page.evaluate(() => document.getElementById('row-wingman')?.scrollIntoView({ block: 'center' }));
  await shot('c-menu-tall');
  await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await new Promise(r => setTimeout(r, 300));
  await step(3, 3);
  await page.evaluate('window.__game.setPaused(false)');
  // the fight: fly on until the wingman has fired, then look at it
  let n = 0;
  for (; n < 60; n++) { await step(20, 0); if (await page.evaluate(`window.__log.some(l => l[1] === 'friend:launch' && l[2])`)) break; }
  await step(30, 0);
  console.log('faced', await page.evaluate('window.__face()'));
  await step(2, 2);
  s = await sum(); console.log('d', took(), JSON.stringify(s));
  check(n < 60, `the wingman fired a missile within ${((n + 1)).toFixed(0)} s of fighting`);
  await shot('d-fight');
  // lost, and back half a minute later
  await page.evaluate(() => { const c = window.__game.combat, f = c.friends.find(x => x.alive); if (f) c._hitFriend(f, 9999); });
  await step(40, 2); s = await sum(); console.log('e', JSON.stringify(s));
  check(s.friends === 0, 'shot down, it is gone');
  await shot('e-down');
  for (n = 0; n < 50; n++) { await step(20, 0); if ((await sum()).friends > 0) break; }
  s = await sum(); check(s.friends === 1, `another arrives (${n + 1} s after the loss)`);
  await step(100, 0);
  console.log('faced', await page.evaluate('window.__face()'));
  await step(2, 2); s = await sum(); console.log('f', took(), JSON.stringify(s));
  await shot('f-back');
  // low over the sea: the player goes down to 90 m and flies on; where does the wingman go?
  const low = await page.evaluate(() => {
    const g = window.__game, fl = g.flight, c = g.combat; let min = 1e9, far = 0;
    for (const e of c.enemies) if (e.alive && !e.ship) c.remove(e);
    c.waveTimer = 60;
    fl.pos.y = 90; fl.pitch = 0; fl.bank = 0; fl._sync();
    for (let i = 0; i < 16; i++) { window.__step(20, 50, 0); fl.pos.y = Math.min(fl.pos.y, 120); const f = c.friends.find(x => x.alive); if (f) { min = Math.min(min, f.pos.y); far = Math.max(far, f.dist); } }
    return { min: Math.round(min), far: Math.round(far), sea: c.ground(fl.pos.x, fl.pos.z) };
  });
  console.log('low', JSON.stringify(low));
  check(low.min > 30, `low over the sea the wingman stays out of the water (lowest ${low.min} m, furthest ${low.far} m)`);
  await page.evaluate('window.__game.rig.lookYaw = 0');
  await step(2, 2); s = await sum(); console.log('g', took(), JSON.stringify(s));
  await shot('g-low');
} else {
  // the order button and both orders
  const b = await page.evaluate(() => { const x = document.getElementById('order'); if (!x) return null; const q = x.getBoundingClientRect(); return { hidden: x.hidden, box: [Math.round(q.left), Math.round(q.top), Math.round(q.width), Math.round(q.height)], text: x.textContent, shown: getComputedStyle(x).display !== 'none' }; });
  console.log('order button', JSON.stringify(b));
  check(!!b && !b.hidden && b.shown && b.box[2] >= 44 && b.box[3] >= 44, 'the order button shows while a wingman flies, 44 px or more');
  // the heavy gun's own sound: the AJ-8's gun, G held for two seconds; then the usual gun again
  await page.evaluate(() => { window.__game.combat.setUpgrades(null, { id: 'aj8', armour: 1, missiles: 60, special: 1, gun: 1.6, engines: 2 }); for (const k in window.__played) delete window.__played[k]; });
  await page.keyboard.down('KeyG'); await step(40, 0); await page.keyboard.up('KeyG'); await step(10, 0);
  let pl = await page.evaluate('({ ...window.__played })'); console.log('heavy gun', JSON.stringify(pl));
  check((pl.gunHeavy ?? 0) >= 4 && !pl.gun, `a big gun plays gunHeavy over and over and never the usual burst (${pl.gunHeavy ?? 0} and ${pl.gun ?? 0})`);
  await page.evaluate(() => { window.__game.combat.setUpgrades(null, null); for (const k in window.__played) delete window.__played[k]; });
  await page.keyboard.down('KeyG'); await step(30, 0); await page.keyboard.up('KeyG'); await step(6, 0);
  pl = await page.evaluate('({ ...window.__played })'); console.log('usual gun', JSON.stringify(pl));
  check((pl.gun ?? 0) >= 1 && !pl.gunHeavy, `the usual gun plays its own burst again (${pl.gun ?? 0} and ${pl.gunHeavy ?? 0})`);
  let n = 0;
  for (; n < 40; n++) { if ((await sum()).jets > 0 && await page.evaluate('!!window.__game.combat.target?.alive')) break; await step(20, 0); }
  await tap('#order'); await step(30, 2);
  s = await sum(); console.log('attack', took(), JSON.stringify(s), await page.evaluate(`document.getElementById('order').textContent`));
  check(s.order === 'attack', `a press orders "Attack my target" (${s.order})`);
  await shot('h-attack');
  await tap('#order'); await step(30, 2);
  s = await sum(); console.log('cover', JSON.stringify(s), await page.evaluate(`document.getElementById('order').textContent`));
  check(s.order === 'cover', `the next press orders "Cover me" (${s.order})`);
  await shot('i-cover');
  await page.evaluate(`window.__game.combat.target || window.__game.controls.on.target?.()`);
  await page.keyboard.press('KeyB'); await step(4, 0); s = await sum();
  check(s.order === 'attack' || s.jets === 0, `B on the keyboard orders the attack (${s.order}, ${s.jets} jets)`);
  await page.keyboard.press('KeyN'); await step(4, 0); s = await sum();
  check(s.order === 'cover', `N orders cover (${s.order})`);
  // low over the sea with the sky cleared: the wingman comes down with the player and stays in the picture
  const low = await page.evaluate(() => {
    const g = window.__game, fl = g.flight, c = g.combat; let min = 1e9;
    for (const e of c.enemies) if (e.alive && !e.ship) c.remove(e);
    c.waveTimer = 1e9; c.order(null);
    const w = c.friends.find(x => x.alive); if (w) { w.pos.copy(fl.pos).addScaledVector(fl.right, 60); }
    fl.pos.y = 100; fl.pitch = 0; fl.bank = 0; fl._sync(); if (w) w.pos.y = 300;
    for (let i = 0; i < 20; i++) { window.__step(20, 50, 0); fl.pos.y = Math.min(fl.pos.y, 120); const f = c.friends.find(x => x.alive); if (f && i > 12) min = Math.min(min, f.pos.y); }
    return { min: Math.round(min), sea: c.ground(fl.pos.x, fl.pos.z) };
  });
  await step(3, 2); s = await sum(); console.log('low', took(), JSON.stringify(low), JSON.stringify(s));
  check(!!s.f && s.f.y < 260 && low.min > 40, `low over the sea the wingman comes down too and stays out of the water (${s.f?.y} m, lowest ${low.min} m)`);
  await shot('g-low');
  // an escort close by: its two gun mounts come round to the jet
  const tur = await page.evaluate(() => {
    const g = window.__game, fl = g.flight, c = g.combat, e = c.ships.find(x => x.alive && x.kind === 'escort');
    if (!e) return null;
    const rx = e.fwd.z, rz = -e.fwd.x;          // off the ship's beam
    fl.pos.set(e.pos.x + rx * 1150, 120, e.pos.z + rz * 1150); fl.heading = Math.atan2(rx, rz); fl.pitch = -0.03; fl.bank = 0; fl._sync();
    c.player.dead = false; c.player.damage = 0;
    window.__step(66, 50, 2);
    return { gunH: e.gunH.map(x => +x.toFixed(2)), gunV: +e.gunV.toFixed(2), heading: +e.heading.toFixed(2), dist: Math.round(e.dist), mark: e.mark === c.player ? 'player' : e.mark?.name ?? null, houses: c.fleet.mesh.house.count, barrels: c.fleet.mesh.barrel.count };
  });
  console.log('turrets', took(), JSON.stringify(tur));
  check(!!tur && tur.houses >= 2 && tur.barrels >= 2, `an escort's gun mounts are drawn (${tur?.houses} houses, ${tur?.barrels} barrels)`);
  await shot('k-turrets');
}
console.log('log', JSON.stringify(await page.evaluate('window.__log')));
check(errors === 0, `no page errors (${errors})`);
console.log(`${fails ? 'FAILED' : 'ok'}: ${fails} failed, ${took()}`);
await browser.close(); server.close();
process.exit(fails ? 1 : 0);
