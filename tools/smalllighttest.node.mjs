// Round 31: light in four bytes a point only where the chip is good for it, asked once and remembered (lightFormat, src/textures.js); the clouds' two pictures of rays (World._still); and
// whether "no cloud can be there" (World.cloudNear, for the mist on the aircraft) is ever said where there is one.   usage: node tools/smalllighttest.node.mjs
import * as THREE from 'three';
import { lightFormat, SMALL_LIGHT } from '../src/textures.js';
import { Atmosphere } from '../src/atmosphere.js';
import { World } from '../src/world.js';
import { SKIES, duskFrom } from '../src/sky.js';
import { makeSkyClouds } from '../src/sky-clouds.js';
let bad = 0; const check = (what, ok, more = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', what, more); };

// ---- the question to the chip: a stand-in that answers with what its picture would hold (LAYERS 40 of 0.6 %: 55 of 255; and three quarters of a step above 1, times 32: nearest 128 and 255, cut 0)
const chip = (layers, up, has = true, complete = true) => { const r = { asked: 0, autoClear: false, extensions: { has: () => has }, getRenderTarget: () => null, setRenderTarget() {}, clear() {}, render() {}, getContext: () => ({ FRAMEBUFFER: 1, FRAMEBUFFER_COMPLETE: 2, checkFramebufferStatus: () => (complete ? 2 : 3) }),
  readRenderTargetPixels: (t, x, y, w, h, out) => { r.asked++; for (let i = 0; i < 16; i++) for (let c = 0; c < 3; c++) out[i * 4 + c] = i % 4 < 2 ? layers : up * (c === 2 ? 2 : 1); } }; return r; };
const shelf = () => { const m = new Map(); return { get: (k, d) => m.get(k) ?? d, set: (k, v) => m.set(k, v), m }; };
{ const s = shelf(), good = chip(55, 127), a = lightFormat(good, s), b = lightFormat(good, s); check('a chip that blends finer than it keeps gets the small picture', a?.type === SMALL_LIGHT.type && a.cut === false); check('...and is asked once', good.asked === 1 && b?.type === SMALL_LIGHT.type && b.cut === false); }
{ const s = shelf(), c = chip(55, 0); check('one that rounds down gets it too, and is told apart, also when remembered', lightFormat(c, s)?.cut === true && lightFormat(c, s)?.cut === true && c.asked === 1); }
{ const s = shelf(), c = chip(0, 127); check('one that rounds at every layer keeps eight bytes, and is not asked again', lightFormat(c, s) === null && lightFormat(c, s) === null && c.asked === 1); }
check('one that cannot draw into it keeps eight bytes', lightFormat(chip(55, 127, false), shelf()) === null && lightFormat(chip(55, 127, true, false), shelf()) === null);
{ const c = chip(55, 127); c.readRenderTargetPixels = () => { throw new Error('no'); }; const w = console.warn; console.warn = () => {}; check('a question that fails is a no', lightFormat(c, shelf()) === null); console.warn = w; }
check('no shelf to write on (private browsing): asked all the same', lightFormat(chip(55, 127), { get() { throw new Error('no'); }, set() { throw new Error('no'); } })?.cut === false);

// ---- the first frames after a cut, and the world with either picture
const nothing = new Proxy({}, { get: () => () => null }), atmo = new Atmosphere({ sunElevationDeg: 1.4, sunAzimuthDeg: 20, mieScale: 1.6, msStrength: 1.5 }), W = new World(nothing, atmo, {}), cam = new THREE.PerspectiveCamera(52, 844 / 390, 1, 45000), dusk = { cov: W.weather.cov, top: W.weather.top, N: W.weather.N, data: W.weather.texture.image.data };
W.resize(1688, 780); W.setCost({ cloudScale: 3, cloudRays: 4, steps: 80, lightSteps: 5 }); cam.position.set(100, 900, 100);
let n = 0; const go = () => { cam.position.z -= 4; W.render(cam, 10 + ++n / 60, n); return W.cloudRT.width; };
const first = Array.from({ length: 20 }, go), wide = first.filter(w => w === W.accum[0].width).length; check('after a cut a ray for every point, then one for sixteen of the picture', wide === 14 && first[13] === 563 && first[14] === 422, first.join(' '));
const fine = W.fineRT; W.reset = true; go(); check('...at every cut, and nothing is made for it', W.cloudRT === fine);
check('how far off a cloud is takes two bytes where the chip can draw that', W.cloudRT.textures.length === 2);

// ---- the mist on the aircraft
const noise = { data: W.noise.image.data, N: W.noise.image.width };
for (const [name, p] of Object.entries({ dusk: duskFrom(atmo), ...SKIES })) {
  W.setClouds(makeSkyClouds(p.cloud, dusk, noise), p.cloud); const M = W.weather.texture.image.data; W.field.uWind.value.set(0, 0, 0); let s = 7, in1 = 0, missed = 0, near = 0; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, low = 1400 + (W.cloudLift ?? 0);
  for (let i = 0; i < 30000; i++) { let x = rnd() * 65536, z = rnd() * 65536, y = low - 200 + rnd() * 4200; if (i % 3) { let k = 0; for (let q = 0; q < 60; q++) { k = Math.floor(rnd() * 262144); if (M[k * 4] > 30) break; } y = low + (0.02 + 1.05 * rnd()) * M[k * 4 + 1] / 255 * 5000; x = ((k & 511) + rnd()) * 128 + 0.295 * (y - low); z = ((k >> 9) + rnd()) * 128 + 0.123 * (y - low); }      // (two in three where the map has something)
    const yes = W.cloudNear(x, y, z, 30); if (yes) near++; if (W.cloudAt(x + 20 * (rnd() - 0.5), y + 20 * (rnd() - 0.5), z + 20 * (rnd() - 0.5)) > 0) { in1++; if (!yes) missed++; } }
  check(`${name}: never "no cloud near" where there is one`, missed === 0, `(${in1} of 30000 places in cloud, ${missed} missed; asked at ${(near / 300).toFixed(0)} % of them)`);
}
console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
