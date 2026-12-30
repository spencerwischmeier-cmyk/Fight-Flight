// Small things by the thousand on a great land: bushes, stones, palms, tufts (AREA.scatter: { kind, per, where, size, colour?, reach? }). The chip lays them itself: round the eye lies a net of cells, and each cell
// throws the same dice every time (where in it, how large, whether at all: the picture `grows` says how thickly they lie there), and asks the land's own sum how high the ground is. The script says which patches of cells are in the picture:
// nothing is written, nothing is sent, and nothing is made while he flies. Each kind is two draws: the things, and the dark they throw on the ground. Out to `reach` metres they grow out of the ground; farther off the land's own
// shader has them as specks (land-shader.js, SPECKS).
import * as THREE from 'three';
import { AIR_GLSL } from '../air.js';
import { CLOUD_SUN, DAY_SHADE } from '../land-worn.js';
import { SEA_SUN, SEA_VEILS } from './cloud-sea.js';
import { BIG_PARS } from '../moment.js';
import { HEIGHTS_GLSL } from './heights.js';
import { LEAF_GLSL } from './leaves.js';

// a kind: its form (a stone; a card with one of the islands' pictures of trees; a palm: palmPicture, below), how high it is for its width, its colour (linear), how far off it is still laid
export const SHAPES = {
  bush: { form: 'pic', pics: [3, 3.5, 7, 7.5], high: 0.72, colour: [0.092, 0.088, 0.040], reach: 700 },
  tuft: { form: 'pic', pics: [6, 6.5], high: 0.75, colour: [0.24, 0.19, 0.085], reach: 380 },
  stone: { form: 'stone', high: 0.62, colour: null, reach: 620 },      // (no colour of its own: the bare rock's)
  // (trees: `size` is how wide the crown is. The pictures are the islands' own, art/trees-4.webp: 0 fir, 1 pine, 2 oak, 4 birch, 5 thorn, 8 a stand of firs, 8.5 of leaf trees, 11 and 11.5 the same with ground between them)
  // (a tree of a closed forest: its head stands half out of the roof of trees that the land itself is there, crowns.js; `size` is how wide it is)
  // (eight makes of them, MAKES below, each from the side and from above: a picture of their own, `makes`)
  crown: { form: 'crown', row: 0, pics: [0, 1, 2, 3], high: 1, colour: null, reach: 1150 },
  // (a giant that stands out of that roof, its crown fifteen metres over the others, hung with lianas, in flower, or dead and bleached; and what stands with its feet in a river: a curtain of leaves and lianas, reeds, mangroves on their roots near the sea.
  //  All three are in one picture, the country's `trees`: tools/bakejungle.py)
  giant: { form: 'crown', row: 2, pics: [0, 1, 2, 3], high: 1, colour: null, reach: 2600 },
  bank: { form: 'crown', row: 3, pics: [0, 1, 2, 3], high: 1, colour: null, reach: 1000 },
  // (a fir of the mountains: a card that faces the eye, its picture taken from as far above as he looks down on it; `size` is how HIGH it is. The country's own picture: tools/bakefirs.mjs, sixteen of them, each 12 m wide and 24 high)
  conifer: { form: 'crown', row: 4, pics: [0, 1, 2, 3], high: 1, colour: null, reach: 1000 },
  // (a country's own cards, with words of its own for them, AREA.looks: the Charterlands' autumn wood, its great trees, its hedges: charter-forest.js)
  wood8: { form: 'crown', row: 5, high: 1, colour: null, reach: 1150 }, great8: { form: 'crown', row: 5, high: 1, colour: null, reach: 2800 }, hedge8: { form: 'crown', row: 5, high: 1, colour: null, reach: 900 },
  palm: { form: 'palm', pics: [0, 1, 2, 3], high: 2.05, colour: [0.060, 0.082, 0.026], reach: 1500 },
  tree: { form: 'pic', pics: [2, 2, 5], high: 1.15, colour: [0.041, 0.047, 0.016], reach: 1500 }, fir: { form: 'pic', pics: [0, 0, 1], high: 1.7, colour: [0.028, 0.040, 0.017], reach: 1500 },
  birch: { form: 'pic', pics: [4], high: 1.65, colour: [0.050, 0.052, 0.018], reach: 1500 }, wood: { form: 'pic', pics: [8.5, 11.5, 10.5], high: 0.55, colour: [0.030, 0.036, 0.013], reach: 3000 }, firwood: { form: 'pic', pics: [8, 11, 10], high: 0.55, colour: [0.021, 0.030, 0.013], reach: 3000 },
};

// What makes a closed forest is made of (tools/bakejungle.py draws them in this order): how wide the small and the great ones of it are, what tones its leaves have (leafOf in leaves.js), and how many in a hundred it is of the wood at large
//          a broad one, a small dense one, feathery plates, great leaves on open boughs, one grown over with creepers, palms, a half bare one, bamboo
export const MAKES = [[16, 28, 0.10, 0.80, 28], [9.5, 15, 0.02, 0.30, 20], [13, 23, 0.62, 0.86, 11], [12, 17, 0.55, 0.90, 9], [12, 20, 0.25, 0.70, 15], [12, 17, 0.30, 0.52, 6], [12, 19, 0.91, 0.97, 2], [12, 18, 0.66, 0.84, 9]];
const GREAT = [[0.20, 0.78], [0.40, 0.84], [0.62, 0.93], [0.05, 0.45]], sum = MAKES.reduce((a, m) => a + m[4], 0), upTo = MAKES.map((m, k) => MAKES.slice(0, k + 1).reduce((a, q) => a + q[4], 0) / sum), gl = v => Number(v).toFixed(4);
const MAKES_GLSL = `${LEAF_GLSL}const vec4 MAKE[8] = vec4[8](${MAKES.map(m => `vec4(${m.slice(0, 4).map(gl).join(', ')})`).join(', ')}); const float UPTO[8] = float[8](${upTo.map(gl).join(', ')}); const vec2 GREAT[4] = vec2[4](${GREAT.map(g => `vec2(${g.map(gl).join(', ')})`).join(', ')}); const int WETS[4] = int[4](5, 5, 7, 3);`;
const TILES = 120, MANY = 240, SIDE = 6;                 // patches in the picture at most (of crowns MANY: a forest is made of them); cells a side of one
const HEAD = /* glsl */`
#ifndef TILES
#define TILES 120
#endif
#ifndef MISTHIGH
#define MISTHIGH 45.0
#endif
precision highp float; precision highp int;
uniform vec3 uEye; uniform vec4 uCells, uTiles[TILES / 2];      // (uCells.z: metres to a cell. uTiles: the first cells, east and south, of the patches of 6 by 6 that are in the picture, two to each)
uniform float uMistK; uniform vec4 uSize; uniform float uWhich, uHalf, uHigh, uReachOut;
uniform sampler2D uGrows, uShade, uOpen, uWeather, uSkyLut, uNoise, uLean;
uniform vec3 uDrift, uSunDir, uSunLow, uSunHigh, uAmbSky; uniform vec2 uSunAz; uniform float uShadeLow, uSunK, uHazeB, uTime, uAmbK, uFill; uniform vec4 uDayK;
#define DAY_K uDayK.z
#define SHADE_GREY 0.58
uniform vec3 uBounce;      // (the colour of the open ground, if the country says it among its uniforms: in the sun it lights what stands on it from below)
${CLOUD_SUN}${SEA_SUN}${DAY_SHADE}${HEIGHTS_GLSL}${AIR_GLSL}${BIG_PARS}
vec3 skyLow(vec2 d, float e) { float u = acos(clamp(dot(d / max(length(d), 1e-4), uSunAz), -1.0, 1.0)) * 0.31830989; return textureLod(uSkyLut, vec2(u * (127.0 / 128.0) + 0.5 / 128.0, sqrt(e * 0.63661977) * (63.0 / 64.0) + 0.5 / 64.0), 0.0).rgb; }
uvec3 dice(uvec3 v) { v = v * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; return v; }
vec3 throwOf(ivec2 c, int k) { return vec3(dice(uvec3(uint(c.x + 32768), uint(c.y + 32768), uint(k))) & 65535u) / 65535.0; }
// whether anything stands in this cell; where, how wide, and three more throws
#ifdef LISTED
attribute vec4 aTree;      // (one that somebody has set down himself, plant() below: metres from the country's middle, how high the middle of its head is, how wide it is)
#endif
bool stands(out vec2 at, out float wide, out vec3 own) {
#ifdef LISTED
  at = aTree.xy; wide = aTree.w; own = fract(sin(vec3(dot(at, vec2(12.71, 31.17)), dot(at, vec2(26.95, 18.33)), dot(at, vec2(41.92, 37.19)))) * 4375.85); return true;
#endif
  int patch1 = gl_InstanceID / 36, in1 = gl_InstanceID % 36; vec4 two = uTiles[patch1 / 2]; ivec2 c = ivec2((patch1 & 1) == 0 ? two.xy : two.zw) + ivec2(in1 % 6, in1 / 6); int dice1 = (int(uWhich) + (uSize.z > 0.5 ? 4 : 0)) * 2; vec3 a = throwOf(c, dice1); own = throwOf(c, dice1 + 1);
  at = (vec2(c) + 0.08 + 0.84 * a.xy) * uCells.z; if (max(abs(at.x), abs(at.y)) > uHalf - 700.0) return false;
  vec2 d = at - uEye.xz; float far = length(vec3(d, uEye.y)); if (far > uReachOut || dot(d, vec2(-viewMatrix[0][2], -viewMatrix[2][2])) < -30.0 - abs(uEye.y)) return false;
  vec4 g = textureLod(uGrows, at / (2.0 * uHalf) + 0.5 + 1.0 / uGrid.w, 0.0); if (a.z >= g[int(uWhich)]) return false;
  wide = mix(uSize.x, uSize.y, own.x * own.x) * smoothstep(1.0, 0.82, far / uReachOut); return wide > 0.02;
}
`;
export const BODY_VERT = HEAD + /* glsl */`
#if defined(CROWN) && CROWN != 4
${MAKES_GLSL}
varying vec3 vLeaf; uniform vec3 uColour; uniform vec2 uVeilRes;
#endif
#ifdef STONE
#define LOWLY 1.0
#define LOWER false
#elif defined(CROWN)
#define LOWLY 1.0
#define LOWER false
#elif defined(PALM)
#define LOWLY 1.1
#define LOWER false
#else
#define LOWER kind == 3.0 || kind > 5.5
#define LOWLY 1.35      // (low things have the bright ground all round them)
#endif
uniform float uPicOf[4]; varying vec3 vFrom, vLit, vAmb, vLeft, vAir, vOwn, vSun, vTop; varying vec4 vPic; varying vec2 vUv; varying float vTone;
#ifdef CROWN
varying float vCov;
#endif
void main() {
  vec2 at; float wide, hung = -1e4; vec3 own; if (!stands(at, wide, own)) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
#if defined(CROWN) && CROWN == 3
  // (it goes to the water's edge, wherever that is near: the picture of shores says how far and which way. One that finds none is not there)
  { vec2 q = at / (2.0 * uHalf) + 0.5 + 1.0 / uGrid.w; float d = 24.0 / (2.0 * uHalf), s0 = (textureLod(uOpen, q, 0.0).g - 0.50196) * 255.0; vec2 g = vec2(textureLod(uOpen, q + vec2(d, 0.0), 0.0).g - textureLod(uOpen, q - vec2(d, 0.0), 0.0).g, textureLod(uOpen, q + vec2(0.0, d), 0.0).g - textureLod(uOpen, q - vec2(0.0, d), 0.0).g) * 5.3125;
    float l = length(g); if (l < 0.25) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; } g /= l; at += g * (2.0 + 6.0 * own.z - s0) / max(l, 0.6); if ((textureLod(uOpen, at / (2.0 * uHalf) + 0.5 + 1.0 / uGrid.w, 0.0).g - 0.50196) * 255.0 > 13.0) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }      // (one that was sent past its bank stood by itself in the river)
   
    // (every other one hangs in the wall behind and above those: curtains of lianas and heads that lean out over the water, or the wall over the first row is a painted slope)
    float foot0 = landAt(at + g * 8.0), top0 = landAt(at - g * 40.0); bool up0 = fract(own.x * 11.7 + own.z * 5.1) < 0.5; if (top0 - foot0 < (up0 ? 16.0 : own.y < 0.18 ? -9.0 : 8.0)) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }      // (where no forest stands behind them they were a row of dots along a beach: one in six is enough)
    if (up0) { at -= g * (9.0 + 14.0 * own.y); hung = mix(foot0, top0, 0.24 + 0.46 * own.y); } }
#endif
  float ground = hung > -1e3 ? hung : landAt(at);
#ifdef LISTED
  ground = aTree.z;
#elif defined(CROWN) && CROWN == 0
  // (at the edge of the forest over a river the heights, a point every twenty metres, slope down to the water. The trees do not: they stand as high there as those behind them, or their lower halves were cut off by the river)
  { vec2 q = at / (2.0 * uHalf) + 0.5 + 1.0 / uGrid.w; float s0 = (textureLod(uOpen, q, 0.0).g - 0.50196) * 255.0; if (s0 > -36.0) { if (s0 > -8.0) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; } float d = 24.0 / (2.0 * uHalf); vec2 g = vec2(textureLod(uOpen, q + vec2(d, 0.0), 0.0).g - textureLod(uOpen, q - vec2(d, 0.0), 0.0).g, textureLod(uOpen, q + vec2(0.0, d), 0.0).g - textureLod(uOpen, q - vec2(0.0, d), 0.0).g); ground = max(ground, landAt(at - g / max(length(g), 1e-3) * (38.0 + s0)) - 1.5); } }
#endif
  float high = wide * uHigh * (0.8 + 0.4 * own.y); vec3 foot = vec3(at.x - uEye.x, ground - cameraPosition.y, at.y - uEye.z), from;
#ifdef STONE
  float turn = own.z * 6.2832, c = cos(turn), s = sin(turn); vec3 q = position * (0.78 + 0.44 * fract(own.yzx * 7.3 + position.zxy * 3.1)); q.xz *= vec2(1.0, 0.62 + 0.5 * own.y);
  from = foot + vec3((c * q.x - s * q.z) * wide * 0.5, (q.y * 0.5 + 0.30) * high, (s * q.x + c * q.z) * wide * 0.5); vUv = q.xz;
#elif defined(CROWN)
#if CROWN != 4
  vec2 at8 = cameraPosition.xz + foot.xz; vec3 slow1 = vec3(textureLod(uNoise, at8 / 2900.0, 1.0).r, textureLod(uNoise, at8 / 790.0 + 0.37, 0.0).g, textureLod(uNoise, (at8 + ground * vec2(0.30, 0.20)) / 330.0, 0.0).r); vec4 open1 = textureLod(uOpen, at / (2.0 * uHalf) + 0.5 + 1.0 / uGrid.w, 0.0); vec2 ws1 = (textureLod(uLean, at / (2.0 * uHalf) + 0.5 + 0.5 / uGrid.w, 0.0).rg - 0.50196) * 2.00787; ws1 *= abs(ws1) * 6.0;
  vec4 grows1 = standOf(slow1.x, slow1.y, slow1.z, open1.b * smoothstep(0.10, 0.04, 1.0 - inversesqrt(1.0 + dot(ws1, ws1)))); if (open1.g > 0.2667) grows1.zw = vec2(0.0);      // (as the land has it, delta-roof.js: no bog on a slope, and none nor a creek within sixty metres of a river. The trees did not know that, and there were bald dark humps along every bank)
  float tone1 = 0.35 + 0.42 * own.z;
#ifndef LISTED
  if (dot(ws1, ws1) > 3.4 && open1.g < 0.2667) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }      // (on a wall of rock a round head by itself hung there like a ball)
#endif
#endif
  vec3 in1 = normalize(foot), right = normalize(vec3(-in1.z, 0.0, in1.x) + 1e-5), up = cross(right, in1); float pick1 = fract(own.x * 7.13 + own.y * 3.71), down1 = smoothstep(0.42, 0.66, -in1.y + 0.10 * (own.z - 0.5)), row1 = float(CROWN);
#if CROWN == 0
  // (a round head: from wherever it is seen it turns to the eye, and lies a little nearer than its place, or the roof it stands in would cut it)
  // (which make: by the dice, and by what grows here. No tree stands in a creek)
#ifndef LISTED
  if (grows1.z > 0.5 || grows1.w > 0.5 || (grows1.y > 0.5 && fract(own.z * 17.3) < 0.30)) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
#endif
  int make1 = 0; while (make1 < 7 && pick1 > UPTO[make1]) make1++; if (fract(pick1 * 13.7) < 0.55 * grows1.x) make1 = WETS[int(fract(pick1 * 57.3) * 3.999)]; else if (make1 > 4 && make1 != 6 && grows1.y > 0.5) make1 = 0;
#ifdef LISTED
  if (make1 == 5 || make1 == 6) make1 = 1;
#else
  wide *= mix(MAKE[make1].x, MAKE[make1].y, pow(own.x, 1.7)) / mix(uSize.x, uSize.y, own.x * own.x) * (1.0 + 0.30 * grows1.y);
#endif
#ifdef LISTED
  from = foot - in1 * wide * 0.15
#else
  from = foot + vec3(0.0, (-0.07 + 0.17 * own.y + 0.26 * pow(own.y, 9.0)) * wide, 0.0) - in1 * wide * 0.36
#endif
  + (right * position.x + up * position.y) * wide * 0.5; float col1 = float(make1 % 4); row1 = float(make1 / 4); tone1 = mix(MAKE[make1].z, MAKE[make1].w, own.z);
#elif CROWN == 2
  // (a giant: upright, its trunk in the roof)
  if (max(grows1.z, grows1.w) > 0.5) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
  up = normalize(mix(vec3(0.0, 1.0, 0.0), up, 0.85 * smoothstep(0.25, 0.75, -in1.y))); from = foot + vec3(0.0, (0.10 + 0.13 * own.y) * wide, 0.0) - in1 * wide * 0.20 + (right * position.x + up * position.y) * wide * 0.5; float col1 = pick1 < 0.38 ? 0.0 : pick1 < 0.70 ? 1.0 : pick1 < 0.88 ? 2.0 : 3.0;
  // (three in four are no giants but heads that stand a little over the others: they break the roof as far as he sees single trees)
  row1 = fract(own.x * 3.17 + own.z * 5.3) < 0.74 ? 0.0 : 2.0; if (row1 < 1.0) { col1 = floor(pick1 * 3.999); from.y -= (0.06 + 0.10 * own.z) * wide; } { vec2 g1 = GREAT[int(row1 < 1.0 ? col1 : fract(pick1 * 9.1) * 3.999)]; tone1 = mix(g1.x, g1.y, own.z); }
#elif CROWN == 4
  // (0: from the side, 1: from half above, 2: from above, and between two of them one goes over into the other. High up they are smaller, and more of them bent, dead, or old stone pines, which there are from the side only)
  float seen1 = degrees(asin(clamp(-in1.y, 0.0, 1.0))), rows1 = clamp(seen1 < 38.0 ? (seen1 - 8.0) / 30.0 : 1.0 + (seen1 - 38.0) / 34.0, 0.0, 1.999), col1 = pick1 < 0.46 ? 0.0 : pick1 < 0.78 ? 1.0 : 2.0; row1 = floor(rows1); down1 = smoothstep(0.30, 0.70, fract(rows1)); wide *= mix(0.52, 1.0, smoothstep(1960.0, 1640.0, ground));
  if (in1.y > 0.0) up = normalize(mix(up, vec3(0.0, 1.0, 0.0), 0.8)); from = foot + vec3(0.0, 0.47 * wide, 0.0) - in1 * wide * 0.10 + (right * position.x * 0.273 + up * position.y * 0.545) * wide;
  vec2 at9 = cameraPosition.xz + foot.xz; float gold1 = smoothstep(0.50, 0.64, textureLod(uNoise, at9 / 610.0 + 0.23, 0.0).g) * smoothstep(1050.0, 1500.0, ground) > 0.35 + 0.65 * own.z ? 1.0 : 0.0; gold1 = max(gold1, 0.15 * smoothstep(0.50, 0.60, textureLod(uNoise, at9 / 610.0 + 0.23, 0.0).g + 0.10 * (own.z - 0.5)) * smoothstep(1300.0, 950.0, ground)); if (gold1 > 0.5) col1 = 3.0; else if (seen1 < 26.0 && fract(own.x * 5.3 + own.z * 9.1) < 0.05 + 0.55 * smoothstep(1600.0, 1880.0, ground)) { row1 = 3.0; down1 = 0.0; col1 = floor(own.z * 3.999); if (col1 == 1.0 && own.y > 0.3) col1 = 3.0; }
#else
  // (what stands in the water at a bank: a card on its foot)
  up = normalize(mix(vec3(0.0, 1.0, 0.0), up, 0.55 * smoothstep(0.15, 0.70, -in1.y))); from = foot + up * (position.y * 0.5 + 0.485) * wide - in1 * wide * 0.16 + right * position.x * wide * 0.5; float col1 = ground < 4.5 ? (pick1 < 0.80 ? 0.0 : 3.0) : pick1 < 0.10 ? 2.0 : 0.0; if (hung > -1e3 || (ground >= 4.5 && pick1 >= 0.10)) { row1 = 0.0; col1 = floor(own.y * 3.999); }      // (heads that lean out. The curtain of lianas is a square, and dark: along a river it was a row of black boxes)
#endif
  vUv = position.xy; vPic = vec4(col1, down1, row1, own.y < 0.5 ? 1.0 : -1.0); vSun = vec3(dot(uSunDir, right), dot(uSunDir, up), dot(uSunDir, cross(right, up))); vTop = vec3(0.0, up.y, cross(right, up).y);
#else
  // (a card that faces the eye, and leans back for whoever looks down on it)
  vec3 in1 = normalize(foot), right = normalize(vec3(-in1.z, 0.0, in1.x) + 1e-5), up = normalize(mix(vec3(0.0, 1.0, 0.0), cross(right, in1), 0.75 * smoothstep(0.10, 0.80, -in1.y)));
  vec2 card = vec2(position.x, position.y * 0.5 + 0.5); from = foot + right * card.x * wide * 0.5 + up * (card.y - 0.09) * high; vUv = card; vSun = vec3(dot(uSunDir, right), uSunDir.y, -dot(uSunDir.xz, normalize(in1.xz + 1e-5)));
  float pic = uPicOf[int(own.y * 3.999)], top = fract(pic) > 0.4 ? 1.0 : 0.0, kind = floor(pic); vPic = vec4(kind, (LOWER) ? 0.485 : 0.985, 0.004 + 0.508 * top, own.x < 0.5 ? 1.0 : -1.0);
#endif
  vFrom = from; vOwn = own;
#if defined(CROWN) && CROWN != 4
  // (its colour: by its make and its age, and by what grows here, as the land's roof has it. One in a hundred is in flower, dull from up here)
  vLeaf = uColour * leafOf(tone1) * standTint(grows1, slow1.z) * (0.86 + 0.28 * fract(own.z * 7.31)); if (fract(own.x * 91.7 + own.y * 37.3) < 0.010) vLeaf = mix(vLeaf, own.y < 0.5 ? vec3(0.105, 0.074, 0.030) : vec3(0.098, 0.056, 0.046), 0.45);
  vLeaf = mix(vLeaf, dot(vLeaf, vec3(0.30, 0.60, 0.10)) * vec3(0.42, 0.52, 0.55), 0.36 * smoothstep(6.5, 10.0, uAmbK));      // (by night no eye sees much green)
#endif
#if defined(CROWN) && CROWN == 4
  vOwn = vec3(0.75 * smoothstep(1800.0, 2130.0, ground + 160.0 * (own.x - 0.5)), gold1, own.z);      // (the snow on it; a larch in October)
#endif
  vec3 w = cameraPosition + from; float dist = length(from); vec2 uv = at / (2.0 * uHalf) + 0.5 + 0.5 / uGrid.w; float open = textureLod(uOpen, uv + 0.5 / uGrid.w, 0.0).r, sun = clamp((textureLod(uShade, uv, 0.0).r - 0.50196) / 0.03 + 0.5, 0.0, 1.0); vec2 sea1 = seaOver(w, cloudSun(w.xz)); sun *= sea1.x; if (uBigAt.w > 0.0) sun *= bigShade(w, uSunDir).x;
  // (lit as the islands' trees are, trees.js: the last red of the sun softened, and with a low sun more of the sky, for the eye gets used to the dark)
  vec3 sunE = mix(uSunLow, uSunHigh, clamp(ground / 1400.0, 0.0, 1.0)) * uSunK; float late = uDayK.w; sunE = mix(sunE, dot(sunE, vec3(0.30, 0.60, 0.10)) * vec3(1.32, 0.96, 0.64), 0.55 * late);
  vLit = sunE * (sun * 0.3183); vAmb = (uAmbSky * 1.61 + vec3(0.8, 0.95, 1.15) * (uFill * 0.72)) * (uAmbK * mix(0.45, 1.0, open) * (1.0 + 1.5 * late)); vAmb = dayShade(vAmb, sunE, 0.75, open, sun) * LOWLY; 
#if defined(CROWN) && CROWN == 4
  vAmb *= mix(vec3(2.63, 2.15, 1.64), vec3(1.0), clamp((textureLod(uShade, uv, 0.0).r - 0.50196) / 0.03 + 0.5, 0.0, 1.0));      // (a wood in the shade of a mountain is not black: the wall across the valley is in the light. The land has the same: peaks-ground.js)
#endif
#ifdef CROWN
  vAmb *= mix(vec3(1.0), vec3(0.80, 0.97, 1.24), smoothstep(6.5, 10.0, uAmbK));      // (leaves by night, and under a closed sky, as the land has them: land-shader.js)
  { vec3 grey = vec3(0.30, 0.60, 0.10); vCov = smoothstep(1.1, 0.35, dot(uSunHigh, grey) * uSunK * max(uSunDir.y, 0.15) / max(dot(uAmbSky, grey) * uAmbK * 3.0, 1e-5));
    float thin9 = 0.6 * textureLod(uNoise, w.xz / 9100.0 + uTime * vec2(0.00045, 0.00020), 0.0).r + 0.4 * textureLod(uNoise, w.xz / 3700.0 + uTime * vec2(0.0009, 0.0003), 0.0).g; thin9 = (CROWN == 4 ? 1.45 : 1.02) * smoothstep(0.46, 0.64, thin9) - 0.24; float tw9 = max(dot(from.xz / max(length(from.xz), 1e-3), uSunAz), 0.0); tw9 *= tw9; vAmb *= (1.0 + vCov * (thin9 + 1.15 * tw9 * tw9 * smoothstep(300.0, 3500.0, dist))) * mix(vec3(1.0), vec3(1.08, 1.03, 0.86), vCov * clamp(thin9 + 0.24, 0.0, 1.0)); }
#endif
  vAmb += uBounce * sunE * (max(uSunDir.y, 0.0) * sun * 0.22); vTone = 0.72 + 0.56 * own.z;
  float haze = uHazeB * airShare(cameraPosition.y, ground); vLeft = airLeft(haze * dist, thinAir(dist, cameraPosition.y)); vAir = airColor(skyLow(from.xz, 0.004), uAmbSky, dist, uSunDir.y); vAmb = seaLit(vAmb, sea1.y); vAir = seaLit(vAir, sea1.y);
#ifdef MISTY
  // (the mist in the valleys, as the land has it: land-shader.js; what stands in it stands half out of it)
  { vec4 at4 = textureLod(uOpen, uv + 0.5 / uGrid.w, 0.0); float lies = at4.b * mix(0.6, 1.0, smoothstep(10.0, 40.0, abs(at4.g - 0.502) * 255.0)), wisp = 0.55 * textureLod(uNoise, w.xz / 1300.0 + uTime * vec2(0.0011, 0.0004), 0.0).r + 0.45 * textureLod(uNoise, w.xz / 390.0 - uTime * vec2(0.0019, -0.0008), 1.0).g; float clear8 = exp(-min(MISTHIGH / max(abs(from.y) / dist, 0.02), min(dist, 380.0)) * smoothstep(0.34, 0.80, lies * 0.62 + wisp * 0.72) * lies * uMistK * MISTY); vLeft *= clear8;
#if defined(CROWN) && CROWN != 4
    // (and toward a low sun it shines, for the trees as for the land behind them: without that they were blue bushes on a golden plain)
    float low8 = max(dot(from / dist, uSunDir), 0.0); vAir = mix(vAir, vAir * (0.92 + 0.42 * late) + sunE * (sun * (0.012 + 0.04 * low8 * low8 * low8)), 1.0 - clear8);
#endif
  }
#endif
#if defined(CROWN) && CROWN != 4
  vTone = log2(1000.0 * dist / (wide * projectionMatrix[1][1] * uVeilRes.y));      // (how many points of the picture of its leaves lie under one of ours, as a power of two: below)
#endif
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * from, 1.0);
}`;
export const BODY_FRAG = /* glsl */`
#if defined(CROWN) && CROWN == 4
#define FINER -0.9
#define SHARP 1.25
#define LEAST 0.22
#define THROUGH vec3(1.55, 1.30, 0.42)
#else
#define FINER -0.3      // (at -0.6 it was as sharp again as one sees and cost three in a hundred of the whole picture: round 39)
#define SHARP 0.95
#define THROUGH vec3(1.18, 1.06, 0.44)
#define LEAST 0.50      // (a crown is one thing with a little dark in it, no heap of lit balls)
#endif
#ifdef PALM
#define ACROSS 4.0
#else
#define ACROSS 12.0
#endif
precision highp float; uniform sampler2D uNoise, uCloudTex, uPics, uCrowns; uniform vec3 uSunDir, uColour; uniform vec2 uVeilRes; uniform float uCloudLow;${SEA_VEILS}
varying vec3 vFrom, vLit, vAmb, vLeft, vAir, vOwn, vSun, vTop; varying vec4 vPic; varying vec2 vUv; varying float vTone;
#ifdef CROWN
varying float vCov;
#if CROWN != 4
varying vec3 vLeaf;
#endif
#endif
void main() {
  vec3 alb = uColour * vTone, col;
#ifdef STONE
  vec3 N = normalize(cross(dFdx(vFrom), dFdy(vFrom))); if (dot(N, vFrom) > 0.0) N = -N; float n = texture2D(uNoise, vUv * 0.21 + vOwn.xy).g; alb *= 0.72 + 0.56 * n;
  col = alb * (vLit * max(dot(N, uSunDir), 0.0) + vAmb * (0.62 + 0.38 * N.y));
#elif defined(CROWN)
  // (four trees by four, looked at from the side and, whoever looks down on them, from above; red and green which way the leaves face, blue how much sky they see)
  vec2 at1 = vec2((vPic.x + 0.5 + vUv.x * 0.494 * vPic.w) / 4.0, (vUv.y * 0.494 + 0.5 + floor(vPic.z + 0.5)) / 4.0); vec4 t = texture2D(uPics, at1, FINER);      // (a little finer than the chip would take: leaves, not velvet; what glitters of it is cut by the outline)
#if CROWN == 0
  if (vPic.y > 0.0) t = mix(t, texture2D(uPics, at1 + vec2(0.0, 0.5), FINER), vPic.y);
#elif CROWN == 4
  if (vPic.y > 0.0) t = mix(t, texture2D(uPics, at1 + vec2(0.0, 0.25), -0.9), vPic.y);
#else
#if CROWN == 3
  if (vPic.z < 0.5)
#endif
  if (vPic.y > 0.0) t = mix(t, texture2D(uPics, vec2(at1.x, (vUv.y * 0.494 + 1.5) / 4.0), FINER), vPic.y);
#endif
#if CROWN != 4
  // (from near by one point of the picture covers several of ours: there every clump of leaves is a small tree of the country's own picture of the forest, with its light side and the dark between them, and no edge is cut out with scissors)
  float near8 = smoothstep(2.0, 0.7, vTone); if (near8 > 0.0 && t.a > 0.08) { vec4 m8 = textureLod(uCrowns, vUv * vec2(0.42, 0.50) + vOwn.xy * 7.0, max(vTone, 0.0)) - vec4(0.498, 0.498, 0.46, 0.5); t.b += near8 * 0.62 * m8.b; t.rg += near8 * 0.72 * m8.rg * vec2(vPic.w, 1.0); t.a += near8 * 0.36 * m8.b * smoothstep(0.98, 0.50, t.a); }
#endif
  if (t.a < 0.36) discard;
  vec2 n2 = (t.rg - 0.498) * 2.0; n2.x *= vPic.w; vec3 n = normalize(vec3(n2, sqrt(max(1.0 - dot(n2, n2), 0.05))) + vTop * 0.30); float tone = vOwn.z, up1 = dot(n, vTop), sky1 = t.b, tall1 = vUv.y * vTop.y + 0.7 * vTop.z;
  float thin = 1.0;
#if CROWN != 4
  alb = vLeaf;
#endif
#if CROWN == 2
  if (vPic.z > 1.0) { float bark = (1.0 - smoothstep(0.08, 0.13, abs(vUv.x))) * (1.0 - smoothstep(0.0, 0.12, vUv.y)) * step(-0.74, vUv.y) * (1.0 - vPic.y); if (vPic.x > 2.5) { alb = vec3(0.052, 0.047, 0.040); thin = 0.2; } alb = mix(alb, vec3(0.120, 0.108, 0.086) * mix(1.0, 0.34, step(vPic.x, 2.5)), bark); thin *= 1.0 - bark; }      // (a stem under a living crown stands in its shade: lit as the leaves are it was a white post)
#elif CROWN == 4
  alb = mix(uColour * mix(vec3(0.78, 0.92, 1.06), vec3(1.22, 1.10, 0.84), fract(tone * 7.31)), vec3(0.200, 0.132, 0.030), 0.85 * vOwn.y); if (vPic.z > 2.5 && abs(vPic.x - 1.0) < 0.1) { alb = vec3(0.19, 0.175, 0.155); thin = 0.1; }
  alb = mix(alb, vec3(0.50, 0.53, 0.57), vOwn.x * 0.75 * smoothstep(0.30, 0.75, sky1) * smoothstep(-0.10, 0.45, up1));
#elif CROWN == 3
  if (vPic.z > 2.5) { if (vPic.x < 0.5) alb = mix(alb * vec3(0.92, 0.96, 0.80), vec3(0.115, 0.085, 0.055), smoothstep(-0.12, -0.34, vUv.y)); else if (vPic.x > 2.5) alb *= vec3(1.05, 1.02, 0.85); }
#endif
  // (the sun gets to what sees the sky; through thin leaves it shines on, yellow, toward whoever looks into it)
  { float reach1 = smoothstep(0.10, 0.62, sky1), hang = smoothstep(-1.0, 0.0, tall1 + 0.35 * sky1), d1 = dot(n, vSun), into = max(-vSun.z, 0.0);
    sky1 = clamp(0.5 + (sky1 - 0.5) * SHARP, 0.0, 1.1); col = alb * (LEAST + (1.34 - LEAST) * sky1) * (vLit * (max(d1 * 0.86 + 0.14, 0.0) * 1.25 * reach1 * hang) + vAmb * ((0.62 + 0.42 * up1) * max(1.0 + vCov * 0.75 * d1, 0.3)) * (0.34 + 1.10 * sky1) * (0.62 + 0.50 * hang)) + alb * THROUGH * vLit * (thin * (0.10 + 0.95 * into * into) * smoothstep(0.30, 0.85, sky1) * hang * 0.55); }
#else
  float l; vec3 c = vec3(1.0);
  vec2 at1 = vec2((vPic.x + 0.5 + vUv.x * 0.485 * vPic.w) / ACROSS, vUv.y * vPic.y + vPic.z); vec4 t = texture2D(uPics, at1); if (t.a < 0.36) discard;
  // (a bush does not end in a ruled line: its foot goes into the ground here deeper, there less)
  if (vPic.y < 0.6 && vPic.x < 7.5 && vUv.y < 0.03 + 0.14 * vUv.x * vUv.x + 0.06 * abs(sin(vUv.x * 9.0 + vOwn.z * 31.0))) discard;
  c = t.rgb * t.rgb * 10.0; float bright = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(bright), c, 0.45); l = min(0.12 + 0.30 * bright, 0.95);
  // (round, and every bough lit from its own top: around.js has the same)
  vec3 n = normalize(vec3(vUv.x * 0.62 + (l - 0.4) * 0.9, 0.30 + 0.9 * l, 0.75)); float sun = max(dot(n, vSun), 0.0) * (0.34 + 1.20 * l) * mix(0.62, 1.0, smoothstep(0.0, 0.45, vUv.y)) + 0.30 * pow(max(dot(normalize(vFrom), uSunDir), 0.0), 6.0) * (0.35 + l), open = (0.40 + 0.90 * l) * mix(0.60, 1.0, smoothstep(0.0, 0.6, vUv.y));
  col = alb * c * 2.17 * (vLit * sun * 0.64 + vAmb * open);
#endif
  col = mix(vAir, col, vLeft);
  if (uCloudSea.w > 0.5) col = throughSea(col, cameraPosition + vFrom, length(vFrom)); else if (cameraPosition.y > uCloudLow) { vec4 cl = texture2D(uCloudTex, gl_FragCoord.xy / uVeilRes); col = col * cl.a + cl.rgb; }
  gl_FragColor = vec4(col, 1.0);
}`;
// ...and the dark beside each: a soft patch on the ground, drawn out away from a low sun
export const DARK_VERT = HEAD + /* glsl */`
varying vec2 vUv; varying float vDark;
void main() {
  vec2 at; float wide; vec3 own; if (!stands(at, wide, own)) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
  float sun = clamp((textureLod(uShade, at / (2.0 * uHalf) + 0.5 + 0.5 / uGrid.w, 0.0).r - 0.50196) / 0.03 + 0.5, 0.0, 1.0) * cloudSun(at + 32768.0) * smoothstep(0.02, 0.12, uSunDir.y);
  float grey1 = smoothstep(1.1, 0.35, dot(uSunHigh, vec3(0.30, 0.60, 0.10)) * uSunK * max(uSunDir.y, 0.15) / max(dot(uAmbSky, vec3(0.30, 0.60, 0.10)) * uAmbK * 3.0, 1e-5)); sun *= 1.0 - grey1;      // (under a closed sky nothing throws a shadow: there is a little less light under it, that is all)
  vec2 way = -uSunDir.xz / max(length(uSunDir.xz), 1e-3), side = vec2(-way.y, way.x); float run = min(wide * uHigh * length(uSunDir.xz) / max(uSunDir.y, 0.03), wide * 5.0) * sun; vec2 p = side * position.x * wide * 0.62 + way * (position.y * (0.60 * wide + 0.5 * run) + 0.5 * run);
#ifdef FRONDS
  // (a palm's head stands on a stem as thick as a man: its shadow lies by itself, away from the foot, and round the foot there is hardly any)
  { float off9 = min(wide * uHigh * 0.68 * length(uSunDir.xz) / max(uSunDir.y, 0.05), wide * 6.0), far9 = min(1.0 / max(uSunDir.y, 0.25), 3.0); p = side * position.x * wide * 0.44 + way * (position.y * 0.44 * wide * mix(1.0, far9, sun) + off9 * sun); }
#endif
#ifdef CONIFER
  if (textureLod(uGrows, at / (2.0 * uHalf) + 0.5 + 1.0 / uGrid.w, 0.0)[0] > 0.45) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }      // (in a wood the others hide it; the first kind of the country's is the wood)
  wide *= mix(0.52, 1.0, smoothstep(1960.0, 1640.0, landAt(at))); { float on1 = position.y * 0.5 + 0.5, long1 = min(wide * length(uSunDir.xz) / max(uSunDir.y, 0.05), wide * 2.6) * sun; p = side * position.x * wide * 0.17 + way * (on1 * (long1 + 0.30 * wide) - 0.16 * wide); }
#endif
  float h = landAt(at + p); vec3 from = vec3(at.x + p.x - uEye.x, h - cameraPosition.y, at.y + p.y - uEye.z); from *= 0.985; vUv = position.xy; float dist = length(from);
  // (on the wall of a river bank it would be a black gash)
#ifdef CONIFER
#define EVEN9 (1.0 - smoothstep(0.75, 1.15, abs(h - landAt(at)) / max(length(p), 1.0)))      // (nor a fir's on a cliff: dark dashes on every wall, round 37)
#else
#define EVEN9 (1.0 - smoothstep(2.0, 7.0, abs(h - landAt(at))))
#endif
  vDark = EVEN9 * mix(0.40 - 0.16 * grey1, 0.72, sun) * airLeft(uHazeB * airShare(cameraPosition.y, h) * dist, thinAir(dist, cameraPosition.y)).g;
#if defined(CONIFER) && defined(MISTY)
  { vec4 at4 = textureLod(uOpen, at / (2.0 * uHalf) + 0.5 + 1.0 / uGrid.w, 0.0); vec2 w9 = at + 32768.0; float lies = at4.b, wisp = 0.55 * textureLod(uNoise, w9 / 1300.0 + uTime * vec2(0.0011, 0.0004), 0.0).r + 0.45 * textureLod(uNoise, w9 / 390.0 - uTime * vec2(0.0019, -0.0008), 1.0).g; vDark *= exp(-min(MISTHIGH / max(abs(from.y) / dist, 0.02), min(dist, 380.0)) * smoothstep(0.34, 0.80, lies * 0.62 + wisp * 0.72) * lies * uMistK * MISTY); }
#endif
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * from, 1.0);
}`;
export const DARK_FRAG = /* glsl */`
precision highp float; varying vec2 vUv; varying float vDark;
void main() { vec2 at = vUv;
#ifdef CONIFER
  at.x /= 1.12 - 0.90 * (vUv.y * 0.5 + 0.5);      // (a fir's: it runs out to a point)
#endif
  float d = 1.0 - smoothstep(0.35, 1.0, length(at));
#ifdef FRONDS
  { float r1 = length(at), a1 = atan(at.y, at.x); float f1 = abs(sin(a1 * 8.5 + 2.0 * r1)); d = (1.0 - smoothstep(0.30 + 0.35 * f1, 1.0, r1)) * mix(1.0, 0.72 + 0.28 * f1, smoothstep(0.10, 0.75, r1)) * 0.62; }      // (a palm's: fronds, and light between them)
#endif
  if (d <= 0.0) discard; gl_FragColor = vec4(vec3(1.0 - vDark * d), 1.0); }`;

// which kinds grow in every square of 160 m at all (a bit each): a patch of cells with nothing in it is not laid. L: the bands of rows as making.js gives them
export function* sownOf(L, n) {
  const m = n >> 1, w = n >> 3, out = new Uint8Array(w * w); let done = 0;
  for (const b of L) { const G = b.grows, j0 = b.j0 >> 1, rows = G.length / m; for (let j = 0; j < rows; j++) { const at = ((j0 + j) >> 2) * w, o = j * m; for (let i = 0; i < m; i++) { const v = G[o + i]; if (v) out[at + (i >> 2)] |= (v & 0xf000 ? 1 : 0) | (v & 0x0f00 ? 2 : 0) | (v & 0x00f0 ? 4 : 0) | (v & 0x000f ? 8 : 0); } if (++done % 48 === 0) yield; } }
  return out;
}
export class Scatter {
  gone() { this.palms?.dispose(); this.palms = null; }
  constructor(land) {
    this.land = land; this.kinds = []; this.palms = land.palms ?? null; const A = land.A, list = (A.scatter ?? []).slice(0, 4), leafy = A.grounds.find(g => g.picture === 'crowns')?.colour, stone = A.grounds.find(g => g.picture === 'rock' || g.picture === 'crag')?.colour ?? [0.2, 0.18, 0.16];
    // (and between those the country speaks of, near the eye, half as many metres apart, the small ones: of every bush there are three little ones, of every stone a handful of cobbles)
    const lay = (s, k, S, per, size, reach0, near) => {
      const crown = S.form === 'crown', most = crown ? MANY : TILES, colour = s.colour ?? S.colour ?? (crown ? leafy : null) ?? stone.map(v => v * 0.92 + 0.01), n = Math.min(crown ? 220 : 66, Math.ceil(2 * reach0 / per)), reach = n * per / 2 - per;
      const cells = { value: new THREE.Vector4(0, 0, per, n) }, tiles = { value: Array.from({ length: most / 2 }, () => new THREE.Vector4()) }, u = { ...land.u, uGrows: { value: land.T.grows }, uCells: cells, uTiles: tiles, uSize: { value: new THREE.Vector4(size[0], size[1], near ? 1 : 0, 0) }, uWhich: { value: k }, uHigh: { value: S.high }, uReachOut: { value: reach }, uColour: { value: new THREE.Vector3(...colour) }, uPics: crown ? { value: (S.row === 0 ? land.T.makes : null) ?? land.T.heads ?? null } : S.form === 'palm' ? { value: this.palms } : land.lend.leaves ?? { value: null }, uPicOf: { value: [0, 1, 2, 3].map(i => (S.pics ?? [0])[i % (S.pics?.length ?? 1)]) } };
      const look = (vertexShader, fragmentShader, more) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: A.drown?.(vertexShader) ?? vertexShader, fragmentShader, ...more }), stony = S.form === 'stone', tag = near ? ' small' : '';
      const own = A.looks?.[s.kind], body = this._mesh(stony ? stoneShape(near) : card(), 0, look(own ? own.vert(HEAD) : BODY_VERT, own ? own.frag(SEA_VEILS) : BODY_FRAG, { name: 'small things', defines: { ...(own?.defines ?? {}), ...(A.mist ? { MISTY: ((A.mistThick ?? 0.0042) * (S.row === 4 ? 0.85 : S.row === 5 ? 1 : crown ? 0.56 : 0.75)).toFixed(5), ...(S.row > 3 ? { MISTHIGH: (A.mistHigh ?? 45).toFixed(1) } : {}) } : {}), ...(stony ? { STONE: 1 } : crown ? { CROWN: S.row, TILES: MANY } : S.form === 'palm' ? { PALM: 1 } : {}) }, blending: THREE.NoBlending, side: THREE.DoubleSide }), s.kind + tag, 800 + k);
      const dark = crown && !(S.row === 4 && per > 20) ? null : this._mesh(card(), 0, look(DARK_VERT, DARK_FRAG, { name: 'their dark', defines: crown ? { CONIFER: 1, TILES: MANY, ...(A.mist ? { MISTY: (A.mistThick ?? 0.0042).toFixed(5), MISTHIGH: (A.mistHigh ?? 45).toFixed(1) } : {}) } : S.form === 'palm' ? { FRONDS: 1 } : {}, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }), s.kind + tag + ' dark', 910);
      this.kinds.push({ body, dark, most, out: u.uReachOut, tiles: tiles.value, per, reach, near, frond: S.form === 'palm', wet: crown ? (S.row === 3 ? 1 : 2) : 0, bit: 1 << k, level: 1 + Math.max(0, Math.ceil(Math.log2(per * SIDE / 160))) });
    };
    list.forEach((s, k) => {
      const S = { ...(SHAPES[s.kind] ?? SHAPES.bush), ...(s.reach ? { reach: s.reach } : {}) }, size = s.size ?? [1, 2]; lay(s, k, S, s.per, size, S.reach, false);
      if ((s.kind === 'bush' || s.kind === 'tuft' || stony1(S)) && s.per > 8 && s.small !== false) lay(s, k, S, s.per * 0.42, [size[0] * 0.45, size[0] + (size[1] - size[0]) * 0.18], S.reach * 0.5, true);
    });
  }
  // Trees that stand where somebody says, on a ledge or a wall: [[x, z (metres from the country's middle), how high the middle of the head is, how wide it is], ...]; seen from `far` metres round x, z. With the pictures and the light of the forest's own
  plant(list, { x, z, far = 5000, name = 'planted trees' }) {
    const k = this.kinds.find(k => k.body.name === 'crown'); if (!k || !list.length) return null; const from = k.body.material, g = card(); g.setAttribute('aTree', new THREE.InstancedBufferAttribute(Float32Array.from(list.flat()), 4));
    const m = this._mesh(g, list.length, new THREE.ShaderMaterial({ name: 'small things', uniforms: from.uniforms, vertexShader: from.vertexShader, fragmentShader: from.fragmentShader, defines: { ...from.defines, LISTED: 1 }, blending: THREE.NoBlending, side: THREE.DoubleSide }), name, 799); (this.planted ??= []).push({ m, x, z, far }); return m;
  }
  _mesh(g, count, material, name, order) { g.instanceCount = count; const m = new THREE.Mesh(g, material); m.name = name; m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = order; m.visible = false; this.land.group.add(m); return m; }
  // (a patch in the middle of a river has no trees, one far from every river nothing that stands at a bank. The picture of shores tells up to 127 metres)
  _none(wet, x, z, s) { const L = this.land, { half, cell, n } = L.H; if (L.four < 4 || !L.open) return false; const m = n >> 1, i = Math.round((x + half) / cell / 2), j = Math.round((z + half) / cell / 2); if (i < 0 || j < 0 || i >= m || j >= m) return true; const d = L.open[(j * m + i) * L.per + 1] - 128, r = Math.min(120, s * 0.75 + 30); return wet === 1 ? Math.abs(d) > r : d > r; }
  _bare(bit, x, z, s) { const G = this.land.sown; if (!G) return false; const { half, n } = this.land.H, w = n >> 3, i0 = Math.max(0, Math.floor((x + half) / 160)), i1 = Math.min(w - 1, Math.floor((x + s + half) / 160)), j0 = Math.max(0, Math.floor((z + half) / 160)), j1 = Math.min(w - 1, Math.floor((z + s + half) / 160)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (G[j * w + i] & bit) return false; return true; }
  see(ex, ez, up, thrift) {
    if (this.planted) for (const p of this.planted) p.m.visible = (p.x - ex) ** 2 + (p.z - ez) ** 2 < p.far * p.far;
    for (const k of this.kinds) {
      // (a phone that has to save lays the heads of a forest to two thirds of the way: the roof beyond is painted anyway)
      let n = 0, close = 0; const reach = thrift && !k.dark ? k.reach * 0.62 : k.reach, s = k.per * SIDE, far = reach + s * 0.5, m = Math.ceil(far / s), i0 = Math.floor(ex / s), j0 = Math.floor(ez / s);
      // (the patches of cells that lie in the picture, the nearest rings first)
      if (up < k.reach * (thrift && k.dark ? 0.5 : 0.92) && !(thrift && k.near)) for (let r = 0; r <= m && n < k.most; r++) for (let j = -r; j <= r && n < k.most; j++) for (let i = -r; i <= r && n < k.most; i += Math.abs(j) === r ? 1 : Math.max(1, 2 * r)) {
        const x = (i0 + i) * s, z = (j0 + j) * s, dx = Math.max(x - ex, ex - x - s, 0), dz = Math.max(z - ez, ez - z - s, 0); if (dx * dx + dz * dz > reach * reach || (k.wet && this._none(k.wet, x + s / 2, z + s / 2, s)) || this._bare(k.bit, x, z, s) || !this.land._seen(x, z, s, k.level)) continue;
        if (dx * dx + dz * dz < (k.wet ? 1.44e6 : 4.2e5)) close = n + 1; const t = k.tiles[n >> 1]; if (n++ & 1) { t.z = (i0 + i) * SIDE; t.w = (j0 + j) * SIDE; } else { t.x = (i0 + i) * SIDE; t.y = (j0 + j) * SIDE; }
      }
      k.body.visible = n > 0; k.out.value = reach; k.body.geometry.instanceCount = n * SIDE * SIDE; if (k.dark) { const m = k.wet || k.frond ? close : n;      /* (a palm's shadow is not seen past 650 metres) */ k.dark.visible = m > 0 && !thrift; k.dark.geometry.instanceCount = m * SIDE * SIDE; }
    }
  }
}
// Four palms, drawn here once for whoever has any: a stem in rings that leans, and fronds that bow under their own weight, each with its leaflets hanging to both sides, the far ones darker. Above clear, light and dark in the colours
// (the root of a colour whose mean is 0.10, as the islands' sheet has it), row 0 the foot
export function* palmPicture() {
  const W = 256, H = 384, n = 4; if (typeof document === 'undefined') return null; const c = document.createElement('canvas'); c.width = W * n; c.height = H; const g = c.getContext?.('2d', { willReadFrequently: true }); if (!g?.getImageData) return null;
  let seed = 11; const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647, tone = (l, warm = 0) => `rgb(${Math.min(255, l * (1.0 + 0.55 * warm)) | 0},${Math.min(255, l) | 0},${Math.min(255, l * (0.72 + 0.1 * warm)) | 0})`; g.lineCap = 'round';
  for (let k = 0; k < n; k++) {
    const x0 = W * (k + 0.5), lean = (dice() - 0.5) * 90, cx = x0 + lean, cy = 98 + 14 * dice(), at = t => [x0 + lean * t * t, H - 2 + (cy - H) * t];
    for (let t = 0; t < 1; t += 0.006) { const [x, y] = at(t), w = 5.0 - 2.0 * t + 4 * Math.max(0, 0.06 - t) * 16; g.fillStyle = tone(70 + 26 * dice() + (Math.floor(t * 44) & 1) * 20, 0.9); g.fillRect(x - w, y - 2, w * 2, 3.4); }
    const fronds = 17 + (k & 1) * 3, list = Array.from({ length: fronds }, (_, i) => ({ a: -Math.PI * 0.5 + (i / (fronds - 1) - 0.5) * 5.1 + (dice() - 0.5) * 0.24, l: 72 + 32 * dice(), z: dice() })).sort((a, b) => a.z - b.z);
    let at1 = 0; for (const f of list) { if (++at1 % 2 === 0) { g.getImageData(0, 0, 1, 1); yield; }
      const dx = Math.cos(f.a), dy = Math.sin(f.a), sag = 20 + 40 * Math.abs(dx) + 22 * dice(), rib = t => [cx + dx * f.l * t, cy + dy * f.l * t * (1 - 0.18 * t) + sag * t * t], light = (46 + 74 * f.z) * (dy < 0.2 ? 1.12 : 0.74);
      for (let t = 0.06; t < 1; t += 0.021) { const [x, y] = rib(t), [u, v] = rib(t + 0.02), q = Math.hypot(u - x, v - y) || 1, ex = (u - x) / q, ey = (v - y) / q, long = (19 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.92)) + 4) * (0.8 + 0.4 * dice());
        for (const s of [-1, 1]) { const px = x + (ex * 0.62 - ey * s * 0.62) * long, py = y + (ey * 0.62 + ex * s * 0.62) * long + long * 0.42; g.strokeStyle = tone(light * (0.72 + 0.6 * dice()) * (s * ex > 0 ? 0.86 : 1.14)); g.lineWidth = 1.7 - 0.9 * t; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + px) / 2, (y + py) / 2 - long * 0.10, px, py); g.stroke(); } }
      g.strokeStyle = tone(light * 1.35, 0.4); g.lineWidth = 1.7; g.beginPath(); for (let t = 0; t <= 1; t += 0.1) { const [x, y] = rib(t); if (t) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke();
    }
  }
  // (read back in strips, from a canvas the browser keeps at hand: in one go from the graphics chip it was the longest step of the whole coming)
  yield; const im = new Uint8ClampedArray(W * n * H * 4); for (let y = 0; y < H; y += 64) { im.set(g.getImageData(0, y, W * n, 64).data, y * W * n * 4); yield; } const out = new Uint8Array(im.length); let sum = 0, many = 0; for (let o = 0; o < im.length; o += 4) if (im[o + 3] > 128) { sum += (im[o + 1] / 255) ** 2; many++; } const k = Math.sqrt(0.10 / (sum / Math.max(1, many)));
  yield; for (let y = 0; y < H; y++) { if (y % 96 === 95) yield; for (let x = 0; x < W * n; x++) { const a = ((H - 1 - y) * W * n + x) * 4, o = (y * W * n + x) * 4, clear = im[a + 3] < 20; for (let q = 0; q < 3; q++) out[o + q] = clear ? 80 : Math.min(255, im[a + q] * k); out[o + 3] = im[a + 3]; } }
  c.width = c.height = 1; const t = new THREE.DataTexture(out, W * n, H, THREE.RGBAFormat); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
const stony1 = S => S.form === 'stone';
const card = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.of(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0), 3)); g.setIndex(new THREE.BufferAttribute(Uint16Array.of(0, 1, 2, 0, 2, 3), 1)); return g; };
// (the cobbles are half as round as the stones: eight faces for twenty)
const stoneShape = small => { const s = small ? new THREE.OctahedronGeometry(1.1, 0) : new THREE.IcosahedronGeometry(1, 0), g = new THREE.InstancedBufferGeometry(), P = s.attributes.position, pos = [], at = new Map(), idx = []; for (let i = 0; i < P.count; i++) { const k = [P.getX(i), P.getY(i), P.getZ(i)].map(v => v.toFixed(3)).join(); let o = at.get(k); if (o === undefined) { at.set(k, o = pos.length / 3); pos.push(P.getX(i), P.getY(i), P.getZ(i)); } idx.push(o); } g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(idx), 1)); s.dispose(); return g; };
