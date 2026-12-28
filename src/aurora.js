// Northern lights: slow curtains of green and violet over the cold north (north.js), on a clear night. From the start, 42 km off,
// they are a faint arc low over the northern horizon; over Hoarfell they hang overhead, and the snow, the sea and the aircraft take their colour.
//
// The curtains are worked out into a small picture of the whole sky (round the compass by up from the horizon), a quarter of it a
// frame, and the sky pass (shaders.js) reads that once for each pixel of sky and once for each of the sea's mirror. Marching them in
// the sky pass itself would have been thirty times the work: they are soft and slow, so a third of a degree is fine enough and a
// fifteenth of a second is soon enough. Which way the camera looks does not matter to it, so turning costs nothing and shows nothing.
//
// Cost while they are up: one draw of 1024 x 32 a frame, 1.4 MB. Under any other sky, nothing; the picture is let go when the night is over.
import * as THREE from 'three';
import { Pass } from './textures.js';
import { NORTH } from './north.js';

export const MAP_W = 1024, MAP_H = 128, SLICES = 4;
const WRAP = 65536, near = d => d - WRAP * Math.round(d / WRAP);
const ss = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// Where the curtains hang for somebody at x, z, and how strong they are to that eye: { x, z (km from the middle of the north), k (0 to 1) }.
// The curtains run east and west and repeat with the world, so flying round it east or west never meets a seam. North and south they
// do not: they are gone before the place where the nearest north would be the one behind.
export function stand(px, pz, out = {}) {
  const dx = near(px - NORTH.x) / 1000, dz = near(pz - NORTH.z) / 1000, z = dz < -26 ? dz + WRAP / 1000 : dz, d = Math.hypot(dx, z);
  out.x = dx; out.z = z > 0 ? z + 0.02 * z * z : z;                    // (further off they sink lower than they truly would: a far country's lights, not ones hung over the next hill)
  out.k = (1 - 0.62 * ss(9, 34, d)) * ss(-25, -13, z) * (1 - ss(33, 39, z));
  return out;
}

// How brightly the curtains light what is under them: only near by, and it swells and sinks a little as they do
export const LIGHT = [0.16, 1.0, 0.42], GLOW = 0.05;
export const lightAt = (k, time) => ss(0.5, 0.95, k) * (0.82 + 0.13 * Math.sin(time * 0.21) + 0.09 * Math.sin(time * 0.53 + 1.0));

export const AURORA_FRAG = /* glsl */`
precision highp float;
precision highp sampler2D;
in vec2 vUv;
out vec4 fragColor;
uniform sampler2D uNoise;
uniform vec3 uEye;             // the camera, in km from the middle of the north; y its height
uniform float uTime, uRed;
const float K = 0.0958738;     // one wave round the world, a km: every curtain meets itself
const float LOW = 11.5, TALL = 25.0;

// Two curtains, one overhead and one 21 km to the north, low enough to be seen in level flight. Each is a sheet standing on a winding line that runs east and west: how far north of each a point is (xy), and how
// steeply its line runs there (zw: a fold seen along its side is brighter, for there is more of it on the way)
vec4 folds(vec2 p, vec4 keep) {
  float x = p.x + 0.75 * keep.z * sin(p.y * 0.85 + 0.05 * uTime), t = uTime;      // (pushed about by its own place: so a fold can lean over the next)
  vec4 a = K * x * vec4(2.0, 5.0, 14.0, 37.0) + vec4(0.4, 2.1, 0.0, 4.0) + t * vec4(0.004, -0.011, 0.037, -0.090);
  vec4 b = K * x * vec4(1.0, 4.0, 11.0, 29.0) + vec4(3.3, 0.7, 1.9, 0.6) + t * vec4(-0.003, 0.013, -0.041, 0.100);
  vec4 A = vec4(4.6, 2.3, 0.95, 0.26) * keep, B = vec4(3.4, 2.9, 1.15, 0.30) * keep, KA = K * vec4(2.0, 5.0, 14.0, 37.0), KB = K * vec4(1.0, 4.0, 11.0, 29.0);
  return vec4(p.y + 21.0 - dot(A, sin(a)), p.y - 1.0 - dot(B, sin(b)), dot(A * KA, cos(a)), dot(B * KB, cos(b)));
}
// what a thin sheet adds between two points, from how far each is from it: exact for a straight piece, so few steps leave no bands
vec2 through(vec2 f0, vec2 f1, float w) {
  vec2 a = f0 / w, b = f1 / w, d = f1 - f0, away = step(abs(d), vec2(0.004));
  vec2 m = 0.5 * (a + b), n = 1.0 + m * m;
  return mix((b / sqrt(1.0 + b * b) - a / sqrt(1.0 + a * a)) / mix(d, vec2(1.0), away), 1.0 / (w * n * sqrt(n)), away);
}
void main() {
  float az = 6.2831853 * vUv.x, e = 1.5707963 * vUv.y * vUv.y, up = max(sin(e), 0.02);
  vec2 go = vec2(sin(az), -cos(az)) * cos(e);
  // (looking low the way through them is long and the steps on it far apart: a fold smaller than those is ironed out, or it would show as rungs)
  vec4 q4 = vec4(2.0, 5.0, 14.0, 37.0) * (0.032 * cos(e) / up), keep = 1.0 / (1.0 + q4 * q4 * q4);
  vec3 sum = vec3(0.0);
  vec2 p0 = vec2(0.0); vec4 f0 = vec4(0.0); float h0 = 0.0, s0 = 0.0;
  for (int i = 0; i <= 24; i++) {
    float q = float(i) / 24.0, h = LOW + TALL * q * sqrt(q), s = (h - uEye.y) / up;
    vec2 p = uEye.xz + go * s; p.y += 0.12 * (h - LOW);                 // (they lean a little, as the field that draws them does)
    vec4 f = folds(p, keep);
    if (i > 0) {
      float ds = s - s0, seen = 1.0 - smoothstep(55.0, 105.0, s0);
      vec2 steep = sqrt(1.0 + 0.25 * (f.zw + f0.zw) * (f.zw + f0.zw)), core = through(f0.xy, f.xy, 0.13 + 0.05 * min(cos(e) / up, 4.0)) * steep * ds, glow = through(f0.xy, f.xy, 1.3) * ds;
      vec2 at = clamp(f0.xy / (f0.xy - f.xy + vec2(1e-5)), 0.0, 1.0);   // where on this piece the sheet is crossed
      for (int j = 0; j < 2; j++) {
        float c = j == 0 ? core.x : core.y, g = j == 0 ? glow.x : glow.y;
        if ((c + 0.2 * g) * seen < 0.01) continue;
        float a = j == 0 ? at.x : at.y, x = mix(p0.x, p.x, a), u = mix(h0, h, a) - LOW, n = float(j);
        // the rays: fine upright streaks that run along the sheet, in some lengths of it bright and in others all but gone
        vec2 ray = textureLod(uNoise, vec2(x * 9.0 / 65.536 + 0.0021 * uTime * (1.0 - 2.0 * n), 0.17 + 0.41 * n + 0.0016 * uTime), 0.0).rg;
        float live = 0.5 + 0.5 * sin(K * 4.0 * x + 0.017 * uTime + 2.0 * n + 1.6 * sin(K * 3.0 * x - 0.011 * uTime)), r = smoothstep(0.34, 0.70, ray.r * 0.55 + ray.g * 0.45);
        float tall = mix(2.2, 6.4, r) * (0.6 + 0.6 * live), foot = smoothstep(0.0, 1.5, u + 0.35), here = (0.26 + 0.84 * live) * (0.75 + 0.25 * cos(K * x));
        vec3 col = vec3(0.10, 1.0, 0.36) * exp(-u / tall) + vec3(0.62, 0.20, 1.0) * 0.40 * (1.0 - exp(-u / 4.5)) * exp(-u / (2.1 * tall)) + vec3(0.95, 0.25, 0.65) * 0.35 * live * exp(-u * u * 1.4);
        col = mix(col, col * vec3(1.0, 0.55, 0.9), uRed) + uRed * vec3(1.0, 0.07, 0.16) * 1.15 * (1.0 - exp(-u / 2.6)) * exp(-u / (3.4 * tall));
        c = c * (0.30 + 1.25 * r); c = c / (1.0 + 0.09 * c);
        sum += col * foot * here * seen * (c + 0.16 * g / (1.0 + 0.1 * g)) * (n < 0.5 ? 1.15 : 0.85);
      }
    }
    p0 = p; f0 = f; h0 = h; s0 = s;
  }
  // (thick air low down takes them away)
  fragColor = vec4(sum * smoothstep(0.02, 0.20, up), 1.0);
}`;

export class Aurora {
  constructor(world) {
    this.world = world; this.at = { x: 0, z: 0, k: 0 }; this.rt = null; this.n = 0; this.k = 0; this.light = 0; this.building = false; this.built = false;
    this.pass = new Pass(AURORA_FRAG, { uNoise: { value: world.noise }, uEye: { value: new THREE.Vector3() }, uTime: { value: 0 }, uRed: { value: 0 } }); this.strong = 1; this.red = 0;          // (how strong they are tonight, and how red: a great aurora is, high up; a mission says: `light` in its data, src/scenery.js)
  }
  // The shader is built aside, by the driver's own helpers where it has them, the first time a night is seen: no long frame
  _ready() {
    if (this.built) return true;
    if (!this.building) {
      this.building = true; const r = this.world.renderer, done = () => { this.built = true; if (!r.getRenderTarget) return; const t = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }), was = r.getRenderTarget(); try { this.pass.render(r, t); } catch (e) { /* then in the flight's first frame, as before */ } r.setRenderTarget(was); t.dispose(); };      // (drawn once out of sight: what an iPhone builds at a first draw is there before the flight)
      const p = r.compileAsync?.(this.pass.scene, this.pass.camera); if (p?.then) p.then(done, done); else done();
    }
    return this.built;
  }
  // Once a drawn frame, before the sky. `night`: how much of a night this sky is, 0 to 1 (its stars say)
  update(eye, time, night) {
    if (this.away) night = 0;                              // (another country is up: they stand over the cold north alone)
    const a = stand(eye.x, eye.z, this.at), u = this.world.bgPass.u, k = a.k * night * this.strong;
    if (k <= 0.004 || !this._ready()) {
      if (this.k) { this.k = this.light = 0; u.uNorthK.value = 0; }
      if (night <= 0 && this.rt) { this.rt.dispose(); this.rt = null; u.uNorth.value = null; }
      return;
    }
    let from = this.n % SLICES, many = 1;
    if (!this.rt) {                                                     // (the first is drawn whole)
      const t = this.rt = new THREE.WebGLRenderTarget(MAP_W, MAP_H, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, generateMipmaps: true });
      t.texture.name = 'northern lights'; u.uNorth.value = t.texture; from = 0; many = SLICES;
    } else if (!this.k) { from = 0; many = SLICES; }
    const p = this.pass.u, rt = this.rt, h = MAP_H / SLICES;
    p.uEye.value.set(a.x, Math.min(6, eye.y / 1000), a.z); p.uTime.value = time; p.uRed.value = this.red;
    rt.scissorTest = true; rt.scissor.set(0, from * h, MAP_W, many * h);
    rt.texture.generateMipmaps = from + many === SLICES;                // (its smaller copies, for the sea's mirror, once a round)
    this.pass.render(this.world.renderer, rt);
    this.n = from + many;
    this.k = k; this.light = lightAt(a.k, time) * night * Math.min(1, this.strong) * (1 - 0.6 * this.red);
    u.uNorthK.value = k * 0.17;
  }
}
