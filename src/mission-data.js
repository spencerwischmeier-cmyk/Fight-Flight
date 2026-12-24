// The campaign's missions, as data. src/mission-logic.js flies them; src/missions.js shows them.
//
// A mission:
//   id, name, place    (names are made up for this game)
//   blurb     one line for the mission list
//   brief     what Sundial says at the briefing, a sentence or two each
//   expect    what the player should expect, in a line or two
//   lives     how many times the player may be shot down; once more and the mission is failed
//   time      seconds allowed; running out is a failure (leave out for no limit)
//   par       seconds; finishing sooner earns a time bonus (leave out for none)
//   ranks     the score needed for S, A and B; any other win is a C
//   phases    flown in order. Each has:
//     goal       the objective as the readout shows it while flying (keep it short)
//     plan       the same thing as the briefing lists it
//     objective  { type: 'destroyAll' } | { type: 'destroy', count } | { type: 'survive', seconds }
//     groups     enemies to send in: { n, at (seconds into the phase), bearing (degrees right of the player's
//                nose), distance, height (metres), hold (seconds before they may fire), kind, hp }
//     reinforce  { keep, n, every, first, hold, bearings, kinds }: while fewer than `keep` are in the sky, send n more
//     start, done   { toast, say }: a notice and a radio line (a key from src/sounds.js) as the phase begins and ends
//     tips       [{ at, toast }]: reminders, so many seconds into the phase
//     rest       seconds of quiet before the next phase; the jet is re-armed and patched up as each phase ends
// `kind` is one of the arsenal's kinds of enemy ('fighter', 'ace', 'heavy', 'drone'). `hp` is only used for a kind
// the arsenal does not know yet, so a leader is still tougher than the rest before that part arrives.

export const MISSIONS = [
  {
    id: 'last-light', name: 'Last Light', place: 'Sable Reach',
    blurb: 'Raiders are crossing the Reach at sunset. Turn them back.',
    brief: [
      'Ember One, Sundial. Raiders are crossing Sable Reach under the last of the light.',
      'Two scouts are out in front. Take them first: they will hold their fire for a while.',
      'Four more follow in pairs, then their leader with an escort. The leader is tougher than the rest.',
    ],
    expect: 'Nine enemy jets in three groups. You are re-armed and patched up after each group.',
    lives: 3, time: 540, par: 330, ranks: { S: 8500, A: 7500, B: 6500 },
    phases: [
      {
        goal: 'Shoot down the scouts', plan: 'Shoot down the two scouts',
        objective: { type: 'destroyAll' },
        groups: [{ n: 2, bearing: 8, distance: 6000, hold: 45, kind: 'fighter' }],
        start: { toast: 'Two scouts ahead', say: 'start' },
        tips: [{ at: 5, toast: 'Missile when the box turns red' }, { at: 24, toast: 'Tap a jet to pick it' }],
        done: { toast: 'Scouts down' }, rest: 6,
      },
      {
        goal: 'Stop the raiders', plan: 'Stop the four raiders',
        objective: { type: 'destroyAll' },
        groups: [{ n: 2, bearing: -25, distance: 7000, hold: 14, kind: 'fighter' }, { n: 2, at: 30, bearing: 35, distance: 7000, hold: 10, kind: 'fighter' }],
        start: { toast: 'Four raiders inbound', say: 'wave' },
        tips: [{ at: 12, toast: 'Missile coming? Flare, or turn hard' }],
        done: { toast: 'Raiders down' }, rest: 6,
      },
      {
        goal: "Beat the leader's flight", plan: 'Beat the leader and two escorts',
        objective: { type: 'destroyAll' },
        groups: [{ n: 1, bearing: 0, distance: 8000, hold: 9, kind: 'ace', hp: 160 }, { n: 2, bearing: 14, distance: 8600, hold: 11, kind: 'fighter' }],
        start: { toast: 'Their leader is coming in', say: 'wave' },
        tips: [{ at: 14, toast: 'The gun fires itself up close' }],
        done: { toast: 'Leader down' },
      },
    ],
  },
  {
    id: 'long-dusk', name: 'The Long Dusk', place: 'Cinder Bank',
    blurb: 'Hold the sky for three minutes until the relief flight arrives.',
    brief: [
      'Sundial to Ember One. Our relief flight is three minutes out, and until it arrives you are all there is over Cinder Bank.',
      'You do not have to shoot them all down. Keep moving, save your flares for the close ones, and stay in the air.',
    ],
    expect: 'They come from every side, more each minute. You are re-armed and patched up as each minute ends.',
    lives: 2, ranks: { S: 8000, A: 6000, B: 4500 },
    phases: [
      {
        goal: 'Hold the sky: minute 1', plan: 'Stay in the air for the first minute',
        objective: { type: 'survive', seconds: 60 },
        groups: [{ n: 2, bearing: 0, distance: 6500, hold: 9, kind: 'fighter' }],
        reinforce: { keep: 2, n: 1, every: 10, first: 12, hold: 7, bearings: [70, -70, 160, -20] },
        start: { toast: 'Hold for three minutes', say: 'start' },
        done: { toast: 'One minute held' }, rest: 0,
      },
      {
        goal: 'Hold the sky: minute 2', plan: 'Hold through the second minute',
        objective: { type: 'survive', seconds: 60 },
        groups: [{ n: 2, bearing: -20, distance: 7000, hold: 6, kind: 'fighter' }],
        reinforce: { keep: 3, n: 1, every: 9, first: 6, hold: 6, bearings: [100, -40, 180, 30], kinds: ['fighter', 'drone'] },
        start: { toast: 'More on the way', say: 'wave' },
        done: { toast: 'Two minutes held' }, rest: 0,
      },
      {
        goal: 'Hold the sky: last minute', plan: 'Hold through the last minute',
        objective: { type: 'survive', seconds: 60 },
        groups: [{ n: 1, bearing: 20, distance: 7500, hold: 5, kind: 'ace', hp: 160 }],
        reinforce: { keep: 4, n: 2, every: 9, first: 4, hold: 5, bearings: [-110, 110, 180, 0] },
        start: { toast: 'Last minute. Their best is here', say: 'wave' },
        done: { toast: 'Relief flight is here' },
      },
    ],
  },
  {
    id: 'clean-sweep', name: 'Clean Sweep', place: 'Lantern Strait',
    blurb: 'Twelve kills before the light goes. The clock is running.',
    brief: [
      'Ember One, Sundial. A full squadron is forming up over Lantern Strait and the light is nearly gone.',
      'Take twelve of them out of the sky before the clock runs down and the rest will turn for home.',
      'Their leader joins the fight for the last four.',
    ],
    expect: 'A crowded sky from the start. Fresh jets arrive as fast as you can shoot them down.',
    lives: 2, time: 360, par: 240, ranks: { S: 9200, A: 8200, B: 7200 },
    phases: [
      {
        goal: 'Twelve kills: first four', plan: 'Shoot down four',
        objective: { type: 'destroy', count: 4 },
        groups: [{ n: 3, bearing: 0, distance: 6500, hold: 8, kind: 'fighter' }],
        reinforce: { keep: 2, n: 2, every: 5, first: 8, hold: 6, bearings: [45, -45, 120, -120] },
        start: { toast: 'Twelve kills. Six minutes', say: 'start' },
        done: { toast: 'Four down. Eight to go' }, rest: 0,
      },
      {
        goal: 'Twelve kills: four more', plan: 'Shoot down four more',
        objective: { type: 'destroy', count: 4 },
        reinforce: { keep: 3, n: 2, every: 5, hold: 5, bearings: [-15, 60, 150, -150], kinds: ['fighter', 'fighter', 'drone'] },
        start: { say: 'wave' },
        done: { toast: 'Eight down. Four to go' }, rest: 0,
      },
      {
        goal: 'Twelve kills: last four', plan: 'Shoot down the last four',
        objective: { type: 'destroy', count: 4 },
        groups: [{ n: 1, bearing: 0, distance: 7000, hold: 5, kind: 'ace', hp: 160 }],
        reinforce: { keep: 4, n: 2, every: 4, hold: 5, bearings: [90, -90, 180, 20] },
        start: { toast: 'Their leader has joined in', say: 'wave' },
        done: { toast: 'Twelve down' },
      },
    ],
  },
];
