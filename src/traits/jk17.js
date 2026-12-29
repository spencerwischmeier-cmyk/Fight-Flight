// JK-17 Jackknife, SHUT: held, the outer wings snap down and it runs: half as fast again, it can hardly turn, and missiles from behind fall back; let go, they snap open: it brakes hard, and for three seconds turns tighter than any other.
import { PLAYER_TARGET } from '../combat.js';
import { clamp } from './kit.js';
// (top: how much faster; push: m/s gained a second; drops: s until a missile from behind has fallen back; open: s of the tight turn after)
export const numbers = { tip: 'Hold to run, let go to turn tight', lasts: 9, back: 13, top: 1.45, push: 90, drops: 1.3, open: 3, easy: { back: 10, drops: 0.9 }, hard: { back: 17, drops: 1.9, open: 2.4 } };
export default T => {
  let t = 0, open = 0, k = 0;
  return {
    begin() { t = open = k = 0; T.pose(0); T.warm('wingFold', 'sonicBoom', 'brakeOut', 'gliderPass'); }, end() { t = open = k = 0; T.pose(0); },
    press() { t = open = 0; T.pose(1); T.lend({ top: T.num('top', 1.45), thrust: 2, turn: 0.38, roll: 0.7, drag: 0.5 }); T.play('wingFold', { gain: 1, rate: 1.5 }); T.play('gliderPass', { gain: 0.9 }); T.game.rig?.punch?.(0.8); T.jolt(0.8, 170); },
    stop(why) { T.pose(0); if (why === 'down' || why === 'end') { T.lend(null); return; } open = t > 0.5 ? T.num('open', 3) : 0.01; T.lend({ turn: 1.65, roll: 1.35, drag: 0.4 }); T.play('wingFold', { gain: 1 }); T.play('brakeOut', { gain: 1, rate: 1.1 }); T.game.rig?.punch?.(-0.9); T.jolt(1, 240); },
    tick(dt, on) {
      k += clamp((on ? 1 : 0) - k, -dt * 4, dt * 4); const f = T.f;
      if (on) {
        t += dt; const most = 700; if (f.speed < most) f.speed = Math.min(most, f.speed + T.num('push', 90) * dt); if (Math.random() < dt * 9) T.game.haptics?.pulse?.(0.25, 0.4, 50);
        if (t > T.num('drops', 1.3)) for (const m of T.C.missiles) if (m.alive && !m.mine && m.target === PLAYER_TARGET && m.dir.dot(f.forward) > 0.3) { m.target = null; m.how = ''; m.max = 330; m.life = Math.min(m.life, 2.5); T.C.emit('evaded'); T.said('It fell behind', 'good'); }
      } else if (open > 0) { if (f.speed > 210) f.speed -= 130 * dt; if ((open -= dt) <= 0) T.lend(null); }
    },
    hud(hud) { if (k <= 0.02) return; const g = hud.g, y = hud.h / 2, r = Math.min(hud.w, hud.h) * 0.3; g.save(); g.globalAlpha = 0.7 * k; g.lineWidth = 2; g.strokeStyle = '#cfe6ff'; for (const s of [1, -1]) for (let i = 0; i < 3; i++) { const x = hud.w / 2 + s * (r + i * 12), l = (22 - i * 6) * (0.7 + 0.3 * Math.sin(T.now * 26 + i)); g.beginPath(); g.moveTo(x, y - l); g.lineTo(x, y + l); g.stroke(); } g.restore(); },
  };
};
