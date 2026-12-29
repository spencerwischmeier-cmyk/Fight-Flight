// What BORE's three missions share beside BELLS' kit (src/peak-kit.js).  No page in it: it runs in Node.
import { High } from './peak-kit.js';
export * from './peak-kit.js';

export class Deep extends High {
  // A target that is hidden has lent its place in the fight back, and the next to be put down would be given it: so those are held while others are laid
  stand(list) { const H = this.own.filter(r => r.hid && !r.dead); for (const r of H) r.e.alive = true; const out = super.stand(list); for (const r of H) r.e.alive = false; return out; }
  // One target that comes and goes (a red lamp): put up when it is wanted (null: no place just now, ask again), taken away for good. (RAIL's trains lend themselves every free place there is, so nothing of ours is left lying hidden beside them)
  raise(w) { return this.stand([w])[0] ?? null; }
  lower(r) { if (!r) return; const e = r.e, C = this.C, i = this.own.indexOf(r); if (i >= 0) this.own.splice(i, 1); if (C.target === e) { C.target = null; C.lock = 0; C.locked = false; } e.truce = false; e.alive = false; e.on = false; e.wreck = false; e.sink = 0; }
}
