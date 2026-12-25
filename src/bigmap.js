// The big map: the radar's own picture (src/hud.js, _plan) drawn large over the middle for as long as its button is
// held, or for a couple of seconds after a tap on the radar, reaching far enough to show the goal, with words on it: the islands,
// the gorge, the base, how far each place is, and north. Touch: a tap on the radar itself. Controller: hold the D-pad down
// (a quick press still shows or hides the readouts). Keyboard: M. The flight goes on under it.
import { game, on } from './game.js';
import { AMBER } from './glare.js';

export const TAP = 2.2, NM = 1852, FAR = 38000, CLOSE = 16000;          // seconds a tap keeps it; metres to its rim, at most and at least
const INK = '#f6ecda', DIM = 'rgba(246,236,218,0.7)', FONT = '600 11px "Saira", system-ui, sans-serif', SMALL = '600 10px "Saira", system-ui, sans-serif';
const TENTHS = Array.from({ length: 420 }, (_, i) => (i / 10).toFixed(1));

// How far the map must reach to show the places it is for (m): the goal and the base if they are not at the world's
// end, and the enemies, in steps, so that it does not creep while it is looked at.
export function reachFor(ds) {
  let far = CLOSE;
  for (const d of ds) if (d * 1.12 <= FAR) far = Math.max(far, d * 1.12);
  return Math.min(FAR, Math.ceil(far / 4000) * 4000);
}

// Is this point of the screen on the round radar? (with a little to spare round a small one: a finger is 44 px wide)
export const onRadar = (hud, x, y) => !!(hud?.radar?.r > 0) && Math.hypot(x - hud.radar.x, y - hud.radar.y) <= Math.max(46, hud.radar.r + 4);

export function installMap(game, { label }) {
  const { combat, controls } = game;
  let held = false, until = 0, at = 0, range = CLOSE, ds = [], shown = false;
  const now = () => combat.now ?? 0, up = () => held || now() < until;
  const hold = v => { if (v && !held) at = now(); if (!v && held) until = Math.max(until, now() - at < 0.35 ? at + TAP : now() + 0.15); held = v; };
  if (controls?.on) controls.on.map = hold;          // (src/controls.js: the D-pad held down)
  const b = typeof document !== 'undefined' ? document.getElementById('radar-map') : null;
  // A touch: only a tap on the round radar that did not move and did not stay. The button that marks the place takes no
  // touches itself: a steering thumb comes down there, and it must steer (src/controls.js says what was a tap).
  const press = () => { if (up() && !held) { until = 0; return; } at = now(); until = at + TAP; };          // (a tap while it is up puts it away)
  const does = controls?.on;
  if (does) {
    const pick = does.tap;
    does.tap = (x, y) => { if (game.started && !game.paused && !game.nav?.panel && onRadar(game.hud, x, y)) press(); else pick?.(x, y); };
  }
  b?.addEventListener?.('click', () => { if (game.started && !game.paused) press(); });          // (a screen reader's press)
  if (typeof addEventListener === 'function') {
    addEventListener('keydown', e => { if (e.code === 'KeyM' && !e.repeat && game.started && !game.paused) hold(true); });
    addEventListener('keyup', e => { if (e.code === 'KeyM') hold(false); });
    addEventListener('blur', () => { held = false; });
  }
  on('pause', () => { held = false; until = 0; }); on('begin', () => { held = false; until = 0; }); on('end', () => { held = false; until = 0; });

  on('hud', hud => {
    if (!up() || combat.player.dead || !hud._plan || hud.word === 'MISSILE') { shown = false; hud.mapUp = false; return; }          // (a missile on its way comes before a map)
    const g = hud.g, W = hud.w, H = hud.h, f = game.flight, P = f.pos, R = W > H ? Math.min(H * 0.41, W * 0.205) : W * 0.44, x = W / 2, y = W > H ? H / 2 : H * 0.44;
    const off = p => Math.hypot(hud.lap(p.x - P.x), hud.lap(p.z - P.z));
    if (!shown) {          // (how far it reaches is settled as it comes up, and stays)
      ds.length = 0;
      if (hud.marks) for (const m of hud.marks) ds.push(off(m));
      if (hud.base) ds.push(off(hud.base));
      for (const e of combat.enemies) if (e.alive) ds.push(off(e.pos));
      range = reachFor(ds); shown = true; hud.gorge = game.scenery?.gorge ?? null;
    }
    hud.mapUp = true;
    g.save(); g.textAlign = 'center'; g.textBaseline = 'middle';
    hud._plan(combat, f, now(), x, y, R, range, true);
    // words: the islands and the gorge first, then the places that matter over them
    hud.usedN = 0; g.font = SMALL; g.fillStyle = DIM;
    const isles = game.scenery?.islands;
    if (hud.marks) for (const m of hud.marks) { const p = hud._place(m); g.fillStyle = AMBER; g.font = FONT; if (hud.room(p.x, p.y + 15, 34, 13)) label(g, miles(off(m)), p.x, p.y + 15); }
    if (hud.base) { const p = hud._place(hud.base); g.fillStyle = AMBER; g.font = FONT; if (hud.room(p.x, p.y + 15, 40, 13)) label(g, 'BASE', p.x, p.y + 15); }
    if (isles) for (const s of isles) {
      if (!s.name) continue;
      const p = hud._place(s);
      if (p.rim) continue;
      g.font = SMALL; g.fillStyle = DIM;
      const name = s.nameUp ??= s.name.toUpperCase();
      if (hud.room(p.x, p.y - 12, name.length * 7, 13)) label(g, name, p.x, p.y - 12);
    }
    const t = combat.target;
    if (t && t.alive) { const p = hud._place(t.pos); g.font = FONT; g.fillStyle = combat.locked ? '#ff5c4d' : AMBER; if (Math.hypot(p.x - x, p.y - y) > 34 && hud.room(p.x, p.y + 15, 34, 13)) label(g, miles(off(t.pos)), p.x, p.y + 15); }
    // north on the rim, and how far the rim is
    const a = f.heading - Math.PI / 2;
    g.font = FONT; g.fillStyle = INK; label(g, 'N', x + Math.cos(a) * (R - 9), y + Math.sin(a) * (R - 9));
    g.font = SMALL; g.fillStyle = DIM; label(g, `${miles(range)} NM`, x, y + R + 9 > H - 4 ? H - 10 : y + R + 9);
    if (hud.word) { g.font = '600 16px "Saira", system-ui, sans-serif'; g.fillStyle = '#ff5c4d'; label(g, hud.word, W / 2, hud.warnY); }          // (the ground coming up is said over it)
    g.restore();
  });
  return { hold, up, get range() { return range; } };
}
const miles = m => TENTHS[Math.min(419, Math.round(m / NM * 10))];
