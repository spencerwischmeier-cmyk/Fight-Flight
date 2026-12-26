// What all white water is drawn from: art/foam.webp, made by tools/bakefoam.py. 230 KB to fetch, 1.4 MB on the card; one uniform for every shader
// that uses it (wakes, bow waves, whitecaps, surf). A square of it is 14 m or so of sea, seamless. A point of it says
//   r  the net: how soon old foam covers this point as there gets to be more of it. All its values are equally common, so foam wherever
//      r > 1 - want lies on just `want` of the water: a whole sheet, then a sheet with holes, then threads round dark holes, then specks
//   g  the boil: how high fresh white water heaps up here      b, a  the way the two together slope (0.5: level), for the sun on it
// Until it has come (and if it never does) every point is the average one, and foam an even veil.
import * as THREE from 'three';
import { unpack } from './land-worn.js';

const N = 512, FILE = 'art/foam.webp';
const picture = (d, n) => {
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
};
export const FOAM = { value: picture(new Uint8Array([128, 128, 128, 128]), 1) };
// `grey`: the four pages of the picture, every `stride`th byte
export function putFoam(grey, stride = 1) { const old = FOAM.value; FOAM.value = picture(unpack(grey, N, stride), N); old.dispose(); }
let asked = false;
export function wantFoam() {
  if (asked || typeof Image === 'undefined' || typeof document === 'undefined') return FOAM;
  asked = true; const im = new Image(); im.decoding = 'async'; im.fetchPriority = 'low';
  im.onload = () => { try { const c = document.createElement('canvas'), w = N * 2; c.width = c.height = w; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, w, w); putFoam(x.getImageData(0, 0, w, w).data, 4); c.width = c.height = 1; } catch { /* (a page that may not read its own pictures keeps the veil) */ } };
  im.src = FILE; return FOAM;
}
// How much of this pixel is white, for a look v at the net: want 0 to 1; sharp 1 where a pixel is small beside the holes, 0 where it holds many of them and only the average is left
export const FOAM_GLSL = /* glsl */`
float foamCover(float want, float v, float sharp) { float w = clamp(want, 0.0, 1.0); return mix(w * w * (1.6 - 0.6 * w), smoothstep(-0.10, 0.14, v - 1.0 + w * 1.08), sharp); }
`;
