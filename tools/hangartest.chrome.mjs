// Looks at the hangar in headless Chrome, in single frames through the test hook (nothing runs in real time):
// every tab at three phone sizes (does it fit, is anything cut short, are the buttons 44 px, does the list of
// aircraft scroll), the nameplate on the title screen and the card at take-off. About 25 seconds.
// With `paint` it first pictures every paint scheme and two more aircraft from above, below and the side (how
// aircraft are drawn and painted is the drawing code's business now, so that part is only run when asked for).
// The hangar worked on the real page is two more files, each well under two minutes: hangarflowtest.chrome.mjs
// (by touch) and hangarpadtest.chrome.mjs (controller, keys, a flight, a restart, a tall screen). The thinking
// behind the buttons is checked without a browser by tools/hangartrytest.node.mjs.
// usage: flock -w 300 /tmp/chrome.lock node tools/hangartest.chrome.mjs [paint]
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
fs.mkdirSync('shots', { recursive: true });      // screenshots land here
const what = ['paint', 'go'].includes(process.argv[2]) ? process.argv[2] : 'tabs';      // (go: only the last part, from the hangar into the air and on to the missions)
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
// ---- looks: single frames through the test hook in main.js, so nothing has to run in real time
if (what !== 'go') {
  const page = await newPage(640, 360);
  await page.goto(`${base}?nosw=1&still=1`, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction('window.__ready === true', { timeout: 300000 });
  const ids = await page.evaluate(async () => { const m = await import('./src/paint.js'); window.__paints = m.PAINTS; return m.PAINTS.map(p => p.id); });
  // every scheme from above and from below (only with `paint`)
  for (const id of what === 'tabs' ? [] : ids) {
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
  for (const [jet, paint] of what === 'tabs' ? [] : [['dl9', 'display'], ['st44', 'storm'], ['dl9', 'grey'], ['sf26', 'display']]) {
    const r = await page.evaluate((jet, paint) => {
      const t = performance.now(), g = window.__flight.game;
      g.jet.setAirframe(jet, window.__paints.find(p => p.id === paint)); g.jet.setPaint(window.__paints.find(p => p.id === paint));
      return { ms: Math.round(performance.now() - t), shown: g.jet.airframe ?? g.jet.airframeId, worn: g.jet.paintId, own: g.jet.skin.map !== g.jet.paint.map, orm: g.jet.skin.roughnessMap === g.jet.paint.orm };
    }, jet, paint);
    for (const [name, orbit, height] of [['top', 2.45, 3], ['under', -2.62, 2], ['side', 1.2, 0.5]]) {
      if (paint === 'grey' && name !== 'top') continue;
      await page.evaluate((orbit, height) => window.__flight.still({ w: 640, h: 360, cam: 'orbit', orbit, dist: 17, height }), orbit, height);
      await (await page.$('#view')).screenshot({ path: `shots/jet-${jet}-${paint}-${name}.png` });
    }
    console.log(`built and painted ${jet} in ${paint} in ${r.ms} ms`);
    check(`${jet} in ${paint}: on show, with sheets of its own`, r.shown === jet && r.worn === paint && r.own && !r.orm, JSON.stringify(r));
  }
  // an enemy beside the player in the boldest scheme: it must still be the sand-coloured grey it always was
  if (what !== 'tabs') {
    await page.evaluate(() => window.__flight.still({ w: 640, h: 360, cam: 'chase', enemies: [[14, 2, 30, 0, 'extend']] }));
    await (await page.$('#view')).screenshot({ path: 'shots/paint-enemy.png' });
    // (the enemy's shapes carry their own colours now, with no sheet at all: ask every one of the fight's meshes, combat.foeMesh)
    const same = await page.evaluate(() => {
      const g = window.__flight.game, mine = g.jet.skin?.map ?? null, foes = Object.values(g.combat.foeMesh ?? {}).flatMap(k => [k.close, k.far]);
      return { n: foes.length, clean: foes.every(m => m?.material && (m.material.map == null || m.material.map !== mine)), own: mine !== g.jet.paint.map };
    });
    check('no enemy shape is drawn with the sheet the player\'s jet is painted on', same.n >= 2 && same.clean && same.own, JSON.stringify(same));
  }
  // the hangar screen at phone sizes
  await page.evaluate(() => { const g = window.__flight.game; g.progress.wipe(); g.progress.earn(1800, 'test'); g.progress.kill(1, 'gun'); g.jet.setPaint(window.__paints[0]); });
  for (const [name, w, h] of [['land', 844, 390], ['small', 667, 375], ['port', 390, 844]].filter(z => !process.argv[3] || process.argv[3].includes(z[0]))) {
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
    // (round 12) the Record tab: a button a group, the medals a line each; the last on it are reached by scrolling the list alone
    const rec = await page.evaluate(() => {
      const g = window.__flight.game, p = g.progress; window.__was = JSON.stringify(p.record); p.record.medals['ten-kills'] = 1;      // (put back as it was after these)
      g.hangar.close(); g.hangar.open({ tab: 'paint', snap: true });      // (a tab named: it opens on the aircraft flown, not on one just tried)
      const day = Math.floor(Date.now() / 1000) - 86400 * 3;
      p.record.medals['first-kill'] = p.record.medals.streak = 1; p.record.when['first-kill'] = day; p.record.when.streak = day + 90000; p.record.stats.missileKills = 34; p.record.stats.bestStreak = 6;
      document.querySelector('[data-paint="night"]').click(); document.querySelector('[data-hg-tab="record"]').click();
      return { opens: g.hangar.record.group, lines: document.querySelectorAll('#hg-medals button').length };
    });
    await page.screenshot({ path: `shots/hangar-${name}-record.png` });
    const med = await page.evaluate(() => {
      const wide = [], seen = {};
      for (const b of document.querySelectorAll('#hg-groups button')) {
        b.click();
        const list = document.querySelector('#hg-medals'), body = document.querySelector('#hg-record'), r = list.getBoundingClientRect(), bb = body.getBoundingClientRect();
        seen[b.dataset.group] = [list.children.length, Math.round(r.height), body.scrollHeight - body.clientHeight, Math.round(bb.bottom - r.bottom)];
        for (const m of list.children) if (m.scrollWidth > m.clientWidth + 1 || m.getBoundingClientRect().height < 43.5 || [...m.querySelectorAll('b,em,small')].some(e => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline')) wide.push(m.dataset.medal);
      }
      document.querySelector('[data-group="weapons"]').click();
      return { wide, seen, near: document.querySelector('.hg-near').innerText.replace(/\s+/g, ' '), ten: document.querySelector('[data-medal="fifty-kills"]').innerText.replace(/\s+/g, ' ') };
    });
    await page.screenshot({ path: `shots/hangar-${name}-medals.png` });
    check(`${name}: the record opens on the newest; every group's list keeps inside the panel, two lines or more in view, no words cut`, rec.opens === 'newest' && rec.lines >= 5 && !med.wide.length && Object.values(med.seen).every(v => v[0] > 1 && v[1] >= 92 && v[2] <= 0 && v[3] >= -6), JSON.stringify({ rec, med }));
    check(`${name}: a medal says how near it is, and the group its nearest`, /35 of 50/.test(med.ten) && /Nearest: Sky sweeper 35 of 50/i.test(med.near), JSON.stringify([med.ten, med.near]));
    // (round 12) the logbook: ten flights, a line each, all of it in view on a phone on its side
    const bk = await page.evaluate(() => {
      const g = window.__flight.game, r = g.progress.record, now = Math.floor(Date.now() / 1000), q = s => document.querySelector(s);
      Object.assign(r.kinds, { fighter: 21, drone: 6, ace: 3, heavy: 2, cargo: 2, escort: 1, radar: 1 }); Object.assign(r.used, { missile: 22, quartet: 8 }); Object.assign(r.stats, { longest: 5230, highest: 9810, lowest: 14, landings: 3, time: 9350, sorties: 23, shotDown: 7, missionsCleared: 6 });
      r.jets.vg31 = { sorties: 11, kills: 20, time: 5000 };
      const ids = [['free', null], ['mission', 'daily'], ['mission', g.missions?.list?.[0]?.id ?? null], ['mission', g.missions?.list?.at(-1)?.id ?? null], ['proving', 'dash']];
      r.log = Array.from({ length: 10 }, (_, i) => ({ at: now - i * 40000, jet: i % 3 ? 'vg31' : 'bw52', mode: ids[i % 5][0], id: ids[i % 5][1], won: i % 5 === 0 ? null : i !== 6, rank: i % 5 && i % 5 < 4 && i !== 6 ? 'SAB'[i % 3] : null, kills: i * 3 % 14, time: 95 + i * 61, pay: 500, lost: 0, landed: i === 5 ? 1 : 0 }));
      q('#hg-book-open').click();
      const sheet = q('#hangar .sheet').getBoundingClientRect(), spread = q('.hg-spread'), back = q('#hg-book-back').getBoundingClientRect(), log = q('#hg-log').getBoundingClientRect();
      return { up: g.hangar.sheet, rows: q('#hg-log').children.length, over: spread.scrollHeight - spread.clientHeight, back: back.height >= 43.5 && back.bottom <= sheet.bottom + 0.5, on: sheet.left >= 0 && sheet.right <= innerWidth && sheet.top >= 0 && sheet.bottom <= innerHeight, wide: Math.round(log.width),
        cut: [...document.querySelectorAll('#hg-stats dd, #hg-stats dt, #hg-log span')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent), look: q('#hg-look').getClientRects().length, line: q('#hg-log').children[2].innerText.replace(/\s+/g, ' ') };
    });
    await page.screenshot({ path: `shots/hangar-${name}-book.png` });
    check(`${name}: the logbook fits its page: ten flights and the facts beside them${name === 'port' ? '' : ' with nothing to scroll'}, nothing cut, the way back inside`, bk.up === 'book' && bk.rows === 11 && bk.over <= (name === 'port' ? 60 : 1) && bk.back && bk.on && !bk.cut.length && !bk.look, JSON.stringify(bk));
    // (round 12) "Take off": where to
    const off = await page.evaluate(() => {
      const g = window.__flight.game, q = s => document.querySelector(s);
      q('#hg-book-back').click(); q('[data-hg-tab="jets"]').click();
      const b = q('#hg-off').getBoundingClientRect(), sheet = q('#hangar .sheet').getBoundingClientRect(), foot = b.height >= 43.5 && b.right <= sheet.right + 0.5 && q('#hg-off').scrollWidth <= q('#hg-off').clientWidth + 1;
      q('#hg-off').click();
      const body = q('#hg-go'), btns = [...body.querySelectorAll('button')].filter(x => x.getClientRects().length);
      return { foot, sheet: g.hangar.sheet, words: btns.map(x => x.textContent), over: body.scrollHeight - body.clientHeight, cut: btns.filter(x => x.scrollWidth > x.clientWidth + 1).map(x => x.textContent), jet: q('#hg-go-jet').textContent };
    });
    await page.screenshot({ path: `shots/hangar-${name}-go.png` });
    check(`${name}: "Take off" at the foot of the panel asks where to: free flight, the next mission, the list, the proving flight, all in view`, off.foot && off.sheet === 'go' && off.words.length === 5 && off.over <= 0 && !off.cut.length, JSON.stringify(off));
    await page.evaluate(() => { document.querySelector('#hg-go-back').click(); document.querySelector('[data-hg-tab="record"]').click(); Object.assign(window.__flight.game.progress.record, JSON.parse(window.__was)); });
    // round 6: a page for each aircraft, from "By aircraft" beside Back on the Record tab
    const pg = await page.evaluate(() => {
      const g = window.__flight.game, q = s => document.querySelector(s), box = s => q(s).getBoundingClientRect();
      const sheet = box('#hangar .sheet'), each = box('#hg-each'), bk = box('#hg-back');
      const foot = each.height >= 43.5 && bk.height >= 43.5 && each.width >= 80 && bk.width >= 60 && bk.right <= each.left && each.right <= sheet.right + 0.5 && each.bottom <= sheet.bottom + 0.5 && q('#hg-each').scrollWidth <= q('#hg-each').clientWidth + 1;
      q('#hg-each').click();
      const rows = q('#hg-page-rows'), back = box('#hg-page-back'), seats = [...document.querySelectorAll('#hg-page-seats button')].map(b => b.getBoundingClientRect());
      return { foot, page: g.hangar.page, up: !q('#hg-page').hidden, tabs: q('#hg-tabs').getClientRects().length, rowsOver: rows.scrollHeight - rows.clientHeight, lines: rows.innerText.replace(/\s+/g, ' ').slice(0, 400),
        backIn: back.bottom <= sheet.bottom + 0.5 && back.height >= 43.5 && back.width > 100, seats: seats.length, seatLow: seats.filter(r => r.height < 43.5 || r.width < 43.5).length, name: q('#hg-page-name').textContent, flown: q('#hg-page-flown').textContent };
    });
    await page.screenshot({ path: `shots/hangar-${name}-page.png` });
    check(`${name}: "By aircraft" sits beside Back, and an aircraft's page fits: a button an aircraft, its lines without scrolling, the way back inside the panel`,
      pg.foot && pg.up && pg.tabs === 0 && pg.page === 'sf26' && pg.seats >= 9 && pg.seatLow === 0 && pg.rowsOver <= 0 && pg.backIn && /Missions/i.test(pg.lines) && /Proving flights/i.test(pg.lines) && /Not yet/.test(pg.lines), JSON.stringify(pg));
    await page.evaluate(() => document.querySelector('#hg-page-back').click());
    // the new tabs: upgrades, loadout, and the question asked before spending
    const look = (tab, pick, body) => page.evaluate((tab, pick, body) => {
      document.querySelector(`[data-hg-tab="${tab}"]`).click();
      for (const sel of pick) document.querySelector(sel)?.click();
      const small = [], el = document.querySelector(body), sheet = document.querySelector('#hangar .sheet').getBoundingClientRect();
      // (a button in the panel keeps inside the panel; "Look closer" lives out in the picture and is held to its size alone)
      for (const b of document.querySelectorAll('#hangar button')) { const q = b.getBoundingClientRect(), inside = !!b.closest('.sheet') && !b.closest('#hg-jet-tiles'); if (q.width && (q.width < 43.5 || q.height < 43.5 || (inside && (q.right > sheet.right + 0.5 || q.left < sheet.left - 0.5)))) small.push(`${b.id || b.dataset.up || b.dataset.wp || b.textContent} ${Math.round(q.width)}x${Math.round(q.height)}`); }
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
    // the Jets tab: a list of nine that scrolls, beside the one on show. Looked at with the fullest aircraft (the
    // most words), the dearest, and one from the middle of the list.
    await page.evaluate(() => document.querySelector('#hg-no').click());
    for (const jet of ['tb12', 'bw52', 'st44']) {
      const jt = await look('jets', [`[data-jet="${jet}"]`], '#hg-jets');
      const fit = await page.evaluate(jet => {
        const list = document.querySelector('#hg-jet-tiles'), det = document.querySelector('#hg-jet-detail'), row = document.querySelector(`[data-jet="${jet}"]`);
        row.focus();                               // (as the D-pad would: the row is brought into view)
        const l = list.getBoundingClientRect(), r = row.getBoundingClientRect(), rows = [...list.querySelectorAll('button')];
        const wide = [...det.querySelectorAll('p, .hg-bars div')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent.slice(0, 30));
        const cut = rows.filter(b => [...b.children].some(c => c.scrollWidth > b.clientWidth)).map(b => b.textContent);
        return { rows: rows.length, low: rows.filter(b => b.getBoundingClientRect().height < 43.5).length, listScrolls: list.scrollWidth - list.clientWidth, inView: r.top >= l.top - 1 && r.bottom <= l.bottom + 1,
          detailOver: det.scrollHeight - det.clientHeight, wide, cut, seen: Math.round(l.width / 75 * 10) / 10, detail: Math.round(det.getBoundingClientRect().width), beside: r.left >= l.left - 1 && r.right <= l.right + 1, on: window.__flight.game.jet.airframe ?? window.__flight.game.jet.airframeId };
      }, jet);
      await page.evaluate((w, h) => window.__flight.still({ w, h, cam: 'orbit', orbit: 2.45 }), w, h);
      await page.screenshot({ path: `shots/hangar-${name}-jets-${jet}.png` });
      check(`${name}: the Jets tab with the ${jet} on show: twenty pictures in a strip that slides, this one in view, nothing cut short, buttons at least 44 px`,
        jt.small.length === 0 && jt.scrolls <= 0 && jt.clipped.length === 0 && !/CUT/.test(jt.tabs) && fit.rows >= 9 && fit.beside && fit.low === 0 && fit.listScrolls > 40 && fit.inView && fit.wide.length === 0 && fit.cut.length === 0 && fit.on === jet,
        JSON.stringify({ ...fit, small: jt.small, clipped: jt.clipped, scrolls: jt.scrolls }));
      check(`${name}: ...and everything about it shows without scrolling the details`, fit.detailOver <= 0 && fit.seen >= 3, `details ${fit.detailOver} px over, ${fit.seen} pictures of the strip in view, details ${fit.detail} px wide`);
      // round 5: this one against the one you fly, its record, and the way to the showroom, all clear of the panel
      const show = await page.evaluate(() => {
        const box = sel => { const e = document.querySelector(sel); const r = e.getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom), up: e.getClientRects().length > 0, text: e.textContent }; };
        const hit = (a, b) => a.up && b.up && a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
        const sheet = box('#hangar .sheet'), look = box('#hg-look'), log = box('#hg-jet-log'), trade = box('#hg-jet-trade'), title = box('.hg-title'), W = innerWidth, H = innerHeight;
        const on = q => !q.up || (q.l >= 0 && q.t >= 0 && q.r <= W && q.b <= H);
        const seconds = [...document.querySelectorAll('#hg-jet-bars u')].map(u => u.getBoundingClientRect().width > 0);
        // (the words under the title, line by line: the title's own box is as wide as its widest line)
        const words = [...document.querySelectorAll('.hg-title > *')].filter(e => e.getClientRects().length > 0).map(e => { const g = document.createRange(); g.selectNodeContents(e); const r = g.getBoundingClientRect(), q = e.getBoundingClientRect(); return { l: r.left, t: Math.max(r.top, q.top), r: r.right, b: Math.min(r.bottom, q.bottom), up: true }; });      // (no higher than its own line: a tall letter's empty head is no word)
        // where the aircraft is drawn: the middle of the space beside the panel (above it on a tall screen), about a sixth of the screen's height tall
        const cx = sheet.r - sheet.l > W * 0.7 ? W / 2 : sheet.l / 2, cy = sheet.r - sheet.l > W * 0.7 ? (64 + sheet.t) / 2 : (title.b + look.t) / 2, jet = { l: cx - 80, r: cx + 80, t: cy - 30, b: cy + 30, up: true };
        return { look, log, trade, vs: document.querySelector('#hg-jet-bars').dataset.vs, onScreen: on(look) && on(log) && on(trade), clear: !hit(look, sheet) && !hit(log, sheet.r - sheet.l > W * 0.7 ? sheet : { ...sheet, l: document.querySelector('#hg-tabs').getBoundingClientRect().left - 4 }) && !hit(look, log) && !words.some(q => hit(look, q) || hit(log, q)), offJet: !hit(jet, log) && !hit(jet, look) && !words.some(q => hit(jet, q)), seconds, titleBottom: title.b, jet, H };
      });
      check(`${name}: the ${jet} against the one flown: a second bar on all six, against whom said over them, its record, and "Look closer", none over the panel or each other`,
        show.seconds.length === 6 && show.seconds.every(Boolean) && !show.trade.up && /^Against your Ashwing$/.test(show.vs) && show.log.up && /Nothing on record yet\. Its first sortie pays 200 credits\./.test(show.log.text) && show.look.up && show.onScreen && show.clear, JSON.stringify(show));
      check(`${name}: ...and none of those words lies over the aircraft`, show.offJet, `aircraft about ${JSON.stringify(show.jet)}, words under the title end at ${show.titleBottom}, the lines about it start at ${show.log.t}`);
      if (jet === 'st44') {
        // looking closer: the panel away, the aircraft mid-screen, one button to come back
        const away = await page.evaluate(async (w, h) => {
          const g = window.__flight.game, b = document.querySelector('#hg-look');
          b.click();
          await new Promise(r => setTimeout(r, 420));
          g.hangar.view.look = 1;
          window.__flight.still({ w, h, cam: 'orbit', orbit: 2.45 });
          const sheet = document.querySelector('#hangar .sheet'), usable = [...document.querySelectorAll('#hangar button')].filter(x => x.getClientRects().length > 0).map(x => x.id || x.dataset.look);
          return { closer: g.hangar.closer, sheetGone: sheet.getClientRects().length === 0, usable, label: b.textContent, back: b.hasAttribute('data-back') };
        }, w, h);
        await page.screenshot({ path: `shots/hangar-${name}-closer.png` });
        // round 6: the fixed looks stand beside the way back, on screen and clear of it; each is a picture to look at
        const looks = await page.evaluate(() => {
          const lk = document.querySelector('#hg-look').getBoundingClientRect(), hit = r => !(r.right <= lk.left || r.left >= lk.right || r.bottom <= lk.top || r.top >= lk.bottom);
          const bs = [...document.querySelectorAll('#hg-looks button')].filter(b => b.getClientRects().length > 0).map(b => b.getBoundingClientRect());      // ("Move" is away when nothing can be moved)
          return { n: bs.length, low: bs.filter(r => r.width < 43.5 || r.height < 43.5).length, off: bs.filter(r => r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight).length, over: bs.filter(hit).length, names: window.__flight.game.hangar.looks.join() };
        });
        const moves = await page.evaluate(() => typeof window.__flight.game.jet.show === 'function');
        check(`${name}: five fixed looks beside the way back (and "Move" when parts can be shown), each 44 px, on screen and clear of it`, looks.n === (moves ? 6 : 5) && looks.low === 0 && looks.off === 0 && looks.over === 0 && looks.names === 'nose,cockpit,tail,above,wheels', JSON.stringify(looks));
        for (const lk of name === 'land' ? ['nose', 'cockpit', 'tail', 'above', 'wheels'] : ['cockpit', 'wheels']) {
          const at = await page.evaluate((lk, w, h) => {
            const g = window.__flight.game; g.hangar.lookFrom(lk, true); window.__flight.still({ w, h, cam: 'orbit', orbit: g.rig.orbit });
            const world = g.jet.floorY, floor = typeof world === 'number' && Math.abs(world) > 100 ? +(world - g.flight.pos.y).toFixed(2) : world, cam = g.camera.position.y - g.flight.pos.y;      // (the floor is given in world metres: the lead, at the round 6 merge)
            return { fixed: g.hangar.fixed, tilt: +g.hangar.view.tilt.toFixed(3), low: g.hangar.view.low, floor, cam: +cam.toFixed(2), pressed: document.querySelector(`#hg-looks [data-look="${lk}"]`).getAttribute('aria-pressed') };
          }, lk, w, h);
          await page.screenshot({ path: `shots/hangar-${name}-look-${lk}.png` });
          check(`${name}: the look "${lk}" is taken, its button lit, the camera above the floor`, at.fixed === lk && at.pressed === 'true' && (typeof at.floor !== 'number' || at.cam > at.floor + 0.4), JSON.stringify(at));
        }
        await page.evaluate(() => { const g = window.__flight.game; g.hangar.lookFrom(null); g.hangar.view.zoom = 0; g.hangar.view.tilt = 0; g.hangar.view.aim = 0; g.rig.orbit = 2.45; });
        const home = await page.evaluate(async (w, h) => {
          const g = window.__flight.game, b = document.querySelector('#hg-look');
          b.click();
          await new Promise(r => setTimeout(r, 420));
          g.hangar.view.look = 0;
          window.__flight.still({ w, h, cam: 'orbit', orbit: 2.45 });
          const r = document.querySelector('#hangar .sheet').getBoundingClientRect();
          return { closer: g.hangar.closer, sheet: r.width > 100 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1, label: b.textContent, back: b.hasAttribute('data-back') };
        }, w, h);
        check(`${name}: "Look closer" takes the panel out of the page and leaves the way back and the looks; pressed again everything returns`,
          away.closer && away.sheetGone && /^hg-look,nose,cockpit,tail,above,wheels(,hg-move)?$/.test(away.usable.join()) && away.label === 'Back to the hangar' && away.back && !home.closer && home.sheet && home.label === 'Look closer' && !home.back, JSON.stringify({ away, home }));
        const said = await page.evaluate(() => ({ on: document.querySelector('#hg-on').textContent, all: document.querySelector('#hangar .sheet').innerText.replace(/\s+/g, ' '), cap: getComputedStyle(document.querySelector('#hg-jet-cap')).display !== 'none', about: getComputedStyle(document.querySelector('#hg-jet-about')).display !== 'none', words: document.querySelector('#hg-jet-cap').textContent }));
        check(`${name}: it says what it is, what it costs, how it handles and what it carries, and offers Try it and Buy`, /ST-44 Bulwark/i.test(said.all + said.on) && /Heavy striker/i.test(said.all) && /Bulwark 8,500/.test(said.all) && /Armou?r/i.test(said.all) && /Handling\s*Heavy, Needs its speed, Holds speed in a turn/i.test(said.all) && /Carries\s*84 missiles, specials \+25%/i.test(said.all) && /Try it/i.test(said.all) && /Need 6,550 more/i.test(said.all)
          && said.cap !== said.about && /Turns wide/.test(said.words), JSON.stringify(said));
      }
    }
    await page.evaluate(() => { document.querySelector('[data-hg-tab="upgrades"]').click(); document.querySelector('#hg-up-buy').click(); });
    check(`${name}: the question before spending fits and says what is bought, the price and what is left`, ask.small.length === 0 && ask.scrolls <= 0 && /Armor level 1 800 credits/i.test(ask.text) && /You have 1,950 credits\. This leaves 1,150\./.test(ask.text) && /Cancel/i.test(ask.text), JSON.stringify(ask));
    await page.evaluate(() => document.querySelector('#hg-no').click());
    // the title screen names the aircraft being flown, clear of everything else on it
    await page.evaluate((w, h) => { const g = window.__flight.game; g.hangar.close(); window.__flight.still({ w, h, cam: 'orbit', orbit: 2.45, startPanel: true }); document.body.classList.add('ready'); }, w, h);
    await page.screenshot({ path: `shots/title-${name}.png` });
    const plate = await page.evaluate(() => {
      const f = document.getElementById('flown'), c = f.getBoundingClientRect(), hit = b => b.width && !(b.right < c.left || b.left > c.right || b.bottom < c.top || b.top > c.bottom);
      return { up: !f.hidden, text: f.innerText.replace(/\s+/g, ' '), box: [c.left, c.top, c.right, c.bottom].map(Math.round), over: [...document.querySelectorAll('#start button, #start h1, #start p')].filter(e => hit(e.getBoundingClientRect())).map(e => e.id || e.tagName + ' ' + e.textContent.slice(0, 20)) };
    });
    check(`${name}: the title screen names the aircraft being flown, over nothing else`, plate.up && /SF-26 Ashwing/.test(plate.text) && plate.over.length === 0 && plate.box[0] >= 0 && plate.box[2] <= w, JSON.stringify(plate));
    // ...and so does a card for a few seconds at take-off (shown here as a test flight in the dearest aircraft)
    const take = await page.evaluate((w, h) => {
      const g = window.__flight.game;
      g.progress.tryOut('bw52'); g.begin(); window.__flight.still({ w, h, cam: 'chase', ui: true });
      const t = document.getElementById('takeoff'), c = t.firstElementChild.getBoundingClientRect(), out = { up: !t.hidden, text: t.innerText.replace(/\s+/g, ' '), box: [c.left, c.top, c.right, c.bottom].map(Math.round), flying: g.progress.airframe.id, shown: g.jet.airframe ?? g.jet.airframeId };
      return out;
    }, w, h);
    await page.screenshot({ path: `shots/takeoff-${name}.png` });
    const after = await page.evaluate(() => { const g = window.__flight.game; g.end(); return { flying: g.progress.airframe.id, trial: g.progress.trial, shown: g.jet.airframe ?? g.jet.airframeId }; });
    check(`${name}: a card at take-off names the aircraft, and a test flight hands it back at the end`, take.up && /Test flight\s*BW-52 Broadleaf\s*Flying-wing striker/i.test(take.text) && take.box[0] >= 0 && take.box[2] <= w && take.box[3] - take.box[1] <= 30 && take.flying === 'bw52' && take.shown === 'bw52' && after.flying === 'sf26' && after.trial === null && after.shown === 'sf26', JSON.stringify({ take, after }));
    // round 11: the card for a pilot who has risen stands beside the sortie card (over it on a tall screen), over nothing else
    await page.evaluate(async (w, h) => {
      const g = window.__flight.game, M = await import('./src/game.js');
      window.__flight.still({ w, h, cam: 'orbit', orbit: 2.45, startPanel: true }); document.body.classList.add('ready'); document.body.classList.remove('flying');
      document.getElementById('sortie').hidden = false;
      g.progress.news.push({ grade: 6, name: 'Squadron lead', pay: 750 });
      for (let i = 0; i < 6; i++) M.emit('frame', 0.5);
    }, w, h);
    await new Promise(r => setTimeout(r, 900));
    await page.screenshot({ path: `shots/rise-${name}.png` });
    const rise = await page.evaluate(() => {
      const box = id => document.getElementById(id).getBoundingClientRect(), a = box('rise-card'), b = box('sortie-card'), hit = (p, q) => p.width && q.width && p.left < q.right && q.left < p.right && p.top < q.bottom && q.top < p.bottom;
      const out = { up: a.width > 100, box: [a.left, a.top, a.right, a.bottom].map(Math.round), each: hit(a, b), over: [...document.querySelectorAll('#start button, #start h1')].filter(e => hit(a, e.getBoundingClientRect())).map(e => e.id || e.tagName), plate: !document.getElementById('flown').hidden };
      document.getElementById('rise-card').click(); document.getElementById('sortie').hidden = true;
      return out;
    });
    check(`${name}: the card for a rise fits, beside the sortie card and over no button`, rise.up && !rise.each && !rise.over.length && !rise.plate && rise.box[0] >= 0 && rise.box[2] <= w, JSON.stringify(rise));
    // ...and Settings: three groups, each fitting without scrolling, with every row there is showing
    await page.evaluate(() => { document.getElementById('settings-open').click(); for (const id of ['row-rumble', 'row-sky']) document.getElementById(id).hidden = false; });
    for (const group of ['flying', 'sound', 'picture']) {
      const set = await page.evaluate(group => {
        document.querySelector(`[data-set-tab="${group}"]`).click();
        const m = document.getElementById('menu'), s = m.querySelector('.sheet').getBoundingClientRect(), seen = [...m.querySelectorAll('button')].filter(b => b.getClientRects().length), rows = [...m.querySelectorAll('.row')].filter(q => q.getClientRects().length);
        return { rows: rows.length, small: seen.filter(b => { const q = b.getBoundingClientRect(); return q.height < 43.5 || q.width < 43.5; }).map(b => b.id || b.textContent), wide: [...rows, ...seen].filter(q => q.scrollWidth > q.clientWidth + 1).map(q => q.textContent.trim().slice(0, 24)),
          scrolls: m.scrollHeight > m.clientHeight + 1, top: Math.round(s.top), bottom: Math.round(s.bottom), reset: document.getElementById('set-reset').textContent };
      }, group);
      await page.screenshot({ path: `shots/settings-${name}-${group}.png` });
      check(`${name}: Settings, ${group}: fits without scrolling, nothing cut short, buttons at least 44 px`, set.rows >= 3 && !set.small.length && !set.wide.length && !set.scrolls && set.top >= 0 && set.bottom <= h, JSON.stringify(set));
    }
    const back = await page.evaluate(() => {
      const q = s => document.querySelector(s), on = s => q(s).getAttribute('aria-pressed') === 'true', r = q('#set-reset');
      q('[data-voices="0"]').click(); q('[data-assist="0"]').click();
      const one = r.textContent; r.click(); const two = r.textContent, kept = on('[data-voices="0"]'); r.click();
      const out = { one, two, kept, done: on('[data-voices="1"]') && on('[data-assist="1"]'), three: r.textContent, off: r.disabled };
      q('#resume').click();
      return out;
    });
    check(`${name}: "Reset to standard" asks once more, then puts every row back`, back.one === 'Reset to standard' && back.two === 'Press again to reset' && back.kept && back.done && back.three === 'All as standard' && back.off, JSON.stringify(back));
  }
  await page.close();
}

// ---- round 12: from the hangar into the air and on to the missions, on the real page with every part there. Stepped by hand: no waiting.
{
  const page = await newPage(844, 390);
  await page.goto(`${base}?nosw=1&still=1`, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction('window.__ready === true', { timeout: 300000 });
  const pic = async name => { await page.evaluate(() => window.__flight.still({ w: 844, h: 390, cam: 'orbit', orbit: 2.45 })); await page.screenshot({ path: `shots/go-${name}.png` }); };
  const at = () => page.evaluate(() => { const g = window.__flight.game, up = s => { const e = document.querySelector(s); return !!e && e.getClientRects().length > 0; }; return { hangar: g.hangar.isOpen, title: up('#start'), flying: g.started, mission: up('#mission'), list: up('#mission-list'), brief: up('#mission-brief'), words: document.querySelector('#mission-brief')?.innerText.replace(/\s+/g, ' ').slice(0, 160), jet: g.progress.flying.id, focus: document.activeElement?.id }; });
  const go = pick => page.evaluate(pick => { const g = window.__flight.game, q = s => document.querySelector(s); g.ui.start.hidden = false; g.hangar.open({ tab: 'jets', snap: true }); q('#hg-off').click(); const next = q('#hg-go-next').textContent; q(pick).click(); return next; }, pick);
  const words = await go('#hg-go-next'); let a = await at();
  await pic('next');
  check('"Next" in the hangar goes straight to that mission\'s briefing', !a.hangar && !a.title && !a.flying && a.brief && !a.list && a.words.toLowerCase().includes(words.replace('Next: ', '').toLowerCase()), JSON.stringify([words, a]));
  await page.evaluate(() => { document.querySelector('#mission').hidden = true; });
  await go('#hg-go-list'); a = await at();
  check('"All missions" opens their list', !a.hangar && !a.title && a.list && !a.brief, JSON.stringify(a));
  await page.evaluate(() => { document.querySelector('#mission').hidden = true; });
  await go('#hg-go-free'); a = await at();
  check('"Free flight" is in the air, the hangar and the title gone', a.flying && !a.hangar && !a.title && !a.mission, JSON.stringify(a));
  const log = await page.evaluate(() => {
    const g = window.__flight.game;
    g.combat.onEvent?.('kill', 1, 'gun', { kind: 'ace', pos: g.flight.pos }); g.end();      // (the clock stands still in the test rig: a flight of no length, on the record for its kill)
    const card = document.querySelector('#sortie').innerText.replace(/\s+/g, ' ');
    g.hangar.open({ tab: 'record', snap: true }); document.querySelector('#hg-book-open').click();
    return { card, line: document.querySelector('#hg-log').children[1]?.innerText.replace(/\s+/g, ' '), kinds: document.querySelector('#hg-kinds').textContent, saved: localStorage.getItem('sft-pilot')?.length };
  });
  await pic('book');
  check('the flight is in the logbook, and saved', /Free flight Ashwing 1 0:00/.test(log.line) && /1 ace/.test(log.kinds) && log.saved > 200, JSON.stringify(log));
  await page.evaluate(() => { const g = window.__flight.game; g.hangar.close(); g.ui.start.hidden = false; g.hangar.open({ tab: 'record', snap: true }); });
  await pic('record');
  await go('#hg-go-prove'); a = await at();
  check('the proving flight flies', a.flying && !a.hangar && !a.title, JSON.stringify(a));
  await page.close();
}

console.log('errors:', errors);
await browser.close(); server.close();
process.exit(fails || errors ? 1 : 0);
