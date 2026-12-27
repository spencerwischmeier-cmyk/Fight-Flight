// What is seen down an intake (the JETS bot, round 18): it was one near-black all the way, and read as a hole cut in a model. A photograph shows the
// coat end a hand inside the lip, white enamel go on from there and sink into the dark, its joints and streaks, and at the bottom the engine's face.
// Paint in the dark pieces' own shader (withSlits in jet.js), which has no picture: no triangle, no draw call. A duct's corners say where they lie:
//   uv.x  2 to 2.98 round it (everything else that is dark has less)      uv.y  0 at its mouth to 1 at the engine, on to 2 at the middle of the engine's face
export const ductUV = zs => { const n = zs.length - 1, a = zs[0], L = zs[n - 1] - a || 1; return (x, y, z, v, u) => { const r = Math.round(v * n); return [2 + 0.98 * u, r === n ? 2 : Math.min(1, Math.max(0, (zs[r] - a) / L))]; }; };
// ...for a duct that ends open, with a wall of its own behind it (`from` and `to` of the way in its first and last row)
export const wallUV = (from = 0, to = 0.99) => (x, y, z, v, u) => [2 + 0.98 * u, from + (to - from) * v];

// A small part that stands on the skin and wears the aircraft's own coat (round 26: an aerial, a mast; `K.COAT_UV`): uv.x 4, uv.y how light against it. Black, every one of them was a
// black comma on a pale back from the chase camera, the first thing one saw there; real ones are painted with the rest, a shade off.
// (round 27) What an open air brake or spoiler leaves behind (`wellUV`): it was one flat black patch on the back of ten aircraft, a hole cut in paper, seen whenever he brakes. It is one flat sheet still, but
// what is painted on it is a box fourteen centimetres deep, worked out for each dot along the eye's own line: walls, floor, frames, the jack that pushes the plate up, and the sun coming in over its edge.
// Sums only, on the few dots of an open well. The box's size comes out of the sheet's own slopes, in metres.
//   uv.x  6 to 6.98 across it      uv.y  0 at the hinge to 1 at the back
export const wellUV = rows => {
  const run = l => { const d = [0]; for (let i = 1; i < l.length; i++) d.push(d[i - 1] + Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1], l[i][2] - l[i - 1][2])); return d.map(v => v / (d.at(-1) || 1)); };
  const R = rows.length - 1, C = rows[0].length - 1, U = run(rows[R >> 1]), V = run(rows.map(r => r[C >> 1])); return (x, y, z, v, u) => [6 + 0.98 * U[Math.round(u * C)], V[Math.round(v * R)]];
};
const OPEN_WELL = /* glsl */`
    vec2 q = vec2((vDuct.x - 6.0) / 0.98, vDuct.y), ux = dFdx(q), uy = dFdy(q); vec3 a = -dFdx(vViewPosition), b = -dFdy(vViewPosition), N = normalize(vNormal), E = -normalize(vViewPosition);
    float det = ux.x * uy.y - ux.y * uy.x; det = abs(det) < 1e-12 ? 1e-12 : det;
    vec3 T = (a * uy.y - b * ux.y) / det, B = (b * ux.x - a * uy.x) / det; vec2 size = clamp(vec2(length(T), length(B)), 0.05, 6.0); T = normalize(T); B = normalize(B);
    const float DEEP = 0.14; vec2 m = clamp(q, 0.0, 1.0) * size; vec3 w = vec3(dot(E, T), dot(E, B), max(-dot(E, N), 0.03));
    vec2 way = mix(-m, size - m, step(0.0, w.xy)) / (abs(w.xy) + 1e-4) * mix(vec2(-1.0), vec2(1.0), step(0.0, w.xy)); float down = DEEP / w.z, go = min(min(way.x, way.y), down); vec3 p = vec3(m, 0.0) + w * go;
    float px = max(max(length(a), length(b)), 0.001); vec2 rim = min(p.xy, size - p.xy); vec3 c = mix(vec3(0.36, 0.36, 0.33), uTone * 1.3, 0.50); float light;
    #define BAR(d, h) (clamp(0.5 + ((h) - abs(d)) / px, 0.0, 1.0) * min(1.0, 2.0 * (h) / px))
    if (go < down) { light = mix(0.92, 0.34, p.z / DEEP); light *= 1.0 - 0.35 * BAR(p.z - 0.035, 0.006); }
    else {
      light = 0.30 + 0.34 * smoothstep(0.0, 0.12, min(rim.x, rim.y));
      float rib = (fract(p.y / 0.27) - 0.5) * 0.27, along = (fract(p.x / 0.31 + 0.5 - 0.5 * size.x / 0.31 + 0.5) - 0.5) * 0.31; light *= 1.0 + 0.45 * BAR(rib, 0.012) - 0.40 * BAR(rib - 0.030, 0.014) + 0.20 * BAR(along, 0.010);
      // the jack on its two eyes: a painted barrel, a bright rod, its own shadow; and a pipe beside it
      float x = p.x - 0.5 * size.x, y = p.y / size.y, barrel = step(0.12, y) * step(y, 0.52), rod = step(0.52, y) * step(y, 0.76);
      light *= 1.0 - 0.45 * BAR(x - 0.03, 0.05) * (barrel + rod); c = mix(c, vec3(0.16, 0.165, 0.17) + 0.30 * BAR(x + 0.012, 0.010), barrel * BAR(x, 0.034)); c = mix(c, vec3(0.62), rod * BAR(x, 0.014)); c = mix(c, vec3(0.05), BAR(x - 0.13 - 0.02 * sin(y * 9.0), 0.007) * 0.8);
    }
    #if NUM_DIR_LIGHTS > 0
    { vec3 L = directionalLights[0].direction; vec2 over = p.xy + vec2(dot(L, T), dot(L, B)) * (p.z / max(dot(L, N), 0.06)), in2 = min(over, size - over); light *= mix(0.55, 1.35, smoothstep(-0.015, 0.02, min(in2.x, in2.y))); }
    #endif
    diffuseColor.rgb = c * light * (0.93 + 0.07 * sin(p.x * 31.0 + 3.0 * sin(p.y * 7.0))); metalnessFactor = 0.0; roughnessFactor = 0.6;`;

// (sets diffuseColor.rgb, roughnessFactor, metalnessFactor; needs vDuct and uTone, the aircraft's own coat)
export const DUCT = /* glsl */`
  if (vDuct.x > 5.5) {${OPEN_WELL}
  }
  else if (vDuct.x > 4.5) { diffuseColor.rgb = vec3(0.010, 0.0085, 0.008); metalnessFactor = 0.0; roughnessFactor = 1.0; }      // (uv.x 5: soot, deep in a pipe: the rods that hold the flame shone white there like the spokes of a wheel)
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
