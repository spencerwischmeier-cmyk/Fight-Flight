// What is molten in Smokeholm and is not the land's own lava: channels of cut stone with the river in them, moulds as long as streets, what shines out of roofs and doors, the sheet that runs over a foundry when it is flooded. One draw for a place.
//   const M = new Molten(kit, 'the works');  M.strip([[x, y, z], ...], wide, heat or i => heat, { speed })   a band of it along points (metres from the country's middle), 0 black crust to 1 yellow
//   M.quad([a, b, c, d], w, h, heat, kind)   kind 1: panes with fire behind them, 2: an open door (brightest at its sill), 3: a pool that lies still      M.sheet(i, ...)  the flood of foundry i      yield* M.done({ see })
//   M.flood[i] 0..1 how far it has run, M.alive[i] 0..1 how bright foundry i still burns; M.lights: where its light comes from, for baked(): what stands beside it is lit by it
import { LIT, lightFor, MID } from './delta-air.js';
export const MELT = /* glsl */`
vec3 meltOf(float h) { h = clamp(h, 0.0, 1.15); return vec3(3.6 * smoothstep(0.10, 0.80, h) + 1.0 * smoothstep(0.75, 1.1, h), 2.35 * pow(smoothstep(0.30, 1.10, h), 1.6), 0.75 * pow(smoothstep(0.62, 1.15, h), 2.0)) + vec3(0.05, 0.004, 0.0) * smoothstep(0.02, 0.2, h); }
`;
const VERT = /* glsl */`
precision highp float; attribute vec4 aMelt; attribute float aOf; uniform float uFlood[4], uAlive[4]; varying vec4 vMelt; varying vec3 vAir1, vLeft, vDay, vN; varying float vAlive, vFar;
${LIT}
void main() {
  vec3 p = position; int of = int(aOf + 0.5); vMelt = aMelt; vAlive = uAlive[of]; vN = normal; float kind = floor(aMelt.w + 0.001);
  if (kind > 3.5) { float f = uFlood[of], t = aMelt.z; if (f < 0.002) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; } float in1 = f * 1.12 - t; p.y += mix(-7.0, 0.0, smoothstep(-0.03, 0.10, in1)); vMelt.z = in1; vAlive = 1.0; }
  p.xz = nearest(p.xz); vec3 from = p - cameraPosition; float dist = length(from); vFar = dist; from *= 1.0 - min(0.002, 0.25 / dist);
  vAir1 = airColor(skyLow(from.xz, 0.004), uAmbSky, dist, uSunDir.y); vLeft = airLeft(uHazeB * airShare(cameraPosition.y, max(p.y, 0.0)) * dist, dist); vDay = lightOf(from, 0.30); gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * from, 1.0);
}`;
const FRAG = /* glsl */`
precision highp float; uniform sampler2D uNoise; uniform float uTime; varying vec4 vMelt; varying vec3 vAir1, vLeft, vDay, vN; varying float vAlive, vFar;
${MELT}
void main() {
  float kind = floor(vMelt.w + 0.001), own = fract(vMelt.w), T = vMelt.z; vec3 col; vec2 q = vMelt.xy; float px = max(fwidth(q.x), fwidth(q.y));
  if (kind == 1.0) {                                        // panes, some black with soot, some gone; the fire behind them moves
    vec2 cell = vec2(3.1, 2.3), g = q / cell, id = floor(g), f = abs(fract(g) - 0.5) * cell; float h1 = fract(sin(dot(id + own * 91.0, vec2(12.9898, 78.233))) * 43758.5453), bar1 = max(smoothstep(cell.x * 0.5 - 0.22, cell.x * 0.5 - 0.10, f.x), smoothstep(cell.y * 0.5 - 0.20, cell.y * 0.5 - 0.08, f.y)); bar1 = mix(bar1, 0.17, smoothstep(0.35, 1.3, px));
    float n = texture2D(uNoise, q / vec2(47.0, 19.0) + vec2(own * 7.0, -uTime * 0.035)).r, pane = mix(mix(0.25, 1.0, step(0.22, h1)) * (0.7 + 0.5 * fract(h1 * 7.0)), 0.78, smoothstep(1.0, 3.0, px)); T *= vAlive;
    col = meltOf(T * (0.52 + 0.62 * n) * pane) * (1.0 - 0.9 * bar1) * 0.85 + vDay * vec3(0.025, 0.028, 0.03) * (0.5 + pane);
  } else if (kind == 2.0) {                                 // a door: a hall full of fire seen through it
    float n = texture2D(uNoise, q / vec2(31.0, 23.0) + vec2(own * 5.0, -uTime * 0.05)).r, m = texture2D(uNoise, q / vec2(9.0, 14.0) + vec2(own * 3.0, -uTime * 0.11)).g, up1 = q.y; T *= vAlive; col = meltOf(T * (1.08 - 0.75 * smoothstep(0.0, 1.0, up1)) * (0.62 + 0.7 * n) * (0.8 + 0.4 * m)) * 0.9 + vDay * 0.012;
  } else {
    float go = kind == 0.0 ? uTime * 1.6 : kind == 4.0 ? uTime * 0.7 : 0.0; if (kind == 0.0) T *= mix(0.35, 1.0, vAlive); float wide1 = abs(vMelt.y);
    if (kind == 4.0) { if (T < 0.0) discard; T = mix(0.56, 1.0, exp(-T * 9.0)); }
    vec2 p = vec2(q.x - go, q.y); float big = texture2D(uNoise, p / vec2(61.0, 44.0) + own * 3.0).r, mid = texture2D(uNoise, p / vec2(23.0, 15.0) + vec2(big * 0.25, own)).g, fine = texture2D(uNoise, p / vec2(6.1, 4.7) + mid * 0.2).r;
    float seam = 1.0 - smoothstep(0.0, mix(0.022, 0.10, T) + 0.004 * px, abs(mid - 0.5)), thin1 = 1.0 - smoothstep(0.0, mix(0.02, 0.07, T), abs(fine - 0.5)), skin = smoothstep(1.02 - 0.86 * T, 1.32 - 0.92 * T, 0.55 * big + 0.45 * fine + 0.18);      // (skin: where it is open; the rest is crust with cracks between its plates)
    float heat = max(T * (0.62 + 0.55 * fine) * skin, T * (0.30 + 0.95 * max(seam, 0.55 * thin1 * smoothstep(0.15, 0.5, T)) * (0.55 + 0.9 * big))); heat *= smoothstep(0.02, 0.16, T);
    vec3 crust = vec3(0.030, 0.026, 0.025) * (0.5 + 1.1 * fine); col = meltOf(heat) + vDay * crust * (1.0 - 0.8 * smoothstep(0.3, 0.7, heat));
  }
  gl_FragColor = vec4(mix(vAir1, col, vLeft), 1.0);
}`;
export class Molten {
  constructor(kit, name) { this.kit = kit; this.name = name; this.pos = []; this.nor = []; this.melt = []; this.of = []; this.idx = []; this.lights = []; this.flood = [0, 0, 0, 0]; this.alive = [1, 1, 1, 1]; this.now = 0; }
  _p(x, y, z, a, b, t, w) { this.pos.push(x + MID, y, z + MID); this.nor.push(0, 1, 0); this.melt.push(a, b, t, w); this.of.push(this.now); return this.pos.length / 3 - 1; }
  // a light for baked(): where, how strong, how many metres it reaches
  light(x, y, z, k = 1, r = 26) { this.lights.push(x, y, z, k, r); return this; }
  strip(pts, wide, heat = 0.8, { kind = 0, seed = this.pos.length * 0.0137 % 0.97, light = 0, reach = 26, start = 0 } = {}) {
    let long = start, was = null; pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, W = (typeof wide === 'function' ? wide(i) : wide) / 2, nx = -dz / l * W, nz = dx / l * W, t = typeof heat === 'function' ? heat(i) : heat; if (i) long += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1], p[2] - pts[i - 1][2]);
      const q = [this._p(p[0] + nx, p[1], p[2] + nz, long, W, t, kind + seed), this._p(p[0], p[1] + 0.25, p[2], long, 0, t, kind + seed), this._p(p[0] - nx, p[1], p[2] - nz, long, -W, t, kind + seed)]; if (was) for (const k of [0, 1]) this.idx.push(was[k], was[k + 1], q[k], q[k], was[k + 1], q[k + 1]); was = q; if (light && t > 0.25) this.light(p[0], p[1] + 1.5, p[2], light * t * t, reach); }); return this;
  }
  quad(c, w, h, heat, kind, seed = this.pos.length * 0.0137 % 0.97, unit = kind === 2) { const o = this.pos.length / 3; [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([a, b], i) => this._p(...c[i], a * w, unit ? b : b * h, heat, kind + seed)); this.idx.push(o, o + 1, o + 2, o, o + 2, o + 3); return this; }
  // the flood of a place: a net over a rectangle, each corner with the moment (0 to 1) the front gets there: at(i, j) -> [x, y, z, t]
  sheet(of, nu, nv, at) { const was = this.now, o = this.pos.length / 3, ends = this.last ??= []; this.now = of; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const [x, y, z, t] = at(i / nu, j / nv); this._p(x, y, z, x, z, t, 4.3); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = o + j * (nu + 1) + i, b = a + nu + 1; ends.push(a, a + 1, b, b, a + 1, b + 1); } this.now = was; return this; }      // (the floods come last in the list and are only drawn while one runs)
  *done({ see = 16000, x, z, r } = {}) {
    if (!this.idx.length) return null; const dry = this.idx.length; for (const i of this.last ?? []) this.idx.push(i); const wet = this.idx.length; const kit = this.kit, T = kit.THREE, g = new T.BufferGeometry(), n = this.pos.length / 3; let cx = 0, cz = 0, R = 0; for (let i = 0; i < n; i++) { cx += this.pos[i * 3] / n; cz += this.pos[i * 3 + 2] / n; } cx -= MID; cz -= MID; for (let i = 0; i < n; i++) R = Math.max(R, Math.hypot(this.pos[i * 3] - MID - cx, this.pos[i * 3 + 2] - MID - cz)); yield;
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(this.pos), 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(this.nor.map(v => v * 127)), 3, true)); yield; g.setAttribute('aMelt', new T.BufferAttribute(new Float32Array(this.melt), 4)); g.setAttribute('aOf', new T.BufferAttribute(new Uint8Array(this.of), 1)); g.setIndex(new T.BufferAttribute(n > 65535 ? new Uint32Array(this.idx) : new Uint16Array(this.idx), 1));
    const m = this.mesh = new T.Mesh(g, kit.use(new T.ShaderMaterial({ name: `molten: ${this.name}`, side: T.DoubleSide, vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...lightFor(kit), uFlood: { value: this.flood }, uAlive: { value: this.alive } }, blending: T.NoBlending }))); m.name = `molten: ${this.name}`; m.frustumCulled = false; kit.add(m, { see, x: x ?? cx, z: z ?? cz, r: r ?? R }); if (wet > dry) kit.each(() => { let on = false; for (const f of this.flood) if (f > 0.002) on = true; g.setDrawRange(0, on ? wet : dry); }); this.pos = this.nor = this.melt = this.of = this.idx = null; yield; return m;
  }
}
export const SHADERS = [['molten', VERT, FRAG]];

// the towns' look with fire beside it: a number a corner (aHot) says how much of its light falls there, worked out once by `bake`; `fall` 0 to 1 brings a place down: every thirty metres of it at its own moment
export function emberLook(look, { falls = false } = {}) {
  const put = (k, a, b) => { if (!look[k].includes(a)) { console.warn('Nothing glows on what is built: the land\'s shader has changed.', a.slice(0, 40)); return; } look[k] = look[k].replace(a, b); };
  put('vertexShader', 'void main() {', `attribute float aHot; varying float vHot;${falls ? ' uniform vec4 uFall;' : ''}\nvoid main() {\n  vHot = aHot;`);
  if (falls) put('vertexShader', '  wp.xz = cameraPosition.xz + mod(wp.xz - cameraPosition.xz + 32768.0, 65536.0) - 32768.0;', `  if (uFall.w > 0.0) { vec2 c9 = floor(wp.xz / 31.0), d9 = floor(wp.xz / 9.0); float h9 = fract(sin(dot(c9, vec2(12.9898, 78.233))) * 43758.5453), i9 = fract(sin(dot(d9, vec2(39.346, 11.135))) * 43758.5453), g9 = max(wp.y - uFall.y, 0.0), t9 = smoothstep(0.55 * h9, 0.55 * h9 + 0.40, uFall.w); float left9 = min(g9, 3.0 + 9.0 * i9 + 0.10 * g9); wp.y -= (g9 - left9) * t9 * t9; wp.xz += (vec2(h9, i9) - 0.5) * t9 * min(g9, 60.0) * 0.55; vHot *= 1.0 + 1.6 * t9 * (1.0 - t9); }
  wp.xz = cameraPosition.xz + mod(wp.xz - cameraPosition.xz + 32768.0, 65536.0) - 32768.0;`);
  put('fragmentShader', 'void main() {', 'varying float vHot; uniform vec2 uHotK;\nvoid main() {');
  put('fragmentShader', '  col += glow * uLamps * shine * 0.1;', '  col += (alb + 0.012) * vec3(1.0, 0.27, 0.055) * vHot * uHotK.x * (0.88 + 0.12 * sin(uTime * 2.3 + vWorld.x * 0.05)) * mix(1.0, uHotK.y, 0.5);\n  col += glow * uLamps * shine * 0.1;');
  return look;
}
export function emberMaterial(kit, { falls = false } = {}) {
  const look = emberLook(kit.lend.builtLook(), { falls }), T = kit.THREE, mat = kit.use(new T.ShaderMaterial(look)); mat.uniforms.uHotK = { value: new T.Vector2(1, 1) }; if (falls) mat.uniforms.uFall = { value: new T.Vector4(0, 0, 0, 0) }; return mat;
}
// how much of the light of `lights` (Molten.lights: x, y, z, strength, reach, five a light) falls on every corner of a mesh that has just been made; pos and nor are the builder's own lists
export function* bake(kit, mesh, pos, nor, lights, { floor = 0 } = {}) {
  const n = pos.length / 3, out = new Float32Array(n), m = lights.length; let since = 0;
  for (let i = 0; i < n; i++) { const x = pos[i * 3] - MID, y = pos[i * 3 + 1], z = pos[i * 3 + 2] - MID, a = nor[i * 3], b = nor[i * 3 + 1], c = nor[i * 3 + 2]; let s = floor;
    for (let k = 0; k < m; k += 5) { const dx = lights[k] - x, dz = lights[k + 2] - z, r = lights[k + 4], h2 = dx * dx + dz * dz; if (h2 > r * r * 30) continue; const dy = lights[k + 1] - y, d2 = h2 + dy * dy, d = Math.sqrt(d2) + 0.01, on = (dx * a + dy * b + dz * c) / d, q = 1 + d2 / (r * r); s += lights[k + 3] * Math.max(0.10, 0.25 + 0.75 * on) / (q * Math.sqrt(q)); }
    out[i] = Math.min(9, s); if ((since += m / 5) > 60000) { since = 0; yield; } }
  mesh.geometry.setAttribute('aHot', new kit.THREE.BufferAttribute(out, 1)); yield;
}
