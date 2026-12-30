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
  const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position, n = new THREE.Vector3(), H = (x, y, z) => { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return s - Math.floor(s); }, W = (v, f) => Math.sin(v.x * f + 1.3) * Math.sin(v.y * f * 1.1 + 2.1) * Math.sin(v.z * f * 0.9 + 0.4);
  for (let i = 0; i < p.count; i++) { n.fromBufferAttribute(p, i).normalize(); const r = 1 + 0.30 * W(n, 2.1) + 0.20 * W(n, 4.3) + 0.09 * (H(Math.round(n.x * 40), Math.round(n.y * 40), Math.round(n.z * 40)) - 0.5); p.setXYZ(i, n.x * r * 1.12, n.y * r * 0.94, n.z * r); } g.computeVertexNormals(); g.deleteAttribute('uv'); return g;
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
    for (const q of this.items) {
      if (!q.alive) continue; q.age += dt; const u = q.age / q.secs, was = _v.copy(q.pos); q.land = q.secs - q.age; q.pos.lerpVectors(q.from, q.to, u); if (q.high) q.pos.y += q.high * 4 * u * (1 - u); q.vel.subVectors(q.pos, was).divideScalar(dt); q.turn.premultiply(_q.setFromAxisAngle(q.axis, q.rate * dt));
      if (u >= 1 && !q.past) { this._lands(q); continue; } if (q.past && u > 0.15) { const g = C.ground?.(q.pos.x, q.pos.z) ?? 0; if (q.pos.y < Math.max(0, g) + q.size * 0.4) { this._lands(q); continue; } if (u > 2.2) { q.alive = false; continue; } }
      if ((q.smokeT -= dt) <= 0 && C._spawn) { const v = q.vel.length() || 1, z = q.size; q.smokeT = clamp(z * 0.75 / v, 0.035, 0.22); _a.copy(q.pos).addScaledVector(q.vel, -0.55 * z / v).add(_b.set(rnd(z * 0.3), rnd(z * 0.3), rnd(z * 0.3))); C._spawn('smoke', _a, q.vel.x * 0.12 + rnd(4), 3 + q.vel.y * 0.08, q.vel.z * 0.12 + rnd(4), 3.6 + Math.random(), z * 0.75, z * 2.5); if (Math.random() < 0.65) C._spawn('fire', _a, q.vel.x * 0.55 + rnd(8), q.vel.y * 0.55 + rnd(8), q.vel.z * 0.55 + rnd(8), 0.5 + 0.4 * Math.random(), z * 0.62, z * 0.9); }
    }
  }
  draw() {
    const M = this.mesh; if (!M) return; let n = 0; for (const q of this.items) if (q.alive) { M.setMatrixAt(n, _m.compose(q.pos, q.turn, _s.setScalar(q.size))); this.hot.array[n * 2] = q.hot; this.hot.array[n * 2 + 1] = q.i * 0.37; n++; } M.count = n; M.visible = n > 0; if (n) { M.instanceMatrix.needsUpdate = true; this.hot.needsUpdate = true; }
  }
  // (their glow, with the fight's own sprites: one each, soft)
  glow(S, cam, now) { for (const q of this.items) if (q.alive) { const d = q.pos.distanceTo(cam), k = 0.8 + 0.2 * Math.sin(now * 7 + q.i * 2); S.add(q.pos, Math.max(q.size * 2.3, d * 0.006), 1.5 * k * q.hot, 0.42 * k * q.hot, 0.07 * k * q.hot, 0, 0, 0); } }
  clear() { for (const q of this.items) q.alive = false; if (this.mesh) { this.mesh.count = 0; this.mesh.visible = false; } }
}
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
void TAU;
