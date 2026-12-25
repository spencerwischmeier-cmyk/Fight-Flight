// The Underquay in the fight: a yard hidden in the cliffs of Cleftmoor's gorge, with guns and launchers on the ledges, a
// radar on the rim, a rope bridge to fly under and, at the dead end beside the falls, a ship being built behind steel gates.
//
// The guns, launchers and radar are the arsenal's own ground sites (spawnSites: they shoot, burn and are counted as any
// other site), stood on shelves of their own. The ship is a site too (kind 'dock'), and cannot be hurt while the gates are
// shut. Shapes: src/hideout-shape.js; drawing: src/hideout-look.js; how a mission uses it: docs/MODELS-ENEMY.md.
//
// News it sends: 'hideout' (it is there), 'hideout:gates' (true as they begin to open, false as they shut), 'hideout:down'
// (the ship is gone). Every site lost is the usual 'kill'.
import * as THREE from 'three';
import { game } from './game.js';
import { SITES } from './weapon-data.js';
import { HIDEOUT, MOUTH, LAMPS, TOWER, SHIP, layout, dockSolid, bridgeSolid } from './hideout-shape.js';
import { HideoutMeshes, NEAR, FAR } from './hideout-look.js';

const WORLD = 65536, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), wrapPi = a => Math.atan2(Math.sin(a), Math.cos(a)), DEG = Math.PI / 180, rnd = (k = 1) => (Math.random() * 2 - 1) * k;
const hear = (name, pos, gain = 1, ref = 900) => { try { game.sound?.play?.(name, { pos, gain, ref }); } catch (e) { /* a missing effect is only silence */ } };

// The ship on the stocks: the same fields as a ground site in weapon-data.js
export const DOCK = { ...SITES.radar, id: 'dock', name: 'Ship in dock', many: 'ships in dock', tag: 'SHIP', armour: 260, score: 1200, size: 1.6, radius: 19, aim: 11, burn: 40, blast: 3.4 };
// Its guns: the ground site's own, but the walls leave a jet nowhere to turn, so they shoot wider, softer and not so far. (A jet that
// only follows the gorge at 250 m/s and never dodges comes through all six with about half its armour on Normal: tools/hideouttest.node.mjs.)
export const NEST = { ...SITES.gun, name: 'Gun nest', many: 'gun nests', gunRange: 1500, gunHit: 2, gunSpread: 0.046, flakRange: 2600, flakEvery: 2.6, flakHit: 6, flakNear: 45 };
export const GATES = { swing: 2.6, open: 10, shut: 6, call: 2300, low: 420, after: 3 };          // seconds to swing, to stand open, to stay shut at least; how near (m) and how low the jet is when they open; how many posts must be gone first
const AT = [0, 11, 36];                                      // the ship's middle, in the dock's own frame

export const HIDEOUT_LINES = {
  uqArrive: ['awacs', 'That is no fishing village. Guns on the ledges, both walls. Stay low and keep moving.'],
  uqRim: ['awacs', 'Launchers up on the rim. Climb out of the gorge and they will see you.'],
  uqGates: ['awacs', 'The gates are opening. Shoot through them, now.'],
  uqShut: ['awacs', 'Gates are shut. Come round again: they open for their guns to see out.'],
  uqDown: ['awacs', 'The yard is burning from end to end. That ship will never see the water.'],
  uqEnemy: ['enemy', 'Shut the gates! Shut the gates!'],
};

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();

export class Hideout {
  constructor(combat, far) {
    this.C = combat; this.look = new HideoutMeshes(far);
    this.on = false; this.posts = []; this.ship = null; this.gate = 0; this.going = false; this.t = 0; this.hold = 'auto'; this.torn = false; this.sweep = 0; this.said = 0; this.lamps = [0, 1, 2, 3].map(() => [0, 0]);
    this.off = new THREE.Vector3(); this.was = new THREE.Vector3(1e6, 0, 0); this.wasB = new THREE.Vector3(1e6, 0, 0); this.hurtT = 0; this.shutT = 0; this.pops = 0;
    this.hardDock = (x, y, z, pad) => dockSolid(x, y, z, pad, this.torn ? 0.6 : this.gate); this.hardBridge = (x, y, z, pad) => bridgeSolid(x, y, z, this.L.bridge.half, this.L.bridge.deck, pad);
  }
  get meshes() { return this.look.all; }
  _plan(gorge) { const G = this.C.ground; return gorge && G ? (this.plans ??= new Map()).get(gorge) ?? (this.plans.set(gorge, layout(gorge, G)), this.plans.get(gorge)) : null; }
  // Its shapes, ahead of time (a briefing, or game.ahead.want('hideout', () => combat.hideout.ahead())): else built as it is sent for
  *ahead(gorge = game.scenery?.gorge) { const L = this._plan(gorge); yield; if (L) yield* this.look.ahead(L.bridge.half, L.bridge.deck); }

  // Put it in the gorge. o: gorge (game.scenery.gorge unless said); calm (its launchers hold their fire until it is roused);
  // gates: 'auto' (they open as the jet comes, once `after` posts are gone), 'shut' or 'open' until told otherwise; after;
  // guns, launchers: how many at most; radio: false keeps Sundial quiet about it.
  // Gives back { sites: the ground sites that stand, ship among them; ship; posts } or null where there is no gorge.
  send(o = {}) {
    const C = this.C, L = this._plan(o.gorge ?? game.scenery?.gorge);
    this.clear();
    if (!L) return null;
    this.look.build(L.bridge.half, L.bridge.deck);
    this.L = L; this.on = true; this.hold = o.gates ?? 'auto'; this.after = o.after ?? GATES.after; this.quiet = o.radio === false; this.gate = this.hold === 'open' ? 1 : 0; this.going = this.gate > 0; this.t = 0; this.torn = false; this.look.life.value[SHIP] = 1; this.said = 0; this.pops = 0; this.shutT = 0; this.downT = 0;
    this._near();
    const room = { gun: o.guns ?? 9, missile: o.launchers ?? 9, radar: 1 }, want = L.posts.filter(p => room[p.kind]-- > 0), list = want.map(p => ({ kind: p.kind, x: p.x + this.off.x, z: p.z + this.off.z, heading: p.out / DEG, calm: o.calm }));
    const s = C.spawnSites([{ kind: 'radar', ...this._world(AT, _a), heading: L.dock.heading / DEG }, ...list]);
    this.ship = s[0] ?? null; this.posts = L.posts.map(p => ({ p, e: s[want.indexOf(p) + 1] ?? null }));
    if (this.ship) {
      const e = this.ship, k = DOCK; this._world(AT, _a);
      Object.assign(e, { kind: k.id, k, size: k.size, score: k.score, base: 0, tiltX: 0, tiltZ: 0, shut: this.gate < 0.35 }); e.hp = e.maxHp = Math.round(k.armour * C.level.armour); e.pos.copy(_a);
    }
    // (each on its own shelf, level, whatever the slope under it)
    for (const { p, e } of this.posts) if (e) { e.tiltX = e.tiltZ = 0; e.base = p.y; e.pos.y = p.y + e.k.aim; e.see = false; if (p.kind === 'gun') e.k = NEST; }
    C.emit('hideout', this); this._say('uqArrive', 1.2);
    return { sites: s, ship: this.ship, posts: this.posts };
  }
  clear() { this.on = false; this.ship = null; this.posts = []; this.gate = 0; this.going = false; this.was.set(1e6, 0, 0); this.wasB.set(1e6, 0, 0); }
  _say(key, wait = 0.4, pri = 5) { if (!this.quiet) try { const [who, text] = HIDEOUT_LINES[key]; game.sound?.say?.(key, { who, text, pri, wait, ttl: 6, every: 25 }); } catch (e) { /* only words */ } }
  // How many stand: { gun, missile, radar, dock }
  get left() { const n = { gun: 0, missile: 0, radar: 0, dock: this._mine(this.ship) ? 1 : 0 }; for (const { p, e } of this.posts) if (e && e.alive && e.kind === p.kind) n[p.kind]++; return n; }
  get gone() { let n = 0; for (const { e } of this.posts) if (e && !e.alive) n++; return n; }
  _mine(e) { return !!e && e.alive && e.kind === 'dock'; }
  // Told by a mission: the gates stay open, stay shut, or mind themselves
  open() { this.hold = 'open'; this._go(true); }
  shut() { this.hold = 'shut'; this._go(false); }
  auto() { this.hold = 'auto'; }
  _go(open) {
    if (this.torn || this.going === open) return;
    this.going = open; this.t = 0; this._world([0, 20, 0], _c); hear('hullGroan', _c, 0.9);
    this.C.emit('hideout:gates', open); if (open) this._say('uqGates', 0.1, 6); else if (this.ship && this.ship.hp < this.ship.maxHp) this._say('uqEnemy', 0.2);
  }

  // The world repeats: it stands at the copy nearest the jet, as its sites do
  _near() { const P = this.C.player.pos, d = this.L.dock; this.off.set(Math.round((P.x - d.x) / WORLD) * WORLD, 0, Math.round((P.z - d.z) / WORLD) * WORLD); }
  // from the dock's own frame to the world, and back; the bridge's the same way
  _world(at, out) { return this._from(this.L.dock, at, out); }
  _from(f, at, out) { const c = Math.cos(f.heading), s = Math.sin(f.heading); return out.set(f.x + this.off.x + at[0] * c + at[2] * s, at[1], f.z + this.off.z - at[0] * s + at[2] * c); }
  _into(f, p, out) { const c = Math.cos(f.heading), s = Math.sin(f.heading), x = p.x - f.x - this.off.x, z = p.z - f.z - this.off.z; return out.set(x * c - z * s, p.y, x * s + z * c); }

  update(dt) {
    if (!this.on) return;
    const C = this.C, P = C.player, L = this.L, e = this.ship;
    this._near(); this.sweep += dt; this.t += dt;
    const local = this._into(L.dock, P.pos, _a), dist = this.dist = Math.hypot(local.x, local.z);
    // ---- the gates
    if (this._mine(e)) {
      if (this.hold === 'auto') {
        const coming = !P.dead && dist < GATES.call && local.z < 0 && P.pos.y < GATES.low && -local.z > Math.abs(local.x) * 0.8;
        if (!this.going && this.gate <= 0 && this.t > GATES.shut && coming && this.gone >= Math.min(this.after, this.posts.length)) this._go(true);
        else if (this.going && this.t > GATES.swing + GATES.open && !(dist < 500 && local.z < 0)) this._go(false);          // (never shut in its face)
      }
      e.shut = this.gate < 0.35;
      this.look.life.value[SHIP] = C.now < e.hitT ? 1.7 : 1;
    } else if (e && !this.torn && !e.alive) this._down();
    this.gate = clamp(this.gate + (this.going ? dt : -dt) / GATES.swing, 0, 1);
    if (this.torn) this._burn(dt);
    // ---- Sundial, once each: about the rim, and about gates found shut
    if (!(this.said & 1) && P.pos.y > 330 && dist < 5000 && this.sweep > 14 && this.left.missile > 0) { this.said |= 1; this._say('uqRim', 0.2); }
    this._touch(dt);
    this._stopMissiles();
    this._beams(dt);
  }
  _down() {
    const C = this.C; this.torn = true; this.going = true; this.pops = 9; this.popT = 0.2; this.downT = 0; this.look.life.value[SHIP] = 0;
    this._world([0, 16, 8], _c); C.explode(_c, 3); hear('bigBoom', _c, 1, 1600);
    C.toast(`${HIDEOUT} is burning`, 'good'); C.emit('hideout:down', this); this._say('uqDown', 1.4, 7);
  }
  // after the ship has gone up: blasts one after another out through the mouth, then smoke for as long as anybody looks
  _burn(dt) {
    const C = this.C; this.downT += dt;
    if (this.pops > 0 && (this.popT -= dt) <= 0) { this.pops--; this.popT = 0.25 + Math.random() * 0.55; C.explode(this._world([rnd(18), 6 + Math.random() * 26, 60 - (9 - this.pops) * 8 + rnd(6)], _c), 1 + Math.random() * 1.4); }
    if (this.dist > 7000 || (this.smokeT = (this.smokeT ?? 0) - dt) > 0) return;
    this.smokeT = 0.2; const f = this.L.dock.heading, fierce = this.downT < 45;
    this._world([rnd(16), 24 + rnd(8), -2], _c); C._spawn('soot', _c, -Math.sin(f) * 9 + rnd(4), 17 + rnd(5), -Math.cos(f) * 9 + rnd(4), 3.6 + Math.random() * 2, 12, 58);
    if (fierce) { this._world([rnd(15), 8 + rnd(6), 14 + rnd(12)], _c); C._spawn('boil', _c, rnd(5), 12, rnd(5), 1.3, 9, 26); }
  }
  // ---- what is hard: the jet, and the player's rounds, against the dock and the bridge
  _touch() {
    const C = this.C, P = C.player, L = this.L;
    if (this.dist < 900) this._brush(this._into(L.dock, P.pos, _a), this.was, this.hardDock); else this.was.set(1e6, 0, 0);
    this._into(L.bridge, P.pos, _b);
    if (Math.abs(_b.z) < 700 && Math.abs(_b.x) < 400) this._brush(_b, this.wasB, this.hardBridge); else this.wasB.set(1e6, 0, 0);
  }
  _brush(at, was, hard) {
    const C = this.C, P = C.player, n = Math.min(12, Math.ceil(was.distanceTo(at) / 1.2));
    let what = 0;
    if (!P.dead && !(P.invuln > 0) && was.distanceToSquared(at) < 60 * 60) for (let i = 1; i <= n && what < 2; i++) { _c.lerpVectors(was, at, i / n); if (hard(_c.x, _c.y, _c.z, 0.4)) what = 2; else if (hard(_c.x, _c.y, _c.z, 2.4)) what = 1; }
    was.copy(at);
    if (what === 2) { C.emit('crash', Math.round(P.speed), 'site'); C._hurt(100, 'crash'); }
    else if (what === 1 && C.now >= this.hurtT) { this.hurtT = C.now + 0.9; C.emit('crash', Math.round(P.speed), 'site'); C._strike(P.pos, 2, P.vel); C._hurt(18 * (C.up?.hit ?? 1), 'crash'); }
  }
  _hits(p) { this._into(this.L.dock, p, _b); return Math.abs(_b.x) < 70 && _b.z > -32 && _b.z < 90 && dockSolid(_b.x, _b.y, _b.z, 0, this.torn ? 0.6 : this.gate); }
  // a round of the gun's that found no site: has the rock or a gate stopped it?
  stops(t) {
    if (!this.on || this.dist > 3500 || Math.abs(t.pos.x - this.L.dock.x - this.off.x) > 160 || Math.abs(t.pos.z - this.L.dock.z - this.off.z) > 160) return false;
    const n = Math.max(1, Math.ceil(t.prev.distanceTo(t.pos) / 3));
    for (let i = 1; i <= n; i++) if (this._hits(_a.lerpVectors(t.prev, t.pos, i / n))) { this._into(this.L.dock, _a, _b); this.C._strike(_a, t.fat || 1, _c.set(0, 0, 0)); this._knock(_b); return true; }
    return false;
  }
  // the player's missiles, rockets and the rest burst on the rock and on shut gates, not on what is behind them
  _stopMissiles() {
    const C = this.C;
    if (this.dist > 9000) return;
    for (const m of C.missiles) if (m.alive && m.mine && Math.abs(m.pos.x - this.L.dock.x - this.off.x) < 160 && Math.abs(m.pos.z - this.L.dock.z - this.off.z) < 160 && this._hits(m.pos)) { this._into(this.L.dock, m.pos, _b); this._knock(_b); C.explode(m.pos, 0.55); C._end(m); }
  }
  // (shots on shut gates: say why nothing happens, now and then)
  _knock(p) { if (this.gate > 0.35 || !this._mine(this.ship) || Math.abs(p.x) > MOUTH.w + 2 || p.y > MOUTH.h || this.C.now < this.shutT) return; this.shutT = this.C.now + 6; this.C.toast('The gates are shut', 'info'); this._say('uqShut', 0.3, 4); }

  // ---- searchlights: two over the mouth, two on the bridge's towers. They swing about; one that comes across the jet stays on it a while.
  _lamp(i, out) { return i < 2 ? this._world(LAMPS[i], out) : this._from(this.L.bridge, [(i === 2 ? -1 : 1) * this.L.bridge.half, this.L.bridge.deck + TOWER + 3, 0], out); }
  _beams(dt) {
    const P = this.C.player, lit = this.lit = this.C.lights !== false && (game.scenery ? !/noon|dawn|overcast/.test(game.scenery.sky ?? '') : true);
    if (!lit || this.dist > 8000) return;
    for (let i = 0; i < 4; i++) {
      const A = this.lamps[i], f = i < 2 ? this.L.dock.heading : this.L.bridge.heading + Math.PI / 2 * (i === 2 ? 1 : -1) * -1;
      this._lamp(i, _a); _b.subVectors(P.pos, _a); const d = _b.length(), h = Math.atan2(-_b.x, -_b.z), v = Math.asin(clamp(_b.y / Math.max(d, 1), -1, 1));
      const on = !P.dead && d < 1100 && Math.abs(wrapPi(h - A[0])) < 0.13 && Math.abs(v - A[1]) < 0.13;
      const wantH = on ? h : f + Math.sin(this.sweep * (0.31 + i * 0.05) + i * 2.1) * 0.75, wantV = on ? v : 0.12 + 0.1 * Math.sin(this.sweep * 0.23 + i);
      A[0] = wrapPi(A[0] + clamp(wrapPi(wantH - A[0]), -0.9 * dt, 0.9 * dt)); A[1] += clamp(wantV - A[1], -0.6 * dt, 0.6 * dt);
    }
  }

  draw(camera) {
    const M = this.look;
    if (!this.on) { M.hide(); return; }
    const L = this.L, cam = camera.position, o = this.off;
    M.begin();
    if (this.dist < FAR) {
      const dD = Math.hypot(cam.x - L.dock.x - o.x, cam.y, cam.z - L.dock.z - o.z), dB = Math.hypot(cam.x - L.bridge.x - o.x, cam.y - 90, cam.z - L.bridge.z - o.z);
      M.beams.material.uniforms.uStrong.value = game.scenery?.sky === 'night' ? 0.85 : 0.5;
      M.lights.value = this.torn ? Math.max(0, 1 - this.downT) : 1;
      M.put(dD < NEAR.dock ? M.dock : M.dockFar, L.dock.x + o.x, 0, L.dock.z + o.z, L.dock.heading); M.gates(L.dock.x + o.x, L.dock.z + o.z, L.dock.heading, this.torn ? 0.75 : this.gate, this.torn);
      M.put(dB < NEAR.bridge ? M.bridge : M.bridgeFar, L.bridge.x + o.x, 0, L.bridge.z + o.z, L.bridge.heading);
      for (const { p, e } of this.posts) { const x = p.x + o.x, z = p.z + o.z, d = Math.hypot(cam.x - x, cam.y - p.y, cam.z - z); M.put(d < NEAR.nest ? M.nest : M.nestFar, x, p.y, z, p.out, e && !e.alive ? 0.35 : 1); }
      if (this.lit && !this.torn && this.dist < 8000) for (let i = 0; i < 4; i++) { this._lamp(i, _a); M.beam(_a.x, _a.y, _a.z, this.lamps[i][0], this.lamps[i][1]); }
    }
    M.finish();
  }
  // glows for the fight's sprites: the lamps themselves, red lamps on the bridge, the light that spills out of open gates
  glow(S, cam, now) {
    if (!this.on || this.dist > 9000) return;
    const L = this.L;
    if (this.torn) { this._world([0, 16, 10], _a); S.add(_a, 24 + 3 * Math.sin(now * 17), 9, 2.6, 0.4, 0.4, Math.floor(now * 13), 1, 0.16); return; }
    if (this.lit) for (let i = 0; i < 4; i++) { this._lamp(i, _a); const A = this.lamps[i], d = _b.subVectors(cam, _a).length(), face = clamp((-Math.sin(A[0]) * _b.x - Math.cos(A[0]) * _b.z) / Math.max(d, 1), 0, 1) ** 6; S.add(_a, 1.6 + 4.5 * face, 2.4 + 9 * face, 2.2 + 8.2 * face, 1.8 + 6.4 * face, 0, 0, 0); }
    const swing = this.going !== (this.gate >= 1) || (this.gate > 0 && !this.going);
    if (this._mine(this.ship) && (this.gate > 0 || swing) && (now * 1.6) % 1 < 0.45) for (const s of [1, -1]) S.add(this._world([s * 31, 38, -3], _a), Math.max(2.4, this.dist * 0.0016), 12, 1.6, 0.4, 0, 0, 0);
    for (const s of [1, -1]) if ((now * 0.5 + (s > 0 ? 0.5 : 0)) % 1 < 0.6) S.add(this._from(L.bridge, [s * L.bridge.half, L.bridge.deck + TOWER + 3, 0], _a), Math.max(1.1, this.dist * 0.0009), 7, 0.6, 0.35, 0, 0, 0);
  }
}
