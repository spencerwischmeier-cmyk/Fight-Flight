// What the player is told about a missile (the ARSENAL part's): somebody locking on ("LOCKED ON", an arrow to where
// from, a tone), then the missile's distance falling, plain words when there are no flares left, a line that teaches
// for the first few, and the red at the edge of the picture on the side a hit came from. In every view: it is drawn
// on the flat display after hud.js has drawn its own "MISSILE" (at hud.warnY), on the same line and under it.
// The rules behind it are FAIR in weapon-data.js and _ask, _launch and _shaken in combat.js.
import { on } from './game.js';
import { PLAYER_TARGET } from './combat.js';
import { AMBER, EDGE, LINE } from './glare.js';

const RED = '#ff5c4d', INK = '#f6ecda';
const BIG = '600 15px "Saira", system-ui, sans-serif', FONT = '600 11px "Saira", system-ui, sans-serif';

// The lesson: shown with each missile until two have been evaded, and with no more than LESSONS of them.
export const LESSONS = 6, LEARNT = 2;
export const TEACH = 'TURN HARD ACROSS IT', TEACH_BARE = `${TEACH}. NO FLARES`;
// How to drop a flare, by what the player is holding: 'pad', 'key' or 'touch'.
export const FLARE_WITH = { pad: 'Square', key: 'X', touch: 'Flare button' };
// Metres as the display says them, falling: in hundreds from far off, then in twenties.
export const metres = d => (d >= 1000 ? Math.round(d / 100) * 100 : Math.max(0, Math.round(d / 20) * 20));

export function installWarning(game, { label, radio }) {
  const { combat, store } = game, controls = game.controls;
  // what the player is holding: the controller if one is in use, else whichever of the keyboard and the screen was used last
  let last = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches ? 'touch' : 'key';
  if (typeof addEventListener === 'function') {
    addEventListener('keydown', () => { last = 'key'; }, { passive: true });
    addEventListener('touchstart', () => { last = 'touch'; }, { passive: true });
  }
  const holding = () => (controls?.pad ? 'pad' : last);

  // ---- the lesson, kept between sorties as "shown,evaded"
  const [s, b] = String(store.get('missile-lesson', '0,0')).split(',').map(Number);
  const known = { shown: s || 0, beaten: b || 0, now: false, line: '' };
  const keep = () => store.set('missile-lesson', `${known.shown},${known.beaten}`);
  on('launch', m => {
    if (!m || m.mine || m.target !== PLAYER_TARGET) return;
    known.now = known.beaten < LEARNT && known.shown < LESSONS;
    if (!known.now) return;
    known.shown++; keep();
    known.line = `${TEACH}. Flares: ${FLARE_WITH[holding()]}`.toUpperCase();
  });
  on('evaded', () => { if (known.beaten < LEARNT) { known.beaten++; keep(); } });

  // ---- the display
  let far = -1, words = '', tone = 0;
  on('hud', (hud, camera) => {
    const P = combat.player, T = combat.threat;
    if (P.dead) return;
    let m = null, d = 0;
    for (const x of combat.missiles) {
      if (!x.alive || x.target !== PLAYER_TARGET) continue;
      const dx = x.pos.distanceTo(P.pos);
      if (!m || dx < d) { m = x; d = dx; }
    }
    if (!m && !T) return;
    const g = hud.g, W = hud.w, H = hud.h, y = hud.warnY ?? H * (H > W ? 0.3 : 0.445);
    g.save();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const word = hud.word ?? '';          // (one warning at a time: with the ground coming up the missile keeps its chevron and gives up its words)
    if (m && (word === 'MISSILE' || !word)) {
      const n = metres(d);
      if (n !== far) { far = n; words = `${n} M`; }
      const close = m.eta < combat.fair.window;          // (from here on a hard turn counts: the figure turns red)
      g.font = BIG; g.fillStyle = close ? RED : AMBER; g.textAlign = 'left';          // (on the same line as hud.js's "MISSILE", to its right)
      label(g, words, W / 2 + 12, y);
      const low = y + 17, none = P.flares <= 0;
      g.font = FONT; g.textAlign = 'center';
      if (known.now) { g.fillStyle = INK; label(g, none ? TEACH_BARE : known.line, W / 2, low); }
      else if (none) { g.fillStyle = AMBER; label(g, 'NO FLARES', W / 2, low); }
    }
    if (T) {
      const e = T.by, t = Math.min(1, T.t / combat.fair.lock), p = hud._project(e.pos, camera), on = Math.sin(combat.now * (12 + 14 * t)) > -0.35;
      g.strokeStyle = g.fillStyle = AMBER; g.lineWidth = 2.5;
      if (p.on) { g.beginPath(); g.arc(p.x, p.y, 34 - 14 * t, 0, 7); g.stroke(); }          // a ring closing on whoever it is
      else {
        const a = hud._way(p), R = Math.min(W, H) * 0.36, y0 = H / 2 - hud._lift(a, R, hud.view === 'cockpit');          // (inside the thumb's buttons; behind is the foot: hud.js)
        g.translate(W / 2 + Math.cos(a) * R, y0 + Math.sin(a) * R); g.rotate(a);
        g.beginPath(); g.moveTo(-13, -11); g.lineTo(-1, 0); g.lineTo(-13, 11); g.moveTo(-4, -11); g.lineTo(8, 0); g.lineTo(-4, 11);
        g.strokeStyle = EDGE; g.lineWidth = 2.5 + LINE; g.stroke(); g.strokeStyle = AMBER; g.lineWidth = 2.5; g.stroke();
        g.rotate(-a); g.translate(-(W / 2 + Math.cos(a) * R), -(y0 + Math.sin(a) * R));
      }
      if (!m && !word && on) { g.font = BIG; label(g, 'LOCKED ON', W / 2, y); }
    }
    g.restore();
  });

  // ---- the ear and the hands
  on('threat', e => { tone = 0; if (e) { game.haptics?.pulse?.(0.1, 0.35, 90); radio('bLocked', { pri: 6, every: 8, ttl: 1.2 }); } });
  on('tick', dt => {
    // (a low double pip, closing up as the lock holds; once a missile is in the air audio.js's own alarm takes over)
    if (!combat.threat || combat.inbound > 0) { tone = 0; return; }
    if ((tone -= dt) > 0) return;
    tone = 0.42 - 0.2 * Math.min(1, combat.threat.t / combat.fair.lock);
    game.sound?.beep?.(520, 0.06, 0.12, 'square'); game.sound?.beep?.(520, 0.06, 0.12, 'square', 0.1);
  });
  on('noFlares', () => { game.sound?.beep?.(230, 0.14, 0.14, 'square'); radio('bNoFlares', { pri: 5, every: 6, ttl: 1.2 }); });
  on('flareBack', n => { if (n === 1) game.sound?.beep?.(1180, 0.06, 0.08, 'sine'); });

  // ---- a missile's hit: the red is at the edge it came from (ahead is the top, behind the bottom)
  const flash = document.getElementById('flash');
  on('hit', (damage, why) => {
    if (why === 'hit') game.rig?.hit?.(0.05);          // (a missile shakes the picture harder than the 0.03 any hit gives)
    if (!flash?.style?.setProperty) return;
    const side = why === 'hit' && combat.hitFrom.lengthSq() > 0;
    flash.classList.toggle('from', side);
    if (!side) return;
    const f = game.flight, h = combat.hitFrom, x = h.dot(f.right), z = h.dot(f.forward);
    flash.style.setProperty('--hx', `${Math.round(50 - x * 42)}%`); flash.style.setProperty('--hy', `${Math.round(50 + z * 42)}%`);
  });
  return { known, holding };
}
