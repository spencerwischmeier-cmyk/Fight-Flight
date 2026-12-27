// What the player is told about a missile (the ARSENAL part's): somebody locking on ("LOCKED ON", an arrow to where
// from, a tone), then the missile's distance falling, plain words when there are no flares left, a line that teaches
// for the first few, and the red at the edge of the picture on the side a hit came from. In every view: it is drawn
// on the flat display after hud.js has drawn its own "MISSILE" (at hud.warnY), on the same line and under it.
// The rules behind it are FAIR in weapon-data.js and _ask, _launch and _shaken in combat.js.
// And guns that open up on the player: three amber dashes running in from the edge on the side they fire from, until he knows (newGuns).
import { on } from './game.js';
import { PLAYER_TARGET, LATE } from './combat.js';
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

// Where the guns at the player are: up to four places, those within 25 degrees of each other (as he sees them) or 600 m apart being one.
// Told twice a second at most by 'foeGun', which is every gun's; `combat.gunfire.last` (gunfire.js) says whether that round was at
// him. The first 2.5 s of a spell are bright and have the word. A place shows for its first `tell` seconds and is known then: with ships all
// round him the dashes stood there nine tenths of a fight. After that it comes back only as he is hit from there, `again` seconds at a time
// with `rest` between; and it is a new one when it has been quiet for ten (tools/gunswatch.node.mjs counts all this in whole fights).
export const GUNS = { hold: 1.6, open: 2.5, quiet: 10, near: 0.906, far: 600, tell: 4.5, again: 1.6, rest: 5 };
export function newGuns(V3) {
  const spots = [0, 1, 2, 3].map(() => ({ pos: new V3(), t: -99, show: -99 })), a = new V3(), b = new V3();
  return {
    spots, from: -99, last: -99,
    at(pos, eye, now) {
      if (now - this.last > GUNS.quiet || now < this.last) this.from = now;
      this.last = now;
      let s = null, old = spots[0];
      a.subVectors(pos, eye).normalize();
      for (const q of spots) {
        if (q.t > now) q.t = q.show = -99;          // (a new sortie: the clock began again)
        if (now - q.t < GUNS.quiet && (q.pos.distanceTo(pos) < GUNS.far || (now - q.t < GUNS.hold && b.subVectors(q.pos, eye).normalize().dot(a) > GUNS.near)) && !(s && s.t > q.t)) s = q;
        if (q.t < old.t) old = q;
      }
      if (!s) { s = old; s.show = now + GUNS.tell; }
      s.pos.copy(pos); s.t = now;
    },
    // hit by a round: where the last one came from is worth a look again
    hit(now) {
      let s = spots[0];
      for (const q of spots) if (q.t > s.t) s = q;
      if (now - s.t < GUNS.hold && now >= s.t && now - s.show > GUNS.rest) s.show = now + GUNS.again;
    },
    // how strongly a place is drawn now, 0 to 1: it goes softly as it falls quiet, or as it is known
    seen(q, now) { return now < q.t || now - q.t > GUNS.hold ? 0 : Math.max(0, Math.min(1, (GUNS.hold - now + q.t) * 2.5, (q.show - now) * 2.5)); },
    fresh(now) { return now - this.from < GUNS.open; },
  };
}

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

  // ---- guns at the player
  const guns = newGuns(combat.player.pos.constructor);
  on('foeGun', from => {
    const S = combat.gunfire;
    if (from && (S ? S.last === combat.now : !(combat.friendsUp > 0))) guns.at(from, combat.player.pos, combat.now);
  });
  on('hit', (damage, why) => { if (why === 'gun') guns.hit(combat.now); });
  // The dashes: at the edge for guns out of the picture, stepping aside for a missile's arc or a lock's arrow; for the first
  // seconds four ticks round the place itself when it is in the picture (its tracer says the rest).
  function gunMarks(hud, camera, T) {
    const now = combat.now, seat = hud.view === 'cockpit', sill = seat ? hud.sill() : 1e9, fresh = guns.fresh(now), g = hud.g, W = hud.w, H = hud.h, R = Math.min(W, H) * 0.4;
    let mine = 9, lock = 9, said = false;
    for (const q of guns.spots) {
      const k = guns.seen(q, now);
      if (k <= 0) continue;
      if (mine === 9) {
        const M = hud._behind?.m; let p;
        mine = lock = 8;
        if (M) { p = hud._project(M.pos, camera); if (!p.on || (seat && p.y > sill)) mine = hud._way(p); }
        if (T) { p = hud._project(T.by.pos, camera); if (!p.on) lock = hud._way(p); }
      }
      const p = hud._project(q.pos, camera), dim = (fresh ? 1 : 0.6) * k;
      g.beginPath();
      if (p.on && !(seat && p.y > sill)) {
        if (!fresh) continue;
        for (let i = 0; i < 4; i++) { const x = i & 1 ? 1 : -1, y = i & 2 ? 1 : -1; g.moveTo(p.x + x * 19, p.y + y * 19); g.lineTo(p.x + x * 14, p.y + y * 14); }
        line(g, 2.5, dim);
        continue;
      }
      const a = clear(clear(hud._way(p), mine), lock);
      const c = Math.cos(a), s = Math.sin(a), y0 = H / 2 - hud._lift(a, R, seat), run = (now * 2.5) % 1 * 5;
      let r = R; while (r > R * 0.65 && hud.thumbs(W / 2 + c * r, y0 + s * r)) r -= 8;          // (never under the buttons)
      for (let i = -1; i < 2; i++) { const o = i * 8, r0 = r + 5 - run, r1 = r0 - (i ? 13 : 21); g.moveTo(W / 2 + c * r0 - s * o, y0 + s * r0 + c * o); g.lineTo(W / 2 + c * r1 - s * o, y0 + s * r1 + c * o); }
      line(g, 3.4, dim);
      if (!fresh || said) continue;
      const x = W / 2 + c * (r - 44), y = y0 + s * (r - 32);
      if (hud.room(x, y, 32, 12)) { g.font = FONT; g.fillStyle = AMBER; g.textAlign = 'center'; label(g, 'GUNS', x, y); said = true; }
    }
  }
  const clear = (a, o) => { if (o > 7) return a; const d = Math.atan2(Math.sin(a - o), Math.cos(a - o)); return Math.abs(d) < 0.56 ? o + (d < 0 ? -0.56 : 0.56) : a; };          // (o: an arc or an arrow there already; 8: none)
  function line(g, w, a) { g.globalAlpha = a; g.strokeStyle = EDGE; g.lineWidth = w + LINE; g.stroke(); g.strokeStyle = AMBER; g.lineWidth = w; g.stroke(); g.globalAlpha = 1; }

  // ---- his own jet makes way in the picture for the one he has chosen (WAY in src/flight.js)
  on('tick', () => { const r = game.rig, e = combat.target; if (r) r.quarry = e && e.alive !== false && e.pos && !combat.player.dead ? e.pos : null; });

  // ---- the display
  let far = -1, words = '', tone = 0;
  on('hud', (hud, camera) => {
    const P = combat.player, T = combat.threat;
    hud.lesson = 0;
    if (P.dead) return;
    let m = null, d = 0;
    for (const x of combat.missiles) {
      if (!x.alive || x.target !== PLAYER_TARGET) continue;
      const dx = x.pos.distanceTo(P.pos);
      if (!m || dx < d) { m = x; d = dx; }
    }
    const shot = combat.now - guns.last < GUNS.hold && combat.now >= guns.last;
    if (!m && !T && !shot) return;
    const g = hud.g, W = hud.w, H = hud.h, y = hud.warnY ?? H * (H > W ? 0.3 : 0.445);
    g.save();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (shot) gunMarks(hud, camera, T);
    const word = hud.word ?? '';          // (one warning at a time: with the ground coming up the missile keeps its chevron and gives up its words)
    if (m && (word === 'MISSILE' || !word)) {
      const n = metres(d);
      if (n !== far) { far = n; words = `${n} M`; }
      const close = m.eta < combat.fair.window;          // (from here on a hard turn counts: the figure turns red)
      g.font = BIG; g.fillStyle = close ? RED : AMBER; g.textAlign = 'left';          // (on the same line as hud.js's "MISSILE", to its right)
      label(g, words, W / 2 + 12, y);
      const low = y + 17, none = P.flares <= 0;
      g.font = FONT; g.textAlign = 'center';
      if (known.now) { const t = none ? TEACH_BARE : known.line; hud.lesson = t.length * 3.4; g.fillStyle = INK; label(g, t, W / 2, low); }
      else if (none) { g.fillStyle = AMBER; label(g, 'NO FLARES', W / 2, low); }
      // (two hooks run in on the words as it runs in on him, and are white and close when a flare never fails and comes back: LATE in combat.js, shave.js)
      if (close && m.target === PLAYER_TARGET) {
        const k = Math.min(1, Math.max(0, (m.eta - LATE) / (combat.fair.window - LATE))), now = k === 0, x = 82 + 58 * k, h = 9;
        g.beginPath(); for (let s = -1; s < 2; s += 2) { g.moveTo(W / 2 + s * (x - 6), y - h); g.lineTo(W / 2 + s * x, y - h); g.lineTo(W / 2 + s * x, y + h); g.lineTo(W / 2 + s * (x - 6), y + h); }
        g.strokeStyle = EDGE; g.lineWidth = (now ? 3.4 : 1.8) + LINE; g.stroke(); g.strokeStyle = now ? INK : RED; g.lineWidth = now ? 3.4 : 1.8; g.stroke();
      }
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
  return { known, holding, guns };
}
