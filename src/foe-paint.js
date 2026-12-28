// The skin of the other side's aircraft, worked out in the shader from what each corner of a shape knows (aSkin, src/enemy-shapes.js):
// where on its own part it is. On a hull that is the way round and how thick it is there, on a wing how far back along the
// chord and how far out, so the seams run round a body and along a wing's spars and ribs as they do on a real one, and
// a flap is a flap. No picture is loaded: the wear is read from the game's own noise. Everything is let go as a pixel grows
// to cover it, so nothing sparkles far off.
//
// It gives: plates each a shade and a shine apart, a few of them replaced; seams, hatches, fasteners; camouflage in two tones on the
// upper side; oil drawn aft from the seams, streaks, chipped leading edges; dark crevices (aNook, worked out as the shape is
// built); jet pipes with their petals and the fire deep in them; and a cockpit seen through its glass: a head, a seat, the
// coaming, the frame. The cockpit is not modelled: the shader follows the eye's ray in and finds what it meets.
import * as THREE from 'three';

// strips: the dim green strip lamps on its flanks after sunset, by which it keeps station in the dark [height, from z, to z]
// flash: the unit's colour, a slanting band round the top of its fins with a pale line under it (from foe-look.js)
// by kind: seat [how far apart two sit (0: one), head y, head z, sill y], bow: where the canopy's frame crosses (z); patches: the camouflage's two
// colours and its size (metres to a patch); glass: how dark
export const LOOKS = {
  fighter: { a: [0.070, 0.077, 0.074], b: [0.190, 0.174, 0.132], patch: 7, seat: [0, 0.97, -3.3, 0.64], bow: -4.55, flash: [0.235, 0.062, 0.03], strips: [[0.06, -6.7, -5.5], [0.14, 5.2, 6.7]] },
  ace: { a: [0.060, 0.062, 0.070], b: [0.112, 0.040, 0.035], patch: 9, seat: [0, 0.97, -3.3, 0.64], bow: -4.55, strips: [[0.06, -7.0, -5.8], [0.14, 5.5, 7.0]] },
  heavy: { a: [0.052, 0.065, 0.084], b: [0.100, 0.116, 0.136], patch: 14, seat: [0.55, 1.36, -17.7, 1.0], bow: -17.3, flash: [0.26, 0.20, 0.055], strips: [[0.3, -14.6, -12.2], [0.55, 12.4, 14.6]] },
  drone: { a: [0.092, 0.104, 0.120], b: [0.150, 0.162, 0.178], patch: 4.5 },
  jammer: { a: [0.085, 0.115, 0.09], b: [0.15, 0.175, 0.135], patch: 11, seat: [0.45, 1.12, -9.2, 0.86], bow: -8.9, flash: [0.235, 0.20, 0.115], strips: [[0.2, -7.4, -5.9], [0.3, 4.4, 5.9]] },
  gunship: { a: [0.12, 0.105, 0.08], b: [0.225, 0.18, 0.12], patch: 11, seat: [0.6, 1.5, -7.0, 1.1], bow: -6.8, flash: [0.20, 0.05, 0.028], strips: [[0.75, -5.4, -3.6], [0.75, 3.4, 5.0]] },
  transport: { a: [0.36, 0.39, 0.42], b: [0.40, 0.43, 0.46], patch: 30, seat: [0.6, 1.62, -13.0, 1.25], bow: -12.8 },
  winged: { a: [0.03, 0.06, 0.068], b: [0.045, 0.085, 0.09], patch: 6 },
  skimmer: { a: [0.058, 0.086, 0.098], b: [0.128, 0.165, 0.172], patch: 12, seat: [0.48, 2.42, -14.5, 2.06], bow: -14.3, flash: [0.34, 0.115, 0.022], strips: [[0.35, -12.4, -10.2], [0.35, 4.6, 6.8]] },
  heli: { a: [0.06, 0.065, 0.045], b: [0.13, 0.12, 0.08], patch: 6, seat: [0, 0.62, -3.5, 0.1], bow: -3.05 },
  lifter: { a: [0.060, 0.058, 0.040], b: [0.120, 0.104, 0.070], patch: 9, seat: [0.6, 1.05, -6.7, 0.55], bow: -6.5 },
};

export function paintUniforms(kind, noise) {
  const L = LOOKS[kind] ?? LOOKS.fighter, s = L.seat ?? [0, 0, 0, -99];
  return { uGrit: { value: noise ?? grey() }, uCamoA: { value: new THREE.Vector4(...L.a, 1 / L.patch) }, uCamoB: { value: new THREE.Vector4(...L.b, L.bow ?? -99) }, uSeat: { value: new THREE.Vector4(...s) } };
}
// (where there is no noise, in a test: an even grey)
let _grey = null;
function grey() { if (!_grey) { _grey = new THREE.DataTexture(new Uint8Array([128, 128, 60, 128]), 1, 1); _grey.needsUpdate = true; } return _grey; }

export const PAINT_VERT_PARS = /* glsl */`
attribute vec4 aSkin; attribute vec2 aNook; varying vec4 vSkin; varying vec2 vNook; varying vec3 vEye;`;
// (the eye in the aircraft's own metres, for one of many and for one by itself)
export const EYE_AT = /* glsl */`
#ifdef USE_INSTANCING
vEye = transpose(mat3(instanceMatrix)) * (cameraPosition - instanceMatrix[3].xyz);
#else
vEye = transpose(mat3(modelMatrix)) * (cameraPosition - modelMatrix[3].xyz);
#endif`;
export const PAINT_VERT = /* glsl */`
vSkin = vec4(aSkin.xyz, mod(aSkin.w, 8.0)); vNook = aNook;` + EYE_AT;

export const PAINT_PARS = /* glsl */`
varying vec4 vSkin; varying vec2 vNook; varying vec3 vEye; uniform sampler2D uGrit; uniform vec4 uCamoA, uCamoB, uSeat;
float swells = 0.0, plateSheen = 0.0, steelAt = 0.0, clear = 0.0;
// a line w metres wide, d metres from here: it thins out, and never flickers, once a pixel is wider than it is
float seam(float d, float w, float px) { float h = max(w, px * 1.2); return w / h * (1.0 - smoothstep(h * 0.45, h * 0.95, abs(d))); }
float mote(vec2 c) { return fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453); }

// What the ray from the eye meets behind the glass: rgb what it is painted, a how lit it is
vec4 cabin(vec3 at, vec3 way) {
  float best = 1e3; vec3 col = vec3(0.024, 0.026, 0.026); float lit = 0.6;
  float sill = uSeat.w, t = (sill - 0.12 - at.y) / min(way.y, -1e-3); if (way.y < 0.0) best = t;
  for (int k = 0; k < 2; k++) {
    if (k == 1 && uSeat.x < 0.01) break;
    vec3 c = vec3(k == 0 ? uSeat.x : -uSeat.x, uSeat.yz);
    // the seat behind the head, a slab leaning back a little
    vec3 o = at - (c + vec3(0.0, -0.10, 0.24)), inv = 1.0 / (way + vec3(1e-4)), n = inv * o, k3 = abs(inv) * vec3(0.17, 0.32, 0.06), t1 = -n - k3, t2 = -n + k3; float tn = max(max(t1.x, t1.y), t1.z), tf = min(min(t2.x, t2.y), t2.z);
    if (tn < tf && tf > 0.0 && tn < best) { best = max(tn, 0.0); vec3 h = o + way * best; col = h.y > 0.2 ? vec3(0.11, 0.10, 0.075) : vec3(0.028, 0.03, 0.03); lit = 0.5 + 0.5 * smoothstep(-0.3, 0.3, h.y); }
    // shoulders
    vec3 r = vec3(0.25, 0.27, 0.17), q = (at - (c + vec3(0.0, -0.42, 0.06))) / r, w = way / r; float a = dot(w, w), b = dot(q, w), d = b * b - a * (dot(q, q) - 1.0);
    if (d > 0.0) { float s = (-b - sqrt(d)) / a; if (s > 0.0 && s < best) { best = s; vec3 m = q + w * s; col = abs(m.x) < 0.42 && m.z < 0.0 ? vec3(0.045, 0.05, 0.035) : vec3(0.085, 0.092, 0.062); lit = 0.42 + 0.58 * m.y; } }
    // the helmet, and the dark visor in it; a mask under that
    q = at - c; b = dot(q, way); d = b * b - (dot(q, q) - 0.0256);
    if (d > 0.0) { float s = -b - sqrt(d); if (s > 0.0 && s < best) { best = s; vec3 m = (q + way * s) / 0.16; col = m.z < -0.42 && m.y > -0.32 && m.y < 0.5 ? vec3(0.02, 0.018, 0.014) : m.z < -0.5 && m.y < -0.3 ? vec3(0.03) : vec3(0.40, 0.40, 0.38); lit = 0.45 + 0.55 * m.y; } }
  }
  // the coaming over the dials
  vec3 r = vec3(uSeat.x + 0.40, 0.20, 0.5), q = (at - vec3(0.0, sill - 0.05, uSeat.z - 1.05)) / r, w = way / r; float a = dot(w, w), b = dot(q, w), d = b * b - a * (dot(q, q) - 1.0);
  if (d > 0.0) { float s = (-b - sqrt(d)) / a; if (s > 0.0 && s < best) { best = s; col = vec3(0.016); lit = 0.7; } }
  if (best > 9e2 || best > 3.2) return vec4(0.0, 0.0, 0.0, -1.0);      // (out through the other side)
  return vec4(col, lit);
}`;

// (needs: vBody.xyz the place, vSide the normal, both in its own metres; vPaint; `px` metres to a pixel; sets glassy, bare)
export const PAINT_COLOR = /* glsl */`
{
  float kind = floor(vSkin.w + 0.5), glass0 = glassy, across, groove = 0.0, seams = 0.0; vec2 cell, in2; vec3 bn = normalize(vSide); float side = sign(vBody.x);
  bool wing = kind > 0.5 && kind < 1.5;
  if (wing) {      // spars along it, ribs across, the gap before what moves
    float u = vSkin.x, s = vSkin.y, c = max(vSkin.z, 0.2), strip = u < 0.11 ? 0.0 : u < 0.35 ? 1.0 : u < 0.6 ? 2.0 : u < 0.8 ? 3.0 : 4.0, wide = strip > 3.5 ? 2.3 : 1.05, q = s / wide + strip * 0.37;
    vec2 ends = strip < 0.5 ? vec2(0.0, 0.11) : strip < 1.5 ? vec2(0.11, 0.35) : strip < 2.5 ? vec2(0.35, 0.6) : strip < 3.5 ? vec2(0.6, 0.8) : vec2(0.8, 1.0);
    in2 = vec2((fract(q) - 0.5) * wide, (u - 0.5 * (ends.x + ends.y)) * c); vec2 half2 = vec2(0.5 * wide, 0.5 * (ends.y - ends.x) * c), off = half2 - abs(in2);
    cell = vec2(floor(q), strip + 9.0 * step(0.0, bn.y) + 31.0 * side); across = s;
    float hinge = seam((u - 0.8) * c, 0.03, px); seams = max(max(seam(off.x, strip > 3.5 ? 0.028 : 0.012, px), u > 0.06 ? seam(off.y, 0.012, px) : 0.0), hinge);
    groove = seams; seams = max(seams, 0.3 * (seam(off.x - 0.04, 0.012, px) + seam(off.y - 0.04, 0.012, px)) * step(0.5, fract((off.x < off.y ? in2.y : in2.x) * 11.0)) * clamp(1.6 - px * 34.0, 0.0, 1.0));
  } else if (kind > 2.5) {      // (a shape thinned from one of the player's own, src/friend-shape.js: it no longer knows its parts; seen from above, the side or in front)
    vec2 on = abs(bn.y) > 0.55 ? vBody.xz : abs(bn.x) > 0.45 ? vBody.yz : vBody.xy, size = vec2(1.05, 1.3); vec2 q = on / size; q.x += 0.5 * mod(floor(q.y), 2.0);
    in2 = (fract(q) - 0.5) * size; vec2 off = size * 0.5 - abs(in2); cell = floor(q) + 40.0 * floor(bn.y + 0.45); across = on.x; groove = seams = max(seam(off.x, 0.012, px), seam(off.y, 0.012, px));
  } else {         // frames round it, stringers along
    float turn = atan(vSkin.y, vSkin.x + 1e-4) * 0.1591549 + 0.5, r = max(vSkin.z, 0.05), many = r > 1.2 ? 14.0 : r > 0.5 ? 10.0 : 6.0, deep = r > 1.2 ? 1.7 : 1.15, z = vBody.z / deep, bay = floor(z), q = turn * many + 0.5 + 0.5 * mod(bay, 2.0);
    in2 = vec2((fract(q) - 0.5) / many * 6.2832 * r, (fract(z) - 0.5) * deep); vec2 half2 = vec2(0.5 / many * 6.2832 * r, 0.5 * deep), off = half2 - abs(in2);
    cell = vec2(mod(floor(q), many) + 57.0, bay + 11.0 * step(0.9, abs(vBody.x))); across = turn * 6.2832 * r;
    seams = max(seam(off.x, 0.011, px), seam(off.y, 0.013, px));
    groove = seams; seams = max(seams, 0.3 * (seam(off.x - 0.04, 0.012, px) + seam(off.y - 0.04, 0.012, px)) * step(0.5, fract((off.x < off.y ? in2.y : in2.x) * 11.0)) * clamp(1.6 - px * 34.0, 0.0, 1.0));
  }
  float h1 = mote(cell), h2 = mote(cell + 7.7), h3 = mote(cell + 21.3), plain = (1.0 - glassy) * (1.0 - bare), show = clamp(1.5 - px * 1.8, 0.0, 1.0);
  // camouflage: only on what is painted in the main colour (aNook.y), soft at its edges by a hand's breadth
  vec4 big = texture2D(uGrit, (vBody.xz + vec2(vBody.y * 0.7, vBody.y * 0.3)) * uCamoA.w * 0.25 + 0.31);
  float up = clamp(vNook.y, 0.0, 1.0), soft = 0.008 + px * uCamoA.w * 0.4; vec3 col = diffuseColor.rgb;
  vec3 gloss = col / max(vPaint, vec3(0.02));      // (what the instance's one colour did: a hit, damage)
  col = mix(col, mix(uCamoB.rgb, uCamoA.rgb, smoothstep(0.5 - soft, 0.5 + soft, big.r)) * gloss * clamp(vPaint.g / (0.52 * (uCamoA.g + uCamoB.g)), 0.5, 1.25), up);          // (with the soot and the rubbed edges the shape was made with)
  if (kind > 2.5) col *= 1.0 - uCamoA.x * smoothstep(0.5 - soft, 0.5 + soft, big.r) * plain;      // (two tones of its own colour)
  // plates apart; one in twelve has been changed; hatches in some
  // (and whole sections apart, three and four metres long, as they came from different sheds and were painted in different years: what is still seen of a bomber at three hundred metres. A pixel's size does not matter to them)
  { float part = wing ? floor(vSkin.y / 3.1) + 5.0 * step(0.35, vSkin.x) + 17.0 * side : floor(vBody.z / 4.3) + 3.0 * step(0.55, abs(bn.y)) * sign(bn.y), far1 = mote(vec2(part, 3.0 + floor(kind))); col *= 1.0 + (0.26 * far1 - 0.13) * plain; }
  col *= mix(1.0, 0.93 + 0.14 * h1, show); if (h2 > 0.92) col = mix(col, dot(col, vec3(0.4)) * vec3(0.95, 0.93, 0.82), 0.45 * show);
  if (h3 > 0.66) { vec2 b = abs(in2 - vec2(h1 - 0.5, h2 - 0.5) * 0.16) - vec2(0.1 + 0.07 * h1, 0.13 + 0.14 * h2); float d = length(max(b, 0.0)) + min(max(b.x, b.y), 0.0); seams = max(seams, 0.8 * seam(d - 0.02, 0.012, px)); col *= 1.0 - 0.09 * show * step(d, 0.02) * (h2 - 0.3); }
  // the weather: bleached and mottled above, oil drawn aft from the frames, long streaks with the air, soot in the hollows
  vec4 run = texture2D(uGrit, vec2(across * 0.33 + h1 * 0.02, vBody.z * 0.021)), dab = texture2D(uGrit, vec2(across, vBody.z) * 0.19 + 0.7);
  float aft = (in2.y / 1.1 + 0.5), oil = exp(-aft * 2.6) * smoothstep(0.5, 0.72, texture2D(uGrit, vec2(across * 0.8, cell.y * 0.137)).g);
  col *= 1.0 + (run.g - 0.5) * 0.55 + (dab.r - 0.5) * 0.30; col = mix(col, col * vec3(0.42, 0.38, 0.33), oil * 0.55 * plain);
  col = mix(col, vec3(dot(col, vec3(0.34))) * vec3(1.18, 1.14, 1.05), clamp((dab.g - 0.42) * 1.6, 0.0, 0.4) * max(bn.y, 0.0) * plain);
  // the leading edge, rubbed to the metal in chips
  if (wing) { float worn = smoothstep(0.46, 0.60, dab.a * 0.25 + dab.r * 0.5 + 0.32 - vSkin.x * vSkin.z * 5.0) * step(vSkin.x, 0.3); steelAt = worn * plain; col = mix(col, vec3(0.36, 0.36, 0.35), steelAt * 0.8); }
  col *= 1.0 - 0.52 * seams * plain;
  plateSheen = ((h2 - 0.5) * 0.20 + (run.r - 0.5) * 0.5 + oil * -0.12) * plain;
  // (each plate swells a little between its frames, no two alike; the seams are let in)
  swells = plain * (clamp(1.6 - px * 9.0, 0.0, 1.0) * (h1 - 0.35) * 0.016 * cos(in2.x * 2.9) * cos(in2.y * 2.7) - clamp(1.4 - px * 30.0, 0.0, 1.0) * groove * 0.004);
  // jet pipes: petals round the lip, scorched blue and brown; inside, their backs, and the fire at the far end
  if (bare > 0.5 && kind < 0.5) {
    float p = fract((atan(vSkin.y, vSkin.x + 1e-4) * 0.1591549 + 0.5) * 18.0), gap = 1.0 - smoothstep(0.03, 0.07 + px * 3.0 / max(vSkin.z, 0.1), min(p, 1.0 - p));
    vec3 burnt = mix(vec3(0.30, 0.235, 0.165), vec3(0.135, 0.15, 0.205), smoothstep(0.35, 0.65, dab.g + 0.25 * sin(vBody.z * 9.0))); col = mix(col, burnt * (0.75 + 0.5 * run.g) * (0.85 + 0.3 * p), bare); col *= 1.0 - 0.6 * gap * bare;
  }
  if (kind > 1.5 && kind < 2.5) {
    float deep = clamp(1.0 - vPaint.r / 0.13, 0.0, 1.0), p = fract((atan(vSkin.y, vSkin.x + 1e-4) * 0.1591549 + 0.5) * 18.0), rib = 0.6 + 0.4 * smoothstep(0.02, 0.2, min(p, 1.0 - p));
    col = mix(vec3(0.075, 0.062, 0.052), vec3(0.02, 0.017, 0.015), deep) * rib; bare *= 0.4;
    float day = clamp(2.6 - 2.6 * uDay.x, 0.0, 1.0), lit3 = vHeat * vHeat * vHeat;
    totalEmissiveRadiance += (vec3(1.5, 0.30, 0.045) * lit3 * 2.4 + vec3(0.16, 0.026, 0.003) * vHeat) * deep * deep * rib;
    totalEmissiveRadiance += day * (vec3(9.0, 2.9, 0.62) * lit3 * deep * deep + vec3(1.5, 0.34, 0.05) * lit3 * (1.0 - deep)) * rib;      // (round 26: with its burner lit it is the brightest thing on it by day too, orange-yellow at the bottom of the pipe and red on the petals round that: from behind he looked into a black hole)
  }
  col *= mix(1.0, vNook.x, 1.0 - 0.5 * glassy);
  // the canopy: its frame, and what is behind the glass
  if (glassy > 0.5 && uSeat.w > -50.0) {
    float frame = 0.0; if (kind < 2.5) { float rim = sin(atan(vSkin.y, vSkin.x + 1e-4)), wideK = step(0.01, uSeat.x), z1 = uSeat.z + 0.72 + 0.5 * wideK; frame = max(seam(vBody.z - uCamoB.w, 0.075, px), smoothstep(z1 - px, z1 + px, vBody.z));
    frame = max(frame, 1.0 - smoothstep(0.10, 0.12 + px, rim));
    if (wideK > 0.5) { float q = atan(vSkin.y, vSkin.x + 1e-4) * 2.2282 + 0.5; frame = max(frame, max(seam((0.5 - abs(fract(q) - 0.5)) * 0.4488 * max(vSkin.z, 0.2), 0.055, px), seam((0.5 - abs(fract((vBody.z - uCamoB.w) / 0.95) - 0.5)) * 0.95, 0.06, px))); } }
    vec4 in3 = cabin(vBody.xyz, normalize(vBody.xyz - vEye));
    vec3 seen = in3.a < 0.0 ? vec3(0.0) : in3.rgb * max(in3.a, 0.12); if (in3.a < 0.0) totalEmissiveRadiance += uHaze * (1.0 - frame) * 0.42 * vec3(0.92, 0.98, 1.0);
    col = mix(seen * 0.8 * gloss, uCamoA.rgb * 0.75 * gloss, frame); glassy = 1.0 - frame; clear = glassy;
  }
  diffuseColor.rgb = col;
}`;
// a strip lamp: a soft-edged bar h high; at: from its middle line, along: inside its two ends (metres)
export const STRIP = /* glsl */`
uniform float uStrips; const vec3 STRIP_LIT = vec3(0.16, 0.24, 0.10);
float stripLamp(float at, float along, float h, float px) { float w = max(h, px * 0.9), e = 0.02 + px * 0.6; return h / w * (1.0 - smoothstep(w * 0.5, w * 0.5 + e, abs(at))) * smoothstep(-e, e, along); }`;
export const PAINT_ROUGH = /* glsl */`
roughnessFactor = clamp(mix(mix(mix(roughnessFactor + plateSheen, 0.42, bare), 0.38, steelAt), 0.05, glassy), 0.05, 1.0);`;
export const PAINT_METAL = /* glsl */`
metalnessFactor = mix(mix(mix(metalnessFactor, 0.8, bare), 0.7, steelAt), clear > 0.0 ? 0.0 : 0.75, glassy);`;
// the light finds the plates: the normal leaned by the height of the skin
export const PAINT_NORMAL = /* glsl */`
{ vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float d = dot(sx, r1);
  // (very close, two points of the picture can fall on one place as far as the numbers go: then it is left as it is; and never leaned by more than a third)
  if (abs(d) > 1e-11) { vec3 lean = (dFdx(swells) * r1 + dFdy(swells) * r2) / d * (gl_FrontFacing ? 1.0 : -1.0); float l = length(lean); normal = normalize(normal - lean * min(1.0, 0.33 / max(l, 1e-6))); } }`;

// ---------------------------------------------------------------- crevices
// How open to the sky each corner is, 1 to about 0.35: the shape is laid out in small cells and each corner looks out from its own in
// fourteen directions. Where a wing meets a body, between two engines, behind a scoop, light does not get in, and that is what
// ties the parts of a shape together. (Two or three milliseconds a shape, once.)
const LOOK = []; for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) { const n = Math.abs(x) + Math.abs(y) + Math.abs(z); if (n === 1 || n === 3) LOOK.push([x / Math.sqrt(n), y / Math.sqrt(n), z / Math.sqrt(n)]); }
export function crevices(pos, nor, idx, size = 0.22) {
  let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < pos.length; i++) { const k = i % 3; if (pos[i] < lo[k]) lo[k] = pos[i]; if (pos[i] > hi[k]) hi[k] = pos[i]; }
  size = Math.max(size, (hi[0] - lo[0]) / 150, (hi[2] - lo[2]) / 150); const n = [0, 1, 2].map(k => Math.ceil((hi[k] - lo[k]) / size) + 3), full = new Uint8Array(n[0] * n[1] * n[2]), cell = (x, y, z) => { const i = ((x - lo[0]) / size + 1) | 0, j = ((y - lo[1]) / size + 1) | 0, k = ((z - lo[2]) / size + 1) | 0; return i < 0 || j < 0 || k < 0 || i >= n[0] || j >= n[1] || k >= n[2] ? -1 : (i * n[1] + j) * n[2] + k; };
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3, l = Math.max(Math.hypot(pos[b] - pos[a], pos[b + 1] - pos[a + 1], pos[b + 2] - pos[a + 2]), Math.hypot(pos[c] - pos[a], pos[c + 1] - pos[a + 1], pos[c + 2] - pos[a + 2]), Math.hypot(pos[c] - pos[b], pos[c + 1] - pos[b + 1], pos[c + 2] - pos[b + 2])), m = Math.max(1, Math.ceil(l / size));
    for (let i = 0; i <= m; i++) for (let j = 0; i + j <= m; j++) { const u = i / m, v = j / m, w = 1 - u - v, q = cell(pos[a] * w + pos[b] * u + pos[c] * v, pos[a + 1] * w + pos[b + 1] * u + pos[c + 1] * v, pos[a + 2] * w + pos[b + 2] * u + pos[c + 2] * v); if (q >= 0) full[q] = 1; }
  }
  const out = new Float32Array(pos.length / 3);
  for (let i = 0; i < out.length; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], nx = nor[i * 3], ny = nor[i * 3 + 1], nz = nor[i * 3 + 2]; let open = 0, all = 0;
    for (const d of LOOK) {
      const f = d[0] * nx + d[1] * ny + d[2] * nz; if (f < 0.15) continue; all += f; let s = 1;
      for (let r = 2; r <= 8; r += r < 4 ? 1 : 2) { const q = cell(x + (nx * 0.9 + d[0] * r) * size, y + (ny * 0.9 + d[1] * r) * size, z + (nz * 0.9 + d[2] * r) * size); if (q < 0) break; if (full[q]) { s = r < 3 ? 0.1 : r / 11; break; } }
      open += f * s;
    }
    out[i] = all ? 0.3 + 0.7 * open / all : 1;
  }
  return out;
}
