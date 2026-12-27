// The pilot's career on the page: the line on the title screen's nameplate, the card on the Record tab, and the card
// that says so when a pilot rises or wins an aircraft. Also the two things nobody else tells the record about: the
// gorge flown from sea to sea, and how many days running the daily sortie has been won.
// The thinking is in progress-career.js and progress.js; hangar.js starts this and shows and hides it.
import { game, on } from './game.js';
import { insignia, GorgeRun } from './progress-career.js';
import { airframeById } from './airframes.js';
import { medalById } from './medals.js';
import { OUTLINES } from './hangar-outlines.js';
import { WON, wonHow, wonKey } from './hangar-prizes.js';
import { VOICE } from './sounds.js';           // (only to ask whether a line has been recorded yet)

const $ = id => document.getElementById(id);
const num = n => Math.round(n).toLocaleString('en-US');
const say = (el, text) => { if (el && el.textContent !== text) el.textContent = text; };

const COUNT = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven'];
const picture = (el, id) => { if (el?.style && OUTLINES[id]) el.style.setProperty('clip-path', `path(evenodd,"${OUTLINES[id]}")`); };

// `changed()` is called when a card goes up or comes down (the nameplate keeps out of its way); `visit(id)` opens the
// hangar on an aircraft; `fly(id)` takes it up.
export function installCareer({ progress, changed = () => {}, visit = () => {}, fly = () => {} }) {
  const card = { el: $('rise'), btn: $('rise-card'), badge: $('rise-badge'), head: $('rise-head'), name: $('rise-name'), text: $('rise-text'), fly: $('rise-fly'), list: $('rise-list') };
  const rec = { el: $('hg-career'), badge: $('ca-badge'), name: $('ca-name'), bar: $('ca-bar'), next: $('ca-next') };
  let up = null, drawn = -1, wait = 0;         // the news whose card is up; the grade whose badge the Record tab shows; seconds until the next card may come

  // ---- the card for a rise, or for an aircraft won. It waits for the title screen: never in a flight, never over a debrief.
  const titleUp = () => !game.started && !!game.ui?.start && !game.ui.start.hidden && document.body?.classList?.contains?.('ready') !== false;
  function show() {
    const n = progress.news.shift();
    if (!n || !card.el) return;
    up = n;
    // (all the aircraft won since the last card are on this one: an old record may bring four at once)
    const won = n.prize ? [n.prize, ...progress.news.filter(x => x.prize).map(x => x.prize)].map(airframeById).filter(Boolean) : [], a = won[0] ?? null, many = won.length > 1, s = progress.standing;
    if (a) { up.won = won.map(x => x.id); progress.news = progress.news.filter(x => !x.prize); for (const x of won) progress.told?.(x.id); }
    say(card.head, many ? 'Won, not bought' : a ? 'Won, not bought' : 'Promoted');
    say(card.name, many ? `${COUNT[won.length] ?? won.length} aircraft are yours` : a ? a.name : n.name);
    say(card.text, many ? 'Tap one to see it in the light' : a ? `${wonHow(a)}: done. ${seeing()}` : `+${num(n.pay)} credits` + (s.next ? ` \u00b7 next: ${s.next.name.toLowerCase()}` : ' \u00b7 there is nothing above it'));
    if (card.badge) { card.badge.innerHTML = a ? '<i></i>' : insignia(n.grade, 46); if (a) picture(card.badge.children?.[0], a.id); }
    card.el.setAttribute?.('data-many', many ? '1' : '0');
    if (card.fly) card.fly.hidden = !a || many;
    if (card.list) {
      card.list.hidden = !many;
      if (many) {
        card.list.style.setProperty('--n', String(won.length > 5 ? Math.ceil(won.length / 2) : won.length)); card.list.style.setProperty('--m', String(Math.min(4, won.length > 4 ? Math.ceil(won.length / 2) : won.length)));
        card.list.replaceChildren?.(...won.map(x => {
          const b = document.createElement('button'); b.innerHTML = '<span></span><i></i><b></b>';
          b.firstChild.textContent = x.short; b.lastChild.textContent = medalById(x.prize)?.name ?? 'Yours'; b.setAttribute('aria-label', `${x.name}: ${wonHow(x)}`); picture(b.children?.[1], x.id);
          b.addEventListener('click', () => { hide(); game.sound?.click?.(); visit(x.id); });
          return b;
        }));
      }
    }
    card.el.hidden = false; round = tri = true;
    changed();
    // (the word comes with the light, in the hangar, for one; for several it is said here, of the last: the hardest won)
    const last = won.at(-1);
    if (last) game.sound?.say?.(wonKey(last.id), { who: 'awacs', text: WON[last.id] ?? '', every: 5 }); else if (VOICE.promoted) game.sound?.say?.('promoted');
    if (game.sound?.sting) game.sound.sting('win'); else game.sound?.play?.('medal');
  }
  const seeing = () => (game.nav?.show ? 'Square to see it in the light' : 'Tap to see it in the light');
  // (Circle puts it away, as it does the sortie card; Cross is the title screen's own)
  let round = true;                            // was it down last frame
  let tri = true;                              // (and Square opens the hangar on what was won: the ring is the title's)
  function circle(n = 1) {
    try { for (const gp of navigator.getGamepads ? navigator.getGamepads() : []) if (gp && gp.connected) return !!gp.buttons[n]?.pressed; } catch (err) { /* blocked inside some embedded viewers */ }
    return false;
  }
  function hide() {
    if (!up) return null;
    const was = up;
    up = null; card.el.hidden = true; wait = 0.6;
    changed();
    return was;
  }
  card.btn?.addEventListener('click', () => {
    const was = hide();
    game.sound?.click?.();
    if (was?.prize) visit(was.prize);
  });
  card.fly?.addEventListener('click', () => { const was = hide(); game.sound?.click?.(); if (was?.prize) fly(was.prize); });

  // ---- the card on the Record tab: the badge, the grade, how far to the next
  function render() {
    if (!rec.el) return;
    const s = progress.standing;
    say(rec.name, s.name);
    say(rec.next, s.next ? `${s.togo < 1 ? 'Your next flight makes you' : `${num(s.togo)} more points to`} ${s.next.name.toLowerCase()}, which pays ${num(s.next.pay)} credits.` : `There is no higher grade. ${num(s.merit)} points in all.`); { const more = s.next ? ' Kills, wins, medals and time in the air all count.' : ''; if (rec.next && rec.next.dataset.more !== more) rec.next.dataset.more = more; }      // (written behind it by the styles, where there is room)
    if (drawn !== s.grade && rec.badge) { drawn = s.grade; rec.badge.innerHTML = insignia(s.grade, 40); }
    const w = `${Math.round(s.part * 100)}%`;
    if (rec.bar && rec.bar.style.getPropertyValue('--v') !== w) rec.bar.style.setProperty('--v', w);
  }

  // ---- the daily sortie's longest run of days, as the missions part keeps it
  function days() {
    try { const d = JSON.parse(game.store?.get?.('daily', null) || 'null'); progress.daily(d?.longest); } catch (e) { /* none flown, or a record that cannot be read */ }
  }

  // ---- the gorge: looked at four times a second, and only when near it
  let run = null, tick = 0;
  on('begin', () => { run = null; hide(); });
  on('frame', dt => {
    if (!game.started) {
      if (up) {                                // the title has given way to another screen (the hangar, the missions), or Circle: the card has been seen
        const c = circle(), t = circle(2), id = up.prize;
        if (!titleUp() || (c && !round)) hide();
        else if (id && t && !tri) { hide(); visit(id); }
        round = c; tri = t;
      } else if (wait > 0) wait -= dt;
      else if (progress.news.length && !(game.menus && game.menus.honours !== false) && titleUp()) show();          // (a page of its own tells of it: src/menu-honours.js)
      return;
    }
    if ((tick += dt) < 0.25) return;
    const t = tick; tick = 0;
    const line = game.scenery?.gorge, p = game.flight?.pos;
    if (!Array.isArray(line) || !p || game.combat?.player?.dead) return;
    const mid = line[line.length >> 1];
    if (Math.abs(p.x - mid.x) > 9000 || Math.abs(p.z - mid.z) > 9000) { run = null; return; }
    run ??= new GorgeRun(line);
    if (run.step(p.x, p.y, p.z, t)) progress.gorge();
  });

  return { render, days, hide, get up() { return !!up; }, soon(s = 0.7) { wait = Math.max(wait, s); }, grade: () => progress.standing.name };
}
