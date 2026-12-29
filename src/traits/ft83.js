// FT-83 Fetch, GHOST: a ghost of his own aircraft breaks away to one side; the missiles on their way go after it, and some of those who hunt him do too, for as long as it lasts.
import * as THREE from 'three';
import { PLAYER_TARGET } from '../combat.js';
import { clamp, Shell, UP } from './kit.js';
// (share: how many of the foes near by are taken in; reach: how near they must be, m)
export const numbers = { tip: 'They\u2019ll chase your ghost instead', lasts: 7, back: 20, store: 2, share: 0.5, reach: 5000, easy: { share: 0.7, back: 15 }, hard: { share: 0.34, back: 27 } };
const _a = new THREE.Vector3(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _m = new THREE.Matrix4();
export default T => {
  let shell = null, side = 1, age = 0, fade = 0; const taken = new Set(), fwd = new THREE.Vector3(0, 0, -1), way = new THREE.Vector3(), way0 = new THREE.Vector3(), out0 = new THREE.Vector3();
  // (to a missile and to a foe it is a craft like a friend: what they ask of one is here)
  const ghost = { friend: true, ghost: true, alive: false, home: false, dead: false, ship: false, site: false, fort: false, ace: null, pos: new THREE.Vector3(), vel: new THREE.Vector3(), fwd, quat: new THREE.Quaternion(), right: new THREE.Vector3(1, 0, 0), speed: 280, size: 1, hp: 1e9, maxHp: 1e9, hitT: 0, flared: 0, dist: 0, name: 'Ghost', slot: 9, order: null, target: null, kills: 0, wound: 0, k: { spoof: 0, flareAt: 0, flareEvery: 9, burner: false } };
  function off() { ghost.alive = false; for (const e of taken) if (e.prey === ghost) { e.prey = null; e.preyT = 0; } taken.clear(); for (const m of T.C.missiles) if (m.alive && m.target === ghost) { m.target = null; m.life = Math.min(m.life, 1.5); } }
  return {
    build() { shell = new Shell(T, [0.35, 0.95, 1.5]); }, gone() { shell?.gone(); shell = null; },
    begin() { off(); fade = 0; T.full = T.store; shell?.off(); shell?.dress(); T.warm('cloudIn', 'gliderPass'); }, end() { off(); fade = 0; shell?.off(); },
    press() {
      const C = T.C, P = T.P, f = T.f; shell?.dress(); side = T.f.stickX > 0.15 ? -1 : T.f.stickX < -0.15 ? 1 : -side; age = 0; ghost.alive = true; ghost.pos.copy(P.pos); fwd.copy(f.forward); way0.copy(f.forward); out0.copy(f.right).setY(0).normalize().multiplyScalar(side); ghost.quat.copy(f.quat); ghost.speed = P.speed; ghost.vel.copy(P.vel); let n = 0;
      for (const m of C.missiles) if (m.alive && !m.mine && m.target === PLAYER_TARGET) { m.target = ghost; m.armAt = -1; m.prev = 1e9; m.spoof = true; n++; C.emit('evaded'); }
      let k = 0; for (const e of C.enemies) { if (!e.alive || e.ship || e.fort || e.ace || e.truce || e.pos.distanceTo(P.pos) > T.num('reach', 5000)) continue; if ((k += T.num('share', 0.5)) >= 1 || (C.threat?.by === e)) { if (k >= 1) k -= 1; e.prey = ghost; e.preyT = T.lasts + 1; taken.add(e); if (C.threat?.by === e) C.overshot(e); e.state = 'attack'; } }
      T.said(n ? (n > 1 ? `${n} missiles after the ghost` : 'The missile\u2019s after the ghost') : taken.size ? `${taken.size} after the ghost` : 'The ghost is away', 'good'); T.play('cloudIn', { gain: 0.9, rate: 1.4 }); T.play('gliderPass', { gain: 0.7, rate: 0.8 }); T.pose(1); T.jolt(0.3, 90);
    },
    again() { }, stop() { off(); T.pose(0); },
    shift(v) { ghost.pos.add(v); },
    tick(dt, on) {
      const real = dt; fade += clamp((on && ghost.alive ? 1 : 0) - fade, -real * 2.2, real * 5); if (!ghost.alive) { if (fade > 0) { ghost.pos.addScaledVector(ghost.vel, dt); } return; }
      age += dt; const f = T.f; way.copy(way0).addScaledVector(out0, age < 1.5 ? 0.09 : age < 3.5 ? 0.3 : 0.75).addScaledVector(UP, 0.03);          // (at first all but beside him, a little ahead, where he sees it go)
      const G = T.C.ground, land = Math.max(0, G?.(ghost.pos.x + fwd.x * 500, ghost.pos.z + fwd.z * 500) ?? 0, G?.(ghost.pos.x, ghost.pos.z) ?? 0); if (ghost.pos.y < land + 160) way.y = Math.max(way.y, 0.3); else way.y *= 0.5;
      _z.copy(fwd); T.C._steer(fwd, way.normalize(), 0.45 * dt); ghost.speed += ((age < 3 ? T.P.speed + 55 : 330) - ghost.speed) * Math.min(1, dt * 2); ghost.vel.copy(fwd).multiplyScalar(ghost.speed); ghost.pos.addScaledVector(ghost.vel, dt); ghost.dist = ghost.pos.distanceTo(T.P.pos);
      _x.crossVectors(fwd, UP).normalize(); ghost.right.copy(_x); const bank = clamp(_a.subVectors(fwd, _z).dot(_x) / Math.max(dt, 1e-4) * 1.6, -1.2, 1.2); _y.crossVectors(_x, fwd); _z.copy(_x).multiplyScalar(Math.cos(bank)).addScaledVector(_y, -Math.sin(bank)); _y.multiplyScalar(Math.cos(bank)).addScaledVector(_x, Math.sin(bank)); _m.makeBasis(_z, _y, _a.copy(fwd).negate()); _q.setFromRotationMatrix(_m); ghost.quat.slerp(_q, Math.min(1, dt * 5));
      for (const e of taken) if (!e.alive) taken.delete(e); else if (e.prey === ghost) e.preyT = 2;
    },
    glow(S, cam, now) { if (!shell) return; shell.put(ghost.pos, ghost.quat, fade * (0.82 + 0.18 * Math.sin(now * 31) * Math.sin(now * 7.7))); if (fade <= 0.01) return; if (S.seen(ghost.pos, 30)) S.add(_a.copy(ghost.pos).addScaledVector(fwd, -7), 0.9, 1.1 * fade, 2.2 * fade, 3.3 * fade, 0, 0, 0); },
    hud(hud, camera) { if (!ghost.alive) return; const p = hud._project(ghost.pos, camera); if (!p.on) return; const g = hud.g; g.save(); g.globalAlpha = 0.8; g.strokeStyle = '#9fd8ff'; g.setLineDash?.([3, 4]); g.lineWidth = 1.5; g.beginPath(); g.arc(p.x, p.y, 12, 0, 7); g.stroke(); g.restore(); },
    get ghost() { return ghost; }, get taken() { return taken.size; },
  };
};
const _q = new THREE.Quaternion();
