// The heat of Smokeholm (act 6), this country's own way of flying: low over lava nobody can lock on him, and whatever is after him loses him; but he warms up, and has to get off it again before he burns.
// Every class of the sixth act that is a `Holm` (src/mission-holm.js) has one, `this.heat`, and need do nothing; whoever never flies low over fire never hears of it.
//
//   .hid     nobody can lock on him now (theirs, ships, guns on the ground; a missile that is after him loses him); so can't he on whoever flies as low over the fire (`over`)
//   .k       how warm he is, 0 to 1; at 1 his wings smoke and it hurts, slowly, until he's off it
//   .m       how hot it is just where he is, 0 to 1 (the glow under his wings, the shimmer)
//   .off     true: there is no heat (a film, a boss's last breath); .rate: 1; more or less of it in a part of a mission
//   .spots   fire that isn't the land's: push({ x, z, r }) in the world's metres (a fountain, a burning ship ...), taken out by whoever put it in
//   .over(p) is a place in the air so low over fire that nobody can lock on it?
//   .field(x, z)   how much fire is under and beside a place, 0 to 1
//
// The land says where it is: `game.scenery.hot(x, z)` (LAND's, 0 to 1, the world's metres). The hot air stands wider than the fire: 105 m beside it still count, or nobody could follow a river of fire with his thumbs.
// Sums only: it runs in Node. What is seen of it is src/heat-show.js, fetched the first time he gets warm.   The fight asks `combat.heat` in five places (hidden, the player's lock, _shaken, _fight, and moment.js for its light).
export const HEAT = { high: 170, full: 95, wide: 105, need: 0.3, inn: 0.18, out: 0.7,
  warm: { easy: 17, normal: 14, hard: 12 },          // seconds low over the fire until he is at the top
  cool: { easy: 4, normal: 5, hard: 6 },             // and until he is cold again, off it
  hurt: { easy: 2.2, normal: 3.6, hard: 5 } };       // of a hundred, each second, at the top
const RING = Array.from({ length: 6 }, (_, i) => [Math.cos(i * Math.PI / 3), Math.sin(i * Math.PI / 3)]), clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

export class Heat {
  constructor(J) { this.J = J; this.C = J.C; this.k = 0; this.m = 0; this.hid = false; this.off = false; this.rate = 1; this.spots = []; this.askT = 0; this.inT = 0; this.outT = 9; this.near = 0; this.tickT = 0; this.hurtT = 0; this.told = 0; this.lost = 0; this.long = 0; this.top = 0; this.base = 0; this.fits = { of: null, t: 0, on: false }; J.C.heat = this; }
  // what the land has there (null while it has no word for it)
  get land() { return this._land ??= this.J.thing('hot'); }
  at(x, z) { let v = this.land?.(x, z) ?? 0; for (const s of this.spots) { const d = Math.hypot(x - s.x, z - s.z); if (d < s.r) v = Math.max(v, s.k ?? 1); } return v; }
  field(x, z) { let v = this.at(x, z); for (let i = 0; i < 6 && v < 0.95; i++) v = Math.max(v, 0.96 * this.at(x + RING[i][0] * HEAT.wide, z + RING[i][1] * HEAT.wide)); return v; }
  // Is a place in the air low over fire? Asked of others now and then (the one he aims at: four times a second)
  over(p) {
    if (this.off || !this.land && !this.spots.length) return false; if (p === this.C.player.pos) return this.hid; const F = this.fits, now = this.J.t;
    if (F.of === p && now - F.t < 0.25 && now >= F.t) return F.on; F.of = p; F.t = now; return F.on = p.y - this.J.land(p.x, p.z) < HEAT.high && this.field(p.x, p.z) > HEAT.need;
  }
  update(dt, live = true) {
    const J = this.J, C = this.C, P = C.player, L = J.level; if (C.heat !== this) C.heat = this;
    if (!live || this.off || P.dead) { this.hid = false; this.inT = 0; this.outT = 9; this.k = P.dead ? 0 : Math.max(0, this.k - dt / 2); this.near += (0 - this.near) * Math.min(1, 4 * dt); this.m = this.near; return; }
    if ((this.askT -= dt) <= 0) {          // (ten times a second: at 300 m/s that is a point every 30 m)
      this.askT = 0.1; this.base = J.land(P.pos.x, P.pos.z); const up = P.pos.y - this.base; this.want = up < HEAT.high * 1.6 ? this.field(P.pos.x, P.pos.z) * clamp(1 - (up - HEAT.high) / (0.6 * HEAT.high), 0, 1) : 0; this.low = up < HEAT.high; this.close = clamp(1 - 0.45 * (up - HEAT.full) / (HEAT.high - HEAT.full), 0.55, 1);
    }
    this.near += ((this.want ?? 0) - this.near) * Math.min(1, 5 * dt); this.m = this.near;
    const inside = this.low && this.want > HEAT.need; if (inside) { this.inT += dt; this.outT = 0; } else { this.outT += dt; if (this.outT > HEAT.out) this.inT = 0; }
    const was = this.hid; this.hid = inside ? this.hid || this.inT > HEAT.inn : this.hid && this.outT < HEAT.out;
    if (this.hid && !was) { this.long = 0; J.hidden?.(true); if (!this.told) { this.told = 1; J.tell.toast('They can\'t see you over the lava', 'good'); } } else if (was && !this.hid) J.hidden?.(false);
    if (this.hid) this.long += dt;
    // warm, warmer, off again
    const before = this.k; if (inside) this.k = Math.min(1, this.k + this.rate * this.close * dt / HEAT.warm[L]); else this.k = Math.max(0, this.k - dt / HEAT.cool[L]); this.top = Math.max(this.top, this.k);
    if (this.k > 0.25 && inside) { this.tickT -= dt; if (this.tickT <= 0) { this.tickT = 0.62 - 0.5 * this.k; J.tell.beep?.(this.k > 0.72 ? 1240 : 900, 0.022, 0.05 + 0.09 * this.k, 'triangle'); } } else this.tickT = 0;
    if (this.k > 0.68 && before <= 0.68 && this.told < 2) { this.told = 2; J.tell.toast('Getting hot: off the lava in a second', 'bad'); }
    if (this.k >= 1) {
      if (before < 1) { J.tell.beep?.(420, 0.3, 0.16, 'sawtooth'); if ((this.burnT ?? -99) < J.t - 6) J.tell.toast('You\'re burning: get off the lava', 'bad'); this.burnT = J.t; J.burning?.(); }
      if ((this.hurtT -= dt) <= 0) { this.hurtT = 0.5; P.fireT = Math.max(P.fireT ?? 0, C.now + 4); C._hurt(HEAT.hurt[L] * 0.5 * this.rate, 'heat'); }          // (fireT: the fight's own "Taking fire" is not what this is)
    } else this.hurtT = 0;
    if (this.k > 0.05 && !this.asked && globalThis.document?.body && !globalThis.process?.versions?.node) { this.asked = true; import('./heat-show.js').catch(e => { this.asked = false; console.warn('What the heat shows did not come:', e); }); }
  }
  // the light it throws up at his wings and on the ground by him (src/moment.js asks once a frame for the strongest thing that burns near him)
  lend(M, eye) { const k = this.near; if (k < 0.04) return; const p = this._at ??= eye.clone(), up = Math.max(12, eye.y - this.base), I = 30000 * k * Math.min(1, 140 / up); p.set(eye.x, this.base - 6, eye.z); M._try(p, 9000, I, I * 0.30, I * 0.055, eye); }
  release() { if (this.C.heat === this) this.C.heat = null; this.hid = false; }
}
