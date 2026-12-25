// Missions 2 and 3 in headless Chrome on the small phone held sideways (667x375): the bombers of Mission 2 by touch
// (where the jet and the bombers start, one bomber put through by hand, the debrief), then Mission 3 launched by
// keyboard alone, the same ring a controller moves. About a minute. The other missions: missiontest (1),
// mission45test, mission67test. It uses ?mspeed=6: mission time (not the fight) runs six times as fast.
// Screenshots in shots/m-*.jpg.
// usage: flock -w 300 /tmp/chrome.lock node tools/mission23test.chrome.mjs [prefix for screenshots]
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { MISSIONS } from '../src/mission-data.js';          // (ids and counts come from the data, so one more mission breaks nothing here)
fs.mkdirSync('shots', { recursive: true });      // screenshots land here
const t00 = Date.now();                         // (how long the whole run takes is printed at the end: keep it under two minutes)
const root = path.resolve(import.meta.dirname, '..'), threeDir = path.resolve(import.meta.dirname, '../node_modules/three/build');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  const f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  fs.readFile(f, (err, data) => { if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); res.end(data); });
});
await new Promise(r => server.listen(0, r));
const prefix = process.argv[2] ?? 'shots/m';
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--hide-scrollbars'] });
const page = await browser.newPage();
await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await page.setRequestInterception(true);
page.on('request', req => {
  const m = req.url().match(/cdn\.jsdelivr\.net\/npm\/three@[^/]+\/build\/(.+)$/);
  if (m) return req.respond({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(threeDir, m[1])) });
  req.continue();
});
let errors = 0, failed = 0;
page.on('pageerror', err => { errors++; console.log('[pageerror]', String(err).slice(0, 600)); });
page.on('console', msg => { const t = msg.text(); if (msg.type() === 'error' && !/404|GPU stall/.test(t)) { errors++; console.log('[console error]', t.slice(0, 400)); } });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const check = (name, ok, extra = '') => { if (!ok) failed++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : extra); };
const tapEl = async sel => { const b = await (await page.$(sel)).boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await sleep(250); };
const shot = name => page.screenshot({ path: `${prefix}-${name}.jpg`, type: 'jpeg', quality: 88 });
const wait = (js, ms = 90000) => page.waitForFunction(js, { timeout: ms }).then(() => true, () => false);
// what the page looks like to the player just now
const look = () => page.evaluate(() => {
  const g = window.__game, vis = id => { const e = document.getElementById(id); return !!e && !e.hidden && e.getClientRects().length > 0; };
  const box = id => { const r = document.getElementById(id).getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]; };
  return {
    flying: document.body.classList.contains('flying'), mode: g.mode, current: g.missions.current?.id ?? null, enabled: g.combat.enabled, alive: g.combat.alive,
    start: vis('start'), panel: vis('mission'), list: vis('mission-list'), brief: vis('mission-brief'), debrief: vis('mission-debrief'), objective: vis('objective'), banner: vis('mission-banner'),
    restart: vis('restart'), enemiesRow: !document.querySelector('#menu [data-enemies]').closest('.row').hidden, menu: vis('menu'),
    goal: document.getElementById('ob-goal').textContent, count: document.getElementById('ob-count').textContent, clock: document.getElementById('ob-clock').textContent, score: document.getElementById('ob-score').textContent,
    focus: document.activeElement?.id || document.activeElement?.dataset?.mission || document.activeElement?.tagName, title: document.getElementById('db-title').textContent,
    letter: document.getElementById('db-letter').textContent, bannerText: document.getElementById('mission-banner').textContent, rows: [...document.querySelectorAll('.m-row[data-mission]')].map(b => `${b.disabled ? 'locked' : 'open'}:${b.querySelector('.best').textContent}`),
    objBox: vis('objective') ? box('objective') : null, sheet: [...document.querySelectorAll('#mission .sheet')].filter(s => !s.hidden).map(s => { const r = s.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom), innerHeight]; })[0] ?? null,
    leakBox: vis('ob-leak-box'), leaks: document.getElementById('ob-leaks').textContent, earned: vis('db-earned') ? document.getElementById('db-earned').textContent : '', scene: g.sound?.scene,
    limits: document.getElementById('br-limits').textContent, table: document.getElementById('db-table').textContent,
    saved: localStorage.getItem('sft-missions'), news: (window.__news ?? []).map(n => n[0] + (n[0] === 'mission:end' ? `(${n[1].won ? 'won ' + n[1].rank : n[1].quit ? 'quit' : 'lost'})` : '')),
  };
});
// shoot down whatever is in the sky, the way the fight itself would, until the mission is over
const sweep = async (ms = 120000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const over = await page.evaluate(() => {
      const g = window.__game, c = g.combat; let i = 0;
      for (const e of c.enemies) if (e.alive) c._kill(e, i++ % 3 === 2 ? 'gun' : 'missile');
      return !g.missions.run || g.missions.run.over;
    });
    if (over) return true;
    await sleep(200);
  }
  return false;
};

// the first mission already cleared, so the second is open (set before the game first reads its record)
await page.evaluateOnNewDocument(() => { if (!sessionStorage.getItem('fresh')) { sessionStorage.setItem('fresh', '1'); localStorage.setItem('sft-missions', JSON.stringify({ 'last-light': { cleared: true, rank: 'A', score: 8000, time: 200, fast: 200 } })); } });
await page.setViewport({ width: 667, height: 375, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&q=smooth&mspeed=6`, { waitUntil: 'load' });
await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 240000 });
console.log(`     the page was ready after ${Math.round((Date.now() - t00) / 1000)} s`);
await page.evaluate(async () => {
  const { on } = await import('/src/game.js');
  window.__news = [];
  for (const n of ['mission:start', 'mission:objective', 'mission:end']) on(n, d => window.__news.push([n, d]));
});
await sleep(400);
let s = await look();

// ---- the small phone, sideways: Mission 2, the bombers
await tapEl('#campaign'); await tapEl('.m-row[data-mission="harrow-watch"]'); s = await look();
check('667x375: the briefing fits the screen', s.sheet && s.sheet[0] >= 0 && s.sheet[1] <= s.sheet[2], JSON.stringify(s.sheet));
check('667x375: it says how many bombers may get through', /Lost if 4 bombers get through/.test(s.limits), s.limits);
await shot('15-brief-small');
await tapEl('#br-launch');
await wait('window.__game.combat.alive >= 4'); await sleep(300); s = await look();
check('667x375: Mission 2 flies, counting bombers stopped and bombers through', s.current === 'harrow-watch' && s.goal === 'Stop the bombers' && s.count === '0/2' && s.leakBox && s.leaks === '0/4' && s.objBox[0] > 250, JSON.stringify([s.current, s.goal, s.count, s.leakBox, s.leaks, s.objBox]));
const lay = await page.evaluate(() => {
  const g = window.__game, m = g.missions, f = g.flight, w = d => d - 65536 * Math.round(d / 65536);
  const dx = w(m.goal.x - f.pos.x), dz = w(m.goal.z - f.pos.z), d = Math.hypot(dx, dz);
  return {
    out: Math.round(d), nose: (dx * f.forward.x + dz * f.forward.z) / d, n: m.bombers.length, kinds: g.combat.enemies.filter(e => e.alive).map(e => e.kind).sort().join(' '),
    bombers: m.bombers.map(e => { const bx = w(m.goal.x - e.pos.x), bz = w(m.goal.z - e.pos.z), bd = Math.hypot(bx, bz); return { togo: Math.round(bd), line: (bx * e.cx + bz * e.cz) / bd, nose: (bx * e.fwd.x + bz * e.fwd.z) / bd, ahead: (w(e.pos.x - f.pos.x) * f.forward.x + w(e.pos.z - f.pos.z) * f.forward.z) }; }),
  };
});
check('667x375: the jet starts well out to sea, pointing at the island', lay.out > 26000 && lay.out < 30500 && lay.nose > 0.98, JSON.stringify(lay));
check('667x375: two bombers and two fighters, the bombers ahead of the jet and heading for the island', lay.kinds === 'fighter fighter heavy heavy' && lay.n === 2 && lay.bombers.every(b => b.togo > 20000 && b.togo < 26000 && b.line > 0.99 && b.nose > 0.9 && b.ahead > 2000), JSON.stringify(lay));
await shot('16-flying-small');
// one bomber is put at the island's door: it gets through, and is counted
// (the fight counts a bomber through within 450 m of where it was sent)
await page.evaluate(() => { const m = window.__game.missions, e = m.bombers[0]; e.pos.x = m.goal.x + 300; e.pos.z = m.goal.z; });
check('667x375: a bomber that reaches the island is counted as through', await wait('document.getElementById("ob-leaks").textContent === "1/4"', 20000) && (await page.evaluate(() => window.__game.combat.enemies.filter(e => e.alive && e.kind === 'heavy').length)) === 1, JSON.stringify(await look()));
await shot('16b-leak-small');
check('667x375: the other seven shot down wins it', await sweep() && /Mission accomplished/.test((await look()).bannerText), (await look()).bannerText);
check('then the debrief', await wait('!document.getElementById("mission-debrief").hidden', 60000));
await sleep(400); s = await look();
check('667x375: the debrief counts the bomber that got through', /Bombers through1/.test(s.table), s.table);
check('667x375: the debrief fits the screen', s.sheet && s.sheet[0] >= 0 && s.sheet[1] <= s.sheet[2], JSON.stringify(s.sheet));
await shot('17-debrief-small');

// ---- Mission 3 by keyboard alone (the same ring a controller moves): Escape back, arrows and Enter to launch
await page.keyboard.press('Escape'); await sleep(500); s = await look();
check('keys: Escape leaves the debrief for the title', s.start && !s.panel, JSON.stringify({ start: s.start, panel: s.panel }));
await tapEl('#campaign'); s = await look();
check('keys: the list opens with the ring on the newest mission', s.focus === 'wasp-season' && new RegExp(`^open:[SABC]\\d+:\\d\\d open:[SABC]\\d+:\\d\\d open:New( locked:Locked){${MISSIONS.length - 3}}$`).test(s.rows.join(' ')), `${s.focus} ${s.rows.join(' ')}`);
// (the first push of anything only brings the ring out, on the button that has the focus)
await page.keyboard.press('ArrowUp'); await sleep(200); await page.keyboard.press('Enter'); await sleep(400); s = await look();
check('keys: Enter on a mission opens its briefing', s.brief && await page.evaluate(() => document.getElementById('br-name').textContent) === 'Wasp Season', JSON.stringify({ brief: s.brief, list: s.list, focus: s.focus }));
await shot('19-brief3-small');
await page.keyboard.press('ArrowLeft'); await sleep(200); await page.keyboard.press('ArrowRight'); await sleep(200); await page.keyboard.press('Enter'); await sleep(600); s = await look();
check('keys: Enter on Launch flies it', s.flying && s.current === 'wasp-season', JSON.stringify({ flying: s.flying, current: s.current, focus: s.focus }));
check('Mission 3: the drones arrive', await wait('window.__game.combat.alive >= 4', 30000), `alive ${(await look()).alive}`);
await sleep(300); s = await look();
check('Mission 3: a count of drones against the clock', s.goal === 'Break the swarm' && s.count === '0/6' && /^[0-6]:\d\d$/.test(s.clock) && !s.leakBox, JSON.stringify([s.goal, s.count, s.clock, s.leakBox]));
await shot('20-swarm-small');
check('Mission 3: twenty-four shot down wins it', await sweep() && /Mission accomplished/.test((await look()).bannerText) && (await page.evaluate(() => window.__news.at(-1)[1].kills)) === 24, JSON.stringify(await page.evaluate(() => window.__news.at(-1)[1])));
check('then the debrief', await wait('!document.getElementById("mission-debrief").hidden', 60000));
await sleep(300); await shot('21-debrief3-small');

console.log(`     took ${Math.round((Date.now() - t00) / 1000)} s of Chrome`);
console.log('final', JSON.stringify({ news: (await look()).news.length, saved: (await look()).saved }), 'errors:', errors, failed ? `${failed} FAILED` : 'all passed');
await browser.close(); server.close();
process.exit(failed || errors ? 1 : 0);
