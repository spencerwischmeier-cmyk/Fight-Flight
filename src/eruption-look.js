// What is seen of the mountain that can blow (src/eruption.js has the plain numbers; SMOKE, round 43). Everything follows from the clock: nothing is kept from frame to frame, nothing is built while he flies.
//   plumes   a column of ash or steam is one body: half a tube, always the half that is turned to the eye, bent as the wind bends it, with the face of a real slab of boiling soot on it (art/boil.webp, which the game has already). The soot rises
//            with the smoke, grows with it by going over into larger bulges, and stands out of the tube, so that the outline is its own. Two draws: the great column fine, everything smaller coarse
//   tails    the rocks with their tails of smoke, and the black fingers of a jet out of the sea: a ribbon along the way each has flown, worked out on the chip. One draw
//   clots    fountains and curtains of lava: lumps that fly, stretch and go dark. One draw
//   bolt     lightning. One draw for a third of a second
import { AIR_GLSL } from './air.js';
import { FAR_PARS, lights } from './effects.js';
import { wantBoil } from './boil-picture.js';
import { BOMBS, G, near, QUIET, riseOf, driftOf, wideOf } from './eruption.js';
import { BOLT_VERT, BOLT_FRAG, flashAt } from './storm.js';
const BOLT = 64;

const PLUME_VERT = /* glsl */`
attribute vec4 aFoot, aRise, aBlow, aAge, aLook;      // foot, half its width there; how high, how soon (s), wider for each metre risen, for each metre blown; the wind (x, z), seconds before it has it, seed; age of its head, of its last, how old it gets, the eye's bearing; how pale, how hot, how much, how soft
uniform float uHazeB; uniform vec3 uSunDir;
varying vec4 vAt, vHow; varying vec3 vSun, vUp, vLeft, vFlash; varying vec4 vEnd; varying float vDist, vWide;
uniform vec4 uBolt; uniform sampler2D uBoil;
${AIR_GLSL}
vec3 way(float a) { float d = a - aBlow.z * (1.0 - exp(-a / aBlow.z)); return aFoot.xyz + vec3(aBlow.x * d, aRise.x * (1.0 - exp(-a / aRise.y)), aBlow.y * d); }
float gone(float a) { return aRise.x * (1.0 - exp(-a / aRise.y)) + length(aBlow.xy) * (a - aBlow.z * (1.0 - exp(-a / aBlow.z))); }
void main() {
  gl_Position = vec4(0.0, 0.0, 2.0, 1.0); float A = min(aAge.x, aAge.z), B = max(aAge.y, 0.0); if (A <= B + 0.05 || aLook.z < 0.02) return;
  // (the corners lie along its length, not along its age, and closer together where it is thin)
  float l0 = gone(B), l1 = gone(A), want = mix(l0, l1, pow(position.y, 1.5)), lo = B, hi = A; for (int i = 0; i < 9; i++) { float m = 0.5 * (lo + hi); if (gone(m) < want) lo = m; else hi = m; } float age = 0.5 * (lo + hi), e = 0.06 + 0.01 * age;
  vec3 p = way(age), go = (way(age + e) - way(max(age - e, 0.0))) / (age + e - max(age - e, 0.0)); float V = max(length(go), 0.5); vec3 along = go / V;
  float run = want, risen = p.y - aFoot.y, blown = run - risen, w = aFoot.w * (0.62 + 0.38 * min(1.0, age / 2.5)) + aRise.z * risen + aRise.w * blown, seed = aBlow.w * 40.0, ph = (aAge.x - age) * 0.21 + seed;
  { float wave = V * 14.0 / w * (1.0 - 0.75 * min(aLook.w, 1.0)); w *= 1.0 + 0.12 * sin(ph * 2.1) * smoothstep(0.7, 2.2, wave) + 0.08 * sin(ph * 4.7 + 1.3) * smoothstep(1.6, 4.0, wave); }      // (swellings no shorter than it is wide: shorter ones were the rings of a worm)
  // its head is round, and rolls out wider than what follows
  float R = w * 1.15, left = l1 - run, cap = aAge.x < aAge.z ? 1.0 : 0.0, round1 = left < R ? sqrt(max(1.0 - (1.0 - left / R) * (1.0 - left / R), 0.0)) : 1.0, q1 = (left - 1.0 * R) / (0.9 * R); w *= mix(1.0, round1, cap) * (1.0 + 0.34 * cap * exp(-q1 * q1) * (1.0 - aLook.w));
  /* (it bends in one plane, the wind's. What stands square to that plane, on the eye's side of it, is square to every piece of it: from there the half that is turned to the eye is found, and it can never flip over from one ring to the next. Found from the eye alone it did, whenever the smoke came toward him: torn shells) */
  vec3 to = cameraPosition - p; float d0 = length(to); to /= d0; float f = length(cross(along, to)), endOn = 1.0 - smoothstep(0.30, 0.80, f);
  vec3 b0 = normalize(vec3(-aBlow.y, 0.0, aBlow.x + 1e-4)); if (dot(cameraPosition - aFoot.xyz, b0) < 0.0) b0 = -b0; vec3 n0 = cross(along, b0); float turn0 = atan(dot(to, n0), max(dot(to, b0), 1e-4)) * smoothstep(0.10, 0.45, f);
  vec3 face = b0 * cos(turn0) + n0 * sin(turn0), side = n0 * cos(turn0) - b0 * sin(turn0); float th = position.x * mix(1.80, 3.14159, endOn);      /* (looked at along its length all of the round is seen, not half of it) */
  vec3 N = face * cos(th) + side * sin(th), T = side * cos(th) - face * sin(th);
  // the picture lies still on the smoke while the eye goes round it
  float az = atan(to.z, to.x) - aAge.w; az = aAge.w + az - 6.2831853 * floor(az / 6.2831853 + 0.5); float turn = dot(side, vec3(-to.z, 0.0, to.x)) > 0.0 ? 1.0 : -1.0;
  float tile = 2.3 + 1.6 * min(aLook.w, 1.0), rate = (aRise.x / aRise.y + length(aBlow.xy)) / (tile * aFoot.w), M = V / rate, big = clamp(log2(tile * w / M), 0.0, 7.0), L = floor(big), fr = smoothstep(0.15, 0.85, big - L);
  vAt = vec4((th * turn + az * along.y * along.y) * w / M * turn, (aAge.x - age) * rate, big, aBlow.w * 3.0);
  float k = exp2(-L), h = textureLod(uBoil, vAt.xy * k + vec2(0.37, 0.61) * L + vAt.w, 4.0).a, h2 = textureLod(uBoil, vAt.xy * k * 0.5 + vec2(0.37, 0.61) * (L + 1.0) + vAt.w, 4.0).a; h = mix(h, h2, fr);
  float foot1 = smoothstep(0.0, 1.2, run / aFoot.w); p += N * w * (1.0 + (h - 0.44) * mix(0.95, 0.40, aLook.w) * foot1);
  vWide = w; vDist = length(cameraPosition - p); vec3 eye = (cameraPosition - p) / vDist; float old = max(smoothstep(0.22, 1.0, age / aAge.z), 0.92 * (1.0 - min(aLook.z, 1.0)));
  vHow = vec4(dot(N, eye) + 0.55 * endOn, old, aLook.x, aLook.z * smoothstep(40.0 + 80.0 * aLook.w * step(0.5, aLook.x), mix(240.0 + 0.10 * w, 1100.0, min(aLook.w, 1.0) * step(0.5, aLook.x)), vDist) * (aAge.y > 0.0 ? smoothstep(-6.0, 14.0, age - B) : 1.0));
  vEnd = vec4(run / (aFoot.w * 3.4), aLook.y, aLook.w, risen / (0.4 * aFoot.w));
  vSun = vec3(dot(uSunDir, T), dot(uSunDir, along), dot(uSunDir, N)); vUp = vec3(T.y, along.y, N.y);
  float thin1 = mix(0.42, 1.0, clamp(aLook.w * 1.6, 0.0, 1.0)); vLeft = airLeft(uHazeB * vDist * thin1 * airShare(cameraPosition.y, p.y), thinAir(vDist, cameraPosition.y) * thin1);      // (the great column stands black before the haze, as something so thick does)
  vec3 b = uBolt.xyz - p; float b2 = dot(b, b); vFlash = vec3(0.62, 0.66, 1.0) * uBolt.w * (0.35 + max(dot(N, b) / sqrt(b2 + 1.0), 0.0)) * 90000.0 / (b2 + 90000.0);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const PLUME_FRAG = /* glsl */`
uniform sampler2D uBoil; uniform vec3 uSmokeSun, uSmokeSky, uHaze; uniform float uFireK, uGlow;
varying vec4 vAt, vHow; varying vec3 vSun, vUp, vLeft, vFlash; varying vec4 vEnd; varying float vDist, vWide;
${FAR_PARS}
vec4 boil(vec2 p, vec2 gx, vec2 gy, float L, float f, float s) {
  float k = exp2(-L) * s; vec4 t = textureGrad(uBoil, p * k + vec2(0.37, 0.61) * L + vAt.w, gx * k, gy * k);
  if (f > 0.0) { k *= 0.5; t = mix(t, textureGrad(uBoil, p * k + vec2(0.37, 0.61) * (L + 1.0) + vAt.w, gx * k, gy * k), f); } return t;
}
void main() {
  if (vHow.w < 0.02) discard; vec2 p = vAt.xy, gx = dFdx(p), gy = dFdy(p); float L = floor(vAt.z), f = smoothstep(0.15, 0.85, vAt.z - L), old = vHow.y, soft1 = vEnd.z;
  float nearK = 1.0 - smoothstep(1.2 * vWide, 6.0 * vWide, vDist), fine2 = 1.0 - (0.45 - 0.35 * nearK) * min(soft1, 1.0);      // (steam is soft: large forms, hardly any small ones on them. With all of them it was crumpled paper)
  float blur = 1.0 + (7.0 - 5.0 * nearK) * min(soft1, 1.0), blur0 = exp2(-L) * 512.0 * length(vec2(length(gx), length(gy))); blur = max(blur, min(soft1, 1.0) * mix(8.0, 5.0, nearK) / max(blur0, 0.05)); vec4 A = boil(p, gx * blur, gy * blur, L, f, 1.0), C = boil(p + (A.rg - 0.5) * 0.08, gx * (1.0 + 0.5 * blur), gy * (1.0 + 0.5 * blur), L, f, 3.7);      /* (and its forms run into one another: read sharp they were folded paper) */ float h = A.a * (1.0 - 0.30 * fine2) + C.a * 0.30 * fine2, m = A.b + (C.b - 0.5) * 0.70 * fine2; vec2 lean = (A.rg - 0.50196) * 2.0 * (1.0 + 0.2 * min(soft1, 1.0)) + (C.rg - 0.50196) * 1.15 * fine2;
  if (vDist < 5200.0) { float f1 = step(0.5, f); vec4 D = boil(p + (C.rg - 0.5) * 0.03, gx, gy, L + f1, 0.0, 13.1); float fine = (1.0 - smoothstep(2600.0, 5200.0, vDist)) * fine2; m += (D.b - 0.5) * 0.70 * fine; lean += (D.rg - 0.50196) * 0.95 * fine; h += (D.a - 0.5) * 0.16 * fine;
    if (vDist < 1500.0) { vec4 E = boil(p + (D.rg - 0.5) * 0.012, gx, gy, L + f1, 0.0, 43.0); fine *= 1.0 - smoothstep(500.0, 1500.0, vDist); m += (E.b - 0.5) * 0.65 * fine; lean += (E.rg - 0.50196) * 0.8 * fine; h += (E.a - 0.5) * 0.12 * fine; } }
  float in1 = vHow.x * 1.25 + (h - 0.40) * (0.85 + 0.3 * soft1) + 0.02 - 0.95 * old * old - 1.25 * old * (0.70 - h), soft = mix(0.20, 0.55, soft1) + 0.55 * clamp((soft1 - 0.95) * 4.0, 0.0, 1.0) + 0.35 * old * old;
  float a = smoothstep(0.0, soft, in1 - (1.0 - min(vHow.w, 1.0)) * 0.5) * (1.0 - 0.35 * old * old) * mix(1.0, pow(1.0 - old, 0.85), smoothstep(0.85, 1.0, soft1) * step(soft1, 1.05)) * mix(1.0, 0.90, soft1) * smoothstep(-0.2, 1.0, vEnd.w + (h - 0.5)); a = min(a * min(1.0, vHow.w * 1.6), 0.992); if (a < 0.006) discard;
  // the light: on the whole of it, round as it is, and on each bulge; and in every crease its shade
  float flat1 = clamp((soft1 - 0.95) * 4.0, 0.0, 1.0); m = mix(m, 0.5, 0.65 * flat1); lean *= 1.0 - 0.75 * flat1; float body = clamp(0.26 + 0.86 * vSun.z + 0.12 * vSun.y, 0.02, 1.0), rim = max(-vSun.z, 0.0), crease = mix(smoothstep(0.12, 0.62, h) * 0.80 + 0.20, 0.86, max(0.8 * flat1, 0.70 * min(soft1, 1.0)));
  float sun = body * max(m * 1.30 - 0.12 + 1.45 * dot(lean, vSun.xy) + 0.34 * vSun.z * (h - 0.2), 0.0) * crease + rim * rim * (1.0 - a) * 1.2, sky = (m * (0.95 + 0.42 * vUp.z) + 0.55 * dot(lean, vUp.xy)) * crease;
  float night = 1.0 - smoothstep(0.12, 0.30, uSmokeSky.g), pale = vHow.z, shade = pale * (1.0 + 0.7 * old * (1.0 - pale)) * mix(1.0, mix(1.7, 1.0, pale), night);
  vec3 hue = mix(vec3(1.0, 0.925, 0.84), vec3(1.0), smoothstep(0.15, 0.6, pale)), skyL = mix(uSmokeSky, vec3(dot(uSmokeSky, vec3(0.25, 0.60, 0.15))), 0.35);
  vec3 sunC = mix(uSmokeSun, vec3(dot(uSmokeSun, vec3(0.34, 0.50, 0.16))), 0.50 * smoothstep(0.4, 0.8, pale)); vec3 col = shade * hue * (sunC * sun * 1.55 + skyL * max(sky, mix(0.10, 0.30, min(soft1, 1.0))) * mix(2.1, 1.30, min(soft1 * 1.5, 1.0)) + vFlash * max(m * 0.9 + 0.5 * dot(lean, vec2(0.3, -0.6)), 0.05));
  // the fire that is still in it, down in the creases of its foot, and its light on the bulges over them
  float near1 = exp(-vEnd.x), T = smoothstep(0.30, 0.50, vEnd.y) * clamp(near1 * vEnd.y * 0.95 + (0.40 - m) * 1.9 + (0.34 - h) * 1.3 - 0.30, 0.0, 1.1) * smoothstep(0.02, 0.25, near1 * vEnd.y);
  vec3 glow = vec3(12.0, 4.6, 0.7) * pow(vec3(T), vec3(1.8, 2.8, 4.0)) * vec3(1.0, 0.45 + 0.55 * uFireK, uFireK * uFireK) * uFireK, lit = vec3(1.0, 0.30, 0.09) * vEnd.y * near1 * uFireK * (0.10 + 0.85 * max(0.5 * m - lean.y * 0.9, 0.0)) * mix(0.35, 1.5, night); col *= 1.0 - 0.85 * min(1.0, glow.r * 0.4);
  gl_FragColor = vec4(mix(uHaze, col + lit, vLeft) * a + glow * vLeft * a, a) * (1.0 - cloudInFront(vDist));
}`;

// A half tube: `round` pieces across, `up` along; and its triangles in both orders, from the foot up and from the head down (what is nearer has to come last)
// (the great ones drawn once more into the depth alone, where they are thick: whatever is drawn after them and stands behind them, steam, trails, flames, is hidden)
const DEPTH_FRAG = /* glsl */`
varying vec4 vHow; varying float vDist, vWide; void main() { if (vHow.x < 0.34 || vHow.y > 0.55 || vHow.w < 0.9 || vDist < 300.0) discard; gl_FragColor = vec4(0.0); }`;
function tube(T, round, up, most) {
  const g = new T.InstancedBufferGeometry(), P = [], X = [], Y = []; for (let j = 0; j <= up; j++) for (let i = 0; i <= round; i++) P.push(i / round * 2 - 1, j / up, 0);
  const quad = (O, i, j) => { const a = j * (round + 1) + i, b = a + 1, c = a + round + 1, d = c + 1; O.push(a, b, d, a, d, c); }; for (let j = 0; j < up; j++) for (let i = 0; i < round; i++) quad(X, i, j); for (let j = up - 1; j >= 0; j--) for (let i = 0; i < round; i++) quad(Y, i, j);
  const Kind = P.length / 3 > 65535 ? Uint32Array : Uint16Array; g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); const from = new T.BufferAttribute(new Kind(X), 1), back = new T.BufferAttribute(new Kind(Y), 1); g.setIndex(from);
  const Q = [], R = [], two = (O, i, j) => { const a = j * (round + 1) + i, b = a + 2, c = a + 2 * (round + 1), d = c + 2; O.push(a, b, d, a, d, c); }; for (let j = 0; j < up; j += 2) for (let i = 0; i < round; i += 2) two(Q, i, j); for (let j = up - 2; j >= 0; j -= 2) for (let i = 0; i < round; i += 2) two(R, i, j); const far = new T.BufferAttribute(new Kind(Q), 1), farBack = new T.BufferAttribute(new Kind(R), 1);      // (from far away every second ring and every second rib: a quarter of it)
  const data = new T.InstancedInterleavedBuffer(new Float32Array(most * 20), 20).setUsage(T.DynamicDrawUsage); ['aFoot', 'aRise', 'aBlow', 'aAge', 'aLook'].forEach((k, i) => g.setAttribute(k, new T.InterleavedBufferAttribute(data, 4, i * 4))); g.instanceCount = 0;
  return { g, data, from, back, far, farBack, most, n: 0, near: 0 };
}

const ROW = 14, _at = { x: 0, y: 0, z: 0, l: 0 }, COALS = Array.from({ length: ROW }, (_, i) => ({ high: 760 + 260 * Math.sin(i * 5.1), slow: 13 + 3 * Math.sin(i * 2.7), wind: 12, hold: 9 + 3 * Math.sin(i * 3.9), r0: 185 + 35 * Math.sin(i * 1.7), grow: 0.24, spread: 0.20, life: 58 + 14 * Math.sin(i * 4.3) }));
const TAILS = BOMBS + 240, SEG = 14;
const TAIL_VERT = /* glsl */`
attribute vec4 aFrom, aWay, aHow;      // where from, the second it left; its speed, seconds it flies; half its size, seconds of tail, gravity, kind (0 a rock, 1 a black finger out of the sea; the fraction: its seed)
uniform float uNow, uHazeB; uniform vec2 uWindOf;
varying vec4 vAt, vHow; varying vec3 vLeft; varying float vDist, vRock;
${AIR_GLSL}
vec3 at(float s) { return aFrom.xyz + aWay.xyz * s - vec3(0.0, 0.5 * aHow.z * s * s, 0.0); }
void main() {
  gl_Position = vec4(0.0, 0.0, 2.0, 1.0); float now = uNow - aFrom.w; if (now <= 0.0) return; float kind = floor(aHow.w), seed = fract(aHow.w) * 40.0, head = min(now, aWay.w), tail = min(aHow.y, head), over = now - head; if (over > aHow.y * 1.6) return;
  vRock = position.z; vec3 p;
  if (position.z > 0.5) {      // (the rock itself: a card)
    if (over > 0.0 || kind > 0.5) return; p = at(head); vec3 to = normalize(cameraPosition - p), r = normalize(vec3(to.z, 0.0, -to.x)), u = cross(to, r); vDist = length(cameraPosition - p); float s = max(aHow.x, vDist * 0.0016); p += (r * position.x + u * position.y) * s * 1.35 + to * s; vAt = vec4(position.xy, seed, 0.0); vHow = vec4(0.0, 0.0, kind, 1.0);
  } else {
    float s = head - position.y * tail, age = now - s, e = 0.05; vec3 c = at(s), go = at(min(s + e, aWay.w + 0.1)) - at(max(s - e, 0.0)); vec3 along = go / max(length(go), 1e-3), to = cameraPosition - c; vDist = length(to); to /= vDist; vec3 side = cross(along, to); float f = length(side); side /= max(f, 1e-3);
    float w = kind > 0.5 ? aHow.x * (0.30 + 0.72 * pow(age, 0.80)) * mix(0.10, 1.0, smoothstep(0.0, 0.42, position.y)) : aHow.x * 1.0 + 9.0 * pow(age, 0.75) + aHow.x * 0.7 * pow(age, 0.6); w *= smoothstep(-0.001, 0.06, position.y) * 0.6 + 0.4; w = max(w, vDist * 0.0011);
    if (kind > 0.5) c += side * aHow.x * 0.30 * (sin(s * 2.3 + seed) + 0.6 * sin(s * 5.1 + seed * 1.7)) * smoothstep(0.0, 0.4, position.y);
    p = c + vec3(uWindOf.x, 0.0, uWindOf.y) * age * 0.55 + vec3(0.0, kind > 0.5 ? 0.0 : 1.5 * age, 0.0) + side * position.x * w;
    vAt = vec4(position.x, s * length(aWay.xyz) / (kind > 0.5 ? aHow.x * 9.0 : aHow.x * 5.0 + 90.0) + seed, seed, position.y); vHow = vec4(age, (1.0 - smoothstep(0.55, 1.0, position.y)) * (kind > 0.5 ? (1.0 - smoothstep(0.0, 0.42, over / aHow.y)) * (1.0 - 0.9 * smoothstep(2.4, 6.5, age)) : exp(-age / (aHow.y * 0.55))) * smoothstep(0.04, 0.30, f + 0.1), kind, clamp((over > 0.0 ? 1.0 - over * 1.2 : 1.0), 0.0, 1.0));
  }
  vLeft = airLeft(uHazeB * vDist * airShare(cameraPosition.y, p.y), thinAir(vDist, cameraPosition.y)); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const TAIL_FRAG = /* glsl */`
uniform sampler2D uBoil; uniform vec3 uSmokeSun, uSmokeSky, uHaze; uniform float uFireK; varying vec4 vAt, vHow; varying vec3 vLeft; varying float vDist, vRock;
${FAR_PARS}
void main() {
  float night = 1.0 - smoothstep(0.12, 0.30, uSmokeSky.g); vec3 fire = vec3(12.0, 4.2, 0.6) * vec3(1.0, 0.45 + 0.55 * uFireK, uFireK * uFireK) * uFireK;
  if (vRock > 0.5) {      // a lump: black crust, and what glows between
    float r = length(vAt.xy); vec4 t = texture2D(uBoil, vAt.xy * 0.22 + vAt.z), t2 = texture2D(uBoil, vAt.xy * 0.6 + vAt.z * 1.7); float edge = 0.72 + 0.34 * (t.a - 0.5), a = 1.0 - smoothstep(edge - 0.10, edge, r); float hot = clamp((0.50 - t2.a) * 2.4 + 0.42 - 0.35 * t.a + 0.35 * r, 0.0, 1.0), halo = max(1.0 - r, 0.0); halo *= halo * 0.10;
    vec3 col = vec3(0.045, 0.036, 0.030) * (uSmokeSun * max(0.2 + (t.g - 0.5) * 2.0, 0.0) + uSmokeSky) + fire * hot * hot * 0.75; gl_FragColor = vec4(mix(uHaze, col, vLeft) * a + fire * halo * vLeft * (1.0 - a), a) * (1.0 - cloudInFront(vDist)); return;
  }
  vec4 A = texture2D(uBoil, vec2(vAt.x * 0.24 + vAt.z, vAt.y)), B = texture2D(uBoil, vec2(vAt.x * 0.60 + vAt.z * 1.3, vAt.y * 2.5)); float h = A.a * 0.6 + B.a * 0.4, m = A.b + (B.b - 0.5) * 0.6, c = abs(vAt.x), old = smoothstep(0.0, 9.0, vHow.x);
  float finger = step(0.5, vHow.z), a = smoothstep(0.0, 0.20 + 0.45 * old, 0.72 - c + (h - 0.46) * (0.7 + 0.5 * old) - (1.0 - vHow.y) * 0.55) * smoothstep(0.0, 0.25, vHow.y) * mix(0.94, 0.99, finger); if (a < 0.006) discard;
  float white = finger * clamp(smoothstep(0.07, 0.0, vAt.w) * 1.0 + smoothstep(0.62, 1.05, c + (h - 0.5) * 0.7) * 0.60 * smoothstep(0.5, 4.0, vHow.x) , 0.0, 1.0), pale = mix(mix(0.055, 0.12, old) * mix(1.0, 2.4, night), 0.80, white);
  vec3 col = pale * mix(vec3(1.0, 0.92, 0.84), vec3(1.0), white) * (uSmokeSun * max(m * 1.2 - 0.05 + (A.g - 0.5) * 1.6 + (0.5 - c) * 0.3, 0.0) + uSmokeSky * m * 1.4); float T = (1.0 - finger) * exp(-vHow.x * 1.9) * vHow.w * clamp(1.25 - c * 1.1 - h * 0.5, 0.0, 1.0);
  gl_FragColor = vec4(mix(uHaze, col, vLeft) * a + fire * T * T * vLeft * a, a) * (1.0 - cloudInFront(vDist));
}`;

// ---- lava that flies: every lump goes round and round on its own way, worked out on the chip from its number
const CLOTS = 1500, FOUNT = 8, PATH = 14, GAPS = 8, HOT_GLSL = /* glsl */`
// what lava looks like from the hottest (1) to a dull red (0); the eye is wide open by night
vec3 hotAs(float k, float fireK) { return mix(vec3(1.6, 0.10, 0.015), vec3(11.0, 5.2, 1.25), k * k) * (0.35 + 0.65 * k) * vec3(1.0, 0.45 + 0.55 * fireK, fireK * fireK) * fireK; }`;
const PATH_GLSL = /* glsl */`
uniform vec4 uPath[${PATH}]; uniform vec2 uGap[${GAPS}]; uniform vec4 uWall;      // x, y, z of its points and metres along; the gaps (metres along, half the width); how high, how it stands (0 to 1), how long, seed
vec3 along1(float s, out vec2 dir) { int i = 1; for (int k = 1; k < ${PATH - 1}; k++) if (s > uPath[k].w) i = k + 1; vec4 a = uPath[i - 1], b = uPath[i]; dir = normalize(b.xz - a.xz + 1e-4); return mix(a.xyz, b.xyz, clamp((s - a.w) / max(b.w - a.w, 1.0), 0.0, 1.0)); }
float wallAt(float s) { float h = uWall.y; for (int k = 0; k < ${GAPS}; k++) if (uGap[k].y > 0.0) h *= smoothstep(uGap[k].y * 0.82, uGap[k].y * 1.12, abs(s - uGap[k].x)); return h * smoothstep(0.0, 60.0, s) * smoothstep(0.0, 60.0, uWall.z - s); }`;
const CLOT_VERT = /* glsl */`
attribute vec4 aSeed; uniform float uNow, uHazeB; uniform vec4 uFount[${FOUNT}], uHow[${FOUNT}]; uniform vec2 uShare;      // a fountain's place and height; its breadth, strength, when it began, when it ends; how many lumps fly on fountains, how many fountains
varying vec2 vAt; varying float vHot, vDist, vFade; varying vec3 vLeft;
${AIR_GLSL}${PATH_GLSL}
void main() {
  gl_Position = vec4(0.0, 0.0, 2.0, 1.0); int id = gl_InstanceID; float n = float(id), g = 13.0, high, k = 1.0, born = -1e6, dies = 1e9, thick; vec3 o, v; vec4 q = aSeed;
  if (n < uShare.y * 3.0) {      // (its body: three cards of fire, one behind the other)
    int f = int(mod(n, uShare.y)); vec4 F = uFount[f], H = uHow[f]; if (uNow < H.z || uNow > H.w || H.y < 0.02 || uShare.x < 1.0) return; float j = floor(n / uShare.y), rise = smoothstep(0.0, 2.5, uNow - H.z); vec3 to = cameraPosition - F.xyz; vDist = length(to); vec3 side = normalize(vec3(to.z, 0.0, -to.x)); float w = (H.x * 1.5 + F.w * 0.17) * (1.0 - 0.22 * j), hi = F.w * (0.92 - 0.17 * j) * H.y * rise;
    vec3 p = F.xyz + side * position.x * w * (0.55 + 0.45 * (position.y * 0.5 + 0.5)) + vec3(0.0, (position.y * 0.5 + 0.5) * hi - 4.0, 0.0) + normalize(to) * j * 6.0; vAt = position.xy; vHot = 3.0 + j + fract(q.x * 9.0) * 0.99; vFade = H.y; vLeft = airLeft(uHazeB * vDist * airShare(cameraPosition.y, p.y), thinAir(vDist, cameraPosition.y)); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); return;
  }
  if (n < uShare.x) { int f = int(mod(n, uShare.y)); vec4 F = uFount[f], H = uHow[f]; o = F.xyz; high = F.w * (0.30 + 0.75 * q.x * q.x); born = H.z; dies = H.w; k = H.y; float a = q.y * 6.2832; o.xz += vec2(cos(a), sin(a)) * H.x * 0.35 * q.w; float up = sqrt(2.0 * g * high), out1 = up * (0.04 + 0.34 * q.z * q.z); v = vec3(cos(a) * out1, up, sin(a) * out1); thick = (0.5 + 0.0075 * F.w) * (0.35 + 2.4 * pow(fract(q.w * 13.7), 5.0) + 0.5 * q.w); }
  else { if (uWall.y <= 0.0) return; float s = fract(q.y + n * 0.61803) * uWall.z; vec2 d; o = along1(s, d); float h = wallAt(s); if (h < 0.05) return; high = uWall.x * h * (0.30 + 0.85 * q.x * q.x); float up = sqrt(2.0 * g * high); vec2 c = vec2(-d.y, d.x); v = vec3(c.x, 0.0, c.y) * up * 0.34 * (q.z - 0.5) + vec3(0.0, up, 0.0); thick = 1.7 * (0.35 + 2.6 * pow(fract(q.w * 13.7), 5.0) + 0.5 * q.w); }
  float T = 2.0 * v.y / g * (n < uShare.x ? 1.22 : 1.04), t0 = uNow + q.w * 97.0, t = mod(t0, T), left = uNow - t; if (left < born || left > dies || k < 0.02) return;
  vec3 p = o + v * t - vec3(0.0, 0.5 * g * t * t, 0.0), go = v - vec3(0.0, g * t, 0.0); float speed = length(go), e = t / T; go /= max(speed, 0.1); vDist = length(cameraPosition - p); vec3 to = (cameraPosition - p) / vDist, side = normalize(cross(go, to) + 1e-4);
  float w = max(thick * (0.8 - 0.35 * smoothstep(0.45, 1.0, e)), vDist * 0.00085), l = w * 1.4 + thick * speed * 0.11; p += side * position.x * w + go * position.y * l; vAt = position.xy; vHot = k * (1.0 - 0.72 * smoothstep(0.05, 0.95, e)) * (0.75 + 0.5 * fract(q.x * 7.0)); vFade = 1.0 - smoothstep(0.88, 1.0, e);
  vLeft = airLeft(uHazeB * vDist * airShare(cameraPosition.y, p.y), thinAir(vDist, cameraPosition.y)); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const CLOT_FRAG = /* glsl */`
uniform vec3 uHaze; uniform float uFireK, uNow; uniform sampler2D uBoil; varying vec2 vAt; varying float vHot, vDist, vFade; varying vec3 vLeft;
${FAR_PARS}${HOT_GLSL}
void main() {
  if (vHot > 2.5) {
    float s = fract(vHot) * 7.0, y = vAt.y * 0.5 + 0.5, x = vAt.x; vec4 a1 = texture2D(uBoil, vec2(x * 0.30 + s, y * 0.55 - uNow * 0.33)), b1 = texture2D(uBoil, vec2(x * 0.85 + s * 1.7, y * 1.25 - uNow * 0.62)); float n = a1.a * 0.55 + b1.a * 0.45, r = abs(x) / (0.30 + 0.62 * sin(min(y * 1.9, 1.0) * 1.57)), top = 0.55 + 0.75 * n;
    float a = smoothstep(0.0, 0.42, 1.0 - r + (n - 0.5) * 1.1) * smoothstep(top, top - 0.45, y) * vFade, k = clamp((1.0 - y / top) * 0.55 + (1.0 - r) * 0.45 + (b1.b - 0.5) * 1.1, 0.0, 1.0); a *= smoothstep(0.0, 0.25, k); if (a < 0.01) discard; vec3 c = hotAs(0.25 + 0.75 * k, uFireK) * (0.55 + 0.6 * k); gl_FragColor = vec4((c * vLeft + uHaze * (1.0 - vLeft)) * a, a * 0.92) * (1.0 - cloudInFront(vDist)); return;
  }
  float r = dot(vAt, vAt); if (r > 1.0) discard; float a = smoothstep(1.0, 0.35, r) * vFade; vec3 c = hotAs(clamp(vHot * (1.1 - 0.5 * r), 0.0, 1.0), uFireK); gl_FragColor = vec4((c * vLeft + uHaze * (1.0 - vLeft)) * a, a * 0.85) * (1.0 - cloudInFront(vDist)); }`;
// the wall of fire itself, behind its lumps: a net along the line, white at its foot, red and torn at its top
const WALL_VERT = /* glsl */`
uniform float uNow, uHazeB; varying vec4 vAt; varying float vDist, vLay; varying vec3 vLeft;
${AIR_GLSL}${PATH_GLSL}
void main() {
  float s = position.x * uWall.z, h = wallAt(s); vec2 d; vec3 p = along1(s, d); float high = uWall.x * h * 1.05; p.y += position.y * high - 4.0; vec2 c = vec2(-d.y, d.x); p.xz += c * (position.z * (26.0 + 14.0 * position.y) + 14.0 * position.y * sin(s * 0.013 + position.z * 1.7 + uNow * 0.7)); vLay = position.z;
  vAt = vec4(s, position.y, h, high); vDist = length(cameraPosition - p); vLeft = airLeft(uHazeB * vDist * airShare(cameraPosition.y, p.y), thinAir(vDist, cameraPosition.y)); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const WALL_FRAG = /* glsl */`
uniform sampler2D uBoil; uniform vec3 uHaze; uniform float uFireK, uNow; varying vec4 vAt; varying float vDist, vLay; varying vec3 vLeft;
${FAR_PARS}${HOT_GLSL}
void main() {
  if (vAt.z < 0.03) discard; float up = vAt.y * vAt.w, y = max(vAt.y - 0.28, 0.0) / 0.72, near8 = smoothstep(1500.0, 500.0, vDist);      // (three sheets, one behind the other. The lowest quarter of it stands down in the crack, where nobody sees it: what looks over the edge is still its foot, whole and white; the tongues begin above that)
  vec4 a1 = texture2D(uBoil, vec2(vAt.x / 230.0 + vLay * 0.37, up / 520.0 - uNow * 0.17)), b1 = texture2D(uBoil, vec2(vAt.x / 88.0 + 0.4 + vLay * 0.61 + (a1.b - 0.5) * 0.30, up / 215.0 - uNow * 0.40)), c1 = near8 > 0.0 ? texture2D(uBoil, vec2(vAt.x / 31.0 + vLay * 0.23 + (b1.b - 0.5) * 0.35, up / 83.0 - uNow * 0.85)) : vec4(0.5);
  float n = a1.a * 0.50 + b1.a * 0.50, tall = texture2D(uBoil, vec2(vAt.x / 1700.0 + 0.2 + vLay * 0.09, uNow * 0.006)).a, top = (0.42 + 0.80 * n) * (0.74 + 0.70 * tall) * (1.0 - 0.26 * abs(vLay)), q = y / max(top, 0.05), foot = 1.0 - smoothstep(0.05, 0.60, q);
  float k = clamp((1.0 - q) * 0.92 + ((b1.b - 0.5) * 1.15 + (n - 0.5) * 0.70 + near8 * (c1.b - 0.5) * 0.85) * (1.0 - 0.50 * foot) + 0.08 * foot, 0.0, 1.0), a = smoothstep(top, top - 0.45, y) * smoothstep(0.03, 0.25, vAt.z); a *= mix(smoothstep(0.02, 0.42, k), 1.0, 0.85 * foot); if (a < 0.01) discard;
  vec3 c = hotAs(0.22 + 0.80 * k * k, uFireK) * (0.60 + 0.75 * k); gl_FragColor = vec4((c * vLeft + uHaze * (1.0 - vLeft)) * a, a * 0.90) * (1.0 - cloudInFront(vDist));
}`;

// the shock of a blast: for a few seconds the air itself shows where it has got to, a thin white shell that runs out from the mountain
const RING_VERT = /* glsl */`
uniform vec4 uRing; uniform float uHazeB; varying vec2 vAt; varying float vK, vDist;
void main() { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); if (uRing.w <= 0.0 || uRing.w > 5.5) return; vec3 to = cameraPosition - uRing.xyz; float l = length(to), R = 120.0 + 330.0 * uRing.w; if (l < R * 1.12) return; to /= l; vec3 side = normalize(vec3(to.z, 0.0, -to.x)), up = cross(to, side); vec3 p = uRing.xyz + (side * position.x + up * position.y) * R * 1.02;
  vAt = position.xy * 1.02; vK = (1.0 - uRing.w / 5.5) * smoothstep(0.0, 0.25, uRing.w) * smoothstep(1.12, 1.5, l / R); vDist = l; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`;
const RING_FRAG = /* glsl */`
uniform vec3 uSmokeSun, uSmokeSky; varying vec2 vAt; varying float vK, vDist; ${FAR_PARS}
void main() { float r = length(vAt); if (r > 1.0) discard; float a = pow(r, 14.0) * smoothstep(1.0, 0.975, r) * 0.42 * vK * (0.55 + 0.45 * smoothstep(-0.5, 0.6, vAt.y)); if (a < 0.004) discard; gl_FragColor = vec4((uSmokeSun * 0.5 + uSmokeSky * 1.2) * a, a) * (1.0 - cloudInFront(vDist)); }`;
// and the smoke that stands over it: one long bank, lit red from below, leaning the way the wind goes and coming apart at its top
const BANK_VERT = /* glsl */`
uniform float uNow, uHazeB; uniform vec2 uWindOf; uniform sampler2D uBoil; varying vec4 vAt; varying float vDist, vFace; varying vec3 vLeft, vN;
${AIR_GLSL}${PATH_GLSL}
float bulge(vec2 q) { return (textureLod(uBoil, q, 5.0).a - 0.45) * 380.0 + (textureLod(uBoil, q * 2.0 + 0.37, 5.5).a - 0.45) * 170.0; }      /* (no smaller than its net can carry: smaller ones were folds in paper) */
void main() {
  float s = position.x * uWall.z, y = position.y, h = 0.0; for (int i = -2; i <= 2; i++) h += 0.2 * wallAt(clamp(s + float(i) * 170.0, 70.0, uWall.z - 70.0)); vec2 d; vec3 p = along1(s, d); float high = 760.0 + uWall.x; vec2 c = vec2(-d.y, d.x), w = normalize(uWindOf); if (dot(c, w) < 0.0) c = -c;
  vec2 q = vec2(s / 900.0, y * 0.95 - uNow * 0.030); float out1 = bulge(q), side1 = (bulge(q + vec2(0.07, 0.0)) - out1) / 63.0, up1 = (bulge(q + vec2(0.0, 0.07)) - out1) / (0.0737 * high);
  p.y += uWall.x * 0.30 * h + high * y; p.xz += w * (820.0 * pow(y, 1.6)) + c * out1 * smoothstep(0.0, 0.25, y); vN = normalize(vec3(c.x - d.x * side1, 0.2 - up1, c.y - d.y * side1)); vFace = dot(vN, normalize(cameraPosition - p));
  vAt = vec4(s, y, h, high); vDist = length(cameraPosition - p); vLeft = airLeft(uHazeB * vDist * airShare(cameraPosition.y, p.y), thinAir(vDist, cameraPosition.y)); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const BANK_FRAG = /* glsl */`
uniform sampler2D uBoil; uniform vec3 uHaze, uSmokeSun, uSmokeSky, uSunDir; uniform float uFireK, uNow; varying vec4 vAt; varying float vDist, vFace; varying vec3 vLeft, vN;
${FAR_PARS}
void main() {
  float y = vAt.y, t = uNow * 0.030; vec2 q = vec2(vAt.x / 900.0, y * 0.95 - t); vec4 A = texture2D(uBoil, q), B = texture2D(uBoil, q * 2.3 + 0.37 + vec2(0.0, -t * 0.4)), C = texture2D(uBoil, q * 6.1 + 0.11); float h = A.a * 0.5 + B.a * 0.32 + C.a * 0.18, m = A.b * 0.5 + B.b * 0.3 + C.b * 0.2; vec2 lean = (A.rg - 0.5) * 1.6 + (B.rg - 0.5) * 1.1 + (C.rg - 0.5) * 0.7;
  float a = smoothstep(0.0, 0.34, h + 0.42 - 1.12 * y - 0.55 * (1.0 - vAt.z)) * smoothstep(0.0, 0.16, y) * smoothstep(0.02, 0.4, vAt.z) * smoothstep(60.0, 420.0, vDist) * smoothstep(0.0, 0.34, abs(vFace) + 0.25 * (h - 0.4)) * 0.94; if (a < 0.01) discard;      /* (edge on it gives out, like the rim of any smoke) */
  float night = 1.0 - smoothstep(0.12, 0.30, uSmokeSky.g), sun = max(0.35 + 0.6 * dot(normalize(vN), uSunDir) * clamp(vFace * 3.0, -1.0, 1.0) + lean.x * 0.5 + (m - 0.5), 0.0); vec3 col = vec3(0.060, 0.054, 0.050) * (uSmokeSun * sun * 1.4 + uSmokeSky * m * 1.6);
  col += vec3(1.0, 0.27, 0.07) * uFireK * exp(-y * 4.2) * max(0.45 * m + 0.25 - lean.y * 1.1, 0.03) * mix(0.65, 1.25, night) * vAt.z; gl_FragColor = vec4(mix(uHaze, col, vLeft) * a, a) * (1.0 - cloudInFront(vDist));
}`;

const OVER = T => ({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor });

export class EruptionLook {
  // T: three.js; far: the uniforms every smoke has (game.combat.jet.far); group: where to hang it; own(thing): given back with the country
  constructor({ T, far, group, own, volcano, sunDir }) {
    this.T = T; this.V = volcano; this.boltAt = { value: new T.Vector4(0, 0, 0, 0) }; this.now = { value: 0 }; this.meshes = [];
    const base = { ...far, ...lights(far), uBoil: wantBoil(), uSunDir: sunDir ?? far.uSunDir, uBolt: this.boltAt, uNow: this.now, uWindOf: { value: new T.Vector2(volcano.wind.x * 8, volcano.wind.z * 8) } };
    const add = (name, g, vertexShader, fragmentShader, order, more = {}) => { const m = new T.Mesh(g, own(new T.ShaderMaterial({ name, uniforms: base, vertexShader, fragmentShader, side: T.FrontSide, ...OVER(T), ...more }))); m.name = name; m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = order; m.visible = false; group.add(m); own(g); this.meshes.push(m); return m; };
    this.great = tube(T, 40, 96, 5); this.greatMesh = add('column of ash', this.great.g, PLUME_VERT, PLUME_FRAG, 3.2);
    this.hideMesh = add('column of ash, what it hides', this.great.g, PLUME_VERT, DEPTH_FRAG, 3.25, { depthWrite: true, colorWrite: false });
    this.small = tube(T, 20, 42, 40); this.smallMesh = add('steam and smoke', this.small.g, PLUME_VERT, PLUME_FRAG, 3.3, { side: T.DoubleSide });      // (both sides: one that widens as it comes toward the eye is looked into, and with its inside thrown away it was a torn shell)
    const g = new T.InstancedBufferGeometry(), P = [], X = []; for (let j = 0; j <= SEG; j++) for (const i of [-1, 1]) P.push(i, Math.pow(j / SEG, 1.4), 0); for (let j = 0; j < SEG; j++) { const a = j * 2; X.push(a, a + 1, a + 3, a, a + 3, a + 2); } const o = P.length / 3; P.push(-1, -1, 1, 1, -1, 1, 1, 1, 1, -1, 1, 1); X.push(o, o + 1, o + 2, o, o + 2, o + 3);
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setIndex(X); this.tails = new T.InstancedInterleavedBuffer(new Float32Array(TAILS * 12), 12).setUsage(T.DynamicDrawUsage); ['aFrom', 'aWay', 'aHow'].forEach((k, i) => g.setAttribute(k, new T.InterleavedBufferAttribute(this.tails, 4, i * 4))); g.instanceCount = 0;
    this.tailMesh = add('rocks and their tails', g, TAIL_VERT, TAIL_FRAG, 3.4, { side: T.DoubleSide });
    const four = n => Array.from({ length: n }, () => new T.Vector4(0, 0, 0, 0)); Object.assign(base, { uFount: { value: four(FOUNT) }, uHow: { value: four(FOUNT) }, uShare: { value: new T.Vector2(0, 1) }, uPath: { value: four(PATH) }, uGap: { value: Array.from({ length: GAPS }, () => new T.Vector2(0, 0)) }, uWall: { value: new T.Vector4(0, 0, 1, 0) } }); this.u = base;
    const cg = new T.InstancedBufferGeometry(); cg.setAttribute('position', new T.BufferAttribute(Float32Array.of(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0), 3)); cg.setIndex([0, 1, 2, 0, 2, 3]); const seeds = new Float32Array(CLOTS * 4); let q = 11; for (let i = 0; i < seeds.length; i++) { q = (q * 16807) % 2147483647; seeds[i] = q / 2147483647; } cg.setAttribute('aSeed', new T.InstancedBufferAttribute(seeds, 4)); cg.instanceCount = 0;
    this.clots = add('lava that flies', cg, CLOT_VERT, CLOT_FRAG, 3.6, { side: T.DoubleSide });
    const wg = new T.BufferGeometry(), WP = [], WX = [], ACROSS = 200, ROWS = 2; for (const z of [1, 0, -1]) for (let j = 0; j <= ROWS; j++) for (let i = 0; i <= ACROSS; i++) WP.push(i / ACROSS, j / ROWS, z); for (let z = 0; z < 3; z++) for (let j = 0; j < ROWS; j++) for (let i = 0; i < ACROSS; i++) { const o1 = (z * (ROWS + 1) + j) * (ACROSS + 1) + i; WX.push(o1, o1 + 1, o1 + ACROSS + 2, o1, o1 + ACROSS + 2, o1 + ACROSS + 1); }
    wg.setAttribute('position', new T.BufferAttribute(new Float32Array(WP), 3)); wg.setIndex(WX); this.wall = add('the wall of fire', wg, WALL_VERT, WALL_FRAG, 3.5, { side: T.DoubleSide });
    const sg = new T.BufferGeometry(), SP = [], SX = [], SA = 130, SR = 16; for (let j = 0; j <= SR; j++) for (let i = 0; i <= SA; i++) SP.push(i / SA, j / SR, 0); for (let j = 0; j < SR; j++) for (let i = 0; i < SA; i++) { const o1 = j * (SA + 1) + i; SX.push(o1, o1 + 1, o1 + SA + 2, o1, o1 + SA + 2, o1 + SA + 1); }
    sg.setAttribute('position', new T.BufferAttribute(new Float32Array(SP), 3)); sg.setIndex(SX); this.bank = add('smoke over the wall of fire', sg, BANK_VERT, BANK_FRAG, 3.45, { side: T.DoubleSide });
    const rg = new T.BufferGeometry(); rg.setAttribute('position', new T.BufferAttribute(Float32Array.of(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0), 3)); rg.setIndex([0, 1, 2, 0, 2, 3]); base.uRing = { value: new T.Vector4(0, 0, 0, 0) }; this.ring = add('shock in the air', rg, RING_VERT, RING_FRAG, 3.1, { side: T.DoubleSide });
    // the bolt: src/storm.js draws its own the same way
    const bg = new T.InstancedBufferGeometry(); bg.setAttribute('position', new T.BufferAttribute(Float32Array.of(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0), 3)); bg.setIndex([0, 1, 2, 0, 2, 3]); this.bA = new T.InstancedBufferAttribute(new Float32Array(BOLT * 3), 3).setUsage(T.DynamicDrawUsage); this.bB = new T.InstancedBufferAttribute(new Float32Array(BOLT * 3), 3).setUsage(T.DynamicDrawUsage); this.bW = new T.InstancedBufferAttribute(new Float32Array(BOLT), 1).setUsage(T.DynamicDrawUsage); bg.setAttribute('aA', this.bA); bg.setAttribute('aB', this.bB); bg.setAttribute('aW', this.bW); bg.instanceCount = BOLT;
    this.boltU = { uAt: { value: new T.Vector3() }, uRes: far.uVeilRes, uVeilRes: far.uVeilRes, uCloudTex: far.uCloudTex, uGlow: { value: 0 }, uLow: { value: 1e6 } };
    this.boltMesh = add('lightning in the ash', bg, BOLT_VERT, BOLT_FRAG, 3.7, { side: T.DoubleSide, blendSrc: T.OneFactor, blendDst: T.OneFactor, uniforms: this.boltU }); this.boltMesh.frustumCulled = false; this.drawn = null; this.flash = 0;
  }
  _plume(S, c, x, y, z, P, wx, wz, seed, head, last, life, pale, heat, much, soft) {
    if (S === this.great) { const k = this.V.plumeAt(P, this.V.t - head, this.V.t - last, x, y, z, c, life * 0.7); if (k > this.within) this.within = k; much *= 1 - k; }      // (from inside it there's nothing to be seen but thick air: src/areas/fire-air.js)
    if (S.n >= S.most || much < 0.02 || head <= last || !this._seen(c, x, y, z, P, wx, wz, Math.min(head, life), Math.max(last, 0))) return; if (this.away < S.near) S.near = this.away; const a = S.data.array, o = S.n++ * 20, X = c.x + near(x - c.x), Z = c.z + near(z - c.z); let az = Math.atan2(c.z - Z, c.x - X);
    a[o] = X; a[o + 1] = y; a[o + 2] = Z; a[o + 3] = P.r0; a[o + 4] = P.high; a[o + 5] = P.slow; a[o + 6] = P.grow; a[o + 7] = P.spread; a[o + 8] = wx * P.wind; a[o + 9] = wz * P.wind; a[o + 10] = P.hold; a[o + 11] = seed;
    a[o + 12] = head; a[o + 13] = last; a[o + 14] = life; a[o + 15] = az; a[o + 16] = pale; a[o + 17] = heat; a[o + 18] = much; a[o + 19] = soft;
  }
  // is any of it before the lens? Six balls along it, from its last to its head, each as big as it is there and as the way to the next one; `away`: how near the nearest one comes (m)
  _lens(camera) {
    const e = camera.matrixWorld.elements, L = this.lens ??= new Float64Array(11), v = Math.tan((camera.fov ?? 60) * Math.PI / 360) / (camera.zoom || 1) * 1.08 + 0.03, h = v * (camera.aspect || 2); for (let i = 0; i < 3; i++) { L[i] = e[i]; L[3 + i] = e[4 + i]; L[6 + i] = -e[8 + i]; } L[9] = h; L[10] = v;
  }
  _seen(c, x, y, z, P, wx, wz, head, last) {
    const L = this.lens, X = near(x - c.x), Y = y - c.y, Z = near(z - c.z), kh = Math.sqrt(1 + L[9] * L[9]), kv = Math.sqrt(1 + L[10] * L[10]); let any = false, px = 0, py = 0, pz = 0; this.away = 1e9;
    for (let i = 0; i <= 6; i++) {
      const q = i / 6, age = last + (head - last) * q * q, d = driftOf(P, age), qx = X + wx * d, qy = Y + riseOf(P, age), qz = Z + wz * d, w = 1.6 * wideOf(P, age) + 20;
      if (i) { const mx = (px + qx) / 2, my = (py + qy) / 2, mz = (pz + qz) / 2, R = w + Math.hypot(qx - px, qy - py, qz - pz) / 2, f = mx * L[6] + my * L[7] + mz * L[8]; if (f > -R && Math.abs(mx * L[0] + my * L[1] + mz * L[2]) < L[9] * f + R * kh && Math.abs(mx * L[3] + my * L[4] + mz * L[5]) < L[10] * f + R * kv) any = true; const far1 = Math.hypot(mx, my, mz) - R; if (far1 < this.away) this.away = far1; }
      px = qx; py = qy; pz = qz;
    }
    return any;
  }
  _done(S, mesh, c, up) { S.g.instanceCount = S.n; mesh.visible = S.n > 0; if (!S.n) return; S.data.clearUpdateRanges(); S.data.addUpdateRange(0, S.n * 20); S.data.needsUpdate = true; const thin = S.near > 5000, want = up ? (thin ? S.far : S.from) : thin ? S.farBack : S.back; if (S.g.index !== want) S.g.setIndex(want); }
  see(camera) {
    const V = this.V, t = V.t, c = camera.position, W = V.wind, S = this.great, s = this.small; this.now.value = t % 4096; const lap = t - this.now.value; S.n = s.n = 0; S.near = s.near = 1e9; this.within = 0; this._lens(camera);
    // the great ones: Old Smoke's own quiet plume, which stands over the island on every day, and what blows out of it. When it blows, the quiet one is cut off at the vent and drifts away
    const v = V.vent; if (V.quiet > 0) { const off = Math.hypot(near(v.x - c.x), near(v.z - c.z)) > 7500 ? s : S, one = (head, last) => this._plume(off, c, v.x, v.y - 170, v.z, QUIET, W.x, W.z, 0.31, head, last, 460, V.quietPale ?? 0.17, 0.35, V.quiet, 0.72), cut = t - V.cutAt, from = t - V.calmFrom; if (cut < 0) one(4000 + t, 0); else { if (cut < 460 && V.cutHead > cut) one(V.cutHead > 1e8 ? 4000 + t : V.cutHead, cut); if (from > 0) one(from > 460 ? 4000 + t : from, 0); } }
    for (const B of V.blows) { const q = t - B.t0; if (q <= -1.5) continue;
      if (q < 9) this._plume(s, c, B.x, B.y - 150, B.z, { high: 560 * B.k, slow: 4, wind: 14, hold: 9, r0: B.r * 0.75, grow: 0.42, spread: 0.2 }, W.x, W.z, B.seed, q + 1.5, Math.max(0, q), 11, 0.66, 0, Math.min(1, Math.max(0, 1 - q / 1.6)), 0.7);      // (the white puff before it)
      if (q > 0) this._plume(S, c, B.x, B.y - 120, B.z, B.P, W.x, W.z, B.seed, q, Math.max(0, t - B.stop) * 0.35, 150, 0.040, B.k * (0.42 + 0.42 * Math.exp(-q / 9)), Math.max(0, 1 - Math.max(0, t - B.stop) / 48), 0); }
    for (const o of V.steams) this._plume(s, c, o.x, o.y, o.z, o, W.x, W.z, o.seed, o.stays ? 4000 + t : t - o.t0, Math.max(0, t - o.t1), o.life, o.pale, o.heat, o.k, o.soft ?? 0.8);
    // where a rock comes down: black earth thrown up, and the smoke of it
    for (const b of V.bombs) if (b.fell && Math.abs(near(b.x1 - c.x)) + Math.abs(near(b.z1 - c.z)) < 9000 && s.n < 20) this._plume(s, c, b.x1, b.y1 - 6, b.z1, b.y1 < 1 ? { high: 120 + b.r * 6, slow: 1.6, wind: 7, hold: 6, r0: b.r * 1.6, grow: 0.24, spread: 0.2 } : { high: 110 + b.r * 7, slow: 2.2, wind: 8, hold: 7, r0: b.r * 1.9, grow: 0.34, spread: 0.25 }, W.x, W.z, b.seed, t - b.t1, Math.max(0, t - b.t1 - 1.3), 15, b.y1 < 1 ? 0.7 : 0.11, b.y1 < 1 ? 0 : 0.8, 1, 0.35);
    for (const j of V.jets) { const q = t - j.t0; if (q > -j.wait * 0.7) this._plume(s, c, j.x, 0, j.z, { high: 210 * j.k, slow: 7, wind: 9, hold: 10, r0: j.r * (0.7 + 0.5 * Math.min(1, (q + j.wait) / j.wait)), grow: 0.75, spread: 0.35 }, W.x, W.z, j.seed, q + j.wait * 0.7, Math.max(0, q - 7) * 0.3, 30, 0.86, 0, Math.min(1, Math.max(0, (24 - q) / 14)), 0.8); if (q > 2.5) this._plume(s, c, j.x, 10, j.z, { high: j.high * 0.72, slow: 3.6, wind: 11, hold: 9, r0: j.r * 0.40, grow: 0.36, spread: 0.3 }, W.x, W.z, j.seed + 0.37, q - 2.0, Math.max(0, q - 8) * 0.3, 26, 0.09, 0, 0.95 * Math.min(1, (q - 2.5) / 2, Math.max(0, (20 - q) / 11)), 0.75); }
    // over a wall of fire: a row of columns, black, red from beneath, leaning on one another with the wind; none where it has a gap. Drawn from the ends in, to where it is nearest to the eye
    { const w = V.curtains[0]; if (w && w.k > 0.02 && w.points.length > 1) { const Q = V.constructor.lengths(w), P = w.points, long = Q[Q.length - 1], n = Math.min(ROW, Math.max(2, Math.round(long / 400))), at = i => { const l = long * (i + 0.5 + 0.28 * Math.sin(i * 7.3 + 1)) / n; let j = 1; while (j < P.length - 1 && Q[j] < l) j++; const f = (l - Q[j - 1]) / (Q[j] - Q[j - 1]); _at.l = l; _at.x = P[j - 1][0] + (P[j][0] - P[j - 1][0]) * f; _at.z = P[j - 1][1] + (P[j][1] - P[j - 1][1]) * f; _at.y = P[j - 1][2] ?? 0; return Math.abs(near(_at.x - c.x)) + Math.abs(near(_at.z - c.z)); };
      let lo = 0, hi = n - 1; while (lo <= hi) { const i = at(lo) > at(hi) ? lo++ : hi--; at(i); const k = (V.wallAt(w, _at.l - 140) + 2 * V.wallAt(w, _at.l) + V.wallAt(w, _at.l + 140)) / (4 * w.high); if (k > 0.03) { const own = COALS[i]; this._plume(s, c, _at.x, _at.y + w.high * 0.15, _at.z, own, W.x, W.z, 0.137 * i + 0.05, 4000 + t, 0, own.life, 0.045, 0.75 * k, Math.min(1, k * 1.15), 0.45); } } } }
    this._done(S, this.greatMesh, c, c.y > v.y + 1100); this.hideMesh.visible = this.greatMesh.visible && (V.blows.length > 0 || S.near < 3000); this._done(s, this.smallMesh, c, c.y > 500);
    // the rocks and the fingers
    const a = this.tails.array; let n = 0; const put = (x, y, z, t0, vx, vy, vz, fly, r, tail, g, kind) => { if (n >= TAILS) return; const o = n++ * 12; a[o] = c.x + near(x - c.x); a[o + 1] = y; a[o + 2] = c.z + near(z - c.z); a[o + 3] = t0 - lap; a[o + 4] = vx; a[o + 5] = vy; a[o + 6] = vz; a[o + 7] = fly; a[o + 8] = r; a[o + 9] = tail; a[o + 10] = g; a[o + 11] = kind; };
    for (const b of V.bombs) if (t > b.t0) put(b.x0, b.y0, b.z0, b.t0, b.vx, b.vy, b.vz, b.t1 - b.t0, b.r, 9, G, Math.min(0.98, b.seed));
    for (const j of V.jets) if (t > j.t0) for (let i = 0; i < 46; i++) { const h = k => { const v = Math.sin((i + 1) * 12.9898 + k * 78.233 + j.seed * 311.7) * 43758.5453; return v - Math.floor(v); }, up = Math.sqrt(2 * 34 * j.high * (0.22 + 0.88 * h(1) * h(1))), an = h(2) * 6.2832, out = up * (0.03 + 0.62 * h(3) * h(3) * Math.max(0, 1.12 - up / Math.sqrt(2 * 34 * j.high * 1.05)) + 0.07 * h(4)); put(j.x + Math.cos(an) * j.r * 0.25, -5, j.z + Math.sin(an) * j.r * 0.25, j.t0 + 2.6 * h(5) * h(5) + 0.4 * h(6), Math.cos(an) * out, up, Math.sin(an) * out, 1.12 * up / 34, 8 + 13 * h(7), 7, 34, 1 + Math.min(0.98, h(8))); }
    // the fountains, six pointed marks of light in all, and the wall
    const F = V.fountains, U = this.u, nf = Math.min(FOUNT, F.length), wall = V.curtains[0], walled = wall && wall.k > 0.02 && wall.points.length > 1; for (let i = 0; i < nf; i++) { const f = F[i]; U.uFount.value[i].set(c.x + near(f.x - c.x), f.y, c.z + near(f.z - c.z), f.high); U.uHow.value[i].set(f.wide, f.k, f.t0 - lap, f.t1 > 1e8 ? 1e9 : f.t1 - lap); }
    const clots = nf || walled; this.clots.visible = !!clots; this.wall.visible = !!walled; this.bank.visible = false; if (clots) { const own1 = walled ? (nf ? 300 : 0) : Math.min(CLOTS, nf * 420); U.uShare.value.set(own1, Math.max(1, nf)); this.clots.geometry.instanceCount = walled ? CLOTS : own1; if (!walled) U.uWall.value.y = 0; }
    if (walled) { const S = V.constructor.lengths(wall), P = wall.points, m = Math.min(PATH, P.length); for (let i = 0; i < PATH; i++) { const j = Math.min(i, m - 1), p = P[j]; U.uPath.value[i].set(c.x + near(p[0] - c.x), p[2] ?? 0, c.z + near(p[1] - c.z), i < m ? S[j] : S[m - 1] + 1e6 + i); } for (let i = 0; i < GAPS; i++) { const q1 = wall.gaps[i]; U.uGap.value[i].set(q1 ? q1[0] : 0, q1 ? q1[1] : 0); } U.uWall.value.set(wall.high, wall.k, S[m - 1], wall.seed); }
    // lightning: the newest stroke
    const b1 = V.bolts.at(-1); if (b1 && b1 !== this.drawn) this._crook(b1); const fl = b1 ? flashAt((t - b1.t0) / (b1.slow ?? 1)) : 0; this.flash = fl; this.boltMesh.visible = fl > 0.01; if (b1) { const x = c.x + near(b1.a.x - c.x), z = c.z + near(b1.a.z - c.z), mx = near(b1.b.x - b1.a.x) / 2, mz = near(b1.b.z - b1.a.z) / 2; this.boltU.uAt.value.set(x, b1.a.y, z); this.boltU.uGlow.value = 26 * fl; this.boltAt.value.set(x + mx, (b1.a.y + b1.b.y) / 2, z + mz, 9 * fl); } else this.boltAt.value.w = 0;
    { const B = V.blows.at(-1), q = B ? t - B.t0 : -1; this.ring.visible = q > 0 && q < 5.5; if (this.ring.visible) U.uRing.value.set(c.x + near(B.x - c.x), B.y + 80, c.z + near(B.z - c.z), q); }
    this.tailMesh.visible = n > 0; this.tailMesh.geometry.instanceCount = n; if (n) { this.tails.clearUpdateRanges(); this.tails.addUpdateRange(0, n * 12); this.tails.needsUpdate = true; }
  }
  // a stroke from a to b: it wanders, each piece going on from where the last had strayed to, and is drawn home at the end; a few arms that give out in the air
  _crook(s) {
    this.drawn = s; const A = this.bA, B = this.bB, Wd = this.bW, R = () => Math.random() - 0.5, tx = near(s.b.x - s.a.x), ty = s.b.y - s.a.y, tz = near(s.b.z - s.a.z), long = Math.hypot(tx, ty, tz) || 1; let n = 0; const put = (x, y, z, u, v, w, k) => { if (n < BOLT) { A.setXYZ(n, x, y, z); B.setXYZ(n, u, v, w); Wd.setX(n, 10 + k); n++; } };
    const run = (px, py, pz, ex, ey, ez, pieces, wide, thin, forks) => { const fx = px, fy = py, fz = pz, j = Math.hypot(ex - px, ey - py, ez - pz) / pieces * 0.8; let wx = 0, wy = 0, wz = 0; for (let i = 1; i <= pieces; i++) { const q = i / pieces, home = i === pieces ? 0 : 1; wx = (wx * 0.82 + R() * 2 * j) * home; wy = (wy * 0.82 + R() * j) * home; wz = (wz * 0.82 + R() * 2 * j) * home; const x = fx + (ex - fx) * q + wx, y = fy + (ey - fy) * q + wy, z = fz + (ez - fz) * q + wz; put(px, py, pz, x, y, z, wide * (1 - thin * q)); px = x; py = y; pz = z; if (forks && (i === 6 || i === 12 || i === 19)) run(px, py, pz, px + tx * 0.25 + R() * long * 0.6, py + ty * 0.25 + R() * long * 0.3, pz + tz * 0.25 + R() * long * 0.6, 8, 0.17, 0.8, false); } };
    run(0, 0, 0, tx, ty, tz, 28, 0.42, 0.2, true); for (; n < BOLT; n++) { A.setXYZ(n, 0, 0, 0); B.setXYZ(n, 0, 0, 0); Wd.setX(n, 0); } A.needsUpdate = B.needsUpdate = Wd.needsUpdate = true;
  }
  warm(on) { for (const m of this.meshes) m.visible = on; }
}
export const SHADERS = [['column of ash', PLUME_VERT, PLUME_FRAG], ['column of ash, what it hides', PLUME_VERT, DEPTH_FRAG], ['rocks and their tails', TAIL_VERT, TAIL_FRAG], ['lava that flies', CLOT_VERT, CLOT_FRAG], ['the wall of fire', WALL_VERT, WALL_FRAG], ['smoke over the wall of fire', BANK_VERT, BANK_FRAG], ['shock in the air', RING_VERT, RING_FRAG]];
