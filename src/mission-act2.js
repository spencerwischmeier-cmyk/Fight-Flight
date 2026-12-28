// The second act, "The Long Cold": ten missions after the Nightwharf has gone down (11 to 20), all of them at Hoarfell in the north, in the order of their story, and who
// flies each of them. docs/MISSIONS.md, "Act two", has the story. They are the campaign's in the list and on the debrief (their numbers go
// on from the tenth), but they are not in MISSIONS: the first act is complete without them, and whoever finished it has finished it.
import { NORTH_PLANS } from './mission-north-plans.js';
import { SWELL, Swell } from './mission-swell.js';
import { SMALLLIGHT, SmallLight } from './mission-light.js';
import { FOLLOWING, Follow } from './mission-follow.js';
import { SILENCE, Silence } from './mission-silence.js';
import { ICEBREAKER, Icebreaker } from './mission-icebreaker.js';
import { CANDLE, Candle } from './mission-candle.js';
import { ICE, Ice } from './mission-ice.js';
import { CORNICE, Cornice } from './mission-cornice.js';
import { LIGHTSOUT, Raid } from './mission-raid.js';
import { EVENSONG, Last } from './mission-last.js';
import { Limp } from './mission-limp.js';
import { Wasps } from './mission-wasps.js';
import { White } from './mission-white.js';
import { Twin, Gate } from './mission-tricks.js';
import { Struck } from './mission-struck.js';
import { First, Field, Thorn, Rail, Powder, Straggler, Lamp, Day } from './mission-moments.js';

export const ACT_TWO = [SWELL, SMALLLIGHT, SILENCE, FOLLOWING, ICEBREAKER, CANDLE, LIGHTSOUT, ICE, CORNICE, EVENSONG];
for (const m of ACT_TWO) m.plan = NORTH_PLANS[m.id];          // (what the briefing's table shows for each)
// What runs the parts of a mission that the rules know nothing of. missions.js makes one as the flight begins and calls:
//   update(dt, run)       once a frame, before the rules look; `facts` is then what the objective { type: 'job' } reads
//                         ({ at: the part it speaks of, done, total, complete, left, far, failed }: see OBJECTIVES in mission-logic.js)
//   send(group), ships()  a group with `job: true` is its to send in; returns how many came
//   mark(marks, pool, phase)   what is worth pointing at; true when that has changed (never asked of one with `plain`: the marks are the mission's own)
//   kill(e), driven(e), down(friend)   the fight's news; mine(e): true for what is its own and nobody else's to count
//   through(e), after(dt, run)   (where a class has them) a bomber that got through; and every frame of the moment after the end
//   rows()                its own rows for the debrief: [[what, how many, points], ...]
//   keep(), release()     how it stands, for a checkpoint; and the end of it
//   sure                  0 to 1: fills the bar on the readout, where the mission has one (`bar` in its data); null: no bar just now; `good`: a full bar is a good thing
export const JOBS = { 'long-swell': Swell, 'small-light': SmallLight, 'following-sea': Follow, 'lights-out': Raid, evensong: Last,
  'white-silence': Silence, icebreaker: Icebreaker, 'candle-bay': Candle, 'under-the-ice': Ice, 'the-cornice': Cornice,
  'midnight-hold': Limp, 'wasp-season': Wasps, 'white-water': White,
  'last-light': First, 'harrow-watch': Field, 'long-shadows': Thorn, 'cold-morning': Rail, 'salt-road': Powder, 'slow-freight': Straggler, 'low-tide': Lamp, nightwharf: Struck, daily: Day, 'rival-magpie': Twin, 'rival-tollgate': Gate };          // (and one moment each of the first act's ten; and the fifth extra)
