// The aircraft's shadow in the hangar (shadows() in src/main.js): kept while nothing on it stirs, drawn each frame while something does. The real page in plain Node (tools/wholepage.mjs).
//   node tools/hallshadetest.node.mjs
import { openPage, frame, root } from './wholepage.mjs';
const { doc } = openPage('http://localhost/index.html?nosw=1&menus=1', { 'sft-flown': '1', 'sft-school': 'done' });
let bad = 0; const check = (t, ok, more = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', t, more); };
const run = async (n, done) => { for (let i = 0; i < n; i++) { await frame(); if (done?.()) return true; } return false; }, g = () => globalThis.__game;
await import(root + '/src/main.js'); await run(3000, () => doc.body.classList.contains('ready')); await run(200);
g().hangar.open({ snap: true }); await run(200, () => g().jet.studio && !g().hangar.waiting); await run(150);
const map = g().renderer.shadowMap, drawn = async n => { let k = 0; for (let i = 0; i < n; i++) { await frame(); if (map.autoUpdate) k++; } return k; };
check('the hangar is open', g().hangar.isOpen && !!g().jet.studio);
if (process.env.SHOW) for (let i = 0; i < 4; i++) { await frame(); const q = g().jet; console.log(g().shade.sum, JSON.stringify(q.inputs.now), q.sun.position.clone().sub(q.sun.target.position).toArray().join(' ')); }
const still = await drawn(64); check('standing still, its shadow is drawn about every eighth frame', still >= 6 && still <= 14, `${still} of 64`);
const now = g().jet.inputs.now, was = now.flap; let k = 0; for (let i = 0; i < 20; i++) { const u = g().jet.inputs.update; now.flap = i / 20; g().jet.inputs.update = function (...a) { const r = u.apply(this, a); this.now.flap = i / 20; return r; }; await frame(); if (map.autoUpdate) k++; g().jet.inputs.update = u; }
check('while a flap moves, every frame', k >= 19, `${k} of 20`); now.flap = was;
g().hangar.close({ snap: true }); await run(30); g().begin({ mode: 'free' }); await run(60); const fly = await drawn(30); check('in the air as the governor asks', fly >= 30 / (g().shade.every || 1) - 2, `${fly} of 30, every ${g().shade.every}`);
console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
