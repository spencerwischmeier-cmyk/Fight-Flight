// What the page holds: every texture, picture to draw into and buffer on the graphics card, every canvas, the decoded sound
// and the script's own numbers, counted by listening to the calls that make and give them back. At the title, in the hangar
// after a walk along the aircraft, in a fight, and after each of several missions in a row (what grows there is a leak).
// `all` as third word (round 15; small and without clouds, or this machine gets no further than five): along every aircraft there is, as the hangar brings them (built behind the picture, painted), and ten flights in ten of them.
// The picture's own targets are counted at the small size flown here: docs/SPEED.md works them out for a phone.
// usage: flock -w 300 /tmp/chrome.lock node tools/memtest.chrome.mjs [name for shots/mem-<name>.json] [seconds at most, 110]
import puppeteer from 'puppeteer-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(process.env.GAME ?? path.resolve(import.meta.dirname, '..')), ALL = process.argv[4] === 'all', name = process.argv[2] ?? 'now', T0 = performance.now(), limit = +(process.argv[3] ?? 110) * 1000, left = () => limit - (performance.now() - T0);
fs.mkdirSync(path.join(root, 'shots'), { recursive: true });
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  fs.readFile(path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)), (err, data) => { if (err) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': mime[path.extname(req.url.split('?')[0])] ?? 'application/octet-stream' }); res.end(data); });
});
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--js-flags=--expose-gc'] });
const bye = async code => { await browser.close().catch(() => {}); server.close(); process.exit(code); };
const page = await browser.newPage(); let errors = 0;
await page.setViewport({ width: ALL ? 200 : 480, height: ALL ? 112 : 270, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
page.on('pageerror', e => { errors++; console.log('[pageerror]', String(e).slice(0, 300)); });
const every = JSON.stringify(Object.fromEntries((await import('../src/mission-data.js')).MISSIONS.map(m => [m.id, { cleared: true, rank: 'C', score: 1 }])));
await page.evaluateOnNewDocument(v => { try { localStorage.setItem('sft-missions', v); } catch (e) { /* none */ } }, every);          // (every mission open)
await page.evaluateOnNewDocument(() => {
  const M = window.__mem = { tex: new Map(), rb: new Map(), buf: new Map(), canvases: [], sounds: [], made: 0 };
  const P = WebGL2RenderingContext.prototype, G = WebGL2RenderingContext, cur = { unit: 0, t: {}, rb: null, b: {} };
  const px = { [G.RGBA8]: 4, [G.SRGB8_ALPHA8]: 4, [G.RGBA16F]: 8, [G.RGBA32F]: 16, [G.R8]: 1, [G.RG8]: 2, [G.RG16F]: 4, [G.R16F]: 2, [G.R32F]: 4, [G.R11F_G11F_B10F]: 4, [G.RGB10_A2]: 4, [G.DEPTH_COMPONENT16]: 2, [G.DEPTH_COMPONENT24]: 4, [G.DEPTH_COMPONENT32F]: 4, [G.DEPTH24_STENCIL8]: 4, [G.RGBA]: 4, [G.RGB]: 4, [G.RED]: 1 };
  const names = {}; for (const k of ['RGBA8', 'SRGB8_ALPHA8', 'RGBA16F', 'RGBA32F', 'R8', 'RG8', 'RG16F', 'R16F', 'R32F', 'R11F_G11F_B10F', 'RGB10_A2', 'DEPTH_COMPONENT16', 'DEPTH_COMPONENT24', 'DEPTH_COMPONENT32F', 'RGBA']) names[G[k]] = k;
  const wrap = (k, f) => { const real = P[k]; P[k] = function (...a) { const r = real.apply(this, a); f(a, r); return r; }; };
  const bindOf = t => (t >= G.TEXTURE_CUBE_MAP_POSITIVE_X && t <= G.TEXTURE_CUBE_MAP_NEGATIVE_Z ? G.TEXTURE_CUBE_MAP : t);
  const at = t => cur.t[cur.unit + '|' + bindOf(t)];
  wrap('activeTexture', a => { cur.unit = a[0]; });
  wrap('bindTexture', a => { cur.t[cur.unit + '|' + a[0]] = a[1]; });
  wrap('deleteTexture', a => { M.tex.delete(a[0]); });
  const put = (t, w, h, d, lv, f, faces) => { let n = 0; for (let i = 0; i < lv; i++) n += Math.max(1, w >> i) * Math.max(1, h >> i) * (d > 1 ? Math.max(1, d >> i) : 1); M.tex.set(t, { b: n * faces * (px[f] ?? 4), s: `${w}x${h}${d > 1 ? 'x' + d : ''}${faces > 1 ? 'x6' : ''} ${names[f] ?? f}${lv > 1 ? ' mips' : ''}` }); };
  wrap('texStorage2D', a => { const t = at(a[0]); if (t) put(t, a[3], a[4], 1, a[1], a[2], a[0] === G.TEXTURE_CUBE_MAP ? 6 : 1); });
  wrap('texStorage3D', a => { const t = at(a[0]); if (t) put(t, a[3], a[4], a[5], a[1], a[2], 1); });
  wrap('texImage2D', a => { const t = at(a[0]); if (t && a[1] === 0) { const w = a.length > 6 ? a[3] : a[5]?.width ?? 0, h = a.length > 6 ? a[4] : a[5]?.height ?? 0; put(t, w, h, 1, 1, a[2], a[0] !== bindOf(a[0]) ? 6 : 1); } });
  wrap('texImage3D', a => { const t = at(a[0]); if (t && a[1] === 0) put(t, a[3], a[4], a[5], 1, a[2], 1); });
  wrap('bindRenderbuffer', a => { cur.rb = a[1]; });
  wrap('renderbufferStorage', a => { if (cur.rb) M.rb.set(cur.rb, { b: a[2] * a[3] * (px[a[1]] ?? 4), s: `${a[2]}x${a[3]} depth` }); });
  wrap('renderbufferStorageMultisample', a => { if (cur.rb) M.rb.set(cur.rb, { b: a[3] * a[4] * (px[a[2]] ?? 4) * Math.max(1, a[1]), s: `${a[3]}x${a[4]} x${a[1]}` }); });
  wrap('deleteRenderbuffer', a => { M.rb.delete(a[0]); });
  wrap('bindBuffer', a => { cur.b[a[0]] = a[1]; });
  wrap('bufferData', a => { const b = cur.b[a[0]]; if (b) M.buf.set(b, { b: typeof a[1] === 'number' ? a[1] : a[1]?.byteLength ?? 0 }); });
  wrap('deleteBuffer', a => { M.buf.delete(a[0]); });
  const make = Document.prototype.createElement;
  Document.prototype.createElement = function (k, ...r) { const e = make.call(this, k, ...r); if (String(k).toLowerCase() === 'canvas') { M.canvases.push(new WeakRef(e)); M.made++; } return e; };
  const dec = BaseAudioContext.prototype.decodeAudioData;
  BaseAudioContext.prototype.decodeAudioData = function (b, ok, bad) { return dec.call(this, b, x => { M.sounds.push(new WeakRef(x)); ok?.(x); }, bad); };
  M.count = () => {
    const sum = m => { let b = 0; for (const x of m.values()) b += x.b; return +(b / 1048576).toFixed(1); }, group = m => { const o = {}; for (const x of m.values()) { const g = o[x.s] ??= [0, 0]; g[0]++; g[1] += x.b; } return Object.entries(o).sort((a, b) => b[1][1] - a[1][1]).slice(0, 26).map(([k, v]) => `${v[0]} of ${k} ${(v[1] / 1048576).toFixed(1)}`); };
    M.canvases = M.canvases.filter(r => r.deref()); M.sounds = M.sounds.filter(r => r.deref());
    const cv = [...M.canvases.map(r => r.deref()), ...document.querySelectorAll('canvas')].filter((c, i, l) => l.indexOf(c) === i && c.width * c.height > 0);
    const g = window.__game, I = g?.renderer?.info, big = {}; for (const c of cv) { const k = `${c.width}x${c.height}`; big[k] = (big[k] ?? 0) + 1; }
    let things = 0; g?.jet?.scene?.traverse(() => things++);
    const T = {}; for (const k of ['tape', 'replay']) T[k] = 0;
    return { textures: sum(M.tex), nTex: M.tex.size, depth: sum(M.rb), buffers: sum(M.buf), nBuf: M.buf.size, canvas: +(cv.reduce((s, c) => s + c.width * c.height * 4, 0) / 1048576).toFixed(1), nCanvas: cv.length, made: M.made, sizes: big, sound: +(M.sounds.reduce((s, r) => { const x = r.deref(); return s + x.length * x.numberOfChannels * 4; }, 0) / 1048576).toFixed(1), nSound: M.sounds.length, geometries: I?.memory.geometries, threeTextures: I?.memory.textures, programs: I?.programs?.length, things, page: document.querySelectorAll('*').length, group: group(M.tex) };
  };
});
const cdp = await page.createCDPSession();
const out = [];
async function count(what) {
  await page.evaluate(() => { gc(); gc(); }); await new Promise(r => setTimeout(r, 60)); await page.evaluate(() => gc());
  const c = await page.evaluate(() => window.__mem.count()), h = await cdp.send('Runtime.getHeapUsage');
  c.script = +(h.usedSize / 1048576).toFixed(1); c.arrays = +((h.backingStorageSize ?? 0) / 1048576).toFixed(1);
  const { group, sizes, ...n } = c; out.push({ what, ...c });
  console.log(`${what} (${Math.round((performance.now() - T0) / 1000)} s): textures ${n.textures} MB in ${n.nTex}, depth ${n.depth}, buffers ${n.buffers} in ${n.nBuf}, canvases ${n.canvas} in ${n.nCanvas}, sound ${n.sound} in ${n.nSound}, script ${n.script} + arrays ${n.arrays}; shapes ${n.geometries}, shaders ${n.programs}, things ${n.things}, page ${n.page}`);
  fs.writeFileSync(path.join(root, `shots/mem-${name}.json`), JSON.stringify(out, null, 1));
}
const wait = (js, ms) => page.waitForFunction(js, { timeout: Math.max(1, Math.min(ms, left())), polling: 200 }).catch(() => console.log(`     (gave up waiting for ${String(js).slice(0, 60)})`));
const rest = ms => new Promise(r => setTimeout(r, Math.min(ms, Math.max(0, left()))));
try {
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&takeoff=0${ALL ? '&clouds=0' : ''}`, { waitUntil: 'load', timeout: 90000 });
  await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 90000 });
  await count('title, just up');
  await wait('window.__game.skiesAsked && !(window.__game.ahead?.jobs?.length)', 25000);
  await count('title, settled');
  if (ALL) {
    const put = id => page.evaluate(id => new Promise(done => {      // as the hangar does it: built a step a frame, put on, painted
      const g = window.__game, t = performance.now(); import('./src/ahead.js').then(A => { const go = () => { if (performance.now() - t > 40000) return done('not in 40 s'); if (!g.ahead.want('jet:' + id, () => A.aircraftAhead(id, g.jet), true)) return requestAnimationFrame(go); g.jet.setAirframe(id); g.jet.paintNow(); done(g.jet.airframeId === id ? '' : 'not put on'); }; go(); });
    }), id);
    const ids = await page.evaluate(() => import('./src/airframes.js').then(m => m.JET_IDS)), odd = [];
    console.log('its own shape only:', await page.evaluate(() => performance.getEntriesByType('resource').map(e => e.name.split('/').pop()).filter(n => /^[a-z]+\d+\.js$/.test(n)).join(' ') || 'none fetched'));
    await page.evaluate(() => window.__game.hangar.open()); await rest(400);
    for (const [i, id] of ids.entries()) { if (left() < 60000) { console.log(`     (time: ${i} of ${ids.length} aircraft)`); break; } const bad = await put(id); if (bad) odd.push(id + ' ' + bad); await rest(150); if ([3, 9, 19].includes(i)) await count(`hangar, ${i + 1} aircraft seen`); }
    await page.evaluate(() => window.__game.hangar.close()); await rest(300);
    await count('title, the hangar shut'); if (odd.length) { errors++; console.log('FAIL', odd.join('; ')); }
    for (let i = 0; i < 10 && left() > 9000; i++) {
      await put(ids[i * 2 % ids.length]);
      await page.evaluate(() => { const g = window.__game; g.begin({ mode: 'free' }); g.combat.spawnFriends?.(2, {}); }); await rest(1500);
      if (i === 0) await count('in the first flight');
      await page.evaluate(() => window.__game.end()); await rest(200); if ([0, 4, 9].includes(i)) await count(`flight ${i + 1} over`);
    }
    const a = out.find(o => o.what === 'flight 1 over'), b = out.at(-1); if (a && b && a !== b) console.log(`from the first flight to "${b.what}": textures ${(b.textures - a.textures).toFixed(1)}, buffers ${(b.buffers - a.buffers).toFixed(1)}, canvases ${(b.canvas - a.canvas).toFixed(1)}, script and arrays ${(b.script + b.arrays - a.script - a.arrays).toFixed(1)}, sound ${(b.sound - a.sound).toFixed(1)} MB; shapes ${b.geometries - a.geometries}, things ${b.things - a.things}`);
    console.log(`errors: ${errors}`); await bye(errors ? 1 : 0);
  }
  // the hangar: along five aircraft, each painted
  await page.evaluate(() => { const g = window.__game; g.hangar.open(); });
  await rest(500);
  for (const id of ['vg31', 'st44', 'dl9']) await page.evaluate(id => { const j = window.__game.jet; j.setAirframe(id); j.paintNow?.(); j.render && 0; }, id).then(() => rest(400));
  await count('hangar, four aircraft seen');
  await page.evaluate(() => { const g = window.__game; g.hangar.close(); });
  await rest(300);
  await page.evaluate(() => { const g = window.__game; g.begin({ mode: 'free' }); g.combat.spawnFriends?.(2, {}); });
  await rest(6000); await count('free flight, 6 s');
  await page.evaluate(() => window.__game.end()); await rest(500); await count('title again');
  const some = await page.evaluate(() => { const l = Object.keys(JSON.parse(localStorage.getItem('sft-missions'))), t = [l[0], l[5] ?? l[1], l[8] ?? l[2]]; return [...t, ...t]; });
  for (let i = 0; i < some.length && left() > 12000; i++) {
    const began = await page.evaluate(id => { const g = window.__game; const r = g.missions.start(id); return !!r || g.started; }, some[i]);
    await rest(3500);
    await count(`after mission ${i + 1} (${some[i]}${began ? '' : ', did not start'})`);      // (in its last moment, not after it: some four seconds after a flight the hall's pictures are laid ready again, 4 to 10 MB, and this machine is now before that, now after it)
    await page.evaluate(() => { window.__game.end(); }); await rest(300);
  }
} catch (e) { errors++; console.log('stopped:', String(e).slice(0, 300)); }
const of = w => out.find(o => o.what.startsWith(w)), check = (n, ok, x) => { if (!ok) errors++; console.log(ok ? 'PASS' : 'FAIL', n, x); };
if (of('free flight')) check('in flight one set of an aircraft\'s sheets is held: under 120 MB of textures, 8 MB of canvases', of('free flight').textures < 120 && of('free flight').canvas < 8, `${of('free flight').textures} MB, ${of('free flight').canvas} MB`);
const late = out.filter(o => o.what.startsWith('after mission')), twice = late.length >= 4 ? [late[late.length - 4], late[late.length - 1]] : null;
if (twice) check('the same mission a second time leaves no more behind', twice[1].textures <= twice[0].textures + 0.5 && twice[1].buffers <= twice[0].buffers + 0.5 && twice[1].canvas <= twice[0].canvas + 0.5 && twice[1].arrays + twice[1].script <= twice[0].arrays + twice[0].script + 2.5, `${twice[0].textures} ${twice[0].buffers} ${twice[0].canvas} ${twice[0].arrays} ${twice[0].script}, then ${twice[1].textures} ${twice[1].buffers} ${twice[1].canvas} ${twice[1].arrays} ${twice[1].script}`);
for (const k of [3]) if (out[k]) console.log(`\n${out[k].what}: ${out[k].group.join('; ')}\n  canvases ${JSON.stringify(out[k].sizes)}`);
console.log(`errors: ${errors}`);
await bye(errors ? 1 : 0);
