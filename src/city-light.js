// The light of Halcyon, quarter by quarter (act 7): plain numbers, and one small list that every shader of the city reads (towers, streets, water, sky, traffic), so that a quarter goes dark everywhere at once and from the same
// place: the dark runs through it as a wave. `game.scenery.city.lights` is one of these (the city's own: src/areas/city-things.js puts it there); a mission in Node has one of its own (`this.lights` of src/mission-halcyon.js).
//
//   set(quarter, k, seconds = 5, from = null)    how much of its light burns: 1 all, 0 none. `from`: [x, z] in metres from the country's middle, where the wave begins (none: its middle); 0 seconds: at once. 'all': every quarter
//   at(x, z)       how much light there is at a place, 0 to 1 (metres from the country's middle)
//   of(quarter)    how much of a quarter's light burns on the whole, 0 to 1
//   list           [{ name, i, k (where it goes), was, x, z, r (how far the wave has come), reach }]
//   patch[0..5]    { x, z, r, k }: round patches of dark, set every frame by whoever wants them (the Crown's needles): inside r every lamp fades by k (0: lit, 1: dark), soft over the last 200 m
//   ring           { x, z, r, wide, k }: a ring of dark that runs over the roofs;   all: 1, times everything (0: all dark);   back: { x, z, r }: inside r it is lit whatever patch, ring and `all` say (0: nowhere)
//   night          0 by day, 1 when lamps burn; the sky says it (src/areas/city-sky.js, `lamps`). Every lamp, window and headlight is times this
//   uniforms       { uCityWave: 8 x vec4 (x, z, r, how soft), uCityLit: 8 x vec4 (light behind the wave, light before it, 0, 0), uCityNight, uCityMore, uCityPatch, uCityRing, uCityBack }      share the OBJECTS: { ...lights.uniforms } in your material's uniforms
//   GLSL           LIT_GLSL: `float cityLit(vec2 p)` (p: metres from the middle) and, cheaper, `float cityLitOf(int quarter, vec2 p)` for who knows his quarter (a house: an attribute from `quarterAt`)
//                  LIT_GLSL also has `float cityBlack(float lit, vec3 alb)`: what is left of the night's own light on a colour where the lamps are out (1 where they burn): pale roofs, paving and sand lose most of it, so that nothing reads as snow
// Ask it at the middle of a house or a block, not at every pixel, and they go out one by one.

// boxes, the first that holds a place has it; what none holds is the suburbs (metres: x from, z from, x to, z to). docs/AREAS.md, "The map"
export const QUARTERS = [
  { name: 'stacks', box: [-4100, -6000, 1100, 60], mid: [-1500, -3000] },
  { name: 'glasshouse', box: [1100, -6000, 5500, 60], mid: [3400, -3300] },
  { name: 'oldwater', box: [-8400, -4500, -4100, 1100], mid: [-6200, -2300] },
  { name: 'ironside', box: [5500, -4300, 10700, 2100], mid: [7400, -3500] },
  { name: 'mercy', box: [-8200, -9400, -4400, -6000], mid: [-6300, -7800] },
  { name: 'terraces', box: [3500, -12700, 10700, -6000], mid: [7000, -9300] },
  { name: 'greenhead', box: [-12700, -6200, -8400, 2600], mid: [-10600, -2200] },
  { name: 'suburbs', box: [-20480, -20480, 20480, 20480], mid: [0, -9000] },
];
const NAMES = QUARTERS.map(q => q.name);
export function quarterAt(x, z) { for (let i = 0; i < 7; i++) { const b = QUARTERS[i].box; if (x > b[0] && x < b[2] && z > b[1] && z < b[3]) return i; } return 7; }
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), ease = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const SOFT = 70;          // metres from lit to dark across the wave's front

export class CityLight {
  constructor() {
    this.wave = new Float32Array(32); this.lit = new Float32Array(32); this.night = 1; this.news = 0;
    this.list = QUARTERS.map((q, i) => ({ name: q.name, i, k: 1, was: 1, x: q.mid[0], z: q.mid[1], r: 1e6, reach: 1, v: 0 }));
    this.patch = Array.from({ length: 6 }, () => ({ x: 0, z: 0, r: 0, k: 0 })); this.ring = { x: 0, z: 0, r: 0, wide: 300, k: 0 }; this.back = { x: 0, z: 0, r: 0 }; this.all = 1; this.more = false; this.dots = new Float32Array(24); this.flash = new Float32Array(8); this.flashC = new Float32Array(6);
    this.uniforms = { uCityWave: { value: this.wave }, uCityLit: { value: this.lit }, uCityNight: { value: 1 }, uCityMore: { value: new Float32Array([0, 1, 0, 300]) }, uCityPatch: { value: this.dots }, uCityRing: { value: new Float32Array(4) }, uCityBack: { value: new Float32Array(4) }, uCityFlash: { value: this.flash }, uCityFlashC: { value: this.flashC } }; for (const q of this.list) this._put(q);
  }
  set(name, k, seconds = 5, from = null) {
    if (name === 'all') { for (const n of NAMES) this.set(n, k, seconds, from); return; }
    const q = this.list[NAMES.indexOf(name)]; if (!q) return; k = clamp(k, 0, 1); const b = QUARTERS[q.i].box, now = q.r >= q.reach ? q.k : this.of(name);
    q.was = now; q.k = k; [q.x, q.z] = from ?? QUARTERS[q.i].mid; q.reach = Math.max(...[[0, 1], [2, 1], [0, 3], [2, 3]].map(([i, j]) => Math.hypot(b[i] - q.x, b[j] - q.z))) + SOFT; if (q.i === 7) q.reach = Math.min(q.reach, 21000);
    // (from outside a quarter the wave begins at its edge, not in the empty land before it)
    const near = Math.hypot(Math.max(b[0] - q.x, 0, q.x - b[2]), Math.max(b[1] - q.z, 0, q.z - b[3])); q.r = seconds > 0 && now !== k ? near - SOFT : q.reach; q.v = seconds > 0 ? (q.reach - q.r) / seconds : 0; this.news++; this._put(q);
  }
  // every quarter as it was: all burning
  reset() { for (const p of this.patch) p.k = 0; this.ring.k = 0; this.all = 1; this.back.r = 0; for (const q of this.list) { q.k = q.was = 1; q.r = q.reach; q.v = 0; this._put(q); } }
  _put(q) { const i = q.i * 4, W = this.wave, L = this.lit; W[i] = q.x; W[i + 1] = q.z; W[i + 2] = q.r; W[i + 3] = SOFT; L[i] = q.k; L[i + 1] = q.r >= q.reach ? q.k : q.was; }
  update(dt) { for (const q of this.list) if (q.r < q.reach) { q.r = Math.min(q.reach, q.r + q.v * dt); this._put(q); } this.uniforms.uCityNight.value = this.night; this._extra(); }
  // (what the Crown does over the quarters: src/crown*.js)
  _extra() {
    const U = this.uniforms, D = this.dots, R = this.ring, B = this.back; let any = this.all < 0.999 || R.k > 0.001; for (let i = 0; i < 6; i++) { const p = this.patch[i], o = i * 4; D[o] = p.x; D[o + 1] = p.z; D[o + 2] = p.r; D[o + 3] = p.k; if (p.k > 0.001 && p.r > 0) any = true; }
    this.more = any; const M = U.uCityMore.value; M[0] = any ? 1 : 0; M[1] = this.all; M[2] = R.k; M[3] = B.r; const r = U.uCityRing.value; r[0] = R.x; r[1] = R.z; r[2] = R.r; r[3] = Math.max(1, R.wide); const b = U.uCityBack.value; b[0] = B.x; b[1] = B.z; b[2] = B.r;
  }
  at(x, z) {
    const q = this.list[quarterAt(x, z)]; let l = q.k; if (q.r < q.reach) l += (q.was - q.k) * ease(q.r - SOFT, q.r + SOFT, Math.hypot(x - q.x, z - q.z)); if (!this.more) return l;
    let k = this.all; for (const p of this.patch) if (p.k > 0) k *= 1 - p.k * (1 - ease(p.r - 200, p.r, Math.hypot(x - p.x, z - p.z))); const R = this.ring; if (R.k > 0) k *= 1 - R.k * (1 - ease(0.5 * R.wide, R.wide, Math.abs(Math.hypot(x - R.x, z - R.z) - R.r)));
    if (this.back.r > 0) k = Math.max(k, 1 - ease(this.back.r - 200, this.back.r, Math.hypot(x - this.back.x, z - this.back.z))); return l * k;
  }
  of(name) { const q = this.list[NAMES.indexOf(name)]; if (!q || q.r >= q.reach) return q?.k ?? 1; const u = clamp(q.r / q.reach, 0, 1); return q.was + (q.k - q.was) * u * u; }
  // is anything of the city dark? (the Hush asks before it asks more)
  get dark() { if (this.more) return true; for (const q of this.list) if (q.k < 0.5 || q.r < q.reach) return true; return false; }
}
const f = x => x.toFixed(1);
export const LIT_GLSL = `
uniform vec4 uCityWave[8]; uniform vec4 uCityLit[8]; uniform float uCityNight; uniform vec4 uCityMore, uCityRing, uCityBack; uniform vec4 uCityPatch[6];
float _cityLit1(vec4 w, vec4 l, vec2 p) { return mix(l.x, l.y, smoothstep(w.z - w.w, w.z + w.w, distance(p, w.xy))); }
int cityQuarter(vec2 p) { ${QUARTERS.slice(0, 7).map((q, i) => `if (p.x > ${f(q.box[0])} && p.x < ${f(q.box[2])} && p.y > ${f(q.box[1])} && p.y < ${f(q.box[3])}) return ${i};`).join(' ')} return 7; }
float _cityMore(vec2 p) {
  float k = uCityMore.y; for (int i = 0; i < 6; i++) { vec4 q = uCityPatch[i]; k *= 1.0 - q.w * (1.0 - smoothstep(q.z - 200.0, q.z, distance(p, q.xy))); }
  k *= 1.0 - uCityMore.z * (1.0 - smoothstep(0.5 * uCityRing.w, uCityRing.w, abs(distance(p, uCityRing.xy) - uCityRing.z)));
  return uCityBack.z > 0.0 ? max(k, 1.0 - smoothstep(uCityBack.z - 200.0, uCityBack.z, distance(p, uCityBack.xy))) : k; }
float cityLitOf(int q, vec2 p) { float l = _cityLit1(uCityWave[q], uCityLit[q], p); return uCityMore.x > 0.5 ? l * _cityMore(p) : l; }
float cityLit(vec2 p) { return cityLitOf(cityQuarter(p), p); }
float cityOut(float lit) { return smoothstep(0.17, 0.42, uCityNight) * (1.0 - lit); }
float cityBlack(float lit, vec3 alb) { float l = dot(alb, vec3(0.30, 0.60, 0.10)); return 1.0 - cityOut(lit) * (1.0 - 0.055 / (0.075 + l)); }
`;
// The light of the two strongest bursts of the fireworks (src/fireworks.js) on a wall or a roof: `vec3 cityFlash(vec3 p, vec3 n)`, to be multiplied by the thing's own colour and added. p: metres from the country's middle (y: over the water)
export const FLASH_GLSL = `
uniform vec4 uCityFlash[2]; uniform vec3 uCityFlashC[2];
vec3 cityFlash(vec3 p, vec3 n) { vec3 l = vec3(0.0); if (uCityFlash[0].w > 0.0) for (int i = 0; i < 2; i++) { vec3 d = uCityFlash[i].xyz - p; float q = dot(d, d); l += uCityFlashC[i] * uCityFlash[i].w * (0.35 + 0.65 * max(0.0, dot(n, d) / sqrt(q + 1.0))) / (1.0 + q / 250000.0); } return l; }
`;
