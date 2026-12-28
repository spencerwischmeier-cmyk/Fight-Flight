// glwords.chrome.mjs <folder> [<folder>, or '<folder>?allwords' ...] [only=air,seat,fight,field,deck,hall] [top=30] [full] [time] [prof: and by function] [trace=<file's beginning>: one frame's calls, written out in order] [q=allwords: as three.js says it]
//
// How many words a frame says to the chip. In Safari on an iPhone every call of WebGL is written down and carried to another process, whatever is in it: this counts them, call by call and by what was being drawn,
// and how many said nothing new (the same number to the same place, the same picture in the same slot, a thing switched on that was on). The real page with its own clock (a sixtieth of a second a frame, so both
// copies fly the same), and the chip told to draw nothing: the counts do not care, and it takes a minute.
//   uni: numbers sent to shaders; tex: pictures put in slots; state: switches; draw: draws; shape: which lists of corners, and what is sent of them; aim: what is drawn into
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
const opt = Object.fromEntries(process.argv.slice(2).filter(a => /^\w+=/.test(a)).map(a => [a.slice(0, a.indexOf('=')), a.slice(a.indexOf('=') + 1)])), folders = process.argv.slice(2).filter(a => !/=/.test(a) && a !== 'full' && a !== 'time' && a !== 'prof'), FULL = process.argv.includes('full'), TIME = process.argv.includes('time') || process.argv.includes('prof'), PROF = process.argv.includes('prof');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.css': 'text/css', '.mp3': 'audio/mpeg' }, TOP = +(opt.top ?? 30), ONLY = (opt.only ?? 'air,seat,fight,field,deck,hall').split(',');
const serve = root => new Promise(done => { const s = http.createServer((q, r) => fs.readFile(path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)), (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': mime[path.extname(q.url.split('?')[0])] ?? 'application/octet-stream' }); r.end(e ? undefined : d); })).listen(0, () => done(s)); });
// in the page, before anything of its own: a clock of ours, frames when we say so, the names of the numbers in the shaders
const EARLY = time => {
  if (time) { for (const [k, v] of [['hidden', false], ['visibilityState', 'visible']]) Object.defineProperty(document, k, { get: () => v }); for (const e of ['visibilitychange', 'blur', 'pagehide']) for (const w of [window, document]) w.addEventListener(e, x => x.stopImmediatePropagation(), true); }      // (a page behind another goes on)
  let s = 7; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const real = performance.now.bind(performance), C = window.__clock = { now: 0, began: 0, on: false, frames: [], real }, raf = window.requestAnimationFrame.bind(window);
  performance.now = () => (C.on ? C.now + (C.began ? Math.min(real() - C.began, 50) : 0) : real()); window.requestAnimationFrame = f => { if (!C.on) return raf(f); C.frames.push(f); return 1e9 + C.frames.length; };
  C.take = () => { C.now = real(); C.on = true; const wait = setInterval(() => {}, 1e6); }; C.step = n => { for (let i = 0; i < n; i++) { C.now += 1000 / 60; C.began = real(); for (const f of C.frames.splice(0)) f(C.now); C.began = 0; } };
  const P = WebGL2RenderingContext.prototype, names = window.__names = new WeakMap(), was = P.getUniformLocation; P.getUniformLocation = function (p, n) { const l = was.call(this, p, n); if (l) names.set(l, n); return l; };
  // (every call of the chip goes by here, below whatever the game itself lays over the context: src/few-words.js)
  const M = window.__meter = { on: null, hush: false }, wrap = P2 => { for (const k of Object.getOwnPropertyNames(P2)) { let d = Object.getOwnPropertyDescriptor(P2, k); if (typeof d.value !== 'function' || k === 'constructor') continue; const f = d.value, draws = /^draw(El|Arr|Range)|multiDraw/.test(k); if (time && !draws) continue; P2[k] = function (...a) { M.on?.(k, a); return draws && M.hush ? undefined : f.apply(this, a); }; } }; wrap(P);
  const ext = P.getExtension, had = new WeakSet(); P.getExtension = function (n) { const e = ext.call(this, n); if (e && n === 'WEBGL_multi_draw') { const p = Object.getPrototypeOf(e); if (!had.has(p)) { had.add(p); wrap(p); } } return e; };
};
const COUNT = (n, trace) => {      // n frames, counted
  const G = window.__game, R = G.renderer, gl = R.getContext(), P = WebGL2RenderingContext.prototype, C = window.__clock, by = {}, of = {}, un = {}, who = {}; let label = 'between', total = 0, again = 0, on = false;
  const S = window.__state ??= { u: new WeakMap(), t: {}, s: {}, unit: 0, p: null };
  const kind = k => (/^uniform/.test(k) ? 'uni' : /Texture|Sampler|pixelStorei|texSub|texImage|texParam/.test(k) ? 'tex' : /^draw(El|Arr|Range)|multiDraw/.test(k) ? 'draw' : /vertexA|ertexAttrib|VertexArray|uffer(Sub)?Data|^bindBuffer/.test(k) ? 'shape' : /[Ff]ramebuffer|^clear$|clearBuffer|drawBuffers|enderbuffer/.test(k) ? 'aim' : 'state');
  const same = (a, b) => { if (a === b) return true; if (typeof a !== 'object' || typeof b !== 'object' || !a || !b || a.length === undefined || a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; }, keep = a => (a && typeof a === 'object' && a.length !== undefined && typeof a !== 'string' ? Array.from(a) : a);
  const told = (k, a) => {      // was it said before?
    if (k === 'activeTexture') { const o = S.unit === a[0]; S.unit = a[0]; return o; }
    if (k === 'bindTexture') { const w = S.unit + ':' + a[0], o = S.t[w] === a[1]; S.t[w] = a[1]; return o; }
    if (/^uniform/.test(k) && a[0]) { const v = a.slice(1).map(keep), o = S.u.get(a[0]); S.u.set(a[0], v); return !!o && o.length === v.length && v.every((x, i) => same(Math.fround === 0 ? x : x, o[i])); }
    if (k === 'enable' || k === 'disable') { const w = k === 'enable', o = S.s['cap' + a[0]] === w; S.s['cap' + a[0]] = w; return o; }
    if (/^(useProgram|bindVertexArray|depthMask|depthFunc|colorMask|blendFunc|blendFuncSeparate|blendEquation|blendEquationSeparate|cullFace|frontFace|viewport|scissor|clearColor|clearDepth|clearStencil|stencilMask|stencilFunc|stencilOp|polygonOffset|lineWidth)$/.test(k)) { const w = k.replace('Separate', ''), o = S.s[w] && same(S.s[w], a.map(keep)); S.s[w] = a.map(keep); return !!o; }
    if (k === 'pixelStorei' || k === 'bindBuffer' || k === 'bindFramebuffer') { const o = S.s[k + a[0]] === a[1]; S.s[k + a[0]] = a[1]; if (k === 'bindFramebuffer') { S.s.vp = null; } return o; }
    return false;
  };
  const M = window.__meter; M.on = (k, a) => {
    const o = told(k, a); if (on) { total++; const q = kind(k), b = by[k] ??= [0, 0], w = of[label] ??= { n: 0, a: 0, k: {} }; b[0]++; w.n++; w.k[q] = (w.k[q] ?? 0) + 1; if (o) { again++; b[1]++; w.a++; } if (q === 'uni') { const m = window.__names.get(a[0]) ?? '?', x = un[m] ??= [0, 0]; x[0]++; if (o) x[1]++; }
      if (R.__trace) R.__trace.push(label + ' : ' + k + ' ' + (q === 'uni' ? window.__names.get(a[0]) + ' ' : '') + a.slice(q === 'uni' ? 1 : 0).map(x => (typeof x === 'object' && x ? (x.byteLength ? x.constructor.name + x.length : x.constructor.name.replace('WebGL', '') + '#' + (x.__n ??= window.__many = (window.__many ?? 0) + 1)) : String(x).slice(0, 9))).join(' ')); } };
  M.hush = true;
  const real = R.renderBufferDirect; R.renderBufferDirect = function (cam, scene, geo, mat, obj, group) { let p = obj, up = []; for (let i = 0; p && i < 4; i++, p = p.parent) if (p.name) up.push(p.name); label = `${mat.isMeshDepthMaterial ? 'shadow ' : ''}${up.slice(0, 2).join('<') || obj.type}|${mat.name || mat.type}`; real.call(this, cam, scene, geo, mat, obj, group); label = 'after ' + label; };
  const sr = R.setRenderTarget; R.setRenderTarget = function (...a) { label = 'target'; return sr.apply(this, a); };
  try { C.step(4); on = true; C.step(n); on = false; if (trace) { R.__trace = []; on = true; C.step(1); on = false; } } finally { delete R.renderBufferDirect; if (R.renderBufferDirect !== real) R.renderBufferDirect = real; R.setRenderTarget = sr; M.on = null; M.hush = false; }
  const T = R.__trace; delete R.__trace; return { trace: T, err: gl.getError(), total: total / n, again: again / n, by, of, un, tris: R.info.render.triangles };
};
const go = async (page, n) => { for (let i = 0; i < n; i += 60) { await page.evaluate(k => { window.__meter.hush = true; try { window.__clock.step(k); } finally { window.__meter.hush = false; } }, Math.min(60, n - i)); await new Promise(r => setTimeout(r, 5)); } };
let said = 0; const js = (page, f, ...a) => page.evaluate(f, ...a), t0 = Date.now(), secs = () => ((Date.now() - t0) / 1000).toFixed(0) + ' s', all = {};
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, protocolTimeout: 200000, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--disable-dev-shm-usage'] });
const VIEWS = {
  air: async p => { await js(p, () => { const G = window.__game; localStorage.setItem('sft-takeoff', '1'); G.begin({ mode: 'free' }); }); await go(p, 30); await js(p, () => window.__game.takeoff?.skip?.()); await go(p, 360); return 60; },
  seat: async p => { await js(p, () => { window.__game.rig.mode = 'cockpit'; }); await go(p, 120); return 60; },
  fight: async p => { await js(p, () => { const G = window.__game; G.rig.mode = 'chase'; G.combat.spawnFriends?.(2, {}); }); await go(p, 60); await js(p, () => { const c = window.__game.combat; c.fireMissile(); c.fireSpecial?.(); }); await go(p, 30); await js(p, () => { const c = window.__game.combat, e = c.enemies.find(e => e.alive && !e.ship && !e.site); if (e) c._hitEnemy(e, 99999); c.fireMissile(); }); await go(p, 40); return 120; },
  field: async p => { await js(p, () => { const G = window.__game; G.end?.(); }); await go(p, 240); await js(p, () => { const G = window.__game; G.begin({ mode: 'free' }); }); await go(p, 200); return 60; },
  deck: async p => { await js(p, () => { window.__game.end?.(); }); await go(p, 240); await js(p, () => { const b = document.querySelector('[data-takeoff="2"]'); if (b) b.click(); window.__game.begin({ mode: 'free' }); }); await go(p, 200); return 60; },
  hall: async p => { await js(p, async () => { const G = window.__game; G.end?.(); document.querySelector('[data-takeoff="1"]')?.click(); await G.hangar.works.fetchHall(); }); await go(p, 240); await js(p, () => window.__game.menus.pick({ name: 'Cold morning', say: 'x', launch: 'Launch', go() {}, back() {} })); await go(p, 300); return 48; },
};
const pages = [];
for (const folder of folders) {
  const [dir, asks] = folder.split('?'), root = path.resolve(dir), tag = path.basename(root) + (asks ? ' ' + asks : ''), server = await serve(root), page = await browser.newPage(); all[tag] = {};
  await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 1 }); await page.evaluateOnNewDocument(EARLY, TIME); page.on('console', m => { if (/one list|THREE|shader|INVALID|GL_/i.test(m.text()) && said++ < 6) console.log(tag, m.type(), m.text().slice(0, 1500)); }); page.on('pageerror', e => console.log(tag, 'page error', String(e).slice(0, 300)));
  await page.setRequestInterception(true); page.on('request', r => (/^(http:\/\/localhost|data:|blob:)/.test(r.url()) ? r.continue() : r.abort()));
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&gov=0${opt.q ? '&' + opt.q : ''}${asks ? '&' + asks : ''}`, { waitUntil: 'load' }); await page.bringToFront(); await page.waitForFunction('document.body.classList.contains("ready") && window.__game?.landing', { timeout: 200000, polling: 200 });
  await js(page, () => window.__clock.take()); await new Promise(r => setTimeout(r, 600)); console.log(tag, 'ready', secs());
  for (let i = 0; i < 24; i++) { await go(page, 120); if (await js(page, () => window.__game.warm && window.__game.skiesAsked && !window.__game.ahead?.jobs?.length)) break; } await go(page, 240); console.log(tag, 'all made', secs(), await js(page, () => { const w = window.__game.words; return w ? JSON.stringify({ slots: w.slots, pictures: w.held(), list: w.list }) : 'as three.js says it'; }));
  if (TIME) { pages.push({ page, tag, server }); continue; }
  for (const [v, stage] of Object.entries(VIEWS)) {
    if (!ONLY.includes(v) && !(v === 'air' && ONLY.some(x => /seat|fight/.test(x)))) continue;
    try { const n = await stage(page), r = all[tag][v] = { ...await js(page, COUNT, n, !!opt.trace), n }, q = {}; for (const w of Object.values(r.of)) for (const [k, x] of Object.entries(w.k)) q[k] = (q[k] ?? 0) + x / n;
      console.log(`${v.padEnd(5)} ${tag}: ${r.total.toFixed(0)} calls a frame, ${r.again.toFixed(0)} of them said nothing new;  ${Object.entries(q).sort((a, b) => b[1] - a[1]).map(([k, x]) => `${k} ${x.toFixed(0)}`).join(', ')}  (${secs()})`);
      if (r.err) console.log('  THE CHIP COMPLAINS: ' + r.err); if (opt.trace) fs.writeFileSync(`${opt.trace}-${tag}-${v}.txt`, r.trace.join('\n'));
      if (FULL) {
        const show = (o, f, m = TOP) => Object.entries(o).sort((a, b) => f(b[1]) - f(a[1])).slice(0, m);
        console.log('  call by call (again): ' + show(r.by, x => x[0]).map(([k, x]) => `${k} ${(x[0] / n).toFixed(1)} (${(x[1] / n).toFixed(1)})`).join(', '));
        console.log('  numbers: ' + show(r.un, x => x[0], 60).map(([k, x]) => `${k} ${(x[0] / n).toFixed(1)} (${(x[1] / n).toFixed(1)})`).join(', '));
        console.log('  by what is drawn:\n' + show(r.of, x => x.n, 60).map(([k, x]) => `    ${(x.n / n).toFixed(1).padStart(6)} (${(x.a / n).toFixed(1)})  ${k}  ${Object.entries(x.k).sort((a, b) => b[1] - a[1]).map(([q, z]) => `${q} ${(z / n).toFixed(1)}`).join(' ')}`).join('\n'));
      } } catch (e) { console.log(v, tag, 'FAIL', String(e).slice(0, 400)); }
  }
  await page.close(); server.close();
}
// `time`: what the page's own script takes for a frame with the chip told to draw nothing, the copies turn about (lots of thirty frames; the least lot, and the middle one)
if (TIME) for (const [v, stage] of Object.entries(VIEWS)) {
  if (!ONLY.includes(v) && !(v === 'air' && ONLY.some(x => /seat|fight/.test(x)))) continue; const got = {};
  for (const { page } of pages) { await page.bringToFront(); await stage(page); }
  for (let r = 0; r < 7; r++) for (const { page, tag } of pages) { await page.bringToFront(); (got[tag] ??= []).push(...await page.evaluate(() => { const C = window.__clock, M = window.__meter, o = []; M.hush = true; try { for (let k = 0; k < 4; k++) { const a = C.real(); C.step(30); o.push((C.real() - a) / 30); } } finally { M.hush = false; } return o; })); }
  console.log(v.padEnd(5), Object.entries(got).map(([t, l]) => { l.sort((a, b) => a - b); return `${t}: ${l[0].toFixed(2)} ms at least, ${l[l.length >> 1].toFixed(2)} in the middle`; }).join('; '), `(${secs()})`);
  if (PROF) for (const { page, tag } of pages) {
    await page.bringToFront(); const c = await page.createCDPSession(); await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', { interval: 150 }); await c.send('Profiler.start'); await page.evaluate(() => { const M = window.__meter; M.hush = true; try { window.__clock.step(400); } finally { M.hush = false; } });
    const { profile: q } = await c.send('Profiler.stop'), by = new Map(q.nodes.map(n => [n.id, n])), self = new Map(); q.samples.forEach((id, i) => { const n = by.get(id).callFrame, k = `${n.functionName || '(nameless)'} ${n.url.split('/').pop().split('?')[0]}:${n.lineNumber + 1}`; self.set(k, (self.get(k) ?? 0) + (q.timeDeltas[i + 1] ?? 0) / 1000); });
    console.log(`  ${tag}, us a frame: ` + [...self].sort((a, b) => b[1] - a[1]).slice(0, TOP).map(([k, v]) => `${k} ${(v / 400 * 1000).toFixed(0)}`).join(', ')); await c.detach();
  }
}
await browser.close(); process.exit(0);
