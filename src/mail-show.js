// What "Junk Mail" shows that no other mission does (src/mission-junkmail.js): a can opens and a thousand white sheets come out of it, turn, flash in the sun, drift with the wind, spread and settle (job.mail); and people as small as they are from up there, who run out of their houses and
// put their arms up (job.crowds). Two draws; nothing is written while he flies but where each cloud began and how long ago. Fetched as the mission begins.
import * as THREE from 'three';
import { game, on, off } from './game.js';
const CLOUDS = 6, SHEETS = 1100, CROWDS = 3, FOLK = 70;
const HEAD = /* glsl */`
precision highp float; uniform vec3 uSunDir, uSunHigh, uAmbSky, uHaze; uniform float uSunK, uAmbK, uPx, uNow;
vec3 lit(float s) { return uSunHigh * (uSunK * 0.3183 * s) + uAmbSky * (1.7 * uAmbK); }`;
const PAPER_V = HEAD + /* glsl */`
attribute vec4 aS; attribute float aC; uniform vec4 uMail[${CLOUDS}], uBlow[${CLOUDS}]; uniform float uWide[${CLOUDS}]; varying vec3 vCol; varying float vHaze;
void main() {
  int i = int(aC + 0.5); vec4 M = uMail[i], W = uBlow[i]; float t = M.w; if (t < 0.0) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
  float k = 0.78 + 0.5 * aS.z, ends = (M.y - W.z) / (17.0 * k), s = min(t, ends), lies = step(ends, t), out1 = 1.0 - exp(-t * 1.7), a = aS.x * 6.2832, r = sqrt(aS.y), grow = 0.20 * out1 + 0.80 * clamp(s / max(ends, 1.0), 0.0, 1.0);
  vec3 c = vec3(M.x + W.x * s, M.y - 17.0 * k * s + (1.0 - lies) * 9.0 * out1 * (aS.w - 0.4), M.z + W.y * s); c.xz += vec2(cos(a), sin(a)) * r * uWide[i] * grow * (1.0 + 0.25 * sin(aS.w * 40.0)); c.y += (aS.w - 0.5) * 26.0 * out1 * (1.0 - lies) * min(1.0, (ends - s) * 0.5); c.y = max(c.y, W.z + 0.35);
  // (each falls the way a sheet of paper does: from side to side, turning over)
  float u = uNow * (1.6 + 2.6 * aS.y) + aS.z * 60.0, flap = 1.0 - lies; c.x += flap * 2.6 * sin(u * 0.9); c.z += flap * 2.6 * cos(u * 0.7 + aS.w * 9.0); vec3 n = normalize(mix(vec3(sin(u) * 0.9, cos(u * 0.83 + aS.x * 7.0), cos(u * 1.17) * 0.8) + 0.001, vec3(0.05, 1.0, 0.0), lies)), x = normalize(cross(n, vec3(0.31, 0.2, 0.93))), y = cross(n, x);
  vec3 d = c - cameraPosition; float far = length(d), size = max(0.42, far * uPx * mix(0.85, 0.55, lies)) * (1.0 - 0.6 * smoothstep(2600.0, 4200.0, far)); vec3 p = c + (x * position.x * 0.72 + y * position.y) * size; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  float f = dot(n, uSunDir), glint = pow(abs(f), 14.0); vec3 view = -d / max(far, 1.0); f = mix(max(f * sign(dot(n, view)), 0.0) + 0.35 * abs(f), max(uSunDir.y, 0.0), lies); vCol = vec3(0.70, 0.69, 0.66) * lit(f) * (1.0 + 1.1 * glint * flap); vHaze = 1.0 - exp(-far * 0.00012);
}`;
const PAPER_F = /* glsl */`precision highp float; uniform vec3 uHaze; varying vec3 vCol; varying float vHaze; void main() { gl_FragColor = vec4(mix(vCol, uHaze, vHaze), 1.0); }`;
const FOLK_V = HEAD + /* glsl */`
attribute vec4 aS; attribute float aC; uniform vec4 uTown[${CROWDS}]; uniform vec2 uTownIs[${CROWDS}]; varying vec2 vUv; varying vec3 vCoat; varying float vUp, vHaze;
void main() {
  int i = int(aC + 0.5); vec4 T = uTown[i]; float t = T.w; if (t < 0.0) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; } float a = aS.x * 6.2832 + 0.35 * sin(aS.x * 40.0), go = clamp(t - 3.0 * aS.y, 0.0, 7.0) * 5.0, r = uTownIs[i].x * (0.35 + 0.62 * aS.z) + go, h = 1.75;
  vec3 c = vec3(T.x + cos(a) * r, T.y, T.z + sin(a) * r), d = c - cameraPosition; float far = length(d), big = max(1.0, far * uPx * 3.4 / h); vec3 right = normalize(vec3(-d.z, 0.0, d.x) + 1e-5), up = normalize(mix(vec3(0.0, 1.0, 0.0), cross(right, d / far), 0.6)); vUp = smoothstep(0.0, 1.0, t - 3.0 * aS.y - 5.0); float hop = vUp * 0.25 * abs(sin(uNow * 5.0 + aS.w * 20.0));
  vec3 p = c + (right * position.x * 0.62 + up * (position.y * 0.5 + 0.5 + hop)) * h * big; vUv = position.xy; float q = aS.w; vCoat = (q < 0.2 ? vec3(0.30, 0.05, 0.04) : q < 0.4 ? vec3(0.05, 0.09, 0.22) : q < 0.6 ? vec3(0.32, 0.26, 0.16) : q < 0.8 ? vec3(0.05, 0.05, 0.055) : vec3(0.40, 0.38, 0.34)) * lit(0.7); vHaze = 1.0 - exp(-far * 0.00012); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const FOLK_F = /* glsl */`precision highp float; uniform vec3 uHaze; varying vec2 vUv; varying vec3 vCoat; varying float vUp, vHaze;
float bar(vec2 p, vec2 a, vec2 b, float r) { vec2 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0.0, 1.0)) - r; }
void main() { vec2 p = vec2(abs(vUv.x), vUv.y); float body = bar(p, vec2(0.0, 0.12), vec2(0.0, -0.18), 0.21), head = length(p - vec2(0.0, 0.52)) - 0.14, leg = bar(p, vec2(0.10, -0.25), vec2(0.16, -0.95), 0.09), arm = bar(p, vec2(0.18, 0.26), mix(vec2(0.42, -0.18), vec2(0.50, 0.92), vUp), 0.075), m = min(min(body, head), min(leg, arm)); if (m > 0.0) discard; vec3 c = head < 0.0 ? vCoat * 0.3 + vec3(0.16, 0.10, 0.07) : vCoat; gl_FragColor = vec4(mix(c, uHaze, vHaze), 1.0); }`;
export function hang(job) {
  const scene = game.jet?.scene; if (!scene?.add) return null; const card = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.of(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; }, dice = (n, many) => { const s = new Float32Array(n * many * 4), c = new Float32Array(n * many); for (let i = 0; i < n * many; i++) { c[i] = Math.floor(i / many); for (let k = 0; k < 4; k++) s[i * 4 + k] = Math.random(); } return [s, c]; };
  const v4 = n => Array.from({ length: n }, () => new THREE.Vector4(0, 0, 0, -1)), u = { uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunHigh: { value: new THREE.Vector3(1, 1, 1) }, uAmbSky: { value: new THREE.Vector3(0.2, 0.3, 0.4) }, uSunK: { value: 1 }, uAmbK: { value: 1 }, uHaze: { value: new THREE.Vector3(0.5, 0.6, 0.7) }, uPx: { value: 0.0015 }, uNow: { value: 0 }, uMail: { value: v4(CLOUDS) }, uBlow: { value: v4(CLOUDS) }, uWide: { value: new Array(CLOUDS).fill(1) }, uTown: { value: v4(CROWDS) }, uTownIs: { value: Array.from({ length: CROWDS }, () => new THREE.Vector2()) } };
  const make = (name, V, F, n, many) => { const g = card(), [s, c] = dice(n, many); g.setAttribute('aS', new THREE.InstancedBufferAttribute(s, 4)); g.setAttribute('aC', new THREE.InstancedBufferAttribute(c, 1)); g.instanceCount = n * many; const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ name, vertexShader: V, fragmentShader: F, uniforms: u, side: THREE.DoubleSide })); m.name = name; m.frustumCulled = false; m.visible = false; scene.add(m); return m; };
  const paper = make('paper', PAPER_V, PAPER_F, CLOUDS, SHEETS), folk = make('people with their arms up', FOLK_V, FOLK_F, CROWDS, FOLK);
  const each = dt => {
    u.uNow.value += dt || 0.016; const U = game.areas?.up?.u, P = job.C.player.pos, near = d => 65536 * Math.round(d / 65536); if (U) { u.uSunDir.value.copy(U.uSunDir.value); for (const k of ['uSunHigh', 'uAmbSky']) { const q = U[k].value; u[k].value.set(q.x ?? q.r, q.y ?? q.g, q.z ?? q.b); } u.uSunK.value = U.uSunK.value; u.uAmbK.value = U.uAmbK.value; u.uHaze.value.copy(u.uAmbSky.value).multiplyScalar(2.6 * u.uAmbK.value); }
    const c1 = game.camera; u.uPx.value = 2 * Math.tan((c1?.fov ?? 60) * Math.PI / 360) / Math.max(300, (globalThis.innerHeight ?? 400) * Math.min(2, globalThis.devicePixelRatio ?? 1));
    let any = false; for (let i = 0; i < CLOUDS; i++) { const c = job.mail[i], a = u.uMail.value[i]; if (!c || c.t < 0) { a.w = -1; continue; } any = true; a.set(c.x + near(P.x - c.x), c.y, c.z + near(P.z - c.z), c.t); u.uBlow.value[i].set(c.wx, c.wz, c.gy, c.T); u.uWide.value[i] = c.wide; } paper.visible = any;
    any = false; for (let i = 0; i < CROWDS; i++) { const c = job.crowds[i], a = u.uTown.value[i]; if (!c || c.t > 60) { a.w = -1; continue; } any = true; a.set(c.x + near(P.x - c.x), c.y, c.z + near(P.z - c.z), c.t); u.uTownIs.value[i].set(c.r, 0); } folk.visible = any;
  };
  on('tick', each); return { each, gone() { off('tick', each); for (const m of [paper, folk]) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); } } };
}
