// Proving flights in plain Node: which course an aircraft gets (from its numbers, never its id), the rules of a
// gate course, the saved times, and the speed run flown from start to finish with the real jet (src/flight.js) and
// the real wiring (src/missions.js) behind a stand-in page.
// usage: node tools/missionprovetest.node.mjs
import { Flight } from '../src/flight.js';
import { COURSES, ORDER, CourseRun, courseFor, leanings, built, isBuilt, readProving, mergeProving } from '../src/mission-proving.js';
import { wrap } from '../src/mission-logic.js';
import { buildIslands, heightAt } from '../src/island-shape.js';

let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : extra); };

// ---- which course is an aircraft's own
{
  const first = { id: 'a', armour: 1, missiles: 60, special: 1, gun: 1, fly: { top: 1, thrust: 1, turn: 1, roll: 1 } }, w = (o, f) => ({ ...first, ...o, fly: { ...first.fly, ...f } });
  check('choosing: the fastest gets the speed run, the tightest turner the slalom, the lightest on the stick the roll course', courseFor(w({}, { top: 1.2, turn: 0.9 })) === 'dash' && courseFor(w({}, { turn: 1.25, top: 0.95 })) === 'slalom' && courseFor(w({}, { roll: 1.4, turn: 1.1 })) === 'roll');
  check('choosing: the toughest with the most rockets and the biggest gun gets the strike', courseFor(w({ armour: 1.4, special: 1.5, gun: 1.3 }, { top: 0.85, turn: 0.8 })) === 'strike', JSON.stringify(leanings(w({ armour: 1.4, special: 1.5, gun: 1.3 }))));
  check('choosing: the first jet, which leans nowhere, gets the speed run; so does an aircraft nothing is known of', courseFor(first) === 'dash' && courseFor(null) === 'dash' && courseFor({ id: 'slalom' }) === 'dash');
  check('choosing: it never reads an id', courseFor(w({ id: 'roll' }, { top: 1.3 })) === 'dash');
  check('courses: four are designed, each for something different, and each has words for the readout and a list', ORDER.length === 4 && new Set(ORDER.map(k => COURSES[k].for)).size === 4 && ORDER.every(k => COURSES[k].id === k && COURSES[k].name && COURSES[k].goal.length <= 26 && COURSES[k].blurb.length > 20 && COURSES[k].limit <= 120));
  check('courses: the speed run is built, and an aircraft whose own course is not built yet flies it meanwhile', isBuilt('dash') && built('slalom') === 'dash' && built('dash') === 'dash' && built('nonsense') === 'dash');
}

// ---- the rules of a gate course
{
  const c = { gates: [[0, 100, 0], [1000, 100, 0], [2000, 100, 0]], radius: 100, limit: 30, medals: { gold: 9, silver: 12, bronze: 20 } };
  const fly = (speed, skip = -1) => { const r = new CourseRun(c); let x = -500; for (let t = 0; t < 200 && !r.over; t += 0.05) { x += speed * 0.05; r.update(0.05, { x, y: skip >= 0 && Math.abs(x - c.gates[skip][0]) < 300 ? 900 : 100, z: 0 }); } return r; };
  const quick = fly(250), slow = fly(120), crawl = fly(40), missed = fly(250, 1);
  check('rules: the clock starts at the first gate and stops at the last', quick.result.won && Math.abs(quick.result.time - 8) < 0.3 && quick.result.gates === 3, JSON.stringify(quick.result));
  check('rules: gold, silver, bronze by the time', quick.result.medal === 'Gold' && slow.result.medal === 'Bronze' && fly(180).result.medal === 'Silver', `${quick.result.medal} ${slow.result.medal}`);
  check('rules: out of time is a flight not won', crawl.result.won === false && crawl.result.gates >= 1 && crawl.result.medal === null, JSON.stringify(crawl.result));
  check('rules: a gate flown over the top of is not passed, and the ones after it do not count until it is', missed.result.won === false && missed.result.gates === 1, JSON.stringify(missed.result));
  const idle = new CourseRun(c); for (let t = 0; t < 100 && !idle.over; t += 0.5) idle.update(0.5, { x: -9000, y: 100, z: 0 });
  check('rules: a pilot who never reaches the first gate is not kept waiting for ever', idle.over && idle.result.won === false && idle.result.gates === 0 && idle.result.time === 0);
  let rec = mergeProving(readProving(''), 'a', 'dash', 44.2);
  check('saved: the first time is kept, a slower one is not, a quicker one is and says so', rec.a.dash === 44.2 && !rec.fresh && mergeProving(rec, 'a', 'dash', 50).a.dash === 44.2 && mergeProving(rec, 'a', 'dash', 41).a.dash === 41 && mergeProving(rec, 'a', 'dash', 41).fresh && mergeProving(rec, 'b', 'dash', 60).a.dash === 44.2 && readProving('junk') && Object.keys(readProving('[1]')).length === 0);
}

// ---- the speed run as built: sensible gates over the real islands
{
  const c = COURSES.dash, isles = buildIslands(), G = (x, z) => heightAt(isles, x, z);
  const gaps = c.gates.map((g, i) => Math.hypot(g[0] - (i ? c.gates[i - 1][0] : c.start.x), g[2] - (i ? c.gates[i - 1][2] : c.start.z)));
  check('speed run: eight gates, each two kilometres or so on from the last', c.gates.length === 8 && gaps.every(d => d > 1800 && d < 2600), gaps.map(Math.round).join(' '));
  check('speed run: every gate is well clear of the ground under it', c.gates.every(g => g[1] - G(g[0], g[2]) > 200 && g[1] >= 200), c.gates.map(g => Math.round(g[1] - G(g[0], g[2]))).join(' '));
  check('speed run: it passes over Kiln Head and by Gull Rocks', c.gates.some(g => G(g[0], g[2]) > 100) && c.gates.some(g => Math.hypot(g[0] - 27200, g[2] - 48600) < 600));
}

// ---- flown: the real jet, the real wiring, a stand-in page
const el = () => ({ hidden: false, textContent: '', dataset: {}, classList: { toggle() {}, add() {}, remove() {} }, firstChild: { textContent: '' }, lastChild: { textContent: '' }, children: [], firstElementChild: null,
  addEventListener() {}, append() {}, focus() {}, setAttribute() {}, closest() { return el(); }, querySelector() { return null; }, querySelectorAll() { return []; } });
const els = new Map();
globalThis.document = { getElementById: id => els.get(id) ?? (els.set(id, el()), els.get(id)), querySelector: () => el(), createElement: () => el() };
const { game, emit, on } = await import('../src/game.js');
const { install } = await import('../src/missions.js');
const dt = 1 / 60, still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false };
const flight = new Flight({ pitch: 0 }), kept = new Map(), skies = [], told = [], ended = [], news = [];
Object.assign(game, {
  flight, world: { reset: false }, rig: {}, ui: { start: el() }, params: new URLSearchParams(''), started: false,
  scenery: { setSky(n) { skies.push(n); return true; } },
  store: { get: (k, d) => kept.get(k) ?? d, set: (k, v) => kept.set(k, v) },
  toast() {}, sound: { say() { return true; }, sting() {}, setScene() {}, beep() {}, click() {}, radio: { queue: [] } },
  begin(opts) { game.started = true; emit('begin', opts); },
  end() { if (!game.started) return; game.started = false; emit('end'); },
});
install();
on('mission:objective', o => told.push({ text: o.text, done: o.done, total: o.total, at: (o.at ?? []).map(p => ({ ...p })) }));
on('mission:end', r => ended.push(r));
on('proving:end', r => news.push(r));
// a pilot who points at the next gate and holds the boost in (or never touches the stick, when idle)
function flyCourse(fly, idle = false) {
  flight.setAirframe?.(fly ?? { top: 1, thrust: 1, turn: 1, roll: 1 });
  told.length = 0;
  if (!game.missions.prove()) return null;
  const inp = { ...still }, c = game.missions.course.course;
  let now = 0, gone = 0;
  while (game.started && now < 300) {
    const lap = game.missions.course, g = lap && !lap.over ? c.gates[lap.next] : null;
    inp.x = 0; inp.y = 0; inp.boost = idle ? 0 : 1;
    if (g && !idle) {
      const vx = wrap(g[0] - flight.pos.x), vy = g[1] - flight.pos.y, vz = wrap(g[2] - flight.pos.z), d = Math.hypot(vx, vy, vz), dot = v => vx * v.x + vy * v.y + vz * v.z;
      inp.x = Math.max(-1, Math.min(1, Math.atan2(dot(flight.right), dot(flight.forward)) * 3)); inp.y = Math.max(-1, Math.min(1, Math.asin(Math.max(-1, Math.min(1, dot(flight.up) / Math.max(d, 1)))) * 3));
    }
    flight.update(dt, inp);
    now += dt; gone += flight.speed * dt;
    emit('tick', dt, inp, now);
  }
  return { ...news.at(-1), real: Math.round(now), km: Math.round(gone / 100) / 10 };
}
{
  game.progress = { airframe: { id: 't1', name: 'Test One', armour: 1, missiles: 60, fly: { top: 1, thrust: 1, turn: 1, roll: 1 } } };
  const a = flyCourse(), c = COURSES.dash;
  console.log(`     the first jet: ${JSON.stringify(a)}`);
  check('flown: the first jet finishes the speed run inside two minutes, all eight gates', a?.won && a.gates === 8 && a.time < 120 && a.course === 'dash' && a.jet === 't1', JSON.stringify(a));
  check('flown: and earns a medal for it, with gold only just in reach of a perfect line', ['Gold', 'Silver'].includes(a.medal) && a.time > c.medals.gold - 3 && a.time < c.medals.bronze, `${a.time} s against ${JSON.stringify(c.medals)}`);
  check('flown: under its own sky, from its own start', skies.at(-1) === c.sky);
  check('flown: the readout and the display follow the gates one by one', told.length === 10 && told[0].done === 0 && told[0].total === 8 && told[0].at[0]?.name === 'Gate 1' && told[7].at[0]?.name === 'Gate 8' && told.at(-1).done === 8 && told.at(-1).at.length === 0 && els.get('ob-count').textContent === '8/8', JSON.stringify(told.map(o => o.at[0]?.name ?? o.done)));
  check('flown: the banner says how it went, and then it is back to the title with no debrief and no mission news', /^Speed run · [\d.]+ s/.test(els.get('mission-banner').lastChild.textContent) && !game.started && game.missions.course === null && ended.length === 0 && game.missions.current === null, els.get('mission-banner').lastChild.textContent);
  check('flown: the time is kept for that aircraft', readProving(kept.get('proving'))?.t1?.dash === a.time && game.missions.proving.best.t1.dash === a.time && game.missions.proving.mine === 'dash');
  // a faster aircraft feels it: the same pilot, the same line, a better time
  game.progress.airframe = { id: 't2', name: 'Test Two', armour: 0.9, missiles: 50, fly: { top: 1.15, thrust: 1.1, turn: 0.95, roll: 1 } };
  const b = flyCourse(game.progress.airframe.fly);
  console.log(`     a faster one: ${JSON.stringify(b)}`);
  check('flown: a faster aircraft flies it quicker, which is the point of it', !flight.setAirframe || (b?.won && b.time < a.time - 1), `${b?.time} against ${a.time}`);
  check('flown: each aircraft keeps its own time', readProving(kept.get('proving')).t1.dash === a.time && (!b?.won || readProving(kept.get('proving')).t2.dash === b.time));
  // a pilot who does nothing runs out of time and is sent home
  game.progress.airframe = { id: 't3', name: 'Test Three', armour: 1, missiles: 60, fly: { top: 1, thrust: 1, turn: 1, roll: 1, } };
  const idle = flyCourse(null, true);
  check('flown: a pilot who misses the gates is out of time, and nothing is kept', idle && idle.won === false && !readProving(kept.get('proving')).t3, JSON.stringify(idle));
  check('a sortie under way cannot be interrupted by a proving flight', (game.started = true, game.missions.prove() === false) && ((game.started = false), true));
}
console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
