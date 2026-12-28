// What this machine's chip answers to the question a phone's is asked (askChip in src/textures.js): do forty layers thinner than half a step of a small float all arrive? In four bytes a point, and in eight, where they must.
//   shot.sh 100 node tools/askchip.chrome.mjs <copy of the game>
import puppeteer from 'puppeteer-core';
import http from 'http'; import fs from 'fs'; import path from 'path';
const root = path.resolve(process.argv[2]), mime = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.css': 'text/css', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
const s = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); r.end(d); }); });
await new Promise(d => s.listen(0, d));
const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage'] });
const p = await b.newPage(); p.on('console', m => console.log('page:', m.text())); p.on('pageerror', e => console.log('ERR', e.message));
await p.setRequestInterception(true); p.on('request', q => (q.url().endsWith('/blank.html') ? q.respond({ contentType: 'text/html', body: '<script type="importmap">{"imports":{"three":"./lib/three-0.187.0/three.module.js"}}</script>' }) : q.continue())); await p.goto(`http://localhost:${s.address().port}/blank.html`);
const out = await p.evaluate(async () => {
  const THREE = await import('three'), T = await import('./src/textures.js');
  const r = new THREE.WebGLRenderer({ antialias: false }); r.autoClear = false; r.outputColorSpace = THREE.LinearSRGBColorSpace;
  const gl = r.getContext(), dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const kept = {}; const store = { get: k => kept[k] ?? '', set: (k, v) => { kept[k] = v; } };
  const t0 = performance.now(), l = T.lightFormat(r, store), t1 = performance.now(), l2 = T.lightFormat(r, store);
  const eight = [T.askChip(r, { type: THREE.HalfFloatType, format: THREE.RGBAFormat }), T.askChip.got?.join(' ')], four = [T.askChip(r), T.askChip.got?.join(' ')];
  return { eight, four, card: dbg && gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL), l, again: l2, kept, ms: t1 - t0, err: gl.getError() };
});
console.log(JSON.stringify(out, null, 1));
await b.close(); s.close();
