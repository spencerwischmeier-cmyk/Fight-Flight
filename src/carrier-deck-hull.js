// The Morrow's own steel seen from close by (round 14): the sides under the deck, the flare of the bow and the island, drawn over FOES'
// hull (src/carrier-shape.js: his corners, his colours) while the close deck is on show; from further off his own paint does it, and
// this one goes over into it. All of it is sums and the game's noise sheet: welded plates that dish between their frames, paint in
// patches, rust that has run, salt, a wet band at the water, draught marks; on the island doors, portholes, pipes, louvres.
import { DECK, MAST_GLSL, portAt, starAt } from './carrier-shape.js';
import { PARS } from './carrier-deck-look.js';

const f = x => Number(x).toFixed(3);
// the outline of the deck as a sum: x of its edge at z (it throws its shadow down the sides)
const Z = [-150, -146.5, -140, -104, -66, -59.5, -40, -8, 44, 62, 84, 116, 140, 150], outline = at => Z.slice(1).reduceRight((rest, z, i) => `z < ${f(z)} ? mix(${f(at(Z[i]))}, ${f(at(z - 0.001))}, (z - ${f(Z[i])}) / ${f(z - Z[i])}) : ${rest}`, f(at(150)));

export const HULL_VERT = /* glsl */`
attribute vec3 color; attribute vec2 aTag; varying vec3 vShip, vW, vN, vCol; varying float vGlow; ${MAST_GLSL}
void main() { vShip = position; vN = normal; vCol = color; vGlow = aTag.y; vec4 w = modelMatrix * vec4(mastDown(position), 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;

export const HULL_FRAG = /* glsl */`${PARS}
uniform mat3 uTurn; varying vec3 vN, vCol; varying float vGlow;
float portX(float z) { return ${outline(portAt)}; }
float starX(float z) { return ${outline(starAt)}; }
float h1(float x) { return fract(sin(x * 12.9898) * 43758.547); }
float h2(vec2 x) { return fract(sin(dot(x, vec2(12.9898, 78.233))) * 43758.547); }
// a figure of seven strokes, u from its lower left corner
float digit(vec2 u, int d) {
  if (u.x < 0.0 || u.x > 1.0 || u.y < 0.0 || u.y > 1.0) return 0.0;
  int m = d == 0 ? 63 : d == 1 ? 6 : d == 2 ? 91 : d == 3 ? 79 : d == 4 ? 102 : d == 5 ? 109 : d == 6 ? 125 : d == 7 ? 7 : d == 8 ? 127 : 111;
  float w = 0.17, h = 0.11, r = 0.0; bool up = u.y > 0.5;
  if (u.y > 1.0 - h && (m & 1) > 0) r = 1.0; if (u.y < h && (m & 8) > 0) r = 1.0; if (abs(u.y - 0.5) < h * 0.5 && (m & 64) > 0) r = 1.0;
  if (u.x > 1.0 - w && (up ? (m & 2) : (m & 4)) > 0) r = 1.0; if (u.x < w && (up ? (m & 32) : (m & 16)) > 0) r = 1.0; return r;
}
// An opening in her side with a room behind it: q where on the wall one looks at, B the opening (its two corners), d the way one looks (along the wall,
// up, into her), deep the room. Gives what is seen in there: the far wall with its pipes and frames, the floor the day falls on, the dark overhead
vec4 room(vec2 q, vec4 B, vec3 d, float deep, float pw) {
  vec2 in_ = min(q - B.xy, B.zw - q); float on = clamp(min(in_.x, in_.y) / pw + 0.5, 0.0, 1.0); if (on <= 0.0) return vec4(0.0);
  float tu = (d.x > 0.0 ? B.z - q.x : B.x - q.x) / (abs(d.x) < 1e-3 ? 1e-3 : d.x), tv = (d.y > 0.0 ? B.w - q.y : B.y - q.y) / (abs(d.y) < 1e-3 ? 1e-3 : d.y), tb = deep / max(d.z, 1e-3), t = min(tb, min(abs(tu), abs(tv))), into = t * d.z; vec2 h = q + d.xy * t;
  float day = 1.0 / (1.0 + 0.22 * into * into), c; vec4 a = texture2D(uNoise, vec2(h.x * 0.31 + into * 0.2, h.y * 0.27 + into * 0.31));
  if (t >= tb - 1e-3) c = (0.10 + 0.12 * a.g) * (1.0 - 0.55 * step(abs(fract(h.x / 1.9) - 0.5), 0.05)) * (1.0 + 0.8 * step(abs(fract(h.y / 0.9 + 0.2) - 0.5), 0.045)) * (h1(floor(h.x / 1.9)) > 0.7 ? 0.45 : 1.0);
  else if (abs(tv) < abs(tu)) c = d.y < 0.0 ? 0.13 + 0.10 * a.r : 0.05 * (1.0 + step(abs(fract(into / 0.8) - 0.5), 0.12)); else c = 0.10 + 0.05 * a.b;
  return vec4(c * day, into, d.y < 0.0 && t < tb && abs(tv) < abs(tu) ? 1.0 : 0.0, on);
}
void main() {
  if (vW.y < 0.0) discard;
  vec3 toEye = cameraPosition - vW; float dist = length(toEye); vec3 V = toEye / dist, n = normalize(vN), p = vShip, c = vCol; if (!gl_FrontFacing) n = -n;
  float isle = step(18.95, p.y) * step(17.5, p.x), below = 1.0 - step(17.35, p.y), level = step(0.8, abs(n.y));
  // where on its plate: along the ship and up; across on what lies flat, out along the flare under the deck
  bool flat_ = abs(n.y) > (below > 0.5 ? 0.985 : 0.8); bool along = below > 0.5 ? p.z < 149.9 : abs(n.x) >= abs(n.z) * 0.6 || abs(n.y) > 0.8;          // (the bow turns from her side to her front: one way of measuring over all of it, or a seam shows where it changes)
  vec2 q = flat_ ? (below > 0.5 ? vec2(p.z, abs(p.x)) : p.xz) : along ? vec2(p.z + 0.7 * below * abs(p.x) * smoothstep(-108.0, -138.0, p.z), p.y + 0.8 * below * (abs(p.x) - 19.0) * smoothstep(-150.0, -96.0, p.z)) : p.xy; float pw = max(fwidth(q.x), fwidth(q.y)) + 1e-4;
  vec3 T = flat_ ? (below > 0.5 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0)) : along ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0), B = flat_ ? (below > 0.5 ? vec3(sign(p.x), 0.0, 0.0) : vec3(0.0, 0.0, 1.0)) : normalize(vec3(0.0, 1.0, 0.0) - n * n.y);
  #define SOFT(d, w) (1.0 - smoothstep((w), (w) + pw, (d)))
  vec4 a = texture2D(uNoise, q / 6.7), b = texture2D(uNoise, vec2(q.x * 0.27, q.y * 0.021)), big = texture2D(uNoise, q / vec2(71.0, 43.0));
  // ---- plates: rows along her, each begun somewhere else; welds stand proud, and the steel has sunk in between its frames
  vec2 size = isle > 0.5 ? vec2(4.3, 1.65) : vec2(9.2, 2.45); float row = floor(q.y / size.y); vec2 cell = vec2(q.x / size.x + h1(row + isle * 31.0), q.y / size.y), fc = fract(cell), e = min(fc, 1.0 - fc) * size; float one = h2(floor(cell)), show = clamp(1.35 - pw * 3.2, 0.0, 1.0);
  float weld = max(SOFT(e.x, 0.018), SOFT(e.y, 0.018)) * show; vec2 fr = isle > 0.5 ? vec2(1.08, 0.82) : vec2(2.4, 0.82), id = floor(q / fr);
  vec2 dish = sin(6.28318 * q / fr) * vec2(0.020, 0.030) * (0.25 + 1.3 * h2(id)) * clamp(1.5 - pw * 3.6, 0.0, 1.0) + (a.rg - 0.5) * 0.05 * show + (big.rg - 0.5) * 0.05; if (level > 0.5 && below < 0.5) dish *= 0.4;
  // ---- paint: no two plates one grey, rolled over in patches, thin where weather gets at it; dirt that the rain has drawn down
  c *= mix(1.0, (0.90 + 0.18 * one), show) * (0.72 + 0.52 * big.g) * (0.86 + 0.28 * a.r) * (below > 0.5 ? 0.78 : 0.88);
  { vec2 k = q / vec2(3.4, 1.9) + vec2(h1(floor(q.y / 1.9)) * 3.0, 0.0); float r = h2(floor(k) + 7.0); vec2 g = abs(fract(k) - 0.5) + (a.gb - 0.5) * 0.16; float on = 1.0 - smoothstep(0.36, 0.40 + pw, max(g.x, g.y)); c *= 1.0 + on * show * (r > 0.90 ? 0.12 : r < 0.09 ? -0.14 : 0.0); }
  float wall = (1.0 - level) * (1.0 - 0.55 * below * smoothstep(-118.0, -146.0, p.z)); c *= 1.0 - 0.40 * wall * smoothstep(0.48, 0.74, b.g) - 0.22 * wall * smoothstep(0.55, 0.8, b.r) ; c *= 1.0 - 0.34 * weld * (0.5 + 0.5 * a.g);
  vec3 rust = mix(vec3(0.17, 0.062, 0.022), vec3(0.075, 0.032, 0.018), a.b); float rusty = 0.55 * weld * smoothstep(0.55, 0.72, a.b);
  // what has run out of a scupper or off a bracket, and the mouth it came from
  float mouth = 0.0;
  if (level < 0.5 && vGlow < 0.05 && pw < 0.6) for (int i = 0; i < 2; i++) {
    float w = i == 0 ? 3.9 : 6.3, k = q.x / w + float(i) * 0.37, col = floor(k), r = h1(col + float(i) * 17.0 + isle * 53.0 + step(0.0, p.x) * 91.0); if (r < 0.38) continue;
    float y0 = isle > 0.5 ? (r > 0.7 ? 25.3 : 30.3) - 2.6 * h1(col * 3.1) : (r > 0.72 ? 15.4 : 11.2) - 5.0 * h1(col * 3.1), x = (fract(k) - 0.25 - 0.5 * h1(col * 7.7)) * w + 0.05 * sin(q.y * 2.1 + col), down = y0 - p.y, len = 1.2 + 5.0 * h1(col * 5.3), wide = 0.05 + 0.035 * max(down, 0.0);
    rusty = max(rusty, step(0.0, down) * exp(-down / len) * exp(-x * x / (wide * wide)) * (0.55 + 0.6 * a.g) * (i == 0 ? 0.85 : 0.6)); mouth = max(mouth, SOFT(length(vec2(x, down)), 0.09) * show);
  }
  float rough = 0.56, glass = 0.0, glow = 0.0; vec3 lampCol = vec3(1.0, 0.66, 0.34);
  // ---- under the deck: draught marks, salt, a wet band, the black and the red at the water
  if (below > 0.5) {
    float side = step(abs(n.y), 0.8), mark = p.z < 0.0 ? -138.5 : 124.0, ends = abs(p.z - mark);
    if (side > 0.5 && ends < 0.8 && p.y > 2.75 && p.y < 11.0 && abs(n.x) > 0.35) { float s = p.x > 0.0 ? -1.0 : 1.0, y = p.y / 0.9, k = floor(y); vec2 u = vec2(((p.z - mark) * s + 0.42) / 0.36, fract(y) / 0.56); int v = int(k) + 8; c = mix(c, vec3(0.62, 0.62, 0.58) * (0.8 + 0.3 * a.r), max(digit(u, v / 10), digit(u - vec2(1.25, 0.0), v - 10 * (v / 10))) * clamp(1.5 - pw * 7.0, 0.0, 1.0)); }
    float high = 3.0 + 1.5 * a.g + 2.6 * smoothstep(-90.0, -142.0, p.z), wet = side * (1.0 - smoothstep(high - 0.6, high + 0.5, p.y)), salt = side * smoothstep(high - 0.3, high + 0.9, p.y) * exp(-max(p.y - high, 0.0) / 2.2);
    c = mix(c, vec3(0.36, 0.38, 0.38), salt * 0.42 * smoothstep(0.35, 0.65, b.b * 0.5 + a.r * 0.5)); float line = p.y + 0.10 * (a.r - 0.5);
    c = mix(c, vec3(0.017, 0.018, 0.019) + 0.035 * smoothstep(0.55, 0.75, a.g), side * SOFT(line, 2.6)); c = mix(c, vec3(0.085, 0.020, 0.016), side * SOFT(line, 0.75)); c = mix(c, vec3(0.022, 0.034, 0.012), side * SOFT(p.y, 0.55 + 0.7 * a.b) * 0.8);
    c *= 1.0 - 0.42 * wet; rough = mix(rough, 0.16, wet); rusty = max(rusty, side * 0.5 * exp(-pow((p.y - 2.75) / 0.35, 2.0)) * smoothstep(0.5, 0.7, a.b)); rusty = max(rusty, 0.75 * exp(-pow((p.z + 131.2) / (0.45 + 0.10 * max(9.6 - p.y, 0.0)), 2.0)) * step(p.y, 10.0) * side * (0.4 + 0.8 * b.g));          // (the last: under the anchor)
  }
  // ---- on the island: each deck of it has its row of things. The light comes from above, so all that stands proud has a dark lower edge
  float put = 0.0, dark_ = 0.0;
  if (isle > 0.5 && level < 0.5 && vGlow < 0.05 && p.y < 43.0) {
    float floor_ = p.y < 25.5 ? 19.0 + 3.25 * step(22.25, p.y) : p.y < 30.6 ? 25.6 : p.y < 35.0 ? 30.6 : 35.0 + 2.9 * floor((p.y - 35.0) / 2.9), v = p.y - floor_, k = floor(q.x / 2.3), x = q.x - (k + 0.5) * 2.3, r = h2(vec2(k, floor_ + step(26.7, p.x) * 3.0)), seen = clamp(1.4 - pw * 7.0, 0.0, 1.0);
    #define BOX(X, Y, W, H) (max(abs(x - (X)) - (W), abs(v - (Y)) - (H)))
    #define PUT(d) (1.0 - smoothstep(0.0, pw * 1.2, (d)))
    if (floor_ > 19.5 && r > 0.72) {          // a door: rounded corners, a black gasket, its six dogs
      vec2 g = abs(vec2(x, v - 1.12)) - vec2(0.24, 0.70); float d = length(max(g, 0.0)) - 0.16 + min(max(g.x, g.y), 0.0); dark_ = max(dark_, PUT(abs(d) - 0.025) * 0.85 + 0.35 * PUT(BOX(0.0, 0.18, 0.5, 0.05))); c *= 1.0 + 0.12 * PUT(d); put = max(put, PUT(max(abs(abs(x) - 0.36) - 0.07, abs(fract(v / 0.55) - 0.5) * 0.55 - 0.03)) * step(0.3, v) * step(v, 1.95));
    } else if (r > 0.42 && floor_ > 19.5) {          // a porthole or two, brass and glass
      for (int i = 0; i < 2; i++) { float d = length(vec2(x + (i == 0 ? 0.5 : -0.5), v - 1.75)); glass = max(glass, PUT(d - 0.16)); put = max(put, PUT(abs(d - 0.20) - 0.035)); dark_ = max(dark_, 0.5 * PUT(abs(length(vec2(x + (i == 0 ? 0.5 : -0.5), v - 1.71)) - 0.24) - 0.03)); } glow = glass * step(0.62, h1(k * 1.7 + floor_));
    } else if (r > 0.22) { float d = BOX(0.1, 1.5, 0.62, 0.42); dark_ = max(dark_, PUT(d) * smoothstep(0.2, 0.75, abs(fract(v / 0.115) - 0.5) * 2.0) * 0.85); put = max(put, PUT(abs(d) - 0.035)); dark_ = max(dark_, 0.5 * PUT(BOX(0.1, 1.0, 0.66, 0.05))); }          // louvres in a frame
    else { put = max(put, PUT(BOX(-0.3, 1.35, 0.28, 0.36))); dark_ = max(dark_, 0.55 * PUT(BOX(-0.34, 0.93, 0.3, 0.06))); c *= 1.0 - 0.5 * PUT(BOX(-0.3, 1.35, 0.2, 0.02)); put = max(put, PUT(abs(x + 0.3) - 0.03) * step(1.7, v)); }          // a box and the pipe that feeds it
    // cables along under each ceiling, and pipes that climb at a few places from deck to deck
    { float d = abs(abs(v - 2.36) - 0.09); put = max(put, PUT(min(d, abs(v - 2.36)) - 0.022)); dark_ = max(dark_, 0.45 * PUT(abs(v - 2.19) - 0.05)); float m = q.x - 9.7 * floor(q.x / 9.7) - 2.1 - 5.0 * h1(floor(q.x / 9.7)), t = abs(abs(m) - 0.16); put = max(put, PUT(t - 0.05)); dark_ = max(dark_, 0.45 * PUT(abs(abs(m + 0.07) - 0.16) - 0.06)); put = max(put, PUT(max(abs(m) - 0.27, abs(fract(p.y / 1.3) - 0.5) * 1.3 - 0.035))); }
    put *= seen; dark_ *= seen * (1.0 - put); glass *= seen; glow *= seen; c *= (1.0 + 0.38 * put) * (1.0 - 0.72 * dark_); c = mix(c, c * 0.42, SOFT(p.y - 19.0, 0.26 + 0.05 * a.r));
  }
  // ---- the gallery's wall under the deck's edge: stiffeners, doors and louvres, a pipe along it, its lower edge in shadow; and under the overhang the knees that carry it
  if (below > 0.5 && abs(n.x) > 0.2 && p.y > 9.3 && p.z > -112.0 && p.z < 149.5 && pw < 0.5) {
    float over_ = clamp((p.x > 0.0 ? starX(p.z) - 24.2 : -portX(p.z) - 24.2) / 9.0, 0.0, 1.0) * smoothstep(-118.0, -88.0, p.z), foot = 17.1 - 0.25 - 2.9 * over_, v = p.y - foot, seen = clamp(1.5 - pw * 4.0, 0.0, 1.0);
    if (v > 0.0 && over_ > 0.5) {
      float k = floor(p.z / 3.7), x = p.z - (k + 0.5) * 3.7, r = h2(vec2(k, 5.0 + step(0.0, p.x))), hole = 0.0; vec2 g = r > 0.70 ? abs(vec2(x, v - 1.25)) - vec2(0.42, 0.95) : r > 0.34 ? abs(vec2(x, v - 1.7)) - vec2(0.85, 0.42) : vec2(9.0); hole = 1.0 - smoothstep(-pw * 0.5, pw * 0.5, max(g.x, g.y));
      c *= 1.0 - 0.80 * hole * clamp(2.2 - pw * 5.0, 0.0, 1.0) * (r > 0.70 ? 1.0 : 0.55 + 0.45 * smoothstep(0.2, 0.8, abs(fract(v / 0.17) - 0.5) * 2.0) * seen); c *= 1.0 - 0.30 * SOFT(abs(abs(x) - 1.85), 0.05) * seen; c *= 1.0 + (0.22 * SOFT(abs(v - 2.62), 0.07) - 0.35 * SOFT(abs(v - 2.45), 0.08)) * seen; c *= 1.0 - 0.45 * SOFT(v, 0.16);
    } else if (over_ > 0.15) { float x = abs(fract(p.z / 4.8) - 0.5) * 4.8; c *= 1.0 - over_ * (0.42 * SOFT(abs(x - 0.10), 0.09) + 0.30 * SOFT(-v, 0.35)); c *= 1.0 + 0.16 * over_ * SOFT(abs(x + 0.02), 0.06); }
  }
  if (below > 0.5 && vCol.r > 0.3 && vCol.b < 0.05) {          // her boats: orange lids gone chalky, white below, a rubbing strake between, small dark windows, a hatch
    float y = p.y - 9.9, k = p.z / 0.86, seen = clamp(1.4 - pw * 6.0, 0.0, 1.0); c = mix(c, vec3(0.42, 0.40, 0.37), 0.04 + 0.12 * a.g); c = mix(vec3(0.40, 0.40, 0.38) * (0.7 + 0.5 * a.r), c, smoothstep(-0.42 - pw, -0.42 + pw, y));
    c *= 1.0 - 0.85 * SOFT(abs(y + 0.06), 0.06); vec2 g = abs(vec2((fract(k) - 0.5) * 0.86, y - 0.40)) - vec2(0.20, 0.10); c = mix(c, vec3(0.02, 0.024, 0.028), (1.0 - smoothstep(0.0, pw, max(g.x, g.y))) * seen); c *= 1.0 - 0.3 * SOFT(abs(fract(k * 0.5) - 0.5) * 1.72, 0.02) * seen;
  }
  // ---- the openings: at the stern the engine shop's three and the mooring deck's two; along her sides where she takes on fuel and stores
  vec4 rm = vec4(0.0); if (below > 0.5 && level < 0.5) {
    vec3 way = -(V * uTurn); vec4 B = vec4(9e9); float deep = 4.0;
    bool bay = n.x > 0.8 && p.x > 21.5 && p.x < 21.95 && p.y > 9.3 && p.y < 16.5 && p.z > 63.0 && p.z < 83.0;          // (the hangar behind the lift that is down: its great door a third shut)
    if (bay) { B = vec4(69.5, 9.4, 82.0, 16.4); deep = 11.0; rm = room(p.zy, B, vec3(way.zy, dot(way, -n)), deep, pw); if (rm.w > 0.0) rm.x *= 1.5; else { c = vec3(0.16, 0.172, 0.18) * (0.75 + 0.4 * a.g) * (1.0 - 0.5 * SOFT(abs(fract(p.z / 1.4) - 0.5) * 1.4, 0.05)); } }
    else if (n.z > 0.8 && p.z > 149.0) { B = p.y > 9.0 ? vec4(floor((p.x + 4.5) / 9.0) * 9.0 - 3.4, 10.4, floor((p.x + 4.5) / 9.0) * 9.0 + 3.4, 15.6) : vec4(p.x > 0.0 ? 7.0 : -13.4, 4.9, p.x > 0.0 ? 13.4 : -7.0, 7.4); deep = p.y > 9.0 ? 7.0 : 3.2; if (abs(p.x) > 13.6) B = vec4(9e9); rm = room(p.xy, B, vec3(way.xy, dot(way, -n)), deep, pw); }
    else if (p.x < 0.0 && p.z > 125.0 && p.y > 9.3 && p.y < 15.0) { B = vec4(131.0, 9.6, 144.0, 14.4); deep = 8.0; if (p.z > B.x && p.z < B.z) rm = room(p.zy, B, vec3(way.zy, dot(way, -normalize(vec3(n.x, 0.0, n.z)))), deep, pw); }          // (the hangar seen through the port side's opening)
    else if (abs(n.x) > 0.5 && p.y < 9.2 && p.y > 4.0) { float s = step(0.0, p.x), k = p.z; B = s > 0.5 ? (k < -40.0 ? vec4(-66.0, 5.0, -55.0, 8.3) : k < 6.0 ? vec4(-22.0, 5.6, -14.0, 8.2) : k < 60.0 ? vec4(20.0, 5.0, 29.0, 8.3) : k < 92.0 ? vec4(70.0, 5.4, 75.0, 8.0) : vec4(98.0, 4.8, 112.0, 8.0)) : (k < -50.0 ? vec4(-82.0, 5.0, -73.0, 8.3) : k < -18.0 ? vec4(-40.0, 5.6, -34.0, 8.2) : k < 24.0 ? vec4(-6.0, 5.0, 8.0, 8.3) : k < 62.0 ? vec4(38.0, 5.4, 49.0, 8.2) : vec4(76.0, 4.8, 88.0, 8.0)); rm = room(p.zy, B, vec3(way.zy, dot(way, -n)), 3.6, pw); }
    if (rm.w > 0.0) { vec2 h = p.z > 149.0 ? p.xy : p.zy; float rail = max(1.0 - smoothstep(0.02, 0.02 + pw, abs(abs(h.y - B.y - 0.75) - 0.32)), 1.0 - smoothstep(0.025, 0.025 + pw, abs(fract(h.x / 1.6) - 0.5) * 1.6)) * step(h.y, B.y + 1.1) * clamp(1.4 - pw * 8.0, 0.0, 1.0) * (bay ? 0.0 : 1.0); rusty *= 1.0 - rm.w; c = mix(c, vec3(0.2), rm.w); rm.x = mix(rm.x, 0.16, rail); } }
  c = mix(c, vec3(0.006), mouth); c = mix(c, rust, clamp(rusty, 0.0, 0.88)); c = mix(c, vec3(0.012, 0.016, 0.018), glass);
  float lit = vGlow > 0.05 && !(p.x > 21.5 && p.x < 21.95 && below > 0.5) ? 1.0 : 0.0; if (lit > 0.5) c = isle > 0.5 ? vec3(0.02, 0.026, 0.028) : vCol * 0.16;
  // ---- the light: what the deck and the galleries stand in the way of, then sun, sky, and what the sea throws up at her
  vec3 s = uSunShip; float lets = 1.0, open = 1.0;
  if (below > 0.5) {
    float drop = max(17.1 - p.y, 0.0), over = max((p.x > 0.0 ? starX(p.z) - p.x : p.x - portX(p.z)) + 1.2, 0.0); open = mix(0.42, 1.0, (drop + 0.3) / (drop + 0.3 + 0.55 * over));
    if (s.y > 0.01) { float k = drop / s.y; vec2 g = p.xz + s.xz * k; float in_ = min(min(starX(g.y) + 1.25 - g.x, g.x - portX(g.y) + 1.25), 150.0 - abs(g.y)); lets = 1.0 - smoothstep(-0.05 - 0.03 * k, 0.05 + 0.03 * k, in_); }
  } else if (isle > 0.5) {
    open = mix(0.55, 1.0, clamp((p.y - 19.0) / 2.4, 0.0, 1.0)) * (1.0 - 0.10 * step(level, 0.5));
    if (level < 0.5 && s.y > 0.01) { float out_ = max(dot(s, n), 0.0) / s.y; for (int i = 0; i < 3; i++) { float g = (i == 0 ? 25.5 : i == 1 ? 30.5 : 35.7) - p.y, o = i == 0 ? 0.75 : i == 1 ? 1.15 : 0.8; if (g > 0.0) { lets *= mix(1.0, 0.0, (1.0 - smoothstep(o - 0.06, o + 0.06, g * out_))); open *= 1.0 - 0.45 * exp(-g / 0.55); } } }
  }
  vec3 N = normalize(uTurn * normalize(n - T * dish.x - B * (dish.y + 0.25 * weld * sign(fc.y - 0.5)))); float up = 0.5 + 0.5 * N.y, nv = max(dot(N, V), 0.03), f0 = 0.04; rough = mix(rough, min(rough, 0.28), uWet * 0.7); c *= 1.0 - 0.22 * uWet;
  if (glass + lit > 0.5) rough = 0.08;
  vec3 R = reflect(-V, N), amb = uAmb * mix(0.36, 1.0, up) + uSunE * 0.012 * (1.0 - up);
  if (below > 0.5) { float sea = max(-n.y, 0.0) + 0.25; amb += sea * (uAmb * 0.35 + uSunE * max(s.y, 0.0) * 0.012); if (s.y > 0.12 && pw < 0.5) { vec2 w = q * 0.07 + vec2(uTime * 0.035, p.y * 0.05); float net = texture2D(uNoise, w).g * texture2D(uNoise, w * 1.7 - vec2(uTime * 0.05, 0.3)).g; amb += sea * uSunE * s.y * 0.09 * smoothstep(0.14, 0.48, net) * exp(-p.y / 14.0); } }          // (light that dances on her side)
  vec3 col = c * (uSunE * max(dot(N, uSunDir), 0.0) * 0.3183 * lets + amb * open);
  float fr_ = slant(nv, rough, f0); vec3 sky = R.y > 0.0 ? skyLut(normalize(R + vec3(0.0, 0.2 * rough, 0.0))) : uAmb * 0.25; col += sky * fr_ * open * (1.0 - 0.55 * rough) * mix(0.75, 1.0, lets) + uSunE * lets * glint(N, V, max(rough, 0.09)) * 0.8;
  if (p.y > 18.6) col += c * lamplight(p, n);          // (the floodlights stand on the deck: nothing of theirs gets under it)
  // ---- lamps behind glass: warm ones; the bridge is kept dark to see out of, with the glow of its screens
  float L = uLights * uLights; col += glow * lampCol * 1.1 * L;
  if (lit > 0.5) { bool cold = vCol.b > vCol.r * 0.9; float in_ = isle > 0.5 ? 0.35 + 0.9 * h2(floor(vec2(q.x / 1.45, p.y / 2.0))) : 1.0; vec3 g = isle > 0.5 && cold ? vec3(0.20, 0.42, 0.34) * (0.25 + 0.5 * texture2D(uNoise, q * 0.45).g) : vCol * vGlow * (isle > 0.5 ? 0.6 : 1.0); col += g * in_ * (0.65 + 0.35 * fract(p.y)) * (isle > 0.5 ? L : uLights); }
  if (rm.w > 0.0) { vec3 in_ = rm.x * (uAmb * 0.75 + uSunE * (0.05 + 0.25 * rm.z * lets * max(dot(n, uSunDir), 0.0))) + rm.x * vec3(1.0, 0.62, 0.30) * (0.25 + 3.0 * L) * (0.4 + 0.6 * smoothstep(0.0, 3.0, rm.y)); col = mix(col, in_, rm.w); }          // (a yellow lamp burns in there day and night)
  gl_FragColor = vec4(hazed(col), 1.0);
}`;
