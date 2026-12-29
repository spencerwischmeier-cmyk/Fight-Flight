// The page the campaign opens on: its eight acts side by side, each a slice of its own country (upright: one over another), one of them open. docs/MENUS.md, "The eight acts".
// What there is to say comes from missions.js (`game.missions.acts`: src/acts.js); this draws it, and opens the slice in the ring, under the finger, or that a finger is drawn across to.
// `Continue` is where the ring starts: he is as near to his next mission as he was when the campaign was one list.
import { game, on } from './game.js';
import { ACTS, bossOf, inWords, lastOf, missionOf } from './acts.js';
import { hasPic, picOf } from './menu-pics.js';
import { nextWon } from './airframes.js';

const $ = id => document.getElementById(id), num = n => Math.round(n).toLocaleString('en-US');
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
// The picture of a country: art/pic-act-<id>.webp, or one of its missions' until it has one of its own.
const STAND = { home: 'evensong', north: 'hard-frost', desert: 'sky-noon' };
export const actPic = (id, small = true) => (hasPic(`act-${id}`) ? picOf(`act-${id}`, small) : STAND[id] ? picOf(STAND[id], small) : null);

// What is said of an act in its open slice: { state: 'done' | 'on' | 'shut' | 'soon', line, press }. Pure (tools/actstest.node.mjs). `a`: one of game.missions.acts
export function wordsOf(a) {
  if (!a.made) return { state: 'soon', line: 'In the making', press: '' };
  if (!a.open) { const last = missionOf(lastOf(ACTS[a.act - 2])); return { state: 'shut', line: last ? `Win ${last.name} to open it` : 'Not open yet', press: 'Missions' }; }
  if (a.done) return { state: 'done', line: `All ${inWords(a.missions)} cleared${a.rank ? `, rank ${a.rank}` : ''}`, press: 'Missions' };
  return { state: 'on', line: a.cleared ? `${a.cleared} of ${a.missions} cleared` : `${inWords(a.missions)[0].toUpperCase()}${inWords(a.missions).slice(1)} missions`, press: 'Missions' };
}

// The aircraft that waits in an act, in a line, or ''. a: one of game.missions.acts; owns(id): has he it? Pure.
export function winsOf(a, owns) { const w = a.made && a.open ? nextWon(ACTS[a.act - 1].missions, owns) : null; return w ? `${w.mission.name} brings the ${w.a.short}` : ''; }

export function installActs({ live = true, launch = null } = {}) {
  const page = $('mission-acts'), row = $('ac-row'); if (!page || !row || !live) return null;
  const M = () => game.missions, go = $('ac-go'), tick = () => game.sound?.click?.();
  let at = 0, list = [];
  const slices = ACTS.map(a => {
    const b = el('button', 'ac'), pic = el('i', 'im'), words = el('span', 'in'), ticks = el('span', 'tk'), jet = el('span', 'jt');
    b.dataset.act = a.act; b.type = 'button';
    const head = el('u', '', `Act ${inWords(a.act)}${a.country !== a.name ? ` \u00b7 ${a.country}` : ''}`), name = el('b', '', a.name), line = el('em', '', a.line), foot = el('span', 'ft'), how = el('q'), press = el('strong');
    foot.append(how, press); words.append(head, name, line, jet, ticks, foot);
    b.append(pic, el('span', 'no', String(a.act)), el('span', 'nm', a.name), words); row.append(b);
    return Object.assign(b, { pic, ticks, how, press, jet });
  });
  row.addEventListener('focusin', e => { const b = e.target.closest?.('.ac'); if (b && game.nav?.show) turn(+b.dataset.act); });
  // the pictures, small ones all of them: asked for behind the main menu, once
  let asked = false;
  const pictures = () => { if (asked) return; asked = true; for (const [i, a] of ACTS.entries()) { const p = actPic(a.id); if (p) slices[i].pic.style.backgroundImage = `url(${p})`; } };
  setTimeout(() => { for (const a of ACTS) { const p = actPic(a.id); if (p && !asked) new Image().src = p; } }, 6000);

  // The open slice wears its large picture (as many dots as a phone has): it comes in over the small one when it is read whole, and only where he stays for a moment. Two large ones are kept at the most: each is 8 MB in a phone's memory.
  const large = []; let rest = 0;
  function sharpen(n) {
    const a = ACTS[n - 1], b = slices[n - 1], p = actPic(a.id, false); if (!p || p === actPic(a.id)) return;
    const k = large.indexOf(b); if (k >= 0) { large.splice(k, 1); large.push(b); return; }
    const i = el('i', 'big'), g = new Image(); g.src = p; b.pic.append(i); large.push(b); while (large.length > 2) large.shift().pic.textContent = '';
    (g.decode?.() ?? Promise.resolve()).then(() => { if (i.isConnected) { i.style.backgroundImage = `url(${p})`; i.classList.add('in'); } }).catch(() => { /* the small one stays */ });
  }
  function turn(n, quiet = true) {
    n = Math.max(1, Math.min(ACTS.length, n)); if (n === at) return; at = n; if (!quiet) game.sound?.ui?.('ui-move');
    for (const b of slices) b.setAttribute('aria-pressed', String(+b.dataset.act === n));
    clearTimeout(rest); rest = setTimeout(() => { if (at === n && !page.hidden) sharpen(n); }, page.classList.contains('still') ? 0 : 220);
  }
  function fill() {
    list = M()?.acts ?? []; pictures();
    list.forEach((a, i) => {
      const b = slices[i], w = wordsOf(a); if (b.dataset.state !== w.state) b.dataset.state = w.state; b.how.textContent = w.line; b.press.textContent = w.press; { const t = winsOf(a, id => game.progress?.owns?.('jet', id)); if (b.jet.textContent !== t) b.jet.textContent = t; }
      b.setAttribute('aria-label', `Act ${inWords(a.act)}, ${a.name}, ${a.country}. ${w.line}. ${a.line}`);
      if (b.ticks.children.length !== a.missions) { b.ticks.textContent = ''; for (let k = 0; k < a.missions; k++) b.ticks.append(el('i')); }
      a.rows.forEach((r, k) => { b.ticks.children[k].className = `${r.cleared ? 'c' : a.next?.id === r.id ? 'n' : ''}${bossOf(r.id) ? ' boss' : ''}`.trim(); });
    });
    const next = M()?.next ?? null, all = list.reduce((n, a) => n + a.missions, 0), got = list.reduce((n, a) => n + a.cleared, 0), d = M()?.daily, x = M()?.extras ?? [], fresh = x.filter(q => q.unlocked && !q.cleared).length;
    $('ac-sub').textContent = got ? `${got} of ${all} missions cleared` : `${all} missions so far, one story`;
    go.hidden = !next; if (next) { go.firstChild.data = got ? 'Continue' : 'Begin'; go.dataset.say = next.name; go.dataset.mission = next.id; }
    const day = $('ac-day'); day.classList.toggle('main', !next && !d?.today?.won); day.dataset.say = d?.today?.won ? 'Won today' : 'New today';
    $('ac-extras').dataset.say = !x.length || !x[0].unlocked ? 'After act one' : fresh ? `${fresh} to fly` : 'All cleared'; $('ac-extras').hidden = !x.length;
    const r = M()?.rivals; $('ac-rivals').dataset.say = r ? `${r.beaten} of ${r.all}` : ''; $('ac-rivals').hidden = !r;
    return next;
  }
  // Written anew and shown (missions.js puts the page itself up). `from`: the act whose missions he comes back from, 'extras' or 'daily'. Says where the ring starts.
  function show(from = null) {
    const next = fill(), n = typeof from === 'number' ? from : at && from ? at : next?.act ?? list.findLast(a => a.open)?.act ?? 1; at = 0; page.classList.add('still'); turn(n); requestAnimationFrame(() => requestAnimationFrame(() => page.classList.remove('still')));
    return from === 'extras' ? $('ac-extras') : from === 'daily' ? $('ac-day') : typeof from === 'number' ? slices[n - 1] : next ? go : slices[n - 1];
  }

  // an act that is open to be looked at leads to its missions (one not opened yet as well: they say what opens them); one in the making says so, plainly
  function press(n) {
    const a = list[n - 1]; if (!a) return;
    if (a.made) { M().showAct(n); return; }
    const b = slices[n - 1]; game.sound?.ui?.('ui-back'); if (b.animate && !matchMedia('(prefers-reduced-motion:reduce)').matches) b.how.animate([{ color: '#ffb45e' }, { color: '#ffb45e', offset: 0.6 }, {}], { duration: 1100 });
  }
  // A finger: a first tap opens a slice, the next goes in; drawn across the slices it turns from one to the next, wherever it lands.
  let down = null, moved = false;
  row.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, at, id: e.pointerId }; moved = false; });
  addEventListener('pointermove', e => {
    if (!down || e.pointerId !== down.id) return; const tall = row.clientHeight > row.clientWidth, d = tall ? down.y - e.clientY : down.x - e.clientX, step = tall ? 52 : 58;
    if (!moved && Math.abs(d) < 14) return; moved = true; const n = Math.max(1, Math.min(ACTS.length, down.at + Math.trunc(d / step + Math.sign(d) * 0.45))); if (n !== at) turn(n, false);
  }, { passive: true });
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { down = null; }, { passive: true });
  row.addEventListener('click', e => {
    const b = e.target.closest?.('.ac'); if (!b) return; e.stopPropagation(); if (moved && e.detail) { moved = false; return; }
    const n = +b.dataset.act; if (n !== at && !(game.nav?.show && !e.detail)) { tick(); turn(n); return; } turn(n); tick(); press(n);
  });
  go.addEventListener('click', () => { if (go.dataset.mission) M().brief(go.dataset.mission); });
  $('ac-day').addEventListener('click', () => M().brief('daily'));
  $('ac-extras').addEventListener('click', () => M().showAct('extras'));
  $('ac-rivals').addEventListener('click', () => M().rivals && M().showRivals());
  $('ac-back').addEventListener('click', () => M().shut());
  // (L1 and R1: the next act)
  const by = n => { const m = ((at - 1 + n + ACTS.length) % ACTS.length) + 1; turn(m); if (game.nav?.show && document.activeElement?.closest?.('#ac-row')) slices[m - 1].focus({ preventScroll: true }); };
  return { show, fill, turn: by, get at() { return at; }, slices };
}
