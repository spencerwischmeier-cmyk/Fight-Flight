// The water a big ship leaves behind it, for the Morrow and her escorts (src/carrier.js): one mesh, one draw call, one picture (foam.js).
// Everything is worked out where it is looked at, from where the point lies on its own ship: how far to the side, how far
// behind the stem. So there is a wave that breaks at the stem and peels off, lace along the side, boiling water under the
// counter that turns to a pale road miles long, and the two arms of swell every ship draws, 19.5 degrees to either side.
// The foam lies still in the sea and the ship sails out of it: the pattern is laid out by the way she has come (its x in uWay).
// Where a ship has turned, the water behind her still lies along her old course (Course below bends the mesh to it).
// The same shader serves the fleet's small ships (fleetWake, for src/ships.js): all their wakes in one draw call.
import * as THREE from 'three';
import { foamSun, grey } from './sea-light.js';
import { game } from './game.js';
import { FAR_PARS } from './effects.js';
import { AIR_GLSL } from './air.js';
import { FOAM_GLSL, wantFoam } from './foam.js';

export const ROUND_RUN = 4096;          // metres after which the pattern repeats: uRun may be wrapped there and nobody sees it
const ENTRY = 0.131, CUSP = 0.3535;     // how soon she reaches her full breadth (of her length); tan 19.47 degrees
const breadth = (s, b, L) => b * (1 - Math.exp(-(b > 15 ? (Math.max(0, s) / (0.206 * L)) ** 1.25 : Math.max(0, s) / (ENTRY * L))));          // (the Morrow's bow is the finer one: `water` in carrier-shape.js)

const LIES = 0.25;          // how high over the sea's level the foam is drawn (the sea has no depth, only her plates do)
// Her bow wave s metres behind the stem: how high, how wide. It stands highest a little behind the stem, and is thrown farther out as it falls
const bowWave = (s, b, L) => { const t = Math.max(0, s / L); return [b * (0.055 * Math.exp(-t / 0.03) + 0.21 * (t / 0.05) * Math.exp(1 - t / 0.05) * 0.95 + 0.012), 1.2 + b * 0.10 + 0.13 * Math.max(0, s)]; };

// ships: [[x, z of the stem, half her breadth at the water, her length there, how far astern the wake is drawn], ...]
// bends: with rows close enough together behind her to lie round a corner
export function buildWake(ships, bends = false) {
  const pos = [], sea = [], of = [], idx = []; let end = 0;
  const strip = (X, Z, b, L, rows) => {          // rows: [s, x at one side, its height, x at the other, its height]
    const o = pos.length / 3; rows.forEach(([s, x0, y0, x1, y1]) => { pos.push(X + x0, y0, Z + s, X + x1, y1, Z + s); sea.push(x0, s, b, L, x1, s, b, L); of.push(0, end, 0, end); });
    for (let j = 0; j < rows.length - 1; j++) { const a = o + j * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  };
  for (const [X, Z, b, L, long] of ships) {
    end = L + long; const inner = s => breadth(s, b, L) + b * 0.25 + 3 + 0.125 * Math.max(0, s), S = [-3, 0, 0.03, 0.07, 0.13, 0.22, 0.35, 0.55, 0.8, 1, 1.4, 2, 3, 4.4, 7].map(k => (k < 0 ? k : k * L)).filter(s => s < L + long && !(bends && s > L)); if (bends) for (let s = L + 40; s < L + long - 20; s += 40) S.push(s); S.push(L + long);
    strip(X, Z, b, L, S.map(s => [s, -inner(s), LIES, inner(s), LIES]));
    const from = S.filter(s => s > 0.5 * L && s <= 4.4 * L);
    for (const q of [-1, 1]) strip(X, Z, b, L, from.map(s => { const a = q * Math.max(inner(s), (CUSP - 0.11) * s - 14), c = q * ((CUSP + 0.1) * s + 16); return q > 0 ? [s, a, LIES, c, LIES] : [s, c, LIES, a, LIES]; }));
    // the wave at the stem: water she pushes up before her, that rises along her plating, curls over and falls outward. Four points across: at the plating, on the crest, down its face, its foot
    const n = bends ? 8 : 13;
    for (const q of [-1, 1]) {
      const o = pos.length / 3;
      for (let i = 0; i <= n; i++) {
        const s = 0.30 * L * (i / n) ** 1.5 - 0.004 * L, [h, w] = bowWave(s, b, L), x0 = breadth(s, b, L);
        for (const [k, u, y] of [[1, -0.02, 1.35], [2, 0.36, 1], [3, 0.72, 0.42], [4, 1, 0.02]]) { const x = q * (x0 + u * w); pos.push(X + x, LIES + y * h, Z + s); sea.push(x + q * 1000 * k, s, b, L); of.push(0, end); }
        if (i) for (let k = 0; k < 3; k++) { const c = o + i * 4 + k, a = c - 4; idx.push(a, a + 1, c, c, a + 1, c + 1); }
      }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('aSea', new THREE.BufferAttribute(new Float32Array(sea), 4)); g.setAttribute('aOf', new THREE.BufferAttribute(new Float32Array(of), 2)); g.setIndex(idx);
  return g;
}

export const MOST = 6;          // ships that can share one mesh of wakes
export const WAKE_VERT = /* glsl */`
attribute vec4 aSea; attribute vec2 aOf; uniform vec3 uWay[${MOST}]; varying vec4 vSea; varying vec4 vWay; varying float vSheet; varying vec3 vAt; varying vec2 vSide;
void main() {
  vWay = vec4(uWay[int(aOf.x + 0.5)], aOf.y);          // (whose wake this is: how far she has run, how fast, how much of a wake; and where it ends)
  float s = floor(abs(aSea.x) / 1000.0 + 0.4); vSheet = s; vSea = vec4(aSea.x - sign(aSea.x) * 1000.0 * s, aSea.yzw);
  vec3 at = position;
  if (s > 0.5) { float run = (aSea.y - vWay.x) * 6.2832 / ${ROUND_RUN.toFixed(1)}; at.y *= 1.0 + 0.22 * sin(run * 197.0) + 0.16 * sin(run * 123.0 + 1.0); }          // (heaps in it, that she sails past)
  vAt = (modelMatrix * vec4(at, 1.0)).xyz; vSide = normalize(modelMatrix[0].xz + vec2(1e-9, 0.0)); gl_Position = projectionMatrix * modelViewMatrix * vec4(at, 1.0);
}`;
export const WAKE_FRAG = /* glsl */`
uniform vec3 uWhite, uHaze, uSunW; uniform float uHazeB; uniform sampler2D uFoam; ${AIR_GLSL}varying vec4 vSea; varying vec4 vWay;
#define uRun vWay.x
#define uPace vWay.y
#define uForce vWay.z
 varying float vSheet; varying vec3 vAt; varying vec2 vSide;
${FAR_PARS}${FOAM_GLSL}
void main() {
  float x = abs(vSea.x), s = vSea.y, b = vSea.z, L = vSea.w, aft = s - L, h = b * (1.0 - exp(-(b > 15.0 ? pow(max(s, 0.0) / (0.206 * L), 1.25) : max(s, 0.0) / (${ENTRY} * L)))), side = x - h, t = s / L, up = (vSheet - 1.0) / 3.0;
  // the foam's picture is laid on the water she sails out of, at three sizes: itself (14 m), five times as large and across it, which gathers it into patches and
  // leaves others bare, and drawn out long along her way. (Every number of it is a whole number of squares in the ${ROUND_RUN} m the way comes round in)
  vec2 q = vec2(vSea.x, s - uRun); if (vSheet > 0.0) q = vec2((h + up * (3.0 + 0.3 * b)) * 0.8 - 0.45 * s, q.y * 2.0);          // (thrown outward: drawn out that way)
  vec4 A = texture2D(uFoam, vec2(q.x * 291.0 + q.y * 78.0, q.y * 291.0 - q.x * 78.0) / ${ROUND_RUN.toFixed(1)});
  vec4 M = texture2D(uFoam, vec2(q.x * 52.0 - q.y * 37.0, q.y * 52.0 + q.x * 37.0) / ${ROUND_RUN.toFixed(1)}), S = texture2D(uFoam, vec2(q.x * 104.0 + 62.0 * M.g + 30.0 * A.g, q.y * 26.0) / ${ROUND_RUN.toFixed(1)});
  float pa = length(dFdx(q)), pb = length(dFdy(q)), px = max(sqrt(pa * pb), 0.25 * max(pa, pb)), sharp = clamp(1.12 - 0.42 * px, 0.0, 1.0), wide1 = clamp(1.5 - 0.09 * px, 0.0, 1.0), lump = mix(0.5, M.g, wide1), torn = mix(0.5, M.r, wide1), lane = mix(0.5, S.g, wide1), age = max(aft, 0.0) / L;
  float want = 0.0, fresh = 0.0, pale = 0.0, dark = 0.0;          // how much foam there ought to be here, how much of it is boiling still, how much air is in the water under it, how smooth she leaves it
  if (vSheet > 0.0) {
    // the wave at her stem: clear green water where it first rises, then it breaks from the crest down, and its upper edge is thrown up in rags
    float rise = smoothstep(0.004, 0.032, t + 0.012 * (lump - 0.5)), gone = smoothstep(0.30, 0.08, t), rag = smoothstep(0.02, 0.30, up + 0.42 * (A.g - 0.62) * sharp);
    fresh = 0.35 + 0.65 * exp(-up * 2.0); want = rag * gone * mix(0.42, 1.02 - 1.1 * t, rise) * (0.60 + 0.70 * lump) * (1.0 - 0.40 * smoothstep(0.35, 0.8, up)) * smoothstep(1.02, 0.80, up + 0.30 * (torn - 0.5));
    pale = rag * gone * smoothstep(1.0, 0.6, up) * smoothstep(-0.004, 0.004, t) * 1.15;
  } else if (aft < 0.0) {
    // where it falls it leaves a breaking line that peels away from her side, thinner and more broken as it goes; between it and the plating a sheet of old foam; and a white hem where the sea runs along her
    float peel = 1.6 + b * 0.10 + 0.125 * s + (3.0 + 0.05 * s) * (lump - 0.5), thick = 1.4 + b * 0.05 + 0.030 * s, off = (side - peel) / thick;
    want = 0.95 * exp(-off * off * (off > 0.0 ? 1.6 : 0.8)) * exp(-t * 1.9) * (0.55 + 0.9 * torn);
    want = max(want, step(0.0, side) * smoothstep(peel + thick, peel - thick, side) * (0.60 * exp(-t * 1.7) + 0.06) * (0.35 + 1.3 * lane));
    want = max(want, 0.80 * exp(-max(side, 0.0) / (1.0 + 0.010 * s)) * smoothstep(-0.01, 0.03, t) * (0.5 + 0.9 * torn));
    fresh = exp(-t * 3.5); pale = 0.70 * exp(-pow(max(side, 0.0) / (4.0 + 0.6 * peel * exp(-t * 2.5)), 2.0)) * exp(-t * 2.2) * smoothstep(1.0, 0.75, t) * smoothstep(0.0, 0.04, t);
  } else {
    // behind her: what the screws have thrown up boils across her whole breadth and is gone in a ship's length or so; it leaves lanes of foam drawn out along her way, two ragged hems where the
    // water from her sides ran in, and under all of it a road of smooth water full of air, pale at first, that lasts for miles
    float ragged = (4.0 + 0.030 * aft) * (lump - 0.5) * 2.0 + (1.5 + 0.008 * aft) * (A.g - 0.5) * sharp, wide = b * (0.92 + 0.30 * (1.0 - exp(-aft / (0.4 * L)))) + 0.030 * aft + ragged, w = 2.4 + 0.022 * aft, off = (x - wide) / w;
    float in_ = smoothstep(1.2, -1.0, off), boil = exp(-aft / (0.26 * L)), left = exp(-aft / (1.7 * L)), screws = 0.45 + 0.75 * exp(-pow((x - 0.42 * b - 0.010 * aft) / (0.26 * b + 0.018 * aft), 2.0));
    want = in_ * (0.95 * boil * (0.40 + 0.62 * lump + 0.42 * torn) * mix(screws, 1.0, 0.5) + 0.66 * left * screws * (0.25 + 0.9 * smoothstep(0.20, 0.85, 0.5 * lane + 0.3 * torn + 0.2 * lump)) + 0.055 * exp(-age / 4.0));
    want = max(want, exp(-off * off) * (0.72 * exp(-aft / (1.9 * L)) + 0.12 * exp(-aft / (4.0 * L))) * (0.40 + 0.95 * mix(torn, lump, 0.5)));
    want = max(want, 0.40 * exp(-pow((x - b * 1.1 - 0.125 * s) / (3.5 + 0.06 * s), 2.0)) * exp(-t * 1.4) * smoothstep(0.35, 0.8, torn) * 1.4);
    fresh = boil; pale = in_ * (0.50 * exp(-aft / (2.6 * L)) + 0.50 * boil) * (0.55 + 0.9 * lump) * smoothstep(L * 7.5, L * 5.0, s); dark = in_ * smoothstep(0.0, 0.8 * L, aft) * exp(-age / 6.0);
  }
  // the swell she draws: crests in ranks along two lines, one flank to the sky and one in shade
  float cusp = (x - ${CUSP} * s) / (9.0 + 0.055 * s), wave = 0.6667 * uPace * uPace * 0.6405, turn = (x * 0.577 - s * 0.816) * 6.2832 / max(wave, 8.0) + (lump - 0.5) * 2.5, crest = sin(turn);
  float rank = vSheet > 0.0 ? 0.0 : uForce * exp(-cusp * cusp) * smoothstep(0.35, 0.9, t) * exp(-t * 0.55) * smoothstep(4.4, 3.2, t);
  want = max(want, 0.40 * rank * smoothstep(0.55, 1.0, crest) * exp(-t * 0.5) * smoothstep(0.35, 0.75, torn));
  float out_ = uForce * smoothstep(vWay.w, vWay.w * 0.6 + 0.4 * L, s); want *= out_; pale *= out_; rank *= out_; dark *= out_;          // (nothing ends in a line)
  // fresh foam covers by heaps, old foam as a net: the more of it the smaller the holes. (The net's holes are drawn a little long, as the water behind her runs)
  float v = mix(A.r, clamp(0.5 * A.r + 0.62 * A.g, 0.0, 1.0), 0.55 * fresh), foam = mix(foamCover(want, v, sharp), smoothstep(0.55, 1.25, want + 0.75 * v), 0.6 * fresh) * smoothstep(0.0, 0.03, want);
  // it is white like snow, not like paper: rounded in the light, thin at the edges, and the old of it lets the water through
  vec2 lean = (vec2(A.b * 291.0 - A.a * 78.0, A.b * 78.0 + A.a * 291.0) - vec2(213.0, 369.0) * 0.5) / 291.0; lean = vec2(lean.x * vSide.x - lean.y * vSide.y, lean.x * vSide.y + lean.y * vSide.x);
  float lit = 0.40 + 0.52 * mix(0.5, A.g, sharp) + 0.20 * lump + (0.70 * (lump - 0.5) + 0.45 * (torn - 0.5)) * (0.35 + 0.65 * fresh) + 0.60 * sharp * dot(lean, uSunW.xz); if (vSheet > 0.0) lit *= 1.15 - 0.45 * smoothstep(0.25, 0.8, up);
  float thick_ = foam * mix(0.40 + 0.50 * smoothstep(0.1, 0.8, want), 0.96, fresh), air = pale * (0.62 + 0.4 * lump) * 0.85;
  vec3 col = uWhite * vec3(0.15, 0.34, 0.37) * (0.8 + 0.5 * lump); float a = air;
  col = mix(col, uWhite * lit, thick_ / max(thick_ + a * (1.0 - thick_), 1e-3)); a = thick_ + a * (1.0 - thick_);
  // (the ranks and the smooth road: a thin veil, light or dark)
  float veil = (1.0 - a) * (rank * crest * crest * 0.12 * smoothstep(0.28, 0.72, lump) + 0.10 * dark); col = mix(crest > 0.0 || dark > 0.1 ? uWhite * vec3(0.30, 0.42, 0.50) : vec3(0.0, 0.004, 0.01), col, a / max(a + veil, 0.001)); a = a + veil;
  float dist = length(vAt - cameraPosition);
  a *= smoothstep(-3.0, 0.5, s) * (1.0 - cloudInFront(dist)); if (a < 0.004) discard;
  gl_FragColor = vec4(mix(uHaze, col, airLeft(uHazeB * dist * airShare(cameraPosition.y, 0.0), dist)), min(a, 1.0));
}`;
// Foam is as white as the sea's own whitecaps (src/shaders.js): it lies flat, so a low sun hardly lights it. Asked once a frame.
export const WHITE = { value: new THREE.Vector3(0.7, 0.7, 0.7) }, SUN = { value: new THREE.Vector3(0.3, 0.5, 0.4) }, SKY = new THREE.Vector3();
export function foamLight() {
  const u = game.world?.bgPass?.u; if (!u?.uSunE || !u.uAmbSky) return WHITE.value; if (u.uSunDir) SUN.value.copy(u.uSunDir.value).multiplyScalar(Math.min(1, 0.3 + 2 * Math.max(0, u.uSunDir.value.y))); const y = 0.03 + 0.25 * Math.max(0, u.uSunDir?.value.y ?? game.atmo?.sunDir?.y ?? 0.5);
  return foamSun(WHITE.value, u.uSunE.value, y, u.uSunDir?.value.y ?? 0.5).addScaledVector(grey(SKY.copy(u.uAmbSky.value)), 1.5).multiplyScalar(0.95 / (1 + 0.72 * WHITE.value.y)).addScalar(0.004);          // (in the full sun of noon a picture is not made for white: it is held back there, or no heap and hollow in it is left to see)
}
export function wakeMaterial(far) {
  return new THREE.ShaderMaterial({ uniforms: { ...far, uWhite: WHITE, uSunW: SUN, uFoam: wantFoam(), uWay: { value: Array.from({ length: MOST }, () => new THREE.Vector3(0, 12, 1)) } }, vertexShader: WAKE_VERT, fragmentShader: WAKE_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide });
}
// how much of a wake there is at this speed (m/s): none lying still, all of it from 11 on
export const force = v => { const t = Math.min(1, Math.max(0, (v - 0.8) / 10)); return t * (2 - t); };
// The way a ship has come: her heading at every STEP metres of it, for as far back as her wake is drawn. Headings, not places, so
// the world may be shifted under it (Flight.shift). `back` is how far astern of her middle her stern is.
const STEP = 24, wrapPi = a => Math.atan2(Math.sin(a), Math.cos(a));
export class Course {
  constructor(back, long) { this.back = back; const n = this.n = Math.ceil(long / STEP) + 2; this.h = new Float64Array(n); this.px = new Float64Array(n + 1); this.pz = new Float64Array(n + 1); this.ph = new Float64Array(n + 1); this.bend = 0; this.run = 0; this.rest(); }
  // (the swell's length goes by her speed; one that is slowing down leaves the swell she has made)
  pace(speed) { if (!(speed < this.fast && speed > 0 && speed < this.fast * 0.8)) this.fast = speed; return this.fast; }
  rest() { this.fresh = true; this.fast = 0; }          // she is somewhere new: no way behind her
  go(x, z, heading) {
    if (!this.fresh && Math.abs(wrapPi(heading - this.now)) > 0.06) this.rest();          // (no ship turns so far in a frame: this is another one, put in her place)
    const went = this.fresh ? 0 : Math.hypot(x - this.x, z - this.z); this.x = x; this.z = z;
    if (this.fresh) { this.fresh = false; this.now = heading; this.h.fill(heading); this.at = 0; this.part = 0; }
    this.now += wrapPi(heading - this.now); if (went > 60) return;          // (carried there with the whole world)
    this.run = (this.run + went) % ROUND_RUN; this.part += went;
    while (this.part >= STEP) { this.part -= STEP; this.at = (this.at + 1) % this.n; this.h[this.at] = this.now; }
  }
  // Where the water lies that she has been through, seen from her middle with her heading taken as `from`: px, pz, ph
  lay(from) {
    const { px, pz, ph, h, n } = this; let x = 0, z = 0, was = this.now - from, most = 0, S = Math.sin(was), K = Math.cos(was);
    for (let i = 0; i <= n; i++) {
      const a = i ? h[(this.at - i + 1 + n * 2) % n] - from : was, d = i ? (i === 1 ? this.part : STEP) : 0, s0 = S, k0 = K; if (a !== was) { S = Math.sin(a); K = Math.cos(a); was = a; }
      x += (S + s0) / 2 * d; z += (K + k0) / 2 * d; px[i] = x + S * this.back; pz[i] = z + K * this.back; ph[i] = a; most = Math.max(most, Math.abs(a - ph[0]));
    }
    this.bend = most;
  }
}
// Bend a wake laid out straight (base: its places, sea: aSea) along the course into out, from vertex o on; stem: z of her stem, X, Z: where she is
export function bendWake(out, o, base, sea, n, C, stem, X = 0, Z = 0) {
  const { px, pz, ph, part } = C, last = C.n, L = sea[3]; let was = NaN, c = 0, q = 0;
  for (let v = 0; v < n; v += 2) {          // (two to a row)
    const s = sea[v * 4 + 1], a = s - L; let x, z, h, tight = 0;
    if (a <= 0) h = ph[0];
    else {
      const i = a < part ? 0 : Math.min(last - 1, 1 + Math.floor((a - part) / STEP)), t = Math.min(1, i ? (a - part) / STEP - i + 1 : a / Math.max(part, 1e-6)), lo = Math.max(0, i - 1), hi = Math.min(last, i + 2);
      x = px[i] + (px[i + 1] - px[i]) * t; z = pz[i] + (pz[i + 1] - pz[i]) * t; h = ph[i] + (ph[i + 1] - ph[i]) * t; tight = (ph[lo] - ph[hi]) / (STEP * (hi - lo));
    }
    if (h !== was) { was = h; c = Math.cos(h); q = Math.sin(h); } if (a <= 0) { x = q * (stem + s); z = c * (stem + s); }
    for (let k = v; k < v + 2; k++) {          // (inside a tight turn the arms of her swell would cross themselves: they are drawn together there)
      let w = base[k * 3]; if (w * tight < -0.7) w = -0.7 / tight;
      const j = (o + k) * 3; out[j] = X + x + c * w; out[j + 1] = base[k * 3 + 1]; out[j + 2] = Z + z - q * w;
    }
  }
}
// The wake of one ship by itself (the Ironwake, the Hollowtide): b half her breadth at the water, L her length there, stem where on her
// the stem is (z). sail(x, z, heading, speed) every frame. An empty speck until it is first wanted.
const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(1, 1, 1), UP = new THREE.Vector3(0, 1, 0);
export function shipWake(far, b, L, stem, long) {
  const w = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)), wakeMaterial(far)), C = new Course(L + stem, long); let base = null, bent = false;
  w.name = 'wake of a ship'; w.visible = false; w.frustumCulled = false; w.renderOrder = 3; w.matrixAutoUpdate = w.matrixWorldAutoUpdate = false;
  w.course = C;
  w.sail = (x, z, heading, speed) => {
    w.visible = speed > 1; if (!w.visible) { C.rest(); return; } if (!base) { w.geometry = buildWake([[0, stem, b, L, long]], true); base = w.geometry.attributes.position.array.slice(); }
    C.go(x, z, heading); C.lay(C.now); foamLight();
    const g = w.geometry.attributes, bend = C.bend > 0.003; if (bend || bent) { bent = bend; bendWake(g.position.array, 0, base, g.aSea.array, g.position.count, C, stem); g.position.needsUpdate = true; }
    w.material.uniforms.uWay.value[0].set(C.run, C.pace(speed), force(speed));
    w.matrixWorld.compose(_p.set(x, 0, z), _q.setFromAxisAngle(UP, heading), _s);
  };
  return w;
}
// The wakes of a fleet of small ships, up to MOST of them, in one mesh laid out in the world. Every frame: begin(), then
// add(ship, x, z, heading, speed, [half her breadth, length, z of the stem, how far astern]) for each, then finish().
export function fleetWake(far) {
  const VERTS = 210, INDEX = 675, g = new THREE.BufferGeometry(), dyn = (n, k) => new THREE.BufferAttribute(new Float32Array(MOST * VERTS * k), k).setUsage(n);
  const pos = dyn(THREE.DynamicDrawUsage, 3), sea = dyn(THREE.StaticDrawUsage, 4), of = dyn(THREE.StaticDrawUsage, 2), idx = new THREE.BufferAttribute(new Uint16Array(MOST * INDEX), 1);
  g.setAttribute('position', pos); g.setAttribute('aSea', sea); g.setAttribute('aOf', of); g.setIndex(idx); g.setDrawRange(0, 0);
  const w = new THREE.Mesh(g, wakeMaterial(far)), shapes = new Map(), slot = new Array(MOST).fill(null), ways = new Map(); let n = 0, frame = 0;
  w.name = 'wakes of the fleet'; w.visible = false; w.frustumCulled = false; w.renderOrder = 3; w.matrixAutoUpdate = w.matrixWorldAutoUpdate = false;
  w.begin = () => { n = 0; frame++; };
  w.add = (ship, x, z, heading, speed, size) => {
    if (n >= MOST) return; let S = shapes.get(size);
    if (!S) { const a = buildWake([[0, size[2], size[0], size[1], size[3]]], true); S = { pos: a.attributes.position.array, sea: a.attributes.aSea.array, of: a.attributes.aOf.array, idx: a.index.array, n: a.attributes.position.count }; shapes.set(size, S); }
    let C = ways.get(ship); if (!C || C.size !== size) { C = new Course(size[1] + size[2], size[3]); C.size = size; ways.set(ship, C); } if (C.seen !== frame - 1) C.rest(); C.seen = frame;
    if (slot[n] !== S) {          // (another sort of ship than was in this place: what does not change from frame to frame)
      slot[n] = S; sea.array.set(S.sea, n * VERTS * 4); for (let i = 0; i < S.n; i++) { of.array[(n * VERTS + i) * 2] = n; of.array[(n * VERTS + i) * 2 + 1] = S.of[i * 2 + 1]; }
      for (let i = 0; i < INDEX; i++) idx.array[n * INDEX + i] = n * VERTS + (i < S.idx.length ? S.idx[i] : 0); sea.needsUpdate = of.needsUpdate = idx.needsUpdate = true;
    }
    C.go(x, z, heading); C.lay(0); bendWake(pos.array, n * VERTS, S.pos, S.sea, S.n, C, size[2], x, z); w.material.uniforms.uWay.value[n].set(C.run, C.pace(speed), force(speed)); n++;
  };
  w.finish = () => { w.visible = n > 0; g.setDrawRange(0, n * INDEX); if (n) { pos.needsUpdate = true; foamLight(); } };
  w.room = [VERTS, INDEX]; w.count = () => n;
  return w;
}
