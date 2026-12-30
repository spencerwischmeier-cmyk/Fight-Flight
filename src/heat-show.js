// What is seen of the heat (src/heat.js): one thin bar with one word, only while it matters; the picture shimmers; and at the top his wings smoke. Fetched the first time he gets warm; asks for nothing while there is no heat in the fight.
import { game, on } from './game.js';
const FONT = "600 12px 'Saira', system-ui, sans-serif", INK = 'rgba(255,250,240,0.96)', AMBER = '#ffc766', RED = '#ff5c4d', COOL = '#a9d4ff', EDGE = 'rgba(8,10,14,0.55)';
let shown = 0, then = 0, smokeT = 0, lent = false, side = 1;
function draw(hud, camera, now) {
  const H = game.combat?.heat, T = game.takeoff, dt = Math.min(0.1, Math.max(0, now - then)); then = now;
  // the shimmer: the last pass of the picture shakes all of it a little (as it does down a hot runway: src/takeoff.js, `haze`). Given back the moment there is none
  const k = H && !T?.on ? H.m : 0; if (T && !T.on) { if (k > 0.05) { T.haze = 0.0009 + 0.0021 * k * (0.5 + 0.5 * H.k); lent = true; } else if (lent) { T.haze = 0; lent = false; } }
  const g = hud?.g; if (!H || !g || game.combat.player.dead) { shown = 0; return; }
  if (H.k >= 0.98) { if ((smokeT -= dt) <= 0) { smokeT = 0.05; side = -side; const f = game.flight, C = game.combat, w = 5.2 * side, p = f.pos; C._spawn?.(Math.random() < 0.12 ? 'fire' : 'soot', (draw.v ??= p.clone()).copy(p).addScaledVector(f.right, w).addScaledVector(f.forward, -2), f.path?.x * f.speed * 0.4 || 0, 6, f.path?.z * f.speed * 0.4 || 0, 1.5, 0.8, 5); } }
  const want = H.k > 0.10 ? 1 : 0; shown += (want - shown) * Math.min(1, dt * 7); if (shown < 0.02) return;
  // (beside the small map on a wide screen, between it and the thumb; on a tall one under his aircraft, over the thumbs)
  const W = hud.w, h = hud.h, tall = h > W, S = hud.radar, wide = tall ? 150 : Math.min(150, W * 0.18), mid = tall || !S?.x ? W / 2 : S.x - Math.min(42, h * 0.11) - 16 - wide / 2, x = mid - wide / 2, y = Math.round(tall || !S?.y ? h * 0.635 : S.y + 5), hot = H.k > 0.68, col = H.k >= 1 ? RED : hot ? AMBER : H.hid ? INK : COOL, word = H.k >= 1 ? 'BURNING' : !H.hid ? 'COOLING' : hot ? 'TOO HOT' : 'HIDDEN';
  g.save(); g.globalAlpha = shown * (H.k >= 1 && now % 0.4 < 0.14 ? 0.55 : 1); g.fillStyle = EDGE; g.fillRect(x - 1.5, y - 1.5, wide + 3, 7); g.fillStyle = 'rgba(255,250,240,0.22)'; g.fillRect(x, y, wide, 4); g.fillStyle = col; g.fillRect(x, y, wide * H.k, 4);
  g.font = FONT; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.strokeStyle = EDGE; g.lineWidth = 3; g.lineJoin = 'round'; g.strokeText(word, mid, y - 6); g.fillStyle = col; g.fillText(word, mid, y - 6); g.restore();
}
on('hud', (hud, camera, now) => draw(hud, camera, now ?? 0)); on('end', () => { if (lent && game.takeoff) game.takeoff.haze = 0; lent = false; shown = 0; });
