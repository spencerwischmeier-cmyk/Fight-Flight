// What a crash leaves behind (round 12), for combat.js. On the sea: a ring of foam that opens and fades, churned water, a dark
// slick of oil, and for a minute fire on it. On land: a scorched crater with rays, a fire in it and a black column that leans
// off on the wind. At most MANY of them; a new one takes the place of the one nearest its end. The marks are flat patches, all
// in one mesh (one call to draw, none when there are none). The fire and the smoke are worked out from the clock each frame and
// belong to nobody: they take no puffs from the fight's pool and make nothing to be cleared away.
import * as THREE from 'three';
import { FAR_PARS } from './effects.js';
import { Columns } from './columns.js';
import { Bodies, BODIES } from './smoke-body.js';
import { READY as PICTURES, at as burstAt, frameAt } from './burst-picture.js';

export const MANY = 10;
const LIGHT = 1700;          // (how strong the light of a fire of size 1 is, in the sun's own units a metre from it)
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), fract = x => x - Math.floor(x);
const _a = new THREE.Vector3();

class Scar {
  constructor() { this.on = false; this.ring = 0; this.land = false; this.pos = new THREE.Vector3(); this.nx = 0; this.nz = 0; this.size = 10; this.born = 0; this.life = 60; this.fire = 0; this.seed = 0; }
}
export class Scars {
  constructor(C, far, noise) {
    this.C = C; this.columns = new Columns(C); this.bodies = new Bodies({ ...far, uSunDir: C.world?.shared?.uSunDir }, noise); this.items = Array.from({ length: MANY }, () => new Scar());
    const g = new THREE.InstancedBufferGeometry(), attr = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array((MANY + BODIES) * n), n).setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a.array; };
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, -1, -1, 0, 1, 1, 0, 1, 1, 0, -1]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.sun = C.world?.shared?.uSunDir ?? { value: new THREE.Vector3(0.4, 0.8, 0.4) }; this.day = far.uFireK ?? { value: 1 };
    this.aAt = attr(4, 'aAt'); this.aHow = attr(4, 'aHow'); this.aUp = attr(2, 'aUp'); g.instanceCount = 0;
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: { ...far, uNoise: { value: noise } },
      vertexShader: /* glsl */`
        attribute vec4 aAt, aHow; attribute vec2 aUp; varying vec2 vUv; varying vec4 vHow; varying float vDist;
        void main() {
          vec3 p = vec3(position.x, 0.0, position.z) * aAt.w;
          p.y = -(aUp.x * p.x + aUp.y * p.z) / sqrt(max(0.2, 1.0 - dot(aUp, aUp)));          // (laid along the slope)
          if (aHow.x > 4.5) { float v = position.z * 0.5 + 0.5; vec2 l = aUp / max(length(aUp), 1.0); p = vec3(l.y, 0.0, -l.x) * (position.x * aAt.w * mix(0.22, 1.0, v)) + vec3(aUp.x, 0.0, aUp.y) * position.z; }          // (the shadow of a column: a wedge from its foot, half its length and which way in aUp)
          vUv = position.xz; vHow = aHow; vec4 mv = viewMatrix * vec4(aAt.xyz + p, 1.0); vDist = length(mv.xyz); gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */`
        uniform sampler2D uNoise; uniform vec3 uSmoke; varying vec2 vUv; varying vec4 vHow; varying float vDist;   // vHow: 1 on land, up to 2 the more it burns (0 to -1 at sea: how much oil; 3, 4: a ring that runs out, on land or sea; 5: the shadow of a column, how dark, how far its smoke has drifted, seed), age (s), how much is left (1 to 0), seed
        ${FAR_PARS}
        void main() {
          float r = length(vUv);
          if (vHow.x > 4.5) {          // the shadow a column of smoke throws on the sea
            float v = vUv.y * 0.5 + 0.5, k = texture2D(uNoise, vec2(vUv.x * 0.21 * mix(0.22, 1.0, v), v * 0.9) + vHow.w - vHow.z).r * 2.2 - 0.6;
            gl_FragColor = vec4(0.0, 0.0, 0.0, vHow.y * (1.0 - smoothstep(0.30, 0.95, abs(vUv.x) + (k - 0.5) * 0.45)) * pow(1.0 - v, 0.6) * smoothstep(0.0, 0.05, v) * exp(-vDist * 0.00012) * (1.0 - cloudInFront(vDist))); return;
          }
          if (r > 1.0) discard;
          float age = vHow.y, left = vHow.z, n = texture2D(uNoise, vUv * 0.31 + vHow.w).r, m = texture2D(uNoise, vUv * 1.1 - vHow.w * 1.7).g;
          vec3 col; float a;
          if (vHow.x > 2.5) {
            // the blow of a great blast running out over the water, or the ground: a thin bright lip of spray (or dust), and what it has ruffled behind it, gone in a second
            // (round 19: torn into tongues, here broad and there gone, and further out one way than another: it was a hoop laid on the sea)
            float sea = step(3.5, vHow.x), front = 1.0 - pow(1.0 - min(age / 0.62, 1.0), 1.7), N = clamp(n * 2.6 - 0.8, 0.0, 1.0), M = clamp(m * 2.6 - 0.8, 0.0, 1.0), ray = clamp(texture2D(uNoise, vUv / max(r, 0.01) * 0.46 + vHow.w * 2.3).r * 2.6 - 0.8, 0.0, 1.0);
            float q = (r + (ray - 0.5) * 0.13 + (N - 0.5) * 0.06 + (M - 0.5) * 0.05) / (0.12 + 0.80 * front), wide = 0.030 + 0.075 * front * ray, lq = (q - 0.95) / (q > 0.95 ? 0.03 : wide * 1.6), lip = exp(-lq * lq) * smoothstep(0.15, 0.75, ray * 0.55 + M * 0.5), back = smoothstep(0.30, 0.95, q) * (1.0 - smoothstep(0.95, 1.0, q));
            a = (lip * 0.60 + back * (0.03 + 0.42 * M * M * (0.4 + 0.6 * N))) * (1.0 - front * 0.88) * smoothstep(0.0, 0.35, left) * mix(0.55, 0.85, sea) * (1.0 - smoothstep(0.90, 1.0, r)); col = uSmoke * mix(vec3(0.34, 0.29, 0.23), vec3(0.80), sea);
          } else if (vHow.x > 0.5) {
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
            float rq = (q - out1) / (0.09 + 0.10 * tongue), ring = exp(-rq * rq) * (0.35 + 0.75 * tongue), churn = 1.0 - smoothstep(out1 * 0.25, out1 * 1.05, q), thick = (ring * 0.7 + churn * 0.75) * exp(-age * 0.10);
            float foam = smoothstep(-0.08, 0.76, thick - (0.10 + 0.50 * (1.0 - exp(-age * 0.16))) * (lace - 0.12)) * min(0.88, thick * 1.5 + 0.12) * (1.0 - smoothstep(0.8, 1.0, r)) * smoothstep(0.0, 0.12, left);
            float wide = 0.72 * (1.0 - exp(-0.3 - age * 0.12)), oil = (1.0 - smoothstep(wide * 0.55, wide, r + (torn - 0.5) * 0.22)) * 0.72 * min(1.0, left * 6.0) * -vHow.x;          // (no oil where nothing burns)
            a = 1.0 - (1.0 - oil) * (1.0 - foam);
            col = mix(vec3(0.013, 0.013, 0.015), uSmoke * (0.34 + 0.34 * clamp(m * 2.6 - 0.8, 0.0, 1.0) + 0.24 * lace) + 0.03 + vec3(1.0, 0.42, 0.12) * (0.15 * -vHow.x * min(1.0, left * 5.0) / (r * r + 0.13)), foam / max(a, 1e-3));          // (and lit by what burns in the middle of it)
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
    s.on = true; s.ring = 0; s.land = land > 0; s.pos.set(pos.x, Math.max(0, land) + (land > 0 ? 0.7 : 1), pos.z); s.size = size; s.fire = fire; s.life = life; s.born = now; s.seed = Math.random();
    s.nx = s.nz = 0;
    if (fire >= 0.8 && (s.land ? size > 11 : size > 45)) this.columns.add(s.pos, s.land ? 0.42 : 0.7, s.land ? 130 : life);          // (and its smoke, for minutes: src/columns.js)
    if (s.land && G) { const r = 6, dx = (G(pos.x + r, pos.z) - G(pos.x - r, pos.z)) / (2 * r), dz = (G(pos.x, pos.z + r) - G(pos.x, pos.z - r)) / (2 * r), l = Math.hypot(dx, 1, dz); s.nx = clamp(-dx / l, -0.6, 0.6); s.nz = clamp(-dz / l, -0.6, 0.6); }
    return s;
  }
  // The ring that runs out from a great blast close over the water or the ground. It takes a free place or none.
  ring(pos, land, size) {
    if (!this.items.some(x => !x.on)) return;
    if (land > 0) size *= 0.6;
    const s = this.add(pos, land, size, 0, 0.9), G = this.C.ground; if (!s) return; s.ring = land > 0 ? 3 : 4;
    // (it is a flat patch: where the ground is not as flat as that, or the coast is near, there is none)
    if (G) for (let i = 0; i < 6; i++) { const a = i * 1.047, x = Math.cos(a) * size * 0.75, z = Math.sin(a) * size * 0.75, y = Math.max(0, G(pos.x + x, pos.z + z)), up = Math.sqrt(Math.max(0.2, 1 - s.nx * s.nx - s.nz * s.nz)); if (Math.abs(y - Math.max(0, land) + (s.nx * x + s.nz * z) / up) > 5) { s.on = false; return; } }
  }
  draw(now, warm) {
    let n = 0; const A = this.aAt, H = this.aHow, U = this.aUp;
    for (let i = 0; i < MANY; i++) {
      const s = this.items[i];
      if (!s.on) continue;
      const age = now - s.born;
      if (age > s.life || age < -1) { s.on = false; continue; }
      A[n * 4] = s.pos.x; A[n * 4 + 1] = s.pos.y; A[n * 4 + 2] = s.pos.z; A[n * 4 + 3] = s.size;
      H[n * 4] = s.ring ? s.ring : s.land ? 1 + s.fire : -Math.min(1, s.fire * 2); H[n * 4 + 1] = age; H[n * 4 + 2] = 1 - age / s.life; H[n * 4 + 3] = s.seed; U[n * 2] = s.nx; U[n * 2 + 1] = s.nz; n++;
    }
    // (by day a column over the sea throws its shadow on it: from the foot to where the shadow of its upper part falls. As they stood a frame ago; on land the ground is too rough for a flat patch)
    const D = this.sun.value, B = this.bodies, dark = 0.6 * clamp((this.day.value - 0.7) * 5, 0, 1) * clamp((D.y - 0.2) * 5, 0, 1);
    if (dark > 0.02) for (let i = 0; i < B.count; i++) {
      const v = B.rows[i].v; if (v[7] < 100 || v[4] > v[5] || (v[16] > 2 && (v[16] > 60 || (this.C.ground?.(v[0], v[2]) ?? 0) > 0))) continue;          // (a ship's fire burns on its deck: over the sea all the same)
      const u = Math.min(0.85, v[4] / v[6]), t = u * v[6], b = t * (0.55 + 1.05 * u), h = v[7] * (1 - Math.pow(1 - u, 1.55)), lx = (v[12] * b - D.x / D.y * h) / 2, lz = (v[13] * b - D.z / D.y * h) / 2;
      A[n * 4] = v[0] + lx; A[n * 4 + 1] = 1; A[n * 4 + 2] = v[2] + lz; A[n * 4 + 3] = (v[8] + v[9] * Math.pow(u, 0.72)) * 1.15;
      H[n * 4] = 5; H[n * 4 + 1] = dark * v[14]; H[n * 4 + 2] = fract(now * 0.004); H[n * 4 + 3] = v[3]; U[n * 2] = lx; U[n * 2 + 1] = lz; n++;
    }
    this.warm = warm; const g = this.mesh.geometry; g.instanceCount = n; this.mesh.visible = n > 0 || warm;
    if (n) for (const k in g.attributes) if (k !== 'position') g.attributes[k].needsUpdate = true;
  }
  glow(S, cam, now) {
    this.bodies.begin(); this.columns.draw(S, now, this.bodies); this.also?.(S, cam, now);          // (also: what a mission has that burns or shines, src/mission-sand.js)
             // (combat.prepare sends them off, `bodies.finish`, when all that burns has been asked)
    for (let i = 0; i < MANY; i++) {
      const s = this.items[i];
      if (!s.on || s.fire <= 0) continue;
      const age = now - s.born, hot = s.fire * clamp((s.life - age) / 14, 0, 1);
      this.fire(S, s.pos.x, s.pos.y, s.pos.z, Math.sqrt(s.size / 20) * (0.5 + 0.5 * hot), s.size * (s.land ? 0.16 : 0.3), hot, age, s.seed, s.land ? 1.25 : 0.9, cam, now);
    }
  }
  // A great place that burns on (the hideout's dock, a dome of the station, the airborne fortress: round 19; they threw a puff every fifth of a second): flames, and one body of smoke.
  // way: where its smoke goes (x, z, metres a second); H, every: how high it climbs in how many seconds; w0, w1: half its width at the foot, and what it gains; r: how wide the flames stand, 0 for none
  place(S, p, k, r, hot, seed, age, burns, every, H, w0, w1, wx, wz, floor, cam, now, run = 0) {
    const x = p.x, y = p.y, z = p.z; if (r > 0 && hot > 0) this.fire(S, x, y, z, k, r, hot, age + 1, seed, 1, cam, now, null, 2, 5);
    if (S.seen(_a.set(x + wx * every * 0.7, y + H * 0.5, z + wz * every * 0.7), Math.hypot(H, wx * every * 1.6, wz * every * 1.6) * 0.5 + w0 + w1)) this.bodies.add(S, x, y + 1.5 * k, z, seed, age, burns, every, H, w0, w1, 0.066, 0.85 * hot, k, 1, wx, wz, floor, 0, 0, run);
  }
  // Flames that stand: n of them at a time, each the first second and a half of a small burst, drawn out upward and leaning with the wind
  _burning(S, x, y, z, k, r, hot, seed, n, wx, wz, now, d) {
    const lean = 0.045, l = 1 / Math.sqrt(1 + (wx * wx + wz * wz) * lean * lean), dx = wx * lean * l, dz = wz * lean * l, m = n > 3 ? n + 1 : n + 2, beat = now * 0.74 * m + seed * 71, first = Math.floor(beat), t = beat - first;
    // (the oldest first, so that the young bright ones lie in front of the smoke that is left of the others; each keeps its number, and with it its place and size, for as long as it lives)
    for (let i = m - 1; i >= 0; i--) {
      const u = (i + t) / m, c = first - i, q = fract(c * 0.618 + seed), a = c * 2.4 + seed * 6, o = r * 0.8 * fract(c * 0.755 + seed) * (1 - 0.35 * u);
      const f = frameAt(0.10 + 1.15 * u), B = burstAt(f), big = k * (n > 3 ? 1.5 : 1.15) * (0.34 + 0.2 * q) * (0.62 + 0.5 * u) * (0.6 + 0.4 * hot), w = B.box * big, more = (B.long - B.box) * big + w * 0.55, up = (0.4 + (n > 3 ? 15 : 10) * Math.pow(u, 1.25)) * k + w * 0.75 + more * 0.5;
      const out = Math.min(1, u * 7) * Math.min(1, (1 - u) * 2.6), near = clamp((d / w - 1) * 0.8, 0, 1); if (out * near < 0.03 || w < d * 0.0012) continue;
      _a.set(x + Math.cos(a) * o + dx * up, y + l * up, z + Math.sin(a) * o + dz * up);
      S.add(_a, w, (0.5 + 0.5 * Math.exp(-u * 6)) * Math.min(1, (1 - u) * 1.8) * near * Math.min(1, hot * 1.5), f, w, out * near * Math.min(1, hot * 2), (q * 7 + (c & 3)) % 7, 6, 0.04); S.streak(dx * more, l * more, dz * more);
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
    const near = d < 3500, flames = only === 1 ? 0 : near ? tongues : 1, wx = W.x * 0.9 - (going?.x ?? 0), wz = W.z * 0.9 - (going?.z ?? 0);
    // (round 21: near by the flames are the burst's own pictures, young ones, let go one after another from here and there on what burns: each swells, tears off and goes up into the smoke.
    // The tongues they were stood there like candles)
    const baked = near && PICTURES.burst; if (baked) this._burning(S, x, y, z, k, r, hot, seed, flames, wx, wz, now, d);
    if (!baked) for (let j = 0; j < flames; j++) {
      const beat = now * (0.8 + 0.13 * j) + j * 0.37 + seed, u = fract(beat), a = j * 2.4 + seed * 6 + Math.floor(beat) * 1.9, o = (r + 2 * k) * fract(j * 0.618 + seed), h = (1 - u) * Math.min(1, u * 6) * hot, big = tongues > 3 ? 1.35 + 0.5 * fract(j * 0.618) : 1;
      _a.set(x + Math.cos(a) * o, y + (1 + u * 9) * k, z + Math.sin(a) * o);
      S.add(_a, Math.max((3.4 + 2.6 * u) * k * big * (near ? 1 : 1.7), d * 0.0016), 11 * h, 5.3 * h, 0.75 * h, 0.35 * h, Math.floor(seed * 3 + j + beat) + 0.1, 1, 0.12); S.streak(wx * 0.2 * k, (1.0 + 2.6 * u) * k * big, wz * 0.2 * k);          // (a tongue, not a ball)
    }
    // (after dark: sparks that go up with the smoke, winding, and are gone)
    if (flames && d < 1800 && this.day.value < 0.9) for (let j = 0; j < (tongues > 3 ? 12 : 7); j++) {
      const beat = now * (0.20 + 0.05 * fract(j * 0.37)) + j * 0.618 + seed, u = fract(beat), a = j * 2.4 + Math.floor(beat) * 1.7 + u * 3, o = (r * 0.5 + 9 * u * k) * (0.4 + 0.6 * fract(j * 0.73)), t = u * 4.5, up = 26 * k, h = hot * (1 - u) * (0.6 + 0.4 * Math.sin(now * 19 + j * 5));
      _a.set(x + wx * t + Math.cos(a) * o, y + (6 + 72 * u) * k, z + wz * t + Math.sin(a) * o); S.add(_a, Math.max(0.16 * k, d * 0.0011), 16 * h, 5.5 * h, 0.8 * h, 0, 0, 0); S.streak((wx - Math.sin(a) * 4) * 0.03, up * 0.03, (wz + Math.cos(a) * 4) * 0.03);
    }
    // (its smoke: one body, src/smoke-body.js; none of its own where a column stands for minutes already)
    if (only !== 2 && !(tall > 1.05 && this.columns.at(x, z))) this.bodies.add(S, x, y + 2 * k, z, fract(seed * 1.7), age, 1e6, 9, 175 * tall * k, 6.5 * k, 38 * k, 0.066, 0.8 * hot, k, Math.min(1, hot * 1.6), wx, wz, y - 0.7);
    S.floor = 0;
  }
}
