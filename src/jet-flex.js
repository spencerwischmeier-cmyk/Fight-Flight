// The player's wings bend. In a hard pull they bow upward, more toward the tips; in the shaking before a stall and in rough air the tips
// shiver; a missile let go lets its wing spring up; a roll begun or stopped lags a little at the tips. A rigid wing is what a model kit has.
//
// How: every material that has something out on a wing (the skin, its moving pieces, the slats' dark slots, the light strips, the lamps, the mist) adds the
// same few sums to its corners, in the aircraft's own coordinates and after the hinges have turned: nothing inboard of `from`, then with the square of the way
// out to the tip. What is placed by script (missiles on their rails, where the tip's trail begins) asks `lift(x)`. No draw call, no program, no triangle.
//
// `uFlex`: how far the right tip and the left tip are up now (metres), where the bending begins (metres out), 1 over the way from there to the tip.
import * as THREE from 'three';

export const flexPlace = () => ({ value: new THREE.Vector4(0, 0, 2, 0.25) });
export const FLEX_PARS = `
uniform vec4 uFlex;
float flexOut(float x) { return max(0.0, abs(x) - uFlex.z) * uFlex.w; }
float flexUp(float x) { float t = flexOut(x); return t * t * (x > 0.0 ? uFlex.x : uFlex.y); }
float flexLean(float x) { return 2.0 * flexOut(x) * uFlex.w * (x > 0.0 ? uFlex.x : -uFlex.y); }`;
export const FLEX = '\ntransformed.y += flexUp(transformed.x);';

// Any other material of three.js's own with pieces out on a wing (they never turn on hinges: jet-join.js has the ones that do).
export function withFlex(m, U) {
  const first = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => {
    first?.call(m, sh, r); sh.uniforms.uFlex = U;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>' + FLEX_PARS)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal.xy += flexLean(position.x) * vec2(-objectNormal.y, objectNormal.x);')
      .replace('#include <begin_vertex>', '#include <begin_vertex>' + FLEX);
  };
  m.customProgramCacheKey = () => key + '-flex';
  return m;
}

// How far a wing bends: a long narrow one more than a short broad one. `tip` in metres at 9 G, `from` where it begins.
// (a fighter's own wing gives some three to five per cent of its half span at its hardest pull, a straight old one more)
const OWN = { hd90: { tip: 0.05 }, nf12: { from: 2.95 } };      // (hd90: a dart, all body ; nf12: its engines hang on the stiff part)
export function flexOf(model) {
  const half = Math.max(1, model.size?.box?.max.x ?? 6), slim = Math.min(1.05, model.size ? model.size.span / model.size.length : 0.65), own = OWN[model.id] ?? {};
  const from = own.from ?? half * 0.34, stiff = 1 - Math.min(1, Math.max(0, (slim - 0.68) / 0.22)), tip = own.tip ?? Math.min(0.46, (0.078 - 0.027 * stiff) * half * slim);      // (round 22: a short thick fighter's wing gives a third less than a long straight one)
  // (a long wing swings slowly, a stub quickly: turns a second)
  return { from, tip, half, beat: Math.min(6, 21 / half) * 2 * Math.PI };
}

const REST = 0.62;                        // how well a wing's swinging dies down: once over, and nearly still
export class Flex {
  constructor(place = flexPlace()) { this.place = place; this.up = [0, 0]; this.vel = [0, 0]; this.t = 0; this.fresh = true; this.fit(null); }
  // another aircraft
  fit(model) {
    this.is = model ? flexOf(model) : { from: 2, tip: 0, half: 6, beat: 20 };
    this.place.value.set(0, 0, this.is.from, 1 / Math.max(0.5, this.is.half - this.is.from));
    this.up[0] = this.up[1] = this.vel[0] = this.vel[1] = 0; this.fresh = true;
  }
  // straight as it was built: on the ground and in the showroom
  rest() { const u = this.place.value; if (u.x || u.y) { u.x = u.y = 0; } this.up[0] = this.up[1] = this.vel[0] = this.vel[1] = 0; this.fresh = true; }
  // a weight gone from under a wing (x metres out): it springs up. (A tip missile weighs a tenth of what the wing carries in level flight)
  letGo(x) { const i = x > 0 ? 0 : 1, out = Math.max(0, Math.abs(x) - this.is.from) / Math.max(0.5, this.is.half - this.is.from); this.vel[i] += (0.05 + 0.2 * out) * this.is.beat; }
  // `load`: G through the seat; `roll`: how hard the ailerons push (-1 to 1, right wing down is +); `shake`: 0 to 1; `held`: 0 in the air, 1 standing on its wheels
  update(dt, load, roll = 0, shake = 0, held = 0) {
    const I = this.is, u = this.place.value; if (!I.tip) return;
    // (the first G or so is what it was built to look like in flight; it gives more to begin with than at the end)
    const g = Math.max(-3, Math.min(11, load)) * (1 - held), want = (g / 9) * (1.16 - 0.16 * Math.min(1, Math.abs(g) / 9));
    this.t += Math.min(dt, 0.1);
    const jump = this.fresh || !(dt > 0) || dt > 0.25, n = dt > 0.012 ? 2 : 1, h = Math.min(dt, 0.05) / n, w = I.beat;
    for (let i = 0; i < 2; i++) {
      // the shiver of torn air: three beats that never fall together, each wing its own
      const p = i * 2.7 + 0.4, t = this.t, rough = shake > 0.02 ? shake * 0.2 * (Math.sin(t * w * 0.97 + p) * 0.5 + Math.sin(t * w * 1.31 + p * 2.3) * 0.32 + Math.sin(t * w * 0.41 + p * 1.7) * 0.4) : 0;
      const to = want + (i ? 0.14 : -0.14) * roll;
      if (jump) { this.up[i] = to; this.vel[i] = 0; continue; }
      for (let k = 0; k < n; k++) { this.vel[i] += ((to + rough - this.up[i]) * w * w - 2 * REST * 0.5 * w * this.vel[i]) * h; this.up[i] += this.vel[i] * h; }
      this.up[i] = Math.max(-0.6, Math.min(1.35, this.up[i]));
    }
    this.fresh = false;
    u.x = this.up[0] * I.tip; u.y = this.up[1] * I.tip;
  }
  // how far up the wing is, x metres out from the middle (what script places on it)
  lift(x) { const u = this.place.value, t = Math.max(0, Math.abs(x) - u.z) * u.w; return t * t * (x > 0 ? u.x : u.y); }
}
