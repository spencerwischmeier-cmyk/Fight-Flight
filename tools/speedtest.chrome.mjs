// Where a frame goes. A fixed 20 s fight (friends, enemies, guns, missiles, afterburner; ten seconds from behind and
// ten from the cockpit) is flown by a scripted pilot at an even 60 frames a second, and Chrome's own profiler says
// what the script did; the graphics calls are counted; the sky's and clouds' shaders are drawn once more with a
// counter in them, so their cost is known as texture reads a pixel and not as a software renderer's time.
// usage: flock -w 300 /tmp/chrome.lock node tools/speedtest.chrome.mjs [name] ['&extra=query']   -> a table, and shots/speed-<name>.json
//   the table's numbers are for reading beside docs/SPEED.md; as a check (tools/check.sh quick speed) it fails when a
//   frame goes over the limits in LIMIT below.
//        ... node tools/speedtest.chrome.mjs stalls ['&extra=query']   -> the one-off stalls instead: for the first missile, explosion,
//   view, sky and aircraft of a session, the shaders built, the megabytes sent to the chip and the script's ms in its longest frame
// How it stays honest: the page's requestAnimationFrame is held by the test, which hands out one frame at a time with
// a made-up clock; during the profile the draw calls themselves are skipped (they are the graphics chip's work and
// here a processor would do them), so what is left is the script, as a phone would run it, on this machine.
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
const LIMIT = { script: 9, garbage: 140000, draws: 190 };      // ms a frame here, bytes a frame, draw calls: well above today's, to catch a slip
fs.mkdirSync('shots', { recursive: true });
const root = path.resolve(import.meta.dirname, '..'), threeDir = path.resolve(import.meta.dirname, '../node_modules/three/build');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  const f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  fs.readFile(f, (err, data) => { if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); res.end(data); });
});
await new Promise(r => server.listen(0, r));
const name = process.argv[2] ?? 'now', extra = process.argv[3] ?? '', T0 = Date.now();
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--hide-scrollbars'] });
const page = await browser.newPage();
await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
await page.setRequestInterception(true);
page.on('request', req => {
  const m = req.url().match(/cdn\.jsdelivr\.net\/npm\/three@[^/]+\/build\/(.+)$/);
  if (m) return req.respond({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(threeDir, m[1])) });
  req.continue();
});
let errors = 0;
page.on('pageerror', err => { errors++; console.log('[pageerror]', String(err).slice(0, 600)); });
page.on('console', msg => { if (msg.type() === 'error' && !/GPU stall|fallback to software|404/.test(msg.text())) { errors++; console.log('[console error]', msg.text().slice(0, 300)); } });

await page.evaluateOnNewDocument(() => {
  let seed = 7; Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };      // the same fight every time
  const real = window.requestAnimationFrame.bind(window), S = window.__S = { q: [], auto: true, now: 0, real };
  window.requestAnimationFrame = cb => { S.q.push(cb); return S.q.length; };
  S.step = ms => { S.now += ms; const q = S.q; S.q = []; for (const f of q) f(S.now); };
  (function pump() { if (S.auto) { S.now = performance.now(); S.step(0); real(pump); } })();
  // graphics calls: counted by name, with the bytes sent, and every texture's and target's size kept
  const P = WebGL2RenderingContext.prototype, G = window.__G = { n: {}, bytes: 0, tex: new Map(), rb: new Map(), kept: {}, draw: true, tris: 0 };
  const BPP = { 0x8058: 4, 0x8C43: 4, 0x881A: 8, 0x822F: 4, 0x8C3A: 4, 0x8229: 1, 0x822B: 2, 0x8814: 16, 0x81A6: 4, 0x81A5: 2, 0x8CAC: 4, 0x88F0: 4, 0x1908: 4, 0x8D48: 1, 0x822D: 2 };
  let unit = 0; const bound = new Map(); let rbound = null;
  for (const k of Object.getOwnPropertyNames(P)) {
    const d = Object.getOwnPropertyDescriptor(P, k);
    if (typeof d.value !== 'function') continue;
    const f = d.value; G.kept[k] = f;
    P[k] = function (...a) {
      G.n[k] = (G.n[k] ?? 0) + 1;
      if (k === 'activeTexture') unit = a[0];
      else if (k === 'bindTexture') bound.set(unit * 1e5 + (a[0] >= 0x8515 && a[0] <= 0x851A ? 0x8513 : a[0]), a[1]);
      else if (k === 'bindRenderbuffer') rbound = a[1];
      else if (k === 'texStorage2D' || k === 'texStorage3D') { const [t, lv, fmt, w, h, dd = 1] = a; let b = 0; for (let i = 0; i < lv; i++) b += Math.max(1, w >> i) * Math.max(1, h >> i) * (t === 0x806F ? Math.max(1, dd >> i) : dd); G.tex.set(bound.get(unit * 1e5 + t), { w, h, d: dd, lv, fmt, b: b * (BPP[fmt] ?? 4) * (t === 0x8513 ? 6 : 1) }); }
      else if (k === 'texImage2D' && a.length >= 9 && a[1] === 0) { const t = bound.get(unit * 1e5 + (a[0] >= 0x8515 && a[0] <= 0x851A ? 0x8513 : a[0])); if (t) G.tex.set(t, { w: a[3], h: a[4], d: 1, lv: 1, fmt: a[2], b: a[3] * a[4] * (BPP[a[2]] ?? 4) }); }
      else if (k === 'deleteTexture') G.tex.delete(a[0]);
      else if (k === 'renderbufferStorage') G.rb.set(rbound, { w: a[2], h: a[3], b: a[2] * a[3] * (BPP[a[1]] ?? 4) });
      else if (k === 'deleteRenderbuffer') G.rb.delete(a[0]);
      else if (k === 'bufferSubData' || k === 'bufferData') { const v = a[k === 'bufferData' ? 1 : 2]; G.bytes += typeof v === 'number' ? 0 : a[4] ? a[4] * (v.BYTES_PER_ELEMENT ?? 1) : v?.byteLength ?? 0; }
      else if (k === 'texSubImage2D' || k === 'texSubImage3D') { G.texSends = (G.texSends ?? 0) + 1; const w = k === 'texSubImage3D' ? [a[5], a[6]] : a.length >= 9 ? [a[4], a[5]] : [a[6]?.width ?? 0, a[6]?.height ?? 0]; G.texBytes = (G.texBytes ?? 0) + w[0] * w[1] * 4; }
      if (!G.draw && k.startsWith('draw') && k !== 'drawBuffers') { const n = k.startsWith('drawElements') ? a[1] : a[2]; G.tris += n / 3 * (k.endsWith('Instanced') ? a[k === 'drawElementsInstanced' ? 4 : 3] : 1); return undefined; }
      return f.apply(this, a);
    };
    P[k].own = true;
  }
  // put the real calls back, but for the draws, which do nothing: the profile is then of the script alone
  G.quiet = () => { for (const k in G.kept) P[k] = k.startsWith('draw') && k !== 'drawBuffers' ? function () {} : G.kept[k]; };
  G.loud = () => { for (const k in G.kept) P[k] = G.kept[k]; };
});
const STALLS = name === 'stalls', t0 = Date.now();
await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&shapes=1${STALLS ? '' : '&nowarm=1'}&takeoff=0&gov=0${extra}`, { waitUntil: 'load' });
await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 200000 });
console.log(`start-up to the title: ${((Date.now() - t0) / 1000).toFixed(1)} s here`);

// ---- the one-off stalls: what each first time costs. A shader built or a big picture sent in the middle of a flight is
// a long frame on a phone; how long, only a phone can say, but none built and none sent is none lost.
if (STALLS) {
  const c = await page.createCDPSession(); let prof = null;
  await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', { interval: 500 });
  await page.exposeFunction('__profile', async on => { if (on) await c.send('Profiler.start'); else prof = (await c.send('Profiler.stop')).profile; });
  const rows = await page.evaluate(async () => {
    const S = window.__S, G = window.__game, C = window.__G, rows = [];
    S.auto = false; C.draw = false;
    const run = async (what, n, first) => {
      C.n = {}; C.texBytes = C.bytes = 0; let worst = 0, all = 0;
      for (let i = 0; i < n; i++) { const t = performance.now(); if (!i) await first?.(); S.step(1000 / 60); const d = performance.now() - t; worst = Math.max(worst, d); all += d; await new Promise(r => S.real(r)); }
      rows.push([what, C.n.linkProgram ?? 0, +((C.texBytes + C.bytes) / 1048576).toFixed(2), +worst.toFixed(1), +(all / n).toFixed(1)]);
    };
    await run('the title, first 12 frames (the warm-up)', 13);
    await run('every sky asked for ahead', 90); let guard = 0; while (!G.skiesAsked && guard++ < 300) S.step(16.7);
    await run('flying begins', 6, () => G.begin({ mode: 'free' }));
    await run('half a second of flying', 30);
    await run('four enemies arrive', 12, () => G.combat.spawn(4, { bearing: 0, distance: 900 }));
    await run('the first missile', 30, () => { G.combat.lock = 1; G.combat.locked = true; G.combat.fireMissile(); });
    await run('the first flares', 20, () => G.combat.flare());
    await run('the first explosion', 40, () => G.combat.explode(G.flight.pos.clone().addScaledVector(G.flight.forward, 400), 1.3));
    await run('the cockpit view', 20, () => { G.rig.mode = 'cockpit'; });
    await run('back outside', 10, () => { G.rig.mode = 'chase'; });
    await run('two friends', 12, () => G.arsenal?.spawnFriends?.(2, { bearing: 20, distance: 300 }));
    await run('ships', 12, () => G.combat.spawnShips?.([{ kind: 'escort', x: G.flight.pos.x, z: G.flight.pos.z - 4000, heading: 0, speed: 10 }]));
    for (const k of (G.scenery?.skies ?? []).filter(k => k !== G.scenery.sky)) await run('the sky turns to ' + k, 8, () => G.scenery.setSky(k));
    await run('and back to dusk', 8, () => G.scenery.setSky('dusk'));
    await run('flying ends', 10, () => G.end());
    await run('the hangar opens', 60, () => G.hangar?.open?.({ tab: 'jets' }));
    await window.__profile?.(true);
    await run('another aircraft', 140, () => G.jet.setAirframe('bw52', 'grey'));
    await window.__profile?.(false);
    await run('and another', 140, () => G.jet.setAirframe('dl9', 'grey'));
    await run('the second one again', 60, () => G.jet.setAirframe('bw52', 'grey'));
    return rows;
  });
  console.log('shaders built, MB sent, longest frame of script and the usual one (ms here)');
  for (const r of rows) console.log(`${String(r[1]).padStart(4)} ${String(r[2]).padStart(8)} ${String(r[3]).padStart(8)} ${String(r[4]).padStart(7)}   ${r[0]}`);
  if (prof) {                                // a change of aircraft, by function, with all each one calls (ms in all)
    const n = new Map(prof.nodes.map(x => [x.id, x])), up = new Map(), sum = new Map(); for (const x of prof.nodes) for (const k of x.children ?? []) up.set(k, x.id);
    prof.samples.forEach((id, i) => { const seen = new Set(); for (let k = id; k; k = up.get(k)) { const f = n.get(k).callFrame, l = `${f.functionName || '(unnamed)'} ${f.url.split('/').pop()}:${f.lineNumber + 1}`; if (!seen.has(l)) { seen.add(l); sum.set(l, (sum.get(l) ?? 0) + prof.timeDeltas[i] / 1000); } } });
    console.log('another aircraft, ms in all by function:\n' + [...sum].filter(([l]) => /\.js:/.test(l)).sort((a, b) => b[1] - a[1]).slice(0, 26).map(([l, v]) => `${v.toFixed(0).padStart(6)} ${l}`).join('\n'));
  }
  console.log(`errors: ${errors}; took ${Math.round((Date.now() - T0) / 1000)} s`);
  await browser.close(); server.close(); process.exit(errors ? 1 : 0);
}

// the scripted pilot
await page.evaluate(() => {
  const S = window.__S, G = window.__game; S.auto = false; window.__G.draw = false;
  const inp = { ...G.controls.poll(0.016) }; for (const k in inp) inp[k] = typeof inp[k] === 'number' ? 0 : false;
  G.begin({ mode: 'free' });
  const C = G.combat, F = G.flight, P = C.player; let n = 0;
  G.controls.poll = () => {
    const t = C.target; n++;
    P.damage = Math.min(P.damage, 30); P.ammo = 60; P.flares = Math.max(P.flares, 1); P.invuln = 1;
    inp.x = inp.y = inp.boost = inp.brake = 0; inp.gun = false;
    if (t) {
      const v = t.pos.clone().sub(F.pos), d = v.length();
      const ex = Math.atan2(v.dot(F.right), v.dot(F.forward)), ey = Math.asin(Math.max(-1, Math.min(1, v.dot(F.up) / Math.max(d, 1))));
      inp.x = Math.max(-1, Math.min(1, ex * 3)); inp.y = Math.max(-1, Math.min(1, ey * 3));
      inp.boost = (n % 240) < 130 ? 1 : 0; inp.gun = (n % 90) < 30;
      if (C.locked && n % 40 === 0) C.fireMissile();
    }
    if (F.pos.y < 900 && F.forward.y < 0.1) { inp.y = F.up.y > 0 ? 1 : -1; inp.x = 0; }
    if (n % 300 === 299) C.flare();
    return inp;
  };
  G.arsenal?.spawnFriends?.(2, { bearing: 20, distance: 300 });
  // one frame of the game to each frame the browser draws, so that its layout and painting happen as they would
  S.fly = frames => new Promise(done => { const f = () => { S.step(1000 / 60); if (--frames > 0) S.real(f); else done(); }; S.real(f); });
});
const cdp = await page.createCDPSession();
await cdp.send('Performance.enable', { timeDomain: 'threadTicks' }); await cdp.send('Profiler.enable');
const metrics = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]));
const fly = n => page.evaluate(k => window.__S.fly(k), n);
await fly(150);                                           // (settle: the first enemies arrive, every shader is asked for)

// ---- counts, with every graphics call watched
const counts = async frames => page.evaluate(async k => { const G = window.__G; G.n = {}; G.bytes = G.tris = G.texSends = G.texBytes = 0; await window.__S.fly(k); const r = {}; for (const a in G.n) r[a] = +(G.n[a] / k).toFixed(1); const all = Object.values(G.n).reduce((x, y) => x + y, 0) / k;
  const top = Object.entries(r).sort((a, b) => b[1] - a[1]).slice(0, 14); return { all: Math.round(all), draws: +(Object.entries(r).filter(([n]) => n.startsWith('draw') && n !== 'drawBuffers').reduce((s, [, v]) => s + v, 0)).toFixed(1), tris: Math.round(G.tris / k), targets: r.bindFramebuffer ?? 0, sent: Math.round(G.bytes / k), texSends: +(G.texSends / k).toFixed(2), texBytes: Math.round(G.texBytes / k), top }; }, frames);
const out = { name };
out.countChase = await counts(120);
await page.evaluate(() => { window.__game.rig.mode = 'cockpit'; });
out.countSeat = await counts(120);
out.memory = await page.evaluate(() => { const G = window.__G, L = [...G.tex.values()].sort((a, b) => b.b - a.b), R = [...G.rb.values()], mb = v => +(v / 1048576).toFixed(1); return { textures: L.length, mb: mb(L.reduce((s, t) => s + t.b, 0)), biggest: L.slice(0, 16).map(t => `${t.w}x${t.h}${t.d > 1 ? 'x' + t.d : ''} ${mb(t.b)}`), renderbuffers: R.length, rbMb: mb(R.reduce((s, t) => s + t.b, 0)), programs: window.__game.renderer.info.programs.length, geometries: window.__game.renderer.info.memory.geometries, objects: (() => { let n = 0, v = 0; window.__game.jet.scene.traverse(() => n++); window.__game.jet.scene.traverseVisible(() => v++); return [n, v]; })() }; });
// materials three.js has to look up afresh in every frame (one worn both by a single thing and by a many-times thing)
out.fresh = await page.evaluate(async () => {
  const T = await import('three'), n = {}, put = [], P = T.Material.prototype, was = P.customProgramCacheKey;
  P.customProgramCacheKey = function () { const k = this.type + (this.name ? ' ' + this.name : ''); n[k] = (n[k] ?? 0) + 1; return was.call(this); };
  window.__game.jet.scene.traverse(o => { const m = o.material; if (m && Object.hasOwn(m, 'customProgramCacheKey') && !put.some(p => p[0] === m)) { const f = m.customProgramCacheKey, k = f.call(m); put.push([m, f]); m.customProgramCacheKey = () => { const q = k + ' ' + (m.name || o.name); n[q] = (n[q] ?? 0) + 1; return k; }; } });
  await window.__S.fly(60); const seat = { ...n }; for (const k in n) delete n[k];
  window.__game.rig.mode = 'chase'; await window.__S.fly(5); for (const k in n) delete n[k]; await window.__S.fly(60);
  P.customProgramCacheKey = was; for (const [m, f] of put) m.customProgramCacheKey = f;
  window.__game.rig.mode = 'cockpit';
  const per = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, +(v / 60).toFixed(1)]));
  return { cockpit: per(seat), behind: per(n) };
});
await page.evaluate(() => window.__G.quiet());

// ---- the script, by function
async function profile(frames) {
  const m0 = await metrics();
  await cdp.send('Profiler.setSamplingInterval', { interval: 250 });
  await cdp.send('Profiler.start'); await fly(frames); const { profile: p } = await cdp.send('Profiler.stop');
  const m1 = await metrics(), by = new Map(), node = new Map(p.nodes.map(n => [n.id, n])), dt = p.timeDeltas; let idle = 0, gc = 0;
  const self = new Map(); p.samples.forEach((id, i) => self.set(id, (self.get(id) ?? 0) + dt[i]));
  const parent = new Map(); for (const n of p.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
  const label = n => { const c = n.callFrame, f = c.url.split('/').pop(); return `${c.functionName || '(unnamed)'} ${f ? f.replace('.module', '') + ':' + (c.lineNumber + 1) : ''}`.trim(); };
  const total = new Map();
  for (const [id, us] of self) {
    const n = node.get(id), l = label(n);
    if (/^\((idle|program)\)/.test(l)) { idle += us; continue; }
    if (l.startsWith('(garbage')) gc += us;
    by.set(l, (by.get(l) ?? 0) + us);
    const seen = new Set(); for (let k = id; k; k = parent.get(k)) { const q = label(node.get(k)); if (!seen.has(q)) { seen.add(q); total.set(q, (total.get(q) ?? 0) + us); } }
  }
  const ms = v => +(v / 1000 / frames).toFixed(3), list = (m, n, ok = () => true) => [...m].filter(([l]) => ok(l)).sort((a, b) => b[1] - a[1]).slice(0, n).map(([l, v]) => [l, ms(v)]);
  return { cpu: +((m1.TaskDuration - m0.TaskDuration) * 1000 / frames).toFixed(2), script: ms([...by.values()].reduce((a, b) => a + b, 0)), gc: ms(gc), layouts: +((m1.LayoutCount - m0.LayoutCount) / frames).toFixed(2), styles: +((m1.RecalcStyleCount - m0.RecalcStyleCount) / frames).toFixed(2), layoutMs: +(((m1.LayoutDuration - m0.LayoutDuration) + (m1.RecalcStyleDuration - m0.RecalcStyleDuration)) * 1000 / frames).toFixed(3), self: list(by, 34), total: list(total, 40, l => /src|\.js:/.test(l) && !/^\(/.test(l)) };
}
out.seat = await profile(600);
await page.evaluate(() => { window.__game.rig.mode = 'chase'; });
await fly(10);
out.chase = await profile(600);

// ---- what is thrown away, by function
await cdp.send('HeapProfiler.enable');
const garbage = async frames => {
  await cdp.send('HeapProfiler.startSampling', { samplingInterval: 2048, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
  await fly(frames);
  const { profile: p } = await cdp.send('HeapProfiler.stopSampling'), by = new Map(); let all = 0;
  (function walk(n) { const c = n.callFrame, l = `${c.functionName || '(unnamed)'} ${c.url.split('/').pop().replace('.module', '')}:${c.lineNumber + 1}`; if (n.selfSize && !/^(evaluate|S\.fly|f :|f __)/.test(l)) { by.set(l, (by.get(l) ?? 0) + n.selfSize); all += n.selfSize; } for (const k of n.children) walk(k); })(p.head);
  return { bytes: Math.round(all / frames), by: [...by].sort((a, b) => b[1] - a[1]).slice(0, 22).map(([l, v]) => [l, Math.round(v / frames)]) };
};
out.garbage = await garbage(600);
await page.evaluate(() => { window.__game.rig.mode = 'cockpit'; }); await fly(5);
out.garbageSeat = await garbage(240);

// ---- the shaders that fill the picture: march steps and texture reads a pixel, counted by the shader itself
out.reads = await page.evaluate(async () => {
  window.__G.loud();
  const T = await import('/src/textures.js'), H = await import('/src/shaders.js'), THREE = await import('three'), G = window.__game, W = G.world, r = G.renderer;
  let src = (W.cloudPass.material.fragmentShader ?? H.CLOUDS_FRAG).replace('uniform sampler3D uShape, uDetail;', 'uniform sampler3D uShape, uDetail; float gI = 0.0, gR = 0.0;')
    .replace(/vec4 weatherAt\(vec2 xz\) \{/, 'vec4 weatherAt(vec2 xz) { gR += 1.0;').replace('vec4 n = textureLod(uShape', 'gR += 1.0; vec4 n = textureLod(uShape').replace('float hf = saturate((textureLod', 'gR += 1.0; float hf = saturate((textureLod')
    .replace('vec3 p = ro + rd * t;', 'gI += 1.0; vec3 p = ro + rd * t;').replace('fragColor = vec4(S, T);', 'fragColor = vec4(gI, gR, T, 1.0);');
  const pass = new T.Pass(src, W.cloudPass.material.uniforms); pass.material.defines = { ...W.cloudPass.material.defines };
  const w = 210, h = 97, rt = new THREE.WebGLRenderTarget(w, h, { count: 2, type: THREE.FloatType, format: THREE.RGBAFormat, depthBuffer: false }), px = new Float32Array(w * h * 4), res = {};
  const L = await import('/src/governor.js').then(m => m.LADDER, () => null), byStep = {};
  const cam = G.camera, F = G.flight, was = { x: 25600, z: 38400 };
  for (const [nm, y, pitch] of [['level, below the clouds', 900, 4], ['level, among the clouds', 2600, 0], ['above, looking down', 7000, -18], ['on the deck', 120, 2]]) {
    let I = 0, R = 0, top = 0, on = 0;
    for (const hdg of [0, 90, 180, 270]) {
      cam.position.set(was.x, y, was.z); cam.rotation.set(pitch * Math.PI / 180, hdg * Math.PI / 180, 0, 'YXZ'); W.setCamera(cam);
      pass.render(r, rt); r.readRenderTargetPixels(rt, 0, 0, w, h, px);
      for (let i = 0; i < px.length; i += 4) { I += px[i]; R += px[i + 1]; top = Math.max(top, px[i + 1]); if (px[i + 1] > 1) on++; }
    }
    const n = w * h * 4; res[nm] = { steps: +(I / n).toFixed(1), reads: +(R / n).toFixed(1), most: top, share: +(on / n).toFixed(2) };
  }
  if (L) for (const k of [2, 4, 7]) {      // the same count at three of the governor's steps, among the clouds and below them
    W.setCost(L[k]); byStep[k] = {};
    for (const [nm, y, pitch] of [['below', 900, 4], ['among', 2600, 0]]) {
      let R = 0;
      for (const hdg of [0, 90, 180, 270]) { cam.position.set(was.x, y, was.z); cam.rotation.set(pitch * Math.PI / 180, hdg * Math.PI / 180, 0, 'YXZ'); W.setCamera(cam); pass.render(r, rt); r.readRenderTargetPixels(rt, 0, 0, w, h, px); for (let i = 1; i < px.length; i += 4) R += px[i]; }
      byStep[k][nm] = +(R / (w * h * 4)).toFixed(1);
    }
  }
  r.setRenderTarget(null);
  return { byStep, best: res, defines: W.cloudPass.material.defines, cloud: [W.cloudRT.width, W.cloudRT.height], picture: [W.width, W.height], shadow: G.jet.sun.shadow.mapSize.x };
});
out.errors = errors; out.took = Math.round((Date.now() - T0) / 1000);
fs.writeFileSync(`shots/speed-${name}.json`, JSON.stringify(out, null, 1));
await browser.close(); server.close();

const p = (n, w = 8) => String(n).padStart(w), short = process.argv.includes('short');
for (const [nm, x] of [['behind', out.chase], ['cockpit', out.seat]]) {
  console.log(`\nSCRIPT, ${nm}: ${x.cpu} ms of this processor a frame (all the page's own work: script, layout, painting), of which script about ${(x.script / Math.max(x.script + x.layoutMs, x.cpu) * x.cpu).toFixed(2)}; by the wall clock, other programs' turns included, ${x.script}; layouts ${x.layouts}, style passes ${x.styles} a frame, ${x.layoutMs} ms`);
  if (!short) { console.log('  by function, its own time'); for (const [l, v] of x.self.slice(0, 26)) console.log(p(v), l); console.log('  with everything it calls'); for (const [l, v] of x.total.slice(0, 32)) console.log(p(v), l); }
}
for (const [nm, x] of [['behind', out.garbage], ['cockpit', out.garbageSeat]]) { console.log(`\nGARBAGE, ${nm}: ${x.bytes} bytes a frame`); if (!short) for (const [l, v] of x.by) console.log(p(v), l); }
for (const [nm, x] of [['behind', out.countChase], ['cockpit', out.countSeat]]) console.log(`\nGRAPHICS, ${nm}: ${x.draws} draws, ${x.tris} triangles, ${x.all} calls, ${x.targets} target changes; ${x.sent} bytes of shapes and ${x.texSends} pictures (${x.texBytes} bytes) sent a frame\n  ${x.top.map(([n, v]) => n + ' ' + v).join(', ')}`);
console.log('\nMATERIALS LOOKED UP AFRESH, times a frame', JSON.stringify(out.fresh));
console.log('\nMEMORY', JSON.stringify(out.memory));
console.log('\nCLOUD SHADER, reads a pixel', JSON.stringify(out.reads));
const bad = [];
if (Math.max(out.chase.cpu, out.seat.cpu) > LIMIT.script) bad.push(`script ${Math.max(out.chase.cpu, out.seat.cpu)} ms`);
if (Math.max(out.garbage.bytes, out.garbageSeat.bytes) > LIMIT.garbage) bad.push(`garbage ${Math.max(out.garbage.bytes, out.garbageSeat.bytes)} bytes`);
if (Math.max(out.countChase.draws, out.countSeat.draws) > LIMIT.draws) bad.push(`draws ${Math.max(out.countChase.draws, out.countSeat.draws)}`);
console.log(`${bad.length ? 'FAIL over the limit: ' + bad.join(', ') : 'speed: within the limits'}; errors: ${errors}; took ${out.took} s`);
process.exit(errors || bad.length ? 1 : 0);
