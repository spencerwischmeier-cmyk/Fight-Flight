// Rock before a shut tunnel (act 5, RAIL): over the upper mouths of the second, third and fourth tunnel a crag hangs loose; brought down (`line.shut('four', k)`, k 0 to 1) it lies before the mouth as a heap forty metres high.
// One draw for all of it, and none while there is nothing near. Where a boulder is follows from k alone. What of the heap is hit: `heaps` in peaks-rail-solid.js.
import { LINE, TUNNELS } from './peaks-line.js';
import { railLook } from './peaks-rail-look.js';
import { many, sent, lens, clamp01, MID } from '../delta-air.js';
import { line } from '../train.js';
export const LOOSE = ['two:up', 'three:up', 'four:up'], EACH = 46;
// the middle of a loose crag: { x, y, z } in the country's metres (for whoever puts a mark on it)
export const cragAt = key => { const [id, end] = key.split(':'), t = TUNNELS.find(q => q.id === id), s = end === 'up' ? t.to - 22 : t.from + 22; return LINE.place(s, 0, t.h + 46); };
const IN = /* glsl */`attribute vec4 iAt, iHow; void onRock(inout vec3 p, inout vec3 n) { vec3 a = iHow.xyz, c = cos(a), s = sin(a); mat3 R = mat3(c.y, 0.0, -s.y, 0.0, 1.0, 0.0, s.y, 0.0, c.y) * mat3(1.0, 0.0, 0.0, 0.0, c.x, s.x, 0.0, -s.x, c.x) * mat3(c.z, s.z, 0.0, -s.z, c.z, 0.0, 0.0, 0.0, 1.0); p = R * (p * vec3(1.0, 0.82, 1.12)) * iAt.w + iAt.xyz; n = R * n; }`;
export async function build(kit) {
  if (!kit.land.u) return; const T = kit.THREE, ico = new T.IcosahedronGeometry(0.5, 1), P = ico.attributes.position, n = P.count, tint = [], house = [], g = new T.InstancedBufferGeometry(), wob = (x, y, z) => 1 + 0.30 * Math.sin(x * 5.1 + 1.3) * Math.cos(z * 4.7 + y * 3.9) + 0.18 * Math.sin(y * 9.0 + x * 7.0);
  for (let i = 0; i < n; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = wob(x, y, z); P.setXYZ(i, x * k, y * k, z * k); tint.push(0.235, 0.215, 0.185, 0); house.push(x * 14 + z * 5, y * 14, 0, 28.3); } ico.computeVertexNormals();
  g.setAttribute('position', P); g.setAttribute('normal', ico.attributes.normal); g.setAttribute('aTint', new T.BufferAttribute(new Float32Array(tint), 4)); g.setAttribute('aHouse', new T.BufferAttribute(new Float32Array(house), 4)); const most = EACH * 4, at = many(T, g, 'iAt', 4, most), how = many(T, g, 'iHow', 4, most), shade = many(T, g, 'aShade', 2, most, Uint8Array, true); g.instanceCount = 0;
  const m = new T.Mesh(g, railLook(kit, null, (L, was) => { L.vertexShader = L.vertexShader.replace('void main() {', `${IN}\nvoid main() {`).replace(was, `${was}\n  { vec3 pr = position, nr = normal; onRock(pr, nr); wp.xyz = pr; facing = nr; wp.xz = cameraPosition.xz + mod(wp.xz - cameraPosition.xz + 32768.0, 65536.0) - 32768.0; }`); })); m.name = 'rock over the tunnels'; m.frustumCulled = false; m.visible = false; kit.group.add(m); kit.later(() => g.dispose());
  // each boulder's two places: in the crag, and in the heap
  const r = (() => { let s = 77; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(), sets = {}; const setOf = key => sets[key] ??= (() => { const [id, end] = key.split(':'), t = TUNNELS.find(q => q.id === id), e = end === 'up' ? 1 : -1, s0 = e > 0 ? t.to : t.from, list = [];
    for (let i = 0; i < EACH; i++) { const big = i < 9 ? 26 + 14 * r() : i < 24 ? 14 + 9 * r() : 6 + 7 * r(), u = (r() + r() - 1) * (t.w / 2 + 6), o = 10 + 34 * r(), room = Math.max(0, 1 - Math.abs(u) / (t.w / 2 + 14)) * Math.max(0, 1 - Math.abs(o - 20) / 44), a = LINE.place(s0 - e * (10 + 22 * r()), (r() + r() - 1) * 44, t.h + 30 + 34 * r() * (i < 9 ? 0.4 : 1)), b = LINE.place(s0 + e * o, u, 40 * room * (i < 9 ? 0.35 : 0.2 + 0.8 * r()) + big * 0.18); list.push({ a, b, big, when: r() * 0.62, t: [r() * 6, r() * 6, r() * 6], k: LINE.beside(b.x, b.z)?.side ?? 0 }); } return { t, at: cragAt(key), list }; })();
  kit.each(camera => {
    let c = 0; const see = lens(camera), keys = new Set(LOOSE); for (const k in line.mouths) if (line.mouths[k] > 0) keys.add(k);
    for (const key of keys) { const k = line.mouths[key] ?? 0, S = setOf(key); if (see(S.at.x, S.at.y - 60, S.at.z, 130, 7000) < 0) continue; const lit = kit.land.litAt?.(S.at.x, S.at.z) ?? 1, open = kit.land.openAt?.(S.at.x, S.at.z) ?? 1;
      for (const q of S.list) { if (c >= most) break; const u = clamp01((k - q.when * 0.7) / 0.36), f = u * u, x = q.a.x + (q.b.x - q.a.x) * Math.min(1, u * 1.15), z = q.a.z + (q.b.z - q.a.z) * Math.min(1, u * 1.15), y = q.a.y + (q.b.y - q.a.y) * f; at.setXYZW(c, x + MID, y, z + MID, q.big); how.setXYZW(c, q.t[0] + u * 5, q.t[1] + u * 2, q.t[2] + u * 4, 0); shade.setXY(c++, lit, open); } }
    g.instanceCount = c; m.visible = c > 0; if (c) { sent(at, c); sent(how, c); sent(shade, c); }
  });
}
