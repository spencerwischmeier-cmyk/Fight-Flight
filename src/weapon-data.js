// The arsenal's numbers and rules: the special weapons, the kinds of enemy, the difficulty levels, and what a wave
// of free flight is made of. Nothing here touches the page or the 3D scene, so plain Node can test it
// (tools/weapontest.node.mjs). The fight itself (combat.js) reads these tables.
const DEG = Math.PI / 180;

// The standard missile lives in combat.js (MSL). The jet carries one special weapon beside it, with its own rounds.
//   lock      'multi' several jets at once, 'single' the chosen target only, 'none' unguided; 'ground' the circle on
//             the ground, 'beam' whoever is nearest the nose (neither of these two locks)
//   targets   how many jets one press can go after
//   range     metres: how far off a jet can be locked (for rockets, about how far they fly)
//   cone      how far off the nose a jet may sit for a lock to start; keep: how far before a lock is lost
//   time      seconds to lock one jet
//   speed, turn, seek, life, fuse   how the round flies: top speed (m/s), turn rate, how far off its nose the
//             seeker sees, seconds of flight, and how close (m) counts as a hit
//   damage    armour taken off by one hit (a fighter has 100; the standard missile takes 60)
//   reload    seconds before the next press; carried: rounds at take-off
//   burst, every   rounds that leave on one press, and the seconds between them
//   about, hint    what it is for, in a sentence (for the hangar) and in a few words (for the notice when it is picked)
//   shape     which of the three missile shapes it is drawn from: 'short', 'long' or 'rocket' (src/enemy-shapes.js)
export const SPECIALS = {
  // locks up to four jets in front and sends one missile after each: the answer to a swarm. With one or two locked it
  // sends two after each (round 11: one at a time it was slower than the standard missile at everything but drones)
  quartet: {
    id: 'quartet', name: 'Quartet', shape: 'short', about: 'Locks four at once, a missile for each. Best for groups, helicopters and winged missiles.', hint: 'locks four at once',
    lock: 'multi', targets: 4, range: 4200, cone: 30 * DEG, keep: 42 * DEG, time: 0.6,
    speed: 940, turn: 62 * DEG, seek: 58 * DEG, life: 7, fuse: 28, damage: 60, reload: 6, carried: 16, burst: 4, every: 0.1,
  },
  // one fast missile for one jet a long way off; it turns too wide to be much use up close
  sunlance: {
    id: 'sunlance', name: 'Sunlance', shape: 'long', about: 'One fast missile from far out. Best for a lone jet, a ship or a site before it can reach you.', hint: 'long range, one jet',
    lock: 'single', targets: 1, range: 9000, cone: 12 * DEG, keep: 20 * DEG, time: 1.5,
    speed: 1500, turn: 40 * DEG, seek: 42 * DEG, life: 9, fuse: 30, damage: 120, reload: 5, carried: 6, burst: 1, every: 0,
  },
  // six unguided rockets straight ahead: no lock, no warning for the other side, deadly up close
  cinder: {
    id: 'cinder', name: 'Cinder', shape: 'rocket', about: 'Six unguided rockets, straight ahead. Best up close, on bombers and gunships.', hint: 'six rockets, no lock',
    lock: 'none', targets: 0, range: 2200, cone: 0, keep: 0, time: 0,
    speed: 900, turn: 0, seek: 0, life: 2.6, fuse: 26, damage: 50, reload: 3.5, carried: 36, burst: 6, every: 0.07,
    spread: 1.1 * DEG,       // how far each rocket strays from the line
    assist: 4.5 * DEG,       // a jet this close to the nose has the burst laid ahead of it, the way the gun is
  },
  // (round 10; how the next two work: src/new-weapons.js)
  // a glide bomb for things on the sea and the ground: it goes for the one nearest the middle of a circle shown ahead
  millstone: {
    id: 'millstone', name: 'Millstone', shape: 'long', about: 'A glide bomb for ships, cruisers, submarines and ground targets. The circle ahead shows which.', hint: 'for ships and sites',
    lock: 'ground', targets: 1, range: 8000, cone: 0, keep: 0, time: 0,
    speed: 480, turn: 46 * DEG, seek: 180 * DEG, life: 40, fuse: 26, damage: 440, reload: 4, carried: 8, burst: 1, every: 0,
    near: 1400, glide: 3.6,          // the circle's middle is this far ahead (m), and so much further for every metre of height
    circle: 700,                     // how wide it looks for something (m, from the middle)
    splash: 200, splashHit: 150,     // what is within `splash` metres of the blast takes up to splashHit
  },
  // a beam: a second on one target burns through it. Nothing shakes it off, and then it has to cool
  noonfire: {
    id: 'noonfire', name: 'Noonfire', shape: 'short', about: 'A beam no flare can fool. Hold your nose on one for a second. Best for aces, gunships and bombers.', hint: 'hold your nose on it',
    lock: 'beam', targets: 1, range: 2600, cone: 8 * DEG, keep: 11 * DEG, time: 0,
    speed: 0, turn: 0, seek: 0, life: 0, fuse: 0, damage: 150, reload: 11, carried: 8, burst: 1, every: 0,
    burn: 3, through: 1.25,             // seconds one press lasts; seconds on one target until it is through
    after: 100,                      // armour a second it takes off once it is
  },
};

// Kinds of enemy. 'fighter' is the jet the game has always had: every number that multiplies is 1.
//   armour    hit points on Normal
//   speed, turn   multiply the fighter's speed and turn rate
//   size, tint    how big a target it is, for hits, the display's boxes and spacing (each kind's shape is drawn at
//             its own true size, whatever this says); tint is no longer used: the paint is in the shapes now
//   brain     'dogfight' hunts the player; 'bomber' holds its course and leaves the fighting to others
//   fire      multiplies the wait between its missiles (0: it carries none); hold: the same for its first shot
//   fireRange, fireCone   how far off and how far off its nose the player may be when it fires
//   evade     does it break away from a missile; flareAt: how close (m) a missile gets before the flares start,
//             flareEvery: seconds between them; spoof: the chance its flares pull a missile off
//   score     what shooting one down is worth
//   bank, roll    how far it leans into a turn at most (radians) and how briskly it rolls (bigger is quicker)
//   burner    does its engine have an afterburner (the flame shows when it speeds up or breaks away)
//   pieces    how many scraps come off one that is shot down (how it ends: src/ends.js)
// (every kind has every field, empty where it has no use for it: things made alike are read without making garbage)
const alike = T => { const all = [...new Set(Object.values(T).flatMap(k => Object.keys(k)))]; for (const id in T) { const k = {}; for (const f of all) k[f] = T[id][f]; T[id] = k; } return T; };
export const KINDS = alike({
  fighter: {
    id: 'fighter', name: 'Fighter', many: 'fighters', tag: '', armour: 100, speed: 1, turn: 1, size: 1, tint: [1, 1, 1], gap: 1,
    brain: 'dogfight', fire: 1, hold: 1, fireRange: 3800, fireCone: 15 * DEG, evade: true, flareAt: 1500, flareEvery: 0.35, spoof: 0.3, score: 100,
    bank: 1.4, roll: 3.2, burner: true, pieces: 5,
  },
  // the other side's best: tougher, quicker, fires sooner and from further out, throws more flares; dark red paint
  ace: {
    id: 'ace', name: 'Ace', many: 'aces', tag: 'ACE', armour: 160, speed: 1.12, turn: 1.3, size: 1.05, tint: [0.92, 0.2, 0.2], gap: 1.3,
    brain: 'dogfight', fire: 0.6, hold: 0.6, fireRange: 4400, fireCone: 19 * DEG, evade: true, flareAt: 2000, flareEvery: 0.25, spoof: 0.45, score: 300,
    jink: 1.35,              // it breaks across a lock that is building, turning this much harder while it does
    placed: 0.6,             // it holds its fire while the player's nose is on it (within about 53 degrees): it shoots from the side or behind
    bank: 1.48, roll: 4.2, burner: true, pieces: 6,
    shade: 0.8,              // its paint is drawn this much darker (dark red, not pink, under a noon sun)
  },
  // a bomber: big, slow and thickly armoured. It does not fight back, it just keeps coming.
  heavy: {
    id: 'heavy', name: 'Heavy', many: 'heavies', tag: 'HEAVY', armour: 300, speed: 0.72, turn: 0.4, size: 2.1, tint: [0.4, 0.5, 0.74], gap: 1.8,
    brain: 'bomber', fire: 0, hold: 1, fireRange: 0, fireCone: 0, evade: false, flareAt: 1500, flareEvery: 0.5, spoof: 0.2, score: 250,
    bank: 0.6, roll: 1.1, burner: false, pieces: 10,
  },
  // small, cheap and weak, sent in swarms; no flares, no clever flying, and it has to get close to shoot
  drone: {
    id: 'drone', name: 'Drone', many: 'drones', tag: 'DRONE', armour: 30, speed: 0.9, turn: 1.1, size: 0.55, tint: [1.2, 1.5, 2.2], gap: 0.5,
    brain: 'dogfight', fire: 1.8, hold: 1.4, fireRange: 2600, fireCone: 12 * DEG, evade: false, flareAt: 0, flareEvery: 0.35, spoof: 0, score: 40,
    split: 1400,             // a swarm splits round the player: each drone swings this far (m) out to its own side
    bank: 1.2, roll: 3, burner: false, pieces: 3,
  },
  // a jammer (round 10): unarmed, and it hides its friends. While it flies no jet within jam.reach metres of it can be
  // locked from further off than JAM.see (it can be, from as far as ever: it is the loudest thing in the sky), and the
  // radar shows only noise its way. It keeps its escorts between itself and the player.
  jammer: {
    id: 'jammer', name: 'Jammer', many: 'jammers', tag: 'JAMMER', armour: 150, speed: 0.7, turn: 0.6, size: 1.7, tint: [0.62, 0.95, 0.6], gap: 1.6,
    brain: 'jammer', fire: 0, hold: 1, fireRange: 0, fireCone: 0, evade: false, flareAt: 1500, flareEvery: 0.4, spoof: 0.25, score: 300,
    jam: { reach: 6000 }, bank: 0.9, roll: 1.4, burner: false, pieces: 8,
  },
  // a gunship (round 10): slow, low, armoured underneath. It circles what it hunts and fires tracer and flak to the
  // sides and upward, up to guns[1]: right on top of it is the one place its guns do not reach, and its thin side.
  //   belly, back   what a hit from below, or from above, does to it (times the damage)
  //   guns          how far down and how far up its turrets can point, from its own wings (radians)
  //   low           how high over the sea or the land it flies (m); ring: how far out it circles
  gunship: {
    id: 'gunship', name: 'Gunship', many: 'gunships', tag: 'GUNSHIP', armour: 420, speed: 0.55, turn: 0.42, size: 2.9, tint: [0.95, 0.62, 0.34], gap: 2,
    brain: 'gunship', fire: 0, hold: 1, fireRange: 0, fireCone: 0, evade: false, flareAt: 1500, flareEvery: 0.5, spoof: 0.2, score: 400,
    belly: 0.3, back: 1.7, guns: [-24 * DEG, 52 * DEG], low: 520, ring: 1150,
    gunRange: 1900, gunEvery: 0.13, gunHit: 3, gunSpeed: 860, gunSpread: 0.032, flakRange: 3400, flakEvery: 1.5, flakHit: 8, flakNear: 55,
    bank: 0.3, roll: 0.9,          // (it leans little: leaning hard into its circle, the guns on the outside looked at the sea)
    burner: false, pieces: 10,
  },
});
// From how far off a jet the jammer hides can still be locked (m), by level.
export const JAM = { easy: 2000, normal: 1500, hard: 1200 };
// Until a kind has a shape of its own (src/enemy-shapes.js) it is drawn from this one's far-off shape, in its tint.
export const STAND_IN = { jammer: 'heavy', gunship: 'heavy' };

// Difficulty. Normal is the game as it has always been: every number is 1 (and two missiles in the air at once).
//   missile   multiplies how sharply enemy missiles turn
//   fire      multiplies the wait between an enemy's missiles (bigger: they fire less often)
//   inbound   how many enemy missiles may be after the player at once
//   hit       multiplies the damage each hit does to the player
//   armour    multiplies enemy armour
export const LEVELS = {
  easy: { id: 'easy', name: 'Easy', missile: 0.75, fire: 1.5, inbound: 1, hit: 0.65, armour: 0.6 },
  normal: { id: 'normal', name: 'Normal', missile: 1, fire: 1, inbound: 2, hit: 1, armour: 1 },
  hard: { id: 'hard', name: 'Hard', missile: 1.3, fire: 0.7, inbound: 3, hit: 1.5, armour: 1.2 },
};

// The enemy's missiles at the player, kept fair (round 9: "locked on to and hit with missiles with no chance to
// escape"). One set of rules for everything that can fire one, jets, ships and sites together; they are carried out
// in one place (_ask, _launch and _missile in combat.js) and held to by tools/weaponfairtest.node.mjs.
//   lock      seconds a shooter must hold its lock before it may launch: the warning "LOCKED ON"
//   flight    the least seconds from launch to arrival. A shot that could not take that long is not fired, a missile
//             that would be early slows down, and its fuse is not armed until then
//   gap       the least seconds between one missile's arrival and the next
//   after     and after one that hit: none already in the air lands sooner than this (round 14: on Hard two hits are the jet, and they came 2.3 s apart)
//   rest      after a hit nobody launches for this long, nor locks on until `lock` before that (Normal: 3.5 s of peace)
//   shake     how long the jet must be pulled hard ACROSS a missile, in its last `window` seconds, to be rid of it
//             (a high-G turn counts for more; how hard is judged against what the aircraft itself can do)
//   flare     the chance that a flare in time pulls it off; flareBack: seconds until a spent flare is replaced
export const FAIR = {
  easy: { lock: 2, flight: 4.5, gap: 4, after: 4, rest: 6, window: 3.8, shake: 0.55, flare: 1, flareBack: 15 },
  normal: { lock: 1.6, flight: 3.5, gap: 2.5, after: 4, rest: 5.1, window: 3.3, shake: 0.8, flare: 0.98, flareBack: 20 },
  hard: { lock: 1.5, flight: 2.8, gap: 2, after: 4, rest: 4, window: 2.8, shake: 1.15, flare: 0.975, flareBack: 25 },
};

export const HIT = 34;                 // damage one enemy missile does to the player on Normal
export const WAVE_MAX = 7;             // free flight never sends more than this many fighters' worth

const level = l => (typeof l === 'string' ? LEVELS[l] : l) ?? LEVELS.normal;

// Armour a kind of enemy arrives with, and the damage the player takes from one hit, at a level.
export function armourOf(kind, l) { return Math.round((KINDS[kind] ?? KINDS.fighter).armour * level(l).armour); }
export function hitDamage(l) { return Math.round(HIT * level(l).hit); }
// How many hits of a given damage it takes to bring a kind down.
export function hitsToKill(damage, kind, l) { return Math.ceil(armourOf(kind, l) / damage); }

// What free flight sends in for a wave: groups of [kind, how many], the fighters first.
// The first two waves are fighters only, as they always were. From the third on a wave trades some of its
// fighters for guests, a different kind each time: a swarm of drones, then an ace, then a heavy with an escort.
export function waveMix(wave) {
  const n = Math.min(WAVE_MAX, 2 + wave);
  if (wave < 3) return [['fighter', n]];
  // from the sixth on two more take their turn (round 10): a jammer hiding four fighters, and a gunship with four
  if (wave >= 6 && (wave - 6) % 5 === 0) return [['fighter', n - 3], ['jammer', 1]];
  if (wave >= 6 && (wave - 6) % 5 === 2) return [['fighter', n - 3], ['gunship', 1]];
  const turn = wave < 6 ? wave - 3 : [0, 1, 0, 0, 2][(wave - 6) % 5], late = wave >= 6;
  if (turn === 0) { const drones = late ? 6 : 4; return [['fighter', n - drones / 2], ['drone', drones]]; }      // two drones for a fighter
  if (turn === 1) { const aces = late ? 2 : 1; return [['fighter', n - aces * 2], ['ace', aces]]; }               // an ace for two
  return [['fighter', n - 3], ['heavy', 1], ['drone', 2]];                                                       // a heavy and its escort for three
}
// The same in words, for the notice when the wave arrives: "3 fighters, 1 ace".
export function waveWords(wave) { return waveMix(wave).map(([kind, n]) => `${n} ${n === 1 ? KINDS[kind].name.toLowerCase() : KINDS[kind].many}`).join(', '); }
export function waveSize(wave) { let n = 0; for (const g of waveMix(wave)) n += g[1]; return n; }

// Ships: targets on the sea. They sit in the same list as the enemy jets (combat.enemies) with e.ship true, so they
// are boxed, locked and shot at the same way; these are their numbers.
//   armour, score        as for the jets (the standard missile takes 60 off, a full burst of rockets 270)
//   speed, turn          metres a second through the water; how fast it can come round (it only turns to miss land)
//   length, beam, deck   metres; deck is how far above the water missiles and the gun aim
//   gunRange             its guns put up tracer inside this (0: unarmed); gunEvery: seconds between rounds;
//                        gunHit: armour a round takes off the player; gunSpeed, gunSpread: how the rounds fly
//   flakRange            flak bursts inside this; flakEvery: seconds between them; flakHit: armour a burst right
//                        beside the jet takes off; flakNear: how close (m) a burst has to be to hurt at all
//   mslMin, mslRange     it launches missiles when the player is between these; mslEvery: seconds between them
export const SHIP_SCALE = 1.6;         // the hulls in ships.js are drawn this much bigger than they are modelled: seen from a jet, a true-size ship is a speck
export const SHIPS = {
  // a warship: guns, flak and missiles. Come in low and fast, or from far out.
  escort: {
    id: 'escort', name: 'Escort', many: 'escorts', tag: 'ESCORT', ship: true, armour: 360, score: 600, speed: 14, turn: 3 * DEG, size: 1.5,
    length: 132 * SHIP_SCALE, beam: 15 * SHIP_SCALE, deck: 9 * SHIP_SCALE, gunRange: 2400, gunEvery: 0.11, gunHit: 3, gunSpeed: 880, gunSpread: 0.03,
    flakRange: 3800, flakEvery: 1.1, flakHit: 8, flakNear: 55, mslMin: 2200, mslRange: 6500, mslEvery: 15, spoof: 0, flareAt: 0, evade: false,
  },
  // a freighter: slow, unarmed, and worth sinking
  cargo: {
    id: 'cargo', name: 'Cargo ship', many: 'cargo ships', tag: 'CARGO', ship: true, armour: 240, score: 300, speed: 8, turn: 2 * DEG, size: 1.5,
    length: 170 * SHIP_SCALE, beam: 22 * SHIP_SCALE, deck: 8 * SHIP_SCALE, gunRange: 0, gunEvery: 0, gunHit: 0, gunSpeed: 0, gunSpread: 0,
    flakRange: 0, flakEvery: 0, flakHit: 0, flakNear: 0, mslMin: 0, mslRange: 0, mslEvery: 0, spoof: 0, flareAt: 0, evade: false,
  },
};
export const SINK = 24;                // seconds a ship takes to go down: it burns on the water for the first third of them (round 12: 16 before)
export const SHIP_TOP = 62;            // nothing on a ship stands higher (m above the sea)
// How high a ship stands at that place, metres over the sea: 0 beside its hull (`room` metres more to every side). As the hulls are drawn (ships-shape.js): low at the bow, the bridge and the funnel, the stacks of a freighter and
// the house at its stern; masts are thin, and count for nothing. (Until Dec 30 all of it was a box 62 m high and 12 m wider than the ship.)
export function hullTop(e, x, z, room = 0) {
  const k = e.k, L = k.length ?? 0, B = k.beam ?? 0; if (!L || !B) return 0; const dx = x - e.pos.x, dz = z - e.pos.z, along = dx * e.fwd.x + dz * e.fwd.z, across = dz * e.fwd.x - dx * e.fwd.z;
  if (Math.abs(along) > L * 0.49 + room || Math.abs(across) > B * 0.5 + room) return 0; const u = along / L;
  if (k.id === 'escort') return u > 0.24 || u < -0.34 ? 16 : 32; if (k.id === 'cargo') return u < -0.35 && u > -0.46 ? 50 : u < 0.02 ? 35 : u > 0.44 ? 24 : 30;
  return Math.abs(u) > 0.36 ? (k.deck ?? 12) + 2 : Math.min(SHIP_TOP, (k.deck ?? 12) * 2.4);
}

// Ground targets: things on the islands to attack. They sit in combat.enemies too, after the ships, with e.site true
// (and e.ship true as well: both are things on the surface, not jets). The numbers read like a ship's.
//   radius      how close (m) a gun round or a rocket has to pass to hit it; aim: how far above the ground it is aimed at
//   burn        seconds it burns after it is destroyed; blast: how big the explosion is
//   chain, chainHit   fuel tanks take what stands within `chain` metres with them (armour off each)
export const SITES = {
  // a gun site: tracer in close and flak further out, like the escort's guns
  gun: {
    id: 'gun', name: 'Gun site', many: 'gun sites', tag: 'GUNS', site: true, ship: true, armour: 120, score: 200, size: 1.2, radius: 20, aim: 6, burn: 12, blast: 1.2,
    gunRange: 2200, gunEvery: 0.12, gunHit: 3, gunSpeed: 880, gunSpread: 0.032, flakRange: 3600, flakEvery: 1.4, flakHit: 8, flakNear: 55,
    mslMin: 0, mslRange: 0, mslEvery: 0, spoof: 0, flareAt: 0, evade: false,
  },
  // a missile site: it launches at a jet that stands off, when it can see it. Come in low behind the hills.
  missile: {
    id: 'missile', name: 'Missile site', many: 'missile sites', tag: 'MISSILES', site: true, ship: true, armour: 120, score: 250, size: 1.2, radius: 20, aim: 6, burn: 12, blast: 1.4,
    gunRange: 0, gunEvery: 0, gunHit: 0, gunSpeed: 0, gunSpread: 0, flakRange: 0, flakEvery: 0, flakHit: 0, flakNear: 0,
    mslMin: 1500, mslRange: 6000, mslEvery: 13, spoof: 0, flareAt: 0, evade: false,
  },
  // a radar: unarmed. While one stands, the missile sites fire half as often again (see RADAR_HELP)
  radar: {
    id: 'radar', name: 'Radar', many: 'radars', tag: 'RADAR', site: true, ship: true, armour: 90, score: 150, size: 1.2, radius: 20, aim: 9, burn: 9, blast: 1.1,
    gunRange: 0, gunEvery: 0, gunHit: 0, gunSpeed: 0, gunSpread: 0, flakRange: 0, flakEvery: 0, flakHit: 0, flakNear: 0,
    mslMin: 0, mslRange: 0, mslEvery: 0, spoof: 0, flareAt: 0, evade: false,
  },
  // fuel tanks: unarmed, thin-skinned, and they go up well
  fuel: {
    id: 'fuel', name: 'Fuel tanks', many: 'fuel tanks', tag: 'FUEL', site: true, ship: true, armour: 80, score: 150, size: 1.2, radius: 24, aim: 7, burn: 26, blast: 2.6,
    chain: 130, chainHit: 80,
    gunRange: 0, gunEvery: 0, gunHit: 0, gunSpeed: 0, gunSpread: 0, flakRange: 0, flakEvery: 0, flakHit: 0, flakNear: 0,
    mslMin: 0, mslRange: 0, mslEvery: 0, spoof: 0, flareAt: 0, evade: false,
  },
};
export const MAX_SITES = 12;
export const RADAR_HELP = 0.65;        // with a radar standing, a missile site waits this share of its usual time between shots
export const SPLASH = 42;              // a missile or rocket that goes off on the land this close (m) to a site still hurts it

// A heavy's tail gun: it fires at a jet close behind it. The numbers read like a ship's guns.
export const TAIL = { gunRange: 950, gunEvery: 0.13, gunHit: 4, gunSpeed: 820, gunSpread: 0.028, behind: -0.25 };
export const THROUGH = 450;            // a heavy sent to a goal is through when it is this close to it (m)

// Meeting the land or the sea. `closing` is how fast the jet and the surface were coming together (m/s): below
// skim nothing happens, at fatal or above the jet is lost, and in between it costs armour.
export const CRASH = { skim: 30, fatal: 85, base: 10, cost: 0.9 };
export function crashDamage(closing) {
  if (!(closing >= CRASH.skim)) return 0;
  if (closing >= CRASH.fatal) return 100;
  return Math.round(CRASH.base + (closing - CRASH.skim) * CRASH.cost);
}

// Upgrades bought in the hangar: game.progress.upgrades = { engine, agility, armour, missiles, flares }, each a level
// from 0 to 3. The fighting ones, and what a level of each does:
//   armour     10% less damage from every hit (a crash that loses the jet still loses it)
//   missiles   10 more standard missiles, one more press of each special weapon, and reloads 8 / 15 / 22% quicker
//   flares     one more flare
// (These are the numbers the hangar's upgrade screen tells the player: FIGHT in its upgrades.js. Keep the two in step.)
export const UPGRADE_MAX = 3;
const RELOAD = [1, 0.92, 0.85, 0.78];          // reload time at each level of the missiles upgrade
export function upgradeEffects(u) {
  const lv = k => Math.min(UPGRADE_MAX, Math.max(0, Math.round(+(u?.[k]) || 0)));
  const a = lv('armour'), m = lv('missiles'), f = lv('flares');
  return { armour: a, missiles: m, flares: f, hit: 1 - 0.1 * a, ammo: 60 + 10 * m, extra: m, reload: RELOAD[m], flareCount: 3 + f };
}

// What a level of each fighting upgrade does, in plain words, for the hangar's screen: upgradeInfo('armour', 2).
// (level 0 is the jet as it comes; anything that is not a fighting upgrade gives '')
export function upgradeInfo(line, level) {
  const n = Math.min(UPGRADE_MAX, Math.max(0, Math.round(+level || 0)));
  if (line === 'armour') return n ? `Every hit does ${n * 10}% less damage` : 'Standard armor';
  if (line === 'missiles') return n ? `${60 + 10 * n} missiles, ${n} more ${n === 1 ? 'press' : 'presses'} of each special weapon, reloads ${Math.round((1 - RELOAD[n]) * 100)}% quicker` : '60 missiles, standard reloads';
  if (line === 'flares') return `${3 + n} flares`;
  return '';
}

// Radio and cockpit lines the arsenal asks for: key, who says it ('awacs' is Sundial, 'jet' the cockpit voice,
// 'enemy' an enemy pilot) and the exact words. Recordings are made from these words; until one exists the
// Sundial and enemy lines show as words alone, and the cockpit ones stay silent (a notice says the same).
export const LINES = {
  mConvoy: ['awacs', 'Convoy on the water, Ember One. One escort, two freighters.'],
  mSunk: ['awacs', 'She\'s going down. Good shooting.'],
  mFlak: ['awacs', 'That escort\'s got your range. Keep turning.'],
  mSites: ['awacs', 'Guns and missile sites on the islands, Ember One. Stay low on the way in.'],
  mSiteDown: ['awacs', 'Target destroyed. Nice work.'],
  bLockLost: ['jet', 'Lock lost.'],
  bFire: ['jet', 'Taking fire.'], bGuns: ['jet', 'Guns. Break away.'],
  bLocked: ['jet', 'Locked on. Get ready to turn.'],
  bNoFlares: ['jet', 'Flares are out. Turn hard.'],
  eAceBreak: ['enemy', 'Not that easy.'],
  // round 10
  mJammer: ['awacs', 'There\'s a jammer with them, Ember One. It\'s hiding the others. Get the jammer first.'],
  mJamDown: ['awacs', 'Jammer\'s down. We can see them all again.'],
  mGunship: ['awacs', 'Gunship, down low. Its belly is armor. Hit it from above.'],
  mSkimmer: ['awacs', 'Something big on the water, Ember One, and it\'s fast. Come down low to lock it. Stay out of its wake.'],          // (round 21)
  mChute: ['awacs', 'Good chute. Rescue\'s on the way.'],          // (a friend shot down has got out)
  // the wingman ("Ember Two"; speaker 'wing'), shown as words until recorded
  wJoin: ['wing', 'On your wing, Ember One.'],
  wFox: ['wing', 'Missile away.'],
  wKill: ['wing', 'Bandit down.'],
  wHit: ['wing', 'I\'m hit. Heading home.'],
  wBack: ['wing', 'Back with you, Ember One.'],
  wDown: ['awacs', 'We lost one of ours, Ember One.'],
  // orders (round 6): what the wingman answers. Shown as words until recorded.
  wAttack: ['wing', 'On your target, Ember One.'],
  wCover: ['wing', 'Covering you.'],
  // round 7: it breaks away from a missile or from flak. Shown as words until recorded.
  wBreak: ['wing', 'Missile on me. Breaking.'],
  wFlak: ['wing', 'Flak. Breaking off.'],
  // round 20: tracer past an enemy's canopy; one who sat behind the player when he snapped round; the last of a wave, coming straight at him
  eRattled: ['enemy', 'Tracer! He\'s right behind me!'],
  eStopped: ['enemy', 'He just stopped! Where\'d he go?'],
  eLast: ['enemy', 'Just you and me, then.'],
  wRoll: ['wing', 'That\'s all of them. Nice shooting, Ember One.'],
  wSnap: ['wing', 'How did you do that? Do that again.'],
};

// A convoy for free flight: what it is made of, in the order they sail (the escort leads).
export const CONVOY = ['escort', 'cargo', 'cargo'];
// Where each sails: metres astern of the first cargo ship (the guide) and metres out on the side the jet is on.
// The cargo ships are in line; the escort holds its place abeam of the gap between them.
export const STATIONS = { escort: [300, 420], cargo: [0, 0], cargo2: [600, 0] };
export const CONVOY_EVERY = 3;         // waves between convoys (the first comes with wave 2)
