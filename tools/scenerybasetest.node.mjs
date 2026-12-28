// The airfield, the lighthouses and each sky's own clouds, checked without a browser.
// usage: node tools/scenerybasetest.node.mjs
import { buildIslands, findBase, heightAt, levelPad, findHeadland, shadeIsland } from '../src/island-shape.js';
import { FIELD, layoutBase, builder, buildField, buildLighthouse, fieldLamps, lighthouseLamps, LIGHTHOUSE } from '../src/base.js';
import { nearJobs, yardShadow, YARD } from '../src/base-near.js';
import { SKIES, SKY_NAMES } from '../src/sky.js';
import { makeSkyClouds, packWeather } from '../src/sky-clouds.js';
import { makeWeather, makeNoise2D } from '../src/textures.js';
import { World, heave } from '../src/world.js';
import { Atmosphere } from '../src/atmosphere.js';

let fails = 0;
const check = (ok, what) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${what}`); if (!ok) fails++; };

// ---- the airfield: the same sums scenery.js does when the game starts
const islands = buildIslands(), big = islands.find(s => s.name === 'Harrow');
const heads = islands.filter(s => ({ mountain: 8, cliffs: 8, atoll: 4 })[s.kind]).map(s => ({ isl: s, at: findHeadland(s, { mountain: 8, cliffs: 8, atoll: 4 }[s.kind]) }));
const spot = findBase(big), field = layoutBase(spot);
const before = heightAt(islands, spot.x, spot.z), peak = big.h.reduce((a, v) => Math.max(a, v), 0);
const slope = () => {
  let s = 0;
  for (let u = -1100; u <= 1100; u += 20) for (let v = -800; v <= 600; v += 20) {
    const a = field.at(u, v), b = field.at(u + 20, v), c = field.at(u, v + 20), g = (x, z) => heightAt(islands, x, z);
    s = Math.max(s, Math.abs(g(a.x, a.z) - g(b.x, b.z)) / 20, Math.abs(g(a.x, a.z) - g(c.x, c.z)) / 20);
  }
  return s;
};
const natural = slope();
for (const [fu, fv, fl, fw] of FIELD.flat) {
  const mid = field.at(fu, fv);
  levelPad(big, mid.x - big.x, mid.z - big.z, spot.heading, spot.height, fl, fw, FIELD.skirt);
}
const ground = (x, z) => heightAt(islands, x, z);

check(big.name === 'Harrow' && Math.abs(before - spot.height) < 2 && big.h.reduce((a, v) => Math.max(a, v), 0) === peak,
  `the airfield is on Harrow at (${spot.x}, ${spot.z}), ${spot.height} m up; levelling leaves the summit alone`);
// level under everything paved, with room to spare for the coarse land of "Smoothest" (every other grid point, 120 m)
let worst = 0;
for (let u = -FIELD.runL - 85; u <= FIELD.runL + 85; u += 10) for (let v = -225; v <= 105; v += 5) {
  if (v < -110 && (u < -320 - 85 || u > 260 + 85)) continue;       // (behind the taxiway only the block the buildings stand on is level)
  const w = field.at(u, v); worst = Math.max(worst, Math.abs(ground(w.x, w.z) - spot.height));
}
check(worst < 0.01, `the ground is level under the runway, taxiway, apron and buildings (off by at most ${worst.toFixed(3)} m)`);
// the coarse land of "Smoothest" joins every other grid point: those must be level too, wherever a triangle reaches the paving
let coarse = 0;
for (let j = 0; j <= big.n; j += 2) for (let i = 0; i <= big.n; i += 2) {
  const dx = i * big.cell - big.radius + big.x - spot.x, dz = j * big.cell - big.radius + big.z - spot.z;
  const u = dx * field.ax + dz * field.az, v = -dx * field.az + dz * field.ax;
  if ((Math.abs(u) < FIELD.runL + 170 && Math.abs(v) < 24 + 170) || (u > -320 - 170 && u < 260 + 170 && v > -150 - 170 && v < 0)) coarse = Math.max(coarse, Math.abs(big.h[j * (big.n + 1) + i] - spot.height));
}
check(coarse < 0.5, `and under the paving on the coarse land of "Smoothest" (off by at most ${coarse.toFixed(2)} m)`);
const steep = slope(), deg = s => (Math.atan(s) * 180 / Math.PI).toFixed(0);
check(steep < 1.6, `the cut into the hill behind it is a rock face, not a wall (${deg(steep)} degrees at its steepest; the hillside was ${deg(natural)})`);

const kinds = {};
for (const p of field.parts) kinds[p.kind] = (kinds[p.kind] ?? 0) + 1;
check(kinds.runway === 1 && kinds.hangar === 3 && kinds.tower === 1 && kinds.radar === 1 && kinds.tank === 3 && kinds.hut === 4,
  `parts: ${Object.entries(kinds).map(([k, n]) => `${n} ${k}`).join(', ')}`);
check(field.parts.every(p => Number.isFinite(p.x + p.y + p.z) && Math.abs(ground(p.x, p.z) - spot.height) < 0.01 && p.y >= spot.height && p.y - p.h / 2 >= spot.height - 0.06),
  'every part stands on the levelled ground, with x, y, z in world metres');
check(field.parts.every(p => p.h < 38), 'nothing built is taller than the 40 m the jet is held above the ground');

const B = builder();
B.at(spot.x, spot.z, spot.height, field.ax, field.az);
buildField(B);
const fieldTris = B.idx.length / 3;
heads.forEach(l => { if (l.at) { B.at(l.at.x, l.at.z, ground(l.at.x, l.at.z)); buildLighthouse(B); } });
const tris = B.idx.length / 3, verts = B.pos.length / 3;
let bad = 0, unit = 0, low = 1e9;
for (let i = 0; i < B.pos.length; i++) if (!Number.isFinite(B.pos[i])) bad++;
for (let i = 0; i < verts; i++) { unit = Math.max(unit, Math.abs(Math.hypot(B.nor[i * 3], B.nor[i * 3 + 1], B.nor[i * 3 + 2]) - 1)); low = Math.min(low, B.pos[i * 3 + 1]); }
check(bad === 0 && unit < 1e-6 && B.tint.length === verts * 4 && Math.max(...B.idx) < verts && verts < 65536,
  `everything built is one mesh: ${tris} triangles (${fieldTris} for the airfield), ${verts} corners, every normal whole`);
check(tris < 3000, 'well under a few thousand triangles');
// roofs face up and walls face out: the top of the tower's cab, and a wall of the first hangar
let up = 0, down = 0;
for (let i = 0; i < verts; i++) { if (B.nor[i * 3 + 1] > 0.5) up++; if (B.nor[i * 3 + 1] < -0.5) down++; }
check(up > 100 && down === 0, `roofs face the sky (${up} corners face up, ${down} face down)`);

const lamps = fieldLamps(field, ground);
check(lamps.length > 60 && lamps.length < 200 && lamps.every(l => l.length === 9 && l.every(Number.isFinite) && l[1] > ground(l[0], l[2]) + 0.1),
  `${lamps.length} lamps on the airfield, each above the ground it stands over`);
const edge = lamps.filter(l => Math.abs(l[1] - spot.height - 0.4) < 0.01 && l[4] === 0.82 && l[6] === 2.6).length;
check(edge === 42, `the runway has ${edge} edge lamps, 50 m apart down both sides`);

// ---- the airfield from close to (base-near.js)
{
  const C = builder(), N = nearJobs(C, field, ground, FIELD.runL), took = N.jobs.map(j => { const t = process.cpuUsage(); j(); const d = process.cpuUsage(t); return (d.user + d.system) / 1000; });
  const n = C.pos.length / 3, tri = C.idx.length / 3, whole = [...C.pos, ...C.nor, ...C.tint].every(Number.isFinite);
  let long = 0, flat = 0, low = 1e9, tall = 0, over = 0;
  for (let i = 0; i < n; i++) {
    const y = C.pos[i * 3 + 1] - spot.height, dx = C.pos[i * 3] - spot.x, dz = C.pos[i * 3 + 2] - spot.z, u = dx * field.ax + dz * field.az, v = dz * field.ax - dx * field.az;
    if (Math.hypot(C.nor[i * 3], C.nor[i * 3 + 1], C.nor[i * 3 + 2]) < 0.98) flat++;
    if (u > -510) low = Math.min(low, y); tall = Math.max(tall, y);
    if (Math.abs(u) < FIELD.runL + 1 && Math.abs(v) < 30 && y > 0.6) over++;                   // (nothing an aircraft could meet on the runway, or the camera beside it)
  }
  check(whole && C.dim.length === n && C.tint.length === n * 4 && C.idx.every(i => i < n), `close to it is one mesh too: ${tri} triangles, ${n} corners, made in ${took.length} goes, the longest ${Math.max(...took).toFixed(0)} ms`);
  // (the list holds every place twice, the second time drawn from fewer corners for far off: src/in-sight.js; one of the two is drawn)
  const fine = N.places.reduce((n, p) => n + (p.upto.at(-1) - p.from) / 3, 0), rough = N.places.reduce((n, p) => n + (p.rough[0][2].at(-1) - p.rough[0][1]) / 3, 0);
  check(fine <= 40000 && rough < fine * 0.9 && fine + rough === tri, `and not more than 40,000 triangles (${fine}, ${rough} from far off) in ${N.places.length} places`);
  check(N.places.every(p => { for (let i = p.from; i < p.upto.at(-1); i++) { const c = C.idx[i] * 3; if (Math.hypot(C.pos[c] - p.x, C.pos[c + 1] - p.y, C.pos[c + 2] - p.z) > p.r) return false; } for (let i = p.rough[0][1]; i < p.rough[0][2].at(-1); i++) { const c = C.idx[i] * 3; if (Math.hypot(C.pos[c] - p.x, C.pos[c + 1] - p.y, C.pos[c + 2] - p.z) > p.r) return false; } return true; }), 'each place holds all that is drawn for it');
  check(flat < n * 0.01, `its faces have normals (${flat} corners belong to faces of no size)`);
  check(low > -0.1 && tall < 38, `nothing hangs below the ground or reaches the 40 m a jet is held above it (${low.toFixed(1)} to ${tall.toFixed(1)} m)`);
  check(over === 0, 'nothing but lamps stands on the runway or within 8 m of it');
  // the ground's shadows: at noon beside a shed on the side away from the sun, none in front; with the sun on the sea none at all
  const map = new Uint8Array(YARD.w * YARD.h * 2), at = (u, v) => { const i = Math.round((u - YARD.u + YARD.hu) / (2 * YARD.hu) * YARD.w), j = Math.round((v - YARD.v + YARD.hv) / (2 * YARD.hv) * YARD.h); return [map[(j * YARD.w + i) * 2], map[(j * YARD.w + i) * 2 + 1]]; };
  for (const j of yardShadow(map, N.casts, { u: 0, v: 1, tan: 1 })) j();
  check(at(-120, -204)[0] < 40 && at(-120, -90)[0] > 250 && at(-120, -90)[1] > 230 && at(-120, -152.5)[1] < 200, `the sheds throw their shadow away from the sun (${at(-120, -204)}; before them ${at(-120, -90)}, at their foot ${at(-120, -152.5)})`);
  for (const j of yardShadow(map, N.casts, { u: 0, v: 1, tan: 0.024 })) j();
  check(at(-120, -204)[0] === 255, 'and none when the sun is on the sea');
  const deg = (90 + Math.atan2(field.az, field.ax) * 180 / Math.PI + 360) % 360, name = d => String(Math.round(d / 10 + 0.01) || 36).padStart(2, '0');
  check(FIELD.names[0] === name(deg) && FIELD.names[1] === name((deg + 180) % 360), `the runway is numbered by its compass heading (${Math.round(deg)} degrees: ${FIELD.names.join(' and ')})`);
}

check(heads.length === 4 && heads.every(l => l.at && ground(l.at.x, l.at.z) > 3),
  `lighthouses: ${heads.map(l => `${l.isl.name} (${Math.round(l.at?.x)}, ${Math.round(l.at?.z)}, ${Math.round(ground(l.at.x, l.at.z))} m)`).join('; ')}`);
check(heads.every(l => Math.hypot(l.at.x - spot.x, l.at.z - spot.z) > 1500), 'no lighthouse stands on the airfield');
check(lighthouseLamps({ x: 1, z: 2, height: 10 }, 0)[0][1] === 10 + LIGHTHOUSE.lamp, 'a lighthouse lamp sits in its lantern');
const sh = shadeIsland(big, 0.342, -0.94, Math.tan(1.4 * Math.PI / 180));
check(sh.lit.length === (big.n + 1) ** 2, 'the hills\' shadows still work out on the levelled island');

// ---- clouds: each sky has its own, and the fight's questions agree with what is drawn
const dusk = makeWeather(), noiseTex = makeNoise2D(), noise = { data: noiseTex.image.data, N: noiseTex.image.width };
dusk.data = dusk.texture.image.data;
const maps = {}, ms = {}, cpuNow = () => { const c = process.cpuUsage(); return (c.user + c.system) / 1000; };      // (this process's own time: another busy program must not fail a check)
for (const name of SKY_NAMES) {
  const t = cpuNow();
  maps[name] = makeSkyClouds(name === 'dusk' ? { kind: 'towers' } : SKIES[name].cloud, dusk, noise);
  ms[name] = Math.round(cpuNow() - t);
}
const share = m => { let n = 0; for (const v of m.cov) if (v > 0.003) n++; return n / m.cov.length; };
const full = m => { let n = 0; for (const v of m.cov) if (v > 0.5) n++; return n / m.cov.length; };
const tallest = m => { let t = 0; for (let i = 0; i < m.cov.length; i++) if (m.cov[i] > 0.003 && m.top[i] > t) t = m.top[i]; return t; };
const S = Object.fromEntries(SKY_NAMES.map(n => [n, share(maps[n])]));
console.log('     cover by sky:', SKY_NAMES.map(n => `${n} ${(S[n] * 100).toFixed(0)}% (thick ${(full(maps[n]) * 100).toFixed(0)}%, tops to ${Math.round(tallest(maps[n]) * 5000)} m, ${ms[n]} ms)`).join('; '));
check(maps.dusk === dusk, 'dusk keeps the clouds the game was tuned with');
check(S.overcast > 0.8 && full(maps.overcast) > 0.6 && S.overcast < 0.92, `overcast: a deck over ${(S.overcast * 100).toFixed(0)}% of the sky, with breaks`);
check(S.night < S.dusk * 0.7 && S.night > 0.01, `night: few clouds (${(S.night * 100).toFixed(0)}% against dusk's ${(S.dusk * 100).toFixed(0)}%)`);
check(S.noon > 0.12 && S.noon < 0.5 && tallest(maps.noon) <= 0.56 && tallest(maps.noon) > 0.35, `noon: scattered heaps and a few towers over ${(S.noon * 100).toFixed(0)}% of the sky, none taller than ${Math.round(tallest(maps.noon) * 5000)} m`);
check(SKIES.dawn.cloud.lift >= 2000 && tallest(maps.dawn) <= 0.13 && S.dawn > 0.2, `dawn: thin (${Math.round(tallest(maps.dawn) * 5000)} m at most) and high (from ${1400 + SKIES.dawn.cloud.lift} m)`);
check(Math.max(...Object.values(ms)) < 1200, `a sky's clouds are worked out in ${Math.max(...Object.values(ms))} ms at most`);      // (about 100 ms alone; seven bots share this machine, and 422 ms was seen under load)
const again = packWeather(dusk.cov, dusk.top, dusk.N);
let differ = 0; for (let i = 0; i < again.length; i++) if (again[i] !== dusk.data[i]) differ++;
check(differ === 0, 'the map is packed exactly as the game\'s own (dusk, packed again here, comes out the same)');

// the fight's questions (world.cloudAt, cloudBetween), asked of the same map and numbers the picture is drawn from
const W = Object.create(World.prototype);
Object.assign(W, {
  weather: { cov: dusk.cov, top: dusk.top, N: dusk.N, texture: { image: { data: dusk.data }, needsUpdate: false } },
  field: { uWind: { value: { x: 0, y: 0, z: 0 } }, uCloudLook: { value: { set(...a) { this.v = a; } } } },
  cloudLift: 0, cloudDense: 1, cloudFill: 0, _n: [0, 0, 0, 0],
  _shape() { this._n[0] = 0.83; this._n[1] = this._n[2] = this._n[3] = 0.5; return this._n; },     // lumpy enough for cloud wherever the map allows it
});
const column = (m, want) => { for (let i = 0; i < m.cov.length; i += 37) if (want(m.cov[i], m.top[i])) return { x: (i % m.N + 0.5) * 128, z: (Math.floor(i / m.N) + 0.5) * 128, top: m.top[i] }; return null; };
const use = name => W.setClouds(maps[name], name === 'dusk' ? {} : SKIES[name].cloud);
use('dawn');
const dc = column(maps.dawn, c => c > 0.7);
check(W.field.uCloudLook.value.v[0] === 2600 && W.cloudAt(dc.x, 2500, dc.z) === 0 && W.cloudAt(dc.x, 1400 + 2600 + heave(dc.x, dc.z) + dc.top * 5000 * 0.45, dc.z) > 0,
  'dawn: no cloud at 2,500 m under a covered spot, cloud at 4,000 m and more, in the picture and in the fight alike');
check(Math.abs(W.field.uCloudLook.value.v[1] - (SKIES.dawn.cloud.dense - 1)) < 1e-9 && W.cloudDense === SKIES.dawn.cloud.dense, 'dawn: thin cloud is thin for both');
use('overcast');
const oc = column(maps.overcast, c => c > 0.9), rift = column(maps.overcast, c => c === 0);
const through = W.cloudBetween({ x: oc.x, y: 1000, z: oc.z }, { x: oc.x, y: 1400 + oc.top * 5000 + 300, z: oc.z });
const gap = rift ? W.cloudBetween({ x: rift.x, y: 1000, z: rift.z }, { x: rift.x, y: 3000, z: rift.z }) : -1;
check(through > 1.1 && gap === 0, `overcast: the deck hides what is above it (${through.toFixed(1)}, hidden above 1.1) and a rift does not (${gap})`);
use('noon');
const nc = column(maps.noon, c => c > 0.8);
check(W.cloudAt(nc.x, 1400 + heave(nc.x, nc.z) + nc.top * 5000 * 0.45, nc.z) > 0.08 && W.cloudAt(nc.x, 3400, nc.z) === 0, 'noon: inside a heap is cloud, above it is clear');
use('dusk');
check(W.weather.cov === dusk.cov && W.weather.texture.image.data === dusk.data && W.cloudLift === 0 && W.cloudDense === 1 && W.cloudFill === 0, 'back at dusk the clouds are dusk\'s own again');

// ---- a sky worked out ahead of time (prepareSky): the sky in use is left exactly as it was, and the change is then quick
const atmo = new Atmosphere({ sunElevationDeg: 1.4, sunAzimuthDeg: 20, mieScale: 1.6, msStrength: 1.5 });
atmo.keep('dusk');
const lut0 = Float32Array.from(atmo.lutData), sun0 = atmo.sunIrradiance(3.4).join(), dir0 = atmo.sunDir.clone(), amb0 = atmo.ambSky.join(), tex0 = atmo.texture.image.data;
let t = performance.now();
const did = atmo.prepare('night', SKIES.night), prepMs = Math.round(performance.now() - t);
let moved = 0; for (let i = 0; i < lut0.length; i++) if (lut0[i] !== atmo.lutData[i]) moved++;
check(did === true && moved === 0 && atmo.sunIrradiance(3.4).join() === sun0 && atmo.sunDir.equals(dir0) && atmo.ambSky.join() === amb0 && atmo.texture.image.data === tex0 && atmo.kept.has('night') && atmo.prepare('night', SKIES.night) === false,
  `a sky worked out ahead (${prepMs} ms here) leaves the sky in use exactly as it was`);
t = performance.now();
atmo.use('night', SKIES.night);
const useMs = performance.now() - t, fresh = new Atmosphere({ sunElevationDeg: 1.4, sunAzimuthDeg: 20, mieScale: 1.6, msStrength: 1.5 });
fresh.use('night', SKIES.night);
let off = 0; for (let i = 0; i < fresh.lutData.length; i++) if (fresh.lutData[i] !== atmo.lutData[i]) off++;
check(useMs < 20 && off === 0 && fresh.sunIrradiance(3.4).join() === atmo.sunIrradiance(3.4).join(), `changing to it then takes ${useMs.toFixed(1)} ms and gives the same sky as working it out on the spot`);

console.log(fails ? `${fails} checks FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
