// A sea of cloud that lies in the valleys of a country (the Highstair; SKY, round 36): how the ground, what grows and what is built goes into it and comes out of it. The cloud itself is the slab of src/world.js under a sky whose
// `cloud.sea` is 1 (src/areas/peaks-sky.js). Elsewhere all cloud on a line of sight counts as before the land for whoever flies over its foot, and as behind it for whoever flies under: right for islands, wrong for a mountain that
// stands up out of the cloud. Here every point of the ground asks how much of the way to it leads through the slab.
//
// `uCloudSea`: the slab's foot and its top on the whole (metres), how far it takes the sky's light from what lies under it, and 1 if there is one (World.setClouds). 0: every shader here answers what it answered before there was such a thing.

// The light under it (round 38). A lid of cloud takes the sun away and gives a good part of it back, grey and from everywhere above: under one at noon a valley is brighter than any shade in the open, not darker. uCloudSea.z says by how much of itself the open sky's light is less
// under it, or, under nought, more (the skies' `shade`: under `thin`, whose sky is nearly black, the valleys were night). amb: the sky's light at a place, y: what seaOver says there
export const SEA_LIT = /* glsl */`
vec3 seaLit(vec3 amb, float y) { return y > 1.001 ? mix(amb, vec3(dot(amb, vec3(0.30, 0.55, 0.15))) * vec3(0.94, 1.0, 1.05), min(1.2 * (y - 1.0), 0.88)) * y : amb * y; }
`;

// in the script of the corners: what is left of the sun (x; `was`: as the sky without a sea has it) and of the open sky (y) at a point
export const SEA_SUN = /* glsl */`
uniform vec4 uCloudSea;
vec2 seaOver(vec3 p, float was) {
  if (uCloudSea.w < 0.5) return vec2(was, 1.0);
  float clear = smoothstep(uCloudSea.y - 130.0, uCloudSea.y + 10.0, p.y), low = max(uCloudSea.y - 150.0 - p.y, 0.0);
  float sun = textureLod(uWeather, (p.xz - uDrift.xy + uSunDir.xz * (low / max(uSunDir.y, 0.09))) / 65536.0, 0.0).r, here = textureLod(uWeather, (p.xz - uDrift.xy) / 65536.0, 0.0).r;
  return vec2(mix(1.0 - 0.94 * smoothstep(0.05, 0.55, sun), 1.0, clear), 1.0 - uCloudSea.z * smoothstep(0.05, 0.75, here) * (uCloudSea.z < 0.0 ? smoothstep(uCloudSea.y - 130.0, uCloudSea.x + 60.0, p.y) : 1.0 - clear));      // (more light than in the open only right under it: the slopes that stand out of it have the sky's own)
}
${SEA_LIT}`;
// ...for whoever asks in the script of the points itself (a lake): how much of a lid is over p (the world's metres)
export const SEA_LID = /* glsl */`${SEA_LIT}
float seaLid(vec3 p) { return uCloudSea.w < 0.5 ? 0.0 : smoothstep(0.05, 0.75, textureLod(uWeather, (p.xz - uDrift.xy) / 65536.0, 0.0).r) * smoothstep(uCloudSea.y - 130.0, uCloudSea.x + 60.0, p.y); }
`;
// in the script of the points: the cloud before a thing at p, `dist` metres off, laid over its colour
export const SEA_VEILS = /* glsl */`
uniform sampler2D uWeather; uniform vec3 uDrift; uniform vec4 uCloudSea;
float beforeSea(vec3 p, float dist, float solid) {
  float low = uCloudSea.x + 40.0, eye = cameraPosition.y, level = clamp(p.y, low + 60.0, low + 220.0), k = clamp((eye - level) / (abs(eye - p.y) < 1.0 ? 1.0 : eye - p.y), 0.0, 1.0);
  vec2 w = textureLod(uWeather, (mix(cameraPosition.xz, p.xz, k) - uDrift.xy) / 65536.0, 0.0).rg;      // (the map where the line of sight goes through it)
  float top = uCloudSea.x + w.g * 3300.0, lo = min(p.y, eye), hi = max(p.y, eye), part = clamp((min(hi, top) - max(lo, low) + 1.0) / (hi - lo + 1.0), 0.0, 1.0), thick = part * smoothstep(0.08, 0.60, w.r);
  // (and for whoever skims over it or stands in it, the swells between him and there: three more looks at the map along the way. The cloud's own picture knows how far off it is, but only by throws of the dice: near by that was a net of little dark squares)
  if (lo < uCloudSea.y + 260.0 && hi > low) { float sum = 0.0; for (int i = 0; i < 3; i++) { float t = i == 0 ? 0.10 : i == 1 ? 0.35 : 0.72; vec3 q = mix(cameraPosition, p, t); vec2 m = textureLod(uWeather, (q.xz - uDrift.xy) / 65536.0, 0.0).rg; float up = uCloudSea.x + m.g * 3300.0; sum += (i == 0 ? 0.22 : i == 1 ? 0.31 : 0.47) * smoothstep(up + 25.0, up - 70.0, q.y) * smoothstep(low - 30.0, low + 50.0, q.y) * smoothstep(0.08, 0.60, m.r); } thick = max(thick, sum); }
  return (1.0 - exp(-dist * thick * 0.016)) * min(solid * 1.10, 1.0);
}
vec3 throughSea(vec3 col, vec3 p, float dist) { vec2 at = gl_FragCoord.xy / uVeilRes; vec4 cl = texture2D(uCloudTex, at); float solid = 1.0 - cl.a; return solid < 0.004 ? col : mix(col, cl.rgb / solid, beforeSea(p, dist, solid)); }
float leftBySea(vec3 p, float dist) { vec2 at = gl_FragCoord.xy / uVeilRes; float solid = 1.0 - texture2D(uCloudTex, at).a; return solid < 0.004 ? 1.0 : 1.0 - beforeSea(p, dist, solid); }
`;
// What a country builds with materials of its own (lamps of a line, people, birds, smoke, falling water ...) knows nothing of a sea of cloud, and shone through it. So whatever ShaderMaterial goes through `kit.use` in a country that has
// such a sea gets a few lines behind its own (kit.js, `use`): where the point stands is read back out of gl_Position, and the cloud before it is laid over it (a thing without glass), or taken off its strength (a see-through one). Those that
// already ask for the cloud's picture (`uCloudTex`) are left as they are. (Under a lid of cloud, and he in it or over it, the same: a lake lay in the white like a black hole, round 37.) The material's own words are not touched, but `main` is called `main0`
const WANTS = { uWeather: 'sampler2D', uCloudTex: 'sampler2D', uDrift: 'vec3', uCloudSea: 'vec4', uVeilRes: 'vec2', uCloudLow: 'float' }, MAIN = /void\s+main\s*\(\s*(?:void)?\s*\)/, once = t => t.split(MAIN).length === 2;
export function veiledText(vert, frag, how) {
  const own = new Set(); for (const [n, t] of Object.entries(WANTS)) { const less = frag.replace(`uniform ${t} ${n};`, ''); if (less !== frag) { own.add(n); frag = less; } }      // (one that says some of these itself, a lake: they have to stand before what is put before it)
  const lacks = Object.entries(WANTS).filter(([n]) => own.has(n) || !new RegExp(`\\b${n}\\b`).test(frag)), words = lacks.map(([n, t]) => `uniform ${t} ${n};`).join(' '), body = SEA_VEILS.slice(SEA_VEILS.indexOf('float beforeSea'));
  return [
    `varying vec3 vSeaP;\n${vert.replace(MAIN, 'void main0()')}\nvoid main() { main0(); vec3 v0 = vec3(gl_Position.x / projectionMatrix[0][0], gl_Position.y / projectionMatrix[1][1], -gl_Position.w); vSeaP = cameraPosition + v0 * mat3(viewMatrix); }\n`,
    `precision highp float; varying vec3 vSeaP; ${words}\n${body}${frag.replace(MAIN, 'void main0()')}\nvoid main() { main0(); if (uCloudSea.w > 0.5) { float far0 = distance(vSeaP, cameraPosition); ${how === 'solid' ? 'gl_FragColor.rgb = throughSea(gl_FragColor.rgb, vSeaP, far0);' : `float left0 = leftBySea(vSeaP, far0); ${how === 'light' ? 'gl_FragColor *= left0;' : 'gl_FragColor.a *= left0;'}`} } else if (cameraPosition.y > uCloudLow) { float far0 = smoothstep(120.0, 900.0, distance(vSeaP, cameraPosition)) * smoothstep(uCloudLow, uCloudLow + 40.0, cameraPosition.y); vec4 cl0 = texture2D(uCloudTex, gl_FragCoord.xy / uVeilRes); ${how === 'solid' ? 'gl_FragColor.rgb = gl_FragColor.rgb * mix(1.0, cl0.a, far0) + cl0.rgb * far0;' : how === 'light' ? 'gl_FragColor *= mix(1.0, cl0.a, far0);' : 'gl_FragColor.a *= mix(1.0, cl0.a, far0);'} } }\n`,
  ];
}
// (done as the chip is given the text, not before: some change their words after `use`, and one half of a pair would have been left without the other)
export function veiled(m, shared, THREE) {
  if (!m?.isShaderMaterial || m.isRawShaderMaterial || m.userData.veiled || m.blendDst === THREE.SrcColorFactor) return m;      // (the last: a dark laid on the ground, which is under whatever the ground is under)
  const see = m.transparent || m.blending === THREE.AdditiveBlending || m.blending === THREE.CustomBlending && m.blendDst !== THREE.ZeroFactor, how = !see ? 'solid' : m.blending === THREE.CustomBlending && m.blendSrc === THREE.OneFactor ? 'light' : 'glass', was = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.userData.veiled = how;
  m.onBeforeCompile = function (sh, renderer) {
    was.call(this, sh, renderer); if (/\buCloudTex\b/.test(sh.fragmentShader) || !once(sh.vertexShader) || !once(sh.fragmentShader)) return;
    [sh.vertexShader, sh.fragmentShader] = veiledText(sh.vertexShader, sh.fragmentShader, how); for (const n in WANTS) if (shared[n]) sh.uniforms[n] ??= shared[n];
  };
  m.customProgramCacheKey = () => `${key} in a sea of cloud, ${how}`; return m;
}
