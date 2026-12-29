// MW-46 Moonwort, STOOP: the wings fold back and it falls on them like a falcon: far faster, faster still nose down, its gun hits twice as hard, and it hardly turns. A second press, or its time, opens them: a brake, and for a moment it turns tighter than ever.
import * as THREE from 'three';
import { clamp } from './kit.js';
// (push: m/s gained a second, level; dive: so much more with the nose straight down; gun: how many times as hard; open: s of the sharp turn after)
export const numbers = { tip: 'Fold the wings and drop on them', lasts: 4, back: 10, push: 80, dive: 180, gun: 2, open: 1.6, easy: { back: 7, lasts: 4.6 }, hard: { back: 13, gun: 1.7 } };
const _a = new THREE.Vector3(), SHOULDERS = [[1.7, 0.35, -0.5], [-1.7, 0.35, -0.5]];
export default T => {
  let open = 0, puff = 0, k = 0;
  return {
    begin() { open = k = 0; T.pose(0); T.warm('wingFold', 'gliderPass', 'brakeOut'); }, end() { open = k = 0; T.pose(0); },
    worth(e, how) { return T.on && how === 'gun' ? T.num('gun', 2) : 1; },
    press() { open = 0; T.pose(1); T.lend({ top: 1.3, thrust: 2, turn: 0.45, roll: 0.75, drag: 0.6 }); T.play('wingFold', { gain: 1, rate: 1.3 }); T.play('gliderPass', { gain: 1, rate: 0.9 }); T.jolt(0.5, 140); T.game.rig?.punch?.(0.7); },
    again() { T.finish(); },
    stop(why) { T.pose(0); if (why !== 'time' && why !== 'done') { T.lend(null); open = 0; return; } open = T.num('open', 1.6); T.lend({ turn: 1.5, roll: 1.25, drag: 0.55 }); T.play('brakeOut', { gain: 1, rate: 1.2 }); T.play('wingFold', { gain: 0.8 }); T.jolt(0.8, 220); T.game.rig?.punch?.(-0.6); },
    tick(dt, on) {
      k += clamp((on ? 1 : 0) - k, -dt * 4, dt * 4); const f = T.f;
      if (on) { const most = 640; if (f.speed < most) f.speed = Math.min(most, f.speed + (T.num('push', 80) + T.num('dive', 180) * Math.max(0, -f.forward.y)) * dt); if ((puff -= dt) <= 0) { puff = 0.05; for (const at of T.places(SHOULDERS)) { T.at(at, _a); const p = T.C._spawn('wake', _a, T.P.vel.x * 0.72, T.P.vel.y * 0.72, T.P.vel.z * 0.72, 0.42, 0.5, 2.4); if (p) { p.rx = -f.forward.x * 3; p.ry = -f.forward.y * 3; p.rz = -f.forward.z * 3; } } T.game.haptics?.pulse?.(0.2, 0.3, 50); } }
      else if (open > 0) { f.speed = Math.max(170, f.speed - 95 * dt); if ((open -= dt) <= 0) T.lend(null); }
    },
    hud(hud) { if (k <= 0.02) return; const g = hud.g, x = hud.w / 2, y = hud.h / 2, r = Math.min(hud.w, hud.h) * (0.34 - 0.1 * k); g.save(); g.globalAlpha = k * 0.75; g.lineWidth = 2; g.strokeStyle = '#ffd9a0'; for (const s of [1, -1]) { g.beginPath(); g.moveTo(x + s * r, y - r * 0.5); g.lineTo(x + s * r * 0.45, y + r * 0.42); g.lineTo(x + s * r * 0.62, y - r * 0.14); g.stroke(); } g.restore(); },          // (two folded wings round the middle)
  };
};
