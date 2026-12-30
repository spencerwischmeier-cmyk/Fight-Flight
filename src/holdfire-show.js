// The bar of trust of "Hold Your Fire" (src/mission-holdyourfire.js): how far Fence Three believes him, high in the middle of his display while he flies up the line. Fetched with the mission; draws nothing else and nowhere else.
import { game, on } from './game.js';
const FONT = "600 12px 'Saira', system-ui, sans-serif", INK = 'rgba(246,236,218,0.95)', EDGE = 'rgba(8,10,14,0.55)'; let shown = 0, k9 = 1, then = 0;
on('hud', (hud, camera, now) => {
  const J = game.missions?.job, dt = Math.min(0.1, Math.max(0, (now ?? 0) - then)); then = now ?? 0; const up = J?.trust != null && J.phase === 0 && J.s > -2300 && !J.done0 && !game.takeoff?.on ? 1 : 0; shown += (up - shown) * Math.min(1, dt * 4); const g = hud?.g; if (!g || shown < 0.03 || hud.noPlan || hud.mapUp) return;
  const W = hud.w, H = hud.h, tall = H > W, w = Math.min(tall ? W - 150 : 240, W * 0.42), x = W / 2 - w / 2, y = tall ? H * 0.315 : Math.max(112, H * 0.285), k = Math.max(0, Math.min(1, J.trust / 100)); k9 += (k - k9) * Math.min(1, dt * 6); const bad = J.bad || k < 0.4, col = k < 0.4 ? '#ff7a5c' : J.bad ? '#ffc766' : '#8fe0b0';
  g.save(); g.globalAlpha = shown; g.fillStyle = EDGE; g.fillRect(x - 5, y - 17, w + 10, 27); g.font = FONT; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = INK; g.fillText('TRUST', x, y - 8); g.textAlign = 'right'; g.fillStyle = col; g.fillText({ fast: 'TOO FAST', high: 'HOLD 230 FT', off: 'BACK TO THE LINE', away: 'STRAIGHT ON', shot: 'DON\'T SHOOT' }[J.bad] ?? `${Math.round(k * 100)}%`, x + w, y - 8);
  g.fillStyle = 'rgba(246,236,218,0.20)'; g.fillRect(x, y + 1, w, 5); g.globalAlpha = shown * (bad ? 0.7 + 0.3 * Math.sin(then * 9) : 1); g.fillStyle = col; g.fillRect(x, y + 1, w * k9, 5); g.restore();
});
on('end', () => { shown = 0; k9 = 1; });
