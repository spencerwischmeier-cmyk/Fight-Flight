// The hangar's Jets tab worked in plain Node: the real hangar code (src/hangar.js), the real saved record, the
// real flying and the real fight, behind a stand-in page whose buttons can be pressed. It walks the list of nine,
// tries an aircraft before buying it (a free flight in it; the title screen hands it back; credits kept), buys
// it, chooses between aircraft by touch and by controller, and reads the nameplate and the cards.
// usage: node tools/hangartrytest.node.mjs      (no browser: the pictures and the layout are hangartest.chrome.mjs's)
import * as THREE from 'three';
import { Flight } from '../src/flight.js';
import { Combat } from '../src/combat.js';
import { AIRFRAMES, SHOP, airframeById, handling, carries, bars, trade } from '../src/airframes.js';
import { PAY } from '../src/progress.js';
import { GRADES } from '../src/progress-career.js';
// (round 11: the prize for the last mission. The table's own if it has one; if not, a stand-in, so what the hangar does with one is tried either way)
if (!AIRFRAMES.some(a => a.prize)) { const px = { ...airframeById('dl9'), id: 'px99', name: 'PX-99 Test', short: 'Test', price: Infinity, prize: 'clear-nightwharf' }; AIRFRAMES.push(px); SHOP.push(px); }
const PRIZE = AIRFRAMES.find(a => a.prize);

// a stand-in page: every element remembers what is done to it, and its listeners can be fired
const made = [];
function el() {
  const e = {
    hidden: false, disabled: false, textContent: '', dataset: {}, attrs: {}, on: {}, kids: [], scrollTop: 0,
    style: { v: {}, setProperty(k, v) { this.v[k] = v; }, getPropertyValue(k) { return this.v[k] ?? ''; } }, classList: { toggle() {}, add() {}, remove() {} },
    set innerHTML(html) { this.kids = (html.match(/<(\w+)>/g) ?? []).filter((t, i) => i % 1 === 0 && !/^<(i)>$/.test(t)).slice(0, 2).map(() => el()); },
    get firstChild() { return this.kids[0] ?? (this.kids[0] = el()); }, get lastChild() { return this.kids.length > 1 ? this.kids.at(-1) : (this.kids[1] = el()); },
    get offsetWidth() { return 0; },
    addEventListener(name, fn) { (this.on[name] ??= []).push(fn); },
    fire(name, ev = {}) { for (const fn of this.on[name] ?? []) fn({ preventDefault() {}, stopPropagation() {}, target: this, code: '', ...ev }); },
    click() { if (!this.disabled && !this.hidden) this.fire('click'); }, focus() { document.activeElement = this; this.fire('focus'); },
    append(...k) { this.kids.push(...k); }, appendChild(k) { this.kids.push(k); return k; }, scrollIntoView() {},
    setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return this.attrs[k] ?? null; }, hasAttribute(k) { return k in this.attrs; }, removeAttribute(k) { delete this.attrs[k]; },
    getClientRects() { return this.hidden ? [] : [{}]; }, getBoundingClientRect() { return { left: 500, top: 10, right: 830, bottom: 380, width: 330, height: 370 }; },
    closest() { return null; }, querySelector() { return el(); }, querySelectorAll() { return []; }, setPointerCapture() {},
  };
  made.push(e);
  return e;
}
const els = new Map();
const $ = id => els.get(id) ?? (els.set(id, el()), els.get(id));
globalThis.document = { hidden: false, activeElement: null, getElementById: $, querySelector: () => el(), createElement: () => el(), addEventListener() {} };
const win = {};                                   // the window's listeners are kept, so a key can be pressed (round 6)
globalThis.addEventListener = (name, fn) => { (win[name] ??= []).push(fn); };
const key = (name, code) => { for (const fn of win[name] ?? []) fn({ code, preventDefault() {}, stopPropagation() {} }); };
globalThis.MutationObserver = class { constructor(fn) { MutationObserver.all.push(fn); } observe() {} };
MutationObserver.all = [];
globalThis.innerWidth = 844; globalThis.innerHeight = 390;
globalThis.setTimeout = () => 0; globalThis.clearTimeout = () => {};          // (notices and fades: nothing here waits for them)
for (const id of ['hg-buy', 'hg-up-buy', 'hg-wp-buy', 'hg-jet-buy', 'hg-jet-fly', 'hg-jet-try', 'hg-ask', 'sortie', 'so-medals', 'so-jet', 'flown', 'takeoff', 'hangar', 'hg-note']) $(id).hidden = true;

const { game, on, emit } = await import('../src/game.js');
const { install } = await import('../src/hangar.js');
let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };

const flight = new Flight({ pitch: 0 });
const world = { noise: null, cloudAt: () => 0, cloudBetween: () => 0, reset: false };
const combat = new Combat({ jet: { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() }, world, flight });
combat.onEvent = (name, a, b, c) => emit(name, a, b, c);
combat.setEnabled(false);
const kept = new Map(), notices = [];
const start = $('start');                         // the title screen: showing it or hiding it tells whoever watches, as on the page
let startHidden = true;
Object.defineProperty(start, 'hidden', { get: () => startHidden, set(v) { if (startHidden === !!v) return; startHidden = !!v; for (const fn of MutationObserver.all) fn(); } });
const title = up => { start.hidden = !up; };
Object.assign(game, {
  flight, combat, world, rig: { orbit: 0, mode: 'orbit' }, camera: new THREE.PerspectiveCamera(), ui: { start, toast: el() }, params: new URLSearchParams(''), started: false, time: 0,
  store: { get: (k, d) => kept.get(k) ?? d, set: (k, v) => kept.set(k, v) },
  jet: { airframe: 'sf26', paintId: 'grey', built: [], studio: [], setStudio(on) { this.studio.push(on); }, setPaint(s) { this.paintId = s.id; }, setAirframe(id, scheme) { this.airframe = id; this.built.push(id); if (scheme) this.paintId = scheme.id; } },
  toast(text) { notices.push(text); }, sound: { say() { return true; }, play() {}, setScene() {}, beep() {}, click() {} },
  begin(opts = {}) { if (game.started) return; game.started = true; title(false); combat.reset(); emit('begin', opts); },
  end() { if (!game.started) return; game.started = false; combat.reset(); title(true); emit('end'); },
});
on('begin', () => combat.setUpgrades(game.progress?.upgrades ?? null));      // (the arsenal part, which installs before the hangar)
install();
title(true);
const p = game.progress, H = game.hangar;
const rows = made.filter(e => e.dataset.jet), row = id => rows.find(e => e.dataset.jet === id);
const tap = e => { e.fire('pointerdown'); e.focus(); e.click(); };                  // a finger: down, the button takes the focus, then the click
const press = e => { if (document.activeElement !== e) e.focus(); e.click(); };     // the controller's Cross or the Enter key on the ringed button
const text = id => $(id).textContent, up = id => !$(id).hidden;
const fly = secs => { game.time += secs; };

// ---- the list
{
  check('the title screen names the aircraft being flown', up('flown') && text('fl-name') === 'SF-26 Ashwing' && text('fl-kind') === 'All-rounder', `${text('fl-name')} / ${text('fl-kind')}`);
  H.open({ tab: 'jets' });
  check('the hangar opens on the Jets tab, and the nameplate goes with the title screen', H.isOpen && up('hg-jets') && !up('flown') && document.activeElement === row('sf26'));
  check('the line about the aircraft is ready under the title too, for a short screen', up('hg-jet-cap') && text('hg-jet-cap') === AIRFRAMES[0].about);
  check('nine rows or more, the free one first and then cheapest first', rows.length === AIRFRAMES.length && rows.length >= 9 && rows.map(e => e.dataset.jet).join() === SHOP.map(a => a.id).join() && rows[0].dataset.jet === 'sf26' && rows[1].dataset.jet === 'cj3', rows.map(e => e.dataset.jet).join());
  check('each row says its name and its price, or that it is the one flown', rows.every(e => e.firstChild.textContent === airframeById(e.dataset.jet).short) && row('sf26').lastChild.textContent === 'Flying' && row('cj3').lastChild.textContent === '2,500' && row('bw52').lastChild.textContent === '12,000',
    rows.map(e => `${e.firstChild.textContent} ${e.lastChild.textContent}`).join(' | '));
}
// ---- moving down the list puts each on show, with what it is in plain words
{
  let ok = true; const seen = [];
  for (const a of SHOP) {
    row(a.id).focus();                           // the D-pad moves the ring down the list
    emit('frame', 0.4);                          // ...and rests on the row (round 6: the shape waits for that; the words do not)
    const good = game.jet.airframe === a.id && text('hg-jet-name') === a.name && text('hg-jet-kind') === a.kind && text('hg-jet-about') === a.about
      && text('hg-jet-handling') === handling(a).join(', ') && text('hg-jet-carries') === carries(a).join(', ') && row(a.id).attrs['aria-pressed'] === 'true';
    if (!good) { ok = false; seen.push(a.id); }
  }
  check('moving down the list shows each aircraft: its shape, name, kind, words, handling and load', ok && p.selected.jet === 'sf26', seen.join());
  check('looking spends and chooses nothing', p.credits === 0 && p.owned.jets.join() === 'sf26' && p.trial === null);
  row('vg31').focus();
  check('one not yet owned offers "Try it" beside a Buy that says what is missing', up('hg-jet-try') && up('hg-jet-buy') && $('hg-jet-buy').disabled && text('hg-jet-buy') === 'Need 10,000 more' && !up('hg-jet-fly'), `${text('hg-jet-buy')}`);
  row('sf26').focus();
  check('the one being flown offers nothing to press', !up('hg-jet-try') && !up('hg-jet-buy') && !up('hg-jet-fly'));
}
// ---- a test flight
{
  const built = game.jet.built.length;
  tap(row('vg31'));
  check('a tap on a row puts it on show and chooses nothing', game.jet.airframe === 'vg31' && p.selected.jet === 'sf26' && !game.started);
  $('hg-jet-try').click();
  const a = airframeById('vg31');
  check('"Try it" starts a free flight in it', game.started && !H.isOpen && p.trial === 'vg31' && p.airframe.id === 'vg31' && game.jet.airframe === 'vg31' && p.selected.jet === 'sf26' && !p.owns('jet', 'vg31'));
  // (the load: the fight is told it; and where the hangar still fits it itself, its mark on combat.up says so, the missiles are on board)
  check('...with its own flying numbers and its own load', flight.tune.top === a.fly.top && flight.tune.turn === a.fly.turn && p.airframe.missiles === a.missiles && p.airframe.special === a.special && (combat.up.airframe !== 'vg31' || combat.player.ammo === a.missiles), `${JSON.stringify(flight.tune)} ammo ${combat.player.ammo}, fitted by ${combat.up.airframe}`);
  check('a card at take-off says it is a test flight and in what', up('takeoff') && text('to-head') === 'Test flight' && text('to-name') === a.name && text('to-kind') === a.kind);
  check('the aircraft was built once for the flight, not over and over', game.jet.built.length - built <= 2, `${game.jet.built.length - built} builds`);
  fly(40); emit('kill', 0, 'missile', { kind: 'fighter' }); emit('kill', 0, 'gun', { kind: 'drone' });
  const earned = PAY.kind.fighter + PAY.kind.drone + PAY.gunExtra + PAY.firstFlight;      // (a first flight in an aircraft pays a little, a test flight too)
  check('kills on a test flight pay as always', p.credits === earned, `${p.credits}`);
  check('the save says nothing of owning or choosing it; the aircraft\'s own record has the flight', (s => !s.owned.jets.includes('vg31') && s.selected.jet === 'sf26' && s.jets.vg31.kills === 2 && s.jets.vg31.sorties === 1)(JSON.parse(kept.get('pilot'))));
  game.end();
  check('back on the title screen the aircraft has gone back', !game.started && p.trial === null && p.airframe.id === 'sf26' && game.jet.airframe === 'sf26' && flight.tune.top === 1 && flight.tune.turn === 1 && text('fl-name') === 'SF-26 Ashwing');
  check('...the credits are kept', p.credits === earned && JSON.parse(kept.get('pilot')).credits === earned);
  check('...and the card says it was a test flight and what the aircraft costs', up('sortie') && text('so-head') === 'Test flight over' && up('so-jet') && /VG-31 Longreach: 9,610 credits more/.test(text('so-jet')) && !up('takeoff'), `${text('so-head')} / ${text('so-jet')}`);
  check('the nameplate keeps out from under the card, and comes back when the card is tapped away', !up('flown') && ($('sortie').click(), !up('sortie') && up('flown')));
  H.open();
  check('the hangar then opens on that aircraft, ready to be bought', up('hg-jets') && game.jet.airframe === 'vg31' && text('hg-jet-name') === a.name && document.activeElement === row('vg31'));
  // buying it: asked first
  p.earn(a.price, 'test');
  check('with the credits the Buy button says the price', !$('hg-jet-buy').disabled && text('hg-jet-buy') === 'Buy for 10,000');
  $('hg-jet-buy').click();
  check('Buy asks first: what it is, the price, what is left', up('hg-ask') && !up('hg-jets') && text('hg-ask-name') === a.name && text('hg-ask-cost') === '10,000 credits' && /Swing-wing interceptor\./.test(text('hg-ask-text')) && new RegExp(`This leaves ${earned}\\.`).test(text('hg-ask-text')) && !p.owns('jet', 'vg31'), text('hg-ask-text'));
  $('hg-no').click();
  check('Cancel spends nothing', !up('hg-ask') && up('hg-jets') && !p.owns('jet', 'vg31') && p.credits === earned + a.price);
  $('hg-jet-buy').click(); $('hg-yes').click();
  check('Buy, then yes: it is owned, flown, paid for, and the row says so', p.owns('jet', 'vg31') && p.selected.jet === 'vg31' && p.credits === earned && row('vg31').lastChild.textContent === 'Flying' && row('sf26').lastChild.textContent === 'Owned' && !up('hg-jet-try') && !up('hg-jet-buy'));
  H.close();
  check('the title screen names the new aircraft', up('flown') && text('fl-name') === a.name && text('fl-kind') === a.kind);
  game.begin();
  check('a sortie in an aircraft of your own says "You fly"', text('to-head') === 'You fly' && text('to-name') === a.name && p.trial === null);
  fly(30); game.end();
  check('...and its card is an ordinary one', text('so-head') === 'Sortie over' && !up('so-jet'));
}
// ---- choosing between aircraft that are owned: by touch a second tap, by controller Cross
{
  H.open({ tab: 'jets' });
  tap(row('sf26'));
  check('touch: the first tap on an owned aircraft only shows it', game.jet.airframe === 'sf26' && p.selected.jet === 'vg31' && up('hg-jet-fly'));
  tap(row('sf26'));
  check('touch: a second tap flies it', p.selected.jet === 'sf26' && row('sf26').lastChild.textContent === 'Flying' && !up('hg-jet-fly'));
  row('vg31').focus(); emit('frame', 0.4);
  check('controller: the D-pad onto a row shows it without choosing it', game.jet.airframe === 'vg31' && p.selected.jet === 'sf26');
  press(row('vg31'));
  check('controller: Cross on the row flies it', p.selected.jet === 'vg31' && flight.tune.top === airframeById('vg31').fly.top);
  row('bw52').focus(); press(row('bw52'));
  check('controller: Cross on one not owned goes to "Try it" and spends nothing', document.activeElement === $('hg-jet-try') && p.selected.jet === 'vg31' && !p.owns('jet', 'bw52') && !game.started);
  press($('hg-jet-try'));
  check('controller: Cross again starts the test flight', game.started && p.trial === 'bw52' && flight.tune.turn === airframeById('bw52').fly.turn);
  game.end();
  H.open({ tab: 'jets' }); row('sf26').focus(); $('hg-jet-fly').click();
  check('"Fly this one" still chooses the aircraft on show', p.selected.jet === 'sf26');
  H.close();
  check("open('jets') opens the Jets tab as well as open({ tab: 'jets' }) does", (H.open('jets'), up('hg-jets') && H.isOpen) && (H.close(), !H.isOpen));
  check('closing the hangar leaves the chosen aircraft on screen, not the last one looked at', (H.open({ tab: 'jets' }), row('aj8').focus(), H.close(), game.jet.airframe) === 'sf26');
}
// ---- a test flight never leaks into a mission or a save
{
  p.tryOut('aj8');
  game.begin({ mode: 'last-light' });
  check('a mission is flown in an aircraft of the pilot\'s own, never one on trial', p.trial === null && p.airframe.id === 'sf26' && flight.tune.top === 1 && game.jet.airframe === 'sf26');
  game.end();
  H.open({ tab: 'jets' }); tap(row('aj8')); $('hg-jet-try').click();
  const mid = JSON.parse(kept.get('pilot'));
  check('the save made during a test flight holds the chosen aircraft', game.started && mid.selected.jet === 'sf26' && !mid.owned.jets.includes('aj8'));
  game.end();
  check('every aircraft in the table can be tried or chosen from the list', SHOP.every(a => { H.open({ tab: 'jets' }); row(a.id).focus(); press(row(a.id)); if (!p.owns('jet', a.id)) press($('hg-jet-try')); const ok = p.airframe.id === a.id && flight.tune.top === a.fly.top; game.end(); H.close(); return ok; }));
}
// ---- round 5: the showroom, this one against the one you fly, a record for each aircraft, the proving flight
{
  check('a first flight in an aircraft was said on the notice line as it was paid', notices.some(t => /^First flight in the Longreach: \+200 credits$/.test(t)), notices.filter(t => /First flight/.test(t)).join(' | '));
  if (H.isOpen) H.close();
  if (game.started) game.end();
  const mine = p.flying, lit = game.jet.studio.length;
  H.open({ tab: 'jets', snap: true });
  check('opening the hangar asks for the showroom lights, once', game.jet.studio.length === lit + 1 && game.jet.studio.at(-1) === true);
  const firsts = made.filter(e => e.mine);                      // (the bars; each carries its second bar as `mine`)
  check('six bars (the load has one too), each with a second bar for the aircraft flown', firsts.length === 6 && firsts.every(b => b.mine));
  row(mine.id).focus();
  check('on the aircraft you fly there is no second bar and no trade line', firsts.every(b => b.mine.hidden === true) && !up('hg-jet-trade') && text('hg-jet-trade') === '');
  const other = SHOP.find(a => a.id !== mine.id && a.id !== 'sf26');
  row(other.id).focus();
  check('on another, each bar shows yours as a second bar', firsts.slice(0, 5).every((b, i) => b.mine.hidden === false && b.mine.style.v['--m'] === `${bars(mine)[i][1]}%` && b.style.v['--v'] === `${bars(other)[i][1]}%`), firsts.map(b => `${b.style.v['--v']}/${b.mine.style.v['--m']}`).join(' '));
  check('...and one line says the trade in plain words', up('hg-jet-trade') && text('hg-jet-trade') === `${trade(other, mine)} than your ${mine.short}.` && text('hg-jet-trade').length < 80, text('hg-jet-trade'));
  H.close(); H.open({ tab: 'paint', snap: true });
  check('the trade line and the record line belong to the Jets tab alone', !up('hg-jet-trade') && !up('hg-jet-log') && !up('hg-jet-cap'));
  H.close(); H.open({ tab: 'jets', snap: true });
  // each aircraft's record
  const never = SHOP.find(a => !p.flownIn(a.id).sorties && !p.flownIn(a.id).time);
  if (never) { row(never.id).focus(); check('an aircraft never flown says so, and what a first flight pays', up('hg-jet-log') && /^Nothing on record yet\. Its first sortie pays 200 credits\.$/.test(text('hg-jet-flown')), text('hg-jet-flown')); }
  row(mine.id).focus();
  const f = p.flownIn(mine.id);
  check('an aircraft that has flown says its sorties, kills and time', f.sorties > 0 && new RegExp(`^${f.sorties} sort(ie|ies) · ${f.kills} kills? · \\d+:\\d\\d`).test(text('hg-jet-flown')), text('hg-jet-flown'));
  game.missions = { campaign: { missions: 7, aircraft: [{ id: mine.id, name: mine.name, cleared: 3, all: false }] }, proving: { best: { [mine.id]: { dash: 31.25, slalom: 40 } } }, proved: [], prove() { this.proved.push(p.airframe.id); game.begin({ mode: 'proving' }); return true; } };
  emit('progress:change', p.record);
  check('...and its campaign and its best proving flight, when the missions part has them', / · 3 of 7 missions · proving 31\.3 s$/.test(text('hg-jet-flown')) || / · 3 of 7 missions · proving 31\.2 s$/.test(text('hg-jet-flown')), text('hg-jet-flown'));
  // looking closer
  const cam = game.camera, at = flight.pos, V = new THREE.Vector3();
  cam.fov = 50; cam.aspect = 844 / 390; cam.updateProjectionMatrix();
  const shot = () => { cam.position.copy(at).add(V.set(6, 2, 34)); cam.lookAt(at); cam.updateMatrixWorld(); emit('camera', cam, 0.016, game.rig); cam.updateMatrixWorld(); const q = V.copy(at).project(cam); return { d: cam.position.distanceTo(at), x: q.x * 0.5 + 0.5, y: 0.5 - q.y * 0.5 }; };
  const base = shot();
  check('with the panel up the aircraft sits beside it, not behind it', Math.abs(base.x - H.view.cx) < 0.01 && base.x < 0.45 && Math.abs(base.y - 0.5) < 0.01, JSON.stringify(base));
  const look = $('hg-look');
  look.click();
  check('"Look closer" puts the panel away and offers the way back', H.closer === true && $('hangar').attrs['data-closer'] === '1' && look.textContent === 'Back to the hangar' && look.hasAttribute('data-back') && document.activeElement === look);
  for (let i = 0; i < 90; i++) emit('frame', 1 / 60);
  const mid = shot();
  check('...and the aircraft comes to the middle of the screen, a little nearer', Math.abs(mid.x - 0.5) < 0.01 && Math.abs(mid.y - 0.5) < 0.01 && mid.d < base.d - 1, JSON.stringify(mid));
  check('the list, the bars and the buttons still answer while it is away', (row(other.id).focus(), text('hg-jet-name') === other.name) && H.closer);
  look.click();
  for (let i = 0; i < 90; i++) emit('frame', 1 / 60);
  const back = shot();
  check('the same button brings the panel back, and the aircraft to its place', H.closer === false && $('hangar').attrs['data-closer'] === '0' && look.textContent === 'Look closer' && !look.hasAttribute('data-back') && Math.abs(back.x - base.x) < 0.01 && Math.abs(back.d - base.d) < 0.01);
  // a pinch, the wheel, a drag up and down
  const hg = $('hangar'), free = { closest: () => null }, ptr = (name, id, x, y) => hg.fire(name, { pointerId: id, clientX: x, clientY: y, target: free });
  ptr('pointerdown', 1, 200, 200); ptr('pointerdown', 2, 260, 200);
  ptr('pointermove', 2, 390, 200);
  const pinched = H.view.zoom, orbitWas = game.rig.orbit;
  ptr('pointerup', 2, 390, 200); ptr('pointerup', 1, 200, 200);
  check('two fingers moved apart bring the aircraft closer, without turning it', pinched > 0.3 && pinched <= 1 && game.rig.orbit === orbitWas, `${pinched}`);
  const near = shot();
  check('...the camera goes in, and the aircraft keeps its place on screen', near.d < base.d * 0.85 && Math.abs(near.x - base.x) < 0.01 && Math.abs(near.y - base.y) < 0.01, JSON.stringify(near));
  hg.fire('wheel', { deltaY: -6000, target: free });
  const full = H.view.zoom;
  hg.fire('wheel', { deltaY: 60000, target: free });
  check('the wheel does the same, and neither goes past its stops', full === 1 && H.view.zoom === 0 && shot().d > 5);
  ptr('pointerdown', 3, 200, 100); ptr('pointermove', 3, 260, 180);
  const tilt = H.view.tilt, turned = game.rig.orbit !== orbitWas;
  const over = shot();
  ptr('pointermove', 3, 260, 5000);
  const most = H.view.tilt;
  ptr('pointermove', 3, 260, -9000);
  const least = H.view.tilt;
  ptr('pointerup', 3, 260, -9000);
  check('one finger turns it, and up or down looks over or under it', turned && tilt > 0.3 && most <= 1.25 && most > tilt && least < 0 && least >= -0.2, `${tilt} ${most} ${least}`);
  check('...looking over it the camera rises, the same distance off, and the aircraft keeps its place', Math.abs(over.d - base.d) < 0.01 && Math.abs(over.x - base.x) < 0.01 && Math.abs(over.y - base.y) < 0.01 && cam.position.y > at.y + 8, JSON.stringify(over));
  ptr('pointerdown', 4, 700, 100, 0); hg.fire('pointerdown', { pointerId: 5, clientX: 700, clientY: 100, target: { closest: q => (q === '.sheet' ? {} : null) } });
  check('a finger on the panel is the panel\'s: it starts no pinch', (ptr('pointermove', 5, 900, 100), H.view.zoom === 0));
  ptr('pointerup', 4, 700, 100);
  // the proving flight
  row(mine.id).focus();
  check('an aircraft of your own offers a proving flight; one not owned does not', up('hg-jet-prove') && (row(never?.id ?? other.id).focus(), p.owns('jet', never?.id ?? other.id) || !up('hg-jet-prove')));
  const owned = SHOP.find(a => p.owns('jet', a.id) && a.id !== p.selected.jet);
  if (owned) {
    row(owned.id).focus(); $('hg-jet-prove').click();
    check('a proving flight is flown in the aircraft on show, which becomes the one flown', game.started && p.selected.jet === owned.id && game.missions.proved.at(-1) === owned.id && !H.isOpen);
    check('...and the lights go off as the flight starts', game.jet.studio.at(-1) === false);
    game.end();
  }
  H.open({ tab: 'jets' }); $('hg-look').click(); H.close();
  check('closing the hangar while looking closer puts everything back', H.closer === false && !H.isOpen && $('hangar').attrs['data-closer'] === '0' && game.jet.studio.at(-1) === false && H.view.zoom === 0);
  delete game.missions; H.open({ tab: 'jets' }); row(p.selected.jet).focus();
  check('with no missions part there is no proving flight to offer', !up('hg-jet-prove'));
  H.close();
}
// ---- round 6: a shape goes on show only when the ring has rested on its row
{
  if (H.isOpen) H.close();
  if (game.started) game.end();
  // a controller: the D-pad is buttons 12 to 15 (up, down, left, right), as the game's menus read it
  const pad = { connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
  Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => [pad] }, configurable: true, writable: true });
  const frames = secs => { for (let t = 0; t < secs - 1e-9; t += 1 / 60) emit('frame', 1 / 60); };
  const HOLD = 0.42, REPEAT = 0.13;              // src/padnav.js: a direction held repeats after 0.42 s, then every 0.13 s
  const ids = SHOP.map(a => a.id), built = () => game.jet.built.length;
  H.open({ tab: 'jets', snap: true });
  row(ids[0]).focus(); frames(0.5);
  check('the ring at rest on the top row has that aircraft on show', game.jet.airframe === ids[0] && H.waiting === null);
  // the D-pad held down the whole list, as the menus move the ring
  let n = built(), names = true;
  pad.buttons[13].pressed = true;
  ids.slice(1).forEach((id, i) => { row(id).focus(); names = names && text('hg-jet-name') === airframeById(id).name; frames(i ? REPEAT : HOLD); });
  check('rows passed with the D-pad held build nothing, all the way down', built() === n && game.jet.airframe === ids[0], `${built() - n} built`);
  check('...while the words about each row changed at once', names && H.waiting === ids.at(-1));
  pad.buttons[13].pressed = false;
  frames(0.3);
  check('let go, the ring must rest a third of a second: at 0.3 s nothing yet', built() === n && H.waiting === ids.at(-1));
  frames(0.05);
  check('...and then the aircraft it rests on is put on show, once', built() === n + 1 && game.jet.airframe === ids.at(-1) && H.waiting === null);
  pad.buttons[12].pressed = true;
  [...ids].reverse().slice(1).forEach((id, i) => { row(id).focus(); frames(i ? REPEAT : HOLD); });
  pad.buttons[12].pressed = false;
  frames(0.5);
  const walk = built() - n;
  check('a walk down the list and back up with the D-pad held builds two aircraft (it was sixteen)', walk === 2 && game.jet.airframe === ids[0], `${walk} built for ${2 * (ids.length - 1)} rows passed`);
  // the D-pad still held with the ring at the end of the list (or a controller that always says "down"): not for ever
  n = built();
  pad.buttons[13].pressed = true;
  ids.slice(1).forEach((id, i) => { row(id).focus(); frames(i ? REPEAT : HOLD); });
  frames(1.0);
  const early = built() - n;
  frames(0.7);
  check('held on at the end of the list, the last row is shown after a second and a half, not never', early === 0 && built() === n + 1 && game.jet.airframe === ids.at(-1), `${early} early, ${built() - n} in all`);
  pad.buttons[13].pressed = false;
  row(ids[0]).focus(); frames(0.5);
  // quick separate presses, five a second, nothing held
  n = built();
  ids.slice(1).forEach(id => { row(id).focus(); frames(0.2); });
  check('quick separate presses down the list build nothing on the way', built() === n, `${built() - n} built`);
  frames(0.4);
  check('...and one when the ring stops', built() === n + 1 && game.jet.airframe === ids.at(-1));
  // down and straight back to where it started: nothing at all
  n = built();
  row(ids.at(-2)).focus(); frames(0.2); row(ids.at(-1)).focus(); frames(0.5);
  check('off a row and straight back builds nothing', built() === n && H.waiting === null);
  // a tap or Cross is a choice, not a passing
  n = built();
  tap(row(ids[2]));
  check('a tap on a row shows it at once', built() === n + 1 && game.jet.airframe === ids[2] && H.waiting === null);
  // closing with one waiting
  row(ids[5]).focus(); n = built();
  H.close(); frames(0.6);
  check('closing the hangar with a row waiting shows only the aircraft flown', game.jet.airframe === p.flying.id && built() - n <= 1 && H.waiting === null);
  pad.connected = false;
}
// ---- round 6: the showroom's fixed looks, and a floor the camera stays above
{
  const cam = game.camera, at = flight.pos, V = new THREE.Vector3(), W = new THREE.Vector3();
  cam.fov = 50; cam.aspect = 844 / 390; cam.updateProjectionMatrix();
  game.jet.eye = new THREE.Vector3(0, 0.9, -4.2);
  // (the stand-in rig does not place the camera: each frame it is put behind the tail, 34 m off and 2 m up, as the rig's own view)
  const place = (dt = 1 / 60) => { cam.position.copy(at).add(V.set(0, 2, 34)); cam.lookAt(at); cam.updateMatrixWorld(); emit('camera', cam, dt, game.rig); cam.updateMatrixWorld(); };
  const seen = off => { const q = W.copy(off).applyQuaternion(flight.quat).add(at).project(cam); return { x: q.x * 0.5 + 0.5, y: 0.5 - q.y * 0.5 }; };
  const high = off => { W.copy(off).applyQuaternion(flight.quat).add(at); const d = cam.position.distanceTo(W); return { d, elev: Math.asin((cam.position.y - W.y) / d) }; };
  H.open({ tab: 'jets', snap: true });
  check('five fixed looks: nose, cockpit, tail, above, wheels', H.looks.join() === 'nose,cockpit,tail,above,wheels' && H.fixed === null);
  H.lookFrom('nose', true); place();
  let v = high(V.set(0, 0, 0));
  check('nose on: the camera stands ahead of the nose, nearly level', H.fixed === 'nose' && Math.abs(game.rig.orbit - Math.PI) < 1e-9 && Math.abs(v.elev - 0.06) < 0.01 && v.d < 34 * 0.7, JSON.stringify(v));
  H.lookFrom('above', true); place();
  v = high(V.set(0, 0, 0));
  check('from above: it looks down from high over the aircraft', game.rig.orbit === 0 && v.elev > 1.25 && v.elev <= 1.45 + 1e-6, JSON.stringify(v));
  H.lookFrom('cockpit', true); place();
  const eye = new THREE.Vector3(0, 0.9, -4.2);
  v = high(eye); let s = seen(eye);
  check('the cockpit from the side: close, and aimed at the pilot, who is where the aircraft was on screen', Math.abs(game.rig.orbit + 1.75) < 1e-9 && v.d < 12 && Math.abs(s.x - H.view.cx) < 0.01 && Math.abs(s.y - H.view.cy) < 0.01, JSON.stringify({ v, s }));
  H.lookFrom('tail'); for (let i = 0; i < 90; i++) place();
  const aft = new THREE.Vector3(0, 0, 4.2 * 1.7);
  v = high(aft); s = seen(aft);
  check('the tail and jet pipes: eased to, behind and a little to one side, aimed aft', H.fixed === 'tail' && Math.abs(game.rig.orbit - 0.5) < 1e-9 && Math.abs(H.view.zoom - 1.05) < 0.01 && Math.abs(v.elev - 0.14) < 0.01 && Math.abs(s.x - H.view.cx) < 0.01, JSON.stringify({ v, s, orbit: game.rig.orbit }));
  // the free drag takes the camera back, from where the look left it
  const hg = $('hangar'), free = { closest: () => null }, ptr = (name, id, x, y) => hg.fire(name, { pointerId: id, clientX: x, clientY: y, target: free });
  const zoomWas = H.view.zoom, tiltWas = H.view.tilt;
  ptr('pointerdown', 11, 200, 200); ptr('pointermove', 11, 210, 200);
  check('a finger on the aircraft takes it back from the fixed look, with no jump', H.fixed === null && H.view.zoom === zoomWas && H.view.tilt === tiltWas && Math.abs(game.rig.orbit - (0.5 - 0.11)) < 1e-9);
  ptr('pointerup', 11, 210, 200);
  for (let i = 0; i < 90; i++) place();
  check('...and the aim comes back to the middle of the aircraft', H.view.aim === 0 && Math.abs(seen(V.set(0, 0, 0)).x - H.view.cx) < 0.01);
  H.lookFrom('cockpit', true); place();
  ptr('pointerdown', 12, 200, 200); ptr('pointerdown', 13, 260, 200); ptr('pointermove', 13, 250, 200);
  check('a pinch out from a close look backs away from where it was', H.view.zoom < 1.15 && H.view.zoom > 1.05, `${H.view.zoom}`);
  ptr('pointerup', 13, 250, 200); ptr('pointerup', 12, 200, 200);
  // the floor: the stand-in jet has a showroom (`studio`); give it a floor 2.8 m under the aircraft's middle
  place(); ptr('pointerdown', 14, 200, 200); ptr('pointermove', 14, 200, -9000); ptr('pointerup', 14, 200, -9000);
  check('with no floor known the look stops just under level, as before', H.view.low === null && H.view.tilt === -0.05, `${H.view.tilt}`);
  game.jet.floorY = -2.8;
  let lowest = Infinity;
  for (const name of [null, ...H.looks]) for (const zoom of [0, 0.5, 1]) {
    if (name) H.lookFrom(name, true); else { H.close(); H.open({ tab: 'jets', snap: true }); }
    place(); if (!name) H.view.zoom = zoom;
    ptr('pointerdown', 15, 200, 200); for (let i = 0; i < 6; i++) { ptr('pointermove', 15, 200, -9000 * (i + 1)); place(); } ptr('pointerup', 15, 200, -9000 * 6);
    lowest = Math.min(lowest, cam.position.y - (at.y - 2.8));
  }
  check('with a floor the camera can be brought low, and never to the floor or under it', lowest >= 0.45 - 1e-6 && lowest < 0.6, `lowest ${lowest.toFixed(3)} m above the floor`);
  check('...lower than the old limit let it go', H.view.tilt < -0.05, `${H.view.tilt}`);
  // (the floor's height is another part's number: one given as a height in the world is read as that, and one that makes no sense is not believed)
  H.close(); H.open({ tab: 'jets', snap: true });
  const lowAt = fy => { game.jet.floorY = fy; place(); return H.view.low; };
  const rel = lowAt(-2.8), world = lowAt(at.y - 2.8), silly = [lowAt(at.y + 40), lowAt(0.5 + at.y), lowAt(-400 + at.y), lowAt(NaN), lowAt('low')];
  check('a floor given as a height in the world reads the same; one above the aircraft or far below it is not believed', typeof rel === 'number' && rel < 0 && Math.abs(world - rel) < 1e-9 && silly.every(v => v === null), JSON.stringify({ rel, world, silly, y: at.y }));
  delete game.jet.floorY; delete game.jet.eye;
  H.close();
  check('closing the hangar lets go of the fixed look', H.fixed === null && H.view.aim === 0);
}
// ---- round 7: the looks aimed from each aircraft's own anchors, a look at the wheels, moving parts, the era
{
  const cam = game.camera, at = flight.pos, V = new THREE.Vector3(), W = new THREE.Vector3(), v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  cam.fov = 50; cam.aspect = 844 / 390; cam.updateProjectionMatrix();
  // (this stand-in rig stands the camera where the real one does: 34 m off at `rig.orbit`, 0 behind the tail, positive on the right)
  // (and, as the real one does every frame, it draws nothing nearer than 1 m until a part says otherwise)
  const place = (dt = 1 / 60) => { const o = game.rig.orbit; cam.position.copy(at).add(V.set(Math.sin(o) * 34, 2, Math.cos(o) * 34)); cam.lookAt(at); cam.near = 1; cam.fov = 50; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); emit('camera', cam, dt, game.rig); cam.updateMatrixWorld(); };
  const seen = off => { const q = W.copy(off).applyQuaternion(flight.quat).add(at).project(cam); return { x: q.x * 0.5 + 0.5, y: 0.5 - q.y * 0.5 }; };
  const from = off => { W.copy(off).applyQuaternion(flight.quat).add(at); return { d: cam.position.distanceTo(W), up: cam.position.y - W.y, z: cam.position.z - at.z, x: cam.position.x - at.x }; };
  // two made-up aircraft measured as buildAircraft hands them back: a small single and a big swing-wing twin
  const small = { size: { span: 8, length: 11, height: 3.6, box: new THREE.Box3(v3(-4, -1.9, -5.5), v3(4, 1.7, 5.5)) }, movers: [{ name: 'flapR', by: { flap: 0.6 } }, { name: 'brk', by: { brake: 1 } }, { name: 'legN', by: { gear: 1 } }],
    anchors: { eye: v3(0, 0.8, -2.6), gun: v3(0.4, -0.3, -4.4), flames: [v3(0, 0.1, 5.2)], gear: [v3(0, -1.9, -3.2), v3(1.3, -1.9, 0.9), v3(-1.3, -1.9, 0.9)] } };
  const big = { size: { span: 20, length: 21, height: 5.4, box: new THREE.Box3(v3(-10, -2.6, -11), v3(10, 2.8, 10)) }, movers: [{ name: 'wingR', by: { sweep: 0.8 } }, { name: 'flapR', by: { flap: 0.6 }, parent: 'wingR' }],
    anchors: { eye: v3(0, 1.1, -6.2), gun: v3(-0.7, 0.2, -7.5), flames: [v3(1.1, -0.2, 9.4), v3(-1.1, -0.2, 9.4)], gear: [v3(0, -2.6, -6.8), v3(2.4, -2.6, 1.6), v3(-2.4, -2.6, 1.6)] } };
  const quatWas = flight.quat.clone(); flight.quat.identity();      // (level and heading north, so the aircraft's own axes are the world's here)
  const th = Math.tan(25 * Math.PI / 180);
  const wear = m => { game.jet.model = m; game.jet.eye = m.anchors.eye; game.jet.floorY = at.y + m.anchors.gear[0].y; };      // (the floor in world metres, as the drawing code gives it)
  H.open({ tab: 'jets', snap: true });
  const hx = H.view.cx * 2 * th * cam.aspect, hy = 0.5 * 2 * th, off = (w, h, near) => Math.min(34, Math.max(w / hx, h / hy, near));
  const look = name => { H.lookFrom(name, true); place(); place(); };
  const got = {};
  // (round 14: turned all the way round, both ends keep the same room at the sides, and the picture never jumps)
  { const orbitWas = game.rig.orbit, bad = [], mids = []; let worst = 0, last = null, out = 0;
    for (const m of [small, big]) { wear(m); H.view.mid = last = null;
      for (let i = 0; i <= 720; i++) { game.rig.orbit = i / 720 * Math.PI * 2; place(0.05); const b = m.size.box, xs = [v3(0, 0, b.min.z), v3(0, 0, b.max.z), v3(m.size.span / 2, 0, b.max.z * 0.35), v3(-m.size.span / 2, 0, b.max.z * 0.35), v3(m.size.span * 0.28, 0, b.max.z), v3(-m.size.span * 0.28, 0, b.max.z)].map(o => seen(o).x);
        const lo = Math.min(...xs), hi = Math.max(...xs), mid = (lo + hi) / 2; if (i > 60) out = Math.max(out, Math.abs(mid - H.view.cx)); if (i > 60 && Math.abs(mid - H.view.cx) > 0.02) bad.push(i); if (lo < 0 || hi > H.view.cx * 2 + 0.005) mids.push(`${i}: ${lo.toFixed(3)} to ${hi.toFixed(3)}`); if (last !== null) worst = Math.max(worst, Math.abs(H.view.mid - last)); last = H.view.mid; } }
    check('turned all the way round, the aircraft stays in the middle of its room and inside it, without a jump', !bad.length && !mids.length && worst < 0.01, `${bad.length} off the middle, ${out.toFixed(3)} at most, ${mids.length} over the edge (${mids[0]}), step ${worst}`);
    game.rig.orbit = orbitWas; H.view.mid = null; }
  for (const [id, m] of [['small', small], ['big', big]]) {
    wear(m); const A = m.anchors, box = m.size.box, g = got[id] = {};
    look('nose');
    let aim = v3(0, A.gun.y, box.min.z * 0.35), f = from(aim), s = seen(aim);
    g.nose = f.d;
    check(`${id}: Nose stands ahead of the nose, a little above the gun's height, and takes in the span`, Math.abs(game.rig.orbit - Math.PI) < 1e-9 && f.z < box.min.z - 1 && f.up > 0.2 && f.up < 2.5
      && Math.abs(f.d - off(m.size.span * 0.56, m.size.height * 0.8, m.size.length * 0.5)) < 0.4 && Math.abs(s.x - H.view.cx) < 0.01 && Math.abs(s.y - H.view.cy) < 0.01, JSON.stringify({ f, s }));
    look('cockpit'); f = from(A.eye); s = seen(A.eye);
    check(`${id}: Cockpit aims at the pilot's eye from close on the left`, f.d < 7.5 && f.d > 5.5 && f.x < 0 && Math.abs(s.x - H.view.cx) < 0.01 && Math.abs(s.y - H.view.cy) < 0.01, JSON.stringify({ f, s }));
    look('above'); look('tail'); aim = v3(0, A.flames[0].y, A.flames[0].z); f = from(aim); s = seen(aim);
    g.tail = aim.z;
    check(`${id}: Tail aims at the middle of its own jet pipes, from behind and a little to the right`, f.z > aim.z + 3 && f.x > 1 && f.d < 9 && Math.abs(s.x - H.view.cx) < 0.01 && Math.abs(s.y - H.view.cy) < 0.01, JSON.stringify({ f, s }));
    look('above'); aim = v3(0, 0, (box.min.z + box.max.z) / 2 + m.size.length * 0.06); f = from(aim); s = seen(aim);      // (a little aft of the middle: it looks down from behind)
    check(`${id}: Above looks down on the middle of its length`, f.up > f.d * 0.9 && Math.abs(s.x - H.view.cx) < 0.01 && Math.abs(s.y - H.view.cy) < 0.02, JSON.stringify({ f, s }));
    look('above');
    const nearAbove = cam.near;
    // (round 8: it aims half way along the wheelbase, so the nose wheel is on one side and the main legs on the other)
    look('wheels'); aim = v3(0, A.gear[1].y * 0.6, (A.gear[0].z + A.gear[1].z) / 2); f = from(aim); s = seen(aim);
    const floor = cam.position.y - (at.y + A.gear[0].y);
    g.wheels = f.d;
    const free = Math.min(H.view.cx, 1 - H.view.cx), ws = A.gear.map(p => seen(p));
    check(`${id}: Wheels looks along the floor from ahead of the nose wheel and a little to the right: low, above the floor, aimed half way along the wheelbase`, H.fixed === 'wheels' && floor >= 0.45 - 1e-6 && floor < 1.6 && f.z < A.gear[0].z - 0.8 && f.z > A.gear[0].z - 6 && f.x > 0.5
      && Math.abs(s.x - H.view.cx) < 0.01 && Math.abs(s.y - H.view.cy) < 0.02, JSON.stringify({ f, s, floor }));
    check(`${id}: ...every wheel is in the free part of the picture, the nose wheel on one side and the main legs on the other`, ws.every(q => Math.abs(q.x - H.view.cx) <= free && q.y > 0 && q.y < 1) && (ws[0].x - H.view.cx) * (ws[1].x - H.view.cx) < 0, JSON.stringify(ws));
    // (the dark band: the rig draws nothing nearer than 1 m, and so low the floor under the bottom of the picture is nearer)
    check(`${id}: ...and so low over the floor the camera draws from half its height above it (1 m, as the rig has it, when it is high)`, Math.abs(cam.near - Math.max(0.15, floor * 0.5)) < 1e-6 && cam.near < 0.5 && nearAbove === 1, JSON.stringify({ near: cam.near, floor, nearAbove }));
    // an upright phone, the aircraft in the middle of it ("Look closer"): a narrow picture still holds every wheel
    H.lookCloser(true); const lookWas = H.view.look; H.view.look = 1; cam.fov = 84; cam.aspect = 390 / 844; cam.updateProjectionMatrix();
    look('wheels');
    const up = A.gear.map(p => seen(p)), upFloor = cam.position.y - (at.y + A.gear[0].y);
    check(`${id}: ...upright too: every wheel in a tall, narrow picture, the camera still low and above the floor`, up.every(q => q.x > 0.03 && q.x < 0.97 && q.y > 0 && q.y < 1) && upFloor >= 0.45 - 1e-6 && upFloor < 1.6 && cam.near <= upFloor * 0.5 + 1e-6, JSON.stringify({ up, upFloor, near: cam.near }));
    H.lookCloser(false); H.view.look = lookWas; cam.fov = 50; cam.aspect = 844 / 390; cam.updateProjectionMatrix();
  }
  // pipes between twin booms, well ahead of the aircraft's end: looked at from straight behind and low, clear of the booms
  const booms = { ...small, size: { ...small.size, box: new THREE.Box3(v3(-4, -1.9, -5.5), v3(4, 1.7, 7.5)) }, anchors: { ...small.anchors, flames: [v3(0, 0.1, 3)] } };
  wear(booms); look('tail');
  let fb = from(v3(0, 0.1, 3)), sb = seen(v3(0, 0.1, 3));
  check('pipes between twin booms are looked at from straight behind, beyond the booms\' ends, and still mid-picture', Math.abs(game.rig.orbit - 0.12) < 1e-9 && Math.abs(fb.x) < 1.2 && fb.z > 7.5 + 2 && fb.up > 0.3 && fb.up < 1.6
    && Math.abs(sb.x - H.view.cx) < 0.01 && Math.abs(sb.y - H.view.cy) < 0.01, JSON.stringify({ fb, sb, orbit: game.rig.orbit }));
  wear(big); look('tail');
  check('...and an aircraft whose pipes are its end is looked at from the quarter again', Math.abs(game.rig.orbit - 0.5) < 1e-9);
  check('a big aircraft is looked at from further off than a small one, each by its own measure', got.big.nose > got.small.nose + 2 && got.big.tail > got.small.tail + 3 && got.big.wheels > got.small.wheels, JSON.stringify(got));
  key('keydown', 'Digit5');
  check('the key 5 takes the look at the wheels', H.fixed === 'wheels');
  H.lookFrom(null); for (let i = 0; i < 120; i++) place();
  check('let go, the aim eases back to the middle of the aircraft', H.fixed === null && H.view.aim === 0 && Math.abs(seen(V.set(0, 0, 0)).x - H.view.cx) < 0.01);
  const hgp = $('hangar');
  // the looks row: with the panel only while "Look closer" is on (a phone); a wide screen is the page's CSS and a media query
  check('on a phone the looks are not on the page beside the panel', $('hg-looks').hidden === true);
  H.lookCloser(true);
  check('"Look closer" brings the looks; with nothing to move the aircraft\'s parts, no "Parts" button', $('hg-looks').hidden === false && $('hg-move').hidden === true && H.move('flap') === false && H.moved === null);
  H.lookCloser(false);
  // the aircraft worked by hand (round 13): the drawing code's `show(inputs)`, a button for each thing this one has
  const showed = [];
  game.jet.show = inp => { showed.push(inp && { ...inp }); };
  wear(small); H.lookCloser(true); emit('frame', 1 / 60);
  const work = id => $('hg-works').kids?.find?.(b => b.dataset?.work === id) ?? $('hg-works').children.find(b => b.dataset.work === id);
  check('with `jet.show` there is a "Parts" button beside the looks, and its row is away until it is pressed', $('hg-move').hidden === false && $('hg-works').hidden === true && H.moved === null);
  $('hg-move').click();
  check('the row has what this aircraft has to work, and nothing it has not (no swing wing on this one)', $('hg-works').hidden === false && !H.moves.includes('sweep') && H.moves.includes('flap') && work('sweep').hidden === true && work('flap').hidden === false, H.moves.join());
  work('flap').click(); work('brake').click();
  check('each stays out until it is pressed again, more than one at a time, and the line over the row says what was done', JSON.stringify(showed.at(-1)) === '{"flap":1,"brake":1}' && H.moved === 'Air brake out' && work('flap').attrs['aria-pressed'] === 'true', JSON.stringify(showed));
  work('flap').click();
  check('...pressed again it goes back', JSON.stringify(showed.at(-1)) === '{"brake":1}' && H.moved === 'Flaps and slats in' && work('flap').attrs['aria-pressed'] === 'false');
  wear(big); emit('frame', 1 / 60); work('sweep').click();
  check('another aircraft on show starts at rest; one with a mover driven by `sweep` has its wings to work', H.moves.includes('sweep') && JSON.stringify(showed.at(-1)) === '{"sweep":1}' && $('hg-moved').textContent === 'Wings swept', JSON.stringify(showed.slice(-3)));
  key('keydown', 'KeyM');
  check('M puts the row away', $('hg-works').hidden === true); key('keydown', 'KeyM');
  // the long lens: a pinch past the nearest the camera walks; turned by hand, the view stays on what was looked at
  H.lookFrom('cockpit', true); place(); hgp.fire('wheel', { deltaY: -3000, target: { closest: () => null } }); for (let i = 0; i < 60; i++) place();
  check('a pinch from a look goes on into the long lens, still aimed at the same part', H.fixed === null && H.view.tele > 0.5 && H.view.aim > 0.5, JSON.stringify({ tele: H.view.tele, aim: H.view.aim }));
  hgp.fire('wheel', { deltaY: 60000, target: { closest: () => null } }); for (let i = 0; i < 120; i++) place();
  check('backed right out, it is the whole aircraft again', H.view.tele === 0 && H.view.zoom === 0 && H.view.aim === 0, JSON.stringify(H.view));
  H.lookCloser(false);
  check('leaving "Look closer" puts everything back and the row away', H.moved === null && showed.at(-1) === null && $('hg-moved').hidden === true && $('hg-works').hidden === true);
  H.lookCloser(true); H.move('brake');
  H.close();
  check('leaving the hangar puts everything back', H.moved === null && showed.at(-1) === null && H.move('brake') === false);
  delete game.jet.show; delete game.jet.model; delete game.jet.floorY; delete game.jet.eye; flight.quat.copy(quatWas);
  // every aircraft says its age, the fight is told it, and the card shows it
  const eras = Object.fromEntries(AIRFRAMES.filter(a => !a.prize).map(a => [a.id, a.era]));
  check('each aircraft says its age: the Pennant early; Bulwark, Longreach and Ironbark classic; the other five modern',
    eras.cj3 === 'early' && ['st44', 'vg31', 'aj8'].every(id => eras[id] === 'classic') && ['sf26', 'dl9', 'tb12', 'fs17', 'bw52'].every(id => eras[id] === 'modern') && Object.keys(eras).length === 9, JSON.stringify(eras));
  check('the aircraft flown carries its age to the fight, the sound and the cockpit', p.airframe.era === airframeById(p.flying.id).era && ['early', 'classic', 'modern'].includes(p.airframe.era), p.airframe.era);
  H.open({ tab: 'jets', snap: true });
  tap(row('cj3'));
  const early = text('hg-jet-era');
  tap(row('vg31'));
  check('the card shows it beside the name', early === 'Early jet' && text('hg-jet-era') === 'Classic' && /classic/.test(row('vg31').attrs['aria-label']), `${early} / ${text('hg-jet-era')} / ${row('vg31').attrs['aria-label']}`);
  H.close();
}
// ---- round 6: a page for each aircraft, from the Record tab
{
  game.begin(); fly(30); game.end();             // (a sortie in the aircraft flown, so that its page has something to say)
  const mine = p.selected.jet, other = SHOP.find(a => a.id !== mine && !p.flownIn(a.id).sorties) ?? SHOP.find(a => a.id !== mine);
  kept.set('missions', JSON.stringify({
    'last-light': { cleared: true, rank: 'A', score: 5000, fast: 200, by: { [mine]: { name: 'x', rank: 'A', score: 5000, fast: 192 } } },
    'harrow-watch': { cleared: true, rank: 'B', score: 3000, fast: 300 },
  }));
  game.missions = {
    campaign: { missions: 3, aircraft: [], rows: [{ id: 'last-light', name: 'Last Light', cleared: true, rank: 'A', time: 200 }, { id: 'harrow-watch', name: 'Harrow Watch', cleared: true, rank: 'B', time: 300 }, { id: 'wasp-season', name: 'Wasp Season', cleared: false, rank: null, time: null }] },
    proving: { courses: { dash: { id: 'dash', name: 'Speed run', medals: { gold: 27.5, silver: 31.5, bronze: 38 } }, slalom: { id: 'slalom', name: 'Stack slalom', medals: { gold: 42.5, silver: 46.5, bronze: 60 } }, strike: { id: 'strike', name: 'Gun run', medals: { gold: 0, silver: 0, bronze: 0 } } }, best: { [mine]: { dash: 27.12, slalom: 45 } } },
  };
  H.open({ tab: 'record', snap: true });
  check('the Record tab offers "By aircraft" beside Back; the other tabs do not', up('hg-record') && up('hg-each') && up('hg-back') && !up('hg-page') && (H.close(), H.open({ tab: 'jets', snap: true }), !up('hg-each')));
  H.close(); H.open({ tab: 'record', snap: true });
  $('hg-each').click();
  const seats = made.filter(e => e.dataset.seat), seat = id => seats.find(e => e.dataset.seat === id);
  const lines = () => Object.fromEntries($('hg-page-rows').kids.filter(k => !k.hidden).map(k => [k.firstChild.textContent, k.lastChild.textContent]));
  const f = p.flownIn(mine);
  check('it opens the page of the aircraft flown, in place of the tabs', H.page === mine && up('hg-page') && !up('hg-record') && !up('hg-tabs') && !up('hg-back') && !up('hg-each') && text('hg-page-name') === airframeById(mine).name && text('hg-page-state') === 'Flying' && document.activeElement === seat(mine));
  check('one button an aircraft, each with its sorties', seats.length === AIRFRAMES.length && seats.map(e => e.dataset.seat).join() === SHOP.map(a => a.id).join() && seat(mine).lastChild.textContent === `${f.sorties} ${f.sorties === 1 ? 'sortie' : 'sorties'}` && seat(mine).attrs['aria-pressed'] === 'true');
  check('the page says its sorties, kills and time', new RegExp(`^${f.sorties} sort(ie|ies) · ${f.kills} kills? · \\d+:\\d\\d flown$`).test(text('hg-page-flown')), text('hg-page-flown'));
  let L = lines();
  check('its rank and quickest win on every mission', L['Missions'] === '2 of 3 cleared' && L['Last Light'] === 'Rank A · 3:12' && L['Harrow Watch'] === 'Rank B · 5:00' && L['Wasp Season'] === 'Not yet', JSON.stringify(L));
  check('its time and medal on every proving course that can be flown', L['Proving flights'] === '1 of 2 gold' && L['Speed run'] === 'Gold · 27.1 s' && L['Stack slalom'] === 'Silver · 45.0 s' && !('Gun run' in L), JSON.stringify(L));
  seat(other.id).focus();
  L = lines();
  check('moving along the row turns the page: another aircraft has its own', H.page === other.id && text('hg-page-name') === other.name && L['Last Light'] === 'Not yet' && L['Harrow Watch'] === 'Rank B · 5:00' && L['Speed run'] === 'Not yet' && L['Proving flights'] === '0 of 2 gold' && seat(other.id).attrs['aria-pressed'] === 'true', JSON.stringify(L));
  check('...and stands in the showroom once the ring has rested on it', H.waiting === other.id && (emit('frame', 0.4), game.jet.airframe === other.id));
  check('one never flown says so', p.flownIn(other.id).sorties > 0 || (text('hg-page-flown') === 'Nothing on record yet.' && seat(other.id).lastChild.textContent === 'Not flown'), text('hg-page-flown'));
  game.missions.listFor = id => [{ name: 'Asked', mine: id === mine ? { rank: 'S', time: 61 } : null }];
  seat(mine).focus();
  check('the missions part is asked for one aircraft when it can answer', lines()['Asked'] === 'Rank S · 1:01' && lines()['Missions'] === '1 of 1 cleared', JSON.stringify(lines()));
  // (round 8) ...and its answer carries that aircraft's proving flights: a line for each course that can be flown
  game.missions.listFor = id => Object.assign([{ name: 'Asked', mine: id === mine ? { rank: 'S', time: 61, score: 9000 } : null }], { aircraft: id, own: 'dash',
    proving: [{ id: 'dash', name: 'Speed run', own: true, time: id === mine ? 27.12 : null, medal: id === mine ? 'Gold' : null, gold: 27.5, silver: 31.5, bronze: 38 }, { id: 'range', name: 'The range', own: false, time: id === mine ? 322 : null, medal: id === mine ? 'Bronze' : null, gold: 250, silver: 300, bronze: 350 },
      { id: 'roll', name: 'Knife edge', own: false, time: id === mine ? 61.5 : null, medal: null, gold: 22.8, silver: 27, bronze: 40 }] });
  seat(other.id).focus(); seat(mine).focus();
  L = lines();
  check('the proving lines are the missions part\'s own for that aircraft (`listFor(id).proving`): time and medal, a time with no medal, the count of gold', L['Proving flights'] === '1 of 3 gold' && L['Speed run'] === 'Gold · 27.1 s' && L['The range'] === 'Bronze · 322.0 s' && L['Knife edge'] === '61.5 s' && !('Stack slalom' in L) && L['Asked'] === 'Rank S · 1:01', JSON.stringify(L));
  seat(other.id).focus(); L = lines();
  check('...and "Not yet" on each for an aircraft that has flown none', L['Proving flights'] === '0 of 3 gold' && L['Speed run'] === 'Not yet' && L['The range'] === 'Not yet' && L['Knife edge'] === 'Not yet' && L['Asked'] === 'Not yet', JSON.stringify(L));
  seat(mine).focus();
  $('hg-page-back').click();
  check('"Back to the record" puts the tabs back', H.page === null && !up('hg-page') && up('hg-record') && up('hg-tabs') && up('hg-back') && document.activeElement === $('hg-each'));
  $('hg-each').click(); H.close();
  check('closing the hangar from a page leaves no page, and the aircraft flown on screen', H.page === null && game.jet.airframe === p.flying.id && (H.open({ tab: 'record', snap: true }), up('hg-record') && !up('hg-page')));
  H.close();
  delete game.missions;
  H.open({ tab: 'record', snap: true }); $('hg-each').click();
  check('with no missions part the page still says what the hangar knows', up('hg-page') && Object.keys(lines()).length === 0 && text('hg-page-name') === airframeById(p.flying.id).name);
  H.close();
}
// ---- round 6: the keyboard: 1 to 4 take the fixed looks, a held arrow key is a ring still moving, Escape leaves a page first
{
  const frames = secs => { for (let t = 0; t < secs - 1e-9; t += 1 / 60) emit('frame', 1 / 60); };
  H.open({ tab: 'jets', snap: true });
  const looks = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].map(c => (key('keydown', c), key('keyup', c), H.fixed));
  check('keys 1 to 4 take the four fixed looks', looks.join() === 'nose,cockpit,tail,above', looks.join());
  key('keydown', 'KeyQ'); frames(0.1); key('keyup', 'KeyQ');
  check('...and Q or E, turning it by hand, takes it back', H.fixed === null);
  const ids = SHOP.map(a => a.id), on = game.jet.airframe, to = ids.find(id => id !== on);
  let n = game.jet.built.length;
  key('keydown', 'ArrowDown'); row(to).focus(); frames(0.6);
  check('an arrow key held down is a ring still moving: nothing is built', game.jet.built.length === n && H.waiting === to);
  key('keyup', 'ArrowDown'); frames(0.4);
  check('...let go, the row it rests on is put on show', game.jet.built.length === n + 1 && game.jet.airframe === to);
  H.close(); H.open({ tab: 'record', snap: true }); $('hg-each').click();
  key('keydown', 'Escape');
  check('Escape on an aircraft\'s page goes back to the record, not out of the hangar', H.isOpen && H.page === null && up('hg-record'));
  key('keydown', 'Escape');
  check('...and once more leaves the hangar', !H.isOpen);
}
// ---- round 6: a friend's kill is not the player's; the proving flights' medals reach the record
{
  game.begin(); fly(20);
  const was = { credits: p.credits, kills: p.kills, mine: p.flownIn(p.flying.id).kills, streak: p.stats.bestStreak, medals: Object.keys(p.medals).length };
  emit('kill', 3, 'friend', { kind: 'ace' }); emit('kill', 2, 'friend', { kind: 'fighter' });
  check("a friendly aircraft's kill pays the player nothing and is not on his record", p.credits === was.credits && p.kills === was.kills && p.flownIn(p.flying.id).kills === was.mine && p.stats.bestStreak === was.streak && Object.keys(p.medals).length === was.medals, `${p.credits - was.credits} credits, ${p.kills - was.kills} kills`);
  emit('kill', 1, 'missile', { kind: 'fighter' });
  check('...and his own next kill pays and counts as ever', p.credits === was.credits + PAY.kind.fighter && p.kills === was.kills + 1 && p.flownIn(p.flying.id).kills === was.mine + 1);
  game.end();
  check('the sortie card counts his kill alone', p.lastSortie.kills === 1);
  emit('proving:end', { course: 'dash', won: false, time: 20, medal: 'Gold', jet: p.flying.id });
  check('a proving flight that was not finished earns nothing', !p.medals['proving-gold'] && !p.record.proving.dash);
  emit('proving:end', { course: 'dash', won: true, time: 27, medal: 'Gold', jet: p.flying.id });
  check('gold on a proving flight earns its medal', p.medals['proving-gold'] === 1 && p.record.proving.dash === 'gold' && !p.medals['proving-all']);
  emit('proving:end', { course: 'slalom', won: true, time: 40, medal: 'Gold', jet: p.flying.id }); emit('proving:end', { course: 'roll', won: true, time: 24, medal: 'Gold', jet: p.flying.id }); emit('proving:end', { course: 'range', won: true, time: 240, medal: 'Gold', jet: p.flying.id });       // (round 7: the range is the fourth built course)
  check('...and gold on every course the other', p.medals['proving-all'] === 1);
}
// ---- round 11: the figures at the end of the bars, what each is best at, the prize in the dark, the pilot's own line and card
{
  if (up('sortie')) $('sortie').click();
  while (up('rise')) { $('rise-card').click(); emit('frame', 1); }
  p.select('jet', 'sf26');
  H.open({ tab: 'jets' });
  const figures = id => { row(id).focus(); return Object.fromEntries(made.filter(e => e.gap).map(b => [b.row.kids[0].textContent, b.gap.hidden ? null : b.gap.textContent])); };
  const f = figures('vg31'), a = airframeById('vg31'), me = figures('sf26');
  check('each bar ends in how much more or less there is than in the aircraft flown', f.Speed === '+22%' && f.Turn === '\u221212%' && f.Armour === '\u22125%' && Object.keys(f).join() === 'Speed,Power,Turn,Roll,Armour,Load', JSON.stringify(f));
  check('and in nothing on the one flown itself', Object.values(me).every(v => v === null));
  const { bestAt } = await import('../src/hangar.js'), lines = AIRFRAMES.map(x => bestAt(x));
  check('every aircraft has a line that says why anyone would want it, short, and no two the same', lines.every(l => l && l.length <= 44) && new Set(lines).size >= AIRFRAMES.length - 1, AIRFRAMES.map((x, i) => `${x.short}: ${lines[i]}`).join(' | '));
  // the prize
  row(PRIZE.id).focus(); emit('frame', 0.4);
  check('an aircraft that is a prize stands in the dark, with how it is won where the price would be', game.jet.airframe === PRIZE.id && game.jet.paintId === 'in-the-dark' && /^(To win|Open now|Act \d)$/.test(row(PRIZE.id).lastChild.textContent) && row(PRIZE.id).attrs['data-state'] === 'prize'
    && up('hg-jet-win') && text('hg-win-how') === 'Sink the Nightwharf' && up('hg-jet-try') && !up('hg-jet-fly'), `${game.jet.paintId} ${text('hg-win-how')} ${row(PRIZE.id).lastChild.textContent}`);
  check('no "Infinity" anywhere a player looks', !made.concat([...els.values()]).some(e => /Infinity|\u221e|NaN/.test(`${e.textContent} ${e.attrs['aria-label'] ?? ''}`)));
  const tab = made.filter(e => e.dataset.hgTab);
  $('hg-jet-try').click();
  check('a test flight in it is flown in the light, in the pilot\'s own paint', game.started && p.trial === PRIZE.id && game.jet.airframe === PRIZE.id && game.jet.paintId === p.selected.paint);
  fly(20); game.end();
  check('...and the card says how to keep it', up('sortie') && /Sink the Nightwharf and it is yours/.test(text('so-jet')) && !/Infinity/.test(text('so-jet')), text('so-jet'));
  $('sortie').click();
  // (round 15: gold on a proving flight, above, won him the racer: one card, "Fly it" beside it; until he has looked at it, it is new)
  for (let i = 0; i < 4; i++) emit('frame', 1);
  check('an aircraft won has its card, with how it was won and "Fly it" beside it', up('rise') && text('rise-name') === airframeById('sj50').name && /Fly a proving flight in gold time: done/.test(text('rise-text')) && up('rise-fly') && !up('rise-list') && p.fresh.join() === 'sj50', `${text('rise-name')}: ${text('rise-text')}`);
  $('rise-fly').click();
  check('"Fly it" takes it up, and it is new no longer', game.started && p.selected.jet === 'sj50' && !p.fresh.length && !up('rise')); game.end(); if (up('sortie')) $('sortie').click();
  // two at once: one card with a picture of each; the hangar opens on the first of them by itself, until it has been seen
  const flush = () => { for (let i = 0; i < 12; i++) { emit('frame', 1); if (up('rise')) $('rise-card').click(); } }; flush();      // (he has risen a grade or two meanwhile)
  for (const id of ['cd33', 'gw34']) { p.record.owned.jets.push(id); p.record.fresh[id] = 1; p.news.push({ prize: id }); }
  for (let i = 0; i < 4; i++) emit('frame', 1);
  check('two won at once are on one card, with a picture of each', up('rise') && text('rise-name') === 'Two aircraft are yours' && up('rise-list') && !up('rise-fly') && !p.news.some(n => n.prize), text('rise-name'));
  game.begin(); fly(12); game.end(); for (let i = 0; i < 4; i++) emit('frame', 1); if (up('sortie')) $('sortie').click();
  check('told once: the card does not come again, but both are still new', !up('rise') && p.fresh.join() === 'cd33,gw34');
  H.open({ tab: 'paint' }); H.close();      // (it would open on the aircraft last tried)
  H.open();
  check('the hangar opens on the first of them, dark until it stands there, then the lamps come on', up('hg-jets') && text('hg-jet-name') === airframeById('cd33').name && up('hg-dark') && 'data-new' in row('gw34').attrs && (emit('frame', 0.3), $('hg-dark').attrs['data-up'] === '1'));
  { const h = $('hangar'), alone = () => h.attrs['data-reveal'] === '1', lit = alone(); for (let i = 0; i < 40; i++) emit('frame', 0.05); const still = alone(); for (let i = 0; i < 20; i++) emit('frame', 0.05); check('...with the screen to itself until they are on, and then the panel is back', lit && still && !alone()); }
  row('gw34').focus(); check('looked at, it is new no longer', p.fresh.join() === 'gw34'); H.close(); check('...nor the other', !p.fresh.length && !up('hg-dark'));
  p.select('jet', 'sf26');
  // it is won: at the end of the flight a card says so, and takes the pilot to it
  for (const a of AIRFRAMES) if (a.prize === PRIZE.prize && a.id !== PRIZE.id && !p.owns('jet', a.id)) p.record.owned.jets.push(a.id);      // (the Nightwharf brings two since round 42: the other one he has already, so that the card is of this one)
  game.begin({ mode: 'nightwharf' }); fly(60); emit('mission:end', { id: 'nightwharf', won: true, rank: 'B', score: 5000, damage: 30, losses: 0 });
  emit('frame', 1); check('nothing is put up in the middle of a flight', !up('rise'));
  game.end();
  let cards = []; for (let i = 0; i < 12; i++) { emit('frame', 1); if (up('rise')) { cards.push(text('rise-name')); if ([PRIZE.name, 'Two aircraft are yours'].includes(text('rise-name'))) break; $('rise-card').click(); } }          // (a boss gives an old one and a new one: both on one card, a picture for each)
  check('back at the title a card says the aircraft is won', [PRIZE.name, 'Two aircraft are yours'].includes(cards.at(-1)) && !up('flown') && p.owns('jet', PRIZE.id), cards.join());
  $('rise-card').click(); emit('frame', 0.4);
  check('a tap on it opens the hangar on it, in the light now, ready to be flown', H.isOpen && up('hg-jets') && text('hg-jet-name') === PRIZE.name && game.jet.airframe === PRIZE.id && game.jet.paintId === p.selected.paint && up('hg-jet-fly') && !up('hg-jet-buy'), `${game.jet.paintId}`);
  H.close();
}
{
  // a pilot who rises: the news waits for the title, plays the sting, and the grade is on the nameplate and the Record tab
  const stings = []; game.sound.sting = n => stings.push(n);
  while (p.news.length || up('rise')) { emit('frame', 1); if (up('rise')) $('rise-card').click(); }
  const from = p.standing; stings.length = 0;
  check('the nameplate says who is flying, and as what', text('fl-grade').startsWith(`Ember One \u00b7 ${from.name}`), text('fl-grade'));
  game.begin(); fly(30); for (let i = 0; i < Math.ceil(from.togo / 10); i++) emit('kill', 1, 'missile', { kind: 'fighter' });
  game.end(); emit('frame', 1); emit('frame', 1);
  const g = GRADES[from.grade + 1];
  check('a rise: a card with the grade, its credits and the next, and the sting', up('rise') && text('rise-head') === 'Promoted' && text('rise-name') === g.name && text('rise-text').startsWith(`+${g.pay} credits`) && stings.join() === 'win', `${text('rise-name')}: ${text('rise-text')}`);
  check('the nameplate has it at once, and keeps out from under the card', text('fl-grade').includes(g.name) && !up('flown'));
  game.begin(); check('taking off puts the card away, and it does not come back', !up('rise')); game.end(); emit('frame', 1); emit('frame', 1); check('...not when the next flight is over either', !up('rise'));
  if (up('sortie')) $('sortie').click();
  // the card belongs to the title: another screen put up over it takes it away, and does not bring it back
  p.news.push({ grade: g ? p.standing.grade : 1, name: 'Again', pay: 1 }); for (let i = 0; i < 3; i++) emit('frame', 1);
  const was = up('rise'); H.open({ tab: 'jets' }); emit('frame', 0.1); const over = up('rise'); H.close(); for (let i = 0; i < 3; i++) emit('frame', 1);
  check('opening the hangar takes the card away for good', was && !over && !up('rise'));
  H.open({ tab: 'record' });
  check('the Record tab carries the pilot\'s own card', up('hg-career') && text('ca-name') === g.name && /(more points to|makes you) .*credits/.test(text('ca-next')), text('ca-next'));
  H.close();
}
console.log(fails ? `${fails} checks FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
