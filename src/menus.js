// The way in: the title ("Tap to start"), the main menu, free flight's own page, the picture beside the list of missions,
// and choosing an aircraft and its special weapon before a sortie. The missions (missions.js) and the hangar (hangar.js)
// keep their own pages; this stands between them. docs/MENUS.md, "The way in".
//
// A page that a test drives (navigator.webdriver) keeps the short way of before (Free flight flies at once, a mission's row
// opens its briefing) unless the address says ?menus=1.
import { game, on } from './game.js';
import { AIRFRAMES, airframeById, bars, prizeOf } from './airframes.js';
import { OUTLINES } from './hangar-outlines.js';
import { WORLD } from './island-shape.js';

const $ = id => document.getElementById(id), num = n => Math.round(n).toLocaleString('en-US');
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
export const wanted = (params, robot = globalThis.navigator?.webdriver) => { const m = params?.get?.('menus') ?? null; return m === '0' || params?.has?.('still') ? false : m != null || !robot; };
export const SKY = {
  dusk: ['Dusk', 'Low sun, long shadows, cloud on fire'], dawn: ['Dawn', 'Cold clear air and a yellow band in the east'], noon: ['Midday', 'White heaps of cloud over blue water'],
  mist: ['Morning mist', 'The sea is hidden; the hills stand out of it'], overcast: ['Overcast', 'A low grey lid. Good for hiding, bad for finding'], night: ['Night', 'Moon, stars and the lights of the town'],
  storm: ['Storm', 'Rain, gusts and lightning. Hold on to it'], rainbow: ['After the rain', 'Sun through the last of the shower'],
};
const PICS = new Set(['last-light', 'harrow-watch', 'wasp-season', 'salt-road', 'midnight-hold', 'cold-morning', 'long-shadows', 'slow-freight', 'low-tide', 'nightwharf', 'hard-frost', 'ironwake', 'long-arms', 'needles-eye',
  'rival-tollgate', 'rival-lamplighter', 'rival-daybreak', 'rival-oldseven']), LIKE = { 'rival-magpie': 'wasp-season', 'rival-wren': 'needles-eye' };
// Which picture (art/pic-*.webp) stands for a mission: its own, one of the same place, or its sky.
export const pictureOf = m => (!m ? null : `art/pic-${PICS.has(m.id) ? m.id : LIKE[m.id] ?? `sky-${SKY[m.sky] ? m.sky : 'dusk'}`}.webp`);

export function installMenus({ enemies = () => true, takeoff = () => '1' } = {}) {
  const live = wanted(game.params), start = game.ui.start, tick = () => game.sound?.click?.(), store = game.store;
  const S = () => game.scenery, P = () => game.progress, M = () => game.missions, H = () => game.hangar;
  let front = null; if (live) document.body.classList.add('wayin');

  // ---- the title. It lies over the main menu (which is there, unseen) until the first tap, key or button.
  const F = $('front');
  if (F && live) {
    let padWas = 1;
    front = { get up() { return !F.hidden; } };
    const leave = () => {
      if (!front.up || !document.body.classList.contains('ready')) return;
      F.hidden = true; document.body.classList.remove('fronted'); start.classList.add('arrive');
      tick(); setTimeout(() => start.classList.remove('arrive'), 1100);
      (start.querySelector('#go-first:not([hidden])') ?? $('campaign'))?.focus?.({ preventScroll: true });
    };
    $('front-go').addEventListener('click', leave);
    addEventListener('keydown', e => { if (!front.up || e.metaKey || e.ctrlKey || e.altKey) return; e.preventDefault(); e.stopImmediatePropagation(); leave(); }, true);
    // (any button of a controller, not only Cross: the ring's own keys come in through padnav.js, which looks at two)
    const look = () => {
      if (!front.up) return;
      let down = 0; try { for (const p of navigator.getGamepads?.() ?? []) if (p?.connected && p.buttons.some(b => b.pressed)) down = 1; } catch { /* none to be read */ }
      if (down && !padWas) leave(); padWas = down;
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
    front.leave = leave; front.show = () => { F.hidden = false; document.body.classList.add('fronted'); padWas = 1; requestAnimationFrame(look); };
  } else if (F) { F.hidden = true; document.body.classList.remove('fronted'); }

  // ---- the main menu: a line under each of the four ways, saying how he stands there; Rivals among them; his credits by his name
  const row = start.querySelector('.go'), camp = $('campaign'), fly = $('fly'), hang = $('hangar-open');
  const duel = el('button', '', 'Rivals'); duel.id = 'rivals'; duel.hidden = true; fly.before(duel);
  const purse = el('u'); purse.id = 'fl-purse'; $('flown')?.append(purse);
  const put = (b, t) => { if (b && b.dataset.say !== t) b.dataset.say = t; };
  function words() {
    if (start.hidden) return;
    try {
      const m = M(), p = P(), c = m?.campaign, r = m?.rivals, own = AIRFRAMES.filter(a => p?.owns?.('jet', a.id)).length;
      put(camp, c ? (c.done ? 'Complete. Fly it again for rank' : `${c.cleared} of ${c.missions} missions cleared`) : 'Ten missions');
      put(duel, r ? (r.beaten === r.all ? 'All of them beaten' : `${r.beaten} of ${r.all} beaten, one against one`) : 'One against one'); duel.hidden = !r;
      put(fly, 'Any sky, your own rules'); put(hang, `${own} of ${AIRFRAMES.length} aircraft, paint, weapons`);
      const t = p ? `${num(p.credits)} credits` : ''; if (purse.textContent !== t) purse.textContent = t;
    } catch (e) { console.warn('The main menu does not know how he stands:', e?.message ?? e); }
  }
  duel.addEventListener('click', () => { tick(); M()?.open?.('rivals'); });
  new MutationObserver(words).observe(start, { attributes: true, attributeFilter: ['hidden'] }); on('progress:change', words); words();

  // ---- free flight's page: the sky, who else is up, and where from
  const free = $('free'); let sky = null;
  if (free) {
    const strip = $('fr-skies'), all = (S()?.skies ?? []).filter(k => SKY[k]);
    const cards = all.map(k => {
      const b = el('button', 'fr-card'); b.dataset.sky = k; b.append(el('b', '', SKY[k][0])); b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', () => { tick(); choose(k); }); b.addEventListener('focus', () => { if (game.nav?.show) choose(k); });
      strip.append(b); return b;
    });
    const choose = k => {
      sky = k; for (const b of cards) b.setAttribute('aria-pressed', String(b.dataset.sky === k));
      $('fr-name').textContent = SKY[k][0]; $('fr-say').textContent = SKY[k][1]; picture($('fr-pic'), `art/pic-sky-${k}.webp`);
      cards.find(b => b.dataset.sky === k)?.scrollIntoView?.({ block: 'nearest', inline: 'center', behavior: 'smooth' });
      try { S()?.prepareSky?.(k); } catch { /* worked out as the flight begins, then */ }
    };
    const marks = () => { for (const b of free.querySelectorAll('[data-fr-foes]')) b.setAttribute('aria-pressed', String((b.dataset.frFoes === '1') === !!enemies())); for (const b of free.querySelectorAll('[data-fr-from]')) b.setAttribute('aria-pressed', String(b.dataset.frFrom === String(takeoff()))); };
    free.addEventListener('click', e => {
      const b = e.target.closest?.('button'); if (!b) return;
      if (b.dataset.frFoes) document.querySelector(`#menu [data-enemies="${b.dataset.frFoes}"]`)?.click(); else if (b.dataset.frFrom) document.querySelector(`#menu [data-takeoff="${b.dataset.frFrom}"]`)?.click(); else return;
      marks();
    });
    const set = () => { try { if (sky && S()?.homeSky !== sky) S()?.setHomeSky?.(sky); } catch (e) { console.warn('That sky could not be set:', e?.message ?? e); } };
    const openFree = () => {
      if (game.started) return;
      if (!cards.some(b => b.style.backgroundImage)) for (const b of cards) b.style.backgroundImage = `url(art/pic-sky-${b.dataset.sky}.webp)`;
      start.hidden = true; free.hidden = false; marks(); choose(sky ?? (SKY[S()?.homeSky] ? S().homeSky : all[0]));
      $('fr-next').focus({ preventScroll: true });
    };
    $('fr-back').addEventListener('click', () => { tick(); free.hidden = true; start.hidden = false; fly.focus({ preventScroll: true }); });
    $('fr-go').addEventListener('click', () => { set(); free.hidden = true; game.begin?.(); });
    $('fr-next').addEventListener('click', () => { tick(); set(); free.hidden = true; pick({ name: 'Free flight', say: SKY[sky]?.[0], launch: 'Take off', go: () => game.begin?.(), back: openFree }); });
    // (the title's own button leads here; main.js hears the same press and would fly: this comes first and keeps it)
    if (live) fly.addEventListener('click', e => { if (free.hidden && !start.hidden) { e.stopImmediatePropagation(); tick(); openFree(); } }, true);
    free.openFree = openFree;
  }
  function picture(box, url) {      // (the new one comes up over the old, once it has come)
    if (!box || box.dataset.url === url) return; box.dataset.url = url;
    const i = new Image(); i.onload = () => { if (box.dataset.url !== url) return; const d = el('i'); d.style.backgroundImage = `url(${url})`; box.append(d); while (box.children.length > 2) box.firstChild.remove(); }; i.src = url;
  }

  // ---- beside the list of missions: the one in the ring, or under the finger: its picture, where it is, what is asked, what it wins
  const show = $('ml-show'); let at = null, finger = false;
  const idOf = b => b?.dataset.mission ?? b?.dataset.extra ?? (b?.dataset.daily ? 'daily' : b?.dataset.prove ? 'prove' : null);
  function tell(b) {
    const id = idOf(b); if (!show || !id || !b) return;
    at = b; for (const x of $('mission-rows').children) x.classList.toggle('on', x === b);
    const m = M()?.about?.(id), win = m && prizeOf(`clear-${id}`);
    $('ml-sub').textContent = m ? [m.place, SKY[m.sky]?.[0], m.kind].filter(Boolean).join(' · ') : 'Against the clock';
    $('ml-name').textContent = m?.name ?? 'Proving flights'; $('ml-say').textContent = m?.blurb ?? 'Five short courses, a medal time on each. Every aircraft keeps its own best.';
    $('ml-best').textContent = m ? (m.rank ? `Best rank ${m.rank}${m.time ? `, ${m.time}` : ''}` : m.beaten ? `Beaten in ${m.beaten}` : 'Not flown yet') : '';
    $('ml-win').textContent = win && !P()?.owns?.('jet', win.id) ? `Wins the ${win.name}` : '';
    $('ml-open').textContent = id === 'prove' ? 'Open' : 'Briefing'; picture($('ml-pic'), m ? pictureOf(m) : 'art/pic-sky-noon.webp'); chart($('ml-chart'), m?.at);
  }
  if (show) {
    const rows = $('mission-rows');
    rows.addEventListener('focusin', e => { const b = e.target.closest?.('.m-row'); if (b) tell(b); });
    rows.addEventListener('pointerdown', () => { finger = true; }, true); addEventListener('keydown', () => { finger = false; }, true);
    // a finger's first tap on a row shows it, a second (or "Briefing") opens it; Cross and Enter open it at once
    rows.addEventListener('click', e => { const b = e.target.closest?.('.m-row'), was = at; if (!b || b.disabled) return; if (live && finger && !game.nav?.show && b !== was) { e.stopImmediatePropagation(); tick(); tell(b); } finger = false; }, true);
    // (a press gives the row the focus before its click comes: what was shown is noted ahead of that)
    rows.addEventListener('mousedown', e => { if (live && !game.nav?.show) e.preventDefault(); });
    $('ml-open').addEventListener('click', () => { finger = false; at?.click(); });
  }
  // The islands from above, small, with a mark where this one is flown.
  let map = null;
  function chart(cv, spot) {
    const s = S(); if (!cv?.getContext || !s?.heightAt) return;
    const n = cv.width = cv.height = 128, c = cv.getContext('2d');
    if (!map) {
      map = document.createElement('canvas'); map.width = map.height = n; const k = map.getContext('2d'), im = k.createImageData(n, n);
      for (let j = 0, q = 0; j < n; j++) for (let i = 0; i < n; i++, q += 4) { const h = s.heightAt((i + 0.5) / n * WORLD, (j + 0.5) / n * WORLD); if (h > 0) { const v = 150 + Math.min(90, h * 0.12); im.data[q] = v; im.data[q + 1] = v * 0.94; im.data[q + 2] = v * 0.84; im.data[q + 3] = 235; } }
      k.putImageData(im, 0, 0);
    }
    c.clearRect(0, 0, n, n); c.strokeStyle = 'rgba(246,236,218,.13)'; c.lineWidth = 1; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(i * 32 + 0.5, 0); c.lineTo(i * 32 + 0.5, n); c.moveTo(0, i * 32 + 0.5); c.lineTo(n, i * 32 + 0.5); c.stroke(); }
    c.drawImage(map, 0, 0);
    if (spot) { const x = ((spot.x % WORLD) + WORLD) % WORLD / WORLD * n, y = ((spot.z % WORLD) + WORLD) % WORLD / WORLD * n; c.strokeStyle = c.fillStyle = '#ffb45e'; c.lineWidth = 1.6; c.beginPath(); c.arc(x, y, 9, 0, 7); c.stroke(); c.beginPath(); c.arc(x, y, 2.2, 0, 7); c.fill(); }
  }

  // ---- which aircraft, and what under its wings: his own aircraft, one on the hangar floor, the rest a strip along the foot.
  //   o: { name, say, mission (or none), launch: the last button's word, go(), back() }
  const page = $('pick'); let job = null, tiles = [], arms = [];
  const NAMES = ['Speed', 'Power', 'Turn', 'Roll', 'Armour', 'Load'];
  function pick(o) {
    if (!page || !H()?.open) { o.go(); return; }
    job = o; start.hidden = true;
    H().open({ tab: 'jets', pick: true });
    page.hidden = false; $('pk-for').textContent = o.name; $('pk-say').textContent = o.say ? `· ${o.say}` : ''; $('pk-go').textContent = o.launch ?? 'Launch';
    build(); refresh(); $('pk-go').focus({ preventScroll: true });
    tiles.find(b => b.getAttribute('aria-pressed') === 'true')?.scrollIntoView?.({ block: 'nearest', inline: 'center' });
  }
  function build() {
    const own = AIRFRAMES.filter(a => P().owns('jet', a.id)), jets = $('pk-jets'), wps = $('pk-arms'), first = P().flying.id;
    jets.textContent = ''; wps.textContent = '';
    tiles = own.map(a => {
      const b = el('button', 'pk-jet'), good = job?.mission && M()?.fits?.(job.mission.id, a) === 'good';
      b.dataset.jet = a.id; b.innerHTML = `<svg viewBox="0 0 50 38" aria-hidden="true"><path d="${OUTLINES[a.id] ?? ''}"/></svg>`; b.append(el('b', '', a.short), el('span', '', good ? 'Suits it' : a.kind)); if (good) b.dataset.good = '';
      const take = () => { if (P().selected.jet !== a.id) { P().select('jet', a.id); H().showJet(a.id); refresh(); } };
      b.addEventListener('click', () => { tick(); take(); }); b.addEventListener('focus', () => { if (game.nav?.show) take(); });
      jets.append(b); return b;
    });
    const left = AIRFRAMES.length - own.length;
    if (left) { const b = el('button', 'pk-jet more'); b.append(el('b', '', `${left} more`), el('span', '', 'Buy or win them')); b.addEventListener('click', () => { tick(); const o = job; shutPick(); H().open({ tab: 'jets', then: () => pick(o) }); }); jets.append(b); }
    arms = (H().weapons ?? []).map(w => {
      const have = P().owns('weapon', w.id), b = el('button', 'pk-arm'); b.dataset.wp = w.id; b.disabled = !have; b.append(el('b', '', w.name ?? w.id), el('span', '', have ? `×${w.carried ?? '?'}` : 'In the hangar'));
      b.addEventListener('click', () => { tick(); H().carry(w.id); refresh(); }); b.addEventListener('focus', () => { if (game.nav?.show && !b.disabled) { H().carry(w.id); refresh(); } });
      wps.append(b); return b;
    });
    $('pk-side').hidden = !arms.length; if (first) H().showJet(first);
  }
  function refresh() {
    const p = P(), a = airframeById(p.selected.jet) ?? AIRFRAMES[0], w = (H().weapons ?? []).find(x => x.id === p.selected.weapon);
    for (const b of tiles) b.setAttribute('aria-pressed', String(b.dataset.jet === a.id)); for (const b of arms) b.setAttribute('aria-pressed', String(b.dataset.wp === p.selected.weapon));
    $('pk-name').textContent = a.name; $('pk-kind').textContent = a.kind; $('pk-about').textContent = a.about;
    const box = $('pk-bars'), list = H().bars?.(a) ?? bars(a);
    if (box.children.length !== list.length) { box.textContent = ''; for (const [k] of list) { const d = el('div'); d.append(el('span', '', k), el('i')); d.lastChild.append(el('u')); box.append(d); } }
    list.forEach(([k, v], i) => { box.children[i].firstChild.textContent = k; box.children[i].lastChild.firstChild.style.width = `${v}%`; });
    $('pk-arm-say').textContent = w ? w.about ?? '' : '';
    const fit = job?.mission ? M()?.fits?.(job.mission.id, a) : null;
    $('pk-fit').textContent = !job?.mission ? '' : fit === 'good' ? `The ${a.short} suits this mission.` : fit === 'poor' ? `The ${a.short} is not built for this one.` : job.mission.suits?.text ?? '';
  }
  function shutPick() { if (page) page.hidden = true; job = null; H()?.close?.(true); }
  if (page) {
    $('pk-back').addEventListener('click', () => { tick(); const o = job; shutPick(); o?.back?.(); });
    $('pk-go').addEventListener('click', () => { const o = job; page.hidden = true; job = null; o?.go?.(); if (!game.started) H()?.close?.(true); });
  }
  on('begin', () => { if (page) page.hidden = true; if (free) free.hidden = true; job = null; });

  // over the table a briefing's facts are in two parts: what is to be done, and what is known
  const tabs = $('br-tabs'), sheet = $('mission-brief'); tabs?.addEventListener('click', e => { const b = e.target.closest?.('button'); if (!b) return; tick(); sheet.dataset.tab = b.dataset.br; for (const x of tabs.children) x.setAttribute('aria-pressed', String(x === b)); });

  // from a briefing: "Select aircraft"
  const next = $('br-next');
  if (next && live && H()?.showJet) next.hidden = false;
  if (next) next.addEventListener('click', () => { const m = M()?.briefed; if (!m) return; tick(); M().leave(); pick({ name: m.name, say: [m.place, SKY[m.sky]?.[0]].filter(Boolean).join(' · '), mission: m, go: () => M().start(m.id), back: () => { game.table?.again(); M().brief(m.id, true); } }); });

  return { live, front, pick, words, get picking() { return !!job; }, get sky() { return sky; }, tell, free: free?.openFree };
}
