// The campaign's missions, as data. src/mission-logic.js flies them; src/missions.js shows them.
//
// A mission:
//   id, name, place    (names are made up for this game; the places are the scenery's own islands where they fit)
//   sky       the time of day or weather it is flown in: 'dawn', 'noon', 'dusk', 'overcast' or 'night'
//   blurb     one line for the mission list
//   brief     what Sundial says at the briefing: keys of lines in src/mission-lines.js
//   expect    what the player should expect, in a line or two
//   lives     how many times the player may be shot down; once more and the mission is failed
//   time      seconds allowed; running out is a failure (leave out for no limit)
//   par       seconds; finishing sooner earns a time bonus (leave out for none)
//   ranks     the score needed for S, A and B; any other win is a C
//   goal      for a mission with a place that matters: { island, reach }. Bombers make for that island's base (the
//             middle of an island with no base) and are through when they get there; a cargo ship that comes within
//             `reach` metres of it has got through. It is marked on the display either way.
//   leaks     how many bombers (or cargo ships) getting through loses the mission
//   through   the words for them when they are not bombers: { one, many, row, why }
//   start     { out }: the player starts this many metres from the goal, pointing at it
//   calls     radio lines for things that can happen at any time: { leak, lastLeak, win }
//   phases    flown in order. Each has:
//     goal       the objective as the readout shows it while flying (keep it short)
//     plan       the same thing as the briefing lists it
//     objective  { type: 'destroyAll' } | { type: 'destroy', count } | { type: 'survive', seconds } |
//                { type: 'protect' } (deal with every bomber this phase sends: shot down, or through) |
//                { type: 'sink' } (deal with every cargo ship this phase sends: sunk, or through)
//     groups     enemies to send in: { n, at (seconds into the phase), bearing (degrees right of the player's
//                nose), distance, height (metres), hold (seconds before they may fire), kind, hp, toast, say }.
//                In a mission with a goal a group can be placed by the goal instead: { run, side }: `run` metres
//                from the goal, `side` degrees round it from the line that runs from the goal out through the player.
//                A group of ships is { ships: ['escort', 'cargo', ...], run, side, speed }: they sail in line for the
//                goal, the first named leading. The fight holds six ships at most, sinking ones included.
//     reinforce  { keep, n, every, first, hold, bearings, kinds }: while fewer than `keep` are in the sky, send n more
//                (or { run, sides } in place of bearings, to bring each top-up in by the goal)
//     start, done   { toast, say }: a notice and a radio line as the phase begins and ends
//     tips       [{ at, toast, say }]: reminders, so many seconds into the phase
//     rest       seconds of quiet before the next phase; the jet is re-armed and patched up as each phase ends
// `kind` is one of the arsenal's kinds of enemy ('fighter', 'ace', 'heavy', 'drone'). `hp` is only used for a kind
// the arsenal does not know, so a leader is still tougher than the rest without that part.
// The difficulty level (Easy, Normal, Hard) changes lives, time and leaks: see LEVELS in mission-logic.js.

export const MISSIONS = [
  // A first dogfight: weak scouts to learn on, then pairs, then a leader worth the name.
  {
    id: 'last-light', name: 'Last Light', place: 'Sable Reach', sky: 'dusk',
    blurb: 'Raiders are crossing the Reach at sunset. Turn them back.',
    brief: ['m1Brief1', 'm1Brief2'],
    expect: 'Two drones, six fighters and an ace, in three groups. You are re-armed and patched up after each group.',
    lives: 3, time: 540, par: 300, ranks: { S: 8200, A: 7200, B: 6200 },
    phases: [
      {
        goal: 'Shoot down the scouts', plan: 'Shoot down the two scout drones',
        objective: { type: 'destroyAll' },
        groups: [{ n: 2, bearing: 8, distance: 5200, hold: 40, kind: 'drone' }],
        start: { toast: 'Two scouts ahead', say: 'mScouts' },
        tips: [{ at: 5, toast: 'Missile when the box turns red' }, { at: 24, toast: 'Tap a jet to pick it' }],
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
        tips: [{ at: 12, toast: 'Missile coming? Flare, or turn hard' }],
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
    id: 'harrow-watch', name: 'Harrow Watch', place: 'Harrow', sky: 'overcast',
    blurb: 'Heavy bombers are making for the island base. Stop them.',
    brief: ['m2Brief1', 'm2Brief2'],
    expect: 'Eight bombers in three waves, each with an escort. Bombers take a lot of hits: rockets and the gun work well up close.',
    lives: 4, par: 330, ranks: { S: 12500, A: 10500, B: 8500 },
    goal: { island: 'Harrow', reach: 2600 },
    start: { out: 30000 },
    leaks: 4,
    calls: { leak: 'mLeak', lastLeak: 'm2Last' },
    phases: [
      {
        goal: 'Stop the bombers', plan: 'First wave: two bombers and two fighters',
        objective: { type: 'protect' },
        groups: [{ n: 2, kind: 'heavy', run: 25000, side: 0, height: 3000 }, { n: 2, kind: 'fighter', run: 24200, side: 3, height: 3300, hold: 16 }],
        start: { toast: 'Bombers ahead, bound for Harrow', say: 'mHeavy' },
        tips: [{ at: 6, say: 'm2Start' }, { at: 15, toast: 'Bombers take a lot of hits', say: 'm2Armour' }, { at: 34, toast: 'Rockets and the gun work up close' }],
        done: { toast: 'First wave dealt with', say: 'mRearm' }, rest: 8,
      },
      {
        goal: 'Stop the second wave', plan: 'Second wave: three bombers and two fighters',
        objective: { type: 'protect' },
        groups: [{ n: 3, kind: 'heavy', run: 27000, side: 26, height: 3000 }, { n: 2, kind: 'fighter', run: 25500, side: 24, height: 3300, hold: 12 }],
        start: { toast: 'Second wave: three bombers', say: 'm2Second' },
        tips: [{ at: 7, toast: 'Use Target to find them' }],
        done: { toast: 'Second wave dealt with', say: 'mRearm' }, rest: 8,
      },
      {
        goal: 'Stop the last wave', plan: 'Last wave: three bombers, an ace and two drones',
        objective: { type: 'protect' },
        groups: [
          { n: 3, kind: 'heavy', run: 27000, side: -28, height: 3000 },
          { n: 1, kind: 'ace', run: 25500, side: -26, height: 3300, hold: 10, hp: 160 },
          { n: 2, kind: 'drone', run: 25000, side: -30, height: 2800, hold: 10 },
        ],
        start: { toast: 'Last wave: an ace is with them', say: 'm2Third' },
        tips: [{ at: 7, toast: 'Use Target to find them' }],
        done: { toast: 'The sky is clear' },
      },
    ],
  },

  // Numbers: a sky full of small weak things, a clock, and the ace who leads the last of them in.
  {
    id: 'wasp-season', name: 'Wasp Season', place: 'Lantern Atoll', sky: 'noon',
    blurb: 'A drone swarm and the ace who leads it. Twenty-four kills, seven minutes.',
    brief: ['m3Brief1', 'm3Brief2'],
    expect: 'One missile downs a drone and the gun shreds them. They only fire from close in, so keep moving and take whatever is in front of you.',
    lives: 4, time: 420, par: 240, ranks: { S: 11200, A: 9600, B: 8200 },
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
        reinforce: { keep: 6, n: 2, every: 5, hold: 8, bearings: [-15, 60, 150, -150], kinds: ['drone', 'fighter', 'drone'] },
        start: { say: 'm3More' },
        tips: [{ at: 45, say: 'mTime' }],          // (only heard by a pilot who is taking a while over these six)
        done: { toast: 'Halfway. Twelve to go', say: 'mHalf' }, rest: 0,
      },
      {
        goal: 'The last twelve', plan: 'The last twelve, their ace among them',
        objective: { type: 'destroy', count: 12 },
        groups: [{ n: 1, at: 20, bearing: 0, distance: 7500, hold: 5, kind: 'ace', hp: 160, toast: 'Their ace has joined in', say: 'm3Ace' }],
        reinforce: { keep: 6, n: 3, every: 4, hold: 8, bearings: [90, -90, 180, 20], kind: 'drone' },
        start: { toast: 'Twelve to go', say: 'mSweep' },
        done: { toast: 'Twenty-four down' },
      },
    ],
  },

  // Ships: slow targets that shoot back hard, a place they must not reach, and a weapon made for them.
  {
    id: 'salt-road', name: 'Salt Road', place: 'Kiln Head', sky: 'noon',
    blurb: 'Two supply convoys are running for Kiln Head. Sink the cargo ships.',
    brief: ['m4Brief1', 'm4Brief2', 'm4Brief3'],
    expect: 'Four cargo ships in two convoys, each led by a warship with flak, guns and missiles. Fighters fly cover. The warships are worth a lot, but only the cargo ships have to go down.',
    lives: 4, par: 300, ranks: { S: 10500, A: 8800, B: 7200 },
    goal: { island: 'Kiln Head', reach: 3200 },
    start: { out: 15000 },
    leaks: 2,
    through: { one: 'A cargo ship', many: 'cargo ships', row: 'Ships through', why: 'Too many ships got through' },
    calls: { leak: 'm4Leak', lastLeak: 'm4Last', win: 'm4Win' },
    phases: [
      {
        goal: 'Sink the cargo ships', plan: 'First convoy: two cargo ships, a warship and two fighters',
        objective: { type: 'sink' },
        groups: [{ ships: ['escort', 'cargo', 'cargo'], run: 8400, side: 24, speed: 16 }, { n: 2, kind: 'fighter', run: 8000, side: 20, height: 2600, hold: 14 }],
        start: { toast: 'Convoy ahead, bound for Kiln Head', say: 'mShips' },
        tips: [{ at: 8, toast: 'Rockets sink ships fastest', say: 'm4Rockets' }, { at: 24, toast: 'Flak ahead? Keep turning' }, { at: 50, toast: 'Tap a ship to pick it' }],
        done: { toast: 'First convoy dealt with', say: 'mRearm' }, rest: 9,
      },
      {
        goal: 'Sink the second convoy', plan: 'Second convoy: two more cargo ships, a warship, two fighters and an ace',
        objective: { type: 'sink' },
        groups: [
          { ships: ['escort', 'cargo', 'cargo'], run: 8400, side: -40, speed: 16 },
          { n: 2, kind: 'fighter', run: 8000, side: -36, height: 2600, hold: 10 },
          { n: 1, at: 35, kind: 'ace', run: 8000, side: -46, height: 3000, hold: 8, hp: 160 },
        ],
        start: { toast: 'Second convoy sighted', say: 'm4Second' },
        tips: [{ at: 8, toast: 'Use Target to find the ships' }],
        done: { toast: 'Convoys dealt with' },
      },
    ],
  },

  // The hold-out: nothing to chase and nowhere to go. Three minutes over the base in the dark, and they keep coming.
  {
    id: 'midnight-hold', name: 'Midnight Hold', place: 'Harrow', sky: 'night',
    blurb: 'Hold the night sky over the base until the relief flight arrives.',
    brief: ['m5Brief1', 'm5Brief2'],
    expect: 'Three minutes. Fighters and drones come from every side and keep coming, and an ace joins for the last minute. Staying in the air matters more than the kills.',
    lives: 4, ranks: { S: 10000, A: 8000, B: 6000 },
    goal: { island: 'Harrow', reach: 2600 },
    start: { out: 7000 },
    calls: { win: 'mRelief' },
    phases: [
      {
        goal: 'Hold the sky', plan: 'Hold the sky over the base for three minutes',
        objective: { type: 'survive', seconds: 180 },
        groups: [
          { n: 2, kind: 'fighter', run: 7500, side: 160, height: 2800, hold: 10 },
          { n: 3, at: 22, kind: 'drone', run: 7000, side: -70, height: 2400, hold: 8, toast: 'Drones from the sea', say: 'm5Waves' },
          { n: 1, at: 120, kind: 'ace', run: 8000, side: 180, height: 3200, hold: 6, hp: 160, toast: 'An ace is coming in', say: 'mAces' },
        ],
        reinforce: { keep: 4, n: 2, every: 9, first: 45, hold: 8, run: 7500, sides: [90, -130, 30, 180, -45], kinds: ['fighter', 'drone', 'drone', 'fighter'] },
        start: { toast: 'Hold for three minutes', say: 'mHold' },
        tips: [{ at: 9, say: 'mLand' }, { at: 40, toast: 'Trust the display in the dark', say: 'm5Dark' }, { at: 90, toast: 'Halfway', say: 'mHalf' }, { at: 121, toast: 'One minute to go' }],
        done: { toast: 'Relief flight on station' },
      },
    ],
  },
];
