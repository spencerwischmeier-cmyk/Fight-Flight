// The lava of Smokeholm (LAND, round 43): a picture of where it runs (fire-hot.js says so to the metre; a point every fourteen metres: how far inside its bank, which way it runs, how hot it is), and the words in the land's shader that paint it:
// a dark crust in plates that drift and break, bright in the cracks between them, brighter where it is quick and at its falls, crusted over at its sides; its light on what lies beside it. No draw of its own: the land's own squares carry it, to
// the horizon. `lava.set(name, k)` (scenery.lava): a side channel, or the Seam, open by k (0 to 1): the front comes down its bed; the few points it passes are painted anew.
import { ALL, SMOKE, HEARTH, KETTLE, SEAM } from './fire-lines.js';
import { fireAt, hotAt, OPEN } from './fire-hot.js';
import { MID } from './heights.js';

const CELL = 14, X0 = -10640, Z0 = -9100, W = 1344, D = 912;
export const uniforms = { uFire: { value: null }, uFireAt: { value: [X0, Z0, 1 / (W * CELL), 1 / (D * CELL)] }, uFireK: { value: 1 }, uWall: { value: [0, -9999, -9999, -9999] }, uWallWide: { value: [1, 1, 1] } };      // (uWall: how brightly a curtain of fire stands on the Seam now, and where along it its three gaps are; uWallWide: half their widths)
const W0 = SEAM[0], W1 = SEAM.at(-1), WL = Math.hypot(W1[0] - W0[0], W1[1] - W0[1]), WX = (W1[0] - W0[0]) / WL, WZ = (W1[1] - W0[1]) / WL;
// ---- in GLSL. fireOf(t): the colour of what is so hot (0 black, 0.35 dark red, 0.6 orange, 1 yellow, 1.3 nearly white)
export const LAVA_PARS = /* glsl */`
uniform vec4 uWall; uniform vec3 uWallWide; uniform sampler2D uFire; uniform vec4 uFireAt; uniform float uFireK; vec3 fire9 = vec3(0.0); float lava9 = 0.0, near9 = 0.0, wide9 = 0.0;
vec3 fireOf(float t) { t = max(t, 0.0); float a = t * t; float r = smoothstep(0.05, 0.80, t); return vec3(1.15 * r + 0.55 * a * a, 0.24 * a * r + 0.34 * a * a * a, 0.010 * a + 0.045 * a * a * a); }
`;
export const LAVA_GROUND = /* glsl */`
  { vec2 at9 = (land - uFireAt.xy) * uFireAt.zw; if (at9.x > 0.0 && at9.y > 0.0 && at9.x < 1.0 && at9.y < 1.0) { wide9 = textureLod(uFire, at9, 4.6).a * smoothstep(0.0, 0.03, min(min(at9.x, 1.0 - at9.x), min(at9.y, 1.0 - at9.y))); vec4 f9 = textureLod(uFire, at9, 0.0); if (f9.r > 0.004) {
    float d9 = f9.r * 168.0 - 108.0, rag9 = 7.0 * (fine - 0.5) + 5.0 * (mid - 0.5), soft9 = max(1.3, 0.75 * metres); vec2 go9 = (f9.gb - 0.50196) * 24.0; float in9 = smoothstep(-soft9, soft9, d9 + rag9) * smoothstep(0.03, 0.12, f9.a), hot9 = f9.a; near9 = hot9 * exp(min(d9, 0.0) / 21.0) * smoothstep(-92.0, -50.0, d9);
    if (in9 > 0.002) {
      // the crust drifts with the stream: two pictures of it, each carried along for a while, taking turns before they are drawn out of shape; once in plates as big as a street is wide, once in what those break into
      float beat9 = 0.045, t9 = uTime * beat9, a9 = fract(t9), b9 = fract(t9 + 0.5), k9 = abs(2.0 * a9 - 1.0), deep9 = smoothstep(0.0, 26.0, d9), run9 = 0.35 + 0.65 * deep9; vec2 way9 = go9 * run9 / beat9, wob9 = 9.0 * vec2(mid - 0.5, fine - 0.5);
      vec2 q1 = (p + wob9 - way9 * (a9 - 0.5)) / 96.0, q2 = (p + wob9 - way9 * (b9 - 0.5)) / 96.0 + 0.37; vec2 gx9 = goX / 96.0, gy9 = goY / 96.0; vec2 c9 = mix(textureGrad(uRills, q1, gx9, gy9).rg, textureGrad(uRills, q2, gx9, gy9).rg, k9), e9 = vec2(0.0, 0.5);
      if (metres < 1.2) e9 = mix(textureGrad(uRills, q1 * 4.3, gx9 * 4.3, gy9 * 4.3).rg, textureGrad(uRills, q2 * 4.3, gx9 * 4.3, gy9 * 4.3).rg, k9) * smoothstep(1.2, 0.4, metres); vec2 m9; { float t8 = uTime * 0.012, a8 = fract(t8), b8 = fract(t8 + 0.5), k8 = abs(2.0 * a8 - 1.0); vec2 way8 = go9 / 0.012, w8 = 60.0 * vec2(mid - 0.5, big - 0.5); m9 = mix(textureGrad(uRills, (p + w8 - way8 * (a8 - 0.5)) / 1050.0, goX / 1050.0, goY / 1050.0).ra, textureGrad(uRills, (p + w8 - way8 * (b8 - 0.5)) / 1050.0 + 0.41, goX / 1050.0, goY / 1050.0).ra, k8); }
      float fall9 = smoothstep(0.10, 0.34, 1.0 - flat1.y), core9 = smoothstep(2.0, 30.0, d9) * (0.65 + 0.7 * smoothstep(0.35, 0.65, m9.y));
      float crack9 = max(c9.r, 0.62 * e9.r), lake9 = smoothstep(45.0, 90.0, d9), pool9 = smoothstep(0.66, 0.80, m9.y), heat9 = max(crack9 * (1.0 - 0.80 * lake9 * (1.0 - pool9)), 1.05 * smoothstep(0.22, 0.95, m9.x) * lake9) * (0.50 + 0.72 * hot9) + (0.20 * hot9 * hot9 * core9 * (1.0 - 0.9 * lake9 * (1.0 - pool9)) + 0.05 * hot9 - 0.26 * (1.0 - core9)) + 0.22 * (c9.g - 0.5);
      float far9 = smoothstep(1.1, 4.0, metres) * (1.0 - fall9), cover9 = 0.95 * pow(smoothstep(0.16, 0.66, m9.x), 1.7) + 0.30 * pool9;
      if (fall9 > 0.01) { float across9 = dot(p, vec2(-go9.y, go9.x) / max(length(go9), 0.1)), g1 = textureLod(uNoise, vec2(across9 / 31.0, vWorld.y / 210.0 + uTime * 0.16), max(0.0, log2(metres * 128.0 / 31.0))).r, g2 = textureLod(uNoise, vec2(across9 / 9.0 + 0.4, vWorld.y / 90.0 + uTime * 0.33), max(0.0, log2(metres * 128.0 / 9.0))).g; float drop9 = clamp((702.0 - vWorld.y) / 122.0, 0.0, 1.0), torn9 = smoothstep(0.34 + 0.10 * drop9, 0.50, g1 + 0.30 * (g2 - 0.5) + 0.22 * smoothstep(4.0, 24.0, d9)); heat9 = mix(heat9, 1.12 - 0.34 * drop9 + 1.1 * (g1 - 0.5) + 0.9 * (g2 - 0.5), fall9); in9 *= mix(1.0, torn9, fall9); }      // (it comes over the lip nearly white, in strands, with black rock between them, and goes red as it falls)
      heat9 *= smoothstep(0.0, 0.5, hot9 + 0.25); vec3 burn9 = fireOf(heat9); if (far9 > 0.0) {      // (from far off no crack is seen: a dark red stream with bright streaks in it, a few hundred metres long, that go down with it; the lakes: black, with bright seams between plates as big as a village)
        float s1 = textureLod(uNoise, (p - go9 * uTime * 0.5) / 330.0, max(0.0, log2(metres * 45.0 / 330.0))).r, s2 = textureLod(uNoise, (TURN2 * p - TURN2 * go9 * uTime * 0.7) / 101.0, max(0.0, log2(metres * 45.0 / 101.0))).g, streak9 = smoothstep(0.46, 0.60, 0.60 * s1 + 0.40 * s2 + 0.03 * core9);
        vec3 deep9 = vec3(0.42, 0.082, 0.008), stream9 = deep9 * (0.10 + 0.16 * hot9) * (0.4 + 0.6 * core9) + vec3(1.36, 0.235, 0.014) * (0.80 * streak9 * (0.18 + 0.82 * core9) * hot9), sea9 = deep9 * 0.20 + fireOf(0.90) * cover9; burn9 = mix(burn9, mix(stream9, sea9, lake9), far9); }
      vec3 crust9 = vec3(0.016, 0.0145, 0.0145) * (0.7 + 0.9 * c9.g + 0.5 * (e9.g - 0.5));
      alb = mix(alb, crust9, in9); fire9 += burn9 * in9; N = normalize(mix(N, normalize(vec3(0.5 * (c9.g - 0.5), 1.0, 0.5 * (e9.g - 0.5))), in9)); gloss = mix(gloss, 0.25, in9); rocky *= 1.0 - in9; lava9 = in9; }
    // (its banks: crusted, still red in the joints right beside it)
    float bank9 = (1.0 - lava9) * exp(min(d9, 0.0) / 7.0) * hot9; if (bank9 > 0.03) { float j9 = textureGrad(uRills, p / 53.0, goX / 53.0, goY / 53.0).r; fire9 += fireOf(0.52 * smoothstep(0.35, 0.9, j9) * bank9); alb *= 1.0 - 0.45 * bank9; }
  } } }
`;
// (after the light: it glows; and what lies beside it is lit from the side the fire is on)
export const LAVA_LIGHT = /* glsl */`
  float seen9 = uFireK * mix(1.0, 0.42, night9) * mix(1.0, 0.30, smoothstep(3.9, 4.5, uAmbK) * (1.0 - night9)) * mix(1.0, 0.80, uDayK.w * (1.0 - night9));      // (how bright it is to an eye that is used to this sky)
  if (wide9 > 0.004) col += (max(alb, vec3(0.022)) * vec3(1.0, 0.27, 0.055)) * (wide9 * wide9 * (0.8 + 3.0 * night9) * (1.0 - lava9) * seen9);      // (and far beyond its banks, by night: the whole valley has its light)
  if (near9 > 0.012 && lava9 < 1.0) {      // (strong within twenty metres of the bank, gone after eighty, and only on what is turned to the fire)
    vec2 a9n = (land - uFireAt.xy) * uFireAt.zw, o9n = 20.0 * uFireAt.zw, g9n = vec2(textureLod(uFire, a9n + vec2(o9n.x, 0.0), 0.0).r - textureLod(uFire, a9n - vec2(o9n.x, 0.0), 0.0).r, textureLod(uFire, a9n + vec2(0.0, o9n.y), 0.0).r - textureLod(uFire, a9n - vec2(0.0, o9n.y), 0.0).r); g9n /= max(length(g9n), 0.02);
    col += (max(alb, vec3(0.018)) * vec3(1.0, 0.29, 0.062)) * (near9 * (2.4 + 5.2 * night9) * clamp(0.42 * N.y + 1.5 * dot(N.xz, g9n), 0.04, 1.3) * (1.0 - lava9) * seen9); }
  { vec2 h9 = land - vec2(${HEARTH.x.toFixed(1)}, ${HEARTH.z.toFixed(1)}); float r9h = length(h9); if (r9h < 2100.0 && vWorld.y < 900.0) { float in9h = smoothstep(2050.0, 1750.0, r9h), up9h = clamp((vWorld.y - 50.0) / 700.0, 0.0, 1.0), face9 = 0.35 + 0.65 * max(dot(N.xz, -h9 / max(r9h, 1.0)), 0.0); col += max(alb, vec3(0.03)) * vec3(1.0, 0.27, 0.06) * ((1.7 + 2.0 * night9) * seen9 * in9h * mix(1.0 - 0.75 * up9h, 2.1 * exp(-max(vWorld.y - 58.0, 0.0) / 150.0) * smoothstep(2000.0, 900.0, r9h), night9) * face9 * (1.0 - lava9)); }
    vec2 s9 = land - vec2(${SMOKE.x.toFixed(1)}, ${SMOKE.z.toFixed(1)}); float r9s = length(s9); if (r9s < 420.0) { float in9s = smoothstep(420.0, 340.0, r9s); col += max(alb, vec3(0.03)) * vec3(1.0, 0.27, 0.06) * ((3.0 + 3.0 * night9) * seen9 * in9s * (1.0 - 0.7 * clamp((vWorld.y - 1840.0) / 260.0, 0.0, 1.0)) * (0.4 + 0.6 * max(dot(N.xz, -s9 / max(r9s, 1.0)), 0.0)) * (1.0 - lava9)); } }
  // (the curtain of mission 57: a wall of fire two hundred metres high lights the plain before it; and where it has a gap, or one is coming, the ground is darker there: one sees from far off where to go)
  if (uWall.x > 0.01) { vec2 w9 = land - vec2(${W0[0].toFixed(1)}, ${W0[1].toFixed(1)}), t9w = vec2(${WX.toFixed(5)}, ${WZ.toFixed(5)}); float s9w = dot(w9, t9w), o9w = dot(w9, vec2(-t9w.y, t9w.x)), e9w = max(max(-s9w, s9w - ${WL.toFixed(1)}), 0.0), d9w = length(vec2(o9w, e9w)); if (d9w < 1500.0) { vec3 g9w = 1.0 - smoothstep(uWallWide * 0.7, uWallWide * 1.6 + 0.35 * abs(o9w), abs(vec3(s9w) - uWall.yzw)); float gap9 = 1.0 - 0.80 * max(g9w.x, max(g9w.y, g9w.z)) * smoothstep(1200.0, 200.0, abs(o9w)), lick9 = 0.80 + 0.40 * textureLod(uNoise, vec2(s9w / 260.0, uTime * 0.55), 0.0).r + 0.25 * (textureLod(uNoise, vec2(s9w / 90.0 + 0.4, uTime * 1.3), 0.0).g - 0.5), face9w = clamp(0.55 * N.y + 0.75 * dot(N.xz, -vec2(-t9w.y, t9w.x) * sign(o9w)), 0.10, 1.2);
    col += (0.6 * alb + 0.014) * vec3(1.0, 0.33, 0.065) * (uWall.x * 150.0 * seen9 * gap9 * lick9 * face9w / (2.2 + d9w * d9w / 24000.0) * (1.0 - smoothstep(1000.0, 1500.0, d9w)) * (1.0 - lava9)); } }
  col += fire9 * seen9 * (2.0 + 1.24 * smoothstep(13.0, 18.0, uAmbK));      // (more of it in the clear night of 53 than in the Hearth's dark, 60)
`;

// ---- the picture
const F = {}, put = (d, i, j) => {
  const o = (j * W + i) * 4; if (!fireAt(X0 + (i + 0.5) * CELL, Z0 + (j + 0.5) * CELL, F)) { d[o] = 0; d[o + 1] = d[o + 2] = 128; d[o + 3] = 0; return; }
  // (inside a narrow vein its middle is rounded off, or it would be a string of beads between two points)
  let m = F.d; if (m > 0 && F.k >= 0) { const e = F.w - m; m = (F.w * F.w - e * e) / (2 * F.w); } const v = (m + 105) / 168 * 255; d[o] = v < 1 ? 1 : v > 255 ? 255 : v; d[o + 1] = 128 + Math.max(-12, Math.min(12, F.x)) / 24 * 255; d[o + 2] = 128 + Math.max(-12, Math.min(12, F.z)) / 24 * 255; d[o + 3] = 255 * F.hot;
};
const boxOf = P => { let a = 1e9, b = -1e9, c = 1e9, e = -1e9; for (const [x, z, w] of P) { a = Math.min(a, x - w - 115); b = Math.max(b, x + w + 115); c = Math.min(c, z - w - 115); e = Math.max(e, z + w + 115); } const q = (v, o, n) => Math.max(0, Math.min(n - 1, Math.floor((v - o) / CELL))); return [q(a, X0, W), q(b, X0, W), q(c, Z0, D), q(e, Z0, D)]; };
export const lava = { at: hotAt, hot: (x, z) => hotAt(x - MID - 65536 * Math.round((x - MID) / 65536), z - MID - 65536 * Math.round((z - MID) / 65536)), open: OPEN, names: ALL.map(L => L.name), lines: ALL, dirty: new Set(),
  // how far it has come: k 0 (a dry bed) to 1 (it runs to its end)
  set(name, k) { k = Math.min(1, Math.max(0, k)); if (!(name in OPEN) || Math.abs(OPEN[name] - k) < 1e-4) return; OPEN[name] = k; this.dirty.add(name); },
  reset() { for (const L of ALL) this.set(L.name, L.open); },
};
export function* build(kit) {
  const T = kit.THREE, data = new Uint8Array(W * D * 4); for (let i = 0; i < data.length; i += 4) data[i + 1] = data[i + 2] = 128; yield;
  // (only where fire is: line by line, and the lakes)
  const done = new Uint8Array(W * D); let n = 0; const fill = function* ([a, b, c, e]) { for (let j = c; j <= e; j++) { for (let i = a, o = j * W + a; i <= b; i++, o++) if (!done[o]) { done[o] = 1; put(data, i, j); n++; } if (n > 1300) { n = 0; yield; } } };      // (each point once, a millisecond or two at a time)
  for (const L of ALL) for (let i = 1; i < L.line.length; i++) yield* fill(boxOf([L.line[i - 1], L.line[i]])); yield* fill(boxOf([[SMOKE.x, SMOKE.z, SMOKE.lake]])); yield* fill(boxOf([[HEARTH.x, HEARTH.z, HEARTH.ring[1]]])); yield* fill(boxOf([[KETTLE.x, KETTLE.z, KETTLE.r]]));
  const t = kit.use(new T.DataTexture(data, W, D, T.RGBAFormat)); t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.unpackAlignment = 1; t.needsUpdate = true; t.name = 'where the lava runs'; uniforms.uFire.value = t; const R = kit.land.lend.renderer; R.initTexture?.(t); yield;
  uniforms.uFireAt.value = new T.Vector4(X0, Z0, 1 / (W * CELL), 1 / (D * CELL));
  // a channel that opens or shuts: the points of its own piece of the picture, some rows a frame, handed over as a strip
  const jobs = new Map();
  const strip = (x0, x1, y0, y1) => { const gl = R.getContext?.(), on = R.properties?.get(t).__webglTexture; if (!gl || !on) return; const w = x1 - x0 + 1, h = y1 - y0 + 1, part = strip.list?.length === w * h * 4 ? strip.list : (strip.list = new Uint8Array(w * h * 4)); for (let y = 0; y < h; y++) part.set(data.subarray(((y0 + y) * W + x0) * 4, ((y0 + y) * W + x0 + w) * 4), y * w * 4);
    R.state.bindTexture(gl.TEXTURE_2D, on); R.state.pixelStorei(gl.UNPACK_ALIGNMENT, 1); R.state.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); R.state.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texSubImage2D(gl.TEXTURE_2D, 0, x0, y0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, part); R.state.unbindTexture(); };
  let due = 0, dueT = 0, ear = 0; const lap = d => d - 65536 * Math.round(d / 65536), EARS = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];
  kit.each((camera, time, dt) => {
    // (what is heard of it: the river under him, the three lakes; src/audio.js plays the loops)
    if (camera && (ear = (ear + 1) % 5) === 0) { const H = kit.scenery.heard; if (H) { const c = camera.position, x = lap(c.x - MID), z = lap(c.z - MID), k5 = 1 - Math.exp(-dt * 5 * 2.2); let a = 0, b = 0; for (let q = 0; q < 5; q++) { const e = q ? 240 : 0; if (fireAt(x + EARS[q][0] * e, z + EARS[q][1] * e, F)) a = Math.max(a, 1 - Math.max(0, -F.d) / 110 - e / 900); } const up = c.y - Math.max(0, kit.heightAt(x, z)); a *= Math.min(1, Math.max(0, 1.12 - up / 620)); for (const L of [[SMOKE.x, SMOKE.z, SMOKE.floor, 900], [HEARTH.x, HEARTH.z, HEARTH.level, 1700], [KETTLE.x, KETTLE.z, KETTLE.floor, 420]]) b = Math.max(b, 1.15 - Math.hypot(x - L[0], z - L[1], (c.y - L[2]) * 1.3) / L[3]); H.lava = (H.lava ?? 0) + (Math.min(1, Math.max(0, a)) - (H.lava ?? 0)) * k5; H.lake = (H.lake ?? 0) + (Math.min(1, Math.max(0, b)) - (H.lake ?? 0)) * k5; } }
    // (SMOKE's curtain, whatever stands on the Seam now: its light)
    { const V = kit.scenery.volcano, c = V?.curtains?.[0], w = uniforms.uWall.value, h = uniforms.uWallWide.value; if (c && c.k > 0) { w[0] = c.k; for (let i = 0; i < 3; i++) { const g = c.gaps?.[i]; w[i + 1] = g ? g[0] : -9999; h[i] = g ? Math.max(1, g[1]) : 1; } } else w[0] = 0; }
    for (const n of lava.dirty) { const L = ALL.find(q => q.name === n); if (!jobs.has(n)) jobs.set(n, { box: boxOf(L.line), at: -1, again: false }); else jobs.get(n).again = true; } lava.dirty.clear();
    for (const [n, J] of jobs) { const [a, b, c, e] = J.box, rows = Math.max(3, Math.min(14, Math.floor(1700 / (b - a + 1)))); if (J.at < 0) J.at = c; const to = Math.min(e, J.at + rows - 1); for (let j = J.at; j <= to; j++) for (let i = a; i <= b; i++) put(data, i, j); strip(a, b, J.at, to); J.at = to + 1; if (J.at > e) { if (J.again) { J.again = false; J.at = c; } else { jobs.delete(n); due = 1; } } else due = due || 0.5; break; }
    // (what lies far beside it is lit by the smaller pictures of the same: made again while a front runs, once a second)
    dueT -= dt; if (due && (due === 1 || dueT <= 0)) { due = 0; dueT = 1; const gl = R.getContext?.(), on = R.properties?.get(t).__webglTexture; if (gl && on) { R.state.bindTexture(gl.TEXTURE_2D, on); gl.generateMipmap(gl.TEXTURE_2D); R.state.unbindTexture(); } }
  });
  kit.later(() => { uniforms.uFire.value = null; uniforms.uWall.value[0] = 0; lava.reset(); lava.dirty.clear(); }); kit.scenery.lava = lava;
}
