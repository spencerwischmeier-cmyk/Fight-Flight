// Between the trees: what lets a jet be flown under the edge of a forest, along a brown river, on a phone (act 4; any country with rivers of its own, AREA.water, and trees on their banks, AREA.river.trees).
//
// Over a river the jet may come down to FLOOR metres (over land it is held 40 m up, which is higher than the trees stand). The trees hold it off sideways: they stand as a wall on the bank, soft at the front;
// touching them costs a little (src/scrape.js, as rock does in the gorge) and turns the nose along the river, and nobody is lost by a brush. Just before a bank the river takes him round a little by itself.
// Climbing, he comes out over the trees like anywhere else.   `RiverRun` is asked by src/areas/bring.js (the page) and tools/mouthsland.mjs (the tests in Node).
export const RUN = { floor: 14, wing: 13, soft: 60, ahead: 0.85, help: 0.42, turn: 1.5 };          // metres over the water; room between the jet and the leaves; how far ahead (s) the bank is felt, and how quickly the river turns him then (rad/s); and how quickly the trees do
const MID = 32768, W = 65536, lap = v => v - W * Math.round(v / W), clamp = (x, a, b) => (x < a ? a : x > b ? b : x), UP = { x: 0, y: 1, z: 0 };

export class RiverRun {
  constructor(it) { this.it = it; this.A = it.area; this.trees = this.A.river?.trees ?? 27; this.o = {}; this.level = 0; this.touching = false; this.n = { x: 0, z: 0 }; }
  // metres to the bank, over 0 on a river's water; far under 0 inland and on the sea
  shore(x, z) { return this.A.water(lap(x - MID), lap(z - MID), this.o); }
  // Is he between the trees? Over the water, or within a few metres of its bank, and no higher than their tops
  walled(p) { if (this.A.under && this.A.under(lap(p.x - MID), lap(p.z - MID)) !== null) return true; const s = this.shore(p.x, p.z); if (s < -40 || s > 420) return false; const h = this.it.heights.at(p.x - MID, p.z - MID); return h > 0 && p.y < (s > 0 ? h + this.trees + 10 : h + 6); }
  // What rises before him is trees and no rock: it does not stand over him by more than a tree is high (a stone of the Teeth, a cliff does)
  leaves(P, w) { const H = this.it.heights; return H.at(P.x + w.x * 90 - MID, P.z + w.z * 90 - MID) < P.y + 42 && H.at(P.x + w.x * 45 - MID, P.z + w.z * 45 - MID) < P.y + 42; }
  wet(x, z) { return !!this.A.under && this.A.under(lap(x - MID), lap(z - MID)) !== null || this.shore(x, z) > 0 && this.it.heights.at(x - MID, z - MID) > 0; }
  // which way the water lies from there, a unit vector
  _way(x, z) { const d = 14, n = this.n; n.x = this.shore(x + d, z) - this.shore(x - d, z); n.z = this.shore(x, z + d) - this.shore(x, z - d); const l = Math.hypot(n.x, n.z) || 1; n.x /= l; n.z /= l; return n; }
  // Once a frame, as flight.walls: true if the trees held him off, false if he is over a river and touches nothing, null if this is not a river's business
  hold(f) {
    const hall = this.A.hold?.(f, MID, MID, lap) ?? null; if (hall !== null) { this.touching = hall; return hall; }          // (in a hall in a mountain, which has walls and a vault of its own: src/areas/delta-cave.js)
    const P = f.pos, s = this.shore(P.x, P.z), dt = Math.min(0.05, f.dt || 1 / 60); this.touching = false; const H = this.it.heights, w0 = f.forward, h = H.at(P.x - MID, P.z - MID); f.leafy = this.leaves(P, w0); if (s < -90) return null; if (h <= 0) return null;
    if (s > 0) this.level = h; else if (P.y > h + 4) return null;          // (over the crowns, or over bare ground: not a river's any more)
    const top = this.level + this.trees; if (P.y > top + 4) return s > 0 ? false : null;
    if (s < RUN.wing) {
      const n = this._way(P.x, P.z), k = RUN.wing - s, bx = P.x - n.x * (k + 34), bz = P.z - n.z * (k + 34); if (H.at(bx - MID, bz - MID) < P.y - 3) return s > 0 ? false : null;          // (a bare bank: a landing, a camp)
      P.x += n.x * k; P.z += n.z * k; this.touching = true; const w = f.forward, into = -(w.x * n.x + w.z * n.z); if (into > -0.02 && f._turnWorld) { f._turnWorld(f._upAxis ?? UP, Math.min(RUN.turn * dt, (into + 0.03) * 0.12) * (w.z * n.x - w.x * n.z < 0 ? -1 : 1)); f._read?.(); }
      return true;
    }
    // the bank ahead: felt a moment before it is there
    const v = f.speed * RUN.ahead, w = f.path ?? f.forward, ax = P.x + w.x * v, az = P.z + w.z * v, q = this.shore(ax, az);
    if (q < 40 && q < s && f._turnWorld && P.y < top - 2) { const n = this._way(ax - w.x * v * 0.25, az - w.z * v * 0.25), F = f.forward, side = F.z * n.x - F.x * n.z; f._turnWorld(f._upAxis ?? UP, RUN.help * dt * clamp((40 - q) / 60, 0, 1) * (side < 0 ? -1 : 1)); f._read?.(); }
    return false;
  }
}
// On the page: the jet's own floor, walls and `scenery.walled` with the rivers in them. Taken back by whoever sets them anew (bring.js, answer)
export function layRiver(it, flight, S) {
  if (!it?.area?.water || !it.area.river) return null; const R = new RiverRun(it), walls = flight.walls, walled = S.walled;
  flight.wet = (x, z) => R.wet(x, z); flight.walls = f => { const h = R.hold(f); if (f.rub) f.rub.soft = h !== null || !!f.leafy; return h ?? walls?.(f) ?? false; }; S.walled = p => R.walled(p) || !!walled?.(p); return R;
}
