// Any aircraft from OUTSIDE as the game itself draws it, without a browser and without its queue: the game's own Jet with its real paint sheets, materials, light, shadows and
// nooks, drawn by the real three.js through tools/glrecord.mjs, one sample a dot, then the game's own last pass in Python (tools/gradelab.py: sharpening, edge smoothing, grade).
// Behind it the sky of that hour and a flat sea. Some four seconds a picture, and ten the first time an aircraft is painted (kept in shots/crawl, shared with tools/crawl.mjs;
// PAINT=1 paints afresh, after a change to an outline or to the painter).
// usage: node tools/jetlab.mjs shots/x.jpg '[{"id":"sj50","from":[6.5,5,21],"at":[0,0.4,0],"fov":44,"sky":"noon","heading":20,"bank":10,"climb":3,"scheme":"grey","gear":0,"wet":0}, ...]' [w] [h] [cols]
//   from, at: metres in the aircraft's own coordinates (nose toward -Z), as in tools/lookreal.mjs ; "off": ["shadow", "normal"] leaves the shadows or the sheet of bumps out ; "who": 1 names what draws each lonely dark dot (TOP=3 places a mesh, DEEP=25 every 25th dot in full, FINE=1 with uv and face)
//   "burn": 1 lights the afterburner (round 26) ;
//   "damage": 95 tears and scorches it ; "g": 8 bends the wings, "input": {"flap":1,"pitch":-0.5} turns the moving parts (docs/AIRCRAFT.md, "Moving parts") ;
//   "set": "JavaScript with jet, cam, THREE, renderer" run before the picture ; the plain numbers stay as shots/jetlab/NN.hdr
import * as THREE from 'three'; import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
import { record, drawnCanvas } from './glrecord.mjs';
const crawl = path.resolve('shots/crawl'); fs.mkdirSync(crawl, { recursive: true });
const [, , outFile, viewsText = '[{}]', W = '640', H = '300', COLS = '2'] = process.argv, views = JSON.parse(viewsText), w = +W, h = +H, dir = path.resolve('shots/jetlab'); fs.mkdirSync(dir, { recursive: true });
globalThis.document = { createElement: () => drawnCanvas(), createElementNS: () => drawnCanvas(), addEventListener() {}, body: { classList: { contains: () => false } } }; globalThis.self ??= globalThis; globalThis.window ??= { addEventListener() {}, matchMedia: () => ({ matches: false }), devicePixelRatio: 1 };
// (the paint, by a process of its own: it brings another stand-in page)
const sheet = (id, scheme) => { const f = path.join(crawl, id + scheme); if (process.env.PAINT || !fs.existsSync(f + 'n.raw')) { const r = spawnSync('node', ['--input-type=module', '-e', `import fs from 'node:fs'; const { sheetsOf } = await import(${JSON.stringify(path.resolve(import.meta.dirname, 'paintsvg.mjs'))}); const q = await sheetsOf(${JSON.stringify(id)}, ${JSON.stringify(scheme)}); for (const n of ['c', 'o', 'n']) fs.writeFileSync(${JSON.stringify(f)} + n + '.raw', q[n]);`], { encoding: 'utf8' }); if (r.status) console.log(r.stderr.slice(-800)); }
  return ['c', 'o', 'n'].map(n => { const d = fs.readFileSync(f + n + '.raw'), k = Math.round(Math.sqrt(d.length / 4)), t = new THREE.DataTexture(new Uint8Array(d), k, k); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; if (n === 'c') t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; }); };
const R = record(dir), renderer = new THREE.WebGLRenderer({ canvas: R.canvas, context: R.gl }); renderer.debug.checkShaderErrors = false; renderer.autoClear = false;
renderer.toneMapping = THREE.NoToneMapping;
const { Jet } = await import('../src/jet.js'), { wearHurt, hurtStage } = await import('../src/aircraft/hurt.js'), { Atmosphere } = await import('../src/atmosphere.js'), { SKIES, duskFrom } = await import('../src/sky.js'), { game } = await import('../src/game.js'), { makeNoise2D } = await import('../src/textures.js'), { shapeHere, wantShape } = await import('../src/aircraft/index.js').then(m => m, () => ({}));
const atmo = new Atmosphere({ sunElevationDeg: 1.4, sunAzimuthDeg: 20, mieScale: 1.6, msStrength: 1.5 }), params = { dusk: duskFrom(atmo), ...SKIES }, noise = makeNoise2D();      // (dusk is the sky main.js begins with: it stands in no list)
const hdr = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: true });
const one = new THREE.Data3DTexture(new Uint8Array(4), 1, 1, 1); one.needsUpdate = true;
const sun = [0, 0, 0], world = { shared: { uSunDir: { value: atmo.sunDir }, uCamPos: { value: new THREE.Vector3() } }, field: { uShape: { value: one }, uDetail: { value: one }, uWeather: { value: null }, uDrift: { value: new THREE.Vector3() } }, noise, sunAtCamera: sun, cloudTexture: null, width: w, height: h, cloudRT: { textures: [null, null] }, hdr };
game.params ??= new URLSearchParams('still=1'); game.scenery = { sky: 'noon', wet: 0 }; game.started = true;
// (`mist`: 0 to 1, the vapour over the wings: its lumps are out of the picture of smoke, which a page would load by itself)
if (views.some(v => v.mist)) { const { putSmoke } = await import('../src/smoke-picture.js'), p = spawnSync('python3', ['-c', "import sys, numpy as np; from PIL import Image; P = np.asarray(Image.open(sys.argv[1]).convert('L')); N = 1024; sys.stdout.buffer.write(np.stack([P[:N, :N], P[:N, N:], P[N:, :N], P[N:, N:]], -1).tobytes())", path.resolve(import.meta.dirname, '../art/smoke.webp')], { maxBuffer: 1 << 24 }); if (p.stdout?.length === 1 << 22) putSmoke(new Uint8Array(p.stdout)); else console.log('no picture of smoke', String(p.stderr).slice(0, 200)); }
const first = views[0].id ?? 'sf26'; if (wantShape) for (const v of views) await wantShape(v.id ?? 'sf26');
const jet = new Jet(renderer, world, atmo, first); jet.probe.render = () => {}; 
const plain = new THREE.DataTexture(new Uint8Array([255, 0, 0, 255]), 1, 1); plain.needsUpdate = true;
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
const seen = [];      // (`who` 1: what a ray through each lonely dark dot hits, printed by mesh and place)
views.unshift({ ...views[0], skip: 1 });      // (the first picture of all still wears its first coat: drawn and thrown away)
for (const [i, v] of views.entries()) {
  const id = v.id ?? 'sf26', want = v.sky ?? 'noon';
  if (sky !== want) { sky = want; game.scenery.sky = sky; if (params[sky]) atmo.use(sky, params[sky]); else atmo.update(); jet.scene.environmentIntensity = params[sky]?.env ?? 2.6; jet.skyChanged(params[sky]?.water, sky); }
  game.scenery.wet = v.wet ?? 0; atmo.sunIrradiance(3, sun);
  if (jet.airframe !== id) { jet.setAirframe(id); } if (jet.job) { const { runSteps } = await import('../src/jet.js'); let g = 0; while (jet.job && g++ < 1) { jet.job = null; } }
  { const [c, o, n] = sheet(id, v.scheme ?? 'grey'), m = jet.mats.skin; m.map = c; m.roughnessMap = m.metalnessMap = o; m.normalMap = n; const { finishSkin } = await import('../src/jet-paint.js'), { paintFor } = await import('../src/paint-own.js'), look = paintFor(v.scheme ?? 'grey', id); if (look) finishSkin(m, look, jet.model.paint); }      // (round 26: matt, satin or gloss as the paint says; until then every paint wore the factory coat's)
  flight.heading = -(v.heading ?? 0) * D; flight.pitch = (v.climb ?? 2) * D; flight.bank = (v.bank ?? 0) * D; flight.speed = v.speed ?? 230; flight.pos.set(0, v.height ?? 2600, 0); flight.stickX = v.stickX ?? 0; flight.stickY = v.stickY ?? 0;
  const q = flight.quat.setFromEuler(new THREE.Euler(flight.pitch, flight.heading, -flight.bank, 'YXZ')); jet.group.quaternion.copy(q); jet.group.position.copy(flight.pos); jet.group.updateMatrixWorld(true);
  flight.g = v.g ?? 1.2; flight.spool = v.burn ?? 0.3; flight.boost = v.burn ?? 0; jet.burner.fresh = true; flight.buffet = 0; jet.inputs.fresh = jet.flex.fresh = true; flight.brake = v.brake ?? 0; flight.gear = v.gear ?? 0; if (v.input) { const I = v.input, was = jet.inputs.update; jet.inputs.update = function (dt, f) { const n = was.call(this, dt, f); return Object.assign(n, I); }; jet.labUndo = () => { jet.inputs.update = was; }; } try { jet.inputs.gearNow?.(flight.gear); jet.update(1 / 60, flight); } catch { /* (there is no camera behind it and no wind here: the parts are posed before it asks) */ }
  jet.labUndo?.(); jet.labUndo = null; jet.group.quaternion.copy(q); jet.group.position.copy(flight.pos); jet.group.updateMatrixWorld(true);
  cam.fov = v.fov ?? 44; cam.near = 0.5; cam.updateProjectionMatrix(); const put = (p, a) => p.set(...a).applyQuaternion(q).add(flight.pos), look = put(new THREE.Vector3(), v.at ?? [0, 0.4, 0]); put(cam.position, v.from ?? [6.5, 5, 21]); cam.up.set(0, 1, 0); cam.lookAt(look); cam.updateMatrixWorld(true);
  ball.position.copy(cam.position); ball.material.uniforms.uSkyLut.value = atmo.texture; ball.material.uniforms.uSunAz.value = atmo.sunAz; ball.material.uniforms.uE.value.fromArray(sun); world.shared.uCamPos.value.copy(cam.position);
  if (v.damage || jet.hurt.value) { jet.hurt.show((v.damage ?? 0) / 100, 9, 1); wearHurt(jet, hurtStage(v.damage ?? 0), 1); }      // (`damage` 95: holes and soot, all there at once)
  jet.time = v.t ?? 20; jet.shared.uVeilOn.value = v.cloud ? 1 : 0; jet.shared.uProbe.value = v.cloud ? soup : plain;
  world.cloudTexture = v.cloud ? cloudOf(v.cloud) : null; ball.material.uniforms.uSoup.value.set(...(v.cloud ?? [0, 0, 0]));
  renderer.setRenderTarget(hdr); renderer.setClearColor(0x000000, 1); renderer.clear(true, true, true);
  renderer.shadowMap.enabled = !v.off?.includes('shadow'); if (v.off?.includes('normal')) jet.mats.skin.normalMap = null;
  if (v.mist) { jet.vapour.visible = !!jet.vapour.userData.ok; jet.vapour.material.uniforms.uAmount.value = v.mist; }
  if (v.set) new Function('jet', 'cam', 'THREE', 'renderer', 'world', v.set)(jet, cam, THREE, renderer, world);
  jet.render(renderer, cam, world, true, false);
  if (!v.quiet) { const c = renderer.info.render; }
  if (v.skip) continue;
  if (v.who) { const meshes = []; jet.scene.traverse(o => { if (o.isMesh && o.geometry?.attributes.position && !o.isInstancedMesh && !/^(surfaces|wheels|flame|the jet's|backdrop|vapour)/.test(o.name) && o !== ball && !(v.gear ? false : /Leg|Foot|Tyre|Pin|Bush|darkWells|wellFrames|launchBar/.test(o.name))) { o.updateWorldMatrix(true, false); let u = true; for (let p = o; p; p = p.parent) if (!p.visible) u = false; if (u) meshes.push([o, o.matrixWorld.clone(), o.name, o.material]); } }); seen.push({ i, meshes, cam: cam.clone(), inv: jet.group.matrixWorld.clone().invert() }); }
  const name = `${sky}-out`, own = `${String(i).padStart(2, '0')}`; names.push([own, sky, v.name ?? `${id} ${sky}`]); R.save(path.join(dir, own), w, h);
}
const n0 = Date.now(); R.play();
for (const { i, meshes, cam, inv } of seen) {
  const d = new Uint16Array(fs.readFileSync(path.join(dir, String(i).padStart(2, '0') + '.hdr')).buffer.slice(0)), L = new Float32Array(w * h), off = d.length - w * h * 4; for (let k = 0; k < w * h; k++) L[k] = 0.21 * THREE.DataUtils.fromHalfFloat(d[off + k * 4]) + 0.72 * THREE.DataUtils.fromHalfFloat(d[off + k * 4 + 1]) + 0.07 * THREE.DataUtils.fromHalfFloat(d[off + k * 4 + 2]);
  const ray = new THREE.Raycaster(), sum = {}, p = new THREE.Vector2(); let all = 0;
  for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) { const c = L[y * w + x]; let thin = false; for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) for (const r of [1, 2]) { const a = L[(y + dy) * w + x + dx], b = L[(y - dy * r) * w + x - dx * r]; if (c < 0.38 * Math.min(a, b)) thin = true; }
    if (!thin) continue; p.set((x + 0.5) / w * 2 - 1, (y + 0.5) / h * 2 - 1); ray.setFromCamera(p, cam); ray.layers.enableAll(); const hits = []; for (const [m, M, name, mat] of meshes) { const was = m.matrixWorld.clone(), l = m.layers.mask; m.matrixWorld.copy(M); m.layers.mask = 1; m.raycast(ray, hits); m.matrixWorld.copy(was); m.layers.mask = l; }
    hits.sort((a, b) => a.distance - b.distance); const q = hits.find(q => !/canopy/.test(q.object.name)); if (!q) { sum.none = (sum.none ?? 0) + 1; continue; } all++; const at = q.point.clone().applyMatrix4(inv), black = q.uv && q.uv.x > 0.93 && q.uv.y > 0.952, k = `${q.object.name}${black ? ' BLACK' : ''} uv ${q.uv?.x.toFixed(2)},${q.uv?.y.toFixed(2)} n ${q.face.normal.toArray().map(x => x.toFixed(1))} at ${Math.abs(at.x).toFixed(1)},${at.y.toFixed(1)},${(Math.round(at.z * 2) / 2).toFixed(1)}`.replace(process.env.FINE ? /$^/ : / n .* at/, ' at').replace(process.env.FINE ? /$^/ : /uv \S+ /, ''); const short = `${q.object.name.replace(/[RL]$/, '')}${black ? ' BLACK' : ''}`; if (process.env.DEEP && all % +process.env.DEEP === 0) { const N = q.object.geometry.attributes.normal, f = q.face; console.log('  dot', x, h - 1 - y, 'light', c.toFixed(4), hits.slice(0, 3).map(t => `${t.object.name}@${t.distance.toFixed(3)} uv ${t.uv?.x.toFixed(2)},${t.uv?.y.toFixed(2)} at ${t.point.clone().applyMatrix4(inv).toArray().map(x => x.toFixed(3))}`).join(' | '), 'n', [f.a, f.b, f.c].map(i => [N.getX(i), N.getY(i), N.getZ(i)].map(x => x.toFixed(2)).join()).join(' ; ')); } (sum[short] ??= { n: 0, at: {} }).n++; sum[short].at[k] = (sum[short].at[k] ?? 0) + 1; }
  console.log(names.find(n => +n[0] === i)[2], 'dark dots', all, 'sky', sum.none ?? 0); for (const [k, q] of Object.entries(sum).filter(([k]) => k !== 'none').sort((a, b) => b[1].n - a[1].n).slice(0, 14)) console.log('  ', k, q.n, '|', Object.entries(q.at).sort((a, b) => b[1] - a[1]).slice(0, +(process.env.TOP ?? 3)).map(([a, n]) => `${n}x ${a}`).join(' | '));
}
// graded, on one sheet
fs.writeFileSync(path.join(dir, 'sheet.py'), `
import sys, json; sys.dont_write_bytecode = True; sys.path.insert(0, ${JSON.stringify(path.resolve('tools'))})
import gradelab as g, numpy as np
from PIL import Image, ImageDraw
names, cols = json.loads(sys.argv[1]), int(sys.argv[2]); rows = []
for own, sky, words in names:
    G = {**g.SETS['new'].get(sky, {})}; im = Image.fromarray(g.render(g.load(${JSON.stringify(dir)}, own), G)); ImageDraw.Draw(im).text((4, 2), words, fill=(255, 255, 0)); rows.append(np.asarray(im))
while len(rows) % cols: rows.append(np.zeros_like(rows[0]))
Image.fromarray(np.vstack([np.hstack(rows[i:i + cols]) for i in range(0, len(rows), cols)])).save(sys.argv[3], quality=92)
`);
const r = spawnSync('python3', [path.join(dir, 'sheet.py'), JSON.stringify(names), COLS, outFile], { encoding: 'utf8' }); if (r.status) console.log(r.stderr.slice(-1500)); else console.log(outFile, `drawn in ${((Date.now() - n0) / 1000).toFixed(1)} s`);
process.exit(r.status ?? 0);
