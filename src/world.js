// The scenery: sky, sea and clouds, drawn as a few full-screen passes.
import { lendTables } from './textures.js';
import * as THREE from 'three';
import { Pass, makeWeather, makeWaves, makeNoise2D, makeNoise3D, lightFormat, shakePass } from './textures.js';
import { MOMENT } from './moment.js';
import { SeaLight, seaUniforms } from './sea-light.js';
import { BACK_VERT, BACKGROUND_FRAG, CLOUDS_FRAG, CLOUD_ACCUM_FRAG, HEAVE } from './shaders.js';
import { MixedMap, TALL, Standing } from './sky-front.js';
import { Aurora, LIGHT, GLOW } from './aurora.js';
import { DUSK_CLOUD, DUSK_CAPS, DUSK_SUN } from './sky.js';
import { drawWisps, WISPS } from './sky-wisps.js';
import { makeSkyClouds } from './sky-clouds.js';
import { makeGrain } from './sky-grain.js';

// What the clouds may cost: the picture is `cloudScale` times smaller each way than the screen's, a ray takes at most
// `steps` steps, looks `lightSteps` times toward the sun from a step inside cloud (from every step, or with `lightHold` 1
// from every second), and its steps are `stride` times as long as at best. These two are the plain settings; the governor (src/governor.js) has a finer ladder of its own.
export const QUALITY = {
  best:   { cloudScale: 3, steps: 80, lightSteps: 5, stride: 1 },
  smooth: { cloudScale: 4, steps: 56, lightSteps: 5, lightHold: 1, stride: 1.55 },      // (five looks at the light, always: with fewer the inside of a cloud has another colour)
};
// The march's numbers are read from a uniform, not built into the shader: changing them in flight then costs nothing,
// where a new define meant a new shader and a stall of a tenth of a second or more. (shaders.js is written with names.)
const MARCH = 'uniform highp vec4 uMarch;\nuniform highp vec2 uLightN;\n';
const MARCH_DEFINES = { STEPS: 'int(uMarch.w)', LIGHT_STEPS: 'int(uLightN.x)', LIGHT_HOLD: 'uLightN.y', STEP_K: 'uMarch.x', STEP_MIN: 'uMarch.y', STEP_MAX: 'uMarch.z' };

// A full-screen pass whose target is wiped first. A phone's chip works on small tiles of the picture in fast memory
// of its own: unless told that the old picture is not wanted it copies all of it in from main memory before drawing
// over every bit of it. A wipe is free there, and next to nothing on other chips.
export function drawOver(pass, renderer, target) {
  renderer.setRenderTarget(target);
  renderer.clear(true, false, false);
  pass.render(renderer, target);
}

// a picture to draw into, in the bright range the scene needs
function target(w, h, depth, small) {
  const rt = new THREE.WebGLRenderTarget(w, h, { type: small?.type ?? THREE.HalfFloatType, format: small?.format ?? THREE.RGBAFormat, depthBuffer: depth });
  rt.texture.minFilter = rt.texture.magFilter = THREE.LinearFilter;
  rt.texture.generateMipmaps = false;
  return rt;
}

// sixteen places inside a pixel, evenly spread, one a frame (-0.5 to 0.5: _still)
const spread = (i, b) => { let f = 1, r = 0; for (; i > 0; i = Math.floor(i / b)) { f /= b; r += f * (i % b); } return r - 0.5; };
const SHAKE = Array.from({ length: 16 }, (_, i) => [spread(i + 1, 2), spread(i + 1, 3)]);
const ss = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };      // (a smooth step)
const FIRST = 14;      // the frames after a cut that have a ray for every point of the clouds' picture: until a new one weighs no more than it does ever after (uFresh, _still)
// how much higher than its sky's level a cloud hangs here (heave() in shaders.js, in the same words)
export const heave = (x, z) => { x *= 9.58738e-5; z *= 9.58738e-5; return HEAVE * (2.8 + Math.sin(x * 7 + z * 3) + Math.sin(x * -4 + z * 11) + 0.8 * Math.sin(x * 24 - z * 17)); };
// How high above its lowest the tallest cloud of a weather map stands, in metres. Most skies fill a small part of the 5,000 m a
// cloud may have, and a ray that passes over all of them then costs nothing.
const sideOf = l => ({ cloudLift: l.lift ?? 0, cloudDense: l.dense ?? 1, cloudFill: l.fill ?? 0, cloudRag: l.ragged ?? 0, tall: 0 });      // (one layer's numbers, by the names World has them under: cloudAt)
export function ceilingOf(map) {
  if (map.ceiling) return map.ceiling;
  const d = map.data ?? map.texture.image.data;      // (cover and height, 0 to 255, side by side: the picture's own copy)
  let t = 0.04 * 255; for (let i = 0; i < d.length; i += 4) if (d[i] > 0 && d[i + 1] > t) t = d[i + 1];
  t /= 255;
  return map.ceiling = Math.min(5000, t * 5000 + 40);
}

// Where the wind has carried a sky's clouds: under dusk the noise blows through clouds that stand still; a sky with `drift` (metres
// a second) has the whole map carried along (x, z) and the noise with it (u, v), so a cloud keeps its shape and its shadow
// crosses the sea below it
const near = d => d - 65536 * Math.round(d / 65536), blown = (drift, time, o) => {
  if (drift) { o.x = time * drift * 0.92 % 65536; o.z = time * drift * 0.39 % 65536; o.u = -o.x * 12 / 65536; o.v = -o.z * 12 / 65536; }
  else { o.x = o.z = 0; o.u = time * 0.0012; o.v = time * 0.0005; }
  return o;
};

// (the high wisps' picture: sky-wisps.js. One byte a point)
function wispMap() {
  const t = new THREE.DataTexture(drawWisps(), WISPS.w, WISPS.h, THREE.RedFormat, THREE.UnsignedByteType); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.unpackAlignment = 1; t.anisotropy = 2; t.needsUpdate = true; return t;
}

export class World {
  constructor(renderer, atmo, opts = {}) {
    this.renderer = renderer;
    this.atmo = atmo;
    this.qualityName = opts.quality ?? 'best';
    this.cloudsOn = opts.clouds ?? true;

    this.weather = makeWeather(undefined, false);
    const waves = makeWaves(), noise = makeNoise2D();
    this.noise = noise;
    // (dusk's towers in families: what is drawn, and what cloudAt reads. The tables cov and top stay as they were made: the rainbow's and the night's clouds are cut out of them)
    this.weather.texture.image.data.set(makeSkyClouds(DUSK_CLOUD, this.weather, { data: noise.image.data, N: noise.image.width }).data);
    const shape = makeNoise3D(renderer, opts.shapeSize ?? 128, 0, false);
    const detail = makeNoise3D(renderer, 32, 1);
    this.shapeData = shape.image.data; this.shapeN = shape.image.width;     // kept for cloudAt() below
    this._n = [0, 0, 0, 0];

    this.light = lightFormat(renderer, opts.store);        // the scene's own picture in half the bytes, where the chip is good for it (textures.js); null: as ever
    this.shake = this.light ? shakePass(this.light.cut) : null;

    // uniforms every pass shares
    this.shared = {
      uSkyLut: { value: atmo.texture }, uSunDir: { value: atmo.sunDir }, uSunAz: { value: atmo.sunAz },
      uCamPos: { value: new THREE.Vector3() }, uCamRight: { value: new THREE.Vector3() },
      uCamUp: { value: new THREE.Vector3() }, uCamFwd: { value: new THREE.Vector3() },
    };
    this.field = {
      uShape: { value: shape }, uDetail: { value: detail }, uWeather: { value: this.weather.texture },
      uWind: { value: new THREE.Vector3() },
      uDrift: { value: new THREE.Vector3() },                    // metres the wind has carried the weather map; z, how billowy the clouds are
      uMurk: { value: new THREE.Vector4(0, 0, 0, 0) },      // falling snow (setMurk)
      uCloudLook: { value: new THREE.Vector4(0, 0, 0, 0) },     // lift, thinning, fill: see setClouds() and shaders.js
      uCloudSea: { value: new THREE.Vector4(0, 0, 0, 0) },      // a sea of cloud in the valleys of a country: its foot, its top, how much it dims what lies under it, and 1 if there is one (areas/cloud-sea.js)
    };
    this.field.uTear = { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 1, 0)) }; this.field.uTears = { value: 0 };      // (holes in the fog: areas/city-air.js)
    this.fullDense = 1; this.cloudLift = 0; this.cloudDense = 1; this.cloudFill = 0; this.cloudRag = 0; this.cloudBillow = DUSK_CLOUD.billow; this.pace = 1;   // the same three numbers, for cloudAt() below

    this.cloudPass = new Pass(MARCH + CLOUDS_FRAG, {
      ...this.shared, ...this.field, ...MOMENT,
      uMarch: { value: new THREE.Vector4(0.022, 24, 900, 80) }, uLightN: { value: new THREE.Vector2(5, 0) },
      uSunE: { value: new THREE.Vector3() }, uAmbTop: { value: new THREE.Vector3() }, uAmbBot: { value: new THREE.Vector3() },
      uFrame: { value: 0 }, uRush: { value: 0 }, uIn: { value: 0 }, uWall: { value: 0 }, uUnder: { value: new THREE.Vector2() }, uShaft: { value: 0 }, uLast: { value: null }, uGrain: { value: makeGrain() }, uShake: { value: new THREE.Vector3() }, uHazeK: { value: 1 / 42000 }, uFlash: { value: new THREE.Vector4(0, 0, 0, 0) },
      uLookB: { value: new THREE.Vector4(0, 0, 0, 0) }, uSplit: { value: new THREE.Vector4(1, 0, 0, 0) }, uCeiling: { value: ceilingOf(this.weather) }, uTownA: { value: new THREE.Vector4(0, 0, 0, 0) }, uTownB: { value: new THREE.Vector4(0, 0, 0, 0) },
    }, { defines: { ...MARCH_DEFINES } });
    this.prev = { uPrevPos: { value: new THREE.Vector3() }, uPrevRight: { value: new THREE.Vector3(1, 0, 0) }, uPrevUp: { value: new THREE.Vector3(0, 1, 0) }, uPrevFwd: { value: new THREE.Vector3(0, 0, -1) } };
    this.accumPass = new Pass(CLOUD_ACCUM_FRAG, {
      ...this.shared, ...this.prev,
      uCurr: { value: null }, uDist: { value: null }, uHist: { value: null }, uTexel: { value: new THREE.Vector2() }, uRays: { value: new THREE.Vector4() }, uReset: { value: 1 }, uFresh: { value: 0.1 }, uEven: { value: 0.5 }, uMisty: { value: 0 },
    });
    this.accum = []; this.accIdx = 0; this.reset = true;
    this.still = 0; this.seen = 0;                         // how much the view holds still, 0 to 1, and how many frames the clouds' picture has in it (_still)
    this.old = null;                                       // the clouds of the last frame at another size (see _cloudTargets)
    this.bgPass = new Pass(BACKGROUND_FRAG, {
      ...this.shared, ...MOMENT, ...seaUniforms(),
      uSunE: { value: new THREE.Vector3() }, uSunEHigh: { value: new THREE.Vector3() },
      uAmbSky: { value: new THREE.Vector3() }, uAmbZenith: { value: new THREE.Vector3() },
      uWave: { value: waves }, uNoise: { value: noise }, uWisps: { value: wispMap() }, uClouds: { value: null }, uWeather: { value: this.weather.texture }, uDrift: this.field.uDrift,
      uTime: { value: 0 }, uPixelAngle: { value: 0.001 }, uSunDisc: { value: 380 },
      // the rest of what a sky preset sets (applyAtmosphere below); these are the values for 'dusk'
      uWater: { value: new THREE.Vector3(0.010, 0.060, 0.085) }, uVeil: { value: new THREE.Vector4(0.52, 0.74, 0.40, 0.84) },
      uVeilLook: { value: new THREE.Vector4(1, 1, 1, 0.30) }, uDisc: { value: new THREE.Vector2(0.0040, 0.0086) }, uStars: { value: 0 }, uGlint: { value: 1 }, uBow: { value: 0 },
      uTrailA: { value: new THREE.Vector4(0, 0, 1, 0) }, uTrailB: { value: new THREE.Vector4(0, 0, 0, 1) }, uHigh: { value: new THREE.Vector3(0, 0, 0) }, uSea: { value: 1 }, uCloudLow: { value: 1400 }, uFront: { value: new THREE.Vector3(0, 0, 0) },
      uGrid: { value: new THREE.Vector4(1, 1, 1, 1) }, uFeet: { value: 0 }, uFine: { value: 1 }, uNorth: { value: null }, uNorthK: { value: 0 }, uHazeB: { value: 4.6e-5 }, uMurk: this.field.uMurk,
    }, { vertexShader: BACK_VERT });
    this.haze = this.cloudPass.u.uHazeB = this.bgPass.u.uHazeB; this.air = this.haze.value; this.murk = 0;        // how thick the air is at sea level, for whatever has a haze of its own too (the land, trees, lamps)
    this.seaLight = new SeaLight(this);                    // what the sea's shader is told once a frame, and what stands in it (sea-light.js)
    this.aurora = new Aurora(this);                        // the northern lights: asleep but for a clear night near the north
    this.wall = null; this.wallIn = 1;                     // a front that stands (_walled)
    this.meet = null;                                      // two skies' clouds at once, while one gives way to the other (meetClouds)
    this._blown = {}; this.windFrom = [0, 0];              // where the noise stood when this sky's wind took it over
    this.cloudSun = DUSK_SUN; this.cloudAmb = 1;                  // a preset's own strength for sun and skylight on the clouds
    this.shafts = 1; this.caps = DUSK_CAPS;                                 // how much cloud clings to the hills: [ridges, valleys] (sky-caps.js)
    this.setQuality(this.qualityName);
    this.applyAtmosphere();
    this.width = 0; this.height = 0;
  }

  setQuality(name) {
    this.qualityName = QUALITY[name] ? name : 'best';      // (the scenery reads this too: how finely the islands are drawn)
    this.setCost(QUALITY[this.qualityName]);
  }

  // How much work the clouds may be. Safe in flight: no shader is built and the clouds do not flicker.
  setCost(q) {
    const was = this.q, k = q.stride ?? 1;
    this.q = q; this.spare = q.spare ?? 0; this.bgPass.u.uFine.value = 1 - (q.spare ?? (q.cloudScale > 3 ? 2 : 0)) / 3;                 // (the small things of others: LADDER in governor.js)
    this._march(k, q.steps);
    this.cloudPass.u.uLightN.value.set(q.lightSteps, q.lightHold ?? 0);
    if (this.width && (was?.cloudScale !== q.cloudScale || was?.cloudRays !== q.cloudRays)) this._cloudTargets();
  }

  _march(k, steps) { this.cloudPass.u.uMarch.value.set(0.022 * k, 24 * (1 + (k - 1) * 0.45), 900 * (1 + (k - 1) * 0.6), steps); }

  // On the runway, on the deck, in the take-off film and on the way in to land the clouds hardly move across the picture, so
  // what one frame leaves out the next ones can bring: each looks at another point of its (large) pixels and reads the noise
  // finer than its stride allows, the strides are a fifth shorter, and the background draws the picture smooth (cloudsAt in
  // shaders.js). In the fight, where there is no time for it, all of this is off and costs nothing.
  _still(time, frame) {
    const p = this.prev.uPrevPos.value, moved = p.distanceTo(this.shared.uCamPos.value), dt = time - (this.lastTime ?? time);
    if (!this.reset) this.still += (1 - ss(40, 110, dt > 1e-4 ? moved / dt : moved * 60) - this.still) * 0.08;
    this.cloudPass.u.uRush.value = (this.cloudPass.u.uRush.value + Math.min(moved, 60)) % 2275.5556;      // (metres flown, for the threads that stream by inside a cloud; the noise repeats after so many)
    // (how far the eye itself is inside a cloud, and it gets used to it within some fifty metres. The shader took this from each ray's own first cloud: grain, and a flat glow over every wall of cloud close by)
    const c = this.shared.uCamPos.value, inside = Math.min(1, 3 * this.cloudAt(c.x, c.y, c.z)), was = this.cloudPass.u.uIn;
    was.value = this.reset ? inside : was.value + (inside - was.value) * (1 - Math.exp(-moved / 45 - 0.02)); if (was.value < 0.004) was.value = 0;
    if (this.still < 0.02) this.still = 0; else if (this.still > 0.98) this.still = 1;
    const s = this.still, u = this.cloudPass.u, t = this.accumPass.u.uTexel.value, i = frame % 16, k = this.q.stride ?? 1;
    u.uShake.value.set(SHAKE[i][0] * t.x * s, SHAKE[i][1] * t.y * s, 0.9 * s);
    // (after a cut the first frames count for more, so that the picture is clean within a tenth of a second or two)
    this.seen = this.reset ? 0 : this.seen + 1;
    // (round 30: rays coarser than the picture they are gathered in fall elsewhere every frame, in flight too: CLOUD_ACCUM_FRAG. Round 31: but not while there is no old picture to carry on: the first
    // frames after a cut have a ray for every point, in a picture of their own that is held ready, or their clouds' edges stood in steps)
    this.cloudRT = this.fineRT && this.seen < FIRST ? this.fineRT : this.rayRT;
    const a = this.accumPass.u, wide = this.cloudRT === this.fineRT ? null : this.cloudRays; if (wide) { u.uShake.value.x = SHAKE[i][0] * wide.x; u.uShake.value.y = SHAKE[i][1] * wide.y; a.uRays.value.set(wide.x, wide.y, u.uShake.value.x, u.uShake.value.y); } else a.uRays.value.x = 0;
    this._march(k * (1 - 0.2 * s) * this.pace, this.q.steps * (1 + 0.15 * s) / this.pace);      // (pace: a sky with hardly a cloud asks for longer strides: `pace` in its cloud block)
    const L = this.field.uCloudLook.value.x, B = this.cloudPass.u.uSplit.value.w > 0 ? this.cloudPass.u.uLookB.value.x : L; this.bgPass.u.uFeet.value = 1400 + Math.min(L, B) - 20; this.accumPass.u.uMisty.value = Math.min(L, B) < -1000 || this.field.uCloudSea?.value.w > 0.5 ? 1 : 0;
    this.accumPass.u.uFresh.value = Math.max(1 / (this.seen + 1), (wide ? 0.068 : 0.08) - 0.025 * s); this.accumPass.u.uEven.value = Math.max(wide ? 0.2 - 0.18 * s : 0.5 - 0.25 * s, 1 / (this.seen + 1));      // (rays further apart are evened out over a wider patch: so less of it)
  }

  // The sky and the sea as one more thing in the game's one scene (main.js puts it there), drawn behind everything
  // solid. Two savings: the sea's long shader is not run where the aircraft, the land or the hangar's walls will cover
  // it, and the picture is begun once and finished once, where it used to be put away half done (while the shadows
  // were drawn) and fetched back: eight bytes a pixel each way.
  makeBackdrop() {
    const m = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3, fragmentShader: BACKGROUND_FRAG, uniforms: this.bgPass.material.uniforms,
      vertexShader: BACK_VERT,
      depthTest: true, depthWrite: false, depthFunc: THREE.LessEqualDepth,
    });
    const mesh = new THREE.Mesh(this.bgPass.mesh.geometry, m);
    mesh.name = 'backdrop'; mesh.frustumCulled = false; mesh.renderOrder = 1000; mesh.matrixAutoUpdate = false;      // (last of the solid things: the see-through ones come after all of those)
    return this.backdrop = mesh;
  }

  // The water of the cold north, 0 (none of it) to 1: darker and greyer. The scenery says so each frame; only a change sets anything.
  chill(k) {
    if (k === (this.chilled ?? 0)) return;
    const w = this.water ??= this.bgPass.u.uWater.value.toArray(), grey = 0.10 * (w[0] + w[1] + w[2]);
    this.chilled = k;
    this.bgPass.u.uWater.value.set(w[0] + (0.4 * w[0] + 0.5 * grey - w[0]) * k, w[1] + (0.22 * w[1] + 0.8 * grey - w[1]) * k, w[2] + (0.30 * w[2] + grey - w[2]) * k);
  }

  // Take the light from the atmosphere as it now stands. `look` is the rest of a sky preset (sky.js): the sun or
  // moon's disc, stars, the high cloud sheet, the colour of the water. Nothing here adds work to a frame: it only
  // sets numbers the passes already read.
  // (`gently`: one step of a slow change, sky-change.js: the clouds remembered from earlier frames are near enough)
  applyAtmosphere(look, gently) {
    const a = this.atmo, c = this.cloudPass.u, b = this.bgPass.u;
    if (look) {
      b.uSunDisc.value = look.disc; b.uDisc.value.set(look.discSize[0], look.discSize[1]); b.uStars.value = look.stars;
      b.uVeil.value.set(look.veil[0], look.veil[1], look.veil[2], look.veil[3]);
      b.uVeilLook.value.set(look.veilTint[0], look.veilTint[1], look.veilTint[2], look.veilK);
      this.water = look.water; this.chilled = -1;
      b.uWater.value.set(look.water[0], look.water[1], look.water[2]); b.uGlint.value = look.glint; b.uBow.value = this.bow = look.bow ?? 0; b.uHigh.value.set(look.trails ?? 0, look.ice ?? 0, look.flakes ?? 0);
      this.wall = !look.wall ? null : this.wall?.of === look.wall ? this.wall : Object.assign(new Standing(look.wall), { of: look.wall }); if (!gently) this.wallIn = 1; if (!this.wall) c.uWall.value = 0;
      b.uSea.value = look.sea?.[0] ?? 1; b.uFront.value.set(0, 0, look.sea?.[1] ?? 0);      // (the gale everywhere, nowhere, or on one side of a front: see _meeting)
      this.cloudSun = look.cloudSun; this.cloudAmb = look.cloudAmb; this.caps = [look.caps?.[0] ?? 0, look.caps?.[1] ?? 0]; this.shafts = look.under?.[2] ?? 0; c.uUnder.value.set(look.under?.[0] ?? 0, look.under?.[1] ?? 0);
      // (washed air after rain, or noon's, takes less of a far cloud than dusk's dust does)
      this.clear = (0.6 + 0.4 * Math.min(look.mie ?? 1.6, 1.6) / 1.6) * (1 + (look.damp ?? 0)); if (!this.murk) c.uHazeK.value = this.clear / 42000;
      if (!gently) this.reset = true;                      // the clouds remembered from earlier frames are in the old light
    }
    const e = a.sunIrradiance(3.4);
    // (by a high sun a cloud is white, whatever the air has taken out of the light on its way: in the sunlight's own cream a noon heap was the colour of wool)
    const high = Math.min(1, Math.max(0, (a.sunDir.y - 0.25) / 0.35)) * 0.6, y = 0.2126 * e[0] + 0.7152 * e[1] + 0.0722 * e[2];
    // (round 37: and a sun at the horizon is not brick red on them: what comes round it from the whole bright sky there is gold. All of dusk's clouds were one salmon)
    const low = 0.27 * (1 - Math.min(1, Math.max(0, (a.sunDir.y - 0.03) / 0.12))) * (a.sunDir.y > 0 ? 1 : 0);
    c.uSunE.value.set(e[0] + (y - e[0]) * high + (1.12 * y - e[0]) * low, e[1] + (y - e[1]) * high + (1.04 * y - e[1]) * low, e[2] + (y - e[2]) * high + (0.78 * y - e[2]) * low).multiplyScalar(this.cloudSun);
    // (round 39: under a covered sky what lights a cloud is the cover, not the blue: in the greys of the delta, the sands and the peaks its clouds were blue paper before white)
    const S = a.ambSky, grey = this.covered = look ? 0.7 * Math.max(0, 1 - look.disc / 60) * Math.max(0, 1 - 4 * look.stars) : this.covered ?? 0, l = (0.2126 * S[0] + 0.7152 * S[1] + 0.0722 * S[2]) * grey, k = 1 - grey;
    c.uAmbTop.value.set(S[0] * k + 0.985 * l, S[1] * k + l, S[2] * k + 1.035 * l).multiplyScalar(this.cloudAmb);
    c.uAmbBot.value.set(a.ambHorizon[0], a.ambHorizon[1], a.ambHorizon[2]).multiplyScalar(0.3 * this.cloudAmb);
    const eh = a.sunIrradiance(10.5);
    b.uSunEHigh.value.set(eh[0], eh[1], eh[2]);
    b.uAmbSky.value.set(a.ambSky[0], a.ambSky[1], a.ambSky[2]);
    b.uAmbZenith.value.set(a.ambZenith[0], a.ambZenith[1], a.ambZenith[2]);
  }

  // Change the clouds themselves: `map` is a weather map of the same kind makeWeather() gives ({ cov, top, data },
  // built in sky-clouds.js), `look` is { lift, dense, fill }. The picture and the questions the fight asks
  // (cloudAt, cloudBetween) both read what is set here, so they cannot disagree. Nothing is added to a frame.
  setClouds(map, look = {}) {
    const w = this.weather, m = this.meet; this.windFrom ??= [0, 0];
    // (after a change: the noise goes on from where it is, or every cloud would jump into another shape at the last moment)
    if (m && m.b === map) { const o = blown(look.drift ?? 0, m.time, this._blown); this.windFrom[0] = m.u - o.u; this.windFrom[1] = m.v - o.v; } else this.windFrom[0] = this.windFrom[1] = 0;
    this.meet = null;
    if (map && map.data !== w.texture.image.data) {
      w.texture.clearUpdateRanges?.();
      lendTables(w, map);
      w.texture.image.data = map.data; w.texture.needsUpdate = true;
    }
    this.cloudLift = look.lift ?? 0; this.cloudDense = this.fullDense = look.dense ?? 1; this.cloudFill = look.fill ?? 0; this.cloudRag = look.ragged ?? 0; this.pace = look.pace ?? 1;
    this.cloudDrift = look.drift ?? 0; this.cloudBillow = look.billow ?? 0; this.field.uDrift?.value.set(0, 0, this.cloudBillow);
    this.glows = look.glow ? look.thin : null;             // towns whose lamps light the cloud over them, [x, z, how far]
    const cu = this.cloudPass?.u; if (this.bgPass) this.bgPass.u.uCloudLow.value = 1400 + this.cloudLift;
    if (cu) { cu.uSplit?.value.setW(0); cu.uCeiling.value = ceilingOf(map ?? w); cu.uTownA.value.w = cu.uTownB.value.w = 0; this.glows?.forEach((t, i) => { if (i < 2) cu[i ? 'uTownB' : 'uTownA'].value.set(t[0], t[1], 1 / (t[2] * 0.42), 0.32 * look.glow); }); }
    this.field.uCloudLook.value.set(this.cloudLift, this.cloudDense - 1, this.cloudFill, this.cloudRag);
    this.field.uCloudSea?.value.set(1400 + this.cloudLift, 1400 + this.cloudLift + 3300 * (look.thick?.[1] ?? 0.1) * 0.85, look.shade ?? 0.42, look.sea ? 1 : 0);
    this.reset = true;
  }

  // The clouds of two skies at once, `a` giving way to `b` along a front (sky-front.js): { cov, top, N, data } maps and their looks as
  // for setClouds, `foul` as in MixedMap. meetAt(k) moves it on; setClouds(b's) ends it. A few rows of the map are worked out and
  // sent to the chip each frame (16 of 512: about 0.2 ms), so the line moves on without a stall.
  knowMap(map) { ceilingOf(map); }                          // (its one slow question, asked a frame early: sky-change.js)
  // `split`: the two layers lie at quite different heights (dawn's, the mist's). Then each keeps its own height, thickness and
  // look on its own side of the line, with a strip of open sky between them.
  meetClouds(a, b, lookA, lookB, front, foul, split) {
    const w = this.weather, t = this.lastTime ?? 0, oa = blown(lookA.drift ?? 0, t, {}), ob = blown(lookB.drift ?? 0, t, {}), wind = this.field.uWind.value;
    const rx = Math.round(near(oa.x - ob.x) / 128), rz = Math.round(near(oa.z - ob.z) / 128);
    const map = new MixedMap(a, b, rx, rz, front, { data: this.noise.image.data, N: this.noise.image.width }, foul, split ? Math.min(0.45, 0.06 + 1.2 * front.pace) : 0);      // (the strip is wide enough for the rows of the map that are half a second old)
    this.meet = { a, b, lookA, lookB, front, foul, map, rx, rz, k: 0, time: t, u: wind.x, v: wind.z, oa, ob, sea: [0, 0], split: split ? [sideOf(lookA), sideOf(lookB)] : null };
    w.cov = map.cov; w.top = map.top; w.texture.clearUpdateRanges?.(); w.texture.image.data = map.data; w.texture.needsUpdate = true;
    const cu = this.cloudPass.u, wall = foul ? TALL * 5000 + 40 : 0; cu.uCeiling.value = Math.max(ceilingOf(a), ceilingOf(b), wall);
    if (split) { this.meet.split[0].tall = Math.max(ceilingOf(a), foul < 0 ? wall : 0); this.meet.split[1].tall = Math.max(ceilingOf(b), foul > 0 ? wall : 0); }
    this.glows = null; cu.uTownA.value.w = cu.uTownB.value.w = 0;
    this.meetAt(0);
  }
  meetAt(k) {
    const m = this.meet; if (!m) return;
    const A = m.lookA, B = m.lookB, mid = (n, d) => (A[n] ?? d) + ((B[n] ?? d) - (A[n] ?? d)) * k;
    m.k = k; m.front.at(k); this.bgPass.u.uCloudLow.value = 1400 + mid('lift', 0);
    this.cloudLift = mid('lift', 0); this.cloudDense = this.fullDense = mid('dense', 1); this.cloudFill = mid('fill', 0); this.cloudRag = mid('ragged', 0); this.cloudBillow = mid('billow', 0); this.pace = mid('pace', 1);
    if (m.split) this._sides(); else this.field.uCloudLook.value.set(this.cloudLift, this.cloudDense - 1, this.cloudFill, this.cloudRag);
    // the lamps of a town under the cloud (night's) go down or come up with their sky
    const t = B.glow ? B : A.glow ? A : null, g = B.glow ? k : 1 - k; this.glows = t?.thin ?? null;
    t?.thin.forEach((p, i) => { if (i < 2) this.cloudPass.u[i ? 'uTownB' : 'uTownA'].value.set(p[0], p[1], 1 / (p[2] * 0.42), 0.32 * t.glow * g); });
  }
  // ...where the two layers have each their own height: the one the camera is under is the sky's own, the other lies beyond the line
  _sides() {
    const m = this.meet, f = m.front, c = this.shared.uCamPos.value, u = this.cloudPass.u, off = f.line - f.along(c.x, c.z), here = m.split[off > 0 ? 1 : 0], there = m.split[off > 0 ? 0 : 1];
    this.cloudLift = here.cloudLift; this.cloudDense = this.fullDense = here.cloudDense; this.cloudFill = here.cloudFill; this.cloudRag = here.cloudRag;
    this.field.uCloudLook.value.set(here.cloudLift, here.cloudDense - 1, here.cloudFill, here.cloudRag); u.uCeiling.value = here.tall;
    u.uLookB.value.set(there.cloudLift, there.cloudDense - 1, there.cloudFill, there.cloudRag); u.uSplit.value.set(f.dx, f.dz, off, there.tall);
  }
  // ...once a frame: both winds blow, the map slides the last few metres to where the new sky's belongs, and the sea learns where the line is
  _meeting(time) {
    const m = this.meet, k = m.k, a = m.oa, b = m.ob, u0 = a.u, v0 = a.v, u1 = b.u, v1 = b.v, part = d => d - Math.round(d);
    blown(m.lookA.drift ?? 0, time, a); blown(m.lookB.drift ?? 0, time, b); m.time = time;
    m.u += part(a.u - u0) * (1 - k) + part(b.u - u1) * k; m.v += part(a.v - v0) * (1 - k) + part(b.v - v1) * k;
    const x = a.x + near(b.x + m.rx * 128 - a.x) * k, z = a.z + near(b.z + m.rz * 128 - a.z) * k, tex = this.weather.texture, N = m.map.N;
    this.field.uDrift.value.set(x, z, this.cloudBillow); this.field.uWind.value.set(m.u, 0, m.v);
    const n = 16, first = m.map.rows(n, x, z);
    for (let r = 0; r < n; r++) tex.addUpdateRange?.((first + r) % N * N * 4, N * 4);
    tex.needsUpdate = true;
    if (m.split) this._sides();
    const c = this.shared.uCamPos.value, f = m.front, w = 0.5 / f.wide, [ga, gb] = m.sea;
    if (ga !== gb) { const s = gb > ga ? 1 : -1, q = 0.5 + (f.line - f.along(c.x, c.z)) * w; this.bgPass.u.uFront.value.set(-f.dx * w * s, -f.dz * w * s, s > 0 ? q : 1 - q); }
  }

  // A front that stands (sky-front.js, Standing): the gale's sea lies on one side of its line, and ends at the bad weather's far side. The sea knows one line at a time: the nearer.
  // (`wallIn`, 0 to 1: how far it has come out to its line while one sky gives way to another, sky-change.js)
  _walled() {
    const f = this.wall, c = this.shared.uCamPos.value, s = f.along(c.x, c.z), near = s > -f.wide / 2, w = near ? 1 / 2600 : -1 / 4000, q = near ? 0.5 - (s + (1 - this.wallIn) * f.wide) * w : 0.5 - (s + f.wide * this.wallIn) * w;
    this.bgPass.u.uFront.value.set(-f.dx * w, -f.dz * w, q);
    this.cloudPass.u.uWall.value = s > -400 ? 1 : 0;      // (seen from its clear side: CLOUDS_FRAG)
    this.bgPass.u.uBow.value = this.bow * this.wallIn * (s > 0 ? 1 : Math.max(0, 1 + s / 1500));      // (its rainbow is for whoever stands in the sun)
  }

  // How solid the clouds are, as a share of what their sky gives them: they thin out and gather as one sky becomes another.
  // Whoever hides in one loses it as it goes.
  thinClouds(share) {
    this.cloudDense = (this.fullDense ?? 1) * share;
    this.field.uCloudLook.value.y = this.cloudDense - 1;
  }

  // Falling snow (storm.js): the air closes in to a mile or two, for the sea, the land, the sky, the clouds and the jets alike.
  // `k` 0 to 1, `y` the camera's height (it thins on the way up, as the haze does). Numbers the shaders already read: no work added.
  setMurk(k, y = 0) {
    if (this.sand > k) k = this.sand;                      // (a sandstorm, areas/dust.js: it lies over whatever snow there is)
    if (!k && !this.murk) return;
    this.murk = k;
    const more = 1.5e-3 * k, here = more * Math.exp(-Math.max(0, y) / 1300), h = this.atmo.ambHorizon;
    this.haze.value = this.air + more; this.field.uMurk.value.set(h[0], h[1], h[2], here); this.cloudPass.u.uHazeK.value = (this.clear ?? 1) / 42000 + 0.8 * here;
  }

  // How thick the haze of this sky is at sea level (`air` in src/grade.js; jet.js says it each frame): src/air.js.
  // (`dusty`: a country's own air, so many times as thick: areas/desert-sky.js)
  setAir(b) { if (b === this.air || (b *= this.dusty ?? 1) === this.air) return; this.haze.value += b - this.air; this.air = b; }

  // Lightning (storm.js): lights the clouds round a point from inside, and the open sea and shore from above.
  // `near`: how much of it reaches the sea and the shore here (a storm beyond the horizon lights next to none).
  setFlash(x, y, z, k, near = 1) {
    const f = this.cloudPass.u.uFlash.value, a = this.atmo.ambSky;
    if (k <= 0 && f.w === 0) return;
    f.set(x, y, z, k);
    k *= near;
    this.bgPass.u.uAmbSky.value.set(a[0] + 0.12 * k, a[1] + 0.15 * k, a[2] + 0.21 * k);      // (back to the sky's own as k reaches 0)
  }

  // (bare: the briefing table stands in the world's place, with a size of its own: the clouds' pictures wait, `owes`, till the world is seen again)
  resize(w, h, bare = false) {
    this.width = w; this.height = h; this.owes = bare;
    this.hdr?.dispose();
    this.hdr = target(w, h, true, this.light);
    if (!bare) this._cloudTargets();
  }

  // The clouds' own small pictures. When their size changes in flight the last finished one is kept for one frame
  // more, as the memory the new ones are blended into: without it every change of size showed as a flash of grain.
  _cloudTargets() {
    const cw = Math.max(8, Math.round(this.width / this.q.cloudScale)), ch = Math.max(8, Math.round(this.height / this.q.cloudScale));
    const coarse = this.q.cloudRays > this.q.cloudScale, rw = coarse ? Math.max(8, Math.round(this.width / this.q.cloudRays)) : cw, rh = coarse ? Math.max(8, Math.round(this.height / this.q.cloudRays)) : ch;      // (the rays of one frame, where they are fewer than the points they are gathered in)
    this.cloudRays = coarse ? { x: 1 / rw, y: 1 / rh } : null;
    if (this.rayRT && this.rayRT.width === rw && this.rayRT.height === rh && this.accum[0]?.width === cw && this.accum[0].height === ch) return;
    this.rayRT?.dispose(); this.fineRT?.dispose();
    // (changed twice before a frame is drawn, the finished one is the first: the second is still empty, and as a memory it left dark
    // lines round every cloud for a dozen frames)
    if (this.accum.length) { if (this.old) this.accum[this.accIdx].dispose(); else this.old = this.accum[this.accIdx]; this.accum[1 - this.accIdx].dispose(); }
    // the cloud pass writes colour and distance side by side
    const rays = (w, h) => {
      const rt = new THREE.WebGLRenderTarget(w, h, { count: 2, type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false });
      for (const t of rt.textures) { t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; }
      if (this.renderer.extensions?.has?.('EXT_color_buffer_float')) rt.textures[1].format = THREE.RedFormat;      // (how far off: one number, two bytes, not eight)
      return rt;
    };
    this.cloudRT = this.rayRT = rays(rw, rh);
    this.fineRT = coarse ? rays(cw, ch) : null; if (this.fineRT) this.renderer.initRenderTarget?.(this.fineRT);      // (for the first frames after a cut: _still. Made here, on the chip too, so that no cut has to)
    this.accum = [target(cw, ch, false), target(cw, ch, false)];
    this.accumPass.u.uTexel.value.set(1 / cw, 1 / ch); this.bgPass.u.uGrid.value.set(cw, ch, 1 / cw, 1 / ch);
  }

  // ---- the cloud shape again, worked out here instead of on the graphics chip, so the game can ask
  // "is this point inside a cloud?" and "is there cloud between these two?" (lock-on, hiding from missiles).
  // It follows cloudDensity() in shaders.js, without the fine wisps.
  cloudAt(x, y, z) {
    const m = this.meet, L = m?.split ? m.split[m.front.along(x, z) < m.front.line ? 1 : 0] : this;      // (which side of a front that parts two layers)
    if (y <= 1400 + L.cloudLift) return 0;
    const h = (y - 1400 - L.cloudLift - (L.cloudRag > 0 || L.cloudLift < -1000 ? 0 : heave(x - (this.field.uDrift?.value.x ?? 0), z - (this.field.uDrift?.value.y ?? 0)))) / 5000;
    if (h <= 0 || y >= 6400) return 0;
    const w = this.weather, N = w.N, M = N - 1, gone = this.field.uDrift?.value;
    const rise = h * 5000, qx = x - 0.295 * rise, qz = z - 0.123 * rise, deck = L.cloudRag > 0, sway = deck ? 45 : Math.min(rise * 0.35, 95), bent = deck ? 20 : 0;          // (leant() in shaders.js: it leans, and swells out here and draws in there)
    const lx = qx + sway * (Math.sin(qz * 0.0046019 + rise * 0.0050) + 0.25 * Math.sin(qx * 0.0111215 - rise * 0.0121 + 1.7)) + bent * Math.sin(qz * 0.0263 + 1.1 + 0.8 * Math.sin(qx * 0.0107)), lz = qz + sway * (Math.sin(qx * 0.0046019 - rise * 0.0043) + 0.25 * Math.sin(qz * 0.0111215 + rise * 0.0133 + 1.7)) + bent * Math.sin(qx * 0.0263 + 2.7 + 0.8 * Math.sin(qz * 0.0107));
    const fx = (lx - (gone?.x ?? 0)) / 128 - 0.5, fz = (lz - (gone?.y ?? 0)) / 128 - 0.5, x0 = Math.floor(fx), z0 = Math.floor(fz), tx = fx - x0, tz = fz - z0;
    const i00 = (z0 & M) * N + (x0 & M), i10 = (z0 & M) * N + ((x0 + 1) & M), i01 = ((z0 + 1) & M) * N + (x0 & M), i11 = ((z0 + 1) & M) * N + ((x0 + 1) & M);
    // (read from the very bytes the picture reads. The tables they were made from, 2 MB a sky, need not be kept for this)
    const a = w.texture.image.data, k00 = (1 - tx) * (1 - tz) / 255, k10 = tx * (1 - tz) / 255, k01 = (1 - tx) * tz / 255, k11 = tx * tz / 255;
    let cov = a[i00 * 4] * k00 + a[i10 * 4] * k10 + a[i01 * 4] * k01 + a[i11 * 4] * k11; if (this.field.uTears?.value > 0.5) for (const q of this.field.uTear.value) if (q.w > 0) cov *= 1 - q.w * (1 - ss(0.55 * q.z, q.z, Math.hypot(lx - q.x, lz - q.y)));
    if (cov < (this.cloudBillow > 0.84 && L.cloudFill < 0.31 ? 0.035 : 0.004)) return 0;      // (BARE in shaders.js)
    const g = a[i00 * 4 + 1] * k00 + a[i10 * 4 + 1] * k10 + a[i01 * 4 + 1] * k01 + a[i11 * 4 + 1] * k11 + (this.field.uCloudSea?.value.w > 0.5 ? (a[i00 * 4 + 2] * k00 + a[i10 * 4 + 2] * k10 + a[i01 * 4 + 2] * k01 + a[i11 * 4 + 2] * k11) / 255 : 0), hr = h / Math.max(g, 0.04);
    if (hr >= 1) return 0;
    const S = 12 / 65536, wind = this.field.uWind.value, b = this.cloudBillow || 0, top = h / hr;
    const thin = 1 - 1.1 * L.cloudFill * ss(0.19, 0.36, h), covH = cov * ss(0, 0.06, hr) * (1 - ss(0.3, 1, hr)) * thin;
    if (covH <= 0.001) return 0;
    const T = this.field.uCloudSea?.value.w > 0.5 || L.cloudLift < -1000, n = T ? this._aslant(x, y, z, S, wind) : this._shape(x * S + wind.x, y * S + wind.y, z * S + wind.z), fbm = n[1] * 0.625 + n[2] * 0.25 + n[3] * 0.125;
    const up = L.cloudRag > 0 ? Math.min(L.cloudRag * (1.9 * Math.max(0.95 - cov, 0) + 1.9 * Math.min(1, Math.max(0, 0.86 - 0.45 * n[1] - 0.30 * n[2] - 0.25 * n[3]))), 0.085) : Math.min(0.13 * Math.min(1, Math.max(0, 1.02 - n[1] - 0.35 * cov)), 0.3 * g), hh = hr - up / Math.max(top, 0.04);      // (hh: above the underside, which hangs in rolls and udders, as solid() in shaders.js has it)
    if (hh < 0) return 0;
    const fill = L.cloudFill * (1 - ss(0.24, 0.42, h - up)) * (L.cloudRag > 0 ? ss(0, L.cloudRag, h - up) * ss(0.02, 0.40, cov) : 1);
    const torn = ((n[0] - (fbm - 1)) / (2 - fbm) - 0.61) * 2.9;
    const xt = Math.min(1, Math.max(0, torn) + cov * fill) - 1 + covH;
    const big = ss(0.08, 0.55, top), dk = L.cloudRag > 0.02, bump = Math.min(1, Math.max(0, 0.5 + ((dk ? n[1] * 0.62 + n[2] * 0.26 + n[3] * 0.12 : n[1] * (0.05 + 0.51 * big) + n[2] * (0.35 - 0.07 * big) + n[3] * (0.60 - 0.44 * big)) - 0.65) * (4.2 - 0.6 * big)));      // (dk: DECK in shaders.js)
    const foot = 0.76 + 0.44 * Math.min(1, Math.max(0, 1.455 - 1.82 * cov)), bite = (foot + (1 - foot) * ss(0.02, 0.55, hh)) * (1 - 1.5 * fill * ss(0.30, 0.72, cov)) + 2 * Math.max(L.cloudRag, 0) * (1 - ss(0, 0.2, hh));
    const side = 1 - Math.min(Math.max(cov - big * hr * (0.86 - 0.80 * n[1]), 0) * (1.5 - 0.38 * big), 1), roof = ss(1 - Math.min(0.75, 0.155 / Math.max(top, 0.04)), 1, hr);
    const xh = Math.max(1 - Math.sqrt(side * side + roof * roof), 0) * ss(0, 0.03 + 0.45 * Math.min(1, Math.max(0, 0.74 - n[2])), hh) * (0.6 + 0.4 * thin) * 1.28 - 0.19 * roof - bite * (1 - bump), deep = 1.05 - 0.57 * big;
    const eaten = 0.42 * (0.30 + (dk ? 0.25 : 0.92) * b), d = (Math.min(1, (xt + (xh - xt) * b) / (covH + (deep - covH) * b)) - eaten) / (1 - eaten);        // (what the fine noise eats off the edges, on average)
    return d <= 0 ? 0 : Math.min(1, d * (1 + 5.2 * b)) * (0.6 + 0.8 * Math.min(1, hr)) * L.cloudDense;
  }

  // Can there be any cloud at all within r metres of a place, up to 95 m to the side of where the map has it (leant() in shaders.js)? Asked of the map alone: no is certain, yes is not. For the mist on the aircraft (Jet._mist)
  cloudNear(x, y, z, r) {
    const low = 1400 + this.field.uCloudLook.value.x, gone = this.field.uDrift.value, w = this.weather, N = w.N, M = N - 1, d = w.texture.image.data; if (y + r < low) return false;
    const up = Math.max(y - low, 0), qx = x - 0.295 * up - gone.x, qz = z - 0.123 * up - gone.y, wide = r + 125 + 0.3 * r, x1 = Math.floor((qx + wide) / 128 + 0.5), z1 = Math.floor((qz + wide) / 128 + 0.5);
    for (let j = Math.floor((qz - wide) / 128 - 0.5); j <= z1; j++) for (let i = Math.floor((qx - wide) / 128 - 0.5); i <= x1; i++) { const k = ((j & M) * N + (i & M)) * 4; if (d[k] > 1 && y - r < low + Math.max(d[k + 1] / 255, 0.04) * 5000 + 600) return true; }
    return false;
  }

  // ...as a sea of cloud reads it (aslant() in shaders.js)
  _aslant(x, y, z, S, w) {
    const a = 0.5850 * x - 0.4110 * y + 0.6991 * z, b = 0.7351 * x + 0.6330 * y - 0.2430 * z, c = -0.3426 * x + 0.6561 * y + 0.6725 * z;
    return this._shape((a + 250 * Math.sin(b * 0.0019) + 60 * Math.sin(c * 0.0071 + 2.2)) * S + w.x, (b + 250 * Math.sin(c * 0.0019 + 1.7) + 60 * Math.sin(a * 0.0071 + 0.4)) * S + w.y, (c + 250 * Math.sin(a * 0.0019 + 3.1) + 60 * Math.sin(b * 0.0071 + 5.0)) * S + w.z);
  }

  // One blended sample of the big cloud-shape noise, wrapping round at the edges.
  _shape(u, v, w) {
    const N = this.shapeN, M = N - 1, d = this.shapeData, out = this._n;
    const x = (u - Math.floor(u)) * N - 0.5, y = (v - Math.floor(v)) * N - 0.5, z = (w - Math.floor(w)) * N - 0.5;
    const x0 = Math.floor(x), y0 = Math.floor(y), z0 = Math.floor(z), fx = x - x0, fy = y - y0, fz = z - z0;
    out[0] = out[1] = out[2] = out[3] = 0;
    for (let k = 0; k < 8; k++) {
      const dx = k & 1, dy = (k >> 1) & 1, dz = k >> 2;
      const wgt = (dx ? fx : 1 - fx) * (dy ? fy : 1 - fy) * (dz ? fz : 1 - fz) / 255;
      const i = ((((z0 + dz) & M) * N + ((y0 + dy) & M)) * N + ((x0 + dx) & M)) * 4;
      out[0] += d[i] * wgt; out[1] += d[i + 1] * wgt; out[2] += d[i + 2] * wgt; out[3] += d[i + 3] * wgt;
    }
    return out;
  }

  // How much cloud lies on the straight line between two points: 0 is clear air, above about 1 it hides what is behind.
  cloudBetween(a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, len = Math.hypot(dx, dy, dz);
    const n = Math.min(64, Math.max(4, Math.ceil(len / 75))), ds = len / n;
    let tau = 0;
    for (let i = 0; i < n && tau < 3; i++) {
      const t = (i + 0.5) / n;
      tau += this.cloudAt(a.x + dx * t, a.y + dy * t, a.z + dz * t) * 0.05 * ds;
    }
    return tau;
  }

  // The finished clouds for this frame: light in rgb, how much shows through in alpha.
  get cloudTexture() { return this.accum[this.accIdx].texture; }

  setCamera(camera) {
    camera.updateMatrixWorld();
    const e = camera.matrixWorld.elements, s = this.shared;
    const th = Math.tan(camera.fov * Math.PI / 360);
    s.uCamRight.value.set(e[0], e[1], e[2]).multiplyScalar(th * camera.aspect);
    s.uCamUp.value.set(e[4], e[5], e[6]).multiplyScalar(th);
    s.uCamFwd.value.set(-e[8], -e[9], -e[10]);
    s.uCamPos.value.set(e[12], e[13], e[14]);
    this.bgPass.u.uPixelAngle.value = 2 * th / this.height;
  }

  // Two airliners' worth of traffic high above everything: only the lines they draw are ever seen (shaders.js, trail()).
  // Each crosses the repeating world for ever; these are the places of their nearest copies, from the camera.
  _overhead(time) {
    const c = this.shared.uCamPos.value, L = 65536, near = d => d - L * Math.round(d / L), u = this.bgPass.u;
    const put = (v, x, z, dx, dz, speed) => v.set(near(x + dx * speed * time - c.x), near(z + dz * speed * time - c.z), dx, dz);
    put(u.uTrailA.value, 36000, 30000, 0.829, -0.559, 236); put(u.uTrailB.value, 12000, 16000, -0.391, 0.920, 251);
  }

  // The northern lights, and what they lend the clouds under them (the land and the aircraft take theirs in scenery.js)
  _northern(time) {
    const n = this.aurora, was = n.light, a = this.atmo.ambSky, k = 0.55 * this.cloudAmb;
    n.update(this.shared.uCamPos.value, time, Math.min(1, this.bgPass.u.uStars.value / 0.9));
    if (n.light || was) this.cloudPass.u.uAmbTop.value.set(a[0] * this.cloudAmb + LIGHT[0] * GLOW * k * n.light, a[1] * this.cloudAmb + LIGHT[1] * GLOW * k * n.light, a[2] * this.cloudAmb + LIGHT[2] * GLOW * k * n.light);
  }

  // The scene is drawn, and its picture is still the one drawn into: if that keeps light in four bytes a point, it is shaken by half a step before it is put away (textures.js, lightFormat)
  finish() {
    if (!this.shake) return;
    this.shake.u.uTurn.value = 5.588238 * (this.turns = ((this.turns ?? 0) + 1) % 64); this.renderer.render(this.shake.scene, this.shake.camera);
  }

  // Draws sky, sea and clouds into this.hdr. Whatever comes next (the jet) draws on top of it.
  render(camera, time, frame) {
    const r = this.renderer;
    this.setCamera(camera);
    this._still(time, frame);
    const camKm = Math.max(0.02, this.shared.uCamPos.value.y / 1000);
    const e = this.atmo.sunIrradiance(camKm);
    this.bgPass.u.uSunE.value.set(e[0], e[1], e[2]);
    this.sunAtCamera = e;
    if (this.onRender) this.onRender(camera, time);       // the scenery places its islands for this camera (scenery.js)
    this.bgPass.u.uTime.value = time;
    if (this.bgPass.u.uHigh.value.x > 0) this._overhead(time);
    this._northern(time);
    this.lastTime = time;
    if (this.meet) this._meeting(time);
    else {
      const o = this.blows?.(this._blown, time) ?? blown(this.cloudDrift, time, this._blown);          // (blows: a country whose wind turns: areas/charter-air.js)
      this.field.uDrift.value.set(o.x, o.z, this.cloudBillow); this.field.uWind.value.set(o.u + this.windFrom[0], 0, o.v + this.windFrom[1]);
    }
    if (this.wall) this._walled();
    if (this.glows) for (let i = 0; i < this.glows.length && i < 2; i++) {      // (the copy of the town nearest the camera: the world repeats)
      const t = this.glows[i], v = this.cloudPass.u[i ? 'uTownB' : 'uTownA'].value, c = this.shared.uCamPos.value;
      v.x = t[0] - 65536 * Math.round((t[0] - c.x) / 65536); v.y = t[1] - 65536 * Math.round((t[1] - c.z) / 65536);
    }
    this.seaLight.update();
    this.cloudPass.u.uFrame.value = frame % 64;

    const next = 1 - this.accIdx;
    if (this.cloudsOn) {
      const a = this.accumPass.u, cu = this.cloudPass.u;
      cu.uLast.value = (this.old ?? this.accum[this.accIdx]).texture; cu.uShaft.value = this.reset ? 0 : this.shafts;      // (shadows in the haze are read out of the last picture: after a cut there is none)
      drawOver(this.cloudPass, r, this.cloudRT);
      a.uCurr.value = this.cloudRT.textures[0]; a.uDist.value = this.cloudRT.textures[1];
      a.uHist.value = (this.old ?? this.accum[this.accIdx]).texture; a.uReset.value = this.reset ? 1 : 0;
      drawOver(this.accumPass, r, this.accum[next]);
    } else {
      r.setRenderTarget(this.accum[next]);
      r.setClearColor(0x000000, 1); r.clear(true, false, false);
    }
    this.accIdx = next; this.reset = false;
    if (this.old) { this.old.dispose(); this.old = null; }
    const s = this.shared, p = this.prev;
    p.uPrevPos.value.copy(s.uCamPos.value); p.uPrevRight.value.copy(s.uCamRight.value);
    p.uPrevUp.value.copy(s.uCamUp.value); p.uPrevFwd.value.copy(s.uCamFwd.value);
    this.bgPass.u.uClouds.value = this.cloudTexture;
    if (!this.backdrop?.parent) drawOver(this.bgPass, r, this.hdr);      // (in the scene it is drawn with the scene)
  }
}
