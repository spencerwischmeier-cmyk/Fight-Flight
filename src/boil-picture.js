// The face of a great body of smoke, a square of it that repeats both ways: art/boil.webp (33 KB; 1.4 MB on the card), made by tools/bakeboil.py out of a real slab
// of soot lit from six sides. r, g: which way the light leans (right, up), b: how bright with light from all round (dark in the creases), a: how far it
// stands out. For the columns (src/smoke-body.js), and for a puff seen from close by (src/effects.js).
import * as THREE from 'three';
import { inSlices } from './picture-slices.js';

const FILE = 'art/boil.webp', N = 512;
export const BOIL = { value: null };
function picture(data, n) {
  const t = new THREE.DataTexture(data, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true;
  return t;
}
// (the file's way of packing smooths across from one of its four grey pictures into the next, so the outermost points of each no longer meet round the back: a fine dark line down the smoke.
// They are laid again between their sound neighbours)
// rows: from which row on, side to side only (the ropes of smoke in art/smoke.webp); none: the whole of it, both ways
export function heal(d, n, rows = -1, w = 4) {
  for (let way = rows < 0 ? 0 : 1; way < 2; way++) {          // (0: top to bottom, 1: side to side. Plain loops: 47 ms with a small function in the middle, 2 ms so)
    const a = way ? 4 : n * 4, b = way ? n * 4 : 4, end = n * a;
    for (let i = rows > 0 ? rows : 0; i < n; i++) for (let c = 0; c < 4; c++) {
      const o = i * b + c, p = d[o + end - (w + 1) * a], q = d[o + w * a], s = (q - p) / (2 * w + 1);
      for (let k = 0; k < w; k++) { d[o + end - (w - k) * a] = p + s * (k + 1); d[o + k * a] = p + s * (k + w + 1); }
    }
  }
  return d;
}
export function putBoil(rgba) { heal(rgba, N); const old = BOIL.value; BOIL.value = picture(rgba, N); old?.dispose(); }
let asked = false;
export function wantBoil() {
  if (!BOIL.value) {          // (until it has come: soft round swellings)
    const n = 32, d = new Uint8Array(n * n * 4), w = Math.PI * 4 / n;
    for (let y = 0, o = 0; y < n; y++) for (let x = 0; x < n; x++, o += 4) { const a = x * w + 0.9 * Math.sin(y * w), b = y * w; d[o] = 128 + 40 * Math.cos(a); d[o + 1] = 128 - 40 * Math.cos(b); d[o + 2] = 128 + 26 * Math.sin(a) * Math.sin(b); d[o + 3] = 118 + 60 * Math.sin(a) * Math.sin(b); }
    BOIL.value = picture(d, n);
  }
  if (asked || typeof document === 'undefined' || typeof Image === 'undefined') return BOIL;
  asked = true; const im = new Image(); im.decoding = 'async'; im.fetchPriority = 'low'; im.src = FILE; inSlices(im, N, putBoil); return BOIL;
}
