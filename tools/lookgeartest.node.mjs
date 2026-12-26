// The undercarriage's paint (src/gear-look.js): every piece of every aircraft's legs, wheels and wells says what it is, with numbers the shader can read, and nothing else on the aircraft does.
import { IDS as THESE } from './ids.mjs';
import { buildAircraft } from '../src/aircraft/index.js';
import { PIECE, GEAR, GEAR_PARS } from '../src/gear-look.js';
import { gearPlan } from '../src/jet-mount.js';
let ok = 0, bad = 0; const check = (name, good, more = '') => { if (good) ok++; else { bad++; console.log('FAIL', name, more); } };
const known = new Set(Object.values(PIECE)), ids = THESE;
for (const id of ids) {
  const m = buildAircraft(id), seen = {}; let wrong = 0, mixed = 0;
  for (const v of m.movers) {
    if (v.material !== 'gear' && v.material !== 'tyre') continue;
    const uv = v.geo.attributes.uv, I = v.geo.index, kind = i => Math.floor(uv.getX(i) + 0.01);
    for (let i = 0; i < uv.count; i++) { const k = kind(i), y0 = uv.getY(i), y = (k === 0 || k === 6 || k === 7) && y0 >= 2 ? y0 - 2 : y0; if (!known.has(k) || uv.getX(i) - k > 0.99 || !(y >= 0 && y <= (k === 6 ? 1.2001 : 1))) wrong++;          // (a well's walls: metres up; two more: green primer, src/aircraft/well-look.js)
      (seen[v.material] ??= new Set()).add(k); }
    for (let i = 0; i < I.count; i += 3) if (kind(I.getX(i)) !== kind(I.getX(i + 1)) || kind(I.getX(i)) !== kind(I.getX(i + 2))) mixed++;
  }
  check(`${id}: every corner names its piece`, wrong === 0, wrong); check(`${id}: no triangle belongs to two pieces`, mixed === 0, mixed);
  check(`${id}: the tyres are tyres and nothing else`, [...seen.tyre].join() === String(PIECE.tyre));
  for (const k of ['frame', 'tube', 'chrome', 'arm', 'hub', 'wall']) check(`${id}: has ${k}`, seen.gear.has(PIECE[k]));
  check(`${id}: its legs are drawn together`, m.movers.filter(v => v.material === 'gear' || v.material === 'tyre').length <= 36);      // (MOST in jet-join.js, and two on their own)
  const on = gearPlan(m); check(`${id}: the belly knows where the wheels are`, on.length >= 3 && on.every(p => p.every(Number.isFinite)));
}
check('the shader sets colour, roughness and metal', /diffuseColor\.rgb = mix/.test(GEAR) && /roughnessFactor =/.test(GEAR) && /metalnessFactor =/.test(GEAR) && /varying vec2 vPiece/.test(GEAR_PARS));
console.log(`look gear: ${ok} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
