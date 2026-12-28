// Where everything stands, asked only of what is there to be seen (BEAT, round 30).
//
// Before each picture three.js goes through the whole scene and works out the place of every thing in it: 380 of them, of which some 60 are drawn in the air. 250 hang under something hidden, and most of the
// rest stand at the world's middle and never move (their corners or their rows say where they are). It was the longest single item of an ordinary frame's script. Here a thing that is hidden is passed over, with all that
// hangs on it, and gone through whole in the frame it shows; one that stands at the middle, and stood there last time, is left as it is. tools/walktest.node.mjs flies and holds every place against three.js's own.
export const WALK = { on: true };                            // (off: as three.js does it, for the check)
const atRest = o => { const p = o.position, q = o.quaternion, s = o.scale; return p.x === 0 && p.y === 0 && p.z === 0 && q._x === 0 && q._y === 0 && q._z === 0 && q._w === 1 && s.x === 1 && s.y === 1 && s.z === 1; };
export function shortWalk(o) {
  const usual = o.updateMatrixWorld, rests = new WeakSet();      // (rests: at the middle when it was last asked, and its place worked out so)
  o.updateMatrixWorld = function (force) {
    if (!WALK.on) { usual.call(this, force); return; }
    if (this.matrixAutoUpdate) this.updateMatrix();
    if (this.matrixWorldAutoUpdate) { if (this.parent === null) this.matrixWorld.copy(this.matrix); else this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix); }
    this.matrixWorldNeedsUpdate = false; const C = this.children, still = this.parent === null;      // (what hangs on something that moves moves with it; the scene itself stays)
    for (let i = 0; i < C.length; i++) {
      const c = C[i];
      if (still && c.matrixAutoUpdate && c.children.length === 0) {
        if (!c.visible) { rests.delete(c); continue; }
        if (atRest(c)) { if (rests.has(c)) continue; rests.add(c); } else rests.delete(c);
      } else if (!c.visible) continue;
      c.updateMatrixWorld(true);                             // (three.js too goes through all of it afresh: the scene asks for its own place in every frame)
    }
  };
}
