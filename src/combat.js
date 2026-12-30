// The fight: enemy jets, missiles, the gun, flares, damage, and the waves that keep it going.
import * as THREE from 'three';
import { shapeHere, wantShape } from './aircraft/shapes.js';
import { ENEMY_KINDS, MISSILE_KINDS, buildEnemyShape, enemyAnchors as shapeAnchors, buildMissileShape, missileAnchors } from './enemy-shapes.js';
import { Sprites, Ribbons, Tracers, Shards, withFar } from './effects.js';
import { READY as PICTURES, LAST as BURST_LAST, WATER, at as burstAt, frameAt } from './burst-picture.js';
import { SPECIALS, KINDS, LEVELS, FAIR, HIT, SHIPS, SINK, TAIL, THROUGH, CONVOY, CONVOY_EVERY, STATIONS, SITES, MAX_SITES, RADAR_HELP, SPLASH, SHIP_SCALE, SHIP_TOP, STAND_IN, crashDamage, upgradeEffects, waveMix, waveWords } from './weapon-data.js';
import { PILOTS, TRICKS, choose, begin, fly, bracket, turnsStep, comeIn, goOut, apart } from './pilots.js';
import { dropStep, bombAway, bombFlies, newBeam, beamFires, beamStep, BeamMesh } from './new-weapons.js';
import { hurtShows, burst, scrap, gunStrike, motorLights, corkscrew, rockAhead, rockBurst } from './hits.js';
import { goes, steelHit, steelRound, groundRound, waterRound, waterColumn, popsOf, cookOff, surfaceFires } from './hits-surface.js';
import { Chutes, getsOut } from './chutes.js';
import { Ends, scrapGeometry } from './ends.js';          // how one that is shot down ends, and what that leaves on the sea and the land
import { Scars } from './scars.js';
import { FireLight } from './fire-light.js';
import { jamStep, hiddenByJam, jammerFlies, gunshipFlies, gunshipFires, facing, boxUp, boxFlies, covers, COVERING } from './big-foes.js';
import { spawnAce, aceHit, aceStep, aceFlare, aceAnswer, aceDown } from './duels.js';
import { spawnPair, pairStep, pairFlies, duoDue, duoWave } from './pairs.js';
import { wounds, runsHome, waits, rams, flies } from './wounded.js';
import { gunsWide, layFlak, newGunfire } from './gunfire.js';
import { nearCloud, rockCheck, seaCheck } from './cover.js';
import { startRoute, follow, den, keepIn, ledges } from './routes.js';
import { worth, engaged, clearOfFire, newHelp, helpStep, friendWounds, drags, withPlayer } from './wingman.js';
import { Fleet, MAX_SHIPS, TURRETS, BARREL, funnelSmoke } from './ships.js';
import { Outposts } from './sites.js';
import { WORLD } from './textures.js';
import { buildAircraft, carried, cruisePose } from './aircraft/index.js';
import { FIRST_JET } from './airframes.js';
// fortress: the Nightwharf (src/fortress.js)
import { Fortress, FORT_PARTS, playerIs } from './fortress.js';
import { Absent, behind } from './behind.js';          // foes: (the yard in Cleftmoor's gorge, the great cruiser, the submarine, the station, the icebreakers: great-foes.js, fetched behind the title)
import { Carrier } from './carrier.js';          // foes: (our own carrier, and the station in the snow) end foes
import { sendWinged } from './winged.js';
import { spawnHelis, heliWave } from './heli.js';
import { spawnSkimmer, skimmerWave, skimmerSpray } from './skimmer.js';          // end foes
import { MovingParts } from './foe-moving.js';          // end foes
import { friendCoat } from './paint-coats.js';
import { noteShip } from './foe-marks.js';
import { FriendMids } from './friend-shape.js';          // (a friend close up)
import { dressFoes, dressMoving, answer, nextRail, borrow, BORROWED, nooks, stripLamps } from './foe-look.js';               // (and an enemy)
// end fortress

const DEG = Math.PI / 180;
// Which shape a kind is drawn from: its own, or its stand-in's until it has one (round 10).
const shapeOf = kind => (ENEMY_KINDS.includes(kind) ? kind : STAND_IN[kind] ?? 'fighter');
const enemyAnchors = kind => shapeAnchors(shapeOf(kind));
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const ease = (dt, rate) => 1 - Math.exp(-dt * rate);
const rnd = (k = 1) => (Math.random() * 2 - 1) * k;
const UP = new THREE.Vector3(0, 1, 0);
const CRUISER_PARTS = 8, SUB_PARTS = 7;          // places for the parts of the cruiser and of the submarine (great-foes.js says when these are wrong)
const MAX_ENEMIES = 16, MAX_MISSILES = 30;      // room for a swarm of drones, a salvo and a burst of rockets
const FLOOR = 40;               // flight.js holds the jet this far above the sea or the land
const FOE_HIT = 8;              // a ship's or a bomber's round within this of the jet has hit it (m)
const SITE_SEEN = 9000;         // the target picker leaves out ground targets further off than this (m)
const STEP = 3;                 // presses of the target button closer together than this go on through the list (s)
const ROLL = 2.4;               // how long a wingman's roll takes (s)
const CHAIN = 10;               // kills of the player's own closer together than this are one after another (s): the news 'chain'
const NEAR_MISS = 55, RATTLE = { easy: [12, 15], normal: [8, 10], hard: [5, 6] };      // the player's rounds going by this close (m) or into him, so many in one burst (18 a second), make a pilot break; and not again for so long (s)
const FAR_JET = 750;            // an enemy jet further than this from the camera is drawn from its far-off shape (m, for a fighter)
const MAX_BITS = 64;            // pieces of broken aircraft in the air at once
const COVER = 3500;             // "Cover me": a friend goes for an enemy jet this close to the player, behind or abeam
const MAX_FRIENDS = 4;          // friendly aircraft in the sky at once
// A friend on station (round 7): inside `near` metres of its place it flies as the player flies and closes the rest
// like a damped spring (close: under a second to close most of it, at no more than `most` m/s; snap: how fast its
// speed comes round; g: the hardest push it has. That is far more than a real jet has, and so is the player's own
// turn: in Node a full-stick turn asks sixteen g of whoever is to stay beside it, and with seven the wingman was
// 1,400 m off and gone), its wings following the player's (roll). Past `far` it flies itself again.
const FORM = { near: 320, far: 560, close: 1.5, most: 90, snap: 6, g: 40, roll: 6, turn: 2, frame: 4.2, swing: 110 };
// (frame, swing: round 9. Its place is laid off in the player's own frame, the player's wings and nose, so it banks and
// loops round with the player and stays in the picture. That frame follows the player's as late as the chase camera
// does (frame, a second), which keeps it still on the screen; swing: the fastest the place itself may go round, m/s.)
const PREY_ME = 3;              // how much more an enemy jet makes of the player than of a friend, all else equal
const FRIEND_MOST = 3000;       // a friend's shape may have this many triangles at most (the far-off shapes have 600 to 800)
const G0 = 9.81, LEAN = 2.2;     // (LEAN softens the bank a turn asks for: 1 would be the true bank for the speed and rate of turn)
const ZAXIS = new THREE.Vector3(0, 0, 1);
const TURN_COST = 60;            // a jet pulling all the turn it has loses this much speed every second (m/s): the engine has to win it back
const AGILE = 1;                // every jet's turn is multiplied by this (to keep whole fights as hard as they were, now that turns cost speed)
const SLOW = [120, 85];         // below 205 m/s (for a fighter) a jet's turn falls away, to half of it at 162: [where it would be nothing, the span]
const DROP = 0.24, KICK = 60;   // a missile falls clear of its rail for this long before its motor lights; the push the motor gives as it does (m/s)
// what each kind's pieces are painted (its own top colour, a little scorched)
const BIT_PAINT = { fighter: [0.125, 0.12, 0.10], ace: [0.1, 0.035, 0.035], heavy: [0.13, 0.155, 0.2], drone: [0.12, 0.13, 0.15], jammer: [0.14, 0.17, 0.135], gunship: [0.2, 0.165, 0.115], skimmer: [0.095, 0.125, 0.135], heli: [0.16, 0.155, 0.11], lifter: [0.22, 0.19, 0.13], player: [0.5, 0.52, 0.55], friend: [0.25, 0.29, 0.35] };
// A friend flies as a fighter does, with a little more armour; its one plain paint, by the part of the aircraft
const FRIEND = { ...KINDS.fighter, id: 'friend', name: 'Friend', many: 'friends', tag: '', armour: 140, score: 0 };
const FRIEND_PAINT = { skin: [0.205, 0.24, 0.29], dark: [0.15, 0.18, 0.22], canopy: [0.04, 0.06, 0.09], frame: [0.2, 0.24, 0.3], pilot: [0.3, 0.3, 0.26], seat: [0.1, 0.1, 0.1], nozzles: [0.13, 0.13, 0.14], bores: [0.02, 0.02, 0.02], lights: [1, 1, 1] };
const FRIEND_NAMES = ['Ember Two', 'Ember Three', 'Ember Four', 'Ember Five'];
// One aircraft's far-off shape (buildAircraft(id, { far: true })) as a single geometry in the friendly paint: the
// fixed parts as they are, each moving surface set down on its hinge with nothing turned.
function friendShape(model) {
  const pos = [], nor = [], col = [];
  let bare = false;
  const coat = friendCoat(model.id), own = [0, 0, 0];      // (look: the coat of its kind) end look
  const put = (geo, c, at) => {
    const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, N = g.attributes.normal;
    if (!N) bare = true;
    for (let i = 0; i < P.count; i++) {
      pos.push(P.getX(i) + (at?.x ?? 0), P.getY(i) + (at?.y ?? 0), P.getZ(i) + (at?.z ?? 0));
      nor.push(N ? N.getX(i) : 0, N ? N.getY(i) : 1, N ? N.getZ(i) : 0);
      if (coat && c === FRIEND_PAINT.skin) { coat.at(pos[pos.length - 3], pos[pos.length - 2], pos[pos.length - 1], N ? clamp((N.getY(i) + 0.3) / 0.55, 0, 1) : 1, own); col.push(own[0], own[1], own[2]); } else
      col.push(c[0], c[1], c[2]);
    }
  };
  for (const [name, geo] of Object.entries(model.parts)) put(geo, FRIEND_PAINT[name] ?? FRIEND_PAINT.skin);
  const pose = cruisePose(model);
  for (const m of model.movers) { const { geo, at } = carried(model, m, pose); put(geo, FRIEND_PAINT[m.material] ?? FRIEND_PAINT.skin, at); }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  if (bare) out.computeVertexNormals();
  return out;
}
const wrapPi = a => Math.atan2(Math.sin(a), Math.cos(a));

// the player's missile, the enemy's missile, and the gun
export const MSL = { speed: 1000, turn: 72 * DEG, seek: 58 * DEG, life: 8, fuse: 28, range: 4800, cone: 24 * DEG, keep: 40 * DEG, reload: 3.2, time: 0.85, damage: 60 };
// (The enemy's flies at whatever speed brings it in when it is due (slow to fast; see FAIR), and turns well: what beats
// it is a hard pull across it (shaken off, see _shake) or a flare. most: the longest it takes to arrive, seconds.)
export const EMSL = { speed: 640, slow: 300, fast: 900, turn: 40 * DEG, seek: 62 * DEG, life: 11, fuse: 20, dodge: 0.6, most: 7.5 };
export const LATE = 0.7;          // s from arriving: a flare dropped now never fails, and a missile that loses him now goes by him slowly (shave.js)
const LULL = 4.2;          // s of clear sky between one wave and the next (6 until round 22: a tenth of a flight was spent with nothing in sight)
const FLARE_REACH = 2600, FLARE_BURN = 2.4;      // a flare pulls at missiles this close (m), and goes on doing it this long (s)
// (The gun fires 18 rounds a second at any frame rate. Until round 6 it really fired 15 a second at 60 frames, and
// every mission, rank and medal was tuned with that: so a round does 15/18 of the old ten, and the armour the gun
// takes off a second is what it was then, 150 for the standard gun. Both guns: the big one multiplies this.)
export const GUN = { range: 1100, cone: 3.2 * DEG, every: 1 / 18, speed: 1050, damage: 10 * 15 / 18, radius: 17 };
const FRIEND_ROUND = 8;          // what one round of a friend's gun takes off (its gun fires ten a second, and always did)
export const PLAYER_TARGET = { isPlayer: true };
// Smoke, by how much the governor wants spared (0 to 3): a puff thinner than CUT is not drawn, and no more than LAID over one another (1: as much as fills the picture's height)
// (ROOM: how many screens' worth of large puffs close to the eye may lie over one another: see _drawParts)
const CUT = [0.012, 0.03, 0.05, 0.08], LAID = [20, 14, 9, 6], ROOM = [3, 2.4, 1.8, 1.4];

const _g = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3();
const _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3();
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _one = new THREE.Vector3(1, 1, 1), _much = new THREE.Vector3(1, 1, 1), _s = new THREE.Vector3(), _t = new THREE.Vector3();
const XAXIS = new THREE.Vector3(1, 0, 0), _n = new THREE.Vector3();
// Is this an anchor: a THREE.Vector3 (or anything with x, y, z), or [x, y, z]?
const isPlace = a => !!a && Number.isFinite(+(a[0] ?? a.x)) && Number.isFinite(+(a[1] ?? a.y)) && Number.isFinite(+(a[2] ?? a.z));
// A place given in an aircraft's own metres (an anchor: a THREE.Vector3, or [x, y, z]) to its place in the world.
function placeOf(a, quat, pos, out) {
  if (a.isVector3) out.copy(a); else out.set(a[0] ?? a.x ?? 0, a[1] ?? a.y ?? 0, a[2] ?? a.z ?? 0);
  return out.applyQuaternion(quat).add(pos);
}
const byScore = (p, q) => p.spScore - q.spScore;

// Turn a direction toward another by at most maxAngle.
function steer(fwd, want, maxAngle) {
  const ang = Math.acos(clamp(fwd.dot(want), -1, 1));
  if (ang < 1e-4) return;
  const s = Math.sin(ang);
  // dead opposite: nudge off the line. (All but there already: take it. This used to be nudged as well, which
  // kicked the nose of anything flying steadily for a far-off point up by a degree every few frames.)
  if (s < 1e-3) { if (ang > 1) fwd.addScaledVector(UP, 0.02).normalize(); else fwd.copy(want); return; }
  const t = Math.min(1, maxAngle / ang);
  fwd.multiplyScalar(Math.sin((1 - t) * ang) / s).addScaledVector(want, Math.sin(t * ang) / s).normalize();
}

// Attitude for something pointing along fwd, wings level apart from a bank (right wing down is positive).
function attitude(fwd, bank, right, out) {
  _x.crossVectors(fwd, UP);
  if (_x.lengthSq() < 1e-6) _x.copy(right); else _x.normalize();
  right.copy(_x);
  _y.crossVectors(_x, fwd);
  const c = Math.cos(bank), s = Math.sin(bank);
  _z.copy(_x).multiplyScalar(c).addScaledVector(_y, -s);
  _y.multiplyScalar(c).addScaledVector(_x, s);
  _m.makeBasis(_z, _y, _x.copy(fwd).negate());
  return out.setFromRotationMatrix(_m);
}

// A jet, a ship, a ground target or a friend: every field any of them will ever have is named here, whoever uses it. (Round 11: enemies and
// friends used to be made in two places and were given some fields later. To the engine they were things of several kinds, and every number
// read from one in the code they share made garbage: most of what the fight made. So: a new field goes in here. See docs/PILOTS.md.)
class Craft {
  constructor(own) {
    this.alive = false; this.pos = new THREE.Vector3(); this.fwd = new THREE.Vector3(0, 0, -1); this.vel = new THREE.Vector3(); this.right = new THREE.Vector3(1, 0, 0);
    this.quat = new THREE.Quaternion(); this.speed = 285; this.bank = 0; this.hp = 100; this.state = 'attack'; this.timer = 0; this.cooldown = 6; this.turn = 0.4;
    this.side = 1;
    this.orbit = 0; this.flareT = 0; this.flared = 0; this.smokeT = 0; this.dist = 0; this.sx = 0; this.sy = 0; this.on = false;
    // what sort of enemy it is
    this.kind = 'fighter'; this.k = KINDS.fighter; this.size = 1; this.maxHp = 100; this.score = 100; this.cx = 0; this.cz = -1;
    // the multi-target lock's hold on it
    this.spLock = 0; this.spCan = false; this.spT = 0; this.spHid = false; this.spScore = 0;
    // a heavy's goal and tail gun; an ace's breaks
    this.gx = 0; this.gz = 0; this.hasGoal = false; this.holdCourse = false; this.gunT = 0; this.jink = 0; this.jinkT = 0;
    // a ship: where it points, how far it has sunk, is it roused
    this.ship = false; this.heading = 0; this.down = 0; this.list = 0; this.trim = 0; this.sink = 0; this.flakT = 0; this.landT = 0; this.veer = 0; this.hot = true;
    // its course, the ship it keeps station on and where; can its guns see the jet
    this.course = 0; this.aim = 0; this.cruise = 0; this.lead = null; this.ax = 0; this.az = 0; this.see = true; this.seeT = 0;
    // a ground target: the ground it stands on; is it a burnt-out wreck
    this.site = false; this.base = 0; this.wreck = false; this.pops = 0;
    // a jet: how hard it is turning, nose-up for it, burner (0 to 1), hit flash, its smoke and wingtip trails
    this.pull = 0; this.aoa = 0; this.burn = 0; this.hitT = 0; this.trail = -1; this.trailLv = 0; this.vapL = -1; this.vapR = -1;
    // hidden by a jammer; the other of its pair; the move it is flying (pilots.js); what a gunship was sent after
    this.jammed = false; this.pal = null; this.second = null; this.trick = ''; this.mv = ''; this.mvT = 0; this.mvFor = 0; this.mvWait = 0; this.mvSide = 1; this.mvX = 0;
    this.mvZ = -1; this.twist = 0; this.hunt = null; this.prey = null; this.mate = null; this.preyT = 0; this.huntT = 0; this.mvMate = null; this.aircraft = '';
    this.gunH = null; this.gunV = 0.08; this.mark = null; this.plain = false; this.ace = null; this.craft = null; this.anchors = null; this.tint = null; this.force = '';
    this.way = ''; this.wayT = 0; this.gate = -1; this.lane = 0; this.fired = false; this.route = null; this.awayX = 0; this.awayY = 0; this.awayZ = 0; this.landAt = 0;
    this.landOn = 0;
    // how hurt it flies and what its pilot has made of it (wounded.js); its part in a pair (pairs.js); its place in a bombers' box (big-foes.js); its cloud (cover.js)
    this.wound = 0; this.made = false; this.leaves = false; this.mood = ''; this.moodT = 0; this.homeX = 0; this.homeZ = 0; this.guard = 0; this.droop = 0; this.shedT = 0;
    this.role = ''; this.roleT = 0; this.roleIn = 0; this.atSpot = false; this.alone = ''; this.pack = 0; this.packN = 0; this.hideY = 0; this.mvIn = 0;
    // shot down: seconds until it breaks up, and how fast it rolls on the way; which end it has come to, for how long, how far into it, on which
    // side it was hit; the broken jet drawn in its place (ends.js)
    this.fall = 0; this.spin = 0; this.end = ''; this.endT = 0; this.endN = 0; this.endSide = 1; this.hulk = null; this.pipe = -1;          // (pipe: the engine a big one has lost, of its nozzles)
    // a ship's goal; the slope a site stands on and where its guns point
    this.reach = 0; this.arrived = false; this.tiltX = 0; this.tiltZ = 0; this.aimH = 0; this.aimV = 0;
    // a friend's: which of the four it is, whom it is after, its orders, and its place on the wing: the frame it is laid off in, where it is from the player, how fast that moves
    this.friend = false; this.slot = -1; this.name = ''; this.mesh = null; this.target = null; this.pickT = 0; this.home = false; this.dead = false; this.invuln = 0;
    this.kills = 0; this.pilot = null; this.order = null; this.after = 'jets'; this.low = null;
    this.climb = -9; this.aside = 0; this.look = 0;          // (rock ahead: how steeply it must climb to clear it, and which way round if it cannot: rockCheck in cover.js)
    this.rear = 0;          // (an ace who cuts his engine rears up on his tail, broadside to the way he is going: radians, _fly)
    this.feltD = 1e9;          // (how near it was last time, for the rush of a jet going by: hurt-show.js)
    this.nearN = 0; this.nearT = 0; this.nervesT = 0;          // (the player's gun rounds going by close: how many, when the last, and when it may next be rattled by them)
    this.chaseT = 0; this.helpAt = 0;          // (how long somebody has been on his tail; when he may call for help again: wingman.js)
    this.rollT = -1; this.steadyT = 0;          // (his roll for a sky that has been cleared: seconds into it; how long he has been in his place beside a player who flies steadily)
    this.wing = null; this.fan = 0; this.head = 0; this.formed = false; this.away = false; this.broke = false; this.flakOk = 0; this.wingX = 0; this.wingZ = 0; this.runT = 0;
    this.flashT = 0; this.gunN = 0; this.frame = null; this.off = null; this.offV = null;
    // what the looks keep on it (hits.js, foe-look.js, foe-moving.js, fortress.js): here from the start, so that every craft has one shape
    this.sway = null; this.shots = 0; this.turrets = null; this.droop = 0; this.shedT = 0; this.discAt = 0; this.laid = false;
    Object.assign(this, own);
  }
}

// A missile, a rocket or a bomb: every field any of them will ever have, whoever fires it (round 12, for the same reason as Craft above:
// a field given to it later made it a thing of another kind to the engine, and every one after that made garbage). A new field goes in here.
class Missile {
  constructor() {
    this.alive = false; this.pos = new THREE.Vector3(); this.dir = new THREE.Vector3(0, 0, -1); this.right = new THREE.Vector3(1, 0, 0);
    this.speed = 0; this.max = 0; this.turn = 0; this.seek = 0; this.life = 0; this.fuse = 0; this.age = 0; this.prev = 1e9; this.target = null; this.mine = true; this.ribbon = -1; this.spoof = false;
    this.dmg = 0; this.prox = 0;          // armour it takes off; prox: an unguided rocket goes off this close to any jet
    this.shape = 'short'; this.drop = 0; this.sink = 0; this.lit = true; this.litAt = 0;          // which missile it looks like; falling clear of the rail (seconds left, how fast); motor lit, and when
    this.quiet = false; this.by = null; this.twirl = 0;          // no business of the player's; the friend that fired it; which way a rocket corkscrews
    // at the player: when its fuse is armed (-1: nobody has worked it out), when it is due and how long that is, how far it has been shaken off, the flare it has looked at, the speed it wants
    this.armAt = -1; this.due = 0; this.eta = 0; this.slip = 0; this.fooled = 0; this.want = 0;
    this.bomb = null; this.aimAt = new THREE.Vector3();          // a glide bomb: its numbers, and where it is going
    this.feltD = 1e9; this.seen = 0;          // the main loop's (how close it has come, for the rush of it) and the replay's
  }
}
// How a lump of smoke is turned: which it is stays the same (the seed's whole part) while it rolls round, `by` of a turn since it was born.
const _go = new THREE.Vector4(), _by = new THREE.Vector4(), go3 = new THREE.Vector3(), _go2 = new THREE.Vector3();
const turned = (seed, by) => { const w = Math.floor(seed); return w + Math.min(0.98, (seed - w) * 0.5 + by); };
// A puff, a flash, a spark or a flare: the same.
class Puff {
  constructor() {
    this.alive = false; this.kind = ''; this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.age = 0; this.life = 1; this.s0 = 1; this.s1 = 1; this.seed = 0; this.ribbon = -1; this.puff = 0; this.floor = this.gx = this.gz = 0;
    this.rx = 0; this.ry = 0; this.rz = 0; this.away = 0; this.down = false; this.wet = false;          // (down: the player's wreck, lying where it fell)
  }
}

// The glint of far aircraft (see _drawJets). Half way between the sun and the eye, as the aircraft lies: straight over its wing, square to its side, or somewhere on the round of its canopy.
// A cloud between it and the sun puts it out: asked of the clouds four times a second at most, and only while it would show.
const gl1 = new THREE.Vector3(), gl2 = new THREE.Vector3(), glq = new THREE.Quaternion();
function glint(C, S, e, d, cam) {
  const sun = C.ribbons.sun, c = C.jet.far.uSmokeSun?.value; if (!c || sun.y < -0.01) return; const top = Math.max(c.x, c.y, c.z); if (top < 0.12) return;
  gl1.subVectors(cam, e.pos).multiplyScalar(1 / d).add(sun); const l = gl1.length(); if (l < 0.05) return; gl1.multiplyScalar(1 / l).applyQuaternion(glq.copy(e.quat).invert());
  const x = Math.abs(gl1.x), y = gl1.y, z = Math.abs(gl1.z), glass = clamp((y + 0.02) * 4, 0, 1) * clamp(((gl1.z < 0 ? 0.95 : 0.75) - z) * 3.5, 0, 1), flat = Math.exp((Math.abs(y) - 1) * 100) * (y > 0 ? 1 : 0.6) + 0.8 * Math.exp((x - 1) * 100);
  const k = (0.17 * glass + flat) * clamp((d - 220) / 250, 0, 1) * clamp((7000 - d) / 2500, 0, 1); if (k < 0.03) return;
  if (!(C.now < e.sunT && e.sunT < C.now + 1)) { e.sunT = C.now + 0.25 + 0.1 * Math.random(); gl2.copy(sun).multiplyScalar(3500).add(e.pos); e.sunny = C.world.cloudBetween(e.pos, gl2) < 0.9 ? 1 : 0; }
  e.shine = (e.shine ?? 0) + ((e.sunny ?? 0) - (e.shine ?? 0)) * 0.1; const b = 13 * Math.min(1, k) * e.shine * Math.min(1, top) / top; if (b < 0.4) return;          // (a flash half as bright and two thirds as wide as in round 23: it was as much as a flare)
  S.add(gl2.copy(e.pos).lerp(cam, 13 * Math.max(0.6, e.size) / d), Math.max(0.3, d * (0.0010 + 0.0007 * Math.min(1, flat))), b * c.x, b * c.y, b * c.z, 0, 0, 0);
}

export class Combat {
  constructor({ jet, world, flight }) {
    this.world = world; this.flight = flight; this.jet = jet;
    this.enabled = true;
    this.now = 0;
    this.wave = 0; this.waveTimer = 3.5;
    this.target = null; this.lock = 0; this.locked = false; this.targetHidden = false; this.targetLand = false;
    this.picked = false;              // did the player choose the target (a tap, or the next-target control)?
    this.gunHeat = 0; this.gunSide = 1; this.firing = false;
    this.onToast = null; this.onHit = null; this.onEvent = null; this.playerWreck = null;
    this.gunT = null;                 // when the gun last fired a round
    // the arsenal (see weapon-data.js): how hard the fight is, the special weapon carried, and which of the two
    // weapons the fire control fires ('standard' or 'special')
    this.level = LEVELS.normal;
    this.special = SPECIALS.quartet;
    this.weapon = 'standard';
    this.rounds = {};                 // rounds left for each special weapon
    this.sp = { ready: 0, burst: 0, burstT: 0, shot: 0, locks: 0, salvo: [], cands: [] };
    this.drop = { on: false, x: 0, y: 0, z: 0, dx: 0, dz: -1, target: null }; this.beam = newBeam();          // the glide bomb's circle; the beam (new-weapons.js)
    this.sight = null; this.hadTargets = []; this.steppedAt = -9;          // the way the camera looks (set by arsenal.js; null: the nose); the targets just had, and when the button was last pressed
    this.cheerUntil = -1;                      // the last of them is down: until when a wingman may still roll for it (see _form)
    this.waveAt = 0; this.touched = false;     // free flight: when this wave came, and has anything hit the player since
    this.chain = 0; this.chainAt = -99;        // the player's own kills one after another, and when the last was
    this.lastKill = { kind: 'fighter', score: 0, how: '' };      // the jet a 'kill' news is about
    // the land: (x, z) => metres of ground above the sea there, and (a, b) => is land in the way between two points.
    // The arsenal sets both from the scenery; with neither, the world is open sea.
    this.ground = null; this.landBetween = null;
    this.arch = null;                 // (x, y, z) => is that inside an arch of rock? (a grid of heights cannot say so)
    this.convoys = true;              // does free flight meet a convoy now and then?
    this.alarm = false;               // a calm convoy has been roused: its escorts may use their missiles
    this.siteAlarm = false;           // the same for calm ground sites
    this.up = upgradeEffects(null);   // what the hangar's upgrades do for this jet (see setUpgrades)
    this.flak = Array.from({ length: 10 }, () => ({ t: 0, pos: new THREE.Vector3(), hit: 0, near: 0 }));      // bursts on their way up
    this.foeGunT = 0; this.gunfire = newGunfire(); this.help = newHelp();          // (what the enemy's guns have done to the player lately: gunfire.js; the friend who is calling for help: wingman.js)
    for (const id in SPECIALS) this.rounds[id] = SPECIALS[id].carried;
    this.player = {
      pos: flight.pos, fwd: flight.forward, vel: new THREE.Vector3(), speed: 0,
      damage: 0, dead: false, respawn: 0, invuln: 0, kills: 0, losses: 0,
      score: 0,                                                 // what the jets shot down were worth, added up
      ammo: 60, rails: [0, 0], flares: 3, flareT: 0,          // flareT: when the next flare may go
      railT: [], loaded: [],                                    // each of the aircraft's own rails (anchors.rails): when it is loaded again, and is a round hanging on it now
      low: false, vy: 0, crashT: 0, fireT: 0, flashT: 0,                            // how fast it was climbing a frame ago; when a crash or a 'taking fire' notice may next count
    };
    // (after the jets come MAX_SHIPS places for ships, then MAX_SITES for ground targets. e.ship is true for all of
    // those: things on the surface, which jets never take the place of. e.site is true for the ground targets.)
    this.enemies = Array.from({ length: MAX_ENEMIES + MAX_SHIPS + MAX_SITES + SUB_PARTS + CRUISER_PARTS + FORT_PARTS }, (_, i) => new Craft({ ship: i >= MAX_ENEMIES, site: i >= MAX_ENEMIES + MAX_SHIPS }));
    this.missiles = Array.from({ length: MAX_MISSILES }, () => new Missile());
    // pieces of a jet that has broken up: thrown, tumbling and falling, a few of them smoking
    this.bits = Array.from({ length: MAX_BITS }, () => ({
      alive: false, pos: new THREE.Vector3(), vel: new THREE.Vector3(), quat: new THREE.Quaternion(), axis: new THREE.Vector3(1, 0, 0), scale: new THREE.Vector3(1, 1, 1),
      rate: 0, age: 0, life: 1, drag: 0.3, ribbon: -1, fire: false, r: 1, g: 1, b: 1, seed: 0,
    }));
    // friendly aircraft: a small pool of their own, never in `enemies` (nothing of the player's locks or hits them).
    // Each has the fields an enemy jet has, so it flies, smokes, falls and breaks up by the same code.
    this.friends = Array.from({ length: MAX_FRIENDS }, (_, i) => new Craft({
      friend: true, slot: i, name: FRIEND_NAMES[i], aircraft: FIRST_JET, hp: FRIEND.armour, maxHp: FRIEND.armour, cooldown: 4, turn: 0.44, kind: 'friend', k: FRIEND, score: 0, low: 400,
      frame: new THREE.Quaternion(), off: new THREE.Vector3(), offV: new THREE.Vector3(),
    }));
    this.friendMesh = {};             // one instanced mesh an aircraft kind, built the first time one of that kind is sent
    this.parts = Array.from({ length: 300 }, () => new Puff()); this.partAt = 0;

    const far = jet.far, paint = jet.paint; far.uGrit ??= { value: world.noise }; far.uStrips ??= { value: 0 }; far.uSunTo ??= world.shared?.uSunDir;          // foes: (the game's noise, for whatever wears out: src/foe-worn.js) end foes
    // Each kind of enemy has a shape of its own (src/enemy-shapes.js), in true metres, with its paint in the
    // shape's own colours: one instanced mesh for the close shape and one for the far-off one, a kind. A mesh
    // with nothing in it is not drawn at all. The one colour a jet is free to be anything: a flash when it is
    // hit, soot as it takes damage, scorched black as it falls.
    const skin = withFar(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.25 }), far);
    const many = (shape, n) => {
      const m = new THREE.InstancedMesh(shape, skin, n);
      m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3);
      m.instanceColor.setUsage(THREE.DynamicDrawUsage); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.count = 0; m.frustumCulled = false; m.visible = false;
      return m;
    };
    this.foeMesh = {}; this.mslMesh = {}; this.borrowed = BORROWED;
    for (const kind of ENEMY_KINDS) this.foeMesh[kind] = { close: many(buildEnemyShape(kind, false, true), MAX_ENEMIES), far: many(buildEnemyShape(kind, true), MAX_ENEMIES) };
    this.standIns = Object.keys(STAND_IN).filter(kind => !ENEMY_KINDS.includes(kind));          // (kinds with no shape of their own yet: a plainer one, tinted)
    for (const kind of this.standIns) this.foeMesh[kind] = { close: many(buildEnemyShape(shapeOf(kind), false), 4), far: many(buildEnemyShape(shapeOf(kind), true), 4) };
    // and each missile its own: the short one (the standard missile, Quartet, the enemy's), the long one, the rocket
    for (const kind of MISSILE_KINDS) this.mslMesh[kind] = many(buildMissileShape(kind), MAX_MISSILES);
    this.mslTail = {};
    for (const kind of MISSILE_KINDS) this.mslTail[kind] = missileAnchors(kind).length / 2 + 0.25;          // how far behind its middle the motor burns
    const jetMeshes = [];
    for (const kind in this.foeMesh) jetMeshes.push(this.foeMesh[kind].close, this.foeMesh[kind].far);
    for (const kind of MISSILE_KINDS) jetMeshes.push(this.mslMesh[kind]);
    this.movingParts = new MovingParts(many, far); jetMeshes.push(...this.movingParts.meshes);          // foes: (turrets, the jammer's disc, fans) end foes
    this.jetMeshes = jetMeshes; this._many = many;
    // (the hangar's check asks that the enemy's paint is never the sheet the player's jet was repainted on. The
    // enemy has no sheet at all now; this stands where the old mesh stood so that check still has its answer.)
    this.enemyMesh = { material: { map: paint.map }, count: 0 };
    this.shards = new Shards(MAX_BITS, far); this.shards.mesh.geometry = scrapGeometry();          // (foes: bent, torn plates, not slabs)
    this.sprites = new Sprites(500, far, world.noise);
    this.ribbons = new Ribbons(30, 96, far, world.noise);
    this.trails = new Ribbons(36, 48, far, world.noise);       // the enemy jets' own: damage smoke, wingtip vapour, the smoke of wrecks and pieces
    this.honoursGoal = true;          // a heavy sent with a goal arrives facing it (the missions part need not turn it)
    // (the player's own jet, as the thing its pieces are thrown from when it is shot down)
    this.mine = { kind: 'player', k: KINDS.fighter, size: 1, pos: flight.pos, vel: this.player.vel, quat: flight.quat };
    this.tracers = new Tracers(96);            // the player's gun, and the ships' and bombers'
    this.beamMesh = new BeamMesh();
    this.ends = new Ends(this, far); this.scars = new Scars(this, far, world.noise); this.fireLight = new FireLight();
    this.chutes = new Chutes(far); this.thrown = null;          // the crews that got out (chutes.js); the piece _throw threw last
    this.fleet = new Fleet(far, world.noise);
    this.outposts = new Outposts(far, world.noise);
    // the enemy's missiles at the player (see FAIR in weapon-data.js): who is locking on to the player now, or null;
    // when anybody may next launch; before when no missile may arrive
    this.threat = null; this.restAt = 0; this.clearAt = 0; this.hitFrom = new THREE.Vector3(); this.effort = 0; this.pullDir = new THREE.Vector3(); this.wasFwd = new THREE.Vector3(); this.wayV = new THREE.Vector3(); this.wayA = new THREE.Vector3();
    this.jammer = null; this.jamSee = 1500; this.targetJammed = false; this.moving = 0;          // a jammer flying (big-foes.js); is it hiding the chosen target; how many jets are in the middle of a move
    this.floorNow = this.slopeX = this.slopeZ = 0;                // (and how it slopes there) how high the ground is under what is being thrown up just now (explode, groundBlast)
    this.crowd = 0; this.keep = 1;    // large puffs close to the eye, in screens, and how many of them are drawn (_drawParts)
    this.radars = 0;                  // radars standing (they help the missile sites)
    this.farAt = FAR_JET;             // how far from the camera a fighter changes to the simple shape (bigger kinds in proportion)
    // fortress: its parts are the last places in `enemies` (e.fort says which part; e.site and e.ship are true for them)
    playerIs(PLAYER_TARGET); this.playerTarget = PLAYER_TARGET;
    this.fortress = new Fortress(this, far, many, this.enemies.slice(-FORT_PARTS));
    jet.scene.add(...this.fortress.meshes);
    // foes: (behind the title: who comes in a mission of his own)
    this.carrier = new Carrier(this, far, many); jet.scene.add(...this.carrier.meshes);
    for (const k of ['hideout', 'cruiser', 'submarine', 'station', 'breakers']) this[k] = new Absent();
    this.greatFoes = m => {          // (m: great-foes.js, once it is here: main.js)
      if (!m || !(this.cruiser instanceof Absent)) return;
      jet.scene.add(...m.bringGreat(this, far, many, this.enemies.slice(-FORT_PARTS - CRUISER_PARTS, -FORT_PARTS), this.enemies.slice(-FORT_PARTS - CRUISER_PARTS - SUB_PARTS, -FORT_PARTS - CRUISER_PARTS)));          // (their parts stand just before the fortress' in `enemies`)
    };
    this.greatFoes(behind('great'));          // foes: end foes
    // end foes
    this.friendMids = new FriendMids(this, far, MAX_FRIENDS + 2);
    dressFoes(this.foeMesh, far, world.noise); dressMoving(this.movingParts, far, world.noise);          // (seams, glass and badges on the close enemy shapes: src/foe-look.js)
    // end fortress
    jet.scene.add(...jetMeshes, this.shards.mesh, ...this.fleet.meshes, ...this.outposts.meshes, this.ribbons.mesh, this.trails.mesh, this.tracers.mesh, this.sprites.mesh, this.beamMesh.mesh, ...this.chutes.meshes, ...this.ends.meshes, this.scars.mesh, this.scars.bodies.mesh);
  }
  _steer(dir, want, most) { steer(dir, want, most); }          // (for new-weapons.js)

  get alive() { let n = 0; for (const e of this.enemies) if (e.alive && !e.ship) n++; return n; }          // enemy jets left
  get shipsAlive() { let n = 0; for (const e of this.enemies) if (e.alive && e.ship && !e.site) n++; return n; }    // ships afloat
  get ships() { return this.enemies.filter(e => e.ship && !e.site && e.alive); }
  get sitesAlive() { let n = 0; for (const e of this.enemies) if (e.alive && e.site && !e.fort) n++; return n; }    // ground targets standing
  get sites() { return this.enemies.filter(e => e.site && !e.fort && e.alive); }
  get reach() { return (this.up?.eyes ?? 1) * (this.trait?.reach ?? 1); }      // how much further out this aircraft locks on than the first jet (its `eyes`)
  // (an aircraft that is hard to see, `up.quiet`, is locked on to that much slower: the one number of the rules it changes)
  get fair() {
    const F = FAIR[this.level.id] ?? FAIR.normal, q = this.up?.quiet ?? 1;
    if (q === 1) return F;
    if (this._hushOf !== F || this._hushQ !== q) { this._hushOf = F; this._hushQ = q; this._hush = { ...F, lock: F.lock * q }; }
    return this._hush;
  }
  get inbound() { let n = 0; for (const m of this.missiles) if (m.alive && m.target === PLAYER_TARGET) n++; return n; }
  toast(text, kind) { this.onToast?.(text, kind); }
  emit(name, a, b, c) { this.onEvent?.(name, a, b, c); }        // for the sound and the notice board: what just happened

  setEnabled(v) {
    this.enabled = v; this.calls?.drop();
    this.fortress.clear();          // fortress: end fortress
    this.hideout.clear(); this.cruiser.clear(); this.submarine.clear(); this.station.clear(); this.breakers.clear();          // foes: end foes
    for (const e of this.enemies) this._clear(e);
    for (const m of this.missiles) if (m.alive) this._end(m);
    for (const b of this.flak) b.t = 0;
    for (const f of this.friends) this._clearFriend(f);
    this._sweep();
    this.target = null; this.lock = 0; this.locked = false; this.jammer = null; this.targetJammed = false;          // (cleared away, not shot down: no news of it)
    this.wave = 0; this.waveTimer = 3;
  }
  // Clear away the pieces of broken aircraft.
  _sweep() { this.fleet.spill.clear(); this.chutes.clear(); this.ends.clear(); this.scars.clear(); for (const b of this.bits) if (b.alive) { b.alive = false; this.trails.close(b.ribbon); b.ribbon = -1; } }
  // A jet's smoke and wingtip trails, let go (what is in the air fades out by itself).
  _trailsOff(e) { const T = this.trails; T.close(e.trail); T.close(e.vapL); T.close(e.vapR); e.trail = e.vapL = e.vapR = -1; e.trailLv = 0; }

  // An enemy's place in the pool, emptied: whoever takes it next starts as a plain fighter.
  _clear(e) {
    if (e.hulk) this.ends.letGo(e);          // (what was falling in this place goes on without it)
    e.end = ''; e.pipe = -1; e.unseen = e.ashproof = false;
    e.alive = false; e.kind = 'fighter'; e.k = KINDS.fighter; e.size = 1; e.maxHp = 100; e.score = KINDS.fighter.score; e.spLock = 0; e.spCan = false; e.sink = 0; e.hasGoal = false; e.wreck = false; e.lead = null;
    e.fall = 0; e.arrived = false; e.burn = 0; e.pull = 0; e.aoa = 0; e.hitT = 0; e.prey = null; e.mate = null;
    e.jammed = false; e.truce = false; e.pal = null; e.second = null; e.trick = ''; e.mv = ''; e.twist = 0; e.hunt = null; e.way = ''; e.gate = -1; e.route = null; e.ace = null; e.craft = null; e.anchors = null; e.tint = null; e.force = '';
    e.wound = 0; e.mood = ''; e.role = ''; e.pack = 0; e.low = null; e.leaves = false; e.droop = 0;
    this._trailsOff(e);
  }

  _clearFriend(f) { f.tint = null; if (f.hulk) this.ends.letGo(f); f.end = ''; f.alive = false; f.pilot = null; f.fall = 0; f.home = false; f.dead = false; f.target = null; f.burn = 0; f.pull = 0; f.aoa = 0; f.hitT = 0; this._trailsOff(f); }

  // ---------------------------------------------------------------- the arsenal's switches
  // How hard the fight is: 'easy', 'normal' or 'hard'. Missile agility, how often enemies fire, the damage the
  // player takes and enemy armour all change at once.
  setLevel(id) {
    if (!LEVELS[id]) return this.level.id;
    const was = this.level.armour;
    this.level = LEVELS[id];
    // jets and ships already in the fight are re-armoured to match, keeping the share of their armour they have left
    if (this.level.armour !== was) {
      for (const e of this.enemies) {
        if (!e.alive) continue;
        const max = Math.round(e.k.armour * this.level.armour);
        e.hp = Math.max(1, Math.round(e.hp / e.maxHp * max)); e.maxHp = max;
      }
    }
    return this.level.id;
  }
  // Which special weapon is carried. Each keeps its own rounds, so changing over does not refill anything.
  setSpecial(id) {
    const W = SPECIALS[id];
    if (!W || W === this.special) return false;
    this.special = W;
    const S = this.sp;
    S.burst = 0; S.locks = 0; S.ready = Math.max(S.ready, this.now + 1);       // a moment to bring the new one up
    for (const e of this.enemies) e.spLock = 0;
    this.lock = 0; this.locked = false;
    return true;
  }
  // Which weapon the fire control fires: 'standard' (the missile) or 'special'.
  setWeapon(w) {
    w = w === 'special' ? 'special' : 'standard';
    if (w === this.weapon) return false;
    this.weapon = w; this.lock = 0; this.locked = false;          // each weapon locks by its own rules: start again
    return true;
  }
  // The rules the chosen target is locked by: the selected weapon's.
  get aim() { return this.weapon === 'special' ? this.special : MSL; }
  get specialAmmo() { return this.rounds[this.special.id]; }
  // (the missiles upgrade adds a press of each; the aircraft's `special` multiplies the lot, kept to whole presses)
  _carried(W) { return Math.max(W.burst, Math.round((W.carried + W.burst * this.up.extra) * (this.up.special ?? 1) / W.burst) * W.burst); }
  _rearm() { for (const id in SPECIALS) this.rounds[id] = this._carried(SPECIALS[id]); }
  // The hangar's upgrades, as levels 0 to 3: { armour, missiles, flares } (anything else in it is not the fight's
  // business). Armour takes less off per hit; missiles: more carried and quicker reloads; flares: more carried.
  // It refills the jet, so call it as a sortie starts (the arsenal does, on 'begin').
  // frame is the aircraft being flown (game.progress.airframe: { id, armour, missiles, special, gun, engines }; left
  // out, the one given last time): its armour divides every hit, it carries `missiles` in place of the first
  // jet's 60, `special` multiplies the rounds of every special weapon and `gun` the gun's damage. Each is fitted
  // here, once, on fresh numbers, and `up.airframe` says so: the hangar's own fitting stands aside when it sees it.
  setUpgrades(u, frame = this.frame) {
    const up = this.up = upgradeEffects(u), num = (v, d) => (Number.isFinite(+v) && +v > 0 ? +v : d);
    this.frame = frame ?? null;
    up.special = 1; up.gun = 1; up.engines = 1; up.quiet = 1; up.eyes = 1;      // (quiet: an enemy's lock takes that much longer; eyes: the player's own reach that much further)
    if (frame) {
      up.hit /= num(frame.armour, 1);
      up.ammo = Math.max(1, Math.round(up.ammo + num(frame.missiles, 60) - 60));
      up.special = num(frame.special, 1); up.gun = num(frame.gun, 1); up.engines = num(frame.engines, 1) >= 2 ? 2 : 1; up.quiet = num(frame.quiet, 1); up.eyes = num(frame.eyes, 1);
      up.airframe = frame.id ?? 'aircraft';
    }
    const P = this.player;
    P.ammo = this.up.ammo; P.flares = this.up.flareCount; this._rearm();
    return this.up;
  }

  // Clear the sky and put the player's jet back to new: used when a sortie starts or ends.
  reset() {
    this.fortress.clear();          // fortress: end fortress
    this.hideout.clear(); this.cruiser.clear(); this.submarine.clear(); this.station.clear(); this.breakers.clear(); this.carrier.clear();          // foes: end foes
    for (const e of this.enemies) this._clear(e);
    for (const f of this.friends) this._clearFriend(f);
    for (const m of this.missiles) if (m.alive) this._end(m);
    for (const p of this.parts) if (p.alive) { p.alive = false; if (p.ribbon >= 0) this.ribbons.close(p.ribbon); }
    this._sweep(); for (const t of this.tracers.items) t.alive = false;          // (no round of the last flight's flies on into this one)
    const P = this.player;
    Object.assign(P, { damage: 0, dead: false, respawn: 0, invuln: 0, kills: 0, losses: 0, score: 0, run: 0, ammo: this.up.ammo, flares: this.up.flareCount, flareT: 0, vy: 0, crashT: 0, fireT: 0, flashT: 0, low: false });
    for (const b of this.flak) b.t = 0;
    P.rails[0] = P.rails[1] = 0; P.railT.length = 0; this.railN = -1; this.gunWarm = 0;
    this.target = null; this.lock = 0; this.locked = false; this.firing = false; this.playerWreck = null;
    Object.assign(this.beam, { left: 0, on: null, near: null, held: 0, heat: 0 });
    this.chain = 0; this.chainAt = -99; this.hadTargets.length = 0; this.steppedAt = -9; this.cheerUntil = -1;
    this.wave = 0; this.waveTimer = 3.5; this.alarm = false; this.siteAlarm = false; this.jammer = null; this.targetJammed = false;
    this.threat = null; this.restAt = 0; this.clearAt = 0; P.flareAt = 0; P.flareNo = 0; P.flareUntil = 0; this.effort = 0;
    this._rearm();
    const S = this.sp;
    S.ready = 0; S.burst = 0; S.locks = 0; S.salvo.length = 0;
    this.weapon = 'standard';
  }

  // Send in a group of n enemy jets and return them. By default they arrive as a wave does: 8 km out, ahead of the
  // player and a little to one side. opts can say otherwise: bearing (degrees to the right of the player's nose),
  // distance and height (metres; height is above the sea), hold (seconds before they may fire), kind (a name for
  // what sort of enemy this is: 'fighter' unless said, or 'ace', 'heavy', 'drone'; see KINDS in weapon-data.js).
  // Each enemy carries kind, hp, maxHp and score. A heavy flies on along the line it arrived on; give it
  // goal: { x, z } to send it somewhere (it is 'through' when it gets there), or holdCourse: true to stop it ever
  // coming round for another run (then steer it with e.cx, e.cz).
  spawn(n, opts = {}) {
    const before = this.enemies.filter(e => e.alive);
    this._spawnWave(n, opts);
    return this.enemies.filter(e => e.alive && !before.includes(e));
  }

  // Send in one named ace, for a duel, and return him (src/duels.js says what he can be given).
  spawnAce(opts) { return spawnAce(this, opts); }
  // Two aces who work together: returns [first, second] (src/pairs.js).
  spawnPair(opts) { return spawnPair(this, opts); }

  // Places on the gorge's walls where a site can stand (src/routes.js; also what spawn's `route` can say).
  ledges(opts) { return ledges(this, opts); }

  // Is this point inside a cloud? Is there enough cloud between two points to hide one from the other?
  inCloud(p) { return this.world.cloudAt(p.x, p.y, p.z) > 0.08; }
  hidden(a, b) { return this.world.cloudBetween(a, b) > 1.1 || (this.landBetween ? !!this.landBetween(a, b) : false) || (b === this.player.pos && !!this.heat?.hid) || !!this.hush?.hides(a, b); }          // (or land; or he is low over lava: src/heat.js; or one of them is over a dark quarter: src/hush.js)

  // The world wrapped round under the player: bring everything along.
  shift(v) {
    this.fortress.shift(v);          // fortress: (its parts are carried by it) end fortress
    this.cruiser.shift(v); this.submarine.shift(v); this.carrier.shift(v); this.breakers.shift(v);          // foes: end foes
    for (const e of this.enemies) if (!e.fort && (e.alive || e.sink > 0 || e.wreck || e.fall > 0)) { e.pos.add(v); e.gx += v.x; e.gz += v.z; if (e.mood === 'wait') { e.homeX += v.x; e.homeZ += v.z; } }
    for (const f of this.friends) if (f.alive || f.fall > 0) f.pos.add(v);
    for (const b of this.bits) if (b.alive) b.pos.add(v);
    for (const b of this.flak) if (b.t > 0) b.pos.add(v);
    for (const m of this.missiles) if (m.alive) { m.pos.add(v); if (m.bomb) m.aimAt.add(v); }
    this.beam.from.add(v); this.beam.to.add(v); this.chutes.shift(v); this.ends.shift(v); this.scars.shift(v);
    for (const p of this.parts) if (p.alive) p.pos.add(v);
    this.ribbons.shift(v); this.trails.shift(v); this.tracers.shift(v);
  }

  // ---------------------------------------------------------------- waves
  // fortress: send in the Nightwharf (docs/MODELS-ENEMY.md): { x, y, z, heading, route, loop, speed, calm, drones }, all optional
  spawnFortress(opts) { return this.fortress.send(opts); }
  // foes: put the Underquay in the gorge: { gorge, calm, gates, after, guns, launchers, radio }, all optional (docs/MODELS-ENEMY.md)
  spawnHideout(opts) { return this.hideout.send(opts); }
  // the station at Farwatch: { calm, guns, launchers, after, radio }, all optional
  spawnStation(opts) { return this.station.send(opts); }
  // and send in the Ironwake: { x, z, heading, route, loop, speed, calm, opens, radio }, all optional
  spawnCruiser(opts) { return this.cruiser.send(opts); }
  // the Hollowtide: { target, salvos, each, after, x, z, heading, radio }; one winged missile by itself, already on its way: (from, to);
  // and helicopters: { n, lifters, x, z, goal, path, around, high, hold, armed }: all optional
  spawnSubmarine(opts) { return this.submarine.send(opts); }
  spawnWinged(from, to) { return sendWinged(this, from, null, to); }
  spawnHelis(opts) { return spawnHelis(this, opts); }
  spawnSkimmer(opts) { return spawnSkimmer(this, opts); }          // { x, z, heading, goal, stay, hold, armed }: src/skimmer.js
  // end foes
  // end fortress

  _flow(dt) {
    if (this.calls) { this.calls.tidy(dt); if (this.calls.step(dt)) return; }          // (what there is between the waves: calls.js)
    if (this.alive > 0 || this.fortress.busy || this.cruiser.busy || this.submarine.busy) return;          // fortress: no wave while it flies (or the cruiser is afloat). end fortress
    this.waveTimer -= dt;
    if (this.waveTimer > 0) return;
    this.wave++;
    const P = this.player, mix = waveMix(this.wave);
    // fortress: every tenth wave is the Nightwharf by itself
    if (this.fortress.due(this.wave) || this.cruiser.due(this.wave) || this.submarine.due(this.wave)) {          // (foes: the cruiser every thirteenth, the submarine the seventh and every fourteenth after. end foes)
      P.ammo = this.up.ammo; P.flares = this.up.flareCount; this._rearm(); if (!P.dead) P.damage = Math.max(0, P.damage - 34);
      (this.cruiser.due(this.wave) ? this.cruiser : this.submarine.due(this.wave) ? this.submarine : this.fortress).arrive(); if (this.fortress.busy) this.calls?.met(this.fortress);
      return;
    }
    // end fortress
    let n = 0, duo = '';
    if (duoDue(this.wave)) [n, duo] = duoWave(this, this.wave);          // (now and then two aces with names, who work together: pairs.js)
    // (round 11: four fighters or more come as two flights, from two sides of the sky, not all down one line)
    else if (mix.length === 1) {
      n = mix[0][1];
      const first = n >= 4 ? n >> 1 : n, bearing = rnd(28), side = Math.random() < 0.5 ? -1 : 1;
      this._spawnWave(first, { bearing, distance: 6600 });          // (round 21: from 8,200 m and 9,000: every wave began with twelve seconds of nobody; round 22: from 7,300 and 8,400)
      if (n > first) this._spawnWave(n - first, { bearing: bearing + side * (55 + Math.random() * 35), distance: 7700 });
    }
    else {
      // a mixed wave: the fighters lead, the guests come in behind and to one side of them
      const bearing = rnd(28), side = Math.random() < 0.5 ? -1 : 1;
      for (let i = 0; i < mix.length; i++) {
        n += mix[i][1];
        this._spawnWave(mix[i][1], { kind: mix[i][0], bearing: bearing + side * i * 9, distance: 6800 + i * 800 });
      }
    }
    P.ammo = this.up.ammo; P.flares = this.up.flareCount; this._rearm();
    if (!P.dead) P.damage = Math.max(0, P.damage - 34);
    // now and then there is a convoy on the sea as well
    const skims = skimmerWave(this, this.wave); n += skims;          // foes: (over open sea, every sixth: it comes instead of the convoy) end foes
    const convoy = !skims && this.convoys && this.wave % CONVOY_EVERY === 2 && this.shipsAlive === 0 && this._convoy().length > 0;
    const helis = this.level.id !== 'hard' && this._escortNear() ? 0 : heliWave(this, this.wave); n += helis;          // foes: (two or three helicopters over land that is near) end foes
    this.toast(`Wave ${this.wave}: ${duo || (mix.length === 1 ? n + ' bandits' : waveWords(this.wave))}${convoy ? ' + convoy' : ''}${skims ? ' + a skimmer' : ''}${helis ? ' + helicopters' : ''}${this.calls?.note(this.wave) ?? ''}`, 'info');       // a mixed wave says what is in it
    this.waveAt = this.now; this.touched = false;
    this.emit('wave', this.wave, n);
  }

  // An escort of the last convoy still afloat and near? Then no helicopters as well: a poor pilot had flak, two sorts of guns and four fighters
  // on him for over a minute (round 14; not on Hard).
  _escortNear() { for (const e of this.enemies) if (e.alive && e.ship && !e.site && e.k.gunRange > 0 && e.dist < 9000) return true; return false; }

  _spawnWave(n, opts = {}) {
    const P = this.player, k = KINDS[opts.kind] ?? KINDS.fighter;
    // out ahead of the player, swung to one side, coming this way
    _a.set(P.fwd.x, 0, P.fwd.z).normalize().applyAxisAngle(UP, opts.bearing != null ? -opts.bearing * DEG : rnd(28 * DEG));
    _b.copy(P.pos).addScaledVector(_a, opts.distance ?? 8200);
    _b.y = opts.height ?? (k.low ? k.low + 80 : clamp(P.pos.y + rnd(700), 1500, 5200));          // (a gunship comes in low)
    _c.crossVectors(_a, UP);
    const G = this.tops ?? this.ground;
    let last = null, buddy = null;
    const box = k.brain === 'bomber' && n > 1 ? [] : null;
    for (let i = 0; i < n; i++) {
      // (a place in the pool whose last jet is still falling is taken only when there is no other: its fall is cut short)
      const e = this.enemies.find(x => !x.alive && !x.ship && !(x.fall > 0)) ?? this.enemies.find(x => !x.alive && !x.ship);
      if (!e) break;
      // aces sent together fly as pairs: the first and second are each other's partner, the third and fourth, and so on
      e.mate = null; e.pal = null; e.second = null; e.prey = null;
      // so do fighters, as leader and second (e.pal is the second's leader); and each ace has a favourite trick (pilots.js)
      if (k.id === 'fighter') { if (buddy) { e.pal = buddy; buddy.second = e; buddy = null; } else buddy = e; }
      e.pipe = -1; e.wound = 0; e.made = false; e.mood = ''; e.low = null; e.guard = 0; e.droop = 0; e.role = ''; e.alone = ''; e.pack = 0; e.leaves = opts.leaves ?? this.enabled;          // (wounded, he may run for home in free flight; never from a mission, unless it says so)
      e.trick = k.id === 'ace' ? opts.trick ?? TRICKS[(this.aceN = (this.aceN ?? 0) + 1) % TRICKS.length] : '';
      e.nearN = 0; e.nearT = 0; e.nervesT = 0; e.rear = 0;
      e.wing = null; e.ace = null; e.craft = null; e.anchors = null; e.tint = null; e.force = '';          // (a named ace's own things: duels.js)
      e.way = ''; e.wayT = 0; e.gate = -1; e.fired = false; e.shots = 0; { const two = k.id === 'fighter' ? 2 : 1, m = Math.ceil(n / two); e.lane = m > 1 ? (2 * Math.floor(i / two) - m + 1) / (m - 1) : 0; } e.route = null; e.awayX = e.awayY = e.awayZ = 0;          // (whose turn it is: pilots.js)
      e.mv = ''; e.twist = 0; e.mvWait = 2 + Math.random() * 4; e.jammed = false; e.huntT = 0; e.hunt = opts.hunt ?? null; e.see = true; e.seeT = 0;
      if (k.jink > 0) { if (last) { e.mate = last; last.mate = e; last = null; } else last = e; }
      this._trailsOff(e); e.fall = 0; e.pull = 0; e.aoa = 0; e.burn = 0; e.hitT = 0;
      e.alive = true; e.state = 'attack';
      e.kind = k.id; e.k = k; e.size = k.size; e.score = k.score;
      e.hp = e.maxHp = Math.round(k.armour * this.level.armour);
      e.pos.copy(_b).addScaledVector(_c, (i - (n - 1) / 2) * 420 * k.gap).addScaledVector(_a, (i % 2) * 380 * k.gap);
      e.pos.y += (i % 3 - 1) * 160 * k.gap;
      if (G) e.pos.y = Math.max(e.pos.y, G(e.pos.x, e.pos.z) + (k.low ?? 300));          // never inside the land
      if (G && !k.low && !opts.route) for (let j = 1; j < 6; j++) e.pos.y = Math.max(e.pos.y, G(e.pos.x + (P.pos.x - e.pos.x) * j * 0.14, e.pos.z + (P.pos.z - e.pos.z) * j * 0.14) + 200);          // (nor behind a mountain it would have to climb in its first seconds)
      e.fwd.subVectors(P.pos, e.pos); e.dist = e.fwd.length(); e.fwd.normalize();
      e.speed = 285 * k.speed; e.bank = 0; e.turn = (21 + Math.random() * 7) * DEG * k.turn;
      // the first wave holds its fire until after the first pass (a hold that was asked for is kept to the second)
      e.cooldown = (opts.hold ?? (this.wave <= 1 ? 13 : 5) * k.hold) + Math.random() * 7;
      e.cx = e.fwd.x; e.cz = e.fwd.z;                    // the line a bomber holds
      // a bomber may be given somewhere to go: it flies there, and is 'through' when it arrives
      e.hasGoal = (k.brain === 'bomber' || k.brain === 'gunship') && opts.goal != null && Number.isFinite(opts.goal.x) && Number.isFinite(opts.goal.z);
      if (e.hasGoal) {
        // it arrives already flying for its goal, not wheeling round from the way the player lies (combat.honoursGoal says so)
        e.gx = opts.goal.x; e.gz = opts.goal.z;
        const gx = e.gx - e.pos.x, gz = e.gz - e.pos.z, h = Math.hypot(gx, gz);
        if (h > 1) { e.fwd.set(gx / h, 0, gz / h); e.cx = e.fwd.x; e.cz = e.fwd.z; }
      }
      e.holdCourse = !!opts.holdCourse;                  // (or told never to come round: whoever sent it steers it with cx, cz)
      e.side = i < n / 2 ? 1 : -1; e.gunT = 0; e.jink = 0; e.jinkT = 2 + Math.random() * 3;       // which side a drone of a swarm goes round: the half it is in
      e.spLock = 0; e.spCan = false; e.spT = 0; e.spHid = false;
      e.orbit = Math.random() * 6; e.flared = 0; e.flareT = 0; e.timer = 0; e.smokeT = 0;
      e.vel.copy(e.fwd).multiplyScalar(e.speed);
      if (opts.route && k.brain === 'dogfight') startRoute(this, e, opts.route, i);          // (down a gorge: routes.js)
      attitude(e.fwd, 0, e.right, e.quat);
      if (k.id === 'fighter' && this.enabled && n > 3 && i < 2) borrow(this, e);          // foes: (free flight: now and then the leading pair flies something else) end foes
      box?.push(e);
    }
    if (box) boxUp(box);          // (bombers sent together fly close: big-foes.js)
  }

  // ---------------------------------------------------------------- friends
  // Send in n friendly aircraft and return them. opts: aircraft (the id of a flyable aircraft: the one the player
  // flies unless said), bearing (degrees to the right of the player's nose: 135 unless said, back on the right
  // quarter), distance (metres: 180 unless said), height (above the sea: the player's own unless said), hold
  // (seconds before they may fire). Sent close (inside 1,500 m) they arrive in formation, flying the player's way;
  // from further off they arrive heading for the player, as a relief flight does. Four at most.
  // spread: metres between the aircraft of a pair or a flight (160 unless said), kept while they come in from far off.
  // Each friend carries friend: true, name ('Ember Two' ...), aircraft, alive, hp, maxHp, pos, vel, home (hit hard
  // and leaving), kills, target (the enemy jet it is after).
  spawnFriends(n = 1, opts = {}) {
    const P = this.player, out = [], F = this._friendKind(opts.aircraft ?? this.frame?.id ?? FIRST_JET);
    if (!F) return out;
    const dist = opts.distance ?? 180, near = dist < 1500, G = this.tops ?? this.ground;
    // (spread: metres between the aircraft of a pair or a flight. It was 70, and two marks far off lay on each other.)
    const spread = clamp(+(opts.spread ?? 160) || 160, 40, 800);
    _a.set(P.fwd.x, 0, P.fwd.z);
    if (_a.lengthSq() < 1e-6) _a.set(0, 0, -1);
    _a.normalize();
    _d.copy(_a).applyAxisAngle(UP, -(opts.bearing ?? 135) * DEG);          // toward where they are put
    _c.crossVectors(_a, UP);                                                 // the player's right, on the level
    for (let i = 0; i < n; i++) {
      const f = this.friends.find(x => !x.alive && !(x.fall > 0)) ?? this.friends.find(x => !x.alive);
      if (!f) break;
      this._clearFriend(f);
      f.alive = true; f.aircraft = F.id; f.anchors = F.anchors; f.mesh = F.mesh;
      f.hp = f.maxHp = FRIEND.armour; f.kills = 0; f.state = 'attack';
      const row = (i + 1) >> 1, side = i % 2 ? -1 : 1;                       // the second and later ones step out and back
      f.pos.copy(P.pos).addScaledVector(_d, dist).addScaledVector(_c, side * row * spread).addScaledVector(_a, -row * spread * 0.7);
      f.fan = side * row * spread; f.head = Math.atan2(_a.z, _a.x); f.formed = false; f.away = false; f.broke = false; f.flakT = 0; f.flakOk = 0;          // (fan: how far out it stays while coming in from far off)
      f.pos.y = opts.height ?? P.pos.y + (near ? 0 : 300);
      if (G) f.pos.y = Math.max(f.pos.y, G(f.pos.x, f.pos.z) + 300);
      if (near) f.fwd.copy(_a); else f.fwd.subVectors(P.pos, f.pos).setY(0).normalize();
      f.speed = near ? clamp(P.speed || 285, 200, 420) : 300; f.bank = 0; f.turn = (24 + Math.random() * 4) * DEG;
      f.cooldown = (opts.hold ?? 3) + Math.random() * 3; f.side = side; f.orbit = Math.random() * 6; f.flared = 0; f.flareT = 0; f.pickT = 0; f.gunT = 0;
      f.vel.copy(f.fwd).multiplyScalar(f.speed);
      attitude(f.fwd, 0, f.right, f.quat);
      // where it keeps station when there is nothing to fight: out on the player's wing, each pair further out and back
      // (seen in the real game in round 6: on the wing and a little behind, it was behind the camera and the player
      // never saw it. So its place is out to the side and AHEAD of the player, upper right of the picture, clear of
      // the nose and the gun's line; the second pair sit further out and not so far ahead.)
      f.wingX = (f.slot % 2 ? -1 : 1) * (38 + 40 * (f.slot >> 1)); f.wingZ = -(78 - 26 * (f.slot >> 1));
      f.rollT = -1; f.steadyT = 0;
      f.wound = 0; f.chaseT = 0; f.helpAt = 0; f.order = null; f.low = 400; f.runT = 0; f.flashT = 0; f.gunN = 0; f.after = opts.after === 'ships' || opts.after === 'sites' ? opts.after : 'jets';
      out.push(f);
    }
    if (out.length && !opts.quiet) this.emit('friends', out.length);
    return out;
  }
  // Send a friend home (or every one of them: 'all'), as one that is hit hard goes: it turns away, climbs, and is
  // gone once well clear ('friend:gone'). The same news as then: 'friend:home' (the friend, 'sent'), and the
  // wingman's own line. With { quiet: true } the news says 'quiet' and nothing is said or shown (for a mission
  // with a line of its own). Returns how many went.
  sendHome(who = 'all', opts = {}) {
    let n = 0;
    for (const f of this.friends) {
      if (!f.alive || f.home || (who !== 'all' && who !== f)) continue;
      f.home = true; f.target = null; f.order = null; f.formed = false; n++;
      if (!opts.quiet) this.toast(`${f.name} is heading home`, 'info');
      this.emit('friend:home', f, opts.quiet ? 'quiet' : 'sent');
    }
    return n;
  }
  // Take a friend out of the sky with no news (or all of them, with nothing given).
  removeFriend(f) { if (f) { if (f.friend) this._clearFriend(f); } else for (const x of this.friends) this._clearFriend(x); }
  get friendsAlive() { let n = 0; for (const f of this.friends) if (f.alive) n++; return n; }

  // One kind of friendly aircraft: its far-off shape in the friendly paint as one instanced mesh, and the places
  // on it that the smoke, glows and lights need, in the form the enemy shapes give theirs. Built the first time
  // that kind is asked for; an aircraft that cannot be built is flown as the first jet.
  _friendKind(id) {
    let F = this.friendMesh[id];
    if (F) return F;
    if (F === null) return id !== FIRST_JET ? this._friendKind(FIRST_JET) : null;
    if (!F && !shapeHere(id)) { wantShape(id); return this._friendKind(FIRST_JET); }      // smooth: (its script has not come yet: the first jet's shape this time) end smooth
    if (id === 'transport') { F = this.friendMesh[id] = this.friendMids.transport(); this.ends.expect(F); return F; }          // foes: (no player's aircraft: a shape of its own, src/enemy-shapes.js) end foes
    try {
      const model = buildAircraft(id, { far: true }), A = model.anchors, shape = friendShape(model);
      // (an aircraft with no cheap far-off shape yet comes back in full detail, twelve thousand triangles: too many
      // to draw four of on a phone, so it is flown as the first jet's shape until its module offers `far`)
      if (shape.attributes.position.count / 3 > FRIEND_MOST && id !== FIRST_JET) { shape.dispose(); throw new Error('no far shape'); }
      const mesh = this._many(shape, MAX_FRIENDS + 2);          // (and two for aces: duels.js)
      this.jetMeshes.push(mesh); this.jet.scene.add(mesh);
      F = { id, mesh, triangles: mesh.geometry.attributes.position.count / 3, anchors: {
        nozzles: A.flames?.length ? A.flames : [new THREE.Vector3(0, 0, model.size.length * 0.48)], nozzleRadius: 0.33 * (A.flameWide ?? 1),
        wingtips: A.wingtips, finTop: A.lights?.tail ?? null, gun: A.gun ?? null, length: model.size.length,
      } };
    } catch (err) { F = null; }
    this.friendMesh[id] = F; if (F) this.ends.expect(F);
    return F ?? (id !== FIRST_JET ? this._friendKind(FIRST_JET) : null);
  }

  // The enemy jet a friend goes for: the nearest to it that is part of the player's fight, but not one another
  // friend already has, and not the player's own target while there is another to be had.
  _friendPick(f) {
    const P = this.player;
    let best = null, bs = 1e9;
    // Ordered to attack the player's target: that one (a jet, a ship or a ground target) until it is down, and
    // then it is its own master again. Ordered to cover: whoever is close behind the player or out on the
    // beam, and nobody else; with nobody there it holds its place on the wing.
    if (f.order === 'attack') { const t = this.orderTarget; if (t && t.alive) return t; f.order = null; this.emit('order:done', f); }
    if (f.order === 'cover') {
      for (const e of this.enemies) {
        if (!e.alive || e.ship) continue;
        const d = _x.subVectors(e.pos, P.pos).length();
        if (d > COVER || _x.dot(P.fwd) > 0.25 * d || d >= bs) continue;
        bs = d; best = e;
      }
      return best;
    }
    // sent after ships or ground targets (spawnFriends' `after`): the nearest of those while any is left
    if (f.after !== 'jets') {
      for (const e of this.enemies) {
        if (!e.alive || !e.ship || (f.after === 'sites') !== !!e.site) continue;
        const d = e.pos.distanceToSquared(f.pos);
        if (d < bs && d < 20000 * 20000) { bs = d; best = e; }
      }
      if (best) return best;
      bs = 1e9;
    }
    const reach = f.wound > 1 ? 3500 : 9000;          // (badly hurt, he stays with the player and takes on only what comes close)
    for (const e of this.enemies) {
      if (!e.alive || e.ship || e.pos.distanceToSquared(P.pos) > reach * reach) continue;
      let d = e.pos.distanceTo(f.pos);
      if (this.help.e === e && this.help.f !== f) d -= 2500;          // (another friend has called for help with this one)
      for (const o of this.friends) if (o !== f && o.alive && o.target === e) d += 2500;
      if (e === this.target) d += 1200;
      d -= worth(this, e); if (e.mood === 'home' && e !== f.target) d += 3500;          // (one who runs for home is the player's to finish, or not; unless he was the friend's own: he sees that one through)
      if (e === f.target) d -= 500;          // (the one on the player's tail first; and he does not change his mind for nothing)
      if (d < bs) { bs = d; best = e; }
    }
    return best;
  }
  // The friend an enemy jet goes for in place of the player (null: the player). Its attention is shared out
  // (round 7; it used to want a friend plainly nearer than the player, and the wingman was never hit): everyone it
  // could go for has a weight, greater the nearer they are, for one in front of its nose, for one whose tail it
  // is on and for one that is shooting at it, and it picks by those weights. The player's counts for more
  // (PREY_ME): the fight is still the player's. dist: how far off the player is.
  _prey(e, dist) {
    const P = this.player;
    let total = P.dead ? 0 : PREY_ME * this._preyWeight(e, P, dist, this.target === e), pick = null;
    for (const f of this.friends) {
      if (!f.alive || f.home) continue;
      const w = this._preyWeight(e, f, f.pos.distanceTo(e.pos), f.target === e);
      total += w;
      if (w > 0 && Math.random() * total < w) pick = f;
    }
    return pick;
  }
  _preyWeight(e, T, d, shooting) {
    if (d > 9000) return 0;
    _x.subVectors(T.pos, e.pos);
    const front = _x.dot(e.fwd) / Math.max(d, 1), tail = Math.max(0, _x.dot(T.fwd) / Math.max(d, 1));          // 1: dead ahead of its nose; 1: it sits dead astern
    return (1 + 0.6 * front) * (1 + 0.4 * tail) * (shooting ? 1.4 : 1) / (d + 800);
  }
  // An order for every friend in the sky: 'attack' (the enemy the player has chosen: false if there is none),
  // 'cover' (back to the wing, and go for whoever comes in behind the player), or null (as they see fit).
  // News 'order' (the order, the target of an attack).
  order(kind) {
    if (kind === 'attack') { const t = this.target; if (!t || !t.alive) return false; this.orderTarget = t; }
    else if (kind !== 'cover') kind = null;
    let n = 0;
    for (const f of this.friends) {
      if (!f.alive || f.home || f.pilot) continue;
      f.order = kind; f.pickT = 0; f.runT = 0; n++;
      if (kind === 'attack') f.cooldown = Math.min(f.cooldown, 1.5);          // (and it gets on with it)
    }
    if (n) this.emit('order', kind, kind === 'attack' ? this.orderTarget : null);
    return n > 0;
  }
  // the order the friends are under now ('attack', 'cover' or null)
  get ordered() { for (const f of this.friends) if (f.alive && !f.home && f.order) return f.order; return null; }
  // the nearest friend within `range` of a place (for the enemy's guns), or null
  _friendNear(pos, range) {
    let best = null, bd = range * range;
    for (const f of this.friends) { if (!f.alive) continue; const d = f.pos.distanceToSquared(pos); if (d < bd) { bd = d; best = f; } }
    return best;
  }
  _after(f) { let n = 0; const M = this.missiles; for (let i = 0; i < M.length; i++) if (M[i].alive && M[i].target === f) n++; return n; }          // missiles after a friend

  // A friend for one step: it flies as an enemy jet does (_fly: bank, pull, burner; _wear: smoke when hit), picks
  // its own target, and fires real missiles and its gun at it. Hit hard, it leaves for home.
  _friend(f, dt) {
    if (f.pilot) return f.pilot(f, dt);          // (one a mission flies itself: a transport, src/mission-convoy.js)
    friendWounds(this, f);
    const P = this.player, k = f.k, goal = _b;
    f.dist = f.pos.distanceTo(P.pos);
    // is one of the enemy's missiles coming for it? Flares, and a break across its path
    let threat = null, td = 1e9;
    for (let i = 0, M = this.missiles; i < M.length; i++) { const m = M[i];
      if (!m.alive || m.target !== f) continue;
      const d = m.pos.distanceTo(f.pos);
      if (d < td) { td = d; threat = m; }
    }
    const close = threat && td < 2400;
    if (!close) { f.flared = 0; f.broke = false; }
    else {
      if (!f.broke) { f.broke = true; f.away = true; this.emit('friend:break', f, 'missile'); }          // (said once a missile)
      if ((f.flareT -= dt) <= 0 && td < k.flareAt) { f.flareT = k.flareEvery; f.flared++; this._flares(f.pos, f.vel, 1); }
    }
    if ((f.pickT -= dt) <= 0 || (f.target && !f.target.alive)) { f.pickT = 1.2 + Math.random(); const was = f.target; f.target = f.home ? null : this._friendPick(f); if (f.target && f.target !== was) engaged(this, f, f.target); }
    const t = f.target;
    let rate = f.turn, want = 290;
    f.state = 'attack'; f.low = 400;
    if (f.home) {
      // hit hard: away from the player and the fight, climbing, and gone once it is well clear
      if (f.dist > 9000) { this._clearFriend(f); this.emit('friend:gone', f); return; }
      _c.subVectors(f.pos, P.pos).setY(0);
      if (_c.lengthSq() < 1) _c.copy(f.fwd).setY(0);
      _c.normalize();
      goal.copy(f.pos).addScaledVector(_c, 4000); goal.y = Math.max(f.pos.y + 200, 3200);
      want = 330;
    } else if (close) {
      f.state = 'evade';
      _c.subVectors(f.pos, threat.pos).normalize();
      _d.crossVectors(_c, UP).normalize().multiplyScalar(f.side);
      goal.copy(f.pos).addScaledVector(_d, 1500).addScaledVector(_c, 500);
      goal.y += f.pos.y > 1500 ? -700 : 500;
      rate *= 1.3; want = 340;
    } else if (this.now < f.flakT) {
      // flak bursting about it (see _burst): hard round to its own side and up for a few seconds, burner lit, and
      // then back to what it was doing. Turning is the answer to flak, for a friend as for the player.
      f.state = 'evade';
      _c.set(f.fwd.x, 0, f.fwd.z).normalize();
      _d.crossVectors(_c, UP).multiplyScalar(f.side);
      goal.copy(f.pos).addScaledVector(_d, 1500).addScaledVector(_c, 500); goal.y += 450;
      rate *= 1.3; want = 340;
    } else if (this.help.f === f && drags(this, f, goal)) {          // (one on his tail and nobody to shoot it off: across the player's nose with it)
      f.state = 'evade'; f.away = true; rate *= 1.15; want = 340;
    } else if (t) {
      f.away = true;
      _a.subVectors(t.pos, f.pos);
      const d = _a.length(), cos = _a.dot(f.fwd) / Math.max(d, 1), surf = t.ship;          // (surf: a ship or a ground target)
      goal.copy(t.pos).addScaledVector(t.vel, clamp(d / 900, 0, 2));
      want = clamp(255 + (d - 900) * 0.06, 225, 390); if (!surf) rate *= 1.2;
      if (surf) {
        // a ship or a ground target: a level run in, five hundred metres up, missiles from well out, then on
        // past it and round again (never a dive at the sea)
        if (f.runT > 0) { f.runT -= dt; goal.copy(f.pos).addScaledVector(_c.set(f.fwd.x, 0, f.fwd.z).normalize(), 3000); }
        else if (d < 1300) f.runT = 6 + Math.random() * 3;
        goal.y = Math.max(t.pos.y, this.ground?.(f.pos.x, f.pos.z) ?? 0) + 520; want = 290;
      }
      f.cooldown -= dt;
      // a real missile, when it is placed for one (a little less sure than the player's own)
      if (f.cooldown <= 0 && (surf ? d > 1300 && d < 4200 && cos > Math.cos(25 * DEG) && !(f.runT > 0) && !this.hidden(f.pos, _c.copy(t.pos).setY(t.pos.y + 30))
        : d > 600 && d < 3800 && cos > Math.cos(20 * DEG) && !this.hidden(f.pos, t.pos))) {
        f.cooldown = (5 + Math.random() * 4) * (f.wound > 1 ? 1.5 : 1);          // (round 21: 5 to 9 s, from 6 to 11: he had one kill in ten)
        const m = this._offRail(this._launch(_c.copy(f.pos).addScaledVector(UP, -0.9), f.fwd, f.speed + 40, t, true, true, f), DROP * 0.7);
        if (m) { m.dmg = MSL.damage * 0.85; m.turn = MSL.turn * 0.72; }
      }
      // and its gun, close in with the nose on: every third round a tracer, as the player's
      f.gunT -= dt;
      if (d < 850 && f.gunT <= 0 && !surf) {
        const tof = d / GUN.speed;
        _d.copy(_a).addScaledVector(t.vel, tof).addScaledVector(f.vel, -tof).normalize();
        if (_d.dot(f.fwd) > Math.cos(5 * DEG)) {
          f.gunT = 0.1; f.flashT = this.now + 0.045;          // (a flash at its muzzle with every round, as the player's gun has)
          this._friendMuzzle(f, _c);
          const r = this.tracers.fire(_c, _d.multiplyScalar(GUN.speed).add(f.vel));
          if (r) { r.by = f; r.dim = ((f.gunN = (f.gunN ?? 0) + 1) % 3) !== 0; }
        }
      }
      if (d < 260 && !surf) goal.copy(f.pos).addScaledVector(_a, -3).addScaledVector(UP, 300);      // do not ram
    } else {
      // nothing to fight: back on the player's wing. Close by, it flies the player's own way at the player's
      // speed, easing into its place; from further off it comes straight for that place.
      // (Its place is laid off the player's heading over the ground. With the nose straight up there is none, and
      // over the top of a loop it turns right about: so it goes by a steadied heading, f.head, which comes round at
      // no more than FORM.turn and is left alone while the player's nose is near the vertical.)
      const fx = P.fwd.x, fz = P.fwd.z, h = Math.hypot(fx, fz);
      if (h > 0.35) {
        let turn = Math.atan2(fz, fx) - f.head;
        turn -= Math.round(turn / (2 * Math.PI)) * 2 * Math.PI;
        f.head += clamp(turn, -FORM.turn * dt, FORM.turn * dt);
      }
      const hx = Math.cos(f.head), hz = Math.sin(f.head);
      const Q = this.flight?.quat;
      if (Q?.isQuaternion) {
        if (f.formed) f.frame.slerp(Q, ease(dt, FORM.frame)); else f.frame.copy(Q);
        _c.set(f.wingX, 5 * (f.slot + 1), f.wingZ).applyQuaternion(f.frame);
        // (how fast its place is swinging round the player, so that it is flown to where the place is going)
        if (f.formed) { f.offV.subVectors(_c, f.off).multiplyScalar(1 / Math.max(dt, 1e-4)); if (f.offV.lengthSq() > FORM.swing * FORM.swing) f.offV.setLength(FORM.swing); } else f.offV.set(0, 0, 0);
        f.off.copy(_c); _c.add(P.pos);
        if (f.wound > 1) withPlayer(this, f, _c);
      } else _c.set(P.pos.x - hz * f.wingX - hx * f.wingZ, P.pos.y + 5 * (f.slot + 1), P.pos.z + hx * f.wingX - hz * f.wingZ);
      _a.subVectors(_c, f.pos);
      // (on station it goes down with the player, to seventy metres over the sea or the land: seen in round 6, it
      // sat five hundred metres above a player flying low and was no wingman at all)
      f.low = clamp(P.pos.y - (this.ground?.(P.pos.x, P.pos.z) ?? 0) - 15, 70, 400);
      const off = _a.length(), along = _a.dot(P.fwd);
      if (off < 170 && f.away) { f.away = false; this.emit('friend:back', f); }          // (back on the wing after a fight or a break: said once)
      // in its place, or near it: it flies as the player flies (see _form), through the hardest turn it can follow
      // (not through a snap turn: he does not swing broadside with the player, he flies on, comes round after him and falls in again)
      const thrown = this.flight?.snap > 0.02 || this.flight?.aoa > 0.5;
      if (!P.dead && !thrown && (off < FORM.near || (f.formed && off < FORM.far))) { f.formed = true; this._form(f, _c, dt); this._wear(f); return; }
      f.formed = false;
      if (off > 1200) {          // (a long way back, it comes on at full burner, as far out to its side as it was sent)
        goal.copy(_c).addScaledVector(P.vel, Math.min(off / 400, 3)); want = clamp(P.speed + 60 + off * 0.1, 300, 600);
        if (f.fan) { goal.x -= hz * f.fan; goal.z += hx * f.fan; }
      } else {
        // (it steers for a point a long way ahead of its place, so it slides into station and does not weave about it)
        goal.copy(_c).addScaledVector(P.fwd, 1300); rate *= 0.7;
        want = clamp(P.speed + clamp(along * 0.5, -70, 130), 150, 520);
      }
    }
    if (f.formed && (t || close || f.home)) f.formed = false;
    clearOfFire(this, f);
    const F = flies(this, f, rate, want);          // (hurt, he flies hurt, as they do)
    this._fly(f, goal, F.rate, F.want, dt);
    this._wear(f);
  }
  // A friend on station, for one step. Its place is where it is going and the player's own velocity is how: it
  // closes what is left like a damped spring, with no more push than a hard turn of its own, and its wings follow
  // the player's a moment late. So it rolls, pulls and loops with the player and stays in the picture, sliding a
  // little wide in a hard turn; a turn it cannot follow carries it out past FORM.far, and it flies itself back.
  _form(f, place, dt) {
    if (this.ground) {          // (a hill, a wall of the fjord or an iceberg between him and his place: over it. Looked for seven times a second)
      const G = this.tops ?? this.ground, v = f.vel;
      if (this.now >= f.landAt || f.landAt > this.now + 0.2) { f.landAt = this.now + 0.14; f.landOn = f.pos.y > 4200 ? 0 : Math.max(0, G(f.pos.x + v.x * 0.7, f.pos.z + v.z * 0.7), G(f.pos.x + v.x * 1.5, f.pos.z + v.z * 1.5), G(f.pos.x + v.x * 2.6, f.pos.z + v.z * 2.6)); }
      if (place.y < f.landOn + 62) place.y = f.landOn + 62;
    }
    // The sky is clear and he is back in his place beside a player who flies steadily: one slow roll all the way round, a little up and out for
    // room (round 20: the quarter of a minute between two waves had nothing in it to look at). Once for each clear sky, one friend. News: 'friend:roll' (f)
    if (this.now < this.cheerUntil) {
      f.steadyT = this.effort < 0.35 && f.wound < 2 && place.distanceToSquared(f.pos) < 900 ? f.steadyT + dt : 0;
      if (f.steadyT > 0.9 && this.alive === 0 && !this.player.dead) { this.cheerUntil = -1; f.rollT = 0; f.steadyT = 0; this.emit('friend:roll', f); }
    }
    let spin = 0;
    if (f.rollT >= 0) {
      const t = (f.rollT += dt) / ROLL, k = Math.min(1, t), up = Math.sin(Math.PI * k);
      spin = k * k * (3 - 2 * k) * Math.PI * 2 * (f.wingX < 0 ? -1 : 1);          // (over the top, away from the player)
      const Q = this.flight?.quat; if (Q?.isQuaternion) place.add(_x.set(Math.sign(f.wingX || 1) * 9 * up, 8 * up, 0).applyQuaternion(Q));
      if (t >= 1.35) f.rollT = -1;
    }
    const P = this.player, was = _n.copy(f.fwd);
    _d.subVectors(place, f.pos);
    const far = _d.length();
    // (the way the player is really going, not where the nose points: in a hard turn the two are several degrees apart)
    const way = this.flight?.path?.isVector3 ? this.flight.path : P.fwd;
    _d.multiplyScalar(Math.min(FORM.close, FORM.most / Math.max(far, 1))).addScaledVector(way, P.speed).add(f.offV).sub(f.vel).multiplyScalar(FORM.snap).add(this.wayA);          // (and it pulls as the player pulls, at the same moment: without that it hung seventy metres outside a hard pull)
    const push = _d.length(), top = FORM.g * G0;
    if (push > top) _d.multiplyScalar(top / push);
    const gain = _d.dot(f.fwd);
    f.vel.addScaledVector(_d, dt);
    f.speed = clamp(f.vel.length(), 120, 640);
    f.fwd.copy(f.vel).normalize(); f.vel.copy(f.fwd).multiplyScalar(f.speed);
    f.pos.addScaledVector(f.vel, dt);
    const land = (this.ground?.(f.pos.x, f.pos.z) ?? 0) + 45;          // (never into a hillside or the sea, wherever the player goes)
    if (f.pos.y < land) { f.pos.y = Math.max(land - 33, Math.min(land, f.pos.y + 240 * dt)); if (f.vel.y < 0) { f.vel.y = 0; f.fwd.copy(f.vel).normalize(); } }
    f.pull += (was.distanceTo(f.fwd) / Math.max(dt, 1e-4) - f.pull) * ease(dt, 4);
    f.aoa += (0 - f.aoa) * ease(dt, 5);
    f.burn += ((f.k.burner && gain > 9 ? 1 : 0) - f.burn) * ease(dt, 3);
    // its wings: the player's own, a moment late (and its bank kept in step, for when it flies itself again)
    const Q = this.flight?.quat;
    if (Q?.isQuaternion) {
      if (spin !== 0) f.quat.slerp(_q.setFromAxisAngle(ZAXIS, -spin).premultiply(Q), ease(dt, 9)); else f.quat.slerp(Q, ease(dt, FORM.roll));
      _x.crossVectors(f.fwd, UP);
      if (_x.lengthSq() > 1e-6) {
        f.right.copy(_x.normalize()); _y.crossVectors(_x, f.fwd); _z.set(1, 0, 0).applyQuaternion(f.quat);
        f.bank = clamp(Math.atan2(-_z.dot(_y), _z.dot(_x)), -f.k.bank, f.k.bank);
      }
    } else attitude(f.fwd, f.bank += (0 - f.bank) * ease(dt, 2), f.right, f.quat);
  }
  // where a friend's gun is, in the world (into `out`): its aircraft's own muzzle, or its nose
  _friendMuzzle(f, out) {
    const g = f.anchors?.gun, one = g && (Array.isArray(g[0]) || g[0]?.isVector3) ? g[0] : g;
    return isPlace(one) ? placeOf(one, f.quat, f.pos, out) : out.copy(f.pos).addScaledVector(f.fwd, (f.anchors?.length ?? 16) * 0.5);
  }

  // ---------------------------------------------------------------- enemy flying
  _enemy(e, dt) {
    if (e.fort) return;          // fortress: it has moved and fired its parts already (fortress.update). end fortress
    if (e.site) { this._site(e, dt); return; }
    if (e.ship) { this._ship(e, dt); return; }
    if (e.k.own) { e.k.own(this, e, dt); return; }          // foes: (it flies itself: winged missiles, helicopters) end foes
    const P = this.player, toP = _a.subVectors(P.pos, e.pos), k = e.k, L = this.level;
    let dist = toP.length(), T = P, Q = null, covering = false;          // T: who it is after (the player, or a friend: Q); covering: an ace whose partner the player is locking
    e.dist = dist;
    if (e.ace) aceStep(this, e, dt, dist);
    wounds(this, e);
    // is one of the player's missiles coming for this jet?
    let threat = null, td = 1e9;
    for (let i = 0, M = this.missiles; i < M.length; i++) {
      const m = M[i];
      if (!m.alive || m.target !== e) continue;
      const d = m.pos.distanceTo(e.pos);
      if (d < td) { td = d; threat = m; }
    }
    const close = threat && td < 2400;
    if (close && k.evade && e.mood !== 'spite' && !e.route && !(e.ace && (e.mv || e.ace.clear > 0 || e.ace.did || this.threat?.by === e))) {          // (a named ace finishes the move he is in, and the shot he is lining up: his flares have to do)
      if (e.state !== 'evade') { e.state = 'evade'; e.mv = ''; e.twist = 0; e.side = Math.random() < 0.5 ? -1 : 1; this.emit('enemyEvade', e); } }
    else if (e.state === 'evade') e.state = 'attack';
    // flares, for the kinds that carry them, once the missile is close (a heavy throws them without breaking away)
    if (!close) e.flared = 0;
    else if (k.flareAt > 0) {
      e.flareT -= dt;
      if (td < k.flareAt && e.flareT <= 0) { e.flareT = k.flareEvery; e.flared++; this._flares(e.pos, e.vel, 1); if (e.flared === 1) this.emit('enemyFlare', e.pos); }
    }

    const goal = _b;
    let rate = e.turn, want = 290;
    if (e.state === 'evade') {
      // break hard across the missile's path, toward cloud or the sea
      _c.subVectors(e.pos, threat.pos).normalize();
      _d.crossVectors(_c, UP).normalize().multiplyScalar(e.side);
      goal.copy(e.pos).addScaledVector(_d, 1500).addScaledVector(_c, 500);
      goal.y += e.pos.y > 1500 ? -700 : 500;
      rate *= 1.3; want = 340;
    } else if (e.state === 'extend') {
      // overshot: run out, then come back round
      goal.copy(e.pos).addScaledVector(e.fwd, 3000);
      goal.y = e.pos.y + (2800 - e.pos.y) * 0.4;
      e.timer -= dt; want = 320;
      if (e.timer <= 0) e.state = 'attack';
    } else if (e.mood) {          // (badly hurt, and he has made up his mind: wounded.js)
      want = e.mood === 'home' ? runsHome(this, e, dt, goal) : e.mood === 'wait' ? waits(this, e, goal) : rams(this, e, dt, toP, dist, goal);
      if (!want) { if (!e.alive) return; goal.copy(P.pos); want = 290; }
    } else if (k.brain === 'jammer') want = jammerFlies(this, e, dt, toP, dist, goal);
    else if (k.brain === 'gunship') { want = gunshipFlies(this, e, dt, goal); gunshipFires(this, e, dt, toP, dist); }
    else if (k.brain === 'bomber') {
      // a bomber holds its line, weaving a little. One sent to a goal steers for it and leaves the fight when it
      // gets there; one with no goal comes round for another run once it has gone a long way past
      if (e.hasGoal) {
        const gx = e.gx - e.pos.x, gz = e.gz - e.pos.z, h = Math.hypot(gx, gz) || 1;
        if (h < THROUGH) { this._through(e); return; }
        e.cx = gx / h; e.cz = gz / h;
      } else if (dist > 15000 && !e.holdCourse) { const h = Math.hypot(toP.x, toP.z) || 1; e.cx = toP.x / h; e.cz = toP.z / h; }
      // its tail gun: short bursts at a jet close behind it, or behind its neighbour in the box
      const near = dist < TAIL.gunRange && toP.dot(e.fwd) < TAIL.behind * dist, gun = e.aft ?? (near ? TAIL : COVERING);       // (aft: a mission's own numbers for this one's tail gun)
      if ((near || covers(this, e, toP, dist, TAIL.gunRange, TAIL.behind)) && !P.dead && P.invuln <= 0) {
        if ((e.timer -= dt) < -1.5) e.timer = 1.1;
        if (e.timer > 0 && (e.gunT -= dt) <= 0) { e.gunT = gun.gunEvery; const tail = enemyAnchors(e.kind).tailGun; this._foeRound(tail ? placeOf(tail, e.quat, e.pos, _c) : _c.copy(e.pos).addScaledVector(e.fwd, -11 * e.size), gun); }          // (from the barrels in its tail)
      } else if (this.friendsUp > 0) {
        // (or at a friend close behind it, when the player is not there to be shot at)
        const M = this._friendNear(e.pos, TAIL.gunRange);
        if (M && _x.subVectors(M.pos, e.pos).dot(e.fwd) < TAIL.behind * _x.length()) {
          if ((e.timer -= dt) < -1.5) e.timer = 1.1;
          if (e.timer > 0 && (e.gunT -= dt) <= 0) { e.gunT = TAIL.gunEvery; const tail = enemyAnchors(e.kind).tailGun; this._foeRound(tail ? placeOf(tail, e.quat, e.pos, _c) : _c.copy(e.pos).addScaledVector(e.fwd, -11 * e.size), TAIL, M); }
        }
      }
      e.orbit += dt * 0.25;
      goal.set(e.pos.x + e.cx * 3000, e.pos.y + Math.sin(e.orbit) * 120, e.pos.z + e.cz * 3000);
      goal.x += -e.cz * Math.sin(e.orbit * 0.7) * 260; goal.z += e.cx * Math.sin(e.orbit * 0.7) * 260;
      want = boxFlies(this, e, goal) || 290;
    } else {
      // who it is after: the player, or a friend that is plainly nearer or is shooting at it (looked at again every few seconds)
      // (with no friends in the sky none of this runs, and the fight is what it always was)
      if ((this.friendsUp > 0 || (e.prey && (e.prey.ghost || !e.prey.friend))) && !e.ace) {          // (a named ace has come for the player and nobody else. With no friend in the sky only what a trait leads him after counts, src/traits.js: not the trucks and boats that a mission names)
        if (((e.preyT = (e.preyT ?? 0) - dt)) <= 0) { e.preyT = 3 + Math.random() * 2; e.prey = this._prey(e, dist); }
        if (e.prey && e.prey.alive && !e.prey.home) { Q = T = e.prey; toP.subVectors(Q.pos, e.pos); dist = toP.length(); } else e.prey = null;
      }
      // chase a point a little ahead of it, each jet from its own angle
      goal.copy(T.pos).addScaledVector(T.vel, clamp(dist / 900, 0, 2.2));
      e.orbit += dt * 0.4;
      goal.x += Math.cos(e.orbit) * 180; goal.y += Math.sin(e.orbit * 1.3) * 120; goal.z += Math.sin(e.orbit) * 180;
      want = clamp(240 + (dist - 1200) * 0.03, 215, 335);
      const cosOff = toP.dot(e.fwd) / Math.max(dist, 1);
      // a swarm splits round the player: each drone swings out to its own side, and they close in from both
      if (k.split > 0 && dist > 1500) {
        const h = Math.hypot(toP.x, toP.z) || 1, out = e.side * k.split * clamp((dist - 1500) / 2000, 0, 1);
        goal.x += -toP.z / h * out; goal.z += toP.x / h * out;
      }
      // an ace does not sit still for a lock: as one builds it breaks hard across and throws flares, which can
      // shake the lock off. Then it comes back at the player until it is ready to break again.
      // Aces fly in pairs. While the player is busy with one (a lock building on it), its partner is covering it:
      // it does not wait to be well placed, it comes straight in and is ready to fire twice as soon. And the two
      // never break away at the same moment.
      const mate = e.mate && e.mate.alive && e.mate.mate === e ? e.mate : null;
      covering = !!mate && !Q && this.target === mate && this.lock > 0.25 && !P.dead;
      if (covering) e.cooldown -= dt;
      if (k.jink > 0) {
        e.jinkT -= dt;
        if (mate && mate.jink > 0 && e.jink <= 0) e.jinkT = Math.max(e.jinkT, 0.8);
        if (e.jink <= 0 && e.jinkT <= 0 && this.target === e && this.lock > 0.3 && this.aim.lock !== 'none' && !P.dead && dist < 6000 && !(e.ace && (this.threat?.by === e || (e.cooldown < 2.5 && cosOff > 0.8 && dist > 1900)))) {          // (nose to nose with his own shot nearly ready, a named ace holds on)
          e.jink = 2.2; e.jinkT = 7 + Math.random() * 3; e.side = Math.random() < 0.5 ? -1 : 1;
          const lit = !e.ace || aceFlare(this, e);          // (a named ace has only so many: duels.js)
          if (lit) { this._flares(e.pos, e.vel, 2); this.emit('enemyFlare', e.pos); }
          if (lit && this.locked && Math.random() < 0.6) { this.lock = 0; this.locked = false; this.toast('Lock broken', 'info'); this.emit('lockBroken', e); }
        }
        if (e.jink > 0) {
          e.jink -= dt;
          const h = Math.hypot(toP.x, toP.z) || 1;
          goal.set(e.pos.x - toP.z / h * e.side * 1500, e.pos.y + (e.pos.y > 2200 ? -600 : 500), e.pos.z + toP.x / h * e.side * 1500);
          rate *= k.jink; want = 340;
        }
      }
      // sent down a gorge: it keeps to that, and nothing that would take it into the rock is done until it is out
      const on = e.route ? follow(this, e, dt, dist, goal, close) : e.ace ? (e.ace.den && den(this, e, dt, goal)) || aceAnswer(this, e, dt, toP, dist, goal) : 0;
      if (on) { want = on; rate = e.turn * (e.route ? 1.7 : e.ace?.did ? e.ace.rush : 1.1); e.jink = 0; e.mv = ''; e.twist = 0; }
      // a pair goes for both ends of the player; and a move, when one fits (src/pilots.js: what they are and why)
      if (on) { /* (no moves between the walls) */ }
      else if (!Q && !P.dead && k.burner) {
        const L10 = PILOTS[L.id] ?? PILOTS.normal;
        const way = e.role ? pairFlies(this, e, dist, goal) : comeIn(e, this, dist, goal);
        if (way) want = way;
        if (e.way === '' && L10.pairs && e.pal && !e.mv) { if (!e.pal.alive || e.pal.kind !== 'fighter') e.pal = null; else if (bracket(e, e.pal, P, dist, goal)) want = 335; }
        // (its leader hangs back until the second has gone by: then there is one in front and one behind)
        else if (e.way === '' && L10.pairs && dist > 2400 && e.second?.alive && e.second.pal === e && e.second.pos.distanceToSquared(P.pos) > 1700 * 1700 && _x.subVectors(e.second.pos, P.pos).dot(P.fwd) > 0) want = 225;
        const mv = this._move(e, L10, toP, dist, cosOff, goal, dt);
        if (mv) { want = mv.want; rate *= mv.rate * L10.turn * (e.ace?.clear > 0 ? 1.4 : 1); if (mv.brake) e.speed = Math.max(120 * k.speed, e.speed - mv.brake * dt); }
      } else if (e.mv) { e.mv = ''; e.twist = 0; }
      if (!on && !e.mv && dist < 420 && cosOff < 0.3) { e.state = 'extend'; e.timer = (k.burner && !Q ? 2 : 4) + Math.random() * 3; if (k.burner && !Q) goOut(e, this); }
      if (dist < 240 && !on) goal.copy(e.pos).addScaledVector(toP, -3).addScaledVector(UP, 300);      // do not ram
      e.cooldown -= dt;
      // (an ace waits until it is well placed: off the player's nose, where its shot cannot be answered)
      const near = e.cooldown <= (Q ? 0 : this.fair.lock) && k.fire > 0 && dist > 700 && !T.dead;
      const back = e.ace?.did === 'in', cone = back ? 1.6 : k.fireCone, reach = back ? 2900 + 900 * this.fair.flight : k.fireRange;          // (coming back round at the player, a named ace locks on as he turns)
      const good = near && dist < reach && cosOff > Math.cos(cone) && (!k.placed || covering || toP.dot(T.fwd) > -k.placed * dist) && T.invuln <= 0;
      // (at the player: it locks on first, and holds the lock with a little more room than it needs to begin one)
      const fire = Q ? good && this._after(Q) < 1 && !this.hidden(e.pos, T.pos)
        : this._ask(e, dist, toP, good, near && dist < reach * 1.15 && cosOff > Math.cos(Math.min(2.4, cone * 2.2)), dt) && e.cooldown <= 0;
      if (fire) {
        if (!Q) { this.threat = null; e.fired = true; }
        e.cooldown = (5.5 + Math.random() * 5.5) * k.fire * L.fire;          // (round 9: sooner than the old 7 to 14 s, now that every shot can be answered)
        // (a missile sent after a friend is not the player's business: no warning, no "evaded")
        this._offRail(this._launch(nextRail(e, _c), e.fwd, e.speed + 40, Q ?? PLAYER_TARGET, false, !!Q), DROP * 0.7);
      }
    }
    // do not wander off, stay inside the sky, and stay clear of the land (looked for a few seconds ahead)
    if (dist > 16000 && !e.route && e.mood !== 'home' && k.brain !== 'bomber' && !(k.brain === 'gunship' && (e.hasGoal || e.hunt))) goal.copy(P.pos);
    const F = flies(this, e, rate, want);          // (a hurt jet flies hurt)
    this._fly(e, goal, F.rate, F.want, dt);
    this._wear(e);
  }

  // The move a fighter or an ace is flying (what fly() of pilots.js says), or null: one is begun when it fits, its
  // pilot knows it, he has not flown one just now, and not too many others are in the middle of theirs.
  _move(e, L, toP, dist, off, goal, dt) {
    const P = this.player;
    if (!e.mv) {
      if (e.force) { const m = e.force; e.force = ''; e.jink = 0; begin(e, m, toP); e.mvMate = null; if (m === 'headon') e.cooldown = Math.min(e.cooldown, this.fair.lock + 1); this.emit('enemyMove', e, m); }          // (an ace's next part begins with the move that is new in it)
      else if ((e.mvWait -= dt) > 0 || this.moving >= L.most || dist > 4600 || e.jink > 0 || (e.wound > 2 && !e.ace)) return null;
    }
    if (!e.mv) {
      const s = this.sit ??= { dist: 0, off: 0, nose: 0, same: 0, closing: 0, locked: false, hurt: 1, speed: 0, high: 0, friend: null, cloud: false }, d = Math.max(dist, 1);
      s.dist = dist; s.off = off; s.nose = -toP.dot(P.fwd) / d; s.same = e.fwd.dot(P.fwd);
      s.closing = (e.vel.dot(toP) - P.vel.dot(toP)) / d; s.locked = this.target === e && this.lock > 0.35 && this.aim.lock !== 'none';
      s.hurt = e.hp / e.maxHp; s.speed = e.speed / e.k.speed; s.high = e.pos.y - (this.ground?.(e.pos.x, e.pos.z) ?? 0);
      s.friend = null;
      if (s.locked) for (const o of this.enemies) if (o !== e && o.alive && !o.ship && o.k.burner && o.pos.distanceToSquared(e.pos) < 4500 * 4500) { s.friend = o; break; }
      s.cloud = !e.role && L.know.includes('cloud') && s.nose > 0.7 && s.same > 0 && dist < 3600 && dist > 500 && s.high > 700 && (s.locked || dist < 2200) && nearCloud(this, e);          // (chased: is there a cloud to get into?)
      const move = choose(e, s, L.know);
      if (!move) { e.mvWait = 0.25; return null; }          // (looked at again in a moment)
      begin(e, move, toP); e.mvMate = s.friend; this.moving++;
      if (move === 'drag') s.friend.cooldown = Math.min(s.friend.cooldown, this.fair.lock + 0.4);          // (the one waiting is ready for him; the rules for every missile still hold)
      this.emit('enemyMove', e, move);
    }
    const was = e.mv, mv = fly(e, P, e.pos.y - (this.ground?.(e.pos.x, e.pos.z) ?? 0), e.mvMate, goal, dt);
    if (!e.mv) {
      e.mvWait = L.wait[0] + Math.random() * L.wait[1]; e.mvMate = null;
      if (was === 'cloud' && !e.role) goOut(e, this);          // (and he comes back from somewhere else)
      if (e.ace) { e.mvWait *= 1.1 - 0.13 * e.ace.skill; if (e.ace.phase > 1) e.trick = e.trick === e.ace.trick ? e.ace.second : e.ace.trick; }
    }
    return mv;
  }
  // One of a gunship's turrets, on the side given (1 right, -1 left): its shape's own, or about where one would be (into out).
  _turret(e, side, out) {
    const own = this.movingParts.muzzle(e, side, out); if (own) return own;          // foes: (a gunship's rounds leave the barrels that are drawn) end foes
    const T = enemyAnchors(e.kind).turrets, at = T?.length ? T.find(t => (t.x ?? t[0]) * side > 0) ?? T[0] : null;
    return isPlace(at) ? placeOf(at, e.quat, e.pos, out) : placeOf(out.set(side * 3.2, -2.2, -4), e.quat, e.pos, out);
  }

  // Fly a jet (an enemy's or a friend's) toward `goal` (a point; _b is fine) for one step: clear of the land, banked
  // for the turn, pulling, gaining and losing speed. rate: the turn it may use (rad/s); want: the speed it wants.
  // (Round 11: written out long. A number handed to a small function that is not folded into this one is made into an object
  // first, and clamp(), ease() and steer() called from here were most of the garbage the fight made: 950 bytes a jet a frame.
  // The land ahead is looked up ten times a second, not every frame: it is five seconds off.)
  _fly(e, goal, rate, want, dt) {
    const k = e.k, G = e.street ? this.ground : this.tops ?? this.ground, pos = e.pos, vel = e.vel, fwd = e.fwd;
    let land = 0;
    if (G) {
      land = G(pos.x, pos.z);
      if (!e.route) {
        if (this.now >= e.landAt || e.landAt > this.now + 0.2) {          // (ten times a second: the land ahead, more closely where there is any: cover.js. And an arch of the gorge: over it)
          e.landAt = this.now + 0.1;
          const near = land > 0 || e.landOn > 0 || pos.y < 260;
          if (near) rockCheck(G, e, k.brain !== 'dogfight' ? 200 : e.low != null ? Math.min(e.low, 110) : e.mv === 'deck' ? 70 : 140);
          else { e.landOn = Math.max(0, G(pos.x + vel.x * 2.5, pos.z + vel.z * 2.5), G(pos.x + vel.x * 5, pos.z + vel.z * 5)); seaCheck(e); }
          if (this.archNear) e.landOn = Math.max(e.landOn, this.archNear(pos.x, pos.z));
        }
        if (e.landOn > land) land = e.landOn;
      } else if (land < 0) land = 0;
    }
    const floor = e.route ? 35 : e.mv === 'deck' ? 80 : e.low ?? (k.low ? k.low * 0.6 : 400);          // (a friend keeping station follows the player lower than this: see _friend)
    if (pos.y < land + floor && goal.y < pos.y + 900) goal.y = pos.y + 900;
    if (pos.y > 7800 && goal.y > pos.y - 900) goal.y = pos.y - 900;
    // (a friend chasing a low enemy down from a great height must not follow it into the sea: it begins its
    // pull-out in good time for how fast it is coming down. The enemy's own flying is left exactly as it was.)
    if (e.friend && vel.y < 0 && pos.y - land < floor - vel.y * (floor < 400 ? 2.5 : 5) && goal.y < pos.y + 900) goal.y = pos.y + 900;

    // where it wants to point (cx, cy, cz), and out of another jet's way: apart() in pilots.js
    const ax = e.awayX, ay = e.route ? e.awayY * 0.3 : e.awayY, az = e.awayZ;
    let cx = goal.x - pos.x, cy = goal.y - pos.y, cz = goal.z - pos.z, l = Math.sqrt(cx * cx + cy * cy + cz * cz) || 1;
    cx = cx / l + ax; cy = cy / l + ay; cz = cz / l + az;
    if (ax !== 0 || ay !== 0 || az !== 0) { l = Math.sqrt(cx * cx + cy * cy + cz * cz) || 1; cx /= l; cy /= l; cz /= l; }
    const dx = fwd.x, dy = fwd.y, dz = fwd.z;          // (the way it points now)
    // rock in front of it: up at least as steeply as clears it, pulling as hard as it can; and round it where that is too steep (cover.js)
    if (G && !e.route && e.climb > -2) {
      if (e.aside !== 0) { const x = cx; cx -= cz * e.aside; cz += x * e.aside; }
      const flat = Math.sqrt(cx * cx + cz * cz);
      if (cy < e.climb * flat) { cy = e.climb * flat; if (dy < e.climb * 0.8 && e.climb > 0) rate *= 1.7; }
      l = Math.sqrt(cx * cx + cy * cy + cz * cz) || 1; cx /= l; cy /= l; cz /= l;
    }
    // Roll, then pull. The bank it needs is the bank for the turn it wants: the one a real aircraft holds for its
    // speed and that rate of turn (softened, so a gentle weave is a gentle lean), no further and no quicker than
    // its kind can roll. Until its wings have come round to that bank it can pull only part of its turn, so coming
    // about the other way costs it half a second. And a jet that has bled its speed away turns worse (see SLOW).
    const inv = 1 / Math.max(dt, 1e-4), bomber = k.brain !== 'dogfight';          // (or a jammer, or a gunship: anything big)
    const yawWant = Math.min(rate, Math.max(-rate, Math.atan2(dz * cx - dx * cz, dx * cx + dz * cz) / 0.35));     // turning left is positive
    const lean = Math.min(k.bank, Math.max(-k.bank, Math.atan(-yawWant * e.speed / (G0 * LEAN))));
    const bank = e.bank + (lean - e.bank) * (1 - Math.exp(-dt * k.roll));
    e.bank = bank;
    const rolled = bomber ? 1 : 1 - 0.65 * Math.min(1, Math.abs(lean - bank) / (k.bank * 1.2));
    const slow = bomber ? 1 : Math.min(1, Math.max(0.5, (e.speed / k.speed - SLOW[0]) / SLOW[1]));
    // turn toward it by at most `most` (steer(), written out)
    const most = rate * AGILE * rolled * slow * dt, ang = Math.acos(Math.min(1, Math.max(-1, dx * cx + dy * cy + dz * cz)));
    let fx = dx, fy = dy, fz = dz;
    if (ang >= 1e-4) {
      const sn = Math.sin(ang);
      if (sn < 1e-3) { if (ang > 1) fy += 0.02; else { fx = cx; fy = cy; fz = cz; } }
      else { const t = Math.min(1, most / ang), a = Math.sin((1 - t) * ang) / sn, b = Math.sin(t * ang) / sn; fx = dx * a + cx * b; fy = dy * a + cy * b; fz = dz * a + cz * b; }
      l = Math.sqrt(fx * fx + fy * fy + fz * fz) || 1; fx /= l; fy /= l; fz /= l;
    }
    // How hard it is pulling: when it pulls, the nose leads the way it is going by a few degrees.
    const q = e.quat, mx = fx - dx, my = fy - dy, mz = fz - dz;
    const lift = (mx * 2 * (q.x * q.y - q.w * q.z) + my * (1 - 2 * (q.x * q.x + q.z * q.z)) + mz * 2 * (q.y * q.z + q.w * q.x)) * inv;          // radians a second, toward its own up (as that was a frame ago)
    const pull = e.pull + (Math.sqrt(mx * mx + my * my + mz * mz) * inv - e.pull) * (1 - Math.exp(-dt * 4));
    e.pull = pull;
    const aoa = e.aoa + (Math.min(0.17, Math.max(-0.05, lift * 0.36)) - e.aoa) * (1 - Math.exp(-dt * 5));
    e.aoa = aoa;
    // (`cut`, round 20: he does not only slow down, he stands the jet on its tail and lets it stop him, and drops the nose again as whoever was behind goes by under it)
    const up = e.mv === 'cut' && e.mvT > 0.1 && e.mvT < 1.15 ? 1.45 : 0;
    if (up !== 0 || e.rear > 1e-3) { e.rear += (up - e.rear) * (1 - Math.exp(-dt * (up > 0 ? 5.5 : 3.4))); if (e.rear < 1e-3) e.rear = 0; }
    const tilt = aoa + e.rear;
    // The burner: lit while it gathers speed or breaks away, out again when it settles or slows.
    const more = want * k.speed - e.speed;
    e.burn += ((k.burner && (more > 14 || e.state === 'evade' || e.jink > 0) ? 1 : 0) - e.burn) * (1 - Math.exp(-dt * 3));
    let v = e.speed + more * (1 - Math.exp(-dt * 0.8));
    // a hard turn costs speed, by the square of how much of its turn it is pulling (a bomber does not turn hard enough to count)
    if (!bomber) { const share = Math.min(1.4, pull / Math.max(e.turn, 0.05)); v = Math.max(110 * k.speed, v - TURN_COST * share * share * dt); }
    e.speed = v;
    fwd.x = fx; fwd.y = fy; fwd.z = fz; vel.x = fx * v; vel.y = fy * v; vel.z = fz * v;
    pos.x += vel.x * dt; pos.y += vel.y * dt; pos.z += vel.z * dt;
    if (e.route) keepIn(this, e);
    else if (land > 0) { const here = G(pos.x, pos.z) + 60; if (pos.y < here) pos.y = Math.max(here - 48, Math.min(here, pos.y + 240 * dt)); }       // never into a hillside (carried up over it, not thrown)
    else if (pos.y < (e.friend ? 60 : 30)) { pos.y = Math.min(e.friend ? 60 : 30, pos.y + 240 * dt); if (fwd.y < 0) { fwd.y = 0; fwd.normalize(); } }      // (nor anybody into the sea)
    // its attitude: along fwd, its wings banked about that, and the nose up by aoa (attitude(), written out as well)
    let rx = -fwd.z, rz = fwd.x; l = Math.sqrt(rx * rx + rz * rz);
    if (l < 1e-3) { rx = e.right.x; rz = e.right.z; l = Math.sqrt(rx * rx + rz * rz) || 1; }
    rx /= l; rz /= l;
    e.right.x = rx; e.right.y = 0; e.right.z = rz;
    const roll = bank + (e.twist || 0), co = Math.cos(roll), si = Math.sin(roll), ux = -rz * fwd.y, uy = rz * fwd.x - rx * fwd.z, uz = rx * fwd.y;          // (u: up, wings level)
    const M = _m.elements;
    M[0] = rx * co - ux * si; M[1] = -uy * si; M[2] = rz * co - uz * si;
    M[4] = ux * co + rx * si; M[5] = uy * co; M[6] = uz * co + rz * si;
    M[8] = -fwd.x; M[9] = -fwd.y; M[10] = -fwd.z;
    q.setFromRotationMatrix(_m);
    if (Math.abs(tilt) > 1e-3) { const h = Math.sin(tilt / 2), w = Math.cos(tilt / 2), a = q.x, b = q.y, c = q.z, d = q.w; q.set(a * w + d * h, b * w + c * h, c * w - b * h, d * w - a * h); }          // (turned about its own x)
  }

  // What a living jet trails: smoke once it has been hit (hits.js: three stages of it), and vapour off its wingtips while it pulls hard close by.
  _wear(e) {
    const A = e.anchors ?? enemyAnchors(e.kind), T = this.trails;
    hurtShows(this, e, placeOf(A.nozzles[e.pipe] ?? A.nozzles[0], e.quat, e.pos, _d));          // (hits.js: a thin white trail, then black smoke, then fire and a wing that drops)
    // (the fighters and aces only; their turns are far harder than a real jet's, so "hard" is most of what they can do)
    if (e.vapL < 0 && e.vapR < 0) { if (e.k.burner && (e.pull > 0.3 || e.rear > 0.4) && e.dist < 3000) { e.vapR = T.open(0.8, 0.1, 0.9, 0.3, 1); e.vapL = T.open(0.8, 0.1, 0.9, 0.3, 1); } }
    else if ((e.pull < 0.2 && e.rear < 0.2) || e.dist > 3600) { T.close(e.vapL); T.close(e.vapR); e.vapL = e.vapR = -1; }
    if (e.vapR >= 0) T.feed(e.vapR, placeOf(A.wingtips[0], e.quat, e.pos, _a), this.now, 0.03);
    if (e.vapL >= 0) T.feed(e.vapL, placeOf(A.wingtips[1], e.quat, e.pos, _a), this.now, 0.03);
  }

  // A jet that has been shot down: which of six ends it comes to, and how it goes there, is in ends.js. It is out of the
  // fight from the moment it was hit: this is only what is seen. Returns true if its end begins with a blast of its own.
  _fallStart(e, how = 'missile') {
    const w = clamp(e.size, 0.6, 1.8), T = this.trails;
    this._trailsOff(e);
    const own = this.ends.start(e, how);
    if (e.fall > 0.2) { e.trail = T.open(6.5, 1.9 * w, 14.5 * w, 0.95, 0.09); e.trailLv = 3; }
    if (e.friend || (e.end !== 'ball' && e.end !== 'skip' && getsOut(e))) this.chutes.send(e, 0.35 + Math.random() * 0.5);          // (its crew may get out: chutes.js)
    if (e.end !== 'skip') this._throw(e, e.k.pieces - 1, false);          // the hit tears a piece off it straight away
    return own;
  }
  _pose(e) { attitude(e.fwd, e.bank, e.right, e.quat); }
  // One piece of a jet, thrown clear: the first two of a kind's pieces are its wings, torn off at the root; the
  // rest are smaller: fins, tailplanes, lengths of skin. Each tumbles and falls in the jet's own paint.
  _throw(e, i, low) {
    const b = this.thrown = this.bits.find(x => !x.alive) ?? null;
    if (!b) return;
    const w = clamp(e.size, 0.6, 1.8), wing = i < 2, side = i % 2 ? -1 : 1, shade = 0.7 + Math.random() * 0.45;
    const span = Math.abs((e.anchors ?? enemyAnchors(e.kind)).wingtips[0].x), paint = BIT_PAINT[e.kind] ?? BIT_PAINT.fighter;
    _n.set(1, 0, 0).applyQuaternion(e.quat);                                  // its own right wing
    b.alive = true; b.age = 0; b.life = 3.5 + Math.random() * 3; b.seed = Math.random() * 7;
    if (wing) b.scale.set(span * 0.9, 3 * w, span * 0.75);
    else b.scale.set((1.2 + Math.random() * 2.4) * w, (2 + Math.random() * 6) * w, (1 + Math.random() * 2.2) * w);
    b.pos.copy(e.pos).addScaledVector(_n, wing ? side * span * 0.5 : rnd(2 * w)).add(_x.set(rnd(1.5), rnd(1.5), rnd(1.5)));
    // it keeps most of the jet's own speed (little of it, off the surface) and is thrown outward by the blast
    b.vel.copy(e.vel).multiplyScalar((low ? 0.3 : 0.8) * (0.75 + Math.random() * 0.3)).add(_x.set(rnd(26), rnd(22) + (low ? 24 : 6), rnd(26)));
    if (wing) b.vel.addScaledVector(_n, side * 18);
    b.quat.copy(e.quat);
    if (wing && side < 0) b.quat.multiply(_q.setFromAxisAngle(ZAXIS, Math.PI));          // (the left wing: the same panel, the other way up)
    b.axis.set(rnd(1), rnd(1), rnd(1) + 0.01).normalize(); b.rate = (wing ? 2.5 : 5) + Math.random() * 5;
    b.drag = wing ? 0.45 : 0.25; b.fire = i % 3 === 0;
    b.ribbon = i < 3 ? this.trails.open(2.2, 0.3 * w, 4 * w, 0.55, 0.25) : -1;
    b.r = paint[0] * shade; b.g = paint[1] * shade; b.b = paint[2] * shade; if (e.craft && e.tint) { const T = e.tint, two = T.coat && i % 3 === 1; b.r = shade * (two ? T.coat[0] : T[0] * 0.265); b.g = shade * (two ? T.coat[1] : T[1] * 0.31); b.b = shade * (two ? T.coat[2] : T[2] * 0.37); }          // foes: (a named ace's, in his own two colours) end foes
  }
  _falling(e, dt) { this.ends.step(e, dt); }
  // The pieces: each tumbles, slows and falls until it meets the surface or burns out.
  _debris(dt) {
    const G = this.ground;
    this.ends.fly(dt);
    for (const b of this.bits) {
      if (!b.alive) continue;
      b.age += dt;
      b.vel.y -= G0 * 1.7 * dt;
      b.vel.multiplyScalar(Math.exp(-b.drag * dt));
      b.pos.addScaledVector(b.vel, dt);
      b.quat.premultiply(_q.setFromAxisAngle(b.axis, b.rate * dt));
      const land = G && b.pos.y < 4200 ? G(b.pos.x, b.pos.z) : 0, down = b.pos.y < land + 1;
      if (down || b.age >= b.life) {
        b.alive = false; this.trails.close(b.ribbon); b.ribbon = -1;
        if (down && land > 0) this._spawn('spark', b.pos, 0, 6, 0, 0.25, 3, 7); else if (down) { _a.copy(b.pos).setY(2.5); this._spawn('spout', _a, b.vel.x * 0.15, 19, b.vel.z * 0.15, 1.15, 1.4, 5); }          // (each a small splash of its own)
        continue;
      }
      this.trails.feed(b.ribbon, b.pos, this.now, 0.06);
    }
  }

  // ---------------------------------------------------------------- targeting
  // (look: the way that is "in front": the nose, or for the button the way the camera looks. Beyond missile range a jet counts for less: one
  // eight kilometres off dead ahead is not what he means when there is one beside him)
  _score(e, look = this.player.fwd) {
    _a.subVectors(e.pos, this.player.pos);
    const d = _a.length();
    return Math.acos(clamp(_a.dot(look) / Math.max(d, 1), -1, 1)) + d / 30000 + 0.35 * clamp((d - 4500) / 3000, 0, 1) + (e.ship ? 10 : 0) + (e.mood === 'home' ? 1.2 : 0) - (e.k.jam && this.jammer ? 0.6 : 0) - (this.help.e === e ? 0.35 : 0);      // (any jet before any ship; and a jammer a good deal before those it hides; one a friend has called about a little sooner)
  }
  // Where a lock looks: the thing itself, or for a ground target a point a little above it (the slope it stands on
  // must not hide it from a jet that can plainly see it).
  _top(e) { return e.site ? _t.set(e.pos.x, e.pos.y + 30, e.pos.z) : e.pos; }
  _sorted(look) { return this.enemies.filter(e => e.alive && !e.unseen && !(e.site && e.dist > SITE_SEEN)).map(e => [this._score(e, look), e]).sort((p, q) => p[0] - q[0]).map(p => p[1]); }
  // The next target (round 20). A press takes the one nearest the middle of what the player is looking at that he has not just had: so the first
  // press goes to what he means, and more presses, one after another, go through all the rest without coming back. (It used to step along a list
  // that was sorted afresh at every press, so in a turn it could go to and fro between two.) Leave it for `STEP` seconds and it begins again.
  nextTarget() {
    const list = this._sorted(this.sight ?? undefined);
    if (!list.length) return;
    // (from a target the jammer hides, the next one is the jammer: it is what stands in the way)
    // (once: whoever goes on from there means to look through the others, and may)
    const was = this.target, had = this.hadTargets;
    if (this.now - this.steppedAt > STEP || this.now < this.steppedAt) had.length = 0;
    this.steppedAt = this.now;
    if (was && !had.includes(was)) had.push(was);
    let next = list.find(e => !had.includes(e));
    if (!next) { had.length = 0; if (was) had.push(was); next = list.find(e => e !== was) ?? list[0]; }          // (he has been through them all: round again)
    const to = this.targetJammed && this.jammer?.alive && !this.pastJam ? this.jammer : next;
    this.pastJam = to !== this.jammer && (this.pastJam || was === this.jammer) && !!this.jammer;
    this.target = to;
    this.lock = 0; this.locked = false; this.picked = true;
  }
  // A tap on the screen: pick the boxed jet nearest the finger. Far-off jets bunch up into one spot,
  // so tapping the same bunch again steps through it.
  selectAt(x, y) {
    const near = [];
    for (const e of this.enemies) {
      if (!e.alive || !e.on) continue;
      const d = Math.hypot(e.sx - x, e.sy - y);
      if (d < 60) near.push([d, e]);
    }
    if (!near.length) return false;
    near.sort((p, q) => p[0] - q[0]);
    const bunch = near.filter(p => p[0] < near[0][0] + 32).map(p => p[1]);
    const again = this._tap && Math.hypot(x - this._tap.x, y - this._tap.y) < 16 && this.now - this._tap.t < 2.5;
    this._tap = { x, y, t: this.now };
    let best = bunch[0];
    if (again || best === this.target) best = bunch[(bunch.indexOf(this.target) + 1) % bunch.length];
    if (best !== this.target) { this.target = best; this.lock = 0; this.locked = false; }
    this.picked = true;
    return true;
  }
  _targeting(dt) {
    const P = this.player;
    if (this.target && (!this.target.alive || this.target.unseen)) this.target = null;          // (unseen: in the dark of act 6, src/mission-drylightning.js)
    // a ship the fight chose by itself (there was no jet to choose) gives way when jets arrive; one the player chose stays
    if (this.target && this.target.ship && !this.picked && this.alive > 0) this.target = null;
    if (!this.target) { this.target = this._sorted()[0] ?? null; this.lock = 0; this.locked = false; this.picked = false; }
    const t = this.target;
    if (!t) { this.targetJammed = false; return; }
    _a.subVectors(t.pos, P.pos);
    const dist = _a.length(), cos = _a.dot(P.fwd) / Math.max(dist, 1);
    // (the bomb and the beam find their own: nothing to lock)
    // a lock needs the target in front, in range, and not hidden by cloud; how far and how wide is up to the
    // weapon the fire control is set to (unguided rockets do not lock at all)
    const A = this.aim, reach = A.lock === 'multi' || A.lock === 'single' || A === MSL ? Math.min(A.range * this.reach, t.k.lockFrom ?? 1e9) * (1 - 0.67 * (this.ash ?? 0)) : 0;          // (lockFrom: a boss is fought from near by: src/fortress.js)
    // (targetHidden is cloud, which the display and the radio call by name; targetLand is a hill in the way)
    const near = dist < reach * 1.5;
    this.targetHidden = near && !t.bright && !this.trait?.sees && this.world.cloudBetween(P.pos, t.pos) > 1.1;          // (bright: Mission 10's burning core shows through the cloud)
    this.targetLand = near && !this.targetHidden && !!this.landBetween?.(P.pos, this._top(t));
    this.targetJammed = hiddenByJam(this, t, dist, this.locked);          // (a jammer flying near it: see big-foes.js)
    const can = !P.dead && dist < reach && cos > Math.cos(Math.min(1.5, (this.locked ? A.keep : A.cone) * (t.wide ?? 1))) && !this.targetHidden && !this.targetLand && !this.targetJammed && !(this.targetHot = near && !t.site && !t.ship && !!this.heat?.over(t.pos)) && !(this.targetDark = near && !!this.hush?.over(t));          // (targetHot: low over lava, src/heat.js; targetDark: in the Hush, src/hush.js)
    this.lock = clamp(this.lock + (can ? dt / A.time * (this.trait?.quick ?? 1) * (t.k.shy && !this.trait?.sees ? t.k.shy(this, t, dist) : 1) : -dt * 2.5), 0, 1);          // foes: (shy: slower to lock, down near the ground) end foes
    if (!can) { if (this.locked && !P.dead) this.emit('lockLost', t); this.locked = false; } else if (this.lock >= 1) this.locked = true;
  }

  // The multi-target weapon's locks: the jets nearest the nose, as many as one press can go after (and there
  // are rounds for), each locked in its own time. e.spLock runs 0 to 1; at 1 that jet is locked.
  _multiLock(dt) {
    const W = this.special, P = this.player, S = this.sp, on = this.weapon === 'special' && W.lock === 'multi' && !P.dead;
    const list = S.cands;
    list.length = 0;
    if (on) {
      for (const e of this.enemies) {
        e.spCan = false;
        if (!e.alive || e.unseen) continue;
        _a.subVectors(e.pos, P.pos);
        const d = _a.length(), cos = _a.dot(P.fwd) / Math.max(d, 1);
        if (d > Math.min(W.range * this.reach, e.k.lockFrom ?? 1e9) || cos < Math.cos(e.spLock >= 1 ? W.keep : W.cone)) continue;
        if ((e.spT -= dt) <= 0) { e.spT = 0.25; e.spHid = this.trait?.sees ? !!this.landBetween?.(P.pos, this._top(e)) : this.hidden(P.pos, this._top(e)) || (!e.site && !e.ship && !!this.heat?.over(e.pos)) || !!this.hush?.over(e); }       // cloud is looked for four times a second, not every frame
        if (e.spHid || hiddenByJam(this, e, d, e.spLock >= 1)) continue;
        e.spScore = Math.acos(clamp(cos, -1, 1)) + d / 30000 - (e === this.target ? 1 : 0) - (e.spLock >= 1 ? 0.2 : 0);
        list.push(e);
      }
      list.sort(byScore);
      const max = Math.min(W.targets, this.rounds[W.id]);
      for (let i = 0; i < list.length && i < max; i++) list[i].spCan = true;
    }
    let n = 0;
    for (const e of this.enemies) {
      if (!e.alive) { e.spLock = 0; continue; }
      if (on && e.spCan) e.spLock = Math.min(1, e.spLock + dt / W.time * (this.trait?.quick ?? 1) * (e.k.shy && !this.trait?.sees ? e.k.shy(this, e, e.dist) : 1));          // foes: end foes
      else if (e.spLock > 0) e.spLock = Math.max(0, Math.min(e.spLock, 0.99) - dt * 2.5);
      if (e.spLock >= 1) n++;
    }
    if (n > S.locks) this.emit('multilock', n);
    S.locks = n;
  }

  // ---------------------------------------------------------------- weapons
  // The fire control: fires whichever weapon is selected.
  fireMissile() {
    if (this.drops?.()) return true;          // (what a mission has him let go of goes first: the cans of paper of 'Junk Mail', src/mission-junkmail.js)
    if (this.weapon === 'special') return this.fireSpecial();
    const P = this.player;
    if (P.dead || P.ammo <= 0) return false;
    const rail = P.rails[0] <= this.now ? 0 : P.rails[1] <= this.now ? 1 : -1;
    if (rail < 0) return false;
    P.rails[rail] = this.now + MSL.reload * this.up.reload; P.ammo--;
    this._offRail(this._launch(this._rail(rail ? -3.4 : 3.4, -0.75, 0.6, 'standard', MSL.reload), P.fwd, P.speed + 60, this.locked ? this.target : null, true));
    return true;
  }
  // Where the next round leaves the player's aircraft: the next of its own rails in turn, when its model gives
  // them (game.jet.model.anchors.rails, in the aircraft's own metres), or the place given: where the first jet's are.
  // The news 'rail' (which rail, what left it: 'standard' or the special weapon's id) goes out every time, and a
  // rail a missile has left stays empty (player.loaded[i] false) for `reload` seconds (see _railsNow).
  _rail(x, y, z, kind = 'standard', reload = 0) {
    const R = this.jet?.model?.anchors?.rails, P = this.player, n = R?.length || 2;
    const i = this.railN = ((this.railN ?? -1) + 1) % n;
    if (reload > 0) { P.railT[i] = this.now + reload * this.up.reload; P.loaded[i] = false; }
    this.emit('rail', i, kind);
    if (R?.length && isPlace(R[i])) return placeOf(R[i].leave ?? R[i], this.flight.quat, P.pos, _c);          // (anything that is not a place is passed over)
    return _c.set(x, y, z).applyQuaternion(this.flight.quat).add(P.pos);
  }
  // Which of the aircraft's rails have a missile hanging on them now: player.loaded[i], one for each of
  // anchors.rails (two when the model gives none). A rail is loaded again when its time is up, as long as there
  // are missiles left to hang (never more loaded rails than missiles). News 'rail:load' (which rail) as one comes back.
  _railsNow() {
    const P = this.player, n = this.jet?.model?.anchors?.rails?.length || 2;
    let left = P.ammo;
    for (let i = 0; i < n; i++) {
      const is = this.now >= (P.railT[i] ?? 0) && left-- > 0;
      if (is !== P.loaded[i]) { P.loaded[i] = is; if (is) this.emit('rail:load', i); }
    }
    if (P.loaded.length !== n) P.loaded.length = n;
  }

  // Fire the special weapon. A salvo or a burst leaves the jet a round at a time over the next few frames.
  fireSpecial() {
    const P = this.player, W = this.special, S = this.sp, left = this.rounds[W.id];
    if (P.dead || S.burst > 0 || this.now < S.ready || this.beam.left > 0) return false;
    if (left <= 0) { this.toast(`${W.name} empty`, 'info'); this.emit('empty', W.id); return false; }
    S.salvo.length = 0;
    if (W.lock === 'beam') { this.rounds[W.id]--; beamFires(this, W); this.emit('special', W.id, 1); return true; }
    if (W.lock === 'ground') S.burst = 1;
    else if (W.lock === 'multi') {
      const most = Math.min(W.targets, left);
      if (this.locked && this.target?.alive) S.salvo.push(this.target);          // the chosen target leads the salvo
      for (const e of this.enemies) if (e.alive && e.spLock >= 1 && e !== this.target && S.salvo.length < most) S.salvo.push(e);
      if (!S.salvo.length) {
        const far = this.target?.alive && this.target.dist > W.range * this.reach;
        this.toast(far ? 'Out of range' : 'No lock', 'info');
        if (far) this.emit('range', W.id);
        return false;
      }
      // rounds to spare: a second each, the chosen one's first; and a big jet gets as many as it takes (a ship two: that is Millstone's work)
      for (let n = 1, k = S.salvo.length; n < most; n++) for (let i = 0; i < k && S.salvo.length < most; i++) if (n < 2 || (!S.salvo[i].ship && S.salvo[i].hp > n * W.damage)) S.salvo.push(S.salvo[i]);
      S.burst = S.salvo.length;
    } else if (W.lock === 'single') { S.salvo.push(this.locked ? this.target : null); S.burst = 1; }      // without a lock it flies straight, as the standard missile does
    else {
      S.burst = Math.min(W.burst, left);
      // rockets go where the nose points; a jet all but on the nose has the burst laid ahead of it, the way the gun is
      S.aim = null;
      let best = Math.cos(W.assist);
      for (const e of this.enemies) {
        if (!e.alive) continue;
        _a.subVectors(e.pos, P.pos);
        const d = _a.length();
        if (d > W.range) continue;
        _a.addScaledVector(e.vel, (d + 140) / W.speed).normalize();       // about how long a rocket takes to get that far
        const c = _a.dot(P.fwd);
        if (c > best) { best = c; S.aim = (S.aimDir ??= new THREE.Vector3()).copy(_a); }
      }
    }
    S.shot = 0; S.burstT = 0; S.ready = this.now + W.reload * this.up.reload;
    this.emit('special', W.id, S.burst);
    return true;
  }

  // Let the next rounds of a salvo or burst go.
  _feedBurst(dt) {
    const S = this.sp, W = this.special, P = this.player;
    if (S.burst <= 0) return;
    if (P.dead) { S.burst = 0; return; }
    S.burstT -= dt;
    while (S.burst > 0 && S.burstT <= 0) {
      S.burstT += Math.max(W.every, 0.001);
      const i = S.shot++, side = i % 2 ? -1 : 1;
      S.burst--;
      if (this.rounds[W.id] <= 0) { S.burst = 0; break; }
      this.rounds[W.id]--;
      if (W.lock === 'none') { this._rocket(W, i, side); continue; }
      if (W.lock === 'ground') { bombAway(this, W); continue; }
      const t = S.salvo[i] ?? null;
      const m = this._offRail(this._launch(this._rail(side * (3.4 - (i >> 1) * 1.3), -0.75, 0.6, W.id, W.reload), P.fwd, P.speed + 60, t && t.alive ? t : null, true));
      if (m) { m.max = W.speed; m.turn = W.turn; m.seek = Math.cos(W.seek); m.life = W.life * this.reach; m.fuse = W.fuse; m.dmg = W.damage; m.shape = W.shape ?? 'short'; }
    }
    if (S.burst <= 0) {
      S.salvo.length = 0;
      // the last round has gone: back to the standard missile, so the fire button is never left dead
      if (this.rounds[W.id] <= 0 && this.weapon === 'special') { this.setWeapon('standard'); this.toast(`${W.name} empty`, 'info'); this.emit('empty', W.id); }
    }
  }

  // One unguided rocket: no seeker, a short thin trail, and it goes off beside the first jet it passes.
  _rocket(W, i, side) {
    const m = this.missiles.find(x => !x.alive), P = this.player, f = this.flight, S = this.sp;
    if (!m) return;
    Object.assign(m, { alive: true, quiet: false, by: null, bomb: null, speed: P.speed + 300, target: null, mine: true, max: W.speed, turn: 0, seek: 1, life: W.life, fuse: W.fuse, age: 0, prev: 1e9, spoof: false, dmg: W.damage, prox: W.fuse, shape: W.shape ?? 'rocket', drop: 0, lit: true });
    m.pos.copy(this._rail(side * (2.3 + (i >> 1) * 0.45), -0.95, -1.5, W.id, 0));          // (rockets come from pods: no missile leaves the rail)
    m.dir.copy(S.aim ?? P.fwd).addScaledVector(f.right, rnd(W.spread)).addScaledVector(f.up, rnd(W.spread)).normalize();
    m.twirl = (i + 1) * side; m.litAt = this.now;
    m.ribbon = this._smoke(m, true);
    if (i % 3 === 0) this.emit('launch', m);          // two whooshes for the burst, not six on top of each other
  }

  flare() {
    const P = this.player;
    if (P.dead || this.now < P.flareT) return false;
    if (P.flares <= 0) {          // said plainly, and what to do instead
      P.flareT = this.now + 1.2;
      this.toast(this.inbound ? 'No flares: turn hard' : `No flares: next in ${Math.max(1, Math.ceil(P.flareAt - this.now))} s`, 'bad');
      this.emit('noFlares');
      return false;
    }
    if (P.flares >= this.up.flareCount) P.flareAt = this.now + this.fair.flareBack;
    P.flares--; P.flareT = this.now + 0.7;
    P.flareNo = (P.flareNo ?? 0) + 1; P.flareUntil = this.now + FLARE_BURN;          // (it works for as long as it burns: see _shaken)
    this._flares(P.pos, P.vel, 4);
    this.emit('flare', P.flares);
    return true;
  }
  // Flares come back, one at a time, so there is always hope.
  _flaresBack() {
    const P = this.player;
    if (P.dead || P.flares >= this.up.flareCount) { P.flareAt = this.now + this.fair.flareBack; return; }
    if (!(P.flareAt > 0)) P.flareAt = this.now + this.fair.flareBack;
    if (this.now < P.flareAt) return;
    P.flares++; P.flareAt = this.now + this.fair.flareBack;
    if (P.flares === 1) this.toast('Flare ready', 'good');
    this.emit('flareBack', P.flares);
  }

  _flares(pos, vel, n) {
    _x.crossVectors(vel, UP).normalize();
    for (let i = 0; i < n; i++) {
      const side = ((this.flareSide = -(this.flareSide ?? 1)) * (24 + Math.random() * 24));
      const p = this._spawn('flare', pos, vel.x * 0.86 + _x.x * side + rnd(6), vel.y * 0.86 - 4 + rnd(12), vel.z * 0.86 + _x.z * side + rnd(6), 2.2 + Math.random() * 0.8, 1.0, 1.0);
      if (p) p.ribbon = this.ribbons.open(2.4, 0.16, 1.5, 0.44, 1, 0.5);          // (a thread of white smoke of its own: puffs one by one were a row of little clouds)
      if (p) p.pos.y -= 1.5;
    }
  }

  _gun(dt, input) {
    // A bigger gun (the aircraft's `gun` number) is a slower, heavier one: fewer rounds a second, each hitting
    // harder by as much again, so the armour it takes off a second is what its number says.
    const P = this.player, big = this.up.gun ?? 1, slow = clamp(1 + (big - 1) * 0.42, 0.8, 1.5);
    this.gunWeight = slow;            // (for the sound and the picture: 1 is the standard gun, 1.25 the AJ-8's)
    // the barrel warms through a long burst and cools when the firing stops
    const hot = !P.dead && this.gunT != null && this.now - this.gunT < 0.13 * slow;
    this.gunWarm = clamp((this.gunWarm ?? 0) + (hot ? dt / 2.2 : -dt / 3), 0, 1);
    // (gunHeat: how long until the next round may leave, as this frame begins. The gun's rate is counted in time,
    // not in frames: 18 rounds a second at 30, 60 and 120 frames a second, what is left of a frame carried on.)
    const due = this.gunHeat, every = GUN.every * slow;
    this.gunHeat = Math.max(0, due - dt); this.firing = false;
    if (P.dead) return;
    // anything close enough and lined up? Lead it, so the rounds meet it.
    // (the chosen target before any other, then the one nearest the nose. Until round 20 it was whoever stood first in the list)
    let aim = null, best = -1;
    for (const e of this.enemies) {
      if (!e.alive || e.dist > GUN.range || e.truce) continue;          // (truce: one who has come with his guns cold, src/mission-moments.js: the gun does not go off at him by itself)
      const tof = e.dist / GUN.speed;
      _a.subVectors(e.pos, P.pos).addScaledVector(e.vel, tof).addScaledVector(P.vel, -tof).normalize();
      const c = _a.dot(P.fwd); if (c > Math.cos(GUN.cone) && c + (e === this.target ? 1 : 0) > best) { best = c + (e === this.target ? 1 : 0); aim = _d.copy(_a); }
    }
    if (!(aim || input.gun) || due >= dt) return;
    // every round that falls due inside this frame leaves now (one, at any frame rate a phone runs at; a frame that
    // took a tenth of a second owes two), each set back by how far into the frame it left, so they fly spaced out
    if (aim) aim = _n.copy(aim);
    for (let at = due, n = 0; at < dt && n < 4; at += every, n++) { this.gunHeat = Math.max(0, at + every - dt); this._round(aim, at, big, slow); }
  }
  // One round from the player's gun, `late` seconds into the frame.
  _round(aim, late, big, slow) {
    const P = this.player;
    this.firing = true; this.gunSide = -this.gunSide; this.gunT = this.now;
    // (from the aircraft's own gun, when its model says where that is; if not, from where the first jet's two are)
    // (a model with two guns may give a list of two places: they fire in turn)
    let muzzle = this.jet?.model?.anchors?.gun;
    if (muzzle && (Array.isArray(muzzle[0]) || muzzle[0]?.isVector3)) muzzle = muzzle[(this.gunSide > 0 ? 0 : 1) % muzzle.length];
    const at = (this.gunAt ??= new THREE.Vector3());          // where the muzzle is on the aircraft: the flash and the barrel's glow stay there
    if (isPlace(muzzle)) { if (muzzle.isVector3) at.copy(muzzle); else at.set(muzzle[0] ?? muzzle.x, muzzle[1] ?? muzzle.y, muzzle[2] ?? muzzle.z); }
    else at.set(this.gunSide * 0.85, -0.25, -8.5);
    placeOf(at, this.flight.quat, P.pos, _c);
    _b.copy(aim ?? P.fwd).multiplyScalar(GUN.speed).add(P.vel);
    // every third round is a tracer; the others are not seen until they strike
    const t = this.tracers.fire(_c, _b);
    if (t && late > 0) t.pos.addScaledVector(_b, -late);          // (the rounds are moved on a whole frame straight after this)
    this.gunN = (this.gunN ?? 0) + 1;
    if (t) { t.dim = this.gunN % 3 !== 0; t.fat = slow > 1.1 ? 1.5 : 1; t.dmg = GUN.damage * big * slow; }
    this.flashT = this.now + 0.045; this.flashN = this.gunN;
    this.muzzle = (this.muzzle ?? new THREE.Vector3()).copy(_c);
  }

  _tracerHits() {
    const P = this.player, G = this.ground;
    for (let i = 0, T = this.tracers.items; i < T.length; i++) {
      const t = T[i];
      if (!t.alive) { if (t.wet) { t.wet = false; if (!t.foe) waterRound(this, t.pos.x, t.pos.z, t.fat || 1); } continue; }          // (it went into the sea this step)
      const under = G && t.pos.y < G(t.pos.x, t.pos.z, t.pos.y);          // into the land: it stops there (once the things standing on the land have been tried)
      if (under && t.foe) { t.alive = false; continue; }
      _a.subVectors(t.pos, t.prev);
      const L2 = _a.lengthSq();
      if (t.foe) {
        // a ship's or a bomber's round: did this step take it through the player's jet?
        const u = L2 > 0 ? clamp(_b.subVectors(P.pos, t.prev).dot(_a) / L2, 0, 1) : 0;
        if (_c.copy(t.prev).addScaledVector(_a, u).distanceToSquared(P.pos) < FOE_HIT * FOE_HIT) { t.alive = false; this._hurt(t.dmg * this.level.hit * this.up.hit, 'gun'); }
        // (or through a friend: a ship's, a site's or a bomber's guns hurt them as they hurt the player)
        else if (this.friendsUp > 0) for (const f of this.friends) {
          if (!f.alive) continue;
          const w = L2 > 0 ? clamp(_b.subVectors(f.pos, t.prev).dot(_a) / L2, 0, 1) : 0;
          if (_c.copy(t.prev).addScaledVector(_a, w).distanceToSquared(f.pos) < FOE_HIT * FOE_HIT) { t.alive = false; this._hitFriend(f, t.dmg); break; }
        }
        continue;
      }
      for (let j = 0, E = this.enemies; j < E.length; j++) {
        const e = E[j];
        if (!e.alive || (t.by && e.ship) || (e.shut && (e.kind === 'dock' || e.kind === 'dome'))) continue;          // foes: (shut: behind its gates) end foes (a friend's rounds are for jets only: its missiles are for ships and sites)
        if (e.ship && !e.site) {
          if (this._hullDist2(e, t.pos) > 22 * 22) continue;          // a ship is hit anywhere along its hull
          _c.copy(t.pos);
        } else {
          const u = L2 > 0 ? clamp(_b.subVectors(e.pos, t.prev).dot(_a) / L2, 0, 1) : 0;
          _c.copy(t.prev).addScaledVector(_a, u);
          const r = e.site ? e.k.radius : GUN.radius * clamp(e.size, 1, 2), by = _c.distanceToSquared(e.pos);          // a big jet is a big target (a small one is not made any harder)
          if (by > r * r) { if (!t.by && !e.site && u > 0 && u < 1 && by < NEAR_MISS * NEAR_MISS) this._rattled(e); continue; }
        }
        t.alive = false; e.hp -= (t.by ? FRIEND_ROUND : t.dmg || GUN.damage * (this.up.gun ?? 1)) * this._side(e, t.vel, t.by) * (t.by || !this.trait ? 1 : this.trait.worth(e, 'gun')); e.hitT = this.now + 0.1;
        if (e.ship) steelRound(this, _c, t.fat || 1); else this._strike(_c, t.fat || 1, e.vel, e);
        if (!t.by) { this.emit('gunhit', _c, e); if (!e.ship) this._rattled(e); }
        if (e.hp <= 0) { this.ends.struck.copy(_c); this.ends.struckAt = this.now; this._kill(e, 'gun', t.by); }
        break;
      }
      // fortress: a round that strikes the ship itself stops there (on an engine's casing, it has hit the engine)
      if (t.alive && this.fortress.up) {
        const on = this.fortress.stops(t);
        if (on) { t.alive = false; if (on.fort) { on.hp -= t.dmg || GUN.damage * (this.up.gun ?? 1); on.hitT = this.now + 0.1; this.emit('gunhit', t.pos); if (on.hp <= 0) this._kill(on, 'gun', t.by); } }
      }
      // end fortress
      if (t.alive && ((this.cruiser.up && this.cruiser.stops(t)) || (this.submarine.up && this.submarine.stops(t)) || (!t.by && this.hideout.stops(t)) || this.carrier.stops(t))) t.alive = false;          // foes: the cruiser's hull; the rock and the gates of the dock. end foes
      // into the land or the sea's edge: a spark and a kick of dust
      if (under && t.alive) { t.alive = false; groundRound(this, _c.copy(t.pos).setY(Math.max(t.pos.y, G(t.pos.x, t.pos.z, t.pos.y)) + 0.5), t.fat || 1); }
    }
  }

  // Tracer past the canopy, or into the wings: he feels it. A fighter or a plain ace breaks across the player's nose, whatever he was about (round 20; until
  // then the gun could follow a jet that flew on as if nothing were happening). Not often, and never out of a move he is in: `RATTLE`. News: 'enemy:rattled' (e).
  _rattled(e) {
    if (!e.k.burner || e.ace || e.mood || e.route || e.mv || e.jink > 0 || e.state !== 'attack' || e.holdCourse || this.now < e.nervesT || e.wound > 2) return;
    const R = RATTLE[this.level.id] ?? RATTLE.normal;
    e.nearN = this.now - e.nearT < 0.6 ? e.nearN + 1 : 1; e.nearT = this.now;
    if (e.nearN < R[0]) return;
    e.nearN = 0; e.nervesT = this.now + R[1];
    e.force = !e.role && PILOTS[this.level.id]?.know.includes('cloud') && e.dist > 400 && nearCloud(this, e) ? 'cloud' : 'break';          // (into a cloud, if there is one to be had)
    if (e.prey) { e.prey = null; e.preyT = 6; }          // (he was after a friend: now he has somebody else to think of)
    this.emit('enemy:rattled', e);
  }
  // The player has snapped round in front of him (hurt-show.js says who): whatever lock he had is gone, and he runs on out before he can think of another.
  overshot(e) {
    if (!e?.alive || e.ship) return;
    if (this.threat?.by === e) { this.threat = null; this.emit('threat', null, 'shaken'); }
    e.cooldown = Math.max(e.cooldown, 4); e.fired = true; if (e.state === 'attack' && !e.ace) { e.state = 'extend'; e.timer = 2.2; }
  }
  _strike(pos, k = 1, vel = null, e = null) { gunStrike(this, pos, k, vel, e); }          // (where a gun round strikes: hits.js)

  // (quiet: a missile that is no business of the player's, a friend's or one sent after a friend: no launch sound,
  // no warning, and no "Miss" or "Missile evaded" when it loses its way)
  _launch(pos, dir, speed, target, mine, quiet = false, by = null) {
    const m = this.missiles.find(x => !x.alive);
    if (!m) return null;
    const k = mine ? MSL : EMSL;
    Object.assign(m, { alive: true, speed, target, mine, max: k.speed, turn: k.turn * (mine ? 1 : this.level.missile), seek: Math.cos(k.seek), life: k.life * (mine ? this.reach : 1), fuse: k.fuse, age: 0, prev: 1e9, spoof: false, dmg: mine ? MSL.damage : 0, prox: 0, shape: 'short', drop: 0, sink: 0, lit: true });
    m.pos.copy(pos); m.dir.copy(dir).normalize();
    if (target === PLAYER_TARGET) {          // when it is due, when its fuse is armed, and nothing yet done to shake it off
      const F = this.fair, d = _t.subVectors(this.player.pos, pos).length(), rec = this.player.vel.dot(_t) / Math.max(d, 1);
      m.armAt = this.now + F.flight; m.due = 0; m.due = this.now + this._plan(d, rec, m); m.life = m.due - this.now + 4; m.slip = 0; m.fooled = 0; m.how = ''; m.eta = m.due - this.now;
    }
    else m.armAt = -1;
    m.bomb = null; m.litAt = this.now; m.twirl = 0; m.want = speed;
    m.ribbon = this._smoke(m, mine);
    m.quiet = quiet; m.by = by;          // (by: the friend that fired it)
    this.emit(quiet ? 'friend:launch' : 'launch', m);
    return m;
  }
  // How long a missile fired now from `dist` metres will take: what comes naturally, but never less than the level's
  // least, and never so soon that it lands on the heels of one already on its way. rec: how fast the player is going
  // away from the shooter (m/s; coming toward it is negative).
  _plan(dist, rec, mine = null) {
    const F = this.fair, by = dist / Math.max(EMSL.speed - rec, 60);
    let t = clamp(by, F.flight + 0.1, EMSL.most);
    for (const m of this.missiles) if (m !== mine && m.alive && m.target === PLAYER_TARGET) t = Math.max(t, Math.max(m.due, this.now) + F.gap + 0.3 - this.now);
    return t;
  }
  // Something wants to fire a missile at the player: may it? Asked every step by whatever is ready to. Everything
  // that shoots at the player comes through here, jets, ships and sites alike, so there is one lock at a time and one
  // budget. good: it is placed to begin; hold: it can keep a lock it has. It locks on first (news 'threat', the
  // shooter; and 'threat' with null and why if the lock is lost), and only once the lock has been held for the level's
  // time, and the shot is one the player can answer, is the answer yes. The caller then launches and clears the threat.
  _ask(e, dist, toP, good, hold, dt) {
    const T = this.threat, F = this.fair, P = this.player, f = this.flight;
    if (T && T.by !== e) return false;
    if (P.dead || P.invuln > 0 || this.trait?.unseen) return false;
    const rec = P.vel.dot(toP) / Math.max(dist, 1);
    if (!T) {
      if (!good || f.stalled || this.now < this.restAt - F.lock || this.inbound >= this.level.inbound || !this._reach(dist, rec) || this.hidden(e.pos, P.pos)) return false;
      this.threat = { by: e, t: 0, lost: 0, fed: true, seeT: 0.3, hid: false };
      this.emit('threat', e);
      return false;
    }
    // (cloud or land between them breaks the lock: looked for three times a second)
    if ((T.seeT -= dt) <= 0) { T.seeT = 0.3; T.hid = this.hidden(e.pos, P.pos); }
    if (!hold || T.hid) return false;          // (not fed: see _threatStep)
    T.fed = true; T.t += dt;
    return T.t >= F.lock && good && this.now >= this.restAt && this.inbound < this.level.inbound && this._reach(dist, rec);
  }
  // Is it a shot that arrives neither too soon nor never? (at the slowest and the fastest a missile will fly)
  _reach(dist, rec) {
    const t = this._plan(dist, rec);
    return t <= EMSL.most + 1 && (rec >= EMSL.slow || dist / (EMSL.slow - rec) >= t) && dist / Math.max(EMSL.fast - rec, 1) <= t;
  }
  // The lock on the player, once a step: lost when whoever holds it has not been able to for half a second, or when
  // it has waited too long for a fair moment.
  _threatStep(dt) {
    const T = this.threat;
    if (!T) return;
    if (T.fed) { T.fed = false; T.lost = 0; } else T.lost += dt;
    const why = !T.by.alive ? 'down' : this.player.dead ? 'dead' : T.lost > 0.5 ? 'shaken' : T.t > this.fair.lock + 2.5 ? 'wait' : null;
    if (!why) return;
    this.threat = null;
    if (T.by.alive) T.by.cooldown = Math.max(T.by.cooldown, this.fair.lock + 0.6 + Math.random() * 1.6);          // (it has to line up again, and somebody else gets a turn)
    this.emit('threat', null, why);
  }
  // How hard the jet is being pulled round, against the hardest this aircraft can turn at this speed (0, 1, or up to
  // 1.45 in a high-G turn), and which way (pullDir). By what the nose does, not by the stick: rolling is not turning.
  _effort(dt) {
    const f = this.flight, was = this.wasFwd, v = f.speed, tune = f.tune, st = tune?.stall ?? 1;
    if (was.lengthSq() > 0) {
      _t.subVectors(f.forward, was);
      const rate = _t.length() / Math.max(dt, 1e-4), s = clamp((v - 60 * st) / (90 * st), 0, 1);
      const best = 54 * DEG * (0.22 + 0.78 * s * s * (3 - 2 * s)) * Math.pow(Math.min(1, 185 / Math.max(v, 185)), 0.72) * (tune?.turn ?? 1);
      this.effort += (Math.min(1.5, rate / best) - this.effort) * ease(dt, 10);
      if (rate > 0.02) this.pullDir.copy(_t).normalize();
    }
    was.copy(f.forward);
    // and how its velocity is changing, for whoever is flying on its wing (m/s each second; nothing after a jump, a respawn say)
    const way = f.path?.isVector3 ? f.path : f.forward;
    _t.copy(way).multiplyScalar(v);
    this.wayA.subVectors(_t, this.wayV).multiplyScalar(1 / Math.max(dt, 1e-4));
    if (this.wayA.lengthSq() > 160000) this.wayA.set(0, 0, 0);
    this.wayV.copy(_t);
  }

  // A missile let go from an aircraft's rail does not light at once: it falls clear first, still at the aircraft's
  // own speed, with no flame and no smoke (see _missile). One fired off a launcher on a ship or the ground burns
  // as it leaves, and never comes through here.
  _offRail(m, secs = DROP) {
    if (!m) return m;
    this.ribbons.close(m.ribbon); m.ribbon = -1;
    m.lit = false; m.drop = secs; m.sink = 5; m.speed = Math.max(60, m.speed - KICK);
    return m;
  }
  // The motor lights: a flash at the tail, the push of it, and the smoke begins.
  _light(m) {
    m.lit = true; m.drop = 0; m.speed += KICK; m.litAt = this.now;
    m.ribbon = this._smoke(m, m.mine);
    if (!m.bomb) motorLights(this, m, this.mslTail[m.shape] ?? 1.7);
    this.emit('light', m);
  }
  // Its smoke: thick where the motor lit, and hanging and curling for ten seconds (a rocket's, and a bomb's vapour, less).
  _smoke(m, mine) {
    if (m.bomb) return this.ribbons.open(6, 0.12, 1.4, 0.3, 1.05);
    return m.shape === 'rocket' ? this.ribbons.open(3, 0.22, 2.2, 0.6, 1, 0.5) : this.ribbons.open(10, 0.6, mine ? (m.shape === 'long' ? 5.4 : 4.4) : 5.6, mine ? 0.70 : 0.86, 1, 0.9);
  }

  _end(m, splash = false) {
    m.alive = false; m.target = null;
    this.ribbons.close(m.ribbon); m.ribbon = -1;
    if (splash) waterColumn(this, m.pos, m.prox > 0 ? 0.6 : 1);
  }

  _missile(m, dt) {
    if (m.drop > 0) {
      // off the rail and falling clear, still at the aircraft's own speed: no flame and no smoke yet (its seeker is
      // already awake: the time counts toward when it may start to turn, so it steers as soon as it lights)
      m.drop -= dt; m.sink += 22 * dt; m.age += dt;
      m.pos.y -= m.sink * dt;
      if (rockAhead(this, m, m.speed * dt)) { this._intoRock(m); return; }
      if (m.drop <= 0) this._light(m);
      return;
    }
    if (m.bomb) { bombFlies(this, m, dt); return; }
    m.age += dt; m.life -= dt;
    const t = m.target, P = this.player;
    if (t) {
      const isP = t === PLAYER_TARGET;
      if (!isP && !t.alive) m.target = null;
      else {
        const tp = isP ? P.pos : t.pos, tv = isP ? P.vel : t.vel;
        _a.subVectors(tp, m.pos);
        const dist = _a.length();
        const fuse = !isP && t.ship ? m.fuse * 1.6 : m.fuse;                   // (a ship is a big thing to hit)
        // (at the player: a true hit, and not before its fuse is armed. One that has gone by has missed: it does not
        // go off in passing and it does not come round again. Until round 9 one that passed within 64 m still hit.)
        if (isP && m.armAt < 0) { m.armAt = 0; m.due = this.now; m.slip = 0; m.fooled = 0; }
        const armed = !isP || (this.now >= m.armAt && this.now >= this.clearAt);
        if (dist < fuse ? armed : !isP && dist > m.prev && m.prev < fuse * 3.2) {       // there, or as close as it will get
          const dmg = isP || t.friend ? 0 : m.dmg * this._side(t, m.dir, m.by);          // (the one that finishes it sets off its fuel)
          this.explode(m.pos, dmg && !t.ship && !t.site && dmg >= t.hp ? 1.05 * clamp(t.size, 0.8, 1.7) : 0.6);
          this.ends.struck.copy(m.pos); this.ends.struckAt = this.now;
          if (isP) this._hitPlayer(m); else if (t.friend) this._hitFriend(t, HIT * 0.85); else this._hitEnemy(t, dmg, 'missile', m.by);
          this._end(m);
          return;
        }
        const before = m.prev;
        m.prev = dist;
        // the seeker only sees so far off its nose; flares and cloud can pull it off too
        if (m.age > 0.4 && _a.dot(m.dir) / dist < m.seek) { m.target = null; if (isP) m.how = 'pull'; }
        else if (isP && this._shaken(m, dist, before, dt)) m.target = null;
        else if (!isP && !m.spoof && dist < 900 && t.flared > 0) { m.spoof = true; if (Math.random() < t.k.spoof) m.target = null; }
        else if (isP && this.inCloud(tp) && Math.random() < dt * 0.9) m.target = null;
        if (!m.target) this._lost(m);
        if (m.target && m.age > 0.25) {
          _b.copy(tp).addScaledVector(tv, Math.min(dist / Math.max(m.speed, 100), 3) * 0.85).sub(m.pos);
          if (t.site) _b.y += clamp((dist - 150) * 0.12, 0, 40);          // (in over the crest in front of it, not into it: the lock looks from 30 m above a site too)
          if (m.mine && m.shape === 'long') _b.y += clamp(dist - 1800, 0, 5000) * 0.16;          // (the long one climbs on its way out and comes down on what it is after)
          _b.normalize();
          steer(m.dir, _b, m.turn * (isP ? 1 - EMSL.dodge * Math.min(1, this.effort) : 1) * dt);
        }
      }
    }
    if (t === PLAYER_TARGET && m.target) m.speed += (m.want - m.speed) * ease(dt, 3);          // (the speed that brings it in when it is due: see _shaken)
    else m.speed += (m.max - m.speed) * ease(dt, m.mine ? 2.2 : 1.4);
    if (m.prox > 0) {
      // an unguided rocket: did this step take it past a jet?
      const step = m.speed * dt;
      for (const e of this.enemies) {
        if (!e.alive) continue;
        if (e.ship && !e.site) {
          if (this._hullDist2(e, m.pos) > (m.prox + 14) * (m.prox + 14)) continue;          // anywhere along the hull
          _b.copy(m.pos);
        } else {
          const u = clamp(_a.subVectors(e.pos, m.pos).dot(m.dir), 0, step), r = e.site ? e.k.radius + 4 : m.prox * clamp(e.size, 0.9, 2.2);
          _b.copy(m.pos).addScaledVector(m.dir, u);
          if (_b.distanceToSquared(e.pos) > r * r) continue;
        }
        this.explode(_b, 0.5); this.ends.struck.copy(_b); this.ends.struckAt = this.now;
        this._hitEnemy(e, m.dmg * this._side(e, m.dir), 'rocket');
        m.pos.copy(_b);
        this._end(m);
        return;
      }
    }
    // (the whole of the step is looked along, not only its end: at 1,500 m/s that is 25 m or more, and a crest is thinner)
    if (rockAhead(this, m, m.speed * dt)) { this._intoRock(m); return; }
    if (m.life <= 0 || m.pos.y < 3) {
      if (m.target) this._lost(m);
      this._end(m, m.pos.y < 3);
      return;
    }
    if (m.prox > 0) this.ribbons.feed(m.ribbon, corkscrew(m, _a), this.now, 0.03); else this.ribbons.feed(m.ribbon, m.pos, this.now, 0.05, 2);
  }

  // Into the land, theirs or ours: it goes off on the rock, and a site standing close by is caught in it.
  _intoRock(m) {
    if (m.target) this._lost(m);
    rockBurst(this, m.pos, m.dir, m.prox > 0 ? 0.6 : 1);
    if (m.mine && !m.by) for (const e of this.enemies) if (e.site && e.alive && e.pos.distanceToSquared(m.pos) < SPLASH * SPLASH) this._hitEnemy(e, m.dmg, m.prox > 0 ? 'rocket' : 'missile');
    this._end(m);
  }

  // An enemy missile after the player, once a step (_a: from it to the jet, dist long): how fast it should fly to
  // arrive when it is due, and whether the jet has got rid of it: by a hard pull across it held long enough as it
  // closes, or because it has gone by. (A flare is looked at in here too, for as long as it burns.)
  _shaken(m, dist, before, dt) {
    const P = this.player, F = this.fair, rec = P.vel.dot(_a) / dist;
    let at = Math.max(m.due, m.armAt, this.clearAt);
    for (const o of this.missiles) if (o !== m && o.alive && o.target === PLAYER_TARGET && o.due < m.due) at = Math.max(at, Math.max(o.due, this.now) + F.gap);          // (never on the heels of another)
    const left = at - this.now;
    m.want = left > 0.1 ? clamp(dist / left + rec, EMSL.slow * 0.8, EMSL.fast) : EMSL.fast;
    m.eta = Math.max(left, dist / Math.max(m.speed - rec, 60));
    if (dist > before && before < 260) { m.how = 'pull'; return true; }          // gone by
    if (this.heat?.hid || this.hush?.on) { m.how = 'heat'; return true; }          // (low over lava it sees nothing but fire: src/heat.js)
    if (this.now < P.flareUntil && dist < FLARE_REACH && m.fooled !== P.flareNo) { m.fooled = P.flareNo; if (Math.random() < F.flare || m.eta < LATE) { m.how = 'flare'; return true; } }          // (one dropped at the very last never fails: shave.js)
    if (m.eta < F.window) {
      const hard = clamp((this.effort - 0.5) / 0.5, 0, 1.5), along = this.pullDir.dot(_a) / dist, across = Math.sqrt(Math.max(0, 1 - along * along));
      m.slip = Math.max(0, m.slip + (hard > 0 ? hard * across : -0.5) * dt);
      if (m.slip >= F.shake) { m.how = 'pull'; return true; }
    }
    return false;
  }

  // A missile that has lost what it was after.
  _lost(m) {
    if (!m.mine && !m.quiet && m.pos.distanceToSquared(this.player.pos) < 700 * 700) this.clearAt = Math.max(this.clearAt, this.now + this.fair.gap);
    if (m.quiet || (!m.mine && m.how && this.shave?.lost(m, m.how))) return;          // (at the last moment: it is said as it goes by, shave.js)
    this.toast(m.mine ? 'Miss' : 'Missile evaded', m.mine ? 'info' : 'good');
    this.emit(m.mine ? 'miss' : 'evaded');
  }

  // What a round does by where it strikes (a gunship is armoured below and thin on top), and the word for it.
  _side(e, dir, by = null) {
    const k = facing(e, dir);
    if (k < 1 && !by && this.now >= (this.bellyT ?? 0)) { this.bellyT = this.now + 7; if (e.k.armorSays !== null) this.toast(e.k.armorSays ?? 'Armor below: hit it from above', 'info'); this.emit('armoured', e); }
    return k;
  }
  // (by: the friend whose round it was, if it was not the player's)
  _hitEnemy(e, damage, how = 'missile', by = null) {
    if (!e.alive || (e.shut && (e.kind === 'dock' || e.kind === 'dome'))) return;          // foes: (a ship behind shut gates) end foes
    if (!by && this.trait) damage *= this.trait.worth(e, how);          // (what the aircraft's trait makes of his hits: src/traits.js)
    if (e.ace) damage = aceHit(e, damage);          // (no part of a duel is skipped)
    if (e.fort && e.own?.takes) damage = e.own.takes(e, damage);          // (a part behind iron: src/keeper.js)
    e.hp -= damage; e.hitT = this.now + 0.14;
    if (e.hp > 0 && !e.ship && how !== 'beam') { burst(this, e, 0.8); scrap(this, e, e.pos, 1.6); }          // (it lives, and leaves some of itself behind)
    else if (e.ship && !e.fort && how !== 'beam') steelHit(this, e, this.now === this.ends.struckAt ? this.ends.struck : e.pos, how);
    else if (e.fort && how !== 'beam' && how !== 'gun') e.own?.wound?.(e, this.now === this.ends.struckAt ? this.ends.struck : e.pos, how);          // (foes: a great ship keeps the mark)
    if (e.hp > 0 && e.pipe < 0 && e.size >= 1.6 && !e.ship && !e.fort && (!e.wing || e.k.id === 'skimmer') && !e.craft && e.hp < e.maxHp * 0.53) { this.ends.engineOut(e); if (!by) this.toast('Hit: one engine out', 'good'); }
    else if (e.hp > 0 && !by) this.toast('Hit', 'good');
    if (e.hp <= 0) this._kill(e, how, by); else if (!by) { this.emit('enemyHit', e); }
  }

  // A friend is hit. Under a third of its armour it turns for home; with none left it is shot down, and falls and
  // breaks up as any jet does. (Nothing of the player's ever comes here: only the enemy's missiles.)
  _hitFriend(f, amount) {
    if (!f.alive) return;
    f.hp -= amount; f.hitT = this.now + 0.14;
    this.emit('friend:hit', f);
    if (f.hp <= 0) {
      f.alive = false; f.dead = true; f.target = null;
      this.explode(f.pos, 0.7);
      this._fallStart(f);
      this.toast(`${f.name} is down`, 'bad'); this.emit('friend:down', f);
    } else if (!f.home && !f.pilot && f.hp < f.maxHp * 0.3) { f.home = true; f.target = null; this.toast(`${f.name} is hit: heading home`, 'info'); this.emit('friend:home', f); }
  }

  _kill(e, how = 'missile', by = null) {
    if (!e.alive) return;
    if (e.fort) { e.own.lose(e, how, by); return; }          // fortress: a part of it. end fortress
    e.alive = false;
    if (e.ship) how = e.site ? 'site' : 'ship';
    const K = this.lastKill;                    // for whoever hears the 'kill' news: what it was and what it is worth
    K.kind = e.kind; K.score = e.score; K.how = how;
    if (e.site) {
      // a ground target burns where it stands and leaves a wreck; fuel tanks go up with a string of blasts and
      // take what stands close by with them
      const k = e.k;
      e.sink = k.burn; e.wreck = true; e.smokeT = 0; e.pops = popsOf(k); e.timer = 0.45;
      this.groundBlast(_c.copy(e.pos).setY(e.pos.y + 4), k.blast, !!k.afloat);          // (afloat: a boat's water goes up with it, and no earth: src/mouths-boats.js)
      // (a friend's is the friend's, as with a jet: 'kill' says 'friend', then 'friend:kill'; look at e.site / e.ship for what it was)
      if (by) { by.kills++; K.how = how = 'friend'; } else this._mine(e);
      if (this.target === e) { this.target = null; this.lock = 0; this.locked = false; }
      this.emit('kill', this.sitesAlive, how, e);          // (for a site, the number is the sites still standing)
      if (by) this.emit('friend:kill', by, e);
      this.toast(`${k.name} destroyed`, 'good');
      if (k.chain) for (const o of this.enemies) if (o.site && o.alive && o.pos.distanceToSquared(e.pos) < k.chain * k.chain) this._hitEnemy(o, k.chainHit, how, by);          // (what the blast takes with it is whoever's the tanks were)
      return;
    }
    if (e.ship) {
      // a ship does not vanish: it burns, rolls over and goes down (see _sinking)
      e.sink = SINK; e.smokeT = 0; e.pops = 5; e.timer = 0.7; e.side = Math.random() < 0.5 ? -1 : 1; e.bank = Math.random() < 0.65 ? -1 : 1;
      this.groundBlast(_c.copy(e.pos).setY(14 * SHIP_SCALE), 2, true);
      if (by) { by.kills++; K.how = how = 'friend'; } else this._mine(e);
      if (this.target === e) { this.target = null; this.lock = 0; this.locked = false; }
      this.emit('kill', this.shipsAlive, how, e);          // (for a ship, the number is the ships still afloat)
      if (by) this.emit('friend:kill', by, e);
      this.toast(`${e.k.name} sunk`, 'good');
      return;
    }
    // a jet does not vanish in one flash: the hit that finishes it sets it burning, and what is left falls away
    // rolling and dragging black smoke until it breaks up (see _fallStart)
    if (!this._fallStart(e, how)) this.explode(e.pos, 0.7 * clamp(e.size, 0.6, 1.7));
    // (a friend's kill is the friend's: it is not added to the player's count or score. The 'kill' news still goes
    // out, saying 'friend', so whoever counts the jets left hears of it; then 'friend:kill' with the friend.)
    if (by) { by.kills++; K.how = how = 'friend'; } else this._mine(e);
    if (this.target === e) { this.target = null; this.lock = 0; this.locked = false; }
    if (e.ace) aceDown(this, e);
    if (e.k.lost) e.k.lost(this, e, by);          // foes: end foes
    const left = this.alive;
    this.emit('kill', left, how, e);          // the third detail is the enemy itself (e.kind says what it was)
    if (by) this.emit('friend:kill', by, e);
    if (left === 0) { this.waveTimer = LULL; this.cheerUntil = this.now + 18; }
    // (the last of a wave does not go on circling as if there were four of him: about one in two, whole and far enough off, comes round and straight at the player)
    if (left === 1 && this.enabled && !by && this.level.id !== 'easy') for (const o of this.enemies) if (o.alive && !o.ship && o.k.brain === 'dogfight' && o.k.burner && !o.ace && !o.mood && !o.route && o.wound < 2 && o.dist > 1300 && Math.random() < 0.6) { o.force = 'headon'; o.prey = null; o.preyT = 9; this.emit('enemy:last', o); }
    // (inside a mission the waves are not running, and the mission has its own words for a clear sky)
    if (left === 0 && this.enabled && !this.submarine.busy) {          // (how long it took, and whether anything touched him: something to beat next time)
      const secs = Math.round(this.now - this.waveAt), long = secs < 60 ? `${secs} s` : `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
      const own = this.calls?.over();          // (it was a call, not a wave)
      this.toast(own ?? (secs > 0 && this.wave > 0 ? `Wave ${this.wave} cleared in ${long}${this.touched ? '' : ', untouched'}${this.calls?.cleared(this.wave) ?? ''}` : 'Wave cleared'), 'good'); if (!this.calls?.busy) this.emit('clear');          // (a call that goes on, a transport still on its way: not yet)
    } else this.toast(by ? `${by.name}: got one` : 'Destroyed', 'good');
  }

  // One of the player's own: his count, his score, and how many he has had one after another (news 'chain', n from 2, the enemy: sent before the 'kill')
  _mine(e) {
    this.player.kills++; this.player.score += e.score;
    this.chain = this.now - this.chainAt < CHAIN && this.now >= this.chainAt ? this.chain + 1 : 1; this.chainAt = this.now;
    this.player.run = Math.max(this.player.run ?? 0, this.chain);          // (the longest of this flight, for whoever tells it afterwards)
    if (this.chain < 2) return;
    // (and both rails are loaded again there and then: one more is ready for whoever is next, so a run of them keeps running)
    const P = this.player; for (let i = 0; i < 2; i++) P.rails[i] = Math.min(P.rails[i], this.now); for (let i = 0; i < P.railT.length; i++) P.railT[i] = Math.min(P.railT[i] ?? 0, this.now);
    this.emit('chain', this.chain, e);
  }

  // After a hit (by the missile m, or a ram): nobody launches for a while, and whatever is in the air already is put off, all of it alike, so that they
  // still come one behind the other. One too near to slow down that much goes by.
  _breather(m = null) {
    const F = this.fair; this.restAt = this.now + F.rest; this.clearAt = Math.max(this.clearAt, this.now + F.after);
    let first = 1e9; for (const o of this.missiles) if (o !== m && o.alive && o.target === PLAYER_TARGET) first = Math.min(first, Math.max(o.due, this.now));
    const late = this.clearAt - first; if (late > 0) for (const o of this.missiles) if (o !== m && o.alive && o.target === PLAYER_TARGET) { o.due = Math.max(o.due, this.now) + late; o.life += late; }
  }

  // (m: the missile. After a hit nobody launches for a while, and one already on its way does not land on its heels)
  _hitPlayer(m = null) {
    this.hitFrom.copy(m ? _t.copy(m.dir).negate() : this.flight.forward);          // (which side it came from, for the red at the edge)
    this._breather(m);
    if (this.threat) { this.threat = null; this.emit('threat', null, 'hit'); }
    this._hurt(HIT * this.level.hit * this.up.hit);
  }

  // Where it came from and how many more like it he can take: the two things he needs to know (round 22; it said "You are hit")
  _hitWords() {
    const h = this.hitFrom, f = this.flight, x = h.dot(f.right), z = h.dot(f.forward), left = Math.ceil((100 - this.player.damage) / Math.max(1, Math.round(HIT * this.level.hit * this.up.hit)));
    return `Hit from ${Math.abs(z) > Math.abs(x) ? (z > 0 ? 'ahead' : 'behind') : x > 0 ? 'the right' : 'the left'}${left > 2 ? '' : left > 1 ? '. Two more and you\'re down' : '. One more and you\'re down'}`;
  }
  // Armour off the player's jet. why: 'hit' (a missile), 'gun' (a ship's or a bomber's guns), 'flak' or 'crash'.
  _hurt(amount, why = 'hit') {
    const P = this.player;
    if (P.dead || P.invuln > 0 || !(amount > 0)) return;
    P.damage = Math.min(100, P.damage + Math.max(1, Math.round(amount))); this.touched = true;
    if (P.damage >= 100) {
      P.dead = true; P.respawn = 3.4; P.losses++;
      const under = this.ground ? Math.max(0, this.ground(P.pos.x, P.pos.z, P.pos.y)) : 0;          // (into the sea or the land: water or earth goes up with it)
      if (P.pos.y - under < 45) this.groundBlast(P.pos, 1.5, under <= 0); else this.explode(P.pos, 1.8);
      // what is left of the jet falls away burning; the camera watches it go
      this.playerWreck = this._spawn('wreck', P.pos, P.vel.x * 0.75, P.vel.y * 0.75, P.vel.z * 0.75, 6, 9, 9);
      if (this.playerWreck) this.playerWreck.ribbon = this.ribbons.open(4.5, 1.5, 11, 0.6, 0.3);
      this.mine.quat = this.flight.quat;
      this.chutes.send(this.mine, 0.6).friend = true;          // (the player gets out too)
      for (let i = 0; i < 5; i++) this._throw(this.mine, i, false);          // and its wings and pieces are thrown clear, like anyone's
      for (const m of this.missiles) if (m.alive && !m.mine) this._end(m);
      this.toast(why === 'crash' || why === 'rock' ? 'Crashed' : 'Shot down', 'bad');
    } else if (why === 'hit') this.toast(this._hitWords(), 'bad');
    else if (why === 'crash') this.toast('Too low: armour damaged', 'bad');
    else if (why === 'rock') { if (this.now >= P.fireT) { P.fireT = this.now + 4; this.toast(this.flight.rub?.soft ? 'Into the leaves' : 'Scraping the rock', 'bad'); } }      // (src/scrape.js)
    else if (this.now >= P.fireT) { P.fireT = this.now + 4; this.toast(why === 'flak' ? 'Flak' : 'Taking fire', 'bad'); }      // (not a notice a round)
    // a round or a flak burst that only takes a little off is a graze: no flash and shake for every one of them,
    // and the news says so with a third detail (true), so the sound can be a rattle and not a missile's bang
    const light = !P.dead && (why === 'gun' || why === 'flak' || why === 'rock');
    if (!light || this.now >= P.flashT) { P.flashT = this.now + 0.8; this.onHit?.(P.damage); }
    if (light) this.emit('hit', P.damage, why, true); else this.emit('hit', P.damage, why);
    if (P.dead) this.emit('down', P.losses);
  }

  // ---------------------------------------------------------------- the surface: land, sea and ships
  // Meeting the land or the sea. flight.js holds the jet just above the surface; how hard it arrived decides what
  // that costs: a skim nothing, a hard hit some armour, a dive (or a cliff met head on) the jet.
  _surface() {
    const P = this.player, f = this.flight, G = this.ground;
    if (P.dead || P.invuln > 0 || this.now < P.crashT) return;
    const land = G ? G(f.pos.x, f.pos.z) : 0;
    if (f.pos.y > land + (f.floor ?? FLOOR) + 0.5) { P.low = false; return; }      // (f.floor: lower over open water since round 7, src/flight.js)
    const was = P.low;
    P.low = true;
    // how fast the jet and the surface were closing: its own sink, and the ground rising to meet it
    let closing = Math.max(0, -P.vy);
    if (G && !f.rocky && !f.leafy) closing += Math.max(0, G(f.pos.x + f.forward.x * 60, f.pos.z + f.forward.z * 60) - land) / 60 * f.speed * Math.hypot(f.forward.x, f.forward.z);      // (rocky: between the walls of the gorge, where src/scrape.js is the judge of a wall; leafy: over a river's bank, where what rises to meet him is trees: src/river-run.js)
    if (f.ski) closing *= 0.2;          // (a ski takes the blow: src/traits/sk62.js)
    const cost = crashDamage(closing);
    if (cost <= 0) { if (!was) this.emit('skim', Math.round(closing), land > 0 ? 'land' : 'sea'); return; }          // a skim: no harm done
    P.crashT = this.now + 1.5;
    this.emit('crash', Math.round(closing), land > 0 ? 'land' : 'sea');
    // (on Easy it never costs a sound jet: a slow pilot lost one in every ten minutes to the sea and none to the enemy)
    this._hurt(this.level.id === 'easy' ? Math.min(cost, 60) : cost >= 100 ? 100 : cost * this.up.hit, 'crash');
  }

  // Flying into a ship: a jet low over a hull has hit it, and that is the end of the jet. (flight.js holds the jet
  // 40 m above the sea; a ship's masts and funnel stand taller than that, its bow and stern do not.)
  _ram() {
    const P = this.player;
    if (P.dead || P.invuln > 0 || P.pos.y > SHIP_TOP) return;
    for (const e of this.enemies) {
      if (!e.ship || e.site || !(e.alive || e.sink > SINK * 0.6)) continue;
      const dx = P.pos.x - e.pos.x, dz = P.pos.z - e.pos.z, along = dx * e.fwd.x + dz * e.fwd.z, across = dz * e.fwd.x - dx * e.fwd.z, k = e.k;
      if (Math.abs(along) > k.length * 0.36 || Math.abs(across) > k.beam * 0.5 + 6) continue;
      this.emit('crash', Math.round(P.speed), 'ship');
      this._hurt(100, 'crash');
      return;
    }
  }

  // Take an enemy jet or a ship out of the fight with no kill, no wreck and no news (it has got where it was
  // going, or a mission is done with it). Returns whether there was anything to take out.
  remove(e) {
    if (!e || !(e.alive || e.sink > 0 || e.wreck || e.fall > 0)) return false;
    const jet = e.alive && !e.ship;
    this._clear(e);
    if (this.target === e) { this.target = null; this.lock = 0; this.locked = false; }
    if (jet && this.alive === 0) this.waveTimer = LULL;
    return true;
  }

  // A heavy that was sent to a goal has reached it: it leaves the fight, and the news goes out.
  _through(e) {
    e.alive = false; e.hasGoal = false; this._trailsOff(e);
    if (this.target === e) { this.target = null; this.lock = 0; this.locked = false; }
    if (this.alive === 0) this.waveTimer = LULL;
    this.emit('through', e, this.alive);
  }

  // One round from a ship's or a bomber's guns: a tracer aimed ahead of the player, never quite true.
  // (M: who it is fired at: the player unless said; a friend, when the guns have one in range and not the player)
  _foeRound(from, k, M = this.player) {
    const P = M, d = _x.subVectors(P.pos, from).length(), wide = M === this.player ? gunsWide(this, k, d) : k.gunSpread;          // (gunfire.js: walked on to him, and no more than he can bear)
    _x.addScaledVector(P.vel, d / k.gunSpeed).normalize();
    _x.x += rnd(wide); _x.y += rnd(wide); _x.z += rnd(wide);
    const t = this.tracers.fire(from, _x.normalize().multiplyScalar(k.gunSpeed), k.gunRange / k.gunSpeed * 1.3);
    if (t) { t.foe = true; t.dmg = k.gunHit; }
    if (this.now >= this.foeGunT) { this.foeGunT = this.now + 0.5; this.emit('foeGun', from); }       // (for the sound: twice a second at most)
  }

  // How far (squared) a point is from a ship's hull, taken as a line along its length at deck height.
  _hullDist2(e, p) {
    const half = e.k.length * 0.46, dx = p.x - e.pos.x, dz = p.z - e.pos.z, u = clamp(dx * e.fwd.x + dz * e.fwd.z, -half, half);
    const qx = dx - e.fwd.x * u, qy = p.y - e.pos.y, qz = dz - e.fwd.z * u;
    return qx * qx + qy * qy + qz * qz;
  }

  // Put ships on the sea and return them. Each entry: { kind: 'escort' | 'cargo', x, z, heading, speed }.
  // x and z are world metres (the same as flight.pos and the scenery). heading is in degrees, the same way round as
  // the jet's own: 0 sails toward -z, 90 toward -x. speed is metres a second (left out: the class's own).
  // A ship asked for on land is moved back along its course to open water, or left out if there is none near.
  // calm: true makes an escort hold its missiles until the jet comes inside flak range or any ship is hit (the
  // convoys of free flight are calm; a ship is roused from the start unless calm is asked for).
  // The ships are in combat.enemies with the jets (e.ship is true), so they are boxed, locked and shot the same way.
  spawnShips(list = []) {
    const out = [], made = [];
    for (const d of list) {
      const k = SHIPS[d.kind] ?? SHIPS.cargo, e = this.enemies.find(x => x.ship && !x.site && !x.alive && x.sink <= 0);
      made.push(null);
      if (!e) break;
      const h = (d.heading ?? 0) * DEG;
      e.fwd.set(-Math.sin(h), 0, -Math.cos(h));
      let x = d.x ?? 0, z = d.z ?? 0, tries = 0;
      while (this.ground && this.ground(x, z) > 0 && tries++ < 12) { x -= e.fwd.x * 600; z -= e.fwd.z * 600; }
      if (tries > 12) continue;
      Object.assign(e, {
        alive: true, kind: k.id, k, size: k.size, score: k.score, heading: h, speed: d.speed ?? k.speed, hitA: 0, hitB: 0, down: 0, list: 0, trim: 0, sink: 0,
        state: 'sail', timer: 0, gunT: 0, gunH: null, gunV: 0.08, mark: null, flakT: 1 + Math.random() * 2, landT: 0, veer: 0, cooldown: 4 + Math.random() * 5, smokeT: 0, flared: 0, bank: 0,
        hasGoal: false, spLock: 0, spCan: false, spT: 0, spHid: false, dist: 1e9, on: false, hot: !d.calm,
        course: h, aim: h, cruise: d.speed ?? k.speed, lead: null, ax: 0, az: 0, see: true, seeT: 0, wreck: false, arrived: false, reach: 0,
      });
      // somewhere to sail to: it steers for the place, and stops when it is within `reach` of it (see _ship)
      const g = d.goal;
      if (g && Number.isFinite(g.x) && Number.isFinite(g.z)) { e.hasGoal = true; e.gx = g.x; e.gz = g.z; e.reach = g.reach > 0 ? g.reach : 400; }
      e.hp = e.maxHp = Math.round(k.armour * this.level.armour);
      e.pos.set(x, k.deck, z); e.vel.copy(e.fwd).multiplyScalar(e.speed);
      out.push(e); made[made.length - 1] = e; noteShip(this, e);          // foes: (for the replay: she comes whole) end foes
    }
    // a ship told to follow another (follow: that ship's place in this list) keeps the station it was put down in:
    // so far astern of it and so far out to one side
    list.forEach((d, i) => {
      const e = made[i], lead = d.follow != null ? made[d.follow] : null;
      if (!e || !lead || lead === e) return;
      const dx = e.pos.x - lead.pos.x, dz = e.pos.z - lead.pos.z;
      e.lead = lead; e.ax = -(dx * lead.fwd.x + dz * lead.fwd.z); e.az = dz * lead.fwd.x - dx * lead.fwd.z;
    });
    return out;
  }

  // Free flight meets a small convoy now and then: an escort leading two cargo ships in line, off to one side of
  // the nose and crossing the player's path, on open water.
  _convoy() {
    const P = this.player, side = Math.random() < 0.5 ? -1 : 1, G = this.ground;
    for (let tries = 0; tries < 6; tries++) {
      _a.set(P.fwd.x, 0, P.fwd.z).normalize().applyAxisAngle(UP, side * (22 + tries * 24) * DEG);
      const x = P.pos.x + _a.x * 7000, z = P.pos.z + _a.z * 7000;
      const h = Math.atan2(-P.fwd.x, -P.fwd.z) / DEG - side * 100 + rnd(25), hx = -Math.sin(h * DEG), hz = -Math.cos(h * DEG);
      let open = true;
      for (let i = -3; i <= 5 && open; i++) if (G && G(x + hx * i * 450, z + hz * i * 450) > 0) open = false;
      if (!open) continue;
      this.alarm = false;
      // the cargo ships sail in line and the escort keeps station beside them, on the side the jet is coming from
      const guide = CONVOY.indexOf('cargo'), out = (P.pos.x - x) * -hz + (P.pos.z - z) * hx > 0 ? 1 : -1;
      let cargo = 0;
      const cold = this.breakers.cold(x, z);          // foes: (up north an icebreaker goes with them) end foes
      const ships = this.spawnShips(CONVOY.map((sort, i) => {
        const kind = sort === 'escort' && cold ? 'breaker' : sort;          // foes: end foes
        const st = kind === 'cargo' ? (cargo++ ? STATIONS.cargo2 : STATIONS.cargo) : STATIONS.escort;
        return { kind, x: x - hx * st[0] - hz * st[1] * out, z: z - hz * st[0] + hx * st[1] * out, heading: h, speed: SHIPS.cargo.speed, calm: true, follow: i === guide ? null : guide };
      }));
      if (ships.length) this.emit('ships', ships.length);
      return ships;
    }
    return [];
  }

  // A ship under way. It holds the course it was given, or (in a convoy) its station beside the ship it follows;
  // it steers round land, whichever side is open; and an escort fights (see _fight).
  _ship(e, dt) {
    const P = this.player, k = e.k, G = this.ground;
    let want = e.course, speed = e.cruise;
    const lead = e.lead;
    if (lead && lead.alive) {
      // its station is so far astern of the guide and so far out to one side: it steers for a point ahead of that
      // place, and hurries or eases off to hold it
      const sx = lead.pos.x - lead.fwd.x * e.ax - lead.fwd.z * e.az, sz = lead.pos.z - lead.fwd.z * e.ax + lead.fwd.x * e.az;
      const dx = sx - e.pos.x, dz = sz - e.pos.z, along = dx * lead.fwd.x + dz * lead.fwd.z;
      want = Math.atan2(-(dx + lead.fwd.x * 420), -(dz + lead.fwd.z * 420));
      speed = clamp(lead.speed + along * 0.04, lead.speed * 0.4, k.speed * 1.15);
      if (lead.arrived && along < 80) speed = 0;          // its guide has stopped at its goal: so does it, on station
    } else if (lead) { e.lead = null; e.course = e.heading; want = e.course; }          // its guide is gone: it sails on as it is going
    // A ship sent somewhere (goal: { x, z, reach }) steers for the place; inside `reach` of it, it has arrived: the
    // news 'arrive' goes out once, and it slows and stops there. It stays in the fight, where it can still be sunk.
    if (e.hasGoal) {
      const gx = e.gx - e.pos.x, gz = e.gz - e.pos.z;
      if (!e.arrived && gx * gx + gz * gz < e.reach * e.reach) { e.arrived = true; e.course = e.heading; this.emit('arrive', e); }
      if (e.arrived) { speed = 0; want = e.heading; }
      else if (!(lead && lead.alive)) want = Math.atan2(-gx, -gz);
    }
    // land: twice a second it looks along the way it wants to go, and if land is there, a little further round to
    // each side in turn until the way is open (the side it chose last time first, so it does not dither)
    if (!G || e.arrived) e.aim = want;
    else if ((e.landT -= dt) <= 0) {
      e.landT = 0.5;
      const first = e.veer || 1;
      let found = false;
      for (let i = 0; i < 6 && !found; i++) {
        for (const side of i ? [first, -first] : [0]) {
          const h = want + side * i * 0.5, x = -Math.sin(h), z = -Math.cos(h);
          if (G(e.pos.x + x * 450, e.pos.z + z * 450) > 0 || G(e.pos.x + x * 900, e.pos.z + z * 900) > 0 || G(e.pos.x + x * 1400, e.pos.z + z * 1400) > 0) continue;
          e.aim = h; e.veer = side; found = true;
          break;
        }
      }
      if (!found) { e.veer = first; e.aim = e.heading + first * 1.5; }          // hemmed in: keep coming round
    }
    const turn = wrapPi(e.aim - e.heading);
    if (turn) { e.heading += clamp(turn, -k.turn * dt, k.turn * dt); e.fwd.set(-Math.sin(e.heading), 0, -Math.cos(e.heading)); }
    e.speed += (speed - e.speed) * ease(dt, 0.5);
    e.vel.copy(e.fwd).multiplyScalar(e.speed);
    e.pos.x += e.vel.x * dt; e.pos.z += e.vel.z * dt; e.pos.y = k.deck;
    const toP = _a.subVectors(P.pos, e.pos), dist = toP.length();
    e.dist = dist;
    if (this.enabled && dist > 26000) {          // free flight: a convoy left far behind is forgotten
      e.alive = false;
      if (this.target === e) { this.target = null; this.lock = 0; this.locked = false; }
      return;
    }
    // a calm ship is roused by a jet inside flak range or by a hit on it, and the rest of its convoy with it
    if (!e.hot && (this.alarm || e.hp < e.maxHp || dist < SHIPS.escort.flakRange)) { e.hot = true; this.alarm = true; }
    // (a ship that has taken a beating burns, in one place, then two, then three: hits-surface.js draws that)
    // An escort's two gun mounts turn to what it is firing at (e.mark, set by _fight a frame ago: the player, or a
    // friend), at 1.2 rad/s, and back to fore and aft when there is nothing in reach: they point before they fire.
    if (k.gunRange) {
      const M = e.mark, on = !!M && e.see && (M.friend ? M.alive : !M.dead), to = on ? _c.subVectors(M.pos, e.pos) : null;
      const H = (e.gunH ??= [e.heading, e.heading + Math.PI]), far = on ? to.length() : 0, aim = on && far < Math.max(k.gunRange, k.flakRange) * 1.15;
      // (Each has its arc, TURRETS[i].arc either way from its rest: it turns inside that, by way of its rest and
      // never through the bridge or the mast, and waits at the edge of it for a jet it cannot bear on. _shipMuzzle
      // lets it fire only when it has come round, so a mount whose arc is shut holds its fire.)
      for (let i = 0; i < 2; i++) {
        const T = TURRETS[i], rest = e.heading + T.rest, arc = T.arc ?? Math.PI;
        const want = aim ? clamp(wrapPi(Math.atan2(-to.x, -to.z) - rest), -arc, arc) : 0, now = clamp(wrapPi(H[i] - rest), -arc, arc);
        H[i] = wrapPi(rest + now + clamp(want - now, -1.2 * dt, 1.2 * dt));
      }
      e.gunV += clamp((aim ? clamp(Math.asin(clamp(to.y / Math.max(far, 1), -1, 1)), 0.03, 1.2) : 0.08) - e.gunV, -0.9 * dt, 0.9 * dt);
    }
    this._fight(e, dt, dist, toP);
  }
  // The end of one of an escort's gun barrels (into _c), if that mount has come round to the bearing of what it
  // is to fire at (`to`: from the ship to it); false while it is still turning.
  _shipMuzzle(e, i, to) {
    const H = e.gunH, T = TURRETS[i];
    if (!H) { _c.copy(e.pos).addScaledVector(e.fwd, -T.z * SHIP_SCALE); _c.y = 12 * SHIP_SCALE; return true; }
    if (Math.abs(wrapPi(Math.atan2(-to.x, -to.z) - H[i])) > 0.16) return false;
    const flat = Math.cos(e.gunV) * BARREL.length * SHIP_SCALE;
    _c.set(e.pos.x - e.fwd.x * T.z * SHIP_SCALE - Math.sin(H[i]) * flat, (T.y + BARREL.up) * SHIP_SCALE + Math.sin(e.gunV) * BARREL.length * SHIP_SCALE, e.pos.z - e.fwd.z * T.z * SHIP_SCALE - Math.cos(H[i]) * flat);
    return true;
  }

  // The guns of a ship or a ground site: bursts of tracer at a jet in close, flak further out, and a missile now
  // and then at one that stands off. None of it through land: whether it can see the jet is looked for twice a second.
  _fight(e, dt, dist, toP) {
    const k = e.k, L = this.level;
    let P = this.player;
    if (!(k.gunRange || k.mslRange)) return;
    // Who its guns are for: the player, in reach; if not (out of reach, down, or only just back), a friend that
    // is inside its guns or its flak. Missiles are for the player alone.
    const mine = !(P.dead || P.invuln > 0 || this.heat?.hid || dist > Math.max(k.gunRange, k.flakRange, k.mslRange));
    if (!mine) {
      P = this.friendsUp > 0 && e.hot !== false ? this._friendNear(e.pos, Math.max(k.gunRange, k.flakRange)) : null;
      if (!P) { e.mark = null; return; }
      dist = toP.subVectors(P.pos, e.pos).length();
    }
    if (e.mark !== P) { e.mark = P; e.seeT = 0; }          // (e.mark: what it is firing at, for whoever turns its guns)
    if ((e.seeT -= dt) <= 0) {
      e.seeT = 0.5;
      _c.copy(e.pos); _c.y = e.site ? e.base + 30 : 22 * SHIP_SCALE;          // (from its mast top, so the slope it stands on does not blind it)
      e.see = !this.landBetween?.(_c, P.pos);
    }
    if (!e.see) return;
    // the guns: bursts of tracer (a ship's from its forward and after mounts in turn)
    if (dist < k.gunRange) {
      if ((e.timer -= dt) < -1.6) e.timer = 1.4;
      if (e.timer > 0 && (e.gunT -= dt) <= 0) {
        e.gunT = k.gunEvery; e.bank = -e.bank || 1;
        let laid = true;
        // (from the ends of its barrels; and, as a ship's mount, a gun site holds its fire until they have come round)
        if (e.site) { this._muzzle(e, 14, 7.5); laid = Math.abs(wrapPi(Math.atan2(-toP.x, -toP.z) - e.aimH)) < 0.2; }
        else laid = this._shipMuzzle(e, e.bank > 0 ? 0 : 1, toP);          // (a ship's mount holds its fire until it has come round)
        if (laid) { this._barks(e, _c, toP, 1); this._foeRound(_c, k, P); }
      }
    }
    // flak: a burst set to go off where the jet will be if it flies on as it is. Turning is the answer to it.
    if (dist < k.flakRange && dist > 500) this._flakAt(e, dt, dist, P, k);
    // a missile at a jet that stands off, when cloud does not hide it (a radar standing helps a missile site)
    if (!(mine && e.hot && k.mslRange > 0)) return;
    if (dist > k.mslMin && dist < k.mslRange) e.cooldown -= dt;
    const good = e.cooldown <= this.fair.lock && dist > k.mslMin && dist < k.mslRange;
    if (this._ask(e, dist, toP, good, dist > k.mslMin * 0.8 && dist < k.mslRange * 1.1, dt) && e.cooldown <= 0) {
      this.threat = null;
      e.cooldown = k.mslEvery * (0.8 + Math.random() * 0.5) * L.fire * (e.site && this.radars > 0 ? RADAR_HELP : 1);
      if (e.site) this._muzzle(e, 13, 8);          // (from the mouths of its launch boxes)
      else { _c.copy(e.pos).addScaledVector(e.fwd, -47 * SHIP_SCALE); _c.y = 15 * SHIP_SCALE; }
      _d.copy(toP).normalize(); _d.y += 0.5;
      this._launch(_c, _d, 140, PLAYER_TARGET, false);
    }
  }

  // The mouth of a gun as it fires (round 26: a ship shot without a light at her side): a tongue of fire out along the barrel, and the smoke of it that is left behind and blows off down the wind.
  _barks(e, at, to, k) {
    if (at.distanceToSquared(this.player.pos) > 36e6) return; const l = 1 / (to.length() || 1), p = this._spawn('flash', at, 0, 0, 0, 0.06, 1.1 * k, 2.2 * k);
    if (p) { p.rx = to.x * l * 2.6 * k; p.ry = to.y * l * 2.6 * k; p.rz = to.z * l * 2.6 * k; }
    if (k > 2 || (this.barkN = (this.barkN ?? 0) + 1) % 4 === 0) this._spawn('smoke', at, to.x * l * 9 * k + 3, to.y * l * 9 * k + 1.5, to.z * l * 9 * k + 1.5, 0.9 + 0.4 * k, 1.2 * k, 4.6 * k);
  }

  // The next flak burst from e at P (dist metres off), when its time has come.
  _flakAt(e, dt, dist, P, k) {
    if ((e.flakT -= dt) > 0) return;
    e.flakT = k.flakEvery * (0.7 + Math.random() * 0.6) * this.level.fire;
    const b = this.flak.find(x => x.t <= 0);
    if (!b) return;
    layFlak(this, b, P, k, dist, 35 + dist * 0.04);          // (gunfire.js: one account with the guns)
    if (!e.site) { const to = _go2.subVectors(P.pos, e.pos); if (this._shipMuzzle(e, 0, to) || this._shipMuzzle(e, 1, to)) this._barks(e, _c, to, 2.6); }
  }

  // The end of a site's barrels or launch boxes, r metres out from a pivot `up` metres above its ground, along the
  // way they point (into _c).
  // (On a slope the pivot stands off along the slab's own upright, as the site is drawn.)
  _muzzle(e, r, up) {
    const flat = Math.cos(e.aimV) * r, ny = Math.sqrt(Math.max(0, 1 - e.tiltX * e.tiltX - e.tiltZ * e.tiltZ));
    return _c.set(e.pos.x + e.tiltX * up - Math.sin(e.aimH) * flat, e.base + ny * up + Math.sin(e.aimV) * r, e.pos.z + e.tiltZ * up - Math.cos(e.aimH) * flat);
  }

  // Put ground targets on the land and return them. Each entry: { kind: 'gun' | 'missile' | 'radar' | 'fuel', x, z }
  // in world metres, and heading (degrees) if it matters which way it faces. Each stands on the ground there
  // (the highest ground under its slab; one asked for over water is still built, at sea level, so ask heightAt first).
  // calm: true makes a missile site hold its fire until any site is hit or the jet comes inside 3 km.
  // The sites are in combat.enemies after the ships (e.site is true, and e.ship as well: a thing on the surface),
  // so they are boxed, locked and shot the same way. Destroying one sends 'kill' (sites left, 'site', the site).
  spawnSites(list = []) {
    const out = [], G = this.ground;
    for (const d of list) {
      const k = SITES[d.kind] ?? SITES.gun, e = this.enemies.find(x => x.site && !x.fort && !x.alive && !x.wreck) ?? this.enemies.find(x => x.site && !x.fort && !x.alive && x.sink <= 0);
      if (!e) break;
      const x = d.x ?? 0, z = d.z ?? 0;
      // it sits on the slope: its slab is tipped to the ground there (up to about twenty degrees: steeper ground than
      // that is not a place to build), at the height of the ground under its middle or a little above
      let base = 0, nx = 0, nz = 0;
      if (G) {
        const r = 14, c0 = G(x, z), sx = clamp((G(x + r, z) - G(x - r, z)) / (2 * r), -0.36, 0.36), sz = clamp((G(x, z + r) - G(x, z - r)) / (2 * r), -0.36, 0.36);
        const flat = Math.hypot(sx, sz) < 0.02 || c0 <= 0, l = Math.hypot(sx, 1, sz);
        if (!flat) { nx = -sx / l; nz = -sz / l; }
        base = Math.max(0, c0, (G(x + r, z) + G(x - r, z) + G(x, z + r) + G(x, z - r)) / 4);
      }
      const h = (d.heading ?? (x * 0.37 + z * 0.91) % 360) * DEG;
      Object.assign(e, {
        alive: true, kind: k.id, k, size: k.size, score: k.score, heading: h, speed: 0, down: 0, list: 0, trim: 0, sink: 0, wreck: false, base, pops: 0,
        state: 'site', timer: 0, gunT: 0, flakT: 1 + Math.random() * 2, cooldown: 3 + Math.random() * 5, smokeT: 0, flared: 0, bank: 0, lead: null,
        hasGoal: false, spLock: 0, spCan: false, spT: 0, spHid: false, dist: 1e9, on: false, hot: !d.calm, see: true, seeT: 0,
        tiltX: nx, tiltZ: nz, aimH: h, aimV: k.id === 'radar' ? 0.3 : 0.5, arrived: false, truce: false, tint: null,          // (truce, tint: what the wagon that stood here before had, and the gun would never go off at this one)
      });
      e.hp = e.maxHp = Math.round(k.armour * this.level.armour);
      e.fwd.set(-Math.sin(h), 0, -Math.cos(h)); e.vel.set(0, 0, 0);
      e.pos.set(x, base + k.aim, z);
      out.push(e);
    }
    return out;
  }

  // The world repeats every WORLD metres and the islands are drawn at whichever copy is nearest the jet, so a
  // site (alive or a wreck) is kept at the copy of its own place that is nearest the jet too.
  _nearest(e) {
    const P = this.player.pos, dx = e.pos.x - P.x, dz = e.pos.z - P.z;
    if (dx > WORLD / 2) e.pos.x -= WORLD; else if (dx < -WORLD / 2) e.pos.x += WORLD;
    if (dz > WORLD / 2) e.pos.z -= WORLD; else if (dz < -WORLD / 2) e.pos.z += WORLD;
  }

  // A ground target standing: it smokes when it has taken a beating, and the armed ones fight.
  _site(e, dt) {
    const P = this.player, toP = _a.subVectors(P.pos, e.pos), dist = toP.length();
    e.dist = dist;
    if (!e.hot && (this.siteAlarm || e.hp < e.maxHp || dist < 3000)) { e.hot = true; this.siteAlarm = true; }
    if (e.hp <= e.maxHp * 0.5 && (e.smokeT -= dt) <= 0) {
      e.smokeT = 0.35;
      this._spawn('smoke', _c.copy(e.pos).setY(e.pos.y + 6), rnd(3), 11, rnd(3), 3, 7, 30);
    }
    // a radar's dish goes round and round; guns and launch boxes follow the jet once they are roused and it is
    // in reach and in sight, and go back to rest when it is not
    const k = e.k;
    if (k.id === 'radar') e.aimH = wrapPi(e.aimH + dt * 1.1);
    else if (k.gunRange || k.mslRange) {
      // (a friend, when that is what it is firing at: e.mark, set by _fight a frame ago)
      const M = e.mark && e.mark.friend && e.mark.alive ? e.mark : null, to = M ? _c.subVectors(M.pos, e.pos) : toP, far = M ? to.length() : dist;
      const on = e.hot && e.see && (M || !P.dead) && far < Math.max(k.gunRange, k.flakRange, k.mslRange) * 1.2;
      const h = on ? Math.atan2(-to.x, -to.z) : e.heading, v = on ? clamp(Math.asin(clamp(to.y / Math.max(far, 1), -1, 1)), 0.06, 1.35) : 0.5;
      e.aimH = wrapPi(e.aimH + clamp(wrapPi(h - e.aimH), -1.7 * dt, 1.7 * dt)); e.aimV += clamp(v - e.aimV, -1.1 * dt, 1.1 * dt);
    }
    this._fight(e, dt, dist, toP);
  }

  // A ground target that has been destroyed: it burns for a while (fuel tanks for a long while, with more blasts
  // to begin with), and what is left stays as a wreck.
  _burning(e, dt) {
    e.sink = Math.max(0, e.sink - dt);          // (the fire and its smoke are drawn from this: hits-surface.js, surfaceFires)
    goes(e, e.k.burn - e.sink, dt);
    if (e.pops > 0 && (e.timer -= dt) <= 0) { e.pops--; e.timer = (e.k.chain ? 0.45 : 0.3) + Math.random() * 0.8 + (e.pops === 0 ? 0 : e.pops === 1 ? 0.6 : 0); cookOff(this, e); }
  }

  // What is seen of a flak burst (the replay's too): one burst, begun a little late, when most of its fire is out: a torn dark knot with a red heart. Four round lumps were four boulders.
  // Guns of two or three sizes shoot at him, so no two are alike: large ones roll on slowly and hang for seven seconds, going grey and torn, small ones are a black pop. (round 23: a sky of them was a row of stamps)
  _flakPuff(pos) {
    const P = PICTURES.burst, u = Math.random(), k = 0.24 + 0.36 * u * u;
    this._spawn('flash', pos, 0, 0, 0, P ? 0.05 : 0.09, P ? 9 * k : 7, P ? 21 * k : 15);
    if (P) { const p = this._fireball(pos, _go.set(rnd(1), rnd(1), rnd(1), 0), k, 0); if (p) { p.life = 3 + 7.5 * u * Math.random() + 1.2 * u; p.down = true; p.puff = 1.5 - 0.75 * u; } } else for (let i = 0; i < 4; i++) this._spawn('flak', pos, rnd(12), rnd(12) + 2, rnd(12), 2.4 + Math.random(), 9, 27);          // (a hard dark knot: it has to show against a night sky and a noon one)
  }

  // A flak burst going off: a flash and a knot of dark smoke; close enough to the jet and it takes armour off.
  _burst(b) {
    b.t = 0;
    this._flakPuff(b.pos);
    this.emit('flak', b.pos);
    const d = b.pos.distanceTo(this.player.pos);
    if (d < b.near) this._hurt(b.hit * (1 - 0.6 * d / b.near) * this.level.hit * this.up.hit, 'flak');
    if (this.friendsUp > 0) for (const f of this.friends) {
      if (!f.alive) continue;
      const q = b.pos.distanceTo(f.pos);
      if (q < b.near) this._hitFriend(f, b.hit * (1 - 0.6 * q / b.near));
      // (a burst this close and a friend breaks away from it for a few seconds: not at every burst, or it would never make its run)
      if (f.alive && !f.home && q < b.near * 3 && this.now >= f.flakOk) { f.flakT = this.now + 3.5; f.flakOk = this.now + 10; f.away = true; f.formed = false; this.emit('friend:break', f, 'flak'); }
    }
  }

  // A ship going down: it slows, rolls, settles by one end and burns, and then it is gone.
  _sinking(e, dt) {
    e.sink = Math.max(0, e.sink - dt);
    // (round 12: it lies there burning for the first third of its time, leaning a little further over, and only then goes down)
    const past = SINK - e.sink, k = e.k, t = clamp((past - SINK / 3) / (SINK * 2 / 3), 0, 1), lean = clamp(past / SINK * 1.5, 0, 1);          // t: 0 while it burns, 1 when it is gone
    // (round 17: half of them break in two, the others stand on one end, oftener the bow: ships.js, breaks. The same signs in the replay tell it which)
    if (e.hp > 0 && e.list) { e.side = Math.sign(e.list); e.bank = Math.sign(e.trim) || 1; }          // (the replay's: it has written down how she lies, not why)
    const two = e.side * e.bank > 0 && e.kind !== 'breaker';
    e.down = (t * t * 45 + 1.6 * lean) * SHIP_SCALE; e.list = e.side * (0.16 * lean + (two ? 0.3 : 0.45) * t); e.trim = e.bank * (two ? 0.02 * lean + 0.03 * t : 0.05 * lean + 0.3 * t * (2 - t));
    if (two && e.hp <= 0 && past >= SINK / 3 && past - dt < SINK / 3) { _c.copy(e.pos).setY(7); this.explode(_c, 1.7); for (let i = 0; i < 5; i++) this._spawn('spout', _c, rnd(24), 30 + 6 * i, rnd(24), 2.2, 6, 20); }          // (her back goes)
    goes(e, past, dt); e.speed *= Math.exp(-dt * 0.35);
    e.pos.x += e.fwd.x * e.speed * dt; e.pos.z += e.fwd.z * e.speed * dt;
    // the sea closes over her: it boils white along the end that is going under, and where she has broken
    if (t > 0.05 && dt > 0 && (e.smokeT -= dt) <= 0 && e.pos.distanceToSquared(this.player.pos) < 36e6) {
      e.smokeT = 0.22; const end = (two ? 0 : e.trim < 0 ? 1 : -1) * k.length * (0.44 - 0.6 * t * (two ? 0 : 1)); _c.copy(e.pos).addScaledVector(e.fwd, end + rnd(k.length * (0.05 + 0.1 * t))); _c.y = 2; _c.x += e.fwd.z * rnd(16); _c.z -= e.fwd.x * rnd(16);
      this._spawn('foam', _c, rnd(5), 5 + 4 * t, rnd(5), 2 + Math.random(), 6, 19 + 8 * t); if (Math.random() < 0.3) this._spawn('spout', _c, rnd(3), 13 + 14 * t, rnd(3), 1.5, 3, 9);
    }
    if (e.sink <= 0 && dt > 0) this.scars.add(e.pos, 0, 60, 1, 50);          // (oil, and what floats of it, burning)
    // what is stowed below goes up: five more blasts along the hull while it burns, each on its own side
    if (e.pops > 0 && (e.timer -= dt) <= 0) {
      e.pops--; e.timer = 0.9 + Math.random() * 1.5;
      _c.copy(e.pos).addScaledVector(e.fwd, rnd(k.length * 0.36)); _c.y = Math.max(5, 12 * SHIP_SCALE - e.down);
      this.explode(_c, 0.9 + Math.random() * 0.6); this.ends.struck.copy(_c); steelHit(this, e, _c, 'missile');
    }
  }

  // ---------------------------------------------------------------- fire and smoke
  _spawn(kind, pos, vx, vy, vz, life, s0, s1) {
    // (the next free one after the last that was taken: a hundred are asked for in one explosion, and the search began at the first each time)
    const L = this.parts, n = L.length;
    for (let i = 0, k = this.partAt; i < n; i++) {
      if (++k >= n) k = 0;
      const p = L[k];
      if (p.alive) continue;
      this.partAt = k;
      p.alive = true; p.kind = kind; p.age = 0; p.away = 0; p.life = life; p.s0 = s0; p.s1 = s1; p.seed = Math.random() * 7; p.ribbon = -1; p.puff = 0; p.dark = 1; p.rx = p.ry = p.rz = 0; p.down = p.wet = false; p.floor = this.floorNow; p.gx = this.slopeX; p.gz = this.slopeZ;
      p.pos.copy(pos); p.vel.set(vx, vy, vz);
      return p;
    }
    return null;
  }

  // The burners of enemy and friendly aircraft: the LOOK part's plume, if it is there (src/plume.js, buildPlume: one
  // mesh and one draw call for all of them: { mesh, begin(time, gain), add(matrix, { power, seed }), end() }). Without
  // it, and beyond `reach` metres, each is three soft puffs as before. null puts the puffs back.
  setPlume(plume, reach = 1600) {
    if (this.plume?.mesh) this.jet.scene.remove(this.plume.mesh);
    this.plume = plume?.begin && plume.add && plume.end ? plume : null; this.plumeReach = reach; this.plumeNew = 4;
    if (this.plume?.mesh) this.jet.scene.add(this.plume.mesh);
    return !!this.plume;
  }

  _fire(power, seed) { const f = this.fireNow ??= { power: 0, reach: 1, seed: 0 }; f.power = power; f.length = (0.55 + 0.45 * power) * (this.plumeDay ? 0.68 : 1); f.reach = Math.min(1, power * 1.6); f.seed = (seed * 0.159) % 1; return f; }

  // An explosion, k times the usual size. A flash of three frames; then the burst itself (src/burst-picture.js: burning fuel thrown out along the way the aircraft was going,
  // white, yellow, orange, black soot closing over it, all one body); sparks that come out of it; burning pieces that fall on trails of smoke; and smoke that hangs there after it,
  // and drifts off on the wind. One of a size of its own (a ball) goes up twice, the second a moment later beside the first. Until the pictures have come it is built of lumps
  // (`_lumps`), as before round 20.
  // soot: how much of the smoke there is that stays (a depot has a column of its own)
  explode(pos, k = 1, soot = 1) {
    if (this.cold?.(pos)) return;          // (on the wall of a tower nothing burns: sparks and glass, src/cold-burst.js)
    this.emit('explode', pos, k);
    const over = this.floorNow === 0 && this.ground && pos.y < 4200; if (over) this._floorAt(pos);          // (its smoke fades out at the ground: see Sprites)
    if (k > 1.15 && pos.y - this.floorNow < 55 * k && pos.y > this.floorNow - 12) this.scars.ring(pos, this.floorNow, 105 * k);
    const far = pos.distanceToSquared(this.player.pos), few = k < 0.6 || far > 36e6, some = few ? 0.55 : 1, go = this._wayOf(pos, _go), v = go.w;
    if (PICTURES.burst) {
      if (soot > 0.5 && !few) for (let i = 0; i < 2; i++) { const p = this._spawn('soot', pos, go.x * v * 0.05 + rnd(3), 1 + Math.random() * 2, go.z * v * 0.05 + rnd(3), 12 + Math.random() * 6, 17 * k, (i ? 27 : 36) * k); if (p) { p.puff = 1; p.pos.add(_x.set(go.x, go.y, go.z).multiplyScalar((i ? -9 : 12) * k)); } }
      this._fireball(pos, go, k, 0); if (k > 1.25 && far < 36e6) this._fireball(pos, go, k * 0.72, 0.13);
      else if (k > 0.65 && far < 4e6) this._fireball(pos, _by.set(go.x + rnd(1), go.y + rnd(1), go.z + rnd(1), 0), k * (0.38 + 0.2 * Math.random()), 0.03 + 0.12 * Math.random());          // (seen close: a small one at its side, never in the same place, or every hit was the same picture)
      this._spawn('glare', pos, 0, 0, 0, 0.2, 60 * k, 95 * k);          // (its size tells src/moment.js how much light the blast throws on everything round it)
      this._spawn('flash', pos, 0, 0, 0, 0.055, 9 * k, 24 * k);
    } else { this._spawn('flash', pos, 0, 0, 0, 0.1, 18 * k, 52 * k); this._spawn('glare', pos, 0, 0, 0, 0.3, 60 * k, 95 * k); this._lumps(pos, k, soot, few, some); }
    for (let i = 0, n = Math.round(13 * some); i < n; i++) {          // (some fast and brief, some slower and longer)
      const s = 70 + Math.random() * 130;
      _x.set(rnd(1), rnd(1) + 0.15, rnd(1)).normalize().multiplyScalar(s).add(go3.set(go.x, go.y, go.z).multiplyScalar(v * 0.45));
      this._spawn('bit', pos, _x.x, _x.y, _x.z, 0.45 + Math.random() * 0.9, 0.5 * k, 0.25 * k);
    }
    if (!few) for (let i = 0; i < 4; i++) {          // (they keep part of the speed it had, and fall away in front of the smoke)
      const p = this._spawn('ember', pos, rnd(60) + go.x * v * 0.4, rnd(38) + 30 + go.y * v * 0.4, rnd(60) + go.z * v * 0.4, 1.7 + Math.random() * 1.7, 1.5 * k, 0.6 * k);
      if (p) p.ribbon = this.ribbons.open(2.2, 0.6 * k, 5 * k, 0.5, 0.13);
    }
    if (over) this.floorNow = this.slopeX = this.slopeZ = 0;
  }
  // Which way what is hit there was going (x, y, z; w: how fast): the nearest aircraft's. On the ground: up. (Looked for, not told: so the replay, which knows only place and size, has the same.)
  _wayOf(pos, out) {
    if (pos.y - this.floorNow < 26) return out.set(rnd(0.25), 1, rnd(0.25), 30);
    let best = 60 * 60, by = null; for (let i = 0, E = this.enemies; i < E.length; i++) { const e = E[i]; if ((e.alive || e.fall > 0) && !e.site && e.fwd) { const d = e.pos.distanceToSquared(pos); if (d < best) { best = d; by = e; } } }
    for (let i = 0, E = this.friends; i < E.length; i++) { const e = E[i], d = e.alive ? e.pos.distanceToSquared(pos) : 1e9; if (d < best) { best = d; by = e; } }
    { const P = this.player; if (P.fwd && P.pos.distanceToSquared(pos) < best) return out.set(P.fwd.x, P.fwd.y, P.fwd.z, Math.min(260, P.vel?.length() || 200)); }
    if (!by) { const a = Math.random() * 6.3; return out.set(Math.cos(a), rnd(0.3), Math.sin(a), 40); }
    return out.set(by.fwd.x, by.fwd.y, by.fwd.z, by.ship ? 0 : Math.min(260, by.speed || 200));
  }
  // The burst itself: one flat picture, drawn out along the way it was going, a little aside of it each time. late: seconds until it begins.
  _fireball(pos, go, k, late) {
    const p = this._spawn('burst', pos, 0, 0, 0, 7.5, 2.7 * (k < 1.2 ? k : 1.2 * Math.pow(k / 1.2, 0.8)), 1); if (!p) return null; p.s1 = late ? 0 : p.s0;          // (s1 0: a second one; where the picture is crowded those go first)
    p.age = -late; p.rx = go.x + rnd(0.3); p.ry = go.y + rnd(0.3); p.rz = go.z + rnd(0.3); const l = 1 / (Math.hypot(p.rx, p.ry, p.rz) || 1); p.rx *= l; p.ry *= l; p.rz *= l;
    if (late) p.pos.add(_x.set(rnd(9 * k), rnd(9 * k), rnd(9 * k)).addScaledVector(go3.set(go.x, go.y, go.z), -13 * k));
    p.puff = 0.9 + Math.random() * 0.25; return p;          // (puff: how fast it goes)
  }
  // A blast out of lumps of smoke and fire: until the burst's own pictures have come, and if they never do
  _lumps(pos, k, soot, few, some) {
    for (let i = 0, n = Math.round((k > 1.25 ? 8 : 6) * some); i < n; i++) {          // (six lumps where there were seven round puffs: each is a whole cloud of bulges now)
      const p = this._spawn('boil', pos, rnd(46), rnd(34) + 13, rnd(46), 1.7 + Math.random() * 1.2, 6 * k, (i % 3 ? 11 + Math.random() * 9 : 24 + Math.random() * 6) * k);
      if (p) p.pos.add(_x.set(rnd(7 * k), rnd(7 * k), rnd(7 * k)));
    }
    if (!few) this._fingers(pos, k, k > 1 ? 6 : 4, false);
    for (let i = 0, n = Math.round(5 * some * soot); i < n; i++) {
      const p = this._spawn('soot', pos, rnd(30), rnd(22) + 9, rnd(30), i < 2 && !few ? 14 + Math.random() * 7 : 5.6 + Math.random() * 3, 9 * k, (i % 2 ? 19 + Math.random() * 9 : 32 + Math.random() * 10) * k);          // (two of them hang there after the rest has gone, thinner and thinner)
      if (p) p.pos.add(_x.set(rnd(10 * k), rnd(10 * k), rnd(10 * k)));
    }
  }

  // An explosion on the land or the sea (sea: true), k times the usual size: the same blast as in the air, and what the
  // ground adds to it. On land a skirt of dust thrown out low all round, a column of smoke that goes on climbing and
  // clods that arc out and fall; on the sea a white column that goes up, hangs and drops back, and a ring of foam.
  groundBlast(pos, k = 1, sea = false) {
    if (this.cold?.(pos)) return;
    if (!sea && this.ground) this._floorAt(pos); else this.floorNow = 0;
    this.explode(pos, k);
    const far = pos.distanceToSquared(this.player.pos) > 49e6, n = far ? 6 : 11, turn = Math.random() * 6;
    for (let i = 0; i < n; i++) {
      const a = turn + i / n * Math.PI * 2, v = (62 + Math.random() * 30) * Math.sqrt(k);
      this._spawn(sea ? 'foam' : 'dust', pos, Math.cos(a) * v * (sea ? 0.55 + 0.5 * Math.random() : 1), 3 + Math.random() * 4, Math.sin(a) * v * (sea ? 0.55 + 0.5 * Math.random() : 1), sea ? 2.1 + Math.random() * 1.2 : 3.4 + Math.random() * 1.6, 8 * k, (sea ? 24 + Math.random() * 12 : 32) * k);
    }
    if (sea && PICTURES.burst) this._geyser(pos, k); else for (let i = 0, c = far ? 3 : !sea && k >= 1.9 ? 2 : 5; i < c; i++) {
      if (sea) this._spawn('spout', pos, rnd(11), (30 + i * 11) * Math.sqrt(k), rnd(11), 2.3 + i * 0.35, 11 * k, (33 - i * 3.2) * k);
      else { const p = this._spawn('soot', pos, rnd(8), (36 + i * 32) * Math.sqrt(k), rnd(8), 5 + Math.random() * 2.5, 9 * k, (24 + i * 5) * k); if (p && PICTURES.burst) { p.puff = 1; p.life += 2; } }          // (with the burst it comes up as that goes: at once it was a black ball in front of the fire)
    }
    // (a great one, a depot's last or a ship's: burning fuel, a ball that rolls up on its own heat for three or four seconds and goes black from the outside in)
    if (!far && k >= 1.9 && PICTURES.burst) for (let i = 0; i < 2; i++) {          // (the same fire as in the air, slower, climbing, and the smaller one after it as its stem)
      const p = this._fireball(pos, _go.set(rnd(0.12), 1, rnd(0.12), 0), (i ? 0.75 : 1.1) * k, i * 0.12); if (p) { p.puff = i ? 0.66 : 0.56; p.life = 11; p.vel.y = (i ? 14 : 44) * Math.sqrt(k); p.pos.y += (i ? 4 : 12) * k; }
    } else if (!far && k >= 1.9) for (let i = 0; i < 8; i++) {
      const a = turn + i * 0.9, out = i ? 19 : 0, p = this._spawn('boil', pos, Math.cos(a) * out, i < 5 ? 98 + Math.random() * 26 : 20 + 24 * (i - 5), Math.sin(a) * out, 4.6 + Math.random() * 2.2, 7 * k, (i ? (i < 5 ? 21 : 14) : 27) * k);
      if (p) { p.puff = 1; p.down = i > 4; p.pos.add(_x.set(Math.cos(a) * 5 * k, 3 * k, Math.sin(a) * 5 * k)); }          // (down: the foot it is drawn up out of: long, or they were three balls on a string)
    }
    if (!far && !sea) this._fingers(pos, k, PICTURES.burst ? 4 : 6, true);          // (and the earth itself, thrown up in dark spikes)
    if (!far && !sea) for (let i = 0; i < 9; i++) { const a = Math.random() * 6.3, v = 25 + Math.random() * 45; this._spawn('clod', pos, Math.cos(a) * v, 35 + Math.random() * 50, Math.sin(a) * v, 1.6 + Math.random(), 1.6 * k, 1 * k); }
    this.floorNow = this.slopeX = this.slopeZ = 0;
  }
  // What a blast throws out and drags smoke behind: fingers that shoot out of the ball, slow down and droop (earth: soil, up out of the ground).
  // Each is one puff drawn out from where it began to where it has got to.
  _fingers(pos, k, n, earth) {
    const turn = Math.random() * 6;
    for (let i = 0; i < n; i++) {
      const a = turn + (i + 0.6 * Math.random()) / n * Math.PI * 2, up = earth ? 0.9 + 0.9 * Math.random() : -0.35 + 1.5 * Math.random(), l = 1 / Math.hypot(1, up), v = (earth ? 95 + 75 * Math.random() : 85 + 95 * Math.random()) * Math.sqrt(k);
      const p = this._spawn('finger', pos, Math.cos(a) * v * l, v * up * l, Math.sin(a) * v * l, earth ? 1.5 + Math.random() * 0.9 : 1.7 + Math.random() * 1.6, (earth ? 3 : 2.6) * k, (earth ? 15 : 11) * k * (0.7 + 0.6 * Math.random()));
      if (p) { p.rx = p.ry = p.rz = 0; p.down = earth; }
    }
  }
  // The ground under a blast, and how it slopes: smoke goes soft along a hillside, not along a level line (Sprites, aLay)
  _floorAt(pos) {
    const G = this.ground, y = G(pos.x, pos.z, pos.y); this.floorNow = Math.max(0, y); if (y <= 0) { this.slopeX = this.slopeZ = 0; return; }
    this.slopeX = clamp((G(pos.x + 15, pos.z, pos.y) - G(pos.x - 15, pos.z, pos.y)) / 30, -1.2, 1.2); this.slopeZ = clamp((G(pos.x, pos.z + 15, pos.y) - G(pos.x, pos.z - 15, pos.y)) / 30, -1.2, 1.2);
  }

  // (counted loops here, in update and in prepare: walking a list with `of` makes a small object for every thing on it
  // until the browser has got round to compiling the loop, and these lists are long)
  _particles(dt) {
    const list = this.parts;
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (!p.alive) continue;
      p.age += dt;
      if (p.age >= p.life || (p.pos.y < 2 && p.kind !== 'soot')) { p.alive = false; if (p.ribbon >= 0) this.ribbons.close(p.ribbon); continue; }
      if (p.kind === 'flare') p.vel.y -= 14 * dt; else if (p.kind === 'wreck') { if (p.down) continue; p.vel.y -= 16 * dt; } else if (p.kind === 'bit' || p.kind === 'ember' || p.kind === 'clod' || p.kind === 'spout' || p.kind === 'glint') p.vel.y -= 30 * dt; else if (p.kind === 'finger') { p.vel.y -= (p.down ? 26 : 12) * dt; p.rx += p.vel.x * dt * 0.8; p.ry += p.vel.y * dt * 0.8; p.rz += p.vel.z * dt * 0.8; }
      const drag = (p.puff === 1 && p.kind === 'boil') || p.kind === 'burst' ? 0.75 : p.kind === 'boil' || p.kind === 'soot' ? 1.5 : p.kind === 'ember' ? 0.35 : p.kind === 'smoke' || p.kind === 'flak' || p.kind === 'fire' || p.kind === 'puff' || p.kind === 'wake' || p.kind === 'dust' || p.kind === 'foam' ? 1.6 : p.kind === 'clod' ? 0.25 : p.kind === 'finger' ? 1.9 : p.kind === 'flare' ? 0.5 : p.kind === 'bit' ? 0.8 : p.kind === 'glint' ? 2.2 : p.kind === 'wreck' ? 0.12 : 0;
      p.vel.multiplyScalar(Math.exp(-drag * dt));
      if (p.gx !== 0 || p.gz !== 0) p.floor += (p.gx * p.vel.x + p.gz * p.vel.z) * dt;
      p.pos.addScaledVector(p.vel, dt);
      if (p.kind === 'soot' || p.kind === 'boil' || p.kind === 'burst') { const w = this.ribbons.wind; p.pos.x += w.x * dt; p.pos.y += (w.y + 2.5) * dt; p.pos.z += w.z * dt; }          // (off on the wind, and still climbing: it is hot)
      if (p.kind === 'ember') this.ribbons.feed(p.ribbon, p.pos, this.now, 0.08);
      if (p.kind === 'flare' && p.ribbon >= 0) this.ribbons.feed(p.ribbon, p.pos, this.now, 0.05); else if (p.kind === 'flare' && (p.puff -= dt) <= 0) {
        p.puff = 0.1;          // (one long puff where there were two round ones: it reaches from the last to the next)
        const w = this._spawn('wake', p.pos, p.vel.x * 0.25, p.vel.y * 0.25, p.vel.z * 0.25, 0.9, 1.2, 5.5);
        if (w) { w.rx = p.vel.x * 0.05; w.ry = p.vel.y * 0.05; w.rz = p.vel.z * 0.05; }
      }
      if (p.kind === 'wreck' && !p.down) {
        const land = this.ground && p.pos.y < 4200 ? Math.max(0, this.ground(p.pos.x, p.pos.z, p.pos.y)) : 0;
        if (p.pos.y < land + 3) {          // (it has come down: it burns where it lies, and the camera stays on that)
          const cliff = land - p.pos.y > 18;          // (against the side of a cliff it stops there)
          p.down = true; if (!cliff) p.pos.y = land + 3; p.vel.set(0, 0, 0); this.ribbons.close(p.ribbon); p.ribbon = -1;
          if (!cliff) this.scars.add(p.pos, land, land > 0 ? 17 : 34, 1);
          if (land <= 0) { waterColumn(this, p.pos, 1.3); this.emit('splash', p.pos, 1); } else for (let j = 0; j < 7; j++) this._spawn(j < 4 ? 'dust' : 'clod', p.pos, rnd(30), 12 + Math.random() * 26, rnd(30), 1.8 + Math.random(), j < 4 ? 5 : 1.2, j < 4 ? 20 : 0.8);
          continue;
        }
        this.ribbons.feed(p.ribbon, p.pos, this.now, 0.05);
        p.puff -= dt;
        if (p.puff <= 0) { p.puff = 0.11; this._spawn('fire', p.pos, rnd(6), rnd(6), rnd(6), 0.45, 5, 13); }
      }
    }
  }

  // ---------------------------------------------------------------- every frame
  update(dt, input, now) {
    const P = this.player, f = this.flight;
    this.now = now;
    P.speed = f.speed * (1 - (f.stand ?? 0)); P.vel.copy(f.forward).multiplyScalar(P.speed);
    if (this.enabled) this._flow(dt);
    this._effort(dt); this._flaresBack();
    const E = this.enemies, F = this.friends, count = E.length;
    let radars = 0, moving = 0;
    for (let i = 0; i < count; i++) {
      const e = E[i];
      if (e.alive) { if (e.kind === 'radar') radars++; if (e.mv) moving++; }
      if (e.site && !e.fort && (e.alive || e.wreck)) this._nearest(e);
    }
    this.fortress.update(dt);          // fortress: end fortress
    this.cruiser.update(dt); this.submarine.update(dt); this.hideout.update(dt); this.station.update(dt); this.carrier.update(dt); this.breakers.update(dt);          // foes: end foes
    this.trains?.update(dt);          // (the railway of the fifth act: src/train.js, there only once a mission or the country has sent for it)
    this.radars = radars; this.moving = moving;
    this.friendsUp = this.friendsAlive;
    if (this.friendsUp > 0 || this.help.f) helpStep(this, dt);
    jamStep(this, dt); pairStep(this, dt); turnsStep(this, dt); apart(this);
    for (let i = 0; i < count; i++) { const e = E[i]; if (e.alive) this._enemy(e, dt); else if (e.fall > 0) this._falling(e, dt); else if (e.sink > 0) { if (e.site) this._burning(e, dt); else this._sinking(e, dt); } }
    this._threatStep(dt);
    for (let i = 0; i < F.length; i++) { const f = F[i]; if (f.alive) this._friend(f, dt); else if (f.fall > 0) this._falling(f, dt); }
    this._debris(dt); this.chutes.update(this, dt);
    for (const b of this.flak) if (b.t > 0 && (b.t -= dt) <= 0) this._burst(b);
    this._targeting(dt);
    this._multiLock(dt);
    this._feedBurst(dt);
    dropStep(this); beamStep(this, dt);
    this._railsNow();
    this._gun(dt, input);
    for (let i = 0, M = this.missiles; i < M.length; i++) if (M[i].alive) this._missile(M[i], dt);
    this.tracers.update(dt);
    this._tracerHits();
    this._particles(dt);

    this._surface();
    this._ram();
    P.invuln = Math.max(0, P.invuln - dt);
    if (P.dead) {
      P.respawn -= dt;
      if (P.respawn <= 0) {
        P.dead = false; P.damage = 0; P.invuln = 4; P.flares = this.up.flareCount; P.ammo = Math.max(P.ammo, 20);
        for (const id in SPECIALS) this.rounds[id] = Math.max(this.rounds[id], Math.ceil(SPECIALS[id].carried / 3));
        f.pos.y = Math.max(f.pos.y, 2600);
        f.levelOut();
        this.toast('Back in the fight', 'info');
        this.emit('respawn');
      }
    }
    P.vy = f.forward.y * f.speed;
  }

  // Where each jet stands this frame, enemies and friends, and its one colour.
  _layJets(eye, now) {
    let n = 0, far = 0; const X = this.trait, closer = X?.closer ?? 1, big = X?.big ?? 1;          // (through a gun's own eye they are so many times nearer, and drawn a little larger: src/traits/ms87.js)
    for (let k = 0, E = this.enemies; k < E.length; k++) {
      const e = E[k];
      if (e.ship || !(e.alive || e.fall > 0) || e.hulk) continue;          // (hulk: it is broken, and ends.js draws it)
      if (e.craft) {          // (a named ace, in an aircraft of the player's own kind and in his own colour)
        const mesh = this.friendMids.mesh(e, e.craft.id, closer > 1 ? _z.copy(e.pos).lerp(eye, 1 / closer) : eye) ?? e.craft.mesh, i = mesh.count++, c = mesh.instanceColor.array, T = e.tint;
        mesh.setMatrixAt(i, _m.compose(e.pos, e.quat, big > 1 ? _much.setScalar(big) : _one));
        const t = !e.alive ? 0.65 : now < e.hitT ? 2.6 : 1 - 0.3 * clamp(1 - e.hp / e.maxHp, 0, 1);
        const G = friendCoat(e.craft.id)?.gain; c[i * 3] = t * T[0] * (G?.[0] ?? 1); c[i * 3 + 1] = t * T[1] * (G?.[1] ?? 1); c[i * 3 + 2] = t * T[2] * (G?.[2] ?? 1); n++;      // (look: G, his colour lies over his kind's coat) end look
        continue;
      }
      const M = this.foeMesh[e.kind] ?? this.foeMesh.fighter, reach = this.farAt * e.size * closer, off = e.pos.distanceToSquared(eye) > reach * reach;
      const mesh = off ? M.far : M.close, i = mesh.count++, c = mesh.instanceColor.array;
      if (off) far++; else n++;
      mesh.setMatrixAt(i, _m.compose(e.pos, e.quat, big > 1 && !e.wing && e.kind !== 'jammer' && e.size < 1.4 ? _much.setScalar(big) : _one));
      if (e.wing) this.movingParts.rotors(e, now);          // foes: end foes
      if (!off) { answer(mesh, i, e, now); this.movingParts.add(e, now, this.player); }          // foes: (its ailerons and tail move as it turns, its turrets and dish by themselves) end foes
      // its one colour: white leaves the paint as it is; a hit flashes it, damage soots it, a wreck is scorched
      const t = !e.alive ? 0.65 : now < e.hitT ? 2.6 : (e.k.shade ?? 1) * (1 - 0.3 * clamp(1 - e.hp / e.maxHp, 0, 1));
      c[i * 3] = t; c[i * 3 + 1] = t > 1 ? t * 0.9 : t; c[i * 3 + 2] = t > 1 ? t * 0.7 : t;
      if (this.standIns.length && this.standIns.includes(e.kind)) { const T = e.k.tint; c[i * 3] *= T[0]; c[i * 3 + 1] *= T[1]; c[i * 3 + 2] *= T[2]; }
    }
    // friends: each from its own aircraft's far-off shape, in the friendly paint (hit, sooted and scorched as an enemy is)
    if (!this.nooked) this.nooked = !nooks(this.foeMesh, this.movingParts) && !this.fleet.open() && !this.outposts.open();          // foes: (the dark crevices of the close shapes, one a frame) end foes
    this.friendMids.work();          // fortress: (friends close up: src/friend-shape.js) end fortress
    for (const f of this.friends) {
      if (!(f.alive || f.fall > 0) || !f.mesh || f.hulk) continue;
      const mesh = this.friendMids.mesh(f, f.aircraft, eye) ?? f.mesh, i = mesh.count++, c = mesh.instanceColor.array;
      if (mesh !== f.mesh && f.aircraft === 'transport') this.movingParts.fans(f, now);          // foes: end foes
      mesh.setMatrixAt(i, _m.compose(f.pos, f.quat, _one));
      const t = !f.alive ? 0.65 : now < f.hitT ? 2.6 : 1 - 0.3 * clamp(1 - f.hp / f.maxHp, 0, 1);
      c[i * 3] = t; c[i * 3 + 1] = t > 1 ? t * 0.9 : t; c[i * 3 + 2] = t > 1 ? t * 0.7 : t; if (f.tint) { const G = friendCoat(f.aircraft)?.gain; for (let k = 0; k < 3; k++) c[i * 3 + k] *= f.tint[k] * (G?.[k] ?? 1); }          // (one with a coat of its own: Jaybird, while she only races)
    }
    const D = this.drawn ??= { near: 0, far: 0 }; D.near = n; D.far = far;          // (how many jets were drawn from each shape this frame, for the tests)
  }
  // The engines, flames, lights and fire of every aircraft but the player's.
  _drawJets(S, cam, now, dusk) {
    const ball = dusk && !(this.world?.cloudPass?.u?.uUnder?.value.x > 0);          // (round 28: under a storm it is day, if a dark one: the burner's evening ball of light was a white disc there, wider than the aircraft's body)
    // (enemy jets, then friends: the same glows, flames, lights and fire for both)
    for (let i = 0, E = this.enemies, F = this.friends, count = E.length + F.length; i < count; i++) {
      const e = i < E.length ? E[i] : F[i - E.length];
      if (e.ship || !(e.alive || e.fall > 0)) continue;
      const A = e.anchors ?? enemyAnchors(e.kind), R = A.nozzleRadius, d = e.pos.distanceTo(cam), flick = Math.floor(now * 17) * 0.61 + e.orbit;
      if (e.k.id === 'skimmer' && e.alive && S.seen(e.pos, 130)) skimmerSpray(S, e, d, now, this.jet.far.uFireK?.value ?? 1);          // foes: end foes
      if (!S.seen(e.pos, A.length ? A.length + 30 : 60)) continue;          // (none of it is in the picture)
      if (!e.alive) {
        this.ends.burns(S, e, d, now);          // (a wreck on its way down)
        continue;
      }
      // foes: a hard turn close by wrings the water out of the air over its wings: a torn white sheet that comes and goes, gone the moment it eases (round 18)
      if (e.pull > 0.4 && d < 1100 && (e.k.burner || e.craft) && A.wingtips) {
        const k = clamp((e.pull - 0.4) * 2.4, 0, 1) * clamp((1100 - d) / 300, 0, 1), slim = e.kind === 'drone' ? 0.42 : 1;
        for (let s = 0; s < 8; s++) {          // (four soft lengths a side, each drawn out with the air into the next: three round ones were tufts of cotton)
          const T = A.wingtips[s & 1], o = s >> 1, f = 0.20 + 0.17 * o, j = Math.sin(now * 31 + s * 2.4 + e.orbit * 9), wet = clamp(0.62 + 0.38 * j + 0.3 * Math.sin(now * 7.3 + s + e.orbit), 0, 1), l = (4.3 - 0.75 * o) * slim;
          S.add(placeOf(_b.set(T.x * f, T.y * f + (0.42 - 0.08 * o) * slim, T.z * f + 1.2 * slim + 0.35 * j), e.quat, e.pos, _a), (1.7 - 0.26 * o) * (0.85 + 0.25 * wet) * slim, 0, 0, 0, 0.17 * k * wet, s * 0.37 + e.orbit + Math.floor(now * 13) * 0.21, 5, 1.0); S.streak(-e.fwd.x * l, -e.fwd.y * l, -e.fwd.z * l);
        }
      }
      // end foes
      // the engines, seen from behind: a dull glow in each pipe when cruising, white-hot with a flame out behind
      // when the burner is lit. Far off, one spark for the jet that keeps a pixel or so of size.
      const behind = clamp(0.25 + _b.subVectors(e.pos, cam).dot(e.fwd) / Math.max(d, 1), 0, 1), b = e.burn, glow = 0.55 + 0.45 * behind;
      if (d > 2600) { S.add(placeOf(A.nozzles[0], e.quat, e.pos, _a), clamp(d * 0.0016, 1.3, 14) * (1 + 0.5 * b), (5 + 9 * b) * behind, (1.9 + 4.5 * b) * behind, (0.45 + 2.2 * b) * behind, 0, 0, 0); }
      else for (const nz of A.nozzles) {
        if (e.pipe >= 0 && nz === A.nozzles[e.pipe]) continue;          // (that one is out)
        placeOf(nz, e.quat, e.pos, _a);
        // (close up a cruising engine is a dull glow down the pipe, not a sun: the full brightness is for the far-off spark)
        const dim = 0.3 + 0.7 * clamp((d - 200) / 1200, 0, 1), hot = b * (ball ? 1 : 0.7 * dim + 0.14), wide = ball ? 1.3 : 1.2 * dim - 0.16;          // (by day, close up, the fire in the pipe and not a ball of light round it)
        S.add(_a, Math.max(R * (1.5 + wide * b), d * 0.0016), (5 * dim + 9 * hot) * behind, (1.9 * dim + 5.4 * hot) * behind, (0.45 * dim + 3 * hot) * behind, 0, 0, 0);
        // (a better flame, if somebody has given one: see setPlume. It takes the place of the three puffs.)
        if (b >= 0.02 && this.plume && d < this.plumeReach && this.plume.add(_m.compose(_a, e.quat, _s.setScalar(R)), this._fire(b, e.orbit)) !== false) continue;
        if (b < 0.06) continue;
        for (let j = 1; j <= 3; j++) {          // the flame: three puffs, each smaller and redder than the last
          _b.copy(_a).addScaledVector(e.fwd, -R * 2.1 * j * (0.5 + 0.6 * b));
          S.add(_b, R * (1.9 - 0.36 * j) * (0.75 + 0.1 * Math.sin(now * 43 + j + e.orbit)), (11 - 2.6 * j) * b * glow, (4.6 - 1.3 * j) * b * glow, (2 - 0.6 * j) * b * glow, 0, 0, 0);
        }
      }
      // The sun on it: a spark off the glass from most sides, dim, and as it rolls a flash off the flat of a wing or its side. That is how one is found by eye half a mile off, long before
      // there is a shape. Asked of the sums, not of the paint: at that distance its polish is a tenth of one point of the picture (round 23)
      if (d > 220 && d < 7000) glint(this, S, e, d, cam);
      // with the sun low or down, its lights: red on the left wingtip, green on the right, a white flash on the fin
      // (they give its bank away, and are the only way to see it at night)
      if (dusk && d < 5000 && A.wingtips) {
        const sz = Math.max(0.3, d * 0.0013);
        S.add(placeOf(A.wingtips[0], e.quat, e.pos, _a), sz, 0.6, 7, 1.6, 0, 0, 0);
        S.add(placeOf(A.wingtips[1], e.quat, e.pos, _a), sz, 8, 0.7, 0.5, 0, 0, 0);
        const top = A.finTop ?? A.finTops?.[0];
        if (top && (now * 0.9 + e.orbit * 0.37) % 1 < 0.08) S.add(placeOf(top, e.quat, e.pos, _a), sz * 1.6, 14, 14, 14, 0, 0, 0);
      }
      // one that is nearly done for burns along its back, the fire drawn out behind it; one trailing black smoke only flickers
      if (e.trailLv >= 2) {
        const w = clamp(e.size, 0.6, 1.8), hot = e.trailLv >= 3, k = hot ? 1 : 0.55 * (Math.sin(now * 13 + e.orbit * 5) > 0.1 ? 1 : 0.25);
        if (e.pipe >= 0) placeOf(A.nozzles[e.pipe], e.quat, e.pos, _a); else placeOf(A.nozzles[0], e.quat, e.pos, _a).lerp(e.pos, 0.45).addScaledVector(_y.set(0, 1, 0).applyQuaternion(e.quat), 0.5 * w);
        S.add(_a, Math.max((hot ? 2.5 : 1.7) * w, d * 0.0014), 10 * k, 2.8 * k, 0.35 * k, 0.4 * k, 2 + (now * 0.9 + e.orbit) % 0.95, 2, 0.12);
        if (hot && d < 3500) { _a.addScaledVector(e.fwd, -3.6 * w); S.add(_a, (1.9 + 0.35 * Math.sin(now * 37 + e.orbit)) * w, 8, 2.7, 0.3, 0.5, flick + 1, 1, 0.14); const l = 2.4 * w; S.streak(-e.fwd.x * l, -e.fwd.y * l, -e.fwd.z * l); }
      }
    }
  }
  // The puffs, flashes and sparks. Every kind works out its size and colour in plain numbers and there is one call to
  // draw them all: numbers handed to a call that is not folded into this one are each made into an object first, and
  // that was most of the garbage the whole game made (round 10: 36 KB a frame).
  // (a flash and its glare are dimmed close to the camera: a hit on the player's own jet goes off beside it, and
  // for a third of a second there was nothing to see but white)
  _drawParts(S, cam, now) {
    // (what is outside the picture is not laid out: more than half of it all in a fight. `far`: the distance squared, `deep`: along the way one looks)
    const P = this.parts, ex = S.ex, ey = S.ey, ez = S.ez, fx = S.fx, fy = S.fy, fz = S.fz, wide = S.wide, least = S.least, spare = this.world?.spare ?? 0, cut = CUT[spare], most = LAID[spare]; let laid = 0, crowd = 0;
    const O = this.player.pos, ox = O.x - ex, oy = O.y - ey, oz = O.z - ez, own = ox * fx + oy * fy + oz * fz, ownSide = Math.sqrt(Math.max(0, ox * ox + oy * oy + oz * oz - own * own)) + 9;
    const keep = this.keep = Math.min(1, this.keep + 0.08, Math.max((this.keep ?? 1) - 0.3, ROOM[spare] / Math.max(this.crowd, 0.01)));
    // (the bursts and spurts of fire first, the furthest first: laid as they lay in the pool, the spurts of a wreck that had flown on beyond its own ball were painted over the middle of it: from astern every kill was a ring round a black hole. Round 26)
    const Q = this.fires ??= []; let q = 0;
    for (let i = 0; i < P.length; i++) { const p = P[i]; if (!p.alive || !(p.kind === 'burst' || (p.kind === 'boil' && p.puff !== 1 && PICTURES.burst))) continue; const x = p.pos.x - ex, y = p.pos.y - ey, z = p.pos.z - ez; p.away = x * x + y * y + z * z; let k = q++; while (k > 0 && Q[k - 1].away < p.away) { Q[k] = Q[k - 1]; k--; } Q[k] = p; }
    for (let i = 0; i < q; i++) crowd += this._drawBurst(S, Q[i]);
    for (let i = 0; i < P.length; i++) {
      const p = P[i];
      if (!p.alive || p.kind === 'burst' || (p.kind === 'boil' && p.puff !== 1 && PICTURES.burst)) continue;
      const t = p.age / p.life, grow = p.kind === 'flash' ? t : p.kind === 'soot' ? (p.age < 1.6 ? 0.55 * p.age * (3.2 - p.age) / 2.56 : 0.55) + 0.45 * t : 1 - (1 - t) * (1 - t), size = p.s0 + (p.s1 - p.s0) * grow;
      const x = p.pos.x - ex, y = p.pos.y - ey, z = p.pos.z - ez, deep = x * fx + y * fy + z * fz, side = deep * wide + size * 1.6 + 30, far = x * x + y * y + z * z;
      if (side <= 0 || far - deep * deep > side * side) continue;
      let w = size, r = 0, g = 0, b = 0, sm = 0, sd = p.seed, rag = 1, sh = 1;          // (rag: what kind of puff, see Sprites in effects.js. 2: rolling smoke, with fire in it if it glows; 5: soft)
      if (p.kind === 'flash') {
        // (a gun's hit has its stretch, p.rx: from further off it is wider and brighter, or he does not see that he hits, twice as wide at 400 m as beside it. As far as the eye is off, and not as he is: in a film of it close by, hits from 400 m were white balls three metres wide)
        const away = Math.sqrt(far), hit = p.rx !== 0, k = (1 - t) * (1 - t) * clamp(away / (size * 3), 0.15, 1) * (hit ? 0.4 + 0.6 * clamp(away / 120, 0, 1) : 1);
        r = 34 * k; g = 25 * k; b = 12 * k; rag = 0; sh = 1.4; w = Math.max(hit ? size * (1 + clamp((away - 80) / 300, 0, 1.4)) : size, away * 0.0042);
      }          // (sh over 1.2: held back after dark, when the eye is open wide: it was a white disc)
      else if (p.kind === 'fire') { const k = Math.pow(1 - t, 1.8); r = 10 * k; g = 2.5 * k; b = 0.28 * k; sm = 0.8 * Math.min(1, t * 2.2) * (1 - t * t); sh = 0.13; rag = 2; }
      else if (p.kind === 'smoke') { sm = 0.7 * Math.min(1, t * 5) * Math.pow(1 - t, 1.1); sh = 0.36; rag = 2; }
      else if (p.kind === 'flak') { sm = 0.95 * Math.min(1, t * 9) * Math.pow(1 - t, 0.9); sh = 0.1; rag = 2; const h = Math.max(0, 1 - p.age * 5); r = 13 * h; g = 5.5 * h; b = 1.2 * h; }
      else if (p.kind === 'boil') {
        // hot for the first half, then smoke: it blackens from the outside in, churning as it goes (the seed creeps)
        const h = Math.pow(Math.max(0, 1 - t / 0.56), 1.25), ember = Math.max(0, 1 - t / 0.8) * 0.7;
        const core = 13 * Math.exp(-p.age * 14);          // (white and yellow for a tenth of a second)
        r = 14 * h + 1.1 * ember + core; g = 3.6 * h * h + 2.3 * h + 0.36 * ember + core * 0.72; b = 1.1 * h * h * h + core * 0.34; sm = 0.98 * Math.min(1, 0.3 + t * 3.6) * Math.pow(1 - t, p.puff === 1 ? 0.4 : 0.7); sd = turned(p.seed, p.age * 0.05); sh = 0.08 + 0.045 * t; rag = 2 + 0.48 * clamp((t - (p.puff === 1 ? 0.6 : 0.35)) * 2, 0, 1);
      }
      else if (p.kind === 'soot') {          // (lit from inside while the fire beside it burns)
        const h = p.puff ? 0 : Math.max(0, 1 - p.age * 1.4); r = 5 * h * h; g = 1.7 * h * h; b = 0.3 * h * h;          // (puff 1: what stays when the burst has thinned out: it comes up as that goes)
        sm = p.puff ? 0.74 * clamp((p.age - 1.6) * 0.42, 0, 1) * Math.pow(1 - t, 0.9) : (p.life > 10 ? 0.9 * Math.pow(1 - t, 1.15) : 0.96 * Math.pow(1 - t, 0.65)) * Math.min(1, p.age * 5); sd = turned(p.seed, p.age * 0.016); sh = ((p.puff ? 0.05 : 0.078) + (p.puff ? 0.07 : 0.12) * Math.min(1, p.age / 9)) * p.dark; rag = p.puff ? 0.9 : 2 + 0.48 * Math.min(1, p.age / 5);          // (rag, past 2: how old and soft it has gone)
      }
      else if (p.kind === 'finger') {
        const h = p.down ? 0 : Math.max(0, 1 - p.age * 1.9); r = 11 * h * h; g = 3.9 * h * h; b = 0.6 * h * h; sm = (p.down ? (PICTURES.burst ? 0.66 : 0.96) : 0.86) * Math.min(1, p.age * 14) * Math.pow(1 - t, p.down ? 0.7 : 1.1); sh = p.down ? 0.085 : 0.10; rag = p.down ? 4.4 : 4.1;
      }
      else if (p.kind === 'glare') { const near = Math.min(1, p.pos.distanceTo(cam) / (size * 2)), k = (1 - t) * (1 - t) * near * near; if (PICTURES.burst) w = size * 0.5; r = 4.2 * k; g = 1.8 * k; b = 0.35 * k; rag = 0; sh = 2; }          // (sh 2: a light that falls off from its middle, not a disc)
      else if (p.kind === 'ember') { const k = Math.pow(1 - t, 1.3) * clamp((p.age - 0.08) * 9, 0, 1); w = Math.max(size * 0.42, p.pos.distanceTo(cam) * 0.0010); r = 15 * k; g = 5 * k; b = 0.7 * k; rag = 0; sh = 1.3; }          // (round 26: a hot scrap, drawn out the way it goes: as little flames that stood upright they were a dozen candles in front of the smoke)
      else if (p.kind === 'bit') {
        const k = (1 - t * t) * clamp((p.age - 0.05) * 14, 0, 1); w = Math.max(size * 0.7, p.pos.distanceTo(cam) * 0.0017);          // (only the middle of a glow is bright: this is about a pixel. In the first moment they are inside the fire: seen through it they were drawn rays)
        const q = p.seed * 0.143; r = (3 + 11 * q * q * q) * k * Math.min(1, size * 2.2 / w); g = r * (0.40 - 0.16 * t); b = r * 0.075 * (1 - t); rag = 0;          // (yellow-hot, then orange, few of them as bright as the brightest: all alike they were confetti)
      }
      else if (p.kind === 'glint') { const q = p.seed * 0.143, k = (1 - t * t) * (0.25 + q * q); w = Math.max(size * 0.10, p.pos.distanceTo(cam) * 0.0010); r = 15 * k; g = 9 * k * (1 - 0.6 * t); b = 3.6 * k * (1 - t) * (1 - t); rag = 0; sh = 1.3; }          // (a hair of light: as wide as a hand it was a splinter of yellow glass)
      else if (p.kind === 'dust') { sm = 0.8 * Math.min(1, t * 9) * Math.pow(1 - t, 1.1); sd = turned(p.seed, p.age * 0.03); sh = 0.32; rag = 3; }
      else if (p.kind === 'foam') { sm = 0.62 * Math.min(1, t * 9) * Math.pow(1 - t, 1.0); sh = 0.9; rag = 5; }
      else if (p.kind === 'spout') { sm = 0.94 * Math.min(1, t * 9) * Math.pow(1 - t, 0.7); sh = 0.92; rag = 4; }
      else if (p.kind === 'clod') { sm = 0.95 * (1 - t * t * t); w = size * 0.36; rag = 3; sh = 0.14; }
      else if (p.kind === 'puff' || p.kind === 'wake') { sm = 0.4 * Math.min(1, t * 8) * Math.pow(1 - t, 1.1); rag = 5; }
      else if (p.kind === 'flare') { const k = (1 - t * t) * (0.8 + 0.2 * Math.sin(this.now * 40 + p.seed)); w = 1.05 * Math.max(size, p.pos.distanceTo(cam) * 0.003); r = 30 * k; g = 21 * k; b = 11 * k; rag = 0; sh = 2; S.add(p.pos, w * 4.6, 1.7 * k, 0.85 * k, 0.26 * k, 0, sd, 0, 2); }          // (a small white point, and round it a wide dim glow: in one it was a white disc with an edge)
      else if (p.kind === 'spark') { const k = 1 - t; r = 30 * k; g = 20 * k; b = 8 * k; rag = 0; }
      else if (p.kind === 'wreck') { r = 14; g = 4.6; b = 0.8; sm = 0.5; sh = 0.12; rag = 2; sd = turned(p.seed, p.age * 0.9 % 0.95); }
      if (r < 0.5) {
        if (r + sm < 0.03 || size < deep * least) continue;          // (gone, but for its name; or smoke less than two points across)
      } else if (rag === 0 && r < 0.6 && far < size * size) continue;
      // smoke and fire the eye is about to go into thin out, and what it is all but inside of is not drawn: each such puff painted the whole picture
      // over, seventeen times in one frame for a jet that flew on through the bomber it had just shot down (tools/weaponthrough.node.mjs)
      if (rag > 0 && size > 3 && far < size * size * 2.9) { const k = (Math.sqrt(far) / size - 0.75) * 1.05; if (k < 0.05) continue; r *= k; g *= k; b *= k; sm *= k; }
      // (and where many large ones lie over one another only some are drawn, always the same ones, each fading in or out: five hide as much as twenty)
      if (rag > 0 && w * w > 0.03 * far) {
        const q = w * w / far; crowd += Math.min(1, 1.95 * q);
        if (keep < 1) { const k = 1 - Math.min(1, (q - 0.03) * 14) * (1 - clamp((keep * 1.25 - p.seed / 7) * 4, 0, 1)); if (k < 0.05) continue; r *= k; g *= k; b *= k; sm *= k; }
      }
      if (sm > 0 && r < 0.02) {      // smoke alone: its last wisp, large and all but clear, is let go; and of puffs that fill the picture one over another only so many are laid (SMOOTH, round 13)
        laid += Math.min(1, w * w / Math.max(far, 1));
        sm = (sm - cut) / (1 - cut) * Math.min(1, Math.max(0, (most - laid) * 0.5)); if (sm <= 0) continue;
      }
      if (sm > 0 && size > 3 && own > 0) { const near = Math.abs(deep - own); if (near < 11 && far - deep * deep < (size + ownSide) * (size + ownSide)) sm *= 0.3 + 0.7 * near / 11; }          // (it is a flat picture, and the own aircraft going through it was cut along a line: it thins out while he is in it)
      S.floor = p.floor; S.gx = p.gx; S.gz = p.gz;
      if (p.kind === 'finger') {          // (it leaves the ground behind, and what is drawn out thin lets the light through: from its beginning to its head for as long as it lived they were beams of a lamp)
        const l = 0.5 * (1 - clamp((p.age - 0.22) * 0.9, 0, 0.62)), long = Math.sqrt(p.rx * p.rx + p.ry * p.ry + p.rz * p.rz) * l * 2; sm *= Math.min(1, 4.5 * w / (long + 1)); if (sm < 0.03 && r < 0.02) continue;
        S.add(_g.set(p.pos.x - p.rx * l, p.pos.y - p.ry * l, p.pos.z - p.rz * l), w, r, g, b, sm, sd, rag, sh); S.streak(p.rx * l, p.ry * l, p.rz * l); continue;
      }
      S.add(p.pos, w, r, g, b, sm, sd, rag, sh);
      if (p.kind === 'clod') { const a = p.age * (5 + p.seed) + p.seed * 9, l = size * 0.55; S.streak(Math.cos(a) * l, Math.sin(a) * l, Math.sin(a * 0.7) * l * 0.6); }          // (a piece that tumbles, now long and now short: round ones were black discs before the stars)
      else if (p.kind === 'boil') { if (p.down) S.streak(0, w * 0.55, 0); }
      else if (p.kind === 'dust') S.streak(p.vel.x * 0.16, p.vel.y * 0.16, p.vel.z * 0.16);          // (thrown out along the ground)
      else if (p.kind === 'ember') S.streak(p.vel.x * 0.013, p.vel.y * 0.013, p.vel.z * 0.013);
      else if (p.kind === 'bit') S.streak(p.vel.x * 0.026, p.vel.y * 0.026, p.vel.z * 0.026);
      else if (p.kind === 'wake' || (p.kind === 'flash' && p.rx !== 0)) S.streak(p.rx, p.ry, p.rz);
      else if (p.kind === 'spout') S.streak(0, size * (0.6 + 0.45 * Math.min(2, p.age)), 0);          // (a column, drawn up as it climbs: it came apart into balls)
      else if (p.kind === 'glint') { const l = 0.0095 * (1 - 0.5 * t), back = Math.exp(2.2 * p.age) - 1; S.streak((p.rx - p.vel.x * back) * l, (p.ry - p.vel.y * back) * l, (p.rz - p.vel.z * back) * l); }          // (as long as it goes in a sixtieth of a second, along the way it goes from what it came off: out at first, then swept back as the air takes hold of it)
    }
    this.crowd = crowd; S.floor = S.gx = S.gz = 0;
  }

  // Water thrown up: up in no time, hanging, and down again as a curtain. s0: how high it goes, s1: how wide; its foot stays in the sea
  _drawWater(S, p) {
    const h = p.s0 * 0.5, w = Math.min(p.s1 * 0.5, h * 0.98), y = p.floor + h * 0.97, x = p.pos.x - S.ex, q = y - S.ey, z = p.pos.z - S.ez, deep = x * S.fx + q * S.fy + z * S.fz, side = deep * S.wide + h * 1.5 + 30, far = x * x + q * q + z * z; if (side <= 0 || far - deep * deep > side * side || w < deep * S.least) return 0;
    const near = clamp((Math.sqrt(far) / h - 0.35) * 1.6, 0, 1); if (near < 0.04) return 0;
    S.floor = p.floor - w * 0.13; S.gx = p.gx; S.gz = p.gz;          // (it stands in the water: hardly any fading at its foot)
    S.add(go3.set(p.pos.x, y, p.pos.z), w, -1, WATER + 9 * Math.min(0.999, Math.pow(p.age / p.life, 0.8)), w, near, p.seed, 6, 0.9); S.streak(0, h - w, 0); return Math.min(1, w * w / far);
  }
  // Water thrown up out of the sea, k times the usual: a great torn column, and a lower, wider one at its foot
  _geyser(pos, k) {
    if (!PICTURES.burst) { for (let i = 0; i < 3; i++) this._spawn('spout', pos, rnd(6), (28 + i * 11) * Math.sqrt(k), rnd(6), 2.2 + i * 0.3, 9 * k, (27 - i * 3) * k); return; }
    for (let i = 0; i < 2; i++) { const r = Math.sqrt(k), h = (i ? 34 : 72) * k, p = this._spawn('burst', pos, 0, 0, 0, (i ? 2.6 : 3.9) * r, h * (0.9 + 0.25 * Math.random()), h * (i ? 0.88 : 0.66)); if (p) { p.wet = true; p.pos.y = 4; if (i) p.pos.x += rnd(5 * k); } }
  }

  // One burst: which of its pictures, how wide that is, how brightly it burns; from three seconds on it goes in rags. (Close to the eye it thins out, as smoke does, and it hides
  // what the crowd of puffs would.)
  _drawBurst(S, p) {
    if (p.wet) return this._drawWater(S, p);
    // (a spurt of fire, 'boil', is the first two seconds of one, small, in the time it has)
    const spurt = p.kind === 'boil', t = spurt ? p.age / p.life * 2.6 : p.age * p.puff + (p.down ? 0.85 : 0), end = spurt ? 2.6 : (p.life - 0.3) * p.puff; if (t < 0) return 0;
    let dx = p.rx, dy = p.ry, dz = p.rz; if (spurt) { const v = p.vel, l = 1 / (Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z) + 1); dx = v.x * l; dy = v.y * l; dz = v.z * l; }
    const f = frameAt(t), B = burstAt(f), big = (spurt ? p.s1 / 14 : p.s0) * (t > BURST_LAST ? 1 + 0.05 * (t - BURST_LAST) : 1), w = B.box * big, more = (B.long - B.box) * big, on = B.mid * big;
    const x = p.pos.x + dx * on - S.ex, y = p.pos.y + dy * on - S.ey, z = p.pos.z + dz * on - S.ez, deep = x * S.fx + y * S.fy + z * S.fz, side = deep * S.wide + (w + more) * 1.5 + 30, far = x * x + y * y + z * z;
    if (side <= 0 || far - deep * deep > side * side || w < deep * S.least) return 0;
    const near = clamp((Math.sqrt(far) / w - 0.5) * 0.85, 0, 1) * (p.s1 === 0 && w * w > 0.03 * far ? Math.max(0, this.keep * 1.3 - 0.3) : 1), from = spurt ? 1 : 2.6, out = clamp(1 - (t - from) / (end - from), 0, 1); if (near < 0.04 || out <= 0) return 0;
    S.floor = p.floor; S.gx = p.gx; S.gz = p.gz;
    // (it burns less fiercely as it opens: white-yellow at first, orange after a quarter of a second)
    S.add(go3.set(x + S.ex, y + S.ey, z + S.ez), w, t < 2.6 ? near * (p.down ? 0.9 * Math.exp(-p.age * 6) : 0.52 + 0.8 * Math.exp(-t * 10)) : 0, f + 64 * Math.round(255 * clamp((p.age - 1.2) / 6, 0, 1)), w, Math.pow(out, 0.8) * near, p.seed, 6, p.down ? 0.045 + 0.022 * Math.min(6, p.age) : 0.06 + 0.007 * Math.min(4.5, t)); S.streak(dx * more, dy * more, dz * more); return Math.min(1, w * w / far);
  }

  // Lay out this frame's jets, missiles, smoke and glows for drawing.
  prepare(camera) {
    // Each jet is drawn from its own kind's shape at its true size: the close shape near the camera, the far-off
    // one (a tenth of the triangles) beyond `farAt` metres for a fighter, further for a bigger kind. A jet that
    // has been shot down is still drawn, scorched, until it breaks up.
    // (For the first few frames every mesh is left in the picture, empty, so the graphics card builds its shader
    // then, on the title screen, and not in the middle of a fight when the first of its kind turns up.)
    const eye = camera.position, now = this.now, warm = (this.laid = (this.laid ?? 0) + 1) < 6;
    for (const m of this.jetMeshes) m.count = 0;
    this._layJets(eye, now);
    for (let k = 0, M = this.missiles; k < M.length; k++) {
      const m = M[k];
      if (!m.alive) continue;
      const mesh = this.mslMesh[m.shape] ?? this.mslMesh.short;
      mesh.setMatrixAt(mesh.count++, _m.compose(m.prox > 0 ? corkscrew(m, _a) : m.pos, attitude(m.dir, m.prox > 0 ? m.age * 9 : 0, m.right, _q), _one));
    }
    for (const m of this.jetMeshes) { m.visible = warm || m.count > 0; if (m.count) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }
    // the pieces of broken aircraft (each shrinks away at the very end of its time, so none pops out of the sky)
    const B = this.shards;
    B.begin();
    for (const b of this.bits) {
      if (!b.alive) continue;
      const left = Math.min(1, (b.life - b.age) / 0.4);
      B.add(b.pos, b.quat, left < 1 ? _s.copy(b.scale).multiplyScalar(Math.max(left, 0.01)) : b.scale, b.r, b.g, b.b);
    }
    B.finish(warm); this.chutes.draw(now, warm); this.ends.draw(warm, this.laid); this.scars.draw(now, warm);
    this.fleet.begin();
    for (let k = 0, E = this.enemies; k < E.length; k++) { const e = E[k]; if (e.ship && !e.site && (e.alive || e.sink > 0)) { this.fleet.add(e); this.fleet.spill.see(e, this.now); } else if (e.alive && e.k.id === 'skimmer') this.fleet.skims(e); }
    this.fleet.finish(this);
    this.outposts.begin();
    for (let k = 0, E = this.enemies; k < E.length; k++) { const e = E[k]; if (e.site && !e.fort && (e.alive || e.wreck)) this.outposts.add(e); }
    this.outposts.finish(this.player.pos);
    this.beamMesh.draw(this.beam, this.special, eye, now, warm);
    this.fortress.draw(camera, now);          // fortress: end fortress
    this.cruiser.draw(camera); this.submarine.draw(camera); this.hideout.draw(camera); this.station.draw(camera); this.carrier.draw(camera, now, warm); this.breakers.draw(now);          // foes: end foes

    const S = this.sprites;
    S.material.uniforms.uSunView.value.copy(this.world.shared.uSunDir.value).transformDirection(camera.matrixWorldInverse);
    S.begin(); S.look(camera, this.world.height || 500); this.fireLight.begin(camera.position);
    // engine and rocket glows keep a pixel or so of size however far off they are, so a distant jet still shows as a spark
    // (lights: the arsenal says, from the sky that is up: every sky but a clear noon. With nobody to say, a low sun.)
    const cam = camera.position, dusk = this.lights ?? this.world.shared.uSunDir.value.y < 0.3; stripLamps(this.jet.far, dusk);          // foes: end foes
   
    // (foes: against a noon sky a burner is a short pale spear with its bright knots; the long orange sheath is for dusk and night: by day, laid over blue, it came out pink)
    if (this.plume) { this.plume.begin(now, dusk ? 1 : 0.5); this.plumeDay = !dusk; const K = this.plume.mesh.material.uniforms?.uKind?.value, N = this.plumeNight ??= K?.clone(); if (K) { if (dusk) K.copy(N); else K.set(1.35, 0.06, 0, 0.38); } }
    this._drawJets(S, cam, now, dusk);
    this.ends.glow(S, cam, now); this.scars.glow(S, cam, now); surfaceFires(S, this, cam, now, 1);
    for (let k = 0, B = this.bits; k < B.length; k++) { const b = B[k]; if (b.alive && b.fire) S.add(b.pos, (1.6 + 1.2 * Math.sin(now * 23 + b.seed)) * Math.min(1, (b.scale.x + b.scale.y + b.scale.z) * 0.11), 8, 2.2, 0.28, 0.35, Math.floor(b.seed) + (now * 1.3 + b.seed) % 0.95, 2, 0.12); }          // (as large as what burns: a scrap no bigger than a door was a ring of fire five metres wide)
    for (let k = 0, M = this.missiles; k < M.length; k++) {
      const m = M[k];
      if (!m.alive || !m.lit) continue;          // (one still falling clear of its rail has not lit)
      const from = m.pos.distanceTo(cam);
      // (a bomb has no motor: a small lamp on its tail, blinking, so it can be watched all the way down)
      if (m.bomb) { if (now * 2.5 % 1 < 0.5) S.add(_a.copy(m.pos).addScaledVector(m.dir, -2), Math.max(0.35, from * 0.0026), 30, 9, 2, 0, 0, 0); continue; }
      (m.prox > 0 ? corkscrew(m, _a) : _a.copy(m.pos)).addScaledVector(m.dir, -(this.mslTail[m.shape] ?? 1.7));
      const kick = 1 + 1.6 * Math.min(1, from / 70) * Math.exp((m.litAt - now) * 5);          // (the motor flares as it catches: less for one just under the wing, where it was a white disc)
      // (round 21: from close by, which is riding behind it, the sprites were two pale balls. There it has the engines' own plume, a tongue of fire five metres long, and one small
      // hot spot in its throat: one more in a mesh that is there already)
      if (from < 60 && m.prox <= 0 && this.plume && m.shape !== 'rocket') {
        const catching = Math.exp((m.litAt - now) * 5), by = this.shave?.by === m && this.shave.slow < 1 ? 1.8 : 1, f =          // (by: the one that has just missed him, going by slowly: its fire is what he sees of it)
          this.fireMsl ??= { power: 1, reach: 1, flash: 0, length: 1, seed: 0 };
        f.reach = Math.min(1, (now - m.litAt) * 6 + 0.2); f.flash = catching * 0.6; f.length = (1.5 + 0.12 * Math.sin(now * 61 + k)) * (this.plumeDay ? 0.85 : 1) * by; f.seed = (k * 0.37) % 1;
        if (this.plume.add(_m.compose(_a, attitude(m.dir, 0, m.right, _q), _s.setScalar(0.19 * by)), f) !== false) {
          S.add(_a, (0.2 + 0.25 * catching) * by * by, 13, 8, 3.6, 0, 0, 0);
          // (by day a burner is a pale thing, and the plumes are told so; a rocket's fire is not. While one is this near they are all lit as at dusk, and more: the others are specks by then)
          if (this.plumeDay) { const U = this.plume.mesh.material.uniforms; if (U?.uKind && this.plumeNight) { U.uKind.value.copy(this.plumeNight); U.uGain.value = 1.5; U.uNoon.value = 0; } }
          continue;
        }
      }
      const by = Math.min(1, 0.3 + Math.max(0, from - 9) / 20);          // (from right beside it, riding behind it, a flame and not a white ball; as ever from 23 m on)
      S.add(_a, clamp(from * 0.0022, 0.55, 16) * kick * by, 30 * by, 17 * by, 6 * by, 0, 0, 0);
      if (from < 2500) { const l = (m.shape === 'rocket' ? 1.5 : 3.3) * kick * by * (0.85 + 0.15 * Math.sin(now * 71 + k)); S.add(_a.addScaledVector(m.dir, -l), 0.42 * Math.sqrt(kick) * (0.4 + 0.6 * by), 26 * by, 9.5 * by, 1.8 * by, 0, 0, 0); S.streak(m.dir.x * l, m.dir.y * l, m.dir.z * l); }
    }
    this.fortress.glow(S, cam, now);          // fortress: end fortress
    this.cruiser.glow(S, cam, now); this.submarine.glow(S, cam, now); this.hideout.glow(S, cam, now); this.station.glow(S, cam, now); this.carrier.glow(S, cam, now);          // foes: end foes
    // The gun: a flash at the muzzle with each round (no two the same size), a wider, dimmer glow with it that
    // lights the nose, and a barrel that glows dull red after a long burst and fades as it cools.
    this.gunFlash = 0;
    if (this.gunAt && !this.player.dead) {
      const big = this.gunWeight > 1.1 ? 1.45 : 1, heat = this.gunWarm ?? 0;
      placeOf(this.gunAt, this.flight.quat, this.player.pos, _a);
      if (now < this.flashT) {
        this.gunFlash = 1;
        S.add(_b.copy(_a).addScaledVector(this.player.fwd, 0.5 * big), (0.8 + 0.5 * ((this.flashN * 0.618) % 1)) * big, 26, 15, 5, 0, 0, 0);
        { const l = (0.9 + 0.9 * ((this.flashN * 0.381) % 1)) * big, F = this.player.fwd; S.add(_b.addScaledVector(F, 0.7 * l), 0.62 * big, 26, 12, 3.2, 0.1, this.flashN * 5, 1, 0.1); S.streak(F.x * l, F.y * l, F.z * l); }          // (and the tongue of burning powder that goes with it, never the same twice)
        S.add(_a, 4.4 * big, 3.4, 1.9, 0.6, 0, 0, 0);
      }
      if (heat > 0.15) { const h = (heat - 0.15) / 0.85; S.add(_a, 0.45 + 0.35 * h, 7 * h * h, 1.6 * h * h, 0.25 * h * h, 0, 0, 0); }
    }
    // (and a friend's gun: the same flash at its own muzzle, seen from wherever the player is)
    for (const f of this.friends) {
      if (!f.alive || !(now < f.flashT)) continue;
      this._friendMuzzle(f, _a);
      S.add(_b.copy(_a).addScaledVector(f.fwd, 0.5), Math.max(1.3 + 0.6 * ((f.gunN * 0.618) % 1), _a.distanceTo(cam) * 0.004), 30, 19, 6.5, 0, 0, 0);
      S.add(_a, 4.4, 3.4, 1.9, 0.6, 0, 0, 0);
    }
    for (const e of this.enemies) if (e.ship && !e.site && e.alive) funnelSmoke(S, e, cam, now, this.ribbons.wind);          // foes: end foes
    this.trait?.glow(S, cam, now);          // (what the aircraft's trait lights up: src/traits.js)
    this._drawParts(S, cam, now); surfaceFires(S, this, cam, now, 2);          // (a depot's flames last: they stand in front of the smoke of its own blasts)
    S.finish(); this.fireLight.finish(this); this.scars.bodies.finish(this.scars.warm);
    if (this.plume) {
      this.plume.end();
      if (this.plumeNew > 0) { this.plumeNew--; this.plume.mesh.visible = true; }          // (drawn empty at first, so that its shader is built before it is needed)
    }
    this.ribbons.sun.copy(this.world.shared.uSunDir.value); this.trails.sun.copy(this.world.shared.uSunDir.value);
    this.ribbons.rebuild(camera.position, this.now, S);
    this.trails.rebuild(camera.position, this.now, S);
    this.tracers.rebuild(camera.position);
  }
}

// For the model viewer: one friendly aircraft as the fight draws it, in the friendly paint.
//   node /home/claude/run/tools/modelshot.mjs <worktree> src/combat.js:buildFriendPreview shots/x.png '{"args":["vg31"]}'
export function buildFriendPreview(id = FIRST_JET) {
  return new THREE.Mesh(friendShape(buildAircraft(id, { far: true })), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.25 }));
}
