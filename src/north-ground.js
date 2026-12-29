// What the ground of Hoarfell is made of, for the land's shader (LAND_FRAG in scenery.js, `#ifdef NORTH`): old grey stone in one piece from foot to crest, beds that show only here and there and dip another way on every mountain, chimneys,
// water that has run out of the joints and frozen there; and snow that lies where the stone gives it a hold, cut by the wind (NORTH, round 37; round 12 had level brown lines over every wall). Words of a shader alone: it runs in Node too.

// Which bed of the rock a point lies in (metres; one bed is some 40): folded, and broken by faults. Before ROCK, which asks `strata` where its seams are to be torn.
import { TOWN, THOLE } from './north.js';
import { BOULDERS } from './land-worn.js';
const f1 = v => v.toFixed(4), frame = t => `vec4(${f1(t.x)}, ${f1(t.z)}, ${f1(Math.sin(t.inland))}, ${f1(-Math.cos(t.inland))})`;

// Where people live the snow is trodden: streets with the ploughed snow thrown up beside them, lanes across, yards. Candle Bay has its rows of houses every 38 m from 34 m inland on and its lamps 16 m behind each (north-built.js: buildNorth, northLamps);
// Thole's houses stand round a green. `trod9` how much, `rut9` the wheels' ways in it, `bank9` the heaps beside; `glow9` what the lamps throw on it
export const NORTH_PARS = /* glsl */`
uniform float uLamps, uCandle;             // (uCandle 0: Candle Bay has put its lamps out)
#define CANDLE_BAY ${frame(TOWN)}
#define THOLE_AT ${frame(THOLE)}
// how far a place is in the shelter of the Long Sound, 0 to 1 (its line is nearly straight: metres along it, metres beside it)
float sound9(vec2 at) { vec2 d = at - vec2(-3600.0, 3100.0); return smoothstep(100.0, 700.0, dot(d, vec2(0.821, -0.571))) * smoothstep(1350.0, 1050.0, abs(dot(d, vec2(0.571, 0.821)) - 150.0)); }
${BOULDERS}vec2 inTown9(vec4 t, vec2 at) { vec2 d = at - t.xy; return vec2(dot(d, t.zw), dot(d, vec2(-t.w, t.z))); }
`;
export const NORTH_BEDS = /* glsl */`
    float slip9 = fract(sin(floor((dot(p, vec2(0.80, 0.60)) + 0.42 * vWorld.y) / 760.0 + 1.1 * (mid - 0.5) + 1.7 * big) * 12.9898) * 437.5453);
    bed9 = vWorld.y + vFold + 46.0 * (mid - 0.5) + 170.0 * slip9;
    strata = textureLod(uNoise, vec2((p.x + p.y) / 1300.0, bed9 / 121.0), far + 1.1).r;
`;

// What runs down a face, and whether snow lies deep there whatever the stone under it is like: then nothing at all is asked of the stone (round 39: three looks and four hundred sums at every such point of a snowy slope)
export const NORTH_HOLD = /* glsl */`
  // (metres along the face: by one of two level ways, whichever runs along it; and between the two both, or the seam is seen as a cut)
  float turn9 = Ng.x * Ng.x + (mid - 0.5) * 0.9 * steep - Ng.z * Ng.z, over9 = turn9 > 0.0 ? p.y : p.x + 700.0;
  // (what runs down a face from top to bottom: gullies, g)
  vec4 down9 = vec4(0.5); if (steep > 0.14) {
    vec2 to9 = vec2((46.0 * (mid - 0.5) + 30.0 * sin(vWorld.y / 95.0 + 9.0 * big)) / 350.0, vWorld.y / 1900.0 + 0.13); down9 = textureLod(uNoise, vec2(over9 / 350.0, 0.0) + to9, (lodM - 0.321928));
    float both9 = 0.5 - 0.5 * smoothstep(0.0, 0.10, abs(turn9)); if (both9 > 0.0) down9 = mix(down9, textureLod(uNoise, vec2((turn9 > 0.0 ? p.x + 700.0 : p.y) / 350.0, 0.0) + to9, (lodM - 0.321928)), both9);
  }
  if (0.31 - steep - 0.23 * (mid - 0.5) - 0.14 * (vHeath - 0.5) + 0.62 * (down9.g - 0.5) - 0.07 * spur > 0.19 && h > 9.0) rocky = 0.0;
`;

export const NORTH_GROUND = /* glsl */`
  // the cold north: snow wherever the ground is not too steep to hold it, dark stone where it is and along the water; and ice, white on top, blue where it has broken off, cut across by cracks
  {
    // the wind has one way over all the mountains: along it and across it
    vec2 wind9 = vec2(dot(p, vec2(0.80, 0.60)), dot(p, vec2(-0.60, 0.80)) + 14.0 * (mid - 0.5) + 210.0 * (big - 0.5) + 60.0 * (heathN - 0.5)), sun9 = vec2(dot(uSunAz, vec2(0.80, 0.60)), dot(uSunAz, vec2(-0.60, 0.80)));
    float streak = 0.5; if (metres > 0.7 || vIce > 0.0) streak = textureLod(uNoise, wind9 / vec2(290.0, 83.0), (lodM + 1.62)).g; if (vIce == 0.0 && metres < 1.4) streak = mix(0.5, streak, smoothstep(0.7, 1.4, metres));      // (from close by nothing asks for it)
    float wall9 = smoothstep(0.24, 0.46, steep);
    // most of a wall is one stone from end to end: the beds come through here and there
    float lift9 = 0.0, beds9 = 0.0, runs9 = 0.5, seep9 = 0.0, fall9 = 0.0, chimney9 = 0.0;
    vec3 stone = mix(vec3(0.058, 0.066, 0.079), vec3(0.136, 0.149, 0.168), clamp(0.5 + 1.3 * (mid - 0.5) + 1.2 * (heathN - 0.5) + 0.5 * (big - 0.5), 0.0, 1.0));
    if (rocky > 0.01) {
      float solid9 = smoothstep(0.36, 0.54, 0.60 * heathN + 0.40 * vSlow.y + 0.30 * (mid - 0.5));
      beds9 = 1.0 - solid9; float calm8 = solid9 * smoothstep(0.20, 1.10, metres); cut *= 1.0 - 0.45 * calm8 * wall9; crag *= 1.0 - 0.35 * calm8;      // (from close by it has all its facets)
     
      stone *= (1.0 + (1.55 - 1.30 * solid9) * (strata - 0.5)) * clamp(1.0 + 1.35 * crag, 0.25, 2.0);
      if (steep > 0.22) {
        // (what seeps out of a joint runs straight down from it, in tongues that end one after the other: black in one place, frozen in another to a curtain of blue ice)
        float joint9 = (bed9 + 55.0 * (fine - 0.5) + 70.0 * (heathN - 0.5)) / 212.0, from9 = fract(joint9), own9 = fract(sin(floor(joint9) * 78.233 + floor(over9 / 390.0 + 0.8 * mid)) * 4375.5453);
        runs9 = textureLod(uNoise, vec2((over9 + 9.0 * (fine - 0.5) + 7.5 * sin(vWorld.y / 31.0 + 6.0 * mid + 40.0 * own9)) / 97.0 + own9, vWorld.y / 2300.0), (lodM + 1.40)).r;
        if (runs9 > 0.49) {
          float under9 = smoothstep(0.0, 0.80, from9) * (1.0 - smoothstep(0.90, 0.99, from9 + 0.12 * (fine - 0.5))), crisp9 = mix(0.022, 0.075, smoothstep(0.2, 1.8, metres)), wet9 = smoothstep(0.69 - 0.17 * from9, 0.69 - 0.17 * from9 + crisp9, runs9 + 0.05 * (fine - 0.5)) * under9 * wall9;
          float cold9 = smoothstep(0.62, 0.70, own9 - 0.35 * spur); fall9 = wet9 * cold9 * smoothstep(950.0, 700.0, h); seep9 = wet9 * (1.0 - cold9);
        }
        // (and a few deep chimneys go up from bed to bed, dark to their ground)
        if (runs9 < 0.40) chimney9 = (1.0 - smoothstep(0.27, 0.36, runs9 + 0.05 * (fine - 0.5))) * wall9 * smoothstep(0.40, 0.56, down9.r + 0.3 * (heathN - 0.5)) * smoothstep(0.0, 0.14, from9) * smoothstep(1.0, 0.86, from9);
        stone *= (1.0 - 0.52 * seep9) * (1.0 - 0.55 * chimney9) * (0.86 + 0.28 * smoothstep(0.32, 0.66, runs9));
      }
      // (hoar on whatever stands up into the wind, the more the higher)
      if (h > 280.0) { float hoar9 = smoothstep(420.0, 1150.0, h + 260.0 * (mid - 0.5)) * smoothstep(-0.55, 0.50, -dot(Ng.xz, vec2(0.80, 0.60)) + 0.9 * (fine - 0.5) - 0.9 * crag); stone = mix(stone, vec3(0.330, 0.350, 0.385), 0.42 * hoar9); }
      if (fall9 > 0.0) {      // (a curtain of icicles grown together: ribs from top to bottom, blue between them)
        float rib9 = metres < 1.6 ? mix(textureLod(uNoise, vec2((over9 + 2.0 * (fine - 0.5)) / 13.0, vWorld.y / 210.0), (lodM + 4.3)).g, 0.5, smoothstep(0.6, 1.6, metres)) : 0.5;
        stone = mix(stone, mix(vec3(0.190, 0.275, 0.340), vec3(0.520, 0.575, 0.625), smoothstep(0.36, 0.74, 0.45 * runs9 + 0.55 * rib9 + 0.12)) * (0.72 + 0.56 * fine), 0.92 * fall9); lift9 = fall9 * 1.6 * (rib9 - 0.5);
      }
    }
    float trod9 = 0.0, rut9 = 0.0, bank9 = 0.0;
    if (h > 2.5 && h < 180.0 && steep < 0.12) {
      vec2 t9 = inTown9(CANDLE_BAY, vIsle); float soft9 = 0.5 + metres;
      if (abs(t9.x) < 290.0 && abs(t9.y - 85.0) < 150.0) {
        float bend9 = 9.0 * sin(t9.x / 57.0 + 0.8) + 4.0 * sin(t9.x / 23.0); vec2 w9 = t9 + vec2(13.0 * (mid - 0.5), 7.0 * (mid - 0.5) + 1.8 * (fine - 0.5) - bend9 * smoothstep(-6.0, 26.0, t9.y));
        float row9 = clamp(floor((w9.y - 33.0) / 38.0), -1.0, 3.0), way9 = abs(w9.y - 52.0 - 38.0 * row9), half9 = row9 < 0.0 ? 5.2 : 2.6, ends9 = 1.0 - smoothstep(-14.0, 6.0, abs(w9.x) - 222.0 + 25.0 * max(row9, 0.0));
        float lane9 = abs(fract((w9.x + 41.0 * floor((w9.y - 14.0) / 38.0)) / 88.0) - 0.5) * 88.0, up9 = smoothstep(4.0, 12.0, w9.y) * (1.0 - smoothstep(166.0, 172.0, w9.y)) * ends9;
        trod9 = ends9 * (1.0 - smoothstep(half9 - 0.3, half9 + soft9, way9)); rut9 = ends9 * (1.0 - smoothstep(0.25, 0.45 + metres, abs(abs(way9 - (row9 < 0.0 ? 1.8 : 0.0)) - 0.85))) * min(1.0, 0.5 / metres);
        bank9 = ends9 * smoothstep(half9 - 0.2, half9 + 0.8, way9) * (1.0 - smoothstep(half9 + 1.0, half9 + 2.6 + metres, way9)) * (0.35 + 1.1 * smoothstep(0.35, 0.65, fine)) * min(1.0, 1.6 / metres);
        float across9 = up9 * (1.0 - smoothstep(1.1, 1.3 + soft9, lane9)); bank9 *= 1.0 - across9;
        // (the streets higher up are gone over less: half of them the wind has filled again, there only a sledge's way is left)
        float used9 = row9 < 0.0 ? 1.0 : mix(1.0, 0.18 + 0.62 * smoothstep(0.42, 0.60, mid + 0.5 * (fine - 0.5) + 0.16 * (1.0 - 0.6 * row9)), 0.45 + 0.18 * row9); trod9 *= used9; bank9 *= used9; rut9 *= used9; trod9 = max(trod9, across9 * (0.35 + 0.5 * smoothstep(0.40, 0.60, fine)));
        // (yards and wood piles: gone over by many feet, in patches; and the open ground before the quay)
        trod9 = max(trod9, 0.62 * smoothstep(0.50, 0.60, 0.6 * fine + 0.4 * mid + 0.10 * smoothstep(17.0, 9.0, abs(way9 - 18.0))) * smoothstep(-34.0, -20.0, w9.y) * (1.0 - smoothstep(150.0, 176.0, w9.y)) * ends9);
        if (uLamps > 0.05) { float y0 = t9.y - bend9, r9 = clamp(floor((y0 - 31.0) / 38.0), 0.0, 3.0), k9 = t9.x + 150.0 - 26.0 * r9, e9 = k9 - 58.0 * clamp(floor(k9 / 58.0 + 0.5), 0.0, 5.0 - r9), i9 = y0 - 50.0 - 38.0 * r9, q9 = t9.x - 44.0 * clamp(floor(t9.x / 44.0), -3.0, 2.0) - 22.0, z9 = e9 * e9 + i9 * i9 + 55.0, y9 = q9 * q9 + (t9.y + 24.0) * (t9.y + 24.0) + 48.0;
          glow9 = uCandle * (560.0 / (z9 * sqrt(z9)) + 520.0 / (y9 * sqrt(y9)) + 0.035 * ends9 * smoothstep(-60.0, 0.0, t9.y) * (1.0 - smoothstep(150.0, 230.0, t9.y))); }
      } else {
        float round9 = length((inTown9(THOLE_AT, vIsle) - vec2(0.0, -56.0)) * vec2(0.80, 1.10));
        if (round9 < 150.0) trod9 = 0.42 * smoothstep(0.44, 0.66, 0.4 * fine + 0.6 * mid + 0.12 * (1.0 - round9 / 150.0)) * (1.0 - smoothstep(80.0, 145.0, round9 + 30.0 * (mid - 0.5)));      // (gone over by many feet, in patches. Its ways are shapes of their own: north-built.js)
      }
    }
    // snow lies where the stone gives it a hold. On a face it runs down in gullies, wide ones and fingers, the less of them the steeper it is; its edge is asked of every facet's own lean, crisp from near by; and a dusting lies on the ledges of the steepest wall
    float edge9 = mix(0.018, 0.074, smoothstep(0.3, 5.0, max(metres, 0.6 * exp2(far)))), gully = down9.g, torn9 = 0.070 * (streak - 0.5) + 0.052 * cut.y * rocky;      // (nothing here may jump from one triangle to the next, as the finest noise does where the mesh gets steep: a slope that just holds its snow had black bars on it, cut with a ruler)

    float chips9 = soil.b; if (steep > 0.17) chips9 = mix(soil.b, 0.5, smoothstep(0.17, 0.36, steep));      // (broken stone lies on the ground, not on a wall: there its photograph was a net thrown over the snow)
    float hold9 = 0.31 - steep - torn9 - 0.23 * (mid - 0.5) - 0.14 * (heathN - 0.5) + 0.62 * (gully - 0.5) - 0.07 * spur, snow = smoothstep(-edge9, edge9, hold9);
    if (steep > 0.14) { float run9 = gully - torn9 - 0.41 - 0.42 * smoothstep(0.25, 0.75, steep); snow = max(snow, smoothstep(0.0, 0.02 + 0.6 * edge9, run9)); hold9 = max(hold9, run9); }
    // (from near by it does not end as if torn off: it thins out. First the stone shows through it grey, then only what leans up and what lies deep between the facets is white)
    float thin9 = 0.0; if (metres < 2.4 && rocky > 0.01) {
      float k9 = 1.0 - smoothstep(0.7, 2.0, metres), soft8 = 0.055 * smoothstep(0.08, 0.7, metres), grain9 = (0.085 * cut.y + 0.10 * face) * (1.0 - 0.55 * smoothstep(0.25, 1.0, metres)) + 0.16 * (chips9 - 0.5) + 0.07 * (fine - 0.5);      // (calmer as a point comes to hold more than one facet: it flashed in flight)
      snow = max(snow, k9 * 0.72 * smoothstep(-0.015 - soft8, 0.060 + soft8, hold9 + 0.030 - 1.05 * grain9)); thin9 = k9 * (1.0 - smoothstep(0.0, 0.085, hold9 - 0.8 * grain9)) * smoothstep(-0.10, 0.0, hold9);
    }
    if (steep > 0.42 && beds9 > 0.01) snow = max(snow, mix(0.30, 0.80, smoothstep(0.35, 1.1, metres)) * (1.0 - smoothstep(0.016 + 0.5 * edge9, 0.040 + edge9, abs(strata - 0.52 + 0.03 * cut.y))) * beds9 * smoothstep(0.02, 0.30, 1.1 * (fine - 0.5) + 1.7 * (down9.r - 0.5) - 0.35 * cut.y) * smoothstep(0.86, 0.66, steep) * smoothstep(60.0, 420.0, h));
    snow = max(snow, 1.0 - smoothstep(0.02, 0.32, rocky));      // (where the ground is too gentle for the picture of rock there is no bare stone either: it was grey paint)
    // (down to the tide, where it ends in a broken edge a man's height over stones that the water has washed and glazed)
    // (and in the shelter of the Sound the ice that has grown out from the shore: a white shelf ten to forty metres wide that rises and falls with the tide, cracked along the shore, broken off at its edge. It is laid over the water further down)
    float calm9 = 0.0; if (h < 7.0 && h > -13.0) { calm9 = sound9(vIsle); if (calm9 > 0.0) { vec2 b9 = abs(inTown9(CANDLE_BAY, vIsle) - vec2(0.0, -40.0)); calm9 *= smoothstep(0.0, 40.0, max(b9.x - 150.0, b9.y - 75.0)); } }
    if (calm9 > 0.0 && h < 1.0) {
      float out9 = -h - 0.6 - 8.5 * calm9 * smoothstep(0.30, 0.66, 0.55 * mid + 0.45 * heathN + 0.16 * (fine - 0.5)), px9 = 0.05 + 0.7 * fwidth(vWorld.y);
      float crack9 = min(abs(h + 1.1 + 1.6 * (mid - 0.5)), abs(h + 3.4 + 3.0 * (mid - 0.5))); fast9 = 1.0 - smoothstep(-px9, px9, out9);
      ice9 = mix(vec3(0.505, 0.545, 0.595), vec3(0.330, 0.440, 0.495), smoothstep(0.46, 0.64, 0.6 * fine + 0.4 * streak)) * (0.86 + 0.28 * mid); ice9 = mix(ice9, vec3(0.070, 0.120, 0.140), 0.75 * (1.0 - smoothstep(0.05, 0.16 + px9, crack9 + 0.5 * abs(fine - 0.5))) * min(1.0, 0.25 / px9));
      ice9 = mix(ice9, vec3(0.200, 0.370, 0.420), 0.8 * smoothstep(-0.55 - px9, 0.0, out9));
    }
    if (h < 7.0) { float tide9 = h + 1.6 * (fine - 0.5) + 1.6 * (mid - 0.5), at9 = mix(0.35 + 1.15 * smoothstep(0.42, 0.62, heathN + 0.5 * (mid - 0.5)), -1.0, calm9), rim9 = 0.20 + 0.6 * fwidth(vWorld.y); snow *= smoothstep(at9 - rim9, at9 + rim9, tide9);
      stone = mix(stone, mix(vec3(0.085, 0.092, 0.100), vec3(0.270, 0.320, 0.350), smoothstep(0.40, 0.60, fine + 0.5 * (soil.a - 0.5))), smoothstep(4.0, 1.5, tide9)); }
    snow *= 1.0 - 0.8 * fall9;
    // (the wind blows the backs of the ridges bare, stones come through there; what it takes it lays down in the hollows, smooth and blue)
    float close9 = 1.0 - smoothstep(0.35, 0.65, metres); if (spur > 0.28 && vIce < 0.99) { float bare9 = smoothstep(0.28, 0.85, spur) * smoothstep(0.02, 0.10, steep) * (1.0 - vIce) * smoothstep(0.53, 0.62 + 0.09 * smoothstep(0.5, 2.0, metres), 0.5 + 0.55 * (fine - 0.5) + 0.80 * (mid - 0.5)); if (bare9 > 0.0) { snow *= 1.0 - bare9 * mix(0.68, 0.42 + 0.58 * smoothstep(0.42, 0.60, 0.6 * chips9 + 0.4 * fine), close9); stone *= mix(1.0, (0.45 + 0.75 * fine) * (0.40 + 1.2 * chips9), smoothstep(0.32, 0.02, rocky)); } }
    // what the wind has cut into it: drifts as long as a ship, soft on every side; and in fields where it has had its way, with calm snow between them, crusts broken off to steps a hand to a knee high, each with a lit edge and a blue one
    float ridge9 = 0.0, plate9 = 0.0, grit9 = 0.5;
    if (snow > 0.02 && metres < 12.0) {
      float much9 = smoothstep(0.47, 0.62, 0.5 * heathN + 0.5 * mid + 0.35 * (big - 0.5) + 0.12 * (fine - 0.5)), near9 = 1.0 - smoothstep(0.7 - 0.45 * uEase, 1.8 - 1.25 * uEase, metres), lies9 = 1.0 - smoothstep(0.20, 0.32, steep);
      float far9 = metres < 5.0 ? 1.0 : 1.0 - smoothstep(5.0, 12.0, metres); ridge9 = far9 * 2.3 * (mid - textureLod(uNoise, (q + 7.0 * uSunAz) / 330.0, max(lodM + 0.5, 1.0)).r);
      // (from further off long low ridges; from near by they would be the strokes of a brush: nothing finer than five metres may be drawn out down the wind)
      if (near9 < 1.0) ridge9 += (1.0 - near9) * far9 * (0.4 + 1.4 * much9) * (streak - textureLod(uNoise, (wind9 + 2.6 * sun9) / vec2(290.0, 83.0), (lodM + 1.62)).g);
      if (near9 * lies9 > 0.0) {      // (a crust forms where snow lies, not on a face)
        near9 *= lies9; vec2 way9 = wind9 + vec2(9.0 * (mid - 0.5), 7.0 * (fine - 0.5)); float soft9 = 0.012 + 0.05 * smoothstep(0.15, 1.2, metres), l9 = lodM + 3.2;
        vec2 a9 = textureLod(uNoise, way9 / vec2(74.0, 33.0) + 0.31, l9).rg, b9 = textureLod(uNoise, (way9 + (0.7 + 0.8 * metres) * sun9) / vec2(74.0, 33.0) + 0.31, l9).rg;
        float at9 = 0.535 - 0.075 * much9, up9 = smoothstep(at9 - soft9, at9 + soft9, a9.r), to9 = smoothstep(at9 - soft9, at9 + soft9, b9.r);
        plate9 = near9 * much9 * (up9 - 0.5); ridge9 += near9 * (much9 * smoothstep(0.40, 0.58, a9.g + 0.5 * (fine - 0.5)) * 0.55 * (up9 - to9) + (0.55 + 1.1 * much9) * (a9.r - b9.r) + 1.5 * (1.0 - 0.6 * much9) * (a9.g - b9.g)); grit9 = mix(0.5, a9.g, near9);
      }
      ridge9 *= (1.0 - 0.6 * smoothstep(0.12, 0.30, steep));
    }
    float calm8 = smoothstep(1.8, 0.7, metres); vec3 white = vec3(0.532, 0.560, 0.604) * (0.88 + 0.12 * mix(streak, 0.5 * mid + 0.25, calm8) + 0.14 * mid) * (0.90 + 0.20 * big) * (1.0 + 0.05 * plate9 + 0.10 * clamp(ridge9, -1.0, 1.0));
    white *= mix(1.0, 0.90 + 0.20 * soil.b, close9);      // (grain, from low down)
    if (thin9 > 0.0) white = mix(white, stone * 0.9 + 0.12 * white, 0.62 * thin9 * smoothstep(0.50, 0.70, chips9 + 0.5 * (fine - 0.5)));      // (thin snow lies in the joints, and the backs of the stones look out of it)
    white *= mix(vec3(1.0), vec3(0.82, 0.91, 1.02), min(smoothstep(-0.05, -0.55, spur) + 0.75 * calm8 * smoothstep(0.50, 0.34, mid + 0.25 * (grit9 - 0.5)), 1.0));      // (hollows see less of the sky's white and more of its blue; so do the dips between the drifts)
    alb = mix(stone, white, snow); rocky = 1.0 - snow; lift = snow * clamp(ridge9 + 0.10 * plate9, -0.75, 0.75) + (lift9 - 0.35 * chimney9) * rocky;
    bump *= mix(1.0, 0.35, snow);
    // (uEase: a phone that has to save lets them go first, and the crusts with them)
    // (blocks that have come down the walls lie at their feet and stick out of the snow, a few have rolled on far over the open ground; along the shore the ice has pushed them up)
    float chance9 = 0.0, far8 = 0.95 - 0.60 * uEase; if ((steep > 0.055 || h < 9.0) && metres < far8 && uPlain < 0.5 && snow > 0.25 && vNormal.y > 0.69 && vIce < 0.5 && h > 1.0) chance9 = max(0.70 * smoothstep(0.050, 0.15, steep) * smoothstep(0.46, 0.60, 0.40 * heathN + 0.60 * mid + 0.50 * (1.0 - worn.a)), h < 9.0 ? 0.4 * smoothstep(0.50, 0.58, mid) : 0.0);
    if (chance9 > 0.03) {
      vec4 b9 = boulder(vIsle, rd, vNormal, chance9, metres); float fade9 = 1.0 - smoothstep(0.42 * far8, far8, metres);
      if (b9.w < 1.0 && metres < 0.8) lift = mix(lift, -0.62, (1.0 - b9.w) * fade9 * boulderShade(vIsle, uSunDir, vNormal, chance9));
      if (b9.w > 0.0) { b9.w *= smoothstep(0.05, 0.13, -dot(rd, vNormal)); float cap9 = smoothstep(0.52, 0.74, b9.y + 0.5 * (soil.b - 0.5)) * 0.92, on9 = b9.w * fade9; alb = mix(alb, mix(stone * (0.55 + 0.9 * soil.b), white, cap9), on9); Ng = normalize(mix(Ng, b9.xyz + 0.5 * vec3(soil.b - 0.5, 0.0, soil.g - 0.5), on9)); rocky = mix(rocky, 1.0 - cap9, on9); lift *= 1.0 - on9; bump *= 1.0 - on9; cut *= 1.0 - on9; }
    }
    // (and snow is always on its way: thin snakes of it run with the wind over the open ground, in gusts; seen from low down, and most against the light)
    if (snow > 0.3 && metres < 2.4 && steep < 0.24) {
      float gust9 = 0.55 + 0.45 * sin(0.0031 * wind9.x - 0.41 * uTime + 6.0 * big), snake9 = textureLod(uNoise, vec2((wind9.x - 15.0 * uTime) / 330.0, (wind9.y + 4.0 * sin(wind9.x / 41.0 - 0.23 * uTime)) / 37.0), (lodM + 2.6)).b;
      snake9 = smoothstep(0.55, 0.74, snake9 + 0.16 * (gust9 - 0.6)) * (1.0 - smoothstep(1.1, 2.4, metres)) * smoothstep(0.24, 0.12, steep) * snow; alb = mix(alb, vec3(0.640, 0.668, 0.705), 0.45 * snake9); lift *= 1.0 - 0.7 * snake9;
    }
    if (trod9 + bank9 > 0.0) {      // (packed hard and grey, brown where wheels have brought gravel up)
      vec3 packed9 = mix(vec3(0.300, 0.312, 0.332), vec3(0.205, 0.192, 0.175), smoothstep(0.44, 0.66, 0.55 * fine + 0.45 * soil.b)) * (0.80 + 0.40 * soil.g); alb = mix(alb, mix(packed9, vec3(0.150, 0.138, 0.124), 0.65 * rut9), 0.86 * trod9);
      alb = mix(alb, white * 1.05, 0.7 * bank9 * (1.0 - trod9)); lift = mix(lift, 0.8 * (fine - 0.5), max(bank9, trod9));
    }
    if (vIce > 0.01) {
      float sheer = smoothstep(0.20, 0.48, steep), line = abs(fract(dot(p, vec2(0.30, -0.95)) / 39.0 + 2.1 * mid + 2.6 * big + 0.5 * heathN) - 0.5) * 2.0, wide = 0.30 * smoothstep(0.44, 0.72, 0.55 * streak + 0.45 * mid + 0.25 * (fine - 0.5));
      float crack = (1.0 - smoothstep(wide, wide + 0.05 + metres / 26.0, line)) * smoothstep(0.01, 0.05, wide) * (1.0 - smoothstep(4.0, 20.0, metres)) * smoothstep(48.0, 62.0, h) * max(smoothstep(0.02, 0.06, steep), (1.0 - smoothstep(110.0, 330.0, h)) * smoothstep(0.40, 0.52, mid + 0.4 * (big - 0.5)));      // (it cracks where it steepens and as it nears its cliff)
      // (a broken face: pale, fluted from top to bottom, in beds of old winters, split by a few thin cracks that are blue to their ground; washed smooth and green where the swell reaches)
      float flute = 0.5, split = 0.0;
      if (sheer > 0.01) {
        float run = (Ng.x * Ng.x > Ng.z * Ng.z ? p.y : p.x) + 0.22 * vWorld.y + 9.0 * (fine - 0.5);
        flute = textureLod(uNoise, vec2(run / 88.0, vWorld.y / 640.0), (lodM + 1.536053)).g; split = 1.0 - smoothstep(0.006, 0.022 + 0.004 * metres, abs(textureLod(uNoise, vec2(run / 270.0 + 0.37, vWorld.y / 1100.0), (lodM - 0.07)).g + 0.05 * (flute - 0.5) - 0.53));
      }
      // (an iceberg's face is no board: runnels that melting has cut, scallops, each with a lit side)
      if (uWornK == 0.0 && sheer > 0.01 && metres < 5.0) { bool east9 = Ng.x * Ng.x > Ng.z * Ng.z; float at9 = (east9 ? p.y : p.x) + 0.22 * vWorld.y + 9.0 * (fine - 0.5) + 2.2 + metres, next9 = textureLod(uNoise, vec2(at9 / 88.0, vWorld.y / 640.0), (lodM + 1.536053)).g, k9 = 5.0 * (1.0 - smoothstep(2.0, 5.0, metres)) * sheer / (2.2 + metres);
        Ng = normalize(Ng - (east9 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0)) * clamp(k9 * (next9 - flute), -0.55, 0.55) + vec3(0.0, 0.45 * (fine - 0.5) * sheer, 0.0)); }
      vec3 blue = mix(vec3(0.270, 0.430, 0.530), vec3(0.560, 0.655, 0.725), clamp(0.38 + 1.7 * (flute - 0.38) + 1.4 * face + 0.7 * (strata - 0.5) + 0.35 * sin(vWorld.y * 0.55 + 5.0 * mid + 0.8 * fine) * (1.0 - smoothstep(0.8, 3.0, metres)) * 0.4 + 0.008 * h, 0.0, 1.0));
      blue = mix(blue, vec3(0.060, 0.215, 0.330), 0.72 * split);
      vec3 ice = mix(white * mix(vec3(0.95, 1.0, 1.0), vec3(0.62, 0.81, 0.90), smoothstep(0.40, 0.62, mid + 0.5 * (big - 0.5)) * smoothstep(620.0, 200.0, h) * smoothstep(30.0, 90.0, h)), blue, sheer);      // (bare ice where the wind has swept it)
      if (uWornK == 0.0 && sheer < 0.99) {      // (the back of a berg: hollows that melting has made, and old winters come out in it as slanting blue bands)
        float old9 = sin(0.21 * vWorld.y + dot(p, vec2(0.052, 0.031)) + 7.0 * mid + 1.6 * fine), band9 = smoothstep(0.80, 0.96, old9) * smoothstep(0.42, 0.56, mid + 0.3 * (fine - 0.5)) * smoothstep(3.0, 1.2, metres);
        ice *= mix(vec3(1.0), vec3(0.76, 0.89, 0.98), smoothstep(0.52, 0.34, 0.6 * mid + 0.4 * fine)); ice = mix(ice, vec3(0.200, 0.380, 0.480), 0.62 * band9); Ng = normalize(Ng + vec3(1.1 * (mid - 0.5) + 0.35 * (fine - 0.5), 0.0, 0.9 * (big - 0.5) + 0.7 * (fine - 0.5)) * (1.0 - sheer));
      }
      ice = mix(ice, vec3(0.055, 0.180, 0.265), 0.88 * crack * (1.0 - sheer)); ice = mix(mix(vec3(0.120, 0.300, 0.340), vec3(0.330, 0.520, 0.560), smoothstep(0.4, 2.0, h)), ice, smoothstep(1.2, 4.6, h + 1.4 * (fine - 0.5)));
      ice = mix(ice, stone * 1.5, 0.75 * smoothstep(0.35, 0.9, 4.0 * vIce * (1.0 - vIce)) * smoothstep(0.36, 0.60, mid + 0.4 * (fine - 0.5)));      // (rubble it carries along its edges)
      alb = mix(alb, ice, vIce); rocky = mix(rocky, 0.6 * sheer, vIce);
    }
  }
`;
