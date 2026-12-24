// The other jets' shapes, checked in plain Node: each one builds, has no holes in its numbers, stays inside the
// paint sheet, and is near the first jet's triangle count (a shape with many triangles costs every frame on a phone).
import { buildJetGeometry } from '../src/jet-shape.js';
import { buildAirframeGeometry, airframeShape, SHAPED } from '../src/airframe-shape.js';
import { AIRFRAMES, FIRST_JET } from '../src/airframes.js';

let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const tris = g => [g.skin, g.dark, g.canopy, g.stabR, g.stabL, g.nozzles, g.bores, ...g.discs].reduce((n, p) => n + p.index.count / 3, 0);
const first = tris(buildJetGeometry());
console.log('first jet:', first, 'triangles');
check('every jet but the first has a shape here', AIRFRAMES.filter(a => a.id !== FIRST_JET).every(a => SHAPED.includes(a.id)), SHAPED.join(' '));
check('the first jet has no shape here (it is in jet-shape.js)', buildAirframeGeometry(FIRST_JET) === null && airframeShape(FIRST_JET) === null);
for (const id of SHAPED) {
  const g = buildAirframeGeometry(id), s = airframeShape(id), n = tris(g);
  check(`${id}: near the first jet's triangle count`, n > first * 0.7 && n < first * 1.15, `${n} against ${first}`);
  let bad = 0, minX = 9, maxX = -9, minZ = 99, maxZ = -99, uvBad = 0;
  for (const part of [g.skin, g.dark, g.canopy, g.stabR, g.stabL, g.nozzles, g.bores]) {
    const p = part.attributes.position, nr = part.attributes.normal, uv = part.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      if (![p.getX(i), p.getY(i), p.getZ(i), nr.getX(i), nr.getY(i), nr.getZ(i), uv.getX(i), uv.getY(i)].every(Number.isFinite)) bad++;
      if (part === g.skin) { minX = Math.min(minX, p.getX(i)); maxX = Math.max(maxX, p.getX(i)); minZ = Math.min(minZ, p.getZ(i)); maxZ = Math.max(maxZ, p.getZ(i)); if (uv.getX(i) < -0.001 || uv.getX(i) > 1.001 || uv.getY(i) < -0.001 || uv.getY(i) > 1.001) uvBad++; }
    }
  }
  check(`${id}: every number is a number`, bad === 0, `${bad} bad`);
  check(`${id}: inside the paint sheet`, minX >= -7.2 && maxX <= 7.2 && minZ >= -10.5 && maxZ <= 10.5 && uvBad === 0, `x ${minX.toFixed(2)} to ${maxX.toFixed(2)}, z ${minZ.toFixed(2)} to ${maxZ.toFixed(2)}, ${uvBad} off the sheet`);
  check(`${id}: the same from left to right`, Math.abs(minX + maxX) < 0.01);
  const T = s.paint.TAIL;
  check(`${id}: the fin fits its part of the sheet`, T.every(([z, h]) => z >= 3.4 && z <= 9.2 && h >= 0 && h <= 3.1));
  check(`${id}: a pipe, a flame and a glowing disc for each engine`, g.discs.length === s.flames.length && s.flames.length >= 1 && s.flames.length <= 2);
  check(`${id}: the painter has every outline it asks for`, ['fus', 'WING', 'wingFull', 'STAB', 'stabHinge', 'TAIL', 'tailFull', 'soot', 'mark', 'finMark'].every(k => s.paint[k]) && s.paint.WING.length === 5 && s.paint.STAB.length === 4 && s.paint.TAIL.length === 4 && s.serial.length > 3);
}
console.log(fails ? `${fails} checks FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
