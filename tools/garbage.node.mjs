// What a frame leaves to be tidied away: the real game in Node (tools/wholepage.mjs) under V8's sampling of everything made, by function, in ordinary flight, a fight, on the ship and in the menus.
// V8 also puts every broken number it cannot keep in a register into a box of 16 bytes; Safari's engine never does (it holds them in place). So the two are told apart by the size of what was made: "things" (objects, lists, small functions,
// words) are what Safari has to tidy too, "numbers" are V8's own and are only named, and with them what V8 makes to walk a list (`next`) or for Math.hypot, which Safari's engine does without. (A thing of 104 bytes looks like a number at this sampling; there are hardly any.)
//   [GAME=<another copy>] node --expose-gc tools/garbage.node.mjs [free,fight,seat,ship,mission,title,hangar,table] [seconds, 20] [top, 25] [lines] [numbers]      (lines: line by line; numbers: rank the boxed ones instead)
import { Session } from 'node:inspector/promises';
import { openPage, startGame, frame, root } from './wholepage.mjs';
const A = process.argv.slice(2), N = A.filter(a => /^\d+$/.test(a)).map(Number), SECS = N[0] ?? 20, TOP = N[1] ?? 25, WHAT = (A.find(a => /^(free|fight|seat|ship|mission|title|hangar|table|pick|list)/.test(a)) ?? 'free,fight').split(','), LINES = A.includes('lines'), NUM = A.includes('numbers'), EVERY = 200;
const { MISSIONS } = await import(root + '/src/mission-data.js'); console.warn = () => {};
const { doc } = openPage('http://localhost/index.html?nosw=1', { 'sft-missions': JSON.stringify(Object.fromEntries(MISSIONS.map(m => [m.id, { cleared: true, rank: 'C', score: 1 }]))), 'sft-school': 'done', 'sft-flown': '1' });
const say = process.env.SAY ? t => console.log(((performance.now()) / 1000).toFixed(1), t) : () => {};
await startGame(); say('started'); const g = () => globalThis.__game, $ = id => doc.getElementById(id), run = async (n, done) => { for (let i = 0; i < n; i++) { await frame(); if (done?.()) return true; } return false; };
await run(3000, () => doc.body.classList.contains('ready')); say('ready'); await run(3000, () => g().warm); say('warm'); await run(1500, () => g().skiesAsked && !g().ahead?.jobs?.length); await run(700);
say('all made');
const S = new Session(); S.connect(); await S.post('HeapProfiler.enable');
const boxed = s => s % 208 === 0 && s / 208 < 4, V8S = /^(next|hypot)$/;
async function count(name, each) {
  say(name); await run(900, () => { each?.(0); return false; }); globalThis.gc?.();
  await S.post('HeapProfiler.startSampling', { samplingInterval: EVERY, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
  say('settled'); const n = SECS * 60; for (let i = 0; i < n; i++) { each?.(i); await frame(); }
  const { profile: P } = await S.post('HeapProfiler.stopSampling'), at = new Map(), up = new Map(); (function walk(x) { at.set(x.id, x); for (const c of x.children ?? []) { up.set(c.id, x.id); walk(c); } })(P.head);
  const by = {}, th = {}, sizes = {}; let things = 0, numbers = 0, page = 0;
  for (const s of P.samples) {
    let id = s.nodeId, x = at.get(id); for (let q = id; q; q = up.get(q)) if (/wholepage|glslcount|garbage\.node/.test(at.get(q).callFrame.url)) { if (!/^(frame|run|count|)$/.test(at.get(q).callFrame.functionName) || q === id) { x = null; } break; } if (!x || x.callFrame.functionName === 'keys' || /^(setValueT|bindTexture)/.test(x.callFrame.functionName)) { page += s.size; continue; }
    let q = id; while (q && !/\/src\/|\/lib\/|three/.test(at.get(q).callFrame.url)) q = up.get(q); if (!q) { page += s.size; continue; }      // (made by the engine's own functions: whose call)
    const c = at.get(q).callFrame, own = x === at.get(q) ? '' : ' < ' + (x.callFrame.functionName || '?'), k = `${c.functionName || '(nameless)'} ${c.url.split('/').pop().split('?')[0]}:${c.lineNumber + 1}${own}`;
    if (boxed(s.size) || V8S.test(x.callFrame.functionName)) { numbers += s.size; if (NUM) by[k] = (by[k] ?? 0) + s.size; } else { things += s.size; if (!NUM) by[k] = (by[k] ?? 0) + s.size; } let z = up.get(q), w = z && at.get(z).callFrame; if (w) th[k] = `${w.functionName} ${w.url.split('/').pop().split('?')[0]}`;
  }
  console.log(`== ${name}: ${(things / n).toFixed(0)} bytes of things a frame, ${(numbers / n).toFixed(0)} of V8's boxed numbers (the stand-in page ${(page / n).toFixed(0)}) · ${n} frames · ${doc.body.className}`);
  for (const [k, v] of Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, TOP)) console.log(`${(v / n).toFixed(1).padStart(8)}  ${k}   (from ${th[k]})`);
}
const hold = () => { const c = g().combat; c.player.damage = 0; c.player.dead = false; }, fly = async o => { if (g().started) { g().end(); await run(60); } if (o?.id) g().missions.start(o.id); else g().begin({ mode: 'free', ...o }); await run(30); g().takeoff?.skip?.(); await run(200); };
for (const w of WHAT) {
  if (w === 'title') await count('title');
  else if (w === 'free') { await fly(); g().combat.setEnabled?.(false); g().rig.mode = 'chase'; await count('ordinary flight, nobody about', hold); g().combat.setEnabled?.(true); }
  else if (w === 'fight') { await fly(); g().combat.setEnabled?.(true); g().rig.mode = 'chase'; const c = g().combat; await count('a fight: six about, a missile every three seconds', i => { hold(); if (i % 60 === 0 && c.enemies.filter(e => e.alive && !e.ship).length < 6) c.spawn?.(3, { kind: 'fighter' }); if (i % 180 === 0) { c.player.ammo = 60; c.fireMissile?.(); } if (i % 400 === 0) c.flare?.(); }); }
  else if (w === 'seat') { await fly(); g().rig.mode = 'cockpit'; await count('from the seat', hold); g().rig.mode = 'chase'; }
  else if (w === 'mission') { await fly({ id: 'salt-road' }); await count('Salt Road', hold); }
  else if (w === 'ship') { g().store?.set?.('takeoff', '2'); await fly({ id: 'long-swell' }); await count('Long Swell', hold); }
  else if (w === 'hangar') { if (g().started) { g().end(); await run(60); } $('front-go')?.click?.(); await run(60); g().hangar.open?.() ?? $('hangar-open').click(); await count('the hangar'); g().hangar.close?.(); }
  else if (w === 'table') { if (g().started) { g().end(); await run(60); } $('campaign').click(); await run(60); g().missions.listAt('harrow-watch'); await run(10); $('ml-open')?.click?.(); await count('the briefing table'); }
}
process.exit(0);
