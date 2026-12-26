// The LOOK bot's own room: the real Jet (src/jet.js) under the real sky's light and the game's own bloom and tone
// curve, with no clouds, sea, fight or page. Many pictures on one sheet in a few seconds.
// usage: flock -w 300 /tmp/chrome.lock node tools/jetlookroom.mjs shots/x.png '[{shot}, ...]' [columns] [width] [height]
// a shot, all optional: jet "sf26", paint "grey" (an id, or an own design's code), sky "dusk" (dawn noon overcast night), from [x, y, z] and at
//   [x, y, z] (metres in the aircraft's coordinates, nose toward -Z), fov 50, hdg (degrees), boost 0..1, alt, speed,
//   play [[seconds, boost], ...] (flown at 60 a second before the picture: a burner catching), turn [up, side]
//   (radians a second while it plays), as { finish, zones, wings, vents, radome } (the paint's own words, src/jet-paint.js: laid over what the aircraft says), seat [yaw, pitch] (from the pilot's eye, looking that many degrees left and up),
//   light { blast: [x, y, z, size, seconds old], motor: [x, y, z], gun: 1, bolt: [x, y, z, how bright] } (src/moment.js; the bolt's place
//   is from the jet in the world's own directions), friend [x, y, z] (a friendly sf26 there), foe [kind, x, y, z] (an enemy there), soot -1..1 (how burnt those two are),
//   g (pull: with play, the aircraft flies on and its vapour streams), shock 0..1 (the collar at the speed of sound), over "land", "snow" or
//   "cloud" (what lights the belly), rain 0..1, bank (degrees), fire { reach, flash, puff } (set by hand), studio, works ["burner", ...] and run 0.8 (what the hangar's "Parts" does, src/hangar-works.js, and for how many seconds; with studio), worn { salt, oil, frost } 0..1 (src/jet-worn.js), many (three plumes from buildPlume beside it), damage, name
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
const [, , out = 'shots/room.png', shotsArg = '[{}]', cols = '3', W = '640', H = '360'] = process.argv;
fs.mkdirSync('shots', { recursive: true });
const root = path.resolve(import.meta.dirname, '..');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png' };
const PAGE = `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:#111}#g{display:grid;grid-template-columns:repeat(${cols},${W}px)}figure{margin:0;position:relative}img{display:block}figcaption{position:absolute;left:6px;top:4px;font:600 12px system-ui;color:#fff;text-shadow:0 1px 3px #000}</style><div id="g"></div>
<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js"}}</script>
<script type="module">
import * as THREE from 'three';
import { Atmosphere } from '/src/atmosphere.js';
import { SKIES, duskFrom } from '/src/sky.js';
import { Post } from '/src/post.js';
import { Jet } from '/src/jet.js';
import { game } from '/src/game.js';
import { buildAircraft, wantShape } from '/src/aircraft/index.js';
import { paintById } from '/src/paint.js';
import { prepareHurt } from '/src/aircraft/hurt.js';
import { decode, schemeOf } from '/src/paint-own.js';
import { buildPlume } from '/src/plume.js';
import { makeNoise2D } from '/src/textures.js';
import { FriendMids } from '/src/friend-shape.js';
import { dressFoes } from '/src/foe-look.js';
import { buildEnemyShape } from '/src/enemy-shapes.js';
const W = ${W}, H = ${H}, D = Math.PI / 180;
try {
  const atmo = new Atmosphere({ sunElevationDeg: 1.4, sunAzimuthDeg: 20, mieScale: 1.6, msStrength: 1.5 }), dusk = duskFrom(atmo); atmo.keep('dusk');
  const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true }); renderer.setSize(W, H); renderer.autoClear = false;
  const hdr = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
  const vec = () => ({ value: new THREE.Vector3() });
  const none = new THREE.DataTexture(new Uint8Array(4), 1, 1), none3 = new THREE.Data3DTexture(new Uint8Array(4), 1, 1, 1); none.needsUpdate = none3.needsUpdate = true;      // (no weather)
  const world = { noise: makeNoise2D(), shared: { uSunDir: { value: atmo.sunDir }, uCamPos: vec(), uMurk: { value: new THREE.Vector4(0, 0, 0, 0) } }, field: { uShape: { value: none3 }, uDetail: { value: none3 }, uWeather: { value: none }, uWind: vec(), uCloudLook: { value: new THREE.Vector4() } }, sunAtCamera: [1, 1, 1], cloudTexture: none, cloudRT: { textures: [null, null] }, width: W, height: H, hdr };
  const clear = new THREE.DataTexture(new Uint8Array([255, 0, 0, 255]), 1, 1); clear.needsUpdate = true;
  const nd = new Uint8Array(128 * 128 * 4); for (let i = 0; i < 128 * 128; i++) { const x = i % 128, y = i >> 7, k = 6.2831853 / 128; nd[i * 4] = 128 + 60 * Math.sin(k * (3 * x + 5 * y)) + 60 * Math.sin(k * (7 * x - 4 * y)); nd[i * 4 + 1] = 128 + 60 * Math.sin(k * (4 * x - 3 * y) + 1) + 60 * Math.sin(k * (5 * x + 6 * y)); }
  const wavy = new THREE.DataTexture(nd, 128, 128); wavy.wrapS = wavy.wrapT = THREE.RepeatWrapping; wavy.magFilter = wavy.minFilter = THREE.LinearFilter; wavy.needsUpdate = true;      // (stands in for the game's noise)
  const post = new Post(renderer, { probe: clear, noise: wavy }); post.resize(W, H); game.post = post;
  game.scenery = { sky: 'dusk' }; game.params = new URLSearchParams('still=1');
  let land = 0; game.scenery.heightAt = () => land;
  const deckOf = b => { const t = new THREE.DataTexture(new Uint8Array([255, 0, b, 255]), 1, 1); t.needsUpdate = true; return t; }, open = deckOf(0), decked = deckOf(230);
  const jet = new Jet(renderer, world, atmo); jet.spread = false; jet.staged = false;
  // the sky behind: the same table of colours the game's sky is drawn from, and a plain sea under it
  const back = new THREE.Scene(), bm = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false,
    uniforms: { uSkyLut: { value: atmo.texture }, uSunAz: { value: atmo.sunAz }, uSun: { value: atmo.sunDir }, uSea: vec(), uE: vec() },
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); }',
    fragmentShader: 'uniform sampler2D uSkyLut; uniform vec2 uSunAz; uniform vec3 uSea, uSun, uE; varying vec3 vDir; vec3 lut(vec3 d) { float e = asin(clamp(d.y, 0.0, 1.0)), v = sqrt(e * 0.63661977); vec2 h = d.xz / max(length(d.xz), 1e-5); float u = acos(clamp(dot(h, uSunAz), -1.0, 1.0)) * 0.31830989; return texture2D(uSkyLut, vec2(u * 0.992 + 0.004, v * 0.984 + 0.008)).rgb; } void main() { vec3 d = normalize(vDir), c; if (d.y >= 0.0) c = lut(d) + uE * 4.0 * smoothstep(0.99996, 0.99999, dot(d, uSun)); else { vec3 hz = lut(normalize(vec3(d.x, 0.004, d.z))), up = lut(normalize(vec3(d.x, -d.y + 0.05, d.z))); float g = pow(1.0 + d.y, 6.0); c = mix(uSea + up * (0.03 + 0.5 * g), hz, g * 0.85); } gl_FragColor = vec4(c, 1.0); }' });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(50, 48, 24), bm); ball.frustumCulled = false; back.add(ball);
  const many = buildPlume({ count: 6 }); jet.scene.add(many.mesh);      // (shot.many: three plumes of the kind other aircraft wear, beside the jet)
  const cam = new THREE.PerspectiveCamera(50, W / H, 0.1, 4000), v = new THREE.Vector3(), g = document.getElementById('g'), notes = [];
  const flight = { pos: new THREE.Vector3(0, 3000, 0), quat: new THREE.Quaternion(), stickX: 0, stickY: 0, yawIn: 0, brake: 0, gear: 0, g: 1, aoa: 0, turn: 0, shift: new THREE.Vector3(), tune: { top: 1 }, topSpeed: 525 };
  let works = null, mids = null; const foes = {}; let sky = 'dusk', time = 0; const envs = { dusk: jet.skyEnv };
  for (const s of ${shotsArg}) {
    const want = s.sky ?? 'dusk', p = want === 'dusk' ? dusk : SKIES[want];
    if (want !== sky) { atmo.use(want, p); jet.scene.environment = envs[want] ??= jet.skyChanged(undefined, want); jet.scene.environmentIntensity = p.env; sky = game.scenery.sky = want; }
    await wantShape(s.jet ?? 'sf26');
    if (s.as) { const m = buildAircraft(s.jet ?? 'sf26'); m.paint = { ...m.paint, ...s.as }; }
    const scheme = (s.dark ? (await import('/src/hangar-prizes.js')).DARK : null) ?? paintById(s.paint ?? 'grey') ?? (/^[\\d.]+$/.test(s.paint) ? schemeOf(decode(s.paint)) : {}); const p0 = performance.now(), wore = jet.airframe + jet.paintId; jet.setAirframe(s.jet ?? 'sf26', scheme); if (jet.scheme !== scheme) jet.setPaint(scheme); const took = wore !== jet.airframe + jet.paintId ? ' (put on in ' + Math.round(performance.now() - p0) + ' ms)' : '';
    if (jet.studio !== !!s.studio) jet.setStudio(!!s.studio);
    const L = s.light ?? {}, out = a => new THREE.Vector3(a[0], a[1], a[2]).applyQuaternion(flight.quat).add(flight.pos);
    game.combat = { player: { damage: s.damage ?? 0 }, now: 10, parts: [], missiles: [], flashT: L.gun ? 11 : 0, gunN: 1, gunAt: new THREE.Vector3(0.6, 0.2, -5) }; jet.moment = new jet.moment.constructor();
    flight.pos.set(0, s.alt ?? 3000, 0); flight.speed = s.speed ?? 260; flight.mach = flight.speed / 330;
    flight.quat.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -(s.hdg ?? -20) * D); if (s.bank) flight.quat.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -s.bank * D));
    flight.boost = flight.spool = s.boost ?? 0; flight.g = s.g ?? 1; land = s.over === 'land' || s.over === 'snow' ? 5 : 0; game.scenery.north = s.over === 'snow' ? { x: 0, z: 0 } : null; jet.snowLit = s.over === 'snow' ? 0.9 : 0; jet.snowUnder = 0; jet.groundIn = 0; jet.snowOff = null; jet.landLit = jet.overLand = land ? 1 : 0; for (const t of jet.trails) t.count = 0;
    if (L.blast) game.combat.parts.push({ alive: true, kind: 'glare', seed: 1 + Math.random(), age: L.blast[4] ?? 0, s0: 60 * L.blast[3], pos: out(L.blast) });
    if (L.motor) game.combat.missiles.push({ alive: true, lit: true, litAt: 9.8, shape: 'short', pos: out(L.motor), dir: new THREE.Vector3(0, 0, -1).applyQuaternion(flight.quat) });
    world.cloudPass = { u: { uFlash: { value: new THREE.Vector4(...(L.bolt ? [L.bolt[0], flight.pos.y + L.bolt[1], L.bolt[2], L.bolt[3]] : [0, 0, 0, 0])) } } };
    if (s.friend) { if (!mids) { mids = new FriendMids({ jetMeshes: [], jet: { scene: jet.scene }, now: 0 }, jet.far, 2); mids._begin('sf26'); while (mids.job) mids.work(500); }
      const m = mids.kinds.sf26.mesh; m.count = 1; m.visible = true; m.frustumCulled = false; m.setMatrixAt(0, new THREE.Matrix4().compose(out(s.friend), flight.quat, new THREE.Vector3(1, 1, 1))); m.instanceMatrix.needsUpdate = true; m.setColorAt(0, new THREE.Color().setScalar(1 - 0.3 * Math.abs(s.soot ?? 0))); m.instanceColor.needsUpdate = true; m.geometry.attributes.aStick.setXYZW(0, 0, 0, 0, s.soot ?? 0); m.geometry.attributes.aStick.needsUpdate = true; } else if (mids) mids.kinds.sf26.mesh.visible = false;
    for (const k in foes) foes[k].close.visible = false;
    if (s.foe) { const [k, x, y, z] = s.foe; if (!foes[k]) { foes[k] = { close: new THREE.InstancedMesh(buildEnemyShape(k, false, true), new THREE.MeshBasicMaterial(), 1) }; dressFoes({ [k]: foes[k] }, jet.far); jet.scene.add(foes[k].close); }
      const m = foes[k].close, A = m.geometry.attributes.aStick; m.visible = true; m.frustumCulled = false; m.setMatrixAt(0, new THREE.Matrix4().compose(out([x, y, z]), flight.quat, new THREE.Vector3(1, 1, 1))); m.setColorAt(0, new THREE.Color().setScalar(1 - 0.3 * Math.abs(s.soot ?? 0))); m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; A.setZ(0, s.soot ?? 0); A.needsUpdate = true; }
    if (!s.studio) jet.shared.uProbe.value = s.over === 'cloud' ? decked : open;
    jet.burner.fresh = true; jet.inputs.fresh = true; jet.lastQuat.copy(flight.quat); jet.bend.set(0, 0);
    if (s.play) for (const [len, b] of s.play) for (let t = 0; t < len; t += 1 / 60) {
      flight.boost = flight.spool = b; if (s.turn) flight.quat.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(s.turn[0] / 60, s.turn[1] / 60, 0))); if (s.g) flight.pos.addScaledVector(v.set(0, 0, -1).applyQuaternion(flight.quat), flight.speed / 60);
      jet.update(1 / 60, flight); time += 1 / 60;
    }
    if (s.fire) { jet.burner.update(1 / 60, flight.spool, flight.pos.y, flight.mach); Object.assign(jet.burner, s.fire); }
    game.scenery.rain = s.rain ?? 0; jet.flown.wash(); jet.flown.set(s.worn); if (s.damage && !s.play) { for (let i = 0; i < 400 && !prepareHurt(jet, 20); i++); jet.update(0.3, flight); } jet.time = s.t ?? 7.3; jet.shock = s.shock ?? 0; jet.update(1e-6, flight);
    if (s.works) { game.jet = jet; const { makeWorks } = await import('/src/hangar-works.js'); works?.rest(true); works = makeWorks(game); await works.fetchHall?.(); for (const w of s.works) works.work(w); for (let t = 0; t < (s.run ?? 0.8); t += 0.02) { jet.update(0.02, flight); works.frame(0.02, { position: v.set(...(s.from ?? [0, 4, 24])).applyQuaternion(jet.group.quaternion).add(flight.pos) }); } } else works?.rest(true);
    many.begin(jet.time); if (s.many) for (let i = 0; i < 3; i++) many.add(new THREE.Matrix4().makeRotationFromQuaternion(jet.group.quaternion).scale(new THREE.Vector3(0.5, 0.5, 0.5)).setPosition(new THREE.Vector3(-6 - i * 2.4, 1, 9).applyQuaternion(jet.group.quaternion).add(flight.pos)), { power: 1 - i * 0.3 }); many.end();
    world.sunAtCamera = atmo.sunIrradiance(flight.pos.y / 1000);
    cam.near = s.seat ? 0.05 : 0.1; cam.fov = s.fov ?? (s.seat ? 62 : 50); cam.updateProjectionMatrix();
    cam.position.set(...(s.from ?? [0, 4, 24])).applyQuaternion(jet.group.quaternion).add(flight.pos);
    game.scenery.rain = s.rain ?? 0;
    if (s.seat) {
      jet.cockpit.fit(jet.airframe, jet.eye); jet.cockpit.fresh = true; jet.cockpit.update({ ...flight, heading: 0.4, roll: 0, pitch: 0 }, { enemies: [], missiles: [], friends: [], player: { ammo: 60, flares: 3, damage: 0 } });
      cam.position.copy(jet.eye).applyQuaternion(jet.group.quaternion).add(flight.pos); cam.quaternion.copy(jet.group.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(s.seat[1] * D, s.seat[0] * D, 0, 'YXZ'))); cam.updateMatrixWorld();
    } else {
    cam.up.set(0, 1, 0); cam.lookAt(v.set(...(s.at ?? [0, 1, -4])).applyQuaternion(jet.group.quaternion).add(flight.pos)); cam.updateMatrixWorld(); }
    world.shared.uCamPos.value.copy(cam.position);
    bm.uniforms.uSkyLut.value = atmo.texture; bm.uniforms.uE.value.set(...world.sunAtCamera).multiplyScalar(p.disc ? 20 : 0);
    world.bgPass = { u: { uSunDisc: { value: p.disc > 100 ? 101 : 0 } } };
    const a = atmo.ambSky, e = atmo.sunIrradiance(2.6), wt = p.water; const upS = Math.max(atmo.sunDir.y, 0), lowS = 1 - THREE.MathUtils.smoothstep(upS, 0.02, 0.30), seaS = (i, k) => wt[i] * k * (a[i] * (2.6 + 1.8 * lowS) + e[i] * (0.10 - 0.09 * lowS + 0.45 * upS)); bm.uniforms.uSea.value.set(seaS(0, 1 + 0.75 * lowS), seaS(1, 1 - 0.26 * lowS), seaS(2, 1 + 0.02 * lowS));      // (as makeEnvironment in jet.js)
    renderer.setRenderTarget(hdr); renderer.clear(); renderer.render(back, cam);
    jet.nooks.work(Infinity); if (s.nook === 0) jet.nooks._show(null); else jet.nooks._show(jet.nooks.known.find(b => b.model === jet.model) ?? null); jet.hill = jet.hillNow = s.ridge ?? 0; jet.hillIn = 1e9;      // (nook 0: without the shade in corners; ridge 1: the sun behind a hill)
    renderer.info.reset(); jet.render(renderer, cam, world, true, !!s.seat); const calls = renderer.info.render.calls;
    post.render(hdr, 1);
    const f = document.createElement('figure'), im = new Image(), c = document.createElement('figcaption');
    im.src = renderer.domElement.toDataURL('image/jpeg', 0.93); await im.decode(); c.textContent = s.name ?? [s.jet, s.sky].filter(Boolean).join(' '); f.append(im, c); g.append(f);
    notes.push((c.textContent || '-') + ' ' + calls + took);
  }
  window.__done = notes.join(', ');
} catch (e) { window.__done = 'ERROR ' + (e.stack ?? e); }
</script>`;
const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/') { res.writeHead(200, { 'content-type': 'text/html' }); res.end(PAGE); return; }
  fs.readFile(path.join(root, decodeURIComponent(u.pathname)), (err, data) => {
    if (err) { res.writeHead(404); res.end('nf'); return; }
    res.writeHead(200, { 'content-type': mime[path.extname(u.pathname)] ?? 'application/octet-stream', 'cache-control': 'no-store' }); res.end(data);
  });
});
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ protocolTimeout: 300000, executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--hide-scrollbars'] });
const n = JSON.parse(shotsArg).length, page = await browser.newPage(), t0 = Date.now();
await page.setViewport({ width: cols * W, height: Math.ceil(n / cols) * H });
let said = 0;
page.on('console', m => { if (said > 5) return; const t = m.text(); if (!/GPU stall|Automatic fallback|favicon|ERR_|404/.test(t)) { said++; console.log('[page]', m.type(), t.slice(0, 900)); } });
page.on('pageerror', e => console.log('[pageerror]', String(e).slice(0, 900)));
await page.goto(`http://localhost:${server.address().port}/`, { timeout: 240000 });
await page.waitForFunction('window.__done', { timeout: 240000 });
console.log('draw calls:', await page.evaluate('window.__done'));
await page.screenshot({ path: out, ...(out.endsWith('.jpg') ? { type: 'jpeg', quality: 90 } : {}) });
console.log('saved', out, Date.now() - t0, 'ms');
await browser.close(); server.close();
