// What missions 31 to 35 draw on the display that no other does: the finder of the camera in "Under the Edge" and the three pictures he takes with it (true ones, out of the picture on the screen as the shutter goes).
// Fetched as such a mission begins (src/mission-under.js), and it asks for nothing while none is flown.
import { game, on } from './game.js';
import * as THREE from 'three';
const _p = new THREE.Vector3(), clamp = (x, a, b) => (x < a ? a : x > b ? b : x), FONT = "600 13px 'Saira', system-ui, sans-serif", SMALL = "600 11px 'Saira', system-ui, sans-serif", INK = 'rgba(255,250,240,0.95)', AMBER = '#ffc766', GOOD = '#a8f0b0';
const prints = []; let last = null, whose = null, flash = 0, box = 1, then = 0;
const word = (g, t, x, y, col = INK) => { g.lineJoin = 'round'; g.lineWidth = 3.5; g.strokeStyle = 'rgba(8,10,8,0.62)'; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); };

// The picture itself: what is in the finder, from the canvas that has just been drawn (in the same turn: it is empty afterwards)
function take(hud, x, y, w, h, snap) {
  const from = game.renderer?.domElement; if (!from || typeof document === 'undefined') return; const c = document.createElement('canvas'); c.width = 264; c.height = 176; const g = c.getContext('2d'), k = from.width / hud.w; if (!g) return;
  try { g.drawImage(from, clamp(x * k, 0, from.width - 8), clamp(y * k, 0, from.height - 8), w * k, h * k, 0, 0, c.width, c.height); } catch (e) { return; } prints.push({ c, name: snap.name, at: snap.now, turn: [-0.05, 0.035, -0.02][prints.length % 3] });
}
function finder(hud, camera, now) {
  const J = game.missions?.job, F = J?.frame; if (J !== whose) { whose = J; prints.length = 0; last = J?.snap ?? null; box = 1; } if (!F) return; const g = hud.g, W = hud.w, H = hud.h, fl = game.flight, dt = clamp(now - then, 0, 0.1); then = now;
  const tall = H > W, h0 = tall ? W * 0.44 : H * 0.42, w0 = h0 * 1.5, n = hud._project(_p.copy(fl.pos).addScaledVector(fl.forward, 1500), camera), cx = clamp(n.x ?? W / 2, w0 * 0.6, W - w0 * 0.6), cy = clamp(n.y ?? H / 2, h0 * 0.62, H - h0 * 0.62);
  if (J.snap && J.snap !== last) { last = J.snap; last.now = now; flash = 1; take(hud, cx - w0 * 0.36, cy - h0 * 0.36, w0 * 0.72, h0 * 0.72, last); }
  g.save(); g.textAlign = 'center'; g.textBaseline = 'middle';
  if (F.on && !game.combat?.player?.dead) {
    const hold = F.why === 'Hold it'; box += ((hold ? 0.72 - 0.0 * F.k : 1) - box) * Math.min(1, dt * 7); const w = w0 * box, h = h0 * box, a = w * 0.17, x = cx - w / 2, y = cy - h / 2, col = hold ? GOOD : INK;
    for (const [wide, c] of [[4.5, 'rgba(8,10,8,0.45)'], [1.8, col]]) { g.lineWidth = wide; g.strokeStyle = c; g.beginPath(); for (const [px, py, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x + w, y + h, -1, -1], [x, y + h, 1, -1]]) { g.moveTo(px + a * sx, py); g.lineTo(px, py); g.lineTo(px, py + a * sy); } g.stroke(); }
    if (F.k > 0) { g.fillStyle = 'rgba(8,10,8,0.5)'; g.fillRect(x, y + h + 6, w, 5); g.fillStyle = GOOD; g.fillRect(x, y + h + 6, w * F.k, 5); }
    g.font = FONT; if (F.name) word(g, F.name, cx, y - 11); word(g, F.why, cx, y + h + 22, hold ? GOOD : AMBER); g.font = SMALL; word(g, `${J.taken.length} / 3`, x + w - 18, y + 12, INK);
    // where it is, when it is not in the frame: a tick on the frame's edge toward it
    if (!hold && F.name) { const p = hud._project(F.at, camera), dx = (p.x ?? cx) - cx, dy = (p.y ?? cy) - cy, l = Math.hypot(dx, dy); if (l > w * 0.5) { const ux = dx / l, uy = dy / l, r = Math.min(w / 2 / Math.max(Math.abs(ux), 1e-3), h / 2 / Math.max(Math.abs(uy), 1e-3)) + 9; g.fillStyle = AMBER; g.beginPath(); g.moveTo(cx + ux * (r + 9), cy + uy * (r + 9)); g.lineTo(cx + ux * r - uy * 6, cy + uy * r + ux * 6); g.lineTo(cx + ux * r + uy * 6, cy + uy * r - ux * 6); g.fill(); } }
  }
  if (flash > 0) { g.fillStyle = `rgba(255,255,255,${(0.85 * flash * flash).toFixed(3)})`; g.fillRect(0, 0, W, H); flash = Math.max(0, flash - dt * 4.2); }
  // the prints: each for four seconds at the side as it is taken; all of them at the end
  const over = !!game.missions?.run?.over, size = Math.min(tall ? W * 0.3 : W * 0.17, 150), ph = size * 0.667; let i = 0;
  for (const p of prints) { const t = now - p.at, up = over ? 1 : t < 0 ? 0 : t < 4.4 ? Math.min(1, t * 3.2, (4.4 - t) * 3) : 0; const k = i++; if (up <= 0) continue; const x = over ? W / 2 + (k - 1) * (size + 16) : (tall ? 16 : W * 0.13) + size / 2 - (1 - up) * size * 1.6, y = over ? H * (tall ? 0.66 : 0.72) : H * (tall ? 0.3 : 0.42);
    g.save(); g.translate(x, y); g.rotate(p.turn); g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 9; g.fillStyle = '#f3efe4'; g.fillRect(-size / 2 - 5, -ph / 2 - 5, size + 10, ph + 24); g.shadowBlur = 0; g.drawImage(p.c, -size / 2, -ph / 2, size, ph); g.font = SMALL; g.fillStyle = '#3b382f'; g.fillText(p.name, 0, ph / 2 + 10); g.restore(); }
  g.restore();
}
on('hud', (hud, camera, now) => { if (game.missions?.job?.frame) finder(hud, camera, now ?? 0); });
export const ready = true;
