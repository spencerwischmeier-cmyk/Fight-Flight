// The pilot's page, from the main menu (his name at the top right, or "Pilot"): the grade and how far to the next, what he has done in six
// figures that run up, the aircraft he has flown most, and his last flights. All of it is read from the record (progress.js) as the page opens.
import { skyPic } from './menu-pics.js';
import { game, on } from './game.js';
import { airframeById } from './airframes.js';
import { gradeArt, rackArt } from './medal-art.js';
import { GROUPS, MEDALS } from './medals.js';
import { OUTLINES } from './hangar-outlines.js';
import { facts, flightLine } from './hangar-record.js';

const $ = id => document.getElementById(id), num = n => Math.round(n).toLocaleString('en-US');
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const clock = s => { s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? `${h} h ${m} min` : `${m} min`; };

const short = s => { const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? `${h}h ${m}m` : `${m}m`; };
// The six figures: [words, number, how it is written, what it is out of]. Pure (tools/menupagestest.node.mjs).
export function figures(progress, missions = null) {
  const s = progress.record.stats, c = missions?.campaign, r = missions?.rivals, held = /^(\d+) of (\d+)$/.exec(facts(progress).facts.find(f => f[0] === 'Medals')?.[1] ?? '');
  return [['Shot down', s.missileKills + s.gunKills, num, 0], ['Time in the air', s.time, short, 0], ['Flights', s.sorties, num, 0],
    ['Missions cleared', (c?.cleared ?? 0) + (c?.two?.cleared ?? 0), num, (c?.missions ?? 10) + (c?.two?.missions ?? 0)], ['Rivals beaten', r?.beaten ?? 0, num, r?.all ?? 6], ['Medals', held ? +held[1] : Object.keys(progress.record.medals).length, num, held ? +held[2] : 0]];
}
// The aircraft with the most time in it: { id, name, words }, or null for one who has flown nothing.
export function favourite(progress) {
  const [id, j] = Object.entries(progress.record.jets ?? {}).reduce((a, b) => (b[1].time > (a[1]?.time ?? 0) ? b : a), [null, null]), a = id && airframeById(id);
  return a ? { id, name: a.name, words: `${clock(j.time)}, ${num(j.kills)} shot down` } : null;
}

export function installPilot({ start, live = true, runUp, picture = () => {}, pictureOf = () => null }) {
  const page = $('pilot'), row = start?.querySelector?.('.quiet'); if (!page || !row) return null;
  const door = el('button', '', 'Pilot'); door.id = 'pilot-open'; row.prepend(door);
  const cells = [];
  function open() {
    const p = game.progress; if (!p?.record || game.started) return;
    const at = p.standing, m = game.missions, log = p.record.log ?? [], last = log.find(f => f.id && m?.about?.(f.id));
    $('pl-badge').innerHTML = gradeArt(at.grade, 66, 'pl-gold'); const held = GROUPS.flatMap(([g]) => MEDALS.filter(x => x.group === g && p.record.medals[x.id])); $('pl-rack').innerHTML = rackArt(held, held.length < 15 ? Math.max(1, held.length) : 16); if (held.length && held.length < 15) { const r = $('pl-rack').firstElementChild; for (const k of ['width', 'height']) r?.setAttribute?.(k, Math.round(r.getAttribute(k) * 1.7)); }          // (one line of them is worn larger: a few lay there like a crumb)
    $('pl-grade').textContent = at.name;
    $('pl-next').textContent = at.next && at.togo < 1 ? `Your next flight makes you ${at.next.name.toLowerCase()} and pays ${num(at.next.pay)} credits` : at.next ? `${num(at.togo)} more points to ${at.next.name.toLowerCase()}, which pays ${num(at.next.pay)} credits` : 'There is no higher grade';
    $('pl-bar').style.transform = `scaleX(${at.part})`; picture($('pl-pic'), last ? pictureOf(m.about(last.id)) : skyPic('dawn'));
    const box = $('pl-figs'), list = figures(p, m);
    if (!cells.length) for (let i = 0; i < list.length; i++) { const d = el('div'), b = el('b'), n = el('span'), of = el('small'); b.append(n, of); d.append(b, el('i')); box.append(d); cells.push({ n, of, name: d.lastChild }); }
    list.forEach(([words, v, say, of], i) => { const c = cells[i]; c.name.textContent = words; c.of.textContent = of ? ` / ${of}` : ''; runUp(c.n, v, { say, wait: 60 + i * 50, ms: 620, ...(live ? null : { still: true }) }); });
    const f = favourite(p), jet = $('pl-jet'); jet.hidden = !f;
    if (f) { jet.querySelector('path').setAttribute('d', OUTLINES[f.id] ?? ''); jet.querySelector('b').textContent = f.name; jet.querySelector('span').textContent = f.words; }
    const lines = $('pl-log'); lines.textContent = '';
    for (const x of log.slice(0, 5)) { const l = flightLine(x, id => m?.about?.(id)?.name ?? null), q = el('p'); if (l.good) q.dataset.good = ''; q.append(el('span', '', l.day), el('span', '', l.what), el('span', '', l.jet), el('span', '', `${l.kills} down`), el('span', '', l.how)); lines.append(q); }
    if (!log.length) lines.append(el('p', 'none', 'No flights yet. The first one is written here.'));
    start.hidden = true; page.hidden = false; $('pl-more').focus({ preventScroll: true });
  }
  const shut = () => { page.hidden = true; start.hidden = false; door.focus({ preventScroll: true }); };
  door.addEventListener('click', () => { game.sound?.ui?.('uiOpen'); open(); });
  $('flown')?.addEventListener('click', () => { if (!start.hidden) { game.sound?.ui?.('uiOpen'); open(); } });
  $('pl-back').addEventListener('click', () => { game.sound?.click?.(); shut(); });
  $('pl-more').addEventListener('click', () => { game.sound?.click?.(); page.hidden = true; game.hangar?.open?.({ tab: 'record', then: () => { game.sound?.setScene?.('title'); open(); } }); });          // (Back from there leads here again, as from everywhere else)
  on('begin', () => { page.hidden = true; });
  return { open, shut };
}
