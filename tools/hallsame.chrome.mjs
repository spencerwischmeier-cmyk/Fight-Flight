// Is the hall the same picture with a saving as without it? In one page, with its clock stopped, each place is drawn both ways and the two pictures laid over each other (and the old way twice, for what differs by itself), and each way is timed.
//   /home/claude/run/shot.sh 280 node tools/hallsame.chrome.mjs [shots/hall.png] ['[{"jet":"fs17","sky":"dusk","orbit":2.95,"tilt":0,"zoom":0}, ...]']      (what is tried: SWITCHES below; vw, vh: upright)
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
const [out = 'shots/hallsame.png', list] = process.argv.slice(2), root = path.resolve(import.meta.dirname, '..'), mime = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json' };
const places = JSON.parse(list ?? '[{"jet":"sf26","sky":"dusk","orbit":2.95},{"orbit":0},{"orbit":1.5,"tilt":-0.1},{"orbit":4.4,"tilt":0.25},{"orbit":2.4,"tilt":0.7},{"orbit":0.6,"tilt":1.2},{"sky":"noon","orbit":2.95},{"orbit":0.1,"zoom":0.5},{"vw":390,"vh":844,"orbit":2.95},{"orbit":0.4,"tilt":0.5}]');
const server = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); r.end(d); }); }); await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, protocolTimeout: 240000, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--disable-dev-shm-usage'] });
let bad = 0; const page = await browser.newPage(); page.on('pageerror', e => { bad++; console.log('[pageerror]', String(e).slice(0, 300)); }); page.on('console', m => { if (/GL_INVALID|error/i.test(m.text()) && !/404/.test(m.text())) console.log('[console]', m.text().slice(0, 300)); });
await page.setViewport({ width: 844, height: 390, isMobile: true, hasTouch: true });
await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&q=best&nowarm=1`, { waitUntil: 'load' }); await page.waitForFunction('document.body.classList.contains("ready") && window.__game?.landing', { timeout: 150000 });
await page.evaluate(async () => {
  const G = window.__game; await G.hangar.works.fetchHall(); const go = window.requestAnimationFrame.bind(window), wait = []; window.__turn = n => new Promise(r => { const f = () => (n-- > 0 ? go(f) : r()); f(); });
  // SWITCHES: a saving, and how it is put off and on
  window.__switches = { world: on => { G.hallOnly.off = !on; }, runs: on => { G.hangar.works.room.runs.off = !on; }, mirror: on => { if (G.jet.twinRest) G.jet.twinRest.off = !on; } };
  window.requestAnimationFrame = f => (window.__stop ? (wait.push(f), 0) : go(f)); window.__still = () => { window.__stop = true; }; window.__on = () => { window.__stop = false; for (const f of wait.splice(0)) go(f); };
  window.__read = () => { const c = G.canvas, gl = G.renderer.getContext(), a = new Uint8Array(c.width * c.height * 4); G.renderer.setRenderTarget(null); gl.readPixels(0, 0, c.width, c.height, gl.RGBA, gl.UNSIGNED_BYTE, a); return a; };
  window.__diff = (a, b) => { let s = 0, m = 0, n = 0; for (let i = 0; i < a.length; i += 4) { const d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])); s += d; if (d > m) m = d; if (d > 2) n++; } return { mean: +(s / (a.length / 4)).toFixed(4), worst: m, over2: n }; };
});
let s = { jet: 'sf26', sky: 'dusk', orbit: 2.95, tilt: 0, zoom: 0, vw: 844, vh: 390 }, k = 0;
for (const one of places) {
  const was = s; s = { ...s, ...one }; if (s.vw !== was.vw || s.vh !== was.vh) await page.setViewport({ width: s.vw, height: s.vh, isMobile: true, hasTouch: true });
  const r = await page.evaluate(async s => {
    const G = window.__game, H = G.hangar, own = G.progress.record.owned.jets; window.__on(); if (G.scenery.sky !== s.sky) G.scenery.setSky(s.sky); if (!own.includes(s.jet)) own.push(s.jet); if (!H.isOpen) H.open({ snap: true });
    H.showJet(s.jet); for (let n = 0; n < 900 && (H.waiting || G.jet.airframe !== s.jet); n++) { G.ahead.step(); await new Promise(r => setTimeout(r, 4)); } G.jet.paintNow?.();
    for (let i = 0; i < 10; i++) { G.rig.orbit = s.orbit; H.view.tilt = s.tilt; H.view.zoom = s.zoom; await window.__turn(1); } window.__still(); await window.__turn(2);
    const all = on => { for (const k in window.__switches) window.__switches[k](on); }, shot = () => { const t = performance.now(); G.draw(); const a = window.__read(); return [a, performance.now() - t]; };
    all(false); shot(); const [a] = shot(), [b] = shot(); all(true); shot(); const [c] = shot(); const T = [[], []]; for (let i = 0; i < 6; i++) for (const on of [0, 1]) { all(!!on); shot(); T[on].push(shot()[1]); }
    // the mirror's picture kept for one more frame: the camera goes round as it does by itself, and what was drawn afresh is laid beside what was kept
    let drift = null; if (G.jet.twinRest) { const c = G.camera, at = G.flight.pos, a = 0.0008, go = () => { c.position.sub(at).applyAxisAngle({ x: 0, y: 1, z: 0 }, a).add(at); c.rotateOnWorldAxis(c.up.clone().set(0, 1, 0), a); c.updateMatrixWorld(); }; all(true); const R = G.jet.twinRest; R.off = true; shot(); R.off = false; R.kept = false; go(); const [k] = shot(); drift = { kept: R.kept }; R.off = true; const [f] = shot(); Object.assign(drift, window.__diff(k, f)); }
    return { hall: G.hallOnly.shut(G.camera), eye: G.hallOnly.eye.toArray().map(v => +v.toFixed(1)).join(' '), up: !!G.hangar.works.room?.up, itself: window.__diff(a, b), saved: window.__diff(a, c), drift, ms: T.map(l => Math.round(Math.min(...l))) };
  }, s).catch(e => ({ fail: String(e).slice(0, 300) }));
  if (r.fail || !r.up || r.saved.worst > r.itself.worst + 3) bad++;
  console.log(`${`${s.jet} ${s.sky} orbit ${s.orbit} tilt ${s.tilt} zoom ${s.zoom} ${s.vw}x${s.vh}`.padEnd(56)}`, r.fail ?? `${r.hall ? 'only the hall' : 'all of it'}, eye ${r.eye} · with itself ${JSON.stringify(r.itself)} · with the savings ${JSON.stringify(r.saved)} · mirror kept ${JSON.stringify(r.drift)} · ms before ${r.ms[0]}, now ${r.ms[1]}`);
  if (k++ === 0 || s.tilt > 0.5) await page.screenshot({ path: out.replace('.png', `-${k}.png`) });
}
console.log(bad ? `${bad} BAD` : 'the same'); await browser.close(); server.close(); process.exit(bad ? 1 : 0);
