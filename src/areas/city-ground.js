// What lies on the ground of Halcyon (LAND, round 44): avenues with their lanes, trees, lamps and traffic, squares, small streets, yards, lawns, roofs of the suburbs, all painted by the land's own shader: no draw of its own. By night the streets are the light.
// Two pictures say what lies where (city-map.js); the great avenues, the squares and the Crescent are sums, sharp from any height. Plain numbers: runs in Node and in the threads that make the country.
import { lieOf } from './city-shape.js';
import { suburb, quarterAt, CRESCENT as C, BASE, LAKE } from './city-plan.js';
import { MAP, FAR } from './city-map.js';
import { LIT_GLSL } from '../city-light.js';
import { SHADE_GLSL } from './city-shade.js';
import { noise } from './desert-shape.js';
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, f = v => Number(v).toFixed(1);

// how much of each of its four grounds: grass, what people have built over, rock, woods
export function ground(x, z, h, slope, out) {
  const g = lieOf(x, z), wall = smooth(0.62, 1.0, slope); out[0] = out[1] = out[2] = out[3] = 0; const q = quarterAt(x, z); if (g.s > 0) { out[1] = g.wild > 0.5 ? 0 : 1; out[0] = 1 - out[1]; return; }
  let built = q >= 0 && q < 6 ? 1 : q === 7 ? suburb(x, z) : 0; if (x < -9000 && z > 5000) built = 1; if (g.park > 0.4) built = 1; if (q === 5) built = smooth(1.2, 0.8, slope);
  if (g.wild > 0.5) built *= smooth(-40, -120, g.s);
  const wood = (1 - built) * smooth(-0.12, 0.16, noise(x / 900, z / 900) + 0.5 * noise(x / 310, z / 310) + 0.35 * g.rock) * smooth(900, 620, h) * smooth(-30, -90, g.s);
  out[1] = built; out[3] = wood; out[0] = Math.max(0, 1 - built - wood);
  if (wall > 0 && built < 0.9) { for (let i = 0; i < 4; i++) out[i] *= 1 - wall; out[2] += wall; } if (g.rock > 0.2) { const r = smooth(760, 1150, h + 260 * noise(x / 700, z / 700)) * 0.7; for (let i = 0; i < 4; i++) out[i] *= 1 - r; out[2] += r; }
}

const PARS = LIT_GLSL + SHADE_GLSL + /* glsl */`
uniform highp sampler2D uCityMap; uniform sampler2D uCityFar, uRills; uniform float uCityWet;
float fine8 = 0.5, mid8 = 0.5; vec3 irr9 = vec3(0.0), glow9 = vec3(0.0);      // (lamplight that falls on the ground, light that is seen itself)
float dice9(ivec3 q) { uint h = uint(q.x) * 374761393u + uint(q.y) * 668265263u + uint(q.z) * 1274126177u; h = (h ^ (h >> 13u)) * 1274126177u; return float((h ^ (h >> 16u)) & 0xffffffu) / 16777216.0; }
float own9(int c, vec2 at, float size) { return textureGrad(uOwn, at / size, goX / size, goY / size)[c] - 0.5; }
float line9(float d, float half1) { float s = max(metres * 0.7, 0.04); return (1.0 - smoothstep(half1 - s, half1 + s, abs(d))) * min(1.0, half1 / (0.5 * metres + 0.01)); }
const vec3 SODIUM = vec3(1.0, 0.56, 0.20), COLD = vec3(0.78, 0.90, 1.0), HEAD = vec3(1.0, 0.93, 0.80), TAIL = vec3(1.0, 0.055, 0.03);
// cars in lanes that all go one way: i: which lane, l: metres from its middle, s: metres along the way they go, along: how far he looks that way (1: he sees their tails), many: how full it is, v: metres a second
void cars9(int i, float l, float s, float along, float many, float v, inout vec3 a, float night) {
  float d0 = dice9(ivec3(i, 7, 3)), gap = 15.0 + 7.0 * d0, u = s / gap - (uTime * v * (0.92 + 0.16 * d0)) / gap + d0 * 31.0, k = floor(u), at = (u - k - 0.5) * gap, there = step(dice9(ivec3(i, int(k), 11)), many), near = 1.0 - smoothstep(0.45, 1.5, metres);
  // (far off: a stream whose thick and thin places run with it)
  float w1 = s / 210.0 - uTime * v / 210.0 + d0 * 9.0, wave = 0.25 + 1.5 * textureLod(uNoise, vec2(w1, d0 + 0.13 * float(i)), 1.0).g, near2 = night > 0.0 ? 1.0 - smoothstep(2.4, 5.0, metres) : near, tails = smoothstep(-0.25, 0.25, along);
  if (near2 > 0.0) {
    at += (dice9(ivec3(i, int(k), 5)) - 0.5) * 5.0; float c1 = dice9(ivec3(i, int(k), 23)), soft = max(0.06, metres * 0.7), body = there * (1.0 - smoothstep(0.93 - soft, 0.93 + soft, abs(l))) * (1.0 - smoothstep(2.25 - soft, 2.25 + soft, abs(at)));
    vec3 paint = c1 < 0.24 ? vec3(0.52, 0.34, 0.03) : c1 < 0.46 ? vec3(0.42) : c1 < 0.70 ? vec3(0.018, 0.019, 0.022) : c1 < 0.82 ? vec3(0.16, 0.17, 0.18) : c1 < 0.90 ? vec3(0.22, 0.02, 0.015) : vec3(0.03, 0.06, 0.16);
    paint = mix(paint, vec3(0.02, 0.025, 0.03), 0.85 * (1.0 - smoothstep(0.35, 0.5, abs(abs(at - 0.1) - 1.05)))); a = mix(a, paint * mix(1.0, 0.45, min(night, 1.0)), body * near); a *= 1.0 - 0.55 * near * there * (1.0 - body) * (1.0 - smoothstep(0.9, 1.5, abs(l))) * (1.0 - smoothstep(2.2, 2.8, abs(at)));
    if (night > 0.0) { float f1 = at - 2.2, b1 = at + 2.2, px = 0.30 + 0.8 * metres, lamp = exp(-pow(abs(abs(l) - 0.6) / px, 2.0));
      irr9 += HEAD * (there * near * night * 2.6 * smoothstep(0.0, 2.0, f1) * exp(-f1 * f1 / 70.0) * exp(-l * l / (0.8 + 0.05 * f1 * f1)));
      glow9 += there * near2 * night * lamp * (HEAD * (2.6 * (1.0 - tails) * exp(-f1 * f1 / (px * px))) + TAIL * (1.3 * (0.25 + 0.75 * tails) * exp(-b1 * b1 / (px * px)))) * min(1.0, 0.75 / px); }
  }
  if (near < 1.0) { a = mix(a, a * 0.8 + 0.022, (1.0 - near) * 0.5 * many); if (night > 0.0) glow9 += (1.0 - near) * (1.0 - 0.6 * near2) * night * many * wave * mix(HEAD * 0.22, mix(TAIL, HEAD, 0.10) * 0.12, tails) * (1.0 - smoothstep(1.2, 2.4, abs(l))); }
}
// lamps in a row, every gap metres, at off metres from here across
float pool9(float s, float off, float gap, float wide) { float d = (fract(s / gap) - 0.5) * gap, near = 1.0 - smoothstep(gap * 0.18, gap * 0.5, metres), one = exp(-(d * d + off * off) / (wide * wide)), mean = 1.7725 * wide / gap * exp(-off * off / (wide * wide)); return mix(mean, one, near); }
// a row of street trees seen from above. off: metres from the row, s: metres along it, sun: the way to the sun in that frame (across, along). They cover, and throw their shade
void trees9(float off, float s, float gap, float R, vec2 sun, inout vec3 a, float night) {
  float k = floor(s / gap), far = smoothstep(0.8, 2.0, max(metres, 0.5 * max(length(goX), length(goY)))), id = fract(sin(k * 12.9898 + floor(off * 0.0)) * 43758.5); vec2 d = vec2(off + 1.2 * (id - 0.5), (s / gap - k - 0.5) * gap + 1.5 * (fract(id * 7.7) - 0.5)); float r1 = R * (0.8 + 0.4 * fract(id * 3.3)), leaf = metres < 0.7 ? own9(2, vec2(off, s), 9.0) : 0.0, low = clamp(1.0 / max(uSunDir.y, 0.25), 1.0, 3.0);
  vec2 e = d + sun * min(5.0 * low * length(uSunDir.xz), 9.0); a *= 1.0 - 0.55 * (1.0 - night) * smoothstep(0.02, 0.2, uSunDir.y) * mix(1.0 - smoothstep(r1 - 0.6, r1 + 0.6, length(e)), 0.35 * (1.0 - smoothstep(R, 2.0 * R, abs(off))), far);
  float in1 = 1.0 - smoothstep(r1 - 0.5 - metres, r1 + 0.5 + metres, length(d) + 1.8 * leaf), lit = 0.85 + 0.55 * dot(d, sun) / r1 + 0.9 * leaf; vec3 green = mix(vec3(0.026, 0.044, 0.012), vec3(0.046, 0.062, 0.017), fract(id * 5.1));
  a = mix(a, green * max(lit, 0.25), mix(in1, 0.62 * (1.0 - smoothstep(R * 0.8, R * 1.3, abs(off))), far));
}
// stands of trees on a lawn: size: metres one picture of crowns is across, many: where they stand (0 to 1)
void stand9(vec2 at, float size, float many, inout vec3 a, float night) {
  if (many <= 0.0) return; if (metres > 5.0) { a = mix(a, vec3(0.026, 0.040, 0.012), 0.8 * many); return; } vec2 x = goX / size, y = goY / size; float h0 = textureGrad(uOwn, at / size, x, y).b, h1 = textureGrad(uOwn, at / size + uSunAz * 0.085, x, y).b, lod = smoothstep(0.8, 3.0, metres);
  a *= 1.0 - 0.6 * many * (1.0 - night) * smoothstep(0.02, 0.2, uSunDir.y) * smoothstep(0.16, 0.34, h1); float in1 = smoothstep(0.10, 0.22, h0) * many; a = mix(a, mix(vec3(0.024, 0.040, 0.011), vec3(0.050, 0.066, 0.018), h0) * clamp(0.85 + 2.6 * (1.0 - 0.6 * lod) * (h0 - h1), 0.25, 1.7), in1);
}
// a formal garden: lawns with straight edges between walks, trees in rows round each, a round bed or a clipped square in the middle. at: metres in its own frame, room: metres to its edge
void garden9(vec2 at, float size, float room, inout vec3 a, float night) {
  vec2 u = at / size, c = floor(u), e = (0.5 - abs(u - c - 0.5)) * size; float in1 = min(min(e.x, e.y) - 3.2, room), o = dice9(ivec3(ivec2(c), 61)), px = max(0.15, 0.7 * metres); vec2 mid1 = (u - c - 0.5) * size, sun = uSunAz; vec3 lawn = vec3(0.035, 0.048, 0.018) * (0.85 + 0.3 * fine8) * (0.94 + 0.12 * step(0.5, fract((at.x + at.y) / 9.0)) * (1.0 - smoothstep(0.8, 2.5, metres)));
  float bed = smoothstep(-px, px, in1); a = mix(a, a * 1.18, 1.0 - smoothstep(0.35 + px, 0.6 + 2.0 * px, abs(in1))); a = mix(a, lawn, bed); if (o < 0.40) { float r = length(mid1); a = mix(a, vec3(0.16, 0.145, 0.12), bed * (1.0 - smoothstep(7.5 - px, 7.5 + px, r))); a = mix(a, o < 0.12 ? vec3(0.14, 0.035, 0.045) : o < 0.24 ? vec3(0.17, 0.12, 0.03) : vec3(0.030, 0.052, 0.018), bed * (1.0 - smoothstep(4.6 - px, 4.6 + px, r))); }
  if (room > 2.0) { if (metres < 4.0) { trees9(e.x - 7.6, at.y, size / floor(size / 9.5), 3.5, vec2(sun.x * sign(0.5 - (u.x - c.x)), sun.y), a, night); trees9(e.y - 7.6, at.x, size / floor(size / 9.5), 3.5, vec2(sun.y * sign(0.5 - (u.y - c.y)), sun.x), a, night); } else a = mix(a, vec3(0.030, 0.043, 0.013), 0.35 * bed); }
  irr9 += night * vec3(1.0, 0.82, 0.58) * (0.10 + 1.3 * exp(-dot(e, e) / 70.0)); glow9 += night * vec3(1.0, 0.82, 0.58) * 2.0 * exp(-dot(e, e) / pow(0.5 + 0.75 * metres, 2.0)) * min(1.0, 1.1 / (0.5 + 0.75 * metres)) * (1.0 - smoothstep(6.0, 14.0, metres));
}
// a wet street has its walls in it, upside down: rows of windows, the shops' light, a sign here and there. c, s, H: as below; r: the mirrored glance in that frame (across, up, along)
vec3 wet9(float c, float s, float H, vec3 r) {
  float d = (H - sign(r.x) * c) / max(abs(r.x), 0.05), y = d * r.y, z = s + d * r.z; if (d > 900.0) return vec3(0.0); int q = r.x > 0.0 ? 1 : 0; float far = 1.0 / (1.0 + d / 260.0), house = floor(z / 74.0), h1 = dice9(ivec3(int(house), q, 91)), top = 40.0 + 260.0 * h1; vec3 a = vec3(0.0);
  vec2 cell = floor(vec2(z / 7.0, y / 4.0)); float on = step(0.60 + 0.25 * h1, dice9(ivec3(ivec2(cell), 92 + q))), soft = smoothstep(500.0, 120.0, d); a = mix(vec3(0.30), vec3(on * 1.6), soft) * mix(vec3(1.0, 0.70, 0.38), vec3(0.70, 0.86, 1.0), step(0.6, fract(h1 * 7.0))) * 0.30 * smoothstep(top, top - 30.0, y);
  a += vec3(1.0, 0.76, 0.46) * 0.75 * exp(-y / 7.0) * step(0.25, dice9(ivec3(int(floor(z / 17.0)), q, 93))); float n = dice9(ivec3(int(floor(z / 31.0)), q, 94)); if (n > 0.62) { float w = abs(fract(z / 31.0) - 0.5) * 31.0, k = fract(n * 37.0); vec3 neon = k < 0.25 ? vec3(1.0, 0.06, 0.22) : k < 0.5 ? vec3(0.05, 0.65, 1.0) : k < 0.72 ? vec3(1.0, 0.16, 0.80) : k < 0.88 ? vec3(0.10, 1.0, 0.45) : vec3(1.0, 0.45, 0.05); a += neon * 2.0 * smoothstep(5.0, 2.0, w) * smoothstep(9.0, 13.0, y) * smoothstep(42.0, 30.0, y); }
  return a * far;
}
// the lamps themselves, points of light that stay points from far off
float dot9(float s, float off, float gap) { float d = (fract(s / gap) - 0.5) * gap, px = 0.45 + 0.75 * metres; return exp(-(d * d + off * off) / (px * px)) * min(1.0, 1.1 / px) * (1.0 - smoothstep(gap * 0.22, gap * 0.5, metres)); }
// an avenue. c: metres from its middle (over 0: the side whose cars go the way s grows), s: metres along it, H: half its width, up: the way s grows, on the ground
void avenue9(float c, float s, float H, vec2 up, float look, float fill, inout vec3 a, inout float smooth9, float night, float tree) {
  float b = abs(c), M = max(H - 84.0, 1.0), side = c > 0.0 ? 1.0 : -1.0, soft = max(0.12, metres * 0.7); vec2 at = vec2(c, s);
  vec3 tar = vec3(0.036, 0.036, 0.038) * (1.0 + 1.3 * (metres < 0.7 ? own9(0, at, 20.0) : 0.0) + 0.5 * (fine8 - 0.5) + 0.25 * (mid8 - 0.5)), slab = vec3(0.150, 0.145, 0.135) * (1.0 + 0.9 * (metres < 1.6 ? own9(1, at, 24.0) : -0.08)) * (0.85 + 0.3 * mid8);
  vec2 axis = vec2(-up.y, up.x), sun = vec2(dot(uSunAz, axis) * side, dot(uSunAz, up)); vec3 lawn = vec3(0.036, 0.048, 0.019) * (0.8 + 0.4 * fine8) * (0.9 + 0.2 * step(0.5, fract(s / 7.0)) * (1.0 - smoothstep(0.8, 2.0, metres)));
  if (b < M) { a = lawn; smooth9 = 0.0; a = mix(a, slab, line9(b - M + 1.2, 1.2)); if (M > 8.0) { a = mix(a, slab * 0.9, line9(b, 3.4)); irr9 += night * vec3(1.0, 0.80, 0.52) * 0.9 * pool9(s, b, 24.0, 9.0); trees9(b - 9.0, s, 11.0, 4.0, sun, a, night); if (M > 30.0) trees9(b - 27.0, s + 5.0, 13.0, 5.2, sun, a, night); } }
  else if (b < M + 30.0) { // the great carriageway: eight lanes one way
    float e = b - M - 0.6, i = clamp(floor(e / 3.6), 0.0, 7.0), l = e - (i + 0.5) * 3.6, along = side * s; a = tar * (1.0 - 0.10 * exp(-l * l * 1.6)); smooth9 = 1.0;
    a = mix(a, vec3(0.30, 0.30, 0.28), 0.8 * line9(abs(l) - 1.8, 0.09) * (i > 0.5 && l < 0.0 || i < 6.5 && l > 0.0 ? step(fract(s / 12.0), 0.33) : 1.0));
    { float z1 = mod(s + 40.0, 187.5); if (z1 < 5.0) a = mix(a, vec3(0.34), 0.75 * step(0.5, fract(e / 1.3)) * (1.0 - smoothstep(0.3, 1.0, metres)) + 0.3 * smoothstep(0.3, 1.0, metres)); }
    cars9(int(i) + (side > 0.0 ? 0 : 16) + 40 * int(floor(H)) , l, along, look * side, fill * (0.72 - 0.05 * i), 17.0 - 1.1 * i, a, night);
    irr9 += night * SODIUM * 2.7 * (pool9(s, b - M - 31.0, 44.0, 12.0) + pool9(s + 22.0, b - M + 1.0, 44.0, 12.0)); }
  else if (b < M + 40.0) { a = mix(slab * 0.75, lawn, 0.6 * step(0.35, fract(s / 21.0))); trees9(b - M - 35.0, s, 9.5, 4.0, sun, a, night); irr9 += night * SODIUM * 1.6 * pool9(s, b - M - 34.0, 44.0, 11.0); }
  else if (b < M + 56.0) { float e = b - M - 40.0, l = e < 8.0 ? e - 5.6 : e - 10.2; a = tar * 1.12; smooth9 = 1.0; int i = e < 8.0 ? 20 : 21; if (e > 2.4 && e < 13.6) cars9(i + (side > 0.0 ? 0 : 16) + 40 * int(floor(H)), l, side * s, look * side, fill * 0.42, 9.0, a, night);
    else { float u = s / 5.6, k = floor(u), q = (u - k - 0.5) * 5.6, l2 = e < 8.0 ? e - 1.2 : e - 14.8; if (metres < 1.5) { float c1 = dice9(ivec3(int(k), int(side) + 3, int(e))), body = step(c1, 0.8) * (1.0 - smoothstep(0.85 - soft, 0.85 + soft, abs(l2))) * (1.0 - smoothstep(2.1 - soft, 2.1 + soft, abs(q))); a = mix(a, c1 < 0.2 ? vec3(0.35) : c1 < 0.45 ? vec3(0.02) : c1 < 0.6 ? vec3(0.14, 0.02, 0.015) : vec3(0.10, 0.12, 0.15), body * (1.0 - smoothstep(0.6, 1.5, metres))); } }
    irr9 += night * COLD * 1.2 * pool9(s + 9.0, b - M - 57.0, 36.0, 9.0); }
  else { a = slab; if (H > 90.0) trees9(b - M - 64.0, s + 3.0, 14.0, 3.6, sun, a, night); irr9 += night * (COLD * 0.75 * pool9(s + 9.0, b - M - 60.0, 36.0, 9.0) + vec3(1.0, 0.72, 0.42) * 0.85 * smoothstep(H - 13.0, H, b) * (0.45 + 0.9 * dice9(ivec3(int(floor(s / 17.0)), int(side) + 2, int(H))))); }      // (and the light of the shops falls out over the pavement)
  if (night > 0.0) glow9 += night * (SODIUM * 2.2 * (dot9(s, b - M - 31.0, 44.0) + dot9(s + 22.0, b - M + 0.8, 44.0)) + COLD * 1.5 * dot9(s + 9.0, b - M - 58.0, 36.0));
  if (uCityWet > 0.05 && night > 0.0 && metres < 6.0 && b > M) { vec3 r = reflect(normalize(vWorld - cameraPosition), normalize(vec3((fine8 - 0.5) * 0.16, 1.0, (mid8 - 0.5) * 0.10 + (fine8 - 0.5) * 0.05))); float up1 = 1.0 - clamp(r.y, 0.0, 1.0), f = 0.05 + 0.75 * up1 * up1 * up1; glow9 += night * uCityWet * f * mix(0.55, 1.0, smooth9) * wet9(c, s, H, vec3(dot(r.xz, vec2(-up.y, up.x)), max(r.y, 0.02), dot(r.xz, up))); }
}
`;
const WORDS = /* glsl */`
  fine8 = fine; mid8 = mid; float dark9 = smoothstep(4.0, 9.0, uAmbK), night9 = uCityNight, lit9 = 1.0;      // (uCityNight: 0 by day, 1 by night, a sixth of what the sky says while there is day left in it)
  if (w.y > 0.02 && inside > 0.0 && steep < 0.6) {
    lit9 = night9 > 0.01 ? cityLit(land + vec2(mid - 0.5, big - 0.5) * vec2(260.0, 420.0)) : 1.0; float n9 = night9 * lit9; vec3 a9 = vec3(0.1); float smooth9 = 0.0; vec2 look9 = normalize(rd.xz + 1e-5);
    vec2 q9 = (land - vec2(${f(MAP.x0)}, ${f(MAP.z0)})) / ${f(MAP.cell)}; bool on9 = q9.x > 1.0 && q9.y > 1.0 && q9.x < ${f(MAP.n - 1)} && q9.y < ${f(MAP.n - 1)}; int kind9 = 0; float d9 = 32.0, dice1 = 0.5, way9 = 0.0;
    if (on9) { d9 = (textureLod(uCityMap, q9 / ${f(MAP.n)}, 0.0).r * 255.0 - 128.0) * 0.25; vec4 m9 = texelFetch(uCityMap, ivec2(q9), 0) * 255.0; dice1 = m9.g / 255.0; kind9 = int(m9.b / 16.0 + 0.01); way9 = m9.a / 256.0 * 6.2831853; }
    vec3 slab9 = vec3(0.150, 0.145, 0.135) * (0.86 + 0.3 * mid), tar9 = vec3(0.038, 0.038, 0.040) * (1.0 + 0.5 * (fine - 0.5) + 0.3 * (mid - 0.5)); if (metres < 1.6) slab9 *= 1.0 + 0.9 * own9(1, land, 40.0); if (metres < 0.7) tar9 *= 1.0 + 1.3 * own9(0, land, 20.0);
    vec3 lawn9 = vec3(0.035, 0.048, 0.018) * (0.75 + 0.5 * fine) * (0.8 + 0.4 * mid); bool great9 = false;
    // the avenues, the squares, the Crescent
    if (kind9 == 1 && land.x < 1300.0 && land.x > -3860.0 && land.y > -5600.0 && land.y < -470.0) {
      vec2 g9 = vec2(clamp(floor(land.x / 1500.0 + 0.5), -2.0, 0.0), clamp(floor(land.y / 1500.0 + 0.5), -3.0, -1.0)) * 1500.0, c9 = land - g9; float H1 = g9.x == -1500.0 ? 120.0 : 100.0; bool rond9 = g9.x == -1500.0 && g9.y == -3000.0; float r9 = length(c9), R9 = rond9 ? 262.0 : 100.0, half9 = rond9 ? 360.0 : 210.0, M1 = H1 - 84.0;
      bool in9 = rond9 ? r9 < half9 : max(abs(c9.x), abs(c9.y)) < half9, ns9 = abs(c9.x) < H1, ew9 = abs(c9.y) < 100.0; great9 = in9 || ns9 || ew9;
      if (in9) {
        a9 = slab9; smooth9 = 0.3; float t9 = atan(c9.y, c9.x), arm9 = 1e3;
        if (r9 > R9 + 2.0 && (abs(c9.x) < M1 + 30.0 || abs(c9.y) < 46.0)) { if (abs(c9.x) < M1 + 30.0) avenue9(-c9.x, land.y, H1, vec2(0.0, 1.0), look9.y, 1.0, a9, smooth9, n9, 1.0); else avenue9(c9.y, land.x, 100.0, vec2(1.0, 0.0), look9.x, 1.0, a9, smooth9, n9, 1.0); }
        else if (r9 > R9 - 30.0 && r9 < R9 + 2.0) { float e9 = R9 - r9, i9 = clamp(floor(e9 / 3.7), 0.0, 7.0), l9 = e9 - (i9 + 0.5) * 3.7; a9 = tar9; smooth9 = 1.0; a9 = mix(a9, vec3(0.3), 0.7 * line9(abs(l9) - 1.85, 0.09) * step(fract(t9 * R9 / 9.0), 0.4)); cars9(int(i9) + 900, l9, -t9 * R9, dot(look9, vec2(c9.y, -c9.x) / r9), 0.62, 9.0, a9, n9); irr9 += n9 * SODIUM * 2.4 * pool9(t9 * R9, e9 + 1.0, 30.0, 15.0); }
        else if (r9 < R9) { float green9 = smoothstep(R9 - 38.0, R9 - 34.0, r9); a9 = mix(a9, slab9 * 1.15, 0.5); float bed9 = rond9 ? smoothstep(118.0, 121.0, r9) * (1.0 - smoothstep(224.0, 227.0, r9)) * smoothstep(5.0, 7.0, abs(fract(t9 / 0.7853982 + 0.5) - 0.5) * 0.7853982 * r9) : smoothstep(26.0, 28.0, r9) * (1.0 - smoothstep(62.0, 64.0, r9)) * smoothstep(4.0, 6.0, abs(fract(t9 / 1.5707963) - 0.5) * 1.5707963 * r9); a9 = mix(a9, lawn9, bed9); stand9(land, 31.0, bed9 * smoothstep(0.42, 0.55, mid), a9, n9);
          if (!rond9 && r9 < 19.0) { a9 = vec3(0.012, 0.035, 0.040); smooth9 = 3.0; glow9 += n9 * vec3(0.10, 0.22, 0.24) * (0.6 + 0.6 * fine); } irr9 += n9 * vec3(1.0, 0.80, 0.55) * (1.1 * pool9(t9 * 48.0, r9 - (rond9 ? 110.0 : 66.0), 24.0, 16.0) + 0.5); }
        else { vec2 g1 = abs(c9) - vec2(M1 + 44.0, 60.0); float room1 = rond9 ? min(min(g1.x, g1.y), min(r9 - R9 - 16.0, 352.0 - r9)) : min(min(g1.x, g1.y), min(202.0 - max(abs(c9.x), abs(c9.y)), r9 - R9 - 14.0)); if (room1 > -1.0) garden9(sign(c9) * g1, rond9 ? 33.0 : 44.0, min(room1, d9 - 7.0), a9, n9); irr9 += n9 * (0.25 + vec3(1.0, 0.75, 0.45) * 1.1 * (1.0 - smoothstep(2.0, 16.0, d9))); }
      } else if (ns9) avenue9(-c9.x, land.y, H1, vec2(0.0, 1.0), look9.y, 1.0, a9, smooth9, n9, 1.0); else if (ew9) avenue9(c9.y, land.x, 100.0, vec2(1.0, 0.0), look9.x, 1.0, a9, smooth9, n9, 1.0);
    } else if (kind9 == 7) {
      vec2 c9 = land - vec2(${f(C.x)}, ${f(C.z)}); float r9 = length(c9), t9 = atan(c9.y, c9.x); if (abs(r9 - ${f(C.r)}) < 110.0) { great9 = true; avenue9(${f(C.r)} - r9, t9 * ${f(C.r)}, 110.0, vec2(-c9.y, c9.x) / r9, dot(look9, vec2(-c9.y, c9.x) / r9), 0.85, a9, smooth9, n9, 1.0); }
      else if (abs(land.y + 3300.0) < 85.0 && land.x > 1290.0 && land.x < 2300.0) { great9 = true; avenue9(land.y + 3300.0, land.x, 85.0, vec2(1.0, 0.0), look9.x, 0.8, a9, smooth9, n9, 1.0); } else if (abs(land.x - 3400.0) < 85.0 && land.y > -2210.0 && land.y < -560.0) { great9 = true; avenue9(3400.0 - land.x, land.y, 85.0, vec2(0.0, 1.0), look9.y, 0.8, a9, smooth9, n9, 1.0); }
    }
    if (!great9) {
      vec2 up9 = vec2(cos(way9), sin(way9)); float s9 = dot(land, up9), lane9 = 0.0;
      if (kind9 == 1 || kind9 == 2 || kind9 == 9 || kind9 == 10) {
        // a small street: a pavement along the houses, cars that stand, cars that go
        float walk9 = kind9 == 1 ? 4.0 : 2.0, stop9 = walk9 + 2.2; vec3 cob9 = mix(vec3(0.105, 0.098, 0.088), vec3(0.135, 0.120, 0.100), dice1) * (0.8 + 0.4 * fine); if (metres < 0.5) cob9 *= 1.0 + 1.5 * own9(1, land.yx * 1.0, 9.0);
        if (kind9 == 9 || kind9 == 10) { // gardens, sheds and lanes between the rows of the hill
          vec4 g1 = textureGrad(uRills, land / 310.0, goX / 310.0, goY / 310.0); a9 = pow(g1.rgb, vec3(2.2)) * vec3(0.70, 0.78, 0.66); if (d9 > 9.0 && d9 < 14.0) a9 = mix(a9, tar9 * 1.5, 0.8); stand9(land, 29.0, 0.7 * smoothstep(0.45, 0.60, mid), a9, n9); } else a9 = kind9 == 2 ? cob9 : d9 < walk9 ? slab9 * 0.85 : tar9; smooth9 = d9 > walk9 ? 0.8 : 0.0; if (d9 < 0.0 && kind9 == 1) a9 = slab9 * (0.55 + 0.5 * dice1);
        a9 = mix(a9, slab9 * 1.2, line9(d9 - walk9, 0.16)); if (kind9 == 1 && metres < 2.0) {
          if (d9 > walk9 && d9 < stop9) { float u = s9 / 5.8, k = floor(u), e = (u - k - 0.5) * 5.8, c1 = dice9(ivec3(int(k), int(way9 * 9.0), int(dice1 * 255.0))), soft = max(0.08, 0.7 * metres); a9 = mix(a9, c1 < 0.2 ? vec3(0.36) : c1 < 0.42 ? vec3(0.02) : c1 < 0.5 ? vec3(0.45, 0.30, 0.03) : c1 < 0.6 ? vec3(0.15, 0.02, 0.015) : vec3(0.10, 0.12, 0.15), step(c1, 0.78) * (1.0 - smoothstep(0.85 - soft, 0.85 + soft, abs(d9 - walk9 - 1.1))) * (1.0 - smoothstep(2.1 - soft, 2.1 + soft, abs(e))) * (1.0 - smoothstep(0.8, 2.0, metres))); }
          else if (d9 > stop9 && d9 < stop9 + 3.6) cars9(int(way9 * 40.0) + int(dice1 * 13.0), d9 - stop9 - 1.8, s9, dot(look9, up9), 0.38, 8.0, a9, n9); }
        else if (kind9 == 1 && d9 > stop9 && d9 < 22.0) glow9 += n9 * 0.030 * (HEAD + TAIL);
        if (kind9 == 1 && d9 > 21.0) { a9 = slab9 * 0.9; smooth9 = 0.2; float room5 = d9 < 31.0 ? d9 - 22.0 : 30.0; vec2 u5 = land / 84.0; float o5 = dice9(ivec3(ivec2(floor(u5)), 63)); if (o5 < 0.36) garden9(land, 84.0, room5, a9, n9); else { vec2 e5 = (0.5 - abs(fract(u5) - 0.5)) * 84.0; float r5 = min(min(e5.x, e5.y) - 4.0, room5), in5 = smoothstep(-0.5 - metres, 0.5 + metres, r5); a9 = mix(a9, lawn9, in5); if (o5 < 0.80) stand9(land, 33.0, in5 * smoothstep(1.0, 6.0, r5), a9, n9); } }
        vec3 lamp9 = kind9 == 1 ? mix(SODIUM, COLD, step(0.72, dice1)) : kind9 == 2 ? vec3(1.0, 0.62, 0.28) : SODIUM; irr9 += n9 * lamp9 * ((kind9 == 1 ? 1.9 : kind9 == 2 ? 1.5 : 0.9) * pool9(s9, d9 - walk9 - 1.0, kind9 == 1 ? 34.0 : 27.0, 10.0) * (kind9 > 2 ? smoothstep(21.0, 13.0, d9) : 1.0) + (kind9 > 2 ? 0.03 : 0.18)) * step(0.0, d9 + 3.0);
        if (d9 > 0.0 && d9 < 14.0) glow9 += n9 * lamp9 * 1.7 * dot9(s9, d9 - walk9, kind9 == 1 ? 34.0 : 27.0);
        if (uCityWet > 0.05 && n9 > 0.0 && d9 < 11.0 && d9 > -2.0 && kind9 != 4) { float s5 = s9 / 34.0, o5 = dice9(ivec3(int(floor(s5)), int(dice1 * 255.0), 91)); if (o5 < 0.46) { vec3 sign5 = o5 < 0.13 ? vec3(1.0, 0.10, 0.36) : o5 < 0.24 ? vec3(0.10, 0.75, 1.0) : o5 < 0.34 ? vec3(1.0, 0.36, 0.06) : o5 < 0.41 ? vec3(0.62, 0.20, 1.0) : vec3(0.12, 1.0, 0.45); float l5 = n9 * uCityWet * exp(-pow((fract(s5) - 0.5) * 34.0 / 7.5, 2.0)) * smoothstep(11.0, 1.0, d9) * (1.0 - 0.8 * smoothstep(1.5, 4.0, metres)); irr9 += sign5 * 4.5 * l5; glow9 += sign5 * 0.75 * l5 * (0.6 + 0.8 * fine); } }      // (rain: signs over the doors, and the wet street has their colors)
        if (kind9 == 1) irr9 += n9 * vec3(1.0, 0.78, 0.50) * 0.9 * smoothstep(5.0, 0.0, abs(d9)) * step(0.35, fract(dice1 * 17.0)); }
      else if (kind9 == 3) { a9 = slab9 * 1.1; if (dice1 > 0.25 && d9 < -4.0) garden9(land, 31.0 + 9.0 * fract(dice1 * 9.0), -d9 - 5.0, a9, n9); irr9 += n9 * vec3(1.0, 0.82, 0.58) * (0.5 + 1.1 * pool9(land.x, (fract(land.y / 26.0) - 0.5) * 26.0, 26.0, 9.0)); }
      else if (kind9 == 7) {
        // the Glasshouse: streets in rings and spokes about its garden, slabs between the towers, small gardens behind low walls, trees along all of it
        vec2 c9 = land - vec2(${f(C.x)}, ${f(C.z)}); float r9 = length(c9), t9 = atan(c9.y, c9.x), ring9 = min(min(min(abs(r9 - 465.0), abs(r9 - 740.0)), min(abs(r9 - 1433.0), abs(r9 - 1662.0))), min(abs(r9 - 1900.0), min(abs(r9 - 2145.0), abs(r9 - 2395.0)))), a1 = (fract((t9 - 0.39) / 0.78539816 + 0.5) - 0.5) * 0.78539816 * r9, way1 = min(ring9, r9 > 230.0 ? abs(a1) : 99.0); bool round1 = ring9 < abs(a1);
        vec2 up1 = round1 ? vec2(-c9.y, c9.x) / r9 : c9 / r9; float s1 = round1 ? t9 * r9 : r9, half1 = 8.0, room1 = min(way1 - 14.0, d9 - 10.0), bed1 = 0.0;
        a9 = slab9 * (0.80 + 0.30 * step(0.5, fract(dice1 * 5.0))); a9 = mix(a9, slab9 * 1.35, line9(d9 - 9.3, 0.3)); if (room1 > 0.0 && r9 >= 230.0) { float q1 = floor(r9 / 76.0), n1 = floor((q1 + 0.5) * 6.2832); vec2 u1 = vec2(r9 / 76.0, t9 / 6.2831853 * n1); if (dice9(ivec3(ivec2(floor(u1)), 62)) < 0.62) garden9(u1 * 76.0, 76.0, room1, a9, n9); else { vec2 e1 = abs(fract(u1) - 0.5) * 76.0; a9 *= 1.0 + 0.16 * (step(0.5, fract(e1.x / 12.0)) - step(0.5, fract(e1.y / 12.0))) * (1.0 - smoothstep(2.0, 5.0, metres)); } } if (r9 < 230.0) { a9 = mix(lawn9, slab9, line9(abs(fract(t9 / 1.5707963) - 0.5) * 1.5707963 * r9, 4.0)); bed1 = 1.0; } stand9(land, 24.0, bed1 * smoothstep(0.44, 0.52, fine * 0.5 + mid * 0.5), a9, n9);
        if (way1 < half1) { a9 = tar9; smooth9 = 0.8; a9 = mix(a9, vec3(0.30), 0.7 * line9(way1, 0.1) * step(fract(s1 / 9.0), 0.4)); float si1 = round1 ? sign(r9 - 465.0 - 0.0) : sign(a1); bool out1 = round1 ? fract(r9 * 0.001) > 0.5 : a1 > 0.0; float w1 = round1 ? (min(min(abs(r9 - 465.0), abs(r9 - 740.0)), abs(r9 - 1433.0)) == ring9 ? 1.0 : 1.0) : 1.0; if (way1 < 7.2) cars9(int(way1 / 3.6) + 700 + (round1 ? 0 : 50), mod(way1, 3.6) - 1.8, s1, dot(look9, up1), 0.40 * w1, 10.0, a9, n9); }
        else { trees9(way1 - 11.0, s1, 12.0, 3.4, vec2(0.7, 0.7) * dot(uSunAz, vec2(0.7)), a9, n9); a9 = mix(a9, slab9 * 1.3, line9(way1 - half1, 0.2)); }
        irr9 += n9 * (COLD * 1.5 * pool9(s1, way1 - 9.5, 30.0, 11.0) + vec3(1.0, 0.86, 0.66) * (1.1 * (1.0 - smoothstep(0.0, 12.0, d9)) + 0.16)); }
      else if (kind9 == 4) {
        // Lull Park: lawns, great stands of old trees, a walk round the lake, an avenue of trees from City Hall down to it, a few wide paths that bend
        vec2 k9 = land - vec2(${f(LAKE.x)}, ${f(LAKE.z)}), k8 = vec2(${Math.cos(LAKE.a).toFixed(4)} * k9.x + ${Math.sin(LAKE.a).toFixed(4)} * k9.y, ${Math.cos(LAKE.a).toFixed(4)} * k9.y - ${Math.sin(LAKE.a).toFixed(4)} * k9.x); float lake9 = (length(k8 / vec2(${f(LAKE.l)}, ${f(LAKE.w)})) - 1.0) * ${f(LAKE.w)}, n1 = textureLod(uNoise, land / 1700.0 + 0.21, 1.0).g, n2 = textureLod(uNoise, land / 520.0 + 0.4, 0.0).r, bend9 = 90.0 * sin(land.y / 420.0);
        float path9 = min(abs(lake9 - 34.0), min(abs(land.x + 1500.0 - 0.25 * bend9) + 400.0 * step(land.y, -7000.0), min(abs(land.x + 900.0 + bend9), min(abs(land.x + 3000.0 - bend9), abs(land.y + 7900.0 - 130.0 * sin(land.x / 510.0)))))), many9 = smoothstep(0.44, 0.52, 0.6 * n1 + 0.4 * n2 + 0.05 * (fine - 0.5)) * smoothstep(9.0, 16.0, path9) * smoothstep(18.0, 60.0, lake9);
        a9 = lawn9 * (0.85 + 0.35 * n2); stand9(land, 47.0, many9, a9, n9); if (path9 < 14.0) { trees9(path9 - 8.5, land.x + land.y, 12.0, 4.0, vec2(0.7) * dot(uSunAz, vec2(0.7)), a9, n9); a9 = mix(a9, vec3(0.190, 0.168, 0.130) * (0.85 + 0.3 * fine), 1.0 - smoothstep(4.0, 4.4 + metres, path9)); }
        irr9 += n9 * vec3(1.0, 0.80, 0.52) * 1.2 * (1.0 - smoothstep(4.0, 16.0, path9)) * (0.3 + pool9(land.x + land.y, 0.0, 34.0, 10.0)); glow9 += n9 * vec3(1.0, 0.80, 0.52) * 1.6 * dot9(land.x + land.y, path9 - 5.0, 34.0); }
      else if (kind9 == 6) { // the docks: worn concrete, yellow lines, oil
        a9 = vec3(0.108, 0.102, 0.093) * (0.75 + 0.5 * mid) * (0.85 + 0.3 * fine); if (metres < 0.9) a9 *= 1.0 + 1.1 * own9(0, land, 33.0); vec2 g9 = abs(fract(land / vec2(62.0, 118.0)) - 0.5) * vec2(62.0, 118.0); a9 = mix(a9, vec3(0.36, 0.26, 0.04), 0.7 * max(line9(g9.x - 4.0, 0.14), line9(g9.y - 5.0, 0.14))); a9 *= 1.0 - 0.35 * smoothstep(0.60, 0.75, fine + 0.4 * (mid - 0.5)); smooth9 = 0.4;
        irr9 += n9 * mix(SODIUM, COLD, step(0.5, fract(dice1 * 7.0))) * (1.9 * pool9(land.x, (fract(land.y / 59.0) - 0.5) * 59.0, 62.0, 22.0) + 0.12); }
      else if (land.x < -9000.0 && land.y > 5000.0) { // Sandbar Field: grass, a runway, its lines
        vec2 r9 = land - vec2(${f(BASE.x)}, ${f(BASE.z)}); r9.y = -r9.y; a9 = lawn9 * 1.2; float run9 = max(abs(r9.y) - 30.0, abs(r9.x) - 1530.0), taxi9 = max(abs(r9.y - 170.0) - 13.0, abs(r9.x) - 1530.0), link9 = max(abs(fract(r9.x / 740.0) - 0.5) * 740.0 - 13.0, max(abs(r9.y - 85.0) - 86.0, abs(r9.x) - 1530.0)), apron9 = max(abs(r9.x - 250.0) - 640.0, abs(r9.y - 280.0) - 100.0);
        vec3 pave9 = vec3(0.060, 0.060, 0.062) * (0.85 + 0.3 * mid) * (1.0 + (metres < 0.7 ? 0.9 * own9(0, land, 24.0) : 0.0)); if (min(min(run9, taxi9), link9) < 0.0) { a9 = pave9; smooth9 = 0.7; } if (apron9 < 0.0) { a9 = vec3(0.150, 0.145, 0.135) * (0.8 + 0.4 * mid); vec2 j9 = abs(fract(land / 12.0) - 0.5) * 12.0; a9 *= 1.0 - 0.3 * line9(min(j9.x, j9.y), 0.1); }
        if (run9 < 0.0) { float e9 = 1530.0 - abs(r9.x); a9 *= 1.0 - 0.30 * exp(-pow((e9 - 420.0) / 190.0, 2.0)) * exp(-r9.y * r9.y / 60.0); a9 = mix(a9, vec3(0.55), 0.85 * max(max(line9(abs(r9.y) - 28.0, 0.45), line9(r9.y, 0.45) * step(fract(r9.x / 60.0), 0.5) * step(90.0, e9)), max(step(8.0, e9) * step(e9, 40.0) * step(0.5, fract(abs(r9.y) / 3.6)) * step(abs(r9.y), 26.0), step(330.0, e9) * step(e9, 380.0) * line9(abs(r9.y) - 9.0, 3.0)))); }
        else if (taxi9 < 0.0) a9 = mix(a9, vec3(0.42, 0.30, 0.03), 0.8 * line9(r9.y - 170.0, 0.16)); if (apron9 < 0.0) irr9 += n9 * COLD * (1.6 * pool9(r9.x, r9.y - 350.0, 90.0, 34.0) + 0.3);
        glow9 += n9 * (1.0 - smoothstep(2.0, 5.0, metres)) * exp(-pow(abs(abs(r9.y) - 31.0) / (0.4 + metres), 2.0)) * step(abs(r9.x), 1535.0) * exp(-pow((fract(r9.x / 60.0) - 0.5) * 60.0 / (0.4 + metres), 2.0)) * vec3(2.2, 2.0, 1.6); }
      else { // the suburbs: a photograph from straight above, turned another way in each parish
        vec2 c1 = floor(land / 1600.0); ivec2 i9 = ivec2(c1); float t9 = (dice9(ivec3(i9, 5)) - 0.5) * 1.1, cs = cos(t9), sn = sin(t9); vec2 off9 = vec2(dice9(ivec3(i9, 6)), dice9(ivec3(i9, 7))); mat2 m9 = mat2(cs, -sn, sn, cs); vec2 u9 = m9 * land / 400.0 + off9; vec4 t1 = textureGrad(uRills, u9, m9 * goX / 400.0, m9 * goY / 400.0); a9 = pow(t1.rgb, vec3(2.3)) * vec3(0.66, 0.70, 0.64); a9 *= mix(vec3(0.72, 0.84, 0.70), vec3(1.18, 1.08, 0.98), smoothstep(0.35, 0.65, 0.5 * mid + 0.5 * vSlow.y));
        // (a street round every parish, trees along it: no seam)
        vec2 e9 = (0.5 - abs(land / 1600.0 - c1 - 0.5)) * 1600.0; float rim9 = min(e9.x, e9.y); stand9(land, 26.0, 1.0 - smoothstep(18.0, 20.0, rim9), a9, n9); if (rim9 < 11.0) { a9 = tar9; smooth9 = 0.8; bool x9 = e9.x < e9.y; float side9 = (x9 ? fract(land.x / 1600.0) : 1.0 - fract(land.y / 1600.0)) < 0.5 ? -1.0 : 1.0; if (rim9 < 7.5) cars9(int(rim9 / 3.6) + (side9 > 0.0 ? 4 : 0) + int(c1.x + c1.y) * 11 + 5000, mod(rim9, 3.6) - 1.8, side9 * (x9 ? land.y : land.x), side9 * (x9 ? look9.y : look9.x), 0.5, 13.0, a9, n9); }
        float st9 = max(t1.a, 1.0 - smoothstep(9.0, 14.0, rim9)); irr9 += n9 * SODIUM * (0.95 * st9 * (0.16 + 1.5 * pool9(u9.x * 400.0, (fract(u9.y * 10.0) - 0.5) * 40.0, 40.0, 10.0)) + 0.03); glow9 += n9 * SODIUM * 1.8 * smoothstep(0.35, 0.6, t1.a) * dot9(u9.x * 400.0, (fract(u9.y * 10.0) - 0.5) * 40.0, 40.0) + n9 * SODIUM * 1.8 * dot9((e9.x < e9.y ? land.y : land.x), rim9 - 9.0, 40.0); glow9 += n9 * (1.0 - st9) * vec3(1.0, 0.66, 0.30) * 0.35 * smoothstep(0.80, 0.86, textureLod(uNoise, land / 47.0, max(0.0, log2(metres * 128.0 / 47.0))).b) * step(metres, 6.0); }
    }
    // from miles off the picture of all of it takes over
    if (on9 && metres > 4.0) { vec4 f9 = textureGrad(uCityFar, (land - vec2(${f(FAR.x0)}, ${f(FAR.z0)})) / ${f(FAR.n * FAR.cell)}, goX / ${f(FAR.n * FAR.cell)}, goY / ${f(FAR.n * FAR.cell)}); float k9 = smoothstep(5.0, 11.0, metres) * (great9 ? 0.35 : 1.0) * (kind9 == 0 ? 0.0 : 1.0); vec3 b9 = f9.rgb * f9.rgb * (0.8 + 0.4 * mid); if (kind9 == 2 && d9 < 3.0) { float o9 = fract(dice1 * 13.0); b9 = mix(b9, o9 < 0.30 ? vec3(0.205, 0.112, 0.074) : o9 < 0.48 ? vec3(0.092, 0.092, 0.095) : o9 < 0.60 ? vec3(0.070, 0.068, 0.067) : o9 < 0.78 ? vec3(0.180, 0.135, 0.106) : o9 < 0.90 ? vec3(0.235, 0.190, 0.148) : vec3(0.090, 0.122, 0.102), 0.75); } a9 = mix(a9, b9 * (1.0 - 0.55 * dark9), k9); irr9 = mix(irr9, 0.45 * n9 * f9.a * mix(SODIUM, vec3(1.0, 0.8, 0.6), 0.4) * (1.0 + 0.8 * (fine - 0.5)), k9);
      if (n9 > 0.0 && f9.a > 0.02) { float m5 = max(1.0, pow(min(length(goX), length(goY)), 0.68) * pow(max(length(goX), length(goY)), 0.32) / 1.7), q5 = floor(log2(m5)), t5 = log2(m5) - q5; for (int i = 0; i < 2; i++) { vec2 g5 = land / (8.0 * exp2(q5 + float(i))), h5 = fract(g5) - 0.5; float o5 = dice9(ivec3(ivec2(floor(g5)), 88 + i)); glow9 += n9 * (o5 < 0.06 ? vec3(0.80, 0.92, 1.0) : vec3(1.0, 0.72, 0.40)) * (i == 0 ? 1.0 - t5 : t5) * step(o5, 0.62 * f9.a) * exp(-dot(h5, h5) * 34.0) * 1.25 * smoothstep(3.5, 7.0, metres) * (kind9 == 0 || kind9 == 4 ? 0.0 : 1.0); } } }
    float keep9 = w.y * inside; alb = mix(alb, a9, keep9); N = normalize(mix(N, normalize(Ng + 0.05 * vec3(fine - 0.5, 0.0, mid - 0.5)), keep9)); rocky *= 1.0 - keep9; irr9 *= keep9; glow9 *= keep9;
    gloss = max(gloss, keep9 * (0.05 * smooth9 + uCityWet * mix(0.30, 0.55, min(smooth9, 1.0)) * (0.75 + 0.5 * mid) * mix(1.0, 0.45, dark9))); alb *= 1.0 - 0.45 * uCityWet * keep9;
  }
  if (w.w > 0.05) { vec3 a8 = vec3(0.016, 0.025, 0.009); stand9(land, 43.0, 1.0, a8, night9); alb = mix(alb, a8 * (0.7 + 0.6 * mid), w.w * 0.92); }
  // (by night no eye tells green from red)
  alb = mix(alb, vec3(dot(alb, vec3(0.30, 0.60, 0.10))), 0.4 * dark9);
`;
const LIGHT = /* glsl */`
  // (the game lights its nights far more than a night does, so that hills can be flown by. A town is lit by its lamps: the rest of that light is taken off its streets)
  if (night9 > 0.0) { float l9 = inside > 0.0 ? lit9 : cityLit(land); col = mix(col, dot(col, vec3(0.30, 0.60, 0.10)) * vec3(0.74, 0.94, 1.36), 0.7 * max(dark9, cityOut(l9))) * mix(1.0, 0.40, dark9) * cityBlack(l9, alb) + (alb * irr9 * 2.6 + glow9 * 1.7) * uCityLamp; }
`;
export const groundOf = () => ({
  ground,
  grounds: [{ name: 'grass', colour: [0.052, 0.066, 0.024], picture: 'grass', scale: 9, strong: 0.7 }, { name: 'built', colour: [0.10, 0.10, 0.10], picture: 'none', scale: 0.01, strong: 0, patchy: 0 }, { name: 'rock', colour: [0.150, 0.135, 0.118], picture: 'rock', scale: 26 }, { name: 'woods', colour: [0.024, 0.036, 0.013], picture: 'wood', scale: 14 }],
  rimGround: [0.42, 0.05, 0.18, 0.35], picture: 'art/city-ground.webp', drawn: 'art/city-yards.webp',
  strata: { colours: [[0.150, 0.135, 0.118], [0.120, 0.110, 0.100], [0.170, 0.152, 0.130], [0.135, 0.122, 0.110]], thick: 14, tilt: [0.02, 0.01] },
  glsl: { pars: PARS + 'uniform float uCityLamp;\n', ground: WORDS, light: LIGHT, shade: `  if (inside > 0.0) { vec2 s8 = cityShade(land, vWorld.y, vec2(0.0)); sun *= s8.x; open *= s8.y; }\n` },
  scatter: [{ kind: 'tree', per: 26, size: [5, 10], reach: 700, where: (x, z, h, s) => { if (h < 3 || s > 0.8) return 0; if (Math.abs(x - BASE.x) < 1750 && z > BASE.z - 460 && z < BASE.z + 130) return 0; const g = lieOf(x, z); if (g.s > -30) return 0; const q = quarterAt(x, z); if (g.park > 0.4) return 0.35 * smooth(-0.05, 0.2, noise(x / 300, z / 300)); if (q >= 0 && q < 6) return 0; const b = q === 7 ? suburb(x, z) : 0; return b > 0.5 ? 0.10 : 0.55 * smooth(-0.1, 0.15, noise(x / 900, z / 900) + 0.5 * noise(x / 310, z / 310) + 0.35 * g.rock) * smooth(800, 550, h); } }],
});
