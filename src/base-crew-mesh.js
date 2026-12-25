// Draws what base-crew.js works out: people and vehicles (one mesh), two kinds of parked aircraft (one mesh each, drawn several times), and the
// soft shadows under all of them (one mesh): four draw calls. Also the photographs of steel and concrete on the airfield's walls (art/).
import * as THREE from 'three';
import { makeCrew, ROWS } from './base-crew.js';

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
export const yardLook = field => ({ ...pictures, uFieldAt: { value: new THREE.Vector4(field.x, field.z, field.ax, field.az) }, uFieldY: { value: field.height } });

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
    float t = vAt.x / vHalf.x, w = vHalf.y;
    if (w < 0.5) { w *= mix(mix(0.62, 1.12, smoothstep(0.42, 0.74, t)), 0.42, smoothstep(0.80, 0.87, t)); a *= smoothstep(-0.02, 0.10, vAt.x) * mix(smoothstep(-0.02, 0.05, abs(vAt.y) - 0.012), 1.0, smoothstep(0.22, 0.44, t)); }      // (a man: two legs, shoulders, a head)
    a *= smoothstep(w + blur, w - blur, abs(vAt.y)); }
  gl_FragColor = vec4(0.0, 0.0, 0.0, a * vK);
}`;

export function installCrew({ scene, look, field, sun }) {
  const C = makeCrew(), tex = new THREE.DataTexture(C.T, 3, ROWS, THREE.RGBAFormat, THREE.FloatType), own = yardLook(field), meshes = []; tex.needsUpdate = true;
  let ready = false, light = [1, 1], drawn = -1, whole = null, list = null; const eye = { u: 0, y: 0, v: 0, zoom: 1 };
  const mesh = (name, defines, many) => {
    const base = look(), m = new THREE.Mesh(many ? new THREE.InstancedBufferGeometry() : new THREE.BufferGeometry(), new THREE.ShaderMaterial({ ...base, uniforms: { ...base.uniforms, ...own, uBones: { value: tex } }, defines: { STRUCT: 1, CLOSE: 1, MOVES: 1, ...defines } }));
    for (const [k, n] of [['position', 3], ['normal', 3], ['aTint', 4], ['aShade', 2], ['aBone', 1]]) m.geometry.setAttribute(k, new THREE.BufferAttribute(new Float32Array(3 * n), n));      // (a speck, so that the warm-up builds the shader)
    if (many) { m.geometry.setAttribute('aFrom', new THREE.InstancedBufferAttribute(new Float32Array(2), 2)); m.geometry.instanceCount = 1; }
    m.name = name; m.frustumCulled = false; m.visible = false; scene.add(m); meshes.push(m); return m;
  };
  const life = mesh('airfield crew', {}), jets = Object.fromEntries(Object.keys(C.jets).map(id => [id, mesh('parked ' + id, { MANY: 1 }, true)]));
  // the corners into the graphics chip's lists: 32 bytes each
  const fill = (m, B, rows) => {
    const g = rows ? new THREE.InstancedBufferGeometry() : new THREE.BufferGeometry(), n = B.pos.length / 3, { nor, tint } = B.ready ?? pack(B), sh = new Uint8Array(n * 4);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(B.pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('aTint', new THREE.BufferAttribute(tint, 4));
    g.setAttribute('aShade', new THREE.BufferAttribute(sh, 4, true)); g.setAttribute('aBone', new THREE.BufferAttribute(new Uint16Array(B.bone), 1)); const all = n > 65535 ? new Uint32Array(B.idx) : new Uint16Array(B.idx);
    if (m === life) { whole = all; C.pick(null); const out = all.slice(); list = C.gather(all, out); g.setIndex(new THREE.BufferAttribute(out, 1).setUsage(THREE.DynamicDrawUsage)); } else g.setIndex(new THREE.BufferAttribute(all, 1));
    if (rows) { g.setAttribute('aFrom', new THREE.InstancedBufferAttribute(new Float32Array(rows), 2)); g.instanceCount = rows.length / 2; }
    m.geometry.dispose(); m.geometry = g; m.userData.dim = Float32Array.from(B.dim); B.pos.length = B.nor.length = B.tint.length = B.idx.length = B.dim.length = B.bone.length = 0; dress(m);
  };
  const clampUnit = x => Math.min(1, Math.max(-1, x)), pack = B => { const n = B.pos.length / 3, nor = new Int8Array(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) nor[i * 4 + k] = Math.round(clampUnit(B.nor[i * 3 + k]) * 127); return { nor, tint: new Float32Array(B.tint) }; };
  const dress = m => { const a = m.geometry.attributes.aShade, d = m.userData.dim; if (!d) return; for (let i = 0; i < d.length; i++) { a.array[i * 4] = d[i] > 0.98 ? light[0] * 255 : 0; a.array[i * 4 + 1] = d[i] * light[1] * 255; } a.needsUpdate = true; };
  // the shadows
  const S = new THREE.InstancedBufferGeometry(), n = C.shadows.length, at = new Float32Array(n * 4), size = new Float32Array(n * 4), sunAt = { value: new THREE.Vector3(1, 0, 0.02) };
  S.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1, -1, 1, -1, 1, 1, -1, 1, 1, 1, -1, 1, 1]), 3)); S.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
  C.shadows.forEach((s, i) => size.set([s.hu, s.hv, s.tall, 0], i * 4)); const atA = new THREE.InstancedBufferAttribute(at, 4).setUsage(THREE.DynamicDrawUsage); S.setAttribute('aAt', atA); S.setAttribute('aSize', new THREE.InstancedBufferAttribute(size, 4)); S.instanceCount = n;
  const under = new THREE.Mesh(S, new THREE.ShaderMaterial({ uniforms: { uFieldAt: own.uFieldAt, uFieldY: own.uFieldY, uSun: sunAt }, vertexShader: SHADE_VERT, fragmentShader: SHADE_FRAG, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }));
  under.name = 'crew shadows'; under.renderOrder = 1; under.frustumCulled = false; under.visible = false; scene.add(under);
  const tasks = [...C.jobs, () => { C.life.ready = pack(C.life); }, () => fill(life, C.life), ...Object.keys(jets).map(id => () => fill(jets[id], C.jets[id].B, C.jets[id].list.flatMap(q => [q.row, q.inside ? 1 : 0]))), () => { ready = true; loadPictures(); }];
  return {
    tasks,
    // the hills' shadow and the sky's share where they stand, 0 to 1, and where the sun is
    shade(lit, open) { light = [lit, open]; meshes.forEach(dress); const d = sun(), flat = Math.hypot(d.x, d.z) || 1; sunAt.value.set((d.x * field.ax + d.z * field.az) / flat, (d.z * field.ax - d.x * field.az) / flat, lit > 0.3 ? d.y / flat : 0); },
    // one frame. `where`: { u, y, v } of the player's aircraft; `thrift`: "Smoothest"; `far`: metres from the camera to the middle of the field
    see(on, t, where, thrift, far, camera) {
      for (const m of meshes) m.visible = on && ready; under.visible = on && ready && !thrift;
      if (!on || !ready || (thrift && t - drawn < 0.045 && t > drawn)) return;
      drawn = t; C.step(t, where); tex.needsUpdate = true;
      // who is near enough to have fingers, and who too far to have a face: the list is written again only when that changes
      if (camera) { const wrap = d => d - 65536 * Math.round(d / 65536), x = wrap(camera.position.x - field.x), z = wrap(camera.position.z - field.z); eye.u = x * field.ax + z * field.az; eye.v = z * field.ax - x * field.az; eye.y = camera.position.y - field.height; eye.zoom = Math.max(1, camera.projectionMatrix.elements[5] / 2.05); }
      if (camera && C.pick(eye)) { const a = life.geometry.index; list = C.gather(whole, a.array); a.clearUpdateRanges(); a.addUpdateRange(list.folk, list.count - list.folk); a.needsUpdate = true; }
      life.geometry.setDrawRange(0, far > 1000 ? list.folk : list.count);      // (a man is smaller than a dot from there)
      C.shadows.forEach((s, i) => { const o = i * 4; at[o] = s.u; at[o + 1] = s.v; at[o + 2] = s.h; at[o + 3] = s.k; }); atA.needsUpdate = true;
    },
  };
}
