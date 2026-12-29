// Lanterns that are carried through a night (act 5, the four hundred of mission 47): each a warm point that never gets smaller than a finger's breadth of light however far it is, a wide faint glow round it, and near by its pool on the snow. One draw.
// They cover what is behind them (snow in moonlight is bright: light that is only added to it is lost). From far off every second, every fourth, every eighth of them stands for all, brighter: a string of beads and not a painted line.
//   const L = new CarriedLights(kit, 400);   L.n = how many;   L.put(j, i, x, y, z, k, east, south)   place j of the list: lantern number i, the hand that holds it, how brightly (0..1), the ground's lean there;   L.sent() after the last
import { LIT, lightFor, many, sent, over, MID } from './delta-air.js';
const VERT = /* glsl */`
precision highp float; attribute vec4 aAt, aHow; varying vec2 vAt; varying float vSort, vK, vWarm;      // position.xy: the corner, .z: 0 the lamp, 1 its glow, 2 its pool; aAt: where, its number; aHow: how brightly, the ground's lean, its own throw
${LIT}
void main() {
  vec3 lamp = vec3(nearest(aAt.xz), aAt.y).xzy - cameraPosition; float dist = length(lamp), sort = position.z, i = aAt.w; vAt = position.xy; vSort = sort; vWarm = fract(aHow.w * 7.3);
  float two = smoothstep(220.0, 420.0, dist), four = smoothstep(600.0, 1000.0, dist), eight = smoothstep(1900.0, 2700.0, dist), mine = mod(i, 8.0) < 0.5 ? 1.0 : mod(i, 4.0) < 0.5 ? 1.0 - eight : mod(i, 2.0) < 0.5 ? 1.0 - four : 1.0 - two, stands = 1.0 + 0.2 * two + 0.25 * four + 0.35 * eight;      // (which of them are still there)
  float flick = 0.88 + 0.12 * sin(uTime * (5.0 + 4.0 * vWarm) + i * 2.1) * (1.0 - 0.6 * two), left = max(0.5, exp(-uHazeB * dist)); vK = aHow.x * mine * flick * left; if (vK < 0.01) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
  vec3 p; if (sort > 1.5) { float r = 6.5; vec2 o = position.xy * r; p = (lamp + vec3(o.x, dot(o, aHow.yz) - 0.85, o.y)) * 0.988; vK *= smoothstep(1700.0, 900.0, dist); if (vK < 0.01) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; } }
  else { float r = sort < 0.5 ? max(0.34, dist * 0.0038 * sqrt(stands)) * (0.8 + 0.4 * vWarm) : max(2.6, dist * 0.0135 * sqrt(stands)); vec3 f = lamp / dist, side = normalize(vec3(-f.z, 0.0, f.x) + 1e-5), up = cross(side, f); p = (lamp + (side * position.x + up * position.y) * r) * (1.0 - min(0.12, 3.0 / dist)); vK *= min(1.0, 0.75 + 0.25 * stands); }
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * p, 1.0);
}`, FRAG = /* glsl */`
precision highp float; varying vec2 vAt; varying float vSort, vK, vWarm;
void main() {
  float r = length(vAt); if (r > 1.0) discard; vec3 deep = mix(vec3(1.0, 0.36, 0.07), vec3(1.0, 0.50, 0.14), vWarm); vec4 c;
  if (vSort < 0.5) { float a = smoothstep(1.0, 0.72, r) * vK; c = vec4(mix(deep * 2.6, vec3(4.6, 3.1, 1.5), smoothstep(0.75, 0.15, r)) * a, a); }
  else if (vSort < 1.5) { float a = (1.0 - r) * (1.0 - r) * vK; c = vec4(deep * (0.55 * a + 0.9 * a * a), 0.38 * a); }
  else { float a = smoothstep(1.0, 0.05, r); a *= a * vK; c = vec4(deep * 0.62 * a, 0.34 * a); }
  if (c.a < 0.003) discard; gl_FragColor = c;
}`;
export class CarriedLights {
  constructor(kit, most) {
    const T = kit.THREE, g = new T.InstancedBufferGeometry(), P = [], I = []; for (const s of [2, 1, 0]) { const o = P.length / 3; P.push(-1, -1, s, 1, -1, s, 1, 1, s, -1, 1, s); I.push(o, o + 1, o + 2, o, o + 2, o + 3); } g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I); this.a = many(T, g, 'aAt', 4, most); this.h = many(T, g, 'aHow', 4, most); g.instanceCount = 0; this.n = 0;
    const u = lightFor(kit); delete u.uNoise; const m = this.mesh = new T.Mesh(g, kit.use(new T.ShaderMaterial({ name: 'carried lights', vertexShader: VERT, fragmentShader: FRAG, uniforms: u, ...over(T) }))); m.name = 'carried lights'; m.frustumCulled = false; m.renderOrder = 22; m.visible = false; kit.group.add(m);
  }
  put(j, i, x, y, z, k, east, south) { const A = this.a.array, H = this.h.array, o = j * 4; A[o] = x + MID; A[o + 1] = y; A[o + 2] = z + MID; A[o + 3] = i; H[o] = k; H[o + 1] = east; H[o + 2] = south; H[o + 3] = (i * 0.618034) % 1; }
  sent() { const n = this.n; this.mesh.visible = n > 0; this.mesh.geometry.instanceCount = n; if (n) { sent(this.a, n); sent(this.h, n); } }
}
export const SHADERS = [['carried lights', VERT, FRAG]];
