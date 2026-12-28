// What the aircraft mirror while one sky turns into another: a cube of reflections between the two skies' own, so paint and glass
// go over with the light instead of all at once. jet.js has made both (a costly thing, once a sky); this only blends them, one
// small square a frame, thirty for the whole cube, so half a second goes by from one full round to the next and nobody sees a step.
// Costs while it runs: one draw a frame of at most 256 x 256, and 4 MB; nothing at other times.
import * as THREE from 'three';
import { Pass } from './textures.js';

const FRAG = /* glsl */`
precision highp float;
precision highp samplerCube;
in vec2 vUv;
out vec4 fragColor;
uniform samplerCube uA, uB;
uniform float uK, uLod;
uniform int uFace;
void main() {
  // the middle of this very square of the cube, on the side it is drawn to: each point is read back exactly
  vec2 s = vUv * 2.0 - 1.0;
  vec3 d = uFace == 0 ? vec3(1.0, -s.y, -s.x) : uFace == 1 ? vec3(-1.0, -s.y, s.x) : uFace == 2 ? vec3(s.x, 1.0, s.y) : uFace == 3 ? vec3(s.x, -1.0, -s.y) : uFace == 4 ? vec3(s.x, -s.y, 1.0) : vec3(-s.x, -s.y, -1.0);
  fragColor = mix(textureLod(uA, d, uLod), textureLod(uB, d, uLod), uK);
}`;

export class EnvMelt {
  constructor(renderer) { this.renderer = renderer; this.rt = this.pass = null; this.n = 0; }
  _pass() { return this.pass ??= new Pass(FRAG, { uA: { value: null }, uB: { value: null }, uK: { value: 0 }, uLod: { value: 0 }, uFace: { value: 0 } }); }
  // Its shader ordered behind the title: it was built at the first turn of the weather, a stop in the middle of a mission. (SMOOTH, round 20)
  // (and drawn once, into sixteen points, when it is asked for again and has been built: what an iPhone makes at a first draw was still left for the turn of the weather. Round 29)
  ready() {
    if (this.drawn || !this.renderer?.compile) return; const first = !this.pass, p = this._pass(), r = this.renderer, was = r.getRenderTarget?.() ?? null; if (!first && r.info?.programs?.some(q => q.isReady && !q.isReady())) return;
    const t = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
    try { r.setRenderTarget(t); if (first) r.compile(p.scene, p.camera); else { this.drawn = true; p.render(r, t); } } catch (e) { console.warn('the melting sky ahead', e); } finally { r.setRenderTarget(was); t.dispose(); }
  }
  // `a` to `b`, both as PMREMGenerator makes them. False (and the caller swaps them as before) if they are of some other kind
  begin(a, b) {
    this.end();
    const size = a?.mipmaps?.[0]?.width, levels = a?.mipmaps?.length;
    if (!a?.isPMREMTexture || !b?.isPMREMTexture || !size || b.mipmaps.length !== levels || b.mipmaps[0].width !== size) return false;
    this._pass();
    const rt = this.rt = new THREE.WebGLCubeRenderTarget(size, { minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: false, type: THREE.HalfFloatType, colorSpace: THREE.LinearSRGBColorSpace, depthBuffer: false });
    for (let l = 0; l < levels; l++) rt.texture.mipmaps.push({ width: size >> l, height: size >> l });
    rt.texture.name = 'sky melt'; rt.texture.isPMREMTexture = true; rt.scissorTest = false;
    this.size = size; this.levels = levels; this.n = 0; this.pass.u.uA.value = a; this.pass.u.uB.value = b;
    return true;
  }
  // one square more, k of the way over. The picture to use, once there is a whole one (null before that)
  step(k) {
    const { rt, pass, renderer: r } = this; if (!rt) return null;
    const face = this.n % 6, lod = Math.floor(this.n / 6) % this.levels, w = this.size >> lod, was = r.getRenderTarget?.() ?? null;
    pass.u.uK.value = k; pass.u.uLod.value = lod; pass.u.uFace.value = face;
    rt.viewport.set(0, 0, w, w); r.setRenderTarget(rt, face, lod); r.render(pass.scene, pass.camera); r.setRenderTarget(was);
    this.n++;
    return this.n >= 6 * this.levels ? rt.texture : null;
  }
  end() { this.rt?.dispose(); this.rt = null; }
}
