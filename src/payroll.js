// The Payroll (act 8, mission 75): thirty cars at 110 m/s, dead straight for the Slot, on LAND's points (charter-plan.js). Plain numbers, metres from the country's middle: it runs in Node; it is drawn by src/payroll-look.js (`game.scenery.payroll`).
//   const T = new Payroll({ s, v, want, gone: how many groups are loose already }, told)      told(what, car or group): 'loose' (g), 'open' (car: its roof flies off), 'off' (car: it leaves the rails), 'burst' (car), 'seal' (it has come to rest), 'slot' (the engine is in it)
//   T.s, T.v, T.want: its nose and how fast; T.cars[i] = { kind: 'engine' | 'seal' | 'money' | 'gun', g, x, y, z, a, roll, tip, free, rest }; T.last: the group that hangs on last (1 to 9 the money, 10 the seal's car, 11: nobody left); T.cut(): lets it go; T.pin(out): where its coupling is
//   T.update(dt)      LINE75: { from, to, dx, dz, at(s, side, up, out), along(x, z) -> [s, side] }
import { rail, onRail } from './areas/charter-plan.js';
const R = rail('payroll'), A = R.straight.from, B = R.straight.to, L = Math.hypot(B[0] - A[0], B[1] - A[1]), DX = (B[0] - A[0]) / L, DZ = (B[1] - A[1]) / L, o = {};
export const BIG = 1.85, SIDE = 0, GAP = 2.6, LONG = { engine: 27 * BIG, seal: 20 * BIG, money: 18 * BIG, gun: 18 * BIG };          // (BIG: a line of its own gauge, broad; its picture is drawn in the measure of a common train and made so much larger)
export const LINE75 = {
  r: R, from: R.straight.s, to: R.long, dx: DX, dz: DZ, long: L,
  at(s, side = 0, up = 0, out = {}) { onRail(R, Math.max(0, Math.min(R.long, s)), o); out.x = o.x - o.dz * side; out.z = o.z + o.dx * side; out.y = o.y + up; out.a = Math.atan2(o.dz, o.dx); if (s > R.long) { out.x += o.dx * (s - R.long); out.z += o.dz * (s - R.long); } return out; },
  along(x, z, out = []) { const ex = x - A[0], ez = z - A[1]; out[0] = R.straight.s + ex * DX + ez * DZ; out[1] = -ex * DZ + ez * DX; return out; },
};
// from the engine back: the seal's car, then nine groups; the last one is number 1
export const GROUPS = [['money', 'money', 'money'], ['money', 'gun', 'money'], ['money', 'money', 'money'], ['money', 'gun', 'money'], ['money', 'money', 'money'], ['money', 'gun', 'money'], ['money', 'money', 'money'], ['money', 'gun', 'money'], ['money', 'money', 'money', 'money']];
export class Payroll {
  constructor({ s = R.straight.s, v = 60, want = 110, gone = 0 } = {}, told = null) {
    this.told = told; this.s = s; this.v = v; this.want = want; this.last = Math.min(11, gone + 1); this.cars = []; let off = 0; const add = (kind, g) => { const l = LONG[kind]; this.cars.push({ i: this.cars.length, kind, g, long: l, off: off + l / 2, s: 0, v: 0, side: SIDE, up: 0, x: 0, y: 0, z: 0, a: 0, roll: 0, tip: 0, yaw: 0, free: false, gone: g <= gone && g < 11, rest: false, t: 0, e: null }); off += l + GAP; };
    add('engine', 11); add('seal', 10); for (let g = 9; g > 0; g--) for (const k of GROUPS[g - 1]) add(k, g); this.long = off; this.sway = 0; this._lay();
  }
  get left() { let n = 0; for (const c of this.cars) if (!c.free && !c.gone && c.g < 10) n++; return n; }
  first(g) { return this.cars.find(c => c.g === g); }
  tail() { const g = this.last; let s = this.s; for (const c of this.cars) if (!c.free && !c.gone) s = this.s - c.off - c.long / 2; void g; return s; }
  pin(out = {}, g = this.last) { const c = this.first(g); return LINE75.at((c?.s ?? this.s) + (c?.long ?? 0) / 2 + GAP / 2, SIDE, 2.4, out); }
  cut() { const g = this.last; if (g > 10) return 0; for (const c of this.cars) if (c.g === g) { c.free = true; c.v = this.v; c.t = 0; } this.last = g + 1; this.told?.('loose', g); return g; }
  _lay() { for (const c of this.cars) { if (c.free || c.gone) continue; c.s = this.s - c.off; c.v = this.v; LINE75.at(c.s, SIDE, 0, c); c.roll = 0.006 * Math.sin(this.sway * 5 + c.i * 1.3); } }
  update(dt) {
    this.v += Math.max(-11 * dt, Math.min(9 * dt, this.want - this.v)); this.s += this.v * dt; this.sway += dt; if (this.s > R.long + 40 && !this.in1) { this.in1 = true; this.told?.('slot'); } this._lay();
    for (const c of this.cars) {
      if (!c.free || c.gone || c.rest) continue; const n = c.i - this.first(c.g).i; c.t += dt;
      if (c.g === 10) { c.v = Math.max(0, c.v - (c.v > 30 ? 9 : 5) * dt); c.s += c.v * dt; LINE75.at(c.s, SIDE, 0, c); c.roll = 0.02 * Math.sin(c.t * 7) * Math.min(1, c.v / 40); if (c.v <= 0) { c.rest = true; this.told?.('seal', c); } continue; }
      // it rolls out, sways, leaves the rails one car after another, goes over the bank on its side, and bursts open where it lands
      const at = 3.0 + (2 - n) * 0.5; if (!c.open && c.t > 0.9 + (2 - Math.min(2, n)) * 0.55) { c.open = true; this.told?.('open', c); } if (c.t < at) { c.v = Math.max(0, c.v - 8 * dt); c.s += c.v * dt; LINE75.at(c.s, SIDE, 0, c); c.roll = 0.10 * Math.min(1, c.t) * Math.sin(c.t * 8 + n); continue; }
      const f = c.fall ??= (this.told?.('off', c), { e: (c.g + n) % 2 ? 1 : -1, w: 12 + ((c.i * 7) % 5) * 2.4, vy: 5.2, yaw: ((c.i * 13) % 7 - 3) * 0.16, side: SIDE, up: 0, turn: 0, down: false });
      c.v = Math.max(0, c.v - (f.down ? 24 : 6) * dt); c.s += c.v * dt; f.side += f.e * f.w * (c.v > 4 ? 1 : c.v / 4) * dt; f.vy -= 12 * dt; f.up += f.vy * dt; const low = -5.6 + 1.9; if (f.up < low) { f.up = low; f.vy = 0; if (!f.down) { f.down = true; this.told?.('burst', c); } } LINE75.at(c.s, f.side, f.up, c); if (!f.down) f.turn += f.e * 1.5 * dt; else f.turn += (f.e * 1.45 - f.turn) * Math.min(1, dt * 5); c.roll = f.turn; c.yaw = (c.yaw ?? 0) + f.yaw * Math.min(1, c.v / 30) * dt * 2.2; c.a += c.yaw; c.tip = 0; if (f.down && c.v <= 0.01) c.rest = true;
    }
  }
}
