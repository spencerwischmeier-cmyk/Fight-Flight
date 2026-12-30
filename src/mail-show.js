// What "Junk Mail" shows that no other mission does (src/mission-junkmail.js): a can opens and a thousand white sheets come out of it, turn, flash in the sun, drift with the wind, spread and settle (job.mail); and people as small as they are from up there, who run out of their houses and
// put their arms up (job.crowds). Two draws; nothing is written while he flies but where each cloud began and how long ago. Fetched as the mission begins.
import * as THREE from 'three';
import { game, on, off } from './game.js';
import { FALL } from './mission-junkmail.js';
import { write } from './goodnight-hand.js';
const CLOUDS = 6, SHEETS = 1100, CROWDS = 3, FOLK = 70;
const HEAD = /* glsl */`
precision highp float;
#define FALL9 ${FALL.toFixed(1)}
uniform vec3 uSunDir, uSunHigh, uAmbSky, uHaze; uniform float uSunK, uAmbK, uPx, uNow;
vec3 lit(float s) { return uSunHigh * (uSunK * 0.3183 * s) + uAmbSky * (1.7 * uAmbK); }`;
const PAPER_V = HEAD + /* glsl */`
attribute vec4 aS; attribute float aC; uniform vec4 uMail[${CLOUDS}], uBlow[${CLOUDS}]; uniform float uWide[${CLOUDS}]; varying vec3 vCol; varying float vHaze;
void main() {
  int i = int(aC + 0.5); vec4 M = uMail[i], W = uBlow[i]; float t = M.w; if (t < 0.0) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
  float k = 0.78 + 0.5 * aS.z, ends = (M.y - W.z) / (FALL9 * k), s = min(t, ends), lies = step(ends, t), out1 = 1.0 - exp(-t * 1.7), a = aS.x * 6.2832, r = sqrt(aS.y), grow = 0.20 * out1 + 0.80 * clamp(s / max(ends, 1.0), 0.0, 1.0);
  vec3 c = vec3(M.x + W.x * s, M.y - FALL9 * k * s + (1.0 - lies) * 9.0 * out1 * (aS.w - 0.4), M.z + W.y * s); c.xz += vec2(cos(a), sin(a)) * r * uWide[i] * grow * (1.0 + 0.25 * sin(aS.w * 40.0)); c.y += (aS.w - 0.5) * 26.0 * out1 * (1.0 - lies) * min(1.0, (ends - s) * 0.5); c.y = max(c.y, W.z + 0.35);
  // (each falls the way a sheet of paper does: from side to side, turning over)
  float u = uNow * (2.2 + 2.6 * aS.y) + aS.z * 60.0, flap = 1.0 - lies; c.x += flap * 2.6 * sin(u * 0.9); c.z += flap * 2.6 * cos(u * 0.7 + aS.w * 9.0); vec3 n = normalize(mix(vec3(sin(u) * 0.9, cos(u * 0.83 + aS.x * 7.0), cos(u * 1.17) * 0.8) + 0.001, vec3(0.05, 1.0, 0.0), lies)), x = normalize(cross(n, vec3(0.31, 0.2, 0.93))), y = cross(n, x);
  vec3 d = c - cameraPosition; float far = length(d), size = max(0.55, far * uPx * mix(1.15, 0.80, lies)) * (1.0 - 0.6 * smoothstep(2600.0, 4200.0, far)); vec3 p = c + (x * position.x * 0.72 + y * position.y) * size; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  float f = dot(n, uSunDir), glint = pow(abs(f), 14.0); vec3 view = -d / max(far, 1.0); f = mix(max(f * sign(dot(n, view)), 0.0) + 0.35 * abs(f), max(uSunDir.y, 0.0), lies); vCol = vec3(0.86, 0.85, 0.82) * lit(f) * (1.0 + 1.1 * glint * flap); vHaze = 1.0 - exp(-far * 0.00012);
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
// in the short look at a village: a dozen sheets blow past the lens, and one of them hangs there long enough to be read (uLook: seconds of the look)
const NEAR_V = HEAD + /* glsl */`
attribute vec4 aS; uniform float uLook, uRead; varying vec2 vUv; varying vec3 vCol;
mat3 turn(vec3 a) { vec3 s = sin(a), c = cos(a); return mat3(c.z, s.z, 0.0, -s.z, c.z, 0.0, 0.0, 0.0, 1.0) * mat3(c.y, 0.0, -s.y, 0.0, 1.0, 0.0, s.y, 0.0, c.y) * mat3(1.0, 0.0, 0.0, 0.0, c.x, s.x, 0.0, -s.x, c.x); }
void main() {
  float t = uLook, tx = 1.0 / projectionMatrix[0][0], ty = 1.0 / projectionMatrix[1][1], far = 1.9, size = 0.30, go = max(t - 2.0, 0.0); vec3 c, a;
  if (aS.x < 0.0 && uRead > 0.5) { size = min(0.64 * ty, 0.95 * tx) * far; float up9 = smoothstep(1.5, 0.7, tx / ty); c = vec3(mix(-2.0, 0.46 - 0.40 * up9, 1.0 - exp(-t * 2.6)) + 0.045 * t + go * go * 2.2, 0.10 - 0.05 * t + 0.05 * sin(t * 2.7) + go * go * 0.5, 0.0); a = vec3(0.16 * sin(t * 2.3 + 0.6), 0.9 * exp(-t * 2.4) + 0.16 * sin(t * 1.9) + go * 2.4, -0.10 + 0.07 * sin(t * 1.6) - go * 0.8); }
  else { far = 2.2 + 13.0 * aS.z * aS.z; float x = fract(aS.x + t * (0.22 + 0.25 * aS.y)); c = vec3(x * 2.7 - 1.35, (aS.w * 2.0 - 1.0) * 0.95 - 0.10 * t + 0.10 * sin(t * 3.0 + aS.x * 30.0), 0.0); a = vec3(aS.y * 40.0 + t * (1.6 + 2.6 * aS.w), aS.w * 50.0 + t * (1.2 + 2.0 * aS.x), aS.z * 9.0 + 0.6 * sin(t * 2.0 + aS.y * 9.0)); }
  vec3 at = vec3(c.x * tx * far, c.y * ty * far, -far), q = turn(a) * vec3(position.x * 0.707 * size, position.y * size, 0.10 * size * sin(position.y * 1.5 + position.x + t * 5.0)), n = transpose(mat3(viewMatrix)) * (turn(a) * vec3(0.0, 0.0, 1.0));
  vUv = position.xy * 0.5 + 0.5; float f = dot(n, uSunDir); vCol = lit(0.26 + 0.34 * abs(f)); gl_Position = projectionMatrix * vec4(at + q, 1.0);
}`;
const NEAR_F = /* glsl */`precision highp float; uniform sampler2D uPage; varying vec2 vUv; varying vec3 vCol; void main() { vec3 ink = texture2D(uPage, vUv).rgb; gl_FragColor = vec4((gl_FrontFacing ? ink : vec3(0.80, 0.785, 0.74)) * vCol, 1.0); }`;
// her one page: written by hand and copied a thousand times
function page() {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 512; c.height = 724; g.fillStyle = '#ece7da'; g.fillRect(0, 0, 512, 724); g.strokeStyle = '#0b0f24'; g.lineCap = g.lineJoin = 'round';
  const line = (text, x, y, wide, pen) => { const w = write(text, { lean: 0.26, wide: 1.05, shake: 0.012 }), h = wide / w.a; g.lineWidth = pen; for (const l of w.s) { g.beginPath(); for (let i = 0; i < l.length; i += 2) g.lineTo(x + l[i] * wide, y + (l[i + 1] - 0.62) * h); g.stroke(); } };
  line('This is', 60, 96, 190, 9); line('your money', 60, 196, 385, 9); line('Someone else', 60, 306, 392, 7.5); line('signed it out', 60, 398, 372, 7.5);
  g.lineWidth = 3; for (let k = 0; k < 6; k++) { const y = 468 + k * 27; for (const [a, b] of [[62, 200 + (k * 37) % 70], [330, 446]]) { g.beginPath(); for (let x = a; x < b; x += 5) g.lineTo(x, y + Math.sin(x * 0.55 + k * 2) * 5 * Math.sin(x * 0.13 + k)); g.stroke(); } }
  line('Evensong', 262, 676, 196, 6); return c;
}
export function hang(job) {
  const scene = game.jet?.scene; if (!scene?.add) return null; const card = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.of(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; }, dice = (n, many) => { const s = new Float32Array(n * many * 4), c = new Float32Array(n * many); for (let i = 0; i < n * many; i++) { c[i] = Math.floor(i / many); for (let k = 0; k < 4; k++) s[i * 4 + k] = Math.random(); } return [s, c]; };
  const v4 = n => Array.from({ length: n }, () => new THREE.Vector4(0, 0, 0, -1)), u = { uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunHigh: { value: new THREE.Vector3(1, 1, 1) }, uAmbSky: { value: new THREE.Vector3(0.2, 0.3, 0.4) }, uSunK: { value: 1 }, uAmbK: { value: 1 }, uHaze: { value: new THREE.Vector3(0.5, 0.6, 0.7) }, uPx: { value: 0.0015 }, uNow: { value: 0 }, uMail: { value: v4(CLOUDS) }, uBlow: { value: v4(CLOUDS) }, uWide: { value: new Array(CLOUDS).fill(1) }, uTown: { value: v4(CROWDS) }, uTownIs: { value: Array.from({ length: CROWDS }, () => new THREE.Vector2()) } };
  const make = (name, V, F, n, many) => { const g = card(), [s, c] = dice(n, many); g.setAttribute('aS', new THREE.InstancedBufferAttribute(s, 4)); g.setAttribute('aC', new THREE.InstancedBufferAttribute(c, 1)); g.instanceCount = n * many; const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ name, vertexShader: V, fragmentShader: F, uniforms: u, side: THREE.DoubleSide })); m.name = name; m.frustumCulled = false; m.visible = false; scene.add(m); return m; };
  const paper = make('paper', PAPER_V, PAPER_F, CLOUDS, SHEETS), folk = make('people with their arms up', FOLK_V, FOLK_F, CROWDS, FOLK);
  const sheet = new THREE.CanvasTexture(page()); sheet.colorSpace = THREE.SRGBColorSpace; sheet.anisotropy = 4; u.uPage = { value: sheet }; u.uLook = { value: 0 }; u.uRead = { value: 1 }; const near1 = make('her page, close', NEAR_V, NEAR_F, 1, 15); near1.geometry.attributes.aS.array[0] = -1;
  // the ring stands up from the ground as a low wall of light, over hedges and roofs, so that it's seen from far off
  const N = 56, rg = new THREE.BufferGeometry(), rp = new THREE.BufferAttribute(new Float32Array((N + 1) * 2 * 3), 3), ra = new Float32Array((N + 1) * 2 * 2), ri = []; rp.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i <= N; i++) { ra.set([i / N, 0, i / N, 1], i * 4); if (i < N) ri.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } rg.setAttribute('position', rp); rg.setAttribute('aU', new THREE.BufferAttribute(ra, 2)); rg.setIndex(ri);
  const ru = { uOk: { value: 0 }, uNow: u.uNow }, ring = new THREE.Mesh(rg, new THREE.ShaderMaterial({ name: 'the ring', uniforms: ru, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, vertexShader: 'attribute vec2 aU; varying vec2 vU; void main() { vU = aU; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'precision highp float; uniform float uOk, uNow; varying vec2 vU; void main() { float up = 1.0 - vU.y, dash = 0.55 + 0.45 * smoothstep(0.30, 0.42, abs(fract(vU.x * 28.0 - uNow * 0.45) - 0.5)), a = (0.95 * smoothstep(0.90, 1.0, up) + 0.62 * up * up) * dash; vec3 c = mix(vec3(1.0, 0.80, 0.40), vec3(0.16, 1.0, 0.30), uOk) * 1.25; gl_FragColor = vec4(c * a, a * 0.55); }' })); ring.name = 'the ring'; ring.frustumCulled = false; ring.renderOrder = 5; ring.visible = false; scene.add(ring);
  const each = dt => {
    const film = game.boss?.film; near1.visible = !!film?.glimpse; if (near1.visible) { u.uLook.value = film.t; u.uRead.value = !(job.phase > 0 && job.phase < 6) ? 1 : 0; }          // (to be read the first time and the last)
    { const L = job.land1, t = job.town?.(), on9 = job.ringOn && !!t && L.on; ring.visible = on9; if (on9) { const c = job.world(L.x, L.z, 0), R = (t.wide ?? 180) + 40, a = rp.array, far = Math.hypot(c.x - job.C.player.pos.x, c.z - job.C.player.pos.z), hi = 30 + far * 0.022; for (let i = 0; i <= N; i++) { const w = i / N * 6.28318, x = c.x + Math.cos(w) * R, z = c.z + Math.sin(w) * R, y = i < N ? job.land(x, z) : a[1]; a.set([x, y - 1, z, x, y + hi, z], i * 6); } rp.needsUpdate = true; ru.uOk.value += ((L.ok ? 1 : 0) - ru.uOk.value) * 0.3; } }
    u.uNow.value += dt || 0.016; const U = game.areas?.up?.u, P = job.C.player.pos, near = d => 65536 * Math.round(d / 65536); if (U) { u.uSunDir.value.copy(U.uSunDir.value); for (const k of ['uSunHigh', 'uAmbSky']) { const q = U[k].value; u[k].value.set(q.x ?? q.r, q.y ?? q.g, q.z ?? q.b); } u.uSunK.value = U.uSunK.value; u.uAmbK.value = U.uAmbK.value; u.uHaze.value.copy(u.uAmbSky.value).multiplyScalar(2.6 * u.uAmbK.value); }
    const c1 = game.camera; u.uPx.value = 2 * Math.tan((c1?.fov ?? 60) * Math.PI / 360) / Math.max(300, (globalThis.innerHeight ?? 400) * Math.min(2, globalThis.devicePixelRatio ?? 1));
    let any = 0; for (const c of job.mail) { if (c.t < 0 || any >= CLOUDS || Math.hypot(c.x + near(P.x - c.x) - P.x, c.z + near(P.z - c.z) - P.z) > 5200) continue; const i = any++, a = u.uMail.value[i];      // (only what is near and has begun: the others cost nothing)
      a.set(c.x + near(P.x - c.x), c.y, c.z + near(P.z - c.z), c.t); u.uBlow.value[i].set(c.wx, c.wz, c.gy, c.T); u.uWide.value[i] = c.wide; } paper.visible = any > 0; paper.geometry.instanceCount = any * SHEETS;
    any = 0; for (let i = 0; i < CROWDS; i++) { const c = job.crowds[i], a = u.uTown.value[i]; if (!c || c.t > 60) { a.w = -1; continue; } any = 1; a.set(c.x + near(P.x - c.x), c.y, c.z + near(P.z - c.z), c.t); u.uTownIs.value[i].set(c.r, 0); } folk.visible = any > 0;
  };
  on('tick', each); return { each, gone() { off('tick', each); for (const m of [paper, folk, near1, ring]) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); } sheet.dispose(); } };
}
