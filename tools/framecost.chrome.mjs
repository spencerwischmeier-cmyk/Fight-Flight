// framecost.chrome.mjs <folder> [<folder> ...] [out=<folder for pictures>] [only=<view,view>] [lean] [q=<address words>] [plane=<aircraft's id>]
//
// What one frame costs, in copies of the game laid side by side: five staged views (noon from behind, dusk low over the sea, a storm, from the
// seat, a fight with smoke), each drawn several times in software. Prints for every view and copy the middle time of a whole draw, the
// draw calls and triangles, and then, kind by kind, what each thing drawn took by itself (the drawing is waited for after each call).
// Software drawing takes time for every point worked out and every look at a picture, much as a phone's chip does, so the shares are
// worth reading; the milliseconds are not a phone's. `lean`: is the picture the same with the small picture beside the shadows?
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
const opt = Object.fromEntries(process.argv.slice(2).filter(a => /^(out|only|q|plane)=/.test(a)).map(a => [a.slice(0, a.indexOf('=')), a.slice(a.indexOf('=') + 1)]));
const folders = process.argv.slice(2).filter(a => !/^(out|only|q|plane)=/.test(a) && a !== 'lean'), lean = process.argv.includes('lean');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.css': 'text/css' };
const HOOK = "window.__draw = draw; window.__small = typeof shadowPicture === 'function' ? shadowPicture : null; window.__jet = jet; window.__ready = true;";
const serve = root => new Promise(done => {
  const s = http.createServer((req, res) => {
    const f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    fs.readFile(f, (e, d) => {
      if (e) { res.writeHead(404); res.end(); return; }
      if (f.endsWith('src/main.js')) d = String(d).replace('window.__ready = true;', HOOK);      // (the drawing itself, without the staging round it)
      res.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); res.end(d);
    });
  }).listen(0, () => done(s));
});
const foes = [[-300, 40, 900, 10], [250, 90, 1200, 170], [-60, -40, 1500, 90], [500, 200, 1800, -60], [-700, 60, 1700, 30], [90, 260, 2200, 200], [-240, 160, 2600, 120], [380, -90, 700, -20]];
const VIEWS = {
  noon: ['noon', { cam: 'chase', pos: [25600, 1500, 38400] }],
  dusk: ['dusk', { cam: 'chase', pos: [25600, 45, 38400], boost: 1, speed: 330 }],
  storm: ['storm', { cam: 'chase', pos: [25600, 900, 38400] }],
  seat: ['noon', { cam: 'cockpit', pos: [25600, 1500, 38400] }],
  fight: ['noon', { cam: 'chase', pos: [25600, 1500, 38400], enemies: foes, advance: true, skip: 420, frames: 0, pilot: 'noflare', incoming: [300, 60, 1500, -1], explode: [40, 20, 260], explodeAt: 400, boostIn: 1 }],
  surfaces: ['noon', { cam: 'orbit', orbit: 2.6, dist: 14, height: -6, x: 1, y: 1, yaw: 1, brake: 1, gear: 1, damage: 80 }],      // (from below, every moving surface over, wheels down, and torn: is the picture the same?)
};
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage'], protocolTimeout: 240000 });
const all = {}, t0 = Date.now(), copies = [];
for (const folder of folders) {
  const root = path.resolve(folder), server = await serve(root), page = await browser.newPage(), tag = path.basename(root);
  await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { let s = 7; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; });
  await page.setRequestInterception(true);
  page.on('request', r => (/^(http:\/\/localhost|data:|blob:)/.test(r.url()) ? r.continue() : r.abort()));
  page.on('pageerror', e => console.log(tag, 'page error', String(e).slice(0, 300)));
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&still=1&gov=0${opt.q ? '&' + opt.q : ''}`, { waitUntil: 'load' });
  await page.waitForFunction('window.__ready === true', { timeout: 200000, polling: 200 });
  if (opt.plane) await page.evaluate(id => window.__jet.setAirframe(id), opt.plane);
  copies.push({ page, tag });
  console.log(tag, 'up after', ((Date.now() - t0) / 1000).toFixed(0), 's');
}
// (in the page) set the view up; draw it so many times, timed; draw it so many times with a wait after every call, kind by kind
const STAGE = (sky, o) => {
  const F = window.__flight, R = F.renderer, gl = R.getContext(), px = new Uint8Array(4), S = F.game.scenery;
  window.__wait ??= () => { const b = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, b); };
  if (window.__sky !== sky) { S.setSky(sky); window.__sky = sky; }
  F.still({ w: 844, h: 390, ...o });
  window.__draw(); window.__draw(); window.__wait();
  R.info.autoReset = false; R.info.reset(); window.__draw(); window.__wait();
  return { ms: [], by: {}, calls: R.info.render.calls, tris: R.info.render.triangles, programs: R.info.programs.length, textures: R.info.memory.textures, geometries: R.info.memory.geometries };
};
const TIME = n => { const t = []; for (let i = 0; i < n; i++) { const a = performance.now(); window.__draw(); window.__wait(); t.push(performance.now() - a); } return t; };
const KINDS = () => {
  const R = window.__flight.renderer, by = {}, real = R.renderBufferDirect, word = x => x.name || '', seen = {}; let pass = 0;
  const label = (geo, mat, obj) => {
    if (mat.type === 'RawShaderMaterial' && obj.name !== 'backdrop') return `pass ${String(++pass).padStart(2)}: ${['', 'clouds', 'clouds with the last ones'][pass] ?? 'glow and last'}`;
    let p = obj, up = []; for (let i = 0; p && i < 4; i++, p = p.parent) if (word(p)) up.push(word(p));
    return `${mat.isMeshDepthMaterial ? 'shadow ' : ''}${up.slice(0, 2).join('<') || obj.type}|${word(mat) || mat.type}${mat.transparent ? ' see-through' : ''}|${word(geo) || geo.type}|${((geo.index?.count ?? geo.attributes.position?.count ?? 0) / 3 * (obj.isInstancedMesh ? obj.count : geo.instanceCount !== Infinity && geo.instanceCount || 1)).toFixed(0)}`;
  };
  R.renderBufferDirect = function (cam, scene, geo, mat, obj, group) { const a = performance.now(); real.call(this, cam, scene, geo, mat, obj, group); window.__wait(); let k = label(geo, mat, obj); const c = seen[k] = (seen[k] ?? 0) + 1; if (c > 1) k += ' #' + c; by[k] = performance.now() - a; };
  try { window.__draw(); } finally { R.renderBufferDirect = real; }
  return by;
};
// what the page's own script takes for a drawn frame: the same frames with the chip told to draw nothing (the least of twelve lots of ten); and how
// much of that is working out where everything in the scene stands
const SCRIPT = () => {
  const R = window.__flight.renderer, gl = R.getContext(), names = ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced'], P = Object.getPrototypeOf(gl), S = window.__jet.scene, o = { ms: 1e9, place: 1e9, things: 0, shown: 0 };
  for (const n of names) gl[n] = () => {};
  try {
    for (let k = 0; k < 12; k++) { let a = performance.now(); for (let i = 0; i < 10; i++) window.__draw(); o.ms = Math.min(o.ms, (performance.now() - a) / 10); a = performance.now(); for (let i = 0; i < 10; i++) S.updateMatrixWorld(); o.place = Math.min(o.place, (performance.now() - a) / 10); }
  } finally { for (const n of names) delete gl[n]; }
  S.traverse(() => o.things++); S.traverseVisible(() => o.shown++);
  return o;
};
for (const [name, [sky, o]] of Object.entries(VIEWS)) {
  if (opt.only && !opt.only.split(',').includes(name)) continue;
  const R = all[name] = {};
  for (const { page, tag } of copies) R[tag] = await page.evaluate(STAGE, sky, o);
  // (turn about, and the least of several: other work on the machine only ever makes a time longer)
  for (let round = 0; round < 3; round++) for (const { page, tag } of copies) {
    R[tag].ms.push(...await page.evaluate(TIME, 3));
    for (const [k, v] of Object.entries(await page.evaluate(KINDS))) R[tag].by[k] = Math.min(R[tag].by[k] ?? 1e9, v);
  }
  for (const { page, tag } of copies) {
    const r = R[tag]; r.ms.sort((a, b) => a - b); const j = await page.evaluate(SCRIPT);
    // (the picture is read out of the page: a page behind another cannot be photographed)
    if (opt.out) { fs.mkdirSync(opt.out, { recursive: true }); fs.writeFileSync(path.join(opt.out, `${tag}-${name}.png`), Buffer.from((await page.evaluate(() => { window.__draw(); return document.querySelector('#view').toDataURL('image/png'); })).split(',')[1], 'base64')); }
    console.log(`${name.padEnd(6)} ${tag.padEnd(8)} least ${r.ms[0].toFixed(0)} ms, a quarter under ${r.ms[3].toFixed(0)}  sum of kinds ${Object.values(r.by).reduce((a, b) => a + b, 0).toFixed(0)}  ${r.calls} calls  ${(r.tris / 1000).toFixed(1)}k triangles  ${r.programs} shaders  ${r.textures} pictures  script ${j.ms.toFixed(2)} ms, ${j.place.toFixed(2)} of it placing ${j.things} things (${j.shown} shown)`);
  }
}
if (lean) for (const { page, tag } of copies) {
  const d = await page.evaluate(() => {
    if (!window.__small) return null;
    const F = window.__flight, gl = F.renderer.getContext(), S = window.__jet.sun.shadow, W = 844, H = 390, o = { w: W, h: H, cam: 'orbit', orbit: 2.4, dist: 15, height: 6, frames: 3 };
    F.game.scenery.setSky('noon');
    const shot = () => { F.still(o); const p = new Uint8Array(W * H * 4); F.still(o); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, p); return p; };
    const differ = (a, b) => { let worst = 0, sum = 0, n = 0; for (let i = 0; i < a.length; i++) { const e = Math.abs(a[i] - b[i]); if (e > worst) worst = e; if (e > 6) n++; sum += e; } return { worst, mean: +(sum / a.length).toFixed(4), over6: n }; };
    const a = shot(), a2 = shot();
    S.map.dispose(); S.map = window.__small(S.mapSize); const b = shot();
    S.map.dispose(); S.map = null; F.renderer.shadowMap.enabled = true; const c = shot();
    const sun = window.__jet.sun, was = sun.castShadow; sun.castShadow = false; const none = shot(); sun.castShadow = was;
    return { same_twice: differ(a, a2), small: differ(a, b), back: differ(a, c), no_shadow_at_all: differ(a, none), error: gl.getError() };
  });
  console.log(tag, 'shadows with the small picture beside them:', JSON.stringify(d));
}
const tags = folders.map(f => path.basename(path.resolve(f)));
for (const [name, r] of Object.entries(all)) {
  const at = Object.fromEntries(tags.map(t => [t, r[t]?.by ?? {}]));
  const keys = [...new Set(tags.flatMap(t => Object.keys(at[t])))].map(k => [k, Math.max(...tags.map(t => at[t][k] ?? 0))]).sort((a, b) => b[1] - a[1]);
  if (opt.out) fs.writeFileSync(path.join(opt.out, `${name}.txt`), keys.map(([k]) => tags.map(t => (at[t][k] ? at[t][k].toFixed(2).padStart(7) : ' '.repeat(7))).join(' | ') + '  ' + k).join('\n'));
}
console.log('took', ((Date.now() - t0) / 1000).toFixed(0), 's');
await browser.close(); process.exit(0);
