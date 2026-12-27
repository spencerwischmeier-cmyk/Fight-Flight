// One flight of forty minutes with the real game, in plain Node behind a stand-in page (tools/wholepage.mjs), on an iPhone's screen: what grows? A simple pilot fights whoever comes and goes from
// island to island in between. Every five minutes: what the chip holds, the script's memory, the listeners, clocks and things in the scene, and how long the frames were; and at the end every list in the whole
// game (each array, map and set that can be reached from `game`) that has gone on growing. No browser, no queue; some ten minutes.
//   WHO=1: and who made what is still held of all that was made after the first of those times (V8's own sampling).
//   [GAME=<another copy>] [HZ=30] node --expose-gc tools/longflight.node.mjs [minutes, 40]
process.env.SCREEN ??= '844x390'; process.env.DPR ??= '3';
const { openPage, startGame, frame, asked, clock, root } = await import('./wholepage.mjs');
const MINUTES = +(process.argv[2] ?? 40), HZ = +(process.env.HZ ?? 30), EVERY = Math.min(5, MINUTES / 4);
const { doc } = openPage('http://localhost/index.html?nosw=1', {}); const errors = []; let bad = 0, inFlight = false, late = 0;
console.error = (...a) => errors.push(a.map(x => x?.stack ?? String(x)).join(' ').slice(0, 300)); console.warn = () => {}; process.on('unhandledRejection', e => errors.push(String(e?.stack ?? e).slice(0, 300)));
asked.log = k => { if (k === 'shader' && inFlight) late++; };
await startGame(); const g = () => globalThis.__game, run = async (n, done) => { for (let i = 0; i < n; i++) { await frame(); if (done?.()) return true; } return false; };
const check = (t, ok, more = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', t, more); };
await run(3000, () => doc.body.classList.contains('ready')); await run(3000, () => g().warm); await run(1500, () => g().skiesAsked && !g().ahead?.jobs?.length); await run(300);

// ---- every list that can be reached: path → how long it is
const lists = () => { const out = new Map(), seen = new Set([globalThis, globalThis.document, globalThis.window]); let q = [['', g()]], n = 0;
  while (q.length) { const next = []; for (const [at, o] of q) { if (!o || seen.has(o) || ++n > 3e6) continue; seen.add(o); if (ArrayBuffer.isView(o) || o instanceof ArrayBuffer) { continue; }
    if (o instanceof Map || o instanceof Set) { out.set(at + '{}', o.size); let i = 0; for (const v of o.values()) { if (i++ > 60) break; if (v && typeof v === 'object') next.push([at + '{}.', v]); } continue; }
    if (Array.isArray(o)) { const k = at + '[]'; out.set(k, (out.get(k) ?? 0) + o.length); for (let i = 0; i < Math.min(o.length, 60); i++) if (o[i] && typeof o[i] === 'object') next.push([at + '[]', o[i]]); continue; }
    for (const k of Object.keys(o)) { if (/^(parentNode|ctx|parent|_on)$/.test(k)) continue; let v; try { v = o[k]; } catch { continue; } if (v && (typeof v === 'object')) next.push([at + '.' + k, v]); } } q = next; }
  return out; };
const things = () => { let n = 0; g().jet?.scene?.traverse(() => n++); return n; }, ears = () => { let n = 0; for (const l of globalThis._on.values()) n += l.length; for (const l of doc._on.values()) n += l.length; for (const e of doc.all()) for (const l of e._on.values()) n += l.length; return n; };

// ---- the pilot
const G = g(), f = G.flight, c = G.combat, inp = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false, targetHold: false, lookX: 0, lookY: 0, lookActive: false, lookDX: 0, lookDY: 0 };
const PLACES = [[0, 0], ...(G.scenery?.islands ?? []).map(i => [i.x, i.z]), [60000, 9000]].filter(p => p.every(Number.isFinite)); let goal = 0, shot = 0;
const wrap = d => d - 65536 * Math.round(d / 65536);
function fly(t) {
  const P = c.player; inp.x = inp.y = inp.boost = inp.brake = 0; inp.gun = false; if (P.dead) return;
  const roam = t % 240 < 90, T = roam ? null : c.target; let dx, dy, dz;
  if (T) { dx = T.pos.x - f.pos.x; dy = T.pos.y - f.pos.y; dz = T.pos.z - f.pos.z; } else { const p = PLACES[goal % PLACES.length]; dx = wrap(p[0] - f.pos.x); dz = wrap(p[1] - f.pos.z); dy = 700 - f.pos.y; if (Math.hypot(dx, dz) < 1500) goal++; inp.boost = 1; }
  const d = Math.hypot(dx, dy, dz) || 1, r = f.right, u = f.up, w = f.forward, ex = Math.atan2(dx * r.x + dy * r.y + dz * r.z, dx * w.x + dy * w.y + dz * w.z), ey = Math.asin(Math.max(-1, Math.min(1, (dx * u.x + dy * u.y + dz * u.z) / d)));
  inp.x = Math.max(-1, Math.min(1, ex * 3)); inp.y = Math.max(-1, Math.min(1, ey * 3)); if (T) { if (d > 2600) inp.boost = 1; inp.gun = d < 900 && Math.hypot(ex, ey) < 0.12; if (c.locked && t > shot) { c.fireMissile(); shot = t + 1.2; } }
  const land = Math.max(0, G.scenery?.heightAt(f.pos.x, f.pos.z) ?? 0, G.scenery?.heightAt(f.pos.x + w.x * 1500, f.pos.z + w.z * 1500) ?? 0); if (f.pos.y < land + 300 && w.y < 0.35) { inp.y = u.y > 0 ? 1 : -1; inp.x = 0; }
  if (c.inbound > 0 && P.flares > 0 && t > shot - 0.5) c.flare();
}
G.controls.poll = () => inp; G.begin({ mode: 'free' }); await run(400, () => !G.takeoff?.on && !doc.body.classList.contains('holding')); inFlight = true;
const rows = [], kept = []; let ms = [], t = 0; const all = Math.round(MINUTES * 60 * HZ), step = Math.round(EVERY * 60 * HZ);
let S = null; const note = async () => { globalThis.gc?.(); const h = asked.held(), m = process.memoryUsage(), s = ms.sort((a, b) => a - b), info = G.renderer.info; const row = { at: t / 60, pictures: h.pictures, n: h.n, shapes: h.shapes, heap: m.heapUsed / 1048576, arrays: m.arrayBuffers / 1048576, programs: info.programs.length, scene: things(), ears: ears(), clocks: clock.timers.length, mid: s[s.length >> 1] ?? 0, worst: s.at(-1) ?? 0, long: s.filter(x => x > 12).length, kills: c.player.kills, losses: c.player.losses };
  if (process.env.WHO && rows.length === 1) { const { Session } = await import('node:inspector/promises'); S = new Session(); S.connect(); await S.post('HeapProfiler.enable'); await S.post('HeapProfiler.startSampling', { samplingInterval: 4096 }); }
  rows.push(row); kept.push(lists()); console.log(`${row.at.toFixed(0).padStart(3)} min: pictures ${h.pictures.toFixed(1)} MB in ${h.n}, shapes ${h.shapes.toFixed(1)}, script ${row.heap.toFixed(1)} + arrays ${row.arrays.toFixed(1)} MB, ${row.programs} shaders, ${row.scene} things, ${row.ears} listeners, ${row.clocks} clocks; a frame ${row.mid.toFixed(1)} ms, longest ${row.worst.toFixed(0)}, ${row.long} over 12; ${row.kills} down, lost ${row.losses}`); ms = []; };
await note();
for (let i = 1; i <= all; i++) { t = i / HZ; fly(t); ms.push(await frame(1000 / HZ)); if (i % step === 0) await note(); }
if (S) { globalThis.gc?.(); const { profile } = await S.post('HeapProfiler.stopSampling'), by = {}; let sum = 0; (function walk(N, up) { const c = N.callFrame, at = c.url ? `${c.functionName || '(top)'} ${c.url.split('/').pop()}:${c.lineNumber + 1}` : up, own = c.url ? at : `${c.functionName} in ${up}`; if (N.selfSize) { by[own] = (by[own] ?? 0) + N.selfSize; sum += N.selfSize; } for (const k of N.children) walk(k, at); })(profile.head, '');
  console.log(`still held of what was made since: ${(sum / 1048576).toFixed(1)} MB`); for (const [k, v] of Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 24)) console.log(`${(v / 1024).toFixed(0).padStart(7)} KB  ${k}`); }
const HALF = rows.length >> 1, a = rows[HALF], b = rows.at(-1),      // (the first half fills what is kept on purpose: the land's close pieces, the clouds of another sky)
   more = k => b[k] - a[k], grew = (k, by) => check(`${k} does not grow`, more(k) <= by, `${a[k].toFixed(1)} after ${a.at.toFixed(0)} minutes, ${b[k].toFixed(1)} after ${b.at.toFixed(0)}`);
grew('pictures', 6); grew('shapes', 3); grew('heap', 6); grew('arrays', 6); grew('ears', 4); grew('clocks', 6); grew('scene', 30); check('no shader is built in it', late === 0, `${late}`); check('nothing went wrong', !errors.length, errors.slice(0, 3).join(' | '));
const piles = []; for (const [k, n] of kept.at(-1)) { const v = kept.slice(1).map(m => m.get(k) ?? 0); if (n > 40 && n > v[HALF - 1] * 1.3 + 20 && v.every((x, i) => !i || x >= v[i - 1])) piles.push([n - v[HALF - 1], `${k}: ${v.join(', ')}`]); }
piles.sort((x, y) => y[0] - x[0]); check('no list goes on growing', !piles.length, `${kept.at(-1).size} looked at`); for (const p of piles.slice(0, 24)) console.log('     ' + p[1].slice(0, 260));
console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
