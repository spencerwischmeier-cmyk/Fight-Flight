// How the houses of the Charterlands are drawn (act 8, SIGNET): one shader for all of them, the way of city-towers-look.js. A house is a number in a list; the corners look up in a picture of numbers (charter-houses.js) where it stands, how wide and high it is
// and what it wears. Fronts, great stones, slates and tiles are photographs (art/charter-fronts.webp, tools/bakecharterfronts.py).   docs/CHARTER-CITY.md
import { AIR_GLSL } from '../air.js';
import { CLOUD_SUN, DAY_SHADE } from '../land-worn.js';
import { MOMENT_PARS } from '../moment.js';
import { SIGNET_SHADE } from './charter-shade.js';
export const WIDE = 512, DEEP = 6.5;      // houses in a row of the picture of numbers (two points each); half a row of houses' depth, metres
const f = v => Number(v).toFixed(3);
const CELL = [[2.7, 3.9], [2.9, 3.9], [5.2, 5.0], [4.5, 5.0], [2.2, 3.0], [2.2, 3.0]];                                        // metres a bay and a floor are: grey stone, plaster, grand, factory, brick, timber
const TILES = [[8, 4], [8, 3], [5, 4], [5, 3], [4, 2], [4, 2]], PANES = [[0.27, 0.73, 0.14, 0.78], [0.22, 0.76, 0.09, 0.54], [0.25, 0.79, 0.14, 0.66], [0.22, 0.76, 0.05, 0.71], [0.30, 0.75, 0.06, 0.48], [0.30, 0.75, 0.06, 0.48]];      // cells in each picture; where in a cell the glass is (left, right, foot, head)
export const WAKE_GLSL = /* glsl */`
uniform vec4 uBells[7];      // (the seven bells: where each stands, how far out its waking has run (metres), how many metres behind that the lamps have gone down into the cellars)
vec2 wakeOf(vec2 p) { float best = 1e9; vec2 w = vec2(-1.0, 0.0); for (int i = 0; i < 7; i++) { vec2 d = p - uBells[i].xy; float q = dot(d, d); if (q < best) { best = q; w = vec2(uBells[i].z - sqrt(q), uBells[i].w); } } return w; }`;
export const VERT = /* glsl */`
precision highp float; precision highp int; precision highp sampler2D;
attribute vec2 aHow; attribute float aWhich;      // (aHow: which face, and how its height is told: 0 by all of it, 1 to 3 foot 0, eaves 1, ridge 2)
uniform sampler2D uParts, uWeather, uSkyLut; uniform vec3 uEye, uDrift, uSunDir, uAmbSky; uniform vec2 uSunAz; uniform float uShadeLow, uHazeB, uLamps, uAwake;
${AIR_GLSL}${CLOUD_SUN}${WAKE_GLSL}
const vec2 CELLS[6] = vec2[6](${CELL.map(c => `vec2(${f(c[0])}, ${f(c[1])})`).join(', ')});
varying vec2 vCell, vWall; varying vec3 vP, vFrom, vHaze; varying vec4 vAir;                  // (vCell: bays and floors; vWall: metres along the wall and up it; vAir: haze a metre, cloud's shade)
flat varying vec4 vWhat; flat varying vec3 vN, vTint, vFacing; flat varying vec4 vGrid, vMid; flat varying vec3 vWake;      // (vWhat: front, kind, seed, face; vGrid: metres to a bay, to a floor, how many of each; vMid: roof, its foot, how high it is, its seed again; vWake: how long its quarter has been awake)
vec3 skyLow(vec2 d, float e) { float u = acos(clamp(dot(d * inversesqrt(max(dot(d, d), 1e-8)), uSunAz), -1.0, 1.0)) * 0.31830989; return textureLod(uSkyLut, vec2(u * (127.0 / 128.0) + 0.5 / 128.0, sqrt(e * 0.63661977) * (63.0 / 64.0) + 0.5 / 64.0), 0.0).rgb; }
void main() {
  int i = int(aWhich + 0.5); ivec2 at = ivec2((i % ${WIDE}) * 2, i / ${WIDE}); vec4 a = texelFetch(uParts, at, 0), b = texelFetch(uParts, at + ivec2(1, 0), 0);
  int s = int(b.x + 0.5), k = int(b.z + 0.5), t = int(b.w + 0.5); float hw = float(s & 4095) * 0.05, hd = float(s >> 12) * 0.05, h = a.w, cs = cos(b.y), sn = sin(b.y), seed = float((k >> 12) & 255) / 255.0, steep = 0.55 + 0.15 * float((k >> 20) & 7); int front = k & 15, roof = (k >> 4) & 7, kind = (k >> 7) & 15;
  vec2 way = vec2(a.x - uEye.x, a.y - uEye.z); float off = length(way), face = aHow.x; int how = int(aHow.y + 0.5);
  if (face > 13.5 && face < 14.5) { float w = max(max(hw, hd), 0.00062 * off); hw = max(hw, w); hd = max(hd, w); }      // (a spire is never thinner than the eye can hold)
  vec3 p = position, n = normal; vec2 l = vec2(p.x * hw, p.z * hd); float y = p.y * h, rise = how == 1 ? hd * steep : how == 2 ? hw * steep : ${f(DEEP)} * steep;
  if (how > 0) { float eave = max(h - rise, 0.5); y = p.y <= 1.0 ? p.y * eave : eave + (p.y - 1.0) * rise; if (how == 3) { l -= sign(p.xz) * uv.y * ${f(DEEP)}; if (face > 10.5 && face < 11.5) n = normalize(vec3(n.x * rise, ${f(DEEP)}, n.z * rise)); } else if (face > 5.5 && face < 6.5) n = normalize(vec3(0.0, hd, sign(n.z) * rise)); else if (face > 9.5 && face < 10.5) n = normalize(vec3(sign(n.x) * rise, hw, 0.0)); }
  if (face > 13.5 && face < 14.5) n = normalize(vec3(n.x * h, hw, n.z * h));
  vec3 P = vec3(a.x + l.x * cs - l.y * sn, a.z + y, a.y + l.x * sn + l.y * cs), N = vec3(n.x * cs - n.z * sn, n.y, n.x * sn + n.z * cs);
  float wide, u; if (face > 4.5 && face < 5.5 || face > 13.5) { wide = 3.14159 * (hw + hd); u = uv.x * wide; } else { bool end1 = abs(n.x) > abs(n.z); wide = end1 ? 2.0 * hd : 2.0 * hw; u = uv.x * wide; }
  float tall1 = how > 0 ? max(h - rise, 0.5) : h; vec2 cell = CELLS[min(front, 5)]; float bays = max(1.0, floor(wide / cell.x + 0.5)), floors = max(1.0, floor(tall1 / cell.y + 0.5)); vGrid = vec4(wide / bays, tall1 / floors, bays, floors); vWall = vec2(u, y); vCell = vec2(u / vGrid.x, y / vGrid.y);
  if (face > 3.5 && face < 4.5 || face > 12.5 && face < 13.5) { vWall = l; vCell = p.xz; vGrid = vec4(hw, hd, 1.0, 1.0); }
  if (face > 7.5 && face < 8.5) vCell = uv;
  if (face > 5.5 && face < 6.5) vWall = vec2(u, (2.0 - p.y) * length(vec2(hd, rise))); else if (face > 9.5 && face < 10.5) vWall = vec2(p.z * hd, (2.0 - p.y) * length(vec2(hw, rise))); else if (face > 10.5 && face < 11.5) vWall = vec2(abs(n.x) > abs(n.z) ? l.y : l.x, (2.0 - p.y) * length(vec2(${f(DEEP)}, rise)));
  vWhat = vec4(float(front), float(kind), seed, face); vN = N; vTint = vec3(float(t & 255), float((t >> 8) & 255), float((t >> 16) & 255)) / 128.0; vP = P; vFrom = vec3(P.x - uEye.x, P.y - cameraPosition.y, P.z - uEye.z);
  vMid = vec4(float(roof), a.z, h, seed); vWake = uLamps > 0.02 ? vec3(wakeOf(a.xy), 1.0) : vec3(-1.0, 0.0, 0.0); vAir = vec4(uHazeB * airShare(cameraPosition.y, P.y), cloudSun(a.xy + 32768.0), 0.0, 0.0); vFacing = min(skyLow(N.xz + 1e-4, 0.0997), vec3(0.4)); vHaze = airColor(skyLow(vFrom.xz, 0.004), uAmbSky, length(vFrom), uSunDir.y);
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * vFrom, 1.0);
}`;
export const FRAG = /* glsl */`
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray;
uniform sampler2DArray uFronts; uniform sampler2D uSkyLut, uNoise; uniform vec2 uSunAz; uniform vec3 uSunDir, uSunLow, uSunHigh, uAmbSky; uniform float uTime, uAmbK, uSunK, uFill, uLamps, uAwake, uWetRoof; uniform vec4 uDayK;
varying vec2 vCell, vWall; varying vec3 vP, vFrom, vHaze; varying vec4 vAir; flat varying vec4 vWhat; flat varying vec3 vN, vTint, vFacing; flat varying vec4 vGrid, vMid; flat varying vec3 vWake;
#define DAY_K uDayK.z
#define SHADE_GREY 0.58
${DAY_SHADE}${MOMENT_PARS}${AIR_GLSL}${SIGNET_SHADE}
const vec2 TILES[6] = vec2[6](${TILES.map(t => `vec2(${t[0]}.0, ${t[1]}.0)`).join(', ')});
const vec4 PANES[6] = vec4[6](${PANES.map(t => `vec4(${t.map(f).join(', ')})`).join(', ')});
float H1(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 H2(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float cover1(float x, float a, float b, float w) { return mix(clamp((x - a) / w + 0.5, 0.0, 1.0) * clamp((b - x) / w + 0.5, 0.0, 1.0), b - a, smoothstep(0.35, 0.9, w)); }
vec3 pic(float layer, vec2 uv) { vec3 c = texture(uFronts, vec3(uv, layer)).rgb; return c * c; }
// a roof: 0 blue slate, 1 grey slate, 2 tiles, 3 copper gone green, 4 stone, 5 straw, 6 old gold
vec3 roofOf(int r, vec2 w, float seed, out float shiny) {
  float px = max(fwidth(w.x), fwidth(w.y)), n1 = textureLod(uNoise, w / 17.0 + seed * 9.0, log2(max(px, 0.01) * 8.0)).r, tone = 0.72 + 0.62 * n1; shiny = 0.0; vec3 c;
  if (r < 2) { c = pic(6.0, vec2(w.x, w.y) / 4.6 + seed); c = mix(c, vec3(0.145), 0.18) * (r == 0 ? vec3(0.62, 0.62, 0.64) : vec3(0.78, 0.73, 0.68)) * (0.62 + 0.62 * seed); shiny = 1.0; }
  else if (r == 2) { c = pic(7.0, vec2(w.x, w.y) / 4.2 + seed); c *= mix(vec3(0.40, 0.46, 0.52), vec3(0.64, 0.60, 0.55), seed); shiny = 0.15; }
  else if (r == 3) { c = mix(vec3(0.085, 0.140, 0.115), vec3(0.150, 0.215, 0.180), n1) * (1.0 - 0.25 * step(0.92, fract(w.x / 0.9)) * smoothstep(0.35, 0.08, px)); shiny = 0.4; }
  else if (r == 4) c = pic(5.0, w / 21.0) * 1.05; else if (r == 5) c = vec3(0.24, 0.18, 0.10) * (0.8 + 0.3 * sin(w.x * 9.0) * smoothstep(0.3, 0.05, px)); else { c = vec3(0.50, 0.33, 0.10); shiny = 0.9; }
  return c * tone;
}
// a gable's end, over the eaves: its own stone or plaster, timber where the house is of timber; a small window or two, soot and rain under its edge
vec3 gableOf(int fi, float seed, float wash, float px) {
  float mid1 = 0.5 * vGrid.x * vGrid.z, x = vWall.x - mid1, y = vWall.y - vGrid.y * vGrid.w, top = max(vMid.z - vGrid.y * vGrid.w, 1.0); vec3 stone = pic(5.0, vWall / 7.5 + seed), a = fi == 1 ? mix(vec3(0.225, 0.200, 0.170), stone, 0.35) : fi == 4 ? mix(vec3(0.200, 0.088, 0.058), stone, 0.25) * (0.86 + 0.28 * step(0.5, fract(vWall.y / 0.16)) * smoothstep(0.10, 0.03, px)) : fi == 5 ? vec3(0.34, 0.30, 0.235) : mix(stone, vec3(0.175, 0.166, 0.150), 0.35);
  if (fi == 5) { float beam = max(step(0.84, fract(vWall.x / 1.5)), step(0.86, fract(vWall.y / 1.7 + 0.1))); beam = max(beam, step(abs(abs(x) - (top - y) * 0.55 - 0.6), 0.10)); a = mix(a, vec3(0.040, 0.028, 0.020), beam * smoothstep(0.6, 0.15, px)); }
  a *= (0.70 + 0.50 * wash) * vTint * 0.92; a *= 1.0 - 0.42 * smoothstep(0.45, 1.0, y / top + abs(x) / max(mid1, 1.0) * 0.75);
  float two = step(4.4, mid1), gx = abs(abs(x) - 1.5 * two), gy = y - 1.75, wx = 0.52, wy = 0.80, e = max(px * 0.7, 0.03), pane = smoothstep(wx + e, wx - e, gx) * smoothstep(wy + e, wy - e, abs(gy)), frame = smoothstep(wx + 0.16 + e, wx + 0.16 - e, gx) * smoothstep(wy + 0.18 + e, wy + 0.18 - e, abs(gy)), bar = max(smoothstep(0.06 + e, 0.03, abs(gx - 0.0)), smoothstep(0.06 + e, 0.03, abs(gy - 0.1))); float there = step(2.0, mid1) * step(2.9, top) * smoothstep(0.9, 0.4, px);
  a = mix(a, vec3(0.27, 0.26, 0.235) * (0.7 + 0.5 * wash), frame * there * 0.8); return mix(a, mix(vec3(0.030, 0.035, 0.042), vec3(0.24), bar * 0.55), pane * there);
}
void main() {
  float front = vWhat.x, kind = vWhat.y, seed = vWhat.z, face = vWhat.w, dist = length(vFrom); vec3 rd = vFrom / dist, N = normalize(vN), alb, glowing = vec3(0.0); int fi = int(front + 0.5), ki = int(kind + 0.5), roof = int(vMid.x + 0.5), fa = int(face + 0.5); vec2 c = vCell, w = max(fwidth(c), 1e-4); float wm = max(w.x, w.y), shiny = 0.0, night = smoothstep(0.6, 5.0, uLamps), h = vMid.z, px = max(fwidth(vWall.x), fwidth(vWall.y));
  vec2 sh = signetShade(vP.xz, vP.y + 7.0 * max(N.y, 0.0), N.xz * (1.0 - max(N.y, 0.0))); float wash = textureLod(uNoise, vWall / vec2(47.0, 91.0) + seed * 7.0, log2(max(px, 0.01) * 3.0)).r;
  if (ki == 4) { float P = vTint.x * 100.0, x = fract(vWall.x / P) - 0.5, y = vWall.y / (vTint.y * 100.0); if (abs(x) < 0.40 && y < sqrt(max(0.0, 1.0 - x * x / 0.16)) && fa == 0) discard; }
  if (ki == 3 && fa != 4 && vWall.y > h - 2.2 && px < 1.2 && fract(vWall.x / 3.6) < 0.42) discard;
  if (ki == 5) {                                                                      // ---- an iron hall: glass between ribs
    float rib = max(1.0 - cover1(fract(vWall.x / 7.0), 0.05, 0.95, max(px / 7.0, 0.01)), 1.0 - cover1(fract(vWall.y / 2.6), 0.07, 1.0, max(px / 2.6, 0.01))); alb = mix(vec3(0.10, 0.125, 0.135) * (0.7 + 0.7 * wash), vec3(0.20, 0.23, 0.22), rib); shiny = (1.0 - rib) * 1.4; glowing = vec3(1.0, 0.66, 0.34) * (1.0 - rib) * 0.10;
  } else if (fa == 6 || fa == 10 || fa == 11 || fa == 14 || fa == 15 || fa == 13) {
    vec2 q = vWall; float s1 = seed; int r1 = roof; float house = floor(vWall.x / 11.0 + seed * 7.0), o = H1(vec2(house, seed * 91.0 + floor(N.x * 2.0 + 5.0) + floor(N.z * 2.0 + 5.0) * 3.0));
    if (fa == 13) {                                                                   // (a block from afar: its lid: the inner slopes of the roofs, and the court in their middle)
      vec2 e2 = vGrid.xy - abs(vWall); float e = min(e2.x, e2.y); alb = roofOf(roof, vWall, seed, shiny) * mix(0.75, 1.15, H1(vec2(floor(vWall.x / 11.0), floor(vWall.y / 11.0) + seed * 31.0))) * 0.8; alb = mix(alb, vec3(0.048, 0.052, 0.034) * (0.7 + 0.8 * wash), smoothstep(12.0, 14.0, e) * smoothstep(0.0, 6.0, min(vGrid.x, vGrid.y) - 15.0)); shiny *= 0.4;
    } else {
      if ((fa == 11 || fa == 6) && vMid.w >= 0.0 && ki == 0 && vGrid.x * vGrid.z > 17.0) { s1 = o; if (o < 0.09) r1 = 2; else if (o > 0.97) r1 = 3; else r1 = o < 0.4 ? 0 : roof; }      // (a long roof is many: each house its own slates)
      alb = roofOf(r1, q, s1, shiny);
      if (s1 != seed) { float x = fract(vWall.x / 11.0 + seed * 7.0) * 11.0; alb *= 1.0 - 0.45 * (1.0 - smoothstep(0.35, 0.35 + max(px, 0.3), min(x, 11.0 - x))) * smoothstep(4.0, 1.2, px); vec2 dd = vec2(abs(fract(vWall.x / 5.5 + o) - 0.5) * 5.5, vWall.y - 4.6); float dk = smoothstep(2.6, 0.9, px), in1 = step(dd.x, 0.85) * step(abs(dd.y), 1.1); alb = mix(alb, mix(vec3(0.34, 0.32, 0.29), vec3(0.03), step(dd.x, 0.5) * step(abs(dd.y), 0.7)), in1 * dk); }
      if (fa == 14 || fa == 15) { alb = mix(alb, alb * vTint, 0.0) * (1.0 - 0.28 * smoothstep(0.86, 1.0, fract(vWall.x / max(vGrid.x * vGrid.z / 8.0, 0.3)))); if (roof == 4) alb *= vTint; }
    }
  } else if (fa == 4) { alb = ki == 2 ? vTint * 0.26 * (0.7 + 0.5 * wash) : pic(5.0, vWall / 19.0) * (0.56 + 0.3 * wash) * vTint; if (roof == 3 && ki == 0) { alb = roofOf(3, vWall, seed, shiny) * 0.9; } if (ki == 4) alb = vec3(0.15, 0.145, 0.135) * (0.7 + 0.6 * wash); }
  else if (fa == 9) alb = mix(vec3(0.105, 0.066, 0.052), vec3(0.10, 0.098, 0.092), step(0.5, seed)) * (0.7 + 0.6 * wash);
  else if (fa == 8) { vec2 q = vec2(abs(c.x - 0.5) * 2.0, c.y); float gl = step(0.0, 1.0); alb = vec3(0.20, 0.19, 0.172) * (0.7 + 0.4 * wash); float pane = step(uvDorm.x, 0.66) * step(abs(uvDorm.y - 0.52), 0.37); alb = mix(alb, mix(vec3(0.030, 0.036, 0.044), vec3(0.22), step(uvDorm.x, 0.07) * 0.8), pane); float on1 = step(H1(vec2(seed * 77.0, floor(vP.x) + floor(vP.z))), 0.10 * uAwake + 0.8 * step(0.0, vWake.x) * step(vWake.x, 700.0 + 500.0 * seed)); glowing += vec3(1.0, 0.58, 0.25) * pane * on1 * 0.55; shiny = pane * 0.6; }
  else if (ki == 2) alb = vTint * (0.72 + 0.5 * wash) * 0.34;
  else if (ki == 1 || ki == 3 || ki == 4 || fa == 12) {                               // ---- great stones, wet down from their ledges
    { vec2 q = vWall / (h > 40.0 ? 66.0 : 34.0) + vec2(seed, 0.0); vec3 big = pic(5.0, q), fine = pic(5.0, vWall.yx / 17.0 + 0.37); alb = mix(big, fine * 1.05, 0.30); float n2 = textureLod(uNoise, vWall / vec2(210.0, 60.0) + seed * 3.0, 0.0).g; alb = mix(alb, vec3(0.16, 0.155, 0.145), 0.25) * (0.62 + 0.76 * n2); alb *= (ki == 4 ? vec3(1.12, 1.06, 1.0) : vTint) * (0.80 + 0.42 * wash) * vec3(0.66, 0.66, 0.68); alb = mix(alb, vec3(0.075, 0.082, 0.050), 0.45 * smoothstep(9.0, 0.0, vWall.y + 9.0 * (n2 - 0.5))); }
    if (fa == 12) alb = gableOf(fi, seed, wash, px);
    if (ki == 3) alb *= 1.0 - 0.30 * smoothstep(h - 5.4, h - 4.6, vWall.y) * smoothstep(h - 3.4, h - 4.2, vWall.y);
  } else if (ki == 6) {                                                               // ---- the clocks: it's ten past four on all of them
    float R = min(vGrid.x * vGrid.z, h) * 0.42; vec2 q = vec2(vWall.x - vGrid.x * vGrid.z * 0.5, vWall.y - h * 0.5); float r = length(q) / R; alb = pic(5.0, vWall / 25.0) * vTint;
    if (r < 1.12) { float a9 = atan(q.x, q.y), m9 = 1.0472, h9 = 2.1817; vec2 dm = vec2(sin(m9), cos(m9)), dh = vec2(sin(h9), cos(h9)); float mm = max(px, 0.05), hand = max(step(0.0, dot(q, dm)) * step(dot(q, dm), 0.88 * R) * smoothstep(0.045 * R + mm, 0.045 * R, abs(dot(q, vec2(dm.y, -dm.x)))), step(0.0, dot(q, dh)) * step(dot(q, dh), 0.58 * R) * smoothstep(0.075 * R + mm, 0.075 * R, abs(dot(q, vec2(dh.y, -dh.x))))), mark = smoothstep(0.72, 0.75, r) * step(abs(fract(a9 / 0.5236 + 0.5) - 0.5), 0.09); alb = r > 1.0 ? vec3(0.46, 0.33, 0.12) : mix(vec3(0.62, 0.60, 0.53), vec3(0.03), max(hand, mark)); glowing = r > 1.0 ? vec3(0.0) : vec3(1.0, 0.82, 0.55) * 0.85 * (1.0 - max(hand, mark)); }
  } else {                                                                            // ---- a wall with windows
    int layer = min(fi, 4); vec2 n = TILES[fi], cell0 = floor(c), g = c - cell0; float cs = seed * 251.0 + floor(N.x * 2.0 + 0.5) * 3.0 + floor(N.z * 2.0 + 0.5) * 7.0; bool gab = vWall.y > vGrid.y * vGrid.w; float col = cell0.x, row = cell0.y;
    // (which cell of the picture: a plaster house keeps its colour, two bays wide; brick and timber have half a picture each)
    vec2 pk = vec2(floor(H1(vec2(cs, 3.0)) * n.x), floor(H1(vec2(cs, 5.0)) * n.y)); if (fi == 1) pk.x = floor(seed * 3.99) * 2.0; float cx = fi == 1 ? pk.x + mod(col, 2.0) : fi == 4 ? mod(col + pk.x, 2.0) : fi == 5 ? 2.0 + mod(col + pk.x, 2.0) : mod(col + pk.x, n.x), cy = fi > 3 ? (H1(vec2(row, cs)) < (seed > 0.86 ? 0.7 : 0.05) ? 1.0 : 0.0) : mod(row + pk.y, n.y); if (fi == 0) cy = row < 0.5 ? 3.0 : mod(row, 3.0);
    vec2 at = vec2(cx + clamp(g.x, 0.02, 0.98), cy + 1.0 - clamp(g.y, 0.02, 0.98)) / n; vec3 p1 = textureGrad(uFronts, vec3(at, float(layer)), dFdx(vec2(c.x, -c.y)) / n, dFdy(vec2(c.x, -c.y)) / n).rgb; p1 *= p1; float lum = dot(p1, vec3(0.3, 0.55, 0.15));
    if (gab) { p1 = gableOf(fi, seed, wash, px) / max(vTint * (0.84 + 0.32 * wash) * 0.86, 0.05); lum = 1.0; }
    if (fi > 3) { float ivy = smoothstep(0.10, 0.34, p1.r - max(p1.g, p1.b) * 1.9); p1 = mix(p1, p1 * vec3(0.52, 0.75, 0.80), ivy); }      // (the creeper's red, as it is in the shade)
    if (fi == 1) p1 = mix(vec3(dot(p1, vec3(0.35, 0.5, 0.15))), p1, 0.62); vec4 q = PANES[fi]; float pane = cover1(g.x, q.x, q.y, w.x) * cover1(g.y, q.z, q.w, w.y) * (1.0 - smoothstep(0.12, 0.36, lum)) * (gab ? 0.0 : 1.0);
    alb = p1 * mix(vTint, vec3(1.0), pane * 0.6) * (0.84 + 0.32 * wash) * 0.86; alb *= 1.0 - 0.30 * smoothstep(9.0, 0.0, vWall.y); shiny = pane * 0.7;
    // ---- behind the glass: a few lamps in the night; when its quarter wakes nearly every window, and then floor by floor they go down into the cellars
    if (night > 0.001) {
      float wk = vWake.x, up9 = clamp(vWall.y / h, 0.0, 1.0), d1 = H1(vec2(col, row) + cs * 1.7), on0 = step(d1, 0.055 * uAwake), late = 260.0 * H1(vec2(cs, 8.0)) + 130.0 * d1; float on2 = step(0.0, wk - late) * step(d1, 0.80), down = wk - vWake.y; on2 *= 1.0 - smoothstep(0.0, 1.0, (down - 500.0 * (1.0 - up9) - 200.0 * d1) * 0.05) * step(0.5, vWake.y); on0 *= 1.0 - step(0.5, vWake.y) * step(0.0, down - 600.0);
      float far1 = smoothstep(0.22, 0.60, wm), on1 = max(on0, on2), mean = max(0.055 * uAwake * (1.0 - step(0.5, vWake.y)), step(0.0, wk - late) * 0.62 * (1.0 - step(0.5, vWake.y) * smoothstep(0.0, 700.0, down))); if (far1 > 0.0) { vec2 g0 = floor(c / vec2(3.0, 1.0)); on1 = mix(on1, (step(H1(g0 + cs), mean) * 0.8 + mean * 0.15) * (1.0 - 0.38 * smoothstep(0.1, 0.5, mean)), far1); pane = mix(pane, 0.26, far1); }
      glowing += mix(vec3(1.0, 0.50, 0.17), vec3(1.0, 0.72, 0.38), fract(d1 * 31.0) * (1.0 - 0.7 * far1)) * (1.0 + 0.5 * step(0.0, wk)) * (on1 * pane * (0.30 + 0.85 * fract(d1 * 17.0)) * mix(0.62 + 0.55 * g.y * step(0.3, fract(d1 * 53.0)) + 1.6 * min(lum, 0.25), 1.0, far1));
      if (vWake.y > 0.5) glowing += vec3(1.0, 0.50, 0.18) * 0.9 * step(0.0, down - 700.0) * step(vWall.y, 2.6) * step(1.4, vWall.y) * step(abs(g.x - 0.5), 0.2);      // (the cellars' small windows)
    }
  }
  { float far9 = smoothstep(2000.0, 5600.0, dist); if (far9 > 0.0 && h < 60.0 && N.y < 0.98) alb = mix(alb, vec3(0.108, 0.100, 0.092), (N.y < 0.3 ? 0.80 : 0.45) * far9); }      // (from far off pale walls between dark roofs were salt and pepper)
  // ---- the light: sun past the other houses and the clouds, sky, what the ground gives back
  vec3 sunE = mix(uSunLow, uSunHigh, clamp(vP.y / 1400.0, 0.0, 1.0)) * uSunK; float up = max(N.y, 0.0), low = uDayK.w; if (low > 0.0) sunE = mix(sunE, dot(sunE, vec3(0.30, 0.60, 0.10)) * vec3(1.32, 0.96, 0.64), 0.42 * low);
  float sun = sh.x * vAir.y, open = mix(0.45, 1.0, sh.y); if (uBigAt.w > 0.0) { vec2 b1 = bigShade(vP + vec3(32768.0, 0.0, 32768.0), uSunDir); sun *= b1.x; open *= b1.y; }
  vec3 amb = (uAmbSky * (0.78 + 1.82 * up) + vFacing * ((0.52 + 0.676 * low) * (1.0 - up)) + vec3(0.8, 0.95, 1.15) * (uFill * (0.45 + 0.55 * up))) * (uAmbK * open); amb = dayShade(amb, sunE, up, open, vAir.y);
  vec3 col = alb * (sunE * max(dot(N, uSunDir), 0.0) * sun * 0.3183 + amb); if (uMoAc.x + uMoBc.x > 0.0) col += alb * momentLand(vP + vec3(32768.0, 0.0, 32768.0), N) * 0.3183;
  if (shiny > 0.01) { vec3 r = reflect(rd, N); float fr = 0.04 + 0.5 * pow(1.0 - clamp(-dot(rd, N), 0.0, 1.0), 4.0); vec3 env = skyLow9(r.xz, asin(clamp(r.y, 0.02, 1.0))); col += (env * (0.35 + 1.4 * uWetRoof) * open + sunE * sun * (pow(max(dot(r, uSunDir), 0.0), 26.0) * 0.30 + pow(max(dot(r, uSunDir), 0.0), 300.0) * 1.6 * uWetRoof)) * fr * shiny; }
  if (night > 0.001) { col *= 1.0 - 0.70 * smoothstep(2.0, 5.5, uLamps); col += alb * vec3(1.0, 0.60, 0.28) * (uLamps * 0.030 * exp(-max(vP.y - vMid.y, 0.0) / 8.0) * (1.0 - 0.7 * up)); }
  if (vWake.z > 0.5 && vWake.x > 0.0 && vWake.x < 160.0) col += (vec3(0.42, 0.52, 0.66) * (0.35 + 0.9 * up) + vec3(0.30, 0.22, 0.12) * (1.0 - up)) * exp(-abs(vWake.x - 24.0) / 26.0) * 0.16;      // (the ring runs over the roofs: slates shiver, dust and dew jump off them)
  col += glowing * (uLamps * 0.34); col = mix(vHaze, col, airLeft(vAir.x * dist, thinAir(dist, cameraPosition.y)));
  gl_FragColor = vec4(col, 1.0);
}`.replace('void main() {', `vec3 skyLow9(vec2 d, float e) { float u = acos(clamp(dot(d * inversesqrt(max(dot(d, d), 1e-8)), uSunAz), -1.0, 1.0)) * 0.31830989; return textureLod(uSkyLut, vec2(u * (127.0 / 128.0) + 0.5 / 128.0, sqrt(e * 0.63661977) * (63.0 / 64.0) + 0.5 / 64.0), 0.0).rgb; }
void main() {`).replace('float gl = step(0.0, 1.0); ', 'vec2 uvDorm = q; ');
export const SHADERS = [['houses of Signet', VERT, FRAG]];
