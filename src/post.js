// Glow around bright things, then the tone curve, vignette and grain that make the final picture.
import * as THREE from 'three';
import { Pass } from './textures.js';
import { drawOver } from './world.js';
import { BLOOM_DOWN_FRAG, BLOOM_UP_FRAG, FINAL_FRAG } from './shaders.js';

const LEVELS = 6;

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
    this.down = new Pass(BLOOM_DOWN_FRAG, { uTex: { value: null }, uTexel: { value: new THREE.Vector2() }, uFirst: { value: 0 } });
    this.up = new Pass(BLOOM_UP_FRAG, { uTex: { value: null }, uAdd: { value: null }, uTexel: { value: new THREE.Vector2() } });
    this.final = new Pass(FINAL_FRAG, {
      uHdr: { value: null }, uBloom: { value: null }, uProbe: { value: opts.probe ?? null }, uNoise: { value: opts.noise ?? null },
      uExposure: { value: opts.exposure ?? 0.5 }, uTime: { value: 0 }, uTone: { value: opts.tone ?? 0 },
      uBloomStrength: { value: opts.bloom ?? 0.075 }, uGrain: { value: opts.grain ?? 0.028 }, uStrain: { value: 0 },
      uRes: { value: new THREE.Vector2() }, uHeat: { value: new THREE.Vector4(0, 0, 1, 0) },
    });
    this.downRT = []; this.upRT = [];
    this.format = smallFormat(renderer);
  }

  resize(w, h) {
    for (const rt of [...this.downRT, ...this.upRT]) rt.dispose();
    this.downRT = []; this.upRT = [];
    let tw = w, th = h;
    for (let i = 0; i < LEVELS; i++) {
      tw = Math.max(2, Math.round(tw / 2)); th = Math.max(2, Math.round(th / 2));
      for (const list of i < LEVELS - 1 ? [this.downRT, this.upRT] : [this.downRT]) {      // (the smallest is only ever blurred up from)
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
    for (let i = LEVELS - 2; i >= 0; i--) {
      u.u.uTex.value = low.texture; u.u.uTexel.value.set(1 / low.width, 1 / low.height);
      u.u.uAdd.value = this.downRT[i].texture;
      drawOver(u, r, this.upRT[i]);
      low = this.upRT[i];
    }
    const f = this.final.u;
    f.uHdr.value = hdr.texture; f.uBloom.value = this.upRT[0].texture; f.uTime.value = time;
    this.final.render(r, null);
  }
}
