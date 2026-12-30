// A mission he was in the middle of when the page went away without a word: the phone threw the page out for want of memory, or took the picture away and the page began again (src/main.js), or the
// battery was flat. src/missions.js writes down where he stood as each checkpoint is made; here, the first time the main menu stands after such a start, he is asked whether he wants back in:
// from the checkpoint if there was one, else from the top. Asked once; whatever he says, the note is gone. Fetched only when there is such a note (src/menus.js).
import { game, on } from './game.js';

export function installLeftOff() {
  const D = document, $ = id => D.getElementById(id), start = $('start'); if (!start || !game.missions?.takeUp) return null;
  let done = false, page = null, timer = 0;
  const el = (tag, cls, text) => { const e = D.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const drop = () => { if (done) return; done = true; clearInterval(timer); page?.remove(); page = null; };
  function ask(l) {
    page = el('section'); page.id = 'left-ask'; const sheet = el('div', 'sheet'), row = el('div', 'btns'), title = 'Back to it?';
    sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-label', title);
    const no = el('button', 'wide', 'Not now'), yes = el('button', 'wide main', l.c ? 'From the checkpoint' : 'Fly it again'); no.type = yes.type = 'button'; no.dataset.back = '';
    const answer = go => { game.sound?.click?.(); drop(); const ok = game.missions.takeUp(go); if (go && !ok) game.toast?.('Couldn\'t get back into that one. It\'s in the campaign.', 'bad'); };
    no.addEventListener('click', () => answer(false)); yes.addEventListener('click', () => answer(true)); row.append(no, yes);
    sheet.append(el('h2', '', title), el('p', '', `The game stopped in the middle of ${l.name}${l.c ? `, part ${l.part}` : ''}. ${l.c ? 'Your checkpoint\'s still here.' : 'You can go straight back in.'}`), row);
    page.append(sheet); D.body.append(page); yes.focus?.({ preventScroll: true });
  }
  // (the main menu stands, the title's first tap is behind him, and nothing else lies over it: what he has won comes first, src/menu-honours.js)
  function look() {
    if (done || page) return; const b = D.body.classList;
    if (game.started || start.hidden || b.contains('fronted') || !b.contains('ready') || game.hangar?.isOpen || ($('honours') && !$('honours').hidden)) return;
    const l = game.missions.left; if (!l) { drop(); game.missions.takeUp(false); return; }
    try { ask(l); } catch (e) { console.warn('What was left in the middle has no page:', e?.message ?? e); drop(); }
  }
  on('begin', () => { if (!done) { drop(); game.missions.takeUp(false); } });      // (he has gone flying by himself: nothing is asked any more, and the note is gone; a new mission writes its own)
  if (typeof MutationObserver === 'function') { const o = new MutationObserver(look); o.observe(start, { attributes: true, attributeFilter: ['hidden'] }); o.observe(D.body, { attributes: true, attributeFilter: ['class'] }); }
  timer = setInterval(look, 400); look();
  return { get asking() { return !!page; }, look };
}
