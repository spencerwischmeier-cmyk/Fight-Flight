// The showroom's fixed looks, pictured in headless Chrome through the test hook (single frames, nothing in real
// time): Nose, Cockpit, Tail, Above and Wheels on three aircraft (a small one, the swing-wing, the flying wing) at
// three phone sizes, each aimed from that aircraft's own anchors; the camera above the floor in every one; the row
// of looks on screen, 44 px, clear of the way back; "Move" there only when the drawing code can show moving parts,
// and what each press shows; the aircraft's age on its card. About 40 seconds. Pictures: shots/look-<size>-<id>-<look>.png
// usage: flock -w 300 /tmp/chrome.lock node tools/hangarlooktest.chrome.mjs [land] [small] [port]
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
const SIZES = [['land', 844, 390], ['small', 667, 375], ['port', 390, 844]].filter(s => !only.length || only.includes(s[0]));
const JETS = ['tb12', 'vg31', 'bw52'];
for (const [name, w, h] of SIZES) {
  const page = await newPage(w, h);
  await page.goto(`${base}?nosw=1&still=1`, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction('window.__ready === true', { timeout: 300000 });
  await page.evaluate(() => { const g = window.__flight.game; g.hangar.open({ tab: 'jets', snap: true }); });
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
        return { fixed: g.hangar.fixed, studio: !!g.jet.studio, floorY: fy, above: floor === null ? null : +(g.camera.position.y - floor).toFixed(2), far: +g.camera.position.distanceTo(g.flight.pos).toFixed(1), zoom: +g.hangar.view.zoom.toFixed(2), tilt: +g.hangar.view.tilt.toFixed(3), low: g.hangar.view.low, aim: +g.hangar.view.aim.toFixed(2) };
      }, lk, w, h);
      await page.screenshot({ path: `shots/look-${name}-${jet}-${lk}.png` });
      check(`${name}: ${jet} from "${lk}": taken, the floor known in the showroom, the camera above it`, at.fixed === lk && at.studio && typeof at.above === 'number' && at.above >= 0.44 && (lk !== 'wheels' || at.above < 1.6), JSON.stringify(at));
    }
    if (jet === JETS[0] || name === 'land') {
      const row = await page.evaluate(() => {
        const lk = document.querySelector('#hg-look').getBoundingClientRect(), hit = r => !(r.right <= lk.left || r.left >= lk.right || r.bottom <= lk.top || r.top >= lk.bottom);
        const bs = [...document.querySelectorAll('#hg-looks button')].filter(b => b.getClientRects().length > 0), rs = bs.map(b => b.getBoundingClientRect());
        return { n: bs.length, names: bs.map(b => b.textContent).join(), low: rs.filter(r => r.width < 43.5 || r.height < 43.5).length, off: rs.filter(r => r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight).length, over: rs.filter(hit).length,
          rows: new Set(rs.map(r => Math.round(r.top))).size, move: !document.querySelector('#hg-move').hidden, can: typeof window.__flight.game.jet.show === 'function' };
      });
      check(`${name}: the looks beside the way back: five and "Move" only if parts can be shown, each 44 px, on screen, clear of it`, row.n === (row.can ? 6 : 5) && row.move === row.can && row.low === 0 && row.off === 0 && row.over === 0 && /^Nose,Cockpit,Tail,Above,Wheels/.test(row.names), JSON.stringify(row));
    }
    // moving parts, on the swing-wing at the first size: each press pictured (only when the drawing code has `show`)
    if (jet === 'vg31' && name === 'land') {
      const can = await page.evaluate(() => typeof window.__flight.game.jet.show === 'function');
      const said = [];
      for (let i = 0; can && i < 6; i++) {
        const m = await page.evaluate(async (w, h, i) => {
          const g = window.__flight.game; if (!i) g.hangar.lookFrom('above', true);
          document.querySelector('#hg-move').click();
          for (let k = 0; k < 40; k++) window.__flight.still({ w, h, cam: 'orbit', orbit: g.rig.orbit, dt: 0.05 });
          const cap = document.querySelector('#hg-moved'), r = cap.getBoundingClientRect();
          return { moved: g.hangar.moved, cap: cap.hidden ? '' : cap.textContent, on: cap.hidden || (r.left >= 0 && r.right <= innerWidth && r.top >= 0) };
        }, w, h, i);
        said.push(m.moved ?? 'rest');
        if (!m.on) said.push('CAPTION OFF SCREEN');
        await page.screenshot({ path: `shots/move-${i}-${(m.moved ?? 'rest').replace(/\W+/g, '-').toLowerCase()}.png` });
      }
      check('Move: there with `jet.show`, and each press names the next; without it, no button', can ? said.join() === 'Flaps and slats out,Airbrake out,Wings swept,Stick over,Pipes open,rest' : true, can ? said.join() : 'game.jet.show is not there in this copy: the button stays away');
    }
  }
  const out = await page.evaluate(() => { const g = window.__flight.game; g.hangar.close(); return { open: g.hangar.isOpen, fixed: g.hangar.fixed, moved: g.hangar.moved, studio: !!g.jet.studio, floorY: g.jet.floorY }; });
  check(`${name}: closing puts everything back (no look held, nothing moved, the showroom off and its floor gone)`, !out.open && out.fixed === null && out.moved === null && !out.studio && out.floorY == null, JSON.stringify(out));
  await page.close();
}
await browser.close(); server.close();
console.log(`${fails ? fails + ' FAILED' : 'all passed'}, errors: ${errors}`);
process.exit(fails || errors ? 1 : 0);
