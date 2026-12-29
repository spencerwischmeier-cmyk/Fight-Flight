// Something enormous that crosses a great land (a boss, docs/BOSSES.md): what it does to the country it goes over. `game.areas.up.giant(o)` gives one of these; whoever moves the thing tells it each frame where it is.
//   const g = game.areas.up.giant({ long: 360, wide: 110, high: 95, tracks: 96, dust: 1 })      metres, all of it; tracks: how wide the band of ruts behind it (0: none); dust: how much of it (0: none); round: true for a hull in the air
//   g.move(x, y, z, dx, dz, dt)      its middle and the way it goes, the world's metres.      g.end()   it has stopped for good: no more dust; the ruts and what it threw up stay till they are blown away (the ruts till the country is left)
//   g.shade = false                  no shadow (it is under a roof, it has fallen)
// The shadow is the one all the shaders know (castBig, src/moment.js); the ruts are drawn by the land's own shader (TRAIL_GLSL); the dust is one draw of forty soft cards that the wind carries off, and one more behind it all: paler air,
// so that from ten kilometres its dark shape stands before something light.
import * as THREE from 'three';
import { AIR_GLSL } from '../air.js';
import { MID, HEIGHTS_GLSL, wrap } from './heights.js';
import { castBig } from '../moment.js';
export const LEGS = 10, PUFFS = 44;

export const trail = () => ({ uTrail: { value: Array.from({ length: LEGS }, () => new THREE.Vector4()) }, uTrailBox: { value: new THREE.Vector4(9e5, 9e5, -9e5, -9e5) }, uTrailK: { value: new THREE.Vector4(0, 48, 0, 0) } });
// ---- for the land's shader: ruts along so many straight lengths (uTrail: from, to, metres from the country's middle; uTrailK: how many, half the band's width, 0..1 how deep)
export const TRAIL_PARS = /* glsl */`
uniform vec4 uTrail[${LEGS}], uTrailBox, uTrailK;
// how far along and across the nearest length of the way a point lies (across from -1 to 1 in the band)
bool onTrail(vec2 at, out vec2 on) {
  if (uTrailK.x < 0.5 || any(lessThan(at, uTrailBox.xy)) || any(greaterThan(at, uTrailBox.zw))) return false; float best = 1e9; on = vec2(0.0);
  for (int i = 0; i < ${LEGS}; i++) { if (float(i) >= uTrailK.x) break; vec2 a = uTrail[i].xy, b = uTrail[i].zw - a, d = at - a; float l = max(length(b), 0.1); b /= l; float u = clamp(dot(d, b), 0.0, l), far = length(d - b * u); if (far < best) { best = far; on = vec2(dot(d, b), dot(d, vec2(-b.y, b.x)) / uTrailK.y); } }
  return best < uTrailK.y * 1.12;
}`;
export const TRAIL_GLSL = /* glsl */`
  { vec2 on1; if (onTrail(vLand, on1)) {
    // four tracks to a side, each a trough of broken ground with the print of its plates across it, and a ridge pushed up between
    float v1 = on1.y * 3.6 + 0.22 * (fine - 0.5) + 0.10 * (mid - 0.5), lane1 = abs(fract(v1) - 0.5) * 2.0, soft1 = clamp(metres * 3.6 / uTrailK.y, 0.07, 0.8), rut1 = 1.0 - smoothstep(0.70 - soft1, 0.70 + soft1, lane1), edge1 = 1.0 - smoothstep(0.94, 1.08, abs(on1.y));
    rut1 = mix(rut1, 0.62, smoothstep(0.5, 1.6, soft1 * 2.0)) * edge1; float plate1 = 1.0 - smoothstep(0.10, 0.10 + max(0.2, metres), abs(fract(on1.x / 3.4) - 0.5)), seen1 = 1.0 - smoothstep(0.35, 1.3, fwidth(on1.x));      // (seen along the ground a print is gone long before the trough is)
    float torn1 = clamp(0.80 + 0.9 * (mid - 0.5) + 0.7 * (fine - 0.5), 0.0, 1.0) * uTrailK.z;
    alb = mix(alb, min(alb * vec3(0.42, 0.36, 0.32), vec3(0.24, 0.17, 0.11)) * (0.75 + 0.5 * fine), rut1 * torn1); alb *= 1.0 - 0.35 * rut1 * plate1 * seen1 * torn1; alb *= 1.0 + 0.22 * (1.0 - rut1) * edge1 * torn1 * smoothstep(0.75, 0.95, lane1);
    N = normalize(N + vec3(0.0, 0.0, 0.28) * rut1 * (fract(v1) - 0.5) * seen1 * torn1);
  } }
`;

export const DUST_VERT = /* glsl */`
precision highp float; precision highp int;
attribute vec4 aPuff, aHow;      // where it was thrown up (metres from the country's middle, height over the water), when; how wide at last, how long it lasts, its own throw, 1: the pale air behind it all
uniform vec3 uEye, uWindOf; uniform float uTime, uHazeB, uSunK, uAmbK; uniform sampler2D uSkyLut; uniform vec3 uSunDir, uSunLow, uAmbSky, uDust; uniform vec2 uSunAz; uniform vec4 uBack;
${HEIGHTS_GLSL}${AIR_GLSL}
varying vec2 vUv; varying vec4 vCol; varying vec3 vHow;
vec3 skyLow(vec2 d, float e) { float u = acos(clamp(dot(d / max(length(d), 1e-4), uSunAz), -1.0, 1.0)) * 0.31830989; return textureLod(uSkyLut, vec2(u * (127.0 / 128.0) + 0.5 / 128.0, sqrt(e * 0.63661977) * (63.0 / 64.0) + 0.5 / 64.0), 0.0).rgb; }
void main() {
  float age = uTime - aPuff.w, k = age / aHow.y, own = aHow.z, back = aHow.w; if (back < 0.5 && (k < 0.0 || k > 1.0)) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
  vec3 at = aPuff.xyz; float wide, high, thick;
  if (back > 0.5) { wide = uBack.x; high = uBack.y; thick = uBack.z; }
  else { wide = aHow.x * (0.30 + 1.30 * sqrt(k)); high = wide * (0.40 + 0.22 * own); at += uWindOf * age * (0.75 + 0.5 * own); at.y += 0.10 * high; thick = smoothstep(0.0, 0.03, k) * pow(1.0 - k, 1.3) * uWindOf.y; at.y -= uWindOf.y * age * (0.75 + 0.5 * own); }
  vec3 from = vec3(at.x - uEye.x, at.y - cameraPosition.y, at.z - uEye.z); float dist = length(from); if (back < 0.5) thick *= smoothstep(120.0, 480.0, dist);
  if (back < 0.5 && dist > 60.0) from += vec3(0.0, 0.0, 0.0);
  vec3 in1 = normalize(vec3(from.x, 0.0, from.z)), right = vec3(-in1.z, 0.0, in1.x); float ground = landAt(at.xz);
  from.y = max(from.y, ground - cameraPosition.y); vec3 p = from + right * position.x * wide * 0.5 + vec3(0.0, (position.y + 0.55) * high * 0.62, 0.0);
  vUv = position.xy; vHow = vec3(own, back, (p.y + cameraPosition.y - ground) / max(0.12 * high, 6.0));
  float toSun = max(dot(normalize(from), uSunDir), 0.0); vec3 air = airColor(skyLow(from.xz, 0.004), uAmbSky, dist, uSunDir.y), left = airLeft(uHazeB * dist * airShare(cameraPosition.y, max(at.y, 0.0)), thinAir(dist, cameraPosition.y));
  // (thick dust gives back most of what falls on it, and glows when the sun is behind it; a red sun's share is taken half way to white, as all white things' is)
  vec3 sunW = mix(uSunLow, vec3(dot(uSunLow, vec3(0.30, 0.60, 0.10))) * vec3(1.15, 1.0, 0.82), 0.6) * uSunK, lit = uDust * (sunW * (0.13 + 0.16 * toSun * toSun * toSun) * smoothstep(-0.02, 0.10, uSunDir.y) + mix(uAmbSky, vec3(dot(uAmbSky, vec3(0.25, 0.60, 0.15))), 0.7) * uAmbK * 2.6);
  vCol = vec4(back > 0.5 ? mix(air, lit, 0.30) * 1.15 : mix(air, lit, left), thick);
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * p, 1.0); gl_Position.z = min(gl_Position.z, gl_Position.w * 0.9999995);
}`;
// (the spray at the foot of a fall, kit.js: the same cards, their clock going round)
// They stand up from the pool, whiter at the foot, and drift off thinner; and opposite the sun, at forty-two degrees from the shadow of his own head, the bow stands in them
export const SPRAY_VERT = DUST_VERT.replace('uTime - aPuff.w', 'mod(uTime + aPuff.w, aHow.y)').replace('varying vec3 vHow;', 'varying vec3 vHow; varying vec3 vWay;').replace('vUv = position.xy;', 'vUv = position.xy; vWay = p;');
export const SPRAY_FRAG = /* glsl */`
precision highp float; uniform sampler2D uNoise; uniform float uTime, uSunK; uniform vec3 uSunDir, uSunLow; varying vec2 vUv; varying vec4 vCol; varying vec3 vHow, vWay;
void main() {
  float r = length(vUv * vec2(1.0, vUv.y < 0.0 ? 0.62 : 1.0)), a = 1.0 - smoothstep(0.05, 1.0, r); if (a <= 0.0) discard;
  float n = texture2D(uNoise, vUv * 0.16 + vHow.x * vec2(7.3, 3.1) + vec2(0.0, -0.006 * uTime)).r, m = texture2D(uNoise, vUv * 0.47 + vHow.x * vec2(1.3, 9.1) + vec2(0.0, -0.017 * uTime)).g, q = texture2D(uNoise, vUv * 1.3 + vHow.x * 5.0 + vec2(0.0, -0.045 * uTime)).b;
  a *= clamp(0.10 + 1.35 * n + 0.75 * (m - 0.5) + 0.35 * (q - 0.5), 0.0, 1.0); a *= sqrt(a) * 0.44 * vCol.a * smoothstep(0.0, 1.0, vHow.z); vec3 c = vCol.rgb * (0.70 + 0.16 * vUv.y + 0.34 * (n - 0.5) + 0.20 * (m - 0.5));
  float at = acos(clamp(-dot(normalize(vWay), uSunDir), -1.0, 1.0)) * 57.29578, b = (at - 41.2) / 2.0; if (abs(b) < 1.6) { vec3 bow = max(1.0 - 2.2 * abs(vec3(b - 0.45, b, b + 0.45)), 0.0); c += bow * uSunLow * uSunK * 0.11 * smoothstep(0.0, 0.16, a) * smoothstep(0.02, 0.12, uSunDir.y); a = min(1.0, a * (1.0 + 0.7 * dot(bow, vec3(0.4)))); }
  gl_FragColor = vec4(c, clamp(a, 0.0, 0.96));
}`;
export const DUST_FRAG = /* glsl */`
precision highp float; uniform sampler2D uNoise; uniform float uTime; varying vec2 vUv; varying vec4 vCol; varying vec3 vHow;
void main() {
  float r = length(vUv * vec2(1.0, vUv.y < 0.0 ? 0.55 : 1.0)), a = 1.0 - smoothstep(0.15, 1.0, r), heap = 1.0; if (a <= 0.0) discard;
  if (vHow.y < 0.5) { float n = texture2D(uNoise, vUv * 0.19 + vHow.x * vec2(7.3, 3.1) + vec2(0.0, -0.004 * uTime)).r, m = texture2D(uNoise, vUv * 0.55 + vHow.x * vec2(1.3, 9.1) + vec2(0.0, -0.011 * uTime)).g; a = clamp(a * (0.10 + 1.75 * n) + 1.3 * (m - 0.56), 0.0, 1.0) * a; heap = clamp(0.52 + 0.30 * vUv.y + 0.85 * (n - 0.5) + 0.95 * (m - 0.5), 0.30, 1.25); }      // (a cloud of dust is heads and hollows, light above and dark below)
  a *= vCol.a * smoothstep(0.0, 1.0, vHow.z); vec3 c = vCol.rgb * heap; gl_FragColor = vec4(c, clamp(a, 0.0, 1.0));
}`;

export class Giant {
  constructor(land, o = {}) {
    this.land = land; this.o = { long: 360, wide: 110, high: 95, tracks: 0, dust: 1, wind: null, ...o }; this.shade = true; this.time = 0; this.born = 0; this.next = 1; this.legs = 0; this.on = true; this.was = null; const u = land.u, D = this.o.dust;
    u.uTrailK.value.set(0, (this.o.tracks || 1) / 2, this.o.tracks ? 1 : 0, 0); u.uTrailBox.value.set(9e5, 9e5, -9e5, -9e5);
    const g = this.g = new THREE.InstancedBufferGeometry(), n = PUFFS + 1; g.setAttribute('position', new THREE.BufferAttribute(Float32Array.of(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0), 3)); g.setIndex(new THREE.BufferAttribute(Uint16Array.of(0, 1, 2, 0, 2, 3), 1));
    this.puff = new THREE.InstancedBufferAttribute(new Float32Array(n * 4).fill(-1e6), 4); this.how = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.how.setXYZW(0, 1, 1, 0, 1); g.setAttribute('aPuff', this.puff); g.setAttribute('aHow', this.how); g.instanceCount = n;
    this.u = { ...u, uWindOf: { value: new THREE.Vector3(0, 0, 0) }, uDust: { value: new THREE.Vector3(...(o.colour ?? [0.74, 0.62, 0.48])) }, uBack: { value: new THREE.Vector4(this.o.long * 5.5, this.o.long * 1.5 + this.o.high * 2, 0, 0) } };
    const m = this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'dust of a giant', uniforms: this.u, vertexShader: DUST_VERT, fragmentShader: DUST_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }));
    m.name = 'dust of a giant'; m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = -5; m.visible = false; land.group.add(m); this.every = 78 * 0.98 / PUFFS; this.strong = D;
  }
  // (a cloud a mile long is there from the first moment: `first` lays all of it, as if it had come this way for a minute and a half)
  _throw(x, z, dx, dz, age) {
    const i = this.next; this.next = i % PUFFS + 1; const s = Math.random() - 0.5, back = this.o.long * (0.30 + 0.22 * Math.random()), px = x - dx * back - dz * s * this.o.wide * 0.9, pz = z - dz * back + dx * s * this.o.wide * 0.9, H = this.land.H;
    this.puff.setXYZW(i, px, Math.max(H.at(px, pz), 0), pz, this.land.u.uTime.value - age); this.how.setXYZW(i, this.o.long * (0.75 + 0.75 * Math.random()), 62 + 30 * Math.random(), Math.random(), 0);
    this.puff.addUpdateRange(i * 4, 4); this.how.addUpdateRange(i * 4, 4); this.puff.needsUpdate = this.how.needsUpdate = true;
  }
  _leg(x, z, dx, dz) {
    const T = this.land.u, L = T.uTrail.value, K = T.uTrailK.value, B = T.uTrailBox.value, w = K.y * 1.2, back = this.o.long * 0.40, tx = x - dx * back, tz = z - dz * back; if (!this.o.tracks) return;
    // (its way is kept as straight lengths; where it has turned by three degrees since the last began, a new one. The oldest gives way: a mile or two behind it by then)
    if (!this.legs) { L[0].set(tx - dx * 2600, tz - dz * 2600, tx, tz); this.legs = 1; this.way = [dx, dz]; } else {
      if (dx * this.way[0] + dz * this.way[1] < 0.9986) { this.way = [dx, dz]; if (this.legs === LEGS) { for (let i = 1; i < LEGS; i++) L[i - 1].copy(L[i]); this.legs--; } const q = L[this.legs - 1]; L[this.legs++].set(q.z, q.w, tx, tz); }
      const q = L[this.legs - 1]; q.z = tx; q.w = tz;
    }
    K.x = this.legs; B.set(9e5, 9e5, -9e5, -9e5); for (let i = 0; i < this.legs; i++) { const q = L[i]; B.x = Math.min(B.x, q.x - w, q.z - w); B.y = Math.min(B.y, q.y - w, q.w - w); B.z = Math.max(B.z, q.x + w, q.z + w); B.w = Math.max(B.w, q.y + w, q.w + w); }
  }
  move(X, y, Z, dx, dz, dt = 1 / 60) {
    if (!this.on) return; const l = Math.hypot(dx, dz) || 1, x = wrap(X - MID), z = wrap(Z - MID), O = this.o; dx /= l; dz /= l;
    if (this.shade) castBig({ x: X, y, z: Z, dx, dz, long: O.long / 2, wide: O.wide / 2, high: O.high / 2, round: O.round }); else castBig(null);
    const W = this.u.uWindOf.value; if (O.wind) W.set(O.wind[0], this.strong, O.wind[1]); else W.set(-dx * 20 - dz * 5, this.strong, -dz * 20 + dx * 5);
    if (this.strong > 0) { if (!this.was) for (let i = PUFFS; i > 0; i--) this._throw(x, z, dx, dz, i * this.every); this.born += dt; while (this.born > this.every) { this.born -= this.every; this._throw(x, z, dx, dz, this.born); } }
    this._leg(x, z, dx, dz); this.was = [x, y, z];
    this.puff.setXYZW(0, x, Math.max(this.land.H.at(x, z), 0), z, 0); this.puff.addUpdateRange(0, 4); this.puff.needsUpdate = true; this.mesh.visible = true;
  }
  // each frame the land is drawn (land.js): how strong the pale air behind it is from here, and it lies behind it whichever way one looks
  see(ex, ez) {
    if (!this.was) return; const d = Math.hypot(this.was[0] - ex, this.was[2] - ez), k = Math.min(1, Math.max(0, (d - 1800) / 4200)), B = this.u.uBack.value; B.z = this.on ? 0.55 * k * k * (3 - 2 * k) : Math.max(0, B.z - 0.004);
    const s = 1 + 0.55 * this.o.long / Math.max(d, 1), a = this.puff.array; a[0] = ex + (this.was[0] - ex) * s; a[2] = ez + (this.was[2] - ez) * s; this.puff.addUpdateRange(0, 4); this.puff.needsUpdate = true;
  }
  end() { if (!this.on) return; this.on = false; castBig(null); }
  gone() { this.end(); this.land.group.remove(this.mesh); this.g.dispose(); this.mesh.material.dispose(); if (this.land.u) this.land.u.uTrailK.value.x = 0; }
}
