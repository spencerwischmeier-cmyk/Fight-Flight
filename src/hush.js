// The Hush (act 7): where a quarter of Halcyon has gone dark (src/city-light.js), and under some 900 m over it, nobody can lock on anybody, a missile that is after somebody loses him, and of all jets, guns and ships only those are
// marked (box, radar) that are within a gun's reach. What is left is the gun, his eyes, and whatever light somebody points at them. Over a lit quarter, and high up, everything is as ever.
// Every class of the seventh act that is a `Halcyon` (src/mission-halcyon.js) has one, `this.hush`, and need do nothing; whoever never flies over a dark quarter never hears of it.
//
//   .on      he is in it;  .k  how deep, 0 to 1 (eased: the noise on the radar, the crackle)
//   .off     true: there is no Hush (a film, a part of a mission that wants none).   .high: metres over the ground (900)
//   .reach   metres within which a jet is marked all the same (none said: 2,300 / 1,700 / 1,300)
//   .marks   true: the mission's own places stay on the display (Dispatch tells him where they are); false: they go as well
//   .show(e) is somebody seen whatever the dark says? Whoever has light on him: e.shone, 0 to 1 (src/people-lights.js); at 1 he can be locked on too. A class may put its own in its place
//   .dark(p) is a place in the air in the Hush?
//   the class may have hushed(on): he has just gone in, or come out
// Sums only: it runs in Node. What is seen of it is src/hush-show.js, fetched the first time a quarter goes dark. The fight asks `combat.hush` in hidden(), at the player's two kinds of lock, and at a missile that is after him.
export const HUSH = { high: 900, lit: 0.4, reach: { easy: 2300, normal: 1700, hard: 1300 }, inn: 0.35, out: 0.8 };
const _m = {};
export class Hush {
  constructor(J) { this.J = J; this.C = J.C; this.k = 0; this.on = false; this.off = false; this.high = HUSH.high; this.reach = null; this.marks = true; this.askT = 0; this.inT = 0; this.outT = 9; this.was = false; this.told = 0; this.shy = new Set(); this.long = 0; J.C.hush = this; }
  dark(p) { if (this.off || !this.J.lights.dark) return false; const q = this.J.map(p, _m); return this.J.lights.at(q.x, q.z) < HUSH.lit && p.y - this.J.land(p.x, p.z) < this.high; }
  show(e) { return (e.shone ?? 0) > 0.35; }
  // can nobody lock from a to b? (theirs on him, theirs on our friends, his on them: whoever sits in it hides, and whoever sits in it is blind)
  hides(a, b) { return !this.off && this.J.lights.dark && (this.dark(a) || this.dark(b)); }
  // the one he aims at: asked four times a second
  over(e) { if (this.off || (e.shone ?? 0) > 0.95) return false; if (this.on) return true; const F = this._over ??= { e: null, t: 0, on: false }, now = this.J.t; if (F.e === e && now - F.t < 0.25 && now >= F.t) return F.on; F.e = e; F.t = now; return F.on = this.dark(e.pos); }
  update(dt, live = true) {
    const J = this.J, C = this.C, P = C.player; if (C.hush !== this) C.hush = this;
    if ((this.askT -= dt) <= 0) { this.askT = 0.1; this.was = live && !P.dead && this.dark(P.pos); }
    if (this.was) { this.inT += dt; this.outT = 0; } else { this.outT += dt; if (this.outT > HUSH.out) this.inT = 0; }
    const before = this.on; this.on = this.was ? this.on || this.inT > HUSH.inn : this.on && this.outT < HUSH.out; if (!live || this.off || P.dead) this.on = false;
    this.k += ((this.on ? 1 : 0) - this.k) * Math.min(1, dt * (this.on ? 2.2 : 3.5));
    if (this.on !== before) { this.long = 0; if (live && !P.dead) J.tell.boom?.(P.pos, 0.8, this.on ? 'hushWave' : 'lightsOn'); J.hushed?.(this.on); if (this.on && !this.told) { this.told = 1; J.tell.toast('The Hush: no locks, no radar', 'bad'); } } else this.long += dt;
    // who is out of a gun's reach has no box and no blip. (Whoever is unseen for a reason of the mission's own is left alone)
    const far = this.reach ?? HUSH.reach[J.level] ?? 1700, S = this.shy;
    if (this.on) for (const e of C.enemies) { if (!e.alive) { if (S.delete(e)) e.unseen = false; continue; } const mine = S.has(e); if (e.unseen && !mine) continue; const d = e.pos.distanceTo(P.pos), hide = !this.show(e) && d > (mine ? far : far * 1.12); if (hide !== mine) { e.unseen = hide; if (hide) S.add(e); else S.delete(e); } }
    else if (S.size) this._back();
    if (!this.asked && this.k > 0.02 && globalThis.document?.body && !globalThis.process?.versions?.node) { this.asked = true; import('./hush-show.js').catch(e => { this.asked = false; console.warn('What the Hush shows did not come:', e); }); }
  }
  _back() { for (const e of this.shy) e.unseen = false; this.shy.clear(); }
  release() { this._back(); this.on = false; if (this.C.hush === this) this.C.hush = null; }
}
