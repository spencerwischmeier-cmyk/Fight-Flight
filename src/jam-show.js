// What the player is told about a jammer (the ARSENAL part's; the rules are in big-foes.js): its own mark, which says
// it is the one to hit; JAMMED over a chosen jet it hides; an arrow round the middle of the display to where it is
// when it is out of the picture; and on the radar a wedge of noise its way, over whatever the radar would have shown
// there. Drawn on the flat display, two dozen short strokes a frame, and only while a jammer flies.
import { on } from './game.js';
import { AMBER, EDGE } from './glare.js';

const INK = 'rgba(246,236,218,0.9)';
const FONT = '600 11px "Saira", system-ui, sans-serif';
const WEDGE = 0.5;                       // half as wide as this, either side of it (radians)
export const JAMMED = 'JAMMED', FIRST = 'JAMMER: HIT THIS FIRST';

// the dots of noise: the same scatter turned to a new place ten times a second, so nothing is made while it plays
const DOTS = Array.from({ length: 26 }, (_, i) => [((i * 0.618) % 1) * 2 - 1, Math.sqrt(((i * 0.371 + 0.13) % 1)), 1 + ((i * 7) % 3)]);

export function installJam(game, { label, radio }) {
  const { combat } = game;
  let told = 0, tell = 0, line = '', lineAt = -1;
  on('jam', j => {
    if (j) { tell = combat.now + 2.8; told = combat.now || 0.001; radio('mJammer', { pri: 5, every: 60, wait: 3, ttl: 9 }); }          // (once the notice of the wave itself has been read)
    else if (told) {
      told = tell = 0;
      game.toast?.('Jammer down: locks are back', 'good'); radio('mJamDown', { pri: 5, every: 20, wait: 0.8, ttl: 5 });
    }
  });
  on('hud', (hud, camera) => {
    const J = combat.jammer;
    if (tell && combat.now >= tell) { tell = 0; if (J) game.toast?.('Jammer: it hides the others. Hit it first', 'info'); }
    if (!J || !J.alive || combat.player.dead) return;
    const g = hud.g, w = hud.w, h = hud.h, blink = Math.floor(combat.now * 10);
    g.save();
    g.font = FONT; g.textBaseline = 'middle'; g.textAlign = 'center'; g.lineCap = 'butt';
    const t = combat.target;
    // the boxes of those it hides: two strokes of static through each, and the word over the chosen one
    g.strokeStyle = INK; g.lineWidth = 1.5;
    g.beginPath();
    for (const e of combat.enemies) {
      if (!e.alive || !e.jammed || !e.on || e.dist < combat.jamSee) continue;
      const s = e === t ? 15 : 10, k = ((blink + e.orbit * 9) % 5) / 5 * 2 - 1;
      g.moveTo(e.sx - s, e.sy + k * s); g.lineTo(e.sx + s, e.sy + k * s);
      g.moveTo(e.sx - s, e.sy - k * s * 0.6); g.lineTo(e.sx + s * 0.4, e.sy - k * s * 0.6);
    }
    g.stroke();
    if (t && t.on && combat.targetJammed) { g.fillStyle = AMBER; label(g, JAMMED, t.sx, t.sy + 34); }          // (under its distance: the jammer's own words go above)
    // the jammer: rings that spread from it, and what to do about it until it has been chosen
    const p = hud._project(J.pos, camera);
    if (p.on) {
      const r = 14 + (combat.now * 14) % 12;
      g.strokeStyle = AMBER; g.lineWidth = 1.5;
      g.beginPath(); g.arc(p.x, p.y, r, -0.7, 0.7); g.moveTo(p.x - r * 0.765, p.y + r * 0.644); g.arc(p.x, p.y, r, Math.PI - 0.7, Math.PI + 0.7); g.stroke();
      g.fillStyle = AMBER;       // (over it, or under it where a warning or the chosen target's own words are; short when neither has room for the long one)
      const long = J !== t || combat.now - told < 10, up = hud.room?.(p.x, p.y - 32, long ? 140 : 50, 14) ?? true;
      if (hud.tight > 0.5) { /* a missile is close: not now */ } else if (up || hud.room(p.x, p.y + 32, long ? 140 : 50, 14)) label(g, long ? FIRST : 'JAMMER', p.x, p.y + (up ? -32 : 32)); else if (!hud.word) label(g, 'JAMMER', p.x, p.y - 32);
    } else {
      // out of the picture: an arrow round the middle, with how far off it is
      const f = game.flight, dx = J.pos.x - f.pos.x, dy = J.pos.y - f.pos.y, dz = J.pos.z - f.pos.z;
      const x = dx * f.right.x + dy * f.right.y + dz * f.right.z, y = dx * f.up.x + dy * f.up.y + dz * f.up.z, a = Math.atan2(-y, x), R = Math.min(w, h) * 0.34;
      const ax = w / 2 + Math.cos(a) * R, ay = h / 2 + Math.sin(a) * R, c = Math.cos(a), s = Math.sin(a);
      g.beginPath(); g.moveTo(ax + c * 11, ay + s * 11); g.lineTo(ax - s * 6, ay + c * 6); g.lineTo(ax + s * 6, ay - c * 6); g.closePath();
      g.strokeStyle = EDGE; g.lineWidth = 3; g.stroke(); g.fillStyle = AMBER; g.fill();
      const km = Math.round(J.dist / 100);
      if (km !== lineAt) { lineAt = km; line = `JAMMER ${(km / 10).toFixed(1)} KM`; }          // (the words are made when they change, not every frame)
      label(g, line, Math.min(w - 52, Math.max(52, ax)), ay + (s > 0.5 ? -20 : 20));
    }
    // the radar (where hud.js says it is and as far as it reaches; from the pilot's seat it is a screen in the cockpit, and not drawn here)
    if (hud.view !== 'cockpit' && !hud.mapUp) {
      const { x: rx, y: ry, r: rr, range: RANGE } = hud.radar, f = game.flight;
      const fx = -Math.sin(f.heading), fz = -Math.cos(f.heading), dx = J.pos.x - f.pos.x, dz = J.pos.z - f.pos.z;
      const jx = (dx * -fz + dz * fx) / RANGE, jy = -(dx * fx + dz * fz) / RANGE, a = Math.atan2(jy, jx), far = Math.min(0.94, Math.hypot(jx, jy));
      g.beginPath(); g.moveTo(rx, ry); g.arc(rx, ry, rr - 1, a - WEDGE, a + WEDGE); g.closePath();
      g.fillStyle = 'rgba(30,34,38,0.86)'; g.fill();
      g.fillStyle = INK; g.globalAlpha = 0.65;
      const turn = (blink * 0.37) % 1;
      for (let i = 0; i < DOTS.length; i++) {
        const d = DOTS[i], u = ((d[0] + 1) / 2 + turn) % 1 * 2 - 1, v = Math.sqrt((d[1] * d[1] + turn * 1.7) % 1), q = a + u * WEDGE * 0.94;
        g.fillRect(rx + Math.cos(q) * v * (rr - 4) - 0.6, ry + Math.sin(q) * v * (rr - 4) - 0.6, d[2] * 1.2, 1.2);
      }
      g.globalAlpha = 1;
      const bx = rx + Math.cos(a) * far * rr, by = ry + Math.sin(a) * far * rr;
      g.strokeStyle = AMBER; g.fillStyle = AMBER; g.lineWidth = 1.5;
      g.beginPath(); g.arc(bx, by, 4 + (blink % 5) * 0.6, 0, 7); g.stroke(); g.beginPath(); g.arc(bx, by, 1.6, 0, 7); g.fill();
    }
    g.restore();
  });
}
