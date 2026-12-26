// How bright pictures are under each sky, without a browser: for `meter` in src/grade.js. Draws each sky from five places (tools/skyscene.mjs: sea, clouds, land, no aircraft)
// and prints the middle of the logarithms of the raw picture, place by place and all together, beside the number in the grade. About a minute a sky on a busy machine.
//   node tools/skymeter.mjs [noon,dusk,...]
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { GRADES } from '../src/grade.js';
const skies = (process.argv[2] ?? 'dusk,dawn,noon,overcast,night,mist,rainbow,storm').split(','), here = import.meta.dirname, dir = path.join(here, '../shots/meter/');
const PLACES = [[25600, 900, 38400, 20, 0], [25600, 900, 38400, 200, -4], [33500, 700, 33000, 10, -10], [36500, 250, 33500, 310, 0], [30000, 3000, 40000, 25, -10]];
fs.mkdirSync(dir, { recursive: true });
const half = h => { const s = h & 0x8000 ? -1 : 1, e = (h >> 10) & 31, f = h & 1023; return s * (e === 0 ? f / 1024 * 2 ** -14 : 2 ** (e - 15) * (1 + f / 1024)); };
for (const sky of skies) {
  const views = PLACES.map(([x, y, z, hdg, pitch], i) => ({ sky, pos: [x, y, z], hdg, pitch, frames: 4, dump: `${dir}${sky}-${i}` }));
  const r = spawnSync('node', [path.join(here, 'skyscene.mjs'), `${dir}${sky}.png`, JSON.stringify(views), '320', '150', '5'], { encoding: 'utf8' }); if (r.status) { console.log(sky, r.stdout.slice(-400), r.stderr.slice(-400)); continue; }
  const each = PLACES.map((_, i) => {
    const b = fs.readFileSync(`${dir}${sky}-${i}.hdr`), a = new Uint16Array(b.buffer, b.byteOffset, b.length / 2); let s = 0, n = 0;
    for (let p = 0; p < a.length; p += 4) { const l = 0.2126 * half(a[p]) + 0.7152 * half(a[p + 1]) + 0.0722 * half(a[p + 2]); if (l > 1e-4) { s += Math.log(l); n++; } }
    return s / n;
  });
  const E = v => Math.exp(v).toFixed(3); console.log(`${sky.padEnd(9)} ${each.map(E).join(' ')}   all ${E(each.reduce((a, b) => a + b) / each.length)}   in the grade ${GRADES[sky].meter ?? 0}`);
}
