// The canopy, opened in the showroom. No aircraft has a canopy that opens: glass and frame are fixed pieces, and in
// flight nothing should be paid for one that never moves. So it is made here, once an aircraft, when somebody first
// asks: glass and frame are cut across at the bow (the hoop behind the windscreen), the windscreen stays where it is
// and what stands behind the bow lifts about a hinge at its back end. Shut again, the aircraft's own pieces are drawn.
import * as THREE from 'three';
import { game } from './game.js';

// Cut a shape across at `z`: [what lies ahead of it (smaller z), what lies behind it]. Triangles that cross are cut in
// two, with every attribute worked out along the cut. `twice`: the faces are given a back as well (seen from within).
export function cutAcross(geo, z, twice = [false, false]) {
  const names = Object.keys(geo.attributes).filter(n => !geo.attributes[n].isInstancedBufferAttribute), ix = geo.index, P = geo.attributes.position;
  const count = ix ? ix.count : P.count, size = names.map(n => geo.attributes[n].itemSize), step = size.reduce((a, b) => a + b, 0), at = names.indexOf('position');
  const zAt = size.slice(0, at).reduce((a, b) => a + b, 0) + 2, nAt = names.includes('normal') ? size.slice(0, names.indexOf('normal')).reduce((a, b) => a + b, 0) : -1;
  const read = i => { const out = []; names.forEach((n, k) => { const a = geo.attributes[n]; for (let c = 0; c < size[k]; c++) out.push(a.getComponent(i, c)); }); return out; };
  const mid = (a, b) => { const t = (z - a[zAt]) / (b[zAt] - a[zAt]); return a.map((v, i) => v + (b[i] - v) * t); };
  const sides = [[], []];
  const put = (s, poly) => { for (let i = 2; i < poly.length; i++) sides[s].push(poly[0], poly[i - 1], poly[i]); };
  for (let i = 0; i < count; i += 3) {
    const t = [0, 1, 2].map(k => read(ix ? ix.getX(i + k) : i + k)), behind = t.map(v => v[zAt] > z);
    if (behind[0] === behind[1] && behind[1] === behind[2]) { put(behind[0] ? 1 : 0, t); continue; }
    const cut = [[], []];
    for (let k = 0; k < 3; k++) {
      const a = t[k], b = t[(k + 1) % 3];
      cut[behind[k] ? 1 : 0].push(a);
      if (behind[k] !== behind[(k + 1) % 3]) { const m = mid(a, b); cut[0].push(m); cut[1].push(m); }
    }
    put(0, cut[0]); put(1, cut[1]);
  }
  return sides.map((list, s) => {
    const back = [];
    if (twice[s] && nAt >= 0) for (let i = 0, n = list.length; i < n; i += 3) back.push(...[list[i], list[i + 2], list[i + 1]].map(v => v.map((x, k) => (k >= nAt && k < nAt + 3 ? -x : x))));
    if (back.length) list = [...back, ...list];          // (the backs first: glass is drawn in this order, the far pane under the near one)
    const out = new THREE.BufferGeometry(); let from = 0;
    names.forEach((n, k) => {
      const a = new Float32Array(list.length * size[k]);
      for (let i = 0; i < list.length; i++) for (let c = 0; c < size[k]; c++) a[i * size[k] + c] = list[i][from + c];
      out.setAttribute(n, new THREE.BufferAttribute(a, size[k])); from += size[k];
    });
    if (step && list.length) out.computeBoundingSphere();
    return out;
  });
}
// Where the bow stands: of the frame's hoops the one furthest forward that goes over the top. (The frame's own points
// say so: only a hoop has points near the glass's crown.)
export function bowOf(model) {
  const F = model?.parts?.frame?.attributes?.position, G = model?.parts?.canopy?.attributes?.position;
  if (!F || !G) return null;
  const crown = new Map(), key = z => Math.round(z * 20);
  for (let i = 0; i < G.count; i++) if (Math.abs(G.getX(i)) < 0.02) crown.set(key(G.getZ(i)), Math.max(crown.get(key(G.getZ(i))) ?? -9, G.getY(i)));
  const over = [];
  for (let i = 0; i < F.count; i++) if (Math.abs(F.getX(i)) < 0.04) over.push(F.getZ(i));
  over.sort((a, b) => a - b);
  // (the sill's seal line runs round the front as well: a point at the very foot of the windscreen, not a hoop)
  const front = model.parts.canopy.boundingBox ?? (model.parts.canopy.computeBoundingBox(), model.parts.canopy.boundingBox);
  const first = over.find(z => z > front.min.z + 0.3);
  if (first === undefined) return null;
  const same = over.filter(z => z >= first && z - first < 0.13);
  return (same[0] + same[same.length - 1]) / 2;
}

const OPEN = 0.66;                // how far it stands open, in radians
const TIME = 1.9;                 // seconds from shut to open
// The canopy of the aircraft in the showroom. `set(true)` opens it, `step(dt)` moves it (after the jet's own update),
// `drop()` puts the aircraft's own pieces back at once. While it is not fully shut the skin's opening is a real one and
// the pilot's own cockpit (the one drawn from the seat) stands in it, screens lit.
export class Hood {
  constructor(jet) { this.jet = jet; this.model = null; this.want = 0; this.at = 0; this.made = null; }
  static fits(model) { return bowOf(model) !== null; }
  set(open) { this.want = open ? 1 : 0; return this.want; }
  get open() { return this.want > 0; }
  _make() {
    const jet = this.jet, model = jet.model, z = bowOf(model), F = model.parts.frame, FP = F.attributes.position;
    if (z === null || !jet.mesh?.canopy || !jet.mesh?.frame) return false;
    let zEnd = -Infinity, low = Infinity, high = -Infinity;
    for (let i = 0; i < FP.count; i++) zEnd = Math.max(zEnd, FP.getZ(i));
    for (let i = 0; i < FP.count; i++) if (FP.getZ(i) > zEnd - 0.12) { low = Math.min(low, FP.getY(i)); high = Math.max(high, FP.getY(i)); }
    // the hinge: at the canopy's back end, most of the way up it, so that its lip does not turn down into the spine
    const hinge = new THREE.Vector3(0, low + (high - low) * 0.6, zEnd), shapes = {};
    for (const k of ['canopy', 'frame']) { const both = k === 'canopy' || jet.mesh.frame.material.side !== THREE.DoubleSide, [front, back] = cutAcross(model.parts[k], z, [both, both]);      // (the frame's paint is drawn from both sides since round 20: with a back of its own as well, the two lay in one place and its hoops were striped like a zebra)
      back.translate(-hinge.x, -hinge.y, -hinge.z); shapes[k] = [front, back]; }
    const put = (group, own, glassAt) => {
      const g = new THREE.Group(), lid = new THREE.Group(); lid.position.copy(hinge); g.add(lid);
      for (const k of ['canopy', 'frame']) shapes[k].forEach((geo, i) => {
        const m = new THREE.Mesh(geo, own[k].material);
        m.castShadow = own[k].castShadow; m.receiveShadow = own[k].receiveShadow; if (k === 'canopy') m.renderOrder = glassAt;
        (i ? lid : g).add(m);
      });
      group.add(g);
      return { g, lid, own };
    };
    this.shapes = shapes; this.model = model;
    this.made = put(jet.mesh.canopy.parent, jet.mesh, -1);
    return true;
  }
  // the reflection in the floor is made again whenever the aircraft on show changes: its own pieces are only turned with the real ones
  _mirror() {
    const M = this.jet.mirror;
    if (!M || this.twinOf === M) return;
    this.twinOf = M; this.twin = null;
    if (!M.mesh?.canopy || !M.mesh?.frame) return;
    const g = this.made.g.clone(true); g.traverse(o => { o.castShadow = o.receiveShadow = false; if (o.material === M.mesh.canopy.material) o.renderOrder = -4; });
    M.mesh.canopy.parent.add(g); this.twin = { g, lid: g.children[0], own: M.mesh };
  }
  _own(shown) { for (const t of [this.made, this.twin]) if (t) { for (const k of ['canopy', 'frame']) t.own[k].layers.mask = shown ? 1 : 0; t.g.visible = !shown; } }
  _seat(up) {
    const jet = this.jet, C = jet.cockpit;
    if (!!jet.hoodUp === up) return;
    jet.hoodUp = up;
    if (!C?.group) return;
    // (the canopy seen from inside is not wanted from outside. Its little lamp hangs in the scene, dark but from the seat, and must not be hidden: one more or fewer would have every material built again)
    for (const m of C.group.children) if (m.material && m.material === C.glass) m.visible = !up;
    // (and one seat, not two: the back of the pilot's own view stands a hand ahead of the one that is seen from out here)
    const tub = C.seat?.tub; if (tub?.userData.back) tub.setDrawRange(0, up ? tub.userData.back : Infinity);
    if (up) { C.fresh = true; try { C.update?.(game.flight, game.combat); } catch { /* its screens stay dark */ } }
  }
  step(dt) {
    if (this.model && this.model !== this.jet.model) this.drop();
    if (!this.want && !this.at) return;
    if (!this.made && !this._make()) { this.want = this.at = 0; return; }
    this._mirror();
    this.at = dt > 0.25 || !(dt > 0) ? this.want : Math.min(1, Math.max(0, this.at + Math.sign(this.want - this.at) * dt / TIME));
    if (Math.abs(this.want - this.at) < dt / TIME) this.at = this.want;
    const k = this.at * this.at * (3 - 2 * this.at);
    this.made.lid.rotation.x = OPEN * k; if (this.twin) this.twin.lid.rotation.x = OPEN * k;
    this._own(this.at === 0); this._seat(this.at > 0);
  }
  drop() {
    if (this.made) { this._own(true); this._seat(false); for (const t of [this.made, this.twin]) t?.g.removeFromParent(); for (const k in this.shapes) for (const g of this.shapes[k]) g.dispose(); }
    this.made = this.twin = this.twinOf = this.shapes = this.model = null; this.at = this.want = 0;
  }
}
