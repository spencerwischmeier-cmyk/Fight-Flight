// GLSL for the sky, sea, clouds and the final image.
import { AIR_GLSL } from './air.js';
import { FOAM_GLSL } from './foam.js';
import { MOMENT_SEA, MOMENT_CLOUD } from './moment.js';      // (fires and lightning, on the sea and in the clouds)
export const HEAVE = 60;      // metres: a fair sky's clouds hang on levels up to 5.6 times this apart (heave() in CLOUDS_FRAG, World.heave)

export const COMMON = /* glsl */`
precision highp float;
precision highp sampler2D;
precision highp sampler3D;
const float PI = 3.14159265359;
#define saturate(x) clamp(x, 0.0, 1.0)

uniform sampler2D uSkyLut;
uniform vec3 uSunDir;
uniform vec2 uSunAz;
uniform vec3 uCamPos, uCamRight, uCamUp, uCamFwd;

// Sky colour in a direction, from the table built in atmosphere.js.
vec3 skyLut(vec3 d) {
  float e = asin(clamp(d.y, 0.0, 1.0));
  float v = sqrt(e * 0.63661977);
  float u = acos(clamp(dot(d.xz, uSunAz) * inversesqrt(max(dot(d.xz, d.xz), 1e-10)), -1.0, 1.0)) * 0.31830989;
  return texture(uSkyLut, vec2(u * (127.0 / 128.0) + 0.5 / 128.0, v * (63.0 / 64.0) + 0.5 / 64.0)).rgb;
}
// (the same for who has its two numbers already: how high, and the cosine of the way round from the sun)
vec3 skyAt(float up, float round) { return texture(uSkyLut, vec2(acos(clamp(round, -1.0, 1.0)) * (0.31830989 * 127.0 / 128.0) + 0.5 / 128.0, sqrt(asin(clamp(up, 0.0, 1.0)) * 0.63661977) * (63.0 / 64.0) + 0.5 / 64.0)).rgb; }
vec3 hazeColor(vec3 rd) {
  return skyLut(normalize(vec3(rd.x, 0.0, rd.z) + vec3(0.0, 0.004, 0.0)));
}
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
float hgPhase(float mu, float g) {
  float g2 = g * g, k = inversesqrt(max(1.0 + g2 - 2.0 * g * mu, 1e-4));      // (k * k * k: a root for a power and a division)
  return (1.0 - g2) * (0.25 / PI) * (k * k * k);
}
float remap(float x, float a, float b, float c, float d) { return c + (x - a) / (b - a) * (d - c); }
vec3 viewRay(vec2 uv) {
  vec2 n = uv * 2.0 - 1.0;
  return normalize(uCamFwd + n.x * uCamRight + n.y * uCamUp);
}
`;

// Shared by the cloud pass and by anything that needs to know how thick the air is at a point.
export const CLOUD_FIELD = /* glsl */`
uniform sampler3D uShape, uDetail;
uniform sampler2D uWeather;
uniform vec3 uWind;
// what a sky does to the clouds besides choosing where they are (sky.js, world.setClouds). All zeros is dusk, the
// sky this was tuned under: x lifts the whole layer (metres), y thins or thickens it (-0.5 is half as dense),
// z fills the gaps in a covered column (an overcast deck; w is how deep its ragged underside is; no more than 2,000 m up, so a tower keeps its lumps)
uniform vec4 uCloudLook;
#ifndef LOOK
#define LOOK uCloudLook
#endif
uniform vec3 uDrift;          // how far the wind has carried the weather map, in metres (the drift of a sky in sky.js; 0 under dusk); z: see lumps()
uniform vec4 uCloudSea;       // a sea of cloud in the valleys of a country: its foot, its top, how much it dims what lies under it, 1 if there is one (areas/cloud-sea.js)
// (the big noise is a lattice of cells, square to the world. A heap cuts through many layers of it and shows nothing of that; a sea two hundred metres thick is one level slice, and lay there like a tiled floor. So under it the
// noise is turned aslant, about no axis: a level cut through it meets no row twice. World.cloudAt turns it alike. Round 37: and under the mist on the sea, which from above was knitted)
const mat3 ASLANT = mat3(0.5850, 0.7351, -0.3426, -0.4110, 0.6330, 0.6561, 0.6991, -0.2430, 0.6725);
vec3 aslant(vec3 p) { if (uCloudSea.w < 0.5 && LOOK.x > -1000.0) return p; vec3 q = ASLANT * p; return q + 250.0 * sin(q.yzx * 0.0019 + vec3(0.0, 1.7, 3.1)) + 60.0 * sin(q.zxy * 0.0071 + vec3(2.2, 0.4, 5.0)); }      // (and pulled about: a turned lattice is still a lattice to who looks down on ten miles of it)

const float CLOUD_BASE = 1400.0;
const float CLOUD_THICK = 5000.0;
const float INV_THICK = 0.0002;
const float INV_WORLD = 1.0 / 65536.0;
const float SHAPE_SCALE = 12.0 / 65536.0;
const float DETAIL_SCALE = 184.0 / 65536.0;
const float SIGMA = 0.05;            // how quickly cloud blocks light, per metre at full density
const float SOFT_K = 0.06;           // how much of the noise's swing is lost for each halving of its detail

// how far a covered column is filled in at this height: not in a tower's upper part, and (w) not right at the bottom, so a
// storm's deck hangs in lumps instead of ending in a ruled line
float fillAt(float h) { return LOOK.z * (1.0 - smoothstep(0.24, 0.42, h)) * (LOOK.w > 0.0 ? smoothstep(0.0, LOOK.w, h) : 1.0); }
// (a cover so thin that no heap ever stands in it is open sky; a filled deck or torn cloud may be there with less)
#define BARE (uDrift.z > 0.84 && LOOK.z < 0.31 ? 0.035 : 0.004)
// (a byte for the top of a cloud is steps of twenty metres: nothing in a heap, but on a level sea by a low sun every point of the map was a tile. There its third number, the way to the nearest cloud, has nothing to say inside of cloud, and carries the rest of the height: finely() in sky-clouds.js)
uniform vec4 uTear[6]; uniform float uTears;          // (holes torn in the fog of act 7: x, z, how wide, how far open; uTears: whether there are any. src/areas/city-air.js)
float torn7(vec2 p) { float k = 1.0, rag = 0.075 * (sin(p.x * 0.0290 + 1.3 * sin(p.y * 0.0170)) + sin(p.y * 0.0370 - 1.1 * sin(p.x * 0.0230) + 1.7));          // (its rim is ragged, and the fog lies down toward it: with a round, sheer one it was a slab with a hole cut in it)
  for (int i = 0; i < 6; i++) { vec4 q = uTear[i]; k *= 1.0 - q.w * (1.0 - smoothstep(0.50 * q.z, q.z, distance(p, q.xy) + rag * q.z)); } return k; }
vec4 weatherAt(vec2 xz) { vec4 w = textureLod(uWeather, (xz - uDrift.xy) * INV_WORLD, 0.0); if (uCloudSea.w > 0.5 && w.r > 0.004) w.g += w.b * 0.00392157; if (uTears > 0.5) { float k = torn7(xz); w.r *= k; w.g *= 0.30 + 0.70 * k; } return w; }
// The wind is stronger higher up, so every cloud leans down it, a third as far as it is tall: one side overhangs, the other lies back. (The map only knows
// heights, and drew tents. A slice at one height is the map, moved: how far it is to the nearest cloud stays true. World.cloudAt leans them too)
const vec2 LEAN = vec2(0.295, 0.123);
vec2 leant(vec3 p, float t) {          // (t: how far off. Its small sway, 24 m to either side, is hardly a point of the clouds' picture from six kilometres on)
  float up = max(p.y - CLOUD_BASE - LOOK.x, 0.0); vec2 q = p.xz - LEAN * up, sway = sin(q.yx * 0.0046019 + up * vec2(0.0050, -0.0043));
  if (t < 6000.0) sway += 0.25 * sin(q * 0.0111215 + up * vec2(-0.0121, 0.0133) + 1.7);
  // (round 39: and a deck from its very foot, with a shorter wave besides: there the map lay bare, 128 m to a point, and one flew past ruled edges and square lumps)
  if (LOOK.w > 0.0) return q + 45.0 * sway + 20.0 * sin(q.yx * 0.0263 + vec2(1.1, 2.7) + 0.8 * sin(q * 0.0107));
  return q + min(up * 0.35, 95.0) * sway;
}
vec2 leant(vec3 p) { return leant(p, 0.0); }

// How deep inside a cloud a point is (x; under 0 is clear air) and what x is counted in (y), from the noise n and the map w. Two kinds, mixed by uDrift.z (billow in
// sky.js). At 0 the noise alone decides, torn and stringy. At 1 a heap: the map gives its outline, a dome over a flat base, and the noise only
// bites into that, a little at the foot and more and more on the way up, in round bites whose sizes go with the size of the heap: a cauliflower.
#define DECK (LOOK.w > 0.02)      // (a layer from horizon to horizon: it lies in broad rolls and cells a kilometre across, with little on them. With a heap's fine knobs all over it, it was a floor of crumbs: round 37)
vec2 solid(vec4 n, vec4 w, float h, float hr, float lod) {
  float fill = 0.0, thin = 1.0, x = 0.0, covH = 0.0;
  // (a storm's or an overcast's deck hangs in rolls: where its map thins, a kilometre or two from one to the next, its underside is higher: hollows, and bellies between them)
  float hb = hr, up = 0.0;
  if (LOOK.w > 0.0) {      // (and in udders two or three hundred metres across. Below it: as many metres of clear air as there are up to it, so a ray strides across the hollows; cloudShare counts 160 m to one)
    up = min(LOOK.w * 1.9 * (max(0.95 - w.r, 0.0) + saturate(0.86 - dot(n.gba, vec3(0.45, 0.30, 0.25)))), 0.085); if (h < up) return vec2((h - up) * 31.0, 0.8);
    hb -= up / max(w.g, 0.04);
  } else {      // (a fair cloud's foot is level only on the whole: it curls up toward its rim, and between its lumps lie hollows a hundred metres deep. Dead level it was a ruled line for whoever flew at its height)
    up = min(0.13 * saturate(1.02 - n.g - 0.35 * w.r), 0.3 * w.g); if (h < up) return vec2((h - up) * 31.0, 0.8);
    hb -= up / max(w.g, 0.04);
  }
  if (LOOK.z > 0.0) { fill = fillAt(h - up); if (LOOK.w > 0.0) fill *= smoothstep(0.02, 0.40, w.r); thin = 1.0 - 1.1 * LOOK.z * smoothstep(0.19, 0.36, h); }      // (a storm's towers are heaped, not solid, above their deck)
  if (uDrift.z < 1.0) {      // (a sky all of heaps has nothing of the torn kind)
  covH = w.r * smoothstep(0.0, 0.06, hr) * smoothstep(1.0, 0.3, hr) * thin;
  float torn = (remap(n.r, n.g * 0.625 + n.b * 0.25 + n.a * 0.125 - 1.0, 1.0, 0.0, 1.0) - 0.61) * 2.9;       // (this noise sits in a narrow band; stretch it to 0..1)
  x = min(max(torn, 0.0) + fill * w.r, 1.0) - 1.0 + covH;
  }
  float big = smoothstep(0.08, 0.55, w.g), bump = saturate(0.5 + (dot(n.gba, DECK ? vec3(0.62, 0.26, 0.12) : mix(vec3(0.05, 0.35, 0.60), vec3(0.56, 0.28, 0.16), big + 0.25 * lod)) - 0.65) * (4.2 + 0.25 * lod - 0.6 * big));      // (read coarser, the noise swings less: made up for)
  // (near its rim a heap's foot is bitten as deep as its top: the outline of the map alone was a smooth line, and from below a cloud was cut out of paper)
  float bite = mix(0.76 + 0.44 * saturate(1.455 - 1.82 * w.r), 1.0, smoothstep(0.02, 0.55, hb)) * (1.0 - 1.5 * fill * smoothstep(0.30, 0.72, w.r)); if (LOOK.w > 0.0) bite += 2.0 * LOOK.w * (1.0 - smoothstep(0.0, 0.2, hb));
  // (its base lies level, but not like a table: hollows and udders a hundred metres deep, or from below it was one flat grey)
  // (round 37: and a great one draws in on the way up, here less and there more, by the noise's own great lumps: heads, waists and shoulders. As broad above as below, its map drawn straight up, it was a slab with a sloping roof)
  float side = 1.0 - min(max(w.r - big * hr * (0.86 - 0.80 * n.g), 0.0) * mix(1.5, 1.12, big), 1.0), roof = smoothstep(1.0 - min(0.75, 0.155 / max(w.g, 0.04)), 1.0, hr);
  float heap = max(1.0 - sqrt(side * side + roof * roof), 0.0) * smoothstep(0.0, 0.03 + 0.45 * saturate(0.74 - n.b), hb) * (0.6 + 0.4 * thin) * 1.28 - 0.19 * roof - bite * (1.0 - bump);
  return vec2(mix(x, heap, uDrift.z), mix(covH, mix(1.05, 0.48, big), uDrift.z));
}
// The finishing of an edge: what the fine noise eats off it (dusk's old torn kind 0.3; off a heap most at its growing top, where it makes the hard small
// knobs), and how quickly the cloud is thick behind it.
float eaten(float hr) { return mix(0.30, DECK ? 0.55 : 1.22, uDrift.z); }
float mild1 = 0.0;      // (how far off, 0 at 1,800 m to 1 at 6,500: from there the finest knobs are three or four points wide, and as hard as near by they were a wall of popcorn. Light goes round and through what is that small. Round 37)
float soft1 = 0.0;      // (how close to the eye this look is, 0 to 1: from there a cloud's edge is a fog that thickens over twenty or thirty metres, not a skin)
float firm(float d) { return saturate(d * (1.0 + 5.2 * uDrift.z * (1.0 - 0.72 * soft1))); }
// (the fine noise, knobs outward on top, threads and holes at the foot; read a little to one side by the coarse one, so that it curls instead of tiling)
float fine(vec3 p, vec4 n, float hr, float lod) {
  float hf = saturate((textureLod(uDetail, aslant(p) * DETAIL_SCALE + uWind * 5.0 + (n.bga - 0.6) * 0.35, max(lod - 0.5, 0.0)).r - 0.42) * 2.3);
  return mix(hf, 1.0 - hf, saturate(hr * 6.0));
}

float cloudDensity(vec3 p, vec4 w, float lod, bool detail) {
  float h = (p.y - CLOUD_BASE - LOOK.x) * INV_THICK;
  float hr = h / max(w.g, 0.04);                 // 0 at the base, 1 at the top of this column
  if (h <= 0.0 || hr >= 1.0) return 0.0;
  vec4 n = textureLod(uShape, aslant(p) * SHAPE_SCALE + uWind, lod);
  vec2 x = solid(n, w, h, hr, lod);
  if (x.x <= 0.0) return 0.0;
  float d = min(x.x / x.y, 1.0);
  if (detail) d = remap(d, fine(p, n, hr, lod) * eaten(hr), 1.0, 0.0, 1.0);
  return firm(d) * (0.6 + 0.8 * saturate(hr)) * (1.0 + LOOK.y);
}

// The same cloud, asked about by a ray that strides past it. x is the share of the stretch that is cloud, y how dense
// that share is. Far off a stride is longer than the lumps, and a plain yes or no for one point of it is a lottery: one
// pixel hits a lump, the next misses, and the hits show as a scatter of squares. So the coarser the noise that is read
// (lod), the wider the band (soft) over which the answer slides from none to all: the average of what is being skipped.
// jit (each part -0.5 to 0.5) moves the look-up about inside one cell of the noise; blended over a few pixels and frames
// that rounds off the straight edges between its cells, which showed as a weave on cloud close by.
// In clear air y is below 0: about how many metres of it are ahead, so the ray can stride over the gaps inside a bank.
float beneath1 = 0.0;   // (whether the eye is near or under the clouds' feet, 0 to 1: from above nobody sees them, and torn they let a ray go further. Round 39)
float dense1 = 0.0;     // (...and behind that edge it is twice as thick, or the knobs of a wall 100 m off drown in one another; not right before the eye, where every look is a throw of the dice)
vec3 cloudShare(vec3 p, vec4 w, float lod, vec3 jit, float near) {
  float h = (p.y - CLOUD_BASE - LOOK.x) * INV_THICK;
  float hr = h / max(w.g, 0.04);
  if (h <= 0.0) return vec3(0.0);
  if (hr >= 1.0) return vec3(0.0, (max(w.g, 0.04) - h) * CLOUD_THICK * 1.1, 0.0);      // (over this column's own top: about as far as down to it)
  vec4 n = textureLod(uShape, aslant(p) * SHAPE_SCALE + uWind + jit * (exp2(lod) / 128.0), lod);
  vec2 at = solid(n, w, h, hr, lod);
  float soft = SOFT_K * max(lod, 0.7 * soft1), x = at.x;
  if (x <= -soft || w.r < 0.002) return vec3(0.0, 160.0 * min(x + soft, 0.0), 0.0);
  float share = soft > 0.001 ? smoothstep(-soft, soft, x) : 1.0;
  float d = min((x < soft ? 0.5 * (x + soft) : x) / at.y, 1.0);      // (rag1: the lowest six hundred metres of a deck are torn and soft: smooth and hard-edged its scraps hung there like ink in water. And the smallest heaps, two to seven hundred metres high, are rags, not white pebbles; and so is the foot of every other: from below they were cut out of paper. Round 39)
  float rag1 = LOOK.w > 0.0 ? 1.0 - smoothstep(0.02, 0.12, h) : uDrift.z * mix(0.60, beneath1 * (1.0 - smoothstep(0.02, 0.10, h)), smoothstep(0.045, 0.14, w.g)); d *= 1.0 - 0.30 * rag1;
  // the knobs and wisps along the edges, for as long as they are big enough to see; further off, their average
  float m = 0.5, far = smoothstep(0.7, 1.7, lod);
  float f2 = 0.0; if (near > 0.01 && (d < 0.7 || soft1 > 0.4)) f2 = near * (0.70 - textureLod(uDetail, aslant(p) * (DETAIL_SCALE * 2.6) + uWind * 9.0 + n.agb * (0.25 * soft1), 0.0).r);
  if (far < 1.0 && d < 0.7 && near > -0.98) m = mix(fine(p, n, hr, lod) + 0.45 * f2, 0.45, far);      // (deeper in than that they change nothing: a read saved)
  if (near < 0.0) m = mix(m, 0.45, -near);      // (right before the eye a stride is as long as a knob: they came out as a spray of dots)
  d = remap(d, m * mix(eaten(hr) + (DECK ? 0.55 * smoothstep(0.30, 0.48, w.g) : 0.0), LOOK.w > 0.0 ? 0.95 : 1.8, rag1) * (1.0 - 0.5 * far) * (1.0 - 0.40 * mild1), 1.0, 0.0, 1.0);
  if (d <= 0.0) return vec3(0.0);
  return vec3(share, firm(d * (1.0 - 0.55 * rag1)) * (1.0 - 0.35 * rag1) * (1.0 + 2.0 * dense1 * d) * (0.6 + 0.8 * saturate(hr)) * (1.0 + LOOK.y), dot(n.gba, mix(vec3(0.0, 0.6, 0.4), vec3(0.46, 0.34, 0.20), DECK ? 1.0 : smoothstep(0.10, 0.40, w.g))) + (0.5 - m) * (0.55 + 0.35 * soft1 - 0.25 * mild1) * (DECK ? 0.45 : 1.0 - 0.45 * smoothstep(0.15, 0.50, w.g)) - (f2 + 0.04) * soft1 * 1.3);
}
`;

export const CLOUDS_FRAG = COMMON + /* glsl */`
vec4 look;                     // the layer this stretch of the ray is in: uCloudLook, or beyond a front uLookB
#define LOOK look
// (a sea of cloud in the valleys of a country is lit and walked through as the mist on the sea is, but high up: areas/cloud-sea.js)
#define MIST (look.x < -1000.0 || uCloudSea.w > 0.5)
` + CLOUD_FIELD + /* glsl */`
// Two layers at once, at two heights (dawn's high sheet giving way to the mist on the sea: World.meetClouds). uCloudLook is the
// one the camera is under; the other begins at an upright plane: uSplit is the way across it (xy), how far off it is along
// that way (z) and the other layer's tallest cloud (w; 0: there is only one layer)
uniform vec4 uLookB, uSplit;
in vec2 vUv;
layout(location = 0) out vec4 fragColor;
layout(location = 1) out vec4 fragDist;     // how far away the cloud in this pixel is
uniform vec3 uSunE;            // sunlight at cloud height
uniform vec3 uAmbTop, uAmbBot;
uniform sampler2D uGrain;      // blue noise, 64 x 64 (sky-grain.js)
uniform float uFrame, uHazeK, uHazeB, uRush, uIn, uWall;      // (uIn: how far the camera itself is inside a cloud, 0 to 1: World._still)      // (uHazeB: the haze at sea level, a metre: World.haze; uHazeK: the older number, not read any more)
` + AIR_GLSL + /* glsl */`
uniform vec3 uShake;           // a view that holds still (World._still): this frame's place inside the pixel (xy) and how much finer the noise is read (z)
uniform float uCeiling;        // the tallest cloud this sky has anywhere, in metres above its lowest: no ray need look higher
uniform vec4 uTownA, uTownB;   // the lights of a town on the cloud over it: x, z, one over how far they reach, how strong (0: none)
uniform vec4 uFlash;           // lightning inside the cloud: where it is, and how bright this instant (0: none)
` + MOMENT_CLOUD + /* glsl */`
const float MAX_DIST = 48000.0;       // (what is further is haze: the fade begins at three quarters of it)
const float FOLD = 0.92;
const float DUSKY = 0.8;             // (how much the lumps of a torn sky, dusk or dawn, show on their shaded side: with none of it a cloud in another's shadow was one flat cut-out)
#define THROUGH (look.z > 0.33 ? 0.45 : 0.24)      // (how much of the sun comes down through a cloud to its foot: a fair day's heaps are grey below, not white)
const float LIGHT_REACH = 20.0;          // how far the near light samples go, in first steps (four of them: 1 + 2.3 + 5.3 + 12.2)
#ifndef LIGHT_HOLD
#define LIGHT_HOLD 0.0         // how many steps inside cloud share one look toward the sun, less one (world.setCost)
#endif

// (j is this pixel's own place in the step; w the map at p, near enough for the first look too; far off, where the steps are
// long anyway, one fewer does; off moves the looks about within one cell of the noise, against a weave on low-lit cloud)
// (what the map says stands at q, whatever hole the noise has there: one lucky look through such a hole lit a patch deep in a tower's dark side)
float atLeast(vec3 q, vec4 w) { float tall = max(w.g, 0.04), h = (q.y - CLOUD_BASE - look.x) / (CLOUD_THICK * tall), roof = min(0.75, 0.155 / tall); return 0.42 * uDrift.z * smoothstep(0.36, 0.78, w.r) * smoothstep(0.0, 0.10, h) * smoothstep(1.0 - 0.60 * roof, 1.0 - 1.30 * roof, h) * (1.0 + look.y); }      // (well inside only: a cloud's skin lies half of its roof below the map's top, and by the map alone the highest heads stood in the shade of air)
float notLess(float d, vec3 q, vec4 w) { return w.r > 0.36 && d < 0.42 * uDrift.z * (1.0 + look.y) ? max(d, atLeast(q, w)) : d; }      // (asked only where it can be the more: its two numbers are atLeast's own)
// (the looks toward the light take the sway of the place they start from, sway1: its sines were a fourteenth of the whole march, and a few hundred metres on they are nearly the same)
vec2 sway1; vec2 leaned(vec3 q) { return q.xz - LEAN * max(q.y - CLOUD_BASE - look.x, 0.0) + sway1; }
float graze1 = 0.0, low1 = 0.0;      // (low1: how low it is, whichever way one looks: from three kilometres on the first look is a coarser one everywhere, or a far wall was strewn with lit crumbs. a low sun from the side: it only grazes the knobs, and read as fine as they are it lit their tips one by one: a bank grown over with orange lichen. Then the first look is a coarser one)
// how far the eye has come up into a deck from under it: 0 all of its light is that of an underside, 1 all of it is the open kind's (asked for where it is used, and not carried along)
#define INTO (look.w > 0.0 ? smoothstep(-120.0, 300.0, uCamPos.y - CLOUD_BASE - look.x) : 0.0)
float slant = 0.0;      // (which way the cloud's side leans here, by how much lower it stands some way toward the light: over 0 it faces it. Known from the same looks. Round 37: a storm's towers had no light side)
float lightDepth(vec3 p, vec4 w, float lod, float scale, float j, vec3 off) {
  float here = w.g; slant = 0.0;
  float od = 0.0, s = 50.0 * scale * (1.0 - 0.55 * soft1), t = 0.0, graze = max(graze1, low1 * smoothstep(1.4, 2.0, scale));
  float r1 = fract(j * 41.0); for (int i = 0; i < LIGHT_STEPS; i++) {      // (r1: where one kind of look gives way to the next it does so by the dice: a line drawn round the sun lay across the grey inside every cloud of the morning. Round 38)
    if (i >= max(LIGHT_STEPS - (scale > 3.2 || graze > 0.2 + 0.6 * r1 ? 2 : 1), 2) || uWall > 0.5 && i > 1) break;      // (a front's wall is thick: two looks, from two kilometres on a longer stride, and an answer kept for three)
    vec3 q = p + off + uSunDir * (t + s * j);
    if (i > 0) { w = weatherAt(leaned(q)); slant = (here - w.g) * 430.0 / (t + s * j); }
    if (w.r > 0.01) od += (i == 0 ? cloudDensity(q, w, lod + 1.2 * graze, scale < 2.6 && graze < 0.1 + 0.4 * r1) : notLess(cloudDensity(q, w, min(lod + 1.0, 2.2), false), q, w)) * s;      // (the first look sees the fine knobs too: they shade one another)
    if (od > 420.0) break;            // (as dark as it gets: what is further on changes nothing)
    t += s; s *= 2.3;
  }
  return od * SIGMA;
}
// ...and two long, soft samples for the shadows of towers further toward the sun, from t metres along that way. These change
// so slowly that a ray asks for them only now and then (j, -0.5 to 0.5: while the view holds still each frame looks at another
// distance, which gives such a shadow the soft edge it has; at one distance the lit and the dark parts met like cut paper)
float lightFar(vec3 p, float t, float j) {
  float od = 0.0;
  vec3 q1 = p + uSunDir * (t + 700.0 * (1.0 + j)), q2 = p + uSunDir * (t + 2800.0 * (1.0 + j));
  vec4 w1 = weatherAt(leaned(q1)), w2 = weatherAt(leaned(q2));
  if (w1.r > 0.01) od += notLess(cloudDensity(q1, w1, 2.6, false), q1, w1) * 1400.0;
  if (w2.r > 0.01) od += notLess(cloudDensity(q2, w2, 2.8, false), q2, w2) * 2400.0;
  od *= SIGMA; return od / (1.0 + od * 0.17);      // (never more than so much: a cloud miles nearer the sun leaves the light that has gone round it. Black to its edge, such a shadow was a dark spot cut out of a far wall)
}

// The way to the sun as the map has it: is there cloud at two places along it, and does it stand as high as the ray is by then?
float aside;      // (how much less cloud there is a little way toward the light than here: a roll's bright flank or its dark one)
float ridge;      // (...and how much lower it stands there: a slope that faces the sun, or one that lies in its own shade)
float lightDown(vec3 p, vec4 w, float j) {
  float od = 110.0, t = 260.0 * j;      // (never quite nothing: a bright line ran round every thin edge)
  for (int i = 0; i < 2; i++) {
    vec3 q = p + uSunDir * t; vec4 m = weatherAt(leaned(q));
    od += m.r * smoothstep(-0.004, 0.05, m.g - (q.y - CLOUD_BASE - look.x) / CLOUD_THICK) * (i == 0 ? 500.0 : 1500.0); if (i == 0) { aside = w.r - m.r; ridge = w.g - m.g; } if (look.w > 0.0) { od = od * 4.0 - 330.0; break; } t = 1100.0 * j;
  }
  return od * SIGMA * (MIST ? 1.9 : 0.7) * (1.0 + look.y);
}

// from where to where a ray is inside a layer (a lifted one starts higher up)
vec2 layer(vec3 ro, vec3 rd, float lift, float tall) {
  float low = CLOUD_BASE + lift, top = min(CLOUD_BASE + CLOUD_THICK, low + tall);
  if (abs(rd.y) < 1e-5) return vec2(0.0, (ro.y > low && ro.y < top) ? MAX_DIST : -1.0);
  float ta = (low - ro.y) / rd.y, tb = (top - ro.y) / rd.y;
  return vec2(max(min(ta, tb), 0.0), min(max(ta, tb), MAX_DIST));
}

// What hangs in the air under a deck, for a camera under it too: rain below the towers, in dark leaning veils that hide the line of the horizon here and there, and
// the sun coming down in shafts through the rifts, light on the haze. Four upright sheets round the camera, each further off, and one look at the map for each: only
// under a sky that has either ('under' in sky.js). (Looks spread evenly along each ray drew level bars, spread unevenly a cloud of grain.) Both are veils: a light with no
// substance left bright outlines where the background sharpens the clouds' rims. Gives the veil's light, how much it leaves of what is behind, and how far off it hangs.
uniform vec2 uUnder;
vec4 under(vec3 ro, vec3 rd, float low, float mu, float jitter, inout float off) {
  float T = 1.0, sum = 0.0, light = 0.0, flat1 = 1.0 / max(length(rd.xz), 0.05), shine = uUnder.y * (0.35 + 5.0 * hgPhase(mu, 0.6)), out1 = uUnder.x > 0.0 ? 2600.0 : 1500.0;
  off = 0.0;
  for (int i = 0; i < 4; i++) {
    float t = out1 * flat1 + 260.0 * (jitter - 0.5), a = 0.0, c = 1.0; out1 *= 2.2;
    vec3 p = ro + rd * t; float up = low - p.y, here = smoothstep(-30.0, uUnder.x > 0.0 ? mix(650.0, 460.0, smoothstep(2500.0, 12000.0, t)) : 120.0, p.y) * (uUnder.x > 0.0 ? smoothstep(-60.0 - 0.016 * t, mix(420.0, 30.0, smoothstep(2500.0, 12000.0, t)), up) : smoothstep(-60.0, 100.0, up));      // (rain comes out of the deck itself: far off it hangs before the deck's last miles, and hides the line it would end in)
    if (here <= 0.0) continue;
    if (uUnder.x > 0.0) {                                                                    // (the wind leans it as it falls; looked for a little to either side, so that its edges are soft)
      a = uUnder.x * here * mix(0.5, 1.0, smoothstep(2000.0, 8000.0, t)) * (0.16 + 0.60 * smoothstep(0.10, 0.46, weatherAt(p.xz + vec2(0.45, 0.20) * up + vec2(-rd.z, rd.x) * (t * 0.10 * (fract(jitter + 0.7549 * float(i)) - 0.5))).g)); c = mix(0.36, 0.86, 1.0 - exp(-t / 15000.0));
    } else {
      float lit = 1.0 - smoothstep(0.02, 0.62, weatherAt(p.xz + uSunDir.xz * (up / uSunDir.y) + vec2(-rd.z, rd.x) * (t * 0.07 * (fract(jitter + 0.7549 * float(i)) - 0.5))).r);
      a = 1.0 - exp(-shine * here * lit * lit * 0.42); c = 1.22;
    }
    float g = T * a; T *= 1.0 - a; sum += g; off += g * t; light += g * c;
  }
  off = sum > 1e-4 ? off / sum : 40000.0;
  return vec4(sum > 1e-4 ? hazeColor(rd) * light : vec3(0.0), T);
}

// Toward a low sun a cloud throws its shadow into the haze before it: dark rays that spread from the sun, and light between them. Three looks at the last
// finished picture of the clouds, on the way from here to the sun: how much of that way is open. (The sky's own colour, a little darker or brighter: where nothing is in the way it changes next to nothing.)
uniform sampler2D uLast;
uniform float uShaft;
vec4 shaft(vec3 rd, float mu, float jitter) {
  float f = dot(uSunDir, uCamFwd), k = uShaft * smoothstep(0.25, 0.60, f) * smoothstep(0.50, 0.95, mu) * smoothstep(-0.015, 0.04, rd.y);
  if (k < 0.004) return vec4(0.0, 0.0, 0.0, 1.0);
  vec2 way = vec2(dot(uSunDir, uCamRight) / dot(uCamRight, uCamRight), dot(uSunDir, uCamUp) / dot(uCamUp, uCamUp)) / f * 0.5 + 0.5 - vUv;
  float open = 0.0; for (int i = 0; i < 3; i++) open += textureLod(uLast, vUv + way * (float(i) + 0.15 + 0.7 * jitter) * 0.31, 0.0).a;
  return vec4(skyLut(rd) * (k * 0.52 * mix(0.24, 1.16, smoothstep(0.05, 0.95, open / 3.0))), 1.0 - k * 0.52);
}

// What stays the same all along a ray in one layer, worked out once and not at every look (bare: a clear column; pace: the mist's longer strides; how its lumps, folds and foot take the light)
float bare, pace, lumps, foot1, under1; vec2 thru;
// (One sky's clouds do not all stand on one level: by up to 330 m, over two to nine kilometres, one lot hangs higher than the next (round 26: the short wave, 2.2 km: under one great cloud its foot was still a ruled line). On one level all their feet, seen from about that height, were one ruled line
// across the picture. A deck has rolls of its own and lies level; heave() in world.js says the same to whoever asks where cloud is)
const float HEAVE = ${HEAVE.toFixed(1)};
float level1, heave1;
void heave(vec2 q) { q = (q - uDrift.xy) * 9.58738e-5; look.x = level1 + heave1 * (2.8 + sin(dot(q, vec2(7.0, 3.0))) + sin(dot(q, vec2(-4.0, 11.0))) + 0.8 * sin(dot(q, vec2(24.0, -17.0)))); }
void numbers(bool below) {
  level1 = look.x; heave1 = look.w > 0.0 || MIST ? 0.0 : HEAVE;
  bare = BARE; pace = MIST ? (below ? 2.2 : 1.35) : 1.0; lumps = (0.75 + 0.75 * uUnder.x) * max(max(uDrift.z, 1.6 * look.z), DUSKY); foot1 = look.z > 0.33 ? 1.0 : 0.08 + 0.92 * uIn;
  under1 = 0.52 * max(uDrift.z, look.z); thru = vec2(24.0 * (1.0 + look.y), 1.0 + 1.2 * look.z);
}

// One ray through the clouds: their light (rgb), how much of what is behind them is left (a), and how far off they are.
// (round 39: what hangs in the air under them is worked out when this is done, and what is the same for the whole picture is not carried through the march: a chip keeps everything a loop still needs at hand, and has room for so much and no more. One number too many cost a tenth of the pass)
vec4 march(vec3 ro, vec3 rd, vec2 span, vec2 next, float low, float mu, float jitter, inout float dist) {
  float tMin = span.x, tMax = span.y; if (tMax <= tMin) return vec4(0.0, 0.0, 0.0, 1.0); beneath1 = 1.0 - smoothstep(0.0, 500.0, ro.y - low);

  float ph0 = min(mix(hgPhase(mu, -0.25), hgPhase(mu, 0.80), 0.62), 1.5);      // (held back right before the sun: one lucky ray was a spark)
  float ph1 = mix(hgPhase(mu, -0.12), hgPhase(mu, 0.40), 0.62);
  float ph2 = mix(hgPhase(mu, -0.06), hgPhase(mu, 0.20), 0.62);
  float hlen = max(length(rd.xz - LEAN * rd.y), 0.02), toward = smoothstep(0.2, 0.9, mu);        // (toward the sun we see the clouds' dark sides: less of the light that has wandered through)
  // (LIGHT: a mist on the sea, seen toward a low sun, was a white floor: all of it glowed alike. Each lump keeps more of its light
  // from what is behind it, so the sides toward us are in shade and only their rims burn)
  float sunward = MIST ? smoothstep(0.35, 0.95, mu) : 0.0;

  // (a low sun is seen through more air from the foot of a tower than from its top: gold above, red below)
  float lowSun = 1.0 - smoothstep(0.05, 0.24, uSunDir.y); low1 = lowSun; graze1 = lowSun * smoothstep(-0.75, -0.25, mu); 

  vec3 near1 = uSunE * 0.026 + mix(uAmbTop, vec3(dot(uAmbTop, vec3(0.3, 0.5, 0.2))), 0.55) * 2.1;      // (the mist round the camera, and what a low sun lends a cloud's foot: below)
  vec3 S = vec3(0.0);
  float T = 1.0, lit1 = 0.0, wsum = 0.0, dsum = 0.0, fsum = 0.0, first = -1.0;
  float t = tMin;
  float dt = clamp(t * STEP_K, STEP_MIN, STEP_MAX);
  // Two ways to go (on): in clear air a ray strides and looks where it lands; in cloud it goes stretch by stretch, looking at an uneven place inside each, and a
  // stretch counts for no more than the part of it that lies in the layer. So all rays through a thin bank cross as much of it as they should, whatever
  // place they began at: with the whole march shifted by one uneven bit, thin mist was a wood of little fir trees until many frames had been blended.
  // (and in the mist on the sea, from its top down, a few rays more with every metre: in there all is grey and the finer looks found nothing: 65 reads a pixel. And high sunlight on far cloud)
  bool below = look.z > 0.33 && uWall < 0.5 && ro.y < low + (MIST ? uCeiling * (0.15 + 0.65 * jitter) : look.w > 0.0 ? 300.0 : 0.0);      // (round 39: a deck has both kinds of light for some four hundred metres round its foot, the one giving way to the other: INTO. All at once the whole sky went from pale to dark between two frames, every time he climbed through it; by the dice, as in the mist, it was knitted)
  float plain = 7000.0 + 5000.0 * jitter + (uSunDir.y > 0.3 ? 0.0 : 6e4 * (1.0 - smoothstep(low + uCeiling - 400.0, low + uCeiling + 1200.0, ro.y)));      // (by a low sun only from above their tops: there the map's own heights, one slope lit and the next in shade, say more than looks through noise too coarse to see)
 
  bool deck = look.z > 0.33 && !MIST; float base1 = look.w <= 0.0 && !MIST ? 2.6 * (1.0 - smoothstep(600.0, 2600.0, ro.y - low)) : 0.0;      // (the day's haze lies under the clouds and as high as their feet: miles off those fade into it. Dark to the last, they ended over the bright horizon in a line cut with a knife)
  float murk = uHazeK * (1.0 + 1.8 * uUnder.x * smoothstep(300.0, -120.0, ro.y - low)) * (deck ? 1.0 - 0.5 * smoothstep(1200.0, 3200.0, ro.y - low) : 1.0 - 0.58 * smoothstep(1000.0, 5500.0, ro.y - low));      // (and from high up one looks down through clean air: with the haze of the sea's level before them the clouds far below were flat scraps of one colour)
       // (the air under a storm is full of rain: its far deck goes pale into it a few miles off, instead of standing dark to a ruled line)
  float per1 = 1.0 / hlen, down1 = 1.0 / max(-rd.y, 1e-4), begin1 = 0.35 + jitter, dim1 = (1.0 + 1.5 * sunward) * (MIST && !below ? 1.8 : 1.0), fold1 = FOLD * max(uDrift.z, 0.4), rim1 = uDrift.z * (1.0 - 0.25 * toward), lump0 = 0.50 - 0.06 * uDrift.z;
  float back1 = 0.017 * uDrift.z * smoothstep(0.35, -0.35, mu); ph0 *= 1.0 + 0.25 * lowSun; ph1 *= (0.40 + 0.22 * toward) * (1.0 - 0.10 * lowSun); ph2 *= 0.60 - 0.17 * lowSun; float far2 = 0.085 + 0.06 * toward; numbers(below);
  float on = 0.0; t += rd.y < 0.0 || tMin <= 0.0 ? 0.0 : dt * jitter * 0.5;
  float grow = 1.0, od = -1.0, held = 0.0, seek = 0.0, back = 0.0, odFar = 0.0, farT = -1.0, open = -1.0;
  for (int i = 0; i < STEPS; i++) {
    if (t >= tMax || T < 0.055) {
      if (T < 0.055 || next.y <= next.x) break;
      t = next.x + clamp(next.x * STEP_K, STEP_MIN, STEP_MAX) * jitter; tMax = next.y; next.y = -1.0; look = uLookB; low = CLOUD_BASE + look.x; numbers(below);
      grow = 1.0; od = farT = -1.0; held = seek = back = on = 0.0;
      continue;
    }
    mild1 = smoothstep(1800.0, 6500.0, t); soft1 = dense1 = 0.0; if (t < 340.0) { soft1 = 1.0 - smoothstep(60.0, 340.0, t); dense1 = soft1 * smoothstep(25.0, 130.0, t); }
    dt = clamp(t * STEP_K, STEP_MIN * (1.0 - 0.50 * soft1), STEP_MAX) * (1.0 + float(i) * 0.0166667) * (2.0 - T) * pace; float far4 = uWall * step(2200.0, t); dt *= 1.0 + 0.45 * far4;     // (strides lengthen as the steps are used up: with even ones they ran out in the middle of a bank, which looked cut off)
    float turn = fract(jitter + 0.75487767 * float(i)), len = min(dt, tMax - t);        // (a fresh, evenly spread number for each step of each pixel)
    vec3 p = ro + rd * (t + on * len * turn);
    if (heave1 > 0.0 && on < 0.5 && (i & 1) == 0) { heave(p.xz); low = CLOUD_BASE + look.x; }      // (not again inside one cloud)
    vec2 lean1 = leant(p, t); vec4 w = weatherAt(lean1);
    float h = (p.y - low) * INV_THICK;
    bool over = h > w.a + 0.012, short1 = h < 0.0;            // above every top nearby; under the level this lot hangs on
    if (w.r < bare || over || short1) {
      // a clear column: jump to the nearest cloud (and keep each pixel's own phase). Above the tops: as far as they are known, or
      // down to them. Where both are true, the longer of the two
      // (further off a stride goes a little past where the map is sure, and one that lands in cloud is halved back to its edge as any other is)
      float sure = 0.0, s = 0.0;
      if (w.r < bare) { sure = max(0.0, (w.b * 15200.0 - 180.0) * per1); s = sure + max(dt, min(30.0 + 0.06 * t, 170.0)) * begin1; if (t > 2500.0) s += sure * 0.8 * turn * smoothstep(2500.0, 9000.0, t); }
      // (the map knows the tops for 900 m around. Far off, where a tower is a speck in the haze, a longer stride takes the chance: most of what a level ray read was this)
      if (over) { float free = 900.0 * per1; if (t > 9000.0) free *= 1.0 + 1.1 * smoothstep(9000.0, 30000.0, t); if (rd.y < 0.0) free = min(free, (h - w.a) * CLOUD_THICK * down1); s = max(s, free + dt * jitter); }
      if (short1) s = rd.y > -0.12 ? max(s, dt * jitter - h * CLOUD_THICK / (rd.y + 0.12)) : 1e6;      // (up to it, and no level sinks by more than an eighth on the way: small steps through the air down here cost half as much again as the whole sky)
      t += on * len * turn + s; seek = max(dt, s - sure); back = on = 0.0;
      continue;
    }
    float coarse = 2.2; if (t > 14000.0) coarse += smoothstep(14000.0, 26000.0, t); float lod = clamp(log2(dt * 0.0125) - uShake.z - 0.75 * T, 0.0, coarse);      // (the farthest coarser still: round shapes in the haze, where finer ones stood like a wood)
    float knobs = 0.0; if (t < 1900.0) {
      if (T < 0.3 && t < 420.0) knobs = -1.0; else if (t < 90.0) knobs = smoothstep(25.0, 90.0, t) - 1.0;
      else if (T > 0.45 && STEP_K < 0.03 && !MIST) { knobs = 1.0 - smoothstep(500.0, 1900.0, t); if (t < 170.0) knobs *= smoothstep(90.0, 170.0, t); }
    }
    vec3 jit = fract(turn + vec3(0.0, 0.3247, 0.7549)) - 0.5, sd = cloudShare(p, w, lod, jit * 0.6, knobs);
    float d = sd.y;
    if (sd.x * d > 0.0005) {
      // the stride that found this cloud was longer than a step inside it: halve back to where the cloud begins. Without
      // this the first look inside came at any depth up to a whole stride, and equal depths drew rings on the lit tops,
      // which read as curls of wool
      if (seek > dt * 0.45 && T > 0.5 && t < 30000.0) { seek *= 0.5; t -= seek; back = 1.0; continue; }
      if (t > MAX_DIST * 0.75) sd.x *= 1.0 - smoothstep(MAX_DIST * 0.75, MAX_DIST, t);
      // (finding out how much light gets here is most of the work: once a cloud hides seven tenths of what is behind it, the last answer is kept and darkened with depth)
      if (od < 0.0 || (held < 0.5 && T > 0.55 + 0.27 * far4)) {
        float scale = 1.0 + t * 0.0002; sway1 = lean1 - p.xz + LEAN * max(p.y - low, 0.0);
        // (from under a deck: what light there is has come down through it, and the map alone knows how much of it lies that way. Two looks at the map in place of ten and more at map and noise)
        float up1 = below ? INTO : 1.0, down2 = 0.0; if (t > plain) up1 = min(up1, 0.0);
        if (up1 < 1.0) { down2 = lightDown(p, w, 0.88 + 0.24 * turn) * (1.35 - 0.7 * sd.z); if (up1 <= 0.0) odFar = 0.0; held = LIGHT_HOLD; if (!below) down2 *= clamp(1.0 - 9.0 * ridge - 0.8 * aside, 0.25, 2.2); }
        if (up1 > 0.0) {
          od = lightDepth(p, w, lod, scale, 0.42 + 0.16 * turn + 0.35 * uShake.z * (turn - 0.5), jit * 6.0); held = max(max(LIGHT_HOLD, 2.0 * far4), floor(2.4 * soft1 + 2.0 * (soft1 - dense1)));      // (close by the strides are short, so an answer serves three of them; right before the eye, where the light is one grey, four)
          if (t > farT && od < 21.0 && uWall * t < 6000.0) { odFar = lightFar(p, 50.0 * scale * LIGHT_REACH, (turn - 0.5) * max(uShake.z * 0.75, 0.8 * smoothstep(3000.0, 8000.0, t))); farT = t + 400.0 * scale; if (open < 0.0) open = 0.2 + 0.8 * exp(-0.2 * odFar); }
          od = mix(down2, od + odFar, up1);
        } else od = down2;
      } else { od += d * SIGMA * len * 0.4; held -= 1.0; }
      float dim = od * dim1, deep = exp(-dim * 0.30), sun = ph0 * (1.0 - 0.65 * mild1 * toward) * exp(-dim * (1.0 - 0.55 * mild1)) + ph1 * deep + ph2 * exp(-dim * far2), hr = saturate(h / max(w.g, 0.04)), hs = smoothstep(0.02, 0.30, hr);
      float mass = saturate(w.g * 2.5 - 0.55);      // (a great cloud's face is one broad thing: shallower folds than a small heap has, and light thrown back into them from all that is lit across from them)
      sun *= 1.0 - (fold1 * (1.0 - 0.05 * lod) * (1.0 - (0.10 + 0.32 * uWall) * uDrift.z * mass) + 0.42 * sunward) * (1.0 - smoothstep(0.52 + 0.03 * low1, 0.94 + 0.05 * low1 - 0.04 * sunward + 0.08 * soft1, sd.z));      // (the folds between billows get less of the sun and keep the sky's blue)
      // (a cloud's thin outer hundred metres have little in them to throw the light about: bright only toward the sun. All alike, every rim was a hard white line)
      sun *= mix(1.0, mix(0.30 + 0.25 * hs, 1.0, smoothstep(0.10, 0.90, w.r)), rim1);
      // skylight, plus the dim glow of sunlight that has bounced its way deep into the cloud
      vec3 amb = mix(uAmbBot, uAmbTop, hr * 0.75 + 0.25) * (1.15 + 0.6 * exp(-d * 2.5)) + uSunE * 0.005;
      amb *= 1.0 + lumps * (smoothstep(lump0, lump0 + 0.42, sd.z) - 0.5) * (1.0 + 1.1 * uDrift.z * smoothstep(0.35, 0.0, hr));      // (its billows show on the shaded side too: left out, that was one flat hollow, and a storm's tower a stump)
      // (a grey deck from above: nothing but the light of the whole sky, so its hollows are dark and its heads pale)
      // (uWall: a front that stands, seen from its clear side: nobody is under it, however low he flies. Lit as a deck's underside is, by the map alone, it was a quilt of pale blots. And a cloud's broad sides take the sun or turn from it, not only its knobs. Round 38)
      if (uWall > 0.5) sun *= clamp(0.95 + 3.2 * slant, 0.30, 1.15);
      float into1 = below ? INTO : 1.0;
      if (deck && into1 > 0.0) { vec3 amb0 = amb; amb *= mix(1.0, 0.60 + 0.72 * exp(-0.20 * dim), 1.0 - mild1) * mix(0.66 - 0.30 * uUnder.x, 1.28 + 0.10 * uUnder.x, smoothstep(0.10, 0.95, hr)) * clamp(1.0 + (4.5 + 4.5 * uUnder.x) * slant, 0.55 - 0.27 * uUnder.x, 2.0 + 0.5 * uUnder.x); amb += uAmbTop * (max(1.2 - 1.5 * hr, 0.0) * (1.0 - 0.6 * mild1) * (1.0 - uUnder.x)); amb = mix(amb0, amb, into1); }      // (and into its rifts the light comes down from the whole sky: their walls were as black as a coal cellar's. Round 39)
      else if (!below) amb *= clamp(1.0 + 1.6 * slant, 0.65, 1.4);
      // (from above, the mist on the sea: its troughs lie in their own blue shade, only the backs of its swells take the low sun)
      if (MIST) amb *= mix(vec3(0.60, 0.72, 0.92), vec3(1.08), smoothstep(0.15, 0.75, h * CLOUD_THICK / uCeiling));
      // a sun at the horizon shines along under a cloud too: its foot takes a little of that glow, in the lumps that hang lowest
      if (lowSun > 0.0 && h < 0.3) amb += uSunE * vec3(0.021, 0.01092, 0.0084) * (lowSun * exp(-h * 16.0) * smoothstep(0.35, 0.9, sd.z));
      // the mist right around the camera is kept brighter than it would really be, so flying inside a cloud is not murky
      if (t < 2800.0) amb += near1 * (exp(t * -0.00285714) * foot1 * (1.0 - 0.6 * sunward));      // (inside one: seen from the clear air close below, a heap's foot was a white slab)
      // and the light that has wandered down through the whole cloud, by how much of it there is overhead (the map knows): a thin one's underside is pale, a tower's dark,
      // and from a rim inward it dims over hundreds of metres. Without this a base was one flat grey with a white line round it
      float through = (1.0 - hr) * (1.0 - hr); if (through > 0.01) { amb += uSunE * (uSunDir.y * 0.055 * THROUGH * (0.45 + 1.0 * smoothstep(lump0, lump0 + 0.42, sd.z)) * through / (thru.y + thru.x * w.g * (1.0 - hr))); amb *= 1.0 - under1 * through * min(w.g * 3.85, 1.0) * saturate(1.67 * w.r - 0.25); }
      // (the underside of a deck: its hollows let the grey light through, the bellies of its rolls are dark, their flanks lit from aside, where the sun is behind it all)
      if (below && look.w > 0.0) amb *= mix(1.0, (mix(0.92, 0.66, uUnder.x) + 1.8 * max(0.95 - w.r, 0.0) * smoothstep(0.05, 0.4, w.r)) * clamp(1.0 + 1.9 * aside, 0.55, 1.6) * (0.72 - 0.17 * uUnder.x + (0.56 + 0.38 * uUnder.x) * smoothstep(0.40, 0.86, sd.z)), 1.0 - into1);
      vec3 L = uSunE * (sun * 1.6 + back1 * mass * hs * (dim / (dim + 1.6)) * (1.0 - 0.10 * odFar)); if (lowSun > 0.0) L *= exp(vec3(-0.12, -1.05, -2.7) * (lowSun * (exp(p.y * -0.000526316) - 0.19))) * (1.0 + 0.22 * lowSun * hs); L += amb;
      if (uCloudSea.w > 0.5 && below) L = mix(L, vec3(dot(L, vec3(0.30, 0.55, 0.15))) * vec3(0.95, 1.0, 1.06), 0.92) * (1.0 + 4.0 * max(-uCloudSea.z - 1.0, 0.0) * smoothstep(uCloudSea.x + 20.0, uCloudSea.x - 260.0, uCamPos.y));      // (from a valley under it a grey lid, whatever colour the morning has above; and as bright as the light that comes out of it: thin. Not for who is in it already: he saw nothing but white)
      if (uTownA.w > 0.0) {                    // (warm from below, strongest at the bottom of the cloud)
        vec2 a = (p.xz - uTownA.xy) * uTownA.z, b = (p.xz - uTownB.xy) * uTownB.z;
        L += vec3(1.0, 0.60, 0.27) * ((uTownA.w * exp(-dot(a, a)) + uTownB.w * exp(-dot(b, b))) * exp(-h * 14.0));
      }
      if (uFlash.w > 0.0) {                    // a stroke lights the cloud round it from inside, and the rest of the bank a little (round 26: less, and closer round it: the whole picture went pale, sky and sea, and one did not see where it was)
        vec3 q = p - uFlash.xyz;
        float r2 = dot(q, q);
        float in1 = 1.0 / (1.0 + r2 * 9.0e-7);
        L += vec3(0.66, 0.78, 1.0) * uFlash.w * (8.0 * in1 * in1 + 0.012) * (0.22 + 0.78 * exp(-d * 2.5)) * (0.60 + 0.75 * smoothstep(0.42, 0.90, sd.z));      // (round 27: by the square of that again. The light reached five kilometres, and every cloud in the picture went the same pale grey: one is lit, and the rest stay dark)
      }
      if (uMoK.x + uMoK.y > 0.0) L += momentCloud(p);
      if (on < 0.5) len *= turn;            // (where a stride ended: the cloud's edge is here or a little behind, so the stretch is short)
      float Tr = 1.0 - sd.x * (1.0 - exp(-d * SIGMA * len));
      float wgt = T * (1.0 - Tr);
      S += wgt * L; wsum += wgt; lit1 += wgt * sqrt(deep); dsum += wgt * t; fsum += wgt * exp(-t * murk * (1.0 + t * 2.27273e-5) * (1.0 + base1 / (1.0 + 900.0 * h * h))); if (first < 0.0) first = t;
      T *= Tr;
      grow = on = 1.0; seek = back = 0.0;
      t += len + 0.01;
    } else if (on > 0.5) {
      t += max(len, -sd.y) + 0.01; on = held = 0.0; seek = dt;
    } else if (back > 0.5) {
      seek *= 0.5; t += seek;
    } else {
      seek = max(dt * grow * (0.65 + 0.7 * turn), -sd.y - dt * 1.5 * turn); t += seek; held = 0.0;       // (never all to the same distance: rays that land in step with each other draw contour lines on the cloud)
      grow = min(grow * 1.4, 2.2);
    }
  }
  T = max(0.0, (T - 0.055) / 0.945);            // the march stops just short of opaque; finish the job
  // (round 39: and what a low sun does not reach is lit by the whole blue sky: gold on the one side, slate and lilac on the other. All the light that wanders through a cloud was as red as the sun, and dusk's were peach all over, modelled in one clay)
  if (lowSun * wsum > 1e-5) S = mix(S, vec3(0.82, 0.93, 1.21) * dot(S, vec3(0.30, 0.59, 0.11)), 0.64 * lowSun * (1.0 - lit1 / wsum));
  dist = wsum > 1e-5 ? dsum / wsum : max(tMax, 20000.0); vec3 low3b = exp(vec3(-0.018, -0.1575, -0.405) * lowSun);
  // inside a cloud there is only the grey a few metres off: let its thick and thin places go by as dark and light, and now and
  // then a thin one show what is behind it (one read of the noise, and only for a ray that begins in cloud)
  float within = first >= 0.0 ? uIn * (1.0 - smoothstep(60.0, 200.0, first)) : 0.0;      // (by where the ray first meets cloud: by the mean of all it met, a far cloud seen out of a near one glowed)
  if (within > 0.0) {
    vec4 n = textureLod(uShape, (ro + rd * 260.0) * SHAPE_SCALE + uWind, 0.0);
    float thin = smoothstep(0.48, 0.90, n.g * 0.35 + n.b * 0.30 + n.a * 0.35), gap = within * 0.45 * smoothstep(0.68, 1.0, thin);
    // (round 38: and what is near by, sixty metres round the eye and a hundred and forty off, in lumps that stand still in the air and are flown through. It was a tunnel of threads drawn toward one point: a star behind the aircraft, the same in every cloud. And as in every
    // cloud it is lighter above than below)
    float lump1 = textureLod(uShape, (ro + rd * 140.0) * (SHAPE_SCALE * 5.0) + uWind * 3.0, 0.0).g;
    S *= mix(1.0, (0.44 + 0.80 * thin) * (0.72 + 0.44 * lump1) * mix(0.80, 1.16, smoothstep(-0.75, 0.85, rd.y)), within) * (1.0 - gap); T = max(T, gap);
    // (in there light has been thrown about so often that it has hardly a colour left: by a low sun all of it was one salmon pink. Grey away from the sun, and what comes from its side is gold)
    if (lowSun > 0.0) S = mix(S, vec3(0.98, 0.97, 1.03) * dot(S, vec3(0.2126, 0.7152, 0.0722)), 0.78 * within * lowSun) * (1.0 - within * lowSun * 0.34 * smoothstep(0.5, -0.6, mu));
    S += uSunE * low3b * (within * (0.010 + 0.05 * thin) * (1.0 + 0.9 * lowSun) * hgPhase(mu, 0.72) * (0.35 + 0.65 * max(open, 0.0)));      // (brighter toward the sun, most where it thins)
  }
  // (the silver lining: a cloud's thin rim before the sun, narrower than a point of this picture and so mostly missed by the steps above)
  if (mu > 0.55) S += uSunE * low3b * (max(open, 0.0) * T * (1.0 - T) * 4.0 * (1.0 - within) * (0.04 + 0.15 * smoothstep(0.80, 1.0, mu)) * smoothstep(0.55, 1.0, mu) * exp(-dist / 11000.0));
  vec3 fog = wsum > 1e-5 ? 1.0 - fsum / wsum * exp(-AIR_BLUE * thinAir(dist, ro.y)) : vec3(0.0);      // (and the blue of the air itself: src/air.js)
  vec3 inAir = skyLut(normalize(vec3(rd.x, max(rd.y, 0.0) * 0.85 + 0.004, rd.z)));
  if (uCloudSea.w > 0.5 && below) inAir = vec3(dot(inAir, vec3(0.30, 0.55, 0.15))) * vec3(0.80, 0.86, 0.93);      // (and the air under it has none of the morning's colour)
  // (round 28: over a storm's deck, where its fights are, the towers stand before the bright gap (gapAt in atmosphere.js) and not in it: they took its light as if it were haze, down to the horizon and not a hair below, a ruled bright line across every
  // tower. There the haze goes over from the horizon's to that of the sky above the gap, slowly, from the deck's far tops to the towers' heads)
  if (uUnder.x > 0.0 && ro.y > low) inAir = mix(inAir, mix(hazeColor(rd), skyLut(normalize(vec3(rd.x, max(rd.y * 0.85, 0.12), rd.z))), smoothstep(-0.16, 0.12, rd.y)), uUnder.x * smoothstep(low, low + 600.0, ro.y));
  S = mix(S, inAir * ((1.0 - T) * (1.0 - 0.45 * toward * smoothstep(0.30, 0.06, uSunDir.y) * exp(-dist / 15000.0))), fog);      // (toward a low sun the air before a cloud lies in the cloud's own shadow: it stands dark, with a burning rim. And the haze is the sky's own colour behind the cloud: with the horizon's, the far ones shone brighter than the sky they stood before)
  return vec4(S, T);
}

void main() {
  vec3 ro = uCamPos, rd = viewRay(vUv + uShake.xy);
  look = uCloudLook;
  vec2 span = layer(ro, rd, look.x, uCeiling + 5.6 * HEAVE), next = vec2(0.0, -1.0);      // (next: the stretch in the other layer, past the plane)
  if (uSplit.w > 0.0) {
    float way = dot(rd.xz, uSplit.xy), edge = abs(way) > 1e-5 ? uSplit.z / way : -1.0;
    if (edge > 0.0) { next = layer(ro, rd, uLookB.x, uSplit.w); next.x = max(next.x, edge); span.y = min(span.y, edge); }
    if (span.y <= span.x) { span = next; next.y = -1.0; look = uLookB; }
  }
  float low = CLOUD_BASE + look.x, dist = 40000.0, mu = dot(rd, uSunDir), jitter = fract(textureLod(uGrain, gl_FragCoord.xy / 64.0, 0.0).r + uFrame * 0.61803399);
  vec4 cl = march(ro, rd, span, next, low, mu, jitter, dist), air = vec4(0.0, 0.0, 0.0, 1.0); float airOff = 40000.0;
  if (uUnder.x + uUnder.y > 0.0 && ro.y < low) air = mix(vec4(0.0, 0.0, 0.0, 1.0), under(ro, rd, low, mu, jitter, airOff), smoothstep(0.0, 180.0, low - ro.y));
  if (uShaft > 0.0) { vec4 s = shaft(rd, mu, jitter); air = vec4(air.rgb + s.rgb * air.a, air.a * s.a); }      // (both at once only while one sky turns into another)
  // (the rays of a low sun lie in miles of air: before a cloud close by, or inside one, there is none of it. Laid over all alike they ended at the horizon in a ruled line across the grey)
  if (uShaft > 0.0 && uUnder.x + uUnder.y <= 0.0) air = mix(vec4(0.0, 0.0, 0.0, 1.0), air, 1.0 - (1.0 - cl.a) * (1.0 - smoothstep(500.0, 7000.0, dist)));
  fragColor = vec4(air.rgb + cl.rgb * air.a, cl.a * air.a);
  fragDist = vec4(mix(dist, airOff, (1.0 - air.a) / max(1.0 - cl.a * air.a, 0.02)), 0.0, 0.0, 1.0);
}
`;

// Each frame's clouds are grainy on purpose. This blends every new frame into the ones before it,
// following the clouds as the camera moves, so the grain averages out into a clean picture.
export const CLOUD_ACCUM_FRAG = /* glsl */`
precision highp float;
precision highp sampler2D;
in vec2 vUv;
out vec4 fragColor;
uniform sampler2D uCurr, uDist, uHist;
uniform vec2 uTexel;
uniform vec3 uCamPos, uCamRight, uCamUp, uCamFwd;
uniform vec3 uPrevPos, uPrevRight, uPrevUp, uPrevFwd;
uniform float uReset, uFresh, uEven, uMisty;   // uFresh: how much of this frame goes into the picture; uEven: how much of that is the neighbours'
#define HIT_K 2.0
#define HIT_W 5.0
#define HIT_A 0.6
uniform vec4 uRays;                    // the new rays' own picture where it is coarser than this one: one over its size (xy), and how far this frame's rays are moved, as a share of the whole picture (zw). x 0: they lie point on point
// The last picture, read between its points along a curve that keeps edges as sharp as they were (Catmull-Rom, five reads). Read in straight lines
// it lost a little at every turn of the camera, frame upon frame, and in flight every cloud was as soft as wool however finely it was drawn.
vec4 remembered(vec2 uv) {
  vec2 at = uv / uTexel - 0.5, f = fract(at), base = floor(at) + 0.5;
  float A = uRays.x > 0.0 ? HIT_A : 0.5; vec2 w0 = f * (-A + f * (2.0 * A - A * f)), w1 = 1.0 + f * f * ((2.0 - A) * f - (3.0 - A)), w2 = f * (A + f * ((3.0 - 2.0 * A) - (2.0 - A) * f)), w3 = f * f * (A * f - A), w12 = w1 + w2;
  vec2 a = (base - 1.0) * uTexel, m = (base + w2 / w12) * uTexel, b = (base + 2.0) * uTexel;
  vec4 s = texture(uHist, m) * (w12.x * w12.y) + texture(uHist, vec2(a.x, m.y)) * (w0.x * w12.y) + texture(uHist, vec2(b.x, m.y)) * (w3.x * w12.y)
         + texture(uHist, vec2(m.x, a.y)) * (w12.x * w0.y) + texture(uHist, vec2(m.x, b.y)) * (w12.x * w3.y);
  s = max(s / (w12.x * w12.y + (w0.x + w3.x) * w12.y + w12.x * (w0.y + w3.y)), 0.0); s.a = min(s.a, 1.0); return s;      // (clearer than clear made light negative at a rim: dark blue dots along it)
}
void main() {
  // (the middle counts four times and its four neighbours twice; the corners paid for the sharper memory below)
  // (round 30: one ray for sixteen points of the picture, and this memory of them one for nine. Each frame's rays fall elsewhere between its points, and count for each point by how near to it they fell:
  // within a dozen frames every point has had rays of its own, and what is kept is as fine as if each had been given one every time)
  vec2 mid1 = vUv, step1 = uTexel; float hit = 1.0;
  if (uRays.x > 0.0) { vec2 g1 = (vUv - uRays.zw) / uRays.xy, n1 = floor(g1) + 0.5, d1 = (g1 - n1) * uRays.xy / uTexel; mid1 = n1 * uRays.xy; step1 = uRays.xy; hit = HIT_K * exp(-HIT_W * dot(d1, d1)); }
  vec4 c = texture(uCurr, mid1), sum = c * 4.0, sq = c * c * 4.0;
  for (int i = 0; i < 4; i++) {
    vec4 t = texture(uCurr, mid1 + (i < 2 ? vec2(float(i) * 2.0 - 1.0, 0.0) : vec2(0.0, float(i) * 2.0 - 5.0)) * step1);
    sum += t * 2.0; sq += t * t * 2.0;
  }
  vec4 avg = sum / 12.0;
  // how much the neighbours disagree sets how far the remembered picture may differ from this frame
  vec4 dev = sqrt(max(sq / 12.0 - avg * avg, 0.0)) * 2.0 + 0.004;
  // where was this bit of cloud on screen last frame?
  vec2 n = vUv * 2.0 - 1.0;
  vec3 rd = normalize(uCamFwd + n.x * uCamRight + n.y * uCamUp);
  // (the nearest of five: along a rim close by, one look meets the cloud and the next goes past it. Each by its own distance was fetched from another place in the last picture, and the rim was sand)
  float off1 = texture(uDist, mid1).r;
  for (int i = 0; i < 4; i++) off1 = min(off1, texture(uDist, mid1 + (vec2(i & 1, i >> 1) * 2.0 - 1.0) * step1).r);
  vec3 v = uCamPos + rd * off1 - uPrevPos;
  float f = dot(v, uPrevFwd);
  vec2 q = vec2(dot(v, uPrevRight) / dot(uPrevRight, uPrevRight), dot(v, uPrevUp) / dot(uPrevUp, uPrevUp)) / max(f, 1e-3) * 0.5 + 0.5;
  float ok = step(1e-3, f) * step(0.0, q.x) * step(q.x, 1.0) * step(0.0, q.y) * step(q.y, 1.0) * (1.0 - uReset);
  // (in a turn the picture comes in at one side: how many frames ago this bit did, by how fast it goes. Until it has been seen a few times each new look counts for more)
  vec2 went = vUv - q, came = mix(1.0 - vUv, vUv, step(0.0, went)) / max(abs(went), 1e-5);
  float young = 1.0 / (min(came.x, came.y) + 1.5), fresh = max(uFresh * hit, young), even = max(uEven, young);
  // (a first look is grainy: it is taken a little softer, over a wider patch, and gives way to finer ones within a tenth of a second)
  float close = 1.0 - smoothstep(100.0, uRays.x > 0.0 ? 760.0 : 360.0, off1), soft = max(max(smoothstep(0.17, 0.5, fresh), close), 1.0 - ok);      // (nor where there is no old picture at all: bursting out of a cloud at five hundred knots it was a sieve of dark squares for a moment. And cloud right before the eye, which has nothing fine in it: seen through its rim, sky and sea were strewn with sand)
  // (round 39: a scrap of mist that comes up a mile ahead is met by some rays and missed by others: where the four beside one agreed by chance the old picture was thrown away for them, and it stood there as confetti. Out to two thousand metres four more are asked whether they agree too. Only of mist, which has nothing fine in it: a heap went soft)
  float near2 = uMisty * (1.0 - smoothstep(900.0, 2300.0, off1));
  if (soft + near2 > 0.0) {
    vec4 wide = vec4(0.0); for (int i = 0; i < 4; i++) wide += texture(uCurr, mid1 + (vec2(i & 1, i >> 1) * 3.0 - 1.5) * step1);
    dev += abs(wide * 0.25 - avg) * (1.6 * near2); avg = mix(avg, avg * 0.45 + wide * 0.1375, max(soft, 0.7 * near2)); even = max(even, max(close, 0.6 * near2));
    // (round 39: and four more, three rays off: a rim that goes by at five hundred knots has no old picture that fits it, and was a spray of sand)
    if (close > 0.0) { wide = vec4(0.0); for (int i = 0; i < 4; i++) wide += texture(uCurr, mid1 + (i < 2 ? vec2(float(i) * 6.4 - 3.2, 1.1 - float(i) * 2.2) : vec2(float(i) * 2.2 - 5.5, float(i) * 6.4 - 16.0)) * step1); avg = mix(avg, avg * 0.44 + wide * 0.14, close); }
  }
  // (pulled in as one: held back each by itself, light and see-through parted company and an old picture left dark lines round the clouds)
  vec4 off = remembered(q) - avg, far = abs(off) / dev;
  vec4 h = avg + off / max(1.0, max(max(far.r, far.g), max(far.b, far.a)));
  fragColor = ok > 0.5 ? mix(h, mix(c, avg, even), fresh) : avg;      // (half of what comes in is already evened out over its neighbours: a lone bright pixel stood out as a grain of salt. Less of it while the view holds still)
}`;

// (the sky and sea: the way the eye looks at each corner, straight across the picture between them, and as far off as there is)
export const BACK_VERT = 'in vec3 position; out vec2 vUv; out vec3 vRay; uniform highp vec3 uCamRight, uCamUp, uCamFwd; void main() { vUv = position.xy * 0.5 + 0.5; vRay = uCamFwd + position.x * uCamRight + position.y * uCamUp; gl_Position = vec4(position.xy, 1.0, 1.0); }';
export const BACKGROUND_FRAG = COMMON + /* glsl */`
in vec2 vUv;
in vec3 vRay;      // (vRay: the way the eye looks there, not one long: straight across the picture, so its corners say it)
out vec4 fragColor;
uniform vec3 uSunE;            // sunlight at the camera's height
uniform vec3 uSunEHigh;        // sunlight far above, for the cirrus
uniform vec3 uAmbSky, uAmbZenith;
uniform sampler2D uWave, uNoise, uClouds, uWeather, uFoam, uWisps;
uniform float uTime, uPixelAngle, uSunDisc;
// what a sky preset changes besides the light itself (sky.js); the values for 'dusk' are the ones this was tuned at
uniform vec3 uWater;           // the colour that comes back up out of the sea
uniform vec4 uVeil;            // the high cloud sheet: how much sky its patches cover, how much of a patch its wisps fill
uniform vec4 uVeilLook;        // its tint, and how solid it is
uniform vec2 uDisc;            // inner and outer edge of the sun's (or moon's) disc
uniform float uStars;          // brightness of the stars; 0 by day
uniform vec4 uTrailA, uTrailB; // two aircraft far overhead: where each is from the camera (x, z in metres), and the way it flies
uniform vec3 uHigh;            // how white the lines are that those two draw, how much ice there is up there (halo and sun dogs), and how far the sheet is broken into flakes
uniform float uBow;            // a rainbow opposite the sun, and how strong
uniform vec3 uGlintE;         // the light the glitter throws back: the sun's or the moon's, as strong as this sky has it (sea-light.js)
uniform vec2 uTwinkle; uniform sampler2D uGlints;      // 128 x 128 throws of the dice, soft between them (the same)
uniform sampler2D uRain; uniform vec4 uRainAt;      // where the rain comes down on the sea (storm.js's curtains, a small map round the eye): the map's middle, one over its width, whether there is any
uniform vec4 uCalm, uBed;      // the sheltered water nearest the eye (a harbour, the lagoon): its middle, one over its reach, how much of its waves it has lost; and the colour of its floor, in this light, and how much longer it is than wide
uniform vec4 uMouths[5];       // where brown rivers come out into the sea (sea-light.js): x, z, how wide, how far out they are seen; uMud: whether this country's water is brown at all (only the delta's is)
uniform float uMud;
uniform vec3 uSeaL;            // how much the strongest flashes are drawn together, and how rough the water is below what the waves' picture holds (by day; a low sun's road is seen on the big slopes)
uniform vec3 uDrift;           // how far the wind has carried the clouds, so their shadows go with them
uniform float uCloudLow;       // the bottom of this sky's clouds, in metres: their shadows fall from there
uniform float uSea;            // how high the sea is running (1 is the usual breeze)
uniform sampler2D uNorth;      // the northern lights (aurora.js): the whole sky in one small picture, round the compass by up from the horizon
uniform float uNorthK;         // ...and how strong they are; 0 under every sky but a clear night, and then they are not looked up
uniform vec3 uFront;           // the gale: z how much of one this is, 0 to 1, and xy how that changes over each metre away from the camera (a front, sky-front.js)

const float INV_SEA = 1.0 / 65536.0;
uniform float uHazeB;           // haze at sea level, per metre (4.6e-5; more where it snows, World.setMurk)
uniform vec4 uMurk;            // falling snow round the camera: its colour, and how much light a metre of it takes (0: none)
` + AIR_GLSL + MOMENT_SEA + FOAM_GLSL + /* glsl */`

vec3 northern(vec3 d, float lod) {
  return textureLod(uNorth, vec2(atan(d.x, -d.z) * 0.15915494, sqrt(asin(clamp(d.y, 0.0, 1.0)) * 0.63661977)), lod).rgb * uNorthK;
}
// Stars: the sky is cut into small patches (on the faces of a box round the camera) and some patches hold one
// star, drawn at least a pixel and a half wide so it does not shimmer as the view turns. Only worked out at night.
float stars(vec3 rd) {
  vec3 a = abs(rd);
  vec2 uv; float face;
  if (a.y >= a.x && a.y >= a.z) { uv = rd.xz / a.y; face = 0.0; }
  else if (a.x >= a.z) { uv = rd.zy / a.x; face = rd.x > 0.0 ? 1.0 : 2.0; }
  else { uv = rd.xy / a.z; face = rd.z > 0.0 ? 3.0 : 4.0; }
  vec2 g = uv * 46.0, id = floor(g);
  vec3 h; h.z = fract(sin(dot(id, vec2(419.2, 371.9)) + face * 17.0) * 43758.5453);      // (whether there is one first, and where only then)
  if (h.z < 0.72) return 0.0;
  h.xy = fract(sin(vec2(dot(id, vec2(127.1, 311.7)), dot(id, vec2(269.5, 183.3))) + face * 17.0) * 43758.5453);
  vec2 su = (id + 0.2 + 0.6 * h.xy) / 46.0;
  float ang = length(normalize(vec3(uv, 1.0)) - normalize(vec3(su, 1.0)));
  // (most are faint and only a few bright: sizes and brightness from one number, so the sky is not sown with equal beads)
  float b = (h.z - 0.72) / 0.28, b4 = b * b * b * b, big = b4 * b4 * b4, r = max(uPixelAngle * (0.95 + 0.55 * big), 0.00055 + 0.0004 * big);
  return (1.0 - smoothstep(r * 0.25, r, ang)) * (0.05 + 0.10 * b + 0.22 * b4 + 0.85 * big) * smoothstep(0.015, 0.20, rd.y);
}

// the glow close around the sun, in the sky and in the haze over the sea's last miles (behind a storm's sheet no spot, only a paler place)
// (further than sixty degrees off it is a thousandth of the sky's own light: it ends there, by a hair less everywhere, and half the sky is not asked)
// (and the narrow one of the two, a sixtieth of the wide one eighteen degrees off, is asked only within those)
float nearSun(float mu) {
  if (mu < 0.5) return 0.0; if (uSunDisc <= 0.5) return 0.006 * hgPhase(mu, 0.93) - 7.14e-5;
  float k = 0.010 * hgPhase(mu, 0.975) - 4.15e-5; if (mu > 0.95) k += 0.0012 * hgPhase(mu, 0.9965) - 2.12e-5; return k;
}

// ---- the sea (docs/SCENERY.md, "The sea"). One square of real wind waves (ocean-waves.js: r, g slope along and across the wind, b height, a foam)
// is laid at three sizes: ripples and chop in squares of 22 m, the wind's waves in squares of 141 m, the swell in squares of 910 m. A breeze and a gale
// are the same sea with other numbers. Every wave number here is a whole number of squares in the 65,536 m the world repeats on, so nothing
// jumps at its seam; the sizes and angles share no common multiple, and the broadest pushes the others about, so no tile shows.
const vec2 KF = vec2(2957.0, -363.0), KB = vec2(381.0, 266.0), KC = vec2(70.0, 17.0), K2 = vec2(59.0, -31.0);
const vec2 DF = vec2(0.99255, -0.12185), DB = vec2(0.81995, 0.57246), DC = vec2(0.97177, 0.23600);      // (the same, one long)
const vec3 TILE = vec3(22.0, 141.0, 910.0);
const float TALL = 0.0428;           // a square's height from 0 to 1 of b, in squares, at the full steepness (makeWaves: tall)
vec2 turned(vec2 p, vec2 k) { return vec2(dot(p, k), dot(p, vec2(-k.y, k.x))) * INV_SEA; }      // texture coordinates turned to lie along k
vec2 slopeAlong(vec2 s, vec2 d) { return s.x * d + s.y * vec2(-d.y, d.x); }
// (seen slantwise a pixel's patch of sea is long and narrow: across and along are its two sides, in metres, and the texture is averaged over just that)
// (at: P in squares of the world, P * INV_SEA. lie: the two sides of that patch on this size's texture, laid(): one is the other turned by a right angle, and longer)
vec4 laid(vec2 look, vec2 k, vec2 sides) { vec2 r = vec2(dot(look, k), dot(look, vec2(-k.y, k.x))); return vec4(vec2(-r.y, r.x) * sides.x, r * sides.y); }
vec4 waves(vec2 at, vec2 k, float drift, vec4 lie) { return textureGrad(uWave, vec2(dot(at, k) - drift * uTime, dot(at, vec2(-k.y, k.x))), lie.xy, lie.zw); }
uniform float uFine;                 // 1 for all of it, down to 0 as the governor asks for savings (world.setCost)
float dice(vec2 c) { vec3 p = fract(c.xyx * 0.1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
// what is the same at every point of it is worked out once a frame (sea-light.js), with the picture of what stands in the sea
uniform vec3 uSeaA, uSeaB, uSeaLeaf, uFoamA, uFoamB, uCamR, uCamU, uStandCol;
uniform vec4 uSeaK;                  // how late in the day (1: the sun on the horizon), haze a metre, the sun's steepness, the slant a patch is looked up at
uniform vec4 uAirLit; uniform vec2 uShade; uniform vec3 uSeaM;            // (uSeaM: whether there is any gale in this sky at all, how much of the blue air's metres count from up here, and how much more of a mirror the water is in little light: sea-light.js)
uniform sampler2D uStand;
uniform float uStandK;

// The sea off a delta (round 37): brown only where the rivers push out into it, in tongues that the current bends to the west and tears; then green, then the blue of deep water. uWater is the
// brown; what is asked here is how far from it this bit of sea is. Where the brown ends it ends at a line. (All of it one brown was a brushed plate from beach to horizon)
vec3 mudOf(vec2 P, float far, inout float smooth1) {
  vec4 n = textureLod(uNoise, P / 9000.0, max(far - 6.1, 0.0)), m = textureLod(uNoise, P.yx / 1500.0, max(far - 3.55, 0.0));
  vec2 q = P + (n.rg - 0.5) * 3400.0 + (m.rg - 0.5) * 620.0;
  float off = q.y - 48068.0 - 900.0 * cos((q.x - 32768.0) / 9000.0), out1 = max(off, 0.0), mud = 0.66 * smoothstep(5200.0, 600.0, off);
  for (int i = 0; i < 5; i++) { vec4 a = uMouths[i]; float x = (q.x - a.x + 0.32 * out1) / (a.z + 0.20 * out1); mud += max(1.0 - 0.5 * x * x, 0.0) * max(1.0 - out1 / a.w, 0.0); }
  mud += (0.34 * (n.b - 0.42) + 0.13 * (m.b - 0.42)) * smoothstep(0.0, 0.2, mud);
  float brown = smoothstep(0.20, 0.44, mud) * (0.62 + 0.38 * smoothstep(0.36, 0.62, mud)), green = smoothstep(0.0, 0.40, mud);
  smooth1 = 1.0 - uMud * (0.30 + 0.35 * brown);
  return mix(vec3(1.0), mix(mix(vec3(0.17, 0.80, 1.50), vec3(0.62, 1.02, 0.86), green) * (0.84 + 0.16 * uSeaM.z), vec3(1.02, 1.06, 0.98) * (1.0 + 1.7 * smoothstep(0.65, 1.55, mud)), brown), uMud);      // (by night the blue is no darker than the brown; and in the mouths themselves the sea is as pale a brown as the river that comes out there: it ended at a ruled line)
}


// (round 38) A breeze's whitecaps one by one: in every square (size: its side in metres) one place where a crest may break, by the dice, for a few seconds: broad across the wind, short along it, a thin tail left behind up the wind. Each is drawn
// as wide as a point of the picture at the least and so much the fainter: the same sea from 300 m and from 2,500 m, and nothing that sparkles. They are what tells the eye how high it is
float breakers(vec2 P, vec2 look, vec2 px, float much, float size, vec2 rag) {
  vec2 q = vec2(dot(P, DB), dot(P, vec2(-DB.y, DB.x))) / size, i = floor(q), f = q - i - 0.5;
  float beat = uTime * 0.11 + 7.0 * fract(dot(i, vec2(0.38197, 0.72360))); vec2 j = i + floor(beat) * vec2(37.0, 17.0); if (dice(j) > much) return 0.0;
  beat = fract(beat); vec2 h = vec2(dice(j + 11.7), dice(j.yx + 5.3)); float big = 0.30 + 0.95 * h.y * h.y * h.y, on = smoothstep(0.0, 0.10, beat) * (1.0 - smoothstep(0.30, 1.0, beat));
  f -= (vec2(fract(h.x * 17.0), fract(h.y * 31.0)) - 0.5) * 0.56 + vec2(0.07 * beat, 0.0); f += rag; f.x += 1.4 * f.y * f.y * (h.x - 0.35);
  vec2 lk = vec2(dot(look, DB), dot(look, vec2(-DB.y, DB.x))), pp = px * px * (0.2 / (size * size)), a = vec2(0.045, 0.14) * big;
  vec3 E0 = vec3(lk.y * lk.y, -lk.x * lk.y, lk.x * lk.x) * pp.x + vec3(lk.x * lk.x, lk.x * lk.y, lk.y * lk.y) * pp.y, E = E0 + vec3(a.x * a.x, 0.0, a.y * a.y);
  float d1 = E.x * E.z - E.y * E.y, c = exp(-0.5 * (E.z * f.x * f.x - 2.0 * E.y * f.x * f.y + E.x * f.y * f.y) / d1) * a.x * a.y / sqrt(d1);
  f.x += 0.13 * big; a = vec2(0.13, 0.10) * big; E = E0 + vec3(a.x * a.x, 0.0, a.y * a.y); d1 = E.x * E.z - E.y * E.y;
  return on * (c + 0.30 * exp(-0.5 * (E.z * f.x * f.x - 2.0 * E.y * f.x * f.y + E.x * f.y * f.y) / d1) * a.x * a.y / sqrt(d1));
}

vec3 ocean(vec3 ro, vec3 rd) {
  float low = max(-rd.y, 1e-5), t = ro.y / low;
  vec2 look = rd.xz * inversesqrt(max(dot(rd.xz, rd.xz), 1e-8)), P = ro.xz + rd.xz * t;
  float px = uPixelAngle * t, lng = px / max(low, 0.003), sht = max(px, lng * uSeaK.w), mid = sqrt(sht * lng), far = log2(max(mid, 1e-3));      // a pixel's patch: its long side, its short one (as far as the texture unit follows it), and between
  vec2 sides = vec2(sht, lng) * (0.8 * INV_SEA), W = P * INV_SEA;

  // the broad pattern: it pushes the smaller ones about, gathers the swell into sets, and says where the wind is: long lanes down it,
  // ruffled (darker, more glitter, more foam) beside slicks that mirror the pale low sky
  float g = 0.0; bool gusty = uSeaM.x > 0.0; if (gusty) g = smoothstep(0.0, 1.0, uFront.z + dot(rd.xz * min(t, 2.0e5), uFront.xy));            // how much of this patch is gale (none anywhere under most skies: then nothing is asked about it)
  vec4 wd = textureLod(uWave, W.yx * 8.0 + uTime * vec2(0.0011, 0.0007), 4.0);
  vec2 push = (wd.xy - 0.5) * 560.0, LW = W + push * (1.9 * INV_SEA);          // (the lanes wander with it: dead straight ones were strokes of a brush, from high up)
  vec4 lane = textureLod(uNoise, vec2(dot(LW, vec2(7.0, 3.0)), dot(LW, vec2(-14.0, 33.0))) - uTime * 4.5e-4, max(far - 2.3, 0.0));
  // (round 37: and thin slicks that wander through it, a hundred metres wide and miles long, where the water is smooth: from high up they are what one sees of the wind)
  float slick = max(1.0 - 6.0 * lane.b, 0.0) * clamp(3.4 * wd.z + 1.4 * lane.r - 1.7, 0.0, 1.0), wind = clamp(dot(vec3(lane.rg, wd.z) - 0.5, vec3(4.0, 1.6, 0.8)) - 0.75 * slick, -1.0, 1.0) * (1.0 - 0.6 * g);
  wind += clamp(2.1 - 0.5 * far, 0.0, 0.9) * wind * (1.0 - abs(wind));          // (a gust's edge can be seen: cat's paws, and lanes with a side to them; from very high they are soft again)
  // each size of wave: how steep it runs here, and how much of it is left at this distance. What is lost goes into the roughness to the last bit
  // (kept: the share of its slope the texture still has in its smaller copies, measured), so the sun's road is as bright and as wide where waves
  // are seen as where they are not. (A square only a few dozen pixels wide reads as cloth: each fades before that, and is then not looked up)
  vec3 lod = max(far + vec3(4.5406, 1.8605, -0.8297), 0.0), away = clamp((vec3(5.0, 5.3, 6.4) - lod) * vec3(0.40, 0.40, 0.3125), 0.0, 1.0);
  vec3 steep = vec3(0.36, 0.30, 0.085); if (gusty) steep = mix(steep, vec3(0.50, 0.52, 0.27), g);
  steep *= vec3(1.0 + 0.38 * wind, (0.62 + 0.76 * lane.g) * (1.0 + 0.2 * wind), 0.35 + 1.3 * wd.z) * uSea;
  // sheltered water: behind a breakwater or inside a reef the waves are small and none break, and over a floor of sand it is pale
  float calm = 0.0, floorK = 0.0;
  if (uCalm.w > 0.0) { vec2 q = P - uCalm.xy; q.y *= uBed.w; float r = dot(q, q) * uCalm.z * uCalm.z; if (r < 1.21) { r = sqrt(r); float rim = saturate(11.0 - 10.0 * r); calm = uCalm.w * rim * (1.0 - smoothstep(0.55, 1.10, r + 0.7 * (lane.r - 0.5) + 0.12 * wind)); steep *= 1.0 - calm; floorK = min(uCalm.w * 1.82, 1.0) * rim * (1.0 - smoothstep(0.90, 1.08, r + 0.35 * (wd.x - 0.5))); } }
  steep.z += (0.075 - 0.03 * g) * uSea * clamp(lod.y * 0.4167 - 1.0833, 0.0, 1.0);          // (far off the biggest square carries the wind's waves too: it holds waves of 8 m and up)
  vec3 kept = (1.0 - smoothstep(0.5, 8.0, lod)) * away;
  float var = (0.0020 - 0.0012 * calm + 0.0012 * g) * (1.0 + 0.5 * wind) * uSea * uSea + dot(steep * steep * 0.0605, 1.0 - kept * kept);
  steep *= away;
  // squalls: under the curtains of rain (and, in a gale, in long thin bands between them, where the noise runs through its zero) it beats the ripples flat and
  // the splashes hang over the water as a grey veil; along the edge the gust before the rain ruffles it dark
  float squall = 0.0, gust = 0.0;
  if (g + uRainAt.w > 0.0) {
    squall = g * 0.35 * (1.0 - smoothstep(0.05, 0.30, lane.b)); gust = g * 0.6 * saturate(1.0 - abs(lane.b - 0.38) * 9.0);
    if (uRainAt.w > 0.0) { float r = textureLod(uRain, (P - uRainAt.xy) * uRainAt.z + 0.5, 0.0).r, q = r + 0.9 * (lane.g + 0.8 * lane.b + 0.6 * wd.x - 1.2) * min(4.0 * r, 1.0); squall = max(squall, smoothstep(0.20, 0.62, q)); gust = max(gust, 0.7 * smoothstep(0.02, 0.18, q) * smoothstep(0.42, 0.20, q) * smoothstep(0.35, 0.65, lane.r)); }
    steep.x *= 1.0 - 0.5 * squall + 0.4 * gust; var *= 1.0 + 0.8 * squall + 0.5 * gust;
  }
  vec4 wf = vec4(0.5, 0.5, 0.5, 0.0), wb = wf;
  vec4 wc = vec4(0.5, 0.5, 0.5, 0.0);          // (toward the horizon even the swell is finer than a point, and no look tells anything of it)
  // (round 38: a breeze has no waves a quarter of a mile long, but the biggest square has, and from 700 m up they were what one saw: crumpled cloth, and no telling how high one was. Up there what is longer than fifty metres is taken out of it, and what is left stands the steeper)
  vec2 broad = vec2(0.0);      // (what is taken out is still there for the sun's road: it is what breaks it)
  float fine2 = min(clamp(1.2 * lod.z - 0.4, 0.0, 1.0), max(3.7 - lod.z, 0.0)) * 0.95 * (1.0 - 0.8 * g * clamp(2.2 - lod.z, 0.0, 1.0));      // (and in a gale from two thousand metres on: it was hammered leather. There its foam lies in streaks down the wind: mean, below)
  if (lod.z < 6.4) { wc = waves(W + push * INV_SEA, KC, 0.017, laid(look, KC, sides)); if (fine2 > 0.2) { vec2 qf = W + push * INV_SEA; vec4 wide1 = textureLod(uWave, vec2(dot(qf, KC) - 0.017 * uTime, dot(qf, vec2(-KC.y, KC.x))), 3.2); vec2 gone1 = (wide1.xy - 0.5) * fine2; wc.xy -= gone1; broad += 2.0 * steep.z * slopeAlong(gone1, DC); } }
  if (lod.z > 2.5 && lod.z < 6.4) {                            // (from high up two of them cross, or one would see the squares)
    vec4 w2 = waves(W - push.yx * INV_SEA, K2, 0.019, laid(look, K2, sides));
    float two = min(0.6 * lod.z - 1.5, 0.5), whole = 1.0 + two * (1.2 - 0.74 * two);      // (as rough together as one alone)
    w2.xyz -= 0.5; w2.xy = vec2(dot(w2.xy, vec2(0.7505, 0.6609)), dot(w2.xy, vec2(-0.6609, 0.7505)));
    wc.xyz = mix(wc.xyz - 0.5, w2.xyz, two) * whole + 0.5; wc.w = max(wc.w, w2.w * two * 2.0);
  }
  float swell = wc.z - 0.5, bare = 0.73 - 0.24 * wind; if (gusty) bare = mix(bare, 0.28 - 0.08 * wind, g); bare += 0.8 * calm - 0.65 * swell - 0.30 * (uSea - 1.0);      // (how much must have broken before foam shows: the harder it blows the less; it gathers on the backs of the swell)
  vec2 slope = steep.z * (1.0 + fine2) * slopeAlong(wc.xy * 2.0 - 1.0, DC);
  // (round 37: under all that the long swell of a wind far away, two trains of it, 245 and 295 metres from crest to crest, each in groups: the square's own waves are all of one kind, and from two thousand metres they were a cloth)
  float long1 = 0.09 * uSea * (1.0 - calm) * clamp(1.4 - lng * 0.0095, 0.0, 1.0) * clamp(0.4 * lng - 0.8, 0.0, 1.0); if (long1 > 0.0) { vec2 q = W + push * (0.30 * INV_SEA), c = fract(vec2(dot(q, vec2(241.0, -118.0)), dot(q, vec2(151.0, 163.0))) - uTime * vec2(0.0796, 0.0727)) - 0.5; c *= (1.0 - 2.0 * abs(c)) * clamp(vec2(wd.z * 4.0 - 1.5, 2.5 - lane.r * 4.0), 0.0, 1.0) * long1; slope += c.x * vec2(0.8981, -0.4398) + c.y * vec2(0.6796, 0.7336); }
  float foam = 0.0, heap = 0.5, hgt = 0.45 * swell * steep.z * (TILE.z * TALL);
  if (lod.y < 5.3) {
    // the sea stands up: what is high is met sooner by a slanting look, so each size of wave shifts the smaller ones on it towards the eye
    // (and near by the wind's waves themselves, by one look more), which is what makes a crest cover the trough behind it as one flies over
    vec2 up = look * (-low * TALL / (low * low + 0.010)), Q = P + up * (swell * TILE.z * steep.z), B = Q + push * 0.12;
    // the wind's waves run in groups, and a group goes slower than its waves: they rise at its back, run through it and die at its front. So two sheets of
    // them take turns along the lanes of wind, which drift at half their speed; only where one gives way to the other are both looked up
    float turn = smoothstep(0.46, 0.54, lane.g + 0.25 * (lane.r - 0.5));
    if (turn >= 1.0) B += vec2(4711.0, 1903.0);
    vec4 lieB = laid(look, KB, sides); vec2 rise = up * (TILE.y * steep.y);
    wb = waves(B * INV_SEA, KB, 0.036, lieB);
    if (lod.y < 1.0 && uFine > 0.9 && g < 0.9) wb = waves((B + rise * (wb.z - 0.5)) * INV_SEA, KB, 0.036, lieB);
    if (turn > 0.0 && turn < 1.0) {
      vec4 w2 = waves((B + vec2(4711.0, 1903.0) + rise * (wb.z - 0.5)) * INV_SEA, KB, 0.036, lieB); float two = min(turn, 1.0 - turn);
      wb.xyz = 0.5 + mix(wb.xyz - 0.5, w2.xyz - 0.5, turn) * (1.0 + two * (1.2 - 0.74 * two)); wb.w = max(wb.w * (1.0 - turn), w2.w * turn);
    }
    Q += rise * (wb.z - 0.5) + (wb.xy - 0.5) * 1.6;                // (and the water itself goes to and fro as they pass: the ripples on it are bunched and let go)
    if (lod.x < 5.0) wf = waves(Q * INV_SEA, KF, 0.085, laid(look, KF, sides));
    slope += steep.y * slopeAlong(wb.xy * 2.0 - 1.0, DB) + steep.x * slopeAlong(wf.xy * 2.0 - 1.0, DF);
    hgt += dot(vec2(wf.z, wb.z) - 0.5, steep.xy * (vec2(0.6, 1.0) * TILE.xy * TALL));

    // foam: where the texture says waves broke, and round and behind it what the last ones left, thin
    float bits = (wf.z - 0.5) * (1.0 - 0.8 * smoothstep(1.5, 4.0, lod.x));          // (less of it where its square of 22 m is small in the picture: the foam would fall in rows)
    // (most of the water has none: then neither is asked. What is fresh begins where the old is long there)
    float fresh = 0.0, old = 0.0, broke = wb.a + 0.45 * bits;
    if (broke > bare - 0.22) { fresh = smoothstep(bare + 0.03, bare + 0.34 - 0.08 * g, wb.a + 0.30 * bits); old = 0.22 * smoothstep(bare - 0.22, bare + 0.06, broke); }
    if (g <= 0.0) { if (old > 0.0) foam = max(fresh * (0.30 + 0.70 * fresh), old); }
    else {
      foam = max(fresh * mix(0.30 + 0.70 * fresh, 1.0, g), (1.0 - g) * old);                              // a gale draws old foam out into long threads down the wind
      foam = mix(foam, foam * (0.35 + 0.65 * smoothstep(0.42, 0.66, wb.z + 0.5 * swell)), g) + 0.5 * g * (1.0 - smoothstep(1.5, 4.0, lod.x)) * smoothstep(0.50, 0.95, wf.a + 1.1 * (wb.z - 0.5));          // (it breaks on the high ones, not evenly all over)
      float thread = textureLod(uNoise, vec2(dot(P, vec2(236.0, 101.0)), dot(P, vec2(-770.0, 1796.0)) + 5200.0 * (wb.y - 0.5) + 2600.0 * (wf.y - 0.5)) * INV_SEA, max(far + 2.93, 0.0)).g; thread += (0.5 - thread) * 0.75 * smoothstep(-1.8, 0.6, far);          // (its square is 34 m across the wind: not where many lie side by side)
      foam = max(foam, g * 0.60 * smoothstep(0.50, 0.85, thread + 0.9 * (wb.a - 0.15) + 0.35 * swell + 0.5 * (lane.r - 0.5) + 0.12 * bits));
    }
    if (foam > 0.01 && lod.x < 3.8 && uFine > 0.2) {            // close to it is a net of threads round holes, closing up where it is fresh, heaped and lit like snow (src/foam.js; looked up only where there is foam)
      vec4 net = textureLod(uFoam, turned(Q + 1.6 * (wf.xy - 0.5), vec2(4451.0, 1553.0)), max(far + 4.9, 0.0)); float near = 1.0 - smoothstep(0.8, 3.8, lod.x);
      heap = 0.5 + near * (net.g - 0.5 + 1.1 * dot(slopeAlong(net.ba - 0.5, vec2(0.94418, 0.32944)), uSunDir.xz));
      foam = mix(foam, foamCover((1.5 - 0.72 * g) * foam, 0.8 * net.r + 0.2 * net.g + (0.2 + 0.5 * g) * bits, 0.8) * mix(0.55 + 0.45 * min(1.6 * foam, 1.0), 0.35 + 0.45 * foam * foam + 0.25 * net.g, g) + 0.22 * g * foam * (0.4 + net.r), near);          // (in a gale a froth lies round the thick of it)
    }
    if (g * foam > 0.01 && lod.x > 2.8 && lod.y < 3.6) {          // (from 100 m up and more a gale's breakers were short strokes all of one size, like a hatching: torn up by the same picture laid four times as large)
      float torn = textureLod(uFoam, turned(Q, vec2(1187.0, 421.0)), max(far + 3.0, 0.0)).r;
      foam *= mix(1.0, 0.15 + 2.3 * smoothstep(0.34, 0.90, torn), g * smoothstep(2.8, 4.0, lod.x) * (1.0 - smoothstep(2.6, 3.6, lod.y)));
    }
  }
  if (lod.y > 2.8) {         // (farther off the biggest square's own crests break: white specks still, down to one pixel, and then only their average)
    float mean = mix(0.006 * (1.0 + wind), 0.17 * (0.35 + 1.5 * smoothstep(0.38, 0.62, 0.6 * lane.r + 0.4 * lane.g)), g) * (1.0 + 1.6 * swell) * (1.0 - calm);
    float specks = 0.0; if (g > 0.0 && lod.z < 5.0) specks = 0.8 * smoothstep(bare + 0.09, bare + 0.33, wc.a + 0.35 * (wd.z - 0.5) + 0.5 * (wb.z - 0.5));
    if (specks > 0.02) specks *= 1.35 * smoothstep(0.42, 0.88, textureLod(uFoam, turned(P + push * 0.1, vec2(571.0, -203.0)), max(far + 2.0, 0.0)).r);          // (each a few metres of broken water, not one flake as wide as a field)
    foam = mix(foam, mean + (specks - 0.4 * mean) * clamp(2.5 - 0.5 * lod.z, 0.0, 1.0), min(0.5 * lod.y - 1.4, 1.0));
  }
  // (whitecaps of a breeze, more where a gust lies: a gale has its own)
  float much = 0.42 * wind + 0.45 * uSea - 0.51 - g;
  if (much > 0.0 && calm < 0.5 && lng < 20.0) {
    much = min(much, 0.5) * clamp(2.4 * wd.z + 1.2 * lane.g - 1.1, 0.0, 1.0);
    if (much > 0.004) foam = max(foam, min(1.3 * breakers(P, look, vec2(sht, lng), much, 40.0, (wb.xy - 0.5) * 0.30 + (wf.xy - 0.5) * 0.10) * (1.0 - smoothstep(10.0, 20.0, lng)), 1.0));
  }
  float splash = 0.0;
  if (g > 0.3 && mid < 0.7) {                  // rain on it, close to: each drop leaps up white for an instant, and closer still leaves a ring
    vec2 q = P * 2.6, i = floor(q); q -= i + 0.5;
    splash = step(0.965 - 0.05 * squall, dice(i + floor(uTime * 11.0) * 7.0)) * (1.0 - smoothstep(0.08, 0.7, mid)) * (1.0 - smoothstep(0.01, 0.05, dot(q, q) - 0.5 * mid)) * dice(i + 5.0 + floor(uTime * 11.0));
    if (mid < 0.07) { vec2 at = P * 1.3, id = floor(at), f = at - id - 0.5; float age = fract(uTime * 1.3 + dice(id)), r = length(f) + 1e-3, b = (r - 0.5 * age) * 16.0; slope += f * (0.45 * (1.0 - age) * sin(b * 3.0) * exp(-b * b) / r * (1.0 - smoothstep(0.03, 0.07, mid))); }
  }
  // spindrift: the wind takes the tops off the crests and drives them over the water in long pale wisps, thickest where it is high and downwind of what broke
  float drift = 0.0;
  if (g > 0.2 && far < 1.5) {          // (not from high up: its square is 11 m across the wind)
    vec2 w = vec2(dot(P, DB), dot(P, vec2(-DB.y, DB.x))); w.y += 9.0 * (wb.y - 0.5);
    float wisp = dot(textureLod(uNoise, vec2(w.x / 82.0 - uTime * 0.23, w.y / 11.0), max(far + 3.2, 0.0)).rg, vec2(0.45, 0.55));
    drift = g * smoothstep(0.46, 0.80, wisp + 0.35 * (wb.a - 0.2) + 0.25 * (wb.z - 0.5) + 0.12 * swell + 0.10 * gust) * (1.0 - smoothstep(-1.5, 1.5, far));
  }
  if (gusty) hgt /= 0.5 + g; else hgt += hgt;                                                                            // about -1 to 1: where in its wave this bit of water is

  // a face turned away from the eye is hidden behind its own crest: what is seen is only what leans this way
  float lean = dot(slope, look) + low, least = 0.03 + 0.09 * g, over = lean - least, seen = least + 0.5 * (over + sqrt(over * over + 0.006 + 0.02 * g + 0.25 * low * low));
  vec2 tilt = slope + look * (seen - lean);
  vec3 V = -rd, L = uSunDir, Ns = normalize(vec3(-tilt.x, 1.0, -tilt.y));

  // is the sun reaching this patch of water, or is a cloud in the way? (no sun gets through a storm: that look is saved)
  float sunVis = 0.3;
  if (g < 1.0) {
    // (its edge torn by the noise the lanes of wind have looked up already: by the map alone, 128 m to a point, every shadow was an oval with a rim)
    vec2 w = texture(uWeather, W + uShade * INV_SEA + push * (0.25 * INV_SEA)).rg; float torn = 0.85 * (lane.g - 0.5) + 0.35 * (wd.x - 0.5);
    sunVis = 1.0 - smoothstep(0.03, 0.62, w.r + torn * min(w.r * 8.0, 1.0)) * min(0.50 + 1.4 * w.g, 0.88); if (gusty) sunVis = mix(sunVis, 0.3, g);
  }
  float bigSky = 1.0; if (uBigAt.w > 0.0) { vec2 big1 = bigShade(vec3(P.x, 0.0, P.y), uSunDir); sunVis *= big1.x; bigSky = 0.45 + 0.35 * big1.x + 0.20 * big1.y; }      // (the shadow of a boss: castBig in moment.js. The water under it mirrors its belly, not the sky)

  // what stands in the sea that way (an island, a ship): how steeply it stands over this bit of water. x, y: height and distance of what is nearest, z, w: of the tallest
  float stands = 0.0, wide = clamp(dot(look, uSunAz), -1.0, 1.0), bearing = acos(wide) * 0.31830989;
  if (uStandK > 0.0) {
    vec4 s = textureLod(uStand, vec2(0.5 + (look.x * uSunAz.y > look.y * uSunAz.x ? 0.5 : -0.5) * bearing + 0.45 * seen * dot(slope, vec2(-look.y, look.x)), 0.5), 0.0);          // (a slope leaning to one side looks to that side: so no edge of a mirror image is a ruled line)
    float d = t * inversesqrt(1.0 + low * low);
    stands = max(s.x / max(s.y - d, 60.0) * step(d, s.y + min(0.06 * s.x * s.x, 300.0)), s.z / max(s.w - d, 60.0) * step(d, s.w));          // (how far past its middle the land still reaches: a ship's side does not, and the water behind her was a black patch)
  }

  // sun glitter: how many wave facets are tilted just right (H: the way such a one faces; miss: how far this water is from it)
  vec3 H = L + V;
  vec2 miss = H.xz / H.y + slope + broad;
  float NV = max(dot(Ns, V), 0.03), fine = var + uSeaL.y * (1.0 - 0.8 * calm), off = dot(miss, miss) / (2.0 * fine);
  vec3 spec = vec3(0.0);
  // (patches two to three pixels wide, whatever the distance: each size twice the last, and where one takes over from the next is a wandering line, not a ruled one)
  float e = far + 0.6 - low;
  vec2 cell = P * exp2(-floor(e + lane.b));
  if (off < 9.0 && g < 1.0) {          // (under a storm's deck there is no sun to mirror)
    float h2 = dot(H, H), VH = dot(V, H) * inversesqrt(h2), c2 = H.y * H.y / h2, one = 1.0 - VH, sq = one * one, F = 0.02 + 0.98 * sq * sq * one;
    float glit = min(F * exp(-off) / (25.13 * fine * c2 * c2 * NV) * min(1.0, 2.0 / VH * min(NV, max(L.y - dot(slope, L.xz), 0.0))), 90.0);
    // ...and it is a crowd of single flashes, not a sheen: points of light that open, run together and go out, a pixel or two wide at any distance (uGlints: two throws for each
    // bit of water, and a hand that turns past them, uTwinkle: where both agree there is a flash. A phase that wraps round drew dark threads like the joints of a pavement). Far off a pixel holds dozens of them, and they are one band
    if (glit > 0.01) {
      float single = 0.88 * smoothstep(-8.0, -4.5, e) * (1.0 - smoothstep(0.8, 4.6, e)) * (1.0 - g);
      float f = saturate(0.5 + dot(textureLod(uGlints, cell * 0.0078125, 0.0).rg - 0.5, uTwinkle));
      f *= f; f *= f; glit *= 1.0 + single * (11.1 * f * sqrt(f) - 1.0);          // (few and strong: points of white on dark blue. By the square of it they were pale flakes, all alike; by the eighth power, one pixel wide, they boiled. On the whole as bright as the sheet they make far off)
      if (uSeaL.z > 0.0) glit *= mix(1.0, (0.065 + 0.155 * saturate(0.5 + 1.1 * wind + 0.8 * (lane.b - 0.5))) * smoothstep(0.0, 0.040, low), uSeaL.z * smoothstep(-2.6, 1.6, e));          // (the moon's road far off: every bit of it was past the brightest there is, a flat slab with straight sides. Held back it keeps its shape: narrow, broken by the lanes of wind, lost before the horizon)
      glit /= 1.0 + glit * uSeaL.x;          // (of every brightness: the strongest is drawn together, or by day all of them are one flat white)
      if (uSeaK.x > 0.0) glit *= 1.0 - 0.72 * uSeaK.x * smoothstep(-2.0, 2.2, e) * saturate(0.62 - 1.3 * wind - 1.6 * (lane.b - 0.5) - 2.0 * swell);          // (a low sun's road far off: past the brightest there is from side to side. Slicks lie dark in it, gusts and the backs of the swell burn)
      if (stands > 0.0) glit *= 1.0 - smoothstep(-0.014, 0.014, stands - uSeaK.z + 0.05 * slope.x) * smoothstep(0.9, 0.98, wide);          // (behind an island that hides the sun there is no road)
    }
    spec = uGlintE * (max(1.11 * sunVis - 0.11, 0.0) * glit * (1.0 - g));          // (none at all under a closed deck)
  }

  // sky mirrored in the water, a little blurred upward by the roughness; and how much of a mirror it is, over the whole spread of slopes
  float sd = sqrt(var);
  vec3 R = reflect(rd, Ns);
  R.y = sqrt(R.y * R.y + 0.0012) + sd * (0.8 - 0.4 * uSeaK.x);      // (round 37: late in the day it is the low bright sky that the faces of the waves show)
  float flat1 = dot(R.xz, R.xz); R *= inversesqrt(flat1 + R.y * R.y);
  vec3 skyR = skyAt(R.y, dot(R.xz, uSunAz) * inversesqrt(max(dot(R.xz, R.xz), 1e-10)));
  if (uNorthK > 0.0) skyR += 2.0 * northern(R, 2.0 + 22.0 * sd);      // (twice what it should be: a dark sea shows it, and it is half the beauty)
  float Fs = 0.02 + 0.98 * pow(1.0 - min(NV, 1.0), 5.0 * exp(-2.69 * sd)) / (1.0 + 22.7 * var * sqrt(sd)); Fs = Fs * uSeaM.z / (1.0 + Fs * (uSeaM.z - 1.0));
  // the clouds are mirrored too: the same picture of them that hangs in the sky, looked up where the mirrored ray leaves the view (nothing
  // where it leaves past the edge; and not where the water is no mirror, close under the eye)
  float ahead = dot(R, uCamFwd);
  if (Fs > 0.10 && ahead > 0.1 && g < 1.0) {      // (under a storm all of it is one grey)
    vec2 at = vec2(dot(R, uCamR), dot(R, uCamU)) / ahead;
    if (max(abs(at.x), abs(at.y)) < 1.0 + 0.6 * sd) {          // (from high up, or close under the eye, it mostly looks past the edge)
    float own = dice(floor(cell) + 17.0) - 0.5;          // (each small patch looks its own way, as far as the water is rough)
    at += sd * vec2(1.1 * own, 0.35 * fract(own * 37.0) - 0.17); vec2 two = sd * vec2(-1.1 * own - 0.35, 0.95), rim = clamp((1.0 - abs(at)) * 3.6, 0.0, 1.0);
    float edge = rim.x * rim.y * min(4.4 * Fs - 0.44, 0.52);
    if (edge > 0.0) { vec4 c = 0.5 * (textureLod(uClouds, at * 0.5 + 0.5, 0.0) + textureLod(uClouds, min(at + two, 0.97) * 0.5 + 0.5, 0.0));          // (two looks, one higher: a rough patch mirrors a stretch of sky, not one point of it, and with one look the clouds lay in the water as scraps)
      skyR = mix(skyR, skyR * c.a + c.rgb, edge); }
    }
  }
  // ...and so is what stands in the sea: dark, drawn down towards the eye, its edge as soft as the water is rough
  if (stands > 0.0) skyR = mix(skyR, uStandCol, 0.9 * smoothstep(-0.03 - 0.8 * sd, 0.03 + 0.8 * sd, stands * length(R.xz) - R.y));

  // light coming back up out of the water. No two miles of it are the same: greener where the plankton is, clearer beside it
  vec3 body = (uSeaA + uSeaB * (0.28 + 0.72 * sunVis)) * (1.0 + vec3(0.17, 0.33, 0.06) * clamp(dot(vec2(wd.x, lane.g) - 0.5, vec2(1.6, 1.1)), -0.5, 0.6));
  float smooth1 = 1.0, gusts = 0.24 + 0.12 * clamp(0.5 * far - 0.6, 0.0, 1.0), shine1 = (0.09 + 0.21 * uSeaK.x) * min(0.45 + 0.3 * max(far, 0.0), 1.0) * (1.0 - 0.8 * clamp(0.7 * far - 1.4, 0.0, 1.0));      // (gusts: from high up the lanes of wind are what one sees of the sea. shine1: and the slicks between them, not from miles up, where they were rays)
  if (uMud > 0.0) body *= mudOf(P, far, smooth1);
  if (gusty) body *= (1.0 - gusts * wind + shine1 * slick) * (1.0 + 1.3 * g) * clamp(1.0 + ((0.08 + 0.25 * g) * hgt - (1.3 - 0.78 * g) * dot(tilt, uSunAz)) * (1.0 - 0.62 * g * clamp(0.5 * lod.y - 0.9, 0.0, 1.0)), 0.55, 1.6);          // (a gale fills it with air: paler)
  else body *= (1.0 - gusts * wind + shine1 * slick) * clamp(1.0 + 0.08 * hgt - smooth1 * (1.3 + 1.1 * uSeaK.x + clamp(lod.y - 2.0, 0.0, 2.4) * clamp(2.35 - 0.28 * lod.y, 0.25, 1.0)) * dot(tilt, uSunAz), 0.50, 1.6 + 0.5 * uSeaK.x);          // (a low sun's sky is bright on one side only: the waves have a light side and a dark one. And from 400 m up on, where only the greater ones are left to be seen, their two sides are told apart the more: it was a marbled cloth, round 37)
  if (floorK > 0.0 && uBed.y > 0.0) {          // (the lagoon's floor: pale sand with darker beds of weed and coral in it, deeper towards the middle)
    vec4 n = textureLod(uNoise, P / 1300.0, max(far - 3.3, 0.0)), m = textureLod(uNoise, P.yx / 260.0, max(far - 1.0, 0.0));
    float reef = smoothstep(0.48, 0.60, 0.55 * n.r + 0.45 * m.g), deep = smoothstep(1.05, 0.35, length((P - uCalm.xy) * vec2(1.0, uBed.w)) * uCalm.z + 0.8 * (n.g - 0.5));
    body = mix(body, uBed.rgb * (0.30 + 0.70 * sunVis) * mix(vec3(1.35, 1.12, 0.98), vec3(0.35, 0.72, 0.98), deep) * (1.0 - 0.55 * reef) * clamp(1.0 + 0.25 * hgt, 0.7, 1.3), floorK * (0.92 - 0.25 * deep));
  }
  // light through the thin of a crest, green, when the sun is behind it
  if (lod.x < 4.0 && hgt > 0.1) { float back = saturate(dot(rd, L) * 0.5 + 0.5); body += uSeaLeaf * (sunVis * back * back * back * smoothstep(0.1, 1.2, hgt) * saturate(0.2 + 2.4 * seen - 2.4 * low) * (1.0 - smoothstep(1.0, 4.0, lod.x))); }

  vec3 col = mix(body, skyR, Fs) + spec;

  // foam, lit as any white thing, thinner where it is old
  if (foam > 0.002) { float bits = wf.z - 0.5; col = mix(col, (uFoamA + uFoamB * sunVis) * (1.0 + 0.7 * g) * (0.40 - 0.12 * g + (0.76 + 0.85 * g) * heap + 0.3 * bits - 0.7 * dot(slope, uSunAz) * (1.0 - g)), min(foam, 1.0) * clamp(0.86 + 0.8 * bits, 0.3, 0.95)); }

  if (squall + gust > 0.0) col = mix(col * (1.0 - 0.25 * gust), uFoamA * mix(0.34, 0.52, g), 0.42 * squall);
  if (splash > 0.0) col += uFoamA * (0.35 * splash);
  if (drift > 0.0) col = mix(col, uFoamA * 0.72, 0.62 * drift);

  if (uMoAc.x + uMoBc.x > 0.0) col += momentSea(vec3(P.x, 0.0, P.y), normalize(vec3(-slope.x, 1.0, -slope.y)), V, var, uWater);

  // haze thickens toward the horizon (the colour of the horizon that way: the sky's own table, on the row four thousandths up)
  vec3 rimSky = texture(uSkyLut, vec2(bearing * 0.9921875 + 0.00390625, 0.05749)).rgb;
  vec3 air = airOf(rimSky, uAirLit, t); float mu = dot(rd, L);
  // the haze below the horizon glows round a low sun as the sky above it does (from high up that glow was half a dome on a ruled line), unless a cloud hides the sun
  if (mu > 0.96) air += uSunE * (nearSun(mu) * textureLod(uClouds, vec2(dot(L, uCamR), dot(L, uCamU)) / max(dot(L, uCamFwd), 0.1) * 0.5 + 0.5, 0.0).a);
  col *= bigSky;
  return mix(air, col, airLeft(uSeaK.y * t, uSeaM.y * t));      // (src/air.js; uSeaM.y is its thinAir for a metre, from the eye's height)
}

// The line a far aircraft draws on the high sky, seen at p (metres from the camera on the plane it flies in). Sharp and white
// behind it, wider, thinner and more broken with age, gone after 24 km. px: metres to a pixel out there, across the view and away from
// the eye (much more, low over the horizon: measured across only, the line fell between the points there and came out as a row of dashes).
float trail(vec2 p, vec4 a, vec2 px, float worn) {
  vec2 d = p - a.xy;
  float back = -dot(d, a.zw), off = dot(d, vec2(-a.w, a.z));
  if (back < 0.0 || back > 24000.0) return 0.0;
  if (abs(off) > 890.0 + px.x + px.y) return 0.0;      // (round 31: no more than 537 m to either side, or one dot of the eye, and bent by 350 at the most: all the rest of the sky paid for two thin lines)
  float age = back / 24000.0; off = abs(off + (worn - 0.5) * 1400.0 * age * age);      // (the wind up there bends it as it ages)
  float n = dot(vec2(-a.w, a.z), p) / max(length(p), 1.0), foot = length(vec2(px.x * sqrt(max(1.0 - n * n, 0.0)), px.y * n));
  float wide = 20.0 + 380.0 * age * age + 210.0 * age * (worn - 0.35), w = max(wide, foot);
  return (1.0 - smoothstep(0.0, w, off)) * min(wide / w, 1.0) * smoothstep(90.0, 260.0, back) * (1.0 - age) * mix(1.0, smoothstep(0.30, 0.62, worn), smoothstep(0.1, 0.7, age))
    * (1.0 - smoothstep(24000.0, 31000.0, length(a.xy)));
}

vec3 sky(vec3 rd, float through) {          // (through: how much of the light that way comes through the clouds before it)
  vec3 c = skyLut(rd);
  float mu = dot(rd, uSunDir);
  if (uStars > 0.0) {
    // stars, fewer to be seen close to the moon, and a faint band of those too far to tell apart
    float milk = 1.0 - smoothstep(0.0, 0.34, abs(dot(rd, vec3(0.62, 0.46, -0.636))));
    float lights = stars(rd); if (lights > 0.0) lights *= 1.0 - smoothstep(0.90, 0.995, mu);
    if (milk > 0.0) lights += milk * milk * 0.020 * smoothstep(0.05, 0.4, rd.y) * smoothstep(0.25, 0.75, texture(uNoise, rd.xz * 0.9 + 0.2).r);
    if (lights > 0.0) c += vec3(0.86, 0.93, 1.0) * (uStars * lights);
  }

  if (uNorthK > 0.0) c += northern(rd, 0.0);

  // thin high cloud catching the light
  if (rd.y > 0.012) {
    float tc = (10500.0 - uCamPos.y) / rd.y;
    vec2 p = uCamPos.xz + rd.xz * tc;
    vec2 region = textureLod(uNoise, p / 131072.0 + vec2(0.13, 0.4), 3.2).rg;      // (read coarse: a wide, slow bend)
    float patches = region.r;
    vec2 q = vec2(p.x + p.y, p.y - p.x) * 0.7071, wide = q + vec2((region.r - 0.5) * 16000.0, (region.g - 0.5) * 30000.0);
    float m = 0.0, sheet = 0.0, body = 0.5, strand = 0.5, wisps = 0.5, fine = 0.5, thick = smoothstep(0.62, 0.85, uVeilLook.a);
    // a storm's or an overcast's sheet: gauze with no edge (lumps 7 km across), locks of hair in it that thicken, thin out and end, and single hairs, which the locks push to one side
    if (thick > 0.0) {
      vec4 gauze = texture(uNoise, wide / vec2(61000.0, 37000.0) + vec2(0.21, 0.55));
      vec4 lock = texture(uNoise, wide / vec2(47000.0, 14500.0) + (gauze.gr - 0.5) * vec2(0.16, 0.42) + vec2(0.0, 0.13));
      vec4 hair = texture(uNoise, wide / vec2(19000.0, 2900.0) + (lock.gr - 0.5) * vec2(0.24, 1.10) + (gauze.rg - 0.5) * vec2(0.3, 1.40) + 0.37);
      wisps = lock.g; fine = hair.r; body = gauze.r * 0.55 + gauze.g * 0.45;
      sheet = smoothstep(uVeil.x, uVeil.y, patches + 0.34 * (body - 0.5));
      strand = (lock.r + 0.6 * lock.g + 0.45 * hair.r + 0.25 * hair.g) / 2.3;
      m = sheet * smoothstep(uVeil.z, uVeil.w, 0.60 + (strand - 0.5) * 1.5 + (body - 0.5) * 0.7);
      if (uHigh.x > 0.0) m *= 0.35 + 0.65 * sqrt(m) + 0.75 * (fine - 0.42) * (0.45 + 0.9 * smoothstep(0.36, 0.64, body));
      // (half way from it to a clear sky's threads the gaps are thin, not open: else it was a tiger's skin)
      m = mix(m, sheet * 0.85, 0.75 * smoothstep(0.935, 0.89, uVeilLook.a));
    }
    // a clear sky's: mares' tails, drawn strand by strand in a picture of their own (sky-wisps.js), and single hairs drawn into them here; in between nothing, or a breath of veil
    if (thick < 1.0) {
      vec2 l = q + (region.gr - 0.5) * vec2(5000.0, 9000.0);
      
      vec4 puff = texture(uNoise, q.yx / 12000.0); l += (puff.rg - 0.5) * vec2(3200.0, 700.0); vec4 hair = texture(uNoise, l / vec2(16000.0, 2300.0) + (region.rg - 0.5) * vec2(0.3, 1.2));
      wisps = puff.g; fine = puff.r; body = 0.5 * (region.r + region.g);      // (puff: round 39. The strands are thick here and thin there and wander, a mile or two at a time: even from end to end they were the strokes of a brush, and overhead a fan of them. And an old trail is worn by that, not by the hairs across it, which made a picket fence of it)
      strand = mix(strand, 0.5, 1.0 - thick);
      float there = smoothstep(uVeil.x - 0.12, uVeil.y - 0.10, patches), hairs = hair.r * 0.62 + hair.g * 0.38;
      sheet = mix(there, sheet, thick);
      float ice = texture(uWisps, l / vec2(131072.0, 98304.0)).r * (0.62 + 0.95 * smoothstep(0.30, 0.68, puff.b));
      m = mix(ice * (0.05 + 0.95 * there) * clamp(0.66 + 2.3 * (hairs - 0.47), 0.15, 1.35) * 1.12 + there * there * (0.08 + 0.06 * hairs), m, thick);
    }
    // ...or the same sheet broken into small round flakes in rows, a mackerel sky (z: how far; one read more, under a sky that has it). (Laid by the wind that bends the hairs, the flakes were drawn out into combs and fans: their own bends are a fifth of that. Round 39)
    float flakes = uHigh.z > 0.0 && sheet > 0.0 ? uHigh.z * smoothstep(0.44, 0.56, region.g) * smoothstep(0.62, 0.40, uVeilLook.a) : 0.0;      // (none in a thick sheet)
    if (flakes > 0.0) {
      vec2 fl = q + (region.gr - 0.5) * vec2(2600.0, 4200.0); vec4 k = texture(uNoise, fl / 7000.0);
      vec2 row = 0.5 + 0.5 * sin(vec2(fl.x / 185.0 + k.r * 13.0, fl.y / 270.0 + k.b * 11.0));
      m = mix(m, sheet * (0.12 + 0.76 * smoothstep(0.34, 0.80, k.g * 0.72 + 0.17 * row.x + 0.15 * row.y) * (0.55 + 0.45 * smoothstep(0.38, 0.62, body))), flakes);
    }
    float line = 0.0; if (uHigh.x > 0.0) {
      vec2 q2 = rd.xz * tc, px = uPixelAngle * tc * vec2(1.3, 1.3 / max(rd.y, 0.04));
      line = max(trail(q2, uTrailA, px, fine), trail(q2, uTrailB, px, wisps)); if (line > 0.0) line *= uHigh.x * smoothstep(0.03, 0.12, rd.y);
    }
    if (m > 0.0 || line > 0.0) {      // (in the gaps there is nothing to light)
    float fade = smoothstep(0.012, 0.10, rd.y) * exp(-tc / 110000.0);
    vec3 lit = (uSunEHigh * (hgPhase(mu, 0.6) * 1.1 + 0.022) + uAmbZenith * 0.8) * uVeilLook.rgb; if (uVeilLook.a > 0.9) lit *= 1.0 + 1.3 * (body - 0.5) + 0.7 * (patches - 0.5) + 0.35 * (strand - 0.5);      // (a sheet that covers all has thick and thin places too)
    c = mix(c, lit, min(m * uVeilLook.a, 1.0) * fade);
    if (line > 0.0) c = mix(c, lit * 1.1, line);
    }
    // ice in the high sheet: a ring 22 degrees round the sun, and a bright spot on it to either side, level with the sun
    if (uHigh.y > 0.0 && mu > 0.8910 && mu < 0.9361) {      // (between 27 degrees and 20.6: nothing of it lies further out or in)
      float a = acos(min(mu, 1.0)) * 57.29578, ice = uHigh.y * (0.25 + 0.75 * smoothstep(0.35, 0.65, patches));
      vec3 x = (vec3(21.7, 22.1, 22.5) - a) / 0.65, ring = mix(exp(-x * x), vec3(0.55), smoothstep(22.0, 23.0, a)) * (1.0 - smoothstep(22.6, 27.0, a)) * smoothstep(20.6, 21.6, a);
      float level = exp(-(rd.y - uSunDir.y) * (rd.y - uSunDir.y) * 1100.0);
      c += uSunEHigh * ring * ice * (0.010 + 0.055 * level);
    }
  }

  // glow close around the sun
  if (mu > 0.5) c += uSunE * nearSun(mu);

  // the sun itself
  if (mu > 0.99) {                               // (its disc is a degree or two wide)
  float ang = length(cross(rd, uSunDir));
  float disc = 1.0 - smoothstep(uDisc.x, uDisc.y, ang);
  if (uStars > 0.0 && disc > 0.0) {            // the moon has its darker seas
    vec2 at = vec2(dot(rd.xz, vec2(-uSunAz.y, uSunAz.x)), rd.y - uSunDir.y) / uDisc.y;
    disc *= 0.50 + 0.62 * smoothstep(0.34, 0.60, texture(uNoise, at * 0.11 + vec2(0.31, 0.62)).r);
  }
  if (uSunDisc < 5.0) c = mix(c, uSunE * vec3(1.0, 0.08, 0.03) * uSunDisc, disc * (0.80 + 0.20 * smoothstep(0.0, 0.05, through))); else      // (a sun behind ash, areas/fire-sky.js: a coin before the sky and not a lamp in it)
  c += uSunE * uSunDisc * disc * smoothstep(0.05, 0.35, through);          // (a cloud that lets a hundredth through showed the sun as a hard white crumb on its grey: it is four hundred times as bright as the sky. What thick cloud lets through is spread out, no disc)
  }
  if (uMurk.w > 0.0) c = mix(hazeColor(rd), c, exp(-uMurk.w * HAZE_H / max(rd.y, 0.004)));      // (behind falling snow)
  return c;
}

// A rainbow: 42 degrees round the point opposite the sun, red outside, and a fainter one the other way about at 51. The sky
// inside it is a little brighter. It stands in the rain, so before the clouds, comes and goes along its length, and is gone at the sea.
vec3 rainbow(vec3 rd) {
  float a = acos(clamp(-dot(rd, uSunDir), -1.0, 1.0)) * 57.29578, up = smoothstep(-0.015, 0.05, rd.y);
  if (a > 56.0 || up <= 0.0) return vec3(0.0);
  vec3 x = (vec3(42.1, 41.3, 40.5) - a) / 0.75, y = (vec3(50.4, 51.7, 53.0) - a) / 1.2;
  vec3 band = exp(-x * x) + 0.22 * exp(-y * y) + 0.16 * smoothstep(42.0, 38.0, a) * smoothstep(10.0, 40.0, a);
  // (round 39: the rain it stands in is torn, and falls out of cloud: strong at its foot, paler above the clouds, in stretches; whole and even from end to end it was painted on)
  vec2 veil = textureLod(uNoise, vec2(atan(rd.x, rd.z) * 0.55, rd.y * 0.35) + 0.21, 3.0).rg;
  float wet = (0.08 + 0.92 * smoothstep(0.58, 0.05, rd.y)) * (0.35 + 0.65 * smoothstep(0.36, 0.60, 0.6 * veil.r + 0.4 * veil.g));
  return band * (abs(uBow) * wet * up * 0.042) * mix(vec3(dot(uSunE, vec3(0.333))), uSunE, 0.4);
}

// The clouds' picture is three or four times coarser than this one, and stretched in straight lines every rim is a row of little
// squares. So it is read as a smooth curve through its points instead: four reads for one. (In flight too since round 27: at dusk the lit rims were stairs three points
// high. Not for the sea from under the clouds: there is nothing between it and the eye but rain and haze, which have no rims)
uniform float uFeet; uniform vec4 uGrid;      // (uFeet: how high the lowest clouds hang; uGrid: the size of their picture in points, and one over it)
vec4 cloudsAt(vec2 uv, bool plain) {
  if (plain) return texture(uClouds, uv);
  // (the curve's weights as they are; where its four looks fall as two short curves near enough to them, three quarters of the way out from the one point: no root, no division)
  vec2 at = uv * uGrid.xy - 0.5, f = fract(at), base = at - f + 0.5, a = (base - 0.15 + f * (0.55 - 0.15 * f)) * uGrid.zw, b = (base + 0.75 + f * (0.25 + 0.15 * f)) * uGrid.zw;
  // (round 28: two opposite ones of the four first. Both quite clear, as in all the open blue: there is no rim here, and two looks and half the sums are saved. What a third would have added is a sixtieth at most, at three points in ten thousand)
  vec4 p = texture(uClouds, b), q = texture(uClouds, a); if (min(p.a, q.a) > 0.9998) return p;
  vec2 lo = 0.83333 - f * (0.5 + f * (0.5 - 0.33333 * f));
  return mix(mix(p, texture(uClouds, vec2(a.x, b.y)), lo.x), mix(texture(uClouds, vec2(b.x, a.y)), q, lo.x), lo.y);
}

void main() {
  vec3 rd = normalize(vRay);
  vec4 cl = cloudsAt(vUv, rd.y < -0.01 && uCamPos.y < uFeet);
  // (behind solid cloud neither is worked out; and where less than a twelfth of it shows, only the sky's plain colour that way, the sea as half of the horizon's: the curve above lets a little of it into every cloud's edge)
  vec3 col = vec3(0.0);
  if (cl.a >= 0.08) { if (rd.y < 0.0) col = ocean(uCamPos, rd); else col = sky(rd, cl.a); }
  else if (cl.a >= 0.002) col = skyLut(rd) * (rd.y < 0.0 ? 0.5 : 1.0);
  // (round 28: over a storm's deck the sea in its holes lies in the deck's own shade. It was the palest thing down there: sheets of light grey with cut edges)
  if (rd.y < 0.0 && uVeilLook.r < 0.7 && uCamPos.y > uFeet) col *= 1.0 - 0.36 * smoothstep(0.70, 0.50, uVeilLook.r) * smoothstep(uFeet, uFeet + 700.0, uCamPos.y) * smoothstep(-0.03, -0.18, rd.y);
  // (the clouds' picture is a third of the size of this one: a firm-edged cloud's rim is drawn in again, so it ends cleanly against the blue)
  // (only the rim itself: thin veils, and the shafts of light, stay as they are. rim is how much further than halfway a point is on its side; where nothing hangs at all there is nothing to do)
  cl.a = min(cl.a, 1.0);
  if (cl.a < 0.9999) {
    float left = 1.0 - cl.a, rim = uDrift.z * 4.0 * cl.a * (smoothstep(0.10, 0.90, cl.a) - cl.a);
    cl = vec4(cl.rgb * ((1.0 - rim) * min(left * 250.0, 1.0)), cl.a + rim * left);
    col = col * cl.a + cl.rgb;
  }
  // (under 0: before a front's wall. There it stands before the dark foot of the cloud and in the rain under it, not before the sunlit heads, nor from miles off anywhere but low: the heads stand behind and over the rain. And in the rain, which is drawn over it, twice as strong)
  if (uBow > 0.0) col += rainbow(rd); else if (uBow < 0.0 && uCamPos.y < 2000.0) { float under = smoothstep(0.20, 0.03, rd.y); col += rainbow(rd) * max((1.0 - cl.a) * exp(-2.4 * dot(cl.rgb, vec3(0.333))) * smoothstep(-3.2, -1.2, uFront.z), under * (0.40 + 0.60 * exp(-1.2 * dot(cl.rgb, vec3(0.333))))) * (1.0 + 1.3 * under * cl.a) * smoothstep(2000.0, 1100.0, uCamPos.y); }      // (from the height of the clouds its foot was a scrap of colours on a sunlit head)
  fragColor = vec4(col, 1.0);
}
`;

export const BLOOM_DOWN_FRAG = /* glsl */`
precision highp float;
in vec2 vUv;
out vec4 fragColor;
uniform sampler2D uTex;
uniform vec2 uTexel, uFrom;
uniform float uFirst;
const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);
void main() {
  vec3 a = texture(uTex, vUv).rgb, b = texture(uTex, vUv + uTexel * vec2(-1.0, -1.0)).rgb, c = texture(uTex, vUv + uTexel * vec2(1.0, -1.0)).rgb;
  vec3 d = texture(uTex, vUv + uTexel * vec2(-1.0, 1.0)).rgb, e = texture(uTex, vUv + uTexel * vec2(1.0, 1.0)).rgb;
  if (uFirst > 0.5) {
    const vec3 most = vec3(160.0); a = min(a, most); b = min(b, most); c = min(c, most); d = min(d, most); e = min(e, most);
    float la = dot(a, LUMA), lb = dot(b, LUMA), lc = dot(c, LUMA), ld = dot(d, LUMA), le = dot(e, LUMA);
    // (nearly all of a picture is darker than that: then there is nothing to weigh. Round 29)
    if (max(max(la, lb), max(max(lc, ld), le)) <= uFrom.x) { fragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }
    a *= smoothstep(uFrom.x, uFrom.y, la); b *= smoothstep(uFrom.x, uFrom.y, lb); c *= smoothstep(uFrom.x, uFrom.y, lc); d *= smoothstep(uFrom.x, uFrom.y, ld); e *= smoothstep(uFrom.x, uFrom.y, le);         // only what is brighter than the scene's whites blooms (src/grade.js)
    // weight down single very bright pixels so the sun and glints do not flicker
    float wa = 1.0 / (1.0 + dot(a, vec3(0.3))), wb = 1.0 / (1.0 + dot(b, vec3(0.3))), wc = 1.0 / (1.0 + dot(c, vec3(0.3)));
    float wd = 1.0 / (1.0 + dot(d, vec3(0.3))), we = 1.0 / (1.0 + dot(e, vec3(0.3)));
    fragColor = vec4((a * wa * 4.0 + b * wb + c * wc + d * wd + e * we) / (wa * 4.0 + wb + wc + wd + we), 1.0);
  } else {
    fragColor = vec4((a * 4.0 + b + c + d + e) / 8.0, 1.0);
  }
}`;

export const BLOOM_UP_FRAG = /* glsl */`
precision highp float;
in vec2 vUv, vSunAt;
in vec4 vGlare;
out vec4 fragColor;
uniform sampler2D uTex, uAdd;
uniform vec2 uTexel;
void main() {
  // four looks, each between four points, blur as nine looks at single points did
  vec2 h = uTexel * 0.5;
  vec3 s = texture(uTex, vUv + h).rgb + texture(uTex, vUv - h).rgb + texture(uTex, vUv + vec2(h.x, -h.y)).rgb + texture(uTex, vUv + vec2(-h.x, h.y)).rgb;
  s = s * 0.25 + texture(uAdd, vUv).rgb;
  // (round 31: the wide veil a strong sun lays over the whole picture, in the last of these small pictures: soft as it is, it was worked out at every point of the large one, 45 sums)
  if (vGlare.g > 0.0) { float r2 = dot(vSunAt, vSunAt); s += vGlare.rgb * (0.0011 / (r2 + 0.014) + 0.0009 * exp(-1.6 * sqrt(r2))); }
  fragColor = vec4(s, 1.0);
}`;

// How much of the sun's disc can be seen, worked out once for the whole picture (at its three corners, not for every pixel): twelve looks at the finished picture itself, so whatever is in the way (cloud, a peak,
// the wing, the canopy's frame) takes the glare away. For the last pass, and for the last step of the glow, which lays the wide veil of it.
const SUN_VERT = /* glsl */`
precision highp float;
in vec3 position;
out vec2 vUv, vSunAt;    // (vSunAt: from the sun, in heights of the picture)
out vec4 vGlare;         // the light it throws about in the lens, times how much of it shows; and the star it makes (0 to 1: Post.sunAt)
uniform sampler2D uHdr;
uniform vec2 uRes;
uniform vec4 uSun;       // where the sun is on the screen, how big its disc is (in heights of the screen), how clear the air before it (0 to 1)
uniform vec4 uSunGlare;  // its colour times the strength of the glare (0: none to be seen), and how bright its bare disc is in the picture
void sunSeen() {
  vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); vSunAt = (vUv - uSun.xy) * vec2(uRes.x / uRes.y, 1.0); vGlare = vec4(0.0);
  if (uSunGlare.w > 0.0) {
    float seen = 0.0, all = 0.0;
    for (int i = 0; i < 12; i++) {
      float a = float(i) * 2.39996, r = sqrt((float(i) + 0.5) / 12.0) * uSun.z;
      float l = min(dot(textureLod(uHdr, uSun.xy + r * vec2(cos(a) * uRes.y / uRes.x, sin(a)), 0.0).rgb, vec3(0.2126, 0.7152, 0.0722)) / uSunGlare.w, 1.0);
      seen += l; all += l * l;
    }
    seen /= 12.0; float edge = min(5.0 * (all / 12.0 - seen * seen), 1.0);      // (partly covered, not merely dim: thin cloud and haze make no star)
    vec2 rim = min(uSun.xy, 1.0 - uSun.xy);                // (it comes and goes softly at the edge of the picture)
    vGlare = vec4(uSunGlare.rgb * smoothstep(0.03, 0.75, seen) * smoothstep(0.0, 0.07, min(rim.x, rim.y)), uSun.w * (0.45 * smoothstep(0.55, 0.95, seen) + 0.55 * edge));
  }
}
`;
export const BLOOM_UP_VERT = SUN_VERT + /* glsl */`
uniform float uVeilK;    // 0 for all these pictures but the last; there one over the strength the glow is laid on with, so that the veil comes out as strong as it is
void main() { sunSeen(); vGlare.rgb *= uSun.w < 0.0 ? 0.0 : uVeilK; }      // (none inside a ball of fire: that light is another, glare() below)
`;

// The last pass's own corners: the same
export const FINAL_VERT = SUN_VERT + /* glsl */`
out float vIris;   // (how far the camera has opened for what it sees, 1 is not at all: the jet's probe measures it, PROBE_FRAG in jet.js)
uniform sampler2D uProbe;
uniform vec4 uHeat;      // (see FINAL_FRAG)
uniform vec3 uHeatWay;   // which way it streams on the screen, and how much longer than wide it is seen: round from behind, a long trail from the side
out vec2 vLens, vHeat;
out vec4 vGhosts;        // (from the middles of the two ghosts)
void main() {
  sunSeen();
  vec2 wide = vec2(uRes.x / uRes.y, 1.0); vLens = (vUv - 0.5) * wide / max(wide.x, 1.0); vec2 hot = (vUv - uHeat.xy) * wide / max(uHeat.z, 1e-4); vHeat = vec2(hot.x * uHeatWay.y - hot.y * uHeatWay.x, dot(hot, uHeatWay.xy) / max(uHeatWay.z, 1.0));
  vec2 m = (vUv - 0.5) * wide, s = (uSun.xy - 0.5) * wide; vGhosts = vec4(m + s * 0.42, m + s * 0.86);
  vec4 probe = textureLod(uProbe, vec2(0.5), 0.0);
  vIris = probe.a > 0.2 && probe.a < 0.9 ? 2.0 * probe.a : 1.0;
}`;

export const FINAL_FRAG = /* glsl */`
precision highp float;
in vec2 vUv;
in vec4 vGlare;
in float vIris;
in vec2 vLens;           // (from the middle of the picture, in its longer sides)
in vec2 vHeat;           // (from the shaking air's middle, in its widths)
in vec2 vSunAt;          // (from the sun, in heights of the picture)
in vec4 vGhosts;
out vec4 fragColor;
uniform sampler2D uHdr, uBloom, uNoise;
uniform float uExposure, uTime, uBloomStrength, uGrain, uStrain, uSharp, uCorner, uSat; uniform vec2 uDull;
uniform vec4 uCurve;     // the sky's grade (src/grade.js): black, power, contrast in the shade, contrast in the light
uniform vec3 uShade, uLight;
uniform vec2 uRes;
uniform vec4 uRing; uniform vec2 uRingAs;      // a shock wave that bends the light (src/traits.js): its middle and its radius as vLens has them, how much (w 0 is none); and from vLens to the picture's own numbers
uniform vec4 uHeat;      // the air shaking behind the jet's pipes (src/jet.js): where on the screen, how wide, how much; w 0 is none

vec3 agxContrast(vec3 x) {
  vec3 x2 = x * x, x4 = x2 * x2;
  return 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x - 0.00232;
}
// AgX tone curve (as in Blender and three.js), then the sky's grade: blacks, contrast, colour, a tint on shade and light.
vec3 tonemap(vec3 color) {
  // (into the curve's own colours: to Rec. 2020 and its inset, one matrix)
  const mat3 into = mat3(0.544812, 0.140419, 0.088817, 0.373797, 0.754108, 0.178860, 0.081381, 0.105397, 0.732315);
  const mat3 toSrgb = mat3(1.6605, -0.1246, -0.0182, -0.5876, 1.1329, -0.1006, -0.0728, -0.0083, 1.1187);
  const mat3 outset = mat3(1.1271005818144368, -0.1413297634984383, -0.14132976349843826,
                           -0.11060664309660323, 1.157823702216272, -0.11060664309660294,
                           -0.016493938717834573, -0.016493938717834257, 1.2519364065950405);
  float flame = smoothstep(0.84, 0.95, 1.0 - color.b / max(color.r, 1e-4)) * smoothstep(1.15, 1.9, color.r / max(color.g, 1e-4)) * smoothstep(0.08, 0.5, color.r);          // (FIRE, round 19: what burns keeps its colour. Orange came out salmon, by night pink: this curve pales whatever is bright, and the grade takes a quarter more. In the table: costs a frame nothing)
  color = into * color;
  color = clamp((log2(max(color, 1e-10)) + 12.47393) / 16.5, 0.0, 1.0);
  color = agxContrast(color);
  // (the black comes off with a soft foot, as film has: the darkest tones draw together and never all fall into one black)
  color -= uCurve.x;
  color = min(pow(0.5 * (color + sqrt(color * color + 0.0005)) / (1.0 - uCurve.x), vec3(uCurve.y)), 1.0);
  color += mix(uCurve.zzz, uCurve.www, color) * color * (1.0 - color) * (2.0 * color - 1.0);
  float l = dot(color, vec3(0.2126, 0.7152, 0.0722));
  // (and colour thins out toward the dark, as it does on film and in a sensor: with every black taken off all three alike, the sea at noon and the night's sky had no red left in them at all, which no photograph shows. LOOK, round 22)
  color = (l + mix(uSat * (1.0 - uDull.x * (1.0 - smoothstep(0.02, 0.50, l))), max(uSat, 1.35), flame) * (color - l)) * mix(uShade, uLight, smoothstep(0.0, 0.75, l));
  color = max(color, 0.0); color = sqrt(color * color + uDull.y * uDull.y);      // (and no black is quite black: a lens scatters a little of all the light over the whole picture)
  color = outset * color;
  color = pow(max(vec3(0.0), color), vec3(2.2));
  return clamp(toSrgb * color, 0.0, 1.0);
}
vec3 toDisplay(vec3 c) {
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}
// (how much film grain a tone carries: most in the dark of the picture, little in the light, none in black itself. In the table with the rest)
float grainOf(vec3 c) { float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); return mix(1.3, 0.28, smoothstep(0.05, 0.55, l)) * smoothstep(-0.02, 0.05, l); }
float hash12(vec2 p) {
  // (hash12 as everybody has it, whose third number is its first: said once. A quarter of its sums)
  vec2 q = fract(p * 0.1031), k = q + 33.33;
  q += q.x * (k.x + k.y) + q.y * k.x;
  return fract((q.x + q.y) * q.x);
}
// Edge smoothing (FXAA), done on a quick stand-in for the tone curve so bright edges are treated fairly.
const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);
// (a look at the picture on that scale, and how bright it is there, 0 to 1. The colour is left without the exposure: it was multiplied in at every look and divided out at the end)
vec3 lumaE;                // (LUMA times the exposure, once a point)
vec4 squashed(vec3 c) { float l = dot(c, lumaE), w = 1.0 / (1.0 + l); return vec4(c * w, l * w); }
vec4 squash(vec2 uv) { return squashed(texture(uHdr, uv).rgb); }
float bright(vec3 c) { float l = dot(c, lumaE); return l / (1.0 + l); }      // (the brightness alone)
float lens;                // (how far from the middle of the picture, in its longer sides, times itself)
vec3 smoothEdges(vec2 uv) {
  // (the four corners by the texture's own steps: nothing to work out for them)
  float nw = bright(textureOffset(uHdr, uv, ivec2(-1, -1)).rgb), ne = bright(textureOffset(uHdr, uv, ivec2(1, -1)).rgb), sw = bright(textureOffset(uHdr, uv, ivec2(-1, 1)).rgb), se = bright(textureOffset(uHdr, uv, ivec2(1, 1)).rgb), all4 = nw + ne + sw + se; vec4 m = squash(uv);
  float lo = min(min(nw, ne), min(sw, se)), hi = max(max(nw, ne), max(sw, se));
  // (JETS, round 27: one single point darker than all eight round it is never a thing, it is what one dot met of an edge, a gap or a wire thinner than itself: black beads along every rim of an
  // aircraft. It takes its four sides' mean. A thin line has a neighbour as dark as itself and stays. Four looks more, only where a point is darker than its four corners: hardly one in a hundred)
  if (m.w < lo - 0.004) {
    vec4 n = squashed(textureOffset(uHdr, uv, ivec2(0, -1)).rgb), s = squashed(textureOffset(uHdr, uv, ivec2(0, 1)).rgb), w = squashed(textureOffset(uHdr, uv, ivec2(-1, 0)).rgb), e = squashed(textureOffset(uHdr, uv, ivec2(1, 0)).rgb);
    m = mix(m, 0.25 * (n + s + w + e), smoothstep(0.004, 0.024, min(lo, min(min(n.w, s.w), min(w.w, e.w))) - m.w));
  }
  float lmin = min(m.w, lo), lmax = max(m.w, hi);
  // (a little sharper, from the same five looks; less in the light. Nothing is cut off at 1 here: a red or gold light has more than 1 of its
  // own colour in this scale, and cut there it lost nearly all its strength: the low sun, its road on the sea and a burner's heart came out dimmer than their rims.
  // And never more than a quarter darker than it was: a dark point between two glints went to black.
  // And never beyond what stands round it: no specks in lamps, no seams like a row of stitches, no salt on the sea. A point lighter or darker than all its neighbours comes half
  // of the way back to them, as no lens is as sharp as one point; and as every lens is best in its middle, the corners are a little soft.
  // All of it is worked out on the brightness alone, one number, and then the colour is made that much brighter or darker (round 31: it went away from its neighbours' colour before, for which all four of them were wanted in colour))
  float d = m.w - 0.25 * all4, y = max(m.w + uSharp * (1.0 - m.w) * d, 0.75 * m.w); y = 0.5 * (clamp(y, lmin, lmax) + clamp(y, lo, hi)) - m.w;
  y -= 1.5 * (1.0 - uCorner) * clamp(4.6 * lens - 0.36, 0.0, 1.0) * (d + y);
  vec3 outc = m.rgb * max(1.0 + y / max(m.w, 1e-5), 0.0);
  if (lmax - lmin > max(0.03, lmax * 0.12)) {
    float d1 = nw - se, d2 = ne - sw; vec2 dir = vec2(-d1 - d2, d1 - d2); vec2 far = abs(dir);
    // (only what is an edge: there the four corners differ by sides. Where they differ anyhow it is the grain of rock, grass or leaves, and smoothed along a direction that
    // changes from point to point all of that was combed into fur, eight points long)
    float clean = 0.5 * (far.x + far.y) / (lmax - lmin), edge = smoothstep(0.68, 0.92, clean);      // (1 for a clean edge, level, upright or slanting; 0.7 for grain, more or less: that is left alone, and spared the four looks)
    if (edge > 0.0) {
      // (round 18: and a long way along it only where the corners are of two kinds, this side and that. Grain has every shade between, and often enough looks like an edge: drawn eight points
      // long there, rock, trees and gravel were brush strokes)
      vec4 k4 = (vec4(nw, ne, sw, se) - lmin) / (lmax - lmin); float far8 = 1.2 + 6.8 * clamp((clean - 0.875) * 12.5, 0.0, 1.0) * clamp(1.80 - 8.0 * dot(k4, 1.0 - k4), 0.0, 1.0);
      dir = clamp(dir / (min(far.x, far.y) + max(all4 * 0.03125, 0.0078125)), vec2(-far8), vec2(far8)) / uRes;
      vec4 a = 0.5 * (squash(uv - dir * (1.0 / 6.0)) + squash(uv + dir * (1.0 / 6.0)));
      vec4 b = a * 0.5 + 0.25 * (squash(uv - dir * 0.5) + squash(uv + dir * 0.5));
      outc = mix(outc, (b.w < lmin || b.w > lmax) ? a.rgb : b.rgb, edge);
    }
  }
  return outc / max(1.0 - dot(outc, lumaE), 2e-3);
}
// The sun in the lens. Mostly a veil: hot close round it, thin over the whole picture, as any glass spreads a strong light. Only a bare small sun in clear air makes a
// star, and a short one: a scatter of fine streaks, no two alike, with six soft ones among them that widen outward; it flares up as the sun meets an edge. And two faint
// ghosts on the line through the middle. (The canopy's scratches and drops light up in its own glass: makeHood in src/cockpit-look.js.)
// (round 31: the wide veil itself, all of it but the hot spot close round the sun, is laid on in the glow's last picture: BLOOM_UP_FRAG)
vec3 glare() {
  vec2 p = vSunAt; float r2 = dot(p, p);
  if (vGlare.a < 0.0) { float l = sqrt(r2), t = textureLod(uNoise, p * 0.16 / (0.25 + l) + vec2(0.0, uTime * 0.9), 1.0).g; return vGlare.rgb * (0.0022 + 0.017 * smoothstep(0.12, 0.95, l + 1.5 * (t - 0.5)) * (0.45 + 1.1 * t)); }      // (inside a ball of fire: Moment._into)
  float k = 0.0;
  if (r2 < 0.16) {
    float r = sqrt(r2); k = 0.15 * exp(-r * 46.0);
    if (vGlare.a > 0.01) {
      vec2 d = p / max(r, 1e-4); float t = textureLod(uNoise, vec2(0.37, 0.61) + d * 0.031, 0.0).a;
      float x = dot(d, vec2(0.974, 0.225)), arm = x * (4.0 * x * x - 3.0); arm *= arm; arm *= arm; arm *= arm; arm *= arm; arm *= arm;      // (the cosine of three times the angle)
      k += vGlare.a * (arm * (0.25 + t) + 0.45 * t * t) * 0.30 * exp(-r * (30.0 - 12.0 * t)) * smoothstep(0.0, 0.02, r);
    }
  }
  vec3 g = vec3(k); vec2 a = vGhosts.xy, b = vGhosts.zw;
  if (dot(a, a) < 0.00337) g += vec3(0.0030, 0.0050, 0.0042) * smoothstep(0.058, 0.010, length(a));      // (each ghost only where it hangs)
  if (dot(b, b) < 0.0013) g += vec3(0.0052, 0.0030, 0.0016) * smoothstep(0.036, 0.004, length(b));
  return g * vGlare.rgb;
}
void main() {
  lens = dot(vLens, vLens); lumaE = LUMA * uExposure; float shake = 0.0; vec2 at = vUv; bool warm = uHeat.z > 0.5;
  // (behind a jet's pipes it races away; warm air over a runway, in the long lens of the take-off film, boils slowly in flat ripples: BASE)
  if (uHeat.w > 0.0) shake = uHeat.w * (warm ? exp(-5.0 * vHeat.y * vHeat.y) : 1.0 - dot(vHeat, vHeat));
  if (shake > 0.0) at += (texture(uNoise, warm ? vHeat * vec2(0.10, 0.44) + vec2(uTime * 0.03, -uTime * 0.21) : vHeat * 0.11 - vec2(0.0, uTime * 0.9)).rg - 0.5) * (warm ? vec2(0.55, 1.45) : vec2(1.0)) * shake;
  float pale = 0.0; if (uRing.w > 0.0) { vec2 q = vLens - uRing.xy; float r = length(q), b = (r - uRing.z) / (0.006 + 0.13 * uRing.z), e = exp(-b * b); at -= q / max(r, 1e-4) * uRingAs * (b * e * uRing.w); pale = 9.0 * uRing.w * e * e; }
  vec3 c = smoothEdges(at); c += c * pale;
  c += texture(uBloom, vUv).rgb * uBloomStrength;
  if (vGlare.g > 0.0) { vec3 l = glare(); if (vGlare.a < 0.0) l /= 1.0 + 16.0 * c.b; c += l; }      // (fire lights the smoke he is in, not the clear sky beyond it)
  // (inside a cloud: round 38 took out a mist that streamed from the middle of the screen, round 1's. A star behind the aircraft, the same in every cloud. The clouds' own pass has what there is to see in there)
  // corners fall off a little, like a real lens (by the square of the way out and its square again: no root, no smooth step)
  float fall = 1.0 - (1.0 - uCorner) * min(lens * (0.125 + 6.25 * lens), 1.0);
  // the pilot under a long hard pull (uStrain, 0 to 1): the colour drains and the edges of the picture close in
  if (uStrain > 0.003) { vec2 t = (vUv - 0.5) * vec2(2.0, 1.64); c = mix(c, vec3(dot(c, LUMA)), uStrain * 0.8) * (1.0 - 0.94 * uStrain * smoothstep(0.42, 1.12, length(t))); }
  c *= uExposure * vIris * fall;
  // the shoulder: what is very bright (the sun's road, a burner, cloud against the sun) is drawn together above 3 toward 14, in its own colour, so that it goes from gold to
  // white by degrees and keeps some form. The curve after it knows nothing beyond 16: all of that was one white patch
  float glow = dot(c, LUMA); if (glow > 3.0) c *= (3.0 + (glow - 3.0) / (1.0 + (glow - 3.0) / 11.0)) / glow;
  float grains;
  c = tonemap(c); c = toDisplay(c); grains = grainOf(c);
  // fine grain, as a camera has it (it hides the steps in a dim sky too)
  float g = hash12(gl_FragCoord.xy + fract(uTime) * 311.7) - 0.5;
  c += g * uGrain * grains;
  fragColor = vec4(c, 1.0);
}
`;
