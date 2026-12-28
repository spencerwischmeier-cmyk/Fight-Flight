// The hangar's hall (round 16): a steel shed a man could stand in, round the parked aircraft. Its shape is numbers (hangar-room-shape.js), its light
// was followed through it beforehand (tools/hangarbake.mjs): three lights, each kept by itself, so that they can be switched and coloured apart:
// the lamps over the aircraft, the evening that comes in at the wide gate behind its tail, and the day at the door and the high windows. The
// last two have the colours of the game's own sky: the gate looks toward the sun, the door away from it. The hall is looked at once with a round camera from where the aircraft stands: the polished paint, the
// glass and the floor mirror that picture, so everything stands in one light.
//
// What it costs: eight draw calls (five more than the painted wall it stands in for) and 57,000 triangles, no light and no pass; seen as the choosing page sees it 750 sums and 10.6 looks a point of the
// picture (890 in round 21; `COUNT=1 node tools/hallview.mjs` counts it as it is really taken: the floor and what it mirrors are three quarters of that, what lies outside the gate a thirtieth); about
// 24 MB on the card while the hangar is open, given back when it shuts.
// The clouds, the sea and the land are not to be seen behind the walls. Run by hangar-works.js: `frame()` each drawn frame of the showroom, `leave()` after.
import * as THREE from 'three';
import { game, on } from './game.js';
import { HALL, LAMPS, WINDOWS, shell, furnish, chocks } from './hangar-room-shape.js';
import { crew, crewAhead } from './hangar-room-folk.js';
import { OUTLINES } from './hangar-outlines.js';
import { SUN_GLSL, SUN_ON, SIL, SUN, sunOf, silhouetteSteps, piecesOf } from './hangar-room-sun.js';
import { Runs, runsOf } from './hall-runs.js';

const WARM = [1.0, 0.87, 0.70];      // the glass of the lamps over the aircraft
const SHUT = 0.44;                   // how much of the evening is let in on an aircraft still to be won
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// ---- the shaders' common part: the three lights, the burner's fire, the thin haze in the air with the door's and the lamps' glow in it
const COMMON = /* glsl */`
uniform vec3 uInner, uWarm, uDay; uniform vec3 uFire, uFireAt; uniform mat4 uToStage; uniform sampler2D uGrain, uLight; uniform samplerCube uRoom; uniform float uTime;
varying vec3 vAt, vEye, vAir;
${SUN_GLSL}${SUN_ON}
float grit(vec2 at) { float t = texture2D(uGrain, at).r; return t * t; }      // (0.15 in the middle)
vec3 eyeAt() { return vEye; }      // (the same for the whole picture, as is the haze's own colour: worked out at the corners)
// (round 25: l is what was followed through the hall, over a floor half as pale as this one; what a pale floor and walls throw to and fro after that lifts the dark most)
vec3 kept(vec3 l) { return l * l * 4.0 + 0.11 * l; }
vec3 lamplight(vec3 l) { return uInner * l.r + uWarm * l.g + uDay * l.b; }
vec3 firelight(vec3 p, vec3 n) { if (uFire.r <= 0.0) return vec3(0.0); vec3 w = uFireAt - p; float r2 = dot(w, w); return uFire * (34.0 / (r2 + 9.0)) * (0.12 + 0.88 * max(dot(n, w) / sqrt(r2 + 0.01), 0.0)); }
// (light scattered on the way by the air of the hall: in closed form for one bright place, the gate for whoever looks that way, or else the door)
float glowOf(vec3 e, vec3 d, float far, vec3 at, float wide) { vec3 q = at - e; float b = dot(q, d), h = sqrt(max(dot(q, q) - b * b, 0.0) + wide); return atan(far * h, h * h - (far - b) * b) / h; }      // (the sum of two angles, in one)
vec3 hazed(vec3 c, vec3 e) { vec3 v = vAt - e; float far = length(v); v /= far; float aft = step(0.0, v.z);
  c = mix(c, vAir, 1.0 - exp(-far * 0.0042));
  if (uFire.r > 0.0) c += uFire * (0.05 * glowOf(e, v, far, uFireAt, 6.0));
  c += shaft(e, v, far);
  return c + mix(0.034 * uDay, 0.070 * uWarm, aft) * smoothstep(0.0, 0.35, abs(v.z)) * glowOf(e, v, far, mix(vec3(${((HALL.door[0] + HALL.door[1]) / 2).toFixed(1)}, 4.4, -${HALL.z.toFixed(1)}), vec3(${((HALL.gate[0] + HALL.gate[1]) / 2).toFixed(1)}, 4.2, ${HALL.z.toFixed(1)}), aft), mix(0.5, 9.0, aft)); }
`;
const VERT = /* glsl */`
uniform mat4 uToStage; uniform vec3 uInner, uWarm, uDay; varying vec3 vAt, vEye, vAir;
#define PLACE vec4 wide = modelMatrix * vec4(position, 1.0); vAt = position; vEye = (uToStage * vec4(cameraPosition, 1.0)).xyz; vAir = 0.040 * uInner + 0.030 * uWarm + 0.035 * uDay; gl_Position = projectionMatrix * viewMatrix * wide;
`;

// ---- walls, roof, door leaves
const SHELL_V = VERT + /* glsl */`
attribute vec4 aMet; varying vec2 vLit; varying vec4 vMet; varying vec3 vN;
void main() { vLit = uv; vMet = aMet; vN = normal; PLACE }`;
const SHELL_F = COMMON + /* glsl */`
uniform sampler2D uSheet; varying vec2 vLit; varying vec4 vMet; varying vec3 vN;      // vMet: metres along and up the piece, what it is, how it is turned
void main() {
  vec3 l = kept(texture2D(uLight, vLit).rgb);
  vec2 m = vMet.xy; float kind = vMet.z; vec3 e = eyeAt(), alb;
  vec3 s = texture2D(uSheet, (kind > 1.5 && kind < 2.5 ? m.yx : m) / 4.0 + vec2(vMet.w, 0.0)).rgb;
  float big = grit(m / 27.0 + vMet.w), mid = grit(m / vec2(9.0, 5.3) + vMet.w * 3.0), fine = grit(m / 2.3);
  float grey = dot(s, vec3(0.3, 0.6, 0.1));
  if (kind < 1.5) {                                          // sheet wall over a painted plinth
    alb = mix(vec3(grey), s, 0.75) * vec3(1.06, 1.02, 0.96) * (0.72 + 0.9 * big);
    float y = vAt.y, edge = fwidth(y) + 0.004, plinth = 1.0 - smoothstep(2.32 - edge, 2.32 + edge, y);
    vec3 conc = vec3(0.50, 0.50, 0.47) * (0.62 + 1.5 * fine * mid + 0.55 * big);
    float paint = (1.0 - smoothstep(1.18 - edge, 1.18 + edge, y)) * smoothstep(0.10, 0.17, fine + 0.25 * mid);
    conc = mix(conc, vec3(0.085, 0.135, 0.125) * (0.7 + 1.1 * fine), paint * 0.92);
    conc *= 1.0 - 0.55 * smoothstep(0.75, 0.2, y) * (0.4 + big);                       // (scuffed and splashed near the floor)
    alb = mix(alb * (1.0 - 0.35 * exp(-(y - 2.32) * 1.4) * step(2.32, y)), conc, plinth);
    alb *= 1.0 - 0.4 * smoothstep(0.045, 0.0, abs(y - 2.36));
    // his number, stencilled four metres tall on the wall behind the tail and the wall without windows, and worn with the wall
    if (y > 3.2 && y < 7.9 && (vN.z < -0.5 || vN.x < -0.5)) {
      vec2 q = vec2(vN.z < -0.5 ? 11.2 - vAt.x : vAt.z - 10.5, y - 5.55) * 0.69, a = abs(q + vec2(1.15, 0.0)), b = q - vec2(1.15, 0.0); float pq = 0.7 * edge + 0.01;
      float o = max(max(a.x - 0.85, a.y - 1.5) + 0.25 * max(a.x + a.y - 1.95, 0.0), -max(a.x - 0.40, a.y - 1.05)), v7 = min(max(abs(b.x) - 0.85, abs(b.y - 1.275) - 0.225), max(abs(b.x - 0.16 - 0.36 * b.y) - 0.25, abs(b.y) - 1.5));
      float cut = max(smoothstep(0.05, 0.05 + pq, a.x), step(0.0, -o - 9.0)); float ink = smoothstep(pq, -pq, min(o + 9.0 * (1.0 - cut), v7));
      alb = mix(alb, vec3(0.045, 0.060, 0.070) * (0.6 + 1.6 * fine), 0.82 * ink * smoothstep(0.06, 0.16, fine + 0.3 * mid));
    }
  } else if (kind < 2.5) alb = vec3(grey) * vec3(0.92, 0.95, 1.0) * (0.62 + 0.9 * big) * (0.8 + 0.7 * mid);
  else alb = mix(vec3(grey), s, 0.6) * vec3(0.70, 0.86, 0.98) * (0.55 + 1.1 * mid) * (1.0 - 0.45 * exp(-m.y * 1.1));
  vec3 c = alb * (lamplight(l) + firelight(vAt, vN));
  // the band of clear sheets high in the left wall: milky, ribbed, dirty at the edges, the bars dark against it
  if (kind < 1.5 && vN.x > 0.5) {
    vec2 w = vec2(vAt.z, vAt.y); float band = smoothstep(${WINDOWS.y[0].toFixed(2)}, ${(WINDOWS.y[0] + 0.05).toFixed(2)}, w.y) * smoothstep(${WINDOWS.y[1].toFixed(2)}, ${(WINDOWS.y[1] - 0.05).toFixed(2)}, w.y) * step(abs(w.x), ${WINDOWS.z[1].toFixed(1)});
    float bar = smoothstep(0.03, 0.055, abs(fract(w.x / 1.75) - 0.5) * 1.75), rib = 0.86 + 0.14 * sin(w.x * 41.0) * (1.0 - smoothstep(0.02, 0.08, fwidth(w.x)));
    c = mix(c, uDay * (0.55 + 1.6 * mid + 0.7 * big) * rib * (0.55 + 0.45 * smoothstep(0.0, 0.5, min(w.y - 7.4, 9.5 - w.y))), band * bar);
  }
  gl_FragColor = vec4(hazed(c, e), 1.0);
}`;

// ---- all that stands and hangs
const THINGS_V = VERT + /* glsl */`
attribute vec4 aCol; attribute vec3 aLit; attribute vec4 aGlow; uniform float uTall, uTime; varying vec4 vCol; varying vec3 vL, vN; varying vec4 vGlow;
void main() { vCol = vec4(pow(aCol.rgb, vec3(2.2)), aCol.a); vL = aLit * aLit * 4.0 + 0.11 * aLit; vGlow = aGlow; vN = normal; PLACE
  // (the people shift their weight from foot to foot, each in his own time: which man it is stands in the second number)
  if (aGlow.g > 0.0) { float who = aGlow.g * 255.0, t = uTime + who * 7.3; vec3 lean = vec3(sin(t * 0.47) + 0.5 * sin(t * 1.13), 0.0, sin(t * 0.39 + who) + 0.4 * sin(t * 0.91)) * (0.011 * position.y); gl_Position = projectionMatrix * viewMatrix * (modelMatrix * vec4(position + lean, 1.0)); }
  // (wires, rods and pipes thinner than a pixel: drawn as wide as one, and by so much fainter)
  float half_ = aGlow.b * 0.06, px = gl_Position.w * 1.15 / (projectionMatrix[1][1] * uTall); vGlow.b = 1.0;
  if (half_ > 0.0 && half_ < px) { vGlow.b = half_ / px; gl_Position = projectionMatrix * viewMatrix * (modelMatrix * vec4(position + normal * (px - half_), 1.0)); } }`;
const THINGS_F = COMMON + /* glsl */`
uniform float uLampGlass; varying vec4 vCol; varying vec3 vL, vN; varying vec4 vGlow;
void main() {
  vec3 n = normalize(vN), e = eyeAt(), v = normalize(vAt - e), r = reflect(v, n);
  float g = grit((vAt.xz * (0.4 + abs(n.y)) + vAt.yy * vec2(0.83, 0.61) + n.xz * 0.3) / 1.7), worn = grit((vAt.zy + vAt.x) / 6.1);
  float slope = pow(1.0 - clamp(-dot(v, n), 0.0, 1.0), 5.0), gloss = vCol.a * (0.55 + 1.1 * worn);
  float low = max(dot(n, vec3(uSunAt, 1.0)), 0.0); vec3 sun = low > 0.0 ? uSunIn * (2.6 * low * sunAt(vAt)) : vec3(0.0);
  vec3 c = vCol.rgb * (0.62 + 1.0 * g) * (0.8 + 0.5 * worn) * (lamplight(vL) + sun + firelight(vAt, n));
  c += textureLod(uRoom, r, 5.2 - 4.0 * gloss).rgb * (0.03 * gloss + 0.45 * gloss * slope) * min(1.0, dot(vL, vec3(1.6)) + 0.25);
  c += vCol.rgb * (vGlow.r * uInner * uLampGlass + vGlow.a * vec3(1.9)); c = mix(0.045 * lamplight(vL) + 0.006 * (uInner + uDay), c, vGlow.b);
  gl_FragColor = vec4(hazed(c, e), 1.0);
}`;

// ---- the floor. Drawn twice: first what a polished floor mirrors of the hall (the round picture, met where the ray meets the walls), then, over the
// aircraft's own upside-down twin, the concrete itself with its paint, thin where it is polished, so that the twin shows through there.
const FLOOR_V = VERT + 'varying vec2 vLit; varying float vDeep; void main() { vLit = uv; PLACE vDeep = 0.5 - 0.5 * projectionMatrix[2][2] + projectionMatrix[3][2] / 240.0; }';      // (vDeep: how deep a thing 120 metres off is drawn)
const FLOOR_MIRROR = COMMON + /* glsl */`
// (the lamps in it are worked out, not looked up: in the round picture each is a dozen points wide and came out as three squares. Each a streak toward whoever looks, as in every floor that is polished but not flat: its unevenness throws a light far along the look and hardly aside)
varying float vDeep;
vec3 lampsIn(vec3 r) { float t = ${HALL.lampY.toFixed(1)} / max(r.y, 0.02); vec2 q = vAt.xz + r.xz * t, o = vec2(abs(q.x) - 7.5, q.y - 13.0 * clamp(floor(q.y / 13.0 + 0.5), -1.0, 1.0)); vec2 h = normalize(r.xz) * vec2(q.x < 0.0 ? -1.0 : 1.0, 1.0), a = vec2(dot(o, h), h.x * o.y - h.y * o.x), s = vec2(t / max(r.y, 0.12), t * r.y) * 0.052, w = 0.12 + min(s * s, vec2(9.0, 4.0)), b = a * a / w; float g = grit(vAt.xz / 2.6);
  return uInner * step(0.03, r.y) * (0.50 + 2.4 * g) * (0.80 * exp(-b.x - b.y) + 0.09 * exp(-0.22 * (b.x + b.y))) / sqrt(w.x * w.y); }
void main() {
  vec3 e = eyeAt(), v = normalize(vAt - e); float a = grit(vAt.xz / 5.0), b = grit(vAt.zx / 7.3 + 0.4);
  vec3 r = normalize(vec3(v.x + 0.018 * (a - 0.13), -v.y, v.z + 0.018 * (b - 0.13)));
  vec3 to = max((vec3(-${HALL.x}.0, 0.0, -${HALL.z}.0) - vAt) / r, (vec3(${HALL.x}.0, 13.0, ${HALL.z}.0) - vAt) / r); float d = min(min(to.x, to.y), to.z);
  vec3 hit = vAt + r * d - vec3(0.0, 1.3, 0.0); float lod = max(1.5 + 1.2 * clamp(d / 24.0, 0.0, 1.0), log2(150.0 * length(fwidth(normalize(hit))) + 0.01));      // (far off a point of the picture covers many of the round one: taken from a smaller copy, or it glitters)
  vec3 up = vec3(0.0, 0.10 * d, 0.0);                       // (a floor that is not quite smooth draws a light out toward whoever looks)
  gl_FragColor = vec4(0.4 * textureLod(uRoom, hit, lod).rgb + 0.3 * textureLod(uRoom, hit + up, lod + 0.7).rgb + 0.3 * textureLod(uRoom, hit - up, lod + 0.7).rgb + lampsIn(r), 1.0);
  gl_FragDepth = vDeep;                                     // (behind the aircraft's twin, and before all that lies outside: the sea, and islands three kilometres down, which shone through the polish as pale discs)
}`;
const FLOOR_F = COMMON + /* glsl */`
uniform sampler2D uMarks, uShade, uTwin; uniform vec4 uShadeAt; uniform vec3 uTwinIn; uniform vec4 uTwinBox; varying vec2 vLit;
float line(float d, float half_, float px) { return 1.0 - smoothstep(half_ - px, half_ + px, abs(d)); }
void main() {
  vec3 l = kept(texture2D(uLight, vLit).rgb); vec2 m = vAt.xz; vec3 e = eyeAt(), v = vAt - e; float far = length(v), px = max(0.004, 0.75 * max(fwidth(m.x), fwidth(m.y)));
  vec4 mk = texture2D(uMarks, m / vec2(${2 * HALL.x}.0, ${2 * HALL.z}.0) + 0.5);
  float g1 = grit(m / 3.7), g2 = grit(vec2(0.8 * m.x + 0.6 * m.y, 0.8 * m.y - 0.6 * m.x) / 13.7), g3 = grit(m.yx / 1.13 + 0.37), g4 = grit(m / 41.0 + 0.2);
  float wear = g1 * 0.5 + g2 * 0.35 + g3 * 0.25;                                       // (about 0.14 in the middle)
  vec3 alb = vec3(0.128, 0.126, 0.121) * (0.62 + 1.25 * g2 + 1.3 * g4) * (0.70 + 1.3 * g1 + 0.8 * g3);
  // the slabs: poured six metres by five, each its own shade, the joints between them filled and dark
  vec2 slab = m / vec2(6.2, 5.0) + vec2(0.5, 0.0), cell = floor(slab); alb *= 0.93 + 0.14 * fract(sin(dot(cell, vec2(12.99, 78.23))) * 43758.5);
  vec2 j = (abs(fract(slab) - 0.5) - 0.5) * vec2(6.2, 5.0); float joint = max(line(j.x, 0.008, px), line(j.y, 0.008, px)) * min(1.0, 0.012 / px); alb *= 1.0 - 0.75 * joint;
  // paint: the line the nose wheel follows, the box it stands in, a stop, the walkway by the right wall and the crossing, each worn through in places
  float hold = smoothstep(0.085, 0.155, wear) * (1.0 - 0.8 * mk.r);      // (scrubbed thin where people walk and wheels run: never one ruled line)
  vec2 rag = 0.16 * vec2(g3 - 0.15, g1 - 0.15);      // (rolled on by hand and worn from its edges in)
  float mid = line(m.x + rag.x, 0.075, px) * step(m.y, 14.0); vec2 q = abs(m - vec2(0.0, 0.5)) - vec2(10.2, 13.4) + rag;
  float box = max(line(q.x, 0.05, px) * step(q.y, 0.05), line(q.y, 0.05, px) * step(q.x, 0.05)); float stop = line(m.y + 5.6, 0.12, px) * step(abs(m.x), 0.9);
  // (what lies only by the walls is asked only there: round 22)
  float rim = 0.0, hatch = 0.0;
  if (m.x > 21.0) { float walk = smoothstep(px, -px, abs(m.x - 23.3) - 1.0); rim = line(abs(m.x - 23.3) - 1.06, 0.05, px); alb = mix(alb, vec3(0.075, 0.150, 0.110) * (0.7 + 1.6 * g1), walk * 0.9 * smoothstep(0.06, 0.13, wear)); }
  if (m.y < -30.0) { float hz = max(abs(m.x) - 6.6, abs(m.y + 31.6) - 0.8); hatch = smoothstep(px, -px, hz) * smoothstep(-px, px, abs(fract((m.x + m.y) * 0.8) - 0.5) / 0.8 - 0.31); }
  alb = mix(alb, vec3(0.54, 0.34, 0.045) * (0.65 + 1.4 * g1), max(max(mid, stop), hatch) * hold * 0.93);
  alb = mix(alb, vec3(0.44, 0.44, 0.42) * (0.65 + 1.4 * g1), max(box, rim) * hold * 0.9);
  // years: rubber, oil that soaked in, dust trodden about
  alb *= 1.0 - 0.72 * mk.r * (0.55 + 2.2 * g1); alb = mix(alb, vec3(0.34, 0.325, 0.30), 0.35 * mk.g * (0.4 + 2.0 * g2)); alb *= 1.0 - 0.55 * mk.b;
  // the aircraft stands in the light of each row of lamps
  vec2 su = (m - uShadeAt.xy) * uShadeAt.z + 0.5; float rim_ = max(abs(su.x - 0.5), abs(su.y - 0.5)); vec3 sh = rim_ < 0.499 ? textureLod(uShade, su, 0.0).rgb : vec3(0.0); sh.g *= smoothstep(0.5, 0.36, rim_); vec3 dim_ = 1.0 - sh * vec3(0.90, 0.92, 0.75) * uShadeAt.w;
  // the low sun: every ripple and grain of the concrete stands in it, and it is far brighter seen against the light than with it
  float cosv = clamp(-v.y / far, 0.0, 1.0), on = sunAt(vAt), against = max(dot(normalize(v.xz), normalize(vec2(uSunAt.x, 1.0))), 0.0); against *= against;
  vec3 c = alb * (lamplight(l * dim_ * (1.0 - 0.35 * sh.b * uShadeAt.w)) + uSunIn * (on * (0.55 + 3.0 * g3) * (0.8 + 2.4 * against * against * (1.0 - cosv))) + firelight(vAt, vec3(0.0, 1.0, 0.0)));
  // how much it mirrors: more the lower one looks along it, less where it is dusty or scuffed, most where oil lies
  float wet = max(mk.b, smoothstep(0.15, 0.30, g2 + 0.16 * g1 + 0.010 * (m.y - 27.0)) * smoothstep(9.0, 24.0, m.y));      // (rain blown in at the gate lies in the hollows there)
  float polish = clamp(1.32 - 1.9 * g2 - 1.0 * g3 - 0.9 * mk.g, 0.16, 1.0) * (1.0 - 0.6 * joint); polish = mix(polish, 1.15, wet); c *= 1.0 - 0.40 * wet;
  float k = min(0.92, (0.115 + 0.86 * pow(1.0 - cosv, 2.8)) * polish);
  vec3 air = hazed(vec3(0.0), e); c = c * (1.0 - k) + air * (1.0 - k);
  // the aircraft in it (Jet._twin: a small picture of it turned over): trowelled concrete is no glass, so it is soft, softer where the floor is worn, and drawn out toward whoever looks
  vec4 twin = vec4(0.0);
  vec2 seen = gl_FragCoord.xy * uTwinIn.xy;
  if (uTwinIn.z > 0.5 && seen.x > uTwinBox.x && seen.x < uTwinBox.z && seen.y > uTwinBox.y && seen.y < uTwinBox.w) {
    vec2 at = seen + vec2(0.016, 0.022) * vec2(g3 - 0.15, g1 - 0.15); float lod = mix(2.6, 0.8, min(polish, 1.0));
    twin = 0.36 * textureLod(uTwin, at, lod) + 0.22 * (textureLod(uTwin, at + vec2(0.0, 0.013), lod) + textureLod(uTwin, at - vec2(0.0, 0.013), lod)) + 0.10 * (textureLod(uTwin, at + vec2(0.0, 0.032), lod + 0.6) + textureLod(uTwin, at - vec2(0.0, 0.032), lod + 0.6));
    twin.rgb = min(twin.rgb, vec3(1.1));
  }
  gl_FragColor = vec4((c + k * twin.rgb) * exp(-far * 0.002), k * (1.0 - twin.a));
}`;

// ---- outside: through the gate the apron toward the sun, wet and shining, through the door the other side of the sky; dark with a lamp or two at night
const OUT_F = COMMON + /* glsl */`
uniform vec3 uSkyLow, uSkyHigh, uSunLow, uSunHigh, uGround; uniform float uNight, uLowSun, uRainy;      // (uLowSun: how much of a low sun's blaze stands over the land)
// (round 21) the evening: hot and pale toward the sun, redder away from it, bluer above, with long torn sheets of cloud across it
float tornOf(vec2 p) { return 0.62 * texture2D(uGrain, p * vec2(0.42, 3.4) + vec2(0.13, 0.31)).r + 0.38 * texture2D(uGrain, p * vec2(1.5, 9.0) + vec2(0.4, 0.07)).r; }
vec3 airOf(float h, float az, float aft) {
  float bar = tornOf(vec2(az, h));
  if (aft < 0.5) return mix(uSkyLow, uSkyHigh, 1.0 - exp(-h * 3.2)) * (1.0 - 0.9 * smoothstep(0.02, 0.10, h) * max(bar - 0.38, 0.0));
  float near = exp(-3.0 * abs(az - uSunAt.x)), sheet = smoothstep(0.385, 0.455, bar) * smoothstep(0.004, 0.030, h);
  vec3 c = mix(uSunLow * mix(vec3(1.0), mix(vec3(1.02, 0.80, 0.66), vec3(1.55, 1.50, 1.34), near), uLowSun), uSunHigh * 1.15, 1.0 - exp(-h * 5.5));
  c = mix(c, c * mix(vec3(0.66, 0.64, 0.68), vec3(0.72, 0.60, 0.56), uLowSun) + uLowSun * near * 0.16 * uSunLow, 0.75 * sheet);
  vec2 d = vec2(az, h) - uSunAt; return c + uSunLow * uLowSun * (0.9 * exp(-22.0 * length(d * vec2(1.0, 1.6))) + 0.45 * exp(-7.0 * length(d))) + uSunIn * 9.0 * exp(-7000.0 * dot(d, d)); }
// what stands against it: a far ridge in the haze, the trees round the field, sheds, the tower, and a big aircraft at rest
float ridgeOf(float az) { return 0.010 + 0.20 * max(textureLod(uGrain, vec2(az * 0.16, 0.71), 4.0).r - 0.36, 0.0) + 0.05 * (textureLod(uGrain, vec2(az * 0.6, 0.23), 3.0).r - 0.39); }
float treesOf(float az) { return 0.0045 + 0.030 * max(textureLod(uGrain, vec2(az * 1.3, 0.47), 3.0).r - 0.37, 0.0) + 0.012 * max(textureLod(uGrain, vec2(az * 9.0, 0.61), 1.0).r - 0.36, 0.0); }
float shedOf(vec2 p, float at, float half_, float wall, float arch) { float x = (p.x - at) / half_; return step(abs(x), 1.0) * step(p.y, wall + arch * sqrt(max(1.0 - x * x, 0.0))); }
float builtOf(vec2 p) {
  float o = max(shedOf(p, -0.335, 0.026, 0.0085, 0.0062), shedOf(p, -0.392, 0.026, 0.0085, 0.0062)); o = max(o, shedOf(p, 0.31, 0.034, 0.009, 0.007));
  float t = abs(p.x + 0.136); o = max(o, max(step(t, 0.0030) * step(p.y, 0.030), step(t, 0.0062 - 0.10 * abs(p.y - 0.0335)) * step(abs(p.y - 0.0335), 0.0045))); return max(o, step(t, 0.0005) * step(p.y, 0.050)); }
float restingOf(vec2 p) { vec2 q = p - vec2(-0.205, -0.0045), a = vec2(max(abs(q.x) - 0.021, 0.0), q.y); float o = step(length(a), 0.0030);
  float f = q.x + 0.0215; o = max(o, step(abs(f - 0.30 * max(q.y, 0.0)), 0.0042 - 0.18 * max(q.y, 0.0)) * step(0.0, q.y) * step(q.y, 0.0135)); o = max(o, step(abs(q.y - 0.0132), 0.0006) * step(abs(f - 0.0030), 0.0052));
  o = max(o, step(abs(q.y - 0.0012 - 0.02 * abs(q.x)), 0.0007) * step(abs(q.x - 0.001), 0.0085)); o = max(o, step(length((vec2(abs(q.x - 0.001) - 0.0045, q.y + 0.0012)) * vec2(0.7, 1.0)), 0.0014)); return max(o, step(abs(q.y + 0.0040), 0.0016) * (step(abs(q.x - 0.0165), 0.0006) + step(abs(q.x + 0.003), 0.0016))); }
void main() {
  vec3 e = eyeAt(), v = normalize(vAt - e), c; float aft = step(0.0, vAt.z), z = aft > 0.5 ? v.z : -v.z, az = v.x / max(z, 0.05), h = v.y / max(z, 0.05), w = fwidth(h) * 0.7 + 1e-5;
  vec3 haze = mix(uSkyLow, uSunLow * mix(vec3(1.0), mix(vec3(0.98, 0.80, 0.68), vec3(1.30, 1.22, 1.06), exp(-3.0 * abs(az - uSunAt.x))), uLowSun), aft);
  if (h > -0.0012) {
    c = airOf(max(h, 0.0), az, aft);      // (the land and what is built on it only where it can be: half of what is seen through the gate is bare sky)
    if (h < 0.10) { float far_ = smoothstep(w, -w, h - ridgeOf(az)), by = smoothstep(w, -w, h - treesOf(az)); c = mix(c, mix(uGround * 0.30, haze, 0.62), far_); c = mix(c, mix(uGround * vec3(0.16, 0.17, 0.13), haze, 0.20), by); }
    if (aft > 0.5 && h < 0.052) { float b = builtOf(vec2(az, h)); c = mix(c, mix(uGround * 0.14, haze, 0.12), b);
      vec2 g = fract(vec2(az, h) * vec2(210.0, 260.0)) - 0.5; c += vec3(1.0, 0.70, 0.36) * (0.25 + 1.2 * uNight) * b * step(max(abs(g.x), abs(g.y)), 0.22) * step(0.62, fract(sin(dot(floor(vec2(az, h) * vec2(210.0, 260.0)), vec2(12.99, 78.23))) * 43758.5)) * step(h, 0.0085); }
  } else { float down = max(-v.y, 1e-3); vec2 p = e.xz + v.xz * ((e.y + 0.02) / down); float g = grit(p / 3.7) + grit(p / 17.0), far = length(p - e.xz), turf = aft * smoothstep(150.0, 172.0, p.y + 14.0 * g);
    vec2 slab = floor(p / 7.5); float wide = max(fwidth(p.x), 0.02), tall = max(fwidth(p.y), 0.02), own = fract(sin(dot(slab, vec2(12.99, 78.23))) * 43758.5);
    // (round 26: seen this flat, concrete is one tone from slab to slab, and what tells it from the sea is its joints: every sky but noon had grit in waves out there and pools over half of it, and people stood on a beach)
    c = mix(uGround * (0.40 + 1.5 * mix(g, 0.30, aft * 0.86)) * (1.0 + aft * 0.30 * (own - 0.5) * min(1.0, 3.0 / tall)), haze, 1.0 - exp(-far * 0.0011));
    // (concrete in slabs as far as a hundred and sixty metres, wet in its hollows; then grass, which mirrors nothing, or all of it was the sea at the sill)
    vec2 sl = abs(fract(p / 7.5) - 0.5) * 7.5, joint = smoothstep(vec2(3.65) - vec2(wide, tall), vec2(3.75), sl) * min(vec2(1.0), 0.34 / vec2(wide, tall)); float seam = max(joint.x, joint.y);
    c *= 1.0 - 0.62 * aft * seam; float to = exp(-7.0 * abs(az - uSunAt.x)); c = mix(c, uGround * vec3(0.15, 0.17, 0.08) * (0.5 + 1.8 * g) + haze * (0.05 + 0.10 * uLowSun * to), turf * 0.94 * (1.0 - 0.62 * smoothstep(0.0022 + w, 0.0022, abs(h + 0.0135))));      // (and a taxiway across it)
    // (the puddles have the sky in them, and toward a low sun every grain of the concrete shines)
    float pool = smoothstep(0.30, 0.42, grit(p / vec2(23.0, 31.0) + 0.21) + 0.45 * g) * (1.0 - turf) * clamp(0.16 * uLowSun + 0.8 * uRainy + 0.06, 0.0, 1.0), shine = clamp(0.30 + 0.70 * pow(1.0 - min(down, 1.0), 6.0), 0.0, 1.0);
    c = mix(c, haze * 0.95, aft * pool * shine * 0.80); c += aft * (1.0 - turf) * uSunIn * (0.10 * to * (0.35 + 2.2 * g));
    c = mix(c, uGround * vec3(2.2, 1.6, 0.4), (1.0 - smoothstep(0.08, 0.10, abs(p.x))) * 0.7 * step(p.y, -35.0));
    c = mix(c, uGround * vec3(1.9, 1.35, 0.42), aft * (1.0 - turf) * 0.75 * (1.0 - smoothstep(0.13, 0.14 + wide, abs(p.x))) * min(1.0, 0.4 / wide)); }      // (the yellow line the wheels follow, out over the apron)
  if (aft > 0.5 && abs(h - 0.001) < 0.014) c = mix(c, mix(uGround * 0.12, haze, 0.10), restingOf(vec2(az, h)));
  // (a storm: rain past the gate, two curtains of it, slanting with the wind, and a veil over what is far)
  if (uRainy > 0.0 && aft > 0.5) { c = mix(c, haze * 0.92, 0.42 * smoothstep(-0.10, -0.01, h));
    for (int i = 0; i < 2; i++) { float k = i == 0 ? 95.0 : 210.0, x = (az + 0.10 * h) * k, n = floor(x), a = fract(sin(n * 12.99 + float(i) * 4.1) * 43758.5), y = fract(h * (i == 0 ? 3.1 : 6.3) + uTime * (1.7 + 0.8 * a) + a * 7.0), wide = max(fwidth(x), 0.05); c += haze * ((i == 0 ? 0.30 : 0.20) * min(1.0, 0.08 / wide) * smoothstep(0.03 + wide, 0.03, abs(x - n - 0.2 - 0.6 * fract(a * 17.0))) * smoothstep(0.0, 0.10, y) * smoothstep(0.42, 0.16, y)); } }
  // (after dark: the floodlights on their masts, and what they lay on the wet ground)
  if (aft > 0.5 && abs(h - 0.026) < 0.028) { vec3 t = abs(vec3(az + 0.11, az - 0.16, az + 0.42)); c *= 1.0 - 0.8 * step(min(t.x, min(t.y, t.z)), 0.0009); }      // (their masts)
  if (uNight > 0.0) { float y_ = abs(h) * (h < 0.0 ? 0.55 : 1.0); vec3 flood = 7.0 * vec3(smoothstep(0.009, 0.0, length(vec2(az + 0.11, h - 0.055))) + smoothstep(0.006, 0.0, length(vec2(az - 0.16, h - 0.050))) + smoothstep(0.006, 0.0, length(vec2(az + 0.42, h - 0.048))));
    float under_ = exp(-60.0 * abs(az + 0.11)) + exp(-70.0 * abs(az - 0.16)) + exp(-70.0 * abs(az + 0.42)); c += uNight * vec3(1.0, 0.72, 0.42) * (flood + (h < 0.0 ? 0.55 * under_ * exp(-mix(46.0, 9.0, uRainy) * y_) : 0.22 * under_ * exp(-12.0 * y_))); }
  gl_FragColor = vec4(mix(c, hazed(c, e), 0.6 - 0.42 * uNight), 1.0);      // (the eye looks through the hall's lit air at something far brighter)
}`;
// ---- dust in the light under the lamps
const DUST_V = VERT + SUN_GLSL + /* glsl */`
uniform float uTime, uTall; attribute vec4 aWay; varying float vK, vSun;
void main() { vec3 p = position + vec3(sin(uTime * aWay.x + aWay.w) * 0.8, sin(uTime * aWay.y + aWay.w * 1.7) * 0.5, cos(uTime * aWay.z + aWay.w) * 0.9);
  vAt = p; vEye = (uToStage * vec4(cameraPosition, 1.0)).xyz; vAir = vec3(0.0); vSun = uSunIn.r > 0.0 ? gateLit(slant(p), p.z) : 0.0; vec4 c = viewMatrix * modelMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * c; float near = max(-c.z, 0.4), size = uTall * 0.010 / near;
  vK = min(1.0, size * size) * smoothstep(0.6, 2.0, near) * smoothstep(30.0, 8.0, near) * (0.55 + 0.45 * sin(uTime * 0.7 * aWay.y + aWay.w * 5.0)); gl_PointSize = clamp(size, 1.4, 5.0); }`;
const DUST_F = COMMON + 'varying float vK, vSun; void main() { vec2 q = gl_PointCoord - 0.5; float d = dot(q, q) * 4.0; if (d > 1.0) discard; float mu = max(dot(normalize(vAt - eyeAt()), normalize(vec3(uSunAt, 1.0))), 0.0); gl_FragColor = vec4((uInner * (0.02 + 0.016 * vAt.y) + uSunIn * (vSun * (0.02 + 0.13 * mu * mu * mu * mu))) * vK * (1.0 - d), 1.0); }';

// ---- what the air of the hall shows of the light under each lamp: a cone about it, faint, softest at its edge, gone before the floor and round whoever stands in it
const BEAM_V = VERT + /* glsl */`
attribute vec3 aFoot; varying vec3 vN; varying float vK;
void main() { vN = normal; PLACE vec3 e = vEye; float r = 0.45 + (${HALL.lampY.toFixed(1)} - clamp(e.y, 0.0, ${HALL.lampY.toFixed(1)})) * 0.60; vK = smoothstep(1.0, 1.7, length(e.xz - aFoot.xz) / r); }`;
const BEAM_F = COMMON + `varying vec3 vN; varying float vK; void main() { float s = abs(dot(normalize(vN), normalize(vAt - eyeAt()))), y = vAt.y / ${HALL.lampY.toFixed(1)}; gl_FragColor = vec4(uInner * (0.034 * vK * s * s * s * y * y * smoothstep(0.12, 0.6, y) * (0.7 + 2.0 * grit(vAt.xy / 9.0 + uTime * 0.004))), 1.0); }`;

const dot1 = (r, g, b) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); t.needsUpdate = true; return t; };
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// Years of use on the floor, painted once: red the dark of rubber and old oil, green dust and scuffs, blue what is still wet
export function paintMarks(size = 1024) {
  const c = canvas(size, size), g = c.getContext('2d'), kx = size / (2 * HALL.x), kz = size / (2 * HALL.z); let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  g.fillStyle = '#000'; g.fillRect(0, 0, size, size); g.translate(size / 2, size / 2); g.scale(kx, kz); g.globalCompositeOperation = 'lighter'; g.lineCap = 'butt';
  const track = (pts, w, a) => { g.strokeStyle = `rgba(255,0,0,${a})`; g.lineWidth = w; g.beginPath(); g.moveTo(pts[0], pts[1]); g.bezierCurveTo(...pts.slice(2)); g.stroke(); };
  for (let i = 0; i < 9; i++) { const o = (rnd() - 0.5) * 0.5, a = 0.03 + 0.075 * rnd(); for (const [x, w] of [[-1.9, 0.27], [1.9, 0.27], [0.12, 0.2], [-0.12, 0.2]]) track([x + o * 3, -35, x + o, -20, x + o * 0.4, -8, x + o * 0.3, Math.abs(x) > 1 ? 1.9 : -5.6], w, a); }
  for (let i = 0; i < 16; i++) { const x = (rnd() - 0.5) * 44, z = (rnd() - 0.5) * 50, t = rnd() * 6.3, l = 5 + 14 * rnd(), s = 0.6 + rnd() * 0.25, a = 0.08 + 0.16 * rnd(), bx = Math.cos(t), bz = Math.sin(t), q = (rnd() - 0.5) * 9; for (const d of [-s, s]) track([x - bz * d, z + bx * d, x + bx * l * 0.4 - bz * d, z + bz * l * 0.4 + bx * d, x + bx * l * 0.7 - bz * (d + q), z + bz * l * 0.7 + bx * (d + q), x + bx * l - bz * (d + q * 1.7), z + bz * l + bx * (d + q * 1.7)], 0.16 + 0.08 * rnd(), a); }
  const blot = (x, z, r, rgb, a) => { for (let i = 0; i < 7; i++) { const t = rnd() * 6.3, d = r * 0.7 * rnd(), q = r * (0.35 + 0.65 * rnd()), X = x + Math.cos(t) * d, Z = z + Math.sin(t) * d, f = g.createRadialGradient(X, Z, 0, X, Z, q); f.addColorStop(0, `rgba(${rgb},${a})`); f.addColorStop(0.65, `rgba(${rgb},${a * 0.8})`); f.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = f; g.fillRect(X - q, Z - q, 2 * q, 2 * q); } };
  for (let i = 0; i < 34; i++) blot((rnd() - 0.5) * 50, (rnd() - 0.5) * 60, 0.12 + 0.5 * rnd() * rnd(), '255,0,0', 0.10 + 0.14 * rnd());
  for (let i = 0; i < 16; i++) blot((rnd() - 0.5) * 5, -1 + rnd() * 9, 0.06 + 0.3 * rnd() * rnd(), '255,0,0', 0.16);      // (under the engines and the legs, where it drips)
  for (const [x, z, r] of [[0.7, 4.3, 0.3], [-0.9, 2.6, 0.16], [16.2, 6.6, 0.4], [18.8, -25.4, 0.5], [-21, 24, 0.4], [26.6, 18, 0.5]]) { blot(x, z, r, '0,0,255', 0.16); blot(x, z, r * 1.5, '255,0,0', 0.1); }
  for (let i = 0; i < 90; i++) blot((rnd() - 0.5) * 60, (rnd() - 0.5) * 68, 1 + 3.5 * rnd(), '0,255,0', 0.02 + 0.05 * rnd());
  for (const s of [-1, 1]) for (let i = 0; i < 40; i++) blot(s * (29 + 2 * rnd()), (rnd() - 0.5) * 70, 0.8 + 1.4 * rnd(), '0,255,0', 0.07);      // (the broom never gets to the walls)
  for (let i = 0; i < 260; i++) { const x = (rnd() - 0.5) * 50, z = (rnd() - 0.5) * 60, t = rnd() * 6.3, l = 0.3 + 1.6 * rnd(); g.strokeStyle = rnd() > 0.5 ? `rgba(255,0,0,${0.10 + 0.2 * rnd()})` : `rgba(0,255,0,${0.2 + 0.4 * rnd()})`; g.lineWidth = 0.06; g.beginPath(); g.moveTo(x, z); g.lineTo(x + Math.cos(t) * l, z + Math.sin(t) * l); g.stroke(); }
  return c;
}

// The aircraft's own shadow on the floor, from its outline (hangar-outlines.js): for each lamp the outline is thrown down from it, and all of them are
// summed by how much light each gives there: red for the row over it, green for the evening through the gate, which reaches in under it from behind the tail; blue: how much of the hall it hides from
// the floor. 96 points a side, 30 metres; about six milliseconds, once an aircraft.
export const SHADE = 96, SHADE_WIDE = 30;
const shades = new WeakMap(), masks = new Map();      // (worked out once for each aircraft and kept, 74 KB: a visit used to begin with it. SMOOTH, round 20)
export function shadeOf(mask, n, wide) { let d = n ? null : shades.get(mask); if (!d) { d = shadeFrom(mask, n, wide); if (!n) shades.set(mask, d); } return d; }
function shadeFrom(mask, n = SHADE, wide = SHADE_WIDE) {      // mask: n x n, 1 under the aircraft (x to the right, z down)
  const out = new Uint8Array(n * n * 4), k = n / wide, at = (x, z) => { const i = x * k + n / 2 - 0.5, j = z * k + n / 2 - 0.5, a = Math.floor(i), b = Math.floor(j); if (a < 0 || b < 0 || a >= n - 1 || b >= n - 1) return 0; const u = i - a, v = j - b, o = b * n + a; return (mask[o] * (1 - u) + mask[o + 1] * u) * (1 - v) + (mask[o + n] * (1 - u) + mask[o + n + 1] * u) * v; };
  let wash = Float32Array.from(mask), t = new Float32Array(n * n);
  for (let pass = 0; pass < 3; pass++) { const r = Math.round(1.05 * k); for (const [s, q] of [[1, n], [n, 1]]) { for (let a = 0; a < n; a++) { let sum = 0; const from = a * q; for (let i = 0; i <= r; i++) sum += wash[from + i * s]; for (let i = 0; i < n; i++) { t[from + i * s] = sum / (2 * r + 1); if (i + r + 1 < n) sum += wash[from + (i + r + 1) * s]; if (i - r >= 0) sum -= wash[from + (i - r) * s]; } } [wash, t] = [t, wash]; } }
  // (what it hides of the gate is a broad soft thing: worked out at every fourth point and drawn out between them)
  const q = n / 4 + 1, gate = new Float32Array(q * q); for (let j = 0; j < q; j++) for (let i = 0; i < q; i++) { const x = i * 4 / k - wide / 2, z = j * 4 / k - wide / 2; let hid = 0; for (let a = 0; a < 5; a++) for (const y of [2.2, 6.5]) { const dx = HALL.gate[0] + (HALL.gate[1] - HALL.gate[0]) * (a + 0.5) / 5 - x, dz = HALL.z - z; hid += 0.05 * (at(x + dx * 1.5 / y, z + dz * 1.5 / y) + at(x + dx * 2.1 / y, z + dz * 2.1 / y)); } gate[j * q + i] = hid; }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = (i + 0.5) / k - wide / 2, z = (j + 0.5) / k - wide / 2, got = [0], all = [1e-9], u = (i + 0.5) / 4, v = (j + 0.5) / 4, g0 = Math.floor(u), g1 = Math.floor(v), gu = u - g0, gv = v - g1, o0 = g1 * q + g0;
    for (const L of LAMPS) { const dx = L.x - x, dz = L.z - z, r2 = dx * dx + dz * dz + L.y * L.y, w = Math.pow(L.y * L.y / r2, 2.3); all[L.bank] += w; if (w < 0.004) continue; got[L.bank] += w * (0.4 * at(x + dx * 0.11, z + dz * 0.11) + 0.35 * at(x + dx * 0.17, z + dz * 0.17) + 0.25 * at(x + dx * 0.24, z + dz * 0.24)); }
    const o = (j * n + i) * 4; out[o] = 255 * got[0] / all[0]; out[o + 1] = 255 * ((gate[o0] * (1 - gu) + gate[o0 + 1] * gu) * (1 - gv) + (gate[o0 + q] * (1 - gu) + gate[o0 + q + 1] * gu) * gv); out[o + 2] = 255 * Math.min(1, wash[j * n + i] * 1.15); out[o + 3] = 255;
  }
  return out;
}
function maskOf(id, box, a) { const k = `${id} ${a} ${box.min.x} ${box.max.x} ${box.min.z} ${box.max.z}`; let m = masks.get(k); if (!m) masks.set(k, m = maskFrom(id, box, a)); return m; }
function maskFrom(id, box, a) {      // the outline (nose to the right in its picture) laid on the floor's own net, nose to -z; `a`: the middle of the net along z
  const d = OUTLINES[id] ?? OUTLINES.dl9, xy = d.match(/-?\d*\.?\d+/g).map(Number); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < xy.length; i += 2) { x0 = Math.min(x0, xy[i]); x1 = Math.max(x1, xy[i]); y0 = Math.min(y0, xy[i + 1]); y1 = Math.max(y1, xy[i + 1]); }
  const n = SHADE, k = n / SHADE_WIDE, c = canvas(n, n), g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.beginPath();
  for (let i = 0; i < xy.length; i += 2) { const z = box.max.z - (xy[i] - x0) / (x1 - x0) * (box.max.z - box.min.z) - a, x = box.min.x + (xy[i + 1] - y0) / (y1 - y0) * (box.max.x - box.min.x); g.lineTo(x * k + n / 2, z * k + n / 2); }
  g.closePath(); g.fill('evenodd'); const p = g.getImageData(0, 0, n, n).data, m = new Float32Array(n * n); for (let i = 0; i < n * n; i++) m[i] = p[i * 4 + 3] / 255; return m;
}

// what stands on the floor and is not in the kept light: chocks at the wheels of the aircraft on show (`wheels`: where its tyres touch, [x, z]), and the people, in one shape
export function onFloor(wheels) {
  const P = crew(), C = wheels.length ? chocks(wheels) : { pos: [], nor: [], col: [], glow: [], idx: [] }, n = P.pos.length / 3, l = new Uint8Array(P.lit.length + C.pos.length); l.set(P.lit); for (let i = P.lit.length; i < l.length; i += 3) { l[i] = 118; l[i + 1] = 40; l[i + 2] = 30; }
  return { pos: P.pos.concat(C.pos), nor: P.nor.concat(C.nor), col: P.col.concat(C.col), glow: P.glow.concat(C.glow), idx: P.idx.concat(C.idx.map(i => i + n)), lit: l };
}

export class HangarRoom {
  constructor(jet) {
    this.jet = jet; this.group = new THREE.Group(); this.group.name = 'hall'; this.up = false; this.ok = false; this.inner = 1; this.open = 1; this.when = 9; this.dark = false; this.made = null; this.pictures = null; this.shadeFor = null; this.env = {}; this.t = 0;
    const v3 = (a = [0, 0, 0]) => ({ value: new THREE.Vector3(...a) });
    this.U = { uTwin: { value: null }, uTwinIn: v3(), uTwinBox: { value: new THREE.Vector4(0, 0, 1, 1) }, uInner: v3(), uWarm: v3(), uDay: v3(), uFire: v3(), uFireAt: v3([0, 1.7, 8]), uToStage: { value: new THREE.Matrix4() }, uGrain: { value: null }, uLight: { value: null }, uSheet: { value: null }, uRoom: { value: null }, uMarks: { value: null }, uShade: { value: null }, uShadeAt: { value: new THREE.Vector4(0, 0, 1 / SHADE_WIDE, 1) }, uSunIn: v3(), uSunAt: { value: new THREE.Vector2(-0.24, 0.13) }, uSil: { value: null },
      uTime: { value: 0 }, uTall: { value: 800 }, uLampGlass: { value: 9 }, uSkyLow: v3(), uSkyHigh: v3(), uSunLow: v3(), uSunHigh: v3(), uGround: v3(), uNight: { value: 0 }, uLowSun: { value: 1 }, uRainy: { value: 0 } };
    this.none = dot1(34, 34, 34); this.clear = dot1(0, 0, 0); this.U.uSil.value = this.clear;
  }
  // a fire or a lamp somewhere in the hall: its colour times its strength, and where (the burner's behind the tail; the one lamp left on in the dark)
  fire(r, g, b, x = 0, y = 1.7, z = 8) { this.U.uFire.value.set(r, g, b); this.U.uFireAt.value.set(x, y, z); }
  // the pictures and the mesh's light: fetched once, when the page has nothing better to do; nothing goes on the card yet
  load() {
    return this.pictures ??= (async () => {
      const get = f => new Promise((ok, no) => { const im = new Image(); im.onload = () => (im.decode ? im.decode().then(() => ok(im), () => ok(im)) : ok(im)); im.onerror = no; im.src = new URL(`../art/${f}.webp`, import.meta.url).href; });
      const [light, sheet, grain, data] = await Promise.all([get('hangar-light-2'), get('corrugated'), get('apron'), import('./hangar-room-light.js')]);
      const small = canvas(512, 512); small.getContext('2d').drawImage(sheet, 0, 0, 512, 512);
      const raw = atob(data.LIGHT), lit = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) lit[i] = raw.charCodeAt(i);
      this.has = { light, sheet: small, grain, lit, marks: null };
      const nap = () => new Promise(r => setTimeout(r, 60)), rest = async () => { do await nap(); while (game.started && !game.paused && !this.up); };      // (its shapes and the floor's marks are made here, in pieces, not in the frame the hangar opens; and never while he flies: whoever pressed Fly in the first half minute had its men, 7 to 15 ms each, in the first frames of the flight. BEAT, round 31)
      await rest(); const F = this.has.things = furnish(); await rest(); this.has.runs = runsOf(F.pos, F.idx, F.low); await rest(); this.has.marks = paintMarks(768); await crewAhead(rest); await rest(); this._build(); this.has.things = this.has.runs = null; this.ok = true;
      for (const m of this.group.children.filter(o => o !== this.chocks)) { await rest(); if (this.up || game.started) break; this._order(m); }
      for (let i = 0, r = this.jet.renderer; i < 80 && !this.up && !game.started && r?.info.programs?.some(p => p.isReady && !p.isReady()); i++) await rest();      // (SMOOTH, round 22: and once they are built each is drawn once, or an iPhone builds its half of all of them in the hall's first frame)
      for (const m of this.group.children) { await rest(); if (this.up || game.started) break; game.bits?.alone(m); }
      this._ahead(nap); on('begin', () => this._letGo()); on('end', () => setTimeout(() => this._ahead(nap), 4000));      // (nothing of it while he flies; back again some seconds after)
      return this;
    })().catch(e => { console.warn('The hall could not be fetched; the plain walls stay:', e?.message ?? e); this.ok = false; return this; });
  }
  // The pictures on the card (12 MB) and his own aircraft's shadow, before the first visit: one thing at a time, and nothing while somebody flies. They stay until a flight begins (round 20: the way to every
  // flight leads through the hall now, and each visit began with all of it again in one long frame, 45 to 85 ms of script here)
  async _ahead(rest) {
    if (this.sending || !this.ok) return; this.sending = true; const r = this.jet.renderer;
    try {
      if (!this.pmrem && !this.up && !game.started) { const was = r.getRenderTarget(); try { r.setRenderTarget(game.world?.hdr ?? null); this._blur().compileCubemapShader(); } finally { r.setRenderTarget(was); } }
      for (const [k, make] of this._pictures()) { await rest(); if (this.up || game.started) return; r.initTexture(this.U[k].value ??= make()); } await rest(); const M = this.jet.model, box = M?.size?.box; if (!this.up && box) shadeOf(maskOf(M.id, box, (box.min.z + box.max.z) / 2));
      await rest(); if (!this.up && !game.started && typeof onFloor === 'function') onFloor([]);      // (what stands about on the floor, the crew with it: worked out once, a tenth of a second)
    } catch (e) { console.warn('the hall ahead', e); } finally { this.sending = false; }
  }
  _pictures() {
    const tex = (im, set) => { const t = new THREE.Texture(im); Object.assign(t, set); t.needsUpdate = true; return t; }, tile = { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4 }, H = this.has;
    return [['uLight', () => tex(H.light, { generateMipmaps: false, minFilter: THREE.LinearFilter })], ['uSheet', () => tex(H.sheet, { ...tile, colorSpace: THREE.SRGBColorSpace })], ['uGrain', () => tex(H.grain, { ...tile, format: THREE.RedFormat })],
      ['uMarks', () => tex(H.marks ??= paintMarks(768), { minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4, flipY: false })]];
  }
  _letGo() { const U = this.U; if (this.up) return; for (const k of ['uLight', 'uSheet', 'uGrain', 'uMarks']) { U[k].value?.dispose(); U[k].value = null; } }
  _blur() { return this.pmrem ??= new THREE.PMREMGenerator(this.jet.renderer); }      // (never used, only kept: while one of its kind is there, the one _look makes finds its shader built)
  // Its seven shaders are ordered behind the title, one at a time, and the browser builds them beside the game (`order` in main.js says how): all of them in the frame the hangar first opened made it a long one.
  // (The chocks wear what the other things wear, and have no shape yet. Twice: for the hall as it is seen, and for its own look round, _look, where none of the scene's lamps burn: every shader is built for a count of lamps)
  _order(mesh) {
    const r = this.jet.renderer, to = game.world?.hdr; if (!r?.compile || !to || !game.camera) return; const was = r.getRenderTarget();
    try { r.setRenderTarget(to); r.compile(mesh, game.camera, this.jet.scene); if (!/mirror|dust|beams/.test(mesh.name)) r.compile(mesh, game.camera); } catch (e) { console.warn('the hall ahead', e); } finally { r.setRenderTarget(was); }
  }
  _mat(vertexShader, fragmentShader, more = {}) { return new THREE.ShaderMaterial({ uniforms: this.U, vertexShader, fragmentShader, ...more }); }
  _things(F, lit) {
    const t = new THREE.BufferGeometry(), count = F.pos.length / 3;
    t.setAttribute('position', new THREE.Float32BufferAttribute(F.pos, 3)); t.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(F.nor, v => Math.round(v * 127)), 3, true));
    t.setAttribute('aCol', new THREE.BufferAttribute(Uint8Array.from(F.col), 4, true)); t.setAttribute('aGlow', new THREE.BufferAttribute(Uint8Array.from(F.glow), 4, true)); { const l = new Uint8Array(count * 3); l.set(lit.subarray(0, l.length)); t.setAttribute('aLit', new THREE.BufferAttribute(l, 3, true)); } t.setIndex(new THREE.BufferAttribute(Uint32Array.from(F.idx), 1));
    return t;
  }
  _build() {
    const S = shell(), W = S.width, H = S.height, pos = [], nor = [], uv = [], met = [], idx = [], G = this.group, len = a => Math.hypot(...a);
    for (const p of S.pieces) {
      const n = new THREE.Vector3(...p.u).cross(new THREE.Vector3(...p.v)).normalize(), o = pos.length / 3; p.n = n;
      const quad = (P, N, V, M) => { for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { P.push(...p.o.map((v, i) => v + p.u[i] * a + p.v[i] * b)); N.push(n.x, n.y, n.z); V.push((p.at[0] + a * p.w) / W, 1 - (p.at[1] + b * p.h) / H); M?.push(a * len(p.u), b * len(p.v), p.kind, (o * 0.137) % 1); } };
      if (p.kind) { quad(pos, nor, uv, met); idx.push(o, o + 1, o + 2, o, o + 2, o + 3); }
      else { const P = [], N = [], V = []; quad(P, N, V); const g = this.floorGeo = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(V, 2)); g.setIndex([0, 1, 2, 0, 2, 3]); }
    }
    const put = (geo, mat, name, order) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.renderOrder = order; m.frustumCulled = false; G.add(m); return m; };
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aMet', new THREE.Float32BufferAttribute(met, 4)); g.setIndex(idx);
    const F = this.has.things ?? furnish(), { low } = F, count = F.pos.length / 3, t = this._things(F, this.has.lit); if (this.has.lit.length !== count * 3) console.warn('The hall has changed since its light was worked out: run tools/hangarbake.mjs');
    const things = this._mat(THINGS_V, THINGS_F);
    this.mirror = put(this.floorGeo, this._mat(FLOOR_V, FLOOR_MIRROR), 'hall-mirror', -30);
    const all = put(t, things, 'hall-things', 10), eye = new THREE.Vector3(); const runs = this.runs = new Runs(all, this.has.runs ?? runsOf(F.pos, F.idx, low)); all.onBeforeRender = (r, sc, cam) => { eye.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(this.U.uToStage.value); runs.see(cam, eye.y > 8 ? low : Infinity); };      // (seen from above the roof: what hangs under it is left out. `low` by itself: with F in here its lists of plain numbers, 11 MB, were held for good)
    this.chocks = put(new THREE.BufferGeometry(), things, 'hall-chocks', 10); this.walls = put(g, this._mat(SHELL_V, SHELL_F), 'hall-walls', 11);
    const out = new THREE.BufferGeometry(); { const P = [], I = []; for (const s of [-1, 1]) { const z = s * HALL.z, f = z + s * 9, o = P.length / 3; P.push(-120, 0, f, 120, 0, f, 120, 40, f, -120, 40, f, -18, 0, z, 18, 0, z, 120, 0, f, -120, 0, f); for (const t of [[0, 1, 2], [0, 2, 3], [4, 5, 6], [4, 6, 7]]) I.push(...(s < 0 ? t : [t[0], t[2], t[1]]).map(i => i + o)); }      // (ahead and behind: a sheet across, and the ground up to the sill)
      out.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(P.length), 3)); out.setIndex(I); }
    put(out, this._mat(VERT + 'void main() { PLACE }', OUT_F), 'hall-outside', 12);
    this.floor = put(this.floorGeo, this._mat(FLOOR_V, FLOOR_F, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }), 'hall-floor', -3);
    { const n = 110, p = [], w = []; let s = 5; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < n; i++) { const L = LAMPS[i % LAMPS.length], y = 0.5 + 7.5 * r(), a = 6.283 * r(), d = Math.sqrt(r()) * (0.4 + (HALL.lampY - y) * 0.55); p.push(L.x + Math.cos(a) * d, y, L.z + Math.sin(a) * d); w.push(0.05 + 0.1 * r(), 0.04 + 0.09 * r(), 0.05 + 0.1 * r(), 6.28 * r()); }
      for (let i = 0; i < 90; i++) { const z = 34 - 60 * r(); p.push(HALL.gate[0] + (HALL.gate[1] - HALL.gate[0]) * r() + 0.24 * (HALL.z - z), 0.4 + 5.6 * r(), z); w.push(0.05 + 0.1 * r(), 0.04 + 0.09 * r(), 0.05 + 0.1 * r(), 6.28 * r()); }      // (and as many in the low sun)
      const d = new THREE.BufferGeometry(); d.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); d.setAttribute('aWay', new THREE.Float32BufferAttribute(w, 4)); this.dust = new THREE.Points(d, this._mat(DUST_V, DUST_F, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); this.dust.frustumCulled = false; this.dust.renderOrder = 5; this.dust.name = 'hall-dust'; G.add(this.dust); }
    { const n = 28, p = [], q = [], f = [], ix = [], y1 = HALL.lampY - 0.05, y0 = 1.0, r0 = 0.40, r1 = r0 + (y1 - y0) * 0.60, l = Math.hypot(1, 0.60); for (const L of LAMPS) { const o = p.length / 3; for (let i = 0; i <= n; i++) { const a = i / n * 6.2831853, c = Math.cos(a), s = Math.sin(a); for (const [r, y] of [[r1, y0], [r0, y1]]) { p.push(L.x + c * r, y, L.z + s * r); q.push(c / l, 0.60 / l, s / l); f.push(L.x, 0, L.z); } if (i < n) { const k = o + i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q, 3)); g.setAttribute('aFoot', new THREE.Float32BufferAttribute(f, 3)); g.setIndex(ix); this.beams = put(g, this._mat(BEAM_V, BEAM_F, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), 'hall-beams', 4); }
    this.made = true;
  }
  enter() {
    const j = this.jet, S = j.stage; if (this.up || !this.ok || !S || !j.renderer) return this.up;
    if (!this.made) this._build();
    const U = this.U; for (const [k, make] of this._pictures()) U[k].value ??= make();
    U.uShade.value = this.none; this.shadeFor = null; S.group.add(this.group); this.group.visible = true;
    for (const m of [S.wall, S.floor, S.pool]) m.visible = false;
    this.was = j.studioEnv; this.up = true; j.twinIn = U.uTwinIn; j.twinMap = U.uTwin; j.twinBox = U.uTwinBox; this.lampsAt(this.dark ? 0 : 1, this.dark ? SHUT : 1); this.day(); this._look(this.dark);
    return true;
  }
  // back to nothing on the card: the pictures, the hall's own mirror images and its mesh
  leave() {
    if (!this.up) return; this.up = false; const j = this.jet, S = j.stage, U = this.U; j.twinIn = j.twinMap = j.twinBox = null; U.uTwinIn.value.z = 0; U.uTwin.value = null; this.dark = false; this.when = 9; this.fire(0, 0, 0); j.floorGlow = null;
    this.group.removeFromParent(); for (const m of [S.wall, S.floor, S.pool]) m.visible = true;
    if (j.scene.environment && Object.values(this.env).some(e => e.env.texture === j.scene.environment)) j.scene.environment = this.was; j.studioEnv = this.was;
    if (U.uShade.value !== this.none) U.uShade.value?.dispose(); U.uShade.value = U.uRoom.value = null; if (U.uSil.value !== this.clear) U.uSil.value?.dispose(); U.uSil.value = this.clear; this.silFor = this.silJob = null; if (game.started) this._letGo();      // (its pictures stay while he is in the menus)
    for (const k in this.env) { this.env[k].cube.dispose(); this.env[k].env.dispose(); } this.env = {};
    for (const m of this.group.children) m.geometry.dispose();
  }
  // the colours of the hour outside (the air's own numbers), as the hall sees them: a room's eye is used to its lamps, so noon is a white blaze and night a dim blue
  day() {
    const A = this.jet.atmo, h = A?.ambHorizon ?? [0.5, 0.5, 0.6], s = A?.ambSky ?? h, U = this.U, sun = A?.sunIrradiance?.(0.05) ?? [0, 0, 0], d = A?.sunDir, up = clamp(d?.y ?? 0.3, 0, 1), flat = Math.hypot(d?.x ?? 0, d?.z ?? 1) || 1;
    // (the door looks toward the low sun: its colours are those of that side of the sky)
    let g = h; try { if (d && A.sample) g = A.sample(d.x / flat, 0.05, d.z / flat, [0, 0, 0]); } catch { g = h; }
    const luma = c => 0.25 * c[0] + 0.65 * c[1] + 0.1 * c[2] || 1e-6, lum = luma(h), side = luma(g), glow = lum + 0.012 * (sun[0] + sun[1] + sun[2]) * up, k = 3.7 * glow / (glow + 0.55), night = clamp((0.17 - lum) / 0.08, 0, 1);
    this.k = k * (1 - 0.93 * night); const hue = (c, l, i, e) => Math.pow(Math.max(1e-3, c[i] / l), e), set = (u, f, m) => u.value.set(f(0), f(1), f(2)).multiplyScalar(m), low = up < 0.25 ? 1 : 0.8;
    // (round 20: the hall is dark and the eye used to it: what comes in at the door is a cool grey behind whoever looks; at the gate it is always the warm side of the sky, by night the floodlights')
    const own = low === 1 ? 0.55 : 0.28, shut = (1 - night) * (1 - clamp((luma(sun) / Math.max(lum, 1e-3) - 1.6) / 2, 0, 1)), high = clamp((up - 0.25) / 0.3, 0, 1) * clamp(luma(sun) / 8, 0, 1), gold = i => (1 - own + own * hue(g, side, i, 0.9)) * (([1.22, 0.93, 0.56][i] * (1 - high) + [1.02, 1.18, 1.42][i] * high) * (1 - shut) + [0.93, 1.0, 1.10][i] * shut), flood = [1.0, 0.68, 0.38], lift = (0.75 + 0.25 * k / 3) * (game.scenery?.sky === 'storm' ? 0.55 : 1);
    set(U.uDay, i => 0.6 * hue(h, lum, i, 0.6) + 0.4 * hue(s, luma(s), i, 0.35), 0.46 * this.k + 0.03 * night); set(U.uSkyLow, i => hue(h, lum, i, 0.65), this.k * 0.62); set(U.uSkyHigh, i => hue(s, luma(s), i, 1.1), this.k * 0.42);
    const blaze = 1 + 1.3 * high;      // (at noon what lies outside is far too bright for an eye or a camera set for the lamps)
    set(U.uSunLow, i => (1 - night) * gold(i) * 0.98 * low * lift * blaze + night * [0.016, 0.026, 0.046][i], 1); set(U.uSunHigh, i => (1 - night) * hue(s, luma(s), i, 1) * [0.95, 0.86, 1.05][i] * 0.30 * lift * blaze + night * [0.004, 0.008, 0.018][i], 1);
    this.gate = [0, 1, 2].map(i => (1 - night) * gold(i) * 1.9 * low * lift + night * flood[i] * 0.55);
    // (concrete in a high sun is brighter than the sky over it: it was darker, and looked like a grey sea)
    set(U.uGround, i => [0.31, 0.29, 0.25][i] * (0.55 + 0.45 * hue(g, side, i, 0.9)), (0.34 + 0.20 * this.k) * (1 - 0.8 * night) * (1 + 5 * high)); U.uNight.value = night; U.uLowSun.value = (1 - night) * clamp(1.5 - 4 * up, 0.12, 1); this.hour = lum;
    U.uRainy.value = game.scenery?.sky === 'storm' ? 1 : 0; this.sun = sunOf(sun, h, up, game.scenery?.sky, night); U.uSunAt.value.set(this.sun.aside, this.sun.up);
    // (the light behind the tail as the aircraft's own paint has it: the evening from the gate, or, where the low sun reaches the aircraft, the sun itself)
    { const S = this.sun, g = this.gate, k = Math.max(...S.light) / SUN * clamp((9 / S.up - 24) / 12, 0, 1), c = g.map((v, i) => v + 0.45 * k * S.light[i]), m = Math.max(...c, 1e-3), f = Math.min(1, 1.6 * k); this.rim = { color: c.map(v => v / m), strength: m, at: [-8.2 + f * (S.aside * 27 + 8.2), 5.2 + f * (S.up * 27 + 2 - 5.2), 25 + 2 * f] }; } this.lampsAt(this.inner);
  }
  // the lamps from out (0) to full (1); `open`: how much of the evening the gate lets in (an aircraft still to be won stands with it all but shut out)
  lampsAt(inner, open = this.open) { this.inner = inner; this.open = open; const U = this.U; U.uInner.value.set(...WARM).multiplyScalar(2.5 * inner); if (this.gate) U.uWarm.value.set(...this.gate).multiplyScalar(open); if (this.sun) U.uSunIn.value.set(...this.sun.light).multiplyScalar(open); }
  // the hall seen all round from where the aircraft stands: once with the lamps lit, once with them out, kept while the hangar is open
  // (round 27: for the dark one the long lamps are left glowing in the PICTURE only: thin lines of light along back, wings and fins, as in a photograph of a car nobody may see yet)
  _look(dark) {
    const j = this.jet, U = this.U, key = dark ? 'dark' : 'lit'; let e = this.env[key];
    if (!e) {
      const size = dark ? 128 : 256, cube = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), eye = new THREE.CubeCamera(0.3, 200, cube), scene = new THREE.Scene(), home = this.group.parent, r = j.renderer, was = [this.inner, this.open], rt = r.getRenderTarget(), auto = r.autoClear;
      this.lampsAt(dark ? 0.16 : 1, dark ? SHUT : 1); U.uRoom.value = this.black ??= (() => { const f = new Uint8Array([6, 6, 7, 255]), t = new THREE.CubeTexture(Array.from({ length: 6 }, () => { const d = new THREE.DataTexture(f, 1, 1); d.needsUpdate = true; return d; })); t.needsUpdate = true; return t; })();
      const keep = U.uToStage.value.clone(), glass = U.uLampGlass.value; U.uToStage.value.identity(); U.uLampGlass.value = 26; this.dust.visible = this.mirror.visible = this.beams.visible = false; const blend = this.floor.material.blending; this.floor.material.blending = THREE.NoBlending; this.floor.renderOrder = -10;
      scene.add(this.group); eye.position.set(0, 1.3, 0);      // (so low that no lamp lies across an edge of the round picture)
       scene.add(eye); r.autoClear = true;
      try { eye.update(r, scene); const P = new THREE.PMREMGenerator(r), env = P.fromCubemap(cube.texture); P.dispose(); e = this.env[key] = { cube, env }; if (!dark) { U.uLampGlass.value = 1.2; eye.update(r, scene); } }      // (once more with the lamps' glass dim: the floor works them out for itself)
      finally { r.setRenderTarget(rt); r.autoClear = auto; home?.add(this.group); U.uToStage.value.copy(keep); U.uLampGlass.value = glass; this.dust.visible = this.mirror.visible = this.beams.visible = true; this.floor.material.blending = blend; this.floor.renderOrder = -3; this.lampsAt(...was); }
    }
    U.uRoom.value = e.cube.texture; j.studioEnv = e.env.texture; j.scene.environment = e.env.texture; this.sees = key;
  }
  // the aircraft as the low sun sees it (hangar-room-sun.js): for another aircraft, or another hour
  _sil() {
    const j = this.jet, M = j.model, S = j.stage?.group; this.silFor = M; this.silUp = this.sun?.up; const old = this.U.uSil.value; this.U.uSil.value = this.clear; this.silJob = null; if (old && old !== this.clear) old.dispose();
    if (!M || !S || !this.sun || !(this.sun.light[0] > 0)) return;
    try {
      S.updateMatrix(); const back = S.matrix.clone().invert(), v = new THREE.Vector3(), G = M.anchors?.gear ?? [], on = G.length >= 3 ? G.map(p => { v.copy(p).applyMatrix4(back); return [v.x, v.z]; }) : [];
      this.silJob = silhouetteSteps(piecesOf(M), q => { v.set(q.x, q.y, q.z).applyMatrix4(back); q.x = v.x; q.y = v.y; q.z = v.z; }, on, this.sun.aside, this.sun.up);
    } catch (e) { console.warn('No long shadow:', e?.message ?? e); }
  }
  // (a few thousandths of a second a frame until it is there; `all`: the whole of it now)
  _silWork(all = game.params?.has?.('still')) {
    const t0 = performance.now(); let s; try { do s = this.silJob.next(); while (!s.done && (all || performance.now() - t0 < 3)); } catch (e) { this.silJob = null; console.warn('No long shadow:', e?.message ?? e); return; }
    if (!s.done) return; this.silJob = null; const t = new THREE.DataTexture(s.value, SIL.w, SIL.h, THREE.RedFormat);
    t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; this.U.uSil.value = t;
  }
  // another aircraft on show: its own shadow
  _shade() {
    const j = this.jet, box = j.model?.size?.box; this.shadeFor = j.model; if (!box) return;
    { const G = j.model.anchors?.gear ?? [], S = j.stage.group, v = new THREE.Vector3(); S.updateMatrix(); const back = S.matrix.clone().invert(), F = onFloor(G.length >= 3 ? G.map(p => { v.copy(p).applyMatrix4(back); return [v.x, v.z]; }) : []); this.chocks.geometry.dispose(); this.chocks.geometry = this._things(F, F.lit); }
    try { const z = (box.min.z + box.max.z) / 2, data = shadeOf(maskOf(j.model.id, box, z)), t = new THREE.DataTexture(data, SHADE, SHADE); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; const old = this.U.uShade.value; this.U.uShade.value = t; if (old && old !== this.none) old.dispose(); this.U.uShadeAt.value.set(0, z, 1 / SHADE_WIDE, 1); } catch (e) { console.warn('No shadow under it:', e?.message ?? e); }
  }
  // The lamps come on one row after the other (`slow`: the moment an aircraft has been won), or go out
  light(dark, slow = false) { if (dark === this.dark && !slow) return; this.dark = dark; this.when = 0; this.slow = slow && !dark; if (this.slow) this.lampsAt(0); }
  frame(dt, tall) {
    const j = this.jet; if (!this.up && !this.enter()) return false;
    const U = this.U; this.t += dt; U.uTime.value = this.t % 3600; if (tall) U.uTall.value = tall;
    if (this.shadeFor !== j.model) this._shade();
    U.uShadeAt.value.w = this.dark ? 0.55 : 1;                // (with the lamps out what light there is comes from all round: the floor under it was one black hole)
    if (this.silFor !== j.model || this.silUp !== this.sun?.up) this._sil(); if (this.silJob) this._silWork();
    const lum = j.atmo?.ambHorizon ? 0.25 * j.atmo.ambHorizon[0] + 0.65 * j.atmo.ambHorizon[1] + 0.1 * j.atmo.ambHorizon[2] : this.hour; if (Math.abs(lum - this.hour) > 0.004 && (this.since = (this.since ?? 0) + dt) > 0.6) { this.since = 0; this.day(); for (const k in this.env) { this.env[k].cube.dispose(); this.env[k].env.dispose(); } this.env = {}; this.sees = null; }
    // (a lamp of this kind strikes, sags and climbs: a flick, then up over most of a second)
    if (this.when < 6) {
      this.when += dt; const w = this.when, strike = t => (t < 0 ? 0 : t < 0.07 ? 0.7 : t < 0.14 ? 0.15 : Math.min(1, 0.45 + 0.55 * (1 - Math.exp(-(t - 0.14) * 4.2))));
      if (this.dark) { const k = Math.exp(-w * 9); this.lampsAt(this.inner * k, SHUT + (this.open - SHUT) * k); if (w > 0.6) { this.lampsAt(0, SHUT); this.when = 9; } }
      else if (this.slow) { if (w > 0.95 && w - dt <= 0.95) this.struck = true; this.lampsAt(strike(w - 0.95), this.open + (1 - this.open) * Math.min(1, dt * 1.5)); } else this.lampsAt(strike(w - 0.02), this.open + (1 - this.open) * Math.min(1, dt * 2.5));
      if (w > 4.5 && !this.dark) { this.lampsAt(1, 1); this.when = 9; }
    }
    const see = this.inner > 0.3 ? 'lit' : 'dark'; if (this.sees !== see) this._look(see === 'dark');
    { const g = j.floorGlow ??= [0, 0, 0], w = U.uWarm.value, s = U.uSunIn.value; g[0] = (this.dark ? 0.34 : 0.20) + 1.30 * this.inner + 0.12 * w.x + 0.05 * s.x; g[1] = (this.dark ? 0.31 : 0.19) + 1.17 * this.inner + 0.12 * w.y + 0.05 * s.y; g[2] = (this.dark ? 0.28 : 0.19) + 1.01 * this.inner + 0.12 * w.z + 0.05 * s.z; }      // (the pools of light under the lamps, as its belly sees them: with a dark floor it was a black cut-out from below)
    j.stage.group.updateWorldMatrix(true, false); U.uToStage.value.copy(j.stage.group.matrixWorld).invert();
    return true;
  }
}
