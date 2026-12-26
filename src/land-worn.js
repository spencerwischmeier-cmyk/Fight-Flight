// What rain and rivers have made of the land. All of it is worked out once on the build machine (tools/bakeland.mjs), so a phone pays for nothing but
// the reading. Two things come of it:
//   the heights of Harrow's grid, every 30 m where the shape in island-shape.js has 60 (land-worn-data.js, laid over the shape by `wear`);
//   a picture for each larger island (art/land-*.webp, `LandPictures`), which the land's shader reads once a pixel: r, g the slope of the ground
//   as it is every 9 to 15 metres, b hollow or spur (0 the bed of a stream, 1 the back of a ridge), a how much of the sky the ground there sees.
import * as THREE from 'three';
import { WORN } from './land-worn-data.js';

const bytes = s => { if (typeof Buffer !== 'undefined' && !globalThis.atob) return Buffer.from(s, 'base64'); const a = atob(s), out = new Uint8Array(a.length); for (let i = 0; i < a.length; i++) out[i] = a.charCodeAt(i); return out; };

// Lays the worn heights over an island's grid, which becomes finer by it. Call it when the airfield and the towns have been levelled and everything has
// been placed by the old grid (findBase, findHeadland): nothing that stands on the ground was moved by the rain, so all of that stays true.
export function wear(isl) {
  const w = WORN[isl.name];
  if (!w || isl.worn || w.n !== isl.n * 2) return false;
  const n = w.n, n1 = n + 1, m1 = isl.n + 1, h = new Float32Array(n1 * n1), H = isl.h, by = new Int8Array(bytes(w.moved).buffer);
  let peak = 0;
  for (let j = 0; j < n1; j++) for (let i = 0; i < n1; i++) {
    const a = i >> 1, b = j >> 1, o = b * m1 + a, r = i & 1, d = j & 1, q = by[j * n1 + i] / 127;
    const was = (H[o] + H[o + r] + H[o + d * m1] + H[o + d * m1 + r]) / 4, v = was + q * Math.abs(q) * w.top;
    h[j * n1 + i] = v; if (v > peak) peak = v;
  }
  isl.h = h; isl.n = n; isl.cell /= 2; isl.worn = true; isl.peak = peak;
  return true;
}

export const PICTURES = { Harrow: 768, Stonewake: 448, 'Kiln Head': 384, Cleftmoor: 640, Hoarfell: 640 };      // texels along a side
const fileOf = name => `art/land-${name.toLowerCase().replace(/\W+/g, '-')}.webp`;
// (the four are laid side by side in one grey picture, two by two: a photograph's way of packing keeps grey sharp and blurs colour)
export function unpack(grey, n, stride = 1) {
  const out = new Uint8Array(n * n * 4), w = n * 2;
  for (let y = 0, o = 0; y < n; y++) for (let x = 0; x < n; x++, o += 4) {
    const a = (y * w + x) * stride, b = ((y + n) * w + x) * stride;
    out[o] = grey[a]; out[o + 1] = grey[a + n * stride]; out[o + 2] = grey[b]; out[o + 3] = grey[b + n * stride];
  }
  return out;
}
export class LandPictures {
  constructor() { this.of = new Map(); const t = new THREE.DataTexture(Uint8Array.of(128, 128, 128, 128), 1, 1, THREE.RGBAFormat); t.needsUpdate = true; this.soil = { value: t }; }
  // the uniforms of one island's material; until its picture is there `uWornK` is 0 and the ground is lit by the grid alone
  uniforms(isl) {
    const t = new THREE.DataTexture(Uint8Array.of(128, 128, 128, 255), 1, 1, THREE.RGBAFormat); t.needsUpdate = true;
    const u = { uWorn: { value: t }, uWornAt: { value: 1 / (isl.radius * 2) }, uWornK: { value: 0 } };
    if (PICTURES[isl.name]) this.of.set(isl.name, { u, asked: false });
    return u;
  }
  put(name, data) {
    const it = this.of.get(name), n = PICTURES[name], t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
    t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.generateMipmaps = true; t.needsUpdate = true;
    it.u.uWorn.value.dispose(); it.u.uWorn.value = t; it.u.uWornK.value = 1;
  }
  ground(data) {
    const n = Math.sqrt(data.length / 4), t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
    t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.needsUpdate = true;
    this.soil.value.dispose(); this.soil.value = t;
  }
  // one at a time, each when it is wanted: the first three behind the title, the two far countries as somebody comes near; and the photographs of the ground
  want(name) {
    const it = this.of.get(name);
    if (!it || it.asked || this.busy || typeof Image === 'undefined' || typeof document.createElement !== 'function') return;
    it.asked = true; this._fetch(fileOf(name), PICTURES[name], d => { this.put(name, d); if (!this.dug) { this.dug = true; this._fetch('art/soil.webp', 512, d => this.ground(d)); this.also?.(); } });
  }
  _fetch(file, n, then) {
    const im = new Image(), w = n * 2; this.busy = true; im.onerror = () => { this.busy = false; };
    im.onload = () => { this.busy = false; try { const c = document.createElement('canvas'); c.width = c.height = w; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, w, w); then(unpack(x.getImageData(0, 0, w, w).data, n, 4)); } catch { /* (a page that may not read its own pictures: the grid's own light will do) */ } };
    im.src = file;
  }
}

// ---- for the land's shader (LAND_FRAG in scenery.js; nothing of it for what people have built)
export const WORN_PARS = /* glsl */`
uniform sampler2D uWorn, uSoil;           // (uSoil: four photographs in one, light and dark only: r a wood from above, 95 m; g hill grass, 12 m; b broken stone, 12 m; a beach stones)
uniform float uWornK, uWornAt, uPlain;     // (uPlain 1 on "Smoothest": the small look-ups are left out)
varying vec2 vIsle;                        // the island's own metres`;
export const WORN_LEAN = /* glsl */`
  vec4 worn = vec4(0.50196, 0.50196, 0.50196, 1.0);
  if (uWornK > 0.0) {
    worn = texture2D(uWorn, vIsle * uWornAt + 0.5, -0.6);
    vec2 ws = (worn.rg - 0.50196) * 2.008; ws *= abs(ws) * 6.0;
    Ng = normalize(vec3(-ws.x, 1.0, -ws.y));
  }
  float spur = (worn.b - 0.50196) * 2.0;     // -1 where water runs, 1 on the back of a ridge
`;
// Rock from a photograph (art/cliff.webp, light and dark only), laid along whichever way the face runs and up it, at three sizes: walls and
// terraces, beds a few metres thick, blocks and lichen close to. X, Y: the two level directions; k: how much of it (1 but for the airfield's own country)
export const rockOf = (X, Y, facing) => /* glsl */`
    {
      vec2 nb = ${facing}; nb *= nb;
      float k2 = smoothstep(0.38, 0.62, nb.x / max(nb.x + nb.y, 1e-4)), l1 = far + 3.0, l2 = far + 5.0, dip = 0.62 * (fract(floor(big * 9.0) * 0.618) - 0.5), run = mix(${X}, ${Y}, step(0.5, k2));
      float up = vWorld.y * 1.2 + (0.10 + dip) * ${X} + (0.06 - 0.6 * dip) * ${Y} + 15.0 * (mid - 0.5) + 3.0 * (fine - 0.5);      // (the beds dip, one way on this side of a fault and another on that, and no line of them is ruled)
      float big1 = 0.0, small = 0.0;
      if (k2 < 0.98) { big1 = (1.0 - k2) * cliffAt(vec2(${X}, up) / 64.0, l1); if (l2 < 6.5 && uPlain < 0.5) small = (1.0 - k2) * cliffAt(vec2(${X}, up) / 15.0 + 0.2, l2); }
      if (k2 > 0.02) { big1 += k2 * cliffAt(vec2(${Y}, up) / 64.0 + 0.37, l1); if (l2 < 6.5 && uPlain < 0.5) small += k2 * cliffAt(vec2(${Y}, up) / 15.0 + 0.6, l2); }
      // (the largest one way up in one place and the other in the next: terraces here, upright joints and buttresses there)
      float huge = heathN + 0.35 * (mid - 0.5) < 0.5 ? cliffAt(vec2(run * 0.7, up * 1.1) / 270.0 + 0.13, far + 0.95)
        : 0.8 * cliffAt(vec2(vWorld.y * 0.55 + 40.0 * (mid - 0.5), run * 1.1 + 0.35 * vWorld.y + 9.0 * (fine - 0.5)) / 230.0 + 0.71, far + 1.2);
      rock = mix(vec3(0.108, 0.099, 0.088), vec3(0.205, 0.188, 0.163), clamp(1.6 * (0.55 * strata + 0.45 * mid) - 0.2, 0.0, 1.0)) * (0.70 + 0.60 * big);
      rock *= clamp((1.0 + 1.9 * big1) * (1.0 + 1.5 * small) * (1.0 + 2.2 * huge), 0.10, 2.0);
      face = 0.25 * big1; crag = big1 + 1.4 * huge + 0.4 * small;
    }
`;
