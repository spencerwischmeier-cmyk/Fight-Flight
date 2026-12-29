// Flight school: a first flight of about two and a half minutes that teaches by doing. One thing is asked for at a
// time, and nothing moves on until it has been done: a turn, a loop, the burner, the brake, a look round, the gun, a
// lock and a missile, a missile to shake off, the big map, the special weapon and an order for a wingman. Sundial
// says why (LINES); a card at the top says what to do in a few words, and the control is shown as the thing itself:
// the touch button glows, or the card carries the pad's own symbol, or the key (CUES in src/school-card.js), whichever was used last.
//
// It is an ordinary flight, game.begin({ mode: 'school' }), and uses the fight as it is: practice jets are the
// fight's own with quieter manners (TAME), and the missile is a real one, asked for by the fight's own fair rules.
// Nobody is shot down here: the armour comes back at once. Offered once, the first time a new pilot presses Fly or
// Campaign; always there in How to fly. While it is not on it listens for 'begin' and one press, and nothing else.
import { game as shared, on } from './game.js';
import { PLAYER_TARGET } from './combat.js';
import { installFace } from './school-card.js';

const DEG = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

// What Sundial says (shown as words until they are recorded; then the recordings play by themselves).
export const LINES = {
  scHello: 'Ember One, Sundial. Flight school. One thing at a time.',
  scTurn: 'Tip the jet over on its side, then pull back. That\'s how you turn.',
  scLoop: 'Now a loop. Pull all the way back and keep pulling till you\'re over the top.',
  scBoost: 'Afterburner. Hold it and feel it push.',
  scBrake: 'Now the brake. Slow jets turn tighter.',
  scSnap: 'Go slow, throttle and brake together, stick hard over. The nose snaps around. It\'ll cost you your speed.',
  scLook: 'Take a look around. Good pilots never stop looking.',
  scGun: 'Practice drone ahead. Get in close and put your nose on the ring. The gun fires by itself.',
  scLock: 'The next one\'s farther out. Keep it in front of you. When the box says lock, fire.',
  scWarn: 'This one shoots back, with a practice round. When it says missile, turn hard across it, or drop a flare.',
  scHit: 'That one got you. It\'s just practice, no harm done. Here comes another.',
  scEnough: 'You\'ve got the idea. Turn sooner, and hold it.',
  scShaken: 'Shook it off. Nice.',
  scMap: 'Your radar opens up into a big map. Try it.',
  scSpecial: 'Two together. That\'s a job for your special weapon. Switch to it, then fire.',
  scWing: 'Ember Two\'s on your wing. Send it after that drone.',
  scAgain: 'It\'s in front of you again.',
  scDone: 'That\'s all of it, Ember One. The sky\'s yours.',
};

// A practice jet: it flies straight on, slowly, never dodges and never shoots of its own accord.
const TAME = { brain: 'bomber', evade: false, flareAt: 0, score: 0, bank: 0.5, roll: 1.5, jink: 0, split: 0 };
const REST = 1.3, NAG = 22, TRIES = 3, LAST = 3.4, SURE = 3;          // seconds between two things asked for; before Sundial says it again; practice missiles taken before it moves on; from the last thing done to the last page; and how soon the second press to leave must come

export function installSchool(game = shared, face = installFace(game)) {
  const { combat } = game;
  const S = { on: false, i: -1, t: 0, rest: 0, said: 0, bar: 0, cue: '', took: [], step: null, foes: [], lost: 0, live: false, helped: 0 };
  let offs = [], was = null;

  const say = (key, pri = 5) => { S.said = S.t; game.sound?.say?.(key, { who: 'awacs', text: LINES[key], pri, every: 2, ttl: 6 }); };

  // ---- practice jets
  // Send in n of a kind, `distance` metres off and `right` degrees round from the nose, flying the way the player flies.
  function send(kind, n, distance, right, hp, tame) {
    clearFoes();
    const P = combat.player, G = combat.ground, f = game.flight, h = Math.hypot(f.forward.x, f.forward.z) || 1, x = f.forward.x / h, z = f.forward.z / h;
    const height = clamp(P.pos.y, (G ? G(P.pos.x + x * distance, P.pos.z + z * distance) : 0) + 900, 5200);
    S.foes = combat.spawn(n, { kind, bearing: right, distance, height, hold: 1e6, holdCourse: true });
    for (const e of S.foes) {
      e.k = { ...e.k, ...TAME, ...tame }; e.size = tame.size ?? e.size; e.hp = e.maxHp = hp; e.score = 0;
      e.fwd.set(x, 0, z); e.cx = x; e.cz = z; e.speed = 290 * tame.speed; e.vel.copy(e.fwd).multiplyScalar(e.speed);
    }
    S.lost = 0; S.sent = S.t;
  }
  function clearFoes() { for (const e of S.foes) if (e.alive && !(e.fall > 0)) combat.remove(e); S.foes.length = 0; }
  const foe = () => S.foes.find(e => e.alive) ?? null;
  // Keep it where a beginner can find it: slower when it draws ahead, quicker when it is nearly run into; and when it
  // has been out of reach or out of sight for a while, it is ahead again.
  function keep(near, far, mid, again) {
    const e = foe(), P = combat.player;
    if (!e) return null;
    const d = Math.max(e.dist, 1), front = ((e.pos.x - P.pos.x) * P.fwd.x + (e.pos.y - P.pos.y) * P.fwd.y + (e.pos.z - P.pos.z) * P.fwd.z) / d;
    for (const x of S.foes) x.k.speed = d < near ? 1.15 : d > far ? mid * 0.7 : mid;
    return { e, d, front, gone: lostFor(front < 0.35 || d > 5500 || combat.targetHidden || combat.targetLand, again) };
  }
  function lostFor(bad, again) {
    S.lost = bad ? S.lost + S.dt : Math.max(0, S.lost - S.dt * 2);
    if (S.lost < 6) return false;
    S.lost = 0; again(); if (S.t - S.said > 6) say('scAgain', 4);
    return true;
  }

  // ---- the things to do. begin() sets it up; run(dt, input) says when it is done, and leaves S.bar (0 to 1) and S.cue
  const STEPS = [
    { id: 'turn', name: 'Turn', line: 'scTurn', begin() { S.n = 0; S.h = game.flight.heading; },
      run() {          // a quarter turn, either way (one way: wobbling does not add up)
        const h = game.flight.heading; S.n += wrap(h - S.h); S.h = h;
        S.cue = 'turn'; S.bar = Math.abs(S.n) / (70 * DEG); return S.bar >= 1;
      } },
    { id: 'loop', name: 'Loop', line: 'scLoop', begin() { S.n = 0; S.top = false; S.f = null; S.idle = 0; },
      run(dt) {          // how far the nose has come round toward the jet's own up; over the top; and level again
        const f = game.flight, a = S.f ??= f.forward.clone(), u = S.u ??= f.up.clone(), by = (f.forward.x - a.x) * u.x + (f.forward.y - a.y) * u.y + (f.forward.z - a.z) * u.z;
        S.n += by; a.copy(f.forward); u.copy(f.up);
        S.idle = by > 0.12 * dt ? 0 : S.idle + dt;
        if (S.idle > 1.5 && !S.top) S.n = 0;
        if (f.up.y < -0.4) S.top = true;
        S.cue = 'loop'; S.bar = Math.min(0.98, S.n / (330 * DEG));
        return S.top && S.n > 240 * DEG && f.up.y > 0.3 && f.forward.y > -0.45;
      } },
    { id: 'boost', name: 'Afterburner', line: 'scBoost', begin() { S.n = 0; }, run(dt, i) { if (i.boost > 0.5) S.n += dt; S.cue = 'boost'; S.bar = S.n / 2.2; return S.bar >= 1; } },
    { id: 'brake', name: 'Brake', line: 'scBrake', begin() { S.n = 0; }, run(dt, i) { if (i.brake > 0.5) S.n += dt; S.cue = 'brake'; S.bar = S.n / 1.6; return S.bar >= 1; } },
    // (slow first, then both together: whichever is missing is what the card asks for)
    { id: 'snap', name: 'Snap turn', line: 'scSnap', begin() { S.n = game.flight.snaps ?? 0; },
      run(dt, i) {
        const f = game.flight, slow = f.snapping || (f.speed < (S.cue.startsWith('snap') ? 222 : 200) && !f.stalled);
        S.cue = !slow ? 'slow' : f.assist === false ? 'snapback' : 'snap'; S.bar = slow ? 0.5 + 0.5 * (f.snap ?? 0) : clamp((300 - f.speed) / 190, 0, 0.5);
        return f.snaps === undefined || (f.snaps > S.n && !f.snapping);
      } },
    { id: 'look', name: 'Look round', line: 'scLook', begin() { S.n = 0; S.view = game.rig?.mode; },
      run(dt, i) {
        S.n += Math.hypot(i.lookX, i.lookY) > 0.4 ? dt / 1.4 : i.lookActive ? Math.hypot(i.lookDX, i.lookDY) / 260 : 0;
        S.cue = 'look'; S.bar = S.n; return S.bar >= 1 || (game.rig?.mode !== S.view);
      } },
    { id: 'gun', name: 'Gun', line: 'scGun', begin() { send('drone', 1, 1500, 0, 30, { speed: 0.6, size: 1.3 }); },
      run() {
        const P = combat.player; P.rails[0] = P.rails[1] = combat.now + 0.5;          // (the missiles wait: this is the gun's turn)
        const k = keep(330, 1500, 0.6, () => send('drone', 1, 1500, 0, 30, { speed: 0.6, size: 1.3 }));
        S.cue = 'gun'; if (k) S.bar = clamp((2000 - k.d) / 1500, 0, 0.9);
        return !k;
      } },
    { id: 'lock', name: 'Missile', line: 'scLock', begin() { S.how = ''; send('fighter', 1, 3300, 0, 40, { speed: 0.8 }); },
      run() {
        const again = () => { S.how = ''; send('fighter', 1, 3300, 0, 40, { speed: 0.8 }); }, k = keep(1500, 3600, 0.8, again);
        if (!k) { if (S.how === 'missile') return true; again(); return false; }          // (a gun kill was the last lesson)
        const away = mineOut();
        S.cue = away ? 'fly' : combat.locked ? 'fire' : 'hold'; S.bar = away ? 0.95 : combat.lock * 0.8;
        return false;
      } },
    { id: 'warn', name: 'Dodge', line: 'scWarn', live: true,
      begin() { S.hits = 0; S.away = false; S.side = 40; combat.player.flares = Math.max(combat.player.flares, combat.up?.flareCount ?? 3); shooter(); },
      run(dt) {
        const e = foe(), P = combat.player;
        if (S.away) return true;
        if (!e) { shooter(); return false; }
        const d = e.dist, coming = combat.inbound > 0;
        e.k.speed = d > 3600 ? 1.25 : d < 2300 ? 0.7 : 0.95;
        S.cue = coming ? 'dodge' : 'wait'; S.bar = coming ? 0.6 : 0.15;
        // (it flies beside and points nowhere near: the fight's own rules decide when the shot is a fair one)
        const to = (S.to ??= P.pos.clone()).subVectors(P.pos, e.pos), ok = !coming && S.t - S.sent > 2.5;
        if (ok && combat._ask(e, d, to, true, true, dt)) { combat.threat = null; combat._launch(e.pos, to, e.speed + 40, PLAYER_TARGET, false); S.sent = S.t; }
        else if (!coming && S.t - S.sent > 11) { S.side = -S.side; shooter(); }          // (cloud or land in the way: from the other side)
        return false;
      } },
    { id: 'map', name: 'Radar and map', line: 'scMap', begin() { S.n = 0; }, run(dt) { if (game.hud?.mapUp) S.n += dt; S.cue = 'map'; S.bar = S.n / 0.8; return S.bar >= 1; } },
    { id: 'special', name: 'Special weapon', line: 'scSpecial', begin() { S.fired = 0; pair(); },
      run() {
        const k = keep(1300, 3000, 0.75, pair);
        if (S.fired) { S.cue = 'fly'; S.bar = 0.95; return !k || S.t - S.fired > 9; }
        if (!k) { pair(); return false; }
        const sp = combat.weapon === 'special';
        S.cue = !sp ? 'choose' : combat.sp.locks > 0 || combat.locked ? 'fire' : 'hold'; S.bar = !sp ? 0 : S.cue === 'fire' ? 0.8 : 0.4;
        return false;
      } },
    { id: 'wing', name: 'Wingman', line: 'scWing',
      begin() { combat.setWeapon('standard'); S.sentFriend = 0; const f = combat.spawnFriends(1, { bearing: 110, distance: 210 })[0]; if (f) f.order = 'cover'; send('drone', 1, 2600, 0, 30, { speed: 0.8, size: 1.3 }); },
      run() {
        if (!(combat.friendsAlive > 0)) return true;          // (there is no wingman to be had)
        const k = keep(1500, 3200, 0.8, () => send('drone', 1, 2600, 0, 30, { speed: 0.8, size: 1.3 }));
        if (S.sentFriend) { S.cue = 'fly'; S.bar = 0.95; return !k || S.t - S.sentFriend > 10; }
        if (!k) send('drone', 1, 2600, 0, 30, { speed: 0.8, size: 1.3 });
        S.cue = 'wing'; S.bar = 0; return false;
      } },
  ];
  const pair = () => send('drone', 2, 2700, 0, 30, { speed: 0.75, size: 1.3 });
  const shooter = () => send('fighter', 1, 3000, S.side, 100, { speed: 0.95 });
  function mineOut() { for (const m of combat.missiles) if (m.alive && m.mine && m.target) return true; return false; }

  // ---- one after another
  function next() {
    S.i++; S.step = STEPS[S.i] ?? null; S.bar = 0; S.cue = '';
    if (!S.step) { finish(); return; }
    S.from = S.t; S.live = !!S.step.live; S.step.begin(); say(S.step.line);
  }
  function done() {
    S.took.push([S.step.id, S.t - S.from]);
    S.rest = REST; S.live = false; S.bar = 1; S.cue = 'good';
    combat.threat = null; clearFoes();
    game.sound?.beep?.(880, 0.08, 0.1, 'sine'); game.sound?.beep?.(1320, 0.12, 0.1, 'sine', 0.09); game.haptics?.pulse?.(0.2, 0.2, 80);
  }
  function finish() {
    game.store?.set('school', 'done'); say('scDone', 6);
    S.live = false; S.over = true; S.rest = LAST;
  }
  // (three seconds more in the pilot's own hands while Sundial says so, then the flight ends, and the last page lies over the
  // title screen: no jet flies on by itself behind it)
  function close() {
    leave(); face.end(where => { if (where === 'free') game.begin(); else if (where === 'campaign') document.getElementById('campaign')?.click(); });
  }
  function leave() { game.end(); }

  // On a controller the Leave button cannot be touched: D-pad left does it, twice, for a thumb lands there by accident. (In the
  // fight it changes the special weapon, of which school has only one.)
  let swap = null, sure = -9;
  const padLeave = () => {
    if (!game.controls?.pad) { swap?.(); return; }
    if (S.over) return;
    game.sound?.click?.();
    if (S.t - sure < SURE) { sure = -9; leave(); return; }
    sure = S.t; face.sure(true);
  };

  function tick(dt, input) {
    const P = combat.player;
    S.t += dt; S.dt = dt;
    if (!S.hello) { S.hello = true; say('scHello'); }          // (with the first moment of flight, not over the take-off film)
    // nobody is shot down in school: the armour comes back, and only the practice missile may touch it (never low down, where the sea could)
    if (P.damage > 0) { if ((S.hurt = (S.hurt ?? 0) + dt) > 1.2) { P.damage = 0; S.hurt = 0; } }
    const agl = P.pos.y - Math.max(0, combat.ground?.(P.pos.x, P.pos.z) ?? 0);
    if (!S.live || agl < 450) P.invuln = Math.max(P.invuln, 0.3); else if (P.invuln < 0.35) P.invuln = 0;
    if (P.ammo < 6) P.ammo = 6;
    if (sure > 0 && S.t - sure >= SURE) { sure = -9; face.sure(false); }
    if (S.over) { face.show('done', STEPS.length, STEPS.length, 'All done', 1); if ((S.rest -= dt) <= 0) close(); return; }
    if (S.rest > 0) { if ((S.rest -= dt) <= 0) { S.rest = 0; next(); } }
    else if (P.dead) return;
    else if (S.step.run(dt, input)) done();
    else if (S.t - S.said > NAG) say(S.step.line, 3);
    if (!S.over) face.show(S.cue, S.i + 1, STEPS.length, S.step?.name ?? '', Math.max(0, S.bar));
  }

  // (`from`: the lesson to go on with, from the title's button)
  function start(from) {
    Object.assign(S, { on: true, over: false, i: Math.max(-1, STEPS.findIndex(s => s.id === from) - 1), t: 0, rest: 3.2, said: 0, bar: 0, cue: 'hello', step: null, lost: 0, live: false, hurt: 0, hello: false });
    S.took.length = 0; S.foes = []; S.f = S.u = null;
    game.store?.set('school', game.store.get('school', '') || 'begun');
    if (game.hud) { game.hud.goal = false; game.hud.marks = null; }
    was = combat.special?.id ?? null; combat.setSpecial?.('quartet');          // (the weapon everybody owns; the pilot's own comes back afterwards)
    offs = [
      on('tick', tick),
      on('kill', (left, how, e) => { if (S.foes.includes(e)) S.how = how; }),
      on('special', () => { S.fired ||= S.t; }),
      on('order', kind => { if (kind && S.step?.id === 'wing') { S.sentFriend ||= S.t; } }),
      on('evaded', () => { if (S.step?.id === 'warn' && !S.rest) { S.away = true; say('scShaken'); } }),
      on('hit', (damage, why) => { if (why === 'hit' && S.step?.id === 'warn') { S.sent = S.t; if (++S.hits >= TRIES) { S.away = true; say('scEnough'); } else say('scHit'); } }),
    ];
    const c = game.controls?.on; if (c && c.swap !== padLeave) { swap = c.swap ?? null; c.swap = padLeave; }
    sure = -9; face.open(leave);
  }
  function stop() {
    if (!S.on) return;
    S.on = false; for (const off of offs) off();
    offs = []; S.foes = []; face.hide();
    const c = game.controls?.on; if (c?.swap === padLeave) c.swap = swap;
    if (was) combat.setSpecial?.(was);
    was = null;
  }
  on('begin', opts => { stop(); if (opts?.mode === 'school') start(opts.from); });
  on('end', stop);

  // ---- the offer: once, to somebody who has never flown (not when a test drives the page, unless the address asks: ?school=1)
  const P = game.params, asked = P?.get('school') ?? null, robot = typeof navigator !== 'undefined' && navigator.webdriver;
  const offered = () => asked === '0' || (asked !== '1' && (robot || !!game.store?.get('school', '') || game.store?.get('flown', '0') === '1'));
  face.offer({ offered, begin: () => game.begin({ mode: 'school' }), seen: () => game.store?.set('school', 'offered') });
  return game.school = { get on() { return S.on; }, get step() { return S.step?.id ?? ''; }, get took() { return S.took; }, get cue() { return S.cue; }, steps: STEPS.map(s => s.id), names: STEPS.map(s => s.name), start: () => game.begin({ mode: 'school' }), leave,
    jump(id) { clearFoes(); S.i = STEPS.findIndex(s => s.id === id) - 1; S.rest = 0; next(); } };          // (jump: for the tests, straight to one thing)
}
