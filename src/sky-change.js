// The weather turning while somebody flies: one sky becomes another over a good many seconds, with nothing jumping. The old
// clouds thin out to nothing, the sun dims as if behind haze and moves to its new place, the light, the sky's colours, the sea
// and the lamps go over from one to the other all the while, and at the half-way point, with no cloud left and the least sun,
// everything that can only be swapped is swapped (the map of the clouds, the hills' shadows, the storm's rain). Then the new
// clouds gather. scenery.js makes one; game.scenery.changeSky(name, seconds) starts it.
//
// What it costs while it runs: mixing the table of sky colours, 128 x 64 of them, ten times a second. Nothing at other times.
import * as THREE from 'three';

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const turn = d => d - 2 * Math.PI * Math.round(d / (2 * Math.PI));

// The numbers of two presets (sky.js) mixed, k of the way from a to b. What one of them leaves out counts as 0. The clouds are not mixed.
export function mixLook(a, b, k, out = {}) {
  for (const key in out) if (!(key in a) && !(key in b)) delete out[key];      // (left over from another pair)
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (key === 'cloud') continue;
    const x = a[key], y = b[key];
    if (Array.isArray(x ?? y)) { const o = out[key] ??= []; for (let i = 0; i < (x ?? y).length; i++) o[i] = (x?.[i] ?? 0) + ((y?.[i] ?? 0) - (x?.[i] ?? 0)) * k; }
    else out[key] = (x ?? 0) + ((y ?? 0) - (x ?? 0)) * k;
  }
  // a gale is another kind of sea, drawn by other sums: it comes and goes at half way, and its white water after or before that
  const gale = (a.sea?.[1] ?? 0) * (1 - smooth(0.2, 0.5, k)) + (b.sea?.[1] ?? 0) * smooth(0.5, 0.8, k);
  const rough = k < 0.5 ? a.sea?.[1] : b.sea?.[1];
  if (out.sea) out.sea[1] = rough > 0 ? Math.max(gale, 0.001) : 0;
  return out;
}
// How solid the clouds are (the old ones before half way, the new after), and how much of the sun is left: gone behind haze while it has far to go
export const solid = k => (k < 0.5 ? 1 - smooth(0.05, 0.47, k) : smooth(0.53, 0.95, k));
export const sunLeft = (k, apart) => 1 - 0.8 * smooth(0.25, 0.7, apart) * smooth(0, 0.42, k) * (1 - smooth(0.58, 1, k));

// `o`: { atmo, world, skies, setSky (at once), prepareSky, now (the name of the sky that is up), light (called with the mixed preset, to set the land's light and the lamps), storm }
export function makeSkyChange(o) {
  const { atmo, world } = o, amb = { ambSky: [0, 0, 0], ambHorizon: [0, 0, 0], ambZenith: [0, 0, 0] };
  let on = null, lut = null, half = null;
  const look = {};

  function mix(k, table) {
    const { A, B, a, b } = on, az = A.az + turn(B.az - A.az) * k, el = A.el + (B.el - A.el) * k;
    mixLook(a, b, k, look);
    const left = sunLeft(k, on.apart);
    atmo.sunElevation = el; atmo.sunAzimuth = az; atmo.mieScale = look.mie; atmo.E0 = look.E0;
    atmo.sunTint = look.sunTint; for (let i = 0; i < 3; i++) look.sunTint[i] *= left;
    look.disc *= left;
    atmo.sunDir.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)); atmo.sunAz.set(Math.sin(az), -Math.cos(az));
    for (const n in amb) { for (let i = 0; i < 3; i++) amb[n][i] = A[n][i] + (B[n][i] - A[n][i]) * k; atmo[n] = amb[n]; }
    if (table) {
      lut ??= new Float32Array(A.lut.length); half ??= new Uint16Array(A.lut.length);
      const p = A.lut, q = B.lut, h = THREE.DataUtils.toHalfFloat;
      for (let i = 0; i < p.length; i++) if ((i & 3) < 3) half[i] = h(Math.min(60000, lut[i] = p[i] + (q[i] - p[i]) * k)); else { lut[i] = 1; half[i] = 15360; }      // (15360 is 1 as a half float)
    }
    atmo.lutData = lut; atmo.half = half;
    if (atmo.texture.image.data !== half || table) { atmo.texture.image.data = half; atmo.texture.needsUpdate = true; }
    world.applyAtmosphere(look, true);
    world.thinClouds?.(solid(k));
    if (o.storm) o.storm.share = o.storm.on ? solid(k) : 1;
    o.light(look);
  }

  return {
    get to() { return on?.to ?? null; },
    // begins as soon as the new sky has been worked out (prepareSky does that a little each frame, so nothing stalls)
    start(name, seconds = 16) {
      const from = o.now();
      if (!o.skies[name]) return false;
      if (on) this.stop(true);
      if (name === o.now()) return true;
      o.prepareSky(name);
      on = { from, to: name, a: o.skies[from], b: o.skies[name], A: null, B: null, long: Math.max(2, seconds), at: -1, k: 0, swapped: false, tabled: -1, apart: 0 };
      return true;
    },
    // once a drawn frame, with the game's own time (so a pause holds it)
    step(time) {
      if (!on) return;
      if (!on.A) {
        on.A = atmo.kept.get(on.from); on.B = atmo.kept.get(on.to);
        if (!on.A || !on.B || o.busy?.()) { on.A = null; return; }
        const el = on.A.el - on.B.el, d = turn(on.A.az - on.B.az) * Math.cos((on.A.el + on.B.el) / 2); on.apart = Math.hypot(el, d);
      }
      if (on.at < 0 || time < on.at) on.at = time;
      on.k = Math.min(1, on.k + Math.min(0.1, time - on.at) / on.long); on.at = time;
      if (on.k >= 1) { this.stop(true); return; }
      let table = time - on.tabled > 0.1 || time < on.tabled;
      if (on.k >= 0.5 && !on.swapped) { on.swapped = table = true; const keep = on; on = null; o.setSky(keep.to); on = keep; }      // (setSky ends a change by itself: this one goes on)
      if (table) on.tabled = time;
      mix(on.k, table);
    },
    // stop where it is: `finish` puts the sky it was going to up exactly as its preset has it; without it the caller is about to put one up itself
    stop(finish) {
      if (!on) return;
      const name = on.to; on = null;
      world.thinClouds?.(1); if (o.storm) o.storm.share = 1;
      if (finish) { o.setSky(name, true); world.reset = false; }      // (the clouds are the same to a hair: no need to begin their picture afresh)
    },
  };
}
