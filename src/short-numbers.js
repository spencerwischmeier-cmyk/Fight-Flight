// The numbers of a shape in fewer bytes: a phone's chip fetches every one of them for every corner in every frame, and holds them all.
//
//   half(list, size)   numbers in two bytes each and not four (a "half float": eleven figures of two, right to one part in four thousand). For colours and for small numbers with a meaning (aTint: a whole number, or
//                      one and a share, stays the very number up to 2,048). Not for places, nor for a town's own metres (aHouse holds numbers up to 200,000).
//   ways(list)         directions, three numbers a corner, in a byte each (and one unused: chips want them in fours): right to a quarter of a degree, for stone, wood and paint. Not for the skin of an aircraft, whose shine shows it.
//   whole(h)           such a number back again, for whoever reads a list after all
// They are made from the long lists as those are put away, so whoever builds a shape goes on in plain numbers. tools/shortnumberstest.node.mjs; what the chip holds: tools/shapeweight.node.mjs.
import * as THREE from 'three';
const F = new Float32Array(1), U = new Uint32Array(F.buffer), native = typeof Float16Array === 'function' ? Float16Array : null;
// (three.js's own rounds down, always: half as near)
export function toHalf(v) {
  F[0] = v; const x = U[0], s = (x >>> 16) & 0x8000, e = (x >>> 23) & 255; let m = x & 0x7fffff;
  if (e >= 143) return s | 0x7bff; if (e >= 113) return s | Math.min(0x7bff, (((e - 112) << 10) | (m >> 13)) + ((m >> 12) & 1)); if (e < 102) return s;
  m |= 0x800000; const k = 126 - e; return s | ((m + (1 << (k - 1))) >> k);
}
export function halves(list) {
  if (native) { const a = new native(list); return new Uint16Array(a.buffer); }
  const n = list.length, a = new Uint16Array(n); for (let i = 0; i < n; i++) a[i] = toHalf(list[i]); return a;
}
// (the same with a breath every sixteen thousand: for what is made while he flies)
export function* halfInSteps(list, size) {
  const n = list.length, a = new Uint16Array(n), f = native && new native(a.buffer);
  for (let i = 0; i < n; i += 16384) { const to = Math.min(n, i + 16384); if (f) for (let k = i; k < to; k++) f[k] = list[k]; else for (let k = i; k < to; k++) a[k] = toHalf(list[k]); yield; }
  const b = new THREE.Float16BufferAttribute([], size); b.array = a; b.count = n / size; return b;
}
export const whole = THREE.DataUtils.fromHalfFloat;
export function half(list, size) { const a = new THREE.Float16BufferAttribute([], size); a.array = halves(list); a.count = a.array.length / size; return a; }
export function ways(list) {
  const n = list.length / 3, a = new Int8Array(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const v = list[i * 3 + k]; a[i * 4 + k] = Math.round((v > 1 ? 1 : v < -1 ? -1 : v) * 127); }
  return new THREE.BufferAttribute(a, 4, true);
}
