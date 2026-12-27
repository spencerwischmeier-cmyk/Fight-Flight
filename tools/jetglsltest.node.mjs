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

const { Jet } = await import('../src/jet.js'), { friendMaterial } = await import('../src/friend-shape.js');
const plain = soft({ capabilities: { getMaxAnisotropy: () => 4, isWebGL2: true }, shadowMap: {}, xr: {}, info: {}, coordinateSystem: THREE.WebGLCoordinateSystem, autoClear: true, toneMapping: THREE.NoToneMapping });
const atmo = { ambSky: [0.2, 0.3, 0.5], ambHorizon: [0.4, 0.4, 0.5], sunIrradiance: () => [3, 2.5, 2], texture: null, sunAz: new THREE.Vector2(1, 0), sunDir: new THREE.Vector3(0.3, 0.5, 0.8).normalize() };
const world = { shared: { uSunDir: { value: atmo.sunDir }, uCamPos: { value: new THREE.Vector3() } }, field: { uWeather: { value: null }, uDrift: { value: new THREE.Vector3() } }, sunAtCamera: [3, 2.5, 2], cloudTexture: null, width: 844, height: 390, cloudRT: { textures: [null, null] }, hdr: null };
const jet = new Jet(plain, world, atmo);

const real = new THREE.WebGLRenderer({ canvas: canvas(), context: gl }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(), args = [];
real.debug.checkShaderErrors = false;
const sun = new THREE.DirectionalLight(); scene.add(sun, new THREE.HemisphereLight());
// (the surroundings' light, as the game hands it over: the glass cannot be put together without it)
const around = new THREE.DataTexture(new Uint8Array(4 * 768 * 1024), 768, 1024); around.mapping = THREE.CubeUVReflectionMapping; scene.environment = around;
const { Glory, Trace } = await import('../src/glory.js');
const seen = new Set(); let torn = false;
for (const [name, m] of Object.entries({ ...jet.mats, 'pipe glow': jet.glow, ...(jet.stores?.mesh?.short ? { 'a missile on its rail': jet.stores.mesh.short.material } : {}), 'moving surfaces shadow': jet.mats.skin.moves.depth, 'friend close up': friendMaterial(jet.far, [4, 2, 0.6], 3), 'shadow on cloud': new Glory(jet).mesh.material, 'shadow on land': new Trace(jet).mesh.material })) for (const mat of [m].flat()) {
  if (!mat?.isMaterial || seen.has(mat)) continue; seen.add(mat);
  const g = new THREE.BoxGeometry(), mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.receiveShadow = true;
  const from = pairs.length; scene.add(mesh); mat.visible = true;
  try { real.render(scene, cam); } catch (e) { console.log('FAIL', name, e.message); process.exitCode = 1; }
  scene.remove(mesh);
  pairs.slice(from).forEach((p, i) => {
    const f = path.join(dir, name + (i || '')); fs.writeFileSync(f + '.vert', p[0]); fs.writeFileSync(f + '.frag', p[1]); args.push(`the jet's ${name}`, f + '.vert', f + '.frag');
    if ((/^(skin|gear|tyre|frame|moving)/.test(name)) && !p[0].includes('uMoves[int(aMove')) { console.log('FAIL', name, 'does not turn its moving surfaces'); process.exitCode = 1; }
    if (name === 'skin') torn = p[1].includes('vNormalMapUv.y > 0.952');
  });
}
console.warn = warn;
const r = spawnSync(exe, args, { encoding: 'utf8', env: { ...process.env, LIBGL_ALWAYS_SOFTWARE: '1' } });
process.stdout.write((r.stdout + r.stderr).split('\n').filter(l => l && !/MESA|libEGL/.test(l)).join('\n') + '\n');
// Do the moving pieces come out of these very shaders where their own hinges put them? (Run over every corner by the same driver.)
{
  const run = path.join(dir, 'run'), made = spawnSync('gcc', ['-O1', '-w', '-o', run, path.join(root, 'tools/glslrun.c'), '-l:libEGL.so.1', '-l:libGLESv2.so.2'], { encoding: 'utf8' }), v = new THREE.Vector3(), w = new THREE.Vector3(), { poseMovers } = await import('../src/jet-mount.js');
  poseMovers(jet.model, jet.movers, { roll: 0.8, pitch: -0.6, yaw: 0.7, flap: 0.5, brake: 1, gear: 0.6, bay: 1 }, {}); jet.body.group.updateMatrixWorld(true);
  const flat = new THREE.Matrix4().copy(jet.body.group.matrixWorld).invert(), m4 = new THREE.Matrix4(), m3 = new THREE.Matrix3();
  for (const { mesh, list, places } of jet.movers.joints) for (const shader of [mesh.material === jet.mats.skin ? 'skin' : mesh.material === jet.mats.tyre ? 'tyre' : 'gear', 'moving surfaces shadow']) {
    const stem = [shader, 'gear', 'frame'].map(f => path.join(dir, f)).find(f => fs.existsSync(f + '.vert')), A = mesh.geometry.attributes, n = A.position.count, put = new Float32Array(384 + n * 7), file = path.join(dir, 'corners');
    places.forEach((M, i) => M.toArray(put, i * 16)); for (let i = 0; i < n; i++) put.set([A.position.getX(i), A.position.getY(i), A.position.getZ(i), A.normal.getX(i), A.normal.getY(i), A.normal.getZ(i), A.aMove.getX(i)], 384 + i * 7);
    fs.writeFileSync(file + '.in', put); const r = spawnSync(run, [stem + '.vert', file + '.in', file + '.out'], { encoding: 'utf8', env: { ...process.env, LIBGL_ALWAYS_SOFTWARE: '1' } });
    let off = 0, turned = 0, seen = 0;
    if (made.status === 0 && r.status === 0) {
      const raw = fs.readFileSync(file + '.out'), got = new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4), wide = got.length / n; let at = 0;
      for (const m of list) { m4.multiplyMatrices(flat, m.mesh.matrixWorld); m3.setFromMatrix4(m4); const P = m.mesh.geometry.attributes.position, N = m.mesh.geometry.attributes.normal;
        for (let k = 0; k < P.count; k++, at++, seen++) { off = Math.max(off, v.fromBufferAttribute(P, k).applyMatrix4(m4).distanceTo(w.set(got[at * wide], got[at * wide + 1], got[at * wide + 2]))); if (wide === 7 && N.getX(k) ** 2 + N.getY(k) ** 2 + N.getZ(k) ** 2 > 0.5) turned = Math.max(turned, v.fromBufferAttribute(N, k).applyMatrix3(m3).normalize().distanceTo(w.set(got[at * 7 + 4], got[at * 7 + 5], got[at * 7 + 6]))); } }
    }
    const ok = seen === n && n > 50 && off < 1e-4 && turned < 1e-3; if (!ok) process.exitCode = 1;
    console.log(`${ok ? 'PASS' : 'FAIL'} ${mesh.name} (${path.basename(stem)}): ${seen} of ${n} corners come out where their hinges put them, off by ${off.toExponential(1)} m at most${turned ? `, facing right within ${turned.toExponential(1)}` : ''} ${r.stdout ?? ''}`);
  }
}
if (!torn) { console.log('FAIL the bare metal inside the holes is not in the skin\'s shader'); process.exitCode = 1; }
if (r.status || args.length < 9) process.exitCode = 1;
console.log(process.exitCode ? 'FAILED' : `all passed (${args.length / 3} shaders)`);
process.exit(process.exitCode ?? 0);
