// How the climbers of mission 62 look (src/mission-windowcleaners.js; TOWERS): iron, as big as a bus, eight legs that really walk: a foot stands still on the glass while the body goes by it, then swings over to its next hold; hip, knee and foot are worked out
// by the chip from how far it has climbed. All of them, and the one of sixty metres on the Spire, are one shape and one draw; the stars their feet leave in the panes are a second.   climbers(job): fetched with the mission, `gone()` with it.
import * as THREE from 'three';
import { game } from './game.js';
import { LIT } from './delta-air.js';
import { SHADE_GLSL } from './areas/city-shade.js';
import { SPIRE } from './areas/city-houses.js';
const MOST = 13, BIG = 5.2;      // (sizes: 1 is twelve metres long)
// x: to its right, y: the way it climbs, z: out of the wall. aBit: which part (leg 0 to 7, or -1), which piece of the leg (0 thigh, 1 shin), how far along it (0, 1), what it is made of (0 iron, 1 stripes, 2 an eye, 3 the needle, 4 a joint, 5 a leg)
function shape() {
  const P = [], N = [], B = [], I = [], quad = (p, n, bits) => { const o = P.length / 3; p.forEach((q, i) => { P.push(...q); N.push(...(Array.isArray(n[0]) ? n[i] : n)); B.push(...(Array.isArray(bits[0]) ? bits[i] : bits)); }); I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  const box = (x, y, z, w, h, d, kind, { tw = 1, th = 1 } = {}) => { const X = w / 2, Y = h / 2, D = d / 2, b = [-1, 0, 0, kind], c = (sx, sy, sz) => [x + sx * X * (sz > 0 ? tw : 1), y + sy * Y * (sz > 0 ? th : 1), z + sz * D]; quad([c(-1, -1, 1), c(1, -1, 1), c(1, 1, 1), c(-1, 1, 1)], [0, 0, 1], b); quad([c(1, -1, 1), c(1, -1, -1), c(1, 1, -1), c(1, 1, 1)], [1, 0, 0.3], b); quad([c(-1, -1, -1), c(-1, -1, 1), c(-1, 1, 1), c(-1, 1, -1)], [-1, 0, 0.3], b); quad([c(-1, 1, 1), c(1, 1, 1), c(1, 1, -1), c(-1, 1, -1)], [0, 1, 0.3], b); quad([c(-1, -1, -1), c(1, -1, -1), c(1, -1, 1), c(-1, -1, 1)], [0, -1, 0.3], b); };
  const drum = (x, y, z, r, h, kind, n = 9, r2 = r) => { for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, p = (t, R, yy) => [x + Math.cos(t) * R, yy, z + Math.sin(t) * R], q = t => [Math.cos(t), 0, Math.sin(t)]; quad([p(b, r, y), p(a, r, y), p(a, r2, y + h), p(b, r2, y + h)], [q(b), q(a), q(a), q(b)], [-1, 0, 0, kind]); quad([p(b, r2, y + h), p(a, r2, y + h), [x, y + h, z], [x, y + h, z]], [0, 1, 0], [-1, 0, 0, kind]); } };
  box(0, -0.4, 2.7, 4.4, 8.6, 2.4, 0, { tw: 0.72, th: 0.86 }); box(0, 4.6, 2.5, 3.2, 2.6, 1.9, 0, { tw: 0.7, th: 0.7 }); box(0, -0.4, 4.05, 2.4, 6.4, 0.7, 1, { tw: 0.8, th: 0.9 }); box(0, -5.2, 2.6, 3.0, 1.8, 1.6, 0, { tw: 0.8, th: 0.7 }); box(0, 2.5, 4.2, 1.6, 1.2, 1.0, 0); drum(-1.5, -4.2, 4.0, 0.62, 4.2, 0); drum(1.5, -4.2, 4.0, 0.62, 4.2, 0);
  for (const s of [-1, 1]) { box(s * 0.95, 5.75, 2.9, 0.62, 0.42, 0.5, 2); box(s * 0.62, -6.05, 2.7, 0.5, 0.3, 0.6, 2); for (let r = 0; r < 4; r++) box(s * 2.25, 3.6 - r * 2.4, 2.6, 1.0, 1.15, 1.25, r === 0 || r === 3 ? 4 : 0, { tw: 0.8, th: 0.8 }); }
  drum(0, -5.6, 5.3, 0.30, 9.5, 3, 6); drum(0, 3.9, 5.3, 0.30, 5.4, 3, 6, 0.03); box(0, -2, 4.8, 0.9, 0.5, 1.2, 0); box(0, 1.6, 4.8, 0.9, 0.5, 1.2, 0);
  for (let l = 0; l < 8; l++) for (let s = 0; s < 3; s++) { const w = [[0.50, 0.38], [0.36, 0.15], [0.30, 0.02]][s]; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4, b = a + Math.PI / 2, m = (a + b) / 2, c = (t, r) => [Math.cos(t) * r * 1.35, Math.sin(t) * r * 1.35, 0], n = [Math.cos(m), Math.sin(m), 0]; quad([c(a, w[0]), c(b, w[0]), c(b, w[1]), c(a, w[1])], n, [[l, s, 0, 5], [l, s, 0, 5], [l, s, 1, 5], [l, s, 1, 5]]); } }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(N), 3)); g.setAttribute('aBit', new THREE.BufferAttribute(Float32Array.from(B), 4)); g.setIndex(I); return g;
}
const VERT = /* glsl */`
precision highp float; precision highp int; attribute vec4 aBit, aAt, aHow, aWay; uniform vec3 uEye; varying vec3 vP, vN, vFrom, vOwn; varying vec2 vKind; varying float vHurt;
// aAt: where its middle is on the wall (metres from the country's middle), its size; aHow: metres climbed (of its own), dead (0 to 1), one over the wall's radius (0: flat), which joints are gone (bits); aWay: out of the wall (x, z), over the edge (0 on the wall, 1 lying on the roof), -
const float L1 = 4.7;
void main() {
  float dead = aHow.y, size = aAt.w; vec3 p = position, n = normal; vKind = vec2(aBit.w, 0.0); vHurt = dead; int gone = int(aHow.w + 0.5);
  if (aBit.x > -0.5) {
    int l = int(aBit.x + 0.5), r = l % 4; float side = l < 4 ? -1.0 : 1.0, row = float(r); int joint = (side > 0.0 ? 1 : 0) + (r > 1 ? 2 : 0); bool off = (gone & (1 << joint)) != 0;
    vec3 hip = vec3(side * 2.1, 3.6 - row * 2.4, 2.5), rest = vec3(side * (6.5 + 0.8 * sin(row * 2.1 + 0.6)), (3.6 - row * 2.4) * 1.75, 0.0), foot = rest;
    float u = fract(aHow.x / 4.84 + row * 0.5 + (side > 0.0 ? 0.5 : 0.0) + row * 0.07), s = clamp((u - 0.62) / 0.38, 0.0, 1.0); foot.y += u < 0.62 ? mix(1.5, -1.5, u / 0.62) : mix(-1.5, 1.5, s * s * (3.0 - 2.0 * s)); foot.z += sin(3.14159 * s) * 1.8;
    if (l != 0 && l != 5 && l != 2) foot = mix(foot, vec3(side * (2.0 + 0.3 * row), hip.y * 0.9 - 0.8, 6.4), dead); if (off) foot = hip + vec3(side * 1.6 + 0.5 * sin(aHow.x * 1.3 + row), -5.6, 1.4 + 0.5 * cos(aHow.x * 1.7 + row * 2.0));
    vec3 d = foot - hip; float len = min(length(d), 2.0 * L1 * 0.985); d = normalize(d); foot = hip + d * len; vec3 out1 = normalize(vec3(side * 0.45, 0.0, 1.0) - d * dot(vec3(side * 0.45, 0.0, 1.0), d)); vec3 knee = hip + d * len * 0.5 + out1 * sqrt(max(L1 * L1 - 0.25 * len * len, 0.05));
    vec3 a = aBit.y < 0.5 ? hip : aBit.y < 1.5 ? knee : foot + vec3(0.0, 0.0, 0.9), b = aBit.y < 0.5 ? knee : aBit.y < 1.5 ? foot : foot - vec3(0.0, 0.0, 0.25), w = normalize(b - a), x = normalize(cross(w, vec3(0.13, 1.0, 0.07))), y = cross(w, x);
    p = mix(a, b, aBit.z) + x * position.x + y * position.y; n = x * normal.x + y * normal.y; vKind.y = aBit.y + aBit.z;
  } else if (aBit.w > 3.5 && aBit.w < 4.5) { int joint = (position.x > 0.0 ? 1 : 0) + (position.y < 0.0 ? 2 : 0); if ((gone & (1 << joint)) != 0) vKind.x = 6.0; }
  vOwn = p; if (dead > 0.0) { float c = cos(dead * 0.42), s = sin(dead * 0.42); p.xy = vec2(p.x * c - p.y * s, p.x * s + p.y * c); n.xy = vec2(n.x * c - n.y * s, n.x * s + n.y * c); p.y -= dead * 1.1; }
  p *= size; p.z -= p.x * p.x * 0.5 * aHow.z;
  if (aWay.z > 0.0) { float a1 = aWay.z * 1.5708, c = cos(a1), s = sin(a1); p.yz = vec2(p.y * c + p.z * s, p.z * c - p.y * s); n.yz = vec2(n.y * c + n.z * s, n.z * c - n.y * s); }
  vec3 out3 = vec3(aWay.x, 0.0, aWay.y), right = vec3(aWay.y, 0.0, -aWay.x); vP = aAt.xyz + right * p.x + vec3(0.0, p.y, 0.0) + out3 * p.z; vN = right * n.x + vec3(0.0, n.y, 0.0) + out3 * n.z; vFrom = vec3(vP.x - uEye.x, vP.y - cameraPosition.y, vP.z - uEye.z); gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * vFrom, 1.0);
}`;
const FRAG = /* glsl */`
precision highp float; precision highp int; uniform sampler2D uNoise; varying vec3 vP, vN, vFrom, vOwn; varying vec2 vKind; varying float vHurt;
${LIT}${SHADE_GLSL}
void main() {
  float dist = length(vFrom), k = floor(vKind.x + 0.5); vec3 rd = vFrom / dist, N = normalize(vN); if (dot(N, rd) > 0.0) N = -N; float rust = texture2D(uNoise, vOwn.xy * 0.11 + vOwn.z * 0.07).r, fine = texture2D(uNoise, vOwn.yz * 0.43 + vOwn.x * 0.31).g;
  vec3 alb = mix(vec3(0.050, 0.052, 0.057), vec3(0.150, 0.070, 0.036), smoothstep(0.50, 0.66, 0.65 * rust + 0.35 * fine)) * (0.70 + 0.6 * fine), glow = vec3(0.0); float gloss = 0.35;
  if (k == 1.0) alb = mix(alb, vec3(0.52, 0.30, 0.025) * (0.55 + 0.6 * fine), step(0.5, fract((vOwn.x + vOwn.y) * 0.62)) * 0.9); else if (k == 2.0) { glow = vec3(1.0, 0.10, 0.04) * (1.0 - vHurt) * (2.2 + 0.8 * sin(uTime * 5.0)); alb = vec3(0.05, 0.01, 0.01); }
  else if (k == 3.0) { alb = vec3(0.030, 0.031, 0.036); gloss = 0.8; glow = vec3(1.0, 0.14, 0.05) * (1.0 - vHurt) * smoothstep(6.5, 9.0, vOwn.y) * 1.3; } else if (k == 4.0) { alb = vec3(0.32, 0.12, 0.025); glow = vec3(1.0, 0.34, 0.06) * (1.0 - vHurt) * (0.30 + 0.25 * sin(uTime * 3.0 + vOwn.y)); } else if (k == 6.0) { alb = vec3(0.012); glow = vec3(1.0, 0.30, 0.06) * 0.5 * smoothstep(0.55, 0.75, fine); }
  else if (k == 5.0) { alb = mix(alb, vec3(0.34, 0.345, 0.35), 0.55 * smoothstep(1.5, 2.0, vKind.y)); gloss = 0.55; }
  if (k == 0.0) alb *= 1.0 - 0.5 * step(0.93, fract(vOwn.y * 0.55)) - 0.4 * step(0.94, fract(vOwn.x * 0.8 + 0.5));      // (plates)
  vec2 sh = cityShade(vP.xz, vP.y, N.xz); vec3 sunW = mix(uSunLow, vec3(dot(uSunLow, vec3(0.30, 0.60, 0.10))), 0.3) * uSunK, amb = mix(uAmbSky, vec3(dot(uAmbSky, vec3(0.25, 0.60, 0.15))), 0.5) * uAmbK * (1.3 + 0.9 * max(N.y, 0.0)) * sh.y + skyLow(N.xz + 1e-4, 0.2) * 0.45; vec3 r = reflect(rd, N);
  vec3 col = alb * (sunW * max(dot(N, uSunDir), 0.0) * sh.x * 0.3183 + amb); float f = gloss * (0.05 + 0.6 * pow(1.0 - max(-dot(N, rd), 0.0), 4.0)); col = mix(col, skyLow(r.xz, asin(clamp(r.y, 0.02, 1.0))), f) + sunW * sh.x * gloss * 0.10 * pow(max(dot(r, uSunDir), 0.0), 40.0); col += glow;
  vec3 air = airColor(skyLow(rd.xz, 0.004), uAmbSky, dist, uSunDir.y); col = mix(air, col, airLeft(uHazeB * dist * airShare(cameraPosition.y, vP.y), thinAir(dist, cameraPosition.y))); gl_FragColor = vec4(col, 1.0);
}`;
// where its feet have been: a star in the pane under each hold, scratches between them
const TRAIL_V = /* glsl */`
precision highp float; attribute vec4 aAt, aWay, aHow; uniform vec3 uEye; varying vec2 vUv; varying vec3 vFrom; varying float vSize;
void main() { float size = aAt.w; vec3 out3 = vec3(aWay.x, 0.0, aWay.y), right = vec3(aWay.y, 0.0, -aWay.x); float x = position.x * 8.4 * size, y = mix(aWay.w, aAt.y, position.y); vUv = vec2(x / size, (y - aWay.w) / size); vSize = size; vec3 P = vec3(aAt.x, y, aAt.z) + right * x + out3 * (0.3 - x * x * 0.5 * aHow.z); vFrom = vec3(P.x - uEye.x, P.y - cameraPosition.y, P.z - uEye.z) ; vFrom *= 0.9985; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * vFrom, 1.0); }`;
const TRAIL_F = /* glsl */`
precision highp float; varying vec2 vUv; varying vec3 vFrom; varying float vSize; uniform sampler2D uNoise;
${LIT}
float h1(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  float px = max(fwidth(vUv.x), fwidth(vUv.y)), a = 0.0; vec2 g = vec2(4.3, 3.03), c = floor(vUv / g + 0.5); float near1 = 1.0 - smoothstep(0.12, 0.7, px);
  for (int i = -1; i <= 1; i++) { vec2 k = c + vec2(0.0, float(i)); if (abs(k.x) < 0.5) continue; float r0 = h1(k), r1 = h1(k + 7.0); vec2 q = vUv - (k * g + (vec2(r0, r1) - 0.5) * vec2(1.6, 1.4)); float r = length(q), t = atan(q.y, q.x), n1 = 5.0 + floor(4.0 * r1), a1 = t * n1 / 6.2832 + r0 + 0.16 * sin(t * 3.0 + r0 * 30.0) + 0.05 * sin(r * 9.0 + r1 * 17.0), s = abs(fract(a1) - 0.5) / n1 * 6.2832 * r, ring = abs(fract(r * 1.5 + r1 + 0.1 * sin(t * 5.0)) - 0.5) / 1.5; float far1 = 1.2 + 1.3 * r1; a = max(a, max(1.0 - smoothstep(0.0, 0.045 + px, s), 0.6 * (1.0 - smoothstep(0.0, 0.03 + px, ring))) * smoothstep(far1, 0.2, r) * near1); a = max(a, 0.32 * smoothstep(far1 * 0.9, 0.1, r)); }
  float scr = texture2D(uNoise, vec2(vUv.x * 0.55, vUv.y * 0.021)).r; a = max(a, 0.45 * smoothstep(0.62, 0.74, scr) * smoothstep(8.0, 5.0, abs(vUv.x)) * smoothstep(0.8, 2.0, abs(vUv.x))); a *= smoothstep(0.0, 2.0, vUv.y); if (a < 0.02) discard;
  float dist = length(vFrom); vec3 light = uAmbSky * uAmbK * 1.6 + uSunLow * uSunK * 0.10 * max(uSunDir.y, 0.0); vec3 rd = vFrom / dist, air = airColor(skyLow(rd.xz, 0.004), uAmbSky, dist, uSunDir.y); gl_FragColor = vec4(mix(air, vec3(0.78, 0.83, 0.86) * light, airLeft(uHazeB * dist, dist)), a * 0.85);
}`;
export const SHADERS = [['climbers', VERT, FRAG], ['their trail', TRAIL_V, TRAIL_F]];
export function climbers(job) {
  const up = game.areas?.up, u = game.scenery?.city?.houses?.u; if (!up?.group || !u) return null; const g = shape(), q = new THREE.InstancedBufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(Float32Array.of(-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0), 3)); q.setIndex([0, 1, 2, 0, 2, 3]);
  const at = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4), how = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4), way = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4); for (const a of [at, how, way]) a.setUsage(THREE.DynamicDrawUsage); for (const s of [g, q]) { s.setAttribute('aAt', at); s.setAttribute('aHow', how); s.setAttribute('aWay', way); s.instanceCount = 0; }
  const body = new THREE.Mesh(g, up.kit.use(new THREE.ShaderMaterial({ name: 'climbers', vertexShader: VERT, fragmentShader: FRAG, uniforms: u, side: THREE.DoubleSide }))), trail = new THREE.Mesh(q, up.kit.use(new THREE.ShaderMaterial({ name: 'their trail', vertexShader: TRAIL_V, fragmentShader: TRAIL_F, uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide }))); body.name = 'climbers'; trail.name = 'their trail'; trail.renderOrder = 3; for (const m of [body, trail]) { m.frustumCulled = false; m.matrixAutoUpdate = false; up.group.add(m); }
  const each = () => {
    let n = 0; const A = at.array, H = how.array, W = way.array, put = (x, y, z, size, walked, dead, curve, bits, nx, nz, over, from) => { if (n >= MOST) return; const o = n++ * 4; A[o] = x; A[o + 1] = y; A[o + 2] = z; A[o + 3] = size; H[o] = walked / size; H[o + 1] = dead; H[o + 2] = curve; H[o + 3] = bits; W[o] = nx; W[o + 1] = nz; W[o + 2] = over; W[o + 3] = from; };
    const seen = new Set(); for (const c of job.climbers) { const w = c.w, over = c.state === 'plant' ? Math.min(1, c.top / 3) : c.state === 'gone' ? 1 : 0; seen.add(c.i); put(w.x - w.nz * c.s - w.nx * 7 * over, c.y + (over ? 5 * over : 0), w.z + w.nx * c.s - w.nz * 7 * over, 1.45, c.walked, c.dead, 0, 0, w.nx, w.nz, over, c.from); }
    for (const [i, y, s] of job.hung) { if (seen.has(i)) continue; const w = job.W[i]; if (w) put(w.x - w.nz * s, y, w.z + w.nx * s, 1.45, 0, 1, 0, 0, w.nx, w.nz, 0, y - 60); }
    const B = job.big; if (B) { let bits = 0; for (const r of job.joints) if (r.dead) bits |= 1 << ((r.sx > 0 ? 1 : 0) + (r.sy < 0 ? 2 : 0)); const R = job._radius(B.y); put(SPIRE.x, B.y, SPIRE.z + R + 0.5, BIG, B.walked, B.over && B.t > 5 ? Math.min(1, (B.t - 5) * 0.5) : 0, 1 / R, bits, 0, 1, 0, 60); }
    g.instanceCount = q.instanceCount = n; body.visible = trail.visible = n > 0; for (const a of [at, how, way]) a.needsUpdate = true;
  };
  up.kit.each(each); each(); let over = false;
  return { gone() { if (over) return; over = true; const E = up.kit.every, i = E.indexOf(each); if (i >= 0) E.splice(i, 1); for (const m of [body, trail]) { m.parent?.remove(m); m.geometry.dispose(); m.material.dispose(); } } };
}
