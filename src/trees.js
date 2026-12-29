// The woods of the islands, close to: one set of instances that goes with the camera. Nothing is worked out in
// JavaScript and nothing is sent to the graphics chip as the jet moves: each instance is a place in a grid round the
// camera, and its vertex shader asks the island's own heights (a small texture, made once), the lie of the land (land-worn.js) and the woods
// the ground is painted with (COUNTRY_GLSL in town.js) whether a tree stands there, how high the ground is, and lights it there.
// Beyond the grid the painted woods carry on by themselves.
//
// (BEAT, round 30) The places lie tile by tile in the list, some seventy metres a side in the inner ring, and a frame draws only the tiles that are in the picture and have land high enough for
// a tree under them (`Trees._tiles`): all 9,200 places used to be asked, twice each (the trees, their shadows), behind the lens and over the open sea too, by the longest corner shader there is.
//
// Each is a picture of a tree that turns to the camera (two triangles; the pictures are those round the airfield, around.js) and leans back
// for whoever looks down on it. Two rings, both pushed out ahead of the camera, where they are seen: every tree to about 260 m, and one in
// nine from there to 930 m, standing up out of the painted crowns. At the very most 14,900 triangles (18,500 within 130 m of the ground), a third of them in most pictures, and only below 2,600 m.
import * as THREE from 'three';
import { COUNTRY_GLSL, SEGS } from './town.js';
import { STAND_FRAG, SHADE_FRAG, LEAVES } from './around.js';
import { MOMENT_PARS } from './moment.js';
import { AIR_GLSL } from './air.js';
import { CLOUD_SUN, DAY_SHADE, LEAF } from './land-worn.js';
import { CLEAR_LINE, VIADUCT } from './viaduct.js';
import { InSight, SIGHT, seenAt } from './in-sight.js';

const WORLD = 65536;
const near = d => d - WORLD * Math.round(d / WORLD);
// [instances each way from the ring's middle, metres between them, how far ahead of the camera the middle is pushed]
// (and a third, only for whoever flies less than `under` metres over the ground: tussocks, heather, ferns, boulders, what the sea has left on a beach)
const RINGS = [{ half: 31, step: 8.5, ahead: 140 }, { half: 36, step: 26, ahead: 620 }, { half: 24, step: 4.8, ahead: 72, under: 130 }];
const REACH = RINGS[1].half * RINGS[1].step, INNER = RINGS[0].half * RINGS[0].step;

const VERT = /* glsl */`
attribute vec3 aCell;            // which place in the grid, and which ring (0 or 1)
uniform sampler2D uGround, uNoise, uWeather, uSkyLut, uWorn;
uniform float uWornAt, uTime;
uniform vec3 uDrift;
uniform vec4 uGrid;              // the island: half its size, metres to a grid square, points to a side; and 1 when it holds the airfield
uniform vec2 uIsle, uEye;        // the island's middle in the world, and the camera in the island's own metres
uniform vec4 uMid;               // the middle of the two wide rings, likewise
uniform vec2 uMid2;              // and of the close one
uniform vec4 uRoads[${SEGS}];         // (as the land's shader has them)
uniform float uRoadK[${SEGS}];
uniform vec4 uField;             // the airfield, as the land's shader has it (and on a reef the two places where people live: nothing stands within 85 metres of them)
uniform float uReef;             // 1 on an atoll, whose highest ground is ten metres: thorn and trees the wind has bent, in thickets behind the beach
uniform float uStood;            // 1 when the trees round it are drawn by around.js
uniform vec3 uSunDir, uSunLow, uAmbSky;
uniform vec2 uSunAz;
uniform float uAmbK, uSunK, uFill, uFade, uCloudLow, uShadeLow, uHazeB;
${MOMENT_PARS}
${CLOUD_SUN}#define SHADE_GREY 0.58
${DAY_SHADE}#ifdef UNDER
varying float vDark;
#endif
varying vec2 vPic;
varying vec3 vSide, vSun, vSunE, vAmb, vAlb, vAir;
varying vec4 vRest;              // up the tree; how much light comes through it; how far off; whether cloud may lie in front
${COUNTRY_GLSL}
${LEAVES}// (as in around.js, AIR: air in the shadow of the hills does not glow, or a tree stands out orange before a dark slope)
${AIR_GLSL}vec3 airBefore(vec3 air, float dist, float lit) { return mix(min(air, uAmbSky * 2.0), air, max(max(0.25 * lit, smoothstep(1800.0, 7000.0, dist)), smoothstep(0.10, 0.30, uSunDir.y))); }
vec3 skyLut(vec3 d) {
  float e = asin(clamp(d.y, 0.0, 1.0)), v = sqrt(e * 0.63661977);
  vec2 h = d.xz / max(length(d.xz), 1e-5);
  float u = acos(clamp(dot(h, uSunAz), -1.0, 1.0)) * 0.31830989;
  return texture2D(uSkyLut, vec2(u * (127.0 / 128.0) + 0.5 / 128.0, v * (63.0 / 64.0) + 0.5 / 64.0)).rgb;
}
${CLEAR_LINE}vec4 ground(vec2 p) { return texture2D(uGround, ((p + uGrid.x) / uGrid.y + 0.5) / uGrid.z); }
vec3 corner1;
void main() {
  corner1 = position * 0.5;
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vPic = vec2(0.0); vSide = vSun = vSunE = vAmb = vAlb = vAir = vec3(0.0); vRest = vec4(0.0);
#ifdef UNDER
  vDark = 0.0;
#endif
  bool low = aCell.z > 1.5;
  float step2 = low ? ${RINGS[2].step.toFixed(1)} : aCell.z < 0.5 ? ${RINGS[0].step.toFixed(1)} : ${RINGS[1].step.toFixed(1)};
  vec2 cell = floor((low ? uMid2 : aCell.z < 0.5 ? uMid.xy : uMid.zw) / step2) + aCell.xy;
  vec3 r = fract(sin(vec3(dot(cell, vec2(127.1, 311.7)), dot(cell, vec2(269.5, 183.3)), dot(cell, vec2(419.2, 371.9))) + aCell.z * 17.0) * vec3(43758.5453, 22578.1459, 19642.3490));
  vec2 p = (cell + 0.5 + (r.xy - 0.5) * (uReef > 0.5 ? 2.2 : 0.9)) * step2;              // where this tree stands, in the island's own metres (on a reef, where the scrub is seen from above against pale grass, far from its place in the grid: it stood in rows, round 38)
  // (and gathered into thickets round a place in every 64 metres, some close and some loose, round 39: each at its own place they were an orchard)
  if (uReef > 0.5 && !low) { vec2 k1 = floor(p / 64.0), h1 = fract(sin(vec2(dot(k1, vec2(12.71, 31.17)), dot(k1, vec2(26.95, 18.33)))) * 4375.85); p = mix(p, (k1 + 0.15 + 0.70 * h1) * 64.0, 0.35 + 0.37 * fract(17.3 * h1.x + 5.1 * h1.y)); }
  if (max(abs(p.x), abs(p.y)) > uGrid.x - 2.0 * uGrid.y) return;
  float d = length(p - uMid.xy), d1 = length(p - uMid.zw);
  // the rings hand over to each other round the edge of the inner one, and the outer one shrinks into the painted woods. Every tree and every stand at a distance of its own: all at one
  // distance they came up out of the ground in a quarter of a second, a wave that ran through the wood ahead of the jet (tools/landfilm.mjs shows it as a white line)
  float from1 = low ? 40.0 + 40.0 * r.y : ${(INNER - 192).toFixed(1)} + 118.0 * r.y * (2.0 - r.y);
  float size = low ? 1.0 - smoothstep(from1, from1 + 33.0, length(p - uMid2)) : aCell.z < 0.5 ? 1.0 - smoothstep(from1, from1 + 62.0, d) : smoothstep(from1 - 8.0, from1 + 58.0, d) * (1.0 - smoothstep(${(REACH * 0.76).toFixed(1)}, ${(REACH - 40).toFixed(1)}, d1));
  if (size < 0.03) return;
  vec4 g = ground(p);
  // (the close ring comes up out of the ground as one comes down to it, not all at once)
  if (low) size *= 1.0 - smoothstep(85.0, 125.0, cameraPosition.y - g.r);
  if (size < 0.03 || g.r < (low ? 0.9 : uReef > 0.5 ? 2.7 : 9.0) || g.r > (low ? 900.0 : 620.0)) return;
  vec4 worn = textureLod(uWorn, p * uWornAt + 0.5, 0.0); vec2 lie = (worn.rg - 0.50196) * 2.008; lie *= abs(lie) * 6.0;
  float steep = 1.0 - 1.0 / sqrt(1.0 + dot(lie, lie)), spur = worn.b < 0.215 ? -0.62 + (0.62 - 0.45 * smoothstep(0.015, 0.09, steep)) * smoothstep(0.05, 0.62, 10.0 * abs(worn.b - 0.1)) : (worn.b - 0.50196) * 2.0;      // (WORN_LEAN in land-worn.js)
  float bed = abs(worn.b - 0.1); if (bed < 0.009 && g.r > 4.0) return;      // (a burn runs here: LAND_FRAG, burn; and stones lie along it)
  vec2 w = uIsle + p, f = townUV(p);
  if (uGrid.w > 0.5 && onLine(w - vec2(${VIADUCT.x.toFixed(1)}, ${VIADUCT.z.toFixed(1)}), g.r, aCell.z == 1.0 ? 1.0 : 0.0)) return;      // (nor on the old line, or through its viaduct)
  float busy = inTown(f);
  if (uGrid.w > 0.5) { vec2 b = p - uField.xy; b = vec2(dot(b, uField.zw), dot(b, vec2(-uField.w, uField.z)) + 60.0); if (uStood > 0.5 && b.x > -1500.0 && b.x < 1700.0 && b.y > -1500.0 && b.y < 720.0) {
    // (what stands there is around.js's; but the close ring of tussocks, heather and stones is there too, outside the fence: not on the mown way in, the coast road, the track round the field or in the ditch)
    vec2 f9 = vec2(b.x, b.y - 60.0), e9 = abs(f9 - vec2(0.0, -42.0)) - vec2(660.0, 162.0);
    if (!low || max(abs(f9.x) - 612.0, abs(f9.y + 45.0) - 152.0) < 0.0 || f9.x < -510.0 && f9.x > -970.0 && abs(f9.y) < 41.0 || abs(f9.x + 630.0) < 8.0 || f9.y > 150.0 && f9.y < 164.0
      || abs(length(max(e9, 0.0)) + min(max(e9.x, e9.y), 0.0) - 84.0 + 8.0 * sin(f9.x / 93.0 + 0.6) + 7.0 * sin(f9.y / 58.0 + 1.3)) < 5.5) return;
  } busy = max(busy, 1.0 - smoothstep(0.85, 1.05, length(b / vec2(760.0, 330.0)))); }
  if (low && steep > 0.36 || abs(ground(p + vec2(9.0, 6.0)).r - g.r) > (low ? 8.0 : 14.0)) return;      // (at the foot of a wall the ground drawn and the ground asked for are not the same: nothing hangs in the air there)
  float farm = farmland(f, g.r, steep), graze = 0.0, flock = 0.0;
  // the hedges round the fields (LAND_FRAG in scenery.js, "hedge": the same sums): whatever stands nearest to one is moved into it, and the rest of a field is
  // bare but for sheep, where there is grass in it
  bool hedge = false, wall = false; vec2 run = vec2(0.0); float straw = 0.0;
  if (farm > 0.5 && busy < 0.5 && aCell.z != 1.0) {
    vec2 q = w + g.r * vec2(0.30, 0.20); float big = textureLod(uNoise, w / 2900.0, 1.0).r, mid = textureLod(uNoise, q / 330.0, 0.0).r, heath = textureLod(uNoise, q / 870.0 + 0.37, 0.0).r;
    f += (vec2(big, mid) - 0.5) * vec2(190.0, 40.0) + (vec2(mid, heath) - 0.5) * vec2(46.0, 60.0);
    vec2 c = f / vec2(178.0, 104.0); c.x += 0.37 * floor(c.y); vec2 id = floor(c), fr = fract(c), off = (fr - step(0.5, fr)) * vec2(178.0, 104.0), a = abs(off);
    float k = fract(sin(dot(id, vec2(127.1, 311.7))) * 43758.5453);
    if (min(a.x, a.y) < step2 * 0.62) {
      wall = g.r > 22.0 && fract(r.z * 7.0) > 0.10;      // (up there it is a dry wall, a length to each place, and only a thorn bush leans on it now and then)
      if (fract(k * 91.3 + 0.13 * floor((f.x + f.y) / 60.0)) < 0.18) return;
      vec2 go = a.x < a.y ? vec2(-off.x, 0.0) : vec2(0.0, -off.y); go += (r.xy - 0.5) * 1.6;
      p += go.x * uTown.zw + go.y * vec2(-uTown.w, uTown.z); w = uIsle + p; g = ground(p); hedge = true; run = a.x < a.y ? vec2(-uTown.w, uTown.z) : uTown.zw;
    } else { graze = k > 0.3 && k < 0.55 || k > 0.72 && k < 0.9 ? 1.0 : 0.0; if (graze > 0.5 && aCell.z < 0.5) flock = 0.012 + 0.16 * smoothstep(0.53, 0.60, textureLod(uNoise, w / 420.0 + 0.6, 1.0).r); straw = k < 0.15 && aCell.z < 0.5 && r.z < 0.045 ? 1.0 : 0.0; }      // (sheep keep together; and where the corn is cut, bales)
  }
  if (busy < 0.5 && uTown.x < 8e5 && (low || hedge)) for (int i = 0; i < ${SEGS}; i++) { vec2 ab = uRoads[i].zw, q = p - uRoads[i].xy, e = q - ab * clamp(dot(q, ab) * uRoadK[i], 0.0, 1.0); if (dot(e, e) < 46.0) return; }      // (not on the road)
  float n0 = textureLod(uNoise, WOOD_AT(w), 0.0).r - 0.030 * spur, n = n0 + 0.05 * (r.x - 0.5);      // (RAGGED in scenery.js)
  float tilled = smoothstep(0.08, 0.32, farm), wood = woodland(n, g.r, steep, farm, busy) * (1.0 - smoothstep(0.24, 0.44, farm));
  // outside the woods a few stand alone on the open hillsides and along the hedges
  // (and more of them along a burn: birch, alder, gorse, up to where it is too high for them)
  float bank = smoothstep(0.050, 0.022, bed) * smoothstep(330.0, 180.0, g.r), alone = (0.020 + 0.10 * max(-spur, 0.0) + 0.26 * bank) * (1.0 - busy) * step(steep, 0.24) * (1.0 - tilled);      // (nor in the middle of a field)
  if (uReef > 0.5) { if (min(length(p - uField.xy), length(p - uField.zw)) < 85.0) return; alone = 0.95 * smoothstep(0.49, 0.56, textureLod(uNoise, w / 230.0 + 0.2, 0.0).r + 0.06 * (g.r - 4.5)) * smoothstep(0.40, 0.54, textureLod(uNoise, w / 97.0 + 0.7, 0.0).g); }
  float own = fract(r.z * 91.7 + r.x * 13.0), own2 = fract(own * 57.3 + r.y), top = 0.0;
  // rock that stands out of a rocky hillside: the mesh is a point every 30 metres, and what a crag has of blocks and shelves cannot be painted on a smooth slope (few near by, for each is wide)
  bool outcrop = !low && !hedge && busy < 0.5 && farm < 0.3 && steep > 0.13 && steep < 0.50 && fract(own * 31.7) < (aCell.z < 0.5 ? 0.11 : 0.60) * smoothstep(0.13, 0.26, steep) * smoothstep(20.0, 60.0, g.r) && wood < 0.3 && textureLod(uNoise, w / 330.0, 0.0).r > 0.44;
  float close1 = min(1.0, wood * (aCell.z == 1.0 ? 1.75 : 1.40));      // (a wood is closed, crown to crown, but for its rim: a patch at every place, not at six in ten)
  if (!low && !hedge && !outcrop && straw < 0.5 && !(graze > 0.5 && aCell.z < 0.5 && r.z < flock) && r.z > max(close1, alone)) return;
  if (!low && !hedge && g.r < 130.0 && uTown.x < 8e5) for (int i = 0; i < ${SEGS}; i++) { vec2 ab = uRoads[i].zw, q = p - uRoads[i].xy, e = q - ab * clamp(dot(q, ab) * uRoadK[i], 0.0, 1.0); if (dot(e, e) < 90.0) return; }      // (nor one that stands alone, whose crown is wider than its foot)
  bool lone = r.z > close1 || wood < 0.4, sheep = false;
  float firs = smoothstep(0.40, 0.60, textureLod(uNoise, w / 870.0 + 0.37, 2.0).r);
  // (which picture: 0 fir, 1 pine, 2 birch, 3 gorse, 4 old fir, 5 bent by the wind, 6 reeds and rough grass, 7 bramble; "top": the one over it, a boulder, a sheep, a log)
  float kind = lone && own2 < 0.55 ? 3.0 : own2 < 0.15 + 0.75 * firs ? (own < 0.84 ? 0.0 : 4.0) : own2 < 0.5 + 0.4 * firs ? 1.0 : own < (wood > 0.4 ? 0.50 : 0.28) ? 2.0 : own < 0.97 ? 4.0 : 5.0; if (bank > 0.4 && kind < 1.5 && lone) kind = 4.0; if (lone && kind == 2.0) kind = own < 0.05 ? 5.0 : own < 0.14 ? 2.0 : 4.0;      // (alone on a hill seldom an oak: its round crown is one that is known again)
 
  float tall = (kind == 3.0 ? 1.6 + 1.6 * own : 7.0 + 10.0 * own * (lone ? 0.6 : 1.0) + (kind == 0.0 ? 3.0 : 0.0)) * size, broad = 1.55; vec3 tint = vec3(0.0);
  if (uReef > 0.5 && !low) { kind = own2 < 0.30 ? 5.0 : own2 < 0.44 ? 1.0 : own2 < 0.80 ? 3.0 : 7.0; tall = (kind == 5.0 ? 2.4 + 5.2 * own * own + 1.6 * alone : kind == 1.0 ? 4.2 + 3.6 * own : 0.8 + 2.6 * own * own) * size; }      // (in the middle of a thicket they shelter each other and grow into trees; at its rim they are bushes, round 39)
  if (wall) { kind = 9.0; top = own2 < 0.5 ? 0.0 : 1.0; tall = (own < 0.06 ? 0.55 : 1.15 + 0.35 * own2) * size; tint = vec3(0.098, 0.092, 0.080) * (0.8 + 0.4 * own); }
  else if (hedge && g.r > 22.0) { kind = own2 < 0.6 ? 3.0 : 5.0; tall = (kind == 5.0 ? 4.0 + 2.0 * own : 2.4 + 1.2 * own) * size; }      // (a thorn by a dry wall: a bush or a bent tree, not a length of hedge)
  else if (hedge) { kind = own2 < 0.55 ? 3.0 : own2 < 0.86 || low ? 7.0 : own < 0.22 ? 2.0 : own < 0.62 ? 4.0 : 5.0; tall = (kind < 5.5 && kind != 3.0 ? (kind == 5.0 ? 3.6 : 5.6) + 4.0 * fract(own * 9.0) : (low ? 1.7 : 2.3) + 1.1 * own) * size; broad = low ? 2.3 : 2.9; }
  else if (straw > 0.5) { kind = 7.0; top = 1.0; tall = 1.45 * size; broad = 1.15; tint = vec3(0.190, 0.150, 0.070); sheep = true; }
  else if (graze > 0.5 && !low) { kind = 6.0; top = 1.0; tall = 1.75 * size; broad = 1.15; tint = vec3(0.185, 0.170, 0.142); sheep = true; }
  else if (low) {
    if (busy > 0.5 || farm > 0.5 && (graze < 0.5 || r.z > 0.55)) return;
    float patch1 = textureLod(uNoise, w / 41.0, 0.0).g + 0.6 * (textureLod(uNoise, w / 330.0, 0.0).r - 0.5), high = smoothstep(60.0, 300.0, g.r);
    if (farm > 0.5) { kind = 6.0; tall = 0.40 + 0.45 * own2; broad = 1.45; tint = mix(vec3(0.036, 0.050, 0.015), vec3(0.062, 0.062, 0.024), own * own); }      // (a pasture: what the sheep have left)
    else if (g.r < 5.5) {                                         // the shore: stones along the tide's reach, a log now and then, stiff grass where the sand ends
      if (r.z > 0.16 + 0.5 * step(3.6, g.r)) return;
      if (g.r > 3.6 && own < 0.75) { kind = 6.0; tall = 0.5 + 0.5 * own2; tint = vec3(0.105, 0.092, 0.044); }
      else if (own < 0.16) { kind = 7.0; top = 1.0; tall = 0.7 + 0.5 * own2; broad = 3.6; tint = vec3(0.090, 0.082, 0.070); }
      else { kind = 3.0; top = 1.0; tall = 0.5 + 1.6 * own2 * own2; broad = 1.12; tint = vec3(0.066, 0.058, 0.047); }
    } else if (own < 0.10 + 0.30 * high + 0.5 * smoothstep(0.10, 0.20, steep) + 0.6 * smoothstep(0.035, 0.015, bed)) {      // boulders, more of them the higher and the steeper
      if (r.z > 0.42) return; kind = 3.0; top = 1.0; tall = 0.6 + 3.0 * own2 * own2 * own2; broad = 0.95 + 0.4 * r.x; tint = mix(vec3(0.050, 0.044, 0.035), vec3(0.082, 0.073, 0.058), own2);
    } else if (wood > 0.4) {      // ferns and brambles, and what comes up between the trees: bushes, young firs (low through a wood there were trunks on a bare floor)
      if (r.z > 0.66) return; if (own2 > 0.70) { kind = own2 > 0.88 ? 0.0 : 3.0; tall = kind == 0.0 ? 2.0 + 2.8 * own : 1.2 + 1.6 * own; } else { kind = 7.0; tall = 0.7 + 0.9 * own2; broad = 1.8; tint = vec3(0.034, 0.050, 0.016); }
    }
    else if (patch1 > 0.50) { if (r.z > 0.80) return; kind = 6.0; tall = 0.65 + 0.75 * own2; broad = 1.35; tint = mix(vec3(0.044, 0.041, 0.018), vec3(0.032, 0.039, 0.014), smoothstep(0.35, 0.85, own)); }      // tussocks
    else { if (r.z > 0.42) return; kind = own2 > 0.93 ? 3.0 : 7.0; tall = kind == 3.0 ? 1.4 + own : 0.45 + 0.55 * own2; broad = 1.6; tint = kind == 3.0 ? tint : vec3(0.050, 0.037, 0.028); }      // heather, and a gorse bush
    tall *= size;
  }
  // (and in the wide ring, inside a wood, not one tree every 26 metres but a stand of them, as wide as the way to the next)
  bool stand = aCell.z == 1.0 && !lone && wood > 0.46 && !outcrop; 
  bool grove = stand, loose = grove && (n0 < 0.562 || wood < 0.80); float deep = 0.0;      // (loose: the rim of a wood, some sixteen metres of it: single trees, saplings and bushes with ground between them. A closed patch there was a cut-out against bright grass)
  // (a patch of wood, thirty trees one behind the other: tools/bakestands.py. Its picture lies on a plane that leans away from the eye, from the ground before the patch to the tops at its back, so it covers the ground it stands on however steeply one looks down)
  if (grove) { top = own2 < 0.28 + 0.66 * firs ? 0.0 : 1.0; kind = fract(own * 7.31) < 0.5 ? 8.0 : 10.0; float full = size * (0.50 + 0.50 * smoothstep(0.40, 0.80, wood)); full *= 0.80 + 0.45 * fract(own * 3.77); tall = (15.0 + 6.0 * own) * full; if (loose) { kind = 11.0; full = size * (0.70 + 0.34 * fract(own * 3.77)); tall = (14.0 + 6.0 * own) * full; } deep = (loose ? 14.5 : 29.0) * full; broad = 36.0 * full / max(tall, 0.1); }
  if (outcrop) {
    top = own2 < 0.55 ? 0.0 : 1.0; kind = 9.0; tall = (4.5 + 13.0 * own * r.x) * size; broad = 1.05 + 0.5 * r.y; float iron = textureLod(uNoise, w / 330.0, 0.0).r + 0.6 * (textureLod(uNoise, w / 2900.0, 1.0).r - 0.5);
    tint = mix(vec3(0.062, 0.057, 0.051), vec3(0.116, 0.107, 0.094), clamp(0.5 + 1.5 * (iron - 0.5), 0.0, 1.0)); stand = true;
    if (uIsle.x > 45000.0 && uIsle.x < 56000.0) tint *= vec3(1.55, 1.14, 0.80);      // (Cleftmoor is sandstone: its loose rock is of the colour of its cliffs)
  }
  if (wall) stand = true;      // (it lies along the slope, as an outcrop does)
  bool bush = kind == 3.0 || kind > 5.5;
  vec2 lean1 = lie; if (sheep || top > 0.5 && !stand) lie *= 0.0;
  if (aCell.z == 1.0 && !stand) tall *= bush ? 1.6 : 1.18;
  vec3 foot = vec3(cameraPosition.x + p.x - uEye.x, g.r - (low || sheep ? 0.05 + 0.12 * tall : 0.4 + 0.05 * tall) - 0.8 * length(lie) * (low ? 0.3 : outcrop ? 3.0 : wall ? 0.0 : 1.0), cameraPosition.z + p.y - uEye.y), to = foot - cameraPosition;
  float dist = length(to);
#ifdef UNDER
  // the shadow: the same picture laid down along the ground, away from the sun. It takes from the ground what the sun gives it there and leaves what the sky gives
  { float lum1 = dot(uSunLow, vec3(0.3, 0.6, 0.1)) * uSunK * max(uSunDir.y, 0.0) * 0.3183 * g.g * cloudSun(w) * smoothstep(-0.10, 0.34, dot(normalize(vec3(-lean1.x, 1.0, -lean1.y)), uSunDir)), sky1 = dot((uAmbSky * 2.6 + vec3(0.8, 0.95, 1.15) * uFill) * uAmbK * (1.65 - 0.65 * smoothstep(0.04, 0.22, uSunDir.y)), vec3(0.3, 0.6, 0.1));
    vDark = lum1 / (lum1 + sky1) * (1.0 - smoothstep(620.0, 980.0, dist));
    if (vDark < 0.24) {      // (in the shade: a dark round its foot, SHADE_VERT in around.js)
      vDark = 0.42 * (1.0 - smoothstep(260.0, 420.0, dist)) * smoothstep(0.0, 1.0, size); if (vDark < 0.02 || low || hedge) return;
      vec2 q1 = vec2(corner1.x * 2.0, corner1.y * 2.0 - 1.0), o1 = q1 * tall * (bush ? broad * 0.5 : wideOf(kind) * (kind == 0.0 ? 0.62 : 0.42));
      vec3 at1 = vec3(foot.x + o1.x, ground(p + o1).r + 0.25, foot.z + o1.y); gl_Position = projectionMatrix * viewMatrix * vec4(at1, 1.0);
      vec3 b1 = cameraPosition - at1; float f1 = length(b1); vec4 n1 = projectionMatrix * viewMatrix * vec4(at1 + b1 / f1 * min(1.5 + 0.014 * f1, 0.5 * f1), 1.0); gl_Position.z = n1.z / n1.w * gl_Position.w; vPic = q1 + 10.0; return;
    }
    vec2 way = -normalize(uSunDir.xz + 1e-5), out1 = way * tall * min(sqrt(max(1.0 - uSunDir.y * uSunDir.y, 0.0)) / max(uSunDir.y, 0.05), 3.2), along = (grove ? way * deep * (0.95 * corner1.y - 0.45) : vec2(0.0)) + out1 * corner1.y + (hedge && bush ? run * step2 * 1.2 : vec2(-way.y, way.x) * tall * (bush ? broad : wideOf(kind))) * corner1.x;
    vec3 at = vec3(foot.x + along.x, ground(p + along).r + 0.25, foot.z + along.y); if (abs(at.y - g.r) > 0.9 * length(along) + 1.0) at.y = g.r;      // (every corner on the ground that is there)
    gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
    vec3 back = cameraPosition - at; float far1 = length(back); vec4 near1 = projectionMatrix * viewMatrix * vec4(at + back / far1 * min(1.5 + 0.014 * far1, 0.5 * far1), 1.0); gl_Position.z = near1.z / near1.w * gl_Position.w;      // (the ground that is drawn is not to a hand's breadth the ground asked for: held a little nearer the eye)
    vPic = vec2((kind + 0.5 + corner1.x * 0.97) / 10.0, corner1.y * (grove ? 0.485 : bush ? 0.49 - 0.02 * top : 0.985) + 0.004 + (grove ? 0.5 : 0.508) * top); return; }
#else
  { vec4 c = projectionMatrix * viewMatrix * vec4(foot, 1.0); if (dist > 90.0 && (c.w < 0.0 || abs(c.x) > 1.06 * c.w + 40.0)) return; }      // (not in the picture: nothing to work out)
  vec3 in1 = to / dist, right = normalize(vec3(-in1.z, 0.0, in1.x) + 1e-5), up = normalize(mix(vec3(0.0, 1.0, 0.0), cross(right, in1), 0.72 * smoothstep(0.15, 0.85, -in1.y)));
  float wide = tall * (bush ? broad : wideOf(kind)) * (0.88 + 0.24 * r.y) * (aCell.z == 1.0 && !grove ? 1.25 : 1.0), side = corner1.x * (own < 0.5 ? 1.0 : -1.0);
  if (hedge && bush) {      // (a length of hedge or wall lies along its field's edge and reaches to the next; looked along, it turns to the eye and is no wider than it is thick. All of them turned to the eye and of one width, a hedge was a ladder)
    float past1 = dot(right.xz, run), s1 = smoothstep(0.08, 0.40, abs(past1)); wide = mix(wall ? 0.9 : 1.15 * tall, step2 * (1.16 + 0.3 * r.y), s1) * size;
    right = normalize(mix(right, vec3(run.x, 0.0, run.y) * (past1 < 0.0 ? -1.0 : 1.0), s1)); up = normalize(mix(up, vec3(0.0, 1.0, 0.0), wall ? 0.8 : 0.3));
  }
  float sway = top > 0.5 ? 0.0 : corner1.y * corner1.y * tall * 0.011 * (sin(uTime * 1.3 + p.x * 0.021 + own * 3.0) + 0.5 * sin(uTime * 3.1 + own * 40.0));
  vec3 wp = foot + right * (corner1.x * wide + sway) + up * corner1.y * tall;
  if (grove) { wide /= 1.0 + 1.9 * max(abs(dot(lie, right.xz)) - 0.25, 0.0); foot.y -= 0.9; vec2 on1 = normalize(in1.xz + 1e-5) * deep * (corner1.y - 0.5); float to1 = ground(p + on1).r - g.r; if (corner1.y > 0.5 && to1 < 0.0) { float down1 = min(1.0, -1.6 * to1 / tall); on1 *= 1.0 - 0.8 * down1; to1 *= 1.0 - down1; } wp = foot + right * (corner1.x * wide + sway) + vec3(on1.x, to1 + corner1.y * tall, on1.y); }      // (where the hill falls away behind it one sees its first row at its full height: laid down the slope it was a caterpillar)
  if (stand) wp.y += clamp(dot(lie, right.xz), -0.9, 0.9) * (outcrop ? 0.55 : 1.0) * corner1.x * wide;      // (its foot lies along the slope)
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
  vPic = vec2((kind + 0.5 + side * 0.97) / 10.0, corner1.y * (grove ? 0.485 : bush ? 0.49 - 0.02 * top : 0.985) + 0.004 + (grove ? 0.5 : 0.508) * top);
  vSide = vec3(corner1.x * 2.0, corner1.y, own); vSun = vec3(dot(uSunDir, right), uSunDir.y, -dot(uSunDir.xz, normalize(in1.xz + 1e-5)));
  // light, as the land under it is lit (LAND_FRAG in scenery.js)
  // (a tree on a slope turned from the sun stands in the shadow of those above it: only its top comes out)
  float past = cloudSun(w); if (uBigAt.w > 0.0) past *= bigShade(wp, uSunDir).x; float turned = smoothstep(-0.10, 0.34, dot(normalize(vec3(-lean1.x, 1.0, -lean1.y)), uSunDir)), shade = g.g * past * mix(0.30, 1.0, turned);
  vAlb = tint.r > 0.0 ? tint : kind == 7.0 ? mix(vec3(0.036, 0.050, 0.018), vec3(0.074, 0.066, 0.030), own2 * own2) * ${LEAF} : leafOf(stand ? 8.0 + 0.5 * top : kind, fract(own2 * 5.3), own);
  vSunE = mix(uSunLow, dot(uSunLow, vec3(0.30, 0.60, 0.10)) * vec3(1.32, 0.96, 0.64), 0.55 * (1.0 - smoothstep(0.04, 0.22, uSunDir.y))) * uSunK * shade * 0.3183;      // (the last red of the sun softened, as on the land)
  vAmb = (uAmbSky * 0.62 * 2.6 + vec3(0.8, 0.95, 1.15) * uFill * 0.72) * uAmbK * (low ? 1.25 : bush && !stand ? 1.9 : 1.0) * (1.0 + 1.5 * (1.0 - smoothstep(0.04, 0.22, uSunDir.y))) * (1.0 + 0.6 * smoothstep(0.060, 0.035, uAmbSky.g));      // (and by moonlight, round 39: a wood is dark then, but no hole)
  vAmb = dayShade(vAmb, vSunE / max(shade * 0.3183, 1e-3), 0.75, 1.0, past);
  if (grove) vAmb *= vec3(1.15) + vec3(0.50, 0.30, 0.42) * (1.0 - smoothstep(0.08, 0.55, dot(vSunE, vec3(0.3, 0.6, 0.1)) / (dot(vSunE + vAmb, vec3(0.3, 0.6, 0.1)) + 1e-5)));      // (the roof of a wood sees the whole sky: without sun it was a black hole in the hill)
  if (uMoAc.x + uMoBc.x > 0.0) vAmb += momentLand(foot + vec3(0.0, 0.6 * tall, 0.0), normalize(vec3(-in1.x, 0.6, -in1.z))) * 0.3183;      // (LIGHT: src/moment.js)
  vec3 haze = airLeft(uHazeB * dist * airShare(cameraPosition.y, wp.y), dist);
  vAir = airBefore(airColor(skyLut(normalize(vec3(in1.x, 0.004, in1.z))), uAmbSky, dist, uSunDir.y), dist, g.g) * (1.0 - haze);
  vAlb *= 3.1; vAmb *= haze; vSunE *= haze;
  vRest = vec4(grove ? 0.30 + 0.70 * corner1.y : corner1.y, top > 0.5 ? 0.0 : 0.55 * pow(max(dot(in1, uSunDir), 0.0), 6.0), low || sheep ? dist * 60.0 : dist, 1.0 - step(uCloudLow, 700.0) * smoothstep(uCloudLow + 120.0, uCloudLow + 240.0, wp.y));      // (the last: a hill above a sea mist has none of it in front)
#endif
}`;
// (a tussock is round on top: far off, the small copies of its picture fill its whole square, and the grass was strewn with yellow bricks)
const FRAG = STAND_FRAG.replaceAll('vSunE_', 'vSunE').replace('  { float k8 = floor(', '  if (vPic.x > 0.6 && vPic.x < 0.7 && vPic.y < 0.5 && vSide.y > 1.0 - 0.62 * vSide.x * vSide.x - 0.16 * abs(sin(vSide.x * 23.0 + vSide.z * 40.0))) discard;\n  if (vPic.x > 0.9 && vPic.x < 1.0 && abs(vSide.x) > 1.0 - 0.34 * vSide.y * vSide.y - 0.09 * abs(sin(vSide.y * 9.0 + vSide.z * 31.0) + 0.6 * sin(vSide.y * 23.0 + vSide.z * 57.0))) discard;      // (nor has a rock the corners of the picture it was cut out of)\n  { float k8 = floor(');

// (the shadow of a rock is round, whatever its picture is cut to)
const UNDER_FRAG = SHADE_FRAG.replace('void main() {', 'void main() { float rock1 = vPic.x > 0.9 && vPic.x < 1.0 ? 1.0 - smoothstep(0.26, 0.46, abs(vPic.x * 10.0 - 9.5) + 0.05 * sin(vPic.y * 90.0)) : 1.0;').replace('vDark * 0.92', 'rock1 * vDark * 0.92');

// The heights of an island and how much sun each spot gets past the hills, as a texture the trees can ask. `step` 2
// gives the heights the coarser land of "Smoothest" is drawn at, so no tree floats.
export function groundTexture(isl, lit, step, toHalf = THREE.DataUtils.toHalfFloat) {
  const n1 = isl.n + 1, d = new Uint16Array(n1 * n1 * 2), h = isl.h, n = isl.n;
  const one = toHalf(1), litHalf = Array.from({ length: 256 }, (_, v) => toHalf(v / 255));
  for (let j = 0; j < n1; j++) for (let i = 0; i < n1; i++) {
    const o = j * n1 + i;
    let v = h[o];
    if (step === 2 && (i & 1 || j & 1)) {
      const i0 = i & ~1, j0 = j & ~1, i1 = Math.min(i0 + 2, n), j1 = Math.min(j0 + 2, n), a = (i & 1) / 2, b = (j & 1) / 2;
      v = (h[j0 * n1 + i0] * (1 - a) + h[j0 * n1 + i1] * a) * (1 - b) + (h[j1 * n1 + i0] * (1 - a) + h[j1 * n1 + i1] * a) * b;
    }
    d[o * 2] = toHalf(Math.max(v, -20)); d[o * 2 + 1] = lit ? litHalf[lit[o]] : one;
  }
  const t = new THREE.DataTexture(d, n1, n1, THREE.RGFormat, THREE.HalfFloatType);
  t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.generateMipmaps = false; t.needsUpdate = true;
  return t;
}

const SIDE = [8, 9, 8], TILE = 6;                                       // places along a tile's side in each ring; corners to a place in the list
const PART = [1, 0.9, 0.8, 0.7, 0.6];                                   // how much of the list may be drawn, `spare` 0 to 3 and "smooth": the same places as when it was one list in a shuffled order
// Lays the places tile by tile, each tile's in the order they had: { cells, tiles: [{ ring, x, z (its middle, in places), half, from, upto: [how far for each of PART] }] }
export function treeTiles(wide, close) {
  const by = new Map(); const put = (c, rank, of) => { const s = SIDE[c[2]], a = Math.floor(c[0] / s), b = Math.floor(c[1] / s), k = `${c[2]} ${a} ${b}`; let t = by.get(k); if (!t) by.set(k, t = { ring: c[2], x: (a + 0.5) * s, z: (b + 0.5) * s, half: s / 2, list: [] }); t.list.push([c, rank / of]); };
  wide.forEach((c, i) => put(c, i, wide.length)); close.forEach((c, i) => put(c, 0, 1));      // (the close ring is there whole or not at all)
  const cells = [], tiles = [...by.values()].sort((a, b) => a.ring - b.ring || Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
  for (const t of tiles) { t.from = cells.length * TILE; t.upto = PART.map(p => t.from + t.list.filter(([, r]) => r < p - 1e-9).length * TILE); for (const [c] of t.list) cells.push(c); delete t.list; }
  return { cells, tiles };
}
// The lowest and the highest ground of every so many squares of an island's grid
const BLOCK = 4;
function highLow(isl) {
  const n = isl.n, m = Math.ceil((n + 1) / BLOCK), hi = new Float32Array(m * m).fill(-1e4), lo = new Float32Array(m * m).fill(1e4);
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const o = Math.floor(j / BLOCK) * m + Math.floor(i / BLOCK), h = isl.h[j * (n + 1) + i]; if (h > hi[o]) hi[o] = h; if (h < lo[o]) lo[o] = h; }
  return { m, hi, lo };
}
export function treeCells(rings = RINGS.slice(0, 2)) {      // every place in the wide rings, in a shuffled order (so fewer can be drawn by drawing fewer of the list)
  const out = [];
  rings.forEach(r => { for (let z = -r.half; z < r.half; z++) for (let x = -r.half; x < r.half; x++) {
    const d = Math.hypot(x + 0.5, z + 0.5) * r.step;
    if (d > r.half * r.step + (r.under ? 0 : r.step)) continue;             // (the corners)
    out.push([x, z, RINGS.indexOf(r)]);
  } });
  let s = 12345;
  for (let i = out.length - 1; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

export { VERT as TREE_VERT, UNDER_FRAG };
export class Trees {
  // `homes`: [{ isl, shade, uTown, field, lie }] the islands that have woods; `shared` the land's own uniforms; `pics` the pictures of trees, once around.js has painted them
  constructor({ scene, shared, homes, pics }) {
    this.homes = homes; this.step = 0; this.now = null;
    // (four corners to a place, of four small whole numbers each: where in the grid and which ring; which corner of the picture, doubled)
    const { cells, tiles } = treeTiles(treeCells(), treeCells([RINGS[2]])), n = cells.length, at = new Int8Array(n * 16), of = new Int8Array(n * 16), idx = new Uint16Array(n * TILE);
    cells.forEach((c, i) => { for (let k = 0; k < 4; k++) { const o = (i * 4 + k) * 4; at[o] = k === 1 || k === 2 ? 1 : -1; at[o + 1] = k > 1 ? 2 : 0; of[o] = c[0]; of[o + 1] = c[1]; of[o + 2] = c[2]; } [0, 1, 2, 0, 2, 3].forEach((k, j) => { idx[i * TILE + j] = i * 4 + k; }); });
    const shape = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', P); g.setAttribute('aCell', C); g.setIndex(I); return g; }, P = new THREE.BufferAttribute(at, 4), C = new THREE.BufferAttribute(of, 4), I = new THREE.BufferAttribute(idx, 1), g = shape();
    this.tiles = tiles;
    this.u = { ...shared, uGround: { value: null }, uGrid: { value: new THREE.Vector4() }, uIsle: { value: new THREE.Vector2() }, uEye: { value: new THREE.Vector2() }, uMid: { value: new THREE.Vector4() }, uMid2: { value: new THREE.Vector2() },
      uRoads: { value: Array.from({ length: SEGS }, () => new THREE.Vector4()) }, uRoadK: { value: new Array(SEGS).fill(1) },
      uField: { value: new THREE.Vector4(0, 0, 1, 0) }, uTown: { value: new THREE.Vector4() }, uStood: { value: 0 }, uReef: { value: 0 }, uWorn: { value: null }, uWornAt: { value: 1 }, uPics: pics ?? { value: null } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }));
    this.mesh.name = 'trees'; this.mesh.frustumCulled = false; this.mesh.visible = false;
    // their shadows: the same places over again, laid down on the ground before the trees are drawn (one draw call more, and one look at the picture for each point it darkens)
    const f = shape();
    this.under = new THREE.Mesh(f, new THREE.ShaderMaterial({ defines: { UNDER: 1 }, uniforms: this.u, vertexShader: VERT, fragmentShader: UNDER_FRAG, side: THREE.DoubleSide, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }));
    this.under.name = 'shadows of the woods'; this.under.frustumCulled = false; this.under.visible = false; this.under.renderOrder = 0.1; this.mesh.renderOrder = 0.2;
    this.sight = new InSight(this.mesh); this.dark = new InSight(this.under); scene.add(this.mesh, this.under);
  }
  // The light has moved (a new sky) or the land is drawn coarser or finer: the ground textures follow, one at a time.
  refresh(step) { this.step = step; for (const h of this.homes) h.stale = true; }
  // One of them made anew, if one is owed (true: there may be more). Behind a briefing they are all made there (layAhead in scenery.js): each was four to six milliseconds of one of the flight's first frames
  fresh() { const h = this.homes.find(h => h.stale); if (!h) return false; const old = h.tex; h.tex = groundTexture(h.isl, h.shade?.().lit, h.fine ? 1 : this.step); h.stale = false; old?.dispose(); if (this.now === h) this.now = null; return true; }
  // `spare`, 0 to 3: how much the governor wants given up (governor.js): fewer trees, and the near ones only from lower down
  update(camera, smooth, spare = 0) {
    const c = camera.position;
    let home = null, dx = 0, dz = 0;
    if (c.y < 2600) for (const h of this.homes) {
      const x = near(c.x - h.isl.x), z = near(c.z - h.isl.z), out = h.isl.radius + REACH * 0.7;
      if (Math.abs(x) < out && Math.abs(z) < out) { home = h; dx = x; dz = z; break; }
    }
    // (made ready ahead of being needed: at most one a frame, about a millisecond)
    this.fresh();
    const painted = this.u.uPics.value?.image?.width > 1; if (home && !painted) this.wanting?.();
    this.mesh.visible = !!(home && home.tex && painted);
    if (this.inside && home?.field) this.mesh.visible = false;
    if (this.under) this.under.visible = this.mesh.visible && !smooth && spare < 2 && c.y < 1500;
    if (!this.mesh.visible) { if (!this.u.uGround.value) this._wear(this.homes[0]); return; }
    if (this.now !== home) this._wear(home);
    this.cx = c.x; this.cz = c.z; this.u.uEye.value.set(dx, dz); if (this.lie) { this.u.uWorn.value = this.lie.uWorn.value; this.u.uWornAt.value = this.lie.uWornAt.value; }
    const e = camera.matrixWorld.elements, fx = -e[8], fz = -e[10], b = RINGS[1].ahead;      // (looking straight down, the rings sit round the camera)
    // (from the ground of the airfield, where no tree stands within 250 m, the full-grown trees are wanted further out: at its edge)
    let out = 0;
    if (home.field) { const f = home.field, x = dx - f.x, z = dz - f.y; out = Math.min(1, Math.max(0, (90 - c.y) / 45)) * Math.min(1, Math.max(0, 3.4 - 3.4 * Math.hypot((x * f.z + z * f.w) / 760, (z * f.z - x * f.w + 60) / 330))); }
    const a = RINGS[0].ahead + 200 * out;
    this.u.uMid.value.set(dx + fx * a, dz + fz * a, dx + fx * b, dz + fz * b);
    // how high over the ground: from low down, and with time to spare for it, the close ring as well
    const { isl } = home, k = v => Math.min(isl.n, Math.max(0, Math.round((v + isl.radius) / isl.cell))), low = !smooth && spare === 0 && c.y - Math.max(0, isl.h?.[k(dz) * (isl.n + 1) + k(dx)] ?? 0) < RINGS[2].under;
    if (low) this.u.uMid2.value.set(dx + fx * RINGS[2].ahead, dz + fz * RINGS[2].ahead);
    this._tiles(home, dx, dz, low, smooth ? 4 : spare);
  }
  // Which tiles are in the picture, and have ground a tree may stand on? (`part`: how much of each, PART.) A tile's ball holds whatever stands in it, moved to its hedge, and for the shadows
  // as far as the lowest sun throws one.
  _tiles(home, dx, dz, low, part) {
    const { isl } = home, G = home.high ??= highLow(isl), M = this.u.uMid.value, M2 = this.u.uMid2.value, sun = this.u.uSunDir.value, least = home.reef ? 2.7 : 9, T = this.sight, U = this.dark, cast = 21 * Math.min(Math.sqrt(Math.max(1 - sun.y * sun.y, 0)) / Math.max(sun.y, 0.05), 3.2);
    const b = isl.cell * BLOCK, k = v => Math.min(G.m - 1, Math.max(0, Math.floor((v + isl.radius) / b))); T.start(); U.start();
    for (const t of this.tiles) {
      if (t.ring === 2 && !low) continue;
      const s = RINGS[t.ring].step, x = (Math.floor((t.ring === 2 ? M2.x : t.ring ? M.z : M.x) / s) + t.x) * s, z = (Math.floor((t.ring === 2 ? M2.y : t.ring ? M.w : M.y) / s) + t.z) * s, r = t.half * s + 1.2 * s, R = r + 2 * isl.cell;
      let hi = -1e4, lo = 1e4; for (let j = k(z - R), J = k(z + R); j <= J; j++) for (let i = k(x - R), I = k(x + R); i <= I; i++) { const o = j * G.m + i; if (G.hi[o] > hi) hi = G.hi[o]; if (G.lo[o] < lo) lo = G.lo[o]; }
      if (!SIGHT.all && (hi < (t.ring === 2 ? 0.9 : least) || lo > (t.ring === 2 ? 900 : 620) || Math.max(Math.abs(x), Math.abs(z)) - r > isl.radius)) continue;
      const Y = (Math.max(lo, 0) + hi) / 2 + 8, up = (hi - Math.max(lo, 0)) / 2 + 18, w = r * 1.4143 + (t.ring === 2 ? 6 : 26);
      if (seenAt(this.cx + x - dx, Y, this.cz + z - dz, Math.hypot(w, up), false) >= 0) T.add(t.from, t.upto[t.ring === 2 ? 0 : part]);
      if (t.ring !== 2 && this.under.visible && seenAt(this.cx + x - dx, Y, this.cz + z - dz, Math.hypot(w + cast, up), false) >= 0) U.add(t.from, t.upto[part]);
    }
    T.end(); if (this.under.visible) U.end();
  }
  // the trees round the airfield are drawn by around.js: none of these there, and none at all for whoever is well inside that country
  stood(yes, c) {
    const h = yes && this.homes.find(h => h.field); this.u.uStood.value = yes ? 1 : 0; this.inside = false;
    if (h) { const x = near(c.x - h.isl.x) - h.field.x, z = near(c.z - h.isl.z) - h.field.y, u = x * h.field.z + z * h.field.w, v = z * h.field.z - x * h.field.w; this.inside = u > -560 && u < 1000 && v > -800 && v < 1000; }
  }
  _wear(h) {
    if (!h?.tex) return;
    this.now = h; this.u.uGround.value = h.tex; this.u.uIsle.value.set(h.isl.x, h.isl.z); this.u.uTown.value.copy(h.uTown); if (h.roads) { this.u.uRoads.value = h.roads.uRoads.value; this.u.uRoadK.value = h.roads.uRoadK.value; } this.lie = h.lie;
    this.u.uGrid.value.set(h.isl.radius, h.isl.cell, h.isl.n + 1, h.field ? 1 : 0); if (h.field) this.u.uField.value.copy(h.field); this.u.uReef.value = h.reef ? 1 : 0; if (h.reef) this.u.uField.value.copy(h.reef);
  }
}
