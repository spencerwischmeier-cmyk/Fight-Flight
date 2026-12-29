// Glow around bright things, then the tone curve, vignette and grain that make the final picture.
import * as THREE from 'three';
import { Pass } from './textures.js';
import { drawOver } from './world.js';
import { gradeFor } from './grade.js';
import { cutTable, ToneTable } from './tone-table.js';
import { BLOOM_DOWN_FRAG, BLOOM_UP_FRAG, BLOOM_UP_VERT, FINAL_FRAG, FINAL_VERT } from './shaders.js';

const LEVELS = 6;
// The glow is put together again only as far as a quarter of the screen's size, not half: side by side nobody can tell, and it
// saves the biggest of its eleven pictures (five reads for every fourth pixel of the screen, and the memory for it)
const FINEST = 1;
const GLARE = 7.5, at = new THREE.Vector3();

// The glow is blurred and laid on thinly, so it can be kept in half the memory (red, green and blue in four bytes a
// pixel, no alpha) wherever the chip can draw into such a picture: half as much to write and to read back, eleven
// times a frame. Tried once, on a tiny one.
function smallFormat(renderer) {
  const usual = { type: THREE.HalfFloatType, format: THREE.RGBAFormat }, small = { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat };
  if (!small.type || !renderer.extensions?.has('EXT_color_buffer_float')) return usual;
  const rt = new THREE.WebGLRenderTarget(4, 4, { ...small, depthBuffer: false });
  let ok = false;
  try { renderer.setRenderTarget(rt); const gl = renderer.getContext(); ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; } catch (e) { /* the usual one, then */ }
  renderer.setRenderTarget(null); rt.dispose();
  return ok ? small : usual;
}

export class Post {
  constructor(renderer, opts = {}) {
    this.renderer = renderer;
    this.down = new Pass(BLOOM_DOWN_FRAG, { uTex: { value: null }, uTexel: { value: new THREE.Vector2() }, uFirst: { value: 0 }, uFrom: { value: new THREE.Vector2(0.9, 2.6) } });
    const cut = opts.table === false ? null : cutTable(FINAL_FRAG);      // (the tone curve and the grade from a table: src/tone-table.js)
    this.final = new Pass(cut?.frag ?? FINAL_FRAG, {
      uHdr: { value: null }, uBloom: { value: null }, uProbe: { value: opts.probe ?? null }, uNoise: { value: opts.noise ?? null },
      uExposure: { value: 0.5 }, uTime: { value: 0 }, uTone: { value: 0 },                   // (uTone: no longer read; the test hook still knows it)
      uBloomStrength: { value: 0.075 }, uGrain: { value: 0.014 }, uStrain: { value: 0 },
      uCurve: { value: new THREE.Vector4() }, uShade: { value: new THREE.Vector3(1, 1, 1) }, uLight: { value: new THREE.Vector3(1, 1, 1) },
      uSat: { value: 1 }, uDull: { value: new THREE.Vector2(0, 0) }, uCorner: { value: 0.68 }, uSharp: { value: 0.3 },
      uRes: { value: new THREE.Vector2() }, uHeat: { value: new THREE.Vector4(0, 0, 1, 0) }, uHeatWay: { value: new THREE.Vector3(0, 1, 1) }, uRing: { value: new THREE.Vector4(0, 0, 0, 0) }, uRingAs: { value: new THREE.Vector2(1, 1) },
      uSun: { value: new THREE.Vector4(0, 0, 0.01, 0) }, uSunGlare: { value: new THREE.Vector4() },      // (the sun in the picture: Post.sunAt)
    }, { vertexShader: FINAL_VERT });
    const { uHdr, uRes, uSun, uSunGlare } = this.final.u;      // (the glow's last picture has the sun's wide veil in it, and asks for the sun as the last pass does)
    this.up = new Pass(BLOOM_UP_FRAG, { uTex: { value: null }, uAdd: { value: null }, uTexel: { value: new THREE.Vector2() }, uVeilK: { value: 0 }, uHdr, uRes, uSun, uSunGlare }, { vertexShader: BLOOM_UP_VERT });
    this.table = cut ? new ToneTable(cut, this.final.u) : null;
    this.downRT = []; this.upRT = [];
    this.format = smallFormat(renderer);
    // numbers from the page's address (?exp= ?bloom= ?grain=) win over the sky's own; main.js always passes its defaults
    this.fixed = { exposure: opts.exposure !== 0.5 ? opts.exposure : null, bloom: opts.bloom !== 0.075 ? opts.bloom : null, grain: opts.grain !== 0.028 ? opts.grain : null };
    this.look('dusk');
  }

  // The grade (src/grade.js) for a sky, or 'studio', from outside or from the pilot's seat. Jet.render says it every frame;
  // nothing is done unless it has changed.
  look(name, seat = false) {
    const g = typeof name === 'object' ? name : gradeFor(name, seat);      // (or a grade itself, between two skies': sky-grade.js)
    if (g === this.grade) return;
    this.grade = g;
    const u = this.final.u, f = this.fixed;
    this.iris = this.open = u.uExposure.value = f.exposure ?? g.exposure; u.uBloomStrength.value = f.bloom ?? g.bloom; u.uGrain.value = f.grain ?? g.grain;
    u.uCurve.value.set(g.black, g.power, g.s[0], g.s[1]); u.uShade.value.fromArray(g.shade); u.uLight.value.fromArray(g.light);
    u.uSat.value = g.sat; u.uDull.value.set(g.dull, g.foot); u.uCorner.value = g.corner; u.uSharp.value = g.sharp;
    this.down.u.uFrom.value.fromArray(g.from);
  }

  // Where the sun stands in the picture, for the glare in the lens (Jet.render says it every frame): `dir` toward it, `e` its light
  // here, `disc` how bright its disc is drawn (src/sky.js; under 100 it is the moon or no sun: no glare).
  sunAt(camera, dir, e, disc, moment) {
    const u = this.final.u, g = u.uSunGlare.value, sun = THREE.MathUtils.clamp((disc - 100) / 100, 0, 1), v = at.copy(dir).transformDirection(camera.matrixWorldInverse); g.set(0, 0, 0, 0);
    const iris = this.open * (this.dim ?? 1) * (1 - (this.grade.facing ?? 0) * sun * THREE.MathUtils.smoothstep(-v.z, 0.45, 0.95)) * (1 - (this.eye ?? 0) * (0.12 + 0.62 * sun * THREE.MathUtils.smoothstep(-v.z, 0.7, 0.985)));          // (eye, 0 to 1: he looks through a gun's own eye, stopped down toward the sun: src/traits/ms87.js)
    if (iris !== this.iris) this.iris = u.uExposure.value = iris;
    if (moment?.heat > 0) {      // (SKY, round 27: inside a ball of fire, src/moment.js)
const h = moment.heat * 30 / Math.max(this.iris, 0.2); u.uSun.value.set(0.5, 0.45, 0.01, -1); g.set(h, h * 0.36, h * 0.06, 1e-4); return;
    }
    if (sun === 0 || v.z > -0.1 || this.eye > 0.5) return;
    const P = camera.projectionMatrix.elements, x = 0.5 - 0.5 * P[0] * v.x / v.z, y = 0.5 - 0.5 * P[5] * v.y / v.z;
    if (x < 0 || x > 1 || y < 0 || y > 1) return;
    u.uSun.value.set(x, y, 0.0042 * 0.5 * P[5] / -v.z, 0.22 + 0.78 * THREE.MathUtils.smoothstep(e[2] / Math.max(e[0], 1e-3), 0.15, 0.6));      // (a red sun is a sun behind haze: hardly a star)
    const l = 0.2126 * e[0] + 0.7152 * e[1] + 0.0722 * e[2], white = 0.35 * l, k = sun * GLARE * 0.65 / Math.max(l, 1) * Math.min(1, l / 4);      // (as strong at noon as at dusk, and a third of the way to white)
    g.set((e[0] + white) * k, (e[1] + white) * k, (e[2] + white) * k, l * disc * 0.5);
  }

  resize(w, h) {
    for (const rt of [...this.downRT, ...this.upRT]) rt?.dispose();
    this.downRT = []; this.upRT = [];
    let tw = w, th = h;
    for (let i = 0; i < LEVELS; i++) {
      tw = Math.max(2, Math.round(tw / 2)); th = Math.max(2, Math.round(th / 2));
      if (i < FINEST) this.upRT.push(null);
      for (const list of i < LEVELS - 1 && i >= FINEST ? [this.downRT, this.upRT] : [this.downRT]) {      // (the smallest is only ever blurred up from)
        const rt = new THREE.WebGLRenderTarget(tw, th, { ...this.format, depthBuffer: false });
        rt.texture.minFilter = rt.texture.magFilter = THREE.LinearFilter;
        rt.texture.generateMipmaps = false;
        list.push(rt);
      }
    }
    this.final.u.uRes.value.set(w, h); this.glowed = false;
    this.w = w; this.h = h;
  }

  // from: 1 leaves the glow's first and dearest picture out, half the screen's size each way, and goes to a quarter at once (the briefing table: its five looks lie over all sixteen points); hold: the last picture's glow does for this one too
  render(hdr, time, from = 0, hold = false) {
    const r = this.renderer, d = this.down, u = this.up, f = this.final.u; f.uHdr.value = hdr.texture;
    if (!(hold && this.glowed)) { this.glowed = true;
    let src = hdr, sw = this.w, sh = this.h;
    for (let i = from; i < LEVELS; i++) {
      d.u.uTex.value = src.texture; d.u.uTexel.value.set(1 / sw, 1 / sh); d.u.uFirst.value = i === from ? 1 : 0;
      drawOver(d, r, this.downRT[i]);
      src = this.downRT[i]; sw = src.width; sh = src.height;
    }
    let low = this.downRT[LEVELS - 1];
    for (let i = LEVELS - 2; i >= FINEST; i--) {
      u.u.uTex.value = low.texture; u.u.uTexel.value.set(1 / low.width, 1 / low.height);
      u.u.uAdd.value = this.downRT[i].texture; u.u.uVeilK.value = i === FINEST ? 1 / Math.max(f.uBloomStrength.value, 1e-3) : 0;
      drawOver(u, r, this.upRT[i]);
      low = this.upRT[i];
    }
    f.uBloom.value = this.upRT[FINEST].texture; }
    f.uTime.value = time;
    this.table?.fresh(r);
    this.final.render(r, null);
  }
}
