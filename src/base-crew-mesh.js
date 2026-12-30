// Draws what base-crew.js works out: people and vehicles (one mesh), two kinds of parked aircraft (one mesh each, drawn several times), and the
// soft shadows under all of them (one mesh): four draw calls. Also the photographs of steel and concrete on the airfield's walls (art/).
import * as THREE from 'three';
import { halfInSteps } from './short-numbers.js';
import { some } from './in-steps.js';
import { makeCrew, ROWS } from './base-crew.js';
import { renewed } from './textures.js';
import { InSight, seenAt, tidyingUp } from './in-sight.js';

// The photographs, made half as big as they come (512 x 512: four megabytes for the three with their smaller copies). Until they are there, or if they never
// come, one pixel of their average colour stands in, and the shader's own streaks and ribs are still there.
const plain = (r, g, b) => { const t = new THREE.DataTexture(new Float32Array([r, g, b, 1]), 1, 1, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; };
const PICTURES = { uSteel: ['corrugated', [0.280, 0.287, 0.239]], uWall: ['wall', [0.297, 0.293, 0.268]], uPlate: ['plating', [0.323, 0.332, 0.325]] }, pictures = {};
for (const [k, [, c]] of Object.entries(PICTURES)) pictures[k] = { value: plain(...c) };
let asked = false;
function loadPictures() {
  if (asked || typeof Image === 'undefined' || !document.createElement) return; asked = true;
  for (const [k, [name]] of Object.entries(PICTURES)) new THREE.ImageLoader().load(new URL(`../art/${name}.webp`, import.meta.url).href, img => {
    const c = document.createElement('canvas'), g = (c.width = c.height = 512, c.getContext('2d')); if (!g) return; g.drawImage(img, 0, 0, 512, 512);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; pictures[k].value = t;
  }, undefined, () => {});
}
export const GALE = { value: 0.62 };                         // how hard the wind blows here, 0 to 1.3 (base-ground.js sets it by the sky; the windsocks show it)
export const WET = { value: 0 };                             // how wet everything is, 0 to 1 (base-ground.js: wet in half a minute, dry in three)
export const CREWED = { value: 0 };                          // 1 while the crew, the vehicles and the parked aircraft are drawn: what the floors under a roof hold of their shadows waits for them (round 28)
export const yardLook = field => ({ ...pictures, uFieldAt: { value: new THREE.Vector4(field.x, field.z, field.ax, field.az) }, uFieldY: { value: field.height }, uGaleHere: GALE, uWetGround: WET, uCrewed: CREWED });

// A soft dark patch under each thing, and with the sun up a streak away from it; they go where the things go.
export const SHADE_VERT = /* glsl */`
attribute vec4 aAt; attribute vec4 aSize;                    // u, v, turn, strength; half length, half width, height
uniform vec4 uFieldAt; uniform float uFieldY; uniform vec3 uSun;       // the way to the sun along u and v, the tangent of its height
varying vec2 vAt; varying vec2 vHalf; varying float vKind, vK;
void main() {
  float c = cos(aAt.z), s = sin(aAt.z); vec2 p, q = position.xz; vKind = position.y; vK = aAt.w;
  if (vKind < 0.5) { vHalf = aSize.xy; vAt = q * (aSize.xy + 0.3 + 0.35 * aSize.z); p = vec2(c * vAt.x - s * vAt.y, s * vAt.x + c * vAt.y); }
  else {
    vec2 to = -uSun.xy; float l = min(aSize.z / max(uSun.z, 0.06), 34.0), w = abs(dot(vec2(-to.y, to.x), vec2(c, s))) * aSize.x + abs(dot(vec2(-to.y, to.x), vec2(-s, c))) * aSize.y;
    vHalf = vec2(l, w); vAt = vec2((q.x * 0.5 + 0.5) * (l + 0.5), q.y * (w + 0.35 + 0.02 * l)); p = to * vAt.x + vec2(-to.y, to.x) * vAt.y; vK = uSun.z > 0.06 ? aAt.w : 0.0;
  }
  p += aAt.xy;
  vec3 w = vec3(uFieldAt.x + uFieldAt.z * p.x - uFieldAt.w * p.y, uFieldY + 0.055, uFieldAt.y + uFieldAt.w * p.x + uFieldAt.z * p.y);
  w.xz = cameraPosition.xz + mod(w.xz - cameraPosition.xz + 32768.0, 65536.0) - 32768.0;
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}`;
export const SHADE_FRAG = /* glsl */`
varying vec2 vAt; varying vec2 vHalf; varying float vKind, vK;
void main() {
  float a;
  if (vKind < 0.5) { vec2 d = max(abs(vAt) - vHalf * 0.8, 0.0); float soft = 0.16 + 0.45 * min(vHalf.x, vHalf.y); a = 0.72 * exp(-dot(d, d) / (soft * soft)); }
  else { float blur = 0.05 + 0.03 * vAt.x; a = 0.62 * smoothstep(vHalf.x + 0.4, vHalf.x * 0.7, vAt.x);
    float t = vAt.x / vHalf.x, w = vHalf.y; if (w > 0.5) a *= smoothstep(0.0, min(1.6, 0.45 * vHalf.x), vAt.x);
    if (w < 0.5) { w *= mix(mix(0.62, 1.12, smoothstep(0.42, 0.74, t)), 0.42, smoothstep(0.80, 0.87, t)); a *= smoothstep(-0.02, 0.10, vAt.x) * mix(smoothstep(-0.02, 0.05, abs(vAt.y) - 0.012), 1.0, smoothstep(0.22, 0.44, t)); }      // (a man: two legs, shoulders, a head)
    a *= smoothstep(w + blur, w - blur, abs(vAt.y)); }
  gl_FragColor = vec4(0.0, 0.0, 0.0, a * vK);
}`;

// Vapour: steam from the air plant behind the sheds, smoke from the huts' chimneys, the start carts' exhaust. A few soft puffs that rise, swell, lean
// with the wind and thin out, worked out wholly by the graphics chip: one draw call, 8 puffs to a place. [u, y, v, how wide at the end, metres it rises, seconds, how dark]
export const VENTS = [[-159, 1.8, -185, 2.6, 6, 7, 0], [-79, 1.8, -185, 2.6, 6, 8, 0], [1, 1.8, -181.5, 2.4, 5, 7, 0], [-295, 6.8, -123.5, 1.9, 7, 9, 0.45], [-269, 6.8, -149.5, 1.7, 6, 9, 0.45], [71, 1.5, -113, 1.0, 2.6, 3, 0.8], [-204, 1.5, -130, 1.0, 2.6, 3, 0.8], [-174, 6.9, -186, 1.6, 5, 6, 0]], PUFFS = 8;
export const PUFF_VERT = /* glsl */`
attribute vec4 aAt; attribute vec4 aHow;                     // u, y, v, a number of its own; width, rise, seconds, dark
uniform vec4 uFieldAt; uniform float uFieldY, uTime;
varying vec2 vAt; varying vec3 vK;
void main() {
  float a = fract(uTime / aHow.z + aAt.w), n = floor(uTime / aHow.z + aAt.w), h = fract(sin(n * 12.9898 + aAt.w * 78.233 + aAt.x) * 43758.5);
  vec3 p = vec3(aAt.x, aAt.y, aAt.z) + vec3(aHow.y * a * a * (0.7 + 0.5 * h), aHow.y * (1.0 - (1.0 - a) * (1.0 - a)) * (0.8 + 0.4 * h), aHow.y * 0.25 * a * (h - 0.3));
  vec3 w = vec3(uFieldAt.x + uFieldAt.z * p.x - uFieldAt.w * p.z, uFieldY + p.y, uFieldAt.y + uFieldAt.w * p.x + uFieldAt.z * p.z);
  w.xz = cameraPosition.xz + mod(w.xz - cameraPosition.xz + 32768.0, 65536.0) - 32768.0;
  float r = aHow.x * (0.24 + 0.76 * sqrt(a));      // (young ones are drawn out along their way up, or a chimney blows balls)
  vAt = position.xy; vK = vec3(smoothstep(0.0, 0.10, a) * (1.0 - a) * (1.0 - a), aHow.w, h);
  gl_Position = projectionMatrix * (viewMatrix * vec4(w, 1.0) + vec4(position.xy * r * vec2(0.85, 1.0 + 1.2 * (1.0 - a) * (1.0 - a)), 0.0, 0.0));
}`;
export const PUFF_FRAG = /* glsl */`
uniform sampler2D uNoise; uniform vec3 uAmbSky, uSunLow; uniform float uAmbK, uSunK, uLamps, uTime;
varying vec2 vAt; varying vec3 vK;
void main() {
  float d = dot(vAt, vAt); if (d > 1.0) discard;
  float wisp = texture2D(uNoise, vAt * 0.055 + vec2(vK.z, vK.z * 3.7 - uTime * 0.012)).r, a = vK.x * (1.0 - d) * (1.0 - d) * smoothstep(0.25, 0.75, wisp + 0.22 * (1.0 - d)) * mix(0.44, 0.24, step(0.5, vK.y));
  vec3 light = uAmbSky * 2.4 * uAmbK + uSunLow * uSunK * 0.20 * (0.7 + 0.3 * vAt.y) + vec3(1.0, 0.8, 0.55) * uLamps * 0.05;
  gl_FragColor = vec4(light * mix(0.80, 0.07, vK.y), a);
}`;

export function installCrew({ scene, look, field, sun }) {
  const C = makeCrew(), tex = new THREE.DataTexture(C.T, 3, ROWS, THREE.RGBAFormat, THREE.FloatType), own = yardLook(field), meshes = []; tex.needsUpdate = true;
  let ready = false, light = [1, 1], drawn = -1; const F = { x: field.x, y: field.height, z: field.z, ax: field.ax, az: field.az }; const eye = { u: 0, y: 0, v: 0, zoom: 1 };
  const mesh = (name, defines, many) => {
    const base = look(), m = new THREE.Mesh(many ? new THREE.InstancedBufferGeometry() : new THREE.BufferGeometry(), new THREE.ShaderMaterial({ ...base, uniforms: { ...base.uniforms, ...own, uBones: { value: tex } }, defines: { STRUCT: 1, CLOSE: 1, MOVES: 1, ...defines } }));
    for (const [k, n] of [['position', 3], ['normal', 3], ['aTint', 4], ['aShade', 2], ['aBone', 1]]) m.geometry.setAttribute(k, new THREE.BufferAttribute(new Float32Array(3 * n), n));      // (a speck, so that the warm-up builds the shader)
    if (many) { m.geometry.setAttribute('aFrom', new THREE.InstancedBufferAttribute(new Float32Array(2), 2)); m.geometry.instanceCount = 1; }
    m.name = name; m.frustumCulled = false; m.visible = false; scene.add(m); meshes.push(m); return m;
  };
  const life = mesh('airfield crew', {}), jets = Object.fromEntries(Object.keys(C.jets).map(id => [id, mesh('parked ' + id, { MANY: 1 }, true)])); for (const m of Object.values(jets)) m.renderOrder = 0.6;      // (after the ground and the sheds: their canopies are clear)
  // the corners into the graphics chip's lists: 30 bytes each
  // (each in steps that stop for breath, round 43: one parked aircraft in one go was a tenth of a second on a slow phone, as he took off beside it)
  const fill = function* (m, B, rows) {
    if (rows) m.userData.sight = new InSight(m, yield* tidyingUp(B, 0, { rough: [0.3], whole: rows.length > 2 }));
    const g = rows ? new THREE.InstancedBufferGeometry() : new THREE.BufferGeometry(), n = B.pos.length / 3, { nor, tint } = B.ready ?? (yield* pack(B)), sh = new Uint8Array(n * 4);
    yield; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(B.pos), 3)); yield; g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('aTint', tint);
    g.setAttribute('aShade', new THREE.BufferAttribute(sh, 4, true)); g.setAttribute('aBone', new THREE.BufferAttribute(new Uint16Array(B.bone), 1)); const all = n > 65535 ? new Uint32Array(B.idx) : new Uint16Array(B.idx);
    if (m === life) { C.pick(null); m.userData.sight = new InSight(m, C.places); } g.setIndex(new THREE.BufferAttribute(all, 1));
    if (rows) { g.setAttribute('aFrom', new THREE.InstancedBufferAttribute(new Float32Array(rows), 2)); g.instanceCount = rows.length / 2; }
    m.geometry.dispose(); m.geometry = g; m.userData.dim = Float32Array.from(B.dim); B.pos.length = B.nor.length = B.tint.length = B.idx.length = B.dim.length = B.bone.length = 0; B.ready = null; dress(m);
  };
  const clampUnit = x => Math.min(1, Math.max(-1, x)), pack = function* (B) {
    const n = B.pos.length / 3, nor = new Int8Array(n * 4); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) nor[i * 4 + k] = Math.round(clampUnit(B.nor[i * 3 + k]) * 127); if ((i & 8191) === 8191) yield; }
    yield; return { nor, tint: yield* halfInSteps(B.tint, 4) };
  };
  const dress = m => { const a = m.geometry.attributes.aShade, d = m.userData.dim; if (!d) return; for (let i = 0; i < d.length; i++) { a.array[i * 4] = d[i] > 0.98 ? light[0] * 255 : 0; a.array[i * 4 + 1] = d[i] * light[1] * 255; } a.needsUpdate = true; };
  // the shadows
  const S = new THREE.InstancedBufferGeometry(), n = C.shadows.length, at = new Float32Array(n * 4), size = new Float32Array(n * 4), sunAt = { value: new THREE.Vector3(1, 0, 0.02) };
  S.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1, -1, 1, -1, 1, 1, -1, 1, 1, 1, -1, 1, 1]), 3)); S.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
  C.shadows.forEach((s, i) => size.set([s.hu, s.hv, s.tall, 0], i * 4)); const atA = new THREE.InstancedBufferAttribute(at, 4).setUsage(THREE.DynamicDrawUsage); S.setAttribute('aAt', atA); S.setAttribute('aSize', new THREE.InstancedBufferAttribute(size, 4)); S.instanceCount = n;
  const under = new THREE.Mesh(S, new THREE.ShaderMaterial({ uniforms: { uFieldAt: own.uFieldAt, uFieldY: own.uFieldY, uSun: sunAt }, vertexShader: SHADE_VERT, fragmentShader: SHADE_FRAG, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }));
  under.name = 'crew shadows'; under.renderOrder = 1; under.frustumCulled = false; under.visible = false; scene.add(under);
  // the vapour
  const V = new THREE.InstancedBufferGeometry(), many = VENTS.length * PUFFS, vAt = new Float32Array(many * 4), vHow = new Float32Array(many * 4), shared = look().uniforms;
  VENTS.forEach(([u, y, v, w, rise, life, dark], i) => { for (let k = 0; k < PUFFS; k++) { const o = (i * PUFFS + k) * 4; vAt.set([u, y, v, k / PUFFS + i * 0.137], o); vHow.set([w, rise, life, dark], o); } });
  V.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); V.setIndex([0, 1, 2, 0, 2, 3]); V.setAttribute('aAt', new THREE.InstancedBufferAttribute(vAt, 4)); V.setAttribute('aHow', new THREE.InstancedBufferAttribute(vHow, 4)); V.instanceCount = many;
  const puffs = new THREE.Mesh(V, new THREE.ShaderMaterial({ uniforms: { ...Object.fromEntries(['uNoise', 'uAmbSky', 'uSunLow', 'uAmbK', 'uSunK', 'uLamps', 'uTime'].map(k => [k, shared[k]])), uFieldAt: own.uFieldAt, uFieldY: own.uFieldY }, vertexShader: PUFF_VERT, fragmentShader: PUFF_FRAG, depthWrite: false, transparent: true,
    blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }));
  puffs.name = 'airfield vapour'; puffs.frustumCulled = false; puffs.visible = false; scene.add(puffs);
  // (a job in steps: what is left of it after two thousandths of a second goes back to the head of the list)
  const bit = make => { let it = null; const go = () => { if (!some(it ??= make(), 2)) tasks.unshift(go); }; return go; };
  const tasks = [...C.jobs, bit(function* () { C.life.ready = yield* pack(C.life); }), bit(() => fill(life, C.life)), ...Object.keys(jets).map(id => bit(() => fill(jets[id], C.jets[id].B, C.jets[id].rows))), () => { ready = true; loadPictures(); }];
  return {
    tasks,
    // the hills' shadow and the sky's share where they stand, 0 to 1, and where the sun is
    shade(lit, open, all = true) { if (all) { light = [lit, open]; meshes.forEach(dress); } const d = sun(), flat = Math.hypot(d.x, d.z) || 1; sunAt.value.set((d.x * field.ax + d.z * field.az) / flat, (d.z * field.ax - d.x * field.az) / flat, lit > 0.3 ? d.y / flat : 0); },
    // one frame. `where`: { u, y, v } of the player's aircraft; `thrift`: "Smoothest"; `far`: metres from the camera to the middle of the field; `spare`: 0 to 3, what the governor wants given up
    see(on, t, where, thrift, far, camera, spare = 0) {
      for (const m of meshes) m.visible = on && ready; CREWED.value = on && ready ? 1 : 0; under.visible = on && ready && !thrift && (spare < 3 || far < 700); puffs.visible = under.visible && far < 700;
      if (!on || !ready) return;
      if (!(thrift && t - drawn < 0.045 && t > drawn)) step(t, where, thrift, camera);
      C.show(life.userData.sight, F, far <= 1000 - 100 * spare);      // (a man is smaller than a dot from there)
      for (const id in jets) parked(jets[id], C.jets[id].rows);
    },
  };
  // the parked aircraft in the picture: of one mesh for several kinds the stretches of those, of one shape drawn often the rows of those, and as much of the shape as the nearest shows
  function parked(m, rows) {
    const S = m.userData.sight, g = m.geometry, T = C.T; S.start(); if (rows.length <= 2) { S.seeRows(T, F); S.end(); return; }
    const a = g.attributes.aFrom; let n = 0, near = 1 / 0, other = false;
    for (let i = 0; i < rows.length; i += 2) { const o = rows[i] * 12, u = T[o + 3], v = T[o + 11], d = seenAt(F.x + F.ax * u - F.az * v, F.y + T[o + 7] + 2, F.z + F.az * u + F.ax * v, 12); if (d < 0) continue; near = Math.min(near, d); if (a.array[n * 2] !== rows[i]) { a.array[n * 2] = rows[i]; a.array[n * 2 + 1] = rows[i + 1]; other = true; } n++; }
    g.instanceCount = n; if (other) a.needsUpdate = true; if (n) for (const p of S.places) S.put(p, near); S.end();
  }
  function step(t, where, thrift, camera) {
      drawn = t; C.step(t, where); renewed(tex);
      // who is near enough to have fingers, and who too far to have a face
      if (camera) { const wrap = d => d - 65536 * Math.round(d / 65536), x = wrap(camera.position.x - field.x), z = wrap(camera.position.z - field.z); eye.u = x * field.ax + z * field.az; eye.v = z * field.ax - x * field.az; eye.y = camera.position.y - field.height; eye.zoom = Math.max(1, camera.projectionMatrix.elements[5] / 2.05) * (thrift ? 0.5 : 1); }
      if (camera) C.pick(eye);
      C.shadows.forEach((s, i) => { const o = i * 4; at[o] = s.u; at[o + 1] = s.v; at[o + 2] = s.h; at[o + 3] = s.k; }); atA.needsUpdate = true;
  }
}
