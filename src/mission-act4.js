// The fourth act, "The Thousand Mouths": ten missions over the delta (31 to 40), in the order of their story, and who flies each of them (docs/MISSIONS.md, "Act four").
// The same form as src/mission-act3.js, but nothing of it is there when the game starts: this file is fetched when somebody wants the act (src/acts.js, `rough`), and then puts its radio, its speakers and
// its classes among the others by itself. 31 to 35 are MOUTHS', 36 to 40 VEIL's.
import { LINES } from './mission-lines.js';
import { SPEAKERS } from './mission-rivals.js';
import { JOBS } from './mission-act2.js';
import { LINES_FOUR, CLOSING_FOUR } from './mission-lines-4.js';
// ---- MOUTHS
import { BROWN, Brown } from './mission-brown.js';
import { UNDER, Under } from './mission-under.js';
import { CUTGRASS, Grass } from './mission-cutgrass.js';
import { TEETH, Teeth } from './mission-teeth.js';
import { SEAFIRE, Fire } from './mission-seafire.js';
// ---- VEIL
import { STILTMARKET as STILTS, Stilts } from './mission-stilts.js';
import { LANTERN, Lantern } from './mission-lantern.js';
import { FIREBREAK, Firebreak } from './mission-firebreak.js';
import { FERRYMAN, Ferryman40 as Ferryman } from './mission-ferryman.js';
import { LONGVEIL, LongVeil } from './mission-longveil.js';

export const ACT_FOUR = [BROWN, UNDER, CUTGRASS, TEETH, SEAFIRE, STILTS, LANTERN, LONGVEIL, FIREBREAK, FERRYMAN];
export const JOBS_FOUR = {
  'brown-water': Brown, 'under-the-edge': Under, cutgrass: Grass, 'the-teeth': Teeth, 'sea-fire': Fire,
  stiltmarket: Stilts, 'lantern-island': Lantern, 'the-long-veil': LongVeil, firebreak: Firebreak, 'the-ferryman': Ferryman,
};
export const CLOSING4 = CLOSING_FOUR;          // what is said on the page at the end of the act
Object.assign(LINES, LINES_FOUR); Object.assign(JOBS, JOBS_FOUR);
Object.assign(SPEAKERS, { stilt: 'Stilt', harbourmaster: 'The Harbourmaster', lacquer: 'Lacquer', whistler: 'Whistler', wing3: 'Ember Three' });
