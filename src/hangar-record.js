// The Record tab: the medals in their groups, and "Your record", the pilot's logbook (what has been flown and shot down,
// and the last ten flights, a line each). hangar.js starts this and shows and hides it; what it says is read from the
// record (progress.js) and the medals (medals.js). The two functions at the top have no page in them.
import { game } from './game.js';
import { MEDALS, GROUPS, nearTo, inOrder, nearest, newest } from './medals.js';
import { airframeById, prizesOf } from './airframes.js';
import { KINDS, SHIPS, SITES, SPECIALS } from './weapon-data.js';

const $ = id => document.getElementById(id);
const num = n => Math.round(n).toLocaleString('en-US');
const some = (n, one, many = one + 's') => `${num(n)} ${n === 1 ? one : many}`;
const say = (el, text) => { if (el && el.textContent !== text) el.textContent = text; };
const mark = (el, name, value) => { if (el.getAttribute(name) !== value) el.setAttribute(name, value); };
const clock = s => { s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, ss = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`; };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// a day in few letters: "Today", or "25 Dec"
export function dayWords(at, now = Date.now() / 1000) {
  if (!(at > 0)) return '';
  const d = new Date(at * 1000), t = new Date(now * 1000);
  return d.toDateString() === t.toDateString() ? 'Today' : `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}
const far = m => (m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${num(m)} m`);
const most = (t, of = v => v) => Object.entries(t ?? {}).reduce((a, [k, v]) => (of(v) > (a?.[1] ?? 0) ? [k, of(v)] : a), null);
// The medals that can be won in this game as it stands (one that needs a part that is not there is not asked for), and those held.
export const canWin = m => !m.needs || !!game[m.needs];
const listed = r => MEDALS.filter(m => canWin(m) || r.medals[m.id]);
const MADE = { gun: 'Gun', missile: 'Missiles' };

// What the record comes to, for the page: { facts: [[words, value]], kinds: a line about what was shot down }.
export function facts(progress) {
  const r = progress.record, s = r.stats, kills = s.missileKills + s.gunKills;
  const by = most(r.used) ?? (kills ? (s.gunKills > s.missileKills ? ['gun', s.gunKills] : ['missile', s.missileKills]) : null);      // (a record from before the weapons were noted knows the gun from the missiles)
  const jet = most(r.jets, j => j.time);
  const all = listed(r), held = all.filter(m => r.medals[m.id]).length;
  const out = [
    ['Time flown', clock(s.time)], ['Flights', num(s.sorties)], ['Shot down', num(kills)], ['Times lost', num(s.shotDown)],
    ['Best weapon', by ? MADE[by[0]] ?? SPECIALS[by[0]]?.name ?? 'Special' : '\u2013'], ['Favourite', jet ? airframeById(jet[0])?.short ?? jet[0] : '\u2013'],
    ['Longest shot', s.longest ? far(s.longest) : '\u2013'], ['Highest', s.highest ? far(s.highest) : '\u2013'], ['Lowest pass', s.lowest ? far(s.lowest) : '\u2013'], ['Landings', num(s.landings) + (s.traps ? ` + ${num(s.traps)} at sea` : '')],
    ['Missions won', num(s.missionsCleared) + (progress.bestRank ? ` \u00b7 ${progress.bestRank}` : '')], ['Medals', `${held} of ${all.length}`],
  ];
  // what was shot down: each kind of aircraft by name, then ships, then what stood on the ground
  const n = { ships: 0, ground: 0, other: 0 }, list = [];
  let told = 0;
  for (const [k, v] of Object.entries(r.kinds)) {
    told += v;
    if (KINDS[k]) list.push([v, some(v, KINDS[k].name.toLowerCase(), KINDS[k].many)]); else if (SHIPS[k]) n.ships += v; else if (SITES[k]) n.ground += v; else n.other += v;
  }
  list.sort((a, b) => b[0] - a[0]);
  const words = list.map(x => x[1]);
  if (n.ships) words.push(some(n.ships, 'ship'));
  if (n.ground) words.push(some(n.ground, 'ground target'));
  if (n.other) words.push(`${num(n.other)} more`);
  if (s.submarines) words.push(some(s.submarines, 'submarine'));
  if (s.driven) words.push(`${num(s.driven)} driven off`);
  if (kills > told) words.push(`${num(kills - told)} before the logbook was kept`);
  return { facts: out, kinds: words.length ? words.join(', ') + '.' : 'Nothing shot down yet.' };
}

// (a medal that brings an aircraft says which: round 15)
const brings = m => { const a = prizesOf(m.id); return a.length ? ` It brings the ${a.map(x => x.short).join(' and the ')}.` : ''; };
// One flight as a line: { day, what, jet, kills, time, how, good }. nameOf(id) names a mission.
export function flightLine(f, nameOf = () => null, now) {
  const what = f.mode === 'proving' ? 'Proving flight' : f.mode === 'school' ? 'Flight school' : f.id === 'daily' ? 'Daily sortie' : f.mode === 'free' ? 'Free flight' : (f.id && nameOf(f.id)) || 'Mission';
  const how = f.won === true ? f.rank ?? 'Done' : f.won === false ? 'Lost' : f.landed ? 'Landed' : '';
  return { day: dayWords(f.at, now), what, jet: airframeById(f.jet)?.short ?? '', kills: String(f.kills), time: clock(f.time), how, good: f.won === true || !!f.landed };
}

export function makeRecord({ progress }) {
  const ui = { groups: $('hg-groups'), head: $('hg-group-name'), count: $('hg-group-count'), list: $('hg-medals'), stats: $('hg-stats'), kinds: $('hg-kinds'), log: $('hg-log') };
  let group = 'newest';                        // which medals are listed: a group's id, or 'newest'

  // ---- the medals: a button a group along the top, then the group's medals, a line each
  const show = id => { if (group === id) return; group = id; if (ui.list) ui.list.scrollTop = 0; render(); };
  const tabs = !ui.groups ? [] : [['newest', 'Newest'], ...GROUPS].map(([id, name]) => {
    const b = document.createElement('button');
    b.dataset.group = id; b.innerHTML = '<span></span><b></b>';
    b.firstChild.textContent = name;
    b.addEventListener('focus', () => { b.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }); show(id); });
    b.addEventListener('click', () => show(id));
    ui.groups.appendChild(b);
    return b;
  });
  // (a line for every medal, made once; which are shown, and in what order, changes with the group)
  const lines = new Map();
  const line = m => {
    let b = lines.get(m.id);
    if (b) return b;
    b = document.createElement('button');
    b.dataset.medal = m.id;
    const badge = document.createElement('i'), words = document.createElement('span'), name = document.createElement('b'), how = document.createElement('em'), bar = document.createElement('u'), end = document.createElement('small');
    badge.textContent = m.mark; name.textContent = m.name; how.textContent = m.how + brings(m);
    words.append(name, how, bar); b.append(badge, words, end);
    b.parts = { bar, end, badge };
    b.addEventListener('focus', () => b.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }));      // (a button, so that the D-pad can walk down the list and bring each into view)
    lines.set(m.id, b);
    return b;
  };
  let art = null;                              // the medals drawn (src/medal-art.js, fetched the first time the tab is seen)
  let laid = '';                               // which lines are in the list, in order: put there again only when that changes
  let fromTop = false;
  function render() {
    const r = progress.record;
    if (!ui.groups || !ui.list) return;
    if (fromTop) { fromTop = false; ui.list.scrollTop = 0; }
    if (!art) { art = () => null; import('./medal-art.js').then(m => { art = m.medalArt; render(); }).catch(() => { /* the plain badges, then */ }); }
    const here = listed(r), there = m => here.includes(m);
    for (const b of tabs) {
      const id = b.dataset.group, all = id === 'newest' ? here : here.filter(m => m.group === id);
      say(b.lastChild, `${all.filter(m => r.medals[m.id]).length} of ${all.length}`);
      mark(b, 'aria-pressed', String(id === group));
    }
    // the newest: the last few won, then the three nearest to being won, so there is always something to go for
    let list;
    const next = nearest(r, group === 'newest' ? null : group, there);
    if (group === 'newest') {
      list = newest(r, 6);
      const near = here.filter(m => !r.medals[m.id]).sort((a, b) => nearTo(b, r).part - nearTo(a, r).part).slice(0, 3);
      list = [...list, ...near];
    } else list = inOrder(group, r, there);
    const p = next && nearTo(next, r);
    say(ui.head, next ? `Nearest: ${next.name}` : 'Every one of them won');
    say(ui.count, p && p.need > 1 ? `${num(p.have)} of ${num(p.need)}` : '');
    for (const m of list) {
      const b = line(m), got = !!r.medals[m.id], n = nearTo(m, r);
      mark(b, 'data-earned', got ? '1' : '0');
      if (got && !b.parts.drawn) { const s = art(m, `r-${m.id}`, 26); if (s) { b.parts.drawn = true; b.parts.badge.innerHTML = s; b.parts.badge.className = 'art'; } }
      say(b.parts.end, got ? dayWords(r.when[m.id]) || 'Won' : n.need > 1 ? `${num(n.have)} of ${num(n.need)}` : '');
      const bar = got || n.need < 2;
      if (b.parts.bar.hidden !== bar) b.parts.bar.hidden = bar;
      if (!bar) b.parts.bar.style.setProperty('--v', `${Math.round(n.part * 100)}%`);
      mark(b, 'aria-label', `${m.name}: ${m.how}${brings(m)} ${got ? 'Earned.' : n.need > 1 ? `${n.have} of ${n.need}.` : 'Not yet earned.'}`);
    }
    const ids = list.map(m => m.id).join();
    if (ids !== laid) { laid = ids; ui.list.replaceChildren?.(...list.map(line)); }
  }

  // ---- the logbook
  const nameOf = id => {
    try {
      const m = game.missions;
      return (m?.list?.find?.(x => x.id === id) ?? m?.rivals?.list?.find?.(x => x.id === id))?.name ?? null;
    } catch (e) { return null; }               // (the missions part is not there, or names them another way)
  };
  function write() {
    if (!ui.stats || !ui.log) return;
    const f = facts(progress);
    ui.stats.replaceChildren(...f.facts.map(([label, value]) => {
      const d = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = label; dd.textContent = value; d.append(dt, dd);
      return d;
    }));
    say(ui.kinds, f.kinds);
    const rows = progress.record.log.map(x => flightLine(x, nameOf)), row = (cells, kind) => {
      const p = document.createElement('p');
      p.dataset.kind = kind;
      for (const c of cells) { const s = document.createElement('span'); s.textContent = c; if (c.length > 16) s.style.cssText = 'font-size:.9em;letter-spacing:-.45px'; p.append(s); }      // (The Countinghouse is two letters longer than its column on a small phone)
      return p;
    };
    ui.log.replaceChildren(row(['Day', 'Flight', 'Aircraft', 'Kills', 'Time', 'Rank'], 'head'),
      ...(rows.length ? rows.map(x => row([x.day, x.what, x.jet, x.kills, x.time, x.how], x.good ? 'good' : x.how === 'Lost' ? 'lost' : 'row')) : [row(['', 'Your next flight is the first line here.', '', '', '', ''], 'row')]));
  }
  return { render, write, show, get group() { return group; }, reset() { group = 'newest'; fromTop = true; } };      // (moved to its top when it is next shown: asked for here it had the whole page laid out in the middle of the hangar's opening)
}
