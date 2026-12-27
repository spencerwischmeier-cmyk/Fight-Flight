// What is seen down an intake (the JETS bot, round 18): it was one near-black all the way, and read as a hole cut in a model. A photograph shows the
// coat end a hand inside the lip, white enamel go on from there and sink into the dark, its joints and streaks, and at the bottom the engine's face.
// Paint in the dark pieces' own shader (withSlits in jet.js), which has no picture: no triangle, no draw call. A duct's corners say where they lie:
//   uv.x  2 to 2.98 round it (everything else that is dark has less)      uv.y  0 at its mouth to 1 at the engine, on to 2 at the middle of the engine's face
export const ductUV = zs => { const n = zs.length - 1, a = zs[0], L = zs[n - 1] - a || 1; return (x, y, z, v, u) => { const r = Math.round(v * n); return [2 + 0.98 * u, r === n ? 2 : Math.min(1, Math.max(0, (zs[r] - a) / L))]; }; };
// ...for a duct that ends open, with a wall of its own behind it (`from` and `to` of the way in its first and last row)
export const wallUV = (from = 0, to = 0.99) => (x, y, z, v, u) => [2 + 0.98 * u, from + (to - from) * v];

// A small part that stands on the skin and wears the aircraft's own coat (round 26: an aerial, a mast; `K.COAT_UV`): uv.x 4, uv.y how light against it. Black, every one of them was a
// black comma on a pale back from the chase camera, the first thing one saw there; real ones are painted with the rest, a shade off.
// (sets diffuseColor.rgb, roughnessFactor, metalnessFactor; needs vDuct and uTone, the aircraft's own coat)
export const DUCT = /* glsl */`
  if (vDuct.x > 4.5) { diffuseColor.rgb = vec3(0.010, 0.0085, 0.008); metalnessFactor = 0.0; roughnessFactor = 1.0; }      // (uv.x 5: soot, deep in a pipe: the rods that hold the flame shone white there like the spokes of a wheel)
  else if (vDuct.x > 3.5) { diffuseColor.rgb = uTone * vDuct.y * 1.5; metalnessFactor = 0.0; roughnessFactor = 0.62; }
  else if (vDuct.x > 1.5) {
    float deep = vDuct.y, turn = (vDuct.x - 2.0) / 0.98, px = max(fwidth(deep), 1e-4), py = max(fwidth(turn), 1e-4); vec3 c;
    if (deep < 1.0) {
      float rows = min(min(abs(deep - 0.16), abs(deep - 0.40)), abs(deep - 0.72)), seam = max(clamp((0.006 - rows) / px + 0.5, 0.0, 1.0) * min(1.0, 0.012 / px), clamp((0.0022 - abs(fract(turn * 4.0 + 0.3) - 0.5) * 0.25) / py + 0.5, 0.0, 1.0) * min(1.0, 0.0044 / py));
      float streak = 0.86 + 0.055 * sin(turn * 43.0 + 2.6 * sin(turn * 17.0)) + 0.03 * sin(turn * 131.0 + deep * 3.0);      // (half of what it was in round 18: on a flat wall it was a ladder)
      c = mix(uTone, vec3(0.60, 0.61, 0.60), smoothstep(-px, px, deep - 0.045)) * streak * (1.0 - 0.45 * seam) * (0.32 * exp(-8.0 * deep) + 0.13 * exp(-2.1 * deep) + 0.014);      // (the light dies away inside; round 22: twice as fast: from the front quarter a mouth was a pale box and not a hole. Round 25: the first of it so, but a little goes on to the engine: in the hangar a mouth was a black cut-out. Round 26: twice as much of that, so that walls, joints and the fan can be made out in the hall)
      metalnessFactor = 0.0; roughnessFactor = 0.45;
    } else {
      // the first fan: 26 blades, each lit along one edge and dark behind the other, swept as they go out; the pointed cap, with its white comma
      float s = 2.0 - deep, a = turn * 26.0 + 0.9 * s * s, pa = max(fwidth(turn), 1e-4) * 26.0, f = fract(a), blade = mix(0.40, smoothstep(0.02, 0.80, f) * (1.0 - smoothstep(0.86, 0.98, f)), clamp(1.4 - 2.0 * pa, 0.0, 1.0));
      c = vec3(0.30, 0.31, 0.33) * (0.10 + 0.90 * blade) * (0.35 + 0.65 * smoothstep(0.25, 0.75, s)) * (1.0 - 0.75 * smoothstep(0.88, 1.0, s));
      float cap = 1.0 - smoothstep(0.27, 0.27 + 2.0 * px, s), way = turn * 6.2832; vec3 capped = vec3(0.16) * (0.55 + 0.45 * sin(way)) * (0.6 + 0.4 * smoothstep(0.0, 0.27, s));
      capped = mix(capped, vec3(0.62), step(0.06, s) * step(s, 0.20) * smoothstep(0.75, 0.95, cos(way - s * 14.0)) * clamp(2.0 - 12.0 * px, 0.0, 1.0));
      c = mix(c, capped, cap) * 0.85; metalnessFactor = 0.25; roughnessFactor = 0.42;
    }
    diffuseColor.rgb = c;
  }`;
