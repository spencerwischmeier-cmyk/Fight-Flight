// What falls in the north and what hangs in the air after it: snow that comes down a wall eight hundred metres high, the front of a glacier that breaks off into the sea, snow blown off a net.
// Three things, a draw each, and none of them while nothing falls: clouds of snow and spray (soft cards with the face of real boiling smoke on them, art/boil.webp, lit white: a bright side, a blue one, and
// blue all over where the mountain has the sun), blocks that fall, bounce, roll and go under, and the wave that runs out over the water. The missions only say what falls and where (src/mission-ice.js,
// -cornice, -silence, -icebreaker); all of it goes by the fight's own clock, so it stands still in a pause. The sums are plain and run in Node (tools/missionnorthtest.node.mjs); nothing is made anew in flight.
import * as THREE from 'three';
import { game } from './game.js';
import { FAR_PARS, lights } from './effects.js';
import { AIR_GLSL } from './air.js';
import { wantBoil } from './boil-picture.js';

export const PUFFS = 96, BLOCKS = 80, WAVES = 3, THREADS = 3, G = 9.8;
const W = 65536, wrap = d => d - W * Math.round(d / W), rnd = (k = 1) => (Math.random() * 2 - 1) * k, clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3();

export class Falls {
  // ground(x, z): metres, 0 and less: water
  constructor(ground = () => 0) {
    this.ground = ground; this.t = 0; this.live = 0; this.blocks = 0;
    this.P = Array.from({ length: PUFFS }, () => ({ on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 0, life: 1, r0: 1, r1: 1, drag: 1, fall: 0, thick: 1, seed: 0, floor: 0, lit: 1, want: 1, far: 0 }));
    this.B = Array.from({ length: BLOCKS }, () => ({ on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 0, size: 1, sx: 1, sy: 1, sz: 1, a: 0, b: 0, va: 0, vb: 0, wet: 0, still: 0 }));
    this.V = Array.from({ length: WAVES }, () => ({ on: false, x: 0, z: 0, dx: 0, dz: 1, wide: 100, high: 6, t: 0, life: 15 }));
    this.S = Array.from({ length: THREADS }, () => ({ on: false, x: 0, y: 0, z: 0, high: 190, k: 0, seed: 0 }));          // (threads of smoke: whoever has one says each frame how strong it is, 0 to 1)
    this.jobs = []; this.ask = 0; this.order = this.P.map((_, i) => i);
  }
  thread(i, x, y, z, high, k) { const s = this.S[i]; if (!s) return; s.on = k > 0.01; s.x = x; s.y = y; s.z = z; s.high = high; s.k = k; s.seed = i * 0.37 + 0.11; }
  clear() { for (const l of [this.P, this.B, this.V, this.S]) for (const p of l) p.on = false; this.jobs.length = 0; this.live = this.blocks = 0; }
  get busy() { return this.live > 0 || this.blocks > 0 || this.jobs.length > 0 || this.V.some(v => v.on) || this.S.some(s => s.on); }
  // a cloud: from r0 metres across to r1 in its life; `drag`: how soon the air stops it; `fall`: how much of its weight it feels
  puff(x, y, z, vx, vy, vz, life, r0, r1, thick = 1, drag = 0.9, fall = 0) {
    let p = null, old = -1; for (const q of this.P) { if (!q.on) { p = q; break; } const k = q.t / q.life; if (k > old) { old = k; p = q; } }
    p.on = true; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.t = 0; p.life = life; p.r0 = r0; p.r1 = r1; p.thick = thick; p.drag = drag; p.fall = fall; p.seed = Math.random(); p.floor = Math.max(0, this.ground(x, z) ?? 0); p.lit = -1; return p;
  }
  block(x, y, z, vx, vy, vz, size) {
    const b = this.B.find(q => !q.on) ?? this.B[(this.next = ((this.next ?? 0) + 1) % BLOCKS)];
    b.on = true; b.x = x; b.y = y; b.z = z; b.vx = vx; b.vy = vy; b.vz = vz; b.t = 0; b.size = size; b.sx = 0.7 + 0.6 * Math.random(); b.sy = 0.6 + 0.6 * Math.random(); b.sz = 0.7 + 0.7 * Math.random(); b.a = Math.random() * 6; b.b = Math.random() * 6; b.va = rnd(2.6); b.vb = rnd(2.6); b.wet = 0; b.still = 0; return b;
  }
  wave(x, z, dx, dz, wide, high, life = 16) { const v = this.V.find(q => !q.on) ?? this.V[0]; v.on = true; v.x = x; v.z = z; v.dx = dx; v.dz = dz; v.wide = wide; v.high = high; v.t = 0; v.life = life; return v; }

  // ---- what falls. Each is a job with a clock of its own: { t, step(job, was) -> true when it is over }
  // The front of a glacier breaks: a piece `wide` metres long and `high` over the water, its middle at (x, z), the water toward (dx, dz). It cracks, it goes, the sea jumps up, a wave runs out, and a white air hangs before it for half a minute.
  calve(x, z, dx, dz, wide, high) { this.jobs.push({ t: 0, x, z, dx, dz, sx: -dz, sz: dx, wide, high, n: 0, hit: 0, step: calving }); }
  // Snow comes down a wall from (x0, z0) to (x1, z1), `wide` metres of it, in `secs` seconds, and runs out over the level at its foot.
  slide(x0, z0, x1, z1, wide, secs) { const d = Math.hypot(x1 - x0, z1 - z0) || 1; this.jobs.push({ t: 0, x: x0, z: z0, dx: (x1 - x0) / d, dz: (z1 - z0) / d, sx: -(z1 - z0) / d, sz: (x1 - x0) / d, long: d, wide, secs, n: 0, m: 0, step: sliding }); }
  // The snow is blown off something that lay under it
  breath(x, y, z, r) { for (let i = 0; i < 11; i++) { const a = i * 2.4, k = 0.4 + 0.6 * Math.random(); this.puff(x + Math.cos(a) * r * 0.4 * k, y + 3, z + Math.sin(a) * r * 0.4 * k, Math.cos(a) * 20 * k, 5 + 14 * Math.random(), Math.sin(a) * 20 * k, 3.6 + 2.4 * Math.random(), r * 0.32, r * (0.7 + 0.9 * Math.random()), 0.6 + 0.35 * Math.random(), 0.8, 0.06); } for (let i = 0; i < 9; i++) this.block(x + rnd(r * 0.5), y + 5, z + rnd(r * 0.5), rnd(9), 6 + 8 * Math.random(), rnd(9), 0.9 + 1.3 * Math.random()); }

  // dt: the fight's own time. sunny(p): 0 to 1, how much sun there is at a place (asked for one cloud at a time)
  step(dt, sunny = null) {
    if (dt <= 0 || !this.busy) return; this.t += dt;
    for (let i = this.jobs.length - 1; i >= 0; i--) { const j = this.jobs[i], was = j.t; j.t += dt; if (j.step(this, j, was, dt)) this.jobs.splice(i, 1); }
    let n = 0;
    for (const p of this.P) {
      if (!p.on) continue; if ((p.t += dt) >= p.life) { p.on = false; continue; } n++; const d = Math.exp(-p.drag * dt);
      p.vy -= G * p.fall * dt; p.vx *= d; p.vy *= d; p.vz *= d; p.x += (p.vx + 2.2) * dt; p.y += p.vy * dt; p.z += (p.vz + 0.9) * dt;          // (and a breath of wind that takes it off in the end)
      if (p.y < p.floor + 1) { p.y = p.floor + 1; if (p.vy < 0) p.vy *= -0.1; } if (p.lit < 0) { p.want = sunny ? sunny(p) : 1; p.lit = p.want; } else p.lit += (p.want - p.lit) * Math.min(1, dt * 1.4);
    }
    this.live = n; if (sunny && n) for (let i = 0; i < 2; i++) { const p = this.P[this.ask = (this.ask + 1) % PUFFS]; if (p.on) { p.want = sunny(p); p.floor = Math.max(0, this.ground(p.x, p.z) ?? 0); } }
    n = 0;
    for (const b of this.B) {
      if (!b.on) continue; b.t += dt; n++;
      if (b.wet) { b.wet += dt; b.y += ((-0.34 * b.size + 0.5 * Math.sin(b.t * 1.3 + b.a)) - b.y) * Math.min(1, dt * 1.6); b.vx *= 1 - dt * 0.8; b.vz *= 1 - dt * 0.8; b.x += b.vx * dt; b.z += b.vz * dt; b.a += b.va * dt * 0.05; if (b.wet > 24) { b.y -= (b.wet - 24) * dt * 6; if (b.wet > 27) b.on = false; } continue; }
      if (b.still > 0) { if ((b.still += dt) > 16) { b.y -= dt * 1.5; if (b.still > 21) b.on = false; } continue; }
      b.vy -= G * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.a += b.va * dt; b.b += b.vb * dt;
      const h = this.ground(b.x, b.z) ?? 0, r = b.size * 0.42; if (b.t > 22) { b.on = false; continue; }
      if (h <= 0.5) { if (b.y < 0) { b.wet = 0.01; if (b.vy < -16 && b.size > 5) this.puff(b.x, 3, b.z, 0, Math.min(26, -b.vy * 0.5), 0, 1.9, b.size * 0.4, b.size * 1.5, 0.9, 0.5, 1); b.vx *= 0.3; b.vz *= 0.3; } }
      else if (b.y < h + r) {          // (on the slope: it leaves it as a ball would, a quarter as fast, and rolls)
        const e = 6, nx = (this.ground(b.x - e, b.z) - this.ground(b.x + e, b.z)) / (2 * e), nz = (this.ground(b.x, b.z - e) - this.ground(b.x, b.z + e)) / (2 * e), l = Math.hypot(nx, 1, nz), into = (b.vx * nx + b.vy + b.vz * nz) / l, deep = (h + r - b.y) / (l * l); b.x += nx * deep; b.y += deep; b.z += nz * deep;          // (put back the shortest way: straight up, on a wall, was forty metres of it, and it climbed)
        if (into < 0) { const k = 1.28 * into / l; b.vx -= k * nx; b.vy -= k; b.vz -= k * nz; { const f = l > 1.25 ? 0.996 : 0.93; b.vx *= f; b.vz *= f; } const v = Math.hypot(b.vx, b.vz); b.va = v / Math.max(r, 1) * 0.8; b.slow = v + Math.abs(b.vy) < 9 ? (b.slow ?? 0) + dt : 0; if (v < 3 && Math.abs(b.vy) < 3 && l < 1.18 || b.slow > 0.25) { b.still = 0.01; b.slow = 0; }          /* (or it has stuck in a gully) */ }
      }
    }
    this.blocks = n; for (const v of this.V) if (v.on && (v.t += dt) > v.life) v.on = false;
  }
}

function calving(F, j, was, dt) {
  const at = (s, f, y, o) => { o.x = j.x + j.sx * s + j.dx * f; o.z = j.z + j.sz * s + j.dz * f; o.y = y; return o; }, t = j.t, half = j.wide / 2;
  if (was === 0) for (let i = 0; i < 5; i++) { at((i / 4 - 0.5) * j.wide * 0.9, 20, j.high * (0.9 + 0.2 * Math.random()), _a); F.puff(_a.x, _a.y, _a.z, j.dx * 9, 5, j.dz * 9, 2.6 + Math.random(), 5, 22, 0.8, 1.2); }          // (a line of dust along the crack)
  while (j.n < 30 && t > 0.15 + j.n * 0.09) { j.n++; at(rnd(half * 0.95), 22 + 8 * Math.random(), j.high * (0.35 + 0.6 * Math.random()), _a); F.block(_a.x, _a.y, _a.z, j.dx * (4 + 12 * Math.random()) + j.sx * rnd(4), rnd(3), j.dz * (4 + 12 * Math.random()) + j.sz * rnd(4), 2.5 + 9.5 * Math.random() ** 2); if (j.n % 5 === 0) F.puff(_a.x, _a.y, _a.z, j.dx * 8, -9, j.dz * 8, 2.4, 7, 26, 0.75, 0.7, 0.35); }
  // the water: a curtain that goes up and falls back, one that rolls out over it, and the wave
  if (!j.hit && t > 1.75) {
    j.hit = 1; for (let i = 0; i < 13; i++) { const s = (i / 12 - 0.5) * 1.02 * j.wide, k = 1 - 0.55 * Math.abs(i / 6 - 1) + 0.25 * rnd(); at(s, 34, 4, _a); F.puff(_a.x + j.dx * 14, _a.y, _a.z + j.dz * 14, j.dx * 11 + j.sx * s * 0.05, 44 + 30 * k, j.dz * 11 + j.sz * s * 0.05, 6.4 + 1.8 * k, 13, 40 + 16 * k, 1, 0.34, 1); }
    for (let i = 0; i < 9; i++) { const s = (i / 8 - 0.5) * 1.15 * j.wide; at(s, 48, 6, _a); F.puff(_a.x, _a.y, _a.z, j.dx * 30 + j.sx * s * 0.16, 5, j.dz * 30 + j.sz * s * 0.16, 9 + 3 * Math.random(), 16, 58 + 18 * Math.random(), 1, 0.40); }
    for (let i = 0; i < 12; i++) { at(rnd(half), 36, 4, _a); F.block(_a.x, _a.y, _a.z, j.dx * (6 + 18 * Math.random()) + j.sx * rnd(9), 13 + 17 * Math.random(), j.dz * (6 + 18 * Math.random()) + j.sz * rnd(9), 1.5 + 4 * Math.random()); }
    at(0, 40, 0, _a); F.wave(_a.x, _a.z, j.dx, j.dz, j.wide, 8.5);
  }
  while (j.hit === 1 && (j.up ?? 0) < 14 && t > 1.95 + (j.up ?? 0) * 0.075) { j.up = (j.up ?? 0) + 1; at(rnd(half * 0.9), 46 + 10 * Math.random(), 8, _a); F.puff(_a.x, _a.y, _a.z, j.dx * 12, 16 + 26 * Math.random(), j.dz * 12, 5.4 + Math.random(), 16, 42 + 14 * Math.random(), 1, 0.4, 0.8); }          // (and what comes up behind it, so that it is a wall and not a hoop)
  if (t > 3.4 && j.hit === 1) { j.hit = 2; for (let i = 0; i < 6; i++) { at((i / 5 - 0.5) * 1.3 * j.wide, 60 + 60 * Math.random(), 22 + 22 * Math.random(), _a); F.puff(_a.x, _a.y, _a.z, j.dx * 5, 1.2, j.dz * 5, 24 + 8 * Math.random(), 45, 105 + 30 * Math.random(), 0.34, 0.25); } }
  return t > 4;
}
function sliding(F, j, was, dt) {
  const t = j.t, k = clamp(t / j.secs) ** 1.5, half = j.wide / 2;
  if (was === 0) for (let i = 0; i < 26; i++) { const s = rnd(half * 0.8), f = 14 + 30 * Math.random(), x = j.x + j.sx * s + j.dx * f, z = j.z + j.sz * s + j.dz * f; F.block(x, (F.ground(j.x, j.z) ?? 0) + 4 + 14 * Math.random(), z, j.dx * (16 + 15 * Math.random()), 1, j.dz * (16 + 15 * Math.random()), 4 + 11 * Math.random() ** 2); }
  // (the front of it: a new head every so often, thrown on down the wall and left behind by the next; the higher parts hang back along the rock)
  while (t < j.secs && j.n * 0.11 < t) { j.n++; const s = rnd(half * (0.75 + 0.35 * k)), x = j.x + j.dx * j.long * k + j.sx * s, z = j.z + j.dz * j.long * k + j.sz * s, y = Math.max(0, F.ground(x, z) ?? 0), v = 26 + 40 * k; F.puff(x, y + 14 + 16 * k, z, j.dx * v * 0.75, -v * 0.55 * (1 - k * k), j.dz * v * 0.75, 6.5 + 3.5 * k, 34 + 12 * k, 84 + 40 * k + 18 * Math.random(), 1, 0.7); }
  // at the foot it spreads, rolls out over the level, and stands there
  if (!j.m && t >= j.secs * 0.97) {
    j.m = 1; const x = j.x + j.dx * j.long, z = j.z + j.dz * j.long, y = Math.max(0, F.ground(x, z) ?? 0);
    for (let i = 0; i < 15; i++) { const a = (i / 14 - 0.5) * 2.5, c = Math.cos(a), s = Math.sin(a), v = (58 + 34 * Math.random()) * (0.5 + 0.5 * c); F.puff(x + j.sx * s * half * 0.8, y + 16, z + j.sz * s * half * 0.8, (j.dx * c + j.sx * s) * v, 12 + 14 * Math.random(), (j.dz * c + j.sz * s) * v, 14 + 7 * Math.random(), 40, 128 + 50 * Math.random(), 1, 0.33); }
    for (let i = 0; i < 6; i++) F.puff(x + rnd(half) + j.dx * 50 * i / 5, y + 40 + 30 * Math.random(), z + rnd(half) + j.dz * 50 * i / 5, j.dx * 12, 5, j.dz * 12, 28 + 8 * Math.random(), 75, 165 + 45 * Math.random(), 0.42, 0.3);
  }
  return j.m > 0;
}

// ---- in the picture. One for the whole game: made as a briefing asks for it, out of the picture when nothing falls.
const VERT = /* glsl */`
attribute vec4 aAt, aHow; attribute vec2 aSun; uniform float uHazeB; uniform vec3 uSunDir;
varying vec2 vUv; varying vec4 vHow; varying vec3 vSun, vUp, vLeft; varying float vDist, vLit;
${AIR_GLSL}
void main() {
  vec3 to = cameraPosition - aAt.xyz; vDist = length(to); to /= max(vDist, 1.0); vec3 side = cross(vec3(0.0, 1.0, 0.0), to); side /= max(length(side), 0.02); vec3 up = cross(to, side); float R = aAt.w;
  vec3 p = aAt.xyz + (side * position.x + up * position.y) * R; vUv = position.xy; vHow = vec4(aHow.xyz, (p.y - aHow.w) / (0.34 * R)); vLit = aSun.x;
  vHow.y *= smoothstep(0.35, 1.5, vDist / R);          // (flown through, it thins out before it fills the picture)
  vSun = vec3(dot(uSunDir, side), dot(uSunDir, up), dot(uSunDir, to)); vUp = vec3(side.y, up.y, to.y);
  vLeft = airLeft(uHazeB * vDist * airShare(cameraPosition.y, p.y), vDist);
  // (it is round and not a card: where it stands before a rock face it is taken for half its size nearer, or the rock cut it off along a line)
  vec4 c = projectionMatrix * viewMatrix * vec4(p, 1.0), n = projectionMatrix * viewMatrix * vec4(p + to * min(R * 0.6, vDist * 0.5), 1.0); c.z = n.z / n.w * c.w; gl_Position = c;
}`;
const FRAG = /* glsl */`
uniform sampler2D uBoil; uniform vec3 uSmokeSun, uSmokeSky, uHaze;
varying vec2 vUv; varying vec4 vHow; varying vec3 vSun, vUp, vLeft; varying float vDist, vLit;
${FAR_PARS}
void main() {
  float r = length(vUv); if (r > 1.0 || vHow.y < 0.01) discard; float old = vHow.z, turn = (vHow.x - 0.5) * 6.0, cs = cos(turn), sn = sin(turn); mat2 M = mat2(cs, sn, -sn, cs);
  vec2 q = M * vUv; vec4 A = texture2D(uBoil, q * 0.21 + vHow.x * vec2(3.7, 5.3)), B = texture2D(uBoil, q * 0.66 + vHow.x * vec2(9.1, 1.9) + (A.rg - 0.5) * 0.08);
  float h = A.a * 0.66 + B.a * 0.34, m = A.b + (B.b - 0.5) * 0.6; vec2 lean = (((A.rg - 0.502) * 1.9 + (B.rg - 0.502) * 1.2)) * M;
  float a = smoothstep(0.0, 0.16 + 0.62 * old, 0.74 - r + (h - 0.46) * (0.85 + 0.5 * old) - 0.22 * old) * vHow.y * smoothstep(-0.25, 1.0, vHow.w + (h - 0.5)); if (a < 0.004) discard;
  float z = sqrt(max(1.0 - r * r, 0.0)); vec3 n = vec3(vUv * 0.85, z);
  // (snow in the air passes the light on from grain to grain: its dark side is half as bright as the other, not a tenth, and it glows with the sun behind it)
  float sun = max(0.40 + 0.60 * dot(n, vSun) + 0.75 * dot(lean, vSun.xy), 0.05) * (0.55 + 0.75 * m) + pow(max(-vSun.z, 0.0), 3.0) * (1.0 - a) * 0.7, sky = (0.62 + 0.30 * dot(n, vUp) + 0.35 * dot(lean, vUp.xy)) * (0.5 + 0.8 * m);
  float grey = dot(uSmokeSun, vec3(0.30, 0.59, 0.11)); vec3 col = mix(uSmokeSun, vec3(grey), 0.45) * sun * 1.3 * vLit + mix(uSmokeSky, vec3(dot(uSmokeSky, vec3(0.25, 0.60, 0.15))), 0.25 + 0.15 * vLit) * sky * (4.5 - 2.4 * vLit);
  gl_FragColor = vec4(mix(uHaze, col, vLeft) * a, a) * (1.0 - cloudInFront(vDist));
}`;
// The wave: a strip that runs out from the front of the ice, further round the longer it runs. aRun: from (x, z), toward (x, z). aBig: half its length, its height, its age in seconds and of its life
const WAVE_VERT = /* glsl */`
attribute vec4 aRun, aBig; uniform float uHazeB; varying vec2 vUv; varying vec3 vLeft, vTo; varying float vDist, vOld, vTall, vEnd;
${AIR_GLSL}
void main() {
  float t = aBig.z, R = 24.0 * t, a = position.x * 1.25, c = cos(a), s = sin(a); vec2 d = aRun.zw, e = vec2(-d.y, d.x), at = aRun.xy + e * position.x * aBig.x + (d * c + e * s) * (R + (position.y - 0.5) * (44.0 + 3.0 * t) + 5.0 * sin(a * 9.0 + aRun.x) + 3.0 * sin(a * 23.0));
  float k = position.y, high = aBig.y * smoothstep(0.0, 1.2, t) * exp(-0.09 * t) * (1.0 - 0.55 * position.x * position.x) * (0.72 + 0.28 * sin(a * 13.0 + aRun.x * 0.1)), y = high * (k < 0.62 ? smoothstep(0.0, 0.62, k) : 1.0 - smoothstep(0.62, 1.0, k));
  vec3 p = vec3(at.x, y + 0.6, at.y); vUv = vec2(position.x * (aBig.x + R), k); vOld = aBig.w; vTall = high; vEnd = 1.0 - abs(position.x); vTo = cameraPosition - p; vDist = length(vTo); vLeft = airLeft(uHazeB * vDist * airShare(cameraPosition.y, p.y), vDist);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const WAVE_FRAG = /* glsl */`
uniform sampler2D uBoil; uniform vec3 uSmokeSun, uSmokeSky, uHaze; varying vec2 vUv; varying vec3 vLeft, vTo; varying float vDist, vOld, vTall, vEnd;
${FAR_PARS}
void main() {
  vec4 A = texture2D(uBoil, vec2(vUv.x * 0.011, vUv.y * 0.55)), B = texture2D(uBoil, vec2(vUv.x * 0.037, vUv.y * 1.1 + 0.4)); float n = A.a * 0.6 + B.a * 0.4, k = vUv.y;
  // white where it breaks, along the crest, and in rags down its back; the face of it is water, green where the light comes through
  float crest = smoothstep(0.30, 0.62, k) * (1.0 - smoothstep(0.66, 0.86, k)), back = (1.0 - smoothstep(0.1, 0.62, k)) * smoothstep(0.02, 0.22, k), white = clamp(crest * smoothstep(0.34, 0.60, n + 0.10 * B.b) + back * smoothstep(0.44, 0.60, n) * 0.8, 0.0, 1.0) * (1.0 - 0.7 * vOld);
  float a = max(white * 0.92, 0.42 * smoothstep(0.0, 0.40, k) * (1.0 - smoothstep(0.62, 1.0, k))) * (1.0 - smoothstep(0.50, 1.0, vOld)) * smoothstep(0.0, 1.0, vEnd * 3.0); if (a < 0.01) discard;
  vec3 snow = (uSmokeSun * 0.35 + uSmokeSky * 3.0) * (0.6 + 0.6 * n), sea = uSmokeSky * vec3(0.09, 0.22, 0.26) + uSmokeSun * vec3(0.01, 0.04, 0.045);
  gl_FragColor = vec4(mix(uHaze, mix(sea, snow, white), vLeft) * a, a) * (1.0 - cloudInFront(vDist));
}`;

// The blocks: ice, white where the sun is on it and blue where it is not
const ICE_VERT = /* glsl */`
uniform float uHazeB, uLit; uniform vec3 uSunDir, uSmokeSun, uSmokeSky; varying vec3 vCol, vLeft; varying float vDist;
${AIR_GLSL}
void main() {
  vec4 p = instanceMatrix * vec4(position, 1.0); vec3 n = normalize(mat3(instanceMatrix) * normal); vDist = length(cameraPosition - p.xyz); float sun = max(dot(n, uSunDir), 0.0), up = 0.5 + 0.5 * n.y, grey = dot(uSmokeSun, vec3(0.30, 0.59, 0.11));
  vCol = vec3(0.86, 0.95, 1.0) * (mix(uSmokeSun, vec3(grey), 0.4) * sun * 1.3 * uLit + mix(uSmokeSky, vec3(uSmokeSky.g * 1.05), 0.45) * (0.9 + 1.3 * up) * (1.9 - 0.8 * uLit)) + vec3(0.02, 0.10, 0.14) * uSmokeSky.g * (1.0 - up);
  vLeft = airLeft(uHazeB * vDist * airShare(cameraPosition.y, p.y), vDist); gl_Position = projectionMatrix * viewMatrix * p;
}`;
const ICE_FRAG = /* glsl */`
uniform vec3 uHaze; varying vec3 vCol, vLeft; varying float vDist;
${FAR_PARS}
void main() { float a = 1.0 - cloudInFront(vDist); if (a < 0.02) discard; gl_FragColor = vec4(mix(uHaze, vCol, vLeft), 1.0); }`;

// The smoke of a stove in still air: a thread that goes straight up two hundred metres, thin at the foot, wide and torn at the top, where the first of the wind bends it. aFoot: where, how high. aHow: how strong, seed
const THREAD_VERT = /* glsl */`
attribute vec4 aFoot; attribute vec2 aHow; uniform float uHazeB, uClock; varying vec2 vUv, vK; varying vec3 vLeft; varying float vDist;
${AIR_GLSL}
void main() {
  float u = position.y, w = (2.2 + 24.0 * pow(u, 1.25)); vec3 p = aFoot.xyz + vec3(26.0 * u * u * u + 3.0 * u * sin(u * 9.0 - uClock * 0.7 + aHow.y * 20.0), u * aFoot.w, 11.0 * u * u * u + 3.0 * u * cos(u * 7.0 - uClock * 0.6 + aHow.y * 30.0));
  vec3 to = cameraPosition - p; vDist = length(to); vec2 f = to.xz / max(length(to.xz), 1.0); w = max(w, vDist * 0.0070 * (0.55 + 0.9 * u));          // (it is what he is up there to find: never thinner than the eye can hold, and darker than the snow in the air would leave it)
  p += vec3(f.y, 0.0, -f.x) * position.x * w; vUv = vec2(position.x, u); vK = aHow; vLeft = vec3(max(exp(-1.5e-4 * vDist), uHazeB * 0.0));
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const THREAD_FRAG = /* glsl */`
uniform sampler2D uBoil; uniform vec3 uSmokeSun, uSmokeSky, uHaze; uniform float uClock; varying vec2 vUv, vK; varying vec3 vLeft; varying float vDist;
${FAR_PARS}
void main() {
  float u = vUv.y; vec4 A = texture2D(uBoil, vec2(vUv.x * 0.10 + vK.y, u * 1.9 - uClock * 0.045 + vK.y * 3.0)), B = texture2D(uBoil, vec2(vUv.x * 0.27 + vK.y * 5.0, u * 5.2 - uClock * 0.11)); float h = A.a * 0.6 + B.a * 0.4;
  float a = smoothstep(0.0, 0.22 + 0.45 * u, 0.86 - abs(vUv.x) + (h - 0.48) * (0.7 + 1.3 * u)) * pow(1.0 - u, 0.6) * smoothstep(0.0, 0.012, u) * min(vK.x * 1.1, 0.97); a *= 1.0 - 0.5 * smoothstep(4000.0, 8000.0, vDist); if (a < 0.01) discard;
  vec3 col = (uSmokeSun * (0.05 + 0.07 * A.b) + uSmokeSky * (0.05 + 0.09 * A.b)) * (0.8 + 0.9 * u);
  gl_FragColor = vec4(mix(uHaze, col, vLeft) * a, a) * (1.0 - cloudInFront(vDist));
}`;

let one = null;
export function readyFalls() {
  if (one) return one; const scene = game.jet?.scene, far = game.jet?.far; if (!scene?.add || !far) return null;
  const F = one = new Falls((x, z) => game.scenery?.heightAt?.(x, z) ?? 0), dyn = (n, k) => new THREE.InstancedBufferAttribute(new Float32Array(n * k), k).setUsage(THREE.DynamicDrawUsage);
  const U = { ...far, ...lights(far), uBoil: wantBoil(), uSunDir: far.uFarSun ?? { value: new THREE.Vector3(0.4, 0.8, 0.4) } }, soft = (name, g, vertexShader, fragmentShader, order) => {
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ name, uniforms: U, vertexShader, fragmentShader, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor }));
    m.name = name; m.frustumCulled = false; m.matrixAutoUpdate = false; m.visible = false; m.renderOrder = order; scene.add(m); return m; };
  { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.of(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aAt', dyn(PUFFS, 4)); g.setAttribute('aHow', dyn(PUFFS, 4)); g.setAttribute('aSun', dyn(PUFFS, 2)); g.instanceCount = 0; F.puffs = soft('snow in the air', g, VERT, FRAG, 3.4); }
  { const g = new THREE.InstancedBufferGeometry(), P = [], X = [], N = 28, K = 7; for (let i = 0; i <= N; i++) for (let j = 0; j <= K; j++) P.push(i / N * 2 - 1, j / K, 0); for (let i = 0; i < N; i++) for (let j = 0; j < K; j++) { const a = i * (K + 1) + j; X.push(a, a + 1, a + K + 2, a, a + K + 2, a + K + 1); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(X); g.setAttribute('aRun', dyn(WAVES, 4)); g.setAttribute('aBig', dyn(WAVES, 4)); g.instanceCount = 0; F.waves = soft('wave from the ice', g, WAVE_VERT, WAVE_FRAG, 3.2); }
  { const g = new THREE.InstancedBufferGeometry(), P = [], X = [], N = 22; for (let i = 0; i <= N; i++) for (const x of [-1, 1]) P.push(x, (i / N) ** 1.2, 0); for (let i = 0; i < N; i++) { const a = i * 2; X.push(a, a + 1, a + 3, a, a + 3, a + 2); }
    U.uClock = F.clock = { value: 0 }; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(X); g.setAttribute('aFoot', dyn(THREADS, 4)); g.setAttribute('aHow', dyn(THREADS, 2)); g.instanceCount = 0; F.threads = soft('smoke of a stove', g, THREAD_VERT, THREAD_FRAG, 3.35); }
  { const g = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = Math.sign(p.getX(i)), y = Math.sign(p.getY(i)), z = Math.sign(p.getZ(i)), h = (a, b) => 0.24 + 0.34 * Math.abs(Math.sin(12.9 * (x * a + y * b + z * 1.7 + 5))); p.setXYZ(i, x * h(1, 2.3), y * h(2.1, 0.7), z * h(0.4, 3.1)); } g.computeVertexNormals();
    const m = F.stones = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ name: 'blocks of ice', uniforms: { ...U, uLit: F.uLit = { value: 1 } }, vertexShader: ICE_VERT, fragmentShader: ICE_FRAG }), BLOCKS); m.name = 'blocks of ice'; m.count = 0; m.frustumCulled = false; m.visible = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); }
  return F;
}
// is there sun up there, or does the mountain have it?
const sunny = p => { const S = game.scenery, s = game.jet?.far?.uFarSun?.value; if (!S?.landBetween || !s || s.y < 0.02) return 1; _a.set(p.x, p.y + p.r0, p.z); _b.set(p.x + s.x * 3200, _a.y + s.y * 3200, p.z + s.z * 3200); return S.landBetween(_a, _b) ? 0.10 : 1; };
// Lamps on the water, for whoever is looked for by them (the boats of Candle Bay): a warm point that never grows smaller than the eye can hold, a soft ring of light round it, and its long shine on the sea toward whoever looks. Two cards each, one draw.
const LAMP_VERT = /* glsl */`
attribute vec4 aAt; attribute vec2 aHow; uniform float uHazeB; varying vec2 vUv; varying vec3 vK; varying float vDist, vWay;
${AIR_GLSL}
void main() {
  vec3 to = cameraPosition - aAt.xyz; vDist = length(to); vec2 flat1 = to.xz / max(length(to.xz), 1.0); vec3 side = vec3(flat1.y, 0.0, -flat1.x); float s = max(11.0, vDist * 0.017); vWay = aHow.x; vUv = position.xy; vec3 p;
  if (aHow.x < 0.5) p = aAt.xyz + side * position.x * s + vec3(0.0, position.y * s, 0.0);
  else { float len = clamp(vDist * 0.16, 14.0, 260.0); p = vec3(aAt.x, 0.9, aAt.z) + vec3(flat1.x, 0.0, flat1.y) * (position.y * 0.5 + 0.5) * len + side * position.x * s * 0.42; }
  vK = 1.25 * airLeft(uHazeB * vDist * airShare(cameraPosition.y, p.y), vDist) * aHow.y; vec4 c = projectionMatrix * viewMatrix * vec4(p, 1.0); gl_Position = c;
}`;
const LAMP_FRAG = /* glsl */`
varying vec2 vUv; varying vec3 vK; varying float vDist, vWay;
${FAR_PARS}
void main() {
  float r = length(vUv), k; if (vWay < 0.5) k = 9.0 * exp(-r * r * 120.0) + 0.50 * exp(-r * r * 13.0) * (1.0 - smoothstep(0.7, 1.0, r)); else { float y = vUv.y * 0.5 + 0.5; k = 0.40 * exp(-vUv.x * vUv.x * 5.0) * (1.0 - smoothstep(0.80, 1.0, abs(vUv.x))) * pow(1.0 - y, 1.4) * smoothstep(0.0, 0.05, y) * (0.65 + 0.35 * sin(y * 64.0) * sin(y * 23.0 + 1.0)); }
  gl_FragColor = vec4(vec3(1.0, 0.60, 0.24) * k * vK * (1.0 - cloudInFront(vDist)), 0.0);
}`;
export function makeLamps(n) {
  const far = game.jet.far, g = new THREE.InstancedBufferGeometry(), at = new THREE.InstancedBufferAttribute(new Float32Array(n * 8), 4).setUsage(THREE.DynamicDrawUsage), how = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 2).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position', new THREE.BufferAttribute(Float32Array.of(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aAt', at); g.setAttribute('aHow', how); g.instanceCount = 0;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'lamps on the water', uniforms: { ...far, ...lights(far) }, vertexShader: LAMP_VERT, fragmentShader: LAMP_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }));
  m.name = 'lamps on the water'; m.frustumCulled = false; m.matrixAutoUpdate = false; m.visible = false; m.renderOrder = 3.3;
  m.lay = (i, x, y, z, k) => { at.setXYZW(i * 2, x, y, z, 1); at.setXYZW(i * 2 + 1, x, y, z, 1); how.setXY(i * 2, 0, k); how.setXY(i * 2 + 1, 1, k); };
  m.end = c => { g.instanceCount = c * 2; m.visible = c > 0; at.needsUpdate = how.needsUpdate = c > 0; }; game.jet.scene.add(m); return m;
}
let was = 0;
export function drawFalls() {
  const F = one, C = game.combat; if (!F || !C) return null; const now = C.now ?? 0, dt = Math.min(0.05, now - was); was = now; const on = F.busy; if (!on && !F.shown) return F; F.step(dt, sunny); F.shown = on;
  const e = game.flight.pos, X = x => e.x + wrap(x - e.x), Z = z => e.z + wrap(z - e.z), O = F.order, P = F.P; let n = 0;
  for (const p of P) if (p.on) p.far = -(wrap(p.x - e.x) ** 2 + (p.y - e.y) ** 2 + wrap(p.z - e.z) ** 2); else p.far = 1;
  for (let i = 1; i < O.length; i++) { const v = O[i], d = P[v].far; let j = i - 1; while (j >= 0 && P[O[j]].far > d) { O[j + 1] = O[j]; j--; } O[j + 1] = v; }          // (the furthest first; nearly sorted from the frame before)
  const g = F.puffs.geometry, A = g.attributes.aAt, H = g.attributes.aHow, L = g.attributes.aSun;
  for (const i of O) { const p = P[i]; if (!p.on) break; const k = p.t / p.life; A.setXYZW(n, X(p.x), p.y, Z(p.z), p.r0 + (p.r1 - p.r0) * (1 - (1 - k) ** 2.4)); H.setXYZW(n, p.seed, p.thick * clamp(p.t * 5) * (1 - k) ** 0.8, k, p.floor); L.setXY(n++, Math.max(p.lit, 0), 0); }
  g.instanceCount = n; F.puffs.visible = n > 0; for (const a of [A, H, L]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = n > 0; }
  const M = F.stones; n = 0; for (const b of F.B) if (b.on) M.setMatrixAt(n++, _m.compose(_p.set(X(b.x), b.y, Z(b.z)), _q.set(Math.sin(b.a) * Math.cos(b.b), Math.sin(b.b) * Math.sin(b.a), Math.sin(b.b) * Math.cos(b.a), Math.cos(b.a) * Math.cos(b.b)).normalize(), _s.set(b.size * b.sx, b.size * b.sy, b.size * b.sz))); M.count = n; M.visible = n > 0; { let l = 0, m = 0; for (const p of P) if (p.on && p.lit >= 0) { l += p.lit; m++; } if (m) F.uLit.value += (l / m - F.uLit.value) * 0.1; } M.instanceMatrix.needsUpdate = n > 0;
  const w = F.waves.geometry, R = w.attributes.aRun, B = w.attributes.aBig; n = 0; for (const v of F.V) if (v.on) { R.setXYZW(n, X(v.x), Z(v.z), v.dx, v.dz); B.setXYZW(n++, v.wide / 2, v.high, v.t, v.t / v.life); } w.instanceCount = n; F.waves.visible = n > 0; if (n) R.needsUpdate = B.needsUpdate = true;
  { const g = F.threads.geometry, A = g.attributes.aFoot, H = g.attributes.aHow; n = 0; for (const s of F.S) if (s.on) { A.setXYZW(n, X(s.x), s.y, Z(s.z), s.high); H.setXY(n++, s.k, s.seed); } g.instanceCount = n; F.threads.visible = n > 0; F.clock.value = F.t % 4000; if (n) A.needsUpdate = H.needsUpdate = true; }
  return F;
}
export function hideFalls() { if (!one) return; one.clear(); one.threads.visible = false; one.puffs.visible = one.stones.visible = one.waves.visible = false; }
