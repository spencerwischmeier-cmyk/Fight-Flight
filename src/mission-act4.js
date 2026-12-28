// The fourth act, "The Thousand Mouths": ten missions over the delta (31 to 40), in the order of their story, and who flies each of them (docs/MISSIONS.md, "Act four").
// The same form as src/mission-act3.js, but nothing of it is there when the game starts: this file is fetched when somebody wants the act (src/acts.js, `rough`), and then puts its radio, its speakers and
// its classes among the others by itself. 31 to 35 are MOUTHS', 36 to 40 VEIL's.
import { LINES } from './mission-lines.js';
import { SPEAKERS } from './mission-rivals.js';
import { JOBS } from './mission-act2.js';
import { LINES_FOUR, CLOSING_FOUR } from './mission-lines-4.js';
import { stub, Stub } from './mission-stub-4.js';
// ---- MOUTHS
const BROWN = stub('brown-water', 'Brown Water', 41, { island: 'The Mouths', place: 'The Mouths', sky: 'dawn', kind: 'hunt', blurb: 'Boats without a flag. Some of them are only fishermen.' }), Brown = Stub;
const UNDER = stub('under-the-edge', 'Under the Edge', 42, { island: 'Lantern Island', place: 'The Amber', sky: 'noon', kind: 'low run', blurb: 'Up the river below the trees, with a camera.' }), Under = Stub;
const CUTGRASS = stub('cutgrass', 'Cutgrass', 43, { island: 'Cutgrass', place: 'Cutgrass', sky: 'overcast', kind: 'chase', blurb: 'An airstrip that opens for forty seconds.' }), Grass = Stub;
const TEETH = stub('the-teeth', 'The Teeth', 44, { island: 'The Teeth', place: 'The Teeth', sky: 'noon', kind: 'dogfight', blurb: 'Four aces behind fifty-eight stones.' }), Teeth = Stub;
const SEAFIRE = stub('sea-fire', 'Sea Fire', 45, { island: 'The Mouths', place: 'The Mouths', sky: 'night', kind: 'night raid', blurb: 'No moon and no lamps. The water shows them.' }), Fire = Stub;
// ---- VEIL (put your own imports in place of these five lines)
const STILTS = stub('stiltmarket', 'Stiltmarket', 46, { island: 'Stiltmarket', place: 'Stiltmarket', sky: 'storm', kind: 'defence', blurb: 'The town has talked, and helicopters come to burn it.' }), Stilts = Stub;
const LANTERN = stub('lantern-island', 'Lantern Island', 47, { island: 'Lantern Island', place: 'Lantern Island', sky: 'night', kind: 'rescue', blurb: 'The camp up the river. Nothing may fall on the huts.' }), Lantern = Stub;
const LONGVEIL = stub('the-long-veil', 'The Long Veil', 48, { island: 'The Long Veil', place: 'The Long Veil', sky: 'dawn', kind: 'strike', blurb: 'In through the falling water, and out by the side.' }), LongVeil = Stub;
const FIREBREAK = stub('firebreak', 'Firebreak', 49, { island: 'Hundred Steps', place: 'Hundred Steps', sky: 'dusk', kind: 'defence', blurb: 'The forest burns, and eight hundred people are on the temple.' }), Firebreak = Stub;
const FERRYMAN = stub('the-ferryman', 'The Ferryman', 50, { island: 'The Sleeping Pool', place: 'The Sleeping Pool', sky: 'night', kind: 'last battle', blurb: 'One island in the Sleeping Pool was never on the map.' }), Ferryman = Stub;

export const ACT_FOUR = [BROWN, UNDER, CUTGRASS, TEETH, SEAFIRE, STILTS, LANTERN, LONGVEIL, FIREBREAK, FERRYMAN];
export const JOBS_FOUR = {
  'brown-water': Brown, 'under-the-edge': Under, cutgrass: Grass, 'the-teeth': Teeth, 'sea-fire': Fire,
  stiltmarket: Stilts, 'lantern-island': Lantern, 'the-long-veil': LongVeil, firebreak: Firebreak, 'the-ferryman': Ferryman,
};
export const CLOSING4 = CLOSING_FOUR;          // what is said on the page at the end of the act
Object.assign(LINES, LINES_FOUR); Object.assign(JOBS, JOBS_FOUR);
Object.assign(SPEAKERS, { stilt: 'Stilt', harbourmaster: 'The Harbourmaster', lacquer: 'Lacquer', whistler: 'Whistler', wing3: 'Ember Three' });
