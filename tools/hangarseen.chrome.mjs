// The title's pictures and the winning moment in the real game (no test hook, full quality), in one load of the page, on two sheets.
//   timeout 280 node tools/hangarseen.chrome.mjs shots/seen "0.0 1.0 2.0" "bx27 nf12"      visits (visit.picture) and aircraft to win; each aircraft in the dark and in the light
// It stops by itself after MOST seconds (default 262) and lays out what it has: shots/seen-title.jpg, shots/seen-hall.jpg. The first aircraft named is won as a player wins it: the card, the dark, the lamps.
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
const [out = 'shots/seen', titles = '0.0 1.0 2.0 3.0', jets = 'bx27'] = process.argv.slice(2), root = path.resolve(import.meta.dirname, '..'), MOST = +(process.env.MOST ?? 262) * 1000, t0 = Date.now(), dir = `/tmp/seen-${process.pid}`;
fs.mkdirSync(dir, { recursive: true }); fs.mkdirSync('shots', { recursive: true });
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => fs.readFile(path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)), (err, data) => {
  if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(new URL(req.url, 'http://x').pathname)] ?? 'application/octet-stream' }); res.end(data); }));
await new Promise(r => server.listen(0, r));
const sheets = { title: [], hall: [] }; let errors = 0;
const lay = () => { for (const [k, cols] of [['title', 3], ['hall', 4]]) if (sheets[k].length) spawnSync('montage', ['-label', '%t', ...sheets[k], '-tile', cols + 'x', '-geometry', '+2+2', `${out}-${k}.jpg`]); };
const secs = () => ((Date.now() - t0) / 1000).toFixed(0) + ' s', over = () => Date.now() - t0 > MOST;
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, protocolTimeout: 120000, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--disable-dev-shm-usage'] });
const stop = async code => { lay(); try { await Promise.race([browser.close(), new Promise(r => setTimeout(r, 3000))]); } catch { /* gone */ } server.close(); process.exit(code); };
process.on('SIGTERM', () => stop(1)); setTimeout(() => { console.log('out of time', secs()); stop(1); }, MOST + 8000);
try {
  const page = await browser.newPage(); await page.setViewport({ width: +(process.env.VW ?? 640), height: +(process.env.VH ?? 296), deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  page.on('pageerror', e => { errors++; console.log('[pageerror]', String(e).slice(0, 400)); });
  page.on('console', m => { if (m.type() === 'error' && !/404|Failed to load/.test(m.text())) { errors++; console.log('[console error]', m.text().slice(0, 500)); } else if (m.type() === 'warn' && /title/.test(m.text())) console.log(m.text().slice(0, 200)); });
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&shapes=1&q=best&nowarm=1&visit=1`, { waitUntil: 'load' });
  await page.waitForFunction('document.body.classList.contains("ready") && window.__game?.landing', { timeout: 120000 }); console.log('ready', secs());
  const draw = n => page.evaluate(n => new Promise(r => { let k = 0; const f = () => (++k > n ? r() : requestAnimationFrame(f)); f(); }), n);
  const shoot = async (sheet, name) => { const f = `${dir}/${String(sheets[sheet].length).padStart(2, '0')}-${name}.jpg`; await page.screenshot({ path: f, type: 'jpeg', quality: 88 }); sheets[sheet].push(f); };
  const cost = () => page.evaluate(() => { const G = window.__game, i = G.renderer.info.render, m = G.renderer.info.memory; return JSON.stringify({ calls: i.calls, tris: i.triangles, tex: m.textures, phase: G.visit?.phase, kind: G.visit?.now?.s.kind, jet: G.jet.airframe, paint: G.jet.paintId, sky: G.scenery.sky, hall: G.hangar.works.room?.up, lamps: G.hangar.works.room?.inner?.toFixed(2) }); });
  await page.evaluate(async () => { const G = window.__game; let n = 0; G.ahead.want('ship', () => G.carrier.ahead(), true); while (!G.ahead.ready('ship') && n++ < 3000) G.ahead.step(); for (const c of [G.scenery.around]) while (c?.tasks?.length) c.tasks.shift()(); G.jet.paintNow?.(); });
  for (const [i, v] of titles.split(' ').filter(Boolean).entries()) {
    if (over() || (i > 1 && jets && Date.now() - t0 > MOST * 0.56)) break; const [a, b, at = 6] = v.split('.').map(Number);
    try { const kind = await page.evaluate((a, b, at) => window.__game.visit.show(a, b, at)?.kind ?? null, a, b, at); await draw(i ? +(process.env.FRAMES ?? 9) : 12); await shoot('title', `${v}-${kind}`); console.log(v, kind, secs(), await cost()); } catch (e) { console.log('no', v, String(e).slice(0, 200)); }
  }
  // the first aircraft: in the dark, then won; then the others in the dark, and in the light
  const ids = jets.split(' ').filter(Boolean), slow = `{ let s = document.createElement('style'); s.textContent = '#hangar .sheet,#hangar .hg-title,#hg-look,#toast{visibility:hidden!important}'; s.id = 'bare'; document.head.append(s); }`;
  if (ids.length && !over()) {
    await page.evaluate(async () => { await window.__game.hangar.works.fetchHall(); });      // (and nothing of it is handed back: it is the whole hall)
    await page.evaluate(slow);
    const show = id => page.evaluate(async id => { const G = window.__game, H = G.hangar; if (!H.isOpen) H.open({ tab: 'jets', jet: id, snap: true }); else { const b = document.querySelector(`[data-jet="${id}"]`); b.click(); } for (let n = 0; n < 600 && (H.waiting || G.jet.airframe !== id); n++) { G.ahead.step(); await new Promise(r => setTimeout(r, 5)); } G.jet.paintNow?.(); G.rig.orbit = 2.35; }, id);
    const half = async (tag, frames, ids) => { for (const id of ids) { if (over()) return; try { await show(id); await draw(frames); await shoot('hall', `${tag}-${id}`); console.log(tag, id, secs(), await cost()); } catch (e) { console.log('no', tag, id, String(e).slice(0, 200)); } } };
    const own = list => page.evaluate(ids => { const P = window.__game.progress; for (const id of ids) if (!P.record.owned.jets.includes(id)) P.record.owned.jets.push(id); }, list), rest = ids.slice(1);
    await half('dark', 5, ids.slice(0, 1)); await own(ids.slice(0, 1));
    await page.evaluate(ids => { const G = window.__game, P = G.progress ?? null; G.hangar.close(); P.record.fresh[ids[0]] = 1; P.news.push({ prize: ids[0] }); document.getElementById('bare')?.remove(); }, ids);
    if (!over()) { await page.waitForFunction('!document.getElementById("rise").hidden', { timeout: 20000 }).catch(() => console.log('no card')); await draw(4); await shoot('hall', 'card'); console.log('card', secs()); }
    if (!over()) { await page.evaluate(() => document.getElementById('rise-card').click()); await draw(2); await shoot('hall', 'opens'); for (const n of [8, 12, 24]) { await draw(n); await shoot('hall', `lamps-${n}`); console.log('lamps', secs(), await cost()); } await page.evaluate(slow); }
    await half('dark', 4, rest); await own(rest); await half('won', 4, rest);
  }
} catch (e) { errors++; console.log('FAIL', String(e).slice(0, 400)); }
console.log(errors ? `${errors} page errors` : 'no page errors', secs()); await stop(errors ? 1 : 0);
