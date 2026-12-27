// Flight school flown from take-off to the last page in plain Node, by a pilot who does only what the card asks and
// takes a second or so to do it: the real fight and the real flight model behind a stand-in page. And the rules: it
// waits, nobody is lost, nothing pays, it cleans up after itself, and it is offered once.
// usage: node tools/schooltest.node.mjs [flights, default 6]
import * as THREE from 'three';
import { Flight } from '../src/flight.js';
import { Combat, PLAYER_TARGET } from '../src/combat.js';
import { game, on, emit } from '../src/game.js';
import { installSchool, LINES } from '../src/school.js';
import { CUES, SIGNS, look } from '../src/school-card.js';

let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const seed = n => { Math.random = () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const dt = 1 / 60, flight = new Flight({ pitch: 0 }), kept = new Map(), said = [], hudMap = { mapUp: false };
const combat = new Combat({ jet: { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() }, world: { noise: null, cloudAt: () => 0, cloudBetween: () => 0 }, flight });
combat.onEvent = (n, a, b, c) => emit(n, a, b, c); combat.setLevel('normal');
let clock = 0;          // (the game's clock runs on from one flight to the next)
let offer = null, over = null, asked = false, shows = 0, cards = new Set();
const face = { show(cue, n, of, name, f) { shows++; cards.add(cue); if (!(f >= 0)) throw new Error(`bar ${f} in ${name}`); }, hide() {}, open() {}, sure(on) { asked = on; }, end(then) { over = then; }, offer(o) { offer = o; } };
Object.assign(game, { flight, combat, hud: hudMap, rig: { mode: 'chase' }, params: new URLSearchParams(''), started: false, controls: { on: {}, pad: false }, toast() {},
  store: { get: (k, d) => kept.get(k) ?? d, set: (k, v) => kept.set(k, v) }, sound: { say(k) { said.push(k); return true; }, beep() {}, click() {} },
  begin(o = {}) { if (game.started) return; game.started = true; game.mode = o.mode ?? 'free'; combat.reset(); combat.enabled = game.mode === 'free'; emit('begin', o); },
  end() { if (!game.started) return; game.started = false; combat.reset(); emit('end'); } });
const school = installSchool(game, face);

const inp = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false, lookX: 0, lookY: 0, lookActive: false, lookDX: 0, lookDY: 0 }, v = new THREE.Vector3();
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
// The pilot: `skill` is how hard he turns to the target; with `idle` he does nothing at all.
function fly({ dice = 1, idle = false, most = 420, deaf = '', clumsy = false } = {}) {
  seed(dice); said.length = 0; over = null; hudMap.mapUp = false; combat.setSpecial('cinder');
  flight.pos.set(25600, 1500 + (dice * 313) % 3200, 38400); flight.heading = dice * 0.7 % 6.28;          // (each flight from its own height, its own way)
  flight.pitch = 0; flight.bank = 0; flight.speed = 270; flight._sync();
  game.begin({ mode: 'school' });
  const sure = 1.8 + dice % 4 * 0.6;          // (how firmly this one steers; how soon he does what he is told is in `ready`)
  let now = 0, cueAt = 0, cue = '', lost = 0, hurt = 0, fired = 0;
  while (now < most && !over) {
    now += dt; Object.assign(inp, { x: 0, y: 0, boost: 0, brake: 0, lookX: 0, highG: false });
    if (school.cue !== cue) { cue = school.cue; cueAt = now; }
    const ready = !idle && now - cueAt > (clumsy ? 2.4 + dice % 7 * 0.35 : 0.7 + dice % 5 * 0.3) && school.step !== deaf, t = combat.target;
    hudMap.mapUp = ready && cue === 'map';
    if (cue === 'snap' && !idle) inp.brake = 1;          // (the brake is still down when the card changes: it says to keep it)
    if (ready) {
      if (cue === 'turn') { inp.x = 0.8; inp.y = 0.4; } else if (cue === 'loop') inp.y = 1;
      else if (cue === 'boost') inp.boost = 1; else if (cue === 'brake' || cue === 'slow') inp.brake = 1; else if (cue === 'snap') { inp.brake = inp.boost = inp.x = 1; inp.highG = true; } else if (cue === 'look') inp.lookX = 0.9;
      else if (cue === 'choose') { combat.setWeapon('special'); } else if (cue === 'wing') combat.order('attack');
      else if (cue === 'dodge') { inp.x = 1; inp.y = 1; if (combat.flares < 0) combat.flare(); }
      if (cue === 'fire' && now - fired > 1) { fired = now; combat.fireMissile(); }
    }
    if (!idle && t?.alive && ['gun', 'hold', 'fire', 'fly', 'good', 'choose', 'wing'].includes(cue)) {
      v.copy(t.pos).sub(flight.pos); const d = v.length(), ex = Math.atan2(v.dot(flight.right), v.dot(flight.forward)), ey = Math.asin(clamp(v.dot(flight.up) / d, -1, 1));
      inp.x = clamp(ex * sure, -1, 1); inp.y = clamp(ey * sure, -1, 1);
      if (clumsy) { const w = Math.sin(now * (1.7 + dice % 4 * 0.4)) * 0.25; inp.x = clamp(ex * 1.2 + w, -0.6, 0.6); inp.y = clamp(ey * 1.2 - w * 0.6, -0.5, 0.5); }          // (a timid, wobbling thumb)
    }
    flight.update(dt, inp); if (flight.shift.lengthSq() > 0) combat.shift(flight.shift);
    clock += dt; combat.update(dt, inp, clock); emit('tick', dt, inp, clock);
    if (combat.player.dead) lost++; hurt = Math.max(hurt, combat.player.damage);
  }
  return { now, lost, hurt, took: school.took.map(([id, t]) => `${id} ${t.toFixed(0)}`).join(', '), n: school.took.length };
}

const flights = +(process.argv[2] ?? 6), times = [];
for (let i = 1; i <= flights; i++) {
  const r = fly({ dice: i * 17 }); times.push(r.now);
  check(`flight ${i}: every step done, nobody lost`, r.n === school.steps.length && r.lost === 0 && !!over, `${r.now.toFixed(0)} s: ${r.took}`);
  if (i < flights) game.end();
}
const mean = times.reduce((a, b) => a + b, 0) / times.length;
check('a quick pilot needs a bit over a minute (a beginner about twice that)', mean > 60 && mean < 150, `${mean.toFixed(0)} s on average`);
check('every line said has words, and every line is used', said.every(k => !/^sc[A-Z]/.test(k) || LINES[k]) && ['scHello', 'scTurn', 'scWarn', 'scWing', 'scDone'].every(k => said.includes(k)), [...new Set(said)].join(' '));
if (flights > 2) { game.end(); const t = []; let ok = true; for (let i = 1; i <= 4; i++) { const r = fly({ dice: i * 31, clumsy: true }); t.push(`${r.now.toFixed(0)} s: ${r.took}`); ok &&= r.n === school.steps.length && r.lost === 0 && !!over; if (i < 4) game.end(); } check('a slow, wobbling beginner gets through it too', ok, '\n  ' + t.join('\n  ')); }
check('the last page comes with the flight over: no jet flies on behind it', !game.started && !school.on);
over('title');
{ // a controller has no finger for the Leave button: D-pad left, twice within three seconds
  let swapped = 0; const c = game.controls ??= { on: {} }; c.on ??= {}; c.on.swap = () => swapped++; c.pad = true;
  const own = c.on.swap, step = s => { for (let t = 0; t < s; t += dt) { clock += dt; emit('tick', dt, inp, clock); } };
  game.begin({ mode: 'school' }); step(1); c.on.swap(); const once = game.started && asked; step(3.2); const back = !asked; c.on.swap(); const still = game.started; step(0.5); c.on.swap();
  check('controller: D-pad left asks, a second press leaves, a late one asks again; and it is the weapon button again after', once && back && still && !game.started && c.on.swap === own && !swapped);
  c.pad = false;
}
check('over: back on the title, the sky empty, the special weapon as it was', !game.started && !school.on && combat.alive === 0 && combat.friendsAlive === 0 && combat.special.id === 'cinder', combat.special.id);
check('it is remembered', kept.get('school') === 'done');
{ const before = shows; game.begin({}); for (let i = 0; i < 60; i++) emit('tick', dt, inp, i * dt); check('a free flight afterwards hears nothing of it', shows === before && !school.on); game.end(); }
{ const r = fly({ idle: true, most: 60 }); check('a player who does nothing is waited for (and told again)', school.step === 'turn' && r.n === 0 && said.filter(k => k === 'scTurn').length >= 2, `${school.step}, said ${said.filter(k => k === 'scTurn').length} times`); school.leave(); check('leaving puts everything away', !school.on && !game.started); }
{ const r = fly({ dice: 5, deaf: 'warn', most: 300 }); check('one who never dodges is hit, is not lost, and goes on after three', r.hurt > 0 && r.lost === 0 && r.n === school.steps.length && said.filter(k => k === 'scHit').length <= 2 && said.includes('scEnough'), `damage ${r.hurt}, ${said.filter(k => k === 'scHit').length} + ${said.filter(k => k === 'scEnough').length}`); game.end(); }
// gone on with from the title (hangar-title.js): the greeting, then the lesson it was left at, and on to the next ones
{ said.length = 0; game.begin({ mode: 'school', from: 'gun' }); let first = ''; for (let t = 0; t < 5 && !first; t += dt) { clock += dt; emit('tick', dt, inp, clock); first = school.step; }
  check('gone on with: greeted, then straight to the lesson it was left at', first === 'gun' && said.join() === 'scHello,scGun' && school.names.length === school.steps.length, `${first}: ${said.join()}`); game.end();
  game.begin({ mode: 'school', from: 'no such' }); for (let t = 0; t < 4; t += dt) { clock += dt; emit('tick', dt, inp, clock); } check('...and from the start if there is no such lesson', school.step === 'turn', school.step); game.end(); }
// the offer
kept.clear(); check('offered to a new pilot', offer.offered() === false); offer.seen(); check('...once', offer.offered() === true);
kept.clear(); kept.set('flown', '1'); check('not to one who has flown already', offer.offered() === true);
// the card's words
const bad = [];
for (const [id, c] of Object.entries(CUES)) for (const who of ['touch', 'pad', 'keys']) { const x = look(id, who); if (!x.words || x.words.length > 28 || (who !== 'touch' && x.glow.length) || (who === 'pad' && /kbd/.test(x.keys))) bad.push(`${id}/${who}`); }
check('every cue has words for touch, controller and keys, short enough for one line', !bad.length && [...cards].every(c => !c || CUES[c]), bad.join(' '));
check('the pad is shown by its symbols', ['ls', 'rs', 'r2', 'l2', 'circle', 'square', 'right', 'down', 'touchpad'].every(k => /<svg/.test(SIGNS[k])));
console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0);
