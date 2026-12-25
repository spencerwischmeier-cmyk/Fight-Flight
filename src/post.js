// Glow around bright things, then the tone curve, vignette and grain that make the final picture.
import * as THREE from 'three';
import { Pass, FS_VERT } from './textures.js';
import { drawOver } from './world.js';
import { gradeFor } from './grade.js';
import { BLOOM_DOWN_FRAG, BLOOM_UP_FRAG, FINAL_FRAG } from './shaders.js';

// How thick the cloud round the camera is: one number for the whole picture, so it is looked up at the picture's corners and handed on, not looked up
// again at every point (one of the last pass's seven looks a point, and that pass is drawn over all of the screen)
const FINAL_VERT = FS_VERT.replace('out vec2 vUv;', 'out vec2 vUv;\nflat out float vInCloud;\nuniform sampler2D uProbe;').replace('void main() {', 'void main() { vInCloud = textureLod(uProbe, vec2(0.5), 0.0).g;');
const LAST = FINAL_FRAG.replace('uBloom, uProbe, uNoise', 'uBloom, uNoise').replace('out vec4 fragColor;', 'out vec4 fragColor;\nflat in float vInCloud;').replace('texture(uProbe, vec2(0.5)).g', 'vInCloud');

const LEVELS = 6;
// The glow is put together again only as far as a quarter of the screen's size, not half: side by side nobody can tell, and it
// saves the biggest of its eleven pictures (five reads for every fourth pixel of the screen, and the memory for it)
const FINEST = 1;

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
    this.up = new Pass(BLOOM_UP_FRAG, { uTex: { value: null }, uAdd: { value: null }, uTexel: { value: new THREE.Vector2() } });
    this.final = new Pass(LAST, {
      uHdr: { value: null }, uBloom: { value: null }, uProbe: { value: opts.probe ?? null }, uNoise: { value: opts.noise ?? null },
      uExposure: { value: 0.5 }, uTime: { value: 0 }, uTone: { value: 0 },                   // (uTone: no longer read; the test hook still knows it)
      uBloomStrength: { value: 0.075 }, uGrain: { value: 0.014 }, uStrain: { value: 0 },
      uCurve: { value: new THREE.Vector4() }, uShade: { value: new THREE.Vector3(1, 1, 1) }, uLight: { value: new THREE.Vector3(1, 1, 1) },
      uSat: { value: 1 }, uCorner: { value: 0.68 }, uSharp: { value: 0.3 },
      uRes: { value: new THREE.Vector2() }, uHeat: { value: new THREE.Vector4(0, 0, 1, 0) },
    }, { vertexShader: FINAL_VERT });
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
    u.uExposure.value = f.exposure ?? g.exposure; u.uBloomStrength.value = f.bloom ?? g.bloom; u.uGrain.value = f.grain ?? g.grain;
    u.uCurve.value.set(g.black, g.power, g.s[0], g.s[1]); u.uShade.value.fromArray(g.shade); u.uLight.value.fromArray(g.light);
    u.uSat.value = g.sat; u.uCorner.value = g.corner; u.uSharp.value = g.sharp;
    this.down.u.uFrom.value.fromArray(g.from);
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
    this.final.u.uRes.value.set(w, h);
    this.w = w; this.h = h;
  }

  render(hdr, time) {
    const r = this.renderer, d = this.down, u = this.up;
    let src = hdr, sw = this.w, sh = this.h;
    for (let i = 0; i < LEVELS; i++) {
      d.u.uTex.value = src.texture; d.u.uTexel.value.set(1 / sw, 1 / sh); d.u.uFirst.value = i === 0 ? 1 : 0;
      drawOver(d, r, this.downRT[i]);
      src = this.downRT[i]; sw = src.width; sh = src.height;
    }
    let low = this.downRT[LEVELS - 1];
    for (let i = LEVELS - 2; i >= FINEST; i--) {
      u.u.uTex.value = low.texture; u.u.uTexel.value.set(1 / low.width, 1 / low.height);
      u.u.uAdd.value = this.downRT[i].texture;
      drawOver(u, r, this.upRT[i]);
      low = this.upRT[i];
    }
    const f = this.final.u;
    f.uHdr.value = hdr.texture; f.uBloom.value = this.upRT[FINEST].texture; f.uTime.value = time;
    this.final.render(r, null);
  }
}
