// Ash one can fly into (act 6; SMOKE, round 43): banks and curtains of it that drift with the wind. Plain numbers, runs in Node; what is seen of a bank is a plume of the mountain's (src/eruption-look.js), and inside it the falling and the
// closed-in air are the storm's (Storm.ash).
//   game.scenery.ash(x, y, z)          how thick it is there, 0 to 1 (the WORLD's metres). 0 everywhere unless a mission has asked for ash
//   game.scenery.ashes.ask(on)         a mission asks for it (and it is gone by itself as the flight ends): from then on ash bites
//   game.scenery.ashes.bank({ x, z, y, long, high, wide, k, pale })   a bank from there down the wind: so long, so high its back stands over y, so wide; gives back an object: .k may change, .end()
//   game.scenery.ashes.clear()
// What it does to him: locks reach a third as far; after 8 s in thick ash the engine coughs (thrust 70 %, a word, a sound), back 4 s after he is out of it. Whatever flies as Clinker (e.ashproof) minds none of it.
import { near, riseOf, driftOf, wideOf } from './eruption.js';
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const COUGH = 8, CLEAR = 4;
export class Ashes {
  constructor(V) { this.V = V; this.asked = false; this.banks = []; this.over = 0; this.thick = 0; this.time = 0; this.coughs = false; this.clean = 0; this.told = 0; }
  ask(on = true) { this.asked = on; if (!on) this.clear(); }
  clear() { for (const b of this.banks) b.end(); this.banks.length = 0; }
  bank({ x, z, y = 0, long = 3600, high = 420, wide = 420, k = 1, pale = 0.12 } = {}) {
    const wind = 9, life = long / wind, s = this.V.steam({ x, z, y, high, slow: 16, wind, hold: 6, r0: wide * 0.55, grow: 0.10, spread: wide * 0.5 / long, pale, life, k, heat: 0, ash: true, soft: 1.25 }); s.t0 = this.V.t - life * 0.98; this.banks.push(s); return s;
  }
  // (0 to 1: 1 in the heart of a bank)
  at(x, y, z) {
    if (!this.asked) return 0; let k = this.over; const V = this.V, W = V.wind;
    for (const s of this.banks) { if (s.k < 0.05 || V.t > s.t1) continue; const dx = near(x - s.x), dz = near(z - s.z), a = dx * W.x + dz * W.z, b = Math.abs(dz * W.x - dx * W.z); if (a < -s.r0 * 1.6 || b > s.r0 * 4) continue;
      let lo = 0, hi = Math.min(s.life, V.t - s.t0); for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; if (driftOf(s, m) < a) lo = m; else hi = m; } const age = (lo + hi) / 2, w = wideOf(s, age), up = y - s.y - riseOf(s, age); k = Math.max(k, Math.min(1, s.k) * smooth(1.05, 0.65, Math.hypot(b, up, a - driftOf(s, age)) / w) * smooth(1, 0.8, age / s.life)); }
    for (const B of V.blows) k = Math.max(k, V.plumeAt(B.P, B.t0, B.stop, B.x, B.y, B.z, { x, y, z }));
    return k;
  }
  // Once a step for the player: what it is where he flies, and his engine. tell('cough' | 'clear')
  fly(dt, flight, combat, tell) {
    const p = flight.pos, k = this.asked ? this.at(p.x, p.y, p.z) : 0; this.thick += (k - this.thick) * Math.min(1, dt * 3); if (combat) combat.ash = this.thick < 0.02 ? 0 : this.thick;
    if (k > 0.45) { this.time += dt; this.clean = 0; if (this.time > COUGH && !this.coughs) { this.coughs = true; tell?.('cough'); } } else { this.clean += dt; if (this.clean > CLEAR) { if (this.coughs) tell?.('clear'); this.coughs = false; this.time = 0; } else this.time = Math.max(0, this.time - dt * 0.5); }
    const want = this.coughs ? 0.70 : 1; flight.choke = flight.choke === undefined ? want : flight.choke + (want - flight.choke) * Math.min(1, dt * 2); if (!this.coughs && flight.choke > 0.995) flight.choke = 1; return k;
  }
  reset(flight, combat) { this.ask(false); this.over = 0; this.thick = this.time = this.clean = 0; this.coughs = false; if (flight) flight.choke = 1; if (combat) combat.ash = 0; }
}
