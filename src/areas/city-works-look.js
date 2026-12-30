// What WORKS' things in Halcyon are made of: the towns' own shader (kit.lend.builtLook: the land's sun, sky, clouds and haze) with the kinds a city needs more. Everything that burns in it is times the light of its quarter (src/city-light.js), so a bridge goes dark with the streets at its ends.
//   31 a road: metres along it, metres from its middle; its number: half its width in tenths + 1000 x what it is (0 a bridge's, 1 the freeway, 2 a runway, 3 for walkers, 4 the railway, 5 where aircraft roll). Its colour is no colour but the way it runs (x, z), then how brightly its lamps shine on it.
//      Traffic: every lane has cars, white lamps toward the eye and red ones away from it; far off they are the mean of themselves
//   33 cut stone in courses (number 1: lamps at its foot, 2: at its top)
//   35 painted steel in plates; its number: tenths of a metre from seam to seam; its fourth colour: how brightly lamps shine up it (metres up from them: the second number)
//   36 a wall with windows in it, rooms behind them; its number: tenths of a metre from window to window + 1000 x its own rule (0: some lit; 1: Mercy General, lit row by row, uRows; 2: all lit, tall; 3: glass from floor to floor)
//   37 a lit thing: a lamp's glass, a sign (its colour is what it shines; its number: 0 steady, 1 blinks, 2 a tube that runs, 3 it burns when the city is dark as well: Dispatch's)
import { LIT_GLSL } from '../city-light.js';
const KINDS = /* glsl */`
  } else if (hk == 31.0) {                                   // ---- a road
    float half1 = mod(hz, 1000.0) * 0.1, ty = floor(hz / 1000.0), t1 = abs(hp.y), side = hp.y < 0.0 ? -1.0 : 1.0; vec2 way = normalize(vTint.rg + vec2(1e-5, 0.0)); float shines = vTint.b;
    float n1 = textureLod(uNoise, hp / vec2(61.0, 9.0), log2(hpx * 4.3)).r, n2 = textureLod(uNoise, hp / 3.7, log2(hpx * 70.0)).g, tyre = 0.5;
    alb = vec3(0.070, 0.071, 0.075) * (0.62 + 0.55 * n1 + 0.30 * n2); glow = 0.0; gloss = 0.10;
    if (ty < 1.5) {
      float w1 = 3.6, mid1 = ty < 0.5 ? 0.6 : 1.4, edge1 = ty < 0.5 ? 2.6 : 1.8, ln = (t1 - mid1) / w1, li = floor(ln), many1 = floor((half1 - edge1 - mid1) / w1), on1 = step(0.0, ln) * step(li, many1 - 0.5);
      tyre = abs(abs(fract(ln) - 0.5) - 0.22); alb *= 1.0 - 0.22 * on1 * smoothstep(0.12, 0.0, tyre) * (1.0 - smoothstep(0.6, 2.0, hw.y));
      float dash = clamp((1.5 - abs(mod(hp.x, 9.0) - 4.5)) / hw.x + 0.5, 0.0, 1.0), nearLine = abs(fract(ln + 0.5) - 0.5) * w1, paint1 = clamp((0.09 - nearLine) / hw.y + 0.5, 0.0, 1.0) * min(1.0, 0.18 / hw.y), last1 = step(many1 - 0.5, floor(ln + 0.5)) + step(floor(ln + 0.5), 0.5);
      alb = mix(alb, vec3(0.62, 0.61, 0.56), 0.80 * paint1 * mix(mix(dash, 0.33, smoothstep(2.0, 6.0, hw.x)), 1.0, min(1.0, last1)) * step(-0.2, ln) * step(ln, many1 + 0.2));
      float walk = smoothstep(many1 * w1 + mid1 + 0.5, many1 * w1 + mid1 + 0.7, t1); alb = mix(alb, vec3(0.21, 0.205, 0.195) * (0.7 + 0.6 * n2), walk * (ty < 0.5 ? 1.0 : 0.5));
      if (ty > 0.5) alb = mix(alb, vec3(0.26, 0.255, 0.245) * (0.7 + 0.6 * n1), clamp((0.45 - t1) / hw.y + 0.5, 0.0, 1.0));      // (the wall between the two ways)
      // the cars: one in some of every 27 metres of a lane, each lane at its own pace
      float L1 = 27.0, v1 = (ty > 0.5 ? 23.0 : 15.0) + 2.5 * (many1 - li), s1 = hp.x * side - uTime * v1 * uFlow, id = floor(s1 / L1), who = TH(vec2(id, li * 3.0 + side + 11.0)), some = step(who, uBusy) * on1, at1 = (fract(s1 / L1) - 0.32 - 0.36 * TH(vec2(id, li + 5.0))) * L1, across = (fract(ln) - 0.5) * w1;
      float long1 = who < uBusy * 0.14 ? 4.6 : 2.2, body = TC(abs(vec2(at1, across)) - vec2(long1, 0.94), hw), far1 = smoothstep(0.30, 0.9, max(hw.x / 14.0, hw.y / 2.2)), hue = TH(vec2(id, 3.7 + li)); vec3 paint = hue < 0.30 ? vec3(0.42) : hue < 0.55 ? vec3(0.035) : hue < 0.70 ? vec3(0.20, 0.21, 0.22) : hue < 0.80 ? vec3(0.50, 0.33, 0.02) : hue < 0.90 ? vec3(0.28, 0.03, 0.025) : vec3(0.04, 0.09, 0.22);
      float glass1 = TC(abs(vec2(at1 + 0.15, across)) - vec2(1.25, 0.72), hw) * (1.0 - TC(abs(vec2(at1 + 0.25, across)) - vec2(0.75, 0.66), hw)); paint = mix(paint, vec3(0.02, 0.025, 0.03), glass1 * step(long1, 3.0)); alb = mix(alb, paint, mix(body * some, 0.09 * uBusy * on1, far1)); gloss = mix(gloss, 0.5, body * some);
      alb *= 1.0 - 0.45 * TC(abs(vec2(at1, across)) - vec2(long1 + 0.5, 1.25), hw) * (1.0 - body) * some * (1.0 - far1);
      // their lamps: a pair before and behind, and what they throw on the road
      vec2 look1 = normalize(vWorld.xz - cameraPosition.xz + 1e-3); float away = smoothstep(-0.25, 0.25, dot(look1, way) * side), e1 = abs(abs(across) - 0.62), flat1 = 1.0 - abs(normalize(vWorld - cameraPosition).y);
      float head1 = exp(-(pow(at1 - long1, 2.0) / (0.10 + hw.x * hw.x * 0.5) + e1 * e1 / (0.030 + hw.y * hw.y * 0.4))), tail1 = exp(-(pow(at1 + long1, 2.0) / (0.10 + hw.x * hw.x * 0.5) + e1 * e1 / (0.030 + hw.y * hw.y * 0.4))), beam = smoothstep(0.0, 1.5, at1 - long1) * smoothstep(17.0, 2.0, at1 - long1) * exp(-pow(across / (0.9 + 0.08 * max(at1, 0.0)), 2.0));
      float clump = 0.45 + 1.1 * textureLod(uNoise, vec2((s1 + 40.0 * li) / 610.0, li * 0.27 + side * 0.4), log2(max(hw.x, 1.0) * 0.42)).r;
      vec3 white1 = vec3(1.0, 0.88, 0.68), red1 = vec3(1.0, 0.075, 0.03), nearL = some * (white1 * head1 * (1.0 - away) * 3.2 + red1 * tail1 * (0.35 + 0.65 * away) * 2.2) + alb * white1 * beam * some * 7.0, farL = mix(white1 * 0.62, red1 * 0.46, away) * on1 * uBusy * clump * (0.35 + 0.65 * flat1);
      lineOwn = mix(nearL, farL, far1) * smoothstep(0.3, 3.0, uLamps);
      // the lamps along it: a warm pool every forty metres
      float pool1 = exp(-pow((abs(fract(hp.x / 40.0) - 0.5) * 40.0) / 9.5, 2.0)); pool1 = mix(pool1, 0.42, smoothstep(8.0, 30.0, hw.x)) * (0.35 + 0.65 * smoothstep(0.0, half1, t1)); lineOwn += alb * uSodium * (0.30 + 1.9 * pool1) * shines * smoothstep(0.3, 4.0, uLamps) * 1.7;
    } else if (ty < 2.5) {                                   // a runway: rubber, its bars and its middle line
      float line2 = clamp((0.45 - t1) / hw.y + 0.5, 0.0, 1.0) * min(1.0, 0.9 / hw.y) * mix(clamp((15.0 - abs(mod(hp.x, 60.0) - 30.0)) / hw.x + 0.5, 0.0, 1.0), 0.5, smoothstep(15.0, 50.0, hw.x)), e2 = abs(abs(hp.x) - 1450.0), bars = step(e2, 18.0) * clamp((1.0 - abs(mod(t1, 3.8) - 1.9)) / hw.y + 0.5, 0.0, 1.0) * step(t1, half1 - 3.0), rim2 = clamp((0.5 - abs(t1 - half1 + 1.2)) / hw.y + 0.5, 0.0, 1.0);
      alb *= 1.0 - 0.45 * exp(-pow(t1 / 5.5, 2.0)) * smoothstep(1500.0, 1150.0, abs(hp.x)) * smoothstep(500.0, 900.0, abs(hp.x)); alb = mix(alb, vec3(0.66), 0.85 * max(max(line2, bars), rim2));
    } else if (ty < 3.5) { float bd = fract(hp.x / 0.24), k3 = 1.0 - smoothstep(0.08, 0.3, hw.x); alb = vec3(0.185, 0.145, 0.105) * (0.65 + 0.7 * mix(0.5, TH(vec2(floor(hp.x / 0.24), 1.0)), k3)) * (0.7 + 0.6 * n1) * (1.0 - 0.5 * k3 * step(0.90, bd)); lineOwn = alb * uSodium * shines * smoothstep(0.3, 4.0, uLamps) * (0.5 + 1.3 * exp(-pow((abs(fract(hp.x / 24.0) - 0.5) * 24.0) / 6.0, 2.0))); }
    else if (ty > 4.5) { alb *= 1.25; float y5 = clamp((0.16 - t1) / hw.y + 0.5, 0.0, 1.0) * min(1.0, 0.32 / hw.y); alb = mix(alb, vec3(0.50, 0.36, 0.03), 0.8 * y5); }
    else { float t4 = abs(t1 - 2.4), sl = clamp((0.16 - abs(fract(hp.x / 0.75) - 0.5) * 0.75) / hw.x + 0.5, 0.0, 1.0); sl = mix(sl, 0.42, smoothstep(0.2, 0.7, hw.x)); alb = mix(vec3(0.035, 0.034, 0.034), vec3(0.125, 0.098, 0.075) * (0.6 + 0.8 * n2), sl * step(t4, 1.35)); float r4 = clamp((0.05 - abs(t4 - 0.74)) / hw.y + 0.5, 0.0, 1.0) * min(1.0, 0.14 / hw.y); alb = mix(alb, vec3(0.44), r4); gloss = 0.8 * r4; alb = mix(alb, vec3(0.15), smoothstep(4.3, 4.5, t1)); }
  } else if (hk == 33.0) {                                   // ---- cut stone, course upon course
    float soft = textureLod(uNoise, hp / vec2(43.0, 67.0) + hs * 7.0, log2(hpx * 6.0)).r, run = textureLod(uNoise, vec2(hp.x / 6.1 + hs * 13.0, hp.y / 90.0), log2(hw.x * 42.0)).r, grit = textureLod(uNoise, hp / 5.1 + hs * 5.0, log2(hpx * 50.0)).g;
    float H1 = 1.1, row = floor(hp.y / H1), len = 2.0 + 1.1 * TH(vec2(row, hs)), off1 = 7.0 * TH(vec2(row, hs + 0.3)), id = floor(hp.x / len + off1), k = 1.0 - smoothstep(0.4, 1.6, hpx);
    alb = vTint.rgb * (0.66 + 0.68 * soft) * mix(1.0, 0.84 + 0.32 * TH(vec2(id, row) + hs), k) * (0.76 + 0.48 * grit); vec2 e = vec2(0.5 - abs(fract(hp.x / len + off1) - 0.5), 0.5 - abs(fract(hp.y / H1) - 0.5)) * vec2(len, H1);
    alb *= 1.0 - 0.52 * clamp((0.035 - min(e.x, e.y)) / hpx + 0.5, 0.0, 1.0) * min(1.0, 0.07 / hpx); alb *= mix(vec3(1.0), vec3(0.40, 0.39, 0.375), 0.80 * smoothstep(0.50, 0.70, run + 0.12 * (soft - 0.5))); alb = mix(alb, vec3(0.055, 0.062, 0.040), 0.75 * smoothstep(3.4, 0.6, vWorld.y + 1.2 * soft)); glow = 0.0;
    if (hz > 0.5) lineOwn = alb * uSodium * smoothstep(0.3, 4.0, uLamps) * 1.5 * (hz > 1.5 ? exp(-abs(hp.y) / 14.0) : exp(-max(hp.y, 0.0) / 26.0));
  } else if (hk == 35.0) {                                   // ---- painted steel, plate beside plate
    float seam = max(hz * 0.1, 1.0), soft = textureLod(uNoise, hp / vec2(23.0, 71.0) + hs * 7.0, log2(hpx * 11.0)).r, run = textureLod(uNoise, vec2(hp.x / 2.3 + hs * 13.0, hp.y / 47.0), log2(hw.x * 111.0)).g, k = 1.0 - smoothstep(0.10, 0.6, hpx), e = (0.5 - abs(fract(hp.y / seam) - 0.5)) * seam, r2 = length((fract(vec2(hp.x, 0.0) / 0.42) - 0.5) * 0.42 + vec2(0.0, e - 0.16));
    alb = vTint.rgb * (0.74 + 0.42 * soft + 0.16 * (run - 0.5)); alb *= 1.0 - 0.38 * clamp((0.03 - e) / hpx + 0.5, 0.0, 1.0) * min(1.0, 0.06 / hpx); alb *= 1.0 - 0.30 * k * clamp((0.05 - r2) / hpx + 0.5, 0.0, 1.0); alb = mix(alb, vec3(0.15, 0.072, 0.040), 0.65 * smoothstep(0.60, 0.80, 0.6 * run + 0.4 * soft + 0.05 * smoothstep(1.0, 0.0, e))); gloss = 0.16;
    lineOwn = alb * vec3(1.0, 0.78, 0.50) * glow * smoothstep(0.3, 4.0, uLamps) * 3.4 * exp(-max(hp.y, 0.0) / 95.0); glow = 0.0;
  } else if (hk == 36.0) {                                   // ---- a wall with rooms behind its windows
    float B1 = max(mod(hz, 1000.0) * 0.1, 1.0), rule = floor(hz / 1000.0), H1 = rule > 1.5 && rule < 2.5 ? 7.5 : 3.7; vec2 cell = vec2(floor(hp.x / B1), floor(hp.y / H1)), q = (fract(hp / vec2(B1, H1)) - 0.5) * vec2(B1, H1), hole = rule > 2.5 ? vec2(0.47 * B1, 0.36 * H1) : rule > 1.5 ? vec2(0.26 * B1, 0.38 * H1) : vec2(0.32 * B1, 0.27 * H1);
    float far1 = smoothstep(0.35, 0.95, max(hw.x / B1, hw.y / H1)), pane = mix(TC(abs(q) - hole, hw), 4.0 * hole.x * hole.y / (B1 * H1), far1) * step(0.0, hp.y), rim = TC(abs(q) - hole - 0.14, hw) * (1.0 - far1), one = TH(cell + hs * 91.0), two = TH(cell * 1.7 + 3.1 + hs * 31.0);
    float soft = textureLod(uNoise, hp / 31.0 + hs * 7.0, log2(hpx * 8.0)).r, run = textureLod(uNoise, vec2(hp.x / 3.1 + hs * 11.0, hp.y / 61.0), log2(hw.x * 82.0)).g; alb = vTint.rgb * (0.78 + 0.36 * soft) * (0.82 + 0.34 * run); alb = mix(alb, alb * 0.45, rim * (1.0 - pane)); alb = mix(alb, vec3(0.028, 0.034, 0.040), pane); gloss = pane;
    float burns = rule > 0.5 && rule < 1.5 ? smoothstep(-0.25, 0.25, uRows - cell.y - 0.5 - 0.35 * one) * step(one, 0.93) : rule > 1.5 && rule < 2.5 ? step(one, 0.94) : step(one, rule > 2.5 ? 0.62 : 0.52); burns = mix(burns, rule > 0.5 && rule < 1.5 ? smoothstep(-0.25, 0.25, uRows - cell.y - 0.5) * 0.93 : rule > 1.5 && rule < 2.5 ? 0.94 : 0.55, far1);
    // (a room: its ceiling bright, somebody's shadow, curtains half drawn)
    vec3 room = mix(vec3(1.0, 0.66, 0.34), vec3(0.86, 0.95, 1.0), step(rule > 0.5 && rule < 1.5 ? 0.35 : 0.72, two)); float in1 = mix(0.55 + 0.75 * smoothstep(-hole.y, hole.y, q.y), 0.9, far1), shut1 = step(two * 2.4 - 0.7, q.x / hole.x) * step(0.5, one) * (1.0 - far1), some = (1.0 - smoothstep(0.24, 0.30, length((q - vec2((two - 0.5) * B1 * 0.4, -0.45 * hole.y)) * vec2(1.0, 0.6)))) * step(0.72, fract(one * 7.0)) * (1.0 - far1);
    lineOwn = room * pane * burns * in1 * (1.0 - 0.45 * shut1) * (1.0 - 0.8 * some) * (0.65 + 0.7 * fract(one * 13.0)) * smoothstep(0.2, 4.5, uLamps) * 1.5; alb = mix(alb, vec3(0.30, 0.27, 0.22), pane * shut1 * 0.6); glow = 0.0;
  } else if (hk == 37.0) {                                   // ---- what shines
    float on1 = hz < 0.5 ? 1.0 : hz < 1.5 ? step(fract(uTime * 0.55 + hs), 0.5) : smoothstep(0.35, 0.5, abs(fract(hp.x / 9.0 - uTime * 0.8 + hs) - 0.5)); lineOwn = vTint.rgb * on1 * (0.06 + 2.6 * smoothstep(0.2, 4.0, uLamps)); alb = vTint.rgb * 0.5; glow = 0.0; gloss = 0.4; if (hz > 2.5) { always1 = 1.0; lineOwn = vTint.rgb * (0.10 + 2.6 * smoothstep(0.2, 4.0, uLamps)); }
`;
const PARS = `vec3 lineOwn = vec3(0.0); float always1 = 0.0; uniform float uRows, uFlow, uBusy; uniform vec3 uSodium;\n${LIT_GLSL}\n`, SHINE = '  vec3 shine = vec3(1.0, 0.7, 0.38);', LAST = '  } else {                                                   // ---- ribbed steel';
export function cityLook(kit, patch = null) {
  const look = kit.lend.builtLook(), f = look.fragmentShader ?? '', U = kit.cityNow ??= { uRows: { value: 99 }, uFlow: { value: 1 }, uBusy: { value: 0.62 }, uSodium: { value: new kit.THREE.Vector3(1.0, 0.62, 0.28) } };
  if (!f.includes(LAST) || !f.includes(SHINE)) console.warn('The bridges have no paint: the towns\' shader has changed.');
  look.fragmentShader = f.replace(LAST, KINDS.slice(1) + LAST).replace('void main() {', PARS + 'void main() {').replace(SHINE, `  { float lit9 = cityLit(mod(vWorld.xz - 0.0, 65536.0) - 32768.0); glow *= lit9; lineOwn *= max(lit9, always1); }\n${SHINE}\n  col += lineOwn;`);
  look.uniforms = { ...look.uniforms, ...U, ...kit.scenery.city.lights.uniforms }; patch?.(look); return look;
}
export const cityMaterial = kit => kit.cityMat ??= kit.use(new kit.THREE.ShaderMaterial(cityLook(kit)));
