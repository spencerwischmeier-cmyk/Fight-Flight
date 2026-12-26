// The first visit on a phone: what is fetched, in what order, and how long until the title can be tapped and a flight
// can start. A phone's network is stood in for (10 megabits a second, 70 ms there and back, everything over one HTTP/2
// connection and compressed, nothing kept from before); the script's time is this machine's own.
// Two times are given for the script: by the clock, and the processor's own time on the page's main thread, which a busy machine does not
// stretch: compare by that one. The page is followed by looking at it, not by waiting for the browser's "loaded" (with the scripts in two
// waves that came after the first pictures, half a minute of drawing without a graphics chip on a busy machine, and the test gave up).
// (Until round 15 the browser was told to slow its network itself: with more than 200 scripts on the list it stopped dead, 41 of 235 came. The server does it now.
// tools/loadscripts.chrome.mjs times the scripts alone, two copies side by side, in seconds.)
// (Small, 320x180, since round 16: here a frame is drawn without a graphics chip, and at 667x375 the drawing was nearly all of the time to the title: 59 s, of which the main thread's own were 2.7.)
// usage: flock -w 300 /tmp/chrome.lock node tools/loadtest.chrome.mjs [folder of the game, this one unless said] [name] [title: stop at the title]
import puppeteer from 'puppeteer-core';
import http2 from 'node:http2';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
const here = path.resolve(import.meta.dirname, '..'), root = path.resolve(process.argv[2] ?? here), name = process.argv[3] ?? 'now', three = path.join(here, 'node_modules/three/build');
fs.mkdirSync(path.join(here, 'shots'), { recursive: true });
const key = path.join(here, 'shots/key.pem'), cert = path.join(here, 'shots/cert.pem');
if (!fs.existsSync(cert)) execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', key, '-out', cert, '-days', '30', '-subj', '/CN=localhost'], { stdio: 'ignore' });
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.json': 'application/json', '.css': 'text/css' }, log = [], small = new Map();
let T0 = performance.now(), free = 0;
const server = http2.createSecureServer({ key: fs.readFileSync(key), cert: fs.readFileSync(cert), allowHTTP1: true }, (req, res) => {
  const url = new URL(req.url, 'https://x'), host = String(req.headers[':authority'] ?? req.headers.host ?? '');
  let f = path.join(root, decodeURIComponent(url.pathname)); if (url.pathname === '/') f = path.join(root, 'index.html');
  const cdn = /jsdelivr/.test(host) && /\/build\/(.+)$/.exec(url.pathname); if (cdn) f = path.join(three, cdn[1]);
  if (/fonts\.googleapis/.test(host)) { log.push({ t: performance.now() - T0, url: 'type styles', n: 1000 }); res.writeHead(200, { 'content-type': 'text/css', 'access-control-allow-origin': '*' }); return res.end('/* none here */'); }
  let data; try { data = fs.readFileSync(f); } catch (e) { res.writeHead(404); return res.end(); }
  const type = mime[path.extname(f)] ?? 'application/octet-stream', head = { 'content-type': type, 'access-control-allow-origin': '*', 'cache-control': 'public, max-age=0' };
  if (/text|json/.test(type)) { if (!small.has(f)) small.set(f, zlib.gzipSync(data)); data = small.get(f); head['content-encoding'] = 'gzip'; }
  const m = /bytes=(\d+)-(\d*)/.exec(req.headers.range ?? '');
  let code = 200; if (m) { const all = data.length, a = +m[1], b = m[2] ? Math.min(+m[2], all - 1) : all - 1; data = data.subarray(a, b + 1); code = 206; head['content-range'] = `bytes ${a}-${b}/${all}`; head['accept-ranges'] = 'bytes'; }
  log.push({ t: performance.now() - T0, url: cdn ? cdn[1] : url.pathname, n: data.length });
  // (the phone's network: 70 ms, then everything together at 10 megabits a second, one answer after another)
  const now = performance.now(); free = Math.max(now + 70, free) + data.length / 1250; setTimeout(() => { res.writeHead(code, head); res.end(data); }, free - now);
});
await new Promise(r => server.listen(0, r));
const port = server.address().port, to = `127.0.0.1:${port}`;
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-certificate-errors', '--autoplay-policy=no-user-gesture-required', '--no-proxy-server', `--host-resolver-rules=MAP cdn.jsdelivr.net ${to}, MAP fonts.googleapis.com ${to}, MAP fonts.gstatic.com ${to}`] });
process.on('uncaughtException', async e => { console.log('errors: 1', String(e).slice(0, 300), `(${log.length} requests answered, the last at ${Math.round(log.at(-1)?.t ?? 0)} ms: ${log.slice(-3).map(r => r.url).join(' ')})`); await browser.close().catch(() => {}); process.exit(1); });
const page = await browser.newPage(); let errors = 0, lost = '';
// (the page can be taken away from under the test, by a crash or by whoever closes the browser: say which, do not wait it out)
page.on('error', e => { lost ||= 'the page crashed: ' + String(e).slice(0, 120); }); page.on('close', () => { lost ||= 'the page was closed'; }); browser.on('disconnected', () => { lost ||= 'the browser went away'; });
await page.setViewport({ width: 320, height: 180, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
page.on('pageerror', e => { errors++; console.log('[pageerror]', String(e).slice(0, 400)); });
page.on('console', m => { if (m.type() === 'error' && !/GPU stall|fallback to software|404|SSL|service ?worker/i.test(m.text())) { errors++; console.log('[console error]', m.text().slice(0, 300)); } });
if (process.env.JET) await page.evaluateOnNewDocument(id => { try { localStorage.setItem('sft-pilot', JSON.stringify({ credits: 0, owned: { jets: ['sf26', id], paints: ['grey'] }, selected: { jet: id, paint: 'grey' } })); } catch (e) { /* none */ } }, process.env.JET);      // (JET=dl9: a pilot who flies another aircraft than the first)
await page.evaluateOnNewDocument(() => {
  window.__marks = []; const at = s => window.__marks.push([Math.round(performance.now()), s]);
  new MutationObserver(() => { const s = document.getElementById('status'); if (s) { const x = (s.dataset.at ?? '') + (s.firstChild?.textContent ?? '') ; if (x !== window.__was) { window.__was = x; at(x.slice(0, 40)); } } if (document.body?.classList.contains('ready') && !window.__ready) { window.__ready = performance.now(); at('title'); } }).observe(document, { subtree: true, childList: true, characterData: true, attributes: true });
});
const cdp = await page.createCDPSession(); await cdp.send('Network.enable');
await cdp.send('Performance.enable', { timeDomain: 'threadTicks' });
const busy = async () => (await cdp.send('Performance.getMetrics')).metrics.find(m => m.name === 'TaskDuration')?.value * 1000;
await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start');
T0 = performance.now();
await page.goto(`https://localhost:${port}/`, { waitUntil: [], timeout: 60000 });
const until = performance.now() + 100000, nap = ms => new Promise(r => setTimeout(r, ms));
let up = 0;
while (!up && !lost && performance.now() < until) { await nap(250); up = await Promise.race([page.evaluate(() => window.__ready ?? 0).catch(() => 0), nap(20000).then(() => 0)]); }
if (!up) {
  const at = lost || await Promise.race([page.evaluate(() => ({ marks: window.__marks, state: document.readyState, says: document.getElementById('status')?.textContent, scripts: performance.getEntriesByType('resource').length })).catch(e => String(e).slice(0, 200)), new Promise(r => setTimeout(r, 5000, 'the page does not answer'))]);
  console.log(`errors: 1 (no title after ${Math.round((performance.now() - T0) / 1000)} s; ${log.length} requests answered)`, JSON.stringify(at).slice(0, 900)); await browser.close().catch(() => {}); process.exit(1);
}
const own = await busy();
const prof = (await cdp.send('Profiler.stop')).profile;
const sum = l => `${l.length} requests, ${(l.reduce((a, r) => a + r.n, 0) / 1024).toFixed(0)} KB`;
const seen = await page.evaluate(() => ({ ready: Math.round(window.__ready), paint: Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0), marks: window.__marks }));
const title = log.slice();
console.log(`${name}: first words ${seen.paint} ms; title ${seen.ready} ms after ${sum(title)}; the main thread's own time ${own.toFixed(0)} ms`);
console.log('  ' + seen.marks.map(m => m.join(' ')).join(' | '));
// script time to the title, by function and by file
const by = {}, files = {}, whole = {}; let all = 0; { const over = new Map(); for (const n of prof.nodes) for (const c of n.children ?? []) over.set(c, n.id); const N = new Map(prof.nodes.map(n => [n.id, n])); prof.samples.forEach((id, i) => { const n = N.get(id), d = (prof.timeDeltas[i] ?? 0) / 1000, fn = n.callFrame.functionName || '(top)', f = n.callFrame.url.split('/').pop() || '-'; if (fn === '(idle)' ) return; const k = `${fn} ${f}`; by[k] = (by[k] ?? 0) + d; files[f] = (files[f] ?? 0) + d; all += d;
  const seen = new Set(); for (let q = id; q; q = over.get(q)) { const c = N.get(q).callFrame, w = `${c.functionName || '(top)'} ${c.url.split('/').pop() || '-'}`; if (!seen.has(w)) { seen.add(w); whole[w] = (whole[w] ?? 0) + d; } } }); }
const top = (o, n) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(', ');
console.log(`  script to the title ${all.toFixed(0)} ms: ${top(by, 16)}`); console.log('  by file: ' + top(files, 12));
for (const k in whole) whole[k] *= own / all;          // (the parts of the start, each with all it calls, as shares of the main thread's own time)
console.log('  with all they call: ' + top(whole, 34));
if (process.argv[4] === 'title') { console.log(`errors: ${errors}`); await browser.close(); server.close(); process.exit(errors ? 1 : 0); }
await new Promise(r => setTimeout(r, 1500));
const n0 = log.length, t0 = performance.now();
await page.evaluate(() => document.getElementById('fly').click());
await page.waitForFunction(() => window.__game?.started, { timeout: 130000 });
const began = Math.round(performance.now() - t0); await new Promise(r => setTimeout(r, 12000));
const after = log.slice(n0), kind = p => after.filter(r => r.url.includes(p));
console.log(`  flight began ${began} ms after the tap; in the 12 s after it: ${sum(after)} (effects ${sum(kind('/sfx/'))}; voices ${sum(kind('/voice/'))}; music ${sum(kind('/music/'))}; scripts ${sum(kind('.js'))}); between title and tap ${sum(log.slice(title.length, n0))}`);
console.log(`  aircraft's own shapes: before the title ${title.filter(r => /src\/aircraft\/[a-z]+\d+\.js/.test(r.url)).map(r => r.url.split('/').pop()).join(' ') || 'none'}; after the tap ${after.filter(r => /src\/aircraft\//.test(r.url)).map(r => r.url.split('/').pop()).join(' ') || 'none'}; flown: ${await page.evaluate(() => window.__game?.jet?.airframeId)}`);
fs.writeFileSync(path.join(here, `shots/load-${name}.json`), JSON.stringify({ seen, title, after, by, files }));
if (seen.ready > 60000) errors++;
console.log(`errors: ${errors}`);
await browser.close(); server.close(); process.exit(errors ? 1 : 0);
