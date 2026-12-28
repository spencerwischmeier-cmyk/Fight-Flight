// The campaign's missions, as data. src/mission-logic.js flies them; src/missions.js shows them.
//
// A mission:
//   id, name, place    (names are made up for this game; the places are the scenery's own islands where they fit)
//   sky       the time of day or weather it is flown in: 'dawn', 'noon', 'dusk', 'overcast' or 'night'
//   kind      what sort of mission it is, in one word, said here so nobody has to guess it from the first objective:
//             'dogfight', 'defence', 'strike', 'hold-out', 'escort', 'low run' or 'hunt' (KINDS; the hangar's medals read it, the briefing shows it)
//   blurb     one line for the mission list
//   brief     what Sundial says at the briefing: keys of lines in src/mission-lines.js
//   expect    what the player should expect, in a line or two
//   suits     { by, text }: one plain line of advice about the aircraft to bring, and what the mission leans on
//             ('armour', 'turn', 'speed' or 'missiles': the briefing says when the aircraft being flown is strong
//             or weak in it). Advice only: every aircraft may fly every mission.
//   lives     how many times the player may be shot down; once more and the mission is failed
//   time      seconds allowed; running out is a failure (leave out for no limit)
//   par       seconds; finishing sooner earns a time bonus (leave out for none)
//   ranks     the score needed for S, A and B; any other win is a C. Easy and Hard have their own under `easy` and `hard`
//             (measured by tools/missionranks.node.mjs: S is about the middle of what a sharp stand-in makes, A what a
//             fair one makes most days, B what a slow one makes; left out, they are Normal's times the level's share)
//   worth     points for each kind of ground target, where they are not the usual ones (TARGETS in mission-logic.js)
//   goal      for a mission with a place that matters: { island, reach }. Bombers make for that island's base (the
//             middle of an island with no base) and are through when they get there; a cargo ship that comes within
//             `reach` metres of it has got through. It is marked on the display either way.
//   leaks     how many bombers (or cargo ships) getting through loses the mission
//   through   the words for them when they are not bombers: { one, many, row, why }
//   start     { out }: the player starts this many metres from the goal, pointing at it
//   calls     radio lines for things that can happen at any time: { leak, lastLeak, win; in an escort ward (a transport
//             lost), fire (one under fire) and hit (one hard hit); on a low run seen, beam, high, missed (a beam left in time) and
//             ghost (won without being seen) }
//   checkpoints   true: after a loss it may be taken up again at the last phase reached (see MissionRun)
//   convoy    an escort's transports: { n, aircraft, from: { x, z }, to: { x, z }, speed, height, armour, easy }: metres from
//             the goal; they fly in a straight line (src/mission-convoy.js). Losing them all loses the mission.
//   low       a low run: { chase: { a group, bearings, most } }: the ground targets sleep, post by post (`post` on each
//             site), until that post's radar finds the jet (src/mission-low.js); each time, a `chase` flight is sent.
//             start.at (and a phase's own `at`, for a checkpoint) is { x, y, z, toward: { x, z } }, metres from the goal.
//   fort      the flying fortress: where it is, its route, its height and how low it sinks (src/mission-fortress.js). A
//             phase's own `fort` ({ sink, open, drones }) is what it does from there on.
//   phases    flown in order. Each has:
//     goal       the objective as the readout shows it while flying (keep it short)
//     plan       the same thing as the briefing lists it (false: left out of the list, when the next line says it)
//     objective  { type: 'destroyAll' } | { type: 'destroy', count } | { type: 'survive', seconds } |
//                { type: 'protect' } (deal with every bomber this phase sends: shot down, or through) |
//                { type: 'sink' } (deal with every cargo ship this phase sends: sunk, or through) |
//                { type: 'targets' } (destroy every ground target the mission has put down so far; with
//                `kind: 'radar'`, every one of that kind: the count is the whole mission's)
//                { type: 'escort', to } (the transports have come this share of the way) |
//                { type: 'reach', within, least } (come this near the phase's `to`, `least` seconds into it at the soonest) | { type: 'escape', beyond } (get this far off)
//     to, via    a low run: the place to point at ({ x, z, name }, metres from the goal), and the turns on the way to
//                it (a turn is made when the jet is within `near` metres of it: 1,500 unless said;
//                and `say`, a line as it becomes the next one)
//                { type: 'close', within } | { type: 'strip' }: the cruiser (src/mission-ironwake.js) | { type: 'salvo' } | { type: 'boat' }: the submarine (src/mission-longarms.js) |
//                { type: 'find' } | { type: 'parts', kinds, count } | { type: 'drop', below } | { type: 'core' } | { type: 'clear' }: the fortress
//     sky        the sky changes to this one as the phase begins, behind a pale veil
//     turn       [sky, seconds]: the weather turns to that one while he flies, with nothing jumping (scenery.changeSky)
//     calm       true: the cruiser's escorts stop and hold their fire
//     mood       the music for this part, where the sound has moods ('boss', 'home'; a low run asks for 'low' by itself while nobody has seen the jet)
//     checks     seconds into a long phase at which a checkpoint is noted; `back` is the notice when it is taken up there
//     wake       true: everything on the ground is awake from here on
//     groups     enemies to send in: { n, at (seconds into the phase), bearing (degrees right of the player's
//                nose), distance, height (metres), hold (seconds before they may fire), kind, hp, toast, say }.
//                In a mission with a goal a group can be placed by the goal instead: { run, side }: `run` metres
//                from the goal, `side` degrees round it from the line that runs from the goal out through the player.
//                A group of ships is { ships: ['escort', 'cargo', ...], run, side, speed }: they sail in line for the
//                goal, the first named leading. The fight holds six ships at most, sinking ones included.
//                A group of ground targets is { sites: [{ kind, x, z, calm, beside }] }: kind is 'gun', 'missile',
//                'radar' or 'fuel'; x and z are metres from the goal along the world's own x and z (the goal is the
//                middle of its island, or the base when that island has it; each target is moved to the nearest
//                level ground). `beside: true` keeps a target at its place next to the one
//                before it (fuel tanks take what stands within 130 m with them). The fight holds twelve.
//                (in an escort, { by: 'convoy', run, side } places a group by the transports: `side` degrees right of the way
//                they are going, `run` metres from the lead; it goes for them until the player takes it on)
//                Bombers may be `loose` (they do not fly in a box, so none covers another's tail) and have `guns`: their tail guns at
//                this share of their strength.
//                A group of jets may have `tough`: its armour is multiplied by this (a leader).
//                `unless: 'radar'`: they never come once that part of the ship is gone (whoever would have called them in)
//                Warships may have `guns` too: guns and flak at this share of their strength, and longer between their missiles (`missiles: false`: none at all).
//     reinforce  { keep, n, every, first, hold, bearings, kinds }: while fewer than `keep` are in the sky, send n more
//                (or { run, sides } in place of bearings, to bring each top-up in by the goal)
//     friends    { parts: { turret: 2 } sends them when so many of the ship's parts are gone } { n, at, bearing, distance, height, hold, most, after, spread, toast, say, gone }: friendly aircraft sent in once
//                (`after: 'ships'` or `'sites'` sends them at those; `spread` puts them wider apart: the arsenal's),
//                `at` seconds into the phase (the arsenal's: docs/ARSENAL.md, "Friends"). Inside 1,500 m they join
//                in formation; from further off they are seen flying in. What they shoot down comes off the jets
//                left and is never the player's kill or points. `most`: after that many kills between them they go
//                home (`gone` is the notice for it), so the rest are the player's; they also leave when the phase ends.
//     start, done   { toast, say }: a notice and a radio line as the phase begins and ends
//     tips       [{ at, toast, say, pad }]: reminders, so many seconds into the phase (`pad`: the notice for somebody with a controller in his hands)
//     rest       seconds of quiet before the next phase; the jet is re-armed and patched up as each phase ends
// `kind` is one of the arsenal's kinds of enemy ('fighter', 'ace', 'heavy', 'drone'). `hp` is only used for a kind
// the arsenal does not know, so a leader is still tougher than the rest without that part.
// The difficulty level (Easy, Normal, Hard) changes lives, time and leaks: see LEVELS in mission-logic.js.

// The kinds of mission there are, with the word the briefing shows for each.
export const KINDS = { dogfight: 'Dogfight', defence: 'Defence', strike: 'Strike', 'hold-out': 'Hold-out', escort: 'Escort', 'low run': 'Low run', hunt: 'Hunt', duel: 'Duel', 'sea battle': 'Sea battle', rescue: 'Rescue', chase: 'Chase', 'night raid': 'Night raid', 'last battle': 'Last battle' };

export const MISSIONS = [
  // A first dogfight: weak scouts to learn on, then pairs, then a leader worth the name.
  {
    id: 'last-light', name: 'Last Light', place: 'Sable Reach', sky: 'dusk', kind: 'dogfight',
    blurb: 'Raiders are crossing the Reach at sunset. Turn them back.',
    brief: ['m1Brief1', 'm1Brief2'],
    expect: 'Two drones, six fighters and an ace, in three groups. You are re-armed and patched up after each group.',
    suits: { by: 'turn', text: 'Any aircraft will do for a first fight. One that turns well makes it easier.' },
    lives: 3, time: 540, par: 300, ranks: { S: 9100, A: 8700, B: 7600, easy: { S: 7400, A: 7250, B: 6500 }, hard: { S: 11350, A: 10800, B: 9000 } },
    phases: [
      {
        goal: 'Shoot down the scouts', plan: 'Shoot down the two scout drones',
        objective: { type: 'destroyAll' },
        groups: [{ n: 2, bearing: 8, distance: 5200, hold: 40, kind: 'drone' }],
        start: { toast: 'Two scouts ahead', say: 'mScouts' },
        tips: [{ at: 5, toast: 'Missile when the box turns red', pad: 'Box red: Circle fires a missile' }, { at: 24, toast: 'Tap a jet to pick it', pad: 'Triangle picks the next jet' }],
        done: { toast: 'Scouts down', say: 'mRearm' }, rest: 6,
      },
      {
        goal: 'Stop the raiders', plan: 'Stop the four raiders',
        objective: { type: 'destroyAll' },
        groups: [
          { n: 2, bearing: -25, distance: 7000, hold: 14, kind: 'fighter' },
          { n: 2, at: 30, bearing: 35, distance: 7000, hold: 10, kind: 'fighter', toast: 'Second pair, from the right', say: 'm1Second' },
        ],
        start: { toast: 'Four raiders inbound', say: 'mRaiders' },
        tips: [{ at: 12, toast: 'Missile coming? Flare, or turn hard', pad: 'Missile? Square, or turn hard' }],
        done: { toast: 'Raiders down', say: 'mRearm' }, rest: 6,
      },
      {
        goal: "Beat the leader's flight", plan: 'Beat the leader and two escorts',
        objective: { type: 'destroyAll' },
        groups: [{ n: 1, bearing: 0, distance: 8000, hold: 9, kind: 'ace', hp: 160 }, { n: 2, bearing: 14, distance: 8600, hold: 11, kind: 'fighter' }],
        start: { toast: 'Their leader is coming in', say: 'mLeader' },
        tips: [{ at: 14, toast: 'The gun fires itself up close' }],
        done: { toast: 'Leader down' },
      },
    ],
  },

  // Something to guard: bombers that do not fight but will not stop, and the island they are making for.
  {
    id: 'harrow-watch', name: 'Harrow Watch', place: 'Harrow', sky: 'overcast', kind: 'defence',
    blurb: 'Heavy bombers are making for the island base. Stop them.',
    brief: ['m2Brief1', 'm2Brief2'],
    expect: 'Eight bombers in three waves, each with an escort. Bombers take a lot of hits, and there is a gun in every tail: come at them from the side, not from behind.',
    suits: { by: 'speed', text: 'Fast does well here: the bombers have a long start and there is a lot of sky to cross.' },
    lives: 4, par: 330, ranks: { S: 12300, A: 10700, B: 8000, easy: { S: 10600, A: 9800, B: 8400 }, hard: { S: 13500, A: 11500, B: 9000 } },
    goal: { island: 'Harrow', reach: 2600 },
    start: { out: 30000 },
    leaks: 4,
    calls: { leak: 'mLeak', lastLeak: 'm2Last' },
    phases: [
      {
        goal: 'Stop the bombers', plan: 'First wave: two bombers and two fighters',
        objective: { type: 'protect' },
        groups: [{ n: 2, kind: 'heavy', loose: true, guns: 0.55, run: 25000, side: 0, height: 3000 }, { n: 2, kind: 'fighter', run: 24200, side: 3, height: 3300, hold: 16 }],
        start: { toast: 'Bombers ahead, bound for Harrow', say: 'mHeavy' },
        tips: [{ at: 6, say: 'm2Start' }, { at: 15, toast: 'Bombers take a lot of hits', say: 'm2Armour' }, { at: 28, toast: 'Tail guns: come from the side' }, { at: 40, toast: 'Rockets and the gun work up close', pad: 'Up close: d-pad right for rockets' }],
        done: { toast: 'First wave dealt with', say: 'mRearm' }, rest: 8,
      },
      {
        goal: 'Stop the second wave', plan: 'Second wave: three bombers and two fighters',
        objective: { type: 'protect' },
        groups: [{ n: 3, kind: 'heavy', loose: true, guns: 0.65, run: 27000, side: 26, height: 3000 }, { n: 2, kind: 'fighter', run: 25500, side: 24, height: 3300, hold: 12 }],
        start: { toast: 'Second wave: three bombers', say: 'm2Second' },
        tips: [{ at: 7, toast: 'Use Target to find them', pad: 'Hold Triangle to look at them' }],
        done: { toast: 'Second wave dealt with', say: 'mRearm' }, rest: 8,
      },
      {
        goal: 'Stop the last wave', plan: 'Last wave: three bombers, an ace and two drones',
        objective: { type: 'protect' },
        groups: [
          { n: 3, kind: 'heavy', loose: true, guns: 0.65, run: 27000, side: -28, height: 3000 },
          { n: 1, kind: 'ace', run: 25500, side: -26, height: 3300, hold: 10, hp: 160 },
          { n: 2, kind: 'drone', run: 25000, side: -30, height: 2800, hold: 10 },
        ],
        start: { toast: 'Last wave: an ace is with them', say: 'm2Third' },
        tips: [{ at: 7, toast: 'Use Target to find them', pad: 'Hold Triangle to look at them' }],
        done: { toast: 'The sky is clear' },
      },
    ],
  },

  // Numbers: a sky full of small weak things, a clock, and the ace who leads the last of them in.
  {
    id: 'wasp-season', name: 'Wasp Season', place: 'Lantern Atoll', sky: 'noon', kind: 'dogfight',
    blurb: 'A drone swarm and the ace who leads it. Twenty-four kills, seven minutes.',
    brief: ['m3Brief1', 'm3Brief2'],
    expect: 'One missile downs a drone and the gun shreds them. They only fire from close in, so keep moving and take whatever is in front of you.',
    suits: { by: 'missiles', text: 'Plenty of missiles does well here: there are twenty-four of them.' },
    lives: 4, time: 420, par: 240, ranks: { S: 12100, A: 11200, B: 8000, easy: { S: 9600, A: 9150, B: 7600 }, hard: { S: 14600, A: 12500, B: 8400 } },
    phases: [
      {
        goal: 'Break the swarm', plan: 'Shoot down six drones',
        objective: { type: 'destroy', count: 6 },
        groups: [{ n: 4, bearing: -6, distance: 6000, hold: 10, kind: 'drone' }, { n: 2, at: 6, bearing: 30, distance: 6500, hold: 8, kind: 'drone' }],
        reinforce: { keep: 5, n: 3, every: 5, first: 10, hold: 9, bearings: [45, -45, 120, -120], kind: 'drone' },
        start: { toast: 'Twenty-four kills. Seven minutes', say: 'mDrones' },
        tips: [{ at: 7, say: 'm3Start' }, { at: 20, toast: 'One missile each. Do not chase' }],
        done: { toast: 'Six down. Eighteen to go' }, rest: 0,
      },
      {
        goal: 'Six more', plan: 'Six more, with fighters among them',
        objective: { type: 'destroy', count: 6 },
        reinforce: { keep: 5, n: 2, every: 5, hold: 11, bearings: [-15, 60, 100, -100], kinds: ['drone', 'fighter', 'drone', 'drone'] },
        start: { say: 'm3More' },
        tips: [{ at: 45, say: 'mTime' }],          // (only heard by a pilot who is taking a while over these six)
        done: { toast: 'Halfway. Twelve to go', say: 'mHalf' }, rest: 0,
      },
      {
        goal: 'The last twelve', plan: 'The last twelve, their ace among them',
        objective: { type: 'destroy', count: 12 },
        groups: [{ n: 1, at: 20, bearing: 0, distance: 7500, hold: 5, kind: 'ace', hp: 160, toast: 'Their ace, and five in a wedge', say: 'm3Ace' }, { n: 5, at: 20.1, kind: 'drone', job: true }],          // (src/mission-wasps.js: they are his, and lost without him)
        reinforce: { keep: 5, n: 3, every: 4, first: 26, hold: 11, bearings: [70, -70, 110, 20], kind: 'drone' },
        start: { toast: 'Twelve to go', say: 'a3Twelve' },
        tips: [{ at: 25, toast: 'He flies the drones: take him first' }],
        done: { toast: 'Twenty-four down' },
      },
    ],
  },

  // Ships: slow targets that shoot back hard, a place they must not reach, and a weapon made for them.
  {
    id: 'salt-road', name: 'Salt Road', place: 'Kiln Head', sky: 'noon', kind: 'strike',
    blurb: 'Two supply convoys are running for Kiln Head. Sink the cargo ships.',
    checkpoints: true,
    brief: ['m4Brief1', 'm4Brief2', 'm4Brief3'],
    expect: 'Four cargo ships in two convoys, each led by a warship with flak, guns and missiles. Fighters fly cover. The warships are worth a lot, but only the cargo ships have to go down.',
    suits: { by: 'armour', text: 'Slow and tough does well here: the warships hit hard and rockets want a steady run in.' },
    lives: 5, par: 300, ranks: { S: 9700, A: 7300, B: 4000, easy: { S: 7800, A: 7000, B: 5000 }, hard: { S: 9700, A: 6600, B: 3200 } },       // (round 7: 800 lower each: the friendly pair may sink one ship, which is worth nothing to the player)
    goal: { island: 'Kiln Head', reach: 3200 },
    start: { out: 15000 },
    leaks: 2,
    through: { one: 'A cargo ship', many: 'cargo ships', row: 'Ships through', why: 'Too many ships got through' },
    calls: { leak: 'm4Leak', lastLeak: 'm4Last', win: 'm4Win' },
    phases: [
      {
        goal: 'Sink the cargo ships', plan: 'First convoy: two cargo ships, a warship and two fighters',
        objective: { type: 'sink' },
        groups: [{ ships: ['escort', 'cargo', 'cargo'], guns: 0.55, missiles: false, run: 8400, side: 24, speed: 16 }, { n: 2, kind: 'fighter', run: 8000, side: 20, height: 2600, hold: 18 }],
        // a friendly pair goes in on the first convoy ahead of the player (round 7: friends can be sent at ships, and
        // the warship fires back at them). They may sink one ship between them (`most: 1`), then they turn for home.
        // Drama, never the win: what they sink is worth nothing, and the other ships are the player's to sink.
        friends: { n: 2, at: 5, bearing: 18, distance: 2400, hold: 3, after: 'ships', spread: 480, most: 1, toast: 'A friendly pair is going in on the convoy', say: 'm4Pair',
          gone: { toast: 'The pair is heading home: the rest are yours', say: 'm4PairHome' } },
        start: { toast: 'Convoy ahead, bound for Kiln Head', say: 'mShips' },
        tips: [{ at: 8, toast: 'Rockets sink ships fastest', say: 'm4Rockets' }, { at: 20, toast: 'Only the warship fires: go round it' }, { at: 34, toast: 'Flak ahead? Keep turning' }, { at: 50, toast: 'Tap a ship to pick it', pad: 'Triangle picks the next ship' }],
        done: { toast: 'First convoy dealt with', say: 'mRearm' }, rest: 9,
      },
      {
        goal: 'Sink the second convoy', plan: 'Second convoy: two more cargo ships, a warship, two fighters and an ace',
        objective: { type: 'sink' },
        groups: [
          { ships: ['escort', 'cargo', 'cargo'], guns: 0.65, run: 8400, side: -40, speed: 16 },
          { n: 2, kind: 'fighter', run: 8000, side: -36, height: 2600, hold: 14 },
          { n: 1, at: 50, kind: 'ace', run: 8000, side: -46, height: 3000, hold: 8, hp: 160 },
        ],
        start: { toast: 'This warship has missiles too', say: 'm4Second' },
        tips: [{ at: 8, toast: 'Use Target to find the ships', pad: 'Hold Triangle to look at the ships' }],
        done: { toast: 'Convoys dealt with' },
      },
    ],
  },

  // The hold-out: nothing to chase and nowhere to go. Three minutes over the base in the dark, and they keep coming.
  {
    id: 'midnight-hold', name: 'Midnight Hold', place: 'Harrow', sky: 'night', kind: 'hold-out',
    blurb: 'Hold the night sky over the base until the relief flight arrives.',
    checkpoints: true,
    brief: ['m5Brief1', 'm5Brief2'],
    expect: 'Three minutes. Fighters and drones come from every side and keep coming, and an ace joins for the last minute. Staying in the air matters more than the kills.',
    suits: { by: 'armour', text: 'Tough beats fast tonight: staying in the air is the whole job.' },
    lives: 4, ranks: { S: 11000, A: 9000, B: 5800, easy: { S: 9700, A: 8400, B: 6600 }, hard: { S: 13500, A: 8800, B: 5000 } },
    goal: { island: 'Harrow', reach: 2600 },
    start: { out: 7000 },
    calls: { win: 'mRelief' },
    phases: [
      {
        goal: 'Hold the sky', plan: 'Hold the sky over the base for three minutes',
        objective: { type: 'survive', seconds: 180 },
        checks: [90], back: 'Hold for ninety seconds more',       // (halfway is a checkpoint)
        groups: [
          { n: 2, kind: 'fighter', run: 7500, side: 160, height: 2800, hold: 10 },
          { n: 3, at: 22, kind: 'drone', run: 7000, side: -70, height: 2400, hold: 8, toast: 'Drones from the sea', say: 'm5Waves' },
          { n: 1, at: 120, kind: 'ace', run: 8000, side: 180, height: 3200, hold: 6, hp: 160, toast: 'An ace is coming in', say: 'mAces' },
        ],
        reinforce: { keep: 4, n: 2, every: 9, first: 45, hold: 8, run: 7500, sides: [90, -130, 30, 180, -45], kinds: ['fighter', 'drone', 'drone', 'fighter'] },
        // the relief flight is seen to arrive: two friendly aircraft fly in from ahead for the last quarter of a minute
        friends: { n: 2, at: 165, bearing: 12, distance: 5200, hold: 2, spread: 600, toast: 'Relief flight in sight', say: 'm5Sight' },       // (`spread`, round 7: far off, the two marks lay on top of each other; the arsenal sets them apart when it can)
        start: { toast: 'Hold for three minutes', say: 'mHold' },
        tips: [{ at: 9, say: 'mLand' }, { at: 40, toast: 'Trust the display in the dark', say: 'm5Dark' }, { at: 90, toast: 'Halfway', say: 'mHalf' }, { at: 121, toast: 'One minute to go' }],
        done: { toast: 'Relief flight on station' },
      },
    ],
  },

  // The strike: nothing here comes to the player. Targets that sit still and shoot back, an order worth doing them
  // in (the radar first), and fuel tanks that take whatever stands beside them.
  {
    id: 'cold-morning', name: 'Cold Morning', place: 'Stonewake', sky: 'dawn', kind: 'strike',
    blurb: 'A strike post has gone up on Stonewake. Destroy it at first light.',
    checkpoints: true,
    brief: ['m6Brief1', 'm6Brief2'],
    expect: 'Eight targets on the island: a radar, three gun sites, two missile sites and two fuel tanks. Missiles lock them; rockets and the gun work from close in. Later a jammer comes with fighters: take it first, they cannot be locked near it.',
    suits: { by: 'armour', text: 'Tough and well armed does well here: there is flak all the way in.' },
    lives: 5, par: 270, ranks: { S: 11200, A: 9800, B: 7200, easy: { S: 8900, A: 8500, B: 7800 }, hard: { S: 11800, A: 9500, B: 6000 } },       // (ground fire never stops: one more life than the air fights)
    goal: { island: 'Stonewake', reach: 2600 },
    start: { out: 13000 },
    calls: { win: 'm6Win' },
    phases: [
      {
        goal: 'Knock out the radar', plan: 'Knock out the radar on the summit: the missile sites fire slower without it',
        objective: { type: 'targets', kind: 'radar' },
        groups: [
          { sites: [
            { kind: 'radar', x: 200, z: -700 }, { kind: 'gun', x: 0, z: -500 },                    // the summit
            { kind: 'fuel', x: -900, z: -800 }, { kind: 'fuel', x: -810, z: -800, beside: true }, { kind: 'gun', x: -855, z: -720, beside: true },      // the west terrace: one blast takes all three
            { kind: 'missile', x: 900, z: -800 },                                                  // the east terrace, behind the summit
            { kind: 'missile', x: 300, z: 300 }, { kind: 'gun', x: -300, z: 400 },                 // the slope that faces the way in
          ] },
          { n: 2, kind: 'fighter', run: 2600, side: 0, height: 2400, hold: 16 },
        ],
        start: { toast: 'Radar on the summit: hit it first', say: 'mSites' },
        tips: [{ at: 9, toast: 'Missiles lock ground targets too' }, { at: 18, toast: 'Flak ahead? Keep turning', say: 'mGround' }],
        done: { toast: 'Radar down: missile sites are slower', say: 'm6Radar' }, rest: 0,
      },
      {
        goal: 'Destroy the targets', plan: 'Then destroy the rest: guns, missile sites and fuel tanks',
        objective: { type: 'targets' },
        groups: [
          { n: 2, at: 30, kind: 'fighter', run: 7000, side: 140, height: 2600, hold: 10, toast: 'Fighters coming in over the island' },
          { n: 1, at: 32, kind: 'jammer', run: 8200, side: 140, height: 2900, say: 'm6Jam' },          // (it hides the two from a lock; the ground targets lock as ever)
        ],
        start: { toast: 'Now the rest of the targets', say: 'mTargets' },
        tips: [{ at: 9, toast: 'Fuel tanks take their neighbours too', say: 'm6Fuel' }, { at: 45, toast: 'Rockets and the gun work up close', pad: 'Up close: d-pad right for rockets' }],
        done: { toast: 'Stonewake is out of the fight' },
      },
    ],
  },

  // The last one. No place to guard and nothing to count: their best pilots, one at a time, and then all at once.
  {
    id: 'long-shadows', name: 'Long Shadows', place: 'Sable Reach', sky: 'dusk', kind: 'dogfight',
    blurb: 'Thorn flight, their best, is coming for Ember One. End it.',
    checkpoints: true,
    brief: ['m7Brief1', 'm7Brief2'],
    expect: 'Three aces, one after another, then their leader with an ace on each wing and two fighters close behind: two of ours join you for that fight. An ace breaks a lock and comes at you from the side: keep turning, save your flares, and fire the moment the box turns red.',
    suits: { by: 'turn', text: 'Bring the best turning aircraft you have: every one of them is an ace.' },
    lives: 4, par: 330, ranks: { S: 13200, A: 12000, B: 9500, easy: { S: 10700, A: 10100, B: 8500 }, hard: { S: 16200, A: 14300, B: 11700 } },       // (set for a flight whose two wingmen take their two: those are worth nothing to the player)
    calls: { win: 'm7Win' },
    phases: [
      {
        goal: 'Beat the three aces', plan: 'Beat three aces, one after another',
        objective: { type: 'destroyAll' },
        groups: [
          { n: 1, kind: 'ace', bearing: 0, distance: 8000, hold: 9 },
          { n: 1, at: 45, kind: 'ace', bearing: 120, distance: 7000, hold: 6, toast: 'The next ace is coming in' },
          { n: 1, at: 90, kind: 'ace', bearing: -120, distance: 7000, hold: 5, toast: 'The third ace is coming in' },
        ],
        start: { toast: 'Thorn flight: three aces, in turn', say: 'mAces' },
        tips: [{ at: 12, toast: 'Aces break a lock: fire at once' }, { at: 40, toast: 'Missile coming? Flare, or turn hard', pad: 'Missile? Square, or turn hard' }],
        done: { toast: 'Three aces down', say: 'm7Half' }, rest: 8,
      },
      {
        mood: 'boss',
        goal: 'Beat their leader', plan: 'Beat their leader, his two wingmen and the last two fighters',
        objective: { type: 'destroyAll' },
        groups: [
          { n: 1, kind: 'ace', tough: 1.6, job: true, bearing: 0, distance: 8500 },          // (their leader, alone, with his guns cold: src/mission-moments.js puts him where he comes from; the numbers are for the briefing's table)
          { n: 1, at: 23, kind: 'ace', bearing: 135, distance: 7600, hold: 6, toast: 'Two wingmen of his, from behind', say: 'a7Two' },         // (they come round behind, one each side)
          { n: 1, at: 23.1, kind: 'ace', bearing: -135, distance: 7600, hold: 6 },
          { n: 2, at: 52, kind: 'fighter', bearing: 180, distance: 7000, hold: 5, toast: 'Two more, behind you' },       // (and the last of the flight, to keep it a melee)
        ],
        // two wingmen of the player's own for the melee, in view ahead and to the right as they join. They may take
        // two of the five between them; then they are out of missiles and the rest are the player's.
        friends: { n: 2, at: 26, bearing: 28, distance: 320, hold: 3, most: 2, toast: 'Ember Two and Three are with you', say: 'wJoin',
          gone: { toast: 'Your wingmen are heading home: the rest are yours', say: 'm7Alone' } },
        start: { toast: 'Their leader, alone, guns cold', say: 'a7Cold' },
        tips: [{ at: 4, toast: 'Hold fire: let him come beside you' }, { at: 44, toast: 'The leader takes a lot of hits' }],
        done: { toast: 'Thorn flight is finished' },
      },
    ],
  },

  // The escort: friends who cannot fight and will not stop, and more sides than one jet can be on.
  {
    id: 'slow-freight', name: 'Slow Freight', place: 'Harrow', sky: 'dawn', kind: 'escort',
    blurb: 'Three transports are crossing to Harrow. See them over the water.',
    checkpoints: true,
    brief: ['m8Brief3', 'm8Brief2'],
    expect: 'Three and a half minutes. Flights from every side go for the transports until a lock or a hit turns them on you. A gunship waits low on the way: come down on it from right above.',
    suits: { by: 'speed', text: 'Fast does well here: the flights come in far apart.' },
    lives: 4, ranks: { S: 17200, A: 14800, B: 10500, easy: { S: 14200, A: 13200, B: 11000 }, hard: { S: 19400, A: 15600, B: 12000 } },
    goal: { island: 'Harrow', reach: 2600 },
    convoy: { n: 3, aircraft: 'transport', from: { x: -32500, z: -14500 }, to: { x: -3600, z: 700 }, speed: 160, height: 1500, armour: 270, easy: 230 },
    calls: { ward: 'm8Lost', fire: 'd8Fire', hit: 'd8Hit', win: 'm8Win' },
    phases: [
      {
        goal: 'See them across', plan: 'A flight ahead, one right, drones behind',
        objective: { type: 'escort', to: 0.33 },
        groups: [
          { n: 2, at: 3, kind: 'fighter', by: 'convoy', run: 7600, side: -35, height: 2300, hold: 8, toast: 'Two fighters ahead, on the left' },
          { n: 2, at: 24, kind: 'fighter', by: 'convoy', run: 7400, side: 90, height: 2200, hold: 6, toast: 'Two more, from the right' },
          { n: 3, at: 46, kind: 'drone', by: 'convoy', run: 6500, side: 170, height: 1500, hold: 5, toast: 'Drones coming up behind' },
        ],
        start: { toast: 'Stay with the transports', say: 'd8Hello' },
        tips: [{ at: 8, say: 'e8Go' }, { at: 14, toast: 'A lock or a hit draws them onto you' }],
        done: { toast: 'A third of the way: re-armed', say: 'd8Third' }, rest: 0,
      },
      {
        goal: 'See them across', plan: 'Two flights at once, then a gunship low ahead',
        objective: { type: 'escort', to: 0.67 },
        groups: [
          { n: 3, at: 2, kind: 'fighter', by: 'convoy', run: 7800, side: 80, height: 2200, hold: 6 },
          { n: 2, at: 3, kind: 'fighter', by: 'convoy', run: 7800, side: -100, height: 2200, hold: 7 },
          { n: 1, at: 34, kind: 'gunship', by: 'convoy', run: 7000, side: 14, toast: 'A gunship, low and ahead', say: 'm8Gunship' },          // (slow, and it waits for them on their way: get above it)
        ],
        start: { toast: 'Two flights at once: left and right' },
        tips: [{ at: 5.5, say: 'm8Both' }],
        done: { toast: 'Two thirds of the way: re-armed' }, rest: 0,
      },
      {
        // (the ace comes for the player and not for the transports, while the rest go past)
        goal: 'See them across', plan: 'An ace for you, fighters for them',
        objective: { type: 'escort', to: 1 },
        groups: [
          { n: 1, at: 2, kind: 'ace', bearing: 10, distance: 8000, height: 2600, hold: 6, hp: 160 },
          { n: 2, at: 8, kind: 'fighter', by: 'convoy', run: 7600, side: -80, height: 2200, hold: 7, toast: 'Two fighters from the left' },
          { n: 3, at: 26, kind: 'drone', by: 'convoy', run: 6500, side: 130, height: 1600, hold: 5, toast: 'Drones from the right' },
          { n: 2, at: 38, kind: 'fighter', by: 'convoy', run: 7400, side: 15, height: 2200, hold: 5, toast: 'Two fighters ahead: the last of them' },
        ],
        start: { toast: 'An ace is coming, and he wants you', say: 'e8Ace' },
        tips: [{ at: 46, say: 'd8See' }],
        done: { toast: 'The transports are across' },
      },
    ],
  },

  // The low run: nothing to fight that cannot be left asleep. Height, the edges of three beams, one strike and away.
  {
    id: 'low-tide', name: 'Low Tide', place: 'Kiln Head', sky: 'overcast', kind: 'low run', lamp: true,          // (lamp: a boat with a lamp marks the gap, src/mission-moments.js)
    blurb: 'Under the radar to the fuel in the cove behind Kiln Head, and out again.',
    checkpoints: true,
    brief: ['m9Brief3', 'm9Brief2'],
    expect: 'Over 150 metres every radar sees you. Red rings on your radar show where they see you even down low: go round, or be quick. If one finds you its guns wake and fighters come.',
    suits: { by: 'speed', text: 'Fast does well here: less time in a beam.' },
    lives: 4, par: 240, ranks: { S: 6250, A: 5400, B: 2100, easy: { S: 5000, A: 4600, B: 2200 }, hard: { S: 7600, A: 6800, B: 2500 } },
    worth: { radar: 200, gun: 200, missile: 200 },       // (little for shooting up what is better left asleep: the fuel is the job)
    goal: { island: 'Kiln Head', reach: 2600 },
    start: { at: { x: 6500, y: 120, z: -28300, toward: { x: 6000, z: -15600 } } },
    low: { chase: { n: 2, kind: 'fighter', distance: 7000, height: 1500, hold: 9, bearings: [140, -140], most: 2 } },
    calls: { seen: 'm9Seen', beam: 'm9Beam', high: 'm9High', missed: 'e9Where', ghost: 'm9Ghost', win: 'm9Win' },
    phases: [
      {
        goal: 'Go in low', plan: 'Go in under 150 metres, round the radars',
        objective: { type: 'reach', within: 4000 },
        to: { x: 0, z: 740, name: 'Fuel depot' },
        via: [{ x: 6000, z: -15600, name: 'Way in' }, { x: 0, z: -8700, name: 'Way in', say: 'm9Gap' }, { x: -4400, z: 1500, name: 'Way in', near: 700 }],
        groups: [
          { sites: [
            { kind: 'radar', x: 2800, z: -16350, post: 'atoll', exact: true }, { kind: 'gun', x: 600, z: -17000, post: 'atoll', exact: true }, { kind: 'missile', x: 1000, z: -15700, post: 'atoll', exact: true },       // Lantern Atoll
            { kind: 'radar', x: -3400, z: -9000, post: 'west', exact: true }, { kind: 'radar', x: 3400, z: -8400, post: 'east', exact: true },       // two platforms out at sea, with a gap between their beams
            { kind: 'radar', x: 0, z: -800, post: 'head' }, { kind: 'gun', x: 600, z: 500, post: 'head' }, { kind: 'gun', x: -500, z: 300, post: 'head' }, { kind: 'missile', x: 300, z: 450, post: 'head' },       // Kiln Head: the radar on the north cliff
            { kind: 'fuel', x: 0, z: 700, post: 'head' }, { kind: 'fuel', x: 62, z: 700, post: 'head', beside: true }, { kind: 'fuel', x: -62, z: 700, post: 'head', beside: true },       // and the fuel in the cove on the south side
          ] },
        ],
        start: { toast: 'Stay under 150 metres', say: 'm9Start' },
        tips: [{ at: 6, toast: 'Red rings on the radar: go round' }],
        done: { toast: 'The cove is ahead', say: 'm9Cove' }, rest: 0,
      },
      {
        goal: 'Destroy the fuel', plan: 'Destroy the fuel: one blast takes all three',
        objective: { type: 'targets', kind: 'fuel' },
        to: { x: 0, z: 740, name: 'Fuel depot' },
        at: { x: -7600, y: 120, z: 1500, toward: { x: 0, z: 740 } },
        tips: [{ at: 3, toast: 'Missiles lock the tanks' }],
        done: { toast: 'The fuel is burning', say: 'm9Out' }, rest: 0,
      },
      {
        goal: 'Get out', plan: 'Get out: everything is awake now',
        objective: { type: 'escape', beyond: 13000 },
        to: { x: 13500, z: 1200, name: 'Way out' },
        at: { x: 1800, y: 120, z: 1500, toward: { x: 13500, z: 1200 } },
        wake: true,
        groups: [
          { n: 2, at: 2, bearing: 150, distance: 6000, height: 1400, hold: 6, kind: 'fighter', say: 'e9Fuel' },
          { n: 2, at: 9, bearing: -160, distance: 6500, height: 1400, hold: 6, kind: 'fighter', say: 'e9After' },
        ],
        start: { toast: 'They are all awake: stay low, go' },
        done: { toast: 'Clear of the island' },
      },
    ],
  },

  // The end of it: one ship, in a storm. Found by its echo and by lightning, stripped of its guns, pulled down through
  // the cloud by its engines, broken under it; then the way home, into the light.
  {
    id: 'nightwharf', name: 'Nightwharf', place: 'The open sea', sky: 'storm', kind: 'hunt',
    blurb: 'Something the size of a harbour is flying in that storm. Bring it down.',
    checkpoints: true,
    brief: ['m10Brief1', 'm10Brief2'],
    expect: 'Its deck guns cannot reach under its wings. Cloud hides you from its missiles, and it from yours. If lightning strikes it, its guns go dark for a while: go in.',
    suits: { by: 'missiles', text: 'An aircraft with plenty of missiles does well: it is a long fight.' },
    lives: 4, par: 480, ranks: { S: 12300, A: 10900, B: 8000, easy: { S: 9700, A: 9300, B: 8000 }, hard: { S: 14800, A: 10400, B: 7500 } },
    goal: { island: 'Harrow', reach: 2600 },
    start: { at: { x: 12000, y: 2500, z: -33200, toward: { x: 14500, z: -19700 } } },
    fort: { x: 7200, z: -19700, y: 2250, deep: 700, dive: 30, seen: 4600, speed: 80, soft: { turret: 0.58, launcher: 0.55, engine: 0.48, core: 0.48 }, route: [{ x: 9800, z: -17200 }, { x: 4600, z: -17600 }, { x: 4400, z: -22200 }, { x: 9600, z: -22400 }] },
    calls: { win: 'm10Win' },
    phases: [
      {
        goal: 'Find the ship', plan: 'Find it: follow the echo and the lightning',
        objective: { type: 'find' },
        groups: [{ n: 2, at: 7, bearing: -30, distance: 6500, height: 2400, hold: 7, kind: 'fighter', toast: 'Two fighters out of the cloud' }],
        start: { toast: 'Follow the echo on your display', say: 'm10Echo' },
        tips: [{ at: 26, toast: 'The echo wanders: lightning is true' }], rest: 0,
      },
      {
        goal: 'Take out its guns', plan: 'Take out four guns or launchers',
        objective: { type: 'parts', kinds: ['turret', 'launcher', 'radar'], count: 4 },
        groups: [
          { n: 2, at: 14, kind: 'fighter', bearing: 40, distance: 7000, height: 2500, hold: 8, toast: 'Its escort: two fighters' },
          { n: 1, at: 60, kind: 'ace', bearing: -60, distance: 7500, height: 2700, hold: 7, toast: 'An ace, coming to its defence' },
        ],
        friends: { n: 1, at: 19, bearing: 28, distance: 320, hold: 3, after: 'sites', most: 2, toast: 'Ember Two is with you', say: 'w10Two',
          gone: { toast: 'Ember Two is out of missiles', say: 'w10Dry' } },
        tips: [{ at: 11, say: 'm10Guns' }, { at: 30, toast: 'Tap a part of it to pick it', pad: 'Triangle picks the next part' }],
        done: { toast: 'Guns down: re-armed' }, rest: 0,
      },
      {
        goal: 'Take out its engines', plan: 'Take out three of its six engines',
        objective: { type: 'parts', kinds: ['engine'], count: 3 },
        fort: { drones: 1 },
        groups: [{ n: 2, at: 45, kind: 'fighter', bearing: 150, distance: 7000, height: 2300, hold: 7, toast: 'Two more fighters, out of its hangar' }],
        start: { say: 'm10Engines' },
        tips: [{ at: 8, toast: 'Come at the engines from below' }],
        done: { toast: 'It cannot hold its height: re-armed', say: 'm10Sink' }, rest: 0,
      },
      {
        goal: 'Follow it down', plan: 'Follow it down through the cloud',
        objective: { type: 'drop', below: 880 },
        fort: { sink: true, drones: 0 },
        groups: [{ n: 2, at: 6, kind: 'fighter', bearing: 20, distance: 6500, height: 2200, hold: 6, say: 'e10Down', toast: 'The last of its escort' }],
        tips: [{ at: 30, toast: 'It is in the cloud: stay with it' }],
        rest: 0,
      },
      {
        goal: 'Destroy the core', plan: 'Destroy its core, down in the rain',
        objective: { type: 'core' },
        fort: { open: true, sink: true },
        tips: [{ at: 14, toast: 'Missiles find the core from anywhere' }],
        done: { }, rest: 0,
      },
      {
        goal: 'Get clear of it', plan: false,
        objective: { type: 'clear' },
        rest: 3,
      },
      {
        goal: 'Fly home', plan: 'Get out from under it, and fly home',
        objective: { type: 'reach', within: 9500, least: 32 },       // (never so near already that the light is not seen, nor who comes to fetch him)
        to: { x: 0, z: 0, name: 'Harrow' },
        sky: 'dawn', mood: 'home',                    // (its own quiet music, 'home-firstlight')
        friends: { n: 2, at: 5, bearing: 24, distance: 260, hold: 30, say: 'w10Home', toast: 'Ember Two and Three, on your wing' },
        tips: [{ at: 2.5, toast: 'The storm is breaking up', say: 'm10Light' }, { at: 15, say: 'm10Home' }],
      },
    ],
  },
];
