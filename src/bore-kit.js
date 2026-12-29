// What BORE's three missions share beside BELLS' kit (src/peak-kit.js).  No page in it: it runs in Node.
import { High } from './peak-kit.js';
export * from './peak-kit.js';

export class Deep extends High {
  // (who comes out of a flight at full burner and flies again would begin at five hundred metres a second, between walls)
  constructor(...a) { super(...a); const f = this.C.flight; if (f && f.speed > 240) f.speed = 240; }
  // A target that is hidden has lent its place in the fight back, and the next to be put down would be given it: so those are held while others are laid
  stand(list) { const H = this.own.filter(r => r.hid && !r.dead); for (const r of H) r.e.alive = true; const out = super.stand(list); for (const r of H) r.e.alive = false; return out; }
  // Has he got it before him, chosen, in its box? Then a mark on it is only a second word on top of the first
  boxed(e) { const C = this.C, P = C.player, d = e.pos.distanceTo(P.pos); return C.target === e && d < 4200 && (P.fwd.x * (e.pos.x - P.pos.x) + P.fwd.y * (e.pos.y - P.pos.y) + P.fwd.z * (e.pos.z - P.pos.z)) / Math.max(1, d) > 0.9; }
  // One target that comes and goes (a red lamp): put up when it is wanted (null: no place just now, ask again), taken away for good. (RAIL's trains lend themselves every free place there is, so nothing of ours is left lying hidden beside them)
  raise(w) { return this.stand([w])[0] ?? null; }
  lower(r) { if (!r) return; const e = r.e, C = this.C, i = this.own.indexOf(r); if (i >= 0) this.own.splice(i, 1); if (C.target === e) { C.target = null; C.lock = 0; C.locked = false; } e.truce = false; e.alive = false; e.on = false; e.wreck = false; e.sink = 0; }
}
