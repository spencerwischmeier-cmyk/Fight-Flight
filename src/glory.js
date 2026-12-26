// The aircraft's own shadow on the cloud below it, with the faint coloured rings that stand round it (LIGHT, round 17).
//
// Whoever flies over sunlit cloud with the sun behind sees it: the shadow lies where the ray from the sun past the aircraft meets the cloud, and round the point
// straight away from the sun, as the EYE sees it, stand one or two small rings, blue inside and red outside, some three degrees out. So the shadow and the rings part
// company when the camera is not at the aircraft; far off they lie together. The shadow is small and soft: the sun is half a degree wide, so from a kilometre
// the edge is nine metres wide and nothing is left of the wings, and cloud lets light in under it.
//
// One square, drawn only while there is cloud there and the camera looks that way; where the cloud is, is asked of World.cloudAt eight times a second. One read a pixel.
// And the same shadow running over open land and sea as it flies low (`Trace`): until now the aircraft threw one on runway and deck only (src/ground-shade.js), and over fields
// and water it hung in the picture with nothing to say how high. One more square, only under some 900 metres and with the sun well up.
//   new Glory(jet), new Trace(jet), then update(camera, world, sun, seen) once a frame before the scene is drawn.
import * as THREE from 'three';
import { game } from './game.js';

const FAR = 9000, VERT = /* glsl */`
varying vec2 vAt; uniform float uHalf;
void main() { vAt = position.xy * uHalf; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const BAR = `// a bar from -a to a, w to each side, its edge b wide: narrower than its own edge it is only a faint one
float bar(vec2 p, vec2 a, float w, float b) { float t = clamp(dot(p, a) / max(dot(a, a), 1e-3), -1.0, 1.0), d = max(length(p - a * t) - 0.5 * w, 0.0) / (0.5 * w + b); return w / (w + 0.55 * b) * exp(-1.6 * d * d); }
`;
const FRAG = /* glsl */`
uniform sampler2D uCloudTex, uProbe; uniform vec2 uVeilRes, uEye, uBody, uWing; uniform vec4 uHow;      // (uHow: metres from the eye to this plane, how soft the edge is, how strong the shadow, how strong the rings)
varying vec2 vAt; uniform float uHalf;
${BAR}void main() {
  vec4 cl = texture2D(uCloudTex, gl_FragCoord.xy / uVeilRes);
  float there = smoothstep(0.25, 0.92, 1.0 - cl.a), rim = 1.0 - smoothstep(0.72, 1.0, length(vAt) / uHalf);
  there *= texture2D(uProbe, vec2(0.5)).r;      // (no sun on the aircraft, no shadow of it)
  if (there * rim < 0.004) discard;
  float shade = 1.0 - (1.0 - bar(vAt, uBody, 2.2, uHow.y)) * (1.0 - bar(vAt + uBody * 0.12, uWing, 3.4, uHow.y));
  float r = length(vAt - uEye) / uHow.x;
  vec3 one = (r - vec3(0.0530, 0.0465, 0.0405)) / 0.0085, two = (r - vec3(0.0950, 0.0830, 0.0720)) / 0.0120;
  vec3 ring = exp(-one * one) + 0.35 * exp(-two * two) + 0.55 * exp(-r * r / 0.00045);
  gl_FragColor = vec4(cl.rgb * ring * (uHow.w * there * rim), shade * uHow.z * there * rim);
}`;

const _p = new THREE.Vector3(), _u = new THREE.Vector3(), _v = new THREE.Vector3(), _d = new THREE.Vector3(), _w = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);

// How far from p, straight away from the sun, the cloud begins to be thick: metres, or 0 where there is none within reach or p itself has no sun.
export function cloudBehind(world, p, sun) {
  const base = 1400 + (world.cloudLift ?? 0); if (sun.y < 0.015 || p.y < base + 20 || !world.cloudAt || world.cloudAt(p.x, p.y, p.z) > 0.08) return 0;
  let tau = 0; for (let t = 60; t < 5000 && tau < 1.2; t *= 1.3) tau += world.cloudAt(p.x + sun.x * t, p.y + sun.y * t, p.z + sun.z * t) * 0.0065 * t; if (tau > 1.2) return 0;
  tau = 0;
  for (let t = 20, s = 22; t < FAR; t += s, s = Math.min(320, s * 1.12)) {
    const y = p.y - sun.y * t; if (y < base) return 0;
    const more = world.cloudAt(p.x - sun.x * t, y, p.z - sun.z * t) * 0.03 * s; if (tau + more > 0.6) return t + s * ((0.6 - tau) / more - 0.5);
    tau += more;
  }
  return 0;
}

export class Glory {
  constructor(jet) {
    this.jet = jet; this.k = 0; this.far = this.want = 0; this.wait = 0;
    const u = value => ({ value });
    this.u = { uCloudTex: jet.shared.uCloudTex, uVeilRes: jet.shared.uVeilRes, uProbe: jet.shared.uProbe, uHalf: u(1), uEye: u(new THREE.Vector2()), uBody: u(new THREE.Vector2()), uWing: u(new THREE.Vector2()), uHow: u(new THREE.Vector4(1, 1, 0, 0)) };
    const m = this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ name: 'glory', uniforms: this.u, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }));
    m.name = 'the jet\'s shadow on the cloud'; m.frustumCulled = false; m.matrixAutoUpdate = false; m.visible = false; m.renderOrder = -7; jet.scene.add(m);
  }

  update(camera, world, sun, seen) {
    const m = this.mesh, J = this.jet, at = J.group.position; m.visible = false;
    if (!seen || (world.bgPass?.u.uSunDisc.value ?? 0) < 100) { this.k = this.wait = 0; this.far = 0; return; }
    if (--this.wait < 0) { this.wait = 7; this.want = cloudBehind(world, at, sun); }
    // (the cloud's top goes up and down: the shadow slides over it. Where it jumps to another cloud it goes out here and comes up there)
    const jump = !this.want || Math.abs(this.want - this.far) > 0.3 * this.far + 60; if (jump && this.k < 0.04) { this.far = this.want; this.k = 0; }
    this.k += ((jump && this.far !== this.want ? 0 : this.want ? 1 : 0) - this.k) * 0.12; if (!jump) this.far += (this.want - this.far) * 0.10;
    if (this.k < 0.02 || !this.far) return;
    const e = camera.matrixWorld.elements, ahead = e[8] * sun.x + e[9] * sun.y + e[10] * sun.z; if (ahead < 0.35) return;      // (not looking that way)
    // the plane there, square to the light: where the shadow's middle is in it, and the point straight away from the sun for the eye
    _p.copy(at).addScaledVector(sun, -this.far); _u.crossVectors(Math.abs(sun.y) > 0.98 ? _w.set(1, 0, 0) : UP, sun).normalize(); _v.crossVectors(sun, _u);
    _d.copy(camera.position).sub(_p); const deep = _d.dot(sun); if (deep < 30) return;
    const U = this.u, x = _d.dot(_u), y = _d.dot(_v), half = U.uHalf.value = Math.max(0.125 * deep + Math.hypot(x, y), 26) / 0.72, q = J.group.quaternion, size = J.model?.anchors?.wingtips?.[0], span = Math.max(4, Math.abs(size?.x ?? 6));
    U.uEye.value.set(x, y); _w.set(0, 0, -7.5).applyQuaternion(q); U.uBody.value.set(_w.dot(_u), _w.dot(_v)); _w.set(span * 0.86, 0, 0).applyQuaternion(q); U.uWing.value.set(_w.dot(_u), _w.dot(_v));
    const air = Math.exp(-this.far / 7000) * this.k, plain = Math.max(0, 1 - this.far / 2400);      // (over a floor of mist at sunrise the place lies kilometres off: the rings are there all the same, the shadow long since gone)
    U.uHow.value.set(deep, 1.4 + 0.0055 * this.far, 0.66 * plain * this.k, 0.20 * air);
    _u.multiplyScalar(half); _v.multiplyScalar(half); m.matrix.makeBasis(_u, _v, _w.copy(sun)); m.matrix.setPosition(_p); m.matrixWorldNeedsUpdate = true; m.visible = true;
  }
}

// ---- on open land and sea
const TRACE = /* glsl */`
uniform sampler2D uProbe; uniform vec2 uBody, uWing, uTail; uniform vec2 uHow; varying vec2 vAt; uniform float uHalf;      // (uHow: how soft the edge is, how much of the light there is the sun's)
${BAR}
void main() {
  float shade = 1.0 - (1.0 - bar(vAt, uBody, 2.6, uHow.x)) * (1.0 - bar(vAt + uBody * 0.14, uWing, 4.0, uHow.x)) * (1.0 - bar(vAt + uBody * 0.86, uTail, 2.2, uHow.x));
  shade *= uHow.y * texture2D(uProbe, vec2(0.5)).r * (1.0 - smoothstep(0.7, 1.0, length(vAt) / uHalf));      // (none in a cloud's shadow, which the probe knows)
  if (shade < 0.004) discard;
  gl_FragColor = vec4(vec3(1.0 - shade) + vec3(0.0, 0.03, 0.08) * shade, 1.0);      // (what is left is the sky's light: a little blue)
}`;
const _n = new THREE.Vector3();

export class Trace {
  constructor(jet) {
    this.jet = jet; this.t = 0; this.was = new THREE.Vector3(); const u = value => ({ value });
    this.u = { uProbe: jet.shared.uProbe, uHalf: u(1), uBody: u(new THREE.Vector2()), uWing: u(new THREE.Vector2()), uTail: u(new THREE.Vector2()), uHow: u(new THREE.Vector2()) };
    const m = this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ name: 'trace', uniforms: this.u, vertexShader: VERT, fragmentShader: TRACE, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }));
    m.name = 'the jet\'s shadow on land and sea'; m.frustumCulled = false; m.matrixAutoUpdate = false; m.visible = false; m.renderOrder = -7; jet.scene.add(m);
  }

  update(camera, world, sun, seen) {
    const m = this.mesh, J = this.jet, at = J.group.position, ground = game.scenery?.heightAt; m.visible = false;
    if (!seen || !ground || sun.y < 0.12 || at.y > 2600 || J.floorUnder != null) { this.t = 0; return; }
    if (this.was.distanceToSquared(at) > 9e4) this.t = 0; this.was.copy(at);      // (put somewhere else: a cut, a respawn)
    // where the ray meets the ground: followed from frame to frame, two looks a frame (all at once when it begins)
    const h = (x, z) => Math.max(0, ground(x, z)), look = t => (at.y - h(at.x - sun.x * t, at.z - sun.z * t)) / sun.y; let t = this.t || (at.y - h(at.x, at.z)) / sun.y;
    for (let i = this.t ? 2 : 8; i > 0; i--) t += (look(t) - t) * 0.7; this.t = t;
    if (!(t > 8 && t < 1400)) { if (!(t > 8)) this.t = 0; return; }
    const x = at.x - sun.x * t, z = at.z - sun.z * t, y = h(x, z), sea = y <= 0.05; if (sea) _n.set(0, 1, 0); else _n.set(h(x - 9, z) - h(x + 9, z), 18, h(x, z - 9) - h(x, z + 9)).normalize();
    const face = _n.dot(sun); if (face < 0.12) return;
    _p.set(x, y, z); _d.copy(_p).sub(camera.position); const far = _d.length(), e = camera.matrixWorld.elements; if (-(e[8] * _d.x + e[9] * _d.y + e[10] * _d.z) < 0.2 * far) return;      // (behind the camera or well to its side)
    _u.crossVectors(Math.abs(_n.x) > 0.9 ? _w.set(0, 0, 1) : _w.set(1, 0, 0), _n).normalize(); _v.crossVectors(_n, _u);
    const U = this.u, q = J.group.quaternion, tip = J.model?.anchors?.wingtips?.[0], span = Math.max(4, Math.abs(tip?.x ?? 6)), soft = 0.3 + 0.0047 * t, put = (o, a, b, c) => { _w.set(a, b, c).applyQuaternion(q).addScaledVector(sun, -_w.dot(_n) / face); o.set(_w.dot(_u), _w.dot(_v)); };
    put(U.uBody.value, 0, 0, -8); put(U.uWing.value, span * 0.9, 0, 0); put(U.uTail.value, span * 0.42, 0, 0);
    U.uHow.value.set(soft, (sea ? 0.36 : 0.78) * Math.exp(-far * 6e-5) * (1 - THREE.MathUtils.smoothstep(t, 700, 1400)) * THREE.MathUtils.smoothstep(sun.y, 0.12, 0.3));
    // (drawn a little nearer to the eye than it lies, and smaller by as much: the same place in the picture, and no hump of the ground comes through it)
    const near = 1 - Math.min(0.3, (3 + 0.012 * far) / far), half = U.uHalf.value = (Math.max(U.uBody.value.length(), U.uWing.value.length()) + 3 * soft + 2) / 0.7;
    _p.copy(camera.position).addScaledVector(_d, near); _u.multiplyScalar(half * near); _v.multiplyScalar(half * near); m.matrix.makeBasis(_u, _v, _n); m.matrix.setPosition(_p); m.matrixWorldNeedsUpdate = true; m.visible = true;
  }
}
