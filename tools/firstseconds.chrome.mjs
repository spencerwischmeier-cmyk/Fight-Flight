// The first seconds of a flight and of a mission in the real page: what is still made ready there that should have been ready before. Every shader linked, every picture and shape sent to the chip and
// every long stretch of script, with the frame it fell in, from the title on. The chip is stood in for by this machine, so its milliseconds mean little; what falls into which frame means all.
//   GAME=<another copy> timeout 280 node tools/firstseconds.chrome.mjs [name for shots/first-<name>.json and .png] [seconds at most, 240]
import puppeteer from 'puppeteer-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(process.env.GAME ?? path.resolve(import.meta.dirname, '..')), here = path.resolve(import.meta.dirname, '..'), name = process.argv[2] ?? 'now', T0 = performance.now(), limit = +(process.argv[3] ?? 240) * 1000, left = () => limit - (performance.now() - T0);
fs.mkdirSync(path.join(here, 'shots'), { recursive: true });
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.json': 'application/json', '.webp': 'image/webp' };
const server = http.createServer((q, r) => fs.readFile(path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)), (err, d) => { if (err) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': mime[path.extname(q.url.split('?')[0])] ?? 'application/octet-stream' }); r.end(d); }));
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--mute-audio'], protocolTimeout: 200000 });
let errors = 0; const bye = async () => { console.log(`errors: ${errors} (${Math.round((performance.now() - T0) / 1000)} s)`); await browser.close().catch(() => {}); server.close(); process.exit(errors ? 1 : 0); };
const page = await browser.newPage(); await page.setViewport({ width: 320, height: 160, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
page.on('pageerror', e => { errors++; console.log('[pageerror]', String(e).slice(0, 300)); });
page.on('console', m => { if (m.type() === 'error' && !/GPU stall|fallback to software|404|service ?worker/i.test(m.text())) { errors++; console.log('[console error]', m.text().slice(0, 300)); } });
const every = JSON.stringify(Object.fromEntries((await import('../src/mission-data.js')).MISSIONS.map(m => [m.id, { cleared: true, rank: 'C', score: 1 }])));
await page.evaluateOnNewDocument(v => { try { localStorage.setItem('sft-missions', v); } catch (e) { /* none */ } }, every);
await page.evaluateOnNewDocument(() => {
  const F = window.__first = { frame: 0, at: 0, list: [], phase: 'before the title' }, P = WebGL2RenderingContext.prototype, now = () => performance.now();
  const note = (kind, what, ms = 0) => { const l = F.list.at(-1); if (l && l.kind === kind && l.frame === F.frame && l.phase === F.phase) { l.n++; l.ms += ms; if (l.what.length < 700) l.what += '; ' + what; } else F.list.push({ phase: F.phase, frame: F.frame, kind, n: 1, ms, what }); };
  const shaders = new WeakMap(), src = new WeakMap();
  const wrap = (k, f) => { const real = P[k]; P[k] = function (...a) { const t = now(), r = real.apply(this, a); f.call(this, a, now() - t, r); return r; }; };
  wrap('shaderSource', a => src.set(a[0], a[1])); wrap('attachShader', a => { const l = shaders.get(a[0]) ?? []; l.push(a[1]); shaders.set(a[0], l); });
  wrap('linkProgram', (a, ms) => { const s = (shaders.get(a[0]) ?? []).map(x => src.get(x) ?? ''), all = s.join('\n'), n = /#define SHADER_NAME (\S+)/.exec(all)?.[1] ?? '?', own = [...all.matchAll(/uniform \w+ (u[A-Z]\w*)/g)].map(m => m[1]); note('shader', `${n} [${own.slice(0, 4).join(' ')}] ${all.length}`, ms); });
  const size = im => (im ? `${im.width ?? im.videoWidth}x${im.height ?? im.videoHeight}` : '');
  for (const k of ['texSubImage2D', 'texImage2D', 'texSubImage3D', 'texImage3D']) wrap(k, (a, ms) => { const im = a.find(x => x && typeof x === 'object' && !ArrayBuffer.isView(x)), w = im?.width ?? a[k === 'texSubImage2D' ? 4 : 3], h = im?.height ?? a[k === 'texSubImage2D' ? 5 : 4]; if (w * h >= 128 * 128 && a.at(-1)) note('picture', `${w}x${h}`, ms); });
  wrap('bufferData', (a, ms) => { const b = a[1]?.byteLength ?? 0; if (b > 40000) note('shape', `${Math.round(b / 1024)} KB`, ms); });
  // (the script of each frame, by the page's own thread)
  const raf = window.requestAnimationFrame.bind(window); let stamp = -1, sum = 0;
  window.requestAnimationFrame = f => raf(t => { if (t !== stamp) { if (sum > 12 && F.frame) note('long frame', `${Math.round(sum)} ms`, sum); stamp = t; sum = 0; F.frame++; } const a = now(); f(t); sum += now() - a; });
  try { new PerformanceObserver(l => { for (const e of l.getEntries()) if (e.duration > 60) note('long task', `${Math.round(e.duration)} ms`, e.duration); }).observe({ entryTypes: ['longtask'] }); } catch (e) { /* none */ }
  window.__phase = p => { F.phase = p; F.from = F.frame; F.began = now(); };
});
const phase = p => page.evaluate(p => window.__phase(p), p), rest = ms => new Promise(r => setTimeout(r, Math.min(ms, Math.max(0, left()))));
const shoot = k => Promise.race([page.screenshot({ path: path.join(here, `shots/first-${name}-${k}.png`) }).catch(() => {}), new Promise(r => setTimeout(r, 6000))]);
const until = (js, ms) => page.waitForFunction(js, { timeout: Math.max(1, Math.min(ms, left())), polling: 150 }).then(() => true, () => { console.log('     (gave up on ' + String(js).slice(0, 90) + ')'); return false; });
const say = async what => { const s = await page.evaluate(() => { const g = window.__game, F = window.__first; return { frames: F.frame - (F.from ?? 0), s: (performance.now() - (F.began ?? 0)) / 1000, warm: g?.warm, ordered: g?.ordered, sent: g?.pictures?.sent, longest: g?.pictures?.longest, programs: g?.renderer?.info?.programs?.length, textures: g?.renderer?.info?.memory?.textures, shapes: g?.renderer?.info?.memory?.geometries, cruiser: g?.combat?.cruiser?.constructor?.name, started: g?.started }; }); console.log(`${what} (${Math.round((performance.now() - T0) / 1000)} s): ${JSON.stringify(s)}`); };
try {
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await until('document.body.classList.contains("ready")', 90000); await phase('title'); await until('window.__game.warm', 60000); await say('title, warm');
  await until('window.__game.skiesAsked && !(window.__game.ahead?.jobs?.length)', 25000); await rest(3000); await say('title, settled');
  await phase('free flight'); await page.evaluate(() => window.__game.begin({ mode: 'free' })); await rest(1500); await shoot(0);
  await page.evaluate(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true }))); await rest(22000); await say('free flight, over'); await shoot(1);
  await phase('title again'); await page.evaluate(() => window.__game.end()); await rest(3000);
  const ids = await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('sft-missions'))));
  for (const id of [ids[0], ids[5] ?? ids[1]]) {
    if (left() < 45000) break;
    await phase('briefing ' + id); await page.evaluate(id => { const b = document.querySelector(`button[data-mission="${id}"]`); document.getElementById('campaign')?.click(); (b ?? document.querySelector(`button[data-mission="${id}"]`))?.click(); }, id); await rest(9000); await say('briefing ' + id);
    await phase('mission ' + id); await page.evaluate(id => window.__game.missions.start(id), id); await rest(14000); await say('mission ' + id); await phase('after ' + id); await page.evaluate(() => window.__game.end()); await rest(1500);
  }
} catch (e) { errors++; console.log('stopped:', String(e).slice(0, 300)); }
const list = await page.evaluate(() => { const o = []; let from = {}; for (const l of window.__first.list) { from[l.phase] ??= l.frame; o.push({ ...l, frame: l.frame }); } return o; }).catch(() => []);
fs.writeFileSync(path.join(here, `shots/first-${name}.json`), JSON.stringify(list, null, 1));
for (const p of [...new Set(list.map(l => l.phase))]) {
  const l = list.filter(x => x.phase === p), n = k => l.filter(x => x.kind === k).reduce((s, x) => s + x.n, 0);
  console.log(`\n${p}: ${n('shader')} shaders, ${n('picture')} pictures, ${n('shape')} shapes over 40 KB, ${n('long frame')} frames of script over 12 ms, ${n('long task')} long tasks`);
  if (/flight|mission|briefing/.test(p)) for (const x of l.filter(x => x.kind !== 'long task').slice(0, 30)) console.log(`   frame ${x.frame}: ${x.kind} ${x.n > 1 ? x.n + ' x ' : ''}${x.ms.toFixed(1)} ms  ${x.what.slice(0, 260)}`);
}
await bye();
