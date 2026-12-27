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
export const BOX = [3.10, 3.62, 4.14, 4.68, 5.24, 5.82, 6.42, 7.06, 7.73, 8.44, 9.18, 9.97, 10.79, 11.64, 12.53, 13.45, 14.39, 15.35, 16.34, 17.34, 18.35, 19.37, 20.40, 21.44, 22.47, 23.30, 24.12, 24.94, 25.69, 26.44, 27.19, 27.83, 28.46, 29.10, 29.63, 29.90, 30.17, 30.44, 30.70, 30.96, 31.21, 31.47, 31.72, 31.72, 31.72, 31.72, 31.72, 31.72, 31.72];
export const LONG = [4.49, 4.95, 5.41, 5.88, 6.37, 6.87, 7.38, 7.92, 8.47, 9.04, 9.61, 10.20, 11.00, 11.87, 12.78, 13.71, 14.68, 15.66, 16.67, 17.69, 18.72, 19.76, 20.81, 21.86, 22.92, 23.76, 24.60, 25.44, 26.20, 26.97, 27.73, 28.38, 29.03, 29.68, 30.23, 30.50, 30.77, 31.04, 31.32, 31.58, 31.84, 32.09, 32.35, 32.35, 32.35, 32.35, 32.35, 32.35, 32.35];
export const MID = [-1.89, -1.65, -1.41, -1.16, -0.92, -0.68, -0.44, -0.20, 0.04, 0.28, 0.51, 0.74, 0.93, 1.11, 1.33, 1.56, 1.81, 2.02, 2.33, 2.63, 2.89, 3.14, 3.38, 3.62, 3.86, 4.10, 4.30, 4.53, 4.75, 4.99, 5.22, 5.30, 5.37, 5.44, 5.45, 5.45, 5.44, 5.44, 5.43, 5.43, 5.38, 5.35, 5.31, 5.28, 5.25, 5.22, 5.19, 5.17, 5.14];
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
