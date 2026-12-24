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
globalThis.addEventListener = () => {};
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
  row('vg31').focus();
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
  const firsts = made.filter(e => e.mine);                      // (the five bars; each carries its second bar as `mine`)
  check('five bars, each with a second bar for the aircraft flown', firsts.length === 5 && firsts.every(b => b.mine));
  row(mine.id).focus();
  check('on the aircraft you fly there is no second bar and no trade line', firsts.every(b => b.mine.hidden === true) && !up('hg-jet-trade') && text('hg-jet-trade') === '');
  const other = SHOP.find(a => a.id !== mine.id && a.id !== 'sf26');
  row(other.id).focus();
  check('on another, each bar shows yours as a second bar', firsts.every((b, i) => b.mine.hidden === false && b.mine.style.v['--m'] === `${bars(mine)[i][1]}%` && b.style.v['--v'] === `${bars(other)[i][1]}%`), firsts.map(b => `${b.style.v['--v']}/${b.mine.style.v['--m']}`).join(' '));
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
  check('one finger turns it, and up or down looks over or under it', turned && tilt > 0.3 && most <= 0.9 && most > tilt && least < 0 && least >= -0.2, `${tilt} ${most} ${least}`);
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
console.log(fails ? `${fails} checks FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
