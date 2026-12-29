// Two special weapons of round 10 and how they work (their numbers: SPECIALS in weapon-data.js). combat.js calls in
// here; C is the fight (Combat).
//   Millstone   a glide bomb. A circle on the ground ahead shows where it can come down; it goes for the ground or sea
//               target nearest the circle's middle, or for the middle if there is none. No lock, and nobody is warned.
//   Noonfire    a beam. A press lights it for a few seconds; it bends to the one target nearest the nose, and a second
//               held on that one burns through. It is light: flares and jamming mean nothing to it, cloud and land stop it.
//               Then it must cool, for as long as it was lit.
import * as THREE from 'three';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const rnd = (k = 1) => (Math.random() * 2 - 1) * k;
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();

// ---------------------------------------------------------------- the glide bomb
// Where the circle is now (C.drop: x, z its middle, y the ground there, target who it would go for), while Millstone is
// the weapon in hand. From higher up it glides further.
export function dropStep(C) {
  const W = C.special, D = C.drop;
  D.on = C.weapon === 'special' && W.lock === 'ground' && !C.player.dead;
  if (!D.on) { D.target = null; return; }
  const P = C.player, h = Math.hypot(P.fwd.x, P.fwd.z);
  if (h > 0.05) { D.dx = P.fwd.x / h; D.dz = P.fwd.z / h; }          // (nose straight up or down: the way it pointed last)
  const reach = clamp(W.near + P.pos.y * W.glide, W.near, W.range);
  // (round 13: the circle comes back along the line to whatever lies nearer. It used to stand at the far end, so a target had to be bombed in the four
  // seconds it took to fly past there, one to a pass. What a bomb is already on its way to is left to it, if that is enough.)
  let best = null, least = 1e9, far = reach;
  for (let i = 0, E = C.enemies; i < E.length; i++) {
    const e = E[i];
    if (!bombable(C, e)) continue;
    const dx = e.pos.x - P.pos.x, dz = e.pos.z - P.pos.z, along = dx * D.dx + dz * D.dz, aside = Math.abs(dx * D.dz - dz * D.dx);
    if (along < W.near * 0.6 || along > reach + W.circle || aside > W.circle) continue;
    let taken = false; for (let k = 0, M = C.missiles; k < M.length; k++) if (M[k].alive && M[k].bomb && M[k].target === e && W.damage * (e.fort ? 0.7 : 1) >= e.hp) { taken = true; break; }
    const sum = aside + 0.15 * along + (e === D.target ? -90 : 0);          // (nearest the nose, and the nearer of two; the one it has already, unless another is clearly better)
    if (!taken && sum < least) { least = sum; best = e; far = Math.min(reach, along); }
  }
  D.target = best;
  D.x = P.pos.x + D.dx * far; D.z = P.pos.z + D.dz * far; D.y = Math.max(0, C.ground?.(D.x, D.z) ?? 0);
}
// A ship, a ground target, or a part of a great ship that floats (the cruiser, a submarine while it is up); not what flies.
const bombable = (C, e) => e.alive && e.ship && (!e.fort || (e.own !== C.fortress && e.pos.y < 200));
// Let one go.
export function bombAway(C, W) {
  const P = C.player, D = C.drop;
  const m = C._offRail(C._launch(C._rail(3.4, -0.9, 0.6, W.id, W.reload), P.fwd, Math.max(P.speed * 0.95, 150), null, true), 0.5);
  if (!m) return null;
  m.bomb = W; m.max = W.speed; m.life = W.life; m.dmg = W.damage; m.shape = W.shape; m.target = D.target;
  m.aimAt.set(D.x, D.y, D.z);
  return m;
}
// One step of its fall: out along the glide, then steeper and steeper on to what it is after.
export function bombFlies(C, m, dt) {
  const W = m.bomb, T = m.target;
  m.age += dt; m.life -= dt;
  if (T) { if (T.alive) m.aimAt.copy(T.pos); else m.target = null; }          // (gone before it got there: it comes down where that was)
  _a.subVectors(m.aimAt, m.pos);
  const flat = Math.hypot(_a.x, _a.z), d = _a.length();
  _b.copy(_a); _b.y += Math.max(0, flat - 250) * 0.26; _b.normalize();
  C._steer(m.dir, _b, W.turn * dt);
  m.speed += (m.max - m.speed) * (1 - Math.exp(-dt * 0.9));
  m.pos.addScaledVector(m.dir, m.speed * dt);
  const land = Math.max(0, C.ground ? C.ground(m.pos.x, m.pos.z, m.pos.y) : 0);
  const there = T && T.alive && (T.site ? d < W.fuse : C._hullDist2(T, m.pos) < W.fuse * W.fuse);
  if (!there && d > 20 && m.pos.y > land + 2 && m.life > 0) { C.ribbons.feed(m.ribbon, m.pos, C.now, 0.06); return; }
  m.pos.y = Math.max(m.pos.y, land + 2);
  C._end(m);
  if (W.lands) { W.lands(C, m, T, land); return; }          // (a bomb of an aircraft's own: src/traits/)
  C.groundBlast(m.pos, 2.4, land <= 0);
  C.scars?.add(m.pos, land, land > 0 ? 25 : 34, land > 0 ? 0.35 : 0, land > 0 ? 60 : 16);          // (a crater that smokes for a while; at sea a ring of foam)
  C.emit('bomb', m.pos, T ?? null);
  // what it was meant for takes it all; what stands or sails near it takes a share, less the further off it is
  let hit = 0;
  for (const e of C.enemies) {
    if (!bombable(C, e)) continue;
    const far = Math.sqrt(e.site ? e.pos.distanceToSquared(m.pos) : C._hullDist2(e, m.pos));
    if (e === T && far < W.fuse * 2) { C._hitEnemy(e, W.damage * (e.fort ? 0.7 : 1), 'missile'); hit++; }          // (a great ship's parts are armoured for a long fight: seven tenths, and a third of the splash)
    else if (far < W.splash) { C._hitEnemy(e, W.splashHit * (e.fort ? 0.3 : 1) * (1 - 0.6 * far / W.splash), 'missile'); hit++; }
  }
  if (!hit) { C.toast('Miss', 'info'); C.emit('miss'); }
}

// ---------------------------------------------------------------- the beam
// C.beam: left (seconds it will still burn), on (who it is on), held (how long it has been), heat (0 to 1), from, to.
export const newBeam = () => ({ left: 0, on: null, held: 0, heat: 0, tick: 0, through: false, from: new THREE.Vector3(), to: new THREE.Vector3() });
export function beamFires(C, W) {
  const B = C.beam;
  B.left = W.burn; B.on = null; B.held = 0; B.tick = 0; B.through = false;
  C.emit('beam', true);
}
// Who it would go for: the one nearest the nose, in reach and in plain sight (the one it is on already, for longer).
function beamPick(C, W) {
  const P = C.player, B = C.beam;
  let best = null, bs = 1e9;
  for (const e of C.enemies) {
    if (!e.alive) continue;
    _a.subVectors(e.pos, P.pos);
    const d = _a.length();
    if (d > W.range) continue;
    const off = Math.acos(clamp(_a.dot(P.fwd) / Math.max(d, 1), -1, 1)), mine = e === B.on;
    if (off > (mine ? W.keep : W.cone)) continue;
    const s = off - (mine ? 0.2 : 0) - (e === C.target ? 0.03 : 0);
    if (s < bs) { bs = s; best = e; }
  }
  if (best && (B.seeT = (B.seeT ?? 0) - 1) <= 0) { B.seeT = 12; B.hid = C.hidden(P.pos, C._top(best)); }          // (looked for five times a second)
  return best && !B.hid ? best : null;
}
export function beamStep(C, dt) {
  const B = C.beam, P = C.player, W = C.special, ours = W.lock === 'beam';
  // (with it in hand and cold, the one it would go for is kept up to date for the display)
  if (B.left <= 0) {
    if (B.heat > 0) B.heat = Math.max(0, B.heat - dt / (C._beamRest ?? 8));
    B.near = ours && C.weapon === 'special' && !P.dead ? beamPick(C, W) : null;
    return;
  }
  if (P.dead || !ours) { out(C, B); return; }
  B.left -= dt; B.heat = Math.min(1, B.heat + dt / W.burn);
  B.from.set(0, -1.1, -5).applyQuaternion(C.flight.quat).add(P.pos);
  const e = B.near = beamPick(C, W);
  if (e !== B.on) { B.on = e; B.held = 0; B.through = false; }
  if (!e) {
    B.to.copy(P.pos).addScaledVector(P.fwd, W.range);
    const G = C.ground;          // (it stops at the land and the sea)
    for (let i = 1; i <= 26; i++) { _a.copy(P.pos).addScaledVector(P.fwd, W.range * i / 26); if (_a.y < Math.max(0, G ? G(_a.x, _a.z, _a.y) : 0)) { B.to.copy(_a); break; } }
  } else {
    B.to.copy(e.pos); B.held += dt; e.hitT = Math.max(e.hitT, C.now + (B.held > W.through * 0.6 ? 0.05 : 0));
    if ((B.tick -= dt) <= 0) {
      B.tick = 0.1;
      C._spawn('spark', B.to, e.vel.x + rnd(50), e.vel.y + rnd(40) + 15, e.vel.z + rnd(50), 0.3, 3, 0.8);
      C._spawn('puff', B.to, e.vel.x * 0.6, e.vel.y * 0.6 + 8, e.vel.z * 0.6, 0.8, 2, 11);
      if (B.through && (e.hp -= W.after * 0.1 * C._side(e, _b.subVectors(B.to, B.from).normalize())) <= 0) C._kill(e, 'beam');
    }
    if (!B.through && B.held >= W.through) {
      B.through = true;
      C._spawn('flash', B.to, e.vel.x, e.vel.y, e.vel.z, 0.12, 10, 26);
      C.emit('beam:through', e);
      C._hitEnemy(e, W.damage * C._side(e, _b.subVectors(B.to, B.from).normalize()), 'beam');
    }
    if (!e.alive) { out(C, B); return; }          // (done: it goes out, and has so much less to cool)
  }
  if (B.left <= 0) out(C, B);
}
// Out: it cools for as long as it was hot, and cannot be lit until it is cold.
function out(C, B) {
  const W = C.special.lock === 'beam' ? C.special : null, rest = (W?.reload ?? 8) * C.up.reload;
  B.left = 0; B.on = null; B.near = null; C._beamRest = rest;
  C.sp.ready = C.now + rest * B.heat;
  C.emit('beam', false);
  if (W && C.rounds[W.id] <= 0 && C.weapon === 'special') { C.setWeapon('standard'); C.toast(`${W.name} empty`, 'info'); C.emit('empty', W.id); }
}

// How it is drawn: one strip turned to face the eye, a white-hot core in a wide warm glow, brighter as it bites. One draw
// call, and only while it burns.
export class BeamMesh {
  constructor() {
    this.arr = new Float32Array(12);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.arr, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([-1, 0, 1, 0, -1, 1, 1, 1]), 2));
    g.setIndex([0, 1, 2, 2, 1, 3]);
    this.look = { value: new THREE.Vector4(0, 0, 0, 1) };          // time, strength, bite (0 to 1), length in metres
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: { uLook: this.look },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec2 vUv; uniform vec4 uLook; void main() {
        float x = abs(vUv.x), along = vUv.y * uLook.w;
        float ripple = 0.82 + 0.18 * sin(along * 0.09 - uLook.x * 70.0) * sin(along * 0.023 + uLook.x * 31.0);
        float core = smoothstep(0.2 + 0.08 * uLook.z, 0.0, x), glow = pow(max(0.0, 1.0 - x), 3.2);
        vec3 c = vec3(26.0, 22.0, 15.0) * core * (0.6 + 0.6 * uLook.z) + mix(vec3(5.0, 1.9, 0.35), vec3(8.0, 4.4, 1.2), uLook.z) * glow * ripple;
        // (it covers a little of what is behind it as well as shining: light alone is lost against a bright sky)
        float k = uLook.y * smoothstep(0.0, 0.004, vUv.y); gl_FragColor = vec4(c * k, clamp(core + glow * (0.55 + 0.25 * uLook.z), 0.0, 1.0) * k); }`,
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; this.mesh.visible = false;
  }
  draw(B, W, eye, now, warm) {
    const on = B.left > 0;
    this.mesh.visible = on || warm;
    if (!on) { if (warm) this.look.value.y = 0; return; }
    const a = this.arr, bite = B.on ? clamp(B.held / W.through, 0, 1) : 0, flick = 0.92 + 0.08 * Math.sin(now * 61);
    _a.subVectors(B.to, B.from); const len = _a.length(); _a.multiplyScalar(1 / Math.max(len, 1));
    for (let i = 0; i < 2; i++) {
      const p = i ? B.to : B.from;
      _b.subVectors(eye, p); const far = _b.length();
      _c.crossVectors(_a, _b).normalize().multiplyScalar(Math.max(0.9 + 0.5 * bite, far * 0.0042) * flick);
      a[i * 6] = p.x - _c.x; a[i * 6 + 1] = p.y - _c.y; a[i * 6 + 2] = p.z - _c.z; a[i * 6 + 3] = p.x + _c.x; a[i * 6 + 4] = p.y + _c.y; a[i * 6 + 5] = p.z + _c.z;
    }
    this.mesh.geometry.attributes.position.needsUpdate = true;
    this.look.value.set(now % 100, Math.min(1, B.left * 6), bite, len);
  }
}
