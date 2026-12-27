// Every shader in the fight's part of the picture (enemy jets, ships, sites, the carrier and her wake, sprites) put together by
// the real three.js behind a stand-in graphics card, then compiled by this machine's own software driver: as
// tools/jetglsltest.node.mjs does for the jet. usage: node tools/foesglsltest.node.mjs   (says so and passes where there is no driver)
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import * as THREE from 'three';
const root = path.resolve(import.meta.dirname, '..'), dir = path.join(root, 'shots/foesglsl'); fs.mkdirSync(dir, { recursive: true });
const exe = path.join(dir, 'check'), cc = spawnSync('gcc', ['-O1', '-w', '-o', exe, path.join(root, 'tools/glslcheck.c'), '-l:libEGL.so.1', '-l:libGLESv2.so.2'], { encoding: 'utf8' });
if (cc.status !== 0) { console.log('no compiler or driver here: skipped'); process.exit(0); }

// a stand-in page
const soft = (base = {}) => new Proxy(base, {
  get(t, k) {
    if (k in t) return t[k];
    if (k === 'createRadialGradient' || k === 'createLinearGradient') return () => ({ addColorStop() {} });
    if (k === 'getImageData' || k === 'createImageData') return (...a) => { const [w, h] = a.length > 2 ? a.slice(2) : a; return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; };
    return () => {};
  },
  set(t, k, v) { t[k] = v; return true; },
});
const canvas = () => { const g = soft(), c = { width: 64, height: 64, style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => g }; return c; };
globalThis.document = { createElement: canvas, createElementNS: canvas };
globalThis.self ??= globalThis;
const warn = console.warn; console.warn = () => {};

// ...and a stand-in graphics card, that only keeps the text of the shaders it is given
const pairs = [], codes = {}; let n = 1;
const known = {
  getContextAttributes: () => ({ alpha: true, depth: true }), getShaderPrecisionFormat: () => ({ precision: 23, rangeMin: 127, rangeMax: 127 }), getExtension: () => ({}), getSupportedExtensions: () => [],
  getParameter: k => (k === codes.VERSION ? 'WebGL 2.0' : k === codes.SHADING_LANGUAGE_VERSION ? 'WebGL GLSL ES 3.00' : k === codes.SCISSOR_BOX || k === codes.VIEWPORT ? [0, 0, 64, 64] : 4096),
  createShader: t => ({ t }), shaderSource: (s, text) => { s.text = text; }, createProgram: () => ({ s: [] }), attachShader: (p, s) => { p.s.push(s); },
  linkProgram: p => { pairs.push(p.s.map(s => s.text)); }, getProgramParameter: (p, k) => (k === codes.LINK_STATUS || k === codes.COMPLETION_STATUS_KHR ? true : 0), getShaderParameter: () => true,
  getProgramInfoLog: () => '', getShaderInfoLog: () => '', getError: () => 0, checkFramebufferStatus: () => codes.FRAMEBUFFER_COMPLETE, isContextLost: () => false, getAttribLocation: () => -1, getUniformLocation: () => null, getActiveUniform: () => null, getActiveAttrib: () => null,
};
const gl = new Proxy(known, { get(t, k) { if (k in t) return t[k]; if (typeof k === 'string' && /^[A-Z][A-Z0-9_]*$/.test(k)) return codes[k] ??= 5000 + n++; if (typeof k === 'string' && k.startsWith('create')) return () => ({}); return () => {}; } });
for (const k of ['VERSION', 'SHADING_LANGUAGE_VERSION', 'SCISSOR_BOX', 'VIEWPORT', 'LINK_STATUS', 'FRAMEBUFFER_COMPLETE']) void gl[k];

const { game } = await import('../src/game.js'), { Flight } = await import('../src/flight.js'), { Combat } = await import('../src/combat.js');
const u = value => ({ value }), far = { uCloudTex: u(null), uCloudDist: u(null), uVeilRes: u(new THREE.Vector2(1, 1)), uHaze: u(new THREE.Color()), uSmoke: u(new THREE.Vector3()), uFarMap: u(null), uFarDrift: u(new THREE.Vector3()), uFarSun: u(new THREE.Vector3(0, 1, 0)), uFarLow: u(1400), uFarBelow: u(new THREE.Vector3()), uDay: u(new THREE.Vector2(1, 1)) }, fight = new THREE.Scene();
const flight = new Flight({ pitch: 0 }), C = new Combat({ jet: { far, paint: { map: null, orm: null }, scene: fight }, world: { noise: null, cloudAt: () => 0, cloudBetween: () => 0, shared: { uSunDir: u(new THREE.Vector3(0, 1, 0)) } }, flight }); Object.assign(game, { flight, combat: C });
const real = new THREE.WebGLRenderer({ canvas: canvas(), context: gl }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(), args = []; real.debug.checkShaderErrors = false;
scene.add(new THREE.DirectionalLight(), new THREE.HemisphereLight()); const around = new THREE.DataTexture(new Uint8Array(4 * 768 * 1024), 768, 1024); around.mapping = THREE.CubeUVReflectionMapping; scene.environment = around;
{ const had = game.jet; game.jet = { scene: fight, far }; (await import('../src/mission-raft.js')).readyRaft(); (await import('../src/mission-lamps.js')).readyLamps(6); game.jet = had; }          // (the raft, its dye, and the harbour's lamps: the second act's)
C.carrier.build(); const seen = new Set(), names = new Map([[C.carrier.mat, 'the ships'], [C.carrier.wake.material, 'the wake'], [C.station.near.material, 'the station']]), all = []; fight.traverse(o => { if (o.material && o.geometry) all.push(o); });
for (const o of all) for (const mat of [o.material].flat()) {
  const how = `${mat.uuid}${!!o.isInstancedMesh}`; if (seen.has(how)) continue; seen.add(how);
  const m = o.isInstancedMesh ? new THREE.InstancedMesh(new THREE.BufferGeometry().copy(o.geometry), mat, 1) : new THREE.Mesh(o.geometry, mat); if (o.isInstancedMesh && o.instanceColor) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3), 3);
  m.frustumCulled = false; const from = pairs.length; scene.add(m);
  try { real.render(scene, cam); } catch (e) { console.log('FAIL', names.get(mat) ?? mat.type, e.message); process.exitCode = 1; }
  scene.remove(m);
  pairs.slice(from).forEach((p, i) => { const name = `${names.get(mat) || o.name || mat.type}${o.isInstancedMesh ? ', many' : ''} ${args.length / 3}`, f = path.join(dir, String(args.length / 3)); fs.writeFileSync(f + '.vert', p[0]); fs.writeFileSync(f + '.frag', p[1]); args.push(name, f + '.vert', f + '.frag'); void i; });
}
const r = spawnSync(exe, args, { encoding: 'utf8', env: { ...process.env, LIBGL_ALWAYS_SOFTWARE: '1' } }); process.stdout.write(r.stdout + r.stderr.split('\n').filter(l => l && !/MESA|libEGL/.test(l)).join('\n'));
// (ships share one shader, wakes another: known by what is in them)
const text = args.filter((_, i) => i % 3 === 2).map(f => fs.readFileSync(f, 'utf8')); for (const [what, word] of [['the ships\' sides', 'pxs'], ['the wake', 'uPace'], ['the roads in the snow', 'cleat'], ['where an aircraft tore', 'bones'], ['where a ship broke', 'rag']]) { const ok = text.some(t => t.includes(word)); console.log(ok ? 'PASS' : 'FAIL', `${what}: looked at`); if (!ok) process.exitCode = 1; }
process.exit(r.status === 2 ? 0 : r.status || process.exitCode || 0);
