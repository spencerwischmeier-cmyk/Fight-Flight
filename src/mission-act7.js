// The seventh act, "Halcyon": ten missions over a city of four million (61 to 70), in the order of their story, and who flies each of them (docs/AREAS.md, "Act 7, Halcyon").
// The same form as src/mission-act6.js: nothing of it is there when the game starts. This file is fetched with the first briefing of the act (src/acts.js, `whole(7)`) and puts its radio, its speakers and its classes among the
// others by itself.
// To put your mission in: replace the two lines under its heading by one `import { NAME, Class } from './mission-....js';` and nothing else. The names on the left stay as they are.
import { LINES } from './mission-lines.js';
import { SPEAKERS } from './mission-rivals.js';
import { JOBS } from './mission-act2.js';
import { LINES_SEVEN, CLOSING_SEVEN } from './mission-lines-7.js';
import { stub, Stub } from './mission-stub-7.js';

// ---- 61 Rush Hour: LAND
const RUSHHOUR = stub('rush-hour', 'Rush Hour', 71, { island: 'The Rond', place: 'Downtown', sky: 'rushhour', hour: 'Morning', kind: 'low run', blurb: 'Dispatch talks you through downtown like a cab driver.' });
const RushHour = Stub;

// ---- 62 Window Cleaners: TOWERS
const CLEANERS = stub('window-cleaners', 'Window Cleaners', 72, { island: 'The Glasshouse', sky: 'noon', hour: 'Noon', kind: 'strike', blurb: 'Iron spiders as big as a bus, and the only way up is straight up.' });
const Cleaners = Stub;

// ---- 63 Founders' Night: LAMPS
const FOUNDERS = stub('founders-night', 'Founders\' Night', 73, { island: 'Halcyon Bay', sky: 'festival', hour: 'A warm night', kind: 'defence', blurb: 'A million people, eight barges of fireworks, and something black in between.' });
const Founders = Stub;

// ---- 64 The Extension Cord: LAND
const CORD = stub('extension-cord', 'The Extension Cord', 74, { island: 'Mercy Hill', sky: 'downpour', hour: 'Evening, pouring', kind: 'escort', blurb: 'Four hundred beds, five minutes of battery, and two miles of cable.' });
const Cord = Stub;

// ---- 65 Speed Limit: WORKS
const SPEEDLIMIT = stub('speed-limit', 'Speed Limit', 75, { island: 'The Rond', place: 'Founders\' Avenue', sky: 'goldenhour', hour: 'Late sun', kind: 'duel', blurb: 'Jaybird wants a race. She cheats.' });
const SpeedLimit = Stub;

// ---- 66 Don't Wake It: CROWN
const DONTWAKE = stub('dont-wake-it', 'Don\'t Wake It', 76, { island: 'The Halo', sky: 'highdawn', hour: 'First light', kind: 'recon', blurb: 'There\'s one cloud up there that never moves. Go in quiet.', high: 3400 });
const DontWake = Stub;

// ---- 67 Timber: TOWERS
const TIMBER = stub('timber', 'Timber', 77, { island: 'One Charter Place', sky: 'leaden', hour: 'Gray noon', kind: 'strike', blurb: 'Seven hundred meters of tower, and it has to fall that way.' });
const Timber = Stub;

// ---- 68 Candlepower: LAMPS
const CANDLEPOWER = stub('candlepower', 'Candlepower', 78, { island: 'The Rond', place: 'The dark city', sky: 'candlepower', hour: 'Night, no lights', kind: 'duel', blurb: 'No radar, no lock, no lights. Then somebody finds a flashlight.' });
const Candlepower = Stub;

// ---- 69 Wide Load: WORKS
const WIDELOAD = stub('wide-load', 'Wide Load', 79, { island: 'Founders\' Landing', place: 'The Lull', sky: 'seafog', hour: 'Morning fog', kind: 'escort', blurb: 'A carrier, a river, and six bridges that weren\'t built for it.' });
const WideLoad = Stub;

// ---- 70 The Crown: CROWN
const THECROWN = stub('the-crown', 'The Crown', 80, { island: 'The Halo', place: 'Over the Stacks', sky: 'crownnight', hour: 'Dusk, then night', kind: 'last battle', blurb: 'Nobody signed. So it comes down.', high: 1900 });
const TheCrown = Stub;

export const ACT_SEVEN = [RUSHHOUR, CLEANERS, FOUNDERS, CORD, SPEEDLIMIT, DONTWAKE, TIMBER, CANDLEPOWER, WIDELOAD, THECROWN];
export const JOBS_SEVEN = {
  'rush-hour': RushHour, 'window-cleaners': Cleaners, 'founders-night': Founders, 'extension-cord': Cord, 'speed-limit': SpeedLimit,
  'dont-wake-it': DontWake, timber: Timber, candlepower: Candlepower, 'wide-load': WideLoad, 'the-crown': TheCrown,
};
export const CLOSING7 = CLOSING_SEVEN;          // what is said on the page at the end of the act
Object.assign(LINES, LINES_SEVEN); Object.assign(JOBS, JOBS_SEVEN);
Object.assign(SPEAKERS, { dispatch: 'Dispatch', broker: 'The Broker', jaybird: 'Jaybird', wing3: 'Ember Three' });
