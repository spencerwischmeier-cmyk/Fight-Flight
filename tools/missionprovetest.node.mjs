// Proving flights in plain Node: which course an aircraft gets (from its numbers, never its id), the rules of a
// gate course, the saved times, and the speed run flown from start to finish with the real jet (src/flight.js) and
// the real wiring (src/missions.js) behind a stand-in page.
// usage: node tools/missionprovetest.node.mjs
import { Flight } from '../src/flight.js';
import { COURSES, ORDER, CourseRun, forLevel, keyFor, courseFor, fliesFor, leanings, built, isBuilt, asks, total, medalFor, nextMedal, readProving, mergeProving } from '../src/mission-proving.js';
import { AIRFRAMES } from '../src/airframes.js';
import { Gates } from '../src/mission-gates.js';
import { wrap } from '../src/mission-logic.js';
import { buildIslands, heightAt } from '../src/island-shape.js';

let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : extra); };

// ---- which course is an aircraft's own
{
  const first = { id: 'a', armour: 1, missiles: 60, special: 1, gun: 1, fly: { top: 1, thrust: 1, turn: 1, roll: 1 } }, w = (o, f) => ({ ...first, ...o, fly: { ...first.fly, ...f } });
  check('choosing: the fastest gets the speed run, the tightest turner the slalom, the lightest on the stick the roll course', courseFor(w({}, { top: 1.2, turn: 0.9 })) === 'dash' && courseFor(w({}, { turn: 1.25, top: 0.95 })) === 'slalom' && courseFor(w({}, { roll: 1.4, turn: 1.1 })) === 'roll');
  check('choosing: the one that carries the most and takes the most gets the range', courseFor(w({ armour: 1.4, missiles: 84 }, { top: 0.85, turn: 0.8 })) === 'range' && courseFor(w({ armour: 1.1, missiles: 96 }, { top: 0.9, turn: 0.8 })) === 'range', JSON.stringify(leanings(w({ armour: 1.4, missiles: 84 }))));
  check('choosing: the first jet, which leans nowhere, gets the speed run; so does an aircraft nothing is known of', courseFor(first) === 'dash' && courseFor(null) === 'dash' && courseFor({ id: 'slalom' }) === 'dash');
  check('choosing: it never reads an id', courseFor(w({ id: 'roll' }, { top: 1.3 })) === 'dash');
  check('courses: four are designed, each for something different, and each has words for the readout and a list', ORDER.length === 4 && new Set(ORDER.map(k => COURSES[k].for)).size === 4 && ORDER.every(k => COURSES[k].id === k && COURSES[k].name && COURSES[k].goal.length <= 26 && COURSES[k].blurb.length > 20 && COURSES[k].limit <= (COURSES[k].ships ? 360 : 150)));
  check('courses: all four are built (the range since round 7); the gun run is kept but switched off, and asking for it flies the speed run', ORDER.every(isBuilt) && !ORDER.includes('strike') && !isBuilt('strike') && built('strike') === 'dash' && built('slalom') === 'slalom' && built('range') === 'range' && built('nonsense') === 'dash');
  check('courses: every built one has medal times in order, inside its time allowed, and says what it asks', ORDER.filter(isBuilt).every(k => { const c = COURSES[k], m = c.medals; return m.gold > 5 && m.gold < m.silver && m.silver < m.bronze && m.bronze < c.limit && asks(c).length >= 2 && asks(c)[0].includes(String(total(c))); }) && asks(COURSES.roll).some(t => /flat/.test(t)) && !asks(COURSES.dash).some(t => /flat/.test(t)));
  check('courses: every real aircraft is given a course by its numbers, and all four courses are somebody\'s', AIRFRAMES.every(a => ORDER.includes(courseFor(a))) && new Set(AIRFRAMES.map(courseFor)).size === 4, AIRFRAMES.map(a => `${a.id}:${courseFor(a)}`).join(' '));
  check('medals: a time earns the best medal it is inside, and the next one up is named with its time', medalFor(COURSES.dash, 26) === 'Gold' && medalFor(COURSES.dash, 30) === 'Silver' && medalFor(COURSES.dash, 37) === 'Bronze' && medalFor(COURSES.dash, 50) === null && nextMedal(COURSES.dash, 26) === null && nextMedal(COURSES.dash, 30).name === 'Gold' && nextMedal(COURSES.dash, 50).name === 'Bronze' && nextMedal(COURSES.dash, 50).time === COURSES.dash.medals.bronze);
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

// ---- a gate that has to be flown on a wing tip
{
  const c = { gates: [[0, 100, 0], [1000, 100, 0], [2000, 100, 0]], radius: 100, bank: 50 * Math.PI / 180, penalty: 3, limit: 60, medals: { gold: 9, silver: 12, bronze: 20 } };
  // straight down the line at 250 m/s, banked as told at each gate
  const fly = banks => { const r = new CourseRun(c), flats = []; let x = -500; for (let t = 0; t < 200 && !r.over; t += 0.02) { x += 250 * 0.02; const i = Math.min(2, Math.max(0, Math.round(x / 1000))); r.update(0.02, { x, y: 100, z: 0 }, banks[i]); if (r.flat) flats.push(i); } return { ...r.result, flats }; };
  const clean = fly([1.1, -1.1, 1.1]), flat = fly([1.1, 0.2, -1.1]), level = fly([0, 0, 0]);
  check('knife edge: banked hard over either way, every gate counts and nothing is added', clean.won && clean.faults === 0 && Math.abs(clean.time - 8) < 0.5 && clean.medal === 'Gold', JSON.stringify(clean));
  check('knife edge: a gate flown too flat is behind the jet all the same, said once, and costs its seconds', flat.won && flat.faults === 1 && flat.flats.join() === '1' && Math.abs(flat.time - clean.time - 3) < 0.6 && flat.medal === 'Silver', JSON.stringify(flat));
  check('knife edge: flown level all the way it is still finished, three penalties slower', level.won && level.faults === 3 && level.time > clean.time + 8, JSON.stringify(level));
  const plain = new CourseRun({ ...c, bank: 0 }); for (let x = -500; x < 2400 && !plain.over; x += 5) plain.update(0.02, { x, y: 100, z: 0 }, 0);
  check('knife edge: a course that asks for no bank never counts a fault', plain.result.won && plain.result.faults === 0);
}

// ---- the rings drawn in the world (no screen needed to build them)
{
  const g = new Gates(), c = COURSES.dash, at = { x: c.start.x, y: c.start.y, z: c.start.z };
  g.show(c, at, 0);
  const M = g.mesh.matrixWorld.clone(), spot = i => { g.mesh.getMatrixAt(i, M); return [M.elements[12], M.elements[13], M.elements[14], Math.hypot(M.elements[0], M.elements[1], M.elements[2])]; };
  check('rings: one for each gate, standing where the gate is, in one mesh', g.mesh.count === 8 && g.mesh.visible && c.gates.every((p, i) => { const s = spot(i); return s[0] === p[0] && s[1] === p[1] && s[2] === p[2]; }) && g.mesh.isInstancedMesh);
  check('rings: never wider than the gate itself, and clear of the sea', ORDER.filter(isBuilt).every(k => COURSES[k].gates.every(p => { const [w, h] = g.size(COURSES[k], p); return h <= COURSES[k].radius && w <= h && p[1] - h > 20; })));
  check('rings: a gate to be flown on a wing tip is drawn as a tall narrow slot', (([w, h]) => w < h * 0.6)(g.size(COURSES.roll, COURSES.roll.gates[0])) && (([w, h]) => w === h)(g.size(c, c.gates[0])));
  g.show(c, at, 3);
  const col = i => [...g.mesh.instanceColor.array.slice(i * 3, i * 3 + 3)];
  check('rings: a gate flown is gone, the next is the brightest and amber, the rest dimmer', spot(2)[3] === 0 && spot(3)[3] > 100 && col(3)[0] > col(3)[2] && col(3)[0] > 2 * col(4)[0] && col(4)[0] > col(6)[0]);
  g.show(c, { x: c.gates[0][0] - 65536, y: 500, z: c.gates[0][2] }, 0);
  check('rings: they are stood in the copy of the world the jet is in', Math.abs(spot(0)[0] - (c.gates[0][0] - 65536)) < 1);
  g.hide();
  check('rings: hidden when the flight is over', !g.mesh.visible && g.mesh.count === 0);
}

// ---- the courses as built: sensible gates over the real islands
{
  const isles = buildIslands(), G = (x, z) => heightAt(isles, x, z);
  for (const k of ['slalom', 'roll']) {
    const c = COURSES[k], pts = [[c.start.x, c.start.y, c.start.z], ...c.gates];
    let low = 1e9;
    for (let i = 1; i < pts.length; i++) for (let t = 0; t <= 1; t += 0.05) { const a = pts[i - 1], b = pts[i]; low = Math.min(low, a[1] + (b[1] - a[1]) * t - G(a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t)); }
    check(`${c.name}: the straight line from gate to gate is never within 100 m of rock or sea`, low >= 100, `lowest ${Math.round(low)} m`);
    check(`${c.name}: a run-in of two kilometres, and every gate the same distance on from the last`, Math.hypot(c.gates[0][0] - c.start.x, c.gates[0][2] - c.start.z) >= 1900 && new Set(c.gates.slice(1).map((g, i) => Math.round(g[0] - c.gates[i][0]))).size === 1);
  }
  check('Stack slalom: it runs over the sea stacks of The Tines', COURSES.slalom.gates.some(g => Math.hypot(g[0] - 31300, g[2] - 23300) < 500) && [[30800, 23300], [31500, 23525]].every(([x, z]) => G(x, z) > 100));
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
  addEventListener(type, fn) { (this.heard ??= {})[type] = fn; }, append() {}, focus() {}, setAttribute() {}, closest() { return el(); }, querySelector() { return null; }, querySelectorAll() { return []; } });       // (a listener is kept, so a test can press the button)
const els = new Map();
globalThis.document = { getElementById: id => els.get(id) ?? (els.set(id, el()), els.get(id)), querySelector: () => el(), createElement: () => el() };
const { game, emit, on } = await import('../src/game.js');
const { install } = await import('../src/missions.js');
const dt = 1 / 60, still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false };
const flight = new Flight({ pitch: 0 }), kept = new Map(), skies = [], told = [], ended = [], news = [], said = [], toasts = [], played = [], beeps = [];
Object.assign(game, {
  flight, world: { reset: false }, rig: {}, ui: { start: el() }, params: new URLSearchParams(''), started: false,
  scenery: { setSky(n) { skies.push(n); return true; } },
  store: { get: (k, d) => kept.get(k) ?? d, set: (k, v) => kept.set(k, v) },
  toast(t) { toasts.push(t); }, sound: { say(key, l) { said.push([key, l?.text]); return true; }, play(name) { played.push(name); return name === 'gate' ? {} : null; }, sting() {}, setScene() {}, beep(hz) { beeps.push(hz); }, click() {}, radio: { queue: [] } },
  begin(opts) { game.started = true; emit('begin', opts); },
  end() { if (!game.started) return; game.started = false; emit('end'); },
});
install();
on('mission:objective', o => told.push({ text: o.text, done: o.done, total: o.total, at: (o.at ?? []).map(p => ({ ...p })) }));
on('mission:end', r => ended.push(r));
on('proving:end', r => news.push(r));
// The stand-in pilot. It points at the next gate, boosts whenever it is lined up and brakes when the gate is far
// off the nose. On a wing-tip course it rolls for the gate after two tenths of a second before reaching each gate
// and holds the jet on its side until that gate is behind: late enough that only a quick roller is over in time.
function flyCourse(kind, a, idle = false) {
  if (a) game.progress = { airframe: a };
  flight.setAirframe?.(a?.fly ?? { top: 1, thrust: 1, turn: 1, roll: 1 });
  told.length = 0;
  if (!game.missions.prove(kind)) return null;
  const inp = { ...still }, c = game.missions.course.course;
  let now = 0, gone = 0;
  while (game.started && now < 300) {
    const lap = game.missions.course;
    let g = lap && !lap.over ? c.gates[lap.next] : null, hold = false;
    inp.x = 0; inp.y = 0; inp.boost = 0; inp.brake = 0;
    if (g && !idle) {
      if (c.bank && c.gates[lap.next + 1] && Math.hypot(wrap(flight.pos.x - g[0]), flight.pos.y - g[1], wrap(flight.pos.z - g[2])) <= c.radius * 0.9 + flight.speed * 0.2) { g = c.gates[lap.next + 1]; hold = true; }
      const vx = wrap(g[0] - flight.pos.x), vy = g[1] - flight.pos.y, vz = wrap(g[2] - flight.pos.z), d = Math.hypot(vx, vy, vz), dot = v => vx * v.x + vy * v.y + vz * v.z;
      const off = Math.atan2(dot(flight.right), dot(flight.forward));
      inp.x = hold ? (off < 0 ? -1 : 1) : Math.max(-1, Math.min(1, off * 3)); inp.y = Math.max(-1, Math.min(1, Math.asin(Math.max(-1, Math.min(1, dot(flight.up) / Math.max(d, 1)))) * 3));
      inp.boost = Math.abs(off) < 0.3 ? 1 : 0; inp.brake = Math.abs(off) > 1 ? 1 : 0;
    }
    flight.update(dt, inp);
    now += dt; gone += flight.speed * dt;
    emit('tick', dt, inp, now);
  }
  return { ...news.at(-1), real: Math.round(now), km: Math.round(gone / 100) / 10 };
}
const jetOf = id => AIRFRAMES.find(a => a.id === id), FIRST = AIRFRAMES[0], T1 = { id: 't1', name: 'Test One', short: 'Test One', armour: 1, missiles: 60, fly: { top: 1, thrust: 1, turn: 1, roll: 1 } };
{
  const a = flyCourse(undefined, T1), c = COURSES.dash;
  console.log(`     the first jet: ${JSON.stringify(a)}`);
  check('flown: the first jet finishes the speed run inside two minutes, all eight gates', a?.won && a.gates === 8 && a.time < 120 && a.course === 'dash' && a.jet === 't1', JSON.stringify(a));
  check('flown: and earns silver for it: gold is out of its reach on a perfect line', a.medal === 'Silver' && a.time > c.medals.gold + 1, `${a.time} s against ${JSON.stringify(c.medals)}`);
  check('flown: under its own sky, from its own start', skies.at(-1) === c.sky);
  check('flown: the readout and the display follow the gates one by one', told.length === 10 && told[0].done === 0 && told[0].total === 8 && told[0].at[0]?.name === 'Gate 1' && told[7].at[0]?.name === 'Gate 8' && told.at(-1).done === 8 && told.at(-1).at.length === 0 && els.get('ob-count').textContent === '8/8', JSON.stringify(told.map(o => o.at[0]?.name ?? o.done)));
  check('flown: the banner says how it went, and no mission news is sent', /^Speed run · [\d.]+ s · Silver/.test(els.get('mission-banner').lastChild.textContent) && !game.started && game.missions.course === null && ended.length === 0 && game.missions.current === null, els.get('mission-banner').lastChild.textContent);
  check('flown: then the end card: the time, the medal, whose best it is, and what gold takes', els.get('mission').hidden === false && els.get('mission-prove').hidden === false && els.get('mission-list').hidden === true && els.get('pv-name').textContent === 'Course complete' && els.get('pv-time').textContent === a.time.toFixed(1)
    && els.get('pv-medal').textContent === 'Silver medal' && /Test One/.test(els.get('pv-best').textContent) && els.get('pv-fly').textContent === 'Fly again' && els.get('pv-result').hidden === false && game.missions.proved?.time === a.time,
  JSON.stringify([els.get('pv-name').textContent, els.get('pv-time').textContent, els.get('pv-medal').textContent, els.get('pv-best').textContent]));
  check('flown: Sundial has a word for it, with its words to show until it is recorded', said.at(-1)?.[0] === 'pDone' && /Course complete/.test(said.at(-1)[1]), JSON.stringify(said.at(-1)));
  check('flown: the time is kept for that aircraft', readProving(kept.get('proving'))?.t1?.dash === a.time && game.missions.proving.best.t1.dash === a.time && game.missions.proving.mine === 'dash');
  // the card before a flight: what the course asks
  check('the card before a flight names the course, says what it asks, and offers to fly it', game.missions.openProving('roll') === true && els.get('pv-name').textContent === 'Knife edge' && els.get('pv-fly').textContent === 'Fly' && els.get('pv-result').hidden === true && els.get('pv-back').textContent === 'Missions' && /Test One/.test(els.get('pv-sub').textContent) && /Speed run/.test(els.get('pv-note').textContent));
  // a pilot who does nothing runs out of time and is sent home
  const idle = flyCourse('dash', { ...T1, id: 't3' }, true);
  check('flown: a pilot who misses the gates is out of time, nothing is kept, and the card says so', idle && idle.won === false && !readProving(kept.get('proving')).t3 && els.get('pv-name').textContent === 'Out of time' && els.get('pv-time').textContent === '–', JSON.stringify(idle));
  check('flown: and another for a pilot out of time', said.at(-1)?.[0] === 'pLate');
  // the buttons: Fly on the card, Restart in the pause menu, and leaving by the pause menu's Main menu
  {
    game.progress = { airframe: T1 };
    game.missions.openProving('slalom');
    els.get('pv-fly').heard.click();
    const c = COURSES.slalom, lap0 = game.missions.course, n0 = news.length;
    check('the card\'s Fly flies the course on the card, from its own start at the same speed every time', game.started && lap0?.course === c && flight.pos.x === c.start.x && flight.pos.y === c.start.y && Math.abs(flight.speed - 280) < 1 && els.get('mission').hidden === true && skies.at(-1) === 'dawn' && els.get('restart').hidden === false);
    flight.pos.set(...c.gates[0]); emit('tick', dt, still, 1); emit('tick', dt, still, 1);
    const mid = game.missions.course.next;
    els.get('restart').heard.click();
    const lap1 = game.missions.course;
    check('Restart in the pause menu flies it again from the start, with no card and nothing kept', mid === 1 && game.started && lap1 && lap1 !== lap0 && lap1.next === 0 && lap1.time === 0 && flight.pos.x === c.start.x && news.length === n0 && els.get('mission').hidden === true && els.get('ob-count').textContent === '0/10', `${mid} ${lap1?.next} ${news.length - n0}`);
    game.end();
    check('leaving by the pause menu goes to the title: no card, no news, the restart button put away', !game.started && game.missions.course === null && els.get('mission').hidden === true && news.length === n0 && els.get('restart').hidden === true && els.get('objective').hidden === true);
  }
  // asked for from the hangar: the hangar steps aside, and the end card leads back to it (and "Fly again" keeps that)
  {
    game.hangar = { isOpen: true, opened: [], open(o) { this.opened.push(o); this.isOpen = true; }, close() { this.isOpen = false; } };
    const h = flyCourse('dash', T1), back1 = els.get('pv-back').textContent, shut = game.hangar.isOpen === false;
    els.get('pv-fly').heard.click();                       // Fly again, from the end card
    const again = game.started && game.missions.course?.course.id === 'dash';
    game.end();
    game.missions.openProving('dash');                     // (the card before a flight, with the hangar closed: it was not opened from there)
    const plain = els.get('pv-back').textContent;
    game.hangar.isOpen = true;
    game.missions.openProving('dash');                     // the card asked for from the hangar
    const back2 = els.get('pv-back').textContent;
    els.get('pv-back').heard.click();
    check('a flight asked for from the hangar: the hangar steps aside, and the end card leads back to it', h?.won && shut && back1 === 'Hangar' && again, `${back1} ${shut} ${again}`);
    check('so does the card when it was asked for from the hangar, and its button opens the hangar on its aircraft; from the list it still says Missions', plain === 'Missions' && back2 === 'Hangar' && game.hangar.opened.length === 1 && game.hangar.opened[0]?.tab === 'jets' && els.get('mission').hidden === true, `${plain} ${back2} ${JSON.stringify(game.hangar.opened)}`);
    game.hangar = undefined;
  }
  check('a sortie under way cannot be interrupted by a proving flight, or by its card', (game.started = true, game.missions.prove() === false && game.missions.openProving() === false) && ((game.started = false), true));
}
// ---- the medals: gold is for the aircraft the course is for
if (flight.setAirframe) {
  const row = (k, ids) => ids.map(id => { const r = flyCourse(k, jetOf(id)); return { id, ...r }; });
  const dash = row('dash', ['vg31', 'st44', 'sf26', 'aj8']), sl = row('slalom', ['fs17', 'dl9', 'sf26', 'vg31']), roll = row('roll', ['tb12', 'dl9', 'sf26', 'bw52']);
  const say = list => list.map(r => `${r.id} ${r.won ? r.time + ' s' : 'out of time'}${r.faults ? ' (' + r.faults + ' flat)' : ''} ${r.medal ?? 'no medal'}`).join(', ');
  console.log(`     speed run: ${say(dash)}\n     slalom: ${say(sl)}\n     knife edge: ${say(roll)}`);
  check('speed run: the fastest aircraft makes gold; the first jet and a slow one cannot', courseFor(jetOf('vg31')) === 'dash' && dash[0].medal === 'Gold' && dash[1].medal !== 'Gold' && dash[2].medal === 'Silver' && dash[3].time > dash[0].time + 8, say(dash));
  check('slalom: the tightest turner makes gold; the first jet and the fastest aircraft cannot', courseFor(jetOf('fs17')) === 'slalom' && sl[0].medal === 'Gold' && sl[1].time > sl[0].time && sl[2].won && !['Gold', 'Silver'].includes(sl[2].medal) && sl[3].medal !== 'Gold', say(sl));
  check('knife edge: the lightest on the stick makes gold with every gate clean, the next quickest roller silver; the first jet takes penalties and no medal near it', courseFor(jetOf('tb12')) === 'roll' && courseFor(jetOf('dl9')) === 'roll' && roll[0].medal === 'Gold' && roll[0].faults === 0 && ['Gold', 'Silver'].includes(roll[1].medal) && roll[2].faults >= 2 && !['Gold', 'Silver'].includes(roll[2].medal) && roll[3].medal === null, say(roll));
  // (the stand-in sound here has the chime and not the buzz: the chime is played, and the buzz falls back to its low note)
  check('each gate passed plays the recorded chime, a gate flown too flat the buzz, and a note stands in where the sound has none', played.filter(n => n === 'gate').length > 50 && played.includes('gateFlat') && beeps.includes(300) && !beeps.includes(880), `${played.length} played, beeps ${[...new Set(beeps)].join(' ')}`);
  check('a gold time is said to be one, and a gate flown too flat is told to the pilot there and then', said.some(x => x[0] === 'pGold') && toasts.some(t => /Too flat: 3 seconds added/.test(t)), JSON.stringify(toasts.slice(-2)));
  check('each aircraft keeps its own time on each course', readProving(kept.get('proving')).tb12?.roll === roll[0].time && readProving(kept.get('proving')).fs17?.slalom === sl[0].time && readProving(kept.get('proving')).vg31?.dash === dash[0].time && readProving(kept.get('proving')).t1.dash > 0);
  {
    // (round 7) the list for any aircraft, as the hangar's page reads it: the missions' rows with `mine`, and its proving times and medals
    const rows = game.missions.listFor('tb12'), kn = rows.proving?.find(c => c.id === 'roll'), rg = rows.proving?.find(c => c.id === 'range');
    check('listFor(id): the mission rows for that aircraft, with its time and medal on each built course and which course is its own', Array.isArray(rows) && rows.length >= 7 && rows.every(r => r.name && 'mine' in r) && rows.aircraft === 'tb12' && rows.own === 'roll' && rows.proving.length === 4 && kn.own && kn.time === roll[0].time && kn.medal === roll[0].medal && kn.gold === COURSES.roll.medals.gold && rg.time === null && rg.medal === null && !rg.own
      && game.missions.listFor('nobody').proving.every(c => c.time === null) && game.missions.listFor(jetOf('aj8')).own === 'range' && game.missions.listFor(null).length >= 7, JSON.stringify(rows.proving));
  }
  // three aircraft are built for the range (round 7: built, in the gun run's place): each flies it as its own
  const stand = ['st44', 'aj8', 'bw52'].map(id => `${id}:${courseFor(jetOf(id))}>${fliesFor(jetOf(id))}`).join(' ');
  check('the three heavy aircraft have the range as their own course and fly it; every aircraft has a built course', stand === 'st44:range>range aj8:range>range bw52:range>range' && AIRFRAMES.every(a => isBuilt(fliesFor(a)) && fliesFor(a) === courseFor(a)) && fliesFor(null) === 'dash', stand);
  check('the card says the range is the Ironbark\'s own course, with its eighteen targets and one load of missiles', (game.progress = { airframe: jetOf('aj8') }, game.missions.proving.mine === 'range' && game.missions.proving.flies === 'range') && game.missions.openProving() && els.get('pv-name').textContent === 'The range' && /own course/.test(els.get('pv-note').textContent), `${els.get('pv-name').textContent} / ${els.get('pv-note').textContent}`);
}
// ---- round 9: the range has medal times of its own on Easy and on Hard, and a best time kept for each
{
  const c = COURSES.range, n = c.ships.length + c.sites.length, at = { x: 0, y: 0, z: 0 };
  const fly = (level, time, change) => { const r = new CourseRun(c, level); r.update(1, at, 0, 0, 0); if (change) r.eased(change); r.update(time - 1, at, 0, n, 0); return r.result; };
  const E = forLevel(c, 'easy').medals, N = c.medals, H = forLevel(c, 'hard').medals;
  check('the range: gold is quickest on Easy and slowest on Hard, in order on each, inside the limit there', [E, N, H].every(m => m.gold < m.silver && m.silver < m.bronze) && E.gold < N.gold && N.gold < H.gold && H.bronze <= forLevel(c, 'hard').limit * 1.8, JSON.stringify([E, N, H]));
  check('the range earns its medal at the level it is flown at; eased on the way it goes by the easier level, and made harder it stays', fly('normal', 240).medal === 'Gold' && fly('easy', 240).medal === 'Silver' && fly('hard', H.gold - 1).medal === 'Gold' && fly('normal', 240, 'easy').medal === 'Silver' && fly('normal', 240, 'easy').level === 'easy' && fly('easy', 240, 'hard').level === 'easy');
  check('its best times are kept apart for each level; a course of gates is the same at every level', keyFor(c, 'easy') === 'range:easy' && keyFor(c, 'normal') === 'range' && keyFor(c, 'hard') === 'range:hard' && ['easy', 'normal', 'hard'].every(l => keyFor(COURSES.dash, l) === 'dash' && forLevel(COURSES.dash, l) === COURSES.dash));
}
{
  // and on the page: flown on Hard, the card and the end card go by Hard's times, and the time is kept for Hard alone
  const was = combat.level.id;
  combat.setLevel('hard'); game.progress = { airframe: jetOf('aj8') }; kept.delete('proving');
  game.missions.openProving('range');
  const note = els.get('pv-note').textContent;
  game.missions.prove('range');
  for (let i = 0; i < 90; i++) emit('tick', 1 / 60, {}, i / 60);
  for (const e of [...game.missions.targets]) combat._kill(e, 'missile');
  for (let i = 0; i < 60 * 5 && game.started; i++) emit('tick', 1 / 60, {}, i / 60);
  const mine = readProving(kept.get('proving')).aj8 ?? {};
  check("the range's card and end card on Hard: Hard's medal times, a medal, and a time kept apart from Normal's", /medal times for Hard/.test(note) && !game.started && els.get('pv-medal').textContent === 'Gold medal' && mine['range:hard'] > 0 && mine.range === undefined, `${note} / ${els.get('pv-medal').textContent} / ${JSON.stringify(mine)}`);
  combat.setLevel(was); game.progress = undefined;
}
console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
