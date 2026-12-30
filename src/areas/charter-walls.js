// What moves in Signet (act 8, SIGNET): the seven bells in their towers, and the two leaves of the Great Gate, bronze and iron, sixty metres wide and ninety high each. One draw for all of it. The towers and the walls themselves are pieces of charter-houses.js.   docs/CHARTER-CITY.md
//   on game.scenery.charter:  ring(i, how = 1)   the i-th bell (0 to 6) swings, and comes to rest by itself          bellOf(i): { x, z, y, wide } where it hangs
//                             gate(k)            how far the Great Gate is open: 0 shut, 1 open (at once; whoever wants to see it go moves k himself). Shut, it's a wall; from 0.45 on one flies through          gateIs: the same number
import { AIR_GLSL } from '../air.js';
import { DAY_SHADE } from '../land-worn.js';
import { MOMENT_PARS } from '../moment.js';
import { SIGNET_SHADE } from './charter-shade.js';
import { bellOf } from './charter-houses.js';
import { BELLS, GATE, LEVEL } from './charter-plan.js';
import { stands, on } from './charter-solid.js';
import { game, on as hear } from '../game.js';
export const VERT = /* glsl */`
precision highp float; attribute vec3 aAt; attribute vec2 aPart; uniform float uTurns[9]; uniform vec3 uEye, uSunDir, uAmbSky; uniform float uHazeB; uniform sampler2D uSkyLut; uniform vec2 uSunAz; varying vec3 vP, vFrom, vN, vHaze, vL; varying float vAir, vPart;
${AIR_GLSL}
vec3 skyLow(vec2 d, float e) { float u = acos(clamp(dot(d * inversesqrt(max(dot(d, d), 1e-8)), uSunAz), -1.0, 1.0)) * 0.31830989; return textureLod(uSkyLut, vec2(u * (127.0 / 128.0) + 0.5 / 128.0, sqrt(e * 0.63661977) * (63.0 / 64.0) + 0.5 / 64.0), 0.0).rgb; }
void main() {      // (aAt: what it turns round; aPart: which one, and which way it lies)
  int i = int(aPart.x + 0.5); float t = uTurns[i], c = cos(t), s = sin(t), c1 = cos(aPart.y), s1 = sin(aPart.y); vec3 p = position, n = normal; vL = position;
  if (i < 7) { p = vec3(p.x * c - p.y * s, p.x * s + p.y * c, p.z); n = vec3(n.x * c - n.y * s, n.x * s + n.y * c, n.z); p = vec3(p.x * c1 - p.z * s1, p.y, p.x * s1 + p.z * c1); n = vec3(n.x * c1 - n.z * s1, n.y, n.x * s1 + n.z * c1); }
  else { p = vec3(p.x * c - p.z * s, p.y, p.x * s + p.z * c); n = vec3(n.x * c - n.z * s, n.y, n.x * s + n.z * c); }
  vP = aAt + p; vN = n; vPart = aPart.x; vFrom = vec3(vP.x - uEye.x, vP.y - cameraPosition.y, vP.z - uEye.z); vAir = uHazeB * airShare(cameraPosition.y, vP.y); vHaze = airColor(skyLow(vFrom.xz, 0.004), uAmbSky, length(vFrom), uSunDir.y); gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * vFrom, 1.0);
}`;
export const FRAG = /* glsl */`
precision highp float; uniform vec3 uSunDir, uSunLow, uSunHigh, uAmbSky; uniform float uAmbK, uSunK, uFill, uLamps; uniform vec4 uDayK; uniform sampler2D uSkyLut, uNoise; uniform vec2 uSunAz; varying vec3 vP, vFrom, vN, vHaze, vL; varying float vAir, vPart;
#define DAY_K uDayK.z
#define SHADE_GREY 0.58
${DAY_SHADE}${MOMENT_PARS}${AIR_GLSL}${SIGNET_SHADE}
vec3 skyLow(vec2 d, float e) { float u = acos(clamp(dot(d * inversesqrt(max(dot(d, d), 1e-8)), uSunAz), -1.0, 1.0)) * 0.31830989; return textureLod(uSkyLut, vec2(u * (127.0 / 128.0) + 0.5 / 128.0, sqrt(e * 0.63661977) * (63.0 / 64.0) + 0.5 / 64.0), 0.0).rgb; }
void main() {
  float dist = length(vFrom); vec3 rd = vFrom / dist, N = normalize(vN), alb; if (!gl_FrontFacing) N = -N; float n1 = textureLod(uNoise, vec2(vL.x + vL.z, vL.y) / 23.0, clamp(log2(dist / 160.0), 0.0, 6.0)).r, metal = 0.6;
  if (vPart < 6.5) { alb = mix(vec3(0.30, 0.19, 0.08), vec3(0.16, 0.24, 0.19), smoothstep(0.45, 0.72, n1) * 0.8); alb *= 0.8 + 0.5 * step(0.90, fract(vL.y * 0.62)) - 0.35 * step(0.84, fract(vL.y * 0.62)) * step(fract(vL.y * 0.62), 0.90); metal = 1.0; }
  else if (vL.y < 0.0) { alb = vec3(0.05); }
  else {      // a leaf: iron bands and nails, panels of bronze between them, green where the rain runs, the Charter's great wheel over both
    vec2 q = vec2(vL.x, vL.y), g = vec2(q.x / 10.0, q.y / 11.25), f = abs(fract(g) - 0.5) * vec2(10.0, 11.25), px = max(fwidth(q), vec2(0.02)); float w = max(px.x, px.y), band = max(smoothstep(3.6 - w, 3.6 + w, f.x), smoothstep(4.2 - w, 4.2 + w, f.y)), in1 = max(smoothstep(2.3 - w, 2.3 + w, f.x), smoothstep(2.9 - w, 2.9 + w, f.y));
    alb = mix(vec3(0.150, 0.092, 0.042), vec3(0.105, 0.066, 0.034), in1) * (0.6 + 0.9 * n1); alb = mix(alb, vec3(0.080, 0.130, 0.105), smoothstep(0.42, 0.72, n1 + 0.10 * in1) * 0.8); alb *= 1.0 - 0.35 * smoothstep(0.5, 0.9, textureLod(uNoise, vec2(vL.x / 9.0, vL.y / 90.0), 1.0).g); alb = mix(alb, vec3(0.058, 0.055, 0.054) * (0.7 + 0.8 * n1), band);
    vec2 nail = abs(fract(q / vec2(10.0, 11.25)) - 0.0); vec2 k = fract(q / 1.25) - 0.5; alb *= 1.0 + 1.1 * band * smoothstep(0.26, 0.18, length(k)) * smoothstep(0.5, 0.12, w);
    float r = length(q - vec2(60.0, 52.0)), ring = max(smoothstep(1.7, 1.7 - w * 1.5, abs(r - 24.0) ), smoothstep(1.0, 1.0 - w * 1.5, abs(r - 15.0))), sp = step(r, 24.0) * step(15.0, r) * smoothstep(0.10, 0.07, abs(fract(atan(q.y - 52.0, q.x - 60.0) * 1.90986) - 0.5)); alb = mix(alb, vec3(0.34, 0.225, 0.075) * (0.7 + 0.5 * n1), max(ring, sp)); metal = mix(0.9, 0.35, band);
    alb *= 1.0 - 0.4 * smoothstep(12.0, 0.0, q.y);
  }
  vec2 sh = signetShade(vP.xz, vP.y, N.xz * (1.0 - abs(N.y))); vec3 sunE = mix(uSunLow, uSunHigh, clamp(vP.y / 1400.0, 0.0, 1.0)) * uSunK; float up = max(N.y, 0.0), low = uDayK.w; if (low > 0.0) sunE = mix(sunE, dot(sunE, vec3(0.30, 0.60, 0.10)) * vec3(1.32, 0.96, 0.64), 0.42 * low);
  if (vPart > 6.5) sh.x = 1.0; vec3 facing = min(skyLow(N.xz + 1e-4, 0.0997), vec3(0.4)), amb = (uAmbSky * (0.78 + 1.82 * up) + facing * ((0.52 + 0.676 * low) * (1.0 - up)) + vec3(0.8, 0.95, 1.15) * (uFill * (0.45 + 0.55 * up))) * uAmbK; amb = dayShade(amb, sunE, up, 1.0, 1.0);
  vec3 r = reflect(rd, N), env = skyLow(r.xz, asin(clamp(r.y, 0.02, 1.0))); float fr = 0.10 + 0.5 * pow(1.0 - clamp(-dot(rd, N), 0.0, 1.0), 4.0);
  vec3 col = alb * (sunE * max(dot(N, uSunDir), 0.0) * sh.x * 0.3183 + amb) + (env * 0.5 + sunE * sh.x * pow(max(dot(r, uSunDir), 0.0), 30.0) * 0.6) * fr * metal * (0.22 + 1.8 * alb); if (uMoAc.x + uMoBc.x > 0.0) col += alb * momentLand(vP + vec3(32768.0, 0.0, 32768.0), N) * 0.3183;
  col *= 1.0 - 0.72 * smoothstep(2.0, 5.5, uLamps); if (vPart < 6.5) col += alb * vec3(1.0, 0.60, 0.28) * uLamps * (0.030 + 0.030 * max(-N.y, 0.0) + 0.05 * pow(1.0 - abs(dot(N, rd)), 3.0)); col = mix(vHaze, col, airLeft(vAir * dist, thinAir(dist, cameraPosition.y))); gl_FragColor = vec4(col, 1.0);
}`;
export const SHADERS = [['bells and gate', VERT, FRAG]];
export function* build(kit, city) {
  const T = kit.THREE, pos = [], nor = [], at = [], part = [], idx = [], C = kit.scenery.charter;
  const quad = (P, n, A, i, a) => { const o = pos.length / 3; P.forEach((p, k) => { pos.push(...p); nor.push(...(Array.isArray(n[0]) ? n[k] : n)); at.push(...A); part.push(i, a); }); idx.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  const box = (x0, y0, z0, x1, y1, z1, A, i, a) => { quad([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], A, i, a); quad([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], A, i, a); quad([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], A, i, a); quad([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], A, i, a); quad([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], A, i, a); quad([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], A, i, a); };
  // a bell: turned on a lathe, its lip as wide as it says; it hangs from a beam it swings with
  const LINE = [[0.50, -1.0], [0.47, -0.93], [0.385, -0.70], [0.315, -0.42], [0.285, -0.16], [0.235, -0.03], [0.0, 0.0]], n = 18;
  BELLS.forEach((b, i) => {
    const q = bellOf(b), w = q.wide, A = [q.x, q.y + w * 0.35, q.z]; for (let k = 0; k < LINE.length - 1; k++) for (let j = 0; j < n; j++) { const a0 = j / n * 2 * Math.PI, a1 = (j + 1) / n * 2 * Math.PI, [r0, y0] = LINE[k], [r1, y1] = LINE[k + 1], P = (a, r, y) => [Math.cos(a) * r * w, y * w - w * 0.08, Math.sin(a) * r * w], l = Math.hypot(y1 - y0, r0 - r1), ny = (r0 - r1) / l, nr = (y1 - y0) / l, M = a => [Math.cos(a) * nr, ny, Math.sin(a) * nr]; quad([P(a1, r0, y0), P(a0, r0, y0), P(a0, r1, y1), P(a1, r1, y1)], [M(a1), M(a0), M(a0), M(a1)], A, i, q.a); }
    box(-w * 0.07, -w * 0.10, -w * 0.56, w * 0.07, w * 0.10, w * 0.56, A, i, q.a); box(-w * 0.03, -w * 1.22, -w * 0.03, w * 0.03, -w * 0.3, w * 0.03, A, i, q.a); }); yield;
  // the leaves: each in its own body from its hinge (x 0) to where they meet (x 60); shut they lie across the way, open along its sides, into the town
  const y = LEVEL.city - 1; for (const k of [0, 1]) { const A = [GATE.x + 2, y, GATE.z + (k ? 60 : -60)]; box(0, 0, -3.2, 59.7, GATE.high + 1, 3.2, A, 7 + k, 0); for (let r = 0; r < 4; r++) box(0.5, 9 + r * 23, -4.6, 56, 12 + r * 23, 4.6, A, 7 + k, 0); }
  const g = kit.use(new T.BufferGeometry()); g.setAttribute('position', new T.BufferAttribute(Float32Array.from(pos), 3)); g.setAttribute('normal', new T.BufferAttribute(Float32Array.from(nor), 3)); g.setAttribute('aAt', new T.BufferAttribute(Float32Array.from(at), 3)); g.setAttribute('aPart', new T.BufferAttribute(Float32Array.from(part), 2)); g.setIndex(idx);
  const turns = new Float32Array(9), swing = Array.from({ length: 7 }, () => ({ how: 0, t: 0 })), U = { ...kit.uniforms, uEye: kit.land.u.uEye, uLamps: kit.lamps, ...city.shade.uniforms, uTurns: { value: turns } }, m = new T.Mesh(g, kit.use(new T.ShaderMaterial({ name: 'bells and gate', vertexShader: VERT, fragmentShader: FRAG, uniforms: U, side: T.DoubleSide }))); m.name = 'Signet: bells and gate'; m.frustumCulled = false; m.matrixAutoUpdate = false; kit.group.add(m);
  C.ring = (i, how = 1) => { const s = swing[i]; if (s.how < 0.05) s.t = 0; s.how = Math.max(s.how, how); }; C.gateIs = 0;
  C.gate = k => { C.gateIs = k = Math.max(0, Math.min(1, k)); const a = k * 1.62; turns[7] = Math.PI / 2 - a; turns[8] = -Math.PI / 2 + a; on('great gate', k < 0.45); }; stands('great gate', [{ x: GATE.x + 2, z: GATE.z, y, h: GATE.high + 1, w: 8, d: GATE.wide }]);
  { const done = id => !!game.missions?.list?.find?.(q => q.id === id)?.best, set = id => C.gate(id === 'the-countinghouse' || !id && done('everybody') ? 1 : 0); set(game.missions?.run?.mission?.id ?? null); const off = [hear('mission:start', q => set(q?.id)), hear('begin', o => { if (o?.mode !== 'mission') set(null); })]; kit.later(() => { for (const f of off) f?.(); }); }
  kit.each((camera, time, dt) => { const e = camera.position, far = Math.hypot(e.x - 32768 - 9000, e.z - 32768 + 2000); m.visible = far < 12500; for (let i = 0; i < 7; i++) { const s = swing[i]; if (s.how > 0.002) { s.t += dt; s.how *= Math.exp(-dt * 0.16); turns[i] = 0.85 * s.how * Math.sin(s.t * (i === 6 ? 2.1 : 2.8)); } else turns[i] = 0; } });
}
