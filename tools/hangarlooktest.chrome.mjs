// The showroom's fixed looks, pictured in headless Chrome through the test hook (single frames, nothing in real
// time): Nose, Cockpit, Tail, Above and Wheels on three aircraft (a small one, the swing-wing, the flying wing) at
// three phone sizes, each aimed from that aircraft's own anchors; the camera above the floor in every one; the row
// of looks on screen, 44 px, clear of the way back; "Parts" there only when the drawing code can show moving parts;
// the aircraft's age on its card. About 40 seconds. Pictures: shots/look-<size>-<id>-<look>.png
// (round 8: every wheel in the picture from Wheels and the floor drawn right up to the camera)
// usage: flock -w 300 /tmp/chrome.lock node tools/hangarlooktest.chrome.mjs [land] [small] [port] [wide]
// (`wide`, 1024x600, is only run when named: the row beside the panel, pictured as shots/wide-*.png)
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

// (name sizes to do fewer: `node tools/hangarlooktest.chrome.mjs land port`)
const only = process.argv.slice(2);
const SIZES = [['land', 844, 390], ['small', 667, 375], ['port', 390, 844], ['wide', 1024, 600]].filter(s => (!only.length && s[0] !== 'wide') || only.includes(s[0]));      // (`wide` only when named)
const JETS = ['tb12', 'vg31', 'bw52'];
for (const [name, w, h] of SIZES) {
  const page = await newPage(w, h);
  await page.goto(`${base}?nosw=1&still=1`, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction('window.__ready === true', { timeout: 300000 });
  await page.evaluate(() => { const g = window.__flight.game; g.hangar.open({ tab: 'jets', snap: true }); });
  // (round 8) a wide screen on its side, 1000 px or more: the row of looks is beside the panel without "Look closer".
  // Seen here for the first time: the row and the name of what is moved, each on screen and on nothing else.
  if (name === 'wide') {
    const at = async press => page.evaluate(async (w, h, press) => {
      const g = window.__flight.game;
      if (press) document.querySelector('#hg-move').click();
      for (let k = 0; k < 30; k++) g.jet.update(0.05, g.flight);
      for (let k = 0; k < 2; k++) window.__flight.still({ w, h, cam: 'orbit', orbit: g.rig.orbit, dt: 0.05 });
      const vis = b => b.getClientRects().length > 0 && getComputedStyle(b).visibility !== 'hidden', hit = (a, b) => !(a.right <= b.left + 0.5 || a.left >= b.right - 0.5 || a.bottom <= b.top + 0.5 || a.top >= b.bottom - 0.5);
      const row = document.querySelector('#hg-looks'), cap = document.querySelector('#hg-moved'), bs = [...row.querySelectorAll('button')].filter(vis), rs = bs.map(b => b.getBoundingClientRect());
      // everything else on the hangar's page that holds words or can be pressed
      const others = [...document.querySelectorAll('#hangar p, #hangar h1, #hangar h2, #hangar h3, #hangar button, #hangar .sheet, #hangar span, #hangar b')].filter(e => vis(e) && !row.contains(e) && e.textContent.trim());
      const tag = e => (e.id ? '#' + e.id : e.tagName.toLowerCase() + (e.className ? '.' + String(e.className).split(' ')[0] : '')) + ' "' + e.textContent.trim().slice(0, 28) + '"';
      const under = r => [...new Set(others.filter(e => hit(r, e.getBoundingClientRect())).map(tag))];
      const cr = cap.hidden ? null : cap.getBoundingClientRect(), on = r => r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight;
      return { closer: g.hangar.closer, rowHidden: row.hidden, n: bs.length, names: bs.map(b => b.textContent).join(), low: rs.filter(r => r.width < 43.5 || r.height < 43.5).length, off: rs.filter(r => !on(r)).length,
        rowOn: [...new Set(rs.flatMap(under))], moved: g.hangar.moved, cap: cr ? cap.textContent : '', capOn: cr ? on(cr) : null, capOver: cr ? [...under(cr), ...bs.filter(b => hit(cr, b.getBoundingClientRect())).map(tag)] : [],
        capAt: cr ? [Math.round(cr.left), Math.round(cr.top), Math.round(cr.right), Math.round(cr.bottom)] : null, rowAt: rs.length ? [Math.round(rs[0].left), Math.round(rs[0].top), Math.round(rs.at(-1).right), Math.round(rs.at(-1).bottom)] : null };
    }, w, h, press);
    const a = await at(false);
    await page.screenshot({ path: 'shots/wide-row.png' });
    // (round 8: the row beside the panel is switched off in hangar.js, WIDE_ROW: then there is nothing here to check
    // but that it is away; with it on, the checks below are the ones it has to pass)
    if (a.rowHidden) { check('wide: the row beside the panel is switched off: it is away until "Look closer"', a.n === 0 && !a.closer, JSON.stringify(a)); await page.evaluate(() => window.__flight.game.hangar.close()); await page.close(); continue; }
    check('wide: the row of looks is beside the panel without "Look closer": six buttons, 44 px, on screen, on nothing else', !a.closer && !a.rowHidden && a.n === 6 && a.low === 0 && a.off === 0 && a.rowOn.length === 0, JSON.stringify(a));
    const b = await at(true);
    await page.screenshot({ path: 'shots/wide-moved.png' });
    check('wide: "Move" there shows the first of the moving parts, its name on screen over the row and on nothing else', b.moved === 'Flaps and slats out' && b.cap === b.moved && b.capOn === true && b.capOver.length === 0, JSON.stringify(b));
    const c = await page.evaluate(async (w, h) => { const g = window.__flight.game; g.hangar.lookFrom('wheels', true); for (let k = 0; k < 2; k++) window.__flight.still({ w, h, cam: 'orbit', orbit: g.rig.orbit, dt: 0.05 }); return { fixed: g.hangar.fixed, moved: g.hangar.moved }; }, w, h);
    await page.screenshot({ path: 'shots/wide-wheels.png' });
    check('wide: a look taken from there holds beside the panel', c.fixed === 'wheels', JSON.stringify(c));
    const out = await page.evaluate(() => { const g = window.__flight.game; g.hangar.close(); return { open: g.hangar.isOpen, fixed: g.hangar.fixed, moved: g.hangar.moved, shown: g.jet.shown }; });
    check('wide: closing the hangar from there puts everything back', !out.open && out.fixed === null && out.moved === null && out.shown === null, JSON.stringify(out));
    await page.close();
    continue;
  }
  for (const jet of JETS) {
    // the row is tapped (a tap shows at once), then the card is read before the panel goes away
    const card = await page.evaluate(async jet => {
      const g = window.__flight.game;
      if (g.hangar.closer) { g.hangar.lookCloser(false); await new Promise(r => setTimeout(r, 60)); }
      const b = document.querySelector(`[data-jet="${jet}"]`); b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); b.focus(); b.click();
      await new Promise(r => setTimeout(r, 60));
      const era = document.querySelector('#hg-jet-era'), nm = document.querySelector('#hg-jet-name'), line = nm.parentElement.getBoundingClientRect(), det = document.querySelector('#hg-jet-detail');
      return { on: g.jet.airframe ?? g.jet.airframeId, era: era?.textContent, air: g.progress.airframe?.era, oneLine: Math.round(line.height), eraIn: era.getBoundingClientRect().right <= line.right + 0.5 && era.getBoundingClientRect().left >= nm.getBoundingClientRect().right,
        over: det.scrollHeight - det.clientHeight, gear: g.jet.model?.anchors?.gear?.length ?? 0, sweeps: !!g.jet.model?.movers?.some(m => m.by?.sweep), show: typeof g.jet.show };
    }, jet);
    check(`${name}: the ${jet} is on show, its age beside its name on one line, the card still fits`, card.on === jet && /^(Early jet|Classic|Modern)$/.test(card.era ?? '') && card.oneLine <= 24 && card.eraIn && card.over <= 0, JSON.stringify(card));
    await page.evaluate(() => { const g = window.__flight.game; g.hangar.lookCloser(true); g.hangar.view.look = 1; });
    await sleep(380);
    for (const lk of ['nose', 'cockpit', 'tail', 'above', 'wheels']) {
      const at = await page.evaluate((lk, w, h) => {
        const g = window.__flight.game; g.hangar.view.look = 1; g.hangar.lookFrom(lk, true);
        window.__flight.still({ w, h, cam: 'orbit', orbit: g.rig.orbit }); window.__flight.still({ w, h, cam: 'orbit', orbit: g.rig.orbit });
        const fy = g.jet.floorY, floor = typeof fy === 'number' ? (Math.abs(fy) > 100 || fy > 0 ? fy : g.flight.pos.y + fy) : null;
        // where each wheel is in the picture (-1 to 1 across and up), as the camera that drew it sees it
        const V3 = g.camera.position.constructor; g.jet.group.updateMatrixWorld(true); g.camera.updateMatrixWorld();
        const wheels = (g.jet.model?.anchors?.gear ?? []).map(p => { const q = new V3(p.x, p.y, p.z).applyMatrix4(g.jet.group.matrixWorld).project(g.camera); return [+q.x.toFixed(2), +q.y.toFixed(2)]; });
        return { fixed: g.hangar.fixed, studio: !!g.jet.studio, floorY: fy, above: floor === null ? null : +(g.camera.position.y - floor).toFixed(2), far: +g.camera.position.distanceTo(g.flight.pos).toFixed(1), zoom: +g.hangar.view.zoom.toFixed(2), tilt: +g.hangar.view.tilt.toFixed(3), low: g.hangar.view.low, aim: +g.hangar.view.aim.toFixed(2),
          near: +g.camera.near.toFixed(3), wheels };
      }, lk, w, h);
      await page.screenshot({ path: `shots/look-${name}-${jet}-${lk}.png` });
      check(`${name}: ${jet} from "${lk}": taken, the floor known in the showroom, the camera above it`, at.fixed === lk && at.studio && typeof at.above === 'number' && at.above >= 0.44 && (lk !== 'wheels' || at.above < 1.6), JSON.stringify(at));
      // (round 8) the floor under the bottom of the picture is drawn (nothing nearer than `near` is: it must be well
      // under the camera's height over the floor), and every wheel is in the picture, the nose wheel too
      if (lk === 'wheels') check(`${name}: ${jet} from "wheels": the floor is drawn right up to the camera, and every wheel is in the picture`, at.near <= at.above * 0.6 && at.wheels.length >= 3 && at.wheels.every(q => Math.abs(q[0]) <= 0.94 && Math.abs(q[1]) <= 0.94), JSON.stringify({ near: at.near, above: at.above, wheels: at.wheels }));
    }
    if (jet === JETS[0] || name === 'land') {
      const row = await page.evaluate(() => {
        const lk = document.querySelector('#hg-look').getBoundingClientRect(), hit = r => !(r.right <= lk.left || r.left >= lk.right || r.bottom <= lk.top || r.top >= lk.bottom);
        const bs = [...document.querySelectorAll('#hg-looks button')].filter(b => b.getClientRects().length > 0), rs = bs.map(b => b.getBoundingClientRect());
        return { n: bs.length, names: bs.map(b => b.textContent).join(), low: rs.filter(r => r.width < 43.5 || r.height < 43.5).length, off: rs.filter(r => r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight).length, over: rs.filter(hit).length,
          rows: new Set(rs.map(r => Math.round(r.top))).size, move: !document.querySelector('#hg-move').hidden, can: typeof window.__flight.game.jet.show === 'function' };
      });
      check(`${name}: the looks beside the way back: five and "Parts" only if parts can be shown, each 44 px, on screen, clear of it`, row.n === (row.can ? 6 : 5) && row.move === row.can && row.low === 0 && row.off === 0 && row.over === 0 && /^Nose,Cockpit,Tail,Above,Wheels/.test(row.names), JSON.stringify(row));
    }
    // (the parts worked by hand: tools/hangarworkstest.chrome.mjs)
  }
  const out = await page.evaluate(() => { const g = window.__flight.game; g.hangar.close(); return { open: g.hangar.isOpen, fixed: g.hangar.fixed, moved: g.hangar.moved, studio: !!g.jet.studio, floorY: g.jet.floorY }; });
  check(`${name}: closing puts everything back (no look held, nothing moved, the showroom off and its floor gone)`, !out.open && out.fixed === null && out.moved === null && !out.studio && out.floorY == null, JSON.stringify(out));
  await page.close();
}
await browser.close(); server.close();
console.log(`${fails ? fails + ' FAILED' : 'all passed'}, errors: ${errors}`);
process.exit(fails || errors ? 1 : 0);
