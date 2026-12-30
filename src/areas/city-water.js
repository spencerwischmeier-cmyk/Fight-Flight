// The city in the water (LAND, round 44): the bay, the river and the canals carry Halcyon upside down, by night as long wavering streaks of lit windows and lamps, by day as glass and stone.
// Thousands of towers can't be mirrored. But whoever looks at that water sees one of three walls of houses in it: the front on the bay, the west bank of the river, its east bank. Each is one strip of a small picture (made here out of the houses that stand, once),
// and the sea's shader finds by one sum where a mirrored glance meets the wall it goes to. A fourth strip is the Long One's lamps, for whoever looks out to sea.
// The words are put into the sea's shader as the country comes up and taken out again as it is left (a second shader beside the first, same numbers): a player elsewhere has nothing of it.
import { RIVER, LONG_ONE, riverX } from './city-plan.js';
import { MID } from '../delta-air.js';
const W = 1024, ROWS = 4, RH = 64, HIGH = 760, X0 = -8400, X1 = 6000, Z0 = -10400, Z1 = -400;      // (metres one strip is high; which stretch of x, or of z, it covers)
const f = v => Number(v).toFixed(1), P = RIVER.points.filter(p => p[1] >= -10800);
export const CITY_SEA = /* glsl */`
uniform sampler2D uCityRef; uniform vec4 uCityAt, uCityDim;      // uCityAt: how much of it, how bright its lamps are in this light, how dark a night it is; uCityDim: how much light burns in Oldwater, the Stacks, the Glasshouse, Ironside
float cityRiver(float z) { ${P.map((p, i) => i === 0 ? '' : `if (z < ${f(p[1])}) return mix(${f(P[i - 1][0])}, ${f(p[0])}, smoothstep(${f(P[i - 1][1])}, ${f(p[1])}, z));`).join(' ')} return ${f(P.at(-1)[0])}; }
float cityCalm(vec2 at) { at -= ${f(MID)}; return at.y < -440.0 ? 0.30 : mix(1.0, 0.50, smoothstep(6400.0, 3400.0, at.y) * smoothstep(9500.0, 5000.0, abs(at.x + 600.0))); }
vec4 cityStrip(float u, float y, float row, float lod) { y = clamp(y, 1.0, ${f(HIGH - 14)}); return textureLod(uCityRef, vec2(u, (row + y / ${f(HIGH)}) / ${f(ROWS)}), lod); }
vec3 cityMirror(vec2 at, vec3 R, float sd, float own, vec3 far, vec3 wall) {
  at -= ${f(MID)}; float l = max(length(R.xz), 1e-3), up = R.y / l, row = -1.0, d = 0.0, u = 0.0, dim = 1.0; vec2 h = R.xz / l; h = normalize(h + vec2(-h.y, h.x) * own * sd * 0.35);
  float rx = cityRiver(at.y); bool inside = at.y < -470.0 && abs(at.x - rx) < 330.0;
  if (inside) { float side = 0.0, was = 0.0, t0 = 0.0, t1 = 30.0; for (int i = 0; i < 9; i++) { float z1 = at.y + h.y * t1; if (z1 > -430.0) break; float off = at.x + h.x * t1 - cityRiver(z1); if (abs(off) > 230.0) { side = off < 0.0 ? -1.0 : 1.0; float o0 = side * was; d = mix(t0, t1, clamp((230.0 - o0) / max(side * off - o0, 1.0), 0.0, 1.0)); break; } was = off; t0 = t1; t1 *= 1.75; }      // (the river bends: gone along, not reckoned as if it were straight)
    if (side == 0.0) return far; float z2 = at.y + h.y * d; if (z2 < -440.0 && d < 4200.0) { row = side < 0.0 ? 1.0 : 2.0; u = (z2 - ${f(Z0)}) / ${f(Z1 - Z0)}; dim = side < 0.0 ? uCityDim.y : uCityDim.z; } }
  else if (h.y < -0.03 && at.y > -560.0 && at.y < 9000.0) { d = max(at.y + 562.0, 2.0) / -h.y; float x2 = at.x + h.x * d; u = (x2 - ${f(X0)}) / ${f(X1 - X0)}; if (u > 0.0 && u < 1.0) { row = 0.0; dim = mix(mix(uCityDim.x, uCityDim.y, smoothstep(-4100.0, -3900.0, x2)), mix(uCityDim.z, uCityDim.w, step(5450.0, x2)), smoothstep(950.0, 1250.0, x2)); } }
  else if (h.y > 0.05 && at.y < 3500.0 && at.y > -560.0) { d = (3760.0 - at.y) / h.y; float x2 = at.x + h.x * d; u = (x2 - ${f(X0)}) / ${f(X1 - X0)}; if (u > 0.0 && u < 1.0) { row = 3.0; dim = max(uCityDim.x, uCityDim.w); } }
  float near9 = row > 0.5 && row < 2.5 ? smoothstep(2900.0, 700.0, d) : 1.0; if (row < 0.0) return far;
  // (rough water shows each lamp as a streak: many heights of the wall in one point of it, the more the rougher; and each patch of water a little higher or lower than the one beside it)
  float wide = max(d, 1.0) * (0.012 + 1.5 * sd), y0 = d * up, lod = clamp(log2(wide / 26.0), 0.0, 3.0); y0 += own * wide * 0.9; vec4 s = vec4(0.0);
  s += 0.34 * cityStrip(u, abs(y0), row, lod); s += 0.24 * cityStrip(u, abs(y0 + 0.75 * wide), row, lod); s += 0.24 * cityStrip(u, abs(y0 - 0.75 * wide), row, lod); s += 0.18 * cityStrip(u, abs(y0 + 1.6 * wide), row, lod);
  // (the lamps along the foot of the wall: the lowest line of the strip, seen in the water far up toward him)
  float foot = exp(-abs(y0) / (14.0 + 1.3 * wide)) * 22.0 / (22.0 + 0.55 * wide); s.rgb += 0.62 * foot * textureLod(uCityRef, vec2(u, (row + 0.012) / ${f(ROWS)}), 0.0).rgb;
  vec3 day = wall * mix(0.10, 0.30, clamp(dot(s.rgb, vec3(0.5)) / max(s.a, 0.05), 0.0, 1.0)); vec3 lit = s.rgb * s.rgb * uCityAt.y * dim; float fog = exp(-d * uHazeB * 0.9), a = min(s.a, 1.0) * (row > 2.5 ? 0.75 : 0.94);
  return mix(far, mix(day, far * 0.16, uCityAt.z), a * uCityAt.x * mix(0.35, 1.0, fog) * near9) + lit * 3.0 * uCityAt.x * fog * near9;
}
`;
export const patched = s => {
  const put = (a, b) => { if (!s.includes(a)) throw new Error('the sea has no place for the city: ' + a); s = s.replace(a, () => b); };
  put('vec3 ocean(vec3 ro, vec3 rd) {', CITY_SEA + 'vec3 ocean(vec3 ro, vec3 rd) {'); put('float calm = 0.0, floorK = 0.0;', 'steep *= mix(1.0, cityCalm(P), uCityAt.x); float calm = 0.0, floorK = 0.0;');
  put('float smooth1 = 1.0, gusts', 'if (uCityAt.x > 0.0) { float in8 = uCityAt.x * smoothstep(9000.0, 4500.0, P.y - 32768.0); body = mix(body, vec3(dot(body, vec3(0.25, 0.60, 0.15))) * vec3(0.62, 0.95, 0.92), 0.55 * in8) * (1.0 - 0.42 * in8); } if (uCityAt.x > 0.0 && t < 30000.0) skyR = cityMirror(P, R, sd, dice(floor(P / max(0.4, exp2(floor(far + 1.0)))) + floor(uTime * 3.0)) - 0.5, skyR, uFoamA + 0.5 * uFoamB); float smooth1 = 1.0, gusts'); return s;
};

// the strips: every house as it stands behind that edge, the far ones first, lower the farther back they are
export function* strips(tall) {
  const px = new Uint8Array(W * ROWS * RH * 4); let n = 4711; const r = () => (n = (n * 16807) % 2147483647) / 2147483647;
  const lists = [
    tall.filter(t => t.z > -3600).map(t => ({ u: (t.x - X0) / (X1 - X0), w: Math.max(t.w, t.d) * 0.5 / (X1 - X0), back: -530 - t.z, h: t.h, t })),
    tall.filter(t => t.x < riverX(t.z) - 200 && t.x > riverX(t.z) - 1500).map(t => ({ u: (t.z - Z0) / (Z1 - Z0), w: Math.max(t.w, t.d) * 0.5 / (Z1 - Z0), back: riverX(t.z) - 230 - t.x, h: t.h, t })),
    tall.filter(t => t.x > riverX(t.z) + 200 && t.x < riverX(t.z) + 1900).map(t => ({ u: (t.z - Z0) / (Z1 - Z0), w: Math.max(t.w, t.d) * 0.5 / (Z1 - Z0), back: t.x - riverX(t.z) - 230, h: t.h, t })),
  ]; yield;
  const dot = (row, i, j, a, c) => { if (i < 0 || i >= W || j < 0 || j >= RH) return; const o = ((row * RH + j) * W + i) * 4; for (let k = 0; k < 3; k++) px[o + k] = Math.min(255, Math.sqrt(c[k]) * 255); px[o + 3] = a; };
  for (let row = 0; row < 3; row++) { const L = lists[row].filter(e => e.back > -40).sort((a, b) => b.back - a.back); let k = 0;
    for (const e of L) { const seen = 1 / (1 + Math.max(0, e.back) / 1300), h = e.h * seen, i0 = Math.floor((e.u - e.w) * W), i1 = Math.ceil((e.u + e.w) * W), top = Math.min(RH - 2, Math.round(h / HIGH * RH)), cold = r() < 0.36, full = 0.05 + 0.32 * r() * r(), k1 = (0.5 + 0.5 * seen), dark = e.t.front === 'black'; const col = cold ? [0.62, 0.80, 1.0] : [1.0, 0.70, 0.36];
      for (let i = i0; i <= i1; i++) for (let j = 0; j <= top; j++) { const lit = dark ? 0.004 : full * (r() < 0.62 ? 0.35 + 1.1 * r() : 0.10) * k1; dot(row, i, j, 255, j >= top && !dark && r() < 0.25 ? [0.5, 0.45, 0.4] : col.map(c => c * lit)); } if (++k % 40 === 0) yield; } }
  // (lamps and shop fronts along the water; signs in colour here and there, low on the walls; and in the south the bridge: its road's lamps and the lamps on its towers)
  const signs = [[1.0, 0.10, 0.22], [0.10, 0.75, 1.0], [1.0, 0.25, 0.85], [0.25, 1.0, 0.55], [1.0, 0.55, 0.08], [0.45, 0.30, 1.0]];
  for (let row = 0; row < 3; row++) { for (let i = 0; i < W; i++) { const x = X0 + (i + 0.5) / W * (X1 - X0), z = Z0 + (i + 0.5) / W * (Z1 - Z0), town = row === 0 ? 1 : z > -5900 ? 1 : 0.25; if (r() < 0.75 * town) dot(row, i, 0, 255, r() < 0.7 ? [0.75, 0.46, 0.17] : [0.55, 0.62, 0.70]); else dot(row, i, 0, 200, [0.10, 0.07, 0.04]); if (row === 0 && x < -4000 && r() < 0.5) dot(row, i, 1 + Math.floor(r() * 2), 255, [0.30, 0.17, 0.06]); }
    for (let k = 0; k < 46; k++) { const i = Math.floor(r() * W), j = 2 + Math.floor(9 * r()), c = signs[Math.floor(r() * 6)], wide = 1 + Math.floor(r() * 3), z = Z0 + i / W * (Z1 - Z0); if (row > 0 && z < -5700 || row === 0 && i / W < 0.31) continue; for (let a = 0; a < wide; a++) for (let b = 0; b < 2; b++) { const o = ((row * RH + j + b) * W + Math.min(W - 1, i + a)) * 4; if (px[o + 3] > 200) dot(row, i + a, j + b, 255, c.map(v => v * 0.85)); } } }
  yield; { const deck = Math.round(LONG_ONE.deck / HIGH * RH); for (let i = 0; i < W; i++) { const x = X0 + (i + 0.5) / W * (X1 - X0); if (x > -7200 && x < 5800) { dot(3, i, deck, 230, i % 3 === 0 ? [0.85, 0.52, 0.18] : [0.16, 0.10, 0.05]); dot(3, i, deck - 1, 120, [0.05, 0.03, 0.02]); } } for (const [x] of LONG_ONE.towers) { const i = Math.round((x - X0) / (X1 - X0) * W); for (let j = 0; j < LONG_ONE.high / HIGH * RH; j++) for (let a = -1; a <= 1; a++) dot(3, i + a, j, 230, [0.22, 0.15, 0.08]); dot(3, i, Math.round(LONG_ONE.high / HIGH * RH), 255, [0.9, 0.05, 0.03]); } }
  return px;
}
export function* build(kit) {
  const T = kit.THREE, world = kit.land.lend.world, pass = world?.bgPass, C = kit.scenery.city; if (!pass?.material || !kit.land.u) return; const { towers } = yield* fetched(import('./city-houses.js')); const S = towers(); yield; const px = yield* strips(S.tall ?? []);
  const t = kit.use(new T.DataTexture(px, W, ROWS * RH, T.RGBAFormat)); t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; t.name = 'the city in the water'; kit.land.lend.renderer.initTexture?.(t); yield;
  const U = pass.material.uniforms, at = new T.Vector4(0, 0, 0, 0), dim = new T.Vector4(1, 1, 1, 1); U.uCityRef = { value: t }; U.uCityAt = { value: at }; U.uCityDim = { value: dim };
  const ways = [pass.mesh, world.backdrop].filter(Boolean).map(mesh => { const old = mesh.material, m = old.clone(); m.uniforms = old.uniforms; m.fragmentShader = patched(old.fragmentShader); return { mesh, old, m }; }), used = world.backdrop?.parent ? ways.filter(w => w.mesh === world.backdrop) : ways;
  // (made beside the game where the browser can; until it is there the water is as it was)
  let dead = false; const R = kit.land.lend.renderer; for (const w of used) { const probe = new T.Mesh(w.mesh.geometry, w.m); probe.frustumCulled = false; const s = new T.Scene(); s.add(probe); const was = R.getRenderTarget(); if (world.hdr) R.setRenderTarget(world.hdr); try { const p = R.compileAsync?.(s, kit.land.lend.camera, s); (p ?? Promise.resolve()).then(() => { if (!dead) { w.mesh.material = w.m; w.on = true; } }, e => console.warn('The city is not in the water:', e.message)); } finally { R.setRenderTarget(was); } yield; }
  kit.later(() => { dead = true; for (const w of ways) { if (w.mesh.material === w.m) w.mesh.material = w.old; w.m.dispose(); } delete U.uCityRef; delete U.uCityAt; delete U.uCityDim; });
  const L = C.lights; kit.each(() => { { const d = Math.min(1, Math.max(0, (kit.uniforms.uAmbK.value - 4) / 5)), dark = d * d * (3 - 2 * d); at.set(1, L.night, dark, 0); }; dim.set(L.of('oldwater') * L.all, L.of('stacks') * L.all, L.of('glasshouse') * L.all, L.of('ironside') * L.all); });
}
function* fetched(p) { let m = null; yield p.then(v => { m = v; }); return m; }
