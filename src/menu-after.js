// The page at the end of a free flight (or a test flight), as a mission has its debrief: what it came to in four figures beside his best so far, what it brought, where he
// flew, and what is near now: the next aircraft, a medal, the next grade. menus.js fetches this behind the title; hangar.js hands the flight over (its small card on the
// main menu is for a page that a test drives, and for whatever goes wrong here). docs/MENUS.md, "The end of a free flight".
import { game, on } from './game.js';
import { AIRFRAMES, airframeById, forSale } from './airframes.js';
import { MEDALS, nearTo } from './medals.js';
import { canWin } from './hangar-record.js';
import { skyPic } from './menu-pics.js';
import { PAID } from './calls.js';

const $ = id => document.getElementById(id), num = n => Math.round(n).toLocaleString('en-US'), el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const clock = s => { s = Math.max(0, Math.floor(s)); return s < 3600 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : `${Math.floor(s / 3600)}h ${Math.floor(s / 60) % 60}m`; };
const KEPT = 'freeBest', FIGURES = { kills: ['Shot down', num], run: ['In a row', num], waves: ['Waves cleared', num], time: ['In the air', clock], far: ['Miles flown', num], high: ['Highest, feet', num], fast: ['Fastest, knots', num] };

// The four figures of a flight: [what, its name, the number, how it is written, the words under it, is it a new best]. `now`, `was`: { kills, run, waves, time, far, high, fast }.
// With nobody to fight, how far, how high and how fast stand there instead. Pure (tools/menupagestest.node.mjs).
export function tally(now, was = {}, fought = true) {
  return (fought ? ['kills', 'run', 'waves', 'time'] : ['time', 'far', 'high', 'fast']).map(k => { const n = now[k] ?? 0, b = was[k] ?? 0, [name, say] = FIGURES[k], best = b > 0 && Math.floor(n) > Math.floor(b); return [k, name, n, say, best ? 'Your best yet' : b > 0 && n > 0 && Math.floor(n) === Math.floor(b) ? 'As good as your best' : b > 0 ? `Best ${say(b)}` : '', best]; });
}
// What stands over the credits: what the bonus of calls and waves was worth in them (half as much again after a landing), or that it was lost. Pure.
export const payWords = ({ pot = 0, lost = 0, landed = false, first = false } = {}) => (pot > 0 ? `Credits, bonus ${num(pot * (landed ? PAID.landed : 1))}${landed ? ', landed' : ''}` : lost > 0 ? `Credits, bonus ${num(lost)} lost` : first ? 'Credits, first flight bonus' : 'Credits');
export const better = (now, was = {}) => Object.fromEntries(Object.keys(FIGURES).map(k => [k, Math.max(Math.floor(now[k] ?? 0), was[k] ?? 0)]));
// What is near: { name, say, part (0 to 1) }, three at the most: the cheapest aircraft he has not, the medal he is nearest to, the next grade. `jet`: an aircraft just tried out comes first. Pure.
export function near({ record, credits = 0, owns = () => false, standing = null, jet = null, can = () => true } = {}) {
  const out = [], a = (jet && !owns(jet.id) ? jet : null) ?? AIRFRAMES.filter(x => forSale(x) && x.price > 0 && !owns(x.id)).sort((x, y) => x.price - y.price).find(x => x.price > credits) ?? null;
  if (a?.price > 0 && forSale(a)) out.push(credits >= a.price ? { kind: 'jet', id: a.id, name: a.name, say: `Yours for ${num(a.price)} credits`, part: 1 } : { kind: 'jet', id: a.id, name: a.name, say: `${num(a.price - credits)} credits to go`, part: credits / a.price });
  let best = null; for (const m of MEDALS) if (m.so && !record.medals[m.id] && can(m)) { const n = nearTo(m, record); if (n.need > 1 && n.have > 0 && n.part < 1 && !(best?.part >= n.part)) best = { kind: 'medal', name: `Medal: ${m.name}`, say: `${num(n.have)} of ${num(n.need)}`, part: n.part }; }
  if (best) out.push(best);
  if (standing?.next) out.push({ kind: 'grade', name: `Promotion: ${standing.next.name.toLowerCase()}`, say: standing.togo < 1 ? 'With your next flight' : `${num(standing.togo)} ${standing.togo === 1 ? 'point' : 'points'} to go`, part: standing.part });
  return out;
}

export function installAfter({ pages, start, runUp, picture = () => {}, sky = () => null, skyName = () => '' }) {
  const page = $('after'); if (!page) return null;
  let run = 0, waves = 0, foes = false, flown = null, pot = 0, lost = 0, furthest = 0;          // (pot: the bonus of calls and waves as it stands, src/calls.js; lost: what was in it as he was shot down; furthest: the wave he had cleared at the most as he took off)
  on('begin', o => { run = waves = pot = lost = 0; foes = false; flown = null; furthest = +(game.store?.get?.('free-best', '0') ?? 0) || 0; page.hidden = true; if ((o?.mode ?? 'free') === 'free') flown = game.scenery?.sky ?? sky(); });
  on('kill', (left, how, e) => { if (how !== 'friend' && !e?.friend) { run = Math.max(run, 1); foes = true; } }); on('chain', n => { run = Math.max(run, n); }); on('clear', () => { waves++; }); on('wave', () => { foes = true; }); on('bonus', (n, why) => { if (why === 'down') lost += pot; pot = n; });
  const cells = [];
  function open(s) {
    if (!s || game.started) return false;
    const p = game.progress, T = pages.path?.track, had = kept(), was = { ...had, waves: Math.max(had.waves, furthest) }, now = { kills: s.kills, run, waves, time: s.time, far: (T?.far ?? 0) / 1852, high: (T?.high ?? 0) * 3.281, fast: (T?.fast ?? 0) * 1.944 }, a = airframeById(s.jet), trial = s.trial ? a : null, home = game.landing?.result, list = tally(now, was, foes || s.kills > 0);
    $('af-sub').textContent = [trial ? 'Test flight' : 'Free flight', skyName(flown), a?.name].filter(Boolean).join(' \u00b7 ');
    $('af-title').textContent = home?.landed ? (home.at === 'carrier' ? 'Back aboard' : 'Back on the ground') : trial ? 'Test flight over' : 'Flight over'; picture($('af-pic'), skyPic(flown));
    const box = $('af-figs'); if (!cells.length) for (let i = 0; i < 4; i++) { const d = el('div'), b = el('b'), c = { d, n: b, name: el('i'), best: el('em') }; d.append(b, c.name, c.best); box.append(d); cells.push(c); }
    list.forEach(([, name, n, say, words, best], i) => { const c = cells[i]; c.name.textContent = name; c.best.textContent = words; c.d.toggleAttribute('data-best', best); runUp(c.n, n, { say, wait: 120 + i * 90, ms: 620 }); });
    // what it brought: as the debrief says it (the credits are the flight's own: the pay of a new grade has its card)
    const won = $('af-won'), got = pages.won().filter(x => x.kind !== 'credits'); if (s.credits > 0) got.unshift({ kind: 'credits', head: payWords({ pot, lost, landed: !!home?.landed, first: s.first }), n: s.credits });
    won.textContent = ''; got.forEach((x, i) => { const c = pages.chip(x); c.style.setProperty('--i', i); won.append(c); }); won.hidden = !got.length;
    const c = won.querySelector('[data-kind="credits"] b'); if (c) runUp(c, s.credits, { wait: 420, ms: 800, say: v => `+${num(v)}` });
    const later = (name, ms) => setTimeout(() => { if (!page.hidden) game.sound?.ui?.(name); }, ms); later('uiCount', s.credits > 0 ? 300 : 120); if (won.querySelector('[data-kind="jet"]')) later('uiWon', 1160);
    // what is near
    const rows = $('af-near'); rows.textContent = ''; for (const x of near({ record: p.record, credits: p.credits, owns: id => p.owns('jet', id), standing: p.standing, jet: trial, can: canWin })) { const d = el('p'), bar = el('u'); bar.append(el('s')); bar.firstChild.style.transform = `scaleX(${Math.min(1, Math.max(0.01, x.part))})`; d.append(el('b', '', x.name), el('span', '', x.say), bar); rows.append(d); }
    $('af-near-head').hidden = !rows.children.length; seat(!!pages.path?.any && !!game.table?.reviews);
    const hall = $('af-hangar'), again = $('af-again'), re = $('af-replay'); hall.textContent = trial ? 'See it in the hangar' : 'Hangar'; hall.dataset.jet = trial?.id ?? ''; hall.classList.toggle('main', !!trial); again.classList.toggle('main', !trial); again.hidden = !!trial; re.hidden = !game.replay?.can;
    try { game.store?.set?.(KEPT, JSON.stringify(better(now, was))); } catch { /* not kept: the figures of this flight are still there */ }
    start.hidden = true; page.hidden = false; game.sound?.setScene?.('debrief'); $('af-path').hidden = !pages.path?.any; fit();
    if (pages.path?.any) pages.path.show($('af-chart'), $('af-flown'), page); (trial ? hall : again).focus({ preventScroll: true }); return true;
  }
  // (more was brought than there is room for: the paint goes first, then how he landed, then the medals)
  // (told on the hologram table, src/briefing-table.js, the whole side is the table's: what is near stands under the figures, which are written smaller, as many lines of it as there is room for)
  const near_ = $('af-near').parentElement, side_ = near_.parentElement;
  function seat(told) { const col = $('af-won').parentElement; page.classList.toggle('told', told); if (told) col.insertBefore(near_, $('af-won')); else side_.append(near_); }
  function fit() { if (page.hidden) return; const col = $('af-won').parentElement, over = () => col.scrollHeight > col.clientHeight + 2; page.classList.remove('tight'); for (const c of $('af-won').children) c.hidden = false; const rows = [...$('af-near').children]; for (const r of rows) r.hidden = false; $('af-near-head').hidden = !rows.length; if (near_.parentElement === col) while (rows.length && over()) { rows.pop().hidden = true; $('af-near-head').hidden = !rows.length; } if (over()) page.classList.add('tight'); for (const k of ['paint', 'landing', 'medal', 'jet']) { if (!over()) return; const c = $('af-won').querySelector(`[data-kind="${k}"]`); if (c) c.hidden = true; } }
  addEventListener('resize', fit);
  function kept() { try { const o = JSON.parse(game.store?.get?.(KEPT, '') || '{}'); return Object.fromEntries(Object.keys(FIGURES).map(k => [k, Number.isFinite(o?.[k]) && o[k] > 0 ? o[k] : 0])); } catch { return {}; } }
  const shut = () => { page.hidden = true; }, click = () => game.sound?.click?.();
  $('af-menu').addEventListener('click', () => { click(); shut(); game.sound?.setScene?.('title'); start.hidden = false; (start.querySelector('#go-first:not([hidden])') ?? $('fly'))?.focus?.({ preventScroll: true }); });
  $('af-hangar').addEventListener('click', () => { click(); shut(); const id = $('af-hangar').dataset.jet; game.hangar?.open?.(id ? { tab: 'jets', jet: id } : {}); });
  $('af-replay').addEventListener('click', () => { click(); game.replay?.play?.(); });
  $('af-again').addEventListener('click', () => pages.launch({ name: 'Free flight', say: [skyName(sky()), airframeById(game.progress?.selected?.jet)?.name].filter(Boolean).join(' \u00b7 '), pic: skyPic(sky()) }, () => { shut(); game.begin?.(); }));
  // (free flight's own page says what there is to beat)
  const toBeat = () => { const b = kept(); b.waves = Math.max(b.waves, +(game.store?.get?.('free-best', '0') ?? 0) || 0); return b.kills ? `Best so far: ${num(b.kills)} shot down${b.run > 1 ? `, ${num(b.run)} in a row` : ''}${b.waves ? `, ${num(b.waves)} ${b.waves === 1 ? 'wave' : 'waves'} cleared` : ''}.` : ''; };
  return { open, shut, toBeat, get up() { return !page.hidden; } };
}
