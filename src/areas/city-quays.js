// Halcyon's edge toward the water (LAND, round 44): walls of stone along the bay, the river, the canals and the basins, and the walk on top of them with its lamps: one draw. And the two pictures that tell the ground's shader what lies where (city-map.js), hung up here.
import { COAST, CANALS, RIVER, riverX, shore } from './city-plan.js';
import { QUAY } from './city-shape.js';
import { makeMaps, MAP, FAR } from './city-map.js';
import { LIT, lightFor, MID } from '../delta-air.js';
import { LIT_GLSL } from '../city-light.js';
export const WALK = 34;      // metres the walk on a quay is wide

// ---- where the walls run: lists of points on the water's edge; what lies in another water is cut away
const step1 = (P, d) => { const out = []; for (let i = 1; i < P.length; i++) { const [ax, az] = P[i - 1], [bx, bz] = P[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / d)); for (let k = 0; k < n; k++) out.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n, k === 0]); } out.push([...P.at(-1), true]); return out; };
function beside(P, off) { const n = P.length, dir = (i, j) => { const dx = P[j][0] - P[i][0], dz = P[j][1] - P[i][1], l = Math.hypot(dx, dz) || 1; return [-dz / l, dx / l]; }; return P.map((p, i) => { const a = i > 0 ? dir(i - 1, i) : dir(0, 1), b = i < n - 1 ? dir(i, i + 1) : a, x = a[0] + b[0], z = a[1] + b[1], l2 = (x * x + z * z) / 4 || 1, k = Math.min(1 / l2, 1.5) / 2; return [p[0] + x * k * off, p[1] + z * k * off]; }); }
export function edges() {
  const all = [], i0 = COAST.findIndex(p => p[0] === -7040), i1 = COAST.findIndex(p => p[0] === 5600 && p[1] === 1900); all.push(step1(COAST.slice(i0, i1 + 1), 15));
  { const mid = []; for (let z = -460; z >= -10600; z -= 60) mid.push([riverX(z), z]); for (const s of [-1, 1]) all.push(step1(beside(mid, s * RIVER.wide / 2), 15)); }
  for (const c of CANALS) { const P = c.points, r = c.wide / 2; for (const s of [-1, 1]) all.push(step1(beside(P, s * r), 12)); for (const [e, f] of [[P[0], P[1]], [P.at(-1), P.at(-2)]]) { const a = Math.atan2(e[1] - f[1], e[0] - f[0]); all.push(Array.from({ length: 13 }, (_, k) => [e[0] + Math.cos(a - Math.PI / 2 + k / 12 * Math.PI) * r, e[1] + Math.sin(a - Math.PI / 2 + k / 12 * Math.PI) * r, true])); } }
  const runs = []; for (const L of all) { let run = null; const inn = p => shore(p[0], p[1]) > 1.5, cut = (a, b) => { let p = a, q = b; for (let k = 0; k < 7; k++) { const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, true]; if (inn(m)) q = m; else p = m; } return [p[0], p[1], true]; };
    for (let i = 0; i < L.length; i++) { const p = L[i], w = inn(p); if (!w) { if (!run) { run = []; runs.push(run); if (i > 0) run.push(cut(p, L[i - 1])); } run.push(p); } else if (run) { run.push(cut(L[i - 1], p)); run = null; } } }
  // (of a straight piece only its ends, at most 160 m apart)
  return runs.filter(r => r.length > 1).map(r => { const out = [r[0]]; for (let i = 1; i < r.length - 1; i++) { const a = out.at(-1), b = r[i + 1], p = r[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, off = Math.abs((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) / l; if (off > 0.25 || l > 160) out.push(p); } out.push(r.at(-1)); return out; });
}
const VERT = /* glsl */`
precision highp float; attribute vec3 aOn; varying vec3 vOn; varying vec3 vSunL, vSkyL, vAir1, vLeft, vMir; varying vec2 vP; varying float vDist; varying vec3 vRd;      // aOn: metres along, metres in from the edge (on the wall: metres down from its top, under 0), how it faces the sun
${LIT}
void main() { vec3 p = position; p.xz = nearest(p.xz); vec3 from = p - cameraPosition; vDist = length(from); vRd = from; vOn = aOn; vP = position.xz - ${MID}.0; bool top = aOn.y >= 0.0; vec3 sunW = mix(uSunLow, vec3(dot(uSunLow, vec3(0.30, 0.60, 0.10))) * vec3(1.15, 1.0, 0.82), 0.4) * uSunK * smoothstep(-0.02, 0.06, uSunDir.y);
  vec2 n = vec2(cos(aOn.z), sin(aOn.z)); vSunL = sunW * (top ? max(uSunDir.y, 0.0) : max(dot(n, uSunDir.xz), 0.0)) * 0.3183; vSkyL = mix(uAmbSky, vec3(dot(uAmbSky, vec3(0.25, 0.60, 0.15))), 0.5) * uAmbK * (top ? 2.6 : 1.5); vMir = skyLow(from.xz, 0.12);
  vAir1 = airColor(skyLow(from.xz, 0.004), uAmbSky, vDist, uSunDir.y); vLeft = airLeft(uHazeB * airShare(cameraPosition.y, max(p.y, 0.0)) * vDist, vDist); gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * from, 1.0); }`;
const FRAG = /* glsl */`
precision highp float; uniform sampler2D uNoise, uOwn; uniform float uCityLamp, uCityWet, uAmbK; varying vec3 vOn; varying vec3 vSunL, vSkyL, vAir1, vLeft, vMir, vRd; varying vec2 vP; varying float vDist;
${LIT_GLSL}
float pool(float s, float off, float gap, float wide) { float d = (fract(s / gap) - 0.5) * gap; return exp(-(d * d + off * off) / (wide * wide)); }
void main() {
  float s = vOn.x, v = vOn.y, px = max(length(fwidth(vP)), 0.02) * 0.7; vec3 rd = normalize(vRd); float n1 = texture2D(uNoise, vec2(s, v) / 41.0).g, n2 = texture2D(uNoise, vec2(s, v) / 173.0).r; vec3 a; float wet = 0.0, night = clamp(uCityNight / 7.0, 0.0, 1.0) * mix(0.16, 1.0, smoothstep(4.0, 9.0, uAmbK)) * (uCityNight > 0.01 ? cityLit(vP) : 0.0); vec3 irr = vec3(0.0), glow = vec3(0.0);
  if (v < 0.0) { // the wall: courses of stone, dark and green where the water stands
    float y = ${QUAY.toFixed(1)} + 0.2 + v, row = floor(y / 0.62), u = s / 1.9 + 0.5 * mod(row, 2.0), near = 1.0 - smoothstep(0.25, 0.9, px), id = fract(sin(dot(vec2(floor(u), row), vec2(12.9898, 78.233))) * 43758.5); a = vec3(0.150, 0.138, 0.120) * (0.78 + 0.44 * n1) * mix(1.0, 0.82 + 0.36 * id, near); a *= 1.0 - 0.45 * near * max(1.0 - smoothstep(0.02, 0.05 + px, abs(fract(y / 0.62) - 0.5) * -0.62 + 0.31), 1.0 - smoothstep(0.02, 0.05 + px, abs(fract(u) - 0.5) * -1.9 + 0.95));
    wet = 1.0 - smoothstep(0.7, 1.5, y + 0.8 * (n1 - 0.5)); a = mix(a, vec3(0.020, 0.026, 0.014), 0.85 * wet); a *= 1.0 - 0.3 * smoothstep(0.55, 0.75, texture2D(uNoise, vec2(s / 9.0, y / 90.0)).r); irr = night * vec3(1.0, 0.62, 0.28) * 0.5; }
  else { // the walk: a kerb of pale stone, slabs, trees and lamps in a row, benches
    float slab = px < 1.2 ? texture2D(uOwn, vec2(s, v) / 34.0).g - 0.5 : 0.0, crown = texture2D(uOwn, vec2(s, v) / 27.0).b; a = vec3(0.165, 0.155, 0.140) * (0.82 + 0.36 * n2) * (1.0 + 0.9 * slab); a = mix(a, vec3(0.235, 0.225, 0.205) * (0.85 + 0.3 * n1), 1.0 - smoothstep(1.4 - px, 1.4 + px, v));
    float tr = abs(v - 19.0), cell = (fract(s / 9.0) - 0.5) * 9.0, tree = 1.0 - smoothstep(2.6, 3.8, length(vec2(tr, cell)) + 2.2 * (crown - 0.4)); vec3 leaf = mix(vec3(0.010, 0.016, 0.006), vec3(0.045, 0.068, 0.020), crown); a = mix(a, leaf, mix(tree, 0.55 * (1.0 - smoothstep(3.0, 5.0, tr)), smoothstep(1.0, 3.0, px))); a *= 1.0 - 0.35 * (1.0 - smoothstep(0.3, 0.3 + px, abs(v - 2.6))) * (1.0 - smoothstep(0.2, 0.8, px));
    vec3 warm = vec3(1.0, 0.70, 0.36); irr = night * warm * (2.6 * pool(s, v - 5.0, 34.0, 11.0) + 0.9 * pool(s + 17.0, v - 27.0, 34.0, 10.0) + 0.22); float d = (fract(s / 34.0) - 0.5) * 34.0; glow = night * warm * 3.2 * exp(-(d * d + (v - 5.0) * (v - 5.0)) / pow(0.5 + 0.9 * px, 2.0)) * min(1.0, 0.8 / px); wet = 0.0; }
  a *= 1.0 - 0.4 * uCityWet; vec3 col = a * ((vSunL + vSkyL) * mix(1.0, 0.45, smoothstep(4.0, 9.0, uAmbK)) + irr * uCityLamp) + glow * uCityLamp; float g = 1.0 - max(-rd.y, 0.0); col += (0.5 * wet + uCityWet * 0.7) * (0.03 + 0.5 * g * g * g) * vMir * step(0.0, v + 9.0);
  gl_FragColor = vec4(mix(vAir1, col, vLeft), 1.0);
}`;
export const SHADERS = [['quays', VERT, FRAG]];

export function* quayShape() {
  const pos = [], on = [], idx = []; const runs = edges(); yield;
  for (const r of runs) { let s = 0; const N = r.length, nor = (i, j) => { const dx = r[j][0] - r[i][0], dz = r[j][1] - r[i][1], l = Math.hypot(dx, dz) || 1; return [-dz / l, dx / l]; };
    // (which side is the land's)
    const m = Math.floor((N - 1) / 2), t = nor(m, m + 1), cx = (r[m][0] + r[m + 1][0]) / 2, cz = (r[m][1] + r[m + 1][1]) / 2, land = shore(cx + t[0] * 5, cz + t[1] * 5) < shore(cx - t[0] * 5, cz - t[1] * 5) ? 1 : -1;
    for (let i = 0; i < N; i++) { if (i) s += Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]); const a = i > 0 ? nor(i - 1, i) : nor(0, 1), b = i < N - 1 ? nor(i, i + 1) : a, mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, l2 = Math.max(0.4, mx * mx + mz * mz), nx = mx / l2 * land, nz = mz / l2 * land, x = r[i][0] + MID, z = r[i][1] + MID, y = QUAY + 0.2, o = pos.length / 3, face = Math.atan2(-nz, -nx);
      // foot, top of the wall; the walk's edge, its inner edge, and the step down behind it
      const k = (px, py, pz, v) => { pos.push(px, py, pz); on.push(s, v, face); }; k(x, -3, z, -y - 3); k(x, y, z, -0.001); k(x, y, z, 0); k(x + nx * WALK, y, z + nz * WALK, WALK); k(x + nx * WALK, y - 1.6, z + nz * WALK, WALK + 1);
      if (i) { const p = o - 5; for (const e of [0, 2, 3]) idx.push(p + e, o + e, p + e + 1, o + e, o + e + 1, p + e + 1); } }
    if (pos.length % 5 === 0) yield; }
  return { pos, on, idx };
}
export function* build(kit) {
  const T = kit.THREE, U = kit.land.u; if (!U) return; const R = kit.land.lend.renderer;
  const { map, far } = yield* makeMaps(); const hang = (name, data, n, mips) => { const t = kit.use(new T.DataTexture(data, n, n, T.RGBAFormat)); t.magFilter = T.LinearFilter; t.minFilter = mips ? T.LinearMipmapLinearFilter : T.LinearFilter; t.generateMipmaps = mips; if (mips) t.anisotropy = 2; t.needsUpdate = true; t.name = name; R.initTexture?.(t); U[name].value = t; };
  hang('uCityMap', map, MAP.n, false); yield; hang('uCityFar', far, FAR.n, true); yield; kit.later(() => { U.uCityMap.value = U.uCityFar.value = null; });
  const { pos, on, idx } = yield* quayShape(), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('aOn', new T.BufferAttribute(new Float32Array(on), 3)); g.setIndex(new T.BufferAttribute(pos.length / 3 > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), 1)); yield;
  const m = new T.Mesh(g, kit.use(new T.ShaderMaterial({ name: 'quays', side: T.DoubleSide, vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...lightFor(kit), uOwn: U.uOwn, uCityLamp: U.uCityLamp, uCityWet: U.uCityWet, uCityWave: U.uCityWave, uCityLit: U.uCityLit, uCityNight: U.uCityNight, uCityMore: U.uCityMore, uCityPatch: U.uCityPatch, uCityRing: U.uCityRing, uCityBack: U.uCityBack } }))); m.name = 'the quays'; m.frustumCulled = false; kit.add(m, { see: 26000, x: -1000, z: -3500, r: 8000 }); yield;
}
