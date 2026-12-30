// Sunset atmosphere, worked out once on the CPU.
// Single scattering (Rayleigh + Mie + ozone) with a small multiple-scattering fill.
// Everything else in the scene (sky, haze, cloud light, jet light) reads from this,
// so the colours stay consistent with each other.
import * as THREE from 'three';

const PI = Math.PI;
const RG = 6360.0;            // planet radius, km
const RT = 6460.0;            // top of atmosphere, km
const HR = 8.0;               // Rayleigh scale height, km
const HM = 1.2;               // Mie scale height, km
const BETA_R = [5.802e-3, 13.558e-3, 33.1e-3];   // per km
const BETA_O = [0.650e-3, 1.881e-3, 0.085e-3];   // ozone absorption, per km
const MIE_G = 0.8;
const MAUVE = [1.10, 0.93, 1.12];       // what the low sky away from the sun is pulled toward (a preset's `dustTo` may name another: at dawn that air is peach, not mauve)

export const LUT_W = 128;     // azimuth away from the sun, 0..180 degrees
export const LUT_H = 64;      // elevation 0..90 degrees, packed toward the horizon
const AMB_ALTS = [0, 1, 2.5, 5, 9, 14, 22, 35, 60];   // km

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function distToTop(r, mu) {
  const disc = r * r * (mu * mu - 1) + RT * RT;
  return -r * mu + Math.sqrt(Math.max(disc, 0));
}

function hitsGround(r, mu) {
  return mu < 0 && r * r * (mu * mu - 1) + RG * RG >= 0;
}

// Optical depth (Rayleigh, Mie, ozone columns) from radius r along cos-zenith mu to space.
function opticalDepth(r, mu, n, out) {
  const L = distToTop(r, mu);
  let oR = 0, oM = 0, oO = 0;
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * (i / n), a1 = ((i + 1) / n) * ((i + 1) / n);
    const t = L * (a0 + a1) * 0.5, dt = L * (a1 - a0);
    const h = Math.sqrt(r * r + t * t + 2 * r * mu * t) - RG;
    oR += Math.exp(-h / HR) * dt;
    oM += Math.exp(-h / HM) * dt;
    oO += Math.max(0, 1 - Math.abs(h - 25) / 15) * dt;
  }
  out[0] = oR; out[1] = oM; out[2] = oO;
}

// Under a storm: the air below its deck is dark with rain, all but one long gap low down toward where the sun is, torn along its top, and a small one far round from it. It is
// laid into the sky's own table, so that the haze on the sea, on the land and before the clouds, the mirror of the water and the light on wet metal all have it, and no
// frame pays for it. (`gap` in sky.js: dark, light: what is left of the pale even grey there was; over: high up; haze: how much of the gap's light the haze has; top: degrees, how high the gap stands; wide: degrees from the sun, where it narrows and ends)
const DARK = [0.88, 0.975, 1.09], PALE = [1.07, 1.02, 0.90];
export function gapAt(g, a, e, out) {
  const w = 0.50 * Math.sin(a * 0.21 + 1.3) + 0.30 * Math.sin(a * 0.53 + 0.4) + 0.20 * Math.sin(a * 1.17 + 2.2);
  const open = Math.max(1 - smooth(g.wide[0], g.wide[1], a), 0.45 * smooth(112, 134, a) * (1 - smooth(140, 164, a))), top = g.top * (1 + (g.torn ?? 0.55) * w) * (0.25 + 0.75 * open);
  // (the lowest third of a degree is what haze is painted with (hazeColor in shaders.js), on hills and scud that stand far up out of the gap too: as bright as the gap they were white
  // paper before a dark sky, and the sea under it was pale to one's feet. So it has a part of it only, and the water ends dark against the light, as it does)
  const band = open * (1 - smooth(0.35 * top, 1.5 * top + 0.4, e)) * (g.haze + (1 - g.haze) * smooth(0.36, 0.9, e)), deep = g.dark + (g.over - g.dark) * smooth(9, 40, e);
  const D = g.deep ?? DARK, P = g.pale ?? PALE; for (let c = 0; c < 3; c++) out[c] *= deep * D[c] * (1 - band) + g.light * P[c] * band;      // (a country's own colours for the two: areas/fire-sky.js)
  return out;
}

export class Atmosphere {
  constructor(opts = {}) {
    this.sunElevation = (opts.sunElevationDeg ?? 1.4) * PI / 180;
    this.sunAzimuth = (opts.sunAzimuthDeg ?? 20) * PI / 180;   // measured from -Z toward +X
    this.mieScale = opts.mieScale ?? 1.6;
    this.E0 = opts.E0 ?? 20.0;
    this.viewAltKm = opts.viewAltKm ?? 2.6;
    this.msStrength = opts.msStrength ?? 1.5;
    // A sky preset (sky.js) may grade the result; left like this, the sky is exactly as worked out.
    this.dustTo = MAUVE;
    this.belt = opts.belt ?? 0.6;              // the blue-grey band that lies on the horizon away from a low sun, and the rose over it (round 38: without it an evening from 3,000 m was an empty beige band, sea and sky one)
    this.dust = opts.dust ?? 0.7;              // how far the low sky away from the sun is pulled toward dusty mauve
    this.skySat = 1;                           // colourfulness of the finished sky (0 is grey)
    this.skyTint = [1, 1, 1];                  // and a tint and strength on top
    this.skyLift = 0;                          // brightens the sky toward the top (an overcast sky is bright overhead)
    this.sunTint = [1, 1, 1];                  // tint and strength of the sunlight (or moonlight) itself
    this.kept = new Map();                     // finished skies by name, so going back to one costs nothing
    this.lutData = new Float32Array(LUT_W * LUT_H * 4);
    this.texture = null;
    this.sunDir = new THREE.Vector3();
    this.sunAz = new THREE.Vector2();
    this.update();
  }

  get betaMs() { return 3.996e-3 * this.mieScale; }
  get betaMe() { return 4.44e-3 * this.mieScale; }

  // Sunlight colour and strength reaching altitude hKm (irradiance on a surface facing the sun).
  sunIrradiance(hKm, out = [0, 0, 0]) {
    const r = RG + hKm, mu = Math.sin(this.sunElevation);
    if (hitsGround(r, mu)) { out[0] = out[1] = out[2] = 0; return out; }
    const od = [0, 0, 0];
    opticalDepth(r, mu, 48, od);
    for (let c = 0; c < 3; c++) {
      out[c] = this.E0 * Math.exp(-(BETA_R[c] * od[0] + this.betaMe * od[1] + BETA_O[c] * od[2])) * this.sunTint[c];
    }
    return out;
  }

  // Light scattered toward the eye along (vx, vy, vz) from radius r0; the sun sits in the y-z plane.
  // With an ambient table, light that has already bounced around the sky is added in as well.
  _scatter(r0, vx, vy, vz, N, M, amb, out) {
    const sy = Math.sin(this.sunElevation), sz = Math.cos(this.sunElevation);
    const discG = r0 * r0 * (vy * vy - 1) + RG * RG;
    const L = (vy < 0 && discG >= 0) ? (-r0 * vy - Math.sqrt(discG)) : distToTop(r0, vy);
    const cosT = vy * sy + vz * sz;
    const phR = 3 / (16 * PI) * (1 + cosT * cosT);
    const g = MIE_G, g2 = g * g;
    const phM = 3 / (8 * PI) * ((1 - g2) * (1 + cosT * cosT)) / ((2 + g2) * Math.pow(1 + g2 - 2 * g * cosT, 1.5));
    const bMs = this.betaMs, bMe = this.betaMe, od = [0, 0, 0], am = [0, 0, 0];
    let oR = 0, oM = 0, oO = 0, sr = 0, sg = 0, sb = 0;
    for (let i = 0; i < N; i++) {
      const a0 = (i / N) * (i / N), a1 = ((i + 1) / N) * ((i + 1) / N);
      const t = L * (a0 + a1) * 0.5, dt = L * (a1 - a0);
      const px = vx * t, py = r0 + vy * t, pz = vz * t;
      const r = Math.sqrt(px * px + py * py + pz * pz), h = Math.max(0, r - RG);
      const dR = Math.exp(-h / HR), dM = Math.exp(-h / HM), dO = Math.max(0, 1 - Math.abs(h - 25) / 15);
      oR += dR * dt * 0.5; oM += dM * dt * 0.5; oO += dO * dt * 0.5;
      const muS = (py * sy + pz * sz) / r;
      const lit = !hitsGround(r, muS);
      if (lit) opticalDepth(r, muS, M, od);
      if (amb) this._ambientAt(h, amb, am);
      for (let c = 0; c < 3; c++) {
        let s = 0;
        if (lit) s += this.E0 * Math.exp(-(BETA_R[c] * od[0] + bMe * od[1] + BETA_O[c] * od[2])) * (BETA_R[c] * dR * phR + bMs * dM * phM);
        if (amb) s += am[c] * (BETA_R[c] * dR + bMs * dM) * this.msStrength;
        s *= Math.exp(-(BETA_R[c] * oR + bMe * oM + BETA_O[c] * oO)) * dt;
        if (c === 0) sr += s; else if (c === 1) sg += s; else sb += s;
      }
      oR += dR * dt * 0.5; oM += dM * dt * 0.5; oO += dO * dt * 0.5;
    }
    out[0] = sr; out[1] = sg; out[2] = sb;
  }

  _ambientAt(h, table, out) {
    const A = AMB_ALTS;
    let i = 0;
    while (i < A.length - 2 && h > A[i + 1]) i++;
    const f = Math.min(1, Math.max(0, (h - A[i]) / (A[i + 1] - A[i])));
    for (let c = 0; c < 3; c++) out[c] = table[i * 3 + c] * (1 - f) + table[(i + 1) * 3 + c] * f;
  }

  // Average brightness of the whole sky as seen from a handful of heights: the light a parcel of air
  // receives from everywhere except the sun itself.
  _buildAmbient() {
    const table = new Float32Array(AMB_ALTS.length * 3), o = [0, 0, 0];
    AMB_ALTS.forEach((h, k) => {
      let w = 0; const s = [0, 0, 0];
      for (let j = 0; j < 8; j++) {
        const e = -PI / 2 + PI * (j + 0.5) / 8, ww = Math.cos(e);
        for (let a = 0; a < 6; a++) {
          const az = PI * (a + 0.5) / 6;
          this._scatter(RG + h, Math.cos(e) * Math.sin(az), Math.sin(e), Math.cos(e) * Math.cos(az), 12, 8, null, o);
          s[0] += o[0] * ww; s[1] += o[1] * ww; s[2] += o[2] * ww; w += ww;
        }
      }
      table[k * 3] = s[0] / w; table[k * 3 + 1] = s[1] / w; table[k * 3 + 2] = s[2] / w;
    });
    return table;
  }

  // Bilinear read of the table on the CPU (used for ambient colours).
  sample(dirX, dirY, dirZ, out = [0, 0, 0]) {
    const el = Math.asin(Math.min(1, Math.max(0, dirY)));
    const v = Math.sqrt(el / (PI / 2));
    const hl = Math.hypot(dirX, dirZ) || 1;
    const cosA = (dirX * this.sunAz.x + dirZ * this.sunAz.y) / hl;
    const u = Math.acos(Math.min(1, Math.max(-1, cosA))) / PI;
    const fx = u * (LUT_W - 1), fy = v * (LUT_H - 1);
    const x0 = Math.floor(fx), y0 = Math.floor(fy);
    const x1 = Math.min(LUT_W - 1, x0 + 1), y1 = Math.min(LUT_H - 1, y0 + 1);
    const tx = fx - x0, ty = fy - y0, d = this.lutData;
    for (let c = 0; c < 3; c++) {
      const a = d[(y0 * LUT_W + x0) * 4 + c], b = d[(y0 * LUT_W + x1) * 4 + c];
      const e = d[(y1 * LUT_W + x0) * 4 + c], f = d[(y1 * LUT_W + x1) * 4 + c];
      out[c] = (a * (1 - tx) + b * tx) * (1 - ty) + (e * (1 - tx) + f * tx) * ty;
    }
    return out;
  }

  // Remember the sky as it stands under a name.
  keep(name) {
    this.kept.set(name, {
      lut: this.lutData, half: this.half, ambSky: this.ambSky, ambHorizon: this.ambHorizon, ambZenith: this.ambZenith,
      el: this.sunElevation, az: this.sunAzimuth, sunDir: this.sunDir.clone(), sunAz: this.sunAz.clone(),
    });
  }

  // Change to a named sky: p holds the sun (or moon) and the grade, see sky.js. The first use of a name works its
  // table out (about a fifth of a second); after that it is kept, and going back to it costs next to nothing.
  // The table, the sun's direction and the ambient colours are changed in place, so everything that already
  // reads them (sea, clouds, jets, land) follows without being told.
  use(name, p) {
    this.sunElevation = p.el * PI / 180; this.sunAzimuth = p.az * PI / 180;
    this.mieScale = p.mie; this.msStrength = p.ms; this.E0 = p.E0; this.dust = p.dust; this.belt = p.belt ?? 0; this.dustTo = p.dustTo ?? MAUVE;
    this.skySat = p.sat; this.skyTint = p.tint; this.skyLift = p.lift; this.sunTint = p.sunTint; this.gap = p.gap;
    const k = this.kept.get(name);
    if (!k) {
      this.lutData = new Float32Array(LUT_W * LUT_H * 4);
      this.update();
      this.keep(name);
      return false;
    }
    this.sunElevation = k.el; this.sunAzimuth = k.az;       // to the last digit, as it was when kept
    this.sunDir.copy(k.sunDir); this.sunAz.copy(k.sunAz);
    this.lutData = k.lut; this.half = k.half;
    this.ambSky = k.ambSky; this.ambHorizon = k.ambHorizon; this.ambZenith = k.ambZenith;
    this.texture.image.data = k.half; this.texture.needsUpdate = true;
    return true;
  }

  // Work a named sky out and keep it without changing to it (scenery.js asks while a briefing is on screen, so the
  // flight itself starts without a pause). The sky in use is put back exactly as it was. False if already kept.
  prepare(name, p) {
    if (this.kept.has(name)) return false;
    const it = this._aside(p); it.update(); it.keep(name);
    return true;
  }
  // An atmosphere of its own for sums: what it is told stays with it, what it is not told it reads here; the finished skies are shared.
  _aside(p) {
    const it = Object.create(this);
    it.texture = { image: {} }; it.sunDir = new THREE.Vector3(); it.sunAz = new THREE.Vector2(); it.lutData = new Float32Array(LUT_W * LUT_H * 4);
    it.sunElevation = p.el * PI / 180; it.sunAzimuth = p.az * PI / 180; it.mieScale = p.mie; it.msStrength = p.ms; it.E0 = p.E0; it.dust = p.dust; it.belt = p.belt ?? 0; it.dustTo = p.dustTo ?? MAUVE;
    it.skySat = p.sat; it.skyTint = p.tint; it.skyLift = p.lift; it.sunTint = p.sunTint; it.gap = p.gap;
    return it;
  }
  // The same in small pieces, for while somebody flies: a list of things to do one after another, one a frame (a tenth of a second in all, in 18 parts).
  pieces(name, p) {
    let it = null, amb = null;
    const does = f => () => { if (it || !this.kept.has(name)) f(); }, out = [does(() => { it = this._aside(p); it._aim(); amb = it._buildAmbient(); })];
    for (let y = 0; y < LUT_H; y++) out.push(does(() => it._rows(y, y + 1, amb)));      // (a row at a time since round 43: four were 8 ms here and 40 on a slow tablet; as many a frame as there is time for: scenery.js)
    out.push(does(() => { it._finish(); it.keep(name); }));
    return out;
  }

  update() { this._aim(); this._rows(0, LUT_H, this._buildAmbient()); this._finish(); }
  _aim() {
    const el = this.sunElevation, az = this.sunAzimuth;
    this.sunDir.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
    this.sunAz.set(Math.sin(az), -Math.cos(az));
  }
  _rows(from, to, amb) {
    const out = [0, 0, 0], d = this.lutData, r0 = RG + this.viewAltKm;
    const sat = this.skySat, tint = this.skyTint, lift = this.skyLift;
    const graded = sat !== 1 || lift !== 0 || tint[0] !== 1 || tint[1] !== 1 || tint[2] !== 1;
    for (let y = from; y < to; y++) {
      const v = y / (LUT_H - 1);
      const e = (PI / 2) * v * v;
      for (let x = 0; x < LUT_W; x++) {
        const a = (x / (LUT_W - 1)) * PI;
        this._scatter(r0, Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a), 22, 12, amb, out);
        // Art direction: away from the sun the low sky is dustier and cooler than this simple model gives.
        const wAz = smooth(15, 100, a * 180 / PI), wEl = 1 - smooth(0, 22, e * 180 / PI), wgt = this.dust * wAz * wEl;
        const lum = 0.2126 * out[0] + 0.7152 * out[1] + 0.0722 * out[2];
        const to = this.dustTo; out[0] += (lum * to[0] - out[0]) * wgt; out[1] += (lum * to[1] - out[1]) * wgt; out[2] += (lum * to[2] - out[2]) * wgt;
        if (this.belt) {
          const deg = e * 180 / PI, k = this.belt * smooth(40, 125, a * 180 / PI), low = k * Math.exp(-(deg * deg) / 1.5), rose = k * smooth(0.8, 3.2, deg) * (1 - smooth(5, 16, deg));
          out[0] *= (1 - 0.36 * low) * (1 + 0.12 * rose); out[1] *= (1 - 0.26 * low) * (1 - 0.01 * rose); out[2] *= (1 - 0.06 * low) * (1 - 0.03 * rose);
        }
        if (graded) {
          const l2 = 0.2126 * out[0] + 0.7152 * out[1] + 0.0722 * out[2];
          for (let c = 0; c < 3; c++) out[c] = Math.max(0, l2 + (out[c] - l2) * sat) * tint[c] * (1 + lift * v);
        }
        if (this.gap) gapAt(this.gap, a * 180 / PI, e * 180 / PI, out);
        const i = (y * LUT_W + x) * 4;
        d[i] = out[0]; d[i + 1] = out[1]; d[i + 2] = out[2]; d[i + 3] = 1;
      }
    }
  }
  _finish() {
    const d = this.lutData, half = new Uint16Array(d.length);
    for (let i = 0; i < d.length; i++) half[i] = THREE.DataUtils.toHalfFloat(Math.min(d[i], 60000));
    if (!this.texture) {
      const t = new THREE.DataTexture(half, LUT_W, LUT_H, THREE.RGBAFormat, THREE.HalfFloatType);
      t.minFilter = t.magFilter = THREE.LinearFilter;
      t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
      t.generateMipmaps = false;
      this.texture = t;
    } else {
      this.texture.image.data = half;
    }
    this.texture.needsUpdate = true;
    this.half = half;

    // Ambient colours other parts of the scene light themselves with.
    const acc = (elMin, elMax, weightUp) => {
      const s = [0, 0, 0], o = [0, 0, 0]; let w = 0;
      for (let j = 0; j < 8; j++) {
        const e2 = elMin + (elMax - elMin) * (j + 0.5) / 8;
        for (let k = 0; k < 16; k++) {
          const a2 = (k + 0.5) / 16 * 2 * PI;
          const ww = Math.cos(e2) * (weightUp ? Math.sin(e2) : 1);
          this.sample(Math.cos(e2) * Math.sin(a2), Math.sin(e2), Math.cos(e2) * Math.cos(a2), o);
          s[0] += o[0] * ww; s[1] += o[1] * ww; s[2] += o[2] * ww; w += ww;
        }
      }
      return [s[0] / w, s[1] / w, s[2] / w];
    };
    this.ambSky = acc(0.02, PI / 2, true);          // what a patch facing straight up receives
    // (LIGHT, round 15) Under a clear high sun that is six parts blue to one red, and every shadow of a cloud was teal. In a photograph shade is a
    // little blue only: sunlit cloud, haze and bright ground send white light into it. (Night keeps its blue: the sun must be up.)
    const am = this.ambSky, blue = Math.min(1, Math.max(0, (am[2] / Math.max(am[0], 1e-6) - 3.2) / 2.4)) * Math.min(1, Math.max(0, (this.sunIrradiance(1)[1] - 4) / 4));
    if (blue > 0) { const l = 0.2126 * am[0] + 0.7152 * am[1] + 0.0722 * am[2], to = [0.86 * l, l, 1.42 * l]; for (let c = 0; c < 3; c++) am[c] = (am[c] + (to[c] - am[c]) * 0.6 * blue) * (1 + 0.3 * blue); }
    this.ambHorizon = acc(0.0, 0.35, false);         // the band of sky near the horizon, all round
    this.ambZenith = acc(0.6, PI / 2, false);
  }
}
