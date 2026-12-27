// Jet pipes of an older or a simpler engine (round 13): no petals, but a smooth cone of rolled steel, made in lengths that lap over
// each other. `plainPipe` takes what the kit's nozzle() gave for the same numbers (built with `inner: false`) and puts the
// cone in place of its petals and their links; the ring, the lip, the burnt rings and all inside stay. Fewer triangles, too.
//   laps   where one length ends and the next begins, as shares of the cone
import * as K from '../airframe-kit.js';

// (the paint of the pipes has petals and the gaps between them on it: a smooth cone takes its soot from one petal only, to and fro)
const sooty = (u, times) => 0.022 + 0.06 * Math.abs(((u * times) % 1) * 2 - 1);

export function plainPipe(nz, { x, y, start, exit, r0, r1, petals = 14, laps = [0.36, 0.7], turned = 0.012, n = 40 }) {
  const L = exit - start, z0 = start + 0.44 * L, z1 = exit - 0.02, a = r0 * 0.982 + 0.004, seg = K.GRADE.plain ? 20 : n;
  const at = f => a + (r1 + 0.004 - a) * (0.35 * f + 0.65 * f * f), ring = (z, r) => Array.from({ length: seg + 1 }, (_, i) => { const c = 2 * Math.PI * i / seg; return [x + Math.cos(c) * r, y + Math.sin(c) * r, z]; });
  const cuts = [0, ...laps, 1], cone = [];
  // each length starts a finger's width inside the one ahead of it, whose edge stands proud
  for (let i = 0; i < cuts.length - 1; i++) { const f0 = cuts[i], f1 = cuts[i + 1], step = -turned * i * 0.5, zs = [0, 1].map(t => K.lerp(f0, f1, t)); cone.push(K.surface([...zs.map(f => ring(K.lerp(z0, z1, f), at(f) + step)), ring(K.lerp(z0, z1, f1) + 0.001, at(f1) + step - turned)], (px, py, pz, v, u) => [sooty(u, 10), 0.34 + 0.3 * (f0 + (f1 - f0) * v)], null, [x, y, (start + exit) / 2])); }
  const rest = nz.shell.slice(petals + 1, petals + 5);            // (the seal under the petals, the lip, two burnt rings)
  for (const g of nz.shell) if (g !== nz.shell[0] && !rest.includes(g)) g.dispose();
  if (!K.GRADE.plain) { const uv = nz.shell[0].attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, sooty(uv.getX(i) / 7, 12), 0.32 + 0.04 * uv.getY(i)); }
  return { ...nz, shell: [nz.shell[0], ...cone, ...rest] };
}

// Four other ways a pipe's end is made (round 15), so that no two engines wear the same petals. `petalled` takes what the kit's
// nozzle() gave for the same numbers and puts these in place of its petals and their links; the ring, the lip and all inside stay.
//   feathers   many narrow plates with round ends, each pair with the seal under it, and a pull rod along every third
//   double     two rows: short plates that close in, and long ones that start under them and run on to the lip
//   fluted     one long corrugated cone, its folds deeper toward the end (an older engine's); the valleys stay outside the lip
//   broad      few flat plates, two pressed ribs on each (a small engine's)
// `pinch` moves all of them as it moves the kit's (jet.js draws the pipe in toward its middle line).
export const KINDS = { feathers: { n: 20 }, double: { n: 12 }, fluted: { n: 14 }, broad: { n: 9 } };
export function petalled(nz, { x, y, start, exit, r0, r1, petals = 14, kind = 'feathers', count = KINDS[kind].n, flute = 0.05 }) {
  const L = exit - start, C0 = [x, y, (start + exit) / 2], plain = K.GRADE.plain, along = z => (z - start) / L, TAU = 2 * Math.PI, on = (a, r, z) => [x + Math.cos(a) * r, y + Math.sin(a) * r, z];
  const curve = f => K.lerp(r0 * 0.982, r1, 0.3 * f + 0.7 * f * f), z0 = start + 0.447 * L, out = [];
  // one plate: `f0`, `f1` its ends as shares of the cone, `wide` its share of the room it has, `turn` in plates, `lift(u, f)` its relief, `end(u)` how far short it stops
  const plates = (n, { f0 = 0, f1 = 1, wide = 0.9, turn = 0, up = 0, cols = 4, rows = 3, lift = null, end = null, edge = 0.018, flat = false, bare = plain }) => {
    if (plain) { cols = 1; rows = 2; }
    for (let i = 0; i < n; i++) {
      const h = Math.PI / n * wide, mid = TAU * (i + 0.5 + turn) / n;
      const row = j => { const f = K.lerp(f0, f1, j / rows), pts = []; for (let c = 0; c <= cols; c++) { const u = c / cols, a = mid + (u * 2 - 1) * h, r = (curve(f) + up + (lift?.(u, f) ?? 0)) * (flat ? Math.cos(h) / Math.cos((u * 2 - 1) * h) * 0.4 + 0.6 : 1); pts.push(on(a, r, K.lerp(z0, exit, f) - (j === rows ? end?.(u) ?? 0 : 0))); }
        if (bare) return pts; const q = (c, d) => { const p = pts[c], k = 1 - edge / Math.hypot(p[0] - x, p[1] - y); return [x + (p[0] - x) * k, y + (p[1] - y) * k, p[2] - d]; }; return [q(0, 0), ...pts, q(cols, 0)]; };      // (its edges are turned down)
      const grid = Array.from({ length: rows + 1 }, (_, j) => row(j));
      out.push(K.rounded(K.surface(grid, (px, py, pz, v, u) => [(i + 0.03 + 0.94 * (bare ? u : K.clamp((u * (cols + 2) - 1) / cols, 0, 1))) * 0.5, along(pz)], null, C0), rows + 1, x, y));
    }
  };
  const rod = (a, f0, f1, up, r) => { const p = f => on(a, curve(f) + up, K.lerp(z0, exit, f)); const g = K.rod(p(f0), p(f1), r, 3), U = g.attributes.uv, N = g.attributes.normal, c = Math.cos(a), q = Math.sin(a); for (let i = 0; i < U.count; i++) { U.setXY(i, 0.02, 0.2); N.setXYZ(i, c, q, 0); } out.push(g); };      // (lit as the plate it lies on: two centimetres thick, its own light and shade were a dotted line)
  if (kind === 'fluted') {
    // folds: broad round ridges with narrow valleys between them; none at the ring, all of `flute` at the end
    const m = plain ? 2 : 6, rows = plain ? [0, 1] : [0, 0.12, 0.34, 0.6, 0.82, 1], wave = c => 0.5 - Math.abs(Math.sin(c)) ** 0.62, seg = count * m;
    const ring = f => Array.from({ length: seg + 1 }, (_, i) => { const c = Math.PI * i / m, k = f * f * (3 - 2 * f); return on(TAU * i / seg, (curve(f) + 0.006) * (1 + flute * 1.5 * k * (0.5 - wave(c))), K.lerp(z0 - 0.01, exit, f) - 0.03 * k * (0.5 + wave(c))); });
    out.push(K.surface(rows.map(f => ring(f)), (px, py, pz, v, u) => [sooty(u, count), K.lerp(0.36, 0.72, v)], null, C0));
  } else if (kind === 'double') {
    plates(count, { f1: 0.42, up: 0.016, wide: 0.93, rows: 2, cols: 3, end: u => 0.03 * (2 * u - 1) ** 2, lift: u => 0.006 * (1 - (2 * u - 1) ** 2) });
    plates(count, { f0: 0.3, up: -0.014, turn: 0.5, wide: 0.95, rows: 2, end: u => 0.025 * (2 * u - 1) ** 2 });
    if (!plain) for (let i = 0; i < count; i++) rod(TAU * (i + 0.5) / count, 0.06, 0.36, 0.025, r0 * 0.012);
  } else if (kind === 'broad') plates(count, { wide: 0.95, cols: 8, flat: true, edge: 0.024, lift: (u, f) => (f > 0.05 && f < 0.98 ? 0.016 * Math.max(0, 1 - Math.abs(Math.abs(u - 0.5) - 0.25) * 9) : 0), end: u => 0.02 * Math.abs(2 * u - 1) });
  else {
    plates(count, { wide: 0.70, cols: 3, rows: 2, end: u => 0.026 * (2 * u - 1) ** 2, lift: u => 0.004 * (1 - (2 * u - 1) ** 2) });
    plates(count, { wide: 0.5, cols: 1, turn: 0.5, up: -0.017, rows: 2, bare: true, end: () => 0.024 });
    if (!plain) for (let i = 0; i < count; i += 3) rod(TAU * (i + 0.5) / count, -0.1, 0.66, 0.018, r0 * 0.013);
  }
  const keep = nz.shell.slice(petals + 1, nz.shell.length - (plain ? 0 : petals + Math.ceil(petals / 2)));            // (the seal, the lip, what is inside, two burnt rings; the links at the end of the list go)
  for (const g of nz.shell) if (g !== nz.shell[0] && !keep.includes(g)) g.dispose();
  return { ...nz, shell: [nz.shell[0], ...out, ...keep] };
}
