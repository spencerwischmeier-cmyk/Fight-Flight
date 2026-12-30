// The bridge of the Eyelet, drawn: the bar of fire-rocks-shape.js as a skin, in the beds and the photograph of rock that the cliffs have, under the same light and in the same air (the desert's arch lends its shader).
import { SHADERS } from './desert-arch.js';
import { EYELET } from './fire-lines.js';
import { bar, SPAN } from './fire-rocks-shape.js';
import { noise } from './desert-shape.js';
export function* build(kit) {
  const T = kit.THREE, N = 56, R = 30, o = { top: 0, low: 0, wide: 0 }, P = new Float32Array((N + 1) * R * 3), idx = [], [, VERT, FRAG] = SHADERS[0];
  for (let i = 0; i <= N; i++) { if (i % 12 === 11) yield; const s = (i / N * 2 - 1) * SPAN; bar(s, o); const mid = (o.top + o.low) / 2, tall = (o.top - o.low) / 2, rough = 0.5 + 0.5 * Math.abs(s) / SPAN;
    for (let k = 0; k < R; k++) { const t = k / R * 6.28319, c = Math.cos(t), q = Math.sin(t); let y = mid + Math.sign(q) * Math.pow(Math.abs(q), 0.5) * tall, u = Math.sign(c) * Math.pow(Math.abs(c), 0.45) * o.wide;
      // (columns stand side by side in it, some broken off shorter than the rest)
      u += Math.sign(c) * Math.min(1, Math.abs(c) * 2.5) * rough * (3.4 * Math.sin(s / 2.1) + 6 * noise(s / 19 + 9, y / 40) + 3 * noise(s / 8, y / 11)); y += rough * (4 * noise(s / 14, u / 13 + 5) + 2.4 * noise(s / 6, u / 5)); const e = (i * R + k) * 3; P[e] = EYELET.x + u; P[e + 1] = y; P[e + 2] = EYELET.z + s; } }
  yield; for (let i = 0; i < N; i++) for (let k = 0; k < R; k++) { const p = i * R + k, q = i * R + (k + 1) % R; idx.push(p, p + R, q, q, p + R, q + R); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setIndex(idx); yield; g.computeVertexNormals(); yield;
  { const n = g.attributes.normal, v = (N >> 1) * R + Math.round(R / 4); if (n.getY(v) < 0) for (let i = 0; i < n.array.length; i++) n.array[i] = -n.array[i]; }
  const u = kit.land.u, pick = {}; for (const k of ['uNoise', 'uCliff', 'uBeds', 'uSkyLut', 'uBedAt', 'uSunAz', 'uSunDir', 'uSunLow', 'uAmbSky', 'uSunK', 'uAmbK', 'uHazeB', 'uFill', 'uEase', 'uPlain', 'uMoA', 'uMoB', 'uMoAc', 'uMoBc']) if (u[k]) pick[k] = u[k];
  const m = new T.Mesh(g, kit.use(new T.ShaderMaterial({ name: 'the Eyelet', vertexShader: VERT, fragmentShader: FRAG, side: T.DoubleSide, uniforms: pick }))); m.name = 'the Eyelet'; m.frustumCulled = false; kit.add(m, { see: 9000, x: EYELET.x, z: EYELET.z, r: 120 });
}
