// The hall behind the Long Veil: does its line close, do both ways of asking agree, is there rock over it, is each end in the open?  node tools/veilcave.node.mjs
import { caveAt, alongCave, halfAt, floorAt, roofAt, LONG, under, cave } from '../src/areas/delta-cave.js';
import { AREA } from '../src/areas/delta.js';
let bad = 0; const ok = (k, t) => { if (!k) { bad++; console.log('FAILED', t); } }; AREA.shape.build?.();
let thin = 1e9, at = 0; for (let s = 60; s < LONG - 60; s += 20) for (const u of [-0.95, -0.5, 0, 0.5, 0.95]) { const w = u * halfAt(s), p = caveAt(s, w), q = alongCave(p.x, p.z); ok(q && Math.abs(q.s - s) < 1 && Math.abs(q.side - w) < 1, `line at ${s}, ${w.toFixed(0)}: ${JSON.stringify(q)}`); const over = AREA.height(p.x, p.z) - roofAt(s, w); if (s > 140 && s < LONG - 140 && over < thin) { thin = over; at = s; } }
console.log(`rock over the vault: ${thin.toFixed(0)} m at its thinnest (at ${at} m)`); ok(thin > 25, 'too thin');
for (let s = -400; s <= 200; s += 50) { const p = caveAt(s); process.stdout.write(`${s}:${AREA.height(p.x, p.z).toFixed(0)} `); } console.log();
for (let s = LONG - 200; s <= LONG + 600; s += 50) { const p = caveAt(s); process.stdout.write(`${s}:${AREA.height(p.x, p.z).toFixed(0)}/${floorAt(s).toFixed(0)} `); } const e = caveAt(LONG); console.log('\nout at', e.x.toFixed(0), e.z.toFixed(0));
const p = caveAt(500); ok(under(p.x, p.z) === null && under(p.x, p.z, 150) !== null && under(p.x, p.z, 290) === null, 'who asks'); cave.inside = true; ok(under(p.x, p.z) !== null, 'inside'); cave.inside = false;
const t0 = performance.now(); let n = 0; for (let i = 0; i < 1e6; i++) if (under(-20000 + (i * 37) % 40000, -20000 + (i * 91) % 40000, 150) != null) n++; console.log(`a million questions: ${(performance.now() - t0).toFixed(0)} ms`);
console.log(bad ? `${bad} FAILED` : 'all well'); process.exitCode = bad ? 1 : 0;
