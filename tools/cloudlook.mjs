// Before and after for the cloud pass, in one page: staged flight frames under several skies, and how long the pass
// takes with the shaders in src/shaders.js and with another copy of them (say `git show main:src/shaders.js > shots/old-shaders.js`).
// usage: flock /tmp/chrome.lock node tools/cloudlook.mjs '<json array of still options with "out" and "sky">' [shots/old-shaders.js]
// Pictures are drawn by the test hook in main.js; the sheet is up to you (tools/sheet.py).
import { spawnSync } from 'node:child_process';
const shots = JSON.parse(process.argv[2] ?? '[]').map(s => ({ ...s, eval: s.eval ?? (s.sky ? `__flight.game.scenery.setSky(${JSON.stringify(s.sky)})` : '1') }));
const old = process.argv[3];
const time = `(async () => {
  const w = __flight.world, r = __flight.renderer, gl = r.getContext(), px = new Float32Array(4), m = w.cloudPass.material, mine = m.fragmentShader, out = {};
  const other = ${old ? `mine.slice(0, mine.search(/\\s*precision/)) + (await import(${JSON.stringify('/' + old)})).CLOUDS_FRAG` : 'null'};
  const run = (sky, frag) => {
    __flight.game.scenery.setSky(sky); m.fragmentShader = frag; m.needsUpdate = true;
    const once = i => { w.cloudPass.u.uFrame.value = i; w.cloudPass.render(r, w.cloudRT); r.setRenderTarget(null); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); gl.finish(); };
    once(0); const t = performance.now(); for (let i = 1; i <= 6; i++) once(i); return Math.round((performance.now() - t) / 6);
  };
  for (const s of ['dusk', 'noon', 'overcast']) out[s] = { now: run(s, mine), ...(other ? { other: run(s, other), again: run(s, mine) } : {}) };
  m.fragmentShader = mine; m.needsUpdate = true; return out;
})()`;
const r = spawnSync('node', [new URL('./shot.mjs', import.meta.url).pathname, 'x=1', JSON.stringify(shots), time], { encoding: 'utf8' });
process.stdout.write(r.stdout.split('\n').filter(l => !/Banner/.test(l)).map(l => l.replace(/"nose".*$/, '')).join('\n')); process.stderr.write(r.stderr);
