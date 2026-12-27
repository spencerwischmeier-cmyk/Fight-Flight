// The cockpit as it is seen from OUTSIDE, through the glass (round 21). The body's skin runs on under the canopy, and there it was painted black: a pilot's head and shoulders
// stood on a black table. Now that patch of skin is a window: the shader follows each line of sight on down into a tub that is not there and finds the consoles with
// their switches, the side walls, the panel with its screens, the seat, and the pilot's own chest, arms and legs under the shoulders that are. The sun comes in over the sill
// and reaches as far down as it would. No triangle, no picture, no draw call, and nothing is worked out for any other dot of the skin.
//
// All in metres from the middle of the pilot's helmet (`anchors.head`), nose toward -Z. Two in a row: the second place is the same tub again, further aft; side by side (qm88):
// its mirror image. The painter marks the opening by an alpha of 0.3 on the colour sheet (`openWell`, jet-paint.js); from the seat itself it is cut out as before.
import * as THREE from 'three';

export const tubPlace = () => ({ at: { value: new THREE.Vector4(0, 0.86, -4.8, 0.42) }, more: { value: new THREE.Vector4(0, 0, 0.24, 0) }, eye: { value: new THREE.Vector3(0, 9, 9) }, hand: { value: new THREE.Vector3() }, crew: { value: 1 }, sun: { value: new THREE.Vector3(0, 1, 0) } });

// Where an aircraft's tub lies: its helmet, how wide the opening is, a second seat behind the first (metres aft) or beside it
export function fitTub(U, model) {
  const H = model.anchors.head ?? model.anchors.eye, well = model.paint?.well, wide = well?.length ? Math.max(...well.map(q => Math.abs(q[0]))) : 0.42, P = model.parts.pilot;
  let aft = 0; if (P) { if (!P.boundingBox) P.computeBoundingBox(); const long = P.boundingBox.max.z - P.boundingBox.min.z; if (long > 1) aft = long - 0.46; }
  U.at.value.set(Math.abs(H.x), H.y, H.z, wide * 0.94); U.more.value.set(aft, 0, 0.24, 0);
}

export const TUB_PARS = /* glsl */`
uniform vec4 uTubAt, uTubMore; uniform vec3 uTubEye, uTubSun, uTubHand; uniform float uTubCrew;      // (uTubCrew: 1 with somebody in the seat, 0 an empty one, as in the hangar) (uTubHand: the stick to the right and back, -1 to 1, and the throttle, 0 to 1) the helmet and half the opening's width; metres to a seat behind, how brightly the screens glow, half the seat's width, how dark it is; the camera and the way to the sun, in the aircraft's own coordinates
// a box in the way of the line of sight: nearer than what was found so far?
bool tubBox(vec3 ro, vec3 inv, vec3 c, vec3 h, inout float t, inout vec3 n) {
  vec3 a = (c - ro) * inv, b = h * abs(inv), t0 = a - b, t1 = a + b; float near = max(max(t0.x, t0.y), t0.z), far = min(min(t1.x, t1.y), t1.z);
  if (near > far || far < 0.0 || max(near, 0.0) >= t) return false;
  t = max(near, 0.0); n = near < 0.0 ? vec3(0.0, 1.0, 0.0) : -sign(inv) * step(t0.yzx, t0.xyz) * step(t0.zxy, t0.xyz); return true;
}
// ...and something round: his chest, an arm, a thigh
bool tubEgg(vec3 ro, vec3 rd, vec3 c, vec3 h, inout float t, inout vec3 n) {
  vec3 o = (ro - c) / h, d = rd / h; float C = dot(o, o) - 1.0; if (C < 0.0) { if (t <= 0.0) return false; t = 0.0; n = normalize(o / h); return true; }
  float A = dot(d, d), B = dot(o, d), D = B * B - A * C; if (D < 0.0 || B > 0.0) return false;
  float s = (-B - sqrt(D)) / A; if (s >= t) return false; t = s; n = normalize((o + d * s) / h); return true;
}
// what is seen of the cockpit at a place of the opening: its colour, and how much of the sun and of the sky that fall on the opening get there; w: what shines by itself
vec3 tubLook(vec3 p, float px, out float sunny, out float open, out vec3 glow) {
  vec3 ro = p - uTubAt.xyz, eye = uTubEye - uTubAt.xyz, L = uTubSun; glow = vec3(0.0);
  ro.x = p.x; eye.x = uTubEye.x; float lo = -uTubAt.w, hi = uTubAt.w;
  if (uTubAt.x > 0.05) { float s = p.x < 0.0 ? -1.0 : 1.0; ro.x = s * p.x - uTubAt.x; eye.x = s * eye.x - uTubAt.x; L.x *= s; lo = 0.04 - uTubAt.x; hi = uTubAt.w - uTubAt.x; }
  bool second = uTubMore.x > 0.5 && ro.z > uTubMore.x - 0.86; if (second) { ro.z -= uTubMore.x; eye.z -= uTubMore.x; }
  vec3 rd = normalize(ro - eye), inv = 1.0 / (rd + vec3(1e-5) * (step(0.0, rd) * 2.0 - 1.0)), n = vec3(0.0, 1.0, 0.0), c = vec3(0.045, 0.047, 0.05);
  float top = ro.y, z0 = -0.98, z1 = 0.5, fine = 1.0 - smoothstep(0.007, 0.02, px); vec3 h = ro;
  float edge = min(min(ro.x - lo, hi - ro.x), min(ro.z - z0, z1 - ro.z));
  sunny = 1.0; open = 1.0;
  if (edge < 0.0) {      // the deck round the tub: its rim worn, behind the seat a shelf in bays, a box of radio in some of them, a loom along the middle
    if (ro.z > z1) { vec2 g = vec2(ro.x * 4.6 + 0.5, (ro.z - z1) * 4.2), k = floor(g), f = fract(g); float own = fract(sin(dot(k, vec2(12.99, 78.23))) * 43758.5), in1 = smoothstep(0.0, 0.05, min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y)) - 0.09);
      c *= mix(0.95, mix(0.55, own > 0.45 ? 1.9 : 0.85, in1), fine); c *= 1.0 + 0.9 * fine * smoothstep(0.014, 0.008, abs(ro.x - 0.03 * sin(ro.z * 9.0))); }
    return c * (1.45 + 0.6 * smoothstep(-0.03, -0.012, edge));
  }
  // the tub's own walls, its floor, the panel ahead and the bulkhead behind
  vec3 way = (mix(vec3(lo, -1.12, z0), vec3(hi, 9.0, z1), step(0.0, rd)) - ro) * inv; float t = min(min(way.x, way.y), way.z); int what = t == way.x ? 0 : t == way.y ? 1 : 2;
  n = what == 0 ? vec3(-sign(rd.x), 0.0, 0.0) : what == 1 ? vec3(0.0, 1.0, 0.0) : vec3(0.0, 0.0, -sign(rd.z));
  float side = uTubMore.z; bool hit;      // (a pair is always asked both: the second may stand before the first)
  hit = tubBox(ro, inv, vec3(lo + 0.07, -0.87, -0.40), vec3(0.10, 0.25, 0.60), t, n); hit = tubBox(ro, inv, vec3(hi - 0.07, -0.87, -0.40), vec3(0.10, 0.25, 0.60), t, n) || hit; if (hit) what = 3;
  if (tubBox(ro, inv, vec3(0.0, -0.66, 0.37), vec3(side * 0.8, 0.50, 0.13), t, n)) what = 4;
  if (tubBox(ro, inv, vec3(0.0, -0.98, -0.05), vec3(side, 0.14, 0.40), t, n)) what = 4;
  float handZ = 0.0;
  if (uTubCrew > 0.5) {
  hit = tubEgg(ro, rd, vec3(-0.112, -0.74, -0.30), vec3(0.088, 0.092, 0.46), t, n); hit = tubEgg(ro, rd, vec3(0.112, -0.74, -0.30), vec3(0.088, 0.092, 0.46), t, n) || hit; if (hit) what = 5;
  // (round 22: his right arm goes with the stick, his left with the throttle; the head behind them looks into the turn: pilot-suit.js. A second seat's hands lie still)
  vec3 stick = vec3(0.045 * uTubHand.x, 0.012 * uTubHand.y, 0.055 * uTubHand.y), power = vec3(0.0, 0.0, 0.045 - 0.10 * uTubHand.z); if (second) stick = power = vec3(0.0);
  hit = tubEgg(ro, rd, vec3(-0.252, -0.555, -0.25) + power, vec3(0.047, 0.052, 0.29), t, n); handZ = hit ? power.z : stick.z; hit = tubEgg(ro, rd, vec3(0.232, -0.555, -0.25) + stick, vec3(0.047, 0.052, 0.29), t, n) || hit; if (hit) what = 6;
  if (tubBox(ro, inv, vec3(0.232, -0.60, -0.555) + stick * 1.25, vec3(0.017, 0.085, 0.021), t, n)) what = 8; if (tubBox(ro, inv, vec3(-0.262, -0.585, -0.555) + power, vec3(0.036, 0.030, 0.045), t, n)) what = 8;
  hit = tubEgg(ro, rd, vec3(-0.272, -0.43, -0.01), vec3(0.058, 0.20, 0.064), t, n); hit = tubEgg(ro, rd, vec3(0.272, -0.43, -0.01), vec3(0.058, 0.20, 0.064), t, n) || hit; if (hit) what = 5;
  if (tubEgg(ro, rd, vec3(0.0, -0.56, 0.0), vec3(0.205, 0.42, 0.145), t, n)) what = 7;
  }
  h = ro + rd * t;
  vec3 suit = vec3(0.15, 0.165, 0.105) * (0.86 + 0.14 * sin(h.y * 61.0 + h.x * 23.0) * fine);
  if (what == 0) { c = vec3(0.105, 0.115, 0.115) * (1.0 - 0.45 * smoothstep(0.012, 0.0, abs(h.y + 0.47)) * fine); c *= 1.0 - 0.5 * smoothstep(0.01, 0.0, abs(fract(h.z * 3.1) - 0.5) / 3.1) * fine; }
  else if (what == 1) c = vec3(0.035);
  else if (what == 2) {
    c = vec3(0.05, 0.052, 0.055);
    if (rd.z < 0.0) { vec2 q = vec2(h.x, h.y + 0.50), a = abs(vec2(mod(q.x + 0.09, 0.18) - 0.09, q.y)); float pane = step(max(a.x - 0.072, a.y - 0.085), 0.0) * step(abs(q.x), 0.27); c = mix(c, vec3(0.012, 0.02, 0.022), pane); glow = pane * vec3(0.05, 0.16, 0.11) * (0.5 + 0.5 * step(0.5, fract(q.y * 23.0))); }
  } else if (what == 3) {
    // (switches, knobs and guards in rows, plates with a line between them; from further off their average)
    c = vec3(0.04, 0.042, 0.045);
    if (n.y > 0.5) { vec2 g = h.xz * 34.0, k = floor(g), f = fract(g) - 0.5; float own = fract(sin(dot(k, vec2(12.99, 78.23))) * 43758.5), dot1 = step(0.55, own) * smoothstep(0.36, 0.26, length(f)); vec3 cap = own > 0.965 ? vec3(0.45, 0.05, 0.03) : own > 0.93 ? vec3(0.5, 0.36, 0.05) : vec3(0.26); c = mix(vec3(0.062), mix(c, cap, dot1), fine); c *= 1.0 - 0.6 * smoothstep(0.03, 0.0, abs(fract(h.z * 6.3) - 0.5)) * fine; }
  } else if (what == 4) {
    c = h.y > -0.8 ? vec3(0.052, 0.054, 0.05) : vec3(0.085, 0.09, 0.06);
    // (an empty seat is looked at: its cushions in their frame, stitched across, the harness laid out over them and its round buckle)
    if (uTubCrew < 0.5) { bool pan = n.y > 0.5 && h.y < -0.8, back = n.z < -0.5 && h.y > -0.86; float in1 = smoothstep(0.0, 0.012, side - 0.035 - abs(h.x));
      if (pan || back) { float along = pan ? h.z : h.y; c = mix(vec3(0.05, 0.052, 0.054), vec3(0.078, 0.084, 0.056) * (1.0 - 0.4 * fine * smoothstep(0.006, 0.0, abs(fract(along * 7.0) - 0.5) / 7.0)), in1);
        float web = back ? smoothstep(0.024, 0.018, abs(abs(h.x) - 0.085)) : smoothstep(0.024, 0.018, abs(h.z + 0.08 + 0.25 * abs(h.x))); c = mix(c, vec3(0.30, 0.29, 0.24), web * in1);
        if (pan) c = mix(c, vec3(0.34, 0.35, 0.36), smoothstep(0.036, 0.030, length(vec2(h.x, h.z + 0.08)))); } }
  }
  else if (what == 5) c = suit * (1.0 - 0.5 * smoothstep(0.03, 0.0, abs(h.z + 0.40)));      // (the strap round the thigh)
  else if (what == 6) c = h.z < -0.43 + handZ ? vec3(0.05, 0.055, 0.045) : suit;                          // (gloves)
  else if (what == 8) c = vec3(0.026);      // (the stick's grip and the throttle's)
  else { float strap = smoothstep(0.022, 0.016, abs(abs(h.x) - 0.085)); c = mix(suit, vec3(0.34, 0.325, 0.27), strap); c = mix(c, vec3(0.06, 0.065, 0.05), smoothstep(0.02, 0.03, h.y + 0.62 - 0.5 * abs(h.x)) * (1.0 - strap) * 0.55); }      // (harness over the vest)
  // (after dark the instruments light him from ahead, as they do the shoulders above: pilot-suit.js)
  glow = glow * uTubMore.y + uTubMore.w * vec3(0.016, 0.039, 0.026) * (what >= 5 && what < 8 ? 0.45 + 0.55 * max(0.0, dot(n, vec3(0.0, 0.35, -0.94))) : what == 3 ? 0.5 + 2.2 * max(0.0, c.r - 0.15) : 0.3);
  // how much of the light that falls on the opening gets down there
  float deep = max(top - h.y, 0.0); open = (0.42 + 0.58 * (0.5 + 0.5 * n.y)) * exp(-1.5 * deep);
  if (L.y > 0.03) { vec3 q = h + L * (deep / L.y); sunny = max(dot(n, L), 0.0) / max(L.y, 0.25) * smoothstep(lo - 0.01, lo + 0.03, q.x) * smoothstep(hi + 0.01, hi - 0.03, q.x) * smoothstep(z0 - 0.02, z0 + 0.03, q.z); if (uTubCrew > 0.5 && what != 7 && what != 6 && abs(q.x) < 0.2 && q.z > -0.14 && deep > 0.05) sunny *= 0.1; }
  else sunny = 0.0;
  return c;
}`;

// The skin learns to look in (after every other change to its shader: it only adds to what stands there)
export function withTub(m, U) {
  const first = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => {
    first?.call(m, sh, r); sh.uniforms.uTubAt = U.at; sh.uniforms.uTubMore = U.more; sh.uniforms.uTubEye = U.eye; sh.uniforms.uTubSun = U.sun; sh.uniforms.uTubHand = U.hand; sh.uniforms.uTubCrew = U.crew;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + TUB_PARS)
      .replace('#include <map_fragment>', '#include <map_fragment>\nbool inTub = diffuseColor.a < 0.45;')
      // (half white, no metal: what falls on it is then known, and is dealt out below)
      .replace('#include <lights_physical_fragment>', 'if (inTub) { diffuseColor.rgb = vec3(0.5); metalnessFactor = 0.0; roughnessFactor = 1.0; }\n#include <lights_physical_fragment>')
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
if (inTub) { float sunny, open; vec3 glow, c = tubLook(vHurtAt, skinPx, sunny, open, glow) * 2.0;
  reflectedLight.directDiffuse *= c * sunny; reflectedLight.indirectDiffuse *= c * open; reflectedLight.directSpecular = reflectedLight.indirectSpecular = vec3(0.0); totalEmissiveRadiance += glow; }`);
  };
  m.customProgramCacheKey = () => key + '-tub';
  return m;
}
