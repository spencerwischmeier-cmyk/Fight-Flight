// Plays through the whole game the way a player would, and checks that every part works with the others:
// by touch at 844x390 and again at 390x844 (title, How to fly, Campaign, briefing, launch, fly, pause, restart,
// main menu, hangar, a change of paint, free flight, the special weapon, difficulty, main menu), then the same
// route once with a stand-in controller through the menu ring, then a little by keyboard, then a lost picture.
// On every screen: no button under 44 px, nothing off the screen, nothing on top of anything else.
// It also carries what tools/touch.mjs, pad2.mjs and viewtest.mjs used to load three more pages for and only a real
// page can show: the fight buttons on the screen and on the controller reaching the fight, the views, and the
// chosen view being kept. (How each control flies the jet is checked in plain Node: tools/controlstest.node.mjs.)
// usage: node tools/playtest.chrome.mjs [prefix for screenshots, default shots/play]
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
const prefix = process.argv[2] ?? 'shots/play';
// Two halves, each a run of its own so neither holds the one browser for long (round 6): part 1 is the touch route
// and the panels at three sizes; part 2 the fight, the controller, the keys and the lost picture
// (tools/play2test.chrome.mjs runs it). PLAY_PART=both is the old single run.
const PART = process.env.PLAY_PART ?? process.argv[3] ?? '1';
const began = Date.now();
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--hide-scrollbars', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage();
const size = (w, h) => page.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
await size(844, 390);
await page.setRequestInterception(true);
page.on('request', req => {
  const m = req.url().match(/cdn\.jsdelivr\.net\/npm\/three@[^/]+\/build\/(.+)$/);
  if (m) return req.respond({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(threeDir, m[1])) });
  req.continue();
});
let errors = 0, fails = 0;
page.on('pageerror', err => { errors++; console.log('[pageerror]', String(err).slice(0, 600)); });
page.on('console', msg => { const t = msg.text(); if (msg.type() === 'error' && !/404|GPU stall|ERR_|Failed to load resource/.test(t)) { errors++; console.log('[console error]', t.slice(0, 400)); } });
await page.evaluateOnNewDocument(() => {
  window.__pad = { id: 'DualSense Wireless Controller (STANDARD GAMEPAD)', connected: false, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 18 }, () => ({ pressed: false, value: 0 })) };
  navigator.getGamepads = () => [window.__pad];
});
const sleep = ms => new Promise(r => setTimeout(r, ms));
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
// (the game is drawn in software here and frames can be slow, so waits are counted in frames, not milliseconds)
const frames = n => page.evaluate(n => new Promise(done => { const step = () => (n-- > 0 ? requestAnimationFrame(step) : done()); step(); }), n);
const tap = async sel => {
  const el = await page.$(sel), b = el && await el.boundingBox();
  if (!b) { check(`${sel} is there to tap`, false); return false; }
  await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
  await frames(2);
  return true;
};
const st = () => page.evaluate(() => {
  const G = window.__game, c = G.combat, f = document.querySelector('.navfocus'), up = id => { const e = document.getElementById(id); return !!e && !e.hidden; };
  return { flying: document.body.classList.contains('flying'), started: G.started, paused: G.paused, mode: G.mode, title: up('start'), menu: up('menu'), help: up('help'), mission: up('mission'),
    brief: up('mission') && up('mission-brief'), hangar: up('hangar'), flown: G.missions?.current?.id ?? null, ring: f ? (f.id || f.dataset.level || f.dataset.help || f.dataset.mission || f.textContent.trim()) : null,
    weapon: c.weapon, special: G.arsenal?.current?.id ?? null, level: G.arsenal?.level ?? null, paint: document.getElementById('hg-paint-name')?.textContent ?? '', ammo: c.player.ammo, alive: c.alive,
    goal: G.hud.goal, drawn: G.renderer.info.render.frame, busy: G.nav.busy };
});
// every button showing under the given places: big enough for a thumb, on the screen, and not on top of another
const layout = sel => page.evaluate(sel => {
  for (const a of document.getAnimations()) try { a.finish(); } catch { /* one without an end */ }      // (a page still coming in is a little smaller than it will be)
  const W = innerWidth, H = innerHeight, bad = [];
  const boxes = [...document.querySelectorAll(sel)].flatMap(p => [...p.querySelectorAll('button')]).filter(b => b.getClientRects().length && getComputedStyle(b).visibility !== 'hidden')
    // (one that a list has scrolled out of its own window is not on show)
    .filter(b => { for (let p = b.parentElement; p && p !== document.body; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowY)) { const w = p.getBoundingClientRect(), r = b.getBoundingClientRect(); return r.top >= w.top - 1 && r.bottom <= w.bottom + 1 || p.scrollHeight <= p.clientHeight + 1; } return true; })
    .map(b => { const r = b.getBoundingClientRect(); return { id: b.id || b.textContent.trim().slice(0, 18) || b.getAttribute('aria-label') || 'button', x: r.left, y: r.top, w: r.width, h: r.height }; });
  for (const b of boxes) {
    if (b.w < 43.5 || b.h < 43.5) bad.push(`${b.id} is only ${Math.round(b.w)}x${Math.round(b.h)}`);
    if (b.x < -0.5 || b.y < -0.5 || b.x + b.w > W + 0.5 || b.y + b.h > H + 0.5) bad.push(`${b.id} is off the screen`);
  }
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], b = boxes[j];
    if (Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 1 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 1) bad.push(`${a.id} overlaps ${b.id}`);
  }
  let scrolls = false;
  for (const p of document.querySelectorAll(sel)) {
    // (a panel that scrolls may hold words below the fold; one that does not must show all of them)
    const sc = p.scrollHeight > p.clientHeight + 1 || [...p.querySelectorAll('*')].some(e => e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(e).overflowY));
    scrolls ||= sc;
    if (sc) continue;
    for (const e of p.querySelectorAll('h1, h2, p, dd, dt, .row > span')) {
      if (!e.getClientRects().length) continue;
      const r = e.getBoundingClientRect();
      if (r.left < -0.5 || r.top < -0.5 || r.right > W + 0.5 || r.bottom > H + 0.5) bad.push(`"${e.textContent.trim().slice(0, 24)}" runs off the screen`);
    }
  }
  return { n: boxes.length, bad, scrolls };
}, sel);
const fits = async (what, sel, min = 1, mayScroll = false) => {
  const l = await layout(sel);
  check(`${what}: fits, every button 44 px or more`, l.n >= min && l.bad.length === 0 && (mayScroll || !l.scrolls), `${l.n} buttons${l.bad.length ? ': ' + l.bad.join('; ') : ''}${l.scrolls ? ' (scrolls)' : ''}`);
};
const shot = name => page.screenshot({ path: `${prefix}-${name}.jpg`, type: 'jpeg', quality: 78 });

await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&q=smooth&perf=1`, { waitUntil: 'load' });
await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 240000 });
await frames(3);
const parts = await page.evaluate(() => { const G = window.__game; return { scenery: !!G.scenery, islands: G.scenery?.islands?.length ?? 0, base: !!G.scenery?.base, arsenal: !!G.arsenal, missions: !!G.missions, hangar: !!G.progress, land: G.hud.land?.length ?? 0 }; });
console.log('parts:', JSON.stringify(parts));

if (PART !== '2') {
// ================================================================ by touch, at two sizes
for (const [w, h] of [[844, 390], [390, 844]]) {
  const at = `${w}x${h}`;
  await size(w, h); await sleep(600); await frames(2);
  // ---- title
  const t0 = await page.evaluate(() => ({ fly: document.getElementById('fly').textContent, amber: getComputedStyle(document.getElementById('go-first')).borderLeftColor, first: document.getElementById('go-first').textContent, plain: getComputedStyle(document.getElementById('fly')).borderLeftColor,
    shown: ['campaign', 'fly', 'hangar-open', 'help-open', 'settings-open'].filter(id => !document.getElementById(id).hidden) }));
  check(`${at} title: what comes next is the amber main button (round 13), Free flight a plain one`, t0.shown.length === 5 && t0.fly === 'Free flight' && t0.amber === 'rgb(255, 180, 94)' && t0.plain !== t0.amber, JSON.stringify(t0));
  await fits(`${at} title`, '#start', 4);
  await shot(`title-${at}`);
  // ---- How to fly
  await tap('#help-open'); const h1 = await st();
  const tabs = [];
  for (const tab of ['touch', 'pad', 'keys']) {
    await tap(`#help [data-help="${tab}"]`);
    tabs.push(await page.evaluate(tab => { const l = [...document.querySelectorAll('#help [data-help-list]')].filter(e => !e.hidden); return l.length === 1 && l[0].dataset.helpList === tab && /special weapon/i.test(l[0].textContent); }, tab));
    await fits(`${at} How to fly (${tab})`, '#help', 4, h > w);
    if (tab !== 'keys') await shot(`help-${tab}-${at}`);
  }
  await tap('#help-back'); const h2 = await st();
  check(`${at} How to fly opens from the title, shows touch, controller and keys (special weapon in each), and closes`, h1.help && tabs.every(Boolean) && !h2.help && h2.title && !h2.started, JSON.stringify({ tabs, h2 }));
  // ---- settings from the title: the pause menu's sheet, without Resume, Restart and Main menu
  await tap('#settings-open'); const s1 = await st();
  const sv = await page.evaluate(() => ({ title: document.getElementById('menu-title').textContent, back: document.getElementById('resume').textContent,
    gone: ['restart', 'quit', 'help-open2'].filter(id => document.getElementById(id).getClientRects().length === 0).length }));
  await fits(`${at} settings`, '#menu', 12, h > w);
  await shot(`settings-${at}`);
  await tap('[data-set-tab="sound"]');          // (round 11: three groups, a tab each)
  await tap('[data-voices="0"]'); const v0 = await page.evaluate(() => window.__game.sound.level.voices);
  await tap('[data-voices="1"]'); const v1 = await page.evaluate(() => window.__game.sound.level.voices);
  await tap('#resume'); const s2 = await st();
  check(`${at} Settings opens from the title with only Back to leave by, a switch works, Back returns to the title`,
    s1.menu && !s1.title && !s1.started && !s1.paused && sv.title === 'Settings' && sv.back === 'Back' && sv.gone === 3 && !v0 && !!v1 && !s2.menu && s2.title && !s2.started, JSON.stringify({ sv, v0, v1, s2 }));
  // ---- campaign, briefing, launch
  await tap('#campaign'); const c1 = await st();
  await fits(`${at} campaign list`, '#mission', 2, true);
  await tap('#mission-rows button[data-mission]:not([disabled])'); const c2 = await st();
  await fits(`${at} briefing`, '#mission', 2, true);
  await shot(`brief-${at}`);
  await tap('#br-launch'); await frames(12);
  await page.waitForFunction(() => window.__game.hud.goal, { timeout: 30000 }).catch(() => {});      // (the first objective comes with the first enemies)
  const c3 = await st();
  check(`${at} Campaign, a briefing, Launch: a mission is being flown and the display knows its objective`, c1.mission && c2.brief && c3.flying && c3.started && c3.mode !== 'free' && !!c3.flown && c3.goal && !c3.mission, JSON.stringify(c3));
  await frames(10);
  await fits(`${at} flying a mission`, '.pads, .tools', 8);
  const ob = await page.evaluate(() => { const e = document.getElementById('objective'), r = e.getBoundingClientRect(); return { hidden: e.hidden, ok: r.left >= 0 && r.top >= 0 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5, text: document.getElementById('ob-goal').textContent }; });
  check(`${at} the objective is on the screen`, !ob.hidden && ob.ok && ob.text.length > 3, JSON.stringify(ob));
  await shot(`mission-${at}`);
  // ---- pause: fits, and the scene is not drawn again and again behind it
  const d0 = (await st()).drawn;
  await frames(3); const d1 = (await st()).drawn;
  await tap('#btn-menu'); await frames(4); const p1 = await st();
  await frames(6); const p2 = await st();
  check(`${at} pause: the menu is up and the scene behind it is left alone`, p1.paused && p1.menu && d1 > d0 && p2.drawn === p1.drawn, `flying ${d0} -> ${d1} draws, paused ${p1.drawn} -> ${p2.drawn}`);
  await fits(`${at} pause menu`, '#menu', 20, h > w);
  const pm = await page.evaluate(() => ({ title: document.getElementById('menu-title').textContent, resume: document.getElementById('resume').textContent, quit: document.getElementById('quit').getClientRects().length }));
  check(`${at} ...and it is the pause menu again, not the settings sheet`, pm.title === 'Paused' && pm.resume === 'Resume' && pm.quit > 0, JSON.stringify(pm));
  await shot(`pause-${at}`);
  await tap('#help-open2'); const p3 = await st();
  await tap('#help-back'); const p4 = await st();
  check(`${at} How to fly opens over the pause menu and comes back to it`, p3.help && p3.paused && !p4.help && p4.menu && p4.paused, JSON.stringify(p4));
  // ---- restart, then main menu
  await tap('#restart'); await frames(8); const r1 = await st();
  check(`${at} Restart: the same mission from the top`, r1.started && !r1.paused && !r1.menu && r1.flown === c3.flown, JSON.stringify(r1));
  await tap('#btn-menu'); await tap('#quit'); await frames(4); const q1 = await st();
  check(`${at} Main menu: back on the title, the mission is over, the sky is clear`, q1.title && !q1.started && !q1.flying && !q1.menu && q1.flown === null && q1.alive === 0 && !q1.goal, JSON.stringify(q1));
  // ---- hangar, a change of paint
  await tap('#hangar-open'); await frames(4); const g1 = await st();
  await fits(`${at} hangar`, '#hangar', 4, true);
  await tap('#hg-swatches button:nth-child(2)'); const g2 = await st();
  await shot(`hangar-${at}`);
  await tap('#hg-swatches button:nth-child(1)'); const g3 = await st();
  await tap('#hg-back'); await frames(3); const g4 = await st();
  check(`${at} hangar: opens, the paint changes, Back returns to the title`, g1.hangar && g2.paint && g2.paint !== g3.paint && !g4.hangar && g4.title, JSON.stringify({ a: g2.paint, b: g3.paint, g4 }));
  // ---- free flight, the special weapon, difficulty
  await tap('#fly'); await frames(8); const f1 = await st();
  await tap('#special'); const f2 = await st();
  // (since round 4 the arsenal hides Swap while fewer than two special weapons are owned: it is tapped only when
  // it is showing, and the check below wants it showing exactly when there is something to swap to)
  const swapUp = await page.evaluate(() => { const b = document.getElementById('swap'); return !!b && b.getClientRects().length > 0 && getComputedStyle(b).visibility !== 'hidden'; });
  if (swapUp) await tap('#swap');
  const f3 = await st();
  await tap('#special'); const f4 = await st();
  // (the hangar sells the special weapons, and Swap only goes to one that has been bought: a new pilot has one)
  const several = await page.evaluate(() => { const G = window.__game; return (G.arsenal?.weapons ?? []).filter(w => G.progress?.owns?.('weapon', w.id ?? w) !== false).length > 1; });
  check(`${at} free flight: the button above Brake swaps missile and special weapon, Swap changes the one carried`, f1.started && f1.mode === 'free' && f2.weapon === 'special' && f4.weapon !== 'special' && (several ? swapUp && f3.special !== f2.special : !swapUp || f3.special === f2.special), JSON.stringify({ f2: f2.weapon, carried: [f2.special, f3.special], f4: f4.weapon, several, swapShown: swapUp }));
  await fits(`${at} free flight`, '.pads, .tools', 9);
  // ---- the flight display: Mach and G under the speed and the height, the pitch ladder drawn, the picture clear
  // (no controller that can rumble is plugged in here, so that switch stays out of the settings)
  const fd = await page.evaluate(() => { const G = window.__game, m = document.getElementById('mach'), g = document.getElementById('gee'); return { mach: m?.textContent, gee: g?.textContent, mw: Math.round(m?.getBoundingClientRect().width ?? 0), view: G.rig.mode, rungs: G.hud.rungs, strain: G.post.final.u.uStrain?.value, rumbleHidden: document.getElementById('row-rumble')?.hidden, can: G.haptics?.can }; });
  check(`${at} the flight display: Mach and G are shown, the pitch ladder is drawn, nothing darkens the picture flying level`,
    /^M \d\.\d\d$/.test(fd.mach) && /^G -?\d+\.\d$/.test(fd.gee) && fd.mw > 20 && (fd.view === 'orbit' ? fd.rungs === 0 : fd.rungs >= 1) && fd.strain === 0 && fd.rumbleHidden === true && fd.can === false, JSON.stringify(fd));
  await tap('#btn-menu'); await frames(2);
  const lv0 = (await st()).level;
  await tap('#row-level [data-level="hard"]'); const l1 = await st();
  await tap(`#row-level [data-level="${lv0 ?? 'normal'}"]`); const l2 = await st();
  check(`${at} the difficulty changes from the pause menu`, l1.level === 'hard' && l2.level === lv0 && l2.paused, `${lv0} -> ${l1.level} -> ${l2.level}`);
  await tap('#quit'); await frames(4); const e1 = await st();
  check(`${at} ...and Main menu ends the free flight`, e1.title && !e1.started && !e1.help && !e1.menu, JSON.stringify(e1));
}

// ================================================================ the smaller phone on its side: the panels only
await size(667, 375); await sleep(600); await frames(2);
await fits('667x375 title', '#start', 4);
await tap('#help-open');
for (const tab of ['touch', 'pad', 'keys']) { await tap(`#help [data-help="${tab}"]`); await fits(`667x375 How to fly (${tab})`, '#help', 4); }
await shot('help-pad-667x375');
await tap('#help-back');
await tap('#campaign'); await tap('#mission-rows button[data-mission]:not([disabled])'); await tap('#br-launch'); await frames(6);
await tap('#btn-menu'); await frames(2);
// (the rumble row is left as it is, hidden: it shows only with a controller that can rumble, and with it AND the sky
// row AND the shake row up, the sheet is a row too tall for this phone and scrolls)
await page.evaluate(() => { for (const id of ['fullscreen', 'install2', 'row-sky']) document.getElementById(id).hidden = false; });
await fits('667x375 pause menu with every button and the sky row showing', '#menu', 26);
await shot('pause-667x375');
await tap('#quit'); await frames(4);
check('667x375: back on the title', (await st()).title && !(await st()).started);
// ---- round 6: every sky is worked out ahead behind the title, a step a frame, so a change of sky does not stall
// (the times are this machine's, drawing in software; round 5 measured about 1,400 ms for a sky not worked out ahead)
const skyT = await page.evaluate(async () => {
  const G = window.__game, S = G.scenery, ms = {};
  if (!S?.skies || !S.setSky) return null;
  const f = n => new Promise(d => { const s = () => (n-- > 0 ? requestAnimationFrame(s) : d()); s(); });
  for (let i = 0; i < 300 && !G.skiesAsked; i++) await f(1);
  await f(16);
  const was = S.sky;
  for (const n of S.skies) { if (n === was) continue; S.setSky(n); ms[n] = S.skyMs; await f(2); }
  S.setSky(was);
  return { asked: !!G.skiesAsked, ms, back: S.skyMs };
});
console.log('a change of sky, each worked out ahead behind the title (ms):', JSON.stringify(skyT));
check('every sky is asked for ahead behind the title', !skyT || skyT.asked === true, JSON.stringify(skyT));

}

if (PART !== '1') {
// ================================================================ where a frame's time goes, in a full fight over an island
await size(844, 390); await sleep(600);
await tap('#fly'); await frames(4);
// (nothing of a flight moves until its shaders are there, up to six seconds here: main.js, hold. Read before that, the display had no chance to warn of anything)
await page.waitForFunction(() => window.__game.started && !document.body.classList.contains('holding'), { timeout: 20000 }).catch(() => {}); await frames(4);
// ---- low over land: the display says TERRAIN and the cockpit voice is asked for; high over the sea, neither
const terr = await page.evaluate(async () => {
  const G = window.__game, S = G.scenery, isl = S?.islands?.find(i => (i.peak ?? 0) > 200);
  if (!isl || !S.heightAt) return null;
  let seen = false;      // (the warning comes and goes as the ground does: note whether it was ever on)
  const wait = n => new Promise(done => { const step = () => { seen ||= G.hud.terrain; if (n-- > 0) requestAnimationFrame(step); else done(); }; step(); });
  G.sound.trace = [];
  G.flight.pos.set(isl.x - isl.radius * 3, 2500, isl.z); G.flight.heading = -Math.PI / 2; G.flight.pitch = 0; G.flight.bank = 0; G.flight._sync?.();
  await wait(6);
  // (where the ground rises most before him: since round 15 the middle of the island is a summit, and behind it there is nothing to warn of)
  let at = isl.x, best = -1; for (let x = isl.x - isl.radius; x < isl.x + isl.radius; x += 60) { const h = S.heightAt(x, isl.z), up = S.heightAt(x + 420, isl.z) - h; if (h > 5 && up > best && up < 90) { best = up; at = x; }      // (not a cliff: he would be in it before the first word)
    }
  const high = seen, ground = S.heightAt(at, isl.z);
  G.flight.pos.set(at, ground + 60, isl.z); G.flight._sync?.();
  await wait(10);
  return { island: isl.name, ground: Math.round(ground), high, low: seen, said: G.sound.trace.includes('say:bTerrain') };
});
check('low over land the display warns of terrain and the cockpit voice is asked for; high over the sea it does not', !!terr && terr.high === false && terr.low === true && terr.said, JSON.stringify(terr));
await shot('terrain-844x390');
const perf = await page.evaluate(async () => {
  const G = window.__game, c = G.combat, isl = G.scenery?.islands?.[0];
  if (isl) { G.flight.pos.set(isl.x - isl.radius * 1.1, Math.max(700, (isl.peak ?? 400) + 250), isl.z); G.flight.heading = -Math.PI / 2; G.flight._sync?.(); }
  c.spawn(4, { kind: 'fighter', distance: 2500 }); c.spawn(1, { kind: 'heavy', distance: 3000, bearing: 10 }); c.spawn(3, { kind: 'drone', distance: 2200, bearing: -15 });
  await new Promise(done => { let n = 70; const step = () => (n-- > 0 ? requestAnimationFrame(step) : done()); step(); });
  return { ...G.perf, alive: c.alive, sceneryTriangles: G.scenery?.triangles ?? null };
});
console.log('perf (this machine draws in software: the times are not a phone\'s; draws and triangles are the same anywhere):', JSON.stringify(perf));
check('?perf=1 reports script time, draws and triangles', perf.script > 0 && perf.calls > 0 && perf.triangles > 0 && await page.evaluate(() => /script .* ms/.test(document.getElementById('perf').textContent)), JSON.stringify(perf));
await shot('fight-844x390');
// ---- the fight buttons by touch, with those eight in the sky: Target, Flare, Missile, the camera button
const fb = () => page.evaluate(() => { const G = window.__game, c = G.combat; return { target: c.enemies.indexOf(c.target), ammo: c.player.ammo, flares: c.player.flares, cam: G.rig.mode, alive: c.alive, enabled: c.enabled, clean: document.body.classList.contains('clean') }; });
await page.evaluate(() => { const c = window.__game.combat; c.player.invuln = 1e9; if (!c.target) c.nextTarget(); });
const q0 = await fb();
await tap('#target'); const q1 = await fb();
await tap('#flare'); const q2 = await fb();
await tap('#missile'); const q3 = await fb();
check('touch, flying: Target picks another jet, Flare drops one, Missile fires one', q0.target >= 0 && q1.target !== q0.target && q1.target >= 0 && q2.flares === q1.flares - 1 && q3.ammo === q2.ammo - 1, JSON.stringify([q0, q3]));
const seen = [q3.cam];
for (let i = 0; i < 5; i++) { await tap('#btn-cam'); seen.push((await fb()).cam); }
check('touch, flying: the camera button steps through the five views and comes back to the first', seen[5] === seen[0] && new Set(seen).size === 5 && seen.includes('cockpit'), seen.join(' > '));
// ---- the pause menu in free flight: Enemy jets off and on, and the sky button (with a stand-in if the scenery has none yet)
await page.evaluate(() => {
  const G = window.__game, S = G.scenery ?? (G.scenery = {}), real = S.setHomeSky?.bind(S);
  if (!S.skies?.length) S.skies = ['dusk', 'noon'];
  S.setHomeSky = n => { window.__home = n; real?.(n); };
  window.__skyReal = !!real;
});
await tap('#btn-menu'); await frames(2);
const sk0 = await page.evaluate(() => ({ hidden: document.getElementById('row-sky').hidden, label: document.getElementById('sky-next').textContent }));
await tap('#sky-next');
const sk1 = await page.evaluate(() => ({ label: document.getElementById('sky-next').textContent, home: window.__home, skies: window.__game.scenery.skies, real: window.__skyReal }));
check('free flight: the pause menu has a sky button, and a tap asks the scenery for the next sky', !sk0.hidden && !!sk1.home && sk1.home === sk1.skies[(sk1.skies.indexOf(sk0.label.toLowerCase()) + 1) % sk1.skies.length] && sk1.label.toLowerCase() === sk1.home, JSON.stringify({ sk0, sk1 }));
await fits('844x390 pause menu in free flight, with the sky row', '#menu', 20);
await shot('pause-sky-844x390');
await tap('[data-enemies="0"]'); const e0 = await fb();
await tap('[data-enemies="1"]'); const e1 = await fb();
check('free flight: Enemy jets Off clears the sky, On brings the waves back', !e0.enabled && e0.alive === 0 && e1.enabled, JSON.stringify({ off: [e0.enabled, e0.alive], on: e1.enabled }));
await tap('#resume'); await frames(2);
await page.evaluate(() => window.__game.end()); await frames(3);

// ================================================================ the same route with a controller, through the menu ring
await page.evaluate(() => { window.__pad.connected = true; });
const set = (i, v) => page.evaluate((i, v) => { window.__pad.buttons[i] = { pressed: v, value: v ? 1 : 0 }; }, i, v);
const press = async i => { await set(i, true); await frames(2); await set(i, false); await frames(2); };
const CROSS = 0, CIRCLE = 1, OPTIONS = 9, UP = 12, DOWN = 13, LEFT = 14, RIGHT = 15;
// walk the ring to a button, the way a player would: towards it, a press at a time
// (across first, for a button in another column of a two-column sheet; otherwise up and down first)
const seek = async (sel, across = false) => {
  for (let i = 0; i < 18; i++) {
    const d = await page.evaluate((sel, across) => {
      const t = document.querySelector(sel), f = document.querySelector('.navfocus');
      if (!t || !t.getClientRects().length) return 'missing';
      if (!f) return 'out';
      if (f === t) return 'there';
      const a = f.getBoundingClientRect(), b = t.getBoundingClientRect();
      const dx = b.left + b.width / 2 - a.left - a.width / 2, dy = b.top + b.height / 2 - a.top - a.height / 2;
      if (Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 4) return dx > 0 ? 'R' : 'L';
      if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 4) return dy > 0 ? 'D' : 'U';
      if (across) return dx > 0 ? 'R' : 'L';
      return Math.abs(dy) > 4 ? (dy > 0 ? 'D' : 'U') : dx > 0 ? 'R' : 'L';
    }, sel, across);
    if (d === 'there') return true;
    if (d === 'missing') return false;
    const held = (await st()).ring; await press(d === 'out' ? DOWN : { R: RIGHT, L: LEFT, D: DOWN, U: UP }[d]);
    if ((d === 'U' || d === 'D') && (await st()).ring === held) await press(LEFT);          // (from the row of small ones at the foot the way back is to the left)
  }
  return false;
};
await press(DOWN); const a1 = await st();
check('pad: the first push brings the ring out on the first button', a1.ring === 'go-first', JSON.stringify(a1.ring));
// (the hangar bot's question: Cross used to start a flight whatever had the ring)
await seek('#hangar-open'); await press(CROSS); await frames(3); const a2 = await st();
check('pad: Cross on Hangar opens the hangar and does not start a flight', a2.hangar && !a2.started && !a2.flying, JSON.stringify(a2));
const s2 = await seek('#hg-swatches button:nth-child(2)'); await press(CROSS); const a3 = await st();
const s1 = await seek('#hg-swatches button:nth-child(1)'); await press(CROSS); const a4 = await st();
await press(CIRCLE); await frames(3); const a5 = await st();
check('pad: the ring reaches the paints, Cross changes the paint, Circle leaves the hangar', s2 && s1 && a3.paint !== a4.paint && !a5.hangar && a5.title && !a5.started, JSON.stringify({ s2, s1, a: a3.paint, b: a4.paint }));
await seek('#campaign'); await press(CROSS); await frames(3); const b1 = await st();
check('pad: Cross on Campaign opens the campaign and does not start a flight', b1.mission && !b1.started, JSON.stringify(b1));
const sm = await seek('#mission-rows button[data-mission]:not([disabled])'); await press(CROSS); await frames(3); const b2 = await st();
const sl = await seek('#br-launch'); await press(CROSS); await frames(10); const b3 = await st();
check('pad: a mission, its briefing, Launch', sm && b2.brief && sl && b3.started && !!b3.flown && !b3.mission && b3.ring === null, JSON.stringify(b3));
await page.evaluate(() => { window.__game.sound.trace = []; });
await press(OPTIONS); const b4 = await st();
const sr = await seek('#restart');
const ticks = await page.evaluate(() => window.__game.sound.trace.filter(t => /ui-/.test(t)));
check('pad: the ring ticks as it moves, in the pause menu too', ticks.includes('play:ui-move'), JSON.stringify(ticks));
await press(CROSS); await frames(8); const b5 = await st();
check('pad: Options pauses with the ring on Resume; Restart restarts', b4.paused && b4.ring === 'resume' && sr && b5.started && !b5.paused && b5.flown === b3.flown, JSON.stringify(b5));
await press(OPTIONS); const sq = await seek('#quit'); await press(CROSS); await frames(4); const b6 = await st();
check('pad: Main menu', sq && b6.title && !b6.started && b6.flown === null, JSON.stringify(b6));
const sf = await seek('#fly'); await press(CROSS); await frames(8); const d1 = await st();
await press(RIGHT); const d2 = await st();
await press(LEFT); const d3 = await st();
await press(RIGHT); const d4 = await st();
check('pad: Cross on Free flight flies; D-pad right swaps to the special weapon and back, D-pad left changes it', sf && d1.started && d1.mode === 'free' && d2.weapon === 'special' && d4.weapon !== 'special', JSON.stringify({ d2: d2.weapon, carried: [d2.special, d3.special], d4: d4.weapon }));
// ---- the fight buttons on the controller
await page.evaluate(() => { const c = window.__game.combat; c.player.invuln = 1e9; if (c.alive < 2) c.spawn(2, { distance: 2500 }); });
await frames(3);
await page.evaluate(() => { const c = window.__game.combat; if (!c.target) c.nextTarget(); });
const y0 = await fb();
await press(CIRCLE); const y1 = await fb();
await press(2); const y2 = await fb();
await press(3); const y3 = await fb();
await press(UP); const y4 = await fb();
await press(DOWN); const y5 = await fb(); await press(DOWN);
for (let i = 0; i < 4; i++) await press(UP);
const y6 = await fb();
check('pad, flying: Circle fires a missile, Square drops flares, a tap of Triangle picks the next target, D-pad up changes the view, D-pad down hides the display',
  y1.ammo === y0.ammo - 1 && y2.flares === y1.flares - 1 && y3.target !== y2.target && y3.target >= 0 && y4.cam !== y3.cam && y5.clean && !y6.clean && y6.cam === y0.cam, JSON.stringify([y0, y5, y6]));
await press(OPTIONS);
const lv = (await st()).level, other = lv === 'easy' ? 'normal' : 'easy';
const se = await seek(`#row-level [data-level="${other}"]`, true); if (se) await press(CROSS); const d5 = await st();
await seek(`#row-level [data-level="${lv}"]`); await press(CROSS); const d6 = await st();
check('pad: the difficulty changes from the pause menu', se && d5.level === other && d6.level === lv && d6.paused && d6.weapon === d4.weapon, `${lv} -> ${d5.level} -> ${d6.level}`);
const sh = await seek('#help-open2'); if (sh) await press(CROSS); await frames(2); const d7 = await st();
const tabOk = await seek('#help [data-help="keys"]');
await press(CIRCLE); await frames(2); const d8 = await st();
check('pad: How to fly from the pause menu opens on the controller list; Circle closes it, back to the pause menu', sh && d7.help && d7.ring === 'help-back' && tabOk && !d8.help && d8.menu && d8.paused
  && await page.evaluate(() => !document.querySelector('#help [data-help-list="pad"]').hidden), JSON.stringify(d8));
const am = (await st()).ammo;
await page.evaluate(() => { window.__game.sound.trace = []; });
await press(CIRCLE); await frames(2); const d9 = await st();
check('pad: Circle resumes, and is not also a missile', !d9.paused && !d9.menu && d9.started && d9.ammo === am, JSON.stringify(d9));
check('pad: going back has its own tick', await page.evaluate(() => window.__game.sound.trace.includes('play:ui-back')), await page.evaluate(() => JSON.stringify(window.__game.sound.trace)));
// ---- settings from the title, by controller: Cross opens it, Circle is Back
await press(OPTIONS); await seek('#quit'); await press(CROSS); await frames(4);
const ss = await seek('#settings-open'); await press(CROSS); await frames(2); const z1 = await st();
await press(CIRCLE); await frames(2); const z2 = await st();
check('pad: Cross on Settings opens it with the ring on Back, Circle goes back to the title', ss && z1.menu && !z1.started && z1.ring === 'resume' && !z2.menu && z2.title && !z2.started, JSON.stringify({ z1: z1.ring, z2: z2.ring }));
await seek('#fly'); await press(CROSS); await frames(6);
await press(OPTIONS); await seek('#quit'); await press(CROSS); await frames(4);

// ================================================================ a little by keyboard
await page.keyboard.press('ArrowDown'); await frames(2);
await page.evaluate(() => { const G = window.__game; G.nav.forget(document.getElementById('start')); document.activeElement?.blur(); dispatchEvent(new Event('pointerdown')); });
await page.evaluate(() => { const G = window.__game; G.store.set('school', 'done'); G.hangar.title.render(); });      // (the first button is then the next mission, not flight school)
await page.keyboard.press('Enter'); await frames(3); const k1 = await st();
check('keys: Enter on the title opens the briefing that comes next, it does not start a flight', k1.mission && !k1.started && !k1.flying, JSON.stringify(k1));
await page.keyboard.press('Escape'); await frames(3); const k2 = await st();
let onFly = false;
for (let i = 0; i < 6 && !onFly; i++) { await page.keyboard.press(['ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowUp'][i]); onFly = (await st()).ring === 'fly'; }
await page.keyboard.press('Enter'); await frames(5); const k3 = await st();
check('keys: Escape goes back; Enter starts free flight only with the ring on Free flight', k2.title && !k2.mission && onFly && k3.started && k3.mode === 'free', JSON.stringify(k3));
await page.keyboard.press('KeyP'); await frames(2);
const cam0 = await page.evaluate(() => window.__game.rig.mode);
await page.keyboard.press('ArrowUp'); await page.keyboard.press('ArrowDown'); const k4 = await st();
await page.keyboard.press('Escape'); await frames(2); const k5 = await st();
check('keys: P pauses, the arrows move the ring, Escape resumes', k4.paused && k4.ring !== null && !k5.paused && k5.started && cam0 === await page.evaluate(() => window.__game.rig.mode), JSON.stringify(k5));
// the views: C steps round to the cockpit; the choice is saved (and looked for again below, once the page has started afresh)
let camNow = await page.evaluate(() => window.__game.rig.mode);
for (let i = 0; i < 5 && camNow !== 'cockpit'; i++) { await page.keyboard.press('KeyC'); await frames(2); camNow = await page.evaluate(() => window.__game.rig.mode); }
await frames(8);
const seat = await page.evaluate(() => { const G = window.__game; return { mode: G.rig.mode, shown: G.jet.cockpit.group.visible, near: G.rig.camera.near, kept: G.store.get('view', '') }; });
check('keys: C steps the view round to the cockpit, the cockpit is drawn, and the choice is saved', seat.mode === 'cockpit' && seat.shown && seat.near < 0.2 && seat.kept === 'cockpit', JSON.stringify(seat));
// ---- round 6, from the seat in the real page: the recorded engine under the made one, and the display's own friends
const lp = await page.evaluate(async () => { const G = window.__game; await new Promise(r => setTimeout(r, 500)); const f = G.combat.spawnFriends?.(1, { bearing: 5, distance: 600 }) ?? []; await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  const out = { sound: G.sound.ctx?.state ?? 'none', loops: G.sound.loopState?.() ?? null, ownSeat: !!G.jet.cockpit.seat, glass: G.hud.glass, ring: G.hud.ring, drawsFriends: G.hud.drawsFriends, friends: f.length, marks: G.hud.friendMarks }; G.combat.removeFriend?.(); return out; });
check('from the seat: the recorded engine is under the made one when sound runs, never the outside loop', !lp.loops || lp.sound !== 'running' || !lp.loops.inside.loaded || (lp.loops.inside.playing && lp.loops.outside.level === 0), JSON.stringify(lp.loops));
check('from the seat: the flight display is on the glass or a gunsight ring is drawn, and a friend ahead is ringed by the display itself', (lp.glass || lp.ring) && lp.drawsFriends === true && (lp.friends === 0 || lp.marks >= 1), JSON.stringify({ ...lp, loops: undefined }));
await shot('cockpit-844x390');

// ================================================================ a lost picture says so, pauses, and the page starts again
await page.evaluate(() => { window.__lose = window.__game.renderer.getContext().getExtension('WEBGL_lose_context'); window.__lose.loseContext(); });
await page.waitForFunction(() => /picture was lost/i.test(document.getElementById('status').textContent) && !document.getElementById('status').hidden, { timeout: 15000 }).catch(() => {});
const g1 = await page.evaluate(() => ({ words: document.getElementById('status').textContent, hidden: document.getElementById('status').hidden, paused: window.__game.paused }));
check('losing the picture shows a plain message and pauses', /picture was lost/i.test(g1.words) && !g1.hidden && g1.paused, JSON.stringify(g1));
const again = await Promise.all([
  page.waitForNavigation({ waitUntil: 'load', timeout: 60000 }).then(() => true, () => false),
  page.evaluate(() => { window.__lose.restoreContext(); }).catch(() => {}),
]);
const back = again[0] && await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 240000 }).then(() => true, () => false);
const g2 = back ? await page.evaluate(() => ({ title: !document.getElementById('start').hidden, status: document.getElementById('status').hidden, view: window.__game.store.get('view', '') })) : null;
check('when the picture comes back the game starts again by itself', !!back && g2.title && g2.status, JSON.stringify(g2));
check('...and the view chosen last time is still the one kept', !!back && g2.view === 'cockpit', JSON.stringify(g2));

}

console.log(`part ${PART} took ${Math.round((Date.now() - began) / 1000)} s`);
console.log(errors ? `${errors} page errors` : 'no page errors', '|', fails ? `${fails} checks FAILED` : 'all checks passed');
await browser.close(); server.close();
process.exit(errors || fails ? 1 : 0);
