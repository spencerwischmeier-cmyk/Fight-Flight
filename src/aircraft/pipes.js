// Jet pipes of an older or a simpler engine (round 13): no petals, but a smooth cone of rolled steel, made in lengths that lap over
// each other. `plainPipe` takes what the kit's nozzle() gave for the same numbers (built with `inner: false`) and puts the
// cone in place of its petals and their links; the ring, the lip, the burnt rings and all inside stay. About 1,000 triangles fewer.
//   laps   where one length ends and the next begins, as shares of the cone
import * as K from '../airframe-kit.js';

// (the paint of the pipes has petals and the gaps between them on it: a smooth cone takes its soot from one petal only, to and fro)
const sooty = (u, times) => 0.022 + 0.06 * Math.abs(((u * times) % 1) * 2 - 1);

export function plainPipe(nz, { x, y, start, exit, r0, r1, petals = 14, laps = [0.36, 0.7], turned = 0.012, n = 40 }) {
  const L = exit - start, z0 = start + 0.44 * L, z1 = exit - 0.02, a = r0 * 0.982 + 0.004, seg = K.GRADE.plain ? 20 : n;
  const at = f => a + (r1 + 0.004 - a) * (0.35 * f + 0.65 * f * f), ring = (z, r) => Array.from({ length: seg + 1 }, (_, i) => { const c = 2 * Math.PI * i / seg; return [x + Math.cos(c) * r, y + Math.sin(c) * r, z]; });
  const cuts = [0, ...laps, 1], cone = [];
  // each length starts a finger's width inside the one ahead of it, whose edge stands proud
  for (let i = 0; i < cuts.length - 1; i++) { const f0 = cuts[i], f1 = cuts[i + 1], step = -turned * i * 0.5, zs = [0, 0.5, 1].map(t => K.lerp(f0, f1, t)); cone.push(K.surface([...zs.map(f => ring(K.lerp(z0, z1, f), at(f) + step)), ring(K.lerp(z0, z1, f1) + 0.001, at(f1) + step - turned)], (px, py, pz, v, u) => [sooty(u, 10), 0.34 + 0.3 * (f0 + (f1 - f0) * v)], null, [x, y, (start + exit) / 2])); }
  const rest = nz.shell.slice(petals + 1, petals + 5);            // (the seal under the petals, the lip, two burnt rings)
  for (const g of nz.shell) if (g !== nz.shell[0] && !rest.includes(g)) g.dispose();
  if (!K.GRADE.plain) { const uv = nz.shell[0].attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, sooty(uv.getX(i) / 7, 12), 0.32 + 0.04 * uv.getY(i)); }
  return { ...nz, shell: [nz.shell[0], ...cone, ...rest] };
}
