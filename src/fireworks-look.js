// (Not all stars of a ball fly alike, and their tails are broken into sparks: a ball whose stars all stand on one skin is a rosette.)
// What is seen of the fireworks (src/fireworks.js). Every star's way is worked out on the chip: a shell is five small rows of numbers, and nothing is sent but those. Three draws, none while nothing burns:
//   the stars: each a thin line bent along the way it has just flown, bright at its head; before the shell opens the first of them are its tail, and the very first is the light in the air round the burst;
//   the same stars in the water, drawn where the water shows them (so quays, ships and bridges stand before them), drawn out toward the eye as lights on water are;
//   the smoke each one leaves, which drifts off with the wind and is lit by the next.
import { SLOTS, KINDS } from './fireworks.js';
import { COAST } from './areas/city-plan.js';
const STARS = 200, SEG = 3, PUFFS = 72, PEOPLE = 2200;
const PARS = /* glsl */`
attribute vec4 aStar; attribute vec3 aDir;          // aStar: the shell, its number among the stars 0 to 1, two dice
uniform vec4 uShell[${SLOTS * 5}]; uniform vec4 uView2; uniform float uClock;          // uShell: [x, y, z, seconds since it opened] [from x, y, z, how long it climbs] [kind, how wide, how long it burns, its dice] [first colour, drag] [last colour, how strong]; uView2: metres one point is wide at 1 m, wind x, z
varying vec3 vCol; varying vec3 vUv;
const float PI2 = 6.2831853;
vec3 wayOf(float kind, float seed) {
  vec3 d = aDir; float n = aStar.y * ${STARS.toFixed(1)};
  if (kind > 1.5 && kind < 2.5) { float a = n / ${STARS.toFixed(1)} * PI2 * 3.0; float tip = seed * PI2, lean = 0.5 + 0.9 * fract(seed * 7.3); vec3 q = vec3(cos(a), 0.0, sin(a)) * (n < ${(STARS * 0.66).toFixed(1)} ? 1.0 : 0.45); float c = cos(lean), s = sin(lean); q = vec3(q.x, -q.z * s, q.z * c); c = cos(tip); s = sin(tip); return vec3(q.x * c - q.z * s, q.y, q.x * s + q.z * c) * (1.0 + 0.03 * aStar.z); }
  if (kind > 4.5 && kind < 5.5) { float arm = floor(mod(n, 13.0)), a = arm * 2.3999632 + seed * 6.0, y = 1.0 - 1.35 * (arm + 0.5) / 13.0, r = sqrt(max(0.0, 1.0 - y * y)); return vec3(cos(a) * r, y, sin(a) * r) * (0.62 + 0.38 * aStar.w) + 0.035 * d; }
  if (kind > 6.5) { float a = (aStar.z - 0.5) * 1.5; return vec3(sin(a) * cos(seed * 6.28), 1.25 * cos(a) * (0.6 + 0.4 * aStar.w), sin(a) * sin(seed * 6.28)); }
  return d * (kind < 0.5 ? 0.58 + 0.46 * sqrt(aStar.z) : kind < 1.5 ? 0.38 + 0.68 * sqrt(aStar.z) : 0.70 + 0.34 * aStar.z);
}
vec3 starAt(vec3 at, vec3 way, float r, float k, float t) { float e = exp(-k * t); return at + way * r * (1.0 - e) * 1.02 - vec3(0.0, 9.8 / k * (t - (1.0 - e) / k), 0.0) * 0.62 + vec3(uView2.y, 0.0, uView2.z) * t * t * 0.10; }
vec3 nearEye(vec3 p) { p.xz = cameraPosition.xz + mod(p.xz - cameraPosition.xz + 32768.0, 65536.0) - 32768.0; return p; }
float hash(float n) { return fract(sin(n * 91.3458) * 47453.5453); }
`;
const VERT = mirror => PARS + /* glsl */`
void main() {
  int s = int(aStar.x) * 5; vec4 A = uShell[s], B = uShell[s + 1], C = uShell[s + 2], D = uShell[s + 3], E = uShell[s + 4]; float t = A.w, n = aStar.y * ${STARS.toFixed(1)}, y = position.y, life = C.z * (0.80 + 0.30 * aStar.z);
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vCol = vec3(0.0); vUv = vec3(position.x, y, 0.0); if (C.y <= 0.0 || t > C.z * 1.1) return;
  vec3 at = nearEye(A.xyz), p, q; vec3 col; float wide = 1.5, bright = 1.0;
  ${mirror ? 'if (fract(n * 0.5) > 0.25 && n > 1.0) return;' : ''}
  if (n < 0.5) {          // the light in the air round it: a soft ball
    if (t < 0.0) return; float f = 1.35 * exp(-t * 5.5) + 0.30 * min(1.0, t * 9.0) * (1.0 - t / (C.z * 1.1)); vec3 c = mix(D.rgb, E.rgb, smoothstep(0.35, 0.60, t / C.z)); vUv = vec3(position.x, 2.0 * y - 1.0, 1.0); float R = C.y * (${mirror ? '1.1' : '1.9'} + 0.5 * min(t, 1.0)); p = at - vec3(0.0, 3.0 * t, 0.0);
    ${mirror ? 'vec3 m9 = vec3(p.x, -p.y, p.z); float q9 = cameraPosition.y / (cameraPosition.y + p.y); vec3 g9 = mix(cameraPosition, m9, q9); g9.y = 1.2; vec2 w9 = normalize(g9.xz - cameraPosition.xz + 1e-3); g9.xz += w9 * (2.0 * y - 1.0) * R * 1.6 * q9 + vec2(-w9.y, w9.x) * position.x * R * 0.55 * q9; gl_Position = projectionMatrix * viewMatrix * vec4(g9, 1.0); vCol = c * f * 0.075 * E.w;' : 'vec4 v9 = viewMatrix * vec4(p, 1.0); v9.xy += vec2(position.x, 2.0 * y - 1.0) * R; gl_Position = projectionMatrix * v9; vCol = c * f * 0.060 * E.w * smoothstep(0.35, 1.5, distance(p, cameraPosition) / C.y);'} return;
  }
  if (t < 0.0) {          // on its way up: one thin tail, and a few sparks that fall out of it
    if (n > 13.5 || t < -B.w) return; float u = 1.0 + t / B.w, back = (n - 1.0 + y) * 0.030 / max(B.w, 0.3) * 2.6, h = max(u - back, 0.0), h1 = max(u - back - 0.02, 0.0), e = 1.0 - (1.0 - h) * (1.0 - h), e1 = 1.0 - (1.0 - h1) * (1.0 - h1); vec3 from = nearEye(B.xyz); float sway = 3.0 * sin(h * 21.0 + C.w * 40.0);
    p = mix(from, at, e) + vec3(sway, 0.0, sway * 0.5); q = mix(from, at, e1) + vec3(sway, 0.0, sway * 0.5) - vec3(0.0, 0.6, 0.0); if (u - back < 0.0) return; col = vec3(1.0, 0.55, 0.22) * 2.6 * exp(-back * 9.0); wide = 0.8 * (1.0 - 0.6 * back); bright = 0.55 + 0.45 * hash(n + floor(uClock * 24.0));
  } else {
    if (t > life) return; float kind = C.x, v = t / life, k = D.w; vec3 way = wayOf(kind, C.w);
    float tail = kind < 0.5 ? 0.80 : kind < 1.5 ? 1.15 : kind < 2.5 ? 0.24 : kind < 3.5 ? 0.05 : kind < 4.5 ? 0.09 : kind < 5.5 ? 0.80 : kind < 6.5 ? 0.30 : 0.35; tail *= min(1.0, 0.35 + t * 1.6);
    float a = max(t - y * tail, 0.0), b = max(a - 0.03, 0.0); if (b == a) b = a + 0.03; p = starAt(at, way, C.y, k, a); q = starAt(at, way, C.y, k, b); if (a <= 0.0) { p = at; }
    col = mix(D.rgb, E.rgb, smoothstep(0.36, 0.52, v + 0.10 * (aStar.w - 0.5))); float head = exp(-y * 9.0); col = mix(col * vec3(1.0, 0.80, 0.66), col + 0.22 * head, 0.35 + 0.65 * head);          // (the head is whiter than its tail, the tail redder)
    bright = 7.0 * pow(1.0 - y, 1.1) * (0.55 + 0.45 * head) * pow(max(0.0, 1.0 - v), 0.9) * min(1.0, 0.4 + t * 5.0) + 2.0 * exp(-t * 9.0) * (1.0 - y);
    if (kind > 0.5 && kind < 1.5 || kind > 4.5 && kind < 5.5) bright *= 0.60 + 0.75 * step(0.35, hash(floor(n * 3.0 + y * 3.0) + floor(uClock * 15.0) * 0.37)) * smoothstep(0.15, 0.6, v) + 0.4 * (1.0 - smoothstep(0.15, 0.6, v));          // (gold that glitters as it comes down)
    if (kind > 2.5 && kind < 3.5) { float beat = fract(uClock * (1.1 + 0.8 * aStar.z) + aStar.w); bright *= mix(1.0, 2.6 * smoothstep(0.0, 0.05, beat) * (1.0 - smoothstep(0.10, 0.22, beat)), smoothstep(0.7, 1.3, t)); wide = 1.6; }
    if (kind > 5.5 && kind < 6.5 && v > 0.55) { float c9 = hash(n + floor(uClock * 17.0)); col = vec3(1.0, 0.92, 0.75); bright = 7.0 * step(0.80, c9) * (1.0 - v) * 2.0; p += 9.0 * (vec3(hash(n + 3.1), hash(n + 5.7), hash(n + 8.3)) - 0.5) * step(0.5, y); wide = 1.4; }
    wide *= 1.0 + 0.6 * aStar.z; wide *= 1.0 - 0.55 * y; wide = min(wide, 0.0045 * distance(p, cameraPosition));
  }
  float far = distance(p, cameraPosition), thin = exp(-far * 5.0e-5);
  ${mirror ? `if (cameraPosition.y < 3.0) return; float r9 = cameraPosition.y / (cameraPosition.y + max(p.y, 1.0)), out9 = (y - 0.5) * 0.17 + 0.16 * (hash(n) - 0.5); vec3 m = vec3(p.x, -p.y, p.z), g = mix(cameraPosition, m, clamp(r9 * (1.0 + out9), 0.02, 0.98)); g.y = 1.2; vec2 w = normalize(g.xz - cameraPosition.xz + 1e-3); float wave = sin(g.x * 0.071 + g.z * 0.113 + uClock * 1.7) + sin(g.x * 0.173 - g.z * 0.057 - uClock * 2.3);
  float px9 = uView2.x * distance(g, cameraPosition), half1 = max(1.4 * r9 + 0.8, 0.8 * px9); g.xz += vec2(-w.y, w.x) * (position.x * half1 + wave * 2.2 * r9); gl_Position = projectionMatrix * viewMatrix * vec4(g, 1.0); vUv.y = abs(y - 0.5) * 2.0; vCol = col * min(bright, 6.0) * thin * 0.055 * max(0.0, 0.55 + 0.45 * wave * 0.7 + 0.6 * (hash(n + floor(uClock * 5.0)) - 0.5)) * E.w; return;` : ''}
  vec4 a4 = viewMatrix * vec4(p, 1.0), b4 = viewMatrix * vec4(q, 1.0); vec2 along = a4.xy / -a4.z - b4.xy / -b4.z; float l = length(along); vec2 side = l > 1e-7 ? vec2(-along.y, along.x) / l : vec2(1.0, 0.0);
  float px = uView2.x * far, half2 = max(wide, 0.72 * px); a4.xy += side * position.x * half2; if (y < 0.01 && l > 1e-7) a4.xy += along / l * half2; gl_Position = projectionMatrix * a4; vUv.z = 0.01 + 0.48 * hash(n + C.w * 31.0); vCol = col * bright * thin * min(1.0, wide / (0.72 * px) * 0.7 + 0.3) * E.w;
}`;
const FRAG = /* glsl */`
varying vec3 vCol; varying vec3 vUv;
void main() { float a; if (vUv.z > 0.5) { float r = dot(vUv.xy, vUv.xy); a = max(0.0, 1.0 - r); a = a * a * a; } else { a = 1.0 - vUv.x * vUv.x * vUv.x * vUv.x; if (vUv.z > 0.005) { float c = floor(vUv.y * 13.0 + vUv.z * 40.0), g = fract(sin(c * 17.31 + vUv.z * 811.0) * 4375.85); a *= vUv.y < 0.10 ? 1.0 : mix(0.16, 1.25, smoothstep(0.42, 0.60, g)); } } gl_FragColor = vec4(vCol * a, 0.0); }`;
const SMOKE_VERT = /* glsl */`
attribute vec4 aPuff, aHow; uniform float uClock; uniform vec4 uView2; uniform vec4 uBurst[4]; uniform vec3 uTint[4]; uniform vec3 uDim; varying vec3 vLit; varying vec4 vP;
void main() {
  float t = uClock - aPuff.w, life = aHow.y; vP = vec4(position.xy, aHow.z, 0.0); vLit = vec3(0.0); gl_Position = vec4(2.0, 2.0, 2.0, 1.0); if (t < 0.0 || t > life) return;
  vec3 p = aPuff.xyz + vec3(uView2.y, 0.0, uView2.z) * t * 4.5 - vec3(0.0, 1.0, 0.0) * t * 0.8; p.xz = cameraPosition.xz + mod(p.xz - cameraPosition.xz + 32768.0, 65536.0) - 32768.0; float r = aHow.x * (0.45 + 0.75 * (1.0 - exp(-t * 0.7)) + 0.030 * t);
  vec3 l = uDim; for (int i = 0; i < 4; i++) { vec3 b = uBurst[i].xyz; b.xz = p.xz + mod(b.xz - p.xz + 32768.0, 65536.0) - 32768.0; vec3 d = b - p; l += uTint[i] * uBurst[i].w / (1.0 + dot(d, d) / 48000.0); }
  vLit = l / (1.0 + 3.2 * l); float far = distance(p, cameraPosition); vP.w = smoothstep(0.0, 0.5, t) * (1.0 - smoothstep(0.35 * life, life, t)) * aHow.w * smoothstep(0.35 * r, 1.4 * r, far);
  vec4 mv = viewMatrix * vec4(p, 1.0); mv.xy += position.xy * r; gl_Position = projectionMatrix * mv;
}`;
// (what it hides of the sky goes by how much it is lit: smoke nobody lights is not seen, and it is never darker than the night behind it)
const SMOKE_FRAG = /* glsl */`
uniform sampler2D uNoise; varying vec3 vLit; varying vec4 vP;
void main() { float r = length(vP.xy); if (r > 1.0) discard; vec2 q = vP.xy * 0.13 + vP.zz * vec2(3.7, 5.1); float n = texture2D(uNoise, q).r * 0.6 + texture2D(uNoise, q * 2.7 + 0.3).g * 0.4, e = r + 1.5 * (0.5 - n), a = smoothstep(0.95, 0.10, e) * smoothstep(1.0, 0.70, r) * vP.w, bright = dot(vLit, vec3(0.30, 0.60, 0.10)); gl_FragColor = vec4(vLit * (0.55 + 0.75 * n) * a, a * min(0.75, bright * 6.0)); }`;

export class FireworksLook {
  // T: three.js; group: where it hangs; own(thing): given back with the rest; noise: { value } the game's noise
  constructor({ T, group, own, noise, F }) {
    this.F = F; this.T = T; this.group = group; this.own = own; const n = SLOTS * STARS, star = new Float32Array(n * 4), dir = new Float32Array(n * 3); let s = 9; const die = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) { const k = i % STARS; star.set([(i / STARS) | 0, k / STARS, die(), die()], i * 4); const y = 1 - 2 * (k + 0.5) / STARS, a = k * 2.3999632, r = Math.sqrt(1 - y * y), j = 0.26; dir.set([Math.cos(a) * r + j * (die() - 0.5), y + j * (die() - 0.5), Math.sin(a) * r + j * (die() - 0.5)], i * 3); }
    const pos = [], idx = []; for (let i = 0; i <= SEG; i++) { pos.push(-1, i / SEG, 0, 1, i / SEG, 0); if (i) { const o = i * 2; idx.push(o - 2, o - 1, o + 1, o - 2, o + 1, o); } }
    const g = this.g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.setAttribute('aStar', new T.InstancedBufferAttribute(star, 4)); g.setAttribute('aDir', new T.InstancedBufferAttribute(dir, 3)); g.instanceCount = 0; own(g);
    this.rows = Array.from({ length: SLOTS * 5 }, () => new T.Vector4()); const u = this.u = { uShell: { value: this.rows }, uView2: { value: new T.Vector4(0.0012, 0.9, 0.35, 0) }, uClock: { value: 0 } };
    const add = { transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor };
    const mesh = (geo, mat, name, order) => { own(mat); const m = new T.Mesh(geo, mat); m.name = name; m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = order; m.visible = false; group.add(m); return m; };
    this.stars = mesh(g, new T.ShaderMaterial({ name: 'fireworks', uniforms: u, vertexShader: VERT(false), fragmentShader: FRAG, ...add }), 'fireworks', 9); this.water = mesh(g, new T.ShaderMaterial({ name: 'fireworks in the water', uniforms: u, vertexShader: VERT(true), fragmentShader: FRAG, ...add }), 'fireworks in the water', 5);
    const h = this.h = new T.InstancedBufferGeometry(); h.setAttribute('position', new T.BufferAttribute(Float32Array.of(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0), 3)); h.setIndex([0, 1, 2, 0, 2, 3]); this.puff = new T.InstancedBufferAttribute(new Float32Array(PUFFS * 4).fill(-1e6), 4).setUsage(T.DynamicDrawUsage); this.how = new T.InstancedBufferAttribute(new Float32Array(PUFFS * 4), 4).setUsage(T.DynamicDrawUsage); h.setAttribute('aPuff', this.puff); h.setAttribute('aHow', this.how); h.instanceCount = PUFFS; own(h);
    this.su = { uClock: u.uClock, uView2: u.uView2, uNoise: noise, uBurst: { value: Array.from({ length: 4 }, () => new T.Vector4()) }, uTint: { value: Array.from({ length: 4 }, () => new T.Vector3()) }, uDim: { value: new T.Vector3(0.010, 0.010, 0.014) } };
    this.smoke = mesh(h, new T.ShaderMaterial({ name: 'smoke of the fireworks', uniforms: this.su, vertexShader: SMOKE_VERT, fragmentShader: SMOKE_FRAG, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor }), 'smoke of the fireworks', 8);
    this.nextPuff = 0; this.smokeTo = -1; this.off = F.on((what, s) => { if (what === 'burst') this._puffs(s); else if (what === 'clear') { this.puff.array.fill(-1e6); this.puff.needsUpdate = true; this.smokeTo = -1; } });
  }
  _puffs(s) { const n = s.kind === 'mine' ? 1 : s.great ? 6 : 4; for (let i = 0; i < n; i++) { const j = this.nextPuff = (this.nextPuff + 1) % PUFFS, a = Math.random() * 6.283, r = s.r * 0.45 * Math.random(); this.puff.setXYZW(j, s.x + Math.cos(a) * r, s.y + (Math.random() - 0.45) * s.r * 0.6, s.z + Math.sin(a) * r, this.F.t + 0.15); this.how.setXYZW(j, s.r * (0.40 + 0.35 * Math.random()), 14 + 8 * Math.random(), Math.random(), 0.26); } this.puff.needsUpdate = this.how.needsUpdate = true; this.smokeTo = this.F.t + 18; }
  see(camera, tall = 390) {
    const F = this.F; let top = 0; for (const s of F.slots) if (s.on && F.t - s.t0 > -s.climb) top = s.i + 1; const smoke = F.t < this.smokeTo; this.stars.visible = this.water.visible = top > 0; this.smoke.visible = smoke; const folk = F.crowd > 0.01; if (folk && !this.folk) this._crowd(); if (this.folk) { this.folk.visible = folk; if (folk) this.cu.uMany.value.set(F.crowd, F.cheer, 0, 0); } if (!top && !smoke && !folk) return;
    this.u.uClock.value = F.t; this.u.uView2.value.x = 2 * Math.tan(camera.fov * Math.PI / 360) / Math.max(300, tall); this.g.instanceCount = top * STARS;
    for (const s of F.slots) { const o = s.i * 5, R = this.rows; if (!s.on) { R[o + 2].y = 0; continue; } R[o].set(s.x, s.y, s.z, F.t - s.t0); R[o + 1].set(s.x0, s.y0, s.z0, s.climb); R[o + 2].set(KINDS[s.kind], s.r, s.life, s.seed); R[o + 3].set(s.c1[0], s.c1[1], s.c1[2], s.drag); R[o + 4].set(s.c2[0], s.c2[1], s.c2[2], (s.great ? 1.35 : 1) * F.sheer); }
    F.lights.forEach((l, i) => { this.su.uBurst.value[i].set(l.x, l.y, l.z, l.k * 0.30); this.su.uTint.value[i].set(l.c[0], l.c[1], l.c[2]); });
  }
  _crowd() {
    const T = this.T, at = new Float32Array(PEOPLE * 3), one = new Float32Array(PEOPLE * 4); let s = 5; const die = () => (s = (s * 16807) % 2147483647) / 2147483647, legs = [];
    // (the quays: every straight piece of the coast between the old town's west end and the river, and across it as far as the Glasshouse goes; they stand up to 60 m back from the water)
    for (let i = 1; i < COAST.length; i++) { const [ax, az] = COAST[i - 1], [bx, bz] = COAST[i]; if (Math.min(ax, bx) < -7100 || Math.max(ax, bx) > 5700 || Math.max(az, bz) > 300) continue; const l = Math.hypot(bx - ax, bz - az); if (l > 30) legs.push([ax, az, (bx - ax) / l, (bz - az) / l, l]); } const all = legs.reduce((n, q) => n + q[4], 0);
    for (let i = 0; i < PEOPLE; i++) { let u = die() * all, q = legs[0]; for (const g of legs) { q = g; if (u < g[4]) break; u -= g[4]; } const back = 3 + 55 * die() * die(); at.set([q[0] + q[2] * u + q[3] * back + 32768, 13.6 + 0.6 * die(), q[1] + q[3] * u - q[2] * back + 32768], i * 3); one.set([die(), die(), die(), 0], i * 4); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(at, 3)); g.setAttribute('aOne', new T.BufferAttribute(one, 4)); this.own(g); this.cu = { uView2: this.u.uView2, uClock: this.u.uClock, uMany: { value: new T.Vector4() } };
    const m = new T.ShaderMaterial({ name: 'the crowd', uniforms: this.cu, vertexShader: CROWD_VERT, fragmentShader: CROWD_FRAG, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor }); this.own(m); this.folk = new T.Points(g, m); this.folk.name = 'the crowd'; this.folk.frustumCulled = false; this.folk.renderOrder = 6; this.group.add(this.folk);
  }
  end() { this.off(); }
}
// a million people on the waterfront: phones, lanterns, cigarettes, a river of small lights along every quay from the old town to the river (only while F.crowd is over 0; F.cheer: they hold them up)
const CROWD_VERT = /* glsl */`
attribute vec4 aOne; uniform vec4 uView2, uMany; uniform float uClock; varying vec3 vCol;
void main() { vec3 p = position; p.xz = cameraPosition.xz + mod(p.xz - cameraPosition.xz + 32768.0, 65536.0) - 32768.0; float d = distance(p, cameraPosition), beat = 0.72 + 0.28 * sin(uClock * (1.0 + 2.5 * aOne.x) + aOne.y * 40.0), snap = step(0.985, fract(aOne.y * 7.0 + uClock * (0.21 + 0.3 * aOne.x))) * (0.6 + 2.4 * uMany.y);
  p.y += uMany.y * 1.2 * sin(uClock * 7.0 + aOne.x * 30.0); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); float px = 1.3 / (uView2.x * d); gl_PointSize = clamp(px, 1.6, 9.0) * (1.0 + 0.8 * snap); vCol = (aOne.z < 0.62 ? vec3(1.0, 0.66, 0.30) : aOne.z < 0.9 ? vec3(0.95, 0.95, 1.0) : vec3(1.0, 0.30, 0.24)) * (beat * (1.0 + uMany.y) + 5.0 * snap) * uMany.x * 0.95 * min(1.0, 0.35 + px / 3.0) * exp(-d * 6.0e-5); }`;
const CROWD_FRAG = 'varying vec3 vCol; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float a = max(0.0, 1.0 - dot(q, q)); gl_FragColor = vec4(vCol * a, 0.0); }';
export const SHADERS = [['the crowd', CROWD_VERT, CROWD_FRAG], ['fireworks', VERT(false), FRAG], ['fireworks in the water', VERT(true), FRAG], ['smoke of the fireworks', SMOKE_VERT, SMOKE_FRAG]];
