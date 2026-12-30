// The light and the air of the Crown (src/crown.js, src/crown-far.js), each one draw, all worked out by the chip, each hidden while it is not wanted:
//   Threads   what the Needles draw out of the streets: from windows, roofs and lamps round each, thin bright threads that lean toward it and run up it, bead behind bead. lay(sites, tops, now): sites[k] a Vector4 (place, how strongly), tops[k] a Vector3 (its vial)
//   Beam      its mouth's cold light, straight down or leaning after him, with dust in it that goes UP. lay(from, foot, wide, bright, now)
//   Hush      the wall of dark that runs outward over the roofs. lay(middle, radius, low, high, how thick, now)
//   Fallen    the light coming down again: like slow snow, over all the roofs, out to the hills. lay(from, middle, t, bright, now); LANDS(r): seconds until it lies r metres from the middle
//   Halo      the ring of cloud it hides in, which never moves; tear: 0 to 1, it comes off like a sheet. lay(middle, turn, tear, thick, now)
//   Dome      the inside of a cloud, all round the eye. lay(eye, how thick)
import * as THREE from 'three';
import { FAR_PARS } from './effects.js';
import { AIR_GLSL } from './air.js';
import { NEEDLES } from './crown-shape.js';

const ADD = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }, MIX = { ...ADD, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
const own = far => ({ uHaze: far.uHaze, uHazeB: far.uHazeB, uCloudTex: far.uCloudTex, uCloudDist: far.uCloudDist, uVeilRes: far.uVeilRes, uClock: { value: 0 } }), HEAD = `precision highp float;\n`, AIR = `uniform vec3 uHaze; uniform float uHazeB, uClock;\n${AIR_GLSL}${FAR_PARS}`;
const v4 = (x = 0, y = 0, z = 0, w = 0) => ({ value: new THREE.Vector4(x, y, z, w) }), v3 = () => ({ value: new THREE.Vector3() });
const _f = new THREE.Frustum(), _m = new THREE.Matrix4(), _s = new THREE.Sphere();
let s0 = 7; const rnd = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647;
class One {
  constructor(name, g, u, vertexShader, fragmentShader, how, order) { this.g = g; this.u = u; this.mat = new THREE.ShaderMaterial({ name: 'crown-' + name, uniforms: u, vertexShader, fragmentShader: HEAD + fragmentShader, ...how }); const m = this.mesh = new THREE.Mesh(g, this.mat); m.name = 'crown-' + name; m.visible = false; m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = order; }
  hide() { this.mesh.visible = false; } gone() { this.mesh.parent?.remove(this.mesh); this.g.dispose(); this.mat.dispose(); }
}
function ribbon(N, inst) { const g = new THREE.InstancedBufferGeometry(), P = [], ix = []; for (let i = 0; i <= N; i++) { P.push(-1, i / N, 0, 1, i / N, 0); if (i < N) ix.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2); } g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(ix); g.instanceCount = inst; return g; }
const inst = (g, k, a, n = 4) => g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(a), n));

export const REACH = 430;          // (how far round a Needle it draws, metres)
export class Threads extends One {
  constructor(far, per = 64) {
    const g = ribbon(8, per * NEEDLES), A = []; for (let k = 0; k < NEEDLES; k++) for (let i = 0; i < per; i++) A.push(k, (i * 2.39996) % 6.28319, Math.sqrt((i + 0.6) / per), rnd()); inst(g, 'aT', A);
    super('threads', g, { ...own(far), uSite: { value: Array.from({ length: NEEDLES }, () => new THREE.Vector4()) }, uTop: { value: Array.from({ length: NEEDLES }, () => new THREE.Vector3()) }, uWho: { value: new Float32Array(NEEDLES) }, uPixel: { value: 0.002 } },
      `attribute vec4 aT; uniform vec4 uSite[${NEEDLES}]; uniform vec3 uTop[${NEEDLES}]; uniform float uPixel, uClock, uWho[${NEEDLES}]; varying float vS, vU, vA, vN; varying vec3 vP;
      vec3 at(vec3 a, vec3 b, vec3 c, float s) { float q = 1.0 - s; return a * q * q + b * 2.0 * q * s + c * s * s; }
      void main() { int k = int(uWho[int(aT.x + 0.5)] + 0.5); vec4 S = uSite[k]; float on = smoothstep(aT.z - 0.14, aT.z + 0.10, S.w * 1.15); if (on < 0.004) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        float r = 26.0 + ${REACH.toFixed(1)} * aT.z, high = 6.0 + 170.0 * fract(aT.w * 7.13) * fract(aT.w * 3.7) ; vec3 a = vec3(S.x + sin(aT.y) * r, S.y + high, S.z + cos(aT.y) * r), c = uTop[k] + vec3(sin(aT.y), 1.4 * fract(aT.w * 5.1) - 0.7, cos(aT.y)) * 9.0, b = mix(a, c, 0.42 + 0.2 * aT.w); b.y = max(a.y, c.y) + (30.0 + 70.0 * aT.w) * (0.4 + aT.z);
        float s = position.y; vec3 p = at(a, b, c, s), way = normalize(at(a, b, c, min(s + 0.02, 1.0)) - at(a, b, c, max(s - 0.02, 0.0))), eye = cameraPosition - p; float d = length(eye), w = max(0.32, d * uPixel * 0.8); vA = on * min(1.0, 0.32 / w * 2.2 + 0.16); p += normalize(cross(way, eye) + 1e-5) * position.x * w; vS = position.x; vU = s; vN = aT.w; vP = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
      `${AIR} varying float vS, vU, vA, vN; varying vec3 vP; void main() { float r = 1.0 - smoothstep(0.35, 1.0, abs(vS)), t = fract(vU * 3.0 - uClock * (0.55 + 0.3 * vN) + vN * 17.0), bead = exp(-pow((t - 0.5) * 6.5, 2.0)), d = length(vP - cameraPosition); vec3 c = mix(vec3(1.0, 0.58, 0.24), vec3(1.0, 0.86, 0.62), vU) * (0.22 + 3.4 * bead) * (0.35 + 0.65 * smoothstep(0.0, 0.08, vU)); gl_FragColor = vec4(c * r * vA * airLeft(uHazeB * d * airShare(cameraPosition.y, vP.y), d) * (1.0 - cloudInFront(d)), 1.0); }`, ADD, 5); this.per = per;
  }
  // (only those that drink, and are in the picture)
  lay(now, pixel, camera = null) { let n = 0; const W = this.u.uWho.value, S = this.u.uSite.value; if (camera?.projectionMatrix) _f.setFromProjectionMatrix(_m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); for (let k = 0; k < NEEDLES; k++) { const s = S[k]; if (s.w <= 0.01) continue; if (camera?.projectionMatrix) { _s.center.set(s.x, s.y + 120, s.z); _s.radius = REACH + 90; if (!_f.intersectsSphere(_s)) continue; } W[n++] = k; } this.g.instanceCount = n * this.per; this.mesh.visible = n > 0; this.u.uClock.value = now % 4000; this.u.uPixel.value = pixel; }
}
export class Beam extends One {
  constructor(far) {
    // (a wide soft ribbon, a narrow hard one, and what lies on the street at its foot)
    const P = [], ix = []; for (const k of [0, 1]) { const o = P.length / 3; for (let i = 0; i <= 6; i++) P.push(-1, i / 6, k, 1, i / 6, k); for (let i = 0; i < 6; i++) ix.push(o + i * 2, o + i * 2 + 1, o + i * 2 + 3, o + i * 2, o + i * 2 + 3, o + i * 2 + 2); } { const o = P.length / 3; P.push(-1, -1, 2, 1, -1, 2, 1, 1, 2, -1, 1, 2); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(ix);
    super('beam', g, { ...own(far), uFrom: v3(), uFoot: v3(), uBeam: v4(60, 1, 0, 0), uGrit: far.uGrit ?? { value: null } },
      `uniform vec3 uFrom, uFoot; uniform vec4 uBeam; varying vec3 vQ, vP; varying float vL; void main() { vQ = position; float k = position.z; vL = distance(uFrom, uFoot); vec3 p; if (k > 1.5) p = uFoot + vec3(position.x, 0.0, position.y) * uBeam.x * 2.6 + vec3(0.0, 4.0, 0.0); else { p = mix(uFrom, uFoot, position.y); vec3 eye = cameraPosition - p, side = normalize(cross(uFoot - uFrom, eye) + 1e-4); p += side * position.x * uBeam.x * (k < 0.5 ? 2.1 : 1.0) * (0.92 + 0.12 * position.y); } vP = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
      `${AIR} uniform vec4 uBeam; uniform sampler2D uGrit; varying vec3 vQ, vP; varying float vL; void main() { float d = length(vP - cameraPosition), y = vQ.y * vL; vec3 c; if (vQ.z > 1.5) { float r = length(vQ.xy); if (r > 1.0) discard; float n = texture2D(uGrit, vQ.xy * 0.4 + uClock * 0.03).r; c = vec3(0.60, 0.82, 1.10) * (exp(-r * r * 9.0) * 1.1 + 0.9 * exp(-pow((r - 0.40) * 13.0, 2.0)) * (0.5 + n)) * (1.0 - r); }
        else { float x = vQ.x, body = sqrt(max(1.0 - x * x, 0.0)), up = uClock * 90.0; float n = texture2D(uGrit, vec2(x * 0.22 + 0.3, (y + up) * 0.0013)).r, m = texture2D(uGrit, vec2(x * 0.7, (y + up * 1.8) * 0.0045)).g, speck = smoothstep(0.70, 0.86, texture2D(uGrit, vec2(x * 1.9 + 0.2, (y + up * 1.4) * 0.011)).r); float ends = smoothstep(0.0, 0.03, vQ.y); c = vQ.z < 0.5 ? vec3(0.42, 0.66, 1.0) * pow(body, 3.0) * 0.16 * (0.7 + 0.6 * n) : vec3(0.62, 0.84, 1.10) * body * (0.16 + 0.55 * smoothstep(0.35, 0.75, n * 0.6 + m * 0.4) + 1.1 * speck) ; c *= ends * (1.0 + 1.4 * exp(-vQ.y * 9.0)); c *= smoothstep(4.0, 120.0, d); }
        gl_FragColor = vec4(c * uBeam.y * airLeft(uHazeB * d * 0.6 * airShare(cameraPosition.y, vP.y), d) * (1.0 - 0.6 * cloudInFront(d)), 1.0); }`, ADD, 5);
  }
  lay(from, foot, wide, bright, now) { this.mesh.visible = bright > 0.01; if (!this.mesh.visible) return; const u = this.u; u.uFrom.value.copy(from); u.uFoot.value.copy(foot); u.uBeam.value.set(wide, bright, 0, 0); u.uClock.value = now % 4000; }
}
export class Hush extends One {
  constructor(far) {
    const N = 96, P = [], ix = []; for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2; for (let j = 0; j < 3; j++) P.push(Math.sin(a), j / 2, Math.cos(a)); if (i < N) for (let j = 0; j < 2; j++) { const o = i * 3 + j; ix.push(o, o + 3, o + 4, o, o + 4, o + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(ix);
    super('hush', g, { ...own(far), uMid: v4(), uWall: v4(), uGrit: far.uGrit ?? { value: null } },
      `uniform vec4 uMid, uWall; varying vec3 vP; varying vec2 vQ; void main() { vec3 p = vec3(uMid.x + position.x * uMid.w, mix(uWall.x, uWall.y, position.y), uMid.z + position.z * uMid.w); p.xz -= position.xz * 60.0 * position.y * position.y; vP = p; vQ = vec2(atan(position.x, position.z), position.y); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
      `${AIR} uniform vec4 uMid, uWall; uniform sampler2D uGrit; varying vec3 vP; varying vec2 vQ; void main() { float d = length(vP - cameraPosition); vec2 w = vP.xz * 0.0016; float n = texture2D(uGrit, vec2(w.x + w.y, vQ.y * 0.5 - uClock * 0.05)).r, m = texture2D(uGrit, vec2((w.x - w.y) * 4.0, vQ.y * 1.7 + uClock * 0.11)).g, y = vQ.y; float a = (1.0 - smoothstep(0.55, 1.0, y + 0.30 * (n - 0.5))) * (0.62 + 0.5 * n) * uWall.z * smoothstep(20.0, 160.0, d); vec3 c = vec3(0.004, 0.006, 0.010) + vec3(0.40, 0.66, 1.0) * (0.9 * exp(-y * 26.0) + 0.24 * smoothstep(0.62, 0.80, m) * (1.0 - y)); a = clamp(a + 0.5 * exp(-y * 26.0) * uWall.z, 0.0, 0.94); c = mix(uHaze, c, airLeft(uHazeB * 0.6 * d * airShare(cameraPosition.y, vP.y), d)); gl_FragColor = vec4(c, a * (1.0 - cloudInFront(d))); }`, MIX, 6);
  }
  lay(mid, r, low, high, thick, now) { this.mesh.visible = thick > 0.01; if (!this.mesh.visible) return; this.u.uMid.value.set(mid.x, mid.y, mid.z, r); this.u.uWall.value.set(low, high, thick, 0); this.u.uClock.value = now % 4000; }
}
export const SNOWS = 2300, LANDS = r => 3.2 + r / 620;
export class Fallen extends One {
  constructor(far) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.of(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = SNOWS; const A = []; for (let i = 0; i < SNOWS; i++) { const near = i % 3 === 2; A.push((i * 2.39996) % 6.28319, near ? rnd() : 60 + 7600 * Math.pow((i + 0.5) / SNOWS, 0.72) * (0.85 + 0.3 * rnd()), rnd(), near ? 1 : 0); } inst(g, 'aF', A);
    super('fallen', g, { ...own(far), uFrom: v3(), uMid: v3(), uSnow: v4(), uPixel: { value: 0.002 } },
      `attribute vec4 aF; uniform vec3 uFrom, uMid; uniform vec4 uSnow; uniform float uPixel, uClock; varying vec2 vQ; varying float vA, vH; varying vec3 vP;
      void main() { vec3 p; float a = 0.0, big = 1.1 + 1.3 * aF.z, t = uSnow.x; vQ = position.xy; vH = aF.z;
        if (aF.w < 0.5) { float land = 3.2 + aF.y / 620.0 + 2.2 * aF.z, k = clamp((t - 0.3 - 1.4 * fract(aF.z * 7.7)) / (land - 0.3), 0.0, 1.0), out9 = 1.0 - pow(1.0 - k, 1.7); vec3 to = uMid + vec3(sin(aF.x) * aF.y, 24.0 + 160.0 * fract(aF.z * 5.3) * step(aF.y, 3200.0), -cos(aF.x) * aF.y); p = mix(uFrom, to, out9); p.y = mix(uFrom.y + 380.0 * sin(min(k * 2.6, 1.0) * 1.5708) * (0.4 + aF.z), to.y, k * k * (3.0 - 2.0 * k)); p.xz += 26.0 * vec2(sin(t * 0.7 + aF.z * 40.0), cos(t * 0.6 + aF.x * 9.0)) * k; a = step(0.001, k) * (1.0 - smoothstep(land + 0.2, land + 1.6, t)); big *= 1.0 + 1.5 * (1.0 - k); }
        else { vec3 c = vec3(fract(aF.z * 7.31 + uSnow.z * 0.0006), fract(aF.y - t * 0.018 * (0.7 + 0.6 * aF.z)), fract(aF.z * 3.77 + aF.x)) * vec3(700.0, 420.0, 700.0); vec3 e = cameraPosition - vec3(350.0, 210.0, 350.0); p = e + mod(c - e, vec3(700.0, 420.0, 700.0)); p.xz += 5.0 * vec2(sin(t * 0.8 + aF.z * 30.0), cos(t * 0.9 + aF.z * 50.0)); big *= 0.20; a = uSnow.y; float d9 = length(p - cameraPosition); a *= smoothstep(10.0, 40.0, d9) * (1.0 - smoothstep(170.0, 320.0, d9)); }
        a *= uSnow.w; if (a < 0.004) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } vec4 mv = viewMatrix * vec4(p, 1.0); float d = -mv.z, w = max(big * 2.4, d * uPixel * 2.2); vA = a; mv.xy += position.xy * w; vP = p; gl_Position = projectionMatrix * mv; }`,
      `${AIR} varying vec2 vQ; varying float vA, vH; varying vec3 vP; void main() { float r = length(vQ); if (r > 1.0) discard; float d = length(vP - cameraPosition), g = exp(-r * r * 20.0) * 3.0 + exp(-r * r * 4.0) * 0.30 * (1.0 - r); gl_FragColor = vec4(mix(vec3(1.0, 0.58, 0.24), vec3(1.0, 0.84, 0.60), vH) * g * vA * airLeft(uHazeB * 0.5 * d * airShare(cameraPosition.y, vP.y), d), 1.0); }`, ADD, 6);
  }
  // t: seconds since the jars went; near: how much of it falls round himself, 0 to 1; k: all of it
  lay(from, mid, t, near, k, now, pixel) { this.mesh.visible = k > 0.01; if (!this.mesh.visible) return; const u = this.u; u.uFrom.value.copy(from); u.uMid.value.copy(mid); u.uSnow.value.set(t, near, 0, k); u.uClock.value = now % 4000; u.uPixel.value = pixel; }
}
// Lamps that go round in a cloud: up to eight cones of light. put(i, from, way (a unit step), long, wide, bright), then lay(n, now)
export class Cones extends One {
  constructor(far) {
    const N = 8, g = ribbon(1, N); g.setAttribute('aA', new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage));
    super('cones', g, { ...own(far), uGrit: far.uGrit ?? { value: null } },
      `attribute vec4 aA, aB; varying vec2 vQ; varying float vL, vB; varying vec3 vP; void main() { float k = position.y; vL = length(aB.xyz); vec3 p = aA.xyz + aB.xyz * k, eye = normalize(cameraPosition - p); vB = aB.w; vQ = vec2(position.x, k); p += normalize(cross(aB.xyz, eye) + 1e-4) * position.x * aA.w * (0.10 + 0.90 * k); vP = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
      `${AIR} uniform sampler2D uGrit; varying vec2 vQ; varying float vL, vB; varying vec3 vP; void main() { float x = vQ.x, y = vQ.y, d = length(vP - cameraPosition), n = texture2D(uGrit, vec2(x * 0.18, y * vL * 0.0011 - uClock * 0.02)).r; float a = pow(max(1.0 - x * x, 0.0), 1.6) * (1.0 - y) * (1.0 - y) * smoothstep(0.0, 0.01, y) * (0.55 + 0.9 * n) * smoothstep(15.0, 160.0, d) + 1.6 * exp(-y * 60.0) * pow(max(1.0 - x * x, 0.0), 2.0); gl_FragColor = vec4(vec3(0.72, 0.88, 1.08) * a * vB, 1.0); }`, ADD, 5);
  }
  put(i, p, d, long, wide, bright) { const G = this.g.attributes; G.aA.setXYZW(i, p.x, p.y, p.z, wide); G.aB.setXYZW(i, d.x * long, d.y * long, d.z * long, bright); }
  lay(n, now) { this.mesh.visible = n > 0; this.g.instanceCount = n; if (!n) return; this.g.attributes.aA.needsUpdate = this.g.attributes.aB.needsUpdate = true; this.u.uClock.value = now % 4000; }
}
const PUFFS = 132;
export class Halo extends One {
  constructor(far) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.of(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = PUFFS; const A = [], H = [];
    for (let i = 0; i < PUFFS; i++) { const wide = i % 3 === 0, a = i / PUFFS * 6.28319 * 7.0 + 0.4 * rnd(), e = rnd() * 6.283, q = Math.sqrt(rnd()) * (wide ? 0.55 : 1); A.push(a, 725 + 175 * q * Math.cos(e), 135 * q * Math.sin(e), wide ? 250 + 110 * rnd() : 120 + 110 * rnd()); H.push(rnd(), 0.4 + rnd(), Math.sin(e) * q, rnd()); } inst(g, 'aP', A); inst(g, 'aH', H);
    const L = { uSun: far.uSmokeSun ?? v3(), uSky: far.uSmokeSky ?? v3(), uSunTo: far.uFarSun ?? { value: new THREE.Vector3(0.5, 0.5, 0.5) } };
    super('halo', g, { ...own(far), ...L, uMid: v4(), uHalo: v4(0, 1, 0, 0), uGrit: far.uGrit ?? { value: null } },
      `attribute vec4 aP, aH; uniform vec4 uMid, uHalo; uniform float uClock; varying vec2 vQ; varying vec4 vS; varying vec3 vP, vX, vY, vF; void main() { float tear = uHalo.x * (0.65 + 0.7 * aH.x), a = aP.x + uMid.w + uClock * 0.0045, r = aP.y + 900.0 * tear * tear, big = aP.w * (0.92 + 0.10 * sin(uClock * 0.11 * aH.y + aH.w * 40.0)) * (1.0 + 0.9 * tear); vec3 p = uMid.xyz + vec3(sin(a) * r, aP.z * (1.0 - 0.3 * tear) + 420.0 * tear * (aH.w - 0.25) + 9.0 * sin(uClock * 0.09 + aH.x * 30.0), -cos(a) * r);
        vec3 eye = cameraPosition - p; float d = length(eye); vF = eye / d; vX = normalize(cross(vec3(0.0, 1.0, 0.0), vF)); vY = cross(vF, vX); vP = p + (vX * position.x + vY * position.y * 0.82) * big; vQ = position.xy; vS = vec4(aH.w, (1.0 - smoothstep(0.35, 1.0, uHalo.x * (0.8 + 0.4 * aH.x))) * smoothstep(big * 0.35, big * 1.25, d) * uHalo.y, aH.z, aH.x); if (vS.y < 0.004) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
      `${AIR} uniform sampler2D uGrit; uniform vec3 uSun, uSky, uSunTo; uniform vec4 uHalo; varying vec2 vQ; varying vec4 vS; varying vec3 vP, vX, vY, vF; void main() { float r = length(vQ); if (r > 1.0) discard; vec2 u = vQ * 0.21 + vS.x * 9.1; vec4 n = texture2D(uGrit, u + vec2(uClock * 0.0012, 0.0)), m = texture2D(uGrit, u * 2.9 + 0.37), o = texture2D(uGrit, u * 7.7 + 0.11); float body = n.r * 0.56 + m.g * 0.30 + o.r * 0.14, a = smoothstep(0.26, 0.60, body + 0.62 * (1.0 - r) - 0.30) * vS.y * 0.86; if (a < 0.004) discard;
        vec3 N = normalize(vX * vQ.x + vY * vQ.y + vF * sqrt(max(1.0 - r * r, 0.0)) * 0.8 + (vX * (m.r - 0.5) + vY * (m.g - 0.5)) * 1.1), S = normalize(uSunTo); float face = dot(N, S) * 0.5 + 0.5, through = pow(max(dot(-vF, S), 0.0), 6.0) * (1.0 - a), top = 0.5 + 0.5 * N.y; vec3 c = uSun * (0.10 + 0.62 * face * face + 1.1 * through) * (0.72 + 0.4 * body) + uSky * (0.62 + 0.55 * top); float d = length(vP - cameraPosition); c = mix(uHaze, c, airLeft(uHazeB * d * airShare(cameraPosition.y, vP.y), d)); gl_FragColor = vec4(c, a * (1.0 - cloudInFront(d))); }`, MIX, 4);
  }
  lay(mid, turn, tear, thick, now) { this.mesh.visible = thick > 0.01 && tear < 1; if (!this.mesh.visible) return; this.u.uMid.value.set(mid.x, mid.y, mid.z, turn); this.u.uHalo.value.set(tear, thick, 0, 0); this.u.uClock.value = now % 4000; }
}
export class Dome extends One {
  constructor(far) {
    super('dome', new THREE.SphereGeometry(1, 24, 14), { ...own(far), uMid: v4(), uMistIs: v4(), uSunTo: far.uFarSun ?? { value: new THREE.Vector3(0.5, 0.5, 0.5) }, uGrit: far.uGrit ?? { value: null } },
      `uniform vec4 uMid; varying vec3 vP, vD; void main() { vD = position; vP = uMid.xyz + position * uMid.w; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
      `uniform sampler2D uGrit; uniform vec4 uMistIs; uniform vec3 uSunTo; uniform float uClock; varying vec3 vP, vD; void main() { vec3 d = normalize(vD); float n = texture2D(uGrit, vec2(atan(d.x, d.z) * 0.32, d.y * 0.5) + vec2(uClock * 0.002, 0.0)).r, m = texture2D(uGrit, vec2(atan(d.x, d.z) * 0.95, d.y * 1.3) - vec2(uClock * 0.004, 0.0)).g, to = max(dot(d, normalize(uSunTo)), 0.0); vec3 c = uMistIs.rgb * (0.80 + 0.35 * d.y + 0.30 * (n - 0.5) + 0.75 * pow(to, 5.0)); float a = clamp(uMistIs.w * (0.93 + 0.55 * (n * 0.6 + m * 0.4 - 0.5)), 0.0, 1.0); gl_FragColor = vec4(c, a); }`, { ...MIX, side: THREE.BackSide }, 2);
  }
  // mist: a Vector4 (its colour, and how much of what lies outside is gone, 0 to 1)
  lay(eye, mist, k, now, r = 1700) { this.mesh.visible = k > 0.01; if (!this.mesh.visible) return; this.u.uMid.value.set(eye.x, eye.y, eye.z, r); this.u.uMistIs.value.set(mist.x, mist.y, mist.z, k); this.u.uClock.value = now % 4000; }
}
