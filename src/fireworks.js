// Fireworks (act 7): every shell as plain numbers: where it climbs from, where and when it opens, what kind it is, its colours, how long it burns, and what light it throws just now. What is seen of it is src/fireworks-look.js
// (three draws: the stars, the same upside down in the bay, the smoke). Runs in Node: the mission asks it what is lit.
//
//   F.shell({ x, z, y = 3, dx = 0, dz = 0, high = 420, kind = 'chrys', c1, c2, r = 150, life, climb, in: 0 })   one shell (the WORLD's metres; dx, dz: how far aside it opens; r: how wide it gets; `in`: seconds until it leaves); gives it back
//   F.play(list)          a programme: [[seconds, shell], ...], sorted; F.clear()
//   F.bright(p)           how much light of theirs falls on a place, 0 to 1 (1: a great burst right by it)
//   F.on(fn)              fn('up' | 'burst', shell); gives back a function that takes it off again
//   F.lights              the strongest that burn now: [{ x, y, z, k, c: [r, g, b] }] four of them, k 0 when it is out (one list, written over)
//   F.update(dt)          by the fight's clock
// Kinds: chrys (a ball of long trails that changes colour), willow (gold that hangs and comes down slowly), ring, strobe (white points that twinkle on and off), peony (a ball without trails), palm (a dozen thick gold arms),
// crackle (ends in small white sparks), mine (a fan thrown up from the barge itself).
export const KINDS = { chrys: 0, willow: 1, ring: 2, strobe: 3, peony: 4, palm: 5, crackle: 6, mine: 7 };
const LIFE = { chrys: 3.0, willow: 6.4, ring: 2.6, strobe: 4.6, peony: 2.3, palm: 3.8, crackle: 3.6, mine: 2.2 }, DRAG = { chrys: 1.5, willow: 1.15, ring: 1.5, strobe: 1.5, peony: 1.7, palm: 1.0, crackle: 1.6, mine: 0.7 };
export const RED = [1.0, 0.13, 0.07], GOLD = [1.0, 0.58, 0.20], GREEN = [0.18, 1.0, 0.28], BLUE = [0.22, 0.42, 1.0], VIOLET = [0.70, 0.22, 1.0], WHITE = [1.0, 0.93, 0.82], ROSE = [1.0, 0.28, 0.46], AMBER = [1.0, 0.40, 0.08], CYAN = [0.20, 0.85, 1.0];
export const SLOTS = 18;
/** the eight barges of Founders' Night in the bay, west to east: [x, z] in metres from the country's middle */
export const BARGES = [[-3600, 1500], [-2700, 1900], [-1800, 2150], [-900, 2280], [0, 2280], [900, 2150], [1800, 1900], [2700, 1500]];
const dist = (a, b, c) => Math.sqrt(a * a + b * b + c * c), near = d => d - 65536 * Math.round(d / 65536);
export class Fireworks {
  constructor() { this.t = 0; this.slots = Array.from({ length: SLOTS }, (_, i) => ({ i, on: false, x: 0, y: 0, z: 0, x0: 0, y0: 0, z0: 0, t0: 0, climb: 2, kind: 'chrys', r: 150, life: 3, drag: 1.5, c1: GOLD, c2: GOLD, seed: 0, open: false, great: false })); this.waiting = []; this.list = null; this.at = 0; this.t1 = 0; this.ears = new Set(); this.lights = Array.from({ length: 4 }, () => ({ x: 0, y: 0, z: 0, k: 0, c: WHITE })); this.count = 0; this.sheer = 1; this.crowd = 0; this.cheer = 0; }          // (crowd, cheer: the people on the waterfront and their small lights, 0 to 1)
  on(fn) { this.ears.add(fn); return () => this.ears.delete(fn); }
  _tell(what, s) { for (const f of this.ears) f(what, s); }
  shell(o) {
    let s = this.slots.find(q => !q.on); if (!s) { s = this.slots.reduce((a, b) => ((this.t - a.t0) / a.life > (this.t - b.t0) / b.life ? a : b)); if (this.t < s.t0 + 0.5 * s.life) { this.waiting.push({ at: this.t + 0.3, o }); return null; } }
    const kind = o.kind ?? 'chrys', high = o.high ?? 420, climb = kind === 'mine' ? 0.05 : o.climb ?? 1.3 + high / 330;
    Object.assign(s, { on: true, open: false, kind, x0: o.x, y0: o.y ?? 3, z0: o.z, x: o.x + (o.dx ?? 0), y: kind === 'mine' ? (o.y ?? 3) + 4 : high, z: o.z + (o.dz ?? 0), climb, t0: this.t + (o.in ?? 0) + climb, r: o.r ?? 150, life: o.life ?? LIFE[kind], drag: DRAG[kind], c1: o.c1 ?? GOLD, c2: o.c2 ?? o.c1 ?? GOLD, seed: (this.count = (this.count + 1) % 997) / 997, great: !!o.great, tag: o.tag ?? null });
    this._tell('up', s); return s;
  }
  play(list) { this.list = list; this.at = 0; this.t1 = this.t; }
  clear() { for (const s of this.slots) s.on = false; this.list = null; this.waiting.length = 0; for (const l of this.lights) l.k = 0; this._tell('clear', null); }
  // how brightly a shell burns, 0 to 1 and a little over, `u` seconds after it has opened
  static glow(s, u) { if (u < 0 || u > s.life) return 0; const f = Math.exp(-u * 7), v = u / s.life; return f * 1.2 + (s.kind === 'willow' ? 0.55 : s.kind === 'strobe' ? 0.45 : 0.85) * Math.min(1, u * 12) * (1 - v) * (1 - v * v); }
  update(dt) {
    this.t += dt; const t = this.t; if (this.list) while (this.at < this.list.length && t - this.t1 >= this.list[this.at][0]) this.shell(this.list[this.at++][1]);
    for (let i = this.waiting.length - 1; i >= 0; i--) if (t >= this.waiting[i].at) { const w = this.waiting[i]; this.waiting.splice(i, 1); this.shell(w.o); }
    const L = this.lights; for (const l of L) l.k = 0;
    for (const s of this.slots) { if (!s.on) continue; const u = t - s.t0; if (u >= 0 && !s.open) { s.open = true; this._tell('burst', s); } if (u > s.life) { s.on = false; continue; } if (u < 0) continue;
      const k = Fireworks.glow(s, u) * (s.r / 150) ** 2 * (s.great ? 1.6 : 1); let to = L[0]; for (const l of L) if (l.k < to.k) to = l; if (k > to.k) { to.x = s.x; to.y = s.y - 6 * u * u * 0.3; to.z = s.z; to.k = k; to.c = u / s.life > 0.45 ? s.c2 : s.c1; } }
  }
  bright(p) { let b = 0; for (const l of this.lights) if (l.k > 0) { const d = dist(near(p.x - l.x), p.y - l.y, near(p.z - l.z)); b += l.k / (1 + (d / 420) ** 2); } return Math.min(1, b); }
  get open() { let n = 0; for (const s of this.slots) if (s.on && s.open && this.t - s.t0 < 0.8 * s.life) n++; return n; }          // (how many are to be seen just now)
  get burning() { for (const s of this.slots) if (s.on) return true; return !!this.list && this.at < this.list.length; }
  // the light on his wings (src/moment.js asks once a frame)
  lend(M, eye) { const p = this._v ??= eye.clone(); for (const l of this.lights) if (l.k > 0.03) { const I = 95000 * l.k; p.set(eye.x + near(l.x - eye.x), l.y, eye.z + near(l.z - eye.z)); M._try(p, 26000, I * Math.max(0.3, l.c[0]), I * l.c[1], I * l.c[2], eye); } }
}
