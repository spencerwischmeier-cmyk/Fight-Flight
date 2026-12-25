// Looks for the places where free flight's ground targets stand (src/sites.js, FREE_SITES) and prints them, with how good each is:
// the spread of the ground under its pad (m), from how many of 16 sides it is in sight at 5 degrees up, and the woods there (0 to 1).
// usage: node tools/sitespots.node.mjs
import * as I from '../src/island-shape.js'; import { TOWNS, roadSegments } from '../src/town.js'; import { makeNoise2D } from '../src/textures.js';
// Where to stand one in free flight: the best place within `wide` metres of (x, z) of a hundred or so, always the same ones. Level
// under the whole of its pad first of all; in sight from most sides of a jet a few kilometres off and 5 degrees up (not at
// the bottom of a valley); no trees on it, where wood(x, z) says how thick they stand (0 to 1); and `apart` metres from the rest.
function siteSpot(G, x, z, wide = 700, wood = null, taken = [], apart = 130) {
  const good = [];
  for (let n = 0; n < 110; n++) {
    const a = n * 2.39996, r = Math.sqrt(n / 110) * wide, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, h = G(px, pz);
    if (h < 20 || h > 560 || taken.some(t => Math.hypot(t.x - px, t.z - pz) < apart)) continue;
    let lo = h, hi = h, trees = wood ? wood(px, pz) : 0;
    for (let k = 0; k < 8 && hi - lo < 9; k++) { const c = Math.cos(k * Math.PI / 4) * 18, s = Math.sin(k * Math.PI / 4) * 18, q = G(px + c, pz + s); lo = Math.min(lo, q); hi = Math.max(hi, q); if (wood && k % 2) trees = Math.max(trees, wood(px + c, pz + s)); }
    if (hi - lo < 9) good.push({ x: px, z: pz, h, ill: (hi - lo) * 0.9 + trees * 5 + r / wide });
  }
  good.sort((p, q) => p.ill - q.ill);
  let best = null, least = 1e9;
  for (const p of good.slice(0, 14)) {
    let hid = 0;
    for (let k = 0; k < 12; k++) for (let d = 60; d < 2200; d *= 1.22) if (G(p.x + Math.cos(k * 0.5236) * d, p.z + Math.sin(k * 0.5236) * d) > p.h + 8 + d * 0.0875) { hid++; break; }
    const ill = p.ill + hid * 0.8;
    if (hid < 9 && ill < least) { least = ill; best = p; }
  }
  return best;
}
const isl = I.buildIslands(), G = (x, z) => I.heightAt(isl, x, z), im = makeNoise2D().image;
const wood = (x, z) => { const N = im.width, at = v => { const f = v / 1500 + 0.27; return Math.floor((f - Math.floor(f)) * N); }, n = im.data[(at(z) * N + at(x)) * 4] / 255; return Math.min(1, Math.max(0, (n - 0.5) / 0.045)); };
const big = isl.find(i => i.name === 'Harrow'), L = isl.filter(i => i.peak >= 100 && i.size > 2000 && i.kind !== 'north' && i !== big).sort((p, q) => Math.hypot(p.x - big.x, p.z - big.z) - Math.hypot(q.x - big.x, q.z - big.z)), spots = [];
function judge(x, z) { const h = G(x, z); let lo = 1e9, hi = -1e9, see = 0; for (let k = 0; k < 16; k++) { const a = k / 8 * Math.PI, q = G(x + Math.cos(a) * 17, z + Math.sin(a) * 17); lo = Math.min(lo, q); hi = Math.max(hi, q); let ok = true; for (let d = 60; d < 3000; d += 40) if (G(x + Math.cos(a) * d, z + Math.sin(a) * d) > h + 8 + d * Math.tan(5 * Math.PI / 180)) { ok = false; break; } if (ok) see++; } return { h: Math.round(h), spread: +(hi - lo).toFixed(1), see, wood: +wood(x, z).toFixed(2) }; }
L.forEach((i, k) => { for (const [kind, x, z] of k ? [['gun', 0, 0], ['radar', 220, 160]] : [['fuel', 0, 0], ['radar', 260, 130], ['gun', -270, 70], ['missile', 90, -330]]) { const p = siteSpot(G, i.x + x, i.z + z, Math.min(900, i.size * 0.3), wood, spots); if (p) spots.push({ kind, x: p.x, z: p.z, i }); else console.log(i.name, kind, 'none'); } });
for (const p of spots) { const j = judge(p.x, p.z), R = TOWNS.flatMap(roadSegments).reduce((m, [a, b, c, d]) => { const u = Math.max(0, Math.min(1, ((p.x - a) * (c - a) + (p.z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2))); return Math.min(m, Math.hypot(a + (c - a) * u - p.x, b + (d - b) * u - p.z)); }, 1e9); console.log(p.i.name, p.kind, Math.round(p.x), Math.round(p.z), JSON.stringify(j), 'road', Math.round(R)); }
