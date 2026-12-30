// The wind of the Charterlands: one for everybody (leaves, smoke, barley, paper, mist all lean the same way). Pure numbers, no page.
//   import { WIND } from './wind.js';          (from src/areas: '../wind.js')
//   WIND.x, WIND.z   metres a second it blows toward (x east, z south);  WIND.gust  0 to 1, how hard just now;  WIND.t  its clock
//   WIND.uWind.value (a Vector4-like {x, y, z, w}: toward east, toward south, gust, clock)  for a shader's uniform:  uniforms.uWind = WIND.uWind
//   WIND.set(x, z, secs)   blow so from now on, over so many seconds (a mission turns it);  WIND.at(sky)  what a sky's name brings
// It is moved once a frame by src/areas/charter-air.js on the page, and by the mission in Node; twice in a frame does no harm (`tick` by the clock given).
export const BLOWS = { frontdoor: [2.2, 0.8], grindstone: [3.5, 1.2], breezy: [9.5, 3.2], greensky: [7, -4], payday: [2.6, 1], harvestmoon: [1.2, 0.4], firstfrost: [0.2, 0.1], curfew: [0.8, 0.3], firstgold: [1.4, 0.4], bigsky: [4, 1.6], laststorm: [8, 2], goldenend: [2.4, 0.8] };
class V4 { constructor() { this.x = 3; this.y = 1; this.z = 0.4; this.w = 0; } }
export const WIND = {
  x: 3, z: 1, gust: 0.4, t: 0, to: [3, 1], over: 0, uWind: { value: new V4() },
  set(x, z, secs = 4) { this.to[0] = x; this.to[1] = z; this.over = Math.max(0.01, secs); if (secs <= 0) { this.x = x; this.z = z; } },
  at(sky) { const b = BLOWS[sky]; if (b) this.set(b[0], b[1], 0); return !!b; },
  update(dt) {
    this.t += dt; const k = Math.min(1, dt / Math.max(dt, this.over || dt)); if (this.over > 0) { this.x += (this.to[0] - this.x) * k; this.z += (this.to[1] - this.z) * k; this.over -= dt; if (this.over <= 0) { this.over = 0; this.x = this.to[0]; this.z = this.to[1]; } }
    const t = this.t; this.gust = 0.5 + 0.28 * Math.sin(t * 0.43) + 0.22 * Math.sin(t * 1.13 + 1.7 * Math.sin(t * 0.21)); const u = this.uWind.value; u.x = this.x; u.y = this.z; u.z = this.gust; u.w = t;
  },
};
