// OR-66 Outrigger, KEEL: one bomb the size of a lorry under the arch between its hulls. A ring on the sea or the land shows where it will come down. It breaks a ship in two, and throws about whatever small flies near.
import * as THREE from 'three';
import { clamp, strike, blow, farFrom, flock, Plates, Tumble } from './kit.js';
// (damage: within `full` metres of it, a third of that at `wide`; most: the share of a great ship's part it may take at a blow; light: how much livelier the aircraft is without it)
export const numbers = { tip: 'One huge bomb. It breaks ships', lasts: 0, back: 60, damage: 1500, full: 62, wide: 210, throws: 420, most: 0.5, easy: { back: 45, wide: 240 }, hard: { back: 80, damage: 1200, wide: 180 } };
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _one = new THREE.Vector3(1, 1, 1);
const STEEL = [0.11, 0.12, 0.125], BAND = [0.62, 0.4, 0.05], DARK = [0.02, 0.02, 0.022];
function bomb() {
  const P = new Plates(); P.body([[-3.75, 0.02, DARK], [-3.5, 0.18, STEEL], [-2.9, 0.37, STEEL], [-1.9, 0.47, BAND], [-1.55, 0.47, STEEL], [1.7, 0.47, STEEL], [3.0, 0.32, STEEL], [3.7, 0.24, DARK], [3.72, 0.03, DARK]], 12);
  for (let i = 0; i < 4; i++) { const a = (i + 0.5) * Math.PI / 2, c = Math.cos(a), s = Math.sin(a), p = (r, z) => [c * r, s * r, z]; P.both(p(0.36, 2.3), p(0.92, 3.1), p(0.92, 3.7), p(0.24, 3.65), STEEL); } return P.geometry();
}
export default T => {
  let mesh = null, m = null, aboard = true, tumble = null, blast = -1, second = -1, deep = false; const at0 = new THREE.Vector3(); const ring = { on: false, x: 0, y: 0, z: 0, who: null }, at = [0, -1.3, 0.4];
  const W = { id: 'keel', name: 'Keel', shape: 'long', speed: 640, turn: 1, life: 30, fuse: 30, damage: 0, splash: 0, splashHit: 0, lands };
  // where it would come down now: from higher up it goes further; it leans toward a ship or a target that stands inside the ring
  function aim() {
    const C = T.C, P = T.P, h = Math.hypot(P.fwd.x, P.fwd.z) || 1, dx = P.fwd.x / h, dz = P.fwd.z / h, G = (x, z) => Math.max(0, C.ground?.(x, z) ?? 0), high = Math.max(0, P.pos.y - G(P.pos.x, P.pos.z)), dive = clamp(-P.fwd.y, 0, 0.9);
    const reach = clamp((2300 + 1.0 * high) * (1 - 0.72 * Math.max(0, dive)), 420, 4600);          // (so far that it is there well before him: he sees what it does)
    let x = P.pos.x + dx * reach, z = P.pos.z + dz * reach, best = null, least = 1e9;
    for (const e of C.enemies) { if (!e.alive || !e.ship || (e.fort && e.pos.y > P.pos.y - 120)) continue;          // (a great ship in the air as well, from above it)
      const d = Math.hypot(e.pos.x - x, e.pos.z - z); if (d < (e.site ? 150 : 210) && d < least) { least = d; best = e; } }
    ring.who = best; if (best) { x = best.pos.x; z = best.pos.z; } ring.x = x; ring.z = z; ring.y = best?.fort ? best.pos.y : G(x, z); ring.on = true;
  }
  function lands(C, b, target, land) {
    m = null; if (mesh) { mesh.count = 0; mesh.visible = false; } const p = b.pos, full = T.num('full', 62), wide = T.num('wide', 210), sea = land <= 0;
    const air = p.y - land > 60; if (air) { C.explode(p, 3); C.explode(_a.copy(p).setY(p.y - 25), 1.8); } else C.groundBlast(p, 3.4, sea); if (!air) C.scars?.add(p, land, sea ? 60 : 42, sea ? 0 : 1, sea ? 26 : 90); C.scars?.ring?.(p, land, 330);
    blast = 0; at0.copy(p); second = 0.28; deep = sea; if (sea && !air) for (let i = 0; i < 4; i++) { const q = C._spawn('burst', p, 0, 0, 0, 5.6 - i * 0.5, [250, 185, 130, 90][i], [120, 135, 140, 150][i]); if (q) { q.wet = true; q.pos.y = 4; if (i) { q.pos.x += Math.random() * 60 - 30; q.pos.z += Math.random() * 60 - 30; } } }          // (a column of water twice as high as a ship is long)
    const d = p.distanceTo(T.P.pos), near = clamp(1 - d / 4200, 0.15, 1); T.play('bigBoom', { pos: p, gain: 1, ref: 2600 }); T.play(sea ? 'splashBig' : 'bossBlast', { pos: p, gain: 0.9, ref: 1800 }); T.game.haptics?.pulse?.(near, 0.8 * near, 520); T.game.rig?.knock?.(0.05 * near);
    if (d < 170) C._hurt(35, 'hit');          // (whoever drops it under his own feet)
    let ship = false; for (const e of C.enemies) if (e.alive && e.ship && !e.site && !e.fort && farFrom(C, e, p) < full) ship = true;
    let n = strike(C, p, wide, T.num('damage', 1500), { full, how: 'missile', only: e => !e.fort }); for (const e of C.enemies) if (e.alive && e.fort && (e === target || e.pos.distanceTo(p) < 120) && blow(C, e, T.num('damage', 1500), 'missile', e === target ? T.num('most', 0.5) : 0.2)) n++;          // (of a great ship: the part it struck loses half at the most, those round it a fifth) if (ship) T.play('shipBreak', { pos: p, gain: 1, ref: 2200 });
    let thrown = 0; for (const e of C.enemies) if (e.alive && !e.ship && e.pos.distanceTo(p) < T.num('throws', 420) && tumble.add(e, 2.5)) thrown++;
    C.emit('bomb', p, target ?? null); if (!n) { T.said(thrown ? 'Missed, but it shook them up' : 'Miss'); C.emit('miss'); }
  }
  const sling = () => { aboard = true; T.pose(0); T.lend(null); };
  return {
    build() { mesh = flock(T, bomb(), 1); }, gone() { if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh = null; } },
    begin() { tumble ??= new Tumble(T.C); tumble.clear(); m = null; blast = second = -1; sling(); ring.on = false; T.warm('bigBoom', 'tankDrop', 'bombDrop', 'shipBreak', 'splashBig'); },
    end() { tumble?.clear(); if (m?.alive && m.bomb === W) { m.alive = false; T.C.ribbons.close(m.ribbon); } m = null; if (mesh) { mesh.count = 0; mesh.visible = false; } sling(); ring.on = false; },
    press() {
      aim(); const C = T.C, f = T.f; T.at(T.places([at])[0], _b); const b = C._offRail(C._launch(_b, f.forward, Math.max(120, T.P.speed * 0.97), null, true, true, null), 0.7); if (!b) return false;
      b.quiet = false; b.bomb = W; b.max = W.speed; b.life = W.life; b.dmg = 0; b.shape = 'long'; b.target = ring.who; b.aimAt.set(ring.x, ring.y, ring.z); m = b; aboard = false; ring.on = false;
      T.pose(1); T.lend({ top: 1.07, thrust: 1.1, roll: 1.3, turn: 1.12 }); T.play('tankDrop', { gain: 1 }); T.play('bombDrop', { gain: 1, delay: 0.4 }); T.jolt(0.8, 180); T.game.rig?.punch?.(-0.4);
    },
    shift() { /* (the missile it is moves with the rest) */ },
    tick(dt) {
      if (m?.alive && m.lit && m.speed < W.speed) m.speed = Math.min(W.speed, m.speed + 330 * dt);          // (a booster takes it on ahead of him)
      tumble.tick(dt); if (blast >= 0) { blast += dt; const t = blast / 1.5; if (t >= 1) blast = -1; else T.ring(at0, 20 + 620 * t, (1 - t) * (1 - t) * 0.9); } if (second > 0 && (second -= dt) <= 0) { _a.copy(at0); _a.y += deep ? 16 : 10; T.C.explode(_a, 2.3); }          // (what it has struck goes up after it)
      if (!aboard && T.full >= 1) { sling(); T.play('bayDoor', { gain: 0.8, rate: 0.8 }); } if (aboard && !T.P.dead) aim(); else ring.on = false; if (m?.alive && m.target?.alive && m.target.fort && m.pos.distanceTo(m.target.pos) < 42) { const b = m, t = b.target; T.C._end(b); lands(T.C, b, t, Math.max(0, T.C.ground?.(b.pos.x, b.pos.z) ?? 0)); } if (m && (!m.alive || m.bomb !== W)) { m = null; if (mesh) { mesh.count = 0; mesh.visible = false; } } },
    glow(S, cam, now) {
      if (!mesh || !m?.alive) return; if (m.lit && now - m.litAt < 1.9) { const q = 0.85 + 0.15 * Math.sin(now * 77); S.add(_a.copy(m.pos).addScaledVector(m.dir, -3.9), 0.7 * q, 26, 15, 5, 0, 0, 0); S.add(_a.addScaledVector(m.dir, -3), 0.55, 20 * q, 9 * q, 2.4 * q, 0, 0, 0); S.streak(m.dir.x * -4, m.dir.y * -4, m.dir.z * -4); }
      _x.crossVectors(m.dir, _a.set(0, 1, 0)); if (_x.lengthSq() < 1e-6) _x.set(1, 0, 0); _x.normalize(); _y.crossVectors(_x, m.dir); _m.makeBasis(_x, _y, _a.copy(m.dir).negate()); mesh.setMatrixAt(0, _m.compose(m.pos, _q.setFromRotationMatrix(_m), _one)); mesh.instanceMatrix.needsUpdate = true; mesh.count = 1; mesh.visible = true; },
    hud(hud, camera) {
      if (!ring.on || T.P.pos.y - ring.y > 4200) return; const g = hud.g, R = T.num('full', 62), who = !!ring.who; let started = false, k = 0; g.save(); g.lineWidth = who ? 2.4 : 1.6; g.strokeStyle = who ? '#ffb45e' : 'rgba(140,226,190,.85)'; g.beginPath();
      for (let i = 0; i <= 28; i++) { const a = i / 28 * 6.2832, p = hud._project(_a.set(ring.x + Math.cos(a) * R, ring.y + 3, ring.z + Math.sin(a) * R), camera); if (!p.front) { started = false; continue; } if (started) g.lineTo(p.x, p.y); else g.moveTo(p.x, p.y); started = true; k++; }
      if (k > 3) g.stroke(); const c = hud._project(_a.set(ring.x, ring.y + 3, ring.z), camera); if (c.on) { g.beginPath(); g.moveTo(c.x - 5, c.y); g.lineTo(c.x + 5, c.y); g.moveTo(c.x, c.y - 5); g.lineTo(c.x, c.y + 5); g.stroke(); } g.restore();
    },
    get ring() { return ring; }, get bomb() { return m; },
  };
};
