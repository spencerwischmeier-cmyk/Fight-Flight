// Pictures of the carrier's deck without a browser (tools/sceneryview.mjs with the ship put in it; her hull in the deck's own material
// instead of its own): node tools/deckview.mjs shots/x.png '[{"at":[3,20,-60],"look":[9,21,-44],"fov":38,"sky":"dusk","stand":2}]' [w] [h] [cols]
// `at` and `look` are in the ship's own metres (bow -z, starboard +x, the deck at 19). "turn": the ship's heading in degrees; "shot": seconds since the
// catapult fired; "stand": 1 to have an aircraft on the catapult, "trap": seconds since the wire; "wet": 0 to 1; "photo":0 leaves the photograph out.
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
const { gradeFor } = await import('../src/grade.js');
const scenery = await import('../src/scenery.js');

const renderer = { setRenderTarget() {}, render() {}, clear() {}, setClearColor() {}, readRenderTargetPixels(t, x, y, a, b, to) { to.fill(128); } };
const atmo = new Atmosphere({ sunElevationDeg: 1.4, sunAzimuthDeg: 20, mieScale: 1.6, msStrength: 1.5 });
const world = new World(renderer, atmo, { clouds: false, shapeSize: 8 });
const scene = new THREE.Scene();
const flight = { pos: new THREE.Vector3(25600, 900, 38400), vel: new THREE.Vector3(), quat: new THREE.Quaternion() };
Object.assign(game, { world, atmo, flight, params: new URLSearchParams(process.env.STILL ? 'still=1' : ''), jet: { scene, studio: false, far: { uCloudTex: { value: null }, uVeilRes: { value: new THREE.Vector2(W, H) }, uCloudDist: { value: null } } } });
scenery.install();
scene.add(world.makeBackdrop());
world.resize(W, H);
// (the picture of foam, which a page would load by itself)
{ const { putFoam } = await import('../src/foam.js'), p = spawnSync('python3', ['-c', 'import sys; from PIL import Image; sys.stdout.buffer.write(Image.open(sys.argv[1]).convert("L").tobytes())', fileURLToPath(new URL('../art/foam-2.webp', import.meta.url))], { maxBuffer: 1 << 23 }); if (p.stdout?.length === 1 << 20) putFoam(p.stdout); }
const { DeckClose } = await import('../src/carrier-deck.js'), { buildCarrierHull, buildCarrierPiece, DECK } = await import('../src/carrier-shape.js'), { Kit, outline, aircraft } = await import('../src/carrier-deck-shape.js'), { Sprites } = await import('../src/effects.js'), { readFileSync, existsSync } = await import('node:fs');
const ship = { on: true, pos: new THREE.Vector3(25600, 0, 38400), heading: 0, speed: 9, body: new THREE.Matrix4(), inv: new THREE.Matrix4(), squad: {}, lights: { value: 1 }, age: 0, C: { player: { pos: new THREE.Vector3(), dead: false } }, hull: { geometry: buildCarrierHull() }, simple: { geometry: buildCarrierHull(true) }, toWorld: (p, o) => o.set(p[0], p[1], p[2]).applyMatrix4(ship.body), toShip: (p, o) => o.copy(p).applyMatrix4(ship.inv) };
const farU = { uCloudTex: { value: null }, uVeilRes: { value: new THREE.Vector2(W, H) }, uCloudDist: { value: new THREE.DataTexture(new Float32Array([1e9, 0, 0, 1]), 1, 1, THREE.RGBAFormat, THREE.FloatType) }, uHaze: { value: new THREE.Vector3(0.5, 0.5, 0.5) }, uSmoke: { value: new THREE.Vector3(1, 1, 1) } };
game.jet.sun = null; const close = new DeckClose(ship, farU); { const t = performance.now(); for (const _ of close.steps()) void _; console.log('built in', Math.round(performance.now() - t), 'ms;', close.meshes.map(m => m.name + ' ' + (m.triangles ?? (m.geometry.index?.count ?? 0) / 3)).join(', ')); }
scene.add(...close.meshes);
const recol = g => { const n = g.attributes.position.count, c = new Uint8Array(n * 4), C = g.attributes.color.array, T = g.attributes.aTag?.array; for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) c[i * 4 + k] = 255 * Math.sqrt(Math.min(1, C[i * 3 + k])); c[i * 4 + 3] = T && T[i * 2 + 1] > 0.3 ? 3 : 0; } const o = new THREE.BufferGeometry(); o.setAttribute('position', g.attributes.position); o.setAttribute('normal', g.attributes.normal); o.setAttribute('aCol', new THREE.BufferAttribute(c, 4, true)); o.setIndex(g.index); return o; };
const hullMesh = new THREE.Mesh(close.bare, close.steel), shields = [-1, 0, 1].map(k => { const m = new THREE.Mesh(recol(buildCarrierPiece('shield')), close.fit.material); m.position.set(DECK.cat.x + k * 3.62, DECK.y - 0.1, DECK.shieldZ); return m; }), group = new THREE.Group(); group.add(hullMesh, ...shields); scene.add(group); for (const m of group.children) m.frustumCulled = false;
for (const m of shields) { m.updateMatrix(); const g = m.geometry.clone(); g.rotateX(52 * Math.PI / 180); g.applyMatrix4(m.matrix); m.geometry = g; m.position.set(0, 0, 0); }
for (const z of DECK.wires) for (const q of [1, -1]) { const g = recol(buildCarrierPiece('wire')), c = Math.cos(DECK.angle), n = Math.sin(DECK.angle), a = [DECK.run.x0 - (DECK.run.z0 - z) * Math.tan(DECK.angle), DECK.y + 0.14, z], b = [a[0] + q * 16 * c, DECK.y + 0.1, z - q * 16 * n], d = a.map((v, i) => v - b[i]), m = new THREE.Mesh(g, close.fit.material); m.frustumCulled = false; g.scale(1, 1, Math.hypot(...d)); g.lookAt(new THREE.Vector3(-d[0], -d[1], -d[2])); g.translate(...b); group.add(m); }          // (the four wires, at rest)
const J = new Kit(); for (const _ of aircraft(J, outline('sf26', 0), 0, 0, 0, 0, 5)) void _; const jetMesh = new THREE.Mesh(J.done(), close.fit.material); jetMesh.frustumCulled = false; group.add(jetMesh);
const { buildWake, wakeMaterial, force, foamLight } = await import('../src/carrier-wake.js'), wakeMesh = new THREE.Mesh(buildWake([[0, -141, 19.2, 291, 1750]]), wakeMaterial(farU)); wakeMesh.name = 'carrier wake'; wakeMesh.renderOrder = 3; wakeMesh.frustumCulled = false; group.add(wakeMesh);
const puffs = new Sprites(400, farU, world.noise); scene.add(puffs.mesh ?? new THREE.Mesh(puffs.geometry, puffs.material)); const photo = existsSync('/tmp/deckphoto.bin') ? new THREE.DataTexture(new Uint8Array(readFileSync('/tmp/deckphoto.bin')), 1024, 1024) : null; if (photo) { photo.wrapS = photo.wrapT = THREE.RepeatWrapping; photo.generateMipmaps = true; photo.magFilter = THREE.LinearFilter; }

const dir = `/tmp/sceneryview-${process.pid}/`; mkdirSync(dir, { recursive: true });
let files = 0; const known = new Map();
const put = a => { let f = known.get(a); if (!f) { known.set(a, f = `${files++}.bin`); writeFileSync(dir + f, new Uint8Array(a.buffer, a.byteOffset, a.byteLength)); } return f; };
const texture = t => {
  if (!t?.image?.data) return { none: 1 };
  return { file: put(t.image.data), kind: t.image.data.constructor.name, w: t.image.width, h: t.image.height, format: t.format, mips: !!t.generateMipmaps, linear: t.magFilter === THREE.LinearFilter, repeatS: t.wrapS === THREE.RepeatWrapping, repeatT: t.wrapT === THREE.RepeatWrapping };
};
const plain = v => v == null ? { none: 1 } : typeof v === 'number' ? [v] : typeof v === 'boolean' ? [+v] : v.isTexture ? texture(v) : v.toArray ? v.toArray() : Array.isArray(v) || ArrayBuffer.isView(v) ? Array.from(v).flatMap(x => (typeof x === 'number' ? [x] : x.toArray())) : { none: 1 };
const uniforms = u => Object.fromEntries(Object.entries(u).map(([k, x]) => [k, plain(x.value)]));

if (views[0].places) console.log(JSON.stringify({ lighthouses: game.scenery.lighthouses, towns: game.scenery.towns, base: { x: game.scenery.base.x, z: game.scenery.base.z }, falls: game.scenery.gorge.falls }));
const frames = [];
for (const v of views) {
  if (v.quality && v.quality !== world.qualityName) world.qualityName = v.quality;
  game.scenery.setSky(v.sky ?? 'dusk');
  const cam = new THREE.PerspectiveCamera(v.fov ?? 52, W / H, 0.3, 45000), t = v.time ?? 10;
  let a = v.at ?? [25600, 900, 38400];
  if (v.mover) { const { MOVERS, moverAt } = await import('../src/life.js'), m = moverAt(MOVERS[v.mover[0]], t); a = [m.x + v.mover[1], v.mover[2], m.z + v.mover[3]]; v.look = [m.x, v.mover[4] ?? 3, m.z]; }      // (from beside one of life.js's boats)
  cam.position.set(...a);
  ship.heading = (v.turn ?? 0) * Math.PI / 180; ship.body.makeRotationY(ship.heading).setPosition(ship.pos); ship.inv.copy(ship.body).invert(); group.matrixAutoUpdate = false; group.matrix.copy(ship.body); ship.lights.value = v.lights ?? (['night', 'dusk', 'storm'].includes(v.sky ?? 'dusk') ? 1 : 0.2);
  cam.position.applyMatrix4(ship.body); if (v.look) v.look = new THREE.Vector3(...v.look).applyMatrix4(ship.body).toArray();
  if (v.above) cam.position.y = v.above + game.scenery.heightAt(a[0], a[2]);
  const y = (v.heading ?? 20) * Math.PI / 180, p = (v.pitch ?? -8) * Math.PI / 180;
  if (v.look) cam.lookAt(...v.look); else cam.lookAt(cam.position.x + Math.sin(y) * Math.cos(p), cam.position.y + Math.sin(p), cam.position.z - Math.cos(y) * Math.cos(p));
  cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  flight.pos.copy(cam.position);
  for (let k = v.run ?? 0; k > 0; k--) world.render(cam, t - k / 60, 0);         // (what moves with the frames gets some)
  world.render(cam, t, 0);
  {
    const jz = v.stand || v.shot !== undefined ? DECK.cat.z - 102 * Math.min(1, Math.max(0, v.shot ?? 0) / 2.15) ** 2 : 0, on = v.jet ?? (v.stand || v.shot !== undefined ? [DECK.cat.x, DECK.y, jz, 0] : null);
    jetMesh.visible = !!on; if (on) { jetMesh.position.set(on[0], on[1] - DECK.y, on[2]); jetMesh.rotation.y = on[3] ?? 0; ship.toWorld([on[0], on[1] + 2.05, on[2]], ship.C.player.pos); } game.started = !!on; game.jet.dark = { night: 1, dusk: 0.7, storm: 0.7, dawn: 0.6 }[v.sky ?? 'dusk'] ?? 0.1; game.jet.model = { size: { span: 13.4, length: 19 } };
    game.flight.heading = ship.heading + (on?.[3] ?? 0); game.flight.boost = v.fire ?? (v.stand > 1 || v.shot > -1 ? 1 : 0);
    game.takeoff = v.stand || v.shot !== undefined ? { on: true, t: 2.35 + (v.shot ?? -1.4), plan: { ship, go: 2.35, over: 4.5 } } : null; close.fired = -99; close.wired = v.trap >= 0 ? t - v.trap : -99; close.freed = -99;
    wakeMesh.visible = v.wake !== 0; wakeMesh.material.uniforms.uWay.value[0].set(700, ship.speed, force(ship.speed)); foamLight(); farU.uHazeB ??= { value: 0 }; const low = atmo.sunIrradiance(0.03), am = atmo.ambSky, G0 = close.u; G0.uSunE.value.set(low[0], low[1], low[2]); game.atmo = atmo; close.then = t - 0.016; close.maskAt.set(9, 9, 9); close.job = null; const hz = atmo.ambHorizon; farU.uHaze.value.set(hz[0], hz[1], hz[2]); farU.uSmoke.value.set(am[0] * 3.2 + low[0] * 0.085, am[1] * 3.2 + low[1] * 0.085, am[2] * 3.2 + low[2] * 0.085);
    if (v.tow) { const W = close.stage.tow; W.z = v.tow; W.want = v.tow > 40 ? 12 : 72; W.hold = 0; W.v = 1.3; } if (v.wings !== undefined) close.wing0 = t - v.wings; const off = cam.position.distanceTo(ship.pos);          // (tow: how far along its lane; wings: seconds since they began to open)
    hullMesh.geometry = off < 1210 ? close.bare : off < 2400 ? close.decked : close.simply; scene.updateMatrixWorld(true); close.draw(cam, t, off); let n = 0, tt = performance.now(); while (close.job && n++ < 3000) close.draw(cam, t, off); if (n) console.log('shadows in', n, 'frames,', Math.round(performance.now() - tt), 'ms');
    G0.uWet.value = v.wet ?? 0; if (photo && v.photo !== 0) { G0.uPhoto.value = photo; G0.uHas.value = 1; } else G0.uHas.value = 0;
    if (v.hide) for (const m of close.meshes) if (v.hide === 1 || m.name === v.hide) m.visible = false;          // (what one of them costs: the milliseconds with it and without)
    puffs.count = 0; const add = puffs.add.bind(puffs); puffs.begin?.(cam); close.glow({ add, streak: puffs.streak?.bind(puffs) }, cam.position, t); puffs.end?.(); puffs.finish?.(); puffs.flush?.(); const pg = (puffs.mesh ?? puffs).geometry; if (pg) pg.instanceCount = puffs.count;
  }
  const draws = [];
  scene.updateMatrixWorld(true); for (const m of close.meshes) m.matrixWorld.copy(ship.body);
  scene.traverseVisible(o => {
    if (!o.geometry || !o.material) return;
    if (!o.material.isShaderMaterial) return;
    if (o.frustumCulled) {
      const f = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      if (!f.intersectsObject(o)) return;
    }
    const m = o.material, g = o.geometry, attrs = {};
    for (const [k, b] of Object.entries(g.attributes)) attrs[k] = { file: put(b.usage === THREE.DynamicDrawUsage ? b.array.slice() : b.array), kind: b.array.constructor.name, size: b.itemSize, norm: b.normalized, each: b.isInstancedBufferAttribute ? 1 : 0 };
    if (o.instanceMatrix) attrs.instanceMatrix = { file: put(o.instanceMatrix.array), kind: 'Float32Array', size: 16, norm: false, each: 1 };
    const range = g.drawRange, all = g.index ? g.index.count : g.attributes.position.count, n = Math.min(all - range.start, range.count === Infinity ? all : range.count);
    const inst = o.isInstancedMesh ? o.count : g.isInstancedBufferGeometry ? g.instanceCount : 0;
    draws.push({ name: o.name, raw: !!m.isRawShaderMaterial, vert: m.vertexShader, frag: m.fragmentShader, defines: m.defines ?? {}, uniforms: uniforms(m.uniforms), attrs,
      index: g.index ? { file: put(range.start ? g.index.array.subarray(range.start) : g.index.array), kind: g.index.array.constructor.name } : null, count: n, inst, points: !!o.isPoints, model: o.matrixWorld.toArray(),
      see: m.transparent, rank: o === world.backdrop ? 1 : m.blending > THREE.NormalBlending ? 2 : 0, order: o.renderOrder, depthWrite: m.depthWrite, both: m.side === THREE.DoubleSide, back: m.side === THREE.BackSide,
      blend: m.blending === THREE.CustomBlending ? [m.blendSrc, m.blendDst] : m.blending === THREE.AdditiveBlending ? [204, 201] : m.transparent ? [204, 205] : null });
  });
  // (the order main.js draws in: solid, the sea and sky, the land with its see-through shallows, then what is transparent)
  draws.sort((a, b) => a.see - b.see || a.rank - b.rank || a.order - b.order);
  const tri = draws.reduce((s, d) => s + (d.name === 'backdrop' || d.points ? 0 : d.count / 3 * (d.inst || 1)), 0);
  console.log(`${v.sky ?? 'dusk'}: ${draws.length - 1} draw calls, ${Math.round(tri)} triangles (${draws.filter(d => d.name !== 'backdrop').map(d => d.name).join(', ')})`);
  for (const d of draws) for (const [k, x] of Object.entries(v.set ?? {})) if (d.uniforms[k]) d.uniforms[k] = x === null ? { none: 1 } : [x].flat();      // (null: an empty texture)
  const G = gradeFor(v.sky ?? 'dusk');
  frames.push({ grade: { uExposure: [G.exposure], uCurve: [G.black, G.power, G.s[0], G.s[1]], uShade: G.shade, uLight: G.light, uSat: [G.sat], uDull: [G.dull, G.foot], uCorner: [G.corner], uSharp: [0], uNoise: texture(world.noise), uBloomStrength: [G.bloom ?? 0], uSun: [0, 0, 0, 0], uSunGlare: [0, 0, 0, 0] }, from: G.from, draws, view: cam.matrixWorldInverse.toArray(), proj: cam.projectionMatrix.toArray(), cam: cam.position.toArray(), time: t });
}
writeFileSync(dir + 'scene.json', JSON.stringify({ w: W, h: H, cols: +cols, out, final: FINAL_FRAG, finalVert: FINAL_VERT, down: BLOOM_DOWN_FRAG, up: BLOOM_UP_FRAG, upVert: BLOOM_UP_VERT, frames }));
const r = spawnSync('python3', [fileURLToPath(new URL('./sceneryview.py', import.meta.url)), dir], { stdio: 'inherit' });
rmSync(dir, { recursive: true, force: true });
process.exit(r.status ?? 1);
