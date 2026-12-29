// What the sea's shader (ocean() in shaders.js) need not work out again at every point of the picture, worked out once a frame here:
// the colours of the water and of foam in this light, how the air thickens on the way down, where the clouds' shadows fall; and the
// skyline: for 512 directions round the camera, what stands in the sea that way, how high and how far off. From that one small picture
// (one read a point) the water before an island, a ship or the carrier takes its dark mirror image, and the sun's road stops
// where an island hides the sun.
import * as THREE from 'three';
import { game } from './game.js';
import { HAZE_H, LOW, LOW_H, airNumbers } from './air.js';
import { wantFoam } from './foam.js';
import { renewed } from './textures.js';
import { SeaWash } from './sea-wash.js';
import { WHITE, SUN, foamLight } from './carrier-wake.js';

const _esc = new THREE.Vector3();          // (where one of the carrier's escorts is)

const W = 65536, BINS = 512, ROUNDS = 6, TAU = Math.PI * 2;
// Water that lies sheltered: inside the two harbours' breakwaters and the atoll's reef. x, z, how far it reaches, how much of its waves it has lost, how much longer than wide,
// whether one sees its floor, and from how far off it is told apart at all. (Only the nearest is given to the shader; no two reach as far as each other.)
export const CALM = [{ x: 34026, z: 30669, r: 185, less: 0.80, long: 1, floor: 0, from: 5000 }, { x: 23242, z: 12976, r: 185, less: 0.80, long: 1, floor: 0, from: 5000 }, { x: 20700, z: 31300, r: 1080, less: 0.55, long: 1.18, floor: 1, from: 8300 }];
// Where the five arms of the Thousand Mouths' river come out into the sea (areas/delta-shape.js, the ends of its lines; here in the world's own metres): x, z, how wide the brown is there, how far out it is seen.
const MOUTHS = [[37768, 48830, 900, 9500], [29168, 48900, 800, 8200], [24168, 48590, 560, 5600], [44368, 48320, 760, 7400], [51068, 47670, 640, 6200]].map(m => new THREE.Vector4(...m));
const V = () => ({ value: new THREE.Vector3() });
const layer = (H, y) => (y > 1 ? H * (1 - Math.exp(-y / H)) / y : 1);
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Chance, one throw a point and colour, soft in between: each flash of the glitter takes its moment from it (64 KB).
function glints(n = 128) {
  const d = new Uint8Array(n * n * 4); let x = 77777; for (let i = 0; i < d.length; i++) { x = (Math.imul(x, 1664525) + 1013904223) | 0; d[i] = (x >>> 24); }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t;
}

const RN = 64, RSTEP = 560;          // the map of rain round the eye: so many squares, metres to one
function rainMap() { const t = new THREE.DataTexture(new Uint8Array(RN * RN), RN, RN, THREE.RedFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }

export function seaUniforms() {
  const t = new THREE.DataTexture(new Uint16Array(BINS * 4), BINS, 1, THREE.RGBAFormat, THREE.HalfFloatType);
  t.magFilter = t.minFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true;
  return {
    uGlints: { value: glints() }, uSeaL: { value: new THREE.Vector3(0.02, 0, 0) }, uGlintE: V(), uTwinkle: { value: new THREE.Vector2(1.3, 0) },      // the glitter's own dice; how much its strongest flashes are drawn together, and how rough the water is below what one sees
    uRain: { value: rainMap() }, uRainAt: { value: new THREE.Vector4() },             // where the storm's curtains stand on the sea (rainOn)
    uMouths: { value: MOUTHS }, uMud: { value: 0 },          // where brown water comes out into the sea, and whether this country's does (mudOf)
    uCalm: { value: new THREE.Vector4() }, uBed: { value: new THREE.Vector4() },      // the sheltered water nearest the eye (CALM)
    uSeaA: V(), uSeaB: V(), uSeaLeaf: V(), uFoamA: V(), uFoamB: V(), uCamR: V(), uCamU: V(), uStandCol: V(),
    uAirLit: { value: new THREE.Vector4(0, 0, 0, 1) },      // (airNumbers in src/air.js)
    uSeaM: { value: new THREE.Vector3(0, 1, 1) },      // whether there is a gale anywhere in this sky, thinAir (src/air.js) for a metre, and how much more of a mirror the water is in little light
    uSeaK: { value: new THREE.Vector4(0, 4.6e-5, 0, 0.25) },      // how late in the day it is (1: the sun on the horizon); haze a metre on the way down; how steeply the sun stands (its tangent); how slantwise a patch may be looked up
    uFoam: wantFoam(),                                            // the picture of foam (foam.js)
    uShade: { value: new THREE.Vector2() },                       // from a place on the sea to the cloud that shades it, on the map of clouds
    uStand: { value: t }, uStandK: { value: 0 },                  // the skyline, and whether anything stands in it at all
  };
}

// The sun's share of foam's light. Foam is seen by the light of the whole sky round the sun, not by the red disc alone: a low sun's is taken most of the way to white, or every wake and whitecap at dusk is pink, and by day cream.
export function foamSun(out, E, k, sunY) {
  const y = 0.2126 * E.x + 0.7152 * E.y + 0.0722 * E.z, hi = ss(0.05, 0.45, sunY), w = 0.80 + 0.15 * hi;
  return out.set(E.x + (y - E.x) * w, E.y + (y - E.y) * w, E.z + ((0.9 + 0.14 * hi) * y - E.z) * w).multiplyScalar(k);
}

// The sky's share of it: half of its colour, or every wake under a red evening is a red line on blue water.
export function grey(v) { const y = 0.2126 * v.x + 0.7152 * v.y + 0.0722 * v.z; return v.set(v.x + (0.98 * y - v.x) * 0.5, v.y + (y - v.y) * 0.5, v.z + (1.05 * y - v.z) * 0.5); }

const NONE = new Float32Array(0);
export class SeaLight {
  constructor(world) {
    this.world = world; this.cells = null; this.queue = null; this.round = 0; this.any = false;
    this.next = new Float32Array(BINS * 4); this.first = new Float32Array(BINS).fill(1e6); this.first2 = new Float32Array(BINS).fill(1e6);
    this.eye = new THREE.Vector3(); this.az = new THREE.Vector2(1, 0);
  }

  // Once a frame, after the camera and the sunlight are known.
  update() {
    const w = this.world, u = w.bgPass.u, s = w.shared, L = s.uSunDir.value, E = u.uSunE.value, A = u.uAmbSky.value, water = u.uWater.value, k = u.uSeaK.value, eye = s.uCamPos.value;
    { const f = u.uFront.value; u.uSeaM.value.x = f.z > 0 || f.x !== 0 || f.y !== 0 ? 1 : 0; u.uSeaM.value.y = 1 / (1 + 7e-5 * eye.y); airNumbers(A, L.y, u.uAirLit.value); }
    const dusk = 1 - ss(0.02, 0.30, L.y), gale = Math.max(0, Math.min(1, u.uFront.value.z)), up = Math.max(L.y, 0);
    // light coming back up out of the water: the sky's share and the sun's. (A sun low on the horizon glances off and hardly gets in: its red light in green
    // water made the near sea olive. What is left then is the sky's own light. No blue is pure in so little light, nor, by day, is the open sea a paint: there is always some grey-green silt and life in it)
    this.water(u.uSeaA.value, A, water, 2.6 + 3.4 * dusk, Math.max(0.25 + 0.60 * dusk, 0.9 * gale), dusk, gale); this.water(u.uSeaB.value, E, water, 0.12 - 0.105 * dusk + 0.36 * up, 0, dusk, gale);
    // (round 37: at dusk, at dawn, by night and in a storm half the picture was black: 49 of a hundred points under 22 of 255, 84 by night. No sea is: every little face of it that no point of the picture can hold throws
    // some of the sky back, and a camera opened for such an hour sees it. So the less light there is, the more of the whole sky's own colour lies on the water, and the better a mirror it is)
    { const l = 0.2126 * A.x + 0.7152 * A.y + 0.0722 * A.z, more = Math.max(0, 0.9 * Math.exp(-l / 0.09) - 0.06) * (1 + 1.2 * (1 - ss(0.012, 0.031, l)));      // (round 38: and with no moon at all nearly twice as much again, or the sea off the delta was a hole: 7 of 255)
      { const silt = ss(0.6, 1.5, water.x / Math.max(water.z, 1e-4)), w = 0.2126 * water.x + 0.7152 * water.y + 0.0722 * water.z, S = u.uSeaA.value; u.uMud.value = silt; const low1 = L.y > 0 ? dusk : 0; const c = (a, own) => a * more * (1 + 0.35 * low1 * silt) * (1 + silt * (1 - 0.58 * low1) * (own / Math.max(w, 1e-4) - 1)); S.set(S.x + c(A.x, water.x), S.y + c(A.y, water.y), S.z + c(A.z, water.z)); }      // (brown water stays brown: off the delta's mouths it was lilac)
      u.uSeaM.value.z = (1 + 4.5 * more) * (1 + 0.9 * u.uMud.value * (L.y > 0 ? dusk : 0)); }      // (round 38: by a low sun brown water holds the sky as the rivers beside it do: DELTA)
    u.uSeaLeaf.value.set(0.001, 0.024, 0.021).multiply(E).multiplyScalar(1 - 0.85 * dusk);
    grey(u.uFoamA.value.copy(A).multiplyScalar(1.5)); foamSun(u.uFoamB.value, E, 0.03 + 0.25 * up, L.y);
    { const A2 = u.uFoamA.value, B = u.uFoamB.value, held = 1.25 / (1 + 0.55 * (A2.y + B.y)); A2.multiplyScalar(held); B.multiplyScalar(held); }          // (as foamLight in carrier-wake.js: in full sun white is held back, or it is a scrap of paper)
    const day = 1 - dusk, moon = u.uStars.value > 0.3 ? day : 0, k0 = u.uGlint.value;
    u.uSeaL.value.set((0.02 + 1.2 * day + 0.2 * moon) * k0, (0.012 + 0.010 * moon) * day * (1 - gale), moon);      // (z: how much of the light is a moon's)
    { const a = (s.uTime?.value ?? u.uTime?.value ?? 0) * 2.0; u.uTwinkle.value.set(1.3 * Math.cos(a), 1.3 * Math.sin(a)); }
    // (the moon's road is silver, not cream: the eye sees hardly any colour by so little light, and what it does see leans to blue. And it is a road of sparks on black water)
    { const G = u.uGlintE.value.copy(E).multiplyScalar(k0 * (1 + 0.1 * moon)), y = 0.2126 * G.x + 0.7152 * G.y + 0.0722 * G.z; if (day > 0 && !moon) { const w = 0.8 * day; G.set(G.x + (0.99 * y - G.x) * w, G.y + (y - G.y) * w, G.z + (1.03 * y - G.z) * w); }          // (by day the sun is white, and so are its sparks: in its own light, as the air leaves it, they were beige)
      if (moon) G.set(G.x + (0.90 * y - G.x) * 0.7 * moon, G.y + (y - G.y) * 0.7 * moon, G.z + (1.16 * y - G.z) * 0.7 * moon); }
    // (a strong low sun, dawn's, the rainbow's: its road was past the brightest there is from edge to edge, a white slab lying on the sea. Drawn together it is gold with dark waves in it, white only here and there)
    u.uSeaL.value.x += dusk * Math.min(0.8, Math.max(0, 0.3 * (u.uGlintE.value.y - 1.6)));
    const y = Math.max(eye.y, 0);
    k.set(dusk, u.uHazeB.value * (layer(HAZE_H, y) + LOW * layer(LOW_H, y)), up / Math.max(Math.hypot(L.x, L.z), 1e-3), 0.5 - 0.25 * u.uFine.value);
    const c = (u.uCloudLow.value + 350) / Math.max(L.y, 0.0244);          // (a sun lower than dusk's own leaves the shadows where they lie: they would race over the sea)
    u.uShade.value.set(L.x * c - u.uDrift.value.x, L.z * c - u.uDrift.value.y);
    u.uCamR.value.copy(s.uCamRight.value).multiplyScalar(1 / s.uCamRight.value.lengthSq()); u.uCamU.value.copy(s.uCamUp.value).multiplyScalar(1 / s.uCamUp.value.lengthSq());
    // (in the cold north what stands in the sea is white: its cliffs lay in the water as black as woods. Round 38)
    const snow = w.chilled > 0 ? 0.5 * w.chilled : 0, lit = 0.10 * snow * up * (0.2126 * E.x + 0.7152 * E.y + 0.0722 * E.z);
    u.uStandCol.value.set(A.x * (0.20 + snow) + E.x * 0.012 * up + lit, A.y * (0.23 + snow) + E.y * 0.013 * up + lit, A.z * (0.20 + snow) + E.z * 0.009 * up + lit);
    this.shelter(u, eye, A, E, up, dusk);
    this.rainOn(u, eye);
    this.stand(u, eye);
    // what the jet does to the water it skims (sea-wash.js): jet.js says each frame where it is and how much it wets
    const J = game.jet; if (J?.scene?.add && J.far && !this.wash) { const W = this.wash = new SeaWash(WHITE, SUN); J.scene.add(W.mesh); J.seaWash = (dt, f, wet) => J.studio ? (W.left = 0, W.mesh.visible = false) : W.update(dt, f.pos, f.forward, wet * (0.30 + 0.70 * ss(46, 19, f.pos.y)), f.shift); }
    if (this.wash?.mesh.visible) { if (J.studio) this.wash.mesh.visible = false; else foamLight(); }
  }

  // The curtains that hang (storm.nearby: x, z, how wide, how thick), drawn as soft spots into the small map. Twice a second at the most, and only while there are any.
  rainOn(u, eye) {
    const S = game.scenery?.storm, list = S?.curtains?.visible ? S.nearby : null, at = u.uRainAt.value, now = u.uTime?.value ?? 0;
    if (!list?.length || (list[0].fair && list[0].d > 8000)) { at.w = 0; return; }          // (one fair-weather shower far off is not worth a look at every point of the sea)
    if (at.w && Math.abs(now - this.rained) < 0.5 && Math.abs(eye.x - at.x) < 3000 && Math.abs(eye.z - at.y) < 3000) return;          // (the eye has jumped: at once, or the old map's straight side lies on the sea before it)
    this.rained = now; const d = u.uRain.value.image.data.fill(0), cx = Math.round(eye.x / RSTEP) * RSTEP, cz = Math.round(eye.z / RSTEP) * RSTEP, low = S.uLow?.value ?? 0;          // (the wind has carried it along on its way down)
    at.set(cx, cz, 1 / (RN * RSTEP), 1);
    for (let i = 0; i < list.length; i++) {
      const p = list[i], R = 1.25 * p.r / RSTEP; if (p.snow) continue; let x = p.x - cx + 0.32 * low, z = p.z - cz + 0.14 * low; x = (x - W * Math.round(x / W)) / RSTEP + RN / 2 - 0.5; z = (z - W * Math.round(z / W)) / RSTEP + RN / 2 - 0.5;
      for (let b = Math.max(1, Math.ceil(z - R)); b <= Math.min(RN - 2, z + R); b++) for (let a = Math.max(1, Math.ceil(x - R)); a <= Math.min(RN - 2, x + R); a++) {
        const q = ((a - x) ** 2 + (b - z) ** 2) / (R * R); if (q < 1) { const v = 255 * (p.fair ? 0.6 : Math.min(1, 0.35 + 0.65 * (p.k ?? 1))) * (1 - q) * (1 - q * 0.3) * Math.min(1, (Math.min(a, b, RN - 1 - a, RN - 1 - b)) / 7), o = b * RN + a;          // (and it fades toward that side)
          if (v > d[o]) d[o] = v; }
      }
    }
    renewed(u.uRain.value);
  }

  shelter(u, eye, A, E, up, dusk) {
    const c = u.uCalm.value, b = u.uBed.value; c.w = 0; let clear = 1;          // (clear: how far from the last one, so that when one takes another's place neither shows)
    for (let i = 0; i < CALM.length; i++) {
      const p = CALM[i], dx = p.x - eye.x, dz = p.z - eye.z, x = p.x - W * Math.round(dx / W), z = p.z - W * Math.round(dz / W), d = Math.hypot(x - eye.x, z - eye.z), from = p.from + 2 * p.floor * Math.max(eye.y, 0);
      if (d > from) { clear = Math.min(clear, ss(from, 1.3 * from, d)); continue; }
      const k = (1 - ss(0.7 * from, from, d)) * clear, lit = p.floor; c.set(x, z, 1 / p.r, p.less * k);
      b.set((A.x * 0.5 + E.x * 0.30 * up) * 0.075 * lit, (A.y * 0.5 + E.y * 0.30 * up) * 0.30 * lit, (A.z * 0.5 + E.z * 0.30 * up) * 0.29 * lit, p.long); return;
    }
  }

  // What comes back up of `amount` of this light (pale: how much of it haze and cloud have made white), into `out`. Mixed with a grey of its own brightness, a little green in a gale
  // (and less of it by a day whose water is grey-green already: overcast).
  water(out, light, own, amount, pale, dusk, gale) {
    const e = (0.2126 * light.x + 0.7152 * light.y + 0.0722 * light.z) * pale * amount, k = (1 - pale) * amount, day = 1 - dusk;
    const r = (light.x * k + e) * own.x * (1 + 0.50 * dusk), g = (light.y * k + e) * own.y * (1 + 0.02 * dusk), b = (light.z * k + e) * own.z * (1 - 0.16 * dusk);
    const dull = day * (1 - gale) * (1 - ss(1.3, 1.9, own.z / own.y));          // (under a grey sky the light comes from everywhere and all of it gets in: grey-green, never black)
    const keep = Math.min(0.84, 0.54 - 0.02 * dusk + 0.30 * gale + 0.26 * day * (1 - ss(1.3, 1.9, own.z / own.y))), grey = (0.2126 * r + 0.7152 * g + 0.0722 * b) * (1 - keep);
    out.set(r * keep + grey * (1.0 + 0.04 * day), g * keep + grey * (1.05 + 0.03 * day + 0.10 * gale), b * keep + grey * (1.25 + 0.15 * day - 0.30 * gale)).multiplyScalar(1 + 1.1 * dull);
  }

  // The land as a list of blocks (x, z, half its width, height), from the islands' own heights: 256 m wide, 90 where things are small. Made in slices
  // behind the title, about a thousand looks at the ground a frame.
  gather() {
    const G = game.scenery; if (!G?.heightAt || !G.islands?.length) return false;
    this.queue ??= { list: [], i: 0, row: 0 };
    const q = this.queue, most = game.params?.has?.('still') ? 1e9 : 1000; let looks = 0;          // (staged pictures have no title to hide behind: all at once)
    while (q.i < G.islands.length) {
      const s = G.islands[q.i], reach = Math.min(s.radius, (s.land ?? s.radius) + 300), big = reach > 2600 ? 256 : 90, n = Math.ceil(2 * reach / big), step = big / 4;
      for (; q.row < n; q.row++) {
        if (looks > most) return false;
        for (let c = 0; c < n; c++) {
          let top = 0, sum = 0;
          for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) { const h = G.heightAt(s.x - reach + (c * 4 + a + 0.5) * step, s.z - reach + (q.row * 4 + b + 0.5) * step); if (h > top) top = h; if (h > 1) sum++; }
          looks += 16;
          if (sum > 1 && top > 4) q.list.push(s.x - reach + (c + 0.5) * big, s.z - reach + (q.row + 0.5) * big, big * 0.5 * Math.sqrt(sum / 16), top * (0.75 + 0.25 * sum / 16));
        }
      }
      q.i++; q.row = 0;
    }
    this.cells = new Float32Array(q.list); this.queue = null;
    return true;
  }

  block(x, z, half, h) {
    const e = this.eye; let dx = x - e.x, dz = z - e.z; dx -= W * Math.round(dx / W); dz -= W * Math.round(dz / W);
    const d2 = dx * dx + dz * dz; if (d2 > 7000 * h * h || d2 > 9e8) return;          // (what stands less than seven tenths of a degree high is lost in the waves, and hides no sun)
    const d = Math.sqrt(d2), mid = (0.5 + Math.atan2(dx * this.az.y - dz * this.az.x, dx * this.az.x + dz * this.az.y) / TAU) * BINS - 0.5, wide = Math.min(half / Math.max(d, half) * BINS / TAU, BINS / 4), N = this.next;
    for (let i = Math.ceil(mid - wide - 0.5), to = Math.floor(mid + wide + 0.5); i <= to; i++) {
      const j = i & (BINS - 1), o = j * 4, near = h / Math.max(d - 0.93 * this.first[j], 60);
      if (d < this.first2[j]) this.first2[j] = d;
      // (two things a direction: what stands highest against the sky, and what stands highest seen from the water close before the first land)
      if (h * N[o + 3] > N[o + 2] * d) { N[o + 2] = h; N[o + 3] = d; }
      if (near * Math.max(N[o + 1] - 0.93 * this.first[j], 60) > N[o]) { N[o] = h; N[o + 1] = d; }
    }
  }

  // One part in six of the skyline a frame; all of it when the camera has been cut to another place, or the old place's islands would stand in the new one's water.
  stand(u, eye) {
    // (the list is home's, made once behind the title. A country's sea mirrored home's islands: black torn patches on open water. Its own coast is not in the list, its ships are)
    const abroad = !!game.scenery?.islands?.[0]?.place; if (abroad !== !!this.abroad) { this.abroad = abroad; this.eye.x = 1e9; }
    if (!abroad && !this.cells && !this.gather()) return;
    if (this.eye.distanceToSquared(eye) > 4e5) { this.round = 0; this.first.fill(1e6); for (let i = 0; i < ROUNDS * 2; i++) this.part(u, eye); } else this.part(u, eye);
  }

  part(u, eye) {
    const c = this.abroad ? NONE : this.cells, n = c.length / 4, N = this.next;
    if (this.round === 0) {
      this.eye.copy(eye); this.az.copy(this.world.shared.uSunAz.value); const f = this.first; this.first = this.first2; this.first2 = f.fill(1e6);
      for (let i = 0; i < N.length; i += 4) { N[i] = N[i + 2] = 0; N[i + 1] = N[i + 3] = 3e4; }
      // (ships and the carrier: a row of blocks along each)
      const C = game.carrier; if (C?.on && C.pos) this.ship(C.pos.x, C.pos.z, C.heading ?? 0, 165, 24, 21);
      if (C?.on && C.escorts) for (const [x, z, k] of C.escorts) { C.toWorld([x, 0, z], _esc); this.ship(_esc.x, _esc.z, C.heading ?? 0, 65 * k, 7 * k, 13 * k); }
      const all = game.combat?.enemies; if (all) for (let i = 0; i < all.length; i++) { const e = all[i]; if (e.ship && !e.site && e.alive && e.pos) this.ship(e.pos.x, e.pos.z, e.heading ?? 0, 65, 11, 15); }
    }
    for (let i = Math.floor(n * this.round / ROUNDS), to = Math.floor(n * (this.round + 1) / ROUNDS); i < to; i++) this.block(c[i * 4], c[i * 4 + 1], c[i * 4 + 2], c[i * 4 + 3]);
    if (++this.round < ROUNDS) return;
    this.round = 0;
    // (written out a little blurred to either side, as rough water blurs it, each height counting its own distance: a place with nothing on it lowers the height only)
    const d = u.uStand.value.image.data, half = THREE.DataUtils.toHalfFloat; let any = 0;
    for (let i = 0; i < BINS; i++) for (let k = 0; k < 4; k += 2) {
      let h = 0, far = 0;
      for (let b = -3; b <= 3; b++) { const o = ((i + b) & (BINS - 1)) * 4 + k, v = N[o] * (4 - Math.abs(b)); h += v; far += v * N[o + 1]; }
      const o = i * 4 + k; d[o] = half(h / 16); d[o + 1] = half(h > 0 ? far / h : 3e4); if (h > 0) any = 1;
    }
    if (any || this.any) renewed(u.uStand.value);
    this.any = !!any; u.uStandK.value = any;
  }

  ship(x, z, heading, half, wide, h) { const s = Math.sin(heading) * half / 3, c = Math.cos(heading) * half / 3; for (let i = -3; i <= 3; i++) this.block(x + s * i, z + c * i, wide, h); }
}
