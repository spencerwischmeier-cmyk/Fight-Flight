// How the Morrow's deck is drawn from close by (src/carrier-deck.js says when): the skin of the flight deck, worked out where it
// is looked at (metres of the ship's own; one photograph of worn non-skid and the game's noise sheet over it), everything that
// stands on it, and the people. Three shaders that share one sort of light: the same sun, sky and haze as the land's.
import * as THREE from 'three';
import { FAR_PARS } from './effects.js';
import { DECK, MAST_DOWN, MAST_GLSL } from './carrier-shape.js';
import { AIR_GLSL } from './air.js';
import { HELI } from './carrier-heli.js';

const f = x => Number(x).toFixed(4), K = 1 / Math.cos(DECK.angle), along = z => (DECK.run.z0 - z) * K;
export const MASK = { x0: -46, z0: -154, w: 84, l: 308 };          // what the sheet of shadows covers, in metres

export const PARS = /* glsl */`
precision highp sampler2D;
uniform sampler2D uSkyLut, uNoise, uMask; uniform vec3 uSunDir, uSunE, uAmb, uHaze, uSunShip, uFireAt; uniform vec2 uSunAz; uniform float uLights, uWet, uTime, uFire, uFar;
varying vec3 vShip, vW;
${FAR_PARS}
vec3 skyLut(vec3 d) {
  float e = asin(clamp(d.y, 0.0, 1.0)), v = sqrt(e * 0.63661977);
  float u = acos(clamp(dot(d.xz, uSunAz) * inversesqrt(max(dot(d.xz, d.xz), 1e-10)), -1.0, 1.0)) * 0.31830989;
  return texture2D(uSkyLut, vec2(u * (127.0 / 128.0) + 0.5 / 128.0, v * (63.0 / 64.0) + 0.5 / 64.0)).rgb;
}
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
// the sun's glint on something this rough, and how much of the sky it gives back at this slant
float glint(vec3 N, vec3 V, float r) { vec3 H = normalize(V + uSunDir); float a = r * r, nh = max(dot(N, H), 0.0), d = nh * nh * (a * a - 1.0) + 1.0, nl = max(dot(N, uSunDir), 0.0), nv = max(dot(N, V), 0.05), k = a * 0.5; return a * a / (3.1416 * d * d) * nl / (4.0 * (nl * (1.0 - k) + k) * (nv * (1.0 - k) + k)) * 0.05; }
// how much of a block hides the way r from o: none to all of it over a hand's breadth at its edges, so that no edge is a stair
float stands(vec3 o, vec3 r, vec3 lo, vec3 hi) { vec3 a = (lo - o) / r, b = (hi - o) / r, m = min(a, b), n = max(a, b); float t0 = max(max(m.x, m.y), m.z), t1 = min(min(n.x, n.y), n.z); return clamp((t1 - max(t0, 0.0)) * 0.7, 0.0, 1.0); }
float slant(float nv, float r, float f0) { return f0 + (max(1.0 - r, f0) - f0) * pow(clamp(1.0 - nv, 0.0, 1.0), 5.0); }
uniform float uHazeB; ${AIR_GLSL}vec3 hazed(vec3 col) {
  float dist = length(vW - cameraPosition); vec4 cl = texture2D(uCloudTex, gl_FragCoord.xy / uVeilRes);
  return mix(mix(uHaze, col, airLeft(uHazeB * dist * airShare(cameraPosition.y, vW.y), dist)), cl.rgb / max(1.0 - cl.a, 0.2), cloudInFront(dist));
}
// after dark: yellow floodlights along the island, a white one at the catapult, and the burner of whoever stands on it
vec3 lamplight(vec3 p, vec3 N) {
  vec3 l = vec3(0.0);
  if (uLights > 0.3) {
    for (int i = 0; i < 4; i++) { vec3 d = vec3(21.0, 29.5, 6.0 + 13.0 * float(i)) - p; float q = dot(d, d); l += vec3(1.0, 0.60, 0.23) * max(dot(N, d) / sqrt(q) + 0.12, 0.0) * 400.0 / (q + 210.0); }
    vec3 d = vec3(20.5, 28.0, -30.0) - p; float q = dot(d, d); l += vec3(1.0, 0.86, 0.66) * max(dot(N, d) / sqrt(q) + 0.12, 0.0) * 950.0 / (q + 420.0);
    // and red ones low over the parked aircraft aft and forward of the island: a red light leaves the eye used to the dark
    if (uLights > 0.95) { vec3 red1 = vec3(1.7, 0.09, 0.035) * smoothstep(0.95, 1.0, uLights); d = vec3(24.0, 27.0, 58.0) - p; q = dot(d, d); l += red1 * max(dot(N, d) / sqrt(q) + 0.12, 0.0) * 440.0 / (q + 340.0); d = vec3(24.0, 27.0, -40.0) - p; q = dot(d, d); l += red1 * max(dot(N, d) / sqrt(q) + 0.12, 0.0) * 440.0 / (q + 340.0); }      // (only when it is truly dark: by a storm's grey daylight they made a pink wall)
  }
  l *= uLights * uLights * 0.72;
  if (uFire > 0.0) { vec3 d = uFireAt - p; float q = dot(d, d); l += uFire * vec3(1.0, 0.46, 0.16) * max(dot(N, d) / sqrt(q) + 0.25, 0.0) * 60.0 / (q + 9.0); }
  return l;
}`;

// ---------------------------------------------------------------- the skin
export const SKIN_VERT = /* glsl */`
attribute vec2 aEdge; varying vec3 vShip, vW; varying vec2 vEdge;
void main() { vShip = position; vEdge = aEdge; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;

export const SKIN_FRAG = /* glsl */`${PARS}
uniform sampler2D uPhoto; uniform mat3 uTurn; uniform vec4 uTow, uWingAt; uniform vec2 uHinge; uniform float uHas; uniform vec4 uJet; uniform vec3 uJetSize;
varying vec2 vEdge;
#define BAR(d, h, w) (clamp(((h) - abs(d)) / (w) + 0.5, 0.0, 1.0) * min(1.0, 2.0 * (h) / (w)))
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float boxd(vec2 p, vec2 b) { vec2 d = abs(p) - b; return max(d.x, d.y); }
void main() {
  vec2 p = vShip.xz; vec3 toEye = cameraPosition - vW; float dist = length(toEye); vec3 V = toEye / dist;
  vec2 rel = p - vec2(${f(DECK.run.x0)}, ${f(DECK.run.z0)}), sc = vec2(${f(Math.sin(DECK.angle))}, ${f(Math.cos(DECK.angle))});
  float u = -dot(rel, sc), v = rel.x * sc.y - rel.y * sc.x, av = abs(v);
  float wx = fwidth(p.x) + 1e-4, wz = fwidth(p.y) + 1e-4, wu = fwidth(u) + 1e-4, wv = fwidth(v) + 1e-4, px = max(wx, wz);
  float onRun = clamp((u + 3.0) / wu, 0.0, 1.0) * clamp((209.0 - u) / wu, 0.0, 1.0), inRun = onRun * smoothstep(17.0, 12.0, av);
  // ---- the coat: noise from a hand's breadth to half the ship
  vec4 nA = texture2D(uNoise, p / 61.0), nB = texture2D(uNoise, vec2(u, v) / vec2(19.0, 7.3) + 0.31), nC = texture2D(uNoise, p.yx / 2.7);
  float broad = nA.r * 0.6 + nA.g * 0.4, mid = nB.r * 0.55 + nB.g * 0.45, fine = nC.g * 0.5 + nC.b * 0.5;
  vec3 base = vec3(0.037, 0.0388, 0.0408);
  // laid in lanes with a roller, and mended in rectangles of newer, darker coat that nobody lined up
  vec2 cell = vec2(floor((p.x + 60.0) / 11.0), 0.0); float push = 9.0 * hash(cell.xx); cell.y = floor((p.y + push) / 17.0); float h1 = hash(cell), h2 = hash(cell + 7.7), h3 = hash(cell + 3.1);
  vec2 inCell = vec2(p.x + 60.0, p.y + push) - (cell + 0.5) * vec2(11.0, 17.0); float turn = (h3 - 0.5) * 0.16; inCell += turn * vec2(-inCell.y, inCell.x);
  float fresh = step(0.60, h1) * (0.35 + 0.65 * hash(cell + 5.9)) * smoothstep(-0.06 - px, 0.10 + px, -boxd(inCell - (vec2(h2, h3) - 0.5) * vec2(5.0, 6.0), vec2(0.9 + 2.0 * h2, 1.2 + 4.2 * h3 * h3)) + 0.24 * (mid - 0.5));
  float lane = hash(vec2(floor(p.x / 0.92), floor(p.y / 23.0)));
  // worn: along the run, up to the catapult, and where aircraft are pushed about
  float trod = clamp(inRun * (0.45 + 0.55 * exp(-(u - 84.0) * (u - 84.0) / 2116.0)) + 0.6 * exp(-(p.x - 9.0) * (p.x - 9.0) / 25.0) * step(p.y, -18.0) + 0.35 * smoothstep(0.42, 0.62, broad), 0.0, 1.0) * (1.0 - 0.8 * fresh);
  float scuff = 0.0, tooth = 0.0;
  if (uHas > 0.0) {
    // (from the photograph the grain only, at its true size: the picture less its own blur. Its scrapes run along x and are laid along the way
    // aircraft come in; taken again three times as big and turned, they show only where the large noise lets them: no repeat to be seen)
    vec2 q = vec2(u, v) / 3.0; vec3 a = texture2D(uPhoto, q).rgb, soft_ = textureLod(uPhoto, q, 6.0).rgb; vec3 grain = clamp(a / max(soft_, 0.02), 0.35, 1.9);
    vec3 b = texture2D(uPhoto, vec2(u * 0.985 + v * 0.17, v * 0.985 - u * 0.17) / 10.3 + 0.37).rgb; float l = dot(b, vec3(0.33));
    scuff = smoothstep(0.17, 0.44, l) * smoothstep(0.40, 0.60, 0.6 * nA.b + 0.4 * mid + 0.12 * trod); tooth = dot(grain, vec3(0.33)) - 1.0; float seen_ = clamp(1.25 - px * 11.0, 0.12, 1.0); tooth *= seen_; base *= mix(vec3(1.0), grain, 0.85 * seen_); base *= 0.82 + 1.3 * min(l, 0.2);
  }
  base *= (0.62 + 0.76 * broad) * (0.80 + 0.40 * mid) * (0.86 + 0.28 * lane) * (0.8 + 0.4 * mix(0.5, fine, clamp(1.4 - px * 9.0, 0.0, 1.0)));
  base *= mix(1.0, 0.64, fresh);
  base = mix(base, base * vec3(1.45, 1.48, 1.5) + 0.009, trod * smoothstep(0.42, 0.66, mid));
  base += vec3(0.15, 0.152, 0.15) * scuff * (0.05 + 0.40 * trod) * (1.0 - fresh);
  // salt left as the spray dries, and rust that has crept out of every fitting
  base = mix(base, vec3(0.115, 0.12, 0.122), 0.42 * smoothstep(0.55, 0.74, nA.g * 0.5 + nB.b * 0.5) * (1.0 - fresh));
  base = mix(base, vec3(0.105, 0.052, 0.026), 0.45 * smoothstep(0.66, 0.8, nC.r * 0.45 + nB.a * 0.55));
  // plates under the coat: one can just see where they are welded
  { float s = max(BAR(mod(p.x + 1.4, 3.05) - 1.525, 0.012, wx * 1.5), BAR(mod(p.y, 9.15) - 4.575, 0.014, wz * 1.5)); base *= 1.0 - 0.34 * s; }
  // ---- oil: drips where they are parked, trails where they were towed
  float drip = smoothstep(0.60, 0.70, nB.g * 0.4 + nC.b * 0.6) * smoothstep(0.46, 0.6, nA.a), spill = smoothstep(0.63, 0.72, nA.b * 0.55 + nB.r * 0.45); base *= 1.0 - 0.6 * drip * (1.0 - inRun); base *= 1.0 - 0.45 * spill;
  float shine = 0.7 * spill + 0.5 * drip;
  // ---- rubber: hundreds of streaks, none quite straight, thickest where the wheels come down
  float sway = 0.5 * sin(u * 0.043) + 0.35 * sin(u * 0.017 + 2.0);
  float rub = 0.0;
  if (av < 16.5 && u > -6.0 - 2.0 * wu && u < 212.0 + 2.0 * wu) {      // (round 29: whatever lies in one place is asked for there and nowhere else. Every margin is wider than the thing by more than a point)
  float s1 = texture2D(uNoise, vec2((v + sway) * 0.71, u * 0.0041)).r, s2 = texture2D(uNoise, vec2((v - sway * 0.6) * 0.33 + 0.4, u * 0.0063 + 0.2)).g, s3 = texture2D(uNoise, vec2((v + 0.02 * u) * 0.52, u * 0.0095 + 0.7)).b;
  float where = exp(-pow((av - 1.9) / 1.5, 2.0)) + 0.8 * exp(-v * v / 22.0), when = exp(-pow((u - 78.0) / 40.0, 2.0)) + 0.16;
  rub = clamp(where * when * (0.62 * smoothstep(0.47, 0.58, s1) + 0.56 * smoothstep(0.49, 0.62, s2) + 0.5 * smoothstep(0.51, 0.6, s3) + 0.26), 0.0, 1.0) * onRun;
  }
  // aircraft swung round on one wheel: arcs by the shield and at the foot of the island
  for (int i = 0; i < 3; i++) { vec2 c = i == 0 ? vec2(15.0, -14.0) : i == 1 ? vec2(4.0, 6.0) : vec2(12.0, 46.0); float r = length(p - c), R = i == 0 ? 7.5 : i == 1 ? 9.5 : 8.2; if (r < R - 1.0 - px || r > R + 5.0 + px) continue; r += 0.5 * (nA.g - 0.5) + 0.25 * sin(p.x * 0.31 + p.y * 0.17); if (abs(r - R) > 0.2 + px && abs(r - R - 3.6) > 0.2 + px) continue; rub = max(rub, 0.42 * (BAR(r - R, 0.15, px) + 0.7 * BAR(r - R - 3.6, 0.13, px)) * (0.45 + 0.9 * nC.g) * smoothstep(0.46, 0.66, nA.r + 0.35 * sin(atan(p.y - c.y, p.x - c.x) + float(i) * 2.0))); }
  // ---- the paint
  float worn = smoothstep(0.30, 0.52, 0.5 * fine + 0.5 * mid + 0.10 + 0.25 * tooth), white = 0.0, yellow = 0.0, red = 0.0;
  worn *= 1.0 - 0.55 * scuff; worn *= 0.45 + 0.55 * smoothstep(0.36, 0.56, 0.45 * nC.r + 0.35 * nB.b + 0.2 * nA.r + 0.10); float grime = (0.62 + 0.5 * mid) * (0.72 + 0.5 * nC.a) * (1.0 + 0.5 * tooth) * (1.0 - 0.35 * spill);
  // (laid by hand along a string: their edges wander by a finger or two, and where wheels turn or the coat has lifted there is little left of them)
  float wob = 0.10 * (nC.g - 0.5) + 0.12 * (nB.r - 0.5), gone = smoothstep(0.50, 0.66, nB.b * 0.5 + nA.a * 0.3 + nC.b * 0.2);
  if (onRun > 0.0) {
  white = max(white, BAR(av - 12.6 + wob, 0.42, wv) * onRun);
  white = max(white, BAR(v + wob, 0.42, wv) * onRun * step(0.42, fract(u / 15.0)));
  white = max(white, BAR(av - 4.6 + wob, 0.23, wv) * onRun);
  white = max(white, clamp((3.6 - abs(u - 9.0)) / wu + 0.5, 0.0, 1.0) * step(av, 11.4) * step(1.0, av) * BAR(fract(v / 1.9) * 1.9 - 0.95, 0.52, wv));
  float foul = v + wob - 16.2 - 0.09 * max(0.0, 40.0 - u), foulOn = onRun * clamp((196.0 - u) / wu, 0.0, 1.0), check = step(0.5, fract(u / 6.0));
  white = max(white, BAR(foul, 0.36, wv) * foulOn * check); red = max(red, BAR(foul, 0.36, wv) * foulOn * (1.0 - check));
  }
  // yellow lines to steer by: from the run to the catapult's foot, along the island, and a bar where the nose wheel stands
  { float tx = 9.0 + 9.0 * smoothstep(-22.0, 34.0, p.y), on = step(-41.0, p.y) * step(p.y, 58.0); yellow = max(yellow, BAR((p.x - tx) * 0.98, 0.10, wx) * on * step(0.12, fract(p.y / 7.0))); yellow = max(yellow, BAR(p.x - 20.4, 0.16, wx) * step(p.y, 58.0) * step(-34.0, p.y)); }
  if (abs(p.y + 49.3) < 0.2 + wz) yellow = max(yellow, BAR(p.y + 49.3, 0.09, wz) * BAR(p.x - 9.0, 1.5, wx));
  float cz = clamp((-40.0 - p.y) / wz, 0.0, 1.0) * clamp((p.y + 147.0) / wz, 0.0, 1.0), c1 = p.x - ${f(DECK.cat.x)}, c2 = p.x + 8.0, cc = min(abs(c1), abs(c2));
  if (cz > 0.0) white = max(white, cz * BAR(cc - 1.55 + 0.4 * wob, 0.10, wx));
  // where nobody may stand while it fires: a red and white line each side
  if (p.y < -47.0) { float g = BAR(abs(c1) - 7.0 + 0.6 * wob, 0.12, wx) * step(-113.0, p.y) * step(p.y, -48.0), k = step(0.5, fract(p.y / 3.0)); white = max(white, g * k); red = max(red, g * (1.0 - k)); }
  // numbered spots: a ring and a bar
  if (p.x > 15.6 - px && p.x < 20.5 + px && (p.y > -38.0 - px && p.y < -6.0 + px || p.y > 101.0 - px && p.y < 131.0 + px)) for (int i = 0; i < 6; i++) { vec2 c = i < 3 ? vec2(19.6, -37.0 + 15.0 * float(i)) : vec2(16.5, 102.0 + 14.0 * float(i - 3)); float r = length(p - c); white = max(white, BAR(r - 0.62, 0.07, px) + BAR(p.x - c.x, 0.06, wx) * step(abs(p.y - c.y), 0.34)); }
  // the ship's number, big, between the catapults at the bow, to be read on the way in
  if (abs(p.x - 0.2) < 6.0 + px && abs(p.y + 134.5) < 7.0 + px) { vec2 q = (p - vec2(0.2, -134.5)) / 0.9; float one = -boxd(q + vec2(3.1, 0.0), vec2(0.85, 6.2)); vec2 r = q - vec2(2.1, -2.9); float ring = 0.85 - abs(length(r * vec2(1.0, 0.92)) - 2.5), tail = -boxd(q - vec2(3.75, 1.5), vec2(0.85, 4.7)), foot = -boxd(q - vec2(2.2, 5.4), vec2(2.4, 0.8)); white = max(white, 0.86 * clamp(max(max(one, ring), max(tail, foot)) / px + 0.5, 0.0, 1.0)); }
  // lifts: a gap one can see down, a steel lip, and yellow and black round it
  float lift = 0.0;
  for (int i = 0; i < 2; i++) { float rim = boxd(p - (i == 0 ? vec2(27.4, -39.0) : vec2(-34.0, 58.0)), i == 0 ? vec2(6.0, 9.5) : vec2(5.0, 9.5)); if (abs(rim) > 0.8 + px) continue; float s = step(0.5, fract((p.x + p.y) / 1.7)); yellow = max(yellow, BAR(rim - 0.45, 0.26, px) * s); base *= 1.0 - 0.7 * BAR(rim - 0.45, 0.26, px) * (1.0 - s); lift = max(lift, BAR(rim, 0.05, px)); base = mix(base, vec3(0.10), 0.7 * BAR(rim + 0.13, 0.08, px)); }
  { float rim = boxd(p - vec2(28.7, 73.0), vec2(7.6, 11.0)); if (abs(rim) < 0.8 + px) yellow = max(yellow, BAR(rim - 0.5, 0.2, px) * step(0.5, fract((p.x + p.y) / 1.7))); }
  // hatches and flush covers, each with its rim, let into the deck here and there
  { vec2 hc = floor(p / vec2(8.3, 13.7)); float hh = hash(hc + 4.4); if (hh >= 0.62) { vec2 q = p - (hc + 0.25 + 0.5 * vec2(hash(hc + 1.0), hash(hc + 2.0))) * vec2(8.3, 13.7); float b = boxd(q, hh > 0.86 ? vec2(0.55, 0.8) : vec2(0.34)), has = step(0.62, hh) * (1.0 - inRun * step(av, 11.0)) * (1.0 - smoothstep(5.0, 1.0, abs(c1)) * step(p.y, -18.0));
    base = mix(base, vec3(0.085, 0.09, 0.095) * (0.8 + 0.5 * fine), has * clamp(-b / px, 0.0, 1.0) * 0.75); base *= 1.0 - 0.85 * has * BAR(b, 0.02, px); vec2 bolt = abs(abs(q) - (hh > 0.86 ? vec2(0.48, 0.73) : vec2(0.27))); base *= 1.0 - 0.6 * has * (1.0 - smoothstep(0.02, 0.03 + px, length(bolt))) * clamp(1.0 - px * 9.0, 0.0, 1.0); } }
  // the paint goes on, thin and chipped, and the rubber over it
  if (white > 0.0) base = mix(base, vec3(0.42, 0.42, 0.395) * grime * (1.0 - 0.25 * trod * smoothstep(0.4, 0.6, broad)), clamp(white, 0.0, 1.0) * (0.22 + 0.72 * worn) * (1.0 - 0.62 * gone));
  if (yellow > 0.0) base = mix(base, vec3(0.50, 0.29, 0.025) * grime, clamp(yellow, 0.0, 1.0) * (0.22 + 0.72 * worn) * (1.0 - 0.62 * gone));
  if (red > 0.0) base = mix(base, vec3(0.25, 0.026, 0.018) * grime, clamp(red, 0.0, 1.0) * (0.22 + 0.72 * worn) * (1.0 - 0.62 * gone));
  base *= 1.0 - 0.80 * rub; float rough = 0.80 - 0.18 * rub - 0.35 * shine;
  // ---- the catapults: steel plates down the track, grease worked into the coat beside them, the slot; heat has browned what lies behind
  float track = 0.0;
  if (cz > 0.0) {
  float grease = cz * exp(-cc * cc / 3.4) * (0.55 + 0.6 * mid); base = mix(base, vec3(0.020, 0.0175, 0.014), clamp(grease * 0.8, 0.0, 0.9)); rough -= 0.22 * grease;
  track = cz * BAR(cc, 0.52, wx); vec3 steel = vec3(0.125, 0.128, 0.13) * (0.62 + 0.6 * nC.b) * (0.72 + 0.5 * mid);
  steel *= 1.0 - 0.75 * BAR(mod(p.y, 3.66) - 1.83, 0.014, wz * 1.5); steel *= 1.0 - 0.5 * BAR(cc - 0.3, 0.02, wx); steel = mix(steel, vec3(0.09, 0.05, 0.025), 0.45 * smoothstep(0.5, 0.7, nB.a));
  base = mix(base, steel, track * 0.93); rough = mix(rough, 0.42, track); base = mix(base, vec3(0.003), cz * BAR(cc, 0.055, wx)); base = mix(base, vec3(0.24), cz * BAR(cc - 0.085, 0.022, wx) * 0.8);
  }
  // ---- the shield's bed: water-cooled panels let into the deck, and the soot the engines leave before it
  if (p.y > -42.0 && p.y < -5.0) { vec2 q = p - vec2(${f(DECK.cat.x)}, ${f(DECK.shieldZ + 2.1)}); float bed = boxd(q, vec2(5.6, 2.5)), in_ = clamp(-bed / px, 0.0, 1.0);
    vec3 pan = vec3(0.075, 0.072, 0.068) * (0.6 + 0.8 * mid); pan *= 1.0 - 0.8 * max(BAR(mod(q.x + 5.6, 3.73), 0.05, wx), BAR(mod(q.y + 0.6, 1.25) - 0.62, 0.02, wz)); pan = mix(pan, vec3(0.13, 0.07, 0.035), 0.4 * smoothstep(0.45, 0.7, nB.g));
    base = mix(base, pan, in_ * 0.9); base *= 1.0 - 0.9 * BAR(bed, 0.05, px); rough = mix(rough, 0.5, in_);
    float jet_ = smoothstep(5.0, 0.0, abs(c1) - 0.16 * (p.y + 38.0)) * smoothstep(-41.0, -33.0, p.y) * smoothstep(-6.0, -27.0, p.y); base *= 1.0 - 0.62 * jet_ * (0.6 + 0.5 * nB.r); base = mix(base, vec3(0.10, 0.092, 0.082), 0.30 * jet_ * smoothstep(0.5, 0.68, nC.g)); }
  // ---- the wires: the deck is scraped bright across the run at each of them, and forward of it where they are dragged out
  float scrape = 0.0;
  if (av < 16.5 && u > ${f(Math.min(...DECK.wires.map(along)) - 3)} && u < ${f(Math.max(...DECK.wires.map(along)) + 40)}) {
  float drag = smoothstep(0.55, 0.66, texture2D(uNoise, vec2(u * 0.9 + 0.25 * av, v * 0.02)).g);
  ${DECK.wires.map(z => `{ float d = u - ${f(along(z))}; scrape = max(scrape, exp(-d * d / 0.16) * 0.55 + 0.42 * smoothstep(-0.4, 0.4, d) * exp(-max(d, 0.0) / 3.4) * drag); base = mix(base, vec3(0.012), 0.75 * BAR(d, 0.05, wu) * step(av, 15.6)); }`).join('\n  ')}
  }
  if (scrape > 0.0) { scrape *= step(av, 15.6) * smoothstep(0.30, 0.66, 0.6 * nB.b + 0.4 * nC.r) * 1.15; base = mix(base, vec3(0.150, 0.146, 0.138), clamp(scrape, 0.0, 0.55)); rough = mix(rough, 0.45, clamp(scrape, 0.0, 0.6)); }
  // ---- the cups they are tied down by, in rows over the whole deck: a bowl, a cross in it, a steel rim, and rust run out of it
  { float seen = clamp(1.35 - px * 11.0, 0.0, 1.0);
    if (seen > 0.0) { vec2 id = floor(p / 1.83), q = (fract(p / 1.83) - 0.5) * 1.83; float r = length(q), keep = (1.0 - track) * seen; vec2 cr = abs(q);
      float bowl = 1.0 - smoothstep(0.070, 0.070 + px, r), bar = bowl * (1.0 - smoothstep(0.010, 0.010 + px, min(cr.x, cr.y))), rim = BAR(r - 0.084, 0.013, px), weep = exp(-abs(q.x + 0.05 * (hash(id) - 0.5)) * 16.0) * smoothstep(0.7, 0.1, q.y) * step(0.0, q.y) * step(0.55, hash(id + 0.5));
      base = mix(base, vec3(0.15, 0.062, 0.022), 0.45 * weep * keep); base = mix(base, vec3(0.012), bowl * keep); base = mix(base, vec3(0.075, 0.066, 0.058), bar * keep); base = mix(base, vec3(0.115, 0.108, 0.10), rim * 0.6 * keep); } }
  // ---- the edge: a gutter, its rust, and the painted coaming
  float e = min(vEdge.x, vEdge.y); if (e < 1.2 + px) { base *= 1.0 - 0.45 * smoothstep(1.1, 0.25, e); base = mix(base, vec3(0.11, 0.05, 0.024), 0.5 * smoothstep(0.9, 0.2, e) * smoothstep(0.45, 0.6, nB.b)); base = mix(base, vec3(0.17, 0.18, 0.185), BAR(e - 0.1, 0.1, px) * 0.8); }
  base = mix(base, vec3(0.003), lift);
  // ---- water: a film everywhere, standing in the low places
  float pool = uWet * smoothstep(0.50, 0.60, 0.55 * nA.g + 0.3 * mid + 0.15 * nA.b + 0.10 * uWet), film = uWet * (0.55 + 0.45 * mid);
  base *= mix(1.0, 0.56, film); rough = mix(mix(rough, 0.36, film), 0.05, pool);
  // ---- light
  vec3 bump = (vec3(nC.r - 0.5, 0.0, nC.a - 0.5) * 0.55) * clamp(1.0 - px * 6.0, 0.0, 1.0) + vec3(nB.a - 0.5, 0.0, nB.b - 0.5) * 0.10;
  if (uWet > 0.0) bump += pool * vec3(sin(dot(p, vec2(5.0, 2.0)) + uTime * 5.0), 0.0, sin(dot(p, vec2(-3.0, 6.0)) - uTime * 6.0)) * 0.012;
  vec3 N = normalize(vec3(0.0, 1.0, 0.0) + bump * (1.0 - 0.95 * pool)); float nv = max(dot(N, V), 0.02);
  vec4 M = texture2D(uMask, (p - vec2(${f(MASK.x0)}, ${f(MASK.z0)})) / vec2(${f(MASK.w)}, ${f(MASK.l)})); float sun = 1.0 - M.r, open = 1.0 - 0.72 * M.g;
  // the player's own aircraft: its shadow as body, wings and tail, soft in proportion to how high it is, and the dark under it
  if (uJet.y < 60.0) {
    float c = cos(uJet.w), s = sin(uJet.w); vec2 sh = uSunShip.xz / max(uSunShip.y, 0.05) * uJet.y;
    for (int i = 0; i < 2; i++) {
      vec2 q = p - uJet.xz + (i == 0 ? sh : vec2(0.0)); float reach = 0.75 * max(uJetSize.x, uJetSize.y) + 2.0 + 0.6 * uJet.y + 0.035 * uJet.y / max(uSunShip.y, 0.2); if (dot(q, q) > reach * reach) continue; q = vec2(q.x * c - q.y * s, q.x * s + q.y * c); float L = uJetSize.x, S = uJetSize.y, soft = i == 0 ? 0.05 + 0.035 * uJet.y / max(uSunShip.y, 0.2) : 1.0 + 0.6 * uJet.y;
      float body_ = max(abs(q.x) - 0.085 * L * smoothstep(-0.52 * L, -0.1 * L, q.y), abs(q.y) - 0.49 * L), wing = max(max(q.y - 0.26 * L, -(q.y + 0.10 * L) + 0.72 * abs(q.x) - 0.02 * L), abs(q.x) - 0.5 * S), tail = max(max(q.y - 0.5 * L, -(q.y - 0.32 * L) + 0.6 * abs(q.x)), abs(q.x) - 0.3 * S);
      float d = min(body_, min(wing, tail)), k = clamp(0.5 - d / soft, 0.0, 1.0); if (i == 0) sun *= 1.0 - k; else open *= 1.0 - 0.75 * k * exp(-uJet.y * 0.16);
    }
  }
  // the wings that open and fold (the sheet of shadows holds what stands still): each a tapered plate on its hinge, asked for along the way to the sun
  if (uSunShip.y > 0.03) { vec2 o = p - uWingAt.xz; float far9 = uHinge.x + 7.0 + (abs(uHinge.y) + 4.0) * length(uSunShip.xz) / uSunShip.y; if (dot(o, o) < min(1200.0, far9 * far9)) {
    float c = cos(uWingAt.w), s = sin(uWingAt.w), a = uTow.w + 0.1, ca = cos(a), sa = sin(a); vec2 q = vec2(o.x * c - o.y * s, o.x * s + o.y * c), S = vec2(uSunShip.x * c - uSunShip.z * s, uSunShip.x * s + uSunShip.z * c) / uSunShip.y;
    for (float i = -1.0; i < 2.0; i += 2.0) { float at = (i * uHinge.x - q.x - S.x * uHinge.y) / (S.x * sa - i * ca + 1e-4), h = uHinge.y + at * sa, z = q.y + S.y * h, d = max(max(-at, at - 3.45), max(0.66 * at - 0.55 - z, z - 3.12)); sun *= 1.0 - clamp(0.5 - d / (0.06 + 0.03 * max(h, 0.0) * length(S)), 0.0, 1.0); }
  } }
  float fr = slant(nv, rough * 0.8, mix(0.035, 0.05, uWet));
  vec3 R = reflect(-V, N); R.y = abs(R.y); vec3 sky = skyLut(normalize(R + vec3(0.0, 0.35 * rough, 0.0)));
  if (uWet > 0.05 && p.x > -45.0) {          // the island stands in the wet plates, upside down: three blocks of it, sharp in a pool, drawn out toward the eye in the film
    vec3 r = R * uTurn, o = vec3(p.x, 0.0, p.y); r.y *= 1.0 - 0.45 * film * (1.0 - pool); r.xz += (vec2(nC.r, nB.b) - 0.5) * mix(0.10, 0.02, pool);
    float hid = max(max(stands(o, r, vec3(21.7, 0.0, 4.0), vec3(31.7, 11.6, 50.0)), stands(o, r, vec3(21.7, 11.6, 7.0), vec3(30.7, 23.0, 23.0))), stands(o, r, vec3(25.0, 11.6, 27.0), vec3(33.0, 25.5, 39.0)));
    sky = mix(sky, 0.24 * (1.3 * uAmb + uSunE * 0.3183 * max(-uSunShip.x, 0.0)), 0.92 * hid * mix(0.6 * film, 1.0, pool));
  }
  vec3 col = base * (uSunE * max(dot(N, uSunDir), 0.0) * sun * 0.3183 + 1.5 * uAmb * open) + sky * fr * open * (1.0 - 0.42 * rough) * (1.0 - 0.42 * pool) + uSunE * sun * glint(N, V, max(rough, 0.07)) * mix(0.5, 1.0, uWet);
  // lamps: what they light, themselves let into the deck, and their long reflections when it is wet
  if (uLights > 0.3 || uFire > 0.0) { vec3 lamp = lamplight(vec3(p.x, ${f(DECK.y)}, p.y), N); col += base * lamp * 3.2 + lamp * fr * (0.05 + 0.12 * uWet); }
  if (uLights > 0.0 && onRun > 0.0) {
  float bulbs = BAR(length(vec2(v, mod(u + 6.0, 12.0) - 6.0)), 0.13, max(wu, wv)) + BAR(length(vec2(av - 12.6, mod(u, 12.0) - 6.0)), 0.11, max(wu, wv)), halo = exp(-length(vec2(av - 12.6, mod(u, 12.0) - 6.0)) * 1.6) + exp(-length(vec2(v, mod(u + 6.0, 12.0) - 6.0)) * 1.6);
  col += uLights * onRun * (vec3(3.4, 3.1, 2.4) * bulbs + base * vec3(1.5, 1.3, 1.0) * halo);
  }
  gl_FragColor = vec4(hazed(col), 1.0);
}`;

// ---------------------------------------------------------------- what stands on it
// aCol: the colour (square roots, a byte each) and what it is: 0 matt, 1 gloss, 2 glass, 3 lit after dark, 4 tyre, 5 net, 6 the shuttle, 7 bare steel, 100 to 200 cloth, more toward its loose end
export const FIT_VERT = /* glsl */`
attribute vec4 aCol; attribute vec2 aPlan; ${MAST_GLSL}varying vec3 vShip, vW, vN, vCol; varying vec2 vPlan; varying float vKind, vThin; uniform float uTime, uShuttle, uWet, uLights; uniform vec2 uVeilRes, uHinge; uniform vec4 uTow, uWingAt, uHeli;
#ifdef CREW
attribute vec4 aLimb, iAt, iPose, iArms; attribute vec3 iTone, iLegs;
vec2 turn2(vec2 a, float t) { float c = cos(t), s = sin(t); return vec2(a.x * c - a.y * s, a.x * s + a.y * c); }
#endif
void main() {
  vec3 p = position, n = normal; vKind = floor(aCol.a * 255.0 + 0.5); vThin = 0.0; vCol = aCol.rgb * aCol.rgb; vPlan = aPlan * 16.3835;
#ifdef CREW
  // aLimb: which limb (0 trunk, 1 and 2 arms, 3 and 4 legs, 5 head), whether it lies past the joint in the middle of it, its side
  // iPose: how far he leans on, how far down he is (0 stands, 1 kneels), his head's turn, his own moment; iArms: left up, left bent, right up, right bent; iLegs: left, right, the running knee
  float limb = floor(aLimb.x + 0.5), low = aLimb.y, sd = aLimb.z, down = iPose.y;
  if (vKind > 249.5) vCol = iTone * vCol; vPlan = vec2(p.x * 1.3 + p.z * 1.7 + limb * 0.37 + iPose.w, p.y);          // (where on him a point is: the creases of his clothes)
  if (limb > 0.5 && limb < 2.5) {
    float up = limb < 1.5 ? iArms.x : iArms.z, bend = limb < 1.5 ? iArms.y : iArms.w;
    if (low > 0.5) { p.y -= 1.13; p.yz = turn2(p.yz, bend); n.yz = turn2(n.yz, bend); p.y += 1.13; }
    vec3 j = vec3(sd * 0.215, 1.43, 0.0); p -= j; p.yz = turn2(p.yz, up); n.yz = turn2(n.yz, up); float o = sd * (0.09 + 0.30 * max(0.0, sin(up))); p.xy = turn2(p.xy, o); n.xy = turn2(n.xy, o); p += j;
  } else if (limb > 2.5 && limb < 4.5) {
    bool left = limb < 3.5; float sw = left ? iLegs.x : iLegs.y, knee = left ? max(0.0, iLegs.z) : max(0.0, -iLegs.z);
    sw = mix(sw, left ? 1.5 : -0.12, down); knee = mix(knee, left ? 1.55 : 1.7, down);
    if (low > 0.5) { p.y -= 0.47; p.yz = turn2(p.yz, -knee); n.yz = turn2(n.yz, -knee); p.y += 0.47; }
    vec3 j = vec3(sd * 0.1, 0.9, 0.0); p -= j; p.yz = turn2(p.yz, sw); n.yz = turn2(n.yz, sw); p += j;
  } else if (limb > 4.5) { p.xz = turn2(p.xz, iPose.z); n.xz = turn2(n.xz, iPose.z); }
  if (limb < 2.5 || limb > 4.5) { p.y -= 0.9; float l = -iPose.x + 0.012 * sin(uTime * 1.7 + iPose.w); p.yz = turn2(p.yz, l); n.yz = turn2(n.yz, l); p.y += 0.9; }
  if (p.y > 0.9 && down < 0.5) p.x += (p.y - 0.9) * 0.07 * sin(iPose.w * 2.3);          // (nobody stands quite upright: his weight is on one leg)
  p.y -= 0.45 * down;
  if (limb < 0.5) p += n * 0.010 * sin(uTime * 23.0 + iPose.w + p.y * 21.0);          // (his jersey flaps in the wind)
  float c = cos(iAt.w), s = sin(iAt.w); p = vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c) + iAt.xyz; n = vec3(n.x * c + n.z * s, n.y, -n.x * s + n.z * c);
#else
  if (vKind > 99.5 && vKind < 200.5) { float k = (vKind - 100.0) * 0.01, a = uTime * 9.0 - p.z * 2.6 + p.y; p.x += k * (0.28 * sin(a) + 0.1 * sin(a * 2.3)); p.y += 0.09 * k * sin(a * 0.7); n = normalize(n + vec3(0.0, 0.0, 0.7 * k * cos(a))); }
  if (vKind > 5.5 && vKind < 6.5) p.z += uShuttle;
  if (p.y > 2900.0) {          // gulls that hang in the wind off her stern: each its own lazy round, a few beats, then a glide; none by night, in a storm, or where they would be a speck
    float id = floor((p.y - 2996.0) * 0.125), t = uTime * (0.10 + 0.03 * fract(id * 0.37)) + id * 1.7, beat = uTime * (5.0 + 2.0 * fract(id * 0.61)) + id * 2.1, go = smoothstep(-0.2, 0.5, sin(uTime * 0.31 + id * 1.3)); p.y -= 3000.0 + 8.0 * id;
    float a = 0.16 + go * 0.55 * sin(beat), bank = 0.45 * cos(t * 1.9 + id), yaw = -0.6 * cos(t * 1.9 + id), w = abs(p.x); p.y += w * a - max(w - 0.4, 0.0) * (0.35 + 0.5 * a + 0.4 * go * cos(beat)); n.x -= sign(p.x) * a;
    float c = cos(bank), s = sin(bank); p.xy = vec2(p.x * c - p.y * s, p.x * s + p.y * c); c = cos(yaw); s = sin(yaw); p.xz = vec2(p.x * c + p.z * s, p.z * c - p.x * s);
    vec3 at = vec3(17.0 * sin(t * 1.9 + id) + 12.0 * sin(t * 0.7 + id * 2.3), 13.0 + 7.0 * sin(t * 1.3 + id * 0.9) + 0.25 * go * sin(beat - 1.2), 176.0 + 3.0 * id + 14.0 * sin(t * 1.1 + id * 1.9)); float away = length((modelMatrix * vec4(at, 1.0)).xyz - cameraPosition);
    p = at + p * 1.35 * (1.0 - smoothstep(620.0, 700.0, away)) * step(uWet, 0.4) * step(uLights, 0.9);
  } else if (p.y > 500.0) {          // what is under tow, and the wings that open and fold (src/carrier-deck-shape.js: TOWED, WINGS)
    vec4 at; if (p.y > 1500.0) { float sd = sign(p.x), c = cos(uTow.w), s = sin(uTow.w); vec2 h = vec2(p.x * sd, p.y - 2000.0) - uHinge; p.xy = vec2(sd * (uHinge.x + h.x * c - h.y * s), uHinge.y + h.x * s + h.y * c); n.xy = vec2(sd * (n.x * sd * c - n.y * s), n.x * sd * s + n.y * c); at = uWingAt; } else { p.y -= 1000.0; at = vec4(uTow.x, 0.0, uTow.y, uTow.z); }
    float c = cos(at.w), s = sin(at.w); p = vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c) + at.xyz; n = vec3(n.x * c + n.z * s, n.y, -n.x * s + n.z * c);
  }
  // rails, wires and ladders (201 to 249: how thick, in millimetres over 200): never thinner than most of a pixel, or
  // they are drawn as dashes; and not at all where they would be a fifth of one
  if (vKind > 200.5 && vKind < 249.5) { float r = (vKind - 200.0) * 0.001, w = length((modelMatrix * vec4(p, 1.0)).xyz - cameraPosition) / (projectionMatrix[1][1] * uVeilRes.y); p += n * (r < 0.2 * w ? 0.0 : max(0.0, min(w, 5.0 * r) - r)); vThin = clamp(1.0 - r / max(w, 1e-4), 0.0, 0.75); if (r < 0.2 * w) p -= n * r; vKind = 0.0; }
#endif
#ifndef CREW
  p = mastDown(p);
#endif
  vShip = p;
#ifndef CREW
  if (vPlan.x > 15.5) {          // the helicopter: its blades go round, and the whole of it hangs in the wind, nose down, never quite still (what is painted on it stays where it is)
    vec3 o = vec3(${f(HELI.x)}, ${f(HELI.y)}, ${f(HELI.z)}), h = p - o; float part = floor(vPlan.y + 0.5), a = part > 1.5 ? uTime * 119.0 : uTime * 26.0, c = cos(a), s = sin(a);
    if (part > 1.5) { vec2 q = h.yz - vec2(${f(HELI.tail[1])}, ${f(HELI.tail[2])}); h.yz = vec2(q.x * c - q.y * s, q.x * s + q.y * c) + vec2(${f(HELI.tail[1])}, ${f(HELI.tail[2])}); n.yz = vec2(n.y * c - n.z * s, n.y * s + n.z * c); }
    else if (part > 0.5) { vec2 q = h.xz - vec2(0.0, ${f(HELI.mast)}); h.xz = vec2(q.x * c - q.y * s, q.x * s + q.y * c) + vec2(0.0, ${f(HELI.mast)}); n.xz = vec2(n.x * c - n.z * s, n.x * s + n.z * c); }
    float dip = 0.03 + uHeli.w + 0.02 * sin(uTime * 0.43), roll = 0.035 * sin(uTime * 0.61) + 0.02 * sin(uTime * 1.37); mat2 D = mat2(cos(dip), -sin(dip), sin(dip), cos(dip)), B = mat2(cos(roll), sin(roll), -sin(roll), cos(roll));
    h.yz = D * h.yz; n.yz = D * n.yz; h.xy = B * h.xy; n.xy = B * n.xy; p = o + h + uHeli.xyz; vPlan = vec2(0.0);
  }
#endif
  vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz; vN = n; gl_Position = projectionMatrix * viewMatrix * w;
}`;
export const FIT_FRAG = /* glsl */`${PARS}
uniform mat3 uTurn; varying vec3 vN, vCol; varying vec2 vPlan; varying float vKind, vThin;
void main() {
  vec3 toEye = cameraPosition - vW; float dist = length(toEye), k = vKind; vec3 V = toEye / dist, n = normalize(vN), c = vCol;
  if (uFar > 0.0 && dist > uFar * (0.84 + 0.16 * ign(gl_FragCoord.xy))) discard;
  if (!gl_FrontFacing) n = -n;
  vec2 q = abs(n.y) > 0.7 ? vShip.xz : abs(n.x) > abs(n.z) ? vShip.zy : vShip.xy; float px = max(fwidth(q.x), fwidth(q.y)) + 1e-4;
  if (k > 4.5 && k < 5.5) { vec2 g = abs(fract(vec2(vShip.z, vShip.y * 1.3 + vShip.x) / 0.16) - 0.5) * 0.16; float net = 1.0 - smoothstep(0.012, 0.012 + px, min(0.08 - g.x, 0.08 - g.y)); if (mix(net, 0.30, clamp(px * 9.0, 0.0, 1.0)) < 0.02 + 0.96 * ign(gl_FragCoord.xy)) discard; }
#ifdef CREW
  { float near_ = clamp(1.3 - fwidth(vPlan.y) * 60.0, 0.0, 1.0), cloth = k > 249.5 || k < 0.5 ? 1.0 : 0.0; vec4 w = texture2D(uNoise, vec2(vPlan.x * 0.62 + vPlan.y * 0.30, vPlan.y * 1.05)), w2 = texture2D(uNoise, vec2(vPlan.x * 1.7 - vPlan.y * 0.8, vPlan.y * 2.3)); n = normalize(n + ((w.rgb - 0.5) * 1.3 + (w2.gbr - 0.5) * 0.6) * near_ * cloth); c *= 1.0 - near_ * cloth * 0.34 * smoothstep(0.48, 0.28, w.g * 0.65 + w2.g * 0.35); }
#endif
  vec3 N = normalize(uTurn * n); float rough = 0.72, f0 = 0.04, metal = 0.0;
#ifndef CREW
  // dirt: broad, fine, and run down the sides from every edge
  if (k > 8.5 && k < 9.5) {          // an aircraft's skin: panels ruled on it, each a shade of its own, fasteners, soot and hydraulic oil drawn aft, a dull patchwork of touched-up paint
    vec2 g = vPlan, w = fwidth(g) + 1e-4; float row = floor(g.y / 1.43), off_ = fract(sin(row * 12.9) * 437.5), show = clamp(1.3 - max(w.x, w.y) * 14.0, 0.0, 1.0); vec2 c0 = vec2(g.x / 0.83 + off_, g.y / 1.43), f0_ = fract(c0), e = min(f0_, 1.0 - f0_) * vec2(0.83, 1.43), id = floor(c0), ed = floor(c0 + 0.5);
    // (a line is a millimetre or two wide: thinner than a pixel it grows fainter and not wider; and here and there two plates are one)
    float one = fract(sin(dot(id, vec2(12.99, 78.2))) * 43758.5), kx = step(0.34, fract(sin(dot(vec2(ed.x, id.y), vec2(39.3, 11.7))) * 1753.5)), ky = step(0.22, fract(sin(dot(vec2(id.x, ed.y), vec2(7.7, 51.1))) * 2753.5));
    float seam = max(kx * (1.0 - smoothstep(0.003, 0.005 + w.x, e.x)) * min(1.0, 0.007 / w.x), ky * (1.0 - smoothstep(0.003, 0.005 + w.y, e.y)) * min(1.0, 0.007 / w.y));
    vec4 s = texture2D(uNoise, vec2(g.x * 0.63, g.y * 0.045)), big = texture2D(uNoise, g / 6.1 + 0.3), hand = texture2D(uNoise, g / 1.3);
    c *= mix(1.0, (0.93 + 0.13 * one) * (1.0 - 0.75 * seam), show) * (0.74 + 0.40 * big.g);
    // paint touched up by hand, paler or darker, never to an edge; round it the grime of the deck, rubbed in where men climb and kneel
    c *= 1.0 + 0.24 * smoothstep(0.54, 0.62, big.r * 0.6 + hand.b * 0.4) - 0.20 * smoothstep(0.55, 0.62, big.b * 0.6 + hand.g * 0.4);
    { vec2 r_ = abs(fract(g / vec2(0.083, 0.143)) - 0.5) * vec2(0.083, 0.143); float edge_ = min(e.x, e.y); c *= 1.0 - 0.35 * clamp(1.3 - max(w.x, w.y) * 130.0, 0.0, 1.0) * step(length(r_), 0.008) * step(0.02, edge_) * step(edge_, 0.055); }
    c *= 1.0 - 0.30 * smoothstep(0.50, 0.70, s.r) * smoothstep(-6.0, 3.0, g.y) - 0.16 * smoothstep(0.52, 0.7, s.b); c = mix(c, vec3(0.052, 0.046, 0.040), 0.34 * smoothstep(0.50, 0.66, hand.r * 0.5 + s.g * 0.5) * smoothstep(-3.0, 6.0, g.y));
  } else if (k < 1.5 || k > 6.5) { vec4 a = texture2D(uNoise, q / 3.3), b = texture2D(uNoise, vec2(q.x * 0.31, q.y * 0.035)); float dirt = a.r * 0.5 + a.g * 0.5, run = smoothstep(0.52, 0.72, b.g) * step(abs(n.y), 0.6); c *= (0.72 + 0.5 * dirt) * (1.0 - (k > 0.5 && k < 1.5 ? 0.12 : 0.32) * run); c = mix(c, vec3(0.13, 0.055, 0.022), 0.30 * smoothstep(0.62, 0.75, b.r * 0.6 + a.b * 0.4) * step(k, 0.5));
    // painted machines: grime thrown up from the deck and rubbed in by hands and boots, paint chipped through to the primer, scuffs along what sticks out
    if (k > 0.5 && k < 1.5) { vec4 h = texture2D(uNoise, q / 0.83), m = texture2D(uNoise, q * vec2(0.23, 0.9)); float low_ = 1.0 - clamp((vShip.y - ${f(DECK.y)}) / 1.6, 0.0, 1.0), soil = smoothstep(0.42, 0.72, a.b * 0.45 + h.g * 0.35 + 0.28 * low_ + 0.10 * step(0.7, n.y)), sharp_ = clamp(1.4 - px * 22.0, 0.0, 1.0); c = mix(c, c * 0.25 + vec3(0.016, 0.015, 0.014), 0.72 * soil); c = mix(c, vec3(0.075, 0.06, 0.05), 0.8 * sharp_ * smoothstep(0.64, 0.70, h.r * 0.7 + m.g * 0.3)); c *= 1.0 - 0.25 * sharp_ * smoothstep(0.58, 0.66, m.r); } }
#endif
  if (k > 8.5 && k < 9.5) rough = 0.52; else if (k > 0.5 && k < 1.5) rough = 0.38; else if (k > 1.5 && k < 2.5) rough = 0.06; else if (k > 3.5 && k < 4.5) rough = 0.9; else if (k > 6.5 && k < 7.5) { rough = 0.36; metal = 0.6; }
#ifdef CREW
  c *= (0.66 + 0.34 * smoothstep(-0.7, 0.6, n.y)) * (0.78 + 0.44 * texture2D(uNoise, vPlan * vec2(0.5, 0.45)).g); c = mix(c, vec3(0.055, 0.05, 0.045), 0.22 * smoothstep(0.52, 0.72, texture2D(uNoise, vPlan * 0.9 + 0.3).b) * (k > 249.5 ? 1.0 : 0.3));          // (grease)
#endif
  rough = mix(rough, min(rough, 0.3), uWet * 0.8); c *= 1.0 - 0.25 * uWet; f0 = mix(f0, 0.35, metal);
  float foot = clamp((vShip.y - ${f(DECK.y)}) / 0.9, 0.0, 1.0), open = vShip.y > ${f(DECK.y - 0.2)} ? mix(0.5, 1.0, foot) : 0.72, up = 0.5 + 0.5 * N.y, nv = max(dot(N, V), 0.03);
  vec3 R = reflect(-V, N), amb = uAmb * mix(0.34, 1.0, up) + uSunE * 0.012 * (1.0 - up);
#ifdef CREW
  // (cloth is not plaster: the light goes a little way round him, and what comes through it at the edges is warm; the deck throws some back)
  float nl = dot(N, uSunDir); vec3 col = c * (uSunE * max((nl + 0.28) / 1.28, 0.0) * 0.3183 + amb * open * 1.25) + sqrt(c) * uSunE * 0.022 * pow(1.0 - nv, 3.0) * max(0.35 - dot(V, uSunDir), 0.0);
#else
  if (k > 8.5 && k < 9.5) open *= mix(0.42, 1.0, smoothstep(-0.9, 0.1, n.y)) * mix(0.72, 1.0, smoothstep(20.4, 22.6, vShip.y));          // (under an aircraft it is dark)
  vec3 col = c * (1.0 - metal * 0.6) * (uSunE * max(dot(N, uSunDir), 0.0) * 0.3183 + amb * open);
#endif
  float fr = slant(nv, rough, f0); vec3 sky = R.y > 0.0 ? skyLut(normalize(R + vec3(0.0, 0.2 * rough, 0.0))) : uAmb * 0.25; col += mix(vec3(1.0), c * 3.0, metal) * sky * fr * open * (1.0 - 0.55 * rough) + uSunE * glint(N, V, max(rough, 0.09)) * (k > 1.5 && k < 2.5 ? 1.0 : 0.6);
  col += c * lamplight(vShip, n);
  if (k > 2.5 && k < 3.5) col += vCol * (0.35 + 5.0 * uLights * uLights);
  gl_FragColor = vec4(hazed(col), 1.0);
}`;

// ---------------------------------------------------------------- their shadows: one soft shape a head, laid away from the sun
export const SHADE_VERT = /* glsl */`
attribute vec4 iAt, iPose; varying vec3 vShip, vW; varying vec2 vAt, vSlip; varying float vLong; uniform vec3 uSunShip;
void main() {
  vec2 way = -uSunShip.xz / max(length(uSunShip.xz), 1e-3), side = vec2(-way.y, way.x); vLong = clamp(1.78 * (1.0 - 0.35 * iPose.y) * length(uSunShip.xz) / max(uSunShip.y, 0.06), 0.35, 9.0);
  vAt = vec2(position.x * 0.5, mix(-0.4, vLong + 0.3, position.z)); vec2 p = iAt.xz + side * vAt.x + way * vAt.y; vSlip = vec2(0.0);
  if (iPose.y > 4.0) {          // (the aircraft under tow with its tug: its own outline, slipped aside by the sun)
    float c = cos(iAt.w), s = sin(iAt.w); vec2 l = vec2(position.x * 9.0, mix(-19.0, 14.0, position.z)), u = -uSunShip.xz / max(uSunShip.y, 0.22) * 1.9; p = iAt.xz + vec2(l.x * c + l.y * s, -l.x * s + l.y * c); vAt = l; vSlip = vec2(u.x * c - u.y * s, u.x * s + u.y * c); vLong = -1.0;
  }
  vShip = vec3(p.x, iAt.y + 0.045, p.y); vec4 w = modelMatrix * vec4(vShip, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
}`;
export const SHADE_FRAG = /* glsl */`${PARS}
varying vec2 vAt, vSlip; varying float vLong;
float towed(vec2 q) { float x = abs(q.x); return min(min(max(x - 1.15 * smoothstep(-9.0, -4.5, q.y), abs(q.y + 0.4) - 8.3), max(x - 2.9, abs(q.y - 1.0) - 2.2 + 0.35 * x)), min(max(x - 2.7, abs(q.y - 6.6) - 1.3), max(x - 0.9, abs(q.y + 11.75) - 1.8))); }
void main() {
  if (length(vW - cameraPosition) > uFar * 0.4) discard;
  float up = clamp(vAt.y / vLong, 0.0, 1.0), wide = up < 0.5 ? 0.17 : up < 0.82 ? 0.25 : 0.12, soft = 0.05 + 0.10 * up + 0.02 * vLong * up, legs = up < 0.45 ? smoothstep(0.02, 0.07, abs(vAt.x)) : 1.0;
  float body_ = smoothstep(wide + soft, wide - soft, abs(vAt.x)) * smoothstep(-0.12, 0.05, vAt.y) * smoothstep(vLong + soft, vLong - soft, vAt.y) * mix(1.0, legs, 0.5), foot = exp(-dot(vAt, vAt) * 7.0);
  if (vLong < 0.0) { float soft_ = 0.16 + 0.06 * length(vSlip); body_ = smoothstep(soft_, -soft_, towed(vAt - vSlip)); foot = 1.25 * smoothstep(0.9, -1.3, towed(vAt)); }
  float lit = 1.0 - texture2D(uMask, (vShip.xz - vec2(${f(MASK.x0)}, ${f(MASK.z0)})) / vec2(${f(MASK.w)}, ${f(MASK.l)})).r, sun = clamp(dot(uSunE, vec3(0.33)) * uSunShip.y / (dot(uAmb, vec3(0.33)) * 3.1 + 1e-3), 0.0, 3.0);
  gl_FragColor = vec4(0.0, 0.0, 0.0, max(body_ * lit * sun / (1.0 + sun) * 0.95, 0.5 * foot));
}`;

// The numbers all three share, taken from the game's own light.
export function deckUniforms(far, world, atmo) {
  const v = value => ({ value }), S = world?.shared ?? {};
  return {
    ...far, uMast: MAST_DOWN, uSkyLut: S.uSkyLut ?? v(atmo?.texture ?? null), uSunDir: S.uSunDir ?? v(new THREE.Vector3(0, 1, 0)), uSunAz: S.uSunAz ?? v(new THREE.Vector2(1, 0)), uNoise: v(world?.noise ?? null), uMask: v(null), uPhoto: v(null), uHas: v(0),
    uSunE: v(new THREE.Vector3(3, 2.6, 2)), uAmb: v(new THREE.Vector3(0.3, 0.4, 0.5)), uSunShip: v(new THREE.Vector3(0, 1, 0)), uTurn: v(new THREE.Matrix3()), uLights: v(1), uWet: v(0), uTime: v(0), uFire: v(0), uFireAt: v(new THREE.Vector3()), uFar: v(1300), uShuttle: v(0), uTow: v(new THREE.Vector4(11.8, 70, 0, 1.92)), uWingAt: v(new THREE.Vector4()), uHinge: v(new THREE.Vector2(3, 2)), uHeli: v(new THREE.Vector4()), uJet: v(new THREE.Vector4(0, 999, 0, 0)), uJetSize: v(new THREE.Vector3(16, 11, 0)), uHazeB: far?.uHazeB ?? v(0), uHaze: far?.uHaze ?? v(new THREE.Vector3(0.4, 0.45, 0.5)),
  };
}
