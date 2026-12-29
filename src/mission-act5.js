// The fifth act, "The Highstair": ten missions among the high mountains (41 to 50), in the order of their story, and who flies each of them (docs/AREAS.md, "Act 5, the Highstair").
// The same form as src/mission-act4.js: nothing of it is there when the game starts. This file is fetched with the first briefing of the act (src/acts.js, `whole(5)`) and puts its radio, its speakers and its classes among the
// others by itself.
// Each mission has ONE line below, its import: whoever builds it changes that line to his own file, for instance   import { TIMETABLE, Timetable } from './mission-timetable.js';   and the names in the two lists stay as they are.
import { LINES } from './mission-lines.js';
import { SPEAKERS } from './mission-rivals.js';
import { JOBS } from './mission-act2.js';
import { LINES_FIVE, CLOSING_FIVE } from './mission-lines-5.js';

// ---- 41 Above the Weather: CLIMB
import { WEATHER, Stub as Weather } from './mission-stubs5.js';

// ---- 42 The Timetable: CLIMB
import { TIMETABLE, Stub as Timetable } from './mission-stubs5.js';

// ---- 43 Thin Air: CLIMB
import { THINAIR, Stub as ThinAir } from './mission-stubs5.js';

// ---- 44 The Bore: BORE
import { BORE, Stub as Bore } from './mission-stubs5.js';

// ---- 45 Three Steps: STEPS
import { STEPS, Stub as Steps } from './mission-stubs5.js';

// ---- 46 The Flood: STEPS
import { FLOOD, Stub as Flood } from './mission-stubs5.js';

// ---- 47 Nine Bells: BELLS
import { BELLS, Stub as Bells } from './mission-stubs5.js';

// ---- 48 The Ropeway: BORE
import { ROPEWAY, Ropeway48 as Ropeway } from './mission-ropeway.js';

// ---- 49 The Last Train Down: BORE
import { LASTTRAIN, Stub as LastTrain } from './mission-stubs5.js';

// ---- 50 The Stairkeeper: BELLS (the boss itself is KEEPER's)
import { KEEPER, Stub as Keeper } from './mission-stubs5.js';

export const ACT_FIVE = [WEATHER, TIMETABLE, THINAIR, BORE, STEPS, FLOOD, BELLS, ROPEWAY, LASTTRAIN, KEEPER];
export const JOBS_FIVE = {
  'above-the-weather': Weather, 'the-timetable': Timetable, 'thin-air': ThinAir, 'the-bore': Bore, 'three-steps': Steps,
  'the-flood': Flood, 'nine-bells': Bells, 'the-ropeway': Ropeway, 'last-train-down': LastTrain, 'the-stairkeeper': Keeper,
};
export const CLOSING5 = CLOSING_FIVE;          // what is said on the page at the end of the act
Object.assign(LINES, LINES_FIVE); Object.assign(JOBS, JOBS_FIVE);
Object.assign(SPEAKERS, { boxnine: 'Box Nine', stationmaster: 'The Stationmaster', rime: 'Rime', whistler: 'Whistler', wing3: 'Ember Three' });
