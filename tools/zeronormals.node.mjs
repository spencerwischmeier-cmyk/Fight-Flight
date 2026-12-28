// Corners whose normal is nothing (0, 0, 0). The unit vector of nothing is no number, and a point that is no number is a black square on the screen, four points a side once the last pass has smoothed it (round 32: one
// stood beside a parked aircraft). The real game in plain Node; every shape in the scene, at the title, over the airfield and at the ship; what is told is the triangles that have some size.   node tools/zeronormals.node.mjs
process.env.SCREEN ??= '844x390';
const { openPage, startGame, frame } = await import('./wholepage.mjs'); const { doc } = openPage('http://localhost/index.html?nosw=1&gov=0'); console.warn = () => {};
const { Spent } = await import(process.env.GAME ? `${process.env.GAME}/src/spent.js` : '../src/spent.js'); Spent.prototype.shape = () => {};      // (nothing let go of: the lists are read here)
await startGame(); const g = () => globalThis.__game, run = async (n, done) => { for (let i = 0; i < n; i++) { await frame(); if (done?.()) return; } }, met = new Set(); let corners = 0, bad = 0;
const look = where => g().jet.scene.traverse(o => {
  const G = o.geometry, N = G?.attributes.normal, P = G?.attributes.position; if (!N?.array || !P?.array || met.has(G)) return; met.add(G); const I = G.index?.array, n = I ? I.length : P.count, at = [0, 0, 0]; let k = 0, area = 0, first = ''; corners += P.count;
  const zero = i => Math.abs(N.getX(i)) + Math.abs(N.getY(i)) + Math.abs(N.getZ(i)) < 1e-6, bare = new Uint8Array(P.count); let any = 0; for (let i = 0; i < P.count; i++) if (zero(i)) { bare[i] = 1; any++; } if (!any) return;
  for (let t = 0; t + 2 < n; t += 3) { for (let j = 0; j < 3; j++) at[j] = I ? I[t + j] : t + j; if (!(bare[at[0]] && bare[at[1]] && bare[at[2]])) continue; const [a, b, c] = at, ux = P.getX(b) - P.getX(a), uy = P.getY(b) - P.getY(a), uz = P.getZ(b) - P.getZ(a), vx = P.getX(c) - P.getX(a), vy = P.getY(c) - P.getY(a), vz = P.getZ(c) - P.getZ(a), s = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2; if (s > 1e-7) { k++; area += s; first ||= `${P.getX(a).toFixed(2)}, ${P.getY(a).toFixed(2)}, ${P.getZ(a).toFixed(2)}`; } }
  const up = []; for (let p = o; p && up.length < 3; p = p.parent) if (p.name) up.push(p.name); if (!k) return; bad++; console.log(`${where}: ${up.join(' < ') || o.type} (${[].concat(o.material).map(m => m.name || m.type).join()}): ${any} of ${P.count} corners with no normal, ${k} triangles wholly without, ${area.toExponential(1)} square metres${first ? ', the first at ' + first : ''}`);
});
await run(3000, () => doc.body.classList.contains('ready')); await run(3000, () => g().warm); await run(700); look('title'); g().begin({ mode: 'free' }); await run(300); look('flight');
for (let i = 0; i < 400; i++) { const B = g().scenery.base; g().flight.pos.set(B.x, B.height + 80, B.z); await frame(); } look('airfield');
for (let i = 0; i < 300; i++) { const C = g().carrier; if (C?.pos) g().flight.pos.set(C.pos.x + 60, 60, C.pos.z + 60); await frame(); } look('ship');
console.log(`${met.size} shapes, ${corners} corners; ${bad} shapes with such triangles`); process.exit(0);
