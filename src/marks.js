// The marks that were missing on the flat display:
// the great ships (the Nightwharf, the Ironwake): the ship's name over her while she is far off; close up a shape for each
// kind of part and one of each kind named, the one nearest the nose, so sixteen parts are read in five words;
// a wingman's target: a small blue dart by its box, so two pilots do not shoot at the same jet;
// the hideout's gates: posts at the mouth, SHUT (and how many posts must go first) or OPEN and for how long.
// All of it asks for room (hud.room) and is left out where there is none.
import { on } from './game.js';
import { MOUTH, GATES } from './hideout-gates.js';
import { AMBER, EDGE, lineOf } from './glare.js';

const INK = '#fff6e6', BLUE = '#7fc4ff', SMALL = '600 11px "Saira", system-ui, sans-serif', FONT = '600 11px "Saira", system-ui, sans-serif';
const TENTHS = Array.from({ length: 160 }, (_, i) => (i / 10).toFixed(1)), miles = m => TENTHS[Math.min(159, Math.round(m / 185.2))];
const OPEN = Array.from({ length: 31 }, (_, i) => `OPEN ${i} S`), CLEAR = Array.from({ length: 12 }, (_, i) => (i === 1 ? 'ONE POST FIRST' : `${i} POSTS FIRST`));
const CORNERS = [0, 1, 2, 3].map(i => [i & 1 ? MOUTH.w : -MOUTH.w, i & 2 ? MOUTH.h : 0, 0]);          // (the gates' mouth: the feet, then the top)
const KINDS = ['core', 'engine', 'launcher', 'radar', 'turret'];          // in order of worth: whose name goes in first

// The carrier on the radar, bow up (her angled deck gives her the bulge to port); and the colour of a thing under water
const HULL = [[0, -7], [2.2, -4], [2.4, 6], [-2.2, 6], [-3.6, 1], [-2.2, -4]], DEEP = '#9fd8d0';

// One small shape for each kind of part, added to the path being drawn: a ring for an engine, a big one for the core, an
// arrowhead for a launcher, a ring with a dot for a radar and a square for a turret (the radar's own shapes for a site).
function shape(g, kind, x, y) {
  if (kind === 'core') { g.moveTo(x + 7, y); g.arc(x, y, 7, 0, 6.3); }
  else if (kind === 'engine') { g.moveTo(x + 3.6, y); g.arc(x, y, 3.6, 0, 6.3); }
  else if (kind === 'launcher') { g.moveTo(x, y - 4.2); g.lineTo(x + 3.8, y + 3.4); g.lineTo(x - 3.8, y + 3.4); g.closePath(); }
  else if (kind === 'radar') { g.moveTo(x + 4, y); g.arc(x, y, 4, 0, 6.3); g.moveTo(x + 0.8, y); g.arc(x, y, 0.8, 0, 6.3); }
  else g.rect(x - 2.6, y - 2.6, 5.2, 5.2);
}

export function installPartMarks(game, { label }) {
  const { combat } = game, named = {}, off = {}, spots = [0, 1, 2, 3].map(() => combat.player.pos.clone()), list = [], byHeight = (a, b) => a.sy - b.sy;
  let look = 0, seen = true;
  const stroke = lineOf;

  function ship(hud, F, camera) {
    const g = hud.g, t = combat.target, great = game.boss?.shows?.(F) ? game.boss : null;
    let any = false, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const k of KINDS) named[k] = null;
    g.beginPath();
    for (const e of F.slots) {
      if (!e.alive || !e.on) continue;
      if ((great || F.dist > 5000) && e !== t) continue;          // (a boss: nothing over it but the one part he is aiming at. It is to be looked at)
      const x = e.sx, y = e.sy, k = e.fort.kind;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      if (e === t) continue;
      any = true; shape(g, k, x, y);
      const d = Math.hypot(x - hud.w / 2, y - hud.h / 2);
      if (k in named && (!named[k] || d < off[k])) { named[k] = e; off[k] = d; }
    }
    if (any) {
      g.globalAlpha = 0.9; stroke(g, INK, 1.3); g.globalAlpha = 1;
      const over = t?.alive && t.own === F ? t.fort.kind : '';          // (the chosen part has its name already)
      list.length = 0;
      for (const k of KINDS) if (named[k] && k !== over) list.push(named[k]);
      list.sort(byHeight);
      g.font = SMALL; g.fillStyle = INK;
      // (close by, each name beside its part; further off, with the parts crowded together, in a column beside the ship with a
      // hair line from each name to its part)
      const near = x1 - x0 > 230, left = x0 - 86 > hud.w * 0.2, x = left ? x0 - 22 : x1 + 22;
      let y = (y0 + y1) / 2 - (list.length - 1) * 6.5;
      g.textAlign = near || !left ? 'left' : 'right';
      if (!near) {
        g.beginPath();
        for (let i = 0; i < list.length; i++) { const e = list[i], ty = y + i * 13; g.moveTo(x + (left ? 3 : -3), ty); g.lineTo(e.sx + (left ? -6 : 6), e.sy); }
        g.strokeStyle = INK; g.lineWidth = 0.8; g.globalAlpha = 0.55; g.stroke(); g.globalAlpha = 1;
      }
      for (const e of list) {
        const w = e.k.tag, wide = w.length * 6.2 + 4;
        if (!near) { hud.claim(x + (left ? -wide : wide) / 2, y, wide, 12); label(g, w, x, y); y += 13; }
        else if (hud.room(e.sx + 9 + wide / 2, e.sy, wide, 11)) label(g, w, e.sx + 9, e.sy);
      }
    }
    // (far off she is a dark shape among the clouds: her name over her, and how far)
    const d = F.pos.distanceTo(combat.player.pos);
    if (d < 2600 || d > 22000 || (great && t?.alive && t.own === F)) return;          // (a boss has its name over its bar)
    const p = hud._project(spots[0].copy(F.pos).setY(F.pos.y + (F.S.reach ?? 150) * 0.35), camera);
    if (!p.on || p.y > hud.sill()) return;
    const name = F.tagUp ??= F.S.name.replace(/^The /, '').toUpperCase(), y = p.y - 24;
    g.font = FONT; g.textAlign = 'center'; g.fillStyle = INK;
    if (hud.room(p.x, y, name.length * 7.5, 13)) { label(g, name, p.x, y); if (!(t?.alive && t.own === F) && hud.room(p.x, y - 13, 26, 11)) label(g, miles(d), p.x, y - 13); }
  }

  // Who a friend has gone after: a blue dart at the top corner of the box, pointing in
  function claimed(hud) {
    const g = hud.g;
    let n = 0;
    for (const f of combat.friends) {
      const e = f.alive && !f.home ? f.target : null;
      if (!e?.alive || !e.on || e.dist > 9000) continue;
      const s = e === combat.target ? 17 : 11, x = e.sx - s, y = e.sy - s;
      if (!n++) g.beginPath();
      g.moveTo(x + 1.5, y + 1.5); g.lineTo(x - 7, y - 1.5); g.lineTo(x - 1.5, y - 7); g.closePath();
    }
    if (n) { g.strokeStyle = EDGE; g.lineWidth = 2.5; g.stroke(); g.fillStyle = BLUE; g.fill(); }
  }

  function gates(hud, H, camera) {
    if (!H.on || H.torn || !H.ship?.alive || H.ship.kind !== 'dock' || !(H.dist < 5200)) return;
    const g = hud.g, now = combat.now;
    // (the four corners of the mouth on the screen; land between is looked for three times a second)
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < 4; i++) {
      const p = hud._project(H._world(CORNERS[i], spots[i]), camera);
      if (!p.front) return;
      x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y);
    }
    const cx = (x0 + x1) / 2, w = Math.max(8, (x1 - x0) / 2 + 3), foot = Math.max(y1, (y0 + y1) / 2 + 6), top = Math.min(y0, foot - 14);
    if (cx < 0 || cx > hud.w || foot < 0 || top > hud.h || foot > hud.sill()) return;
    if (now > look || now < look - 1) { look = now + 0.33; seen = !combat.landBetween?.(combat.player.pos, spots[2].setY(MOUTH.h * 0.7)); }
    const open = H.gate > 0.35 && H.going, col = open ? AMBER : INK, more = Math.min(H.after, H.posts.length) - H.gone;
    g.globalAlpha = seen ? 0.95 : 0.4;
    g.beginPath();
    for (let s = -1; s <= 1; s += 2) { g.moveTo(cx + s * (w - 4), top); g.lineTo(cx + s * w, top); g.lineTo(cx + s * w, foot); g.lineTo(cx + s * (w - 4), foot); }
    if (!open) { g.moveTo(cx - w, (top + foot) / 2); g.lineTo(cx + w, (top + foot) / 2); }          // (a bar across them while they are shut)
    stroke(g, col, 1.6);
    g.font = FONT; g.textAlign = 'center'; g.fillStyle = col;
    const left = Math.ceil(GATES.swing + GATES.open - H.t), word = !open ? 'GATES SHUT' : H.hold === 'auto' && left > 0 && left <= 30 ? OPEN[left] : 'GATES OPEN';
    // (over the mouth, clear of the box of whatever is chosen in there; under it if that place is taken)
    const mid = (top + foot) / 2, first = !open && H.hold === 'auto' && more > 0, up = Math.min(top, mid - 34) - 8, low = Math.max(foot, mid + 34) + 8, y = hud.room(cx, up - (first ? 5 : 0), 78, first ? 24 : 13) ? up - (first ? 11 : 0) : hud.room(cx, low + (first ? 5 : 0), 78, first ? 24 : 13) ? low : 0;
    if (y) { label(g, word, cx, y); if (first) { g.font = SMALL; label(g, CLEAR[Math.min(11, more)], cx, y + 13); } }
    g.globalAlpha = 1;
  }

  // On the radar and the big map: our own carrier (`game.carrier`), a hollow blue bar lying as she lies, her name on the big one; and
  // where a submarine will come up again while it is under: a soft ring that closes in, no more than a hint. In the picture the
  // carrier has her name in blue and how far off she is, from 700 m to 20 km.
  on('hud', (hud, camera) => {
    const V = game.carrier?.on ? game.carrier : null, S = combat.submarine, hid = S?.busy && S.under && (S.st === 'deep' || S.st === 'rise');
    if ((!V && !hid) || combat.player.dead) return;
    const g = hud.g, f = game.flight, plan = hud.mapUp || hud.view !== 'cockpit';
    g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'miter';
    if (hid && plan && S.goal) {
      const p = hud._place(S.goal), t = combat.now * 0.7 % 1, r = Math.max(5, 420 / p.range * p.rr);
      const k = p.rim ? 0.5 : 1;
      g.fillStyle = g.strokeStyle = DEEP; g.globalAlpha = 0.22 * k; g.beginPath(); g.arc(p.x, p.y, r, 0, 7); g.fill();
      g.lineWidth = 1.2; g.globalAlpha = 0.75 * k * Math.sin(t * Math.PI); g.beginPath(); g.arc(p.x, p.y, r * (1.9 - 0.9 * t), 0, 7); g.stroke(); g.globalAlpha = 1;
    }
    if (V) {
      const name = V.nameUp ??= String(V.name ?? 'Morrow').replace(/^The /, '').toUpperCase(), P = combat.player.pos;
      const at = spots[0].set(P.x + hud.lap(V.pos.x - P.x), V.pos.y, P.z + hud.lap(V.pos.z - P.z)), d = P.distanceTo(at);
      if (plan) {
        const p = hud._place(V.pos), big = p.big ? 1.5 : 1, a = f.heading - (V.heading ?? 0), c = Math.cos(a) * big, s = Math.sin(a) * big;
        g.strokeStyle = BLUE; g.lineWidth = 1.4; g.globalAlpha = p.rim ? 0.6 : 1; g.beginPath();
        for (let i = 0; i < HULL.length; i++) { const q = HULL[i], x = p.x + q[0] * c - q[1] * s, y = p.y + q[0] * s + q[1] * c; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
        g.closePath(); g.stroke(); g.globalAlpha = 1;
        if (p.big && hud.room(p.x, p.y + 16, name.length * 7.5, 13)) { g.font = FONT; g.fillStyle = BLUE; label(g, name, p.x, p.y + 16); }
      }
      if (!hud.mapUp && d > 700 && d < 20000) {
        const p = hud._project(at.setY(V.pos.y + 62), camera);
        if (p.on && p.y < hud.sill() && !hud.thumbs(p.x, p.y)) {
          const q = hud.give(p.x, p.y, 28, 30, 4);
          if (q.ok) {
            g.beginPath(); g.moveTo(q.x - 9, q.y - 6); g.lineTo(q.x + 9, q.y - 6); g.lineTo(q.x + 6, q.y); g.lineTo(q.x - 7, q.y); g.closePath(); stroke(g, BLUE, 1.5);
            g.font = FONT; g.fillStyle = BLUE;
            if (hud.room(q.x, q.y - 16, name.length * 7.5, 12)) { label(g, name, q.x, q.y - 16); if (hud.room(q.x, q.y + 9, 26, 11)) label(g, miles(d), q.x, q.y + 9); }
          }
        }
      }
    }
    g.restore();
  });

  on('hud', (hud, camera) => {
    hud.partShapes = true;          // (src/fortress.js draws its plain marks only when nobody else does)
    if (combat.player.dead) return;
    const F = combat.fortress, C = combat.cruiser, H = combat.hideout;
    if (!F?.up && !C?.up && !H?.on && !(combat.friendsUp > 0)) return;
    const g = hud.g;
    g.save(); g.textBaseline = 'middle'; g.lineCap = 'butt'; g.lineJoin = 'miter';
    if (F?.up) ship(hud, F, camera);
    if (C?.up) ship(hud, C, camera);
    if (H?.on) gates(hud, H, camera);
    if (combat.friendsUp > 0) claimed(hud);
    g.restore();
  });
}
