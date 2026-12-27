// The view from any seat without a browser and without its queue: the game's own Jet, its cockpit, its materials, its light and its shadows, drawn by
// the real three.js through tools/glrecord.mjs and graded as the game grades it (tools/gradelab.py). Outside there is the sky of that hour and a flat
// sea or cloud floor; no land. About three seconds a picture.
// usage: node tools/seatlab.mjs shots/x.jpg '[{"id":"sj50","sky":"noon","yaw":0,"pitch":0,"heading":20,"bank":10,"climb":3,"wet":0,"fov":52}, ...]' [w] [h] [cols]
//   yaw, pitch: where the pilot looks (degrees: right and up are plus); heading, bank, climb: how the aircraft lies (the sun stands at the sky's own place).
//   "cloud": [r, g, b] stands in a cloud of that light (shots of tools/skysoft.mjs with `inside` and `dump` give it: noon 0.7 0.75 0.93, mist 1.0 0.67 0.6)
//   "lab": 0 leaves the frame's grade out ; "eye": [x, y, z] metres added to the eye ; "damage", "speed", "height" feed the instruments
import * as THREE from 'three'; import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
import { record, drawnCanvas } from './glrecord.mjs';
const [, , outFile, viewsText = '[{}]', W = '640', H = '300', COLS = '2'] = process.argv, views = JSON.parse(viewsText), w = +W, h = +H, dir = path.resolve('shots/seatlab'); fs.mkdirSync(dir, { recursive: true });
globalThis.document = { createElement: () => drawnCanvas(), createElementNS: () => drawnCanvas(), addEventListener() {}, body: { classList: { contains: () => false } } }; globalThis.self ??= globalThis; globalThis.window ??= { addEventListener() {}, matchMedia: () => ({ matches: false }), devicePixelRatio: 1 };
const R = record(dir), renderer = new THREE.WebGLRenderer({ canvas: R.canvas, context: R.gl }); renderer.debug.checkShaderErrors = false; renderer.autoClear = false;
renderer.toneMapping = THREE.NoToneMapping;
const { Jet } = await import('../src/jet.js'), { Atmosphere } = await import('../src/atmosphere.js'), { SKIES, duskFrom } = await import('../src/sky.js'), { game } = await import('../src/game.js'), { makeNoise2D } = await import('../src/textures.js'), { shapeHere, wantShape } = await import('../src/aircraft/index.js').then(m => m, () => ({}));
const atmo = new Atmosphere({ sunElevationDeg: 1.4, sunAzimuthDeg: 20, mieScale: 1.6, msStrength: 1.5 }), params = { dusk: duskFrom(atmo), ...SKIES }, noise = makeNoise2D();
const hdr = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: true });
const one = new THREE.Data3DTexture(new Uint8Array(4), 1, 1, 1); one.needsUpdate = true;
const sun = [0, 0, 0], world = { shared: { uSunDir: { value: atmo.sunDir }, uCamPos: { value: new THREE.Vector3() } }, field: { uShape: { value: one }, uDetail: { value: one }, uWeather: { value: null }, uDrift: { value: new THREE.Vector3() } }, noise, sunAtCamera: sun, cloudTexture: null, width: w, height: h, cloudRT: { textures: [null, null] }, hdr };
game.params ??= new URLSearchParams('still=1'); game.scenery = { sky: 'noon', wet: 0 }; game.started = true;
const first = views[0].id ?? 'sf26'; if (wantShape) for (const v of views) await wantShape(v.id ?? 'sf26');
const jet = new Jet(renderer, world, atmo, first); jet.probe.render = () => {}; 
const plain = new THREE.DataTexture(new Uint8Array([255, 128, 0, 255]), 1, 1); plain.needsUpdate = true;
const soup = new THREE.DataTexture(new Uint8Array([20, 255, 60, 255]), 1, 1); soup.needsUpdate = true; const cloudOf = c => { const t = new THREE.DataTexture(new Float32Array([...c, 0]), 1, 1, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; };
const ball = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { uSkyLut: { value: null }, uSunAz: { value: null }, uSun: { value: atmo.sunDir }, uE: { value: new THREE.Vector3() }, uGrain: { value: noise }, uSoup: { value: new THREE.Vector3() } },
  vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D uSkyLut, uGrain; uniform vec2 uSunAz; uniform vec3 uSun, uE, uSoup; varying vec3 vDir;
    vec3 lut(vec3 d) { float e = asin(clamp(d.y, 0.0, 1.0)), v = sqrt(e * 0.63661977); vec2 h = d.xz / max(length(d.xz), 1e-5); float u = acos(clamp(dot(h, uSunAz), -1.0, 1.0)) * 0.31830989; return texture2D(uSkyLut, vec2(u * (127.0 / 128.0) + 0.5 / 128.0, v * (63.0 / 64.0) + 0.5 / 64.0)).rgb; }
    void main() { vec3 d = normalize(vDir), c = lut(vec3(d.x, max(d.y, 0.002), d.z)); float s = dot(d, uSun); c += uE * (smoothstep(0.99995, 0.99998, s) * 40.0 + 0.02 * pow(max(s, 0.0), 900.0));
      if (d.y < 0.0) { vec2 q = d.xz / -d.y; float n = texture2D(uGrain, q * 0.11).r * 0.6 + texture2D(uGrain, q * 0.5).g * 0.4; vec3 up = lut(normalize(vec3(d.x, -d.y + 0.06, d.z))); c = mix(vec3(0.010, 0.05, 0.075) * (uE * 0.35 * max(uSun.y, 0.05) + c * 1.5) + up * (0.03 + 0.25 * n * pow(1.0 + d.y, 4.0)), c, pow(1.0 + d.y, 9.0)); }
      else { vec2 q = d.xz / (d.y + 0.1); float n = texture2D(uGrain, q * 0.06).r * 0.55 + texture2D(uGrain, q * 0.21).g * 0.3 + texture2D(uGrain, q * 0.7).r * 0.15, k = smoothstep(0.5, 0.64, n) * smoothstep(0.02, 0.12, d.y); c = mix(c, uE * 0.1 * (0.6 + 0.6 * n) + c * 0.4, 0.8 * k); }
      if (uSoup.g > 0.0) c = uSoup; gl_FragColor = vec4(c, 1.0); }` })); ball.renderOrder = -1000; ball.frustumCulled = false; jet.scene.add(ball);
const D = Math.PI / 180, cam = new THREE.PerspectiveCamera(52, w / h, 0.04, 2000), names = [];
const flight = { pos: new THREE.Vector3(), heading: 0, pitch: 0, bank: 0, speed: 230, g: 1.2, spool: 0.3, boost: 0, brake: 0, stickX: 0, stickY: 0, quat: new THREE.Quaternion() };
let sky = null, tick = 0;
const well = { uWell: { value: Array.from({ length: 40 }, () => new THREE.Vector2()) }, uWellN: { value: 0 }, uWellY: { value: 0 } }, skin = jet.mats.skin, dress = skin.onBeforeCompile;
skin.onBeforeCompile = function (sh, r) { dress.call(this, sh, r); Object.assign(sh.uniforms, well); sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec3 vWell; void main() { vWell = position;');
  sh.fragmentShader = sh.fragmentShader.replace('void main() {', `varying vec3 vWell; uniform vec2 uWell[40]; uniform int uWellN; uniform float uWellY; void main() {
    { bool on = false; for (int i = 0; i < uWellN; i++) { vec2 a = uWell[i], b = uWell[i == 0 ? uWellN - 1 : i - 1]; if ((a.y > vWell.z) != (b.y > vWell.z) && vWell.x < (b.x - a.x) * (vWell.z - a.y) / (b.y - a.y) + a.x) on = !on; } if (on && vWell.y > uWellY) discard; }`); };
for (const [i, v] of views.entries()) {
  const id = v.id ?? 'sf26', want = v.sky ?? 'noon';
  if (sky !== want) { sky = want; game.scenery.sky = sky; if (params[sky]) atmo.use(sky, params[sky]); else atmo.update(); jet.scene.environmentIntensity = params[sky]?.env ?? 2.6; jet.skyChanged(params[sky]?.water, sky); }
  game.scenery.wet = v.wet ?? 0; atmo.sunIrradiance(3, sun);
  if (jet.airframe !== id) { jet.setAirframe(id); } if (jet.job) { const { runSteps } = await import('../src/jet.js'); let g = 0; while (jet.job && g++ < 1) { jet.job = null; } }
  { // (the opening in the skin is cut by its paint, and there is no paint here: it is cut by its outline instead)
    const E = jet.eye, W = jet.model.paint?.well, P = Array.isArray(W) && W.length > 2 ? W : [[-0.42, E.z - 0.85], [0.42, E.z - 0.85], [0.42, E.z + 0.73], [-0.42, E.z + 0.73]];
    well.uWell.value.forEach((v, k) => v.set(...P[Math.min(k, P.length - 1)])); well.uWellN.value = P.length; well.uWellY.value = E.y - 0.95; }
  flight.heading = -(v.heading ?? 0) * D; flight.pitch = (v.climb ?? 2) * D; flight.bank = (v.bank ?? 0) * D; flight.speed = v.speed ?? 230; flight.pos.set(0, v.height ?? 2600, 0); flight.stickX = v.stickX ?? 0; flight.stickY = v.stickY ?? 0;
  const q = flight.quat.setFromEuler(new THREE.Euler(flight.pitch, flight.heading, -flight.bank, 'YXZ')); jet.group.quaternion.copy(q); jet.group.position.copy(flight.pos); jet.group.updateMatrixWorld(true);
  jet.cockpit.fit(id, jet.eye); jet.cockpit.fresh = true;
  const foe = (x, z) => ({ alive: true, pos: new THREE.Vector3(x, 2600, z) }), foes = [foe(1800, -3600), foe(-2500, -5200), foe(900, 2800)];
  jet.cockpit.screens.forEach((s, i) => { if (i !== 1) s.g.clearRect?.(); });
  jet.cockpit.update(flight, { enemies: foes, target: foes[0], missiles: [], friends: [], player: { ammo: 6, flares: 12, damage: v.damage ?? 0 }, now: 0, special: { left: 4 } });
  cam.fov = v.fov ?? 58; cam.updateProjectionMatrix(); const e = jet.eye.clone(); if (v.eye) e.add(new THREE.Vector3(...v.eye)); cam.position.copy(e.applyQuaternion(q).add(flight.pos)); cam.quaternion.copy(q).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler((v.pitch ?? -5) * D, -(v.yaw ?? 0) * D, 0, 'YXZ'))); cam.updateMatrixWorld(true);
  ball.position.copy(cam.position); ball.material.uniforms.uSkyLut.value = atmo.texture; ball.material.uniforms.uSunAz.value = atmo.sunAz; ball.material.uniforms.uE.value.fromArray(sun); world.shared.uCamPos.value.copy(cam.position);
  jet.time = v.t ?? 20; jet.shared.uVeilOn.value = v.cloud ? 1 : 0; jet.cockpit.look.uProbe = jet.shared.uProbe; jet.shared.uProbe.value = v.cloud ? soup : plain;
  world.cloudTexture = v.cloud ? cloudOf(v.cloud) : null; ball.material.uniforms.uSoup.value.set(...(v.cloud ?? [0, 0, 0]));
  renderer.setRenderTarget(hdr); renderer.setClearColor(0x000000, 1); renderer.clear(true, true, true);
  jet.render(renderer, cam, world, true, true);
  if (!v.quiet) { const c = renderer.info.render; }
  const name = `${sky}-seat`, own = `${String(i).padStart(2, '0')}`; names.push([own, sky, v.name ?? `${id} ${sky}`]); R.save(path.join(dir, own), w, h);
}
const n0 = Date.now(); R.play();
// graded, on one sheet
fs.writeFileSync(path.join(dir, 'sheet.py'), `
import sys, json; sys.dont_write_bytecode = True; sys.path.insert(0, ${JSON.stringify(path.resolve('tools'))})
import gradelab as g, numpy as np
from PIL import Image, ImageDraw
names, cols = json.loads(sys.argv[1]), int(sys.argv[2]); rows = []
for own, sky, words in names:
    G = {**g.SETS['new'].get('seats', {}).get(sky, {})}; im = Image.fromarray(g.render(g.load(${JSON.stringify(dir)}, own), G)); ImageDraw.Draw(im).text((4, 2), words, fill=(255, 255, 0)); rows.append(np.asarray(im))
while len(rows) % cols: rows.append(np.zeros_like(rows[0]))
Image.fromarray(np.vstack([np.hstack(rows[i:i + cols]) for i in range(0, len(rows), cols)])).save(sys.argv[3], quality=92)
`);
const r = spawnSync('python3', [path.join(dir, 'sheet.py'), JSON.stringify(names), COLS, outFile], { encoding: 'utf8' }); if (r.status) console.log(r.stderr.slice(-1500)); else console.log(outFile, `drawn in ${((Date.now() - n0) / 1000).toFixed(1)} s`);
process.exit(r.status ?? 0);
