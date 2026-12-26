// The one picture that all smoke, dust, spray and flame is drawn from: art/smoke.webp, made by tools/bakesmoke.py out of real clouds of soot
// worked out in a box and lit from six sides (150 KB to fetch, 5.6 MB on the card). A point of it says how much the smoke hides there (a), how
// bright it is with light from all round (b), and which way that leans (r: to the right, g: up). So a flat puff is lit by the sun wherever that
// stands, bulge by bulge, for one look-up.
//   rows 0 and 1 (of 256 points)   four lumps of hard, rolling smoke; four of old, soft, torn smoke
//   row 2                          two tongues of flame (b: how hot), two jets of thrown water
//   the last 256 points            two ropes of smoke that repeat along their length, 128 high each: fresh, and old and broken
// Until it has come (and if it never does) the same places hold soft blots that fade out toward their edge, each a little uneven, none with a rim (round 19: they were balls, and
// looked like balls: a rim of light round every one).
import * as THREE from 'three';
import { inSlices } from './picture-slices.js';
import { heal } from './boil-picture.js';

const N = 1024, FILE = 'art/smoke.webp';
export const SMOKE = { value: null };          // (one uniform for every shader that uses it: when the picture lands they all have it)

function blots(n = 64) {
  const d = new Uint8Array(n * n * 4), t = n / 4, H = new Float32Array(n * n), w = Math.PI * 2 / t;
  const at = (x, y) => {          // (how thick it is: a hill that runs out level before the edge of its place, with a few swellings on it)
    const rope = y >= t * 3, h = rope ? t / 2 : t, i = Math.floor(x / t) + 4 * Math.floor(y / t), a = (x % t + 0.5) * w, b = (y % h + 0.5) / h * 2 * Math.PI, u = rope ? 0 : ((x % t) + 0.5) / t * 2 - 1, v = 1 - ((y % h) + 0.5) / h * 2, k = 0.10 + 0.05 * (i % 3);
    const lump = Math.sin(a * 2 + i * 1.7 + Math.sin(b + i)) * Math.sin(b * (rope ? 1 : 2) + i * 2.3 + 0.8 * Math.sin(a)), r = Math.min(1, Math.hypot(u, v) * (1 + k * lump) * 1.06), f = 1 - r * r; return f * f * (0.86 + 0.14 * lump);
  };
  for (let y = 0, o = 0; y < n; y++) for (let x = 0; x < n; x++, o++) H[o] = at(x, y);
  for (let y = 0, o = 0; y < n; y++) for (let x = 0; x < n; x++, o += 4) {
    const h = H[y * n + x], l = H[y * n + (x % t ? x - 1 : x)], r = H[y * n + (x % t < t - 1 ? x + 1 : x)], a = H[(y % t ? y - 1 : y) * n + x], b = H[(y % t < t - 1 ? y + 1 : y) * n + x];
    d[o] = 128 + 95 * (l - r); d[o + 1] = 128 + 95 * (b - a); d[o + 2] = 86 + 46 * h; d[o + 3] = 215 * h;          // (which way it leans: down the hill, so the light goes over it softly and dies where it does)
  }
  return picture(d, n);
}
function picture(data, n) {
  const t = new THREE.DataTexture(data, n, n);
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true;
  return t;
}
// Four grey pages, two by two, into the four numbers of each point (`grey`: every `stride`th byte).
export function unpackSmoke(grey, stride = 1) {
  const out = new Uint8Array(N * N * 4), w = N * 2;
  for (let p = 0; p < 4; p++) { let a = ((p >> 1) * N * w + (p & 1) * N) * stride, o = p; for (let y = 0; y < N; y++, a += N * stride) for (let x = 0; x < N; x++, a += stride, o += 4) out[o] = grey[a]; }
  return out;
}
export function putSmoke(rgba) { heal(rgba, N, 768); const old = SMOKE.value; SMOKE.value = picture(rgba, N); old?.dispose(); }
let asked = false;
export function wantSmoke() {
  SMOKE.value ??= blots();
  if (asked || typeof document === 'undefined' || typeof Image === 'undefined') return SMOKE;
  asked = true;
  const im = new Image(); im.decoding = 'async'; im.fetchPriority = 'low';
  im.src = FILE; inSlices(im, N, putSmoke);      // (a strip a frame: src/picture-slices.js; until then, and if it never comes, the soft blots)
  return SMOKE;
}
