// The hangar on the real page, the second half: a controller alone (D-pad, Cross, Circle), the keyboard, a flight
// that pays and earns medals, the sortie card, a restart that keeps it all, a tall screen, and a flight in
// another aircraft. It starts from a saved record like the one the touch half (tools/hangarflowtest.chrome.mjs)
// ends with, so each half is one load of the page and well under two minutes.
// usage: flock -w 300 /tmp/chrome.lock node tools/hangarpadtest.chrome.mjs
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
// ---- the real page: controller, keys, a flight, a restart
{
  const page = await newPage(844, 390);
  // (round 11: wait for the game, not the clock: two frames drawn, and whatever aircraft is being built is whole)
  const settled = async () => { await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); await page.waitForFunction('window.__game.hangar.waiting === null', { timeout: 20000, polling: 100 }).catch(() => {}); };
  // (a row of the list of aircraft may be scrolled out of sight: bring it into the list's window before the finger goes down)
  const tap = async sel => { if (sel.includes('data-jet=')) await page.$eval(sel, e => e.scrollIntoView({ block: 'nearest', inline: 'center' })); const b = await (await page.$(sel)).boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await sleep(300); await settled(); };
  const state = () => page.evaluate(() => {
    const g = window.__game, p = g.progress;
    return { open: !document.getElementById('hangar').hidden, start: !document.getElementById('start').hidden, flying: document.body.classList.contains('flying'), worn: g.jet.paintId, chosen: p.selected.paint,
      credits: p.credits, owned: p.owned.paints.join(), buy: document.getElementById('hg-buy').hidden ? 'hidden' : document.getElementById('hg-buy').textContent + (document.getElementById('hg-buy').disabled ? ' (off)' : ''),
      slid: g.hangar.turned > 0, toast: document.getElementById('toast').textContent, saved: localStorage.getItem('sft-pilot'), focus: document.activeElement?.dataset?.paint ?? document.activeElement?.dataset?.up ?? document.activeElement?.dataset?.wp ?? document.activeElement?.id ?? '',
      ask: !document.getElementById('hg-ask').hidden, askText: document.getElementById('hg-ask').innerText.replace(/\s+/g, ' '), scene: g.sound.scene, up: JSON.stringify(p.upgrades), turn: g.flight.tune.turn, weapon: g.arsenal?.current?.id, carried: p.selected.weapon,
      weapons: p.owned.weapons.join(), card: !document.getElementById('sortie').hidden, cardText: document.getElementById('sortie').innerText.replace(/\s+/g, ' '),
      upBuy: document.getElementById('hg-up-buy').hidden ? 'hidden' : document.getElementById('hg-up-buy').textContent + (document.getElementById('hg-up-buy').disabled ? ' (off)' : '') };
  });
  // Start where the touch half (hangarflowtest.chrome.mjs) leaves a pilot: 700 credits, the night paint bought and
  // worn, agility at level 1, the delta bought, the first jet flown. Once: the restart further down must keep what
  // is earned here.
  const SEED = { v: 3, credits: 700, stats: { bought: 1, earned: 9000, spent: 8300 }, missions: {}, medals: { 'new-colours': 1, 'first-upgrade': 1 },
    upgrades: { engine: 0, agility: 1, armour: 0, missiles: 0, flares: 0 }, owned: { jets: ['sf26', 'dl9'], paints: ['grey', 'storm', 'night'], weapons: ['quartet'] }, selected: { jet: 'sf26', paint: 'night', weapon: 'quartet' } };
  await page.evaluateOnNewDocument(seed => { if (!sessionStorage.getItem('seeded')) { localStorage.clear(); localStorage.setItem('sft-pilot', seed); sessionStorage.setItem('seeded', '1'); } }, JSON.stringify(SEED));
  await page.goto(`${base}?nosw=1&q=smooth`, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 240000 });
  await sleep(600);
  let s = await state();
  // ---- the whole hangar with a controller: D-pad and Cross alone (a stand-in pad, read by the game's own menu navigation)
  {
    await page.evaluate(() => {
      const pad = window.__pad = { connected: true, id: 'test pad', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
      navigator.getGamepads = () => [pad];
      const frames = n => new Promise(r => { const go = () => (n-- > 0 ? requestAnimationFrame(go) : r()); go(); });
      window.__press = async i => { pad.buttons[i].pressed = true; await frames(2); pad.buttons[i].pressed = false; await frames(2); };
      // walk the ring to a button with the D-pad: up or down until level with it, then along
      window.__walk = async sel => {
        const to = document.querySelector(sel);
        for (let n = 0; n < 34 && document.activeElement !== to; n++) {
          const f = document.activeElement.getBoundingClientRect(), t = to.getBoundingClientRect();
          const dy = (t.top + t.bottom - f.top - f.bottom) / 2, dx = (t.left + t.right - f.left - f.right) / 2;
          await window.__press(Math.abs(dy) > 12 ? (dy < 0 ? 12 : 13) : dx < 0 ? 14 : 15);
        }
        return document.activeElement === to;
      };
    });
    await page.evaluate(() => window.__game.progress.earn(2500, 'test'));
    // (the ring starts where the touch half leaves it, on the Hangar button: coming Back from the hangar puts it
    // there. On a page just loaded Cross would press the title screen's first button instead.)
    await tap('#hangar-open'); await tap('#hg-back');
    const pad = (fn, ...a) => page.evaluate(fn, ...a);
    await pad(() => window.__press(0)); await sleep(300); s = await state();
    check('pad: Cross on the Hangar button opens the hangar and does not start a flight', s.open && !s.flying && s.focus === 'night', JSON.stringify({ open: s.open, flying: s.flying, focus: s.focus }));
    let ok = await pad(async () => (await window.__walk('[data-hg-tab="loadout"]')) && (await window.__press(0), true)); s = await state();
    const tabOn = await pad(() => !document.getElementById('hg-loadout').hidden);
    check('pad: the D-pad reaches the Loadout tab and Cross opens it', ok && tabOn, `${ok} ${tabOn} focus ${s.focus}`);
    ok = await pad(() => window.__walk('[data-wp="sunlance"]'));
    const seen = await pad(() => document.getElementById('hg-wp-name').textContent + ' / ' + document.getElementById('hg-wp-state').textContent);
    check('pad: moving onto a weapon shows what it is and what it costs', ok && seen === 'Sunlance / 2,000 credits', seen);
    // (round 11: Cross on one still to buy goes to its Buy button; walking there would pass over the row below, which would then be the one looked at)
    ok = await pad(async () => { await window.__press(0); const there = document.activeElement?.id === 'hg-wp-buy'; await window.__press(0); return there; }); s = await state();
    check('pad: Cross on Buy asks first, with the ring on the answer', ok && s.ask && s.focus === 'hg-yes' && s.credits === 3200, JSON.stringify({ ok, ask: s.ask, focus: s.focus, credits: s.credits }));
    await pad(() => window.__press(1)); s = await state();
    check('pad: Circle cancels the question, and the hangar stays open', !s.ask && s.open && s.credits === 3200 && s.weapons === 'quartet', JSON.stringify({ ask: s.ask, open: s.open, focus: s.focus }));
    ok = await pad(async () => { if (document.activeElement?.dataset?.wp !== 'sunlance') return false; for (let i = 0; i < 3; i++) await window.__press(0); return true; }); await sleep(300); s = await state();
    check('pad: Cross three times (the weapon, Buy, yes) buys it, and it is carried at once', ok && !s.ask && s.credits === 1200 && s.weapons === 'quartet,sunlance' && s.carried === 'sunlance' && s.weapon === 'sunlance' && s.focus === 'sunlance', JSON.stringify({ ok, credits: s.credits, weapons: s.weapons, carried: s.carried, weapon: s.weapon, focus: s.focus }));
    await page.screenshot({ path: 'shots/flow-3b-loadout-pad.jpg', type: 'jpeg', quality: 86 });
    ok = await pad(async () => (await window.__walk('[data-wp="quartet"]')) && (await window.__press(0), true)); s = await state();
    check('pad: Cross on a weapon that is owned carries it', ok && s.carried === 'quartet' && s.weapon === 'quartet', `${s.carried} ${s.weapon}`);
    ok = await pad(async () => (await window.__walk('[data-wp="sunlance"]')) && (await window.__press(0), true));
    const reach = await pad(async () => { const out = []; for (const sel of ['[data-hg-tab="upgrades"]', '[data-hg-tab="record"]', '#hg-back', '[data-hg-tab="paint"]']) out.push(await window.__walk(sel)); await window.__press(0); out.push(await window.__walk('[data-paint="display"]'), await window.__walk('#hg-back')); return out.join(); });
    check('pad: every tab, the swatches and Back can be reached with the D-pad', ok && reach === 'true,true,true,true,true,true', reach);
    // the list of aircraft with the D-pad: down the list puts each on show, Cross flies one that is owned
    {
      const at = () => pad(() => { const g = window.__game; return { shown: g.jet.airframe ?? g.jet.airframeId, flown: g.progress.selected.jet, focus: document.activeElement?.dataset?.jet ?? document.activeElement?.id, top: g.flight.tune.top }; });
      const inView = sel => pad(sel => { const r = document.querySelector(sel).getBoundingClientRect(), l = document.getElementById('hg-jet-tiles').getBoundingClientRect(); return r.left >= l.left - 1 && r.right <= l.right + 1; }, sel);
      // (round 6: a shape is built only when the ring has rested on its row: count what is built from here on, and
      // wait for the ring's rest before asking what is on show)
      await pad(() => { const j = window.__game.jet, was = j.setAirframe.bind(j); window.__built = 0; j.setAirframe = (...a) => { window.__built++; return was(...a); }; });
      const rested = settled;
      ok = await pad(async () => (await window.__walk('[data-hg-tab="jets"]')) && (await window.__press(0), true));
      let w = await pad(() => window.__walk('[data-jet="dl9"]')); await rested(); let a = await at();
      check('pad: the D-pad walks down the list of aircraft, and the one it stops on is put on show', ok && w && a.shown === 'dl9' && a.flown === 'sf26' && a.focus === 'dl9' && await inView('[data-jet="dl9"]'), JSON.stringify(a));
      if (w) await pad(() => window.__press(0)); a = await at();
      check('pad: Cross on an aircraft that is owned flies it', a.flown === 'dl9' && a.top === 0.96, JSON.stringify(a));
      w = await pad(() => window.__walk('[data-jet="bw52"]')); await rested(); a = await at();
      check('pad: the last row of nine can be reached, and scrolls into view', w && a.shown === 'bw52' && a.flown === 'dl9' && await inView('[data-jet="bw52"]'), JSON.stringify(a));
      if (w) await pad(() => window.__press(0)); a = await at();
      check('pad: Cross on one not owned goes to "Try it" and spends nothing', a.focus === 'hg-jet-try' && a.flown === 'dl9' && !(await pad(() => window.__game.started)), JSON.stringify(a));
      // round 5, the showroom with a controller: from "Try it", down to Back and along to "Look closer" (no aircraft
      // is built on the way: each one shown costs a moment and memory). Cross puts the panel away; Circle brings it
      // back, with the ring in it, and does not leave the hangar.
      const room = () => pad(() => { const g = window.__game, b = document.getElementById('hg-jet-prove'); return { closer: g.hangar.closer, open: g.hangar.isOpen, focus: document.activeElement?.id, sheet: document.querySelector('#hangar .sheet').getClientRects().length, prove: !b.hidden && b.getClientRects().length > 0, studio: typeof g.jet.setStudio }; });
      const lw = await pad(() => window.__walk('#hg-look'));
      if (lw) await pad(() => window.__press(0));
      await sleep(600); let c = await room();
      check('pad: the D-pad reaches "Look closer", and Cross puts the panel away', lw && c.closer && c.open && c.focus === 'hg-look' && c.sheet === 0, JSON.stringify(c));
      await page.screenshot({ path: 'shots/flow-3d-closer-pad.jpg', type: 'jpeg', quality: 86 });
      // round 6: along from the way back to the fixed looks, and Cross takes one
      const lt = await pad(() => window.__walk('[data-look="tail"]'));
      if (lt) await pad(() => window.__press(0));
      await sleep(900);
      const fx = await pad(() => { const g = window.__game; return { fixed: g.hangar.fixed, orbit: +g.rig.orbit.toFixed(2), focus: document.activeElement?.dataset?.look ?? document.activeElement?.id, closer: g.hangar.closer, floor: (typeof g.jet.floorY === 'number' && Math.abs(g.jet.floorY) > 100 ? +(g.jet.floorY - g.flight.pos.y).toFixed(2) : g.jet.floorY ?? null), cam: +(g.camera.position.y - g.flight.pos.y).toFixed(2) }; });
      check('pad: along from the way back to the fixed looks, and Cross takes one', lt && fx.fixed === 'tail' && fx.closer && fx.focus === 'tail' && (typeof fx.floor !== 'number' || fx.cam > fx.floor + 0.4), JSON.stringify(fx));
      await page.screenshot({ path: 'shots/flow-3e-look-tail-pad.jpg', type: 'jpeg', quality: 86 });
      await pad(() => window.__press(1)); await sleep(600); c = await room();
      check('pad: Circle brings the panel back, the ring in it, and stays in the hangar', !c.closer && c.open && c.sheet > 0 && c.focus === 'hg-back', JSON.stringify(c));
      w = await pad(() => window.__walk('[data-jet="sf26"]')); if (w) await pad(() => window.__press(0)); a = await at();
      check('pad: back up the list to the first jet, and Cross flies it again', w && a.flown === 'sf26' && a.shown === 'sf26' && a.top === 1, JSON.stringify(a));
      const nb = await pad(() => window.__built);
      check('pad: down the nine and back up, only the aircraft the ring rested on or chose were built', nb <= 4, `${nb} built`);
      c = await room();
      check('pad: the aircraft flown offers a proving flight', c.prove && c.open, JSON.stringify(c));
      await page.screenshot({ path: 'shots/flow-3c-jets-pad.jpg', type: 'jpeg', quality: 86 });
    }
    await pad(() => window.__press(1)); await sleep(300); s = await state();
    check('pad: Circle leaves the hangar', !s.open && s.start && s.carried === 'sunlance' && s.weapon === 'sunlance', JSON.stringify({ open: s.open, start: s.start, carried: s.carried }));
    await pad(() => { delete navigator.getGamepads; });
    await tap('#hangar-open'); await tap('#hg-back');      // (a touch puts the ring away again)
  }
  await page.keyboard.press('Enter'); await sleep(400); s = await state();
  check('Enter on the Hangar button opens the hangar and does not start a flight', s.open && !s.flying && !s.start);
  await page.keyboard.press('Escape'); await sleep(400); s = await state();
  check('Escape goes back', !s.open && s.start);
  await sleep(1500);
  await tap('#fly'); await sleep(1500); s = await state();
  check('Fly still starts the game, with the picture back in the middle', s.flying && !s.open && !s.slid, JSON.stringify({ flying: s.flying, slid: s.slid }));
  await page.evaluate(() => { const c = window.__game.combat; document.getElementById('toast').textContent = ''; c.onEvent('kill', 1, 'gun'); c.onEvent('kill', 0, 'missile'); c.onEvent('clear'); });
  // (the fight's own notices share the line, so catch ours when it comes rather than at a fixed moment)
  const told = await page.waitForFunction(() => /Medal earned: (First kill|Close work|Untouched)/.test(document.getElementById('toast').textContent), { timeout: 9000, polling: 100 }).then(() => true, () => false);
  s = await state();
  // (round 5: the first sortie in an aircraft pays 200 once it has lasted ten seconds; the save says whether it has yet)
  const ff = st => Object.values(JSON.parse(st.saved).jets ?? {}).filter(x => x.sorties > 0).length * 200;
  // (round 11: and what the grades have paid, at the end of a flight)
  const gp = st => GRADES.slice(1, (JSON.parse(st.saved).grade ?? 0) + 1).reduce((n, g) => n + g.pay, 0);
  check('kills in flight pay credits and earn medals', s.credits === 1200 + 150 + 100 + 150 + ff(s) && told && JSON.parse(s.saved).stats.gunKills === 1, `${s.credits} "${s.toast}"`);
  await page.screenshot({ path: 'shots/flow-4-fly.jpg', type: 'jpeg', quality: 86 });
  // (as if the weapon had been swapped in flight for one that is not owned: the hangar's choice must come back)
  await page.evaluate(() => { window.__game.arsenal.select('cinder'); window.__game.end(); }); await sleep(500); s = await state();
  check('back on the title screen a card says what the sortie came to', s.card && s.start && /Kills 2/i.test(s.cardText) && /Credits \+400/i.test(s.cardText) && /Medals: /.test(s.cardText) && /First kill/.test(s.cardText), s.cardText);
  await page.screenshot({ path: 'shots/flow-4b-card.jpg', type: 'jpeg', quality: 86 });
  const clear = await page.evaluate(() => { const c = document.getElementById('sortie-card').getBoundingClientRect(), hit = b => b.width && !(b.right < c.left || b.left > c.right || b.bottom < c.top || b.top > c.bottom);
    return { card: [c.left, c.top, c.right, c.bottom].map(Math.round), over: [...document.querySelectorAll('#start button, #start h1, #start .cols')].filter(e => hit(e.getBoundingClientRect())).map(e => e.id || e.tagName), panel: window.__game.nav.panel?.id }; });
  check('the card covers nothing on the title screen and leaves it the controller', clear.over.length === 0 && clear.panel === 'start' && clear.card[0] >= 0 && clear.card[2] <= 844, JSON.stringify(clear));
  // two kills and three medals make a cadet a wingman: the card says so beside the sortie card, over no button, with the controller still the title's
  const up = await page.waitForFunction(() => !document.getElementById('rise').hidden, { timeout: 15000, polling: 100 }).then(() => true, () => false);
  const rise = await page.evaluate(() => { const c = document.getElementById('rise-card').getBoundingClientRect(), hit = b => b.width && !(b.right < c.left || b.left > c.right || b.bottom < c.top || b.top > c.bottom);
    return { text: document.getElementById('rise').innerText.replace(/\s+/g, ' '), over: [...document.querySelectorAll('#start button, #start h1, #sortie-card')].filter(e => hit(e.getBoundingClientRect())).map(e => e.id || e.tagName), panel: window.__game.nav.panel?.id, news: window.__game.progress.news.length }; });
  await page.screenshot({ path: 'shots/flow-4c-rise.jpg', type: 'jpeg', quality: 86 });
  check('a pilot who has risen is told so on a card of its own, over no button', up && /Promoted Wingman \+150 credits/i.test(rise.text) && !rise.over.length && rise.panel === 'start', JSON.stringify(rise));
  await tap('#rise-card');
  check('...and a tap puts it away', await page.evaluate(() => document.getElementById('rise').hidden));
  await tap('#sortie-card'); s = await state();
  check('a tap puts the card away', !s.card && s.start && !s.flying);
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 240000 });
  s = await state();
  check('after a restart the paint and the record are still there', s.worn === 'night' && s.chosen === 'night' && s.credits === 1600 + ff(s) + gp(s) && own(s.owned) === 'grey,storm,night', JSON.stringify({ worn: s.worn, credits: s.credits, owned: s.owned }));
  check('...and the upgrade is fitted and the chosen special weapon is carried again', s.turn === 1.05 && s.up === '{"engine":0,"agility":1,"armour":0,"missiles":0,"flares":0}' && s.carried === 'sunlance' && s.weapon === 'sunlance' && !s.card, JSON.stringify({ turn: s.turn, up: s.up, carried: s.carried, weapon: s.weapon, card: s.card }));
  // the same on a phone held upright
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await sleep(1200);
  await page.screenshot({ path: 'shots/flow-5-title-tall.jpg', type: 'jpeg', quality: 86 });
  await tap('#hangar-open'); await tap('[data-hg-tab="record"]');
  await sleep(2500); s = await state();
  check('the hangar opens on a tall screen too', s.open && !s.start && s.slid);
  await page.screenshot({ path: 'shots/flow-6-hangar-tall.jpg', type: 'jpeg', quality: 86 });
  // the sortie card on a tall screen
  await tap('#hg-back'); await tap('#fly'); await sleep(1200);
  await page.evaluate(() => { const g = window.__game; g.combat.onEvent('kill', 0, 'missile'); g.end(); }); await sleep(500); s = await state();
  const tall = await page.evaluate(() => { const c = document.getElementById('sortie-card').getBoundingClientRect(), hit = b => b.width && !(b.right < c.left || b.left > c.right || b.bottom < c.top || b.top > c.bottom);
    return { card: [c.left, c.top, c.right, c.bottom].map(Math.round), over: [...document.querySelectorAll('#start button, #start h1, #start .cols')].filter(e => hit(e.getBoundingClientRect())).map(e => e.id || e.tagName) }; });
  check('the card fits a tall screen too', s.card && /Kills 1/i.test(s.cardText) && tall.over.length === 0 && tall.card[0] >= 0 && tall.card[2] <= 390, JSON.stringify(tall) + ' ' + s.cardText);
  await page.screenshot({ path: 'shots/flow-7-card-tall.jpg', type: 'jpeg', quality: 86 });
  // last, a flight in the other jet: its shape, its flying numbers, its armour and its missiles
  {
    await tap('#sortie-card'); await tap('#hangar-open'); await tap('[data-hg-tab="jets"]'); await tap('[data-jet="dl9"]'); await tap('#hg-jet-fly');
    await tap('#hg-off'); await tap('#hg-go-free'); await sleep(1500);      // (round 12: straight from the hangar)
    const j = await page.evaluate(() => { const g = window.__game, c = g.combat; return { flying: document.body.classList.contains('flying'), shown: g.jet.airframe ?? g.jet.airframeId, flown: g.progress.selected.jet, top: g.flight.tune.top, hit: c.up.hit, ammo: c.up.ammo, loaded: c.player.ammo, by: c.up.airframe, take: document.getElementById('takeoff').innerText.replace(/\s+/g, ' ') }; });
    check('the delta flies: its own numbers, lighter armour and 44 missiles, and the card at take-off names it', j.flying && j.shown === 'dl9' && j.flown === 'dl9' && j.top === 0.96 && Math.abs(j.hit - 1 / 0.8) < 1e-9 && j.ammo === 44 && j.loaded === 44 && j.by === 'dl9' && /You fly\s*DL-9 Quickthorn/i.test(j.take), JSON.stringify(j));
    await page.screenshot({ path: 'shots/flow-8-delta.jpg', type: 'jpeg', quality: 86 });
    await page.evaluate(() => window.__game.end()); await sleep(400);
  }
  await page.close();
}

console.log('errors:', errors);
await browser.close(); server.close();
process.exit(fails || errors ? 1 : 0);
