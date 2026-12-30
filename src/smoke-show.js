// What missions 56 and 58 (and whoever flies under falling rocks) see on the display that no other mission has: the mountain's clock, the rings where rocks come down, and in the dark the marks of where somebody was when it last flashed.
// Fetched as such a mission begins, and it asks for nothing while another is flown.
//   job.dial    { left (s), of (s), word }          the clock (src/mission-onthehour.js)
//   job.ghosts  [{ x, y, z, fx, fz, k (1 fresh, 0 gone), name }]   where they were (src/mission-drylightning.js)
//   job.charge  { k (0 to 1), me (true: he is the highest), next }   how near the next stroke is, and whom it'll take
import { game, on } from './game.js';
import { near } from './eruption.js';
const BIG = "700 19px 'Saira', system-ui, sans-serif", SMALL = "600 10.5px 'Saira', system-ui, sans-serif", INK = 'rgba(255,250,240,0.96)', DIM = 'rgba(255,250,240,0.62)', AMBER = '#ffc766', RED = '#ff6a4d', ICE = '#bcd6ff';
let shown = 0, then = 0, right = 0, top = 0, askT = 0, jump = 0, was = 0;
// (at the right, under the round buttons and the lines of the mission, as the timetable of act 5 stands)
function place(now, hud) {
  if (now > askT || now < askT - 1) { askT = now + 0.5; const box = q => globalThis.document?.querySelector?.(q)?.getBoundingClientRect?.(), t = box('.tools'), o = box('#objective'); right = t?.width ? t.right : hud.w - 14; top = Math.max(t?.height ? t.bottom : 62, o?.height ? o.bottom : 0) + (hud.h > hud.w ? 42 : 7); }
}
function dial(hud, J, now, dt) {
  const D = J.dial, g = hud.g; if (D) { if (D.left < was - 3 || D.left > was + 3) jump = 1; was = D.left; } jump = Math.max(0, jump - dt * 0.8); shown += ((D && !game.missions?.run?.over ? 1 : 0) - shown) * Math.min(1, dt * 6); if (shown < 0.02 || !D) return; place(now, hud);
  const r = hud.h > hud.w ? 34 : Math.min(33, hud.h * 0.082), x = right - r - 4, y = top + r + 2, left = D.left, col = left < 4 ? RED : left < 11 ? AMBER : INK, beat = left < 10.5 ? 1 + 0.07 * Math.max(0, 1 - (left % 1 < 0.5 ? 0.5 - (left % 1) : 1.5 - (left % 1)) * 3) : 1 + 0.12 * jump;
  g.save(); g.globalAlpha = shown; g.translate(x, y); g.scale(beat, beat); g.fillStyle = 'rgba(9,14,22,0.58)'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
  // what is left of the round, running out clockwise from the top
  const k = Math.min(1, left / Math.max(1, D.of)); g.lineWidth = 4.5; g.strokeStyle = 'rgba(255,250,240,0.20)'; g.beginPath(); g.arc(0, 0, r - 4, 0, 7); g.stroke(); g.strokeStyle = col; g.lineCap = 'round'; if (k > 0.004) { g.beginPath(); g.arc(0, 0, r - 4, -Math.PI / 2, -Math.PI / 2 + 6.2832 * k); g.stroke(); }
  // a mountain, and what comes out of it
  const m = r * 0.40, my = -r * 0.10; g.fillStyle = left < 4 ? RED : DIM; g.beginPath(); g.moveTo(-m, my); g.lineTo(-m * 0.22, my - m * 0.95); g.lineTo(m * 0.22, my - m * 0.95); g.lineTo(m, my); g.closePath(); g.fill();
  g.font = BIG; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(String(Math.ceil(left)), 0, r * 0.32); g.restore();
  if (D.word) { g.save(); g.globalAlpha = shown; g.font = SMALL; g.textAlign = 'right'; g.textBaseline = 'middle'; const w = g.measureText(D.word).width; g.fillStyle = 'rgba(9,14,22,0.52)'; g.beginPath(); g.roundRect?.(x - r - w - 13, y - 9, w + 12, 18, 6); g.fill(); g.fillStyle = D.word === 'EARLY' ? RED : DIM; g.fillText(D.word, x - r - 7, y + 0.5); g.restore(); }
}
// where rocks come down near him: a ring on the ground, and in it one that closes until it lands
const P = { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } };
function rocks(hud, V, camera) {
  const g = hud.g, me = game.flight?.pos; if (!me || !V.bombs.length || game.missions?.run?.over || !game.started) return; let n = 0; const list = near1; list.length = 0;
  for (const b of V.bombs) { if (b.fell || V.t < b.t0) continue; const d = Math.hypot(near(b.x1 - me.x), near(b.z1 - me.z)); if (d < 2600 && b.t1 - V.t < 14) list.push(b); } list.sort((a, b) => a.t1 - b.t1);
  for (const b of list) {
    if (n++ > 5) break; const left = b.t1 - V.t, x = me.x + near(b.x1 - me.x), z = me.z + near(b.z1 - me.z), k = Math.min(1, left / 12), c = hud._project(V3.set(x, b.y1 + 3, z), camera); if (!c.on) continue; const cx = c.x, cy = c.y; void cx; void cy;
    g.save(); g.strokeStyle = left < 4 ? RED : AMBER; g.lineWidth = left < 4 ? 2.6 : 1.8; g.globalAlpha = 0.9 * Math.min(1, (14 - left) * 0.7);
    for (const r of [b.blast * 0.8, b.blast * 0.8 * k]) { g.beginPath(); let on1 = true; for (let i = 0; i <= 20; i++) { const a = i / 20 * 6.2832, q = hud._project(V3.set(x + Math.cos(a) * r, b.y1 + 3, z + Math.sin(a) * r), camera); if (!q.front) { on1 = false; break; } if (i) g.lineTo(q.x, q.y); else g.moveTo(q.x, q.y); } if (on1) g.stroke(); }
    g.restore();
  }
}
const near1 = []; let V3 = P;
// a corner box that isn't there any more: where he was, and which way he was going
function ghosts(hud, L, camera) {
  const g = hud.g, me = game.flight?.pos; if (!me || !L.length || game.missions?.run?.over) return;
  for (const q of L) {
    if (q.k <= 0.02) continue; const x = me.x + near(q.x - me.x), z = me.z + near(q.z - me.z), c = hud._project(V3.set(x, q.y, z), camera), on1 = c.on, cx = c.x, cy = c.y, d = Math.hypot(x - me.x, q.y - me.y, z - me.z); if (!on1) { edge(hud, x, q.y, z, q.k, camera); continue; }
    const f = hud._project(V3.set(x + q.fx * d * 0.09, q.y, z + q.fz * d * 0.09), camera), s = 11 + 7 * (1 - q.k); g.save(); g.globalAlpha = 0.25 + 0.75 * q.k; g.strokeStyle = ICE; g.fillStyle = ICE; g.lineWidth = 1.9; g.setLineDash([5, 4]);
    g.beginPath(); g.moveTo(cx, cy - s); g.lineTo(cx + s, cy); g.lineTo(cx, cy + s); g.lineTo(cx - s, cy); g.closePath(); g.stroke(); g.setLineDash([]);
    if (f.on) { const ax = f.x - cx, ay = f.y - cy, l = Math.hypot(ax, ay); if (l > 3) { const ux = ax / l, uy = ay / l, m = Math.min(34, Math.max(20, l)); g.beginPath(); g.moveTo(cx + ux * s, cy + uy * s); g.lineTo(cx + ux * (s + m), cy + uy * (s + m)); g.stroke(); g.beginPath(); g.moveTo(cx + ux * (s + m + 6), cy + uy * (s + m + 6)); g.lineTo(cx + ux * (s + m) - uy * 4.5, cy + uy * (s + m) + ux * 4.5); g.lineTo(cx + ux * (s + m) + uy * 4.5, cy + uy * (s + m) - ux * 4.5); g.closePath(); g.fill(); } }
    g.font = SMALL; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`${(d / 1000).toFixed(1)} km`, cx, cy + s + 10); g.restore();
  }
}
// out of the picture: an arrow at its edge, the way to turn
function edge(hud, x, y, z, k, camera) {
  const g = hud.g, e = camera.matrixWorld.elements, dx = x - e[12], dy = y - e[13], dz = z - e[14], rx = dx * e[0] + dy * e[1] + dz * e[2], ry = dx * e[4] + dy * e[5] + dz * e[6], l = Math.hypot(rx, ry) || 1, ux = rx / l, uy = -ry / l, R = Math.min(hud.w, hud.h) * 0.36, cx = hud.w / 2 + ux * R, cy = hud.h / 2 + uy * R;
  g.save(); g.globalAlpha = 0.2 + 0.7 * k; g.fillStyle = ICE; g.beginPath(); g.moveTo(cx + ux * 11, cy + uy * 11); g.lineTo(cx - uy * 6, cy + ux * 6); g.lineTo(cx + uy * 6, cy - ux * 6); g.closePath(); g.fill(); g.restore();
}
// the charge in the air: a bar that fills, and a word: who the next stroke goes for
function charge(hud, C, now, dt) {
  const g = hud.g; charged += ((game.missions?.run?.over ? 0 : 1) - charged) * Math.min(1, dt * 5); if (charged < 0.02) return; place(now, hud); const w = Math.min(150, hud.w * 0.36), h = 36, x = right - w, y = top, hot = C.me, col = hot ? RED : ICE, blink = hot && C.k > 0.6 ? 0.65 + 0.35 * Math.sin(now * 14) : 1;
  g.save(); g.globalAlpha = charged; g.fillStyle = 'rgba(9,14,22,0.55)'; g.beginPath(); g.roundRect?.(x, y, w, h, 7); g.fill(); if (hot) { g.strokeStyle = RED; g.globalAlpha = charged * blink; g.lineWidth = 1.6; g.stroke(); }
  g.font = SMALL; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = col; g.fillText(hot ? 'YOU\'RE THE HIGHEST' : 'THEY\'RE HIGHER', x + 26, y + 12); bolt(g, x + 14, y + 13, col);
  g.fillStyle = 'rgba(255,250,240,0.2)'; g.fillRect(x + 10, y + 24, w - 20, 5); g.fillStyle = col; g.fillRect(x + 10, y + 24, (w - 20) * Math.min(1, C.k), 5); g.restore();
}
let charged = 0;
const bolt = (g, x, y, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(x + 2, y - 8); g.lineTo(x - 5, y + 1); g.lineTo(x - 0.5, y + 1); g.lineTo(x - 2, y + 8); g.lineTo(x + 5, y - 1.5); g.lineTo(x + 0.5, y - 1.5); g.closePath(); g.fill(); };
on('hud', (hud, camera, now = 0) => {
  const J = game.missions?.job, V = game.scenery?.volcano; if (!V || !hud.g) return; const dt = Math.min(0.1, Math.max(0, now - then)); then = now; if (V3 === P && game.flight?.pos?.clone) V3 = game.flight.pos.clone();
  rocks(hud, V, camera); if (J?.dial || shown > 0.02) dial(hud, J ?? {}, now, dt); if (J?.ghosts) ghosts(hud, J.ghosts, camera); if (J?.charge) charge(hud, J.charge, now, dt); else charged = 0;
});
