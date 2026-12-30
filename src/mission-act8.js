// The eighth act, "The Charterlands": the last ten missions (71 to 80), in the order of their story, and who flies each of them (docs/AREAS.md, "Act 8, The Charterlands").
// The same form as src/mission-act7.js: nothing of it is there when the game starts. This file is fetched with the first briefing of the act (src/acts.js, `whole(8)`) and puts its radio, its speakers and its classes among the
// others by itself.
// To put your mission in: replace the two lines under its heading by one `import { NAME, Class } from './mission-....js';` and nothing else. The names on the left stay as they are.
import { LINES } from './mission-lines.js';
import { SPEAKERS } from './mission-rivals.js';
import { JOBS } from './mission-act2.js';
import { LINES_EIGHT, CLOSING_EIGHT } from './mission-lines-8.js';
import { stub, Stub } from './mission-stub-8.js';

// ---- 71 Front Door: LAND
const FRONTDOOR = stub('front-door', 'Front Door', 81, { island: 'The First Fence', place: 'The Margin', sky: 'frontdoor', hour: 'Dawn, mist', kind: 'low run', blurb: 'That\'s the address. The way to it goes through eighteen kilometers of flak.', from: [-18500, -5000] });
const FrontDoor = Stub;

// ---- 72 Overtime: WORKS
const OVERTIME = stub('overtime', 'Overtime', 82, { island: 'Overtime', sky: 'grindstone', hour: 'Gray noon', kind: 'strike', blurb: 'The shift\'s been in there for thirty hours. Somebody should clock them out.', from: [-13000, -9000] });
const Overtime = Stub;

// ---- 73 Junk Mail: LAND
const JUNKMAIL = stub('junk-mail', 'Junk Mail', 83, { island: 'Upper Debt', place: 'The Columns', sky: 'breezy', hour: 'A windy afternoon', kind: 'low run', blurb: 'One page, four towns, and a lot of wind.' });
const JunkMail = Stub;

// ---- 74 Tornado Watch: SKIES
const TORNADOWATCH = stub('tornado-watch', 'Tornado Watch', 84, { island: 'The Flats', sky: 'greensky', hour: 'Afternoon, green sky', kind: 'dogfight', blurb: 'Twelve of them, one of you, and some weather.' });
const TornadoWatch = Stub;

// ---- 75 Loose Change: WORKS
const LOOSECHANGE = stub('loose-change', 'Loose Change', 85, { island: 'Little Debt', place: 'The Payroll Line', sky: 'payday', hour: 'Late copper sun', kind: 'strike', blurb: 'Thirty cars, two hundred fifty miles an hour, and nine years of everybody\'s money.', from: [3000, 1500] });
const LooseChange = Stub;

// ---- 76 Class Reunion: COUNT
const CLASSREUNION = stub('class-reunion', 'Class Reunion', 86, { island: 'Halfpenny Field', place: 'Over the mist', sky: 'harvestmoon', hour: 'Night, a huge moon', kind: 'duel', blurb: 'Five old friends. Two of them aren\'t mad anymore.', from: [-14000, 12000], high: 2400 });
const ClassReunion = Stub;

// ---- 77 Hold Your Fire: SKIES
const HOLDFIRE = stub('hold-your-fire', 'Hold Your Fire', 87, { island: 'The Third Fence', sky: 'firstfrost', hour: 'Morning, first frost', kind: 'low run', blurb: 'Four hundred guns, five miles, wheels down. Don\'t touch the trigger.' });
const HoldFire = Stub;

// ---- 78 Wake-Up Call: SIGNET
const WAKEUP = stub('wake-up-call', 'Wake-Up Call', 88, { island: 'Signet', sky: 'curfew', hour: 'Before sunrise', kind: 'low run', blurb: 'Seven bells, no ropes. You\'ll have to do it with the noise.', from: [1500, -9000] });
const WakeUp = Stub;

// ---- 79 Everybody: SIGNET
const EVERYBODY = stub('everybody', 'Everybody', 89, { island: 'Signet', place: 'The Great Gate', sky: 'bigsky', hour: 'A huge afternoon', kind: 'dogfight', blurb: 'Their whole air force shows up. So does everybody you know.', from: [-3000, 5000], high: 2000 });
const Everybody = Stub;

// ---- 80 The Countinghouse: COUNT
const COUNTINGHOUSE = stub('the-countinghouse', 'The Countinghouse', 90, { island: 'The Plinth', place: 'Ledger Square', sky: 'laststorm', hour: 'Dusk, a storm', kind: 'last battle', blurb: 'She\'d like to go over the numbers with you. In person.', from: [-2000, 3500], high: 1400 });
const Countinghouse = Stub;

export const ACT_EIGHT = [FRONTDOOR, OVERTIME, JUNKMAIL, TORNADOWATCH, LOOSECHANGE, CLASSREUNION, HOLDFIRE, WAKEUP, EVERYBODY, COUNTINGHOUSE];
export const JOBS_EIGHT = {
  'front-door': FrontDoor, overtime: Overtime, 'junk-mail': JunkMail, 'tornado-watch': TornadoWatch, 'loose-change': LooseChange,
  'class-reunion': ClassReunion, 'hold-your-fire': HoldFire, 'wake-up-call': WakeUp, everybody: Everybody, 'the-countinghouse': Countinghouse,
};
export const CLOSING8 = CLOSING_EIGHT;          // what is said on the page at the end of the act
Object.assign(LINES, LINES_EIGHT); Object.assign(JOBS, JOBS_EIGHT);
Object.assign(SPEAKERS, { barley: 'Barley', fence: 'Fence Three', comptroller: 'The Comptroller', stilt: 'Stilt', whistler: 'Whistler', boxnine: 'Box Nine', tremor: 'Tremor', dispatch: 'Dispatch', jaybird: 'Jaybird', rime: 'Rime', clinker: 'Clinker', wing3: 'Ember Three' });
