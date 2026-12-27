// The weather turning while somebody flies: one sky becomes another over a good many seconds, with nothing jumping.
//
// The clouds change along a front (sky-front.js): a line that comes in from ahead, passes over at half time and goes on behind.
// Where one of the two skies is the storm the line is a wall of towers with the rain under it, seen from far off and flown into
// like any other cloud, and the gale's sea begins there. The light goes before the storm and comes back after it. A sun that has
// far to go moves while it cannot be seen (under the sky that has none), and the hills' shadows are changed in the same dark.
// Two skies whose clouds lie at quite different heights (dawn's high sheets, the mist) keep each their own height on their own
// side of the line, with a strip of open sky between (World.meetClouds, `split`).
//
// scenery.js makes one; game.scenery.changeSky(name, seconds) starts it. A second change asked for meanwhile waits its turn.
//
// What it costs while it runs: mixing the table of sky colours (128 x 64) ten times a second, 16 rows of the weather map and one
// small square of the reflections a frame, both seas along the line, up to 24 curtains of rain in place of 14. Nothing at other times.
import * as THREE from 'three';
import { Front, frontPieces } from './sky-front.js';
import { rainPlaces } from './storm.js';

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const turn = d => d - 2 * Math.PI * Math.round(d / (2 * Math.PI));

// The numbers of two presets (sky.js) mixed, k of the way from a to b. What one of them leaves out counts as 0. The clouds are not mixed.
export function mixLook(a, b, k, out = {}) {
  for (const key in out) if (!(key in a) && !(key in b)) delete out[key];      // (left over from another pair)
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (key === 'cloud') continue;
    if (key === 'wall') { if (a.wall === b.wall) out.wall = a.wall; else delete out.wall; continue; }      // (a front stands where it stands: the same sky at a later hour has it too)
    const x = a[key], y = b[key];
    if (Array.isArray(x ?? y)) { const o = out[key] ??= []; for (let i = 0; i < (x ?? y).length; i++) o[i] = (x?.[i] ?? 0) + ((y?.[i] ?? 0) - (x?.[i] ?? 0)) * k; }
    else out[key] = (x ?? 0) + ((y ?? 0) - (x ?? 0)) * k;
  }
  return out;
}
// How solid the clouds are where there is no front (the old ones before half way, the new after), and how much of the sun is left: gone behind haze while it has far to go
export const solid = k => (k < 0.5 ? 1 - smooth(0.05, 0.47, k) : smooth(0.53, 0.95, k));
export const sunLeft = (k, apart) => 1 - 0.8 * smooth(0.25, 0.7, apart) * smooth(0, 0.42, k) * (1 - smooth(0.58, 1, k));

// The order of things: how far the light has gone over, the sun's place and its strength, and when the hills' shadows change, at k
const sunless = p => p.disc === 0 && Math.max(...p.sunTint) < 0.1, foul = p => (p.sea?.[1] ?? 0) > 0.5;
export function order(a, b, k, out = {}) {
  const dark = foul(b) && !foul(a), bright = foul(a) && !foul(b), out0 = sunless(a), out1 = sunless(b);
  out.light = dark ? smooth(0, 0.66, k) : bright ? smooth(0.34, 1, k) : k;
  out.place = out0 === out1 ? k : out0 ? smooth(0, 0.40, k) : smooth(0.60, 1, k);
  out.sun = out0 === out1 ? out.light : out0 ? smooth(0.36, 1, k) : smooth(0, 0.62, k);
  out.shade = out0 === out1 ? 0.5 : out0 ? 0.38 : 0.61;
  return out;
}
// may the two skies' clouds run into each other? (their lowest within 800 m of each other)
export const sameHeight = (a, b) => Math.abs((a.cloud?.lift ?? 0) - (b.cloud?.lift ?? 0)) <= 800;

// `o`: { atmo, world, storm, skies, now (the name of the sky that is up), setSky (all of it, at once), prepareSky, busy (still working something out),
//   hour (the sky as time has moved it, or null), clouds (a sky's weather map), shade (its shadows on the hills), turned (tell the world its name), weather (the storm awake or not, for a sky),
//   mirror (the aircraft's reflections, from one sky to another, k of the way), light (called with the mixed preset, to set the land's light and the lamps) }
export function makeSkyChange(o) {
  const { atmo, world } = o, amb = { ambSky: [0, 0, 0], ambHorizon: [0, 0, 0], ambZenith: [0, 0, 0] };
  let on = null, lut = null, half = null, next = null;
  const look = {}, when = {}, front = new Front();

  function mix(k, table) {
    const { A, B, a, b } = on, w = order(a, b, k, when), az = A.az + turn(B.az - A.az) * w.place, el = A.el + (B.el - A.el) * w.place, l = w.light;
    mixLook(a, b, l, look);
    const left = sunless(a) === sunless(b) ? sunLeft(k, on.apart) : 1;
    atmo.sunElevation = el; atmo.sunAzimuth = az; atmo.mieScale = look.mie; atmo.E0 = look.E0;
    atmo.sunTint = look.sunTint; for (let i = 0; i < 3; i++) look.sunTint[i] = (a.sunTint[i] + (b.sunTint[i] - a.sunTint[i]) * w.sun) * left;
    look.disc = (a.disc + (b.disc - a.disc) * w.sun) * left;
    // (a sun that sinks behind a storm would lay its road on the sea before it shines, or after: no glitter until it is there)
    if (sunless(a) !== sunless(b)) look.glint *= sunless(a) ? Math.max(1 - smooth(0, 0.18, k), smooth(0.38, 0.85, k)) : Math.max(1 - smooth(0.15, 0.58, k), smooth(0.80, 1, k));
    look.sea[0] = a.sea[0] + (b.sea[0] - a.sea[0]) * k; look.sea[1] = a.sea[1] + (b.sea[1] - a.sea[1]) * smooth(0.2, 0.8, k);
    atmo.sunDir.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)); atmo.sunAz.set(Math.sin(az), -Math.cos(az));
    for (const n in amb) { for (let i = 0; i < 3; i++) amb[n][i] = A[n][i] + (B[n][i] - A[n][i]) * l; atmo[n] = amb[n]; }
    if (table) {
      lut ??= new Float32Array(A.lut.length); half ??= new Uint16Array(A.lut.length);
      const p = A.lut, q = B.lut, h = THREE.DataUtils.toHalfFloat;
      for (let i = 0; i < p.length; i++) if ((i & 3) < 3) half[i] = h(Math.min(60000, lut[i] = p[i] + (q[i] - p[i]) * l)); else { lut[i] = 1; half[i] = 15360; }      // (15360 is 1 as a half float)
    }
    atmo.lutData = lut; atmo.half = half;
    if (atmo.texture.image.data !== half || table) { atmo.texture.image.data = half; atmo.texture.needsUpdate = true; }
    // (a front that stands goes back from its line before the change is half done, or comes out to it after: its rain and its rough sea)
    const wall = a.wall ?? b.wall, out = a.wall && b.wall ? 1 : a.wall ? 1 - smooth(0, 0.45, k) : smooth(0.55, 1, k); look.wall = wall && !foul(a) && !foul(b) ? wall : null; world.wallIn = out;
    world.applyAtmosphere(look, true);
    if (on.front) world.meetAt(k); else world.thinClouds?.(solid(k));
    if (o.storm) o.storm.share = look.wall ? out : (a.wall || b.wall) && (foul(a) || foul(b)) ? 1 - smooth(0.08, 0.46, k) + smooth(0.54, 0.92, k) : on.front ? 1 : foul(k < 0.5 ? a : b) ? solid(k) : 1;      // (from a storm to a front that stands, or back: the one's rain is gone before the other's begins)
    on.light = l; o.light(look, k); o.mirror?.(on.from, on.to, l);
  }

  function begin(name, seconds, at) {
    const from = o.now(), a = o.skies[from], b = o.skies[name];
    o.prepareSky(name);
    on = { from, to: name, a, b, A: null, B: null, long: Math.max(2, seconds), at: -1, k: 0, light: 0, shaded: false, swapped: false, tabled: -1, apart: 0, front: null, from3: at };
  }
  function* pieces() {
    const { a, b } = on, way = foul(b) !== foul(a), noise = world.noise?.image;
    if (!sameHeight(a, b) || !world.meetClouds || !o.clouds) return;
    if (foul(b)) { rainPlaces(o.clouds(on.to)); yield; }
    yield* frontPieces(o.clouds(on.from), o.clouds(on.to), { data: noise?.data, N: noise?.width }, way);
    for (const n of [on.from, on.to]) { world.knowMap?.(o.clouds(n)); yield; }
  }
  // the first step, once the new sky has been worked out: the front is laid across the way of whoever flies, a little to windward
  function set() {
    const { a, b, A, B } = on, el = A.el - B.el, d = turn(A.az - B.az) * Math.cos((A.el + B.el) / 2); on.apart = Math.hypot(el, d);
    if (!world.meetClouds || !o.clouds) return;
    const c = on.from3 ?? { x: 0, z: 0, fx: 0, fz: 0 }, way = foul(b) && !foul(a) ? 1 : foul(a) && !foul(b) ? -1 : 0;
    on.front = front.begin(c.x, c.z, 0.55 * 0.91 - c.fx, 0.55 * 0.41 - c.fz, on.long);
    if (way > 0 && !a.wall) o.weather?.(on.to);          // (a front that stands keeps its own rain until half way: mix())
    if (way && o.storm && !a.wall) { o.storm.front = front; o.storm.side = way; }
    world.meetClouds(o.clouds(on.from), o.clouds(on.to), a.cloud ?? {}, b.cloud ?? {}, front, way, !sameHeight(a, b));
    world.meet.sea[0] = a.sea?.[1] ?? 0; world.meet.sea[1] = b.sea?.[1] ?? 0;
  }

  return {
    get to() { return on?.to ?? null; },
    get from() { return on?.from ?? null; },
    get k() { return on?.k ?? 0; },
    get light() { return on?.light ?? 0; },
    get front() { return on?.front ?? null; },
    // begins as soon as the new sky has been worked out (prepareSky does that a little each frame, so nothing stalls)
    // `at`: who it comes to, { x, z, fx, fz }: the place and the way it is flying (a unit vector)
    start(name, seconds = 16, at = null) {
      if (!o.skies[name]) return false;
      if (on) { next = name === on.to ? null : { name, seconds, at }; return true; }
      if (name === o.now()) return true;
      begin(name, seconds, at);
      return true;
    },
    // once a drawn frame, with the game's own time (so a pause holds it)
    step(time) {
      if (!on) return;
      if (!on.A) {
        on.A = atmo.kept.get(on.from); on.B = atmo.kept.get(on.to);
        if (!on.A || !on.B || o.busy?.()) { on.A = null; return; }
        if (!(on.pieces ??= pieces()).next().done) { on.A = null; return; }          // (what the front needs, a piece a frame)
        const hour = o.hour?.(); if (hour) { on.A = hour.A; on.a = hour.look; }      // (the sun may have moved since this sky went up: sky-hours.js)
        set();
      }
      if (on.at < 0 || time < on.at) on.at = time;
      on.k = Math.min(1, on.k + Math.min(0.1, time - on.at) / on.long); on.at = time;
      if (on.k >= 1) { const then = next; this.stop(true); if (then) begin(then.name, then.seconds, then.at); return; }
      let table = time - on.tabled > 0.1 || time < on.tabled;
      if (table) on.tabled = time;
      if (!on.shaded && on.k >= order(on.a, on.b, on.k, when).shade) { on.shaded = true; o.shade?.(on.to); }
      if (!on.swapped && on.k >= 0.5) {
        on.swapped = true;
        if (!on.front) { world.setClouds(o.clouds(on.to), on.b.cloud); o.weather?.(on.to); }      // (no cloud is left at this moment)
        else if (on.b.wall || on.a.wall && foul(on.b)) o.weather?.(on.to);      // (its rain hangs there already, at no strength yet)
        o.turned?.(on.to);
      }
      mix(on.k, table);
    },
    // stop where it is: `finish` puts the sky it was going to up exactly as its preset has it; without it the caller is about to put one up itself
    stop(finish) {
      next = null;
      if (!on) return;
      const name = on.to; on = null;
      if (o.storm) { o.storm.share = 1; o.storm.front = null; }
      world.thinClouds?.(1);
      if (finish) { o.setSky(name, true); world.reset = false; }      // (the clouds are the same to a hair: no need to begin their picture afresh)
    },
  };
}
