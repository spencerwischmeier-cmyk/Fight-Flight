// What is seen of "Wake-Up Call" (src/mission-wakeupcall.js): eight searchlights over the slates, the shell of mist and the ring that jumps off his aircraft as he rings a bell, the pigeons that go up, and on the display the tuning mark: two bars that fill,
// how close and how fast; both full at once, and she rings. Three draws, and only while they are needed. Fetched with the mission. (The ring that runs over the roofs and the windows behind it are the town's own: src/areas/charter-city-look.js.)
import * as THREE from 'three';
import { game, on } from './game.js';
import { MID } from './areas/heights.js';
const HEAD = /* glsl */`precision highp float; uniform vec3 uEye; `;
const PUT = 'gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * vec3(P.x - uEye.x, P.y - cameraPosition.y, P.z - uEye.z), 1.0);';
// ---- the beams: x round it, y along it (0 to 1)
export const BEAM_V = /* glsl */`${HEAD} attribute float aI; uniform vec4 uFoot[8]; uniform vec4 uWay[8]; varying vec2 vU; varying float vK; varying vec3 vN9, vD9;
void main() { int i = int(aI + 0.5); vec4 f = uFoot[i], w = uWay[i]; vec3 d = w.xyz, a = normalize(cross(d, vec3(0.0, 1.0, 0.0))), b = cross(a, d); float l = position.y * 2700.0, r = 2.6 + l * 0.050; vec3 o = a * position.x + b * position.z, P = f.xyz + d * l + o * r; vU = vec2(position.y, 0.0); vK = w.w; vN9 = o; vD9 = vec3(P.x - uEye.x, P.y - cameraPosition.y, P.z - uEye.z); ${PUT} }`;
export const BEAM_F = /* glsl */`precision highp float; varying vec2 vU; varying float vK; varying vec3 vN9, vD9; void main() { float e = abs(dot(normalize(vN9), normalize(vD9))), a = pow(e, 2.2) * (0.60 * exp(-vU.x * 5.0) + 0.20 * (1.0 - vU.x)) * smoothstep(1.0, 0.75, vU.x) * smoothstep(8.0, 60.0, length(vD9)); gl_FragColor = vec4(vec3(0.72, 0.84, 1.0) * a * vK, 1.0); }`;
// ---- the shell and the ring: position.x round it, y: 0 the ring's inner edge to 1 its outer one; z: 0 ring, 1 shell of mist
export const RING_V = /* glsl */`${HEAD} uniform vec3 uAt, uDir; uniform float uAge; varying vec3 vU;
void main() { vec3 a = normalize(cross(uDir, vec3(0.0, 1.0, 0.001))), b = cross(a, uDir); float q = position.x * 6.2831853, t = uAge; vec3 o = a * cos(q) + b * sin(q), P; if (position.z < 0.5) { float r = 14.0 + 330.0 * t; P = uAt + o * (r + (position.y - 0.5) * (10.0 + 46.0 * t)) - uDir * (20.0 * position.y + 60.0 * t); } else { float k = position.y; P = uAt - uDir * (4.0 + 26.0 * k + 90.0 * t) + o * (3.0 + (13.0 + 26.0 * t) * sqrt(k)); } vU = vec3(position.xy, position.z); ${PUT} }`;
export const RING_F = /* glsl */`precision highp float; uniform float uAge; varying vec3 vU; float H(float x) { return fract(sin(x * 91.7) * 4373.1); } void main() { float n = 0.6 + 0.4 * sin(vU.x * 63.0) * sin(vU.x * 171.0 + 2.0), a; if (vU.z < 0.5) a = sin(3.14159 * vU.y) * smoothstep(1.7, 0.1, uAge) * 0.42 * n; else a = smoothstep(0.0, 0.15, vU.y) * (1.0 - vU.y) * 1.25 * smoothstep(0.75, 0.05, uAge) * n; gl_FragColor = vec4(vec3(0.80, 0.88, 1.0) * 0.75, a); }`;
// ---- pigeons: aBird: which way, how fast, its own clock
export const BIRD_V = /* glsl */`${HEAD} attribute vec4 aBird; uniform vec3 uFrom; uniform float uSince, uWide; varying float vS;
void main() { float t = max(uSince - 0.5 * aBird.w, 0.0), a = aBird.x * 6.2831853 + t * (0.25 + 0.3 * aBird.z) * (aBird.y > 0.5 ? 1.0 : -1.0), r = uWide * (0.15 + aBird.z) + (16.0 + 20.0 * aBird.y) * t; vec3 c = uFrom + vec3(cos(a) * r, 16.0 * (1.0 - exp(-t * 0.8)) * (0.4 + 1.6 * aBird.w) + 2.0 * sin(t * 3.0 + aBird.w * 20.0), sin(a) * r), f = normalize(vec3(-sin(a) + 0.7 * cos(a), 0.12, cos(a) + 0.7 * sin(a))), s = normalize(cross(f, vec3(0.0, 1.0, 0.0))); float flap = sin(t * (24.0 + 9.0 * aBird.z) + aBird.x * 40.0); vec3 P = c + (s * position.x + f * position.z + vec3(0.0, abs(position.x) * flap * 0.8, 0.0)) * 0.95; vS = 0.5 + 0.5 * flap; ${PUT} if (t <= 0.0) gl_Position = vec4(0.0, 0.0, 2.0, 1.0); }`;
export const BIRD_F = /* glsl */`precision highp float; uniform vec3 uInk; varying float vS; void main() { gl_FragColor = vec4(uInk * (0.7 + 0.6 * vS), 1.0); }`;
export const SHADERS = [['searchlights', BEAM_V, BEAM_F], ['the ring', RING_V, RING_F], ['pigeons', BIRD_V, BIRD_F]];

const v3 = () => ({ value: new THREE.Vector3() });
let now1 = null;
export function wakeup(job) {
  const up = game.areas?.up; if (!up?.group || !up.kit?.land?.u) return null; const uEye = up.kit.land.u.uEye, own = [], add = (g, m, name, order) => { const o = new THREE.Mesh(g, m); o.name = name; o.frustumCulled = false; o.matrixAutoUpdate = false; o.renderOrder = order; o.visible = false; up.group.add(o); own.push(o); return o; };
  const buf = (g, n, a, k) => g.setAttribute(n, new THREE.BufferAttribute(Float32Array.from(a), k));
  const beams = (() => { const g = new THREE.BufferGeometry(), p = [], w = [], ix = [], N = 14; for (let i = 0; i < 8; i++) for (let k = 0; k <= 5; k++) for (let j = 0; j < N; j++) { const a = j / N * 2 * Math.PI; if (k && true) { const o = p.length / 3, n = (j + 1) % N; void n; void o; } p.push(Math.cos(a), (k / 5) ** 1.6, Math.sin(a)); w.push(i); } for (let i = 0; i < 8; i++) for (let k = 0; k < 5; k++) for (let j = 0; j < N; j++) { const o = i * 6 * N + k * N, a = o + j, b = o + (j + 1) % N; ix.push(a, b, b + N, a, b + N, a + N); } buf(g, 'position', p, 3); buf(g, 'aI', w, 1); g.setIndex(ix); const u = { uEye, uFoot: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, uWay: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 1, 0, 0)) } }; const m = add(g, new THREE.ShaderMaterial({ name: 'searchlights', vertexShader: BEAM_V, fragmentShader: BEAM_F, uniforms: u, transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending }), 'searchlights', 20); m.u = u; return m; })();
  const ring = (() => { const g = new THREE.BufferGeometry(), p = [], ix = [], N = 48; for (const z of [0, 1]) for (let k = 0; k <= 4; k++) for (let j = 0; j <= N; j++) p.push(j / N, k / 4, z); for (const z of [0, 1]) for (let k = 0; k < 4; k++) for (let j = 0; j < N; j++) { const o = z * 5 * (N + 1) + k * (N + 1) + j; ix.push(o, o + 1, o + N + 2, o, o + N + 2, o + N + 1); } buf(g, 'position', p, 3); g.setIndex(ix); const u = { uEye, uAt: v3(), uDir: v3(), uAge: { value: 9 } }; const m = add(g, new THREE.ShaderMaterial({ name: 'the ring', vertexShader: RING_V, fragmentShader: RING_F, uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide }), 'the ring', 21); m.u = u; return m; })();
  const birds = (() => { const g = new THREE.InstancedBufferGeometry(), N = 110, a = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) a[i] = Math.random(); buf(g, 'position', [0, 0, 0.55, 0, 0, -0.45, 1, 0, 0, 0, 0, -0.45, 0, 0, 0.55, -1, 0, 0], 3); g.setAttribute('aBird', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = N; const u = { uEye, uFrom: v3(), uSince: { value: 99 }, uWide: { value: 12 }, uInk: { value: new THREE.Color(0.10, 0.11, 0.14) } }; const m = add(g, new THREE.ShaderMaterial({ name: 'pigeons', vertexShader: BIRD_V, fragmentShader: BIRD_F, uniforms: u, side: THREE.DoubleSide }), 'pigeons', 0); m.u = u; return m; })();
  const each = (camera, time, dt) => {
    let any = 0; job.lights.forEach((L, i) => { const f = beams.u.uFoot.value[i], w = beams.u.uWay.value[i], c = Math.cos(L.e), k = L.on ? (job.end ? Math.max(0, 1 - job.end / 6) : 1) : 0; L.k = (L.k ?? 0) + (k - (L.k ?? 0)) * Math.min(1, dt * 1.5); f.set(L.x, L.y, L.z, 0); w.set(Math.cos(L.a) * c, Math.sin(L.e), Math.sin(L.a) * c, L.k * (0.30 + 0.25 * L.has)); any = Math.max(any, L.k); }); beams.visible = any > 0.02;
    const r = ring.u.uAge; if (r.value < 2) r.value += dt; ring.visible = r.value < 1.7; const s = birds.u.uSince; if (s.value < 14) s.value += dt; birds.visible = s.value < 13;
  };
  up.kit.each(each); let over = false;
  const it = {
    job, mark: 0, flash: 0,
    rang(k, P) { ring.u.uAt.value.set(P.pos.x - MID, P.pos.y, P.pos.z - MID); ring.u.uDir.value.copy(P.vel).normalize(); ring.u.uAge.value = 0; const b = up.kit.scenery.charter?.bellOf?.(k); if (b) { birds.u.uFrom.value.set(b.x, b.y - 4, b.z); birds.u.uWide.value = 14; birds.u.uSince.value = 0; } it.flash = 1; game.shake?.(0.5); game.haptics?.pulse?.(0.9, 0.6, 420); },
    all() { birds.u.uFrom.value.set(8700, 105, 1500); birds.u.uWide.value = 150; birds.u.uSince.value = 0; },
    release() { if (over) return; over = true; if (now1 === it) now1 = null; const E = up.kit.every, i = E.indexOf(each); if (i >= 0) E.splice(i, 1); for (const m of own) { m.parent?.remove(m); m.geometry.dispose(); m.material.dispose(); } },
  };
  now1 = it; return it;
}
// ---- the tuning mark: two bars beside each other over the wings, how close and how fast; the line across them is where she rings
const FONT = "600 11px 'Saira', system-ui, sans-serif", INK = 'rgba(246,236,218,0.92)', EDGE = 'rgba(8,10,14,0.50)', AMBER = '#ffc766', GREEN = '#8fe0b0';
let shown = 0, then = 0;
export const spot = (w, h) => (h > w ? { x: w * 0.5, y: h * 0.27, r: 62 } : { x: w * 0.5 + Math.min(210, w * 0.245), y: h * 0.46, r: Math.min(58, h * 0.16) });
on('hud', (hud, camera, now = 0) => {
  const dt = Math.min(0.1, Math.max(0, now - then)), g = hud?.g, J = now1?.job; then = now; const want = J && !J.end && !game.combat?.player.dead && J.d < 3600 && !hud.mapUp ? 1 : 0; shown += (want - shown) * Math.min(1, dt * 5); if (now1) now1.flash = Math.max(0, now1.flash - dt * 0.9); if (!g || shown < 0.03 || !J) return;
  const q = spot(hud.w, hud.h), full = q.r * 2, line = 0.80, close = Math.min(1, J.near * (J.near >= 1 ? 1 : line)), fast = Math.min(1, J.fast * line), okC = J.near >= 1, okF = J.fast >= 1; g.save(); g.globalAlpha = shown; g.font = FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const [i, k, ok, word] of [[-1, okC ? Math.max(line, close) : close, okC, 'CLOSE'], [1, fast, okF, 'FAST']]) { const x = q.x + i * 25, y = q.y + q.r; g.fillStyle = EDGE; g.fillRect(x - 7, y - full, 14, full); g.fillStyle = ok ? GREEN : AMBER; g.fillRect(x - 5, y - full * k, 10, full * k); g.fillStyle = EDGE; const l = g.measureText(word).width; g.fillRect(x - l / 2 - 3, y + 5, l + 6, 15); g.fillStyle = ok ? GREEN : INK; g.fillText(word, x, y + 13); }
  g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(q.x - 36, q.y + q.r - full * line); g.lineTo(q.x + 36, q.y + q.r - full * line); g.stroke(); if (now1.flash > 0) { g.globalAlpha = shown * now1.flash; g.strokeStyle = GREEN; g.lineWidth = 3; g.beginPath(); g.arc(q.x, q.y + q.r - full * line, 16 + 60 * (1 - now1.flash), 0, 6.2832); g.stroke(); }
  g.restore();
});
on('end', () => { shown = 0; });
