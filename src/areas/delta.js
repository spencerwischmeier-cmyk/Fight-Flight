// The Thousand Mouths, the country of act 4: a first rough form to see the great land's rivers, forests, falls and mist on (LAND, round 34). Its shape is delta-shape.js, its things delta-things.js. ?area=delta shows it; no page of the game
// leads there yet (areas.js: `ready` false). docs/AREAS.md has its map. Runs in Node: plain numbers. Metres from the country's middle, x to the east, z to the south.
import { height, ground, water, mist, Shape, PLACES, COURSES, TEETH, roofAt, bankAt, inAt, beachAt, cliffAt, sandAt, nearFall } from './delta-shape.js';
import { noise } from './desert-shape.js';
import { SKY } from './delta-sky.js';
import { LEAF_GLSL, WATER_GLSL, roofWords } from './delta-roof.js';
import { under, hold, atDoor } from './delta-cave.js';          // (the hall behind the Long Veil)
export { COURSES };
const LEAF = [0.038, 0.055, 0.0205];      // (the green all its trees are measured from)
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export const AREA = {
  id: 'delta', name: 'The Thousand Mouths', size: 40960, cell: 20, range: [-80, 1000],
  height, ground, shape: Shape,
  water, river: { colour: [0.094, 0.068, 0.038], foam: [0.50, 0.46, 0.38], trees: 38, coast: 10, lip: 302,
    // (the Black Water and what feeds it is clear and dark as tea; where it comes into the Amber the two run side by side for a mile)
    dark: [0.016, 0.0115, 0.0060], darkAt: 'smoothstep(180.0, -180.0, land.x + 5200.0 - (land.y + 8800.0) * 0.175 + 700.0 * (mid - 0.5) + 260.0 * r2.x) * smoothstep(3400.0, 1500.0, land.y + 500.0 * (mid - 0.5)) * smoothstep(-9300.0, -8800.0, land.y + 30000.0 * step(land.x, -9500.0))' },
  silt: [0.115, 0.084, 0.048],      // (the sea off the mouths is as brown as they are: its shallows; the open water of it is `water` in delta-sky.js)
  mist, even: 0.45, mistHigh: 50, mistThick: 0.0060, mistBy: { dawn: 1.05, dusk: 0.55, noon: 0.12, overcast: 0.40, mist: 0.8, rain: 0.8, storm: 0.5, deluge: 0.6, night: 0.7, moonless: 0.5, rainbow: 0.75, front: 0.4 },
  grounds: [
    { name: 'forest', colour: LEAF, picture: 'crowns', scale: 240, words: roofWords(0, LEAF, 240), banked: true },      // (delta-roof.js)
    { name: 'rock', colour: [0.190, 0.168, 0.134], picture: 'rock', scale: 26 },
    { name: 'grass', colour: [0.060, 0.066, 0.027], picture: 'grass', scale: 12, strong: 1, patchy: 1.4 },
    { name: 'mud', colour: [0.190, 0.118, 0.060], picture: 'stone', scale: 17, strong: 0.45, patchy: 1.2 },
  ],
  glsl: { pars: LEAF_GLSL, ground: `${WATER_GLSL}
  // banks: mud by the water, pale sand on the back of a beach, drawn in low ripples; and what the last flood left, in lines along the shore
  { float bank1 = w.w * smoothstep(-130.0, -60.0, shoreM) * (1.0 - river); if (bank1 > 0.02) { float dry = smoothstep(-6.0, -34.0, shoreM + 16.0 * (mid - 0.5) + 8.0 * (fine - 0.5)); vec3 sand1 = vec3(0.245, 0.190, 0.118) * (0.84 + 0.34 * fine), mud1 = vec3(0.112, 0.076, 0.045) * (0.8 + 0.4 * fine);
      float left9 = 1.0 - smoothstep(0.0, 1.6 + metres, abs(fract((shoreM + 11.0 * (mid - 0.5)) / 13.0) - 0.5) * 13.0); vec3 lie = mix(mud1, sand1, dry) * (1.0 - 0.30 * left9 * min(1.0, 1.6 / (1.6 + metres))); alb = mix(alb, lie, bank1 * 0.92); gloss = max(gloss, bank1 * (1.0 - dry) * 0.5); } }
  // the wall of the tableland and the teeth: what ten thousand rains have drawn down them: black skins, broad and thin, from the lip to the foot; ochre where it is dry, moss in the seams
  if (rocky > 0.02 && steep > 0.25) { float turn7 = floor(atan(flat1.z, flat1.x) * 1.2732395 + 0.5) * 0.7853982, run7 = dot(p, vec2(-sin(turn7), cos(turn7))), tall7 = smoothstep(0.25, 0.55, steep) * min(rocky * 1.4, 1.0);
    float s7 = textureGrad(uNoise, vec2(run7 / 83.0, vWorld.y / 1300.0), vec2(metres / 83.0, 0.0), vec2(0.0, metres / 1300.0)).g, t7 = textureGrad(uNoise, vec2(run7 / 23.0 + 0.3, vWorld.y / 520.0), vec2(metres / 23.0, 0.0), vec2(0.0, metres / 520.0)).r, u7 = textureLod(uNoise, vec2(run7, vWorld.y * 1.7) / 190.0, max(0.0, log2(metres * 128.0 / 190.0))).b;
    alb *= mix(vec3(1.0), vec3(1.22, 1.02, 0.74), tall7 * smoothstep(0.45, 0.70, u7)); alb *= mix(vec3(1.0), vec3(0.30, 0.30, 0.31), tall7 * smoothstep(0.50, 0.64, 0.62 * s7 + 0.38 * t7)); alb = mix(alb, vec3(0.040, 0.052, 0.020), 0.75 * tall7 * smoothstep(0.56, 0.68, 0.5 * u7 + 0.5 * t7) * smoothstep(0.98, 0.70, steep)); }
  // rice under water: small crooked plots between banks one walks on; some are young and green, some are cut, some are sky
  float rice = smoothstep(0.24, 0.36, min(w.z, w.w)) * smoothstep(-24.0, -40.0, shoreM) * (1.0 - smoothstep(0.10, 0.25, steep)); if (rice > 0.01) {
    float turn2 = floor(mid * 5.0) * 0.9; vec2 q2 = mat2(cos(0.5), sin(0.5), -sin(0.5), cos(0.5)) * land + vec2(26.0 * (mid - 0.5), 22.0 * (mid - 0.5) + 3.0 * (fine - 0.5)); q2.x += 13.0 * step(1.0, mod(floor(q2.y / 24.0), 2.0)); vec2 s2 = vec2(41.0, 24.0), c2 = floor(q2 / s2), f2 = (q2 / s2 - c2) * s2; float e2 = min(min(f2.x, s2.x - f2.x), min(f2.y, s2.y - f2.y)), own2 = fract(sin(dot(c2, vec2(127.1, 311.7))) * 43758.5), soft2 = max(0.5, metres);
    vec3 crop = own2 < 0.18 ? vec3(0.040, 0.046, 0.032) : own2 < 0.94 ? mix(vec3(0.048, 0.072, 0.021), vec3(0.092, 0.100, 0.036), fract(own2 * 9.7)) : vec3(0.120, 0.092, 0.052); float wet2 = own2 < 0.18 ? 1.7 : own2 < 0.60 ? 0.6 : 0.0, path2 = 1.0 - smoothstep(1.3 - soft2 * 0.5, 1.3 + soft2, e2); path2 *= min(1.0, 2.6 / (1.0 + metres));
    alb = mix(alb, mix(crop * (0.84 + 0.32 * fine), vec3(0.085, 0.072, 0.036), path2), rice); gloss = mix(gloss, wet2 * (1.0 - path2), rice); N = normalize(mix(N, vec3(0.0, 1.0, 0.0), rice * step(0.1, wet2))); }
  // a field that was burnt to be sown: ash and charcoal, trunks lying as they fell
  float burnt = w.y * (1.0 - smoothstep(0.12, 0.30, steep)) * smoothstep(-24.0, -40.0, shoreM) * smoothstep(0.35, 0.7, w.y); if (burnt > 0.01) {
    float ash = smoothstep(0.42, 0.66, 0.55 * fine + 0.45 * mid + 0.10 * open); vec3 black2 = mix(vec3(0.011, 0.010, 0.009), vec3(0.062, 0.057, 0.052), ash); vec2 q3 = land / 23.0, c3 = floor(q3), f3 = q3 - c3 - 0.5; float o3 = fract(sin(dot(c3, vec2(41.3, 289.1))) * 24634.6), a3 = o3 * 6.2832; vec2 r3a = vec2(cos(a3) * f3.x + sin(a3) * f3.y, cos(a3) * f3.y - sin(a3) * f3.x) * 23.0; float log3 = (1.0 - smoothstep(0.5, 0.7 + metres, abs(r3a.y + 0.3 * sin(r3a.x)))) * step(abs(r3a.x), 8.5) * step(0.45, o3) * min(1.0, 0.9 / (0.3 + metres));
    alb = mix(alb, mix(black2, vec3(0.13, 0.112, 0.092) * step(0.7, o3) + 0.012, log3), burnt); rocky *= 1.0 - burnt; N = normalize(mix(N, vec3(0.0, 1.0, 0.0) + vec3(fine - 0.5, 0.0, mid - 0.5) * 0.3, burnt)); }
` },
  trees: [['art/delta-roof-2.webp', 768], ['art/delta-heads-2.webp', 1024], ['art/delta-crowns.webp', 1024]],      // (tools/bakejungle.py)
  strata: null, sky: SKY, rim: 'land', rimGround: [1, 0, 0.10, 0],
  places: PLACES, tall: TEETH.map(t => [t[0], t[1], t[2] + 40]),
  ways: COURSES.map(c => ({ kind: 'river', line: c.points.map(p => [p[0], p[1]]) })),
  things: function* (kit) { let made = null, air = null; yield* Shape.making(); yield Promise.all([import('./delta-things.js').then(m => { made = m; }), import('./delta-air.js').then(m => { air = m; })]); yield* made.build(kit); yield* air.build(kit); },      // (what stands there: RIVER's; what steams there)
  scatter: [
    { kind: 'crown', per: 12.5, size: [11, 24], reach: 1250, where: (x, z) => { const s = bankAt(x, z); const r = roofAt(x, z); return s > -9 ? 0 : s > -32 && r > 0.03 && !beachAt() && cliffAt() < 0.12 ? 0.95 : cliffAt() > (z < -9000 ? 0.12 : 0.25) ? (z < -9000 ? 0 : (r - 0.60) * 2.7) : r * 1.7; } },
    { kind: 'giant', per: 40, size: [25, 44], reach: 2700, where: (x, z) => { const s = bankAt(x, z); return s > -24 ? 0 : 0.62 * smooth(0.8, 1, roofAt(x, z)) * smooth(60, 700, inAt(x, z)) * (0.55 + 0.45 * smooth(-0.1, 0.3, noise(x / 420, z / 420 + 7))); } },
    { kind: 'palm', colour: [0.025, 0.035, 0.0125], per: 24, size: [6.5, 11], reach: 900, where: (x, z) => { const s = bankAt(x, z), c = inAt(x, z), r = roofAt(x, z); return s > -6 || sandAt() ? 0 : 0.8 * smooth(-60, -14, s) * smooth(-6, -12, s) + (r > 0.04 && r < 0.8 && cliffAt() < 0.2 ? 0.55 : 0) + (c > 10 && c < 160 ? 0.7 : 0); } },
    { kind: 'bank', per: 10.5, size: [15, 26], reach: 1000, where: (x, z) => { const s = bankAt(x, z); return s > 34 || s < -34 || beachAt() || nearFall(x, z) ? 0 : 0.70; } },
  ],
};
// The hall behind the Long Veil (VEIL): a hole in the mountain for whoever asks from inside it, its skin of rock, and nothing that grows round its door in the cliff
AREA.under = under; AREA.hold = hold;
{ const things = AREA.things; AREA.things = function* (kit) { yield* things(kit); let cave = null; yield import('./delta-cave-rock.js').then(m => { cave = m; }); yield* cave.buildCave(kit); }; }
for (const s of AREA.scatter) if (s.kind === 'crown' || s.kind === 'giant') { const where = s.where; s.where = (x, z, h, k) => (atDoor(x, z) ? 0 : where(x, z, h, k)); }
