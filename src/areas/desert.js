// The Cinnabar, the country of act 3 (docs/AREAS.md has its map and the contract for a country). Its shape is desert-shape.js, its things desert-things.js, its storm dust.js.
// Runs in Node: plain numbers. Metres from the country's middle, x to the east, z to the south.
import { over, HALF_SPAN, TOP } from './desert-arch-shape.js';
import { SKY } from './desert-sky.js';
import { WORKS } from './desert-shape.js';
import { height, Shape, PLACES, WELLS, PILLARS, FIELD, PATIENCE, JETTIES, ROADS, RAIL, LINE, LONG, ARCH, meander, water, pan, bareness, hollow, hilly, footOf, canyonAt, saltOut, duneIn, wayAt, inland, noise, TILT, SALT } from './desert-shape.js';
export { height, Shape, PLACES, WELLS, PILLARS, FIELD, PATIENCE, JETTIES, ROADS, RAIL, ARCH, SALT, canyonAt, wayAt, water };
export const CANYON = { line: LINE, long: LONG };          // line: [x, z, half the width of its floor, metres from the mouth, height of the floor], a point every 60 m

const clamp = (x, a, b) => x < a ? a : x > b ? b : x, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// How much of each of the four grounds lies at a point: sand, rock, gravel, salt. `slope`: metres up for each metre along (0: level)
const c0 = { side: 0, along: 0 };
const POOL = [-11330, -9330], byPool = (x, z) => Math.hypot(x - POOL[0], z - POOL[1]), trodden = (x, z) => byPool(x, z) < 210 || Math.hypot(x + 11490, z + 9480) < 270 || Math.hypot(x + 3080, z - 12460) < 330;
let wetX = NaN, wetZ = NaN, wetIs = 999;
const toRiver = (x, z) => { if (x === wetX && z === wetZ) return wetIs; wetX = x; wetZ = z; canyonAt(x, z, c0); return wetIs = c0.along > 40 && Math.abs(c0.side) < 420 ? Math.abs(c0.side - meander(c0.along)) : 999; };      // (metres to the river's middle in the canyon; 999: not near)
const inRiver = (x, z) => toRiver(x, z) < 44;
export function ground(x, z, h, slope, out) {
  let sand = 0, rock = 0, salt = 0, clay = pan(x, z);      // (the fourth share is clay up to four tenths and salt over that: clay lies in the pans and in a broad ragged belt round the lake, that the lake covers once in ten years)
  const dx = x - 11000, dz = z - 7500;
  if (dx * dx + dz * dz < 5.6e7) { const out0 = saltOut(x, z), far = smooth(300, 1500, Math.max(Math.abs(dx) - 2350, 3150 - z, z - 6000)), o = out0 + 90 * noise(x / 170, z / 170) + far * (900 * noise(x / 760 + 9, z / 760) + 420 * noise(x / 310, z / 310 + 9) + 130 * noise(x / 90, z / 90)); salt = smooth(60 + 60 * far, -190 - 700 * far, o); if (out0 < 1500) clay = Math.max(clay, smooth(620, 90, out0 + 520 * noise(x / 610, z / 610 + 3) + 210 * noise(x / 210, z / 210 + 3))); if (salt >= 1) { out[0] = out[1] = out[2] = 0; out[3] = 1; return out; } }
  salt = salt > 0 ? 0.4 + 0.6 * salt : 0.4 * clay;
  const u = x * 0.927 + z * 0.375, v = z * 0.927 - x * 0.375, patch = noise(u / 2100 + 3, v / 620 + 90) + 0.55 * noise(u / 640, v / 170 + 12) + 0.3 * noise(u / 200, v / 60);      // sheets of sand, drawn out by the wind, thin at every edge
  sand = Math.max(smooth(0.02, 0.95, patch) * 0.62, smooth(0.30, 0.62, water(x, z) + 0.05 * noise(x / 110, z / 110)) * 0.9, smooth(0.8, 4, hollow(x, z)) * 0.8);
  // fans of sand and rubble at the feet of the tables: tongues of it, long as the slope is long, thinning out over the plain
  const fan = footOf(x, z) * (1 - smooth(0.05, 0.4, bareness(x, z))); if (fan > 0.012) sand = Math.max(sand, smooth(0.012, 0.22, fan + 0.10 * noise(x / 260 + 5, z / 260) + 0.05 * noise(x / 90, z / 90)) * (0.30 + 0.5 * smooth(-0.2, 0.35, noise(x / 420, z / 420 + 31))));
  const ex = x - 13500, ez = z + 9500; if (ex * ex + ez * ez < 6.8e7) sand = Math.max(sand, smooth(0.02, 0.35, duneIn(x, z)));
  if (h < 14) sand = Math.max(sand, smooth(9, 2.5, h));    // the beach
  canyonAt(x, z, c0); if (Math.abs(c0.side) < 420 && c0.along > -4000) sand = Math.max(sand, smooth(420, 160, Math.abs(c0.side)) * (0.22 + 0.55 * smooth(-0.25, 0.3, noise(x / 210, z / 210 + 11) + 0.5 * noise(x / 70, z / 70 + 3))));
  const bare = bareness(x, z), hill = hilly(x, z);
  rock = Math.max(smooth(0.62, 1.15, slope + 0.22 * noise(x / 90, z / 90)), bare * smooth(0.3, 0.75, slope), bare * (0.30 + 0.5 * noise(x / 330 + 7, z / 330)));
  const ex2 = ex * ex + ez * ez < 4.6e7 ? duneIn(x, z) : 0; rock *= 1 - smooth(0.1, 0.4, ex2);       // (a dune's steep front is sand)
  if (hill > 0) { sand *= 1 - 0.65 * hill; rock = Math.max(rock, hill * (0.20 + smooth(0.10, 0.45, slope) * 0.42 + 0.45 * noise(x / 260, z / 260) + 0.25 * noise(x / 95, z / 95))); }      // (bare hills: rock shows through everywhere, scree lies between)
  sand *= 1 - smooth(0.22, 0.5, slope) * (1 - ex2);
  rock *= 1 - 0.75 * sand;
  const left = 1 - salt, sum = Math.max(1, sand + rock);
  sand /= sum; rock /= sum; out[0] = sand * left; out[1] = rock * left; out[2] = Math.max(0, 1 - sand - rock) * left; out[3] = salt;
  // (they are told in fifteenths: where there is neither clay nor salt the three make a whole here already, or what rounding leaves over would have the salt's photograph asked for at every point of the plain)
  if (salt < 0.034) { const a = Math.round(out[0] * 15), b = Math.min(15 - a, Math.round(out[1] * 15)); out[0] = a / 15; out[1] = b / 15; out[2] = (15 - a - b) / 15; out[3] = 0; }
  return out;
}

// ---- what the ground's shader is told beside the four grounds (land-shader.js says what there is to use). The Charter's field: a runway rolled into the salt and drawn with tar, a way to it from every shed
const f5 = v => v.toFixed(5), f1 = v => v.toFixed(1), v2 = v => v.toFixed(5), v3 = c => `vec3(${c.map(v => v.toFixed(4)).join(', ')})`;
const SAND = [0.405, 0.192, 0.086], GRAVEL = [0.292, 0.142, 0.076], SAGE = [0.135, 0.118, 0.060], SALTY = [0.452, 0.413, 0.355];
// after the light is laid: the two flares of the oil field throw theirs on the ground round them, and flicker
export const FLARES = [{ x: -3560, z: 12040, high: 74 }, { x: -2380, z: 13060, high: 66 }];
const PARS = /* glsl */`
uniform float uBlown;
// where the beds of the rock swell and thin out; and in the Organ the foot of every pillar is thin beds, and over that stands one single bed, as thick as a cathedral is high
float bedsOf(vec2 at, float y, float big, float mid) {
  float b = 30.0 * (big - 0.5) + 8.0 * (mid - 0.5); vec2 o = at - vec2(4000.0, -14500.0); if (dot(o, o) < 1.7e7) b -= 0.88 * max(y - 292.0 - 150.0 * (big - 0.5) - 60.0 * (mid - 0.5), 0.0); return b;
}
uniform sampler2D uRills; const float RISE = 512.0 / 2.5;      // (tools/bakerills.py: SLOPE)
// what water has drawn, laid to run one of eight ways (run: that way, a metre long), so many metres to a picture. x: how pale it is; y: how fast it rises toward the sun, metre for metre (the picture holds how it
// rises both ways: one look, and not two a step apart). As it lies, and not several times along the slant
float slant;      // (as metres, but never under half of how far a point of the picture reaches away from him: along the ground, far off, what is finer than that trembles as he flies)
vec2 rill(vec2 run, float one, float lod) {
  run *= one; mat2 t = mat2(-run.y, run.x, run.x, run.y); vec3 q = textureLod(uRills, t * p + run * (390.0 / (512.0 * one)), lod).rga - 0.5;
  return vec2(q.x, dot(q.yz, t * uSunAz) * RISE);
}
float tar(float d, float half1) { return clamp((half1 - abs(d)) / max(metres, 0.05) + 0.5, 0.0, 1.0) * min(1.0, 2.0 * half1 / max(metres, 0.05)); }
`;
// ...and lamps lie in pools under the sheds' doors, among the tanks, in the market: [x, z, how wide, how bright, how warm]
const POOLS = [[-3030, 12455, 115, 0.26, 0.7], [-13390, 13590, 190, 0.26, 0.5], [-13110, 13775, 70, 0.32, 0.6], [-11490, -9470, 150, 0.42, 1], [-11620, -9640, 85, 0.30, 1], [-11330, -9330, 50, 0.14, 1]];
const WORDS = /* glsl */`
  slant = max(metres, 0.5 * max(length(goX), length(goY))); float ripple4 = 0.0; vec3 glow4 = vec3(0.0); float salt4 = 0.0, brine4 = 0.0;      // (the dunes' ripples, kept for the shade; light that is neither the sun's nor the sky's: LIGHT)
  if (rocky > 0.02) {
    // (in the Organ smoother still, and parted from top to bottom by joints: one stone, that comes away in slabs, with the dark that rain has drawn down it)
    vec2 o6 = land - vec2(4000.0, -14500.0); float mono6 = dot(o6, o6) < 1.7e7 ? smoothstep(0.25, 0.6, steep) : 0.0;
    alb *= mix(1.0, clamp(1.0 + mix(0.70, 0.30, mono6) * face, 0.5, 1.5) / clamp(1.0 + 1.35 * face, 0.35, 1.7), rocky); N = normalize(mix(N, Ng, mix(0.38, 0.66, mono6) * rocky));
    if (mono6 > 0.0 && metres < 6.0) {
      float s6 = floor(atan(Ng.z, Ng.x) * 1.2732395 + 0.5 + 0.45 * (mid - 0.5)) * 0.7853982, a6 = dot(land, vec2(-sin(s6), cos(s6))); vec2 g6 = vec2(metres / 53.0, 0.0), g7 = vec2(0.0, metres / 1300.0);
      float n6 = textureGrad(uNoise, vec2(a6 / 53.0 + s6, h / 1300.0), g6, g7).r, m6 = 0.0, part6 = 0.0; { vec4 q6 = textureGrad(uNoise, vec2(a6 / 21.0 + 0.4, h / 760.0), g6 * 2.5, g7 * 1.7); m6 = q6.g; part6 = smoothstep(0.42, 0.60, 0.6 * q6.b + 0.4 * mid); } float joint6 = 1.0 - smoothstep(0.012, 0.055 + 0.02 * metres, abs(n6 - 0.5));
      float l6 = h / 37.0 + 1.3 * (mid - 0.5) + 0.9 * (big - 0.5) + 0.11 * s6, k6 = floor(l6), e6 = fract(sin(k6 * 12.99 + s6 * 7.7) * 43758.5), u6 = l6 - k6, wide6 = max(0.035, metres / 37.0), bed6 = step(0.30, e6) * smoothstep(wide6, 0.0, abs(u6 - 0.5 * wide6)) * min(1.0, 0.055 / wide6 + 0.25);
      alb *= 1.0 - mono6 * rocky * (0.30 * joint6 * (0.35 + 0.65 * part6) * (1.0 - smoothstep(2.0, 6.0, metres)) + 0.17 * smoothstep(0.52, 0.74, m6) * part6 - 0.10 * smoothstep(0.45, 0.25, m6) + 0.42 * bed6 * smoothstep(0.30, 0.55, fine + 0.3 * part6)); alb *= mix(1.0, 0.84 + 0.30 * e6, 0.7 * mono6 * rocky); N = normalize(N + mono6 * rocky * vec3(0.0, 0.30 * smoothstep(3.0 * wide6, wide6, u6) * step(0.30, e6), 0.0));      // (it breaks along level seams too, a storey apart; the joints run from seam to seam, and the skin that rain has drawn is in rags)
      N = normalize(N + mono6 * 0.5 * (n6 - 0.5) * vec3(-sin(s6), 0.0, cos(s6))); }
    // (what has come down lies at the foot of every wall: blocks as large as houses and rubble between them, of all the beds above it, light on top and dark underneath)
    float scree6 = rocky * (1.0 - mono6) * smoothstep(0.46, 0.26, steep) * smoothstep(0.012, 0.05, steep) * (1.0 - smoothstep(1.6, 3.2, metres)); if (scree6 > 0.03) {
      const mat2 t6 = mat2(0.6, 0.8, -0.8, 0.6); float big6 = photo1(uOwn, 1, t6 * p / 83.0, t6 * goX / 83.0, t6 * goY / 83.0), few6 = metres < 0.9 ? photo1(uOwn, 1, p.yx / 23.0, goX.yx / 23.0, goY.yx / 23.0) * smoothstep(0.9, 0.4, metres) : 0.0; big6 += 0.6 * few6;
      alb = mix(alb, vec3(0.330, 0.178, 0.102) * (0.70 + 0.6 * fine), scree6 * (0.22 + 0.45 * smoothstep(0.17, 0.05, steep))); alb = mix(alb, alb * clamp(1.22 + 2.1 * big6, 0.42, 1.8), scree6); alb = mix(alb, vec3(0.355, 0.215, 0.138) * (0.75 + 0.5 * fine), scree6 * 0.55 * smoothstep(0.03, 0.14, big6 + 0.25 * (mid - 0.5))); }
  }      // (sandstone is worn smooth: less of the photograph's black and white than the islands' granite has)
  {
    // (sand thins out over gravel: no edge anywhere, where the four grounds as they are mixed for every country would draw one round each drift)
    float lake = max(1.0 - how.r - how.g - how.b, 0.0) * inside, clay4 = clamp((lake - 0.11) / 0.27, 0.0, 1.0); lake = max(lake - 0.4, 0.0) / 0.6;      // (what is left of one when three shares are told in sixteen steps each is seldom nothing: under a tenth it means nothing)
    float white = lake > 0.99 ? 1.0 : smoothstep(0.34, 0.62, lake + 0.55 * (fine - 0.5) + 0.9 * (mid - 0.5)) * smoothstep(0.01, 0.12, lake), damp = smoothstep(0.02, 0.24, lake) * smoothstep(1.0, 0.62, lake);
    vec3 dry = vec3(0.0); float loose = w.x + w.z + w.w, dune4 = smoothstep(0.84, 0.99, how.r) * smoothstep(40.0, 80.0, h);      // (not the beach)
    if (loose > 0.02) {
      // the plain. What water has done to it is told by the numbers (AREA.tells: how much has gone by; the floor of a wadi; a clay pan); what it has done by the ten metres stands in a picture (uRills), laid so that its rills run the way the ground falls
      float by5 = max(lies.g * inside - 0.7, 0.0) / 0.3, gone4 = lies.g > 0.69 ? 0.0 : lies.g * inside * 1.515, floor4 = smoothstep(0.445, 0.520, gone4 + 0.055 * (fine - 0.5)) * (1.0 - dune4), pan4 = smoothstep(0.30, 0.66, clay4 + 0.55 * (mid - 0.5) + 0.35 * (fine - 0.5)) * step(0.02, clay4), slow4 = vSlow.y;
      // (level ground is smooth, a slope is gullied; and some country more than other)
      float r4 = 0.0, lit4 = 0.0, long4 = log2(slant), flat4 = metres / slant, shown4 = (1.0 - dune4) * (1.0 - white) * (1.0 - smoothstep(16.0, 32.0, metres)) * smoothstep(0.54, 0.80, flat4) * 1.4 * max(smoothstep(0.46, 0.59, 0.6 * vSlow.x + 0.4 * mid), smoothstep(0.0028, 0.007, steep));      // (none far off, along the ground: there they tremble as he flies)
      if (shown4 > 0.16) {      // (which of eight ways the ground falls; the great ones, from high up, run as the country bends)
        bool great4 = metres > 4.4; vec2 fall4 = great4 ? vSlow - 0.5 : 0.50196 - textureLod(uLean, uv, 3.0).rg, a4 = abs(fall4) + 1e-6; float few4 = min(a4.x, a4.y), much4 = max(a4.x, a4.y), s4 = few4 / much4 + 0.46 * (fine - 0.5);
        // (one look: where one way of running gives way to the next they fade out and in again, along a torn line; and from high up the great ones take over, that are drawn after the same laws)
        shown4 *= (1.0 - 0.85 * smoothstep(0.147, 0.0, abs(s4 - 0.414))) * (great4 ? 0.8 * smoothstep(4.4, 5.3, metres) : (0.15 + 0.85 * smoothstep(0.005, 0.024, much4 + 0.4 * few4)) * (1.0 - smoothstep(3.6, 4.4, metres)));
        vec2 run4 = s4 > 0.414 ? sign(fall4) * 0.7071 : a4.x > a4.y ? vec2(sign(fall4.x), 0.0) : vec2(0.0, sign(fall4.y)), q4 = rill(run4, great4 ? 1.0 / 2700.0 : 1.0 / 640.0, max(0.0, long4 + (great4 ? -1.4 : 0.678) - 1.3 * flat4)); r4 = q4.x * shown4;
        lit4 = uEase < 0.6 ? q4.y * shown4 * (smoothstep(1.7, 2.9, metres) - 1.0) : 0.0; }
      // (whatever the distance, there is something as small as can just be seen: stones, brush, boulders, and with a low sun the long shadow behind each. Noise a point of the picture wide, one size taking over from the other as he comes nearer)
      float grain4 = 0.0, some4 = 2.1 * mix(smoothstep(1.0, 1.9, slant), smoothstep(0.45, 1.0, slant), 0.42 * low1) * smoothstep(0.52, 0.95, flat4) * (1.0 - 0.8 * smoothstep(0.30, 0.70, shown4)) * (1.0 - (1.0 - low1) * smoothstep(3.0, 4.4, slant)) * (1.0 - dune4); if (some4 > 0.15) { vec2 pg = uDayK.w > 0.5 ? vec2(dot(p, vec2(-uSunAz.y, uSunAz.x)), dot(p, uSunAz) * 0.20) : p; float s4 = floor(long4), at5 = long4 - s4, e4 = exp2(-s4) / 230.0, k5 = smoothstep(0.78, 0.96, at5); if (k5 < 1.0) grain4 = (1.0 - k5) * (textureLod(uNoise, pg * e4, at5).g - 0.5); if (k5 > 0.0) grain4 += k5 * (textureLod(uNoise, pg * e4 * 0.5, 0.0).g - 0.5); grain4 *= some4; }      // (where rills run they are the small things)
      // old ground, high between the beds, that no water has touched for ten thousand years: its stones lie close as a pavement and are nearly black. Lower down red earth, or gravel the colour of a lion, by the kilometre
      float kind4 = smoothstep(0.40, 0.60, 0.62 * slow4 + 0.38 * big + 0.16 * (mid - 0.5)), old4 = smoothstep(0.34, 0.17, gone4 + 0.30 * (mid - 0.5) + 0.22 * (fine - 0.5) + 1.0 * r4 + 0.30 * grain4) * smoothstep(0.40, 0.55, 0.62 * big + 0.24 * (1.0 - slow4) + 0.24 * mid - 0.05) * (1.0 - floor4) * (1.0 - smoothstep(0.012, 0.06, steep));
      vec3 earth = mix(vec3(0.300, 0.128, 0.062), vec3(0.352, 0.205, 0.116), kind4) * clamp(1.0 + 1.5 * (d2.x) + 1.25 * r4 + 0.40 * (mid - 0.5) + 0.30 * (big - 0.5) + 0.55 * grain4, 0.35, 1.8);
      earth = mix(earth, vec3(0.128, 0.076, 0.053) * clamp(1.0 + 1.8 * d2.x + 1.5 * r4 + 0.4 * (fine - 0.5) + 0.8 * grain4, 0.4, 1.7), 0.88 * old4);
      earth = mix(earth, vec3(0.455, 0.285, 0.165) * (0.9 + 0.5 * d2.x), 0.62 * smoothstep(0.05, 0.26, r4 + 0.25 * (gone4 - 0.25)));      // (silt in the rills)
      float s1 = how.r / max(how.r + how.b, 0.02); s1 = smoothstep(0.27, 0.75, s1 + 0.36 * (fine - 0.5) + 0.7 * max(tone.z, -0.2) + 0.9 * r4 + 0.40 * grain4) * mix(0.75, 1.0, dune4);
      dry = mix(earth, ${v3(SAND)} * clamp(1.0 + 0.95 * tone.x + 0.26 * (mid - 0.5) + 0.2 * (big - 0.5), 0.4, 1.6) * (1.0 + 0.42 * grain4), s1);
      if (floor4 > 0.0) {      // (threads of pale sand round bars of gravel, along the wadi: what has gone by is the same all along a bank, so its lines run as the water did; and brush under the banks)
        vec2 at4 = vec2(gone4 * 1.35 + 0.55 * (mid - 0.5) + 0.10 * (fine - 0.5), dot(p, vec2(0.6, 0.8)) / 1100.0); float b4 = 0.8 * (textureLod(uNoise, at4, max(0.0, log2(metres * 0.7))).r - 0.5), bar4 = smoothstep(0.03, -0.13, b4 + 0.35 * (fine - 0.5));
        vec3 bed4 = mix(vec3(0.440, 0.262, 0.146), vec3(0.262, 0.142, 0.082), 0.70 * bar4) * (1.0 + 0.7 * b4 + 1.3 * d2.x + 0.4 * (mid - 0.5)); dry = mix(dry, bed4, 0.94 * floor4); float edge4 = floor4 * (1.0 - floor4) * 4.0; dry = mix(dry, vec3(0.110, 0.088, 0.044), 0.55 * edge4 * smoothstep(0.42, 0.62, fine)); }
      // the floor of the canyon: what each flood has left as it fell, one step under the other, all along the river: bars of cobbles, sheets of silt, sand; damp where the water is near
      if (by5 > 0.02) { float b5 = textureLod(uNoise, vec2(by5 * 2.3 + 0.42 * (mid - 0.5) + 0.10 * (fine - 0.5), dot(p, vec2(0.6, 0.8)) / 830.0), max(0.0, log2(metres * 0.9))).r + 0.30 * (fine - 0.5), much5 = smoothstep(0.02, 0.30, by5) * (1.0 - floor4);
        vec3 shore5 = mix(mix(vec3(0.250, 0.150, 0.096), vec3(0.400, 0.238, 0.138), smoothstep(0.42, 0.50, b5)), vec3(0.470, 0.305, 0.186), smoothstep(0.54, 0.62, b5)) * clamp(1.0 + 1.6 * d2.x + 0.8 * r4 + 0.5 * grain4, 0.45, 1.6); dry = mix(dry, shore5, 0.78 * much5); dry *= 1.0 - 0.40 * smoothstep(0.80, 0.90, by5 + 0.10 * (fine - 0.5)); }
      if (pan4 > 0.0) { float c4 = tone.w; dry = mix(dry, mix(vec3(0.270, 0.158, 0.095), vec3(0.430, 0.285, 0.172), smoothstep(0.25, 0.95, pan4 + 0.5 * (fine - 0.5))) * (1.0 - 1.6 * c4 + 0.6 * (mid - 0.5)), 0.88 * pan4); }
      N.xz += uSunAz * (clamp(lit4 * 5.0, -0.22, 0.22) * mix(1.0, 0.62, uDayK.w) * (1.0 - floor4) * (1.0 - pan4) * (w.x + w.z));      // (made one long again further down)
      // (sheets of sand on the plain are rippled too, for whoever flies low over them)
      // (and from higher up low waves of it, fifty metres from one to the next)
      if (metres < 5.0 && s1 > (metres < 1.3 ? 0.40 : 0.55) || dune4 > 0.0) { float sheet4 = (1.0 - pan4) * (1.0 - floor4) * smoothstep(0.42, 0.58, 0.5 * mid + 0.5 * vSlow.y), wave4 = max(dune4 * w.x, 0.42 * sheet4 * smoothstep(0.55, 0.95, s1) * smoothstep(5.0, 3.6, metres)); sheet4 = max(dune4 * w.x, 0.9 * sheet4 * smoothstep(0.40, 0.80, s1) * (1.0 - smoothstep(0.7, 1.3, metres)));
      if (max(wave4, sheet4) > 0.02 && metres < 11.0) {      // the back of a dune: ripples as long as a lorry and as a man, across the wind
        const mat2 a4 = mat2(0.927, -0.375, 0.375, 0.927); float near6 = uEase < 0.6 ? 1.0 - smoothstep(0.6, 1.5, metres) : 0.0, sun4 = (a4 * uSunAz).x; sun4 = (sun4 < 0.0 ? min(sun4, -0.42) : max(sun4, 0.42)) * RISE; vec2 q4 = a4 * p, q5 = a4 * goX, q6 = a4 * goY;
        float l5 = 0.0; if (wave4 > 0.0) l5 = wave4 * photo1(uRills, 2, q4 / 830.0, q5 / 830.0, q6 / 830.0) * sun4 * -8.0 / 830.0 * (1.0 - smoothstep(6.0, 11.0, metres)); if (near6 * sheet4 > 0.0) l5 -= sheet4 * photo1(uRills, 2, q4 / 97.0, q5 / 97.0, q6 / 97.0) * sun4 * mix(1.3, 0.8, dune4) / 97.0 * near6;
        float slip4 = smoothstep(0.035, 0.105, steep); l5 *= (1.0 - 0.85 * slip4) * mix(0.62, 0.80, uDayK.w) * (0.25 + 1.0 * smoothstep(0.34, 0.64, 0.6 * mid + 0.4 * vSlow.y));      // (none on the steep front: there the sand slides, in tongues that begin under the crest)
        if (slip4 * dune4 > 0.0 && metres < 5.0) { vec2 down4 = normalize(-Ng.xz + 1e-5), down5 = vec2(-0.927, -0.375) * sign(dot(down4, vec2(-0.927, -0.375))); float t5 = textureGrad(uNoise, vec2(dot(p, vec2(-down5.y, down5.x)) / 31.0, dot(p, down5) / 290.0), vec2(metres / 31.0, 0.0), vec2(0.0, metres / 290.0)).r - 0.5; dry *= 1.0 + slip4 * dune4 * w.x * 0.55 * t5 * (1.0 - smoothstep(2.5, 5.0, metres)); }
        N = normalize(N + vec3(uSunAz.x, 0.0, uSunAz.y) * l5); dry *= clamp(1.0 + 0.8 * l5, 0.6, 1.4); ripple4 = l5; } }
      if (damp > 0.0) dry = mix(dry, vec3(0.150, 0.088, 0.050) * (0.75 + 0.6 * mid), 0.72 * damp); { float sage4 = max(metres < 1.1 ? smoothstep(-0.24, -0.36, d2.x) : 0.0, metres < 5.0 ? smoothstep(-0.20, -0.34, r4 * smoothstep(5.0, 3.0, metres)) : 0.0) * (1.0 - s1); if (sage4 > 0.03) dry = mix(dry, ${v3(SAGE)} * (0.7 + 0.7 * fine), 0.85 * sage4 * (1.0 - pan4)); }
      // stones and cracks for whoever flies low: the same picture of heights at two sizes, asked twice, a step apart toward the sun
      float low8 = (1.0 - smoothstep(0.5, 1.05, metres)) * (1.0 - white); if (low8 > 0.0 && uEase < 0.6) {
        const mat2 t8 = mat2(0.8, 0.6, -0.6, 0.8); float cot8 = min(length(uSunDir.xz) / max(uSunDir.y, 0.10), 3.2), many = low8 * mix(1.0, 0.34, s1) * (1.0 - smoothstep(0.80, 0.97, how.r)) * (0.45 + 1.1 * smoothstep(0.36, 0.62, 0.5 * mid + 0.5 * fine)), close8 = smoothstep(0.17, 0.05, metres), step8 = max(0.11, metres * 1.25);
        if (many > 0.07) { vec2 p8 = t8 * p / 37.0, x8 = t8 * goX / 37.0, y8 = t8 * goY / 37.0; float h8 = photo1(uOwn, 1, p8, x8, y8), rel8 = h8 - photo1(uOwn, 1, p8 + t8 * uSunAz * step8 / 37.0, x8, y8), top8 = smoothstep(-0.12, 0.02, h8), crack8 = smoothstep(-0.27, -0.36, h8);
        if (close8 > 0.0) { float s = 7.9, h9 = photo1(uOwn, 1, p / s, goX / s, goY / s); rel8 += close8 * (h9 - photo1(uOwn, 1, (p + uSunAz * max(0.024, metres * 1.25)) / s, goX / s, goY / s)); top8 = max(top8, close8 * smoothstep(-0.10, 0.04, h9)); crack8 = max(crack8, close8 * smoothstep(-0.27, -0.36, h9)); }
        dry = mix(dry, mix(vec3(0.215, 0.118, 0.074), vec3(0.42, 0.29, 0.20), fract(h8 * 23.0)), 0.55 * min(top8 * many, 1.0)); dry *= clamp(1.0 + 2.1 * cot8 * rel8 * many, 0.32, 1.85) * (1.0 - 0.45 * crack8 * many); } }
      // (and red rubble runs out from the foot of a wall over whatever lies before it, thinner and thinner)
      if (by5 > 0.02 && how.g > 0.004) { float spill4 = smoothstep(0.03, 0.42, how.g * inside + 0.30 * (fine - 0.5) + 0.16 * (mid - 0.5)) * smoothstep(0.02, 0.15, by5); dry = mix(dry, vec3(0.285, 0.128, 0.066) * clamp(1.0 + 1.9 * d2.x + 0.9 * (fine - 0.5), 0.45, 1.6), 0.72 * spill4); }      // (in the canyon alone: up on the tables there is a little rock told everywhere, and all of them went red)
 alb = w.y * stone + loose * mix(dry, ${v3(SALTY)} * clamp(1.0 + 2.1 * tone.w + 0.3 * (mid - 0.5), 0.3, 1.6), white); gloss = max(gloss, 0.25 * damp * (1.0 - white)); }
    { vec2 o6 = land - vec2(4000.0, -14500.0); if (dot(o6, o6) < 1.7e7 && h > 226.0) alb *= mix(vec3(1.0), vec3(0.98, 0.72, 0.54), max(smoothstep(236.0, 290.0, h), smoothstep(0.012, 0.05, steep)) * (1.0 - rocky)); }      // (what lies on the pillars is what they are made of)
    // (from a few hundred metres up its small net is gone, and a wide one shows: plates as large as fields, ridged at the seams)
    if (white > 0.01) { mat2 t4 = mat2(0.94, 0.342, -0.342, 0.94); float far4 = smoothstep(0.12, 0.7, metres), net4 = photo1(uOwn, 3, t4 * p / 390.0, t4 * goX / 390.0, t4 * goY / 390.0) + 0.8 * photo1(uOwn, 3, p.yx / 1370.0 + 0.3, goX.yx / 1370.0, goY.yx / 1370.0); alb *= 1.0 + white * (0.5 + 1.1 * far4) * net4 * 1.25; alb = mix(alb, alb * vec3(0.93, 0.80, 0.66), white * 0.8 * smoothstep(0.50, 0.68, textureLod(uNoise, p / 1900.0 + 0.2, 1.0).r)); }
    // (the lake: brown and wet round its edge, where what little water there is comes up) paler and greyer sheets of it
    alb = mix(alb, alb * vec3(0.90, 0.86, 0.80), white * smoothstep(0.42, 0.62, big + 0.35 * (mid - 0.5))); 
    // brine that the last rain left on it: sheets a finger deep, that hold the sky. None on the field nor where Old Patience goes
    if (white > 0.3) { vec2 q8 = land - vec2(11000.0, 3500.0); float dry8 = smoothstep(2300.0, 2900.0, max(abs(q8.x), abs(q8.y) * 1.6)) * (uBigAt.w > 0.0 && uBigUp > 0.0 ? smoothstep(1200.0, 2600.0, length(p - uBigAt.xz)) : 1.0), n8 = 0.60 * textureLod(uNoise, p / 2700.0 + 0.17, max(0.0, lodM - 4.4)).r + 0.27 * mid + 0.13 * vSlow.y + 0.05 * (fine - 0.5) + 0.05 * (1.0 - lake), wet8 = smoothstep(0.560, 0.576, n8) * dry8 * white, rim8 = smoothstep(0.525, 0.560, n8) * (1.0 - smoothstep(0.560, 0.576, n8)) * dry8 * white;
      alb *= 1.0 - 0.22 * rim8; alb = mix(alb, vec3(0.255, 0.262, 0.240) * (0.8 + 0.4 * mid), 0.80 * wet8); gloss = max(gloss, 1.5 * wet8); N = normalize(mix(N, vec3(0.0, 1.0, 0.0), 0.92 * wet8)); brine4 = wet8; }
    // under something that weighs as much as Old Patience the lake breaks: its net opens, black brine stands in the seams, plates tilt; the nearer to her the wider (uBigAt: where she is, src/moment.js; a storm is round and breaks nothing)
    if (white > 0.05 && uBigAt.w > 0.0 && uBigUp > 0.0) { vec2 b4 = p - uBigAt.xz; b4 = max(abs(vec2(dot(b4, uBigWay.xy), b4.y * uBigWay.x - b4.x * uBigWay.y)) - uBigWay.zw, 0.0); float open4 = smoothstep(380.0 + uBigWay.z, 30.0, length(b4) + 260.0 * (mid - 0.5)); if (open4 > 0.0) {
      mat2 t6 = mat2(0.94, 0.342, -0.342, 0.94); float wide4 = 390.0 * clamp(uBigWay.z / 180.0, 1.0, 3.0), seam4 = max(max(photo1(uOwn, 3, t6 * p / wide4, t6 * goX / wide4, t6 * goY / wide4), 0.92 * photo1(uOwn, 3, t6 * p / 390.0, t6 * goX / 390.0, t6 * goY / 390.0)), 0.85 * photo1(uOwn, 3, p.yx / 140.0, goX.yx / 140.0, goY.yx / 140.0)); seam4 = smoothstep(0.155 - 0.085 * open4, 0.205 - 0.075 * open4, seam4 + 0.05 * (fine - 0.5)) * white; alb = mix(alb, vec3(0.030, 0.026, 0.024), seam4 * min(1.0, 1.3 * open4)); gloss = max(gloss, 0.5 * seam4 * open4); N = normalize(N + 0.22 * open4 * vec3(fine - 0.5, 0.0, mid - 0.5)); } }
    // stones that have lain ten thousand years in the sun go dark; where water has run between them they are pale and red
    float dark1 = smoothstep(0.525, 0.645, mid * 0.45 + big * 0.55 + 0.26 * (fine - 0.5)) * w.z; if (dark1 > 0.01) alb = mix(alb, vec3(dot(alb, vec3(0.4, 0.4, 0.2))) * vec3(0.98, 0.72, 0.56), 0.6 * dark1) * (1.0 - 0.34 * dark1);
    // sand is palest on the backs of the dunes and red in their lee
    alb *= mix(vec3(1.0), back > 0.0 ? vec3(1.10, 1.12, 1.16) : vec3(0.90, 0.84, 0.78), w.x * min(abs(back) * 1.4, 1.0)); alb *= mix(vec3(1.0), vec3(0.74, 0.66, 0.60), w.x * smoothstep(0.045, 0.13, steep));      // (and their steep fronts, where it slides, darker than their backs)
    // where somebody has driven, once, and nobody has swept it since: two ruts across the plain, or across the salt
    if (metres < 1.1 && w.y < 0.5) { vec2 l8 = vec2(dot(land, vec2(0.857, 0.515)), dot(land, vec2(-0.34, 0.94))) + vec2(1300.0, 900.0) * (big - 0.5) + 60.0 * (mid - 0.5); l8 = (fract(l8 / vec2(970.0, 1310.0)) - 0.5) * vec2(970.0, 1310.0); float r8 = max(tar(abs(l8.x) - 0.95, 0.24), 0.8 * tar(abs(l8.y) - 0.95, 0.24)) * (1.0 - smoothstep(0.6, 1.1, metres)) * smoothstep(0.30, 0.50, fine + 0.9 * (mid - 0.5) + 0.06) * (1.0 - w.y); alb *= 1.0 - r8 * mix(0.40, 0.22, white); }
    // sand that runs over the ground before the wind: snakes of it, in the storm (on any other day it comes off the dunes' crests: desert-life.js)
    float run1 = uBlown * smoothstep(12.0, 3.0, metres); if (run1 > 0.01) { vec2 g1 = vec2(dot(land, vec2(0.927, 0.375)), dot(land, vec2(-0.375, 0.927))); float s2 = textureLod(uNoise, vec2(g1.x / 330.0 - uTime * 0.058, g1.y / 41.0 + 0.35 * mid), max(0.0, log2(metres * 4.0))).r * 0.6 + textureLod(uNoise, vec2(g1.x / 120.0 - uTime * 0.13, g1.y / 13.0 + 0.8 * mid), max(0.0, log2(metres * 12.0))).g * 0.4; alb = mix(alb, vec3(0.50, 0.30, 0.165), run1 * smoothstep(0.47, 0.66, s2) * 0.75); }
    // a low sun: every rim of the salt and every grain stands in it, lit on one side; so flat ground is brighter and warmer than flat ground should be, and what lies in shadow is blue
    float late1 = 1.0 - smoothstep(0.08, 0.34, uSunDir.y);
    // (a plain is never as smooth as its twenty-metre heights: every long back is a hundred small ones, that all lean the same way. So gentle slopes take the light as if they were steeper, the lower the sun the more)
    N = normalize(N + vec3(Ng.x, 0.0, Ng.z) * ((1.4 + 0.6 * late1) * (1.0 - smoothstep(0.004, 0.05, steep)) * (1.0 - rocky)));
    if (late1 > 0.0 && uSunDir.y > 0.0) {
      shadeAt.x += (0.17 * (fine - 0.5) + 0.07 * (mid - 0.5)) * (1.0 - w.y) * late1;      // (the edge of a long shadow is torn by every bush and stone it lies over: from straight above it was a smudge)
      open *= 1.0 - 0.64 * late1;      // (and what the sun does not reach is dark: the land's own sum gives a low sun two and a half skies, for the green islands)
      // (whoever has the sun behind him sees the lit side of every stone and tussock; whoever looks into it sees their shadows)
      float from1 = dot(rd.xz / max(length(rd.xz), 1e-3), uSunAz); N = normalize(N + vec3(uSunAz.x, 0.0, uSunAz.y) * late1 * (0.05 * white + 0.14 * (1.0 - w.y) * (1.0 - white)) * (1.0 - 0.60 * from1));
      gloss = max(gloss, 0.55 * white * late1 * smoothstep(-0.35, 0.65, from1)); salt4 = white;      // (salt is damp when the sun is low: it shines toward it)
      if (white > 0.05) { vec2 d5 = uSunAz * max(0.22, metres * 1.3), d6 = uSunAz * max(2.6, metres * 1.3); float rim1 = photo1(uOwn, 3, p / 34.0, goX / 34.0, goY / 34.0) - photo1(uOwn, 3, (p + d5) / 34.0, goX / 34.0, goY / 34.0); mat2 t5 = mat2(0.94, 0.342, -0.342, 0.94); rim1 = rim1 * smoothstep(0.55, 0.10, metres) + 1.3 * (photo1(uOwn, 3, t5 * p / 390.0, t5 * goX / 390.0, t5 * goY / 390.0) - photo1(uOwn, 3, t5 * (p + d6) / 390.0, t5 * goX / 390.0, t5 * goY / 390.0)); N = normalize(N + vec3(uSunAz.x, 0.0, uSunAz.y) * clamp((1.0 - brine4) * rim1 * mix(0.26, 1.2, smoothstep(0.2, 0.9, metres)) * (1.0 - 0.6 * smoothstep(1.2, 4.0, metres)), -0.10, 0.18) * white * late1); }
    }
    // the arch's shadow, thrown along the canyon's floor and up its wall
    { vec3 a1 = vec3(${f1(ARCH.x)}, ${f1(TOP - 22)}, ${f1(ARCH.z)}); vec2 q3 = land - a1.xz; if (dot(q3, q3) < 1.0e6 && uSunDir.y > 0.05) { q3 += uSunDir.xz * ((a1.y - h) / uSunDir.y); float s3 = dot(q3, vec2(${v2(-ARCH.dz)}, ${v2(ARCH.dx)})), u3 = dot(q3, vec2(${v2(ARCH.dx)}, ${v2(ARCH.dz)})); if (h < a1.y - 30.0) shadeAt.x = min(shadeAt.x, mix(1.0, 0.44, smoothstep(${f1(HALF_SPAN)}, ${f1(HALF_SPAN - 30)}, abs(s3)) * smoothstep(38.0, 26.0, abs(u3) + 5.0 * (fine - 0.5)))); } }
    // where people have been: the five places are asked for once, all together (a hundredth of a frame for each question, and nearly all the country is none of them)
    vec4 x9 = land.x - vec4(11000.0, -3000.0, -13350.0, -11460.0), z9 = land.y - vec4(3500.0, 12500.0, 13690.0, -9430.0); x9 = (x9 * x9 + z9 * z9) * vec4(${v2(1e6 / 2550 ** 2)}e-6, ${v2(1e6 / 1700 ** 2)}e-6, ${v2(1e6 / 720 ** 2)}e-6, ${v2(1e6 / 2300 ** 2)}e-6);
    vec2 q6 = land - vec2(${f1(WORKS.x)}, ${f1(WORKS.z)}); if (min(min(min(x9.x, x9.y), min(x9.z, x9.w)), dot(q6, q6) * 1.45e-6) < 1.0) {
    // the salt works on the west shore: pans behind banks of mud, none like the next, the brine in them green, then rose, then rust, then a crust; some have been given up and the lake has them again
    if (dot(q6, q6) < 6.9e5) { vec2 g6 = mat2(${f5(Math.cos(WORKS.turn))}, ${f5(-Math.sin(WORKS.turn))}, ${f5(Math.sin(WORKS.turn))}, ${f5(Math.cos(WORKS.turn))}) * q6 + 9.0 * (vec2(mid, big) - 0.5) + vec2(9.0 * sin(q6.y * 0.013), 7.0 * sin(q6.x * 0.017)); float out6 = max(abs(g6.x - 40.0) - 370.0, abs(g6.y) - 500.0) + 130.0 * (mid - 0.5) + 60.0 * (vSlow.y - 0.5);
      // (trodden and driven ground along the bank, dark with old brine)
      float yard6 = smoothstep(46.0, 16.0, abs(g6.x + 400.0) + 34.0 * (fine - 0.5) + 40.0 * (mid - 0.5)) * smoothstep(420.0, 260.0, abs(g6.y - 20.0)); alb = mix(alb, vec3(0.235, 0.165, 0.112) * (0.65 + 0.7 * fine), 0.80 * yard6);
      // (brine is let from one pan into the next: green and deep where it comes in, far out; rose and rust as it thickens; a wet crust by the bank, where it is raked. So neighbours are of one colour, nearly)
      if (out6 < 0.0) { float rim6, dice6, far6 = (g6.x + 330.0) / 700.0;
        if (g6.x + 30.0 * (big - 0.5) > -205.0) {      // (the old ponds: wherever a bank was easy to throw up, no two alike)
          vec2 c6 = g6 / vec2(176.0, 132.0) + 0.5 * vec2(mid - 0.5, fine - 0.5), i6 = floor(c6), id6 = vec2(0.0); float a7 = 9.0, b7 = 9.0; for (int v = -1; v < 2; v++) for (int u = -1; u < 2; u++) { vec2 o7 = i6 + vec2(u, v), h7 = fract(sin(vec2(dot(o7, vec2(127.1, 311.7)), dot(o7, vec2(269.5, 183.3)))) * 4375.85), d7 = o7 + 0.10 + 0.80 * h7 - c6; float q7 = dot(d7, d7); if (q7 < a7) { b7 = a7; a7 = q7; id6 = h7; } else if (q7 < b7) b7 = q7; }
          rim6 = (sqrt(b7) - sqrt(a7)) * 70.0; dice6 = id6.x; }
        else { float half6 = step(-268.0, g6.x), y6 = g6.y + 17.0 * half6 + 0.10 * g6.x, h6 = 31.0 + 9.0 * half6, at6 = mod(y6, h6), in6 = g6.x + 268.0; dice6 = fract(sin(floor(y6 / h6) * 311.7 + 57.0 * half6) * 4375.85); rim6 = min(min(at6, h6 - at6), min(abs(in6), 63.0 - abs(in6))); }      // (by the yard, where it is raked: narrow ones side by side)
        rim6 += 2.4 * (fine - 0.5) + 3.0 * (mid - 0.5); float left6 = dice6 < 0.22 ? 0.10 : 1.0;
        float age6 = clamp(1.0 - 1.05 * far6 + 0.55 * (dice6 - 0.6) + 0.5 * (big - 0.5) + 0.28 * (fine - 0.5), 0.0, 1.0); vec3 brine6 = mix(mix(vec3(0.150, 0.165, 0.135), vec3(0.265, 0.185, 0.140), smoothstep(0.10, 0.42, age6)), mix(vec3(0.295, 0.150, 0.112), vec3(0.330, 0.255, 0.200), smoothstep(0.70, 0.92, age6)), smoothstep(0.42, 0.64, age6));
        float crust6 = max(smoothstep(4.0 + 22.0 * age6, 1.0, rim6 + 15.0 * (fine - 0.5) + 18.0 * (mid - 0.5)), smoothstep(0.80, 1.0, age6 + 0.5 * (mid - 0.5))) * 0.8; vec3 pan6 = mix(brine6 * (0.78 + 0.50 * fine), vec3(0.400, 0.352, 0.290) * (0.76 + 0.50 * fine), crust6); float here6 = left6 * smoothstep(0.0, -22.0, out6); alb = mix(alb, pan6, 0.86 * here6);
        float wet6 = here6 * (1.0 - crust6) * smoothstep(0.90, 0.60, age6); gloss = max(gloss * (1.0 - 0.7 * here6), 1.35 * wet6); brine4 = max(brine4 * (1.0 - here6), wet6); N = normalize(mix(N, vec3(0.02 * (fine - 0.5), 1.0, 0.02 * (mid - 0.5)), 0.90 * wet6));
        float bank6 = smoothstep(2.4 + 0.5 * metres, 0.8, rim6) * smoothstep(0.0, -8.0, out6) * (0.25 + 0.75 * smoothstep(0.30, 0.46, fine + (left6 < 0.5 ? -0.14 : 0.10))) * min(1.0, 2.4 / max(metres, 1.0)); alb = mix(alb, vec3(0.205, 0.142, 0.096) * (0.75 + 0.5 * fine), 0.80 * bank6); gloss *= 1.0 - bank6; } }
    vec2 q1 = land - vec2(${f1(FIELD.x)}, ${f1(FIELD.z)});
    if (abs(q1.x) < 2300.0 && q1.y > -760.0 && q1.y < 120.0) {
      float lines = 0.0, rolled = 0.0, in1 = clamp((2000.0 - abs(q1.x)) / max(metres, 0.05), 0.0, 1.0);
      rolled = clamp((31.0 - abs(q1.y)) / max(metres, 0.05), 0.0, 1.0) * in1; lines = (tar(abs(q1.y) - 29.5, 1.1) + tar(q1.y, 0.55) * step(0.42, fract(q1.x / 70.0))) * in1;
      lines += step(abs(abs(q1.x) - 1962.0), 24.0) * step(abs(q1.y), 26.0) * smoothstep(0.8, 0.2, metres / 3.0) * step(0.5, fract(q1.y / 6.4)) + tar(abs(q1.x) - 1990.0, 1.2) * step(abs(q1.y), 29.0);
      float k1 = clamp(floor((q1.x + 1400.0) / 560.0 + 0.5), 0.0, 5.0), u1 = q1.x + 1400.0 - 560.0 * k1, way1 = clamp((11.0 - abs(u1)) / max(metres, 0.05), 0.0, 1.0) * step(-500.0, q1.y) * step(q1.y, -29.0);
      float along1 = clamp((11.0 - abs(q1.y + 330.0)) / max(metres, 0.05), 0.0, 1.0) * step(abs(q1.x), 1411.0); rolled = max(rolled, max(way1, along1)); { vec2 a6 = abs(vec2(u1, q1.y + 490.0)) - vec2(37.0, 37.0); rolled = max(rolled, clamp(-max(a6.x, a6.y) / max(metres, 0.05) + 0.5, 0.0, 1.0)); }      // (and a square before each)
      lines += tar(u1, 0.35) * step(-500.0, q1.y) * step(q1.y, -29.0) + tar(q1.y + 330.0, 0.35) * step(abs(q1.x), 1411.0) + tar(abs(u1) - 10.6, 0.3) * way1 * step(11.0, abs(q1.y + 330.0));
      float tyre = smoothstep(16.0, 2.0, abs(abs(q1.y) - 5.0)) * smoothstep(900.0, 1500.0, abs(q1.x)) * in1 * step(abs(q1.y), 30.0);      // (rubber, where they come down)
      alb = mix(alb, vec3(0.40, 0.365, 0.315) * (0.86 + 0.28 * fine), 0.75 * rolled); alb = mix(alb, vec3(0.05, 0.048, 0.046), 0.45 * tyre); alb = mix(alb, vec3(0.028, 0.026, 0.025), 0.9 * min(lines, 1.0));
    }
    // (the long shadow of whatever great thing crosses it is LAND's: giant.js, moment.js) that of the six sheds
    { vec2 q7 = land - vec2(${f1(FIELD.hangars[0][0])}, ${f1(FIELD.hangars[0][1])}); if (late1 > 0.0 && q7.y > -140.0 && q7.y < 140.0 && q7.x > -520.0 && q7.x < 3300.0 && uSunDir.y > 0.01) {
      float k7 = clamp(floor(q7.x / 560.0 + 0.5 + 0.44 * sign(uSunAz.x)), 0.0, 5.0); q7.x -= 560.0 * k7; vec2 s7 = uSunAz + vec2(1e-4) * (step(0.0, uSunAz) * 2.0 - 1.0), i7 = (-sign(s7) * vec2(31.0, 23.0) - q7) / s7, o7 = (sign(s7) * vec2(31.0, 23.0) - q7) / s7; float t7 = max(max(i7.x, i7.y), 0.0);
      shadeAt.x = min(shadeAt.x, mix(1.0, 0.44, late1 * smoothstep(-3.0, 3.0, min(o7.x, o7.y) - t7) * smoothstep(3.0, -3.0, t7 * uSunDir.y / max(length(uSunDir.xz), 1e-3) - 15.0))); } }
    // what has been driven over and spilt on: the oil field, the harbour, the town
    vec2 q2 = land - vec2(-3000.0, 12500.0); float r2 = length(q2); if (r2 < 1700.0) {
      if (r2 < 1250.0 && w.y < 0.5) { float a8 = atan(q2.x, -q2.y) * 1.4323945, k8 = floor(a8 + 0.5), l8 = r2 * sin((a8 - k8) * 0.6981317), n8 = fine, m8 = mid, off8 = l8 + 34.0 * (mid - 0.5) + 16.0 * (m8 - 0.5), well8 = length(vec2(l8, r2 - 900.0));      // (from the farm to every well the ground is driven bare, and round each lies a yard)
        float way8 = smoothstep(17.0, 5.0, abs(off8) + 9.0 * (n8 - 0.5)) * smoothstep(940.0, 900.0, r2) * smoothstep(120.0, 190.0, r2) + 0.75 * smoothstep(15.0, 4.0, abs(r2 - 900.0 + 60.0 * (mid - 0.5) + 14.0 * (n8 - 0.5))), pad8 = smoothstep(96.0, 52.0, well8 + 62.0 * (m8 - 0.5) + 26.0 * (n8 - 0.5));
        alb = mix(alb, vec3(0.345, 0.215, 0.130) * (0.74 + 0.52 * n8), 0.80 * max(min(way8, 1.0), pad8)); alb *= 1.0 - 0.35 * smoothstep(2.6, 0.8, abs(abs(off8) - 3.2)) * way8 * smoothstep(1.6, 0.6, metres); alb = mix(alb, vec3(0.060, 0.044, 0.033), 0.72 * pad8 * smoothstep(0.55, 0.68, 0.5 * n8 + 0.5 * m8)); }
      if (r2 < 800.0) { float n6 = textureLod(uNoise, p / 61.0, max(lodM + 2.07, 0.0)).g, n5 = textureLod(uNoise, p / 211.0, max(lodM + 0.28, 0.0)).r, yard6 = smoothstep(420.0, 130.0, r2 + 330.0 * (n5 - 0.5) + 90.0 * (n6 - 0.5)); alb = mix(alb, vec3(0.205, 0.122, 0.072) * (0.60 + 0.80 * n6), 0.82 * yard6); alb = mix(alb, vec3(0.045, 0.034, 0.026), 0.70 * smoothstep(0.60, 0.70, n6 * 0.55 + n5 * 0.45) * smoothstep(620.0, 200.0, r2)); } float worn1 = smoothstep(1700.0, 500.0, r2) * smoothstep(0.42, 0.62, mid + 0.25 * (fine - 0.5)); alb = mix(alb, vec3(0.30, 0.175, 0.098), 0.45 * worn1); alb *= 1.0 - 0.30 * smoothstep(0.55, 0.78, textureLod(uNoise, p / 137.0, lodM + 0.9).g) * smoothstep(1200.0, 500.0, r2) * smoothstep(0.42, 0.62, mid);
${FLARES.map(q => `      { vec2 q9 = land - vec2(${f1(q.x)}, ${f1(q.z)}); float r9 = length(q9 - vec2(0.927, 0.375) * 14.0) + 30.0 * (mid - 0.5) + 14.0 * (fine - 0.5); alb = mix(alb, vec3(0.030, 0.024, 0.020) * (0.7 + 0.8 * fine), 0.88 * smoothstep(74.0, 20.0, r9)); }`).join('\n')} }      // (burnt black under the flares)
    q2 = land - vec2(-13350.0, 13690.0); r2 = length(q2); if (r2 < 720.0) { float n6 = textureLod(uNoise, p / 61.0, max(lodM + 2.07, 0.0)).g, n5 = textureLod(uNoise, p / 211.0, max(lodM + 0.28, 0.0)).r; alb = mix(alb, vec3(0.225, 0.140, 0.088) * (0.60 + 0.80 * n6), 0.80 * smoothstep(520.0, 220.0, r2 + 300.0 * (n5 - 0.5) + 80.0 * (n6 - 0.5)) * (1.0 - w.y)); alb *= 1.0 - 0.55 * smoothstep(0.58, 0.70, n6 * 0.55 + n5 * 0.45) * smoothstep(560.0, 200.0, r2); }      // (the harbour's yard)
    q2 = abs(land - vec2(-11500.0, -8960.0)) - vec2(560.0, 17.0); if (q2.x < 60.0 && q2.y < 14.0) { float s1 = smoothstep(8.0, -6.0, max(q2.x * 0.5, q2.y + 9.0 * (fine - 0.5) + 6.0 * (mid - 0.5))); alb = mix(alb, vec3(0.40, 0.235, 0.130) * (0.84 + 0.32 * fine), 0.85 * s1); alb *= 1.0 - 0.30 * s1 * smoothstep(0.55, 0.0, abs(abs(land.y + 8960.0) - 2.6)) * (0.5 + 0.5 * mid); }
    // round Fort Tamar: a town of a thousand years. For half a mile the ground is trodden bare and pale; plots that were tilled in years with rain, walled with their own stones, thinner the farther out; and tracks from every side, that part and meet
    { vec2 q3 = land - vec2(-11460.0, -9430.0); float r3 = length(q3); if (r3 < 2300.0 && w.y < 0.5) {
      float n3 = fine, m3 = mid, far3 = r3 + 620.0 * (m3 - 0.5) + 130.0 * (n3 - 0.5), off3 = max(smoothstep(20.0, 30.0, abs(land.y + 8960.0)), smoothstep(570.0, 600.0, abs(land.x + 11500.0))), bare3 = smoothstep(980.0, 330.0, far3) * off3;      // (off3: not on the strip)
      alb = mix(alb, vec3(0.330, 0.200, 0.118) * (0.72 + 0.56 * n3), 0.62 * bare3);
      // (plots of every size, in lots where the ground holds a little water and none between; most lie fallow and are told by their walls alone, half of them gone under)
      if (r3 < 1500.0) { vec2 g3 = mat2(0.94, 0.342, -0.342, 0.94) * q3 + 40.0 * (vec2(m3, m3) - 0.5) + vec2(26.0 * sin(q3.y * 0.0067), 18.0 * sin(q3.x * 0.011)); float row3 = floor(g3.y / 44.0); g3.x += 62.0 * fract(row3 * 0.618); float h9 = fract(sin(floor(g3.x / 126.0) * 91.7 + row3 * 37.3) * 4375.85), wide3 = h9 < 0.38 ? 126.0 : h9 < 0.80 ? 63.0 : 31.5; vec2 c3 = vec2(floor(g3.x / wide3) + wide3, row3), i3 = vec2(mod(g3.x, wide3), g3.y - row3 * 44.0); float h3 = fract(sin(dot(c3, vec2(41.7, 289.3))) * 9758.5453), there3 = step(h3, 0.95 * smoothstep(1350.0, 420.0, r3 + 300.0 * (big - 0.5)) * smoothstep(0.40, 0.56, m3 + 0.35 * (n3 - 0.5))) * smoothstep(250.0, 330.0, r3) * step(0.5, off3);
        if (there3 > 0.0) { vec2 a3 = min(i3, vec2(wide3, 44.0) - i3), n9 = a3.x < a3.y ? vec2(i3.x < 0.5 * wide3 ? 1.0 : -1.0, 0.0) : vec2(0.0, i3.y < 22.0 ? 1.0 : -1.0); float edge3 = min(a3.x, a3.y) + 2.6 * (n3 - 0.5), kind3 = fract(h3 * 37.0), stands3 = smoothstep(0.36, 0.48, n3 + 0.5 * (m3 - 0.5));
          if (kind3 < 0.62) { float rows3 = mix(sin((kind3 < 0.3 ? i3.x : i3.y) * 2.4), 0.0, smoothstep(0.4, 1.1, metres)); vec3 field3 = (kind3 < 0.28 ? vec3(0.190, 0.105, 0.060) : kind3 < 0.40 ? vec3(0.385, 0.250, 0.138) : kind3 < 0.52 ? vec3(0.255, 0.162, 0.082) : vec3(0.150, 0.128, 0.052)) * (0.72 + 0.56 * n3 + 0.10 * rows3); alb = mix(alb, field3, (0.35 + 0.35 * fract(h3 * 11.0)) * smoothstep(0.5, 4.0 + metres, edge3 + 5.0 * (n3 - 0.5))); }
          // (a wall as high as a man's belt: pale on top, and its shadow beside it, as long as the hour makes it)
          float dark3 = clamp(-dot(n9 * mat2(0.94, 0.342, -0.342, 0.94), uSunAz), 0.0, 1.0) * min(length(uSunDir.xz) / max(uSunDir.y, 0.12), 6.0) + 0.5, seen3 = stands3 * min(1.0, 1.8 / max(metres, 0.6)); alb = mix(alb, vec3(0.345, 0.225, 0.140) * (0.7 + 0.6 * n3), 0.55 * seen3 * smoothstep(1.1 + 0.4 * metres, 0.3, abs(edge3 - 0.2))); alb *= 1.0 - 0.52 * seen3 * smoothstep(1.0 + dark3 + 0.6 * metres, 0.8, edge3) * smoothstep(0.1, 0.9, edge3); } }
      if (r3 > 150.0) { float a3 = atan(q3.y, q3.x) * 1.7507 + 0.35 * sin(r3 * 0.0021), k3 = floor(a3), h4 = fract(sin(k3 * 91.7) * 437.5), l3 = r3 * sin((a3 - k3 - 0.25 - 0.5 * h4) * 0.5712) + 130.0 * (m3 - 0.5) + 60.0 * (mid - 0.5), t3 = smoothstep(9.0, 2.5, abs(l3) + 3.0 * (n3 - 0.5)) + 0.6 * smoothstep(5.0, 1.5, abs(l3 - 21.0 - 46.0 * (big - 0.5))); alb = mix(alb, vec3(0.420, 0.268, 0.160) * (0.82 + 0.36 * n3), 0.75 * off3 * min(t3, 1.0) * smoothstep(2300.0, 1500.0, r3) * min(1.0, 5.0 / max(metres, 1.0))); alb *= 1.0 - 0.30 * smoothstep(0.7, 0.2, abs(abs(l3) - 1.1)) * smoothstep(0.7, 0.3, metres); }
    } }
    // Fort Tamar: earth trodden dark between the houses and out along the ways, a belt that is green where the pool's water gets to, the gardens in their crooked squares, and the pool
    q2 = land - vec2(-11430.0, -9430.0); r2 = dot(q2, q2); if (r2 < 4.4e5) {
      float n7 = textureLod(uNoise, p / 97.0, max(lodM + 1.4, 0.0)).r, n8 = textureLod(uNoise, p / 23.0, max(lodM + 3.48, 0.0)).g, n9 = textureLod(uNoise, p / 7.3, max(lodM + 5.1, 0.0)).g, r7 = length(land - vec2(-11490.0, -9480.0));
      float town7 = smoothstep(330.0, 150.0, r7 + 190.0 * (n7 - 0.5) + 60.0 * (n8 - 0.5)); alb = mix(alb, vec3(0.262, 0.152, 0.088) * (0.62 + 0.40 * n8 + 0.40 * n9), 0.88 * town7); alb *= 1.0 - 0.34 * smoothstep(0.56, 0.72, n8 * 0.6 + n7 * 0.4) * smoothstep(420.0, 200.0, r7);
      vec2 e7 = land - vec2(-11330.0, -9330.0); float turn7 = atan(e7.y, e7.x + 0.001), d7 = (length(e7 / vec2(37.0, 24.0)) - 1.0 - 0.16 * sin(turn7 * 3.0 + 1.0) - 0.09 * sin(turn7 * 5.0)) * 26.0 + 13.0 * (n7 - 0.5) + 7.0 * (n8 - 0.5) + 1.6 * (n9 - 0.5);
      float belt7 = smoothstep(150.0, 20.0, d7 + 90.0 * (n7 - 0.5) + 40.0 * (n8 - 0.5)), green7 = smoothstep(0.40, 0.66, n8 * 0.5 + n9 * 0.3 + n7 * 0.2 + 0.30 * smoothstep(60.0, 4.0, d7)); alb = mix(alb, mix(vec3(0.185, 0.115, 0.064), vec3(0.092, 0.098, 0.036) * (0.7 + 0.7 * n9), green7), 0.90 * belt7);
      vec2 g7 = mat2(0.985, -0.174, 0.174, 0.985) * (e7 - vec2(58.0, -52.0)) + 7.0 * (vec2(n8, n7) - 0.5), c7 = floor(g7 / vec2(27.0, 21.0)), i7 = g7 - c7 * vec2(27.0, 21.0); float h7 = fract(sin(dot(c7, vec2(12.99, 78.23))) * 43758.5453);
      if (c7.x > -0.5 && c7.x < 5.5 && c7.y > -0.5 && c7.y < 3.5 && h7 < 0.86) {
        float rim7 = min(min(i7.x, 27.0 - i7.x), min(i7.y, 21.0 - i7.y)) + 1.2 * (n9 - 0.5), row7 = mix(0.5 + 0.5 * sin((h7 < 0.45 ? i7.x : i7.y) * 3.3), 0.5, smoothstep(0.35, 0.95, metres)), grown7 = h7 < 0.22 ? 0.07 : h7 < 0.46 ? 0.42 : 0.86;
        vec3 crop7 = mix(vec3(0.158, 0.094, 0.052) * (0.75 + 0.5 * n9), mix(vec3(0.066, 0.086, 0.026), vec3(0.150, 0.138, 0.050), fract(h7 * 7.0)) * (0.7 + 0.6 * n9), grown7 * (0.45 + 0.55 * row7) * smoothstep(0.24, 0.48, n8 + 0.12)); alb = mix(alb, crop7, 0.94 * smoothstep(0.9, 2.4, rim7)); alb = mix(alb, vec3(0.060, 0.062, 0.028), 0.65 * smoothstep(1.5, 0.3, rim7) * smoothstep(0.40, 0.55, n7)); }      // (and a ditch along each, green at its edges)
      { float to7 = abs(e7.y + 0.32 * e7.x + 9.0 * (n7 - 0.5) + 4.0); if (e7.x > 20.0 && e7.x < 215.0) alb = mix(alb, vec3(0.040, 0.046, 0.026), 0.8 * smoothstep(1.5 + metres, 0.5, to7)); }
      float dark7 = smoothstep(62.0, 12.0, d7) * smoothstep(0.44, 0.60, n8 * 0.55 + n9 * 0.45); alb *= 1.0 - 0.45 * dark7 * step(0.0, d7);      // (under the palms)
      if (d7 < 9.0) { float wet7 = 1.0 - smoothstep(-max(0.3, metres * 0.7), max(0.3, metres * 0.7), d7); alb = mix(alb, vec3(0.062, 0.043, 0.026) * (0.7 + 0.6 * n9), smoothstep(6.0, 0.8, d7) * 0.92); alb = mix(alb, mix(vec3(0.052, 0.050, 0.020), vec3(0.010, 0.026, 0.020), smoothstep(-0.5, -9.0, d7)), wet7); gloss = mix(max(gloss, 0.35 * smoothstep(4.0, 0.5, d7)), 1.7, wet7); N = normalize(mix(N, vec3(0.03 * (n9 - 0.5), 1.0, 0.03 * (n8 - 0.5)), wet7)); }
    }
    }
  }
  // (at the foot of the storm the ground goes under in what it drives before it: no line where the wall stands on the land. uBigAt, round: dust.js)
  if (uBigAt.w > 0.0 && uBigUp < 0.0) { vec2 s9 = land + 32768.0 - uBigAt.xz; s9 -= 65536.0 * floor(s9 / 65536.0 + 0.5); float out9 = abs(s9.y * uBigWay.x - s9.x * uBigWay.y) - uBigWay.w / 0.86 + 240.0 + 420.0 * (mid - 0.5) + 160.0 * (fine - 0.5), long9 = abs(s9.x * uBigWay.x + s9.y * uBigWay.y) - uBigWay.z; if (long9 < 0.0) { float k9 = 0.90 * smoothstep(430.0, 20.0, out9) * smoothstep(-900.0, -200.0, out9) * smoothstep(0.0, -700.0, long9) * uBigAt.w / 0.70; alb = mix(alb, vec3(0.34, 0.20, 0.102), k9); N = normalize(mix(N, vec3(0.0, 1.0, 0.0), k9)); } }
  // (what the sunlit sand throws back up into the rock: in its shade a red wall glows, it does not go black)
  if (rocky > 0.02) { float low9 = 0.5 - 0.5 * N.y; if (low9 > 0.02) glow4 += vec3(0.44, 0.225, 0.115) * vSunE * ((max(uSunDir.y, 0.0) + 0.10 * uDayK.w) * vCloud * 0.3183 * low9 * 0.72); }      // (a low sun lights the plain's every stone, and they the wall)
  if (uLamps > 0.3) {
    vec2 g4 = land - vec2(${f1(FIELD.hangars[0][0])}, ${f1(FIELD.hangars[0][1])} + 52.0); if (abs(g4.y) < 160.0 && g4.x > -300.0 && g4.x < 3100.0) { g4.x -= 560.0 * clamp(floor(g4.x / 560.0 + 0.5), 0.0, 5.0); glow4 += vec3(0.92, 0.95, 1.0) * (uLamps * 0.20 / (1.0 + dot(g4, g4) / 900.0) * smoothstep(-34.0, -22.0, g4.y)); }
${POOLS.map(q => `    { vec2 g5 = (land - vec2(${f1(q[0])}, ${f1(q[1])})) / ${f1(q[2])}; float k5 = dot(g5, g5); if (k5 < 6.0) glow4 += mix(vec3(1.0, 0.94, 0.84), vec3(1.0, 0.62, 0.26), ${f1(q[4])}) * (uLamps * ${v2(q[3])} * exp(-k5 * 1.6) * (0.55 + 0.9 * mid)); }`).join('\n')}
  }
  if (uLamps > 0.3) { vec2 g3 = land - vec2(-2970.0, 12550.0); if (dot(g3, g3) < 4.0e6) {
${FLARES.map((q, i) => `
    { vec3 d3 = vec3(${f1(q.x)}, ${f1(66 + q.high + 14)}, ${f1(q.z)}) - vec3(land.x, h, land.y); float l3 = dot(d3, d3); glow4 += vec3(1.0, 0.40, 0.10) * (uLamps * 0.42 * (0.86 + 0.10 * sin(uTime * 7.3 + ${i}.0) + 0.06 * sin(uTime * 17.0)) * 9000.0 / (l3 + 9000.0) * max(dot(N, d3) / sqrt(l3), 0.0)); }`).join('')}
  } }
`;

const LIGHT = /* glsl */`
  // (what the sun does not reach: the sky lights it, blue, and from the sun's side of the sky more than from the other; deep in a canyon the red walls light it)
  { float shade4 = (1.0 - shadow) * uDayK.w; if (shade4 > 0.0) col *= mix(vec3(1.0), mix(vec3(1.42, 0.93, 0.66), vec3(0.86, 0.96, 1.16), smoothstep(0.66, 0.96, shadeAt.y)), 0.85 * shade4 * (1.0 - 0.75 * salt4)) * clamp(1.0 + 1.1 * shade4 * ripple4, 0.7, 1.35); }
  col *= mix(vec3(1.0), vec3(0.78, 0.97, 1.22), smoothstep(5.5, 6.8, uLamps));      // (by moonlight red sand is hardly red)
  // (red stone in the first and the last light burns, but it is stone: a sixth of its colour is dust)
  if (uDayK.w > 0.0) { float burn4 = mix(0.45 - 0.45 * salt4, 1.0, rocky) * uDayK.w * shadow; col = mix(col, vec3(dot(col, vec3(0.42, 0.46, 0.12))) * vec3(1.10, 0.96, 0.78), 0.15 * burn4) * (1.0 - 0.19 * burn4); }
  // (a sheet of brine seen along the ground holds the pale sky over the horizon, not the blue overhead)
  if (brine4 > 0.0) { float flat8 = 1.0 - max(-rd.y, 0.0); flat8 *= flat8; flat8 *= flat8; col = mix(col, max(col, vAir * 0.80), 0.80 * brine4 * flat8 * flat8); }
  col += alb * glow4;      // (lamps, flares, and what the sunlit sand throws back up: summed where the ground is told, for nothing then has to be kept that long)
`;

export const AREA = {
  id: 'desert', name: 'The Cinnabar', size: 40960, cell: 20, range: [-80, 1000],
  height, ground, shape: Shape,                            // (shape.making(): a generator to be carried in steps before the first height is asked for; 1.3 s here. Without it the first height waits for all of it)
  joints: 0, lower: 800, clumps: true,      // (joints 0: no cracks but those of the photograph, `seamless`; on red and white beds they were drawn with ink. lower: whoever is less than so many metres over a place sees its brush and gravel from as far off as anywhere; from higher up they are asked for near by alone. clumps: the brush stands in them)
  even: 0.46,      // (low backs a hundred metres wide need no more corners than the level plain had)
  picture: 'art/desert-ground-2.webp', drawn: 'art/desert-rills-2.webp',      // (tools/bakedesert.py, tools/bakerills.py)
  // (what the ground's shader is told besides, in one number: up to 0.66 how much water has gone by; over 0.7, on the canyon's floor, where no rain of the plain runs, how near the river it lies)
  tells: (x, z) => { const r = toRiver(x, z); return r < 340 ? 1 - 0.3 * r / 340 : Math.min(0.66, 1.1 * water(x, z)); },
  grounds: [
    { name: 'sand', colour: SAND, rough: 0.95, picture: 'own', scale: 11, lean: 0.5, strong: 0.55, patchy: 0.8 },
    { name: 'rock', colour: [0.34, 0.115, 0.05], rough: 0.85, picture: 'rock', scale: 26, lean: 1 },
    { name: 'gravel', colour: GRAVEL, rough: 0.95, picture: 'own', scale: 85, once: true, lean: 0.7, strong: 1.15, patchy: 1.5 },
    { name: 'salt', colour: SALTY, rough: 0.6, picture: 'own', scale: 34, lean: 0.6, strong: 0.7, patchy: 0.6 },
  ],
  uniforms: { uBlown: { value: 0 }, uBounce: { value: [0.42, 0.20, 0.095] } },                      // (how hard the sand blows along the ground here: dust.js)
  rimGround: [0.25, 0.12, 0.63, 0],
  glsl: { seamless: 'dot(land - vec2(4000.0, -14500.0), land - vec2(4000.0, -14500.0)) > 1.7e7',      // (not in the Organ: its pillars are one stone, with joints of their own)
          beds: 'bedsOf(land, vWorld.y, big, mid)', pars: PARS, ground: WORDS, light: LIGHT },
  // the beds in the walls, over and over: linear colours, about so many metres each; `tilt`: metres they rise for each metre east and south
  strata: { colours: [[0.30, 0.094, 0.040], [0.335, 0.115, 0.050], [0.26, 0.078, 0.036], [0.37, 0.145, 0.066], [0.31, 0.100, 0.043], [0.285, 0.088, 0.041], [0.43, 0.215, 0.115], [0.325, 0.112, 0.050], [0.235, 0.074, 0.040], [0.345, 0.125, 0.056], [0.30, 0.092, 0.042]], thick: 13, tilt: [-TILT[0], -TILT[1]] },
  rim: 'land', sky: SKY,
  // (what stands about is built with three.js, and this file runs in threads of its own too: so it is fetched when it is wanted)
  things: function* (kit) { let made = null; yield import('./desert-things.js').then(m => { made = m; }); yield* made.build(kit); },
  places: PLACES, over, tall: PILLARS,
  // the lines that cross it, for the charts and the briefing's table
  ways: [{ kind: 'road', line: [[-11000, -9800], ...ROADS[0].pts.slice().reverse(), ...ROADS[3].pts.slice(1)] }, { kind: 'pipe', line: ROADS[2].pts }, { kind: 'rail', line: RAIL }],
  scatter: [
    { kind: 'bush', colour: [0.105, 0.120, 0.044], per: 16, reach: 480, size: [1.4, 3.8], where: (x, z, h, slope) => { const q = byPool(x, z); if (q < 330) return 0.55 * smooth(250, 150, q) * smooth(48, 80, q) * smooth(-0.35, 0.2, noise(x / 130, z / 130 + 8)); canyonAt(x, z, c0); if (Math.abs(c0.side) > 400 || c0.along < 60 || slope > 0.5) return 0; const r = Math.abs(c0.side - meander(c0.along)); return smooth(105, 55, r) * smooth(34, 50, r) * 0.95; } },      // (green along the river)
    { kind: 'bush', colour: [0.092, 0.084, 0.044], per: 13, reach: 370, size: [0.8, 3.6], where: (x, z, h, slope) => slope > 0.4 || h < 3 || saltOut(x, z) < 90 || duneIn(x, z) > 0.3 || inRiver(x, z) || trodden(x, z) ? 0 : (0.20 + 0.48 * smooth(-0.2, 0.35, noise(x / 700, z / 700 + 44) + 0.5 * noise(x / 190, z / 190 + 4)) + 0.8 * smooth(0.17, 0.29, water(x, z)) * smooth(0.46, 0.34, water(x, z))) * (0.35 + 0.65 * smooth(500, 1700, Math.hypot(x + 11460, z + 9430))) },
    { kind: 'tuft', colour: [0.40, 0.300, 0.150], per: 8, reach: 256, size: [0.5, 1.3], where: (x, z, h, slope) => slope > 0.35 || h < 3 || saltOut(x, z) < 90 || duneIn(x, z) > 0.2 || inRiver(x, z) || trodden(x, z) ? 0 : 0.75 * smooth(0.0, 0.40, noise(x / 330 + 60, z / 330) + 0.5 * noise(x / 95, z / 95 + 14)) },      // (dry grass, pale as straw, in drifts)
    { kind: 'stone', per: 34, reach: 380, size: [0.5, 3.8], where: (x, z, h, slope) => saltOut(x, z) < 0 || duneIn(x, z) > 0.3 || h < 1 || inRiver(x, z) || trodden(x, z) ? 0 : 0.13 + 0.7 * smooth(0.12, 0.4, slope) * smooth(0.95, 0.5, slope) + 0.3 * bareness(x, z) },
  ],
};
