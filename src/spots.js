// A hit and a kill are said where they happen: a small cross on a jet that has been hit, and for a kill a word with
// what it was worth, rising from the spot for a second and a half. A friend's kill says whose it was, in the friends'
// blue, and SHARED when the player had hurt it first. The notice at the top ("Destroyed", "Hit") then stays away:
// it shows only for what happened out of the picture. Drawn on the flat display; the words are made once, at the kill.
import { game, on } from './game.js';
import { LEVELS, SCORE } from './mission-logic.js';
import { AMBER, EDGE } from './glare.js';

const INK = '#f6ecda', BLUE = '#7fc4ff';
const HOLD = 1.5, HURT = 12;                     // seconds a word stays; and how long ago the player may have hit what a friend finishes
const WORD = { jet: 'DOWN', ship: 'SUNK', site: 'DESTROYED' };
const SAID = /^(Hit|Destroyed|.+: got one|.+ destroyed|.+ sunk)$/;          // the notices that say what a spot has said

// What the player's kills and ships have been worth in this mission so far (null: no mission; then a kill is worth what the enemy says).
const earned = () => { const r = game.missions?.run; return r && !r.over ? (r.killPoints ?? 0) + (r.shipPoints ?? 0) + (r.sitePoints ?? 0) + (r.gunKills ?? 0) * SCORE.gun : null; };

export function installSpots(game, { label }) {
  const { combat } = game, spots = Array.from({ length: 8 }, () => ({ until: 0, from: 0, x: 0, y: 0, z: 0, word: '', more: '', worth: false, ink: INK, kill: false }));
  let next = 0, before = null, quiet = 0, hitAt = 0, hit = null, waiting = 0;
  const hurt = new Map();                        // who the player has hit, and when
  const put = (e, word, more, ink, worth) => {
    const s = spots[next = (next + 1) % spots.length];
    Object.assign(s, { from: combat.now, until: combat.now + HOLD, x: e.pos.x, y: e.pos.y, z: e.pos.z, word, more, ink, worth, base: e.score ?? 0, lift: 0 });
    return s;
  };
  // (the notices go through combat.onToast, which main.js sets as the game starts: ours steps in front of it)
  let mine = null, theirs = null;
  const guard = () => {
    if (combat.onToast === mine) return;
    theirs = combat.onToast;
    mine = combat.onToast = (text, kind) => { if (quiet > 0 && SAID.test(text)) { quiet--; return; } if (text === 'Hit') return; theirs?.(text, kind); };          // ('Hit' waits for the news of who was hit, below)
  };
  guard(); on('begin', () => { guard(); hurt.clear(); before = null; for (const s of spots) s.until = 0; });

  on('enemyHit', e => {
    if (!e) return;
    hurt.set(e, combat.now);
    if (e.on) { hit = e; hitAt = combat.now; } else theirs?.('Hit', 'good');
  });
  on('kill', (left, how, e) => {
    if (!e) return;
    quiet = 0;
    if (!e.on || e.fort) return;                 // out of the picture: the notice says it
    quiet = 1;
    if (how === 'friend') return;                // ('friend:kill' comes next, with the friend)
    put(e, WORD[e.site ? 'site' : e.ship ? 'ship' : 'jet'], '', '', true); waiting++;
  });
  on('friend:kill', (f, e) => {
    if (!e?.on || e.fort) return;
    const t = hurt.get(e);
    put(e, (f?.name ?? 'Friend').toUpperCase(), t !== undefined && combat.now - t < HURT ? 'SHARED KILL' : 'GOT ONE', BLUE, false);
  });

  on('hud', (hud, camera) => {
    if (combat.onToast !== mine) guard();
    const g = hud.g, now = combat.now, P = game.flight.pos;
    // what a kill was worth: the mission's own counting, seen from one frame to the next
    const sum = earned();
    if (waiting) {
      const each = sum === null || before === null ? null : Math.round((sum - before) / waiting * (LEVELS[combat.level?.id]?.score ?? 1));
      for (const s of spots) if (s.worth) { s.worth = false; const n = each ?? s.base; s.more = n > 0 ? `+${n}` : ''; }
      waiting = 0;
    }
    before = sum;
    if (combat.player.dead) return;
    g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineCap = 'butt';
    // the cross on a jet just hit: a third of a second, opening as it goes
    if (hit && hit.on && now - hitAt < 0.35) {
      const a = 6 + (now - hitAt) * 26, b = a + 7;
      g.beginPath(); for (let k = 0; k < 4; k++) { const sx = k & 1 ? 1 : -1, sy = k & 2 ? 1 : -1; g.moveTo(hit.sx + sx * a, hit.sy + sy * a); g.lineTo(hit.sx + sx * b, hit.sy + sy * b); }
      g.strokeStyle = EDGE; g.lineWidth = 4.5; g.stroke(); g.strokeStyle = INK; g.lineWidth = 2.2; g.stroke();
    }
    for (const s of spots) {
      if (now >= s.until || now < s.from) continue;
      const t = (now - s.from) / HOLD, p = hud._project(hud._f.set(P.x + hud.lap(s.x - P.x), s.y, P.z + hud.lap(s.z - P.z)), camera);
      if (!p.on) continue;
      const x = p.x; let y = p.y - 26 - 16 * (1 - (1 - t) * (1 - t));
      if (hud.word && Math.abs(x - hud.w / 2) < 130 && Math.abs(y - hud.warnY) < 46) y = hud.warnY + 46;          // (never across a warning: under it)
      else if (hud.free) { if (s.lift < 42 && !hud.free(x, y - s.lift + 6, 60, 28)) s.lift += 14; y -= s.lift; }          // (nor across a mission's mark or another kill: a step higher, and there it stays)
      g.globalAlpha = t < 0.7 ? 1 : (1 - t) / 0.3;
      g.font = !s.ink ? '600 14px "Saira", system-ui, sans-serif' : '600 11px "Saira", system-ui, sans-serif';
      g.fillStyle = s.ink || AMBER; label(g, s.word, x, y);
      if (s.more) { g.font = '600 11px "Saira", system-ui, sans-serif'; g.fillStyle = s.ink || INK; label(g, s.more, x, y + 13); }
      hud.claim?.(x, y + 6, 70, 30);
    }
    g.restore();
  });
  return { spots };
}
