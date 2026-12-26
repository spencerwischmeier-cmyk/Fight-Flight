// The one picture that all smoke, dust, spray and flame is drawn from: art/smoke.webp, made by tools/bakesmoke.py out of real clouds of soot
// worked out in a box and lit from six sides (150 KB to fetch, 5.6 MB on the card). A point of it says how much the smoke hides there (a), how
// bright it is with light from all round (b), and which way that leans (r: to the right, g: up). So a flat puff is lit by the sun wherever that
// stands, bulge by bulge, for one look-up.
//   rows 0 and 1 (of 256 points)   four lumps of hard, rolling smoke; four of old, soft, torn smoke
//   row 2                          two tongues of flame (b: how hot), two jets of thrown water
//   the last 256 points            two ropes of smoke that repeat along their length, 128 high each: fresh, and old and broken
// Until it has come (and if it never does) the same places hold plain round balls.
import * as THREE from 'three';

const N = 1024, FILE = 'art/smoke.webp';
export const SMOKE = { value: null };          // (one uniform for every shader that uses it: when the picture lands they all have it)

function balls(n = 64) {
  const d = new Uint8Array(n * n * 4), t = n / 4;
  for (let y = 0, o = 0; y < n; y++) for (let x = 0; x < n; x++, o += 4) {
    const rope = y >= t * 3, h = rope ? t / 2 : t, u = rope ? 0 : ((x % t) + 0.5) / t * 2 - 1, v = 1 - ((y % h) + 0.5) / h * 2, r = Math.hypot(u, v), a = Math.max(0, 1 - r * r);
    d[o] = 128 + 60 * u; d[o + 1] = 128 + 60 * v; d[o + 2] = 90 + 40 * a; d[o + 3] = 255 * Math.min(1, a * 1.4);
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
export function putSmoke(rgba) { const old = SMOKE.value; SMOKE.value = picture(rgba, N); old?.dispose(); }
let asked = false;
export function wantSmoke() {
  SMOKE.value ??= balls();
  if (asked || typeof document === 'undefined' || typeof Image === 'undefined') return SMOKE;
  asked = true;
  const im = new Image(); im.decoding = 'async'; im.fetchPriority = 'low';
  im.onload = () => { try { const c = document.createElement('canvas'); c.width = c.height = N * 2; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); putSmoke(unpackSmoke(x.getImageData(0, 0, N * 2, N * 2).data, 4)); c.width = c.height = 1; } catch { /* (a page that may not read its own pictures keeps the balls) */ } };
  im.src = FILE;
  return SMOKE;
}
