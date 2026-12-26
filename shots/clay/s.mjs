// (the first jet, to compare)
import { buildAircraft } from '../../src/aircraft/index.js';
import * as THREE from 'three';
export function build(id = 'sf26') { const m = buildAircraft(id), k = { canopy: 'glass', nozzles: 'nozzle', bores: 'dark', skin: 'skin', frame: 'frame', dark: 'dark' }, out = Object.entries(m.parts).filter(([n]) => k[n]).map(([n, geo]) => ({ kind: k[n], geo }));
  for (const v of m.movers) if (/flap|aileron|rudder|elev|stab|tail|slat/i.test(v.name)) { const g = v.geo.clone(); g.translate(v.origin.x, v.origin.y, v.origin.z); out.push({ kind: 'skin', geo: g }); } return out; }
