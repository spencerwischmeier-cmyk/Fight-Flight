// What lies on Smokeholm (LAND, round 43): ash, rough lava, bare rock and smooth lava, cinders; and the country's own words in the land's shader: fields of lava one over the other, each as grey as it is old, rust and sulfur where it steamed,
// black sand that is wet at the sea, moss in old hollows; the grass of Lamb Holm and the pools of the Basins. How old a place is comes as `lies.g` (AREA.tells). Plain numbers: runs in Node and in the threads that make the country.
import { lies, SMOKE, HEARTH } from './fire-shape.js';
import { LAVA_PARS, LAVA_GROUND, LAVA_LIGHT } from './fire-lava.js';
import { trod } from './fire-things-plan.js';
import { noise } from './desert-shape.js';
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const f = v => Number(v).toFixed(1), inLamb = (x, z) => x < -9400 && x > -15700 && z > 8900 && z < 14200;

// how much of each of its four grounds: ash and sand, rough lava, rock (sheer) and smooth lava (level), cinders. On Lamb Holm: earth, grass, rock, heather; on the Basins: sinter, wet sinter, rock, gravel
export function ground(x, z, h, slope, out) {
  const v = lies(x, z), t = v >> 4, old = (v & 15) / 15, wall = t === 0 || t === 3 ? smooth(0.80, 1.25, slope) : smooth(0.62, 0.98, slope); out[0] = out[1] = out[2] = out[3] = 0;
  if (t === 0) { out[0] = 1; }          // (what of it is bare rock, on its ribs and where it is steep, is the shader's to say, softly: two grounds would meet there in crumbs)
  else if (t === 1) { const drift = old * 0.95 * smooth(0.22, 0.04, slope) * smooth(-0.05, 0.22, noise(x / 230, z / 230) + 0.55 * noise(x / 95, z / 95) + 0.35 * (old - 0.6)); out[0] = drift; out[1] = 1 - drift; }
  else if (t === 2) { out[2] = 0.75; out[1] = 0.10; out[0] = 0.15 + 0.5 * old * smooth(-0.1, 0.3, noise(x / 140, z / 140)); }
  else if (t === 3) { out[3] = 1; }
  else if (t === 4) { out[0] = 1; }
  else if (t === 5) { const heath = smooth(120, 260, h) * smooth(-0.2, 0.25, noise(x / 380, z / 380)); out[1] = 1 - heath; out[3] = heath; out[0] = 0.5 * smooth(0.34, 0.6, slope); }
  else { const wet = smooth(0.05, 0.3, noise(x / 260, z / 260)); out[0] = 1 - wet; out[1] = wet; }
  { const k = trod(x, z); if (k > 0) { for (let i = 0; i < 4; i++) out[i] *= 1 - 0.8 * k; out[3] += 0.8 * k; } }
  if (wall > 0) { for (let i = 0; i < 4; i++) out[i] *= 1 - wall; out[2] += wall; }
}
export const tells = (x, z) => (lies(x, z) & 15) / 15;

const PARS = LAVA_PARS + /* glsl */`
uniform sampler2D uRills;
float heap9(vec2 at, float size) { return textureGrad(uOwn, at / size, goX / size, goY / size).g - 0.5; }
float moss9(vec2 at, float size) { return textureGrad(uRills, at / size, goX / size, goY / size).a; }
`;
// ---- the words. `old`: 0 lava of this year, 1 of a thousand years ago
const pools = [[-14880, -11640, 235], [-14210, -12330, 175], [-13890, -11480, 90], [-14900, -12690, 125], [-15290, -12230, 60], [-14330, -11010, 110], [-13560, -12050, 55], [-14590, -12080, 45], [-15230, -11130, 50], [-13800, -12800, 75], [-14470, -11980, 38], [-14060, -11790, 34]];
const WORDS = /* glsl */`
  float old9 = lies.g, lev9 = 1.0 - smoothstep(0.10, 0.34, steep), night9 = smoothstep(6.5, 10.0, uAmbK); bool lamb9 = land.x < -9400.0 && land.x > -15700.0 && land.y > 8900.0 && land.y < 14200.0, basin9 = land.x < -12600.0 && land.y < -10000.0;
  float t1 = heap9(TURN2 * p, 733.0) * 0.8, t2 = heap9(p + 71.0, 191.0), t3 = metres < 0.5 ? heap9(TURN2 * p + 13.0, 11.0) * smoothstep(0.5, 0.15, metres) : 0.0, moss1 = moss9(p, 530.0), moss2 = moss9(TURN2 * p, 121.0);
  if (!lamb9 && !basin9) {
    float beach9 = w.x * smoothstep(9.0, 5.0, h) * smoothstep(-2700.0, -3400.0, land.x) * step(0.0, land.y), lava1 = w.y, cind9 = w.w, ash9 = w.x * (1.0 - beach9), rope9 = w.z * lev9;
    // smooth lava: skins and ropes, dark with a silver sheen when it is young
    if (rope9 > 0.01) { float r1 = textureGrad(uOwn, p / 27.0, goX / 27.0, goY / 27.0).b - 0.5, r2 = textureGrad(uOwn, TURN2 * p / 118.0, TURN2 * goX / 118.0, TURN2 * goY / 118.0).b - 0.5; vec3 skin9 = mix(vec3(0.0125, 0.0130, 0.0150), vec3(0.027, 0.0255, 0.0245), old9) * clamp(1.0 + 1.9 * r1 + 1.9 * r2, 0.3, 2.0); alb = mix(alb, skin9, rope9); N = normalize(mix(N, normalize(Ng + vec3(r2, 0.0, r1) * 0.35), rope9)); gloss = max(gloss, 0.09 * rope9 * (1.0 - old9)); rocky *= 1.0 - rope9; }
    // each field is as grey as it is old: black, then brown with rust, then grey with lichen; ash lies in what is hollow
    vec3 age9 = mix(mix(vec3(0.0085, 0.0084, 0.0092), vec3(0.0172, 0.0157, 0.0149), smoothstep(0.0, 0.42, old9)), vec3(0.0345, 0.0328, 0.0306), smoothstep(0.38, 1.0, old9)); float rough9 = 1.0 + 2.1 * tone.y + 1.1 * t1 + 1.5 * t2 + 1.4 * t3;
    if (lava1 > 0.01) { vec3 a1 = age9 * clamp(rough9, 0.25, 2.3) * clamp(1.0 + 0.55 * back, 0.5, 1.6) * (1.0 - 0.45 * smoothstep(0.015, 0.09, steep));      /* (the fronts and sides of the old tongues are heaps of black rubble) */ a1 = mix(a1, vec3(0.0300, 0.0205, 0.0165) * clamp(rough9, 0.4, 1.7), 0.50 * smoothstep(0.62, 0.90, moss1 + 0.35 * (moss2 - 0.5)) * smoothstep(0.1, 0.4, old9)); a1 = mix(a1, vec3(0.040, 0.039, 0.036) * clamp(rough9, 0.5, 1.6), 0.40 * smoothstep(0.52, 0.82, moss2) * smoothstep(0.55, 0.9, old9)); { float dust8 = smoothstep(330.0, 620.0, vWorld.y) * smoothstep(0.30, 0.62, 0.5 * moss1 + 0.3 * moss2 + 0.2 * mid + 0.35 * t2); a1 = mix(a1, vec3(0.0205, 0.0192, 0.0182) * clamp(rough9, 0.5, 1.6), 0.80 * dust8); }      /* (high up what fell since lies over the young flows too: no black stripes down the whole mountain) */ alb = mix(alb, a1, lava1); }
    // (cinders: red on the sides of a cone, dark where they run out at its foot: no edge like spilled paint) ash: a warm dark grey, a shade paler where the fine of it lies (on ledges, higher up), a shade darker on the ribs: never stripes down every groove; red where the vents were
    if (ash9 > 0.01) { float high9 = smoothstep(700.0, 1500.0, vWorld.y); vec3 fine8 = mix(vec3(0.0232, 0.0217, 0.0203), vec3(0.0325, 0.0304, 0.0281), high9), a2 = mix(fine8, mix(vec3(0.0160, 0.0151, 0.0146), vec3(0.0222, 0.0209, 0.0199), high9), smoothstep(-0.62, 0.62, 0.55 * back + 0.9 * t2 + 0.9 * (moss1 - 0.5) + 0.3 * (mid - 0.5))); a2 = mix(a2, fine8 * 1.12, 0.45 * lev9); a2 *= clamp(1.0 + 0.8 * tone.x + 0.5 * t1 + 0.75 * t2 + 0.6 * t3, 0.45, 1.8) * (0.80 + 0.40 * moss1); { vec2 lip9 = land - vec2(-3800.0, -7600.0); a2 = mix(a2, vec3(0.054, 0.0300, 0.0225) * clamp(1.0 + t2 + tone.x, 0.5, 1.6), 0.6 * smoothstep(0.50, 0.75, moss1) * smoothstep(700.0, 420.0, length(lip9))); } { float bare9 = smoothstep(0.045, 0.21, steep + 0.05 * (mid - 0.5)) * smoothstep(-0.75, 0.55, 0.6 * back + 0.5 * (big - 0.5) + 0.5 * t2); a2 = mix(a2, vec3(0.0165, 0.0155, 0.0150) * clamp(1.0 + 1.3 * t2 + 0.9 * t1 + 1.0 * t3 + 0.6 * (fine - 0.5), 0.35, 1.9), 0.58 * bare9); } alb = mix(alb, a2, ash9); }
    if (cind9 > 0.01) { float red9 = smoothstep(0.012, 0.115, steep + 0.05 * (mid - 0.5) + 0.03 * (moss2 - 0.5)) * (1.0 - 0.75 * smoothstep(0.34, 0.66, 0.45 * mid + 0.35 * big + 0.20 * moss1 + 0.20 * back)); vec3 a3 = mix(vec3(0.0195, 0.0160, 0.0152), vec3(0.0370, 0.0172, 0.0132), red9) * clamp(1.0 + 1.5 * tone.w + 0.55 * (fine - 0.5) + 0.8 * t3, 0.45, 1.8); alb = mix(alb, a3, cind9); }
    // sheer rock: beds of old flows, black, a red baked line under each, pale crusts where it still breathes
    if (rocky > 0.05) { alb = mix(alb, alb * (0.85 + 1.1 * t2), rocky);
      // the Staves, the Stokers and the pillar of the Eyelet: basalt that stood still as it cooled: six-sided columns, side by side, each broken off at heights of its own
      if (land.y > 2500.0 && land.x > -8300.0 && land.x < -1400.0 && metres < 3.2) { float turn5 = floor(atan(Ng.z, Ng.x) * 1.2732395 + 0.5); vec2 run5 = vec2(-sin(turn5 * 0.7853982), cos(turn5 * 0.7853982)); float c5 = dot(p, run5) / 3.3 + 0.5 * (mid - 0.5), i5 = floor(c5), f5 = c5 - i5, o5 = fract(sin(i5 * 127.1 + turn5 * 311.7) * 43758.5), k5 = smoothstep(3.2, 1.0, metres) * smoothstep(0.25, 0.55, steep), px5 = metres / 3.3, joint5 = smoothstep(0.10 + px5, 0.02, min(f5, 1.0 - f5)), up5 = vWorld.y / (5.0 + 11.0 * fract(o5 * 7.3)) + o5 * 57.0, part5 = fract(sin((floor(up5) + i5 * 17.0) * 78.233) * 43758.5), ring5 = smoothstep(0.06 + metres / 9.0, 0.01, abs(fract(up5) - 0.5)) * 0.35;
        float side5 = f5 < 0.33 ? 0.80 : f5 < 0.67 ? 1.12 : 0.94; alb = mix(alb, vec3(0.031, 0.0288, 0.0280) * side5 * (0.55 + 0.50 * o5 + 0.45 * part5) * (1.0 - 0.60 * joint5) * (1.0 - 0.6 * ring5 * (1.0 - joint5)) * (0.8 + 0.5 * fine), k5 * rocky); N = normalize(mix(N, normalize(Ng + vec3(run5.x, 0.0, run5.y) * (f5 - 0.5) * 0.9), k5 * rocky * 0.8)); } }
    // moss of a hard green, in old hollows that no ash falls on: low in the south and the west
    { float g9 = smoothstep(0.74, 0.92, 0.62 * moss1 + 0.38 * moss2 - 0.22 * back) * smoothstep(0.70, 0.95, old9) * smoothstep(300.0, 120.0, h) * smoothstep(-6500.0, -3500.0, land.y + 1500.0 * (mid - 0.5)) * (lava1 + 0.6 * rope9) * lev9; if (g9 > 0.01) alb = mix(alb, mix(vec3(0.015, 0.022, 0.0075), vec3(0.036, 0.047, 0.0125), clamp(moss2 + 1.5 * tone.y, 0.0, 1.0)) * (1.0 + 0.8 * t2), 0.80 * g9); }
    // sulfur: yellow and white about the mouths of the mountain and along the Seam
    { vec2 s8 = land - vec2(${f(SMOKE.x)}, ${f(SMOKE.z)}); float r8 = length(s8), y9 = 0.0; if (r8 < 600.0) { float th8 = atan(s8.y, s8.x) * 14.0, run8 = 0.6 * textureLod(uNoise, vec2(th8 / 3.0, r8 / 900.0), 0.0).r + 0.4 * textureLod(uNoise, vec2(th8 / 0.9, r8 / 420.0), 1.0).g; y9 = smoothstep(560.0, 400.0, r8) * smoothstep(225.0, 330.0, r8) * smoothstep(0.55, 0.70, run8 + 0.10 * (fine - 0.5)) * 0.75; } vec2 h8 = land - vec2(${f(HEARTH.x)}, ${f(HEARTH.z)}); float r7 = length(h8); y9 = max(y9, 0.12 * smoothstep(1330.0, 1420.0, r7) * smoothstep(1720.0, 1600.0, r7) * smoothstep(0.50, 0.70, mid));
      if (y9 > 0.01) alb = mix(alb, mix(vec3(0.150, 0.118, 0.034), vec3(0.200, 0.192, 0.160), smoothstep(0.42, 0.75, moss1)) * clamp(0.85 + 0.9 * t2 + 0.6 * tone.w, 0.3, 1.3), 0.72 * y9); }
    // the beach: dry and dark grey at its back, black and shining where the last wave was, lines of what it left
    if (beach9 > 0.01) { float up9b = h + 0.9 * (mid - 0.5) + 0.5 * (fine - 0.5), wet9 = smoothstep(2.3, 0.9, up9b), left9 = 1.0 - smoothstep(0.0, 0.10 + 0.02 * metres, abs(fract(up9b * 0.9 + 0.25 * (mid - 0.5)) - 0.5) - 0.02); vec3 s1 = mix(vec3(0.0225, 0.0218, 0.0215), vec3(0.0075, 0.0075, 0.0088), wet9) * clamp(1.0 + 0.7 * tone.x + 0.5 * t2 * (1.0 - wet9), 0.6, 1.5); s1 = mix(s1, vec3(0.055, 0.052, 0.046), 0.28 * left9 * (1.0 - wet9) * smoothstep(0.45, 0.6, fine)); alb = mix(alb, s1, beach9); gloss = max(gloss, beach9 * wet9 * 1.0); N = normalize(mix(N, vec3(0.0, 1.0, 0.0) + vec3(fine - 0.5, 0.0, mid - 0.5) * 0.05, beach9 * wet9)); }
  } else if (lamb9) {
    // Lamb Holm: grass cropped by sheep, dry stone walls about the home fields, their tracks along the slope, heather higher up, bare earth where they lie
    float g1 = metres < 1.6 ? photo1(uSoil, 1, p / 9.0, goX / 9.0, goY / 9.0) * smoothstep(1.6, 0.4, metres) : 0.0, m1 = 0.45 * mid + 0.30 * moss1 + 0.25 * big, g2 = metres < 6.0 ? (textureLod(uNoise, p / 23.0, max(0.0, log2(metres * 128.0 / 23.0))).g - 0.5) : 0.0; vec3 grass9 = mix(vec3(0.029, 0.046, 0.0135), vec3(0.055, 0.070, 0.0205), smoothstep(0.34, 0.66, m1)); grass9 = mix(grass9, vec3(0.076, 0.074, 0.032), 0.45 * smoothstep(0.50, 0.76, 0.6 * mid + 0.4 * moss2 + 0.25 * back)); grass9 = mix(grass9, vec3(0.022, 0.033, 0.012), 0.6 * smoothstep(0.0, -0.35, back)) * clamp(1.0 + 1.5 * g1 + 0.7 * g2 + 0.35 * (fine - 0.5), 0.45, 1.7);
    float track9 = abs(fract((vWorld.y + 5.0 * (mid - 0.5)) / 7.0) - 0.5) * 7.0, on9 = smoothstep(0.12, 0.30, steep * 4.0) * (1.0 - smoothstep(0.35, 0.6, steep * 1.6)); grass9 = mix(grass9, vec3(0.085, 0.066, 0.040), 0.42 * on9 * (1.0 - smoothstep(0.25, 0.7 + 1.2 * metres * steep, track9)) * min(1.0, 1.2 / (0.6 + metres)));
    { float near8 = smoothstep(1500.0, 900.0, length((land - vec2(-12150.0, 12350.0)) * vec2(1.0, 1.25))) * (1.0 - smoothstep(0.12, 0.25, steep)); if (near8 > 0.0) { vec2 q8 = mat2(0.95, 0.30, -0.30, 0.95) * land + vec2(60.0 * (mid - 0.5), 50.0 * (big - 0.5) + 40.0 * (mid - 0.5)); q8.x += 83.0 * fract(sin(floor(q8.y / 116.0) * 12.9898) * 437.585); vec2 s8 = vec2(164.0, 116.0), c8 = floor(q8 / s8), f8 = (q8 / s8 - c8) * s8; float e8 = min(min(f8.x, s8.x - f8.x), min(f8.y, s8.y - f8.y)), own8 = fract(sin(dot(c8, vec2(127.1, 311.7))) * 43758.5); grass9 = mix(grass9, grass9 * mix(vec3(0.80, 0.92, 0.70), vec3(1.42, 1.22, 0.92), own8), 0.75 * near8); grass9 = mix(grass9, vec3(0.090, 0.086, 0.078), near8 * (1.0 - smoothstep(0.7, 1.3 + 0.8 * metres, e8)) * min(1.0, 1.6 / (0.7 + metres))); } }
    vec3 heath9 = mix(vec3(0.036, 0.033, 0.018), vec3(0.058, 0.038, 0.032), smoothstep(0.36, 0.64, 0.6 * mid + 0.4 * fine)) * clamp(0.72 + 0.35 * fine + 0.25 * g2 + 0.7 * tone.w, 0.5, 1.5); vec3 earth9 = vec3(0.066, 0.049, 0.034) * (0.7 + 0.6 * fine); alb = mix(alb, (grass9 * w.y + heath9 * w.w + earth9 * w.x) / max(w.x + w.y + w.w, 0.01), 1.0 - w.z * (1.0 - lev9)); rocky *= 1.0 - lev9; if (rocky > 0.05) alb = mix(alb, mix(alb, vec3(0.045, 0.056, 0.020), smoothstep(0.52, 0.70, fine + 0.3 * (moss2 - 0.5))), rocky * 0.8);
    alb = mix(alb, vec3(0.045, 0.040, 0.036) * (1.0 + t3), smoothstep(4.0, 1.5, h));
  } else {
    // the Basins: white and cream sinter in steps, rust where the water runs off, pools: blue-green in the middle, yellow and red at the rim where it cools
    vec3 sint9 = mix(vec3(0.235, 0.222, 0.198), vec3(0.178, 0.156, 0.124), smoothstep(0.30, 0.85, 0.6 * big + 0.4 * mid)) * clamp(0.84 + 0.32 * fine + 0.5 * tone.x + 0.12 * t2, 0.5, 1.4), rust9 = mix(vec3(0.145, 0.070, 0.030), vec3(0.200, 0.130, 0.055), smoothstep(0.4, 0.65, moss2)); float step9 = abs(fract((vWorld.y + 0.9 * (fine - 0.5)) / 3.2 - 0.30) - 0.5); sint9 = mix(sint9, rust9, 0.40 * smoothstep(0.50, 0.80, big * 0.45 + mid * 0.35 + fine * 0.2 + 0.08 * w.y)); sint9 *= 0.90 + 0.17 * smoothstep(0.03, 0.30, step9);
    float in7 = 1e5; ${pools.map(([x, z, r]) => `in7 = min(in7, length(land - vec2(${f(x)}, ${f(z)})) - ${f(r)});`).join(' ')} in7 += 80.0 * (mid - 0.5) + 14.0 * (fine - 0.5) + 30.0 * (moss2 - 0.5);
    if (in7 < 90.0) { vec3 ring9 = in7 > 26.0 ? mix(vec3(0.165, 0.074, 0.030), sint9, smoothstep(20.0, 88.0, in7 + 90.0 * (moss2 - 0.5))) : in7 > 6.0 ? mix(vec3(0.255, 0.185, 0.055), vec3(0.165, 0.074, 0.030), smoothstep(6.0, 26.0, in7)) : mix(vec3(0.030, 0.200, 0.215), vec3(0.20, 0.33, 0.14), smoothstep(-34.0, 6.0, in7)); ring9 = in7 < -34.0 ? mix(vec3(0.030, 0.200, 0.215), vec3(0.010, 0.085, 0.135), smoothstep(-34.0, -95.0, in7)) : ring9; sint9 = ring9; float w7 = smoothstep(3.0, -3.0, in7); gloss = max(gloss, w7); N = normalize(mix(N, vec3(0.0, 1.0, 0.0), w7)); }
    alb = mix(alb, sint9, 1.0 - rocky); if (rocky > 0.05) alb = mix(alb, sint9 * 0.55, rocky * 0.7);
  }
  // (by night no eye tells green from red: only fire has a color)
  alb = mix(alb, vec3(dot(alb, vec3(0.30, 0.60, 0.10))) * vec3(1.02, 1.0, 1.0), 0.5 * night9) * (1.0 - 0.45 * night9);
  if (vWorld.y < 14.0 && !lamb9) { float wash9 = smoothstep(7.0, 1.0, h) * (1.0 - w.x) * step(0.0, vWorld.y); alb *= 1.0 - 0.45 * wash9; gloss = max(gloss, 0.45 * wash9); }
${LAVA_GROUND}`;
export const groundOf = () => ({
  ground, tells,
  grounds: [
    { name: 'ash', colour: [0.0260, 0.0245, 0.0235], picture: 'ash', scale: 19, strong: 0.5, patchy: 0.5 }, { name: 'lava', colour: [0.0180, 0.0170, 0.0165], picture: 'lava', scale: 46, strong: 0.8, patchy: 0.4 },
    { name: 'rock', colour: [0.0300, 0.0270, 0.0255], picture: 'rock', scale: 26 }, { name: 'cinder', colour: [0.040, 0.0205, 0.0165], picture: 'cinder', scale: 15, strong: 0.7, patchy: 0.5 } ],
  picture: 'art/fire-ground.webp', drawn: 'art/fire-crust.webp',
  strata: { colours: [[0.024, 0.022, 0.0215], [0.031, 0.0275, 0.026], [0.018, 0.017, 0.0175], [0.038, 0.032, 0.0285], [0.026, 0.024, 0.023], [0.044, 0.026, 0.020], [0.021, 0.0195, 0.0195], [0.033, 0.0295, 0.0275], [0.048, 0.041, 0.034], [0.017, 0.0165, 0.017]], thick: 9, tilt: [0.012, -0.008] },
  glsl: { pars: PARS, ground: WORDS, light: LAVA_LIGHT, seamless: 'land.x > 3000.0 && land.y < -3000.0' },
  scatter: [
    { kind: 'stone', per: 23, size: [0.9, 3.8], reach: 460, colour: [0.030, 0.028, 0.028], where: (x, z, h, s) => { if (h < 1.5 || x > 9900 && z > 9000) return 0; const v = lies(x, z), t = v >> 4; return t === 1 ? 0.36 * smooth(0.9, 0.3, s) : t === 4 ? 0.05 : t === 0 ? 0.16 : t === 5 ? 0.05 : t === 3 ? 0.20 : 0.10; } },
    { kind: 'tuft', per: 9, size: [0.5, 1.0], reach: 420, colour: [0.050, 0.060, 0.020], where: (x, z, h, s) => (h > 4 && inLamb(x, z) ? 0.6 * smooth(0.7, 0.3, s) : h > 6 && h < 300 && (lies(x, z) & 15) > 10 && z > -4500 && lies(x, z) >> 4 === 1 ? 0.22 * smooth(-0.1, 0.3, noise(x / 260, z / 260)) : 0) },
  ],
});
