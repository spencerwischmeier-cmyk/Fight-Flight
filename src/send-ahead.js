// The pictures sent to the graphics chip ahead of time, a few milliseconds' worth a frame.
//
// three.js sends a picture the first time something wearing it is drawn. All that had come by then went in the warm-up's one frame, and what came later (the photographs of the ground, a deck,
// a sheet painted since) waited until its thing was first in view, in the middle of a flight. Now they are looked for in the scene, hidden things too, and sent behind the title: `step()` once a
// frame says whether there is more to come. Looking through the scene is a millisecond, so it is done once in LOOK frames.
const LOOK = 45, IN_FLIGHT = 300;
export class SendAhead {
  constructor(renderer, scene) { this.renderer = renderer; this.scene = scene; this.list = []; this.wait = 0; this.sent = 0; this.longest = 0; }
  late(t) {
    if (!t?.isTexture || t.isRenderTargetTexture || t.isDepthTexture || t.isVideoTexture || !(t.version > 0)) return false;
    const im = Array.isArray(t.image) ? t.image[0] : t.image; if (!im || im.complete === false || !((im.width ?? im.videoWidth) > 0)) return false;
    return this.renderer.properties.get(t).__version !== t.version;
  }
  look() {
    const seen = new Set(), add = t => { if (t?.isTexture && !seen.has(t)) { seen.add(t); if (this.late(t)) this.list.push(t); } };
    this.scene.traverse(o => {
      if (!o.material) return;
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        if (seen.has(m)) continue; seen.add(m);
        for (const k in m) { const v = m[k]; if (v?.isTexture) add(v); }
        const U = m.uniforms ?? this.renderer.properties.get(m).uniforms;      // (what onBeforeCompile gave a three.js material is kept there)
        if (U) for (const k in U) { const v = U[k]?.value; if (v?.isTexture) add(v); else if (Array.isArray(v) && v[0]?.isTexture) v.forEach(add); }
      }
    });
  }
  // `flying`: one picture a frame at the most, and looked for seldom
  step(flying = false) {
    if (!this.list.length) { if (--this.wait > 0) return false; this.wait = flying ? IN_FLIGHT : LOOK; this.look(); if (flying) return this.list.length > 0; }
    const t0 = performance.now();
    while (this.list.length) {
      const t = this.list.shift(); if (!this.late(t)) continue;
      const t1 = performance.now(); try { this.renderer.initTexture(t); this.sent++; } catch (e) { console.warn('picture ahead', e); }
      const now = performance.now(); if (now - t1 > this.longest) this.longest = now - t1;
      if (flying || now - t0 > 3) break;
    }
    return this.list.length > 0;
  }
}
