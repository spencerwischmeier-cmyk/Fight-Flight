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
import { FRONTDOOR, FrontDoor } from './mission-frontdoor.js';

// ---- 72 Overtime: WORKS
import { OVERTIME, Overtime } from './mission-overtime.js';

// ---- 73 Junk Mail: LAND
import { JUNKMAIL, JunkMail } from './mission-junkmail.js';

// ---- 74 Tornado Watch: SKIES
import { TORNADOWATCH, TornadoWatch } from './mission-tornadowatch.js';

// ---- 75 Loose Change: WORKS
import { LOOSECHANGE, LooseChange } from './mission-loosechange.js';

// ---- 76 Class Reunion: COUNT
import { CLASSREUNION, Reunion as ClassReunion } from './mission-classreunion.js';

// ---- 77 Hold Your Fire: SKIES
import { HOLDFIRE, HoldFire } from './mission-holdyourfire.js';

// ---- 78 Wake-Up Call: SIGNET
import { WAKEUP, WakeUp } from './mission-wakeupcall.js';

// ---- 79 Everybody: SIGNET
import { EVERYBODY, Everybody } from './mission-everybody.js';

// ---- 80 The Countinghouse: COUNT
import { COUNTINGHOUSE, Eighty as Countinghouse } from './mission-countinghouse.js';

export const ACT_EIGHT = [FRONTDOOR, OVERTIME, JUNKMAIL, TORNADOWATCH, LOOSECHANGE, CLASSREUNION, HOLDFIRE, WAKEUP, EVERYBODY, COUNTINGHOUSE];
// The briefing's table shows a round piece of the country, `span` metres across: a way that begins beyond its edge begins at the edge (one place for all ten: nobody need reckon it out)
for (const m of ACT_EIGHT) if (typeof m.plan === 'function' && !m.plan.fits) {
  const was = m.plan; m.plan = (...a) => { const p = was(...a), R = 0.485 * p.span, [cx, cz] = p.centre, fit = q => { if (!Array.isArray(q) || typeof q[0] !== 'number') return q; const d = Math.hypot(q[0] - cx, q[1] - cz); return d <= R ? q : [cx + (q[0] - cx) * R / d, cz + (q[1] - cz) * R / d, ...q.slice(2)]; };
    for (const line of p.lines) for (const c of line) { if (Array.isArray(c.path)) c.path = c.path.map(fit); for (const u of Array.isArray(c.units) ? c.units : c.units ? [c.units] : []) { if (u.at) u.at = fit(u.at); if (u.to) u.to = fit(u.to); } } return p; }; m.plan.fits = true;
}
export const JOBS_EIGHT = {
  'front-door': FrontDoor, overtime: Overtime, 'junk-mail': JunkMail, 'tornado-watch': TornadoWatch, 'loose-change': LooseChange,
  'class-reunion': ClassReunion, 'hold-your-fire': HoldFire, 'wake-up-call': WakeUp, everybody: Everybody, 'the-countinghouse': Countinghouse,
};
export const CLOSING8 = CLOSING_EIGHT;          // what is said on the page at the end of the act
Object.assign(LINES, LINES_EIGHT); Object.assign(JOBS, JOBS_EIGHT);
Object.assign(SPEAKERS, { barley: 'Barley', fence: 'Fence Three', comptroller: 'The Comptroller', stilt: 'Stilt', whistler: 'Whistler', boxnine: 'Box Nine', tremor: 'Tremor', dispatch: 'Dispatch', jaybird: 'Jaybird', rime: 'Rime', clinker: 'Clinker', wing3: 'Ember Three' });
