// Every aircraft's factory coat flat on one sheet (from above, from below, the fin), colours only, no wear: some seconds, no browser.
//   node tools/coatsheet.mjs shots/coats.png [ids, comma apart] [columns] [pixels a metre]      (an id may be "bx27:saltpan": that aircraft in a paint from the shop, its pattern and its weather)
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { installPage } from './paintsvg.mjs';
installPage();
const { buildAircraft, AIRCRAFT_IDS } = await import('../src/aircraft/index.js'), { COATS, coatLayers } = await import('../src/paint-coats.js'), { glassPlan } = await import('../src/jet-mount.js'), { outlinesOnSheet } = await import('../src/aircraft/sheet.js');
const { drawPattern } = await import('../src/paint-patterns.js'), { paintFor } = await import('../src/paint-own.js');
const [, , out = 'shots/coats.png', which = '', cols = '5', px = '15'] = process.argv, ids = which ? which.split(',') : ['sf26', ...Object.keys(COATS)], K = +px, CW = 27 * K, CH = 21 * K, C = document.createElement('canvas'), N = +cols;
C.width = CW * N; C.height = CH * Math.ceil(ids.length / N); const g = C.getContext('2d'); g.fillStyle = '#6f8499'; g.fillRect(0, 0, C.width, C.height);
const path = (pts, first) => { if (first) g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); }, flip = l => l.map(p => [-p[0], p[1]]), wind = l => (l.reduce((a, p, i) => { const q = l[(i + 1) % l.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? l : [...l].reverse());
ids.forEach((name, n) => {
  const [id, paint = 'grey'] = name.split(':');
  const m = buildAircraft(id), P = outlinesOnSheet({ ...m.paint, glass: glassPlan(m) }), s = paintFor(paint, id), ox = (n % N) * CW, oy = Math.floor(n / N) * CH, body = [];
  if (P.NOSE_Z === undefined) return;
  for (let i = 0; i <= 50; i++) { const z = P.NOSE_Z + (P.TAIL_Z - P.NOSE_Z) * i / 50; body.push([P.fus(z).w, z]); }
  const lay = where => { g.fillStyle = where === 'bottom' ? s.under ?? s.base ?? '#888d92' : s.base ?? '#888d92'; g.fillRect(-9, -12, 24, 26); if (s.pattern) drawPattern(g, where, s, P); if (s.layers) for (const _ of coatLayers(g, where, s, P)); };
  for (const [where, x] of [['top', 7], ['bottom', 18]]) { g.save(); g.setTransform(K * 0.8, 0, 0, K * 0.8, ox + x * K, oy + 11 * K); path(wind([...body, ...flip(body).reverse()]), true); for (const f of [P.wingFull ?? P.WING, P.STAB]) if (f) { path(wind(f)); path(wind(flip(f))); } g.clip(); lay(where); g.restore(); }
  if (P.TAIL) { g.save(); g.setTransform(K * 0.8, 0, 0, -K * 0.8, ox + 17 * K, oy + 20.4 * K); path(P.tailFull ?? P.TAIL, true); g.clip(); lay('fin'); g.restore(); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.font = '14px Arial'; g.fillStyle = '#fff'; g.fillText(name, ox + 24, oy + 14);
});
spawnSync('convert', ['-size', `${C.width}x${C.height}`, '-depth', '8', 'rgba:-', '-alpha', 'off', out], { input: Buffer.from(C.raw()) }); console.log(out);
