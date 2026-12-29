// What lies on the Highstair (act 5): fir woods, rock, alpine grass and scree, and over all of it snow and ice (FIR, round 36). LAND puts it into peaks.js (`GROUND`, spread into AREA); it runs in Node and in the thread that makes the
// heights: plain numbers and the shader's words, nothing that brings three.js. Its pictures: tools/bakefirs.mjs.
//
// The trees are not in the heights: they stand on them. Near by they are cards (scatter.js, kind 'conifer'), and from some hundred metres on the shader looks through a picture of a forest's heights along the glance (WOODS): every fir hides
// what stands behind it, has a lit side and a dark one, and moves against the others as he flies by. Snow is no fifth ground: it is worked out from height, lean, hollow and wind (SNOW), so that it lies on the rim to the horizon too.
import { noise } from './desert-shape.js';
import { TRACKS } from './peaks-tracks.js';      // (tools/peakstracks.mjs)
import { WAYS } from './peaks-roads.js';
import { trod, PATH, FOOT } from './peaks-things-plan.js';          // (TOWNS': yards, streets, the quarry)
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export const TREE_LINE = 1880, SNOW_LINE = 2300, WIDE = 200, TALL = 26;      // (metres; WIDE, TALL: what the picture of the forest covers, tools/bakefirs.mjs)
const FIR = [0.0330, 0.0460, 0.0245], LARCH = [0.200, 0.132, 0.030], FLOOR = [0.060, 0.054, 0.030];
const v3 = c => `vec3(${c.map(v => v.toFixed(4)).join(', ')})`;

// ---- the woods, in place of the closed roof of crowns that the land's shader has (land-shader.js: `words` of the ground whose picture is 'crowns')
const WOODS = /* glsl */`
  vec3 leafy = vec3(0.0), lean5 = vec3(0.0); float roof = 0.0, reach5 = 1.0;
  { // (past the country's edge nobody has said how high woods go)
    if (inside < 1.0) { float up5 = (1.0 - inside) * smoothstep(1500.0, 1800.0, h + 260.0 * (mid - 0.5)); w.w += w.x * up5 * 0.7; w.y += w.x * up5 * 0.3; w.x *= 1.0 - up5;
      // (and the floors of its valleys are meadow with woods in it, as they are on this side, and no plain of grey stone)
      float low5 = (1.0 - inside) * smoothstep(0.13, 0.05, steep) * smoothstep(1650.0, 1150.0, h); w.z += (w.w + w.y) * 0.9 * low5; w.y *= 1.0 - 0.9 * low5; w.w *= 1.0 - 0.9 * low5; }
    float grow5 = mix(w.x, how.r, inside);
    if (grow5 > 0.02) {
      float sink5 = (1.0 - smoothstep(0.05, 0.80, grow5)) * 19.0 + 22.0 * max(smoothstep(0.42, 0.16, metres), smoothstep(330.0, 170.0, dist) * smoothstep(0.32, 0.48, steep)) + 7.0 * (fine - 0.5) + 9.0 * (mid - 0.5);      // (thin woods are low ones: only the tops of the picture stand out of the ground)
      bool turn5 = vSlow.y + 0.35 * (mid - 0.5) > 0.5; mat2 m5 = (turn5 ? mat2(0.81, 0.586, -0.586, 0.81) / 1.13 : mat2(1.0)) / ${WIDE.toFixed(1)};      // (taking turns by the hectare, so that no piece of it is seen to come again)
      // (how much of the wood a point covers along the glance: at a flat angle several times what it covers across it. Asked with the mean of the two, tree tops fell between the points and what was left were rows, and from seven hundred metres up every wood was combed. Round 38)
      float wide5 = max(metres, 0.62 * max(length(goX), length(goY))), lod5 = max(0.0, log2(wide5 * 3.84) - 0.5), far5 = smoothstep(1.7 - 0.7 * uEase, 4.6 - 2.2 * uEase, wide5);      // (uEase: a phone that has to save lets the far woods be a picture sooner)
      vec2 g5 = -Ng.xz / max(Ng.y, 0.30);
      // how high a glance still is over the ground, a metre before it gets there; and the first tree on its way
      float k5 = max(dot(rd.xz, g5) - rd.y, 0.12), s5 = min(25.0 / k5, 110.0), step5 = s5 / 11.0, last5 = 1.0, over5 = -1.0; vec2 q5 = p;
      if (wide5 < 4.6 - 2.2 * uEase) for (int i = 0; i < 11; i++) { s5 -= step5; float t = textureLod(uCrowns, m5 * (p - rd.xz * s5), lod5).a * ${TALL.toFixed(1)} - sink5 - s5 * k5; if (t > 0.0) { s5 += step5 * t / (t + last5); over5 = 1.0; break; } last5 = -t; }
      s5 = max(s5, 0.0); q5 = p - rd.xz * s5; vec4 c5 = textureLod(uCrowns, m5 * q5, max(lod5 - 0.3, 0.0)); vec2 n5 = (c5.rg - 0.498) * 2.0; if (turn5) n5 = n5 * mat2(0.81, 0.586, -0.586, 0.81);
      float up5 = c5.a * ${TALL.toFixed(1)} - sink5, high5 = max(s5 * k5, 0.0); roof = mix(over5 > 0.0 ? 1.0 : 0.0, smoothstep(-2.5, 3.5, up5), far5);
      // the light that comes over the trees before it
      float len5 = max(length(uSunDir.xz), 0.05), rise5 = max(uSunDir.y / len5 - dot(g5, uSunAz), 0.05), lit5 = 1.0;
      if (far5 < 1.0 && uEase < 0.9) { float a5 = textureLod(uCrowns, m5 * (q5 + uSunAz * 3.2), lod5).a * ${TALL.toFixed(1)} - sink5 - high5 - 3.2 * rise5, b5 = textureLod(uCrowns, m5 * (q5 + uSunAz * 8.0), lod5).a * ${TALL.toFixed(1)} - sink5 - high5 - 8.0 * rise5; lit5 = 1.0 - 0.86 * smoothstep(-1.0, 3.0, max(a5, b5)); }
      // stands of them darker or paler, a yellow larch here and there, more of them high up
      float stand5 = textureLod(uNoise, q5 / 610.0 + 0.23, 0.0).g, near5 = 1.0 - smoothstep(0.5, 1.6, wide5), one5 = near5 > 0.0 ? near5 * textureLod(uNoise, q5 / 37.0, lodAt(37.0)).b : 0.0; if (near5 < 1.0) one5 += (1.0 - near5) * textureLod(uNoise, mat2(0.6, 0.8, -0.8, 0.6) * q5 / 173.0, max(0.0, log2(wide5 * 181.0 / 173.0))).b;
      float gold5 = smoothstep(0.50, 0.64, stand5 + 0.10 * (big - 0.5)) * smoothstep(1050.0, 1500.0, h) * smoothstep(0.50 - 0.22 * far5, 0.56 + 0.20 * far5, one5);
      leafy = mix(${v3(FIR)} * mix(vec3(0.78, 0.92, 1.06), vec3(1.22, 1.10, 0.84), smoothstep(0.32, 0.68, 0.6 * one5 + 0.4 * mid)), ${v3(LARCH)}, max(0.85 * gold5, 0.13 * smoothstep(0.50, 0.60, stand5 + 0.10 * (one5 - 0.4)) * smoothstep(1300.0, 950.0, h)));      // (and low in the valleys whole stands with beech and birch among them, a shade more yellow)
      // (the ground under them: needles, moss, ferns, a root)
      vec3 floor1 = vec3(0.7 + 0.6 * fine); float bare5 = smoothstep(0.26, 0.44, steep); if (metres < 2.0 && roof < 0.99 && bare5 < 1.0) { vec2 f5 = photo(uSoil, 1, 7.0); float moss5 = smoothstep(0.42, 0.62, 0.5 * mid + 0.5 * textureLod(uNoise, p / 19.0, lodAt(19.0)).r); floor1 *= clamp(1.0 + 0.9 * (f5.x + f5.y) + 0.8 * (textureLod(uNoise, p / 5.3, lodAt(5.3)).b - 0.5), 0.35, 1.7) * mix(vec3(1.0), vec3(0.66, 0.98, 0.62), moss5); }
      // (from far off no single gap is seen, but the wood is as dark as they make it, and rough at every size)
      // (noise laid at 67 metres came again every 67 metres, for miles: that was the comb in it. At 311, turned, and once more at 97 the other way, no two squares lie alike. Round 38)
      float r5a = 0.0, r5b = 0.0; if (far5 > 0.0) { const mat2 t5 = mat2(0.83, 0.558, -0.558, 0.83) / 311.0, u5 = mat2(0.47, -0.883, 0.883, 0.47) / 97.0; vec2 s5b = p + uSunAz * 7.0; float l5a = max(0.0, log2(wide5 * 181.0 / 311.0)), l5b = max(0.0, log2(wide5 * 181.0 / 97.0)); r5a = 0.45 * textureLod(uNoise, t5 * p, l5a).r + 0.55 * textureLod(uNoise, u5 * p, l5b).g - 0.5; r5b = 0.45 * textureLod(uNoise, t5 * s5b, l5a).r + 0.55 * textureLod(uNoise, u5 * s5b, l5b).g - 0.5; }
      leafy *= mix((0.16 + 1.25 * c5.b) * (0.35 + 0.65 * smoothstep(0.0, 15.0, high5)), max(0.62 + 1.6 * r5a + 2.7 * (r5a - r5b), 0.18), far5) * (0.80 + 0.40 * mid);
      leafy = mix(mix(${v3(FLOOR)} * floor1, vec3(0.058, 0.060, 0.044) * (0.35 + 1.3 * fine) * (bare5 > 0.0 && metres < 2.0 ? clamp(1.0 + 1.5 * (textureLod(uNoise, vec2(p.x + p.y, vWorld.y) / 13.0, lodAt(13.0)).g - 0.5) + 1.3 * (textureLod(uNoise, vec2(p.x + p.y, vWorld.y) / 3.7 + 0.3, lodAt(3.7)).r - 0.5), 0.3, 1.8) : 1.0), bare5), leafy, roof);      // (where it is too steep for needles to lie there is mossy stone: they were hair on it, combed downhill)
      reach5 = mix(1.0, mix(lit5, 0.62, far5), roof);
      lean5 = (vec3(n5.x * 1.35, 0.85, n5.y * 1.35) - Ng * (1.0 - 0.55 * far5)) * roof;
      // where woods grow it is trees or the ground between them, and never half of each
      float rest5 = max(w.y + w.z + w.w, 1e-3), floor5 = (1.0 - roof) * smoothstep(0.35, 0.75, grow5); vec3 other5 = w.yzw / rest5 * (1.0 - roof - floor5); w = w.y + w.z + w.w > 0.02 ? vec4(roof + floor5, other5) : vec4(1.0, 0.0, 0.0, 0.0);
    } else { w.x = 0.0; w /= max(dot(w, vec4(1.0)), 1e-3); }
  }
`;

export const GROUNDS = [
  { name: 'firs', colour: FIR, picture: 'crowns', scale: WIDE, words: WOODS },
  { name: 'rock', colour: [0.205, 0.205, 0.205], picture: 'rock', scale: 26 },
  { name: 'grass', colour: [0.062, 0.071, 0.027], picture: 'grass', scale: 12, strong: 0.8, patchy: 1.5 },
  { name: 'scree', colour: [0.172, 0.169, 0.162], picture: 'stone', scale: 15, strong: 0.8, patchy: 0.9 },
];
export const TREES = [['art/peaks-roof.webp', 768], ['art/peaks-heads.webp', 1024]];
export const RIM_GROUND = [0.62, 0.22, 0.10, 0.18];
// (beds: blue-grey lime, a thin ochre one, dark slate, pale marble. They dip another way on every mountain: `beds` below)
export const STRATA = { colours: [[0.150, 0.156, 0.166], [0.134, 0.140, 0.150], [0.162, 0.163, 0.166], [0.180, 0.166, 0.142], [0.146, 0.151, 0.161], [0.116, 0.121, 0.131], [0.158, 0.159, 0.163], [0.196, 0.190, 0.178], [0.142, 0.147, 0.156], [0.164, 0.156, 0.140], [0.148, 0.153, 0.162]], thick: 23, tilt: [0.06, -0.09] };

const FIELD_WORDS = /* glsl */`
// ---- the fields on the floor of a valley: small and crooked, as much as a family could mow. Asked by the ground here and by the bushes that stand along their edges (scatter.js, stands), so nothing in it but sums. at: metres from the country's middle.
// Gives back how far it is to the field's nearest edge, a number of its own (0 to 1), and how far one is along it and across it; more: the way to that edge, a number for the row, how wide the row is
float own1(float n) { return fract(fract(n * 0.7548777 + 0.17) * 43.31); }
vec4 fieldAt(vec2 at, out vec4 more) {
  vec2 q = at + vec2(15.0 * sin(at.y / 71.0 + 1.7 * sin(at.x / 153.0)) + 4.0 * sin(at.y / 23.0 + at.x / 61.0), 13.0 * sin(at.x / 83.0 + 1.4 * sin(at.y / 131.0)) + 3.0 * sin(at.x / 29.0 + 2.0));
  float zone = floor(1.7 * (sin(at.x / 1310.0 + 1.9 * sin(at.y / 1770.0)) + sin(at.y / 1490.0 + 1.3 * sin(at.x / 910.0 + 2.0)))), c = cos(zone * 0.55), s = sin(zone * 0.55); q = vec2(c * q.x + s * q.y, c * q.y - s * q.x);
  float two = floor(q.y / 118.0), y = q.y - two * 118.0, cut = 118.0 * (0.30 + 0.42 * own1(two + 7.0 * zone)); bool whole = own1(two * 3.0 + 1.0) < 0.30; float low = whole || y < cut ? 0.0 : cut, high = whole || y >= cut ? 118.0 : cut, row = two * 2.0 + (low > 0.0 ? 1.0 : 0.0);
  float in1 = own1(row * 1.7 + 0.3), wide = 74.0 + 150.0 * in1 * in1, x = q.x + 311.0 * in1, col = floor(x / wide), u = x - col * wide, v = y - low, a = min(u, wide - u), b = min(v, high - low - v);
  more = vec4(a < b ? vec2(c, s) * (u < wide - u ? -1.0 : 1.0) : vec2(-s, c) * (v < high - low - v ? -1.0 : 1.0), in1, high - low); return vec4(min(a, b), own1(col * 5.3 + row * 1.37 + 3.1 * zone), u, v);
}
// what stands along that edge: under 0.30 a wall of stones, under 0.72 bushes, above that nothing but long grass
float edgeOf(vec4 f) { return own1(floor((f.z + f.w) / 71.0) * 3.0 + f.y * 97.0); }
`, PARS = /* glsl */`${FIELD_WORDS}
// where a bed of the rock lies: folded, another way on every mountain; swollen here to the height of a cathedral and thin as a hand there; and broken by faults, along each of which it has slipped by up to a hundred metres
float bedsOf(vec2 at, float y, float big, float mid) {
  float f1 = floor((dot(at, vec2(0.80, 0.60)) + 0.42 * y) / 930.0 + 1.1 * (mid - 0.5) + 1.7 * big), f2 = floor((dot(at, vec2(-0.55, 0.83)) - 0.30 * y) / 1370.0 + 0.8 * (mid - 0.5)), slip = (fract(sin(f1 * 12.9898 + f2 * 78.233) * 43758.5453) - 0.5);
  return 900.0 * sin(at.x / 2100.0 + 1.3 * sin(at.y / 3700.0)) + 800.0 * sin(at.y / 1750.0 + 2.0 * sin(at.x / 4100.0)) + 70.0 * (mid - 0.5) + 210.0 * slip + 78.0 * sin(y / 170.0 + 5.0 * big + 9.0 * slip) + 34.0 * sin(y / 61.0 + 11.0 * slip);
}
float lodAt(float wide) { return max(0.0, lodM + log2(181.0 / wide)); }      // (which size of the noise to ask when one picture of it is so many metres across)
// what is drawn out down a hill: noise asked with one of two level ways across and the height up, whichever runs along the slope (k: 0 the one, 1 the other, and between them both, or the seam is seen)
float drawn(float k, vec2 off, float wide, float tall, float up, int c, float soft) {      // (soft: no finer than this size of it)
  float l = max(lodAt(wide), soft), a = k < 1.0 ? textureLod(uNoise, vec2((p.x + 700.0 + off.x) / wide + off.y, up / tall + off.y), l)[c] : 0.0, b = k > 0.0 ? textureLod(uNoise, vec2((p.y + off.x) / wide + off.y, up / tall + off.y), l)[c] : 0.0; return mix(a, b, k);
}
// what water has drawn down a wall (round 37). It comes out under a ledge, thread beside thread, and is gone some way down, each as far as there is water for it: noise alone was dashes, all alike, from top to bottom. wide: metres that one picture of the
// threads takes; tall: about how far it is from ledge to ledge; wander: how the ledges rise and fall, in parts of that
float seeps(float k, float wander, float wide, float tall, float up) {
  float y = up / tall + wander, row = floor(y), t = 1.0 - (y - row), long1 = 0.22 + 0.78 * fract(sin(row * 12.9898) * 437.585), n = drawn(k, vec2(2.0 * sin(up / 19.0) + 1.1 * sin(up / 7.3), row * 0.381 + 0.13), wide, 90000.0, up, 1, 0.0);
  return smoothstep(0.47, 0.63, n - 0.15 * t / long1) * (1.0 - smoothstep(0.15 * long1, long1, t)) * smoothstep(0.0, 0.03 + metres / tall, t);
}
`;
const GROUND_WORDS = /* glsl */`
  // ---- rock: grey and ochre by the mountain, wet black streaks from every ledge, pale scars where some of it has come down
  float side8 = smoothstep(-0.20, 0.20, Ng.x * Ng.x - Ng.z * Ng.z + 0.5 * (mid - 0.5) * steep), wave1 = 40.0 * (mid - 0.5) + 24.0 * sin(vWorld.y / 95.0 + 9.0 * big), y8 = vWorld.y, wet1 = 9.0 * (mid - 0.5) + 4.0 * (fine - 0.5), shelf8 = 0.0;      // (water runs straight down a wall)
  if (rocky > 0.02) {
    float warm8 = smoothstep(0.46, 0.60, 0.50 * big + 0.36 * mid + 0.14 * vSlow.y + 0.10 * (fine - 0.5) + 0.20 * face), wall8 = smoothstep(0.14, 0.40, steep) * rocky;
    vec4 f8 = textureLod(uNoise, p / 1300.0 + 0.4, lodAt(1300.0)); float t8 = drawn(side8, vec2(wet1, 0.3), 29.0, 900.0, y8, 0, 0.0), u8 = drawn(side8, vec2(wave1, 0.6), 260.0, 190.0, y8, 2, 0.0);
    // (its great forms, buttresses and gullies, are in the heights themselves since round 38: peaks-shape.js, troughs. One wall is broken, the next one smooth and whole, with nothing on it but what water has drawn)
    float whole8 = smoothstep(0.42, 0.60, 0.65 * vSlow.y + 0.35 * f8.g);
    // (most of a wall is one stone from end to end, with no layer in it: only here and there do the beds come through, and then half as strong as the picture of them has it)
    float solid8 = smoothstep(0.48, 0.62, 0.45 * whole8 + 0.55 * drawn(side8, vec2(90.0 * (mid - 0.5), 0.35), 1700.0, 950.0, y8, 2, 0.0) + 0.10 * (mid - 0.5)); alb = mix(alb, vec3(0.152, 0.156, 0.163) * clamp(1.0 + 1.35 * face, 0.35, 1.7) * (0.80 + 0.40 * mid), (0.42 + 0.58 * solid8) * rocky); alb *= 1.0 - 0.66 * rocky * smoothstep(-0.10, -0.40, face);      // (into a crack no light comes, from whatever sky)
   
    N = normalize(mix(N, Ng, 0.30 * max(whole8, solid8) * wall8 * smoothstep(0.8, 3.0, metres)));
    alb *= mix(vec3(1.0), mix(vec3(0.89, 0.92, 0.97), vec3(1.24, 1.05, 0.79), warm8), rocky);
    // (ledges go through all of it, up and down with the beds, and most of what a wall shows begins at one: what seeps out there and darkens the stone below, in some places and not in others; and turf, or higher up snow, on the shelf itself)
    float bend8 = 1.6 * textureLod(uNoise, p / 2900.0 + 0.2, 3.0).g + 0.10 * (mid - 0.5), wetter8 = smoothstep(0.40, 0.62, 0.5 * big + 0.5 * mid), big8 = seeps(side8, bend8, 230.0, 270.0, y8), small8 = seeps(side8, 1.7 * bend8 + 0.4 * f8.g, 71.0, 131.0, y8); alb *= 1.0 - wall8 * max((0.14 + 0.46 * wetter8) * big8, 0.44 * small8 * (0.25 + 0.75 * wetter8));
    { float y9 = y8 / 270.0 + bend8, on9 = (y9 - floor(y9)) * 270.0; shelf8 = (1.0 - smoothstep(4.0, 7.0 + 62.0 * max(fine - 0.44, 0.0) + metres, on9 + 26.0 * face)) * smoothstep(0.45, 0.54, drawn(side8, vec2(0.0, floor(y9) * 0.37), 610.0, 90000.0, y8, 1, 0.0)) * wall8; }
    alb = mix(alb, mix(vec3(0.024, 0.034, 0.014), vec3(0.080, 0.080, 0.036), smoothstep(0.44, 0.60, fine)), 0.90 * shelf8 * smoothstep(2050.0, 1750.0, h));
    alb = mix(alb, vec3(0.262, 0.250, 0.226) * (0.70 + 0.6 * t8), 0.55 * wall8 * smoothstep(0.62, 0.70, u8 + 0.16 * (fine - 0.5) + 0.34 * face));
    alb *= 1.0 + 0.95 * wall8 * (textureLod(uNoise, vec2(p.x + p.y, y8 * 1.3) / 1100.0 + 0.7, lodAt(1100.0)).r - 0.5);
    // (cracks and roofs are in the picture of its rock since round 39)
    alb *= 0.90 * clamp(1.0 + 0.85 * face, 0.55, 1.6);
    // (and a gully is dark and holds the wet, a buttress stands bleached in wind and sun: that, more than any crack, is what one sees of a wall from a mile off. Round 38)
    { float in9 = max(-back, 0.0) * inside, out9 = max(back, 0.0) * inside; in9 *= 0.55 + 0.9 * u8; alb *= 1.0 + wall8 * (0.18 * out9 - 0.36 * in9); open *= 1.0 - 0.30 * in9 * wall8;
#ifdef RIVERS
      // (rain and sleet have made it wet: a third darker, where water runs down it darker still and shining. Dry and pale it glared under a black sky: round 39)
      float rain9 = vVeil.x * inside * smoothstep(2350.0, 2050.0, h), runs9 = clamp(0.35 + 1.1 * in9 + 0.9 * wetter8 * big8, 0.0, 1.0); alb *= 1.0 - rocky * rain9 * (0.24 + 0.22 * runs9); gloss = max(gloss, 0.42 * rocky * rain9 * runs9);
#endif
    }
  }
  // ---- scree: tongues of it down the hill, coarse and dark, fine and pale; and turf that holds on between them below the snow
  if (w.w > 0.02) {
    float t9 = drawn(side8, vec2(wave1, 0.0), 83.0, 460.0, y8, 1, 0.0), turf9 = smoothstep(0.42, 0.55, 0.5 * mid + 0.3 * fine + 0.2 * t9 + 0.10 * back) * smoothstep(2330.0, 2050.0, h) * smoothstep(0.42, 0.24, steep) * inside * smoothstep(-90.0, -140.0, SHORE_M);
    float grit9 = 0.0; if (metres < 4.0) grit9 = (textureLod(uNoise, p / 23.0, lodAt(23.0)).b - 0.5) * 1.1 + (textureLod(uNoise, p / 6.3 + 0.3, lodAt(6.3)).g - 0.5) * 1.3 * (1.0 - smoothstep(0.5, 1.6, metres)) + (metres < 0.4 ? (textureLod(uNoise, p / 1.7 + 0.6, lodAt(1.7)).r - 0.5) * 1.4 : 0.0);      // (blocks, stones, chips)
    alb *= mix(1.0, clamp(1.0 + 1.25 * grit9, 0.35, 1.8) * (0.72 + 0.56 * t9), w.w); N = normalize(N + vec3(grit9, 0.0, -grit9) * 0.28 * w.w); alb = mix(alb, vec3(0.088, 0.078, 0.034) * (0.75 + 0.5 * fine), w.w * turf9 * 0.85);
    alb = mix(alb, vec3(0.140, 0.135, 0.124) * (0.72 + 0.56 * fine + 0.35 * grit9), 0.62 * w.w * (1.0 - RIVER_M) * smoothstep(-110.0, -60.0, SHORE_M)); alb *= 1.0 - w.w * smoothstep(-110.0, -60.0, SHORE_M) * (0.26 + 0.24 * smoothstep(0.45, 0.60, 0.6 * mid + 0.4 * fine));      // (a river's gravel is damp, in bars darker and paler)
  }
  // ---- yards and streets: cinders and trodden gravel, dark
  { float coal9 = smoothstep(0.10, 0.34, how.g) * smoothstep(0.10, 0.04, steep) * inside * smoothstep(2500.0, 2400.0, h) * (1.0 - RIVER_M); if (coal9 > 0.01) { vec3 ash9 = mix(vec3(0.054, 0.050, 0.046), vec3(0.104, 0.095, 0.082), smoothstep(0.38, 0.68, 0.5 * mid + 0.5 * fine));
    // (Stairfoot's yard, round 39: under every track its bed of broken stone, brown with rust and black with oil; coal spilt along the strings of wagons; pale ways where men walk; and water that stands in the hollows)
    vec2 yard8 = land - vec2(${FOOT.x.toFixed(1)}, ${FOOT.z.toFixed(1)}); if (abs(yard8.x) + abs(yard8.y) < 1500.0) { float u9 = dot(yard8, vec2(${Math.cos(FOOT.a).toFixed(5)}, ${Math.sin(FOOT.a).toFixed(5)})), v9 = dot(yard8, vec2(${(-Math.sin(FOOT.a)).toFixed(5)}, ${Math.cos(FOOT.a).toFixed(5)})), on9 = smoothstep(128.0, 146.0, v9) * smoothstep(432.0, 408.0, v9) * smoothstep(770.0, 700.0, abs(u9));
      float off9 = v9 < 167.0 ? abs(v9 - 152.0) : abs(mod(v9 - 151.5, 21.0) - 10.5), ends9 = max(1.8 * metres, 0.9), bed9 = (1.0 - smoothstep(2.5 - 0.5 * ends9, 2.5 + ends9, off9 + 1.8 * (fine - 0.5))) * min(1.0, 4.5 / (metres + 3.0)) * on9, spilt9 = textureLod(uNoise, vec2(u9 / 330.0, v9 / 29.0) + 0.2, lodAt(29.0)).g, walk9 = (1.0 - smoothstep(0.7, 1.4 + metres, abs(off9 - 7.6 + 1.6 * sin(u9 / 31.0 + v9)))) * on9 * min(1.0, 1.6 / (metres + 0.8));
      ash9 = mix(ash9, vec3(0.128, 0.117, 0.100), 0.45 * walk9); ash9 = mix(ash9, mix(vec3(0.060, 0.045, 0.035), vec3(0.030, 0.027, 0.025), smoothstep(0.40, 0.62, spilt9)) * (0.65 + 0.7 * fine), 0.85 * bed9); ash9 *= 1.0 - 0.50 * on9 * smoothstep(0.50, 0.66, spilt9 + 0.12 * (fine - 0.5)); }
    float pool9 = smoothstep(0.605, 0.625, 0.62 * textureLod(uNoise, p / 83.0 + 0.4, lodAt(83.0)).b + 0.38 * mid + 0.05 * (fine - 0.5)) * smoothstep(0.02, 0.008, steep) * coal9 * smoothstep(1500.0, 1300.0, h); ash9 *= 1.0 - 0.55 * pool9; gloss = max(gloss, 0.8 * pool9);
    alb = mix(alb, ash9 * (0.80 + 0.40 * textureLod(uNoise, p / 97.0 + 0.7, lodAt(97.0)).g) * (metres < 1.5 ? clamp(1.0 + 0.9 * (textureLod(uNoise, p / 5.9 + 0.2, lodAt(5.9)).g - 0.5) + 0.9 * (textureLod(uNoise, p / 1.7, lodAt(1.7)).r - 0.5), 0.5, 1.5) : 1.0), coal9); rocky *= 1.0 - coal9; N = normalize(mix(N, normalize(Ng + vec3(mid - 0.5, 0.0, fine - 0.5) * 0.10 * (1.0 - pool9)), coal9)); } }
  // ---- grass, at every size: hollows where it is lush and dark, humps grazed pale, tufts, blades; on a slope the steps that cattle have trodden, and rills
  if (w.z > 0.02 && h < 2050.0) {
    float t1 = textureLod(uNoise, p / 97.0 + 0.3, lodAt(97.0)).r - 0.5, t2 = textureLod(uNoise, p / 23.0, lodAt(23.0)).g - 0.5, t3 = metres < 2.0 ? (textureLod(uNoise, p / 6.1 + 0.4, lodAt(6.1)).b - 0.32) * (1.0 - smoothstep(0.7, 2.0, metres)) : 0.0, t4 = metres < 0.5 ? (textureLod(uNoise, p / 1.9, lodAt(1.9)).g - 0.5) * (1.0 - smoothstep(0.2, 0.5, metres)) : 0.0, hang9 = smoothstep(0.03, 0.10, steep), rill9 = hang9 > 0.0 ? drawn(side8, vec2(wave1, 0.0), 61.0, 260.0, y8, 0, 0.0) - 0.5 : 0.0;
    vec3 green9 = mix(vec3(0.056, 0.068, 0.027), vec3(0.106, 0.101, 0.047), smoothstep(-0.16, 0.20, t1 + 0.5 * (mid - 0.5) + 0.35 * t2 + 0.25 * back + 0.5 * rill9 * hang9)); float blade9 = clamp(1.0 + 0.9 * t2 + 1.1 * t3 + 0.9 * t4 + 0.8 * tone.z, 0.35, 1.8);
    float field9 = smoothstep(0.085, 0.035, steep) * smoothstep(1520.0, 1380.0, h) * smoothstep(-26.0, -44.0, SHORE_M), edge9 = 0.0, bush9 = 0.0, wall9 = 0.0;
    if (field9 > 0.02) {
      vec4 m9, f9 = fieldAt(land, m9); float own9 = f9.y, e9 = f9.x + 1.6 * t2 + 0.7 * (fine - 0.5), side9 = edgeOf(f9), swath9 = sin(f9.w * 0.92 + 1.5 * t1) * (1.0 - smoothstep(0.9, 2.6, metres)); vec3 crop9 = green9;
      // (mown and drying in swaths; left to grow for the second cut, with yellow in it; grazed; a strip of earth or barley among them here and there)
      if (own9 < 0.30) crop9 = mix(vec3(0.128, 0.124, 0.056), green9, 0.25) * (1.0 + 0.10 * swath9);
      else if (own9 < 0.58) crop9 = mix(green9 * vec3(0.60, 0.70, 0.66), vec3(0.150, 0.130, 0.030), 0.55 * smoothstep(0.08, 0.22, t1 + 0.8 * t2));
      else if (own9 > 0.95) crop9 = vec3(0.104, 0.084, 0.052) * (1.0 + 0.9 * t2 + 0.10 * sin(f9.w * 5.2) * (1.0 - smoothstep(0.15, 0.45, metres)));
      else if (own9 > 0.86) crop9 = vec3(0.178, 0.142, 0.066) * (1.0 + 0.6 * t1);
      green9 = mix(green9, crop9, field9);
      // (hay in heaps, each with its shadow)
      if (own9 < 0.17 && metres < 1.4) { vec2 hay9 = speck(p, 13.0, 1.1, 0.62) * field9 * smoothstep(5.0, 8.0, e9); green9 = mix(green9 * (1.0 - 0.6 * max(hay9.y - hay9.x, 0.0)), vec3(0.205, 0.178, 0.088), 0.85 * hay9.x); }
      // (a cart's way beside every third row or so: two ruts with grass between them)
      if (m9.z > 0.66 && metres < 6.0) { float off9 = abs(f9.w - 6.5 + 2.4 * t1 + 1.2 * (mid - 0.5)), rut9 = (1.0 - smoothstep(0.30, 0.55 + 0.7 * metres, abs(off9 - 0.85))) * min(1.0, 0.8 / (0.3 + metres)); green9 = mix(green9, vec3(0.168, 0.142, 0.100) * (0.8 + 0.5 * t2), 0.75 * rut9 * field9); }
      // (the scythe leaves a strip along every edge; what stands there is a wall in one place, bushes in another, and in most nothing at all)
      edge9 = (1.0 - smoothstep(0.8, 2.4 + 0.8 * metres, e9)) * min(1.0, 2.2 / (0.5 + metres)) * field9; bush9 = side9 > 0.30 && side9 < 0.72 ? (1.0 - smoothstep(1.4, 2.4 + metres, f9.x + 5.0 * t2 + 3.0 * (fine - 0.5))) * min(1.0, 3.6 / (0.6 + metres)) * field9 : 0.0;
      { float dark9 = smoothstep(0.05, 0.45, dot(m9.xy, uSunAz)) * clamp((shadeAt.x - 0.50196) / 0.022 + 0.5, 0.0, 1.0) * vCloud * smoothstep(0.03, 0.12, uSunDir.y), run9 = min(length(uSunDir.xz) / max(uSunDir.y, 0.12), 2.6) * (side9 < 0.30 ? 1.1 : side9 < 0.72 ? 3.2 : 0.0); green9 *= 1.0 - 0.50 * field9 * dark9 * step(0.01, run9) * (1.0 - smoothstep(run9, run9 + 0.6 + metres, f9.x + 2.0 * t2)) * min(1.0, run9 / (0.4 + metres)); }      // (on the side away from the sun they lie in their own shade)
      wall9 = side9 < 0.30 ? (1.0 - smoothstep(0.22, 0.34 + 0.8 * metres, f9.x + 0.35 * (fine - 0.5) + 0.25 * t3)) * min(1.0, 0.44 / (0.20 + metres)) * smoothstep(-0.20, -0.08, t1 + 0.6 * t2) * field9 : 0.0;
    }
    // (an alp over the woods, and every steep meadow, is no lawn: heath and dwarf pine in dark islands, bleached grass between them)
    { float alp9 = max(smoothstep(1250.0, 1500.0, h), 0.7 * hang9) * (1.0 - field9), n9 = 0.55 * textureLod(uNoise, p / 390.0 + 0.6, lodAt(390.0)).g + 0.30 * t2 + 0.45 * t1 + 0.20 * (0.5 + rill9) + 0.10 * back; green9 = mix(green9, vec3(0.038, 0.043, 0.018), 0.80 * alp9 * smoothstep(0.32, 0.42, n9)); green9 *= 1.0 + 0.40 * alp9 * smoothstep(0.28, 0.18, n9); }
    alb = mix(alb, green9 * blade9 * mix(1.0, 0.86 + 0.5 * (0.5 + rill9), hang9), w.z * 0.92); alb = mix(alb, vec3(0.040, 0.050, 0.019) * blade9, 0.75 * edge9 * w.z); alb = mix(alb, vec3(0.022, 0.031, 0.013) * (0.6 + 1.2 * fine), 0.92 * bush9 * w.z); alb = mix(alb, vec3(0.128, 0.124, 0.115) * (0.45 + 1.1 * fine + 0.8 * t3), 0.9 * wall9 * w.z);
    N = normalize(N + vec3(t2 + t3, 0.0, t3 - t2) * (0.30 * w.z)); open *= 1.0 - 0.35 * bush9 * w.z;
    alb *= mix(vec3(1.0), mix(vec3(1.0), vec3(1.42, 1.06, 1.05) * (0.70 + 0.60 * smoothstep(0.38, 0.62, 0.5 * fine + 0.5 * textureLod(uNoise, p / 97.0 + 0.3, lodAt(97.0)).b)), smoothstep(1150.0, 1800.0, h + 300.0 * (mid - 0.5))), w.z);
  }
  // (a footpath that winds up the slopes; on the level it drew rings among the fields)
  if (metres < 3.0 && steep < 0.30 && steep > 0.03 && w.z + w.w > 0.3 && inside > 0.5) {
    float n9 = textureLod(uNoise, p / 1700.0 + 0.11, 0.0).b, gone9 = length(vec2(dFdx(n9), dFdy(n9))) / metres, d9 = abs(n9 - 0.5) / max(gone9, 2.0e-4), path9 = (1.0 - smoothstep(0.7 - 0.5 * metres, 0.8 + metres, d9)) * min(1.0, 1.2 / (0.4 + metres)) * step(2.0e-4, gone9) * smoothstep(0.03, 0.07, steep);
    alb = mix(alb, vec3(0.152, 0.132, 0.100) * (0.8 + 0.4 * fine), 0.65 * path9 * (w.z + w.w) * smoothstep(-8.0, -20.0, SHORE_M) * smoothstep(2350.0, 2200.0, h));
  }

  // ---- snow. How much of it there is (height; more on the side away from the sun, less where the wind goes over), and whether the ground there holds it (its lean, and that of every ledge); it lies on in the couloirs far below the line
  float snow = 0.0, ice = 0.0, hush = 0.0;
  if (h > 1250.0) { float south8 = Ng.z, hs8 = h + 300.0 * (big - 0.5) + 190.0 * (mid - 0.5) - 260.0 * south8, lie8 = smoothstep(${(SNOW_LINE - 480).toFixed(1)}, ${(SNOW_LINE + 170).toFixed(1)}, hs8);
    float gully8 = drawn(side8, vec2(wave1, 0.13), 330.0, 2100.0, y8, 1, 0.0) + 0.30 * (fine - 0.5), hollow8 = max(-back, 0.0) * inside, thin8 = drawn(side8, vec2(wave1, 0.4), 47.0, 260.0, y8, 0, 0.0) - 0.5;
    // (snow fills what is small. Over the line it asks how the mountain leans over some two hundred metres, not over twenty: broad calm fields, and rock where a whole face is too steep for it. Asked of every rib by itself it was crumbs to the horizon)
    vec2 cs8 = (textureLod(uLean, uv, 3.4).rg - 0.50196) * 2.00787; cs8 *= abs(cs8) * 6.0; vec3 Nc8 = normalize(mix(flat1, normalize(vec3(-cs8.x, 1.0, -cs8.y)), inside)); float mean8 = 1.0 - Nc8.y, calm8 = lie8 * smoothstep(0.33, 0.19, mean8 + 0.14 * (mid - 0.5)) * inside;
    float ny8 = mix(Ng.y, N.y, 0.60 * rocky), lean8 = mix(1.0 - ny8, mean8, 0.72 * calm8), torn8 = (0.55 * (fine - 0.5) + 0.45 * thin8 + 0.35 * (mid - 0.5)) * (1.0 - 0.6 * calm8), soft8 = mix(0.07, 0.22, smoothstep(3.0, 40.0, metres));
    // (over the line it lies wherever it can; between the lines in drifts, in hollows, on every ledge)
    float open8 = lie8 * 1.55 - 0.55 + 0.45 * hollow8 + torn8 * (1.0 - 0.75 * lie8), held8 = 0.255 + 0.115 * lie8 - lean8 + 0.24 * torn8 + 0.12 * hollow8 + 0.34 * shelf8 + 0.05 * calm8;
    snow = smoothstep(-soft8, soft8, open8) * smoothstep(-0.4 * soft8, 0.6 * soft8, held8);
    // (the couloirs: white fingers down the walls, narrower the steeper it is, far below the line)
    snow = max(snow, smoothstep(0.0, 0.05 + 0.5 * soft8, gully8 - 0.42 - 0.34 * smoothstep(0.25, 0.75, steep) + 0.16 * hollow8 + 0.12 * thin8) * smoothstep(${(SNOW_LINE - 460).toFixed(1)}, ${(SNOW_LINE - 60).toFixed(1)}, hs8) * smoothstep(0.80, 0.60, steep));
    snow = max(snow, smoothstep(0.55, 0.55 + soft8, hollow8 + 1.1 * (gully8 - 0.5) + 0.8 * torn8 + 0.10) * smoothstep(${(SNOW_LINE - 560).toFixed(1)}, ${(SNOW_LINE - 120).toFixed(1)}, h - 160.0 * south8 + 300.0 * (mid - 0.5)) * smoothstep(0.52, 0.34, steep) * (1.0 - roof));
    // (the wind blows the backs of the ridges bare on its own side, and stones come through there)
    float blown8 = smoothstep(0.35, 0.90, back) * smoothstep(0.03, 0.12, steep) * smoothstep(-0.2, 0.5, dot(Ng.xz, vec2(-0.80, -0.60)) * 2.0) * inside; if (blown8 > 0.01) snow *= 1.0 - 0.80 * blown8 * smoothstep(0.52, 0.60, 0.72 * textureLod(uNoise, vec2(dot(p, vec2(0.80, 0.60)) / 610.0, dot(p, vec2(-0.60, 0.80)) / 190.0) + 0.37, lodAt(190.0)).r + 0.14 * fine + 0.14 * mid);
    snow *= 1.0 - RIVER_M;
    // on trees: a dusting that gets thicker as he climbs
    if (roof > 0.02) snow = mix(snow, smoothstep(1800.0, 2130.0, h + 260.0 * (mid - 0.5) - 120.0 * south8) * mix(0.50, 0.30, smoothstep(2.0, 7.0, metres)) * smoothstep(0.25, 0.75, reach5 * 0.4 + 0.6 * fine), roof);
    snow = clamp(snow, 0.0, 1.0);
    if (snow > 0.004 || (w.z > 0.05 && h > 1950.0)) {
      // (what the wind has cut into it: long low ridges, one way on all the mountains; a drift is lit from one side)
      // (on the level it is ridges a hand high, seen from close by alone; on a slope it is smooth; and from high up there is only how the mountain lies under it, and where the crust is hard and where it is soft. Ridges two hundred metres long laid over
      // the whole land from above were hair, combed: round 38)
      vec2 v8 = vec2(dot(p, vec2(0.80, 0.60)) / 93.0, dot(p, vec2(-0.60, 0.80)) / 17.0); float lw8 = lodAt(17.0), flat8 = 1.0 - smoothstep(0.02, 0.10, steep), near8 = 1.0 - smoothstep(0.14, 0.50, metres), ridge8 = 0.5, ridge9 = 0.5; if (flat8 * near8 > 0.0) { ridge8 = textureLod(uNoise, v8, lw8).g; ridge9 = textureLod(uNoise, v8 + vec2(0.0, 0.05), lw8).g; }
      float soft9 = max(lodAt(510.0), 3.3), wave8 = textureLod(uNoise, p / 510.0, soft9).r, wave9 = textureLod(uNoise, p / 510.0 + uSunAz * 0.022, soft9).r, soft7 = max(lodAt(170.0), 4.6), pile8 = 0.5, pile9 = 0.5, small7 = 1.0 - smoothstep(2.2, 3.4, metres); if (small7 > 0.0) { pile8 = mix(0.5, textureLod(uNoise, p / 170.0 + 0.4, soft7).b, small7); pile9 = mix(0.5, textureLod(uNoise, p / 170.0 + 0.4 + uSunAz * 0.05, soft7).b, small7); }
      float comb8 = flat8 * near8 * (1.0 - 0.8 * smoothstep(0.1, 0.4, w.z));
      // (hard and grey where the wind has swept, soft and white where it has laid it down: sheets of it with a torn edge)
      float crust8 = smoothstep(0.44, 0.60, 0.50 * textureLod(uNoise, vec2(dot(p, vec2(0.80, 0.60)) / 1900.0, dot(p, vec2(-0.60, 0.80)) / 830.0) + 0.7, lodAt(830.0)).g + 0.30 * mid + 0.20 * fine);
      vec3 white8 = vec3(0.515, 0.540, 0.575) * (1.0 + 0.10 * comb8 * (ridge8 - 0.5) + 0.12 * (big - 0.5)) * mix(vec3(1.0), vec3(0.835, 0.865, 0.905), crust8); hush = 2.0 * comb8 * (ridge8 - ridge9) + (2.6 - 1.2 * calm8) * (wave8 - wave9) + 0.8 * (pile8 - pile9);
      // (the back of a ridge is the whitest there is)
      white8 *= 1.0 + 0.07 * max(back, 0.0) * inside;
      // glacier ice: old snow on it, cut across by cracks where it steepens, grey with rubble along its edges and at its end
      ice = smoothstep(0.10, 0.45, w.z) * smoothstep(1940.0, 1990.0, h);
      if (ice > 0.0) {
        float bend8 = vWorld.y / 4.2 + 2.2 * mid + 0.16 * fine + 3.0 * big, line8 = abs(fract(bend8) - 0.5) * 2.0, field8 = textureLod(uNoise, p / 1300.0 + 0.4, lodAt(1300.0)).b + 0.07 * (fine - 0.5), wide8 = 0.03 + 0.24 * smoothstep(0.004, 0.05, steep) * smoothstep(0.47, 0.66, field8), px8 = max(fwidth(vWorld.y), metres * sqrt(max(1.0 - Ng.y * Ng.y, 0.0))) / 4.2;
        float crack8 = (1.0 - smoothstep(wide8, wide8 + 0.12 + 1.5 * px8, line8)) * (1.0 - smoothstep(0.35, 1.0, px8)) * smoothstep(0.003, 0.012, steep) * smoothstep(0.47, 0.55, field8) * smoothstep(0.30, 0.58, 0.6 * fine + 0.4 * mid);
        float old8 = smoothstep(2750.0, 2150.0, h + 350.0 * (mid - 0.5)), dirt8 = smoothstep(0.70, 0.35, w.z) * smoothstep(0.46, 0.60, 0.6 * mid + 0.4 * fine) * smoothstep(2950.0, 2500.0, h) + old8 * smoothstep(0.52, 0.66, drawn(side8, vec2(wave1, 0.7), 120.0, 900.0, y8, 0, 0.0));
        vec3 ice8 = mix(white8, mix(vec3(0.36, 0.52, 0.60), vec3(0.52, 0.63, 0.68), pile8), 0.80 * old8); ice8 *= 1.0 - 0.13 * smoothstep(0.3, 0.7, 0.5 + 0.5 * sin(vWorld.y / 5.0 + 5.0 * mid + 9.0 * big)) * smoothstep(2900.0, 2500.0, h); ice8 *= 0.82 + 0.36 * smoothstep(0.30, 0.70, 0.5 * fine + 0.5 * textureLod(uNoise, p / 130.0 + 0.6, lodAt(130.0)).g); ice8 = mix(ice8, vec3(0.085, 0.165, 0.225), 0.80 * crack8); ice8 = mix(ice8, vec3(0.13, 0.13, 0.13) * (0.7 + 0.6 * fine), 0.8 * clamp(dirt8, 0.0, 1.0) * (1.0 - crack8));
        alb = mix(alb, ice8, ice); gloss = max(gloss, 0.25 * ice * old8); snow = mix(snow, 0.75 * (1.0 - clamp(dirt8, 0.0, 1.0)) * (1.0 - 0.8 * crack8), ice); white8 = mix(white8, ice8, ice); }
      if (calm8 * snow > 0.02) shadeAt.x = mix(shadeAt.x, textureLod(uShade, uv, 2.0).r, 0.75 * calm8 * snow);      // (and a drift has no jagged shadow)
      // (form in a wide field of it: hollows hold blue shade, backs are packed hard and pale; and down every steep one the ways of small slides, a trough with a lit side and a dark one, side by side)
      { float deep8 = smoothstep(0.12, -0.85, back) * inside; white8 *= mix(vec3(1.0), vec3(0.76, 0.86, 0.97), 0.75 * deep8 * (1.0 - ice)); hush -= 0.30 * deep8;
        float slid8 = smoothstep(0.09, 0.17, steep) * smoothstep(0.50, 0.34, steep) * (1.0 - smoothstep(5.0, 16.0, metres)); if (slid8 > 0.01) { float s1 = drawn(side8, vec2(26.0 * (mid - 0.5), 0.91), 260.0, 2600.0, y8, 1, 0.6), s2 = drawn(side8, vec2(26.0 * (mid - 0.5) + 5.0, 0.91), 260.0, 2600.0, y8, 1, 0.6), on8 = slid8 * smoothstep(0.52, 0.66, 0.5 * big + 0.5 * mid + 0.15 * (s1 - 0.5)); hush += 1.8 * on8 * (s1 - s2); white8 *= 1.0 - 0.09 * on8 * smoothstep(0.52, 0.68, s1); } }
      // (edges: crisp near by, torn by stones)
      alb = mix(alb, white8, snow); rocky *= 1.0 - snow; N = normalize(mix(N, normalize(mix(Ng, Nc8, 0.35 * calm8) + vec3(uSunAz.x, 0.0, uSunAz.y) * hush * 0.55 + vec3(fine - 0.5, 0.0, mid - 0.5) * 0.10), snow * (1.0 - roof)));
      // (single grains flash, near by and toward the sun)
      if (metres < 0.35 && snow > 0.5) { vec2 g8 = floor(p / 0.11); vec3 f8 = fract(sin(vec3(dot(g8, vec2(127.1, 311.7)), dot(g8, vec2(269.5, 183.3)), dot(g8, vec2(419.2, 371.9)))) * 43758.5453); gloss += snow * 14.0 * step(0.985, f8.x) * pow(max(dot(normalize(vec3(f8.y - 0.5, 0.7, f8.z - 0.5)), normalize(uSunDir - rd)), 0.0), 40.0) * smoothstep(0.35, 0.1, metres); }
    }
  }
`;
const LIGHT_WORDS = /* glsl */`
  // ---- by night the lamps of a town and of a yard lie on the ground round them, warm, in pools, and are gone a street further on
  if (uLamps > 0.02 && steep < 0.12 && h < 2480.0 && inside > 0.5) { float town8 = smoothstep(0.06, 0.30, textureLod(uGround, uv, 2.6).g) * smoothstep(0.085, 0.050, length(textureLod(uLean, uv, 2.6).rg - 0.50196)); if (town8 > 0.0) col += alb * vec3(1.0, 0.55, 0.23) * (uLamps * 0.16 * town8 * (0.25 + 1.5 * smoothstep(0.46, 0.72, textureLod(uNoise, p / 270.0 + 0.4, 1.0).g))); }
  // ---- a wood on the side away from the sun is dark but not black: the wall across the valley stands in the light, and some of that comes over
  col += alb * amb * vec3(1.42, 1.0, 0.56) * ((1.15 * roof + 0.42 * (1.0 - roof) * (1.0 - 0.8 * smoothstep(1800.0, 2250.0, h))) * (1.0 - snow) * (1.0 - shadow));      // (and it is warm: it comes off stone and snow that lie in the sun. With the sky's alone every wood before sunrise was teal, and every rock lavender)
  // ---- light goes into snow and comes out again a hand's breadth on: no hard dark side, blue where only the sky sees it, warm under a low sun
  if (snow > 0.01) {
    float nl8 = dot(N, uSunDir), low8 = clamp(1.6 - 2.2 * sunE.b / max(sunE.r, 1e-3), 0.0, 1.0), soft8 = mix(0.97 * pow(max((nl8 + 0.05) / 1.05, 0.0), 1.4), max((nl8 + 0.16) / 1.16, 0.0), low8), lit8 = sun * soft8; vec3 blue8 = mix(vec3(1.0), vec3(0.78, 0.97, 1.26), clamp(1.05 - 1.7 * lit8, 0.0, 1.0) * smoothstep(1.0, 5.0, sunE.r) * (1.0 - 0.6 * low8));
    blue8 *= mix(vec3(1.0), vec3(1.10, 1.0, 0.92), low8); float carve8 = clamp(1.0 + 1.1 * hush, 0.55, 1.25) * mix(0.72, 1.0, low8) * (0.86 + 0.28 * smoothstep(0.35, 0.65, 0.6 * big + 0.4 * mid));      // (in the full sun there has to be room over it, or a slope is a white sheet)
    vec3 col8 = alb * (sunE * (lit8 * 0.3183 * carve8 * (1.0 + 0.08 * low8)) + amb * blue8 * ((0.86 + 0.14 * clamp(1.0 + 1.4 * hush, 0.3, 1.5)) * mix(1.0, clamp(0.125 * dot(sunE, vec3(0.30, 0.60, 0.10)) / max(dot(amb, vec3(0.30, 0.60, 0.10)), 1e-4), 0.50, 0.88), low8))); 
#ifdef RIVERS
    // (under a closed sky snow is not one white sheet: what leans away from the thin place in the cloud, and what is steep and sees half the sky, is a good deal darker than what lies open. So one ridge stands before the next)
    col8 *= mix(1.0, clamp(0.68 + 0.36 * smoothstep(0.50, 0.97, Ng.y) + 0.26 * dot(Ng.xz, uSunAz) - 0.12 * max(-back, 0.0), 0.55, 1.12), vVeil.x * inside);
#endif
    col = mix(col, col8, snow * (1.0 - 0.5 * roof));
  }
`;
// (what lies where is told from above, a point every twenty metres: on a wall that is sixty or a hundred metres from point to point, and turf, scree and woods hung down it, and climbed it, in long triangles like the teeth of a saw. What is sheer is rock,
// and where that begins is told by its own lean and by noise laid on the wall itself. Round 39)
const WEIGH = /* glsl */`
  if (steep > 0.30 && inside > 0.0) { float sheer4 = smoothstep(0.40, 0.50, steep + 0.14 * (mid - 0.5) + 0.27 * (textureLod(uNoise, vec2(p.x - p.y, vWorld.y * 0.8) / 131.0, max(1.6, lodM + 1.4)).g - 0.5)) * inside; how.r *= 1.0 - sheer4; w.y += (w.x + w.z + w.w) * sheer4; w.xzw *= 1.0 - sheer4; }
`;
export const GLSL = {
  pars: PARS, weigh: WEIGH, light: LIGHT_WORDS, massif: true, seamless: true, streaked: true,      // (streaked: it draws its own water down the walls)
  // (a country without rivers has no shore: `wet` false)
  ground: GROUND_WORDS.replaceAll('SHORE_M', 'shoreM').replaceAll('RIVER_M', 'river'),
  // (the beds of the rock lie in folds: another way on every mountain, and steep in some)
  beds: 'bedsOf(land, vWorld.y, big, mid)',
};
// ...and bushes come to the edges of the fields, where there are any, and stand nowhere else on the floor of a valley (scatter.js, stands: 3 is the bush's place in the list below)
export function hedge(AREA) {
  const was = AREA.drown; AREA.drown = v => (was ? was(v) : v).replace('bool stands(', FIELD_WORDS + 'bool stands(').replace('  wide = mix(uSize.x, uSize.y, own.x * own.x)', `  float tall9 = 1.0; if (uWhich > 2.5) { float h9 = landAt(at); if (h9 < 1480.0 && abs(landAt(at + vec2(16.0, 0.0)) - h9) + abs(landAt(at + vec2(0.0, 16.0)) - h9) < 2.0) { vec4 m9, f9 = fieldAt(at, m9); float s9 = edgeOf(f9); if (f9.x > 12.0 || s9 < 0.30 || s9 > 0.72) return false; at += m9.xy * (f9.x + 2.4 * (own.z - 0.5)); tall9 = 1.35 + 1.1 * own.z; } }\n  wide = tall9 * mix(uSize.x, uSize.y, own.x)`);
}
export const dry = glsl => ({ ...glsl, ground: GROUND_WORDS.replaceAll('SHORE_M', '-999.0').replaceAll('RIVER_M', '0.0') });

// ---- the ways avalanches take through the woods: 1 in the middle of one, 0 beside it; each wider toward its end, where it has thrown down what it brought
const TQ = 480, trackNear = new Map();
for (const t of TRACKS) { let x = t[0] * 10, z = t[1] * 10; const n = t.length / 2 - 1; for (let i = 1; i <= n; i++) { const dx = t[i * 2] * 10, dz = t[i * 2 + 1] * 10, w0 = 36 + 58 * ((i - 1) / n), w1 = 36 + 58 * (i / n), R = w1 + 50; for (let j = Math.floor((Math.min(z, z + dz) - R) / TQ); j <= (Math.max(z, z + dz) + R) / TQ; j++) for (let k = Math.floor((Math.min(x, x + dx) - R) / TQ); k <= (Math.max(x, x + dx) + R) / TQ; k++) { const o = j * 1000 + k; if (!trackNear.has(o)) trackNear.set(o, []); trackNear.get(o).push([x, z, dx, dz, w0, w1]); } x += dx; z += dz; } }
export const trackAt = (x, z) => {
  const list = trackNear.get(Math.floor(z / TQ) * 1000 + Math.floor(x / TQ)); if (!list) return 0; let k = 0; const n = 26 * noise(x / 130, z / 130 + 3) + 21 * noise(x / 45 + 8, z / 45);
  for (let i = 0; i < list.length; i++) { const q = list[i], dx = q[2], dz = q[3], a = x - q[0], b = z - q[1], t = clamp((a * dx + b * dz) / (dx * dx + dz * dz), 0, 1), e = a - dx * t, f = b - dz * t, d = Math.sqrt(e * e + f * f) + n, w = q[4] + (q[5] - q[4]) * t, v = smooth(w + 9, w - 9, d); if (v > k) k = v; } return k;
};
// (the footpath from Nine Bells over Lantern Saddle: no tree, bush or stone within thirty metres of it, for four hundred lanterns walk there: BELLS)
const pathAt = (x, z) => { if (x < -9800 || x > -1720 || z < -4280 || z > -2320) return 0; for (let i = 1; i < PATH.length; i++) { const [a, b] = PATH[i - 1], [c, d] = PATH[i]; if (x < a - 60 || x > c + 60) continue; const dx = c - a, dz = d - b, t = clamp(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz), 0, 1), e = x - a - dx * t, f = z - b - dz * t, q = e * e + f * f; if (q < 2500) return smooth(48, 34, Math.sqrt(q)); } return 0; };
// (and none on the roads or close beside them: since the woods close over the slopes the lorries of the gorge would drive under the trees; and a clearing round every gun of a mission that would else stand among them: 46's two at the First Step and one
// of its barriers, one of 44's. After a change of the woods look whether there are more. Asked four million times: squares of 160 m that have neither say so at once)
const GLADES = [[8040, 10560], [8700, 10520], [5919, 14649], [2533, -7781]], openIn = Array.from({ length: 65536 }, () => null), squares = (x0, z0, x1, z1, f) => { for (let j = Math.max(0, Math.floor((z0 + 20480) / 160)); j <= Math.min(255, (z1 + 20480) / 160); j++) for (let k = Math.max(0, Math.floor((x0 + 20480) / 160)); k <= Math.min(255, (x1 + 20480) / 160); k++) (openIn[j * 256 + k] ??= []).push(f); };
for (const P of Object.values(WAYS)) for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], [c, d] = P[i]; squares(Math.min(a, c) - 36, Math.min(b, d) - 36, Math.max(a, c) + 36, Math.max(b, d) + 36, [a, b, c - a, d - b, 17]); } for (const [a, b] of GLADES) squares(a - 72, b - 72, a + 72, b + 72, [a, b, 0, 0, 44]);
const wayAt = (x, z) => { const j = Math.floor((z + 20480) / 160), k = Math.floor((x + 20480) / 160), l = j < 0 || k < 0 || j > 255 || k > 255 ? null : openIn[j * 256 + k]; if (l === null) return 0; let m = 0; for (const q of l) { const e = x - q[0], f = z - q[1], t = clamp((e * q[2] + f * q[3]) / (q[2] * q[2] + q[3] * q[3] || 1), 0, 1), u = e - q[2] * t, v = f - q[3] * t, d = Math.sqrt(u * u + v * v), w = smooth(q[4] === 17 ? 36 : 72, q[4], d); if (w > m) m = w; } return m; };
// ---- what lies where. S: { height, shore(x, z): metres to the edge of river or lake, over 0 in it; bare(x, z): 0 to 1, no wood grows there (towns, the line, works, roads); ice(x, z): 0 to 1, glacier }, all of the country's metres from its middle
export function lying(S = {}) {
  const tracks = S.tracks !== false, shore = S.shore ?? (() => -999), bare = S.bare ?? (() => 0), icy = S.ice ?? (() => 0);
  // how thick the woods are there, 0 to 1
  let swept = 0;      // (how much of an avalanche's way the place last asked for is)
  const woods = (x, z, h, slope) => { swept = 0;
    const n = noise(x / 1700 + 3, z / 1700), m = noise(x / 310, z / 310 + 5), line = TREE_LINE + 170 * n + 110 * m; if (h > line + 30) return 0;
    const steep = 2.02 - 0.42 * smooth(1100, 1900, h); let k = smooth(line + 40, line - 150, h) * smooth(steep + 0.16, steep - 0.30, slope + 0.42 * m - 0.60 * noise(x / 900 + 5, z / 900 + 2) + 0.30 * noise(x / 120 + 7, z / 120) + 0.24 * noise(x / 47 + 3, z / 47));      // (firs hold on where one has to climb with one's hands)
    if (k <= 0) return 0;
    const s = shore(x, z); if (s > -14) return 0; k *= smooth(-14, -60, s);
    // (the floor of a valley is meadow with a wood here and there; on the slopes there are clearings)
    k *= Math.max(smooth(0.13, 0.30, slope + 0.10 * m), smooth(0.02, 0.18, noise(x / 640 + 9, z / 640) + 0.4 * m)); k *= 1 - (0.95 - 0.75 * smooth(0.35, 0.65, slope)) * smooth(0.20, 0.34, noise(x / 520 + 31, z / 520 + 8) + 0.25 * m);
    swept = tracks && k > 0 ? trackAt(x, z) : 0; k *= 1 - 0.97 * swept; return k * (1 - bare(x, z));
  };
  const ground = (x, z, h, slope, out) => {
    const m = noise(x / 90, z / 90), ice = h > 1960 ? icy(x, z) : 0; if (ice > 0.02) { out[2] = ice; out[3] = (1 - ice) * 0.7; out[1] = (1 - ice) * 0.3; return out; }
    const rock = smooth(1.02 - 0.16 * smooth(1700, 1930, h), 1.40 - 0.18 * smooth(1700, 1930, h), slope + 0.30 * m + (h > 1950 ? 0.12 : 0)), s = shore(x, z), wood = woods(x, z, h, slope), gravel = smooth(-30, -9, s + 34 * m - 26 * smooth(-0.05, 0.3, noise(x / 380, z / 380 + 11)) + 12);
    const high = Math.max(smooth(1800, 2150, h + 260 * noise(x / 420, z / 420)), smooth(1870, 1930, h)), stones = Math.max(gravel, high, smooth(0.62, 1.0, slope + 0.45 * noise(x / 260 + 2, z / 260)) * smooth(1000, 1700, h + 300 * m), swept > 0.1 ? 0.85 * smooth(0.50, 0.85, 0.62 * swept + 0.55 * noise(x / 74 + 6, z / 74) + 0.35 * m) : 0);      // (no grass over 1,940 m: what the four weights call so up there is ice)
    const t = h < 2500 ? trod(x, z) : 0; if (t > 0.02) { out[1] = 0.45 * t; out[3] = 0.55 * t; out[2] = 1 - t; return out; }      // (gravel and cinders: what is rock on level ground, for the shader)
    out[0] = wood * (1 - gravel); out[1] = rock * (1 - out[0]); const left = Math.max(0, 1 - out[0] - out[1]); out[3] = left * stones; out[2] = left * (1 - stones); return out;
  };
  const scatter = [
    { kind: 'conifer', per: 9.5, size: [12, 27], reach: 780, colour: FIR, where: (x, z, h, k) => { const f = woods(x, z, h, k) * smooth(2.05, 1.7, k); return f > 0.02 ? 0.10 * smooth(1.25, 1.0, k) + 0.90 * f : 0; } },
    { kind: 'conifer', per: 35, size: [17, 31], reach: 2150, colour: FIR, where: (x, z, h, k) => { const f = woods(x, z, h, k) * smooth(2.05, 1.7, k); return f > 0.3 ? 0.85 : h < TREE_LINE + 120 && h > 0 && k < 1.9 && shore(x, z) < -34 && bare(x, z) < 0.2 ? 0.35 * smooth(0.0, 0.3, f) + 0.08 * smooth(0.6, 0.9, k) * smooth(1.2, 1.0, k) + 0.30 * smooth(0.12, 0.34, noise(x / 240 + 17, z / 240)) : 0; } },
    { kind: 'stone', per: 17, size: [1.4, 6.0], reach: 460, colour: [0.170, 0.168, 0.162], where: (x, z, h, k) => (h > 2250 || bare(x, z) > 0.3 ? 0 : (k > 0.45 && k < 1.0 ? 0.40 * smooth(900, 1500, h) * smooth(1880, 1640, h) : 0) + 0.5 * smooth(-60, -10, shore(x, z)) * (shore(x, z) < -1 ? 1 : 0)) },
    { kind: 'bush', small: false, per: 9, size: [1.6, 4.2], reach: 460, colour: [0.024, 0.031, 0.015], where: (x, z, h, k) => (h > TREE_LINE + 130 || k > 0.85 || shore(x, z) > -10 || bare(x, z) > 0.3 ? 0 : k < 0.10 && h < 1480 && shore(x, z) < -40 ? 0.85 : h > 700 && trackAt(x, z) > 0.4 ? 0.55 : Math.max((0.12 * smooth(0.10, 0.3, k) + 0.5 * smooth(1500, 1850, h)) * (1 - bare(x, z)) * smooth(-0.1, 0.25, noise(x / 210, z / 210 + 4)), 0.35 * woods(x, z, h, k))) },
  ];
  return { ground, scatter, woods };
}
// All of it as AREA takes it (LAND: `...groundOf({ height, shore, bare, ice })` in peaks.js)
export const groundOf = S => { const { ground, scatter } = lying({ ...S, bare: (x, z) => Math.max(S.bare?.(x, z) ?? 0, trod(x, z), pathAt(x, z), wayAt(x, z)) }); return { grounds: GROUNDS, glsl: GLSL, trees: TREES, strata: STRATA, rimGround: RIM_GROUND, ground, scatter }; };
