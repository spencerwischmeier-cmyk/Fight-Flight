// The hall in the real game (full quality, no test hook), in one load of the page: the page where an aircraft is chosen, with its words, and the aircraft alone from other sides, in the light and
// in the dark. One sheet.   MOST=220 VW=640 VH=300 timeout 260 node tools/hallpages.chrome.mjs shots/pages.jpg '[{"name":"pick","jet":"fs17","sky":"dusk","orbit":2.95,"ui":1}, ...]' [columns]
// a shot (all but the name kept from the one before): jet, paint, sky, orbit (the rig's: 0 behind the tail, pi ahead of the nose), tilt (radians over or under where the rig stands), closer 1 (nearer), ui 1 (with the page's words), dark 1 (as one still to be won), look "tail" (one of the hangar's fixed looks), frames (drawn first, 10)
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
const [out = 'shots/pages.jpg', list = '[{"name":"pick","ui":1}]', cols = '2'] = process.argv.slice(2), root = path.resolve(import.meta.dirname, '..'), MOST = +(process.env.MOST ?? 220) * 1000, t0 = Date.now(), dir = `/tmp/pages-${process.pid}`, files = []; fs.mkdirSync(dir, { recursive: true });
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json' };
const server = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); r.end(d); }); }); await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, protocolTimeout: 120000, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--disable-dev-shm-usage'] });
const secs = () => ((Date.now() - t0) / 1000).toFixed(0) + ' s'; let errors = 0, ended = false;
const stop = async () => { if (ended) return; ended = true; if (files.length) spawnSync('montage', ['-label', '%t', ...files, '-tile', cols + 'x', '-geometry', '+2+2', '-quality', '90', out]); console.log(errors ? `${errors} page errors` : 'no page errors', files.length, 'pictures', secs()); try { await Promise.race([browser.close(), new Promise(r => setTimeout(r, 3000))]); } catch { /* gone */ } process.exit(errors ? 1 : 0); };
process.on('SIGTERM', stop); setTimeout(stop, MOST);
try {
  const page = await browser.newPage(); await page.setViewport({ width: +(process.env.VW ?? 640), height: +(process.env.VH ?? 300), deviceScaleFactor: +(process.env.DPR ?? 1), isMobile: true, hasTouch: true });
  page.on('pageerror', e => { errors++; console.log('[pageerror]', String(e).slice(0, 400)); }); page.on('console', m => { if (m.type() === 'error' && !/404|Failed to load/.test(m.text())) { errors++; console.log('[console error]', m.text().slice(0, 600)); } else if (/hall/i.test(m.text())) console.log(m.text().slice(0, 300)); });
  const cdp = await page.createCDPSession(), upright = async (w, h) => { await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: h > w ? { top: 59, bottom: 34 } : w === 852 ? { left: 59, right: 59, bottom: 21 } : {} }); await page.evaluate(on => { for (const c of ['ios', 'standalone']) document.documentElement.classList.toggle(c, on); }, h > w).catch(() => {}); };      // (upright: his phone, the game installed)
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&q=${process.env.Q ?? 'best'}&nowarm=1`, { waitUntil: 'load' }); await page.waitForFunction('document.body.classList.contains("ready") && window.__game?.landing', { timeout: +(process.env.READY ?? 150) * 1000 }); console.log('ready', secs());
  await page.evaluate(async () => { await window.__game.hangar.works.fetchHall(); }); console.log('hall here', secs());
  let s = { jet: 'sf26', sky: 'dusk', orbit: 2.95, tilt: 0, frames: 10 };
  let seen = [+(process.env.VW ?? 640), +(process.env.VH ?? 300)];
  // (round 21: a shot with "fly" 1 is of the same aircraft in the air as he sees it, from behind: sky, jet, bank, pitch, high; "put" [x, metres up, z, heading, pitch, bank]. Put these last: the hangar is shut for them; "sun" degrees: so far to the right of the sun it flies, 180 away from it; "own" 1 is the hangar's own page, before all others: "tab", "show" an aircraft in its list, "jets" the ones he has and "credits", "press" a button; with "ui" 1 a flight has its display. "vw", "vh": higher than wide is his phone upright, with its margins)
  const fly = async s => {
    await page.evaluate(async s => {
      const G = window.__game, F = G.flight, D = Math.PI / 180; window.__at = null; (document.getElementById('bare') ?? document.head.appendChild(Object.assign(document.createElement('style'), { id: 'bare' }))).textContent = s.ui ? '' : '#hud,#ui,#touch,#pick,#hangar,#toast,#title,.btn,button,#radar,canvas ~ *{visibility:hidden!important}';
      if (!window.__flown) { window.__flown = 1; try { G.hangar.close({ snap: true }); } catch (e) { console.log('hall close', e); } G.scenery.setHomeSky?.(s.sky); G.begin({ mode: 'free' }); if (G.takeoff.on) G.takeoff.skip?.(); G.rig.mode = 'chase'; }
      if (G.scenery.sky !== s.sky) G.scenery.setSky(s.sky);
      const own = G.progress.record.owned.jets; if (!own.includes(s.jet)) own.push(s.jet); if (G.jet.airframe !== s.jet) { const { paintFor } = await import('/src/paint-own.js'); G.jet.setAirframe(s.jet, paintFor(s.paint ?? 'grey', s.jet) || undefined); } G.jet.paintNow();
      const base = window.__base ??= [F.pos.x, s.high ?? 900, F.pos.z, F.heading / D, 0, 0], hold = () => { const [x, y, z, h, p, b] = s.put ?? [...base.slice(0, 4), s.pitch ?? 0, s.bank ?? 0]; F.pos.set(x, y, z); const L = G.atmo?.sunDir ?? G.world.atmo.sunDir; F.heading = s.sun === undefined ? h * D : Math.atan2(-L.x, -L.z) - s.sun * D; F.pitch = p * D; F.bank = b * D; F._sync?.(); }; hold(); G.world.reset = true; if (G.combat?.enemies) for (const e of G.combat.enemies) e.pos.y = 9000; window.__hold = hold;
    }, s);
    for (const n of [s.frames - 4, 4]) { await page.evaluate(n => new Promise(r => { window.__hold(); let k = 0; const f = () => (++k > n ? r() : requestAnimationFrame(f)); f(); }), Math.max(1, n)); }
  };
  for (const one of JSON.parse(list)) {
    s = { ...s, ui: 0, dark: 0, look: null, closer: 0, vw: undefined, vh: undefined, bank: 0, pitch: 0, own: 0, press: '', tab: '', show: '', jets: '', credits: 0, sun: undefined, put: undefined, ...one };
    try {
      { const w = s.vw ?? +(process.env.VW ?? 640), h = s.vh ?? +(process.env.VH ?? 300); await upright(w, h); if (w !== seen[0] || h !== seen[1]) { seen = [w, h]; await page.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); } }
      if (s.fly) await fly(s); else await page.evaluate(async s => {
        const G = window.__game, H = G.hangar, P = G.progress; let q = document.getElementById('bare'); if (!q) { q = document.createElement('style'); q.id = 'bare'; document.head.append(q); } q.textContent = s.ui ? '' : '#pick,#hangar,#toast,#title,#hud{visibility:hidden!important}#pick *,#hangar *{visibility:hidden!important}';
        if (G.scenery.sky !== s.sky) { G.scenery.setSky?.(s.sky); }
        const own = P.record.owned.jets; if (s.dark) { const i = own.indexOf(s.jet); if (i >= 0) own.splice(i, 1); } else if (!own.includes(s.jet)) own.push(s.jet);
        if (!s.dark) P.select?.('jet', s.jet);
        if (s.jets) { own.splice(0, own.length, ...s.jets.split(' ')); P.select?.('jet', own[0]); } if (s.credits) P.record.credits = s.credits;
        if (s.own) { if (!H.isOpen) H.open({ snap: true, tab: s.tab || 'jets' }); if (s.tab) document.querySelector(`[data-hg-tab="${s.tab}"]`)?.click(); if (s.show) { H.showJet(s.show); for (let n = 0; n < 900 && (H.waiting || G.jet.airframe !== s.show); n++) { G.ahead.step(); await new Promise(r => setTimeout(r, 4)); } G.jet.paintNow?.(); } if (s.orbit) G.rig.orbit = s.orbit; if (s.show) { const t = document.querySelector(`#hg-jet-tiles [data-jet="${s.show}"]`), b = t?.parentElement; if (b) b.scrollLeft = t.offsetLeft - (b.clientWidth - t.offsetWidth) / 2; } if (s.press) document.querySelector(s.press)?.click(); document.activeElement?.blur?.(); await new Promise(r => setTimeout(r, 900)); return; }      // (the hangar's own page, as it opens: put it first)
        if (window.__at === null || (H.isOpen && !document.getElementById('hangar').dataset.pick)) H.close({ snap: true });
        if (!H.isOpen) G.menus.pick({ name: 'Cold morning', say: 'Stonewake · Dawn', launch: 'Launch', go() {}, back() {} });
        H.showJet(s.jet); for (let n = 0; n < 900 && (H.waiting || G.jet.airframe !== s.jet); n++) { G.ahead.step(); await new Promise(r => setTimeout(r, 4)); } if (!s.dark) { const { paintFor } = await import('/src/paint-own.js'), look = paintFor(s.paint ?? 'grey', s.jet); if (look) G.jet.setPaint(look); } G.jet.paintNow?.();      // (round 26: `paint` is worn in the hall too; it was heeded in the air only)
        window.__at = s; if (!window.__held) { window.__held = 1; const f = () => { const a = window.__at; if (a && !a.look) { G.rig.orbit = a.orbit; } requestAnimationFrame(f); }; f(); }
        if (s.look) H.lookFrom?.(s.look, true); if (H.view) { H.view.tilt = s.tilt; if (s.closer) H.view.zoom = 0.5 * s.closer; }
      }, s);
      if (!s.fly) await page.evaluate(n => new Promise(r => { let k = 0; const f = () => (++k > n ? r() : requestAnimationFrame(f)); f(); }), s.frames);
      const f = `${dir}/${String(files.length).padStart(2, '0')}-${s.name}.jpg`; await page.screenshot({ path: f, type: 'jpeg', quality: 92 }); files.push(f);
      console.log(s.name, secs(), await page.evaluate(() => { const G = window.__game, i = G.renderer.info.render, c = G.camera ?? G.rig.cam, m = G.jet.stage.group.matrixWorld.clone().invert(), e = c.position.clone().applyMatrix4(m), r = G.hangar.works.room; return JSON.stringify({ jet: G.jet.airframe, sky: G.scenery.sky, hall: r?.up, lamps: +r?.inner?.toFixed(2), gate: +r?.open?.toFixed(2), eye: e.toArray().map(v => +v.toFixed(1)), fov: +c.fov.toFixed(0), calls: i.calls, tris: i.triangles }); }));
    } catch (e) { console.log('no', s.name, String(e).slice(0, 300)); }
  }
} catch (e) { errors++; console.log('FAIL', String(e).slice(0, 400)); }
await stop();
