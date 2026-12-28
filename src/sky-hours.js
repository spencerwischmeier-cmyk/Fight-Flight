// Time that passes: in a long flight the low suns move. Dusk's sinks until, seen from low down, it all but touches the sea; dawn's
// and the mist's climb; the evening after rain draws in. Ten minutes from one end to the other, so slow that nobody sees it move.
//
// It is the slow change of sky (sky-change.js) over again, from a sky to its own later hour (LATE): the table of sky colours, the
// sun's place and strength, the light on clouds, land and aircraft, the lamps, and the shadows the hills throw all go over together.
// The clouds, the sea and the picture's grade are the same at both ends. The reflections keep their picture and only their strength follows.
//
// The clock is the flight's own: it stands still while the game is paused and begins again with each flight. scenery.js makes one.
// What it costs: once a second a few sums, every fifth second the table mixed and sent (128 x 64), every other second the shadows
// of one island or one town. Nothing under a sky that has no later hour. tools/skyhourstest.node.mjs checks it.
import * as THREE from 'three';
import { mixLook } from './sky-change.js';

export const LONG = 600;                                               // seconds from the sky as it is to its later hour
// The later hour: how many degrees the sun has moved (`up`), how much stronger it is (it would grow darker faster than a fight can bear), and what else is not the same
export const LATE = {
  dusk: { up: -0.8, more: 1.2, lamps: 0.85, landAmb: 1.15, landSun: 1.15 },
  rainbow: { up: -1.8, more: 1.12, lamps: 0.6, landAmb: 1.1 },
  front: { up: -3, more: 1.15, lamps: 0.8 },
  dawn: { up: 3, more: 1, lamps: 0.2 },
  mist: { up: 3, more: 1, lamps: 0.35 },
};
export function lateOf(name, p) {
  const l = LATE[name]; if (!l) return null;
  const { up, more, ...rest } = l;
  return { ...p, ...rest, el: p.el + up, E0: p.E0 * more };
}
export const keyOf = name => `${name} late`;
const bright = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

// `o`: { atmo, world, skies, late (their later hours, by name), light (called with the mixed preset: the land's light and the lamps),
//   ready (is a sky's later hour worked out?), parts (how many things carry the hills' shadows), shade (part, name, k: lay them on one) }
export class Hours {
  constructor(o) {
    this.o = o; this.name = null; this.k = 0; this.last = -1; this.sunAt = -9; this.tabled = -9; this.shadedAt = -9; this.part = 0;
    this.spent = new Map();                                            // seconds flown under each sky in this flight
    this.look = {}; this.lut = null; this.half = null; this.amb = { ambSky: [0, 0, 0], ambHorizon: [0, 0, 0], ambZenith: [0, 0, 0] };
  }
  // another sky is up, exactly as its preset has it (or the same one afresh)
  sky(name) { this.name = name; this.k = 0; this.sunAt = -0.4; this.tabled = this.shadedAt = -9; this.part = 0; }      // (its first step after half a second, not in a flight's first frame, which is the longest there is: a thousandth part of the way)
  // a new flight: true if the sky has moved on and has to be put back
  begin() { this.spent.clear(); return this.k > 0; }
  // as if so many seconds had been flown under this sky, all of it at once (staged pictures, photo mode, tests)
  to(seconds) { this.spent.set(this.name, seconds); if (!this.o.ready(this.name)) return false; this._put(Math.min(1, seconds / LONG), true); for (let i = 0; i < this.o.parts; i++) this.o.shade(i, this.name, this.k); return true; }
  again() { if (this.k > 0) this._put(this.k, true); }

  // once a drawn frame; `flying`: false on the title screen, in the hangar and while the weather is turning
  step(time, flying) {
    const dt = Math.min(0.5, Math.max(0, time - this.last)); this.last = time;
    if (!flying || !dt || !this.o.late[this.name]) return;
    const s = (this.spent.get(this.name) ?? 0) + dt; this.spent.set(this.name, s);
    if (!this.o.ready(this.name)) return;
    // (worked out late, or back under this sky after another: what is owed is caught up with over a few seconds)
    const k = Math.min(1, s / LONG, this.k + 0.01);
    if (k <= this.k || s - this.sunAt < 1) return;
    this.sunAt = s;
    const table = s - this.tabled >= 5 + 4 * (this.o.world?.spare ?? 0) || k - this.k > 0.003; if (table) this.tabled = s;
    this._put(k, table);
    if (s - this.shadedAt >= 2) { this.shadedAt = s; this.part = (this.part + 1) % this.o.parts; this.o.shade(this.part, this.name, k, true); }
  }
  _put(k, table) {
    const { atmo, world, skies, late } = this.o, a = skies[this.name], b = late[this.name], A = atmo.kept.get(this.name), B = atmo.kept.get(keyOf(this.name)), look = mixLook(a, b, k, this.look);
    if (!A || !B) return;
    this.k = k;
    const el = A.el + (B.el - A.el) * k, az = A.az;
    atmo.sunElevation = el; atmo.E0 = look.E0; atmo.sunDir.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
    for (const n in this.amb) { for (let i = 0; i < 3; i++) this.amb[n][i] = A[n][i] + (B[n][i] - A[n][i]) * k; atmo[n] = this.amb[n]; }
    if (table || atmo.lutData !== this.lut) {
      const lut = this.lut ??= new Float32Array(A.lut.length), half = this.half ??= new Uint16Array(A.lut.length), p = A.lut, q = B.lut, h = THREE.DataUtils.toHalfFloat;
      for (let i = 0; i < p.length; i++) if ((i & 3) < 3) half[i] = h(Math.min(60000, lut[i] = p[i] + (q[i] - p[i]) * k)); else { lut[i] = 1; half[i] = 15360; }
      atmo.lutData = lut; atmo.half = half; atmo.texture.image.data = half; atmo.texture.needsUpdate = true;
    }
    world.applyAtmosphere(look, true);
    look.env = a.env * bright(this.amb.ambSky) / bright(A.ambSky);
    this.o.light(look);
  }
  // The sky as it stands, for a change of weather that begins at this hour: { A (what atmosphere.js keeps of a sky), look (its preset) }; null if it has not moved
  here() {
    if (!(this.k > 0)) return null;
    const a = this.o.atmo, amb = this.amb;
    return { A: { lut: this.lut.slice(), half: this.half.slice(), el: a.sunElevation, az: a.sunAzimuth, ambSky: [...amb.ambSky], ambHorizon: [...amb.ambHorizon], ambZenith: [...amb.ambZenith] },
      look: { ...structuredClone(this.look), cloud: this.o.skies[this.name].cloud } };
  }
}
