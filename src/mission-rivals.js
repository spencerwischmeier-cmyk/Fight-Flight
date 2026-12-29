// The rivals: six named pilots of the other side, met one at a time, one against one. Beat one and the next opens; the
// prize is the paint they flew in (src/rival-paints.js) and credits, and the quickest win is kept.
// A duel is an ordinary mission (the fields are those of mission-data.js) made here from each pilot's entry, so the rules,
// the readout, the record and the debrief know little about it. No page in here: it runs in Node.
//
// A rival:
//   id, name          `rival-magpie`, `Magpie`: the id is the mission's too, and the paint's
//   aircraft          the id of one of the player's own kinds of aircraft (src/airframes.js)
//   trick             'over', 'cut' or 'roll' (src/pilots.js): `trait` says in words what to look for
//   skill, tough      0 to 1, how well he flies (the fight's spawnAce); how much more armour than an ace he has
//   last              what he does once near the end: 'curtain', 'deck' or 'headon' (src/duels.js)
//   turn              his turn against an ace's, for a fight that has no spawnAce
//   who               two lines about them, for the briefing
//   badge             their face: two colours and a drawing (paths in a 48 by 48 square, see badgeOf)
//   par, best         seconds under which time pays; what the sharp stand-in scores on Normal, Easy and Hard (tools/missionranks.node.mjs all 5 rivals)
//   prize             credits for the first win
//   words             what they say, five lines: in (as it begins), hit (the player is shot down), half (half their armour
//                     gone), last (a fifth left), down. The keys are `rvMagpieIn` and so on (RIVAL_LINES).
export const RIVALS = [
  {
    id: 'rival-magpie', name: 'Magpie', aircraft: 'cj3', trick: 'over', last: 'curtain', skill: 0.35, tough: 3, turn: 0.9, prize: 300,
    place: 'Lantern Atoll', sky: 'noon', at: { x: -8600, y: 2300, z: 4200 }, distance: 7500, height: 2500, par: 150, best: [4400, 3580, 5450],
    who: ['Steals a scrap of every jet he beats and rivets it to his own.', 'He\'s written to say that he\'s missing an 07.'],
    trait: 'Followed, he goes up and over: wait for him under the loop. Hurt, he sends out a tin double. The one that smokes is him.',
    badge: { back: '#1d2127', ink: '#e9ebea', d: 'M9 30c6-12 15-17 25-14l6-4-3 6c1 8-5 14-13 14l-7 7-1-6c-3 0-5-1-7-3z', eye: [32.5, 19.5], extra: 'M12 36l-6 5M16 37l-4 6', dot: '#1f6f9c' },
    words: { in: 'Zero seven. I\'ve got a gap next to the canopy, and that number would fit it just right.', hit: 'One more for the collection! Go on, get back up. I like a matching pair.', half: 'You scratched the paint! Do you have any idea how long that takes?', last: 'All right. All right! Keep your number.', down: 'Take mine, then. Magpie, getting out.' },
  },
  {
    id: 'rival-tollgate', name: 'Tollgate', aircraft: 'aj8', trick: 'cut', last: 'headon', skill: 0.45, tough: 4.6, turn: 0.82, prize: 450,
    place: 'Kiln Head', sky: 'dusk', at: { x: 8200, y: 1500, z: 3600 }, distance: 6800, height: 1500, par: 190, best: [4750, 3870, 5900],
    who: ['Old, slow, and armored like a bank. He\'s held the strait at Kiln Head for nine years.', 'Everyone who flies through it pays him, one way or another.'],
    trait: 'He leads you over his gatehouse and its guns: go round, or sink it. A gun in his tail, too: don\'t sit right behind him.',
    badge: { back: '#4b5a4c', ink: '#d3a32b', d: 'M8 37V20h5v17zM35 37V20h5v17zM13 23h22v4H13z', extra: 'M10 14h28', dot: '#d3a32b', eye: null },
    words: { in: 'This strait\'s got a toll, kid. Nobody\'s flown it free in nine years.', hit: 'Paid in full. Next, please.', half: 'Hm. That one came through the plate.', last: 'She was going to retire this spring, you know. So was I.', down: 'Go on through, then. The gate\'s open.' },
  },
  {
    id: 'rival-wren', name: 'Wren', aircraft: 'tb12', trick: 'roll', last: 'deck', skill: 0.6, tough: 3.5, turn: 1.08, prize: 600, route: 'gorge',
    place: 'Cleftmoor', sky: 'overcast', at: { x: -8800, y: 620, z: 900 }, distance: 6200, height: 520, par: 170, best: [4750, 3890, 5940],
    who: ['She grew up on Cleftmoor and learned to fly in its gorge, with her lights off.', 'Small, quick, and hardly ever higher than the cliffs.'],
    trait: 'She rolls round her own path and off your nose. Hold your fire until she comes out of it, and mind the rock.',
    badge: { back: '#7a6148', ink: '#e0d2b4', d: 'M10 33c0-10 7-16 16-16 6 0 9 3 9 7l5 2-6 2c-2 7-8 10-14 10-4 0-8-2-10-5z', eye: [30, 23], extra: 'M12 27L7 14M16 22l-3-10', dot: '#7a6148' },
    words: { in: 'This is my valley, Ember One. Mind the walls. They don\'t move for visitors.', hit: 'The rock got you, or I did. Down here it\'s the same thing.', half: 'You followed me through there? Nobody follows me through there.', last: 'Careful, careful. I\'m losing her.', down: 'You fly it well. Come back sometime, when nobody\'s shooting.' },
  },
  {
    id: 'rival-lamplighter', name: 'Lamplighter', aircraft: 'fs17', trick: 'cut', last: 'deck', skill: 0.7, tough: 3.8, turn: 1.12, prize: 800,
    place: 'Harrow', sky: 'night', at: { x: -5200, y: 1300, z: 5600 }, distance: 7000, height: 1100, par: 180, best: [4850, 3950, 6080],
    who: ['Flies only at night, low over the rooftops, with one white lamp lit so that you can see him coming.', 'Nobody\'s turned inside him yet.'],
    trait: 'He turns tighter than you and stops short when followed. Use your speed: go through, go up, and come down on him.',
    badge: { back: '#1b2740', ink: '#f2c14e', d: 'M17 19h14l3 15H14zM20 14h8l3 5H17zM14 36h20v3H14z', extra: 'M24 5v5M9 11l4 4M39 11l-4 4', dot: '#1b2740', eye: null },
    words: { in: 'Look at all those windows, Ember One. Want to give them something to watch?', hit: 'Lights out. Give me a second, and I\'ll light you up again.', half: 'Half my lamps are gone. Good. I see better in the dark.', last: 'I can smell the fire from here. Not yet. Not yet.', down: 'Put the lamp out when you leave, will you?' },
  },
  {
    id: 'rival-daybreak', name: 'Daybreak', aircraft: 'vg31', trick: 'over', last: 'curtain', skill: 0.8, tough: 4, turn: 1, prize: 1000, sun: true,
    place: 'The Tines', sky: 'dawn', at: { x: 0, y: 4700, z: 0 }, distance: 8500, height: 5000, par: 180, best: [4750, 3870, 5900],
    who: ['The fastest pilot they have. She comes out of the low sun, once, high over the clouds.', 'She\'s never needed to come twice.'],
    trait: 'She climbs over the top when you get behind her. Don\'t chase her up: turn under her and meet her as she drops.',
    badge: { back: '#e07a45', ink: '#fdf3e2', d: 'M12 31a12 12 0 0 1 24 0zM7 34h34v3H7z', extra: 'M24 8v6M10 15l4 4M38 15l-4 4M5 26h5M43 26h-5', dot: '#e07a45', eye: null },
    words: { in: 'You\'re looking into the sun, Ember One. That\'s where I\'ll be.', hit: 'Once. It\'s always once.', half: 'Twice, then. You\'re the first one I\'ve had to say that to.', last: 'The sun is up, and you\'re still here. Why are you still here?', down: 'So this is how it looks from the other side.' },
  },
  {
    id: 'rival-oldseven', name: 'Old Seven', aircraft: 'sf26', trick: 'roll', last: 'headon', style: 'over', skill: 1, tough: 5.4, turn: 1.08, prize: 2000,          // (style: he goes up and over whoever hunts him, not down under the storm's lid, where nothing locks)
    place: 'Stonewake', sky: 'storm', at: { x: 7600, y: 2600, z: 5200 }, distance: 7800, height: 2700, par: 220, best: [5000, 4060, 6050],
    who: ['He wore the 07 before you did, and left with it one night, in weather like this.', 'He knows everything your aircraft can do. He taught it half of it.'],
    trait: 'Your own jet, flown by whoever knew it first. He rolls when followed, then climbs up and over you.',
    badge: { back: '#26282b', ink: '#b3261e', d: 'M11 13h26v5L25 38h-7l11-19H11z', extra: 'M8 41L40 7', dot: '#d9d5cc', eye: null },
    words: { in: 'That number was mine before it was yours, Ember One. Show me what you\'ve done with it.', hit: 'I know that turn. I invented that turn.', half: 'Good. Harder. They never let me fly like this, either.', last: 'Tell Sundial I kept the logbook. All of it.', down: 'Keep the number, Ember One. It looks better on you.' },
  },
];
export const rivalById = id => RIVALS.find(r => r.id === id) ?? null;

// ---- the radio: every line under its own key, in the form of mission-lines.js. Each pilot is a speaker of their own (`who`).
const keyOf = (r, what) => `rv${r.id.slice(6).replace(/^./, c => c.toUpperCase())}${what[0].toUpperCase()}${what.slice(1)}`;
export const RIVAL_LINES = Object.fromEntries(RIVALS.flatMap(r => Object.entries(r.words).map(([what, text]) => [keyOf(r, what), { who: r.id.slice(6), text }])));
export const lineOf = keyOf;
// The names of the speakers, as the subtitle gives them.
export const SPEAKERS = { ...Object.fromEntries(RIVALS.map(r => [r.id.slice(6), r.name])), flint: 'Flint', tinder: 'Tinder', evensong: 'Evensong', courier: 'Courier', commodore: 'The Commodore', tamarisk: 'Tamarisk Lead', quartermaster: 'The Quartermaster' };          // (and the pair of Hard Frost, src/mission-hardfrost.js)

// ---- the duel as a mission
// The score of the sharp stand-in at each level (`best`: Normal, Easy, Hard) is the S; an A may take 40 seconds longer than that, a B a minute and a half.
const ranksOf = ([n, e, h]) => ({ S: n, A: n - 400, B: n - 900, easy: { S: e, A: e - 320, B: e - 720 }, hard: { S: h, A: h - 500, B: h - 1125 } });
export const DUELS = RIVALS.map((r, i) => ({
  id: r.id, name: r.name, place: r.place, sky: r.sky, kind: 'duel', rival: r, number: i + 1,
  blurb: r.who[0], brief: r.who, expect: r.trait,
  lives: 1, par: r.par, lead: 1.2,
  ranks: ranksOf(r.best),
  goal: { island: r.place, reach: 2600 }, start: { at: { ...r.at, toward: { x: 0, z: 0 } } },
  phases: [{ goal: `Beat ${r.name}`, plan: `Shoot down ${r.name}, one against one`, mood: 'duel', objective: { type: 'duel' },
    groups: [{ n: 1, kind: 'ace', rival: r, bearing: 0, distance: r.distance, height: r.height, hold: 8 }] }],
}));

// What the pilot has to say as his armour goes: 'half' at a half, 'last' at a fifth, once each. `said` is how far it has got (0, 1, 2).
export function talk(left, said) { return said < 2 && left <= 0.2 ? 2 : said < 1 && left <= 0.5 ? 1 : said; }

// The badge as SVG, `size` pixels across: their face on the list, at the briefing and in the debrief.
export function badgeOf(r, size = 40) {
  const b = r.badge;
  return `<svg viewBox="0 0 48 48" width="${size}" height="${size}" aria-hidden="true"><circle cx="24" cy="24" r="22.5" fill="${b.back}" stroke="${b.ink}" stroke-width="1.6"/>`
    + `<path d="${b.d}" fill="${b.ink}"/><path d="${b.extra}" fill="none" stroke="${b.ink}" stroke-width="2.4" stroke-linecap="round"/>${b.eye ? `<circle cx="${b.eye[0]}" cy="${b.eye[1]}" r="1.8" fill="${b.dot}"/>` : ''}</svg>`;
}
