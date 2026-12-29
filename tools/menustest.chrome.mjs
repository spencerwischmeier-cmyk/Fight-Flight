// The way in on the real page (?menus=1): the title, the main menu, the list of missions with its picture, a briefing, choosing an
// aircraft and its weapon, free flight's page; by finger and by controller; and that every page fits the screens it must.
// (the game runs on a chip that draws nothing, tools/blankchip.js: a minute instead of many. REAL=1 draws it all)
// usage: flock -w 300 /tmp/chrome.lock timeout 240 node tools/menustest.chrome.mjs
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
const root = path.resolve(import.meta.dirname, '..'), mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  fs.readFile(f, (err, data) => { if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream', 'cache-control': 'no-store' }); res.end(data); });
});
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, protocolTimeout: 240000, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--mute-audio'] });
let errors = 0, fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : typeof extra === 'string' ? extra : JSON.stringify(extra)); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const page = await browser.newPage();
await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
page.on('pageerror', err => { errors++; console.log('[pageerror]', String(err).slice(0, 500)); });
page.on('console', m => { if (m.type() === 'error' && !/404|GPU stall|ERR_/.test(m.text())) { errors++; console.log('[console error]', m.text().slice(0, 300)); } });
if (!process.env.REAL) await page.evaluateOnNewDocument(fs.readFileSync(path.join(root, 'tools/blankchip.js'), 'utf8'));
await page.evaluateOnNewDocument(() => {
  localStorage.setItem('sft-missions', JSON.stringify({ 'last-light': { cleared: true, rank: 'S', score: 5000, time: 130 }, 'harrow-watch': { cleared: true, rank: 'A', score: 4000, time: 190 } }));
  localStorage.setItem('sft-school', 'done'); localStorage.setItem('sft-flown', '1');
  window.__pads = [null]; navigator.getGamepads = () => window.__pads;
  window.__press = async (i, ms = 140) => { const b = Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })), p = { connected: true, mapping: 'standard', id: 'test pad', index: 0, axes: [0, 0, 0, 0], buttons: b, timestamp: performance.now() }; window.__pads = [p]; await new Promise(r => setTimeout(r, 120)); b[i] = { pressed: true, touched: true, value: 1 }; p.timestamp = performance.now(); await new Promise(r => setTimeout(r, ms)); b[i] = { pressed: false, touched: false, value: 0 }; await new Promise(r => setTimeout(r, 120)); };
});
await page.goto(`http://localhost:${server.address().port}/index.html?menus=1&nosw=1`, { waitUntil: 'domcontentloaded' });
await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 200000 });
const up = () => page.evaluate(() => ['front', 'start', 'free', 'pick', 'pilot', 'after', 'honours', 'menu', 'mission', 'hangar'].filter(id => { const e = document.getElementById(id); return !e.hidden && getComputedStyle(e).visibility !== 'hidden'; }).join(' '));
const tap = async sel => { const h = await page.$(sel); if (!h) throw new Error(`no ${sel}`); await h.evaluate(e => e.scrollIntoView({ block: 'nearest', inline: 'nearest' })); await sleep(120); const b = await h.boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await sleep(350); };
const text = sel => page.$eval(sel, e => e.textContent.trim());
const press = async (i, n = 1) => { for (let k = 0; k < n; k++) await page.evaluate(b => window.__press(b), i); await sleep(250); };
// Every button that shows is at least 44 px each way and on the screen (one in a strip or list that slides may run off its end), and none lies over another.
const fits = async (what, box) => {
  for (const [w, h] of [[844, 390], [667, 375], [390, 844]]) {
    await page.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); await sleep(700);
    const bad = await page.evaluate(sel => {
      const out = [], W = innerWidth, H = innerHeight, all = [...document.querySelectorAll(`${sel} button`)].filter(b => b.offsetParent && getComputedStyle(b).visibility !== 'hidden').map(b => ({ b, r: b.getBoundingClientRect(), slides: b.closest('.strip,.m-rows') }));
      for (const { b, r, slides } of all) {
        const name = b.id || b.textContent.trim().slice(0, 18);
        if (r.height < 43.5 || r.width < 43.5) out.push(`${name} ${Math.round(r.width)}x${Math.round(r.height)}`);
        if (!slides && (r.left < -0.5 || r.top < -0.5 || r.right > W + 0.5 || r.bottom > H + 0.5)) out.push(`${name} off the screen ${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.right)},${Math.round(r.bottom)}`);
        if (!slides && !b.closest('#ac-row') && b.scrollWidth > b.clientWidth + 2) out.push(`${name}: its words are wider than it is`);
      }
      const still = all.filter(x => !x.slides);
      for (let i = 0; i < still.length; i++) for (let j = i + 1; j < still.length; j++) { const a = still[i].r, c = still[j].r; if (a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1) out.push(`${still[i].b.id} over ${still[j].b.id}`); }
      if (document.scrollingElement.scrollHeight > H + 1) out.push('the page scrolls');
      for (const s of document.querySelectorAll(`${sel} :is(.strip,.m-rows)`)) { const r = s.getBoundingClientRect(); if (r.width && (r.bottom > H + 1 || r.right > W + 1)) out.push(`${s.id} runs off`); }
      return out;
    }, box);
    check(`${what} fits ${w}x${h}`, !bad.length, bad.join('; '));
  }
  await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); await sleep(500);
};
// ---- by finger
check('the title comes first, and nothing else with it', await up() === 'front', await up());
check('it says what to do', /tap to start/i.test(await page.$eval('#front .press', e => e.innerText)));
await page.waitForFunction('window.__game?.menus?.honours', { timeout: 30000 }).then(() => page.evaluate(() => { window.__game.menus.honours.off = true; }), () => {});          // (what a record brings has its own turn further down)
await tap('#front-go'); await sleep(900);
check('a tap leads to the main menu', await up() === 'start', await up());
await fits('the main menu', '#start');
{ const say = await page.$eval('#campaign', e => e.dataset.say); check('Campaign says how he stands', /2 of 10|act/i.test(say), say); }
await tap('#campaign'); check('Campaign leads to the eight acts', await page.$eval('#mission-acts', e => !e.hidden)); await fits('the acts', '#mission-acts'); await tap('#ac-row [aria-pressed="true"]'); await sleep(900);
check('Campaign leads to the missions', await up() === 'mission' && await page.$eval('#mission-list', e => !e.hidden), await up());
{ const lv = () => text('#ml-level b'), a = await lv(); await tap('#ml-level'); const b = await lv(); await tap('#ml-level'); await tap('#ml-level'); check('how hard it is stands by the mission, and a press changes it', a === 'Normal' && b === 'Hard' && await lv() === 'Normal' && await page.evaluate(() => window.__game.combat.level.id === 'normal'), [a, b, await lv()].join()); }
check('the one to fly next is the one shown', await text('#ml-name') === 'Wasp Season', await text('#ml-name'));
check('its picture is there', await page.$eval('#ml-pic', e => /pic2?-wasp-season/.test(e.dataset.url)));
await fits('the list of missions', '#mission-list');
await tap('[data-mission="harrow-watch"]');
check('a first tap on another row shows it', await text('#ml-name') === 'Harrow Watch' && await page.$eval('#mission-brief', e => e.hidden), await text('#ml-name'));
check('with its best', /rank A/i.test(await text('#ml-best')), await text('#ml-best'));
await tap('[data-mission="harrow-watch"]');
check('a second tap opens its briefing', await page.$eval('#mission-brief', e => !e.hidden) && await text('#br-name') === 'Harrow Watch');
await fits('the briefing', '#mission-brief');
await tap('#br-back'); await tap('#ml-open');
check('so does the Briefing button', await page.$eval('#mission-brief', e => !e.hidden));
await page.evaluate(() => { const p = window.__game.progress; for (const w of window.__game.hangar.weapons) p.give('weapon', w.id); });
const ids = await page.evaluate(async () => (await import('./src/airframes.js')).AIRFRAMES.map(a => a.id));
await page.evaluate(list => { const o = window.__game.progress.record.owned.jets; for (const id of list.slice(0, 7)) if (!o.includes(id)) o.push(id); }, ids);
await tap('#br-next'); await sleep(2500);
check('Select aircraft opens the hall with the aircraft in it', await up() === 'pick hangar' || await up() === 'pick hangar'.split(' ').join(' '), await up());
await fits('choosing an aircraft', '#pick');
const own = await page.$$eval('#pk-jets [data-jet]', l => l.map(b => b.dataset.jet));
check('every aircraft he owns is there to choose', own.length >= 7, own.join());
await tap(`#pk-jets [data-jet="${own[2]}"]`); await sleep(2500);
check('a tap chooses one', await page.evaluate(() => window.__game.progress.selected.jet) === own[2]);
check('and its name is up', (await text('#pk-name')).length > 3 && await page.$eval(`[data-jet="${own[2]}"]`, e => e.getAttribute('aria-pressed') === 'true'));
const wp = await page.$$eval('#pk-arms button', l => l.map(b => b.dataset.wp)); await tap(`#pk-arms [data-wp="${wp[1]}"]`);
check('and a special weapon', await page.evaluate(() => window.__game.progress.selected.weapon) === wp[1]);
await tap('#pk-back');
check('Back leads to the briefing again', await up() === 'mission' && await page.$eval('#mission-brief', e => !e.hidden), await up());
await tap('#br-next'); await sleep(1500); await tap('#pk-go'); await sleep(1500);
check('Launch flies the mission, in that aircraft', await page.evaluate(id => window.__game.started && window.__game.missions.current?.id === 'harrow-watch' && window.__game.progress.flying.id === id, own[2]), await page.evaluate(() => [window.__game.started, window.__game.missions.current?.id, window.__game.progress.flying.id]));
check('with nothing of the menus left up', await up() === '', await up());
await page.evaluate(() => window.__game.end()); await sleep(900);
if (await page.$eval('#mission', e => !e.hidden)) await page.evaluate(() => { document.getElementById('mission-debrief').hidden ? 0 : document.querySelector('#mission-debrief [data-back]')?.click(); }); await sleep(500);
if (await page.$eval('#mission', e => !e.hidden)) { await page.evaluate(() => document.getElementById('mission-close').click()); await sleep(500); }
check('after a flight the main menu comes, not the title', await up() === 'start', await up());
// ---- free flight
await tap('#fly'); await sleep(500);
check('Free flight has a page of its own', await up() === 'free', await up());
await fits("free flight's page", '#free');
await tap('#fr-skies [data-sky="dawn"]');
check('a sky is chosen by its picture', await text('#fr-name') === 'Dawn');
await tap('[data-fr-foes="hard"]'); check('how hard they are is chosen with them', await page.evaluate(() => document.querySelector('#menu [data-level="hard"]').getAttribute('aria-pressed') === 'true' && document.querySelector('[data-fr-foes="hard"]').getAttribute('aria-pressed') === 'true')); await tap('[data-fr-foes="normal"]');
await tap('[data-fr-foes="0"]'); await tap('[data-fr-from="0"]');
check('and who is up, and where from', await page.evaluate(() => document.querySelector('#menu [data-enemies="0"]').getAttribute('aria-pressed') === 'true' && document.querySelector('[data-fr-from="0"]').getAttribute('aria-pressed') === 'true'));
await tap('#fr-next'); await sleep(1500);
check('then the aircraft', await up() === 'pick hangar', await up());
await tap('#pk-back'); check('Back leads to the sky again', await up() === 'free', await up());
await tap('#fr-go'); await sleep(1500);
check('Fly now flies, under that sky', await page.evaluate(() => window.__game.started && window.__game.scenery.sky === 'dawn'), await page.evaluate(() => `${window.__game.started} ${window.__game.scenery.sky}`));
await page.evaluate(() => window.__game.end()); await sleep(900);
// ---- by controller, from the title again
await page.evaluate(() => { window.__game.menus.front.show(); }); await sleep(300);
await press(3); check('any button leaves the title', await up() === 'start', await up());
const ring = () => page.evaluate(() => window.__game.nav.focus?.id || window.__game.nav.focus?.dataset?.mission || window.__game.nav.focus?.textContent);
await press(13); const one = await ring(); await press(13); const two = await ring();
check('the D-pad walks down the menu', one && two && one !== two, `${one} ${two}`);
for (let i = 0; i < 6 && await ring() !== 'campaign'; i++) await press(12);
await press(0); check('Cross opens Campaign', await up() === 'mission', `${await up()} ${await ring()}`);
await tap('#ac-row [aria-pressed="true"]'); await sleep(900); await page.evaluate(() => document.querySelector('[data-mission="wasp-season"]').focus());
if (!await ring()) await press(12);      // (the finger just now has put the ring away: the first press only brings it out again, src/padnav.js)
await press(12); check('moving the ring shows each mission', await text('#ml-name') === 'Harrow Watch', await text('#ml-name'));
await press(0); check('Cross opens the briefing at once', await page.$eval('#mission-brief', e => !e.hidden));
await press(0); await sleep(1500); check('and Cross again, the aircraft', await up() === 'pick hangar', `${await up()} ${await ring()}`);
await press(1); check('Circle goes back', await up() === 'mission', await up());
await press(1); await press(1); await press(1); await sleep(300); check('and back to the main menu', await up() === 'start', await up());
// ---- the small buttons at the foot, and back to the column
await page.evaluate(() => document.getElementById('hangar-open').focus()); await press(13); check('down from Hangar leads to the small buttons', await ring() === 'pilot-open', await ring()); await press(15); await press(12); check('and up from any of them back to Hangar', await ring() === 'hangar-open', await ring());
// ---- the shoulder buttons and Options
await press(9); check('Options opens Settings from the main menu', await up() === 'menu', await up());
const group = () => page.$eval('#menu', e => e.dataset.group); await press(5); check('R1 turns to the next group', await group() === 'sound', await group());
await fits('Settings', '#menu'); await press(9); check('Options closes it', await up() === 'start', await up());
await page.evaluate(() => document.getElementById('fly').click()); await sleep(400); const sky = await text('#fr-name'); await press(5); check('R1 turns to the next sky', await text('#fr-name') !== sky, sky); await press(1);
await page.evaluate(() => document.getElementById('campaign').click()); await sleep(400); await tap('#ac-row [aria-pressed="true"]'); await sleep(900); { const had = await text('#list-name'); await press(5); check('and to the next act on its list (docs/MENUS.md)', await text('#list-name') !== had && had.length > 3, `${had}, ${await text('#list-name')}`); } await press(1); for (let i = 0; i < 3 && await up() !== 'start'; i++) await press(1);      // (back over the page of the acts, as he would)
// ---- the pilot's page
await tap('#pilot-open'); await sleep(900); check('Pilot opens his page', await up() === 'pilot' && (await text('#pl-grade')).length > 3, await up()); await fits("the pilot's page", '#pilot'); await tap('#pl-back');
// ---- the end of a free flight
await page.evaluate(() => { const g = window.__game, T = g.menus.pages.path?.track; if (T) for (let i = 0; i < 3000; i++) T.step(1 / 50, 9000 + i * 3, 900, 21000 + 2000 * Math.sin(i / 300), 240); g.menus.after.open({ mode: 'free', kills: 7, time: 300, credits: 640, medals: [], jet: 'sf26' }); }); await sleep(900);
check('a free flight ends on its own page', await up() === 'after' && /^7$/.test(await text('#af-figs b')) && (await page.$$eval('#af-near p', l => l.length)) >= 1, await up()); await fits('the end of a free flight', '#after'); await tap('#af-menu'); check('and Main menu leads back', await up() === 'start', await up());
// ---- what was won, on a page of its own before the main menu. (The finger that pressed Main menu has put the ring away: the first press of the controller only brings it out again, src/padnav.js)
await page.evaluate(() => { const g = window.__game, H = g.menus.honours, s = document.getElementById('start'); s.hidden = true; g.progress.news.length = 0; g.progress.news.push({ grade: 3, name: 'Senior pilot', pay: 350 }); H.off = false; s.hidden = false; }); await sleep(900);
check('a rise has its page before the main menu', await up() === 'honours' && await text('#hn-name') === 'Senior pilot', `${await up()} ${await text('#hn-name')}`); await fits('what was won: a rise', '#honours');
await press(12); await press(0); check('and one press leads on', await up() === 'start', await up());
await page.evaluate(() => { const g = window.__game, s = document.getElementById('start'); s.hidden = true; g.progress.record.owned.jets.push('sv21'); g.progress.record.fresh.sv21 = 1; g.progress.news.push({ prize: 'sv21' }); s.hidden = false; }); await sleep(1500);
check('an aircraft won stands in the hall', await up() === 'honours hangar' && /Foxglove/.test(await text('#hn-name')), `${await up()} ${await text('#hn-name')}`); await fits('what was won: an aircraft', '#honours');
await press(1); check('Circle leads to the main menu', await up() === 'start', await up()); await page.evaluate(() => { window.__game.menus.honours.off = true; });
// ---- a mission from the aircraft's page to the debrief
await page.evaluate(() => { const m = window.__game.missions; m.brief('wasp-season'); document.getElementById('start').hidden = true; }); await sleep(400); await tap('#br-next'); await sleep(900);
await page.evaluate(() => document.getElementById('pk-go').click()); check('Launch shows the name of the mission first', await page.$eval('#go-card', e => !e.hidden) && await text('#gc-name') === 'Wasp Season', await text('#gc-name'));
await sleep(2600); check('and it is gone once he flies', await page.evaluate(() => window.__game.started && document.getElementById('go-card').hidden));
await page.evaluate(() => window.__game.setPaused(true)); await sleep(400); check('the pause menu says what is being flown', /^Wasp Season/.test(await text('#menu-where')), await text('#menu-where')); await fits('the pause menu', '#menu'); await page.evaluate(() => window.__game.setPaused(false));
await page.evaluate(() => { const g = window.__game; g.progress.earn(900, 'test'); g.missions.run._end(true, 'won'); });
await page.waitForFunction('!document.getElementById("mission-debrief").hidden', { timeout: 30000 }).catch(() => page.evaluate(() => window.__game.end())); await sleep(2600);
check('the debrief: the rank, and what was won', /^[SABC]$/.test(await text('#db-letter')) && /Credits\+/.test(await text('#db-won')), `${await text('#db-letter')} ${await text('#db-won')}`);
check('the figures have run up to what was scored', await page.evaluate(() => { const n = t => t.replace(/\D/g, ''); return n(document.getElementById('db-total').textContent) === n(document.getElementById('db-table').lastElementChild.textContent); }));
await fits('the debrief', '#mission-debrief');
console.log(`${fails} fail, page errors: ${errors}`);
await browser.close(); server.close(); process.exit(fails || errors ? 1 : 0);
