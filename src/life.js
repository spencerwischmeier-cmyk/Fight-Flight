// Life, small and cheap: fishing boats and a ferry with their wakes, gulls that follow them and scatter from a jet, flocks over the
// cliffs, whales, smoke that leans with the wind, cars on the roads after dark, the lighthouses' turning beams. Two draw calls
// (solid things, and see-through ones), and nothing is worked out in JavaScript as they move: every corner knows whose it is and
// the vertex shader asks the clock where that is now. Boats, ferry and whales go round long ellipses that were checked to lie on
// water (tools/scenerylifetest.node.mjs); a ferry's is so thin that it runs from one harbour to the other and back.
import * as THREE from 'three';
import { game } from './game.js';

const WIND = [0.92, 0.39];                    // the way the clouds drift, too (world.js)
// Whoever moves: the middle of its ellipse, one long half axis (x, z), the other half axis' length, where on it at the start (turns), metres a
// second along the long side, and what it is
const boat = (x, z, ax, az, b, at, speed = 3.6) => ({ x, z, ax, az, b, at, speed, kind: 'boat' });
export const MOVERS = [
  { x: 27650, z: 22700, ax: 5250, az: 9000, b: 700, at: 0.80, speed: 11, kind: 'ferry' },            // Harrow Quay to Stonewake Harbour
  boat(33350, 31250, 300, 420, 260, 0.10), boat(32150, 30500, -260, 520, 300, 0.55), boat(34500, 32300, 520, 160, 240, 0.8, 3),    // off Harrow Quay
  boat(22500, 13800, 300, 300, 260, 0.3), boat(21900, 12600, -150, 480, 280, 0.7),                    // off Stonewake Harbour
  boat(23000, 33300, 480, 260, 320, 0.2), boat(19300, 33700, 500, 120, 300, 0.6),                     // round the atoll's reef, where the fish are
  boat(27100, 35600, 640, 260, 420, 0.45, 4.2), boat(27700, 36300, 420, 420, 350, 0.95, 4),           // ahead of where a flight starts
  boat(47200, 47500, 240, 500, 300, 0.15), boat(20900, 47200, 200, 520, 280, 0.5),                    // under Cleftmoor and Kiln Head
  { x: 29300, z: 41800, ax: 900, az: 500, b: 500, at: 0.1, speed: 2.4, kind: 'whale' }, { x: 29330, z: 41840, ax: 900, az: 500, b: 500, at: 0.105, speed: 2.4, kind: 'whale' }, { x: 29260, z: 41850, ax: 900, az: 500, b: 500, at: 0.094, speed: 2.4, kind: 'whale' },
  boat(58300, 15900, 520, 200, 300, 0.35), boat(54300, 9300, 180, 560, 300, 0.7),                      // off Hoarfell, clear of the ice
  { x: 55900, z: 16600, ax: 700, az: 400, b: 420, at: 0.4, speed: 2.4, kind: 'whale' }, { x: 55935, z: 16640, ax: 700, az: 400, b: 420, at: 0.406, speed: 2.4, kind: 'whale' },
];
// Birds: how many, and whose (a boat's number in MOVERS), or over which cliff
export const FLOCKS = [{ of: 1, n: 14 }, { of: 4, n: 12 }, { of: 6, n: 12 }, { of: 8, n: 16 }, { of: 10, n: 10 },
  { x: 26250, z: 11510, y: 250, n: 18 }, { x: 19700, z: 46900, y: 200, n: 14 }, { x: 53230, z: 42900, y: 330, n: 16 }, { x: 31534, z: 23575, y: 130, n: 16 }, { x: 58240, z: 12180, y: 220, n: 14 }];

const PATH = /* glsl */`
attribute vec4 aPath, aMove;      // the ellipse: its middle and one half axis; the other's length, where on it, turns a second, what it is
uniform float uTime, uAmbK, uSunK, uFill, uLamps, uHazeB;
uniform sampler2D uSkyLut, uWeather;
uniform vec3 uDrift, uSunDir, uSunLow, uAmbSky;
uniform vec2 uSunAz;
uniform vec3 uShip;                // the carrier (src/carrier.js): where it is, and how wide a berth everybody gives it (0: there is none)
varying vec4 vCol;
varying vec3 vAir;
const vec2 WIND = vec2(${WIND});
vec3 skyLut(vec3 d) {
  float e = asin(clamp(d.y, 0.0, 1.0)), v = sqrt(e * 0.63661977);
  vec2 h = d.xz / max(length(d.xz), 1e-5);
  float u = acos(clamp(dot(h, uSunAz), -1.0, 1.0)) * 0.31830989;
  return texture2D(uSkyLut, vec2(u * (127.0 / 128.0) + 0.5 / 128.0, v * (63.0 / 64.0) + 0.5 / 64.0)).rgb;
}
vec2 near(vec2 p) { return mod(p - cameraPosition.xz + 32768.0, 65536.0) - 32768.0; }      // (from the camera, by the world's nearest copy)
float here = 1.0;                  // (nothing left of a boat that the carrier runs down)
// where a mover is, back metres behind itself along its own track, and the way it heads
void along(float back, out vec2 at, out vec2 way) {
  float a = length(aPath.zw), t = 6.2831853 * (aMove.y + fract(uTime * aMove.z)), b = aMove.x;
  vec2 A = aPath.zw, B = vec2(-A.y, A.x) / a * b;
  float pace = length(-A * sin(t) + B * cos(t));
  t -= back / max(pace, 60.0);
  at = near(aPath.xy) + A * cos(t) + B * sin(t);
  way = normalize(-A * sin(t) + B * cos(t));
  if (uShip.z > 0.0 && a > 100.0) {                          // round the carrier: the nearer the track goes to it, the further out it is bent (one that would go right through it is not there)
    vec2 d = at - near(uShip.xy); float l = max(length(d), 1.0), out2 = sqrt(l * l + uShip.z * uShip.z); d /= l; here = smoothstep(220.0, 420.0, l);
    at += d * (out2 - l);
    way = normalize(d * dot(way, d) * l / out2 + (way - d * dot(way, d)) * out2 / l);
  }
}
float hazeTo(vec3 to, float dist) {
  float h0 = cameraPosition.y, h1 = max(h0 + to.y, 0.0), dh = h0 - h1;
  float thick = abs(dh) > 1.0 ? 1300.0 * (exp(-h1 / 1300.0) - exp(-h0 / 1300.0)) / dh : exp(-h0 / 1300.0);
  float k = exp(-uHazeB * dist * thick);
  vAir = skyLut(normalize(vec3(to.x, 0.004 * dist, to.z))) * (1.0 - k);
  return k;
}
float sunAt(vec2 to) {
  vec2 az = uSunDir.xz / max(uSunDir.y, 0.0244);
  return 1.0 - 0.9 * textureLod(uWeather, (cameraPosition.xz + to - uDrift.xy + az * 1700.0) / 65536.0, 0.0).r;
}
void gone() { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vCol = vec4(0.0); vAir = vec3(0.0); }
`;
// kinds of solid thing: 0 a boat, 1 a bird, 2 a whale
export const SOLID_VERT = PATH + /* glsl */`
attribute vec4 aTint, aBird;     // colour, and how it glows after dark; a bird's own circle: radius, height, its number, the side its wing is on
void main() {
  gone();
  float kind = aMove.w;
  vec2 at, way; along(0.0, at, way);
  float off = length(vec3(at, cameraPosition.y));
  if (off > (kind == 1.0 ? 2200.0 : 14000.0)) return;
  vec3 p = position, n = normal; vec3 to;
  float dusky = 1.0;
  if (kind == 1.0) {
    // each bird has a ring, a height and a pace of its own; when a jet comes by they burst outward and up
    float seed = aBird.z, w = (seed < 0.5 ? 1.0 : -1.0) * (0.22 + 0.25 * fract(seed * 7.3)), a = 6.2831853 * seed + uTime * w;
    float fright = 1.0 - smoothstep(130.0, 520.0, off);
    float r = aBird.x * (1.0 + 0.25 * sin(uTime * 0.31 + seed * 40.0)) + 85.0 * fright * (0.5 + fract(seed * 13.7));
    vec2 out2 = vec2(cos(a), sin(a) * 0.8);
    way = normalize(vec2(-sin(a), cos(a) * 0.8) * sign(w) + out2 * fright * 1.5);
    to = vec3(at + out2 * r, 0.0).xzy; to.y = aBird.y + 5.0 * sin(uTime * 0.43 + seed * 25.0) + 28.0 * fright * fract(seed * 5.1) - cameraPosition.y;
    float d = length(to), big = max(1.5, d * 0.0028);      // (a little larger than life, and never less than a speck)
    if (d > 1500.0) return;
    // wings beat and then glide
    float beat = sin(uTime * (7.0 + 5.0 * fright) + seed * 60.0) * max(smoothstep(-0.35, 0.35, sin(uTime * 0.6 + seed * 31.0)), fright);
    p.y += abs(p.z) * (0.18 + 0.75 * beat); p *= big * (1.0 - smoothstep(1100.0, 1500.0, d));
    n = vec3(0.0, 1.0, 0.0);
  } else {
    to = vec3(at.x, -cameraPosition.y, at.y);
    float t = uTime + aMove.y * 90.0;
    if (kind == 2.0) {                                       // up for a few breaths, then a long dive
      float turn = fract(t / 47.0), up = smoothstep(0.0, 0.05, turn) * (1.0 - smoothstep(0.30, 0.36, turn));
      p.y += 1.1 * sin(turn * 90.0) * up - 5.0 * (1.0 - up) - p.x * 0.10 * cos(turn * 90.0);
    } else { p.y += 0.25 * sin(t * 0.9) + p.x * 0.012 * sin(t * 0.8 + 1.0) * step(length(aPath.zw), 3000.0); p.y += p.z * 0.05 * sin(t * 1.1) * step(length(aPath.zw), 3000.0); }
  }
  vec3 fwd = vec3(way.x, 0.0, way.y), side = vec3(-way.y, 0.0, way.x);
  p = p * here - vec3(0.0, 4.0 - 4.0 * here, 0.0);
  to += fwd * p.x + vec3(0.0, p.y, 0.0) + side * p.z;
  vec3 N = normalize(fwd * n.x + vec3(0.0, n.y, 0.0) + side * n.z);
  float dist = length(to), k = hazeTo(to, dist), up = N.y * 0.5 + 0.5;
  vec3 amb = (uAmbSky * (0.35 + 0.65 * up) * 2.6 + vec3(0.8, 0.95, 1.15) * uFill * (0.5 + 0.5 * up)) * uAmbK;
  float sun = max(dot(N, uSunDir), 0.0); if (kind == 1.0) sun = 0.55;                        // (light comes through a wing)
  vec3 col = aTint.rgb * (uSunLow * uSunK * sun * sunAt(to.xz) * 0.3183 + amb) + aTint.a * uLamps * vec3(1.0, 0.72, 0.4) * 0.12;
  vCol = vec4(col * k + vAir, 1.0);
  gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + to, 1.0);
}`;
export const SOLID_FRAG = /* glsl */`
uniform sampler2D uCloudTex;
uniform vec2 uVeilRes;
uniform float uCloudLow;
varying vec4 vCol;
varying vec3 vAir;
void main() {
  vec3 col = vCol.rgb;
  float above = smoothstep(uCloudLow, uCloudLow + 40.0, cameraPosition.y);
  if (above > 0.0) { vec4 cl = texture2D(uCloudTex, gl_FragCoord.xy / uVeilRes); col = mix(col, col * cl.a + cl.rgb, above); }
  gl_FragColor = vec4(col, 1.0);
}`;
// kinds of see-through thing: 10 a wake, 11 smoke, 12 a car's lamps, 13 a lighthouse's beam. What aSoft holds depends on it (see softMesh)
export const SOFT_VERT = PATH + /* glsl */`
attribute vec4 aSoft;
varying vec3 vAt;                 // across, along, and which kind
varying vec2 vWet;                // a wake: where on the sea (its foam lies still in the water)
void main() {
  vWet = vec2(0.0);
  gone(); vAt = vec3(position.xy, aMove.w);
  float kind = aMove.w;
  vec3 to; float a = 0.0, solid = 1.0; vec3 col = vec3(0.0), grey = (uAmbSky * 1.5 + vec3(0.6, 0.7, 0.85) * uFill) * uAmbK;
  if (kind == 10.0) {
    vec2 at, way; float back = aSoft.x * position.y;         // aSoft: length, half width at the stern, half width at the end, how strong
    along(back + aSoft.x * 0.02, at, way);
    if (length(at) > 9000.0) return;
    vec2 side = vec2(-way.y, way.x);
    to = vec3(at + side * position.x * mix(aSoft.y, aSoft.z, position.y), 0.35).xzy; vWet = to.xz + cameraPosition.xz; to.y -= cameraPosition.y;
    a = aSoft.w * here * (1.0 - smoothstep(6000.0, 9000.0, length(to)));
    col = (grey + uSunLow * uSunK * sunAt(to.xz) * (0.05 + 0.25 * max(uSunDir.y, 0.0))) * 0.85;
  } else if (kind == 11.0) {
    // smoke: a string of puffs that rise, lean and spread. aSoft: height of the chimney, its number in the string (0 to 1), size, speed of the wind on it
    vec2 at, way; along(0.0, at, way);
    if (length(at) > 11000.0) return;
    float age = fract(aSoft.y + uTime / 26.0), size = aSoft.z * (0.35 + 2.6 * sqrt(age));
    to = vec3(at + WIND * aSoft.w * age * 26.0, 0.0).xzy;
    to.y = aSoft.x + size * 0.4 + aSoft.z * 5.5 * pow(age, 0.6) - cameraPosition.y;
    to.xz += vec2(sin(aSoft.y * 47.0), cos(aSoft.y * 31.0)) * size * 0.5 * age;
    vec3 f = normalize(to), r = normalize(vec3(-f.z, 0.0, f.x)), u = cross(r, f);
    to += (r * position.x + u * position.y) * size;
    a = 0.42 * here * smoothstep(0.0, 0.05, age) * pow(1.0 - age, 1.6);
    col = (grey + uSunLow * uSunK * sunAt(to.xz) * (0.10 + 0.10 * max(dot(f, uSunDir), 0.0))) * 0.55;
  } else if (kind == 12.0) {
    // a car: aPath is one length of road (from, to), aMove the heights of its ends and its place in the road, aSoft: seconds to drive it, share of cars, side
    if (uLamps < 0.5) return;
    float turn = uTime / aSoft.x - aMove.z, id = floor(turn), f = turn - id;      // the same car goes on from one length to the next
    if (fract(sin(id * 12.9898 + aSoft.z * 71.0) * 43758.5453) > aSoft.y) return;
    vec2 q0 = near(aPath.xy), q1 = q0 + aPath.zw, d = normalize(aPath.zw);
    vec2 at = mix(q0, q1, f) + vec2(-d.y, d.x) * 2.2;
    to = vec3(at.x, mix(aMove.x, aMove.y, f) + 1.2 - cameraPosition.y, at.y);
    float dist = length(to); if (dist > 9000.0) return;
    float toward = dot(d, -to.xz / dist), px = dist * 0.0012, size = max(1.6 + 1.6 * max(toward, 0.0), 1.5 * px);
    vec3 fw = to / dist, r = normalize(vec3(-fw.z, 0.0, fw.x)), u = cross(r, fw);
    to += (r * position.x + u * position.y) * size;
    solid = 0.0; a = 1.0;
    col = (toward > 0.0 ? vec3(1.0, 0.86, 0.62) * (0.25 + 0.75 * toward) : vec3(0.75, 0.05, 0.02) * 0.6) * uLamps * 6.0 * clamp(3.0 / size, 0.25, 1.0);
  } else {
    // a beam: aSoft: height of the lantern, seconds to a turn, where it starts, which of its two ends
    if (uLamps < 0.5) return;
    vec2 at = near(aPath.xy); if (length(at) > 16000.0) return;
    float t = 6.2831853 * (uTime / aSoft.y + aSoft.z) + 3.14159265 * aSoft.w, s = 4.0 + 1300.0 * position.y * position.y;
    vec3 d = vec3(cos(t), 0.012, sin(t)), root = vec3(at.x, aSoft.x - cameraPosition.y, at.y);
    to = root + d * s;
    vec3 across = normalize(cross(d, normalize(to)) + vec3(0.0, 1e-4, 0.0));
    to += across * position.x * (1.6 + 0.022 * s);
    solid = 0.0; a = 1.0;
    float face = max(dot(d, -normalize(root)), 0.0);          // much brighter when it swings toward the eye
    col = vec3(1.0, 0.90, 0.68) * uLamps * (0.20 + 0.7 * pow(face, 24.0)) * pow(1.0 - position.y, 1.5);
  }
  float dist = length(to), k = hazeTo(to, dist);
  vCol = vec4(col * k + vAir * solid, a); vAir = vec3(solid);
  gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + to, 1.0);
}`;
export const SOFT_FRAG = /* glsl */`
uniform sampler2D uCloudTex, uNoise;
uniform vec2 uVeilRes;
uniform float uCloudLow, uTime;
varying vec4 vCol;
varying vec3 vAir, vAt;
varying vec2 vWet;
void main() {
  float a = vCol.a, x = abs(vAt.x), y = vAt.y;
  if (vAt.z < 10.5) {
    // churned water down the middle, whole at the stern and soon a lace that comes apart; and the two arms of the bow wave, broken into lengths
    float n = texture2D(uNoise, vWet / 41.0).r, net = 1.0 - smoothstep(0.02, 0.36, texture2D(uNoise, vWet / 23.0).b), fine = texture2D(uNoise, vWet.yx / 7.0).g;
    x += (n - 0.5) * 0.5 * smoothstep(0.02, 0.4, y); float left = 1.0 - y;
    float mid = (1.0 - smoothstep(0.05, 0.42, x)) * left * (0.70 + 0.60 * exp(-6.0 * y)), arm = smoothstep(0.56, 0.84, x) * (1.0 - smoothstep(0.88, 1.0, x)) * pow(left, 1.8) * smoothstep(0.0, 0.05, y) * smoothstep(0.42, 0.60, n);
    float want = min(max(mid, 1.15 * arm), 1.0);
    a *= smoothstep(0.95 - want, 1.30 - 0.75 * want, 0.36 * net + 0.75 * fine) * (0.60 + 0.40 * want) + 0.24 * mid;
  } else if (vAt.z < 11.5) { float r = dot(vAt.xy, vAt.xy); a *= max(1.0 - r, 0.0) * smoothstep(0.25, 0.7, texture2D(uNoise, vAt.xy * 0.11 + vCol.a * 0.7).r + 0.25 * (1.0 - r)); }
  else if (vAt.z < 12.5) { a *= max(1.0 - dot(vAt.xy, vAt.xy), 0.0); a *= a; }
  else a *= (1.0 - x) * (1.0 - x);
  vec3 col = vCol.rgb * a;
  float above = smoothstep(uCloudLow, uCloudLow + 40.0, cameraPosition.y);
  if (above > 0.0) { vec4 cl = texture2D(uCloudTex, gl_FragCoord.xy / uVeilRes); col = mix(col, col * cl.a + cl.rgb * a * vAir.r, above); }
  gl_FragColor = vec4(col, a * vAir.r);
}`;

// ---- the shapes, in metres: x ahead, y up from the water, z to the right; one flat colour a face
function shape() {
  const pos = [], nor = [], tint = [];
  const tri = (a, b, c, col, glow = 0) => {
    const u = b.map((v, i) => v - a[i]), v = c.map((w, i) => w - a[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1;
    for (const p of [a, b, c]) { pos.push(...p); nor.push(n[0] / l, n[1] / l, n[2] / l); tint.push(...col, glow); }
  };
  const quad = (a, b, c, d, col, glow) => { tri(a, b, c, col, glow); tri(a, c, d, col, glow); };
  // a box without its underside
  const box = (x0, x1, y0, y1, z0, z1, col, glow = 0, top = col) => {
    quad([x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], col, glow); quad([x0, y0, z1], [x0, y0, z0], [x0, y1, z0], [x0, y1, z1], col, glow);
    quad([x1, y0, z1], [x0, y0, z1], [x0, y1, z1], [x1, y1, z1], col, glow); quad([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], col, glow);
    quad([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], top, 0);
  };
  // a hull: half widths at the stern, amidships and by the bow, narrower at the water than at the deck, which rises to the bow
  const hull = (l, w, h, rise, col, deck) => {
    const R = [[-l, 0.80, h], [-l * 0.2, 1, h], [l * 0.55, 0.78, h + rise * 0.4], [l, 0.03, h + rise]].map(([x, k, y]) => ({ x, y, d: w * k, b: w * k * 0.78 }));
    for (let i = 0; i < 3; i++) {
      const a = R[i], b = R[i + 1], bx = i === 2 ? b.x * 0.9 : b.x;
      quad([a.x, -0.8, a.b], [a.x, a.y, a.d], [b.x, b.y, b.d], [bx, -0.8, b.b], col); quad([bx, -0.8, -b.b], [b.x, b.y, -b.d], [a.x, a.y, -a.d], [a.x, -0.8, -a.b], col);
      quad([a.x, a.y * 0.8, -a.d * 0.95], [b.x, b.y * 0.8, -b.d * 0.95], [b.x, b.y * 0.8, b.d * 0.95], [a.x, a.y * 0.8, a.d * 0.95], deck);
    }
    const s = R[0]; quad([s.x, -0.8, -s.b], [s.x, s.y, -s.d], [s.x, s.y, s.d], [s.x, -0.8, s.b], col);
  };
  return { pos, nor, tint, tri, quad, box, hull };
}
const HULLS = [[0.05, 0.12, 0.24], [0.34, 0.06, 0.04], [0.05, 0.20, 0.16], [0.50, 0.49, 0.45]], WHITE = [0.62, 0.62, 0.59], WOOD = [0.27, 0.20, 0.13], DARK = [0.08, 0.085, 0.09];
export const SHAPES = {
  boat(k) {
    const s = shape(); s.hull(8.5, 2.7, 1.9, 1.5, HULLS[k % 4], WOOD);
    s.box(-1.0, 3.2, 1.4, 4.3, -1.5, 1.5, WHITE, 0, DARK); s.box(3.21, 3.24, 2.9, 3.8, -1.3, 1.3, DARK, 1.4);          // the wheelhouse and its window, lit after dark
    s.box(-5.6, -5.3, 1.5, 7.2, -0.14, 0.14, DARK); s.tri([-5.5, 6.9, 0], [-8.6, 4.6, 0], [-5.5, 6.4, 0], DARK); s.tri([-5.5, 6.4, 0], [-8.6, 4.6, 0], [-5.5, 6.9, 0], DARK);   // mast and gallows
    s.box(-4.6, -2.2, 1.4, 2.1, -1.2, 1.2, [0.42, 0.20, 0.06]);                                                         // the net
    return s;
  },
  ferry() {
    const s = shape(); s.hull(43, 8.2, 6.5, 2.4, [0.07, 0.10, 0.17], [0.30, 0.31, 0.30]);
    s.box(-37, 27, 5.4, 9.6, -7.4, 7.4, WHITE, 0.5); s.box(-31, 21, 9.6, 12.8, -6.6, 6.6, WHITE, 0.6); s.box(8, 20, 12.8, 16.2, -7.0, 7.0, WHITE, 0.3, DARK); s.box(20.1, 20.3, 13.8, 15.4, -6.6, 6.6, DARK, 1.0);
    for (const [a, b, y, z] of [[-35, 25, 7.3, 7.5], [-29, 19, 10.6, 6.7]]) s.box(a, b, y, y + 1.1, -z, z, DARK, 2.2);         // rows of windows
    s.box(-24, -16, 12.8, 20.5, -2.4, 2.4, [0.46, 0.08, 0.05], 0, DARK); s.box(11, 11.8, 16.2, 23, -0.4, 0.4, WHITE);
    for (const z of [-6.9, 6.9]) s.box(-12, 4, 12.9, 14.2, z - 0.9, z + 0.9, [0.55, 0.24, 0.05]);                       // lifeboats
    return s;
  },
  whale() {
    const s = shape(), c = [0.045, 0.055, 0.065], X = [-7.5, -3, 1.5, 6], W = [0.25, 1.3, 1.6, 0.35], H = [0.1, 1.15, 1.35, 0.25];
    for (let i = 0; i < 3; i++) for (const z of [-1, 1]) {
      const a = [X[i], -0.7, z * W[i]], b = [X[i + 1], -0.7, z * W[i + 1]], d = [X[i], H[i], 0], e = [X[i + 1], H[i + 1], 0];
      if (z > 0) s.quad(b, a, d, e, c); else s.quad(a, b, e, d, c);
    }
    s.tri([-3.6, 1.0, 0], [-2.0, 1.2, 0], [-3.7, 2.0, 0], c); s.tri([-3.7, 2.0, 0], [-2.0, 1.2, 0], [-3.6, 1.0, 0], c);
    return s;
  },
  bird() {
    const s = shape(), c = [0.62, 0.62, 0.60], tip = [0.30, 0.31, 0.32];
    s.tri([0.30, 0, 0], [-0.28, 0, 0], [0.02, 0, 1.15], c); s.tri([0.30, 0, 0], [0.02, 0, -1.15], [-0.28, 0, 0], c); s.tri([0.55, 0, 0], [-0.6, 0, 0.09], [-0.6, 0, -0.09], tip);
    return s;
  },
};
export const BERTH = 560;                    // metres: nothing afloat comes nearer the carrier's middle than this
// where a mover is at a time, as the shader works it out: { x, z } in world metres and the way it heads (for the tests, and for whoever wants a boat)
export function moverAt(m, time, ship = null) {
  const a = Math.hypot(m.ax, m.az), t = 6.2831853 * (m.at + time * turns(m)), bx = -m.az / a * m.b, bz = m.ax / a * m.b;
  const at = { x: m.x + m.ax * Math.cos(t) + bx * Math.sin(t), z: m.z + m.az * Math.cos(t) + bz * Math.sin(t) };
  if (ship) { const dx = at.x - ship.x, dz = at.z - ship.z, l = Math.max(Math.hypot(dx, dz), 1), k = Math.hypot(l, BERTH) / l; at.x = ship.x + dx * k; at.z = ship.z + dz * k; at.here = l > 220; }
  return { ...at, wx: -m.ax * Math.sin(t) + bx * Math.cos(t), wz: -m.az * Math.sin(t) + bz * Math.cos(t) };
}
const turns = m => m.speed / (6.2831853 * Math.hypot(m.ax, m.az));      // turns a second, from metres a second on the long side

export function solidArrays() {
  const A = { position: [], normal: [], aTint: [], aPath: [], aMove: [], aBird: [] };
  const add = (s, path, move, bird) => { A.position.push(...s.pos); A.normal.push(...s.nor); A.aTint.push(...s.tint); for (let i = 0; i < s.pos.length / 3; i++) { A.aPath.push(...path); A.aMove.push(...move); A.aBird.push(...bird); } };
  MOVERS.forEach((m, k) => add(SHAPES[m.kind](k), [m.x, m.z, m.ax, m.az], [m.b, m.at, turns(m), m.kind === 'whale' ? 2 : 0], [0, 0, 0, 0]));
  let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (const f of FLOCKS) {
    const m = f.of != null ? MOVERS[f.of] : { x: f.x, z: f.z, ax: 60, az: 0, b: 40, at: 0, speed: 1 };
    for (let i = 0; i < f.n; i++) add(SHAPES.bird(), [m.x, m.z, m.ax, m.az], [m.b, m.at, turns(m), 1], f.of != null ? [8 + 42 * rnd(), 7 + 26 * rnd(), rnd(), 0] : [30 + 130 * rnd(), f.y - 70 + 120 * rnd(), rnd(), 0]);
  }
  return A;
}
// lengths of road for the cars: each road cut every 110 m or so, its heights asked of the island
export function carLengths(roads, heightAt) {
  const out = [];
  for (const road of roads) for (const way of [1, -1]) {
    const pts = way > 0 ? road : [...road].reverse();
    let k = 0;                                               // how far along the road, in seconds of driving
    for (let i = 1; i < pts.length; i++) {
      const [x0, z0] = pts[i - 1], [x1, z1] = pts[i], n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 110));
      for (let j = 0; j < n; j++) {
        const a = [x0 + (x1 - x0) * j / n, z0 + (z1 - z0) * j / n], dx = (x1 - x0) / n, dz = (z1 - z0) / n;
        out.push({ x: a[0], z: a[1], dx, dz, y0: heightAt(a[0], a[1]), y1: heightAt(a[0] + dx, a[1] + dz), at: k++, way });
      }
    }
  }
  return out;
}
export function softArrays({ heightAt = () => 0, roads = [], lighthouses = [], chimneys = [] } = {}) {
  const A = { position: [], aPath: [], aMove: [], aSoft: [] };
  const quad = (y0, y1, path, move, soft, x0 = -1, x1 = 1) => { for (const p of [[x0, y0], [x1, y0], [x1, y1], [x0, y0], [x1, y1], [x0, y1]]) { A.position.push(p[0], p[1], 0); A.aPath.push(...path); A.aMove.push(...move); A.aSoft.push(...soft); } };
  for (const m of MOVERS) {
    if (m.kind === 'whale') continue;
    const big = m.kind === 'ferry', n = big ? 8 : 4, path = [m.x, m.z, m.ax, m.az], move = [m.b, m.at, turns(m), 10];
    for (let i = 0; i < n; i++) quad(i / n, (i + 1) / n, path, move, big ? [900, 9, 62, 0.8] : [150, 2.4, 19, 0.7]);
    if (big) for (let i = 0; i < 8; i++) quad(-1, 1, path, [m.b, m.at, turns(m), 11], [19, i / 8, 4.5, 5]);
  }
  for (const c of chimneys) for (let i = 0; i < 9; i++) quad(-1, 1, [c.x, c.z, 1, 0], [0, 0, 0, 11], [c.y, i / 9 + c.x % 1, c.size, 7]);
  for (const c of carLengths(roads, heightAt)) quad(-1, 1, [c.x, c.z, c.dx, c.dz], [c.y0, c.y1, c.at, 12], [Math.hypot(c.dx, c.dz) / 17, 0.34, c.way, 0]);
  lighthouses.forEach((l, k) => { for (const end of [0, 1]) for (let i = 0; i < 4; i++) quad(i / 4, (i + 1) / 4, [l.x, l.z, 1, 0], [0, 0, 0, 13], [l.y, 2 * (5 + k * 1.3), k * 0.23, end]); });
  return A;
}

export class Life {
  constructor({ scene, shared, lamps, heightAt, roads, lighthouses, chimneys }) {
    const SIZE = { position: 3, normal: 3 };
    this.ship = { value: new THREE.Vector3() };
    const mesh = (arrays, vert, frag, name, more) => {
      const g = new THREE.BufferGeometry();
      for (const [k, a] of Object.entries(arrays)) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), SIZE[k] ?? 4));
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...shared, uLamps: lamps, uShip: this.ship }, vertexShader: vert, fragmentShader: frag, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, ...more }));
      m.name = name; m.frustumCulled = false; scene.add(m); return m;
    };
    this.solid = mesh(solidArrays(), SOLID_VERT, SOLID_FRAG, 'boats and birds', { blendDst: THREE.ZeroFactor, side: THREE.DoubleSide });
    this.soft = mesh(softArrays({ heightAt, roads, lighthouses, chimneys }), SOFT_VERT, SOFT_FRAG, 'wakes, smoke and beams', { blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide, transparent: true, depthWrite: false });
    this.triangles = (this.solid.geometry.attributes.position.count + this.soft.geometry.attributes.position.count) / 3;
  }
  update(camera, smooth) {
    const C = game.carrier, at = C?.on ? C.pos : null;
    if (at) this.ship.value.set(at.x, at.z, BERTH); else this.ship.value.z = 0;
    this.solid.visible = this.soft.visible = !smooth && camera.position.y < 5000;
  }
}
