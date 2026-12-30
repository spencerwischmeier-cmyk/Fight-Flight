// What his display shows of the Fences (src/fence.js): beside his own height the height THEY have of him, creeping after it; and the snow on the radar inside a belt (never blind). Fetched with the country (areas/charter-air.js).
import { game, on } from './game.js';
const FONT = "600 11px 'Saira', system-ui, sans-serif", INK = 'rgba(246,236,218,0.92)', RED = '#ff7a5c', AMBER = '#ffc766', EDGE = 'rgba(8,10,14,0.50)', SPAN = 260;      // (metres from the middle of the tape to its ends)
const DOTS = Array.from({ length: 26 }, (_, i) => [((i * 0.618) % 1) * 6.2832, Math.sqrt((i * 0.371 + 0.13) % 1), 1 + ((i * 7) % 3)]);
let shown = 0, snow = 0, then = 0;
export const strip = (w, h) => (h > w ? { x: w - 26, y: h * 0.40, r: Math.min(74, h * 0.10) } : { x: w * 0.5 + Math.min(210, w * 0.245), y: h * 0.46, r: Math.min(64, h * 0.17) });
function draw(hud, camera, now) {
  const F = game.combat?.fence, dt = Math.min(0.1, Math.max(0, now - then)), g = hud?.g; then = now; const P = game.combat?.player, up = F?.on && !P?.dead && !game.takeoff?.on && !hud?.noPlan && (F.seen || F.side === 'ours' && F.guns > 0) ? 1 : 0, noisy = F?.on && F.dist < 2600 && F.near && F.side !== 'ours' && !P?.dead ? 1 : 0;
  shown += (up - shown) * Math.min(1, dt * 5); snow += (noisy - snow) * Math.min(1, dt * 3); if (!g || hud.mapUp) return; g.save();
  const S = hud.radar; if (snow > 0.03 && hud.view !== 'cockpit' && S?.r) { const step = Math.floor(now * 10), turn = (step * 0.37) % 1; g.fillStyle = INK; g.globalAlpha = 0.42 * snow; for (const d of DOTS) { const a = d[0] + turn * 5, r = Math.sqrt((d[1] * d[1] + turn * 1.7) % 1) * (S.r - 4); g.fillRect(S.x + Math.cos(a) * r, S.y + Math.sin(a) * r, d[2], 1.2); } }
  if (shown > 0.03 && F?.their != null) {
    const q = strip(hud.w, hud.h), ours9 = F.side === 'ours', span = ours9 ? 700 : SPAN, d = Math.max(-1, Math.min(1, (F.their - P.pos.y) / span)), y = q.y - d * q.r, ours = F.side === 'ours', near = Math.abs(F.their - P.pos.y) < 52, hot = ours ? '#8fe0b0' : near ? RED : AMBER, k = shown;
    g.globalAlpha = 0.85 * k; g.fillStyle = EDGE; g.fillRect(q.x - 3, q.y - q.r, 6, 2 * q.r); g.strokeStyle = INK; g.lineWidth = 1; g.beginPath(); for (let i = -4; i <= 4; i++) { const w = i % 2 ? 4 : 7; g.moveTo(q.x - w, q.y + i * q.r / 4); g.lineTo(q.x + w, q.y + i * q.r / 4); } g.stroke();
    // (the band in which they hit him, round his own height)
    if (!ours) { g.globalAlpha = 0.22 * k; g.fillStyle = hot; g.fillRect(q.x - 11, q.y - q.r * 52 / SPAN, 22, 2 * q.r * 52 / SPAN); }
    g.globalAlpha = k; g.fillStyle = INK; g.beginPath(); g.moveTo(q.x - 9, q.y); g.lineTo(q.x - 17, q.y - 5); g.lineTo(q.x - 17, q.y + 5); g.closePath(); g.fill();
    if (ours && F.heights) { g.globalAlpha = k; g.fillStyle = RED; for (const v of F.heights) { const e = Math.max(-1, Math.min(1, (v - P.pos.y) / span)), yy = q.y - e * q.r; g.beginPath(); g.moveTo(q.x + 3, yy); g.lineTo(q.x + 11, yy - 5); g.lineTo(q.x + 11, yy + 5); g.closePath(); g.fill(); } }          // (where the bombers fly)
    g.strokeStyle = hot; g.lineWidth = near && !ours ? 3 : 2; g.beginPath(); g.moveTo(q.x - 12, y); g.lineTo(q.x + 14, y); g.stroke(); g.font = FONT; g.textBaseline = 'middle'; g.textAlign = hud.h > hud.w ? 'right' : 'left'; const word = ours ? 'YOUR GUNS' : 'THEIR AIM', tx = hud.h > hud.w ? q.x - 20 : q.x + 18, l = g.measureText(word).width; g.fillStyle = EDGE; g.fillRect((hud.h > hud.w ? tx - l : tx) - 3, y - 8, l + 6, 16); g.fillStyle = hot; g.fillText(word, tx, y + 0.5);
  }
  g.restore();
}
on('hud', (hud, camera, now) => draw(hud, camera, now ?? 0)); on('end', () => { shown = snow = 0; });
