// What missions 41 to 43 draw on the display that no other does: the timetable of "The Timetable" (src/mission-timetable.js writes it, `table`): three lines, where a train comes out and in how many seconds, like the board in a station.
// Fetched as that mission begins, and it asks for nothing while another is flown.
import { game, on } from './game.js';
const FONT = "600 13px 'Saira', system-ui, sans-serif", SMALL = "600 10.5px 'Saira', system-ui, sans-serif", INK = 'rgba(255,250,240,0.96)', DIM = 'rgba(255,250,240,0.62)', AMBER = '#ffc766', GOOD = '#a8f0b0', CALM = '#a9d4ff';
const time = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
let shown = 0, then = 0, right = 0, top = 0, askT = 0;
// (at the right, under the round buttons and the lines of the mission, wherever they end on this screen: at the left the radio's words stand under the figures. Asked twice a second)
function place(now, hud) {
  if (now > askT || now < askT - 1) { askT = now + 0.5; const box = q => globalThis.document?.querySelector?.(q)?.getBoundingClientRect?.(), t = box('.tools'), o = box('#objective'); right = t?.width ? t.right : hud.w - 14; top = Math.max(t?.height ? t.bottom : 62, o?.height ? o.bottom : 0) + (hud.h > hud.w ? 42 : 7); }          // (upright the notices stand there first)
}
function board(hud, now) {
  const J = game.missions?.job, L = J?.table, g = hud.g; if (!L || !g) return; const dt = Math.min(0.1, Math.max(0, now - then)); then = now; const on = L.length > 0 && !game.missions?.run?.over; shown += ((on ? 1 : 0) - shown) * Math.min(1, dt * 6); if (shown < 0.02 || !L.length) return;
  const W = hud.w, w = Math.min(196, W * 0.52), row = 21, h = 20 + row * L.length + 5, x = (place(now, hud), right - w), y = top;
  g.save(); g.globalAlpha = shown; g.textBaseline = 'middle'; g.fillStyle = 'rgba(9,14,22,0.52)'; g.beginPath(); g.roundRect?.(x, y, w, h, 7); g.fill(); g.font = SMALL; g.textAlign = 'left'; g.fillStyle = DIM; g.fillText((L.head ?? 'Timetable'), x + 10, y + 11);
  L.forEach((r, i) => {
    const cy = y + 20 + row * (i + 0.5), soon = !r.now && !r.off && r.in < 10, col = r.off ? DIM : r.now ? GOOD : r.kind === 'ours' ? CALM : soon ? AMBER : INK; if (r.now) { g.fillStyle = 'rgba(120,230,150,0.16)'; g.fillRect(x + 4, cy - row / 2 + 1, w - 8, row - 2); }
    g.font = FONT; g.textAlign = 'left'; g.fillStyle = col; g.fillText(r.name, x + 10, cy); g.textAlign = 'right'; g.fillText(r.off ? 'cancelled' : r.now ? `now  ${time(r.left)}` : r.verb && r.in < 0.5 ? r.verb : time(r.in), x + w - 10, cy);
    if (r.off) { g.strokeStyle = DIM; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x + 9, cy); g.lineTo(x + 12 + g.measureText(r.name).width, cy); g.stroke(); }
  });
  g.restore();
}
on('hud', (hud, camera, now) => { if (game.missions?.job?.table) board(hud, now ?? 0); });
export const ready = true;
