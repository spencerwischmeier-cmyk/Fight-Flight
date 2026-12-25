// A low run: radars that must not get a good look at the jet, and the sites they would wake.
//
// Fly high (over `high` metres above the sea or the ground) and any radar with a clear line to the jet, out to
// `far`, finds it in a couple of seconds. Stay low and only one close by (`reach`) can see it at all, and that one
// takes several seconds to be sure: cross the edge of its beam or put a hill between and it loses the jet again.
// Sums only, no page: the wiring is in src/missions.js. A radar that is sure wakes the sites of its own post.
export const BEAM = { high: 150, reach: 2600, far: 8000, quick: 2.6, slow: 6, fade: 7 };
const HARD = { easy: 0.7, normal: 1, hard: 1.35 };       // how quickly a radar makes up its mind, by the level

export class Watch {
  // sees(radar): is there a clear line from it to the jet? It is asked about each radar four times a second.
  constructor(sees = () => true, level = 'normal', beam = {}) {
    this.b = { ...BEAM, ...beam }; this.sees = sees; this.rate = HARD[level] ?? 1;
    this.m = 0;                  // how sure they are: 0 nothing, 1 found
    this.in = null;              // the radar whose beam the jet is in, or null
    this.above = false;          // over the height
    this.rest = 0;               // seconds for which nobody looks (the start, or back in the air after being shot down)
    this._t = 0;
  }
  // Once a frame. y: metres above the ground or sea. radars: [{ x, z, live, clear }], x and z as metres off from the
  // jet; `clear` is this file's own (the last answer from sees). Returns the radar that has just found the jet.
  update(dt, y, radars) {
    const b = this.b, up = y > b.high;
    this.above = up;
    const ask = (this._t -= dt) <= 0;
    if (ask) this._t = 0.25;
    this.in = null;
    let most = 0;
    for (const r of radars) {
      if (!r.live) continue;
      const d = Math.hypot(r.x, r.z), out = up ? b.far : b.reach;
      if (d > out) { r.clear = false; continue; }
      if (ask) r.clear = !!this.sees(r);
      if (!r.clear) continue;
      // (a little over the height is a warning, a lot is found out: a quarter of the pace just above it, all of it 150 m higher)
      const w = up ? Math.min(1, 0.25 + 0.75 * (y - b.high) / 150) / b.quick : (1 + 0.8 * (1 - d / b.reach)) / b.slow;        // (low and right on top of it, nearly twice as quick)
      if (w > most) { most = w; this.in = r; }
    }
    if ((this.rest -= dt) > 0) { this.m = 0; this.in = null; return null; }
    if (!this.in) { this.m = Math.max(0, this.m - dt / b.fade); return null; }
    this.m += most * this.rate * dt;
    if (this.m < 1) return null;
    this.m = 0;
    return this.in;
  }
}

// A site that is asleep: the same site, with no reach. It neither aims nor fires until it is given its own numbers
// back. (Each site carries its own `k`, so the fight need know nothing of this.)
const asleep = new Map();
export function sleep(e) {
  if (!(e.k.gunRange || e.k.mslRange || e.k.flakRange)) return;
  let k = asleep.get(e.k);
  if (!k) asleep.set(e.k, k = { ...e.k, gunRange: 0, flakRange: 0, mslRange: 0, awake: e.k });
  e.k = k;
}
export function wake(e) { if (e.k.awake) { e.k = e.k.awake; e.hot = true; } }
export const dozing = e => !!e.k?.awake;
