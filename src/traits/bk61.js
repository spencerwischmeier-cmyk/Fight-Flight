// BK-61 Bodkin, SIDESTEP: it jumps aside, the way the stick points, without rolling, and the missile goes past. Two in hand.
import * as THREE from 'three';
import { PLAYER_TARGET } from '../combat.js';
import { clamp, ray } from './kit.js';
// (far: how many metres; within: a missile that would be here in so many seconds has lost him)
export const numbers = { tip: 'Jump aside: the missile goes past', lasts: 0.42, back: 7, store: 2, far: 62, within: 1.7, easy: { back: 5, within: 2.4 }, hard: { back: 9, within: 1.15 } };
const _a = new THREE.Vector3(), _b = new THREE.Vector3();
export default T => {
  let side = 1, gone = 0, trail = 0; const way = new THREE.Vector3(), was = new THREE.Vector3();
  return {
    begin() { gone = trail = 0; T.full = T.store; T.pose(0); T.warm('brakeOut', 'gliderPass', 'nearMiss'); }, end() { gone = trail = 0; T.pose(0); },
    press() {
      const f = T.f, x = f.stickX ?? 0, y = f.stickY ?? 0; if (Math.abs(x) < 0.2 && Math.abs(y) < 0.35) { side = -side; way.copy(f.right).multiplyScalar(side); } else { way.copy(f.right).multiplyScalar(x).addScaledVector(f.up, y); if (way.lengthSq() < 0.01) way.copy(f.right); way.normalize(); if (Math.abs(x) >= 0.2) side = Math.sign(x); }
      const G = T.C.ground, D = T.num('far', 62); _a.copy(f.pos).addScaledVector(way, D); if (G && _a.y < Math.max(0, G(_a.x, _a.z)) + 25) { way.negate(); _a.copy(f.pos).addScaledVector(way, D); if (_a.y < Math.max(0, G(_a.x, _a.z)) + 25) way.copy(f.up); }          // (never into a hillside: the other way, or up)
      gone = 0; trail = 1; was.copy(f.pos); let n = 0; for (const m of T.C.missiles) if (m.alive && !m.mine && m.target === PLAYER_TARGET) { const d = m.pos.distanceTo(f.pos); if (d / Math.max(120, m.speed + 60) < T.num('within', 1.7)) { m.target = null; m.how = ''; m.life = Math.min(m.life, 2); n++; T.C.emit('evaded'); } }
      if (n) T.said(n > 1 ? `${n} went past` : 'It went past', 'good'); T.pose(1); T.play('brakeOut', { gain: 1, rate: 1.7 }); T.play('gliderPass', { gain: 0.8, rate: 1.5 }); T.jolt(0.7, 130); T.game.rig?.punch?.(0.4);
    },
    stop() { T.pose(0); }, shift(v) { was.add(v); },
    tick(dt, on) { if (trail > 0) trail -= dt * 2; if (!on) return; const L = T.lasts, t = clamp(1 - (T.left - 0) / L, 0, 1), to = T.num('far', 62) * t * t * (3 - 2 * t), step = clamp(to - gone, 0, 12); T.f.pos.addScaledVector(way, step); gone += step; },
    glow(S) { if (trail <= 0) return; const k = trail * trail, w = T.size.span * 0.42; for (const s of [1, -1]) { _a.copy(T.f.pos).addScaledVector(T.f.right, s * w); _b.copy(_a).addScaledVector(way, -Math.min(gone, 26)); ray(S, _a, _b, 0.12, 1.6 * k, 2.8 * k, 4 * k, 2); } },          // (two threads of light where the wingtips were)
  };
};
