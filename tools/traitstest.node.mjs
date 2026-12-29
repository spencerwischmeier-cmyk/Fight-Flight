// The frame of the aircraft's traits (src/traits.js) and every trait there is, through everything that can happen to a flight, in plain Node: begun, begun again, ended, at work as he is shot down, as he lands, as a film runs;
// another aircraft chosen; a trait whose script comes late; Easy, Normal and Hard; a world that comes round; nothing left behind and nothing made in flight.
// usage: node tools/traitstest.node.mjs [trait id, ...]
import * as THREE from 'three';
import { setup, step, seed, pilot } from './pilotwatch.node.mjs';
import { Traits, TRAIT_IDS, installTraits, wantTrait, giveTrait, hasButton } from '../src/traits.js';
import { AIRFRAMES } from '../src/airframes.js';
import { PLAYER_TARGET } from '../src/combat.js';
let fails = 0; const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const wrong = [], was = console.error; console.error = (...a) => { wrong.push(a.map(x => x?.stack ?? String(x)).join(' ').slice(0, 400)); };
const only = process.argv.slice(2), dt = 1 / 60;
// a small game round a real fight and a real flight
function table(row, level = 'normal', id = row?.id ?? 'none') {
  const F = setup(level, [3000, 3000, 9000]), hear = {}, news = [], heard = [], toasts = [], on = (n, f) => (hear[n] ??= []).push(f), emit = (n, ...a) => { news.push([n, ...a]); for (const f of hear[n] ?? []) f(...a); };
  const kept = new Map(), controls = { on: {}, pad: true, held() {} }, plane = { id, trait: row }, scene = new THREE.Scene();
  const G = { combat: F.combat, flight: F.flight, jet: { scene, model: { anchors: {}, size: { span: 12, length: 17 } }, group: new THREE.Group() }, controls, store: { get: (k, d) => kept.get(k) ?? d, set: (k, v) => kept.set(k, v) }, progress: { flying: plane }, started: false, paused: false, mode: 'free',
    sound: { play: (n, o) => { heard.push(n); return { src: { playbackRate: { value: 1 } }, gain: { gain: { value: 1, setTargetAtTime() {} } } }; }, click() {} }, haptics: { pulse() {} }, rig: { knock() {}, punch() {}, mode: 'chase' }, toast: t => toasts.push(t), takeoff: { on: false }, landing: { on: false }, boss: { filming: false } };
  F.combat.onToast = t => toasts.push(t); const say = F.combat.onEvent; F.combat.onEvent = (n, ...a) => { say(n, ...a); emit(n, ...a); };
  const T = installTraits(G, on, emit), S = { G, F, T, news, heard, toasts, emit, plane, scene, controls };
  S.begin = (mode = 'free') => { G.started = true; G.mode = mode; F.combat.reset(); F.combat.enabled = false; emit('begin', { mode }); };
  S.end = () => { G.started = false; F.combat.reset(); emit('end'); };
  S.run = (secs, each) => { for (let i = 0; i < secs * 60; i++) { each?.(i); step(F); emit('tick', dt, F.inp, F.now); } };
  return S;
}
const settle = async () => { for (let i = 0; i < 6; i++) await new Promise(r => setTimeout(r, 0)); };
// ---- the frame itself, on made-up traits
if (!only.length) {
  const calls = [], made = how => T => ({ build() { calls.push('build'); }, gone() { calls.push('gone'); }, begin() { calls.push('begin'); }, end() { calls.push('end'); }, press() { calls.push('press'); return made.no ? false : undefined; }, release() { calls.push('release'); }, stop(w) { calls.push('stop ' + w); }, tick() {}, shift() { calls.push('shift'); }, get slow() { return made.slow ?? 1; } });
  for (const h of ['press', 'hold', 'self']) giveTrait('try-' + h, made(h));
  const P = { id: 'try-press', word: 'Try', say: 'Try it.', how: 'press', lasts: 2, back: 10 }, H = { id: 'try-hold', word: 'Hold', say: 'Hold it.', how: 'hold', lasts: 4, back: 8 }, Z = { id: 'try-self', word: 'Self', say: 'By itself.', how: 'self' }, press = S => { S.controls.on.trait(true); S.controls.on.trait(false); };
  { const S = table(P); await settle(); calls.length = 0; S.begin(); S.run(0.1); check('ready as a flight begins', S.T.state === 'ready' && S.T.button && S.controls.trait === true); press(S); S.run(1.9); const mid = S.T.state; S.run(0.3); check('a press works for its time, then it comes back', mid === 'on' && S.T.state === 'back' && calls.includes('stop time'), calls.join(' '));
    press(S); check('pressed too early: nothing but a word', S.T.state === 'back' && S.toasts.at(-1) === 'Try: 10 s', S.toasts.at(-1)); let n = 0; S.run(10, () => { if (S.T.state === 'back') n++; }); check('ready again `back` after it stopped', S.T.state === 'ready' && Math.abs(n / 60 - 9.8) < 0.3, `${(n / 60).toFixed(1)} s more`);
    press(S); S.run(0.5); S.G.landing.on = true; S.emit('landing:begin'); check('a landing ends it', !S.T.on && calls.at(-1) === 'stop landing'); press(S); check('...and none can be begun there', !S.T.on); S.G.landing.on = false;
    S.run(11); press(S); S.run(0.2); S.emit('down'); check('shot down: over', !S.T.on && calls.at(-1) === 'stop down'); S.run(11); press(S); S.begin(); check('begun again: over, cleaned up, ready', S.T.state === 'ready' && calls.slice(-3).join() === 'stop end,end,begin', calls.slice(-3).join());
    press(S); S.end(); check('ended: over and nothing here any more', S.T.state === 'none' && calls.slice(-2).join() === 'stop end,end'); S.begin('school'); check('none in flight school', S.T.state === 'none' && !S.controls.trait); S.begin('proving'); check('none on the proving courses', S.T.state === 'none'); S.begin('mission'); check('there in a mission', S.T.state === 'ready');
    made.no = true; press(S); check('nothing to do: nothing spent', S.T.state === 'ready' && !S.T.on); made.no = false;
    S.F.flight.shift.set(65536, 0, 0); S.T.tick(dt); S.F.flight.shift.set(0, 0, 0); check('it is told when the world comes round', calls.includes('shift'));
    S.plane.trait = null; S.end(); S.emit('progress:change'); await settle(); S.begin(); check('another aircraft without one: gone from the sky, the stick\'s click free again', calls.includes('gone') && S.T.state === 'none' && S.controls.trait === false); }
  { const backs = {}; for (const l of ['easy', 'normal', 'hard']) { const S = table(P, l); await settle(); S.begin(); backs[l] = S.T.back; } check('shorter to wait on Easy, longer on Hard', backs.easy === 8 && backs.normal === 10 && backs.hard === 12.5, JSON.stringify(backs)); }
  { const S = table({ ...P, hard: { back: 11, lasts: 1 } }, 'hard'); await settle(); S.begin(); check('or as the row says for that level', S.T.back === 11 && S.T.lasts === 1); }
  { const S = table({ ...P, store: 3, lasts: 0 }); await settle(); S.begin(); S.T.full = 3; press(S); press(S); press(S); check('a store of three: three presses', S.T.used === 3 && S.T.state === 'back'); S.run(10.2); check('...and one is back after `back`', S.T.state === 'ready' && S.T.fill > 0.3 && S.T.fill < 0.4, S.T.fill.toFixed(2)); }
  { const S = table(H); await settle(); S.begin(); S.controls.on.trait(true); S.run(1); const on = S.T.on, f1 = S.T.fill; S.controls.on.trait(false); check('held: at work while it is held, and it drains', on && !S.T.on && Math.abs(f1 - 0.75) < 0.02, f1.toFixed(2)); S.controls.on.trait(true); S.run(4); check('held till it is dry: over by itself', !S.T.on && S.T.dry); S.controls.on.trait(false); S.controls.on.trait(true); check('dry: not at once again', !S.T.on); S.controls.on.trait(false); S.run(2.2); S.controls.on.trait(true); check('...but with a quarter back', S.T.on); S.emit('pause', true); check('the pause lets go of it', !S.T.on); }
  { made.slow = 0.4; const S = table(H); await settle(); S.begin(); S.controls.on.trait(true); let n = 0; for (; n < 2000 && S.T.on; n++) S.T.tick(dt * S.T.slow); check('time slowed: it lasts as long by his own clock', Math.abs(n / 60 - 4) < 0.1, `${(n / 60).toFixed(2)} s`); check('and time is itself again', S.T.slow === 1); made.slow = 1; }
  { const S = table(Z); await settle(); S.begin(); check('one that works by itself: no button, the readouts have it', S.T.here && !S.T.button && S.controls.trait === false && S.T.state === 'ready' && S.T.fill === 1); }
  { let come; const late = new Promise(r => { come = r; }); const S = table({ ...P }); S.plane.trait = P; S.begin(); await settle(); check('its script came after the flight had begun: there all the same', S.T.state === 'ready'); come?.(); await late; }
  { const S = table(P); await settle(); S.run(0.1); S.begin(); S.run(10.5); check('the first flight\'s hint: what it does, then with what', S.toasts.includes('Try it.') && S.toasts.some(t => /^Try: click the right stick/.test(t)), S.toasts.join(' | ')); S.toasts.length = 0; S.begin(); S.run(11); check('...once', !S.toasts.length); }
}
// ---- every trait there is, on every level
const rows = AIRFRAMES.filter(a => a.trait && TRAIT_IDS.includes(a.id) && (!only.length || only.includes(a.id)));
for (const a of rows) {
  const r = a.trait, t = `${a.short}, ${r.word}`; check(`${t}: its row is whole`, /^[A-Z ]{3,9}$/.test(r.word) && r.say?.length > 12 && r.say.length <= 90 && ['press', 'hold', 'self'].includes(r.how), r.say);
  check(`${t}: its script comes, with its numbers`, !!(await wantTrait(a.id))?.default && !!(await wantTrait(a.id)).numbers);
  for (const level of ['easy', 'normal', 'hard']) {
    seed(7); const S = table(r, level, a.id); await settle(); S.G.jet.model = { anchors: { trait: [[0, 0, -8], [5, 0, 2], [-5, 0, 2]], flames: [new THREE.Vector3(0, 0, 8)] }, size: { span: 12, length: 17 } }; const base = S.scene.children.length; wrong.length = 0; S.begin();
    // a small war round him: four fighters, a missile on its way every four seconds, the button pressed whenever it will
    const c = S.F.combat; let uses = 0, at = 0, made0 = 0; const war = secs => S.run(secs, i => {
      if (i % 240 === 30 && !c.player.dead) { const f = S.F.flight, p = f.pos.clone().addScaledVector(f.forward, -1800).addScaledVector(f.right, i % 480 ? 900 : -900); c._launch(p, f.pos.clone().sub(p).normalize(), 500, PLAYER_TARGET, false); }
      if (i % 600 === 1) c.spawn(4 - Math.min(4, c.alive), { bearing: 20, distance: 2200 }); pilot(S.F); if (hasButton(r) && i - at > 40) { at = i; const was = S.T.used; S.controls.on.trait(true); if (r.how !== 'hold') S.controls.on.trait(false); if (S.T.used > was) uses++; } if (r.how === 'hold' && i - at === 30) S.controls.on.trait(false);
      if (i % 30 === 0) { const S2 = { add() {}, streak() {}, seen: () => true }; c.trait.glow(S2, S.F.flight.pos, S.F.now); }
    });
    war(45); check(`${t}, ${level}: 45 s of a fight`, !wrong.length && (r.how === 'self' || uses > 0), `${uses} times, ${c.player.kills} down, ${c.player.damage}% hurt${wrong.length ? ': ' + wrong[0] : ''}`);
    made0 = S.scene.children.length; check(`${t}, ${level}: nothing put into the scene in flight`, made0 === base, `${base} to ${made0}`);
    if (hasButton(r)) { S.T.full = 1; S.T.down = false; S.controls.on.trait(true); } c._hurt(200, 'hit'); S.run(1); check(`${t}, ${level}: shot down while it works`, !S.T.on && S.T.slow === 1 && !(S.F.flight.trait > 0) && !wrong.length, wrong[0] ?? ''); S.run(4); check(`${t}, ${level}: back in the fight, and there again`, S.T.here && !c.player.dead);
    S.end(); check(`${t}, ${level}: ended, nothing left behind`, S.T.slow === 1 && !(S.F.flight.trait > 0) && c.friendsAlive === 0 && !wrong.length && Object.keys(S.F.flight.tune).every(k => Number.isFinite(S.F.flight.tune[k])), wrong[0] ?? '');
    S.plane.trait = null; S.emit('progress:change'); await settle(); check(`${t}, ${level}: another aircraft chosen: its shapes are gone`, S.scene.children.every(x => !x.userData.trait) && !S.T.kit);
  }
}
if (!only.length) check('nothing was thrown', !wrong.length, wrong.slice(0, 2).join(' | '));
console.error = was; console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0);
