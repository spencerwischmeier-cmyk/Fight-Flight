// The low sun in the hangar's hall (src/hangar-room-sun.js), without a browser: its way and strength under every sky, the aircraft's picture as the sun sees it, and where its shadow falls on the floor.
// usage: node tools/hallsuntest.node.mjs
import { Atmosphere } from '../src/atmosphere.js';
import { SKIES } from '../src/sky.js';
import { HALL } from '../src/hangar-room-shape.js';
import { sunOf, silhouette, silhouetteSteps, piecesOf, SIL } from '../src/hangar-room-sun.js';
import { buildAircraft } from '../src/aircraft/index.js';
let bad = 0; const check = (name, ok, extra = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : extra); };
const A = new Atmosphere({ sunElevationDeg: 1.4, sunAzimuthDeg: 20, mieScale: 1.6, msStrength: 1.5 }), S = {};
for (const sky of ['dusk', ...Object.keys(SKIES)]) { if (SKIES[sky]) A.use(sky, SKIES[sky]); const h = A.ambHorizon, lum = 0.25 * h[0] + 0.65 * h[1] + 0.1 * h[2]; S[sky] = sunOf(A.sunIrradiance(0.05), h, A.sunDir.y, sky, Math.min(1, Math.max(0, (0.17 - lum) / 0.08))); }
check('every sky gives numbers', Object.values(S).every(s => [s.aside, s.up, ...s.light].every(Number.isFinite) && s.light.every(v => v >= 0 && v < 12)), JSON.stringify(S));
check('a closed sky lets no sun in', S.storm.light[0] === 0 && S.overcast.light[0] === 0, JSON.stringify([S.storm, S.overcast]));
check('dusk and dawn come far in, warm', ['dusk', 'dawn'].every(k => HALL.z - HALL.gate[2] / S[k].up < -10 && S[k].light[0] > 1.3 * S[k].light[2]), JSON.stringify([S.dusk, S.dawn]));
check('noon ends behind the tail, nearly white', HALL.z - HALL.gate[2] / S.noon.up > 8 && S.noon.light[2] > 0.6 * S.noon.light[0], JSON.stringify(S.noon));
check('by night a floodlight stands there', S.night.light[0] > 0.5 && S.night.light[0] < 3, JSON.stringify(S.night));
for (const id of ['sf26', 'bw52', 'qm88']) {
  const m = buildAircraft(id), box = m.size.box, gear = m.anchors.gear ?? [], low = gear.length ? Math.min(...gear.map(p => p.y)) : box.min.y - 0.7, { aside, up } = S.dusk, args = [piecesOf(m), v => { v.y -= low; }, gear.map(p => [p.x, p.z]), aside, up];
  silhouette(...args); const t0 = performance.now(), d = silhouette(...args), ms = performance.now() - t0, full = d.reduce((n, v) => n + (v > 128), 0) / d.length;
  check(`${id}: its picture is there and its rim is empty (${(100 * full).toFixed(1)} of 100 dots, ${ms.toFixed(0)} ms)`, full > 0.02 && full < 0.5 && Array.from({ length: SIL.w }, (_, i) => d[i] + d[(SIL.h - 1) * SIL.w + i]).every(v => v === 0));
  // a point of the floor: in the shade of the aircraft?
  const shade = (x, z) => { const i = Math.floor(((x - aside * z) / SIL.wide + 0.5) * SIL.w), j = Math.floor((-up * z - SIL.low) / SIL.tall * SIL.h); return i < 0 || j < 0 || i >= SIL.w || j >= SIL.h ? 0 : d[j * SIL.w + i] / 255; };
  const along = z => shade(aside * z, z);      // (straight down the light from the aircraft's middle)
  check(`${id}: lit behind the tail, dark ahead of the nose, lit again far ahead`, along(box.max.z + 5) === 0 && along(-6) > 0.5 && along(-34) === 0, [along(box.max.z + 5), along(-6), along(-34)].join());
  let n = 0, most = 0, t = performance.now(); const g = silhouetteSteps(...args); let s; while (!(s = g.next()).done) { n++; most = Math.max(most, performance.now() - t); t = performance.now(); } check(`${id}: in ${n} pieces, the longest ${most.toFixed(1)} ms; the same picture`, n > 3 && s.value.every((v, i) => v === d[i]));
}
console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
