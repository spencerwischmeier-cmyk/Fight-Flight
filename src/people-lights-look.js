// What is seen of the people's lights (src/people-lights.js): thin pale beams, each from where somebody stands to a little past whom it follows, unsteady as a hand is; the lamp itself, a point that dazzles when it looks one's way;
// and on whoever stands in enough of them a cold white glow. One instanced draw; which of the six each lamp follows and how it wavers is worked out on the chip.
import { AIMS } from './people-lights.js';
const PRE = 14;          // (the first instances are no lamps: the glow on each of the six, and spare)
const VERT = /* glsl */`
attribute vec4 aSpot; uniform vec4 uAims[${AIMS}]; uniform vec4 uGlow[2]; uniform vec4 uSpread; uniform vec4 uHow; uniform vec2 uMiddle; varying vec3 vQ; varying vec3 vCol;          // uSpread: x, z, r, share; uHow: seconds, metres one point is wide at 1 m, how bright, how much of it each beam has when there are thousands
float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
vec3 inLap(vec3 p) { p.xz += uMiddle; p.xz = cameraPosition.xz + mod(p.xz - cameraPosition.xz + 32768.0, 65536.0) - 32768.0; return p; }
void main() {
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vCol = vec3(0.0); vQ = vec3(position.xy, 0.0); int id = gl_InstanceID;
  if (id < ${PRE}) {
    if (id >= ${AIMS}) return; vec4 A = uAims[id]; float g = id < 4 ? uGlow[0][id] : uGlow[1][id - 4]; if (g < 0.02) return; vec4 mv = viewMatrix * vec4(inLap(A.xyz), 1.0); float r = max(26.0, 13.0 * uHow.y * -mv.z); mv.xy += vec2(position.x, 2.0 * position.y - 1.0) * r; mv.xyz *= 1.0 - 20.0 / max(length(mv.xyz), 40.0); gl_Position = projectionMatrix * mv; vQ = vec3(position.x, 2.0 * position.y - 1.0, 1.0); vCol = vec3(1.0, 0.92, 0.76) * g * g * 0.8 * uHow.z * smoothstep(60.0, 300.0, length(mv.xyz)); return;
  }
  float n = aSpot.w * 4099.0, on = step(aSpot.w, uSpread.w) * smoothstep(uSpread.z, uSpread.z - 150.0, distance(aSpot.xz, uSpread.xy)); if (on < 0.01) return;
  // whom it follows: the nearest, but not everybody's idea of the nearest is the same
  float best = 1e9, k = 0.0; vec3 to = vec3(0.0); for (int i = 0; i < ${AIMS}; i++) { if (uAims[i].w < 0.05) continue; float d = distance(uAims[i].xyz, aSpot.xyz) * (0.75 + 0.5 * h1(n + float(i) * 7.7)); if (d < best) { best = d; to = uAims[i].xyz; k = uAims[i].w; } }
  float t = uHow.x, far = distance(to, aSpot.xyz); vec3 idle = vec3(sin(t * (0.23 + 0.2 * h1(n)) + n), 0.9 + 0.35 * sin(t * 0.31 + n * 1.7), cos(t * (0.19 + 0.2 * h1(n + 2.0)) + n * 1.3));
  float seen = k * (1.0 - smoothstep(1500.0, 2100.0, far)); vec3 dir = to - aSpot.xyz + far * (0.030 + 0.030 * h1(n + 5.0)) * vec3(sin(t * 1.9 + n), sin(t * 1.5 + n * 2.1), cos(t * 1.7 + n * 0.7)); dir.y = max(dir.y, 0.12 * far); dir = normalize(mix(normalize(idle), normalize(dir), smoothstep(0.0, 0.6, seen)));
  float reach = seen > 0.3 ? min(far * 1.22 + 60.0, 1750.0) : 520.0 + 380.0 * h1(n + 9.0); reach *= 0.85 + 0.3 * h1(n + 3.0);
  vec3 a = inLap(aSpot.xyz), b = a + dir * reach; vec3 mid = mix(a, b, position.y), v = cameraPosition - mid; float dist = length(v); vec3 side = normalize(cross(dir, v) + 1e-5); float wide = 0.35 + (0.0060 + 0.0055 * h1(n + 1.0)) * reach * position.y, px = uHow.y * dist, w = max(wide, 0.75 * px);
  gl_Position = projectionMatrix * viewMatrix * vec4(mid + side * position.x * w, 1.0); vec3 tone = h1(n + 4.0) < 0.70 ? vec3(1.0, 0.80, 0.50) : h1(n + 6.0) < 0.6 ? vec3(1.0, 0.93, 0.78) : vec3(0.88, 0.95, 1.0);          // (nearly all of them warm: the one warm thing in a blue night)
  // (a beam seen along itself is brighter than one seen from the side: there is more lit air in the way)
  float along = abs(dot(dir, v / max(dist, 1.0))), eyeD = length(cross(cameraPosition - a, dir)); vQ = vec3(position.x, position.y, 0.0); vCol = tone * on * uHow.z * smoothstep(150.0, 520.0, dist) * smoothstep(60.0, 260.0, eyeD) * uHow.w * (0.17 + 0.14 * along * along) * min(1.0, wide / w * 1.5) * exp(-dist * 7e-5) * (0.7 + 0.6 * h1(n + 8.0));
}`;
const FRAG = /* glsl */`
varying vec3 vQ; varying vec3 vCol;
void main() { float a; if (vQ.z > 0.5) { float r = dot(vQ.xy, vQ.xy); a = max(0.0, 1.0 - r); a = a * a * a + 0.9 * exp(-r * 60.0); } else { a = 1.0 - vQ.x * vQ.x; a *= a * (1.0 - smoothstep(0.55, 1.0, vQ.y)) * (0.42 + 1.4 * exp(-vQ.y * 9.0) + 5.0 * exp(-vQ.y * 160.0)); } gl_FragColor = vec4(vCol * a, 0.0); }`;
export const SHADERS = [['people\'s lights', VERT, FRAG]];
export class PeopleLook {
  constructor({ T, group, own, P }) {
    this.P = P; const g = this.g = new T.InstancedBufferGeometry(), pos = []; for (const y of [0, 0.10, 1]) pos.push(-1, y, 0, 1, y, 0); const idx = []; for (let i = 1; i < 3; i++) { const o = i * 2; idx.push(o - 2, o - 1, o + 1, o - 2, o + 1, o); }
    const spot = new Float32Array((P.n + PRE) * 4); spot.set(P.spots, PRE * 4); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.setAttribute('aSpot', new T.InstancedBufferAttribute(spot, 4)); g.instanceCount = 0; own(g);
    this.u = { uAims: { value: Array.from({ length: AIMS }, () => new T.Vector4()) }, uGlow: { value: [new T.Vector4(), new T.Vector4()] }, uSpread: { value: new T.Vector4() }, uHow: { value: new T.Vector4(0, 0.001, 1, 0) }, uMiddle: { value: new T.Vector2(32768, 32768) } };
    const m = new T.ShaderMaterial({ name: 'people\'s lights', uniforms: this.u, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor }); own(m);
    this.mesh = new T.Mesh(g, m); this.mesh.name = 'people\'s lights'; this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = false; this.mesh.renderOrder = 7; this.mesh.visible = false; group.add(this.mesh);
  }
  see(camera, tall = 390) {
    const P = this.P, q = P.spread, on = P.k > 0 && q.r > 0; this.mesh.visible = on; if (!on) return; const U = this.u; this.g.instanceCount = PRE + Math.min(P.n, Math.ceil(P.k * P.n)); U.uSpread.value.set(q.x, q.z, q.r, P.k); U.uHow.value.set(P.t, 2 * Math.tan(camera.fov * Math.PI / 360) / Math.max(300, tall), P.bright, 1 / (1 + 2.0 * P.k));
    P.aims.forEach((a, i) => { U.uAims.value[i].set(a.x, a.y, a.z, a.on); U.uGlow.value[i >> 2].setComponent(i & 3, a.on * a.k); });
  }
}
