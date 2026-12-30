// What is seen and heard of the Hush (src/hush.js): the radar is full of noise, one short word beside it, and a crackle. Fetched the first time a quarter goes dark; draws nothing while he is not in one.
import { game, on } from './game.js';
const FONT = "600 12px 'Saira', system-ui, sans-serif", INK = 'rgba(246,236,218,0.92)', AMBER = '#ffc766', EDGE = 'rgba(8,10,14,0.55)';
// (the same scatter turned to a new place ten times a second: nothing is made while it plays)
const DOTS = Array.from({ length: 34 }, (_, i) => [((i * 0.618) % 1) * 6.2832, Math.sqrt((i * 0.371 + 0.13) % 1), 1 + ((i * 7) % 3)]);
let shown = 0, then = 0;
function draw(hud, camera, now) {
  const H = game.combat?.hush, dt = Math.min(0.1, Math.max(0, now - then)); then = now; const k = H && !game.takeoff?.on && !game.combat.player.dead ? H.k : 0; { const L = game.scenery?.heard; if (L) L.hush = k; }
  const g = hud?.g; if (!g || k < 0.02) { shown = 0; return; } shown += (k - shown) * Math.min(1, dt * 8);
  if (hud.noPlan) return; const W = hud.w, h = hud.h, tall = h > W, S = hud.radar; g.save();
  if (hud.view !== 'cockpit' && !hud.mapUp && S?.r) {
    const step = Math.floor(now * 10), turn = (step * 0.37) % 1; g.beginPath(); g.arc(S.x, S.y, S.r - 1, 0, 7); g.globalAlpha = 0.82 * shown; g.fillStyle = 'rgba(24,27,31,0.92)'; g.fill();
    g.fillStyle = INK; g.globalAlpha = 0.6 * shown; for (const d of DOTS) { const a = d[0] + turn * 5, r = Math.sqrt((d[1] * d[1] + turn * 1.7) % 1) * (S.r - 4); g.fillRect(S.x + Math.cos(a) * r, S.y + Math.sin(a) * r, d[2], 1.2); }
    const y = S.y - S.r + ((now * 0.55) % 1) * 2 * S.r, w = Math.sqrt(Math.max(0, S.r * S.r - (y - S.y) ** 2)) - 2; if (w > 0) { g.globalAlpha = 0.35 * shown; g.fillRect(S.x - w, y, 2 * w, 1.5); }
  }
  // (the word: for the first seconds in it, and whenever he tries for a lock that cannot come)
  const try1 = game.combat.targetDark && game.combat.target?.dist < 2600, word = H.long < 4 && H.on ? 'NO RADAR' : try1 ? 'GUNS ONLY' : ''; if (word) {
    const wide = tall ? 150 : Math.min(150, W * 0.18), mid = tall || !S?.x ? W / 2 : S.x - Math.min(42, h * 0.11) - 16 - wide / 2, y = Math.round(tall || !S?.y ? h * 0.635 : S.y + 5);
    g.globalAlpha = shown; g.font = FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; const l = g.measureText(word).width / 2 + 9; g.fillStyle = EDGE; g.fillRect(mid - l, y - 11, 2 * l, 21); g.strokeStyle = AMBER; g.lineWidth = 1.2; g.strokeRect(mid - l, y - 11, 2 * l, 21); g.fillStyle = AMBER; g.fillText(word, mid, y + 0.5); }
  g.restore();
}
on('hud', (hud, camera, now) => draw(hud, camera, now ?? 0)); on('end', () => { shown = 0; const L = game.scenery?.heard; if (L) L.hush = 0; });
