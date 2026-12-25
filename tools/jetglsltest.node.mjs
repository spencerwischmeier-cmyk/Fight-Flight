// The shaders of everything on the player's jet (skin with its soot and torn holes, glass, pipes, pilot, wheels...) put
// together by the real three.js behind a stand-in graphics card, then compiled by this machine's own software driver
// (tools/glslcheck.c, as tools/glsltest.node.mjs does): no browser, no queue. A skin that does not compile is an
// aircraft that is not there. usage: node tools/jetglsltest.node.mjs     (says so and passes where there is no driver)
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import * as THREE from 'three';
const root = path.resolve(import.meta.dirname, '..'), dir = path.join(root, 'shots/jetglsl'); fs.mkdirSync(dir, { recursive: true });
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

const { Jet } = await import('../src/jet.js');
const plain = soft({ capabilities: { getMaxAnisotropy: () => 4, isWebGL2: true }, shadowMap: {}, xr: {}, info: {}, coordinateSystem: THREE.WebGLCoordinateSystem, autoClear: true, toneMapping: THREE.NoToneMapping });
const atmo = { ambSky: [0.2, 0.3, 0.5], ambHorizon: [0.4, 0.4, 0.5], sunIrradiance: () => [3, 2.5, 2], texture: null, sunAz: new THREE.Vector2(1, 0), sunDir: new THREE.Vector3(0.3, 0.5, 0.8).normalize() };
const world = { shared: { uSunDir: { value: atmo.sunDir }, uCamPos: { value: new THREE.Vector3() } }, field: {}, sunAtCamera: [3, 2.5, 2], cloudTexture: null, width: 844, height: 390, cloudRT: { textures: [null, null] }, hdr: null };
const jet = new Jet(plain, world, atmo);

const real = new THREE.WebGLRenderer({ canvas: canvas(), context: gl }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(), args = [];
real.debug.checkShaderErrors = false;
const sun = new THREE.DirectionalLight(); scene.add(sun, new THREE.HemisphereLight());
// (the surroundings' light, as the game hands it over: the glass cannot be put together without it)
const around = new THREE.DataTexture(new Uint8Array(4 * 768 * 1024), 768, 1024); around.mapping = THREE.CubeUVReflectionMapping; scene.environment = around;
const seen = new Set(); let torn = false;
for (const [name, m] of Object.entries({ ...jet.mats, 'moving surfaces shadow': jet.mats.skin.moves.depth })) for (const mat of [m].flat()) {
  if (!mat?.isMaterial || seen.has(mat)) continue; seen.add(mat);
  const g = new THREE.BoxGeometry(), mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.receiveShadow = true;
  const from = pairs.length; scene.add(mesh); mat.visible = true;
  try { real.render(scene, cam); } catch (e) { console.log('FAIL', name, e.message); process.exitCode = 1; }
  scene.remove(mesh);
  pairs.slice(from).forEach((p, i) => {
    const f = path.join(dir, name + (i || '')); fs.writeFileSync(f + '.vert', p[0]); fs.writeFileSync(f + '.frag', p[1]); args.push(`the jet's ${name}`, f + '.vert', f + '.frag');
    if ((name === 'skin' || name.startsWith('moving')) && !p[0].includes('uMoves[int(aMove')) { console.log('FAIL', name, 'does not turn its moving surfaces'); process.exitCode = 1; }
    if (name === 'skin') torn = p[1].includes('vNormalMapUv.y > 0.952');
  });
}
console.warn = warn;
const r = spawnSync(exe, args, { encoding: 'utf8', env: { ...process.env, LIBGL_ALWAYS_SOFTWARE: '1' } });
process.stdout.write((r.stdout + r.stderr).split('\n').filter(l => l && !/MESA|libEGL/.test(l)).join('\n') + '\n');
if (!torn) { console.log('FAIL the bare metal inside the holes is not in the skin\'s shader'); process.exitCode = 1; }
if (r.status || args.length < 9) process.exitCode = 1;
console.log(process.exitCode ? 'FAILED' : `all passed (${args.length / 3} shaders)`);
process.exit(process.exitCode ?? 0);
