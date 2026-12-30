// The people's lights (act 7, mission 68): flashlights, head lamps, lamps off boats, by the thousand, from roofs, streets and the water, each of which turns after somebody in the air; where enough of them cross he shines, and
// whoever shines can be seen and shot at in the Hush (`e.shone`, src/hush.js). Plain numbers here (runs in Node); what is seen is src/people-lights-look.js: one draw.
//
//   const P = new PeopleLights(spots)      spots: Float32Array, four numbers a lamp: x, y, z (metres from the country's middle), its dice 0 to 1. None said: spotsOf(), from the city's own plan
//   P.spread = { x, z, r }                 who takes part: all lamps nearer than r to that place (soft over 150 m)
//   P.k                                    and of those what share, 0 to 1 (the ones with the lowest dice first: at 0.0005 it is one)
//   P.follow(list)                         whom they look for: aircraft { pos, alive } in the WORLD's metres, six at most; it lags a third of a second behind them
//   P.shine(p)                             how much light a place in the air gets, 0 to 1 (1: from forty lamps near by)
//   P.need                                 how many near lamps make him shine (none said: half of those that burn, 26 at the most: when there's only one, one is enough)
//   P.update(dt, mid)                      mid: { x, z } the world's metres of the country's middle (32768, 32768), in his own lap
import { BLOCKS, AVENUES, shore } from './areas/city-plan.js';
export const AIMS = 6, REACH = 1900;
const W = 65536, near = d => d - W * Math.round(d / W), clamp = (x, a, b) => (x < a ? a : x > b ? b : x), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// where people stand: on the roofs of the city, at the sides of the avenues, on boats in the bay. The same every time
export function spotsOf(n = 3400) {
  let s = 77; const die = () => (s = (s * 16807) % 2147483647) / 2147483647, out = new Float32Array(n * 4), lots = [...BLOCKS.stacks.map(l => [l, 1]), ...BLOCKS.glasshouse.map(l => [l, 1]), ...BLOCKS.oldwater.map(l => [l, 1])];
  for (let i = 0; i < n; i++) {
    let x, y, z; const q = die(); if (q < 0.66) { const [l] = lots[Math.floor(die() * lots.length)], c = Math.cos(l.a ?? 0), t = Math.sin(l.a ?? 0), u = (die() * 1.7 - 0.85) * l.w, v = (die() * 1.7 - 0.85) * l.d; x = l.x + u * c - v * t; z = l.z + u * t + v * c; y = 12 + l.high * (die() < 0.72 ? 1 : 0.15 + 0.8 * die()) + 1.5; if (y < 10 + l.high) { x = l.x + c * l.w * (die() < 0.5 ? -1 : 1) * 1.01 - v * t; z = l.z + t * l.w * (die() < 0.5 ? -1 : 1) * 1.01 + v * c; } }
    else if (q < 0.86) { const A = AVENUES[Math.floor(die() * 6)], u = die(), side = (die() < 0.5 ? -1 : 1) * (A.wide / 2 - 14 - 30 * die()), ns = A.x0 === A.x1; x = A.x0 + (A.x1 - A.x0) * u + (ns ? side : 0); z = A.z0 + (A.z1 - A.z0) * u + (ns ? 0 : side); y = 14; }
    else { for (let k = 0; k < 20; k++) { x = -6600 + 11800 * die(); z = -300 + 3000 * die() * die(); if (shore(x, z) > 60) break; } y = 4; }
    out[i * 4] = x; out[i * 4 + 1] = y; out[i * 4 + 2] = z; out[i * 4 + 3] = (i + 0.5) / n;          // (its dice are its number: "the first forty")
  }
  return out;
}
export class PeopleLights {
  constructor(spots = spotsOf()) { this.spots = spots; this.n = spots.length / 4; this.spread = { x: -1500, z: -3000, r: 0 }; this.k = 0; this.need = null; this.aims = Array.from({ length: AIMS }, () => ({ x: 0, y: 0, z: 0, on: 0, k: 0, e: null })); this.t = 0; this.askT = 0; this.who = []; this.bright = 1; }
  follow(list) { this.who = list; }
  // the first `n` of them are whoever stands nearest to a place, the very first the nearest of all (so that it begins there and grows from there)
  first(x, z, n = 60) { const S = this.spots, L = Array.from({ length: this.n }, (_, i) => [Math.hypot(S[i * 4] - x, S[i * 4 + 2] - z), i]).sort((a, b) => a[0] - b[0]).slice(0, n * 3), pick = [L[0], ...L.slice(1).filter((_, k) => k % 3 === 0)].slice(0, n), T = S.slice(), in1 = new Set(pick.map(q => q[1])), rest = []; for (let i = 0; i < this.n; i++) if (!in1.has(i)) rest.push(i); [...pick.map(q => q[1]), ...rest].forEach((from, to) => { for (let c = 0; c < 3; c++) S[to * 4 + c] = T[from * 4 + c]; }); return this; }
  isOn(i) { const S = this.spots, o = i * 4, q = this.spread; return S[o + 3] < this.k && Math.hypot(S[o] - q.x, S[o + 2] - q.z) < q.r; }
  // (p: metres from the country's middle)
  _shine(x, y, z) { const S = this.spots, q = this.spread, top = Math.min(this.n, Math.ceil(this.k * this.n)); let sum = 0; if (q.r <= 0) return 0; for (let i = 0; i < top; i++) { const o = i * 4, dx = S[o] - x, dz = S[o + 2] - z, d2 = dx * dx + dz * dz; if (d2 > REACH * REACH) continue; const ex = S[o] - q.x, ez = S[o + 2] - q.z; if (ex * ex + ez * ez > q.r * q.r) continue; const dy = y - S[o + 1]; if (dy < 0) continue; const d = Math.sqrt(d2 + dy * dy); sum += 1 - smooth(0.45 * REACH, REACH, d); } return clamp(sum / (this.need ?? clamp(0.5 * this.k * this.n, 0.6, 26)), 0, 1); }
  shine(p) { const m = this.mid ?? { x: 32768, z: 32768 }; return this._shine(near(p.x - m.x), p.y, near(p.z - m.z)); }
  update(dt, mid = null) {
    this.t += dt; if (mid) this.mid = mid; const m = this.mid ?? { x: 32768, z: 32768 }, ask = (this.askT -= dt) <= 0; if (ask) this.askT = 0.15;
    // (each aim keeps its man; a new one takes a free place)
    for (const a of this.aims) if (a.e && (!a.e.alive || !this.who.includes(a.e))) { a.e.shone = 0; a.e = null; }
    for (const e of this.who) if (e.alive && !this.aims.some(a => a.e === e)) { const a = this.aims.find(q => !q.e && q.on < 0.05); if (a) { a.e = e; a.x = near(e.pos.x - m.x) + (Math.random() - 0.5) * 500; a.y = e.pos.y + 150; a.z = near(e.pos.z - m.z) + (Math.random() - 0.5) * 500; a.k = 0; } }
    for (const a of this.aims) {
      const e = a.e; if (e) { const x = near(e.pos.x - m.x), z = near(e.pos.z - m.z), q = Math.min(1, dt / 0.30); a.x += near(x - a.x) * q; a.z += near(z - a.z) * q; a.y += (e.pos.y - a.y) * q; if (ask) a.want = e.self ? 0 : this._shine(a.x, a.y, a.z);          // (self: himself, or a place: beams, and no glow of its own) a.k += ((a.want ?? 0) - a.k) * Math.min(1, dt * ((a.want ?? 0) > a.k ? 1.6 : 1.0)); e.shone = a.k; }
      else a.k = Math.max(0, a.k - dt); a.on += ((e ? 1 : 0) - a.on) * Math.min(1, dt * 1.8);
    }
  }
  release() { for (const a of this.aims) { if (a.e) a.e.shone = 0; a.e = null; a.on = a.k = 0; } this.who = []; this.k = 0; this.spread.r = 0; }
}
