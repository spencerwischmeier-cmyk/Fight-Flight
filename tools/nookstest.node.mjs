// The shade where parts of an aircraft meet (src/nooks.js), in plain numbers: a flat plate is open, a corner is half shut, and every real aircraft is
// worked out in time, dark at its fins' roots and open on its back. node tools/nookstest.node.mjs [ids]
import * as THREE from 'three';
import { Nooks } from '../src/nooks.js';
let bad = 0; const ok = (c, text) => { if (!c) { bad++; console.log('FAIL', text); } else if (process.argv.includes('-v')) console.log('ok  ', text); };
const V = (x, y, z) => new THREE.Vector3(x, y, z), boxed = (w, h, d, at, turn) => { const g = new THREE.BoxGeometry(w, h, d); if (turn) g.rotateZ(turn); g.translate(...at); return g; };
const made = parts => { const n = new Nooks(); n.fit({ parts }); n.work(Infinity); return n; };
{
  const n = made({ skin: boxed(8, 0.3, 8, [0, 0, 0]) }), seen = []; for (let i = -10; i <= 10; i++) seen.push(n.ask(V(i * 0.17, 0.15, 0.3), V(0, 1, 0)));
  ok(Math.min(...seen) > 0.93, `a flat plate is open to the sky (${Math.min(...seen).toFixed(2)})`);
  const t = made({ skin: boxed(8, 0.3, 8, [0, 0, 0], 0.2) }), u = V(-Math.sin(0.2), Math.cos(0.2), 0), many = []; for (let i = -14; i <= 14; i++) many.push(t.ask(V(Math.cos(0.2) * i * 0.13 + u.x * 0.15, Math.sin(0.2) * i * 0.13 + u.y * 0.15, 0.2), u));
  ok(Math.min(...many) > 0.88 && Math.max(...many) - Math.min(...many) < 0.10, `...and so is one that lies aslant of the dots, without stripes (${Math.min(...many).toFixed(2)} to ${Math.max(...many).toFixed(2)})`);
  const c = made({ skin: boxed(8, 0.3, 8, [0, 0, 0]), fin: boxed(0.2, 3, 8, [0, 1.6, 0]) }), at = d => c.ask(V(0.1 + d, 0.15, 0), V(0, 1, 0));
  ok(at(0.1) < 0.62 && at(0.1) > 0.25, `the foot of a wall is about half shut (${at(0.1).toFixed(2)})`); ok(at(0.4) > at(0.1) && at(1.0) > at(0.4) && at(2.6) > 0.9, `...and opens with every step away from it (${[0.1, 0.4, 1, 1.6, 2.6].map(d => at(d).toFixed(2)).join(' ')})`);
}
const { buildAircraft, wantShape, AIRFRAMES } = await import('../src/aircraft/index.js').then(async m => ({ ...m, AIRFRAMES: m.AIRFRAMES ?? (await import('../src/airframes.js').catch(() => ({}))).AIRFRAMES }));
const ids = process.argv.slice(2).filter(a => !a.startsWith('-')); if (!ids.length) ids.push(...'sf26 dl9 st44 cj3 tb12 aj8 vg31 fs17 bw52 vt70 lb09 nf12 cd33 gw34 bx27 pa60 sj50 sv21 qm88 hd90'.split(' '));
for (const id of ids) {
  await wantShape?.(id); const model = buildAircraft(id), n = new Nooks(), t0 = performance.now(); n.fit(model); let most = 0, cuts = 0;
  for (;;) { const t = performance.now(), more = n.work(4); most = Math.max(most, performance.now() - t); cuts++; if (!more) break; }
  const all = performance.now() - t0, b = n.at; ok(b, `${id} is worked out`); if (!b) continue;
  // over the whole skin: how much of the light is taken on average, and how dark the darkest twentieth is
  const p = model.parts.skin.attributes.position, m = model.parts.skin.attributes.normal, seen = []; for (let i = 0; i < p.count; i += 7) seen.push(n.ask(V(p.getX(i), p.getY(i), p.getZ(i)), V(m.getX(i), m.getY(i), m.getZ(i)))); seen.sort((a, c) => a - c);
  const q = f => seen[Math.floor(f * (seen.length - 1))];
  ok(q(0.5) > 0.72 && q(0.05) < 0.6, `${id}: most of it is open (${q(0.5).toFixed(2)}), its corners are not (${q(0.05).toFixed(2)})`);
  console.log(id, `${b.n.join(' x ')}, ${(b.data.length / 1048576).toFixed(2)} MB, dots ${(b.s * 100).toFixed(0)} cm apart, ${all.toFixed(0)} ms in ${cuts} slices (the longest ${most.toFixed(1)}); open: ${[0.02, 0.1, 0.25, 0.5, 0.75].map(f => q(f).toFixed(2)).join(' ')}`);
}
console.log(bad ? `${bad} FAILED` : 'nooks: all well'); process.exit(bad ? 1 : 0);
