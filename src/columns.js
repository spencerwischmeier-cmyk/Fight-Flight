// The columns of black smoke that stand for minutes over a place that burns (FIRE, round 17): a depot, a gun, the wreck of an aircraft on
// land, the oil of a ship. They climb at ten metres a second, lean further over the higher they get (there is more wind up there), go grey and
// thin, and when the fire is out the foot goes first and the rest drifts off. Seen from twenty kilometres they say where the fight was.
//
// Where each puff is follows from the clock alone, as with the fires in scars.js: nothing is kept, nothing taken from the fight's pool, and a
// replay shows them too. At most COLUMNS of them, fourteen puffs each close by, nine at four kilometres and five far off, all in the one call that draws every puff.
import * as THREE from 'three';

export const COLUMNS = 6;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), fract = x => x - Math.floor(x), _p = new THREE.Vector3();

export class Columns {
  constructor(C) { this.C = C; this.items = Array.from({ length: COLUMNS }, () => ({ on: false, pos: new THREE.Vector3(), born: 0, burns: 0, k: 1, seed: 0 })); }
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
    c.on = true; c.pos.copy(pos); c.k = k; c.burns = burns; c.born = born; c.seed = fract(Math.abs(pos.x * 0.137 + pos.z * 0.071)); return c;
  }
  draw(S, now) {
    // (what has been destroyed on the ground is found here, not told: so the replay's puppets have theirs as well)
    for (let i = 0, E = this.C.enemies; i < E.length; i++) {
      const e = E[i]; if (!e.site || e.fort || !e.wreck || !(e.sink > 0)) continue;
      const big = !!e.k.chain; _p.copy(e.pos); _p.y += 3 - (e.k.aim ?? 0); this.add(_p, big ? 1 : 0.55, big ? 210 : 120, now - Math.max(0, e.k.burn - e.sink));
    }
    const W = this.C.ribbons.wind, spare = this.C.world?.spare ?? 0;          // (spare: 1 or 2 where the phone asks for less work)
    for (let i = 0; i < COLUMNS; i++) {
      const c = this.items[i]; if (!c.on) continue;
      const k = c.k, age = now - c.born, every = 74 * Math.sqrt(k), H = 720 * k; if (age > c.burns + every || age < -1) { c.on = false; continue; }
      const dx = c.pos.x - S.ex, dz = c.pos.z - S.ez, d = Math.sqrt(dx * dx + dz * dz); if (d > 30000 || !S.seen(_p.set(c.pos.x + W.x * every * 0.7, c.pos.y + H * 0.5, c.pos.z + W.z * every * 0.7), H)) continue;
      const n = d < 3500 ? 14 - 2 * spare : d < 8000 ? 9 - spare : 5; S.floor = c.pos.y - 4;
      for (let j = 0; j < n; j++) {
        const odd = fract((j + 1) * 0.618 + c.seed), turn = age / every + (j + 0.75 * (odd - 0.5)) / n, u = fract(turn), t = u * every, from = age - t;          // (from: when this puff left the fire. They do not leave it in step: evenly spaced and of a size they stood on each other like beads)
        if (from < 0 || from > c.burns) continue;
        const w = 7 * Math.floor(turn) + j * 2.4 + c.seed * 40, blow = t * (0.55 + 1.05 * u), sway = 40 * k * (0.12 + u);
        _p.set(c.pos.x + W.x * blow + Math.sin(w) * sway, c.pos.y + 6 * k + H * (1 - Math.pow(1 - u, 1.55)), c.pos.z + W.z * blow + Math.cos(w * 1.3) * sway);
        const size = (19 + 104 * Math.pow(u, 0.72)) * k * (n > 5 ? 1 : 1.25) * (0.68 + 0.64 * fract(w * 0.37)), far = Math.hypot(_p.x - S.ex, _p.y - S.ey, _p.z - S.ez);
        const thin = clamp((far / size - 1.5) * 0.7, 0, 1); if (thin < 0.03) continue;          // (flown through, it thins out before it fills the picture)
        const fresh = Math.min(1, from / 4) * Math.min(1, (c.burns - from) / 25 + 0.15), sm = 0.9 * Math.min(1, u * 14) * Math.pow(1 - u, 0.95) * fresh * thin; if (sm < 0.03) continue;
        S.add(_p, size, 0, 0, 0, sm, Math.floor(w * 3.7) + 0.5 * fract(w * 0.61) + 0.22 * u, 2, 0.095 + 0.2 * u * u);
        // (drawn out along the way it climbs, so that one runs into the next)
        const l = 0.36 * every / n, up = H * 1.55 * Math.pow(1 - u, 0.55) / every, side = 0.55 + 2.1 * u; S.streak(W.x * side * l, up * l, W.z * side * l);
      }
    }
    S.floor = 0;
  }
}
