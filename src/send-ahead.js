// The pictures sent to the graphics chip ahead of time, a few milliseconds' worth a frame.
//
// three.js sends a picture the first time something wearing it is drawn. All that had come by then went in the warm-up's one frame, and what came later (the photographs of the ground, a deck,
// a sheet painted since) waited until its thing was first in view, in the middle of a flight. Now they are looked for in the scene, hidden things too, and sent behind the title: `step()` once a
// frame says whether there is more to come. Looking through the scene is a millisecond, so it is done once in LOOK frames.
//
// The numbers of the shapes go the same way (round 29). What the scene held at the title has been drawn once (warm-bits.js), but what comes later under something hidden (the pieces an aircraft breaks up into, a kind of
// enemy, a village built on the way there) was sent whole in the frame it was first seen in: 600 KB as the first wreck came apart. A list of numbers is sent by hanging it on a shape of nothing, whose
// material is out of sight: three.js then sends it and draws nothing. (Not the lists of triangles: one of those may never have been anything else.)
import * as THREE from 'three';
import { isGone } from './spent.js';
const LOOK = 45, IN_FLIGHT = 300, SMALL = 8192, AT_ONCE = 150000;
export class SendAhead {
  constructor(renderer, scene) {
    this.shapes = []; this.dead = []; this.users = new WeakMap(); this.bye = e => this._gone(e.target); this.known = new WeakSet(); this.warm = false; this.shapesSent = 0; this.carrier = null; this.renderer = renderer; this.scene = scene; this.list = []; this.wait = 0; this.sent = 0; this.longest = 0; }
  late(t) {
    if (!t?.isTexture || t.isRenderTargetTexture || t.isDepthTexture || t.isVideoTexture || !(t.version > 0)) return false;
    const im = Array.isArray(t.image) ? t.image[0] : t.image; if (!im || im.complete === false || !((im.width ?? im.videoWidth) > 0)) return false;
    if ((t.isDataTexture || t.isData3DTexture || t.isDataArrayTexture) && im.data == null) return false;      // (made of numbers, and they are not there (not yet, or let go of: src/spent.js): the chip refuses a picture with nothing in it)
    return this.renderer.properties.get(t).__version !== t.version;
  }
  // (`some`: so many things of the scene a call, in flight: all of it at once was a millisecond or two of one frame, every five seconds)
  look(some = 1e9) {
    if (!this.things) { this.things = []; this.i = 0; this.seen = new Set(); this.scene.traverse(o => { if (o.material) this.things.push(o); }); }
    const seen = this.seen, add = t => { if (t?.isTexture && !seen.has(t)) { seen.add(t); if (this.late(t)) this.list.push(t); } };
    for (; some > 0 && this.i < this.things.length; some--) {
      const o = this.things[this.i++];
      if (o.geometry && !this.users.has(o.geometry)) this._meet(o.geometry); if (o.geometry) for (const k in o.geometry.attributes) { const a = o.geometry.attributes[k], b = a.data ?? a; if (this.known.has(b)) continue; this.known.add(b); if (this.warm && !isGone(b) && b.array?.byteLength > SMALL) this.shapes.push(a); }      // (before the warm-up they are only noted: that draws them all)
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        if (seen.has(m)) continue; seen.add(m);
        for (const k in m) { const v = m[k]; if (v?.isTexture) add(v); }
        const U = m.uniforms ?? this.renderer.properties.get(m).uniforms;      // (what onBeforeCompile gave a three.js material is kept there)
        if (U) for (const k in U) { const v = U[k]?.value; if (v?.isTexture) add(v); else if (Array.isArray(v) && v[0]?.isTexture) v.forEach(add); }
      }
    }
    if (this.i >= this.things.length) { this.things = this.seen = null; return false; } return true;
  }
  // What was sent this way and never drawn, three.js does not take back when its shape is disposed of (it begins to listen for that at the first drawing): an aircraft looked at in the hangar and let go left some 1.5 MB on the
  // chip until the browser tidied up. So the shapes met here are listened to, and what such a one leaves goes with the carrier's own shape, which three.js does know. (`users`: how many shapes a list is in: the deck's fittings
  // and its aircraft are two over the same corners. What the script has let go of, src/spent.js, stays: it could not be sent again)
  _meet(g) { this.users.set(g, 1); g.addEventListener('dispose', this.bye); for (const k in g.attributes) { const b = g.attributes[k].data ?? g.attributes[k]; this.users.set(b, (this.users.get(b) ?? 0) + 1); } }
  _gone(g) {
    g.removeEventListener('dispose', this.bye); this.users.delete(g);
    for (const k in g.attributes) { const a = g.attributes[k], b = a.data ?? a, n = (this.users.get(b) ?? 1) - 1; this.users.set(b, n); if (n <= 0 && !isGone(b)) { this.known.delete(b); this.dead.push(a); } }
  }
  _bury() {
    const dead = this.dead.splice(0).filter(a => !(this.users.get(a.data ?? a) > 0)), left = this.shapes.filter(a => !dead.includes(a)); this.shapes = left; if (!dead.length) return;
    this.send(0); const g = this.carrier.g; dead.forEach((a, i) => g.setAttribute('a' + i, a)); g.dispose(); dead.forEach((_, i) => g.deleteAttribute('a' + i)); this.buried = (this.buried ?? 0) + dead.length;
  }
  // Some of the shapes' numbers: as many lists as make AT_ONCE bytes, or one that is longer
  send(most = AT_ONCE) {
    if (!this.carrier) { const g = new THREE.BufferGeometry(), m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ visible: false })); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3)); m.frustumCulled = false; this.carrier = { g, scene: new THREE.Scene().add(m), camera: new THREE.Camera(), into: new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false }) }; }
    const { g, scene, camera, into } = this.carrier, r = this.renderer, was = r.getRenderTarget(), wiped = r.autoClear, on = []; let sum = 0;
    while (most > 0 && this.shapes.length) { if (isGone(this.shapes[0])) { this.shapes.shift(); continue; } if (sum && sum + (this.shapes[0].data ?? this.shapes[0]).array.byteLength > most) break; const a = this.shapes.shift(), b = a.data ?? a; if (!b.array) continue; sum += b.array.byteLength; g.setAttribute('a' + on.length, a); on.push('a' + on.length); }
    try { r.autoClear = false; r.setRenderTarget(into); r.render(scene, camera); this.shapesSent += on.length; } catch (e) { console.warn('shape ahead', e); } finally { for (const k of on) g.deleteAttribute(k); r.setRenderTarget(was); r.autoClear = wiped; }
  }
  // `flying`: one picture a frame at the most, or some of a shape, and looked for seldom
  step(flying = false) {
    if (this.dead.length) this._bury();
    if (this.shapes.length && flying) { this.send(); return true; }
    if (!this.list.length) { if (!this.things && --this.wait > 0) return false; this.wait = flying ? IN_FLIGHT : LOOK; this.look(flying ? 24 : 1e9); if (flying) return this.list.length > 0; }
    const t0 = performance.now();
    while (this.list.length) {
      const t = this.list.shift(); if (!this.late(t)) continue;
      const t1 = performance.now(); try { this.renderer.initTexture(t); this.sent++; } catch (e) { console.warn('picture ahead', e); }
      const now = performance.now(); if (now - t1 > this.longest) this.longest = now - t1;
      if (flying || now - t0 > 3) break;
    }
    if (this.shapes.length) this.send(flying ? AT_ONCE : AT_ONCE * 8);
    return this.list.length > 0 || this.shapes.length > 0;
  }
}
