// Starts the real game in headless Chrome, flies, and checks the islands: drawn without errors, solid under the
// jet, and steady when the jet crosses the seam of the repeating world. Then flies under every sky in turn. Slow here; run it under the Chrome lock:
// usage: flock /tmp/chrome.lock node tools/scenerytest.chrome.mjs [w] [h] [picture prefix]
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
fs.mkdirSync('shots', { recursive: true });
const root = path.resolve(import.meta.dirname, '..'), threeDir = path.resolve(import.meta.dirname, '../node_modules/three/build');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  fs.readFile(f, (err, data) => { if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); res.end(data); });
});
await new Promise(r => server.listen(0, r));
const [w, h, prefix] = [+(process.argv[2] ?? 844), +(process.argv[3] ?? 390), process.argv[4] ?? 'shots/scenery'];
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--hide-scrollbars'] });
const page = await browser.newPage();
await page.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
await page.setRequestInterception(true);
page.on('request', req => {
  const m = req.url().match(/cdn\.jsdelivr\.net\/npm\/three@[^/]+\/build\/(.+)$/);
  if (m) return req.respond({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(threeDir, m[1])) });
  req.continue();
});
let errors = 0, fails = 0;
page.on('pageerror', err => { errors++; console.log('[pageerror]', String(err).slice(0, 600)); });
page.on('console', msg => { const t = msg.text(); if (msg.type() === 'error' && !/404|GPU stall/.test(t)) { errors++; console.log('[console error]', t.slice(0, 400)); } });
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&enemies=0`, { waitUntil: 'load' });
await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 240000 });
await sleep(1500);
await page.screenshot({ path: prefix + '-title.jpg', type: 'jpeg', quality: 86 });
const info = await page.evaluate(() => { const s = window.__game.scenery; return { islands: s.islands.map(i => i.name), triangles: s.triangles, buildMs: s.buildMs, start: s.heightAt(25600, 38400) }; });
check('the islands are in place on the title screen', info.islands.length >= 5 && info.triangles > 1000 && info.start === 0, JSON.stringify(info));

const b = await (await page.$('#fly')).boundingBox();
await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
await sleep(800);

// drop the jet onto the mountain's flank, below ground level: the next frames must lift it clear
const skim = await page.evaluate(async () => {
  const g = window.__game, f = g.flight, s = g.scenery, peak = s.islands[0];
  f.pos.set(peak.x - 1500, 60, peak.z - 300); f.heading = -Math.PI / 2; f.pitch = 0; f.bank = 0; f._sync();
  let least = 1e9, frames = 0, top = 0;
  const t0 = performance.now();
  await new Promise(done => { const step = () => { frames++; const c = f.pos.y - s.heightAt(f.pos.x, f.pos.z); if (frames > 1) least = Math.min(least, c); top = Math.max(top, s.heightAt(f.pos.x, f.pos.z)); performance.now() - t0 > 5000 ? done() : requestAnimationFrame(step); }; requestAnimationFrame(step); });
  return { least: +least.toFixed(1), frames, ground: Math.round(top), alt: Math.round(f.pos.y) };
});
check('the jet rides over the land instead of through it', skim.least > 39 && skim.ground > 100, JSON.stringify(skim));
await page.screenshot({ path: prefix + '-skim.jpg', type: 'jpeg', quality: 86 });

// fly across the seam of the world: every island must stay where the camera last saw it
const seam = await page.evaluate(async () => {
  const g = window.__game, f = g.flight, W = 65536, mesh = g.jet.scene.getObjectByName('Harrow');
  f.pos.set(W - 40, 2500, 30000); f.heading = -Math.PI / 2; f.pitch = 0; f.bank = 0; f._sync();       // heading for +x, 40 m short of the edge
  const seen = [];
  await new Promise(done => { let n = 0; const step = () => { seen.push([f.pos.x, mesh.position.x - g.camera.position.x, mesh.visible]); ++n > 400 || (f.pos.x < 1000 && f.pos.x > 300) ? done() : requestAnimationFrame(step); }; requestAnimationFrame(step); });
  let crossed = false, jump = 0;
  for (let i = 1; i < seen.length; i++) {
    if (seen[i][0] < seen[i - 1][0] - 1000) crossed = true;
    jump = Math.max(jump, Math.abs(seen[i][1] - seen[i - 1][1]));       // the island's place as seen from the camera, frame to frame
  }
  return { crossed, jump: Math.round(jump), frames: seen.length, x: Math.round(f.pos.x), rel: Math.round(seen[seen.length - 1][1]), visible: seen[seen.length - 1][2] };
});
check('crossing the seam: the islands stay put', seam.crossed && seam.jump < 200, JSON.stringify(seam));
await page.screenshot({ path: prefix + '-seam.jpg', type: 'jpeg', quality: 86 });
// every sky in turn, while flying beside the big island: each must take, send its news, and draw without errors
const skies = await page.evaluate(async () => {
  const g = window.__game, f = g.flight, s = g.scenery, { on } = await import('/src/game.js');
  const news = [], stop = on('sky:change', name => news.push(name));
  window.__sky = async name => {
    f.pos.set(32020, 900, 33380); f.heading = -40 * Math.PI / 180; f.pitch = 0; f.bank = 0; f._sync();
    const ok = s.setSky(name), ms = s.skyMs;
    await new Promise(done => { let n = 0; const step = () => (++n > 6 ? done() : requestAnimationFrame(step)); requestAnimationFrame(step); });
    return { ok, ms, now: s.sky };
  };
  window.__skyNews = news; window.__skyStop = stop;
  return { list: s.skies, first: s.sky, base: s.base, unknown: s.setSky('purple'), still: s.sky };
});
check('the skies are listed, dusk first, and an unknown name is turned down', skies.list.length >= 8 && ['dusk', 'dawn', 'noon', 'overcast', 'night', 'storm', 'mist', 'rainbow'].every(s => skies.list.includes(s)) && skies.list[0] === 'dusk' && skies.first === 'dusk' && skies.unknown === false && skies.still === 'dusk', JSON.stringify(skies.list));
check('there is a place for a base on Harrow', skies.base && skies.base.island === 'Harrow' && skies.base.height > 10, JSON.stringify(skies.base));
const took = {};
for (const name of ['dawn', 'noon', 'overcast', 'night', 'storm', 'dusk']) {
  took[name] = await page.evaluate(n => window.__sky(n), name);
  await sleep(700);
  await page.screenshot({ path: `${prefix}-sky-${name}.jpg`, type: 'jpeg', quality: 86 });
}
const news = await page.evaluate(() => window.__skyNews.join());
check('each sky takes, in well under a second', Object.entries(took).every(([n, r]) => r.ok && r.now === n && r.ms < 1000), JSON.stringify(Object.fromEntries(Object.entries(took).map(([n, r]) => [n, r.ms]))));
check('each change sends the news', news === 'dawn,noon,overcast,night,storm,dusk', news);
const again = await page.evaluate(n => window.__sky(n), 'night');
check('a sky already seen comes back faster', again.ok && again.ms <= took.night.ms, `${again.ms} ms, first time ${took.night.ms} ms`);
// the airfield: a low pass along the runway at night, in the real game, with every lamp lit
const field = await page.evaluate(async () => {
  const g = window.__game, f = g.flight, s = g.scenery, b = s.base, ax = Math.cos(b.heading), az = Math.sin(b.heading);
  f.pos.set(b.x - ax * 1500, b.height + 90, b.z - az * 1500); f.heading = -Math.PI / 2 - b.heading; f.pitch = 0; f.bank = 0; f._sync();
  await new Promise(done => { let n = 0; const step = () => (++n > 8 ? done() : requestAnimationFrame(step)); requestAnimationFrame(step); });
  const built = g.jet.scene.getObjectByName('built'), lamps = g.jet.scene.getObjectByName('lamps');
  const ahead = { x: f.forward.x * ax + f.forward.z * az, clear: f.pos.y - s.heightAt(f.pos.x, f.pos.z) };
  return { parts: b.parts.length, kinds: [...new Set(b.parts.map(p => p.kind))].join(), y: b.y, built: built ? built.geometry.index.count / 3 : 0, lamps: lamps ? lamps.geometry.attributes.position.count : 0,
    lit: lamps?.visible, lighthouses: s.lighthouses.length, onPad: b.parts.every(p => Math.abs(s.heightAt(p.x, p.z) - b.height) < 0.01), ahead: +ahead.x.toFixed(2), sky: s.sky };
});
await sleep(500);
await page.screenshot({ path: prefix + '-base-night.jpg', type: 'jpeg', quality: 88 });
check('the airfield is built: parts published, one mesh, its lamps lit at night', field.parts === 13 && field.kinds === 'runway,hangar,tower,radar,tank,hut' && field.y === 27 && field.built > 300 && field.built < 3000 && field.lamps > 80 && field.lit === true && field.lighthouses === 4 && field.onPad && field.ahead > 0.99 && field.sky === 'night', JSON.stringify(field));
// a harbour town: a low pass over the quay by day, near meshes close to and far ones from a distance, trees in the woods
const town = await page.evaluate(async () => {
  const g = window.__game, f = g.flight, s = g.scenery, t = s.towns[0], frames = n => new Promise(done => { let k = 0; const step = () => (++k > n ? done() : requestAnimationFrame(step)); requestAnimationFrame(step); });
  const at = d => { f.pos.set(t.x - Math.cos(t.inland) * d, 160, t.z - Math.sin(t.inland) * d); f.heading = Math.atan2(-Math.cos(t.inland), -Math.sin(t.inland)); f.pitch = 0; f.bank = 0; f._sync(); };
  const mesh = n => g.jet.scene.getObjectByName(n), shown = () => [mesh(t.name).visible, mesh(t.name + ' far').visible, mesh('trees').visible].join();
  s.setSky('noon');
  at(6000); await frames(4); const far = shown();
  at(700); await frames(4); const near = shown();
  return { towns: s.towns.length, far, near };
});
await sleep(300);
await page.screenshot({ path: prefix + '-town.jpg', type: 'jpeg', quality: 88 });
check('the harbour town: its far version from 6 km, itself and the trees from close by', town.towns === 2 && town.far === 'false,true,false' && town.near === 'true,false,true', JSON.stringify(town));
// the gorge: coarse from far off, in parts from inside it, and a jet flown at its wall stays between the walls
const cleft = await page.evaluate(async () => {
  const g = window.__game, f = g.flight, s = g.scenery, G = s.gorge, frames = n => new Promise(done => { let k = 0; const step = () => (++k > n ? done() : requestAnimationFrame(step)); requestAnimationFrame(step); });
  const mesh = n => g.jet.scene.getObjectByName(n), shown = () => [mesh('Cleftmoor').visible, mesh('gorge 5').visible, mesh('arches').visible, mesh('falls and mist').visible].join();
  const put = (x, y, z, way) => { f.pos.set(x, y, z); f.heading = Math.atan2(-Math.cos(way), -Math.sin(way)); f.pitch = 0; f.bank = 0; f._sync(); };
  const p = G[40], a = G.arches[0];
  put(p.x - 14000, 1500, p.z, 0); await frames(4); const far = shown();
  put(p.x, 110, p.z, p.heading + 1.4); await frames(12); const near = shown(), high = f.pos.y, ground = s.heightAt(f.pos.x, f.pos.z);
  put(a.x - Math.cos(a.heading) * 420, 110, a.z - Math.sin(a.heading) * 420, a.heading); await frames(3);
  return { points: G.length, arms: G.arms.length, arches: G.arches.length, far, near, high: Math.round(high), ground: Math.round(ground) };
});
await page.screenshot({ path: prefix + '-gorge.jpg', type: 'jpeg', quality: 88 });
check('the gorge: one coarse mesh from 14 km, its parts, arches and falls from inside, and its wall holds the jet off', cleft.points > 80 && cleft.arms === 2 && cleft.arches === 2 && cleft.far === 'true,false,true,true' && cleft.near === 'false,true,true,true' && cleft.high < 220 && cleft.ground < cleft.high, JSON.stringify(cleft));
// the storm: rain on the jet below the clouds, a stroke of lightning and its news, the thunder when it is due, its music
const storm = await page.evaluate(async () => {
  const g = window.__game, f = g.flight, s = g.scenery, { on } = await import('/src/game.js'), sound = g.sound, was = [sound.setMood, sound.play], heard = [], moods = [];
  sound.setMood = m => { moods.push(m); }; sound.play = (n, o) => { if (/^thunder/.test(n)) heard.push(n + ' ' + o.gain.toFixed(2)); };
  const frames = n => new Promise(done => { let k = 0; const step = () => (++k > n ? done() : requestAnimationFrame(step)); requestAnimationFrame(step); });
  const got = [], late = [], stops = [on('lightning', x => got.push(x)), on('thunder', x => late.push(x))];
  s.setSky('storm');
  f.pos.set(25600, 500, 38400); f.heading = -0.35; f.pitch = 0; f.bank = 0; f._sync();
  await frames(8);
  const r = { rain: +s.rain.toFixed(2), gust: s.gust.k > 0 && Math.abs(Math.hypot(s.gust.x, s.gust.z) - 1) < 1e-6 };
  s.storm.next = 0; await frames(2);
  r.flash = +s.storm.flash.toFixed(3); r.told = got.length === 1 && got[0].distance >= 2000 && Math.abs(got[0].delay - got[0].distance / 340) < 0.01;
  for (const l of s.storm.late) if (l.at > 0) l.at = 0.001;          // (its thunder is due now, instead of in ten seconds)
  await frames(3); r.thunder = late.length === 1 && late[0].distance === got[0].distance && heard.length === 1;
  window.__stormOff = async () => { s.setSky('dusk'); await frames(2); stops.forEach(x => x()); sound.setMood = was[0]; sound.play = was[1]; return { moods, heard, after: s.rain, gust: s.gust.k, asleep: !['rain', 'rain curtains', 'lightning'].some(n => g.jet.scene.getObjectByName(n).visible) }; };
  return r;
});
await page.screenshot({ path: prefix + '-storm.jpg', type: 'jpeg', quality: 88 });
const calm = await page.evaluate(() => window.__stormOff());
check('the storm: rain, gusts, a stroke with its distance, and its thunder', storm.rain > 0.3 && storm.gust && storm.told && storm.thunder && storm.flash > 0, JSON.stringify(storm));
check('its music starts and stops with it, and nothing of it is left under another sky', calm.moods.length === 2 && calm.moods[0] === 'storm' && calm.moods[1] === null && calm.after === 0 && calm.gust === 0 && calm.asleep, JSON.stringify(calm));
const home = await page.evaluate(async () => { const g = window.__game; g.end(); await new Promise(r => setTimeout(r, 300)); window.__skyStop(); return g.scenery.sky; });
check('back on the title screen the sky is dusk again', home === 'dusk', home);
await page.screenshot({ path: prefix + '-title2.jpg', type: 'jpeg', quality: 86 });
// a sky of the player's own for free flight: shown at once on the title screen, kept, used when flying, and still there afterwards
const own = await page.evaluate(async () => {
  const g = window.__game, s = g.scenery, frames = n => new Promise(done => { let k = 0; const step = () => (++k > n ? done() : requestAnimationFrame(step)); requestAnimationFrame(step); });
  const r = { took: s.setHomeSky('noon'), title: s.sky, kept: g.store.get('scenery.sky', ''), bad: s.setHomeSky('purple'), home: s.homeSky };
  await frames(3);
  g.begin({ mode: 'free' }); await frames(6); r.flying = s.sky;
  s.setHomeSky('overcast'); await frames(3); r.switched = s.sky;        // chosen from the pause menu in free flight: at once
  s.setHomeSky('noon');
  s.setSky('night'); g.end(); await frames(3); r.after = s.sky;
  s.setHomeSky('dusk'); r.back = s.sky + ',' + g.store.get('scenery.sky', '');
  return r;
});
check('a home sky of the player\'s own is shown at once, kept, flown under and come back to', own.took === true && own.title === 'noon' && own.kept === 'noon' && own.bad === false && own.home === 'noon' && own.flying === 'noon' && own.switched === 'overcast' && own.after === 'noon' && own.back === 'dusk,dusk', JSON.stringify(own));
await page.screenshot({ path: prefix + '-title3.jpg', type: 'jpeg', quality: 86 });
console.log('errors:', errors, fails ? `${fails} FAILED` : 'all passed');
await browser.close(); server.close();
process.exit(errors || fails ? 1 : 0);
