// How the houses of Halcyon are drawn (act 7, TOWERS): one shader for all of them. A house is a number in a list; the corners look up in a picture of numbers (city-houses.js) where it stands, how wide and high it is and what it wears. The fronts are photographs
// (art/city-fronts.webp, tools/bakefronts.py), a cell of a bay by a floor, thrown anew for every floor; the panes in them are the shader's: they mirror the sky, the sun and the towers over the way, each pane a little askew, and behind them are rooms.   docs/CITY-TOWERS.md
import { AIR_GLSL } from '../air.js';
import { CLOUD_SUN, DAY_SHADE } from '../land-worn.js';
import { MOMENT_PARS } from '../moment.js';
import { LIT_GLSL } from '../city-light.js';
import { SHADE_GLSL } from './city-shade.js';
import { CELL } from './city-houses.js';
export const WIDE = 512;      // houses in a row of the picture of numbers (two points each)
const f = v => Number(v).toFixed(3), names = Object.keys(CELL);
export const VERT = /* glsl */`
precision highp float; precision highp int; precision highp sampler2D;
attribute float aFace; attribute float aWhich;
uniform sampler2D uParts, uWeather; uniform vec3 uEye, uDrift, uSunDir; uniform float uShadeLow, uHazeB, uLamps; uniform vec4 uTimber; uniform vec3 uTimberAt; uniform float uStump;      // (uTimber: One Charter Place, leaning: which way it falls (x, z), how far (radians), how much of it stands (1); uTimberAt: about where)
${AIR_GLSL}${CLOUD_SUN}${LIT_GLSL}
const vec2 CELLS[${names.length}] = vec2[${names.length}](${names.map(n => `vec2(${f(CELL[n][0])}, ${f(CELL[n][1])})`).join(', ')});
varying vec2 vCell, vWall; varying vec3 vP, vFrom; varying vec4 vAir;                     // (vCell: bays and floors; vWall: metres along the wall and up it; vAir: haze a metre, cloud's shade)
flat varying vec4 vWhat; flat varying vec3 vN, vTint; flat varying vec4 vGrid, vMid; flat varying vec3 vFacing; varying vec3 vHaze; uniform sampler2D uSkyLut; uniform vec2 uSunAz; uniform vec3 uAmbSky;       // (vFacing: the sky's light on a wall that looks that way, vHaze: the air's colour there)
// (vWhat: front, kind, seed, face; vGrid: metres to a bay, to a floor, how many of each; vMid: how much light its quarter has, roof, its foot, how high it is)
vec3 skyLow(vec2 d, float e) { float u = acos(clamp(dot(d * inversesqrt(max(dot(d, d), 1e-8)), uSunAz), -1.0, 1.0)) * 0.31830989; return textureLod(uSkyLut, vec2(u * (127.0 / 128.0) + 0.5 / 128.0, sqrt(e * 0.63661977) * (63.0 / 64.0) + 0.5 / 64.0), 0.0).rgb; }
void main() {
  int i = int(aWhich + 0.5); ivec2 at = ivec2((i % ${WIDE}) * 2, i / ${WIDE}); vec4 a = texelFetch(uParts, at, 0), b = texelFetch(uParts, at + ivec2(1, 0), 0);
  int s = int(b.x + 0.5), k = int(b.z + 0.5), t = int(b.w + 0.5); float hw = float(s & 4095) * 0.05, hd = float(s >> 12) * 0.05, h = a.w, cs = cos(b.y), sn = sin(b.y), seed = float((k >> 12) & 255) / 255.0; int front = k & 15, quarter = (k >> 4) & 7, kind = (k >> 9) & 7; bool charter = (k >> 20) == 1; if ((k >> 20) == 2) h *= uStump;
  vec2 way = vec2(a.x - uEye.x, a.y - uEye.z); float off = length(way);
  if (kind == 1) { float w = max(hw, 0.00055 * off); hw = hd = w; } if (kind == 2 && h < 5.3 && hw < 4.6) h *= smoothstep(1500.0, 1050.0, off);      // (a mast is never thinner than the eye can hold; small things grow out of the roof as he comes)
  if (h < 40.0 && (kind > 3 || front == 12 && kind == 0)) h *= smoothstep(3800.0, 3100.0, off);      // (what is low sinks into the ground's own picture before it is left out)
  vec3 p = position; float face = aFace; vec3 n = normal; float y = p.y * h;
  if (face > 5.5) { float rise = min(hd * (kind == 5 ? 0.34 : 0.72), h * 0.5); if (abs(p.y - 0.5) < 0.1) y = h - rise; if (face < 6.5 && face > 5.5) n = normalize(vec3(0.0, hd, sign(n.z) * rise)); }
  vec2 l = vec2(p.x * hw, p.z * hd); vec3 P = vec3(a.x + l.x * cs - l.y * sn, a.z + y, a.y + l.x * sn + l.y * cs), N = vec3(n.x * cs - n.z * sn, n.y, n.x * sn + n.z * cs);
  float wide, u; if (face > 4.5 && face < 5.5) { wide = 3.14159 * (hw + hd); u = uv.x * wide; } else { bool end1 = abs(n.x) > 0.5; wide = end1 ? 2.0 * hd : 2.0 * hw; u = uv.x * wide; }
  if (charter && uTimber.z != 0.0) { vec3 o = P - uTimberAt; float s9 = clamp(o.y / 620.0, 0.0, 1.0), a9 = uTimber.z - 0.12 * sin(2.0 * uTimber.z) * s9 * s9, c1 = cos(a9), s1 = sin(a9); vec3 w1 = vec3(uTimber.x, 0.0, uTimber.y); float d1 = dot(o, w1); o += w1 * (d1 * (c1 - 1.0) + o.y * s1) + vec3(0.0, o.y * (c1 - 1.0) - d1 * s1, 0.0); P = uTimberAt + o; d1 = dot(N, w1); N += w1 * (d1 * (c1 - 1.0) + N.y * s1) + vec3(0.0, N.y * (c1 - 1.0) - d1 * s1, 0.0); }
  if (charter && uTimber.w < 0.9) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
  vec2 cell = CELLS[front]; float bays = max(1.0, floor(wide / cell.x + 0.5)), floors = max(1.0, floor(h / cell.y + 0.5)); vGrid = vec4(wide / bays, h / floors, bays, floors); vWall = vec2(u, y); vCell = vec2(u / vGrid.x, y / vGrid.y);
  bool top1 = face > 3.5 && face < 4.5; if (top1) { vWall = (p.xz * 0.5 + 0.5) * vec2(2.0 * hw, 2.0 * hd); vCell = p.xz * 0.5 + 0.5; vGrid = vec4(2.0 * hw, 2.0 * hd, 1.0, 1.0); } if (face > 5.5 && face < 6.5) { vWall = vec2(u, p.y > 0.9 ? 0.0 : length(vec2(hd, min(hd * (kind == 5 ? 0.34 : 0.72), h * 0.5)))); }
  vWhat = vec4(float(front), float(kind), seed, face); vN = N; vTint = vec3(float(t & 255), float((t >> 8) & 255), float((t >> 16) & 255)) / 128.0; if (kind == 4 && !top1 && (face < 5.5 || face > 6.5)) vTint = front == 6 ? vec3(1.02 + 0.30 * fract(seed * 7.0), 1.0 + 0.22 * fract(seed * 7.0), 0.98 + 0.10 * fract(seed * 5.0)) * 0.92 : vec3(0.98, 0.94, 0.86) * (0.8 + 0.3 * seed); vP = P; vFrom = vec3(P.x - uEye.x, P.y - cameraPosition.y, P.z - uEye.z);
  vMid = vec4(cityLitOf(quarter, a.xy) * uCityNight, float((k >> 7) & 3), a.z, h); vAir = vec4(uHazeB * airShare(cameraPosition.y, P.y), cloudSun(a.xy + 32768.0), 0.0, 0.0); vFacing = min(skyLow(N.xz + 1e-4, 0.0997), vec3(0.4)); vHaze = airColor(skyLow(vFrom.xz, 0.004), uAmbSky, length(vFrom), uSunDir.y);
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * vFrom, 1.0);
}`;
// the pictures in the sheet: how many cells each has, and where in a cell the glass is (left, right, foot, head)
const TILE = [[13, 8, 0.03, 0.98, 0.01, 0.77], [12, 9, 0.105, 0.905, 0.20, 0.80], [9, 8, 0.19, 0.81, 0.19, 0.79], [11, 7, 0.295, 0.685, 0.18, 0.73], [3, 10, 0.175, 0.735, 0.07, 0.71], [9, 7, 0.21, 0.80, 0.10, 0.58], [4, 4, 0.12, 0.88, 0.12, 0.80], [2, 2, 0, 0, 0, 0]];
export const FRAG = /* glsl */`
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray;
uniform sampler2DArray uFronts; uniform sampler2D uSkyLut, uNoise; uniform vec2 uSunAz; uniform vec3 uSunDir, uSunLow, uSunHigh, uAmbSky; uniform float uTime, uAmbK, uSunK, uFill, uLamps, uAwake; uniform vec4 uDayK; uniform vec3 uJet, uJetF, uJetR; uniform float uJetFire; uniform vec4 uTimber;
varying vec2 vCell, vWall; varying vec3 vP, vFrom; varying vec4 vAir; flat varying vec4 vWhat; flat varying vec3 vN, vTint; flat varying vec4 vGrid, vMid; flat varying vec3 vFacing; varying vec3 vHaze;
#define DAY_K uDayK.z
#define SHADE_GREY 0.58
${DAY_SHADE}${MOMENT_PARS}${AIR_GLSL}${SHADE_GLSL}
const vec2 TILES[8] = vec2[8](${TILE.map(t => `vec2(${t[0]}.0, ${t[1]}.0)`).join(', ')});
const vec4 PANES[8] = vec4[8](${TILE.map(t => `vec4(${t.slice(2).map(f).join(', ')})`).join(', ')});
float H1(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 H2(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
vec3 skyLow(vec2 d, float e) { float u = acos(clamp(dot(d * inversesqrt(max(dot(d, d), 1e-8)), uSunAz), -1.0, 1.0)) * 0.31830989; return textureLod(uSkyLut, vec2(u * (127.0 / 128.0) + 0.5 / 128.0, sqrt(e * 0.63661977) * (63.0 / 64.0) + 0.5 / 64.0), 0.0).rgb; }
float cover1(float x, float a, float b, float w) { return mix(clamp((x - a) / w + 0.5, 0.0, 1.0) * clamp((b - x) / w + 0.5, 0.0, 1.0), b - a, smoothstep(0.35, 0.9, w)); }
// Oldwater from afar (LAND): a box is a whole lot, so its lid is painted as what stands there: two rows of houses, each with a roof of its own, a ridge, and a yard between the rows
vec3 oldRoofs(vec2 c, float seed, vec3 tint) {
  float two = step(27.0, vGrid.y), v = two > 0.5 ? abs(c.y - 0.5) * 2.0 : c.y, px = max(fwidth(vWall.x), fwidth(vWall.y)), row = two * step(0.5, c.y), x = vWall.x / 23.0 + 3.7 * H1(vec2(seed * 91.0, row)), o = H1(vec2(floor(x) + seed * 53.0, row + 7.0)), e = min(fract(x), 1.0 - fract(x)) * 23.0;
  vec3 a = o < 0.22 ? vec3(0.23, 0.120, 0.078) : o < 0.38 ? vec3(0.098, 0.102, 0.108) : o < 0.52 ? vec3(0.080, 0.077, 0.076) : o < 0.68 ? vec3(0.20, 0.150, 0.118) : o < 0.80 ? vec3(0.27, 0.215, 0.165) : o < 0.89 ? vec3(0.110, 0.160, 0.130) : vec3(0.150, 0.095, 0.068); if (fract(o * 17.0) < 0.45) a = tint;
  a *= 1.0 + 0.30 * (smoothstep(0.52, 0.60, v) - smoothstep(0.52, 0.44, v)) * smoothstep(9.0, 4.0, px); a *= 1.0 - 0.5 * (1.0 - smoothstep(0.4, 0.4 + max(px, 0.4), e)) * smoothstep(8.0, 3.0, px);
  return mix(a, vec3(0.045, 0.052, 0.034), two * (1.0 - smoothstep(0.16, 0.20, v)));
}
// a lamp's colour: warm rooms, white offices, now and then a screen
vec3 lampOf(float d) { return d < 0.52 ? vec3(1.0, 0.52, 0.20) : d < 0.84 ? vec3(1.0, 0.74, 0.44) : d < 0.97 ? vec3(0.82, 0.93, 1.0) : vec3(0.38, 0.56, 1.0); }
void main() {
  float front = vWhat.x, kind = vWhat.y, seed = vWhat.z, face = vWhat.w, dist = length(vFrom); vec3 rd = vFrom / dist, N = normalize(vN), alb, glowing = vec3(0.0); vec2 sh = cityShade(vP.xz, vP.y + 9.0 * max(N.y, 0.0), N.xz * (1.0 - max(N.y, 0.0))); float gloss = 0.0, f0 = 0.04, rough = 0.0, night = smoothstep(0.6, 5.0, uLamps); int fi = int(front + 0.5), layer = fi < 8 ? fi : 0; vec2 c = vCell, w = max(fwidth(c), 1e-4); float wm = max(w.x, w.y), shine = 1.0, lit0 = vMid.x, lean9 = 0.0, hole9 = 0.0; vec3 refl = vec3(0.0); float wash = textureLod(uNoise, vWall / vec2(61.0, 143.0) + seed * 7.0, log2(max(wm * vGrid.y, 0.01) * 3.0)).r;
  if (face > 3.5 && face < 4.5) {                                                     // ---- a flat roof: four photographs from above, a parapet round it
    vec2 m = min(vWall, vGrid.xy - vWall); float e = min(m.x, m.y), px = max(fwidth(vWall.x), fwidth(vWall.y));
    if (kind < 0.5 && vGrid.x > 14.0 && vGrid.y > 14.0) { float r = vMid.y; vec2 q = clamp(c, 0.01, 0.99); if (seed > 0.5) q.x = 1.0 - q.x; if (fract(seed * 7.0) > 0.5) q = q.yx; alb = texture(uFronts, vec3((q + vec2(mod(r, 2.0), floor(r * 0.5))) * 0.5, 7.0)).rgb; alb *= alb * (0.75 + 0.5 * wash); }
    else if (kind > 3.5) alb = oldRoofs(c, seed, vTint) * (0.80 + 0.4 * wash); else alb = vec3(0.17, 0.165, 0.16) * (0.7 + 0.6 * wash) * (front > 11.5 ? min(vTint * 2.2, vec3(2.6)) : vec3(1.0));
    if (vGrid.x > 9.0) { float rim = clamp((0.7 - e) / px + 0.5, 0.0, 1.0) * min(1.0, 1.4 / px); alb = mix(alb, vec3(0.30, 0.295, 0.28) * mix(vec3(1.0), vTint, 0.5), rim); alb *= 1.0 - 0.45 * (1.0 - rim) * smoothstep(2.6, 0.7, e) * min(1.0, 2.0 / px); }
    if (kind > 2.5 && kind < 3.5) glowing = vec3(1.0, 0.86, 0.62) * 0.04 * lit0;
  } else if (face > 5.5 && face < 6.5) {                                              // ---- a roof of tiles, or of ribbed steel
    float px = max(fwidth(vWall.x), fwidth(vWall.y)), n1 = textureLod(uNoise, vWall / 13.0 + seed * 9.0, log2(max(px, 0.01) * 10.0)).r; alb = vTint * (0.62 + 0.76 * n1);
    if (kind > 4.5) alb *= 1.0 - 0.22 * smoothstep(0.2, 0.9, sin(vWall.x * 5.2)) * smoothstep(0.7, 0.2, px); else alb *= (1.0 - 0.40 * smoothstep(0.62, 0.95, fract(vWall.y / 0.42)) * smoothstep(0.35, 0.08, px)) * (1.0 - 0.18 * sin(vWall.x * 25.0) * smoothstep(0.12, 0.03, px));
  } else if (kind > 0.5 && kind < 2.5) { alb = vTint * (0.72 + 0.5 * wash); if (kind > 1.5 && vMid.w > 6.0 && w.y < 0.6) alb *= 1.0 - 0.45 * step(0.45, fract(vWall.y / 0.9)) * smoothstep(0.6, 0.15, w.y); }      // ---- painted things, louvres
  else if (kind > 4.5) { alb = vTint * (0.75 + 0.4 * wash) * (1.0 - 0.18 * sin(vWall.x * 9.0) * smoothstep(0.5, 0.1, w.x * vGrid.x)); }
  else {                                                                              // ---- a wall with windows
    float row = floor(c.y), col = floor(c.x); vec2 g = c - vec2(col, row), n = TILES[layer]; bool glassy = fi == 0 || fi >= 8 && fi < 12; float cs = seed * 251.0 + floor(N.x * 2.0 + 0.5) * 3.0 + floor(N.z * 2.0 + 0.5) * 7.0;
    vec2 d1 = H2(vec2(row, cs)), pick; if (fi == 6) pick = vec2(floor(H1(vec2(col, cs)) * 4.0) - col, floor(mod(H1(vec2(col, cs + 3.0)) * 4.0 + row, 4.0))); else pick = wm > 0.28 ? vec2(0.0, mod(row, n.y)) : floor(d1 * n);      // (small in the picture the photograph is left whole: thrown anew for every floor it was a crawl of dots)
    vec2 at = vec2((c.x + pick.x) / n.x, (wm > 0.28 && fi != 6 ? -c.y : pick.y + 1.0 - g.y) / n.y); vec3 pic = textureGrad(uFronts, vec3(at, float(layer)), dFdx(vec2(c.x, -c.y)) / n, dFdy(vec2(c.x, -c.y)) / n).rgb; pic *= pic; float lum = dot(pic, vec3(0.3, 0.55, 0.15));
    vec4 q = PANES[layer]; if (fi == 8) q = vec4(0.012, 0.988, 0.012, 0.985); else if (fi == 9) q = vec4(0.02, 0.98, 0.012, 0.88); else if (fi == 10) q = vec4(0.0, 1.0, 0.18, 0.72); else if (fi == 11) q = vec4(0.16, 1.0, 0.0, 0.93); else if (fi == 12) q = vec4(0.30, 0.70, 0.22, 0.70);
    if (fi == 12 && H1(vec2(col, row) + cs) < 0.25) q = vec4(0.12, 0.88, 0.02, 0.72);
    float pane = cover1(g.x, q.x, q.y, w.x) * cover1(g.y, q.z, q.w, w.y), door = clamp((6.2 - vWall.y) / max(fwidth(vWall.y), 0.02) + 0.5, 0.0, 1.0) * step(vMid.z, 14.0) * step(12.0, vMid.w);
    if (glassy) {
      float l0 = lum / 0.30;                                                          // (the photograph's own mullions, blinds and lamps stay in the glass: how much lighter or darker than the pane it is)
      alb = fi == 9 ? vec3(0.012, 0.013, 0.015) * (0.6 + 0.8 * wash) : fi == 10 ? mix(vec3(0.62, 0.62, 0.60) * vTint * (0.82 + 0.3 * wash), vec3(0.02), pane) : fi == 11 ? mix(vec3(0.42, 0.43, 0.44), vec3(0.03), pane) : mix(pic * mix(vec3(1.0), vTint, 0.6), pic * vTint * 0.22, pane);
      gloss = pane; shine = mix(1.0, clamp(l0, 0.45, 1.5), fi == 0 ? 0.30 : 0.0); f0 = fi == 8 ? 0.62 : fi == 9 ? 0.16 : fi == 10 ? 0.20 : 0.34; if (fi == 0) pane *= smoothstep(1.9, 1.3, l0); if (fi == 9 || fi == 8) { gloss = max(gloss, fi == 9 ? 0.55 : 0.8); }
      if (fi == 9) {                                                                 // One Charter Place: black glass between steel piers, a belt of steel every twelve floors, no two sheets of glass alike. As it goes, sheets fall out of it, and where it breaks it glows
        lean9 = uTimber.z; float hy9 = vMid.z + vWall.y - 101.0, brk9 = smoothstep(0.05, 0.60, lean9), farP = smoothstep(0.25, 0.50, wm), steel = max(1.0 - cover1(fract(c.x / 4.0), 0.05, 0.95, w.x * 0.25), 1.0 - cover1(fract(c.y / 12.0), 0.075, 1.0, w.y / 12.0)); vec2 g9 = floor(c / vec2(4.0, 3.0)), h9 = floor(c * vec2(0.5, 1.0));
        float loose = brk9 * (0.07 + 0.50 * exp(-max(hy9, 0.0) / 120.0)); hole9 = mix(step(H1(h9 + cs + 31.0), loose), step(H1(g9 + cs + 53.0), loose), farP) * (1.0 - steel); shine = mix(0.52, 1.50, H1(vec2(g9.y * 1.7, 5.0))) * (0.82 + 0.36 * H1(g9 + cs + 3.0)) * mix(0.72 + 0.56 * H1(floor(c) + cs), 1.0, farP);
        alb = mix(alb, vec3(0.050, 0.052, 0.057) * (0.65 + 0.7 * wash), steel); alb = mix(alb, vec3(0.008), hole9); gloss *= (1.0 - steel) * (1.0 - 0.92 * hole9); f0 = mix(0.22, 0.46, brk9);
        if (lean9 > 0.004) { float n9 = textureLod(uNoise, vWall / vec2(47.0, 31.0) + 0.3, 0.0).r, m9 = textureLod(uNoise, vWall / vec2(95.0, 170.0) + 0.7, 0.0).g, seam = smoothstep(0.0, 0.05, lean9) * smoothstep(1.0, 0.1, abs(hy9 + (n9 - 0.5) * 40.0) / (2.5 + 12.0 * brk9)), vein = brk9 * smoothstep(0.030, 0.0, abs(m9 - 0.5)) * exp(-max(hy9, 0.0) / (12.0 + 34.0 * brk9)); glowing += vec3(1.0, 0.34, 0.06) * (seam * (3.0 + 5.0 * n9) + vein * 2.6 + hole9 * exp(-max(hy9, 0.0) / 70.0) * step(0.70, H1(h9 + 7.0)) * (0.25 + 0.25 * sin(uTime * 13.0 + 40.0 * H1(h9)))); }
      }
    } else {
      alb = fi == 12 ? mix(vec3(0.66, 0.645, 0.61) * vTint * (0.80 + 0.32 * wash), vec3(0.045, 0.055, 0.065), pane) : pic * vTint * (0.86 + 0.28 * wash); if (fi != 12) pane *= 1.0 - smoothstep(0.10, 0.34, lum); gloss = pane * 0.8; f0 = 0.07;
      if (fi != 12) alb *= mix(vec3(1.0), 1.0 / max(vTint, 0.3), pane * 0.7);
    }
    alb *= 1.0 - 0.35 * smoothstep(22.0, 0.0, vWall.y) * step(vMid.z, 14.0) * (1.0 - 0.5 * pane);      // (the street's dirt)
    // ---- behind the glass. How many burn: whole floors do, whole floors do not, more low down than high up
    vec2 room = glassy ? vec2(floor(col / 3.0), row) : vec2(col, row); float dr = H1(room + cs * 1.7), fl = H1(vec2(row, cs + 9.0)), high = vWall.y / vMid.w, share = (glassy ? 0.24 : 0.22) * mix(0.45, 1.0, night) * uAwake * mix(1.35, 0.65, high) * (0.35 + 1.3 * H1(vec2(cs, 5.0))); share = glassy ? (fl < 0.09 * uAwake * night ? 0.90 : fl > 0.62 ? share * 0.15 : share) : share;
    float farK = smoothstep(0.22, 0.50, max(w.x * (glassy ? 0.5 : 1.0), w.y)), on1 = step(dr, share), deal = (glassy ? 0.21 : 0.20) * mix(0.45, 1.0, night) * uAwake * mix(1.35, 0.65, high) * (0.35 + 1.3 * H1(vec2(cs, 5.0)));
    // (small in the picture: points of light all the same, each for a handful of windows, the handful larger the farther off; from one size to the next they melt over, so that nothing flickers as he comes)
    if (farK > 0.0 && night > 0.001) { float lv = max(log2(max(w.x, w.y) * 1.25), 0.0), l0 = floor(lv), k0 = exp2(l0); vec2 g0 = floor(c / k0), g1 = floor(c / (k0 * 2.0)); float p0 = step(H1(g0 + cs * 1.3 + l0 * 17.0), deal), p1 = step(H1(g1 + cs * 1.3 + l0 * 17.0 + 17.0), deal), pt = mix(p0, p1, smoothstep(0.25, 0.75, lv - l0)); on1 = mix(on1, pt * 1.5 + deal * 0.12, farK); dr = mix(dr, H1(g0 + cs), step(0.5, farK)); }
    float wave = lit0 >= 0.999 ? 1.0 : step(0.001, lit0) * step(H1(vec2(row, cs + 1.0)) * 0.55 + 0.42 * (1.0 - high), lit0);      // (its quarter goes dark: floor by floor, the top ones first)
    if (pane > 0.01 && night > 0.001 && on1 * wave > 0.001) {
      vec3 lamp = lampOf(fract(dr * 91.7 + (glassy ? 0.42 : 0.0))); float bright = 0.22 + 1.5 * fract(dr * 37.3) * fract(dr * 37.3), inside = 0.30 + 0.62 * g.y; if (glassy) inside *= 0.55 + 0.45 * shine; if (farK > 0.0) { lamp = mix(lamp, vec3(1.0, 0.68, 0.36), farK * 0.6); bright = mix(bright, 1.15, farK); }
      if (wm < 0.085) {                                                                // a room: its walls, its ceiling with a lamp, its back; blinds let down some way
        vec3 T = vec3(-N.z, 0.0, N.x); if (dot(cross(T, vec3(0.0, 1.0, 0.0)), N) < 0.0) T = -T; float rw = vGrid.x * (glassy ? 3.0 : 1.0), rh = vGrid.y; vec3 d = vec3(dot(rd, T), rd.y, max(-dot(rd, N), 0.02)); vec2 o = vec2((glassy ? c.x - room.x * 3.0 : g.x) * vGrid.x, g.y * rh); vec3 t3 = vec3(((d.x > 0.0 ? rw : 0.0) - o.x) / (abs(d.x) < 1e-4 ? 1e-4 : d.x), ((d.y > 0.0 ? rh : 0.0) - o.y) / (abs(d.y) < 1e-4 ? 1e-4 : d.y), 5.5 / d.z); float t = min(t3.x, min(t3.y, t3.z)); vec3 h = vec3(o, 0.0) + d * t;
        float deep = exp(-h.z * 0.11), r1 = fract(dr * 13.1); inside = t == t3.y ? (d.y > 0.0 ? 0.55 + 1.9 * step(abs(fract(h.x / 2.4) - 0.5), 0.16) * step(abs(fract(h.z / 2.6) - 0.5), 0.38) : 0.22) : t == t3.z ? 0.62 + 0.25 * step(0.5, H1(floor(h.xy * vec2(0.9, 1.4)) + dr * 50.0)) - 0.35 * step(h.y, 1.0) : 0.48; inside *= deep; float blind = step(rh * (0.95 - 0.55 * r1 * step(0.55, fract(dr * 57.0))), o.y); inside = mix(inside, 0.50 + 0.10 * step(0.5, fract(o.y * 7.0)), blind * 0.8); inside = mix(inside, 0.30 + 0.62 * g.y, smoothstep(0.045, 0.085, wm));
      }
      glowing += lamp * (pane * on1 * wave * bright * inside * (glassy ? 0.75 : 1.0) * (fi == 9 ? 0.0 : 1.0));
    }
    if (fi == 9) { float wide9 = vGrid.x * vGrid.z, e9 = N.z > 0.5 ? wide9 - vWall.x : N.x > 0.5 ? vWall.x : 99.0, px9 = max(fwidth(vWall.x), 0.02); glowing += vec3(1.0, 0.045, 0.02) * (3.0 * clamp((1.1 - e9) / px9 + 0.5, 0.0, 1.0) * min(1.0, 2.2 / px9)); }      // (the Charter's: black, no lamp in it, one thin red line up one corner, all the way)
    if (door > 0.0 && fi != 6 && fi != 12) {                                          // ---- the street floor: shops and a lobby
      float s1 = floor(vWall.x / 9.0), k1 = H1(vec2(s1, cs + 21.0)), x1 = fract(vWall.x / 9.0), p1 = step(0.06, x1) * step(x1, 0.94) * step(vWall.y, 4.7); vec3 sign1 = k1 < 0.25 ? vec3(1.0, 0.25, 0.30) : k1 < 0.5 ? vec3(0.25, 0.85, 1.0) : k1 < 0.75 ? vec3(1.0, 0.72, 0.30) : vec3(0.55, 1.0, 0.65); alb = mix(alb, mix(vec3(0.06), vec3(0.05, 0.055, 0.06), p1), door); gloss = mix(gloss, p1 * 0.7, door); glowing = mix(glowing, wave * mix(sign1 * 0.9 * step(4.9, vWall.y) * step(0.5, fract(k1 * 17.0)), mix(vec3(1.0, 0.62, 0.30), vec3(1.0, 0.86, 0.66), fract(k1 * 7.0)) * (0.10 + 0.50 * k1 * k1) * (0.45 + 0.75 * smoothstep(0.0, 4.2, vWall.y)) * (0.55 + 0.45 * step(0.10, fract(x1 * 4.0))), p1), door);
    }
    if (kind > 2.5 && kind < 3.5) { float h1 = fract(seed * 5.3); glowing += (front > 9.5 && front < 10.5 || h1 < 0.2 ? vec3(0.80, 0.92, 1.0) : h1 < 0.62 ? vec3(1.0, 0.68, 0.34) : h1 < 0.76 ? vec3(0.30, 0.62, 1.0) : h1 < 0.88 ? vec3(1.0, 0.30, 0.46) : vec3(0.40, 1.0, 0.72)) * lit0 * (0.10 + 0.34 * smoothstep(0.0, vMid.w, vWall.y)); }
    // ---- what the glass mirrors: sky and sun, and over the way the other towers with their own windows. No two panes hang quite alike
    if (gloss > 0.02) {
      float near1 = 1.0 - smoothstep(0.12, 0.60, wm); vec2 id = floor(c * vec2(glassy && fi != 8 ? 2.0 : 1.0, 1.0)), odd9 = H2(id + cs) - 0.5, tilt = odd9 * (fract(odd9.x * 91.0) < 0.035 ? 0.075 : fi == 8 ? 0.006 : 0.010) * near1 + (0.0035 + (fi == 9 ? 0.05 * smoothstep(0.05, 0.6, lean9) : 0.0)) * vec2(sin(vWall.y * 0.11 + seed * 40.0), sin(vWall.x * 0.13 + vWall.y * 0.05)) * (1.0 - 0.6 * smoothstep(0.3, 1.2, wm)); vec3 T = vec3(-N.z, 0.0, N.x), n1 = normalize(N + T * tilt.x + vec3(0.0, tilt.y, 0.0)), r = reflect(rd, n1); float flat1 = max(length(r.xz), 0.05), fres = f0 + (1.0 - f0) * pow(1.0 - clamp(-dot(rd, n1), 0.0, 1.0), 5.0);
      vec3 sky = skyLow(r.xz, asin(clamp(r.y, 0.015, 1.0))); float over = 165.0 + 60.0 * seed, t = over / flat1, hy = vP.y + r.y * t; vec2 q9 = vP.xz + r.xz * t; float a9 = dot(q9, abs(N.x) > 0.7 ? vec2(0.0, 1.0) : vec2(1.0, 0.0)), t9 = floor(a9 / 74.0), h9 = H1(vec2(t9, floor(N.x * 2.0 + N.z * 5.0))), roof9 = (0.55 + 0.75 * h9) * clamp(vMid.w + vMid.z, 40.0, 340.0), gap9 = smoothstep(0.0, 0.10, abs(fract(a9 / 74.0) - 0.04)), aa9 = max(dist * 0.004, 2.0), there9 = clamp((roof9 - hy) / aa9 + 0.5, 0.0, 1.0) * mix(0.88, 1.0, gap9);
      vec3 ambG = mix(uAmbSky, vec3(dot(uAmbSky, vec3(0.25, 0.60, 0.15))), 0.5) * uAmbK, wall9 = mix(vec3(0.10, 0.12, 0.14), vec3(0.30, 0.27, 0.23), step(0.55, fract(h9 * 7.0))) * (ambG * 1.2 + mix(uSunLow, uSunHigh, 0.3) * uSunK * 0.10 * max(uSunDir.y, 0.0) * step(0.4, fract(h9 * 5.0))) * mix(0.78, 1.0 - 0.52 * step(0.30, fract(a9 / 3.7)) * step(0.34, fract(hy / 3.9)), near1 * smoothstep(900.0, 250.0, dist));
      if (night > 0.01) { vec2 w9 = floor(vec2(a9 / 3.4, hy / 4.0)); wall9 = wall9 * 0.25 + vec3(1.0, 0.66, 0.34) * uLamps * 0.009 * lit0 * uAwake * (0.35 + 1.3 * H1(vec2(t9, w9.y))) + vec3(1.0, 0.52, 0.20) * uLamps * 0.022 * lit0 * exp(-max(hy - 10.0, 0.0) / 16.0); }
      if (fi == 9) { there9 *= 1.0 - smoothstep(0.03, 0.30, lean9); sky *= 0.45 + 1.10 * textureLod(uNoise, r.xz / max(r.y + 0.35, 0.12) * 0.35 + 0.2, 1.0).r; sky *= mix(1.0, 0.34, smoothstep(0.02, -0.12, r.y)); }
      vec3 env = mix(sky, wall9, there9); float sun9 = max(dot(r, uSunDir), 0.0);
      // (and his own aircraft, going by in it)
      if (dist < 420.0) { vec3 m9 = uJet - vP; float t2 = dot(m9, r); if (t2 > 0.0 && t2 < 420.0) { vec3 o9 = r * t2 - m9; float al = dot(o9, uJetF), si = abs(dot(o9, uJetR)), up9 = abs(dot(o9, cross(uJetF, uJetR))), e9 = 0.35 + 0.006 * t2; float body = smoothstep(1.3 + e9, 1.3 - e9, length(vec2(si, up9 * 0.9))) * step(abs(al), 9.0), wing = smoothstep(e9, -e9, si - clamp((4.5 - al) * 0.62, 0.0, 6.2)) * smoothstep(0.6 + e9, 0.6 - e9, up9) * step(-7.5, al), fin = smoothstep(e9, -e9, abs(up9 - 1.6) - 1.5) * smoothstep(1.7 + e9, 1.7 - e9, si) * step(al, -4.5) * step(-9.0, al); env = mix(env, vec3(0.40, 0.41, 0.43) * (ambG * 1.5 + uSunLow * uSunK * 0.16 * max(uSunDir.y, 0.1)), max(body, max(wing, fin)) * 0.95); vec2 b9 = vec2(al + 11.5, length(vec2(si, up9))); env += vec3(1.0, 0.62, 0.42) * uJetFire * 5.0 * exp(-b9.x * b9.x * 0.07 - b9.y * b9.y * 0.6); } }
      refl = env * shine; refl += mix(uSunLow, uSunHigh, 0.3) * uSunK * sh.x * vAir.y * (pow(sun9, 900.0) * 9.0 + pow(sun9, 90.0) * 0.35) * smoothstep(-0.01, 0.03, uSunDir.y) * (1.0 - there9);
      if (fi == 9) refl *= vec3(0.76, 0.84, 0.92); else if (glassy) refl *= mix(vec3(1.0), vTint * 1.1, 0.75); rough = gloss * fres; }
  }
  // ---- the light: sun past the other towers and the clouds, sky, what the ground gives back; the street's lamps from below after dark
  vec3 sunE = mix(uSunLow, uSunHigh, clamp(vP.y / 1400.0, 0.0, 1.0)) * uSunK; float up = max(N.y, 0.0), low = uDayK.w; if (low > 0.0) sunE = mix(sunE, dot(sunE, vec3(0.30, 0.60, 0.10)) * vec3(1.32, 0.96, 0.64), 0.42 * low);
  float sun = sh.x * vAir.y, open = mix(0.5, 1.0, sh.y); if (uBigAt.w > 0.0) { vec2 b1 = bigShade(vP + vec3(32768.0, 0.0, 32768.0), uSunDir); sun *= b1.x; open *= b1.y; }
  vec3 facing = vFacing, amb = (uAmbSky * (0.78 + 1.82 * up) + facing * ((0.52 + 0.676 * low) * (1.0 - up)) + vec3(0.8, 0.95, 1.15) * (uFill * (0.45 + 0.55 * up))) * (uAmbK * open); amb = dayShade(amb, sunE, up, open, vAir.y);
  vec3 col = alb * (sunE * max(dot(N, uSunDir), 0.0) * sun * 0.3183 + amb); if (uMoAc.x + uMoBc.x > 0.0) col += alb * momentLand(vP + vec3(32768.0, 0.0, 32768.0), N) * 0.3183;
  if (night > 0.001) { col *= 1.0 - mix(0.86, 0.95, up) * smoothstep(2.0, 5.5, uLamps); col += alb * vec3(1.0, 0.60, 0.28) * (uLamps * 0.050 * lit0 * exp(-max(vP.y - vMid.z, 0.0) / 9.0) * (1.0 - 0.7 * up)); }
  col = mix(col, refl, clamp(rough, 0.0, 1.0)); col += glowing * (fi == 9 ? max(uLamps, 1.4) * 0.5 : uLamps * 0.34 * (1.0 - 0.6 * rough));
  vec3 air = vHaze; col = mix(air, col, airLeft(vAir.x * dist, thinAir(dist, cameraPosition.y)));
  gl_FragColor = vec4(col, 1.0);
}`;
// the red lamps on the roofs (aHow: 0 steady, 1 on a mast: slow, 2 the Spire's, 3 the Charter's)
export const LAMP_VERT = /* glsl */`
precision highp float; precision highp int; attribute float aHow; uniform vec3 uEye; uniform vec2 uVeilRes; uniform float uTime, uLamps, uHazeB; varying vec3 vCol;
${AIR_GLSL}${LIT_GLSL}
void main() {
  vec3 from = vec3(position.x - uEye.x, position.y - cameraPosition.y, position.z - uEye.z); float dist = length(from), lit = cityLit(position.xz) * min(uLamps, 5.0) * 0.2, on = aHow > 0.5 && aHow < 2.5 ? 0.12 + 0.88 * smoothstep(0.35, 0.8, sin(uTime * 3.4)) : 1.0; vCol = vec3(1.0, 0.075, 0.03) * lit * on * airLeft(uHazeB * dist * airShare(cameraPosition.y, position.y), dist).r * clamp(1500.0 / dist, 0.22, 1.0) * 2.2;
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * from * 0.996, 1.0); if (lit < 0.004) gl_Position = vec4(0.0, 0.0, 2.0, 1.0); gl_PointSize = clamp((aHow > 1.5 ? 9.0 : 5.0) * projectionMatrix[1][1] * uVeilRes.y * 0.5 / dist, uVeilRes.y / 210.0, uVeilRes.y / 26.0);
}`;
export const LAMP_FRAG = /* glsl */`
precision highp float; varying vec3 vCol; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; float a = 1.0 - r; gl_FragColor = vec4(vCol * (a * a * 0.6 + smoothstep(0.42, 0.2, r) * 1.6), 1.0); }`;
export const SHADERS = [['houses', VERT, FRAG], ['roof lamps', LAMP_VERT, LAMP_FRAG]];
