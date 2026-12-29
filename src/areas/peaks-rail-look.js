// What the line of the Highstair is made of (act 5, RAIL), painted by the towns' own shader (kit.lend.builtLook: the land's sun, sky, clouds and haze) with three kinds more:
//   21 cut stone in great courses, 22 the track (metres along the line, metres from its middle: ballast, sleepers, four rails, snow between them), 24 a rope of steel (its number: thickness in tenths of a metre; drawn on a ribbon wider than itself)
// and, for the Harp, pieces that can fall (`aBit`: which; uBit: metres fallen, how far it has turned either way, and round which point).
import { PIECES, PIERS } from './peaks-rail-solid.js';
export const BITS = PIECES + PIERS;
const KINDS = /* glsl */`
  } else if (hk == 21.0) {                                   // ---- cut stone, course upon course, each stone as long as a lorry
    float soft = textureLod(uNoise, hp / vec2(43.0, 67.0) + hs * 7.0, log2(hpx * 6.0)).r, run = textureLod(uNoise, vec2(hp.x / 6.1 + hs * 13.0, hp.y / 150.0), log2(hw.x * 42.0)).r, grit = textureLod(uNoise, hp / 5.1 + hs * 5.0, log2(hpx * 50.0)).g;
    float H1 = 1.9, row = floor(hp.y / H1), off1 = TH(vec2(row, hs + 0.3)), len = 3.2 + 1.8 * TH(vec2(row, hs)), id = floor(hp.x / len + 7.0 * off1), k = 1.0 - smoothstep(0.7, 2.6, hpx);
    alb = vTint.rgb * (0.70 + 0.60 * soft) * mix(1.0, 0.82 + 0.36 * TH(vec2(id, row) + hs), k) * (0.76 + 0.48 * grit); alb = mix(alb, alb * vec3(1.12, 1.0, 0.84), 0.35 * k * TH(vec2(row, id) + 0.7));
    vec2 e = vec2(0.5 - abs(fract(hp.x / len + 7.0 * off1) - 0.5), 0.5 - abs(fract(hp.y / H1) - 0.5)) * vec2(len, H1);
    alb *= 1.0 - 0.60 * clamp((0.07 - min(e.x, e.y)) / hpx + 0.5, 0.0, 1.0) * min(1.0, 0.14 / hpx);
    alb *= mix(vec3(1.0), vec3(0.42, 0.41, 0.40), 0.85 * smoothstep(0.50, 0.70, run + 0.10 * (soft - 0.5)));      // (what water and soot have drawn down it)
    float cold1 = smoothstep(1150.0, 1900.0, vWorld.y + 420.0 * (soft - 0.5)); alb = mix(alb, vec3(0.80, 0.83, 0.87) * (0.90 + 0.16 * grit), smoothstep(0.40, 0.80, Ng.y) * cold1 * smoothstep(0.30, 0.55, grit + 0.5 * cold1)); alb = mix(alb, vec3(0.74, 0.78, 0.83), 0.55 * cold1 * smoothstep(0.62, 0.74, grit * 0.6 + soft * 0.5) * step(abs(Ng.y), 0.4)); glow = 0.0;
    if (hz > 0.5) lineOwn = alb * vec3(1.0, 0.60, 0.26) * smoothstep(0.4, 3.0, uLamps) * (0.75 * exp(-abs(hp.y - 5.0) / 24.0) + 0.55 * exp(-abs(hp.y + 100.0) / 17.0) + 0.55 * exp(-abs(hp.y + 200.0) / 17.0));      // (after dark: lamps at its foot, at every arch and on the deck)
  } else if (hk == 22.0) {                                   // ---- the track
    float n1 = textureLod(uNoise, hp / 47.0, log2(hpx * 5.5)).r, n4 = textureLod(uNoise, hp / 1.9 + 0.2, log2(hpx * 135.0)).r, n2 = 0.5 * textureLod(uNoise, hp / 7.3, log2(hpx * 35.0)).g + 0.5 * n4, n3 = textureLod(uNoise, hp.yx / 17.0, log2(hpx * 15.0)).b, t1 = abs(abs(hp.y) - 14.0), cold1 = smoothstep(1150.0, 1850.0, vWorld.y + 500.0 * (n1 - 0.5));
    alb = mix(vec3(0.150, 0.141, 0.130), vec3(0.108, 0.101, 0.093), n1) * (0.35 + 1.30 * n2); alb = mix(alb, vec3(0.135, 0.122, 0.102) * (0.45 + 0.55 * n3 + 0.55 * n2), smoothstep(4.4, 5.6, t1 + 1.2 * (n2 - 0.5)));
    alb = mix(alb, vec3(0.79, 0.82, 0.86) * (0.88 + 0.20 * n2), smoothstep(0.42, 0.62, cold1 * 1.15 + 0.55 * (n3 - 0.5) + 0.35 * (n2 - 0.5)) * smoothstep(3.6, 5.4, t1 + 2.2 * (n3 - 0.5) + 1.4 * (n2 - 0.5)) * 0.96); alb = mix(alb, vec3(0.70, 0.73, 0.77), 0.5 * cold1 * smoothstep(0.50, 0.66, n3 * 0.6 + n2 * 0.4) * step(t1, 6.0));
    float sl = mix(clamp((0.34 - abs(fract(hp.x / 1.25) - 0.5) * 1.25) / hw.x + 0.5, 0.0, 1.0), 0.54, smoothstep(0.35, 1.1, hw.x)) * clamp((3.8 - t1) / hw.y + 0.5, 0.0, 1.0);
    alb = mix(alb, vec3(0.082, 0.064, 0.048) * (0.6 + 0.8 * n2), 0.85 * sl * (1.0 - 0.35 * cold1)); alb *= 1.0 - 0.38 * clamp((1.1 - t1) / max(hw.y, 0.5) + 0.5, 0.0, 1.0);
    float r1 = clamp((0.17 - abs(t1 - 2.4)) / hw.y + 0.5, 0.0, 1.0) * min(1.0, 0.34 / hw.y); alb = mix(alb, vec3(0.40, 0.41, 0.43), r1); gloss = 0.85 * r1; Ng = normalize(mix(Ng, vec3(0.0, 1.0, 0.0), r1)); glow = 0.0;
  } else if (hk == 24.0) {                                   // ---- a rope of steel
    float r1 = 0.05 * hz; townThin = clamp((r1 - abs(hp.y)) / hw.y + 0.5, 0.0, 1.0) * min(1.0, 4.2 * r1 / hw.y); if (townThin < 0.02) discard; alb = vTint.rgb; gloss = 0.25; glow = 0.0;          // (from afar twice as much as there truly is of it: the strings are what the Harp is known by)
  } else if (hk == 27.0) {                                   // ---- an engine's enamel: black, kept, a little dust on it
    float soft = textureLod(uNoise, hp / 6.0 + hs * 3.0, log2(hpx * 43.0)).r, run = textureLod(uNoise, vec2(hp.x / 3.0, hp.y / 11.0) + hs, log2(hpx * 85.0)).g; alb = mix(vTint.rgb, vec3(0.105, 0.095, 0.085), 0.10 + 0.32 * smoothstep(0.45, 0.75, 0.5 * soft + 0.5 * run)); gloss = 0.42; glow = 0.0;
  } else if (hk == 28.0) {                                   // ---- broken rock
    float a1 = textureLod(uNoise, hp / 11.0 + hs * 5.0, log2(hpx * 23.0)).r, a2 = textureLod(uNoise, hp.yx / 3.1 + hs * 3.0, log2(hpx * 82.0)).g; alb = vTint.rgb * (0.45 + 0.7 * a1) * (0.45 + 1.1 * a2); Ng = normalize(Ng + (vec3(a1, a2, a1 * a2 * 2.0) - 0.5) * 0.9); glow = 0.0;
  } else if (hk == 26.0) {                                   // ---- the side of a coach: two rows of windows, people in them, lit after dark (hz: 1 people at them, 0 blinds drawn)
    float B1 = 2.30, b1 = floor(hp.x / B1), up1 = step(6.05, hp.y), fx = (fract(hp.x / B1) - 0.5) * B1, fy = hp.y - mix(4.35, 7.75, up1), far1 = smoothstep(0.5, 1.6, hpx); vec2 id = vec2(b1, up1) + floor(hs * 91.0); float who = TH(id), who2 = TH(id + 7.3), dirt = textureLod(uNoise, vec2(hp.x / 5.0 + hs, hp.y / 13.0), log2(hw.x * 51.0)).r;
    alb = vTint.rgb * (0.80 + 0.40 * dirt); vec3 cream = vec3(0.52, 0.47, 0.36) * (0.75 + 0.4 * dirt); alb = mix(alb, cream, 0.92 * TC(abs(vec2(0.0, fy)) - vec2(9.0, 1.12), hw) * step(0.5, hz)); alb *= 1.0 - 0.45 * TC(vec2(-1.0, abs(hp.y - 6.05) - 0.07), hw);
    float pane = mix(TC(abs(vec2(fx, fy)) - vec2(0.80, 0.78), hw), 0.42 * step(abs(fy), 0.8), far1), rim = TC(abs(vec2(fx, fy)) - vec2(0.90, 0.88), hw) * (1.0 - far1); alb = mix(alb, vec3(0.10, 0.075, 0.045), rim);
    vec2 h1 = vec2(fx - 0.7 * (who - 0.5), fy + 0.18 - 0.25 * who2); float head = clamp((0.24 - length(h1)) / hpx + 0.5, 0.0, 1.0), body = TC(abs(vec2(h1.x, h1.y + 0.62)) - vec2(0.36, 0.36), hw), some = step(0.22, who) * step(0.5, hz) * (1.0 - far1);
    float lit1 = (0.55 + 0.45 * who2) * step(0.10, who2); vec3 warm1 = mix(vec3(1.0, 0.60, 0.26), vec3(1.0, 0.78, 0.50), who); alb = mix(alb, vec3(0.022, 0.026, 0.030), pane); alb = mix(alb, mix(vec3(0.10, 0.07, 0.055), vec3(0.17, 0.115, 0.085), who2), pane * head * some); alb = mix(alb, vec3(0.05 + 0.10 * who, 0.045, 0.05 + 0.06 * who2), pane * body * some * (1.0 - head));
    gloss = 0.7 * pane * (1.0 - 0.7 * max(head, body) * some); lineOwn = warm1 * pane * lit1 * (1.0 - 0.88 * max(head, body) * some) * uLitUp * (0.75 + 0.25 * fy); glow = 0.0;
`;
// (what gives light of its own by day as well: set by the paint, laid on after the light. uLitUp: how brightly the windows of a train burn just now)
const PARS = 'vec3 lineOwn = vec3(0.0); uniform float uLitUp;\n', SHINE = '  vec3 shine = vec3(1.0, 0.7, 0.38);';
const LAST = '  } else {                                                   // ---- ribbed steel', WAS = '  vTint = aTint;';
export function railLook(kit, bits = null, patch = null) {
  const look = kit.lend.builtLook(); let f = look.fragmentShader ?? '', v = look.vertexShader ?? '';
  if (!f.includes(LAST) || !v.includes(WAS)) console.warn('The line has no paint: the towns\' shader has changed.');
  look.fragmentShader = f.replace(LAST, KINDS.slice(1) + LAST).replace('void main() {', PARS + 'void main() {').replace(SHINE, `${SHINE}\n  col += lineOwn;`); look.uniforms = { ...look.uniforms, uLitUp: kit.railLit ??= { value: 0.3 } };
  if (bits) {
    look.uniforms = { ...look.uniforms, uBit: bits.how, uBitAt: bits.at };
    look.vertexShader = v.replace('void main() {', `attribute float aBit; uniform vec4 uBit[${BITS}]; uniform vec3 uBitAt[${BITS}];\nvoid main() {`).replace(WAS, `${WAS}
  { int ib = int(aBit + 0.5); if (ib < ${BITS}) { vec4 fb = uBit[ib]; if (fb.w > 0.0) { vec3 m = uBitAt[ib]; m.xz += floor((wp.xz - m.xz) / 65536.0 + 0.5) * 65536.0; vec3 q = wp.xyz - m; float ca = cos(fb.y), sa = sin(fb.y), cb = cos(fb.z), sb = sin(fb.z);
    q.xy = mat2(ca, sa, -sa, ca) * q.xy; facing.xy = mat2(ca, sa, -sa, ca) * facing.xy; q.zy = mat2(cb, sb, -sb, cb) * q.zy; facing.zy = mat2(cb, sb, -sb, cb) * facing.zy; q.y = q.y * (2.0 - fb.w) - fb.x; wp.xyz = m + q; } } }`);
  }
  patch?.(look, WAS); return kit.use(new kit.THREE.ShaderMaterial(look));
}
// How much sun reaches a place high over the ground (0 to 1): the way to the sun is followed over the land's heights. (`litAt` answers for the ground itself: the horns of the Harp, 470 m over the valley, burn in the last light when it has long been dark below)
export function litHigh(kit, x, y, z) {
  const d = (kit.uniforms?.uSunDir ?? kit.land.u?.uSunDir)?.value; if (!d) return 1; const h = kit.heightAt, l = Math.hypot(d.x, d.z) || 1e-4, up = d.y / l, dx = d.x / l, dz = d.z / l; if (up <= 0) return 0; let least = 1;
  for (let s = 60, k = 60; s < 14000 && y + up * s < 4100; s += k, k = Math.min(400, k * 1.12)) { const over = y + up * s - h(x + dx * s, z + dz * s), soft = 6 + s * 0.012; if (over < soft) { least = Math.min(least, (over + soft) / (2 * soft)); if (least <= 0) return 0; } } return least;
}
// a mesh of a builder whose corners ask for the sun at their own height: some hundred of them a frame, anew whenever the sun stands elsewhere
export function shadedHigh(kit, m) {
  const g = m?.geometry, q = kit.list.at(-1); if (!g?.attributes?.aShade || !kit.uniforms?.uSunDir && !kit.land.u?.uSunDir) return; const P = g.attributes.position.array.slice(), n = P.length / 3, a = g.attributes.aShade, S = a.array, was = { x: 9, y: 9, z: 9 }; let at = n, first = true;
  kit.each(() => {
    if (q.shade === g) q.shade = null;          // (the kit's own sorting is done with it: from here on nobody lays the ground's shade on it)
    const d = (kit.uniforms?.uSunDir ?? kit.land.u?.uSunDir).value; if (Math.abs(d.x - was.x) + Math.abs(d.y - was.y) + Math.abs(d.z - was.z) > 0.004) { was.x = d.x; was.y = d.y; was.z = d.z; at = 0; } if (at >= n) return;
    const t0 = performance.now(), most = first ? 14 : 1.5; let x0 = 1e9, y0 = 0, z0 = 0, l = 1, o = 1; for (; at < n; at++) { const x = P[at * 3], y = P[at * 3 + 1], z = P[at * 3 + 2]; if (Math.abs(x - x0) + Math.abs(z - z0) + Math.abs(y - y0) > 16) { if (performance.now() - t0 > most) break; x0 = x; y0 = y; z0 = z; l = litHigh(kit, x - 32768, y, z - 32768) * 255; const g0 = kit.heightAt(x - 32768, z - 32768); o = 255 * Math.min(1, (kit.land.openAt?.(x - 32768, z - 32768) ?? 1) + Math.max(0, y - g0) / 500); } S[at * 2] = l; S[at * 2 + 1] = o; }
    if (at >= n) first = false; a.needsUpdate = true;
  });
}
// What is left of a light (or of steam) at p behind the sea of cloud that lies in the valleys (src/areas/cloud-sea.js), asked at a corner: 1 all of it. seaFor(kit): the uniforms it wants
export const SEA_CUT = /* glsl */`uniform vec4 uCloudSea; uniform vec3 uDrift; uniform sampler2D uWeather;
float seaCut(vec3 p) { if (uCloudSea.w < 0.5) return 1.0; float low = uCloudSea.x + 40.0, eye = cameraPosition.y, lv = clamp(p.y, low + 60.0, low + 220.0), k = clamp((eye - lv) / (abs(eye - p.y) < 1.0 ? 1.0 : eye - p.y), 0.0, 1.0); vec2 w = textureLod(uWeather, (mix(cameraPosition.xz, p.xz, k) - uDrift.xy) / 65536.0, 0.0).rg; float top = uCloudSea.x + w.g * 3300.0, lo = min(p.y, eye), hi = max(p.y, eye), part = clamp((min(hi, top) - max(lo, low) + 1.0) / (hi - lo + 1.0), 0.0, 1.0); return exp(-distance(p, cameraPosition) * part * 0.016 * smoothstep(0.08, 0.60, w.r)); }
`;
export const seaFor = kit => { const U = kit.uniforms ?? {}, L = kit.land.u ?? {}, out = {}; for (const k of ['uCloudSea', 'uDrift', 'uWeather']) out[k] = U[k] ?? L[k] ?? { value: k === 'uWeather' ? null : k === 'uDrift' ? new kit.THREE.Vector3() : new kit.THREE.Vector4() }; return out; };
// A lamp: a point of light that is as large in the picture as it is bright. aLamp: where (metres of the world) and how large; aHue: its colour and how strong; aWhen: which set it belongs to is the caller's
export const LAMP_VERT = /* glsl */`
precision highp float; attribute vec4 aLamp, aHue; varying vec2 vC; varying vec4 vHue; uniform float uHazeB, uDim;
${SEA_CUT}
void main() { vec2 q = aLamp.xz; q += floor((cameraPosition.xz - q) / 65536.0 + 0.5) * 65536.0; vec3 w = vec3(q.x, aLamp.y, q.y) - cameraPosition; float d = length(w), s = max(aLamp.w, d * 0.0068); vec4 c = viewMatrix * vec4(w + cameraPosition, 1.0); c.xyz *= 1.0 - min(4.0 / d, 0.3); c.xy += position.xy * s; vC = position.xy;
  float k = aHue.a * uDim * min(1.0, aLamp.w / s * 1.4 + 0.42) * exp(-d * uHazeB * 0.35) * (1.0 - smoothstep(9000.0, 13000.0, d)) * seaCut(w + cameraPosition); vHue = vec4(aHue.rgb, k); gl_Position = k < 0.004 ? vec4(0.0, 0.0, 2.0, 1.0) : projectionMatrix * c; }`;
export const LAMP_FRAG = /* glsl */`
precision highp float; varying vec2 vC; varying vec4 vHue;
void main() { float r = dot(vC, vC); if (r > 1.0) discard; float g = exp(-r * 5.5) * 0.50 + exp(-r * 34.0) * 2.6; g *= 1.0 - r; gl_FragColor = vec4((vHue.rgb + 0.35 * exp(-r * 70.0)) * g * vHue.a, 0.0); }`;
export function lampMesh(kit, most, dim) {
  const T = kit.THREE, g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(Float32Array.of(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0), 3)); g.setIndex(new T.BufferAttribute(Uint16Array.of(0, 1, 2, 0, 2, 3), 1));
  const at = new T.InstancedBufferAttribute(new Float32Array(most * 4), 4), hue = new T.InstancedBufferAttribute(new Float32Array(most * 4), 4); at.setUsage(T.DynamicDrawUsage); hue.setUsage(T.DynamicDrawUsage); g.setAttribute('aLamp', at); g.setAttribute('aHue', hue); g.instanceCount = 0;
  const L = kit.uniforms ?? {}, m = new T.Mesh(g, kit.use(new T.ShaderMaterial({ name: 'lamps of the line', vertexShader: LAMP_VERT, fragmentShader: LAMP_FRAG, uniforms: { uHazeB: L.uHazeB ?? { value: 5e-5 }, uDim: dim, ...seaFor(kit) }, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor })));
  m.name = 'lamps of the line'; m.frustumCulled = false; m.renderOrder = 7; return { m, g, at, hue };
}
