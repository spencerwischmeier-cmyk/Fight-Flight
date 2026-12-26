// Buying by controller, in plain Node: the real hangar and the game's real menu navigation on the hangar's own markup
// (tools/hangarpage.mjs). On every tab with something to sell, at three screen sizes, every single thing still to buy is
// walked to with the D-pad, Cross is pressed, and what is asked about and then bought must be that thing. Then a long
// aimless walk (D-pad, Cross, Circle, L1 and R1 at random): whatever comes up for sale is what the ring was last on.
// Also "Take off" by controller, on to a flight and on to the missions; and the logbook and the medals.
// usage: node tools/hangarbuytest.node.mjs
import { gamepad, BUTTON, setScreen, screens } from './hangarpage.mjs';
import { PadNav, nearest } from '../src/padnav.js';
import { game, on, emit } from '../src/game.js';
import { fresh } from '../src/progress.js';
import { PAINTS, FREE_PAINTS, paintById } from '../src/paint.js';
import { UPGRADES } from '../src/upgrades.js';
import { SPECIALS } from '../src/weapon-data.js';
import { SHOP, airframeById } from '../src/airframes.js';
import { MEDALS } from '../src/medals.js';

if (!paintById('plain')) { PAINTS.splice(PAINTS.findIndex(q => q.own === 0), 0, { id: 'plain', name: 'Plain grey', price: 0, about: 'The same grey on all of them.', swatch: ['#888d92', '#6f757b', '#a9aeb1'] }); FREE_PAINTS.push('plain'); }      // (LOOK's, round 17)
let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : extra); };
const $ = id => document.getElementById(id);
let seed = 7;
const rnd = n => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return (seed >> 8) % n; };

const kept = new Map(), told = [], start = $('start');
const special = Object.values(SPECIALS);
kept.set('pilot', JSON.stringify({ ...fresh(), credits: 900000 }));
game.nav = new PadNav({});
let startSeen = 0;                              // how often the title came up
{ const d = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(start), 'hidden'); Object.defineProperty(start, 'hidden', { get() { return d.get.call(this); }, set(v) { if (!v && this.hidden) startSeen++; d.set.call(this, v); } }); }
Object.assign(game, {
  ui: { start, toast: document.createElement('div') }, params: new URLSearchParams(''), started: false, time: 0, rig: { orbit: 0 },
  store: { get: (k, d) => kept.get(k) ?? d, set: (k, v) => kept.set(k, v) },
  jet: { airframe: 'sf26', paintId: 'grey', setPaint(s) { this.paintId = s.id; }, setAirframe(id, s) { this.airframe = id; if (s) this.paintId = s.id; } },
  arsenal: { weapons: special, current: special[0], select() {} }, toast(t) { told.push(t); }, sound: { say() {}, play() {}, setScene(n) { this.scene = n; }, click() {} },
  begin(o = {}) { if (game.started) return; game.started = true; start.hidden = true; emit('begin', o); }, end() { game.started = false; start.hidden = false; emit('end'); },
});
const early = (await import('../src/progress-keep.js')).keepRecord();      // (the record is there before the hangar is, as when the title comes up first)
const { install } = await import('../src/hangar.js');
install();
check('the hangar takes the record there is', game.progress === early && !!early.owns('weapon', special[0].id));
const H = game.hangar, p = game.progress, nav = game.nav;
document.body.classList.add('ready');

const step = () => { nav.update(1 / 60); emit('frame', 1 / 60); };
const press = name => { const b = gamepad.buttons[BUTTON[name]]; b.pressed = true; step(); b.pressed = false; step(); };
const WAYS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
// Walk the ring to a button with the D-pad alone, as a player would who can see where it is: the shortest way by the
// menus' own rule, looked for again after every press (the page changes under the ring as it goes).
function walkTo(el) {
  for (let n = 0; n < 60 && nav.focus !== el; n++) {
    const els = nav.panel.querySelectorAll('button').filter(e => !e.disabled && e.getClientRects().length), box = els.map(e => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
    const from = els.indexOf(nav.focus), to = els.indexOf(el), way = new Map([[from, null]]), todo = [from];
    while (todo.length && !way.has(to)) { const i = todo.shift(); for (const [w, [x, y]] of Object.entries(WAYS)) { let j = nearest(box, i, x, y); const strip = els[j]?.closest('[data-strip]'); if (strip && !strip.contains(els[i])) { const on = els.indexOf(strip.querySelector('[aria-pressed="true"]')); if (on >= 0) j = on; } /* (a strip is entered at the one on show: padnav.js) */ if (j >= 0 && !way.has(j)) { way.set(j, way.get(i) ?? w); todo.push(j); } } }
    if (!way.has(to)) return false;
    press(way.get(to));
  }
  return nav.focus === el;
}
const text = id => $(id).textContent, asking = () => !$('hg-ask').hidden;
const tile = (kind, id) => $('hangar').querySelector(`[data-${kind}="${id}"]`);
const wipe = () => { p.record = { ...fresh(), credits: 900000 }; p.give('weapon', special[0].id); emit('progress:change'); };
const TABS = [
  ['paint', 'paint', 'hg-buy', () => PAINTS.filter(q => q.price > 0 && !q.won && !q.own).map(q => [q.id, q.name]), id => p.owns('paint', id)],
  ['upgrades', 'up', 'hg-up-buy', () => UPGRADES.map(u => [u.id, u.name]), id => p.upgrades[id] === 1],
  ['loadout', 'wp', 'hg-wp-buy', () => special.slice(1).map(w => [w.id, w.name]), id => p.owns('weapon', id)],
  ['jets', 'jet', 'hg-jet-buy', () => SHOP.filter(a => a.price > 0 && !a.prize).map(a => [a.id, a.name]), id => p.owns('jet', id)],
];

// the factory's coat and plain grey share the first swatch; the button under the words changes one for the other
for (const screen of screens) {
  setScreen(screen); wipe(); H.open({ tab: 'paint', snap: true }); step(); press('down');
  const b = $('hg-coat'), first = $('hg-swatches').querySelector('button'), rows = Math.ceil($('hg-swatches').querySelectorAll('button').filter(e => !e.hidden).length / 6), says = [];
  walkTo(first); press('cross'); const there = nav.focus === b; says.push(b.textContent, first.dataset.paint); press('cross'); says.push(b.textContent, first.dataset.paint, game.jet.paintId, p.selected.paint, text('hg-paint-name'), text('hg-paint-state'));
  press('cross'); says.push(b.textContent, first.dataset.paint, game.jet.paintId, p.selected.paint); walkTo(tile('paint', 'storm')); says.push(b.hidden, first.dataset.paint);
  check(`${screen}: the first swatch is the factory coat, and the button beside "Your own" makes it plain grey and back; two rows of swatches`, there && rows === 2 && says.join() === 'Plain grey,grey,Factory coat,plain,plain,plain,Plain grey,In use,Plain grey,grey,grey,grey,true,grey', `${rows} rows: ${says.join()}`);
  p.select('paint', 'plain'); H.close(); H.open({ tab: 'paint', snap: true }); step(); check(`${screen}: with plain grey chosen it opens on that`, document.activeElement === first && first.dataset.paint === 'plain' && text('hg-paint-name') === 'Plain grey', `${first.dataset.paint} ${text('hg-paint-name')}`); H.close();
}
{ const old = await import('../src/progress.js'), r = old.read('{"v":4,"owned":{"jets":["sf26"],"paints":["grey","storm"]},"selected":{"jet":"sf26","paint":"grey"}}'); check('an old save that wore the grey wears the factory coat, and has the plain grey too', r.selected.paint === 'grey' && r.owned.paints.includes('plain')); }

for (const screen of screens) {
  setScreen(screen);
  for (const [tab, kind, buy, list, has] of TABS) {
    const wrong = [];
    let n = 0;
    for (const [id, name] of list()) {
      wipe(); H.open({ tab, snap: true }); step(); press('down');      // (the first press only brings the ring out)
      const t = tile(kind, id);
      n++;
      if (!walkTo(t)) { wrong.push(`${name}: the D-pad cannot reach it`); H.close(); continue; }
      press('cross');
      if (tab === 'jets' && nav.focus === $('hg-jet-try')) press('right');      // (an aircraft goes to "Try it" first: Buy is beside it)
      if (nav.focus !== $(buy)) { wrong.push(`${name}: Cross did not lead to its Buy button (${nav.focus?.id || nav.focus?.textContent})`); H.close(); continue; }
      press('cross');
      if (!asking() || !text('hg-ask-name').startsWith(name)) wrong.push(`${name}: asked about "${text('hg-ask-name')}"`);
      const was = p.credits;
      press('cross');
      if (!has(id) || p.credits >= was || asking()) wrong.push(`${name}: not bought`);
      if (nav.focus !== t && nav.focus !== $(buy)) wrong.push(`${name}: afterwards the ring is on ${nav.focus?.id || nav.focus?.textContent}`);
      H.close(); step();
    }
    check(`${screen}: ${tab}: each of the ${n} things for sale is walked to, asked about by its own name, and bought`, !wrong.length && n > 0, wrong.slice(0, 4).join('; '));
  }
  // the aimless walk
  let asked = 0, bad = [], lost = 0;
  for (let round = 0; round < 8; round++) {
    const [tab, kind] = TABS[rnd(4)];
    wipe(); H.open({ tab, snap: true }); step();
    // (what the ring was last on, in each tab; to begin with, what that tab opens on. Coming back to a tab by L1 or R1 and up from
    // Back to its Buy button, that is the thing still named there, though the ring has been on another tab's since)
    const last = {};
    for (const [, k] of TABS) last[k] = $('hangar').querySelectorAll(`[data-${k}]`).find(t => t.getAttribute('aria-pressed') === 'true')?.dataset[k];
    let here = kind;
    for (let n = 0; n < 260 && H.isOpen; n++) {
      const d = nav.focus?.dataset, k = d && ['paint', 'up', 'wp', 'jet'].find(q => d[q] !== undefined);
      if (k) { last[k] = d[k]; here = k; }
      if (!asking()) here = TABS.find(([t]) => !$('hg-' + t).hidden)?.[1] ?? here;
      if (!nav.focus || !nav.focus.getClientRects().length) lost++;
      if (asking()) {
        asked++;
        const id = last[here], name = { paint: () => paintById(id)?.name, up: () => UPGRADES.find(u => u.id === id)?.name, wp: () => SPECIALS[id]?.name, jet: () => airframeById(id)?.name }[here]();
        if (!name || !text('hg-ask-name').startsWith(name)) bad.push(`ring last on ${name}, asked about ${text('hg-ask-name')}`);
      }
      const r = rnd(20);
      if (nav.focus?.id === 'hg-back' && r >= 14) continue;                       // (Cross here would leave)
      if (['hg-off', 'hg-jet-try', 'hg-mix', 'hg-look'].includes(nav.focus?.id) && r >= 14) { press('up'); continue; }
      press(r < 13 ? ['down', 'down', 'up', 'left', 'right'][rnd(5)] : r < 14 ? ['l1', 'r1'][rnd(2)] : 'cross');
    }
    H.close(); step();
  }
  check(`${screen}: an aimless walk: every one of ${asked} questions was about what the ring was last on, and the ring was never lost`, asked > 20 && !bad.length && !lost, `${bad.length} wrong, ${lost} lost: ${bad.slice(0, 3).join('; ')}`);
}

// ---- with too few credits, Cross says so and stays where it is
setScreen(screens[0]);
wipe(); p.record.credits = 700; H.open({ tab: 'paint', snap: true }); step(); press('down');
const dear = tile('paint', 'display');
check('too dear: Cross stays on it and says how much is missing', walkTo(dear) && (press('cross'), nav.focus === dear) && /4,300 credits short/.test(text('hg-note')) && !asking(), text('hg-note'));
H.close(); step();

// ---- the strip of aircraft and its three groups (round 15), at each size
for (const screen of screens) {
  setScreen(screen); wipe(); p.record.owned.jets.push('fs17', 'lb09'); H.open({ tab: 'jets', snap: true }); step();
  const on = () => nav.focus?.dataset.jet, kind = () => nav.focus?.dataset.kind, strip = $('hg-jet-tiles').children.map(t => t.dataset.jet), won = SHOP.filter(a => a.prize && a.id !== 'lb09').map(a => a.id);
  check(`${screen}: his own come first, then what is for sale by price, then what is to be won`, strip.length === SHOP.length && strip.slice(0, 3).join() === 'sf26,fs17,lb09' && strip.slice(-won.length).join() === won.join() && [...$('hg-jet-groups').children].map(b => b.lastChild.textContent).join() === `3,7,${won.length}`, strip.join());
  if (!nav.show) press('down'); tile('jet', 'sf26').focus(); const seen = [on()];
  for (let i = 1; i < SHOP.length; i++) { press('right'); seen.push(on()); }
  check(`${screen}: right goes along the strip one at a time to the end, and no further out of it`, seen.join() === strip.join(), seen.join());
  press('up'); const g = kind(); press('down'); const back = on();
  check(`${screen}: up from an aircraft is its own group, and down comes back to it`, g === 'win' && back === strip.at(-1), `${g} ${back}`);
  press('up'); press('left'); const sale = text('hg-jet-name'); press('down');
  check(`${screen}: along the groups shows the first of each, and down lands on it`, sale === airframeById('cj3').name && on() === 'cj3', `${sale} ${on()}`);
  press('up'); press('left'); press('cross');
  check(`${screen}: Cross on a group goes straight to its aircraft`, on() === 'sf26', on());
  press('down'); check(`${screen}: down from the strip is the foot of the panel, up comes back to the same aircraft`, nav.focus.closest('#hg-foot') && (press('up'), on() === 'sf26'), nav.focus.id);
  walkTo(tile('jet', 'cd33')); check(`${screen}: one still to be won says how and how far, with a way to it`, !$('hg-jet-win').hidden && text('hg-win-how') === 'Shoot down 50 enemy jets' && text('hg-win-far') === '0 of 50' && text('hg-jet-buy') === 'Go and win it' && !$('hg-jet-try').hidden, `${text('hg-win-how')} ${text('hg-win-far')}`);
  H.close(); step();
}

// ---- "Take off"
wipe();
p.record.owned.jets.push('cj3'); H.open({ tab: 'jets', snap: true }); step();
check('"Take off" is at the foot of the panel with the aircraft flown on show', !$('hg-off').hidden);
walkTo(tile('jet', 'cj3'));
check('...and not with another one on show', $('hg-off').hidden && !$('hg-jet-fly').hidden);
press('cross');
check('Cross on an aircraft owned chooses it, and "Take off" is there', p.selected.jet === 'cj3' && !$('hg-off').hidden && nav.focus === tile('jet', 'cj3'));
press('cross');
check('Cross on the one flown goes to "Take off"', nav.focus === $('hg-off'));
press('cross');
check('it asks where to, and says in what', H.sheet === 'go' && !$('hg-go').hidden && $('hg-tabs').hidden && text('hg-go-jet') === airframeById('cj3').name && nav.focus === $('hg-go-free'));
check('with no missions part there is only free flight', $('hg-go-next').hidden && $('hg-go-list').hidden && $('hg-go-prove').hidden);
press('circle');
check('Circle goes back to the tab, the ring on "Take off"', H.isOpen && !H.sheet && nav.focus === $('hg-off'));
press('cross'); startSeen = 0;
press('cross');
check('free flight: in the air, in that aircraft, the hangar gone and the title never seen on the way', game.started && !H.isOpen && $('hangar').hidden && start.hidden && startSeen === 0 && p.flying.id === 'cj3' && p._flying);
game.time += 95; emit('kill', 2, 'missile', { kind: 'ace' }); emit('kill', 1, 'gun', { kind: 'fighter' });
game.end(); step();
const f = p.record.log[0];
check('the flight is the first line of the logbook', p.record.log.length === 1 && f.jet === 'cj3' && f.mode === 'free' && f.kills === 2 && f.time === 95 && f.pay > 400, JSON.stringify(f));
// on to the missions: their list, and the next one's briefing by its row
const opened = [];
const m = document.createElement('section'); m.id = 'mission'; m.hidden = true; m.innerHTML = '<button data-daily="1">Daily</button><button data-mission="two">Two</button>'; document.body.appendChild(m);
m.addEventListener('click', e => opened.push(e.target.dataset.mission ?? 'daily'));
game.missions = { list: [{ id: 'one', name: 'One', unlocked: true, cleared: true }, { id: 'two', name: 'The second', unlocked: true, cleared: false }], daily: { today: { won: false } }, open() { opened.push('list'); m.hidden = false; start.hidden = true; } };
H.open({ tab: 'upgrades', snap: true }); step(); press('down'); walkTo($('hg-off')); press('cross');
check('with the missions there: the next one by its name, the whole list', text('hg-go-next') === 'Next: The second' && !$('hg-go-list').hidden && $('hg-go-prove').hidden);
startSeen = 0;
walkTo($('hg-go-next')); press('cross');
check('"Next" goes straight on to its briefing, the title never seen', opened.join() === 'list,two' && !H.isOpen && startSeen === 0 && start.hidden, opened.join());
m.hidden = true; opened.length = 0; game.missions.list[1].cleared = true;
H.open({ tab: 'paint', snap: true }); step(); H.showSheet('go');
check('with every mission cleared it is the daily sortie, until that is won', text('hg-go-next') === 'Daily sortie' && ($('hg-go-next').click(), opened.join() === 'list,daily'));
m.hidden = true; opened.length = 0; H.open({ snap: true }); H.showSheet('go'); $('hg-go-list').click();
check('"All missions" opens the list', opened.join() === 'list' && !H.isOpen);
m.hidden = true; delete game.missions; start.hidden = false;

// ---- the Record tab: the groups, the medals walked with the D-pad, the logbook
p.record.stats.missileKills = 6; p.medals['first-kill'] = 1; p.record.when['first-kill'] = 1000; emit('progress:change');
H.open({ tab: 'record', snap: true }); step(); press('down');
const shownMedals = () => $('hg-medals').kids.map(k => k.dataset.medal);
check('it opens on the newest: what was won last, then the three nearest', H.record.group === 'newest' && shownMedals().length === MEDALS.filter(q => p.record.when[q.id]).slice(0, 6).length + 3 && $('hg-off').hidden && !$('hg-book-open').hidden && !$('hg-each').hidden, shownMedals().join());
walkTo($('hg-groups').kids.find(k => k.dataset.group === 'weapons'));
check('the group under the ring is the one listed, held first, the newest of them at the top, then the nearest', shownMedals().slice(0, 3).join() === 'gun-kill,first-kill,ten-kills' && shownMedals().length === MEDALS.filter(m => m.group === 'weapons').length, shownMedals().join());
check('...each says how near it is', /7 of 10/.test($('hg-medals').kids[2].textContent) && /Nearest: Ten down/.test(text('hg-group-name')) && text('hg-group-count') === '7 of 10', text('hg-group-name'));
const walked = [];
for (let i = 0; i < shownMedals().length; i++) { press('down'); walked.push(nav.focus.dataset.medal); }
check('the D-pad walks down the list, each brought into view', walked.join() === shownMedals().join(), walked.join());
walkTo($('hg-groups').kids.find(k => k.dataset.group === 'flying'));
const noLanding = shownMedals().includes('home-again');
game.landing = {}; H.record.render();
check('a medal that needs a part of the game is listed only when that part is there', !noLanding && shownMedals().includes('home-again'));
delete game.landing; H.record.render();
press('down'); walkTo($('hg-book-open')); press('cross');
const log = $('hg-log').kids.map(k => k.kids.map(c => c.textContent));
check('the logbook: a line a flight under its heads', H.sheet === 'book' && $('hangar').dataset.book === '1' && log.length === 2 && log[1].slice(1).join('|') === 'Free flight|Pennant|2|1:35|' && log[1][0] === 'Today', JSON.stringify(log));
const fact = Object.fromEntries($('hg-stats').kids.map(d => [d.kids[0].textContent, d.kids[1].textContent]));
check('...and what has been done', fact['Time flown'] === '1:35' && fact['Favourite'] === 'Pennant' && fact['Best weapon'] !== '\u2013' && /1 ace, 1 fighter/.test(text('hg-kinds')), JSON.stringify(fact) + text('hg-kinds'));
press('circle');
check('Circle goes back to the record, the ring on "Logbook"', H.isOpen && !H.sheet && $('hangar').dataset.book === '0' && nav.focus === $('hg-book-open'));
press('circle');
check('...and once more to the title', !H.isOpen && !start.hidden);

// ---- round 13: opened from a briefing it says which two aircraft suit the mission, and the way back is to the briefing
{
  const { MISSIONS } = await import('../src/mission-data.js'), { twoFor } = await import('../src/hangar-suits.js');
  const bad = [];
  for (const m of MISSIONS) for (const own of [['sf26'], ['cj3', 'tb12'], ['sf26', 'aj8', 'fs17', 'bw52', 'vg31'], ['vt70', 'sf26']]) {
    const two = twoFor(m, airframeById(own.at(-1)), id => own.includes(id));
    if (two.length !== 2 || two[0].id === two[1].id || !two[0].own || two.some(t => t.why.length > 52 || /undefined|NaN|Infinity/.test(t.why)) || (!own.includes('vt70') && two.some(t => t.id === 'vt70'))) bad.push(`${m.id} ${own}: ${JSON.stringify(two)}`);
  }
  check('every mission has two aircraft that suit it: the best the player has, and the best to be had; no prize not yet won', !bad.length, bad[0]);
  check('...Harrow Watch asks for speed, Salt Road for armour', twoFor(MISSIONS.find(m => m.id === 'harrow-watch'), airframeById('sf26'), id => id === 'sf26')[1].id === 'vg31' && twoFor(MISSIONS.find(m => m.id === 'salt-road'), airframeById('sf26'), id => id === 'sf26')[1].id === 'aj8');
  const purse = (by, credits) => twoFor({ suits: { by } }, airframeById('sf26'), id => id === 'sf26', { credits })[1].id, seen = [purse('speed', 0), purse('speed', 9000), purse('turn', 0), purse('turn', 5000), purse('armour', 5000)];
  check('...one that can be paid for and beats his own comes before one that cannot; when none does, the best there is', seen.join() === 'vg31,st44,' + purse('turn', 11000) + ',' + seen[3] + ',' + purse('armour', 0) && seen[3] !== seen[2] && airframeById(seen[3]).price <= 5000, seen.join());
  wipe(); H.open({ tab: 'jets', mission: MISSIONS.find(m => m.id === 'harrow-watch'), snap: true }); step();
  const two = $('hg-suit').querySelectorAll('button');
  check('the card names the mission and both, with why', !$('hg-suit').hidden && text('hg-suit-for') === 'For Harrow Watch' && /Ashwing.*Flown now.*You fly it now/.test(two[0].textContent) && /Longreach.*Yours for 10,000.*22% faster than your Ashwing/.test(two[1].textContent), $('hg-suit').textContent);
  check('...the foot says where the way back goes, and "Take off" is not offered', text('hg-back') === 'To the briefing' && $('hg-off').hidden);
  two[1].click();
  check('a press on one shows it in the list', text('hg-jet-name') === 'VG-31 Longreach' || /Longreach/.test(text('hg-jet-name')), text('hg-jet-name'));
  $('hg-back').click();
  check('one press and the hangar is shut', !H.isOpen && H.suit === null);
  H.open({ tab: 'jets', snap: true }); step();
  check('opened from the title there is no such card', $('hg-suit').hidden && text('hg-back') === 'Back' && !$('hg-off').hidden);
  H.close();
}
console.log(fails ? `${fails} checks FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
