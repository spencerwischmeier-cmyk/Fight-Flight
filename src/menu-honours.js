// What a flight won him, on a page of its own on the way back to the main menu: a promotion, medals, an aircraft. All of it stands on one page, so there are never two in a
// row, and one press leads on. An aircraft stands in the hall itself as the lamps strike (hangar.js, `pick`); a grade and a medal are drawn large. Nothing is said of what he
// has already looked at. menus.js fetches this behind the title; a page that a test drives keeps the small card of hangar-career.js. docs/MENUS.md, "What was won".
import { game, on } from './game.js';
import { airframeById } from './airframes.js';
import { insignia, GRADES } from './progress-career.js';
import { medalById } from './medals.js';
import { WON, wonHow, wonKey } from './hangar-prizes.js';
import { OUTLINES } from './hangar-outlines.js';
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

// A medal, drawn: a ribbon in the colours of its group, a struck disc with its mark. `id`: a word of its own for the shades (several stand on one page).
const RIBBON = { campaign: ['#b4662a', '#f4c987'], rivals: ['#8e2f2b', '#e9ddc9'], weapons: ['#45525f', '#d8b27a'], flying: ['#2d5a80', '#dfe6ea'], daily: ['#3d6a50', '#ead9a8'] };
export function medalArt(m, id = m.id, size = 90) {
  const [a, b] = RIBBON[m.group] ?? RIBBON.weapons, mark = String(m.mark ?? ''), font = mark.length > 3 ? 13 : mark.length > 2 ? 16 : 21;
  return `<svg viewBox="0 0 80 116" width="${size}" height="${Math.round(size * 1.45)}" aria-hidden="true"><defs><radialGradient id="mg-${id}" cx=".34" cy=".26" r=".95"><stop offset="0" stop-color="#fff0cf"/><stop offset=".3" stop-color="#eebb70"/><stop offset=".68" stop-color="#b2763a"/><stop offset="1" stop-color="#63401f"/></radialGradient><linearGradient id="mr-${id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".55" stop-opacity="0"/><stop offset="1" stop-opacity=".42"/></linearGradient></defs>`
    + `<path d="M19 0H61V33L40 47L19 33Z" fill="${a}"/><path d="M34 0H46V43L40 47L34 43Z" fill="${b}"/><path d="M23 0H26.5V38L23 35.7ZM53.5 0H57V35.7L53.5 38Z" fill="${b}" opacity=".75"/><path d="M19 0H61V33L40 47L19 33Z" fill="url(#mr-${id})"/>`
    + `<circle cx="40" cy="48" r="5" fill="none" stroke="#c98f4c" stroke-width="2.4"/><circle cx="40" cy="82" r="32" fill="url(#mg-${id})"/><circle cx="40" cy="82" r="31.2" fill="none" stroke="#ffe3b0" stroke-opacity=".55" stroke-width="1"/><circle cx="40" cy="82" r="27.6" fill="none" stroke="#4e3015" stroke-opacity=".7" stroke-width="2" stroke-dasharray=".1 3.51" stroke-linecap="round"/>`
    + `<circle cx="40" cy="82" r="23.6" fill="#7b4c22" fill-opacity=".3" stroke="#4e3015" stroke-opacity=".6" stroke-width="1"/><path d="M18.5 74A23 23 0 0 1 50 60.5" fill="none" stroke="#fff3d6" stroke-opacity=".75" stroke-width="1.3" stroke-linecap="round"/>`
    + `<text x="40" y="${82 + font * 0.36 + 1}" text-anchor="middle" font-size="${font}" fill="#ffe9c2" fill-opacity=".5">${mark}</text><text x="40" y="${82 + font * 0.36}" text-anchor="middle" font-size="${font}" fill="#2e1a09">${mark}</text></svg>`;
}

// A grade's mark, struck in gold: the insignia (progress-career.js) three times over: its shadow, itself in the shades of the metal, and the light along its upper edge.
export function gradeArt(grade, size = 190) {
  const s = insignia(grade, size), body = s.slice(s.indexOf('>') + 1, s.lastIndexOf('</svg>')), in_ = (attrs, paint) => `<g ${attrs}>${body.replaceAll('currentColor', paint)}</g>`;
  return `${s.slice(0, s.indexOf('>') + 1)}<defs><linearGradient id="hn-gold" gradientUnits="userSpaceOnUse" x1="8" y1="2" x2="36" y2="48"><stop offset="0" stop-color="#ffedc4"/><stop offset=".34" stop-color="#ffc474"/><stop offset=".72" stop-color="#c98540"/><stop offset="1" stop-color="#8a5526"/></linearGradient></defs>`
    + in_('transform="translate(0 1.1)" stroke="#2b190a" stroke-opacity=".9"', '#2b190a') + in_('stroke="url(#hn-gold)"', 'url(#hn-gold)') + in_('transform="translate(0 -.9)" stroke="#fff6de" stroke-width=".45" stroke-opacity=".75"', 'none') + '</svg>';
}

export function installHonours({ start, picture = () => {}, behind = () => null, launch = null, still = () => false } = {}) {
  const page = $('honours'); if (!page) return false;
  let medals = [], paints = [], ended = -1e9, opened = 0, now = null, shown = null;
  on('begin', () => { page.hidden = true; now = null; });
  // (one won in the hangar, by buying the last aircraft, is told there)
  on('medal', m => { if (!game.hangar?.isOpen && m?.id) medals.push({ id: m.id, name: m.name, pay: m.pay ?? 0 }); }); on('won-paint', x => { if (!game.hangar?.isOpen) paints.push(x); });
  on('end', () => { ended = performance.now(); });

  // It stands in the main menu's place, once, whenever that would come back: from a debrief, the end of a free flight, the hangar, and from the title. Not in the moment a flight ends: that has a page of its own coming.
  function look() {
    if (game.started || start.hidden || !page.hidden || game.hangar?.isOpen || document.body.classList.contains('fronted') || !document.body.classList.contains('ready')) return;
    const p = game.progress, h = p && honoursOf({ news: p.news, medals }); if (!h) return;
    const wait = 900 - (performance.now() - ended); if (wait > 0) { setTimeout(look, wait + 20); return; }
    try { open(h); } catch (e) { console.warn('What was won has no page:', e?.message ?? e); shut(); }
  }
  if (typeof MutationObserver === 'function') new MutationObserver(look).observe(start, { attributes: true, attributeFilter: ['hidden'] });

  const row = (badge, name, say, end) => { const d = el('div', 'hn'), w = el('span'), i = el('i'); i.innerHTML = badge; w.append(el('b', '', name), el('em', '', say)); d.append(i, w); if (end) d.append(el('u', '', end)); return d; };
  const pay = n => (n > 0 ? `+${num(n)}` : '');
  function open(h) {
    const p = game.progress, H = game.hangar, one = h.jets.length === 1, a = h.jets.length ? airframeById(h.jets.at(-1)) : null, s = p.standing, rows = [], hall = !!a && typeof H?.open === 'function';
    p.news = []; medals = []; now = h; opened = performance.now(); for (const id of h.jets) p.told?.(id);
    page.dataset.hero = h.hero; start.hidden = true; $('hn-pic').hidden = hall; $('hn-art').textContent = ''; $('hn-jets').textContent = ''; $('hn-jets').hidden = h.jets.length < 2;
    if (hall) { H.open({ tab: 'jets', jet: a.id, pick: true }); game.sound?.setScene?.('title'); } else picture($('hn-pic'), behind());
    page.hidden = false;
    // the words of what matters most
    $('hn-sub').textContent = h.hero === 'jet' ? 'Won, not bought' : h.hero === 'grade' ? 'Promoted' : h.medals.length > 1 ? 'On your record' : 'Medal';
    if (h.hero === 'jet') { show(a.id); if (!one) { $('hn-name').textContent = `${many(h.jets.length)} aircraft are yours`; $('hn-jets').append(...h.jets.map(tile)); mark(); } }
    else if (h.hero === 'grade') { $('hn-name').textContent = h.grade.name; $('hn-say').textContent = h.grade.pay ? `${num(h.grade.pay)} credits with it.` : ''; }
    else { const m = medalById(h.medals[0].id); $('hn-name').textContent = h.medals.length > 1 ? `${many(h.medals.length)} medals` : m?.name ?? h.medals[0].name; $('hn-say').textContent = h.medals.length > 1 ? '' : [m?.how, h.medals[0].pay ? `${num(h.medals[0].pay)} credits with it.` : ''].filter(Boolean).join(' '); }
    // (a grade: how far it is to the one above)
    const rail = $('hn-rail'); rail.hidden = h.hero !== 'grade'; if (!rail.hidden) { rail.firstChild.firstChild.style.transform = `scaleX(${Math.max(0.01, s.part).toFixed(3)})`; rail.lastChild.textContent = s.next ? `${num(s.togo)} points to ${s.next.name.toLowerCase()}, grade ${h.grade.grade + 1} of ${GRADES.length - 1}` : 'There is nothing above it'; }
    // drawn large at the right: the grade's mark, or up to three medals
    const art = $('hn-art'); if (h.hero === 'grade') art.innerHTML = gradeArt(h.grade.grade); else if (h.hero === 'medal') for (const [i, x] of h.medals.slice(0, 3).entries()) { const m = medalById(x.id); if (!m) continue; const d = el('span'); d.style.setProperty('--i', i); d.innerHTML = medalArt(m, `big${i}`, h.medals.length > 1 ? 112 : 150); art.append(d); }
    // and the rest of it, a line each
    if (h.grade && h.hero !== 'grade') rows.push(row(insignia(h.grade.grade, 30), `Promoted: ${h.grade.name.toLowerCase()}`, s.next ? `Next: ${s.next.name.toLowerCase()}` : 'There is nothing above it', pay(h.grade.pay)));
    if (h.hero !== 'medal' || h.medals.length > 1) for (const x of h.medals) { const m = medalById(x.id); rows.push(row(m ? medalArt(m, m.id, 26) : '', m?.name ?? x.name, m?.how ?? '', pay(x.pay))); }
    for (const x of paints) rows.push(row('<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M4 5H17V11H4ZM17 8H20V14H11V20" fill="none" stroke="currentColor" stroke-width="2"/></svg>', x.name, 'New paint, in the hangar', '')); paints = [];
    const box = $('hn-rows'); box.textContent = ''; rows.forEach((r, i) => { r.style.setProperty('--i', i); box.append(r); }); box.append(el('p')); fit();
    for (const [id, on] of [['hn-hangar', !!a], ['hn-fly', !!a]]) $(id).hidden = !on; $('hn-menu').classList.toggle('main', !a);
    page.classList.remove('struck'); if (!still()) { void page.offsetWidth; page.classList.add('struck'); }
    (a ? $('hn-fly') : $('hn-menu')).focus({ preventScroll: true });
    // (the word that goes with it, and the sting: an aircraft's own line, a promotion's, or the chime of a medal and now and then what Sundial says of one)
    const S = game.sound; if (a) S?.say?.(wonKey(a.id), { who: 'awacs', text: WON[a.id] ?? '', every: 5 }); else if (h.grade && VOICE.promoted) S?.say?.('promoted'); else S?.say?.('medal', { every: 45 });
    if (h.hero !== 'medal' && S?.sting) S.sting('win'); else S?.play?.('medal');
  }
  // the aircraft in the hall, and its words. (Several at once, as an old record may bring: a strip of them, and each in its turn)
  function show(id) {
    const a = airframeById(id); if (!a) return; if (shown !== id && now.jets.length > 1) game.hangar?.showJet?.(id); shown = id;
    if (now.jets.length === 1) $('hn-name').textContent = a.name; $('hn-say').textContent = `${now.jets.length > 1 ? `${a.name}. ` : ''}${a.kind}. ${wonHow(a)}: done.`;
  }
  const mark = () => { for (const b of $('hn-jets').children) b.setAttribute('aria-pressed', String(b.dataset.jet === shown)); };
  function tile(id) {
    const a = airframeById(id), b = el('button', 'pk-jet'); b.dataset.jet = id; b.innerHTML = `<svg viewBox="0 0 50 38" aria-hidden="true"><path d="${OUTLINES[id] ?? ''}"/></svg>`; b.append(el('b', '', a.short), el('span', '', medalById(a.prize)?.name ?? ''));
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
  press('hn-hangar', () => { const id = shown; shut(true); game.hangar?.open?.({ tab: 'jets', jet: id }); });
  press('hn-fly', () => { const id = shown, p = game.progress, go = () => { page.hidden = true; now = shown = null; game.begin?.(); if (!game.started) { game.hangar?.close?.(true); start.hidden = false; } }; p.select('jet', id); p.seen(id); if (launch) launch(id, go); else go(); });
  // (a tap beside the buttons leads on as well, but not where the aircraft stands to be looked at)
  page.addEventListener('click', e => { if (now && now.hero !== 'jet' && !e.target.closest?.('button') && performance.now() - opened > 900) { game.sound?.click?.(); shut(); } });
  return { look, open, shut, fit, get up() { return !page.hidden; }, get waiting() { return !!honoursOf({ news: game.progress?.news, medals }); } };
}
