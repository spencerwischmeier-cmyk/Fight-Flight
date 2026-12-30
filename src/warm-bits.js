// Everything the scene holds drawn once behind the title, a few things a frame and into a picture of sixteen points, so that nothing is drawn for the first time in flight.
//
// A shader that has been built is only half of what an iPhone's chip needs. The other half (Metal's "pipeline": the shader together with how the shape's numbers lie, what the picture drawn into is made
// of and how colours are mixed) is made at the first draw that asks for it. Until round 22 that was one frame with all of it in it, some 260 draws and as many as 150 pipelines at once, a second or two
// behind the title: whoever was reading the menu then had a picture that stood still. Here it is two new kinds a frame, and the shapes' numbers go to the chip with them.
//
// It also sees to what that one frame passed over: a pool with nothing in it (no tracer, no spark, no raindrop yet) draws nothing at all, so its pipeline was still to be made at the first shot of the flight.
//
// The things of the batch are picked out by a layer of their own, their ancestors and they themselves shown for as long as it lasts; the lamps that burn are on that layer too, for a shader is built for a count of them.
import * as THREE from 'three';
const LAYER = 30, THINGS = 14;
// Its shape is still to come (a tile of the land, a deck being built): nothing to draw, and what three.js would build for it is a shader of its own that nobody ever needs.
export const shapeless = o => !!o.geometry && !o.geometry.attributes?.position;
export class WarmBits {
  // done: the WeakSet of what has been drawn before; target: () => the picture the scene is drawn into (another of the same make is drawn into here); shadow: told when the kept shadows have been drawn over
  constructor(renderer, { scene, camera, target, done, shadow = () => {} }) {
    this.r = renderer; this.scene = scene; this.eye = camera; this.target = target; this.done = done; this.shadow = shadow;
    this.cam = new THREE.PerspectiveCamera(); this.list = null; this.i = 0; this.kinds = new Set(); this.kept = []; this.small = null; this.most = 2; this.drawn = 0; this.frames = 0; this.waited = 0; this.said = [];
  }
  kind(o) {
    const g = o.geometry; let k = `${(Array.isArray(o.material) ? o.material : [o.material]).map(m => `${m.id},${m.version}`)} ${o.isInstancedMesh ? 1 : 0}${o.instanceColor ? 1 : 0}${o.receiveShadow ? 1 : 0}${o.castShadow ? 1 : 0} `;
    for (const n in g?.attributes) { const a = g.attributes[n], d = a.data ?? a; k += `${n}${a.itemSize}${a.normalized ? 'n' : ''}${d.stride ?? ''}${d.array?.BYTES_PER_ELEMENT},`; } return k;
  }
  // how many shaders are still being built beside the page
  behind() { let n = 0; for (const p of this.r.info.programs ?? []) if (p.isReady && !p.isReady()) n++; return n; }
  // One frame's share. true while there is more to come.
  step(scene = this.scene()) {
    if (this.most < 100 && this.waited < 3600 && this.behind() > 3) { this.waited++; return true; }      // (round 43, a slow chip: what one thing lacks still would stand behind all that are being built, and the page with it)
    if (!this.list) { this.list = []; this.i = 0; scene.traverse(o => { if (!this.done.has(o)) { if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.material) { if (!shapeless(o)) this.list.push(o); } else this.done.add(o); } }); }
    if (this.i >= this.list.length) { this.list = null; if (this.kinds.size > 400) this.kinds.clear();      // (told by the materials' numbers, and a country that is made again has new ones: some seventy more each time)
      this.small?.dispose(); this.small = null; return false; }
    const batch = []; let fresh = 0, casts = false;
    while (this.i < this.list.length && (batch.length < THINGS || this.most > 100)) {
      const o = this.list[this.i], k = this.kind(o), isNew = !this.kinds.has(k); if (isNew && ++fresh > this.most) break;
      this.kinds.add(k); this.i++; this.done.add(o); batch.push(o); casts ||= o.castShadow;
    }
    this._draw(scene, batch, casts); this.frames++; this.drawn += batch.length;
    return true;
  }
  // One thing that is not in the scene yet (the hall where the aircraft is chosen: src/hangar-room.js), with whatever it hangs on: put there for this one draw.
  alone(o, scene = this.scene()) {
    if (!o?.material || shapeless(o)) return; let top = o; while (top.parent) top = top.parent; const guest = top !== scene; if (guest) scene.add(top);
    try { this._draw(scene, [o], o.castShadow); this.drawn++; } finally { if (guest) top.removeFromParent(); }
  }
  _draw(scene, batch, casts) {
    const r = this.r, K = this.kept, bit = 1 << LAYER, was = r.getRenderTarget(), wiped = r.autoClear, map = r.shadowMap, auto = map.autoUpdate, due = map.needsUpdate;
    const put = (o, k, v) => { if (o[k] !== v) { K.push(o, k, o[k]); o[k] = v; } };
    if (!this.small) { this.small = this.target().clone(); this.small.setSize(16, 8); }
    try {
      scene.traverseVisible(o => { if (o.isLight) put(o.layers, 'mask', o.layers.mask | bit); });      // (first: a lamp in something hidden does not burn because its house is shown)
      for (const o of batch) {
        for (let p = o; p; p = p.parent) put(p, 'visible', true);
        put(o.layers, 'mask', o.layers.mask | bit); put(o, 'frustumCulled', false);
        if (o.isInstancedMesh && o.count === 0 && o.instanceMatrix.count > 0) { put(o, 'count', 1); if (o.boundingSphere === null) K.push(o, 'boundingSphere', null); }      // (how far it reaches is worked out again when there is something in it)
        const g = o.geometry; if (g?.isInstancedBufferGeometry && g.instanceCount === 0) put(g, 'instanceCount', 1); if (g?.drawRange.count === 0 && (g.index ?? g.attributes.position)?.count > 2) put(g.drawRange, 'count', 3);
      }
      this.cam.copy(this.eye, false); this.cam.layers.mask = bit; r.autoClear = false; map.autoUpdate = casts; map.needsUpdate = false;
      r.setRenderTarget(this.small); r.render(scene, this.cam);
    } catch (e) { if (this.said.length < 4) { this.said.push(String(e?.message ?? e)); console.warn('warm-up, a piece', e); } } finally {
      for (let i = K.length - 3; i >= 0; i -= 3) K[i][K[i + 1]] = K[i + 2]; K.length = 0;
      r.autoClear = wiped; map.autoUpdate = auto; map.needsUpdate = due; r.setRenderTarget(was); if (casts) this.shadow();
    }
  }
}
