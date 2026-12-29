// The paint of the harbour towns, for the land's shader (scenery.js, where it draws what is built and where it draws the ground).
// Everything is drawn by how much of a pixel it covers, so it fades to its own average with distance instead of sparkling.
import { MAP, FIELD } from './town-plan.js';

export const TOWN_MAP_PARS = /* glsl */`
uniform sampler2D uTownMap;      // round the houses (town-plan.js): how much sun and sky reach the ground, how far the nearest street is, the light of the street lamps
#define TOWN_AT(t) (((t) - vec2(${MAP.u}.0, ${MAP.v}.0)) / vec2(${(MAP.w * MAP.cell).toFixed(1)}, ${(MAP.h * MAP.cell).toFixed(1)}))
vec4 townPlan(vec2 t, float metre) { vec2 m = TOWN_AT(t); return m.x > 0.0 && m.x < 1.0 && m.y > 0.0 && m.y < 1.0 ? textureLod(uTownMap, m, log2(max(metre, 1.25) / 1.25)) : vec4(1.0, 1.0, 1.0, 0.0); }
const vec3 LAMPLIGHT = vec3(2.9, 1.50, 0.56);
`;
export const TOWN_PAINT_PARS = TOWN_MAP_PARS + /* glsl */`
uniform sampler2D uPics;         // pictures of trees (around.js): the colour's square root, a: where there is tree
uniform vec4 uTownAt;            // the middle of the waterfront, and the way the shore runs (cos, sin)
varying vec4 vHouse;             // metres along the face, metres up it (or down a roof), a number for the kind, the kind and a fraction of its own
float TH(vec2 a) { return fract(sin(dot(a, vec2(12.9898, 78.233))) * 43758.5453); }
float TC(vec2 d, vec2 w) { vec2 c = clamp(0.5 - d / w, 0.0, 1.0); return c.x * c.y; }      // how much of a pixel a rectangle covers: d is how far outside its edges
`;
// what a built thing is made of. Sets alb, gloss, townGlow (and its colour), and how much sun, sky and lamplight reach it
export const TOWN_PAINT = /* glsl */`
  float hk = floor(vHouse.w + 0.001), hs = floor((vHouse.w - hk) * 256.0 + 0.5) / 256.0, hz = floor(vHouse.z + 0.5), townGlow = 0.0, townThin = 1.0, townSun = 1.0, townOpen = 1.0, townLamp = 0.0; vec3 townShine = vec3(1.0, 0.70, 0.38);
  vec2 hp = vHouse.xy, hw = max(fwidth(vHouse.xy), vec2(0.004)); float hpx = max(hw.x, hw.y);
  if (hk == 8.0) {                                           // (the shadow of a house in the fields: it only takes light away)
    float snow8 = step(0.7, hs); gl_FragColor = vec4(uAmbSky * uAmbK * vec3(1.02, 1.28, 1.66) * snow8, (1.0 + 0.45 * snow8) * vHouse.z * vShade.x * vShade.z * airLeft(uHazeB * dist * airShare(cameraPosition.y, vWorld.y), dist).g * (1.0 - smoothstep(2600.0, 3600.0, dist)) * (1.0 - step(uCloudLow, cameraPosition.y)) * uFade); return;
  }
  if (hk > 1.5 || vTint.a < -9.0) {
    vec2 d = mod(vWorld.xz + Ng.xz * 1.6 - uTownAt.xy + 32768.0, 65536.0) - 32768.0;
    float up1 = hk < 1.5 ? 0.0 : hk < 3.5 || hk > 8.5 && hk < 9.5 || hk > 11.5 && hk < 13.5 || hk > 14.5 ? smoothstep(0.4, 4.2, hp.y) : hk > 5.5 && hk < 7.5 ? 0.0 : 1.0;
    vec4 plan = up1 < 0.995 ? townPlan(vec2(dot(d, uTownAt.zw), dot(d, vec2(-uTownAt.w, uTownAt.z))), hpx) : vec4(1.0, 1.0, 1.0, 0.0);      // (whatever stands high up is not in it)
    townSun = mix(plan.r, 1.0, up1); townOpen = mix(plan.g, 1.0, min(1.0, up1 * 1.2)); townLamp = plan.a * (1.0 - 0.85 * up1) * (hk == 4.0 || hk == 14.0 ? 0.0 : 1.0);
    townSun *= mix(1.0, 0.72, smoothstep(0.12, 0.50, uSunDir.y));      // (a high sun full on a whole town bleached it: walls are not as clean, nor roofs as smooth, as their colours are)
  }      // (hs and hz are rounded: from corner to corner they come out a hair apart, and every dice thrown with them would fall anew at each pixel)
  if (hk < 1.5) {
`;
export const TOWN_PAINT_2 = /* glsl */`
  } else if (hk == 4.0) {                                    // ---- roofs
    float rk = hz; vec2 cell1 = rk < 0.5 ? vec2(0.30, 0.22) : rk < 1.5 ? vec2(0.24, 0.33) : rk < 2.5 ? vec2(0.52, 0.34) : vec2(0.90, 2.4);
    float sag = 0.05 * sin(hp.x * 0.9 + hs * 40.0), row = floor((hp.y + sag) / cell1.y), colm = floor(hp.x / cell1.x + 0.5 * mod(row, 2.0)), one = TH(vec2(colm, row) + hs * 97.0), close1 = 1.0 - smoothstep(cell1.x * 0.5, cell1.x * 1.7, hpx);
    float big1 = textureLod(uNoise, hp / 17.0 + hs * 7.0, log2(hpx * 15.0)).r, small1 = hpx < 0.6 ? textureLod(uNoise, hp.yx / 4.3 + hs * 3.0, log2(hpx * 60.0)).g : 0.5, run = textureLod(uNoise, vec2(hp.x / 3.7 + hs * 11.0, hp.y / 34.0), log2(hw.x * 69.0)).r;
    alb = vTint.rgb * (0.66 + 0.68 * big1) * (0.76 + 0.48 * run) * mix(1.0, (rk > 2.5 ? 0.90 : 0.66) + (rk > 2.5 ? 0.20 : rk > 0.5 ? 0.72 : 0.62) * one, close1);
    float mend = step(0.965, TH(floor(hp / vec2(2.1, 1.5) + hs * 5.0) + hs)); alb *= 1.0 + (rk < 0.5 ? 0.26 : 0.18) * mend * (1.0 - smoothstep(0.7, 2.2, hpx));      // (where some have been put new)
    float under = fract((hp.y + sag) / cell1.y); alb *= 1.0 - 0.50 * smoothstep(0.80, 0.97, under) * (1.0 - smoothstep(0.05, 0.16, hw.y)) * step(rk, 2.5);
    if (rk > 0.5 && rk < 1.5) { float roll = hp.x * 26.18; Ng = normalize(Ng + 0.55 * cos(roll) * vec3(-Ng.z, 0.0, Ng.x) * (1.0 - smoothstep(0.04, 0.12, hw.x))); alb *= 1.0 - 0.34 * smoothstep(0.45, 1.0, sin(roll)) * (1.0 - smoothstep(0.04, 0.14, hw.x)); }
    if (rk > 2.5) { float roll = hp.x * 25.1; Ng = normalize(Ng + 0.45 * cos(roll) * vec3(-Ng.z, 0.0, Ng.x) * (1.0 - smoothstep(0.04, 0.12, hw.x))); alb = mix(alb, vec3(0.15, 0.066, 0.032) * (0.7 + 0.6 * small1), 0.8 * smoothstep(0.50, 0.70, 0.6 * run + 0.4 * big1 + 0.10 * hs)); }
    else {                                                   // moss, and the pale rings of lichen
      float moss = smoothstep(0.50, 0.68, 0.55 * big1 + 0.45 * small1 + 0.09 * hs + 0.016 * hp.y);
      alb = mix(alb, vec3(0.080, 0.084, 0.042) * (0.6 + 0.8 * small1), 0.52 * moss); if (hpx < 0.4) alb = mix(alb, vec3(0.24, 0.235, 0.19), 0.45 * smoothstep(0.62, 0.74, textureLod(uNoise, hp / 2.1 + hs * 13.0, log2(hpx * 122.0)).b) * (1.0 - moss) * (1.0 - smoothstep(0.2, 0.4, hpx)));
    }
    alb = mix(alb, rk < 0.5 ? vec3(0.19, 0.185, 0.175) : alb * 1.2, clamp((0.17 - hp.y) / hw.y + 0.5, 0.0, 1.0) * min(1.0, 0.3 / hw.y) * 0.8);      // (the ridge, bedded in mortar)
    if (rk < 2.5) { float off1 = smoothstep(1.0, 4.5, hpx); alb = max(mix(vec3(dot(alb, vec3(0.30, 0.55, 0.15))), alb, 1.0 + 0.50 * off1), 0.0) * (1.0 + 0.30 * off1); }      // (small in the picture, slate, tile, moss and mortar run together into one grey-brown: each keeps its own colour)
    if (rk > 3.5) {                                          // snow, a foot deep: scoured thin by the wind along the ridge, slid off here and there, a dark edge under it at the eaves
      float bare = smoothstep(0.60, 0.70, 0.7 * big1 + 0.3 * small1 + 0.07 * smoothstep(1.6, 0.0, hp.y)); alb = mix(vTint.rgb * (0.86 + 0.22 * small1), vec3(0.085, 0.075, 0.068) * (0.7 + 0.6 * run), bare); Ng = normalize(Ng + vec3(big1 - 0.5, 0.0, small1 - 0.5) * 0.35);
    }
    if (rk < 2.5 && TH(vec2(hs, 3.1)) > 0.55) {              // a window let into the roof
      vec2 q = hp - vec2(1.5 + 3.5 * TH(vec2(hs, 5.7)), 1.7); float in1 = TC(abs(q) - vec2(0.40, 0.58), hw), rim = TC(abs(q) - vec2(0.48, 0.66), hw);
      alb = mix(alb, vec3(0.06), rim); alb = mix(alb, vec3(0.03, 0.036, 0.042), in1); gloss = in1; townGlow = in1 * step(0.7, TH(vec2(hs, 8.3))) * 0.6;
    }
    glow = 0.0;
  } else if (hk == 2.0 || hk == 3.0 || hk == 9.0 || hk == 12.0 || hk == 13.0) {      // ---- walls
    float fl2 = vTint.a, front = step(19.5, fl2), shop = step(29.5, fl2), mk = hk == 9.0 ? 3.0 : hk == 12.0 ? hz : mod(fl2 + 0.5, 10.0) - 0.5; mk = floor(mk + 0.5); float flood1 = step(4.5, mk); if (mk == 6.0) mk = 1.0;      // (5 and 6: render and stone with lamps set at its foot after dark)
    float wide = hk == 12.0 ? 9.0 : mod(hz, 1000.0) * 0.1, tall = hk == 12.0 ? 0.0 : floor(hz / 1000.0) * 0.1;
    float soft = textureLod(uNoise, hp / vec2(9.0, 13.0) + hs * 7.0, log2(hpx * 28.0)).r, run = textureLod(uNoise, vec2(hp.x / 2.7 + hs * 13.0, hp.y / 41.0), log2(hw.x * 95.0)).r, grit = hpx < 0.35 ? mix(textureLod(uNoise, hp / 1.7 + hs * 5.0, log2(hpx * 150.0)).g, 0.5, smoothstep(0.15, 0.35, hpx)) : 0.5;
    alb = vTint.rgb;
    if (mk == 1.0) {                                         // field stone, no two of a size
      float row = floor(hp.y / 0.31 + 0.25 * sin(hp.x * 1.3 + hs * 30.0)), len = 0.42 + 0.40 * TH(vec2(row, hs)), id = floor(hp.x / len + 7.0 * TH(vec2(row, hs + 0.3))), k = 1.0 - smoothstep(0.16, 0.50, hpx);
      alb *= mix(1.0, 0.62 + 0.76 * TH(vec2(id, row) + hs), k); alb = mix(alb, alb * vec3(1.18, 1.0, 0.80), k * TH(vec2(row, id) + 0.7) * 0.7);
      vec2 e = vec2(0.5 - abs(fract(hp.x / len + 7.0 * TH(vec2(row, hs + 0.3))) - 0.5), 0.5 - abs(fract(hp.y / 0.31 + 0.25 * sin(hp.x * 1.3 + hs * 30.0)) - 0.5)) * vec2(len, 0.31);
      alb = mix(alb, vec3(0.33, 0.31, 0.27) * (0.7 + 0.5 * soft), 0.55 * clamp((0.018 - min(e.x, e.y)) / hpx + 0.5, 0.0, 1.0) * min(1.0, 0.04 / hpx));
    } else if (mk == 2.0) {
      float row = floor(hp.y / 0.085), id = floor(hp.x / 0.24 + 0.5 * mod(row, 2.0)); alb *= mix(1.0, 0.70 + 0.60 * TH(vec2(id, row)), 1.0 - smoothstep(0.05, 0.18, hpx)); alb = mix(alb, vec3(0.30, 0.27, 0.23), 0.16);
    } else if (mk == 3.0) {                                  // boards, tarred or painted long ago
      float id = floor(hp.x / 0.19), k = 1.0 - smoothstep(0.08, 0.30, hw.x); alb *= mix(1.0, 0.66 + 0.68 * TH(vec2(id, hs * 91.0)), k) * (0.70 + 0.62 * textureLod(uNoise, vec2(hp.x / 0.9, hp.y / 17.0) + hs, log2(hw.x * 280.0)).r);
      alb *= 1.0 - 0.65 * clamp((0.016 - abs(fract(hp.x / 0.19) - 0.5) * -0.19 - 0.095 + 0.016) / hw.x + 0.5, 0.0, 1.0) * min(1.0, 0.03 / hw.x) * k;
      alb = mix(alb, vec3(dot(alb, vec3(0.36))), 0.35 * soft);
    } else { alb *= 0.90 + 0.20 * grit; alb = mix(alb, alb * vec3(0.72, 0.68, 0.60), smoothstep(0.50, 0.72, soft)); }      // (render: patched, stained)
    alb *= (0.74 + 0.52 * run) * mix(0.66, 1.0, smoothstep(-0.1, 1.0, hp.y + 1.3 * (soft - 0.5)));
    alb = mix(alb, vec3(0.07, 0.080, 0.042), 0.42 * smoothstep(0.7, 0.0, hp.y + 1.5 * (grit - 0.5)) * soft);
    if (tall > 0.0 && hk != 3.0) { float eave = smoothstep(0.65, 0.05, tall - hp.y); alb *= 1.0 - 0.45 * eave; }
    glow = 0.0;
    float litFar = pow(TH(vec2(hs, 12.9 + floor(Ng.x * 3.0 + 0.37))), 2.4) * 0.95;      // (of a house too far off for its windows: most show next to nothing, a few are bright)
    if (hk != 12.0 && wide > 1.0 && hpx > 2.2) {             // from afar: a grey of so much glass, and so much of it lit
      float some = hk == 13.0 ? 0.16 : hk == 2.0 ? 0.155 : 0.06, lit1 = litFar; some *= step(0.0, hp.y) * step(hp.y, tall);
      alb = mix(alb, vec3(0.03, 0.034, 0.04), some); gloss = 0.6 * some; townGlow = some * lit1 * (hk == 13.0 ? 0.15 : 0.75); townShine = mix(vec3(1.0, 0.36, 0.09), vec3(1.0, 0.74, 0.46), TH(vec2(hs, 1.1)));
    } else if (hk != 12.0 && wide > 1.0) {
      // windows: so many bays to a wall, a floor every 2.75 metres; sashes, frames, sills, a door, a shop
      bool high1 = hk == 13.0; float rare = hk == 3.0 ? 0.62 : hk == 9.0 ? 0.58 : 0.07, storey = high1 ? 100.0 : 2.75, bays = max(1.0, floor(wide / (high1 ? 3.3 : hk == 2.0 ? 2.35 + 0.8 * TH(vec2(hs, 1.7)) : 3.9))), bp = wide / bays, ib = floor(hp.x / bp), fl = floor(max(hp.y, 0.0) / storey), fx = (fract(hp.x / bp) - 0.5) * bp, fy = hp.y - fl * storey;
      vec2 id = vec2(ib, fl) + floor(hs * 991.0) + (hk == 3.0 ? 40.0 : 0.0) + floor(Ng.x * 3.0 + 0.37) * 17.0; float h1 = TH(id), h2 = TH(id + 31.7), h3 = TH(id * 1.7 + 5.1);
      vec2 size1 = high1 ? vec2(0.55, max(tall, 1.0) * 0.29) : vec2(0.40 + 0.16 * TH(vec2(hs, 9.1)), 0.58 + 0.13 * TH(vec2(hs, 4.4))); float mid1 = high1 ? tall * 0.52 : 1.64;
      float there = step(rare, h1) * step((fl + 1.0) * storey * (high1 ? 0.0 : 1.0), tall + 0.45) * step(0.0, hp.y), isDoor = front * step(fl, 0.5) * step(abs(ib - floor(TH(vec2(hs, 6.6)) * bays)), 0.5) * step(0.0, hp.y);
      vec2 q = vec2(fx, fy - mid1); float arch = high1 ? max(length(vec2(q.x, max(q.y - size1.y + 0.55, 0.0))) - 0.55, 0.0) * 2.0 : 0.0;
      float farK = smoothstep(1.0, 2.2, hpx), pane = mix(TC(abs(q) - size1 + arch, hw), 4.0 * size1.x * size1.y / (bp * (high1 ? max(tall, 1.0) : storey)), farK), rim = mix(TC(abs(q) - size1 - 0.11 + arch, hw), 0.0, farK), sill = TC(abs(q - vec2(0.0, -size1.y - 0.13)) - vec2(size1.x + 0.14, 0.05), hw) * (1.0 - farK);
      there = mix(there, (1.0 - rare) * step(hp.y, tall), farK * (high1 ? 0.0 : 1.0));
      vec3 frame = TH(vec2(hs, 2.2)) < 0.72 ? vec3(0.62, 0.62, 0.60) : TH(vec2(hs, 7.7)) < 0.5 ? vec3(0.07, 0.10, 0.09) : vec3(0.10, 0.09, 0.08);
      float litShare = (0.09 + 0.66 * TH(vec2(hs, 12.9)) * TH(vec2(hs, 12.9))) * (fl < 0.5 ? 1.35 : 0.85), when = floor(uTime / 210.0 + h3), on1 = step(fract(TH(id + when * 3.7) + h2), litShare); on1 = mix(on1, litFar, farK);      // (more of them downstairs, where people sit)
      float stair1 = step(28.0, wide) * step(11.5, tall) * step(abs(mod(ib, 6.0) - 2.0), 0.5) * (1.0 - farK); on1 = max(on1, stair1);      // (and the stairs of a block of flats all night, one above the other)
      if (shop > 0.5 && fl < 0.5) {                          // a shop: glass from the knee to the lintel, a board with its name over it
        vec2 s1 = vec2(fx, fy - 1.42); float glass1 = mix(TC(abs(s1) - vec2(bp * 0.5 - 0.16, 0.86), hw), 0.5, farK) * step(0.0, hp.y), board = clamp((0.26 - abs(fy - 2.58)) / hw.y + 0.5, 0.0, 1.0);
        vec3 paint = mix(mix(vec3(0.04, 0.10, 0.09), vec3(0.24, 0.035, 0.03), step(0.33, hs)), vec3(0.05, 0.07, 0.16), step(0.66, hs));
        alb = mix(alb, paint * (0.8 + 0.4 * grit), step(fy, 2.85) * step(0.0, hp.y)); alb = mix(alb, paint * 1.6, board * 0.6);
        float letters = board * step(0.45, TH(vec2(floor(hp.x / 0.21), hs))) * step(abs(fract(hp.x / wide) - 0.5), 0.3) * step(abs(fy - 2.58), 0.13) * (1.0 - smoothstep(0.08, 0.25, hpx)); alb = mix(alb, vec3(0.50, 0.44, 0.30), letters);
        alb = mix(alb, mix(vec3(0.05, 0.05, 0.05), vec3(0.20, 0.15, 0.11), step(0.5, TH(floor(hp * vec2(2.2, 2.6)) + hs)) * (1.0 - smoothstep(0.15, 0.5, hpx))), glass1); gloss = glass1; townGlow = glass1 * mix(0.04, 0.36, step(0.26, TH(vec2(hs, 21.0)))) * (0.45 + 0.75 * TH(floor(hp * vec2(1.1, 1.6)) + hs) * (1.0 - farK) + 0.4 * farK) * (0.6 + 0.4 * fy); townShine = mix(vec3(1.0, 0.62, 0.28), vec3(1.0, 0.84, 0.62), TH(vec2(hs, 23.0)));
      } else if (isDoor > 0.5 && hk == 2.0) {
        vec2 q2 = vec2(fx, fy - 1.03); float door = TC(abs(q2) - vec2(0.46, 1.03), hw), jamb = TC(abs(q2) - vec2(0.60, 1.17), hw), light1 = TC(abs(vec2(fx, fy - 1.86)) - vec2(0.36, 0.13), hw); h1 = TH(vec2(hs, 14.4));
        alb = mix(alb, frame, jamb); alb = mix(alb, h1 < 0.25 ? vec3(0.22, 0.025, 0.02) : h1 < 0.5 ? vec3(0.02, 0.07, 0.05) : h1 < 0.75 ? vec3(0.03, 0.055, 0.14) : vec3(0.05, 0.045, 0.04), door); alb = mix(alb, vec3(0.03), light1); townGlow = light1 * 0.9 * step(0.4, h2);
      } else {
        alb = mix(alb, frame, max(rim, sill) * there); float cut = max(clamp((0.028 - abs(q.x)) / hw.x + 0.5, 0.0, 1.0) * min(1.0, 0.06 / hw.x), clamp((0.028 - abs(high1 ? mod(q.y, 0.9) - 0.45 : q.y)) / hw.y + 0.5, 0.0, 1.0) * min(1.0, 0.06 / hw.y)) * (1.0 - farK);
        float hang = step(0.35, h2) * step(size1.x * (0.35 + 0.5 * h3), abs(q.x)) * (1.0 - farK) * (high1 ? 0.0 : 1.0);      // (curtains, drawn back)
        vec3 inside = mix(vec3(0.022, 0.026, 0.030), mix(vec3(0.34, 0.32, 0.28), vec3(0.20, 0.10, 0.08), step(0.8, h3)), 0.8 * hang);
        pane *= there; alb = mix(alb, mix(inside, frame, cut), pane); gloss = pane * (1.0 - cut) * 0.9;
        alb *= 1.0 - 0.30 * there * clamp(1.0 - abs(q.x) / (size1.x + 0.1), 0.0, 1.0) * smoothstep(-size1.y - 1.3, -size1.y - 0.15, q.y) * step(q.y, -size1.y - 0.15) * run * (1.0 - farK);      // (what has run down from the sill)
        townGlow = pane * (1.0 - cut) * on1 * mix(0.17 + 1.05 * h1 * h1 * h1, 0.30, stair1) * mix(1.0, 0.45, hang) * (0.75 + 0.35 * q.y) * (high1 ? 0.35 : 1.0);
        float warm1 = fract(h3 * 7.31 + hs); townShine = h3 > 0.95 ? vec3(0.42, 0.62, 1.0) : stair1 > 0.5 ? vec3(0.95, 0.92, 0.70) : warm1 < 0.14 ? vec3(0.95, 0.20, 0.05) : warm1 > 0.88 ? vec3(0.86, 0.93, 1.0) : mix(vec3(1.0, 0.33, 0.075), vec3(1.0, 0.72, 0.42), h2);      // (a red shade, a cold tube in a kitchen, and every lamp between)
      }
    }
    if (flood1 > 0.5 && townGlow < 0.03) { townGlow = 0.34 * smoothstep(-0.5, 1.5, hp.y) * exp(-max(hp.y, 0.0) / 8.0) * (0.55 + 0.45 * cos(hp.x * 1.5)) + 0.03 * smoothstep(26.0, 8.0, hp.y); townShine = alb * vec3(1.75, 1.18, 0.62); }
  } else if (hk == 5.0) {                                    // ---- a tree: the picture, lit as if it were round (as around.js and trees.js do)
    float bush = step(abs(floor(vTint.a) - 3.0), 0.5); vec4 pic1 = texture2D(uPics, vec2(vHouse.z * 0.8333333, vHouse.y * mix(0.985, 0.49, bush) + 0.004));
    if (pic1.a < mix(0.42, 0.28, smoothstep(300.0, 1200.0, dist))) discard;
    vec3 in2 = normalize(vec3(rd.x, 0.0, rd.z) + 1e-5); vec3 c5 = pic1.rgb * pic1.rgb * 10.0; float l = min(0.12 + 0.30 * dot(c5, vec3(0.2126, 0.7152, 0.0722)), 0.95);
    Ng = normalize(vec3(-in2.z, 0.0, in2.x) * (vHouse.x * 1.1 + (l - 0.4) * 0.9) + vec3(0.0, 0.30 + 0.9 * l, 0.0) - in2 * 0.5);
    alb = dot(vTint.rgb, vec3(0.2126, 0.7152, 0.0722)) * 1.20 * c5; townSun = (0.30 + 1.25 * l) * mix(0.55, 1.0, smoothstep(0.0, 0.45, vHouse.y)) * mix(0.38, 1.0, smoothstep(0.02, 0.32, uSunDir.y)); townOpen = (0.22 + 1.15 * l) * mix(0.45, 1.0, smoothstep(0.0, 0.6, vHouse.y)); glow = 0.0;
  } else if (hk == 6.0) {                                    // ---- cars
    alb = vTint.rgb * (0.88 + 0.2 * fine); gloss = 0.35; float L = hz * 0.1;
    if (L > 2.5 && Ng.y < 0.5) {
      vec2 q = vec2(min(abs(hp.x - 0.19 * L), abs(hp.x - 0.80 * L)), hp.y - 0.12); float r = length(q); alb = mix(alb, vec3(0.012), clamp((0.37 - r) / hpx + 0.5, 0.0, 1.0)); alb = mix(alb, vec3(0.20), 0.8 * clamp((0.19 - r) / hpx + 0.5, 0.0, 1.0));
      alb *= 1.0 - 0.6 * clamp((0.012 - abs(hp.x - 0.5 * L)) / hw.x + 0.5, 0.0, 1.0) * min(1.0, 0.024 / hw.x);
    } else if (Ng.y < 0.5) { alb = mix(alb, vec3(0.05), TC(abs(vec2(hp.x - 0.87, hp.y - 0.12)) - vec2(0.9, 0.10), hw)); alb = mix(alb, vec3(0.30, 0.02, 0.015), TC(vec2(abs(abs(hp.x - 0.87) - 0.66), abs(hp.y - 0.44)) - vec2(0.13, 0.08), hw)); }
    if (hp.y > 1.0 && Ng.y < 0.5) { float g1 = clamp((0.34 - abs(hp.y - 1.34)) / hw.y + 0.5, 0.0, 1.0) * (L > 2.5 ? clamp((hp.x - 0.70 * L) / hw.x, 0.0, 1.0) : 1.0); alb = mix(alb, vec3(0.02, 0.025, 0.03), g1); gloss = mix(gloss, 1.0, g1); }
    alb = mix(alb, vec3(0.10, 0.085, 0.065), 0.35 * smoothstep(0.35, 0.0, hp.y) * step(Ng.y, 0.5)); glow = 0.0;
  } else if (hk == 7.0) { float n1 = textureLod(uNoise, vec2(vWorld.x + vWorld.y, vWorld.z - vWorld.y) / 0.9, log2(hpx * 280.0)).g, n2 = textureLod(uNoise, vWorld.xz / 3.0, log2(hpx * 85.0)).r; alb = vTint.rgb * (0.30 + 1.3 * n1) * (0.6 + 0.8 * n2) * mix(0.40, 1.0, smoothstep(0.3, 2.2, vWorld.y + n2)); Ng = normalize(Ng + (vec3(n1, n2, n1 * n2 * 2.0) - 0.5) * 1.2); glow = 0.0;      // ---- net
  } else if (hk == 10.0) {                                   // ---- a boat's side: weed at the water, red below, a white line, rust from the scuppers, a dark strake
    float free1 = hz * 0.1, run = textureLod(uNoise, vec2(hp.x / 2.9 + hs * 9.0, hp.y / 21.0), log2(hw.x * 88.0)).r, soft = textureLod(uNoise, hp / 5.0 + hs, log2(hpx * 51.0)).r, k = min(free1 / 1.9, 1.0);
    alb = vTint.rgb * (0.74 + 0.5 * soft); alb = mix(alb, vec3(0.15, 0.062, 0.03), 0.75 * smoothstep(0.53, 0.70, run + 0.06 * (free1 - hp.y)) * k);
    alb = mix(alb, vec3(0.42, 0.42, 0.39), clamp((0.05 * k - abs(hp.y - 0.40 * k)) / hw.y + 0.5, 0.0, 1.0) * min(1.0, 0.1 / hw.y)); alb = mix(alb, vec3(0.13, 0.035, 0.026) * (0.6 + 0.8 * soft), clamp((0.34 * k - hp.y) / hw.y + 0.5, 0.0, 1.0));
    alb = mix(alb, vec3(0.025, 0.034, 0.018), 0.8 * smoothstep(0.22, 0.0, hp.y + 0.2 * (soft - 0.5))); alb = mix(alb, vec3(0.05, 0.045, 0.04), 0.8 * clamp((0.09 * k - abs(hp.y - free1 + 0.28 * k)) / hw.y + 0.5, 0.0, 1.0) * min(1.0, 0.18 / hw.y)); gloss = 0.16; glow = 0.0;
  } else if (hk == 11.0) { alb = vTint.rgb * (0.80 + 0.3 * sin(hp.x * 9.0 + hp.y * 2.0)); glow = 0.0;
  } else if (hk == 14.0) {                                   // ---- glass (and the clock)
    alb = vTint.rgb; gloss = 0.9; glow = 0.0;
    if (hz == 5.0) { float r = length(hp), a1 = atan(hp.x, hp.y); alb = mix(vec3(0.30, 0.29, 0.26), vec3(0.55, 0.54, 0.50), clamp((0.90 - r) / hpx + 0.5, 0.0, 1.0)); alb = mix(alb, vec3(0.03), step(0.70, r) * step(r, 0.86) * step(0.93, cos(a1 * 12.0))); alb = mix(alb, vec3(0.03), max(TC(abs(hp - vec2(0.0, 0.26)) - vec2(0.045, 0.32), hw), TC(abs(vec2(hp.x * 0.8 + hp.y * 0.6, hp.y * 0.8 - hp.x * 0.6) - vec2(0.18, 0.0)) - vec2(0.24, 0.05), hw))); gloss = 0.1; townGlow = 0.45 * step(r, 0.9); townShine = vec3(1.0, 0.85, 0.6); }
    else townGlow = 0.35 * step(0.35, hs) * step(1.5, vTint.a);
  } else if (hk == 17.0) {                                   // ---- a path trodden or driven over the grass: metres along it and across it, no edge anywhere, green down the middle of a cart track (snow, if its colour is a cold one)
    float half1 = hz * 0.1, n1 = textureLod(uNoise, hp / 9.0 + hs * 7.0, log2(hpx * 28.0)).r, n2 = textureLod(uNoise, hp.yx / 2.6 + hs * 3.0, log2(hpx * 98.0)).g, off1 = abs(hp.y);
    alb = vTint.rgb * (0.52 + 0.62 * n1 + 0.40 * n2); alb = mix(alb, (vTint.b > vTint.r ? vec3(0.420, 0.440, 0.480) : vec3(0.062, 0.080, 0.030)) * (0.6 + 0.8 * n2), 0.85 * step(1.2, half1) * smoothstep(0.42, 0.16, off1 + 0.5 * (n1 - 0.5)) * smoothstep(0.35, 0.55, n1 + 0.3 * n2));
    townThin = smoothstep(0.0, 0.35 + hpx, half1 - off1 + (0.35 + 0.6 * half1) * (n1 - 0.55) + 0.5 * (n2 - 0.5)) * min(1.0, 1.6 * half1 / max(hpx, 0.01)) * 0.92; glow = 0.0; townSun = townOpen = 1.0;
    if (vTint.b > vTint.r) { float over1 = textureLod(uNoise, vec2(hp.x / 61.0 + 0.021 * hp.y, hp.y / 23.0) + hs, log2(hpx * 5.0)).r; townThin *= 1.0 - 0.88 * smoothstep(0.47, 0.60, over1 + 0.22 * (n1 - 0.5) + 0.05 * smoothstep(0.4, 1.0, off1 / max(half1, 0.5))); }      // (in the snow the wind lays tongues of it across the way, most from its edges: unbroken it was a grey ribbon, round 38)
    if (townThin < 0.01) discard;
  } else if (hk == 19.0) {                                   // ---- painted steel: seams, rust under them, dirt; with a number a girder of that height, open between its bars
    float run = textureLod(uNoise, vec2(hp.x / 5.0 + hs * 17.0, hp.y / 23.0), log2(hw.x * 51.0)).r, soft = textureLod(uNoise, hp / 7.0 + hs * 3.0, log2(hpx * 37.0)).g; vec2 e = abs(fract(hp / 4.6 + 0.5) - 0.5) * 4.6;
    alb = vTint.rgb * (0.66 + 0.42 * soft + 0.26 * run) * (1.0 - 0.35 * clamp((0.03 - min(e.x, e.y)) / hpx + 0.5, 0.0, 1.0) * min(1.0, 0.06 / hpx)); alb = mix(alb, vec3(0.13, 0.060, 0.032) * (0.7 + 0.6 * soft), 0.75 * smoothstep(0.55, 0.70, run + 0.12 * hs)); gloss = 0.12; glow = 0.0;
    if (hz < -0.5) townThin = clamp((0.05 - abs(hp.y)) / hw.y + 0.5, 0.0, 1.0) * min(1.0, 0.16 / hw.y);      // (a wire: drawn on a ribbon wider than itself, so that it grows faint far off instead of falling into dots)
    else if (hz > 1.0) {                                     // (chords, posts and one slanting bar to each bay; from afar as much of it as there is steel)
      float H = hz * 0.1, bay1 = abs(fract(hp.x / H) - 0.5) * H, slant = abs(abs(fract(hp.x / (2.0 * H)) - 0.5) * 2.0 * H - hp.y) * 0.707, bar = max(max(clamp((0.16 - min(hp.y, H - hp.y)) / hpx + 0.5, 0.0, 1.0), clamp((0.10 - (0.5 * H - bay1)) / hpx + 0.5, 0.0, 1.0)), clamp((0.10 - slant) / hpx + 0.5, 0.0, 1.0));
      townThin = mix(bar, min(0.42, 1.7 / H), smoothstep(0.25, 0.9, hpx)); if (townThin < 0.02) discard;      // (a tall bay is mostly air: a derrick far off is not a yellow box)
    }
  } else {                                                   // ---- ribbed steel: containers, halls, plastic boxes
    float run = textureLod(uNoise, vec2(hp.x / 2.3 + hs * 17.0, hp.y / 29.0), log2(hw.x * 111.0)).r, soft = textureLod(uNoise, hp / 6.0 + hs * 3.0, log2(hpx * 43.0)).r, rib = hp.x * 22.4;
    alb = vTint.rgb * (0.72 + 0.34 * soft + 0.22 * run); Ng = normalize(Ng + 0.7 * cos(rib) * vec3(-Ng.z, 0.0, Ng.x) * (1.0 - smoothstep(0.04, 0.14, hw.x)) * step(abs(Ng.y), 0.5)); alb *= 1.0 - 0.28 * smoothstep(0.2, 1.0, sin(rib)) * (1.0 - smoothstep(0.05, 0.16, hw.x));
    alb = mix(alb, vec3(0.16, 0.068, 0.033) * (0.7 + 0.6 * soft), 0.85 * smoothstep(0.56, 0.72, run + 0.08 * hs) * 1.0); alb *= mix(0.60, 1.0, smoothstep(0.0, 0.7, hp.y)); glow = 0.0;
  }
`;
// after its light is worked out: glass and paint that mirror the sky, and the street lamps on it
export const TOWN_LIGHT = /* glsl */`
  if (gloss > 0.01) {
    vec3 n1 = dot(Ng, rd) > 0.0 ? -Ng : Ng, r = reflect(rd, n1); float f = gloss * (0.05 + 0.95 * pow(max(1.0 - abs(dot(n1, rd)), 0.0), 5.0));
    col = mix(col, skyLut(normalize(vec3(r.x, abs(r.y) + 0.02, r.z))) * mix(0.35, 1.0, smoothstep(-0.05, 0.15, r.y)), f) + min(f * 6.0, 1.0) * sunE * sun * 0.35 * pow(max(dot(r, uSunDir), 0.0), 240.0);
  }
  if (uLamps > 4.8) { float dark1 = smoothstep(4.8, 6.6, uLamps); col *= 1.0 - 0.40 * dark1; glow *= 1.0 + 1.1 * dark1; }      // (by night an eye, or a camera, set for lit windows sees roofs and walls as dark shapes: pale grey in the moon, the whole town looked like a model of one with its lamps on)
  if (uLamps > 0.05 && townLamp > 0.004) col += alb * LAMPLIGHT * (townLamp * uLamps * 0.34 * (0.45 + 0.55 * max(Ng.y, 0.0)));
`;
// ---- the ground of a town, where the land's shader paints it (t: metres along the shore and inland)
export const TOWN_GROUND = /* glsl */`
      vec2 t = townUV(vHome); vec4 plan = townPlan(t, metre); float sd = plan.b * 16.0 - 6.0 + 0.5 * (fine - 0.5), e1 = max(metre, 0.08);
      vec2 plot = floor(vec2(t.x + 3.0 * mid, t.y) / vec2(9.5, 13.0)); float own1 = fract(sin(dot(plot, vec2(12.99, 78.23))) * 43758.5453), wear1 = textureLod(uNoise, p / 13.0, log2(max(metre, 0.05) * 20.0)).r;
      float street = clamp(0.5 - sd / e1, 0.0, 1.0), kerb = clamp((0.17 + 0.5 * e1 - abs(sd - 0.05)) / e1, 0.0, 1.0) * min(1.0, 0.34 / e1), walk = clamp(0.5 - (sd - 1.45) / e1, 0.0, 1.0);
      vec3 yard = vec3(0.0), tar = vec3(0.0);
      if (street < 0.99) {
        vec3 grass = mix(vec3(0.050, 0.075, 0.024), vec3(0.105, 0.110, 0.045), smoothstep(0.35, 0.65, wear1)) * (0.55 + 0.9 * soil.g), bare1 = mix(vec3(0.165, 0.150, 0.125), vec3(0.095, 0.080, 0.062), smoothstep(0.4, 0.62, wear1)) * (0.6 + 0.8 * soil.g);
        yard = mix(grass, bare1, clamp(0.7 * step(0.84, own1) + smoothstep(0.60, 0.78, mid + 0.35 * tuft), 0.0, 1.0) * 0.8);
        yard = mix(yard, vec3(0.20, 0.19, 0.17) * (0.7 + 0.5 * wear1), step(0.93, own1) * 0.7);
        // (gardens: a lawn that is mown here, rough grass next door, rows of cabbages and beans, and between them a hedge, a wall or nothing at all. One green all over, the houses stood about on a meadow)
        if (t.y > 46.0 && e1 < 3.0) {
          vec2 pf = fract(vec2(t.x + 3.0 * mid, t.y) / vec2(9.5, 13.0)), pe = (0.5 - abs(pf - 0.5)) * vec2(9.5, 13.0); float line2 = min(pe.x, pe.y) + 0.5 * (fine - 0.5), who2 = fract(own1 * 37.7), near2 = 1.0 - smoothstep(1.2, 3.0, e1);
          yard = mix(yard, vec3(0.058, 0.098, 0.028) * (0.80 + 0.40 * wear1), 0.75 * step(who2, 0.42) * smoothstep(0.3, 1.0, line2) * near2);
          float bed2 = step(0.74, who2) * smoothstep(0.8, 1.1, line2) * step(pf.y, 0.62) * near2; yard = mix(yard, mix(vec3(0.088, 0.064, 0.044), mix(vec3(0.040, 0.078, 0.022), vec3(0.085, 0.110, 0.040), step(0.5, fract(own1 * 91.0))), mix(0.55, smoothstep(0.35, 0.55, abs(fract(t.x / 1.3) - 0.5) * 2.0), 1.0 - smoothstep(0.4, 1.0, e1))) * (0.7 + 0.6 * soil.g), 0.85 * bed2);
          float hedge2 = clamp((0.42 - line2) / e1 + 0.5, 0.0, 1.0) * min(1.0, 0.85 / e1) * step(0.30, fract(own1 * 7.9)) * near2; yard = mix(yard, fract(own1 * 7.9) < 0.72 ? vec3(0.022, 0.036, 0.013) * (0.6 + 0.9 * soil.g) : vec3(0.215, 0.200, 0.175) * (0.6 + 0.7 * soil.b), 0.9 * hedge2);
        }
        if (t.y < 44.0) yard = mix(yard, mix(vec3(0.185, 0.176, 0.160), vec3(0.150, 0.135, 0.115), smoothstep(0.42, 0.60, wear1)) * (0.62 + 0.70 * soil.g), smoothstep(43.0, 40.0, t.y) * smoothstep(10.0, 18.0, t.y) * (0.90 - 0.85 * smoothstep(0.44, 0.52, textureLod(uNoise, p / 83.0 + 0.6, log2(max(metre, 0.05) * 3.0)).g)));      // (between the front and the quay: gravel, trodden hard, a bed of grass here and there)
        vec2 pitch = abs(t - vec2(${FIELD.u}.0, ${FIELD.v}.0)); float play = clamp((0.5 * ${FIELD.w}.0 - pitch.x) / e1 + 0.5, 0.0, 1.0) * clamp((0.5 * ${FIELD.d}.0 - pitch.y) / e1 + 0.5, 0.0, 1.0);      // (the school's playing field: mown in lanes, worn before the goals, its lines gone over with lime)
        if (play > 0.0) {
          vec2 in1 = vec2(38.0, 22.0) - pitch; float box1 = max(pitch.x < 38.2 && pitch.y < 22.2 ? 1.0 : 0.0, 0.0), line1 = max(max(1.0 - abs(min(in1.x, in1.y)) / (0.07 + 0.5 * e1), 1.0 - pitch.x / (0.07 + 0.5 * e1)), max(1.0 - abs(length(t - vec2(${FIELD.u}.0, ${FIELD.v}.0)) - 6.0) / (0.07 + 0.5 * e1), 1.0 - abs(max(27.0 - pitch.x, pitch.y - 11.0)) / (0.07 + 0.5 * e1)));
          vec3 mown = vec3(0.062, 0.098, 0.028) * (0.72 + 0.5 * wear1) * (1.0 + 0.13 * sign(sin(t.x * 0.58)) * (1.0 - smoothstep(3.0, 8.0, metre))); mown = mix(mown, vec3(0.150, 0.125, 0.085) * (0.7 + 0.6 * soil.g), 0.75 * smoothstep(0.55, 0.15, length((pitch - vec2(35.0, 0.0)) / vec2(9.0, 7.0)) + 0.6 * (wear1 - 0.5)));
          yard = mix(yard, mix(mown, vec3(0.42, 0.43, 0.38), box1 * clamp(line1, 0.0, 1.0) * min(1.0, 0.16 / e1) * (0.5 + 0.5 * wear1)), play);
        }
        yard = mix(yard, vec3(0.200, 0.190, 0.172) * (0.66 + 0.62 * wear1), walk);
      }
      if (street > 0.01) {
        float patch1 = smoothstep(0.57, 0.60, textureLod(uNoise, p.yx / 47.0, log2(max(metre, 0.05) * 5.5)).b);      // (where the road has been dug up and laid again)
        tar = vec3(0.112, 0.109, 0.104) * (0.62 + 0.72 * wear1) * mix(1.0, 0.68, patch1) * (1.0 + 0.22 * smoothstep(-1.0, -2.2, sd));      // (forty years of sun and salt have bleached it: as black as new tar the harbour road was a hole in the town)
      }
      { float off1 = smoothstep(1.2, 3.6, metre); tar *= 1.0 + 0.62 * off1; yard *= mix(vec3(1.0), vec3(0.80, 0.95, 0.72), off1 * smoothstep(40.0, 48.0, t.y)); }      // (from high up a street is a pale thread between dark gardens)
      vec3 laid = mix(mix(yard, tar, street), vec3(0.27, 0.26, 0.24), kerb * 0.75);
      float far1 = smoothstep(5.0, 9.4, sd + 3.0 * (mid - 0.5)) * smoothstep(44.0, 60.0, t.y) * (1.0 - step(length(max(abs(t - vec2(${FIELD.u}.0, ${FIELD.v}.0)) - vec2(${FIELD.w / 2}.0, ${FIELD.d / 2}.0), 0.0)), 1.0));      // (behind the last yards the hill's own grass begins, so the town has no ruled edge)
      alb = mix(alb, laid * (0.85 + 0.3 * fine), max(town * (1.0 - 0.9 * far1), street * step(1.0, h))); paved = 0.8 * max(town * 0.7, street);
      townSun = plan.r; townOpen = plan.g; townLamp = plan.a * (1.0 - smoothstep(4.0, 9.0, metre) * 0.4);
`;
