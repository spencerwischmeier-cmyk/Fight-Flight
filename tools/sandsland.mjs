// The desert for the tests of the third act: the true one (src/areas/desert.js) where it is there, or else a rough stand-in after the map in docs/AREAS.md: sea in the
// south-west, a canyon, forty pillars, dunes, the salt at 40 m, a ridge. Metres from the middle; heights over the water.
const near = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
export const STAIR = [[-9500, 6500], [-6500, 3000], [-3200, 1200], [-1200, -1800], [2200, -3000], [4200, -5800], [6800, -7600]];
const PILLARS = Array.from({ length: 40 }, (_, i) => { const a = i * 2.399, r = 380 + 480 * Math.sqrt(i); return [4000 + Math.cos(a) * r, -14500 + Math.sin(a) * r, 80 + (i * 37 % 90), 80 + (i * 71 % 300)]; }), smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
function rough(x, z) {
  const s = (z - x) / 1.41421; if (s > 19700) return -Math.min(60, (s - 19700) * 0.03);
  let h = Math.min(90, (19700 - s) * 0.012) + 12 * Math.sin(x / 1900) * Math.cos(z / 2300);
  const r = Math.hypot(x + 2000, z + 9500); h += 820 * smooth(1 - r / 3000);
  let d = 1e9; for (let i = 1; i < STAIR.length; i++) d = Math.min(d, near(x, z, STAIR[i - 1], STAIR[i])); const mesa = 330 * smooth((3600 - d) / 2200); h += mesa; if (d < 420) h = h - (h - 30) * smooth((420 - d) / 150);
  for (const [px, pz, pr, ph] of PILLARS) { const q = Math.hypot(x - px, z - pz); if (q < pr + 40) h += ph * smooth((pr + 40 - q) / 40); }
  const u = Math.hypot(x - 13500, z + 9500); if (u < 6000) h += 90 * smooth((6000 - u) / 1500) * Math.pow(Math.abs(Math.sin((x * 0.8 + z * 0.35) / 420)), 1.6);
  const w = Math.hypot(x - 11000, z - 7500); if (w < 5600) h += (40 - h) * smooth((5600 - w) / 600); return h;
}
const real = await import(process.env.DESERT ?? '../src/areas/desert.js').then(m => m, () => null);          // (DESERT: a path to one that is not here yet)
export const PLACES = [['Dustwater Roads', -17500, 16500, 3500], ['Kettle Point', -13500, 13800, 1500], ['Ninewells', -3000, 12500, 2200], ['The Red Stair', -1500, -500, 9000], ['Fort Tamar', -11500, -9500, 1500], ['The Organ', 4000, -14500, 3500], ['The Long Dunes', 13500, -9500, 6000], ['The Saltglass', 11000, 7500, 5000], ['Cairn Ridge', -2000, -9500, 3000]];
export const height = real?.AREA?.height ?? rough, isReal = !!real?.AREA, MID = 32768, W = 65536;
export const G = (x, z) => height(x - MID - W * Math.round((x - MID) / W), z - MID - W * Math.round((z - MID) / W));
export function between(a, b) { const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.min(60, Math.ceil(d / 90)); for (let i = 1; i < n; i++) { const t = i / n; if (G(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t) > a.y + (b.y - a.y) * t + 4) return true; } return false; }
export const islands = PLACES.map(([name, x, z, radius]) => ({ name, x: MID + x, z: MID + z, radius, land: 1, peak: 100 }));
