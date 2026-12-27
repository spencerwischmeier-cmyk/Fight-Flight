// What is painted inside a wheel well and on the inside of its doors (the JETS bot, round 18). The take-off film looks into one from three
// metres, and saw a dark empty box and a bare plate. The pipes and frames that stand out are shapes (`well` in airframe-kit.js); all the rest a
// real one is full of is painted here, by the undercarriage's own shader (gear-look.js): ribs with holes, looms in clips, boxes with plates, rivets,
// a pressed lining on the doors. No triangle, no draw call, nothing in flight. Everything in metres. The corners say (tagWall, liningOf):
//   a wall: uv.x 6      uv.y metres up from the skin's edge       a roof: uv.x 6.3 (long fore and aft) or 6.6 (long across)
//   a door: uv.x 7 to 7.9 along it, uv.y 0 at its hinge to 1 at its free edge       uv.y + 2: green primer, an old aircraft's
export const PRIMER = 2;

// (kept apart from GEAR so that its own words stay readable; it sets c, metal, rough, soil)
export const WELL = /* glsl */`
      bool primed = pAlong > 1.5; float up = primed ? pAlong - 2.0 : pAlong, px = max(pFar, 0.0008), near = clamp(1.5 - 260.0 * px, 0.0, 1.0);
      vec3 coat = primed ? vec3(0.170, 0.190, 0.092) : enamel; float light = 1.0, cut = 0.0; rough = 0.5; c = coat;
      if (pKind > 6.5) {      // a door's lining: a flat border, five pans pressed into it, rivets round each, one plate of small print
        float n = 5.0, pan = pRound * n, id = floor(pan), v = fract(pan) - 0.5, w = up - 0.52, pv = pPx.x * n, pw = pPx.y;
        vec2 q = vec2(abs(v) - 0.33, abs(w) - 0.31), o = max(q + 0.09, 0.0); float d = length(o) - 0.09 + min(max(q.x + 0.09, q.y + 0.09), 0.0), pd = max(pv, pw);
        float inside = clamp(0.5 - d / max(pd, 0.002), 0.0, 1.0), wall = gearBand(d, -0.035, 0.035, pd);
        light = 0.92 - 0.10 * inside; light *= 1.0 + wall * (0.34 * clamp(w * 4.0, -1.0, 1.0) + 0.14 * clamp(v * 3.0, -1.0, 1.0));      // (the pan's sloping side: one side catches the light, the other does not)
        float dots = gearBand(d, 0.05, 0.010, pd) * smoothstep(0.35, 0.65, sin((v + w) * 95.0) * 0.5 + 0.5) * near; light *= 1.0 - 0.35 * dots;
        float plate = step(1.5, id) * step(id, 2.5) * gearBand(v, 0.0, 0.16, pv) * gearBand(w, 0.05, 0.10, pw);
        float words = step(0.45, fract(w * 26.0)) * step(0.35, gearDice(vec3(floor(v * 60.0), floor(w * 26.0), 2.0))) * near;
        c = mix(coat * light, mix(vec3(0.42, 0.40, 0.33), vec3(0.05), words), plate * 0.9);
        c = mix(c, vec3(0.30, 0.040, 0.028), gearBand(up, 0.985, 0.018, pw) * clamp(0.030 / max(pw, 1e-4), 0.25, 0.85));      // (the red edge goes on round the inside)
        soil = 0.10 + 0.13 * cloud + 0.16 * grease + 0.22 * smoothstep(0.55, 0.95, gearNoise(vec3(pRound * 34.0, up * 2.2, 4.0))) + 0.25 * (1.0 - smoothstep(0.0, 0.16, up)); rough = 0.42;
        c = mix(c, vec3(0.070, 0.054, 0.044), smoothstep(0.25, 1.0, up) * (0.14 + 0.45 * cloud));      // (brake dust and what the tyres throw, thickest at the free edge: LOOK, round 19)
      } else {
        bool over = pRound > 0.2; vec3 f = abs(pFace);
        float run = over ? (pRound > 0.5 ? vPieceAt.x : vPieceAt.z) : (f.x > f.z ? vPieceAt.z : vPieceAt.x), side = over ? (pRound > 0.5 ? vPieceAt.z : vPieceAt.x) : up;
        const float PITCH = 0.24; float cell = floor(run / PITCH), q = (fract(run / PITCH) - 0.5) * PITCH, rib = PITCH * 0.5 - abs(q);
        float bay = over ? floor(side / 0.2) : 0.0, h = over ? (fract(side / 0.2) - 0.5) * 0.2 : side - 0.20, dice = gearDice(vec3(cell + 40.0, bay + 7.0, over ? 3.0 : 9.0 + sign(pFace.x + pFace.z)));
        light = over ? 0.40 : mix(0.86, 0.26, smoothstep(0.0, 0.46, up));      // (light comes in from below, off the ground)
        light *= 1.0 + 0.30 * gearBand(rib, 0.0, 0.010, px) - 0.42 * gearBand(q, -PITCH * 0.5 + 0.021, 0.010, px);
        if (over) light *= 1.0 + 0.28 * gearBand(h, -0.1, 0.009, px) + 0.28 * gearBand(h, 0.1, 0.009, px) - 0.35 * gearBand(h, -0.08, 0.009, px);
        c = coat * light;
        // a round hole with a turned-in lip in two cells of five, a box with its plate and its plug in one of five
        float r = length(vec2(q, h)), hole = step(dice, 0.42) * clamp(0.5 + (0.046 - r) / px, 0.0, 1.0), lip = step(dice, 0.42) * gearBand(r, 0.052, 0.006, px);
        c *= 1.0 + lip * (0.45 * sign(h) + 0.05); c = mix(c, coat * 0.030, hole);
        vec2 bx = abs(vec2(q - 0.004, h + 0.004)) - (dice > 0.9 ? vec2(0.075, 0.050) : vec2(0.050, 0.062)); float box = step(0.76, dice) * clamp(0.5 - max(bx.x, bx.y) / px, 0.0, 1.0);
        float shade = step(0.76, dice) * clamp(0.5 - (max(bx.x - 0.014, bx.y - 0.014)) / (px + 0.012), 0.0, 1.0); c *= 1.0 - 0.6 * shade * (1.0 - box);
        vec3 boxed = (dice > 0.88 ? vec3(0.030, 0.031, 0.034) : vec3(0.21, 0.22, 0.23)) * (0.55 + 0.6 * light) * (1.0 + 0.5 * gearBand(bx.y, -0.004, 0.004, px) * -sign(h));
        float plate = gearBand(q, -0.012, 0.022, px) * gearBand(h, 0.010, 0.012, px); boxed = mix(boxed, mix(vec3(0.40), vec3(0.04), near * step(0.5, fract(h * 160.0))) * (0.4 + light), plate); c = mix(c, boxed, box);
        // two looms and a pipe along the wall (over the roof they run in every other row), in a clip at each rib
        float lie = over ? h - 0.045 + 9.0 * mod(bay, 2.0) : up - 0.325 - 0.007 * sin(run * 26.0), l2 = lie + 0.030, pipe = over ? h + 0.060 + 9.0 * mod(bay + 1.0, 2.0) : up - 0.078;
        float a = gearBand(lie, 0.0, 0.0125, px), b = gearBand(l2, 0.0, 0.0065, px), p = gearBand(pipe, 0.0, 0.0085, px), clip = gearBand(rib, 0.0, 0.007, px);
        c *= 1.0 - 0.45 * gearBand(lie, 0.018, 0.010, px) - 0.35 * gearBand(pipe, 0.013, 0.007, px);
        float roundA = 1.0 - clamp(lie * lie / 0.00016, 0.0, 1.0), roundP = 1.0 - clamp(pipe * pipe / 0.00008, 0.0, 1.0);
        c = mix(c, vec3(0.020, 0.020, 0.022) + 0.045 * roundA * light, a); c = mix(c, vec3(0.30, 0.17, 0.045) * light, b);
        c = mix(c, vec3(0.62) * (0.35 + 0.65 * light) * (0.45 + 0.55 * roundP), p); metal = 0.75 * p; rough = mix(rough, 0.30, max(p, box * 0.5));
        c = mix(c, vec3(0.36) * (0.4 + light), clip * max(max(a, b), p)); 
        // rivets beside every rib and along the edge
        float dots = near * smoothstep(0.55, 0.8, sin(side * 251.0) * 0.5 + 0.5) * gearBand(rib, 0.017, 0.0032, px) + near * smoothstep(0.55, 0.8, sin(run * 251.0) * 0.5 + 0.5) * gearBand(side, 0.018, 0.0032, px); c *= 1.0 - 0.4 * min(dots, 1.0) * (1.0 - box);
        cut = max(hole, box); soil = (0.12 + 0.12 * cloud + 0.18 * grease + 0.30 * smoothstep(0.5, 0.9, gearNoise(vPieceAt * vec3(26.0, 2.5, 26.0)))) * (1.0 - 0.6 * cut) * (over ? 0.8 : 1.0);
      }`;
