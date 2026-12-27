// The hangar on the real page, worked by touch at a phone's size: paint (tried on, asked about, bought), an
// upgrade, the Jets tab (shown, bought, chosen), a test flight before buying ("Try it"), the record, and back.
// One load of the page and about a minute: it shares one browser with every other bot, so run it sparingly.
// The other half (controller, keys, a flight, a restart, a tall screen) is tools/hangarpadtest.chrome.mjs.
// usage: flock -w 300 /tmp/chrome.lock node tools/hangarflowtest.chrome.mjs
import puppeteer from 'puppeteer-core';
import { GRADES } from '../src/progress-career.js';
import http from 'http';
import fs from 'fs';
import path from 'path';
const own = list => String(list).split(',').filter(x => !/^own\d$|^plain$/.test(x)).join(',');      // (the paint shop's three slots belong to everybody)
fs.mkdirSync('shots', { recursive: true });      // screenshots land here
const root = path.resolve(import.meta.dirname, '..'), threeDir = path.resolve(import.meta.dirname, '../node_modules/three/build');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  let f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  fs.readFile(f, (err, data) => { if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream', 'cache-control': 'no-store' }); res.end(data); });
});
await new Promise(r => server.listen(0, r));
const base = `http://localhost:${server.address().port}/index.html`;
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--hide-scrollbars'] });
let errors = 0, fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function newPage(w, h) {
  const page = await browser.newPage();
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await page.setRequestInterception(true);
  page.on('request', req => {
    const m = req.url().match(/cdn\.jsdelivr\.net\/npm\/three@[^/]+\/build\/(.+)$/);
    if (m) return req.respond({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(threeDir, m[1])) });
    req.continue();
  });
  page.on('pageerror', err => { errors++; console.log('[pageerror]', String(err).slice(0, 600)); });
  page.on('console', msg => { const t = msg.text(); if (msg.type() === 'error' && !/404|GPU stall|ERR_/.test(t)) { errors++; console.log('[console error]', t.slice(0, 400)); } });
  return page;
}
// ---- the real page, worked by touch
{
  const page = await newPage(844, 390);
  // (round 11: the test waits for the GAME, not the clock. An aircraft is built a step a frame, so after a tap the page
  // draws two frames and whatever is being built for the showroom is let finish; a row of a list that scrolls is brought
  // into its window before the finger goes down)
  const settled = async () => { await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); await page.waitForFunction('window.__game.hangar.waiting === null', { timeout: 20000, polling: 100 }).catch(() => {}); };
  const tap = async sel => { if (sel.includes('data-jet=')) await page.$eval(sel, e => e.scrollIntoView({ block: 'nearest' })); const b = await (await page.$(sel)).boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await sleep(300); await settled(); };
  const state = () => page.evaluate(() => {
    const g = window.__game, p = g.progress;
    return { open: !document.getElementById('hangar').hidden, start: !document.getElementById('start').hidden, flying: document.body.classList.contains('flying'), worn: g.jet.paintId, chosen: p.selected.paint,
      credits: p.credits, owned: p.owned.paints.join(), buy: document.getElementById('hg-buy').hidden ? 'hidden' : document.getElementById('hg-buy').textContent + (document.getElementById('hg-buy').disabled ? ' (off)' : ''),
      slid: g.hangar.turned > 0, toast: document.getElementById('toast').textContent, saved: localStorage.getItem('sft-pilot'), focus: document.activeElement?.dataset?.paint ?? document.activeElement?.dataset?.up ?? document.activeElement?.dataset?.wp ?? document.activeElement?.id ?? '',
      ask: !document.getElementById('hg-ask').hidden, askText: document.getElementById('hg-ask').innerText.replace(/\s+/g, ' '), scene: g.sound.scene, up: JSON.stringify(p.upgrades), turn: g.flight.tune.turn, weapon: g.arsenal?.current?.id, carried: p.selected.weapon,
      weapons: p.owned.weapons.join(), card: !document.getElementById('sortie').hidden, cardText: document.getElementById('sortie').innerText.replace(/\s+/g, ' '),
      upBuy: document.getElementById('hg-up-buy').hidden ? 'hidden' : document.getElementById('hg-up-buy').textContent + (document.getElementById('hg-up-buy').disabled ? ' (off)' : '') };
  });
  // start as a new pilot
  await page.evaluateOnNewDocument(() => { if (!sessionStorage.getItem('fresh')) { localStorage.clear(); sessionStorage.setItem('fresh', '1'); } });
  await page.goto(`${base}?nosw=1&q=smooth`, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 240000 });
  // when the looks ran first in this browser they left a pilot's record behind: start this part from a fresh one
  if (await page.evaluate(() => { const had = !!localStorage.getItem('sft-pilot'); localStorage.clear(); return had; })) {
    await page.reload({ waitUntil: 'load', timeout: 120000 });
    await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 240000 });
  }
  await sleep(600);
  await page.screenshot({ path: 'shots/flow-1-title.jpg', type: 'jpeg', quality: 86 });
  let s = await state();
  check('the title screen shows the Hangar button', await page.evaluate(() => !document.getElementById('hangar-open').hidden) && s.start && !s.open);
  await tap('#hangar-open'); s = await state();
  check('Hangar opens over the title screen, with its own music', s.open && !s.start && s.focus === 'grey' && s.scene === 'hangar', JSON.stringify({ ...s, saved: undefined }));
  check('the free special weapon is owned and carried from the start', s.weapons === 'quartet' && s.carried === 'quartet' && s.weapon === 'quartet', `${s.weapons} ${s.carried} ${s.weapon}`);
  // a finger dragged across the picture turns the jet round (the view circles it)
  {
    const cdp = await page.createCDPSession(), o0 = await page.evaluate(() => window.__game.rig.orbit);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 180, y: 250, id: 3 }] });
    for (let i = 1; i <= 6; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 180 + i * 20, y: 250, id: 3 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await sleep(200);
    const o1 = await page.evaluate(() => window.__game.rig.orbit);
    check('dragging a finger across the picture turns the jet', o1 - o0 < -1.0, `orbit ${o0.toFixed(2)} to ${o1.toFixed(2)}`);
    // and so does a controller's right stick: measure the turn against the game's own clock
    const rate = await page.evaluate(async () => {
      const g = window.__game, wait = t => new Promise(r => { const go = () => (g.time >= t ? r() : setTimeout(go, 50)); go(); });
      navigator.getGamepads = () => [{ connected: true, id: 'test pad', axes: [0, 0, 1, 0], buttons: [] }];
      await wait(g.time + 0.1);
      const t0 = g.time, a = g.rig.orbit;
      await wait(t0 + 0.3);
      const r = (g.rig.orbit - a) / (g.time - t0);
      delete navigator.getGamepads;
      return r;
    });
    check('the right stick turns it too', rate > 1.5 && rate < 3, `${rate.toFixed(2)} radians a second`);
  }
  await tap('[data-paint="storm"]'); s = await state();
  check('tapping a free scheme puts it on and saves it', s.worn === 'storm' && s.chosen === 'storm' && JSON.parse(s.saved).selected.paint === 'storm', `${s.worn} ${s.chosen}`);
  await tap('[data-paint="night"]'); s = await state();
  check('tapping a locked scheme tries it on but does not choose it', s.worn === 'night' && s.chosen === 'storm' && /Need 1,500 more \(off\)/.test(s.buy), `${s.worn} ${s.chosen} ${s.buy}`);
  await page.evaluate(() => window.__game.progress.earn(2000, 'test')); await sleep(200); s = await state();
  check('with the credits, it can be bought', s.buy === 'Buy for 1,500', s.buy);
  await sleep(2500);
  await page.screenshot({ path: 'shots/flow-2-hangar.jpg', type: 'jpeg', quality: 86 });
  await tap('#hg-buy'); s = await state();
  const two = await page.evaluate(() => ['hg-no', 'hg-yes'].map(id => { const r = document.getElementById(id).getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)}`; }).join(' '));
  check('Buy asks first, and spends nothing yet', s.ask && s.credits === 2000 && s.chosen === 'storm' && /Night watch 1,500 credits/i.test(s.askText) && /You have 2,000 credits\. This leaves 500\./.test(s.askText) && /^(\d{3})x44 \1x44$/.test(two), `${s.askText} | Cancel and Buy: ${two}`);
  await page.screenshot({ path: 'shots/flow-2b-ask.jpg', type: 'jpeg', quality: 86 });
  await tap('#hg-no'); s = await state();
  check('Cancel spends nothing and goes back to the paint', !s.ask && s.credits === 2000 && own(s.owned) === 'grey,storm' && s.buy === 'Buy for 1,500', JSON.stringify({ ...s, saved: undefined }));
  await tap('#hg-buy'); await tap('#hg-yes'); s = await state();
  check('buying takes the credits and puts the paint on', !s.ask && s.credits === 500 && s.chosen === 'night' && s.worn === 'night' && s.buy === 'hidden' && s.focus === 'night', JSON.stringify({ ...s, saved: undefined }));
  // (the notice comes a moment after the purchase, and the next purchase has a notice of its own: catch this one first)
  // (while the hangar is up its notices show under its title, not on the game's notice line, which would lie across the panel)
  const medalSaid = await page.waitForFunction(() => /Medal earned: New colours/.test(document.getElementById('hg-note').textContent) && !document.getElementById('hg-note').hidden, { timeout: 9000, polling: 100 }).then(() => true, () => false);
  const noteAt = await page.evaluate(() => { const n = document.getElementById('hg-note').getBoundingClientRect(), p = document.querySelector('#hangar .sheet').getBoundingClientRect(); return { clear: n.right <= p.left || n.bottom <= p.top, toast: document.getElementById('toast').textContent }; });
  check('the medal for buying paint is announced, in the hangar and clear of the panel', medalSaid && noteAt.clear && !/Medal earned|is yours/.test(noteAt.toast), JSON.stringify(noteAt));
  // an upgrade, by touch
  await tap('[data-hg-tab="upgrades"]'); await tap('[data-up="agility"]'); s = await state();
  check('an upgrade that costs too much says what is missing', s.upBuy === 'Need 300 more (off)' && s.up === '{"engine":0,"agility":0,"armour":0,"missiles":0,"flares":0}' && s.turn === 1, `${s.upBuy} ${s.up}`);
  await page.evaluate(() => window.__game.progress.earn(1000, 'test')); await sleep(200); s = await state();
  check('with the credits, the next level is offered', s.upBuy === 'Level 1 for 800', s.upBuy);
  await tap('#hg-up-buy'); s = await state();
  check('...and asked about first', s.ask && s.credits === 1500 && /Agility level 1 800 credits/i.test(s.askText) && /Turns 5% faster/.test(s.askText), s.askText);
  await tap('#hg-yes'); s = await state();
  check('buying it takes the credits, saves the level and fits it to the jet', !s.ask && s.credits === 700 && JSON.parse(s.saved).upgrades.agility === 1 && s.turn === 1.05 && s.upBuy === 'Need 1,100 more (off)', JSON.stringify({ credits: s.credits, up: s.up, turn: s.turn, upBuy: s.upBuy }));
  await page.screenshot({ path: 'shots/flow-2c-upgrades.jpg', type: 'jpeg', quality: 86 });
  // a jet, by touch: put on show, bought (asked about first), and the first one chosen again with "Fly this one"
  const jets = () => page.evaluate(() => { const g = window.__game, p = g.progress, b = id => { const e = document.getElementById(id); return e.hidden ? 'hidden' : e.textContent + (e.disabled ? ' (off)' : ''); };
    return { shown: g.jet.airframe ?? g.jet.airframeId, flown: p.selected.jet, try: b('hg-jet-try'), trial: p.trial, owned: p.owned.jets.join(), credits: p.credits, top: g.flight.frame.top, turn: g.flight.tune.turn, buy: b('hg-jet-buy'), fly: b('hg-jet-fly'), tells: p.airframe, ammo: g.combat.up.ammo, hit: g.combat.up.hit, loaded: g.combat.player.ammo, medal: !!p.medals['first-upgrade'] }; });
  await tap('[data-hg-tab="jets"]'); await tap('[data-jet="dl9"]'); let j = await jets();
  check('tapping a jet puts it on show but does not choose it', j.shown === 'dl9' && j.flown === 'sf26' && /Need 5,300 more \(off\)/.test(j.buy) && j.fly === 'hidden' && j.top === 1 && j.medal, JSON.stringify(j));
  await page.evaluate(() => window.__game.progress.earn(6000, 'test')); await sleep(200);
  await tap('#hg-jet-buy'); s = await state();
  check('buying a jet asks first', s.ask && s.credits === 6700 && /DL-9 Quickthorn 6,000 credits/i.test(s.askText) && /This leaves 700\./.test(s.askText), s.askText);
  await tap('#hg-yes'); j = await jets();
  check('...then it is owned, flown and its numbers are in the flying', j.flown === 'dl9' && j.shown === 'dl9' && j.owned === 'sf26,dl9' && j.credits === 700 && j.top === 0.96 && Math.abs(j.turn - 1.05 * 1.16) < 1e-9 && j.buy === 'hidden' && j.fly === 'hidden' && j.tells.missiles === 44, JSON.stringify(j));
  await page.screenshot({ path: 'shots/flow-2d-jets.jpg', type: 'jpeg', quality: 86 });
  await tap('[data-jet="sf26"]'); j = await jets();
  check('an owned jet on show offers "Fly this one"', j.shown === 'sf26' && j.flown === 'dl9' && j.fly === 'Fly this one' && j.buy === 'hidden', JSON.stringify(j));
  await tap('#hg-jet-fly'); j = await jets();
  check('...which chooses it', j.flown === 'sf26' && j.shown === 'sf26' && j.top === 1 && j.turn === 1.05 && j.fly === 'hidden', JSON.stringify(j));
  // a test flight before buying: "Try it" on one not yet owned is a free flight in it; the title screen hands it back
  await tap('[data-jet="cj3"]'); j = await jets();
  check('an aircraft not yet owned offers "Try it" beside Buy', j.shown === 'cj3' && j.flown === 'sf26' && j.try === 'Try it' && /Need 1,800 more \(off\)/.test(j.buy) && j.fly === 'hidden', JSON.stringify(j));
  await page.screenshot({ path: 'shots/flow-2e-jets-list.jpg', type: 'jpeg', quality: 86 });
  await tap('#hg-jet-try'); await sleep(900);
  const t = await page.evaluate(() => { const g = window.__game, p = g.progress, e = document.getElementById('takeoff');
    return { flying: document.body.classList.contains('flying'), open: !document.getElementById('hangar').hidden, trial: p.trial, tells: p.airframe.id, shown: g.jet.airframe ?? g.jet.airframeId, flown: p.selected.jet, owned: p.owned.jets.join(), top: g.flight.tune.top,
      take: e.hidden ? 'hidden' : e.innerText.replace(/\s+/g, ' '), ammo: g.combat.player.ammo, saved: JSON.parse(localStorage.getItem('sft-pilot')).selected.jet }; });
  check('"Try it" starts a free flight in it: its shape, its numbers, its load, and a card that says so', t.flying && !t.open && t.trial === 'cj3' && t.tells === 'cj3' && t.shown === 'cj3' && t.flown === 'sf26' && t.saved === 'sf26' && t.owned === 'sf26,dl9' && t.top === 0.85 && t.ammo === 36 && /Test flight\s*CJ-3 Pennant/i.test(t.take), JSON.stringify(t));
  await page.screenshot({ path: 'shots/flow-2f-try.jpg', type: 'jpeg', quality: 86 });
  await page.evaluate(() => { const g = window.__game; g.combat.onEvent('kill', 0, 'missile'); g.end(); }); await sleep(500); s = await state(); j = await jets();
  // (round 5: the first sortie in an aircraft pays 200 once it has lasted ten seconds; the record says whether this one did)
  const ff = await page.evaluate(() => Object.values(window.__game.progress.record.jets ?? {}).filter(x => x.sorties > 0).length * 200)
    // (round 11: and what a grade paid at the end of that flight)
    + GRADES.slice(1, (await page.evaluate(() => window.__game.progress.record.grade ?? 0)) + 1).reduce((n, g) => n + g.pay, 0);
  check('back on the title screen the aircraft has gone back and the credits are kept', s.start && !s.flying && j.trial === null && j.shown === 'sf26' && j.flown === 'sf26' && j.top === 1 && j.credits === 800 + ff && j.owned === 'sf26,dl9', JSON.stringify(j));
  check('...and the card says it was a test flight and what the aircraft costs', s.card && /Test flight over/i.test(s.cardText) && new RegExp(`CJ-3 Pennant: ${(1700 - ff).toLocaleString('en-US')} credits more`).test(s.cardText), s.cardText);
  await page.screenshot({ path: 'shots/flow-2g-try-card.jpg', type: 'jpeg', quality: 86 });
  const plate = () => page.evaluate(() => { const f = document.getElementById('flown'); return f.hidden ? 'hidden' : f.innerText.replace(/\s+/g, ' '); });
  const under = await plate();
  await tap('#sortie-card');
  await page.evaluate(() => { const g = window.__game; g.progress.news.length = 0; if (!document.getElementById('rise').hidden) document.getElementById('rise-card').click(); });      // (the card for a rise keeps the nameplate away too)
  const named = await plate();
  check('the title screen names the aircraft being flown, once the card is out of the way', under === 'hidden' && /SF-26 Ashwing/.test(named), `${under} / ${named}`);
  await tap('#hangar-open'); j = await jets();
  const onJets = await page.evaluate(() => !document.getElementById('hg-jets').hidden && document.activeElement?.dataset?.jet);
  check('the hangar then opens on the aircraft that was tried', onJets === 'cj3' && j.shown === 'cj3' && j.flown === 'sf26', `${onJets} ${JSON.stringify(j)}`);
  await tap('[data-hg-tab="paint"]');
  await tap('[data-paint="display"]'); await tap('[data-hg-tab="record"]'); await page.$eval('[data-medal="new-colours"]', e => e.scrollIntoView({ block: 'nearest' })); await tap('[data-medal="new-colours"]');
  await sleep(600); s = await state();
  await page.screenshot({ path: 'shots/flow-3-record.jpg', type: 'jpeg', quality: 86 });
  await tap('#hg-back'); s = await state();
  check('Back returns to the title screen and its music, wearing the paint that is owned', !s.open && s.start && s.worn === 'night' && s.focus === 'hangar-open' && s.scene === 'title', JSON.stringify({ ...s, saved: undefined }));
  await page.close();
}

console.log('errors:', errors);
await browser.close(); server.close();
process.exit(fails || errors ? 1 : 0);
