// The real aircraft in the real hall without a browser: the game's own Jet with its paint sheets, materials, light, shadows and its twin in the floor, in the hangar's hall (src/hangar-room.js), drawn by the
// real three.js through tools/glrecord.mjs and graded with the hall's own grade by the last pass done again in numpy (tools/gradelab.py). Two pictures of 480 x 225 take some two minutes on a busy machine
// (made after JETS' tools/jetlab.mjs, which does the same out of doors; the paint sheets are kept in shots/crawl, shared with it: PAINT=1 paints afresh). Run tools/hallview.mjs once before: it leaves the floor's marks in shots/hv3.ppm.
// usage: node tools/halljet.mjs shots/x.jpg '[{"id":"sf26","sky":"dusk","from":[4.3,3.7,-23.4],"at":[-0.6,0.4,0],"fov":46,"scheme":"grey","key":3.3,"rim":1500}, ...]' [w] [h] [cols]
//   from, at: metres in the hall (the aircraft stands in its middle, nose toward -Z, the floor at 0); key, rim: how strong the lamps over it and the evening behind it are (KEY, RIM in src/hangar-works.js)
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
const { Jet } = await import('../src/jet.js'), { Atmosphere } = await import('../src/atmosphere.js'), { SKIES, duskFrom } = await import('../src/sky.js'), { game } = await import('../src/game.js'), { makeNoise2D } = await import('../src/textures.js'), { shapeHere, wantShape } = await import('../src/aircraft/index.js').then(m => m, () => ({}));
const atmo = new Atmosphere({ sunElevationDeg: 1.4, sunAzimuthDeg: 20, mieScale: 1.6, msStrength: 1.5 }), params = { dusk: duskFrom(atmo), ...SKIES }, noise = makeNoise2D();      // (dusk is the sky main.js begins with: it stands in no list)
const hdr = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: true });
const one = new THREE.Data3DTexture(new Uint8Array(4), 1, 1, 1); one.needsUpdate = true;
const sun = [0, 0, 0], world = { shared: { uSunDir: { value: atmo.sunDir }, uCamPos: { value: new THREE.Vector3() } }, field: { uShape: { value: one }, uDetail: { value: one }, uWeather: { value: null }, uDrift: { value: new THREE.Vector3() } }, noise, sunAtCamera: sun, cloudTexture: null, width: w, height: h, cloudRT: { textures: [null, null] }, hdr };
game.params ??= new URLSearchParams('still=1'); game.scenery = { sky: 'noon', wet: 0 }; game.started = true;
const first = views[0].id ?? 'sf26'; if (wantShape) for (const v of views) await wantShape(v.id ?? 'sf26');
const jet = new Jet(renderer, world, atmo, first); jet.probe.render = () => {}; 
const plain = new THREE.DataTexture(new Uint8Array([255, 128, 0, 255]), 1, 1); plain.needsUpdate = true;
const D = Math.PI / 180, cam = new THREE.PerspectiveCamera(52, w / h, 0.04, 2000), names = [];
const flight = { vel: new THREE.Vector3(0, 0, -1), pos: new THREE.Vector3(), heading: 0, pitch: 0, bank: 0, speed: 230, g: 1.2, spool: 0.3, boost: 0, brake: 0, stickX: 0, stickY: 0, quat: new THREE.Quaternion() };

const { HangarRoom, shadeOf, SHADE, SHADE_WIDE } = await import('../src/hangar-room.js'), { LIGHT } = await import('../src/hangar-room-light.js'), { OUTLINES } = await import('../src/hangar-outlines.js'), { GRADES } = await import('../src/grade.js'), root = path.resolve(import.meta.dirname, '..') + '/';
const raw = (f, n) => { const r = spawnSync('python3', ['-c', `from PIL import Image; import sys; i=Image.open('${root}${f}').convert('RGBA'); ${n ? `i=i.resize((${n},${n}));` : ''} sys.stdout.buffer.write(i.size[0].to_bytes(4,'little')+i.size[1].to_bytes(4,'little')+i.tobytes())`], { maxBuffer: 1 << 26 }), b = r.stdout; return { width: b.readUInt32LE(0), height: b.readUInt32LE(4), data: new Uint8Array(b.subarray(8)) }; };
const turned = p => { const o = new Uint8Array(p.data.length), l = p.width * 4; for (let y = 0; y < p.height; y++) o.set(p.data.subarray(y * l, (y + 1) * l), (p.height - 1 - y) * l); return { ...p, data: o }; };
jet.setStudio(true); const room = new HangarRoom(jet); room.has = { light: turned(raw('art/hangar-light-2.webp')), sheet: turned(raw('art/corrugated.webp', 512)), grain: raw('art/apron.webp', 512), lit: new Uint8Array(Buffer.from(LIGHT, 'base64')), marks: raw('shots/hv3.ppm') }; room.has.grain = { ...room.has.grain, data: room.has.grain.data.filter((_, i) => i % 4 === 0) }; room._build(); room.ok = true;
const mask = (id, box, zc) => { const n = SHADE, m = new Float32Array(n * n), xy = (OUTLINES[id] ?? OUTLINES.dl9).match(/-?\d*\.?\d+/g).map(Number), X = xy.filter((_, i) => !(i & 1)), Y = xy.filter((_, i) => i & 1), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), P = X.map((x, i) => [box.min.x + (Y[i] - y0) / (y1 - y0) * (box.max.x - box.min.x), box.max.z - (x - x0) / (x1 - x0) * (box.max.z - box.min.z) - zc]);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i + 0.5) * SHADE_WIDE / n - SHADE_WIDE / 2, z = (j + 0.5) * SHADE_WIDE / n - SHADE_WIDE / 2; let inn = 0; for (let a = 0, b = P.length - 1; a < P.length; b = a++) if ((P[a][1] > z) !== (P[b][1] > z) && x < (P[b][0] - P[a][0]) * (z - P[a][1]) / (P[b][1] - P[a][1]) + P[a][0]) inn ^= 1; m[j * n + i] = inn; } return m; };
let sky = null;
for (const [i, v] of views.entries()) {
  const id = v.id ?? 'sf26', want = v.sky ?? 'dusk'; if (sky !== want) { sky = want; game.scenery.sky = sky; if (params[sky]) atmo.use(sky, params[sky]); else atmo.update(); }
  if (jet.airframe !== id) jet.setAirframe(id); jet.job = null; { const [c, o, n] = sheet(id, v.scheme ?? 'grey'), m = jet.mats.skin; m.map = c; m.roughnessMap = m.metalnessMap = o; m.normalMap = n; }
  flight.pos.set(0, 2600, 0); jet.group.position.copy(flight.pos); try { jet.update(1 / 60, flight); jet.update(1 / 60, flight); } catch (e) { console.log('update:', e.message); }
  jet.group.updateMatrixWorld(true); room.shadeFor = null; room.day(); room.frame(1 / 60, h); jet.time = 20 + i;
  { const box = jet.model.size.box, z = (box.min.z + box.max.z) / 2, t = new THREE.DataTexture(shadeOf(mask(id, box, z)), SHADE, SHADE); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; room.U.uShade.value = t; }
  const S = jet.stage.group; S.updateWorldMatrix(true, false); const g = room.rim;
  jet.sun.intensity = 0.05 + (v.key ?? 4.6); jet.burn.color.setRGB(...g.color); jet.burn.intensity = (v.rim ?? 1500) * g.strength; jet.burn.position.set(...g.at).applyQuaternion(jet.group.quaternion).add(jet.group.position);
  cam.fov = v.fov ?? 46; cam.near = 0.5; cam.updateProjectionMatrix(); const put = a => new THREE.Vector3(...a).applyMatrix4(S.matrixWorld); cam.position.copy(put(v.from ?? [4.3, 3.7, -23.4])); cam.up.set(0, 1, 0); cam.lookAt(put(v.at ?? [-0.6, 0.4, 0])); cam.updateMatrixWorld(true); world.shared.uCamPos.value.copy(cam.position);
  jet.shared.uVeilOn.value = 0; jet.shared.uProbe.value = plain; renderer.setRenderTarget(hdr); renderer.setClearColor(0x000000, 1); renderer.clear(true, true, true); renderer.shadowMap.enabled = true;
  try { jet.render(renderer, cam, world, true, false); } catch (e) { console.log('render:', e.stack.slice(0, 500)); }
  const own = 'h' + String(i).padStart(2, '0'); names.push([own, 'hall', v.name ?? `${id} ${sky}`]); R.save(path.join(dir, own), w, h);
}
const { from: glow, ...G9 } = GRADES.hall, GRADE9 = JSON.stringify({ ...G9, lo: glow[0], hi: glow[1], finest: 1, meter: 0 });
const n0 = Date.now(); R.play();
// graded, on one sheet
fs.writeFileSync(path.join(dir, 'sheet.py'), `
import sys, json; sys.dont_write_bytecode = True; sys.path.insert(0, ${JSON.stringify(path.resolve('tools'))})
import gradelab as g, numpy as np
from PIL import Image, ImageDraw
names, cols = json.loads(sys.argv[1]), int(sys.argv[2]); rows = []
for own, sky, words in names:
    G = json.loads(sys.argv[4]); im = Image.fromarray(g.render(g.load(${JSON.stringify(dir)}, own), G)); ImageDraw.Draw(im).text((4, 2), words, fill=(255, 255, 0)); rows.append(np.asarray(im))
while len(rows) % cols: rows.append(np.zeros_like(rows[0]))
Image.fromarray(np.vstack([np.hstack(rows[i:i + cols]) for i in range(0, len(rows), cols)])).save(sys.argv[3], quality=92)
`);
const r = spawnSync('python3', [path.join(dir, 'sheet.py'), JSON.stringify(names), COLS, outFile, GRADE9], { encoding: 'utf8' }); if (r.status) console.log(r.stderr.slice(-1500)); else console.log(outFile, `drawn in ${((Date.now() - n0) / 1000).toFixed(1)} s`);
process.exit(r.status ?? 0);
