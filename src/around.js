// The country round the airfield on Harrow, for whoever takes off or lands: seen from 0 to 3 km and from a man's height to 400 m.
//   relief   a map of 320 x 320 (12 m to a point) of the gullies, spurs and hollows the island's own grid (60 m) is too coarse for: which way the
//            ground leans besides, how deep in a hollow a spot lies, and how much trees stand over it. The land's shader leans its light by it, and
//            rock comes out where the ground is then steep. Not in heightAt: it is light and paint, at most a few metres of real height.
//   stand    every tree and bush within the same country as it stands, one picture each that turns to the camera (2 triangles), drawn once by code
//   stones   dry walls, crofts, boulders, rocks on the shore: one plain mesh in the towns' material
// All of it is worked out in about seventy small goes, one a frame (jobs), on the title screen or as somebody comes near.
// Units: u along the runway, v across it (the hills at -v, the sea at +v and at -u), metres from its middle, as in base.js.
import * as THREE from 'three';
import { half, ways } from './short-numbers.js';
import { buildCrags } from './crags.js';
import { house, TOWNS } from './town.js';
import { MOMENT_PARS } from './moment.js';
import { AIR_GLSL } from './air.js';
import { InSight, inPlaces } from './in-sight.js';
import { inSlices, colourStrip } from './picture-slices.js';
import { CLOUD_SUN, DAY_SHADE, LEAF } from './land-worn.js';

export const RELIEF = { n: 320, u: -1520, v: -3240, size: 3840 };
export const SEEN = 3400;                                    // how near the trees and stones are drawn
const SHADES = 2600, TREES = { u0: -1500, u1: 1700, v0: -1560, v1: 660, step: 10.5, most: 13000 }, F1 = v => v.toFixed(1);
// the ditch outside the fence on the side of the sea (`gap`: where the path crosses it), and the path from there down to the beach
export const DITCH = { v: 157, wave: 2.5, gap: -330 }, PATH = { u: -330, v0: 146, v1: 402 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), step01 = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mulberry = a => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// ---- for the land's shader (LAND_FRAG in scenery.js, only where BASE is set)
// (the eye gets used to the dark: with the sun down the ground is given back some of what the sky sheds on it)
// (air in the shadow of the hills does not glow: with the sun behind them only the sky lights what little haze there is before near land)
const AIR = 'vec3 airBefore(vec3 air, float dist, float lit) { if (uSunDir.y >= 0.30) return air; return mix(min(air, uAmbSky * 2.0), air, max(max(0.25 * lit, smoothstep(1800.0, 7000.0, dist)), smoothstep(0.10, 0.30, uSunDir.y))); }\n';
const DUSKY = 'float dusky() { return 1.0 + 0.65 * uAround * (1.0 - smoothstep(0.04, 0.22, uSunDir.y)); }\n';
export const AROUND_PARS = `
uniform sampler2D uRelief;   // (above)
uniform vec4 uBaseAt;
uniform float uAround;       // 1 when there is all that to be seen, 0 on "Smoothest" and until it is made
float baseFar;               // how far out of that country a point is (AROUND_LEAN works it out, once)
// low air that lies in the valley and over the shore when the sun is down: how much of it is on the way (none this side of 1.2 km: near land keeps its own colour)
float valley(float dist, float h) { if (uSunDir.y > 0.30 || dist < 1200.0 || baseFar > 0.999) return 0.0; return uAround * (1.0 - baseFar) * 0.30 * (1.0 - exp(-max(dist - 1200.0, 0.0) / 2400.0)) * exp(-max(h, 0.0) / 150.0) * (1.0 - smoothstep(0.06, 0.30, uSunDir.y)); }
${AIR}${DUSKY}`;
// the ground leans by the relief as well
export const AROUND_LEAN = `
  float baseR = length(vBase); baseFar = smoothstep(1900.0, 3000.0, baseR);
  vec4 relief = vec4(0.5, 0.5, 0.5, 0.0);
  bool inField = abs(vBase.x) < 600.0 && abs(vBase.y + 45.0) < 140.0;      // (levelled ground: the map says "flat" all over it, so it is not asked; ground that has base-ground.js's own colours)
  if (uAround > 0.0 && inField) relief.rgb = vec3(0.50196);
  else if (uAround > 0.0) {
    vec2 ru = (vBase - vec2(${F1(RELIEF.u)}, ${F1(RELIEF.v)})) / ${F1(RELIEF.size)};
    if (ru.x > 0.0 && ru.x < 1.0 && ru.y > 0.0 && ru.y < 1.0) {
      relief = textureLod(uRelief, ru, max(0.0, log2(dist / 5200.0)));
      { vec2 rim = min(ru, 1.0 - ru); float in9 = min(rim.x, rim.y); if (in9 < 0.17) relief = mix(vec4(0.50196, 0.50196, 0.50196 + 0.5 * spur, 0.0), relief, smoothstep(0.0, 0.14, in9 + 0.05 * (mid - 0.5))); }      // (its square ended in the middle of a hillside, with two ruled lines and a corner, round 25)
      vec2 ds = (relief.rg - 0.50196) * 2.6 * uAround, s = -Ng.xz / max(Ng.y, 0.1) + vec2(uBaseAt.z * ds.x - uBaseAt.w * ds.y, uBaseAt.w * ds.x + uBaseAt.z * ds.y);
      Ng = normalize(vec3(-s.x, 1.0, -s.y));
    }
  }
  float hollow = (relief.b - 0.50196) * 2.0;                 // (-1 at the bottom of a gully, 1 on the back of a spur)
`;
// (its rock is every island's now: ROCK in land-worn.js)
// the open ground: drier on the spurs, wet and green in the gullies, stones washed down below the rock, the track that goes round the airfield
export const AROUND_GROUND = `
  float ditch = 0.0;
  if (uAround > 0.0 && !onField) {
    // (only round the airfield, and never on what is tilled, round 25: it lay over all of Harrow, heather in brown blots with a hard edge on the corn and its scree a second time over the island's own, a
    // white and black camouflage on every slope. No picture made without a browser showed it, for there uAround is nought: "set":{"uAround":1} in sceneryview)
    float mine1 = uAround * (1.0 - baseFar), open1 = 0.0; if (mine1 > 0.0) open1 = (1.0 - rocky) * (1.0 - sandy) * (1.0 - wood) * mine1 * (1.0 - clamp(1.6 * kept1, 0.0, 1.0));
    if (open1 > 0.01) {
    float wetHere = smoothstep(0.05, -0.55, hollow), dry = smoothstep(0.10, 0.60, hollow);
    alb = mix(alb, alb * vec3(0.52, 0.66, 0.55), 0.8 * wetHere * open1);
    alb = mix(alb, vec3(0.185, 0.150, 0.078) * (0.65 + 0.7 * fine) * (1.0 + 1.2 * tuft), 0.62 * dry * open1);
    // heather, in patches with an edge, dark and a little purple
    float heath = smoothstep(0.03, 0.10, mid - 0.53 + 0.35 * tuft + 0.10 * hollow) * smoothstep(12.0, 30.0, h) * open1;
    alb = mix(alb, vec3(0.088, 0.062, 0.050) * (0.7 + 0.7 * fine + 1.6 * tuft), 0.72 * heath);
    // scree: grey stones under the steep places
    float scree = smoothstep(0.13, 0.20, steep + 0.16 * (fine - 0.5)) * smoothstep(0.50, 0.66, 0.5 + 0.16 * tuft + 0.8 * (mid - 0.5) - 0.12 * hollow) * open1;
    alb = mix(alb, vec3(0.168, 0.158, 0.138) * (0.62 + 0.8 * fine) * (0.40 + 1.2 * soil.b), 0.78 * scree);      // (it was white confetti round every rock)
    }
    // under the trees that stand there: a brown floor with a little green, instead of the tops of a wood seen from above
    if (wood * mine1 > 0.0) {
      float floor1 = wood * mine1 * (1.0 - smoothstep(350.0, 1300.0, dist));
      alb = mix(alb, mix(vec3(0.052, 0.046, 0.026), vec3(0.060, 0.078, 0.028), smoothstep(0.42, 0.60, fine)) * (1.0 + 1.0 * tuft) * mix(1.0, 0.58, smoothstep(0.45, 0.95, wood) * smoothstep(30.0, 150.0, dist)), floor1); lift *= 1.0 - 0.85 * floor1;
    }
    // blades and pebbles, from low down
    if (metres < 0.3 && max(abs(vBase.x) - 600.0, abs(vBase.y + 45.0) - 140.0) > 0.0) {      // (inside the fence base-ground.js paints over all of it)
      vec2 c2 = vec2(cu.y, -cu.x) * 8.7;
      float l2 = (lodM + 4.047015), grit = textureLod(uCover, c2, l2).g - textureLod(uCover, c2 + sunward * 0.9, l2).g, seen2 = (1.0 - smoothstep(0.10, 0.30, metres)) * uAround;
      alb *= 1.0 + 1.1 * (textureLod(uCover, c2 * 3.1 + 0.3, l2 + 1.6).g - 0.469) * seen2; lift += 1.1 * grit * seen2 * (1.0 - rocky);
    }
    // the track: two ruts of gravel with grass between them, a trodden verge
    vec2 e = abs(vBase - vec2(0.0, -42.0)) - vec2(660.0, 162.0);
    if (max(e.x, e.y) < 130.0 && max(e.x, e.y) > 34.0) {
    float t = abs(length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - 84.0 + 8.0 * sin(vBase.x / 93.0 + 0.6) + 7.0 * sin(vBase.y / 58.0 + 1.3) + 3.0 * (mid - 0.5));
    float lane = (1.0 - smoothstep(2.0, 2.3 + metre, t)) * min(1.0, 4.4 / metre), rut = mix(smoothstep(0.35, 0.65, t + 0.5 * tuft), 0.8, smoothstep(0.5, 2.0, metre));
    alb = mix(alb, vec3(0.150, 0.138, 0.080) * (0.7 + 0.6 * fine), 0.55 * (1.0 - smoothstep(3.0, 5.5 + metre, t)) * min(1.0, 8.0 / metre) * uAround);
    alb = mix(alb, vec3(0.200, 0.182, 0.150) * (0.72 + 0.56 * fine), lane * rut * uAround);
    paved = max(paved, 0.45 * lane * uAround); lift *= 1.0 - lane;
    }
    // shingle on the sand, in banks along the tide's reach, and thin tough grass where the sand ends
    if (sandy > 0.0 && h > 0.6) {
      float shingle = smoothstep(0.50, 0.60, mid + 0.30 * tuft + 0.22 * (big - 0.5) + 0.10 * (1.0 - abs(h - 2.7))) * smoothstep(0.6, 1.6, h) * smoothstep(5.0, 3.4, h);
      alb = mix(alb, vec3(0.250, 0.232, 0.208) * (0.45 + 1.1 * fine) * (1.0 + 1.9 * tuft), 0.80 * shingle * sandy * uAround);
      alb = mix(alb, vec3(0.170, 0.155, 0.078) * (0.7 + 0.6 * fine), 0.55 * sandy * smoothstep(3.6, 5.2, h) * smoothstep(-0.02, 0.10, tuft) * uAround);
    }
    // outside the fence: a ditch with water in it (its light: AROUND_WET), and the path that goes from there to the beach
    if (abs(vBase.x) < 700.0 && vBase.y > 140.0 && vBase.y < 410.0) {
      float cut1 = abs(vBase.y - ${F1(DITCH.v)} - ${F1(DITCH.wave)} * sin(vBase.x / 61.0) + 0.7 * tuft), ends = smoothstep(-580.0, -560.0, vBase.x) * smoothstep(604.0, 584.0, vBase.x) * smoothstep(1.6, 2.6, abs(vBase.x - ${F1(DITCH.gap)}));
      float choked = smoothstep(0.40, 0.56, mid + 0.3 * tuft); alb = mix(alb, vec3(0.078, 0.088, 0.036) * (0.7 + 0.6 * fine), 0.75 * ends * (1.0 - smoothstep(0.9, 2.8 + metre + 1.2 * fine, cut1)) * min(1.0, 4.0 / metre) * uAround);
      ditch = ends * choked * (1.0 - smoothstep(0.45, 0.75 + metre, cut1)) * min(1.0, 1.2 / metre) * uAround;
      float way = abs(vBase.x - ${F1(PATH.u)} - 11.0 * sin((vBase.y - 157.0) / 34.0) - 4.0 * sin((vBase.y - 157.0) / 13.0)) + 0.9 * tuft, trod = (1.0 - smoothstep(0.55, 1.05 + metre, way)) * min(1.0, 1.7 / metre) * smoothstep(144.0, 150.0, vBase.y) * (1.0 - 0.9 * sandy) * uAround;
      alb = mix(alb, vec3(0.265, 0.225, 0.160) * (0.72 + 0.56 * fine) * (1.0 + 0.9 * tuft), 0.9 * trod); lift *= 1.0 - trod;
    }
    if (relief.a > 0.0) alb *= 1.0 - 0.42 * relief.a * (1.0 - wood) * uAround;      // (in under the trees)
  }
`;
// what the sky does: less of it down in the gullies; and a wet beach mirrors it
export const AROUND_OPEN = `
  open *= clamp(1.0 + 0.42 * hollow * uAround, 0.5, 1.15); sun *= clamp(1.0 + 0.5 * min(hollow + 0.25, 0.0) * uAround, 0.4, 1.0);
`;
export const AROUND_WET = `
  if (ditch > 0.0) col = mix(col, mix(vec3(0.02, 0.022, 0.016) * amb, skyLut(normalize(vec3(rd.x, abs(rd.y) + 0.12, rd.z))) * 0.8, 0.04 + 0.90 * pow(1.0 - max(-rd.y, 0.0), 4.0)), ditch * (0.45 + 0.55 * smoothstep(0.42, 0.55, mid)));
  // looking toward a low sun: the grass and stones along every edge catch the glow behind them
  if (uSunDir.y < 0.30 && baseFar < 1.0) {
    float edge = uAround * (1.0 - smoothstep(0.06, 0.30, uSunDir.y)) * (1.0 - baseFar) * step(0.5, h) * (1.0 - paved);
    if (edge > 0.0) {
      float back = max(dot(normalize(rd.xz), normalize(uSunDir.xz)), 0.0), slant = 1.0 - max(dot(N, -rd), 0.0);
      col += alb * skyLut(vec3(uSunDir.x, 0.06, uSunDir.z)) * (0.55 * edge * back * back * slant * slant * slant * open * clamp(1.0 + 2.6 * tuft + 0.9 * hollow, 0.0, 2.4));
    }
  }
  if (uAround > 0.0 && h > 0.0 && h < 2.6 && sandy > 0.0) {
    float wet = sandy * (1.0 - smoothstep(0.5, 1.7, h + 0.5 * sin(uTime * 0.8 + big * 40.0) + 0.6 * (fine - 0.5))) * uAround;
    vec3 back = skyLut(normalize(vec3(rd.x, abs(rd.y) + 0.03, rd.z)));
    col = mix(col, back, wet * (0.05 + 0.75 * pow(1.0 - max(-rd.y, 0.0), 4.0)));
    float weed = smoothstep(0.16, 0.03, abs(h - 1.95 - 0.5 * (big - 0.5) + 0.35 * tuft)) + 0.6 * smoothstep(0.10, 0.02, abs(h - 2.4 + 0.4 * tuft));      // (what the tide has left)
    col *= mix(vec3(1.0), vec3(0.36, 0.31, 0.24), min(weed, 1.0) * sandy * uAround * smoothstep(0.42, 0.56, fine + 0.3 * tuft));
  }
`;

// what the walls and stones are made of (STRUCT and STONY): courses of field stone where the glow is under 0, else a boulder, wet and foaming at the water
export const AROUND_STONE = `
  vec2 along = normalize(vec2(-Ng.z, Ng.x) + 1e-4), s = Ng.y > 0.6 ? p / vec2(0.44, 0.40) : vec2(dot(p, along) / 0.47, vWorld.y / 0.22), sw = fwidth(s);      // (asked outside the ifs: some phones need that)
  if (vWorld.y < 0.06) discard;                              // (under the sea's face, which has no depth of its own to hide it)
  if (glow < 0.0) {
    float seen = 1.0 - smoothstep(0.25, 0.9, max(sw.x, sw.y)); s.x += 0.5 * mod(floor(s.y), 2.0) + 0.3 * sin(floor(s.y) * 7.0);
    vec2 f = abs(fract(s) - 0.5);
    alb *= (0.78 + 0.44 * mid) * mix(0.84, (0.60 + 0.80 * fract(sin(dot(floor(s), vec2(12.99, 78.23))) * 43758.5453)) * (1.0 - 0.72 * smoothstep(0.33, 0.48, max(f.x, f.y))), seen);
    glow = 0.0;
  } else if (glow < 0.1) {
    // (the same rock as the cliff it fell from, with its own facets and cracks: land-worn.js)
    float inland = smoothstep(12.0, 20.0, vWorld.y);          // (an outcrop on a hill, crags.js: dry, its blocks as large and its cracks as strong as in the cliffs round it, grass and moss on its shelves)
    vec4 rk = textureLod(uCliff, vec2(dot(p, along) + 0.37 * dot(p, vec2(-along.y, along.x)), vWorld.y + (Ng.y > 0.6 ? p.x : 0.0)) / mix(13.0, 31.0, inland), log2(max(dist * mix(0.055, 0.024, inland), 1.0))) - 0.50196;
    Ng = normalize(Ng - (vec3(along.x, 0.0, along.y) * rk.x + vec3(0.0, rk.y, 0.0)) * 3.2);
    alb *= clamp(1.0 + mix(1.9, 2.5, inland) * rk.b, 0.16, 2.0) * (0.75 + 0.5 * mid) * mix(0.34, mix(1.0, 0.76, inland), smoothstep(0.5, 4.5, vWorld.y + 3.0 * (fine - 0.5))) * mix(vec3(1.0), vec3(0.96, 0.97, 0.95), inland);
    alb = mix(alb, vec3(0.40), 0.6 * (1.0 - smoothstep(0.08, 0.30 + 0.5 * (fine - 0.3), vWorld.y)));
    alb = mix(alb, mix(vec3(0.025, 0.031, 0.019), vec3(0.043, 0.045, 0.031), mid), 0.85 * inland * smoothstep(0.74, 0.96, Ng.y + 0.4 * (fine - 0.5) - 0.7 * rk.b));
    alb *= 1.0 + 1.5 * (1.0 - inland) * max(uSunDir.y, 0.0) * (1.0 - max(dot(Ng, uSunDir), 0.0)) * vShade.x;      // (what the sand throws back into its shaded side)
  }
`;

// ---- the relief. Gullies as water cuts them: at every scale waves that run across the slope, so that their hollows run down it; the smaller
// lean on the larger, which makes them join up like the branches of a tree.
const hash = (i, j, k) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const SCALES = [[210, 17], [104, 8.5], [52, 4.4]], cut = [0, 0, 0];
// (where in each cell its wave stands: asked nine times over by every square, so the ones a piece of ground needs are laid out first)
const standsIn = (x0, x1, y0, y1, k) => { const a = Math.floor(x0) - 1, b = Math.floor(y0) - 1, w = Math.floor(x1) + 2 - a, h = Math.floor(y1) + 2 - b, at = new Float64Array(w * h * 2); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const o = (j * w + i) * 2; at[o] = hash(a + i, b + j, k); at[o + 1] = hash(a + i, b + j, k + 7); } return { a, b, w, at }; };
function gully(x, y, gx, gy, C) {                            // height -1 to 1 and its slope at a place, for cells one unit across
  const l = Math.sqrt(gx * gx + gy * gy) || 1, dx = -gy / l * 6.2832, dy = gx / l * 6.2832, i0 = Math.floor(x), j0 = Math.floor(y), fx = x - i0, fy = y - j0;
  let a = 0, b = 0, w = 0; const at = C.at, wide = C.w * 2;
  for (let j = -1; j <= 1; j++) for (let i = -1, o = (j0 + j - C.b) * wide + (i0 - 1 - C.a) * 2; i <= 1; i++, o += 2) {
    const px = fx - i - at[o], py = fy - j - at[o + 1], q = 1 - (px * px + py * py) * 0.55;
    if (q <= 0) continue;
    const t = q * q * q, m = px * dx + py * dy; a += Math.cos(m) * t; b -= Math.sin(m) * t; w += t;
  }
  if (w < 1e-4) { cut[0] = cut[1] = cut[2] = 0; return; }
  cut[0] = a / w; cut[1] = b / w * dx; cut[2] = b / w * dy;
}

const pathAt = v => (v < PATH.v0 - 6 || v > PATH.v1 + 6 ? 1e6 : PATH.u + 11 * Math.sin((v - 157) / 34) + 4 * Math.sin((v - 157) / 13));

// isl: the island; L: the airfield's layout (base.js); noise: the tiling noise's own numbers (world.noise.image.data, 256 across)
export function aroundPlan(isl, L, heightAt, noise, noiseN) {
  const { n, u: U0, v: V0, size } = RELIEF, cell = size / n, H = new Float32Array(n * n), GU = new Float32Array(n * n), GV = new Float32Array(n * n), D = new Float32Array(n * n);
  const n1 = isl.n + 1, h = isl.h, map = new Uint8Array(n * n * 4).fill(128);
  for (let i = 3; i < map.length; i += 4) map[i] = 0;
  const last = isl.n - 1, wide = 2 * isl.cell, inside = i => (i < 1 ? 1 : i > last ? last : i);
  const jobs = [], cells = SCALES.map(([len], k) => standsIn(U0 / len + 40, (U0 + size) / len + 40, V0 / len + 90, (V0 + size) / len + 90, k * 13 + 1));
  for (let from = 0; from < n; from += 5) jobs.push(() => {      // (five rows a go: ten were 10 to 13 ms of one frame of the menu)
    for (let j = from; j < Math.min(n, from + 5); j++) for (let i = 0; i < n; i++) {
      const u = U0 + (i + 0.5) * cell, v = V0 + (j + 0.5) * cell, p = L.at(u, v), x = (p.x - isl.x + isl.radius) / isl.cell, z = (p.z - isl.z + isl.radius) / isl.cell, a = Math.floor(x), b = Math.floor(z), tx = x - a, tz = z - b, o = j * n + i;
      // (height and slope between the four corners of its square, with no small lists made: a hundred thousand squares)
      const a0 = inside(a), a1 = inside(a + 1), b0 = inside(b) * n1, b1 = inside(b + 1) * n1, p0 = b0 + a0, p1 = b0 + a1, p2 = b1 + a0, p3 = b1 + a1, sx = 1 - tx, sz = 1 - tz;
      const y = (h[p0] * sx + h[p1] * tx) * sz + (h[p2] * sx + h[p3] * tx) * tz, gx = ((h[p0 + 1] - h[p0 - 1]) / wide * sx + (h[p1 + 1] - h[p1 - 1]) / wide * tx) * sz + ((h[p2 + 1] - h[p2 - 1]) / wide * sx + (h[p3 + 1] - h[p3 - 1]) / wide * tx) * tz;
      const gz = ((h[p0 + n1] - h[p0 - n1]) / wide * sx + (h[p1 + n1] - h[p1 - n1]) / wide * tx) * sz + ((h[p2 + n1] - h[p2 - n1]) / wide * sx + (h[p3 + n1] - h[p3 - n1]) / wide * tx) * tz, gu = gx * L.ax + gz * L.az, gv = gz * L.ax - gx * L.az, s = Math.sqrt(gu * gu + gv * gv);
      H[o] = y; GU[o] = gu; GV[o] = gv;
      const edge = Math.min(1, Math.min(i, j, n - 1 - i, n - 1 - j) / 26), m = (1 - 0.6 * step01(420, 900, y)) * step01(0.10, 0.42, s) * step01(5, 30, y) * edge * edge * (3 - 2 * edge);
      if (m <= 0) continue;
      let su = gu, sv = gv, d = 0;
      for (let k = 0; k < SCALES.length; k++) { const len = SCALES[k][0], high = SCALES[k][1]; gully(u / len + 40, v / len + 90, su, sv, cells[k]); d += cut[0] * high; su += cut[1] * high / len * 0.8; sv += cut[2] * high / len * 0.8; }
      D[o] = d * m;
    }
  });
  for (let from = 0; from < n; from += 40) jobs.push(() => {
    for (let j = Math.max(1, from); j < Math.min(n - 1, from + 40); j++) for (let i = 1; i < n - 1; i++) {
      const o = j * n + i, du = (D[o + 1] - D[o - 1]) / (2 * cell), dv = (D[o + n] - D[o - n]) / (2 * cell);
      GU[o] += du; GV[o] += dv;
      map[o * 4] = clamp(128 + du / 2.6 * 255, 0, 255); map[o * 4 + 1] = clamp(128 + dv / 2.6 * 255, 0, 255); map[o * 4 + 2] = clamp(128 + D[o] / 22 * 127, 0, 255);
    }
  });

  // ---- what stands: { spots: [x, y, z, tall], looks: [kind, light and dark, width] } by the rules the woods are painted with (COUNTRY_GLSL)
  const spots = [], looks = [], tilts = [], wild = mulberry(4711), verge = mulberry(91), at = (u, v) => { const i = clamp(Math.floor((u - U0) / cell), 0, n - 1), j = clamp(Math.floor((v - V0) / cell), 0, n - 1); return j * n + i; };
  let rnd = wild;
  const grain = (x, z, c) => { const N = noiseN, a = (x % 1 + 1) % 1 * N - 0.5, b = (z % 1 + 1) % 1 * N - 0.5, i = Math.floor(a), j = Math.floor(b), s = a - i, t = b - j, g = (p, q) => noise[((q + N) % N * N + (p + N) % N) * 4 + c] / 255; return (g(i, j) * (1 - s) + g(i + 1, j) * s) * (1 - t) + (g(i, j + 1) * (1 - s) + g(i + 1, j + 1) * s) * t; };
  const shade = (u, v, k) => { const x = (u - U0) / cell - 0.5, z = (v - V0) / cell - 0.5, i = Math.floor(x), j = Math.floor(z); for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { if (i + a < 0 || i + a >= n || j + b < 0 || j + b >= n) continue; const o = ((j + b) * n + i + a) * 4 + 3, w = (a ? x - i : 1 - x + i) * (b ? z - j : 1 - z + j); map[o] = Math.min(255, map[o] + 255 * k * w); } };
  const T = TREES, rows = Math.floor((T.v1 - T.v0) / T.step), cols = Math.floor((T.u1 - T.u0) / T.step);
  const track = (u, v) => { const a = Math.abs(u) - 660, b = Math.abs(v + 42) - 162; const x = a > 0 ? a : 0, y = b > 0 ? b : 0; return Math.sqrt(x * x + y * y) + Math.min(Math.max(a, b), 0) - 84 + 8 * Math.sin(u / 93 + 0.6) + 7 * Math.sin(v / 58 + 1.3); };
  const clear = (u, v) => CROFTS.every(c => { const x = u - c[0], y = v - c[1]; return x * x + y * y > 676; });
  const lane = (u, v) => Math.abs(u) > 560 && Math.abs(v) < 48 + 0.13 * (Math.abs(u) - 560);      // (under whoever comes in to land nothing stands taller than a bush)
  // (the coast road runs through this country too, 1,400 m out: nothing stands in it, nor hangs its boughs over it)
  const lengths = TOWNS.filter(t => t.island === isl.name).flatMap(t => t.roads.flatMap(r => r.slice(1).map((b, i) => [...r[i], b[0] - r[i][0], b[1] - r[i][1]])));
  const onRoad = (p, r2 = 100) => lengths.some(([x, z, dx, dz]) => { const k = Math.min(1, Math.max(0, ((p.x - x) * dx + (p.z - z) * dz) / (dx * dx + dz * dz))); return (p.x - x - dx * k) ** 2 + (p.z - z - dz * k) ** 2 < r2; });
  // (round 28: what nobody misses is left out, four in seventeen: far out the low bushes and every other sapling, and behind a crest, for whoever is on the runway, on the way in or climbing out, half of the single trees too. The
  // patches of wood, the rims in sight and the dark on the ground under what is gone stay, so the picture is the same)
  const EYES = [[-600, 0, 4], [0, 0, 4], [600, 0, 4], [-1400, 0, 90], [1500, 0, 200], [0, 60, 40]];
  const behind = (u, v, y) => { const y0 = H[at(0, 0)]; return EYES.every(([a, b, up]) => { for (let k = 2; k < 48; k++) { const t = k / 48; if (H[at(a + (u - a) * t, b + (v - b) * t)] > y0 + up + (y - y0 - up) * t + 1) return true; } return false; }); };
  const spare1 = (u, v, y, tall, kind) => {
    const d = Math.hypot(u, v), low = kind === 3 || kind === 7, q = hash(Math.round(u * 10), Math.round(v * 10), 28); if (d < 850 || kind === 6) return false;
    if (d < 1100) return low ? tall < 2.7 : q < (kind >= 30 ? 0.5 : tall < 7 ? 0.25 : 0);
    if (behind(u, v, y + tall)) return q < (low ? 0.85 : kind >= 30 ? 0.6 : tall < 7 ? 0.75 : 0.5);
    return low ? tall < 3.0 : q < (kind >= 30 ? 0.55 : tall < 7 ? 0.45 : 0.1);
  };
  const put = (u, v, tall, kind, k) => { const p = L.at(u, v), y = heightAt(p.x, p.z); if (y < 3 || onRoad(p)) return; const a = rnd() * 255, b = 200 + rnd() * 55; shade(u, v, k); if (spare1(u, v, y, tall, kind)) return; spots.push(p.x, y - 0.03 * tall - 0.35, p.z, tall); looks.push(kind, a, b); tilts.push(0, 0); };
  // (round 26: up the hill, where one sees a wood and not its trees, patches of it, thirty trees each, as in trees.js: a tree every ten metres and a bare floor between them was an orchard. `full`: how big a patch; +10: the upper of its two pictures)
  const patch9 = (u, v, full, top) => { const p = L.at(u, v), y = heightAt(p.x, p.z), g = 12; if (y < 9 || onRoad(p)) return; if (onRoad(p, 529)) { rnd(); rnd(); rnd(); rnd = verge; for (let k = 0; k < 3; k++) put(u + 18 * rnd() - 9, v + 18 * rnd() - 9, 7 + 8 * rnd(), k, 0.42); rnd = wild; return; } spots.push(p.x, y - 2.1, p.z, (15 + 6 * rnd()) * full); looks.push((rnd() < 0.5 ? 8 : 10) + (top ? 10 : 0), rnd() * 255, clamp(200 * full, 1, 255)); tilts.push((heightAt(p.x + g, p.z) - heightAt(p.x - g, p.z)) / (2 * g), (heightAt(p.x, p.z + g) - heightAt(p.x, p.z - g)) / (2 * g)); for (const [a, b] of [[0, 0], [10, 0], [-10, 0], [0, 10], [0, -10]]) shade(u + a, v + b, 0.5); };
  // (and no patch within 23 metres of the coast road, being 36 wide: it hung over it. Three trees stand there instead, round 28)
  // (round 27: a patch stands only where the wood goes on all round it. Its foot against bright grass was a cut-out, stepped down every steep slope; so the rim of a wood, some fifteen metres of it, is trees one by one, seen from as far
  // as the patches are, smaller and further apart outward, with saplings and bushes before and between them)
  const woodAt = (u, v) => { const o = at(u, v), y = H[o]; if (y < 9 || y > 620) return 0; const p = L.at(u, v), s = Math.hypot(GU[o], GV[o]), steep = 1 - 1 / Math.sqrt(1 + s * s); return step01(0.505, 0.545, grain(p.x / 1500 + 0.27, p.z / 1500 + 0.27, 0)) * step01(9, 16, y) * (1 - step01(420, 620, y)) * (1 - step01(0.16, 0.27, steep)) * step01(0.85, 1.05, Math.hypot(u / 760, (v + 60) / 330)); };
  const ROUND = [[1, 0], [0.5, 0.87], [-0.5, 0.87], [-1, 0], [-0.5, -0.87], [0.5, -0.87]], least = (u, v, r) => ROUND.reduce((m, [a, b]) => (m < 0.05 ? m : Math.min(m, woodAt(u + a * r, v + b * r))), 1), most = (u, v, r) => ROUND.reduce((m, [a, b]) => (m > 0.6 ? m : Math.max(m, woodAt(u + a * r, v + b * r))), 0);
  for (let from = 0; from < rows; from += 5) jobs.push(() => {
    for (let j = from; j < Math.min(rows, from + 5); j++) for (let i = 0; i < cols; i++) {
      const u = T.u0 + (i + 0.5 + (rnd() - 0.5) * 0.95) * T.step, v = T.v0 + (j + 0.5 + (rnd() - 0.5) * 0.95) * T.step, o = at(u, v), y = H[o], r = rnd(), r2 = rnd();
      if (y < 4 || track(u, v) < 6 || !clear(u, v)) continue;
      const p = L.at(u, v), s = Math.hypot(GU[o], GV[o]), steep = 1 - 1 / Math.sqrt(1 + s * s), N = grain(p.x / 1500 + 0.27, p.z / 1500 + 0.27, 0);
      const wood = step01(0.505, 0.545, N + (r2 - 0.5) * 0.03) * step01(9, 16, y) * (1 - step01(420, 620, y)) * (1 - step01(0.16, 0.27, steep)) * step01(0.85, 1.05, Math.hypot(u / 760, (v + 60) / 330));
      // (thinner far up the hill, where a wood is only the look of a wood)
      const away = Math.hypot(u, v * 1.15), far = step01(520, 1250, away), hill9 = step01(470, 640, away), keep = (0.90 - 0.55 * far) * wood * (1 - 0.22 * hill9);
      const up1 = hill9 > 0.3 && N > 0.46 && steep < 0.34 && y > 9, deep1 = up1 && wood > 0.4 ? least(u, v, 15) : 0;
      if (deep1 > 0.42 && (i + (j >> 1)) % 2 === 0 && j % 2 === 0 && !lane(u, v) && Math.abs(track(u, v)) > 20) { patch9(u, v, (0.80 + 0.20 * step01(0.4, 0.9, deep1)) * (0.98 + 0.28 * rnd()), r2 > 0.42 + 0.3 * step01(0.42, 0.58, grain(p.x / 870, p.z / 870, 0))); continue; }
      if (up1 && deep1 < 0.5 && !lane(u, v)) {              // the rim
        const near1 = wood > 0.4 ? 1 : most(u, v, 13);
        if (near1 > 0.3) {
          const q = rnd(), a = u + (rnd() - 0.5) * T.step, b = v + (rnd() - 0.5) * T.step;
          if (r < (wood > 0.4 ? 0.86 : 0.25) * near1) { const kind = r2 < 0.36 ? 0 : r2 < 0.58 ? 4 : r2 < 0.70 ? 1 : r2 < 0.97 ? 2 : 5; put(u, v, (kind === 2 || kind === 5 ? 7 + 6 * rnd() : 8 + 9 * rnd()) * (wood > 0.4 ? 0.70 + 0.35 * rnd() : 0.42 + 0.36 * rnd()), kind, 0.42); }
          if (q < (wood > 0.4 ? 0.28 : 0.24) && !lane(a, b)) put(a, b, q < 0.09 ? 4 + 3 * rnd() : 1.5 + 2.3 * rnd(), q < 0.09 ? 0 : q < 0.24 ? 3 : 7, 0.18);
          continue;
        }
      }
      if (r < keep && !lane(u, v)) { const rim = step01(0.50, 0.56, N); const kind = r2 < 0.42 ? 0 : r2 < 0.62 ? 4 : r2 < 0.84 + 0.1 * rim ? 1 : r2 < 0.985 ? 2 : 5; put(u, v, (kind === 2 || kind === 5 ? 8 + 6 * rnd() : 10 + 9 * rnd()) * (0.62 + 0.38 * rim) * (1 + 0.25 * far), kind + (deep1 >= 0.5 ? 30 : 0), 0.42); continue; }      // (+30: one of a wood up the hill, drawn as a tree from near by only)
      if (steep > 0.24) { if (steep < 0.38 && y > 40 && r < 0.30 * step01(0.42, 0.58, grain(p.x / 420, p.z / 420, 1)) * (1 - 0.6 * far)) put(u, v, 1.6 + 3.2 * r2 * r2 + 0.9 * rnd(), r2 < 0.75 ? 3 : 7, 0.16); continue; }      // (gorse and thorn hold on where it is too steep for a tree: seen through the film's long lens the bare hillside was a smear)
      const patch = grain(p.x / 420, p.z / 420, 1), scrub = step01(0.44, 0.60, patch) * (1 - wood) * step01(5, 12, y) * (1 - 0.85 * step01(650, 1250, away));
      if (r > 0.976 && y > 9 && !lane(u, v)) put(u, v, 6 + 7 * rnd(), r2 < 0.38 ? 1 : r2 < 0.68 ? 2 : 5, 0.35);
      else if (r > 0.40 && r < 0.40 + 0.42 * scrub) put(u, v, 1.1 + 2.6 * r2 * r2 + 1.1 * rnd(), 3, 0.16);
    }
  });
  // between the fence and the sea, and round the shore: reeds in the ditch, tough grass on top of the beach, bramble and gorse, a few trees bent by the wind
  jobs.push(() => {
    const free = (u, v) => track(u, v) > 4 && Math.abs(u - pathAt(v)) > 2.6 && clear(u, v);
    for (let u = -556; u < 586; u += 1.5) if (grain(u / 90 + 0.3, 0.21, 1) + 0.12 * rnd() > 0.50 && Math.abs(u - DITCH.gap) > 5) put(u + rnd(), DITCH.v + DITCH.wave * Math.sin(u / 61) + (rnd() < 0.5 ? -1 : 1) * (0.5 + 1.6 * rnd()), 0.8 + 1.1 * rnd(), 6, 0.05);
    const tufts = (u, v, du, dv) => { let k = 0; while (k++ < 90 && H[at(u, v)] > 6.6) { u += du * 4; v += dv * 4; } if (k < 90) for (let q = 1 + 1.6 * rnd(); q > 0; q--) { const a = u - du * 26 * rnd() * rnd() + (rnd() - 0.5) * 5, b = v - dv * 26 * rnd() * rnd() + (rnd() - 0.5) * 5; if (free(a, b)) put(a, b, 0.55 + 0.75 * rnd(), 6, 0.05); } };
    for (let u = -640; u < 660; u += 5.4) tufts(u, 236, 0, 1);
    for (let v = -240; v < 236; v += 7) tufts(-650, v, -1, 0);
  });
  jobs.push(() => {
    for (let k = 0; k < 1700; k++) {
      const u = -690 + 1330 * rnd(), v = 160 + 230 * rnd(), y = H[at(u, v)], g = grain(u / 230 + 0.6, v / 230, 1), r = rnd();
      if (y < 5 || track(u, v) < 4 || Math.abs(u - pathAt(v)) < 3 || !clear(u, v) || g + 0.10 * rnd() < 0.52) continue;
      if (r > 0.95 && !lane(u, v)) put(u, v, 4 + 3.5 * rnd(), 5, 0.3); else put(u, v, 1.0 + 1.8 * rnd() * rnd() + 0.6 * rnd(), r < 0.60 ? 7 : 3, 0.16);
    }
  });
  // to either side of the mown way in, where the heath was one dark smear under whoever comes in to land: gorse and bramble in thickets with ways between them, a thorn here and there
  jobs.push(() => {
    for (let k = 0; k < 1400; k++) {
      const u = -646 - 850 * rnd(), side = rnd() < 0.5 ? -1 : 1, v = side * (45 + 330 * rnd() ** 1.35), y = H[at(u, v)], g = grain(u / 260 + 0.13, v / 260 + 0.4, 1) + 0.6 * (grain(u / 61, v / 61, 0) - 0.5), r = rnd();
      if (y < 5.5 || Math.abs(u + 630) < 9 || track(u, v) < 5 && track(u, v) > -5 || !clear(u, v) || g + 0.05 * rnd() < 0.505) continue;
      put(u, v, (1.3 + 2.3 * rnd() * rnd() + 0.6 * rnd()) * (0.7 + 0.6 * step01(0.50, 0.62, g)), r < 0.56 ? 3 : 7, 0.18);
    }
  });
  return { jobs, map, spots, looks, tilts, H, at };
}

// ---- walls, crofts and stones: [u, v, the way its longer side runs]
const CROFTS = [[-655, -352, 0.3], [560, 262, 1.2], [-300, -470, 0.1]];
const WALLS = [[[-640, 226], [-420, 232], [-120, 224], [160, 230], [420, 226], [640, 214]], [[-520, -306], [-512, -420], [-528, -560], [-500, -700]], [[402, -300], [418, -400], [408, -520]], [[-512, -420], [-330, -432], [-180, -410], [40, -400], [220, -380], [418, -400]], [[-120, 224], [-112, 300], [-126, 372]], [[-640, 226], [-660, 320]], [[420, 226], [436, 330]]];
export function aroundStones(B, isl, L, heightAt) {
  const rnd = mulberry(909), y = (u, v) => { const p = L.at(u, v); return heightAt(p.x, p.z); }, jobs = [];
  jobs.push(() => {
    B.at(L.x, L.z, 0, L.ax, L.az);
    for (const line of WALLS) for (let k = 1; k < line.length; k++) {
      const [u0, v0] = line[k - 1], [u1, v1] = line[k], len = Math.hypot(u1 - u0, v1 - v0), m = Math.max(1, Math.round(len / 6)), nu = -(v1 - v0) / len, nv = (u1 - u0) / len;
      let a = null;
      for (let i = 0; i <= m; i++) {
        const t = i / m, w = (rnd() - 0.5) * 0.5, u = u0 + (u1 - u0) * t + nu * w, v = v0 + (v1 - v0) * t + nv * w, g = y(u, v), b = { u, v, g, top: g + 1.15 + 0.3 * rnd() - (rnd() < 0.06 ? 0.7 : 0) };
        if (a && g > 3 && Math.abs(b.g - a.g) < 0.5 * len / m) {                                    // (here and there it has fallen down)
          const c = 0.75 + 0.5 * rnd(), col = [0.215 * c, 0.204 * c, 0.182 * c], E = (q, s, h, y) => [q.u + nu * s * h, y, q.v + nv * s * h];
          B.solid((a.u + b.u) / 2, a.g - 1, (a.v + b.v) / 2);
          for (const s of [-1, 1]) B.face([E(a, s, 0.45, a.g - 1), E(b, s, 0.45, b.g - 1), E(b, s, 0.25, b.top), E(a, s, 0.25, a.top)], col, -1);
          B.face([E(a, -1, 0.25, a.top), E(b, -1, 0.25, b.top), E(b, 1, 0.25, b.top), E(a, 1, 0.25, a.top)], col.map(x => x * 1.15), -1);
        }
        a = b;
      }
    }
    for (const [u, v, turn] of CROFTS) {
      const p = L.at(u, v), w = L.heading + turn, g = y(u, v), c = Math.cos(w), s = Math.sin(w);
      B.at(p.x, p.z, 0, c, s);
      house(B, 0, 0, g, 13, 6.5, 3.2, 3, [0.52, 0.50, 0.45], [0.12, 0.125, 0.135], 2.4); house(B, 14, 5, g, 6, 10, 2.8, 2.6, [0.24, 0.225, 0.205], [0.17, 0.13, 0.10], -1);
      B.box(-5.6, 0, g + 5, g + 7.4, 0.9, 0.9, [0.3, 0.28, 0.25]);
      for (const [a, b, l, d] of [[0, -12, 34, 0.6], [0, 15, 34, 0.6], [-17, 1.5, 0.6, 27], [21, 1.5, 0.6, 27]]) B.box(a, b, g - 2, g + 1.1, l, d, [0.20, 0.19, 0.17], -1);
    }
  });
  // the path to the beach: a post every so often on either side, some with their rope; and timber the sea has brought
  jobs.push(() => {
    B.at(L.x, L.z, 0, L.ax, L.az); const wood = [0.20, 0.165, 0.12], was = {};
    for (let v = 214; v < 372; v += 9) for (const s of [-1, 1]) {
      const u = pathAt(v) + s * 1.7, g = y(u, v), t = g + 0.85 + 0.12 * rnd(), a = was[s];
      if (rnd() < 0.12) { was[s] = null; continue; }
      B.box(u, v, g - 0.4, t, 0.11, 0.11, wood);
      if (a) B.face([[a.u, a.t - 0.12, a.v], [u, t - 0.12, v], [u, t - 0.17, v], [a.u, a.t - 0.17, a.v]], [0.30, 0.27, 0.21]);
      was[s] = { u, v, t };
    }
    for (let k = 0; k < 13; k++) {
      let u = -620 + 1150 * rnd(), v = 250; while (v < 640 && y(u, v) > 2.6 + 0.8 * (k % 3)) v += 4;
      const p = L.at(u, v), g = y(u, v), a = rnd() * 6.28, l = 2 + 4 * rnd(), r = 0.12 + 0.16 * rnd(); if (g < 1.5 || g > 6) continue;
      B.at(p.x, p.z, 0, Math.cos(a), Math.sin(a)); B.box(0, 0, g - 0.15, g + 2 * r - 0.08, l, 2 * r, [0.27, 0.245, 0.21]); if (k % 2) B.box(l * 0.3, 0.5, g - 0.1, g + r, 0.14, 1.1, [0.25, 0.225, 0.19]);
    }
  });
  // boulders: along the beach, thick in some places; and on the hill, under the rock
  const feet = [];
  jobs.push(() => {
    const shore = (u, v, du, dv) => { for (let k = 0; k < 120; k++) { if (y(u, v) <= 0.6) return [u, v]; u += du * 6; v += dv * 6; } return null; };
    const drop = (u, v, r, high = 0.34) => { const p = L.at(u, v), g = y(u, v); feet.push({ x: p.x - isl.x, z: p.z - isl.z, y: g > 0.2 ? g : -1.2, r, tall: r * (high + 0.34 * rnd()), hill: high > 0.4 }); };
    const heap = q => { if (!q) return; for (let k = 2 + rnd() * 9; k > 0; k--) drop(q[0] + (rnd() - 0.5) * 44, q[1] + (rnd() - 0.5) * 44, 0.9 + 3.6 * rnd() * rnd() * rnd() + 0.7 * rnd()); };
    for (let k = 0; k < 17; k++) heap(shore(-900 + 1700 * rnd(), 240, 0, 1));
    for (let k = 0; k < 15; k++) heap(shore(-620, -700 + 900 * rnd(), -1, 0));
    for (let k = 0; k < 900 && feet.length < 320; k++) {
      const u = -900 + 2300 * rnd(), v = -320 - 700 * rnd() * rnd(), s = Math.hypot(y(u + 12, v) - y(u - 12, v), y(u, v + 12) - y(u, v - 12)) / 24;
      if (s > 0.42 && s < 0.95) drop(u, v, 0.5 + 1.5 * rnd() * rnd(), 0.72);      // (taller than they were, and the hill's own dark: flat pale ones looked like lentils through a long lens)
    }
  });
  for (let k = 0; k < 4; k++) jobs.push(() => { const part = feet.filter((_, i) => i % 4 === k); buildCrags(B, isl, part.filter(f => !f.hill), [0.215, 0.203, 0.185], 21 + k); buildCrags(B, isl, part.filter(f => f.hill), [0.118, 0.116, 0.096], 31 + k); });
  return jobs;
}

// ---- the pictures of the trees: 1024 x 256 in two channels, eight of them side by side (0 fir, 1 pine, 2 birch, 3 gorse, 4 an old fir with gaps, 5 a tree bent by the wind, 6 reeds, 7 bramble; 3, 6 and 7 fill the lower half only): how light each spot is, and how much of it is there.
// Drawn as one draws a tree: from its back to its front, bough by bough, each a brush of short strokes.
export const PICS = { w: 1280, h: 256, one: 128, many: 10 };
// The pictures as the game shows them (tools/baketrees.py): photographs, and what was grown and drawn in three dimensions; the colour of each point, all of one mean brightness, and how much
// is there. What treePictures() paints here stands in only where that file cannot be had.
export const SHEET = { file: 'art/trees-4.webp', w: 2304, h: 384 };
// what is painted here, laid out in the same way: grey, and green where there is a photograph of leaves
export function paintedSheet(data) {
  const { w, h, one } = PICS, W = w + 2 * one, out = new Uint8Array(W * h * 4);          // (the eleventh and twelfth are the ninth over again: stands)
  for (let y = 0; y < h; y++) for (let x = 0; x < W; x++) { const from = x < w ? x : 8 * one + x % one, o = y * W + x, i = y * w + from, k = Math.floor(from / one), l = data[i * 2] / 255, v = 0.10 * (0.17 + 2 * l), leaf = k < 6 && !(k === 3 && y > h / 2) || k === 8 ? [0.85, 1.10, 0.45] : [1, 1, 1]; for (let c = 0; c < 3; c++) out[o * 4 + c] = clamp(255 * Math.sqrt(v * leaf[c]), 0, 255); out[o * 4 + 3] = data[i * 2 + 1]; }
  return out;
}
// How wide each picture of a tree is for its height, and how light the kinds that are photographs are (their own mean, a third up: a photograph has the shade between the leaves in it). For every shader that draws them
// (the sheet is twelve pictures wide; whoever draws one still counts its place in tenths, so that 1.0 to 1.1 is the eleventh and 1.1 to 1.2 the twelfth: a loose stand, for the rim of a wood)
export const PIC_ACROSS = '#define PIC_ACROSS 0.8333333\n';
export const LEAVES = /* glsl */`
float wideOf(float k) { return k < 0.5 ? 0.54 : k < 1.5 ? 0.65 : k < 2.5 ? 0.98 : k < 4.5 ? 0.59 : 1.02; }
vec3 leafOf(float k, float a, float b) { return mix(vec3(1.07, 1.0, 0.88), vec3(0.93, 1.0, 1.03), a) * (0.76 + 0.48 * b) * (k < 0.5 ? 0.036 : k < 1.5 ? 0.044 : k < 2.5 ? 0.041 : k < 3.5 ? 0.034 : k < 4.5 ? 0.049 : k < 5.5 ? 0.050 : k < 8.25 ? 0.023 : 0.0225); }
`;
export function treePictures() {
  const { w, h, one } = PICS, data = new Uint8Array(w * h * 2), jobs = [];
  const dot = (k, x, y, r, light, thin = 1) => {             // x, y in the picture's own dots, y from the ground up
    const X0 = k * one;
    for (let b = Math.max(0, Math.floor(y - r)); b <= Math.min(h - 2, y + r); b++) for (let a = Math.max(3, Math.floor(x - r)); a <= Math.min(one - 4, x + r); a++) {
      if ((a - x) ** 2 + ((b - y) / thin) ** 2 > r * r) continue;
      const o = (b * w + X0 + a) * 2; data[o] = clamp(light * 255, 0, 255); data[o + 1] = 255;
    }
  };
  const line = (k, x0, y0, x1, y1, r0, r1, light) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)); for (let i = 0; i <= n; i++) { const t = i / n; dot(k, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r0 + (r1 - r0) * t, light); } };
  // a fir: boughs that hang a little and lift at their tips, longest a sixth of the way up. An old one has lost some of them, and stands a little crooked
  const fir = (k, seed, many, old) => () => {
    const rnd = mulberry(seed), M = one / 2, lean = y => old * 5 * Math.sin(y / 58), gaps = Array.from({ length: 11 }, () => [0.12 + 0.8 * rnd(), rnd() < 0.5 ? -1 : 1, 0.03 + 0.05 * rnd()]);
    for (let y = 0; y < 246; y += 4) line(k, M + lean(y), y, M + lean(y + 4), y + 4, 2.6 - 1.8 * y / 246, 2.6 - 1.8 * (y + 4) / 246, 0.16 + 0.10 * old);
    for (let b = 0; b < many; b++) {
      const back = b < many * 0.4, t = rnd() ** (old ? 1.05 : 1.25), y = 20 + 226 * t, side = rnd() * 2 - 1; if (old && gaps.some(g => Math.abs(t - g[0]) < g[2] && side * g[1] > -0.25)) continue;
      const L = (54 * (1 - t) ** (old ? 0.62 : 0.86) + 2) * (old ? 0.42 + 0.50 * rnd() + 0.16 * Math.sin(t * 23 + 2 * Math.sign(side)) : 0.72 + 0.34 * rnd()) * (t < 0.06 ? 0.75 : 1), n = Math.max(3, Math.ceil(Math.abs(side) * L)), light = (back ? 0.17 : 0.34) + 0.16 * rnd() + 0.10 * t, hang = old ? 19 : 13;
      for (let i = 0; i <= n; i++) {
        const q = i / n, x = M + lean(y) + side * L * q, yy = y - hang * q * (1 - 0.55 * q) * (1.15 - t) - (1 - Math.abs(side)) * 9;
        const l = light + (back ? 0.08 : 0.30) * q; for (let s = 0; s < 3; s++) dot(k, x + (rnd() - 0.5) * 3, yy - rnd() * (old ? 11 : 7) * (1 - 0.5 * q), 0.7 + 0.7 * rnd(), l - 0.05 * s + 0.12 * (rnd() - 0.5));
      }
    }
  };
  jobs.push(fir(0, 31, 330, 0), fir(4, 58, 430, 1));
  // leaves in clumps round boughs; `lobes`: [x, y, half width, half height]
  const leafy = (k, seed, lobes, clumps, size, base) => {
    const rnd = mulberry(seed);
    for (let c = 0; c < clumps; c++) {
      const f = c / clumps, [lx, ly, lw, lh] = lobes[Math.floor(rnd() * lobes.length)], a = rnd() * 6.283, q = Math.sqrt(rnd()) * (1.04 - 0.35 * f), x = lx + Math.cos(a) * lw * q, y = ly + Math.sin(a) * lh * q, up = clamp((Math.sin(a) * q + 1) / 2, 0, 1), light = base + 0.14 * f + 0.38 * up * (0.4 + 0.6 * f) + 0.12 * (rnd() - 0.5), R = size * (0.7 + 0.6 * rnd());
      for (let s = 0; s < R * R * 0.42; s++) { const b = rnd() * 6.283, d = Math.sqrt(rnd()) * R; dot(k, x + Math.cos(b) * d, y + Math.sin(b) * d * 0.72, 0.8 + 0.8 * rnd(), light + 0.13 * Math.sin(b) + 0.14 * (rnd() - 0.5)); }
    }
  };
  // a pine: a bare leaning trunk, flat plates of needles
  jobs.push(() => {
    line(1, 60, 0, 70, 128, 3.6, 2.6, 0.30); line(1, 70, 128, 62, 228, 2.6, 1.2, 0.30);
    for (const [x, y, a, b] of [[68, 118, 28, 134], [69, 140, 100, 158], [67, 160, 32, 184], [65, 185, 92, 200]]) line(1, x, y, a, b, 1.7, 0.8, 0.26);
    leafy(1, 77, [[42, 140, 32, 15], [86, 158, 32, 17], [44, 182, 32, 18], [82, 200, 32, 18], [62, 226, 28, 18], [64, 176, 30, 34]], 270, 8.5, 0.17);
  });
  // a birch or an oak: a round crown of several heads, sky through it here and there
  jobs.push(() => {
    line(2, 63, 0, 64, 90, 3.4, 2.4, 0.34); line(2, 64, 70, 40, 130, 2, 1, 0.24); line(2, 64, 76, 90, 138, 2, 1, 0.24); line(2, 64, 90, 62, 190, 2, 1, 0.24);
    leafy(2, 131, [[40, 104, 33, 30], [88, 108, 33, 32], [62, 88, 38, 24], [48, 158, 33, 32], [82, 164, 31, 32], [64, 204, 27, 30], [63, 140, 40, 40]], 270, 9, 0.16);
  });
  // a bush (gorse, juniper), wide and low: the lower half of its picture
  jobs.push(() => leafy(3, 211, [[38, 34, 34, 32], [84, 40, 36, 38], [62, 58, 34, 36], [62, 20, 52, 20], [100, 24, 22, 22], [24, 22, 20, 20]], 230, 8, 0.15));
  // several stems from one root, all leaning from the sea's wind, the crown thin on that side
  jobs.push(() => {
    for (const [a, x, y, r] of [[56, 78, 120, 2.6], [60, 40, 104, 2.2], [62, 96, 92, 2.0], [58, 62, 150, 2.2]]) line(5, a, 0, (a + x) / 2 + 3, y * 0.5, r, r * 0.8, 0.30), line(5, (a + x) / 2 + 3, y * 0.5, x, y, r * 0.8, r * 0.4, 0.27);
    leafy(5, 171, [[36, 112, 24, 19], [66, 96, 24, 17], [98, 100, 24, 22], [58, 150, 29, 21], [90, 146, 28, 25], [76, 190, 27, 22], [92, 216, 20, 16], [104, 178, 17, 18]], 235, 7.2, 0.17);
  });
  // reeds and shore grass: a sheaf of blades that bend over, a few with a head of seed
  jobs.push(() => {
    const rnd = mulberry(271);
    for (let b = 0; b < 120; b++) {
      const x = 64 + (rnd() - 0.5) * 62, lean = (x - 64) * 0.55 + (rnd() - 0.4) * 30, tall = (62 + 56 * rnd()) * (1 - Math.abs(x - 64) / 90), light = 0.20 + 0.42 * b / 120 + 0.14 * rnd(); let px = x, py = 0;
      for (let i = 1; i <= 9; i++) { const t = i / 9, qx = clamp(x + lean * t * t, 5, 122), qy = tall * (t - 0.16 * t * t * Math.abs(lean) / 30); line(6, px, py, qx, qy, 1.25 * (1 - 0.6 * t) + 0.35, 1.25 * (1 - 0.6 * t) + 0.3, light + 0.20 * t); px = qx; py = qy; }
      if (b % 9 === 0) line(6, px, py - 6, px + 1, Math.min(py + 5, 124), 1.7, 1.2, 0.36);
    }
  });
  // bramble: low, ragged, twigs standing out of it
  jobs.push(() => {
    const rnd = mulberry(313); for (let b = 0; b < 26; b++) { const x = 22 + 84 * rnd(), a = 0.5 + 2.1 * rnd(), l = 50 + 52 * rnd(); line(7, x, 0, clamp(x + Math.cos(a) * l, 6, 121), Math.min(122, Math.sin(a) * l), 0.9, 0.3, 0.42 + 0.14 * rnd()); }
    leafy(7, 317, [[30, 20, 26, 20], [58, 30, 24, 28], [92, 22, 28, 22], [72, 50, 18, 20], [38, 46, 14, 14], [108, 36, 12, 14]], 190, 6.4, 0.14);
  });
  // and in the upper halves of 3, 6 and 7, for whoever flies low over the hills (trees.js): a boulder with a smaller one beside it, a sheep, a log the sea has left
  jobs.push(() => {
    const rnd = mulberry(401);
    for (const [cx, cy, a, b, tilt] of [[52, 168, 40, 36, 0.25], [98, 148, 22, 17, -0.2]]) for (let i = 0; i < 5200; i++) {
      const x = (rnd() * 2 - 1), y = (rnd() * 2 - 1), q = Math.abs(x + 0.18 * y) ** 2.6 + Math.abs(y - tilt * x) ** 2.4; if (q > 1) continue;
      const facet = y > 0.35 + 0.3 * x ? 0.66 : x < -0.15 + 0.4 * y ? 0.50 : 0.33; dot(3, cx + x * a, Math.max(131, cy + y * b), 0.8 + 1.1 * rnd(), facet + 0.13 * (rnd() - 0.5) - 0.12 * Math.max(0, -y - 0.5) + 0.05 * Math.sin(x * 5 + 2.1) * Math.sin(y * 4.3 + x * 2) + 0.03 * Math.sin(x * 17 - y * 11));
    }
    for (const x of [38, 50, 78, 86]) line(6, x, 131, x + (x < 60 ? 1 : -1), 158, 2.4, 2.8, 0.12);
    for (let i = 0; i < 2600; i++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()), x = 62 + Math.cos(a) * d * 33, y = 174 + Math.sin(a) * d * 20; dot(6, x, y, 1.2 + rnd(), 0.42 + 0.26 * Math.sin(a) * d + 0.14 * (rnd() - 0.5)); }
    for (let i = 0; i < 260; i++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()); dot(6, 101 + Math.cos(a) * d * 11, 180 + Math.sin(a) * d * 9 - Math.cos(a) * d * 4, 1.2, 0.10 + 0.05 * rnd()); }
    line(7, 8, 139, 118, 148, 7, 4.6, 0.40); for (let i = 0; i < 90; i++) { const x = 8 + 104 * rnd(), y = 134 + x * 0.08 + 11 * rnd(); line(7, x, y, Math.min(120, x + 14), y + 1, 0.6, 0.4, 0.28 + 0.42 * (y - 134 - x * 0.08) / 11); }
    line(7, 74, 146, 92, 168, 2.6, 1.0, 0.42); line(7, 40, 143, 30, 156, 2.2, 0.8, 0.46);
  });
  // and in the ninth, below and above, a stand of a dozen trees side by side, firs and a mixed one, for the woods from 260 m on (trees.js): a wood is a wall with
  // a torn top, dark at its foot, and not so many trees on a lawn
  const thicket = (y0, seed, firs) => () => {
    const rnd = mulberry(seed), spot = (x, y, r, l) => { if (y >= -r && y < 122) dot(8, x, y0 + Math.max(y, 0), r, l); };
    for (let x = 12; x < 116; x += 1.5) { const top = (8 + 5 * rnd()) * (1 - (Math.abs(x - 64) / 54) ** 4); for (let y = 0; y < top; y += 2) spot(x, y, 1.5, 0.10 + 0.06 * rnd()); }
    // [where, how tall, light, a fir]: those behind first
    for (const [x0, tall, base, fir1] of firs ? [[40, 100, 0.10, 1], [84, 112, 0.10, 1], [62, 86, 0.14, 0], [23, 84, 0.20, 1], [104, 90, 0.20, 1], [60, 119, 0.24, 1], [84, 70, 0.26, 1]]
      : [[44, 92, 0.10, 0], [90, 98, 0.10, 0], [66, 116, 0.12, 1], [26, 72, 0.18, 0], [68, 84, 0.20, 0], [105, 66, 0.22, 0]]) {
      if (fir1) for (let b = 0; b < 210; b++) {
        const t = rnd() ** 1.1, y = 5 + (tall - 5) * t, side = rnd() * 2 - 1, L = ((0.20 * tall + 1) * (1 - t) ** 0.9 + 0.8) * (0.7 + 0.45 * rnd());
        for (let q = 0; q <= 1; q += 0.12) spot(x0 + side * L * q, y - 7 * q * (1.1 - t) - rnd() * 3, 0.6 + 0.5 * rnd(), (base + 0.22 * q + 0.30 * t) * (0.7 + 0.6 * rnd()));
      } else for (let c = 0; c < 80; c++) {
        const a = rnd() * 6.283, d = Math.sqrt(rnd()), wide = Math.min(tall * 0.27, x0 - 3, 125 - x0), up = Math.sin(a) * d, x = x0 + Math.cos(a) * d * wide, y = tall * 0.60 + up * tall * 0.39, l = base + 0.17 * (up + 1) + 0.12 * c / 80 - 0.04;
        for (let n = 0; n < 14; n++) { const e = rnd() * 6.283, g = Math.sqrt(rnd()) * 4.2; spot(x + Math.cos(e) * g, y + Math.sin(e) * g * 0.75, 0.6 + 0.6 * rnd(), l + 0.14 * Math.sin(e) + 0.12 * (rnd() - 0.5)); }
      }
    }
  };
  jobs.push(thicket(0, 509, true), thicket(130, 613, false));
  // and in the tenth, below and above, rock that stands out of a hillside: blocks one on the other, each lit on its top and dark under its edge, cracks between them, grass on the shelves (trees.js: outcrop)
  const bluff = (y0, seed, tops) => () => {
    const rnd = mulberry(seed), cells = Array.from({ length: 46 }, () => [4 + 120 * rnd(), 118 * rnd(), 0.5 + 0.8 * rnd() ** 2, 0.7 + 1.1 * rnd(), 0.22 + (rnd() - 0.5) * 0.35, rnd()]);      // (blocks: where, how broad and high, turned how much, how light)
    const chip = Array.from({ length: 129 }, () => rnd()); for (let k = 0; k < 2; k++) for (let i = 1; i < 128; i++) chip[i] = (chip[i - 1] + chip[i] + chip[i + 1]) / 3;
    const at = (x, y) => { let a = 1e9, b = 1e9, c = null, dy1 = 0, dx1 = 0; for (const q of cells) { let dx = x - q[0], dy = y - q[1]; [dx, dy] = [dx + dy * q[4], dy - dx * q[4]]; const d = Math.max(Math.abs(dx) * q[2], Math.abs(dy) * q[3], 0.62 * (Math.abs(dx) * q[2] + Math.abs(dy) * q[3])); if (d < a) { b = a; a = d; c = q; dx1 = dx; dy1 = dy; } else if (d < b) b = d; } return [c, b - a, dx1, dy1]; };
    for (let x = 4; x < 124; x += 0.8) {
      let top = 0; for (const [x0, w, hi] of tops) { const e = Math.abs(x - x0) / w; if (e < 1) top = Math.max(top, hi * (1 - e ** 3.2)); } top *= 0.86 + 0.28 * chip[Math.round(x)];
      for (let y = 0; y < Math.min(top, 121); y += 0.8) {
        const [c, seam, dx, dy] = at(x + 2.5 * Math.sin(y * 0.21 + seed), y + 2 * Math.sin(x * 0.17 + seed)), wear1 = rnd() - 0.5;
        let l = 0.30 + 0.20 * c[5] + 0.010 * clamp(dy, -9, 14) - 0.006 * clamp(dx, -16, 16) + 0.12 * wear1;
        if (seam < 1.0) l *= 0.62; else if (seam < 3.2) l += dy > 0 ? 0.12 : -0.08;
        if (top - y < 4) l += 0.20; dot(9, x, y0 + y, 0.8, clamp(l * (0.60 + 0.40 * Math.min(1, y / 16)), 0.04, 0.95));
      }
    }
  };
  jobs.push(bluff(0, 701, [[50, 40, 84], [84, 34, 112], [24, 20, 44], [110, 14, 60]]), bluff(130, 733, [[60, 52, 62], [92, 30, 80], [28, 24, 44]]));
  // (the colour of the leaves carried out past their edge, or the smaller copies would be rimmed with black)
  jobs.push(() => { for (let k = 0; k < PICS.many; k++) { let s = 0, c = 0; for (let y = 0; y < h; y++) for (let x = 0; x < one; x++) { const o = (y * w + k * one + x) * 2; if (data[o + 1]) { s += data[o]; c++; } } const m = s / Math.max(1, c) * 0.8; for (let y = 0; y < h; y++) for (let x = 0; x < one; x++) { const o = (y * w + k * one + x) * 2; if (!data[o + 1]) data[o] = m; } } });
  return { data, jobs };
}

export const STAND_VERT = /* glsl */`
attribute vec2 aTilt;            // how the ground runs under a patch of wood (metres up for a metre along x and z)
attribute vec4 aSpot;            // where it stands in the world, and how tall it is
attribute vec4 aLook;            // which picture (0 to 3), a number of its own, how wide; and sunlight past the hills in the last
uniform sampler2D uWeather, uSkyLut;
uniform vec3 uDrift, uSunDir, uSunLow, uAmbSky;
uniform vec2 uSunAz;
uniform float uAmbK, uSunK, uFill, uFade, uCloudLow, uShadeLow, uAround, uTime, uHazeB;
${MOMENT_PARS}
${CLOUD_SUN}#define SHADE_GREY 0.58
${DAY_SHADE}${AIR_GLSL}${AIR}${DUSKY}varying vec2 vPic;
varying vec3 vSide, vSun, vAmb, vAlb, vAir;
varying vec4 vRest;              // up the tree; how much light comes through it; haze; whether cloud may lie in front
${LEAVES}vec3 skyLut(vec3 d) {
  float e = asin(clamp(d.y, 0.0, 1.0)), v = sqrt(e * 0.63661977);
  vec2 h = d.xz / max(length(d.xz), 1e-5);
  float u = acos(clamp(dot(h, uSunAz), -1.0, 1.0)) * 0.31830989;
  return texture2D(uSkyLut, vec2(u * (127.0 / 128.0) + 0.5 / 128.0, v * (63.0 / 64.0) + 0.5 / 64.0)).rgb;
}
void main() {
  vec3 foot = aSpot.xyz; foot.xz = cameraPosition.xz + mod(foot.xz - cameraPosition.xz + 32768.0, 65536.0) - 32768.0;
  vec3 to = foot - cameraPosition; float dist = length(to), tall = aSpot.w * uFade, code0 = floor(aLook.x + 0.5), in9 = step(29.5, code0), code9 = code0 - 30.0 * in9, top = step(11.5, code9), kind = code9 - 10.0 * top, own = aLook.y / 255.0, grove = step(7.5, kind);
  tall *= 1.0 - in9 * smoothstep(200.0, 280.0, dist + 50.0 * own); if (tall < 0.05 || grove > 0.5 && dist < 75.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }      // (up the hill: trees near by, patches of wood from there on, each changing at a distance of its own)
  { vec4 c = projectionMatrix * viewMatrix * vec4(foot, 1.0); if (dist > 90.0 && (c.w < 0.0 || abs(c.x) > 1.06 * c.w + 40.0) || kind > 5.5 && grove < 0.5 && dist > 700.0 * max(projectionMatrix[1][1], 1.6) / 1.6) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } }      // (not in the picture: nothing to work out)
  vec3 in1 = to / dist, right = normalize(vec3(-in1.z, 0.0, in1.x) + 1e-5);
  // it stands upright, and leans back a little for whoever looks down on it, so that from above it is a crown and not a line
  vec3 up = normalize(mix(vec3(0.0, 1.0, 0.0), cross(right, in1), 0.72 * smoothstep(0.15, 0.85, -in1.y)));
  float reed = step(5.5, kind) * step(kind, 6.5), bush = (1.0 - grove) * max(step(5.5, kind), step(abs(kind - 3.0), 0.5)), wide = grove > 0.5 ? 36.0 * aLook.z / 200.0 * uFade : tall * (reed > 0.5 ? 1.05 : bush > 0.5 ? 1.55 : wideOf(kind)) * aLook.z / 228.0, side = position.x * (own < 0.5 ? 1.0 : -1.0);
  float sway = position.y * position.y * tall * (reed > 0.5 ? 0.06 : 0.011) * (sin(uTime * 1.3 + foot.x * 0.021 + own * 3.0) + 0.5 * sin(uTime * 3.1 + own * 40.0));      // (the wind goes through a wood in waves)
  vec3 wp = foot + right * (position.x * wide + sway) + up * position.y * tall;
  if (grove > 0.5) {      // (a patch of wood leans away from the eye over the ground it stands on: trees.js, grove)
    vec2 on1 = normalize(in1.xz + 1e-5) * 0.8 * wide * (position.y - 0.5); float lat1 = clamp(dot(aTilt, right.xz), -0.9, 0.9); wide /= 1.0 + 1.9 * max(abs(lat1) - 0.25, 0.0); float to1 = dot(aTilt, on1); if (position.y > 0.5 && to1 < 0.0) { float down1 = min(1.0, -1.6 * to1 / tall); on1 *= 1.0 - 0.8 * down1; to1 *= 1.0 - down1; }
    float near9 = smoothstep(120.0, 190.0, dist + 45.0 * own); wp = foot + near9 * (right * (position.x * wide + sway) + vec3(on1.x, to1 + position.y * tall + lat1 * position.x * wide, on1.y));
  }
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
  vPic = vec2((kind + 0.5 + side * 0.97) / 10.0, position.y * (grove > 0.5 ? 0.485 : bush > 0.5 ? 0.49 : 0.985) + 0.004 + 0.5 * top);
  vSide = vec3(position.x * 2.0, position.y, own); vSun = vec3(dot(uSunDir, right), uSunDir.y, -dot(uSunDir.xz, normalize(in1.xz)));
  float past = cloudSun(foot.xz); if (uBigAt.w > 0.0) past *= bigShade(foot, uSunDir).x; float shade = aLook.w / 255.0 * past;
  vAlb = kind < 5.5 || grove > 0.5 ? leafOf(grove > 0.5 ? 8.0 + 0.5 * top : kind, own, fract(own * 7.3)) : (kind < 6.5 ? mix(vec3(0.040, 0.054, 0.020), vec3(0.092, 0.078, 0.036), own) : mix(vec3(0.050, 0.068, 0.027), vec3(0.100, 0.082, 0.042), own)) * ${LEAF};
  vec3 sunE = mix(uSunLow, dot(uSunLow, vec3(0.30, 0.60, 0.10)) * vec3(1.32, 0.96, 0.64), 0.55 * (1.0 - smoothstep(0.04, 0.22, uSunDir.y))) * uSunK * shade * 0.3183;      // (softened, as on the land)
  vAmb = (uAmbSky * 0.62 * 2.6 + vec3(0.8, 0.95, 1.15) * uFill * 0.72) * uAmbK * dusky() * (1.0 + 0.6 * smoothstep(0.060, 0.035, uAmbSky.g));      // (by moonlight too: trees.js)
  vAmb = dayShade(vAmb, sunE / max(shade * 0.3183, 1e-3), 0.75, 1.0, past);
  vAmb *= 1.0 + grove * (0.15 + vec3(0.50, 0.30, 0.42) * (1.0 - smoothstep(0.08, 0.55, dot(sunE, vec3(0.3, 0.6, 0.1)) / (dot(sunE + vAmb, vec3(0.3, 0.6, 0.1)) + 1e-5))));      // (the roof of a wood sees the whole sky: trees.js)
  vAmb *= 1.0 + 0.9 * bush;                                 // (low things have the bright ground all round them; without it they were black holes in the hill)
  if (uMoAc.x + uMoBc.x > 0.0) vAmb += momentLand(foot + vec3(0.0, 0.6 * tall, 0.0), normalize(vec3(-in1.x, 0.6, -in1.z))) * 0.3183;
  float h0 = cameraPosition.y, h1 = max(wp.y, 0.0), dh = h0 - h1; vec3 haze = airLeft(uHazeB * dist * airShare(h0, h1), dist);
  haze *= 1.0 - uAround * 0.30 * (1.0 - exp(-max(dist - 1200.0, 0.0) / 2400.0)) * exp(-h1 / 150.0) * (1.0 - smoothstep(0.06, 0.30, uSunDir.y));      // (valley() in around.js)
  vAir = airBefore(airColor(skyLut(normalize(vec3(in1.x, 0.004, in1.z))), uAmbSky, dist, uSunDir.y), dist, aLook.w / 255.0) * (1.0 - haze);
  vAlb *= 3.1; vAmb *= haze; vSunE_ = sunE * haze;
  vRest = vec4(mix(position.y, 0.30 + 0.70 * position.y, grove), 0.55 * pow(max(dot(in1, uSunDir), 0.0), 6.0), dist, 1.0 - step(uCloudLow, 700.0) * smoothstep(uCloudLow + 120.0, uCloudLow + 240.0, wp.y));
}`.replace('varying vec3 vSide,', 'varying vec3 vSunE_;\nvarying vec3 vSide,');
export const STAND_FRAG = /* glsl */`
${PIC_ACROSS}uniform sampler2D uPics, uCloudTex;
uniform vec2 uVeilRes;
uniform float uCloudLow;
varying vec2 vPic;
varying vec3 vSunE_, vSide, vSun, vAmb, vAlb, vAir;
varying vec4 vRest;
void main() {
  // (no two firs, pines or birches alike, round 25: each has its picture drawn a little crooked and its boughs moved up or down by its own number, nothing at the picture's rim)
  vec2 at = vPic; if (vPic.x < 0.5 && (vPic.x < 0.3 || vPic.x > 0.4)) { float in2 = 1.0 - vSide.x * vSide.x, up2 = vSide.y * (1.0 - vSide.y); at += vec2((vPic.x < 0.1 ? 0.0060 : 0.0045) * in2 * sin(vSide.y * 3.4 + vSide.z * 43.0) * min(1.0, 3.0 * vSide.y), 0.20 * up2 * sin(vSide.y * 5.0 + vSide.z * 71.0)); }
  else if (vPic.x > 0.8 && vPic.x < 0.9 || vPic.x > 1.0) at.x += 0.010 * vSide.y * (1.0 - vSide.x * vSide.x) * sin(vSide.y * 2.1 + vSide.z * 43.0);
  vec4 t = texture2D(uPics, vec2(at.x * PIC_ACROSS, at.y));
  if (t.a < mix(0.42, 0.30, smoothstep(300.0, 1200.0, vRest.z)) - 0.16 * smoothstep(4000.0, 7000.0, vRest.z)) discard;      // (the smaller copies are thinner, those of blades of grass most of all)
  // (a bush does not end in a ruled line: its foot goes into the grass here deeper, there less, and most at its sides)
  { float k8 = floor(vPic.x * 10.0); if ((k8 == 3.0 || k8 > 5.5 && k8 != 8.0 && k8 < 9.5) && vSide.y < 0.03 + 0.16 * vSide.x * vSide.x + 0.07 * abs(sin(vSide.x * 17.0 + vSide.z * 31.0)) + 0.05 * abs(sin(vSide.x * 41.0 + vSide.z * 77.0))) discard;
    // (nor a fir: its lowest boughs hang at different heights, higher the further out. The photograph ended in a ruled line, and every fir near by was a paper cone set on the grass)
    // (an oak's crown is boughs that lean out here and stop short there: the picture's own was an egg on a stick, and a stand of leaf trees a loaf with square ends)
    if (k8 == 2.0 && vSide.y > 0.26) { vec2 e8 = vec2(vSide.x, (vSide.y - 0.60) * 2.5); float a8 = atan(e8.x, e8.y); if (length(e8) > 0.84 + 0.11 * sin(a8 * 3.0 + vSide.z * 43.0) + 0.09 * sin(a8 * 7.0 + vSide.z * 97.0) + 0.04 * sin(a8 * 19.0)) discard; }
    if (k8 == 0.0 && vSide.y < 0.012 + 0.085 * vSide.x * vSide.x + 0.050 * abs(sin(vSide.x * 7.0 + vSide.z * 31.0)) + 0.030 * abs(sin(vSide.x * 19.0 + vSide.z * 77.0))) discard; }
  // (tools/baketrees.py writes the square root of a colour whose mean brightness is 0.10)
  vec3 c = t.rgb * t.rgb * 10.0; float bright = dot(c, vec3(0.2126, 0.7152, 0.0722)), l = min(0.12 + 0.30 * bright, 0.95);
  float round1 = vPic.x > 0.8 ? 0.30 : 0.62; vec3 n = normalize(vec3(vSide.x * round1 + (l - 0.4) * 0.9, 0.30 + 0.9 * l, 0.75));      // (round, a stand or a rock hardly, and every bough lit from its own top)
  float sun = max(dot(n, vSun), 0.0) * (0.34 + 1.20 * l) * mix(0.62, 1.0, smoothstep(0.0, 0.45, vRest.x)) + vRest.y * (0.35 + l) * (1.25 - t.a * 0.5); sun *= 0.64;
  float open = (0.40 + 0.90 * l) * mix(0.60, 1.0, smoothstep(0.0, 0.6, vRest.x));
  if (vPic.x < 0.1) open *= mix(0.55, 1.0, smoothstep(0.0, 0.16, vSide.y));      // (in under its skirts it is dark)
  else if (vPic.x > 0.8 && vPic.x < 0.9 || vPic.x > 1.0) { float in8 = mix(0.90, 1.0, smoothstep(0.0, 0.22, vSide.y + 0.08 * sin(vSide.x * 11.0 + vSide.z * 60.0))); open *= in8; sun *= in8; }      // (and between the trunks of a wood's edge: lit down to a ruled foot, a stand was a clipped hedge set on the grass)
  vec3 col = vAlb * c * 0.70 * (vSunE_ * sun + vAmb * open) + vAir;
  float above = vRest.w * smoothstep(uCloudLow, uCloudLow + 40.0, cameraPosition.y);
  if (above > 0.0) { vec4 cl = texture2D(uCloudTex, gl_FragCoord.xy / uVeilRes); col = mix(col, col * cl.a + cl.rgb, above); }
  gl_FragColor = vec4(col, 1.0);
}`;

// The shadow each of those near by throws on the grass: the same picture laid flat, away from the sun, along the way the ground leans there. It takes
// from the ground what the sun gives it and leaves what the sky gives; at dusk, when the sun gives next to nothing, there is next to none.
export const SHADE_VERT = /* glsl */`
attribute vec4 aSpot, aLook;
attribute vec2 aLean;            // the ground's slope there, east and south
uniform sampler2D uWeather;
uniform vec3 uDrift, uSunDir, uSunLow, uAmbSky;
uniform float uAmbK, uSunK, uFill, uFade, uCloudLow, uShadeLow, uAround;
varying vec2 vPic;
varying float vDark;
${CLOUD_SUN}${DUSKY}
${LEAVES}void main() {
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vPic = vec2(0.0); vDark = 0.0;
  vec3 foot = aSpot.xyz; foot.xz = cameraPosition.xz + mod(foot.xz - cameraPosition.xz + 32768.0, 65536.0) - 32768.0;
  float dist = length(foot - cameraPosition), code0 = floor(aLook.x + 0.5), in9 = step(29.5, code0), kind = code0 - 30.0 * in9, bush = max(step(5.5, kind), step(abs(kind - 3.0), 0.5)), own = aLook.y / 255.0; if (in9 > 0.5 && dist > 270.0) return;
  float sunUp = max(uSunDir.y, 0.0), s = dot(uSunLow, vec3(0.3, 0.6, 0.1)) * uSunK * sunUp * 0.3183, a = dot((uAmbSky * 2.6 + vec3(0.8, 0.95, 1.15) * uFill) * uAmbK * dusky(), vec3(0.3, 0.6, 0.1));
  float lit = aLook.w / 255.0 * cloudSun(foot.xz);
  vDark = s * lit / (s * lit + a) * (1.0 - smoothstep(600.0, 1000.0, dist)) * uFade;
  float tall = aSpot.w * uFade, wide = tall * (bush > 0.5 ? 1.55 : wideOf(kind)) * aLook.z / 228.0;
  // (in the shade of a hill or a cloud nothing throws a shadow, but the ground under a tree still sees less sky: without that every tree there hung a little over the grass)
  if (vDark < 0.24) {
    vDark = 0.42 * (1.0 - smoothstep(260.0, 420.0, dist)) * uFade; if (vDark < 0.02) return;
    vec2 q = vec2(position.x * 2.0, position.y * 2.0 - 1.0), o = q * wide * (kind == 0.0 || bush > 0.5 ? 0.62 : 0.42);
    gl_Position = projectionMatrix * viewMatrix * vec4(foot.x + o.x, foot.y + 0.35 + 0.03 * aSpot.w + 0.12 + dist * 0.0012 + dot(aLean, o), foot.z + o.y, 1.0); vPic = q + 10.0; return;
  }
  vec2 way = -normalize(uSunDir.xz + 1e-5), along = way * tall * min(sqrt(max(1.0 - uSunDir.y * uSunDir.y, 0.0)) / max(uSunDir.y, 0.05), 3.2), side = vec2(-way.y, way.x) * wide, d = along * position.y + side * position.x;
  // (the ground may bend up in front of it: a little clear of it, more the further off it is seen)
  vec3 wp = vec3(foot.x + d.x, foot.y + 0.35 + 0.03 * aSpot.w + 0.12 + dist * 0.0012 + dot(aLean, d), foot.z + d.y);
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
  vPic = vec2((kind + 0.5 + position.x * 0.97) / 10.0, position.y * (bush > 0.5 ? 0.49 : 0.985) + 0.004);
}`;
export const SHADE_FRAG = /* glsl */`
${PIC_ACROSS}uniform sampler2D uPics;
varying vec2 vPic;
varying float vDark;
void main() {
  if (vPic.x > 5.0) { vec2 q = vPic - 10.0; float r = min(dot(q, q), 1.0); gl_FragColor = vec4(vec3(1.0 - vDark * (1.0 - r) * (1.0 - r)), 1.0); return; }      // (a dark round its foot: whoever stands in the shade)
  gl_FragColor = vec4(vec3(1.0 - vDark * 0.92 * smoothstep(0.15, 0.75, texture2D(uPics, vec2(vPic.x * PIC_ACROSS, vPic.y), 1.0).a)), 1.0);
}`;

// What rock is made of until its picture (art/crag.webp) has come, or if it never does: a small rough one worked out here in a few milliseconds, with the same four numbers in it
// (land-worn.js, ROCK_PARS). One grey point stood here, and in the first seconds of a page every cliff was a smooth grey slab.
export function roughRock(n = 64) {
  const out = new Uint8Array(n * n * 4), hi = new Float32Array(n * n), at = new Int32Array(n), to = new Int32Array(n), part = new Float32Array(n);
  for (const [m, k] of [[4, 1], [8, 0.55], [16, 0.32], [32, 0.2]]) {
    const g = new Float32Array(m * m); for (let i = 0; i < m * m; i++) { const h = Math.sin(i * 127.1 + m * 74.7) * 43758.5453; g[i] = h - Math.floor(h) - 0.5; }
    // (lumps with steps between them, not waves: stone breaks)
    for (let x = 0; x < n; x++) { const u = x * m / n, i = Math.floor(u), t = Math.min(1, Math.max(0, (u - i - 0.28) / 0.44)); at[x] = i; to[x] = (i + 1) % m; part[x] = t * t * (3 - 2 * t); }
    for (let y = 0, o = 0; y < n; y++) { const r = at[y] * m, r1 = to[y] * m, b = part[y]; for (let x = 0; x < n; x++, o++) { const i = at[x], i1 = to[x], a = part[x]; hi[o] += k * ((g[r + i] * (1 - a) + g[r + i1] * a) * (1 - b) + (g[r1 + i] * (1 - a) + g[r1 + i1] * a) * b); } }
  }
  for (let y = 0, o = 0; y < n; y++) for (let x = 0; x < n; x++, o += 4) {
    const h = hi[y * n + x], dx = hi[y * n + (x + 1) % n] - hi[y * n + (x + n - 1) % n], dy = hi[((y + 1) % n) * n + x] - hi[((y + n - 1) % n) * n + x], c = v => (v < 0 ? 0 : v > 255 ? 255 : v + 0.5);
    out[o] = c(128 - 200 * dx); out[o + 1] = c(128 - 200 * dy); out[o + 2] = c(121 + 115 * h + 90 * dy); out[o + 3] = c(26 + 70 * Math.max(0, dy));
  }
  return out;
}
// All of it together, for scenery.js. `shared`: the land's own uniforms; `look()`: the towns' material
export class Around {
  constructor({ scene, isl, layout, heightAt, noise, shared, builder, material }) {
    this.isl = isl; this.L = layout; this.ready = false; this.lit = null; this.share = 0;
    const tex = (d, w, h, f, wrap) => { const t = new THREE.DataTexture(d, w, h, f); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.generateMipmaps = true; t.needsUpdate = true; return t; };
    const grey = () => tex(roughRock(), 64, 64, THREE.RGBAFormat, true);
    this.u = { uRelief: { value: tex(Uint8Array.of(128, 128, 128, 0), 1, 1, THREE.RGBAFormat) }, uCliff: { value: grey() }, uAround: { value: 0 } };
    const plan = aroundPlan(isl, layout, heightAt, noise.image.data, noise.image.width), b = builder();
    this.uPics = { value: tex(new Uint8Array(4), 1, 1, THREE.RGBAFormat) }; this.uFade = { value: 1 };
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(Float32Array.of(-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('aSpot', new THREE.InstancedBufferAttribute(new Float32Array(4), 4)); g.setAttribute('aLook', new THREE.InstancedBufferAttribute(new Uint8Array(4), 4)); g.setAttribute('aTilt', new THREE.InstancedBufferAttribute(new Float32Array(2), 2)); g.instanceCount = 1;
    this.stand = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...shared, ...this.u, uFade: this.uFade, uPics: this.uPics }, vertexShader: STAND_VERT, fragmentShader: STAND_FRAG, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }));
    this.stand.name = 'trees round the airfield';
    const f = new THREE.InstancedBufferGeometry(); for (const k of ['position', 'aSpot', 'aLook']) f.setAttribute(k, g.attributes[k]); f.setIndex(g.index); f.setAttribute('aLean', new THREE.InstancedBufferAttribute(new Float32Array(2), 2)); f.instanceCount = 1;
    this.under = new THREE.Mesh(f, new THREE.ShaderMaterial({ uniforms: this.stand.material.uniforms, vertexShader: SHADE_VERT, fragmentShader: SHADE_FRAG, side: THREE.DoubleSide, transparent: true, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }));
    this.under.name = 'shadows of trees'; this.under.renderOrder = -5;
    this.stones = new THREE.Mesh(new THREE.BufferGeometry(), material); this.stones.name = 'walls and stones';
    for (const [k, n] of [['position', 3], ['normal', 3], ['aTint', 4], ['aShade', 2]]) this.stones.geometry.setAttribute(k, new THREE.BufferAttribute(new Float32Array(3 * n), n));
    for (const m of [this.stand, this.under, this.stones]) { m.frustumCulled = false; m.visible = false; scene.add(m); }
    const places = []; this.sight = new InSight(this.stones, places); this.meshes = [this.stones];                             // (for shadeThing in scenery.js, as a town has them)
    let n = 0, k = 0, order = null, spot = null, look = null; const at = [], lean = [];
    this.leaves = (d, w = SHEET.w, h = SHEET.h) => { const old = this.uPics.value; this.uPics.value = tex(d, w, h, THREE.RGBAFormat); this.leafy = true; old.dispose(); };
    this.tasks = [...plan.jobs, ...this._trees(), ...inPlaces(b, aroundStones(b, isl, layout, heightAt), places, { cell: 250 }), () => this._photo(tex),
      () => { this.u.uRelief.value.dispose(); this.u.uRelief.value = tex(plan.map, RELIEF.n, RELIEF.n, THREE.RGBAFormat); },
      () => {
        const s = this.stones.geometry, n = b.pos.length / 3; s.dispose(); const q = this.stones.geometry = new THREE.BufferGeometry();
        q.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b.pos), 3)); q.setAttribute('normal', ways(b.nor)); q.setAttribute('aTint', half(b.tint, 4));
        q.setAttribute('aShade', new THREE.BufferAttribute(new Uint8Array(n * 2), 2, true)); q.setIndex(new THREE.BufferAttribute(new Uint16Array(b.idx), 1));
      },
      // (in four parts, a frame each)
      () => {
        // (in a shuffled order, so that the first so many of them are a thinner wood and not half of one)
        const rnd = mulberry(5); n = plan.spots.length / 4; order = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const o = order[i]; order[i] = order[j]; order[j] = o; }
      },
      () => {
        k = Math.min(n, TREES.most); spot = new Float32Array(k * 4); look = new Uint8Array(k * 4); const tilt = new Float32Array(k * 2);
        for (let i = 0; i < k; i++) { const o = order[i]; for (let c = 0; c < 4; c++) spot[i * 4 + c] = plan.spots[o * 4 + c]; for (let c = 0; c < 3; c++) look[i * 4 + c] = plan.looks[o * 3 + c]; look[i * 4 + 3] = 255; tilt[i * 2] = plan.tilts[o * 2]; tilt[i * 2 + 1] = plan.tilts[o * 2 + 1]; }
        const q = this.stand.geometry; q.dispose(); q.setAttribute('aSpot', new THREE.InstancedBufferAttribute(spot, 4)); q.setAttribute('aLook', new THREE.InstancedBufferAttribute(look, 4)); q.setAttribute('aTilt', new THREE.InstancedBufferAttribute(tilt, 2)); q.instanceCount = this.count = k; this.wanted = n;
      },
      // the shadows: of those within reach of the runway, where the ground is even enough to lay one on
      ...[0, 1, 2, 3].map(part => () => {
        const y = (x, z) => heightAt(x, z);
        for (let i = Math.floor(k * part / 4); i < Math.floor(k * (part + 1) / 4) && at.length < SHADES; i++) { if (look[i * 4] > 7.5 && look[i * 4] < 29.5) continue; const x = spot[i * 4], z = spot[i * 4 + 2], u = (x - layout.x) * layout.ax + (z - layout.z) * layout.az, v = (z - layout.z) * layout.ax - (x - layout.x) * layout.az, gx = (y(x + 9, z) - y(x - 9, z)) / 18, gz = (y(x, z + 9) - y(x, z - 9)) / 18; if (Math.abs(u) < 1150 && v > -620 && Math.hypot(gx, gz) < 0.42) { at.push(i); lean.push(gx, gz); } }
      }),
      () => {
        const p = this.under.geometry, s1 = new Float32Array(at.length * 4), l1 = new Uint8Array(at.length * 4); at.forEach((i, j) => { s1.set(spot.subarray(i * 4, i * 4 + 4), j * 4); l1.set(look.subarray(i * 4, i * 4 + 4), j * 4); });
        p.dispose(); p.setAttribute('aSpot', new THREE.InstancedBufferAttribute(s1, 4)); p.setAttribute('aLook', new THREE.InstancedBufferAttribute(l1, 4)); p.setAttribute('aLean', new THREE.InstancedBufferAttribute(new Float32Array(lean), 2)); p.instanceCount = at.length;
        this.shaded = at; this.spared = 0;
        this.ready = true; this.tasks = []; this.onReady?.();
        for (const l of [b.pos, b.nor, b.tint, b.idx, at, lean]) if (l !== this.shaded) l.length = 0; for (const key in plan) plan[key] = null; order = null;      // (all of it is on the chip or copied: five megabytes that `leaves` above would hold for good)
      }];
  }
  // the pictures of trees: the file, asked for at once; painted here, a piece a frame, where there is no page or the file does not come. Returns what is to be done now
  _trees() {
    const paint = () => { const p = treePictures(); return [...p.jobs, () => { if (!this.leafy) this.leaves(paintedSheet(p.data), PICS.w + 2 * PICS.one, PICS.h); }]; };
    if (typeof Image === 'undefined' || typeof document.createElement !== 'function') return paint();
    const im = new Image(); im.decoding = 'async'; im.src = SHEET.file; inSlices(im, SHEET.w, d => this.leaves(d), () => { const jobs = paint(), next = () => { jobs.shift()?.(); if (jobs.length) requestAnimationFrame(next); }; next(); }, SHEET.h, colourStrip, 1);
    return [];
  }
  // the picture of rock (tools/bakerock.py): four grey ones side by side, 512 x 512 in four channels. Until it is here rock is plain.
  _photo(tex) {
    if (this.rocked) return; this.rocked = true;           // (every island's rock is made of it, so scenery.js asks for it early)
    if (typeof Image === 'undefined' || typeof document.createElement !== 'function') return;
    const im = new Image(); im.src = 'art/crag.webp'; inSlices(im, 512, d => this.cliff(d, 512, tex));      // (a strip a frame: src/picture-slices.js)
  }
  cliff(d, N, tex = (d, w, h, f) => { const t = new THREE.DataTexture(d, w, h, f); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.needsUpdate = true; return t; }) { this.u.uCliff.value.dispose(); const t = this.u.uCliff.value = tex(d, N, N, THREE.RGBAFormat, true); t.anisotropy = 4; t.needsUpdate = true; }
  // the hills' shadow on every tree: `lit` is the island's own (a new sky, or the hour moving)
  shade(lit) {
    if (!this.ready || !lit) return;
    const { isl } = this, n1 = isl.n + 1;
    for (const { geometry: { attributes: a } } of [this.stand, this.under]) { const s = a.aSpot.array, l = a.aLook.array; for (let i = 0; i < a.aSpot.count; i++) l[i * 4 + 3] = lit[Math.round((s[i * 4 + 2] - isl.z + isl.radius) / isl.cell) * n1 + Math.round((s[i * 4] - isl.x + isl.radius) / isl.cell)]; a.aLook.needsUpdate = true; }
  }
  // x, z: from the camera to the airfield; look: the way the camera looks. The relief comes and goes softly, the trees shrink into the painted woods high up.
  see(c, d, x, z, look, smooth, dt = 0.016, spare = 0) {
    if (this.ready && spare !== this.spared) {               // (what the governor wants spared: a tenth fewer trees at each step, and their shadows with them)
      this.spared = spare; const n = this.stand.geometry.instanceCount = Math.round(this.count * (1 - 0.1 * spare)); let m = this.shaded.length; while (m > 0 && this.shaded[m - 1] >= n) m--; this.under.geometry.instanceCount = m;
    }
    const on = this.ready && !smooth; this.share = on ? Math.min(1, this.share + dt / 1.5) : 0; this.u.uAround.value = this.share;
    const k = on ? 1 - step01(700, 1050, c.y) : 0, seen = k > 0.02 && d < SEEN && (d < 1900 || x * look.x + z * look.z + 1900 > 0);
    this.uFade.value = k * this.share; this.stand.visible = seen; this.under.visible = seen && d < 1900 && c.y < 450; this.stones.visible = seen && d < 2600; if (this.stones.visible) this.sight.see();
    return k > 0.5 && this.share > 0.5 && d < SEEN;
  }
}
