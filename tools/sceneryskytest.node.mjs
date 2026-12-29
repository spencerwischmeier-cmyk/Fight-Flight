// The skies, checked without a browser: the numbers behind setSky (src/sky.js, src/atmosphere.js) and the place
// for a base (src/island-shape.js). usage: node tools/sceneryskytest.node.mjs
import { Atmosphere, LUT_W, LUT_H } from '../src/atmosphere.js';
import { SKIES, SKY_NAMES, duskFrom } from '../src/sky.js';
import { buildIslands, findBase, heightAt } from '../src/island-shape.js';
const cpuNow = () => { const c = process.cpuUsage(); return (c.user + c.system) / 1000; };      // (this process's own time: another busy program must not fail a check)

let fails = 0;
const check = (ok, what) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${what}`); if (!ok) fails++; };
const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

const atmo = new Atmosphere({ sunElevationDeg: 1.4, sunAzimuthDeg: 20, mieScale: 1.6, msStrength: 1.5 });
const skies = { dusk: duskFrom(atmo), ...SKIES };
const duskLut = Float32Array.from(atmo.lutData), duskSun = atmo.sunIrradiance(3.4), duskAmb = [...atmo.ambSky];
atmo.keep('dusk');

check(SKY_NAMES.join() === 'dusk,dawn,mist,noon,overcast,night,storm,rainbow,front', `the skies are ${SKY_NAMES.join(', ')}`);
const spare = new Set(['bow', 'wall', 'trails', 'ice', 'flakes', 'gap', 'belt']), needs = p => Object.keys(p).filter(k => !spare.has(k)).sort().join(), keys = needs(skies.dusk);      // (these may be left out: none)
check(Object.values(skies).every(p => needs(p) === keys), 'every sky sets the same things as dusk');

// each sky: worked out in good time, nothing broken in its table, the sun where it was asked for
const seen = {};
let slowest = 0;
for (const name of SKY_NAMES.slice(1)) {
  const p = skies[name], t = cpuNow();
  atmo.use(name, p);
  const ms = cpuNow() - t; slowest = Math.max(slowest, ms);
  let bad = 0; for (const v of atmo.lutData) if (!(v >= 0) || !isFinite(v)) bad++;
  const el = Math.asin(atmo.sunDir.y) * 180 / Math.PI;
  const side = atmo.sample(atmo.sunAz.y, 0.17, -atmo.sunAz.x), top = atmo.sample(0, 1, 0);
  seen[name] = { sun: lum(atmo.sunIrradiance(3.4)), amb: lum(atmo.ambSky), side: [...side], top: [...top] };
  check(bad === 0 && atmo.lutData.length === LUT_W * LUT_H * 4 && Math.abs(el - p.el) < 0.01,
    `${name}: table whole, sun ${el.toFixed(0)} degrees up, worked out in ${Math.round(ms)} ms; sunlight ${seen[name].sun.toFixed(2)}, skylight ${seen[name].amb.toFixed(3)}`);
}
check(slowest < 1000, `the slowest change of sky took ${Math.round(slowest)} ms (must be well under a second)`);

// what makes each one itself
const sat = c => (Math.max(...c) - Math.min(...c)) / Math.max(...c);
check(seen.noon.sun > duskSun.reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0) * 2, 'noon: the sun is far stronger than at dusk');
check(seen.noon.side[2] > seen.noon.side[0] * 1.8, 'noon: the sky is blue');
check(seen.night.sun < 2 && seen.night.amb < lum(duskAmb), 'night: moonlight is weak and the sky darker than at dusk');
check(seen.night.side[2] > seen.night.side[0], 'night: what light there is in the sky is blue');
check(sat(seen.overcast.side) < 0.25 && seen.overcast.sun < 2, 'overcast: a grey sky and hardly any direct sun');
check(lum(seen.overcast.top) > lum(seen.overcast.side) * 0.5, 'overcast: as bright overhead as toward the horizon');
check(Math.abs(skies.dawn.az - skies.dusk.az) === 180 && skies.dawn.el < 10, 'dawn: a low sun on the other side from dusk');

// back to dusk: exactly the sky the game starts with, and at once
let t = cpuNow();
const kept = atmo.use('dusk', skies.dusk);
const backMs = cpuNow() - t;
check(kept && same(atmo.lutData, duskLut) && same(atmo.sunIrradiance(3.4), duskSun) && same(atmo.ambSky, duskAmb),
  `back to dusk: the same table and light as at start-up, in ${backMs.toFixed(1)} ms`);
// and worked out afresh from the preset it comes to the same numbers (the new settings change nothing at dusk)
atmo.kept.delete('dusk'); atmo.use('noon', skies.noon); atmo.use('dusk', skies.dusk);
check(same(atmo.lutData, duskLut), 'dusk worked out afresh from its preset matches the start-up sky to the last digit');
t = cpuNow(); atmo.use('night', skies.night);
check(cpuNow() - t < 20, `a sky already seen comes back in ${(cpuNow() - t).toFixed(1)} ms`);

// the sea-and-sky shader and world.js must agree on what a preset sets: a name one has and the other lacks
// would leave that setting at nought on the graphics chip
{
  const { BACKGROUND_FRAG } = await import('../src/shaders.js');
  const fs = await import('fs');
  const worldJs = fs.readFileSync(new URL('../src/world.js', import.meta.url), 'utf8');
  const names = [...BACKGROUND_FRAG.matchAll(/^uniform\s+\w+\s+([^;]+);/gm)].flatMap(m => m[1].split(',').map(n => n.trim().replace(/\[.*/, '')));
  const { MOMENT } = await import('../src/moment.js');      // (LIGHT's own, handed over whole: `...MOMENT`; and the sea's: `...seaUniforms()`)
  const SEA = (await import('../src/sea-light.js')).seaUniforms();
  const missing = names.filter(n => !new RegExp(`\\b${n}: \\{ value`).test(worldJs) && !(n in MOMENT && /\.\.\.this\.shared, \.\.\.MOMENT/.test(worldJs)) && !(n in SEA && /\.\.\.seaUniforms\(\)/.test(worldJs)));
  check(names.length >= 20 && missing.length === 0, `world.js gives the sea-and-sky shader all ${names.length} of its settings${missing.length ? ' except ' + missing.join(', ') : ''}`);
  const looks = ['disc', 'discSize', 'stars', 'veil', 'veilK', 'veilTint', 'water', 'glint', 'cloudSun', 'cloudAmb'].filter(k => !worldJs.includes('look.' + k));
  check(looks.length === 0, `world.js uses every part of a preset meant for it${looks.length ? ' except ' + looks.join(', ') : ''}`);
}

// a place for a base
const islands = buildIslands(), big = islands.find(s => s.name === 'Harrow');
const base = findBase(big);
const hgt = base ? heightAt(islands, base.x, base.z) : -1;
check(!!base && big.name === 'Harrow' && hgt >= 12 && Math.abs(hgt - base.height) <= 1 && base.rough < 60,
  `the base is on ${big.name} at ${base?.x}, ${base?.z}, ${base?.height} m up, on ground that varies ${base?.rough} m along a 900 m strip`);
let wet = 0;
for (let s = -450; s <= 450; s += 50) if (heightAt(islands, base.x + Math.cos(base.heading) * s, base.z + Math.sin(base.heading) * s) < 5) wet++;
check(wet === 0, 'the whole strip is dry land');
const b2 = findBase(buildIslands().find(s => s.name === 'Harrow'));
check(b2.x === base.x && b2.z === base.z, 'the base is in the same place every time');

console.log(fails ? `${fails} checks FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
