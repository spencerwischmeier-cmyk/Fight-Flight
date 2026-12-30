// The Morrow at sea: our own aircraft carrier (its shape: src/carrier-shape.js). It sails straight ahead, its deck is a
// place to start from and come home to, it is solid, and nothing can hurt it. `game.carrier`:
//   place({ x, z, heading (radians), speed (m/s) })   put it there (and build it, if ahead() has not);  remove()
//   on, pos (at the waterline), heading, vel, deck (its measures), deckAt(x, z) -> how high its deck is there, or null
//   toWorld([x, y, z], out), toShip(pos, out), wire(k, out), hold(k, pos): wire k (0 to 3) is out to there; hold(-1): let go
//   shield: 0 to 1 to say how far the blast shield is up, null (as it is) to have it come up behind a jet on the catapult
//   glide: the slope its lamps show the way down, radians
// It is one hull near and one far, the squadron on its deck, a few moving pieces, two escorts and one mesh of wake: seven
// draw calls near by, four from far off, none while it is not there. docs/MODELS-ENEMY.md has the rest.
import * as THREE from 'three';
import { game } from './game.js';
import { buildWake, wakeMaterial, force, foamLight, ROUND_RUN } from './carrier-wake.js';
import { fortressMaterial, PART_SLOTS } from './fortress-look.js';
import { hurtRoom } from './ships.js';
import { friendSteps, shade, CASTS } from './carrier-escort.js';
import { DeckClose } from './carrier-deck.js';
import { DECK, DISHES, LAMPS, MAST_DOWN, PARKED, deckAt, runX, solid, carrierSteps, buildCarrierHull, buildCarrierPiece } from './carrier-shape.js';

const DEG = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), wrapPi = a => Math.atan2(Math.sin(a), Math.cos(a));
const NEAR = 2400, SMALL = 900, SEEN = 26000, REACH = 175;          // nearer than this to the camera: the full hull and its squadron; wires and shield; past this it is not drawn (m)
export const ESCORTS = [[-1750, -900, 1.5], [1500, 1350, 1.5]];          // [starboard, astern, how much bigger than modelled]: they keep station on it
const LONG_ESCORT = 66, PLUMES = 9, TOP = [31.6, 46, 34.7];
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _l = new THREE.Vector3(), _c = new THREE.Vector3(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _m = new THREE.Matrix4(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _q = new THREE.Quaternion();

export class Carrier {
  constructor(combat, far, many) {
    game.carrier = this; this.name = DECK.name; this.far = far; this.run = 0; this.C = combat; this.on = false; this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.heading = 0; this.speed = 0; this.deck = DECK; this.glide = 3.5 * DEG; this.shield = null;
    this.body = new THREE.Matrix4(); this.inv = new THREE.Matrix4(); this.quat = new THREE.Quaternion(); this.last = new THREE.Vector3(0, 1e6, 0); this.age = 0; this.up = 0; this.steam = -99; this.shot = 0; this.held = -1; this.hook = new THREE.Vector3(); this.hurtT = -9; this.easy = 0; this.thenT = 0;
    this.life = { value: new Float32Array(PART_SLOTS).fill(1) }; this.lights = { value: 1 };
    this.mat = fortressMaterial(far, this.life, this.lights, 2);          // (2: a deck to land on)
    const speck = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['color', 3], ['aTag', 2]]) speck.setAttribute(k, new THREE.BufferAttribute(new Float32Array(3 * n), n));
    const one = () => { const m = new THREE.Mesh(speck, this.mat); m.visible = false; m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; return m; };
    this.hull = one(); this.simple = one();
    this.squad = many(speck, PARKED.length); this.dish = many(speck, 1); this.panel = many(speck, 3); this.rope = many(speck, 8); this.guard = many(speck, ESCORTS.length);
    this.guards = []; this.escorts = ESCORTS; this.pieces = [this.squad, this.dish, this.panel, this.rope, this.guard];
    // (every piece is laid out in the ship's own space and carried by its mesh: what does not move on it is laid out once)
    for (const m of this.pieces) { m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; }
    this.wake = this._wake(combat.fleet?.wake?.material);
    this.all = [this.hull, this.simple, ...this.pieces, ...(this.wake ? [this.wake] : [])]; this.built = false; this.close = new DeckClose(this, far); this.all.push(...this.close.meshes);          // (deck: what one sees standing on it, src/carrier-deck.js)
  }
  get meshes() { return this.all; }
  // Three wakes, its own and its escorts', in one mesh laid out in the ship's own space (src/carrier-wake.js)
  _wake() {
    const w = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)), wakeMaterial(this.far));
    w.name = 'carrier wake'; w.visible = false; w.frustumCulled = false; w.renderOrder = 3; w.matrixAutoUpdate = w.matrixWorldAutoUpdate = false; return w;
  }
  // Building it, a step at a time: `const job = game.carrier.ahead()`, then job.next() now and then, before it is wanted
  *ahead() {
    if (this.built) { yield* this.close.steps(); yield* this._finer(); return; }
    const hull = yield* carrierSteps(); yield; const far = buildCarrierHull(true);
    const pieces = ['dish', 'shield', 'wire'].map(buildCarrierPiece); yield;
    const squad = this._squadron(); yield; const guard = yield* friendSteps(); yield; yield* shade(guard); this.wake.geometry = buildWake([[0, -141, 19.2, 291, 1750], ...ESCORTS.map(([x, z, k]) => [x, z - LONG_ESCORT * k * 0.94, 6 * k, LONG_ESCORT * k * 1.9, 620])]);
    if (this.built) return;          // (somebody could not wait, and built it at once)
    this.hull.geometry = hull; this.simple.geometry = far; [this.dish.geometry, this.panel.geometry, this.rope.geometry] = pieces; if (squad) this.squad.geometry = squad; this.guard.geometry = this.guards[0] = guard; if (this.C?.fleet) { hurtRoom(this.guard); this.guard.material = this.C.fleet.skin(0, CASTS); } this.built = true; yield* this.close.steps(); yield* this._finer();
  }
  // her escorts as they are seen from under 1,400 m (src/carrier-escort.js): made last, and only where the deck is made finely too
  *_finer() {
    if (!this.built || this.guards[1] || this.close.plain || !this.C?.fleet) return; const g = yield* friendSteps(true); yield; yield* shade(g); if (this.guards[1]) return;
    g.setAttribute('aHurt', this.guard.geometry.attributes.aHurt); g.boundingSphere ?? g.computeBoundingSphere(); this.guards[1] = g;
  }
  build() { if (!this.built) for (const _ of this.ahead()) if (this.built) break; }          // (what is only seen from close by goes on being made while it is sailed: src/carrier-deck.js)
  // A parked aircraft: the friends' far-off shape, with legs under it and its shadow on the deck
  _squadron() {
    const F = this.C._friendKind?.('sf26'), g = F?.mesh?.geometry; if (!g) return null;
    const P = g.attributes.position, N = g.attributes.normal, K = g.attributes.color, box = [], n0 = P.count; g.computeBoundingBox(); const low = g.boundingBox.min.y, lift = Math.max(1.75, 0.55 - low);
    const quad = (a, b, c, d, col, nx, ny, nz) => { for (const v of [a, b, c, a, c, d]) box.push([v, col, nx, ny, nz]); };
    const L = F.anchors?.length ?? 18, soft = [0.03, 0.032, 0.036];
    for (const [x0, x1, z0, z1] of [[-0.9, 0.9, -L * 0.42, L * 0.44], [-4.6, 4.6, 0.2, L * 0.2]]) quad([x0, 0.1, z1], [x1, 0.1, z1], [x1, 0.1, z0], [x0, 0.1, z0], soft, 0, 1, 0);
    for (const [x, z] of [[0, -L * 0.24], [1.5, L * 0.1], [-1.5, L * 0.1]]) { const w = 0.17, h = lift + 0.1, q = 0.34; quad([x - w, h, z - q], [x - w, 0.1, z - q], [x - w, 0.1, z + q], [x - w, h, z + q], [0.2, 0.2, 0.2], -1, 0, 0); quad([x + w, h, z + q], [x + w, 0.1, z + q], [x + w, 0.1, z - q], [x + w, h, z - q], [0.2, 0.2, 0.2], 1, 0, 0); quad([x - w, h, z + q], [x - w, 0.1, z + q], [x + w, 0.1, z + q], [x + w, h, z + q], [0.2, 0.2, 0.2], 0, 0, 1); }
    const n = n0 + box.length, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
    for (let i = 0; i < n0; i++) for (let k = 0; k < 3; k++) { pos[i * 3 + k] = P.array[i * 3 + k] + (k === 1 ? lift : 0); nor[i * 3 + k] = N.getComponent(i, k); col[i * 3 + k] = K.getComponent(i, k); }
    box.forEach(([v, c, nx, ny, nz], i) => { pos.set(v, (n0 + i) * 3); col.set(c, (n0 + i) * 3); nor.set([nx, ny, nz], (n0 + i) * 3); });
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); G.setAttribute('color', new THREE.BufferAttribute(col, 3)); return G;
  }

  place(o = {}) {
    this.build();
    this.pos.set(o.x ?? 0, 0, o.z ?? 0); this.heading = wrapPi(o.heading ?? 0); this.speed = o.speed ?? 0; this.alone = !!o.alone; MAST_DOWN.value = 0; this.on = true; this.age = 0; this.up = 0; this.steam = -99; this.shield = null; this.easy = 4; this.last.set(0, 1e6, 0); this.hold(-1);
    this._place(); return this;
  }
  remove() { this.on = false; this.hide(); }
  // A sortie starts or ends: it goes, unless it was put there for this very sortie a moment ago
  clear() { if (this.on && this.age > 0.05) this.remove(); }
  hide() { for (const m of this.all) { m.visible = false; if (m.isInstancedMesh) m.count = 0; } }
  shift(v) { if (!this.on) return; this.pos.add(v); this._place(); }
  _place() {
    this.quat.setFromEuler(_e.set(0, this.heading, 0)); this.body.compose(this.pos, this.quat, _s.set(1, 1, 1)); this.inv.copy(this.body).invert();
    this.vel.set(-Math.sin(this.heading) * this.speed, 0, -Math.cos(this.heading) * this.speed);
  }
  toWorld(p, out) { return out.set(p.x ?? p[0], p.y ?? p[1], p.z ?? p[2]).applyMatrix4(this.body); }
  toShip(p, out) { return out.copy(p).applyMatrix4(this.inv); }
  deckAt(x, z) { if (!this.on) return null; const dx = x - this.pos.x, dz = z - this.pos.z; if (dx * dx + dz * dz > 25600) return null; const c = Math.cos(this.heading), s = Math.sin(this.heading); return deckAt(dx * c - dz * s, dx * s + dz * c); }
  // where wire k crosses the middle of the run, in the world
  wire(k, out) { const z = DECK.wires[k]; return this.toWorld([runX(z), DECK.y + 0.15, z], out); }
  hold(k, at) { this.held = k; if (k >= 0 && at) this.toShip(at, this.hook); }

  update(dt) {
    if (!this.on) return;
    this.age += dt; this.easy = Math.max(0, this.easy - dt);
    this.pos.addScaledVector(this.vel, dt); this.run = (this.run + this.speed * dt) % ROUND_RUN; this._place();
    this._touch(); this._shells();
    if ((this.hazeT = (this.hazeT ?? 0) - dt) <= 0) { this.hazeT = 0.3; if (this.C.player.pos.distanceToSquared(this.pos) < 6e7) { this.toWorld(TOP, _c); this.C._spawn('smoke', _c, this.vel.x * 0.4 + 2, 5, this.vel.z * 0.4 + 1, 3.2, 3, 17); } }          // (heat and a little smoke from its funnel)
  }
  // A jet into it is the end of the jet, a brush with it is a scrape; while a film or a landing flies the jet, neither
  _touch() {
    const C = this.C, P = C.player; this.toShip(P.pos, _b);
    if (game.takeoff?.on || game.landing?.on) { this.easy = 3; this.last.copy(_b); return; }
    const was = this.last, n = Math.min(6, Math.ceil(was.distanceTo(_b) / 2)); let what = 0;
    if (!P.dead && !(P.invuln > 0) && !this.easy && was.lengthSq() < (REACH + 60) ** 2) {
      if (_b.lengthSq() < REACH ** 2) for (let i = 1; i <= n && what < 2; i++) { _l.lerpVectors(was, _b, i / n); if (solid(_l.x, _l.y, _l.z, 0.3)) what = 2; else if (solid(_l.x, _l.y, _l.z, 1.8)) what = 1; }
    }
    if (!what && !P.dead && !(P.invuln > 0) && P.pos.y < 75 && !this.alone) for (const [x, z, k] of ESCORTS) if (Math.abs(_b.x - x) < 7 * k && Math.abs(_b.z - z) < LONG_ESCORT * k && _b.y < (_b.z - z < -30 * k || _b.z - z > 40 * k ? 9 : 21) * k) what = 2;
    was.copy(_b);
    if (what === 2) { C.emit('crash', Math.round(P.speed), 'ship'); C._hurt(100, 'crash'); }
    else if (what === 1 && C.now >= this.hurtT) { this.hurtT = C.now + 0.9; C.emit('crash', Math.round(P.speed), 'ship'); C._strike(P.pos, 2, P.vel); C._hurt(18 * (C.up?.hit ?? 1), 'crash'); }
  }
  // Missiles burst on its side and rounds spark on it; it does not mind
  _shells() { const M = this.C.missiles; if (M) for (const m of M) if (m.alive && m.pos.y < 70 && m.pos.distanceToSquared(this.pos) < REACH ** 2 && solid(...this.toShip(m.pos, _c), 0)) { this.C.explode(m.pos, 0.55); this.C._end(m); } }
  stops(t) {
    if (!this.on || t.pos.distanceToSquared(this.pos) > REACH ** 2) return false;
    this.toShip(t.prev, _a); this.toShip(t.pos, _b); const n = Math.max(1, Math.ceil(_a.distanceTo(_b) / 3));
    for (let i = 1; i <= n; i++) { _l.lerpVectors(_a, _b, i / n); if (solid(_l.x, _l.y, _l.z, 0)) { this.C._strike(_l.applyMatrix4(this.body), t.fat || 1, this.vel); return true; } }
    return false;
  }

  _put(mesh, at, yaw, pitch, k = 1, long = k) {
    const i = mesh.count++, c = mesh.instanceColor.array; c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = 1;
    mesh.setMatrixAt(i, _m.compose(at, _q.setFromEuler(_e.set(pitch, yaw, 0)), _s.set(k, k, long)));
  }
  _lay(mesh, how) { mesh.count = 0; how(); mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true; }
  _panels() { for (let k = -1; k < 2; k++) this._put(this.panel, _p.set(DECK.cat.x + k * 3.62, DECK.y - 0.1, DECK.shieldZ), 0, (90 - 38 * this.up) * DEG); }
  _ropes() {
    const cos = Math.cos(DECK.angle), sin = Math.sin(DECK.angle), half = DECK.half + 3;
    for (let i = 0; i < 4; i++) {
      const z = DECK.wires[i], x = runX(z), out = this.held === i, mx = out ? this.hook.x : x, mz = out ? this.hook.z : z, my = DECK.y + (out ? clamp(this.hook.y - DECK.y, 0.12, 1.2) : 0.14);
      for (const s of [1, -1]) { _p.set(x + s * half * cos, DECK.y + 0.1, z - s * half * sin); const dx = mx - _p.x, dy = my - _p.y, dz = mz - _p.z; this._put(this.rope, _p, Math.atan2(-dx, -dz), Math.atan2(dy, Math.hypot(dx, dz)), 1, Math.hypot(dx, dy, dz)); }
    }
  }
  // (warm: the first frames of the game, when shaders are built: the wake has one of its own)
  draw(camera, now = 0, warm = false) {
    if (warm && !this.on) { this.wake.visible = true; this.wake.matrixWorld.makeScale(0, 0, 0); this.warmed = true; return; } if (this.warmed) { this.warmed = false; if (!this.on) this.wake.visible = false; }
    const d = this.on ? camera.position.distanceTo(this.pos) : 1e9;
    if (d > SEEN) { if (this.hull.visible || this.simple.visible) this.hide(); return; }
    const near = d < NEAR, small = d < SMALL, dt = clamp(now - this.thenT, 0, 0.1); this.thenT = now;
    this.lights.value = (this.C.lights ?? true) ? 1 : 0.2;
    this.hull.visible = near; this.simple.visible = !near; (near ? this.hull : this.simple).matrixWorld.copy(this.body);
    if (!this.guard.count) {
      this._lay(this.guard, () => { for (const [x, z, k] of ESCORTS) this._put(this.guard, _p.set(x, 0, z), 0, 0, k); const c = this.guard.instanceColor.array; for (let i = 0; i < ESCORTS.length; i++) { c[i * 3] = 0.98 - 0.05 * i; c[i * 3 + 1] = 1 - 0.05 * i; c[i * 3 + 2] = 1.03 - 0.05 * i; } });
      this._lay(this.squad, () => { for (const [x, z, turn, dy] of PARKED) this._put(this.squad, _p.set(x, DECK.y + dy, z), -turn * DEG, 0); const c = this.squad.instanceColor.array; for (let i = 0; i < PARKED.length; i++) { const k = 0.86 + 0.12 * Math.sin(i * 5); c[i * 3] = 0.48 * k; c[i * 3 + 1] = 0.405 * k; c[i * 3 + 2] = 0.33 * k; } });          // (the friends' blue, dulled to the very grey of those in src/carrier-deck-shape.js, or they all darken at once on the way in: no two quite alike)
      this._lay(this.panel, () => this._panels()); this._lay(this.rope, () => this._ropes()); this.wasHeld = -1;
    }
    this.dish.count = 0; this._put(this.dish, _p.fromArray(DISHES[0]), now * 1.1 % 6.2832, 0); this.dish.instanceMatrix.needsUpdate = true;
    // the shield comes up behind a jet that stands on the catapult, and goes down once it has left; steam where it ran
    this.toShip(this.C.player.pos, _b); const C = DECK.cat, onCat = Math.abs(_b.x - C.x) < 4 && _b.y > DECK.y - 1 && _b.y < DECK.y + 8 && _b.z < C.z + 14;
    if (onCat && _b.z < C.z - 6 && _b.z > C.end.z - 6) { this.steam = now; this.shot = _b.z; }
    const want = this.shield ?? (onCat && _b.z > C.z - 40 ? 1 : 0), was = this.up; this.up += clamp(want - was, -dt * 0.35, dt * 0.55);
    if (this.up !== was) this._lay(this.panel, () => this._panels());
    if (this.held >= 0 || this.wasHeld !== this.held) { this._lay(this.rope, () => this._ropes()); this.wasHeld = this.held; }
    this.wake.material.uniforms.uWay.value[0].set(this.run, this.speed, force(this.speed)); foamLight();
    this.squad.visible = near; this.panel.visible = this.rope.visible = small; this.guard.visible = !this.alone; this.dish.visible = true;          // (alone: in a river, without her escorts, mission 69)
    { const G = this.wake.geometry, own = G.userData.own ??= buildWake([[0, -141, 19.2, 291, 1750]]).index.count; G.setDrawRange(0, this.alone ? own : Infinity); }
    for (const m of this.pieces) if (m.visible) m.matrixWorld.copy(this.body);
    if (this.close.on) {          // (an escort near the eye wears her finer shape: 4,000 triangles for 1,700)
      this.toShip(camera.position, _b); let by = 1e9; for (const [x, z] of ESCORTS) by = Math.min(by, Math.hypot(_b.x - x, _b.y, _b.z - z));
      if (!this.guards[1] && this.close.ready && by < 4000) { this.finer ??= this._finer(); const t0 = performance.now(); while (performance.now() - t0 < 2) if (this.finer.next().done) break; }          // (nobody has made it ahead of time)
      const fine = by < (this.guard.geometry === this.guards[1] ? 1450 : 1350) && this.guards[1] ? 1 : 0; if (this.guard.geometry !== this.guards[fine]) this.guard.geometry = this.guards[fine];
    }
    if (this.wake) { this.wake.visible = this.speed > 1.5; if (this.wake.visible) this.wake.matrixWorld.copy(this.body); }
    // The close deck (src/carrier-deck.js) has a finer one of much of this. What stands on it thins out from 1,090 m to 1,300 and is put away at
    // 1,460: before it is gone the plain tractors and rafts are back in the same places. Her steel and the deck's paint are its own at every distance.
    this.close.draw(camera, now, d); const K = this.close, fine = K.on && d < 1210;
    if (K.on) this.squad.visible = K.parked?.visible && K.ready ? d > 2150 : !fine && d < 5000;          // (the right kinds, folded as they stand, to 2,600 m; then the plain ones as dots on her deck: 7,700 triangles where there is little else)
    if (near && K.on) { if (K.bare) this.hull.geometry = fine ? K.lidded(this.toShip(camera.position, _b)) ?? K.bare : K.decked; }
  }
  // Its lamps, the ball and the catapult's steam, as sprites in the fight's one mesh of them
  glow(S, cam, now) {
    if (!this.on) return; const d = this.pos.distanceTo(cam), lit = this.C.lights ?? true; if (d > 16000) return;
    const lamp = (x, y, z, size, r, g, b) => S.add(this.toWorld([x, y, z], _a), size, r, g, b, 0, 0, 0);
    this.toShip(cam, _b);
    if (d < 6000 && _b.z > DECK.ball.z) {          // the ball: high of the slope it shows high, low of it low and red, between the green lamps
      const B = DECK.ball, near = Math.hypot(_b.x - B.x, _b.y - B.y, _b.z - B.z), z = Math.max(0.42, near * 0.0011), at = DECK.wires[1], up = Math.atan2(_b.y - DECK.y, Math.hypot(_b.x - runX(at), _b.z - at)), k = clamp((up - this.glide) / (0.45 * DEG), -2, 2), low = k < -1.3, gap = Math.max(0.5, near * 0.0009);
      for (const s of [-1, 1]) for (let i = 1; i < 4; i++) lamp(B.x + s * (0.6 + i * gap * 1.1), B.y + 1, B.z + 0.4, z, 0.5, 6.5, 2.2);
      if (!low || now * 3 % 1 < 0.6) lamp(B.x, B.y + 1 + k * gap, B.z + 0.5, z * 1.5, low ? 14 : 13, low ? 1 : 7.4, low ? 0.6 : 1);
    }
    if (lit) {
      const z = Math.max(0.35, d * 0.0009), D = DECK;
      if (d < 7000) { for (let i = 0; i < 9; i++) { const zz = D.run.z0 - 4 - i * 24; lamp(runX(zz), D.y + 0.3, zz, z, 4.6, 4.4, 3.8); } for (let i = 0; i < 4; i++) lamp(D.run.x0 - 0.6, 17.5 - i * 2.7, 150.6, z, 7, 0.8, 0.4); }
      // (the two rows of lamps along the landing run: carrier-deck.js draws them within 1,100 m. Beyond that there were none, and at night and in the storm she was four dots on a black sea to whoever looked for her from two kilometres, round 28)
      const dark = this.close.u.uLights.value; if (d > 1100 && d < 7000 && dark > 0.3) { const k = clamp(2400 / d, 0.4, 1) * (0.75 + 0.25 * dark), y = d * 0.0021; for (let i = 0; i < 10; i++) for (const s of [-1, 1]) { const zz = D.run.z0 - 4 - i * 21.5; lamp(runX(zz) + s * D.half, D.y + 0.3, zz, y, 8.5 * k, 7.8 * k, 6 * k); } }
      const w = z * 1.6; lamp(...LAMPS.right, w, 0.6, 7, 1.6); lamp(...LAMPS.left, w, 8, 0.7, 0.5); lamp(...LAMPS.tail, w, 7, 6.6, 5.6); if (now % 1.6 < 0.8) lamp(...LAMPS.top, w * 1.3, 11, 1, 0.5);
      if (!this.alone) for (const [x, zz, k] of ESCORTS) {          // (her escorts: masthead, stern, red to port and green to starboard; from near by the lamps of her flight deck and over the hangar's doors)
        lamp(x, 33.6 * k, zz - 11.9 * k, w * 1.2, 7, 6.6, 5.6); lamp(x, 9.2 * k, zz + 65.4 * k, w, 6, 5.6, 4.6); if (now % 2.2 < 0.2) lamp(x, 28.4 * k, zz - 11.9 * k, w, 9, 0.8, 0.4); lamp(x + 7.5 * k, 15.8 * k, zz - 18.4 * k, w, 0.5, 6, 1.4); lamp(x - 7.5 * k, 15.8 * k, zz - 18.4 * k, w, 7, 0.6, 0.4);
        const e = Math.hypot(_b.x - x, _b.y, _b.z - zz); if (e < 1500) { const q = Math.max(0.24, e * 0.0007); for (const s of [1, -1]) { lamp(x + s * 3.4 * k, 11.9 * k, zz + 43.6 * k, q, 5, 3.8, 2.2); for (let i = 0; i < 4; i++) lamp(x + s * 6.3 * k, 5.95 * k, zz + (46 + i * 5.6) * k, q * 0.7, 1.2, 2.6, 5.2); } }
      }
    }
    if (lit && d < 5000) {          // lamps under the island's gallery and at the stern, over her name
      const z = Math.max(0.3, d * 0.0007); for (const zz of [6, 24, 42]) lamp(20, 24.6, zz, z, 5, 3.9, 2.4); for (const x of [-10, 10]) lamp(x, 7.2, 151, z, 4.4, 3.2, 1.8);
    }
    // (thin spray and steam: light laid over what is behind them, soft all through, as in src/carrier-deck.js; on "Smoothest", where nobody has worked out how light it is, the old puffs)
    const K = this.close, A = K.u.uAmb.value, e = K.u.uSunE.value, soft = (p, size, a, long) => { S.add(p, size, (A.x * 0.75 + e.x * 0.08) * a, (A.y * 0.75 + e.y * 0.08) * a, (A.z * 0.75 + e.z * 0.08) * a, 0, 0, 0); S.streak?.(this.body.elements[8] * long, 0.1, this.body.elements[10] * long); };
    // spray thrown out from the stem, more when she puts her nose into a swell
    if (d < 2600 && this.speed > 5) {
      const dip = 0.55 + 0.45 * Math.sin(now * 0.62); for (let i = 0; i < 10; i++) {
        const q = (now * 0.62 + i * 0.1) % 1, s = i % 2 ? 1 : -1, w = 0.6 + 0.4 * Math.sin(i * 7.1);
        const at = this.toWorld([s * (1.0 + q * (5 + 3.5 * w)), 0.9 + (4 * q * (1 - q)) * (1.6 + 2.4 * w * dip), -140.5 + q * (19 + 14 * w)], _a), a = Math.sin(q * Math.PI) * (0.10 + 0.22 * dip) * w;
        if (K.on) soft(at, 1.1 + q * 3, a, 1 + 3 * q); else { S.add(at, 0.8 + q * 2.3, 0, 0, 0, a, i, 1, 1.05); S.streak?.(this.body.elements[8] * (1 + 3 * q), 0.1, this.body.elements[10] * (1 + 3 * q)); }
      }
    }
    if (K.on && this.speed > 5 && !this.alone) for (const [x, zz, k] of ESCORTS) if (Math.hypot(_b.x - x, _b.y, _b.z - zz) < 1500) {          // (the escorts are livelier: they put their noses in more often)
      const dip = 0.5 + 0.5 * Math.sin(now * 0.9 + x); for (let i = 0; i < PLUMES; i++) {
        const q = (now * 0.8 + i / PLUMES) % 1, s = i % 2 ? 1 : -1, w = 0.6 + 0.4 * Math.sin(i * 5.3);
        soft(this.toWorld([x + s * (0.8 + q * (4 + 3 * w)), 0.9 + 4 * q * (1 - q) * (1.1 + 2.6 * w * dip), zz + (-61.5 + q * (11 + 8 * w)) * k], _a), 0.9 + q * 2.6, Math.sin(q * Math.PI) * (0.06 + 0.24 * dip) * w, 1 + 3 * q);
      }
    }
    const t = now - this.steam;
    if (t >= 0 && t < 6 && d < 3000) for (let i = 0; i < 16; i++) {
      const u = (i * 0.618) % 1, z = DECK.cat.z + (this.shot - DECK.cat.z) * u, q = (now * 0.55 + i * 0.37) % 1, a = Math.sin(q * Math.PI) * (1 - t / 6) * 0.42;
      const at = this.toWorld([DECK.cat.x + Math.sin(i * 5) * 0.6 * q, DECK.y + 0.4 + q * 3.4, z + q * (3 + this.speed * 0.5)], _a);
      if (K.on && i % 2) soft(at, 1.6 + q * 5, a * 0.55, 2 + 5 * q); else S.add(at, 1 + q * 4.2, 0, 0, 0, a, i, 1, 1.25);
    }
    K.glow(S, cam, now);
  }
}
