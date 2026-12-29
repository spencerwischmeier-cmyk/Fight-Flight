// Fires and smoke in the Thousand Mouths: `game.scenery.fires`. Two draws for all of them: flames (a sheet of fire a flame, turned to the eye) and columns of smoke (a ribbon each that rises, leans with the wind and spreads).
//   const f = fires.put({ x, z, y, wide, high, smoke })      metres from the country's middle; y: metres over the water (none said: on the ground); wide, high: the flames; smoke: 0 none, 1 a hut's, 3 a burning forest's
//   f.k 0 to 1: how it burns (it moves there by itself, in a second or two); f.x, f.y, f.z may be moved      fires.drop(f), fires.clear()
//   fires.line([[x, z], ...], { every: 45, wide: 40, high: 34, smoke: 3 })  a front: a list of fires along a line, each { x, z, k ... }, standing on the ground and not on the trees' heads if `y` is said
// `still`: smoke of the country's own (cooking fires, the fall's steam, charcoal burners): kind 0 thin smoke (0.25: in cold still air it rises as high as a tower and lies flat there), 1 steam, 2 black, 3 the forest's
import { LIT, lightFor, many, sent, over, lens, clamp01, MID } from './delta-air.js';
const FLAMES = 150, PLUMES = 120, WIND = 'vec3(0.927, 0.0, 0.375)';
const FLAME_VERT = /* glsl */`
precision highp float; attribute vec4 aAt, aHow; uniform float uTime; varying vec4 vAt; varying float vFar;      // aAt: its foot (the world's metres), how high; aHow: how wide, how it burns, its own throw
void main() { vec2 c = aAt.xz + floor((cameraPosition.xz - aAt.xz) / 65536.0 + 0.5) * 65536.0; vec3 d = vec3(c.x - cameraPosition.x, 0.0, c.y - cameraPosition.z), r = normalize(vec3(-d.z, 0.0, d.x) + 1e-5); vFar = length(d); vAt = vec4(position.x, position.y, aHow.z * 31.0, aHow.y);
  float t = position.y, high = aAt.w * (0.35 + 0.65 * aHow.y) * (0.62 + 0.76 * fract(aHow.z * 7.3));      // (no two of a front as high as each other, and none in line)
  c += (vec2(fract(aHow.z * 13.7), fract(aHow.z * 29.1)) - 0.5) * aHow.x * 0.8; vec3 p = vec3(c.x, aAt.y - 0.06 * high, c.y) + r * position.x * aHow.x * (0.5 + 0.5 * aHow.y) + ${WIND} * (t * t * high * (0.40 + 0.12 * sin(uTime * 1.7 + aAt.x))) + vec3(0.0, t * high, 0.0); p -= normalize(d + 1e-5) * aHow.x * 0.4; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`;
const FLAME_FRAG = /* glsl */`
precision highp float; uniform sampler2D uNoise; uniform float uTime, uHazeB; varying vec4 vAt; varying float vFar;
void main() { float y = vAt.y, k = vAt.z; vec2 q = vec2(vAt.x * 0.30 + k, y * 0.34 - uTime * 0.55); float n = textureLod(uNoise, q, 2.0).r * 0.60 + textureLod(uNoise, q * vec2(2.9, 2.3) + vec2(0.3, -uTime * 0.5), 2.0).g * 0.40;
  float tongue = 0.55 + 0.75 * textureLod(uNoise, vec2(vAt.x * 0.55 + k * 1.7, uTime * 0.13), 3.0).b, wide = 1.0 - 0.72 * smoothstep(0.05, 1.0, y), x = abs(vAt.x) / wide, f = smoothstep(1.0, 0.25, x + (n - 0.42) * 2.4 * (0.45 + 0.55 * smoothstep(0.0, 0.8, y))) * smoothstep(tongue, tongue * 0.45, y + 0.6 * (n - 0.5)) * smoothstep(0.0, 1.0, (y - 0.02) / (0.10 + 0.9 * max(n - 0.40, 0.0)));      // (its foot is behind leaves, here more, there less: a front was a ribbon with a bright hem)
  f *= smoothstep(0.0, 0.12, vAt.w); if (f < 0.01) discard; vec3 c = mix(vec3(1.0, 0.17, 0.02), vec3(1.0, 0.62, 0.20), smoothstep(0.25, 0.95, f)); float left = exp(-uHazeB * vFar); gl_FragColor = vec4(c * f * 4.6 * left, f * 0.7); }`;
const PLUME_VERT = /* glsl */`
precision highp float; attribute vec4 aAt, aHow, aSort; varying vec3 vCol, vAir1, vLeft; varying vec4 vHow; varying vec2 vAt; varying vec3 vFire;      // aAt: its foot, what (0 smoke, 1 steam, 2 black, 3 a forest's); aHow: how long, how wide at the foot and at the end, its own throw; aSort: how thick, how much fire lights it from below
${LIT}
vec3 on(float t) { float own = aHow.w * 6.2832, lies = step(0.15, aAt.w) * step(aAt.w, 0.35); vec3 p = aAt.xyz + ${WIND} * (aHow.x * (lies > 0.5 ? t * (0.22 + 0.85 * t) : aAt.w < 0.5 ? t * (0.16 + 0.26 * t) : t * t * (aAt.w > 2.5 ? 0.40 : 0.62)) * (1.0 + 0.16 * sin(uTime * 0.21 + own))) + vec3(0.0, lies > 0.5 ? aHow.x * 0.30 * (1.0 - exp(-4.6 * t)) : aHow.x * t * (0.84 - (aAt.w < 0.5 ? 0.10 : 0.22) * t), 0.0); p.xz += t * min(aHow.z * 0.5, aHow.x * 0.05) * vec2(sin(t * 6.0 - uTime * 0.35 + own), cos(t * 5.0 - uTime * 0.3)); p.xz = nearest(p.xz); return p - cameraPosition; }
void main() {
  float t = position.y; vec3 a = on(t); float dist = length(a); float wide = mix(aHow.y, aHow.z * (aAt.w < 0.5 ? 1.7 : 1.0), pow(t, 0.7)); vec3 in1 = a / max(dist, 0.1), r1 = normalize(vec3(-in1.z, 0.0, in1.x) + 1e-5), u1 = cross(r1, in1), go = normalize((aAt.w < 0.5 ? 0.16 + 0.52 * t : (aAt.w > 2.5 ? 0.80 : 1.24) * t) * vec3(0.927, 0.0, 0.375) + vec3(0.0, 0.84 - (aAt.w < 0.5 ? 0.20 : 0.44) * t, 0.0)); vec2 g2 = vec2(dot(go, r1), dot(go, u1)); g2 = normalize(vec2(g2.x, max(g2.y, 0.0) + 0.55)); vec3 side = r1 * g2.y - u1 * g2.x; vec3 p = a + side * position.x * wide;
  float k = aAt.w; vec3 own = k < 0.5 ? vec3(0.27, 0.29, 0.32) : k < 1.5 ? vec3(0.80) : k < 2.5 ? vec3(0.055, 0.048, 0.044) : vec3(0.135, 0.120, 0.108);
  vCol = own * lightOf(a, 0.22); vFire = vec3(1.0, 0.28, 0.06) * aSort.y * exp(-t * aHow.x / max(aHow.y * 2.4, 20.0)); vAir1 = airColor(skyLow(a.xz, 0.004), uAmbSky, dist, uSunDir.y); vLeft = airLeft(uHazeB * airShare(cameraPosition.y, max(p.y + cameraPosition.y, 0.0)) * dist, dist);
  vAt = vec2(position.x, t); vHow = vec4(t * aHow.x, wide, k, aHow.w); vCol.r = max(vCol.r, 0.0); vHow.z = aSort.x * (k < 0.5 ? 0.22 : k < 1.5 ? 0.62 : 0.80); gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * p, 1.0);
}`;
const PLUME_FRAG = /* glsl */`
precision highp float; uniform sampler2D uNoise; uniform float uTime; varying vec3 vCol, vAir1, vLeft, vFire; varying vec4 vHow; varying vec2 vAt;
void main() {
  float t = vAt.y, x = vAt.x, size = max(vHow.y * 2.6, 5.0); vec2 q = vec2(x * vHow.y, vHow.x - uTime * (2.0 + 0.05 * size));
  float n = textureLod(uNoise, q / (size * 3.1) + vHow.w * 7.0, 1.5).r, m = textureLod(uNoise, q / (size * 1.1) + vHow.w * 3.0, 1.5).g, e = abs(x) + 1.05 * (n - 0.5) + 0.5 * (m - 0.5), rest = max(1.0 - t, 0.0);
  float a = smoothstep(0.95, 0.15, e) * smoothstep(0.0, 0.025, t) * pow(rest, vHow.z < 0.3 ? 1.5 : 0.9) * vHow.z * smoothstep(1.0, 0.86, abs(x)); if (a < 0.006) discard; vec3 c = vCol * (0.62 + 0.8 * m) + vFire * (0.25 + 1.4 * m * m); gl_FragColor = vec4(mix(vAir1, c, vLeft) * a, a);
}`;
export class Fires {
  constructor(kit) {
    const T = kit.THREE; this.kit = kit; this.list = []; this.still = []; this.nth = 0;
    { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(Float32Array.of(-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0), 3)); g.setIndex([0, 1, 2, 2, 1, 3]); this.fa = many(T, g, 'aAt', 4, FLAMES); this.fh = many(T, g, 'aHow', 4, FLAMES); g.instanceCount = 0; const u = lightFor(kit), m = this.fm = new T.Mesh(g, kit.use(new T.ShaderMaterial({ name: 'fires', vertexShader: FLAME_VERT, fragmentShader: FLAME_FRAG, uniforms: { uTime: u.uTime, uNoise: u.uNoise, uHazeB: u.uHazeB }, ...over(T) }))); m.name = 'fires'; m.frustumCulled = false; m.renderOrder = 40; m.visible = false; kit.group.add(m); }
    { const g = new T.InstancedBufferGeometry(), N = 11, pos = [], idx = []; for (let j = 0; j <= N; j++) pos.push(-1, (j / N) ** 1.35, 0, 1, (j / N) ** 1.35, 0); for (let j = 0; j < N; j++) idx.push(j * 2, j * 2 + 1, j * 2 + 2, j * 2 + 2, j * 2 + 1, j * 2 + 3); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); this.pa = many(T, g, 'aAt', 4, PLUMES); this.ph = many(T, g, 'aHow', 4, PLUMES); this.ps = many(T, g, 'aSort', 4, PLUMES); g.instanceCount = 0;
      const m = this.pm = new T.Mesh(g, kit.use(new T.ShaderMaterial({ name: 'smoke', vertexShader: PLUME_VERT, fragmentShader: PLUME_FRAG, uniforms: lightFor(kit), ...over(T) }))); m.name = 'smoke'; m.frustumCulled = false; m.renderOrder = 39; m.visible = false; kit.group.add(m); }
  }
  put(o = {}) { const f = { x: 0, z: 0, y: null, wide: 5, high: 8, smoke: 1, k: 0, _k: 0, _s: 0, own: (this.nth++ * 0.618034) % 1, ...o }; this.list.push(f); return f; }
  line(pts, { every = 45, wide = 40, high = 34, smoke = 3, y } = {}) { const out = []; for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [c, d] = pts[i], n = Math.max(1, Math.round(Math.hypot(c - a, d - b) / every)); for (let k = 0; k < n; k++) out.push(this.put({ x: a + (c - a) * (k + 0.5) / n, z: b + (d - b) * (k + 0.5) / n, wide, high, smoke: k % 2 ? 0 : smoke, ...(y === undefined ? {} : { y }) })); } return out; }
  drop(f) { const i = this.list.indexOf(f); if (i >= 0) this.list.splice(i, 1); }
  clear() { this.list.length = 0; }
  // smoke that is always there: { x, z, y, kind, long, foot, wide, thick, see, when(): 0 to 1 }
  hang(o) { this.still.push({ kind: 0, long: 60, foot: 0.4, wide: 5, thick: 1, see: 6000, own: (this.nth++ * 0.618034) % 1, y: this.kit.heightAt(o.x, o.z) + (o.up ?? 3), ...o }); }
  _plume(x, y, z, kind, long, foot, wide, own, thick, fire) { const o = this.p++ * 4, A = this.pa.array, H = this.ph.array, S = this.ps.array; A[o] = x + MID; A[o + 1] = y; A[o + 2] = z + MID; A[o + 3] = kind; H[o] = long; H[o + 1] = foot; H[o + 2] = wide; H[o + 3] = own; S[o] = thick; S[o + 1] = fire; }
  update(camera, time, dt) {
    const see = lens(camera), h = this.kit.heightAt; let n = 0; this.p = 0;
    for (const f of this.list) {
      f._k += (clamp01(f.k) - f._k) * Math.min(1, dt * 1.2); f._s += (f._k - f._s) * Math.min(1, dt * (f._k > f._s ? 0.35 : 0.08)); if (f._k < 0.01 && f._s < 0.01) continue; if (f._y === undefined && f.y == null) f._y = h(f.x, f.z); const y = f.y ?? f._y;
      if (f._k >= 0.01 && n < FLAMES && see(f.x, y + f.high / 2, f.z, Math.max(f.high, f.wide) * 1.3, 16000) >= 0) { const o = n * 4, A = this.fa.array, H = this.fh.array; A[o] = f.x + MID; A[o + 1] = y; A[o + 2] = f.z + MID; A[o + 3] = f.high; H[o] = f.wide; H[o + 1] = f._k; H[o + 2] = f.own; n++; }
      if (f.smoke > 0 && f._s > 0.01) { const long = (90 + 150 * f.smoke) * (f.smoke > 1.6 ? 1.5 : 1) * (0.5 + 0.5 * f._s); if (this.p < PLUMES && see(f.x + long * 0.3, y + long * 0.35, f.z, long * 0.7, 22000) >= 0) this._plume(f.x + f.high * 0.15, y + f.high * 0.45, f.z, f.smoke > 1.6 ? 3 : 2, long, f.wide * 0.8, f.wide * 1.4 + long * (f.smoke > 1.6 ? 0.26 : 0.13), f.own, f._s, f._k * 1.1); }
    }
    for (const q of this.still) { if (this.p >= PLUMES) break; const k = q.when ? q.when() : 1; if (k < 0.02 || see(q.x, q.y + q.long * 0.3, q.z, q.long * 0.8, q.see) < 0) continue; this._plume(q.x, q.y, q.z, q.kind, q.long, q.foot, q.wide, q.own, q.thick * k, q.fire ?? 0); }
    this.fm.visible = n > 0; this.fm.geometry.instanceCount = n; if (n) { sent(this.fa, n); sent(this.fh, n); } const p = this.p; this.pm.visible = p > 0; this.pm.geometry.instanceCount = p; if (p) { sent(this.pa, p); sent(this.ph, p); sent(this.ps, p); }
  }
}
export const SHADERS = [['fires', FLAME_VERT, FLAME_FRAG], ['smoke', PLUME_VERT, PLUME_FRAG]];
