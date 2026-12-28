// The Cinnabar, the country of act 3 (docs/AREAS.md has its map and the contract for a country). Its shape is desert-shape.js, its things desert-things.js, its storm dust.js.
// Runs in Node: plain numbers. Metres from the country's middle, x to the east, z to the south.
import { over } from './desert-arch-shape.js';
import { SKY } from './desert-sky.js';
import { height, Shape, PLACES, WELLS, PILLARS, FIELD, PATIENCE, JETTIES, ROADS, RAIL, LINE, LONG, ARCH, water, bareness, hollow, hilly, canyonAt, saltOut, duneIn, wayAt, inland, noise, TILT, SALT } from './desert-shape.js';
export { height, Shape, PLACES, WELLS, PILLARS, FIELD, PATIENCE, JETTIES, ROADS, RAIL, ARCH, SALT, canyonAt, wayAt, water };
export const CANYON = { line: LINE, long: LONG };          // line: [x, z, half the width of its floor, metres from the mouth, height of the floor], a point every 60 m

const clamp = (x, a, b) => x < a ? a : x > b ? b : x, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// How much of each of the four grounds lies at a point: sand, rock, gravel, salt. `slope`: metres up for each metre along (0: level)
const c0 = { side: 0, along: 0 };
export function ground(x, z, h, slope, out) {
  let sand = 0, rock = 0, salt = 0;
  const dx = x - 11000, dz = z - 7500;
  if (dx * dx + dz * dz < 4.6e7) { const o = saltOut(x, z) + 90 * noise(x / 170, z / 170); salt = smooth(60, -190, o); if (salt >= 1) { out[0] = out[1] = out[2] = 0; out[3] = 1; return out; } }
  const u = x * 0.927 + z * 0.375, v = z * 0.927 - x * 0.375, patch = noise(u / 2100 + 3, v / 620 + 90) + 0.55 * noise(u / 640, v / 170 + 12) + 0.3 * noise(u / 200, v / 60);      // sheets of sand, drawn out by the wind, thin at every edge
  sand = Math.max(smooth(0.02, 0.95, patch) * 0.62, smooth(0.30, 0.62, water(x, z) + 0.05 * noise(x / 110, z / 110)) * 0.9, smooth(0.8, 4, hollow(x, z)) * 0.8);
  const ex = x - 13500, ez = z + 9500; if (ex * ex + ez * ez < 6.8e7) sand = Math.max(sand, smooth(0.02, 0.35, duneIn(x, z)));
  if (h < 14) sand = Math.max(sand, smooth(9, 2.5, h));    // the beach
  canyonAt(x, z, c0); if (Math.abs(c0.side) < 420 && c0.along > -4000) sand = Math.max(sand, smooth(420, 160, Math.abs(c0.side)) * 0.8);
  const bare = bareness(x, z), hill = hilly(x, z);
  rock = Math.max(smooth(0.62, 1.15, slope + 0.22 * noise(x / 90, z / 90)), bare * smooth(0.3, 0.75, slope), bare * (0.30 + 0.5 * noise(x / 330 + 7, z / 330)));
  const ex2 = ex * ex + ez * ez < 4.6e7 ? duneIn(x, z) : 0; rock *= 1 - smooth(0.1, 0.4, ex2);       // (a dune's steep front is sand)
  if (hill > 0) { sand *= 1 - 0.65 * hill; rock = Math.max(rock, hill * (0.20 + smooth(0.10, 0.45, slope) * 0.42 + 0.45 * noise(x / 260, z / 260) + 0.25 * noise(x / 95, z / 95))); }      // (bare hills: rock shows through everywhere, scree lies between)
  sand *= 1 - smooth(0.22, 0.5, slope) * (1 - ex2);
  rock *= 1 - 0.75 * sand;
  const left = 1 - salt, sum = Math.max(1, sand + rock);
  sand /= sum; rock /= sum; out[0] = sand * left; out[1] = rock * left; out[2] = Math.max(0, 1 - sand - rock) * left; out[3] = salt;
  return out;
}

// ---- what the ground's shader is told beside the four grounds (land-shader.js says what there is to use). The Charter's field: a runway rolled into the salt and drawn with tar, a way to it from every shed
const PARS = /* glsl */`
float tar(float d, float half1) { return clamp((half1 - abs(d)) / max(metres, 0.05) + 0.5, 0.0, 1.0) * min(1.0, 2.0 * half1 / max(metres, 0.05)); }
`;
const f1 = v => v.toFixed(1);
const WORDS = /* glsl */`
  {
    float lake = max(1.0 - how.r - how.g - how.b, 0.0) * inside, damp = smoothstep(0.02, 0.30, lake) * smoothstep(1.0, 0.72, lake);
    // the lake: paler and greyer sheets of it, brown and wet round the edge, where what little water there is comes up
    alb = mix(alb, alb * vec3(0.90, 0.86, 0.80), w.w * smoothstep(0.42, 0.62, big + 0.35 * (mid - 0.5))); alb = mix(alb, vec3(0.185, 0.118, 0.070) * (0.8 + 0.5 * mid), 0.62 * damp); gloss = max(gloss, 0.22 * damp);
    // stones that have lain ten thousand years in the sun go dark; where water has run between them they are pale and red
    float dark1 = smoothstep(0.50, 0.70, mid * 0.45 + big * 0.55 + 0.10 * (fine - 0.5)) * w.z; alb = mix(alb, vec3(dot(alb, vec3(0.4, 0.4, 0.2))) * vec3(0.98, 0.72, 0.56), 0.5 * dark1); alb *= 1.0 - 0.22 * dark1;
    // sand is palest on the backs of the dunes and red in their lee
    alb *= mix(vec3(1.0), back > 0.0 ? vec3(1.10, 1.12, 1.16) : vec3(0.90, 0.84, 0.78), w.x * min(abs(back) * 1.4, 1.0));
    vec2 q1 = land - vec2(${f1(FIELD.x)}, ${f1(FIELD.z)});
    if (abs(q1.x) < 2300.0 && q1.y > -760.0 && q1.y < 120.0) {
      float lines = 0.0, rolled = 0.0, in1 = clamp((2000.0 - abs(q1.x)) / max(metres, 0.05), 0.0, 1.0);
      rolled = clamp((31.0 - abs(q1.y)) / max(metres, 0.05), 0.0, 1.0) * in1; lines = (tar(abs(q1.y) - 29.5, 1.1) + tar(q1.y, 0.55) * step(0.42, fract(q1.x / 70.0))) * in1;
      lines += step(abs(abs(q1.x) - 1962.0), 24.0) * step(abs(q1.y), 26.0) * smoothstep(0.8, 0.2, metres / 3.0) * step(0.5, fract(q1.y / 6.4)) + tar(abs(q1.x) - 1990.0, 1.2) * step(abs(q1.y), 29.0);
      float k1 = clamp(floor((q1.x + 1400.0) / 560.0 + 0.5), 0.0, 5.0), u1 = q1.x + 1400.0 - 560.0 * k1, way1 = clamp((11.0 - abs(u1)) / max(metres, 0.05), 0.0, 1.0) * step(-500.0, q1.y) * step(q1.y, -29.0);
      float along1 = clamp((11.0 - abs(q1.y + 330.0)) / max(metres, 0.05), 0.0, 1.0) * step(abs(q1.x), 1411.0); rolled = max(rolled, max(way1, along1));
      lines += tar(u1, 0.35) * step(-500.0, q1.y) * step(q1.y, -29.0) + tar(q1.y + 330.0, 0.35) * step(abs(q1.x), 1411.0) + tar(abs(u1) - 10.6, 0.3) * way1 * step(11.0, abs(q1.y + 330.0));
      float tyre = smoothstep(16.0, 2.0, abs(abs(q1.y) - 5.0)) * smoothstep(900.0, 1500.0, abs(q1.x)) * in1 * step(abs(q1.y), 30.0);      // (rubber, where they come down)
      alb = mix(alb, vec3(0.40, 0.365, 0.315) * (0.86 + 0.28 * fine), 0.75 * rolled); alb = mix(alb, vec3(0.05, 0.048, 0.046), 0.45 * tyre); alb = mix(alb, vec3(0.028, 0.026, 0.025), 0.9 * min(lines, 1.0));
    }
    // what has been driven over and spilt on: the oil field, the harbour, the town
    vec2 q2 = land - vec2(-3000.0, 12500.0); float r2 = length(q2); if (r2 < 1700.0) { float worn1 = smoothstep(1700.0, 500.0, r2) * smoothstep(0.42, 0.62, mid + 0.25 * (fine - 0.5)); alb = mix(alb, vec3(0.30, 0.175, 0.098), 0.45 * worn1); alb *= 1.0 - 0.45 * smoothstep(0.60, 0.72, textureLod(uNoise, p / 137.0, lodM + 0.9).g) * smoothstep(1500.0, 700.0, r2); }
    q2 = abs(land - vec2(-11500.0, -8960.0)) - vec2(560.0, 17.0); if (q2.x < 60.0 && q2.y < 14.0) { float s1 = smoothstep(8.0, -6.0, max(q2.x * 0.5, q2.y + 9.0 * (fine - 0.5) + 6.0 * (mid - 0.5))); alb = mix(alb, vec3(0.40, 0.235, 0.130) * (0.84 + 0.32 * fine), 0.85 * s1); alb *= 1.0 - 0.30 * s1 * smoothstep(0.55, 0.0, abs(abs(land.y + 8960.0) - 2.6)) * (0.5 + 0.5 * mid); }
    q2 = land - vec2(-11500.0, -9450.0); r2 = length(q2); if (r2 < 620.0) alb = mix(alb, vec3(0.44, 0.265, 0.150) * (0.86 + 0.28 * mid), 0.7 * smoothstep(600.0, 260.0, r2 + 160.0 * (mid - 0.5)));
  }
`;

export const AREA = {
  id: 'desert', name: 'The Cinnabar', size: 40960, cell: 20, range: [-80, 1000],
  height, ground, shape: Shape,                            // (shape.making(): a generator to be carried in steps before the first height is asked for; 1.3 s here. Without it the first height waits for all of it)
  picture: 'art/desert-ground.webp',                       // (tools/bakedesert.py)
  grounds: [
    { name: 'sand', colour: [0.47, 0.225, 0.092], rough: 0.95, picture: 'own', scale: 11, lean: 0.5, strong: 0.55, patchy: 0.8 },
    { name: 'rock', colour: [0.34, 0.115, 0.05], rough: 0.85, picture: 'rock', scale: 26, lean: 1 },
    { name: 'gravel', colour: [0.255, 0.122, 0.062], rough: 0.95, picture: 'own', scale: 85, lean: 0.7, strong: 1.15, patchy: 1.5 },
    { name: 'salt', colour: [0.55, 0.51, 0.445], rough: 0.6, picture: 'own', scale: 34, lean: 0.6, strong: 0.7, patchy: 0.6 },
  ],
  rimGround: [0.25, 0.12, 0.63, 0],
  glsl: { pars: PARS, ground: WORDS },
  // the beds in the walls, over and over: linear colours, about so many metres each; `tilt`: metres they rise for each metre east and south
  strata: { colours: [[0.30, 0.094, 0.040], [0.335, 0.115, 0.050], [0.26, 0.078, 0.036], [0.37, 0.145, 0.066], [0.31, 0.100, 0.043], [0.285, 0.088, 0.041], [0.43, 0.215, 0.115], [0.325, 0.112, 0.050], [0.235, 0.074, 0.040], [0.345, 0.125, 0.056], [0.30, 0.092, 0.042]], thick: 13, tilt: [-TILT[0], -TILT[1]] },
  sea: { deep: [0.006, 0.055, 0.075], shallow: [0.10, 0.30, 0.27], foam: 0.7 }, rim: 'land',
  air: { haze: [0.72, 0.56, 0.41], thick: 1.35, low: 420 }, skies: ['noon', 'dusk', 'dawn', 'night', 'overcast'], sky: SKY, weather: 'dust',
  // (what stands about is built with three.js, and this file runs in threads of its own too: so it is fetched when it is wanted)
  things: function* (kit) { let made = null; yield import('./desert-things.js').then(m => { made = m; }); yield* made.build(kit); },
  places: PLACES, over,
  // the lines that cross it, for the charts and the briefing's table
  ways: [{ kind: 'road', line: [[-11000, -9800], ...ROADS[0].pts.slice().reverse(), ...ROADS[3].pts.slice(1)] }, { kind: 'pipe', line: ROADS[2].pts }, { kind: 'rail', line: RAIL }],
  scatter: [
    { kind: 'bush', per: 26, size: [0.7, 1.9], where: (x, z, h, slope) => slope > 0.35 || h < 3 || saltOut(x, z) < 60 || duneIn(x, z) > 0.3 ? 0 : 0.12 + 0.8 * smooth(0.22, 0.5, water(x, z)) },
    { kind: 'stone', per: 30, size: [0.4, 3.2], where: (x, z, h, slope) => saltOut(x, z) < 0 || duneIn(x, z) > 0.3 || h < 1 ? 0 : 0.1 + 0.7 * smooth(0.12, 0.4, slope) * smooth(0.95, 0.5, slope) + 0.3 * bareness(x, z) },
  ],
};
