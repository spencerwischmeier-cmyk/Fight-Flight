// The shadows of Signet (act 8, SIGNET), on walls, roofs, streets and water alike: one small picture of the city and its suburbs, a point every 26 metres, that says how high the shade stands at every place under this sun, and how deep between houses it lies. The Plinth throws its own over half the town.
// The way it is done is city-shade.js'. Worked out again as the sun moves, some rows a frame.   docs/CHARTER-CITY.md
//   in a shader:  ${SIGNET_SHADE}, the uniforms of game.scenery.charter.shade (share the objects: ...shade.uniforms), then  vec2 s = signetShade(p, y, out)   p: metres from the country's middle, y: metres over the water, out: which way the wall faces (vec2(0.0) for the ground)
//                 s.x: how much sun reaches it (0 to 1), s.y: how much of the sky it sees (0 to 1)
import { boxes } from './charter-solid.js';
export const CELL = 26, NX = 480, NZ = 480, X0 = 9000 - CELL * NX / 2, Z0 = -2000 - CELL * NZ / 2, TOP = 640;
export const SIGNET_SHADE = /* glsl */`
uniform sampler2D uSigShade; uniform float uSigShadeOn;
vec2 signetShade(vec2 p, float y, vec2 out1) {
  vec2 uv = (p + out1 * 20.0 - vec2(${X0.toFixed(1)}, ${Z0.toFixed(1)})) / vec2(${(NX * CELL).toFixed(1)}, ${(NZ * CELL).toFixed(1)}); if (uSigShadeOn < 0.5 || uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return vec2(1.0);
  vec2 s = textureLod(uSigShade, uv, 0.0).rg * ${TOP.toFixed(1)}; return vec2(smoothstep(s.x - 8.0, s.x + 5.0, y), 1.0 - 0.55 * clamp((s.y - y) / (s.y + 12.0), 0.0, 1.0));
}
`;
export class Shade {
  constructor(THREE) {
    this.data = new Uint8Array(NX * NZ * 2); this.tops = null; this.was = null; this.job = null; this.on = { value: 0 };
    const t = this.tex = new THREE.DataTexture(this.data, NX, NZ, THREE.RGFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 2; t.needsUpdate = true; this.uniforms = { uSigShade: { value: t }, uSigShadeOn: this.on };
  }
  *_tops() {
    const T = new Float32Array(NX * NZ); let n = 0; yield; for (const q of boxes()) { if (++n % 900 === 0) yield; if (!q.on || q.z < Z0 - 800 || q.z > Z0 + NZ * CELL + 800) continue; const hu = q.hu + 3, hv = q.hv + 3, r = Math.hypot(hu, hv); for (let j = Math.max(0, Math.floor((q.z - r - Z0) / CELL)); j <= Math.min(NZ - 1, Math.floor((q.z + r - Z0) / CELL)); j++) for (let i = Math.max(0, Math.floor((q.x - r - X0) / CELL)); i <= Math.min(NX - 1, Math.floor((q.x + r - X0) / CELL)); i++) { const x = X0 + (i + 0.5) * CELL - q.x, z = Z0 + (j + 0.5) * CELL - q.z; if (Math.abs(x * q.c + z * q.s) < hu && Math.abs(z * q.c - x * q.s) < hv && T[j * NX + i] < q.top) T[j * NX + i] = q.top; } }
    this.tops = T;
  }
  *_deep() { const T = this.tops, A = new Float32Array(NX * NZ), R = 2, n = 2 * R + 1; for (let j = 0; j < NZ; j++) { let s = 0; for (let i = -R; i < NX; i++) { s += (i + R < NX ? T[j * NX + i + R] : 0) - (i - R - 1 >= 0 ? T[j * NX + i - R - 1] : 0); if (i >= 0) A[j * NX + i] = s / n; } if (j % 60 === 59) yield; } for (let i = 0; i < NX; i++) { let s = 0; for (let j = -R; j < NZ; j++) { s += (j + R < NZ ? A[(j + R) * NX + i] : 0) - (j - R - 1 >= 0 ? A[(j - R - 1) * NX + i] : 0); if (j >= 0) this.data[(j * NX + i) * 2 + 1] = Math.min(255, s / n / TOP * 255 * 1.1); } if (i % 60 === 59) yield; } }
  *_shade(x, y, z) {
    if (!this.tops) { yield* this._tops(); yield; yield* this._deep(); } const flat = Math.hypot(x, z) || 1e-3, along = Math.abs(x) > Math.abs(z), T = this.tops, S = new Float32Array(NX * NZ), n = along ? NX : NZ, m = along ? NZ : NX, main = along ? x : z, side = (along ? z : x) / Math.abs(main), fall = Math.max(y, 0.02) / flat * CELL * Math.hypot(1, side), at = along ? (a, b) => b * NX + a : (a, b) => a * NX + b, up = main > 0 ? 1 : -1;
    for (let k = 0; k < n; k++) { const a = up > 0 ? n - 1 - k : k, p = a + up; for (let b = 0; b < m; b++) { let v = T[at(a, b)]; if (k > 0) { const q = b + side, i = Math.floor(q), f = q - i, s0 = i >= 0 && i < m ? S[at(p, i)] : 0, s1 = i + 1 >= 0 && i + 1 < m ? S[at(p, i + 1)] : 0, w = s0 + (s1 - s0) * f - fall; if (w > v) v = w; } S[at(a, b)] = v; } if (k % 40 === 39) yield; }
    for (let i = 0; i < S.length; i++) { this.data[i * 2] = Math.min(255, S[i] / TOP * 255 + 0.5); if (i % 50000 === 49999) yield; } this.tex.needsUpdate = true; this.on.value = 1;
  }
  // d: the way to the sun. Called every frame: works only when the sun has moved
  follow(d, all = false) {
    const w = this.was; if (!w || Math.abs(w.x - d.x) + Math.abs(w.y - d.y) + Math.abs(w.z - d.z) > 0.012) { this.was = { x: d.x, y: d.y, z: d.z }; this.job = this._shade(d.x, d.y, d.z); }
    if (!this.job) return; const t = performance.now(); do if (this.job.next().done) { this.job = null; break; } while (all || performance.now() - t < 2);
  }
  again() { this.tops = null; this.was = null; }      // (something great has gone, or stands somewhere else)
  dispose() { this.tex.dispose(); this.tops = null; }
}
