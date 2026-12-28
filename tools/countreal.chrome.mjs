// What each point of the real page's picture costs: the game itself, in the browser, with counting written into every shader that draws into the main picture (tools/glslcount.mjs), so with everything in
// it that tools/pixelcost.mjs has not: the player's aircraft, the cockpit, a real fight's smoke and fire. Two loads of the page a copy: the first gathers the shaders, the second runs them counting.
//   /home/claude/run/shot.sh 290 node tools/countreal.chrome.mjs <folder> [<folder> ...] [only=seat,noon,fight,burst,after,behind,down] [q=<address words>]
//   ... <folder> only=behind hot=skin [n=60]      where in that kind's shader it goes: its statements by what they cost over all the points it covers (a look counted as 30 sums)
// For each view: what is solid, by kind (share of the picture, sums and looks a point it covers: only what is seen counts, as on a phone's chip); and what is seen through (smoke, fire, glass): how many
// times it is painted over a point, and its sums and looks spread over the whole picture. The clouds, the glow and the last pass are not in it.
import puppeteer from 'puppeteer-core'; import http from 'http'; import fs from 'fs'; import path from 'path'; import crypto from 'crypto'; import { spawnSync } from 'child_process';
import { counted, preprocess } from './glslcount.mjs';
const opt = Object.fromEntries(process.argv.slice(2).filter(a => /^\w+=/.test(a)).map(a => [a.slice(0, a.indexOf('=')), a.slice(a.indexOf('=') + 1)])), folders = process.argv.slice(2).filter(a => !/^\w+=/.test(a));
const foes = [[-300, 40, 900, 10], [250, 90, 1200, 170], [-60, -40, 1500, 90], [500, 200, 1800, -60], [-700, 60, 1700, 30], [90, 260, 2200, 200], [-240, 160, 2600, 120], [380, -90, 700, -20]];
const VIEWS = {
  seat: ['noon', { cam: 'cockpit', pos: [25600, 1500, 38400] }], down: ['noon', { cam: 'cockpit', pos: [25600, 1500, 38400], lookYaw: 30, lookPitch: -28 }], duskseat: ['dusk', { cam: 'cockpit', pos: [25600, 1500, 38400], hdg: 60 }],
  noon: ['noon', { cam: 'chase', pos: [25600, 1500, 38400] }], behind: ['noon', { cam: 'orbit', orbit: 2.4, dist: 14, height: 5, pos: [25600, 1500, 38400] }],
  low: ['noon', { cam: 'orbit', orbit: 2.4, dist: 14, height: 5, pos: [25600, 300, 38400] }],
  fight: ['noon', { cam: 'chase', pos: [25600, 1500, 38400], enemies: foes, advance: true, skip: 420, frames: 1, pilot: 'noflare', incoming: [300, 60, 1500, -1], explode: [40, 20, 260], explodeAt: 400, boostIn: 1 }],
  burst: ['noon', { cam: 'chase', pos: [25600, 1500, 38400], advance: true, skip: 100, frames: 1, explode: [6, 3, 45], explodeAt: 80 }], after: ['noon', { cam: 'chase', pos: [25600, 1500, 38400], enemies: foes, advance: true, skip: 500, frames: 1, pilot: 'noflare', explode: [6, 3, 220], explodeAt: 380 }],      // (a burst right ahead, a third of a second old; and what is left of one after two)
};
const want = (opt.only ?? 'seat,down,duskseat,behind,fight').split(',').filter(k => VIEWS[k]);
const lists = {};
function counting(text, own, hot = null) {          // (own: the kind's number, for what is solid; 0: seen through, one layer more on whatever is there)
  const { heads, text: t } = preprocess(text), r = counted(t, { cost: (s, l, d, i) => `_c += vec3(${s}.0, ${l + d}.0, 0.0);${hot ? ` _h += ${s + 30 * (l + d)}.0 * vec4(equal(uSel, ivec4(${i})));` : ''}` }); if (hot) (lists[hot] ??= []).push(r.list); let s = r.text;
  s = s.replace(/^(layout[^;{]*?)?\bout ((?:highp|mediump|lowp) )?(vec4|vec3|float) (\w+) ;$/gm, (l, lay, _, ty, name) => `${ty} ${name} ;`).replace(/\bvoid main \( (?:void )?\)/, 'void _main()');
  return `${heads.join('\n')}\nprecision highp float; precision highp int; precision highp sampler3D; precision highp sampler2DShadow;\nlayout(location = 0) out highp vec4 _out; highp vec3 _c;${hot ? ' highp vec4 _h; uniform ivec4 uSel;' : ''}\n${s}\nvoid main() { _c = vec3(0.0); ${hot ? '_h = vec4(0.0); ' : ''}_main(); _out = ${hot ? 'uSel.x >= 0 ? _h : ' : ''}vec4(_c.xy, ${own ? own + '.0' : '0.0'}, 1.0); }\n`;
}
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.css': 'text/css' }, HOOK = 'window.__draw = draw; window.__jet = jet; window.__ready = true;';
const serve = root => new Promise(done => { const s = http.createServer((q, res) => { const f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } if (f.endsWith('src/main.js')) d = String(d).replace('window.__ready = true;', HOOK); res.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); res.end(d); }); }).listen(0, () => done(s)); });
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage'], protocolTimeout: 240000 });
// (in the page, before anything: each shader keeps its text; in the second load its counting twin is put in its place)
const EARLY = twins => {
  let s = 7; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; const P = WebGL2RenderingContext.prototype, src = P.shaderSource; window.__twins = twins;
  P.shaderSource = function (sh, t) { sh.__text = t; const w = twins?.[t.length + ':' + t.slice(-160)]?.find(x => x.from === t); return src.call(this, sh, w ? w.to : t); };
};
async function load(root, port, twins) {
  const page = await browser.newPage(); await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 1 }); await page.evaluateOnNewDocument(EARLY, twins); await page.setRequestInterception(true);
  page.on('request', r => (/^(http:\/\/localhost|data:|blob:)/.test(r.url()) ? r.continue() : r.abort())); page.on('pageerror', e => console.log('page error', String(e).slice(0, 300)));
  if (twins) page.on('console', m => { if (m.type() === 'error' && !/404|Failed to load/.test(m.text())) console.log('[console]', m.text().slice(0, 500)); });
  await page.goto(`http://localhost:${port}/index.html?nosw=1&still=1&gov=0&clouds=0${opt.q ? '&' + opt.q : ''}`, { waitUntil: 'load' }); await page.waitForFunction('window.__ready === true', { timeout: 200000, polling: 200 }); await page.bringToFront(); return page;
}
const STAGE = (sky, o, count, hot = null) => {
  const F = window.__flight, R = F.renderer, gl = R.getContext(), S = F.game.scenery, real = R.renderBufferDirect; if (window.__sky !== sky) { S.setSky(sky); window.__sky = sky; }
  const label = (mat, obj) => { let p = obj, n = ''; for (let i = 0; p && i < 4 && !n; i++, p = p.parent) n = p.name || ''; return (mat.name || n || mat.type) + (mat.isMeshStandardMaterial && !mat.name && !n ? ' ' + (mat.userData.near ? 'cockpit' : 'lit') : ''); };
  { let s = 7; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; }      // (the same dice for every copy: a burst lies otherwise each time)
  F.still({ w: 844, h: 390, ...o }); window.__draw(); const got = [], thin = m => m.transparent === true || (m.blending !== 1 && m.blending !== 0), main = () => { const t = R.getRenderTarget(); return t && t.width === 844 && t.height === 390 && !t.texture.name; };
  if (!count) {
    R.renderBufferDirect = function (cam, sc, geo, mat, obj, g) { real.call(this, cam, sc, geo, mat, obj, g); if (!main() || mat.isMeshDepthMaterial) return; const p = R.properties.get(mat).currentProgram, t = p?.fragmentShader?.__text; if (t) got.push([label(mat, obj), thin(mat) ? 1 : 0, t]); };
    try { window.__draw(); } finally { R.renderBufferDirect = real; } return got;
  }
  // twice: what is solid, by itself; and only what is seen through, laid over nothing, hidden where something solid stands before it
  const P = {}, draws = ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']; let mode = 0, see = false, on = false, sel = null;
  const put = draws.map(n => { const f = gl[n]; return () => { P[n] = f; gl[n] = (...a) => { if (!on) return f.apply(gl, a); if (mode === 0 && see) return; if (mode === 1 && !see) { gl.colorMask(false, false, false, false); f.apply(gl, a); gl.colorMask(true, true, true, true); return; }
    if (see) { const s = ['BLEND_SRC_RGB', 'BLEND_DST_RGB', 'BLEND_SRC_ALPHA', 'BLEND_DST_ALPHA'].map(k => gl.getParameter(gl[k])), e = [gl.getParameter(gl.BLEND_EQUATION_RGB), gl.getParameter(gl.BLEND_EQUATION_ALPHA)], had = gl.isEnabled(gl.BLEND); gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE); f.apply(gl, a); gl.blendFuncSeparate(...s); gl.blendEquationSeparate(...e); if (!had) gl.disable(gl.BLEND); return; }
    const had = gl.isEnabled(gl.BLEND); if (had) gl.disable(gl.BLEND); if (sel) { const p = gl.getParameter(gl.CURRENT_PROGRAM), at = gl.getUniformLocation(p, 'uSel'); if (at) gl.uniform4i(at, ...sel); else return; } f.apply(gl, a); if (had) gl.enable(gl.BLEND); }; }; }); for (const f of put) f();
  let rt = null; R.renderBufferDirect = function (cam, sc, geo, mat, obj, g) { on = main() && !mat.isMeshDepthMaterial; if (on) rt = R.getRenderTarget(); see = thin(mat); real.call(this, cam, sc, geo, mat, obj, g); on = false; };
  const out = []; try { for (mode = 0; mode < 2; mode++) { const cc = gl.clearColor.bind(gl); gl.clearColor = () => cc(0, 0, 0, 0); window.__draw(); delete gl.clearColor; R.setRenderTarget(rt); const a = new Float32Array(844 * 390 * 4); gl.readPixels(0, 0, 844, 390, gl.RGBA, gl.FLOAT, a); out.push(a); } } finally { for (const n of draws) delete gl[n]; R.renderBufferDirect = real; }
  const by = {}, n = 844 * 390; for (let i = 0; i < n; i++) { const k = Math.round(out[0][i * 4 + 2]), b = by[k] ??= [0, 0, 0]; b[0]++; b[1] += out[0][i * 4]; b[2] += out[0][i * 4 + 1]; }
  if (hot) {          // (four statements a drawing: a uniform says which)
    const res = []; let some = 0; for (let i = 0; i < n; i++) if (hot.own.includes(Math.round(out[0][i * 4 + 2]))) some++;
    R.renderBufferDirect = function (cam, sc, geo, mat, obj, g) { on = main() && !mat.isMeshDepthMaterial; if (on) rt = R.getRenderTarget(); see = thin(mat); real.call(this, cam, sc, geo, mat, obj, g); on = false; };
    for (const f of put) f(); mode = 0; const a = new Float32Array(n * 4), cc = gl.clearColor.bind(gl); gl.clearColor = () => cc(0, 0, 0, 0);
    for (let i = 0; i < hot.many; i += 4) { sel = [0, 1, 2, 3].map(k => hot.order[i + k] ?? 99999); window.__draw(); R.setRenderTarget(rt); gl.readPixels(0, 0, 844, 390, gl.RGBA, gl.FLOAT, a); const t = [0, 0, 0, 0]; for (let q = 0; q < n * 4; q++) t[q & 3] += a[q]; res.push(...t.map(x => x / some)); }
    delete gl.clearColor; for (const g of draws) delete gl[g]; R.renderBufferDirect = real; return { some: some / n, res };
  }
  let s = 0, l = 0, w = 0, most = 0; for (let i = 0; i < n; i++) { s += out[1][i * 4]; l += out[1][i * 4 + 1]; w += out[1][i * 4 + 3]; most = Math.max(most, out[1][i * 4 + 3]); }
  return { by, thin: [s / n, l / n, w / n, most], n };
};
const T0 = Date.now();
for (const folder of folders) {
  const root = path.resolve(folder), server = await serve(root), port = server.address().port, t0 = Date.now(); let page = await load(root, port, null); const kinds = ['nothing'], twins = {}, seen = new Set();
  for (const v of want) for (const [name, thin, t] of await page.evaluate(STAGE, ...VIEWS[v], false)) {
    if (seen.has(t)) continue; seen.add(t); let own = 0; if (!thin) { own = kinds.indexOf(name); if (own < 0) own = kinds.push(name) - 1; }
    try { (twins[t.length + ':' + t.slice(-160)] ??= []).push({ from: t, to: counting(t, own, opt.hot && name.includes(opt.hot) && !thin ? name : null) }); } catch (e) { console.log('not counted:', name, e.message.slice(0, 200)); }
  }
  await page.close(); page = await load(root, port, twins); console.log(`\n${path.basename(root)}: ${seen.size} shaders, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  if (opt.hot) for (const v of want) for (const [name, all] of Object.entries(lists)) {
    const list = all[0], order = list.map((l, i) => [l.sums + 30 * l.looks, i]).sort((a, b) => b[0] - a[0]).map(x => x[1]).slice(0, +(opt.many ?? 160)), res = []; let some = 0;
    for (let i = 0; i < order.length && Date.now() - T0 < 235000; i += 24) { const r = await page.evaluate(STAGE, ...VIEWS[v], true, { own: [kinds.indexOf(name)], order: order.slice(i, i + 24), many: 24 }); some = r.some; res.push(...r.res); }
    console.log(`${name} in ${v} (${some.toFixed(3)} of the picture; ${all.length} shaders of it, the first is told): its dearest statements, a point it covers (of the ${res.length} dearest by their text)`);
    for (const [c, i] of res.map((c, k) => [c, order[k]]).filter(x => list[x[1]]).sort((a, b) => b[0] - a[0]).slice(0, +(opt.n ?? 60))) console.log(`${c.toFixed(1).padStart(7)} of ${String(list[i].sums).padStart(4)} sums ${list[i].looks} looks  ${list[i].in}: ${list[i].text.slice(0, 210)}`);
  }
  for (const v of opt.hot ? [] : want) {
    const r = await page.evaluate(STAGE, ...VIEWS[v], true); let S = 0, L = 0; const rows = Object.entries(r.by).map(([k, [n, s, l]]) => { S += s / r.n; L += l / r.n; return [kinds[k] ?? k, n / r.n, s / n, l / n, s / r.n]; }).sort((a, b) => b[4] - a[4]);
    console.log(`${v}: solid ${S.toFixed(0)} sums ${L.toFixed(2)} looks a point of the picture; seen through ${r.thin[0].toFixed(0)} sums ${r.thin[1].toFixed(2)} looks, painted ${r.thin[2].toFixed(2)} times over (most ${r.thin[3].toFixed(0)})`);
    for (const [k, share, s, l, all] of rows.slice(0, 7)) if (all > 3) console.log(`    ${k.padEnd(26)} ${share.toFixed(3)} of it, ${s.toFixed(0).padStart(5)} sums ${l.toFixed(1).padStart(5)} looks a point: ${all.toFixed(0)}`);
  }
  await page.close(); server.close();
}
await browser.close(); process.exit(0);
