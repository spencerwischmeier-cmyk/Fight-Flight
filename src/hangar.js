// Hangar: the jets and paint to choose from, upgrades, medals and the pilot's saved record.
//
// The thinking is in four plain files with no page in them: progress.js (the saved record), paint.js (the paint
// schemes), upgrades.js (the upgrade lines and the prices) and medals.js. This file joins them to the game: it
// passes the news on to the record, puts the chosen paint, upgrades and special weapon on the jet, runs the hangar
// screen (the #hangar section in index.html), which sits over the live picture with the jet circling behind it,
// and shows what a free flight came to on the title screen afterwards.
import { Painter } from './painter.js';
import { aircraftAhead } from './ahead.js';
import { RIVAL_PAINTS } from './rival-paints.js';
import * as THREE from 'three';
import { game, on, emit } from './game.js';
import { PAY } from './progress.js';
import { keepRecord } from './progress-keep.js';
import { makeRecord } from './hangar-record.js';
import { PAINTS, DEFAULT_PAINT, paintById } from './paint.js';
import { openBook, paintFor } from './paint-own.js';
import { makeShop } from './paint-shop.js';
import { medalById } from './medals.js';
import { UPGRADES, MAX_LEVEL, upgradeById, upgradePrice, effect, weaponPrice } from './upgrades.js';
import { ENGINE, AGILITY, BOOST } from './flight.js';
import { AIRFRAMES, SHOP, airframeById, bars, handling, carries, trade, rounds, power, gifts, forSale, prizesOf, ERAS, eraOf } from './airframes.js';
import { OUTLINES } from './hangar-outlines.js';
import { jetPic } from './jet-pics.js';
import { DARK, wonHow, howFar } from './hangar-prizes.js';
import { installCareer } from './hangar-career.js';
import { installSettings } from './hangar-settings.js';
import { installTitle } from './hangar-title.js';
import { installVisit } from './hangar-visit.js';
import { twoFor } from './hangar-suits.js';
import { makeWorks, WORKS, workById, wordsOf } from './hangar-works.js';
import { VOICE, SFX } from './sounds.js';      // (only to ask whether a line or an effect has been recorded yet)

// What the bars on the Jets tab stand for, in the numbers the flying and the fight use, so the figure at the end of
// each can say how much more or less of it there is than in the aircraft flown. The load has a bar here too: missiles
// and special rounds together, on the scale of the other five. `best` is what an aircraft with the most of it is told
// for, `second` what one with the next most is.
const loadOf = a => ((a.missiles ?? 60) / 60 + (a.special ?? 1)) / 2;
const SHOWS = {
  Speed: { of: a => a.fly.top, best: 'The fastest of them all', buy: 'The fastest you can buy', second: 'for speed' },
  Power: { of: power, best: 'The quickest off the mark', buy: 'The quickest away you can buy', second: 'off the mark' },
  Turn: { of: a => a.fly.turn, best: 'Turns the tightest', buy: 'The tightest turn you can buy', second: 'in a turn' },
  Roll: { of: a => a.fly.roll, best: 'Rolls the quickest', buy: 'The quickest roll you can buy', second: 'in a roll' },
  Armor: { of: a => a.armour, best: 'Takes the most hits', buy: 'The toughest you can buy', second: 'for armor' },
  Load: { of: loadOf, best: 'Carries the most', buy: 'The biggest load you can buy', second: 'for load' },
};
const allBars = a => [...bars(a), ['Load', Math.round(Math.min(1, Math.max(0.06, (loadOf(a) - 0.6) / 0.8)) * 100)]];
const gap = (v, w) => { const d = Math.round((v / w - 1) * 100); return Math.abs(d) < 1 || !Number.isFinite(d) ? '' : `${d > 0 ? '+' : '\u2212'}${Math.abs(d)}%`; };
// What no bar shows and one of them has the most of (round 15): asked only of an aircraft that leads in none of the bars.
const ALSO = [[a => a.quiet ?? 1, 'The hardest to see'], [a => a.eyes ?? 1, 'Sees the furthest'], [a => a.fly.grip ?? 1, 'Keeps its speed in a turn'], [a => a.fly.top / (a.fly.stall ?? 1), 'Fast, and slow when you want'], [a => 1 / (a.fly.stall ?? 1), 'Flies the slowest of them all'],
  [a => Math.min(a.armour, a.missiles / 60, a.special ?? 1), 'A wall that shoots back'], [a => Math.min(a.fly.turn, a.fly.roll), 'Turns and rolls, both at once'], [a => (a.price === 0 ? 0 : Math.min(a.fly.top / 0.95, a.fly.turn, a.fly.roll, a.armour, a.missiles / 60, a.special ?? 1, a.gun ?? 1)), 'Gives away nothing but a little speed']];
// One line that says why anyone would want this one: what it has the most of, of them all or of those with a price, or what it comes second in.
export function bestAt(a) {
  if (a.fly?.vector) return 'Steers where others stall';
  const place = (f, of = AIRFRAMES) => of.filter(b => b !== a && f(b) >= f(a)), all = Object.values(SHOWS), sale = AIRFRAMES.filter(b => !b.prize);
  const first = all.find(m => !place(m.of).length);
  if (first) return first.best;
  if (a.price === 0) return 'No weak point';
  if (a.price === Math.min(...AIRFRAMES.filter(b => b.price > 0).map(b => b.price))) return 'The first one you can afford';
  if (forSale(a)) {
    const here = all.find(m => !place(m.of, sale).length);
    if (here) return here.buy;
    const next = all.map(m => [m, place(m.of, sale)]).find(([, over]) => over.length === 1);
    return next ? `Second only to the ${next[1][0].short} ${next[0].second}` : a.kind;
  }
  return ALSO.find(([f]) => !place(f).length)?.[1] ?? a.kind;
}
// An aircraft that is a prize is not for sale (`prize`: the medal it comes with), and stands in the dark until it is won.


const FLY = { ENGINE, AGILITY, BOOST };        // the flying's own numbers, for the words about the engine and agility lines

const $ = id => document.getElementById(id);
const num = n => Math.round(n).toLocaleString('en-US');
const clock = s => {
  s = Math.floor(s);
  const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, ss = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
};
// write to the page only when the words have changed
const say = (el, text) => { if (el.textContent !== text) el.textContent = text; };
const mark = (el, name, value) => { if (el.getAttribute(name) !== value) el.setAttribute(name, value); };
const shown = el => !!el && !el.disabled && el.getClientRects().length > 0;

// Called once by main.js when the game has been built, before the title screen shows.
export function install() {
  const progress = keepRecord();             // the pilot's saved record, and the news of the fight written into it (progress-keep.js: it may be there already)

  let clearAway = () => {};                  // closes the hangar screen, once there is one (set further down)
  on('begin', () => {
    progress.seen(progress.flying.id);
    tried = null;                              // (the hangar opens on an aircraft just tried only straight after that flight)
    clearAway(); hideCard(); takeOff(); arm(); showPlate(); if (game.menus?.honours) earned.length = 0;          // (what the last flight won has its page: no notice of it over this one)
  });
  // (a test flight is over when the title screen comes back: the aircraft goes back, and what was earned is kept)
  on('end', () => { hidePlate(); handBack(); showCard(); });
  on('won-paint', d => { earned.push({ text: `${d.name} is yours: a paint scheme`, again: true }); if (!noticeTimer) noticeTimer = setTimeout(notice, 1900); });
  let career = null;                         // the pilot's grade on the page, the card when he rises, the gorge and the daily's days (hangar-career.js)
  // a first sortie in an aircraft pays a little (the record pays it, ten seconds in, when the take-off card has gone)
  on('first-flight', d => {
    game.toast?.(`First flight in the ${airframeById(d.id)?.short ?? 'aircraft'}: +${num(d.pay)} credits`, 'good');
    if (VOICE.firstFlight && game.started) game.sound?.say?.('firstFlight', { every: 60 });      // (a line asked for, used once it is recorded)
  });
  // the campaign is finished: its medal and its pay came with the last mission's win (the record's doing: medals.js
  // `campaign`); a word from Sundial once there is one recorded
  on('campaign:done', () => { if (VOICE.campaignMedal) game.sound?.say?.('campaignMedal'); });
  // the medal a time on a proving course is worth
  const medalOf = (c, t) => { const m = c?.medals; return !m || !(t > 0) ? null : t <= m.gold ? 'gold' : t <= m.silver ? 'silver' : t <= m.bronze ? 'bronze' : null; };
  // (proving flights flown before the record kept them: the quickest times the missions part holds say what was earned)
  try {
    const pv = game.missions?.proving;
    for (const jet in pv?.best ?? {}) for (const c in pv.best[jet] ?? {}) progress.proved(c, medalOf(pv.courses?.[c], pv.best[jet][c]));
  } catch (e) { /* no missions part, or it keeps its times another way */ }

  // ---- notices. While the hangar is up they show in the hangar itself, under its title: the game's own notice
  // line would lie across the panel.
  let noteText = '', noteTimer = 0, hangarUp = () => false;
  const noteEl = $('hg-note');
  function tell(text, kind = 'info') {
    if (!hangarUp() || !noteEl) { game.toast(text, kind); return; }
    noteText = text; say(noteEl, text); noteEl.hidden = false;
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => { noteText = ''; noteEl.hidden = true; }, 2600);
  }

  // ---- medals: a notice when one is earned. The fight has its own notices ("Destroyed", "Wave cleared") at the
  // same moment, so ours wait their turn.
  const earned = [];
  let noticeTimer = 0;
  const notice = () => {
    noticeTimer = 0;
    if (!game.started && game.menus?.honours && (!hangarUp() || game.menus.honours.up)) { earned.length = 0; return; }      // (after a flight the debrief names them, and they have a page of their own on the way back: src/menu-honours.js)
    const m = earned.shift();
    if (!m) return;
    const text = m.text ?? `Medal earned: ${m.name}${m.jet ? `. The ${m.jet} ${/ and the /.test(m.jet) ? 'are' : 'is'} yours` : ''}` + (m.pay ? ` · +${num(m.pay)} credits` : '');
    tell(text, 'good');
    if (!m.again) {                            // the chime, and now and then a word from Sundial
      game.sound?.play?.('medal');
      game.sound?.say?.('medal', { every: 45 });
    }
    // if the fight talks over it straight away, say it once more a little later
    if (!m.again) setTimeout(() => {
      if (game.ui.toast.textContent === text || noteText === text) return;
      m.again = true; earned.push(m);
      if (!noticeTimer) noticeTimer = setTimeout(notice, 1600);
    }, 800);
    if (earned.length) noticeTimer = setTimeout(notice, 2100);
  };
  on('medal', m => { earned.push({ name: m.name, pay: m.pay ?? 0, jet: prizesOf(m.id).map(a => a.short).join(' and the '), again: false }); if (!noticeTimer) noticeTimer = setTimeout(notice, 1900); });

  // ---- the jet and its paint: the chosen airframe and scheme go on at start-up
  openBook(game.store);                        // (the designs made in the paint shop)
  const wear = id => game.jet?.setPaint?.(paintFor(id, onShow()));
  const onShow = () => game.jet?.airframe ?? game.jet?.airframeId;      // the id of the aircraft on screen (the drawing code's)
  // (asked for again only when it would change something: building and painting an aircraft takes a moment)
  const wearJet = id => { if (onShow() !== id || game.jet?.paintId !== (look ?? progress.selected.paint)) game.jet?.setAirframe?.(id, paintFor(look ?? progress.selected.paint, id)); };
  let look = progress.selected.paint;          // the scheme being looked at in the hangar (it may not be owned yet)
  // (an aircraft that is still a prize is shown in the dark: its shape against the lights and no more. A test flight in it is not)
  const veiled = id => !!airframeById(id)?.prize && !progress.owns('jet', id) && progress.trial !== id;
  const putUp = id => { if (!veiled(id)) wearJet(id); else if (onShow() !== id || game.jet?.paintId !== DARK.id) game.jet?.setAirframe?.(id, DARK); };
  wearJet(progress.selected.jet);
  wear(progress.selected.paint);

  // ---- the flying numbers: the airframe's own character, and the engine and agility levels on top of it, now
  // and whenever the record changes. (The fighting lines, armour, missiles and flares, are read from
  // game.progress.upgrades by the arsenal part.)
  const fit = () => {
    game.flight?.setAirframe?.(progress.flying.fly);      // (the one chosen, or on a test flight the one being tried)
    game.flight?.setUpgrades?.(progress.upgrades);
    if (!hangarUp()) wearJet(progress.flying.id);         // (in the hangar the jet on show is the one being looked at)
    plate();
  };
  // ---- which aircraft is being flown: a nameplate on the title screen, and a card for a few seconds at take-off
  const flownEl = $('flown'), takeEl = $('takeoff');
  let plateTimer = 0;
  function plate() {
    if (!flownEl) return;
    const a = progress.flying, up = !game.ui?.start || game.ui.start.hidden || $('sortie')?.hidden === false || career?.up;      // (not under the sortie card, or the card for a pilot who has risen)
    say($('fl-name'), a.name); say($('fl-kind'), a.kind);
    // (the pilot's own line over the aircraft's: the call sign and the grade, and a star once the campaign is finished)
    const head = $('fl-grade');
    if (head) say(head, `Ember One \u00b7 ${progress.standing.name}${progress.medals.campaign ? ' \u2605' : ''}`);
    if (flownEl.hidden !== up) flownEl.hidden = up;
    // (an aircraft won and not yet looked at: a mark on the title's Hangar button)
    const door = $('hangar-open'), n = progress.fresh.length > 0;
    if (door?.toggleAttribute) door.toggleAttribute('data-new', n);
  }
  function showPlate() {
    if (!takeEl) return;
    const a = progress.flying;
    say($('to-head'), progress.trial ? 'Test flight' : 'You fly'); say($('to-name'), a.name); say($('to-kind'), a.kind);
    takeEl.hidden = true; void takeEl.offsetWidth; takeEl.hidden = false;      // (start the fade again from the top)
    clearTimeout(plateTimer);
    plateTimer = setTimeout(hidePlate, 4300);
  }
  function hidePlate() { clearTimeout(plateTimer); if (takeEl && !takeEl.hidden) takeEl.hidden = true; }
  if (flownEl && game.ui?.start && typeof MutationObserver === 'function') new MutationObserver(plate).observe(game.ui.start, { attributes: true, attributeFilter: ['hidden'] });
  // ---- a test flight: an aircraft not yet owned, flown in free flight before buying. The record flies it until
  // the title screen comes back (progress.tryOut); nothing about it is saved, and what the flight earns is kept.
  let tried = null;                            // the aircraft last tried: the hangar opens on it next time
  function tryFlight(a) {
    if (game.started || progress.owns('jet', a.id) || !progress.tryOut(a.id)) return false;
    game.begin?.();
    if (!game.started) { progress.tryOut(null); return false; }      // (the flight did not start: hand it straight back)
    if (VOICE.tryJet) game.sound?.say?.('tryJet', { every: 60 });    // (a line asked for, used once it is recorded)
    return true;
  }
  function handBack() {
    if (!progress.trial) return;
    tried = progress.trial;
    progress.tryOut(null);
  }
  fit();
  on('progress:change', fit);

  // ---- the jet's fighting numbers (game.progress.airframe: armour and missiles carried). The fight does not read
  // them yet, so they are fitted here as a sortie starts, after the arsenal has set its upgrade numbers
  // (combat.up): a hit's damage is divided by the armour, and the missiles carried move by the difference from the
  // first jet's 60. Once the fight sets `airframe` in combat.up itself, this stands aside.
  function arm() {
    const c = game.combat, up = c?.up, a = progress.airframe;
    if (!up || up.airframe !== undefined || typeof up.hit !== 'number' || typeof up.ammo !== 'number') return;
    up.airframe = a.id;
    up.hit = up.hit / a.armour;
    up.ammo = Math.max(1, Math.round(up.ammo + a.missiles - 60));
    if (c.player && typeof c.player.ammo === 'number') c.player.ammo = up.ammo;
  }

  // ---- the special weapon. The arsenal part has the weapons; the first in its list is free, the others are
  // bought here, and the one chosen is carried: at start-up, when the choice changes, and at each take-off.
  const arsenal = game.arsenal;
  const weapons = Array.isArray(arsenal?.weapons) ? arsenal.weapons.filter(w => w && typeof w.id === 'string') : [];
  const named = !!game.params?.get?.('special');       // the page address names a weapon, for testing: leave that one on
  const priceOf = w => weaponPrice(weapons.indexOf(w));
  const weaponById = id => weapons.find(w => w.id === id) ?? null;
  function carry(id) {
    if (!weaponById(id) || !progress.select('weapon', id)) return false;
    try { arsenal.select?.(id); } catch (e) { console.error('The arsenal would not take the special weapon:', e); }
    return true;
  }
  function takeOff() { if (weapons.length && !named && progress.selected.weapon) carry(progress.selected.weapon); }
  if (weapons.length) {
    progress.give('weapon', weapons[0].id);
    const kept = progress.selected.weapon, now = arsenal.current?.id;
    const want = weaponById(kept) ? kept : progress.owns('weapon', now) ? now : weapons[0].id;
    if (named) progress.select('weapon', want); else carry(want);
    // (a record wiped clean still owns the free one, and carries it)
    on('progress:change', () => { if (!progress.owns('weapon', weapons[0].id)) { progress.give('weapon', weapons[0].id); carry(weapons[0].id); } });
  }

  // ---- the sortie card: what a free flight came to, over the title screen until it is tapped away. (A mission
  // has its own debrief, and a false start of a few seconds with nothing shot down gets no card.)
  const card = { el: $('sortie'), kills: $('so-kills'), time: $('so-time'), credits: $('so-credits'), medals: $('so-medals'), hint: $('so-hint'), head: $('so-head'), jet: $('so-jet') };
  let cardUp = false, circleWas = true;
  function showCard() {
    const s = progress.lastSortie;
    if (!card.el || !card.medals || !s || s.mode !== 'free' || (s.time < 10 && !s.kills) || game.ui.start.hidden) return;
    try { if (game.menus?.after?.open(s)) return; } catch (e) { console.warn('The flight\u2019s own page did not open:', e?.message ?? e); }      // (its own page, src/menu-after.js; this card is for when there is none)
    say(card.kills, num(s.kills)); say(card.time, clock(s.time)); say(card.credits, `+${num(s.credits)}`);
    say(card.medals, s.medals.length ? `${s.medals.length > 1 ? 'Medals' : 'Medal'}: ${s.medals.join(', ')}` : '');
    card.medals.hidden = !s.medals.length;
    // a test flight says so, and what the aircraft costs to keep
    const a = s.trial ? airframeById(s.jet) : null;
    if (card.head) say(card.head, a ? 'Test flight over' : 'Sortie over');
    if (card.jet) {
      // (and a first flight in an aircraft says what it paid)
      const first = s.first ? `First flight in the ${airframeById(s.jet)?.short ?? 'aircraft'}: +${num(PAY.firstFlight)}. ` : '';
      if (a) say(card.jet, first + (a.prize ? `${a.name}. ${wonHow(a)}${/^Won in/.test(wonHow(a)) ? '' : ' and it\'s yours'}.` : progress.credits >= a.price ? `${a.name}: yours for ${num(a.price)} credits, in the hangar.` : `${a.name}: ${num(a.price - progress.credits)} credits more and it's yours.`));
      else if (first) say(card.jet, first.trim());
      card.jet.hidden = !a && !first;
    }
    card.el.hidden = false; cardUp = true; circleWas = true;
    plate();
    if (SFX.card) game.sound?.play?.('card');
  }
  function hideCard() {
    if (!cardUp) return;
    cardUp = false; card.el.hidden = true;
    plate();
  }
  if (card.el) {
    card.el.addEventListener('click', () => { hideCard(); game.sound?.click?.(); });
    addEventListener('keydown', e => { if (cardUp && e.code === 'Escape') hideCard(); });
    // it belongs to the title screen: when another screen takes the title's place, it goes too
    new MutationObserver(() => { if (game.ui.start.hidden) hideCard(); }).observe(game.ui.start, { attributes: true, attributeFilter: ['hidden'] });
    // Circle on a controller puts it away as well (Cross is the title screen's, and starts the next flight)
    on('frame', () => {
      if (!cardUp) return;
      let circle = false;
      try {
        const pads = navigator.getGamepads ? navigator.getGamepads() : [];
        for (const gp of pads) if (gp && gp.connected) { circle = !!gp.buttons[1]?.pressed; break; }
      } catch (err) { /* blocked inside some embedded viewers */ }
      if (circle && !circleWas) hideCard();
      circleWas = circle;
      if (card.hint) say(card.hint, game.nav?.show ? 'Circle to close' : 'Tap to close');      // (the ring is out: a controller or the keyboard is in use)
    });
  }

  career = installCareer({ progress, changed: plate, visit: id => { tried = null; open({ tab: 'jets', jet: id, won: true }); }, fly: id => { if (progress.select('jet', id)) { progress.seen(id); game.begin?.(); } } });
  installSettings();
  // ---- the hangar screen
  const el = $('hangar'), openBtn = $('hangar-open');
  let isOpen = false, tab = 'paint';
  let lookJet = progress.selected.jet;         // the jet on show (it may not be owned yet)
  let lookUp = UPGRADES[0].id;                 // the upgrade line being looked at
  let lookWp = null;                           // the special weapon being looked at
  let asking = null;                           // the purchase waiting for a yes or no (see ask() below)
  let page = null;                             // the aircraft whose page is up, from the Record tab (null: none)
  let sheet = null;                            // another page that has the panel to itself: 'go' (where to, at take-off), 'book' (the pilot's logbook), or null
  if (!el || !openBtn || !$('hg-swatches') || !$('hg-ups') || !$('hg-ask')) { game.hangar = { open() {}, close() {}, get isOpen() { return false; } }; return; }

  const ui = {
    panel: el.querySelector('.sheet'), credits: $('hg-credits'), onShow: $('hg-on'), swatches: $('hg-swatches'), name: $('hg-paint-name'), state: $('hg-paint-state'),
    about: $('hg-paint-about'), buy: $('hg-buy'), back: $('hg-back'),
    ups: $('hg-ups'), upName: $('hg-up-name'), upState: $('hg-up-state'), upAbout: $('hg-up-about'), upBuy: $('hg-up-buy'),
    wps: $('hg-wps'), wpName: $('hg-wp-name'), wpState: $('hg-wp-state'), wpAbout: $('hg-wp-about'), wpBuy: $('hg-wp-buy'),
    ask: $('hg-ask'), askName: $('hg-ask-name'), askCost: $('hg-ask-cost'), askText: $('hg-ask-text'), yes: $('hg-yes'), no: $('hg-no'),
    jets: $('hg-jet-tiles'), jetName: $('hg-jet-name'), jetKind: $('hg-jet-kind'), jetAbout: $('hg-jet-about'), jetBars: $('hg-jet-bars'), jetBuy: $('hg-jet-buy'), jetFly: $('hg-jet-fly'),
    groups: $('hg-jet-groups'), win: $('hg-jet-win'), winHow: $('hg-win-how'), winFar: $('hg-win-far'), winBar: $('hg-win-bar'), jetGift: $('hg-jet-gift'),
    jetTry: $('hg-jet-try'), jetHandling: $('hg-jet-handling'), jetCarries: $('hg-jet-carries'), jetDetail: $('hg-jet-detail'), jetCap: $('hg-jet-cap'),
    jetTrade: $('hg-jet-trade'), jetLog: $('hg-jet-log'), jetFlown: $('hg-jet-flown'), jetProve: $('hg-jet-prove'), look: $('hg-look'),
    looks: $('hg-looks'), move: $('hg-move'), moved: $('hg-moved'), works: $('hg-works'), suit: $('hg-suit'), suitFor: $('hg-suit-for'), jetEra: $('hg-jet-era'), jetBest: $('hg-jet-best'), career: $('hg-career'), foot: $('hg-foot'), each: $('hg-each'), page: $('hg-page'), pageSeats: $('hg-page-seats'), pageName: $('hg-page-name'), pageState: $('hg-page-state'),
    off: $('hg-off'), go: $('hg-go'), goJet: $('hg-go-jet'), goFree: $('hg-go-free'), goNext: $('hg-go-next'), goList: $('hg-go-list'), goProve: $('hg-go-prove'), goBack: $('hg-go-back'),
    log: $('hg-book-open'), book: $('hg-book'), bookName: $('hg-book-grade'), bookBack: $('hg-book-back'),
    pageFlown: $('hg-page-flown'), pageRows: $('hg-page-rows'), pageBack: $('hg-page-back'),
    hint: $('hg-hint'), tabsRow: $('hg-tabs'), bodies: { jets: $('hg-jets'), paint: $('hg-paint'), upgrades: $('hg-upgrades'), loadout: $('hg-loadout'), record: $('hg-record') },
    tabs: [...el.querySelectorAll('[data-hg-tab]')],
  };
  const hasLoadout = weapons.length > 0;       // no arsenal, no Loadout tab
  // (A tab's page is never moved sideways. Its strips reach a little past its edge, so there is something to scroll to, and bringing a tile into view (the ring of a controller does) pushed the whole page
  // a few dots left and kept it there: the first letter of every line was cut off. The stylesheet takes the scrolling away where it can; an older browser is put right here.)
  for (const body of Object.values(ui.bodies)) body?.addEventListener('scroll', () => { if (body.scrollLeft) body.scrollLeft = 0; }, { passive: true });
  const hasJets = !!(ui.bodies.jets && ui.jets && ui.jetBars && ui.jetBuy && ui.jetFly && ui.jetTry && ui.jetKind && ui.jetHandling && ui.jetCarries);
  for (const b of ui.tabs) { if (b.dataset.hgTab === 'loadout') b.hidden = !hasLoadout; if (b.dataset.hgTab === 'jets') b.hidden = !hasJets; }
  const hasPage = !!(ui.each && ui.page && ui.pageSeats && ui.pageName && ui.pageState && ui.pageFlown && ui.pageRows && ui.pageBack);
  if (ui.each) ui.each.hidden = true;
  hangarUp = () => isOpen;

  // One row an aircraft. The words about it change at once; its SHAPE goes on show only when the ring has rested
  // on the row for a third of a second (REST) with no direction held, never for a row passed over: every aircraft
  // put on show is built and painted, and thirty or so in one visit lost the picture on a phone. A tap, Cross or
  // Enter on a row is a choice, not a passing: that one is shown at once (`now`).
  const REST = 1 / 3, STUCK = 1.2;             // (STUCK: a direction held this long on one row counts as resting there: the end of the list, or a controller whose buttons are not where they should be)
  let rest = 0, lull = 0;                      // seconds until the aircraft named goes on show (0: nothing is waiting); seconds since the ring last moved
  // An aircraft not yet seen in this visit is built a step a frame (src/ahead.js) and goes on show when it is whole: a
  // handful of frames, with the picture still moving. Without the queue, or for one already built, it goes on at once.
  let coming = null, quiet = 0;                // the aircraft being built for the showroom, or null; seconds with nothing to do
  const early = (id, now) => !game.ahead || game.ahead.want('jet:' + id, () => aircraftAhead(id, game.jet), now);
  function bring(id) { if (early(id, true)) { coming = null; putUp(id); } else coming = id; }
  function showJet(id, now = false) {
    const same = lookJet === id;
    if (!same && progress.seen(lookJet)) lightsUp();      // (looked at, and left: no longer new)
    lookJet = id;
    coming = null;
    if (onShow() === id) rest = 0;             // (back on the one already on show: nothing to build)
    else if (now) { rest = 0; bring(id); }
    else { rest = REST; lull = 0; game.ahead?.ease(); }
    if (same) return;
    if (ui.jetDetail) ui.jetDetail.scrollTop = 0;
    render();
  }
  // One picture an aircraft, all in a strip that slides sideways: first his own, then what is for sale, the cheapest first, then what
  // is still to be won, the easiest first. Moving the focus along it (the D-pad), or a tap, puts one on show. Choosing the one
  // already on show (Cross, Enter, or a second tap) flies it if it is owned, and goes to "Try it" if it is not.
  let tapWas;                                  // what was on show as a finger came down on a row (undefined: no finger, so a key or the controller)
  // An aircraft won and not yet looked at: the showroom is dark until it stands there whole and painted, then the lamps come on
  // one after another. A black sheet behind the panel that fades, no light of the scene's own; it is gone in two seconds.
  const darkEl = $('hg-dark');
  let reveal = null, waited = 0;               // the aircraft the lights are waiting for; how long they have
  // ...and until they are on, and a moment after, it has the screen to itself: the panel comes back by itself, or at a touch
  const ALONE = 2.8; let alone = 0;
  function bare(on, s = 0) { alone = on ? s : 0; if (on) el.setAttribute('data-reveal', '1'); else el.removeAttribute('data-reveal'); }
  el.addEventListener('pointerdown', () => { if (alone > 0) bare(false); });
  function darken(id) { bare(true, 9); reveal = id; waited = 0; works.lampsSoon?.(); if (darkEl) { darkEl.removeAttribute('data-up'); darkEl.hidden = false; } }
  function lightsUp(dt = null) {               // called each frame while it waits (dt), or to have done with it
    if (dt === null) { reveal = null; bare(false); if (darkEl) darkEl.hidden = true; return; }
    if ((waited += dt) < 0.25 || (waited < 5 && (onShow() !== reveal || coming || rest > 0 || game.jet?.job))) return;
    const a = airframeById(reveal);
    reveal = null; bare(true, ALONE); view.zoom = 0.5;      // (seen from near by as the lamps strike, and slowly stepped back from: below)
    const hall = works.lampsUp?.();            // (the hall's own lamps strike, the rows along the walls first; without the hall the black sheet fades)
    if (darkEl) { if (hall) darkEl.hidden = true; else darkEl.setAttribute('data-up', '1'); }
    if (!game.sound?.play?.('lampStrike')) game.sound?.play?.('switch');
    if (a) tell(`The ${a.name} is yours`, 'good');
  }
  function chooseJet(a) {
    if (alone > 0) { bare(false); return; }      // (pressed while it has the screen to itself: the panel first)
    if (progress.owns('jet', a.id)) {
      const now = a.id !== progress.selected.jet && progress.select('jet', a.id);
      if (now) tell(`You fly the ${a.name} now`, 'good');
      render();
      if (!now && game.nav?.show && shown(ui.off)) ui.off.focus({ preventScroll: true });      // (chosen already: the next thing is to go)
    } else if (shown(ui.jetTry)) ui.jetTry.focus({ preventScroll: true });
  }
  const jetTiles = !hasJets ? [] : SHOP.map(a => {
    const b = document.createElement('button');
    b.dataset.jet = a.id;
    b.innerHTML = '<span></span><i></i><b></b>';
    b.firstChild.textContent = a.short;
    const pic = b.children?.[1];
    if (!jetPic(pic, a.id) && pic?.style && OUTLINES[a.id]) pic.style.setProperty('clip-path', `path(evenodd,"${OUTLINES[a.id]}")`);
    // (the strip slides: one given the focus is brought to the middle, so that what lies either side of it shows)
    b.addEventListener('focus', () => { if (tapWas === undefined || game.nav?.show) toMiddle(b); showJet(a.id); });      // (under a finger it must not move away before the finger is up: the click brings it)
    b.addEventListener('pointerdown', () => { tapWas = lookJet; });
    b.addEventListener('pointercancel', () => { tapWas = undefined; });      // (the finger went on to scroll the list: no tap)
    b.addEventListener('click', () => {
      const again = tapWas === undefined || tapWas === a.id;
      tapWas = undefined;
      toMiddle(b, true);
      showJet(a.id, true);
      if (again) chooseJet(a);
    });
    ui.jets.appendChild(b);
    return b;
  });
  function toMiddle(b, glide = false) {
    byHand = false;
    const x = b.offsetLeft - (ui.jets.clientWidth - b.offsetWidth) / 2;
    if (!(x === x) || (b.offsetLeft === 0 && !b.offsetWidth)) { b.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }); return; }
    if (glide && ui.jets.scrollTo) ui.jets.scrollTo({ left: x, behavior: 'smooth' }); else ui.jets.scrollLeft = x;
  }
  // The three groups. A press, or the ring coming to one, brings the first of that group to the strip's near end and on show,
  // unless the one on show is of that group already.
  const kindOf = a => (progress.owns('jet', a.id) ? 'own' : a.prize ? 'win' : 'buy');
  const KINDS = [['own', 'Yours'], ['buy', 'For sale'], ['win', 'To win']];
  let sorted = '', order = [];                 // (order: the strip's, by id)
  const inKind = kind => SHOP.filter(a => kindOf(a) === kind);
  const kindBtns = !hasJets || !ui.groups ? [] : KINDS.map(([kind, words]) => {
    const b = document.createElement('button');
    b.dataset.kind = kind;
    b.innerHTML = '<span></span><b></b>';
    b.firstChild.textContent = words;
    const go = now => {
      const list = inKind(kind);
      if (!list.length) return;
      if (list.some(a => a.id === lookJet)) { const t = jetTiles.find(t => t.dataset.jet === lookJet); if (now && t?.offsetWidth) toMiddle(t, true); return; }      // (slid away from: back to it)
      showJet(list[0].id, now); byHand = false;
      const t = jetTiles.find(t => t.dataset.jet === list[0].id);
      if (t && ui.jets.scrollTo && t.offsetWidth) ui.jets.scrollTo({ left: t.offsetLeft - 18, behavior: now ? 'smooth' : 'auto' });
    };
    b.addEventListener('focus', () => { if (game.nav?.show) go(false); });
    b.addEventListener('click', () => { go(true); if (game.nav?.show) jetTiles.find(t => t.dataset.jet === lookJet)?.focus({ preventScroll: true }); });
    ui.groups.appendChild(b);
    return b;
  });
  // (which group is marked: the one of the aircraft on show while its picture is in the strip, and once the strip has been slid away from it the group that stands in the middle)
  function kindShown() {
    let kind = kindOf(airframeById(lookJet) ?? AIRFRAMES[0]); const x = byHand ? ui.jets?.scrollLeft : 0, w = byHand ? ui.jets?.clientWidth : 0;      // (asked only when it counts: asking has the page laid out there and then)
    if (byHand && w > 0 && x >= 0) {
      const seen = t => t.offsetLeft + t.offsetWidth * 0.6 > x && t.offsetLeft + t.offsetWidth * 0.4 < x + w, mine = jetTiles.find(t => t.dataset.jet === lookJet);
      if (mine?.offsetWidth && !seen(mine)) { const t = jetTiles.reduce((a, b) => (Math.abs(b.offsetLeft + b.offsetWidth / 2 - x - w / 2) < Math.abs(a.offsetLeft + a.offsetWidth / 2 - x - w / 2) ? b : a)), a = airframeById(t.dataset.jet); if (a) kind = kindOf(a); }
    }
    for (const b of kindBtns) mark(b, 'aria-pressed', String(b.dataset.kind === kind));
  }
  let slid = 0, byHand = false; for (const n of ['pointerdown', 'touchstart', 'wheel']) ui.jets?.addEventListener?.(n, () => { byHand = true; }, { passive: true });
  ui.jets?.addEventListener?.('scroll', () => { slid ||= requestAnimationFrame(() => { slid = 0; if (isOpen) kindShown(); }); }, { passive: true });
  // the strip in its order, and how many of each: only when something has been bought or won
  function sortStrip() {
    const by = KINDS.map(([k]) => inKind(k)), key = by.map(l => l.map(a => a.id).join()).join('/');
    if (key === sorted) return;
    sorted = key; order = by.flat().map(a => a.id);
    const had = document.activeElement, tiles = by.flatMap(l => l.map((a, i) => { const t = jetTiles.find(t => t.dataset.jet === a.id); if (i) t.removeAttribute('data-first'); else t.setAttribute('data-first', ''); return t; }));
    if (ui.jets.replaceChildren) ui.jets.replaceChildren(...tiles);
    if (tiles.includes(had)) had.focus({ preventScroll: true });
    kindBtns.forEach((b, i) => { say(b.lastChild, String(by[i].length)); if (b.hidden !== !by[i].length) b.hidden = !by[i].length; });
  }
  const jetBars = !hasJets ? [] : allBars(AIRFRAMES[0]).map(([label]) => {
    const d = document.createElement('div'), s = document.createElement('span'), i = document.createElement('i'), f = document.createElement('b'), m = document.createElement('u'), e = document.createElement('em');
    s.textContent = label; m.hidden = true; e.hidden = true; i.append(f, m); d.append(s, i, e); ui.jetBars.appendChild(d);
    f.mine = m;                                // (the faint second bar: the aircraft you fly, when this is another)
    f.gap = e; f.row = d; f.of = SHOWS[label]?.of;      // (and how much more or less, as a figure at its end)
    return f;
  });
  // what has been flown in an aircraft, in a line: its sorties, kills and time, its campaign, its best proving flight
  function flownWords(a) {
    const f = progress.flownIn(a.id);
    // (true of an older save too, where flights made before each aircraft kept a record are in no aircraft's)
    if (!f.sorties && !f.time) return `Nothing on record yet. Its first sortie pays ${num(PAY.firstFlight)} credits.`;
    const out = [`${num(f.sorties)} ${f.sorties === 1 ? 'sortie' : 'sorties'}`, `${num(f.kills)} ${f.kills === 1 ? 'kill' : 'kills'}`, clock(f.time)];
    let c = null, best = null;
    try {
      const all = game.missions?.listFor?.(a.id), one = game.missions?.campaign;          // (every act's; or the first's, from a missions part that cannot be asked about one aircraft)
      c = all ? all.filter(x => x.mine).length : one?.aircraft?.find(x => x.id === a.id)?.cleared ?? 0;
      if (c) out.push(`${c} of ${all?.length ?? one.missions} missions`);
      const times = Object.values(game.missions?.proving?.best?.[a.id] ?? {}).filter(t => t > 0);
      if (times.length) { best = Math.min(...times); out.push(`proving ${best.toFixed(1)} s`); }
    } catch (e) { /* the missions part is not there, or keeps its record another way: leave those out */ }
    return out.join(' · ');
  }

  // ---- a page for each aircraft, reached from the Record tab ("By aircraft"): what has been flown in it, its
  // rank and quickest win on every mission, its time and medal on every proving course. It takes the place of the
  // tabs until "Back to the record" (Circle, Escape). One button an aircraft along the top; the one whose page is
  // up also stands in the showroom.
  const MISSION_SAVE = 'missions';             // where the missions part keeps its bests in game.store (docs/MISSIONS.md)
  // each mission as one aircraft has flown it: [{ name, done, rank, time }]. The missions part's own answer if it
  // can be asked about one aircraft (`listFor(id)`); until then, from what it keeps (`by` and the aircraft's id).
  function missionsOf(id) {
    const own = game.missions?.listFor?.(id);
    if (Array.isArray(own)) return own.map(r => ({ act: r.act ?? 1, name: r.name, done: !!r.mine, rank: r.mine?.rank ?? null, time: r.mine?.time ?? null }));
    const rows = game.missions?.campaign?.rows;
    if (!Array.isArray(rows)) return [];
    let saved = null;
    try { saved = JSON.parse(game.store.get(MISSION_SAVE, '') || '{}'); } catch (e) { saved = null; }
    return rows.map(r => {
      const s = saved?.[r.id] ?? {}, by = s.by?.[id], noted = !!s.by && Object.keys(s.by).length > 0;
      // (a mission cleared before aircraft were noted counts for every aircraft, as the missions part has it)
      const mine = !r.cleared ? null : by ? { rank: by.rank ?? null, time: by.fast ?? null } : noted ? null : { rank: r.rank ?? null, time: r.time ?? null };
      return { name: r.name, done: !!mine, rank: mine?.rank ?? null, time: mine?.time ?? null };
    });
  }
  // the page's lines: [words, value, 'head' | 'row' | 'none']
  function pageLines(a) {
    const out = [];
    try {
      const rows = missionsOf(a.id);
      if (rows.length) out.push(['Missions', `${rows.filter(r => r.done).length} of ${rows.length} cleared`, 'head']);
      // (each act under a line of its own; one this aircraft has won nothing in is that line alone: eighty rows of "Not yet" say nothing)
      const acts = new Set(rows.map(r => r.act)).size > 1; let act = 0;
      for (const r of rows) { const own = acts ? rows.filter(x => x.act === r.act) : rows, n = own.filter(x => x.done).length; if (acts && r.act !== act) out.push([`Act ${['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'][(act = r.act) - 1]}`, `${n} of ${own.length} cleared`, 'head']); if (acts && !n) continue; out.push([r.name, r.done ? [r.rank ? `Rank ${r.rank}` : 'Cleared', r.time > 0 ? clock(r.time) : ''].filter(Boolean).join(' \u00b7 ') : 'Not yet', r.done ? 'row' : 'none']); }
      // the proving flights: the missions part's own answer for this aircraft when it gives one (round 8:
      // `listFor(id).proving`, a line for each course that can be flown: { name, time, medal }, time and medal null
      // if it has not flown it); from what it keeps otherwise (`proving.courses` and `proving.best`)
      const own = game.missions?.listFor?.(a.id)?.proving;
      if (Array.isArray(own)) {
        if (own.length) out.push(['Proving flights', `${own.filter(c => /^gold$/i.test(c?.medal ?? '')).length} of ${own.length} gold`, 'head']);
        for (const c of own) {
          const t = c?.time, m = typeof c?.medal === 'string' && c.medal ? c.medal[0].toUpperCase() + c.medal.slice(1).toLowerCase() : '';
          out.push([c?.name ?? c?.id ?? 'Proving flight', t > 0 ? `${m ? m + ' \u00b7 ' : ''}${t.toFixed(1)} s` : 'Not yet', t > 0 ? 'row' : 'none']);
        }
        return out;
      }
      const pv = game.missions?.proving, best = pv?.best?.[a.id] ?? {};
      const courses = Object.values(pv?.courses ?? {}).filter(c => c && c.medals?.gold > 0);      // (one with no medal times is switched off)
      if (courses.length) out.push(['Proving flights', `${courses.filter(c => medalOf(c, best[c.id]) === 'gold').length} of ${courses.length} gold`, 'head']);
      for (const c of courses) {
        const t = best[c.id], m = medalOf(c, t);
        out.push([c.name ?? c.id, t > 0 ? `${m ? m[0].toUpperCase() + m.slice(1) + ' \u00b7 ' : ''}${t.toFixed(1)} s` : 'Not yet', t > 0 ? 'row' : 'none']);
      }
    } catch (e) { /* the missions part is not there, or keeps its record another way: the page says what the hangar knows */ }
    return out;
  }
  const pageRows = [];                         // the lines' elements, made once and written again
  function pageLine(i, name, value, kind) {
    let p = pageRows[i];
    if (!p) { p = document.createElement('p'); p.innerHTML = '<span></span><b></b>'; ui.pageRows.appendChild(p); pageRows[i] = p; }
    say(p.firstChild, name); say(p.lastChild, value); mark(p, 'data-kind', kind);
    if (p.hidden) p.hidden = false;
  }
  const seatBtns = !hasPage ? [] : SHOP.map(a => {
    const b = document.createElement('button');
    b.dataset.seat = a.id;
    b.innerHTML = '<span></span><b></b>';
    b.firstChild.textContent = a.short;
    const show = () => { if (page && page !== a.id) showPage(a.id); };
    b.addEventListener('focus', () => { b.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }); show(); });
    b.addEventListener('click', show);
    ui.pageSeats.appendChild(b);
    return b;
  });
  function showPage(id = progress.flying.id) {
    const a = airframeById(id);
    if (!hasPage || !isOpen || asking || !a) return false;
    const fresh = !page;
    page = a.id;
    if (ui.pageRows) ui.pageRows.scrollTop = 0;
    if (fresh) layout();
    showJet(a.id);                             // (it stands in the showroom too, once the ring has rested on it)
    render();
    if (fresh) (seatBtns.find(b => b.dataset.seat === a.id) ?? ui.pageBack).focus({ preventScroll: true });
    return true;
  }
  function closePage() {
    if (!page) return;
    page = null;
    layout(); render();
    (shown(ui.each) ? ui.each : ui.back).focus({ preventScroll: true });
  }

  // one button a scheme, showing its three main colours
  // (the player's three designs share one, the last: which of them it stands for changes, see render)
  const colours = (b, swatch) => { const now = swatch.join(); if (b.dataset.colours !== now) { b.dataset.colours = now; swatch.forEach((c, i) => b.style.setProperty('--' + 'abc'[i], c)); } };
  // "Factory coat": the words are those of the aircraft on show (the paint list has them for all twenty in one line)
  const ownCoat = p => { if (p.id !== DEFAULT_PAINT && p.id !== 'plain') return p; const q = paintFor(p.id, onShow()); return { ...p, name: q?.name ?? p.name, about: q?.about ?? p.about }; };
  // The first swatch stands for two coats of the same price, nothing: the factory's, and plain grey for whoever wants the same on all of them. The
  // button under the words changes one for the other, and the swatch shows which it is (a swatch more was a third row, too tall for a small phone).
  const PLAIN = 'plain', isCoat = id => id === DEFAULT_PAINT || id === PLAIN;
  let coat = look === PLAIN ? PLAIN : DEFAULT_PAINT;
  const swatches = PAINTS.filter(p => !p.own && p.id !== PLAIN).map(p => {
    const b = document.createElement('button');
    b.dataset.paint = p.id;
    if (p.id === DEFAULT_PAINT) b.dataset.coat = '';
    if (p.own === 0) { b.dataset.own = ''; b.textContent = 'Yours'; }
    b.style.setProperty('--a', p.swatch[0]); b.style.setProperty('--b', p.swatch[1]); b.style.setProperty('--c', p.swatch[2]);
    b.addEventListener('focus', () => preview(b.dataset.paint));            // moving the focus along the row tries each one on
    b.addEventListener('click', () => { const id = b.dataset.paint; preview(id); if (progress.owns('paint', id)) progress.select('paint', id); render(); toBuy('paint', id, ui.buy, paintById(id)?.price); if (b.dataset.coat !== undefined && game.nav?.show && shown(coatBtn)) coatBtn.focus({ preventScroll: true }); });      // (walking down to that button passes over the row below, and that would be the one looked at)
    ui.swatches.appendChild(b);
    return b;
  });
  // the paint shop (paint-shop.js), behind a button under the words; it has the panel to itself until "Done"
  let ownId = paintById(look)?.own !== undefined ? look : 'own1';
  const mixBtn = document.createElement('button');
  mixBtn.className = 'wide'; mixBtn.id = 'hg-mix'; mixBtn.textContent = 'Paint your own';
  const coatBtn = document.createElement('button'), two = document.createElement('div');
  coatBtn.className = 'wide'; coatBtn.id = 'hg-coat'; coatBtn.hidden = true; two.className = 'hg-two'; two.append(coatBtn, mixBtn);
  coatBtn.addEventListener('click', () => { const id = look === PLAIN ? DEFAULT_PAINT : PLAIN; preview(id); if (progress.owns('paint', id)) progress.select('paint', id); render(); });
  ui.bodies.paint.appendChild(two);
  const shop = makeShop({ game, sheet: ui.panel, before: ui.foot ?? null, jet: onShow, use: id => { look = ownId = id; progress.select('paint', id); },
    shut: () => { layout(); render(); if (isOpen) mixBtn.focus({ preventScroll: true }); } });
  mixBtn.addEventListener('click', () => shop.open(paintById(ownId).own));
  // Cross on something still to buy goes to ITS Buy button. (Walking there from the upper row of tiles passes over the row
  // below, and that would be the one looked at, and bought.) With too few credits the button is off: say so instead.
  function toBuy(kind, id, btn, cost) {
    if (!game.nav?.show || (kind !== 'upgrade' && progress.owns(kind, id)) || btn.hidden) return;
    if (shown(btn)) btn.focus({ preventScroll: true });
    else if (cost > progress.credits) tell(`${num(cost - progress.credits)} credits short`, 'info');
  }
  // one tile an upgrade line, with a pip for each level bought
  const upTiles = UPGRADES.map(u => {
    const b = document.createElement('button');
    b.dataset.up = u.id;
    b.innerHTML = '<span></span><em><i></i><i></i><i></i></em>';
    b.firstChild.textContent = u.name;
    const show = () => { if (lookUp !== u.id) { lookUp = u.id; render(); } };
    b.addEventListener('focus', show);
    b.addEventListener('click', () => { show(); toBuy('upgrade', u.id, ui.upBuy, upgradePrice((progress.upgrades[u.id] ?? 0) + 1)); });
    ui.ups.appendChild(b);
    return b;
  });
  // a rival's paint (src/rival-paints.js) has a swatch as the others have, not shown until it has been won: see render
  for (const p of RIVAL_PAINTS) {
    const b = document.createElement('button');
    b.dataset.paint = p.id; b.hidden = true;
    p.swatch.forEach((c, i) => b.style.setProperty('--' + 'abc'[i], c));
    b.addEventListener('focus', () => preview(p.id));
    b.addEventListener('click', () => { preview(p.id); if (progress.owns('paint', p.id)) progress.select('paint', p.id); render(); });
    ui.swatches.appendChild(b); swatches.push(b);
  }
  // one tile a special weapon, with the rounds it carries. Tapping one that is owned carries it.
  const wpTiles = weapons.map(w => {
    const b = document.createElement('button');
    b.dataset.wp = w.id;
    b.innerHTML = '<span></span><b></b>';
    b.firstChild.textContent = w.name ?? w.id; b.lastChild.textContent = `×${w.carried ?? '?'}`;
    b.addEventListener('focus', () => { if (lookWp !== w.id) { lookWp = w.id; render(); } });
    b.addEventListener('click', () => {
      lookWp = w.id;
      if (progress.owns('weapon', w.id)) carry(w.id);
      render();
      toBuy('weapon', w.id, ui.wpBuy, priceOf(w));
    });
    ui.wps.appendChild(b);
    return b;
  });
  // what an upgrade line gives at a level, in words. (The arsenal part may say it for the fighting lines itself.)
  // (the numbers are the chosen jet's: its own top speed and the missiles it carries)
  const words = (id, level) => {
    const a = airframeById(progress.selected.jet) ?? AIRFRAMES[0];
    return arsenal?.upgradeInfo?.(id, level) || effect(id, level, { ...FLY, BOOST: BOOST * a.fly.top, missiles: a.missiles });
  };
  // a Buy button: gone when there is nothing to buy, greyed and saying what is missing when the credits are short
  function offer(btn, cost, label) {
    const none = cost === null;
    if (btn.hidden !== none) btn.hidden = none;
    if (none) return;
    const short = cost - progress.credits;
    if (btn.disabled !== short > 0) btn.disabled = short > 0;
    say(btn, short > 0 ? `Need ${num(short)} more` : label);
  }
  const rec = makeRecord({ progress });        // the medals and the logbook (hangar-record.js)

  function preview(id) {
    if (look === id && game.jet?.paintId === id) return;
    look = id;
    wear(id);
    render();
  }

  function render() {
    const mine = progress.selected.paint;
    suitShown();
    say(ui.credits, num(progress.credits));
    // jets
    if (hasJets) {
      const flown = progress.selected.jet, m = game.missions;
      // (the missions part makes its lists afresh each time it is asked: asked once here, for all of those to be won)
      const now = { store: game.store, school: game.school, missions: m ? { open: m.open, prove: m.prove, list: m.list, extras: m.extras, proving: m.proving } : null };
      sortStrip();
      kindShown();
      for (const b of jetTiles) {
        const a = airframeById(b.dataset.jet), have = progress.owns('jet', a.id), won = a.prize && !have, far = won ? howFar(a, progress.record, now) : null;
        mark(b, 'data-state', a.id === flown ? 'on' : have ? 'owned' : won ? 'prize' : 'locked');
        mark(b, 'aria-pressed', String(a.id === lookJet));
        mark(b, 'aria-label', `${a.name}, ${a.kind}, ${ERAS[eraOf(a)].toLowerCase()}: ${a.id === flown ? 'the one you fly' : have ? 'owned' : won ? `${wonHow(a)}${/^Won in/.test(wonHow(a)) ? '' : ' to win it'}. ${far.words}` : num(a.price) + ' credits'}`);
        say(b.lastChild, a.id === flown ? 'Flying' : have ? 'Owned' : won ? far.short : num(a.price));
        b.style?.setProperty?.('--v', `${won ? Math.round(far.part * 100) : 0}%`);      // (how far he has come toward it: a line along the foot of its picture)
        const fresh = progress.fresh.includes(a.id);
        if (b.hasAttribute('data-new') !== fresh) { if (fresh) b.setAttribute('data-new', ''); else b.removeAttribute('data-new'); }
      }
      const a = airframeById(lookJet) ?? AIRFRAMES[0], have = progress.owns('jet', a.id);
      say(ui.jetName, a.name);
      say(ui.jetKind, a.kind);
      if (ui.jetEra) say(ui.jetEra, ERAS[eraOf(a)]);      // its age, beside its name
      say(ui.jetAbout, a.about);
      if (ui.jetBest) say(ui.jetBest, bestAt(a));
      if (ui.jetCap) say(ui.jetCap, a.about);      // (the same words under the hangar's title: the page shows one or the other, by the screen's height)
      allBars(a).forEach(([, v], i) => { const w = `${v}%`; if (jetBars[i].style.getPropertyValue('--v') !== w) jetBars[i].style.setProperty('--v', w); });
      // this one against the one you fly: yours as a faint second bar, and the trade in one line
      const mine = airframeById(flown) ?? AIRFRAMES[0], other = a.id !== mine.id;
      allBars(mine).forEach(([, v], i) => {
        const f = jetBars[i], u = f.mine, w = `${v}%`, d = other && f.of ? gap(f.of(a), f.of(mine)) : '';
        say(f.gap, d); if (f.gap.hidden !== !other) f.gap.hidden = !other;
        mark(f.row, 'data-by', !d ? 'same' : d[0] === '+' ? 'more' : 'less');
        if (u.hidden !== !other) u.hidden = !other;
        if (other && u.style.getPropertyValue('--m') !== w) u.style.setProperty('--m', w);
      });
      if (ui.jetBars) { mark(ui.jetBars, 'data-vs', other ? `Against your ${mine.short}` : ''); mark(ui.jetBars, 'data-vs-short', other ? `your ${mine.short}` : ''); }      // (what the white stroke on each bar is: said over them where there is room, upright)
      if (ui.jetTrade) say(ui.jetTrade, other ? `${trade(a, mine)} than your ${mine.short}.` : '');
      tradeShown();
      if (ui.jetFlown) say(ui.jetFlown, flownWords(a));
      say(ui.jetHandling, handling(a).join(', ')); say(ui.jetCarries, carries(a).join(', '));
      const gift = [a.trait ? `${a.trait.word[0]}${a.trait.word.slice(1).toLowerCase()}. ${a.trait.say}` : '', gifts(a)].filter(Boolean).join('. ');          // (the one thing it alone can do first: src/traits.js)
      if (ui.jetGift) { say(ui.jetGift, gift); if (ui.jetGift.hidden !== !gift) ui.jetGift.hidden = !gift; }
      // (one still to be won: how, how far he has come, and a way straight to it where the price would be)
      const won = !!a.prize && !have, far = won ? howFar(a, progress.record, now) : null;
      if (ui.win) {
        if (ui.win.hidden !== !won) ui.win.hidden = !won;
        if (won) {
          say(ui.winHow, wonHow(a)); say(ui.winFar, far.words);
          const bar = ui.winBar.parentElement ?? null; if (bar && bar.hidden !== !far.need) bar.hidden = !far.need;
          ui.winBar.style.setProperty('--v', `${Math.round(far.part * 100)}%`);
        }
      }
      roomFor();
      mark(ui.jetBuy, 'data-prize', won ? '1' : '0');
      if (won) { ui.jetBuy.hidden = !far.go; ui.jetBuy.disabled = false; say(ui.jetBuy, far.go ? far.go.words : ''); }
      else offer(ui.jetBuy, have ? null : a.price, `Buy for ${num(a.price)}`);
      const away = !onJets();
      if (away) ui.jetBuy.hidden = true;
      if (ui.jetTry.hidden !== (have || away)) ui.jetTry.hidden = have || away;
      offShown();
      const canFly = have && a.id !== flown && !away;
      if (ui.jetFly.hidden !== !canFly) ui.jetFly.hidden = !canFly;
      // (a proving flight: a short course that shows what an aircraft of your own is for; the missions part flies it)
      const canProve = have && !away && !suit && typeof game.missions?.prove === 'function';
      if (ui.jetProve && ui.jetProve.hidden !== !canProve) ui.jetProve.hidden = !canProve;
    }
    // paint
    if (paintById(look)?.own !== undefined) { ownId = look; } else if (paintById(mine)?.own !== undefined) ownId = mine;
    if (isCoat(look)) coat = look; else if (isCoat(mine)) coat = mine;
    for (const b of swatches) {
      if (b.dataset.own !== undefined) { mark(b, 'data-paint', ownId); colours(b, paintFor(ownId, onShow()).swatch); }
      else if (b.dataset.coat !== undefined) { mark(b, 'data-paint', coat); colours(b, paintFor(coat, onShow()).swatch); }      // (the coat it left the factory in: each aircraft has its own, src/paint-coats.js)
      const p = paintById(b.dataset.paint), owned = progress.owns('paint', p.id);
      mark(b, 'data-state', p.id === mine ? 'on' : owned ? 'owned' : 'locked');
      mark(b, 'aria-pressed', String(p.id === look));
      mark(b, 'aria-label', `${p.name}: ${p.id === mine ? 'in use' : owned ? 'owned' : p.won ? 'a prize' : num(p.price) + ' credits'}`);
    }
    const p = ownCoat(paintById(look) ?? PAINTS[0]), owned = progress.owns('paint', p.id);
    say(ui.name, p.name);
    say(ui.state, p.id === mine ? 'In use' : owned ? 'Owned' : p.won ? 'A prize' : `${num(p.price)} credits`);
    say(ui.about, p.won && !owned ? `${p.about}\n${p.won}` : p.id === mine && game.jet?.tally?.shown ? `${p.about}\nYour kill marks are beside the cockpit, on the left.` : p.about);
    offer(ui.buy, owned || p.won ? null : p.price, `Buy for ${num(p.price)}`);
    if (mixBtn.hidden === owned) mixBtn.hidden = !owned;
    const both = isCoat(look) && !!paintById(PLAIN); if (coatBtn.hidden === both) coatBtn.hidden = !both;
    if (both) say(coatBtn, look === PLAIN ? 'Factory coat' : 'Plain gray');
    say(mixBtn, both ? 'Your own' : 'Paint your own');
    // upgrades
    for (const b of upTiles) {
      const lv = progress.upgrades[b.dataset.up] ?? 0;
      mark(b, 'data-level', String(lv));
      mark(b, 'aria-pressed', String(b.dataset.up === lookUp));
      mark(b, 'aria-label', `${upgradeById(b.dataset.up).name}: level ${lv} of ${MAX_LEVEL}`);
    }
    const u = upgradeById(lookUp) ?? UPGRADES[0], lv = progress.upgrades[u.id] ?? 0, next = upgradePrice(lv + 1);
    say(ui.upName, u.name);
    say(ui.upState, next === null ? 'Fully upgraded' : `Level ${lv} of ${MAX_LEVEL}`);
    say(ui.upAbout, `${u.about}\nNow: ${words(u.id, lv)}.` + (next === null ? '' : `\nLevel ${lv + 1}: ${words(u.id, lv + 1)}.`));
    offer(ui.upBuy, next, `Level ${lv + 1} for ${num(next ?? 0)}`);
    for (const b of swatches) if (b.dataset.paint.startsWith('rival-') && b.hidden === progress.owns('paint', b.dataset.paint)) b.hidden = !b.hidden;          // (won since)
    // loadout
    if (hasLoadout) {
      const on = progress.selected.weapon;
      for (const b of wpTiles) {
        const w = weaponById(b.dataset.wp), mineToo = progress.owns('weapon', w.id);
        mark(b, 'data-state', w.id === on ? 'on' : mineToo ? 'owned' : 'locked');
        mark(b, 'aria-pressed', String(w.id === lookWp));
        mark(b, 'aria-label', `${w.name}: ${w.id === on ? 'carried' : mineToo ? 'owned' : num(priceOf(w)) + ' credits'}`);
      }
      const w = weaponById(lookWp) ?? weaponById(on) ?? weapons[0], have = progress.owns('weapon', w.id);
      say(ui.wpName, w.name ?? w.id);
      say(ui.wpState, w.id === on ? 'Carried' : have ? 'Owned' : `${num(priceOf(w))} credits`);
      // (the aircraft flown carries more or fewer rounds of every special: say so beside the standard load)
      const jet = progress.flying, share = Math.round(((jet.special ?? 1) - 1) * 100);
      // (in whole salvos, as the fight rounds them: the real number when the weapon says its salvo)
      const real = w.burst > 0 ? rounds(jet, w) : null;
      say(ui.wpAbout, `${w.about ?? ''}\n${w.carried ?? '?'} rounds carried` + (w.range ? `, good to ${num(w.range)} m.` : '.')
        + (share && real && real !== w.carried ? `\nThe ${jet.short} carries ${real}.` : share && !real ? `\nThe ${jet.short} carries ${Math.abs(share)}% ${share > 0 ? 'more' : 'fewer'}.` : '') + (have && w.id !== on ? '\nChoose it to carry it.' : ''));
      offer(ui.wpBuy, have ? null : priceOf(w), `Buy for ${num(priceOf(w))}`);
    }
    say(ui.onShow, airframeById(lookJet)?.name ?? 'Hangar');          // (over the hall: which aircraft stands there, as on the page of choosing)
    // record
    career.render();
    if (tab === 'record') rec.render();
    if (sheet === 'book') { rec.write(); say(ui.bookName, progress.standing.name); }
    if (sheet === 'go') goWords();
    // a page for each aircraft: the row of buttons, and the page that is up
    if (hasPage && page) {
      const a = airframeById(page) ?? progress.flying, f = progress.flownIn(a.id);
      for (const b of seatBtns) {
        const n = progress.flownIn(b.dataset.seat).sorties;
        mark(b, 'aria-pressed', String(b.dataset.seat === a.id)); mark(b, 'data-flown', n ? '1' : '0');
        say(b.lastChild, n ? `${num(n)} ${n === 1 ? 'sortie' : 'sorties'}` : 'Not flown');
      }
      say(ui.pageName, a.name);
      say(ui.pageState, a.id === progress.selected.jet ? 'Flying' : progress.owns('jet', a.id) ? 'Owned' : 'Not owned');
      say(ui.pageFlown, f.sorties || f.time ? `${num(f.sorties)} ${f.sorties === 1 ? 'sortie' : 'sorties'} \u00b7 ${num(f.kills)} ${f.kills === 1 ? 'kill' : 'kills'} \u00b7 ${clock(f.time)} flown` : 'Nothing on record yet.');
      const lines = pageLines(a);
      lines.forEach((l, i) => pageLine(i, l[0], l[1], l[2]));
      for (let i = lines.length; i < pageRows.length; i++) if (!pageRows[i].hidden) pageRows[i].hidden = true;
    }
  }

  // (the line that sets the aircraft on show against the one flown: only on the Jets tab, and only for another aircraft)
  function tradeShown() {
    if (!ui.jetTrade) return;
    const hide = !!asking || tab !== 'jets' || lookJet === progress.selected.jet;
    if (ui.jetTrade.hidden !== hide) ui.jetTrade.hidden = hide;
  }
  // "Take off" is at the foot of every tab but the Record's; on the Jets tab only while the aircraft on show is the one flown,
  // so that it never says one aircraft and flies another.
  // ---- which aircraft for this mission? (round 13) "Change aircraft" on a briefing opens the hangar with the mission
  // (`open({ mission })`): two aircraft that suit it and why (src/hangar-suits.js), a press to look at either, and
  // the way back says where it goes.
  let suit = null;                             // the mission whose briefing is waiting, or null
  const suitBtns = [...(ui.suit?.querySelectorAll?.('button') ?? [])];
  suitBtns.forEach(b => b.addEventListener('click', () => {
    const id = b.dataset.suit, row = jetTiles.find(t => t.dataset.jet === id);
    if (tab !== 'jets') { showTab('jets'); render(); }
    row?.focus({ preventScroll: true }); showJet(id, true);
  }));
  function suitShown() {
    if (!ui.suit) return;
    const hide = !suit || !!asking || !!page || !!sheet || tab !== 'jets';
    if (ui.suit.hidden !== hide) { ui.suit.hidden = hide; mark(el, 'data-suit', hide ? '0' : '1'); if (isOpen && view.k > 0) measure(); }
    say(ui.back, suit ? 'To the briefing' : 'Back');
    if (!suit) return;
    say(ui.suitFor, `For ${suit.name}`);
    const two = twoFor(suit, airframeById(progress.selected.jet), id => progress.owns('jet', id), { credits: progress.credits });
    suitBtns.forEach((b, i) => {
      const t = two[i], a = t && airframeById(t.id);
      if (b.hidden !== !t) b.hidden = !t;
      if (!t) return;
      b.dataset.suit = t.id; mark(b, 'aria-pressed', String(lookJet === t.id));
      const [name, price, why] = b.children;
      say(name, a.short); say(price, t.id === progress.selected.jet ? 'Flown now' : t.own ? 'Yours' : a.price <= progress.credits ? `Yours for ${num(a.price)}` : `${num(a.price)} credits`); say(why, t.why);
    });
  }
  // (an aircraft's buttons stand at the foot of the panel, beside Back: there on the Jets tab and nowhere else)
  const onJets = () => tab === 'jets' && !asking && !page && !sheet;
  function offShown() {
    if (!ui.off || !ui.go) return;
    const hide = !!asking || !!page || !!sheet || tab === 'record' || !!suit || (tab === 'jets' && lookJet !== progress.selected.jet);      // (from a briefing the way out is back to it)
    if (ui.off.hidden !== hide) ui.off.hidden = hide;
  }
  function showTab(name) {
    tab = ui.bodies[name] && (name !== 'loadout' || hasLoadout) && (name !== 'jets' || hasJets) ? name : 'paint';
    if (tab === 'paint' && veiled(lookJet)) showJet(progress.selected.jet, true);      // (paint is tried on an aircraft that can be seen)
    for (const b of ui.tabs) mark(b, 'aria-pressed', String(b.dataset.hgTab === tab));
    layout();
  }
  // which parts of the panel are showing: the tabs and the chosen one's body, or the question about a purchase
  function layout() {
    const a = !!asking, pg = !a && (!!page || !!sheet);      // (a question about a purchase, or a page of any kind, has the panel to itself)
    ui.tabsRow.hidden = a || pg; ui.back.hidden = a || pg; ui.ask.hidden = !a;
    if (ui.foot) ui.foot.hidden = a || pg;
    if (ui.page) ui.page.hidden = a || !page;
    if (ui.go) ui.go.hidden = a || sheet !== 'go';
    if (ui.book) ui.book.hidden = a || sheet !== 'book';
    mark(el, 'data-book', !a && sheet === 'book' ? '1' : '0');      // (the logbook is a wide page: the styles)
    if (ui.each) ui.each.hidden = a || pg || !hasPage || tab !== 'record';
    if (ui.log) ui.log.hidden = a || pg || !ui.book || tab !== 'record';
    offShown();
    if (!onJets()) for (const b of [ui.jetTry, ui.jetBuy, ui.jetFly, ui.jetProve]) if (b && !b.hidden) b.hidden = true;
    for (const k in ui.bodies) ui.bodies[k].hidden = a || pg || k !== tab;
    if (ui.jetCap) ui.jetCap.hidden = a || tab !== 'jets';
    if (ui.career) ui.career.hidden = a || pg || tab !== 'record';
    if (ui.jetLog) ui.jetLog.hidden = a || tab !== 'jets' || !!suit;      // (the two that suit the mission stand in its place)
    suitShown();
    const away = a || sheet === 'book';
    if (ui.look && ui.look.hidden !== away) ui.look.hidden = away;      // (a question about a purchase is answered first; the logbook lies where the button is)
    looksShown();
    tradeShown();
    shop.cover();
  }

  // ---- "Take off": where to? Free flight, the next mission of the campaign, the whole list, or this aircraft's proving
  // flight, each straight from here: the title is not gone back to.
  let next = null;                             // the mission "Next" stands for: { id, name }, or null
  function goWords() {
    say(ui.goJet, progress.flying.name);
    next = null;
    const m = game.missions;
    try {
      const x = m?.list?.find?.(q => q.unlocked && !q.cleared);
      if (x) next = { id: x.id, name: x.name, words: `Next: ${x.name}` };
      else if (m?.daily && !m.daily.today?.won) next = { id: 'daily', name: 'Daily sortie', words: 'Daily sortie' };
    } catch (e) { next = null; }
    const can = typeof m?.open === 'function';
    if (ui.goNext.hidden !== !(can && next)) ui.goNext.hidden = !(can && next);
    if (next) say(ui.goNext, next.words);
    if (ui.goList.hidden !== !can) ui.goList.hidden = !can;
    const prove = typeof m?.prove === 'function';
    if (ui.goProve.hidden !== !prove) ui.goProve.hidden = !prove;
  }
  function showSheet(name) {
    if (!isOpen || asking || page) return false;
    sheet = name;
    if (name === 'go') showJet(progress.selected.jet, true);      // (what stands there is what will be flown)
    layout(); render();
    (name === 'go' ? ui.goFree : ui.bookBack).focus({ preventScroll: true });
    return true;
  }
  function closeSheet() {
    if (!sheet) return;
    const was = sheet;
    sheet = null;
    layout(); render();
    const to = was === 'go' ? ui.off : ui.log;
    (shown(to) ? to : ui.back).focus({ preventScroll: true });
  }
  // A proving flight is flown in an aircraft of the pilot's own: it becomes the one flown.
  function prove(a) {
    if (!a || !progress.owns('jet', a.id) || typeof game.missions?.prove !== 'function') { render(); return; }
    progress.select('jet', a.id);
    let went = false;
    try { went = game.missions.prove() !== false && game.started; } catch (e) { console.error('The proving flight would not start:', e); }
    if (!went) { tell('No proving flight just now', 'info'); render(); }
  }
  // Straight to what wins an aircraft: its mission, the rivals, flight school, a proving flight, or free flight.
  function goAndWin(a) {
    const go = howFar(a, progress.record, game).go;
    if (!go) return;
    if (go.what === 'mission') toMissions(go.id);
    else if (go.what === 'prove') prove(airframeById(progress.selected.jet));
    else if (go.what === 'school') { game.begin?.(go.id ? { mode: 'school', from: go.id } : { mode: 'school' }); }
    else if (go.what === 'ship' && game.takeoff) {      // (free flight off the carrier's deck, for this once: then she is out there to land on)
      const t = game.takeoff, was = t.ship;
      t.ship = true;
      try { game.begin?.(); } finally { t.ship = was; }
    } else game.begin?.();
  }
  // Leave for the missions: the hangar goes, the missions' own page takes its place (the title stays down in between).
  function toMissions(id) {
    const m = game.missions;
    if (typeof m?.open !== 'function') return;
    shut(true);
    try {
      m.open(); m.direct = !!id;
      // (straight on to the briefing: by name if the missions part can be asked, else by pressing its row in the list)
      if (id && typeof m.brief === 'function') m.brief(id);
      else if (id) document.querySelector(id === 'daily' ? '#mission button[data-daily]' : `#mission button[data-mission="${id}"]`)?.click();
    } catch (e) { console.error('The missions would not open:', e); game.ui.start.hidden = false; }
  }

  // ---- asking before anything is spent. The tab gives way to one question: what it is, what it does, what it
  // costs and what will be left, with Cancel (also Circle and Escape) and Buy.
  //   q: { name, cost, text, buy(): did it go through, then(): the button to go back to }
  function ask(q) {
    asking = q;
    say(ui.askName, q.name); say(ui.askCost, `${num(q.cost)} credits`);
    say(ui.askText, `${q.text}\nYou have ${num(progress.credits)} credits. This leaves ${num(progress.credits - q.cost)}.`);
    layout();
    ui.yes.focus({ preventScroll: true });
  }
  function answer(yes) {
    const q = asking;
    if (!q) return;
    asking = null;
    layout();
    if (yes && q.buy()) game.sound?.play?.('buy');
    render();
    const to = q.then?.();
    (shown(to) ? to : ui.back).focus({ preventScroll: true });
  }

  // ---- where the jet sits on screen. The title screen's camera circles the jet and looks straight at it, which
  // would put the jet behind the panel. So while the hangar is up the camera is turned a little after the rig
  // has placed it (and brought a touch closer): the jet then shows in the space beside the panel, or above it on
  // a tall screen. It is the real camera that turns, so the sea, the sky and everything else stay in step.
  // The showroom: a pinch (the triggers, + and -, the wheel) brings the aircraft closer, a drag up or down looks
  // over or under it, and "Look closer" slides the panel away so the aircraft has the middle of the screen.
  // (aim: how far what the camera aims at is from the aircraft's middle, in metres, 0 at the middle; lift: how high
  // the rig itself has the camera, radians above level; low: the lowest tilt the showroom's floor allows, null with
  // no floor known)
  const view = { k: 0, cx: 0.5, cy: 0.5, closer: 0.1, zoom: 0, tilt: 0, look: 0, aim: 0, lift: 0, low: null, tele: 0, mid: null, near: 0.1, fill: 0.42, lens: 1, free: 0, high: 0, wide: 1 };      // k: 0 the rig's own view, 1 fully turned; look: 0 beside the panel, 1 mid-screen
  const OFF_NOSE = 0.4;                        // radians off the nose the look at the wheels stands
  const ZOOM = 0.5, TILT = [-0.2, 1.25];       // how much of the way in a full pinch goes; how far under and over (radians)
  const ABOVE = 0.45, HIGH = 1.45;             // metres the camera keeps above the showroom's floor; the steepest look down (radians above level)
  const turnE = new THREE.Euler(0, 0, 0, 'YXZ'), turnQ = new THREE.Quaternion(), arm3 = new THREE.Vector3(), right3 = new THREE.Vector3();
  const aim3 = new THREE.Vector3(), off3 = new THREE.Vector3();
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const turnWay = a => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));      // the short way round to an angle
  // The fixed looks, a tap away beside the free drag. orbit: where the camera stands about the aircraft (0 behind
  // the tail, pi ahead of the nose, negative on its left); elev: how high it looks from, radians above level;
  // zoom: how close when the aircraft cannot be measured (a fixed look may stand closer than a pinch goes).
  // What each aims at, and how far off it stands, comes from the aircraft's own anchors: see aimFor.
  const LOOKS = {
    nose: { orbit: Math.PI, elev: 0.06, zoom: 0.95 },
    cockpit: { orbit: -1.75, elev: 0.1, zoom: 1.15 },
    tail: { orbit: 0.5, elev: 0.14, zoom: 1.05 },
    above: { orbit: 0, elev: 1.4, zoom: 0.1 },
    wheels: { orbit: Math.PI - OFF_NOSE, elev: -0.04, zoom: 1.2 },      // low, just off the nose on the lit side, looking along the floor
  };
  // What a fixed look aims at on the aircraft on show, in the aircraft's own metres (x right, y up, z aft: the nose
  // is at -z), and what it should fill the picture with: `need.w` and `need.h` are the half-width and half-height in
  // metres to keep in the picture, `need.near` the nearest the camera may stand. From that aircraft's own anchors
  // (docs/AIRCRAFT.md), not a share of its length: Nose from ahead at the gun's height, Cockpit at the pilot's eye,
  // Tail at the middle of the jet pipes, Above over the middle of its length, Wheels half way up the main legs.
  // `need.orbit` and `need.elev` stand in for the table's when an aircraft's shape asks for another place to stand.
  // False when the drawing code holds no model to measure (then the pilot's eye and the table's zoom stand in).
  // `need.d`, with `need.w`: metres further back for the same width (what must be in the picture stands nearer the
  // camera than what it aims at, or further off); `need.w2`, `need.d2`: a second such width, when two things must fit.
  const want3 = new THREE.Vector3(), cur3 = new THREE.Vector3(), need = { w: 0, h: 0, near: 0, cap: Infinity, orbit: null, elev: null, d: 0, w2: 0, d2: 0 };
  function aimFor(name) {
    const jet = game.jet, m = jet?.model, A = m?.anchors, box = m?.size?.box, eye = jet?.eye ?? A?.eye;
    want3.set(0, 0, 0); need.orbit = null; need.elev = null; need.cap = Infinity; need.d = 0; need.w2 = 0; need.d2 = 0;
    if (!A || !box) {
      if (eye && name === 'cockpit') want3.set(0, eye.y ?? 0, eye.z ?? 0);
      else if (eye && name === 'tail') want3.set(0, 0, (eye.z ?? 0) * -1.7);
      else if (name === 'wheels') want3.set(0, -1.2, 0);
      return false;
    }
    const span = m.size.span || 12, len = m.size.length || 16, tall = m.size.height || 4;
    if (name === 'nose') {                     // head on: the whole span, from a little above the gun
      want3.set(0, A.gun?.y ?? 0, box.min.z * 0.35);
      need.w = span * 0.56; need.h = tall * 0.8; need.near = len * 0.5;
    } else if (name === 'cockpit') {
      if (eye) want3.set(0, eye.y ?? 0, eye.z ?? 0);
      need.w = 3.4; need.h = 1.6; need.near = 6.5;
      if (works.isOn('hood')) { need.w = 2.2; need.h = 1.45; need.near = 4.6; need.orbit = -2.2; need.elev = 0.5; }      // (open: from ahead and above, looking in)
    } else if (name === 'tail') {              // the middle of the pipes, however many and wherever they are
      const F = A.flames ?? [];
      let wide = 0;
      if (F.length) { for (const f of F) { want3.add(f); wide = Math.max(wide, Math.abs(f.x)); } want3.multiplyScalar(1 / F.length); want3.x = 0; }
      else want3.set(0, 0, box.max.z);
      need.w = wide + 2.6; need.h = 1.7; need.near = 6.5;
      // (pipes well ahead of the aircraft's end, between twin booms or under a long tail: from straight behind and
      // low, where they show between what stands aft of them, not from the quarter, where a boom hides them)
      const aft = box.max.z - want3.z;
      if (aft > 2.5 && aft > len * 0.18) { need.orbit = 0.12; need.elev = 0.12; need.near = aft + 4; }
      if (works.isOn('burner')) { need.orbit = 1.05; need.elev = 0.16; need.w = wide + 6; need.near = 11; want3.z += 2.5; }      // (clear of the flame, and all of it in the picture)
    } else if (name === 'above') {
      // (it looks down from a little behind, so the tail is nearer the camera than the nose: aim a little aft)
      want3.set(0, 0, (box.min.z + box.max.z) / 2 + len * 0.06);
      need.w = span * 0.54; need.h = len * 0.62; need.near = 8;
    } else if (name === 'wheels') {            // the main legs: every wheel but the foremost (the nose wheel)
      const G = A.gear ?? [];
      let n = 0, wide = 0, front = Infinity;
      for (const g of G) front = Math.min(front, g.z);
      for (const g of G) if (G.length < 3 || g.z > front + 0.5) { want3.add(g); wide = Math.max(wide, Math.abs(g.x)); n++; }
      if (n) { want3.multiplyScalar(1 / n); want3.x = 0; } else want3.set(0, box.min.y, 0);
      want3.y *= 0.6;
      if (n && n < G.length) {
        // (round 8: it aimed at the main legs from just ahead of the nose wheel, which then stood at the picture's
        // edge, or out of an upright one. Now it aims half way along the wheelbase, so the nose wheel is on one side
        // of the picture and the main legs on the other, and stands where all of them are in it: `half` is half the
        // wheelbase; seen from OFF_NOSE off the nose, the nose wheel is half * sin to one side and half * cos nearer
        // than the aim, the main wheel on the camera's side wide * cos + half * sin to the other and a little
        // further off. 0.7 m is a wheel and a little air. No nearer the nose wheel than 2.5 m.)
        const half = (want3.z - front) / 2, sn = Math.sin(OFF_NOSE), cs = Math.cos(OFF_NOSE);
        want3.z -= half;
        need.w = half * sn + 0.7; need.d = half * cs;
        need.w2 = wide * cs + half * sn + 0.7; need.d2 = wide * sn - half * cs;
        need.h = 1.5; need.near = half * cs + 2.5;
      } else { need.w = wide + 1.8; need.h = 1.5; need.near = 5; need.cap = 7.5; }      // (no nose wheel to stand by: as before)
    }
    return true;
  }
  let held = null;                             // the look whose aim is kept while the view is turned by hand
  let fix = null;                              // the fixed look being held or eased to (null: the free drag has the camera)
  let closer = false;                          // "Look closer" is on: the panel is away and the aircraft has the screen
  let lookBtns = [];
  // (a hand on the aircraft takes it back from a fixed look)
  // (what it was aimed at stays the middle of the picture: the free drag then goes round the cockpit, the pipes or the
  // wheels, until another look is taken or the view is backed right out)
  const free = () => { hand = true; if (!fix) return; if (closer) held = fix.name; fix = null; for (const b of lookBtns) mark(b, 'aria-pressed', 'false'); };
  // (a fixed look may stand closer than a pinch goes, or further back: a pinch from there starts where it was)
  // Past the nearest the camera may walk to the aircraft it is a long lens: `tele` 0 to 1 is five times as close again,
  // down to the small print, with nothing of the aircraft in the way.
  const nearer = d => {
    free();
    if (d < 0 && view.tele > 0) { const out = Math.min(view.tele, -d * 0.7); view.tele -= out; d += out / 0.7; if (d > -1e-6) return; }
    const top = Math.max(1, view.zoom), low = Math.min(0, view.zoom), z = view.zoom + d;
    view.zoom = clamp(z, low, top);
    if (z > top) view.tele = Math.min(1, view.tele + (z - top) * 0.7);
    if (z <= low && held) held = null;
  };
  // (parked on the showroom's floor: no lower than the floor lets the camera go, when the drawing code says where
  // it is (`jet.floorY`); with a showroom and no floor known, no lower than level, as before)
  const lowest = () => view.low ?? (typeof game.jet?.setStudio === 'function' ? -0.05 : TILT[0]);
  const tilted = d => { free(); view.tilt = clamp(view.tilt + d, lowest(), TILT[1]); };
  // Stand the camera at one of the fixed looks ('nose', 'cockpit', 'tail', 'above', 'wheels'); `snap` goes there at
  // once (for staged pictures and tests), otherwise it eases over about half a second.
  function lookFrom(name, snap = false) {
    if (name == null) { free(); held = null; return true; }      // (no name: let go of the look, the view stays where it is)
    const to = LOOKS[name];
    if (!to || !isOpen) return false;
    view.tele = 0; held = null;
    fix = { ...to, name, snap: !!snap };
    if (snap) { aimFor(name); game.rig.orbit = need.orbit ?? to.orbit; view.zoom = to.zoom; }
    for (const b of lookBtns) mark(b, 'aria-pressed', String(b.dataset.look === name));
    return true;
  }
  // ---- the aircraft worked by hand (round 13; src/hangar-works.js does the moving). "Parts" beside the looks brings
  // out a row of what this aircraft has to work: canopy, gear, weapon bay, flaps, brake, wings, stick, burner, weapons.
  // Each is on until pressed again (stick and burner end by themselves); the line over the row says what was done last.
  const works = makeWorks(game); game.painter = Painter;      // (whether it works beside the game is told under "Show frame rate": src/how-it-ran.js)
  setTimeout(() => works.fetchHall(), 7000);      // (once the title has settled: the hall is ready before he presses "Hangar")
  let parts = false, saidWork = null, seenWork = 0, seenModel = null;      // parts: the row is out
  let hand = false;                            // the view has been turned or pinched by hand since "Look closer"
  const canMove = () => typeof game.jet?.show === 'function';
  const workBtns = ui.works ? WORKS.map(w => {
    const b = document.createElement('button');
    b.dataset.work = w.id; b.textContent = w.name; b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => move(w.id));
    ui.works.insertBefore?.(b, ui.moved ?? null) ?? ui.works.append(b);
    return b;
  }) : [];
  function worked() {
    seenWork = works.changes;
    for (const b of workBtns) mark(b, 'aria-pressed', String(works.isOn(b.dataset.work)));
    if (ui.moved) { say(ui.moved, saidWork ?? ''); if (ui.moved.hidden !== !saidWork) ui.moved.hidden = !saidWork; }
  }
  // Work one of them (its id), or null to put everything back at rest. True while it is on.
  function move(id = null) {
    if (id === null || !isOpen || !canMove()) { works.rest(!isOpen); saidWork = null; worked(); return false; }
    const words = works.work(id);
    if (words === null) return false;
    saidWork = words; worked();
    // (what is worked is looked at, unless the player has a view of their own)
    const on = works.isOn(id), to = { hood: 'cockpit', burner: 'tail', bay: 'wheels' }[id];
    if (on && to && closer && !hand) lookFrom(to);
    return on;
  }
  // The looks and "Parts" are on the page while the aircraft has the screen ("Look closer"), and on a wide screen
  // beside the panel as well, one tap from the hangar (the page's CSS places them; a phone has no room there).
  // (round 8: the row beside the panel is SWITCHED OFF. It was never seen in a browser, and by the page's own
  // numbers the name of what is moved lands on the record line over "Look closer" there (#hg-jet-log: 52 px up,
  // 300 px wide; the name: 50 px up, from 142 px in). On every screen the row is one tap away under "Look closer",
  // as it was before round 7, and that is seen and checked. To bring it back: WIDE_ROW = true, move the name clear
  // of #hg-jet-log in the page's CSS, and picture it with `hangarlooktest wide`.)
  const WIDE_ROW = false;
  const wide = WIDE_ROW && typeof matchMedia === 'function' ? matchMedia('(min-width:1000px) and (orientation:landscape)') : null;
  function looksShown() {
    if (!ui.looks) return;
    const hide = !(closer || wide?.matches) || !!asking;
    if (ui.looks.hidden !== hide) ui.looks.hidden = hide;
    const can = canMove() ? works.list() : [];
    seenModel = game.jet?.model ?? null;
    if (ui.move) { if (ui.move.hidden !== !can.length) ui.move.hidden = !can.length; mark(ui.move, 'aria-pressed', String(parts)); }
    if (ui.works) { const away = hide || !parts || !can.length; if (ui.works.hidden !== away) ui.works.hidden = away; }
    for (const b of workBtns) { const no = !can.includes(b.dataset.work); if (b.hidden !== no) b.hidden = no; if (!no) say(b, wordsOf(workById(b.dataset.work), seenModel).name); }
  }
  // (on a phone on its side the sentence about an aircraft stands under its figures where the panel has room for it, and nowhere where it has none)
  function roomFor() { const d = ui.jetDetail; if (!d?.setAttribute || !isOpen || picking || innerHeight > 480 || innerHeight > innerWidth) return; d.setAttribute('data-room', '1'); if (d.scrollHeight > d.clientHeight) d.setAttribute('data-room', '0'); }
  let sized = '';                              // the screen's size when the panel was last measured
  const sizeNow = () => `${innerWidth}x${innerHeight}`;
  let stoodFor = null;                         // the aircraft the camera's distance was last worked out for
  const LENS = 1.22;
  let looked = 0;                              // (how often the page of choosing was asked for its columns before they stood there)
  function measure() {
    if (picking && game.menus?.honours?.up) { const wide = innerWidth > innerHeight; sized = sizeNow(); view.cx = wide ? 0.62 : 0.5; view.cy = wide ? 0.46 : 0.34; view.fill = wide ? 0.56 : 0.92; return; }      // (one just won, on its own page: words at the left and nothing at the right, src/menu-honours.js)
    if (picking) {      // (between the figures and the weapons, over the strip of aircraft, and as large as that leaves room for: `fill`, its share of the picture's width. LOOK, round 21)
      const wide = innerWidth > innerHeight, W = innerWidth || 1, up = document.querySelector?.('#pick')?.hidden !== true, box = q => (up ? document.querySelector?.(q)?.getBoundingClientRect?.() : null), l = box('#pick .nums'), a = box('#pk-side'), seen = l?.width > 0 && a?.width > 0, x0 = seen ? l.right : Math.min(280, W * 0.32), x1 = seen ? a.left : W - Math.min(220, W * 0.27);
      sized = sizeNow(); if (!seen && wide && looked++ < 6) setTimeout(() => { if (isOpen && picking) measure(); }, 150); view.cx = wide ? clamp((x0 + x1) / 2 / W, 0.45, 0.6) : 0.5; view.cy = wide ? 0.42 : 0.3; view.fill = wide ? clamp(0.88 * (x1 - x0) / W, 0.40, 0.56) : 0.92; return; }
    if (closer && ui.panel.hidden) return;      // (away: there is nothing to measure; when it comes back it is looked at again if the phone was turned meanwhile)
    const r = ui.panel.getBoundingClientRect(), W = innerWidth || 1, H = innerHeight || 1; sized = sizeNow(); roomFor();
    const card = ui.suit && !ui.suit.hidden ? ui.suit.getBoundingClientRect().top : 0;      // (the two aircraft for a mission: the one on show stands over them)
    if (r.width > W * 0.7) { let top = 64; if (H > W) for (const q of ['.hg-title', '#hg-jet-log']) top = Math.max(top, document.querySelector?.(q)?.getBoundingClientRect?.().bottom || 0); view.cx = 0.5; view.cy = (top + (card || r.top)) / 2 / H; view.fill = 0.96; view.free = H > W ? 0.94 * ((card || r.top) - top) / H : 0; }       // panel along the bottom (upright: between the words at the top and the panel)
    else {                                // panel down the right-hand side: between its name over it and the line of words at the foot, and as wide as the picture beside the panel (round 27: nothing lies over it here either)
      const at = q => { const b = document.querySelector?.(q)?.getBoundingClientRect?.(); return b?.height > 0 ? b : null; }, name = at('#hg-on'), foot = Math.min(card || H, (at('#hg-look')?.top ?? H - 60) - (H < 385 ? 10 : 4)), edge = name?.left ?? 16, isle = edge > 40 && globalThis.screen?.orientation?.angle !== 270;      // (`isle`: a phone with its camera in the glass at this end; a wing tip under it is a wing tip cut off)
      const x0 = isle ? 44 : 5, x1 = r.left + 26, top = (name?.bottom ?? 64) + 5; view.cx = (x0 + x1) / 2 / W; view.cy = (top + foot - 6) / 2 / H; view.fill = clamp(0.97 * (x1 - x0) / W, 0.3, 0.62); view.free = H < 520 && foot - top > 70 ? 0.95 * (foot - 6 - top) / H : 0;
    }
  }
  const slide = k => { view.k = k; };
  // How far to turn (radians) for half way between the aircraft's ends, as this camera sees them, to stand at `x` in the
  // picture (sideways, a metre out) where its middle in metres would have stood; 0 with no model to measure.
  function middle(cam, x) {
    const S = game.jet?.model?.size, box = S?.box;
    if (!box) return 0;
    turnQ.copy(cam.quaternion).invert();
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < 6; i++) {
      const wing = i === 2 || i === 3, tail = i > 3, s = i & 1 ? 1 : -1;
      arm3.set(wing ? s * S.span * 0.5 : tail ? s * S.span * 0.28 : 0, 0, i === 0 ? box.min.z : wing ? box.max.z * 0.35 : box.max.z);
      arm3.applyQuaternion(game.jet.group?.quaternion ?? game.flight.quat).add(game.flight.pos).sub(cam.position).applyQuaternion(turnQ);
      if (arm3.z > -1) return 0;                 // (among it, or past it: there is no middle to find)
      const a = Math.atan2(arm3.x, -arm3.z); if (a < lo) lo = a; if (a > hi) hi = a;
    }
    // (a picture stretches toward its edges: put right in three goes)
    const at = Math.atan(x); let turn = at - (lo + hi) / 2;
    for (let i = 0; i < 3; i++) turn += at - Math.atan((Math.tan(lo + turn) + Math.tan(hi + turn)) / 2);
    return at - turn;
  }
  on('camera', (cam, dt) => works.frame(dt || 0, cam));      // (the parts worked by hand: once the jet has placed itself, before the picture)
  // (main.js sends 'camera' every drawn frame, once the rig has placed the camera and before the picture is drawn)
  // Upright the aircraft has to stand clear of the words over it and the panel under it (round 26: nose on, seen from over it, the nose hung down behind the tabs). HIGHS: its nose, tail, tips, fins and the
  // floor under it, as shares of its length, span and height. How far off (metres) all of them lie within `tall` (a metre out), from the side c, s and so far over it; and how far to look down (radians) for half way
  // between the highest and the lowest of them, as this camera sees them, to stand `y` over the picture's middle (a metre out).
  const HIGHS = [[0, 0, -0.5], [0, 0, 0.5], [0.5, 0, 0.17], [-0.5, 0, 0.17], [0.2, 1, 0.42], [-0.2, 1, 0.42], [0, -1, -0.3], [0, -1, 0.15]], yOf = (S, q) => (q > 0 ? S.box?.max.y ?? 2.5 : q < 0 ? Math.min(S.box?.min.y ?? -1.5, -1.5) : 0);
  function tallFit(S, c, s, up, D, tall) {
    const cu = Math.cos(up), su = Math.sin(up);
    for (let k = 0; k < 4; k++) {
      let lo = Infinity, hi = -Infinity; for (const q of HIGHS) { const x = q[0] * S.span, y = yOf(S, q[1]), z = q[2] * S.length, f = x * s + z * c, d = Math.max(3, D - f * cu - y * su), v = (y * cu - f * su) / d; if (v < lo) lo = v; if (v > hi) hi = v; }
      D *= clamp((hi - lo) / tall, 0.7, 1.6);
    }
    return D;
  }
  function middleUp(cam, y) {
    const S = game.jet?.model?.size, at = Math.atan(y); if (!S?.box) return at;
    turnQ.copy(cam.quaternion).invert(); let lo = Infinity, hi = -Infinity;
    for (const q of HIGHS) { arm3.set(q[0] * S.span, yOf(S, q[1]), q[2] * S.length).applyQuaternion(game.jet.group?.quaternion ?? game.flight.quat).add(game.flight.pos).sub(cam.position).applyQuaternion(turnQ); if (arm3.z > -1) return at; const a = Math.atan2(arm3.y, -arm3.z); if (a < lo) lo = a; if (a > hi) hi = a; }
    let R = at - (lo + hi) / 2; for (let i = 0; i < 3; i++) R += at - Math.atan((Math.tan(lo + R) + Math.tan(hi + R)) / 2);
    return R;
  }

  on('camera', (cam, dt, rig) => {
    if (view.k <= 0 || rig?.mode !== 'orbit' || !cam) return;
    const k = view.k, th = Math.tan(cam.fov * Math.PI / 360);      // half the picture's height, a metre out
    // a fixed look is eased to: where the camera stands, how close, what it aims at (its height a little further down)
    const ease = Math.min(1, (dt || 0) * 5), e = fix?.snap ? 1 : ease;
    // where the aircraft sits in the picture (looking closer, it comes to the middle), and so how much of the
    // picture is free about it: half its width and half its height, a metre out
    const cx = view.cx + (0.5 - view.cx) * view.look, cy = view.cy + (0.5 - view.cy) * view.look;
    const hx = Math.max(0.05, Math.min(cx, 1 - cx) * 2 * th * cam.aspect), hy = Math.max(0.05, Math.min(cy, 1 - cy) * 2 * th);
    let off = 0;                               // how far off a measured look stands, in metres (0: not measured)
    let elev = 0;
    if (fix) {
      if (aimFor(fix.name)) off = Math.max(Math.min(need.w / hx + need.d, need.cap), need.w2 > 0 ? need.w2 / hx + need.d2 : 0, need.h / hy, need.near);
      const to = need.orbit ?? fix.orbit, d = turnWay(to - rig.orbit);
      rig.orbit = Math.abs(d) < 0.02 ? to : rig.orbit + d * e;      // (held there: the rig's own slow circling is taken back out)
      elev = need.elev ?? fix.elev;
    } else if (held) aimFor(held); else want3.set(0, 0, 0);
    // (what it aims at is eased to as well; back at the middle of the aircraft when the look is let go)
    if (!cur3.equals(want3)) { cur3.lerp(want3, fix ? e : ease); if (cur3.distanceToSquared(want3) < 1e-5) cur3.copy(want3); }
    view.aim = cur3.length();
    // (aiming at the cockpit, the pipes or the legs: the camera is carried along with what it aims at, so the
    // angle and the distance stay as they were)
    const at = aim3.copy(game.flight.pos);
    if (view.aim) {
      off3.copy(cur3).applyQuaternion(game.jet?.group?.quaternion ?? game.flight.quat).multiplyScalar(k);
      at.add(off3); cam.position.add(off3);
    }
    if (fix) {
      // how close: a measured look stands `off` metres from what it aims at, whatever the rig's own distance is
      if (view.near !== view.closer) { view.zoom = (view.near + (view.closer + ZOOM - view.near) * view.zoom - view.closer) / ZOOM; view.near = view.closer; }      // (the same place, said in the looks' own measure)
      let z = fix.zoom;
      if (off > 0) z = clamp((1 - off / (cam.position.distanceTo(at) || 1) - view.closer - 0.08 * view.look) / ZOOM, -0.15, 1.5);
      view.zoom += (z - view.zoom) * e;
    }
    // (round 16: as near as the picture has room for it, and never so far off that the camera would stand in the hall's own walls)
    let near = view.closer;
    if (!fix && game.jet?.studio && game.jet.model?.size) {
      const from = cam.position.distanceTo(at) || 1, S = game.jet.model.size;
      if (picking) {      // (choosing: tip to tip as it is seen from here, or fin to belly if that is more; never among its own nose)
        const c = Math.abs(Math.cos(rig.orbit)), s = Math.abs(Math.sin(rig.orbit)), tall = (S.box ? S.box.max.y - S.box.min.y : 5) * 0.5 + S.length * 0.09, t = th / LENS;
        near = 1 - Math.min(27, (view.back ?? 1) * Math.max(Math.max(S.span * 0.5 * c, S.length * 0.5 * s) / (view.fill * t * cam.aspect), tall / (0.72 * t), S.length * 0.5 + 5)) / from;
      } else {      // (the hangar's own page, LOOK, round 22: as large as its free room allows from this side, each end by its own distance, for what is nearer looks bigger. It took up a third of that room)
        const c = Math.cos(rig.orbit), s = Math.sin(rig.orbit), wide = view.fill * th / LENS * cam.aspect; let far = S.length * 0.5 + 8.5;
        for (let i = 0; i < 6; i++) { const x = i < 2 ? 0 : (i & 1 ? 1 : -1) * S.span * (i < 4 ? 0.5 : 0.28), z = S.length * (i === 0 ? -0.5 : i === 1 || i > 3 ? 0.5 : 0.17); far = Math.max(far, x * s + z * c + Math.abs(x * c - z * s) / wide); }
        if (view.free > 0) far = Math.max(far, tallFit(S, c, s, view.lift + view.tilt, far, view.free * 2 * th / LENS));
        view.wide = view.free > 0 ? clamp((27 - S.length * 0.2) / Math.max(1, far - S.length * 0.2), 0.48, 1) : 1;      // (the hall's walls stand at 27 m: what more it needs the lens gives, or a long aircraft ran off both edges)
        near = view.free > 0 ? 1 - Math.min(27, far) / from : Math.max(near, 1 - Math.min(27, far) / from);      // (upright it may have to stand further off than the rig has it)
      }
    }
    const other = stoodFor !== (stoodFor = game.jet?.model ?? null);      // (another aircraft: at once as far off as it needs, or the nose of a big one was among the lens for a third of a second)
    if (!fix) view.near = other || Math.abs(near - view.near) < 1e-4 || k < 1 || !dt ? near : view.near + (near - view.near) * ease;
    cam.position.lerp(at, (view.near + Math.max(view.closer + ZOOM - view.near, 0.12) * view.zoom + 0.08 * view.look) * k);      // (never the wrong way: a small aircraft is nearer than that already on the page of choosing)
    // how high the rig itself has the camera, and how low the showroom's floor lets it go: `jet.floorY` is the
    // floor's height against the aircraft's own middle (the drawing code's; with none known the old limit stands)
    arm3.copy(cam.position).sub(at);
    const far = arm3.length() || 1, lift = Math.asin(clamp(arm3.y / far, -1, 1)), fy = game.jet?.studio ? game.jet.floorY : null;
    view.lift = lift;
    // (read with care, it is another part's number: a height in the world is taken as one, and a floor that is
    // not a little way under the aircraft, 0.2 to 15 m, is not believed: the old limit then stands)
    let under = typeof fy === 'number' && Number.isFinite(fy) ? (fy < 0 && fy > -15 ? fy : fy - game.flight.pos.y) : NaN;
    if (!(under < -0.2 && under > -15)) under = NaN;
    view.low = under === under ? Math.asin(clamp((game.flight.pos.y + under + ABOVE - at.y) / far, -1, 1)) - lift : null;
    if (fix) { view.tilt += (clamp(elev - lift, lowest(), TILT[1]) - view.tilt) * e; fix.snap = false; }
    // looking over or under it: the camera swings about the aircraft on its own level axis, so the aircraft stays put
    let tilt = view.tilt * k;
    if (view.low !== null && tilt < view.low) tilt = view.low;      // never under the floor, however close and however low
    if (tilt > HIGH - lift) tilt = HIGH - lift;                      // nor over the top
    if (tilt) {
      right3.set(1, 0, 0).applyQuaternion(cam.quaternion);
      turnQ.setFromAxisAngle(right3, -tilt);
      cam.position.copy(arm3.applyQuaternion(turnQ).add(at));
      cam.quaternion.premultiply(turnQ);
    }
    // (turned by hand about one part of it: the camera stays outside the body and the fins, however close it was)
    const box = held && game.jet?.model?.size?.box;
    if (box) {
      right3.copy(cam.position).sub(at); off3.copy(right3).applyQuaternion(turnQ.copy(game.jet.group?.quaternion ?? game.flight.quat).invert());
      const way = (d, from, lo, hi) => (d > 1e-4 ? (hi - from) / d : d < -1e-4 ? (lo - from) / d : Infinity);
      const clear = Math.min(way(off3.x, cur3.x, -2.3, 2.3), way(off3.y, cur3.y, box.min.y, box.max.y + 0.3), way(off3.z, cur3.z, box.min.z - 0.5, box.max.z + 0.5));
      if (clear > 0.92 && clear < 9) cam.position.copy(at).addScaledVector(right3, clear / 0.92);
    }
    // (round 8, the dark band along the bottom of an upright look at the wheels: the rig draws nothing nearer than
    // 1 m (`cam.near`, flight.js, set every frame), and 0.45 m over the floor the floor under the bottom of a tall
    // picture is nearer than that, so it was cut away and the reflection under it showed through on black. While
    // the camera is low over the showroom's floor it draws from half its height above it; the rig puts 1 m back
    // by itself on the next frame, and outside the hangar this is never reached.)
    if (under === under) {
      const near = clamp((cam.position.y - game.flight.pos.y - under) * 0.5, 0.15, 1);
      if (near < cam.near - 1e-3) { cam.near = near; cam.updateProjectionMatrix(); }
    }
    // the long lens (the rig sets its own angle again on the next frame)
    let half = th;
    if (view.tele > 0) { half = th / (1 + 3.2 * view.tele * view.tele + 0.8 * view.tele); cam.fov = Math.atan(half) * 360 / Math.PI; cam.updateProjectionMatrix(); }
    const lens = picking ? LENS : !fix && !held && !closer ? LENS * view.wide : 1; view.lens = Math.abs(lens - view.lens) < 1e-3 || k < 1 || !dt || fix?.snap ? lens : view.lens + (lens - view.lens) * ease;
    if (!(view.tele > 0) && view.lens !== 1) { half = th / (1 + (view.lens - 1) * k); cam.fov = Math.atan(half) * 360 / Math.PI; cam.updateProjectionMatrix(); }      // (a longer lens from further off: from fifteen metres the nose was too big for the rest)
    // Its middle on the screen is not its middle in metres: what is nearer looks bigger, and from the quarter a tail ran off
    // the edge of a small phone with room to spare at the nose. So the view is centred between its ends as they are seen
    // (nose, tail, tips and tailplane). Not in a fixed look, which has an aim of its own, and less and less as one goes closer.
    const mid = fix || held ? 0 : middle(cam, (cx - 0.5) * 2 * half * cam.aspect) * clamp(1 - 2.5 * view.zoom, 0, 1);
    view.mid = view.mid === null ? mid : view.mid + (mid - view.mid) * ease;
    // turn right to move the jet left on screen, look down to move it up
    const plain = Math.atan((0.5 - cy) * 2 * half), high = view.free > 0 && !fix && !held && !picking ? (middleUp(cam, (0.5 - cy) * 2 * half) - plain) * clamp(1 - 2.5 * view.zoom, 0, 1) * (1 - view.look) : 0; view.high = Math.abs(high - view.high) < 1e-4 || other || !dt ? high : view.high + (high - view.high) * ease;
    turnE.set(-(plain + view.high) * k, -(Math.atan((0.5 - cx) * 2 * half * cam.aspect) + view.mid) * k, 0);
    cam.quaternion.multiply(turnQ.setFromEuler(turnE));
  });

  // "Look closer": the panel and the words slide away (the page's CSS, on #hangar[data-closer]) and the aircraft
  // comes to the middle; the same button, Circle or Escape brings them back. While it is away the panel is taken
  // out of the page once it has slid, so the controller's ring cannot wander onto a button nobody can see.
  let closerTimer = 0, lastIn = null;          // lastIn: the panel's button that last had the focus
  ui.panel.addEventListener('focusin', e => { lastIn = e.target; });
  function lookCloser(want = !closer) {
    want = !!want && isOpen && !asking && sheet !== 'book';
    if (want === closer) return;
    closer = want;
    clearTimeout(closerTimer);
    if (closer) closerTimer = setTimeout(() => { if (closer) ui.panel.hidden = true; }, 300);
    else {
      ui.panel.hidden = false; void ui.panel.offsetWidth;      // (back in the page before it slides back)
      (shown(lastIn) ? lastIn : ui.back).focus({ preventScroll: true });      // the ring goes back where it was in the panel
      if (sized !== sizeNow()) setTimeout(() => { if (isOpen && !closer) measure(); }, 320);
    }
    mark(el, 'data-closer', closer ? '1' : '0');
    if (ui.look) {
      say(ui.look, closer ? 'Back to the hangar' : 'Look closer');
      mark(ui.look, 'aria-pressed', String(closer));
      // (while the panel is away this button is the way back: Circle and Escape press it)
      if (closer) ui.look.setAttribute('data-back', ''); else ui.look.removeAttribute?.('data-back');
      if (closer) ui.look.focus({ preventScroll: true });
    }
    hand = false;
    if (!closer) { move(null); parts = false; held = null; view.tele = 0; }      // (the moving parts go back to rest with the panel)
    looksShown();
  }
  const studio = on => { try { game.jet?.setStudio?.(on); } catch (e) { console.error('The showroom lights would not switch:', e); } };
  // (in the showroom the camera circles the aircraft as it is drawn there, level: not in the frame of the flight last flown)
  const level = on => { if (game.rig) game.rig.orbitFrame = on && game.jet?.group?.quaternion ? game.jet.group.quaternion : null; };

  function open(opts = {}) {
    if (typeof opts === 'string') opts = { tab: opts };      // (open('jets') is as good as open({ tab: 'jets' }))
    if (isOpen) return;
    if (game.started) game.end();              // a key or controller press that also started a flight: come back
    isOpen = true; asking = null; suit = opts.mission?.name ? opts.mission : null; then = opts.then ?? null;
    // (`pick`: the hall and the aircraft in it, for the page where one is chosen before a sortie, src/menus.js: none of our own panel)
    picking = !!opts.pick; if (picking) el.dataset.pick = '1';
    look = progress.selected.paint; lookWp = progress.selected.weapon; lookJet = progress.selected.jet;
    // (straight after a test flight it opens on the aircraft that was tried, ready to be bought)
    const back = tried && !opts.tab && hasJets && !progress.owns('jet', tried) ? tried : null;
    tried = null;
    // (or on what he has won and not yet looked at)
    const fresh = !back && !opts.jet && !opts.tab && !suit && hasJets ? progress.fresh[0] ?? null : null;
    const want = back ?? fresh ?? (opts.jet && airframeById(opts.jet) ? opts.jet : null);
    if (want) { lookJet = want; putUp(want); }
    if (want && progress.fresh.includes(want)) darken(want); else lightsUp();
    if (game.rig) game.rig.orbit = 2.8;      // (ahead of the nose and off to its lit side, the fins against the evening in the gate, as on the page of choosing: it used to open from wherever the title's camera had stood. LOOK, round 22)
    if (noteEl) { noteEl.hidden = true; noteText = ''; }
    el.hidden = false;
    game.ui.start.hidden = true;
    view.zoom = 0; view.tilt = -0.07; sway = 0; view.aim = 0; cur3.set(0, 0, 0); free(); rest = 0; page = null; sheet = null; rec.reset(); shoulder = true; view.tele = 0; view.mid = null; held = null; parts = false;
    if (picking && game.rig) { game.rig.orbit = 2.95; view.tilt = -0.09; looked = 0; }      // (choosing before a sortie: ahead of the nose and a little over the wing, which lies in the lamps' light, the fins against the evening in the gate behind it)
    level(true);
    studio(true);                              // parked under the lights (the drawing code's; nothing happens until it has them)
    game.sound?.setScene?.('hangar');
    showTab(opts.tab ?? (back || fresh ? 'jets' : 'paint'));
    render();
    measure();
    looksShown();
    if (opts.snap) slide(1);
    const first = tab === 'jets' ? jetTiles.find(b => b.dataset.jet === lookJet) : tab === 'paint' ? swatches.find(b => b.dataset.paint === look) : tab === 'upgrades' ? upTiles.find(b => b.dataset.up === lookUp)
      : tab === 'loadout' ? wpTiles.find(b => b.dataset.wp === lookWp) : null;
    if (!picking) (first ?? ui.back).focus({ preventScroll: true });      // (the page of choosing has its own to give it to)
  }
  let picking = false, sway = 0, then = null;            // (`then`: where Back leads, when it is not the title)
  // `quiet` is for when flying starts: the title screen is not coming back
  function shut(quiet = false) {
    if (!isOpen) { if (quiet) slide(0); return; }
    shop.close();
    lookCloser(false);
    progress.seen(lookJet); lightsUp();
    isOpen = false; suit = null; move(null);                // (everything back at rest at once)
    drag.id = null; pinch.id = null; spin = 0; push = 0; asking = null; rest = 0; coming = null; page = null; sheet = null; free();
    el.hidden = true;
    studio(false);
    level(false);
    look = progress.selected.paint; lookJet = progress.flying.id;
    wearJet(lookJet);                          // a jet looked at but not bought goes back in its bay (unless it is being tried),
    wear(look);                                // and a scheme tried on but not bought comes off again
    picking = false; delete el.dataset.pick;
    if (quiet) { slide(0); then = null; return; }
    if (then) { const f = then; then = null; f(); return; }
    game.ui.start.hidden = false;
    game.sound?.setScene?.('title');
    openBtn.focus({ preventScroll: true });
  }

  openBtn.hidden = false;
  openBtn.addEventListener('click', () => open());
  // Enter on the button opens the hangar; without this the same key press would also start a flight (controls.js)
  openBtn.addEventListener('keydown', e => { if (e.code === 'Enter') e.stopPropagation(); });
  ui.back.addEventListener('click', () => shut());
  ui.each?.addEventListener('click', () => showPage());
  ui.pageBack?.addEventListener('click', () => closePage());
  ui.off?.addEventListener('click', () => showSheet('go'));
  ui.goBack?.addEventListener('click', () => closeSheet());
  ui.goFree?.addEventListener('click', () => { game.begin?.(); if (!game.started) closeSheet(); });      // (the hangar goes by itself as the flight begins)
  ui.goNext?.addEventListener('click', () => { if (next) toMissions(next.id); });
  ui.goList?.addEventListener('click', () => toMissions(null));
  ui.goProve?.addEventListener('click', () => prove(airframeById(progress.selected.jet)));
  ui.log?.addEventListener('click', () => showSheet('book'));
  ui.bookBack?.addEventListener('click', () => closeSheet());
  for (const b of ui.tabs) b.addEventListener('click', () => { showTab(b.dataset.hgTab); render(); });
  ui.buy.addEventListener('click', () => {
    const p = paintById(look);
    if (!p || progress.owns('paint', p.id) || p.price > progress.credits) { render(); return; }
    ask({
      name: p.name, cost: p.price, text: p.about, then: () => swatches.find(b => b.dataset.paint === p.id),      // (the Buy button will have gone)
      buy: () => {
        if (progress.buy('paint', p.id) !== 'ok') return false;
        tell(`${p.name} is yours`, 'good');
        game.sound?.say?.('newPaint', { every: 30 });
        return true;
      },
    });
  });
  ui.upBuy.addEventListener('click', () => {
    const u = upgradeById(lookUp), lv = progress.upgrades[u?.id] ?? 0, cost = upgradePrice(lv + 1);
    if (!u || cost === null || cost > progress.credits) { render(); return; }
    ask({
      name: `${u.name} level ${lv + 1}`, cost, text: `${words(u.id, lv + 1)}.\nNow: ${words(u.id, lv)}.`,
      then: () => (shown(ui.upBuy) ? ui.upBuy : upTiles.find(b => b.dataset.up === u.id)),
      buy: () => {
        if (progress.buy('upgrade', u.id) !== 'ok') return false;
        tell(`${u.name} is now level ${lv + 1}`, 'good');
        if (VOICE.upgrade) game.sound?.say?.('upgrade', { every: 30 });
        return true;
      },
    });
  });
  ui.wpBuy.addEventListener('click', () => {
    const w = weaponById(lookWp), cost = w ? priceOf(w) : 0;
    if (!w || progress.owns('weapon', w.id) || cost > progress.credits) { render(); return; }
    ask({
      name: w.name ?? w.id, cost, text: `${w.about ?? ''}\n${w.carried ?? '?'} rounds carried. It takes the place of the one you carry now.`,
      then: () => wpTiles.find(b => b.dataset.wp === w.id),
      buy: () => {
        if (progress.buy('weapon', w.id, cost) !== 'ok') return false;
        carry(w.id);
        tell(`${w.name ?? w.id} is yours`, 'good');
        if (VOICE.newWeapon) game.sound?.say?.('newWeapon', { every: 30 });
        return true;
      },
    });
  });
  if (hasJets) {
    ui.jetBuy.addEventListener('click', () => {
      const a = airframeById(lookJet);
      if (a?.prize && !progress.owns('jet', a.id)) { goAndWin(a); return; }
      if (!a || progress.owns('jet', a.id) || a.price > progress.credits) { render(); return; }
      ask({
        name: a.name, cost: a.price, text: `${a.kind}. ${a.about}\nIt becomes the aircraft you fly. Your upgrades and paint go with you.`,
        then: () => jetTiles.find(b => b.dataset.jet === a.id),
        buy: () => {
          if (progress.buy('jet', a.id) !== 'ok') return false;
          tell(`${a.name} is yours`, 'good');
          if (VOICE.newJet) game.sound?.say?.('newJet', { every: 30 });      // (a line asked for, used once it is recorded)
          return true;
        },
      });
    });
    ui.jetTry.addEventListener('click', () => {
      const a = airframeById(lookJet);
      if (!a || progress.owns('jet', a.id)) { render(); return; }
      game.sound?.click?.();
      tryFlight(a);
    });
    ui.jetProve?.addEventListener('click', () => prove(airframeById(lookJet)));
    ui.jetFly.addEventListener('click', () => {
      if (progress.select('jet', lookJet)) tell(`You fly the ${airframeById(lookJet).name} now`, 'good');
      render();
      // (chosen: with a controller the ring goes on to "Take off", with a finger the row stays marked)
      (game.nav?.show && suit ? ui.back : game.nav?.show && shown(ui.off) ? ui.off : jetTiles.find(b => b.dataset.jet === lookJet))?.focus({ preventScroll: true });
    });
  }
  ui.look?.addEventListener('click', () => lookCloser());
  lookBtns = [...(ui.looks?.querySelectorAll?.('[data-look]') ?? [])];
  for (const b of lookBtns) b.addEventListener('click', () => lookFrom(b.dataset.look));
  const partsOut = () => { parts = !parts; if (parts) works.ready(); looksShown(); };
  ui.move?.addEventListener('click', partsOut);
  ui.yes.addEventListener('click', () => answer(true));
  ui.no.addEventListener('click', () => answer(false));
  el.addEventListener('click', e => { if (e.target.closest('button')) game.sound?.click?.(); });
  on('progress:change', () => { if (isOpen) render(); });
  addEventListener('resize', () => { if (isOpen) { measure(); looksShown(); if (view.k >= 1) slide(1); } });

  // ---- turning the jet round: a finger dragged across the picture, the right stick, or Q and E
  // (one finger turns it and looks over or under it; a second finger makes it a pinch, which brings it closer)
  const drag = { id: null, x: 0, y: 0 }, pinch = { id: null, x: 0, y: 0, d: 0 };
  let spin = 0, push = 0, shoulder = true;      // (shoulder: L1 or R1 was down last frame)
  // the next tab along, or the one before: the shoulder buttons
  function step(by) {
    const on = ui.tabs.filter(b => !b.hidden), i = on.findIndex(b => b.dataset.hgTab === tab), to = on[(i + by + on.length) % on.length];
    if (!to || picking || asking || page || sheet || closer || game.hangar?.shop?.isOpen) return;      // (shop: the paint shop, which has the panel to itself)
    showTab(to.dataset.hgTab); render(); to.focus({ preventScroll: true });
    game.sound?.ui?.('ui-move');
  }
  const arrows = new Set();                    // the arrow keys held down (a ring that is still being moved is not resting)
  const apart = () => Math.hypot(pinch.x - drag.x, pinch.y - drag.y);
  el.addEventListener('pointerdown', e => {
    if (e.target.closest('.sheet') || e.target.closest('#hg-look') || e.target.closest('#hg-looks') || e.target.closest('#hg-suit')) return;
    if (drag.id === null) { drag.id = e.pointerId; drag.x = e.clientX; drag.y = e.clientY; }
    else if (pinch.id === null && e.pointerId !== drag.id) { pinch.id = e.pointerId; pinch.x = e.clientX; pinch.y = e.clientY; pinch.d = apart(); }
    else return;
    try { el.setPointerCapture(e.pointerId); } catch (err) { /* the pointer has already gone */ }
  });
  el.addEventListener('pointermove', e => {
    if (e.pointerId !== drag.id && e.pointerId !== pinch.id) return;
    if (pinch.id !== null) {                   // two fingers: only the distance between them counts
      const p = e.pointerId === drag.id ? drag : pinch;
      p.x = e.clientX; p.y = e.clientY;
      const d = apart();
      nearer((d - pinch.d) / 260); pinch.d = d;
      return;
    }
    free();
    const fine = 1 - 0.75 * view.tele;         // (slower through the long lens)
    game.rig.orbit -= (e.clientX - drag.x) * 0.011 * fine;
    tilted((e.clientY - drag.y) * 0.006 * fine);
    drag.x = e.clientX; drag.y = e.clientY;
  });
  const drop = e => {
    if (e.pointerId === pinch.id) pinch.id = null;
    else if (e.pointerId === drag.id) {        // (the first finger lifted: the other one carries on as the drag)
      if (pinch.id !== null) { drag.id = pinch.id; drag.x = pinch.x; drag.y = pinch.y; pinch.id = null; } else drag.id = null;
    }
  };
  el.addEventListener('wheel', e => { if (!e.target.closest?.('.sheet')) nearer(-e.deltaY / 600); }, { passive: true });
  el.addEventListener('pointerup', drop); el.addEventListener('pointercancel', drop);
  addEventListener('keydown', e => {
    if (!isOpen) return;
    // (Escape is the menu navigation's: it presses the button marked as the way back. Without it, do that here.)
    if (e.code === 'Escape' && !game.nav) { e.preventDefault(); if (asking) answer(false); else if (page) closePage(); else if (sheet) closeSheet(); else if (closer) lookCloser(false); else if (shop.isOpen) shop.close(); else shut(); }
    else if (/^Digit[1-5]$/.test(e.code) && !asking) lookFrom(Object.keys(LOOKS)[+e.code.slice(5) - 1]);      // (1 to 5: the fixed looks)
    else if (e.code === 'KeyM' && !asking && closer) partsOut();      // (M: the row of things to work)
    else if (/^Arrow/.test(e.code)) arrows.add(e.code);
    else if (e.code === 'KeyQ') spin = -1;
    else if (e.code === 'KeyE') spin = 1;
    else if (e.code === 'Equal' || e.code === 'NumpadAdd') push = 1;             // (+ and -: keys the flying does not use)
    else if (e.code === 'Minus' || e.code === 'NumpadSubtract') push = -1;
  });
  addEventListener('keyup', e => { if (e.code === 'KeyQ' || e.code === 'KeyE') spin = 0; if (/^(Equal|Minus|NumpadAdd|NumpadSubtract)$/.test(e.code)) push = 0; arrows.delete(e.code); });
  addEventListener('blur', () => arrows.clear());

  on('frame', dt => {
    if (!isOpen && view.k <= 0) return;
    // ease the picture across as the hangar opens and closes
    const want = isOpen ? 1 : 0;
    if (view.k !== want) {
      let k = view.k + (want - view.k) * Math.min(1, dt * 7);
      if (Math.abs(want - k) < 0.004) k = want;
      slide(k);
    }
    // (looking closer, the aircraft eases to the middle of the screen; back, to its place beside the panel)
    const lk = closer && isOpen ? 1 : 0;
    if (view.look !== lk) { view.look += (lk - view.look) * Math.min(1, dt * 7); if (Math.abs(lk - view.look) < 0.004) view.look = lk; }
    if (!isOpen) return;
    if (reveal) lightsUp(dt); else if (alone > 0) { if (pinch.id === null && drag.id === null) view.zoom *= Math.exp(-1.3 * dt); if ((alone -= dt) <= 0) bare(false); }
    let turn = spin, zoom = push, pad = false, moving = arrows.size > 0;
    try {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      for (const gp of pads) if (gp && gp.connected) {
        const x = gp.axes[2] ?? 0, y = gp.axes[3] ?? 0;
        if (Math.abs(x) > 0.15) turn += x;
        if (Math.abs(y) > 0.2) tilted(y * dt * 1.2 * (1 - 0.75 * view.tele));                               // the right stick up and down looks over and under
        const l1 = !!gp.buttons[4]?.pressed, r1 = !!gp.buttons[5]?.pressed;
        if ((l1 || r1) && !shoulder) step(r1 ? 1 : -1);
        shoulder = l1 || r1;
        zoom += (gp.buttons[7]?.value ?? 0) - (gp.buttons[6]?.value ?? 0);          // the right trigger closer, the left back
        // (the D-pad or the left stick still held: the ring is on its way down the list, not resting on a row)
        if (gp.buttons[12]?.pressed || gp.buttons[13]?.pressed || gp.buttons[14]?.pressed || gp.buttons[15]?.pressed || Math.hypot(gp.axes[0] ?? 0, gp.axes[1] ?? 0) > 0.5) moving = true;
        pad = true; break;
      }
    } catch (err) { /* blocked inside some embedded viewers */ }
    if ((game.jet?.model ?? null) !== seenModel) { if (works.changes && saidWork) move(null); looksShown(); }      // (another aircraft on show: nothing of it is held out)
    if (works.changes !== seenWork) { for (const id of ['stick', 'burner']) if (!works.isOn(id) && saidWork === workById(id).on) saidWork = null; worked(); }      // (one that ends by itself has ended)
    // the aircraft the ring has come to rest on goes on show (see showJet)
    if (rest > 0 && (!moving || (lull += dt) > STUCK) && (rest -= dt) <= 0) { rest = 0; bring(lookJet); }
    else if (rest > 0 && rest < REST - 0.12 && !moving) early(lookJet, true);      // (it is staying: begin while it rests)
    if (coming && early(coming, true)) { const id = coming; coming = null; if (id === lookJet) putUp(id); }
    // with nothing to do and the paint dry, the rows above and below are built in their own time
    quiet = rest > 0 || coming || moving || game.jet?.job ? 0 : quiet + dt;
    if (quiet > 0.8 && hasJets && tab === 'jets') { const i = order.indexOf(lookJet); for (const n of [order[i + 1], order[i - 1]]) if (i >= 0 && n) early(n, false); }
    if (zoom) nearer(zoom * dt * 1.1);
    if (turn) free();
    // say how the jet is turned with what is in the player's hands (the ring is out when a controller or the keyboard is in use)
    // (short enough to stay clear of the panel on a small phone)
    if (ui.hint) say(ui.hint, !game.nav?.show ? 'Drag to turn, pinch to zoom' : pad ? 'Right stick turns, triggers zoom' : 'Q and E turn, + and \u2212 zoom');
    const rig = game.rig;
    if (turn) rig.orbit += turn * dt * 2.2 * (1 - 0.75 * view.tele);
    if (turn || drag.id !== null || held || view.tele > 0) rig.orbit -= dt * 0.16;          // while it is being turned by hand it does not drift on by itself
    else if (picking || !closer) rig.orbit += dt * (0.05 * Math.cos((sway += dt) * 0.15) - 0.16);      // (it swings slowly to and fro, a third of a radian either way, about where he left it, and never turns its back on the gate by itself; looking closer it goes all the way round)
  });

  clearAway = () => shut(true);
  installVisit({ up: () => isOpen, veil: $('visit-dark'), place: $('fl-place') });            // (what stands behind the title, another each time he comes)
  const title = installTitle({ progress, toMission: toMissions });      // (the title's one big button: what comes next)
  title?.render(); on('progress:change', () => title?.render());
  game.hangar = {
    open, close: quiet => shut(quiet === true), showJet: id => showJet(id, true), carry, weapons, bars: allBars, get isOpen() { return isOpen; }, get turned() { return view.k; }, lookCloser, get closer() { return closer; }, get view() { return view; },
    lookFrom, get looks() { return Object.keys(LOOKS); }, get fixed() { return fix?.name ?? null; },      // the showroom's fixed looks
    move, works, get moves() { return works.list(); }, get moved() { return saidWork; },      // the aircraft worked by hand
    get waiting() { return rest > 0 || coming ? lookJet : null; },      // the aircraft named but not yet on show (the ring has not rested, or it is still being built)
    shop, showPage, get page() { return page; },                    // a page for each aircraft (the Record tab)
    get suit() { return suit; }, title, showSheet, get sheet() { return sheet; }, record: rec,         // "Take off" ('go') and the logbook ('book'); the medals (hangar-record.js)
  };
  career.days();
  career.soon(1.5);                          // (a pilot whose record is from before there were grades is told once the title has settled)
  if (!progress.promote()) emit('progress:change', progress.record);
}
