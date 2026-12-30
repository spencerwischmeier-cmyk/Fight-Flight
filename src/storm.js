// The storm: rain on the air and on the lens, curtains of it under the tallest clouds, lightning, and gusts. And snow: over the
// cold north (north.js) a storm's rain turns to it, and an overcast lets it fall, in squalls with lighter spells between.
// scenery.js makes one of these at start-up and tells it which sky is up; only 'storm' wakes it (and 'overcast', near the north), and
// under every other sky all it does is wet the glass in a cloud (_mist).
//
// What it costs while it is on: at most three draw calls (rain and drops 1, curtains 1, a bolt 1 for a third of a
// second), about 4,600 triangles, no full-screen pass, no garbage. Above the rain clouds the rain is not drawn.
//
// The thinking part (where a strike lands, how bright a flash is, the gusts) is plain numbers at the top, checked by
// tools/scenerystormtest.node.mjs.
import * as THREE from 'three';
import { game } from './game.js';
import { FarLights } from './far-lights.js';
import { CloudWake } from './cloud-wake.js';
import { Caps } from './sky-caps.js';
import { NORTH } from './north.js';
import { Standing } from './sky-front.js';

const WORLD = 65536, HALF = WORLD / 2;
const near = d => d - WORLD * Math.floor((d + HALF) / WORLD);          // a distance on a world that repeats, the short way round
const soft = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const SOUND = 340;                                              // metres a second: how far behind its flash the thunder is

// Where the rain comes down hardest: under the tallest cloud of each 4 km square of the weather map, if that is tall
// enough to be a storm tower. [{ x, z, r }] in world metres, r how far the rain reaches from the middle.
const placesOf = new WeakMap();                                        // (worked out once a map: it is asked again as the weather turns, in flight)
export function rainPlaces(map, least = 0.42) {
  if (least !== 0.42) return findPlaces(map, least);
  let p = placesOf.get(map); if (!p) placesOf.set(map, p = findPlaces(map, least));
  return p;
}
function findPlaces(map, least) {
  const N = map.N, step = N / 16, out = [], d = map.data ?? Uint8Array.from({ length: N * N * 4 }, (_, i) => (i % 4 > 1 ? 0 : (i % 4 ? map.top : map.cov)[i >> 2] * 255));      // (cover and height side by side, 0 to 255; a map without its bytes, as in a check, has them made)
  for (let bz = 0; bz < 16; bz++) for (let bx = 0; bx < 16; bx++) {
    let best = -1, top = least;
    for (let z = bz * step; z < (bz + 1) * step; z++) for (let x = bx * step; x < (bx + 1) * step; x++) {
      const i = z * N + x, t = d[i * 4 + 1] / 255;
      if (t > top && d[i * 4] > 204) { top = t; best = i; }
    }
    if (best >= 0) out.push({ x: (best % N + 0.5) * WORLD / N, z: (Math.floor(best / N) + 0.5) * WORLD / N, r: 900 + 1500 * (top - least) });
  }
  return out;
}

// ...and the squalls between: rain out of the deck itself, one to every other square of 5.5 km, broader and thinner than a tower's. With them there is weather whichever way one looks.
export function squallPlaces(map) {
  const n = 12, step = WORLD / n, d = map.data, out = [], h = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
  for (let i = 0; i < n * n; i++) {
    if (h(i, 1) > 0.55) continue;
    const x = (i % n + 0.2 + 0.6 * h(i, 2)) * step, z = (Math.floor(i / n) + 0.2 + 0.6 * h(i, 3)) * step, at = ((Math.floor(z / WORLD * map.N) % map.N) * map.N + Math.floor(x / WORLD * map.N) % map.N) * 4;
    if (!d || d[at] > 178) out.push({ x, z, r: 1200 + 1100 * h(i, 4), soft: 0.45 + 0.45 * h(i, 5) });
  }
  return out;
}

// How bright a strike is t seconds after it began: two strokes and gone in half a second (never more than two pulses,
// and strikes are seconds apart, which keeps well inside what is safe for people whom flicker makes ill).
export function flashAt(t) {
  if (t < 0 || t > 0.7) return 0;
  const a = Math.exp(-t / 0.075), b = t > 0.16 ? 0.75 * Math.exp(-(t - 0.16) / 0.11) : 0;
  return Math.min(1, t / 0.016) * Math.max(a, b);
}

// The wind's gusts t seconds in: k 0 to 1, and the way they push (x, z, a unit vector) in world directions.
export function gustAt(t, out) {
  const swell = 0.5 + 0.5 * Math.sin(t * 0.31 + 0.6 * Math.sin(t * 0.13)), puff = Math.max(0, Math.sin(t * 1.27 + 1.7 * Math.sin(t * 0.41)));
  out.k = Math.min(1, 0.12 + 0.5 * swell * swell + 0.5 * puff * puff * puff * swell);
  const a = WIND.a + 0.45 * Math.sin(t * 0.21) + 0.2 * Math.sin(t * 0.77);
  out.x = Math.cos(a); out.z = Math.sin(a);
  return out;
}
// How far the cold reaches at (x, z), 0 to 1: all of it within 9 km of the middle of the north, none past 17
export function coldAt(x, z) { const t = Math.min(1, Math.max(0, (17000 - Math.hypot(near(x - NORTH.x), near(z - NORTH.z))) / 8000)); return t * t * (3 - 2 * t); }
// How hard it snows there at time t, 0.3 to 1: squalls some 5 km across that drift with the wind, and breaks of light between them
export const squallAt = (x, z, t) => 0.65 + 0.35 * Math.sin(near(x - NORTH.x) / 1500 - t * 0.011) * Math.sin(near(z - NORTH.z) / 1900 - t * 0.006 + 1.1);
const UNDER = new THREE.Vector3(0.34, 0.42, 0.52);                     // (what is left of a clear evening's light under a front's wall: lit like the open sky its rain was a pink mist)
const WIND = { a: 0.42, v: 16 };                                       // the way the storm's wind blows, and how fast (m/s)

const RAIN = 1200, DROPS = 26, GLASS = 190, BOX = [72, 48, 72], SHUTTER = 0.042;     // streaks round the camera (GLASS: threads of water on the canopy, from the seat alone); the box of air they fill (m); how long each is smeared (s)
const CURTAINS = 14, SEEN = 21000;
const SHOWERS = 4;                                                     // under a fair sky: at most so many of the tallest clouds rain, a long way off
const WALL = 10, GAP = 1500;                                           // a front's wall of rain (sky-front.js): curtains to it, and metres from one to the next

const RAIN_VERT = /* glsl */`
attribute vec4 aSeed;            // where in the box (or on the lens), and which: under 0 is a drop on the lens
uniform vec3 uOff, uRel, uBox;   // how far the box has moved past the rain, and how far a drop moves past the camera while the shutter is open
uniform vec2 uRes;
uniform float uTime, uRain, uWet, uSpeed, uSnow, uSeat;
varying vec3 vAt;                // across, along, and how solid
varying float vLens; varying vec3 vLit; uniform sampler2D uSkyLut; uniform vec2 uSunAz; uniform vec3 uLight;
float h1(float n) { return fract(sin(n * 91.345) * 47453.5453); }
void main() {
  vLens = 0.0; vLit = uLight * 2.5;
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vAt = vec3(0.0);
  float aspect = uRes.x / uRes.y;
  if (aSeed.w < -1.5) {
    // (round 26) from the seat: water on the canopy, small beads that the air drives up over the glass and draws out into threads, thicker toward the edges; next to none before his eyes, and none on the coaming
    if (uSeat < 0.05) return;
    vLens = 1.0;
    // (round 27: a bead sits and grows, then the wind takes it and it runs back over the glass, thinner and longer the faster it goes. And each is as bright as the sky behind it: before the gap at the horizon they burn)
    // (round 37: and the half of them are too small for the wind: they stay where they fell, a fine sowing of beads over the whole glass, until another one takes them)
    float stays = step(0.5, fract(aSeed.z * 7.0)), life = 0.95 + 1.5 * aSeed.x + 2.2 * stays, n = uTime / life + aSeed.y * 7.0, k = fract(n), s = floor(n) + aSeed.z * 53.0;
    if (h1(s + 5.0) > uWet * 1.4) return;
    float go = max(k - 0.35 - 0.25 * h1(s + 7.0), 0.0) * 1.9, run = uSpeed * go * go * (1.0 - 0.96 * stays), a = 3.1416 * (1.24 * h1(s) - 0.12), r = 0.32 + 1.05 * sqrt(h1(s + 2.0)), size = (0.0046 + 0.0100 * h1(s + 3.0) * h1(s + 4.0)) * (0.55 + 0.45 * smoothstep(0.0, 0.4, k)) * (1.0 - 0.42 * stays), longer = 1.15 + 21.0 * run * (0.4 + h1(s + 6.0));
    vec2 out2 = vec2(cos(a), sin(a)), over = vec2(-out2.y, out2.x), c = vec2(0.0, -0.26) + out2 * (r + 0.55 * run) + over * 0.010 * sin(go * 14.0 + s) * go, p = out2 * position.y * size * longer + over * position.x * size * (1.0 - 0.50 * min(run, 1.0));
    gl_Position = vec4(c.x + p.x / aspect, c.y + p.y, -0.999, 1.0);
    vec3 rd = normalize(transpose(mat3(viewMatrix)) * vec3(c.x * aspect / projectionMatrix[1][1], c.y / projectionMatrix[1][1], -1.0));
    float e = asin(clamp(rd.y, 0.012, 1.0)), u = acos(clamp(dot(rd.xz / max(length(rd.xz), 1e-5), uSunAz), -1.0, 1.0)) * 0.31830989;
    vLit = uLight * 0.9 + textureLod(uSkyLut, vec2(u * (127.0 / 128.0) + 0.5 / 128.0, sqrt(e * 0.63661977) * (63.0 / 64.0) + 0.5 / 64.0), 0.0).rgb * 1.9;
    vAt = vec3(position.x, position.y, 2.6 * uSeat * smoothstep(0.0, 0.1, k) * (1.0 - smoothstep(0.75, 1.0, k)) * smoothstep(0.24, 0.62, r) * smoothstep(-0.30, -0.16, c.y));
    return;
  }
  if (aSeed.w < 0.0) {
    if (uSeat > 0.3) return;      // (from the seat there is no lens out in the rain: a drop hung on the instruments. Round 37)
    // a drop on the lens: lands, runs outward with the wind of flight, and is gone. None land in the middle of the
    // picture, where the fighting is
    vLens = 1.0;
    float life = 1.3 + 1.6 * aSeed.x, n = uTime / life + aSeed.y * 7.0, k = fract(n), s = floor(n) + aSeed.z * 53.0;
    if (h1(s + 5.0) > uWet) return;
    float a = 6.2832 * h1(s), r = 0.48 + 0.62 * sqrt(h1(s + 2.0));
    vec2 out2 = vec2(cos(a), sin(a)), c = out2 * r * vec2(1.0, 0.9) * (1.0 + 0.5 * uSpeed * k * k);
    float size = (0.010 + 0.017 * h1(s + 3.0) * h1(s + 4.0)) * (1.0 - 0.45 * k), longer = 1.0 + 3.2 * uSpeed * k;
    vec2 p = out2 * position.y * size * longer + vec2(-out2.y, out2.x) * position.x * size;
    gl_Position = vec4(c.x + p.x / aspect, c.y + p.y, -0.999, 1.0);
    vAt = vec3(position.x, position.y, smoothstep(0.0, 0.06, k) * (1.0 - smoothstep(0.55, 1.0, k)));
    return;
  }
  if (aSeed.w * (1.0 + uSnow) > uRain) return;
  // (most of them hardly to be seen, a few bright, and none as long as the next: fewer, all alike and as white as chalk they were scratches on the picture)
  float luck = h1(aSeed.w + 3.0), long1 = mix(0.40 + 0.60 * h1(aSeed.w + 9.0), 1.0, uSnow);
  vec3 c = (fract(aSeed.xyz - uOff) - 0.5) * uBox;
  vec3 va = mat3(viewMatrix) * c, vb = mat3(viewMatrix) * (c - uRel * long1);
  if (va.z > -2.0 || vb.z > -2.0) return;
  vec4 pa = projectionMatrix * vec4(va, 1.0), pb = projectionMatrix * vec4(vb, 1.0);
  vec2 sa = pa.xy / pa.w, sb = pb.xy / pb.w, along = (sb - sa) * vec2(aspect, 1.0);
  float len = max(length(along), 1e-5);
  vec2 side = vec2(-along.y, along.x) / len;
  vec4 p = mix(pa, pb, position.y * 0.5 + 0.5);
  // (a flake is drawn as big as it seems, not as it is, and is round when nothing moves)
  float true2 = mix(0.010, 0.042, uSnow) * projectionMatrix[1][1] / p.w, least = mix(1.0, 1.5, uSnow) * max(1.3, uRes.y / 420.0) / uRes.y, w = max(true2, least);      // never thinner than a pixel, only fainter
  p.xy += (side * position.x + along / len * position.y * uSnow) * vec2(1.0 / aspect, 1.0) * w * p.w;
  gl_Position = p;
  float d = -va.z;
  vAt = vec3(position.x, position.y, clamp(true2 / least, 0.5, 1.0) * mix(0.16 + 0.62 * luck * luck * luck, 1.0, uSnow) * smoothstep(3.0, 9.0, d) * (1.0 - smoothstep(uBox.x * 0.34, uBox.x * 0.5, length(c.xz))));
}`;
const RAIN_FRAG = /* glsl */`
uniform vec3 uLight, uFlake;
uniform float uSnow;
varying vec3 vAt, vLit;
varying float vLens;
void main() {
  float a;
  vec3 c = vLit;            // (water catches the light of the whole sky: brighter than what is behind it)
  if (vLens > 0.5) {
    float r2 = dot(vAt.xy, vAt.xy);
    if (r2 > 1.0) discard;
    // a bead of water shows the scene upside down: bright below, dark above, and a hard rim
    c *= mix(0.35, 1.7, smoothstep(0.5, -0.7, vAt.y));
    a = vAt.z * (0.10 + 0.34 * r2 * r2) * (1.0 - smoothstep(0.8, 1.0, r2));
  } else c *= mix(vec3(1.0), uFlake, uSnow), a = mix(0.9, 0.75, uSnow) * vAt.z * (1.0 - vAt.x * vAt.x) * (1.0 - vAt.y * vAt.y);
  gl_FragColor = vec4(c, a);
}`;

// A curtain is a net of 16 by 4 pieces, not one square: its colour (the sky's own table), the air before it and its broadest folds change so slowly across it that they are worked out at the net's
// knots, and a point of the picture takes two looks and some 80 sums, not five and 264. In a storm these veils lie over nearly half of the picture.
const CURTAIN_VERT = /* glsl */`
attribute vec4 aAt;              // x, z (the copy nearest the camera), how far it reaches (under 0: a piece of a front's wall, solid until one is almost in it), how solid (and 2 more: snow; 4 more: a shower under a fair sky)
uniform sampler2D uNoise, uSkyLut;
uniform vec2 uSunAz;
uniform vec3 uLight;
uniform float uLow, uTime, uHazeB, uShut, uTurn;          // uTurn: how clear it still is round the eye while a storm comes in or goes out; uShut: 1 under a front that stands, where this is slate against a gold evening
varying vec4 vC;                 // across, up, how solid (with the air before it and the broad folds), and a number of its own
varying vec3 vCol, vSort;        // its colour; is this a piece of the wall of a front that stands; one over how far up its foot thins out; over 0 a shower under a fair sky, how much of it the air lets through
vec3 skyLut(vec3 d) {
  float e = asin(clamp(d.y, 0.0, 1.0)), v = sqrt(e * 0.63661977);
  vec2 h = d.xz / max(length(d.xz), 1e-5);
  float u = acos(clamp(dot(h, uSunAz), -1.0, 1.0)) * 0.31830989;
  return textureLod(uSkyLut, vec2(u * (127.0 / 128.0) + 0.5 / 128.0, v * (63.0 / 64.0) + 0.5 / 64.0), 0.0).rgb;
}
void main() {
  vec2 to = aAt.xy - cameraPosition.xz;
  float d = max(length(to), 1.0);
  vec2 side = vec2(-to.y, to.x) / d;
  float up = position.y * 0.5 + 0.5;
  float fair = step(3.5, aAt.w), solid = aAt.w - 4.0 * fair, snow = step(1.5, solid), wall = step(aAt.z, 0.0);
  // (far off it hangs before the deck's last miles, a little higher than the deck's foot: the line the deck ends in goes down into it)
  vec3 p = vec3(aAt.x, up * (uLow + 260.0 + 0.035 * d * (1.0 - fair)), aAt.y);
  p.xz += side * position.x * abs(aAt.z) * (aAt.z > 0.0 ? mix(0.62 + 0.30 * smoothstep(2500.0, 9000.0, d), 1.0 + 0.6 * smoothstep(2500.0, 9000.0, d), step(1.5, aAt.w)) : 1.0) * mix(1.22 - 0.34 * up, 1.0, wall) + vec2(0.91, 0.41) * (up - 1.0) * uLow * -0.35;      // the wind carries the rain along as it falls
  // (round 28: and each hangs a little askew and spreads toward its foot: one five kilometres off was a box with two upright sides)
  p.xz += side * (fract(aAt.x * 0.00137) - 0.5) * (0.5 - up) * uLow * 0.9 * (1.0 - wall);
  vC = vec4(position.x, up, (solid - 2.0 * snow) * (aAt.z < 0.0 ? smoothstep(250.0, 1000.0, d) : smoothstep(700.0, 2600.0, d)) * (1.0 - smoothstep(${(SEEN * 0.7).toFixed(1)}, ${SEEN.toFixed(1)}, d)), fract(aAt.x * 0.00137));
  vSort = vec3(wall * uShut, 1.0 / mix(0.45, mix(0.17, 0.03, max(wall, 0.0)), min(d / 5000.0, 1.0)), fair); vCol = vec3(0.0);
  if (vC.z <= 0.004) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }      // (one that cannot be seen is not drawn: near by it would cover the whole picture for nothing)
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  vec3 rd = p - cameraPosition; float dist = max(length(rd), 1.0); rd /= dist;
  // dark against the pale horizon, and into the dark of the cloud it hangs from (round 28: a storm's own in the colour of its haze, which has little of the gap's light, and paler than the cloud. At a quarter of the sky's one five kilometres off was a black block)
  vCol = mix(skyLut(normalize(vec3(rd.x, mix(0.003, 0.02, wall), rd.z))) * mix(0.70, 0.38, wall) * mix(vec3(1.0), vec3(0.36, 0.47, 0.62), uShut), uLight * mix(0.34, 0.24, wall), smoothstep(0.0, mix(1.0, 0.7, wall), up));
  // (under a fair sky a shower is a grey veil, half seen through, hanging from one cloud and thinning out on its way down)
  if (fair > 0.5) vCol = mix(skyLut(normalize(vec3(rd.x, max(rd.y, 0.02), rd.z))) * 0.50, uLight * 0.36, 0.45 * up);
  else if (snow > 0.5) { vCol = skyLut(normalize(vec3(rd.x, 0.05, rd.z))) * 1.06; vC.z *= 0.85; }      // (snow is as pale as the sky it comes out of)
  float broad = smoothstep(0.31, 0.65, textureLod(uNoise, vec2(vC.x * 0.21 + vC.w * 5.0 + up * 0.03, vC.w * 0.7 + uTime * 0.004), 3.0).g);
  float h0 = cameraPosition.y, h1 = max(p.y, 0.0), dh = h0 - h1;
  float thick = abs(dh) > 1.0 ? 1300.0 * (exp(-h1 / 1300.0) - exp(-h0 / 1300.0)) / dh : exp(-h0 / 1300.0);
  float air = exp(-uHazeB * dist * thick); vSort.z *= air; vCol = mix(vCol, skyLut(normalize(vec3(rd.x, 0.10, rd.z))) * (vec3(0.38, 0.40, 0.44) + 0.26 * (1.0 - uShut)), max(wall, uTurn * (1.0 - fair) * (1.0 - snow)) * up * (1.0 - 0.5 * air));      // (and in the air's own colour with distance: along a storm that comes in out of a blue sky its top was a row of black blots)
  vC.z *= mix(0.62 + 0.38 * broad, 0.66 + 0.34 * broad, wall) * air;      // (round 27: a storm's own reach the sea, but for their last two hundred metres, and are narrower: before the bright gap each is a dark shaft with a side to it and light between. They hung so thin over the water that nobody saw one)
}`;
const CURTAIN_FRAG = /* glsl */`
uniform sampler2D uNoise, uCloudTex;
uniform vec2 uVeilRes;
uniform float uTime, uLow;
varying vec4 vC;
varying vec3 vCol, vSort;
void main() {
  // long soft folds, hardly changing on the way down and drifting slowly; ragged at the sides, thin at the foot
  float folds = texture2D(uNoise, vec2(vC.x * 0.55 + vC.w * 7.0 + vC.y * 0.05, vC.y * 0.10 + uTime * 0.012 + vC.w)).r;
  float fine = texture2D(uNoise, vec2(vC.x * 2.6 + vC.w * 3.0 + vC.y * 0.12, vC.y * 0.16 + uTime * 0.05)).g;
  float x2 = vC.x * vC.x, side = 1.0 - smoothstep(0.24, 0.90, abs(vC.x) + 0.36 * x2 * x2 * (1.0 - vSort.x) + folds * 0.8 + fine * 0.10 - 0.44);      // (from afar rain is a smear, not a comb: broad folds, hardly a thread in them, and no side one could draw a line along)
  float k = smoothstep(0.30, 0.70, folds * 0.7 + fine * 0.3), foot = min(vC.y * vSort.y * mix(0.55 + 0.9 * folds, 1.0, vSort.x), 1.0), a = vC.z * side * mix(0.72 + 0.28 * k, 0.84 + 0.16 * k, vSort.x) * (0.6 + 0.4 * vC.y) * (1.0 - smoothstep(0.58, 1.0, vC.y));
  // (a front's rain is thickest where it leaves the cloud, and hangs from it in dark fingers of every length: its foot was one ruled line over a pale strip)
  a = min(a * (1.0 + 0.7 * vSort.x * smoothstep(0.20, 0.58, vC.y + (folds - 0.5) * 1.1 + (fine - 0.5) * 0.12)), 0.94);
  a *= foot * foot * (3.0 - 2.0 * foot);      // (close to, its foot goes over into the spray: no line on the water)
  if (vSort.z > 0.0) a = min(a * (0.9 + 0.9 * vC.y), 0.88 * vSort.z);
  if (cameraPosition.y > uLow) a *= mix(1.0, texture2D(uCloudTex, gl_FragCoord.xy / uVeilRes).a, smoothstep(uLow, uLow + 40.0, cameraPosition.y));      // (from above, the clouds hide it)
  gl_FragColor = vec4(vCol, a);
}`;

const BOLT = 104, STEM = 40;     // pieces of a bolt in all, and of the stroke itself; the rest are its branches (round 26: seven of them and their own, thin as hairs; it was two arms on a stick)
export const BOLT_VERT = /* glsl */`
attribute vec3 aA, aB;           // the two ends of this piece, from the strike's own spot
attribute float aW;
uniform vec3 uAt;
uniform vec2 uRes;
varying float vX, vW, vBare;
void main() {
  vec4 pa = projectionMatrix * viewMatrix * vec4(uAt + aA, 1.0), pb = projectionMatrix * viewMatrix * vec4(uAt + aB, 1.0);
  vX = position.x; vBare = step(5.0, aW); float wide = aW - 10.0 * vBare; vW = wide;          // (ten more: one that strikes something in the open, in front of every cloud)
  if (pa.w < 1.0 || pb.w < 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float aspect = uRes.x / uRes.y;
  vec2 along = (pb.xy / pb.w - pa.xy / pa.w) * vec2(aspect, 1.0);
  vec2 side = vec2(-along.y, along.x) / max(length(along), 1e-5);
  vec4 p = mix(pa, pb, position.y * 0.5 + 0.5);
  float w = 4.0 * wide * projectionMatrix[1][1] / p.w, least = 2.3 / uRes.y; vW *= sqrt(wide) * min(1.0, 0.35 + 0.65 * w / least); w = max(w, least);          // (thinner than a point it is dimmer, not narrower: or it is a row of dots)
  p.xy += side * vec2(1.0 / aspect, 1.0) * position.x * w * p.w;
  gl_Position = p;
}`;
export const BOLT_FRAG = /* glsl */`
uniform sampler2D uCloudTex;
uniform vec2 uVeilRes;
uniform float uGlow, uLow;
varying float vX, vW, vBare;
void main() {
  float hide = vBare > 0.5 ? 1.0 : mix(1.0, texture2D(uCloudTex, gl_FragCoord.xy / uVeilRes).a, smoothstep(uLow, uLow + 40.0, cameraPosition.y));
  gl_FragColor = vec4(vec3(0.72, 0.82, 1.0) * uGlow * vW * hide * (1.0 - vX * vX), 1.0);
}`;

// (a square from -1 to 1, or a net of so many pieces across and rows at these heights)
const quad = (across = 1, rows = [-1, 1]) => {
  const g = new THREE.InstancedBufferGeometry(), at = [], idx = [], n = across + 1;
  for (const y of rows) for (let i = 0; i < n; i++) at.push(i / across * 2 - 1, y, 0);
  for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < across; i++) { const a = j * n + i; idx.push(a, a + 1, a + n + 1, a, a + n + 1, a + n); }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(at), 3));
  g.setIndex(idx);
  return g;
};

// `shared` holds the uniforms the land already uses (sky table, noise, cloud picture and its size, time).
// `on` is told of a strike: tell({ distance, delay, x, y, z, bolt }), and hears again when its thunder arrives.
// Is one looking out ahead from the seat, 0 to 1? (head turned well aside or down into the cockpit: no threads of water, they would hang on what is inside the glass)
function fromSeat(camera) {
  const F = game.flight?.forward; if (game.rig?.mode !== 'cockpit' || !F) return 0;
  const e = camera.matrixWorld.elements; return Math.min(1, Math.max(0, (-(e[8] * F.x + e[9] * F.y + e[10] * F.z) - 0.90) * 14));
}

const FLAKE = [0.62, 0.55, 0.48], _ashen = [0, 0, 0.9, 0.6, FLAKE], ASHEN = k => { _ashen[0] = k; return _ashen; };          // (ash that he flies into: act 6)
export class Storm {
  constructor({ scene, shared, world, heightAt, tell, thunder }) {
    this.world = world; this.heightAt = heightAt; this.tell = tell; this.thunder = thunder;
    this.snows = null;                                     // snow over a country (areas/peaks-sky.js): [how hard, metres up from which it is snow and not rain, how far it closes the air in, how hard it is driven]
    this.on = false; this.places = []; this.low = 950; this.light = [0.2, 0.22, 0.25];
    this.gust = { k: 0, x: 1, z: 0 };
    this.rain = 0;                                         // how hard it is raining on the jet, 0 to 1
    this.snow = 0;                                         // how hard it is snowing on it: never both at full
    this.grey = false; this.murk = 0;                      // is it an overcast, which snows over the north; how far the snow has closed the air in
    this.wet = 0;                                          // how wet the glass is, 0 to 1: from the rain, or from the inside of any sky's cloud
    this.flash = 0;                                        // how bright the sky is lit this instant, 0 to 1 (eased by distance)
    this.share = 1;                                        // how far the storm has come up, 0 to 1 (sky-change.js)
    this.front = null; this.side = 1;                      // the line it comes in along, or goes out along (side -1), while the weather turns (sky-change.js)
    this.strength = 1;                                     // scales every flash (the comfort setting may lower it)
    this.last = -1; this.next = 3; this.born = -9;
    this.strike = { x: 0, y: 0, z: 0, distance: 0, bolt: false };
    this.late = Array.from({ length: 6 }, () => ({ at: -1, distance: 0 }));      // thunder still on its way
    this.was = new THREE.Vector3(); this.rel = new THREE.Vector3(); this.off = new THREE.Vector3(); this.seed = 7;
    const res = shared.uVeilRes, light = { value: new THREE.Vector3(0.2, 0.22, 0.25) }, low = { value: 950 };
    this.uLight = light.value; this.uLow = low;
    const keep = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrc: THREE.SrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };

    let g = quad(); const seeds = new Float32Array((RAIN + DROPS + GLASS) * 4);
    // (the drops on the lens come first, so "Smoothest" can draw fewer streaks by drawing fewer of the list)
    for (let i = 0; i < RAIN + DROPS + GLASS; i++) { for (let k = 0; k < 3; k++) seeds[i * 4 + k] = this._rnd(); seeds[i * 4 + 3] = i < DROPS ? -1 : i < DROPS + GLASS ? -2 : 0.02 + 0.98 * this._rnd(); }
    g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 4));
    this.drops = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...keep, side: THREE.DoubleSide, vertexShader: RAIN_VERT, fragmentShader: RAIN_FRAG, uniforms: this.u = {
      uOff: { value: this.off }, uRel: { value: this.rel }, uBox: { value: new THREE.Vector3(...BOX) }, uRes: res, uTime: shared.uTime,
      uRain: { value: 0 }, uWet: { value: 0 }, uSpeed: { value: 0 }, uSnow: { value: 0 }, uFlake: { value: new THREE.Vector3(1.2, 1.2, 1.2) }, uSeat: { value: 0 }, uLight: light, uSkyLut: shared.uSkyLut, uSunAz: shared.uSunAz } }));
    this.drops.name = 'rain'; this.drops.renderOrder = 60;

    g = quad(16, [-1, -0.6, -0.1, 0.4, 1]); this.at = new THREE.InstancedBufferAttribute(new Float32Array((CURTAINS + WALL) * 4), 4); this.at.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aAt', this.at); g.instanceCount = 0;
    this.curtains = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...keep, side: THREE.DoubleSide, vertexShader: CURTAIN_VERT, fragmentShader: CURTAIN_FRAG, uniforms: {
      uNoise: shared.uNoise, uCloudTex: shared.uCloudTex, uSkyLut: shared.uSkyLut, uVeilRes: res, uSunAz: shared.uSunAz, uTime: shared.uTime, uHazeB: shared.uHazeB ?? { value: 4.6e-5 }, uLight: light, uLow: low, uShut: this.uShut = { value: 0 }, uTurn: this.uTurn = { value: 0 } } }));
    this.curtains.name = 'rain curtains'; this.curtains.renderOrder = -5;      // (behind smoke, flames and trails)

    g = quad();
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(BOLT * 3), 3); this.b = new THREE.InstancedBufferAttribute(new Float32Array(BOLT * 3), 3);
    this.w = new THREE.InstancedBufferAttribute(new Float32Array(BOLT), 1);
    g.setAttribute('aA', this.a); g.setAttribute('aB', this.b); g.setAttribute('aW', this.w);
    this.boltAt = new THREE.Vector3();
    this.bolt = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...keep, side: THREE.DoubleSide, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, vertexShader: BOLT_VERT, fragmentShader: BOLT_FRAG,
      uniforms: { uAt: { value: this.boltAt }, uRes: res, uVeilRes: res, uCloudTex: shared.uCloudTex, uGlow: this.glow = { value: 0 }, uLow: low } }));
    this.bolt.name = 'lightning'; this.bolt.renderOrder = -6;
    for (const m of [this.drops, this.curtains, this.bolt]) { m.frustumCulled = false; m.visible = false; scene.add(m); }
    this.nearby = []; this.sorted = 0;
    this.wall = Array.from({ length: WALL }, () => ({ x: 0, z: 0, r: 1700, d: 0, k: 1, wall: true }));
    // snow falls where it likes over the north, not under towers (an overcast has none): nine squalls round its middle
    this.squalls = Array.from({ length: 9 }, (_, i) => ({ x: NORTH.x + Math.cos(i * 2.4) * (2500 + 1250 * i), z: NORTH.z + Math.sin(i * 2.4) * (2500 + 1250 * i), r: 1500 + 260 * (i % 4), d: 0, k: 1, snow: true }));
    this.night = false; this.lamps = 0;                     // is it the night sky (lightning far off); how brightly the sky's lamps are lit
    this.lights = shared.uCloudDist ? new FarLights(scene, shared) : null;
    this.shreds = shared.uCloudDist && shared.uNoise ? new CloudWake(scene, shared, world) : null;
    this.caps = shared.uCloudDist && shared.uNoise && shared.uSkyLut ? new Caps(scene, shared, world) : null;      // cloud on the hills, under any sky
  }
  // how much of the storm there is at (x, z), 0 to 1: all of it everywhere, unless a front divides the sky
  _here(x, z) { const f = this.front; return this.share * (!f ? 1 : this.side > 0 ? f.share(x, z) : 1 - f.share(x, z)); }
  // The daylight on the rain while the hour or the sky turns (scenery.js, `light`). Under a front that stands it stays the dark under the wall: that was lost with the hour's first step, and the rain grew three times as bright at once
  tint(amb) { this.uLight.set(amb[0] * 1.5, amb[1] * 1.5, amb[2] * 1.5); if (this.uShut.value > 0) this.uLight.multiply(UNDER); }
  _rnd() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }

  // Wake under the storm's sky (`map` is its weather map, `low` the bottom of its clouds, `light` the colour of its
  // daylight), or go back to sleep.
  // `more`: { night, grey, lamps, wall, warm } of the sky (warm: how far it is the rain of a jungle, 0 to 1: heavy everywhere, straight down, hardly a gust, its lightning in sheets and seldom; wall: a front that stands, sky.js: the storm lies on one side of its line for good; (lightning a long way off under the night's; snow over the north under a grey one; the lights of far aircraft).
  set(on, map, low, light, more) {
    on &&= !!map;      // (over another country no clouds are handed over but by whoever wants its rain: scenery.js, setSky)
    const on9 = this.last, still = !!this.snows && !!more?.snows && !on && !this.on;      // (one snow gives way to another in flight, areas/peaks-sky.js: it goes on falling)
    this.snows = more?.snows ?? null; this.u.uFlake.value.fromArray(this.snows?.[4] ?? [1.2, 1.2, 1.2]); this.calm = !!more?.calm; this.night = !!more?.night; this.warm = +(more?.warm ?? 0); this.lamps = more?.lamps ?? 0; if (this.night) this.places = rainPlaces(map); this.nightNext = -1; if (this.lights) this.lights.mesh.visible = false;
    this.grey = !on && !!more?.grey; this.on = on; this.last = -1; this.flash = 0; this.born = -9;
    if (still) this.last = on9;
    for (const l of this.late) l.at = -1;
    this.showers = []; this.rained = -9; this.close = this.grey && !this.on ? this.greySnow ?? 0.30 : 1; if (this.night && this.nightSnow) { this.night = false; this.grey = !on; this.close = +this.nightSnow; }          // (a night that a mission wants snow in: src/scenery.js, tintSkies)
    if (map && !on && !this.grey && !this.night) for (const p of rainPlaces(map)) {      // (here and there one, 7 km apart at the least)
      if ((p.x * 0.37 + p.z * 0.61) % 1000 < 600 && !this.showers.some(q => Math.hypot(near(p.x - q.x), near(p.z - q.z)) < 7000)) this.showers.push({ ...p, r: p.r * 1.15, d: 0, k: 1, fair: true });
    }
    if (this.showers.length) this.uLow.value = low;
    if (light) this.uLight.set(light[0], light[1], light[2]);
    if (this.front?.stands) this.front = null; this.uShut.value = on && more?.wall ? 1 : 0;
    if (on && more?.wall) { this.front = new Standing(more.wall); this.side = 1; this.places = this.front.curtains(); this.low = this.uLow.value = low; this.light = light; this.uLight.multiply(UNDER); this.sorted = -9; }
    else if (on) { this.places = [...rainPlaces(map), ...squallPlaces(map)]; this.low = this.uLow.value = low; this.light = light; this.sorted = -9; }
    else { this.drops.visible = this.curtains.visible = this.bolt.visible = false; this.rain = this.wet = 0; this.gust.k = 0; if (this.grey) { this.low = this.uLow.value = low; this.sorted = -9; } }
  }

  // Out of sight for now, though its sky is still up: the hangar's showroom is open. The next update takes up afresh.
  rest() {
    if (this.lights) this.lights.mesh.visible = false;
    this.shreds?.rest(); this.caps?.rest();
    this.drops.visible = this.curtains.visible = this.bolt.visible = false; this.rain = this.wet = this.snow = this.murk = 0; this.gust.k = 0; this.flash = 0; this.last = -1;
    this.world.setMurk?.(0); this.world.setFlash?.(0, 0, 0, 0);
  }

  // Once a frame, just before the picture is drawn. (this.ash, 0 to 1: how thick the ash is that he is in, src/ash.js: it falls and closes the air in as snow does)
  update(camera, time) {
    if (this.ash > 0.02 && !this.snows) this.u.uFlake.value.fromArray(FLAKE);
    this.lights?.update(camera.position, time, this.lamps); this.shreds?.update(camera.position, time); this.caps?.update(camera.position, time);
    const F = this.snows && !(this.ash > this.snows[0]) ? this.snows : this.ash > 0.02 ? ASHEN(this.ash) : this.snows, cold = F ? (this.on ? soft(F[1] - 260, F[1] + 260, camera.position.y) : 1) : this.on || this.grey ? coldAt(camera.position.x, camera.position.z) : 0;
    this._closeIn(camera.position, time, cold);
    if (!this.on && cold < 0.003 && this.snow < 0.01) {
      if (this.snow) { this.snow = 0; this.u.uSnow.value = 0; this.curtains.visible = false; }
      if (this.night) this._farStrike(camera.position, time); this._mist(camera.position, time); this._showers(camera.position, time); return;
    }
    const c = camera.position, first = this.last < 0 || time < this.last, dt = first ? 0 : Math.min(0.1, time - this.last);
    if (first) { this.last = time; this.next = time + 2.5; this.was.copy(c); this.born = -9; this.sorted = -9; }
    this.last = time;
    if (this.on) { gustAt(time, this.gust); this.gust.k *= this.calm ? 0.3 : 1 - 0.75 * this.warm; } else if (F?.[3] > 1) { gustAt(time, this.gust); this.gust.k *= 0.6; } else this.gust.k = 0;      // (an overcast's snow falls in still air)
    if (time - this.sorted > 0.7 || first || this.front && !this.front.stands) { this.sorted = time; this._place(c); }      // (a front moves on 100 m in a quarter of a second)
    const here = this.on ? this._here(c.x, c.z) : 1; this.uTurn.value = this.front && !this.front.stands ? 1 - here : 0;

    // the rain: none above the clouds it falls from, more of it close to a curtain
    let wet = 0;
    for (let i = 0; i < this.nearby.length; i++) { const p = this.nearby[i], d = Math.hypot(near(p.x - c.x), near(p.z - c.z)); wet = Math.max(wet, (1 - d / (p.r * 2.4)) * p.k); }
    const under = (F && !this.on ? 1 : Math.min(1, Math.max(0, (this.low + 260 - c.y) / 260))) * (1 - (game.scenery?.cave?.deep ?? 0));      // (a country's snow falls out of the high veil, over its sea of cloud too)
    this.gust.k *= here;
    const falls = this.on ? here * under * (0.42 + 0.38 * this.warm + (0.58 - 0.38 * this.warm) * Math.min(1, wet * 1.6)) : under, want = this.on ? falls * (1 - cold) : 0, flakes = F ? F[0] * under * cold * (0.75 + 0.25 * Math.sin(time * 0.13 + 1.7 * Math.sin(time * 0.05))) : falls * cold * squallAt(c.x, c.z, time);
    this.rain = first ? want : this.rain + (want - this.rain) * Math.min(1, dt * 1.5);
    this.snow = first ? flakes : this.snow + (flakes - this.snow) * Math.min(1, dt * 0.8);
    const fall = this.rain + this.snow, white = fall > 0.001 ? this.snow / fall : 0;
    this.wet = Math.max(this.rain, 0.3 * this.snow, Math.min(1, 1.5 * (this.world.cloudAt?.(c.x, c.y, c.z) ?? 0)));
    this.drops.visible = this.wet > 0.02 || this.snow > 0.02;
    // how the air moves past the camera: worked out from where the camera was a frame ago, unless it has just been put somewhere else
    if (dt > 0.001) {
      const vx = near(c.x - this.was.x) / dt, vy = (c.y - this.was.y) / dt, vz = near(c.z - this.was.z) / dt, v = Math.hypot(vx, vy, vz);
      if (v < 1200) {
        const B = this.u.uBox.value.set(BOX[0], BOX[1], BOX[2]).multiplyScalar(1 - 0.35 * white);      // (as many flakes as drops, closer in: thicker)
        const blow = WIND.v * (F ? F[3] : this.on ? 1 - 0.85 * this.warm : 0.35), wx = Math.cos(WIND.a) * blow, wz = Math.sin(WIND.a) * blow, k = SHUTTER * (1 - 0.6 * white), down = 11 - 9.4 * white, most = 13 - 9.8 * white;      // (short soft dashes: long ones are rain)
        this.rel.set((wx - vx) * k, (-down - vy) * k, (wz - vz) * k);
        const l = this.rel.length(); if (l > most) this.rel.multiplyScalar(most / l);
        this.off.x -= wx * dt / B.x; this.off.y += down * dt / B.y; this.off.z -= wz * dt / B.z;
        this.u.uSpeed.value = Math.min(1, v / 260);
      }
      { const B = this.u.uBox.value; this.off.x += near(c.x - this.was.x) / B.x; this.off.y += (c.y - this.was.y) / B.y; this.off.z += near(c.z - this.was.z) / B.z; }
      this.off.x -= Math.floor(this.off.x); this.off.y -= Math.floor(this.off.y); this.off.z -= Math.floor(this.off.z);
    }
    this.was.copy(c);
    this.u.uRain.value = Math.min(1, this.rain + 1.6 * this.snow); this.u.uSnow.value = white; this.u.uWet.value = this.wet * 0.8;
    this.u.uSeat.value = fromSeat(camera) * (1 - white);
    this.drops.geometry.instanceCount = DROPS + GLASS + (this.world.qualityName === 'smooth' ? RAIN * 0.55 | 0 : RAIN);

    // lightning
    if (!this.on || this.calm) return;
    if (time > this.next) { this._strike(c, time); if (this.warm > 0.5) { this.strike.bolt = false; this.next += 9; } }
    const s = this.strike, f = flashAt(time - this.born) * this.strength;
    const sx = c.x + near(s.x - c.x), sz = c.z + near(s.z - c.z);
    const reach = Math.min(1, (1900 / Math.max(s.distance, 1)) ** 1.5);      // (by nearness: a stroke four kilometres off lit sea, jet and land as one right overhead, and the whole picture went pale)
    this.world.setFlash?.(sx, s.y, sz, f, reach);
    this.flash = f * reach;
    this.bolt.visible = s.bolt && f > 0.01;
    if (this.bolt.visible) { this.boltAt.set(sx, 0, sz); this.glow.value = 26 * f; }
    for (const l of this.late) if (l.at > 0 && time >= l.at) { l.at = -1; this.thunder?.(l.distance); }
  }

  // Falling snow closes the air in, to a mile or so in a squall; from above the clouds it is not seen
  _closeIn(c, time, cold) {
    const dt = this.last < 0 || time < this.last ? 9 : time - this.last, to = this.snows ? this.snows[2] * (this.on ? cold : 1) : cold < 0.003 ? 0 : cold * (this.on ? this._here(c.x, c.z) : 1) * squallAt(c.x, c.z, time) ** 1.5;
    if (this.ash > 0.02) this.murk += (Math.max(to, this.ash) - this.murk) * Math.min(1, dt * 1.8); else this.murk += (to * (this.close ?? 1) - this.murk) * Math.min(1, dt * 0.7); if (this.murk < 0.002 && !to) this.murk = 0;
    this.world.setMurk?.(this.snows ? this.murk * Math.exp(Math.min(c.y, 3600) / 1300) : this.murk, c.y);      // (haze thins on the way up, src/air.js: high in the mountains as much more of it, or it snowed there in clear air)
  }

  // Under the night's sky: a storm beyond the horizon. Every 5 to 14 seconds a tower 17 to 34 km off is lit from inside, silent
  // (its thunder would be a minute behind, and lost on the way). Nothing near is lit, and nobody is told.
  _farStrike(c, time) {
    if (this.nightNext < 0 || time < this.nightSeen) { this.nightNext = time + 3; this.born = -9; }
    this.nightSeen = time;
    if (time > this.nightNext && this.places.length) {
      this.nightNext = time + 5 + 9 * this._rnd();
      const from = Math.floor(this._rnd() * this.places.length);
      for (let k = 0; k < this.places.length; k++) {
        const p = this.places[(from + k) % this.places.length], d = Math.hypot(near(p.x - c.x), near(p.z - c.z));
        if (d > 17000 && d < 34000) { const s = this.strike; s.x = p.x; s.z = p.z; s.y = 2600 + 1800 * this._rnd(); s.distance = d; s.bolt = false; this.born = time; break; }
      }
    }
    const s = this.strike, f = flashAt(time - this.born) * this.strength;
    this.world.setFlash?.(c.x + near(s.x - c.x), s.y, c.z + near(s.z - c.z), f * 2.4, 0.05);
  }

  // Under every other sky: a cloud flown through leaves drops on the lens (the same few beads as the rain's, no streaks),
  // which blow off again outside. One question about the clouds a frame; nothing is drawn in clear air.
  _mist(c, time) {
    const dt = this.last < 0 || time < this.last ? 0 : Math.min(0.1, time - this.last), into = Math.min(1, 1.5 * (this.world.cloudAt?.(c.x, c.y, c.z) ?? 0));
    this.last = time;
    this.wet = dt ? this.wet + (into - this.wet) * Math.min(1, dt * (into > this.wet ? 1.1 : 0.6)) : into;
    if (this.wet < 0.01) this.wet = 0;
    const show = this.wet > 0.05;
    if (this.drops.visible !== show) this.drops.visible = show;
    if (!show) { this.was.copy(c); return; }
    if (dt > 0.001) this.u.uSpeed.value = Math.min(1, Math.hypot(near(c.x - this.was.x), c.y - this.was.y, near(c.z - this.was.z)) / dt / 260);
    this.was.copy(c);
    this.u.uRain.value = 0; this.u.uWet.value = 0.65 * this.wet;
    this.drops.geometry.instanceCount = DROPS;
  }

  // The curtains nearest the camera, furthest first so they lie over each other properly. Along a front there is a wall of them
  // besides, on its rainy side, each hanging at its own place along the line and going on with it.
  _place(c) {
    const list = this.nearby, f = this.front; list.length = 0;
    if (this.on) for (const p of this.places) { p.d = Math.hypot(near(p.x - c.x), near(p.z - c.z)); if (p.d < SEEN) { p.k = this._here(p.x, p.z) * (p.soft ?? 1); p.snow = coldAt(p.x, p.z) > 0.5; if (p.k > 0.03) list.push(p); } }
    if (this.grey || coldAt(c.x, c.z) > 0) for (const p of this.squalls) { p.d = Math.hypot(near(p.x - c.x), near(p.z - c.z)); p.k = this.on ? this._here(p.x, p.z) : 0.9; if (p.d < SEEN && p.k > 0.03) list.push(p); }
    const wall = f?.stands && f.along(c.x, c.z) > 0;      // (seen from the clear side the rain's first row counts for most: it is what one sees, and it reaches along the whole of the wall)
    list.sort(wall ? (a, b) => a.d + a.row - b.d - b.row : (a, b) => a.d - b.d);
    { const most = wall ? CURTAINS + WALL : CURTAINS;          // (under it they fill the picture: no more of them than in a storm)
      if (list.length > most) list.length = most; }
    if (wall) list.sort((a, b) => a.d - b.d);
    if (f && !f.stands) {
      const s = f.along(c.x, c.z);
      if (Math.abs(f.line - s) < SEEN) {
        const cx = near(c.x - f.x), cz = near(c.z - f.z), n0 = Math.round((cz * f.dx - cx * f.dz) / GAP) - (WALL >> 1);
        for (let i = 0; i < WALL; i++) {
          const n = n0 + i, h = Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1, w = this.wall[i], l = f.line - this.side * (500 + 1300 * h), t = (n + 0.5 * h) * GAP;
          w.x = f.x + f.dx * l - f.dz * t; w.z = f.z + f.dz * l + f.dx * t; w.r = 1150 + 550 * h; w.k = this.share * (0.95 + 0.35 * h);
          w.d = Math.hypot(near(w.x - c.x), near(w.z - c.z)); if (w.d < SEEN) list.push(w);
        }
        list.sort((a, b) => a.d - b.d);
      }
    }
    this._hang(c, list);
  }
  _hang(c, list) {
    for (let i = 0; i < list.length; i++) { const p = list[list.length - 1 - i]; this.at.setXYZW(i, c.x + near(p.x - c.x), c.z + near(p.z - c.z), p.wall ? -p.r : p.r, 0.96 * Math.min(1, p.k) + (p.snow ? 2 : p.fair ? 4 : 0)); }
    this.at.needsUpdate = true;
    this.curtains.geometry.instanceCount = list.length; this.curtains.visible = list.length > 0;
  }

  // Under a fair sky: grey veils under a few of its tallest clouds, somewhere to fly round or toward. Looked for once in a second and a half; no rain falls on the jet from them.
  _showers(c, time) {
    if (!this.showers?.length) return;
    if (Math.abs(time - this.rained) < 1.5) return;
    this.rained = time; const list = this.nearby; list.length = 0;
    for (const p of this.showers) { p.d = Math.hypot(near(p.x - c.x), near(p.z - c.z)); if (p.d < SEEN) list.push(p); }
    list.sort((a, b) => a.d - b.d); if (list.length > SHOWERS) list.length = SHOWERS;
    this._hang(c, list);
  }

  // Somewhere among the towers within 17 km, 2 km off at the nearest. One in two shows its bolt.
  _strike(c, time) {
    const s = this.strike, list = this.nearby;
    if (this.front && !list.length) { this.next = time + 1.5; return; }      // (the storm is not in sight yet, or not any more)
    const p = list.length ? list[Math.floor(this._rnd() * Math.min(list.length, 9))] : null;
    const a = this._rnd() * 6.2832, r = p ? 700 : 3000 + 9000 * this._rnd();
    s.x = (p ? p.x : c.x) + Math.cos(a) * r; s.z = (p ? p.z : c.z) + Math.sin(a) * r; s.y = this.low + 700 + 900 * this._rnd();
    let dx = near(s.x - c.x), dz = near(s.z - c.z), d = Math.hypot(dx, dz) || 1;
    if (d < 2000) { dx *= 2000 / d; dz *= 2000 / d; s.x = c.x + dx; s.z = c.z + dz; d = 2000; }
    s.distance = Math.round(Math.hypot(d, s.y - c.y)); s.bolt = this._rnd() < 0.5;
    this.born = time; this.next = time + 4.5 + 7 * this._rnd();
    if (s.bolt) this._draw(Math.max(this.heightAt?.(s.x, s.z) ?? 0, 0));
    const delay = s.distance / SOUND;
    let l = this.late[0]; for (const x of this.late) if (x.at < 0) { l = x; break; }
    l.at = time + delay; l.distance = s.distance;
    this.tell?.({ distance: s.distance, delay, x: s.x, y: s.y, z: s.z, bolt: s.bolt });
  }

  // A stroke that finds something in the sky (missions: the Nightwharf, src/mission-struck.js): out of the nearest cloud that stands higher, onto the top of it, by
  // whatever crooked way. False when there is no storm.
  strikeOn(x, y, z) {
    if (!this.on || this.last < 0) return false; const c = this.was, s = this.strike, W = this.world, time = this.last; let ox = 420, oy = y + 1500, oz = -300;
    find: for (const r of [420, 750, 1150, 1700]) for (let i = 0; i < 10; i++) for (const up of [1700, 1200, 800]) { const a = i * 0.628 + r; if ((W.cloudAt?.(x + Math.cos(a) * r, y + up, z + Math.sin(a) * r) ?? 0) > 0.2) { ox = Math.cos(a) * r; oz = Math.sin(a) * r; oy = y + up; break find; } }
    s.x = x + ox * 0.5; s.z = z + oz * 0.5; s.y = (y + oy) / 2; s.distance = Math.round(Math.hypot(near(x - c.x), y - c.y, near(z - c.z))); s.bolt = true; this.born = time; this.next = time + 7 + 5 * this._rnd();
    let n = 0; const mx = ox * 0.5, mz = oz * 0.5, long = Math.hypot(ox, oy - y, oz), put = (ax, ay, az, bx, by, bz, w) => { if (n < BOLT) { this.a.setXYZ(n, ax - mx, ay, az - mz); this.b.setXYZ(n, bx - mx, by, bz - mz); this.w.setX(n, 10 + w); n++; } };
    // (it wanders: each piece goes on a little from where the last had strayed to, and is drawn home toward the end)
    const run = (px, py, pz, tx, ty, tz, pieces, wide, thin, forks) => { const fx = px, fy = py, fz = pz, j = long / pieces * (forks ? 0.75 : 0.42); let wx = 0, wy = 0, wz = 0; for (let i = 1; i <= pieces; i++) { const t = i / pieces, home = i === pieces ? 0 : 1; wx = (wx * 0.8 + (this._rnd() - 0.5) * 2 * j) * home; wy = (wy * 0.8 + (this._rnd() - 0.5) * 0.8 * j) * home; wz = (wz * 0.8 + (this._rnd() - 0.5) * 2 * j) * home;
      const nx = fx + (tx - fx) * t + wx, ny = fy + (ty - fy) * t + wy, nz = fz + (tz - fz) * t + wz; put(px, py, pz, nx, ny, nz, wide * (1 - thin * t)); px = nx; py = ny; pz = nz; if (forks && (i === 8 || i === 16)) run(px, py, pz, px + (this._rnd() - 0.5) * long * 0.6, py - long * 0.3, pz + (this._rnd() - 0.5) * long * 0.6, 9, 0.42, 0.8, false); } };
    run(ox, oy, oz, 0, y, 0, 28, 0.95, 0, true); for (; n < BOLT; n++) { this.a.setXYZ(n, 0, 0, 0); this.b.setXYZ(n, 0, 0, 0); this.w.setX(n, 0); }
    this.a.needsUpdate = this.b.needsUpdate = this.w.needsUpdate = true; let l = this.late[0]; for (const q of this.late) if (q.at < 0) { l = q; break; } l.at = time + s.distance / SOUND; l.distance = s.distance;
    this.tell?.({ distance: s.distance, delay: s.distance / SOUND, x, y, z, bolt: true }); return true;
  }

  // A new shape for the bolt: down from inside the cloud to the ground. It wanders at every scale (a drift that is kept up for a while, and a jag at each piece), and
  // throws out branches on the way, most of them high up, each thinner than what it left and giving out in the air; some fork once more.
  _draw(ground) {
    let n = 0;
    const R = () => this._rnd() - 0.5, put = (x, y, z, nx, ny, nz, w) => { this.a.setXYZ(n, x, y, z); this.b.setXYZ(n, nx, ny, nz); this.w.setX(n, w); n++; };
    const run = (x, y, z, drop, pieces, wide, thin, ax, az, room) => {
      let vx = 0, vz = 0;
      for (let i = 0; i < pieces && n < BOLT; i++) {
        vx = vx * 0.84 + R() * 0.62; vz = vz * 0.84 + R() * 0.62; const d = drop * (0.6 + 0.8 * this._rnd()), nx = x + (vx + ax + R() * 1.15) * d, nz = z + (vz + az + R() * 1.15) * d, ny = i === pieces - 1 && room > 1 ? ground : Math.max(y - d, ground);
        put(x, y, z, nx, ny, nz, wide * (1 - thin * i / pieces)); x = nx; y = ny; z = nz;
        if (room > 1 ? i > 2 && i < 33 && this._rnd() < 0.27 && n < BOLT - (STEM - i) - 12 : room > 0 && i === 3 && this._rnd() < 0.6 && n < BOLT - 5) {
          const a = this._rnd() * 6.2832, k = 0.6 + 0.9 * this._rnd(); run(x, y, z, drop * 0.8, room > 1 ? 6 + Math.floor(4 * this._rnd()) : 4, wide * (room > 1 ? 0.42 : 0.6), 0.75, Math.cos(a) * k, Math.sin(a) * k, room - 1);
        }
      }
    };
    run(0, this.low + 180, 0, (this.low + 180 - ground) / STEM, STEM, 1, 0, 0, 0, 2);
    for (; n < BOLT; n++) { this.a.setXYZ(n, 0, 0, 0); this.b.setXYZ(n, 0, 0, 0); this.w.setX(n, 0); }
    this.a.needsUpdate = this.b.needsUpdate = this.w.needsUpdate = true;
  }
}
