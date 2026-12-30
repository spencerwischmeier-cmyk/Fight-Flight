// Light from fires on the smoke round them (FIRE, round 17), above all at dusk and night: the foot of a column lit by what burns under
// it, a blast that lights up last minute's smoke, a missile's own trail behind its motor, flares in their threads. The six strongest fires,
// as the eye sees them, are handed to the shaders of puffs and trails (src/effects.js), which add them up once a corner, not once a point:
// next to nothing. The strongest that stands and burns is lent to src/moment.js after dark, which lays it on the sea, the land, the clouds
// and the aircraft as it does a blast's.
//
//   begin(eye)                          each frame, before anything is laid out
//   burn(x, y, z, strength, soft)       a fire that stands or falls and burns (scars.js calls it for each of its fires)
//   finish(C)                           adds blasts, flares and motors, and sends the strongest off
import * as THREE from 'three';
import { blastAt } from './moment.js';

export const LAMPS = 6;
const four = n => Array.from({ length: n }, () => new THREE.Vector4(0, 0, 0, 1)), three = n => Array.from({ length: n }, () => new THREE.Vector3());
export const FIRELIGHT = { uFireAt: { value: four(LAMPS) }, uFireHue: { value: three(LAMPS) } };          // where in the world, and its own size squared; colour times strength (none: 0, and none after it)
export const FIRELIGHT_PARS = /* glsl */`
uniform vec4 uFireAt[${LAMPS}]; uniform vec3 uFireHue[${LAMPS}];
// What the fires lay on smoke at p; way: where from (shorter than 1 where it comes from all round)
vec3 fireOn(vec3 p, out vec3 way) {
  vec3 e = vec3(0.0); way = vec3(0.0); float all = 1e-5;
  for (int i = 0; i < ${LAMPS}; i++) {
    if (uFireHue[i].r <= 0.0) break;
    vec3 d = uFireAt[i].xyz - p; float l2 = dot(d, d) + uFireAt[i].w, k = uFireHue[i].r / l2;
    e += uFireHue[i] / l2; way += d * (k * inversesqrt(l2)); all += k;
  }
  way /= all; return min(e, vec3(3.6, 2.0, 1.1));
}`;

const SHOWN = 0.105 * 1.3 * 2.1;          // (from the sun's own units to the smoke's, as uSmokeSun has it; and more than the truth, or soot, which gives back a tenth, would not show it)
const NEAR = 24 * 24;          // (two fires this close are one)

export class FireLight {
  constructor() {
    this.L = Array.from({ length: LAMPS + 1 }, () => ({ x: 0, y: 0, z: 0, soft: 1, r: 0, g: 0, b: 0, e: 0 })); this.n = 0;
    this.eye = new THREE.Vector3(); this.big = { x: 0, y: 0, z: 0, r: 0, soft: 1, e: 0 };          // (big: the strongest that stands)
    this.lent = new THREE.Vector3(); this.lentR = 0; this.lentSoft = 1; this.was = 0;
  }
  begin(eye) { this.eye.copy(eye); this.n = 0; this.big.e = 0; }
  // One light. Kept in order, the strongest first; what is left over beyond the last says how far the others are turned down (finish)
  add(x, y, z, soft, r, g, b) {
    const E = this.eye, dx = x - E.x, dy = y - E.y, dz = z - E.z, e = r / (dx * dx + dy * dy + dz * dz + 4000); if (!(e > 1e-6)) return;
    const L = this.L; let i = Math.min(this.n, LAMPS);
    if (i === LAMPS && this.n > LAMPS && L[LAMPS].e >= e) return;
    const s = L[i];
    while (i > 0 && L[i - 1].e < e) { L[i] = L[i - 1]; i--; }
    L[i] = s; s.x = x; s.y = y; s.z = z; s.soft = soft; s.r = r; s.g = g; s.b = b; s.e = e; if (this.n <= LAMPS) this.n++;
  }
  burn(x, y, z, r, soft) {
    if (!(r > 1)) return;
    for (let i = 0; i < this.n; i++) {          // (a ship burns in three places, a depot in seven)
      const s = this.L[i], dx = s.x - x, dy = s.y - y, dz = s.z - z; if (dx * dx + dy * dy + dz * dz > NEAR || s.b > s.r * 0.2) continue;
      const k = r / (s.r + r); s.x -= dx * k; s.y -= dy * k; s.z -= dz * k; s.soft = Math.max(s.soft, soft) * 1.15; s.e *= 1 + r / s.r; s.r += r; s.g += r * 0.42; s.b += r * 0.11; this._big(s); return;
    }
    this.add(x, y, z, soft, r, r * 0.42, r * 0.11);
    const E = this.eye, B = this.big, e = r / ((x - E.x) ** 2 + (y - E.y) ** 2 + (z - E.z) ** 2 + 4000); if (e > B.e) { B.x = x; B.y = y; B.z = z; B.r = r; B.soft = soft; B.e = e; }
  }
  _big(s) { const B = this.big; if (s.e >= B.e) { B.x = s.x; B.y = s.y; B.z = s.z; B.r = s.r; B.soft = s.soft; B.e = s.e; } }
  finish(C) {
    const now = C.now, P = C.parts, S = C.jet?.moment?.blasts;
    if (S) for (let i = 0; i < S.length; i++) {          // (the flash, then the fireball: as src/moment.js lights the sea with it)
      const s = S[i], t = now - s.born; if (t < 0 || t > 2.6) continue; const k = blastAt(t) + 0.07 * Math.exp(-t / 0.8) * Math.min(1, (2.6 - t) * 2);          // (and the fire that rolls on in the smoke lights the lumps round it for two seconds more)
      const I = 26000 * s.k * s.k * k, hot = Math.max(0, 1 - t / 0.3); this.add(s.pos.x, s.pos.y, s.pos.z, 420 * s.k * s.k, I, I * (0.42 + 0.3 * hot), I * (0.14 + 0.24 * hot));
    }
    for (let i = 0; i < P.length; i++) {
      const p = P[i]; if (!p.alive) continue;
      if (p.kind === 'flare') { const t = p.age / p.life, k = 220 * (1 - t * t); this.add(p.pos.x, p.pos.y, p.pos.z, 9, k, k * 0.84, k * 0.58); }
      else if (p.kind === 'wreck') this.burn(p.pos.x, p.pos.y, p.pos.z, 1100, 60);
    }
    for (const f of C.torches ?? []) if (f.r > 1) this.burn(f.x, f.y, f.z, f.r, f.soft);          // (vents and fountains of fire: src/areas/fire-air.js)
    for (let i = 0, E = C.enemies; i < E.length; i++) { const e = E[i]; if (!e.alive && e.fall > 0 && !e.ship) this.burn(e.pos.x, e.pos.y, e.pos.z, 900 * (e.size ?? 1), 40); }
    for (let i = 0, M = C.missiles; i < M.length; i++) {
      const m = M[i]; if (!m.alive || !m.lit || m.bomb) continue;
      this.add(m.pos.x - m.dir.x * 6, m.pos.y - m.dir.y * 6, m.pos.z - m.dir.z * 6, 16, 420, 250, 115);          // (its own smoke behind it is lit through and through)
    }
    // (each less by what the first one left out would have given: so none ever comes or goes in one frame)
    const A = FIRELIGHT.uFireAt.value, H = FIRELIGHT.uFireHue.value, L = this.L, spare = this.n > LAMPS ? L[LAMPS].e : 0;
    for (let i = 0; i < LAMPS; i++) {
      if (i >= this.n) { H[i].set(0, 0, 0); continue; }
      const s = L[i], k = SHOWN * Math.max(0, 1 - spare / s.e); A[i].set(s.x, s.y, s.z, s.soft); H[i].set(s.r * k, s.g * k, s.b * k);
    }
    // the one that stands, for the sea and the land: it goes down and another comes up, never the one light jumping from place to place
    const B = this.big, dt = Math.min(0.1, Math.max(0, now - this.was)), same = B.e > 0 && (B.x - this.lent.x) ** 2 + (B.y - this.lent.y) ** 2 + (B.z - this.lent.z) ** 2 < 1600; this.was = now;
    if (B.e > 0 && (same || this.lentR < 20)) { this.lent.set(B.x, B.y, B.z); this.lentSoft = B.soft; this.lentR += (B.r - this.lentR) * Math.min(1, dt * 5); } else this.lentR *= Math.max(0, 1 - dt * 8);
    this.dark = C.lights ?? (C.world.shared.uSunDir.value.y < 0.3);
  }
  // For src/moment.js: the fire that stands lights the sea, the land and the belly of whoever flies over it. After dark only: by day the sun drowns it.
  lend(M, eye) { const r = this.lentR; if (this.dark && r > 60) M._try(this.lent, this.lentSoft, r, r * 0.45, r * 0.13, eye); }
}
