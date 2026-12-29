// People of the Thousand Mouths who are more than dots only when one is quite near: a draw for each place (the Stiltmarket, the camp, the temple), each somebody four small cards that walk to and fro, or run, moved by the chip.
//   const g = people(kit, name, list, { see })      list: [{ x, y, z, to: { x, y, z } or none, col }] metres from the country's middle, y over the sea; g.share 0 to 1 (how many of them are there), g.run 0 to 1, g.wave 0 to 1
import { LIT, lightFor, MID, clamp01 } from './delta-air.js';
const VERT = /* glsl */`
precision highp float; attribute vec4 aFrom, aTo; attribute vec3 aCol; attribute float aBit; uniform vec4 uHow; varying vec3 vCol;      // aFrom: where, own throw; aTo: the way there and back, how long it is; aBit: 0 legs, 1 body, 2 head, 3 an arm; uHow: how many are there, how they run, how they wave
${LIT}
void main() {
  vCol = vec3(0.0); float own = aFrom.w; if (own > uHow.x) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
  float pace = mix(1.1, 3.6, uHow.y) * (0.8 + 0.4 * fract(own * 13.7)), way1 = aTo.w, s = way1 > 0.5 ? uTime * pace / way1 + own * 9.0 : 0.0, turn = fract(s * 0.5) * 2.0, f = abs(turn - 1.0); f = mix(smoothstep(0.06, 0.94, f), f, uHow.y); vec2 dir = way1 > 0.5 ? aTo.xz / way1 * (turn < 1.0 ? -1.0 : 1.0) : vec2(cos(own * 90.0), sin(own * 90.0));
  vec3 at = aFrom.xyz + aTo.xyz * f; at.xz = nearest(at.xz); vec3 from = at - cameraPosition; float dist = length(from); if (dist > 2100.0) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
  float big = max(1.0, dist * 0.0016) * (0.92 + 0.16 * fract(own * 31.0)); vec3 p = position; p.y += (way1 > 0.5 ? 0.05 : 0.0) * abs(sin(uTime * mix(5.0, 11.0, uHow.y) + own * 40.0)); if (aBit > 2.5) p.x += 0.35 * sin(uTime * 8.0 + own * 50.0) * uHow.z; if (aBit > 2.5 && uHow.z < 0.05) p.y = min(p.y, 1.2);
  p *= big; from += vec3(dir.x * p.x - dir.y * p.z, p.y, dir.y * p.x + dir.x * p.z); vec3 own1 = aBit < 0.5 ? mix(vec3(0.05, 0.05, 0.06), aCol * 0.7, step(0.6, fract(own * 5.1))) : aBit < 1.5 ? aCol : aBit < 2.5 ? mix(vec3(0.03, 0.025, 0.02), vec3(0.50, 0.41, 0.25), step(0.45, fract(own * 9.3))) : vec3(0.20, 0.115, 0.07);
  vec3 left = airLeft(uHazeB * airShare(cameraPosition.y, max(at.y, 0.0)) * dist, dist); vCol = mix(airColor(skyLow(from.xz, 0.004), uAmbSky, dist, uSunDir.y), own1 * lightOf(from, 0.26), left); gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * from, 1.0);
}`, FRAG = 'precision highp float; varying vec3 vCol; void main() { gl_FragColor = vec4(vCol, 1.0); }';
const COLS = [[0.62, 0.58, 0.50], [0.10, 0.17, 0.30], [0.48, 0.14, 0.09], [0.13, 0.13, 0.13], [0.52, 0.40, 0.12], [0.16, 0.29, 0.20], [0.55, 0.30, 0.34], [0.36, 0.36, 0.34]];
let shape = null; function cards(T) {
  const pos = [], bit = [], idx = []; const card = (w, y0, y1, b, turn, x = 0) => { const o = pos.length / 3; for (const [a, y] of [[-w, y0], [w, y0], [w, y1], [-w, y1]]) { if (turn) pos.push(0, y, a + x); else pos.push(a + x, y, 0); bit.push(b); } idx.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  for (const t of [0, 1]) { card(0.16, 0, 0.80, 0, t); card(0.23, 0.76, 1.42, 1, t); } card(0.15, 1.42, 1.72, 2, 0); card(0.15, 1.42, 1.72, 2, 1); card(0.06, 1.2, 2.0, 3, 1, 0.26); return { pos: new T.BufferAttribute(new Float32Array(pos), 3), bit: new T.BufferAttribute(new Float32Array(bit), 1), idx: new T.BufferAttribute(new Uint16Array(idx), 1) };
}
export function people(kit, name, list, { see = 2000 } = {}) {
  const T = kit.THREE, S = cards(T), g = new T.InstancedBufferGeometry(), n = list.length, from = new Float32Array(n * 4), to = new Float32Array(n * 4), col = new Float32Array(n * 3); let x = 0, z = 0, r = 0; for (const p of list) { x += p.x / n; z += p.z / n; }
  list.forEach((p, i) => { from.set([p.x + MID, p.y, p.z + MID, ((i * 0.618034) % 1) * 0.98 + 0.01], i * 4); if (p.to) { const dx = p.to.x - p.x, dy = p.to.y - p.y, dz = p.to.z - p.z; to.set([dx, dy, dz, Math.hypot(dx, dz)], i * 4); } col.set(p.col ?? COLS[(i * 5 + 1) % COLS.length], i * 3); r = Math.max(r, Math.hypot(p.x - x, p.z - z)); });
  g.setAttribute('position', S.pos); g.setAttribute('aBit', S.bit); g.setIndex(S.idx); g.setAttribute('aFrom', new T.InstancedBufferAttribute(from, 4)); g.setAttribute('aTo', new T.InstancedBufferAttribute(to, 4)); g.setAttribute('aCol', new T.InstancedBufferAttribute(col, 3)); g.instanceCount = n; const how = { value: new T.Vector4(1, 0, 0, 0) }, u = lightFor(kit); delete u.uNoise;
  const m = new T.Mesh(g, kit.use(new T.ShaderMaterial({ name: `people: ${name}`, side: T.DoubleSide, vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...u, uHow: how }, blending: T.NoBlending }))); m.name = `people: ${name}`; m.frustumCulled = false; kit.add(m, { see, x, z, r });
  const G = { share: 1, run: 0, wave: 0, n, mesh: m }; kit.each((c, time, dt) => { const v = how.value, e = Math.min(1, dt * 0.8); v.x += (clamp01(G.share) - v.x) * e; v.y = G.run; v.z = G.wave; }); return G;
}
export const SHADERS = [['people', VERT, FRAG]];
