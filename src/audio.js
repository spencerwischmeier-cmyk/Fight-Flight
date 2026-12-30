// Sound: the engine and the wind, weapons and explosions, warning tones, the radio, and the music.
// Everything goes through the Web Audio API. Continuous sounds (engine, wind, tones) are made here from
// noise and oscillators, so they can follow the throttle; one-shots and voices are recorded clips; the
// music plays from two ordinary audio elements wired into the same mix.
import { SFX, VOICE, MUSIC, WHO } from './sounds.js';
import { SoundStore, KEEP, SHOUTS, PACKS, packOf, packsFor, everywhere } from './sound-store.js';      // (what is held in memory, and what is let go)
import { SPEAKERS } from './mission-rivals.js';       // (the rivals' names, for the subtitles)
import { lowCall } from './flight.js';
import { Chatter } from './chatter.js';
import { game } from './game.js';
import { Conductor } from './conductor.js';           // (what the music ought to be doing, by how the fight goes)
import { Places } from './place-sound.js';            // (the airfield and the ship's deck, close by)
import { MAP } from './music-map.js';                 // (where the bars of every piece are)
// Who is speaking, as shown beside the words. sounds.js names the first three; the wingman (lines with
// who: 'wing', round 5) is "Ember Two" here until sounds.js says otherwise. A wingman is a radio voice like the
// controller's: keyed on and off with a click, its words on screen, and always the same pilot (no change of pitch).
const SPEAKER = { wing: 'Ember Two', drover: 'Drover One', ...SPEAKERS, ...WHO };       // (drover: the transports' captain in Mission 8)

const BASE = 'audio/';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (k = 1) => (Math.random() * 2 - 1) * k;
const WORLD = 65536, near = d => d - WORLD * Math.floor((d + WORLD / 2) / WORLD);      // a distance on a world that repeats, the short way round
const MUSIC_LEVEL = [0, 0.76, 1.45];         // off, quiet, loud (the owner, playing on his phone: "a little too low across the board"; it was 0.36 and 0.72; 0.68 and 1.3 before the fader after the limiter: as loud as then)
// ---- the plan of the mix (docs/SOUND.md has the table and how each number was measured: tools/mixlab.mjs)
// From the top: warnings, the radio, what strikes the jet, the player's own weapons, music, the engine, the air.
const MADE = 0.17, ENGINE = 0.9, FX = 0.5, TALK = 1;      // the engine's made layers; the recorded loops' desk; one-shots; the radio
// What sounds.js says of each clip is kept; these bring the clips to their places against each other (times its gain).
const TRIM = { gun: 2.3, gunHeavy: 4.5, launch: 1.15, hit: 1.6, hits: 1.9, graze: 0.9, flare: 1.9, shipGun: 3, missilePass: 2, flyby: 1.25, sonicBoom: 1.7, bigBoom: 1.35, strikeNear: 1.5,
  fuelBlast: 1.35, creak: 1.4, breath: 0.8, rattle: 2.2, brakeOut: 2.4, thunderFar: 1.3, thunderNear: 1.4, bombDrop: 1.6, burner: 1.5, burnerLight: 1.3, gearUp: 2, motorLight: 1.5,
  hullGroan: 1.6, beamStart: 1.5, skim: 1.15, medal: 1.2, buy: 2.2, gate: 3.2, gateFlat: 3.2, switch: 2.8, rockHit: 1.7, gates: 2.2, bayDoor: 1.5, gustFront: 1.5, wells: 2.2, splashBig: 1.7, iceFall: 1.6, tankDrop: 4.5, heliCrash: 1.7, touchDown: 2.3, gearDown: 1.15, boomFar: 2.8, 'ui-move': 2.4, 'ui-back': 2.8, tannoy: 1.7, tannoyGo: 1.8, tannoyHome: 2, crewShout: 1.3, crewCheer: 1.2, toolDrop: 1.4, truckBy: 1.6, flagRope: 3.2, farJet: 2.6, gullsNear: 1.3, domefall: 1.6, chainDrag: 2.4, catSteam: 2, catTrack: 2, wireBack: 1.1, deckShout: 1.1, shipHorn: 1.2,
  uiStart: 0.68, uiOpen: 2, uiNext: 1.15, uiLaunch: 2.2, uiStamp: 2.1, tableWake: 1.45, tableOff: 1.25, markFoe: 0.95, markFriend: 0.92, markGoal: 0.68, tableScan: 0.55, tableHit: 0.7, cloudIn: 1.7, snapTurn: 1.35, mineDrop: 2.5 };      // (the last two lines: the menus and the briefing table, through ui())
// What a phone's loudspeaker plays nothing of (all bass) can have a short bright one on top until there is a brighter take. [which, how much]
// (uiStart, markFoe and markGoal had one each until they were made again with their body where a phone can play it: round 20)
const TOP = {};
const TAP = ['uiStart', 'uiOpen'], MENUS = ['uiOpen', 'uiNext', 'uiLaunch', 'uiStamp'], TABLE = ['tableWake', 'tableOff', 'tableHum', 'tableScan', 'tableHit', 'tableDive', 'markFoe', 'markFriend', 'markGoal'];      // made ready while a menu, or a briefing, is up
const CLEAR = { 'brief-coldlight': 8, 'menu-harrow': 3, 'mist-smalllight': 3, 'dawn-longswell': 2 };      // decibels over 350 Hz: pieces that are mostly bass, of which a phone's loudspeaker gave 2 to 13 dB less than of the others
const FROM = {};      // seconds of a recording to leave out in front, where the bang is wanted now and the recording takes its time (none at present: the seat was made again)
const WITH = { fuelBlast: ['boomA', 0.9], bigBoom: ['boomA', 0.8] };      // all of it too low for a phone's loudspeaker to play: a crack goes on top
const ECHOED = new Set(['burner', 'burnerLight', 'gun', 'sonicBoom']);
const SLAB = 7.5;                           // metres from one joint of the runway to the next (src/base-ground.js)
const LOOP = { inside: 0.85, outside: 0.62, burner: 1.15, wind: 0.95, rain: 0.8, storm: 2.2, fortress: 2.2, falls: 1, cloud: 1.35, roll: 1, rotor: 3.4, cold: 1.15, cabinAir: 0.6, shudder: 1, tear: 0.8, spray: 0.9, hangar: 0.7, gorge: 0.8, sand: 1.5, flares: 1.2, dunes: 0.8, ridge: 0.9, alp: 0.8, yard: 0.8, step: 1.4, ropeway: 0.9, blizzard: 1.2, halt: 0.8, quarry: 0.8, walk: 0.8, cityDay: 0.9, cityNight: 0.9, downpour: 1.1, crowd: 1.1, highWind: 0.8, fogHarbor: 0.9, needle: 1.3, crown: 2, cord: 1, crawler: 1.1, dustWall: 2.2, power: 0.8, flakFar: 0.9, tornado: 2.2, line: 1, autumn: 0.8, payroll: 1.5, countTick: 1, countFast: 1.4, countHall: 1.1, oldCity: 0.8, paper: 1, bigFight: 1, overtime: 0.8, lava: 1.1, lake: 1.1, steam: 1, ash: 1, mount: 1.2, curtain: 1.6, foundry: 0.8, quay: 0.8, holm: 0.9, bellows: 2, tongue: 2.2, lump: 1.6, jungle: 0.8, jungleNight: 0.8, frogs: 0.7, greatFall: 2, market: 0.8, flood: 2, hall: 0.36, table: 0.32, roof: 0.8 };      // the recorded loops against each other
// How far each thing steps back: [music, engine and air, one-shots] while a voice speaks, while a missile
// is coming in, both at once, and while the cockpit's own voice speaks. Down in a twentieth of a second; held a moment
// after the last word, then up over a second or so, so that a string of lines is one step back and not a pumping.
// (the music steps back less since the evening of Dec 27: the owner, flying: "a little too low")
const STEP = { none: [1, 1, 1], talk: [0.46, 0.46, 0.9], alarm: [0.59, 0.55, 1], both: [0.43, 0.39, 0.9], cockpit: [0.44, 0.39, 0.7] };
const GIVEWAY = 0.4;                          // the radio, for exactly as long as the cockpit's own voice speaks
const UNDER = 0.6;                            // and an ordinary line while a missile is on its way: the alarm was 3 dB under a call's words (round 22), now it is over them. Not the lines that say so themselves (urgency 7 and more)
const DOWN = 0.05, UP = 0.45, HOLD = 0.45;
// How the flying's music sounds in each of the conductor's states: [loudness, how much of its top is left (Hz), what is added over 2.5 kHz (dB)].
// 'fight' is the piece untouched: the owner once found the music too low, so nothing here takes from it while anybody is near.
// (and once more on Dec 27, flying: 2 dB up for all of it, and the engines near 1 dB down, and while it rests it keeps its middle and is only a little further off: cut at 1600 Hz a phone's loudspeaker played next to nothing of it)
const TOWN = ['cityDay', 'cityNight', 'downpour', 'crowd', 'highWind', 'fogHarbor', 'needle', 'crown', 'cord', 'crawler', 'dustWall', 'power'];      // (Halcyon's, the same way)
const PLAINS = ['flakFar', 'tornado', 'line', 'autumn', 'payroll', 'countTick', 'countFast', 'countHall', 'oldCity', 'paper', 'bigFight', 'overtime'];      // (the Charterlands', the same way)
const FIRES = ['lava', 'lake', 'steam', 'ash', 'mount', 'curtain', 'foundry', 'quay', 'holm', 'bellows', 'tongue', 'lump'];      // (the loops of Smokeholm, by their names in `scenery.heard`)
const HEAT = { fight: [1.28, 20000, 0], lift: [1.42, 20000, 2.5], rest: [1.1, 5500, 0], still: [1.1, 5500, 0] };
const AFTER = { boss: 1, storm: 1, north: 1, dawn: 1, desert: 1 };      // moods with one piece only: when it has run out a fight's piece follows, then it again (a duel plays its own over and over, a low run rests and begins again)
const SILENCE = 'data:audio/wav;base64,' + btoa('RIFF' + '\x44\x03\0\0' + 'WAVEfmt ' + '\x10\0\0\0\x01\0\x01\0\x40\x1f\0\0\x40\x1f\0\0\x01\0\x08\0' + 'data' + '\x20\x03\0\0' + '\x80'.repeat(800));      // (a tenth of a second of nothing: what the spare deck plays at the first tap, so that code may start it later)
// Ten engines out of seven recordings (round 12): what sort of engine this is, by what the hangar says of the aircraft, and what
// is done to the recordings for it. loop: their pitch; hz, db, q: the note that stands out of the roar; whine and high: how much of the
// turbine's own tone is heard, and how high; flutter: [how deep, how many a second], the growl of a big engine; level: brings all
// six to the same loudness (measured: tools/enginelab.mjs). light: how the burner catches, one row for each bang: [seconds after, pitch, how loud].
export const ENGINES = {
  even: { loop: 1, hz: 700, db: 0, q: 0.8, whine: 1, high: 1, flutter: [0, 20], level: 1, light: [[0, 1, 0.9], [0.05, 1.06, 0.45]] },              // two modern engines, nothing out of the way
  growl: { loop: 0.8, hz: 400, db: 7, q: 0.9, whine: 0.3, high: 0.8, flutter: [0.3, 24], level: 0.76, light: [[0, 0.74, 1.1], [0.17, 0.8, 1]] },       // two great heavy ones, which light one after the other
  howl: { loop: 0.92, hz: 820, db: 8, q: 1.6, whine: 0.9, high: 0.9, flutter: [0.16, 31], level: 0.84, light: [[0, 0.9, 1], [0.08, 0.96, 0.8]] },      // two old ones made for speed
  sing: { loop: 1.06, hz: 1500, db: 6, q: 1.1, whine: 2.2, high: 1.15, flutter: [0, 20], level: 0.82, light: [[0, 1.16, 1]] },                          // a single small one: high and thin
  rasp: { loop: 0.98, hz: 1150, db: 6, q: 1.3, whine: 2.4, high: 0.75, flutter: [0.28, 43], level: 1, light: [[0, 0.88, 0.8], [0.24, 1.1, 0.5]] },  // an early turbojet: rough, and it coughs
  propfan: { dry: true, loop: 0.86, hz: 300, db: 5, q: 0.9, whine: 0.35, high: 0.7, flutter: [0.2, 13], level: 0.88, light: [[0, 0.8, 0.5]] },                     // two rings of curved blades: what is heard is their hum (_fan), the engine only behind it (dry: nothing burns behind it, so no burner is heard and little of a jet's roar)
  whistle: { loop: 1.1, hz: 2900, db: 9, q: 2.2, whine: 5, high: 1.3, flutter: [0, 20], level: 0.84, light: [[0, 1.24, 0.6], [0.04, 1.3, 0.5]] },     // nozzles that move: the turbine sings over its own roar
};
export function characterOf(a, more) {
  if (ENGINES[a?.voice]) return a.voice;
  const f = a?.fly ?? {};
  return earlyJet(a, more) ? 'rasp' : f.vector ? 'whistle' : a?.engines === 1 ? 'sing' : (f.mass ?? 1) >= 1.2 ? 'growl' : a?.era === 'classic' ? 'howl' : 'even';
}
// Each rival's radio: [from Hz, to Hz, grit, how loud, the note that stands out]. Only the one in the air has a set.
const RADIO = {
  magpie: [620, 2500, 4.6, 0.44, 1750],           // a little old jet's: tinny
  tollgate: [260, 2100, 3.4, 0.58, 850],          // a big slow one's: a voice in a box
  wren: [430, 3100, 2.4, 0.56, 2100],             // clear, and the walls of the gorge answer (see _setFor)
  lamplighter: [230, 3700, 1.5, 0.85, 1300],     // close and quiet
  daybreak: [560, 3500, 2.6, 0.69, 2700],        // from very high up: thin and clean
  oldseven: [360, 2700, 3.8, 0.48, 1150],         // Ember's own set, worn out
  // (the second act's)
  evensong: [400, 2950, 2.9, 0.68, 1650],         // the other side's controller: a desk like Sundial's, further off, a room behind it
  courier: [640, 2600, 4.0, 0.52, 1900],          // a small jet's, tinny and close
  dispatch: [280, 3500, 1.5, 0.74, 1500],         // the traffic desk of Halcyon: a good old microphone, a room full of screens
  broker: [150, 4400, 0.7, 0.76, 1000],          // he pays for a clean line: close, warm, no crackle
  jaybird: [500, 3000, 2.8, 0.62, 2000],          // a small fast jet's
  barley: [430, 2350, 4.2, 0.62, 1050],          // an old farm set in a biscuit tin: narrow, and it buzzes
  fence: [300, 2500, 2.6, 0.72, 1250],           // a field telephone in a bunker
  comptroller: [130, 5200, 0.35, 0.74, 900],      // a clean office line: nothing on it but her
  commodore: [210, 2700, 1.9, 0.82, 900],         // a ship's bridge: low, and much room round it
};
const ROOM = { dispatch: [0.04, 0.14], fence: [0.03, 0.18], comptroller: [0.06, 0.1], wren: [0.13, 0.16], evensong: [0.052, 0.2], commodore: [0.075, 0.34] };      // what comes back of a voice: how late, how much (the gorge's walls, a room, a bridge of steel)
// Some takes came out of the studio louder or softer than their fellows: each of these is brought to within 2 dB of the middle of its speaker's (tools/cliplab.mjs voice), or of the effect's best take
const EVEN = { 'crewcheer-1': 3, 'tooldrop-1': 1.4, 'tooldrop-2': 2, 'tooldrop-3': 0.75, 'tooldrop-4': 2.1, 'flagrope-1': 1.3, 'tannoy-3': 1.15, 'crewshout-3': 1.25, 'flak-2': 2.2, 'flak-3': 3, 'graze-2': 2, 'rattle-2': 1.8, 'scrape-2': 1.7, 'boomfar-1': 1.5, 'debris-1': 1.6, 'bigboom-2': 1.5, 'boomb-2': 1.6, 'touchdown-2': 1.3,
  'mobjective-1a': 1.3, 'mobjective-2a': 1.5, 'm2armour-1a': 1.3, 'toclear-1a': 1.35, 'm9gap-1a': 1.35, 'chstreak1-1a': 1.3, 'chlow1-1a': 0.78, 'chstorm1-1a': 0.75, 'sbdown-1a': 0.62,
  'efox-1b': 1.35, 'e7leader-1a': 1.5, 'fwcapt3-1a': 1.25, 'e10down-1a': 1.35, 'prcold-1a': 1.35, 'wjoin-1a': 0.77, 'wattack-1a': 0.75, 'wcover-1a': 1.7, 'wflak-1a': 1.65, 'fwwing-1a': 1.4, 'wengage-1a': 1.35,
  'chthree2-1a': 0.77, 'chhome2-1a': 0.77, 'crwing2-1a': 0.6, 'chidle1-1a': 1.3, 'd8fire-1a': 1.7, 'chescort1-1a': 1.5, 'rvmagpiedown-1a': 1.3, 'rvmagpiein-1a': 1.3, 'rvtollgatein-1a': 0.77, 'rvwrenlast-1a': 1.25,
  'rvlamplighterlast-1a': 0.85, 'rvoldsevenhit-1a': 1.3,
  'a22think-1a': 1.6, 'a23rules-1a': 1.4, 'a25empty-1a': 1.35, 'a25end1-1a': 1.25, 'a22go-1a': 1.25, 'a23go-1a': 1.15, 'w25home-1a': 1.2, 'd24fire-1a': 1.55, 'd24aboard-1a': 1.4, 'd24down-1a': 1.4, 'v25gone-1a': 1.25, 'c23behind-1a': 1.6, 'c24lost-1a': 1.6, 'c25in-1a': 0.8 };
const SMALL = new Set(['eEngage', 'eLock', 'eHit', 'eDown', 'eFox', 'eTaunt', 'eFast', 'wFox', 'wNice', 'cloud', 'miss']);      // what is left out with the radio set to Less
// THE RADIO IN A FIGHT (round 23). It spoke 60% of the time, one line on the heels of another (tools/callwords.node.mjs): nobody listens to that. Three kinds of line now. What he must know (a
// missile, a hit, somebody behind him, the wave, the last one, whatever a mission or a call says) is always said. What is FUN is said while somebody has talked for less than a quarter of the last
// quarter minute, what is IDLE only when it has been quiet. And the lines of a fight begin no sooner than REST seconds after the last word, but for the warnings.
const REST = 1.5, FUN = 0.22, IDLE = 0.08;
const ALARMS = new Set(['bMissile', 'bLocked', 'bPullUp', 'bStall', 'bDamage', 'bNoFlares']);      // what the cockpit says that nobody may talk over
const ROOM_FOR = { kill: FUN, gunkill: FUN, eKill: FUN, eDown: FUN, eHome: FUN, eAceDown: FUN, driven: FUN }; for (const k of [...SMALL, 'evade', 'slow', 'engineout', 'eCover']) ROOM_FOR[k] ??= IDLE;      // how much talk each kind of line puts up with (roomFor)
const roomFor = key => ROOM_FOR[key] ?? (/^ch[A-Z]/.test(key) ? FUN : 9);
const TOLD = new Set(['hit', 'critical', 'last', 'clear', 'wave', 'flakOpen', 'back']), restFor = key => (TOLD.has(key) || roomFor(key) < 9 || /^c[A-Z]/.test(key) ? REST : 0);      // (a mission's people answer each other as they like)
// When several want to talk at once (the bug sweep): a line of the story (a mission's own, a boss's: nothing the radio says of itself in any flight) is one a listener misses if it never comes, and hears break off if
// somebody talks over it. So: (1) such a line with time to spare (asked with PATIENT seconds or more) that is still waiting when its time is up, behind somebody talking, is not thrown away at the very moment
// the radio falls silent: it has the turn after him, up to STRETCH seconds on; (2) the radio's own calls (a kill, a hit, even "missile": the cockpit says that itself, in its own voice) wait or go unsaid while a
// story line is talking or is about to (FLOOR), instead of cutting it off; (3) nobody at all is cut off in his last ALMOST seconds: the one in a hurry waits that long.
const PATIENT = 5, STRETCH = 5, FLOOR = 1.6, ALMOST = 1.3, CROWD = 8, story = key => restFor(key) === 0 && !ALARMS.has(key) && !/^(warn|down|six|evade|slow|engineout|start|kill|gunkill)$/.test(key) && !/^[be][A-Z]/.test(key);
const PASSING = new Set(['flyby', 'pass', 'missilePass', 'flybyHeavy']);      // recordings of something going by: where in each it is loudest is found when it loads
const SOUND = 330;                           // metres a second, for the pitch of what goes past, and for how late a far bang is
// How long a sound takes to get here (behind). True to life beyond a mile or so (three seconds at most: nobody would still know what it
// was), but a fight happens inside 700 m, and there a bang must go with its flash.
export const behind = d => { const k = clamp((d - 500) / 1500, 0, 1); return lerp(d / 1500, Math.min(d / SOUND, 3), k * k * (3 - 2 * k)); };
const NOW = new Set(['hits', 'launch', 'skim', 'enemyFlare', ...PASSING]);      // ...and these never wait: rounds seen to strike, a missile that is quicker than its own sound, and what is timed by _passes
const GONE = { src: null, gain: null };      // what play gives for a sound that is on its way
// The recorded loops (round 6): each is two sources that cross-fade over FADE seconds, the next one booked up to
// AHEAD seconds before it is due, on the sound chip's own clock (so a slow frame never leaves a gap).
const FADE = 0.3, AHEAD = 0.6;
const FADE_IN = Float32Array.from({ length: 17 }, (_, i) => Math.sin(i / 16 * Math.PI / 2));      // equal power: no dip half way
const FADE_OUT = Float32Array.from({ length: 17 }, (_, i) => Math.cos(i / 16 * Math.PI / 2));
// which recorded engine is heard from the seat: an early turbojet's, a small single's, or a twin's
// (is it an early jet? The hangar's own word for it decides when there is one, `era`: 'early', 'classic' or
// 'modern' (round 7). Without it: a cockpit with no head-up glass (`more.old`), a year, or what its kind is called.)
function earlyJet(a, more) {
  if (a?.era === 'early') return true;
  if (a?.era === 'classic' || a?.era === 'modern') return false;
  const words = `${a?.kind ?? ''} ${typeof a?.age === 'string' ? a.age : ''} ${a?.era ?? ''}`;
  const year = [a?.year, a?.age, a?.since].find(v => typeof v === 'number' && v > 1900);
  return !!(more?.old ?? a?.old ?? (year ? year < 1962 : /early|vintage|veteran|classic|first[- ]gen|turbojet/i.test(words)));
}
// (round 15: blades, and four engines, have recordings of their own once those are in src/sounds.js; until then the nearest kind)
const recorded = (key, or) => (SFX[key]?.files?.length ? key : or);
export function insideLoopFor(a, more) {
  if (a?.voice === 'propfan') return recorded('propfanLoop', 'engineSmallLoop');
  return earlyJet(a, more) ? 'engineOldLoop' : a?.engines === 1 ? 'engineSmallLoop' : 'engineLoop';
}
// ...and which is heard from outside, in the chase views (round 7): the same three kinds, recorded from behind
export function outsideLoopFor(a, more) {
  if (a?.voice === 'propfan') return recorded('propfanOutLoop', 'engineSmallOutLoop');
  if (a?.engines === 4) return recorded('quadOutLoop', 'engineOutLoop');
  return earlyJet(a, more) ? 'engineOldOutLoop' : a?.engines === 1 ? 'engineSmallOutLoop' : 'engineOutLoop';
}

// Two and a half seconds of hiss, the stuff of the engine, the wind and the wheels: 120,000 numbers, made while the title stands and not in the first tap (round 30)
let HISS = null;
const hiss = n => { if (!(HISS?.length >= n)) { HISS = new Float32Array(n); for (let i = 0; i < n; i++) HISS[i] = Math.random() * 2 - 1; } return HISS; };

// A soft-clipping curve for a WaveShaper: more drive, more grit.
function drive(k) {
  const n = 1024, c = new Float32Array(n), norm = Math.tanh(k);
  for (let i = 0; i < n; i++) c[i] = Math.tanh(k * (i / (n - 1) * 2 - 1)) / norm;
  return c;
}

// The one-shots' ceiling: untouched up to a half, then rounded over. What comes in was turned down by 1 / top on the
// way (a shaper only reads -1 to 1) and is turned up again here.
function ceiling(top) {
  const n = 2048, c = new Float32Array(n), knee = 0.45, room = 0.75;
  for (let i = 0; i < n; i++) { const x = (i / (n - 1) * 2 - 1) * top, a = Math.abs(x); c[i] = Math.sign(x) * (a < knee ? a : knee + room * Math.tanh((a - knee) / room)); }
  return c;
}

// where a recording is loudest, in seconds (looked at in steps of a hundredth)
function loudestAt(buf) {
  const d = buf.getChannelData(0), n = Math.floor(buf.sampleRate / 100); let best = 0, at = 0, run = 0;
  for (let i = 0; i + n <= d.length; i += n) { let e = 0; for (let j = i; j < i + n; j += 4) e += d[j] * d[j]; run = run * 0.8 + e; if (run > best) { best = run; at = i / buf.sampleRate; } }
  return at;
}

const FIRST = ['ui-move', 'ui-back', 'burnerLoop', 'windLoop', 'gearUp', 'burner', 'burnerLight', 'gun', 'launch', 'flare', 'hits', 'boomA', 'switch'];      // (see _load)
const LOUD = new Set(['fight', 'boss', 'storm', 'low', 'duel', 'home', 'north', 'dawn', 'mist', 'last']);      // the scenes that are flown, and play the flying's music

export class Sound {
  constructor({ store } = {}) {
    this.store = store;
    this.ctx = null;
    this.state = 'locked';             // locked (no tap yet) → loading → ready; 'none' if the browser has no Web Audio
    this.level = {
      music: clamp(parseInt(store?.get('music', '2') ?? '2', 10) || 0, 0, 2),
      effects: (store?.get('effects', '1') ?? '1') === '1',
      voices: (store?.get('voices', '1') ?? '1') === '1',
      chatter: (store?.get('chatter', 'full') ?? 'full') === 'less' ? 'less' : 'full',      // with the voices on: everybody talks, or only what matters is said
    };
    this.onSubtitle = null;            // (who, name, words) when a radio line starts, (null) when it ends
    this.onInterrupted = null;         // the phone has taken the sound for a call or the like, with the page still in sight
    this.scene = 'off';                // which music: off, title, fight, pause
    this.paused = false;
    this.clock = 0;                    // seconds of game sound, for cooldowns
    this.clips = new SoundStore({ decode: (bytes, dull) => this._decode(bytes, dull), onReady: (kind, file, buf) => { if (this.passing.has(file)) this.peaks.set(file, loudestAt(buf)); } });
    this.passing = new Set([...PASSING].flatMap(k => SFX[k]?.files ?? []));
    this.filled = 0;                   // how much of the last quarter minute somebody was talking (0 to 1)
    this.packs = [];                   // the missions' packs of lines held now (see _expect)
    this.cool = {};                    // line or effect name → when it may be used again
    this.last = {};                    // name → which take or line played last, so the next differs
    this.radio = { cur: null, queue: [], free: 0, gap: 0.3 };
    this.cockpit = { cur: null, queue: [], free: 0, gap: 0.15 };
    this.tone = { lock: 0, warn: 0, stall: 0, flip: false, wasLocked: false };
    this.gun = { next: 0, voice: null };
    this.ear = { x: 0, y: 0, z: 0, rx: 1, ry: 0, rz: 0 };
    this.sixT = 0; this.cloudT = 0; this.prevBoost = 0; this.wasHighG = false; this.boomAt = -1; this.engineAt = 0; this.idle = this.sunk = 1; this.afar = { at: -1, x: 0, y: 0, z: 0, d: 0, loud: 1, dull: 19000, bend: 1, front: 0 };
    // the engine's voice (setEngine gives each aircraft its own; these are the first jet's)
    this.voice = { engines: 2, pitch: 1, body: 1, rough: 1, beat: 1.497, whine: 1 };
    this.kind = ENGINES.even; this.kindName = 'even'; this.own = this.fast = 1;
    this.gPrev = 1; this.breathAt = 0; this.prevBrake = 0; this.prevBay = 0;
    this.step = 'none'; this.stepAt = 0;                    // how far things have stepped back for a voice or a warning (_duck)
    this.late = [];                                         // bangs whose sound is still on its way (_later)
    this.peaks = new Map(); this.movers = [];               // when each passing sound is loudest; the ones being followed across the sky
    this.loops = null; this.loopInside = 'engineLoop';      // the recorded loops under the engine voice (_loops)
    // the small talk (src/chatter.js): the least urgent lines there are, and only recorded ones
    this.chatter = new Chatter({ has: key => !!VOICE[key], level: () => this.level.chatter, say: (key, who, text) => this.say(key, { who, text, pri: 0.5, ttl: 1, every: 600 }) });
    this.air = { quiet: 0, alarm: false, hidden: false };
    this.places = new Places(this);
    this.trace = null;                 // tests set this to an array to see what was played
    document.addEventListener('visibilitychange', () => this._visible());
  }

  get buffers() { return this.clips.ready.sfx; }      // the effects ready to play
  get locked() { return !this.ctx || this.ctx.state !== 'running'; }
  _note(kind, name) { if (this.trace) this.trace.push(`${kind}:${name}`); }

  // Before the first tap: the bytes of what that tap and the next one play (some 25 KB), so that they are heard with it and not after a hundred others have come.
  first() { setTimeout(() => { if (!this.ctx) hiss(120000); }, 1500); for (const n of TAP) for (const f of SFX[n]?.files ?? []) this.clips.fetch('sfx', f).catch(() => { /* later, then */ }); }
  _soon(f) { setTimeout(f, 40); }      // (tools/soundchip.mjs, whose clock is stepped by hand, does it at once)
  // Browsers only let sound start from a tap, a click or a key press. Call this from inside one.
  unlock() {
    if (this.state === 'none') return;
    if (this.ctx) {
      if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); else { this.tries = 0; this._stopped(); }
      this._primeDecks();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { this.state = 'none'; return; }
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* older Safari */ }   // iPhone: sound even with the ringer switch off
    this.ctx = new AC({ latencyHint: 'interactive' });
    this._graph();
    this.ctx.resume().catch(() => {});
    this.ctx.addEventListener('statechange', () => {
      if (this.ctx.state === 'running') this._music();
      else if (this.ctx.state === 'interrupted' && !document.hidden) setTimeout(() => { if (this.ctx.state === 'interrupted') this.onInterrupted?.(); }, 400);      // (an iPhone's own word: a call is ringing, Siri listens, an alarm goes off)
    });
    this._primeDecks();
    this.state = 'loading';
    for (const n of TAP) for (const f of SFX[n]?.files ?? []) this.clips.warm('sfx', f);
    this._soon(() => this._load());      // (asked for once the picture that the tap led to is drawn: the asking alone was a third of the tap, 6 to 30 ms here)
    this._music();
  }

  // Every frame, paused or not, a look every two seconds: is the sound still there? An iPhone takes it away for a call, for Siri, for an alarm, and stops the music when headphones are pulled out;
  // it does not always give it back, and whoever plays with a controller never taps the screen, which used to be the only other way. (`ran`: it has been heard, so it may be started again without a tap.)
  rouse(now) {
    if (!this.ctx || now < (this.rousedAt ?? 0) || document.hidden) return; this.rousedAt = now + 2000;
    if (this.ctx.state === 'running') { this.ran = true; this._stopped(); } else if (this.ran) this.ctx.resume().catch(() => {});
  }
  // The piece that should be playing was playing and stands still, by nobody's order here: on with it (five times; then from the next tap)
  _stopped() {
    const d = this.deck?.[LOUD.has(this.scene) ? 'fight' : 'calm']; if (!d?.el.src) return;
    if (d.el.paused === false) { d.heard = d.track; this.tries = 0; return; }
    if (d.heard !== d.track || d.still || d.swapping || d.el.ended || this.turning || !this._wants(d === this.deck.fight ? 'fight' : 'calm') || (this.tries = (this.tries ?? 0) + 1) > 5) return;
    this._music();
  }

  // ---------------------------------------------------------------- the mixing desk
  _gain(v) { const g = this.ctx.createGain(); g.gain.value = v; return g; }
  _filter(type, f, q = 0.7) { const b = this.ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }

  _graph() {
    const c = this.ctx;
    this.master = this._gain(0.9);
    const lim = c.createDynamicsCompressor();          // keeps a pile-up of explosions from clipping
    lim.threshold.value = -5; lim.knee.value = 5;      // (raised with the music, or the limiter would press the music down for good)
    lim.ratio.value = 14; lim.attack.value = 0.003; lim.release.value = 0.22;
    this.out = this._gain(0.9);                         // (the limiter adds near 3 dB of its own, up to the very top: a small loudspeaker rattles there)
    this.master.connect(lim); lim.connect(this.out); this.out.connect(c.destination);
    this.limiter = lim;
    this.live = this._gain(1);                          // everything that stops while paused
    this.live.connect(this.master);
    this.effects = this._gain(this.level.effects ? 1 : 0);
    this.effects.connect(this.live);
    this.cabin = this._filter('lowpass', 19000, 0.3);   // closes down in cockpit view: the world heard through the canopy
    this.cabin.connect(this.effects);
    const toneCut = this._filter('lowpass', 4200, 0.5);
    toneCut.connect(this.effects);
    this.from = c.createStereoPanner ? c.createStereoPanner() : null;      // the missile alarm is heard from the side the missile is on
    // engine: what is heard from outside, through the canopy; seat: what is in here with the pilot (the recording made
    // from the seat, the air on the glass, the mask), which no canopy dulls
    this.bus = { engine: this._gain(ENGINE), seat: this._gain(ENGINE), fx: this._gain(FX), tone: this._gain(0.7), voice: this._gain(this.level.voices ? 1 : 0), music: this._gain(0) };
    this.talk = this._gain(TALK); this.talk.connect(this.bus.voice);      // the radio; the cockpit's own voice goes round it, and it steps back for that
    // One-shots go through a soft ceiling of their own: a blast gets thick and heavy there (and grows the overtones a
    // phone's loudspeaker can play) in place of leaning on the limiter, which would push the music down with every bang.
    const crush = c.createWaveShaper(); crush.curve = ceiling(1 / FX);
    this.bus.fx.connect(crush); this.fxOut = crush;
    this.bus.engine.connect(this.cabin); crush.connect(this.cabin); this.bus.seat.connect(this.effects);
    this.bus.tone.connect(toneCut); this.from?.connect(this.bus.tone);
    this.bus.voice.connect(this.master); this.bus.music.connect(this.master);
    const n = Math.floor(c.sampleRate * 2.5), buf = c.createBuffer(1, n, c.sampleRate);
    buf.getChannelData(0).set(hiss(n).subarray(0, n)); HISS = null;
    this.noise = buf;
    this._engine();
    this._loops();
    this._radioSets();
    this._decks();
  }

  _noiseSource() {
    const s = this.ctx.createBufferSource();
    s.buffer = this.noise; s.loop = true; s.start(0, Math.random() * 2);
    return s;
  }

  // ---------------------------------------------------------------- engine and wind
  _engine() {
    const c = this.ctx, E = this.eng = {}, src = this._noiseSource(), out = this._gain(MADE);
    out.connect(this.bus.engine);
    // exhaust roar: low noise that opens up with the throttle
    E.roarF = this._filter('lowpass', 300, 0.6); E.roar = this._gain(0);
    src.connect(E.roarF); E.roarF.connect(E.roar); E.roar.connect(out);
    // air rushing past: a band of hiss that rises with speed
    E.rushF = this._filter('bandpass', 1200, 0.45); E.rush = this._gain(0);
    src.connect(E.rushF); E.rushF.connect(E.rush); E.rush.connect(out);
    // afterburner: a harder, rasping layer
    E.burnF = this._filter('bandpass', 480, 0.7); E.burn = this._gain(0);
    const rasp = c.createWaveShaper(); rasp.curve = drive(3);
    const pre = this._gain(5);
    src.connect(E.burnF); E.burnF.connect(pre); pre.connect(rasp); rasp.connect(E.burn); E.burn.connect(out);
    // the turbine's whine: two close tones
    E.whineF = this._filter('lowpass', 5200, 0.5); E.whine = this._gain(0);
    E.o1 = c.createOscillator(); E.o1.type = 'sawtooth'; E.o2 = c.createOscillator(); E.o2.type = 'sawtooth';
    E.o1.connect(E.whineF); E.o2.connect(E.whineF); E.whineF.connect(E.whine); E.whine.connect(out);
    E.o1.start(); E.o2.start();
    // buffet in a stall or a hard turn: low rumble chopped a dozen times a second
    // (in a band a phone can play; it quickens as the stall comes nearer)
    E.buffetF = this._filter('bandpass', 330, 0.5); E.buffet = this._gain(0);
    const chop = this._gain(0.5), lfo = E.chop = c.createOscillator(), depth = this._gain(0.5);
    lfo.frequency.value = 10; lfo.connect(depth); depth.connect(chop.gain); lfo.start();
    src.connect(E.buffetF); E.buffetF.connect(chop); chop.connect(E.buffet); E.buffet.connect(out);
    E.joint = this._gain(0); lfo.connect(E.joint);                                       // (and the wheels' rumble over the runway's joints: _loops)
    // from the seat only: the hum of the instruments, and the pilot's own breath in the mask
    E.hum = this._gain(0); E.humO = c.createOscillator(); E.humO.type = 'triangle'; E.humO.frequency.value = 400;
    E.humO.connect(E.hum); E.hum.connect(this.bus.seat); E.humO.start();
    E.maskF = this._filter('bandpass', 1500, 0.8); E.mask = this._gain(0);
    src.connect(E.maskF); E.maskF.connect(E.mask); E.mask.connect(this.bus.seat);
  }

  // Recorded loops laid under the made engine voice, never in place of it: the engine as heard from the seat (one of
  // three, by the aircraft: insideLoopFor), the engine from behind for the chase views, the afterburner, and the air
  // over the canopy. They are MP3s, which never join end to start without a click, so nothing is played with
  // `loop = true`: each is two sources cross-fading over 0.3 s. They go through the engine's own bus, so they sit
  // under the Sound setting, duck under the radio and stop with the pause menu as the engine does.
  _loops() {
    const mk = name => ({ name, out: this._gain(0), cur: null, level: 0, heardAt: -9 });
    this.loops = { inside: mk(this.loopInside), outside: mk(this.loopOutside ?? 'engineOutLoop'), burner: mk('burnerLoop'), wind: mk('windLoop'),
      rain: mk('rainLoop'), storm: mk('stormLoop'), fortress: mk('fortressLoop'),      // (the weather, and the great engines of a flying fortress near by)
      falls: mk('waterfall') };                                                        // (falling water near by: silent until it is recorded and the scenery says how near)
    if (SFX.rideLoop) this.loops.ride = mk('rideLoop');      // (the motor of a missile he rides behind, ten metres off)
    // (asked for in docs/SOUND.md; each joins the desk by itself on the day it is in src/sounds.js, and costs nothing until then)
    for (const [k, name] of Object.entries({ cabinAir: 'cabinLoop', shudder: 'buffetLoop', tear: 'tearLoop', spray: 'sprayLoop', hangar: 'hangarLoop', gorge: 'gorgeLoop', sand: 'sandLoop', flares: 'flareLoop', dunes: 'dunesLoop', ridge: 'ridgeLoop', alp: 'alpLoop', yard: 'yardLoop', step: 'stepLoop', ropeway: 'ropewayLoop', blizzard: 'blizzardLoop', halt: 'haltLoop', quarry: 'quarryLoop', walk: 'snowWalk', train: 'trainLoop', tunnel: 'tunnelLoop', cityDay: 'cityDayLoop', cityNight: 'cityNightLoop', downpour: 'downpourLoop', crowd: 'crowdLoop', highWind: 'highWindLoop', fogHarbor: 'fogHarborLoop', needle: 'needleLoop', crown: 'crownLoop', cord: 'cordLoop', towing: 'towCableLoop', hush: 'hushLoop', crawler: 'crawlerLoop', dustWall: 'dustWallLoop', power: 'powerLoop', flakFar: 'flakFarLoop', tornado: 'tornadoLoop', line: 'lineLoop', autumn: 'autumnLoop', payroll: 'payrollLoop', countTick: 'countTick', countFast: 'countFast', countHall: 'countHall', oldCity: 'oldCityLoop', paper: 'paperLoop', bigFight: 'bigFightLoop', overtime: 'overtimeLoop', lava: 'lavaLoop', lake: 'lakeLoop', steam: 'steamLoop', ash: 'ashLoop', mount: 'mountainLoop', curtain: 'curtainLoop', foundry: 'foundryLoop', quay: 'quayLoop', holm: 'holmLoop', bellows: 'bellowsLoop', tongue: 'tongueLoop', lump: 'lumpLoop', jungle: 'jungleLoop', jungleNight: 'jungleNightLoop', frogs: 'frogsLoop', greatFall: 'greatFallLoop', market: 'marketLoop', flood: SFX.floodLoop ? 'floodLoop' : 'greatFallLoop', cloud: 'cloudLoop', roll: 'rollOut', cold: 'coldWind', rotor: 'rotorLoop', hall: 'hallNight', table: 'tableHum', roof: 'hallRain' })) if (SFX[name]) this.loops[k] = mk(name);
    for (const k in this.loops) { this.loops[k].trim = LOOP[k]; if (k !== 'outside' && k !== 'burner' && k !== 'inside') this.loops[k].out.connect(k === 'wind' || k === 'cabinAir' || k === 'shudder' ? this.bus.seat : this.bus.engine); }
    // (a helicopter is somewhere: to one side, and dull from far off)
    if (this.loops.rotor && this.ctx.createStereoPanner) { const L = this.loops.rotor; L.out.disconnect(); L.dull = this._filter('lowpass', 9000, 0.5); L.side = this.ctx.createStereoPanner(); L.out.connect(L.dull); L.dull.connect(L.side); L.side.connect(this.bus.engine); }
    // The engine from outside is wide: the recording straight, and again a few thousandths of a second late, once
    // on each side. (Six nodes, always the same ones.)
    const c = this.ctx, mix = this.wide = this._gain(1);
    // What sort of engine it is (ENGINES) lies on the way: one note of the roar brought out, and a flutter, outside and in. (Eight nodes.)
    const C = this.color = { out: this._filter('peaking', 700, 0.8), seat: this._filter('peaking', 700, 0.8), seatGain: this._gain(1), lfo: c.createOscillator?.(), deep: this._gain(0), all: this._gain(1) };      // (all: the flutter comes after the late copies, or they would fill its gaps)
    this.loops.outside.out.connect(C.out); this.loops.burner.out.connect(C.out); C.out.connect(mix); mix.connect(C.all); C.far = this._filter('lowpass', 19000, 0.3); C.all.connect(C.far); C.far.connect(this.bus.engine);      // (far: the air between, when the camera stands somewhere else)
    this.loops.inside.out.connect(C.seat); C.seat.connect(C.seatGain); C.seatGain.connect(this.bus.seat);
    if (C.lfo) { C.lfo.connect(C.deep); C.deep.connect(C.all.gain); C.deep.connect(C.seatGain.gain); C.lfo.start(); }
    if (this.loops.roll) this.eng.joint.connect(this.loops.roll.out.gain);
    this._character();
    if (c.createDelay && c.createStereoPanner) for (const [late, side] of [[0.011, -0.9], [0.019, 0.9]]) {
      const d = c.createDelay(0.05), p = c.createStereoPanner(); d.delayTime.value = late; p.pan.value = side;
      mix.connect(d); d.connect(p); p.connect(C.all);
    }
  }
  // One loop, looked at every twentieth of a second: `level` 0 to 1 (0: silent, and after a second its sources
  // are let go), `rate` its pitch (kept within a few per cent of 1), `t` the sound chip's clock.
  _loop(L, level, rate, t) {
    const set = SFX[L.name], buf = set && level > 0.002 ? this.clips.get('sfx', set.files[0]) : null;
    if (!buf && set && level > 0.002) this.clips.need('sfx', set.files[0]);      // (a rare one: it swells up as soon as it is ready)
    L.level = level;
    L.out.gain.setTargetAtTime(level * (set?.gain ?? 0.5) * (L.trim ?? 1), t, 0.12);
    if (!buf || !(level > 0.002)) {
      if (L.cur && t - L.heardAt > 1) { this._loopEnd(L.cur, t); L.cur = null; }
      return;
    }
    L.heardAt = t;
    let cur = L.cur;
    if (cur && t > cur.at) { cur.pos += (t - cur.at) * cur.rate; cur.at = t; }
    if (cur) { cur.rate = rate; cur.src.playbackRate.setTargetAtTime(rate, t, 0.1); }
    const D = buf.duration;
    // when the one playing will reach its last FADE seconds (now, if there is none, it has run out, or it is another loop's)
    let due = t;
    if (cur && cur.buf === buf && cur.pos < D) { due = Math.max(t, cur.at) + (D - cur.pos) / rate - FADE; if (due - t > AHEAD) return; due = Math.max(t, due); }
    if (cur) this._loopEnd(cur, due);
    const c = this.ctx, src = c.createBufferSource(), g = this._gain(0);
    src.buffer = buf; src.playbackRate.value = rate; src.connect(g); g.connect(L.out);
    const from = cur && cur.buf === buf ? 0 : Math.random() * Math.max(0, D - 2 * FADE - 1);      // (the first starts anywhere in the loop)
    try { g.gain.setValueCurveAtTime(FADE_IN, due, FADE); } catch (e) { g.gain.value = 1; }
    src.start(due, from);
    L.cur = { src, g, buf, pos: from, at: due, rate };
    this._note('loop', L.name);
  }
  _loopEnd(v, t) {
    // (a source let go while it is still fading in cannot take a second curve: it is ramped down plainly)
    try { v.g.gain.setValueCurveAtTime(FADE_OUT, t, FADE); } catch (e) {
      try { v.g.gain.cancelScheduledValues(0); v.g.gain.setValueAtTime(v.g.gain.value, t); v.g.gain.linearRampToValueAtTime(0, t + FADE); } catch (e2) { /* it stops in a moment anyway */ }
    }
    try { v.src.stop(t + FADE * 2); } catch (e) { /* never started */ }
    v.src.onended = () => { try { v.src.disconnect(); v.g.disconnect(); } catch (e) { /* gone already */ } };
  }
  // what the loops are doing, for the checks: { inside: { name, level, playing }, ... }
  loopState() {
    if (!this.loops) return null;
    const out = {};
    for (const k in this.loops) { const L = this.loops[k]; out[k] = { name: L.name, level: +L.level.toFixed(3), playing: !!L.cur, loaded: this.clips.has('sfx', SFX[L.name]?.files?.[0]) }; }
    return out;
  }

  // The hum of two rings of blades turning against each other (round 15): three rough low tones, two of them a hair apart, so that
  // together they swell and sink four to six times a second, and the second ring's a fourth under them. Made the first time an
  // aircraft with blades is flown and let go when another is: nobody else pays for it. Three oscillators, five nodes.
  _fan() {
    const c = this.ctx, F = this.eng.fan = { f: this._filter('lowpass', 900, 0.7), g: this._gain(0), o: [], q: [1, 1.043, 0.75] };
    F.f.connect(F.g); F.g.connect(this.bus.engine);
    for (const k of [0, 1, 2]) { const o = c.createOscillator(), g = this._gain(k === 2 ? 0.5 : 0.8); o.type = 'sawtooth'; o.connect(g); g.connect(F.f); o.start(); F.o.push(o); }
    return F;
  }
  _fanStop() { const F = this.eng.fan; if (!F) return; this.eng.fan = null; for (const o of F.o ?? []) try { o.stop(); } catch { /* it had not begun */ } F.g?.disconnect?.(); }

  // The engine's voice: every aircraft has its own. `a` is what the hangar publishes about the aircraft being flown
  // (game.progress.airframe: `engines` 1 or 2, and `fly` with its thrust and mass). A light aircraft with one small
  // engine sings high and thin; a heavy one with two big engines sits lower, with more roar under it and a harder
  // rasp in afterburner, and its two engines never quite agree, so their whines beat against each other. How fast
  // it spools is the flight model's own (flight.spool), so what is heard is exactly what pushes.
  // Anything missing gives the first jet's voice.
  _character() {
    const C = this.color, K = this.kind ?? ENGINES.even; if (!C) return;
    // (two of one sort are not the same machine: the faster aircraft's note lies a little higher, and flutters quicker)
    for (const f of [C.out, C.seat]) { f.frequency.value = K.hz * this.fast; f.gain.value = K.db; f.Q.value = K.q; }
    if (C.lfo) C.lfo.frequency.value = K.flutter[1] * this.fast; C.deep.gain.value = K.flutter[0];
  }
  setEngine(a, more) {
    this.kindName = characterOf(a, more); this.kind = ENGINES[this.kindName]; this.fast = clamp(a?.fly?.top ?? 1, 0.75, 1.25); this._character();
    // (the recorded loop heard from the seat is this aircraft's too: `more.old` true for an early jet)
    this.loopInside = insideLoopFor(a, more); this.loopOutside = outsideLoopFor(a, more);
    if (this.loops) { this.loops.inside.name = this.loopInside; this.loops.outside.name = this.loopOutside; }
    const fly = a?.fly ?? {}, ok = (v, d) => (typeof v === 'number' && v > 0.3 && v < 3 ? v : d);
    const n = a?.engines === 1 ? 1 : 2, mass = ok(fly.mass, 1), thrust = ok(fly.thrust, 1), V = this.voice;
    V.engines = n;
    this.own = clamp(Math.pow(mass, -0.2), 0.94, 1.06);          // (and no two of a sort quite alike: the heavier a shade lower)
    V.pitch = clamp(Math.pow(mass, -0.5), 0.8, 1.2);
    V.body = clamp(1 + 0.6 * (mass - 1) + (n === 1 ? -0.14 : 0), 0.6, 1.4);
    V.rough = clamp(1 + 0.6 * (thrust - 1) + 0.4 * (mass - 1), 0.6, 1.6);
    V.beat = n === 1 ? 2 : 1.497 + 0.02 * (mass - 1);
    V.whine = this.kind.whine; V.pitch = clamp(V.pitch * this.kind.high, 0.6, 1.6);
    if (this.ctx) this._engineLoops();
    this.engineAt = 0;                                            // (heard at the next look, not a twentieth of a second later)
  }

  // The own jet heard from somewhere it is not being followed from (the take-off film, the cameras along the runway and on the deck, a replay):
  // quieter and duller the farther off it is, higher as it comes and lower once it is by, its whine in front of it and its roar behind.
  // From the seat, and from the camera that flies along with it, nothing of this: { loud, dull, bend, front }.
  _afar(f, inside) {
    const A = this.afar; if (!f.pos || !f.forward) return A;
    const E = this.ear, dx = near(f.pos.x - E.x), dy = f.pos.y - E.y, dz = near(f.pos.z - E.z), d = Math.sqrt(dx * dx + dy * dy + dz * dz), gap = this.clock - A.at;
    const way = gap > 0 && gap < 0.3 ? Math.hypot(near(E.x - A.x), E.y - A.y, near(E.z - A.z)) / gap : 0, vr = gap > 0 && gap < 0.3 ? (d - A.d) / gap : 0, cut = way > 1200 || Math.abs(vr) > 700;
    A.at = this.clock; A.x = E.x; A.y = E.y; A.z = E.z; A.d = d;
    if (inside || !(d > 1)) { A.loud = A.bend = 1; A.front = 0; A.dull = 19000; return A; }
    if (cut) return A;                                                                          // (another camera: it is asked again a twentieth of a second later)
    const off = Math.max(0, d - 45), stands = f.speed > 12 ? clamp(1.6 - 2 * way / f.speed, 0, 1) : 0;      // (stands: the ear is not carried along with it)
    A.loud = 1 / (1 + Math.pow(off / 110, 1.2)); A.dull = Math.max(900, 19000 * Math.exp(-off / 700));
    A.bend += (SOUND / (SOUND + clamp(vr * stands * 0.8, -170, 260)) - A.bend) * 0.6;
    A.front = off > 0 || stands > 0 ? Math.max(stands, clamp(off / 60, 0, 1)) * Math.max(0, -(dx * f.forward.x + dy * f.forward.y + dz * f.forward.z) / d) : 0;
    return A;
  }
  _engineUpdate(s) {
    const E = this.eng, t = this.ctx.currentTime, f = s.flight, V = this.voice;
    // (a fader is only touched when it has somewhere to go: a dozen fewer calls each time in steady flight)
    const set = (p, v, k = 0.09) => { if (Math.abs(v - (p.want ?? 1e9)) <= Math.abs(v) * 0.002) return; p.want = v; p.setTargetAtTime(v, t, k); };
    const boost = f.boost, v = clamp(f.speed / 520, 0, 1.05), brake = s.input?.brake ?? 0;
    const spool = f.spool ?? boost, buffet = s.dead ? 0 : f.buffet ?? (f.stalled ? 1 : f.highG > 0.5 ? 0.64 : 0);
    const rpm = clamp(0.5 + 0.5 * spool - 0.22 * brake, 0.2, 1);  // the engine winds up and down as the flight model's does
    // stopped on the runway or in the wire the engine sinks to a ground idle, and the place itself is heard round it (src/place-sound.js)
    // (in a film the camera may stand outside though his own view is the seat: then he hears it from out there)
    const inside = this.seated = s.view === 'cockpit' && !(s.film && f.pos && Math.hypot(near(this.ear.x - f.pos.x), this.ear.y - f.pos.y, near(this.ear.z - f.pos.z)) > 9), nose = s.view === 'nose' && !s.film;
    const far0 = this._afar(f, inside), away = 1 - 0.35 * far0.front;
    const parked = s.started && (f.wheels > 0.3 || this.rolling > 0) && f.speed < 4 && spool < 0.2;
    this.idle += ((parked ? 0.42 : 1) - this.idle) * (parked ? 0.03 : 0.2);
    // (and the music with it, as far as the engine goes down: against each other they stay as they are)
    if (!this.quiet && !!parked !== this.sunk < 1) { this.sunk = parked ? 0.5 : 1; this._fade(this.step, 0.8); }
    const on = (s.dead ? 0 : s.started ? 1 : 0.45) * this.idle * far0.loud;    // quieter behind the title
    // The recordings carry the engine; the made layers under them are what moves: they open with the throttle, tear
    // with the air. After Mach 1 the engine's noise is left behind, and what remains is air.
    // Nobody hears a steady roar for long, so it need not stay loud: the burner comes in at full and settles back.
    const past = f.supersonic ? 1 : 0, slide = clamp((f.aoa ?? 0) / 0.35, 0, 1);
    this.settle = lerp(this.settle ?? 1, boost > 0.5 ? 0.62 : 1, boost > 0.5 ? 0.025 : 0.08);
    const roar = this.settle * (1 - 0.3 * past);
    set(E.roarF.frequency, (260 + 520 * rpm + 420 * boost) * Math.sqrt(V.pitch));
    set(E.roar.gain, on * (this.kind.dry ? 0.4 : 1) * (0.35 + 0.75 * rpm) * V.body * roar * (inside ? 0.5 : nose ? 0.6 : 0.8));
    // the air: a hiss that rises with speed, drops to a moan and swells as the nose is hauled away from the way the
    // jet is going, and tears when the airframe is being wrung (the air brake out in it roars too, the more the faster)
    set(E.rushF.frequency, (800 + 2200 * v) * (1 - 0.45 * slide)); set(E.rushF.Q, 0.45 + 1.6 * slide);
    set(E.rush.gain, (s.started ? 1 : 0.45) * far0.loud * (0.08 + 0.5 * v * v + 0.4 * buffet + 0.9 * slide * v + 0.45 * Math.max(f.low ?? 0, this.chatter.gorgeT > 0 ? 0.8 * v : 0) + 0.5 * (f.brake ?? 0) * v) * (nose ? 1.3 : 1) * (s.dead ? 0.5 : 1));
    set(E.burnF.frequency, (360 + 300 * boost) * V.pitch);
    set(E.burn.gain, on * (this.kind.dry ? 0 : boost) * spool * 0.26 * V.rough * roar, boost ? 0.09 : 0.03);
    const w = (1700 + 2300 * rpm) * V.pitch;
    set(E.o1.frequency, w * far0.bend); set(E.o2.frequency, w * V.beat * far0.bend);
    set(E.whine.gain, on * (inside ? 0.1 * Math.min(V.whine, 2.6) : 0.04 * V.whine) * (0.55 + 0.45 * rpm) * (1 + 1.6 * far0.front));      // (from the seat the prototype's song would be all there is)
    // (blades: how fast they go round is the throttle, a step up in the burner's place, and higher in front of them than behind)
    if (this.kindName === 'propfan') {
      const F = E.fan ?? this._fan(), hz = (84 + 62 * rpm + 14 * boost) * far0.bend;
      for (let i = 0; i < 3; i++) set(F.o[i].frequency, hz * F.q[i], 0.14);
      set(F.f.frequency, (500 + 700 * rpm + 500 * boost) * (inside ? 0.7 : 1)); set(F.g.gain, on * (0.4 + 0.6 * rpm) * (1 + 0.2 * boost) * (inside ? 0.125 : nose ? 0.1 : 0.135) * (1 - 0.35 * past) * (this.loopOutside === 'propfanOutLoop' ? 0.45 : 1));      // (with the recording there, it only gives it the throttle's rise and fall)
    } else if (E.fan) this._fanStop();
    // (the same rumble stands in for the wheels on concrete until there is a recording: flight.wheels, 0 to 1, how much weight is on them)
    if (!(f.gear > 0)) this.rolling = 0;
    const wheels = clamp(Math.max(f.wheels ?? 0, this.rolling ?? 0), 0, 1) * clamp(v * 5, 0, 1);
    // (on the runway the rumble beats as the wheels go over the joints, sixteen to the second at the touch and slower and slower as it rolls out; a ship's deck has none)
    const slabs = wheels > 0 && this.places.here?.kind !== 'ship' ? 1 : 0;
    set(E.buffet.gain, 7 * Math.max(Math.pow(buffet, 0.8), (SFX.rollOut ? 0.14 * slabs : 0.55) * wheels), 0.08); set(E.chop.frequency, wheels > 0 ? clamp(f.speed / SLAB, 0.8, 16) : 8 + 7 * buffet);
    if (E.joint && this.loops?.roll) set(E.joint.gain, (s.started && !s.dead && this.level.effects ? this.idle * far0.loud * (SFX.rollOut?.gain ?? 0) : 0) * slabs * wheels * clamp(0.55 - f.speed / 400, 0.25, 0.5), 0.08);
    set(this.cabin.frequency, inside ? 1700 : 19000, 0.12);
    // from the seat: the instruments' hum, and a quiet breath in the mask every four seconds, quicker under load
    // (a long hard pull has its own recorded breath: update)
    const seat = inside && s.started && !s.dead ? 1 : 0;
    set(E.hum.gain, SFX.cabinLoop ? 0 : seat * 0.011);
    if (seat && this.clock >= (this.maskAt ?? 0) && (f.strain ?? 0) < 0.2) {
      const load = clamp(((f.g ?? 1) - 1) / 5, 0, 1), beat = 4.2 - 1.8 * load, own = SFX.breathCalm && this.play('breathCalm', { gain: 0.8 + 0.4 * load, dry: true }), g = E.mask.gain, k = own ? 0 : 0.08 + 0.05 * load;
      this.maskAt = this.clock + beat;
      g.setTargetAtTime(k, t, 0.22); g.setTargetAtTime(0, t + beat * 0.27, 0.12);                          // in...
      g.setTargetAtTime(k * 0.6, t + beat * 0.45, 0.1); g.setTargetAtTime(0, t + beat * 0.62, 0.25);        // ...and out
    } else if (!seat && this.maskAt) { this.maskAt = 0; E.mask.gain.cancelScheduledValues(t); set(E.mask.gain, 0); }
    // the recorded loops under all of that: silent behind the title, with the effects off, and with the pilot gone.
    // The inside loops from the seat, the outside one in the chase views (less of it from the nose camera), the
    // burner with the engine's own spool, the wind with speed. Pitch moves a few per cent, no more.
    if (this.loops) {
      const L = this.loops, fly = s.started && !s.dead && this.level.effects ? this.idle * far0.loud : 0;
      // (a few per cent with the engine's speed, round the pitch its sort has: a heavy one's is a third of an octave down)
      const K = this.kind ?? ENGINES.even, C = this.color; if (C?.lfo && K.flutter[0]) set(C.lfo.frequency, K.flutter[1] * this.fast * (0.84 + 0.2 * rpm) * (1 + 0.07 * Math.sin(this.clock * 0.8)));      // (never quite even, or it is a helicopter)
      // (stopped, it winds down by two notes as it sinks to an idle)
      const rate = K.loop * clamp(0.97 + 0.07 * rpm, 0.92, 1.08) * this.own * (0.86 + 0.14 * clamp((this.idle - 0.42) / 0.58, 0, 1)), lv = K.level;
      this._loop(L.inside, fly * (inside ? 0.8 : 0) * (0.65 + 0.35 * rpm) * lv, rate, t);
      if (C?.far) set(C.far.frequency, far0.dull);
      this._loop(L.outside, fly * away * (inside ? 0 : nose ? 0.4 : 0.8) * (0.45 + 0.55 * rpm) * (1 - 0.35 * past) * lv, rate * far0.bend, t);
      this._loop(L.burner, (K.dry ? 0 : fly) * away * spool * spool * (inside ? 0.9 : 0.75) * roar * lv, K.loop * clamp(0.98 + 0.04 * spool, 0.92, 1.08) * this.own * far0.bend, t);
      this._loop(L.wind, fly * clamp(v * v, 0, 1) * (inside ? 0.9 : nose ? 1 : 0.55), 0.96 + 0.07 * Math.min(1, v), t);
      // The weather: rain drumming (loudest on the canopy, from the seat), and the storm's wind, swelling with its
      // gusts. And a flying fortress: felt from nine kilometres off, everything up close. (Shot down, the rain goes on.)
      const out = s.started && this.level.effects ? 1 : 0, W = s.scenery, rain = clamp(W?.rain ?? 0, 0, 1), gust = clamp(W?.gust?.k ?? 0, 0, 1);
      // (a great ship with engines of another sort says which loop is hers, `S.loop`: the airship's propellers, the land-ship's tracks)
      const fort = s.combat?.cruiser?.S?.loop && s.combat.cruiser.dist < 2e4 ? s.combat.cruiser : s.combat?.fortress, far = fort && fort.dist > 0 ? clamp(1 - fort.dist / 9000, 0, 1) : 0, sort = fort?.S?.loop ?? 'fortressLoop'; if (L.fortress.name !== sort && far > 0) L.fortress.name = sort;
      if (W?.heard?.leaf || L.rain.name !== 'rainLoop') { const F = SFX.leafRainLoop?.files[0], n = W?.heard?.leaf && F && this.clips.get('sfx', F) ? 'leafRainLoop' : 'rainLoop'; if (L.rain.name !== n) L.rain.name = n; }      // (warm rain on a river and on big leaves: the delta's, as soon as it is there)
      this._loop(L.rain, out * rain * (inside ? 1 : nose ? 0.8 : 0.6), 0.98 + 0.05 * Math.min(1, v), t);
      this._loop(L.storm, out * Math.max(0.35 * rain, gust) * (gust > 0 ? 0.35 + 0.65 * gust : 1) * (inside ? 0.6 : 0.85), 0.95 + 0.09 * gust, t);
      this._loop(L.fortress, out * far * far * (inside ? 0.8 : 1), 0.97 + 0.05 * far, t);
      // falling water: the scenery's word for how near, 0 to 1
      const falls = typeof W?.falls === 'number' ? clamp(W.falls, 0, 1) : 0;
      if (L.cabinAir) this._loop(L.cabinAir, fly * (inside ? 1 : 0), 1, t);
      if (L.shudder) this._loop(L.shudder, fly * buffet, 0.95 + 0.1 * buffet, t);
      if (L.tear) this._loop(L.tear, fly * slide * clamp(v * 1.3, 0, 1), 0.95 + 0.1 * slide, t);
      if (L.spray) this._loop(L.spray, fly * (f.low ?? 0) * (this.overSea ? 1 : 0), 1, t);
      if (L.gorge) this._loop(L.gorge, fly * (this.chatter.gorgeT > 0 ? 1 : 0), 1, t);
      { const H = W?.heard; if (L.sand) this._loop(L.sand, out * (H?.sand ?? 0) * (inside ? 0.8 : 1), 0.96 + 0.08 * Math.min(1, v), t); if (L.flares) this._loop(L.flares, out * (H?.flares ?? 0), 1, t); if (L.dunes) this._loop(L.dunes, out * (H?.dunes ?? 0) * (inside ? 0.6 : 1), 1, t); }      // (the desert's: desert-life.js, HEARD)
      if (W?.heard?.jungle !== undefined) for (const k of ['jungle', 'jungleNight', 'frogs', 'greatFall', 'market']) if (L[k]) this._loop(L[k], out * W.heard[k] * (inside ? 0.65 : 1), 1, t);      // (the delta's: delta-life.js, HEARD)
      if (W?.heard?.ridge !== undefined) for (const k of ['ridge', 'alp', 'yard', 'step', 'ropeway', 'blizzard', 'halt', 'quarry', 'walk', 'train', 'tunnel']) if (L[k]) this._loop(L[k], out * (W.heard[k] ?? 0) * (inside ? 0.65 : 1), 1, t);      // (the Highstair's: peaks-life.js, HEARD)
      if (W?.heard?.lava !== undefined) for (const k of FIRES) if (L[k]) this._loop(L[k], out * clamp(W.heard[k] ?? 0, 0, 1) * (inside ? 0.7 : 1), 1, t);      // (Smokeholm's: whoever owns the thing says how near it is, 0 to 1)
      if (W?.heard?.cityDay !== undefined) for (const k of TOWN) if (L[k]) this._loop(L[k], out * clamp(W.heard[k] ?? 0, 0, 1) * (inside ? 0.7 : 1), 1, t);      // (Halcyon's: whoever owns the thing says how near it is, 0 to 1)
      if (game.areas?.at === 'charter' || this.plains) { this.plains = game.areas?.at === 'charter'; for (const k of PLAINS) if (L[k]) this._loop(L[k], this.plains ? out * clamp(W?.heard?.[k] ?? 0, 0, 1) * (inside ? 0.7 : 1) : 0, 1, t); }
      // On the ground: the hangar's own noise in the hangar; the quiet hall at evening behind the page where the aircraft is chosen, further off behind the lists and the briefing; the table's hum, only while it is lit.
      // (All three hang on the engines' fader, so they step back under Sundial as an engine does.)
      const at = s.started || !this.level.effects ? '' : s.place || (this.scene === 'hangar' ? 'hangar' : ''), quiet = at === 'choose' ? 1 : at === 'table' ? 0.55 : at === 'page' ? 0.7 : 0;
      if (L.flood && W?.heard?.flood !== undefined) this._loop(L.flood, out * W.heard.flood * (inside ? 0.75 : 1), 0.92, t);      // (a wall of water behind him: src/mission-flood.js)
      if (L.hangar) this._loop(L.hangar, at === 'hangar' || (at === 'choose' && !L.hall) ? 1 : 0, 1, t);
      if (L.hall) this._loop(L.hall, quiet, 1, t);
      if (L.table) this._loop(L.table, at === 'table' ? 1 : 0, 1, t);
      if (L.roof) this._loop(L.roof, W?.sky === 'storm' ? (at === 'hangar' ? 1 : quiet) : 0, 1, t);      // (rain on the hall's tin roof, under a sky whose rain is seen past the gate: LOOK, round 22)
      // inside a cloud: the scenery's glass is wet there (rain wets it too, and is not a cloud); and the wheels on the runway
      const wet = clamp(W?.wet ?? 0, 0, 1), murk = wet > rain + 0.02 ? wet : 0;
      if (L.cloud) this._loop(L.cloud, out * murk * (0.4 + 0.6 * Math.min(1, v * 1.4)) * (inside ? 0.8 : 1), 0.95 + 0.1 * Math.min(1, v), t);
      if (L.ride) this._loop(L.ride, out * (s.ride > 0 ? 1 : 0), 0.86 + 0.14 * clamp(s.ride ?? 1, 0, 1), t);      // (s.ride: how fast time goes while he rides, 0 when he does not; it sinks a little as time does)
      if (L.roll) this._loop(L.roll, fly * wheels, 0.85 + 0.35 * Math.min(1, v * 3), t);
      // the cold wind over the north, the lower the louder; and the nearest helicopter's rotor, from the side it is on
      if (L.cold) this._loop(L.cold, out * this._cold(W, f) * (inside ? 0.7 : 1), 0.95 + 0.08 * Math.sin(this.clock * 0.13), t);
      if (L.rotor) this._rotor(L.rotor, s, out * (inside ? 0.75 : 1), t);
      this._loop(L.falls, SFX.waterfall ? out * falls * falls * (inside ? 0.7 : 1) : 0, 1, t);
    }
  }

  // Over Hoarfell: 1 low down in the middle of it, nothing past its shores or above the peaks' height by half again.
  _cold(W, f) {
    const N = W?.north; if (!N) return 0;
    const dx = near(f.pos.x - N.x), dz = near(f.pos.z - N.z), d = Math.sqrt(dx * dx + dz * dz);
    return d > 6500 ? 0 : clamp((6500 - d) / 2500, 0, 1) * clamp(1 - ((f.agl ?? f.pos.y) - 150) / 1500, 0, 1);
  }
  // The nearest helicopter within a mile. Its beat is quicker while it comes and slower as it goes.
  _rotor(L, s, on, t) {
    const E = this.ear; let best = null, d = 1700;
    if (on > 0 && s.combat?.enemies) for (const e of s.combat.enemies) if (e.alive && (e.kind === 'heli' || e.kind === 'lifter')) { const r = Math.hypot(e.pos.x - E.x, e.pos.y - E.y, e.pos.z - E.z); if (r < d) { d = r; best = e; } }
    if (!best) { L.was = null; this._loop(L, 0, 1, t); return; }
    const k = 1 - d / 1700, come = L.was === best ? clamp((L.wasD - d) / 0.05 / SOUND, -0.6, 0.6) : 0; L.was = best; L.wasD = d;
    if (L.side) { L.side.pan.setTargetAtTime(clamp(((best.pos.x - E.x) * E.rx + (best.pos.y - E.y) * E.ry + (best.pos.z - E.z) * E.rz) / (d || 1), -1, 1) * 0.85, t, 0.05); L.dull.frequency.setTargetAtTime(700 + 9000 * k * k, t, 0.1); }
    this._loop(L, on * k * k * (best.kind === 'lifter' ? 1.15 : 1), (best.kind === 'lifter' ? 0.86 : 1) * (1 + 0.12 * come), t);
  }

  // ---------------------------------------------------------------- one-shot effects
  _take(name, n) {
    if (n < 2) return 0;
    let i = Math.floor(Math.random() * n);
    if (i === this.last[name]) i = (i + 1) % n;
    this.last[name] = i;
    return i;
  }

  // Play an effect. With a position it gets quieter, duller and later the farther off it is, and sits left or right.
  play(name, o = {}) {
    if (name === 'tyres' && SFX.touchDown) name = 'touchDown';      // (the landing's name for it)
    const set = SFX[name], c = this.ctx;
    if (!set && c && this.level.effects && !this.paused) { if (name === 'gearDown') return this.play('gearUp', { ...o, rate: 0.86 }); if (name === 'touchDown' || name === 'tyres') return this._touch(o); }      // ('tyres': the landing's name for it)
    if (!set || !c || !this.level.effects || this.paused) return null;
    if (o.pos && !(o.lag <= 0) && !NOW.has(name) && !o.of) { const E = this.ear, d = Math.hypot(o.pos.x - E.x, o.pos.y - E.y, o.pos.z - E.z); if (behind(d) > 0.2) return this._later(name, o, d); }
    const S = this.clips; let file = set.files[this._take(name, set.files.length)], buf = S.get('sfx', file);
    if (!buf) {      // a rare one, let go or not wanted before: another take that is ready does as well, and this one is made ready for the next time
      if (!S.near('sfx', file)) return null;
      const other = set.files.find(f => S.has('sfx', f));
      if (other) { S.warm('sfx', file); buf = S.get('sfx', file = other); }
    }
    let gain = set.gain * (TRIM[name] ?? 1) * (EVEN[file] ?? 1) * (o.gain ?? 1), pan = 0, cut = 20000, delay = o.delay ?? 0;
    if (o.pos) {
      const E = this.ear, dx = o.pos.x - E.x, dy = o.pos.y - E.y, dz = o.pos.z - E.z, d = Math.hypot(dx, dy, dz);
      gain *= 1 / (1 + Math.pow(d / (o.ref ?? 400), 1.25));
      if (d > 1) pan = clamp((dx * E.rx + dy * E.ry + dz * E.rz) / d, -1, 1) * 0.8;
      cut = clamp(20000 * Math.exp(-d / 1500), 600, 20000);
    }
    if (gain < 0.004) return null;
    this._note('play', name);
    if (name === 'catapult') this.places.tell('shot'); else if (name === 'trap') this.places.tell('wire'); else if (name === 'deckClunk' && game.takeoff?.on && !this.places.mine) this.places.tell('hooked');
    if (WITH[name]) this.play(WITH[name][0], { ...o, gain: (o.gain ?? 1) * WITH[name][1] });
    const src = c.createBufferSource(), g = this._gain(gain);
    src.playbackRate.value = (o.rate ?? 1) * (1 + rnd(o.vary ?? 0.05));
    let node = src;
    if (cut < 18000) { const f = this._filter('lowpass', cut, 0.5); node.connect(f); node = f; }
    node.connect(g);
    let side = null; const into = o.dry ? this.bus.seat : this.bus.fx;      // (dry: in here with the pilot, not out past the canopy)
    if (this.places.back && ECHOED.has(name)) g.connect(this.places.back.in);      // (thrown back by the sheds: src/place-sound.js)
    if ((pan || o.of) && c.createStereoPanner) { side = c.createStereoPanner(); side.pan.value = pan; g.connect(side); side.connect(into); } else g.connect(into);
    if (buf) this._start(name, src, buf, file, delay, o, side);
    else { const asked = c.currentTime; S.load('sfx', file).then(b => { const late = c.currentTime - asked; if (late < 0.35 && !this.paused) this._start(name, src, b, file, Math.max(0, delay - late), o, side); }).catch(() => {}); }
    return { src, gain: g };
  }
  _start(name, src, buf, file, delay, o, side) {
    src.buffer = buf;
    // something going by (o.of: it, with a `pos` that moves; o.due: seconds until it is closest): begun so that the
    // recording is at its loudest as the thing is at its nearest, then followed across the sky by _follow
    if (o.of && side) {
      delay = Math.max(0, (o.due ?? 0) - (this.peaks.get(file) ?? 0) / src.playbackRate.value);
      if (this.movers.length > 3) this.movers.shift();
      this.movers.push({ of: o.of, side, src, rate: src.playbackRate.value, d: -1, bend: 1, until: this.clock + delay + buf.duration });
    }
    src.start(this.ctx.currentTime + delay, FROM[name] ?? 0);
  }

  // Heard later than it is seen: kept with its place until its sound has had the time to get here, wherever the jet is by then (fly
  // at a blast and it comes sooner). Sixteen at most, always the same sixteen; when they are full the oldest is heard now.
  _later(name, o, d) {
    const L = this.late; let q = L.find(x => !x.name), set = SFX[name];
    if (set && set.gain * (TRIM[name] ?? 1) * (o.gain ?? 1) / (1 + Math.pow(d / (o.ref ?? 400), 1.25)) < 0.004) return null;      // (too far off to be heard at all)
    if (!q) { if (L.length < 16) L.push(q = { name: '', born: 0, o: { pos: { x: 0, y: 0, z: 0 }, lag: 0, gain: 1, ref: 400, rate: 1, vary: 0.05, delay: 0, dry: false } }); else { q = L.reduce((a, b) => (b.born < a.born ? b : a)); this._arrive(q); } }
    q.name = name; q.born = this.clock + (o.delay ?? 0); q.o.pos.x = o.pos.x; q.o.pos.y = o.pos.y; q.o.pos.z = o.pos.z;
    q.o.gain = o.gain ?? 1; q.o.ref = o.ref ?? 400; q.o.rate = o.rate ?? 1; q.o.vary = o.vary ?? 0.05;
    if (!set.files.some(f => this.clips.has('sfx', f))) this.clips.need('sfx', set.files[0]); for (const f of set.files) this.clips.warm('sfx', f);
    return GONE;
  }
  _arrive(q) { const name = q.name; q.name = ''; this.play(name, q.o); }
  _arrivals() {
    const E = this.ear;
    for (const q of this.late) if (q.name && this.clock - q.born >= behind(Math.hypot(q.o.pos.x - E.x, q.o.pos.y - E.y, q.o.pos.z - E.z))) this._arrive(q);
  }

  // What is going past, followed: left or right by where it is now, higher while it comes and lower once it has gone.
  // Four at most, and only their pan and pitch are moved. (Half the true change of pitch: the recordings have some of it in them.)
  _follow(dt) {
    const E = this.ear, L = this.movers, t = this.ctx.currentTime;
    for (let i = L.length - 1; i >= 0; i--) {
      const m = L[i], p = m.of.pos;
      if (this.clock > m.until) { L.splice(i, 1); continue; }
      if (!p) continue;
      const dx = p.x - E.x, dy = p.y - E.y, dz = p.z - E.z, d = Math.hypot(dx, dy, dz) || 1;
      if (m.d >= 0 && dt > 0) m.bend += (Math.sqrt(clamp(SOUND / (SOUND + clamp((d - m.d) / dt, -160, 400)), 0.6, 1.6)) - m.bend) * Math.min(1, dt * 14);
      m.d = d;
      m.side.pan.setTargetAtTime(clamp((dx * E.rx + dy * E.ry + dz * E.rz) / d, -1, 1) * 0.9, t, 0.03);
      m.src.playbackRate.setTargetAtTime(m.rate * m.bend, t, 0.03);
    }
  }

  // Will this one go past close? Worked out from how it has moved against the jet since the last frame. Gives the
  // seconds until it is nearest when that is within `lead` and it will be nearer than `miss` metres; else -1.
  _passes(o, x, y, z, dt, lead, miss) {
    const vx = (x - (o.hearX ?? x)) / dt, vy = (y - (o.hearY ?? y)) / dt, vz = (z - (o.hearZ ?? z)) / dt, vv = vx * vx + vy * vy + vz * vz;
    const fresh = o.hearAt === undefined || this.clock - o.hearAt > 0.2; o.hearAt = this.clock; o.hearX = x; o.hearY = y; o.hearZ = z;
    if (fresh || vv < 130 * 130 || vv > 2500 * 2500) return -1;
    const due = -(x * vx + y * vy + z * vz) / vv;
    if (due < 0 || due > lead) return -1;
    this.miss = Math.hypot(x + vx * due, y + vy * due, z + vz * due);
    return this.miss < miss ? due : -1;
  }

  // The desk's hand on the faders: who is speaking, is a missile coming in? See STEP.
  _duck(alarm) {
    const r = this.radio.cur, talk = !!(r && r.gain), jet = !!this.cockpit.cur?.gain;
    const want = jet ? 'cockpit' : talk ? (alarm ? 'both' : 'talk') : alarm ? 'alarm' : 'none', now = STEP[this.step];
    const give = jet ? GIVEWAY : alarm && talk && r.pri < 7 ? UNDER : 1;
    if (give !== (this.giving ?? 1)) { this.giving = give; this.talk.gain.setTargetAtTime(TALK * give, this.ctx.currentTime, DOWN); }
    if (want === this.step) { this.stepAt = this.clock + HOLD; return; }
    const deeper = STEP[want][0] < now[0];
    if (!deeper && this.clock < this.stepAt) return;      // (a moment's grace after the last word: the next line may be on its way)
    this._fade(want, deeper ? DOWN : UP);
  }
  _fade(want, k) {
    this.step = want; this.stepAt = this.clock + HOLD;
    const [music, engine, fx] = STEP[want], t = this.ctx.currentTime, B = this.bus;
    B.music.gain.setTargetAtTime(MUSIC_LEVEL[this.level.music] * music * this.sunk, t, k);
    B.engine.gain.setTargetAtTime(ENGINE * engine, t, k); B.seat.gain.setTargetAtTime(ENGINE * engine, t, k);
    B.fx.gain.setTargetAtTime(FX * fx, t, k);
  }

  // An explosion: a sharp crack layered over a deep boom.
  boom(pos, size = 1) {
    const both = this.clock - this.boomAt > 0.08;         // a missile hit and the kill it makes go off together: one crack is enough
    this.boomAt = this.clock;
    // (a blast far off is a dull roll and one right beside the jet throws bits at it: each has its own recording once it is made)
    const d = pos ? Math.hypot(pos.x - this.ear.x, pos.y - this.ear.y, pos.z - this.ear.z) : 1e9;
    if (d > 1900 && SFX.boomFar && this.play('boomFar', { pos, gain: 1.4 * size, ref: 2400 })) return;
    if (both && d < 170 && SFX.debris) this.play('debris', { gain: 1.1 - d / 300, delay: 0.12 });
    if (both) this.play('boomA', { pos, gain: 2 * size, ref: 1000 });
    this.play('boomB', { pos, gain: 2.2 * size, ref: 1200, delay: 0.02 });
  }

  // A plain electronic tone: lock beeps, warnings, button clicks.
  beep(freq, dur = 0.06, gain = 0.2, type = 'sine', when = 0, slide = 0, dest = null) {
    const c = this.ctx;
    if (!c || !this.level.effects) return;
    const t = c.currentTime + when, o = c.createOscillator(), g = this._gain(0);
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.004);
    g.gain.setValueAtTime(gain, t + Math.max(0.005, dur - 0.012)); g.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(g); g.connect(dest ?? this.bus.tone);
    o.start(t); o.stop(t + dur + 0.03);
  }
  click() { if (this.ctx) this.beep(1500, 0.03, 0.05, 'sine', 0, 0, this.master); }      // a button press; heard in the pause menu too

  // A menu tick: the ring moving ('ui-move') or going back ('ui-back'), the menus' and the briefing table's other sounds. Menus are mostly up while the game is
  // paused, when play() is silent, so these go straight to the output, as click() does. The plain click stands in for a tick
  // until the effect has been fetched (the title screen, before the first flight); a longer one comes as soon as it is ready, or not at all after a third of a second;
  // a name with no recording is silent. While somebody speaks they step back (not the ticks, which are his own fingers).
  ui(name, gain = 1) {
    const c = this.ctx, set = SFX[name];
    if (!c || !this.level.effects) return;
    const buf = set && this.clips.get('sfx', set.files[0]), tick = /^ui-/.test(name);
    if (!buf && tick) { this.click(); return; }
    if (!set) return;
    this._note('play', name);
    const under = tick || !this.radio.cur?.gain ? 1 : 0.55, g = this._gain(set.gain * (TRIM[name] ?? 1) * gain * under), src = c.createBufferSource(), go = b => { src.buffer = b; src.connect(g); g.connect(this.master); src.start(); };
    if (buf) go(buf); else { const asked = c.currentTime; this.clips.load('sfx', set.files[0]).then(b => { if (c.currentTime - asked < 0.35) go(b); }).catch(() => { /* it stays silent */ }); }
    const top = TOP[name]; if (top) this.ui(top[0], top[1] * gain);
  }
  // Once a second on the ground: what the page that is up may play.
  _menusReady(place) {
    const S = this.clips, want = l => { for (const n of l) { const f = SFX[n]?.files; if (f) for (const x of f) S.warm('sfx', x); } };
    want(MENUS); if (place === 'table' || this.scene === 'brief') want(TABLE);
  }

  // The burner going out: the roar drops through the floor and coughs once or twice. (Made here; a recording called
  // 'burnerOff' takes its place once there is one.)
  _burnerOut() {
    if (SFX.burnerOff && this.play('burnerOff', { gain: this.voice.rough })) return;
    const c = this.ctx;
    if (!c || !this.level.effects) return;
    const t = c.currentTime, s = this._noiseSource(), f = this._filter('lowpass', 1500, 2), g = this._gain(0);
    f.frequency.setValueAtTime(1500, t); f.frequency.exponentialRampToValueAtTime(170, t + 0.55);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.55, t + 0.02); g.gain.exponentialRampToValueAtTime(0.12, t + 0.2);
    for (const at of [0.26, 0.41]) { g.gain.linearRampToValueAtTime(0.32, t + at); g.gain.exponentialRampToValueAtTime(0.05, t + at + 0.09); }
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.75);
    s.connect(f); f.connect(g); g.connect(this.bus.fx); s.stop(t + 0.8);
    this._note('play', 'burnerOut');
  }

  // The wheels meeting the runway: two chirps of the tyres (not quite together), the legs taking the weight, everything loose
  // in the cockpit. o.gain: how hard, 0.3 a feather, 1 a thump. (Made here until 'touchDown' is recorded.)
  _touch(o) {
    const c = this.ctx, t = c.currentTime + (o.delay ?? 0), k = clamp(o.gain ?? 0.7, 0.2, 1.3);
    for (const [at, hz] of [[0, 1500], [0.07, 1320]]) {
      const s = this._noiseSource(), f = this._filter('bandpass', hz, 5), g = this._gain(0);
      f.frequency.setValueAtTime(hz * 1.25, t + at); f.frequency.exponentialRampToValueAtTime(hz * 0.7, t + at + 0.16);
      g.gain.setValueAtTime(0, t + at); g.gain.linearRampToValueAtTime(2.6 * (0.5 + 0.5 * k), t + at + 0.012); g.gain.exponentialRampToValueAtTime(0.001, t + at + 0.2);
      s.connect(f); f.connect(g); g.connect(this.bus.fx); s.stop(t + at + 0.25);
    }
    this._note('play', 'touchDown');
    this.play('creak', { gain: k, rate: 0.7, delay: 0.05 });
    return this.play('rattle', { gain: 0.5 + 0.7 * k, delay: 0.06 }) ?? { src: null, gain: null };
  }

  // The engine spooling down after a hit that finishes the jet.
  _flameout() {
    const c = this.ctx;
    if (!c || !this.level.effects) return;
    const t = c.currentTime, o = c.createOscillator(), f = this._filter('lowpass', 3000, 0.5), g = this._gain(0);
    o.type = 'sawtooth'; o.frequency.setValueAtTime(2600, t); o.frequency.exponentialRampToValueAtTime(140, t + 3.2);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.09, t + 0.15); g.gain.exponentialRampToValueAtTime(0.001, t + 3.3);
    o.connect(f); f.connect(g); g.connect(this.bus.fx);
    o.start(t); o.stop(t + 3.4);
  }

  // ---------------------------------------------------------------- the radio and the cockpit voice
  _radioSets() {
    const c = this.ctx;
    // (each rival has a set of their own, made when they first speak; the one before goes)
    this._setFor = who => {
      const R = RADIO[who]; if (this.set[who] || !R) return this.set[who] ?? this.set.awacs;
      if (this.rival) { this.rival.end.disconnect(); delete this.set[this.rival.who]; }
      const end = this._gain(1); end.connect(this.talk); this.rival = { who, end };
      const input = this.set[who] = make(...R, end);
      const R2 = ROOM[who]; if (R2 && c.createDelay) { const d = c.createDelay(0.3), g = this._gain(R2[1]); d.delayTime.value = R2[0]; input.connect(d); d.connect(g); g.connect(end); }
      return input;
    };
    // each speaker has a chain: thin it to a radio's band, push the middle, clip it a little, level it
    const make = (lo, hi, grit, level, mid, dest = this.talk) => {
      const input = this._gain(1), hp = this._filter('highpass', lo, 0.8), pk = this._filter('peaking', mid, 1.1), lp = this._filter('lowpass', hi, 0.8);
      pk.gain.value = 5;
      const sh = c.createWaveShaper(); sh.curve = drive(grit);
      const comp = c.createDynamicsCompressor(); comp.threshold.value = -22; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.12;
      const out = this._gain(level);
      input.connect(hp); hp.connect(pk); pk.connect(sh); sh.connect(lp); lp.connect(comp); comp.connect(out); out.connect(dest);
      return input;
    };
    // (levels: measured through a phone's loudspeaker so that friends are heard alike, the enemy a little under them,
    // and the cockpit's own warnings, which used to be the quietest voice of all, over everybody)
    this.set = { awacs: make(380, 3200, 2.6, 0.74, 1900), enemy: make(560, 2500, 6, 0.44, 1500), jet: make(160, 6500, 1.1, 1.35, 2600, this.bus.voice),
      wing: make(450, 2900, 3.6, 0.92, 1700), drover: make(420, 2600, 3.2, 0.9, 1500) };      // (another cockpit's radio: a little narrower and rougher than the controller's desk)
  }

  // The click and hiss of a radio keying on and off.
  _squelch(when, dur, gain) {
    const c = this.ctx, t = c.currentTime + when, s = this._noiseSource(), f = this._filter('bandpass', 2300, 0.9), g = this._gain(0);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(f); f.connect(g); g.connect(this.talk);
    s.stop(t + dur + 0.05);
  }

  // `dull`: a clip with nothing up high is made ready at half the rate, for half the memory (see DULL in sound-store.js).
  // The bytes are copied first: making them ready takes them away. A browser that will not do half the rate does the whole.
  async _decode(bytes, dull) {
    const go = ctx => new Promise((res, rej) => { const p = ctx.decodeAudioData(bytes.slice(0), res, rej); if (p && p.catch) p.catch(rej); });
    if (dull && this.half !== null && window.OfflineAudioContext) {
      try { return await go(this.half ??= new window.OfflineAudioContext(1, 1, 24000)); } catch (e) { this.half = null; }
    }
    return go(this.ctx);
  }

  // Lines that will be wanted: a mission (its briefing is open), or the name of a pack ('m7', 'rvWren', 'fw': see packOf).
  // Their bytes are fetched now. The three packs asked for last are held; older ones are let go.
  expect(what) {
    if (this.ctx && what?.id) this.clips.land(what.area ?? 'home');      // (the effects of its country)
    if (!this.ctx || !this.level.voices) { this.awaited = what; return; }      // (nobody has touched the screen yet, or the radio is off: see _load)
    for (const p of typeof what === 'string' ? [what] : packsFor(what)) this._expect(p);
  }
  _expect(p) {
    if (p === 'any' || p === 'ch' || !PACKS[p]) return;
    const i = this.packs.indexOf(p);
    if (i >= 0) { if (i < this.packs.length - 1) this.packs.push(this.packs.splice(i, 1)[0]); return; }
    this.packs.push(p); this.clips.pack(p);
    if (this.packs.length > 4) this.clips.unpack(this.packs.shift());
  }

  // Ask for a line. Lines wait their turn; a much more urgent one cuts in; one that has waited too long is dropped.
  //   pri: urgency.  every: seconds before this kind of line may be asked for again.  wait: hold it back this long.
  //   ttl: drop it if it has not started this long after it was due.  chance: only sometimes.
  say(key, o = {}) {
    // a line with no recording yet is shown as words alone: say(key, { text, who })
    const group = VOICE[key] ?? (o.text ? { who: o.who ?? 'awacs', lines: [[o.text]], words: true } : null);
    if (!group || !this.ctx || !this.level.voices || this.paused) return false;
    if (this.level.chatter === 'less' && SMALL.has(key)) return false;
    if (this.filled > roomFor(key)) return false;          // (a radio that never stops is not listened to; the tick in the headset still marks each kill)
    if ((this.cool[key] ?? -1e9) > this.clock) return false;
    if (o.chance != null && Math.random() > o.chance) return false;
    this.cool[key] = this.clock + (o.every ?? 4);
    const ch = group.who === 'jet' ? this.cockpit : this.radio;
    if (ch.queue.length > 3) {      // (four are waiting: the least urgent goes, not whoever came first, which was sometimes the warning; of equals the one whose turn would come last, not the first words of a conversation)
      const w = q => q.pri + (q.story ? 100 : 0); let k = 0; for (let i = 1; i < ch.queue.length; i++) if (w(ch.queue[i]) < w(ch.queue[k]) || (w(ch.queue[i]) === w(ch.queue[k]) && ch.queue[i].at > ch.queue[k].at)) k = i;
      if (!ch.queue[k].story) ch.queue.splice(k, 1); else if (!story(key)) return false; else if (ch.queue.length >= CROWD) ch.queue.splice(k, 1);      // (the story's own lines all wait, up to CROWD of them: each still has only the time it was given)
    }
    const at = this.clock + (o.wait ?? 0);
    const item = { key, group, pri: o.pri ?? 1, at, until: at + (o.ttl ?? 2.5), story: story(key), patient: false, line: group.lines[this._take(key, group.lines.length)], file: null }; item.patient = item.story && (o.ttl ?? 2.5) >= PATIENT;
    if (!group.words) {      // which take is settled now, so that it is ready to play by the time its turn comes
      item.file = item.line[1 + Math.floor(Math.random() * (item.line.length - 1))];
      this.clips.need('voice', item.file); this._expect(packOf(key));
    }
    ch.queue.push(item);
    return true;
  }

  _channel(ch) {
    const now = this.clock;
    if (ch.cur && now >= ch.cur.end) { if (ch.cur.shown) this.onSubtitle?.(null); ch.cur = null; ch.free = now + ch.gap; }
    if (!ch.queue.length) return;
    const busy = !!ch.cur || now < ch.free + 0.35;
    ch.queue = ch.queue.filter(q => q.until > now || (q.patient && busy && now < q.until + STRETCH));      // (a story line that has waited behind somebody talking has the turn after him)
    let best = null, due = false;
    for (const q of ch.queue) if (q.story && q.at <= now + FLOOR) { due = true; break; }
    const first = (q, b) => (!ch.cur && q.story && b.story && Math.abs(q.pri - b.pri) < 3 ? q.at < b.at - 0.01 : q.pri > b.pri || (q.pri === b.pri && q.story && !b.story));      // (with nobody talking, the story is told in the order it was asked for: who has waited longest is next, unless the other can't wait)
    for (const q of ch.queue) if (q.at <= now && (!best || first(q, best)) && (ch.cur || now >= ch.free + restFor(q.key)) && (q.story || !(due || ch.cur?.story) || (q.pri >= 9 && !ch.cur?.story))) best = q;      // (the radio's own calls leave the word to the story; who was shot down is still told, when nobody of the story is talking)
    if (!best) return;
    if (this.filled > roomFor(best.key) + 0.05) { ch.queue.splice(ch.queue.indexOf(best), 1); return; }      // (somebody has talked since it was asked for)
    if (ch === this.radio && best.pri < 8 && ALARMS.has(this.cockpit.cur?.key)) return;          // (nobody begins to talk over the cockpit's own warning: he waits the second it takes)
    if (ch.cur) { if (best.pri >= ch.cur.pri + 3 && (!ch.cur.story || (best.story && !best.patient))) { if (ch.cur.end - now < ALMOST && ch.cur.src) return; this._cut(ch); } else return; }      // (of the story only a line that can't wait, a warning, talks over another of the story: one with time to spare has the next turn)
    else if (now < ch.free) return;
    ch.queue.splice(ch.queue.indexOf(best), 1);
    this._speak(ch, best);
  }

  _cut(ch) {
    const cur = ch.cur;
    if (!cur) return;
    if (cur.gain) { const t = this.ctx.currentTime; cur.gain.gain.setTargetAtTime(0, t, 0.02); try { cur.src.stop(t + 0.12); } catch (e) { /* not started */ } }
    if (cur.shown) this.onSubtitle?.(null);
    cur.dropped = true; ch.cur = null;
  }

  _speak(ch, item) {
    const { line, file } = item, who = item.group.who;
    const cur = ch.cur = { key: item.key, from: this.clock, pri: item.pri, story: !!item.story, end: this.clock + 6, dropped: false, shown: false, src: null, gain: null };
    this._note('say', item.key);
    if (item.group.words) {            // nothing to play: show the words for about as long as they would take to say
      cur.end = this.clock + Math.min(7, 1.4 + line[0].length * 0.055);
      if (who !== 'jet') { cur.shown = true; this.onSubtitle?.(who, SPEAKER[who] ?? SPEAKERS[who] ?? '', line[0]); this._squelch(0, 0.07, 0.16); }
      return;
    }
    this.clips.load('voice', file).then(buf => {
      if (cur.dropped || ch.cur !== cur || this.paused) { if (ch.cur === cur) ch.cur = null; return; }
      const c = this.ctx, radio = who !== 'jet', lead = radio ? 0.07 : 0;
      const src = c.createBufferSource(), g = this._gain(EVEN[file] ?? 1);
      src.buffer = buf;
      if (who === 'enemy') src.playbackRate.value = 0.94 + Math.random() * 0.14;       // a different pilot each time, near enough
      src.connect(g); g.connect(this._setFor(who));      // (a speaker nobody has named yet is heard as a radio voice)
      const dur = buf.duration / src.playbackRate.value;
      if (radio) { this._squelch(0, 0.07, 0.16); this._squelch(lead + dur, 0.14, 0.11); }
      src.start(c.currentTime + lead);
      cur.src = src; cur.gain = g; cur.from = this.clock; cur.end = this.clock + lead + dur + (radio ? 0.16 : 0.05);
      if (radio) { cur.shown = true; this.onSubtitle?.(who, SPEAKER[who] ?? SPEAKERS[who] ?? '', line[0]); }
    }).catch(() => { if (ch.cur === cur) ch.cur = null; });
  }

  // ---------------------------------------------------------------- music
  _decks() {
    const c = this.ctx;
    const make = () => {
      const el = new Audio();
      el.preload = 'auto'; el.playsInline = true;
      const gain = this._gain(0);
      try { c.createMediaElementSource(el).connect(gain); } catch (e) { /* plays straight to the speaker instead */ }
      return { el, gain, level: 1, primed: false, timer: 0, track: '', since: 0 };          // level: evens out tracks mastered louder or quieter
    };
    // The flying has two decks, the one that plays and a spare the next piece is laid on (they change places: _turn), and
    // both go through the conductor's hands: `cut` takes the top off, `lift` adds some, `heat` is how loud.
    this.deck = { fight: make(), calm: make(), next: make() };
    this.tune = { cut: this._filter('lowpass', 20000, 0.5), lift: this._filter('highshelf', 2500), heat: this._gain(1) }; this.tune.lift.gain.value = 0;
    this.tune.cut.connect(this.tune.lift); this.tune.lift.connect(this.tune.heat); this.tune.heat.connect(this.bus.music);
    for (const [d, to] of [[this.deck.fight, this.tune.cut], [this.deck.next, this.tune.cut], [this.deck.calm, this.bus.music]]) { d.clear = this._filter('highshelf', 350); d.clear.gain.value = 0; d.gain.connect(d.clear); d.clear.connect(to); }      // (CLEAR)
    this.conductor = new Conductor(); this.lookAt = 0; this.turning = 0;
    this.deck.calm.el.loop = true;
    for (const d of [this.deck.fight, this.deck.next]) d.el.addEventListener('ended', () => {
      if (d !== this.deck.fight || !d.el.ended) return;                    // (the spare's, or a stale event from the track before)
      this._cue(d, 'fight', true);
      if (this._wants('fight')) { d.gain.gain.setTargetAtTime(d.level, this.ctx.currentTime, 0.05); d.since = performance.now(); d.el.play().catch(() => {}); }
    });
    this.stingEnd = 0;
  }

  // Which calm track the scene asks for: the briefing has its own when there is one, else the hangar's; the debrief has its own.
  _calm() { return this.scene === 'brief' && MUSIC.brief?.length ? 'brief' : this.scene === 'hangar' || this.scene === 'brief' ? 'hangar' : this.scene === 'debrief' ? 'debrief' : this.past && MUSIC.menu?.length ? 'menu' : 'title'; }
  // The title card has been passed: from here on the menu has a piece of its own
  entered() { if (this.past) return; this.past = true; this._music(); }
  // Which music of the flying: a boss, a storm or a low run has its own when it has been made, else the fight's.
  _loud() { const s = this.mood ?? (LOUD.has(this.scene) ? this.scene : this.flown ?? 'fight'), of = MUSIC[s]?.length ? s : 'fight', land = game.areas?.at; return of === 'fight' && land && MUSIC[land]?.length ? land : of; }          // (a country of its own has a piece of its own, and the fight's by turns with it)

  // The mood of a flight, for whoever would rather not touch the scene: 'boss' (an enormous enemy), 'storm' (bad weather),
  // 'low' (under the radar), or null for the usual fight music. It counts only while flying; whoever sets it sets it back.
  setMood(mood) { mood = mood || null; if (mood === 'boss') mood = game.boss?.music ?? mood;          // (a boss may have a piece of its own: src/boss.js. 'hush': none at all, for the breath in which it falls)
    if (mood === (this.mood ?? null)) return; this.mood = mood; this._music(); }

  _cue(deck, kind, next = false) {
    const want = kind === 'fight' ? this._loud() : this._calm();
    if (deck.el.src && !next && deck.kind === want) return true;
    let list = MUSIC[want]?.length ? MUSIC[want] : MUSIC.title;
    if (next && kind === 'fight' && AFTER[want] && list.length === 1 && this.lastTrack === list[0]) list = MUSIC.fight;      // (not the same piece twice running)
    if (!list.length) return false;
    let track = list[0];
    if (kind === 'fight') {         // the fight tracks play in a shuffled order, never the same one twice running
      // (each kind goes on through its own shuffled pile, whatever came between)
      const of = list === MUSIC[want] ? want : 'fight', piles = this.piles ??= {}; let P = piles[of];
      if (!P?.length) { const was = P?.last; P = piles[of] = list.slice().sort(() => Math.random() - 0.5); if (P.length > 1 && P[0] === was) P.push(P.shift()); }
      track = this.lastTrack = P.last = P.shift();
    }
    if (deck === this.deck?.calm) this._goOn(deck, track[0]);
    deck.el.src = `${BASE}music/${track[0]}.mp3`;
    if (deck.clear) deck.clear.gain.value = CLEAR[track[0]] ?? 0;
    deck.level = track[1] ?? 1; deck.kind = want; deck.track = track[0]; deck.still = false;
    this._note('music', track[0]);
    return true;
  }

  // A calm piece he comes back to (from a briefing, the hangar) goes on from where he left it, a second before, not from its first bar again; after a quarter of an hour it begins anew.
  _goOn(deck, next) {
    const el = deck.el, S = this.spots ??= new Map(), now = performance.now(); if (deck.track && el.currentTime > 4) S.set(deck.track, [el.currentTime - 1, now]);
    const was = S.get(next); if (!was || now - was[1] > 900000) return; S.delete(next);
    el.addEventListener('loadedmetadata', () => { if (deck.track === next) try { el.currentTime = was[0] < (el.duration || 0) - 5 ? was[0] : 0; } catch (e) { /* from its first bar, then */ } }, { once: true });
  }

  // An audio element may only be started by code once it has been started from a tap. So on the first tap, start both.
  _primeDecks() {
    if (!this.deck) return;
    for (const k of ['fight', 'calm']) {
      const d = this.deck[k];
      if (d.primed || !this._cue(d, k)) continue;
      d.primed = true;
      const wanted = this._wants(k);
      const p = d.el.play();
      if (p && p.then) p.then(() => { if (!this._wants(k)) d.el.pause(); }).catch(() => { d.primed = false; });
      if (!wanted) d.el.muted = true;
    }
    const n = this.deck.next; if (n.primed) return;
    n.primed = true; n.el.src = SILENCE; const p = n.el.play(); p?.catch?.(() => { n.primed = false; });
  }
  _wants(k) { return MUSIC_LEVEL[this.level.music] > 0 && !document.hidden && this.scene !== 'off' && (k === 'fight') === LOUD.has(this.scene); }

  // Which music: 'off', 'title', 'fight', 'pause', for the other screens 'hangar', 'brief' and 'debrief', and in
  // flight 'boss', 'storm' and 'low' in place of 'fight' (each falls back to a kind there is: see _calm and _loud).
  setScene(scene) { if (LOUD.has(scene) && this.scene !== 'pause' && !LOUD.has(this.scene)) this.fresh = true; this.scene = scene; if (LOUD.has(scene)) this.flown = scene; else if (scene !== 'pause') this.flown = null; if (scene === 'hangar') this.clips.trim(); if ((scene === 'hangar' || scene === 'debrief') && this.ctx && this.level.voices) this._expect('ground'); this._music(); }

  // A short piece of music played once over everything: 'win' or 'lose'. The looping music steps back while it plays.
  async sting(name) {
    const track = MUSIC.sting?.[name];
    if (!track || !this.ctx || MUSIC_LEVEL[this.level.music] <= 0) return;
    this._note('sting', name);
    const ask = this.stingAsk = (this.stingAsk ?? 0) + 1;
    try {
      const buf = await this.clips.load('music', track[0]);
      if (ask !== this.stingAsk) return;                 // (it was called off, or another asked for, while this one was fetched)
      const c = this.ctx, src = c.createBufferSource(), g = this._gain(track[1] ?? 1);
      src.buffer = buf; src.connect(g); g.connect(this.bus.music);
      src.start(); this.stingNow = { src, g };
      this.stingEnd = performance.now() + Math.max(0, buf.duration - 1.5) * 1000;
      this._music();
      clearTimeout(this.stingT);
      this.stingT = setTimeout(() => this._music(), Math.max(0, buf.duration - 1.5) * 1000 + 30);
    } catch (e) { /* no sting this time */ }
  }
  // Fade out whatever sting is playing, or about to: what it was for is over. The loops come back.
  endSting(secs = 0.8) {
    this.stingAsk = (this.stingAsk ?? 0) + 1;
    const s = this.stingNow; this.stingNow = null;
    if (!s || !this.ctx || performance.now() > this.stingEnd + 1500) return;
    s.g.gain.setTargetAtTime(0, this.ctx.currentTime, secs / 3); s.src.stop(this.ctx.currentTime + secs * 2);
    this.stingEnd = 0; clearTimeout(this.stingT); this._music();
  }

  _music() {
    if (!this.ctx || !this.deck) return;
    const t = this.ctx.currentTime, vol = MUSIC_LEVEL[this.level.music];
    this.bus.music.gain.setTargetAtTime(vol * STEP[this.step][0] * this.sunk, t, 0.25);
    const sting = performance.now() < this.stingEnd;          // a sting is playing: the loops wait, silent, until it is nearly over
    for (const k of ['fight', 'calm']) {
      const d = this.deck[k], on = this._wants(k);
      d.gain.gain.cancelScheduledValues(t);
      clearTimeout(d.timer);
      if (k === 'fight' && !on) this._unturn();
      if (k === 'fight' && on && this.fresh) {      // a new flight: a piece of its own from the beginning (not the rest of the last one's)
        this.fresh = false; this.conductor?.reset(); this._heat('fight', 0);
        if (d.el.src && d.el.currentTime > 4) { d.swapping = false; this._cue(d, k, true); }
      }
      if (k === 'fight' && on && this.turning && d.kind === this._loud() && this.deck.next.kind !== d.kind) this._unturn();      // (it was wanted for a moment only)
      if (k === 'fight' && on && d.still && d.kind === this._loud() && !this.turning && this.conductor.now !== 'still' && d.kind !== 'low') this._cue(d, k, true);      // (it had ended, and the next was put off by the pause menu)
      // in the air, with a piece under way: the new kind comes in on the next bar
      if (k === 'fight' && on && d.el.src && !d.swapping && d.kind !== this._loud() && !sting && !d.el.paused && performance.now() - d.since > 2500 && this._turn(true)) continue;
      if (on && d.el.src && d.kind !== (k === 'calm' ? this._calm() : this._loud()) && !d.swapping) {
        // a different kind of track is wanted: fade this one out first, then come back and change it
        d.swapping = true;
        d.gain.gain.setTargetAtTime(0, t, 0.08);
        d.timer = setTimeout(() => this._music(), 320);
        continue;
      }
      d.swapping = false;
      if (on && this._cue(d, k)) { d.el.muted = false; if (d.el.paused !== false) d.since = performance.now(); d.el.play().catch(() => {}); }
      d.gain.gain.setTargetAtTime(on && !sting && !d.still ? d.level : 0, t, on ? 0.5 : 0.3);
      if (!on) d.timer = setTimeout(() => { if (!this._wants(k)) d.el.pause(); }, 1400);       // once it has faded; it keeps its place
    }
  }

  // ---- the conductor's hands (what he asks for: src/conductor.js)
  // Seconds until the next bar of the piece on this deck begins (or half a bar, when the bars are long), `least` from now at the soonest.
  _barIn(d, least = 0.05) {
    const m = MAP[d.track], at = d.el.currentTime; if (!m || !(at >= 0) || d.el.paused) return least;
    const bar = m[0] > 2.2 ? m[0] / 2 : m[0], n = (at + least - m[1]) / bar;
    return least + (Math.ceil(n - 1e-6) - n) * bar;
  }
  // The next piece, on the bar: it is laid on the spare deck now and tried there without a sound (a phone fetches nothing before it is
  // asked to play), then starts as the one that plays goes away over part of a bar. In the middle of a fight it starts where it has got
  // going, else from its own beginning. False when there is no spare that may be started: then it is changed in its place.
  _turn(mood = false) {
    const a = this.deck?.fight, b = this.deck?.next; if (!b?.primed) return false;
    if (this.turning) { if (!mood || b.kind === this._loud()) return true; this._unturn(); }
    const T = this.ctx, C = this.conductor; clearTimeout(b.timer); b.gain.gain.cancelScheduledValues(0); b.gain.gain.setTargetAtTime(0, T.currentTime, 0.01);
    this._cue(b, 'fight', true); b.el.muted = false;
    const ask = this.ask = {}, from = !mood && C.hot ? MAP[b.track]?.[2] ?? 0 : 0; let ready = false, tries = 0;
    const p = b.el.play(); if (p?.then) p.then(() => { if (this.ask !== ask) return; b.el.pause(); try { b.el.currentTime = from; } catch (e) { /* from its beginning, then */ } ready = true; }, () => { if (this.ask === ask) { b.primed = false; this._unturn(); this._inPlace(); } }); else ready = true;
    const at = () => {
      if (!this.turning) return;
      if (!ready && tries++ < 6) { this.turning = setTimeout(at, 1000 * this._barIn(a, 0.1)); return; }      // (not here yet: the bar after)
      this.turning = 0; this.ask = null; if (!ready) { b.el.pause(); this._inPlace(); return; } if (!this._wants('fight') || this.paused) return;
      const t = T.currentTime, bar = MAP[a.track]?.[0] ?? 2, gone = a.still ? 0.05 : mood || C.now === 'lift' ? bar / 6 : bar / 4;
      this.deck.fight = b; this.deck.next = a; b.swapping = a.swapping = false; b.since = performance.now(); if (mood) C.now = 'fight';
      a.gain.gain.cancelScheduledValues(t); a.gain.gain.setTargetAtTime(0, t, gone); clearTimeout(a.timer); a.timer = setTimeout(() => { if (a !== this.deck.fight) a.el.pause(); }, gone * 6000);
      b.gain.gain.cancelScheduledValues(t); b.gain.gain.setTargetAtTime(performance.now() < this.stingEnd ? 0 : b.level, t, 0.03); b.el.play().catch(() => {});
      this._note('bar', b.track);
      if (b.kind !== this._loud()) this._music();
    };
    this.turning = setTimeout(at, 1000 * (a.still ? 0.35 : this._barIn(a, 0.35)));
    return true;
  }
  // ...without a spare: the same deck, another piece.
  _inPlace() {
    const d = this.deck.fight, t = this.ctx.currentTime; this._cue(d, 'fight', true); if (!this._wants('fight') || this.paused) return;
    d.since = performance.now(); d.gain.gain.cancelScheduledValues(t); d.gain.gain.setTargetAtTime(d.level, t, 0.2); d.el.play().catch(() => {});
  }
  _unturn() { if (this.turning) { clearTimeout(this.turning); this.turning = 0; this.ask = null; this.deck.next.el.pause(); } }
  // The piece that plays made to suit: from the next bar, over about a bar (coming up) or two (going down).
  _heat(to, wait = this._barIn(this.deck.fight)) {
    const T = this.tune; if (!T || T.to === to) return; const was = T.to; T.to = to;
    const [loud, top, up] = HEAT[to], t = this.ctx.currentTime + wait, bar = MAP[this.deck.fight.track]?.[0] ?? 2, k = to === 'rest' || to === 'still' ? bar * 0.7 : was === 'lift' ? bar * 0.5 : bar * 0.16;
    for (const [p, v] of [[T.heat.gain, loud], [T.cut.frequency, top], [T.lift.gain, up]]) { p.cancelScheduledValues(t); p.setTargetAtTime(v, t, k); }
  }
  // The piece ends: from the next bar, over two of them. The next one is asked for when there is somebody to play it for.
  _still() {
    const d = this.deck.fight, t = this.ctx.currentTime + this._barIn(d), bar = MAP[d.track]?.[0] ?? 2;
    d.gain.gain.cancelScheduledValues(t); d.gain.gain.setTargetAtTime(0, t, bar * 0.6); d.still = true;
  }
  // Three times a second in flight.
  _score(s) {
    const d = this.deck?.fight, C = this.conductor; if (!d || !this._wants('fight') || performance.now() < this.stingEnd) return;
    const cb = s.combat, P = s.flight.pos, m = MAP[d.track], at = d.el.currentTime ?? 0; let near = 1e9, left = 0, busy = false, any = false;
    for (const e of cb.enemies) if (e.alive) { any = true; if (!e.quiet && !e.ship && !e.site) left++; const r = Math.hypot(e.pos.x - P.x, e.pos.y - P.y, e.pos.z - P.z) * (e.ship || e.site ? 2 : 1); if (r < near && !e.quiet) near = r; }      // (what cannot follow the jet is no fight until it is close)
    if (cb.fortress?.dist < near) near = cb.fortress.dist; if (cb.cruiser?.dist < near) near = cb.cruiser.dist;
    for (const x of cb.missiles) if (x.alive) { busy = true; if (!x.mine && x.target?.isPlayer && any) near = Math.min(near, 1000); }      // (one coming in, from a site far off too)
    if (cb.gunT != null && cb.now - cb.gunT < 4) busy = true;
    const run = game.missions?.run, left1 = run && !run.over && run.lim?.time ? run.lim.time - run.time : 1e9, kind = this._loud();
    const to = C.look(0.33, { near, busy, left, minute: left1 < 60, heard: at, more: (MUSIC[kind]?.length ?? 0) > 1, own: kind === 'duel' || kind === 'home' || kind === 'low' || kind === 'mist' || kind === 'last' || s.film });
    if (to === 'still') this._still(); else if (to) { this._heat(to); if (C.next && !this._turn()) this._inPlace(); }
    // its last full bar: the next one takes over there, and nobody waits for the end of the file
    if (m && at > m[3] - 0.7 && !this.turning && C.now !== 'still' && !d.el.paused) { if (kind === 'low') { if (!d.still) this._still(); } else if (!this._turn()) this._inPlace(); }
  }

  _visible() {
    if (!this.ctx) return;
    if (document.hidden) { this._unturn(); this.deck.next.el.pause(); for (const k of ['fight', 'calm']) this.deck[k].el.pause(); this.ctx.suspend().catch(() => {}); }
    else { this.ctx.resume().catch(() => {}); this._music(); }
  }

  // ---------------------------------------------------------------- settings
  setMusic(v) { this.level.music = v; this.store?.set('music', String(v)); this._music(); }
  setEffects(v) { this.level.effects = v; this.store?.set('effects', v ? '1' : '0'); if (this.ctx) this.effects.gain.setTargetAtTime(v ? 1 : 0, this.ctx.currentTime, 0.05); }
  // true or '1': everybody talks. 'less': only what matters. false or '0': nobody.
  get voicesAre() { return !this.level.voices ? '0' : this.level.chatter === 'less' ? 'less' : '1'; }
  setVoices(v) {
    const less = v === 'less'; v = less || v === true || v === '1';
    this.level.voices = v; this.store?.set('voices', v ? '1' : '0');
    if (v && this.state === 'ready') { this._loadVoices(); if (this.awaited) { const w = this.awaited; this.awaited = null; this.expect(w); } }
    if (v) { this.level.chatter = less ? 'less' : 'full'; this.store?.set('chatter', this.level.chatter); }
    if (!this.ctx) return;
    this.bus.voice.gain.setTargetAtTime(v ? 1 : 0, this.ctx.currentTime, 0.05);
    if (!v) { this._cut(this.radio); this._cut(this.cockpit); this.radio.queue.length = 0; this.cockpit.queue.length = 0; }
  }

  // Stop the radio and the gun at once: the sortie is over.
  // A line that was asked for and no longer holds (he has turned to another target since) is taken back while it still waits. Somebody who is talking already finishes.
  unsay(key) { const n = this.radio.queue.length; this.radio.queue = this.radio.queue.filter(q => q.key !== key); return this.radio.queue.length < n; }
  hush() {
    if (!this.ctx) return;
    this._cut(this.radio); this._cut(this.cockpit); this.radio.queue.length = 0; this.cockpit.queue.length = 0; this._gunStop(); for (const q of this.late) q.name = ''; this.places.clear();
  }

  setPaused(v) {
    this.paused = v;
    if (!this.ctx) return;
    this.live.gain.setTargetAtTime(v ? 0 : 1, this.ctx.currentTime, 0.05);
    if (v) this._fade('none', 0.2);      // (nobody is talking now: the menu's music is not held down by a line that was cut off)
    if (v) { this._cut(this.radio); this._cut(this.cockpit); this.radio.queue.length = 0; this.cockpit.queue.length = 0; this._gunStop(); }
    this.setScene(v ? 'pause' : this.flown ?? 'fight');
  }

  // ---------------------------------------------------------------- loading
  // First what is heard in the first seconds of a flight (this aircraft's engine, the burner, the guns), then the rest of
  // the common ones. Of the rare effects only the bytes, ready in a moment when they are wanted. (docs/SOUND.md, "What it weighs")
  async _load() {
    const S = this.clips, files = l => l.flatMap(k => SFX[k]?.files ?? []), get = f => S.load('sfx', f).catch(() => { /* that effect stays silent */ });
    const first = files([...new Set([this.loopInside, this.loopOutside, ...FIRST])]);
    S.keep('sfx', files(KEEP), true, true); this._engineLoops();
    await Promise.all(first.map(get));
    await Promise.all(files(KEEP).filter(f => !S.has('sfx', f)).map(get));
    await Promise.all(Object.keys(SFX).filter(everywhere).flatMap(k => SFX[k].files).filter(f => !S.has('sfx', f)).map(f => S.fetch('sfx', f).catch(() => {})));
    this.state = 'ready';
    if (this.level.voices) await this._loadVoices();
    this.voicesReady = true;
  }
  // The radio's own lines, a few at a time; a mission's come with its briefing (expect), the ground's with the hangar and the debrief.
  async _loadVoices() {
    if (this.voicing) return; this.voicing = true;
    const S = this.clips, shouts = SHOUTS.flatMap(k => VOICE[k]?.lines.flatMap(l => l.slice(1)) ?? []);
    if (this.awaited) { const w = this.awaited; this.awaited = null; this.expect(w); }
    S.keep('voice', shouts, true, true); for (const f of shouts) await S.load('voice', f).catch(() => {});
    await S.pack('any', 4); await S.pack('ch', 2);
  }
  // This aircraft's two engine loops stay ready; the last one's may go.
  _engineLoops() {
    const S = this.clips, now = [this.loopInside, this.loopOutside].flatMap(k => SFX[k]?.files ?? []);
    if (this.engineHeld) S.keep('sfx', this.engineHeld.filter(f => !now.includes(f)), false);
    S.keep('sfx', now); this.engineHeld = now;
    if (this.state === 'ready') for (const f of now) S.warm('sfx', f);
  }
  // Once a second in flight: what may be heard before long is made ready while there is time.
  _foresee(s) {
    const S = this.clips, want = (...names) => { for (const n of names) { const l = SFX[n]?.files; if (l) for (const f of l) S.warm('sfx', f); } };
    const cb = s.combat, W = s.scenery; let ships = false, sites = false, heavy = false;
    if (cb.enemies) for (const e of cb.enemies) if (e.alive) { if (e.ship) ships = true; else if (e.site) sites = true; else if (e.kind === 'heavy' || e.kind === 'gunship' || e.kind === 'skimmer' || e.aircraft === 'transport') heavy = true; }
    if (ships || sites) want('flak', 'shipGun', 'fuelBlast');
    if (ships) want('shipSink', 'shipBreak'); if (sites) want('towerFall');
    if (heavy) want('flybyHeavy', 'breakUp', 'bigBoom');
    if (s.view === 'cockpit') want('cabinLoop', 'breathCalm');
    if ((W?.rain ?? 0) > 0.05) want('rainLoop', 'stormLoop', 'thunderNear', 'thunderFar');
    if (W?.heard?.leaf) { if ((W.rain ?? 0) > 0.05) want('leafRainLoop'); want(W.heard.jungleNight > 0 ? 'jungleNightLoop' : 'jungleLoop'); }          // (the fall and the market come as he comes near them: _loop asks for them itself)
    if (game.boss?.on || game.boss?.omenK > 0) want('bossHorn', 'bossGroan', 'bossCharge', 'bossBlast', 'bossTear', 'bossDeath');
    if (cb.fortress?.dist < 2e4) { want(cb.fortress.S?.loop ?? 'fortressLoop', 'bigBoom', 'strikeNear', 'hullGroan', 'beamStart', 'fortressFall', 'bombDrop'); this._expect('fw'); }
    if (cb.cruiser?.dist < 2e4) { want('bigBoom', 'hullGroan', 'beamStart', 'fortressFall', 'bombDrop'); this._expect('cr'); }
    if (cb.hideout?.on) { want('gates', 'hullGroan', 'bigBoom'); this._expect('uq'); }
    if (this.chatter.gorgeT > 0) want('gorgeLoop', 'scrape', 'rockHit');
    if ((s.flight.agl ?? 1e9) < 250) want('skim', 'sprayLoop');
    if (W?.front) want('gustFront');
    if (cb.submarine?.on ?? cb.submarine?.busy) { want('wells', 'shipSink', 'hullGroan', 'launchBig'); this._expect('sb'); }
    if (game.school?.on) this._expect('sc');
    if (cb.enemies) for (const e of cb.enemies) if (e.alive && (e.kind === 'heli' || e.kind === 'lifter')) { want('rotorLoop', 'heliCrash', 'rockets'); break; }
    if (W?.north) { const dx = near(W.north.x - s.flight.pos.x), dz = near(W.north.z - s.flight.pos.z); if (dx * dx + dz * dz < 8e7) want('coldWind', 'iceFall'); }
    if ((s.flight.gear ?? 0) > 0.05) want('touchDown', 'rollOut', 'trap', 'deckClunk');
    this.places.wants(want, s);
    want('boomFar', 'pass', 'eject', 'splashBig');
  }

  // ---------------------------------------------------------------- what happened in the fight
  event(name, a, b, c) {
    if (!this.ctx) return;
    this.chatter.event(name, a, b, c); this.conductor?.event(name, a, b);
    switch (name) {
      case 'launch':                    // a: the missile
        if (a.mine) { this.play('launch', { gain: 1 }); if (SFX.rideLoop) this.clips.warm('sfx', SFX.rideLoop.files[0]); }      // (he may ride behind it: a ride lasts three seconds, so its motor has to be ready)
        else {
          this.play('launch', { pos: a.pos, gain: 0.9, ref: 900 });
          this.say('bMissile', { pri: 6, every: 2.5, ttl: 1.5 });
          if (!this.say('warn', { pri: 8, every: 40, ttl: 1.5, wait: 0.15 })) this.say('eFox', { pri: 2, every: 6, chance: 0.6, ttl: 1.2 });
        }
        break;
      case 'explode': this.boom(a, b); break;                                   // a: where, b: how big
      case 'gunhit':
        if ((this.cool.gunhit ?? 0) <= this.clock) { this.cool.gunhit = this.clock + 0.1; this.play('hits', { pos: a, gain: 0.9, ref: 600 }); }
        break;
      case 'flare':                     // a: flares left
        this.play('flare', { gain: 1 });
        if (a === 0) this.say('bFlares', { pri: 3, every: 8, wait: 0.7, ttl: 3 });
        break;
      case 'eject': this.play('eject', { pos: b, gain: 1.2, ref: 700 }); break;           // a: a friend, or null; b: where
      case 'rock': this.play('rockHit', { pos: a, gain: 1.2, ref: 900 }); break;            // a missile on stone (its blast is sent too)
      case 'hideout:gates': { const e = this.fight?.hideout?.ship; if (e) this.play('gates', { pos: e.pos, gain: 1.2, ref: 1300 }); break; }
      // (up through the sea, and as its back comes clear the wells along it open)
      case 'sub:up': if (a?.pos) { this.wellsAt = this.clock + 2.6; this.wellsOf = a; } break;
      // an aircraft that comes down in the sea: a tower of water. And a helicopter's end is its own: the blades strike (a: which; b: it struck something)
      case 'breakup': {
        if (!a?.pos) break;
        if (a.kind === 'heli' || a.kind === 'lifter') this.play('heliCrash', { pos: a.pos, gain: 1.2, ref: 1200 });
        if (b && a.pos.y < 7) this.play('splashBig', { pos: a.pos, gain: 1.2, ref: 1100, delay: 0.1 });
        break;
      }
      case 'landing:touch': if (a?.landed !== false) this.places.tell('home'); break;      // (down, and rolled to a stop: src/place-sound.js answers)
      case 'engine:out': this.say('engineout', { who: 'awacs', text: "He's lost an engine. Finish him off.", pri: 2, every: 45, wait: 0.8, ttl: 3 }); break;      // (src/ends.js)
      case 'flak:open': this.say('flakOpen', { pri: 4, every: 60, ttl: 2 }); break;       // shells that burst near (src/gunfire.js)
      case 'guns:open': this.say('bGuns', { pri: 5, every: 12, ttl: 1.5 }); break;      // an enemy's guns after a quiet while (src/gunfire.js)
      case 'landing:wheels': this.rolling = a > 0 ? (b ? 1 : 0.7) : 0; break;      // a: how hard they came down, under 0 for a bounce; b: the nose wheel
      case 'enemyFlare': this.play('flare', { pos: a, gain: 0.7, ref: 350 }); break;
      case 'hit':                       // a: the player's damage after the hit, b: what hit, c: true for a graze
        if (c === true && a < 100) {
          // a round or a flak burst that only took a little off, and there may be ten a second: a rattle on the
          // airframe, not a missile's bang each time, and Sundial does not call every one
          // (an effect of its own, 'graze', is asked for; until it is recorded the gun's hits stand in)
          if ((this.cool.graze ?? 0) <= this.clock) { this.cool.graze = this.clock + 0.12; this.play(SFX.graze ? 'graze' : 'hits', { gain: 0.8 }); }
          this.say('hit', { pri: 4, every: 25, wait: 0.3, ttl: 2 });
          if (a >= 66) this.say('bDamage', { pri: 5, every: 10, wait: 0.9, ttl: 3 });
          break;
        }
        this.play('hit', { gain: 1 });
        if (a >= 100) {
          this._flameout();
          this.say('down', { pri: 9, every: 1, wait: 0.5, ttl: 4 });
          this.say('eKill', { pri: 2, wait: 2.8, ttl: 5, chance: 0.7, every: 3 });
        } else {
          // (hurt badly: the cockpit says so, and Sundial after it. One of them is enough: he can read the rest)
          if (a < 66 || !this.say('critical', { pri: 6, every: 20, wait: 2.6, ttl: 5 })) this.say('hit', { pri: 7, every: 12, wait: 0.3, ttl: 2 });
          if (a >= 66 && SFX.masterAlarm) this.play('masterAlarm', { gain: 1, dry: true, delay: 0.25 });
          if (a >= 66) { this.say('bDamage', { pri: 5, every: 10, wait: 0.9, ttl: 3 }); }
        }
        break;
      case 'kill':                      // a: jets left (for a ship: ships afloat), b: 'gun', 'missile', 'ship' or 'friend'
        // (a friend's kill is the friend's: the wingman says his own line, and the player's kill line stays unsaid)
        if (b === 'friend') break;
        // (nobody bails out of a ship on the radio, and its count is not the jets': no "last one" from it)
        if (b === 'ship') { this.say('kill', { pri: 5, every: 1.5, wait: 0.9, ttl: 3.5 }); break; }
        if (SFX.killTick) this.play('killTick', { gain: 1, dry: true });
        this.say('eDown', { pri: 3, every: 5, chance: 0.45, ttl: 1.2 });
        if (a === 1 && this.say('last', { pri: 5, every: 40, wait: 1.1, ttl: 6 })) break;      // ("one left" says that this one is down)
        if (this._instead('kill', { pri: 5, wait: 0.9, ttl: 3.5 })) { /* somebody had something better to say than "bandit down" */ }
        else if (!(b === 'gun' && this.say('gunkill', { pri: 5, every: 30, wait: 0.9, ttl: 3.5 }))) this.say('kill', { pri: 5, every: 12, wait: 0.9, ttl: 3.5 });
        if (a >= 3) this.say('eTaunt', { pri: 1, every: 40, chance: 0.2, wait: 4, ttl: 6 });
        break;
      case 'clear':                     // (and that says that the last one is down)
        if (this.say('clear', { pri: 5, every: 5, wait: 1.6, ttl: 5 })) this.radio.queue = this.radio.queue.filter(q => !/^(kill|gunkill|last)$/.test(q.key));
        break;
      case 'lockBroken':                // the lock tone falling away: the target shook it off
        this.beep(980, 0.14, 0.09, 'triangle', 0, 0.55);
        this.say('bLockLost', { pri: 3, every: 10, ttl: 1.5 });      // (the cockpit voice, once that line is recorded: until then it is refused quietly)
        break;
      case 'wave':                      // a: wave number
        this.say(a === 1 ? 'start' : 'wave', { pri: 6, every: 3, ttl: 6 });
        this.say('eEngage', { pri: 2, every: 20, chance: 0.8, wait: 5, ttl: 7 });
        break;
      case 'miss': this.say('miss', { pri: 2, every: 6, chance: 0.7, ttl: 2 }); break;
      case 'evaded': if (!this._instead('evade', { pri: 4, wait: 0.4, ttl: 2.5 }) && !this.say('evade', { pri: 4, every: 5, ttl: 2.5 })) this.say('eFast', { pri: 2, every: 12, chance: 0.6, ttl: 3 }); break;
      case 'enemyHit': this.say('eHit', { pri: 3, every: 6, chance: 0.7, ttl: 1.5 }); break;
      case 'enemyEvade': this.say('eLock', { pri: 2, every: 10, chance: 0.6, ttl: 1.5 }); break;
      case 'respawn': this.say('back', { pri: 5, every: 3, ttl: 4 }); break;
    }
  }

  // Something quicker than its own sound goes by in silence, and then the crack of it: later the farther off it passed. (Friends and
  // enemies seldom are; a diving ace is. The boom's recording is the one the player's own jet has, thinner.)
  _crack(e) {
    const M = (e.speed ?? 0) / SOUND; if (M < 1.03) return;
    this.crackAt = this.clock + this.due + this.miss / SOUND * Math.sqrt(1 - 1 / (M * M)); this.crackOf = e; this.crackK = clamp(1.15 - this.miss / 900, 0.4, 1);
  }
  _goingBy(e, dx, dy, dz, d, dt, gain) {
    if (d > 1700) { e.hearAt = undefined; return; }
    const due = this._passes(e, dx, dy, dz, dt, 0.9, e.speed > SOUND * 1.03 ? 900 : 380);      // (a crack carries further than a roar)
    if (due >= 0 && !(e.heardAt > this.clock)) { e.heardAt = this.clock + 5; this.due = due; this._crack(e); if (this.miss < 380) this.play(e.kind === 'skimmer' && SFX.skimmerBy ? 'skimmerBy' : (e.kind === 'heavy' || e.kind === 'gunship' || e.kind === 'skimmer' || e.aircraft === 'transport') && SFX.flybyHeavy ? 'flybyHeavy' : 'flyby', { pos: e.pos, gain, ref: 900, of: e, due }); }
  }

  _instead(kind, o) { const l = this.level.voices && !this.paused ? this.chatter.instead(kind) : null; return !!l && this.say(l[0], { ...o, who: l[1], text: l[2], every: 600 }); }

  _gunStop() {
    const g = this.gun;
    if (g.voice && SFX.gunTail) this.play('gunTail', { gain: 1 });      // the last rounds rolling away
    const over = this.clock - (g.at ?? 0) > 0.36;      // (its rounds are out: the echo may roll off by itself)
    if (g.voice) { g.voice.gain.gain.setTargetAtTime(0, this.ctx.currentTime, over ? 0.16 : 0.035); try { g.voice.src.stop(this.ctx.currentTime + (over ? 0.8 : 0.2)); } catch (e) { /* ended already */ } g.voice = null; }
    g.next = 0;
  }

  // What the world does near by, now and then: the wells of the submarine opening, a front going over, ice falling off the glacier,
  // the crack of something that went past faster than sound.
  _around(dt, s, f) {
    const W = s.scenery;
    if (this.wellsAt && this.clock >= this.wellsAt) { this.wellsAt = 0; const u = this.wellsOf; this.wellsOf = null; if (u?.pos && u.alive !== false) this.play('wells', { pos: u.pos, gain: 1.2, ref: 1500 }); }
    if (this.crackAt && this.clock >= this.crackAt) { this.crackAt = 0; const e = this.crackOf; this.crackOf = null; if ((this.cool.sonic ?? 0) <= this.clock) { this.cool.sonic = this.clock + 3; this.play('sonicBoom', { gain: 0.8 * this.crackK, rate: 1.12, pos: e?.pos, ref: 4000, lag: 0 }); } }
    // a front: how far the new weather has come here, 0 to 1. The gust is at its worst as the line goes over
    const F = W?.front, k = F?.share ? F.share(f.pos.x, f.pos.z) : -1;
    if (k >= 0 && this.frontK >= 0 && this.frontK < 0.36 && k >= 0.36 && (this.cool.front ?? 0) <= this.clock) { this.cool.front = this.clock + 30; this.play('gustFront', { gain: s.view === 'cockpit' ? 0.8 : 1 }); }
    this.frontK = k;
    // the glacier breaks off where the water begins: every half minute or so with somebody near to hear it
    if (this.clock >= (this.iceAt ?? 0)) {
      this.iceAt = this.clock + 4;
      const ice = W?.north?.glacier?.[0]; if (!ice) return;
      const dx = near(ice.x - f.pos.x), dz = near(ice.z - f.pos.z), d = Math.sqrt(dx * dx + dz * dz);
      if (d < 3200 && f.pos.y < 1800) { this.iceAt = this.clock + 18 + Math.random() * 34; const p = this.icePos ??= { x: 0, y: 40, z: 0 }; p.x = f.pos.x + dx + rnd(250); p.z = f.pos.z + dz + rnd(120); this.play('iceFall', { pos: p, gain: 1.3, ref: 1500 }); }
    }
  }

  // ---------------------------------------------------------------- every frame
  // s: { flight, combat, camera, view, started, input }
  update(dt, s) {
    const c = this.ctx;
    if (!c || c.state !== 'running') return;
    if (this.paused) return;
    this.clock += dt;
    const f = s.flight, cb = s.combat, dead = s.started && cb.player.dead;
    s.dead = dead; this.fight = cb;
    const m = s.camera.matrixWorld.elements;
    this.ear.x = m[12]; this.ear.y = m[13]; this.ear.z = m[14]; this.ear.rx = m[0]; this.ear.ry = m[1]; this.ear.rz = m[2];
    if (this.clock >= this.engineAt) { this.engineAt = this.clock + 0.05; this._engineUpdate(s); }
    this._channel(this.radio); this._channel(this.cockpit); this.filled += ((this.radio.cur ? 1 : 0) - this.filled) * Math.min(1, dt / 15);
    if (s.started && this.clock >= (this.foreseeAt ?? 0)) { this.foreseeAt = this.clock + 1; this._foresee(s); }
    if (!s.started) { this._duck(false); if ((this.menusT = (this.menusT ?? 0) + 1) % 20 === 1) this._menusReady(s.place); this.chatter.flying = false; this.air.quiet = 0; this.places.rest(); return; }
    if (this.movers.length) this._follow(dt);
    if (this.late.length) this._arrivals();
    if (this.clock >= this.lookAt) { this.lookAt = this.clock + 0.33; this._score(s); }

    // the afterburner lighting: a thump as the fuel catches, under the rush of it
    if (f.boost > 0.5 && this.prevBoost <= 0.5 && !dead && !this.kind.dry && (this.cool.burner ?? 0) <= this.clock) {
      this.cool.burner = this.clock + 2;
      this.play('burner', { gain: 0.9 });
      for (const [after, rate, loud] of this.kind.light) this.play('burnerLight', { gain: loud, rate, delay: after });
    }
    if (f.boost <= 0.5 && this.prevBoost > 0.5 && !dead && !this.kind.dry && (this.cool.burnerOut ?? 0) <= this.clock) { this.cool.burnerOut = this.clock + 1.2; this._burnerOut(); }
    this.prevBoost = f.boost;
    // the weapon bay's doors: the clunk as they open into the air, and a smaller one as they shut
    const bay = s.bay ?? f.bay ?? 0;
    if (!dead && (bay > 0.05) !== (this.prevBay > 0.05)) this.play('bayDoor', bay > 0.05 ? { gain: 1, dry: true } : { gain: 0.6, rate: 1.1, dry: true });
    this.prevBay = bay;
    // the wheels coming down for a landing (up again, and the take-off film's, are main.js's: film.onGear)
    const legs = f.gear ?? 0;
    if (legs > 0.5 && !(this.prevLegs > 0.5) && !dead && !s.film && f.speed > 60) this.play('gearDown', { dry: s.view === 'cockpit' });
    this.prevLegs = legs;
    // through Mach 1: the boom (main.js jolts the camera and the controller on the same frame)
    if (f.sonic > 0 && !dead && (this.cool.sonic ?? 0) <= this.clock) { this.cool.sonic = this.clock + 4; this.play('sonicBoom', { gain: 1 }); }
    // the airframe creaks as the G comes on, and again if the pull is held; the pilot breathes hard under a long one
    const G = f.g ?? 1;
    if (!dead && G > 5.2 && (this.gPrev <= 5.2 || G > 7) && (this.cool.creak ?? 0) <= this.clock) {
      this.cool.creak = this.clock + 2.6 + Math.random() * 1.5;
      this.play('creak', { gain: clamp(0.5 + (G - 5) * 0.14, 0.5, 1.1), vary: 0.12 });
    }
    this.gPrev = G;
    if (!dead && (f.strain ?? 0) > 0.22 && this.clock >= this.breathAt) { this.breathAt = this.clock + 2.3; this.play('breath', { gain: clamp(0.5 + f.strain * 0.6, 0.5, 1.1), dry: true }); }
    // (two effects asked for and not recorded yet: each plays by itself once it is in src/sounds.js. `brakeOut`,
    // the air brake opening into the airflow; `rattle`, the cockpit's fittings rattling low over the sea at speed)
    const brake = f.brake ?? 0;
    if (SFX.brakeOut && brake > 0.5 && this.prevBrake <= 0.5 && f.speed > 150 && !dead) this.play('brakeOut', { gain: clamp(f.speed / 400, 0.4, 1) });
    this.prevBrake = brake;
    if (SFX.rattle && !dead && (f.low ?? 0) > 0.6 && (this.cool.rattle ?? 0) <= this.clock) { this.cool.rattle = this.clock + 1.4; this.play('rattle', { gain: 0.5 + 0.5 * f.low }); }

    this._around(dt, s, f); this.places.update(dt, s);

    // the gun: a burst that repeats for as long as rounds are going out (the recording is half a second of rounds and
    // half of echo: the next begins as the rounds end, or a long burst would stutter)
    const firing = !dead && cb.gunT != null && cb.now - cb.gunT < 0.09;
    if (firing) { if (this.clock >= this.gun.next) { this.gun.voice = this.play('gun', { gain: 1, vary: 0.03 }); this.gun.at = this.clock; this.gun.next = this.clock + 0.42; } }
    else if (this.gun.next) this._gunStop();

    // lock-on: beeps that close up as the lock builds, then a steady quick pip
    const T = this.tone;
    if (cb.target && !dead && cb.lock > 0.02) {
      T.lock -= dt;
      if (cb.locked) {
        if (!T.wasLocked) { this.beep(1320, 0.07, 0.2); this.beep(1760, 0.12, 0.2, 'sine', 0.08); T.lock = 0.32; this._note('tone', 'locked'); }
        else if (T.lock <= 0) { this.beep(1760, 0.035, 0.12); T.lock = 0.16; }
      } else if (T.lock <= 0) { this.beep(1100, 0.05, 0.16); T.lock = lerp(0.36, 0.1, cb.lock); this._note('tone', 'locking'); }
    } else T.lock = 0;
    T.wasLocked = cb.locked;

    // missile warning: a two-tone alarm, quicker as it closes, and climbing in pitch over the last second and a half: the moment to break
    let near = 1e9, side = 0;
    for (const ms of cb.missiles) {
      if (!ms.alive || ms.mine) continue;
      const mx = ms.pos.x - f.pos.x, my = ms.pos.y - f.pos.y, mz = ms.pos.z - f.pos.z, d = Math.hypot(mx, my, mz);
      if (ms.target && ms.target.isPlayer && d < near) { near = d; side = (mx * this.ear.rx + my * this.ear.ry + mz * this.ear.rz) / (d || 1); }
      const due = ms.age > 0.3 && d < 1400 ? this._passes(ms, mx, my, mz, dt, 0.9, 130) : -1;      // one going by, or about to
      if (due >= 0 && !(ms.heardAt > this.clock)) { ms.heardAt = this.clock + 4; this.play(this.clips.has('sfx', SFX.missilePass?.files[0]) ? 'missilePass' : 'pass', { pos: ms.pos, gain: 1.1, ref: 700, of: ms, due }); }
    }
    if (near < 1e9 && !dead) {
      T.warn -= dt;
      if (T.warn <= 0) { T.flip = !T.flip; const every = clamp(near / 6000, 0.09, 0.3); this.from?.pan.setTargetAtTime(clamp(side * 1.1, -0.85, 0.85), c.currentTime, 0.03); this.beep((T.flip ? 980 : 740) * (1 + 0.3 * clamp(1 - near / 1400, 0, 1)), every * 0.8, 0.34, 'square', 0, 0, this.from); T.warn = every; this._note('tone', 'missile'); }
      if (near < 900) this.say('bMissile', { pri: 6, every: 2.5, ttl: 1 });
    } else T.warn = 0;
    this._duck(near < 1e9 && !dead);
    // the small talk, when the radio has been quiet for a while
    if (this.level.voices) {
      const R = this.radio, C = this.cockpit, A = this.air, busy = R.cur || R.queue.length || C.cur || C.queue.length || performance.now() < this.stingEnd;
      A.quiet = busy ? 0 : A.quiet + dt; A.alarm = near < 1e9; A.hidden = this._loud() === 'low' || this._loud() === 'mist';
      this.chatter.update(dt, s, A);
    }

    // stall: a horn, the cockpit voice, and a word from the controller
    if (f.stalled && !dead) {
      T.stall -= dt;
      if (T.stall <= 0) { this.beep(330, 0.16, 0.2, 'sawtooth'); T.stall = 0.3; this._note('tone', 'stall'); }
      this.say('bStall', { pri: 6, every: 2.6, ttl: 1 });
      this.say('slow', { pri: 2, every: 25, wait: 1.5, ttl: 4 });
    } else T.stall = 0;
    if (f.highG > 0.5 && !this.wasHighG) this.say('bOverG', { pri: 3, every: 12, ttl: 1.5 });
    this.wasHighG = f.highG > 0.5;

    // the sea coming up
    if (!dead) {
      const sink = -f.forward.y * f.speed;
      if (sink > 5 && f.pos.y < 900 && (f.pos.y - (f.floor ?? 40)) / sink < 3.2) this.say('bPullUp', { pri: 7, every: 2.2, ttl: 1 });
      else if (!s.film && lowCall(f.pos.y, f.floor ?? 40, sink)) this.say('bAltitude', { pri: 4, every: 6, ttl: 1.5 });      // (not on the runway in the take-off film; not on a level low pass over open water: src/flight.js)
    }

    // the ground going past close: over the top of a ridge, or under one of the gorge's arches
    if (!dead && f.speed > 160) {
      const ground = f.pos.y - (f.agl ?? 1e9); this.overSea = ground < 3;
      const rise = dt > 0 ? (ground - (this.ground ?? ground)) / dt : 0, close = f.agl < 110 && ground > 12;
      let by = close && this.rising > 25 && rise < 5 ? 1 - f.agl / 130 : 0;
      this.rising = close ? Math.max(rise, (this.rising ?? 0) * 0.94) : 0; this.ground = ground;
      const arches = this.chatter.gorgeT > 0 ? s.scenery?.gorge?.arches : null;
      if (arches) for (const a of arches) { const dx = a.x - f.pos.x, dz = a.z - f.pos.z; if (dx * dx + dz * dz < 70 * 70 && f.pos.y < (a.top ?? 1e9)) by = 1; }
      if (by > 0 && (this.cool.ridge ?? 0) <= this.clock) { this.cool.ridge = this.clock + 1.6; if (!this.play(SFX.ridge ? 'ridge' : 'pass', { gain: (0.35 + 0.65 * by) * clamp(f.speed / 380, 0.5, 1.1), rate: SFX.ridge ? 1 : 0.72 })) this.cool.ridge = 0; }
    }

    // other jets: one flashing past close, one sitting behind
    let behind = false;
    for (const e of cb.enemies) {
      if (!e.alive || e.ship || e.site) continue;          // (a ship or a ground site does not whoosh past, or sit on your six)
      const dx = e.pos.x - f.pos.x, dy = e.pos.y - f.pos.y, dz = e.pos.z - f.pos.z, d = Math.hypot(dx, dy, dz) || 1;
      // (closing fast: a head-on or crossing pass, not a jet being followed)
      this._goingBy(e, dx, dy, dz, d, dt, 1.2);
      const ahead = (dx * f.forward.x + dy * f.forward.y + dz * f.forward.z) / d, onMe = -(dx * e.fwd.x + dy * e.fwd.y + dz * e.fwd.z) / d;
      if (d < 1400 && ahead < -0.5 && onMe > 0.94) behind = true;
    }
    // friends go by too (not the one who keeps station on the wing: he never closes fast enough)
    if (cb.friends) for (const e of cb.friends) if (e.alive && e.pos) { const dx = e.pos.x - f.pos.x, dy = e.pos.y - f.pos.y, dz = e.pos.z - f.pos.z; this._goingBy(e, dx, dy, dz, Math.hypot(dx, dy, dz) || 1, dt, 0.9); }
    this.sixT = behind && !dead ? this.sixT + dt : 0;
    if (this.sixT > 1.2) { this.sixT = 0; this.say('six', { pri: 6, every: 40, ttl: 2 }); }
    this.cloudT = cb.targetHidden && !dead ? this.cloudT + dt : 0;
    if (this.cloudT > 1.5) { this.cloudT = 0; this.say('cloud', { pri: 2, every: 30, ttl: 3 }); }
  }
}
