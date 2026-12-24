// Opens the hangar in headless Chrome: looks at every paint scheme on the jet and every tab at phone sizes, then
// works it on the real page by touch and by controller (paint, upgrades, loadout, the question before spending,
// record, back, fly, the sortie card, a restart). Slow here: run it sparingly.
// usage: flock /tmp/chrome.lock node tools/hangartest.chrome.mjs [looks|flow|all]
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
fs.mkdirSync('shots', { recursive: true });      // screenshots land here
const what = process.argv[2] ?? 'all';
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

// ---- looks: single frames through the test hook in main.js, so nothing has to run in real time
if (what !== 'flow') {
  const page = await newPage(640, 360);
  await page.goto(`${base}?nosw=1&still=1`, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction('window.__ready === true', { timeout: 300000 });
  const ids = await page.evaluate(async () => { const m = await import('./src/paint.js'); window.__paints = m.PAINTS; return m.PAINTS.map(p => p.id); });
  // every scheme from above and from below
  for (const id of ids) {
    for (const [name, orbit] of [['top', 2.45], ['under', -2.62]]) {
      const ms = await page.evaluate((id, orbit) => {
        const t = performance.now(), F = window.__flight;
        F.game.jet.setPaint(window.__paints.find(p => p.id === id));
        const paintMs = performance.now() - t;
        F.still({ w: 640, h: 360, cam: 'orbit', orbit, dist: 25, height: 2 });
        return Math.round(paintMs);
      }, id, orbit);
      await (await page.$('#view')).screenshot({ path: `shots/paint-${id}-${name}.png` });
      if (name === 'top') console.log(`painted ${id} in ${ms} ms`);
    }
  }
  // the other two jets, close to, from above and below and from the side, in a bold scheme and a quiet one
  for (const [jet, paint] of [['dl9', 'display'], ['st44', 'storm'], ['dl9', 'grey'], ['sf26', 'display']]) {
    const r = await page.evaluate((jet, paint) => {
      const t = performance.now(), g = window.__flight.game;
      g.jet.setAirframe(jet, window.__paints.find(p => p.id === paint)); g.jet.setPaint(window.__paints.find(p => p.id === paint));
      return { ms: Math.round(performance.now() - t), shown: g.jet.airframeId, worn: g.jet.paintId, own: g.jet.skin.map !== g.jet.paint.map, orm: g.jet.skin.roughnessMap === g.jet.paint.orm };
    }, jet, paint);
    for (const [name, orbit, height] of [['top', 2.45, 3], ['under', -2.62, 2], ['side', 1.2, 0.5]]) {
      if (paint === 'grey' && name !== 'top') continue;
      await page.evaluate((orbit, height) => window.__flight.still({ w: 640, h: 360, cam: 'orbit', orbit, dist: 17, height }), orbit, height);
      await (await page.$('#view')).screenshot({ path: `shots/jet-${jet}-${paint}-${name}.png` });
    }
    console.log(`built and painted ${jet} in ${paint} in ${r.ms} ms`);
    check(`${jet} in ${paint}: on show, with sheets of its own unless it is the first jet`, r.shown === jet && r.worn === paint && r.own && r.orm === (jet === 'sf26'), JSON.stringify(r));
  }
  // an enemy beside the player in the boldest scheme: it must still be the sand-coloured grey it always was
  await page.evaluate(() => window.__flight.still({ w: 640, h: 360, cam: 'chase', enemies: [[14, 2, 30, 0, 'extend']] }));
  await (await page.$('#view')).screenshot({ path: 'shots/paint-enemy.png' });
  const same = await page.evaluate(() => { const g = window.__flight.game; return g.combat.enemyMesh.material.map === g.jet.paint.map && g.jet.skin.map !== g.jet.paint.map; });
  check('enemy jets keep the plain sheet while the player wears another', same);
  // the hangar screen at phone sizes
  await page.evaluate(() => { const g = window.__flight.game; g.progress.wipe(); g.progress.earn(1800, 'test'); g.progress.kill(1, 'gun'); g.jet.setPaint(window.__paints[0]); });
  for (const [name, w, h] of [['land', 844, 390], ['small', 667, 375], ['port', 390, 844]]) {
    await page.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    await page.evaluate((w, h) => { const g = window.__flight.game; g.hangar.close(); g.hangar.open({ snap: true }); window.__flight.still({ w, h, cam: 'orbit', orbit: 2.45 }); }, w, h);
    await page.screenshot({ path: `shots/hangar-${name}-paint.png` });
    const box = await page.evaluate(() => {
      const r = document.querySelector('#hangar .sheet').getBoundingClientRect(), small = [];
      for (const b of document.querySelectorAll('#hangar button')) { const q = b.getBoundingClientRect(); if (q.width && (q.width < 43.5 || q.height < 43.5)) small.push(`${b.id || b.dataset.paint || b.dataset.medal || b.textContent} ${Math.round(q.width)}x${Math.round(q.height)}`); }
      const body = document.querySelector('#hg-paint');
      return { left: Math.round(r.left), top: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), small, scrolls: body.scrollHeight - body.clientHeight, focus: document.activeElement?.dataset?.paint ?? document.activeElement?.id };
    });
    check(`${name}: buttons are at least 44 px and the paint tab fits`, box.small.length === 0 && box.scrolls <= 0, JSON.stringify(box));
    await page.evaluate(() => { document.querySelector('[data-paint="night"]').click(); document.querySelector('[data-hg-tab="record"]').click(); document.querySelector('[data-medal="gun-kill"]').click(); });
    await page.screenshot({ path: `shots/hangar-${name}-record.png` });
    const rec = await page.evaluate(() => { const body = document.querySelector('#hg-record'); return { scrolls: body.scrollHeight - body.clientHeight, info: document.querySelector('#hg-medal-info').textContent, worn: window.__flight.game.jet.paintId }; });
    check(`${name}: the record tab fits`, rec.scrolls <= 0, JSON.stringify(rec));
    // the new tabs: upgrades, loadout, and the question asked before spending
    const look = (tab, pick, body) => page.evaluate((tab, pick, body) => {
      document.querySelector(`[data-hg-tab="${tab}"]`).click();
      for (const sel of pick) document.querySelector(sel)?.click();
      const small = [], el = document.querySelector(body), sheet = document.querySelector('#hangar .sheet').getBoundingClientRect();
      for (const b of document.querySelectorAll('#hangar button')) { const q = b.getBoundingClientRect(); if (q.width && (q.width < 43.5 || q.height < 43.5 || q.right > sheet.right + 0.5 || q.left < sheet.left - 0.5)) small.push(`${b.id || b.dataset.up || b.dataset.wp || b.textContent} ${Math.round(q.width)}x${Math.round(q.height)}`); }
      const clipped = [...el.querySelectorAll('button span, .hg-name b, .hg-name span')].filter(e => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').map(e => e.textContent);
      return { small, clipped, scrolls: el.scrollHeight - el.clientHeight, text: el.innerText.replace(/\s+/g, ' ').slice(0, 260), tabs: [...document.querySelectorAll('[data-hg-tab]')].filter(b => !b.hidden).map(b => b.textContent + ' ' + Math.round(b.getBoundingClientRect().width) + (b.scrollWidth > b.clientWidth + 1 ? ' CUT' : '')).join(', ') };
    }, tab, pick, body);
    const up = await look('upgrades', ['[data-up="engine"]'], '#hg-upgrades');
    await page.screenshot({ path: `shots/hangar-${name}-upgrades.png` });
    check(`${name}: the upgrades tab fits, buttons at least 44 px, no tab name cut short`, up.small.length === 0 && up.scrolls <= 0 && !/CUT/.test(up.tabs) && /Top speed 972/.test(up.text) && /Level 1: Top speed 1,011, speeds up 15% quicker/.test(up.text), JSON.stringify(up));
    const lo = await look('loadout', ['[data-wp="sunlance"]'], '#hg-loadout');
    await page.screenshot({ path: `shots/hangar-${name}-loadout.png` });
    check(`${name}: the loadout tab fits and lists the weapons with their rounds`, lo.small.length === 0 && lo.scrolls <= 0 && /Quartet ×16/i.test(lo.text) && /Sunlance ×6/i.test(lo.text) && /2,000 credits/i.test(lo.text) && /6 rounds carried/.test(lo.text), JSON.stringify(lo));
    const ask = await look('upgrades', ['[data-up="armour"]', '#hg-up-buy'], '#hg-ask');
    await page.screenshot({ path: `shots/hangar-${name}-ask.png` });
    const jt = await look('jets', ['#hg-no', '[data-jet="st44"]'], '#hg-jets');
    await page.screenshot({ path: `shots/hangar-${name}-jets.png` });
    check(`${name}: the jets tab fits and shows the jet's name, price and numbers`, jt.small.length === 0 && jt.scrolls <= 0 && jt.clipped.length === 0 && !/CUT/.test(jt.tabs) && /ST-44 Bulwark/.test(jt.text) && /9,000 credits/i.test(jt.text) && /Armour/i.test(jt.text), JSON.stringify(jt));
    check(`${name}: the question before spending fits and says what is bought, the price and what is left`, ask.small.length === 0 && ask.scrolls <= 0 && /Armour level 1 800 credits/i.test(ask.text) && /You have 1,950 credits\. This leaves 1,150\./.test(ask.text) && /Cancel/i.test(ask.text), JSON.stringify(ask));
    await page.evaluate(() => document.querySelector('#hg-no').click());
  }
  await page.close();
}

// ---- flow: the real page, worked by touch
if (what !== 'looks') {
  const page = await newPage(844, 390);
  const tap = async sel => { const b = await (await page.$(sel)).boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await sleep(350); };
  const state = () => page.evaluate(() => {
    const g = window.__game, p = g.progress;
    return { open: !document.getElementById('hangar').hidden, start: !document.getElementById('start').hidden, flying: document.body.classList.contains('flying'), worn: g.jet.paintId, chosen: p.selected.paint,
      credits: p.credits, owned: p.owned.paints.join(), buy: document.getElementById('hg-buy').hidden ? 'hidden' : document.getElementById('hg-buy').textContent + (document.getElementById('hg-buy').disabled ? ' (off)' : ''),
      slid: g.hangar.turned > 0, toast: document.getElementById('toast').textContent, saved: localStorage.getItem('sft-pilot'), focus: document.activeElement?.dataset?.paint ?? document.activeElement?.dataset?.up ?? document.activeElement?.dataset?.wp ?? document.activeElement?.id ?? '',
      ask: !document.getElementById('hg-ask').hidden, askText: document.getElementById('hg-ask').innerText.replace(/\s+/g, ' '), scene: g.sound.scene, up: JSON.stringify(p.upgrades), turn: g.flight.tune.turn, weapon: g.arsenal?.current?.id, carried: p.selected.weapon,
      weapons: p.owned.weapons.join(), card: !document.getElementById('sortie').hidden, cardText: document.getElementById('sortie').innerText.replace(/\s+/g, ' '),
      upBuy: document.getElementById('hg-up-buy').hidden ? 'hidden' : document.getElementById('hg-up-buy').textContent + (document.getElementById('hg-up-buy').disabled ? ' (off)' : '') };
  });
  // start as a new pilot (the looks above leave a record behind), once: the restart further down must keep what is earned here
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
  check('Cancel spends nothing and goes back to the paint', !s.ask && s.credits === 2000 && s.owned === 'grey,storm' && s.buy === 'Buy for 1,500', JSON.stringify({ ...s, saved: undefined }));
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
    return { shown: g.jet.airframeId, flown: p.selected.jet, owned: p.owned.jets.join(), credits: p.credits, top: g.flight.frame.top, turn: g.flight.tune.turn, buy: b('hg-jet-buy'), fly: b('hg-jet-fly'), tells: p.airframe, ammo: g.combat.up.ammo, hit: g.combat.up.hit, loaded: g.combat.player.ammo, medal: !!p.medals['first-upgrade'] }; });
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
  await tap('[data-hg-tab="paint"]');
  await tap('[data-paint="display"]'); await tap('[data-hg-tab="record"]'); await tap('[data-medal="new-colours"]');
  await sleep(600); s = await state();
  await page.screenshot({ path: 'shots/flow-3-record.jpg', type: 'jpeg', quality: 86 });
  await tap('#hg-back'); s = await state();
  check('Back returns to the title screen and its music, wearing the paint that is owned', !s.open && s.start && s.worn === 'night' && s.focus === 'hangar-open' && s.scene === 'title', JSON.stringify({ ...s, saved: undefined }));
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
        for (let n = 0; n < 14 && document.activeElement !== to; n++) {
          const f = document.activeElement.getBoundingClientRect(), t = to.getBoundingClientRect();
          const dy = (t.top + t.bottom - f.top - f.bottom) / 2, dx = (t.left + t.right - f.left - f.right) / 2;
          await window.__press(Math.abs(dy) > 12 ? (dy < 0 ? 12 : 13) : dx < 0 ? 14 : 15);
        }
        return document.activeElement === to;
      };
    });
    await page.evaluate(() => window.__game.progress.earn(2500, 'test'));
    const pad = (fn, ...a) => page.evaluate(fn, ...a);
    await pad(() => window.__press(0)); await sleep(300); s = await state();
    check('pad: Cross on the Hangar button opens the hangar and does not start a flight', s.open && !s.flying && s.focus === 'night', JSON.stringify({ open: s.open, flying: s.flying, focus: s.focus }));
    let ok = await pad(async () => (await window.__walk('[data-hg-tab="loadout"]')) && (await window.__press(0), true)); s = await state();
    const tabOn = await pad(() => !document.getElementById('hg-loadout').hidden);
    check('pad: the D-pad reaches the Loadout tab and Cross opens it', ok && tabOn, `${ok} ${tabOn} focus ${s.focus}`);
    ok = await pad(() => window.__walk('[data-wp="sunlance"]'));
    const seen = await pad(() => document.getElementById('hg-wp-name').textContent + ' / ' + document.getElementById('hg-wp-state').textContent);
    check('pad: moving onto a weapon shows what it is and what it costs', ok && seen === 'Sunlance / 2,000 credits', seen);
    ok = await pad(async () => (await window.__walk('#hg-wp-buy')) && (await window.__press(0), true)); s = await state();
    check('pad: Cross on Buy asks first, with the ring on the answer', ok && s.ask && s.focus === 'hg-yes' && s.credits === 3200, JSON.stringify({ ok, ask: s.ask, focus: s.focus, credits: s.credits }));
    await pad(() => window.__press(1)); s = await state();
    check('pad: Circle cancels the question, and the hangar stays open', !s.ask && s.open && s.credits === 3200 && s.weapons === 'quartet', JSON.stringify({ ask: s.ask, open: s.open, focus: s.focus }));
    ok = await pad(async () => { if (!(await window.__walk('#hg-wp-buy'))) return false; await window.__press(0); await window.__press(0); return true; }); await sleep(300); s = await state();
    check('pad: Cross twice buys it, and it is carried at once', ok && !s.ask && s.credits === 1200 && s.weapons === 'quartet,sunlance' && s.carried === 'sunlance' && s.weapon === 'sunlance' && s.focus === 'sunlance', JSON.stringify({ ok, credits: s.credits, weapons: s.weapons, carried: s.carried, weapon: s.weapon, focus: s.focus }));
    await page.screenshot({ path: 'shots/flow-3b-loadout-pad.jpg', type: 'jpeg', quality: 86 });
    ok = await pad(async () => (await window.__walk('[data-wp="quartet"]')) && (await window.__press(0), true)); s = await state();
    check('pad: Cross on a weapon that is owned carries it', ok && s.carried === 'quartet' && s.weapon === 'quartet', `${s.carried} ${s.weapon}`);
    ok = await pad(async () => (await window.__walk('[data-wp="sunlance"]')) && (await window.__press(0), true));
    const reach = await pad(async () => { const out = []; for (const sel of ['[data-hg-tab="upgrades"]', '[data-hg-tab="record"]', '#hg-back', '[data-hg-tab="paint"]']) out.push(await window.__walk(sel)); await window.__press(0); out.push(await window.__walk('[data-paint="display"]'), await window.__walk('#hg-back')); return out.join(); });
    check('pad: every tab, the swatches and Back can be reached with the D-pad', ok && reach === 'true,true,true,true,true,true', reach);
    await pad(() => window.__press(1)); await sleep(300); s = await state();
    check('pad: Circle leaves the hangar', !s.open && s.start && s.carried === 'sunlance' && s.weapon === 'sunlance', JSON.stringify({ open: s.open, start: s.start, carried: s.carried }));
    await pad(() => { delete navigator.getGamepads; });
    await tap('#hangar-open'); await tap('#hg-back');      // (a touch puts the ring away again)
  }
  await page.keyboard.press('Enter'); await sleep(400); s = await state();
  check('Enter on the Hangar button opens the hangar and does not start a flight', s.open && !s.flying && !s.start);
  await page.keyboard.press('Escape'); await sleep(400); s = await state();
  check('Escape goes back', !s.open && s.start);
  await sleep(2500);
  await tap('#fly'); await sleep(1500); s = await state();
  check('Fly still starts the game, with the picture back in the middle', s.flying && !s.open && !s.slid, JSON.stringify({ flying: s.flying, slid: s.slid }));
  await page.evaluate(() => { const c = window.__game.combat; document.getElementById('toast').textContent = ''; c.onEvent('kill', 1, 'gun'); c.onEvent('kill', 0, 'missile'); c.onEvent('clear'); });
  // (the fight's own notices share the line, so catch ours when it comes rather than at a fixed moment)
  const told = await page.waitForFunction(() => /Medal earned: (First kill|Close work|Untouched)/.test(document.getElementById('toast').textContent), { timeout: 9000, polling: 100 }).then(() => true, () => false);
  s = await state();
  check('kills in flight pay credits and earn medals', s.credits === 1200 + 150 + 100 + 150 && told && JSON.parse(s.saved).stats.gunKills === 1, `${s.credits} "${s.toast}"`);
  await page.screenshot({ path: 'shots/flow-4-fly.jpg', type: 'jpeg', quality: 86 });
  // (as if the weapon had been swapped in flight for one that is not owned: the hangar's choice must come back)
  await page.evaluate(() => { window.__game.arsenal.select('cinder'); window.__game.end(); }); await sleep(500); s = await state();
  check('back on the title screen a card says what the sortie came to', s.card && s.start && /Kills 2/i.test(s.cardText) && /Credits \+400/i.test(s.cardText) && /Medals: /.test(s.cardText) && /First kill/.test(s.cardText), s.cardText);
  await page.screenshot({ path: 'shots/flow-4b-card.jpg', type: 'jpeg', quality: 86 });
  const clear = await page.evaluate(() => { const c = document.getElementById('sortie-card').getBoundingClientRect(), hit = b => b.width && !(b.right < c.left || b.left > c.right || b.bottom < c.top || b.top > c.bottom);
    return { card: [c.left, c.top, c.right, c.bottom].map(Math.round), over: [...document.querySelectorAll('#start button, #start h1, #start .cols')].filter(e => hit(e.getBoundingClientRect())).map(e => e.id || e.tagName), panel: window.__game.nav.panel?.id }; });
  check('the card covers nothing on the title screen and leaves it the controller', clear.over.length === 0 && clear.panel === 'start' && clear.card[0] >= 0 && clear.card[2] <= 844, JSON.stringify(clear));
  await tap('#sortie-card'); s = await state();
  check('a tap puts the card away', !s.card && s.start && !s.flying);
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 240000 });
  s = await state();
  check('after a restart the paint and the record are still there', s.worn === 'night' && s.chosen === 'night' && s.credits === 1600 && s.owned === 'grey,storm,night', JSON.stringify({ worn: s.worn, credits: s.credits, owned: s.owned }));
  check('...and the upgrade is fitted and the chosen special weapon is carried again', s.turn === 1.05 && s.up === '{"engine":0,"agility":1,"armour":0,"missiles":0,"flares":0}' && s.carried === 'sunlance' && s.weapon === 'sunlance' && !s.card, JSON.stringify({ turn: s.turn, up: s.up, carried: s.carried, weapon: s.weapon, card: s.card }));
  // the same on a phone held upright
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await sleep(2500);
  await page.screenshot({ path: 'shots/flow-5-title-tall.jpg', type: 'jpeg', quality: 86 });
  await tap('#hangar-open'); await tap('[data-hg-tab="record"]');
  await sleep(6000); s = await state();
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
    await tap('#sortie-card'); await tap('#hangar-open'); await tap('[data-hg-tab="jets"]'); await tap('[data-jet="dl9"]'); await tap('#hg-jet-fly'); await tap('#hg-back');
    await tap('#fly'); await sleep(1500);
    const j = await page.evaluate(() => { const g = window.__game, c = g.combat; return { flying: document.body.classList.contains('flying'), shown: g.jet.airframeId, flown: g.progress.selected.jet, top: g.flight.tune.top, hit: c.up.hit, ammo: c.up.ammo, loaded: c.player.ammo, by: c.up.airframe, parts: g.jet.mesh.discs.length, flames: g.jet.flames.filter(f => f.visible).length }; });
    check('the delta flies: one engine, its own numbers, lighter armour and 44 missiles', j.flying && j.shown === 'dl9' && j.flown === 'dl9' && j.top === 0.96 && Math.abs(j.hit - 1 / 0.8) < 1e-9 && j.ammo === 44 && j.loaded === 44 && j.by === 'dl9' && j.parts === 1 && j.flames === 1, JSON.stringify(j));
    await page.screenshot({ path: 'shots/flow-8-delta.jpg', type: 'jpeg', quality: 86 });
    await page.evaluate(() => window.__game.end()); await sleep(400);
  }
  await page.close();
}

console.log('errors:', errors);
await browser.close(); server.close();
process.exit(fails || errors ? 1 : 0);
