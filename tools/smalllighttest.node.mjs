// Round 31: light in four bytes a point only where the chip is good for it, asked once and remembered (lightFormat, src/textures.js); the clouds' two pictures of rays (World._still); and
// whether "no cloud can be there" (World.cloudNear, for the mist on the aircraft) is ever said where there is one.   usage: node tools/smalllighttest.node.mjs
import * as THREE from 'three';
import { lightFormat, shakePass, SMALL_LIGHT } from '../src/textures.js';
import { Atmosphere } from '../src/atmosphere.js';
import { World } from '../src/world.js';
import { SKIES, duskFrom } from '../src/sky.js';
import { makeSkyClouds } from '../src/sky-clouds.js';
let bad = 0; const check = (what, ok, more = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', what, more); };

// ---- the question to the chip: a stand-in that blends forty layers of 0.6 % as a chip might (askChip). `tile`: what it blends in (steps to 1: 1024 a phone's half floats), `kept`: how it is put away; `lose`: that share of what is laid on goes missing
const store = (v, blue, how) => { const s = 2 ** Math.floor(Math.log2(v)) / (blue ? 32 : 64); return how === 'cut' ? Math.floor(v / s + 1e-9) * s : how === 'near' ? Math.round(v / s) * s : v; };
const chip = ({ kept = 'near', each = null, has = true, complete = true, lose = 0, tile = 1024, throws = false }) => { const r = { asked: 0, autoClear: false, extensions: { has: () => has }, getRenderTarget: () => null, setRenderTarget() {}, clear() {}, render() {}, getContext: () => ({ FRAMEBUFFER: 1, FRAMEBUFFER_COMPLETE: 2, checkFramebufferStatus: () => (complete ? 2 : 3) }),
  readRenderTargetPixels: (t, x, y, w, h, out) => { r.asked++; if (throws) throw new Error('no'); for (const small of [1, 0]) for (let c = 0; c < 3; c++) {
    const keep = v => (small ? store(v, c === 2, kept) : v), layers = to => { let v = 1; for (let i = 0; i < 40; i++) { v += (to - v) * 0.006 * (small ? 1 - lose : 1); v = small && each ? store(v, c === 2, each) : Math.round(v * tile) / tile; } return keep(v); };
    const v = [(layers(2) - 1) * 4, (1 - layers(0)) * 4, (keep(1 + 0.75 / (c === 2 ? 32 : 64)) - 1) * 32]; v.forEach((k, i) => { out[((small ? 0 : 4) + i) * 4 + c] = Math.round(255 * Math.max(0, Math.min(1, k))); }); } } }; return r; };
const shelf = () => { const m = new Map(); return { get: (k, d) => m.get(k) ?? d, set: (k, v) => m.set(k, v), m }; };
{ const s = shelf(), good = chip({}), a = lightFormat(good, s), b = lightFormat(good, s); check('a chip that blends finer than it keeps gets the small picture', a?.type === SMALL_LIGHT.type && a.cut === false); check('...and is asked once', good.asked === 1 && b?.type === SMALL_LIGHT.type && b.cut === false); }
{ const s = shelf(), c = chip({ kept: 'cut' }); check('one that rounds down gets it too, and is told apart, also when remembered', lightFormat(c, s)?.cut === true && lightFormat(c, s)?.cut === true && c.asked === 1); }
check('one that blends in full floats gets it', lightFormat(chip({ tile: 1e9 }), shelf())?.cut === false);
for (const each of ['cut', 'near']) { const s = shelf(), c = chip({ kept: each, each }); check(`one that rounds at every layer (${each}) keeps eight bytes, and is not asked again`, lightFormat(c, s) === null && lightFormat(c, s) === null && c.asked === 1); }
for (const kept of ['near', 'cut']) check(`a doubtful yes is a no: a sixth of the layers go missing (${kept})`, lightFormat(chip({ kept, lose: 1 / 6 }), shelf()) === null);
{ const c = chip({}), real = c.readRenderTargetPixels; c.readRenderTargetPixels = (...a) => { real(...a); a[5][2 * 4 + 2] = 0; }; check('...and one whose blue goes another way than its red', lightFormat(c, shelf()) === null); }
{ const c = chip({}); c.readRenderTargetPixels = () => {}; check('...and one that hands back nothing', lightFormat(c, shelf()) === null); }
check('one that cannot draw into it keeps eight bytes', lightFormat(chip({ has: false }), shelf()) === null && lightFormat(chip({ complete: false }), shelf()) === null);
{ const w = console.warn; console.warn = () => {}; check('a question that fails is a no', lightFormat(chip({ throws: true }), shelf()) === null); console.warn = w; }
check('no shelf to write on (private browsing): asked all the same', lightFormat(chip({}), { get() { throw new Error('no'); }, set() { throw new Error('no'); } })?.cut === false);

// ---- the first frames after a cut, and the world with either picture
const nothing = new Proxy({}, { get: () => () => null }), atmo = new Atmosphere({ sunElevationDeg: 1.4, sunAzimuthDeg: 20, mieScale: 1.6, msStrength: 1.5 }), W = new World(nothing, atmo, {}), cam = new THREE.PerspectiveCamera(52, 844 / 390, 1, 45000), dusk = { cov: W.weather.cov, top: W.weather.top, N: W.weather.N, data: W.weather.texture.image.data };
W.resize(1688, 780); W.setCost({ cloudScale: 3, cloudRays: 4, steps: 80, lightSteps: 5 }); cam.position.set(100, 900, 100);
let n = 0; const go = () => { cam.position.z -= 4; W.render(cam, 10 + ++n / 60, n); return W.cloudRT.width; };
const first = Array.from({ length: 20 }, go), wide = first.filter(w => w === W.accum[0].width).length; check('after a cut a ray for every point, then one for sixteen of the picture', wide === 14 && first[13] === 563 && first[14] === 422, first.join(' '));
const fine = W.fineRT; W.reset = true; go(); check('...at every cut, and nothing is made for it', W.cloudRT === fine);
check('how far off a cloud is takes two bytes where the chip can draw that', W.cloudRT.textures.length === 2);

// ---- a phone turned in the middle, the governor's steps, photo mode: whatever size the picture is made in next, it is of the same kind, and it is shaken only if it is the small one
{ const r = new Proxy({ drawn: 0 }, { get: (t, k) => (k === 'drawn' ? t.drawn : k === 'render' ? () => { t.drawn++; } : () => null), set: (t, k, v) => ((t[k] = v), true) }), V = new World(r, atmo, {}); const sizes = [[1688, 780], [780, 1688], [1350, 624], [1012, 468], [2532, 1170], [64, 64], [1688, 780]];
  const all = () => sizes.every(([w, h]) => { const old = V.hdr; let gone = !old; old?.addEventListener('dispose', () => { gone = true; }); V.resize(w, h); const t = V.hdr; return gone && t.width === w && t.height === h && t.depthBuffer && t.texture.type === (V.light?.type ?? THREE.HalfFloatType) && t.texture.format === (V.light?.format ?? THREE.RGBAFormat) && !t.texture.generateMipmaps; });
  check('eight bytes at every size, and the old picture let go of', all()); const n0 = r.drawn; V.finish(); check('...and nothing is shaken', r.drawn === n0);
  V.light = { ...SMALL_LIGHT, cut: false }; V.shake = shakePass(false); check('four bytes at every size too', all()); V.finish(); check('...and shaken once', r.drawn === n0 + 1); }

// ---- the mist on the aircraft
const noise = { data: W.noise.image.data, N: W.noise.image.width };
for (const [name, p] of Object.entries({ dusk: duskFrom(atmo), ...SKIES })) {
  W.setClouds(makeSkyClouds(p.cloud, dusk, noise), p.cloud); const M = W.weather.texture.image.data; W.field.uWind.value.set(0, 0, 0); let s = 7, in1 = 0, missed = 0, near = 0; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, low = 1400 + (W.cloudLift ?? 0);
  for (let i = 0; i < 30000; i++) { let x = rnd() * 65536, z = rnd() * 65536, y = low - 200 + rnd() * 4200; if (i % 3) { let k = 0; for (let q = 0; q < 60; q++) { k = Math.floor(rnd() * 262144); if (M[k * 4] > 30) break; } y = low + (0.02 + 1.05 * rnd()) * M[k * 4 + 1] / 255 * 5000; x = ((k & 511) + rnd()) * 128 + 0.295 * (y - low); z = ((k >> 9) + rnd()) * 128 + 0.123 * (y - low); }      // (two in three where the map has something)
    const yes = W.cloudNear(x, y, z, 30); if (yes) near++; if (W.cloudAt(x + 20 * (rnd() - 0.5), y + 20 * (rnd() - 0.5), z + 20 * (rnd() - 0.5)) > 0) { in1++; if (!yes) missed++; } }
  check(`${name}: never "no cloud near" where there is one`, missed === 0, `(${in1} of 30000 places in cloud, ${missed} missed; asked at ${(near / 300).toFixed(0)} % of them)`);
}
console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
