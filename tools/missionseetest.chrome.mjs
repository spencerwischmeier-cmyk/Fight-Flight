// Round 8, the things round 7 built and nobody had seen in a browser, in one page load (about a minute and a half):
// the campaign report's "Fly it again on Hard" button, Salt Road's friendly pair going in on the convoy and being sent
// home by the fight's own sendHome, and the range's first five seconds: its opening words, a notice asked for while
// they are up, and how many of its eighteen targets carry a name. Screenshots in shots/s-*.jpg.
// usage: flock -w 300 /tmp/chrome.lock node tools/missionseetest.chrome.mjs [prefix for screenshots, default shots/s]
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
const prefix = process.argv[2] ?? 'shots/s';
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

const vis = id => page.evaluate(i => { const e = document.getElementById(i); return !!e && !e.hidden && e.getClientRects().length > 0; }, id);
const text = id => page.evaluate(i => document.getElementById(i)?.textContent ?? '', id);
const fits = () => page.evaluate(() => { const s = [...document.querySelectorAll('#mission .sheet')].find(x => !x.hidden); if (!s) return false; const r = s.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight + 1 && r.left >= 0 && r.right <= innerWidth + 1; });
const IDS = MISSIONS.map(m => m.id);
const level = () => page.evaluate(() => { const l = window.__game.arsenal?.level; return (typeof l === 'string' ? l : l?.id) ?? null; });
const box = id => page.evaluate(i => { const e = document.getElementById(i), r = e.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right), h: Math.round(r.height), hidden: e.hidden, text: e.textContent, opacity: +getComputedStyle(e).opacity, seen: getComputedStyle(e).visibility !== 'hidden' }; }, id);
const over = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
const upright = () => page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }).then(() => sleep(400));
const sideways = () => page.setViewport({ width: 844, height: 390, deviceScaleFactor: 2, isMobile: true, hasTouch: true }).then(() => sleep(400));

await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&q=smooth`, { waitUntil: 'load' });
await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 240000 });
// the whole campaign already won, on records kept before levels were noted (they count as Normal's)
await page.evaluate(ids => localStorage.setItem('sft-missions', JSON.stringify(Object.fromEntries(ids.map(id => [id, { cleared: true, rank: 'A', score: 9000, time: 150 }])))), IDS);
await page.reload({ waitUntil: 'load' });
await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 240000 });
console.log(`     the page was ready after ${Math.round((Date.now() - t00) / 1000)} s`);
await page.evaluate(async () => { const { on } = await import('/src/game.js'); window.__news = []; for (const n of ['friend:home', 'friend:gone', 'mission:end']) on(n, (d, why) => window.__news.push([n, n === 'mission:end' ? d : why ?? null])); });
await page.evaluate(() => window.__game.arsenal?.setLevel?.('normal'));
await sleep(300);

// ---- the campaign's report: "Fly it again on Hard"
await tapEl('#campaign');
await tapEl('#list-end');
const hb = await box('end-hard');
check('the report of a campaign won on Normal offers it again on Hard, on a button a thumb can hit', await vis('mission-end') && await vis('end-hard') && /Hard/.test(hb.text) && hb.h >= 44, JSON.stringify(hb));
check('the report still fits a phone held sideways with the button on it', await fits());
await shot('1-end-hard');
await upright();
check('and a phone held upright', await fits() && await vis('end-hard'));
await shot('2-end-hard-upright');
await sideways();
await tapEl('#end-hard');
check('the button sets Hard and opens the list of missions', await level() === 'hard' && await vis('mission-list'), String(await level()));
await page.evaluate(() => window.__game.arsenal.setLevel('normal'));

// ---- Salt Road: the friendly pair
await tapEl('.m-row[data-mission="salt-road"]');
await tapEl('#br-launch');
check('the convoy is on the sea', await wait('window.__game.combat.shipsAlive === 3 && window.__game.missions.cargo.length === 2', 30000));
await page.evaluate(() => { window.__game.combat.player.invuln = 600; });
check('five seconds in, a pair of friends arrives', await wait('window.__game.combat.friendsAlive === 2', 45000));
await sleep(500);
const pair = () => page.evaluate(() => {
  const g = window.__game, c = g.combat, fs = c.friends.filter(f => f.alive), [a, b] = fs;
  return { n: fs.length, apart: a && b ? Math.round(a.pos.distanceTo(b.pos)) : null, on: fs.map(f => !!f.on), px: a?.on && b?.on ? Math.round(Math.hypot(a.sx - b.sx, a.sy - b.sy)) : null, after: fs.map(f => f.target?.kind ?? null), home: fs.map(f => !!f.home),
    toast: document.getElementById('toast').textContent, radio: document.getElementById('radio').textContent, count: document.getElementById('ob-count').textContent };
});
let p = await pair();
console.log('     the pair as it arrives:', JSON.stringify(p));
check('they are far enough apart that their two marks do not lie on each other', p.n === 2 && p.apart > 250 && (p.px == null || p.px >= 24), JSON.stringify(p));
check('the player is told a friendly pair is going in', /friendly pair/.test(p.toast) || /friendly pair/i.test(p.radio), `${p.toast} / ${p.radio}`);
await shot('3-pair');
check('and it goes for the ships', await wait('window.__game.combat.friends.some(f => f.alive && f.target && /cargo|escort/.test(f.target.kind))', 30000), JSON.stringify(await pair()));
await sleep(1500);
await shot('4-pair-going-in');
// one of the pair sinks a cargo ship (done for it here: the flight to the convoy takes a minute): that is its share
await page.evaluate(() => { const g = window.__game, c = g.combat; c._kill(g.missions.cargo[0], 'missile', c.friends.find(f => f.alive)); });
await sleep(700);
p = await pair();
const went = await page.evaluate(() => window.__news.filter(n => n[0] === 'friend:home').map(n => n[1]));
console.log('     after one of them sinks a ship:', JSON.stringify(p), JSON.stringify(went));
check('a ship a friend sinks is a ship sunk', p.count === '1/2', p.count);
check('the fight itself sends both of the pair home (combat.sendHome), quietly: the mission has its own words for it', p.home.length === 2 && p.home.every(Boolean) && went.length === 2 && went.every(w => w === 'quiet'), JSON.stringify([p, went]));
// (the fight's own "sunk" notice comes first; the mission's words follow two seconds on, where they can be read)
check('and the player is told the rest are theirs, after the notice of the sinking', await wait('/rest are yours/.test(document.getElementById("toast").textContent)', 15000), await text('toast'));
await sleep(300);
await shot('5-pair-home');
// left to them the mission is lost: the other ships get through (put there by hand, as the fourth mission's own check does)
if (Date.now() - t00 < 75000) {
  await page.evaluate(() => { const m = window.__game.missions; for (const e of m.cargo) { e.pos.x = m.goal.x + 900; e.pos.z = m.goal.z; } });
  await wait('document.getElementById("ob-leaks").textContent === "1/2"', 15000);
  const second = await wait('window.__game.missions.cargo.length === 2', 40000);
  await page.evaluate(() => { const m = window.__game.missions; const e = m.cargo[0]; if (e) { e.pos.x = m.goal.x + 900; e.pos.z = m.goal.z; } });
  check('left to the pair it is lost: one sunk by them, two through', second && await wait('/failed/i.test(document.getElementById("mission-banner").textContent) && !document.getElementById("mission-banner").hidden', 20000), `${await text('mission-banner')} ${await text('ob-leaks')}`);
} else console.log('     (no time left to see it lost: the Node check flies that)');
await page.evaluate(() => window.__game.end());
await sleep(600);

// ---- the range's first five seconds
await page.evaluate(() => window.__game.missions.prove('range'));
await wait('document.body.classList.contains("flying")', 20000);
await sleep(350);
await page.evaluate(() => window.__game.toast('A notice in the first seconds', 'info'));
await sleep(350);
let words = await box('mission-banner'), note = await box('toast');
const named = () => page.evaluate(() => { const t = window.__game.missions.targets; return { all: t.length, named: t.filter(e => !e.plain).length }; });
let nm = await named();
console.log('     the range as it begins:', JSON.stringify({ words, note, nm, time: await page.evaluate(() => window.__game.missions.course?.time) }));
check('the range opens with its words up', !words.hidden && /The range/i.test(words.text) && /18 targets/.test(words.text), JSON.stringify(words));
check('a notice asked for while the words are up does not lie over them', !(over(words, note) && note.seen && note.opacity > 0.05 && /first seconds/.test(note.text)), JSON.stringify(note));
check('only the nearest three of the eighteen targets carry a name at the start', nm.all === 18 && nm.named === 3, JSON.stringify(nm));
await shot('6-range-start');
check('the words come down by themselves', await wait('document.getElementById("mission-banner").hidden', 30000));
await sleep(500);
note = await box('toast');
check('and the notice that waited is shown then', /first seconds/.test(note.text) && note.seen && note.opacity > 0.05, JSON.stringify(note));
await shot('7-range-after-words');
// close in on the ships: every one within reach carries its name
await page.evaluate(() => { const g = window.__game; g.flight.pos.x += 4300; g.combat.player.invuln = 600; });
await sleep(1200);
nm = await named();
console.log('     the range close in on the ships:', JSON.stringify(nm));
await shot('8-range-ships');
await page.evaluate(() => window.__game.end());
await sleep(500);
// upright, from the start again
await upright();
await page.evaluate(() => window.__game.missions.prove('range'));
await wait('document.body.classList.contains("flying")', 20000);
await sleep(500);
words = await box('mission-banner');
check('upright, the words are inside the screen', !words.hidden && words.top > 0 && words.bottom < 844, JSON.stringify(words));
await shot('9-range-start-upright');
await page.evaluate(() => window.__game.end());
await sleep(500);
await sideways();
check('the range card says which level its medal times are for', await page.evaluate(() => window.__game.missions.openProving('range')) === true && /Normal/.test(await text('pv-words') + await text('pv-note')), `${await text('pv-words')} / ${await text('pv-note')}`);
await shot('10-range-card');

console.log(`     took ${Math.round((Date.now() - t00) / 1000)} s of Chrome`);
console.log('errors:', errors, failed ? `${failed} FAILED` : 'all passed');
await browser.close(); server.close();
process.exit(failed || errors ? 1 : 0);
