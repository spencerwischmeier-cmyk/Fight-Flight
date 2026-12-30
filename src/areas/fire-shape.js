// The shape of Smokeholm (act 6): heights and what lies where, out of the file that tools/wornland.mjs writes (fire-wear.js works it out: two seconds of a computer; worn.js, worn-files.js). Plain numbers: no page, no three.js. Metres from the
// country's middle, x to the east, z to the south. A point every twenty metres: the same grid the land is drawn with, so the wearing decides every one of them, and the threads that make the country only read.
import { wear, SIZE, HALF } from './fire-wear.js';
import { hotAt } from './fire-hot.js';
export { SIZE, HALF };
export * from './fire-lines.js';
export { hotAt };
import { WORN } from './worn-files.js';
import { unpack } from './worn.js';
import { RIM_N, RIM_STEP } from './heights.js';
const N = SIZE / 20, M = N / 2;
// a height as a whole number: by five centimetres up to 24 m over the sea (a beach is flat), by a quarter of a metre over that; the sea's floor by five as well
const LOW = 1500, code = h => (h < 24 ? Math.max(0, Math.round((h + 75) * 20)) : 1980 + Math.round((h - 24) * 4)), told = c => (c < 1980 ? c / 20 - 75 : 24 + (c - 1980) / 4);
let H = null, K = null, work = null;
function* make() {
  const page = typeof document !== 'undefined' || typeof importScripts === 'function', C = page ? 40 : 20;      // (a phone whose line lost the file works out every other point: a second and a half, and thirty megabytes for that long)
  const it = wear(C); let r; for (;;) { r = it.next(); if (r.done) break; yield; } const W = r.value, h = new Uint16Array(N * N), k = new Uint8Array(M * M); yield;
  if (C === 20) { for (let i = 0; i < h.length; i++) h[i] = code(W.H[i]); for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) k[j * M + i] = W.K[j * 2 * N + i * 2]; }
  else for (let j = 0; j < N; j++) { for (let i = 0; i < N; i++) { const o = (j >> 1) * M + (i >> 1), e = i & 1 && i < N - 2 ? 1 : 0, s = j & 1 && j < N - 2 ? M : 0; h[j * N + i] = code((W.H[o] + W.H[o + e] + W.H[o + s] + W.H[o + e + s]) / 4); if (!((i | j) & 1)) k[o] = W.K[o]; } if (j % 64 === 63) yield; }
  H = h; K = k;
}
// (in Node, a mission's stand-ins and the tests take the worn land out of its file at once: nobody waits five seconds for it. WEAR=1 works it out anew: tools/wornland.mjs wants that after a change of fire-wear.js)
function fromDisk() {
  try { const fs = globalThis.process?.getBuiltinModule?.('fs'), zlib = globalThis.process?.getBuiltinModule?.('zlib'); if (!fs || typeof document !== 'undefined' || !WORN.fire || globalThis.process.env.WEAR) return false;
    const all = new Uint8Array(zlib.inflateRawSync(fs.readFileSync(new URL('../../' + WORN.fire, import.meta.url)))), l = Shape.lists(true); for (const _ of unpack(all, [{ a: new Uint16Array(RIM_N * RIM_N), step: RIM_STEP }, ...l])); H = l[0].a; K = l[1].a; return true; } catch (e) { return false; }
}
const all = () => { if (!H && !fromDisk()) { work ??= make(); while (!work.next().done); work = null; } };
export const Shape = {
  get ready() { return !!H; }, making: () => (H || fromDisk() ? [][Symbol.iterator]() : (work ??= make())), build: all, gone() { H = K = work = null; },
  lists: empty => { if (empty) return [{ a: new Uint16Array(N * N) }, { a: new Uint8Array(M * M) }]; all(); return [{ a: H }, { a: K }]; },
  * take([h, k]) { H = h.a; K = k.a; },
};
const at = (x, z) => { const i = Math.round((x + HALF) / 20), j = Math.round((z + HALF) / 20); return (j < 0 ? 0 : j > N - 1 ? N - 1 : j) * N + (i < 0 ? 0 : i > N - 1 ? N - 1 : i); };
export function height(x, z) { if (!H) all(); return told(H[at(x, z)]); }
// what lies there: what it is (0 ash and old ground, 1 rough lava, 2 smooth lava and basalt, 3 red cinder, 4 black sand, 5 green, 6 sinter) times 16, and how old (0 fresh and black, 15 old)
export function lies(x, z) { if (!K) all(); const i = Math.round((x + HALF) / 40), j = Math.round((z + HALF) / 40); return K[(j < 0 ? 0 : j > M - 1 ? M - 1 : j) * M + (i < 0 ? 0 : i > M - 1 ? M - 1 : i)]; }
// past the edge there is the sea and nothing else
export const far = (x, z) => -58;
