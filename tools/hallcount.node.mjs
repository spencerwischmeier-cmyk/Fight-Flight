// What is drawn in a frame of the hall (the hangar, or the page where an aircraft is chosen) and of the briefing's table, thing by thing: draws and triangles, the mirror's picture and the shadow's apart. The mean of 120 frames.
// The real page in plain Node. usage: [GAME=<another copy>] [JET=vg31] node tools/hallcount.node.mjs [list]
import { openPage, startGame, frame, root } from './wholepage.mjs';
const LIST = process.argv.includes('list'), { MISSIONS } = await import(root + '/src/mission-data.js');
const { doc } = openPage('http://localhost/index.html?nosw=1&menus=1', { 'sft-missions': JSON.stringify(Object.fromEntries(MISSIONS.map(m => [m.id, { cleared: true, rank: 'C', score: 1 }]))), ...(process.env.JET ? { 'sft-pilot': JSON.stringify({ v: 4, owned: { jets: ['sf26', process.env.JET], paints: ['grey'] }, selected: { jet: process.env.JET, paint: 'grey' } }) } : {}) });
console.warn = console.error = () => {}; const $ = id => doc.getElementById(id), g = () => globalThis.__game;
await startGame(); for (let i = 0; i < 3000 && !doc.body.classList.contains('ready'); i++) await frame(); for (let i = 0; i < 900; i++) await frame();
const R = g().renderer, real = R.renderBufferDirect.bind(R); let sums = new Map(), into = '', inside = null; const shadow = R.shadowMap.render.bind(R.shadowMap); R.shadowMap.render = (...a) => { inside = 'shadow'; try { return shadow(...a); } finally { inside = null; } };
R.renderBufferDirect = (cam, scene, geo, mat, obj, group) => {
  const t = R.getRenderTarget(), pass = inside ?? (t?.texture?.name === 'twin' ? 'mirror' : 'picture'), before = R.info.render.triangles, auto = R.info.autoReset; const r = real(cam, scene, geo, mat, obj, group), n = R.info.render.triangles - before;
  const k = `${pass}\t${(obj.name || obj.parent?.name || obj.type)}/${mat.name || mat.type}`, s = sums.get(k) ?? sums.set(k, [0, 0]).get(k); s[0]++; s[1] += n; return r;
};
const see = async (name, n = 120) => { sums = new Map(); for (let i = 0; i < n; i++) await frame(); const by = {}; for (const [k, [d, t]] of sums) { const p = k.split('\t')[0], o = by[p] ??= [0, 0]; o[0] += d / n; o[1] += t / n; } const all = Object.values(by).reduce((a, b) => [a[0] + b[0], a[1] + b[1]], [0, 0]);
  console.log(`${name.padEnd(34)} ${all[0].toFixed(0)} draws, ${Math.round(all[1]).toLocaleString('en')} triangles a frame: ${Object.entries(by).map(([k, [d, t]]) => `${k} ${d.toFixed(1)}, ${Math.round(t).toLocaleString('en')}`).join(' · ')}`);
  if (LIST) for (const [k, [d, t]] of [...sums].sort((a, b) => b[1][1] - a[1][1]).slice(0, +(process.env.TOP ?? 26))) console.log(`     ${String(Math.round(t / n)).padStart(7)} ${(d / n).toFixed(1).padStart(5)}  ${k.replace('\t', '  ')}`); };
$('front-go')?.click(); for (let i = 0; i < 60; i++) await frame();
g().hangar.open(); for (let i = 0; i < 400; i++) await frame(); await see('the hangar, nobody touches it');
g().rig.orbit += 0.3; for (let i = 0; i < 30; i++) await frame(); { sums = new Map(); const n = 60; const w = frame; for (let i = 0; i < n; i++) { g().rig.orbit += 0.02; await w(); } let d = 0, t = 0; for (const [k, v] of sums) if (k.startsWith('mirror')) { d += v[0]; t += v[1]; } console.log(`   turned by hand: the mirror ${Math.round(t / n).toLocaleString('en')} triangles a frame`); }
g().hangar.close(); for (let i = 0; i < 60; i++) await frame();
$('campaign').click(); for (let i = 0; i < 30; i++) await frame(); g().missions.listAt('last-light'); for (let i = 0; i < 5; i++) await frame(); const row = doc.querySelector('button[data-mission="last-light"]'); for (let k = 0; k < 3 && !g().missions.briefed; k++) { row?.click(); for (let i = 0; i < 3; i++) await frame(); } for (let i = 0; i < 200; i++) await frame(); if (g().table?.on) await see('the table, as it is told'); g().table?.finish(); for (let i = 0; i < 60; i++) await frame(); if (g().table?.on) await see('the table, told');
$('br-next').click(); for (let i = 0; i < 200; i++) await frame(); await see('choosing an aircraft');
process.exit(0);
