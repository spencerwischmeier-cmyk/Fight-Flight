// The Thousand Mouths, the country of act 4: a first rough form to see the great land's rivers, forests, falls and mist on (LAND, round 34). Its shape is delta-shape.js, its things delta-things.js. ?area=delta shows it; no page of the game
// leads there yet (areas.js: `ready` false). docs/AREAS.md has its map. Runs in Node: plain numbers. Metres from the country's middle, x to the east, z to the south.
import { height, ground, water, mist, Shape, PLACES, COURSES, TEETH, roofAt, bankAt, inAt, beachAt, cliffAt, sandAt, nearFall } from './delta-shape.js';
import { noise } from './desert-shape.js';
import { SKY } from './delta-sky.js';
import { BANK_GLSL, BANK_PARS, CLIFF_GLSL, MIRROR_GLSL, ROAD_GLSL, LEAF_GLSL, WATER_GLSL, WATER_PARS, roofWords } from './delta-roof.js';
import { under, hold, atDoor } from './delta-cave.js';          // (the hall behind the Long Veil)
export { COURSES };
const LEAF = [0.038, 0.055, 0.0205];      // (the green all its trees are measured from)
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export const AREA = {
  id: 'delta', name: 'The Thousand Mouths', size: 40960, cell: 20, range: [-80, 1000],
  height, ground, shape: Shape,
  waves: true, water, river: { colour: [0.071, 0.058, 0.040], foam: [0.50, 0.46, 0.38], trees: 38, coast: 10, lip: 302, reach: 2.1,      // (reach: how many squares from a bank its corners are drawn to it. With one and a half a corner now and then stayed behind out in the river, and the foot of the wall was a row of scallops)
    // (the Black Water and what feeds it is clear and dark as tea; where it comes into the Amber the two run side by side for a mile)
    dark: [0.016, 0.0115, 0.0060], darkAt: 'smoothstep(180.0, -180.0, land.x + 5200.0 - (land.y + 8800.0) * 0.175 + 700.0 * (mid - 0.5) + 260.0 * r2.x) * smoothstep(3400.0, 1500.0, land.y + 500.0 * (mid - 0.5)) * smoothstep(-9300.0, -8800.0, land.y + 30000.0 * step(land.x, -9500.0))' },
  silt: [0.115, 0.084, 0.048],      // (the sea off the mouths is as brown as they are: its shallows; the open water of it is `water` in delta-sky.js)
  mist, even: 0.45, mistHigh: 50, mistThick: 0.0060, mistBy: { dawn: 1.05, dusk: 0.55, noon: 0.12, overcast: 0.40, mist: 0.8, rain: 0.8, storm: 0.5, deluge: 0.6, night: 0.7, moonless: 0.5, rainbow: 0.75, front: 0.4 },
  grounds: [
    { name: 'forest', colour: LEAF, picture: 'crowns', scale: 240, words: roofWords(0, LEAF, 240), banked: true },      // (delta-roof.js)
    { name: 'rock', colour: [0.190, 0.168, 0.134], picture: 'rock', scale: 26 },
    { name: 'grass', colour: [0.060, 0.066, 0.027], picture: 'grass', scale: 12, strong: 1, patchy: 1.4 },
    { name: 'mud', colour: [0.152, 0.120, 0.080], picture: 'pebbles', scale: 9, strong: 0.45, patchy: 1.2 },
  ],
  glsl: { pars: LEAF_GLSL + WATER_PARS + BANK_PARS.replaceAll('UGRID', '2048.0'), relief: BANK_GLSL.replaceAll('UGRID', '2048.0'), mirror: MIRROR_GLSL, road: ROAD_GLSL, ground: `${WATER_GLSL}
  // banks: mud by the water, pale sand on the back of a beach, drawn in low ripples; and what the last flood left, in lines along the shore
  { float bank1 = w.w * smoothstep(-130.0, -60.0, shoreM) * (1.0 - river); if (bank1 > 0.02) { float dry = smoothstep(-6.0, -34.0, shoreM + 16.0 * (mid - 0.5) + 8.0 * (fine - 0.5)); vec3 sand1 = mix(vec3(0.160, 0.136, 0.101) * (0.70 + 0.44 * fine + 0.26 * mid), vec3(0.046, 0.056, 0.023) * (0.6 + 0.8 * fine), smoothstep(0.44, 0.56, 0.50 * mid + 0.50 * fine + 0.12 * smoothstep(-20.0, -70.0, shoreM))),      /* (scrub and creepers come down over it) */ mud1 = vec3(0.112, 0.076, 0.045) * (0.8 + 0.4 * fine);
      float left9 = 1.0 - smoothstep(0.0, 1.6 + metres, abs(fract((shoreM + 11.0 * (mid - 0.5)) / 13.0) - 0.5) * 13.0); vec3 lie = mix(mud1, sand1, dry) * (1.0 - 0.30 * left9 * min(1.0, 1.6 / (1.6 + metres))); { float black1 = blackOf(land); if (black1 > 0.0) { lie = mix(lie, mix(vec3(0.040, 0.031, 0.021), mix(vec3(0.034, 0.042, 0.018), vec3(0.074, 0.066, 0.036), smoothstep(0.40, 0.62, fine)), smoothstep(-5.0, -16.0, shoreM + 14.0 * (mid - 0.5))) * (0.7 + 0.6 * fine), 0.90 * black1); } }      /* (dark water has dark banks, and narrow ones) */ float slope1 = smoothstep(0.15, 0.24, 1.0 - flat1.y); lie = mix(lie * (1.0 - 0.66 * night9), vec3(0.034, 0.047, 0.018) * (0.55 + 0.9 * fine), slope1);      /* (where a corner of the bank stands up it is overgrown: a cone of bare sand by the river is a tent) */ { float camp1 = 1.0 - smoothstep(210.0, 290.0, length((land - vec2(500.0, -900.0)) * vec2(1.0, 1.2))); if (camp1 > 0.0) lie = mix(lie, mix(vec3(0.064, 0.050, 0.035), vec3(0.098, 0.078, 0.054), smoothstep(0.38, 0.62, 0.6 * fine + 0.4 * mid)) * (1.0 - 0.45 * night9), camp1 * 0.85); }      /* (the camp's yard: earth that hundreds walk on) */ lie *= clamp(1.0 + 0.55 * tone.w, 0.7, 1.3); alb = mix(alb, lie, bank1 * 0.92); bank1 *= 1.0 - slope1; gloss = max(gloss, bank1 * (1.0 - dry) * 0.5); } }
${CLIFF_GLSL}  // meadows: reeds, short grass and bare earth in turn, bushes, and the paths that people and buffaloes have trodden. Flat green before that, as a table is
  float lawn1 = smoothstep(0.10, 0.5, w.z) * (1.0 - smoothstep(0.24, 0.36, w.w)) * (1.0 - river) * (1.0 - smoothstep(0.12, 0.30, steep)); if (lawn1 > 0.01) {
    float a1 = textureLod(uNoise, p / 103.0 + 0.2, max(0.0, log2(metres * 128.0 / 103.0))).r, b1 = textureLod(uNoise, p / 27.0, max(0.0, log2(metres * 128.0 / 27.0))).g, c1 = 0.45 * a1 + 0.35 * b1 + 0.20 * mid; vec3 green1 = mix(vec3(0.034, 0.045, 0.018), vec3(0.072, 0.074, 0.032), smoothstep(0.42, 0.58, c1)); green1 = mix(green1, vec3(0.094, 0.073, 0.044), 0.8 * smoothstep(0.55, 0.63, 0.55 * b1 + 0.45 * a1)); green1 = mix(green1, vec3(0.020, 0.030, 0.012), smoothstep(0.60, 0.66, b1 + 0.3 * (0.5 - a1)));
    float way1 = abs(textureLod(uNoise, p / 310.0 + 0.6, 0.0).g - 0.5 + 0.04 * (b1 - 0.5)); green1 = mix(green1, vec3(0.120, 0.094, 0.060), (1.0 - smoothstep(0.004, 0.010 + 0.0016 * metres, way1)) * min(1.0, 2.2 / (0.8 + metres))); alb = mix(alb, green1 * (0.70 + 0.60 * fine) * clamp(1.0 + 1.9 * tone.z, 0.45, 1.65) * (1.0 - 0.35 * night9), lawn1); }      // (and near by the photograph of grass)
  // rice under water: small crooked plots between banks one walks on; some are young and green, some are cut, some are sky
  float rice = smoothstep(0.24, 0.36, min(w.z, w.w)) * smoothstep(-24.0, -40.0, shoreM) * (1.0 - smoothstep(0.10, 0.25, steep)); if (rice > 0.01) {
    float turn2 = floor(mid * 5.0) * 0.9; vec2 q2 = mat2(cos(0.5), sin(0.5), -sin(0.5), cos(0.5)) * land + vec2(70.0 * (mid - 0.5), 120.0 * (mid - 0.5) + 150.0 * (vVeil.z - 0.5) + 3.0 * (fine - 0.5)); q2.x += 57.0 * fract(sin(floor(q2.y / 31.0) * 12.9898) * 437.585); vec2 s2 = vec2(57.0, 31.0), c2 = floor(q2 / s2), f2 = (q2 / s2 - c2) * s2; float e2 = min(min(f2.x, s2.x - f2.x), min(f2.y, s2.y - f2.y)), own2 = fract(sin(dot(c2, vec2(127.1, 311.7))) * 43758.5), soft2 = max(0.5, metres);
    vec3 crop = own2 < 0.38 ? vec3(0.030, 0.029, 0.018) : own2 < 0.88 ? mix(vec3(0.036, 0.062, 0.018), vec3(0.080, 0.090, 0.032), fract(own2 * 9.7)) : vec3(0.088, 0.074, 0.044); float wet2 = own2 < 0.38 ? 1.0 : own2 < 0.62 ? 0.35 : 0.0, path2 = 1.0 - smoothstep(1.3 - soft2 * 0.5, 1.3 + soft2, e2); path2 *= min(1.0, 2.6 / (1.0 + metres));
    alb = mix(alb, mix(crop * (0.72 + 0.56 * fine) * vec3(1.0, 0.90, 0.95), vec3(0.085, 0.072, 0.036), path2) * (1.0 - 0.45 * night9), rice); pond9 = max(pond9, rice * wet2 * (1.0 - path2) * (0.75 + 0.5 * fine)); gloss = mix(gloss, 0.0, rice); N = normalize(mix(N, vec3(0.0, 1.0, 0.0), rice * step(0.1, wet2))); }
  // a field that was burnt to be sown: ash and charcoal, trunks lying as they fell
  float burnt = w.y * (1.0 - smoothstep(0.12, 0.30, steep)) * smoothstep(-24.0, -40.0, shoreM) * smoothstep(0.35, 0.7, w.y); if (burnt > 0.01) {
    float ash = smoothstep(0.42, 0.66, 0.55 * fine + 0.45 * mid + 0.10 * open); vec3 black2 = mix(vec3(0.011, 0.010, 0.009), vec3(0.062, 0.057, 0.052), ash); vec2 q3 = land / 23.0, c3 = floor(q3), f3 = q3 - c3 - 0.5; float o3 = fract(sin(dot(c3, vec2(41.3, 289.1))) * 24634.6), a3 = o3 * 6.2832; vec2 r3a = vec2(cos(a3) * f3.x + sin(a3) * f3.y, cos(a3) * f3.y - sin(a3) * f3.x) * 23.0; float log3 = (1.0 - smoothstep(0.5, 0.7 + metres, abs(r3a.y + 0.3 * sin(r3a.x)))) * step(abs(r3a.x), 8.5) * step(0.45, o3) * min(1.0, 0.9 / (0.3 + metres));
    alb = mix(alb, mix(black2, vec3(0.13, 0.112, 0.092) * step(0.7, o3) + 0.012, log3), burnt); rocky *= 1.0 - burnt; N = normalize(mix(N, vec3(0.0, 1.0, 0.0) + vec3(fine - 0.5, 0.0, mid - 0.5) * 0.3, burnt)); }
`, light: `
  // (a flooded field and the pools of a bog hold the sky, and the sun once it is low before him)
  if (pond9 > 0.01) { vec3 r2 = reflect(rd, vec3(0.0, 1.0, 0.0)); r2 = normalize(vec3(r2.x, abs(r2.y) + 0.01, r2.z)); float g2 = 1.0 - r2.y, f2 = clamp(pond9, 0.0, 1.0) * (0.10 + 0.72 * g2 * g2 * g2); col = mix(col, mix(skyAt(r2), vec3(dot(skyAt(r2), vec3(0.3, 0.5, 0.2))), 0.35) * (0.75 + 0.25 * vCloud) + sunE * sun * (1.6 * pow(max(dot(r2, uSunDir), 0.0), 900.0)), f2 * (1.0 - 0.6 * night9)); }
` },
  trees: [['art/delta-roof-2.webp', 768], ['art/delta-heads-2.webp', 896], ['art/delta-crowns.webp', 768]],      // (tools/bakejungle.py)
  strata: null, sky: SKY, rim: 'land', rimGround: [1, 0, 0.10, 0],
  places: PLACES, tall: TEETH.map(t => [t[0], t[1], t[2] + 40]),
  ways: COURSES.map(c => ({ kind: 'river', line: c.points.map(p => [p[0], p[1]]) })),
  things: function* (kit) { let made = null, air = null; yield* Shape.making(); yield Promise.all([import('./delta-things.js').then(m => { made = m; }), import('./delta-air.js').then(m => { air = m; })]); yield* made.build(kit); yield* air.build(kit); },      // (what stands there: RIVER's; what steams there)
  scatter: [
    { kind: 'crown', per: 12.5, size: [11, 24], reach: 1250, where: (x, z) => { const s = bankAt(x, z); const r = roofAt(x, z); return s > -9 ? 0 : s > -32 && r > 0.03 && (r > 0.35 || !beachAt()) && cliffAt() < 0.12 ? 0.95 : cliffAt() > (z < -9000 ? 0.12 : 0.25) ? (z < -9000 ? 0 : (r - 0.60) * 2.7) : r > 0.10 ? Math.max(0.85, r * 1.7) : r * 1.7; } },
    { kind: 'giant', per: 40, size: [25, 44], reach: 2700, where: (x, z) => { const s = bankAt(x, z); return s > -24 ? 0 : 0.62 * smooth(0.8, 1, roofAt(x, z)) * smooth(60, 700, inAt(x, z)) * (0.55 + 0.45 * smooth(-0.1, 0.3, noise(x / 420, z / 420 + 7))); } },
    { kind: 'palm', colour: [0.017, 0.025, 0.0095], per: 24, size: [6.5, 11], reach: 900, where: (x, z) => { const s = bankAt(x, z), c = inAt(x, z), r = roofAt(x, z); return s > -6 || sandAt() ? 0 : 0.8 * smooth(-60, -14, s) * smooth(-6, -12, s) + (r > 0.04 && r < 0.8 && cliffAt() < 0.2 && !(beachAt() && s > -140) ? 0.55 : 0) + (c > 10 && c < 160 ? 0.7 : 0); } },
    { kind: 'bank', per: 10.5, size: [15, 26], reach: 1000, where: (x, z) => { const s = bankAt(x, z); return s > 34 || s < -34 || beachAt() || nearFall(x, z) ? 0 : 0.70; } },
  ],
};
// The hall behind the Long Veil (VEIL): a hole in the mountain for whoever asks from inside it, its skin of rock, and nothing that grows round its door in the cliff
AREA.under = under; AREA.hold = hold;
{ const things = AREA.things; AREA.things = function* (kit) { yield* things(kit); let cave = null; yield import('./delta-cave-rock.js').then(m => { cave = m; }); yield* cave.buildCave(kit); }; }
for (const s of AREA.scatter) if (s.kind === 'crown' || s.kind === 'giant') { const where = s.where; s.where = (x, z, h, k) => (atDoor(x, z) ? 0 : where(x, z, h, k)); }
