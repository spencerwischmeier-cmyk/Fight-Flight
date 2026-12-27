// Fire, smoke, trails and burners drawn without a browser and without the queue: the real fight (src/combat.js) runs in plain Node, and what it lays out
// is drawn with the game's own shaders by the machine's graphics library (tools/firedraw.c). Behind it a plain sky and sea in the light of an hour of
// the day; aircraft are left out. Seconds a sheet.
//   node tools/firelab.mjs shots/x.jpg [names, or name*]      LAB_W, LAB_H: the size of one picture (default 480 x 270); LAB_COLS
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import * as THREE from 'three';
import { setup, step, seed } from './pilotwatch.node.mjs';
import { sends } from '../src/skimmer.js';
import { makeNoise2D } from '../src/textures.js';
import { SMOKE, wantSmoke } from '../src/smoke-picture.js';
import { heal, wantBoil } from '../src/boil-picture.js';
import { READY, wantBurst } from '../src/burst-picture.js';
import { makePlume, setPlume, Burner, buildPlume } from '../src/plume.js';
import { Moment } from '../src/moment.js';
import { Lamp } from '../src/mission-moments.js';
import { Struck } from '../src/mission-struck.js';
import { Wasps } from '../src/mission-wasps.js';
import { Limp } from '../src/mission-limp.js';
import { waterRound, groundRound, steelRound } from '../src/hits-surface.js';
const root = path.resolve(import.meta.dirname, '..'), dir = path.join(root, 'shots/lab' + process.pid), W = +(process.env.LAB_W ?? 480), H = +(process.env.LAB_H ?? 270); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
const exe = path.join(dir, 'firedraw'), cc = spawnSync('gcc', ['-O1', '-w', '-o', exe, path.join(root, 'tools/firedraw.c'), '-l:libEGL.so.1', '-l:libGLESv2.so.2'], { encoding: 'utf8' }); if (cc.status) { console.log('no graphics library here: skipped', cc.stderr?.slice(0, 200)); process.exit(0); }
const orders = [`size ${W} ${H}`]; let files = 0;
const put = (a, ext = 'bin') => { const f = path.join(dir, `${files++}.${ext}`); fs.writeFileSync(f, typeof a === 'string' ? a : new Uint8Array(a.buffer, a.byteOffset, a.byteLength)); return f; };
// pictures: the smoke's own out of art/smoke.webp (through python: Node reads no webp), the game's noise, clear air
const raw = path.join(dir, 'smoke.raw'), un = spawnSync('python3', ['-c', `import sys, numpy as np; from PIL import Image; P = np.asarray(Image.open(sys.argv[1]).convert('L')); N = 1024; np.stack([P[:N, :N], P[:N, N:], P[N:, :N], P[N:, N:]], -1).tofile(sys.argv[2])`, path.join(root, 'art/smoke.webp'), raw], { encoding: 'utf8' }); if (un.status) console.log(un.stderr);
const raw2 = path.join(dir, 'boil.raw'); spawnSync('python3', ['-c', `import sys, numpy as np; from PIL import Image; P = np.asarray(Image.open(sys.argv[1]).convert('L')); N = 512; np.stack([P[:N, :N], P[:N, N:], P[N:, :N], P[N:, N:]], -1).tofile(sys.argv[2])`, path.join(root, 'art/boil.webp'), raw2]); fs.writeFileSync(raw2, heal(new Uint8Array(fs.readFileSync(raw2)), 512));
// (the burst's 49 pictures and how hot they are; RAW pages as they lie in the files)
const raw3 = path.join(dir, 'burst.raw'), raw4 = path.join(dir, 'heat.raw'), un3 = spawnSync('python3', ['-c', `import sys, numpy as np; from PIL import Image; P = np.asarray(Image.open(sys.argv[1]).convert('L')); N = 1024; np.stack([P[:N, :N], P[:N, N:], P[N:, :N], P[N:, N:]], -1).tofile(sys.argv[3]); H = np.asarray(Image.open(sys.argv[2]).convert('L')); np.stack([H, H, H, H], -1).tofile(sys.argv[4])`, path.join(root, 'art/burst.webp'), path.join(root, 'art/burst-heat.webp'), raw3, raw4], { encoding: 'utf8' });
wantBurst(); READY.burst = !un3.status && !process.env.LAB_WAIT;
// (LAB_WAIT=1: with what stands in for both until they have come)
const wait = process.env.LAB_WAIT, pic = (name, n, file, t) => wait ? `tex ${name} ${t.image.width} ${t.image.height} ${put(t.image.data)}` : `tex ${name} ${n} ${n} ${file}`;
const noise = makeNoise2D(); orders.push(pic('boil', 512, raw2, wantBoil().value), pic('smoke', 1024, raw, wantSmoke().value), READY.burst ? `tex burst 1024 1024 ${raw3}` : 'tex burst 1 1 ' + put(new Uint8Array(4)), READY.burst ? `tex heat 1024 1024 ${raw4}` : 'tex heat 1 1 ' + put(new Uint8Array(4)), `tex noise 256 256 ${put(noise.image.data)}`, `tex clear 1 1 ${put(new Uint8Array([0, 0, 0, 255]))}`, `tex far 1 1 ${put(new Uint8Array([255, 255, 255, 255]))}`);
const texNames = new Map();
const vtop = '#version 300 es\n#define attribute in\n#define varying out\n#define texture2D texture\nprecision highp float; precision highp int;\nuniform mat4 modelMatrix, modelViewMatrix, projectionMatrix, viewMatrix; uniform vec3 cameraPosition; in vec3 position; in vec2 uv;\n', ftop = '#version 300 es\n#define varying in\n#define texture2D texture\nprecision highp float; precision highp int;\nout vec4 pc_fragColor;\n#define gl_FragColor pc_fragColor\nuniform mat4 viewMatrix; uniform vec3 cameraPosition;\n';
const nums = v => v.isVector3 ? [v.x, v.y, v.z] : v.isVector2 ? [v.x, v.y] : v.isVector4 ? [v.x, v.y, v.z, v.w] : typeof v === 'number' ? [v] : null;
const shaders = new Map(), shade = src => { if (!shaders.has(src)) shaders.set(src, put(src, 'glsl')); return shaders.get(src); };
function draw(mesh, cam, blend) {
  const g = mesh.geometry, m = mesh.material, inst = mesh.isInstancedMesh ? mesh.count : g.isInstancedBufferGeometry ? g.instanceCount : 1; if (!mesh.visible || !inst) return;
  const defs = Object.entries(m.defines ?? {}).map(([k, v]) => `#define ${k} ${v}\n`).join('') + (mesh.isInstancedMesh ? '#define USE_INSTANCING\nin mat4 instanceMatrix;\n' : '');
  orders.push(`prog ${shade(vtop + defs + m.vertexShader)} ${shade(ftop + (m.defines?.MANY != null ? '#define MANY\n' : '') + m.fragmentShader)}`);
  for (const [k, a] of Object.entries(g.attributes)) if (a.isInterleavedBufferAttribute) { const I = a.data, n = I.count, o = new Float32Array(n * a.itemSize); for (let i = 0; i < n; i++) for (let j = 0; j < a.itemSize; j++) o[i * a.itemSize + j] = I.array[i * I.stride + a.offset + j]; orders.push(`attr ${k} ${a.itemSize} ${I.isInstancedInterleavedBuffer ? 1 : 0} ${put(o)}`); } else orders.push(`attr ${k} ${a.itemSize} ${a.isInstancedBufferAttribute ? 1 : 0} ${put(Float32Array.from(a.array))}`);
  if (mesh.isInstancedMesh) orders.push(`attr instanceMatrix 16 1 ${put(Float32Array.from(mesh.instanceMatrix.array))}`);
  mesh.updateMatrixWorld(); const M = (k, x) => orders.push(`m ${k} ${x.elements.join(' ')}`);
  M('modelMatrix', mesh.matrixWorld); M('viewMatrix', cam.matrixWorldInverse); M('projectionMatrix', cam.projectionMatrix); M('modelViewMatrix', new THREE.Matrix4().multiplyMatrices(cam.matrixWorldInverse, mesh.matrixWorld)); orders.push(`f cameraPosition 3 ${cam.position.toArray().join(' ')}`);
  for (const [k, u] of Object.entries(m.uniforms)) {
    if (Array.isArray(u.value)) { u.value.forEach((v, i) => { const q = nums(v); orders.push(`f ${k}[${i}] ${q.length} ${q.join(' ')}`); }); continue; }
    const v = u.value, q = v == null ? null : nums(v);
    if (q) orders.push(`f ${k} ${q.length} ${q.join(' ')}`); else if (k === 'uPuffs') orders.push('t uPuffs smoke'); else if (k === 'uBoil') orders.push('t uBoil boil'); else if (k === 'uBurst') orders.push('t uBurst burst'); else if (k === 'uHeat') orders.push('t uHeat heat'); else if (k === 'uCloudTex') orders.push('t uCloudTex clear'); else if (k === 'uCloudDist') orders.push('t uCloudDist far');
    else if (k === 'uNoise') { if (v === noise || !v?.image) orders.push('t uNoise noise'); else { if (!texNames.has(v)) { texNames.set(v, 'x' + texNames.size); orders.splice(1, 0, `tex ${texNames.get(v)} ${v.image.width} ${v.image.height} ${put(v.image.data)}`); } orders.push(`t uNoise ${texNames.get(v)}`); } } else if (k === 'uProbe') orders.push('t uProbe clear');
  }
  const idx = g.index, r = g.drawRange, n = Math.min(r.count, idx.count); orders.push(`index ${put(Uint32Array.from(idx.array))}`, `draw 0 ${n} ${inst} ${blend}`);
}
// the hours: sun (where, how strong), the sky's light on things, the sky overhead and at the horizon, the sea, how the picture is exposed
const HOURS = {
  // (round 18: the game's own numbers, out of src/atmosphere.js; the exposure so that the sky at the horizon comes out as in its pictures)
  noon: { sun: [0.69, 0.64, 0.32], e: [14.8, 13.2, 11.1], a: [0.163, 0.238, 0.437], top: [0.06, 0.14, 0.36], low: [0.9, 1.27, 1.44], sea: [0.04, 0.09, 0.15], exp: 0.57 },
  back: { sun: [-0.3, 0.42, -0.85], e: [14.8, 13.2, 11.1], a: [0.163, 0.238, 0.437], top: [0.06, 0.14, 0.36], low: [1.2, 1.4, 1.5], sea: [0.05, 0.10, 0.16], exp: 0.57 },
  dusk: { sun: [-0.75, 0.09, -0.5], e: [7.74, 3.71, 1.11], a: [0.058, 0.085, 0.175], top: [0.036, 0.058, 0.13], low: [0.95, 0.60, 0.40], sea: [0.03, 0.035, 0.06], exp: 0.9 },
  storm: { sun: [0.277, 0.588, 0.76], e: [0.44, 0.42, 0.41], a: [0.127, 0.148, 0.19], top: [0.10, 0.12, 0.155], low: [0.66, 0.74, 0.83], sea: [0.03, 0.045, 0.06], exp: 0.7 },
  night: { sun: [0.66, 0.31, -0.68], e: [1.08, 0.96, 0.75], a: [0.0154, 0.033, 0.086], top: [0.010, 0.023, 0.064], low: [0.10, 0.17, 0.25], sea: [0.008, 0.016, 0.03], exp: +(process.env.LAB_NIGHT ?? 0.42) },
};
const BACK = { v: '#version 300 es\nin vec3 position; out vec2 vP; void main() { vP = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }', f: '#version 300 es\nprecision highp float; in vec2 vP; out vec4 o; uniform vec3 R, U, F, S, uTop, uLow, uSea, E; uniform vec2 T; void main() { vec3 d = normalize(F + R * vP.x * T.x + U * vP.y * T.y); vec3 c = mix(uLow, uTop, pow(clamp(d.y, 0.0, 1.0), 0.45)) + E * 0.006 * pow(max(dot(d, S), 0.0), 12.0); if (d.y < 0.0) c = mix(uLow * 0.8, uSea, smoothstep(0.0, 0.12, -d.y)); o = vec4(c, 1.0); }' };
const names = [], v3 = (...a) => new THREE.Vector3(...a);
function picture(name, hour, cam, meshes) {
  const K = HOURS[hour], e = cam.matrixWorld.elements, t = Math.tan(cam.fov * Math.PI / 360);
  orders.push('clear', `prog ${shade(BACK.v)} ${shade(BACK.f)}`, `attr position 3 0 ${put(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]))}`, `f R 3 ${e[0]} ${e[1]} ${e[2]}`, `f U 3 ${e[4]} ${e[5]} ${e[6]}`, `f F 3 ${-e[8]} ${-e[9]} ${-e[10]}`, `f S 3 ${v3(...K.sun).normalize().toArray().join(' ')}`, `f E 3 ${K.e.join(' ')}`, `f uTop 3 ${K.top.join(' ')}`, `f uLow 3 ${K.low.join(' ')}`, `f uSea 3 ${K.sea.join(' ')}`, `f T 2 ${t * cam.aspect} ${t}`, `index ${put(new Uint32Array([0, 1, 2]))}`, 'draw 0 3 1 0');
  for (const [m, blend] of meshes) draw(m, cam, blend);
  const f = path.join(dir, `pic${names.length}.raw`); orders.push(`save ${f}`); names.push([name, f, K.exp, hour]);
}
const lit = (far, hour) => { const K = HOURS[hour], s = (u, x, y, z) => (far[u] ??= { value: v3() }).value.set(x, y, z); s('uSmoke', ...K.a.map((a, i) => a * 3.2 + K.e[i] * 0.085)); s('uSmokeSun', ...K.e.map(x => x * 0.105)); s('uSmokeSky', ...K.a.map(x => x * 3.2)); s('uHaze', ...K.low); far.uFireK = { value: 0.48 + 0.52 * Math.min(1, (0.3 * K.e[0] + 0.6 * K.e[1] + 0.1 * K.e[2]) / 13) }; far.uHazeB = { value: 1.2e-5 }; far.uVeilRes = { value: new THREE.Vector2(W, H) }; far.uCloudTex = { value: null }; far.uCloudDist = { value: null }; return far; };
// One fight, watched from `eye` toward what `begin` gives back (a place, or a function that says where it is now); `at`: the seconds at which it is drawn.
// (z: where the player begins. The world is a ring, and at 0 it has gone round by the third frame: a blast by the camera is six kilometres and more from him, and small)
export function fight(name, { hour = 'noon', at = [1], y = 1500, back = 185, low = 8, aside = 0, fov = 52, begin, each, dice = 3, z = 0, eye = null }) {
  seed(dice); const F = setup('normal', [0, y, z]), c = F.combat, far = lit({}, hour); c.world.shared.uSunDir.value.set(...HOURS[hour].sun).normalize();
  for (const m of [c.sprites, c.ribbons, c.trails, c.scars, c.scars.bodies]) { m.mesh.material.uniforms = { ...m.mesh.material.uniforms, ...far, uNoise: { value: noise } }; }
  if (eye) c.setPlume(buildPlume({ kind: 'classic', count: 24 }), 2500);
  c.lights = hour !== 'noon'; c.scars.day = far.uFireK; const cam = new THREE.PerspectiveCamera(fov, W / H, 1, 60000), p = v3(); let where = null, k = 0;
  for (let i = 0; k < at.length && i < 60 * 120; i++) {
    if (i === 2) where = begin(F, c, F.flight); each?.(F, c, i); c.player.invuln = 9; step(F);
    if (i < 2 || i < at[k] * 60) continue;
    p.copy(typeof where === 'function' ? where() : where); cam.position.set(p.x + aside, Math.max(6, p.y - low), p.z + back); cam.lookAt(p.x, p.y, p.z); eye?.(cam, p); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    // (laid out from a place one frame before as well: trails out of the picture rest)
    for (let j = 0; j < 12; j++) { if (process.env.LAB_DARK) c.jet.moment = null; else (c.jet.moment ??= new Moment()).gather(c, cam.position); c.prepare(cam); }
    picture(`${name} ${at[k]}s`, hour, cam, [[c.scars.mesh, 1], [c.scars.bodies.mesh, 2], [c.ribbons.mesh, 1], [c.trails.mesh, 1], [c.sprites.mesh, 2], ...(eye ? [[c.plume.mesh, 2]] : []), [c.tracers.mesh, 3]]); k++;
  }
}
const S = {
  wedge: () => { let J, me; fight('the wedge from his seat', { hour: 'noon', z: 9000, at: [3, 6, 9, 11], y: 2500, fov: 34, eye: (cam, p) => { cam.position.copy(me.player.pos); cam.lookAt(p.x, p.y, p.z); }, begin: (F, c) => { me = c; c.ground = null; const [a] = c.spawn(1, { kind: 'ace', bearing: 0, distance: 7000, hold: 30 }); J = new Wasps(c, {}, { x: 0, z: 0 }, { toast() {}, say() {} });          // (missions: Wasp Season; six white threads, the aircraft left out)
    J.send({ n: 5, kind: 'drone' }); return () => a.pos.clone(); }, each: (F, c) => J?.update(1 / 60, { over: false }) }); },
  strike: () => { let J; fight('the fortress is struck', { hour: 'storm', z: 4000, at: [2.9, 3.5, 3.7, 4.0, 4.6, 6], y: 1500, back: 620, low: -40, aside: 200, fov: 40, begin: (F, c) => { const H = c.fortress; H.send({ x: -300, y: 1500, z: -500, heading: 270, speed: 80, calm: true, opens: Infinity });          // (missions: Nightwharf; the ship's own shape and the bolt left out)
    J = new Struck(c, {}, { x: 0, z: 0 }, { wrap: x => x, toast() {}, say() {}, boom() {} }); J.t = 99; J.phase = 1; J.state = 'glows'; J.left = 3.4; H.aloft = J.glow; return () => H.pos.clone(); }, each: (F, c) => J?.update(1 / 60, { phase: 1, over: false }) }); },
  lamp: () => { for (const back of [120, 1500, 4000]) { let J; fight(`the lamp, ${back} m`, { hour: 'storm', z: 4000, at: [2.1, 2.3, 2.5, 2.8], y: 400, back, low: back > 200 ? -90 : -12, fov: 50, begin: (F, c) => { c.ground = null; J = new Lamp(c, {}, { x: 0, z: 8700 - 500 }, { wrap: x => x, toast() {}, say() {}, raft: () => null }); return v3(0, 3, -500); }, each: (F, c) => J?.update(1 / 60, { phase: 0, over: false }) }); } },          // (missions: Low Tide)
  belly: () => { for (const [n, back, low, fov] of [['close', 95, -7, 46], ['from the air', 900, -160, 30]]) { let J; fight('Drover down, ' + n, { hour: 'night', z: 4000, at: [1.2, 4.5, 13, 24], y: 400, back, low, fov, begin: (F, c) => { c.ground = () => 4;          // (missions: the belly landing of Midnight Hold)
    J = new Limp(c, {}, { x: 0, z: -500 }, { base: () => ({ x: 0, z: -500, height: 4, heading: 0 }), wrap: x => x, toast() {}, say() {}, beep() {} }, { t: 70, state: 'in', s: -60, hp: 1, two: true }); J.v = 80; return () => v3((J.f?.pos.x ?? 0) - 45, 8, J.f?.pos.z ?? -500); }, each: (F, c) => J?.update(1 / 60, { phase: 0, over: false }) }); } },
  burst: () => fight('burst', { z: 4000, at: [0.05, 0.12, 0.3, 0.7, 1.5, 3, 6], begin: (F, c, f) => { const p = v3(0, 1500, -400); c.explode(p, 1.3); return p; } }),
  // (round 20) a missile on an aircraft in flight, step by step, as one sees it from the chase: from 300 m, a thousand, three thousand
  hit: () => { for (const [hour, back, at] of [['noon', 300, [0.03, 0.08, 0.16, 0.3, 0.5, 0.8, 1.3, 2.2, 3.5, 6]], ['dusk', 300, [0.05, 0.3, 0.8, 2.2]], ['night', 300, [0.05, 0.3, 0.8, 2.2]], ['noon', 1000, [0.3, 1.5]], ['dusk', 1000, [0.3]], ['night', 3000, [0.3]]]) fight(`${hour}, ${back} m`, { hour, z: 4000, at, y: 1500, back, low: 25, fov: 50, begin: (F, c) => { const [e] = c.spawn(1, { kind: 'fighter', hold: 99 }); e.pos.set(0, 1500, -400); e.fwd.set(0.85, 0.05, -0.5).normalize(); e.vel.copy(e.fwd).multiplyScalar(230); e.speed = 230; c.ends.force = 'dive'; e.hp = 1; const p = e.pos.clone(); c.explode(p, 1.05); c._hitEnemy(e, 999, 'missile'); return p; } }); },
  // (round 26) how a kill goes out, from as near as one sees it at 400 m on a phone (one point here is one point there): the fire drawing back into the ball, the wreck leaving it, the ball leaning over in the wind
  turn: () => { for (const [hour, back, fov, at] of [['noon', 400, 17, [0.12, 0.3, 0.45, 0.6, 0.8, 1, 1.25, 1.6, 2.4, 4]], ['dusk', 400, 17, [0.3, 0.6, 0.9, 1.25, 2.4]], ['night', 400, 17, [0.3, 0.6, 0.9, 1.25, 2.4]]]) fight(`goes out, ${hour} ${back} m`, { hour, z: 4000, at, back, low: 25, fov, begin: (F, c) => { const [e] = c.spawn(1, { kind: 'fighter', hold: 99 }); e.pos.set(0, 1500, -400); e.fwd.set(0.55, 0.05, -0.8).normalize(); e.vel.copy(e.fwd).multiplyScalar(230); e.speed = 230; e.hp = 1; c.ends.force = 'dive'; const p = e.pos.clone(); c.explode(p, 1.05); c._hitEnemy(e, 999, 'missile'); return p.clone().add(v3(14, 0, 0)); } }); },
  ballup: () => { for (const [hour, at] of [['noon', [0.1, 0.3, 0.6, 1, 2, 4]], ['dusk', [0.3, 1]]]) fight('it blows up, ' + hour, { hour, z: 4000, at, y: 1500, back: 300, low: 25, fov: 50, begin: (F, c) => { const [e] = c.spawn(1, { kind: 'fighter', hold: 99 }); e.pos.set(0, 1500, -400); e.fwd.set(0.85, 0.05, -0.5).normalize(); e.vel.copy(e.fwd).multiplyScalar(230); e.speed = 230; c.ends.force = 'ball'; e.hp = 1; const p = e.pos.clone(); c.explode(p, 0.7); c._hitEnemy(e, 999, 'missile'); return p; } }); },
  // the player's gun on an aircraft he is behind, and flak
  gunned: () => { for (const [hour, back, at] of [['noon', 60, [0.35, 0.8]], ['dusk', 60, [0.6]], ['noon', 220, [0.6]]]) fight(`gun, ${hour} ${back} m`, { hour, z: 4000, at, y: 1500, back, low: -6, aside: 14, fov: 40, begin: (F, c) => { const [e] = c.spawn(1, { kind: 'fighter', hold: 99 }); e.pos.set(0, 1500, -400); e.fwd.set(0.3, 0.05, -0.9).normalize(); e.vel.copy(e.fwd).multiplyScalar(230); e.speed = 230; e.hp = e.maxHp = 1e5; F.shot = e; return () => e.pos; }, each: (F, c, i) => { const e = F.shot; if (e && i % 4 === 0) c._strike(e.pos, 1, e.vel, e); } }); for (const hour of ['noon', 'dusk']) fight('flak ' + hour, { hour, z: 4000, at: [0.06, 0.5, 1.6], back: 120, begin: (F, c) => { const p = v3(0, 1500, -400); for (let i = 0; i < 4; i++) c._burst({ pos: p.clone().add(v3(i * 34 - 50, i % 2 * 20 - 8, -i * 20)), hit: 0, near: 1 }); return p; } }); },
  bomber: () => { for (const [hour, at] of [['dusk', [0.8, 2.4]], ['noon', [2.4]]]) fight('a bomber goes, ' + hour, { hour, z: 4000, at, y: 1500, back: 130, low: 8, aside: 50, fov: 45, begin: (F, c) => { const [e] = c.spawn(1, { kind: 'heavy', hold: 99 }); e.pos.set(0, 1500, -400); e.fwd.set(0.85, 0.05, -0.5).normalize(); e.vel.copy(e.fwd).multiplyScalar(230); e.speed = 230; c.ends.force = 'roll'; e.hp = 1; c.explode(e.pos, 1.05); c._hitEnemy(e, 999, 'missile'); return () => e.pos; } }); },
  close: () => { for (const [hour, at] of [['noon', [0.12, 0.3, 0.45, 0.8, 1.6]], ['dusk', [0.35, 0.8, 2.6]], ['night', [0.3]]]) fight('from close by, ' + hour, { hour, z: 4000, at, back: 120, low: 12, fov: 55, begin: (F, c) => { const [e] = c.spawn(1, { kind: 'fighter', hold: 99 }); e.pos.set(0, 1500, -400); e.fwd.set(0.85, 0.05, -0.5).normalize(); e.vel.copy(e.fwd).multiplyScalar(230); e.speed = 230; e.hp = 1; c.ends.force = 'dive'; const p = e.pos.clone(); c.explode(p, 1.05); c._hitEnemy(e, 999, 'missile'); return p; } }); },
  // (a missile of his own from where the view rides with it, src/killcam.js: the motor catching, burning; and running on ahead at the end)
  ride: () => { for (const hour of ['noon', 'dusk', 'night']) for (const [t, b, r, h] of [[0.35, 9.5, 2.9, 1.5], [1.2, 9.5, 2.9, 1.5], [1.2, 45, 2.9, 5]]) { let m; fight(`ride ${b} m, ${hour}`, { hour, z: 4000, at: [t], fov: 44, begin: (F, c) => { c.ground = null; m = c._launch(v3(0, 1500, -400), v3(0, 0, -1), 300, null, true); return () => m.pos; },
    eye: (cam, p) => { cam.position.set(p.x - m.dir.x * b - m.dir.z * r, p.y - m.dir.y * b + h, p.z - m.dir.z * b + m.dir.x * r); cam.lookAt(p.x + m.dir.x * 100, p.y + m.dir.y * 100, p.z + m.dir.z * 100); } }); } },
  // (one that has just missed him, src/shave.js, from the chase view: level with the jet, and gone by; beside it as it would be without)
  missed: () => { for (const hour of ['noon', 'dusk']) for (const [b, big] of [[33, 1], [55, 1], [33, 0]]) { let m; fight(`missed, ${b} m, ${hour}${big ? '' : ', as it was'}`, { hour, z: 4000, at: [1.2], fov: 52, begin: (F, c) => { c.ground = null; m = c._launch(v3(0, 1500, -400), v3(0, 0, -1), 700, null, true); if (big) c.shave = { by: m, slow: 0.25, lost: () => false }; return () => m.pos; },
    eye: (cam, p) => { cam.position.set(p.x + 9, p.y - 3, p.z + b); cam.lookAt(p.x + 9, p.y - 5, p.z - 100); } }); } },
  // (and the strike, from where the ride ends: 130 m behind, the lens a little wider)
  struck: () => { for (const hour of ['noon', 'dusk']) { let e; fight('struck, ' + hour, { hour, z: 4000, at: [0.12, 0.3, 0.7, 1.2], fov: 47, begin: (F, c) => { c.ground = null; [e] = c.spawn(1, { kind: 'fighter', hold: 99 }); e.pos.set(0, 1500, -400); e.fwd.set(0.6, 0, -0.8); e.vel.copy(e.fwd).multiplyScalar(270); c.update(1 / 60, F.inp, F.now); c.explode(e.pos, 0.7); c._kill(e, 'missile'); const at = e.pos.clone(); return () => at.clone().lerp(e.pos, 0.35); },
    eye: (cam, p) => { cam.position.set(8, 1509, -268); cam.lookAt(p.x, p.y, p.z); } }); } },
  motor: () => { for (const hour of ['night', 'dusk', 'noon']) fight('motor, ' + hour, { hour, z: 4000, at: [0.25, 0.6], back: 70, low: -4, fov: 50, begin: (F, c) => { c.ground = null; const m = c._launch(v3(-60, 1500, -400), v3(1, 0.08, -0.25).normalize(), 200, null, true); let last = m.pos.clone(); return () => { if (m.alive) last.copy(m.pos); return last.clone().addScaledVector(m.dir, -16); }; } }); },
  splash: () => { for (const [hour, k, at] of [['noon', 1, [0.2, 0.6, 1.3, 2.4]], ['dusk', 1, [1.0]], ['noon', 0.45, [0.6]]]) fight('water, ' + hour + ' ' + k, { hour, z: 4000, at, y: 400, back: 190 * Math.max(k, 0.6), low: -20, fov: 45, begin: (F, c) => { const p = v3(0, 4, -500); c._geyser(p, k); for (let i = 0; i < 6; i++) { const a = i * 1.05, v = 30; c._spawn('foam', p, Math.cos(a) * v, 5, Math.sin(a) * v, 1.3, 3.5 * k, 11 * k); } return v3(0, 32 * k, -500); } }); },
  // the end of the great cruiser and of the fortress, their shapes left out
  ends: () => {
    fight('cruiser', { hour: 'dusk', z: 4000, at: [1, 2.6, 4.15, 5, 7, 11], y: 400, back: 620, low: -110, fov: 42, begin: (F, c) => { c.ground = () => 0; c.spawnCruiser({ x: 0, z: -500, heading: 80, radio: false, calm: true }); c.cruiser._break('missile'); return v3(0, 60, -500); } });
    fight('fortress', { hour: 'noon', z: 4000, at: [1, 2.6, 4.15, 6], y: 1500, back: 620, low: 40, fov: 42, begin: (F, c) => { c.fortress.send({ x: 0, y: 1500, z: -500, heading: -60, radio: false, calm: true }); c.fortress._break('missile'); return () => c.fortress.pos; } });
  },
  tracer: () => { for (const [n, hour, back, low, aside] of [['mine', 'noon', 24, -6, 0], ['mine', 'dusk', 24, -6, 0], ['mine, aside', 'dusk', 20, 0, 90], ['theirs', 'dusk', 40, -4, 10]]) fight('tracer, ' + n + ' ' + hour, { hour, z: 4000, at: [0.8], back, low, aside, fov: 55, begin: (F, c, f) => { F.gun = n[0] === 'm'; return () => f.pos.clone().addScaledVector(f.forward, aside > 50 ? 80 : 30); }, each: (F, c, i) => { F.inp.gun = !!F.gun; c.player.dead = false; if (n[0] === 't' && i > 2 && i % 5 === 0) c._foeRound?.(F.flight.pos.clone().addScaledVector(F.flight.forward, 700).add(v3(80, 40, 0)), { gunSpeed: 900, gunSpread: 0.02, gunHit: 0 }, c.player); } }); },
  dice: () => { for (let i = 0; i < 8; i++) fight('another', { hour: i % 2 ? 'dusk' : 'noon', dice: 5 + i * 3, z: 4000, at: [0.3, 0.9], back: 260, low: 20, begin: (F, c) => { const [e] = c.spawn(1, { kind: 'fighter', hold: 99 }), a = i * 0.8; e.pos.set(0, 1500, -400); e.fwd.set(Math.cos(a), 0.05, Math.sin(a)).normalize(); e.vel.copy(e.fwd).multiplyScalar(230); e.speed = 230; e.hp = 1; const p = e.pos.clone(); c.explode(p, 1.05); c._hitEnemy(e, 999, 'missile'); return p; } }); },
  high: () => fight('high up', { z: 4000, at: [5], y: 8000, back: 420, low: 60, begin: (F, c) => { const [e] = c.spawn(1, { kind: 'fighter', hold: 99 }); e.pos.set(0, 8000, -400); e.fwd.set(0.95, 0, -0.3).normalize(); e.vel.copy(e.fwd).multiplyScalar(230); e.speed = 230; return () => e.pos; } }),
  back: () => fight('against the sun', { z: 4000, hour: 'back', at: [0.3, 1.5, 3.5], begin: (F, c) => { const p = v3(0, 1500, -400); c.explode(p, 1.3); return p; } }),
  dusk: () => fight('dusk', { z: 4000, hour: 'dusk', at: [0.2, 0.7, 2.5], begin: (F, c) => { const p = v3(0, 1500, -400); c.explode(p, 1.3); return p; } }),
  night: () => fight('night', { z: 4000, hour: 'night', at: [0.2, 0.8, 2.5], begin: (F, c) => { const p = v3(0, 1500, -400); c.explode(p, 1.3); return p; } }),
  // light on smoke: a second blast beside the smoke of a first; a burning depot under an old column; a missile's own trail
  lit: () => { for (const hour of ['dusk', 'night', 'noon']) fight('two', { hour, at: [3.12, 3.35, 3.9], begin: (F, c) => { const p = v3(0, 1500, -400); c.explode(p, 1.2); return p; }, each: (F, c, i) => { if (i === 185) c.explode(v3(62, 1520, -400), 1.2); } }); },
  column: () => { for (const [hour, back, at] of [['noon', 1500, [20, 60, 119]], ['dusk', 1500, [60]], ['night', 900, [60]], ['noon', 9000, [90]]]) fight('column ' + back, { hour, at, y: 400, back, low: back > 5000 ? -300 : -120, fov: back > 5000 ? 20 : 52, begin: (F, c) => { c.scars.add(v3(0, 4, -500), 0.5, 17, 1); c.scars.columns.add(v3(0, 4, -500), 1, 90);  return v3(120, 280, -500); }, each: (F, c, i) => { const s = c.scars.items[0]; if (s.on) { s.life = 300; s.size = 60; } } }); },
  // the same close by, over it and from under it, and the depot as the game has it
  body: () => { for (const [n, hour, back, low, aside, up, at] of [['close', 'noon', 420, -60, 0, 170, 60], ['far side', 'back', 420, -60, 0, 170, 60], ['above', 'noon', 300, -900, 0, 100, 60], ['end-on', 'noon', 900, -1200, 1100, 300, 60], ['foot', 'dusk', 230, -30, 60, 60, 60], ['foot', 'night', 230, -30, 60, 60, 60], ['moon', 'night', 900, 40, 0, 300, 60]])
    fight('body, ' + n, { hour, at: [at], y: 1600, back, low, aside, begin: (F, c) => { c.scars.columns.add(v3(0, 4, -500), 1, 90); return v3(20, up, -500); }, each: (F, c, i) => { const D = c.scars; if (!D.told) { D.told = 1; const g = D.glow.bind(D); D.glow = (S, cam, now) => { g(S, cam, now); D.fire(S, 0, 4, -500, 2.1, 21, 1, now + 40, 0.37, 1.1, cam, now, null, 0, 7); }; } } }); },
  near: () => { for (const [hour, back, low, up] of [['noon', 130, -6, 40], ['dusk', 130, -6, 40], ['night', 130, -6, 40], ['noon', 60, 0, 90]]) fight('near', { hour, at: [40], y: 1600, back, low, begin: (F, c) => { c.scars.columns.add(v3(0, 4, -500), 1, 90); return v3(20, up, -500); }, each: (F, c, i) => { const D = c.scars; if (!D.told) { D.told = 1; const g = D.glow.bind(D); D.glow = (S, cam, now) => { g(S, cam, now); D.fire(S, 0, 4, -500, 2.1, 21, 1, now + 40, 0.37, 1.1, cam, now, null, 0, 7); }; } if (i === 2360) c.groundBlast(v3(30, 5, -480), 1.3, false); } }); },
  storm: () => { fight('storm, column', { hour: 'storm', at: [60], y: 1600, back: 700, low: -60, begin: (F, c) => { c.scars.columns.add(v3(0, 4, -500), 1, 90); return v3(60, 230, -500); } }); fight('storm, blast', { hour: 'storm', z: 4000, at: [0.5, 1.5], back: 260, begin: (F, c) => { const p = v3(0, 1500, -400); c.explode(p, 1.3); return p; } }); },
  many: () => { for (let i = 0; i < 12; i++) fight('many', { at: [47 + i * 3], y: 1600, back: 1300, low: [-60, 200, -500][i % 3], fov: 40, begin: (F, c) => { c.scars.columns.add(v3(i * 137, 4, -500 - i * 71), 1, 200); return v3(i * 137 + 150, 330, -500 - i * 71); } }); },
  clods: () => { for (const hour of ['night', 'noon']) fight('thrown up', { hour, z: 4000, at: [0.4, 1.1, 2.2], y: 400, back: 130, low: -10, begin: (F, c) => { const p = v3(0, 4, -500); c.groundBlast(p, 1.3, false); return v3(0, 32, -500); } }); },
  shadow: () => { for (const [back, low] of [[1500, -400], [700, -250]]) fight('shadow', { at: [60], y: 1600, back, low, begin: (F, c) => { c.scars.add(v3(0, 0, -500), 0, 60, 1, 100); return v3(-100, 100, -500); } }); },
  great: () => { for (const [hour, at] of [['noon', [0.1, 0.4, 0.9, 1.6, 2.6, 4.5]], ['night', [0.9, 2]]]) fight('great', { hour, z: 4000, at, y: 400, back: 480, low: -20, begin: (F, c) => { const p = v3(0, 4, -500); c.groundBlast(p, 2.1, false); return v3(0, 95, -500); } }); },
  // the ball of burning fuel at a column's foot, as one flies up to it (round 19)
  ball: () => { for (const [hour, at] of [['noon', [0.5, 1, 1.6, 2.2, 3, 4.2]], ['dusk', [1.6]], ['night', [0.5, 1.6, 3]]]) fight('ball', { hour, z: 4000, at, y: 400, back: 900, low: -60, fov: 26, begin: (F, c) => { const p = v3(0, 4, -500); c.scars.columns.add(v3(0, 4, -500), 1, 200, -60); c.groundBlast(p, 2.1, false); return v3(20, 120, -500); } }); },
  // a burst of the gun walking away over water, earth, stone and along a steel side
  rounds: () => { for (const [n, high, hit] of [['water', 2, (c, p) => waterRound(c, p.x, p.z, 1)], ['earth', 2, (c, p) => groundRound(c, p, 1)], ['stone', 300, (c, p) => groundRound(c, p, 1)], ['steel', 12, (c, p) => steelRound(c, p, 1)]]) for (const hour of n === 'water' || n === 'steel' ? ['noon', 'dusk'] : ['noon'])
    fight('rounds, ' + n, { hour, at: [1.0], y: high + 90, back: 95, low: -28, begin: (F, c) => v3(0, high + 8, -500), each: (F, c, i) => { if (i > 2 && i % 3 === 0 && i < 62) { const P = c.player.pos, was = P.clone(); P.set(0, high + 90, -350); hit(c, v3(Math.sin(i) * 3, high, -440 - i * 2.2)); P.copy(was); } } }); },
  // a fuel depot a minute after it was hit, and a ship that burns in three places
  depot: () => { for (const hour of ['dusk', 'night', 'noon']) fight('depot', { hour, at: [9], y: 400, back: 330, low: -60, begin: (F, c) => { c.scars.columns.add(v3(0, 4, -500), 1, 200, -60); return v3(20, 75, -500); }, each: (F, c, i) => { const D = c.scars; if (!D.told) { D.told = 1; const g = D.glow.bind(D); D.glow = (S, cam, now) => { g(S, cam, now); D.fire(S, 0, 4, -500, 2.1, 21, 1, now + 40, 0.37, 1.1, cam, now, null, 1, 7); D.fire(S, 0, 4, -500, 2.1, 21, 1, now + 40, 0.37, 1.1, cam, now, null, 2, 7); }; } } }); },
  // what is left on the water, from above
  slick: () => { for (const hour of ['noon', 'dusk']) fight('slick', { hour, at: [1.5, 4, 10], y: 400, back: 95, low: -60, begin: (F, c) => { c.scars.add(v3(0, 4, -500), 0, 34, 1); return v3(0, 4, -500); } }); },
  burnt: () => fight('burnt ground', { at: [3, 100], y: 400, back: 60, low: -55, begin: (F, c) => { c.scars.add(v3(0, 4, -500), 0.5, 17, 0.7, 130); c.scars.add(v3(45, 4, -500), 0.5, 9, 0, 130); return v3(12, 4, -500); } }),
  launch: () => { for (const hour of ['night', 'dusk']) fight('launch', { hour, at: [0.5, 1.0], back: 120, low: 10, begin: (F, c) => { c.ground = null; c._launch(v3(-160, 1500, -400), v3(1, 0.1, -0.3).normalize(), 330, null, true); return v3(60, 1530, -440); } }); },
  over: () => { for (const hour of ['night', 'noon']) fight('over it', { hour, z: 4000, at: [0.35, 1.0, 1.7], y: 400, back: 60, low: -10, begin: (F, c) => { c.ground = () => 4; const p = v3(0, 9, -500); c.groundBlast(p, 1.1, false); return v3(0, 24, -500); } }); },
  // what burns on for long: the hideout's dock (the cliff left out), two domes of the station, the fortress on its way (their shapes left out)
  places: () => {
    for (const hour of ['noon', 'night']) {
      fight('dock', { hour, z: 4000, at: [40], y: 400, back: 420, low: -40, begin: (F, c) => { const H = c.hideout; H.on = H.torn = true; H.dist = 500; H.downT = 40; H.L = { dock: { x: 0, z: -500, heading: 0 } }; H.update = () => {}; H.draw = () => {}; return v3(0, 110, -500); } });
      fight('station', { hour, z: 4000, at: [40], y: 400, back: 380, low: -60, begin: (F, c) => { const H = c.station; H.on = true; H.pos.set(0, 0, -500); H.world = (p, o) => o.set(p[0], p[1], p[2] - 500); H.domes = [{ n: 0, lost: true, t: 40, p: { x: -60, y: 4, z: 0 }, e: {} }, { n: 1, lost: true, t: 120, p: { x: 80, y: 4, z: -30 }, e: {} }]; H.update = () => {}; H.draw = () => {}; return v3(0, 80, -500); } });
      fight('fortress', { hour, z: 4000, at: [25], y: 1500, back: 700, low: 60, aside: 200, begin: (F, c) => { const H = c.fortress; H.send({ x: -2200, y: 1500, z: -500, heading: -90, radio: false, calm: true }); for (const i of [2, 5, 9, 12]) if (H.slots[i]) H.burning.push({ at: H.slots[i].fort.at, half: H.slots[i].fort.half, since: i }); return () => H.pos; } });
    }
  },
  // a ship that has been hit for the last time (her shape left out)
  ship: () => { for (const [hour, at] of [['noon', [1, 3, 7, 14]], ['night', [3, 7]]]) fight('ship', { hour, z: 4000, at, y: 400, back: 700, low: -150, fov: 40, begin: (F, c) => { const s = c.spawnShips([{ kind: 'escort', x: 0, z: -500, heading: 65, calm: true }])[0]; c._hitEnemy(s, 99999, 'missile'); return v3(0, 60, -500); } }); },
  // the skimmer: a missile thrown up out of its back, charges in front of a jet low in its wake, its end on the water
  skimmer: () => {
    const send = (c, o = {}) => { c.ground = null; const e = c.spawnSkimmer({ x: 0, z: -500, heading: 60, armed: false, ...o }); e.hasGoal = true; e.gx = e.pos.x + e.fwd.x * 9e4; e.gz = e.pos.z + e.fwd.z * 9e4; return e; };
    for (const [hour, at] of [['noon', [1.2, 2.6]], ['dusk', [1.6]]]) fight('it launches, ' + hour, { hour, z: 4000, at, y: 60, back: 260, low: -26, aside: 60, fov: 50, begin: (F, c) => { const e = send(c); sends(c, e, e.wing, v3(0, 900, 3000).sub(e.pos), 900); return v3(0, 60, -500); } });
    for (const hour of ['noon', 'dusk']) fight('charges, ' + hour, { hour, z: 4000, at: [0.4, 1.1, 2.2], y: 60, back: 300, low: -30, fov: 55, begin: (F, c) => { const e = send(c, { heading: 0 }), p = v3(0, 4, -350); for (const [x, z] of [[-30, -330], [40, -420]]) { c._geyser(v3(x, 3, z), 1.2); c.scars.add(v3(x, 0, z), 0, 26, 0, 9); } e.pos.z = -700; return p.setY(26); } });
    for (const [end, hour, at] of [['skip', 'noon', [0.4, 2, 5, 8, 13]], ['skip', 'night', [2]], ['parts', 'dusk', [0.7, 2]]]) fight(`its end, ${end} ${hour}`, { hour, z: 4000, at, y: 60, back: 260, low: -34, aside: -40, fov: 48, begin: (F, c) => { const e = send(c); c.ends.force = end; c._hitEnemy(e, 9999, 'missile'); return () => e.pos; } });
  },
  // a missile that goes by behind a column, and a blast behind it; then the same in front of it (src/smoke-cover.js)
  behind: () => { for (const z of [-1100, -200]) fight('behind ' + z, { hour: 'noon', z: 4000, at: [3, 4.2], y: 400, back: 900, low: -60, fov: 40, begin: (F, c) => { c.ground = null; c.scars.columns.add(v3(0, 4, -500), 1, 200, -90); c._launch(v3(-500, 170, z), v3(1, 0.05, 0).normalize(), 330, null, true); return v3(20, 190, -500); }, each: (F, c, i) => { if (i === 210) c.explode(v3(30, 230, z), 1.8); } }); },
  ring: () => fight('ring', { z: 4000, at: [0.12, 0.25, 0.4, 0.6], y: 400, back: 360, low: -170, begin: (F, c) => { const p = v3(0, 4, -500); c.groundBlast(p, 1.4, true); return v3(0, 10, -500); } }),
  sea: () => fight('into the sea', { z: 4000, at: [0.15, 0.5, 1.5, 4, 12], y: 400, back: 260, low: -50, begin: (F, c) => { const p = v3(0, 4, -500); c.groundBlast(p, 1.2, true); c.scars.add(p, 0, 34, 1); return v3(0, 30, -500); } }),
  land: () => fight('burning ground', { z: 4000, at: [0.5, 2, 15], y: 400, back: 260, low: -30, begin: (F, c) => { const p = v3(0, 4, -500); c.groundBlast(p, 1.2, false); c.scars.add(p, 0.5, 17, 1); return v3(0, 45, -500); } }),
  fires: () => { for (const hour of ['dusk', 'night', 'noon']) fight('fire', { hour, at: hour === 'dusk' ? [6, 6.1, 6.2, 6.3, 6.5, 6.7] : [6], y: 400, back: 90, low: -14, begin: (F, c) => { c.scars.add(v3(0, 4, -500), 0.5, 17, 1); return v3(0, 22, -500); } }); },
  trail: () => { for (const [n, h, t] of [['trail', 'noon', [0.8, 2.5, 5, 8]], ['trail against the sun', 'back', [3]], ['trail at dusk', 'dusk', [2.5]]]) fight(n, { hour: h, at: t, back: 260, low: 40, begin: (F, c) => { c.ground = null; c._launch(v3(-700, 1500, -400), v3(1, 0.1, 0).normalize(), 330, null, true); return v3(0, 1530, -400); } }); },
  chase: () => fight('own missile', { at: [0.5, 1.2, 2.5], back: 14, low: -3, begin: (F, c, f) => { const p = f.pos, d = f.forward.clone(); c._launch(p.clone().addScaledVector(f.right, 3), d, 320, null, true); return () => f.pos.clone(); } }),
  falls: () => fight('falling', { at: [1.5, 4, 8], y: 1600, back: 120, low: 8, aside: 50, begin: (F, c) => { const [e] = c.spawn(1, { kind: 'fighter', hold: 99 }); e.pos.set(0, 1600, -500); e.fwd.set(0.8, 0, -0.6); e.vel.copy(e.fwd).multiplyScalar(230); c.ends.force = 'dive'; e.hp = 1; c._hitEnemy(e, 999, 'missile'); return () => e.pos; } }),
  hurt: () => fight('hit and flying', { at: [3], y: 1600, back: 90, low: 8, aside: 50, begin: (F, c) => { const [e] = c.spawn(1, { kind: 'fighter', hold: 99 }); e.pos.set(0, 1600, -500); e.fwd.set(0.8, 0, -0.6); e.vel.copy(e.fwd).multiplyScalar(230); e.hp *= 0.2; return () => e.pos; } }),
  flares: () => { for (const hour of ['dusk', 'noon', 'night']) fight('flares', { hour, at: [0.6, 1.8], back: 60, low: 0, aside: 45, begin: (F, c, f) => { c.flare(); const last = f.pos.clone(); return () => { const p = c.parts.find(q => q.alive && q.kind === 'flare'); if (p) last.copy(p.pos); return last; }; } }); },
  burner: () => {
    for (const [n, hour, eye, power] of [['burner', 'noon', [0, 1.6, 15], 1], ['burner', 'dusk', [0, 1.6, 15], 1], ['burner', 'noon', [11, 1, 3.5], 1], ['burner', 'dusk', [11, 1, 3.5], 1], ['burner', 'night', [6, 1.5, 11], 1], ['burner', 'night', [0, 1.6, 15], 1], ['cruise', 'dusk', [0, 1.6, 15], 0.3]]) {
      const cam = new THREE.PerspectiveCamera(eye[0] ? 40 : 24, W / H, 0.5, 60000), out = []; cam.position.set(eye[0], 3000 + eye[1], eye[2]); cam.lookAt(0, 3000, eye[0] ? 3.5 : 0); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
      for (const s of [-1, 1]) { const m = makePlume({ kind: 'big' }), b = new Burner().update(0, power, 3000, 0.9); setPlume(m, b, 3.3 + s * 0.4, new THREE.Vector2(), s * 0.29 + 0.5); m.material.uniforms.uGain.value = hour === 'noon' ? 0.6 : hour === 'dusk' ? 1 : 0.8; if (m.material.uniforms.uNoon) { m.material.uniforms.uNoon.value = { noon: 1, dusk: 0.17, night: 0 }[hour]; setPlume(m, b, 3.3 + s * 0.4, new THREE.Vector2(), s * 0.29 + 0.5); } m.position.set(s * 0.62, 3000, 0); m.scale.setScalar(0.5); m.updateMatrixWorld(); out.push([m, 2]); }
      picture(`${n} ${hour}`, hour, cam, out);
    }
  },
};
// the player's own: the white trail high up, a hurt engine's smoke, spray off the sea
S.own = async () => {
  const { Trail } = await import('../src/jet.js');
  for (const [n, a, col, str, eye, hour] of [['contrail', [64, 0.5, 3.4, 0.875], 2.2, 0.5, [6, 6, 40], 'noon'], ['contrail aside', [64, 0.5, 3.4, 0.875], 2.2, 0.5, [70, 5, 90], 'back'], ['black smoke', [48, 0.5, 7.5, 0.75], 0.05, 1, [30, 8, 50], 'noon'], ['spray', [48, 1.6, 22, 0.875], 2.4, 0.34, [8, 6, 34], 'noon'], ['wingtip', [56, 0.045, 0.85, 0], 2.2, 0.7, [8, 6, 34], 'noon']]) {
    const t = new Trail(...a), cam = new THREE.PerspectiveCamera(52, W / H, 1, 60000), y = n === 'spray' ? 4 : 3000, K = HOURS[hour]; t.sun.set(...K.sun).normalize();
    for (let i = 0; i < 70; i++) t.push(v3(Math.sin(i * 0.05) * 2, y, 260 - i * 4.2), str);
    cam.position.set(eye[0], y + eye[1], eye[2]); cam.lookAt(0, y, -20); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); t.rebuild(cam.position); t.material.uniforms.uColor.value.set(...K.a.map((q, i) => q * 3.4 + K.e[i] * 0.13)).multiplyScalar(col / 2.2); picture(n, hour, cam, [[t.mesh, 1]]);
  }
};
// the mist over the wings in a hard pull
S.mist = async () => {
  const { makeVapour, vapourGeometry } = await import('../src/jet.js'), wing = [[1.4, -4.2], [2.2, -1.6], [6.6, 2.4], [6.6, 4.0], [1.4, 4.6]];
  for (const [n, hour, eye, amount, time] of [['mist', 'noon', [0, 9, 15], 0.45, 1], ['mist hard', 'noon', [0, 9, 15], 0.9, 1], ['mist hard', 'noon', [0, 9, 15], 0.9, 1.1], ['mist low eye', 'back', [0, 3.2, 17], 0.9, 2], ['mist dusk', 'dusk', [9, 6, 11], 0.9, 3]]) {
    const m = makeVapour(noise), K = HOURS[hour], cam = new THREE.PerspectiveCamera(48, W / H, 0.5, 60000); vapourGeometry(m.geometry, [{ wing, y: 0, rise: 0 }]); m.visible = true; m.position.set(0, 3000, 0);
    m.material.uniforms.uAmount.value = amount; m.material.uniforms.uTime.value = time; m.material.uniforms.uColor.value.set(...K.a.map((q, i) => q * 3.2 + K.e[i] * 0.12));
    cam.position.set(eye[0], 3000 + eye[1], eye[2]); cam.lookAt(0, 3000, 0); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); picture(n, hour, cam, [[m, 1]]);
  }
};
const want = process.argv.slice(3), out = process.argv[2] ?? 'shots/lab.jpg';
for (const k in S) if (!want.length || want.includes(k)) await S[k]();
fs.writeFileSync(path.join(dir, 'list'), orders.join('\n')); const t0 = Date.now(), run = spawnSync(exe, [path.join(dir, 'list')], { encoding: 'utf8' }); console.log(run.stdout.trim(), run.status, `${names.length} pictures, ${Date.now() - t0} ms`);
fs.writeFileSync(path.join(dir, 'names.json'), JSON.stringify(names));
const py = spawnSync('python3', [path.join(root, 'tools/firelab.py'), dir, String(W), String(H), String(process.env.LAB_COLS ?? Math.min(4, Math.max(2, Math.ceil(Math.sqrt(names.length))))), out], { encoding: 'utf8' }); console.log(py.stdout.trim(), py.stderr.slice(-600));
fs.rmSync(dir, { recursive: true, force: true });
