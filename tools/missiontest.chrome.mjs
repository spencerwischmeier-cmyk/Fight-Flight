// Plays the campaign by touch in headless Chrome: Campaign, briefing, Launch, the three phases of Mission 1 (the
// enemies are shot down for it), the debrief, then Restart, Main menu, a lost mission and a look in portrait.
// usage: flock /tmp/chrome.lock node tools/missiontest.chrome.mjs [prefix for screenshots, default shots/m] [fight]
// With `fight`, a stand-in pilot then flies the start of Mission 1 with real missiles (about three minutes more).
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
fs.mkdirSync('shots', { recursive: true });      // screenshots land here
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
    letter: document.getElementById('db-letter').textContent, bannerText: document.getElementById('mission-banner').textContent, rows: [...document.querySelectorAll('.m-row')].map(b => `${b.disabled ? 'locked' : 'open'}:${b.querySelector('.best').textContent}`),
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

await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&q=smooth&mspeed=6`, { waitUntil: 'load' });
await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 240000 });
await sleep(600);
await page.evaluate(async () => {
  localStorage.removeItem('sft-missions');
  const { on } = await import('/src/game.js');
  window.__news = [];
  for (const n of ['mission:start', 'mission:objective', 'mission:end']) on(n, d => window.__news.push([n, d]));
});
await page.reload({ waitUntil: 'load' });          // (so the game starts from an empty record)
await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 240000 });
await page.evaluate(async () => {
  const { on } = await import('/src/game.js');
  window.__news = [];
  for (const n of ['mission:start', 'mission:objective', 'mission:end']) on(n, d => window.__news.push([n, d]));
});
await sleep(400);
let s = await look();
check('the title screen shows Campaign', await page.evaluate(() => !document.getElementById('campaign').hidden) && s.start);
await shot('1-title');

// ---- list, briefing, launch
await tapEl('#campaign'); s = await look();
check('Campaign opens the mission list over the title scene', s.panel && s.list && !s.start && !s.flying, JSON.stringify(s));
check('the briefing music is chosen for the mission list', s.scene === 'brief', s.scene);
check('five missions: the first open, the others locked', s.rows.join(' ') === 'open:New locked:Locked locked:Locked locked:Locked locked:Locked', s.rows.join(' '));
check('the focus starts on the first mission', s.focus === 'last-light', s.focus);
check('the list fits the screen', s.sheet && s.sheet[0] >= 0 && s.sheet[1] <= s.sheet[2], JSON.stringify(s.sheet));
await shot('2-list');
await tapEl('.m-row[data-mission="last-light"]'); s = await look();
check('picking a mission shows its briefing, with the focus on Launch', s.brief && !s.list && s.focus === 'br-launch', JSON.stringify({ brief: s.brief, focus: s.focus }));
check('the briefing fits the screen', s.sheet && s.sheet[0] >= 0 && s.sheet[1] <= s.sheet[2], JSON.stringify(s.sheet));
check('the briefing says the difficulty and the limits', /^Normal\. Time limit 9:00\. You can be shot down 3 times/.test(s.limits), s.limits);
await shot('3-brief');
await tapEl('#br-launch'); await sleep(500); s = await look();
check('Launch starts the mission', s.flying && s.mode === 'mission' && s.current === 'last-light' && !s.enabled && !s.panel && s.objective, JSON.stringify(s));
check('the scouts arrive', await wait('window.__game.combat.alive === 2'), `alive ${(await look()).alive}`);
await sleep(300); s = await look();
check('the objective readout shows the goal, the count, the clock and the score', s.goal === 'Shoot down the scouts' && s.count === '0/2' && /^\d:\d\d$/.test(s.clock) && s.score === '0', JSON.stringify([s.goal, s.count, s.clock, s.score]));
check('the readout sits between the readouts and the view buttons', s.objBox && s.objBox[0] > 270 && s.objBox[2] < 844 - 150 && s.objBox[3] < 70, JSON.stringify(s.objBox));
await shot('4-flying');
await tapEl('#btn-menu'); await sleep(300); s = await look();
check('the pause menu offers Restart and hides the Enemy jets row', s.menu && s.restart && !s.enemiesRow, JSON.stringify({ menu: s.menu, restart: s.restart, row: s.enemiesRow }));
await shot('5-pause');
await tapEl('#resume');

// ---- the three phases, the moment, the debrief
check('all three phases can be flown to the end', await sweep(), JSON.stringify(await look()));
check('"Mission accomplished" comes up', await wait('!document.getElementById("mission-banner").hidden', 20000) && /Mission accomplished/.test((await look()).bannerText), (await look()).bannerText);
await shot('6-won');
check('then the debrief', await wait('!document.getElementById("mission").hidden && !document.getElementById("mission-debrief").hidden', 60000));
await sleep(400); s = await look();
check('the debrief: accomplished, a rank, the title words out of the way, the focus on Next mission',
  s.debrief && !s.flying && !s.start && s.title === 'Mission accomplished' && /^[SABC]$/.test(s.letter) && s.focus === 'db-next' && !s.objective && !s.banner, JSON.stringify(s));
check('the debrief has its own music, and says what was earned when the hangar pays', s.scene === 'debrief' && (!(await page.evaluate(() => !!window.__game.progress)) || /credits earned/.test(s.earned)), JSON.stringify([s.scene, s.earned]));
check('the debrief fits the screen', s.sheet && s.sheet[0] >= 0 && s.sheet[1] <= s.sheet[2], JSON.stringify(s.sheet));
check('the news went out: start, objectives, end', s.news[0] === 'mission:start' && s.news.filter(n => n === 'mission:objective').length >= 6 && /^mission:end\(won [SABC]\)$/.test(s.news.at(-1)), s.news.join(' '));
check('the win is saved', /"last-light":\{"cleared":true,"rank":"[SABC]","score":\d+/.test(s.saved ?? ''), s.saved);
const ended = await page.evaluate(() => window.__news.at(-1)[1]);
check('mission:end carries the whole result', ended.id === 'last-light' && ended.won && ended.kills === 9 && ended.score > 7000 && ended.time > 0 && ended.damage === 0 && ended.losses === 0, JSON.stringify(ended));
await shot('7-debrief');
await tapEl('#db-next'); s = await look();
check('Next mission goes to the next briefing', s.brief && await page.evaluate(() => document.getElementById('br-name').textContent) === 'Harrow Watch');
await shot('8-brief2');
await tapEl('#br-back'); s = await look();
check('the list now shows the rank and has opened Mission 2', s.list && /^open:[SABC]\d+:\d\d open:New locked:Locked locked:Locked locked:Locked$/.test(s.rows.join(' ')), s.rows.join(' '));
await shot('9-list2');

// ---- Restart and Main menu from the pause menu
await tapEl('.m-row[data-mission="last-light"]'); await tapEl('#br-launch');
await wait('window.__game.combat.alive === 2');
await page.evaluate(() => { const c = window.__game.combat; c._kill(c.enemies.find(e => e.alive), 'missile'); });
await sleep(400);
const before = (await look()).count;
await tapEl('#btn-menu'); await sleep(200); await tapEl('#restart'); await sleep(600); s = await look();
check('Restart begins the same mission again from the top', before === '1/2' && s.flying && s.current === 'last-light' && !s.menu && !s.debrief && (s.count === '' || s.count === '0/2') && s.news.filter(n => !/objective/.test(n)).slice(-2).join(' ') === 'mission:end(quit) mission:start', JSON.stringify([before, s.count, s.alive, s.news.slice(-4)]));
await tapEl('#btn-menu'); await sleep(200); await tapEl('#quit'); await sleep(400); s = await look();
check('Main menu leaves the mission and tidies up', !s.flying && s.start && !s.panel && !s.objective && s.current === null && s.news.at(-1) === 'mission:end(quit)', JSON.stringify(s));
check('and the pause menu is back to normal for free flight', await page.evaluate(() => document.getElementById('restart').hidden && !document.querySelector('#menu [data-enemies]').closest('.row').hidden));
await tapEl('#fly'); await sleep(500); s = await look();
check('free flight is as it was: endless waves, no objective', s.flying && s.mode === 'free' && s.enabled && !s.objective && s.current === null && !s.restart, JSON.stringify(s));
await page.evaluate(() => window.__game.end());

// ---- a lost mission, flown in portrait
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await sleep(600);
await tapEl('#campaign'); await shot('10-list-portrait');
await tapEl('.m-row[data-mission="last-light"]'); s = await look();
check('portrait: the briefing fits the screen', s.sheet && s.sheet[0] >= 0 && s.sheet[1] <= s.sheet[2], JSON.stringify(s.sheet));
await shot('11-brief-portrait');
await tapEl('#br-launch');
await wait('window.__game.combat.alive === 2'); await sleep(300);
await shot('12-flying-portrait');
await page.evaluate(() => { window.__game.combat.player.losses = 4; });
check('shot down too often: "Mission failed" comes up', await wait('!document.getElementById("mission-banner").hidden', 20000) && /Mission failed/.test((await look()).bannerText), (await look()).bannerText);
await shot('13-lost-portrait');
check('then the debrief', await wait('!document.getElementById("mission-debrief").hidden', 60000));
await sleep(400); s = await look();
check('the debrief says failed, with no rank and the focus on Fly again', s.title === 'Mission failed' && s.letter === 'Lost' && s.focus === 'db-again' && s.news.at(-1) === 'mission:end(lost)', JSON.stringify([s.title, s.letter, s.focus, s.news.at(-1)]));
check('portrait: the debrief fits the screen', s.sheet && s.sheet[0] >= 0 && s.sheet[1] <= s.sheet[2], JSON.stringify(s.sheet));
await shot('14-debrief-lost-portrait');
await tapEl('#db-menu'); s = await look();
check('Main menu closes the debrief and the title words come back', s.start && !s.panel && !s.flying, JSON.stringify(s));

// ---- the small phone, sideways: Mission 2, the bombers
await page.setViewport({ width: 667, height: 375, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await sleep(500);
check('back on the title the title music is chosen again', (await look()).scene === 'title', (await look()).scene);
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
check('keys: the list opens with the ring on the newest mission', s.focus === 'wasp-season' && /^open:[SABC]\d+:\d\d open:[SABC]\d+:\d\d open:New locked:Locked locked:Locked$/.test(s.rows.join(' ')), `${s.focus} ${s.rows.join(' ')}`);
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

// ---- a real fight: a stand-in pilot flies the start of Mission 1 with real missiles, at the mission's real pace
if (process.argv[3] === 'fight') {
await tapEl('#db-menu');
await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await sleep(500);
await page.evaluate(() => {
  const g = window.__game, c = g.combat, f = g.flight, poll = g.controls.poll.bind(g.controls);
  g.missions.speed = 1;
  g.controls.poll = dt => {
    const inp = poll(dt), t = c.target;
    if (!g.started || !g.missions.run) return inp;
    inp.x = 0; inp.y = 0; inp.boost = 0; inp.brake = 0;
    if (t) {           // steer by where the target sits from the cockpit; fire when the box is red
      const vx = t.pos.x - f.pos.x, vy = t.pos.y - f.pos.y, vz = t.pos.z - f.pos.z, d = Math.hypot(vx, vy, vz), dot = v => vx * v.x + vy * v.y + vz * v.z;
      const ex = Math.atan2(dot(f.right), dot(f.forward)), ey = Math.asin(Math.max(-1, Math.min(1, dot(f.up) / Math.max(d, 1))));
      inp.x = Math.max(-1, Math.min(1, ex * 3)); inp.y = Math.max(-1, Math.min(1, ey * 3));
      if (d > 2600 && Math.abs(ex) < 0.5) inp.boost = 1;
      if (d < 900 && Math.abs(ex) > 0.6) inp.brake = 1;
      if (c.locked) c.fireMissile();
    }
    if (f.pos.y < 500 && f.forward.y < 0.1) { inp.y = f.up.y > 0 ? 1 : -1; inp.x = 0; }
    if (c.inbound > 0 && c.player.flares > 0) for (const m of c.missiles) if (m.alive && !m.mine && m.pos.distanceTo(f.pos) < 1100) { c.flare(); break; }
    return inp;
  };
});
await tapEl('#campaign'); await tapEl('.m-row[data-mission="last-light"]'); await tapEl('#br-launch');
const t1 = Date.now();
const scouts = await wait('window.__game.missions.run && window.__game.missions.run.phase >= 1', 150000);
const fight = await page.evaluate(() => { const g = window.__game, r = g.missions.run, P = g.combat.player; return r && { phase: r.phase, missionKills: r.kills, combatKills: P.kills, points: r.points, time: Math.round(r.time), damage: P.damage, losses: P.losses, ammo: P.ammo }; });
check('a real fight: the stand-in shoots the scouts down with missiles and the mission moves on', scouts && fight.missionKills >= 2 && fight.missionKills === fight.combatKills && fight.points >= 1000, JSON.stringify(fight));
console.log(`     stand-in after ${Math.round((Date.now() - t1) / 1000)} s of real time: ${JSON.stringify(fight)}`);
await shot('18-real-fight');
await page.evaluate(() => window.__game.end());
}

console.log('final', JSON.stringify({ news: (await look()).news.length, saved: (await look()).saved }), 'errors:', errors, failed ? `${failed} FAILED` : 'all passed');
await browser.close(); server.close();
process.exit(failed || errors ? 1 : 0);
