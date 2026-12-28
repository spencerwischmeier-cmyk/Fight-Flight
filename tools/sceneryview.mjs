// Pictures of the sea and the land without a browser, so without the queue for one: the game's own shaders and shapes, drawn
// by the machine's software OpenGL (Mesa's llvmpipe, through tools/sceneryview.py). No clouds, aircraft or display (the glow is the game's own: "glow":0 leaves it out; "dump":"shots/lab/x" keeps the raw picture for tools/gradelab.py):
// for looking at water and ground. Works out a whole island's sky in Node, so the first picture takes about four seconds.
//   node tools/sceneryview.mjs shots/x.png '[{"sky":"dusk","at":[25600,900,38400],"heading":20,"pitch":-8,"time":10}, ...]' [w] [h] [cols]
// heading in degrees, 0 looks toward -Z and 90 toward +X, as for the sun; or "look":[x,y,z]. Also "fov", "quality":"smooth", "sharp":0 (without the last pass's sharpening), "set":{"uGlint":0}, "swap":[["old","new"]] (words of a fragment shader changed for that view, to look inside a sum), "without":["trees"].
import * as THREE from 'three';
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const [out, viewsText = '[{}]', w = '844', h = '390', cols = '2'] = process.argv.slice(2);
const views = JSON.parse(viewsText), W = +w, H = +h;
globalThis.window ??= { matchMedia: () => ({ matches: false }), addEventListener() {} };
globalThis.document ??= { addEventListener() {}, querySelector: () => null, getElementById: () => null, documentElement: { style: {} } };

const { game } = await import('../src/game.js');
const { Atmosphere } = await import('../src/atmosphere.js');
const { World } = await import('../src/world.js');
const { FINAL_FRAG, FINAL_VERT, BLOOM_DOWN_FRAG, BLOOM_UP_FRAG, BLOOM_UP_VERT } = await import('../src/shaders.js');
const { Post } = await import('../src/post.js');
const { gradeFor, overSnow, overGround } = await import('../src/grade.js');
const scenery = await import('../src/scenery.js');

const renderer = { setRenderTarget() {}, render() {}, clear() {}, setClearColor() {}, readRenderTargetPixels(t, x, y, a, b, to) { to.fill(128); } };
const atmo = new Atmosphere({ sunElevationDeg: 1.4, sunAzimuthDeg: 20, mieScale: 1.6, msStrength: 1.5 });
const world = new World(renderer, atmo, { clouds: false, shapeSize: 8 });
const scene = new THREE.Scene();
const flight = { pos: new THREE.Vector3(25600, 900, 38400), vel: new THREE.Vector3(), quat: new THREE.Quaternion() };
Object.assign(game, { world, atmo, flight, params: new URLSearchParams(process.env.STILL ? 'still=1' : ''), jet: { scene, studio: false, far: { uCloudTex: { value: null }, uVeilRes: { value: new THREE.Vector2(W, H) }, uCloudDist: { value: null } } } });
scenery.install();
// the photographs of the airfield's ground (src/base-ground.js), which a browser would fetch: unpacked by Python here ("photos":0 in the first view leaves them out)
if (views[0].photos !== 0) {
  const { GROUND } = await import('../src/base-ground.js');
  for (const [k, file] of [['uConcrete', 'runway'], ['uAsphalt', 'apron'], ['uTurf', 'grass'], ['uGravel', 'gravel']]) {
    const r = spawnSync('python3', ['-c', 'import sys;from PIL import Image;sys.stdout.buffer.write(Image.open(sys.argv[1]).convert("RGB").getchannel(0).tobytes())', fileURLToPath(new URL(`../art/${file}.webp`, import.meta.url))], { maxBuffer: 1 << 23 });
    if (r.stdout?.length !== 1024 * 1024) continue;
    const t = new THREE.DataTexture(new Uint8Array(r.stdout), 1024, 1024, THREE.RedFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; GROUND[k].value = t;
  }
}
// (and those of its walls: corrugated sheet, cast concrete, plating; src/base-crew-mesh.js draws them down to 512 the same way)
if (views[0].photos !== 0) {
  const { yardLook } = await import('../src/base-crew-mesh.js'), look = yardLook({ x: 0, z: 0, ax: 1, az: 0, height: 0 }); look.uCrewed.value = 1;
  for (const [k, file] of [['uSteel', 'corrugated'], ['uWall', 'wall'], ['uPlate', 'plating']]) {
    const r = spawnSync('python3', ['-c', 'import sys;from PIL import Image;im=Image.open(sys.argv[1]).convert("RGB").resize((512,512),Image.BOX);sys.stdout.buffer.write(bytes(int(255*(((v/255+.055)/1.055)**2.4 if v>10 else v/3294.6)+.5) for v in im.transpose(Image.FLIP_TOP_BOTTOM).convert("RGBA").tobytes()))', fileURLToPath(new URL(`../art/${file}.webp`, import.meta.url))], { maxBuffer: 1 << 23 });
    if (r.stdout?.length !== 1 << 20) continue;
    const t = new THREE.DataTexture(new Uint8Array(r.stdout), 512, 512); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; look[k].value = t;
  }
}
scene.add(world.makeBackdrop());
// (the photograph of rock, which a page would load by itself)
{ const p = spawnSync('python3', ['-c', "import sys; from PIL import Image; sys.stdout.buffer.write(Image.open(sys.argv[1]).convert('L').tobytes())", fileURLToPath(new URL('../art/crag.webp', import.meta.url))], { maxBuffer: 4e6 }); if (p.stdout?.length === 1048576 && !process.env.NO_ART) { const { unpack } = await import('../src/land-worn.js'); game.scenery.around?.cliff(unpack(p.stdout, 512), 512); } }
// (the pictures of trees: "painted":1 in the first view leaves in what the page paints for itself)
if (!views[0].painted && game.scenery.around) { const { SHEET } = await import('../src/around.js'), p = spawnSync('python3', ['-c', "import sys; from PIL import Image; import numpy as np; a = np.asarray(Image.open(sys.argv[1]).convert('RGB')); h = a.shape[0] // 2; sys.stdout.buffer.write(np.dstack([a[:h], a[h:, :, :1]]).tobytes())", fileURLToPath(new URL('../' + SHEET.file, import.meta.url))], { maxBuffer: 1 << 24 }); if (p.stdout?.length === SHEET.w * SHEET.h * 4) game.scenery.around.leaves(new Uint8Array(p.stdout)); }
// (and what the rain has made of each island, src/land-worn.js: "worn":0 in the first view leaves it out)
if (views[0].worn !== 0 && game.scenery.pictures) {
  const { PICTURES, unpack, fileOf } = await import('../src/land-worn.js');
  { const p = spawnSync('python3', ['-c', 'import sys; from PIL import Image; sys.stdout.buffer.write(Image.open(sys.argv[1]).convert("L").tobytes())', fileURLToPath(new URL('../art/soil-2.webp', import.meta.url))], { maxBuffer: 1 << 23 }); if (p.stdout?.length === 1 << 20) game.scenery.pictures.ground(unpack(p.stdout, 512)); }
  for (const [name, n] of Object.entries(PICTURES)) { const p = spawnSync('python3', ['-c', 'import sys; from PIL import Image; sys.stdout.buffer.write(Image.open(sys.argv[1]).convert("L").tobytes())', fileURLToPath(new URL('../' + fileOf(name), import.meta.url))], { maxBuffer: 1 << 23 }); if (p.stdout?.length === 4 * n * n) game.scenery.pictures.put(name, unpack(p.stdout, n)); }
}
world.resize(W, H);
// (the picture of foam, which a page would load by itself)
{ const { putFoam } = await import('../src/foam.js'), p = spawnSync('python3', ['-c', 'import sys; from PIL import Image; sys.stdout.buffer.write(Image.open(sys.argv[1]).convert("L").tobytes())', fileURLToPath(new URL('../art/foam-2.webp', import.meta.url))], { maxBuffer: 1 << 23 }); if (p.stdout?.length === 1 << 20) putFoam(p.stdout); }

const dir = `/tmp/sceneryview-${process.pid}/`; mkdirSync(dir, { recursive: true });
let files = 0; const known = new Map();
const put = a => { let f = known.get(a); if (!f) { known.set(a, f = `${files++}.bin`); writeFileSync(dir + f, new Uint8Array(a.buffer, a.byteOffset, a.byteLength)); } return f; };
const texture = t => {
  if (!t?.image?.data) return { none: 1 };
  return { file: put(t.image.height === 1 ? t.image.data.slice() : t.image.data), kind: t.image.data.constructor.name, w: t.image.width, h: t.image.height, format: t.format, mips: !!t.generateMipmaps, linear: t.magFilter === THREE.LinearFilter, repeatS: t.wrapS === THREE.RepeatWrapping, repeatT: t.wrapT === THREE.RepeatWrapping, aniso: t.anisotropy };
};
const plain = v => v == null ? { none: 1 } : typeof v === 'number' ? [v] : typeof v === 'boolean' ? [+v] : v.isTexture ? texture(v) : v.toArray ? v.toArray() : Array.isArray(v) || ArrayBuffer.isView(v) ? Array.from(v).flatMap(x => (typeof x === 'number' ? [x] : x.toArray())) : { none: 1 };
const uniforms = u => Object.fromEntries(Object.entries(u).map(([k, x]) => [k, plain(x.value)]));

if (views[0].places) console.log(JSON.stringify({ lighthouses: game.scenery.lighthouses, towns: game.scenery.towns, base: { x: game.scenery.base.x, z: game.scenery.base.z }, falls: game.scenery.gorge.falls }));
if (views[0].towns !== 0) game.scenery.finishTowns?.();      // (the harbour towns, which the game makes a piece a frame)
const frames = [];
for (const v of views) {
  if (v.quality && v.quality !== world.qualityName) world.qualityName = v.quality;
  game.scenery.setSky(v.sky ?? 'dusk');
  const cam = new THREE.PerspectiveCamera(v.fov ?? 52, W / H, 1, 45000), t = v.time ?? 10;
  let a = v.at ?? [25600, 900, 38400];
  if (v.mover) { const { MOVERS, moverAt } = await import('../src/life.js'), m = moverAt(MOVERS[v.mover[0]], t); a = [m.x + v.mover[1], v.mover[2], m.z + v.mover[3]]; v.look = [m.x, v.mover[4] ?? 3, m.z]; }      // (from beside one of life.js's boats)
  // (on the airfield: "field":[u, metres up, v] and "to":[u, metres up, v], in its own metres)
  const onField = q => { const b = game.scenery.base, c = Math.cos(b.heading), s = Math.sin(b.heading); return [b.x + c * q[0] - s * q[2], b.height + q[1], b.z + s * q[0] + c * q[2]]; };
  if (v.field) a = onField(v.field); if (v.to) v.look = onField(v.to);
  cam.position.set(...a);
  if (v.above) cam.position.y = v.above + game.scenery.heightAt(a[0], a[2]);
  const y = (v.heading ?? 20) * Math.PI / 180, p = (v.pitch ?? -8) * Math.PI / 180;
  if (v.look) cam.lookAt(...v.look); else cam.lookAt(cam.position.x + Math.sin(y) * Math.cos(p), cam.position.y + Math.sin(p), cam.position.z - Math.cos(y) * Math.cos(p));
  cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  if (v.jet) (await import('./groundjet.mjs')).stage(v, { scene, game, atmo, world, cam });      // (an aircraft on the runway, with its shadow and lamps)
  flight.pos.copy(cam.position); world.setAir?.(v.air ?? gradeFor(v.sky ?? 'dusk').air ?? world.air);
  if (v.field) flight.pos.y += 900;
  if (v.jet) { flight.pos.set(...onField(v.jet)); flight.quat.setFromEuler(new THREE.Euler(0, -game.scenery.base.heading - Math.PI / 2, 0)); flight.gear = 1; }      // (the jet's shadow, without the jet: [u, up, v])
  const fly = (v.fly ?? 0) / 60, on = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), end = cam.position.clone();      // (`fly`: metres a second it goes ahead meanwhile)
  for (let k = v.run ?? 0; k > 0; k--) { cam.position.copy(end).addScaledVector(on, -fly * k); cam.updateMatrixWorld(); world.render(cam, t - k / 60, 0); }         // (what moves with the frames gets some)
  cam.position.copy(end); cam.updateMatrixWorld();
  if (v.towns !== 0) game.scenery.finishTowns?.();
  world.render(cam, t, 0);
  if (v.with) (await import(v.with)).default({ scene, world, atmo, cam, v, time: t });          // (FOES: ships in the picture, tools/shipsin.mjs)
  const draws = [];
  scene.updateMatrixWorld(true);
  scene.traverseVisible(o => {
    if (!o.geometry || !o.material) return;
    if (!o.material.isShaderMaterial || v.without?.includes(o.name)) return;
    if (o.frustumCulled) {
      const f = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      if (!f.intersectsObject(o)) return;
    }
    const m = o.material, g = o.geometry, attrs = {};
    for (const [k, b] of Object.entries(g.attributes)) attrs[k] = { file: put((b.usage ?? b.data?.usage) === THREE.DynamicDrawUsage ? b.array.slice() : b.array), kind: b.array.constructor.name, size: b.itemSize, norm: b.normalized, each: b.isInstancedBufferAttribute ? 1 : 0 };
    if (o.instanceMatrix) attrs.instanceMatrix = { file: put(o.instanceMatrix.array), kind: 'Float32Array', size: 16, norm: false, each: 1 };
    if (!g.attributes.position) { console.log("(no shape yet: " + o.name + ")"); return; }
    const range = g.drawRange, all = g.index ? g.index.count : g.attributes.position.count, n = Math.min(all - range.start, range.count === Infinity ? all : range.count);
    const inst = o.isInstancedMesh ? o.count : g.isInstancedBufferGeometry ? g.instanceCount : 0;
    draws.push({ name: o.name, raw: !!m.isRawShaderMaterial, vert: m.vertexShader, frag: (v.swap ?? []).reduce((s, [a, b]) => s.replaceAll(a, b), m.fragmentShader), defines: m.defines ?? {}, uniforms: uniforms(m.uniforms), attrs,
      index: g.index ? { file: put(range.start ? g.index.array.subarray(range.start) : g.index.usage === THREE.DynamicDrawUsage ? g.index.array.slice() : g.index.array), kind: g.index.array.constructor.name } : null, count: n, inst, points: !!o.isPoints, model: o.matrixWorld.toArray(),
      see: m.transparent, rank: o === world.backdrop ? 1 : m.blending > THREE.NormalBlending ? 2 : 0, order: o.renderOrder, depthWrite: m.depthWrite, both: m.side === THREE.DoubleSide, back: m.side === THREE.BackSide,
      blend: m.blending === THREE.CustomBlending ? [m.blendSrc, m.blendDst] : m.blending === THREE.AdditiveBlending ? [204, 201] : m.transparent ? [204, 205] : null });
  });
  // (the order main.js draws in: solid, the sea and sky, the land with its see-through shallows, then what is transparent)
  draws.sort((a, b) => a.see - b.see || a.rank - b.rank || a.order - b.order);
  const tri = draws.reduce((s, d) => s + (d.name === 'backdrop' || d.points ? 0 : d.count / 3 * (d.inst || 1)), 0);
  console.log(`${v.sky ?? 'dusk'}: ${draws.length - 1} draw calls, ${Math.round(tri)} triangles (${draws.filter(d => d.name !== 'backdrop').map(d => d.name).join(', ')})`);
  for (const d of draws) for (const [k, x] of Object.entries({ uAround: 1, ...v.set })) if (d.uniforms[k]) d.uniforms[k] = x === null ? { none: 1 } : [x].flat();      // (null: an empty texture. uAround 1 as on the page since round 25: at nought ten rounds of pictures did not show what it painted over all of Harrow)
  const G = overGround(overSnow(gradeFor(v.sky ?? 'dusk'), v.snow ?? 0), v.low ?? (v.jet ? 1 : 0));      // ("snow": 1 is the grade over the cold north)
  const sunU = { uExposure: { value: G.exposure }, uSun: { value: new THREE.Vector4(0, 0, 0.01, 0) }, uSunGlare: { value: new THREE.Vector4() } };      // (the sun in the lens)
  Post.prototype.sunAt.call({ final: { u: sunU }, grade: G, open: G.exposure }, cam, atmo.sunDir, atmo.sunIrradiance(cam.position.y / 1000), world.bgPass.u.uSunDisc.value);
  frames.push({ grade: { uSun: sunU.uSun.value.toArray(), uSunGlare: v.glare === 0 ? [0, 0, 0, 0] : sunU.uSunGlare.value.toArray(), uExposure: [G.exposure * (v.iris ?? 1)], uCurve: [G.black, G.power, G.s[0], G.s[1]], uShade: G.shade, uLight: G.light, uSat: [G.sat], uDull: [G.dull, G.foot], uCorner: [G.corner], uNoise: texture(world.noise), uSharp: [v.sharp ?? G.sharp], uBloomStrength: [v.glow === 0 ? 0 : G.bloom] }, from: G.from, dump: v.dump ? new URL(v.dump, `file://${process.cwd()}/`).pathname : null, sky: v.sky ?? 'dusk', draws, view: cam.matrixWorldInverse.toArray(), proj: cam.projectionMatrix.toArray(), cam: cam.position.toArray(), time: t });
}
writeFileSync(dir + 'scene.json', JSON.stringify({ w: W, h: H, cols: +cols, out, final: FINAL_FRAG, finalVert: FINAL_VERT, down: BLOOM_DOWN_FRAG, up: BLOOM_UP_FRAG, upVert: BLOOM_UP_VERT, frames }));
const r = spawnSync('python3', [fileURLToPath(new URL('./sceneryview.py', import.meta.url)), dir], { stdio: 'inherit' });
rmSync(dir, { recursive: true, force: true });
process.exit(r.status ?? 1);
