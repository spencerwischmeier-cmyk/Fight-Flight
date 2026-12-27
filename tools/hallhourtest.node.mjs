// The hangar's hall follows the hour outside: the colours in its gate, its lamps' night and what its paint mirrors change with the sky while it is open (round 25: one comment too many in `day()` had
// swallowed the end of its line, and the hall stayed at the hour it was first seen in). The real page in plain Node.   node tools/hallhourtest.node.mjs
import { openPage, frame, root } from './wholepage.mjs';
const { doc } = openPage('http://localhost/index.html?nosw=1&menus=1', { 'sft-flown': '1', 'sft-school': 'done' });
let bad = 0; const check = (t, ok, more = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', t, more); };
const run = async (n, done) => { for (let i = 0; i < n; i++) { await frame(); if (done?.()) return true; } return false; };
await import(root + '/src/main.js'); await run(3000, () => doc.body.classList.contains('ready')); await run(200);
const G = globalThis.__game, W = G.hangar.works; W.fetchHall(); await run(600, () => W.room?.ok);
G.hangar.close({ snap: true }); G.menus.pick({ name: 'x', say: 'y', launch: 'Launch', go() {}, back() {} }); await run(200, () => W.room?.up);
check('the hall is up', !!W.room?.up);
const at = async sky => { G.scenery.setSky(sky); await run(60); const u = W.room.U, c = u.uSunLow.value; return { warm: c.x / c.z, night: u.uNight.value, low: u.uLowSun.value, hour: W.room.hour }; };
const noon = await at('noon'), dusk = await at('dusk'), night = await at('night'), again = await at('noon');
check('noon in the gate is cool, dusk warm', noon.warm < 1 && dusk.warm > 1.5, `${noon.warm.toFixed(2)} and ${dusk.warm.toFixed(2)}`);
check('a low sun at dusk, none at noon', dusk.low > 0.7 && noon.low < 0.3, `${dusk.low.toFixed(2)} and ${noon.low.toFixed(2)}`);
check('night by night only', night.night > 0.5 && noon.night < 0.01 && dusk.night < 0.01, [night.night, noon.night, dusk.night].map(v => v.toFixed(2)).join(' '));
check('and back again', Math.abs(again.hour - noon.hour) < 1e-6);
console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
