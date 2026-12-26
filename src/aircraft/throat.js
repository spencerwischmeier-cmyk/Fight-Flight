// A throat that fades into the dark (round 16). The kit's dark pieces are one near-black that mirrors the sky: a duct lined with them
// begins at a ruled line and shines navy blue. A photograph shows the coat go on inside, sootier a hand at a time, until nothing is left.
// So the first metre of a duct is skin, painted from a strip of the paint sheet that no part of the aircraft lies on: the plain coat at
// one end, soot upon soot toward the other. Paint only: no material, no texture, no draw call.
//   const T = throat({ x: 4, z: -6 })      a place on the sheet's top view that is free (the strip is 1.3 m wide and `long` metres)
//   T.uv(d, across)                        a spot of it: d from 0 (the lip) to 1 (black), across 0 to 1
//   T.zones                                for `paint.zones`
export function throat({ x, z, long = 1.7 }) {
  const W = 0.65, box = (a, b) => [[x - W, z + a], [x + W, z + a], [x + W, z + b], [x - W, z + b]];
  // (the painter's soot is dense where it starts, along one ruled line, and thins away aft, streak by streak: so all of it starts
  // at the black end, which nobody sees, and reaches half as far again as the strip is used)
  const zones = [0, 1, 2, 3, 4, 5, 6, 7].map(i => ({ kind: 'soot', on: 'top', mirror: false, from: [x + (i % 3 - 1) * 0.16, z + 0.1], pts: box(0, long * (i % 2 ? 1.75 : 1.4)) }));
  return { zones, uv: (d, across = 0.5) => { const t = d < 0 ? 0 : d > 1 ? 1 : d, q = across < 0 ? 0 : across > 1 ? 1 : across; return [0.25 + (x + (q - 0.5) * 0.7) * (0.5 / 14.4), (z + long * (0.98 - 0.93 * t) + 10.5) * (0.74 / 21)]; } };
}
