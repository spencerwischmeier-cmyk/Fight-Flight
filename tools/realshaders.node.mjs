// The shaders as the game really hands them to the chip (three.js's own text in them, with the scene's lamps and surroundings), written out: one file each, named by the material and the thing that wears it.
// Then `node tools/pixelcost.mjs file=shots/real/x.frag` counts them. No browser, some fifteen seconds.
//   [GAME=<another copy>] node --expose-gc tools/realshaders.node.mjs [folder, shots/real]
import fs from 'node:fs';
import { openPage, startGame, frame, asked, root } from './wholepage.mjs';
const out = process.argv[2] ?? 'shots/real'; fs.mkdirSync(out, { recursive: true });
openPage('http://localhost/index.html?nosw=1&menus=1', {}); console.error = console.warn = () => {}; process.on('unhandledRejection', () => {});
await startGame(); for (let i = 0; i < 3000 && !globalThis.__game?.renderer; i++) await frame(); const g = globalThis.__game, seen = new Map(), r = g.renderer, real = r.renderBufferDirect;
r.renderBufferDirect = function (cam, sc, geo, mat, o, group) {
  real.call(this, cam, sc, geo, mat, o, group); const p = r.properties.get(mat).currentProgram; if (!p || seen.has(p.id)) return;
  const name = `${(mat.name || mat.type).replace(/Material$/, '')} ${o.name || o.parent?.name || o.type}`.replace(/\W+/g, '-'); seen.set(p.id, name);
  for (const [k, s] of [['frag', p.fragmentShader], ['vert', p.vertexShader]]) fs.writeFileSync(`${out}/${name}-${p.id}.${k}`, asked.src.get(s) ?? '');
};
for (let i = 0; i < 60; i++) await frame(); g.begin({ mode: 'free' }); for (let i = 0; i < 240; i++) await frame(); g.rig.mode = 'cockpit'; for (let i = 0; i < 60; i++) await frame();
console.log(`${seen.size} shaders in ${out}`); process.exit(0);
