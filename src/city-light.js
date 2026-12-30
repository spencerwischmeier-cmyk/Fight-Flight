// The light of Halcyon, quarter by quarter (act 7): plain numbers, and one small list that every shader of the city reads (towers, streets, water, sky, traffic), so that a quarter goes dark everywhere at once and from the same
// place: the dark runs through it as a wave. `game.scenery.city.lights` is one of these (the city's own: src/areas/city-things.js puts it there); a mission in Node has one of its own (`this.lights` of src/mission-halcyon.js).
//
//   set(quarter, k, seconds = 5, from = null)    how much of its light burns: 1 all, 0 none. `from`: [x, z] in metres from the country's middle, where the wave begins (none: its middle); 0 seconds: at once. 'all': every quarter
//   at(x, z)       how much light there is at a place, 0 to 1 (metres from the country's middle)
//   of(quarter)    how much of a quarter's light burns on the whole, 0 to 1
//   list           [{ name, i, k (where it goes), was, x, z, r (how far the wave has come), reach }]
//   night          0 by day, 1 when lamps burn; the sky says it (src/areas/city-sky.js, `lamps`). Every lamp, window and headlight is times this
//   uniforms       { uCityWave: 8 x vec4 (x, z, r, how soft), uCityLit: 8 x vec4 (light behind the wave, light before it, 0, 0), uCityNight }      share the OBJECTS: { ...lights.uniforms } in your material's uniforms
//   GLSL           LIT_GLSL: `float cityLit(vec2 p)` (p: metres from the middle) and, cheaper, `float cityLitOf(int quarter, vec2 p)` for who knows his quarter (a house: an attribute from `quarterAt`)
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
    this.uniforms = { uCityWave: { value: this.wave }, uCityLit: { value: this.lit }, uCityNight: { value: 1 } }; for (const q of this.list) this._put(q);
  }
  set(name, k, seconds = 5, from = null) {
    if (name === 'all') { for (const n of NAMES) this.set(n, k, seconds, from); return; }
    const q = this.list[NAMES.indexOf(name)]; if (!q) return; k = clamp(k, 0, 1); const b = QUARTERS[q.i].box, now = q.r >= q.reach ? q.k : this.of(name);
    q.was = now; q.k = k; [q.x, q.z] = from ?? QUARTERS[q.i].mid; q.reach = Math.max(...[[0, 1], [2, 1], [0, 3], [2, 3]].map(([i, j]) => Math.hypot(b[i] - q.x, b[j] - q.z))) + SOFT; if (q.i === 7) q.reach = Math.min(q.reach, 21000);
    // (from outside a quarter the wave begins at its edge, not in the empty land before it)
    const near = Math.hypot(Math.max(b[0] - q.x, 0, q.x - b[2]), Math.max(b[1] - q.z, 0, q.z - b[3])); q.r = seconds > 0 && now !== k ? near - SOFT : q.reach; q.v = seconds > 0 ? (q.reach - q.r) / seconds : 0; this.news++; this._put(q);
  }
  // every quarter as it was: all burning
  reset() { for (const q of this.list) { q.k = q.was = 1; q.r = q.reach; q.v = 0; this._put(q); } }
  _put(q) { const i = q.i * 4, W = this.wave, L = this.lit; W[i] = q.x; W[i + 1] = q.z; W[i + 2] = q.r; W[i + 3] = SOFT; L[i] = q.k; L[i + 1] = q.r >= q.reach ? q.k : q.was; }
  update(dt) { for (const q of this.list) if (q.r < q.reach) { q.r = Math.min(q.reach, q.r + q.v * dt); this._put(q); } this.uniforms.uCityNight.value = this.night; }
  at(x, z) { const q = this.list[quarterAt(x, z)]; if (q.r >= q.reach) return q.k; const u = ease(q.r - SOFT, q.r + SOFT, Math.hypot(x - q.x, z - q.z)); return q.k + (q.was - q.k) * u; }
  of(name) { const q = this.list[NAMES.indexOf(name)]; if (!q || q.r >= q.reach) return q?.k ?? 1; const u = clamp(q.r / q.reach, 0, 1); return q.was + (q.k - q.was) * u * u; }
  // is anything of the city dark? (the Hush asks before it asks more)
  get dark() { for (const q of this.list) if (q.k < 0.5 || q.r < q.reach) return true; return false; }
}
const f = x => x.toFixed(1);
export const LIT_GLSL = `
uniform vec4 uCityWave[8]; uniform vec4 uCityLit[8]; uniform float uCityNight;
float _cityLit1(vec4 w, vec4 l, vec2 p) { return mix(l.x, l.y, smoothstep(w.z - w.w, w.z + w.w, distance(p, w.xy))); }
int cityQuarter(vec2 p) { ${QUARTERS.slice(0, 7).map((q, i) => `if (p.x > ${f(q.box[0])} && p.x < ${f(q.box[2])} && p.y > ${f(q.box[1])} && p.y < ${f(q.box[3])}) return ${i};`).join(' ')} return 7; }
float cityLitOf(int q, vec2 p) { return _cityLit1(uCityWave[q], uCityLit[q], p); }
float cityLit(vec2 p) { return cityLitOf(cityQuarter(p), p); }
`;
