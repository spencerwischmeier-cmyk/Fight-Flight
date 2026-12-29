// The air of high mountains, as he feels it (SKY, round 36). Two things, and both only where a country has put one of these on `game.scenery.air` (the Highstair: src/areas/peaks-air.js); everywhere else `flight.air` is null and
// the aircraft flies as it always has.
//
//   wind    it blows one way over the whole country and has to go up and over every ridge. On the side it comes from it lifts him (as much as 28 m/s, with the stick left alone); behind the ridge it presses him down, half as hard. A
//           lift is there for whoever looks for it: a third of what his own climb does, without the speed a climb costs. Never a punishment: no sink below 160 m over the ground nor where the land ahead stands as high as he does, none of either
//           under 60 m, and it never pushes sideways, so it never carries him into a wall.
//   thin    from 2,600 m up the wings have less to hold on to: turns grow wider, by a fifth at 3,600 m and no more above that. His alone; what others do up there is their mission's business (`at(x, y, z)` says how it is anywhere).
//
// Plain numbers, no three.js: tools/highairtest.node.mjs flies through it. x and z are the WORLD's metres.
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const WAY = [0.921, 0.390];                         // which way it blows (x, z): the way the clouds lean
export const LIFT = 28, SINK = 14, WIDER = 1.2, THIN = [2600, 3600];
export class HighAir {
  // `heightAt(x, z)`: metres of ground; `strong()`: how hard it blows under this sky, 0 to 1; `tell(what)`: the first time he meets it in a flight, 'lift' or 'thin' (gives false if it is no moment for it)
  constructor(heightAt, { strong = () => 1, tell = null } = {}) { this.h = heightAt; this.strong = strong; this.tell = tell; this.lift = 0; this.thin = 0; this.turn = 1; this.k = 0; this.look = 0; this.want = 0; this.held = 0; this.told = new Set(); this._o = { lift: 0, thin: 0 }; }
  begin() { this.lift = this.want = this.held = this.look = 0; this.told.clear(); }
  // metres a second up (under 0: down), and how thin the air is, 0 to 1
  at(x, y, z, out = {}) {
    const h = this.h, [wx, wz] = WAY, g = h(x, z), up = y - g; out.thin = smooth(THIN[0], THIN[1], y); out.lift = 0;
    if (up < 60 || up > 2400) return out;
    // how steeply the land rises the way the wind goes: here and a little way before and behind, for the air does not follow every rock
    const rise = (h(x + wx * 420, z + wz * 420) + h(x + wx * 150, z + wz * 150) - h(x - wx * 150, z - wz * 150) - h(x - wx * 420, z - wz * 420)) / 1140;
    const s = clamp(rise / 0.62, -1, 1); if (Math.abs(s) < 0.04) return out;
    const high = Math.exp(-Math.max(0, up - 180) / 560);
    out.lift = (s > 0 ? LIFT * s * smooth(60, 130, up) : SINK * s * smooth(160, 330, up)) * high * this.strong(); return out;
  }
  // once a step of the flight: carries him, and says how wide his turns are (`turn`, times his own)
  move(f, dt) {
    if ((this.look -= dt) <= 0) {      // (asked eight times a second: the wind has no edges)
      this.look = 0.12; const p = f.pos, o = this.at(p.x, p.y, p.z, this._o); let l = o.lift;
      if (l < 0) { const way = f.forward, far = f.speed * 3; if (this.h(p.x + way.x * far, p.z + way.z * far) > p.y - 160 || this.h(p.x + way.x * far * 0.5, p.z + way.z * far * 0.5) > p.y - 160) l = 0; }      // (never toward a wall)
      if (f.rocky || f.stalled && l < 0) l = 0; this.want = l; this.thin = o.thin;
    }
    this.lift += (this.want - this.lift) * (1 - Math.exp(-1.5 * dt)); if (Math.abs(this.lift) < 0.05 && !this.want) this.lift = 0;
    this.turn = 1 - (1 - 1 / WIDER) * this.thin; this.k = Math.abs(this.lift) / LIFT;
    const up = this.lift * dt; f.pos.y += up;
    if (this.tell) { this.held = this.lift > 13 ? this.held + dt : 0; if (this.held > 0.8) this._say('lift'); else if (this.thin > 0.55) this._say('thin'); }
  }
  _say(what) { if (!this.told.has(what) && this.tell(what) !== false) this.told.add(what); }      // (false: not now, somebody else is speaking)
}
