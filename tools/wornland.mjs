// What takes long to work out about a country, worked out once and written into a file for the game (src/areas/worn.js): node tools/wornland.mjs desert [delta ...]      (none named: all there are)
// To be run again when what `AREA.shape.making()` or `AREA.far` does has changed; tools/areastest.node.mjs says when it was forgotten.
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import zlib from 'zlib';
import { AREAS } from '../src/areas/areas.js';
import { Heights, RIM_STEP } from '../src/areas/heights.js';
import { pack } from '../src/areas/worn.js';
import { WORN } from '../src/areas/worn-files.js';
const root = path.resolve(import.meta.dirname, '..'), ids = process.argv.slice(2), all = AREAS.filter(a => a.land && (!ids.length || ids.includes(a.id)));
for (const { id, land } of all) {
  land.shape?.build?.(); const H = new Heights(land); H.rim();
  const b = zlib.deflateRawSync(pack([{ a: H.far, step: RIM_STEP }, ...(land.shape?.lists?.() ?? [])]), { level: 9 }), name = `art/land-${id}-${crypto.createHash('sha256').update(b).digest('hex').slice(0, 8)}.bin`;
  for (const f of fs.readdirSync(path.join(root, 'art'))) if (f.startsWith(`land-${id}-`)) fs.unlinkSync(path.join(root, 'art', f)); fs.writeFileSync(path.join(root, name), b); WORN[id] = name; console.log(name, Math.round(b.length / 1024), 'KB');
}
fs.writeFileSync(path.join(root, 'src/areas/worn-files.js'), `// Written by tools/wornland.mjs: where each country's worn land lies (worn.js)\nexport const WORN = {\n${Object.entries(WORN).map(([k, v]) => `  ${k}: '${v}',`).join('\n')}\n};\n`);
