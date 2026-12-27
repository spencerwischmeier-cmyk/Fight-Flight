// The burst of a missile on an aircraft, 49 pictures of it one after the other: art/burst.webp and art/burst-heat.webp (7 MB on the card together), made by tools/bakeburst.py out of a real
// one: burning fuel thrown out into still air, worked out step by step (tools/bakeburst.c). BURST: r, g which way the light leans (r: on along the way it flew, g: to the side), b how bright
// it is lit from all round, a how much it hides; HEAT: how hot it is seen to be there. The pictures lie seven by seven, 146 points each, each just as high and as long in life as it needs (`BOX`, `LONG`: half of it in metres; `MID`: how far on along its way its middle stands).
//   frameAt(t)    which picture belongs to second t (a broken number: the shader goes over from one to the next)
//   at(f)         how large it is then: `box`, `long`, `mid` of the one thing it gives back, for a burst of size 1
// Until both have come `BURST.ready` is false, and combat.js builds its blasts out of lumps, as before round 20.
import * as THREE from 'three';
import { inSlices } from './picture-slices.js';

export const SHOTS = 49, SIDE = 7, PX = 146, N = 1024, LAST = 4.2, POWER = 2.1;
export const BURST = { value: null }, HEAT = { value: null }, READY = { burst: false };
export const BOX = [3.19, 3.70, 4.21, 4.73, 5.27, 5.83, 6.40, 7.01, 7.63, 8.29, 8.97, 9.67, 10.40, 11.15, 11.92, 12.70, 13.50, 14.31, 15.13, 15.94, 16.75, 17.51, 18.28, 19.05, 19.82, 20.59, 21.36, 22.13, 22.89, 23.64, 24.29, 24.95, 25.36, 25.77, 26.05, 26.34, 26.62, 26.91, 27.19, 27.19, 27.19, 27.19, 27.19, 27.19, 27.19, 27.19, 27.19, 27.19, 27.19];
export const LONG = [5.47, 5.99, 6.52, 7.06, 7.62, 8.19, 8.77, 9.38, 10.00, 10.65, 11.30, 11.97, 12.64, 13.24, 13.83, 14.27, 14.70, 15.06, 15.43, 16.26, 17.08, 17.86, 18.65, 19.43, 20.21, 21.00, 21.78, 22.57, 23.34, 24.11, 24.78, 25.44, 25.86, 26.29, 26.57, 26.86, 27.15, 27.44, 27.73, 27.73, 27.73, 27.73, 27.73, 27.73, 27.73, 27.73, 27.73, 27.73, 27.73];
export const MID = [-1.75, -1.42, -1.09, -0.76, -0.43, -0.11, 0.22, 0.54, 0.86, 1.18, 1.49, 1.80, 2.10, 2.31, 2.51, 2.74, 2.97, 3.27, 3.59, 3.89, 4.19, 4.49, 4.80, 5.10, 5.41, 5.73, 6.05, 6.37, 6.64, 6.91, 7.18, 7.45, 7.58, 7.72, 7.83, 7.94, 8.02, 8.10, 8.19, 8.27, 8.27, 8.27, 8.27, 8.27, 8.27, 8.27, 8.27, 8.27, 8.27];
export const WATER = SHOTS - 10;          // (from this one on HEAT holds something else: water thrown up out of the sea, how much of it hides what is behind: tools/bakesplash.py. The burst has long gone cold)
export const frameAt = t => Math.min(SHOTS - 1.001, Math.max(0, (SHOTS - 0.65) * Math.pow(Math.max(t, 0) / LAST, 1 / POWER) - 0.35));
const now = { box: 1, long: 1, mid: 0 };
export const at = f => { const i = Math.min(SHOTS - 2, Math.floor(f)), k = f - i; now.box = BOX[i] + (BOX[i + 1] - BOX[i]) * k; now.long = LONG[i] + (LONG[i + 1] - LONG[i]) * k; now.mid = MID[i] + (MID[i + 1] - MID[i]) * k; return now; };

function picture(data, n, format) {
  const t = new THREE.DataTexture(data, n, n, format);
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}
const empty = () => picture(new Uint8Array(16), 2, THREE.RGBAFormat);
let have = 0; const got = () => { READY.burst = ++have > 1; };
export function putBurst(rgba) { const old = BURST.value; BURST.value = picture(rgba, N, THREE.RGBAFormat); old?.dispose(); got(); }
// (it comes as four quarters in the four numbers of a point, as every picture of the game does, and is laid together again: one number a point)
export function putHeat(q) {
  const h = N / 2, out = new Uint8Array(N * N); for (let p = 0; p < 4; p++) for (let y = 0; y < h; y++) for (let x = 0, o = (y + (p >> 1) * h) * N + (p & 1) * h, a = y * h * 4 + p; x < h; x++, a += 4) out[o + x] = q[a];
  const old = HEAT.value; HEAT.value = picture(out, N, THREE.RedFormat); old?.dispose(); got();
}
let asked = false;
export function wantBurst() {
  BURST.value ??= empty(); HEAT.value ??= empty();
  if (asked || typeof document === 'undefined' || typeof Image === 'undefined') return;
  asked = true;
  for (const [file, n, put] of [['art/burst.webp', N, putBurst], ['art/burst-heat.webp', N / 2, putHeat]]) { const im = new Image(); im.decoding = 'async'; im.fetchPriority = 'low'; im.src = file; inSlices(im, n, put); }
}
