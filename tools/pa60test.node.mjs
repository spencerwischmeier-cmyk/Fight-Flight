// The Nettle's own (round 16): its blades are heard and no jet's burner with them; the ring they are smeared into, and the shade they stop throwing at speed; the
// drums and the tail cone painted as skin; its trunks gone into its back; slow and quick to turn, as its card says.   node tools/pa60test.node.mjs
import { spawnSync } from 'node:child_process';
import { buildAircraft } from '../src/aircraft/index.js';
import { bladeMaterial, blurMaterial, ringUniforms, spinRings } from '../src/aircraft/rings.js';
import { AIRFRAMES, airframeById } from '../src/airframes.js';
import { Flight } from '../src/flight.js';
let good = 0, bad = 0; const ok = (what, c, more = '') => { if (c) good++; else bad++; console.log(c ? 'PASS' : 'FAIL', what, more); };

const M = buildAircraft('pa60'), uv = n => M.parts[n].attributes.uv, span = a => { let lo = 9, hi = -9; for (let i = 0; i < a.count; i++) { lo = Math.min(lo, a.getY(i)); hi = Math.max(hi, a.getY(i)); } return [lo, hi]; };
ok('eight blades are smeared by the lower half of v, six by the upper', JSON.stringify([span(uv('blurA')), span(uv('blurB'))]) === '[[0,0.5],[0.5,1]]');
{ const U = ringUniforms(), own = m => m, mats = { blade: bladeMaterial(own, U), blur: blurMaterial(own, U) }, mesh = { castShadow: true }, draw = () => { mats.blade.onBeforeRender(null, null, null, null, mesh); return mesh.castShadow; };
  spinRings(U, mats, 4, 0); const slow = draw(); spinRings(U, mats, 18, 1); ok('the blades throw their shade while they can be counted, and none at speed', slow && !draw()); }
{ const P = M.parts.skin.attributes.position; let drum = 0, cone = 0, dart = 0; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), r = Math.hypot(x, y - 0.5); if (z > 4.55 && z < 6.3 && r < 0.52) drum++; if (z > 6.35 && z < 7.06 && r < 0.5) cone++; if (z > 2.9 && z < 3.2 && y > 0.55 && Math.abs(x) > 0.72 && Math.abs(x) < 1 && y > 0.85) dart++; }
  ok('drums and tail cone wear the paint sheet, not burnt metal', drum > 200 && cone > 100, `${drum} ${cone}`); ok('no trunk stands out of the shoulder behind the wing', dart === 0, dart); }
{ const half = id => { const f = new Flight({ pitch: 0 }); f.assist = true; f.setAirframe(airframeById(id).fly); f.pos.y = 2500; f._sync(); const base = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0 }; let t = 0, swept = 0, last = f.forward.clone(); for (; t < 20 && swept < Math.PI; t += 1 / 60) { f.update(1 / 60, { ...base, x: Math.max(-1, Math.min(1, (1.31 - f.bank) * 3)), y: t > 0.6 ? 1 : 0 }); swept += Math.acos(Math.min(1, last.dot(f.forward))); last = f.forward.clone(); }
    const g = new Flight({ pitch: 0 }); g.assist = true; g.setAirframe(airframeById(id).fly); g.pos.y = 2500; g._sync(); for (let i = 0; i < 1800; i++) g.update(1 / 60, { ...base, brake: 1 }); return [t, g.speed]; };
  const [t, v] = half('pa60'), [t0, v0] = half('sf26'); ok('turns inside the first jet and flies at two thirds of its slowest', t < t0 && v < 0.7 * v0, `${t.toFixed(1)} s and ${v.toFixed(0)} m/s; first jet ${t0.toFixed(1)} s and ${v0.toFixed(0)}`); }

if (spawnSync('ffmpeg', ['-version']).status === 0) {
  const { fly, cut, DESK } = await import('./mixlab.mjs'), { levels, phone } = await import('./soundchip.mjs'), F = x => x.toFixed(1);
  const hear = async id => { const at = []; const B = await fly({ secs: 7, script: [[3, '', (s, w) => { w.flight.boost = 1; w.flight.spool = 1; }], [6, '', (s, w) => { w.flight.boost = 0; }]], setup: s => { s.setEngine(AIRFRAMES.find(a => a.id === id)); const note = s._note.bind(s); s._note = (k, n) => { at.push(n); note(k, n); }; } }), k = DESK(B.s), en = phone(B.chip.take('engine')); return { at, cruise: Math.max(...levels(cut(en, 1.2, 2.8))) + k, full: Math.max(...levels(cut(en, 4, 5.8))) + k, out: B.s.loopOutside }; };
  const p = await hear('pa60'), j = await hear('sf26');
  ok('its own recording plays', p.out === 'propfanOutLoop', p.out); ok('no burner lights, roars or dies', !p.at.some(n => /burner/i.test(n)) && j.at.some(n => /burner/i.test(n)), JSON.stringify([...new Set(p.at)]));
  ok('heard: within 4 dB of the first jet cruising, and louder with the throttle open', Math.abs(p.cruise - j.cruise) < 4 && p.full > p.cruise + 0.5, `Nettle ${F(p.cruise)} then ${F(p.full)}; first jet ${F(j.cruise)} then ${F(j.full)}`);
}
console.log(`pa60: ${good} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
