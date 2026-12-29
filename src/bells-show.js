// What "Nine Bells" (src/mission-bells.js) puts into the picture that nothing else needs: the gliders, their shadows on the snow, the ropes they are pulled by, the posts along the path over the saddle, and the light of his own lamp on
// the snow. Fetched as its briefing is read, taken out of the picture when the flight ends. (The lanterns, the bells and the monastery are the country's own: src/areas/peaks-*.js.)
// Draws: gliders one, shadows one, ropes one, posts one, his lamp one; none of what is not there.
import * as THREE from 'three';
import { SandBuild } from './sand-build.js';

const CANVAS = [0.105, 0.115, 0.135], DARKER = [0.07, 0.078, 0.095], RIB = [0.15, 0.16, 0.18], WOOD = [0.16, 0.12, 0.085], IRON = [0.05, 0.05, 0.055], GLASS = [0.03, 0.04, 0.055], BELLY = [0.085, 0.09, 0.105];
export const SPAN = 46;
// A freight glider: canvas over ribs, one long wing on top, a deep box of a body with a blunt nose that folds up, two skids of ash, a tail like a barn door. Nose to -z, in metres
export function buildGlider() {
  const B = new SandBuild();
  B.body([[-9.6, 0.5, 0.55, -0.2], [-9.0, 1.15, 1.2, -0.1], [-7.4, 1.65, 1.75, 0.05], [-4.6, 1.8, 2.05, 0.2], [2.4, 1.75, 2.0, 0.25], [6.0, 1.15, 1.35, 0.6], [9.4, 0.5, 0.65, 1.0], [11.4, 0.22, 0.3, 1.2]], 12, (k, i) => (i < 2 && k > 0.08 && k < 0.42 ? GLASS : k > 0.55 && k < 0.95 ? BELLY : i % 2 ? CANVAS : DARKER));
  for (let i = 0; i < 6; i++) { const z = -6.6 + i * 1.9; for (const s of [-1, 1]) B.box(s * 1.76, -0.9, z, 0.08, 2.1, 0.12, RIB); }          // (the ribs show through)
  for (const s of [-1, 1]) {
    B.wing({ at: [0, 2.35, -4.3], chord: 4.3, thick: 0.62 }, { at: [s * 9.5, 2.5, -4.0], chord: 3.9, thick: 0.5 }, CANVAS, BELLY); B.wing({ at: [s * 9.5, 2.5, -4.0], chord: 3.9, thick: 0.5 }, { at: [s * 23, 3.2, -2.9], chord: 1.9, thick: 0.2 }, DARKER, BELLY);
    B.bar([s * 1.5, -0.7, -2.4], [s * 8.6, 2.4, -2.6], 0.11, WOOD); B.bar([s * 1.5, -0.7, -1.2], [s * 8.6, 2.4, -1.0], 0.09, WOOD);          // (its struts)
    B.box(s * 1.05, -2.5, -2.2, 0.32, 0.22, 9.5, WOOD, [0, 0.8, 0.2]); for (const z of [-5, -1.5, 1.6]) B.bar([s * 1.05, -2.3, z], [s * 1.1, -1.4, z + 0.3], 0.08, IRON);
    B.wing({ at: [s * 0.1, 1.55, 8.7], chord: 2.7, thick: 0.22 }, { at: [s * 6.2, 1.75, 9.4], chord: 1.7, thick: 0.1 }, CANVAS, BELLY);
  }
  B.wing({ at: [0, 1.2, 8.0], chord: 3.6, thick: 0.24 }, { at: [0, 5.3, 9.7], chord: 2.1, thick: 0.12 }, DARKER, DARKER, [1, 0, 0]);
  return B.geometry();
}
// A way post: a trunk of larch set in a heap of stones, an iron basket on top with a lamp in it
export function buildPost() {
  const B = new SandBuild(); B.box(0, -1.5, 0, 2.6, 2.4, 2.6, [0.16, 0.165, 0.175], 0.7); B.tube([0, 0.4, 0], [0.15, 8.2, 0.05], 0.26, 0.18, WOOD, 7); B.box(0.15, 8.1, 0.05, 1.3, 0.14, 1.3, IRON); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) B.bar([0.15 + x * 0.55, 8.2, 0.05 + z * 0.55], [0.15 + x * 0.42, 9.5, 0.05 + z * 0.42], 0.05, IRON); B.box(0.15, 9.5, 0.05, 1.1, 0.35, 1.1, IRON, 0.4);
  return B.geometry();
}

// ---- the shadows: each a net of corners in the glider's own metres (wing, body, tail), thrown along the light on to the ground as it lies
const NET = (() => { const P = [], I = [], strip = (n, f) => { const o = P.length; for (let i = 0; i <= n; i++) P.push(...f(i / n)); for (let i = 0; i < n; i++) { const a = o + i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } };
  strip(12, u => { const x = (u - 0.5) * SPAN, k = Math.abs(u - 0.5) * 2; return [[x, 2.6, -4.3 + 1.4 * k], [x, 2.6, 0.1 - 1.1 * k]]; }); strip(5, u => { const z = -9.6 + 21 * u, w = u < 0.12 ? 1.1 : u < 0.62 ? 1.8 : 1.8 - 3.9 * (u - 0.62); return [[-w, 0, z], [w, 0, z]]; }); strip(4, u => [[(u - 0.5) * 12.6, 1.7, 8.6], [(u - 0.5) * 12.6, 1.7, 11.2]]); return { P, I }; })();
export const SHADES = 5, CORNERS = NET.P.length;
const SHADE_V = /* glsl */`attribute float aDark; varying float vDark; void main() { vDark = aDark; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`, SHADE_F = /* glsl */`varying float vDark; void main() { gl_FragColor = vec4(0.012, 0.018, 0.035, vDark); }`;
// ---- his lamp on the snow: a net of corners on the ground, bright in the middle
const LN = 11, LAMP_V = /* glsl */`attribute vec2 aAt; varying vec2 vAt; varying float vFar; void main() { vAt = aAt; vec4 q = viewMatrix * vec4(position, 1.0); vFar = length(q.xyz); gl_Position = projectionMatrix * q; }`;
const LAMP_F = /* glsl */`uniform float uLight; varying vec2 vAt; varying float vFar; void main() { float r = length(vAt), k = exp(-r * r * 3.2) * (1.0 - smoothstep(0.75, 1.0, r)), ring = exp(-pow((r - 0.42) * 7.0, 2.0)) * 0.25; gl_FragColor = vec4(vec3(1.0, 0.93, 0.80) * (k + ring * k) * uLight * exp(-vFar * 1.5e-4), 1.0); }`;

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), UP = new THREE.Vector3(0, 1, 0);
let made = null;
const drawn = C => !!(C?.jet?.scene?.add && C.world?.shared && C._many);
// Made a piece at a time while the briefing is read
export function* readyBells(C) {
  if (made || !drawn(C)) return; const S = C.jet.scene, M = {}; M.scene = S; M.glider = C._many(buildGlider(), 14); M.glider.name = 'gliders'; yield; M.post = C._many(buildPost(), 12); M.post.name = 'way posts'; yield;
  const own = (n, ix, mat, name, order) => { const g = new THREE.BufferGeometry(), a = new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', a); if (ix) g.setIndex(ix); const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.visible = false; m.renderOrder = order; m.name = name; return m; };
  const ix = []; for (let k = 0; k < SHADES; k++) for (const i of NET.I) ix.push(i + k * CORNERS);
  M.shade = own(SHADES * CORNERS, ix, new THREE.ShaderMaterial({ name: 'glider shade', vertexShader: SHADE_V, fragmentShader: SHADE_F, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), 'glider shadows', 2); M.shade.geometry.setAttribute('aDark', new THREE.BufferAttribute(new Float32Array(SHADES * CORNERS), 1).setUsage(THREE.DynamicDrawUsage));
  const lx = [], at = []; for (let j = 0; j < LN; j++) for (let i = 0; i < LN; i++) { at.push(i / (LN - 1) * 2 - 1, j / (LN - 1) * 2 - 1); if (i < LN - 1 && j < LN - 1) { const a = j * LN + i; lx.push(a, a + LN, a + 1, a + 1, a + LN, a + LN + 1); } }
  M.lamp = own(LN * LN, lx, new THREE.ShaderMaterial({ name: 'landing light', uniforms: { uLight: { value: 0 } }, vertexShader: LAMP_V, fragmentShader: LAMP_F, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), 'landing light', 3); M.lamp.geometry.setAttribute('aAt', new THREE.BufferAttribute(new Float32Array(at), 2));
  M.rope = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(12 * 6), 3).setUsage(THREE.DynamicDrawUsage)), new THREE.LineBasicMaterial({ color: 0x23262d })); M.rope.frustumCulled = false; M.rope.visible = false; M.rope.name = 'tow ropes';
  yield; for (const k of ['glider', 'post', 'shade', 'lamp', 'rope']) S.add(M[k]); made = M;
}
// Once a frame.  J: the mission's class: gliders [{ on, pos, h, pitch, bank, fade, tint }], posts [{ x, y, z (the world's), h }], lamp { on: 0..1, at, r }, ropes [[from, to], ...]
export function layBells(J) {
  const C = J.C; if (!made) { if (!drawn(C)) return; for (const _ of readyBells(C)) void _; } const M = made, eye = C.jet.camera?.position ?? C.player.pos, sun = C.world?.shared?.uSunDir?.value ?? C.jet.atmo?.sunDir, G = C.ground;
  let n = 0, sh = 0; const mc = M.glider.instanceColor.array, SP = M.shade.geometry.attributes.position, SD = M.shade.geometry.attributes.aDark;
  for (const g of J.gliders) {
    if (!g.on || n >= 14) continue; _q.setFromEuler(_e.set(g.pitch, g.h, -g.bank)); const k = g.fade ?? 1; M.glider.setMatrixAt(n, _m.compose(g.pos, _q, _s.set(k, k, k))); const t = C.now < (g.r?.e.hitT ?? 0) ? 2.6 : g.tint ?? 1; mc[n * 3] = mc[n * 3 + 1] = mc[n * 3 + 2] = t; n++;
    const d = Math.hypot(g.pos.x - eye.x, g.pos.z - eye.z); if (sh >= SHADES || !G || !sun || sun.y < 0.06 || d > 5200) continue;
    // (each corner goes down along the light until it meets the snow: as far as the corner before it did, once more by the ground it finds there)
    let last = g.fell ?? Math.max(5, (g.pos.y - G(g.pos.x, g.pos.z)) / sun.y), far = 0; const o = sh * CORNERS, up = 0.5 + d * 0.0035;
    for (let i = 0; i < CORNERS; i++) { const q = NET.P[i]; _p.set(q[0], q[1], q[2]).applyQuaternion(_q).add(g.pos); let t1 = i % 3 && far ? last : last; for (let r = 0; r < (i ? 1 : 3); r++) { const y = G(_p.x - sun.x * t1, _p.z - sun.z * t1); t1 = Math.min(6000, Math.max(0, (_p.y - y) / sun.y) * 0.75 + t1 * 0.25); } const x = _p.x - sun.x * t1, z = _p.z - sun.z * t1; SP.array[(o + i) * 3] = x; SP.array[(o + i) * 3 + 1] = G(x, z) + up; SP.array[(o + i) * 3 + 2] = z; if (!i) g.fell = t1; last = t1; far = t1; }
    const dark = 0.62 * (1 - Math.min(0.55, far / 2600)) * (1 - Math.min(1, Math.max(0, d - 3600) / 1600)) * k; for (let i = 0; i < CORNERS; i++) SD.array[o + i] = dark; sh++;
  }
  M.glider.count = n; M.glider.visible = n > 0; if (n) { M.glider.instanceMatrix.needsUpdate = true; M.glider.instanceColor.needsUpdate = true; }
  M.shade.visible = sh > 0; M.shade.geometry.setDrawRange(0, sh * NET.I.length); if (sh) { SP.needsUpdate = true; SD.needsUpdate = true; }
  let p = 0; const pc = M.post.instanceColor.array; for (const w of J.posts) { if (p >= 12) break; _q.setFromAxisAngle(UP, w.h ?? 0); M.post.setMatrixAt(p, _m.compose(_p.set(w.x, w.y, w.z), _q, _s.set(1.7, 1.7, 1.7))); pc[p * 3] = pc[p * 3 + 1] = pc[p * 3 + 2] = 1; p++; } M.post.count = p; M.post.visible = p > 0; if (p) { M.post.instanceMatrix.needsUpdate = true; M.post.instanceColor.needsUpdate = true; }
  const R = M.rope.geometry.attributes.position; let r = 0; for (const [a, b] of J.ropes) { if (r >= 12) break; R.array.set([a.x, a.y, a.z, b.x, b.y, b.z], r * 6); r++; } M.rope.visible = r > 0; M.rope.geometry.setDrawRange(0, r * 2); if (r) R.needsUpdate = true;
  const L = J.lamp; M.lamp.visible = L.on > 0.01 && !!G; if (M.lamp.visible) { M.lamp.material.uniforms.uLight.value = 0.42 * L.on * Math.min(1, Math.max(0, L.at.distanceTo(C.player.pos) - 90) / 160); const P = M.lamp.geometry.attributes.position, d = L.at.distanceTo(eye), up = 0.6 + d * 0.003, c = Math.cos(L.h), s = Math.sin(L.h); for (let i = 0; i < LN * LN; i++) { const u = ((i % LN) / (LN - 1) * 2 - 1) * L.r, v = (Math.floor(i / LN) / (LN - 1) * 2 - 1) * L.r * 1.7, x = L.at.x + c * u + s * v, z = L.at.z - s * u + c * v; P.array[i * 3] = x; P.array[i * 3 + 1] = G(x, z) + up; P.array[i * 3 + 2] = z; } P.needsUpdate = true; }
}
export function hideBells() { if (made) for (const k of ['glider', 'post', 'shade', 'lamp', 'rope']) made[k].visible = false; }
