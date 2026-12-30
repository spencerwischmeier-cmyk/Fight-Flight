// What "House Call" draws on the display that no other mission does: five little thermometers (src/mission-housecall.js, `tubes`), one for each hole, that fill as they're dropped; and once all five are in, they rise and fall
// together, every nine seconds. Fetched as that mission begins; it asks for nothing while another is flown.
import { game, on } from './game.js';
const INK = 'rgba(255,250,240,0.92)', DIM = 'rgba(255,250,240,0.34)', RED = '#ff6b45', BACK = 'rgba(9,14,22,0.46)';
let shown = 0, then = 0, right = 0, top = 0, askT = 0;
function place(now, hud) { if (now > askT || now < askT - 1) { askT = now + 0.5; const box = q => globalThis.document?.querySelector?.(q)?.getBoundingClientRect?.(), t = box('.tools'), o = box('#objective'); right = t?.width ? t.right : hud.w - 14; top = Math.max(t?.height ? t.bottom : 62, o?.height ? o.bottom : 0) + (hud.h > hud.w ? 66 : 8); } }
on('hud', (hud, camera, now = 0) => {
  const J = game.missions?.job, T = J?.tubes, g = hud?.g; if (!T || !g) return; const dt = Math.min(0.1, Math.max(0, now - then)); then = now; shown += ((game.missions.run?.over ? 0 : 1) - shown) * Math.min(1, dt * 5); if (shown < 0.02) return; place(now, hud);
  const n = T.length, step = 19, w = n * step + 10, h = 47, x0 = right - w, y0 = top, breath = J.all ? 0.13 * Math.sin((J.t ?? now) * 6.2832 / 9) : 0; g.save(); g.globalAlpha = shown; g.fillStyle = BACK; g.beginPath(); g.roundRect?.(x0, y0, w, h, 7); g.fill();
  T.forEach((q, i) => {
    const x = x0 + 5 + step * (i + 0.5), y = y0 + 6, l = 26, r = 5.2, k = Math.max(0, Math.min(1, q.k + (q.k > 0.05 ? breath : 0))), on = q.to > 0; g.lineWidth = 1.2; g.strokeStyle = on ? INK : DIM; g.beginPath(); g.moveTo(x - 2.6, y + l); g.lineTo(x - 2.6, y + 2.6); g.arc(x, y + 2.6, 2.6, Math.PI, 0); g.lineTo(x + 2.6, y + l); g.stroke(); g.beginPath(); g.arc(x, y + l + r - 1, r, -1.05, Math.PI + 1.05); g.stroke();
    if (on) { g.fillStyle = RED; g.beginPath(); g.arc(x, y + l + r - 1, r - 1.6, 0, 6.3); g.fill(); g.fillRect(x - 1.3, y + 3 + (l - 1) * (1 - k), 2.6, (l + 1) * k + 2); }
  });
  g.restore();
});
