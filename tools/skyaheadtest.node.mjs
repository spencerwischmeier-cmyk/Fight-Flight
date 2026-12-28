// A mission's sky laid out behind its briefing (src/scenery.js, layAhead) is the same sky as one put up at once: the real game in Node (tools/wholepage.mjs), every number of shade on the land, the
// towns and the airfield compared, both ways round; and back at the menu, or off into a free flight, the land wears the menu's sky again.
import crypto from 'node:crypto';
import { openPage, startGame, frame } from './wholepage.mjs';
const { MISSIONS } = await import('../src/mission-data.js'); const errors = []; console.warn = () => {}; console.error = (...a) => errors.push(a.map(x => x?.stack ?? String(x)).join(' ').slice(0, 300));
let bad = 0; const check = (t, ok, more = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', t, more); };
const { doc } = openPage('http://localhost/index.html?nosw=1&menus=1', { 'sft-missions': JSON.stringify(Object.fromEntries(MISSIONS.map(m => [m.id, { cleared: true, rank: 'C', score: 1 }]))) });
await startGame(); const g = () => globalThis.__game, run = async (n, done) => { for (let i = 0; i < n; i++) { await frame(); if (done?.()) return i; } return n; };
await run(3000, () => doc.body.classList.contains('ready')); await run(3000, () => g().warm); await run(1500, () => g().skiesAsked && !g().ahead?.jobs?.length); doc.getElementById('front-go').click(); await run(900);
g().scenery.hours.step = () => {};          // (time stands still: the shade of a later hour is another)
const sum = a => crypto.createHash('md5').update(new Uint8Array(a.buffer, a.byteOffset, a.byteLength)).digest('hex').slice(0, 8);
// every number of shade there is: the lists the shapes carry, and the maps of shadow on the ground of towns and airfield
const shade = () => { const out = {}; let top = g().jet.scene; while (top.parent) top = top.parent; const n = {}; top.traverse(o => { const a = o.geometry?.attributes?.aShade, k0 = o.name || o.type, k = `${k0} ${n[k0] = (n[k0] ?? 0) + 1}`; if (a?.array) out[k] = `${a.array.length} ${sum(a.array)}`; for (const [u, v] of Object.entries(o.material?.uniforms ?? {})) if (/^u(TownMap|Yard)/.test(u) && v?.value?.image?.data) out[`${k} ${u}`] = `${v.value.image.data.length} ${sum(v.value.image.data)}`; }); return out; };
const differ = (a, b) => Object.keys(a).filter(k => b[k] && a[k].split(' ')[0] === b[k].split(' ')[0] && a[k] !== b[k]), same = (a, b) => Object.keys(a).filter(k => a[k] === b[k]).length;
const open = async id => { doc.getElementById('campaign').click(); await run(5); g().missions.listAt(id); await run(5); const row = doc.querySelector(`button[data-mission="${id}"]`); row.click(); await run(4); if (!g().missions.briefed) { row.click(); await run(4); } }, S = () => g().scenery.sky;
// (some seconds over the airfield: its own shadows are only worked out for somebody who is near, as the parts of the great islands are)
const near = async () => { const b = g().scenery.base; for (let i = 0; i < 6; i++) { g().flight.pos.set(b.x, 2500, b.z); await run(70); } };
const home = shade(), was = S();
// at once
g().missions.start('cold-morning'); const press = shade(); await near(); const direct = shade(), sky = S(); g().end(); await run(600); const back = shade(); check('a sky put up at once changes the shade', differ(home, direct).length > 8 && sky !== was, `${differ(home, direct).length} lists of ${Object.keys(home).length}; ${was} to ${sky}`); check('...and home again it is as before', !differ(home, back).length, differ(home, back).slice(0, 6).join('; '));
// behind its briefing
await open('cold-morning'); check('the briefing is open, the sky still the menu\'s', !!g().missions.briefed && S() === was); await run(900); const laid = shade(); check('behind it the land wears the mission\'s sky', S() === was && same(laid, direct) >= differ(home, direct).length * 0.8, `${differ(laid, home).length} changed, unlike at once: ${differ(laid, direct).slice(0, 8).join('; ') || 'none'}`);
g().missions.start('cold-morning'); const t = shade(), rest = differ(t, direct).filter(k => press[k] === direct[k]); check('all that used to be there with the press is there with it (the parts of islands near by follow, as they did)', S() === sky && !rest.length, rest.slice(0, 8).join('; ')); await near(); const flown = shade(); check('...and the same as put up at once', !differ(flown, direct).length, differ(flown, direct).slice(0, 8).join('; '));
g().end(); await run(600); check('home again', !differ(home, shade()).length, differ(home, shade()).slice(0, 6).join('; '));
// read, and left again; read, and off into a free flight from half way
await open('cold-morning'); await run(900); doc.getElementById('br-back').click(); await run(10); doc.getElementById('mission-close').click(); await run(900); check('a briefing left again: the menu\'s own shade', !differ(home, shade()).length, differ(home, shade()).slice(0, 6).join('; '));
await open('cold-morning'); await run(25); doc.getElementById('br-back').click(); doc.getElementById('mission-close').click(); g().begin({ mode: 'free' }); await run(60); check('off into a free flight in the middle of it: likewise', S() === was && !differ(home, shade()).length, differ(home, shade()).slice(0, 6).join('; '));
check('nothing thrown', !errors.length, errors.slice(0, 2).join(' | ')); console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
