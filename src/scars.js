// What a crash leaves behind (round 12), for combat.js. On the sea: a ring of foam that opens and fades, churned water, a dark
// slick of oil, and for a minute fire on it. On land: a scorched crater with rays, a fire in it and a black column that leans
// off on the wind. At most MANY of them; a new one takes the place of the one nearest its end. The marks are flat patches, all
// in one mesh (one call to draw, none when there are none). The fire and the smoke are worked out from the clock each frame and
// belong to nobody: they take no puffs from the fight's pool and make nothing to be cleared away.
import * as THREE from 'three';
import { FAR_PARS } from './effects.js';
import { Columns } from './columns.js';

export const MANY = 10;
const LIGHT = 1700;          // (how strong the light of a fire of size 1 is, in the sun's own units a metre from it)
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), fract = x => x - Math.floor(x);
const _a = new THREE.Vector3();

class Scar {
  constructor() { this.on = false; this.land = false; this.pos = new THREE.Vector3(); this.nx = 0; this.nz = 0; this.size = 10; this.born = 0; this.life = 60; this.fire = 0; this.seed = 0; }
}
export class Scars {
  constructor(C, far, noise) {
    this.C = C; this.columns = new Columns(C); this.items = Array.from({ length: MANY }, () => new Scar());
    const g = new THREE.InstancedBufferGeometry(), attr = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MANY * n), n).setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a.array; };
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, -1, -1, 0, 1, 1, 0, 1, 1, 0, -1]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.aAt = attr(4, 'aAt'); this.aHow = attr(4, 'aHow'); this.aUp = attr(2, 'aUp'); g.instanceCount = 0;
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: { ...far, uNoise: { value: noise } },
      vertexShader: /* glsl */`
        attribute vec4 aAt, aHow; attribute vec2 aUp; varying vec2 vUv; varying vec4 vHow; varying float vDist;
        void main() {
          vec3 p = vec3(position.x, 0.0, position.z) * aAt.w;
          p.y = -(aUp.x * p.x + aUp.y * p.z) / sqrt(max(0.2, 1.0 - dot(aUp, aUp)));          // (laid along the slope)
          vUv = position.xz; vHow = aHow; vec4 mv = viewMatrix * vec4(aAt.xyz + p, 1.0); vDist = length(mv.xyz); gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */`
        uniform sampler2D uNoise; uniform vec3 uSmoke; varying vec2 vUv; varying vec4 vHow; varying float vDist;   // vHow: 1 on land, up to 2 the more it burns (0 to -1 at sea: how much oil), age (s), how much is left (1 to 0), seed
        ${FAR_PARS}
        void main() {
          float r = length(vUv);
          if (r > 1.0) discard;
          float age = vHow.y, left = vHow.z, n = texture2D(uNoise, vUv * 0.31 + vHow.w).r, m = texture2D(uNoise, vUv * 1.1 - vHow.w * 1.7).g;
          vec3 col; float a;
          if (vHow.x > 0.5) {
            // burnt black in the middle and grey with ash, soot thrown out further one way than another, earth in clods over it; embers in the cracks while it burns.
            // (Nothing in it a circle: a black pit in a pale rim with rays was the drawing of a crater)
            float torn = clamp(n * 2.6 - 0.8, 0.0, 1.0), fine = clamp((texture2D(uNoise, vUv * 2.7 + vHow.w).g * 0.6 + m * 0.4) * 2.6 - 0.8, 0.0, 1.0), turn = atan(vUv.y, vUv.x), reach = 0.62 + 0.30 * sin(turn * 2.0 + vHow.w * 9.0 + torn * 3.0) * sin(turn * 3.0 - vHow.w * 4.0);
            float q = r + (torn - 0.5) * 0.42 + (fine - 0.5) * 0.16, pit = 1.0 - smoothstep(0.12, 0.52, q), soot = (1.0 - smoothstep(reach * 0.35, reach * 1.1, q)) * (0.68 + 0.32 * fine), clod = smoothstep(0.50, 1.0, m * 1.5 - 0.25 + 0.4 * (fine - 0.5)) * smoothstep(0.15, 0.35, q) * (1.0 - smoothstep(0.5, 0.95, q));
            a = clamp(max(max(pit * 0.95, soot * 0.85), clod * 0.45), 0.0, 0.95) * (1.0 - smoothstep(0.86, 1.0, r)) * min(1.0, left * 5.0);
            col = mix(mix(vec3(0.010, 0.0095, 0.009), uSmoke * 0.045, fine * fine * (0.35 + 0.65 * pit)), uSmoke * 0.085 * vec3(1.0, 0.80, 0.60), clod * (1.0 - 0.7 * pit)) + vec3(1.5, 0.30, 0.03) * (smoothstep(0.60, 0.95, 1.0 - fine) * pit * (vHow.x - 1.0) * min(1.0, left * 3.0));
          } else {
            // foam: thrown outward in tongues, thick where it was churned, and then all holes: it goes to lace before it goes (a clean ring round a clean disc was a target)
            float torn = clamp(n * 2.6 - 0.8, 0.0, 1.0), lace = clamp((texture2D(uNoise, vUv * 1.5 + vHow.w * 0.7 + (m - 0.5) * 0.3).g * 0.6 + texture2D(uNoise, vUv.yx * 3.1 - vHow.w).g * 0.4) * 2.6 - 0.8, 0.0, 1.0), turn = atan(vUv.y, vUv.x), tongue = 0.5 + 0.5 * sin(turn * 5.0 + vHow.w * 11.0 + torn * 4.0) * sin(turn * 3.0 - vHow.w * 5.0 + m * 6.0);
            float out1 = (0.22 + 0.56 * (1.0 - exp(-age * 0.45))) * (0.78 + 0.44 * tongue), q = r + (torn - 0.5) * 0.30;
            float ring = exp(-pow((q - out1) / (0.09 + 0.10 * tongue), 2.0)) * (0.35 + 0.75 * tongue), churn = 1.0 - smoothstep(out1 * 0.25, out1 * 1.05, q), thick = (ring * 0.7 + churn * 0.75) * exp(-age * 0.10);
            float foam = smoothstep(-0.10, 0.62, thick - (0.10 + 0.50 * (1.0 - exp(-age * 0.16))) * (lace - 0.12)) * min(0.88, thick * 1.5 + 0.12) * (1.0 - smoothstep(0.8, 1.0, r)) * smoothstep(0.0, 0.12, left);
            float wide = 0.72 * (1.0 - exp(-0.3 - age * 0.12)), oil = (1.0 - smoothstep(wide * 0.55, wide, r + (torn - 0.5) * 0.22)) * 0.72 * min(1.0, left * 6.0) * -vHow.x;          // (no oil where nothing burns)
            a = 1.0 - (1.0 - oil) * (1.0 - foam);
            col = mix(vec3(0.013, 0.013, 0.015), uSmoke * (0.66 + 0.5 * m) + 0.03 + vec3(1.0, 0.42, 0.12) * (0.15 * -vHow.x * min(1.0, left * 5.0) / (r * r + 0.13)), foam / max(a, 1e-3));          // (and lit by what burns in the middle of it)
          }
          gl_FragColor = vec4(col, a * (1.0 - cloudInFront(vDist)));
        }`,
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8,
    }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 3; this.mesh.visible = false;
  }
  clear() { for (const s of this.items) s.on = false; this.columns.clear(); }
  shift(v) { for (const s of this.items) if (s.on) s.pos.add(v); this.columns.shift(v); }
  get count() { let n = 0; for (const s of this.items) if (s.on) n++; return n; }

  // land: the height of the ground there (0 or less: the sea). size: metres from its middle to its edge. fire: 0 (none, and no
  // oil either) to 1. life: how long it stays (s).
  add(pos, land, size, fire = 1, life = fire > 0 ? (land > 0 && fire >= 0.8 && size > 11 ? 130 : 62) : 14) {
    const C = this.C, now = C.now, G = C.ground; let s = null, least = 1e9;
    for (const x of this.items) { const left = x.on ? x.life - (now - x.born) + x.fire * 20 : -1; if (left < least) { least = left; s = x; } }
    if (fire <= 0 && least > 25) return null;          // (a ring of foam does not put a fire out)
    s.on = true; s.land = land > 0; s.pos.set(pos.x, Math.max(0, land) + (land > 0 ? 0.7 : 1), pos.z); s.size = size; s.fire = fire; s.life = life; s.born = now; s.seed = Math.random();
    s.nx = s.nz = 0;
    if (fire >= 0.8 && (s.land ? size > 11 : size > 45)) this.columns.add(s.pos, s.land ? 0.42 : 0.7, s.land ? 130 : life);          // (and its smoke, for minutes: src/columns.js)
    if (s.land && G) { const r = 6, dx = (G(pos.x + r, pos.z) - G(pos.x - r, pos.z)) / (2 * r), dz = (G(pos.x, pos.z + r) - G(pos.x, pos.z - r)) / (2 * r), l = Math.hypot(dx, 1, dz); s.nx = clamp(-dx / l, -0.6, 0.6); s.nz = clamp(-dz / l, -0.6, 0.6); }
    return s;
  }
  draw(now, warm) {
    let n = 0; const A = this.aAt, H = this.aHow, U = this.aUp;
    for (let i = 0; i < MANY; i++) {
      const s = this.items[i];
      if (!s.on) continue;
      const age = now - s.born;
      if (age > s.life || age < -1) { s.on = false; continue; }
      A[n * 4] = s.pos.x; A[n * 4 + 1] = s.pos.y; A[n * 4 + 2] = s.pos.z; A[n * 4 + 3] = s.size;
      H[n * 4] = s.land ? 1 + s.fire : -Math.min(1, s.fire * 2); H[n * 4 + 1] = age; H[n * 4 + 2] = 1 - age / s.life; H[n * 4 + 3] = s.seed; U[n * 2] = s.nx; U[n * 2 + 1] = s.nz; n++;
    }
    const g = this.mesh.geometry; g.instanceCount = n; this.mesh.visible = n > 0 || warm;
    if (n) for (const k in g.attributes) if (k !== 'position') g.attributes[k].needsUpdate = true;
  }
  glow(S, cam, now) {
    this.columns.draw(S, now);          // (first: they stand behind everything)
    for (let i = 0; i < MANY; i++) {
      const s = this.items[i];
      if (!s.on || s.fire <= 0) continue;
      const age = now - s.born, hot = s.fire * clamp((s.life - age) / 14, 0, 1);
      this.fire(S, s.pos.x, s.pos.y, s.pos.z, Math.sqrt(s.size / 20) * (0.5 + 0.5 * hot), s.size * (s.land ? 0.16 : 0.3), hot, age, s.seed, s.land ? 1.25 : 0.9, cam, now);
    }
  }
  // One fire: tongues of flame within `r` metres, and a column of black smoke that leans off on the wind. Where each puff of it is
  // follows from how long it has been burning (age); k: how big; hot: 0 to 1; tall: the column's height; going: how fast what burns is moving,
  // if it is (its smoke is left behind). Fewer and larger puffs for a fire far off.
  // only: 1 the smoke alone, 2 the flames alone; tongues: how many flames there are close by.
  fire(S, x, y, z, k, r, hot, age, seed, tall, cam, now, going = null, only = 0, tongues = 3) {
    const W = this.C.ribbons.wind, d = Math.hypot(x - cam.x, y - cam.y, z - cam.z);
    if (hot > 0 && d < 9000 && only !== 1) this.C.fireLight?.burn(x + W.x * 0.5 * k, y + 7 * k, z + W.z * 0.5 * k, LIGHT * k * k * hot * (tongues > 3 ? 1.6 : 1) * (0.84 + 0.1 * Math.sin(now * 11 + seed * 40) + 0.06 * Math.sin(now * 27 + seed * 9)), 70 * k * k);          // (the light it throws, in the picture or out of it: src/fire-light.js)
    if (d > 14000 && d < 32000 && hot > 0 && only !== 1) S.add(_a.set(x, y + 6 * k, z), d * 0.0015, 7 * hot, 2.6 * hot, 0.4 * hot, 0, 0, 0);          // (further off a spark on the horizon, by night the only thing to see there)
    if (d > 14000 || hot <= 0 || !S.seen(_a.set(x, y + 90 * tall * k, z), 150 * k + 40)) return;
    S.floor = Math.max(0, y - 0.7);          // (nothing of it hangs below what it stands on)
    const near = d < 3500, flames = only === 1 ? 0 : near ? tongues : 1, puffs = only === 2 ? 0 : near ? 6 : d < 8000 ? 4 : 3, wx = W.x * 0.9 - (going?.x ?? 0), wz = W.z * 0.9 - (going?.z ?? 0);
    for (let j = 0; j < flames; j++) {
      const beat = now * (0.8 + 0.13 * j) + j * 0.37 + seed, u = fract(beat), a = j * 2.4 + seed * 6 + Math.floor(beat) * 1.9, o = (r + 2 * k) * fract(j * 0.618 + seed), h = (1 - u) * Math.min(1, u * 6) * hot, big = tongues > 3 ? 1.35 + 0.5 * fract(j * 0.618) : 1;
      _a.set(x + Math.cos(a) * o, y + (1 + u * 9) * k, z + Math.sin(a) * o);
      S.add(_a, Math.max((3.4 + 2.6 * u) * k * big * (near ? 1 : 1.7), d * 0.0016), 11 * h, 4.3 * h, 0.7 * h, 0.35 * h, Math.floor(seed * 3 + j + beat) + 0.1, 1, 0.12); S.streak(wx * 0.2 * k, (1.0 + 2.6 * u) * k * big, wz * 0.2 * k);          // (a tongue, not a ball)
    }
    // (and what they stand in: a low, rolling body of fire, which goes over into the smoke. The tongues alone were a row of candles)
    for (let j = 0; j < (flames && near ? 2 : 0); j++) {
      const u = fract(now * 0.55 + j * 0.5 + seed), h = Math.min(1, u * 5) * (1 - u) * hot;
      _a.set(x + (j - 0.5) * r * 0.7 + wx * u * 0.5, y + (1.5 + u * 8) * k, z + (0.5 - j) * r * 0.4 + wz * u * 0.5);
      S.add(_a, (3.5 + 5.5 * u) * k, 10 * h, 4 * h, 0.65 * h, Math.min(1, u * 5) * (1 - u * u) * 0.95, Math.floor(now * 0.55 + j * 0.5 + seed) * 3 + j + 0.4 * u, 2, 0.08);
    }
    const every = 9;          // (seconds a puff takes from the fire to nothing)
    for (let j = 0; j < puffs; j++) {
      const u = fract(age / every + j / puffs), t = u * every;
      if (t > age) continue;          // (the column has not got that high yet)
      const w = 7 * j + seed * 9;
      _a.set(x + wx * t + Math.sin(w) * 9 * u * k, y + 4 * k + u * (0.45 + 0.55 * u) * 175 * tall * k, z + wz * t + Math.cos(w * 1.3) * 9 * u * k);
      const thin = d < 500 ? clamp((Math.hypot(_a.x - cam.x, _a.y - cam.y, _a.z - cam.z) / ((7 + 26 * u) * k) - 0.75) * 1.05, 0, 1) : 1; if (thin <= 0.02) continue;          // (as the fight's own puffs: combat.js, _drawParts)
      const low = Math.max(0, 1 - u * 4.5) * hot, lit = 5 * low * low;          // (the foot of the column is lit by what burns under it)
      S.add(_a, (8 + 30 * u) * k * (near ? 1 : 1.3), lit, lit * 0.36, lit * 0.06, 0.97 * Math.min(1, u * 12) * Math.pow(1 - u, 0.75) * Math.min(1, hot * 1.6) * thin, Math.floor(seed * 5 + j * 1.7 + Math.floor(age / every + j / puffs) * 3) + 0.5 * fract(seed * 7 + j * 0.37) + 0.3 * u, 2, 0.085 + 0.14 * u);          // (the same lump all the way up, slowly turning over)
      const l = 0.40 / puffs; S.streak(wx * every * l, (0.45 + 1.1 * u) * 175 * tall * k * l, wz * every * l);          // (drawn out along the column, so that one runs into the next: round ones showed as a string of balls)
    }
    S.floor = 0;
  }
}
