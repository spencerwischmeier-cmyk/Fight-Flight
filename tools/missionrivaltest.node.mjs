// The six rivals (src/mission-rivals.js), in plain Node: their data, and a ladder of duels through the real page wiring with
// a fight that does as it is told. (tools/missionranks.node.mjs normal 3 rivals flies them in the real fight.)
// usage: node tools/missionrivaltest.node.mjs
import { RIVALS, DUELS, RIVAL_LINES, SPEAKERS, badgeOf, talk } from '../src/mission-rivals.js';
import { RIVAL_PAINTS, rivalPaint } from '../src/rival-paints.js';
import { KINDS, MISSIONS } from '../src/mission-data.js';
import { LINES } from '../src/mission-lines.js';
import { OBJECTIVES, ranksAt } from '../src/mission-logic.js';
import { airframeById } from '../src/airframes.js';
import { TRICKS } from '../src/pilots.js';
import { SKIES } from '../src/sky.js';
import { buildIslands, heightAt } from '../src/island-shape.js';
let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : extra); };

check('six, each with a name, an aircraft, a trick and a paint of their own', RIVALS.length === 6 && ['id', 'name', 'aircraft', 'place'].every(k => new Set(RIVALS.map(r => r[k])).size === 6)
  && RIVALS.every(r => airframeById(r.aircraft) && TRICKS.includes(r.trick) && rivalPaint(r.id) && r.skill > 0 && r.skill <= 1 && r.tough >= 1));
check('the last flies the aircraft every pilot starts in', RIVALS.at(-1).aircraft === 'sf26');
check('each harder and worth more than the one before', RIVALS.every((r, i) => !i || (r.skill > RIVALS[i - 1].skill && r.prize > RIVALS[i - 1].prize)));
check('five lines each, short enough to say, under keys nobody else has', Object.keys(RIVAL_LINES).length === 30 && Object.values(RIVAL_LINES).every(l => l.text.length <= 96 && SPEAKERS[l.who]) && Object.keys(RIVAL_LINES).every(k => !LINES[k]), Object.entries(RIVAL_LINES).filter(([, l]) => l.text.length > 96).map(([k]) => k).join(' '));
check('two lines about each, and one of advice', RIVALS.every(r => r.who.length === 2 && r.who.every(w => w.length <= 120) && r.trait.length <= 130), RIVALS.map(r => r.trait.length).join(' '));
check('a badge is a drawing with nothing missing', RIVALS.every(r => /^<svg.*<\/svg>$/.test(badgeOf(r)) && !/undefined|NaN/.test(badgeOf(r))));
check('a paint is a whole scheme, won and not sold', RIVAL_PAINTS.every(p => p.won && p.price === undefined && p.swatch.length === 3 && p.base && p.shapes.every(f => f.pts.every(q => q.every(Number.isFinite)))));
check('each duel is a whole mission: a known kind, sky and objective, ranks in order', DUELS.every(m => KINDS[m.kind] && (m.sky === 'dusk' || SKIES[m.sky]) && OBJECTIVES[m.phases[0].objective.type] && !MISSIONS.some(x => x.id === m.id)
  && ['easy', 'normal', 'hard'].every(l => { const r = ranksAt(m, l); return r.S > r.A && r.A > r.B && r.B > 0; })));
{
  const isles = buildIslands(), bad = [];
  for (const m of DUELS) {        // both of them begin well clear of the ground (the way in is flown 6 km ahead)
    const i = isles.find(x => x.name === m.place); if (!i) { bad.push('no ' + m.place); continue; }
    const a = m.start.at, L = Math.hypot(a.x, a.z) || 1;
    for (let d = 0; d <= 9000; d += 100) if (m.id !== 'rival-daybreak' && d < 2500 && heightAt(isles, i.x + a.x - a.x / L * d, i.z + a.z - a.z / L * d) > a.y - 150) bad.push(`${m.name} ${d}`);
  }
  check('nobody begins inside a hill', bad.length === 0, bad.join(' '));
}
check('he speaks at a half and at a fifth, once each, and a big hit skips to the last', talk(0.9, 0) === 0 && talk(0.5, 0) === 1 && talk(0.4, 1) === 1 && talk(0.1, 0) === 2 && talk(0.1, 2) === 2);

// ---- through the page
const el = () => ({ hidden: false, textContent: '', innerHTML: '', style: {}, dataset: {}, attrs: {}, classList: { toggle() {}, add() {}, remove() {} }, firstChild: { textContent: '' }, lastChild: { textContent: '' }, get children() { return this.kids ??= []; }, get firstElementChild() { return this.kids?.[0]; },
  addEventListener(type, fn) { (this.heard ??= {})[type] = fn; }, append(...a) { (this.kids ??= []).push(...a); }, focus() {}, setAttribute(k, v) { this.attrs[k] = v; }, closest() { return this; }, querySelector() { return null; }, querySelectorAll() { return []; } });
const els = new Map(), $ = id => els.get(id) ?? (els.set(id, el()), els.get(id));
globalThis.document = { getElementById: $, querySelector: () => el(), createElement: () => el() };
const { game, emit, on } = await import('../src/game.js'), { install } = await import('../src/missions.js');
const v3 = () => ({ x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }, copy(o) { return this.set(o.x, o.y, o.z); } });
const flight = { pos: v3(), fwd: v3(), heading: 0, speed: 250, levelOut() {} }, kept = new Map(), said = [], ended = [], given = [];
let foe = null, asked = null;
const combat = { player: { pos: flight.pos, fwd: { x: 0, y: 0, z: -1 }, damage: 0, losses: 0, dead: false, ammo: 60, flares: 3 }, get alive() { return foe?.alive ? 1 : 0; }, level: { id: 'normal' }, reset() { foe = null; },
  spawn(n, o) { asked = { with: 'spawn', ...o }; foe = { alive: true, hp: 160, maxHp: 160, turn: 1, kind: 'ace', k: { spoof: 0.45, fire: 0.6 } }; return [foe]; } };
Object.assign(game, { flight, combat, world: {}, rig: {}, ui: { start: el() }, params: new URLSearchParams(''), started: false,
  scenery: { islands: buildIslands().map(s => ({ name: s.name, x: s.x, z: s.z })), setSky() {}, prepareSky() {} }, atmo: { sunDir: { x: 0.5, y: 0.1, z: 0.8 } },
  store: { get: (k, d) => kept.get(k) ?? d, set: (k, v) => kept.set(k, v) }, toast() {}, sound: { say(key) { said.push(key); return true; }, sting() {}, setScene() {}, setMood() {}, beep() {}, click() {}, radio: { queue: [] } },
  progress: { credits: 0, paints: [], get record() { return { owned: { jets: ['sf26'], paints: this.paints } }; }, airframe: { id: 'sf26', short: 'Ashwing', name: 'SF-26 Ashwing', fly: { top: 1, turn: 1, roll: 1, thrust: 1 }, armour: 1, missiles: 60 }, earn(n, w) { this.credits += n; given.push([w, n]); }, owns(k, id) { return this.paints.includes(id); }, give(k, id) { if (k === 'paint') this.paints.push(id); } },
  begin(o) { game.started = true; emit('begin', o); }, end() { if (!game.started) return; game.started = false; emit('end'); } });
install(); on('mission:end', r => ended.push(r));
const M = game.missions, tick = s => { for (let t = 0; t < s && game.started; t += 0.1) emit('tick', 0.1); };
const rows = () => ($('mission-rows').kids ?? []).filter(b => b.dataset.mission?.startsWith('rival-'));
const list = () => { $('mission-rows').kids = []; M.open(); $('mission-rows').kids = []; $('list-flip').heard.click(); };
list();
check('one button turns the list over to the rivals: six rows, the first open, the proving flights after them', rows().length === 6 && !rows()[0].disabled && rows().slice(1).every(b => b.disabled) && $('mission-rows').kids.at(-1).dataset.prove === '1' && $('list-name').textContent === 'Rivals' && $('list-flip').textContent === 'Missions');
check('one still locked cannot be flown', M.start('rival-wren') === false);
const beat = (id, how = 'missile') => {
  said.length = 0; M.start(id); tick(4);
  const F = foe; F.hp = F.maxHp * 0.45; tick(0.3); F.hp = F.maxHp * 0.1; tick(0.3); F.hp = 0; F.alive = false; emit('kill', 0, how, F); tick(8);
  return F;
};
M.start('rival-magpie'); tick(4);
check('an ace of today with his trick and more armour, where the fight has no spawnAce', asked.with === 'spawn' && asked.trick === 'over' && foe.maxHp > 300 && foe.k.spoof > 0.6);
check('his armour is what the readout counts', $('ob-count').textContent === '100%');
combat.player.losses = 1; emit('respawn'); combat.player.losses = 2; tick(1);
check('shot down once he crows; twice, and he has won', said.includes('rvMagpieHit') && ended.at(-1).won === false && ended.at(-1).rival === 'rival-magpie'); tick(8); combat.player.losses = 0;
check('and the debrief says how to beat him', $('db-title').textContent === 'Magpie wins' && $('db-note').textContent === RIVALS[0].trait);
beat('rival-magpie');
check('his words in their order, his own last word and not a stranger\'s', said.filter(k => k.startsWith('rv')).join(' ') === 'rvMagpieIn rvMagpieHalf rvMagpieLast rvMagpieDown' && !said.includes('eAce') && !said.includes('eAceDown'), said.join(' '));
check('beaten: the credits, the paint and the next one\'s name', ended.at(-1).won && given.some(g => g[0] === 'rival' && g[1] === 300) && game.progress.paints.includes('rival-magpie') && /Tollgate will see you now/.test($('db-note').textContent) && /New in the hangar: the Magpie paint/.test($('db-earned').textContent) && $('db-next').textContent === 'Next rival', $('db-note').textContent);
check('no mission is counted as cleared by it', M.campaign.cleared === 0 && M.rivals.beaten === 1);
{ const n = given.length; beat('rival-magpie'); check('beaten again it pays no prize', !given.slice(n).some(g => g[0] === 'rival')); }
let got = null;
combat.spawnAce = o => { got = o; foe = { alive: true, hp: 700, maxHp: 700, kind: 'ace', k: {} }; return foe; };
for (const r of RIVALS.slice(1)) beat(r.id);
check('the fight\'s own named ace is used where it has one', got.name === 'Old Seven' && got.aircraft === 'sf26' && got.trick === 'roll' && got.skill === 5 && got.paint === rivalPaint('rival-oldseven').base && got.armour === 864);
check('all six beaten: nobody left', M.rivals.beaten === 6 && /nobody left/.test($('db-note').textContent) && $('db-next').hidden, $('db-note').textContent);
check('one who comes out of the sun: the jet is pointed at it', (M.start('rival-daybreak'), Math.abs(flight.heading - Math.atan2(-0.5, -0.8)) < 1e-6)); game.end();
list(); check('the list says beaten, with the best time', rows().every(b => !b.disabled && /beaten, best time/.test(b.attrs['aria-label'])));
{ game.progress.paints = []; install(); check('paint won before the hangar could take it is handed over the next time the game starts', game.progress.paints.length === 6); }
console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
