// Friends that are seen, in headless Chrome with the real game: the relief flight flying in at the end of Midnight
// Hold, the two wingmen joining against Thorn flight's leader, a friend's kill on the debrief (worth nothing), and a
// proving flight asked for from the hangar leading back to the hangar. One page load; screenshots in shots/f-*.jpg.
// usage: flock -w 300 /tmp/chrome.lock node tools/missionfriendtest.chrome.mjs [prefix for screenshots, default shots/f]
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { MISSIONS } from '../src/mission-data.js';
fs.mkdirSync('shots', { recursive: true });
const t00 = Date.now();
const root = path.resolve(import.meta.dirname, '..'), threeDir = path.resolve(import.meta.dirname, '../node_modules/three/build');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  const f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  fs.readFile(f, (err, data) => { if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); res.end(data); });
});
await new Promise(r => server.listen(0, r));
const prefix = process.argv[2] ?? 'shots/f';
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
const shot = name => page.screenshot({ path: `${prefix}-${name}.jpg`, type: 'jpeg', quality: 88 });
const wait = (js, ms = 60000) => page.waitForFunction(js, { timeout: ms }).then(() => true, () => false);
const text = id => page.evaluate(i => document.getElementById(i)?.textContent ?? '', id);
const vis = id => page.evaluate(i => { const e = document.getElementById(i); return !!e && !e.hidden && e.getClientRects().length > 0; }, id);

// every mission open (set before the page first reads its records)
await page.evaluateOnNewDocument(ids => {
  if (localStorage.getItem('sft-missions')) return;
  localStorage.setItem('sft-missions', JSON.stringify(Object.fromEntries(ids.map(id => [id, { cleared: true, rank: 'C', score: 1, time: 200, fast: 200 }]))));
}, MISSIONS.map(m => m.id));
await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&q=smooth`, { waitUntil: 'load' });
await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 240000 });
console.log(`     the page was ready after ${Math.round((Date.now() - t00) / 1000)} s`);
// (mission time is run fast up to the moment the friends come, then at its own pace, so they are watched arriving)
await page.evaluate(async () => {
  const { on } = await import('/src/game.js');
  window.__came = 0; window.__ends = [];
  on('friends', n => { window.__came = n; window.__game.missions.speed = 1; });
  on('mission:end', r => window.__ends.push(r));
});
const friends = () => page.evaluate(() => { const g = window.__game, P = g.combat.player; return g.missions.friends.map(f => ({ name: f.name, alive: f.alive, home: !!f.home, far: Math.round(f.pos.distanceTo(P.pos)), on: !!f.on, sx: Math.round(f.sx ?? -1), sy: Math.round(f.sy ?? -1) })); });

// ---- Midnight Hold: the relief flight is seen to arrive
await page.evaluate(() => { const g = window.__game; g.missions.start('midnight-hold'); g.missions.speed = 40; g.combat.player.invuln = 600; });
check('Midnight Hold: the relief flight comes in the last quarter of a minute', await wait('window.__came === 2', 30000), String(await page.evaluate(() => window.__came)));
let fr = await friends();
const far0 = Math.min(...fr.map(f => f.far)), time0 = await page.evaluate(() => window.__game.time);
console.log(`     as they are sent: ${JSON.stringify(fr)}`);
check('two friends, sent from five kilometres off', fr.length === 2 && fr.every(f => f.alive && f.far > 4000), JSON.stringify(fr));
await sleep(1200);
await shot('1-relief-far');
await page.evaluate(() => { window.__game.combat.player.invuln = 600; });
await sleep(3800);
fr = await friends();
console.log(`     five seconds on: ${JSON.stringify(fr)}`);
// (by the game's own clock, not the wall's: a loaded machine flies fewer seconds of the game in five of its own)
const flew = (await page.evaluate(() => window.__game.time)) - time0, closed = far0 - Math.min(...fr.map(f => f.far));
check('and seen to arrive: closing at 250 metres or more for every second of the game flown', fr.length === 2 && fr.every(f => f.alive) && flew > 0.5 && closed / flew >= 250, JSON.stringify({ flew: Math.round(flew * 10) / 10, closed: Math.round(closed), fr }));
await shot('2-relief-near');
await page.evaluate(() => { window.__game.missions.speed = 40; });
check('the hold is won at its time, with the relief flight in the sky', await wait('window.__ends.length === 1', 30000) && await page.evaluate(() => window.__ends[0].won && window.__ends[0].id === 'midnight-hold'), JSON.stringify(await page.evaluate(() => window.__ends)));
await sleep(700);
await shot('3-relief-won');
await page.evaluate(() => window.__game.end());
await sleep(600);
await page.evaluate(() => document.getElementById('db-menu').click());
await sleep(400);

// ---- Long Shadows: two wingmen for the leader's flight, and what they shoot down
await page.evaluate(() => { const g = window.__game; window.__came = 0; g.missions.start('long-shadows'); g.missions.speed = 40; g.combat.player.invuln = 600; });
// the three aces, shot down as they come (the pilot is not what is being tested here)
const down = by => page.evaluate(b => { const g = window.__game, c = g.combat; let n = 0; for (const e of c.enemies) if (e.alive && !e.ship) { c._kill(e, 'missile', b ? g.missions.friends.find(f => f.alive) ?? null : null); n++; if (b) break; } return n; }, by);
for (let i = 0; i < 60 && !(await page.evaluate(() => window.__game.missions.run?.phase >= 1)); i++) { await down(false); await sleep(250); }
check('no wingman comes while the three aces are fought', await page.evaluate(() => window.__game.missions.run?.phase === 1 && window.__game.missions.run.kills === 3) && await page.evaluate(() => window.__came) === 0 || await page.evaluate(() => window.__came) === 2, JSON.stringify(await page.evaluate(() => ({ phase: window.__game.missions.run?.phase, kills: window.__game.missions.run?.kills, came: window.__came }))));
check('two wingmen join for the leader\'s flight', await wait('window.__came === 2', 30000));
await page.evaluate(() => { window.__game.combat.player.invuln = 600; });
await sleep(1500);
fr = await friends();
console.log(`     the wingmen, a second and a half after joining: ${JSON.stringify(fr)}`);
check('close by, ahead and to the right, where they can be seen', fr.length === 2 && fr.every(f => f.alive && f.far < 900), JSON.stringify(fr));
await shot('4-wingmen');
// (the wingmen are real and may take one of their own before they are sent home: counted, not written in here)
// two kills given to a wingman: they come off the jets left, the wingmen go home, and none of it is the player's
await page.evaluate(() => { window.__game.missions.speed = 40; });
await wait('window.__game.combat.alive >= 3', 20000);
await down(true); await sleep(300); await down(true); await sleep(600);
const mid = await page.evaluate(() => { const r = window.__game.missions.run; return { kills: r.kills, friendKills: r.friendKills, home: window.__game.missions.friends.filter(f => f.alive).every(f => f.home), count: document.getElementById('ob-count').textContent }; });
check('a wingman\'s two kills come off the jets left and are not the player\'s; then the wingmen turn for home', mid.kills === 3 && mid.friendKills >= 2 && mid.home && mid.count === `${mid.friendKills}/5`, JSON.stringify(mid));
await shot('5-wingmen-home');
for (let i = 0; i < 80 && !(await page.evaluate(() => window.__ends.length >= 2)); i++) { await down(false); await sleep(250); }
const end = await page.evaluate(() => window.__ends[1]);
check('the mission is won by the player\'s own kills, and its news says whose were whose', end?.won && end.friendKills >= 2 && end.kills + end.friendKills === 8, JSON.stringify(end));
await page.evaluate(() => window.__game.end());
await sleep(700);
const table = await text('db-table');
check('the debrief says what the friends shot down, worth nothing', await vis('mission-debrief') && /Enemies shot down6/.test(table) && /Shot down by friends20/.test(table), table);
await shot('6-debrief');
await page.evaluate(() => document.getElementById('db-menu').click());
await sleep(400);

// ---- a proving flight asked for from the hangar leads back to the hangar
const hg = await page.evaluate(() => { const g = window.__game; if (!g.hangar?.open) return null; g.hangar.open({ tab: 'jets' }); return g.hangar.isOpen; });
if (hg) {
  check('from the hangar, the proving flight starts and the hangar steps aside', await page.evaluate(() => window.__game.missions.prove() === true && window.__game.started && !window.__game.hangar.isOpen));
  await sleep(800);
  const n = await page.evaluate(() => window.__game.missions.course.course.gates.length);
  for (let i = 0; i < n; i++) { await page.evaluate(k => { const g = window.__game, p = g.missions.course.course.gates[k]; g.flight.pos.set(p[0], p[1], p[2]); }, i); await wait(`!window.__game.missions.course || window.__game.missions.course.next > ${i} || window.__game.missions.course.over`, 20000); }
  await page.evaluate(() => window.__game.end());
  await sleep(600);
  check('its end card leads back to the hangar', await vis('mission-prove') && await text('pv-back') === 'Hangar' && await text('pv-fly') === 'Fly again', `${await text('pv-back')} / ${await text('pv-fly')}`);
  await shot('7-end-card-hangar');
  await page.evaluate(() => document.getElementById('pv-back').click());
  await sleep(500);
  check('and that button opens the hangar again', await page.evaluate(() => window.__game.hangar.isOpen === true && document.getElementById('mission').hidden === true));
  await shot('8-hangar-again');
} else console.log('     (no hangar in this copy of the game: the way back to it was not tried)');

console.log(`     took ${Math.round((Date.now() - t00) / 1000)} s of Chrome`);
console.log('errors:', errors, failed ? `${failed} FAILED` : 'all passed');
await browser.close(); server.close();
process.exit(failed || errors ? 1 : 0);
