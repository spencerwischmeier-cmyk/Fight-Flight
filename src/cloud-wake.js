// What an aircraft does to a cloud and a cloud to an aircraft: one that bursts out of a cloud, yours or another's, pulls shreds
// of it along for a second; and in the grey inside one your afterburner lights the mist round its flames.
//
// And what tears past the eye (round 20): wisps that stand in the air of a cloud, from its rim on, and stream by on every side as one flies into it, through it and out,
// each drawn out along the way we fly by what a camera's shutter would smear. Born 110 to 170 m ahead wherever there is cloud, so they come out of the wall one flies at.
// The clouds' own picture is small and soft; these are drawn at the screen's full sharpness, and they are what says how fast it goes.
//
// One draw call of at most 105 small quads, only while there is something to see. Each frame asks about two points of the sky
// (you, and one other aircraft in turn). storm.js makes one and calls update() once a frame. tools/cloudwaketest.node.mjs checks it.
import * as THREE from 'three';
import { game } from './game.js';
import { FAR_PARS } from './effects.js';

export const MOST = 64, LIFE = 1.5, PAST = 40;                         // shreds at once; seconds one lasts; wisps that stream past at once
const OUT = 1.0, IN = 0.12;                                            // how long an aircraft goes on shedding them; how thick a cloud must be to count
const SHREDS = [42, 42, 30, 20];                                       // a second off your own aircraft, by how much the governor wants spared (governor.js)
const STREAM = [62, 52, 36, 22];                                       // wisps a second at 260 m/s, by the governor's wish as well
const near = d => d - 65536 * Math.round(d / 65536);

// Has this aircraft just come out? `s` is what is remembered of it: { inside, until, next }. Says how much it sheds now, 0 to 1.
export function shedding(s, cloud, time) {
  if (s.at > time) s.inside = false, s.until = -9;                     // (a new flight: the clock went back)
  s.at = time;
  if (cloud > IN) { s.inside = true; s.until = -9; return 0; }
  if (s.inside && cloud < IN * 0.5) { s.inside = false; s.until = time + OUT; }
  return Math.max(0, ((s.until ?? -9) - time) / OUT);
}

const VERT = /* glsl */`
attribute vec4 aAt, aGo;         // where it was torn off, and when; the way and speed of the aircraft, and its own number
uniform float uTime;
uniform vec4 uGlow;              // the burner in the mist: where, and how strong
uniform vec3 uGoes;              // how the eye flies: metres a second
varying vec4 vC;                 // across, along, how solid, its own number
varying float vDist, vGlow;
void main() {
  vec3 stream = vec3(0.0);
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vC = vec4(0.0); vDist = 0.0; vGlow = step(aGo.w, -0.5);
  vec3 c, way = vec3(0.0); float size, a;
  if (vGlow > 0.5) {
    if (uGlow.w < 0.01) return;
    c = uGlow.xyz; size = 19.0 + 1.5 * sin(uTime * 31.0) + sin(uTime * 53.0); a = uGlow.w;
  } else if (aGo.w > 1.5) {                  // (one that streams past: aGo is how solid, how bright, how broad)
    if (uTime < aAt.w || uTime > aAt.w + 1.6) return;
    c = aAt.xyz; size = aGo.z; a = aGo.x; stream = mat3(viewMatrix) * uGoes; vGlow = -aGo.y;
  } else {
    float age = uTime - aAt.w;
    if (age < 0.0 || age > ${LIFE.toFixed(1)}) return;
    float k = age / ${LIFE.toFixed(1)};
    c = aAt.xyz + aGo.xyz * 0.30 * (1.0 - exp(-age / 0.33));             // (carried along at nine tenths of its speed, soon left behind)
    size = 1.3 + 6.0 * sqrt(k) * (0.7 + 0.6 * aGo.w); a = 0.36 * smoothstep(0.0, 0.06, age) * (1.0 - k) * (1.0 - k);
    way = mat3(viewMatrix) * normalize(aGo.xyz);
  }
  c.xz = cameraPosition.xz + mod(c.xz - cameraPosition.xz + 32768.0, 65536.0) - 32768.0;
  vec4 v = viewMatrix * vec4(c, 1.0);
  if (vGlow < 0.0) {
    // (a ribbon along the way it goes by, turned to the eye; faint as it comes out of the grey, and gone before it fills the picture)
    vec3 on = normalize(stream), broad = cross(on, v.xyz); float off = length(broad), z = -v.z;
    a *= smoothstep(175.0, 95.0, length(v.xyz)) * smoothstep(4.0, 18.0, off) * smoothstep(2.0, 12.0, length(v.xyz));
    if (a < 0.004) return;
    v.xyz += on * (position.y * (8.0 + size * 2.5 + 0.034 * length(stream))) + broad / max(off, 0.01) * (position.x * size);
    vDist = length(v.xyz); vC = vec4(position.xy, a * smoothstep(1.0, 5.0, -v.z), aGo.w - 2.0); gl_Position = projectionMatrix * v; return;
  }
  if (vGlow > 0.5) v.xy += position.xy * size;
  else {
    // (a ribbon along the way it is dragged, turned to the eye, and gone before it is a broad thing close by: stood upright before the picture, two or three of them hung beside the jet like thumbprints on the lens. FOES saw them)
    vec3 broad = cross(way, v.xyz); a *= 1.0 - smoothstep(0.12, 0.42, size / max(-v.z, 1.0));
    v.xyz += way * (position.y * size * 2.6) + broad / max(length(broad), 0.01) * (position.x * size * 0.55);
  }
  vDist = length(v.xyz);
  vC = vec4(position.xy, a * smoothstep(2.0, 12.0, -v.z), aGo.w);
  gl_Position = projectionMatrix * v;
}`;
const FRAG = FAR_PARS + /* glsl */`
uniform sampler2D uNoise;
uniform vec3 uSunE, uAmbTop;
varying vec4 vC;
varying float vDist, vGlow;
void main() {
  float r = length(vC.xy);
  if (vGlow > 0.5) { float g = max(1.0 - r, 0.0); gl_FragColor = vec4((vec3(1.0, 0.48, 0.20) * g * g * g * 1.15 + vec3(0.9, 0.75, 0.9) * g * g * g * g * g * g) * vC.z, 0.0); return; }
  float n = texture2D(uNoise, vC.xy * vec2(0.075, 0.045) + vec2(vC.w * 7.31, vC.w * 3.17)).g;
  if (vGlow < 0.0) {      // (a wisp in the cloud's own air: a thicker or a thinner place in it, so its colour is the cloud's own just here; torn along the way it goes by)
    float t = texture2D(uNoise, vC.xy * vec2(0.06, 0.05) + vec2(vC.w * 5.17, vC.w * 9.43)).r, m = max(1.0 - r * r, 0.0);
    vec4 cl = texture2D(uCloudTex, gl_FragCoord.xy / uVeilRes); float thick = 1.0 - cl.a;
    float a = vC.z * m * m * smoothstep(0.34, 0.62, 0.65 * t + 0.35 * n) * (1.0 - 0.5 * cloudInFront(vDist));
    gl_FragColor = vec4(mix(uAmbTop * 2.7 + uSunE * 0.07, cl.rgb / max(thick, 0.05), smoothstep(0.25, 0.85, thick)) * (-vGlow * a), a); return;
  }
  float t = texture2D(uNoise, vC.xy * vec2(0.47, 0.17) + vec2(vC.w * 5.17, vC.w * 9.43)).r;      // (torn: threads and holes, no smooth edge anywhere; three times broader across, thirty metres off they were strokes of a brush)
  float a = vC.z * smoothstep(1.0, 0.15, r + (n - 0.5) * 2.2) * smoothstep(0.38, 0.64, 0.7 * t + 0.3 * n) * (1.0 - smoothstep(0.55, 1.0, r)) * (1.0 - cloudInFront(vDist));
  gl_FragColor = vec4((uAmbTop * 2.7 + uSunE * 0.10) * a, a);
}`;

const lum = c => (c ? 0.2126 * c.x + 0.7152 * c.y + 0.0722 * c.z : 0.2);
export class CloudWake {
  constructor(scene, far, world) {
    this.world = world; this.n = 0; this.last = -9; this.turn = 0; this.seen = new WeakMap(); this.me = {}; this.shed = -9; this.seed = 0.37; this.past = 0; this.streamed = -9; this.due = 0; this.eye = new THREE.Vector3(0, -9e9, 0);
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const dyn = () => { const a = new THREE.InstancedBufferAttribute(new Float32Array((MOST + 1 + PAST) * 4).fill(-99), 4); a.setUsage(THREE.DynamicDrawUsage); return a; };
    g.setAttribute('aAt', this.at = dyn()); g.setAttribute('aGo', this.go = dyn());      // (number MOST is the burner's glow: its own number stays under 0. Round 37: so did that of every other one until it was first used, a hundred glows laid on one another: the white disc that hid him in every cloud)
    for (let i = 0; i <= MOST + PAST; i++) if (i !== MOST) this.go.setW(i, 0.5);
    g.instanceCount = MOST + 1 + PAST;
    const cu = world.cloudPass?.u ?? {}, zero = { value: new THREE.Vector3() };
    this.glow = { value: new THREE.Vector4(0, 0, 0, 0) }; this.time = { value: 0 };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: VERT, fragmentShader: FRAG,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      uniforms: { uCloudTex: far.uCloudTex, uCloudDist: far.uCloudDist, uVeilRes: far.uVeilRes, uNoise: far.uNoise, uTime: this.time, uGlow: this.glow, uGoes: this.goes = { value: new THREE.Vector3(0, 0, -1) }, uSunE: cu.uSunE ?? zero, uAmbTop: cu.uAmbTop ?? zero },
    }));
    this.mesh.name = 'cloud shreds'; this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 45;
    scene.add(this.mesh);
  }
  _rnd() { return this.seed = (this.seed * 9301.7 + 0.2113) % 1; }
  // one more shred off an aircraft at p, going fwd at so many metres a second
  _tear(p, fwd, speed, time) {
    // (off the wings, not the middle, and aft of the tail: from behind, the aircraft and what is ahead of it stay in sight. Four metres back they lay over fins and wings and ate their outline: LOOK saw it)
    const i = this.n = (this.n + 1) % MOST, l = Math.hypot(fwd.x, fwd.z) || 1, side = (this._rnd() < 0.5 ? -1 : 1) * (3.5 + 4.5 * this._rnd()) / l;
    this.at.setXYZW(i, p.x - fwd.x * 11 - fwd.z * side, p.y - fwd.y * 11 + (this._rnd() - 0.4) * 3, p.z - fwd.z * 11 + fwd.x * side, time);
    this.go.setXYZW(i, fwd.x * speed, fwd.y * speed, fwd.z * speed, this._rnd()); this.at.needsUpdate = this.go.needsUpdate = true; this.shed = time;
  }
  // the wisps that stream past the eye: looked for ahead of it, wherever the air there is a cloud's
  _stream(eye, time, dt) {
    const e = this.eye, g = this.goes.value, x = near(eye.x - e.x), y = eye.y - e.y, z = near(eye.z - e.z), v = dt > 1e-3 ? Math.hypot(x, y, z) / dt : 0; e.copy(eye);
    if (v < 60 || v > 900) return;                                       // (standing, or a cut to another place)
    g.set(x / dt, y / dt, z / dt); const fx = g.x / v, fy = g.y / v, fz = g.z / v, l = Math.hypot(fx, fz) || 1;
    this.due = Math.min(3, this.due + dt * STREAM[this.world.spare ?? 0] * Math.min(1.3, v / 260));
    while (this.due >= 1) {
      this.due--;
      const t = 110 + 60 * this._rnd(), a = 6.2832 * this._rnd(), r = 7 + 38 * Math.sqrt(this._rnd()), s = Math.cos(a) * r / l, u = Math.sin(a) * r;      // (s: to the side, u: up)
      const px = eye.x + fx * t - fz * s, py = eye.y + fy * t + u, pz = eye.z + fz * t + fx * s, c = this.world.cloudAt?.(px, py, pz) ?? 0;
      if (c < 0.10) continue;      // (not at the thinnest rim: before the open blue they were dashes of white)
      const i = MOST + 1 + (this.past = (this.past + 1) % PAST);
      this.at.setXYZW(i, px, py, pz, time); this.go.setXYZW(i, 0.50 + 0.20 * Math.min(1, c * 1.5), this._rnd() < 0.5 * Math.min(1, c * 2) ? 0.76 + 0.14 * this._rnd() : 1.08 + 0.20 * this._rnd(), 2.0 + 6.0 * this._rnd() * this._rnd(),      // (at a rim pale ones, before the blue; in the thick of it darker ones too. Round 39: broader, softer and fainter: narrow dark dashes were lint on the picture)
        2 + 0.999 * this._rnd()); this.at.needsUpdate = this.go.needsUpdate = true; this.streamed = time;
    }
  }
  rest() { this.mesh.visible = false; this.glow.value.w = 0; }

  update(eye, time) {
    const dt = Math.min(0.1, Math.max(0, time - this.last)), back = time < this.last; this.last = this.time.value = time;
    if (back) this.shed = this.streamed = -9;
    this._stream(eye, time, dt);
    const f = game.flight, C = game.combat, W = this.world, g = this.glow.value; let glow = 0;
    if (f?.pos && f.forward && game.started && !C?.player?.dead) {
      const c = W.cloudAt?.(f.pos.x, f.pos.y, f.pos.z) ?? 0, k = shedding(this.me, c, time), v = f.speed ?? 250;
      this.owed = k > 0 && dt > 0 ? (this.owed ?? 0) + dt * SHREDS[W.spare ?? 0] * k : 0;
      while (this.owed >= 1) { this.owed--; this._tear(f.pos, f.forward, v, time - this._rnd() * dt); }
      glow = Math.min(1, c * 1.8) * Math.min(1, Math.max(0, f.spool ?? f.boost ?? 0)) * Math.min(0.5, 0.05 + 1.1 * lum(W.cloudPass?.u.uAmbTop?.value));      // (a glow in the mist round his flames, as bright as the hour allows)
      if (glow > 0.01) { g.x = f.pos.x - f.forward.x * 11; g.y = f.pos.y - f.forward.y * 11; g.z = f.pos.z - f.forward.z * 11; }
    }
    g.w += (glow - g.w) * Math.min(1, dt * 6); if (g.w < 0.01) g.w = 0;
    this._other(eye, time);
    const show = g.w > 0 || time - this.shed < LIFE || time - this.streamed < 1.3;
    if (this.mesh.visible !== show) this.mesh.visible = show;
  }
  // the others, one a frame: whoever is within 3 km
  _other(eye, time) {
    const C = game.combat, a = C?.enemies, b = C?.friends, n = (a?.length ?? 0) + (b?.length ?? 0); if (!n) return;
    for (let tries = 0; tries < 6; tries++) {
      const i = this.turn = (this.turn + 1) % n, e = i < (a?.length ?? 0) ? a[i] : b[i - (a?.length ?? 0)];
      if (!e?.alive || !e.fwd || e.ship || e.site || e.fort) continue;
      if (Math.hypot(near(e.pos.x - eye.x), e.pos.y - eye.y, near(e.pos.z - eye.z)) > 3000) continue;
      let s = this.seen.get(e); if (!s) this.seen.set(e, s = {});
      const k = shedding(s, this.world.cloudAt?.(e.pos.x, e.pos.y, e.pos.z) ?? 0, time), since = Math.min(0.2, time - (s.last ?? time)); s.last = time;
      if (k > 0) for (let j = Math.min(4, Math.ceil(since * 24 * k)); j > 0; j--) { _p.copy(e.pos).addScaledVector(e.fwd, -(e.speed ?? 250) * since * (j - 1) / 4); this._tear(_p, e.fwd, e.speed ?? 250, time - since * (j - 1) / 4); }
      return;
    }
  }
}
const _p = new THREE.Vector3();
