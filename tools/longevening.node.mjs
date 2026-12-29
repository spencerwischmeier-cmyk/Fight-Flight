// A long evening with the real game, in plain Node behind a stand-in page (tools/wholepage.mjs): laps of some twenty minutes, each three missions (over the evening all fifteen; one won, one lost, one
// broken off), a rival, a free flight with its sky changed, photo mode and the pause, its replay, a walk through the hangar, the menus. After each lap, on the title: what the chip and the script hold,
// listeners, clocks, things in the scene and on the page; then the same ten seconds of free flight at the same place under the same sky: how long a frame is. At the end every list that has gone on growing.
// Friends and rivals fly any of the player's twenty aircraft, and each kind once met is kept (all of them together: 23 MB on the chip, 18 in the script): KINDS=1 makes them all first, so that what still grows is a leak.
//   [KINDS=1] [GAME=<another copy>] [HZ=30] node --expose-gc tools/longevening.node.mjs [laps, 5] [minutes of each flight, 4] [update: a newer version is waiting]
process.env.SCREEN ??= '844x390'; process.env.DPR ??= '3';
const { openPage, startGame, frame, asked, clock, root } = await import('./wholepage.mjs');
const N = process.argv.slice(2).filter(a => /^[\d.]+$/.test(a)).map(Number), LAPS = N[0] ?? 5, MIN = N[1] ?? 4, HZ = +(process.env.HZ ?? 30), DT = 1000 / HZ, UPDATE = process.argv.includes('update');
const { MISSIONS } = await import(root + '/src/mission-data.js'), { ACT_TWO } = await import(root + '/src/mission-act2.js'), { DUELS } = await import(root + '/src/mission-rivals.js'), { JET_IDS } = await import(root + '/src/airframes.js');
// ACT=5: the evening is flown in that act's ten missions instead (its country is made, left and made again; one in the making comes with ?rough); ONLY=44,46,50: in these alone, so that every lap is like the last and what grows then is a leak
const OWN = +(process.env.ACT ?? 0), ALL = OWN ? (await (await import(root + '/src/acts.js')).rough(OWN)).missions.filter((m, i) => !process.env.ONLY || process.env.ONLY.split(',').includes(String(OWN * 10 - 9 + i))) : [...MISSIONS, ...ACT_TWO], mixed = ALL.map((m, i) => ALL[(i * 7) % ALL.length]);
const { doc } = openPage(`http://localhost/index.html?nosw=1&menus=1${OWN ? `&rough=${OWN}` : ''}`, { 'sft-flown': '1', 'sft-school': 'done', 'sft-missions': JSON.stringify(Object.fromEntries([...ALL, ...DUELS].map(m => [m.id, { cleared: true, rank: 'C', score: 1 }]))) });
const errors = []; let bad = 0, late = 0, inFlight = false; const lateOnes = [];
if (UPDATE) {      // (the worker of the page has a newer version lying ready, and says so again and again)
  const W = { controller: { postMessage() {} }, on: [], startMessages() {}, addEventListener(k, f) { if (k === 'message') W.on.push(f); }, register: async () => ({ addEventListener() {}, update: async () => {}, waiting: {}, installing: null }), ready: Promise.resolve({ active: { postMessage() {} }, waiting: {} }), getRegistration: async () => undefined };
  navigator.serviceWorker = W; globalThis.__newerSaid = () => { for (const f of W.on) f({ data: { type: 'newer' } }); };
}
console.error = (...a) => errors.push(a.map(x => x?.stack ?? String(x)).join(' ').slice(0, 300)); console.warn = () => {}; process.on('unhandledRejection', e => errors.push(String(e?.stack ?? e).slice(0, 300)));
asked.log = (k, w) => { if (k === 'shader' && inFlight) { late++; lateOnes.push(w); } };
await startGame(); const g = () => globalThis.__game, $ = id => doc.getElementById(id); let frames = 0, longest = [0, ''], where = '';
const run = async (n, done) => { for (let i = 0; i < n; i++) { const ms = await frame(DT); frames++; if (ms > longest[0]) longest = [ms, where]; if (done?.()) return true; } return !done; };
const check = (t, ok, more = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', t, more); };
await run(6000, () => doc.body.classList.contains('ready')); await run(3000, () => g().warm); await run(3000, () => g().skiesAsked && !g().ahead?.jobs?.length); await run(300);
{ const P = g().progress, own = P.owns.bind(P); P.owns = (kind, id) => (kind === 'jet' ? true : own(kind, id)); }

// ---- every list that can be reached: path → how long it is
const lists = () => { const out = new Map(), seen = new Set([globalThis, globalThis.document, globalThis.window]); let q = [['', g()]], n = 0;
  while (q.length) { const next = []; for (const [at, o] of q) { if (!o || seen.has(o) || ++n > 3e6) continue; seen.add(o); if (ArrayBuffer.isView(o) || o instanceof ArrayBuffer) continue;
    if (o instanceof Map || o instanceof Set) { const k = at + '{}'; out.set(k, (out.get(k) ?? 0) + o.size); let i = 0; for (const v of o.values()) { if (i++ > 60) break; if (v && typeof v === 'object') next.push([at + '{}.', v]); } continue; }
    if (Array.isArray(o)) { const k = at + '[]'; out.set(k, (out.get(k) ?? 0) + o.length); for (let i = 0; i < Math.min(o.length, 60); i++) if (o[i] && typeof o[i] === 'object') next.push([at + '[]', o[i]]); continue; }
    for (const k of Object.keys(o)) { if (/^(parentNode|ctx|parent|_on)$/.test(k)) continue; let v; try { v = o[k]; } catch { continue; } if (v && (typeof v === 'object')) next.push([at + '.' + k, v]); } } q = next; }
  return out; };
const things = () => { let n = 0; g().jet?.scene?.traverse(() => n++); return n; };
const earsBy = () => { const o = {}, add = (who, m) => { for (const [k, l] of m) if (l.length) o[`${who} ${k}`] = (o[`${who} ${k}`] ?? 0) + l.length; }; add('window', globalThis._on); add('page', doc._on); for (const e of doc.all()) if (e._on.size) add(e.id ? '#' + e.id : e.tagName, e._on); if (navigator.serviceWorker?.on) o['worker message'] = navigator.serviceWorker.on.length; return o; };
const sum = o => Object.values(o).reduce((a, b) => a + b, 0);

// ---- the pilot (as in longflight.node.mjs)
const G = g(), f = G.flight, c = G.combat, inp = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false, targetHold: false, lookX: 0, lookY: 0, lookActive: false, lookDX: 0, lookDY: 0 };
const PLACES = [[0, 0], ...(G.scenery?.islands ?? []).map(i => [i.x, i.z]), [60000, 9000]].filter(p => p.every(Number.isFinite)); let goal = 0, shot = 0, t = 0;
const wrap = d => d - 65536 * Math.round(d / 65536), poll0 = G.controls.poll;
function fly() {
  const P = c.player; inp.x = inp.y = inp.boost = inp.brake = 0; inp.gun = false; if (P.dead) return;
  const roam = t % 240 < 60, T = roam ? null : c.target; let dx, dy, dz;
  if (T) { dx = T.pos.x - f.pos.x; dy = T.pos.y - f.pos.y; dz = T.pos.z - f.pos.z; } else { const p = PLACES[goal % PLACES.length]; dx = wrap(p[0] - f.pos.x); dz = wrap(p[1] - f.pos.z); dy = 700 - f.pos.y; if (Math.hypot(dx, dz) < 1500) goal++; inp.boost = 1; }
  const d = Math.hypot(dx, dy, dz) || 1, r = f.right, u = f.up, w = f.forward, ex = Math.atan2(dx * r.x + dy * r.y + dz * r.z, dx * w.x + dy * w.y + dz * w.z), ey = Math.asin(Math.max(-1, Math.min(1, (dx * u.x + dy * u.y + dz * u.z) / d)));
  inp.x = Math.max(-1, Math.min(1, ex * 3)); inp.y = Math.max(-1, Math.min(1, ey * 3)); if (T) { if (d > 2600) inp.boost = 1; inp.gun = d < 900 && Math.hypot(ex, ey) < 0.12; if (c.locked && t > shot) { c.fireMissile(); shot = t + 1.2; } }
  const land = Math.max(0, G.scenery?.heightAt(f.pos.x, f.pos.z) ?? 0, G.scenery?.heightAt(f.pos.x + w.x * 1500, f.pos.z + w.z * 1500) ?? 0); if (f.pos.y < land + 300 && w.y < 0.35) { inp.y = u.y > 0 ? 1 : -1; inp.x = 0; }
  if (c.inbound > 0 && P.flares > 0 && t > shot - 0.5) c.flare();
}
const pilot = on => { G.controls.poll = on ? () => { fly(); return inp; } : poll0; };
const flight = async (name, secs) => { where = name; pilot(true); await run(400 * HZ / 60, () => !G.takeoff?.on && !doc.body.classList.contains('holding')); inFlight = true; for (let i = 0; i < secs * HZ && G.started; i++) { t += 1 / HZ; await run(1); if (i % (20 * HZ) === 0) globalThis.__newerSaid?.(); } inFlight = false; };
const menu = async () => { pilot(false); where = 'menus'; for (let i = 0; i < 6 && (!$('mission').hidden || !$('after')?.hidden); i++) { const b = ['db-menu', 'af-menu', 'end-menu', 'mission-close'].map($).find(b => b && !b.hidden && !b.closest('[hidden]')); if (!b) break; b.click(); await run(40); } if (G.started) G.end(); await run(60); };

if (process.env.KINDS) { const A = await import(root + '/src/ahead.js'); for (const id of JET_IDS) await run(2000, () => G.ahead.want('friend:' + id, () => A.friendAhead(id, c, G.jet), true)); await run(600); }
const rows = [], kept = [];
const note = async lap => {
  await menu(); await run(20 * HZ); for (let i = 0; i < 3; i++) { globalThis.gc?.(); await run(5); }
  const h = asked.held(), m = process.memoryUsage(), info = G.renderer.info, e = earsBy();
  const row = { lap, at: frames / HZ / 60, pictures: h.pictures, shapes: h.shapes, depth: h.depth, heap: m.heapUsed / 1048576, arrays: m.arrayBuffers / 1048576, programs: info.programs.length, geometries: info.memory.geometries, textures: info.memory.textures, scene: things(), page: [...doc.all()].length, ears: sum(e), by: e, clocks: clock.timers.length, by2: h.by, saved: [...Array(localStorage.length)].reduce((s, _, i) => s + (localStorage.getItem(localStorage.key(i))?.length ?? 0), 0) };
  kept.push(lists());
  // the yardstick: the same ten seconds
  G.scenery.setSky('dusk'); await run(200); where = 'the yardstick'; G.begin({ mode: 'free' }); await run(30 * HZ, () => !G.takeoff?.on && !doc.body.classList.contains('holding')); G.controls.poll = () => { inp.x = inp.y = inp.boost = inp.brake = 0; inp.gun = false; return inp; };
  f.pos.set(4000, 900, -6000); f.setHeading?.(0.6); await run(3 * HZ); const ms = []; asked.draws = asked.tris = 0; for (let i = 0; i < 600; i++) { if (i % 60 === 0) { f.pos.set(4000, 900, -6000); } ms.push(await frame(1000 / 60)); } ms.sort((a, b) => a - b); row.mid = ms[300]; row.low = ms[60]; row.draws = asked.draws / 600; row.tris = asked.tris / 600; G.end(); await run(60); await menu();
  rows.push(row); console.log(`lap ${lap}, ${row.at.toFixed(0)} min: pictures ${h.pictures.toFixed(1)} MB in ${h.n}, shapes ${h.shapes.toFixed(1)}, depth ${h.depth.toFixed(1)}; script ${row.heap.toFixed(1)} + ${row.arrays.toFixed(1)} MB; ${row.programs} shaders, ${row.geometries} geometries, ${row.textures} textures, ${row.scene} things, ${row.page} elements, ${row.ears} listeners, ${row.clocks} clocks, ${row.saved} letters saved; the yardstick ${row.mid.toFixed(2)} ms (a tenth under ${row.low.toFixed(2)}), ${row.draws.toFixed(0)} draws, ${(row.tris / 1000).toFixed(0)}k triangles; longest so far ${longest[0].toFixed(0)} ms (${longest[1]})`);
};
await note(0);
const SKIES = ['noon', 'storm', 'night', 'dawn', 'mist', 'overcast', 'rainbow'];
for (let lap = 1; lap <= LAPS; lap++) {
  for (let k = 0; k < 3; k++) {
    const m = mixed[((lap - 1) * 3 + k) % mixed.length]; where = 'the list'; $('campaign').click(); await run(10); G.missions.listAt(m.id); await run(5); doc.querySelector(`button[data-mission="${m.id}"]`)?.click(); await run(4 * HZ); G.missions.start(m.id); await flight(m.id, MIN * 60);
    if (k === 0) { G.missions.run?._end?.(true, 'won'); await run(30 * HZ, () => !$('mission').hidden && !$('mission-debrief').hidden); } else if (k === 1) { for (let i = 0; i < 12 && !(!$('mission').hidden && !$('mission-debrief').hidden) && G.started; i++) { c.player.invuln = 0; c._hurt(200); await run(7 * HZ, () => !$('mission').hidden && !$('mission-debrief').hidden); } } else { G.setPaused(true); await run(HZ); G.setPaused(false); await run(HZ); G.end(); }
    where = 'the report'; await run(4 * HZ); if (k === 0 && G.replay?.can !== false && !$('db-replay')?.hidden) { $('db-replay').click(); await run(25 * HZ); G.replay.stop?.(); await run(HZ); } await menu();
  }
  { const r = DUELS[(lap - 1) % DUELS.length]; G.missions.brief(r.id); await run(3 * HZ); G.missions.start(r.id); await flight(r.id, MIN * 45); G.end(); await run(HZ); await menu(); }
  where = 'hangar'; G.hangar.open(); await run(2 * HZ); for (let i = 0; i < 6; i++) { const id = JET_IDS[(lap * 6 + i) % JET_IDS.length]; doc.querySelector(`button[data-jet="${id}"]`)?.click(); await run(3 * HZ); if (i === 3) { G.progress.select('jet', id); await run(HZ); } } for (const b of doc.querySelectorAll('#hangar [role="tab"], #hangar [data-page]')) { b.click(); await run(HZ / 2); } G.hangar.close(); await run(2 * HZ);
  G.scenery.setSky(SKIES[lap % SKIES.length]); await run(HZ); G.begin({ mode: 'free' }); c.spawnFriends?.(2, {}); await flight('free flight', MIN * 30); for (let i = 0; i < 3; i++) { G.scenery.changeSky(SKIES[(lap + i + 1) % SKIES.length], 16); await flight('a change of sky', 25); }
  where = 'photo mode'; G.setPaused(true); await run(10); G.photo?.enter?.(); await run(4 * HZ); G.scenery.setSky(SKIES[(lap + 2) % SKIES.length]); await run(2 * HZ); G.photo?.leave?.(); await run(10);
  asked.away = true; doc.dispatchEvent({ type: 'visibilitychange' }); await run(10); asked.away = false; doc.dispatchEvent({ type: 'visibilitychange' }); await run(10); G.setPaused(false); await flight('free flight', MIN * 15); G.end(); await run(2 * HZ); if (G.replay?.can) { G.replay.play?.(); where = 'replay'; await run(20 * HZ); G.replay.stop?.(); await run(HZ); }
  for (const id of ['campaign', 'rivals', 'fly', 'pilot-open', 'help-open', 'settings-open']) { where = id; $(id)?.click(); await run(HZ); await menu(); doc.querySelectorAll('[data-back]').forEach(b => { if (!b.closest('[hidden]')) b.click(); }); await run(10); }
  await note(lap);
}
const a = rows[Math.min(2, rows.length - 1)], b = rows.at(-1), laps = b.lap - a.lap || 1, grew = (k, by, unit = '') => check(`${k} does not grow`, b[k] - a[k] <= by, `${a[k].toFixed(1)} after lap ${a.lap}, ${b[k].toFixed(1)} after lap ${b.lap}${unit}`);      // (the first two laps fill what is kept on purpose)
grew('pictures', 6); grew('shapes', 3); grew('depth', 1); grew('heap', 6); grew('arrays', 6); grew('ears', 2); grew('clocks', 6); grew('scene', 30); grew('page', 40); grew('geometries', 12); grew('programs', 4);
for (const [k, v] of Object.entries(b.by)) if (v > (a.by[k] ?? 0)) console.log(`     more listeners: ${k}: ${a.by[k] ?? 0} to ${v}`);
check('a frame is no longer at the end than at the start', b.mid < rows[0].mid * 1.15, `${rows.map(r => r.mid.toFixed(2)).join(', ')} ms`); check('no shader is built in a flight', late === 0, `${late} ${[...new Set(lateOnes)].slice(0, 6).join('; ')}`); check('nothing went wrong', !errors.length, errors.slice(0, 3).join(' | '));
const piles = []; for (const [k, n] of kept.at(-1)) { const v = kept.slice(1).map(m => m.get(k) ?? 0), h = v.length >> 1; if (n > 40 && n > v[h] * 1.2 + 12 && v.every((x, i) => !i || x >= v[i - 1])) piles.push([n - v[h], `${k}: ${v.join(', ')}`]); }
piles.sort((x, y) => y[0] - x[0]); check('no list goes on growing', !piles.length, `${kept.at(-1).size} looked at`); for (const p of piles.slice(0, 24)) console.log('     ' + p[1].slice(0, 260));
console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
