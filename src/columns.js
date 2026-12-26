// The columns of black smoke that stand for minutes over a place that burns (FIRE, round 17): a depot, a gun, the wreck of an aircraft on
// land, the oil of a ship. They climb at ten metres a second, lean further over the higher they get (there is more wind up there), go grey and
// thin, and when the fire is out the foot goes first and the rest drifts off. Seen from twenty kilometres they say where the fight was.
//
// Where the smoke is follows from the clock alone, as with the fires in scars.js: nothing is kept, nothing taken from the fight's pool, and a
// replay shows them too. At most COLUMNS of them; what one looks like: src/smoke-body.js.
import * as THREE from 'three';

export const COLUMNS = 6;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), fract = x => x - Math.floor(x), _p = new THREE.Vector3();

export class Columns {
  constructor(C) { this.C = C; this.items = Array.from({ length: COLUMNS }, () => ({ on: false, pos: new THREE.Vector3(), born: 0, burns: 0, k: 1, seed: 0, gx: 0, gz: 0 })); }
  clear() { for (const c of this.items) c.on = false; }
  shift(v) { for (const c of this.items) if (c.on) c.pos.add(v); }
  get count() { let n = 0; for (const c of this.items) if (c.on) n++; return n; }
  // k: how big (1: a depot, some 700 m high); burns: for how many seconds it goes on giving smoke. One place has one column.
  add(pos, k, burns, born = this.C.now) {
    let c = null, least = 1e9;
    for (const x of this.items) {
      if (x.on && Math.abs(x.pos.x - pos.x) + Math.abs(x.pos.z - pos.z) < 70) { x.k = Math.max(x.k, k); x.burns = Math.max(x.burns, born + burns - x.born); return x; }
      const left = x.on ? (x.born + x.burns - this.C.now) * x.k : -1e9; if (left < least) { least = left; c = x; }
    }
    if (least > (born + burns - this.C.now) * k) return null;          // (a small one does not put a great one out)
    c.on = true; c.pos.copy(pos); c.k = k; c.burns = burns; c.born = born; c.seed = fract(Math.abs(pos.x * 0.137 + pos.z * 0.071)); c.gx = c.gz = 0;
    const G = this.C.ground; if (G && pos.y > 2) { c.gx = clamp((G(pos.x + 12, pos.z) - G(pos.x - 12, pos.z)) / 24, -1.5, 1.5); c.gz = clamp((G(pos.x, pos.z + 12) - G(pos.x, pos.z - 12)) / 24, -1.5, 1.5); }          // (how the ground slopes there: its smoke goes soft along it)
    return c;
  }
  // Is there one that burns at this place? (Then whatever else burns there needs no smoke of its own.)
  at(x, z) { for (const c of this.items) if (c.on && Math.abs(c.pos.x - x) + Math.abs(c.pos.z - z) < 45 && this.C.now - c.born < c.burns) return true; return false; }
  draw(S, now, B) {
    // (what has been destroyed on the ground is found here, not told: so the replay's puppets have theirs as well)
    for (let i = 0, E = this.C.enemies; i < E.length; i++) {
      const e = E[i]; if (!e.site || e.fort || !e.wreck || !(e.sink > 0)) continue;
      const big = !!e.k.chain; _p.copy(e.pos); _p.y += 3 - (e.k.aim ?? 0); this.add(_p, big ? 1 : 0.55, big ? 210 : 120, now - Math.max(0, e.k.burn - e.sink));
    }
    const W = this.C.ribbons.wind;
    for (let i = 0; i < COLUMNS; i++) {
      const c = this.items[i]; if (!c.on) continue;
      const k = c.k, age = now - c.born, every = 74 * Math.sqrt(k), H = 720 * k; if (age > c.burns + every || age < -1) { c.on = false; continue; }
      const dx = c.pos.x - S.ex, dz = c.pos.z - S.ez, d = Math.sqrt(dx * dx + dz * dz); if (d > 30000 || !S.seen(_p.set(c.pos.x + W.x * every * 0.7, c.pos.y + H * 0.5, c.pos.z + W.z * every * 0.7), H)) continue;
      // (one body of smoke, not a pile of puffs: src/smoke-body.js)
      B.add(S, c.pos.x, c.pos.y, c.pos.z, c.seed, age, c.burns, every, H, 20 * k, 150 * k, 0.066, 0.85 * clamp((c.burns - age) / 12, 0, 1), 1.7 * Math.sqrt(k), 1, W.x, W.z, c.pos.y - 3, c.gx, c.gz);
    }
  }
}
