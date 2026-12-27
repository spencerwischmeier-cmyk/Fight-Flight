// Makes a copy of the game for the web with the comments and indentation taken out of its scripts, and nothing else
// changed: a third less to fetch and to read on a phone (616 KB of scripts as sent become about 410). The game runs
// just as well without this step; it is here for whoever publishes it.
// usage: node tools/publish.mjs <new or empty folder>
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { slim } from './slimthree.mjs';
import { address } from './preload.mjs';
const root = path.resolve(import.meta.dirname, '..'), to = path.resolve(process.argv[2] ?? '');
if (!process.argv[2] || (fs.existsSync(to) && fs.readdirSync(to).length)) { console.log('usage: node tools/publish.mjs <new or empty folder>'); process.exit(1); }
let was = 0, now = 0, n = 0;
for (const what of ['index.html', 'manifest.json', 'sw.js', 'icons', 'audio', 'art', 'lib', 'src']) fs.cpSync(path.join(root, what), path.join(to, what), { recursive: true });
for (const f of [...fs.readdirSync(path.join(to, 'src'), { recursive: true }).map(f => 'src/' + f), 'sw.js']) {
  if (!f.endsWith('.js')) continue;
  const file = path.join(to, f), a = fs.readFileSync(file, 'utf8'), b = slim(a);
  fs.writeFileSync(file, b); execFileSync(process.execPath, ['--check', file]);
  was += zlib.gzipSync(a).length; now += zlib.gzipSync(b).length; n++;
}
address(to);                                   // (their addresses say what is in them: tools/preload.mjs)
console.log(`${n} scripts, ${Math.round(was / 1024)} to ${Math.round(now / 1024)} KB as sent, in ${to}`);
