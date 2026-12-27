// The cockpit seen from outside (src/aircraft/tub-look.js): where each aircraft's tub, seats and second seat are found to be. No browser; the shader itself is compiled by jetglsltest.
import * as THREE from 'three';
import { tubPlace, fitTub, TUB_PARS } from '../src/aircraft/tub-look.js';
import { buildAircraft } from '../src/aircraft/index.js';
import { IDS } from './ids.mjs';
let bad = 0; const ok = (c, what) => { console.log(c ? 'ok   ' : 'FAIL ', what); if (!c) bad++; };
const TANDEM = new Set(['st44', 'nf12']), BESIDE = new Set(['qm88']);
for (const id of IDS) {
  const m = buildAircraft(id), U = tubPlace(); fitTub(U, m); const a = U.at.value, aft = U.more.value.x, P = m.parts.pilot.attributes.position;
  ok(a.w > 0.3 && a.w < 0.7, `${id}: the tub is ${(a.w * 200).toFixed(0)} cm wide`);
  ok(TANDEM.has(id) ? aft > 1.1 && aft < 1.6 : aft === 0, `${id}: ${aft ? `a second seat ${aft.toFixed(2)} m behind` : 'one place in a row'}`); ok(BESIDE.has(id) ? a.x > 0.25 : a.x < 0.01, `${id}: ${a.x > 0.01 ? 'side by side' : 'on the middle line'}`);
  // his shoulders, which are a real shape, stand over the chest that is only looked at: some of that shape lies inside it at each place
  for (const z of aft ? [0, aft] : [0]) { let n = 0; for (let i = 0; i < P.count; i++) { const x = (P.getX(i) - a.x) / 0.205, y = (P.getY(i) - a.y + 0.56) / 0.42, w = (P.getZ(i) - a.z - z) / 0.145; if (x * x + y * y + w * w < 1) n++; } ok(n > 8, `${id}: shoulders on the chest${z ? ' behind' : ''} (${n} corners in it)`); }
}
ok(!/sampler|texture/.test(TUB_PARS), 'it reads no picture'); console.log(bad ? `${bad} FAILED` : 'all pass'); process.exit(bad ? 1 : 0);
