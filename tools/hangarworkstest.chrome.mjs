// The showroom's things to work, in headless Chrome through the test hook (single frames, nothing in real time): the
// row "Parts" brings out, on screen and 44 px at three phone sizes and on nothing else; the canopy open, the aircraft
// on its jacks, the burner and its light on the floor, bare rails, the small print through the long lens.
// Also the title with its one big button, and the card of the two
// aircraft that suit a mission, at the same three sizes. Pictures: shots/works-<name>.png. About two minutes.
// usage: flock -w 300 /tmp/chrome.lock node tools/hangarworkstest.chrome.mjs [land] [small] [port] [title] [parts]
// (sizes to do fewer; `title` leaves out the pictures of the parts, `parts` the title and the card. All of it is over two minutes on a
// busy machine: with fifteen bots about, run `title` and `parts` apart)
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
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

const only = process.argv.slice(2);
const t0 = Date.now(), sizes = ['land', 'small', 'port'], some = sizes.some(s => only.includes(s)), TITLE = !only.includes('parts') || only.includes('title'), PARTS = !only.includes('title') || only.includes('parts');
const SIZES = [['land', 844, 390], ['small', 667, 375], ['port', 390, 844]].filter(s => !some || only.includes(s[0]));
const page = await newPage(844, 390);
await page.goto(`${base}?nosw=1&still=1`, { waitUntil: 'load', timeout: 120000 });
await page.waitForFunction('window.__ready === true', { timeout: 300000 });
let size = [844, 390];
// one picture after `run` seconds of the showroom's own clock
const draw = async (name, does, run = 2.4) => {
  const out = await page.evaluate((does, run, [w, h]) => {
    const g = window.__flight.game, H = g.hangar; new Function('g', 'H', does)(g, H);
    H.view.look = H.closer ? 1 : 0;
    for (let t = 0; t < run; t += 0.05) { g.jet.update(0.05, g.flight); H.works.frame(0.05); }
    if (H.fixed) H.lookFrom(H.fixed, true);
    for (let k = 0; k < 2; k++) window.__flight.still({ w, h, cam: 'orbit', orbit: g.rig.orbit, dt: 0.016 });
    return { on: H.works.on, says: H.moved, hood: +(H.works.hood?.at ?? 0).toFixed(2), gear: +g.jet.showIn.now.gear.toFixed(2), fire: +H.works.fire.power.toFixed(2), rails: Object.values(g.jet.stores.mesh).reduce((a, m) => a + m.count, 0), jacks: !!H.works.jacks?.visible, calls: g.renderer?.info?.render?.calls };
  }, does, run, size);
  await page.screenshot({ path: `shots/works-${name}.png` });
  return out;
};
const wear = async id => { await page.evaluate(async id => { const H = window.__flight.game.hangar; if (H.isOpen) H.close(); H.open({ tab: 'jets', snap: true }); const b = document.querySelector(`[data-jet="${id}"]`); b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); b.focus(); b.click(); await new Promise(r => setTimeout(r, 80)); H.lookCloser(true); }, id); await sleep(380); };
// what stands on what, and what is off the screen, of the things named
const clash = sel => page.evaluate(sel => {
  const vis = b => b.getClientRects().length > 0 && getComputedStyle(b).opacity !== '0' && getComputedStyle(b).visibility !== 'hidden', R = e => e.getBoundingClientRect(), hit = (a, b) => !(a.right <= b.left + 0.5 || a.left >= b.right - 0.5 || a.bottom <= b.top + 0.5 || a.top >= b.bottom - 0.5);
  const es = [...document.querySelectorAll(sel)].filter(vis), tag = e => (e.id || e.className || e.tagName) + ' "' + e.textContent.trim().slice(0, 24) + '"', out = [];
  for (const e of es) { const r = R(e); if (r.left < 0 || r.top < 0 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5) out.push('off: ' + tag(e)); if (e.tagName === 'BUTTON' && (r.height < 43.5 || r.width < 43.5)) out.push('small: ' + tag(e)); if (e.scrollWidth > e.clientWidth + 1 && e.tagName === 'BUTTON') out.push('cut: ' + tag(e)); for (const o of es) if (o !== e && !o.contains(e) && !e.contains(o) && hit(r, R(o))) out.push(tag(e) + ' on ' + tag(o)); }
  return { n: es.length, out: out.slice(0, 6) };
}, sel);
// can a thumb on the D-pad get to every button that is showing, and back from it? Walked with the ring's own rules
// (src/padnav.js) over the real boxes; a list is scrolled to the button first, as the ring does. Says which are not reached.
const thumb = sel => page.evaluate(async sel => {
  const { nearest, inRows } = await import('./src/padnav.js'), P = document.querySelector(sel), usable = e => !e.disabled && e.getAttribute('aria-disabled') !== 'true' && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
  const els = [...P.querySelectorAll('button, [role="button"], a[href], input, select')].filter(usable), to = new Map(), word = e => (e.textContent.trim() || e.id || e.dataset.paint || '?').slice(0, 18);
  for (const e of els) {
    e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); document.scrollingElement.scrollTo(0, 0);
    const boxes = els.map(x => { const r = x.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }), from = els.indexOf(e), rows = e.closest('[data-rows]');
    const strip = e.closest('[data-strip]'), row = strip ? els.filter(x => strip.contains(x)) : [], beside = dx => row[row.indexOf(e) + dx];      // (left and right run along a strip)
    to.set(e, [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => (dx && beside(dx) ? els.indexOf(beside(dx)) : dy && rows ? inRows(boxes, from, dy, n => rows.contains(els[n])) : nearest(boxes, from, dx, dy))).filter(i => i >= 0).map(i => els[i]));
  }
  const all = start => { const seen = new Set([start]), todo = [start]; while (todo.length) for (const x of to.get(todo.pop())) if (!seen.has(x)) { seen.add(x); todo.push(x); } return seen; };
  const first = P.querySelector('[data-back]') && usable(P.querySelector('[data-back]')) ? P.querySelector('[data-back]') : els[0], out = all(first);
  return { n: els.length, lost: els.filter(e => !out.has(e)).map(word), stuck: els.filter(e => !all(e).has(first)).map(word) };
}, sel);
const walk = async (what, sel) => { const t = await thumb(sel); check(`${what}: every button by D-pad, and back`, t.n > 0 && !t.lost.length && !t.stuck.length, JSON.stringify(t)); };
if (TITLE) for (const [name, w, h] of SIZES) {
  size = [w, h]; await page.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  for (const [who, school, at] of [['new', '', ''], ['half', 'begun', 'lock'], ['old', 'done', '']]) {
    await page.evaluate(async (w, h, school, at) => { const g = window.__flight.game; if (g.hangar.isOpen) g.hangar.close(); g.store.set('school', school); g.store.set('schoolAt', at); window.__flight.still({ w, h, cam: 'orbit', orbit: 0.9, startPanel: true }); g.hangar.title.render(); await new Promise(r => setTimeout(r, 60)); }, w, h, school, at);
    await page.screenshot({ path: `shots/title-${name}-${who}.png` });
    const c = await clash('#start h1, #start button, #flown');
    check(`${name}: the title (${who}): everything on screen, 44 px, on nothing else`, c.n >= 7 && !c.out.length, JSON.stringify(c));
    await walk(`${name}, the title (${who})`, '#start');
  }
  // every tab of the hangar, the pages behind them, and the three groups of Settings
  for (const [tab, press] of [['jets', ''], ['paint', ''], ['upgrades', ''], ['loadout', ''], ['record', ''], ['record', '#hg-book-open'], ['record', '#hg-each'], ['upgrades', '#hg-off']]) {
    const up = await page.evaluate(async (tab, press) => { const H = window.__flight.game.hangar; if (H.isOpen) H.close(); H.open({ tab, snap: true }); const b = press && document.querySelector(press); if (press) { if (!b || b.hidden) return false; b.click(); } await new Promise(r => setTimeout(r, 40)); return true; }, tab, press);
    if (up) await walk(`${name}, hangar ${tab}${press ? ' ' + press : ''}`, '#hangar'); else console.log(`(${name}: ${press} is not there)`);
  }
  await page.evaluate(() => { window.__flight.game.hangar.close(); document.querySelector('#settings-open').click(); });
  for (const g of ['flying', 'sound', 'picture']) { await page.evaluate(g => document.querySelector(`[data-set-tab="${g}"]`).click(), g); await walk(`${name}, Settings ${g}`, '#menu'); }
  await page.evaluate(() => { const b = [...document.querySelectorAll('#menu [data-back], #menu button')].find(b => b.getClientRects().length && /^back$/i.test(b.textContent.trim())); b?.click(); });
  await page.evaluate(async (w, h) => { const g = window.__flight.game; g.hangar.open({ tab: 'jets', snap: true, mission: { id: 'harrow-watch', name: 'Harrow Watch', suits: { by: 'speed' } } }); window.__flight.still({ w, h, cam: 'orbit', orbit: g.rig.orbit, dt: 0.016 }); await new Promise(r => setTimeout(r, 60)); }, w, h);
  await page.screenshot({ path: `shots/suit-${name}.png` });
  const c = await clash('#hangar .hg-title, #hg-suit, #hg-suit button, #hg-look, #hangar .sheet, #hg-back');
  check(`${name}: the two aircraft that suit a mission: on screen, on nothing else`, c.n >= 7 && !c.out.length, JSON.stringify(c));
  await walk(`${name}, the mission card`, '#hangar');
  await page.evaluate(() => window.__flight.game.hangar.close());
}
if (PARTS && (!some || only.includes('land'))) {
  size = [844, 390]; await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await wear('sf26'); let a = await draw('hood-sf26', "H.move('hood')");
  check('the canopy opens', a.hood === 1 && a.says === 'Canopy open', JSON.stringify(a));
  a = await draw('burner', "H.move('burner')", 0.8);
  check('the burner lights', a.fire > 0.5, JSON.stringify(a));
  a = await draw('after', '', 5);
  check('...and is out by itself, with the canopy still open', a.fire < 0.02 && a.on.join() === 'hood', JSON.stringify(a));
  a = await draw('jacks', "H.move('hood'); H.move('gear'); H.move('rails'); H.lookFrom('wheels', true)", 3.5);
  check('on its jacks, nothing on the rails', a.gear === 0 && a.jacks && a.rails === 0 && a.hood === 0, JSON.stringify(a));
  a = await draw('print', "H.move(null); H.lookFrom('cockpit', true); H.view.tele = 0", 3);
  a = await draw('print', "H.lookFrom(null); H.view.tele = 1", 0.1);
  await wear('cj3'); a = await draw('hood-cj3', "H.move('hood')");
  check('the canopy opens on an old single-seater too', a.hood === 1, JSON.stringify(a));
}
for (const [name, w, h] of SIZES) {
  size = [w, h]; await page.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await wear('sf26');
  await draw(`row-${name}`, "document.querySelector('#hg-move').click(); H.move('flap')");
  const row = await page.evaluate(() => {
    const vis = b => b.getClientRects().length > 0, hit = (a, b) => !(a.right <= b.left + 0.5 || a.left >= b.right - 0.5 || a.bottom <= b.top + 0.5 || a.top >= b.bottom - 0.5), R = e => e.getBoundingClientRect();
    const bs = [...document.querySelectorAll('#hg-works button')].filter(vis), all = [...document.querySelectorAll('#hangar button')].filter(vis), cap = document.querySelector('#hg-moved');
    return { names: bs.map(b => b.textContent).join(), small: bs.filter(b => R(b).width < 43.5 || R(b).height < 43.5).length, off: bs.concat(cap).filter(b => R(b).left < 0 || R(b).right > innerWidth || R(b).top < 0).length,
      over: bs.concat(cap).filter(b => all.some(o => o !== b && hit(R(b), R(o)))).length, says: cap.textContent, rows: new Set(bs.map(b => Math.round(R(b).top))).size };
  });
  check(`${name}: the row of things to work: on screen, 44 px, on nothing else, and the line over it`, row.names === 'Canopy,Gear,Bay,Flaps,Brake,Stick,Burner,Weapons' && !row.small && !row.off && !row.over && row.says === 'Flaps and slats out', JSON.stringify(row));
  await walk(`${name}, looks and parts`, '#hangar');
}
check('no page errors', errors === 0);
await browser.close(); server.close();
console.log(`${Math.round((Date.now() - t0) / 1000)} s`);
console.log(fails ? `${fails} checks FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
