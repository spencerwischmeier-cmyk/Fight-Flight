// Missions 6 and 7 and the end of the campaign in headless Chrome, kept short (about a minute): the list of nine,
// the strike's briefing with the aircraft being flown and the way to the hangar and back, the strike flown (targets
// on the real island, the radar first, a fuel tank taking its neighbours), the last mission run fast, the closing
// screen, and the list showing the campaign as done. Screenshots in shots/r-*.jpg. (Measured at 122 s on the
// shared build machine, before seven of its thirteen pictures and three changes of screen size were dropped and
// the page was drawn one pixel to the point, not two, which a software renderer feels; it prints how long it took.)
// usage: flock -w 300 /tmp/chrome.lock node tools/mission67test.chrome.mjs [prefix for screenshots, default shots/r]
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
const prefix = process.argv[2] ?? 'shots/r';
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--hide-scrollbars'] });
const page = await browser.newPage();
await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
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

const vis = id => page.evaluate(i => { const e = document.getElementById(i); return !!e && !e.hidden && e.getClientRects().length > 0; }, id);
const text = id => page.evaluate(i => document.getElementById(i)?.textContent ?? '', id);
const fits = () => page.evaluate(() => { const s = [...document.querySelectorAll('#mission .sheet')].find(x => !x.hidden); if (!s) return false; const r = s.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight + 1 && r.left >= 0 && r.right <= innerWidth + 1; });
const fly = () => page.evaluate(() => {
  const g = window.__game, m = g.missions, c = g.combat;
  return { flying: document.body.classList.contains('flying'), current: m.current?.id ?? null, sky: g.scenery?.sky, ships: c.shipsAlive, jets: c.alive, cargo: m.cargo.length, marks: m.marks.map(p => p.name).join(','),
    goal: m.goal ? { name: m.goal.name, base: m.goal.base } : null, over: !m.run || m.run.over };
});
// sink and shoot down whatever there is, the way the fight itself would, until the mission is over
const sweep = async (ms = 60000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const over = await page.evaluate(() => { const g = window.__game, c = g.combat; for (const e of c.enemies) if (e.alive) c._kill(e, 'missile'); return !g.missions.run || g.missions.run.over; });
    if (over) return true;
    await sleep(200);
  }
  return false;
};


// the first five missions already cleared, so the sixth is open (set before the page first reads its record)
await page.evaluateOnNewDocument(() => { if (!localStorage.getItem('sft-missions')) localStorage.setItem('sft-missions', JSON.stringify({ 'last-light': { cleared: true, rank: 'S', score: 9100, time: 110, fast: 96 }, 'harrow-watch': { cleared: true, rank: 'B', score: 9300, time: 140 }, 'wasp-season': { cleared: true, rank: 'A', score: 10100, time: 171, fast: 171 }, 'salt-road': { cleared: true, rank: 'C', score: 6900, time: 162, fast: 150 }, 'midnight-hold': { cleared: true, rank: 'A', score: 9700, time: 185, fast: 185 },
  // (the two after the seventh, won before: so the seventh is the win that finishes the campaign)
  'slow-freight': { cleared: true, rank: 'A', score: 14000, time: 204, fast: 204 }, 'low-tide': { cleared: true, rank: 'B', score: 4000, time: 130, fast: 130 } })); });
await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&q=smooth&mspeed=6`, { waitUntil: 'load' });
await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 240000 });
console.log(`     the page was ready after ${Math.round((Date.now() - t00) / 1000)} s`);
await page.evaluate(async () => { const { on } = await import('/src/game.js'); window.__news = []; for (const n of ['mission:end', 'campaign:done']) on(n, d => window.__news.push([n, d])); });
await sleep(300);
const sheet = () => page.evaluate(() => { const s = [...document.querySelectorAll('#mission .sheet')].find(x => !x.hidden); const r = s?.getBoundingClientRect(); return r ? `${s.id} ${Math.round(r.top)} to ${Math.round(r.bottom)} of ${innerHeight}` : 'none'; });

// ---- the list
await tapEl('#campaign');
const rows = await page.evaluate(() => [...document.querySelectorAll('.m-row[data-mission]')].map(b => `${b.disabled ? 'locked' : 'open'}:${b.querySelector('.best').textContent}`).join(' '));
check('the list has every mission, the sixth open and the seventh locked', rows.startsWith('open:S1:36 open:B2:20 open:A2:51 open:C2:30 open:A3:05 open:New locked:Locked') && rows.split(' ').length === MISSIONS.length, rows);
check('the ring starts on the newest mission', await page.evaluate(() => document.activeElement?.dataset?.mission) === 'cold-morning');
check('the list of nine fits a phone held sideways', await fits(), await sheet());
check('every row is tall enough for a thumb', await page.evaluate(() => [...document.querySelectorAll('.m-row[data-mission]')].every(b => b.getBoundingClientRect().height >= 44)));
check('a campaign still under way does not say it is complete', !/Complete/.test(await text('list-sub')) && !(await vis('list-end')), await text('list-sub'));
await shot('1-list7');

// ---- the strike's briefing: the aircraft, the advice, and the way to the hangar and back
await tapEl('.m-row[data-mission="cold-morning"]');
const jet = await text('br-jet'), suits = await text('br-suits');
check('the briefing names the aircraft being flown', await vis('br-jet') && /^Aircraft: \S/.test(jet), jet);
check('and gives a line of advice about what suits the mission', await vis('br-suits') && /Tough and well armed/.test(suits), suits);
check('the briefing lists the radar first', /radar/i.test(await text('br-plan')) && /Stonewake/.test(await text('br-words')), await text('br-plan'));
check('the briefing fits', await fits(), await sheet());
await shot('2-brief6');
check('Change aircraft is there, big enough for a thumb', await vis('br-change') && await page.evaluate(() => { const r = document.getElementById('br-change').getBoundingClientRect(); return r.height >= 44 && r.width >= 44; }));
await tapEl('#br-change'); await sleep(250);
check('it opens the hangar on its Jets tab', await vis('hangar') && !(await vis('mission')) && await page.evaluate(() => !!document.activeElement?.dataset?.jet || !!document.querySelector('#hangar [data-jet]')?.getClientRects().length), await page.evaluate(() => document.activeElement?.outerHTML?.slice(0, 120)));
await page.evaluate(() => window.__game.hangar.close()); await sleep(250);
check('closing the hangar comes back to the same briefing', await vis('mission-brief') && !(await vis('hangar')) && !(await vis('start')) && await text('br-name') === 'Cold Morning' && await page.evaluate(() => document.activeElement?.id) === 'br-launch', `${await text('br-name')} ${await page.evaluate(() => document.activeElement?.id)}`);
// (a briefing held upright, aircraft line and all, is looked at in tools/mission45test.chrome.mjs)

// ---- the strike flown
await tapEl('#br-launch');
check('eight targets are built', await wait('window.__game.combat.sitesAlive === 8 && window.__game.missions.targets.length === 8', 30000), await page.evaluate(() => `${window.__game.combat.sitesAlive} sites, ${window.__game.missions.targets.length} targets`));
await sleep(500);
const st = await page.evaluate(() => {
  const g = window.__game, m = g.missions, H = g.scenery.heightAt, isle = g.scenery.islands.find(i => i.name === 'Stonewake');
  const wrap = d => d - 65536 * Math.round(d / 65536);
  return { sky: g.scenery.sky, current: m.current?.id, marks: m.marks.map(p => p.name).join(','), goal: m.goal?.name, jets: g.combat.alive,
    out: Math.round(Math.hypot(wrap(g.flight.pos.x - isle.x), wrap(g.flight.pos.z - isle.z))),
    sites: m.targets.map(e => ({ kind: e.kind, h: Math.round(H(e.pos.x, e.pos.z)), far: Math.round(Math.hypot(wrap(e.pos.x - isle.x), wrap(e.pos.z - isle.z))) })) };
});
check('Mission 6: dawn, 13 km out from Stonewake, and the display is told where the island is', st.current === 'cold-morning' && st.sky === 'dawn' && st.goal === 'Stonewake' && st.marks === 'Stonewake' && Math.abs(st.out - 13000) < 2500, JSON.stringify({ ...st, sites: undefined }));
check('every target stands on the island, on dry ground', st.sites.length === 8 && st.sites.every(s => s.h > 20 && s.far < 1500), JSON.stringify(st.sites));
check('the readout asks for the radar first', await text('ob-goal') === 'Knock out the radar' && await text('ob-count') === '0/1' && !(await vis('ob-leak-box')), `${await text('ob-goal')} ${await text('ob-count')}`);
// the jet is put where the island can be seen, for the picture
await page.evaluate(() => { const g = window.__game, m = g.missions, fl = g.flight; fl.pos.set(m.goal.x - 0.727 * 3200, 900, m.goal.z + 0.686 * 3200); fl.heading = Math.atan2(-0.727, 0.686); fl.levelOut(); if (g.rig) g.rig.started = false; g.combat.player.invuln = 600; });
await sleep(900);
await shot('5-strike');
await page.evaluate(() => { const c = window.__game.combat; c._kill(window.__game.missions.targets.find(e => e.kind === 'radar'), 'missile'); });
check('the radar down: now every target, counted from one', await wait('document.getElementById("ob-goal").textContent === "Destroy the targets" && document.getElementById("ob-count").textContent === "1/8"', 15000), `${await text('ob-goal')} ${await text('ob-count')}`);
await page.evaluate(() => { const c = window.__game.combat; c._kill(window.__game.missions.targets.find(e => e.kind === 'fuel'), 'missile'); });
check('one fuel tank takes the other and the gun beside them: 4/8', await wait('document.getElementById("ob-count").textContent === "4/8"', 15000), await text('ob-count'));
check('the rest destroyed wins it', await sweep() && /Mission accomplished/.test(await text('mission-banner')), await text('mission-banner'));
check('then the debrief', await wait('!document.getElementById("mission-debrief").hidden', 60000));
await sleep(300);
const table = await text('db-table');
check('the debrief counts targets destroyed', /Targets destroyed8/.test(table) && !/Ships|Bombers/.test(table), table);
check('the last mission is now open, and the debrief fits', await text('db-next') === 'Next mission' && /Long Shadows is now open/.test(await text('db-note')) && await fits(), `${await text('db-note')} ${await sheet()}`);

// ---- the last mission, run fast
await tapEl('#db-next');
check('its briefing: dusk over Sable Reach, and advice to bring something that turns', await text('br-name') === 'Long Shadows' && /Sable Reach/.test(await text('br-sub')) && /turning/.test(await text('br-suits')) && await fits(), `${await text('br-sub')} ${await sheet()}`);
await tapEl('#br-launch');
check('the first ace arrives alone', await wait('window.__game.combat.alive === 1', 30000) && await page.evaluate(() => window.__game.combat.enemies.find(e => e.alive)?.kind) === 'ace');
check('the readout counts the three aces', await text('ob-goal') === 'Beat the three aces' && await text('ob-count') === '0/3', `${await text('ob-goal')} ${await text('ob-count')}`);
await page.evaluate(() => { window.__game.combat.player.invuln = 600; });
check('the whole of Thorn flight down wins it', await sweep() && /Mission accomplished/.test(await text('mission-banner')), await text('mission-banner'));
check('then the debrief', await wait('!document.getElementById("mission-debrief").hidden', 60000));
await sleep(300);
const end7 = await page.evaluate(() => window.__news.filter(n => n[0] === 'mission:end').at(-1)?.[1]), done = await page.evaluate(() => window.__news.filter(n => n[0] === 'campaign:done').map(n => n[1]));
check('eight jets down (six aces, two fighters: a wingman may have had one of them), and the rest of the game is told the campaign is done, once', end7?.id === 'long-shadows' && end7.won && end7.kills + (end7.friendKills ?? 0) === 8 && done.length === 1 && done[0].missions === 9, JSON.stringify([end7, done]));
check('the debrief leads on to the campaign report', await vis('db-next') && await text('db-next') === 'Campaign report' && await page.evaluate(() => document.activeElement?.id) === 'db-next' && /campaign is complete/.test(await text('db-note')) && await fits(), `${await text('db-next')} ${await text('db-note')} ${await sheet()}`);

// ---- the closing screen
await tapEl('#db-next');
const endText = await text('mission-end');
check('the closing screen: Sundial, the overall rank, the totals and a line for each mission', await vis('mission-end') && /Sundial/.test(endText) && /Overall rank/.test(endText) && /points/.test(await text('end-total')) && await page.evaluate(() => document.getElementById('end-table').children.length) === MISSIONS.length * 5 && /Last Light/.test(endText) && /Long Shadows/.test(endText), endText.slice(0, 300));
check('the overall rank is the lowest of them all', await text('end-letter') === 'C', await text('end-letter'));
check('the closing screen fits a phone held sideways', await fits(), await sheet());
await shot('10-end');
await page.evaluate(() => document.body.classList.add('pad')); await sleep(100);
check('and still fits with the controller hint showing', await fits(), await sheet());
await page.evaluate(() => document.body.classList.remove('pad'));
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); await sleep(400);
check('and a phone held upright', await fits(), await sheet());
await shot('11-end-portrait');
await page.setViewport({ width: 667, height: 375, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); await sleep(400);
check('and a small phone', await fits(), await sheet());
await tapEl('#end-list');
check('the list says the campaign is complete and offers the report again', await vis('mission-list') && await vis('list-sub') && /Complete/.test(await text('list-sub')) && await vis('list-end') && await page.evaluate(() => [...document.querySelectorAll('.m-row[data-mission]')].every(b => !b.disabled)), await text('list-sub'));
check('the finished list fits a small phone', await fits(), await sheet());
await shot('13-list-done');
await tapEl('#list-end');
check('the report opens from the list too', await vis('mission-end'));
await tapEl('#end-menu'); await sleep(400);
check('and Main menu goes back to the title', await vis('start') && !(await vis('mission')));

console.log(`     took ${Math.round((Date.now() - t00) / 1000)} s of Chrome`);
console.log('errors:', errors, failed ? `${failed} FAILED` : 'all passed');
await browser.close(); server.close();
process.exit(failed || errors ? 1 : 0);
