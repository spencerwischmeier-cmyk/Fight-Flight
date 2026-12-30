// What WORKS' things in the Charterlands are made of: the paint of Halcyon's things (city-works-look.js: stone 33, containers 34, painted steel 35, walls with rooms 36, what shines 37) and what a country of brick, rail and soot needs more:
//   41 a factory's wall, a photograph (art/charter-works.webp, 40 m by 32: five bays, four floors); metres along and up it in the photograph's own measure, so that a floor ends where a wall ends; its colour is laid over the photograph (1: as it is); its panes glow as long as the shift is in there (uShift)
//   42 brick of a chimney, a pier, a gatehouse: metres round and up; its number: how high it is, for the soot that hangs from its top (0: none)
//   43 tracks side by side: metres along, metres from their middle; its number: how many (5.6 m from one to the next). Its colour is the way they run (x, z), then how worn bright the rails are: they shine toward the sun
//   44 the shell of a cooling tower: metres round and up; its number: how high
//   45 a roof of glass in iron bars (the steep sides of a saw-toothed roof): metres along and up it, light behind it
//   46 boards of a barn, tarred or silver grey, with light between them: metres along and up; its number 1: a roof of tiles with moss
// `kitOf(kit)`: the land's kit as Halcyon's shapes want it, with this paint; one for the whole country.
import { cityLook } from './city-works-look.js';
import { CityLight } from '../city-light.js';
import { Fine } from './city-fine.js';
import { Fires } from '../delta-fires.js';
import { WIND } from '../wind.js';
const KINDS = /* glsl */`
  } else if (hk == 41.0) {
    vec4 ph1 = texture2D(uWorks, vec2(hp.x / 40.0 + floor(hs * 5.0) * 0.2, 1.0 - hp.y / 32.0)); float ga1 = smoothstep(0.35, 0.85, ph1.a), soft = textureLod(uNoise, hp / vec2(97.0, 61.0) + hs * 7.0, log2(hpx * 4.2)).r, run = textureLod(uNoise, vec2(hp.x / 9.0 + hs * 13.0, hp.y / 90.0), log2(hw.x * 28.0)).g; vec2 id1 = floor(hp / 8.0);
    float one = TH(id1 + hs * 91.0), two = TH(id1 * 1.7 + hs * 31.0 + 3.1), far1 = smoothstep(3.0, 9.0, hpx); alb = ph1.rgb * vTint.rgb * (0.72 + 0.42 * soft) * mix(1.0, 0.66, smoothstep(0.50, 0.70, run) * (1.0 - ga1)); alb *= 0.80 + 0.20 * smoothstep(0.0, 5.0, hp.y); alb = mix(alb, alb * vec3(0.55, 0.60, 0.66), ga1 * 0.55); gloss = 0.55 * ga1; glow = 0.0;
    float on1 = mix(step(one, 0.62), 0.62, far1), up1 = fract(hp.y / 8.0); lineOwn = mix(vec3(1.0, 0.52, 0.20), vec3(1.0, 0.70, 0.40), two) * ga1 * on1 * (0.35 + 0.75 * two) * (0.35 + 0.9 * up1) * (0.25 + 1.1 * ph1.g) * uShift * (0.012 + 0.62 * smoothstep(0.2, 4.0, uLamps));
  } else if (hk == 42.0) {
    float soft = textureLod(uNoise, hp / vec2(31.0, 47.0) + hs * 7.0, log2(hpx * 8.0)).r, run = textureLod(uNoise, vec2(hp.x / 4.3 + hs * 13.0, hp.y / 83.0), log2(hw.x * 60.0)).r, grit = textureLod(uNoise, hp / 4.1 + hs * 5.0, log2(hpx * 62.0)).g, H1 = 0.36, row = floor(hp.y / H1), len = 0.95, id = floor(hp.x / len + 0.5 * mod(row, 2.0)), k = 1.0 - smoothstep(0.10, 0.50, hpx);
    alb = vTint.rgb * (0.62 + 0.76 * soft) * (0.76 + 0.48 * grit) * mix(1.0, 0.78 + 0.44 * TH(vec2(id, row) + hs), k); vec2 e = vec2(0.5 - abs(fract(hp.x / len + 0.5 * mod(row, 2.0)) - 0.5), 0.5 - abs(fract(hp.y / H1) - 0.5)) * vec2(len, H1); alb = mix(alb, vec3(0.17, 0.155, 0.14), 0.45 * k * clamp((0.028 - min(e.x, e.y)) / hpx + 0.5, 0.0, 1.0));
    float hoop = clamp((0.16 - abs(mod(hp.y, 14.0) - 7.0)) / hw.y + 0.5, 0.0, 1.0) * min(1.0, 0.32 / hw.y) * step(1.0, hz); alb = mix(alb, vec3(0.055, 0.050, 0.047), 0.8 * hoop); alb *= mix(1.0, 0.24, hz < 1.0 ? 0.0 : smoothstep(hz - 34.0, hz + 1.0, hp.y + 16.0 * (run - 0.5)) * 0.9); alb *= mix(1.0, 0.60, smoothstep(0.50, 0.72, run)); glow = 0.0; gloss = 0.03;
  } else if (hk == 43.0) {
    vec2 way = normalize(vTint.rg + vec2(1e-5, 0.0)); float n4 = max(hz, 1.0), g4 = 5.6, id4 = clamp(floor(hp.y / g4 + 0.5 * n4), 0.0, n4 - 1.0), c4 = hp.y - (id4 + 0.5 - 0.5 * n4) * g4, t4 = abs(c4), n1 = textureLod(uNoise, hp / vec2(71.0, 23.0), log2(hpx * 9.0)).r, n2 = textureLod(uNoise, hp / 3.3, log2(hpx * 78.0)).g, own4 = TH(vec2(id4, 7.0 + hs));
    alb = mix(vec3(0.128, 0.118, 0.108), vec3(0.088, 0.070, 0.056), smoothstep(1.9, 0.7, t4) * 0.75) * (0.55 + 0.9 * mix(0.5, n2, 1.0 - smoothstep(0.3, 1.4, hpx))) * (0.74 + 0.52 * n1); float sl = mix(clamp((0.15 - abs(fract(hp.x / 0.70) - 0.5) * 0.70) / hw.x + 0.5, 0.0, 1.0), 0.43, smoothstep(0.18, 0.65, hw.x)) * clamp((1.36 - t4) / hw.y + 0.5, 0.0, 1.0); alb = mix(alb, vec3(0.092, 0.074, 0.060) * (0.7 + 0.6 * n2), 0.78 * sl);
    float bright = vTint.b * (n4 > 2.5 ? 0.25 + 0.75 * step(0.42, own4) : 1.0), r4 = clamp((0.045 - abs(t4 - 0.76)) / hw.y + 0.5, 0.0, 1.0) * min(1.0, 0.14 / hw.y); alb = mix(alb, mix(vec3(0.13, 0.065, 0.040), vec3(0.42, 0.40, 0.385), bright), r4); alb = mix(alb, vec3(0.085, 0.084, 0.040) * (0.7 + 0.6 * n2), n4 > 2.5 ? 0.55 * smoothstep(0.55, 0.72, n1) * (1.0 - bright) * (1.0 - r4) : smoothstep(0.5 * n4 * g4 - 0.2, 0.5 * n4 * g4 + 1.2, abs(hp.y)) * 0.4);
    vec3 h4 = normalize(uSunDir - normalize(vWorld - cameraPosition)); float a4 = dot(h4, vec3(way.x, 0.0, way.y)), up4 = max(h4.y, 0.0); lineOwn = r4 * bright * vShade.x * exp(-a4 * a4 * 420.0) * pow(up4, 3.0) * skyLut(normalize(vec3(uSunDir.x, max(uSunDir.y, 0.05), uSunDir.z))) * 2.6; gloss = 0.5 * r4 * bright; glow = 0.0;
  } else if (hk == 44.0) {
    float soft = textureLod(uNoise, hp / vec2(57.0, 83.0) + hs * 7.0, log2(hpx * 4.5)).r, run = textureLod(uNoise, vec2(hp.x / 6.3 + hs * 13.0, hp.y / 150.0), log2(hw.x * 40.0)).r, thin = textureLod(uNoise, vec2(hp.x / 1.9 + hs * 3.0, hp.y / 60.0), log2(hw.x * 130.0)).g; alb = vTint.rgb * (0.74 + 0.42 * soft) * (0.82 + 0.36 * thin); alb = mix(alb, alb * vec3(0.42, 0.41, 0.40), 0.85 * smoothstep(0.48, 0.70, run) * smoothstep(-0.1, 0.9, hp.y / max(hz, 1.0)));
    float rib = abs(fract(hp.x / 3.2) - 0.5) * 3.2; alb *= 1.0 - 0.16 * clamp((0.22 - rib) / hw.x + 0.5, 0.0, 1.0) * min(1.0, 0.44 / hw.x); float ring = abs(fract(hp.y / 9.0) - 0.5) * 9.0; alb *= 1.0 - 0.10 * clamp((0.10 - ring) / hw.y + 0.5, 0.0, 1.0) * min(1.0, 0.2 / hw.y); alb = mix(alb, vec3(0.070, 0.082, 0.050), 0.6 * smoothstep(16.0, 2.0, hp.y + 12.0 * (soft - 0.5))); glow = 0.0; gloss = 0.03;
  } else if (hk == 45.0) {
    // (dark, dirty glass in even panes; whole bays of it have light behind them, a few panes are patched with tin; from afar nothing but its mean)
    vec2 P5 = vec2(1.3, 2.0), q5 = abs(fract(hp / P5) - 0.5) * P5; float far1 = smoothstep(0.22, 0.75, hpx), bar5 = max(clamp((q5.x - 0.58) / hw.x + 0.5, 0.0, 1.0) * min(1.0, 0.14 / hw.x), clamp((q5.y - 0.93) / hw.y + 0.5, 0.0, 1.0) * min(1.0, 0.14 / hw.y)), one = TH(floor(hp / P5) + hs * 77.0), n1 = textureLod(uNoise, hp / vec2(61.0, 23.0) + hs, log2(hpx * 11.0)).r, n2 = textureLod(uNoise, vec2(hp.x / 5.0, hp.y / 31.0) + hs * 3.0, log2(hw.x * 51.0)).g, patch5 = step(0.955, one) * (1.0 - far1);
    alb = vec3(0.036, 0.042, 0.045) * (0.70 + 0.55 * n1) * (0.80 + 0.40 * n2); alb = mix(alb, vec3(0.105, 0.098, 0.090) * (0.7 + 0.6 * n2), patch5); alb = mix(alb, vec3(0.030, 0.027, 0.025), bar5 * 0.85); gloss = 0.62 * (1.0 - bar5) * (1.0 - patch5); glow = 0.0; float bay5 = floor(hp.x / 26.0), lit5 = mix(0.10, 1.0, smoothstep(0.42, 0.62, TH(vec2(bay5, hs * 51.0)))) * (0.55 + 0.9 * n1) * mix(0.88 + 0.24 * one, 1.0, far1);
    lineOwn = vec3(1.0, 0.62, 0.30) * (1.0 - 0.8 * bar5) * (1.0 - patch5) * lit5 * smoothstep(0.0, 3.0, hp.y + 1.5) * uShift * (0.008 + 0.30 * smoothstep(0.2, 4.0, uLamps));
  } else if (hk == 46.0) {
    float w6 = hz > 0.5 ? 0.32 : 0.24, id6 = floor(hp.x / w6 + (hz > 0.5 ? 0.5 * mod(floor(hp.y / 0.42), 2.0) : 0.0)), row6 = hz > 0.5 ? floor(hp.y / 0.42) : 0.0, k = 1.0 - smoothstep(0.10, 0.34, hpx), one = TH(vec2(id6, row6) + hs * 57.0), n1 = textureLod(uNoise, hp / vec2(13.0, 21.0) + hs * 7.0, log2(hpx * 18.0)).r, n2 = textureLod(uNoise, vec2(hp.x / 0.9, hp.y / 9.0) + hs, log2(hpx * 200.0)).g; alb = vTint.rgb * (0.62 + 0.70 * n1) * (0.80 + 0.40 * n2) * mix(1.0, 0.66 + 0.68 * one, k);
    float gap6 = abs(fract(hp.x / w6 + (hz > 0.5 ? 0.5 * mod(floor(hp.y / 0.42), 2.0) : 0.0)) - 0.5) * w6; alb *= 1.0 - 0.6 * k * clamp((gap6 - w6 * 0.46) / hw.x + 0.5, 0.0, 1.0); if (hz > 0.5) alb = mix(alb, vec3(0.075, 0.088, 0.034), 0.6 * smoothstep(0.54, 0.72, n1)); else alb = mix(alb, vec3(0.055, 0.050, 0.040), 0.5 * smoothstep(2.0, 0.1, hp.y)); glow = 0.0; gloss = 0.03;
`;
const HERE = /\n\s*\}\s*else if\s*\(hk == 35\.0\)\s*\{/;
let worksTex = null;
/** Halcyon's paint with ours in it. `patch(look)`: more of a mesh's own */
export function worksLook(W, patch = null) {
  return cityLook(W, look => {
    const f = look.fragmentShader; if (!HERE.test(f)) console.warn('The works have no paint: Halcyon\'s shader has changed.');
    look.fragmentShader = f.replace(HERE, m => KINDS.replace(/\n$/, '') + m).replace('void main() {', 'uniform sampler2D uWorks; uniform float uShift;\nvoid main() {');
    look.uniforms = { ...look.uniforms, ...W.worksNow }; patch?.(look);
  });
}
// the photograph; until it is there a plain brown
function* photograph(W) {
  const T = W.THREE, make = (img, n) => { const t = n ? new T.DataTexture(new Uint8Array([118, 82, 66, 60]), 1, 1, T.RGBAFormat) : new T.Texture(img); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.flipY = false; if (!n) { t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = 4; } t.needsUpdate = true; return t; }, U = W.worksNow.uWorks; U.value = make(null, 1);
  let gone = false; W.later(() => { gone = true; U.value?.dispose(); worksTex = null; }); if (typeof Image === 'undefined') return; const im = new Image(); im.src = 'art/charter-works.webp';
  const come = im.decode().then(() => (globalThis.createImageBitmap ? createImageBitmap(im, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }) : im)).then(b => { if (gone) { b.close?.(); return; } const t = make(b), was = U.value; W.lend.renderer.initTexture?.(t); U.value = t; was.dispose(); worksTex = t; t.onUpdate = () => { t.onUpdate = null; b.close?.(); }; }).catch(e => console.warn('the brick of the works', e)); yield Promise.race([come, new Promise(r => setTimeout(r, 6000))]);
}
/** the kit WORKS builds with: all of the land's, and Halcyon's paint, ropes and lamps, and smoke. Everything of it is given back with the land's own */
export function* kitOf(kit) {
  if (kit.works) return kit.works; const W = kit.works = Object.create(kit), L = new CityLight(); W.scenery = Object.create(kit.scenery); W.scenery.city = { lights: L }; W.worksNow = { uWorks: { value: null }, uShift: { value: 1 } }; if (kit.land.u) { yield* photograph(W); W.cityMat = kit.use(new kit.THREE.ShaderMaterial(worksLook(W))); }
  W.fine = new Fine(W); W.fires = kit.scenery.fires ??= new Fires(kit); W.wind = WIND; if (kit.land.u) { kit.each((camera, time, dt) => { L.update(dt); W.fires.update(camera, time, dt); }); kit.later(() => { L.reset(); kit.works = null; }); } return W;
}
