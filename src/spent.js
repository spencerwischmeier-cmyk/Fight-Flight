// Numbers that only the graphics chip still needs, let go of by the script.
//
// three.js keeps the numbers of every shape and every picture made of numbers for as long as the thing lives, so the land, the towns, the airfield and its crew, the smoke and the burnt ground were all held
// twice: once on the chip, where they are drawn from, and once in the script, where nobody ever looks at them again (some 70 MB of the 130 the script's lists came to). An iPhone closes a page that takes
// too much, and long before that everything on it gets slower. Here the second copy goes, behind the title and the menus, a while after it went to the chip: nothing on the screen can tell.
//
// Shapes: whoever asks for a list that has gone after all (`attribute.array`) is given it again, fetched back from the chip; that makes the script wait for the chip, so it is to stay a safety net, and `fetched`
// says who did: tools/spenttest.node.mjs plays an evening and wants that list empty. A list that is written again now and then (the hills' shadow at every corner, `LIVE`) is left alone.
// Pictures: only those with smaller copies of themselves, sent once, that nobody is known to read (`keep` in main.js: the clouds' map and noise, which the flying reads). They do not come back.
import * as THREE from 'three';
const LEAST = 12000, WAIT = 9000, LOOK = 2500;
const LIVE = new Set(['aShade', 'aLook', 'aSpot', 'aLit']);
const gone = new WeakMap(), lists = new WeakMap(); let gl = null, last = null, fetched = null;
const kept = new WeakSet(); export const stays = (...l) => { for (const a of l) if (a) kept.add(a); };      // (lists that are read again, whatever they are called and in however many shapes: the ship's deck works its shadows out of its own)
export const isGone = a => gone.has(a);      // (it is on the chip and only there: src/send-ahead.js has nothing to send)
export const isWide = a => (gone.get(a)?.Kind ?? a.array).BYTES_PER_ELEMENT === 4;      // (numbers of four bytes, or of two: asked without fetching them back)
function back() {
  const g = gone.get(this), a = new g.Kind(g.length); if (fetched.length < 40) fetched.push(new Error(`${g.name} of ${g.whose}`).stack);
  if (gl.isBuffer(g.buffer)) { gl.bindBuffer(gl.COPY_READ_BUFFER, g.buffer); gl.getBufferSubData(gl.COPY_READ_BUFFER, 0, a); gl.bindBuffer(gl.COPY_READ_BUFFER, null); }
  put.call(this, a); return a;
}
function put(a) { gone.delete(this); Object.defineProperty(this, 'array', { value: a, writable: true, enumerable: true, configurable: true }); }

export class Spent {
  // scene: () => what is drawn; keep: () => the pictures' numbers that are read by somebody; skip: () => things in the scene whose shapes are read again, with all that hangs on them
  // (his own aircraft: its shadow on the hall's floor is worked out from it; the other jets: what is left of one shot down is cut out of its shape)
  constructor(renderer, { scene, keep = () => [], skip = () => [] }) {
    this.r = renderer; this.scene = scene; this.keep = keep; this.skip = skip; this.at = 0; this.seen = new WeakMap(); this.freed = 0; this.lists = 0; this.pictures = 0; this.fetched = fetched = [];
    gl = renderer.getContext(); const make = gl.createBuffer; gl.createBuffer = function () { return last = make.call(this); };
    // (three.js tells every list as it has been sent, just after making the chip's own for it: `last`. Told again, it is one that changes)
    THREE.BufferAttribute.prototype.onUploadCallback = function () { const x = lists.get(this); if (x) x.live = true; else lists.set(this, { buffer: last, version: this.version, live: this.usage !== THREE.StaticDrawUsage }); };
  }
  // once a frame while nobody flies; it looks once in a while (a millisecond)
  step(now = performance.now()) {
    if (now - this.at < LOOK) return; this.at = now;
    const old = o => { const t = this.seen.get(o); if (t === undefined) { this.seen.set(o, now); return false; } return now - t > WAIT; }, keep = new Set(this.keep()), P = this.r.properties, met = new Set();
    const picture = t => {
      const d = t.image?.data; if (!t.generateMipmaps || !(d?.byteLength >= LEAST) || !(t.isDataTexture || t.isData3DTexture) || t.version !== 1 || keep.has(d) || P.get(t).__version !== 1 || !old(t)) return;
      this.freed += d.byteLength; this.pictures++; t.image.data = null;
    };
    const look = v => { if (v?.isTexture && !met.has(v)) { met.add(v); picture(v); } };
    const not = new Set(this.skip()), walk = (o, f) => { if (not.has(o)) f = false; one(o, f); for (const c of o.children) walk(c, f); }, one = (o, free) => {
      const g = o.geometry; if (free && g && !met.has(g) && !o.isInstancedMesh) { met.add(g); this.shape(g, o, old); }
      for (const m of !o.material ? [] : Array.isArray(o.material) ? o.material : [o.material]) { if (met.has(m)) continue; met.add(m); const U = m.uniforms ?? P.get(m).uniforms; if (U) for (const k in U) look(U[k]?.value); }
    }, top = this.scene(); if (top) walk(top, true);
  }
  shape(g, o, old) {
    if (!g.attributes.position || g.attributes.aSea || g.userData.nook) return;      // (a ship's wake is laid out afresh for another ship; `nook`: the dark in its corners is still to be worked out)
    const one = (a, name) => {
      const x = a && lists.get(a); if (!x || x.live || kept.has(a) || LIVE.has(name) || a.version !== x.version || gone.has(a) || a.isInterleavedBufferAttribute || a.isInstancedBufferAttribute) return;      // (one number for each of many: those are written again as things come and go)
      const n = a.array; if (!(n?.byteLength >= LEAST) || !old(a)) return;
      gone.set(a, { buffer: x.buffer, Kind: n.constructor, length: n.length, name, whose: o.name }); Object.defineProperty(a, 'array', { get: back, set: put, enumerable: true, configurable: true }); this.freed += n.byteLength; this.lists++;
    };
    one(g.index, 'index'); const shaded = !!g.attributes.aShade; for (const k in g.attributes) if (!(shaded && k === 'position')) one(g.attributes[k], k);      // (the hills' shadow on a town is worked out again for every sky, from where its corners stand)
  }
}
