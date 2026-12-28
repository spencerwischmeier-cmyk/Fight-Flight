// Life, small and cheap: fishing boats and a ferry with their wakes, gulls that follow them and scatter from a jet, flocks over the
// cliffs, whales, smoke that leans with the wind, cars on the roads after dark, the lighthouses' turning beams. Two draw calls
// (solid things, and see-through ones), and nothing is worked out in JavaScript as they move: every corner knows whose it is and
// the vertex shader asks the clock where that is now. Boats, ferry and whales go round long ellipses that were checked to lie on
// water (tools/scenerylifetest.node.mjs); a ferry's is so thin that it runs from one harbour to the other and back.
import { TOWNS, QUAY, PIERS, frontAt, spotOf } from './town.js';
import * as THREE from 'three';
import { half, ways } from './short-numbers.js';
import { game } from './game.js';
import { AIR_GLSL } from './air.js';
import { FOAM_GLSL, wantFoam } from './foam.js';
import { InSight, seenAt } from './in-sight.js';

const WIND = [0.92, 0.39];                    // the way the clouds drift, too (world.js)
// Whoever moves: the middle of its ellipse, one long half axis (x, z), the other half axis' length, where on it at the start (turns), metres a
// second along the long side, and what it is
const boat = (x, z, ax, az, b, at, speed = 3.6) => ({ x, z, ax, az, b, at, speed, kind: 'boat' });
export const MOVERS = [
  { x: 28136, z: 22165, ax: 5055, az: 9162, b: 350, at: 0.045, speed: 11, kind: 'ferry' },            // Harrow Quay to Stonewake Harbour, from one harbour mouth to the other (it has just cast off when the game is opened)
  boat(33350, 31250, 300, 420, 260, 0.10), boat(32150, 30500, -260, 520, 300, 0.55), boat(34500, 32300, 520, 160, 240, 0.8, 3),    // off Harrow Quay
  boat(22500, 13800, 300, 300, 260, 0.3), boat(21900, 12600, -150, 480, 280, 0.7),                    // off Stonewake Harbour
  boat(23000, 33300, 480, 260, 320, 0.2), boat(19300, 33700, 500, 120, 300, 0.6),                     // round the atoll's reef, where the fish are
  boat(27100, 35600, 640, 260, 420, 0.45, 4.2), boat(27700, 36300, 420, 420, 350, 0.95, 4),           // ahead of where a flight starts
  boat(47200, 47500, 240, 500, 300, 0.15), boat(20900, 47200, 200, 520, 280, 0.5),                    // under Cleftmoor and Kiln Head
  { x: 29300, z: 41800, ax: 900, az: 500, b: 500, at: 0.1, speed: 2.4, kind: 'whale' }, { x: 29330, z: 41840, ax: 900, az: 500, b: 500, at: 0.105, speed: 2.4, kind: 'whale' }, { x: 29260, z: 41850, ax: 900, az: 500, b: 500, at: 0.094, speed: 2.4, kind: 'whale' },
  boat(58300, 15900, 520, 200, 300, 0.35), boat(54300, 9300, 180, 560, 300, 0.7),                      // off Hoarfell, clear of the ice
  { x: 55900, z: 16600, ax: 700, az: 400, b: 420, at: 0.4, speed: 2.4, kind: 'whale' }, { x: 55935, z: 16640, ax: 700, az: 400, b: 420, at: 0.406, speed: 2.4, kind: 'whale' },
  { x: 29800, z: 32900, ax: 2300, az: -2500, b: 850, at: 0.12, speed: 7.2, kind: 'coaster' },            // a small container ship, past Harrow and out again
  { x: 32450, z: 32000, ax: 70, az: 40, b: 55, at: 0.3, speed: 0.05, kind: 'tanker' },                    // at anchor off Harrow Quay, swinging with the tide
  { x: 21500, z: 14700, ax: 60, az: 50, b: 55, at: 0.8, speed: 0.05, kind: 'tanker' },                    // and one off Stonewake
  boat(33650, 31650, 130, 90, 90, 0.4, 2.2), boat(31900, 31500, 160, 260, 150, 0.9, 2.6),                  // working the ground off the harbour mouth
];
// The wind mills on the shoulder of the hill behind Harrow Quay: old ones, thirty metres to the hub
export const MILLS = [[35060, 30330], [35190, 30395], [35330, 30440], [35475, 30500], [35600, 30590]];
const BIG = { ferry: 0.9, coaster: 1, tanker: 1 };        // how little a sea moves them
// Birds: how many, and whose (a boat's number in MOVERS), or over which cliff
export const FLOCKS = [{ of: 1, n: 14 }, { of: 4, n: 12 }, { of: 6, n: 12 }, { of: 8, n: 16 }, { of: 10, n: 10 },
  { x: 26250, z: 11510, y: 250, n: 18 }, { x: 19700, z: 46900, y: 200, n: 14 }, { x: 53230, z: 42900, y: 330, n: 16 }, { x: 31534, z: 23575, y: 130, n: 16 }, { x: 58240, z: 12180, y: 220, n: 14 }, { x: 34060, z: 30650, y: 82, n: 20, quay: true }, { x: 23340, z: 12990, y: 82, n: 12, quay: true }];      // (the last two are the harbours' own)

// Rooks on the open ground of Harrow (round 20): they sit about in a field until somebody comes low, then the whole lot goes up before him. [x, z, how many, how far about they sit]
export const ROOKS = [[34980, 31010, 16, 46], [35560, 31220, 14, 40], [36420, 31420, 16, 52], [37180, 31240, 12, 38], [33560, 29720, 16, 50], [34640, 29080, 12, 42], [38840, 29960, 14, 44], [35820, 26260, 14, 46], [33560, 29180, 12, 40]];

const PATH = /* glsl */`
attribute vec4 aPath, aMove;      // the ellipse: its middle and one half axis; the other's length, where on it, turns a second, what it is
uniform float uTime, uAmbK, uSunK, uFill, uLamps, uHazeB;
uniform sampler2D uSkyLut, uWeather;
uniform vec3 uDrift, uSunDir, uSunLow, uAmbSky;
uniform vec2 uSunAz;
uniform vec3 uShip;                // the carrier (src/carrier.js): where it is, and how wide a berth everybody gives it (0: there is none)
varying vec4 vCol;
varying vec3 vAir;
#ifdef SOLID
varying vec3 vAlb, vOwn, vSort;    // its colour before light; its own metres; what paint (0 none, 1 a ship, 2 containers), how high its side is, its number
#endif
const vec2 WIND = vec2(${WIND});
vec3 skyLut(vec3 d) {
  float e = asin(clamp(d.y, 0.0, 1.0)), v = sqrt(e * 0.63661977);
  vec2 h = d.xz / max(length(d.xz), 1e-5);
  float u = acos(clamp(dot(h, uSunAz), -1.0, 1.0)) * 0.31830989;
  return texture2D(uSkyLut, vec2(u * (127.0 / 128.0) + 0.5 / 128.0, v * (63.0 / 64.0) + 0.5 / 64.0)).rgb;
}
vec2 near(vec2 p) { return mod(p - cameraPosition.xz + 32768.0, 65536.0) - 32768.0; }      // (from the camera, by the world's nearest copy)
float brisk = 1.0;                 // how fast it went there, as a share of its best
float here = 1.0;                  // (nothing left of a boat that the carrier runs down)
// where a mover is, back metres behind itself along its own track, and the way it heads
void along(float back, out vec2 at, out vec2 way) {
  float a = length(aPath.zw), t = 6.2831853 * (aMove.y + fract(uTime * aMove.z)), b = aMove.x;
  vec2 A = aPath.zw, B = vec2(-A.y, A.x) / a * b;
  float pace = length(-A * sin(t) + B * cos(t));
  t -= back / max(pace, 60.0);
  at = near(aPath.xy) + A * cos(t) + B * sin(t); brisk = length(-A * sin(t) + B * cos(t)) / a;
  way = normalize(-A * sin(t) + B * cos(t));
  if (uShip.z > 0.0 && a > 100.0) {                          // round the carrier: the nearer the track goes to it, the further out it is bent (one that would go right through it is not there)
    vec2 d = at - near(uShip.xy); float l = max(length(d), 1.0), out2 = sqrt(l * l + uShip.z * uShip.z); d /= l; here = smoothstep(220.0, 420.0, l);
    at += d * (out2 - l);
    way = normalize(d * dot(way, d) * l / out2 + (way - d * dot(way, d)) * out2 / l);
  }
}
${AIR_GLSL}vec3 hazeTo(vec3 to, float dist) {
  vec3 k = airLeft(uHazeB * dist * airShare(cameraPosition.y, cameraPosition.y + to.y), dist);
  vAir = airColor(skyLut(normalize(vec3(to.x, 0.004 * dist, to.z))), uAmbSky, dist, uSunDir.y) * (1.0 - k);
  return k;
}
float sunAt(vec2 to) {
  vec2 az = uSunDir.xz / max(uSunDir.y, 0.0244);
  return 1.0 - 0.9 * textureLod(uWeather, (cameraPosition.xz + to - uDrift.xy + az * 1700.0) / 65536.0, 0.0).r;
}
void gone() { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vCol = vec4(0.0); vAir = vec3(0.0); }
`;
// kinds of solid thing: 0 a boat, 1 a bird, 2 a whale
export const SOLID_VERT = '#define SOLID\n' + PATH + /* glsl */`
attribute vec4 aTint, aBird;     // colour, and how it glows after dark; a bird's own circle: radius, height, its number, the side its wing is on
// (a ship: how little the sea moves it, how high its side is, its number, 1. A mill: 1 for what turns, the ground's height, where in its turn, the hub's height. A car: seconds to drive its length of road, the share of cars, which side)
void main() {
  gone(); vAlb = vec3(0.0); vOwn = position; vSort = vec3(0.0);
  float kind = aMove.w;
  vec2 at, way;
  if (kind > 3.5) { at = near(aPath.xy); way = kind > 4.5 ? normalize(aPath.zw) : -WIND / length(WIND); } else along(0.0, at, way);
  float off = length(vec3(at, cameraPosition.y));
  if (off > (kind == 1.0 ? 2200.0 : kind == 6.0 ? 1100.0 : kind > 4.5 ? 3000.0 : kind < 0.5 ? 14000.0 + 10000.0 * aBird.x : 14000.0)) return;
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
    float up1 = 1.0;                                        // (a rook: aBird.w is the ground where it sits; it goes up as he comes near, one after the other)
    if (aBird.w > 0.0) { up1 = 1.0 - smoothstep(380.0, 820.0, off + 260.0 * fract(seed * 9.7) - 130.0); vec2 sits = at + vec2(cos(6.2831853 * seed), sin(6.2831853 * seed) * 0.8) * aBird.x; to = mix(vec3(sits.x, aBird.w + 0.25 - cameraPosition.y, sits.y), to, up1 * (2.0 - up1)); }
    float d = length(to), big = max(1.5, d * 0.0028);      // (a little larger than life, and never less than a speck)
    if (d > 1500.0) return;
    // wings beat and then glide
    float beat = sin(uTime * (7.0 + 5.0 * fright) + seed * 60.0) * max(smoothstep(-0.35, 0.35, sin(uTime * 0.6 + seed * 31.0)), fright);
    p.y += abs(p.z) * (0.18 + 0.75 * beat); p.z *= mix(0.22, 1.0, smoothstep(0.0, 0.15, up1)); p *= big * (1.0 - smoothstep(1100.0, 1500.0, d));
    n = vec3(0.0, 1.0, 0.0);
  } else if (kind > 6.5) {                                   // a flag: it streams down the wind from its pole, and a wave runs out along it
    float w = p.x * 2.2 - uTime * 7.5 + aBird.z * 20.0; to = vec3(at.x, aBird.y - cameraPosition.y, at.y);
    p.z += 0.17 * p.x * sin(w); p.y += 0.06 * p.x * sin(uTime * 2.3 + p.x) - 0.045 * p.x * p.x; n = normalize(vec3(-0.37 * p.x * cos(w), 0.0, 1.0) * step(0.1, p.x) + n * step(p.x, 0.1));
  } else if (kind > 5.5) {                                   // somebody on foot: there, a rest, and back again
    float s = uTime / aBird.x + aMove.z, turn = fract(s), f = smoothstep(0.08, 0.92, abs(turn * 2.0 - 1.0)); if (turn < 0.5) way = -way;
    to = vec3(at + aPath.zw * f, 0.0).xzy; to.y = mix(aMove.x, aMove.y, f) - cameraPosition.y;
    p *= max(1.0, off * 0.0015) * (1.0 - smoothstep(850.0, 1100.0, off)); p.y += 0.035 * abs(sin(uTime * 5.6 + aBird.z * 40.0));
  } else if (kind > 4.5) {                                   // a car on its length of road (the same one whose lamps are seen after dark: SOFT_VERT, kind 12)
    float turn = uTime / aBird.x - aMove.z, id = floor(turn), f = turn - id;
    if (fract(sin(id * 12.9898 + aBird.z * 71.0) * 43758.5453) > aBird.y) return;
    vec2 q = at + aPath.zw * f + vec2(-way.y, way.x) * 1.5; to = vec3(q.x, mix(aMove.x, aMove.y, f) + 0.05 - cameraPosition.y, q.y); vSort = vec3(3.0, fract(id * 0.618 + aBird.z * 0.31), 0.0);
  } else if (kind > 3.5) {                                   // a mill, its face to the wind
    to = vec3(at.x, aBird.y - cameraPosition.y, at.y);
    if (aBird.x > 0.5) { float a = uTime * (1.55 + 0.25 * fract(aBird.z * 7.1)) + aBird.z * 6.28, c = cos(a), s = sin(a); p.yz = vec2(p.y * c - p.z * s, p.y * s + p.z * c); n.yz = vec2(n.y * c - n.z * s, n.y * s + n.z * c); p.y += aBird.w; }
  } else {
    to = vec3(at.x, -cameraPosition.y, at.y); if (kind < 0.5) vSort = vec3(aBird.w, aBird.y, aBird.z);
    float t = uTime + aMove.y * 90.0, easy = 1.0 - 0.9 * aBird.x;
    if (kind == 2.0) {                                       // up for a few breaths, then a long dive
      float turn = fract(t / 47.0), up = smoothstep(0.0, 0.05, turn) * (1.0 - smoothstep(0.30, 0.36, turn));
      p.y += 1.1 * sin(turn * 90.0) * up - 5.0 * (1.0 - up) - p.x * 0.10 * cos(turn * 90.0);
    } else { p.y += easy * (0.25 * sin(t * 0.9) + p.x * 0.012 * sin(t * 0.8 + 1.0) * (1.0 - aBird.x)); p.y += p.z * 0.05 * easy * easy * sin(t * 1.1); }
  }
  vec3 fwd = vec3(way.x, 0.0, way.y), side = vec3(-way.y, 0.0, way.x);
  p = p * here - vec3(0.0, 4.0 - 4.0 * here, 0.0);
  to += fwd * p.x + vec3(0.0, p.y, 0.0) + side * p.z;
  vec3 N = normalize(fwd * n.x + vec3(0.0, n.y, 0.0) + side * n.z);
  float dist = length(to), up = N.y * 0.5 + 0.5; vec3 k = hazeTo(to, dist);
  vec3 amb = (uAmbSky * (0.35 + 0.65 * up) * 2.6 + vec3(0.8, 0.95, 1.15) * uFill * (0.5 + 0.5 * up)) * uAmbK;
  float sun = max(dot(N, uSunDir), 0.0); if (kind == 1.0) sun = 0.55;                        // (light comes through a wing)
  vAlb = aTint.rgb;
  vCol = vec4((uSunLow * uSunK * sun * sunAt(to.xz) * 0.3183 + amb) * k, 1.0); vAir += aTint.a * uLamps * vec3(1.0, 0.72, 0.4) * 0.12 * k;
  gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + to, 1.0);
}`;
export const SOLID_FRAG = /* glsl */`
uniform sampler2D uCloudTex, uNoise;
uniform vec2 uVeilRes;
uniform float uCloudLow;
varying vec4 vCol;
varying vec3 vAir, vAlb, vOwn, vSort;
float dice(vec2 a) { return fract(sin(dot(a, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec3 alb = vAlb;
  if (vSort.x > 0.5) {
    float px = max(length(fwidth(vOwn)), 0.01), seed = floor(vSort.z * 64.0 + 0.5);
    if (vSort.x > 2.5) { float c = floor(vSort.y * 7.0); if (alb.r > 0.3) alb = c < 2.0 ? vec3(0.55) : c < 3.0 ? vec3(0.05) : c < 4.0 ? vec3(0.32, 0.035, 0.03) : c < 5.0 ? vec3(0.04, 0.09, 0.22) : c < 6.0 ? vec3(0.22, 0.23, 0.25) : vec3(0.06, 0.15, 0.13); }
    else {
      // a ship's side: red below, weed at the water, a white line, plates that do not quite match, and rust run down from every scupper
      float high = vSort.y, big = smoothstep(2.5, 6.0, high), run = texture2D(uNoise, vec2((vOwn.x + vOwn.z * 0.7) / mix(3.1, 23.0, big) + seed * 0.37, vOwn.y / mix(22.0, 90.0, big))).r, soft = texture2D(uNoise, vec2(vOwn.x + vOwn.z, vOwn.y + vOwn.z * 0.3) / mix(6.0, 41.0, big) + seed * 0.19).g;
      if (vSort.x > 1.5 && vOwn.y > high - 0.4) {            // boxes, each its own colour
        vec3 q = floor(vec3((vOwn.x + 39.6) / 13.0, (vOwn.y - high - 0.05) / 2.6, (vOwn.z + 0.06) / 2.45)); float c = dice(q.xy + q.z * 7.3 + seed), e = min(abs(fract((vOwn.y - high) / 2.6) - 0.5), abs(fract(vOwn.z / 2.45) - 0.5));
        alb *= c < 0.24 ? vec3(0.62, 0.13, 0.09) : c < 0.42 ? vec3(0.09, 0.24, 0.48) : c < 0.56 ? vec3(0.13, 0.36, 0.25) : c < 0.70 ? vec3(0.72, 0.36, 0.09) : c < 0.86 ? vec3(0.66, 0.66, 0.62) : vec3(0.22, 0.23, 0.25);
        alb *= (0.70 + 0.5 * soft) * (1.0 - 0.5 * smoothstep(0.46, 0.49, e) * step(px, 0.6)) * (0.85 + 0.15 * step(0.5, fract(vOwn.x * 1.8)) * step(px, 0.25) + 0.08 * step(0.25, px));
      } else {
        alb *= (0.70 + 0.56 * soft) * (0.94 + 0.12 * dice(floor(vec2(vOwn.x / mix(2.0, 9.0, big), vOwn.y / mix(1.0, 2.4, big))) + seed));
        float side = 1.0 - smoothstep(high - 0.1, high + 0.3, vOwn.y); alb = mix(alb, vec3(0.16, 0.066, 0.032), smoothstep(0.57, 0.74, run + 0.05 * side) * mix(0.28, 0.62, side));
        float red = mix(0.40, 1.7, big), w = max(fwidth(vOwn.y), 0.01); alb = mix(alb, vec3(0.44, 0.44, 0.41), clamp((0.05 + 0.10 * big - abs(vOwn.y - red - 0.08)) / w + 0.5, 0.0, 1.0) * min(1.0, (0.1 + 0.2 * big) / w));
        alb = mix(alb, vec3(0.15, 0.04, 0.03) * (0.5 + soft), clamp((red - vOwn.y) / w + 0.5, 0.0, 1.0)); alb = mix(alb, vec3(0.022, 0.030, 0.017), 0.85 * smoothstep(0.30 + 0.4 * big, 0.0, vOwn.y + 0.5 * (soft - 0.5)));
      }
    }
  }
  vec3 col = alb * vCol.rgb + vAir;
  float above = smoothstep(uCloudLow, uCloudLow + 40.0, cameraPosition.y);
  if (above > 0.0) { vec4 cl = texture2D(uCloudTex, gl_FragCoord.xy / uVeilRes); col = mix(col, col * cl.a + cl.rgb, above); }
  gl_FragColor = vec4(col, 1.0);
}`;
// kinds of see-through thing: 10 a wake, 11 smoke, 12 a car's lamps, 13 a lighthouse's beam, 14 what a car's lamps light, 15 wires and pylons. What aSoft holds depends on it (see softMesh)
export const SOFT_VERT = PATH + /* glsl */`
attribute vec4 aSoft;
varying vec3 vAt;                 // across, along, and which kind
varying vec2 vWet;                // a wake: where on the sea (its foam lies still in the water)
uniform vec2 uVeilRes;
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
    a = aSoft.w * here * smoothstep(0.10, 0.42, brisk) * (1.0 - smoothstep(6000.0, 9000.0, length(to)));
    col = (grey + uSunLow * uSunK * sunAt(to.xz) * (0.05 + 0.25 * max(uSunDir.y, 0.0))) * 0.85; col = mix(vec3(dot(col, vec3(0.2126, 0.7152, 0.0722))), col, 0.4); col *= 1.2 / (1.0 + 0.8 * col.g);          // (held back in full sun and half its colour gone, as all white water is: src/sea-light.js)
  } else if (kind == 11.0) {
    // smoke: a string of puffs that rise, lean and spread. aSoft: height of the chimney, its number in the string (0 to 1), size, speed of the wind on it
    vec2 at, way; along(0.0, at, way);
    float house1 = step(aSoft.z, 2.0);                       // (a stove's, not a ship's or the power house's: thin, and seen from near by only)
    if (length(at) > mix(11000.0, 2600.0, house1)) return;
    float age = fract(aSoft.y + uTime / 26.0), size = aSoft.z * (0.35 + 2.6 * sqrt(age));
    to = vec3(at + WIND * aSoft.w * age * 26.0, 0.0).xzy;
    to.y = aSoft.x + size * 0.4 + aSoft.z * 5.5 * pow(age, 0.6) - cameraPosition.y;
    to.xz += vec2(sin(aSoft.y * 47.0), cos(aSoft.y * 31.0)) * size * 0.5 * age;
    vec3 f = normalize(to), r = normalize(vec3(-f.z, 0.0, f.x)), u = cross(r, f);
    vec3 off = (r * position.x + u * position.y) * size, lee = normalize(vec3(WIND.x, 0.12, WIND.y)); to += off + lee * dot(off, lee) * 1.5 * (1.0 - house1);      // (drawn out down the wind, so one runs into the next)
    a = mix(0.21, 0.30, house1) * here * smoothstep(0.0, 0.05, age) * pow(1.0 - age, 1.6);
    col = (grey + uSunLow * uSunK * sunAt(to.xz) * (0.10 + 0.10 * max(dot(f, uSunDir), 0.0))) * 0.55;
  } else if (kind == 12.0) {
    // a car: aPath is one length of road (from, to), aMove the heights of its ends and its place in the road, aSoft: seconds to drive it, share of cars, side
    if (uLamps < 0.5) return;
    float turn = uTime / aSoft.x - aMove.z, id = floor(turn), f = turn - id;      // the same car goes on from one length to the next
    if (fract(sin(id * 12.9898 + aSoft.z * 71.0) * 43758.5453) > aSoft.y) return;
    vec2 q0 = near(aPath.xy), q1 = q0 + aPath.zw, d = normalize(aPath.zw);
    vec2 at = mix(q0, q1, f) + vec2(-d.y, d.x) * 1.5; at += d * (dot(d, -at) > 0.0 ? 2.5 : -2.4);      // (the lamps at whichever end is seen)
    to = vec3(at.x, mix(aMove.x, aMove.y, f) + 0.8 - cameraPosition.y, at.y);
    float dist = length(to); if (dist > 9000.0) return;
    float toward = dot(d, -to.xz / dist), px = dist * 0.0012, size = max(0.7 + 0.6 * max(toward, 0.0), 1.5 * px); vWet.x = 1.0 - smoothstep(90.0, 260.0, dist);
    vec3 fw = to / dist, r = normalize(vec3(-fw.z, 0.0, fw.x)), u = cross(r, fw);
    to += (r * position.x + u * position.y) * size;
    solid = 0.0; a = 1.0;
    col = (toward > 0.0 ? vec3(1.0, 0.86, 0.62) * (0.25 + 0.75 * toward) : vec3(0.75, 0.05, 0.02) * 0.6) * uLamps * 6.0 * clamp(3.0 / size, 0.25, 1.0);
  } else if (kind == 14.0) {
    // what that car's lamps light of the road before it: a soft patch lying on the ground. The same numbers as its lamps
    if (uLamps < 0.5) return;
    float turn = uTime / aSoft.x - aMove.z, id = floor(turn), f = turn - id;
    if (fract(sin(id * 12.9898 + aSoft.z * 71.0) * 43758.5453) > aSoft.y) return;
    vec2 d = normalize(aPath.zw), at = near(aPath.xy) + aPath.zw * f + vec2(-d.y, d.x) * (2.0 + position.x * (1.2 + 3.4 * position.y)) + d * (3.0 + 30.0 * position.y);
    to = vec3(at.x, mix(aMove.x, aMove.y, f + (3.0 + 30.0 * position.y) / length(aPath.zw)) + 0.3 - cameraPosition.y, at.y); if (length(to) > 3600.0) return;
    to *= 0.985;                                             // (a little nearer than it lies, or the road would show through it)
    solid = 0.0; a = 1.0; col = vec3(1.0, 0.84, 0.58) * uLamps * 0.045 * (1.0 - smoothstep(2400.0, 3600.0, length(to)));
  } else if (kind == 15.0) {
    // a thin thing, a length of wire or a bar of a pylon: aPath and aMove its two ends and half its width, aSoft: how light it is, how far it sags, from how far it is seen. Never drawn thinner than a point of the picture, but as much fainter: so it does not flicker
    vec2 at = near(aPath.xy); if (length(at) > aSoft.z) return;
    vec3 d = vec3(aPath.z, aMove.y - aMove.x, aPath.w), root = vec3(at.x, aMove.x - cameraPosition.y, at.y); float t = position.y;
    to = root + d * t; to.y -= aSoft.y * 4.0 * t * (1.0 - t); d.y -= aSoft.y * 4.0 * (1.0 - 2.0 * t);
    float dist = length(to), px = 2.0 * dist / (projectionMatrix[1][1] * uVeilRes.y), thick = max(aMove.z, 0.62 * px);
    to += normalize(cross(d, to) + vec3(0.0, 1e-4, 0.0)) * position.x * thick;
    a = min(1.25 * aMove.z / thick, 1.0) * (1.0 - smoothstep(0.6 * aSoft.z, aSoft.z, dist)); if (a < 0.01) return;
    col = aSoft.x * (grey * 1.5 + uSunLow * uSunK * sunAt(to.xz) * 0.3183 * 0.6);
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
    col = vec3(1.0, 0.90, 0.68) * uLamps * (0.17 + 0.7 * pow(face, 24.0)) * pow(1.0 - position.y, 1.3) * pow(1.6 / (1.6 + 0.022 * s), 0.75);      // (the same light, spread ever wider)
  }
  float dist = length(to); vec3 k = hazeTo(to, dist);
  vCol = vec4(col * k + vAir * solid, a); vAir = vec3(solid);
  gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + to, 1.0);
}`;
export const SOFT_FRAG = /* glsl */`
uniform sampler2D uCloudTex, uNoise, uFoam;
uniform vec2 uVeilRes;
uniform float uCloudLow, uTime;
varying vec4 vCol;
varying vec3 vAir, vAt;
varying vec2 vWet;
${FOAM_GLSL}
void main() {
  float a = vCol.a, x = abs(vAt.x), y = vAt.y;
  if (vAt.z < 10.5) {
    // churned water down the middle, whole at the stern and soon a lace that comes apart; and the two arms of the bow wave, broken into lengths
    vec2 wx = dFdx(vWet), wy = dFdy(vWet); float px = sqrt(length(wx) * length(wy)) + 0.2 * max(length(wx), length(wy)), sharp = clamp(1.4 - 0.5 * px, 0.0, 1.0);
    float n = mix(0.5, texture2D(uNoise, vWet / 41.0).r, clamp(1.4 - px * 0.35, 0.0, 1.0)); vec4 net = texture2D(uFoam, vWet / 13.7);
    x += (n - 0.5) * 0.5 * smoothstep(0.02, 0.4, y); float left = 1.0 - y;
    float mid = (1.0 - smoothstep(0.05, 0.42, x)) * left * (0.70 + 0.60 * exp(-6.0 * y)), arm = smoothstep(0.56, 0.84, x) * (1.0 - smoothstep(0.88, 1.0, x)) * pow(left, 1.8) * smoothstep(0.0, 0.05, y) * (0.25 + 0.75 * smoothstep(0.42, 0.60, n));
    float want = min(max(0.95 * mid, 0.75 * arm), 1.0);          // (src/foam.js: from far off, where a pixel holds many holes of the net, an even pale line and no beads)
    a *= foamCover(want, net.r, sharp) * (0.50 + 0.50 * want) * (0.75 + 0.5 * net.g) + 0.22 * mid;
  } else if (vAt.z < 11.5) { float r = dot(vAt.xy, vAt.xy); a *= max(1.0 - r, 0.0) * smoothstep(0.25, 0.7, texture2D(uNoise, vAt.xy * 0.11 + vCol.a * 0.7).r + 0.25 * (1.0 - r)); }
  else if (vAt.z < 12.5) { vec2 q = mix(vAt.xy, vec2(abs(vAt.x) - 0.52, vAt.y) * 2.3, vWet.x); a *= max(1.0 - dot(q, q), 0.0); a *= a; }      // (two lamps from near by, one light from afar)
  else if (vAt.z > 14.5) a *= 1.0 - x * x * x;
  else if (vAt.z > 13.5) a *= (1.0 - x * x) * smoothstep(0.0, 0.16, y) * (1.0 - y) * (1.0 - y);
  else a *= (1.0 - x) * (1.0 - x) * (0.45 + 1.1 * texture2D(uNoise, vec2(y * 1.7 + vAt.x * 0.02, uTime * 0.013)).r);      // (haze is never even)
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
    const R = (l < 40 ? [[-l, 0.80, h], [-l * 0.2, 1, h], [l * 0.55, 0.78, h + rise * 0.4], [l, 0.03, h + rise]] : [[-l, 0.80, h + rise * 0.15], [-l * 0.6, 0.955, h], [-l * 0.2, 1, h], [l * 0.23, 0.985, h + rise * 0.10], [l * 0.55, 0.84, h + rise * 0.33], [l * 0.80, 0.48, h + rise * 0.66], [l, 0.03, h + rise]]).map(      // (a ship's side is a curve, a boat's need not be)
      ([x, k, y]) => ({ x, y, d: w * k, b: w * k * 0.78 }));
    for (let i = 0; i < R.length - 1; i++) {
      const a = R[i], b = R[i + 1], bx = i === R.length - 2 ? b.x * 0.9 : b.x;
      quad([a.x, -0.8, a.b], [a.x, a.y, a.d], [b.x, b.y, b.d], [bx, -0.8, b.b], col); quad([bx, -0.8, -b.b], [b.x, b.y, -b.d], [a.x, a.y, -a.d], [a.x, -0.8, -a.b], col);
      quad([a.x, a.y * 0.8, -a.d * 0.95], [b.x, b.y * 0.8, -b.d * 0.95], [b.x, b.y * 0.8, b.d * 0.95], [a.x, a.y * 0.8, a.d * 0.95], deck);
    }
    const s = R[0]; quad([s.x, -0.8, -s.b], [s.x, s.y, -s.d], [s.x, s.y, s.d], [s.x, -0.8, s.b], col);
    return x => { let i = 0; while (i < R.length - 2 && x > R[i + 1].x) i++; return R[i].d + (R[i + 1].d - R[i].d) * (x - R[i].x) / (R[i + 1].x - R[i].x); };      // (how wide she is there, at the rail)
  };
  // a deckhouse whose sides follow a line: half as wide as `at` says at each x
  const walls = (xs, y0, y1, at, col, top = col) => {
    for (let i = 0; i < xs.length - 1; i++) { const a = xs[i], b = xs[i + 1], p = at(a), q = at(b); quad([b, y0, q], [a, y0, p], [a, y1, p], [b, y1, q], col, 0); quad([a, y0, -p], [b, y0, -q], [b, y1, -q], [a, y1, -p], col, 0); quad([a, y1, -p], [b, y1, -q], [b, y1, q], [a, y1, p], top, 0); }
    const a = xs[0], b = xs[xs.length - 1], p = at(a), q = at(b); quad([b, y0, -q], [b, y0, q], [b, y1, q], [b, y1, -q], col, 0); quad([a, y0, p], [a, y0, -p], [a, y1, -p], [a, y1, p], col, 0);
  };
  return { pos, nor, tint, tri, quad, box, hull, walls };
}
const HULLS = [[0.05, 0.12, 0.24], [0.34, 0.06, 0.04], [0.05, 0.20, 0.16], [0.50, 0.49, 0.45]], WHITE = [0.62, 0.62, 0.59], WOOD = [0.27, 0.20, 0.13], DARK = [0.08, 0.085, 0.09], GLASS = [0.025, 0.03, 0.034];
export const SHAPES = {
  // three kinds of fishing boat: wheelhouse forward and gallows at the stern, wheelhouse aft and a mast before it, a small open one
  boat(k) {
    const s = shape(), sort = k % 3, OCHRE = [0.42, 0.22, 0.05], net = k % 2 ? [0.05, 0.14, 0.10] : [0.30, 0.13, 0.04];
    if (sort === 2) {
      s.hull(5.2, 1.75, 1.25, 0.9, HULLS[k % 4], WOOD); s.box(0.6, 2.4, 0.9, 2.9, -0.85, 0.85, WHITE, 0, DARK); s.box(2.41, 2.44, 1.9, 2.6, -0.7, 0.7, DARK, 1.2); for (const z of [-0.88, 0.88]) s.box(0.9, 2.1, 1.9, 2.5, z - 0.01, z + 0.01, DARK, 0.7);
      s.box(1.2, 1.3, 2.9, 5.2, -0.05, 0.05, DARK); s.box(-3.6, -2.2, 0.8, 1.5, -0.9, 0.3, [0.08, 0.20, 0.38]); s.box(-2.0, -0.9, 0.8, 1.3, -0.2, 1.0, net); s.high = 1.2; return s;
    }
    const fore = sort === 0, x0 = fore ? 0.8 : -6.2, x1 = x0 + 4.0, m = fore ? -5.6 : 0.4;
    s.hull(9.2, 2.9, 2.0, 1.6, HULLS[k % 4], WOOD);
    s.box(x0, x1, 1.5, 3.5, -1.75, 1.75, WHITE, 0, [0.40, 0.41, 0.40]); s.box(x0 + 0.5, x1 - 0.2, 3.5, 5.4, -1.45, 1.45, WHITE, 0, DARK);
    s.box(x1 - 0.19, x1 - 0.16, 4.2, 5.0, -1.3, 1.3, DARK, 1.4); for (const z of [-1.47, 1.47]) { s.box(x0 + 0.9, x1 - 0.5, 4.2, 5.0, z - 0.01, z + 0.01, DARK, 1.0); s.box(x0 + 0.5, x0 + 1.1, 2.3, 2.8, z * 1.2 - 0.01, z * 1.2 + 0.01, DARK, 0.8); }
    s.box(x0 + 0.7, x0 + 0.85, 5.4, 8.6, -0.07, 0.07, DARK); s.box(x0 + 0.5, x0 + 1.1, 6.6, 6.75, -0.8, 0.8, WHITE);      // the mast and its radar
    for (const z of [-1.5, 1.5]) s.box(m - 0.12, m + 0.12, 1.5, 5.4, z - 0.12, z + 0.12, OCHRE); s.box(m - 0.12, m + 0.12, 5.3, 5.6, -1.62, 1.62, OCHRE); s.box(m - 0.1, m + 0.1, 5.5, 8.2, -0.1, 0.1, OCHRE);
    s.tri([m, 8.0, 0], [m + (fore ? -3 : 5), 2.6, 0.1], [m, 7.6, 0], DARK); s.tri([m, 8.0, 0], [m, 7.6, 0], [m + (fore ? -3 : 5), 2.6, -0.1], DARK);
    s.box(m + 0.7, m + 2.3, 1.5, 2.5, -1.2, 1.2, net); s.box(m + 2.7, m + 3.6, 1.5, 2.1, -0.9, 0.2, [0.06, 0.18, 0.36], 0); s.box(m + 2.7, m + 3.6, 1.5, 2.3, 0.4, 1.3, [0.42, 0.33, 0.06]); s.high = 2.1; return s;
  },
  ferry() {
    const s = shape(), at = s.hull(43, 8.2, 6.5, 2.4, [0.045, 0.060, 0.090], [0.20, 0.24, 0.22]), DECK = [0.22, 0.27, 0.25], low = x => at(x) - 0.35, high = x => at(x) - 1.25, upon = (f, a, b, y0, y1, glow) => { const p = f(a) + 0.05, q = f(b) + 0.05; s.quad([b, y0, q], [a, y0, p], [a, y1, p], [b, y1, q], DARK, glow); s.quad([a, y0, -p], [b, y0, -q], [b, y1, -q], [a, y1, -p], DARK, glow); };
    s.walls([-37, -25.8, -8.6, 10, 23.6, 27.5], 6.1, 9.6, low, WHITE, DECK); s.walls([-31, -25.8, -8.6, 10, 21], 9.6, 12.8, high, WHITE, DECK);      // (two decks of cabins that keep to the line of her side)
    for (let x = -35; x < 25; x += 3.3) upon(low, x, x + 1.9, 7.5, 8.5, Math.abs(x * 7) % 5 < 3.4 ? 2.0 : 0); for (let x = -29; x < 18; x += 5.2) upon(high, x, x + 4.1, 10.7, 11.9, Math.abs(x * 3) % 7 < 4.6 ? 2.0 : 0.3);
    s.box(9, 19, 12.8, 16.1, -5.0, 5.0, WHITE, 0, [0.42, 0.42, 0.40]); s.box(14.6, 18.6, 12.8, 13.9, -7.5, 7.5, WHITE, 0, DECK); s.box(19.0, 19.1, 14.3, 15.5, -4.7, 4.7, DARK, 1.0); upon(() => 5.0, 11, 18.7, 14.3, 15.5, 0.6);      // (the bridge and its wings)
    s.box(-24, -16.5, 12.8, 19.6, -2.2, 2.2, [0.42, 0.075, 0.05], 0, DARK); s.box(-24.1, -16.4, 16.6, 18.0, -2.3, 2.3, [0.5, 0.5, 0.48]); s.box(-22.6, -21.4, 19.6, 20.7, -1.2, 1.2, DARK); s.box(12, 12.6, 16.1, 23, -0.3, 0.3, WHITE); s.box(12, 12.6, 19.4, 19.7, -2.4, 2.4, WHITE);
    for (const z of [-5.9, 5.9]) for (const x of [-13, -4]) { s.box(x, x + 7, 13.7, 14.9, z - 0.95, z + 0.95, [0.50, 0.19, 0.045], 0, [0.55, 0.55, 0.52]); s.box(x + 1, x + 1.3, 12.8, 15.5, z - 0.1, z + 0.1, WHITE); s.box(x + 5.7, x + 6, 12.8, 15.5, z - 0.1, z + 0.1, WHITE); }                       // lifeboats in their davits
    for (const x of [-35, -10, 4]) s.box(x, x + 2.2, x < -30 ? 9.6 : 12.8, x < -30 ? 10.7 : 13.9, -1.9, 1.9, [0.45, 0.45, 0.43]); s.box(34, 36, 6.6, 8.1, -1.5, 1.5, DECK); s.box(37.5, 37.8, 7, 13, -0.15, 0.15, WHITE); s.high = 6.4; return s;
  },
  coaster() {
    const s = shape(), CREAM = [0.55, 0.54, 0.49]; s.hull(59, 9.2, 5.6, 3.4, [0.040, 0.058, 0.090], [0.20, 0.09, 0.07]);
    s.box(-56, -45, 5.0, 16.5, -7.6, 7.6, CREAM, 0, [0.25, 0.32, 0.28]); s.box(-55, -46.4, 16.5, 19.4, -9.0, 9.0, CREAM, 0, [0.45, 0.45, 0.43]); s.box(-46.38, -46.3, 17.4, 18.9, -8.7, 8.7, DARK, 0.9);
    for (const y of [7.6, 10.4, 13.2]) for (let z = -6; z < 6; z += 3) s.box(-44.98, -44.9, y, y + 1.0, z, z + 1.3, DARK, z % 2 ? 2.2 : 0); for (const y of [7.6, 10.4, 13.2]) for (const z of [-7.62, 7.62]) s.box(-54, -47, y, y + 0.9, z - 0.01, z + 0.01, DARK, 1.2);
    s.box(-56, -51.5, 16.5, 24, -1.9, 1.9, [0.42, 0.07, 0.05], 0, DARK); s.box(-49, -48.4, 19.4, 26, -0.25, 0.25, WHITE); s.box(-49.2, -48.2, 23, 23.3, -2.2, 2.2, WHITE);
    s.box(48, 48.6, 7, 18, -0.3, 0.3, WHITE); s.box(-41, 46, 5.0, 6.4, -8.0, 8.0, [0.15, 0.10, 0.09]); s.box(-57.5, -56.2, 9, 11, -1.4, 1.4, [0.55, 0.20, 0.04]);
    s.high = 5.8; return s;
  },
  // what she carries, painted a box at a time by the shader
  boxes() { const s = shape(); let r = 11; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647; for (let k = 0; k < 7; k++) for (const [z0, z1] of [[-7.35, -2.45], [-2.45, 2.45], [2.45, 7.35]]) { const n = Math.floor(0.7 + rnd() * 3.6); if (n) s.box(-39.3 + k * 13, -39.3 + k * 13 + 12.2, 6.4, 6.4 + 2.6 * n, z0, z1 - 0.12, [0.72, 0.72, 0.72]); } s.high = 6.4; return s; },
  tanker() {
    const s = shape(), PIPE = [0.30, 0.31, 0.30]; s.hull(88, 14.5, 9.5, 3.6, [0.055, 0.06, 0.07], [0.22, 0.075, 0.055]);
    s.box(-82, -66, 9.0, 23, -12, 12, WHITE, 0, [0.25, 0.32, 0.28]); s.box(-80, -68, 23, 26.5, -14.4, 14.4, WHITE, 0, [0.45, 0.45, 0.43]); s.box(-67.98, -67.9, 24.1, 25.8, -14, 14, DARK, 0.9);
    for (const y of [11.6, 14.6, 17.6, 20.6]) for (let z = -10.5; z < 10; z += 3.5) s.box(-65.98, -65.9, y, y + 1.1, z, z + 1.4, DARK, (y + z) % 3 > 1 ? 2.2 : 0);
    s.box(-86, -79, 12, 31, -3.4, 3.4, [0.05, 0.10, 0.20], 0, DARK); s.box(-74, -73, 26.5, 36, -0.4, 0.4, WHITE); s.box(-74.5, -72.5, 32, 32.4, -3, 3, WHITE);
    for (const z of [-2.2, -0.7, 0.8, 2.3]) s.box(-64, 66, 9.9, 10.5, z - 0.25, z + 0.25, PIPE); for (let x = -56; x < 70; x += 18) s.box(x, x + 0.6, 9.2, 10.6, -12, 12, [0.26, 0.10, 0.08]);
    s.box(-2, 3, 9.2, 11.6, -12.5, 12.5, PIPE); s.box(0, 1.2, 9.2, 21, -0.6, 0.6, [0.42, 0.25, 0.06]); s.box(0, 1.0, 20, 21, 0, 13, [0.42, 0.25, 0.06]); s.box(76, 76.8, 12, 25, -0.4, 0.4, WHITE);
    s.box(-87.4, -80.6, 14, 16.4, 5.2, 8.2, [0.55, 0.20, 0.04]); s.high = 9.6; return s;
  },
  // a mill: its tower, the box on top, and what turns
  tower() { const s = shape(), c = [0.62, 0.62, 0.60]; for (let k = 0; k < 6; k++) { const a = k * 1.0472, b = a + 1.0472, P = (t, r, y) => [Math.cos(t) * r, y, Math.sin(t) * r]; s.quad(P(b, 1.15, -2), P(a, 1.15, -2), P(a, 0.68, 29.4), P(b, 0.68, 29.4), c); } s.box(-3.4, 1.5, 29.2, 31.2, -0.95, 0.95, c, 0, [0.55, 0.55, 0.53]); s.box(-3.0, -2.6, 31.2, 31.6, -0.2, 0.2, [0.5, 0.03, 0.02], 1.5); return s; },
  rotor() { const s = shape(), c = [0.62, 0.62, 0.60]; for (let k = 0; k < 3; k++) { const a = k * 2.0944, P = (r, w, x) => [x + 1.9, Math.cos(a) * r - Math.sin(a) * w, Math.sin(a) * r + Math.cos(a) * w]; s.quad(P(0, -0.4, 0.2), P(0, 0.4, -0.1), P(3, 1.05, -0.15), P(3, -0.6, 0.25), c); s.quad(P(3, -0.6, 0.25), P(3, 1.05, -0.15), P(14.2, 0.36, 0), P(14.2, -0.26, 0.05), c); } s.box(1.4, 2.6, -0.6, 0.6, -0.6, 0.6, c); return s; },
  car() { const s = shape(), c = [0.5, 0.5, 0.5]; s.box(-2.0, 2.1, 0.25, 0.85, -0.86, 0.86, c, 0); s.quad([0.9, 0.85, -0.8], [0.9, 0.85, 0.8], [0.2, 1.42, 0.64], [0.2, 1.42, -0.64], GLASS); s.quad([-1.7, 0.85, 0.8], [-1.7, 0.85, -0.8], [-1.2, 1.42, -0.64], [-1.2, 1.42, 0.64], GLASS); for (const z of [-1, 1]) { const q = [[-1.7, 0.85, z * 0.8], [0.9, 0.85, z * 0.8], [0.2, 1.42, z * 0.64], [-1.2, 1.42, z * 0.64]]; if (z > 0) s.quad(q[1], q[0], q[3], q[2], GLASS); else s.quad(...q, GLASS); } s.quad([-1.2, 1.42, -0.64], [0.2, 1.42, -0.64], [0.2, 1.42, 0.64], [-1.2, 1.42, 0.64], c); return s; },
  // somebody on the quay: trousers, a jacket, a head, each two crossed cards. Every third wears the yellow of who works there
  person(k) { const s = shape(), card = (w, y0, y1, c) => { s.quad([0, y0, -w], [0, y0, w], [0, y1, w], [0, y1, -w], c); s.quad([-w * 0.55, y0, 0], [w * 0.55, y0, 0], [w * 0.55, y1, 0], [-w * 0.55, y1, 0], c); }; card(0.17, 0, 0.86, [[0.035, 0.04, 0.055], [0.09, 0.08, 0.065], [0.05, 0.05, 0.05]][k % 3]); card(0.25, 0.82, 1.48, k % 3 === 0 ? [0.55, 0.42, 0.03] : [[0.30, 0.05, 0.04], [0.05, 0.08, 0.18], [0.10, 0.11, 0.09], [0.42, 0.42, 0.40], [0.04, 0.045, 0.05]][k % 5]); card(0.11, 1.48, 1.76, k % 4 === 1 ? [0.5, 0.2, 0.03] : [0.24, 0.15, 0.10]); return s; },
  // the harbour's flag: teal, with a cream band by the pole
  flag() { const s = shape(); s.box(-0.05, 0.05, -5.6, 0.95, -0.05, 0.05, [0.5, 0.5, 0.48]); for (let i = 0; i < 6; i++) s.quad([0.12 + i * 0.44, -0.85, 0], [0.56 + i * 0.44, -0.85, 0], [0.56 + i * 0.44, 0.85, 0], [0.12 + i * 0.44, 0.85, 0], i < 2 ? [0.60, 0.57, 0.48] : [0.02, 0.17, 0.17]); return s; },
  whale() {
    const s = shape(), c = [0.045, 0.055, 0.065], X = [-7.5, -3, 1.5, 6], W = [0.25, 1.3, 1.6, 0.35], H = [0.1, 1.15, 1.35, 0.25];
    for (let i = 0; i < 3; i++) for (const z of [-1, 1]) {
      const a = [X[i], -0.7, z * W[i]], b = [X[i + 1], -0.7, z * W[i + 1]], d = [X[i], H[i], 0], e = [X[i + 1], H[i + 1], 0];
      if (z > 0) s.quad(b, a, d, e, c); else s.quad(a, b, e, d, c);
    }
    s.tri([-3.6, 1.0, 0], [-2.0, 1.2, 0], [-3.7, 2.0, 0], c); s.tri([-3.7, 2.0, 0], [-2.0, 1.2, 0], [-3.6, 1.0, 0], c);
    return s;
  },
  bird(dark) {
    const s = shape(), c = dark ? [0.022, 0.023, 0.027] : [0.62, 0.62, 0.60], tip = dark ? [0.016, 0.016, 0.019] : [0.30, 0.31, 0.32];
    s.tri([0.30, 0, 0], [-0.28, 0, 0], [0.02, 0, 1.15], c); s.tri([0.30, 0, 0], [0.02, 0, -1.15], [-0.28, 0, 0], c); s.tri([0.55, 0, 0], [-0.6, 0, 0.09], [-0.6, 0, -0.09], tip);
    return s;
  },
};
const PEOPLE = 40, STOVES = 12;              // in each town: how many are out and about, and how many chimneys smoke
export const BERTH = 560;                    // metres: nothing afloat comes nearer the carrier's middle than this
// where a mover is at a time, as the shader works it out: { x, z } in world metres and the way it heads (for the tests, and for whoever wants a boat)
export function moverAt(m, time, ship = null) {
  const a = Math.hypot(m.ax, m.az), t = 6.2831853 * (m.at + time * turns(m)), bx = -m.az / a * m.b, bz = m.ax / a * m.b;
  const at = { x: m.x + m.ax * Math.cos(t) + bx * Math.sin(t), z: m.z + m.az * Math.cos(t) + bz * Math.sin(t) };
  if (ship) { const dx = at.x - ship.x, dz = at.z - ship.z, l = Math.max(Math.hypot(dx, dz), 1), k = Math.hypot(l, BERTH) / l; at.x = ship.x + dx * k; at.z = ship.z + dz * k; at.here = l > 220; }
  return { ...at, wx: -m.ax * Math.sin(t) + bx * Math.cos(t), wz: -m.az * Math.sin(t) + bz * Math.cos(t) };
}
const turns = m => m.speed / (6.2831853 * Math.hypot(m.ax, m.az));      // turns a second, from metres a second on the long side

export function solidArrays({ heightAt = () => 0, roads = [] } = {}) {
  const A = { position: [], normal: [], aTint: [], aPath: [], aMove: [], aBird: [] };
  const add = (s, path, move, bird) => { A.position.push(...s.pos); A.normal.push(...s.nor); A.aTint.push(...s.tint); for (let i = 0; i < s.pos.length / 3; i++) { A.aPath.push(...path); A.aMove.push(...move); A.aBird.push(...bird); } };
  MOVERS.forEach((m, k) => {
    const path = [m.x, m.z, m.ax, m.az], move = [m.b, m.at, turns(m), m.kind === 'whale' ? 2 : 0], s = SHAPES[m.kind](k), own = sort => m.kind === 'whale' ? [0, 0, 0, 0] : [BIG[m.kind] ?? 0, s.high, (k * 0.618) % 1, sort];
    add(s, path, move, own(1)); if (m.kind === 'coaster') { const b = SHAPES.boxes(); add(b, path, move, [1, b.high, (k * 0.618) % 1, 2]); }
  });
  MILLS.forEach(([x, z], k) => { const y = heightAt(x, z), at = [x, z, 1, 0], move = [0, 0, 0, 4]; add(SHAPES.tower(), at, move, [0, y, 0, 30.2]); add(SHAPES.rotor(), at, move, [1, y, (k * 0.382) % 1, 30.2]); });
  for (const c of carLengths(roads, heightAt)) add(SHAPES.car(), [c.x, c.z, c.dx, c.dz], [c.y0, c.y1, c.at, 5], [Math.hypot(c.dx, c.dz) / 17, 0.34, c.way, 0]);
  let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (const t of TOWNS) {                                   // people: along the edge of the quay, out on the piers, before the shops on the front; and two flags
    for (let k = 0; k < PEOPLE; k++) {
      const sort = k % 5, far = 9 + 30 * rnd(), p = PIERS[k % 2]; let a, b, on = true;
      if (sort < 3) { const u = -268 + 500 * rnd(), v = frontAt(u) + 2 + 9 * rnd(), u1 = Math.min(u + far, 272); a = [u, v]; b = [u1, frontAt(u1) === frontAt(u) ? v + 3 * rnd() : v]; if (frontAt(u1) !== frontAt(u)) b = [u + 2, v + 8]; }
      else if (sort === 3) { const v = p.end + 6 + rnd() * (QUAY.inner - p.end - 50); a = [p.u + (rnd() - 0.5) * p.half, v]; b = [p.u + (rnd() - 0.5) * p.half, v + far]; }
      else { const u = -200 + 380 * rnd(); a = [u, 38.4 + rnd()]; b = [u + far, 38.4 + rnd()]; on = false; }
      const A1 = spotOf(t, ...a), B1 = spotOf(t, ...b), y = on ? t.height + (sort === 3 ? -0.6 : 0.4) : null;
      add(SHAPES.person(k), [A1.x, A1.z, B1.x - A1.x, B1.z - A1.z], [y ?? heightAt(A1.x, A1.z), y ?? heightAt(B1.x, B1.z), rnd(), 6], [Math.hypot(B1.x - A1.x, B1.z - A1.z) * 2 / (1.1 + 0.4 * rnd()), 0, rnd(), 0]);
    }
    for (const [u, v, h] of [[22.5, 8, t.height + 17], [PIERS[1].u - 5, PIERS[1].end + 3, t.height + 5]]) { const p = spotOf(t, u, v); add(SHAPES.flag(), [p.x, p.z, ...WIND], [0, 0, 0, 7], [0, h, rnd(), 0]); }
  }
  for (const f of FLOCKS) {
    const m = f.of != null ? MOVERS[f.of] : { x: f.x, z: f.z, ax: 60, az: 0, b: 40, at: 0, speed: 1 };
    for (let i = 0; i < f.n; i++) add(SHAPES.bird(), [m.x, m.z, m.ax, m.az], [m.b, m.at, turns(m), 1], f.of != null ? [8 + 42 * rnd(), 7 + 26 * rnd(), rnd(), 0] : [30 + 130 * rnd(), f.y - 70 + 120 * rnd(), rnd(), 0]);
  }
  for (const [x, z, n, wide] of ROOKS) for (let i = 0; i < n; i++) { const own = rnd(), r = wide * (0.25 + 0.75 * rnd()), y = heightAt(x + Math.cos(6.2831853 * own) * r, z + Math.sin(6.2831853 * own) * 0.8 * r); if (y > 2) add(SHAPES.bird(true), [x, z, 1, 0], [1, 0, 0, 1], [r, y + 14 + 34 * rnd(), own, y]); }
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
// The island's electricity (round 20): a line of lattice pylons from the power house at Harrow Quay through the high fields to the airfield, and wooden poles with two wires along the coast
// road. They stand up out of the land and go by close, which tells whoever flies low how fast he is. Each: [x, y, z] of its two ends, half its width, how light, its sag, from how far it is seen
// (and on Stonewake from the harbour up over the edge of the high ground to the station on top)
const GRIDS = [[[34420, 30330], [34900, 30640], [35400, 31000], [36000, 31180], [36600, 31260], [37060, 31330], [37330, 31310]], [[23690, 12930], [24000, 12950], [24270, 12890], [24560, 12800], [25010, 12760], [25400, 12500], [25590, 12340]]], TALL = 25;
export function wires(roads, heightAt) {
  const out = [], bar = (a, b, w, tone, sag = 0, see = 4200) => out.push([a, b, w, tone, sag, see]); if (!(heightAt(35400, 31000) > 20)) return out;            // (no Harrow in this sea)
  for (const GRID of GRIDS) { const spots = [];
  for (let i = 1; i < GRID.length; i++) { const [x0, z0] = GRID[i - 1], [x1, z1] = GRID[i], n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 215)); for (let k = i > 1 ? 1 : 0; k <= n; k++) spots.push([x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n]); }
  const arms = [[15.2, 3.4], [18.9, 4.3], [22.4, 3.0]]; let last = null;
  spots.forEach(([x, z], i) => {
    const a = spots[Math.max(0, i - 1)], b = spots[Math.min(spots.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), fx = (b[0] - a[0]) / l, fz = (b[1] - a[1]) / l, y = heightAt(x, z) - 0.4, at = (u, h, v) => [x - fz * u + fx * v, y + h, z + fx * u + fz * v], half = h => (h < 14 ? 2.5 - 1.75 * h / 14 : 0.75 - 0.6 * (h - 14) / (TALL - 14));
    const S = [[-1, -1], [1, -1], [1, 1], [-1, 1]], rungs = [0, 5.4, 10, 14];
    for (const [p, q] of S) { bar(at(p * 2.5, 0, q * 2.5), at(p * 0.75, 14, q * 0.75), 0.085, 0.20); bar(at(p * 0.75, 14, q * 0.75), at(p * 0.15, TALL, q * 0.15), 0.07, 0.20); }
    for (let r = 0; r < 3; r++) for (let f = 0; f < 4; f++) { const [p0, q0] = S[f], [p1, q1] = S[(f + 1) % 4], h0 = rungs[r], h1 = rungs[r + 1], w0 = half(h0), w1 = half(h1); bar(at(p0 * w0, h0, q0 * w0), at(p1 * w1, h1, q1 * w1), 0.045, 0.18, 0, 1500); bar(at(p1 * w0, h0, q1 * w0), at(p0 * w1, h1, q0 * w1), 0.045, 0.18, 0, 1500); }
    const ends = [at(0, TALL, 0)]; for (const [h, w] of arms) for (const s of [-1, 1]) { bar(at(0, h + 1.2, 0), at(s * w, h, 0), 0.06, 0.20, 0, 3000); bar(at(0, h, 0), at(s * w, h, 0), 0.06, 0.20, 0, 3000); bar(at(s * w, h, 0), at(s * w, h - 1.5, 0), 0.07, 0.16, 0, 1500); ends.push(at(s * w, h - 1.5, 0)); }
    if (last) ends.forEach((e, k) => bar(last[k], e, k ? 0.034 : 0.022, 0.10, k ? 5.5 : 3.6, 2400)); last = ends;
  }); }
  for (const road of roads) {
    let before = null, left = 0; for (let i = 1; i < road.length; i++) { const [x0, z0] = road[i - 1], [x1, z1] = road[i], l = Math.hypot(x1 - x0, z1 - z0), fx = (x1 - x0) / l, fz = (z1 - z0) / l; if (l < 60) continue;
      for (let d = left; d < l; d += 62) { const x = x0 + fx * d + fz * 8.5, z = z0 + fz * d - fx * 8.5, y = heightAt(x, z), lean = 0.12 * Math.sin(d * 0.37 + i); if (y < 3) { before = null; continue; }
        bar([x, y - 0.3, z], [x + lean, y + 8.2, z + lean * 0.6], 0.13, 0.085, 0, 2600); const e = [-0.95, 0.95].map(s => [x + lean - fz * s, y + 7.7, z + lean * 0.6 + fx * s]); bar(e[0], e[1], 0.07, 0.085, 0, 1200); if (before) e.forEach((p, k) => bar(before[k], p, 0.02, 0.07, 0.9, 900)); before = e; left = d + 62 - l; }
    }
  }
  return out;
}
export function softArrays({ heightAt = () => 0, roads = [], lighthouses = [], chimneys = [], grid = [] } = {}) {
  const A = { position: [], aPath: [], aMove: [], aSoft: [] };
  const quad = (y0, y1, path, move, soft, x0 = -1, x1 = 1) => { for (const p of [[x0, y0], [x1, y0], [x1, y1], [x0, y0], [x1, y1], [x0, y1]]) { A.position.push(p[0], p[1], 0); A.aPath.push(...path); A.aMove.push(...move); A.aSoft.push(...soft); } };
  for (const m of MOVERS) {
    if (m.kind === 'whale' || m.kind === 'tanker') continue;
    const big = m.kind === 'ferry' || m.kind === 'coaster', n = big ? 8 : 4, path = [m.x, m.z, m.ax, m.az], move = [m.b, m.at, turns(m), 10];
    for (let i = 0; i < n; i++) quad(i / n, (i + 1) / n, path, move, big ? [900, 9, 62, 0.8] : [150, 2.4, 19, 0.7]);
    if (big) for (let i = 0; i < 13; i++) quad(-1, 1, path, [m.b, m.at, turns(m), 11], [m.kind === 'ferry' ? 19 : 23, i / 13 + 0.012 * (i % 3), 4.5, 5]);
  }
  for (const c of chimneys) for (let i = 0, n = c.n ?? 17; i < n; i++) quad(-1, 1, [c.x, c.z, 1, 0], [0, 0, 0, 11], [c.y, (i + 0.3 * (i % 3)) / n + c.x % 1, c.size * (0.85 + 0.13 * (i * 7 % 5) / 2), c.wind ?? 7]);
  for (const c of carLengths(roads, heightAt)) for (const kind of [12, 14]) quad(kind === 12 ? -1 : 0, 1, [c.x, c.z, c.dx, c.dz], [c.y0, c.y1, c.at, kind], [Math.hypot(c.dx, c.dz) / 17, 0.34, c.way, 0]);
  for (const [a, b, w, tone, sag, see] of wires(grid, heightAt)) for (let i = 0, n = sag > 2 ? 5 : sag ? 2 : 1; i < n; i++) quad(i / n, (i + 1) / n, [a[0], a[2], b[0] - a[0], b[2] - a[2]], [a[1], b[1], w, 15], [tone, sag, see, 0]);
  lighthouses.forEach((l, k) => { for (const end of [0, 1]) for (let i = 0; i < 4; i++) quad(i / 4, (i + 1) / 4, [l.x, l.z, 1, 0], [0, 0, 0, 13], [l.y, 2 * (5 + k * 1.3), k * 0.23, end]); });
  return A;
}

// a wisp of smoke from some of a town's houses: their places are kept free here (under the sea) until the town has been planned (Life.stoves)
export const STOVE = { n: 5, size: 0.95, wind: 2.4 };
// A list of triangles in lots: what stands together and is seen from as far, one after the other in the list. { from, to: its corners; x, z, r: where; reach: metres, along the ground, from which its shader puts it
// nowhere; goes: it moves along its path; night: only with the lamps lit }
const REACH = { 0: 24000, 1: 2700, 2: 14000, 4: 14000, 5: 3400, 6: 1300, 7: 3100, 10: 9000, 11: 11000, 12: 9400, 13: 1e9, 14: 4000, 15: 0 };
function lotsOf({ aPath: p, aMove: m, aBird: b, aSoft: s }) {
  const out = []; let q = null;
  for (let i = 0; i < p.count; i += 3) {
    const kind = m.getW(i), goes = kind < 3.5 || kind === 10 || kind === 11, x = p.getX(i), z = p.getY(i), dx = p.getZ(i), dz = p.getW(i), far = kind === 0 && b ? 14000 + 10000 * b.getX(i) : kind === 15 ? s.getZ(i) : REACH[kind] ?? 1e9;
    const long = kind === 5 || kind === 6 || kind === 12 || kind === 14 || kind === 15 ? Math.hypot(dx, dz) : 0, key = goes ? `${kind} ${x} ${z} ${dx} ${dz} ${m.getX(i)} ${m.getY(i)}` : `${kind}`;
    const wide = goes ? (kind === 10 ? 1700 : kind === 11 ? 1100 : kind === 1 ? 1300 : 900) : 60 + long, up = goes ? (kind === 1 ? b.getY(i) : kind === 11 ? Math.max(0, s.getX(i)) : 0) : kind === 4 || kind === 7 ? b.getY(i) : (m.getX(i) + m.getY(i)) / 2;      // (a boat gives way to the carrier by 560 metres; smoke and a wake trail behind; birds have a ring of their own)
    if (q && q.key === key && (goes || Math.hypot(x - q.x, z - q.z) < 450 && Math.abs(far - q.reach) < 1200 && Math.abs(up - q.y) < 150)) { q.to = i + 3; q.reach = Math.max(q.reach, far); if (!goes) q.r = Math.max(q.r, Math.hypot(x - q.x, z - q.z) + wide); continue; }
    out.push(q = { key, from: i, to: i + 3, x, y: up, z, r: kind === 13 ? 1e9 : wide, reach: far, goes, night: kind === 12 || kind === 14, rest: 0, ax: dx, az: dz, k: m.getX(i) / (Math.hypot(dx, dz) || 1), at: m.getY(i), turns: m.getZ(i) });
  }
  return out;
}
export class Life {
  constructor({ scene, shared, lamps, heightAt, roads, lighthouses, chimneys, grid = [], towns = [] }) {
    this.cold = [...towns];
    chimneys = [...towns.flatMap(() => Array.from({ length: STOVES }, () => ({ x: 0, z: 0, y: -400, ...STOVE }))), ...chimneys]; this.towns = [...towns];
    const SIZE = { position: 3, normal: 3 }; this.lamps = lamps;
    this.ship = { value: new THREE.Vector3() };
    const mesh = (arrays, vert, frag, name, more) => {
      const g = new THREE.BufferGeometry();
      for (const [k, a] of Object.entries(arrays)) g.setAttribute(k, k === 'aTint' ? half(a, 4) : k === 'normal' ? ways(a) : new THREE.BufferAttribute(new Float32Array(a), SIZE[k] ?? 4));
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...shared, uLamps: lamps, uShip: this.ship, uFoam: wantFoam() }, vertexShader: vert, fragmentShader: frag, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, ...more }));
      m.name = name; m.frustumCulled = false; scene.add(m); return m;
    };
    this.solid = mesh(solidArrays({ heightAt, roads }), SOLID_VERT, SOLID_FRAG, 'boats and birds', { blendDst: THREE.ZeroFactor, side: THREE.DoubleSide });
    this.soft = mesh(softArrays({ heightAt, roads, lighthouses, chimneys, grid }), SOFT_VERT, SOFT_FRAG, 'wakes, smoke and beams', { blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide, transparent: true, depthWrite: false });
    { const M = this.soft.geometry.attributes.aMove; this.firstStove = 0; while (this.firstStove < M.count && !(M.getW(this.firstStove) === 11 && this.soft.geometry.attributes.aSoft.getX(this.firstStove) < -300)) this.firstStove++; }
    // which stretches of the two lists are near enough to be seen at all (in-sight.js): the shaders put the rest nowhere, but only after working each corner out, 16,000 triangles in every frame of a flight
    this.lots = [this.solid, this.soft].map(m => { m.userData.sight = new InSight(m); return lotsOf(m.geometry.attributes); }); this.time = shared.uTime;
    this.triangles = (this.solid.geometry.attributes.position.count + this.soft.geometry.attributes.position.count) / 3;
  }
  // the first town whose houses are known by now: twelve of their chimneys smoke
  stoves() {
    const t = this.cold.find(q => q.plan?.houses.length > 100); if (!t) return;
    this.cold.splice(this.cold.indexOf(t), 1);
    const g = this.soft.geometry.attributes, first = this.firstStove + this.towns.indexOf(t) * STOVES * STOVE.n * 6, H = t.plan.houses.filter(h => h.chimneys);
    for (let k = 0; k < STOVES; k++) {
      const h = H[Math.floor((k + 0.37) * H.length / STOVES)], p = spotOf(t, h.u, h.v), y = h.g + h.eaves + (h.gable ? h.w : h.d) / 2 * h.pitch + 1;
      for (let i = 0; i < STOVE.n * 6; i++) { const o = first + k * STOVE.n * 6 + i; g.aPath.setXY(o, p.x, p.z); g.aSoft.setX(o, y); }
    }
    g.aPath.needsUpdate = g.aSoft.needsUpdate = true; this.lots[1] = lotsOf(g);
  }
  // is anything of a lot near enough, and in the picture? (one that is a good way too far is not asked again for a quarter of a second: nobody comes 500 metres nearer in that)
  near(q, c) {
    if (q.night && this.lamps.value < 0.5) return false;
    if (q.r > 1e8) return true;                              // (a lighthouse's beam)
    let x = q.x, z = q.z; if (q.goes) { const t = 6.2831853 * (q.at + (this.time.value * q.turns) % 1), C = Math.cos(t), S = Math.sin(t); x += q.ax * C - q.az * q.k * S; z += q.az * C + q.ax * q.k * S; }      // (along() in the shader)
    let dx = x - c.x, dz = z - c.z; dx -= 65536 * Math.round(dx / 65536); dz -= 65536 * Math.round(dz / 65536); const away = Math.sqrt(dx * dx + dz * dz), over = away - q.r - q.reach; if (over > 0) { q.rest = over > 500 ? 8 : 0; return false; }
    return seenAt(x, q.y, z, q.r + 180 + 0.02 * away) >= 0;      // (asked in every other frame: with room for what comes in from the side meanwhile)
  }
  update(camera, smooth) {
    if (this.cold.length) this.stoves();
    const C = game.carrier, at = C?.on ? C.pos : null;
    if (at) this.ship.value.set(at.x, at.z, BERTH); else this.ship.value.z = 0;
    this.solid.visible = this.soft.visible = !smooth && camera.position.y < 5000;
    if (!this.solid.visible) return;
    const c = camera.position, was = this.was ??= { x: 1e9, y: 0, z: 0 }, jump = Math.abs(c.x - was.x) + Math.abs(c.y - was.y) + Math.abs(c.z - was.z) > 60; was.x = c.x; was.y = c.y; was.z = c.z;
    if ((this.turn = !this.turn) && !jump && this.lay === this.lots[1]) { this.solid.visible = this.solid.userData.sight.n > 0; this.soft.visible = this.soft.userData.sight.n > 0; return; }      // (which lots are in the picture, 1,500 questions, is asked in every other frame)
    this.lay = this.lots[1];
    for (let i = 0; i < 2; i++) { const m = i ? this.soft : this.solid, S = m.userData.sight, L = this.lots[i]; S.start(); for (let k = 0; k < L.length; k++) { const q = L[k]; if (q.rest > 0 && !jump) { q.rest--; continue; } if (this.near(q, c)) S.add(q.from, q.to); } S.end(); }
  }
}
