// The colours of the forest of the Thousand Mouths, said once for the roof that is painted on the land (land-shader.js: a ground's `words`) and for the trees that stand out of it near by (scatter.js), so that the one goes over into the other (DELTA, round 37).
// Before that every crown was one green, one height and one size, to the horizon: broccoli, and a lawn from above.
// (what a leaf and a stand are coloured: leaves.js)
export { LEAF_GLSL } from './leaves.js';
// the land's own words for the roof of trees (land-shader.js runs them in place of its own; what it asks for afterwards: leafy, lean5, roof, reach5)
const f = x => Number(x).toFixed(4), v3 = v => `vec3(${v.map(f).join(', ')})`;
export const roofWords = (leaf, colour, scale) => /* glsl */`
  vec3 leafy = vec3(0.0), lean5 = vec3(0.0); float roof = w[${leaf}], reach5 = 1.0;
  if (roof > 0.02) {
    // (from above; a wall of trees from its side, or the picture would run down it in streaks)
    vec2 p5 = p, x5 = goX, y5 = goY; if (wall9 > 0.5) { bool east6 = abs(flat1.x) > abs(flat1.z); p5 = vec2(east6 ? p.y : p.x, side9 * 1.15 + 0.3 * (east6 ? p.x : p.y)); } else if (flat1.y < 0.84) { bool east5 = abs(flat1.x) > abs(flat1.z); float d5 = 0.35, h5 = 1.1; p5 = east5 ? vec2(p.y, vWorld.y * h5 + p.x * d5) : vec2(p.x, vWorld.y * h5 + p.y * d5); x5 = east5 ? vec2(goX.y, goX3.y * h5 + goX.x * d5) : vec2(goX.x, goX3.y * h5 + goX.y * d5); y5 = east5 ? vec2(goY.y, goY3.y * h5 + goY.x * d5) : vec2(goY.x, goY3.y * h5 + goY.y * d5); }
    // (once at its own size and once larger and turned, taking turns by the hectare, so that no piece of it is seen to come again)
    const float s5 = ${f(scale)}; const mat2 t5 = mat2(0.81, 0.586, -0.586, 0.81) / 1.37;
    float n2 = vVeil.z, pick5 = smoothstep(0.46, 0.54, vSlow.y + 0.35 * (mid - 0.5)); vec4 c5 = vec4(0.0);
    if (pick5 < 1.0) c5 = textureGrad(uCrowns, p5 / s5, x5 * (0.80 / s5), y5 * (0.80 / s5)) * (1.0 - pick5); if (pick5 > 0.0) { vec4 d5 = textureGrad(uCrowns, t5 * p5 / s5, t5 * x5 * (0.80 / s5), t5 * y5 * (0.80 / s5)); d5.rg = (d5.rg - 0.5) * mat2(0.81, 0.586, -0.586, 0.81) + 0.5; c5 += d5 * pick5; }
    float deep5 = c5.b, tone5 = c5.a; vec2 n5 = (c5.rg - 0.498) * 2.0; vec4 stand5 = standOf(big, n2, mid, lies.b * smoothstep(0.10, 0.04, steep));
    // (along the water the tall dark ones, and behind them)
    stand5.y = max(stand5.y, 0.8 * smoothstep(-150.0, -50.0, shoreM + 60.0 * (mid - 0.5)) * step(-126.0, shoreM)); stand5.zw *= step(shoreM, -60.0); stand5.z *= smoothstep(16.0, 4.0, metres);
    float across5 = max(2.0 * min(length(goX), length(goY)), 0.35 * metres), far5 = smoothstep(1.2, 5.0, metres);
    leafy = ${v3(colour)} * leafOf(mix(tone5, 0.55, 0.35 * smoothstep(2.0, 9.0, metres))) * standTint(stand5, mid) * mix(vec3(1.0), vec3(0.50, 0.55, 0.60), stand5.z);
    // (light gets to the tops and not between them. From far off no single gap is seen, but the forest is as dark as they make it, and rough at every size: noise at a hundred and at forty metres takes over from the picture of leaves)
    vec3 slow5 = textureLod(uNoise, mat2(0.94, 0.34, -0.34, 0.94) * p / 143.0 + 0.13, max(0.0, log2(across5 * 128.0 / 143.0))).rgb; float n5a = 0.95 * (slow5.b - 0.30), n5b = 0.0, emb5 = 0.0;      // (light and dark by the heap of crowns, and which way each heap leans: one look for the three)
    if (far5 > 0.0) { const mat2 e5 = mat2(0.39, 0.92, -0.92, 0.39) / 73.0; float l5b = max(0.0, log2(across5 * 128.0 / 73.0)); n5b = textureLod(uNoise, e5 * p + 0.3, l5b).g - 0.5; emb5 = n5b + 0.5 - textureLod(uNoise, e5 * (p + uSunAz * 7.0) + 0.3, l5b).g; }      // (a crown is a hump of this noise: lighter toward the light than behind)
    leafy *= mix(0.10 + 1.22 * deep5, 0.60 + 0.9 * (deep5 - 0.45), far5 * 0.6) * max(1.0 + 0.30 * (fine - 0.5) + n5a * (0.30 + 1.1 * far5) + n5b * 1.0 * far5 + emb5 * (1.2 + 2.4 * vVeil.x) * far5, 0.22);
    leafy *= mix(0.68, 1.0, smoothstep(300.0, 760.0, dist));      // (near by, and as far as a phone that has to save still lays them, the trees of scatter.js stand on it, and what is seen of it is what lies between them)
    if (wall9 > 0.5) { vec2 n6 = textureLod(uNoise, p5 / 47.0 + 0.3, max(0.0, log2(metres * 128.0 / 47.0))).rg - 0.5; leafy *= (0.36 + 0.78 * smoothstep(0.02, 0.92, high9 + 0.55 * n6.x)) * (1.0 + 1.5 * n6.y) * mix(1.4, 1.0, smoothstep(300.0, 760.0, dist)); }      // (the side of the forest over a river: heads that lean out with the light on them, one over the other, and dark between and under them)
    else { float side5 = smoothstep(0.08, 0.28, 1.0 - flat1.y); if (side5 > 0.0) { float a5 = shoreM > -40.0 && bank0 > 0.01 ? textureLod(uNoise, p / 83.0 + 0.3, max(0.0, log2(metres * 128.0 / 83.0))).r - 0.5 : 0.0; leafy *= 1.0 - (0.34 - 0.24 * bank0) * side5; leafy *= mix(1.0, (0.55 + 0.95 * smoothstep(-4.0, -15.0, shoreM + 14.0 * a5)) * (1.0 + 2.6 * a5), side5 * bank0); } }      // (the side of a wall of trees: what is behind the leaves of those in front; along a river it is no slab: heads that lean out over the water with the light on them, and dark between and under them)
    // (how it faces: every crown its own way, and farther off heaps of crowns)
    vec2 heap5 = 1.35 * (slow5.rg - 0.5) - 0.16; lean5 = vec3(n5.x * 0.80 + heap5.x * (0.4 + 1.1 * far5), 0.0, n5.y * 0.80 + heap5.y * (0.4 + 1.1 * far5)) * roof; reach5 = mix(1.0, smoothstep(0.08, 0.55, deep5) * 1.12, roof * (1.0 - 0.6 * far5)); reach5 *= 1.0 - (0.55 - 0.25 * bank0) * roof * smoothstep(0.15, 0.5, 1.0 - flat1.y);      // (a wall of trees shades itself: with the sun low it stood there like a bank of clay)
    if (uDayK.w > 0.0) reach5 *= 1.0 - 0.80 * uDayK.w * roof * smoothstep(0.05, 0.80, dot(rd.xz / max(length(rd.xz), 1e-3), uSunAz));      // (whoever looks toward a low sun sees the side of every crown that is in its own shade. Painted flat they were all lit, and the forest beyond the last standing trees a dry plain with bushes on it)
    // (an open bog: sedge and floating grass, and black pools that hold the sky)
    if (stand5.w > 0.0) { float reed5 = textureLod(uNoise, p / 13.0, max(0.0, log2(metres * 128.0 / 13.0))).g - 0.5, pool5 = smoothstep(0.52, 0.59, 0.55 * mid + 0.45 * fine + 0.10 * (n2 - 0.5) + 0.34 * reed5), bog5 = stand5.w; leafy = mix(leafy, mix(mix(vec3(0.040, 0.048, 0.018), vec3(0.088, 0.082, 0.036), smoothstep(0.30, 0.70, fine + 0.9 * reed5)), vec3(0.012, 0.012, 0.009), pool5), bog5); lean5 *= 1.0 - bog5; reach5 = mix(reach5, 1.0, bog5); pond9 = bog5 * pool5; roof *= 1.0 - bog5; }
  }`;
// The banks of the rivers, for every point of the picture (DELTA, round 38). The land's squares are 20 to 160 metres wide and an arm of the river is a hundred: whatever was done to their corners, now one stood in the water and now one in the trees, and the banks ran along
// like the teeth of a saw. So the squares are only the screen that this is painted on. A look goes in a straight line; where it comes down through the height of the tree tops (vRel.y over the water), is there forest? Then that is what he sees, and not what lies behind it. If
// not, it goes on down until it meets the side of the forest, or the mud, or the water. The picture of shores says to the metre where they are, and it is smooth. p, land, uv, uv2, flat1, metres, goX, goY, mid and fine are moved to the place that is really seen.
export const BANK_PARS = /* glsl */`
uniform highp usampler2D uHeights; uniform vec4 uGrid;
float topAt(vec2 at) { ivec2 i = clamp(ivec2(floor((at + uGrid.z) / (2.0 * uGrid.z / uGrid.w))), ivec2(0), ivec2(int(uGrid.w) - 2)); return uGrid.y + uGrid.x * float(max(max(texelFetch(uHeights, i, 0).r, texelFetch(uHeights, i + ivec2(1, 1), 0).r), max(texelFetch(uHeights, i + ivec2(1, 0), 0).r, texelFetch(uHeights, i + ivec2(0, 1), 0).r))); }      // (the highest of the four places round it)
float wall9 = 0.0, high9 = 0.0, side9 = 0.0, shade9 = 1.0;      // (1: this is the side of the forest; how high up it, 0 at the water to 1 at the tops)
float forestAt(vec2 at, vec2 at0, float up) {      // metres to the edge of the forest: over 0 in it (up: how high over the water, 0 to 1: heads hang out over it, and under them it stands back)
  vec2 u = at / (2.0 * uHalf) + 0.5 + 0.5 / UGRID; float s = (textureLod(uOpen, u + 0.5 / UGRID, max(0.0, log2(metres / 60.0))).g - 0.50196) * 255.0; if (s > 22.0) return -8.0 - s; float f = textureLod(uGround, u, max(0.0, log2(metres / 30.0))).r; if (f < 0.05) return -20.0; if (f > 0.95 && s < -50.0) return -8.0 - s; vec2 n = textureLod(uNoise, (at0 + up * vec2(31.0, -23.0)) / 71.0, max(0.0, log2(metres * 128.0 / 71.0))).rg - 0.5;
  return min(-8.0 - s, f > 0.95 ? 200.0 : (f - 0.5) * 26.0 + 7.0) + 24.0 * n.x + 12.0 * n.y - 5.0 * smoothstep(0.45, 0.0, up); }
`;
export const BANK_GLSL = /* glsl */`
  float deep9 = 1.0 / gl_FragCoord.w, px9 = (1.0 + deep9 / dist) * deep9 / (projectionMatrix[1][1] * uVeilRes.y);      // (how large a point of the picture is out there)
  if (vRel.z > 0.01 && inside > 0.5) {
    float top9 = vRel.y, a9 = clamp(vRel.x, 0.0, top9), l9 = max(length(rd.xz), 1e-3), m9 = rd.y / l9, far9 = dist * l9, moved9 = 0.0; vec2 go9 = rd.xz / l9; int hit9 = 0;      // (hit9: 1 the tops, 2 the side, 3 mud or water)
    float s9 = (textureLod(uOpen, uv2, max(0.0, log2(metres / 40.0))).g - 0.50196) * 255.0; bool out9 = a9 < 0.5 && s9 > 16.0 && m9 < 0.0 && (a9 - top9) / m9 < s9 - 16.0; if (!out9 && a9 < 4.0 && s9 < 16.0 && dist < 900.0 && m9 < 0.0) { float u9 = (a9 - top9) / m9; if (u9 < 320.0) out9 = textureLod(uGround, uv - go9 * (0.5 * u9) / (2.0 * uHalf), log2(max(u9, 40.0) / 20.0) + 0.5).r < 0.01; }      // (nor on open ground: one look at the whole way says that no forest is on it)
    if (out9) bank0 = 0.0; else {      // (so far out in the river no tree can stand before it)
    if (s9 > -42.0 || a9 < 0.6 * top9) {      // (deep in the forest the squares are as good)
      float t0 = m9 < -1e-4 ? (a9 - top9) / -m9 : -1e6; bool over9 = t0 > -0.98 * far9; t0 = max(t0, -0.98 * far9);
      // (only the strip between the squares' wall and the true edge: what stands deeper in the forest hides by itself what is behind it, or it is lower than was thought)
      float c0 = over9 ? forestAt(land + go9 * t0, p + go9 * t0, 1.0) : -1.0;
      if (c0 > 0.0 && t0 < mix(-10.0, -45.0, smoothstep(500.0, 1300.0, dist)) && dist < 6000.0 && topAt(land + go9 * t0) < vWorld.y - a9 + top9 - 5.0) c0 = -1.0;      // (over lower trees he sees farther)
      if (c0 > 0.0 && (t0 > -9.0 || c0 < mix(42.0, 200.0, smoothstep(3800.0, 6200.0, dist)))) { hit9 = 1; moved9 = t0; }
      else {
        float low9 = a9 * smoothstep(5.0, 11.0, a9), t1 = m9 < -1e-4 ? min(low9 / -m9, 200.0) : 200.0, t = 0.0, c = t0 > -0.01 ? -1.0 : forestAt(land, p, a9 / top9);
        if (c >= 0.0) { hit9 = 2; for (int i = 0; i < 3; i++) { t = max(t - max(min(c, 60.0), 0.5), t0); c = forestAt(land + go9 * t, p + go9 * t, clamp((a9 + m9 * t) / top9, 0.0, 1.0)); if (c < 0.6) break; } moved9 = t; }
        else if (low9 > 0.0 || m9 > -1e-4) { t = min(1.0, t1); for (int i = 0; i < 4; i++) { c = forestAt(land + go9 * t, p + go9 * t, clamp((a9 + m9 * t) / top9, 0.0, 1.0)); if (c > -1.0) { hit9 = 2; break; } if (t >= t1) break; t = min(t - c, t1); } moved9 = t; if (hit9 == 0) { if (m9 < -1e-4 && t1 < 199.0) hit9 = 3; else { moved9 = 0.0; hit9 = low9 > 0.0 ? 1 : 0; } } }
        else hit9 = 3;
      }
    }
    if (hit9 > 0) {
      vec2 by9 = go9 * moved9; p += by9; land += by9; uv += by9 / (2.0 * uHalf); uv2 = uv + 0.5 / UGRID; high9 = clamp((a9 + m9 * moved9) / max(top9, 1.0), 0.0, 1.0); bank0 = hit9 < 3 ? min(vRel.z * 2.0, 1.0) : 0.0;
      side9 = vWorld.y - a9 + high9 * top9; if (hit9 == 3 && s9 < 9.0) shade9 = mix(0.42, 1.0, smoothstep(-1.0, 13.0, -forestAt(land, p, 0.6)));      // (the mud under the first branches, and the water beside it)
      if (hit9 == 2) { wall9 = 1.0; vec2 e9 = vec2(24.0 / (2.0 * uHalf), 0.0), w9 = vec2(textureLod(uOpen, uv2 + e9, 0.0).g - textureLod(uOpen, uv2 - e9, 0.0).g, textureLod(uOpen, uv2 + e9.yx, 0.0).g - textureLod(uOpen, uv2 - e9.yx, 0.0).g); w9 = normalize(w9 - go9 * 0.01); flat1 = normalize(vec3(w9.x, 0.45, w9.y)); metres = px9; goX = vec2(px9, 0.0); goY = vec2(0.0, px9); }
      else if (a9 < top9 - 0.5) { float k9 = smoothstep(0.5, 3.0, top9 - a9); flat1 = normalize(mix(flat1, vec3(0.0, 1.0, 0.0), k9)); if (a9 < 1.0 && abs(moved9) < 0.5) k9 = 0.0; float n9 = max(-rd.y, 0.03); metres = mix(metres, px9 * max(inversesqrt(n9), 0.26 / n9), k9); goX = mix(goX, vec2(-go9.y, go9.x) * px9, k9); goY = mix(goY, go9 * px9 / n9, k9); }
      lodM = log2(metres); if (abs(moved9) > 0.5) { vec2 q9 = p + vWorld.y * vec2(0.30, 0.20); mid = textureLod(uNoise, q9 / 330.0, max(0.0, lodM - 1.4)).r; fine = textureLod(uNoise, q9 / 41.0, lodM + 2.632268).g; }
    } }
  }
`;
// The rivers as they are from above (the land's own water, land-shader.js, has ripples, froth and mirror, all of them gone by 700 metres: from there it was beige paint). The current draws what it carries out into streaks a quarter of a mile long, pale and dark;
// along the inner banks lie shoals and bars of sand, drawn out the same way; and the wind roughens it in fields, darker, for they lean toward whoever looks
export const WATER_PARS = /* glsl */`
uniform mat4 projectionMatrix; uniform sampler2D uWave, uWeather; uniform vec3 uDrift; float rough9 = 0.0, near7 = 0.0, moon8 = 0.0;      // (rough9: how much wind lies on the river)
float pond9 = 0.0;      // (still water on the land: how much of a mirror it is)
float blackOf(vec2 at) { return smoothstep(600.0, -600.0, at.x + 5200.0 - (at.y + 8800.0) * 0.175 + 9999.0 * step(at.y, -9000.0)); }      // (the country of the Black Water, west of a line)
`;
export const WATER_GLSL = /* glsl */`
  if (river > 0.01 && fallK < 0.4 && lies.a < 0.02) {
    // (how far across it a point lies is told by the picture of shores: lines that keep to the banks, wandering, drawn out along it. In the middle of a wide one, where that says nothing more, great slow swirls)
    float m8 = metres * 0.6; vec2 slow8 = textureLod(uNoise, p / 570.0 + 0.21, 0.0).rg; float n8 = slow8.g, s8 = shoreM + 90.0 * (n8 - 0.5) + 30.0 * (mid - 0.5), t8 = dot(p, vec2(0.00052, 0.00037)); vec2 x8 = vec2(m8, 0.0), y8 = vec2(0.0, m8 * 0.0006);
    float a8 = 0.0, b8 = 0.0, mid8 = smoothstep(70.0, 118.0, shoreM); if (mid8 < 1.0) { a8 = textureGrad(uNoise, vec2(s8 / 410.0, t8), x8 / 410.0, y8).g - 0.5; b8 = textureGrad(uNoise, vec2(s8 / 131.0 + 0.4, t8 * 3.1), x8 / 131.0, y8 * 3.0).r - 0.5; }
    if (mid8 > 0.0) { vec2 q8 = p / 1150.0 + 0.06 * vec2(n8, mid); a8 = mix(a8, 0.62 * (textureLod(uNoise, q8, max(0.0, log2(metres * 128.0 / 1150.0))).r - 0.5), mid8); b8 = mix(b8, 0.42 * (textureLod(uNoise, q8.yx * 3.7, max(0.0, log2(metres * 128.0 / 310.0))).g - 0.5), mid8); }
    float streak8 = smoothstep(-0.24, 0.24, a8 + 0.7 * b8 + 0.25 * (n8 - 0.5)), clear8 = 1.0 - 0.8 * clamp(foam9 * 3.0, 0.0, 1.0); alb *= mix(vec3(1.0), mix(vec3(0.84, 0.88, 0.93), vec3(1.13, 1.10, 1.04), streak8), river * clear8 * (0.45 + 0.55 * smoothstep(0.4, 2.2, metres)));      // (from near by no man sees that it is streaked)
   
    // (shoals and bars: out from the bank as far as the river lays them down: water that grows paler, then wet mud, then sand that has dried)
    float high8 = 3.4 * (n8 - 0.55) + 0.9 * a8 + 0.8 * b8 - shoreM / 70.0 + 0.16 * (fine - 0.5), off8 = smoothstep(2.0, 4.0, vWorld.y) * smoothstep(750.0, 950.0, distance(land, vec2(2700.0, 8780.0))) * (1.0 - blackOf(land));      // (none in the town, none in the Black Water: it carries nothing)
    alb = mix(alb, vec3(0.128, 0.104, 0.071) * (1.0 - 0.92 * night9), river * off8 * 0.55 * smoothstep(-0.70, 0.0, high8));
    float sand8 = off8 * river * smoothstep(-0.05, 0.17 + 0.01 * metres, high8); if (sand8 > 0.0) { float dry8 = smoothstep(0.12, 0.60, high8 + 0.30 * (fine - 0.5) + 0.2 * b8); alb = mix(alb, mix(vec3(0.073, 0.060, 0.045), vec3(0.196, 0.170, 0.130), dry8) * ((0.70 + 0.60 * fine) * (1.0 - 0.72 * night9) * (1.0 - 0.45 * uDayK.w)), sand8);      // (by night the land is lit far more than a night lights it: sand would be snow)
      river *= 1.0 - sand8; N = normalize(mix(N, vec3(0.0, 1.0, 0.0), sand8)); gloss = max(gloss, sand8 * 0.8 * (1.0 - dry8)); }
    // (water hyacinth: green rafts of it lie along the banks and in the still corners, torn at the edge, with their own small shadow on the water beside them)
    { float mat8 = 0.62 * fine + 0.19 + 0.42 * (mid - 0.5) + 0.52 * (n8 - 0.5) + 0.07 * exp(-shoreM / 26.0) - 0.0020 * max(shoreM - 30.0, 0.0) , much8 = off8 > 0.0 || blackOf(land) < 0.5 ? smoothstep(0.612, 0.636 + 0.006 * metres, mat8) : 0.0; alb *= 1.0 - 0.35 * river * smoothstep(0.575, 0.61, mat8) * (1.0 - much8);
      if (much8 > 0.0) { alb = mix(alb, mix(vec3(0.021, 0.031, 0.011), vec3(0.053, 0.066, 0.023), clamp(0.5 + 2.6 * (textureLod(uNoise, p / 7.3, max(0.0, log2(metres * 128.0 / 7.3))).g - 0.5), 0.0, 1.0)) * (1.0 - 0.55 * night9), river * much8 * 0.94); N = normalize(mix(N, vec3(0.0, 1.0, 0.0), much8)); foam9 = max(foam9, much8); } }
    float wind8 = smoothstep(-0.16, 0.18, 0.6 * (slow8.r - 0.5) + 0.35 * (mid - 0.5) + 0.25 * a8); rN = normalize(rN - vec3(rd.x, 0.0, rd.z) * (0.13 + 0.10 * smoothstep(0.30, 0.10, -rd.y)) * wind8); rough9 = wind8;
    // (and near by it is water and not a field of clay: the sea's own wind waves, a river's size, in two directions, running with the current)
    if (metres < 2.0) { const mat2 u7 = mat2(0.829, 0.559, -0.559, 0.829), v7 = mat2(0.292, -0.956, 0.956, 0.292); vec2 p7 = p + run0 * uTime * 0.6, b7 = v7 * p7 / 61.0 + 0.05 * vec2(n8 - 0.5, mid - 0.5) + vec2(0.021 * uTime, 0.0); near7 = 1.0 - smoothstep(1.0, 2.0, metres);
      vec2 lean7 = (textureLod(uWave, b7, max(0.0, log2(metres * 512.0 / 61.0) + 0.2)).rg * 2.0 - 1.0) * v7 * 0.14; if (metres < 1.1) lean7 += (textureGrad(uWave, u7 * p7 / 17.0 + 0.07 * vec2(mid - 0.5, n8 - 0.5) + vec2(0.055 * uTime, 0.0), u7 * goX / 17.0, u7 * goY / 17.0).rg * 2.0 - 1.0) * u7 * (0.12 * (1.0 - smoothstep(0.55, 1.1, metres)));
      lean7 *= (0.30 + 0.85 * wind8) * near7; rN = normalize(rN + vec3(lean7.x, 0.0, lean7.y)); alb *= mix(1.0, clamp(1.0 - 1.5 * dot(lean7, uSunAz), 0.6, 1.4) * (1.0 - 0.36 * near7), river); }      // (whoever looks steeply down sees no sky in them, but the light in the brown of their sides. The small ones only near by: a point of the picture farther off covers a whole one)
  }
  alb *= mix(1.0, 1.0 - 0.58 * uDayK.w, river) * mix(shade9, 1.0, 0.5 * river);      // (with a low sun a river gives back the sky and little of its own brown)
`;
// What it holds of the sky: the clouds that hang over it, looked up in the picture of them where the mirrored ray leaves (as the sea does: shaders.js), drawn out up and down by the small waves, clear in the calm lanes and dull where the wind is on it
export const MIRROR_GLSL = /* glsl */`
    {
      float sd8 = mix(0.022, 0.085, rough9); vec3 n8 = normalize(vec3(rN.x, rN.y * mix(1.8, 1.0, near7), rN.z)); sd8 *= 1.0 - 0.5 * near7; if (night9 > 0.5) { far9 = skyAt(r9) * (0.75 + 0.25 * vCloud) * clamp(uAmbK / 8.0, 1.0, 3.2); far9 = mix(far9, dot(far9, vec3(0.3, 0.6, 0.1)) * vec3(0.90, 1.0, 1.08), 0.55 * vVeil.x); } else { r9 = reflect(rd, n8); r9.y = sqrt(r9.y * r9.y + 0.0010) + sd8 * 0.8; r9 = normalize(r9); flat9 = max(length(r9.xz), 1e-3); far9 = skyAt(r9) * (0.80 + 0.20 * vCloud); far9 = mix(far9, vec3(dot(far9, vec3(0.3, 0.6, 0.1))) * vec3(1.06, 1.0, 0.94), 0.30 * uDayK.w); }
      float g8 = 1.0 - clamp(dot(-rd, n8), 0.0, 1.0); f9 = mix(0.02 + 0.98 * pow(g8, 5.0 * exp(-2.69 * sd8)) / (1.0 + 22.7 * sd8 * sd8 * sqrt(sd8)), f9, night9); f9 = min(f9 * (1.0 + 0.9 * uDayK.w) + 0.07 * uDayK.w + (1.0 - night9) * (0.030 + near7 * (0.045 + 1.10 * max(dot(rN.xz, rd.xz), 0.0))), 0.95);      // (near by every small wave that leans away from him holds the sky, and that is how he sees that it is water: without it a river by noon was a field of clay)
      float edge8 = 0.0; vec4 c8 = vec4(0.0, 0.0, 0.0, 1.0);
      vec3 v8 = mat3(viewMatrix) * r9; if (v8.z < -0.1 && f9 > 0.05) { vec2 at8 = vec2(projectionMatrix[0][0] * v8.x, projectionMatrix[1][1] * v8.y) / -v8.z, rim8 = clamp((1.0 - abs(at8)) * 3.6, 0.0, 1.0); edge8 = rim8.x * rim8.y;
        if (edge8 > 0.0) { float d8 = sd8 * 1.9, j8 = fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5) - 0.5; c8 = 0.5 * (textureLod(uCloudTex, clamp(at8 + vec2(0.25 * d8 * j8, d8 * (0.7 * j8 - 0.55)), -0.99, 0.985) * 0.5 + 0.5, 0.0) + textureLod(uCloudTex, clamp(at8 + vec2(-0.25 * d8 * j8, d8 * (0.7 * j8 + 0.55)), -0.99, 0.985) * 0.5 + 0.5, 0.0)); } }
      // (whoever looks steeply down sees in it what hangs over his head, and that is not in the picture: the map says where the clouds are. White by day, and in the evening the colour of the last sun)
      vec3 other8 = far9; if (edge8 < 1.0 && r9.y > 0.10) { vec2 over8 = p + r9.xz / r9.y * clamp(uCloudLow - vWorld.y + 250.0, 700.0, 2600.0); float many8 = smoothstep(0.05, 0.42, textureLod(uWeather, (over8 - uDrift.xy) / 65536.0, 1.0).r) * (1.0 - 0.7 * vVeil.x) * smoothstep(0.10, 0.20, r9.y) * (1.0 - night9); float lum8 = dot(far9, vec3(0.3, 0.6, 0.1)); other8 = mix(far9, lum8 * mix(vec3(1.70), 1.45 * sunE / max(dot(sunE, vec3(0.3, 0.6, 0.1)), 1e-4), 0.55 * uDayK.w), 0.80 * many8); }
      far9 = mix(other8, far9 * c8.a + c8.rgb, edge8);
    }
`;

// The wall of the tableland and the teeth: lying beds, some hard and some eaten out from under them, so that ledges throw a shadow and carry green; great faces that came down lately, pale and rusty, beside old black ones; cracks where they will come down next;
// and from the ledges what the rains have drawn down. (Before that: streaks from the lip to the foot, evenly, a curtain)
export const CLIFF_GLSL = /* glsl */`
  if (rocky > 0.02 && steep > 0.25) { float turn7 = floor(atan(flat1.z, flat1.x) * 1.2732395 + 0.5) * 0.7853982, run7 = dot(p, vec2(-sin(turn7), cos(turn7))), tall7 = smoothstep(0.25, 0.55, steep) * min(rocky * 1.4, 1.0);
    float far7 = max(metres, 0.7 * fwidth(vWorld.y)), l7 = max(0.0, log2(far7 * 128.0 / 380.0)), big7 = textureLod(uNoise, vec2(run7, vWorld.y * 0.9) / 380.0 + 0.2, l7).r, y7 = vWorld.y + 60.0 * (vSlow.y - 0.5) + 14.0 * (vVeil.z - 0.5) + 9.0 * (mid - 0.5) + 2.0 * (fine - 0.5);
    float bed7 = textureGrad(uNoise, vec2(run7 / 1500.0, y7 / 210.0), vec2(far7 / 1500.0, 0.0), vec2(0.0, far7 / 210.0)).g, thin7 = textureGrad(uNoise, vec2(run7 / 420.0 + 0.4, y7 / 67.0), vec2(far7 / 420.0, 0.0), vec2(0.0, far7 / 67.0)).r, under7 = textureGrad(uNoise, vec2(run7 / 1500.0, (y7 + 5.0) / 210.0), vec2(far7 / 1500.0, 0.0), vec2(0.0, far7 / 210.0)).g;
    vec2 down7 = textureGrad(uNoise, vec2(run7 / 270.0 + 0.10 * (mid - 0.5), vWorld.y / 1700.0), vec2(far7 / 270.0, 0.0), vec2(0.0, far7 / 1700.0)).rg; float ledge7 = clamp((bed7 - under7) * 9.0, -1.0, 1.0), seam7 = abs(down7.r - 0.5), wet7 = down7.g;
    vec3 face7 = mix(vec3(0.50, 0.51, 0.50), vec3(0.86, 0.78, 0.63), smoothstep(0.44, 0.60, 0.75 * big7 + 0.25 * bed7)); face7 *= 0.62 + 0.62 * smoothstep(0.38, 0.60, 0.55 * bed7 + 0.45 * thin7); face7 *= 1.0 - 0.45 * max(ledge7, 0.0); face7 *= 1.0 - 0.55 * smoothstep(0.012 + 0.0012 * far7, 0.0, seam7);
    /* (and it does not weather alike all along: a face that came down last century beside one that has stood since the sea was here; buttresses, and the dark between them) */ float old7 = smoothstep(0.40, 0.62, textureLod(uNoise, vec2(run7 / 940.0 + 0.6, vWorld.y / 1300.0), 0.0).b + 0.35 * (big7 - 0.5)), stand7 = textureLod(uNoise, vec2(run7 / 610.0, vWorld.y / 2600.0), 0.0).r - 0.5; face7 *= mix(1.22, 0.62, old7) * clamp(1.0 + 2.4 * stand7, 0.5, 1.4);
    face7 *= mix(vec3(1.0), vec3(0.42, 0.42, 0.44), smoothstep(0.54, 0.66, wet7 + 0.10 * (big7 - 0.5)) * smoothstep(0.62, 0.42, big7)); alb *= mix(vec3(1.0), face7, tall7);
    float green7 = tall7 * smoothstep(0.54, 0.66, 0.40 * thin7 + 0.36 * fine + 0.12 * mid + 0.24 * max(-ledge7, 0.0) + 0.16 * (old7 - 0.4) + 0.05); alb = mix(alb, vec3(0.030, 0.042, 0.016) * (0.6 + 0.8 * fine), 0.92 * green7); N = normalize(N + vec3(0.0, 0.55 * ledge7 * -tall7, 0.0)); }
`;
// The sun's road on it: as many of the small waves throw him the sun as lean the right way, and of a river's there are fewer that lean far than of the sea's: narrow and long under a low sun, broken by the calm lanes and, near by, wave by wave
export const ROAD_GLSL = /* glsl */`
    { vec3 h8 = normalize(uSunDir - rd); vec2 need8 = h8.xz / max(h8.y, 0.05) - near7 * rN.xz / rN.y; float wide8 = mix(0.0022, 0.0095, rough9) * mix(1.0, 0.60, near7), many8 = exp(-dot(need8, need8) / wide8) / (3.1416 * wide8), t8 = 1.0 - clamp(dot(h8, uSunDir), 0.0, 1.0), spec8 = many8 * (0.02 + 0.98 * t8 * t8 * t8 * t8 * t8) / (4.0 * max(-rd.y, 0.05));
      spec8 *= mix(0.55 + 0.9 * smoothstep(0.40, 0.62, fine), 1.0, near7); moon8 = night9 > 0.0 ? smoothstep(0.10, 0.80, exp(-dot(need8, need8) / 0.0060)) : 0.0; float most8 = mix(0.55, 2.3, uDayK.w); road9 = sunE * sun * most8 * (1.0 - exp(-spec8 / most8)) * (1.0 - 0.85 * vVeil.x); }
`;
