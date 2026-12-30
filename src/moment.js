// Light from what happens: the burner on the sea, the land and the cloud just by it, a blast on everything near for a blink,
// a missile's motor under the belly it leaves, a stroke of lightning with a dark side to it (the LIGHT bot's, round 12).
//
// It costs the aircraft nothing: their materials already take one point light (`jet.burn`, the burner's) and one sun, so
// those two are lent out. A blast or a motor that outshines the burner has the point light for its moment; a stroke of
// lightning has the sun, shadows and all. The sea, the land, the trees and the clouds have shaders of their own, and they read
// the two lights below: A the burner, B the strongest other thing there is. Each is skipped whole while it is dark or
// too far to show (a test of one number a pixel).
import * as THREE from 'three';

export const MOMENT = {
  uMoA: { value: new THREE.Vector4(0, 0, 0, 1) }, uMoAc: { value: new THREE.Vector3() },      // where in the world, and its own size squared; colour times strength
  uMoB: { value: new THREE.Vector4(0, 0, 0, 1) }, uMoBc: { value: new THREE.Vector3() },
  uBigAt: { value: new THREE.Vector4(0, 0, 0, 0) }, uBigWay: { value: new THREE.Vector4(1, 0, 1, 1) }, uBigUp: { value: 1 },      // the shadow of one great thing (castBig, below)
  uMoK: { value: new THREE.Vector2(0, 0) },                                                   // how much of each the clouds are to show: 0 in clear air
};
// The shadow a great thing throws (a boss: docs/BOSSES.md), soft, over land, sea and trees alike: whoever has it says so each frame, and `castBig(null)` when it is gone.
//   castBig({ x, y, z (its middle, the world's metres), dx, dz (the way it points), long, wide, high (half of each), round (true: a hull or a ring, false: a box), k (how strong, 1) })
// bigAt(x, y, z, sunDir): the same asked in the script: how much sun gets past it to a place, 1 all of it (his own aircraft, the picture's light)
export function castBig(o) {
  const A = MOMENT.uBigAt.value; if (!o) { A.w = 0; return; }
  const l = Math.hypot(o.dx ?? 1, o.dz ?? 0) || 1; A.set(o.x, o.y, o.z, o.k ?? 1); MOMENT.uBigWay.value.set((o.dx ?? 1) / l, (o.dz ?? 0) / l, o.long, o.wide); MOMENT.uBigUp.value = o.round ? -o.high : o.high;
}
export function bigAt(x, y, z, sun) {
  const A = MOMENT.uBigAt.value, W = MOMENT.uBigWay.value, U = MOMENT.uBigUp.value; if (A.w <= 0) return 1;
  const px = x - A.x - 65536 * Math.round((x - A.x) / 65536), pz = z - A.z - 65536 * Math.round((z - A.z) / 65536), H = Math.abs(U), q = [px * W.x + pz * W.y, y - A.y, pz * W.x - px * W.y], s = [sun.x * W.x + sun.z * W.y, sun.y, sun.z * W.x - sun.x * W.y], h = [W.z, H, W.w];
  if (U < 0) { let qs = 0, ss = 0; for (let i = 0; i < 3; i++) { q[i] /= h[i]; s[i] /= h[i]; qs += q[i] * s[i]; ss += s[i] * s[i]; } const t = Math.max(-qs / ss, 0); let m = 0; for (let i = 0; i < 3; i++) m += (q[i] + s[i] * t) ** 2; const e = Math.min(1, Math.max(0, (m - 0.72) / 0.44)); return 1 - A.w * (1 - e * e * (3 - 2 * e)); }
  let near = 0, far = 1e9; for (let i = 0; i < 3; i++) { const v = Math.abs(s[i]) < 1e-4 ? 1e-4 : s[i], a = (-h[i] - q[i]) / v, b = (h[i] - q[i]) / v; near = Math.max(near, Math.min(a, b)); far = Math.min(far, Math.max(a, b)); }
  const e = Math.min(1, Math.max(0, (far - near) / (6 + 0.02 * near))); return 1 - A.w * e * e * (3 - 2 * e);
}
export const BIG_PARS = /* glsl */`
uniform vec4 uBigAt, uBigWay; uniform float uBigUp;
// how much of the sun (x) and of the sky (y) reaches p past the great thing. (Asked only while there is one: uBigAt.w)
vec2 bigShade(vec3 p, vec3 sunDir) {
  vec3 d = p - uBigAt.xyz, h = vec3(uBigWay.z, abs(uBigUp), uBigWay.w), q = vec3(d.x * uBigWay.x + d.z * uBigWay.y, d.y, d.z * uBigWay.x - d.x * uBigWay.y), s = vec3(sunDir.x * uBigWay.x + sunDir.z * uBigWay.y, sunDir.y, sunDir.z * uBigWay.x - sunDir.x * uBigWay.y);
  float under = length(max(abs(q) - h, 0.0)), sky = 1.0 - 0.55 * exp(-under / (0.55 * min(h.y, h.z) + 4.0)), k;
  if (uBigUp < 0.0) { vec3 a = q / h, b = s / h; a += b * max(-dot(a, b) / dot(b, b), 0.0); k = 1.0 - smoothstep(0.72, 1.16, dot(a, a)); }
  else { s = mix(s, vec3(1e-4), lessThan(abs(s), vec3(1e-4))); vec3 a = (-h - q) / s, b = (h - q) / s, lo = min(a, b), hi = max(a, b); float near = max(max(lo.x, max(lo.y, lo.z)), 0.0), far = min(hi.x, min(hi.y, hi.z)); k = smoothstep(0.0, 6.0 + 0.02 * near, far - near); }
  return mix(vec2(1.0), vec2(1.0 - k, sky), uBigAt.w);
}`;
export const MOMENT_PARS = BIG_PARS + /* glsl */`
uniform vec4 uMoA, uMoB;
uniform vec3 uMoAc, uMoBc;
// what the two lights lay on ground at p that faces n
vec3 momentLand(vec3 p, vec3 n) {
  vec3 e = vec3(0.0);
  if (uMoAc.x > 0.0) { vec3 d = uMoA.xyz - p; float l2 = dot(d, d) + 1.0; e += uMoAc * (max(dot(n, d), 0.0) / (sqrt(l2) * (l2 + uMoA.w))); }
  if (uMoBc.x > 0.0) { vec3 d = uMoB.xyz - p; float l2 = dot(d, d) + 1.0; e += uMoBc * (max(dot(n, d), 0.0) / (sqrt(l2) * (l2 + uMoB.w))); }
  return e;
}`;
// Snow in the sun and out of it (the cold north; src/scenery.js calls it in place of the ground's plain light). Snow lets light in
// and gives it back a little way off: no hard line between lit and dark, a low sun's red held on the tips, and blue wherever only the
// sky reaches (of what goes in, red is lost first). Sums only, on numbers the ground has already worked out.
export const SNOW_LIGHT = /* glsl */`
vec3 snowLight(vec3 alb, float snow, float nl, vec3 sunE, float sun, vec3 amb, float open, float high) {
  float soft = max((nl + 0.20) / 1.20, 0.0), lit = sun * mix(max(nl, 0.0), soft, snow), low = clamp(1.6 - 2.2 * sunE.b / max(sunE.r, 1e-3), 0.0, 1.0);      // (low: how red the sun is)
  vec3 blue = mix(vec3(1.0), vec3(0.80, 0.98, 1.24), snow * clamp(1.1 - 1.6 * lit, 0.0, 1.0) * smoothstep(1.0, 5.0, sunE.r) * (1.0 - 0.65 * low));
  float drift = mix(1.0, min(alb.g * 1.45, 1.0), snow * 0.85);      // (in the full sun the wind's ridges have to show, or a slope is a white sheet)
  return alb * (sunE * (lit * drift * 0.3183 * (1.0 + snow * low * (0.9 + 2.4 * high))) + amb * blue * mix(1.0, 0.80 + 0.20 * open, snow));
}`;
// The sea: a fire's own glitter road, as wide as the waves make it, and a little light back up out of the water.
export const MOMENT_SEA = MOMENT_PARS + /* glsl */`
vec3 momentOne(vec4 a, vec3 c, vec3 p, vec3 n, vec3 v, float var, vec3 water, float stain) {
  vec3 d = a.xyz - p; float l2 = dot(d, d) + 1.0; vec3 l = d / sqrt(l2), h = normalize(l + v);
  float nh = max(dot(n, h), 0.05), c2 = nh * nh, a2 = 2.0 * var + 0.05 * a.w / l2;
  float D = exp(-(1.0 - c2) / (c2 * a2)) / (3.14159 * a2 * c2 * c2), F = 0.02 + 0.98 * pow(1.0 - clamp(dot(v, h), 0.0, 1.0), 5.0);
  return c / (l2 + a.w) * (min(F * D / (4.0 * max(dot(n, v), 0.08)), 12.0) + (water * 0.3 + stain) * max(dot(n, l), 0.0));      // (the last: spray and a thousand little faces, a warm stain under the fire)
}
vec3 momentSea(vec3 p, vec3 n, vec3 v, float var, vec3 water) {
  vec3 e = vec3(0.0);
  if (uMoAc.x > 0.0) e += momentOne(uMoA, uMoAc, p, n, v, var, water, 0.50);
  if (uMoBc.x > 0.0) e += momentOne(uMoB, uMoBc, p, n, v, var, water, 0.07);
  return e;
}`;
// Cloud at p, lit from inside or beside. (Never sharper than the march's own steps, or it would boil.)
export const MOMENT_CLOUD = /* glsl */`
uniform vec4 uMoA, uMoB;
uniform vec3 uMoAc, uMoBc;
uniform vec2 uMoK;
vec3 momentCloud(vec3 p) {
  vec3 e = vec3(0.0);
  if (uMoK.x > 0.0) { vec3 q = p - uMoA.xyz; float r2 = dot(q, q); e += uMoAc * (uMoK.x / (r2 + 420.0) * exp(-r2 * 3.2e-3)); }      // (round 38: it reached eighty metres, and the eye sits twenty behind the flames: the whole picture was brown. Now it is a glow round the aircraft and the cloud keeps its grey)
  if (uMoK.y > 0.0) { vec3 q = p - uMoB.xyz; float r2 = dot(q, q); e += uMoBc * (uMoK.y / (r2 + 2500.0 + uMoB.w) * exp(-r2 * 1.5e-6)); }
  return e;
}`;

// How bright a blast is t seconds in: the flash, then the fireball going out. 0 to about 1.
export const blastAt = t => { if (t < 0 || t > 1.1) return 0; const f = Math.max(0, 1 - t / 0.22); return f * f + 0.34 * Math.exp(-t / 0.4) * Math.min(1, (1.1 - t) * 4); };
const BLAST = 26000, MOTOR = 95, FLARE = 160, STROKE = 4.5;          // strengths, in the sun's own units at a metre (STROKE: on a jet 3 km from it)
const FIRE = [1, 0.56, 0.30];
const _v = new THREE.Vector3(), _b = new THREE.Vector3();

export class Moment {
  constructor() {
    this.blasts = Array.from({ length: 4 }, () => ({ seed: -1, born: -9, k: 0, pos: new THREE.Vector3() })); this.next = 0;
    this.at = new THREE.Vector3(); this.tint = new THREE.Vector3(); this.size = 1; this.most = 0;      // the strongest thing, seen from the jet
    this.sun = new THREE.Vector3(0, 1, 0); this.light = [0, 0, 0]; this.struck = 0;                   // the light the aircraft stand in: the sun's, or a stroke's
    this.look = 0; this.inCloud = 0; this.gun = 0; this.heat = 0;      // (heat: how far the eye is inside a ball of fire)
  }
  // Is `p` light the strongest there is, for someone at `eye`? (`soft`: how big it is, metres squared)
  _try(p, soft, r, g, b, eye) {
    const e = r / (p.distanceToSquared(eye) + soft + 30); if (e <= this.most) return;
    this.most = e; this.at.copy(p); this.tint.set(r, g, b); this.size = soft;
  }

  // Straight through a ball of fire: for the half second the eye is in it the lens is full of its light, orange, in licks that stream outward (Post.sunAt lays it in the
  // place of the sun's glare: one look at the noise more, for that half second). What the ball is made of thins out before the eye, and without this the way through was a dark picture. `heat`, 0 to 1
  _into(C, camera, dt, calm) {
    let to = 0; const e = camera.matrixWorld?.elements; if (!e) return;
    for (const s of this.blasts) {
      const t = (C?.now ?? -99) - s.born; if (t < 0.02 || t > 2.6) continue;
      const r = 34 * s.k * (0.55 + 0.45 * Math.min(1, t / 0.9)), d = camera.position.distanceTo(s.pos), ahead = -((s.pos.x - e[12]) * e[8] + (s.pos.y - e[13]) * e[9] + (s.pos.z - e[14]) * e[10]);
      to = Math.max(to, (1 - THREE.MathUtils.smoothstep(d, 0.75 * r, 1.45 * r)) * (1 - THREE.MathUtils.smoothstep(t, 1.3, 2.6)) * THREE.MathUtils.smoothstep(ahead, 0, 0.6 * r));      // (gone again where its middle is: past that the air is clear, and his cockpit stood in it painted orange)
    }
    to *= calm; this.heat += (to - this.heat) * Math.min(1, dt * (to > this.heat ? 24 : 18)); if (this.heat < 0.004) this.heat = 0;
  }

  // What is burning near the jet, from the fight as it stands (a replay's puppets are the same lists, so it is lit too).
  gather(C, eye) {
    this.most = 0;
    if (!C) return;
    const now = C.now, P = C.parts;
    for (let i = 0; P && i < P.length; i++) {
      const p = P[i]; if (!p.alive) continue;
      if (p.kind === 'glare' && p.s0 > 24) {      // (every blast has one, and nothing else does: its size says how big)
        const S = this.blasts; if (S[0].seed === p.seed || S[1].seed === p.seed || S[2].seed === p.seed || S[3].seed === p.seed) continue;
        const s = S[this.next = (this.next + 1) % 4]; s.seed = p.seed; s.born = now - p.age; s.k = p.s0 / 60; s.pos.copy(p.pos);
      }
    }
    for (const s of this.blasts) {
      const t = now - s.born, k = blastAt(t); if (k <= 0) { if (t < 0) s.born = -9; continue; }
      const I = BLAST * s.k * s.k * k, hot = Math.max(0, 1 - t / 0.3); this._try(s.pos, 260 * s.k * s.k, I, I * (0.42 + 0.3 * hot), I * (0.14 + 0.24 * hot), eye);
    }
    C.heat?.lend(this, eye); C.fireworks?.lend(this, eye); C.fireLight?.lend(this, eye);      // (FIRE, round 17: what stands and burns, after dark)
    for (let i = 0; P && i < P.length; i++) { const p = P[i]; if (p.alive && p.kind === 'flare') { const t = p.age / p.life, k = FLARE * (1 - t * t); this._try(p.pos, 6, k, k * 0.86, k * 0.62, eye); } }
    for (const m of C.missiles ?? []) if (m.alive && m.lit && m.shape !== 'bomb') {
      const t = now - (m.litAt ?? -9), k = MOTOR * (1 + 1.4 * Math.max(0, 1 - t / 0.25)); if (t < 0 || m.pos.distanceToSquared(eye) > 250000) continue;
      this._try(_v.copy(m.pos).addScaledVector(m.dir, -2.6), 1.5, k, k * 0.58, k * 0.28, eye);
    }
  }

  // Once a frame, before the aircraft are drawn. `fire`: the burner's strength (candela, as jet.burn has it).
  // `feel`: the shaking-and-flashes setting, 0 to 1: it calms these as it does the storm's
  update({ jet, world, combat, camera, burnAt, fire, inside, dt, feel = 1, studio }) {
    const pos = jet.group.position, U = MOMENT, calm = 0.4 + 0.6 * feel, burn = jet.burn;
    const sun = world.sunAtCamera; this.struck = 0;
    this.sun.copy(jet.atmo.sunDir); this.light[0] = sun[0]; this.light[1] = sun[1]; this.light[2] = sun[2];
    if (studio) { this.heat = 0; U.uMoAc.value.set(0, 0, 0); U.uMoBc.value.set(0, 0, 0); U.uMoK.value.set(0, 0); this.gun = 0; this.lent = false; return; }
    this.gather(combat, pos);
    this._into(combat, camera, dt, inside ? 0.3 * calm : calm);      // (from the seat a third of it: all of his cockpit is dark, and takes it)
    // the gun: a warm flutter on the nose and the canopy's frame while it fires. Not a strobe: it never goes dark between rounds
    const firing = combat && combat.now < (combat.flashT ?? 0);
    this.gun = firing ? 1 : Math.max(0, this.gun - dt * 9);
    if (this.gun > 0 && combat?.gunAt) {
      // (from the seat: the flash thrown back by the canopy, over the pilot's shoulder of the gun's side. From the muzzle itself, or from
      // over the panel, it fell on the far side of everything the pilot sees, and nothing showed)
      _v.copy(combat.gunAt); if (inside) _v.set(Math.sign(_v.x || 1) * 0.34, jet.eye.y + 0.34, jet.eye.z - 0.42);
      else { _v.y += 0.5; _v.z -= 1.2; }
      const beat = Math.sin((combat.gunN ?? 0) * 2.4), k = this.gun * (inside ? 3.0 * (0.74 + 0.26 * beat) : 9 * (0.8 + 0.2 * beat));
      this._try(_v.applyQuaternion(jet.group.quaternion).add(pos), 0.4, k, k * 0.68, k * 0.36, pos);
    }
    // the aircraft: the point light goes to whichever is the stronger on the jet, the burner at its tail or that
    const own = inside ? 0 : fire / 40;                                         // (the burner's pool is about its own tail, some 6 m from the middle; from the seat nobody sees it)
    if (this.most * calm > own * 0.8 && this.most > 0.004) {
      const m = Math.max(this.tint.x, 1e-3); burn.color.setRGB(1, this.tint.y / m, this.tint.z / m);
      // (a fire metres wide is not a point: near it the strength levels off)
      const d2 = this.at.distanceToSquared(pos); burn.intensity = m * calm * d2 / (d2 + this.size); burn.distance = 0; burn.decay = 2; burn.position.copy(this.at);
      this.lent = true;
    } else if (this.lent) { burn.color.setRGB(FIRE[0], FIRE[1], FIRE[2]); burn.intensity = fire; burn.distance = 13; burn.decay = 1.6; burn.position.copy(burnAt); this.lent = false; }

    // lightning: the stroke's light takes the sun's place on everything the scene lights, for as long as it is the stronger
    const F = world.cloudPass?.u.uFlash?.value;
    let bolt = 0;
    if (F && F.w > 0) {
      _b.set(F.x, F.y, F.z); const d = Math.max(900, _b.distanceTo(pos)), e = STROKE * F.w * Math.min(2.2, (3000 / d) ** 2);
      bolt = STROKE * F.w * 9e6;
      if (e > sun[1] * 0.35 && e > 0.05) { this.struck = Math.min(1, e); this.sun.copy(_b).sub(pos).normalize(); this.light[0] = 0.74 * e; this.light[1] = 0.84 * e; this.light[2] = e; }
    }

    // the sea, the land and the clouds
    const A = U.uMoAc.value, h = Math.max(burnAt.y - Math.max(jet.groundY ?? 0, jet.floorUnder ?? 0), 2), far = Math.min(1, h / 40), dark = jet.dark ?? 1, seen = fire * ((2 + 9 * dark) * (1 - far * far) + 45 * far * far) * (0.15 + 0.85 * dark);        // (forty-five times: the plume is longer than a point, and at the lowest a jet may fly, 40 m, the true light was not to be seen; by day the sun drowns it. Standing on the runway a few times the truth is plenty)
    // (from 300 m up at night, 100 at noon, it is a stain nobody sees, and the shaders skip it)
    const low = seen / (h * h) > 0.027 + 0.014 * sun[1], deep = --this.look < 0 ? (this.look = 9, this.inCloud = this._cloudy(world, burnAt, 70)) : this.inCloud;
    U.uMoA.value.set(burnAt.x, burnAt.y, burnAt.z, 9);
    const on = fire > 0.5 && (low || deep > 0); A.set(on ? seen * FIRE[0] : 0, on ? seen * FIRE[1] * 0.8 : 0, on ? seen * FIRE[2] * 0.7 : 0);
    const B = U.uMoBc.value, at = this.at, near = this.most > 0 && this.tint.x > 50;      // (the gun's flutter is too small to show out there)
    const wide = near ? this.tint.x * calm / (at.distanceToSquared(camera.position) + 400) : 0;
    // (FIRE, round 17: a fire that stands and burns after dark lays its road on the sea as far off as three kilometres, whatever else flares up beside the jet)
    const burns = combat?.fireLight, road = burns?.dark && burns.lentR > 60 ? 12 * burns.lentR / (burns.lent.distanceToSquared(camera.position) + 400) : 0;
    if (road > 0.002 && road > wide && road > bolt * 1e-7) { const r = burns.lentR, p = burns.lent; U.uMoB.value.set(p.x, p.y + 5, p.z, burns.lentSoft); B.set(r, r * 0.45, r * 0.13);
      // (and on the bottom of a cloud that hangs over it: asked for twice a second, for the clouds pay for it at every step)
      if ((this.roof = (this.roof ?? 0) - 1) < 0) { this.roof = 30; this.over = dark > 0.3 && r > 1000 ? this._cloudy(world, _v.set(p.x, p.y + 520, p.z), 330) : 0; }
      U.uMoK.value.y = this.over > 0 ? 0.55 : 0; }
    else if (bolt * 1e-7 > wide) { U.uMoB.value.set(F.x, F.y, F.z, 4e4); B.set(0.74, 0.84, 1).multiplyScalar(bolt * (F.w > 0 ? 0.32 : 0)); U.uMoK.value.y = 0; }      // (the clouds have the stroke already: uFlash)
    else if (wide > 0.002) {
      U.uMoB.value.set(at.x, at.y, at.z, this.size); B.copy(this.tint).multiplyScalar(calm * (0.22 + 0.78 * dark));          // (FOES, round 21: by day the sea is bright itself: a white road under every blast at noon was not to be believed)
      if (this.lastAt !== this.size + at.x) { this.lastAt = this.size + at.x; this.blastIn = this._cloudy(world, at, 260); }
      U.uMoK.value.y = this.blastIn > 0 ? 0.3 : 0;
    } else { B.set(0, 0, 0); U.uMoK.value.y = 0; }
    U.uMoK.value.x = on && deep > 0 ? 0.045 : 0;      // (round 37: a fifth of what it was, and nearer about him: a storm's whole cloud was brown)
  }
  // Is there cloud at p, or `r` metres to any side of it?
  _cloudy(world, p, r) {
    const q = (x, y, z) => world.cloudAt?.(p.x + x, p.y + y, p.z + z) ?? 0;
    return Math.max(q(0, 0, 0), q(r, 0, 0), q(-r, 0, 0), q(0, r, 0), q(0, -r, 0), q(0, 0, r), q(0, 0, -r));
  }
}
