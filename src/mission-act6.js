// The sixth act, "Smokeholm": ten missions among the volcanoes (51 to 60), in the order of their story, and who flies each of them (docs/AREAS.md, "Act 6, Smokeholm").
// The same form as src/mission-act5.js: nothing of it is there when the game starts. This file is fetched with the first briefing of the act (src/acts.js, `whole(6)`) and puts its radio, its speakers and its classes among the
// others by itself.
// To put your mission in: replace the two lines under its heading by one `import { NAME, Class } from './mission-....js';` and nothing else. The names on the left stay as they are.
import { LINES } from './mission-lines.js';
import { SPEAKERS } from './mission-rivals.js';
import { JOBS } from './mission-act2.js';
import { LINES_SIX, CLOSING_SIX } from './mission-lines-6.js';
import { stub, Stub } from './mission-stub-6.js';

// ---- 51 Black Sand: STRAND
const BLACKSAND = stub('black-sand', 'Black Sand', 61, { island: 'Black Strand', sky: 'dawn', hour: 'Dawn', kind: 'strike', blurb: 'The only place they can\'t see you is low over the fire.' });
const BlackSand = Stub;

// ---- 52 House Call: STRAND
const HOUSECALL = stub('house-call', 'House Call', 62, { island: 'Old Smoke', place: 'Five holes in the ground', sky: 'dawn', hour: 'Clear morning', kind: 'low run', blurb: 'Five thermometers, five holes in the ground. The last one coughs.' });
const HouseCall = Stub;

// ---- 53 The Red Burn: LAND
const REDBURN = stub('the-red-burn', 'The Red Burn', 63, { island: 'Second Fork', sky: 'night', hour: 'Night', kind: 'strike', blurb: 'Tonight you decide where the fire goes.' });
const RedBurn = Stub;

// ---- 54 Follow My Lights: WORKS
const FOLLOWLIGHTS = stub('follow-my-lights', 'Follow My Lights', 64, { island: 'Greyling', sky: 'overcast', hour: 'Noon, black as night', kind: 'escort', blurb: 'Three flying boats that can\'t see a thing, and your lights.', from: [-5000, 16000] });
const FollowLights = Stub;

// ---- 55 Born at Noon: WORKS
const BORN = stub('born-at-noon', 'Born at Noon', 65, { island: 'The Shallows', sky: 'noon', hour: 'Noon', kind: 'sea battle', blurb: 'The biggest ship they\'ve got, and an island in its way.', from: [6000, 17000] });
const Born = Stub;

// ---- 56 On the Hour: SMOKE
const ONTHEHOUR = stub('on-the-hour', 'On the Hour', 66, { island: 'Old Smoke', sky: 'overcast', hour: 'Afternoon', kind: 'defence', blurb: 'Bombers in armor, and a mountain that goes off like a clock.' });
const OnTheHour = Stub;

// ---- 57 The Curtain: LAND
const CURTAIN = stub('the-curtain', 'The Curtain', 67, { island: 'The Seam', sky: 'dusk', hour: 'Dusk', kind: 'strike', blurb: 'A wall of fire three miles long, and the gaps in it move.' });
const Curtain = Stub;

// ---- 58 Dry Lightning: SMOKE
const DRYLIGHTNING = stub('dry-lightning', 'Dry Lightning', 68, { island: 'The Cinders', sky: 'night', hour: 'Night', kind: 'duel', blurb: 'All you can see is what the lightning shows you.' });
const DryLightning = Stub;

// ---- 59 Falling Weather: FORGE
const FALLING = stub('falling-weather', 'Falling Weather', 69, { island: 'The Hearth', place: 'Over the Morrow', sky: 'dusk', hour: 'Sunset, through ash', kind: 'defence', blurb: 'Rocks as big as houses, and all of them are meant for the Morrow.', from: [-2000, 9000] });
const Falling = Stub;

// ---- 60 The Bellows: FORGE
const BELLOWS = stub('the-bellows', 'The Bellows', 70, { island: 'The Hearth', sky: 'night', hour: 'Night, then morning', kind: 'last battle', blurb: 'The thing in the crater stands up.', from: [5000, 5000] });
const Bellows = Stub;

export const ACT_SIX = [BLACKSAND, HOUSECALL, REDBURN, FOLLOWLIGHTS, BORN, ONTHEHOUR, CURTAIN, DRYLIGHTNING, FALLING, BELLOWS];
export const JOBS_SIX = {
  'black-sand': BlackSand, 'house-call': HouseCall, 'the-red-burn': RedBurn, 'follow-my-lights': FollowLights, 'born-at-noon': Born,
  'on-the-hour': OnTheHour, 'the-curtain': Curtain, 'dry-lightning': DryLightning, 'falling-weather': Falling, 'the-bellows': Bellows,
};
export const CLOSING6 = CLOSING_SIX;          // what is said on the page at the end of the act
Object.assign(LINES, LINES_SIX); Object.assign(JOBS, JOBS_SIX);
Object.assign(SPEAKERS, { tremor: 'Tremor', forgemaster: 'The Forgemaster', clinker: 'Clinker', whistler: 'Whistler', wing3: 'Ember Three' });
