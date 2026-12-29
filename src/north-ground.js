// What the ground of Hoarfell is made of, for the land's shader (LAND_FRAG in scenery.js, `#ifdef NORTH`): old grey stone in one piece from foot to crest, beds that show only here and there and dip another way on every mountain, chimneys,
// water that has run out of the joints and frozen there; and snow that lies where the stone gives it a hold, cut by the wind (NORTH, round 37; round 12 had level brown lines over every wall). Words of a shader alone: it runs in Node too.

// Which bed of the rock a point lies in (metres; one bed is some 40): folded, and broken by faults. Before ROCK, which asks `strata` where its seams are to be torn.
export const NORTH_BEDS = /* glsl */`
    float slip9 = fract(sin(floor((dot(p, vec2(0.80, 0.60)) + 0.42 * vWorld.y) / 760.0 + 1.1 * (mid - 0.5) + 1.7 * big) * 12.9898) * 437.5453);
    bed9 = vWorld.y + 330.0 * sin(p.x / 1130.0 + 1.3 * sin(p.y / 1900.0)) + 290.0 * sin(p.y / 970.0 + 2.0 * sin(p.x / 2300.0)) + 46.0 * (mid - 0.5) + 170.0 * slip9;
    strata = textureLod(uNoise, vec2((p.x + p.y) / 1300.0, bed9 / 121.0), far + 1.1).r;
`;

export const NORTH_GROUND = /* glsl */`
  // the cold north: snow wherever the ground is not too steep to hold it, dark stone where it is and along the water; and ice, white on top, blue where it has broken off, cut across by cracks
  {
    // the wind has one way over all the mountains: along it and across it
    vec2 wind9 = vec2(dot(p, vec2(0.80, 0.60)), dot(p, vec2(-0.60, 0.80)) + 34.0 * (mid - 0.5) + 210.0 * (big - 0.5) + 90.0 * (heathN - 0.5)), sun9 = vec2(dot(uSunAz, vec2(0.80, 0.60)), dot(uSunAz, vec2(-0.60, 0.80)));
    float streak = textureLod(uNoise, wind9 / vec2(290.0, 83.0), (lodM + 1.62)).g, wall9 = smoothstep(0.24, 0.46, steep);
    bool east9 = Ng.x * Ng.x + (mid - 0.5) * 0.9 * steep > Ng.z * Ng.z; float over9 = east9 ? p.y : p.x + 700.0;      // (metres along the face)
    // most of a wall is one stone from end to end: the beds come through here and there
    float solid9 = smoothstep(0.42, 0.57, 0.60 * heathN + 0.40 * vSlow.y + 0.30 * (mid - 0.5)), runs9 = 0.5, seep9 = 0.0, fall9 = 0.0, chimney9 = 0.0;
    vec3 stone = mix(vec3(0.062, 0.067, 0.076), vec3(0.148, 0.151, 0.156), clamp(0.5 + 1.3 * (mid - 0.5) + 1.2 * (heathN - 0.5) + 0.5 * (big - 0.5), 0.0, 1.0));
    if (rocky > 0.01) {
      cut *= 1.0 - 0.45 * solid9 * wall9; crag *= 1.0 - 0.35 * solid9;
      stone *= (1.0 + (1.55 - 1.30 * solid9) * (strata - 0.5)) * clamp(1.0 + 1.35 * crag, 0.25, 2.0);
      if (steep > 0.22) {
        // (what seeps out of a joint runs straight down from it, in tongues that end one after the other: black in one place, frozen in another to a curtain of blue ice)
        float joint9 = bed9 / 212.0, from9 = fract(joint9), own9 = fract(sin(floor(joint9) * 78.233 + floor(over9 / 390.0 + 0.8 * mid)) * 4375.5453);
        runs9 = textureLod(uNoise, vec2((over9 + 9.0 * (fine - 0.5)) / 97.0 + own9, vWorld.y / 3100.0), (lodM + 1.40)).r;
        float under9 = smoothstep(0.0, 0.80, from9) * (1.0 - smoothstep(0.965, 0.990, from9)), wet9 = smoothstep(0.67 - 0.17 * from9, 0.74 - 0.15 * from9, runs9) * under9 * wall9;
        float cold9 = smoothstep(0.62, 0.70, own9 - 0.35 * spur); fall9 = wet9 * cold9 * smoothstep(950.0, 700.0, h); seep9 = wet9 * (1.0 - cold9);
        // (and a few deep chimneys go through all of it, dark to their ground)
        float c9 = textureLod(uNoise, vec2((over9 + 21.0 * (mid - 0.5) + 9.0 * (fine - 0.5)) / 690.0, vWorld.y / 6100.0 + 0.45), (lodM - 1.40)).g;
        chimney9 = (1.0 - smoothstep(0.006, 0.030 + 0.0025 * metres, abs(c9 - 0.5))) * wall9;
        stone *= (1.0 - 0.52 * seep9) * (1.0 - 0.55 * chimney9) * (0.86 + 0.28 * smoothstep(0.32, 0.66, runs9));
      }
      // (hoar on whatever stands up into the wind, the more the higher)
      float hoar9 = smoothstep(420.0, 1150.0, h + 260.0 * (mid - 0.5)) * smoothstep(-0.55, 0.50, -dot(Ng.xz, vec2(0.80, 0.60)) + 0.9 * (fine - 0.5) - 0.9 * crag); stone = mix(stone, vec3(0.330, 0.350, 0.385), 0.42 * hoar9);
      stone = mix(stone, mix(vec3(0.235, 0.375, 0.455), vec3(0.520, 0.600, 0.655), smoothstep(0.50, 0.78, runs9)) * (0.72 + 0.56 * fine), 0.86 * fall9);
    }
    // snow lies where the stone gives it a hold: asked of every facet's own lean, crisp from near by
    float edge9 = mix(0.018, 0.062, smoothstep(0.3, 5.0, metres)), hold = steep + 0.150 * cut.y + 0.20 * (mid - 0.5) + 0.11 * (fine - 0.5) + 0.09 * crag - 0.18 * (ledge - 0.08) + 0.07 * spur, snow = 1.0 - smoothstep(0.31 - edge9, 0.31 + edge9, hold);
    // (gullies down the faces, filled with snow, wider and more of them the less steep it is; a dusting on the ledges of the steepest wall)
    float along = over9 + 46.0 * (mid - 0.5) + 30.0 * sin(vWorld.y / 95.0 + 9.0 * big);
    float gully = snow > 0.98 ? 0.0 : textureLod(uNoise, vec2(along / 350.0, vWorld.y / 1900.0 + 0.13), (lodM - 0.321928)).g + 0.30 * (fine - 0.5) - 0.16 * cut.y;
    snow = max(snow, smoothstep(0.0, 0.02 + 0.6 * edge9, gully - 0.40 - 0.42 * smoothstep(0.25, 0.75, steep)));
    snow = max(snow, 0.72 * smoothstep(0.34, 0.62, -cut.y + 0.55 * (fine - 0.5) + 0.8 * (heathN - 0.5)) * smoothstep(0.80, 0.55, steep) * smoothstep(60.0, 420.0, h));
    snow *= smoothstep(1.0, 10.0, h + 14.0 * (mid - 0.5)) * (1.0 - 0.8 * fall9);
    // (the wind blows the backs of the ridges bare, stones come through there; what it takes it lays down in the hollows, smooth and blue)
    float blown = smoothstep(0.28, 0.85, spur) * smoothstep(0.02, 0.10, steep) * (1.0 - vIce);
    snow *= 1.0 - 0.80 * blown * smoothstep(0.52, 0.62, 0.5 + 0.80 * (cover.b - 0.505) + 0.25 * (fine - 0.5) + 0.55 * (mid - 0.5));
    // what the wind has cut into it: long low ridges, each lit on one side; from near by small ones across them, and the crust between, broken off in plates
    float ridge9 = 0.0, plate9 = 0.0;
    if (snow > 0.02 && metres < 12.0) {
      // (drifts some forty metres long, everywhere; ridges only where the wind has had its way, in fields of them)
      float much9 = smoothstep(0.40, 0.62, 0.5 * heathN + 0.5 * streak + 0.35 * (big - 0.5));
      ridge9 = (1.0 - smoothstep(5.0, 12.0, metres)) * (1.9 * (mid - textureLod(uNoise, (q + 7.0 * uSunAz) / 330.0, max(lodM + 0.5, 1.0)).r) + (0.5 + 1.6 * much9) * (streak - textureLod(uNoise, (wind9 + 2.6 * sun9) / vec2(290.0, 83.0), (lodM + 1.62)).g));
      if (metres < 1.6) {
        float n9 = 1.0 - smoothstep(0.6, 1.6, metres), a9 = textureLod(uNoise, wind9 / vec2(43.0, 15.0) + 0.31, (lodM + 4.1)).r, b9 = textureLod(uNoise, (wind9 + 0.55 * sun9) / vec2(43.0, 15.0) + 0.31, (lodM + 4.1)).r;
        ridge9 += (0.5 + 1.7 * much9) * n9 * (a9 - b9); plate9 = n9 * much9 * (smoothstep(0.485, 0.515, a9 + 0.20 * (streak - 0.5) + 0.20 * (soil.b - 0.5)) - 0.5);
      }
      ridge9 *= (1.0 - 0.7 * smoothstep(0.12, 0.30, steep));
      // (stones that stick out of it, a few together, on the backs of the ground and under the walls)
      if (metres < 0.65) snow *= 1.0 - 0.9 * smoothstep(0.60, 0.68, 0.45 * soil.b + 0.55 * fine + 0.10 * spur + 0.45 * (mid - 0.5) + 0.35 * steep) * smoothstep(0.50, 0.60, soil.b) * (1.0 - smoothstep(0.35, 0.65, metres));
    }
    vec3 white = vec3(0.532, 0.560, 0.604) * (0.88 + 0.12 * streak + 0.14 * mid) * (0.90 + 0.20 * big) * (1.0 + 0.06 * plate9 + 0.10 * clamp(ridge9, -1.0, 1.0));
    white *= mix(vec3(1.0), vec3(0.82, 0.91, 1.02), smoothstep(-0.05, -0.55, spur));      // (hollows see less of the sky's white and more of its blue)
    alb = mix(stone, white, snow); rocky = 1.0 - snow; lift = snow * clamp(ridge9 + 0.10 * plate9, -0.75, 0.75) - 0.35 * chimney9 * rocky;
    bump *= mix(1.0, 0.35, snow);
    if (vIce > 0.01) {
      float sheer = smoothstep(0.20, 0.48, steep), line = abs(fract(dot(p, vec2(0.30, -0.95)) / 47.0 + 1.5 * mid + 2.0 * big) - 0.5) * 2.0, wide = 0.06 + 0.16 * smoothstep(0.40, 0.60, fine);
      float crack = (1.0 - smoothstep(wide, wide + 0.10 + metres / 26.0, line)) * (1.0 - smoothstep(4.0, 20.0, metres)) * smoothstep(48.0, 62.0, h) * max(smoothstep(0.02, 0.06, steep), (1.0 - smoothstep(110.0, 330.0, h)) * smoothstep(0.40, 0.52, mid + 0.4 * (big - 0.5)));      // (it cracks where it steepens and as it nears its cliff)
      // (a broken face: pale, fluted from top to bottom, split by a few deep blue cracks, in level beds that hardly show, bluer towards the water)
      float flute = 0.5, split = 0.0;
      if (sheer > 0.01) {
        float run = (Ng.x * Ng.x > Ng.z * Ng.z ? p.y : p.x) + 0.22 * vWorld.y + 9.0 * (fine - 0.5);
        flute = textureLod(uNoise, vec2(run / 88.0, vWorld.y / 640.0), (lodM + 1.536053)).g; split = smoothstep(0.60, 0.68, textureLod(uNoise, vec2(run / 310.0 + 0.37, vWorld.y / 1500.0), (lodM - 0.268817)).g + 0.10 * (flute - 0.5));
      }
      vec3 blue = mix(vec3(0.26, 0.47, 0.58), vec3(0.56, 0.68, 0.76), clamp(0.30 + 1.9 * (flute - 0.32) + 1.3 * face + 0.6 * (strata - 0.5) + 0.010 * h, 0.0, 1.0));
      blue = mix(blue, vec3(0.07, 0.24, 0.36), 0.8 * split);
      vec3 ice = mix(white * mix(vec3(0.95, 1.0, 1.0), vec3(0.60, 0.80, 0.90), smoothstep(0.38, 0.62, mid + 0.5 * (big - 0.5)) * smoothstep(620.0, 200.0, h)), blue, sheer);      // (bare ice where the wind has swept it)
      ice = mix(ice, vec3(0.07, 0.21, 0.30), 0.85 * crack * (1.0 - sheer)) * mix(vec3(0.42, 0.68, 0.76), vec3(1.0), smoothstep(0.5, 5.0, h));
      ice = mix(ice, stone * 1.5, 0.75 * smoothstep(0.35, 0.9, 4.0 * vIce * (1.0 - vIce)) * smoothstep(0.36, 0.60, mid + 0.4 * (fine - 0.5)));      // (rubble it carries along its edges)
      alb = mix(alb, ice, vIce); rocky = mix(rocky, 0.6 * sheer, vIce);
    }
  }
`;
