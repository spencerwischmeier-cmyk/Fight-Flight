// A place in a joined file, as the player reads it out from under "Show frame rate" ("MY7Q 3:188213"), back to the source it was made from.
//   node tools/where.mjs MY7Q 3:188213 [another place ...]          on the version he was playing (git checkout it, or GAME's own tree): the files are joined afresh here, so the sources must be the same
import fs from 'node:fs';
import path from 'node:path';
import { SourceMap } from 'node:module';
import { join } from './join.mjs';
const root = path.resolve(import.meta.dirname, '..'), args = process.argv.slice(2);
if (args.length < 2) { console.log('usage: node tools/where.mjs <file or its four letters> <line:column> ...'); process.exit(1); }
const { text, maps } = await join({ maps: true });
for (let i = 0; i + 1 < args.length; i += 2) {
  const [l, c] = args[i + 1].split(':').map(Number), name = [...text.keys()].find(n => n === args[i] || n.startsWith('chunk-' + args[i]) || n.startsWith(args[i] + '-'));
  if (!name) { console.log(args[i], 'is no file of this version:', [...text.keys()].join(' ')); continue; }
  const live = path.join(root, 'game', name); if (!fs.existsSync(live)) console.log(`(${name} is not in game/ as it stands: other sources than those the player had?)`);
  const e = new SourceMap(JSON.parse(maps.get(name))).findEntry(l - 1, (c || 1) - 1), f = e.originalSource?.replace(/^.*?(src|lib)\//, '$1/'), line = f && fs.existsSync(path.join(root, f)) ? fs.readFileSync(path.join(root, f), 'utf8').split('\n')[e.originalLine] ?? '' : '';
  console.log(f ? `${args[i]} ${args[i + 1]}: ${f}:${e.originalLine + 1}:${e.originalColumn + 1}${e.name ? ' ' + e.name : ''}\n    ${line.slice(Math.max(0, e.originalColumn - 60), e.originalColumn + 100).trim()}` : `${args[i]} ${args[i + 1]}: nothing there`);
}
