// What the Bellows throws: `Lumps`, molten rock as large as houses, tumbling, black crust with fire in its cracks, a tail of smoke and sparks behind each (missions 59 and 60); and `Tongue`, its long tongue of fire. One draw each. World metres. In Node they only count.
//   const L = lumps(C)                                         one set for the whole game
//   L.throw({ from, to, secs | speed, size, high })            -> q { pos, vel, size, alive, age, land (seconds until it is where it goes), to, spin }; high: metres its way is bent up in the middle (0 straight)
//   L.break(q)                                                  it bursts: fire, dust, stones
//   L.update(dt); L.draw(camera)                                every frame, by whoever threw (more than one asks: the first in a frame does it)
//   q.fell = q => {}                                            called as it lands (sea: a fountain; land: fire and stones, by itself)
import * as THREE from 'three';
import { game } from './game.js';
import { withFar } from './effects.js';

const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), rnd = (k = 1) => (Math.random() * 2 - 1) * k, MANY = 20;
const hear = (name, pos, gain = 1, ref = 4000, more) => { try { return game.sound?.play?.(name, { pos, gain, ref, ...more }) ?? null; } catch (e) { return null; } };
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _s = new THREE.Vector3(), _v = new THREE.Vector3();
// a rock: a ball of eighty faces cut twice, dented, its corners thrown about
function rock() {
  const g = new THREE.IcosahedronGeometry(1, 5), p = g.attributes.position, n = new THREE.Vector3(), H = (x, y, z) => { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return s - Math.floor(s); }, W = (v, f) => Math.sin(v.x * f + 1.3) * Math.sin(v.y * f * 1.1 + 2.1) * Math.sin(v.z * f * 0.9 + 0.4);
  for (let i = 0; i < p.count; i++) { n.fromBufferAttribute(p, i).normalize(); const r = 1 + 0.34 * W(n, 2.1) + 0.24 * W(n, 4.3) + 0.13 * W(n, 9.1) + 0.05 * (H(Math.round(n.x * 40), Math.round(n.y * 40), Math.round(n.z * 40)) - 0.5); p.setXYZ(i, n.x * r * 1.12, n.y * r * 0.94, n.z * r); } g.computeVertexNormals(); g.deleteAttribute('uv'); return g;
}
function look(far) {
  const mat = withFar(new THREE.MeshStandardMaterial({ color: 0x0b0908, roughness: 0.95, metalness: 0 }), far), first = mat.onBeforeCompile;
  mat.onBeforeCompile = sh => {
    first(sh); sh.uniforms.uGrit = far.uGrit; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aHot; varying vec3 vRock; varying vec2 vHot;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vRock = position; vHot = aHot;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uGrit; varying vec3 vRock; varying vec2 vHot; vec3 hotR(float t) { t = max(t, 0.0); return vec3(3.4 * pow(t, 1.7), 0.95 * pow(t, 3.2), 0.30 * pow(t, 5.5)); }')
      .replace('#include <emissivemap_fragment>', `{ vec3 w = abs(normalize(vRock)); w = w * w * w; w /= w.x + w.y + w.z; vec2 o = vec2(vHot.y * 3.7, vHot.y * 1.9);
        vec4 n = texture2D(uGrit, vRock.yz * 0.16 + o) * w.x + texture2D(uGrit, vRock.zx * 0.16 + o) * w.y + texture2D(uGrit, vRock.xy * 0.16 + o) * w.z, m = texture2D(uGrit, vRock.yz * 0.55 + o) * w.x + texture2D(uGrit, vRock.zx * 0.55 + o) * w.y + texture2D(uGrit, vRock.xy * 0.55 + o) * w.z;
        float c1 = 1.0 - smoothstep(0.0, 0.055, abs(n.r - 0.5)), c2 = (1.0 - smoothstep(0.0, 0.05, abs(m.g - 0.5))) * 0.55, wide = smoothstep(0.54, 0.70, n.g); totalEmissiveRadiance += hotR((0.62 + 0.5 * vHot.x) * clamp(c1 + c2, 0.0, 1.1)) + hotR(0.25 + 0.55 * vHot.x) * wide * 0.8 + vec3(0.10, 0.024, 0.005) * vHot.x; }`);
  };
  mat.customProgramCacheKey = () => 'far-bellows-lump'; return mat;
}
export class Lumps {
  constructor(C) {
    this.C = C; this.items = Array.from({ length: MANY }, (_, i) => ({ i, alive: false, pos: new THREE.Vector3(), vel: new THREE.Vector3(), from: new THREE.Vector3(), to: new THREE.Vector3(), age: 0, secs: 1, size: 10, high: 0, turn: new THREE.Quaternion(), axis: new THREE.Vector3(0, 1, 0), rate: 0.5, smokeT: 0, hot: 1, fell: null, ribbon: -1, tag: null })); this.at = 0; this.frame = -1;
    const far = C.jet?.far ?? game.jet?.far, scene = C.jet?.scene; if (globalThis.document && far && scene?.add) { far.uGrit ??= { value: game.world?.noise ?? null }; const m = this.mesh = new THREE.InstancedMesh(rock(), look(far), MANY); this.hot = new THREE.InstancedBufferAttribute(new Float32Array(MANY * 2), 2); this.hot.setUsage(THREE.DynamicDrawUsage); m.geometry.setAttribute('aHot', this.hot); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.name = 'lumps'; m.count = 0; m.visible = false; m.frustumCulled = false; scene.add(m); }
  }
  throw(o) {
    let q = null; for (let i = 0; i < MANY && !q; i++) { const x = this.items[this.at = (this.at + 1) % MANY]; if (!x.alive) q = x; } if (!q) return null; q.alive = true; q.age = 0; q.from.copy(o.from); q.to.copy(o.to); q.pos.copy(o.from); q.size = o.size ?? 24; q.high = o.high ?? 0; q.secs = Math.max(0.2, o.secs ?? o.from.distanceTo(o.to) / (o.speed ?? 500)); q.land = q.secs; q.hot = o.hot ?? 1; q.fell = o.fell ?? null; q.tag = o.tag ?? null; q.quiet = !!o.quiet; q.past = !!o.past;
    q.vel.subVectors(q.to, q.from).divideScalar(q.secs); q.turn.set(rnd(), rnd(), rnd(), rnd()).normalize(); q.axis.set(rnd(), rnd(), rnd()).normalize(); q.rate = (0.35 + 0.8 * Math.random()) * (24 / Math.max(12, q.size)) ** 0.6; q.smokeT = 0; return q;
  }
  any() { for (const q of this.items) if (q.alive) return true; return false; }
  break(q, k = 1) {
    if (!q?.alive) return; q.alive = false; const C = this.C, z = q.size; C.explode?.(q.pos, clamp(z / 11, 1.2, 6) * k); hear('lumpBreaks', q.pos, 1, 5000); for (let i = 0; i < 9; i++) C._spawn?.('fire', _a.copy(q.pos).add(_b.set(rnd(z * 0.6), rnd(z * 0.6), rnd(z * 0.6))), q.vel.x * 0.35 + rnd(50), q.vel.y * 0.35 + rnd(50), q.vel.z * 0.35 + rnd(50), 0.8 + 0.8 * Math.random(), z * 0.4, z * 1.3); for (let i = 0; i < 5; i++) C._spawn?.('smoke', _a.copy(q.pos), rnd(26), rnd(20), rnd(26), 3.4, z * 0.7, z * 2.4);
  }
  _lands(q) {
    q.alive = false; const C = this.C, g = Math.max(0, C.ground?.(q.pos.x, q.pos.z) ?? 0), z = q.size; q.pos.y = Math.max(q.pos.y, g); if (q.fell && q.fell(q) === false) return; if (q.pos.y > g + z * 3) { q.alive = true; this.break(q); return; } _a.copy(q.pos).setY(g + 3);
    if (g <= 0.5) { C._geyser?.(_a, clamp(z / 6, 2, 9)); hear('lumpSplash', _a, 1.1, 6000); for (let i = 0; i < 12; i++) C._spawn?.('puff', _a, rnd(26), 60 + 110 * Math.random() * z / 26, rnd(26), 2.6 + 1.6 * Math.random(), z * 0.6, z * 2.6); }
    else { C.explode?.(_a, clamp(z / 9, 1.6, 6)); hear('bombHit', _a, 1.1, 6000); for (let i = 0; i < 8; i++) C._spawn?.('fire', _a, rnd(60), 30 + 70 * Math.random(), rnd(60), 1.2, z * 0.5, z * 1.8); for (let i = 0; i < 6; i++) C._spawn?.('dust', _a, rnd(50), 26 + 40 * Math.random(), rnd(50), 4, z * 0.8, z * 3.2); }
  }
  update(dt) {
    if (!(dt > 0) || this.frame === (this.C.now ?? 0)) return; this.frame = this.C.now ?? 0; const C = this.C;
    let near = 0; const eye = C.player?.pos; for (const q of this.items) {
      if (!q.alive) continue; q.age += dt; if (eye) near = Math.max(near, 1.2 - q.pos.distanceTo(eye) / (420 + 14 * q.size)); const u = q.age / q.secs, was = _v.copy(q.pos); q.land = q.secs - q.age; q.pos.lerpVectors(q.from, q.to, u); if (q.high) q.pos.y += q.high * 4 * u * (1 - u); q.vel.subVectors(q.pos, was).divideScalar(dt); q.turn.premultiply(_q.setFromAxisAngle(q.axis, q.rate * dt));
      if (u >= 1 && !q.past) { this._lands(q); continue; } if (q.past && u > 0.15) { const g = C.ground?.(q.pos.x, q.pos.z) ?? 0; if (q.pos.y < Math.max(0, g) + q.size * 0.4) { this._lands(q); continue; } if (u > 2.2) { q.alive = false; continue; } }
      if ((q.smokeT -= dt) <= 0 && C._spawn) { const v = q.vel.length() || 1, z = q.size; const wide = 0.55 + 0.75 * Math.random(); q.smokeT = clamp(z * 0.62 * (0.5 + 0.5 * wide) / v, 0.035, 0.22); _a.copy(q.pos).addScaledVector(q.vel, -0.55 * z / v).add(_b.set(rnd(z * 0.3), rnd(z * 0.3), rnd(z * 0.3))); { const p = C._spawn('soot', _a, q.vel.x * (0.05 + 0.10 * Math.random()) + rnd(7), 3 + q.vel.y * 0.06 + rnd(5), q.vel.z * (0.05 + 0.10 * Math.random()) + rnd(7), 2.6 + 3.2 * Math.random(), z * 0.85 * wide, z * 3.1 * wide); if (p) p.dark = 0.30; } if (Math.random() < 0.65) C._spawn('fire', _a, q.vel.x * 0.55 + rnd(8), q.vel.y * 0.55 + rnd(8), q.vel.z * 0.55 + rnd(8), 0.5 + 0.4 * Math.random(), z * 0.62, z * 0.9); }
    }
    { const H = game.scenery?.heard; if (H) H.lump = clamp(near); }
  }
  draw() {
    const M = this.mesh; if (!M) return; let n = 0; for (const q of this.items) if (q.alive) { M.setMatrixAt(n, _m.compose(q.pos, q.turn, _s.setScalar(q.size))); this.hot.array[n * 2] = q.hot; this.hot.array[n * 2 + 1] = q.i * 0.37; n++; } M.count = n; M.visible = n > 0; if (n) { M.instanceMatrix.needsUpdate = true; this.hot.needsUpdate = true; }
  }
  // (their glow, with the fight's own sprites: one each, soft)
  glow(S, cam, now) { for (const q of this.items) if (q.alive) { const d = q.pos.distanceTo(cam), k = 0.8 + 0.2 * Math.sin(now * 7 + q.i * 2); S.add(q.pos, Math.max(q.size * 2.3, d * 0.006), 1.5 * k * q.hot, 0.42 * k * q.hot, 0.07 * k * q.hot, 0, 0, 0); } }
  clear() { for (const q of this.items) q.alive = false; if (this.mesh) { this.mesh.count = 0; this.mesh.visible = false; } }
}
const gone = o => { const m = o.mesh; if (!m) return; m.parent?.remove(m); m.geometry.dispose(); m.material.dispose(); o.mesh = null; };
export const lumps = C => C.lumps ??= new Lumps(C);

// ---------------------------------------------------------------- its tongue: a stream of fire that hangs back as it sweeps, like water out of a hose. One strip that turns to whoever looks, laid four times over itself
const V = `attribute vec3 aLay; uniform vec4 uFrom, uWay, uHow; varying vec3 vT; varying float vK;
  // uFrom: where it begins, how long; uWay: heading, tilt from upright, how fast it turns, seconds it has burned; uHow: strength, width there, the clock, 0
  void main() { float k = position.y, s = k * uFrom.w, run = 780.0, a = uWay.x - uWay.z * min(s / run, uWay.w), c = sin(uWay.y); vec3 d = vec3(-sin(a) * c, cos(uWay.y), -cos(a) * c), p = uFrom.xyz + d * s + vec3(0.0, 26.0 * k * k, 0.0); float a2 = uWay.x - uWay.z * min((s + 30.0) / run, uWay.w); vec3 d2 = vec3(-sin(a2) * c, cos(uWay.y), -cos(a2) * c), n = normalize(uFrom.xyz + d2 * (s + 30.0) - p + 1e-3), eye = normalize(p - cameraPosition), x = normalize(cross(n, eye) + 1e-5);
    float out9 = smoothstep(run * uWay.w, run * uWay.w - 160.0, s), w = mix(30.0, uHow.y, pow(k, 0.8)) * (0.72 + 0.24 * aLay.y); p += x * position.x * w + normalize(cross(x, n)) * w * 0.35 * aLay.z; vT = vec3(position.x, s / 210.0, aLay.x); vK = k; vK = k + (1.0 - out9) * 9.0; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`;
const F = `uniform sampler2D uGrit; uniform vec4 uHow; varying vec3 vT; varying float vK; vec3 hotR(float t) { t = max(t, 0.0); return vec3(3.0 * pow(t, 1.5), 0.95 * pow(t, 2.8), 0.30 * pow(t, 5.0)); }
  void main() { if (vK > 1.0) discard; float x = abs(vT.x); vec2 u = vec2(vT.x * 0.30 + vT.z * 0.37, vT.y * 0.32 - uHow.z * 1.25); vec4 n = texture2D(uGrit, u), m = texture2D(uGrit, u * vec2(2.3, 2.0) + vec2(0.0, -uHow.z * 0.8) + vT.z); float f = n.r * 0.6 + m.g * 0.4, edge = 1.0 - x, body = smoothstep(0.30, 0.72, f + edge * 0.62 - 0.30 - 0.22 * vK), t = clamp(body * (1.28 - 0.62 * vK) * (0.55 + 0.6 * edge), 0.0, 1.35);
    float a = body * uHow.x * smoothstep(0.0, 0.03, vK) * (1.0 - smoothstep(0.62, 1.0, vK)); if (a < 0.004) discard; gl_FragColor = vec4(hotR(t) * a * 0.62, a * 0.50); }`;
export class Tongue {
  constructor(C) {
    const far = C.jet?.far ?? game.jet?.far, scene = C.jet?.scene; this.from = new THREE.Vector3(); this.k = 0; if (!globalThis.document || !far || !scene?.add) return; far.uGrit ??= { value: game.world?.noise ?? null }; const g = new THREE.InstancedBufferGeometry(), n = 30, P = [], I = []; for (let i = 0; i <= n; i++) { const k = (i / n) ** 1.25; P.push(-1, k, 0, 1, k, 0); if (i) { const v = i * 2; I.push(v - 2, v - 1, v, v, v - 1, v + 1); } }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I); g.setAttribute('aLay', new THREE.InstancedBufferAttribute(Float32Array.of(0.1, 0, 0, 1.3, 1, 0.6, 2.9, 0.5, -0.7), 3)); g.instanceCount = 3; const v4 = () => ({ value: new THREE.Vector4() }), U = this.u = { uFrom: v4(), uWay: v4(), uHow: v4(), uGrit: far.uGrit };
    const m = this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'bellows-tongue', uniforms: U, vertexShader: V, fragmentShader: F, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor })); m.name = 'bellows-tongue'; m.frustumCulled = false; m.renderOrder = 8; m.visible = false; m.matrixAutoUpdate = false; scene.add(m);
  }
  // from: its mouth; h, tilt: the way it points; rate: radians a second it turns; t: how long it has burned; reach, wide; k 0..1
  lay(from, h, tilt, rate, t, reach, wide, k, now) { this.k = k; const m = this.mesh; if (!m) return; m.visible = k > 0.01; if (!m.visible) return; const U = this.u; U.uFrom.value.set(from.x, from.y, from.z, reach); U.uWay.value.set(h, tilt, rate, t); U.uHow.value.set(k, wide, now % 1000, 0); }
  hide() { this.k = 0; if (this.mesh) this.mesh.visible = false; }
}
// ---------------------------------------------------------------- its breath out: a wall of fire and dust that goes out over the floor from it in a ring. One draw
const WV = `uniform vec4 uAt, uHow; varying vec2 vR; varying float vF; void main() { float a = position.x * 6.28318, k = position.y, r = uAt.w - 130.0 * k * k + 26.0 * sin(a * 7.0 + uHow.z * 2.0) * k; vec3 p = vec3(uAt.x + sin(a) * r, uAt.y + k * uHow.y * (0.86 + 0.14 * sin(a * 11.0 + uHow.z * 3.0)), uAt.z + cos(a) * r); vR = vec2(position.x * 40.0 * max(uAt.w, 300.0) / 900.0, k); vec3 n = vec3(sin(a), 0.0, cos(a)), e = normalize(cameraPosition - p); vF = abs(dot(n, e)); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`;
const WF = `uniform sampler2D uGrit; uniform vec4 uHow; varying vec2 vR; varying float vF; vec3 hotR(float t) { t = max(t, 0.0); return vec3(3.0 * pow(t, 1.5), 0.95 * pow(t, 2.8), 0.30 * pow(t, 5.0)); }
  void main() { vec4 n = texture2D(uGrit, vec2(vR.x * 0.10, vR.y * 0.55 - uHow.z * 0.55)), m = texture2D(uGrit, vec2(vR.x * 0.27 + 0.3, vR.y * 1.2 - uHow.z * 0.95)); float f = n.r * 0.6 + m.g * 0.4, up = 1.0 - vR.y, fire = smoothstep(0.36, 0.78, f + 0.62 * up * up - 0.12), dust = smoothstep(0.34, 0.66, n.g * 0.6 + m.r * 0.4 + 0.30 * up - 0.10); float rag = vR.y + 0.55 * (m.r - 0.5) + 0.35 * (n.b - 0.5), a = (0.30 + 0.70 * vF) * uHow.x * smoothstep(0.0, 0.09, vR.y) * smoothstep(1.0, 0.58, rag);
    vec3 c = hotR(fire * (0.40 + 0.46 * up * (0.45 + 1.1 * m.g))) * 0.80 + vec3(0.16, 0.060, 0.026) * dust * (0.4 + 0.9 * up); float o = clamp(max(fire * 0.72, dust * 0.80), 0.0, 1.0) * a; if (o < 0.004) discard; gl_FragColor = vec4(c * a, o); }`;
export class Wave {
  constructor(C) {
    const far = C.jet?.far ?? game.jet?.far, scene = C.jet?.scene; if (!globalThis.document || !far || !scene?.add) return; far.uGrit ??= { value: game.world?.noise ?? null }; const g = new THREE.BufferGeometry(), P = [], I = [], n = 96; for (let i = 0; i <= n; i++) for (let k = 0; k <= 3; k++) P.push(i / n, k / 3, 0); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const a = i * 4 + k; I.push(a, a + 4, a + 1, a + 1, a + 4, a + 5); } g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I);
    const v4 = () => ({ value: new THREE.Vector4() }), U = this.u = { uAt: v4(), uHow: v4(), uGrit: far.uGrit }, m = this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'bellows-wave', uniforms: U, vertexShader: WV, fragmentShader: WF, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor })); m.name = 'bellows-wave'; m.frustumCulled = false; m.renderOrder = 7; m.visible = false; m.matrixAutoUpdate = false; scene.add(m);
  }
  lay(at, r, high, k, now) { const m = this.mesh; if (!m) return; m.visible = k > 0.01; if (!m.visible) return; this.u.uAt.value.set(at.x, at.y, at.z, r); this.u.uHow.value.set(k, high, now % 1000, 0); }
  hide() { if (this.mesh) this.mesh.visible = false; }
}
// ---------------------------------------------------------------- the end of it: the sea on the fire of the mountain, one white column that goes up and up. One draw of soft cards, lit from the side the light comes from and from the fire below
const CV = `attribute vec4 aPuff; uniform vec4 uAt, uHow; varying vec2 vQ; varying vec4 vS; void main() { float t = uHow.x - aPuff.x * 5.5, L = t < 0.0 ? -1.0 : fract(t / 13.0) , go = floor(t / 13.0); if (L < 0.0 || (uHow.y < 1.0 && go > 0.0 && aPuff.w > uHow.y)) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    float h = 1.0 - pow(1.0 - L, 1.9), a = aPuff.y * 6.283 + h * 1.6, r = (190.0 + 760.0 * smoothstep(0.50, 1.0, h) + 170.0 * h + 420.0 * (1.0 - smoothstep(0.0, 0.10, h))) * sqrt(aPuff.z), size = mix(250.0, 880.0, pow(h, 0.75)) * (0.72 + 0.5 * aPuff.w); vec3 p = uAt.xyz + vec3(sin(a) * r + 330.0 * h * h, h * uAt.w - 40.0, cos(a) * r - 120.0 * h * h), eye = cameraPosition - p; float far = length(eye); vec3 f = eye / far, x = normalize(cross(vec3(0.0, 1.0, 0.0), f)), y = cross(f, x);
    float c = cos(aPuff.w * 6.3 + L * 0.9), s = sin(aPuff.w * 6.3 + L * 0.9); vQ = position.xy; vec2 q = vec2(vQ.x * c - vQ.y * s, vQ.x * s + vQ.y * c); vS = vec4(smoothstep(0.0, 0.05, L) * (1.0 - smoothstep(0.72, 1.0, L)) * smoothstep(size * 0.8, size * 2.0, far), aPuff.w, h, 0.0); vec3 S = uHow.z > 0.0 ? vec3(-0.75, 0.55, -0.35) : vec3(-0.5, 0.7, 0.4); float l0 = dot(S, x), l1 = dot(S, y); vS.w = q.x * l0 + q.y * l1; gl_Position = projectionMatrix * viewMatrix * vec4(p + (x * q.x + y * q.y) * size, 1.0); }`;
const CF = `uniform sampler2D uGrit; uniform vec4 uHow; uniform vec3 uHaze; varying vec2 vQ; varying vec4 vS; void main() { float r = length(vQ); if (r > 1.0) discard; vec2 u = vQ * 0.26 + vS.y * 5.7; vec4 n = texture2D(uGrit, u), m = texture2D(uGrit, u * 3.1 + 0.2); float body = n.r * 0.62 + m.g * 0.38, a = smoothstep(0.24, 0.52, body + 0.50 * (1.0 - r) - 0.14) * (1.0 - smoothstep(0.72, 1.0, r)) * vS.x * 0.86; if (a < 0.004) discard;
    float lit = clamp(0.52 + 0.46 * vS.w + 0.75 * (body - 0.5), 0.0, 1.0); vec3 c = mix(uHaze * 0.42 + vec3(0.040, 0.044, 0.052), uHaze * 0.95 + vec3(0.56, 0.55, 0.53) * uHow.w, lit * lit); c += vec3(1.0, 0.27, 0.05) * (1.0 - smoothstep(0.0, 0.16, vS.z)) * 0.55 * (1.0 - lit * 0.4) * clamp(1.0 - (uHow.x - 7.0) / 9.0, 0.0, 1.0); gl_FragColor = vec4(c, a); }`;
export class Column {
  constructor(C) {
    const far = C.jet?.far ?? game.jet?.far, scene = C.jet?.scene, N = 88; this.t = -1; if (!globalThis.document || !far || !scene?.add) return; far.uGrit ??= { value: game.world?.noise ?? null }; const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.of(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0), 3)); g.setIndex(new THREE.BufferAttribute(Uint16Array.of(0, 1, 2, 0, 2, 3), 1)); const A = new Float32Array(N * 4); let s = 77; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < N; i++) A.set([i / N * 2.3, r(), r(), r()], i * 4); g.setAttribute('aPuff', new THREE.InstancedBufferAttribute(A, 4)); g.instanceCount = N;
    const v4 = (...a) => ({ value: new THREE.Vector4(...a) }), U = this.u = { uAt: v4(), uHow: v4(0, 1, 0, 1), uGrit: far.uGrit, uHaze: far.uHaze }, m = this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'bellows-column', uniforms: U, vertexShader: CV, fragmentShader: CF, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.name = 'bellows-column'; m.frustumCulled = false; m.renderOrder = 7; m.visible = false; m.matrixAutoUpdate = false; scene.add(m);
  }
  // t: seconds since the sea came; high: metres; thin: 0 to 1 how much of it goes on after the first burst; day: how bright the light on it is
  lay(at, t, high, thin, day) { this.t = t; const m = this.mesh; if (!m) return; m.visible = t >= 0; if (t < 0) return; this.u.uAt.value.set(at.x, at.y, at.z, high); this.u.uHow.value.set(t, thin, 0, day); }
  hide() { this.t = -1; if (this.mesh) this.mesh.visible = false; }
}
// ---------------------------------------------------------------- the sea over the crater's floor: it comes in by the Grate, white at its edge, black and still behind it, the fire going out under it. One draw
const LV = `uniform vec4 uAt; varying vec3 vP; varying vec2 vQ; void main() { float a = position.x * 6.28318, r = position.y * 1720.0; vP = vec3(uAt.x + sin(a) * r, uAt.y + 9.0, uAt.z + cos(a) * r); vQ = vec2(sin(a), cos(a)) * r; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`;
const LF = `uniform sampler2D uGrit; uniform vec4 uHow; uniform vec3 uHaze; varying vec3 vP; varying vec2 vQ; void main() { vec4 n = texture2D(uGrit, vQ * 0.0021 + uHow.y * 0.004), m = texture2D(uGrit, vQ * 0.0093 - uHow.y * 0.007), w = texture2D(uGrit, vQ * 0.031 + vec2(uHow.y * 0.02, uHow.y * 0.013)); float d = length(vQ - vec2(-400.0, 1850.0)) + (n.r - 0.5) * 620.0 + (m.g - 0.5) * 190.0, front = uHow.x * 620.0 - 120.0, in9 = front - d; if (in9 < 0.0) discard;
    vec3 eye = cameraPosition - vP, v = normalize(eye); vec3 N = normalize(vec3((w.r - 0.5) * 0.30 + (m.r - 0.5) * 0.22, 1.0, (w.g - 0.5) * 0.30 + (m.b - 0.5) * 0.22)); float f = 0.03 + 0.97 * pow(1.0 - max(dot(N, v), 0.0), 5.0), foam = exp(-in9 / 150.0) * smoothstep(0.30, 0.62, m.g * 0.6 + w.r * 0.4 + exp(-in9 / 60.0) * 0.5) + smoothstep(0.62, 0.80, n.g * 0.5 + m.r * 0.5) * 0.35 * uHow.z;
    vec3 c = vec3(0.006, 0.009, 0.011) + uHaze * (f * 0.62); foam *= 1.0 - 0.80 * smoothstep(5.0, 13.0, uHow.x); c = mix(c, uHaze * 0.6 + 0.10, clamp(foam, 0.0, 1.0)); float ember = uHow.z * smoothstep(0.05, 0.0, abs(n.r - 0.5)) * smoothstep(0.45, 0.6, m.r); c += vec3(1.0, 0.16, 0.02) * ember * 0.7; gl_FragColor = vec4(c, clamp(in9 / 30.0, 0.0, 1.0) * (0.93 + 0.07 * f)); }`;
export class Flood {
  constructor(C) {
    const far = C.jet?.far ?? game.jet?.far, scene = C.jet?.scene; if (!globalThis.document || !far || !scene?.add) return; far.uGrit ??= { value: game.world?.noise ?? null }; const g = new THREE.BufferGeometry(), P = [], I = [], n = 48, m = 6; for (let i = 0; i <= n; i++) for (let k = 0; k <= m; k++) P.push(i / n, k / m, 0); for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { const a = i * (m + 1) + k; I.push(a, a + 1, a + m + 1, a + m + 1, a + 1, a + m + 2); } g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I);
    const v4 = () => ({ value: new THREE.Vector4() }), U = this.u = { uAt: v4(), uHow: v4(), uGrit: far.uGrit, uHaze: far.uHaze }, q = this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'bellows-flood', uniforms: U, vertexShader: LV, fragmentShader: LF, transparent: true, depthWrite: true, side: THREE.DoubleSide })); q.name = 'bellows-flood'; q.frustumCulled = false; q.renderOrder = 3; q.visible = false; q.matrixAutoUpdate = false; scene.add(q);
  }
  lay(at, t, hot) { const m = this.mesh; if (!m) return; m.visible = t > 0; if (!m.visible) return; this.u.uAt.value.set(at.x, at.y, at.z, 0); this.u.uHow.value.set(t, t, hot, 0); }
  hide() { if (this.mesh) this.mesh.visible = false; }
}
for (const c of [Lumps, Tongue, Wave, Column, Flood]) c.prototype.gone = function () { gone(this); };
void TAU;
