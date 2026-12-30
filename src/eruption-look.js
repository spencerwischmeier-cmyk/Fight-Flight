// What is seen of the mountain that can blow (src/eruption.js has the plain numbers; SMOKE, round 43). Everything follows from the clock: nothing is kept from frame to frame, nothing is built while he flies.
//   plumes   a column of ash or steam is one body: half a tube, always the half that is turned to the eye, bent as the wind bends it, with the face of a real slab of boiling soot on it (art/boil.webp, which the game has already). The soot rises
//            with the smoke, grows with it by going over into larger bulges, and stands out of the tube, so that the outline is its own. Two draws: the great column fine, everything smaller coarse
//   tails    the rocks with their tails of smoke, and the black fingers of a jet out of the sea: a ribbon along the way each has flown, worked out on the chip. One draw
//   clots    fountains and curtains of lava: lumps that fly, stretch and go dark. One draw
//   bolt     lightning. One draw for a third of a second
import { AIR_GLSL } from './air.js';
import { FAR_PARS, lights } from './effects.js';
import { wantBoil } from './boil-picture.js';
import { BOMBS, G, near, riseOf, driftOf, QUIET, SMOKE, SOUND } from './eruption.js';

const PLUME_VERT = /* glsl */`
attribute vec4 aFoot, aRise, aBlow, aAge, aLook;      // foot, half its width there; how high, how soon (s), wider for each metre risen, for each metre blown; the wind (x, z), seconds before it has it, seed; age of its head, of its last, how old it gets, the eye's bearing; how pale, how hot, how much, how soft
uniform float uHazeB; uniform vec3 uSunDir;
varying vec4 vAt, vHow; varying vec3 vSun, vUp, vLeft, vFlash; varying vec4 vEnd; varying float vDist;
uniform vec4 uBolt; uniform sampler2D uBoil;
${AIR_GLSL}
vec3 way(float a) { float d = a - aBlow.z * (1.0 - exp(-a / aBlow.z)); return aFoot.xyz + vec3(aBlow.x * d, aRise.x * (1.0 - exp(-a / aRise.y)), aBlow.y * d); }
float gone(float a) { return aRise.x * (1.0 - exp(-a / aRise.y)) + length(aBlow.xy) * (a - aBlow.z * (1.0 - exp(-a / aBlow.z))); }
void main() {
  gl_Position = vec4(0.0, 0.0, 2.0, 1.0); float A = min(aAge.x, aAge.z), B = max(aAge.y, 0.0); if (A <= B + 0.05 || aLook.z < 0.02) return;
  // (the corners lie evenly along its length, not along its age)
  float l0 = gone(B), l1 = gone(A), want = mix(l0, l1, position.y), lo = B, hi = A; for (int i = 0; i < 9; i++) { float m = 0.5 * (lo + hi); if (gone(m) < want) lo = m; else hi = m; } float age = 0.5 * (lo + hi), e = 0.06 + 0.01 * age;
  vec3 p = way(age), go = (way(age + e) - way(max(age - e, 0.0))) / (age + e - max(age - e, 0.0)); float V = max(length(go), 0.5); vec3 along = go / V;
  float run = want, risen = p.y - aFoot.y, blown = run - risen, w = aFoot.w * (0.62 + 0.38 * min(1.0, age / 2.5)) + aRise.z * risen + aRise.w * blown, seed = aBlow.w * 40.0, ph = (aAge.x - age) * 0.21 + seed;
  w *= 1.0 + 0.11 * sin(ph * 2.1) + 0.08 * sin(ph * 4.7 + 1.3);
  // its head is round, and rolls out wider than what follows
  float R = w * 1.15, left = l1 - run, cap = aAge.x < aAge.z ? 1.0 : 0.0, round1 = left < R ? sqrt(max(1.0 - (1.0 - left / R) * (1.0 - left / R), 0.0)) : 1.0, q1 = (left - 1.0 * R) / (0.9 * R); w *= mix(1.0, round1, cap) * (1.0 + 0.34 * cap * exp(-q1 * q1) * (1.0 - aLook.w));
  vec3 to = cameraPosition - p; float d0 = length(to); to /= d0; vec3 side = cross(along, to); float f = max(length(side), 1e-3); side /= f;
  vec3 all = way(mix(B, A, 0.8)) - way(B), over1 = cross(all, cameraPosition - way(mix(B, A, 0.3))); over1 /= max(length(over1), 1e-3); if (dot(side, over1) < 0.0) side = -side; side = normalize(mix(over1, side, 0.35 + 0.65 * smoothstep(0.25, 0.7, f))); vec3 face = normalize(cross(side, along)); if (dot(face, to) < 0.0) face = -face;
  float th = position.x * 1.80; vec3 N = face * cos(th) + side * sin(th), T = side * cos(th) - face * sin(th);
  // the picture lies still on the smoke while the eye goes round it
  float az = atan(to.z, to.x) - aAge.w; az = aAge.w + az - 6.2831853 * floor(az / 6.2831853 + 0.5); float turn = dot(side, vec3(-to.z, 0.0, to.x)) > 0.0 ? 1.0 : -1.0;
  float rate = (aRise.x / aRise.y + length(aBlow.xy)) / (2.3 * aFoot.w), M = V / rate, big = clamp(log2(2.3 * w / M), 0.0, 7.0), L = floor(big), fr = smoothstep(0.15, 0.85, big - L);
  vAt = vec4((th * turn + az * along.y * along.y) * w / M * turn, (aAge.x - age) * rate, big, aBlow.w * 3.0);
  float k = exp2(-L), h = textureLod(uBoil, vAt.xy * k + vec2(0.37, 0.61) * L + vAt.w, 4.0).a, h2 = textureLod(uBoil, vAt.xy * k * 0.5 + vec2(0.37, 0.61) * (L + 1.0) + vAt.w, 4.0).a; h = mix(h, h2, fr);
  float foot1 = smoothstep(0.0, 1.2, run / aFoot.w); p += N * w * (1.0 + (h - 0.44) * mix(0.95, 0.70, aLook.w) * foot1);
  vDist = length(cameraPosition - p); vec3 eye = (cameraPosition - p) / vDist; float old = smoothstep(0.30, 1.0, age / aAge.z);
  vHow = vec4(dot(N, eye), old, aLook.x, aLook.z * smoothstep(0.5, 1.6, vDist / w) * (aAge.y > 0.0 ? smoothstep(-6.0, 14.0, age - B) : 1.0));
  vEnd = vec4(run / (aFoot.w * 3.4), aLook.y, aLook.w, risen / (0.4 * aFoot.w));
  vSun = vec3(dot(uSunDir, T), dot(uSunDir, along), dot(uSunDir, N)); vUp = vec3(T.y, along.y, N.y);
  vLeft = airLeft(uHazeB * vDist * airShare(cameraPosition.y, p.y), thinAir(vDist, cameraPosition.y));
  vec3 b = uBolt.xyz - p; float b2 = dot(b, b); vFlash = vec3(0.62, 0.66, 1.0) * uBolt.w * (0.35 + max(dot(N, b) / sqrt(b2 + 1.0), 0.0)) * 90000.0 / (b2 + 90000.0);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const PLUME_FRAG = /* glsl */`
uniform sampler2D uBoil; uniform vec3 uSmokeSun, uSmokeSky, uHaze; uniform float uFireK, uGlow;
varying vec4 vAt, vHow; varying vec3 vSun, vUp, vLeft, vFlash; varying vec4 vEnd; varying float vDist;
${FAR_PARS}
vec4 boil(vec2 p, vec2 gx, vec2 gy, float L, float f, float s) {
  float k = exp2(-L) * s; vec4 t = textureGrad(uBoil, p * k + vec2(0.37, 0.61) * L + vAt.w, gx * k, gy * k);
  if (f > 0.0) { k *= 0.5; t = mix(t, textureGrad(uBoil, p * k + vec2(0.37, 0.61) * (L + 1.0) + vAt.w, gx * k, gy * k), f); } return t;
}
void main() {
  if (vHow.w < 0.02) discard; vec2 p = vAt.xy, gx = dFdx(p), gy = dFdy(p); float L = floor(vAt.z), f = smoothstep(0.15, 0.85, vAt.z - L), old = vHow.y, soft1 = vEnd.z;
  vec4 A = boil(p, gx, gy, L, f, 1.0), C = boil(p + (A.rg - 0.5) * 0.08, gx, gy, L, f, 3.7); float h = A.a * 0.70 + C.a * 0.30, m = A.b + (C.b - 0.5) * 0.75; vec2 lean = (A.rg - 0.50196) * 2.0 + (C.rg - 0.50196) * 1.25;
  if (vDist < 4200.0) { vec4 D = boil(p + (C.rg - 0.5) * 0.03, gx, gy, L, f, 13.1); float fine = 1.0 - smoothstep(2200.0, 4200.0, vDist); m += (D.b - 0.5) * 0.55 * fine; lean += (D.rg - 0.50196) * 0.8 * fine; h += (D.a - 0.5) * 0.10 * fine; }
  float in1 = vHow.x * 1.25 + (h - 0.40) * (0.85 + 0.3 * soft1) + 0.02 - old * old * (0.35 + 0.9 * (0.62 - h)), soft = mix(0.16, 0.55, soft1) + 0.5 * old * old;
  float a = smoothstep(0.0, soft, in1 - (1.0 - min(vHow.w, 1.0)) * 0.5) * (1.0 - 0.80 * old * old) * mix(1.0, 0.86, soft1) * smoothstep(-0.2, 1.0, vEnd.w + (h - 0.5)); a = min(a * min(1.0, vHow.w * 1.6), 0.992); if (a < 0.006) discard;
  // the light: on the whole of it, round as it is, and on each bulge; and in every crease its shade
  float body = clamp(0.34 + 0.80 * vSun.z + 0.12 * vSun.y, 0.03, 1.0), rim = max(-vSun.z, 0.0), crease = smoothstep(0.12, 0.62, h) * 0.80 + 0.20;
  float sun = body * max(m * 1.30 - 0.12 + 1.45 * dot(lean, vSun.xy) + 0.34 * vSun.z * (h - 0.2), 0.0) * crease + rim * rim * (1.0 - a) * 1.2, sky = (m * (0.95 + 0.42 * vUp.z) + 0.55 * dot(lean, vUp.xy)) * crease;
  float night = 1.0 - smoothstep(0.12, 0.30, uSmokeSky.g), pale = vHow.z, shade = pale * (1.0 + 0.7 * old * (1.0 - pale)) * mix(1.0, mix(3.0, 1.0, pale), night);
  vec3 hue = mix(vec3(1.0, 0.925, 0.84), vec3(1.0), smoothstep(0.15, 0.6, pale)), skyL = mix(uSmokeSky, vec3(dot(uSmokeSky, vec3(0.25, 0.60, 0.15))), 0.35);
  vec3 col = shade * hue * (uSmokeSun * sun * 1.55 + skyL * max(sky, 0.03) * 1.30 + vFlash * max(m * 0.9 + 0.5 * dot(lean, vec2(0.3, -0.6)), 0.05));
  // the fire that is still in it, down in the creases of its foot, and its light on the bulges over them
  float near1 = exp(-vEnd.x), T = clamp(near1 * vEnd.y * 0.95 + (0.40 - m) * 1.9 + (0.34 - h) * 1.3 - 0.30, 0.0, 1.1) * smoothstep(0.02, 0.25, near1 * vEnd.y);
  vec3 glow = vec3(12.0, 4.6, 0.7) * pow(vec3(T), vec3(1.8, 2.8, 4.0)) * vec3(1.0, 0.45 + 0.55 * uFireK, uFireK * uFireK) * uFireK, lit = vec3(1.0, 0.30, 0.09) * vEnd.y * near1 * uFireK * (0.10 + 0.55 * max(0.5 * m - lean.y * 0.8, 0.0)) * mix(0.35, 1.0, night); col *= 1.0 - 0.85 * min(1.0, glow.r * 0.4);
  gl_FragColor = vec4(mix(uHaze, col + lit, vLeft) * a + glow * vLeft * a, a) * (1.0 - cloudInFront(vDist));
}`;

// A half tube: `round` pieces across, `up` along; and its triangles in both orders, from the foot up and from the head down (what is nearer has to come last)
function tube(T, round, up, most) {
  const g = new T.InstancedBufferGeometry(), P = [], X = [], Y = []; for (let j = 0; j <= up; j++) for (let i = 0; i <= round; i++) P.push(i / round * 2 - 1, j / up, 0);
  const quad = (O, i, j) => { const a = j * (round + 1) + i, b = a + 1, c = a + round + 1, d = c + 1; O.push(a, b, d, a, d, c); }; for (let j = 0; j < up; j++) for (let i = 0; i < round; i++) quad(X, i, j); for (let j = up - 1; j >= 0; j--) for (let i = 0; i < round; i++) quad(Y, i, j);
  const Kind = P.length / 3 > 65535 ? Uint32Array : Uint16Array; g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); const from = new T.BufferAttribute(new Kind(X), 1), back = new T.BufferAttribute(new Kind(Y), 1); g.setIndex(from);
  const data = new T.InstancedInterleavedBuffer(new Float32Array(most * 20), 20).setUsage(T.DynamicDrawUsage); ['aFoot', 'aRise', 'aBlow', 'aAge', 'aLook'].forEach((k, i) => g.setAttribute(k, new T.InterleavedBufferAttribute(data, 4, i * 4))); g.instanceCount = 0;
  return { g, data, from, back, most, n: 0 };
}

const TAILS = BOMBS + 90, SEG = 14;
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
    float w = kind > 0.5 ? aHow.x * (0.35 + 0.50 * pow(age, 0.75)) * (1.0 - 0.55 * smoothstep(0.25, 0.0, position.y)) : aHow.x * 1.0 + 9.0 * pow(age, 0.75) + aHow.x * 0.7 * pow(age, 0.6); w *= smoothstep(-0.001, 0.06, position.y) * 0.6 + 0.4; w = max(w, vDist * 0.0011);
    p = c + vec3(uWindOf.x, 0.0, uWindOf.y) * age * 0.55 + vec3(0.0, kind > 0.5 ? 0.0 : 1.5 * age, 0.0) + side * position.x * w;
    vAt = vec4(position.x, s * length(aWay.xyz) / (aHow.x * 3.0 + 70.0) + seed, seed, position.y); vHow = vec4(age, (1.0 - smoothstep(0.55, 1.0, position.y)) * (kind > 0.5 ? 1.0 - smoothstep(0.5, 1.6, over / aHow.y) : exp(-age / (aHow.y * 0.55))) * smoothstep(0.04, 0.30, f + 0.1), kind, clamp((over > 0.0 ? 1.0 - over * 1.2 : 1.0), 0.0, 1.0));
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
  vec4 A = texture2D(uBoil, vec2(vAt.x * 0.20 + vAt.z, vAt.y)), B = texture2D(uBoil, vec2(vAt.x * 0.46 + vAt.z * 1.3, vAt.y * 2.6)); float h = A.a * 0.6 + B.a * 0.4, m = A.b + (B.b - 0.5) * 0.6, c = abs(vAt.x), old = smoothstep(0.0, 9.0, vHow.x);
  float finger = step(0.5, vHow.z), a = smoothstep(0.0, 0.20 + 0.45 * old, 0.72 - c + (h - 0.46) * (0.7 + 0.5 * old) - (1.0 - vHow.y) * 0.55) * smoothstep(0.0, 0.25, vHow.y) * mix(0.94, 0.99, finger); if (a < 0.006) discard;
  float white = finger * clamp(smoothstep(0.16, 0.0, vAt.w) * 1.2 + smoothstep(0.50, 0.95, c + (h - 0.5) * 0.7) * 0.75 * smoothstep(0.0, 2.5, vHow.x) , 0.0, 1.0), pale = mix(mix(0.055, 0.12, old) * mix(1.0, 2.4, night), 0.80, white);
  vec3 col = pale * mix(vec3(1.0, 0.92, 0.84), vec3(1.0), white) * (uSmokeSun * max(m * 1.2 - 0.05 + (A.g - 0.5) * 1.6 + (0.5 - c) * 0.3, 0.0) + uSmokeSky * m * 1.4); float T = (1.0 - finger) * exp(-vHow.x * 1.9) * vHow.w * clamp(1.25 - c * 1.1 - h * 0.5, 0.0, 1.0);
  gl_FragColor = vec4(mix(uHaze, col, vLeft) * a + fire * T * T * vLeft * a, a) * (1.0 - cloudInFront(vDist));
}`;

const OVER = T => ({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor });

export class EruptionLook {
  // T: three.js; far: the uniforms every smoke has (game.combat.jet.far); group: where to hang it; own(thing): given back with the country
  constructor({ T, far, group, own, volcano, sunDir }) {
    this.T = T; this.V = volcano; this.boltAt = { value: new T.Vector4(0, 0, 0, 0) }; this.now = { value: 0 }; this.meshes = [];
    const base = { ...far, ...lights(far), uBoil: wantBoil(), uSunDir: sunDir ?? far.uSunDir, uBolt: this.boltAt, uNow: this.now, uWindOf: { value: new T.Vector2(volcano.wind.x * 8, volcano.wind.z * 8) } };
    const add = (name, g, vertexShader, fragmentShader, order, more = {}) => { const m = new T.Mesh(g, own(new T.ShaderMaterial({ name, uniforms: base, vertexShader, fragmentShader, side: T.FrontSide, ...OVER(T), ...more }))); m.name = name; m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = order; m.visible = false; group.add(m); own(g); this.meshes.push(m); return m; };
    this.great = tube(T, 44, 112, 3); this.greatMesh = add('column of ash', this.great.g, PLUME_VERT, PLUME_FRAG, 3.2);
    this.small = tube(T, 18, 36, 26); this.smallMesh = add('steam and smoke', this.small.g, PLUME_VERT, PLUME_FRAG, 3.3);
    const g = new T.InstancedBufferGeometry(), P = [], X = []; for (let j = 0; j <= SEG; j++) for (const i of [-1, 1]) P.push(i, Math.pow(j / SEG, 1.4), 0); for (let j = 0; j < SEG; j++) { const a = j * 2; X.push(a, a + 1, a + 3, a, a + 3, a + 2); } const o = P.length / 3; P.push(-1, -1, 1, 1, -1, 1, 1, 1, 1, -1, 1, 1); X.push(o, o + 1, o + 2, o, o + 2, o + 3);
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setIndex(X); this.tails = new T.InstancedInterleavedBuffer(new Float32Array(TAILS * 12), 12).setUsage(T.DynamicDrawUsage); ['aFrom', 'aWay', 'aHow'].forEach((k, i) => g.setAttribute(k, new T.InterleavedBufferAttribute(this.tails, 4, i * 4))); g.instanceCount = 0;
    this.tailMesh = add('rocks and their tails', g, TAIL_VERT, TAIL_FRAG, 3.4, { side: T.DoubleSide }); this.rows = [];
  }
  _plume(S, c, x, y, z, P, wx, wz, seed, head, last, life, pale, heat, much, soft) {
    if (S.n >= S.most || much < 0.02 || head <= last) return; const a = S.data.array, o = S.n++ * 20, X = c.x + near(x - c.x), Z = c.z + near(z - c.z); let az = Math.atan2(c.z - Z, c.x - X);
    a[o] = X; a[o + 1] = y; a[o + 2] = Z; a[o + 3] = P.r0; a[o + 4] = P.high; a[o + 5] = P.slow; a[o + 6] = P.grow; a[o + 7] = P.spread; a[o + 8] = wx * P.wind; a[o + 9] = wz * P.wind; a[o + 10] = P.hold; a[o + 11] = seed;
    a[o + 12] = head; a[o + 13] = last; a[o + 14] = life; a[o + 15] = az; a[o + 16] = pale; a[o + 17] = heat; a[o + 18] = much; a[o + 19] = soft;
  }
  _done(S, mesh, c, up) { S.g.instanceCount = S.n; mesh.visible = S.n > 0; if (!S.n) return; S.data.clearUpdateRanges(); S.data.addUpdateRange(0, S.n * 20); S.data.needsUpdate = true; const want = up ? S.from : S.back; if (S.g.index !== want) S.g.setIndex(want); }
  see(camera) {
    const V = this.V, t = V.t, c = camera.position, W = V.wind, S = this.great, s = this.small; this.now.value = t % 4096; const lap = t - this.now.value; S.n = s.n = 0;
    // the great ones: Old Smoke's own quiet plume, which stands over the island on every day, and what blows out of it. When it blows, the quiet one is cut off at the vent and drifts away
    let since = 1e9, high = 0; for (const B of V.blows) { const q = t - B.t0; if (q > -1.5 && B.x === V.vent.x) since = Math.min(since, q + 1.5); }
    const v = V.vent; if (V.quiet > 0) { const back = V.blows.length ? since : 1e9; this._plume(S, c, v.x, v.y - 170, v.z, QUIET, W.x, W.z, 0.31, 4000 + t, back < 1e8 ? back : 0, 260, V.quietPale ?? 0.42, 0.55, V.quiet, 0.85); }
    for (const B of V.blows) { const q = t - B.t0; if (q <= -1.5) continue;
      if (q < 9) this._plume(s, c, B.x, B.y - 60, B.z, { high: 520 * B.k, slow: 5, wind: 14, hold: 9, r0: B.r * 0.5, grow: 0.42, spread: 0.2 }, W.x, W.z, B.seed, q + 1.5, Math.max(0, q), 11, 0.80, 0, 1, 0.7);      // (the white puff before it)
      if (q > 0) this._plume(S, c, B.x, B.y - 120, B.z, B.P, W.x, W.z, B.seed, q, Math.max(0, t - B.stop) * 0.35, 150, 0.060, B.k * (0.45 + 0.55 * Math.exp(-q / 14)), Math.max(0, 1 - Math.max(0, t - B.stop) / 70), 0); }
    for (const o of V.steams) this._plume(s, c, o.x, o.y, o.z, o, W.x, W.z, o.seed, o.stays ? 4000 + t : t - o.t0, Math.max(0, t - o.t1), o.life, o.pale, o.heat, o.k, 0.8);
    // where a rock comes down: black earth thrown up, and the smoke of it
    for (const b of V.bombs) if (b.fell) this._plume(s, c, b.x1, b.y1 - 6, b.z1, b.y1 < 1 ? { high: 120 + b.r * 6, slow: 1.6, wind: 7, hold: 6, r0: b.r * 1.6, grow: 0.24, spread: 0.2 } : { high: 110 + b.r * 7, slow: 2.2, wind: 8, hold: 7, r0: b.r * 1.9, grow: 0.34, spread: 0.25 }, W.x, W.z, b.seed, t - b.t1, Math.max(0, t - b.t1 - 1.3), 15, b.y1 < 1 ? 0.7 : 0.11, b.y1 < 1 ? 0 : 0.8, 1, 0.35);
    for (const j of V.jets) { const q = t - j.t0; if (q > -j.wait * 0.7) this._plume(s, c, j.x, 0, j.z, { high: 240 * j.k, slow: 8, wind: 10, hold: 10, r0: j.r * (0.6 + 0.4 * Math.min(1, (q + j.wait) / j.wait)), grow: 0.55, spread: 0.3 }, W.x, W.z, j.seed, q + j.wait * 0.7, Math.max(0, q - 7), 26, 0.86, 0, 1, 0.8); }
    this._done(S, this.greatMesh, c, c.y > v.y + 1100); this._done(s, this.smallMesh, c, c.y > 500);
    // the rocks and the fingers
    const a = this.tails.array; let n = 0; const put = (x, y, z, t0, vx, vy, vz, fly, r, tail, g, kind) => { if (n >= TAILS) return; const o = n++ * 12; a[o] = c.x + near(x - c.x); a[o + 1] = y; a[o + 2] = c.z + near(z - c.z); a[o + 3] = t0 - lap; a[o + 4] = vx; a[o + 5] = vy; a[o + 6] = vz; a[o + 7] = fly; a[o + 8] = r; a[o + 9] = tail; a[o + 10] = g; a[o + 11] = kind; };
    for (const b of V.bombs) if (t > b.t0) put(b.x0, b.y0, b.z0, b.t0, b.vx, b.vy, b.vz, b.t1 - b.t0, b.r, 9, G, Math.min(0.98, b.seed));
    for (const j of V.jets) if (t > j.t0) for (let i = 0; i < 18; i++) { const h = k => { const v = Math.sin((i + 1) * 12.9898 + k * 78.233 + j.seed * 311.7) * 43758.5453; return v - Math.floor(v); }, up = Math.sqrt(2 * 34 * j.high * (0.45 + 0.6 * h(1))), an = h(2) * 6.2832, out = up * (0.04 + 0.34 * h(3) * h(3) + 0.1 * h(4)); put(j.x + Math.cos(an) * j.r * 0.25, -5, j.z + Math.sin(an) * j.r * 0.25, j.t0 + 1.6 * h(5) * h(5) + 0.4 * h(6), Math.cos(an) * out, up, Math.sin(an) * out, 2 * up / 34, 20 + 26 * h(7), 7, 34, 1 + Math.min(0.98, h(8))); }
    this.tailMesh.visible = n > 0; this.tailMesh.geometry.instanceCount = n; if (n) { this.tails.clearUpdateRanges(); this.tails.addUpdateRange(0, n * 12); this.tails.needsUpdate = true; }
    void high; void riseOf; void driftOf; void SMOKE; void SOUND;
  }
  warm(on) { for (const m of this.meshes) m.visible = on; }
}
export const SHADERS = [['column of ash', PLUME_VERT, PLUME_FRAG], ['rocks and their tails', TAIL_VERT, TAIL_FRAG]];
