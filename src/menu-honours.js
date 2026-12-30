// What a flight won him, on a page of its own on the way back to the main menu: a promotion, medals, an aircraft. All of it stands on one page, so there are never two in a
// row, and one press leads on. An aircraft stands in the hall itself as the lamps strike (hangar.js, `pick`); a grade and a medal are drawn large. Nothing is said of what he
// has already looked at. menus.js fetches this behind the title; a page that a test drives keeps the small card of hangar-career.js. docs/MENUS.md, "What was won".
import { game, on } from './game.js';
import { airframeById } from './airframes.js';
import { insignia, GRADES } from './progress-career.js';
import { gradeArt, medalArt } from './medal-art.js';
import { medalById } from './medals.js';
import { WON, wonHow, wonKey } from './hangar-prizes.js';
import { jetPic } from './jet-pics.js';
import { VOICE } from './sounds.js';           // (only to ask whether a line has been recorded yet)

const $ = id => document.getElementById(id), num = n => Math.round(n).toLocaleString('en-US'), el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const COUNT = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'], many = n => COUNT[n] ?? String(n);

// What the page is about: { hero: 'jet' | 'grade' | 'medal', jets: [ids], grade: { grade, name, pay } | null, medals: [{ id, name, pay }] }, or null for nothing to tell. Pure.
//   news: progress.news ({ grade, name, pay } and { prize: id }); medals: those won since the page last stood. Several rises at once are one, with the pay of them all;
//   the medal that an aircraft came with is said with the aircraft and not again.
export function honoursOf({ news = [], medals = [] } = {}) {
  const jets = [...new Set(news.filter(n => n.prize).map(n => n.prize))].filter(airframeById), ups = news.filter(n => Number.isInteger(n.grade)), own = jets.map(id => airframeById(id).prize), top = ups.reduce((a, n) => (a && a.grade > n.grade ? a : n), null);
  const grade = top ? { grade: top.grade, name: top.name, pay: ups.reduce((n, x) => n + (x.pay ?? 0), 0) } : null, rest = medals.filter((m, i) => !own.includes(m.id) && medals.findIndex(x => x.id === m.id) === i);
  return jets.length ? { hero: 'jet', jets, grade, medals: rest } : grade ? { hero: 'grade', jets, grade, medals: rest } : rest.length ? { hero: 'medal', jets, grade, medals: rest } : null;
}

// What a medal is for, said of one who has it: "Shoot down 10 enemy jets." is "Shot down 10 enemy jets". Pure.
const PAST = { Shoot: 'Shot', Clear: 'Cleared', Sink: 'Sank', Finish: 'Finished', Win: 'Won', Fly: 'Flew', Land: 'Landed', Buy: 'Bought', Own: 'Owned',
  Find: 'Found', Follow: 'Followed', Stop: 'Stopped', Hold: 'Held', Put: 'Put', Bring: 'Brought', Talk: 'Talked', Silence: 'Silenced', Take: 'Took', Catch: 'Caught', Keep: 'Kept', Break: 'Broke', Beat: 'Beat', Chase: 'Chased', Leave: 'Left', Open: 'Opened', Guard: 'Guarded', Destroy: 'Destroyed', Escort: 'Escorted', Get: 'Got', See: 'Saw' };
export const done = how => { const t = (how.split(/[.:]/)[0] ?? '').replace(/^\w+/, w => PAST[w] ?? w); return t.length > 59 ? t.replace(/,[^,]*$/, '') : t; };          // (a long one without its last half sentence: it is one line)
const low = t => t.charAt(0).toLowerCase() + t.slice(1);

export function installHonours({ start, picture = () => {}, behind = () => null, launch = null, still = () => false } = {}) {
  const page = $('honours'); if (!page) return false;
  let medals = [], paints = [], ended = -1e9, opened = 0, now = null, shown = null, again = 0;
  on('begin', () => { page.hidden = true; now = null; });
  // (one won in the hangar, by buying the last aircraft, is told there)
  on('medal', m => { if (!game.hangar?.isOpen && m?.id) medals.push({ id: m.id, name: m.name, pay: m.pay ?? 0 }); }); on('won-paint', x => { if (!game.hangar?.isOpen) paints.push(x); });
  on('end', () => { ended = performance.now(); });

  // It stands in the main menu's place, once, whenever that would come back: from a debrief, the end of a free flight, the hangar, and from the title. Not in the moment a flight ends: that has a page of its own coming.
  function look() {
    if (me.off || game.started || start.hidden || !page.hidden || game.hangar?.isOpen || document.body.classList.contains('fronted') || !document.body.classList.contains('ready')) return;
    const p = game.progress; if (!p) return; p.news = p.news.filter(n => !n.prize || p.fresh.includes(n.prize));          // (an aircraft he has been to see in the hangar meanwhile, or has flown, is no news)
    const h = honoursOf({ news: p.news, medals }); if (!h) return;
    const top = game.nav?.panel, wait = top && top !== start && !top.hidden ? 500 : 260 - (performance.now() - ended); if (wait > 0) { clearTimeout(again); again = setTimeout(look, wait + 20); return; }          // (another page lies over the main menu, as flight school's last one does: after it)
    try { open(h); } catch (e) { console.warn('What was won has no page:', e?.message ?? e); shut(); }
  }
  if (typeof MutationObserver === 'function') new MutationObserver(look).observe(start, { attributes: true, attributeFilter: ['hidden'] });

  const row = (badge, name, say, end) => { const d = el('div', 'hn'), w = el('span'), i = el('i'); i.innerHTML = badge; w.append(el('b', '', name), el('em', '', say)); d.append(i, w); if (end) d.append(el('u', '', end)); return d; };
  const pay = n => (n > 0 ? `+${num(n)}` : '');
  function open(h) {
    const p = game.progress, H = game.hangar, one = h.jets.length === 1, a = h.jets.length ? airframeById(h.jets.at(-1)) : null, s = p.standing, rows = [], hall = !!a && typeof H?.open === 'function';
    p.news = []; medals = []; now = h; opened = performance.now(); for (const id of h.jets) p.told?.(id);
    page.dataset.hero = h.hero; start.hidden = true; $('hn-pic').hidden = hall; $('hn-art').textContent = ''; $('hn-jets').textContent = ''; $('hn-jets').hidden = h.jets.length < 2;
    page.hidden = false;          // (first: the hall frames the aircraft for this page)
    if (hall) { H.open({ tab: 'jets', jet: a.id, pick: true }); game.sound?.setScene?.('title'); } else picture($('hn-pic'), behind());
    // the words of what matters most
    $('hn-sub').textContent = h.hero === 'grade' ? 'Promoted' : h.medals.length > 1 ? 'On your record' : 'Medal';
    if (h.hero === 'jet') { show(a.id); if (!one) { $('hn-name').textContent = `${many(h.jets.length)} aircraft are yours`; $('hn-jets').append(...h.jets.map(tile)); mark(); } }
    else if (h.hero === 'grade') { $('hn-name').textContent = h.grade.name; $('hn-say').textContent = h.grade.pay ? `It pays ${num(h.grade.pay)} credits.` : ''; }
    else { const m = medalById(h.medals[0].id); $('hn-name').textContent = h.medals.length > 1 ? `${many(h.medals.length)} medals` : m?.name ?? h.medals[0].name; $('hn-say').textContent = h.medals.length > 1 ? '' : [m ? `${done(m.how)}.` : '', h.medals[0].pay ? `It pays ${num(h.medals[0].pay)} credits.` : ''].filter(Boolean).join(' '); }
    // (a grade: how far it is to the one above)
    const rail = $('hn-rail'); rail.hidden = h.hero !== 'grade'; if (!rail.hidden) { rail.firstChild.firstChild.style.transform = `scaleX(${Math.max(0.01, s.part).toFixed(3)})`; rail.lastChild.textContent = `Grade ${h.grade.grade} of ${GRADES.length - 1} \u00b7 ${s.next ? `${num(s.togo)} points to ${s.next.name.toLowerCase()}` : 'there\'s nothing above it'}`; }
    // drawn large at the right: the grade's mark, or up to three medals
    const art = $('hn-art'); if (h.hero === 'grade') art.innerHTML = gradeArt(h.grade.grade); else if (h.hero === 'medal') for (const [i, x] of h.medals.slice(0, 3).entries()) { const m = medalById(x.id); if (!m) continue; const d = el('span'); d.style.setProperty('--i', i); d.innerHTML = medalArt(m, `big${i}`, h.medals.length > 1 ? 112 : 150); art.append(d); }
    // and the rest of it, a line each
    if (h.grade && h.hero !== 'grade') rows.push(row(insignia(h.grade.grade, 30), `Promoted: ${h.grade.name.toLowerCase()}`, s.next ? `Next: ${s.next.name.toLowerCase()}` : 'There\'s nothing above it', pay(h.grade.pay)));
    if (h.hero !== 'medal' || h.medals.length > 1) for (const x of h.medals) { const m = medalById(x.id); rows.push(row(m ? medalArt(m, m.id, 26) : '', m?.name ?? x.name, m ? `${done(m.how)}.` : '', pay(x.pay))); }
    for (const x of paints) rows.push(row('<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M4 5H17V11H4ZM17 8H20V14H11V20" fill="none" stroke="currentColor" stroke-width="2"/></svg>', x.name, 'New paint, in the hangar', '')); paints = [];
    const box = $('hn-rows'); box.textContent = ''; rows.forEach((r, i) => { r.style.setProperty('--i', i); box.append(r); }); box.append(el('p')); fit();
    $('hn-fly').hidden = !a; $('hn-hangar').textContent = a ? 'Hangar' : 'All medals'; $('hn-menu').classList.toggle('main', !a);
    page.classList.remove('struck'); if (!still()) { void page.offsetWidth; page.classList.add('struck'); }
    (a ? $('hn-fly') : $('hn-menu')).focus({ preventScroll: true });
    // (the word that goes with it, and the sting: an aircraft's own line, a promotion's, or the chime of a medal and now and then what Sundial says of one)
    const S = game.sound; if (a) S?.say?.(wonKey(a.id), { who: 'awacs', text: WON[a.id] ?? '', every: 5 }); else if (h.grade && VOICE.promoted) S?.say?.('promoted'); else S?.say?.('medal', { every: 45 });
    if (h.hero !== 'medal' && S?.sting) S.sting('win'); else S?.play?.('medal');
  }
  // the aircraft in the hall, and its words. (Several at once, as an old record may bring: a strip of them, and each in its turn)
  function show(id) {
    const a = airframeById(id); if (!a) return; if (shown !== id && now.jets.length > 1) game.hangar?.showJet?.(id); shown = id;
    if (now.jets.length === 1) $('hn-name').textContent = a.name; $('hn-sub').textContent = 'New aircraft'; $('hn-say').textContent = `You ${low(done(wonHow(a)))}: ${now.jets.length > 1 ? `the ${a.short} is` : 'it\'s'} yours. ${a.trait ? `${a.trait.word[0]}${a.trait.word.slice(1).toLowerCase()}: ${a.trait.say}.` : `${a.kind}. ${a.about}`}`;
  }
  const mark = () => { for (const b of $('hn-jets').children) b.setAttribute('aria-pressed', String(b.dataset.jet === shown)); };
  function tile(id) {
    const a = airframeById(id), b = el('button', 'pk-jet'); b.dataset.jet = id; { const i = el('i'); jetPic(i, id); b.append(i); } b.append(el('b', '', a.short), el('span', '', medalById(a.prize)?.name ?? ''));
    b.addEventListener('click', () => { game.sound?.click?.(); show(id); mark(); }); b.addEventListener('focus', () => { if (game.nav?.show) { show(id); mark(); } }); return b;
  }
  // (more lines than there is room for: the last of them go, and it says how many)
  function fit() {
    const box = $('hn-rows'), end = box.lastChild; if (page.hidden || !end) return; const rows = [...box.children].slice(0, -1); for (const r of rows) r.hidden = false; end.hidden = true;
    let gone = 0; while (gone < rows.length && box.scrollHeight > box.clientHeight + 2) { end.hidden = false; rows[rows.length - 1 - gone++].hidden = true; end.textContent = `and ${gone} more, on your record`; }
  }
  addEventListener('resize', fit);

  const early = () => performance.now() - opened < 420;          // (the press that led here, pressed twice, does not lead away again)
  function shut(quiet = false) { const hall = !page.hidden && now?.hero === 'jet'; page.hidden = true; now = shown = null; if (hall) game.hangar?.close?.(true); if (quiet) return; start.hidden = false; game.sound?.setScene?.('title'); (start.querySelector('#go-first:not([hidden])') ?? $('campaign'))?.focus?.({ preventScroll: true }); }
  const press = (id, f) => $(id).addEventListener('click', () => { if (early()) return; game.sound?.click?.(); f(); });
  press('hn-menu', () => shut());
  press('hn-hangar', () => { const id = shown; shut(true); game.hangar?.open?.(id ? { tab: 'jets', jet: id } : { tab: 'record' }); });
  press('hn-fly', () => { const id = shown, p = game.progress, go = () => { page.hidden = true; now = shown = null; game.begin?.(); if (!game.started) { game.hangar?.close?.(true); start.hidden = false; } }; p.select('jet', id); p.seen(id); if (launch) launch(id, go); else go(); });
  // (a tap beside the buttons leads on as well, but not where the aircraft stands to be looked at)
  page.addEventListener('click', e => { if (now && now.hero !== 'jet' && !e.target.closest?.('button') && performance.now() - opened > 900) { game.sound?.click?.(); shut(); } });
  const me = { off: false, look, open, shut, fit, get up() { return !page.hidden; }, get waiting() { return !!honoursOf({ news: game.progress?.news, medals }); } }; return me;          // (off: a check that walks the other pages wants none of it)
}
