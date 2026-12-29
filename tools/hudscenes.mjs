// The worst moments of a fight, staged for a look at the display: used in the real page (tools/hudlook.mjs chrome) and in
// plain Node (tools/hudlook.mjs). Each is given `s`: { combat, flight, hud, local(right, up, ahead), radio, toast, goal,
// player } and puts the enemies, words and missiles where they were at the worst of it. The player has not moved.
const DEG = Math.PI / 180;
export const PLACE = { pos: [25600, 2600, 38400], hdg: -20 };

// a jet of a kind at a place, flying `turn` degrees off the player's own heading
function put(s, kind, at, turn = 180, more = {}) {
  const [e] = s.combat.spawn(1, { kind, hold: 0 });
  if (!e) return null;
  e.pos.copy(s.local(...at)); e.fwd.copy(s.flight.forward).applyAxisAngle(s.up, turn * DEG); e.vel.copy(e.fwd).multiplyScalar(e.speed); e.dist = e.pos.distanceTo(s.flight.pos);
  return Object.assign(e, more);
}
const missile = (s, at, speed = 700) => s.combat._launch(s.local(...at), s.flight.pos.clone().sub(s.local(...at)).normalize(), speed, s.player, false);
const choose = (s, e, lock) => { s.combat.target = e; s.combat.lock = lock; s.combat.locked = lock >= 1; };

function gorge(s, open) {
  const H = s.combat.hideout, f = s.flight; s.combat.spawnHideout({ gorge: s.gorge, calm: true, radio: false });
  if (!H.on) return;
  const d = H.L.dock, c = Math.cos(d.heading), n = Math.sin(d.heading), at = [30, 190, -1300];
  f.pos.set(d.x + at[0] * c + at[2] * n, at[1], d.z - at[0] * n + at[2] * c); f.heading = d.heading + Math.PI; f.pitch = -6 * DEG; f.bank = 0; f._sync(); H.update(1 / 60);
  if (open) { H.open(); H.hold = 'auto'; H.gate = 1; H.t = 5; }
  s.after = () => choose(s, H.posts.find(p => p.e?.alive && p.e.on)?.e ?? null, 0.4); s.goal('Sink the ship in the yard', '');
}

export const SCENES = {
  // a wave of eight with a jammer and a gunship, a friend in among them, one of them locked, a missile on its way in
  wave(s) {
    const t = put(s, 'fighter', [120, 60, 1500], 160);
    put(s, 'fighter', [260, 120, 1700], 150); put(s, 'fighter', [-300, 40, 2300], 200); put(s, 'ace', [380, -90, 1900], 90); put(s, 'heavy', [-700, 200, 4200], 170);
    s.combat.jammer = put(s, 'jammer', [500, 420, 5200], 180); put(s, 'gunship', [-250, -420, 2600], 80); put(s, 'fighter', [-2500, 100, -900]); put(s, 'drone', [1900, 300, -2600]);
    s.friend?.([-520, 140, 1500]);
    choose(s, t, 1); missile(s, [-900, 200, -1100]);
    s.goal('Clear the sky over the relay', '4 of 9'); s.toast('Destroyed', 'good');
    s.radio('enemy', 'Enemy pilot', 'He is on me, I cannot shake him. Somebody get him off my tail!');
  },
  // free flight: two calls at once, one on either side (src/calls.js); and riding behind a missile (hud.ride): on the way, close, and struck
  two(s) {
    const at = (x, z, word) => { const p = s.local(x, 0, z); return { x: p.x, y: 2700, z: p.z, word }; };
    s.free = true; s.marks = [at(-2300, 5600, 'DUEL'), at(2300, 5600, 'BOMBER')]; s.marks[1].held = 0.7; s.toast('Duel left, bomber right. Turn to one', 'info'); s.radio('awacs', 'Sundial', 'I\'ve got two calls, Ember One. Take whichever one you want.');
  },
  chase(s) { s.free = true; const e = put(s, 'fighter', [60, -240, 3600], 12); e.k = { ...e.k, tag: 'COURIER', close: 2500 }; s.after = () => { choose(s, e, 0); s.combat.targetJammed = true; }; s.toast('A courier, running for home. Catch him', 'info'); },
  ride1(s) { s.free = true; const pos = s.local(60, 40, 1900); s.ride = (cam, t) => s.hud.ride({ pos, dist: 1900, secs: 2.9, left: 0.7, name: 'ACE', word: '', since: 0, tip: 'Let go to come back' }, cam, t); },
  ride2(s) { s.free = true; const pos = s.local(20, 10, 210); s.ride = (cam, t) => s.hud.ride({ pos, dist: 210, secs: 0.3, left: 0.1, name: '', word: '', since: 0, tip: '' }, cam, t); },
  ride3(s) { s.free = true; const pos = s.local(20, 10, 210); s.ride = (cam, t) => s.hud.ride({ pos, dist: 0, secs: 0, left: 0, name: '', word: 'DOWN', since: 0.6, tip: '' }, cam, t); },
  // a missile two seconds off, and in its last moment, with the hooks that close on the warning (src/warning.js); and the words as it has missed him (src/shave.js)
  hooks1(s) { s.free = true; const t = put(s, 'fighter', [500, 200, 2600], 150); choose(s, t, 0.4); missile(s, [-500, 120, -900]); s.after = () => { for (const m of s.combat.missiles) if (m.alive) m.eta = 1.9; }; },
  hooks2(s) { s.free = true; const t = put(s, 'fighter', [500, 200, 2600], 150); choose(s, t, 0.4); missile(s, [-160, 40, -240]); s.after = () => { for (const m of s.combat.missiles) if (m.alive) m.eta = 0.5; }; },
  missed(s) { s.free = true; const t = put(s, 'fighter', [500, 200, 2600], 150); choose(s, t, 0.4); missile(s, [-30, 14, 20]); s.after = () => { const m = s.combat.missiles.find(x => x.alive), S = s.combat.shave; m.eta = 0.3; m.dir.copy(s.flight.forward); S.lost(m, 'flare'); s.combat.player.flares = 2; m.target = null; S.step(1 / 60); s.combat.threat = null; S.t = 9; }; },
  // somebody settled behind him, before any lock
  onyou(s) {
    const t = put(s, 'fighter', [500, 200, 2600], 150); put(s, 'fighter', [-260, 90, -800], 0); choose(s, t, 0.4); s.hud._six.t = 1; s.after = () => { s.combat.threat = null; };
    s.goal('Clear the sky over the relay', '6 of 9');
  },
  // close behind one with the gun, its armour nearly gone, as the third in a row goes down beyond it; round after a snap turn
  gunkill(s) {
    const t = put(s, 'fighter', [40, 24, 520], 12), a = put(s, 'fighter', [-230, 60, 1500], 60), b = put(s, 'fighter', [330, 150, 2300], 200); put(s, 'fighter', [-900, 300, 3600], 90);
    s.after = () => { choose(s, t, 0.5); const C = s.combat; C.chain = 1; C.chainAt = C.now; C._kill(a, 'missile'); C._kill(b, 'missile'); t.hp = 32; C.emit('gunhit', t.pos.clone(), t); s.flight.snap = 1; };
    s.goal('Clear the sky over the relay', '6 of 9');
  },
  // guns at the player from three sides: a gunship behind and left, a ship below and right, a bomber ahead; and a missile from dead astern
  guns(s) {
    const k = { gunSpread: 0.02, gunSpeed: 900, gunRange: 2000, gunHit: 2 }, from = [[-900, 200, -700], [800, -500, -300], [150, 90, 900]];
    put(s, 'heavy', from[2], 0); put(s, 'gunship', from[0], 40);
    missile(s, [0, 40, -1500]);
    s.after = () => { choose(s, null, 0); for (const at of from) { s.combat.foeGunT = 0; s.combat._foeRound(s.local(...at), k); } };
    s.goal('Clear the sky over the relay', '4 of 9'); s.toast('Guns on you', 'bad');
  },
  // the Nightwharf across the bows, its escorts about it, one part chosen
  fortress(s) {
    const p = s.local(200, 80, 3300);
    s.combat.spawnFortress({ x: p.x, y: p.y, z: p.z, heading: 95, calm: true, radio: false }); s.combat.fortress.update(1 / 60);
    put(s, 'fighter', [-500, 260, 2400], 120); put(s, 'fighter', [700, 200, 2700], 200); put(s, 'drone', [-300, -150, 1900]); put(s, 'drone', [150, 330, 2100]);
    s.after = () => choose(s, s.combat.fortress.slots.find(e => e.alive && e.on) ?? null, 0.6);
    s.goal('Break the Nightwharf', '3 of 8 engines');
    s.radio('awacs', 'Sundial', 'Two engines down on her port side. Keep at them, Ember One, she is losing height.');
  },
  // the same ship from close by, a wingman after one of her escorts
  boss(s) {
    const p = s.local(60, -60, 1250);
    s.combat.spawnFortress({ x: p.x, y: p.y, z: p.z, heading: 95, calm: true, radio: false }); s.combat.fortress.update(1 / 60);
    const e = put(s, 'fighter', [-420, 260, 1500], 120); s.friend?.([-300, 60, 700]); if (s.combat.friends[0]) s.combat.friends[0].target = e; s.combat.friendsUp = 1;
    s.after = () => choose(s, s.combat.fortress.slots.find(e => e.alive && e.on && e.fort.kind === 'engine') ?? null, 0.6);
    s.goal('Break the Nightwharf', '3 of 8 engines');
  },
  // the Ironwake from ahead of her bow
  cruiser(s) {
    const p = s.local(80, 0, 2300);
    s.combat.spawnCruiser({ x: p.x, z: p.z, heading: 60, calm: true, radio: false }); s.combat.cruiser.update(1 / 60); s.flight.pos.y = 700; s.flight.pitch = -14 * DEG; s.flight._sync();
    s.after = () => choose(s, null, 0); s.goal('Sink the Ironwake', '2 of 6');
  },
  // up the gorge to the hidden yard, its gates shut and three posts to go; `gates` the same with them open
  hideout(s) { gorge(s, false); },
  gates(s) { gorge(s, true); },
  // mission 8's transports with raiders among them
  convoy(s) {
    for (const [at, i] of [[[-160, -30, 700], 0], [[60, 10, 950], 1], [[260, 30, 1200], 2], [[-60, 60, 1500], 3]]) s.friend?.(at, 'transport', i);
    const t = put(s, 'fighter', [90, 90, 1900], 20); put(s, 'fighter', [-420, 160, 2100], 60); put(s, 'heavy', [900, 120, 3900], 200); put(s, 'fighter', [-1500, 0, 600]);
    choose(s, t, 0.5);
    s.goal('Bring the transports home', '4 of 4'); s.toast('Lantern 2 is hit: heading home', 'info');
    s.radio('wing', 'Lantern 2', 'We are losing the left engine. Stay close to us, please.');
  },
  // three sites and two ships low over the sea, a missile battery that has the player locked, and a missile from ahead
  ground(s) {
    const L = s.local, d = (x, z) => { const p = L(x, 0, z); return { x: p.x, z: p.z }; };
    s.combat.spawnSites([{ kind: 'gun', ...d(-600, 4200) }, { kind: 'missile', ...d(300, 4700) }, { kind: 'radar', ...d(700, 5200) }, { kind: 'fuel', ...d(150, 5400) }]);
    s.combat.spawnShips([{ kind: 'escort', ...d(-1500, 5000), heading: 30 }, { kind: 'cargo', ...d(-1900, 6000), heading: 30 }]);
    put(s, 'fighter', [500, 300, 2600]);
    const t = s.combat.enemies.find(e => e.alive && e.site && e.kind === 'missile'); choose(s, t, 0.3);
    missile(s, [250, -300, 2300]); s.combat.player.damage = 68; s.combat.player.flares = 0;
    s.goal('Knock out the radar post', '1 of 3'); s.toast('Missile battery destroyed', 'good');
    s.radio('awacs', 'Sundial', 'Missile battery is up. Break across it.');
  },
};
