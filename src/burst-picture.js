// The burst of a missile on an aircraft, 49 pictures of it one after the other: art/burst.webp and art/burst-heat.webp (7 MB on the card together), made by tools/bakeburst.py out of a real
// one: burning fuel thrown out into still air, worked out step by step (tools/bakeburst.c). BURST: r, g which way the light leans (r: on along the way it flew, g: to the side), b how bright
// it is lit from all round, a how much it hides; HEAT: how hot it is seen to be there. The pictures lie seven by seven, 146 points each, wider by half in life than they are high (`BOX`).
//   frameAt(t)    which picture belongs to second t (a broken number: the shader goes over from one to the next)
//   boxAt(f)      how high half of it is then, in metres, for a burst of size 1
// Until both have come `BURST.ready` is false, and combat.js builds its blasts out of lumps, as before round 20.
import * as THREE from 'three';
import { inSlices } from './picture-slices.js';

export const SHOTS = 49, SIDE = 7, PX = 146, N = 1024, LAST = 4.2, POWER = 2.1;
export const BURST = { value: null }, HEAT = { value: null }, READY = { burst: false };
export const BOX = [4.29, 4.56, 4.84, 5.13, 5.44, 5.78, 6.16, 6.57, 7.02, 7.51, 8.04, 8.60, 9.20, 9.82, 10.46, 11.12, 11.79, 12.43, 13.07, 13.71, 14.36, 15.02, 15.68, 16.35, 17.03, 17.71, 18.40, 19.08, 19.77, 20.42, 21.06, 21.70, 22.34, 22.98, 23.62, 24.26, 24.81, 25.36, 25.90, 26.45, 26.77, 27.10, 27.42, 27.42];
export const frameAt = t => Math.min(SHOTS - 1.001, Math.max(0, (SHOTS - 0.65) * Math.pow(Math.max(t, 0) / LAST, 1 / POWER) - 0.35));
export const boxAt = f => { const i = Math.min(SHOTS - 2, Math.floor(f)); return BOX[i] + (BOX[i + 1] - BOX[i]) * (f - i); };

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
