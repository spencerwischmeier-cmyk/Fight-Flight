// A country on the real page: is the height the picture is drawn from the height the script says; going and coming with nothing left behind; no step too long. Through shot.sh:
//   /home/claude/run/shot.sh 280 node tools/areatest.chrome.mjs [desert]
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
const id = process.argv[2] ?? 'desert', root = path.resolve(import.meta.dirname, '..'), mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json' };
const server = http.createServer((q, r) => fs.readFile(path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(new URL(q.url, 'http://x').pathname)] ?? 'application/octet-stream' }); r.end(d); }));
await new Promise(r => server.listen(0, r)); let fails = 0; const check = (n, ok, more = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', n, more); };
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, protocolTimeout: 250000, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--disable-dev-shm-usage'] });
try {
  const page = await browser.newPage(), errors = []; await page.setViewport({ width: 640, height: 296, deviceScaleFactor: 1 });
  page.on('pageerror', e => errors.push(String(e).slice(0, 300))); page.on('console', m => { if (m.type() === 'error' && !/404|Failed to load/.test(m.text())) errors.push(m.text().slice(0, 600)); });
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&still=1&gov=0&q=best&rough=1`, { waitUntil: 'load' }); await page.waitForFunction('window.__ready === true', { timeout: 120000, polling: 300 });
  const first = await page.evaluate(async id => { const F = window.__flight, A = F.game.areas; window.__say = () => { const I = F.renderer.info.memory; return [I.geometries, I.textures]; }; window.__look = (x, y, z) => F.still({ w: 640, h: 296, pos: [x, y, z], hdg: -60, frames: 2 }); window.__look(33800, 330, 29500); const t = performance.now(); await A.go(id); return { ms: Math.round(performance.now() - t), steps: A.steps, asides: A.up.madeIn }; }, id);
  console.log(`     made in ${first.ms} ms (${first.asides} of it numbers), ${first.steps.n} steps, ${Math.round(first.steps.ms)} ms of the page's own time, the longest ${first.steps.longest.toFixed(1)} ms at ${first.steps.at.toFixed(2)}`);
  check('it came', await page.evaluate(id => window.__flight.game.areas.at === id, id));
  const same = await page.evaluate(async () => {
    const THREE = await import('three'), { HEIGHTS_GLSL } = await import('/src/areas/heights.js'), F = window.__flight, R = F.renderer, L = F.game.areas.up, N = 96, rt = new THREE.WebGLRenderTarget(N, N, { type: THREE.FloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    const m = new THREE.ShaderMaterial({ uniforms: L.u, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: `precision highp float; precision highp int; ${HEIGHTS_GLSL} void main() { vec2 q = floor(gl_FragCoord.xy); vec2 p = (fract(vec2(q.x * 0.6180339 + q.y * 0.1327, q.y * 0.7548776 + q.x * 0.3183)) - 0.5) * 60000.0; if (mod(q.x, 3.0) < 0.5) p = floor(p / 5.0) * 5.0; gl_FragColor = vec4(p, landAt(p), 1.0); }` });
    const s = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; s.add(q); const was = R.getRenderTarget(); R.setRenderTarget(rt); R.render(s, new THREE.Camera()); const d = new Float32Array(N * N * 4); R.readRenderTargetPixels(rt, 0, 0, N, N, d); R.setRenderTarget(was); rt.dispose(); m.dispose();
    let most = 0, at = null, sum = 0, high = 0; for (let k = 0; k < N * N; k++) { const h = L.H.at(d[k * 4], d[k * 4 + 1]), e = Math.abs(h - d[k * 4 + 2]); high = Math.max(high, h); sum += e; if (e > most) { most = e; at = [d[k * 4], d[k * 4 + 1], d[k * 4 + 2], h]; } } return { most, at, mean: sum / N / N, high };
  });
  check('the picture\'s heights are the script\'s, to half a metre', same.most < 0.5 && same.high > 100, `at most ${same.most.toFixed(3)} m apart at ${same.at?.map(v => v.toFixed(1))}, ${same.mean.toFixed(4)} on the whole`);
  const trips = await page.evaluate(async id => { const A = window.__flight.game.areas, out = []; for (let k = 0; k < 4; k++) { await A.go('home'); window.__look(33800, 330, 29500); const h = window.__say(), t = performance.now(); await A.go(id); const ms = Math.round(performance.now() - t); window.__look(29568, 260, 33968); out.push({ home: h, there: window.__say(), ms, longest: A.steps.longest, at: A.steps.at }); } await A.go('home'); return out; }, id);
  for (const t of trips) console.log(`     home ${t.home}, there ${t.there} (shapes, pictures); ${t.ms} ms, longest step ${t.longest.toFixed(1)} at ${t.at.toFixed(2)}`);
  check('four times to and fro: nothing left on the chip', trips.at(-1).home[0] <= trips[1].home[0] && trips.at(-1).home[1] <= trips[1].home[1] && trips.at(-1).there[0] <= trips[1].there[0] && trips.at(-1).there[1] <= trips[1].there[1]);
  const skies = await page.evaluate(async id => { const F = window.__flight, S = F.game.scenery, A = F.game.areas, out = []; for (const [away, home] of [['noon', 'noon'], ['night', 'dusk'], ['dawn', 'dawn']]) { try { await A.go(id); S.setSky(away); window.__look(29568, 260, 33968); await A.go('home'); window.__look(25600, 900, 38400); S.setSky(home); window.__look(33800, 330, 29500); } catch (e) { out.push(`${away}, ${home}: ${e.stack.split('\n').slice(0, 3).join(' ')}`); } } return out; }, id);
  check('another sky put up while away, and home under it', !skies.length, skies.join(' | '));
  const back = await page.evaluate(() => { const G = window.__flight.game; return { base: !!G.scenery.base, isles: G.scenery.islands.map(i => i.name).slice(0, 2), high: G.scenery.heightAt(36200, 28400), hud: G.hud.land?.length }; });
  check('home answers for itself again', back.base && back.isles.includes('Harrow') && back.high > 5, JSON.stringify(back)); check('no errors on the page', !errors.length, errors.slice(0, 4).join(' | '));
} catch (e) { fails++; console.log('FAIL', String(e).slice(0, 400)); }
await browser.close(); server.close(); console.log(fails ? `${fails} FAILED` : 'all checks passed'); process.exit(fails ? 1 : 0);
