// What the pages of the menus share: which way a page comes in, the ring that glides from button to button, figures that run
// up, the shoulder buttons; and the debrief, dressed from what the sortie brought (its words are missions.js's own).
// menus.js starts it. The styles are in index.html, "the pages of the menus". docs/MENUS.md, "How the pages move".
import { game, on } from './game.js';
import { airframeById } from './airframes.js';
import { medalById } from './medals.js';
import { OUTLINES } from './hangar-outlines.js';
import { jetPic } from './jet-pics.js';
import { skyPic } from './menu-pics.js';

const $ = id => document.getElementById(id), num = n => Math.round(n).toLocaleString('en-US');
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const later = f => (globalThis.requestAnimationFrame ?? setTimeout)(f);
export const calm = () => { try { return !!matchMedia('(prefers-reduced-motion:reduce)').matches; } catch { return true; } };

// A figure that runs up to `to`: quick at first, slowing as it arrives. `still`: put it there at once.
const running = new Map();
export function runUp(e, to, { from = 0, ms = 800, wait = 0, say = num, still = calm() } = {}) {
  if (!e) return; running.get(e)?.stop();
  const put = v => { const t = say(v); if (e.textContent !== t) e.textContent = t; };
  if (still || !(Math.abs(to - from) > 0)) { put(to); return; }
  const t0 = performance.now() + wait, job = { over: false, stop() { job.over = true; running.delete(e); }, end() { job.stop(); put(to); } };
  const step = () => { if (job.over) return; const f = Math.min(1, Math.max(0, (performance.now() - t0) / ms)); if (f >= 1) { job.end(); return; } put(from + (to - from) * (1 - (1 - f) ** 3)); later(step); };
  running.set(e, job); put(from); later(step);
}
export const settle = () => { for (const j of [...running.values()]) j.end(); };
const figure = t => { const n = Number(String(t).replace(/[−–]/g, '-').replace(/[^\d.-]/g, '')); return Number.isFinite(n) && /\d/.test(t) ? n : null; };

// What a sortie brought: what he has now against what he had as it began. Pure (tools/menupagestest.node.mjs).
//   { credits, jets: [ids], paints: [ids], medals: [names], rose: { grade, name } or null } twice; how he landed, if he did; what a paint is called
export function haul(was, now, landing = null, paintById = () => null) {
  const fresh = (a = [], b = []) => b.filter(x => !a.includes(x)), out = [], n = (now?.credits ?? 0) - (was?.credits ?? 0);
  if (n > 0) out.push({ kind: 'credits', head: 'Credits', n });
  if (now?.rose) out.push({ kind: 'grade', head: 'Promoted', name: now.rose.name, grade: now.rose.grade });
  // (several aircraft at once, as an old record may bring, stand on one card, the last of them in the picture)
  const jets = fresh(was?.jets, now?.jets), names = jets.map(id => airframeById(id)?.short ?? id); if (jets.length) out.push({ kind: 'jet', head: jets.length > 1 ? `${jets.length} new aircraft` : 'New aircraft', id: jets.at(-1), name: jets.length > 2 ? `${names.at(-1)} and ${jets.length - 1} more` : names.join(', ') });
  for (const id of fresh(was?.paints, now?.paints)) { const p = paintById(id); if (p?.name) out.push({ kind: 'paint', head: 'New paint', id, name: p.name }); }
  if (landing?.landed && landing.marks?.name) out.push({ kind: 'landing', head: 'Landing', name: landing.marks.name });
  const medals = now?.medals ?? []; if (medals.length) out.push({ kind: 'medal', ids: now.ribbons ?? [], head: medals.length > 1 ? `${medals.length} medals` : 'Medal', name: medals.length > 2 ? `${medals.slice(0, 2).join(', ')} and ${medals.length - 2} more` : medals.join(', ') });
  return out;
}

// How far a score came on the way from rank to rank: a step each for C, B, A and S with how much of it was done (0 to 1), and what the next one takes: { steps: [[letter, part]], next, more }. Pure.
export function rungs(score, takes) {
  const { B, A, S } = takes ?? {}; if (!(B > 0 && A > B && S > A)) return null; const part = (from, to) => Math.min(1, Math.max(0, (score - from) / (to - from)));
  const next = score >= S ? null : score >= A ? 'S' : score >= B ? 'A' : 'B'; return { steps: [['C', part(0, B)], ['B', part(B, A)], ['A', part(A, S)], ['S', score >= S ? 1 : 0]], next, more: next ? Math.ceil(takes[next] - score) : 0 };
}

export function installPages({ live = true, picture = () => {}, pictureOf = () => null, foeOf = () => null } = {}) {
  const body = document.body, still = () => !live || calm();

  // (a controller that can, gives a knock as a rank is struck and as he launches: the setting is Controller rumble)
  const thud = k => { if (body.classList.contains('pad')) game.haptics?.pulse?.(k, k * 0.6, 130); };

  // ---- which way a page comes in: from the right going on, from the left going back
  addEventListener('click', e => { const b = e.target?.closest?.('button'); if (b) body.toggleAttribute?.('data-went', b.matches('[data-back],#set-back,#help-back') || (b.id === 'resume' && !game.started)); }, true);

  // Where the world's own picture changes under the pages (the sky, the hall, the briefing's table) it melts from the one into the other (round 27; it went from an evening sky to a dark hall in one frame, and from
  // the table to the hall by way of a white flash): what stands there as the button is pressed, the picture on the canvas or the page's photograph, is laid over the new one, under every word, and is gone in a
  // third of a second. One more picture drawn at the press, at half its size, and nothing after. A press that leads nowhere melts a picture into itself.
  const MELTS = '#hangar-open,#hg-back,#ml-open,#mission-rows button.on,#br-next,#pk-back,#fr-next,#af-hangar,#hn-hangar,#hn-menu'; let over = null, melting = null;
  function melt() {
    const view = $('view'); if (!live || calm() || game.started || !view || !body.animate) return;
    if (!over) { over = el('div'); over.id = 'melt'; over.setAttribute('aria-hidden', 'true'); over.append(el('canvas'), el('i'), el('i')); view.after(over); }
    const [cv, pic, shade] = over.children, lies = [...document.querySelectorAll('.pic i')].filter(x => x.getClientRects().length && x.style.backgroundImage && !x.closest('#go-card')).pop();
    try {
      cv.hidden = !!lies; pic.hidden = shade.hidden = !lies;
      if (lies) { const r = lies.getBoundingClientRect(), s = getComputedStyle(lies); pic.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;background:${s.backgroundPosition}/cover no-repeat;background-image:${s.backgroundImage};-webkit-mask-image:${s.webkitMaskImage || s.maskImage}`; shade.style.background = getComputedStyle(lies.parentElement, '::after').background; }
      else {
        if (game.table?.on) game.table.draw(0.001); else if (typeof game.draw === 'function') game.draw(); else return;          // (the canvas only holds its picture until the browser has shown it)
        cv.width = Math.max(1, view.width >> 1); cv.height = Math.max(1, view.height >> 1); cv.getContext('2d').drawImage(view, 0, 0, cv.width, cv.height);
      }
      over.hidden = false; melting?.cancel(); const mine = melting = over.animate([{ opacity: 1 }, { opacity: 1, offset: 0.12 }, { opacity: 0 }], { duration: 380, easing: 'ease-in-out' });
      mine.onfinish = () => { if (mine !== melting) return; melting = null; over.hidden = true; cv.width = cv.height = 1; };
    } catch (e) { over.hidden = true; melting = null; }
  }
  addEventListener('click', e => { if (e.target?.closest?.(MELTS)) melt(); }, true);
  on('begin', () => { melting?.cancel(); melting = null; if (over) over.hidden = true; });

  // Nothing is ever black between two pages: under the new page's photograph, while it comes up (half a second, `pic-in`), lies what was there before: the photograph of the page he came from, or, from the main
  // menu and the hangar, the world itself (its last picture stands on the canvas; the page's own dark ground closes over it). One thin shade goes over the change, so that words that part and words that come do not jar.
  const dark = el('i'); dark.id = 'page-dark'; dark.setAttribute('aria-hidden', 'true'); body.append(dark); let dip = null;
  if (live && typeof MutationObserver === 'function') {
    const photo = p => (p.id === 'mission' ? [...p.querySelectorAll('.pic')].find(x => !x.closest('[hidden]')) : p.querySelector?.(':scope>.pic')) ?? null, NIGHT = '#0a0f16', CLEAR = 'rgba(10,15,22,0)';
    const seen = new MutationObserver(list => {
      if (game.started || still() || !dark.animate || !list.some(m => !m.target.hidden)) return;
      dip?.cancel(); if (!melting) dip = dark.animate([{ opacity: 0.16, visibility: 'visible' }, { opacity: 0, visibility: 'visible' }], { duration: 200, easing: 'ease-out' });
      const come = list.find(m => !m.target.hidden && photo(m.target)), box = come && photo(come.target); if (!box) return;
      const gone = list.find(m => m.target.hidden && m.target !== come.target && m.target.querySelector?.('.pic')), was = gone && [...gone.target.querySelectorAll('.pic')].map(x => x.dataset.url).filter(Boolean).pop();
      if (was) { const i = el('i'); i.className = 'was'; i.style.backgroundImage = `url(${was})`; box.prepend(i); setTimeout(() => i.remove(), 620); }
      else for (const x of come.target.id === 'mission' ? [come.target, box] : [box]) x.animate([{ backgroundColor: CLEAR }, { backgroundColor: CLEAR, offset: 0.5 }, { backgroundColor: NIGHT }], { duration: 520 });
    });
    for (const id of ['start', 'free', 'pick', 'pilot', 'after', 'honours', 'hangar', 'mission', 'mission-list', 'mission-brief']) { const p = $(id); if (p) seen.observe(p, { attributes: true, attributeFilter: ['hidden'] }); }
  }

  // ---- the ring glides: a second outline runs from where it was to where it is (transform and opacity alone)
  const glide = el('i'); glide.id = 'glide'; glide.setAttribute('aria-hidden', 'true'); body.append(glide);
  let was = null, run = null;
  addEventListener('focusin', e => {
    const b = e.target, nav = game.nav; if (!nav?.show || !b?.matches?.('button')) { was = null; return; }
    // (measured once the list it is in has slid it into view)
    Promise.resolve().then(() => {
      const r = b.getBoundingClientRect(), old = was; was = { panel: nav.panel, x: r.left, y: r.top, w: r.width, h: r.height };
      if (!old || old.panel !== nav.panel || !r.width || still() || !glide.animate || Math.hypot(old.x - r.left, old.y - r.top) > 520) return;
      glide.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
      run?.cancel(); run = glide.animate([{ opacity: 0.95, visibility: 'visible', transform: `translate(${old.x - r.left}px,${old.y - r.top}px) scale(${old.w / r.width},${old.h / r.height})` }, { opacity: 0.8, transform: 'none', offset: 0.8 }, { opacity: 0, visibility: 'visible', transform: 'none' }], { duration: 170, easing: 'cubic-bezier(.2,.75,.2,1)' });
    });
  });
  addEventListener('pointerdown', () => { was = null; }, { capture: true, passive: true });

  // ---- L1 and R1: a page that has something to turn says what by `turns.set(panel id, fn(+1 or -1))`. (Settings and the hangar read them themselves.) Options opens Settings from the main menu, and closes it.
  const turns = new Map(); let down = true, seen = null;
  on('frame', () => {
    const p = game.nav?.panel; if (!p || game.started || !game.nav.show && !body.classList.contains('pad')) { seen = p; down = true; return; } if (p !== seen) { seen = p; down = true; }
    const fn = turns.get(p.id), door = p.id === 'start' ? $('settings-open') : p.id === 'menu' ? $('resume') : null; if (!fn && !door) return;
    let by = 0, opt = false; try { for (const g of navigator.getGamepads?.() ?? []) if (g?.connected) { by = (g.buttons[5]?.pressed ? 1 : 0) - (g.buttons[4]?.pressed ? 1 : 0); opt = !!g.buttons[9]?.pressed; break; } } catch { /* none to be read */ }
    if (!down && opt && door) door.click(); else if (!down && by && fn) { fn(by); game.sound?.ui?.('uiNext'); } down = !!by || opt;
  });

  // ---- the pause menu says what is being flown, and what is asked just now
  const where = $('menu-where'); let task = '', what = null;
  on('mission:start', m => { what = m?.name ?? null; task = ''; }); on('mission:objective', o => { task = o?.text ?? ''; }); on('begin', o => { if (o?.mode !== 'mission') { what = o?.mode === 'school' ? 'Flight school' : o?.mode === 'proving' ? 'Proving flight' : 'Free flight'; task = ''; } });
  on('pause', up => { if (up && where) { const C = game.combat, far = what !== 'Free flight' ? '' : C?.wave > 0 ? `Wave ${C.wave}, ${C.player?.kills ?? 0} shot down${C.calls?.pot ? `, bonus ${num(C.calls.pot)}` : ''}` : C?.calls?.pot ? `Bonus ${num(C.calls.pot)}` : ''; where.textContent = [what, task || far].filter(Boolean).join(' \u00b7 '); } });
  const menu = $('menu'); if (menu && typeof MutationObserver === 'function') new MutationObserver(() => { if (!menu.hidden && menu.classList.contains('settings') && where) where.textContent = 'Kept on this device'; }).observe(menu, { attributes: true, attributeFilter: ['hidden'] });

  // ---- the debrief: the mission's own picture behind it, the figures run up, the rank struck, and what was won
  const sheet = $('mission-debrief'), won = $('db-won'); let had = null, last = null, medals = [], ribbons = [], rose = null, blow = 0, drawn = 0, paintOf, art;
  const has = () => { const p = game.progress, o = p?.record?.owned; return { credits: p?.credits ?? 0, jets: [...o?.jets ?? []], paints: [...o?.paints ?? []] }; };
  on('begin', () => { if (sheet) sheet.hidden = true;          // (a flight puts away the whole panel and leaves this page showing in it: the next debrief would not count as opened, and stand in the words of the last)
    had = has(); medals = []; ribbons = []; rose = last = null; if (!paintOf) import('./paint.js').then(m => { paintOf = m.paintById; }); if (!art && live) import('./medal-art.js').then(m => { art = m; }, () => {}); });          // (the paints' names and the ribbons are not needed before the title)
  on('medal', m => { if (m?.name && !medals.includes(m.name)) { medals.push(m.name); ribbons.push(m.id); } });
  on('grade', g => { rose = g?.name ? g : null; });
  on('mission:end', m => { last = m; });
  function chip(x) {
    const jet = x.kind === 'jet', c = el(jet && game.hangar?.open ? 'button' : 'div', 'won'); c.dataset.kind = x.kind; if (jet && game.hangar?.open) c.addEventListener('click', () => see(x.id, c));
    if (jet) { const p = el('em', 'jp'); jetPic(p, x.id); c.append(p); }
    const t = el('span'); t.append(el('i', '', x.head), el('b', '', x.kind === 'credits' ? `+${num(x.n)}` : x.name)); c.append(t);
    if (x.kind === 'grade' && art) c.insertAdjacentHTML('afterbegin', art.gradeArt(x.grade, 34, `dg${++drawn}`));
    if (x.kind === 'medal' && art && x.ids?.length) { const bars = x.ids.map(medalById).filter(Boolean).slice(0, 9); c.insertAdjacentHTML('afterbegin', art.rackArt(bars, bars.length > 4 ? 3 : Math.min(2, bars.length), `dm${++drawn}`)); }          // (their ribbons before their names)
    return c;
  }
  // what was won has the room under the note: when that is short the cards are cut smaller, then the paint goes, then how he landed, then the medals (the hangar tells of them all)
  // (upright the rows of the score stand under it, and slide when they are short of room: they are counted too, whichever side is up, and all but the aircraft makes way for them)
  function fit() {
    if (!won || !sheet || sheet.hidden) return; const col = won.parentElement, rows = $('db-table'), path = $('db-path'), slides = rows && path && getComputedStyle(rows).overflowY === 'auto';
    const cut = () => { if (!slides) return false; const a = rows.hidden, b = path.hidden; rows.hidden = false; path.hidden = true; const o = rows.scrollHeight > rows.clientHeight + 2; rows.hidden = a; path.hidden = b; return o; }, over = k => col.scrollHeight > col.clientHeight + 2 || k !== 'jet' && cut();
    sheet.classList.remove('tight'); for (const c of won.children) c.hidden = false; if (!over()) return;
    sheet.classList.add('tight'); if (!won.hidden) for (const k of ['paint', 'landing', 'medal', 'jet']) { if (!over(k)) return; const c = won.querySelector(`[data-kind="${k}"]`); if (c) c.hidden = true; }
  }
  addEventListener('resize', fit);
  // the ranks as four steps under the points, and how much more the next one takes in place of what an S does
  let rail = null;
  function ladder(m) {
    const r = live && last.won && !last.resumed ? rungs(last.score, m?.takes?.(last.level)) : null, note = $('db-note'), under = $('db-rank'); if (rail) rail.hidden = !r; $('db-best')?.toggleAttribute('data-best', /^New best/.test($('db-best').textContent)); if (!r || !under) return;
    if (!rail) { rail = el('div'); rail.id = 'db-rail'; for (let i = 0; i < 4; i++) { const s = el('span'), b = el('i'); b.append(el('u')); s.append(b, el('b')); s.style.setProperty('--i', i); rail.append(s); } under.after(rail); }
    r.steps.forEach(([k, part], i) => { const s = rail.children[i]; s.firstChild.firstChild.style.transform = `scaleX(${part.toFixed(3)})`; s.lastChild.textContent = k; s.toggleAttribute('data-now', k === last.rank); });
    if (r.next && /^An S takes/.test(note?.textContent ?? '')) note.textContent = `${num(r.more)} more for an ${r.next}.`.replace('an B', 'a B') + (r.next === 'S' ? '' : ` An S takes ${num(Math.ceil(m.takes(last.level).S))}.`);
  }
  // an aircraft won: a press on its card is a look at it in the hall, and Back from there leads back to this page (its own card on the main menu is not wanted any more, then)
  function see(id, card) {
    const page = card.closest('section'), p = game.progress; if (!page || game.started) return; settle(); game.sound?.ui?.('uiOpen'); if (Array.isArray(p?.news)) p.news = p.news.filter(n => n.prize !== id);
    page.hidden = true; game.hangar.open({ tab: 'jets', jet: id, then: () => { page.hidden = false; game.ui.start.hidden = true; game.sound?.setScene?.('debrief'); card.focus({ preventScroll: true }); } });
  }
  function dress() {
    if (!sheet || !last) return;
    const m = game.missions?.about?.(last.daily ? 'daily' : last.id), quiet = still(), lost = !last.won;
    sheet.dataset.won = lost ? '0' : '1'; sheet.dataset.rank = lost ? '' : last.rank ?? '';
    picture($('db-pic'), m ? pictureOf(m) : skyPic('dusk'));
    ladder(m);          // (before the cards: they have the room that is left)
    const next = $('db-next'), to = next?.dataset.mission ? game.missions?.about?.(next.dataset.mission) : null; if (next) { if (to?.name) next.dataset.say = to.name; else delete next.dataset.say; }
    if (won) {
      const list = haul(had, { ...has(), medals, ribbons, rose }, game.landing?.result, paintOf); won.textContent = ''; list.forEach((x, i) => { const c = chip(x); c.style.setProperty('--i', i); won.append(c); }); won.hidden = !live || !list.length;
      sheet.classList.toggle('dressed', live);          // (what the chips say is not said again in a sentence)
      fit();
      const c = won.querySelector('[data-kind="credits"] b'), n = list.find(x => x.kind === 'credits')?.n; if (c) runUp(c, n, { wait: 500, ms: 900, still: quiet, say: v => `+${num(v)}` });
    }
    [...$('db-table')?.children ?? []].forEach((x, i) => x.style.setProperty('--i', Math.floor(i / 3)));
    const total = $('db-total'), sum = $('db-table')?.lastElementChild, n = figure(total?.textContent ?? '');
    if (n != null) { const o = { wait: 150, ms: 850, still: quiet }; runUp(total, n, { ...o, say: v => `${num(v)} points` }); if (sum && figure(sum.textContent) === n) runUp(sum, n, o); }
    if (sides) { sides.hidden = !live || !me.path?.any; side(sides.hidden ? 'score' : 'path'); }          // (the flight draws itself while the rank is on its way; the rows of the score are the other side)
    clearTimeout(blow); sheet.classList.remove('struck'); if (quiet) return;
    void sheet.offsetWidth; sheet.classList.add('struck');          // (the rows come one after another, then the rank comes down: the styles keep the time)
    // (soft ticks as the points run up; an aircraft won comes last of all, after the rank, with its own rise)
    const now = (name, ms) => setTimeout(() => { if (!sheet.hidden && sheet.classList.contains('struck')) game.sound?.ui?.(name); }, ms); if (n > 0) now('uiCount', 150); if (won?.querySelector('[data-kind="jet"]:not([hidden])')) now('uiWon', 1560);
    blow = setTimeout(() => { if (!sheet.hidden && sheet.classList.contains('struck')) { game.sound?.ui?.(lost ? 'ui-back' : 'uiStamp'); thud(lost ? 0.35 : 0.8); } }, 1130);
  }
  // the campaign's end: its rows one after another, the points of it all run up, and the rank struck last
  const last_ = $('mission-end'); if (last_ && live && typeof MutationObserver === 'function') new MutationObserver(() => {
    last_.classList.remove('struck'); if (last_.hidden || still()) return; [...$('end-table')?.children ?? []].forEach((x, i) => x.style.setProperty('--i', Math.floor(i / 5)));
    const t = $('end-total'), n = figure(t?.textContent ?? ''); if (n != null) runUp(t, n, { wait: 300, ms: 1200, say: v => `${num(v)} points` }); void last_.offsetWidth; last_.classList.add('struck');
    setTimeout(() => { if (!last_.hidden && last_.classList.contains('struck')) { game.sound?.ui?.('uiStamp'); thud(0.9); } }, 1690);
  }).observe(last_, { attributes: true, attributeFilter: ['hidden'] });
  // its two sides: the score, and where he flew (menu-path.js, which menus.js hands over once it has come)
  const sides = $('db-tabs'), side = to => { if (!sides) return; for (const b of sides.children) b.setAttribute('aria-pressed', String(b.dataset.db === to)); $('db-table').hidden = to !== 'score'; $('db-path').hidden = to !== 'path'; if (to === 'path') me.path?.show(); };
  sides?.addEventListener('click', e => { const b = e.target.closest?.('button'); if (!b) return; if (b.dataset.db === 'path' && !$('db-path').hidden && body.classList.contains('holo')) game.table?.retell?.(); else side(b.dataset.db); });

  // ---- between the last press and the flight: the mission's name over its picture while the world is made ready, a second at the most
  const card = $('go-card'); let busy = false, pass = false;
  // (a duel: the rival's aircraft is the photograph; the two names under it)
  function facing({ name, jet, badge }) {
    let box = $('gc-duel'); const own = game.progress?.selected?.jet; if (!box) { box = el('div'); box.id = 'gc-duel'; card.append(box); } box.textContent = '';
    for (const [k, who, id, face] of [['me', 'Ember One', own, `<svg viewBox="0 0 50 38" aria-hidden="true"><path d="${OUTLINES[own] ?? ''}"/></svg>`], ['foe', name, jet, badge]]) { const d = el('div', k), w = el('p'); w.innerHTML = face; w.append(el('b', '', who), el('span', '', airframeById(id)?.name ?? '')); d.append(w); box.append(d); }
  }
  function launch({ name = '', say = '', pic = null, foe = foeOf(name) } = {}, go) {
    if (busy) return; if (!card || still()) { go(); return; }
    busy = true; $('gc-name').textContent = name; $('gc-say').textContent = say; $('gc-pic').style.backgroundImage = pic ? `url(${pic})` : 'none'; if (foe) facing(foe);
    card.className = foe ? 'in duel' : 'in'; card.hidden = false; game.sound?.ui?.('uiLaunch'); thud(0.45);
    const away = () => { if (!busy) return; busy = false; card.className = foe ? 'out duel' : 'out'; setTimeout(() => { if (!busy) card.hidden = true; }, 400); };
    setTimeout(() => {
      const from = performance.now(); let n = 0; try { go(); } catch (e) { console.error('The flight did not begin:', e); }
      const off = on('frame', () => { if (++n < 4 || performance.now() - from < (foe ? 1150 : 650)) return; off(); away(); }); setTimeout(away, 7000);          // (whatever happens it does not stay; the wait for shaders in the first seconds after the title is six at the most, and sends no 'frame')
    }, 280);
  }
  addEventListener('click', e => { if (busy && !pass) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);          // (Circle must not go back under it)
  for (const b of [$('db-again'), $('db-from'), $('db-easier')]) b?.addEventListener('click', e => {
    if (pass || !last || !card || still()) return; e.stopImmediatePropagation(); const m = game.missions?.about?.(last.daily ? 'daily' : last.id);
    me.launch({ name: m?.name ?? '', say: m?.place ?? '', pic: pictureOf(m) }, () => { pass = true; try { b.click(); } finally { pass = false; } });
  }, true);

  // (a finger or a button that will not wait: everything is there at once)
  const hurry = () => { for (const p of [sheet, last_]) if (p && !p.hidden && p.classList.contains('struck')) { settle(); p.classList.remove('struck'); } };
  $('mission')?.addEventListener('pointerdown', hurry, { capture: true, passive: true });
  if (sheet && typeof MutationObserver === 'function') new MutationObserver(() => { if (sheet.hidden) { hurry(); return; } try { dress(); } catch (e) { console.warn('The debrief is plain:', e?.message ?? e); } }).observe(sheet, { attributes: true, attributeFilter: ['hidden'] });

  const me = { turns, runUp, dress, fit, hurry, launch, chip, won: () => haul(had, { ...has(), medals, ribbons, rose }, game.landing?.result, paintOf), path: null, turnSide: () => { if (!sides || sides.hidden) return false; hurry(); side($('db-path').hidden ? 'path' : 'score'); return true; } }; return me;
}
