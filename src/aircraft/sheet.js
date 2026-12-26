// A small aircraft painted larger than it is (round 15, after the LB-09's own idea). The paint sheet is laid out for aircraft up to
// 21 m long: one of 8 m uses a sixth of it, and its rivets are a blur. An aircraft that says `paint.k` is painted k times its size there.
// Everything else (the outlines in `paint`, the pieces) stays in the aircraft's own metres; index.js and jet.js call these two.
//   onSheet(geo, k)       moves a finished piece's paint coordinates (tops and undersides; fins and flat patches stay)
//   outlinesOnSheet(P)    the painter's outlines, given in the aircraft's own metres, in the sheet's
//   sheetPoint([u, v], k) the same for one point of it
const done = new WeakSet();
export const sheetPoint = ([u, v], k = 1) => { if (k === 1 || v >= 0.745) return [u, v]; const c = u < 0.5 ? 0.25 : 0.75; return [c + (u - c) * k, 0.37 + (v - 0.37) * k]; };
export function onSheet(geo, k) {
  const uv = geo?.attributes.uv; if (!uv || !k || k === 1 || done.has(uv)) return geo;
  done.add(uv);
  for (let i = 0; i < uv.count; i++) { const u = uv.getX(i), v = uv.getY(i); if (v < 0.745) { const c = u < 0.5 ? 0.25 : 0.75; uv.setXY(i, c + (u - c) * k, 0.37 + (v - 0.37) * k); } }
  uv.needsUpdate = true; return geo;
}
const LINES = ['WING', 'wingFull', 'STAB', 'stabHinge', 'TAIL', 'tailFull', 'soot', 'well', 'gear', 'vents'], AT = ['finMark', 'mark'];
export function outlinesOnSheet(P) {
  const k = P?.k; if (!k || k === 1) return P;
  const pts = l => l.map(p => p.map(v => (Number.isFinite(v) ? v * k : v))), num = o => Object.fromEntries(Object.entries(o).map(([n, v]) => [n, Number.isFinite(v) ? v * k : v]));
  const shape = o => ({ ...o, ...(o.pts && { pts: pts(o.pts) }), ...(o.from && { from: pts([o.from])[0] }) }), Q = { ...P, k: 1, NOSE_Z: P.NOSE_Z * k, TAIL_Z: P.TAIL_Z * k };
  Q.fus = z => num(P.fus(z / k));
  for (const n of LINES) if (Array.isArray(P[n])) Q[n] = pts(P[n]);
  for (const n of AT) if (P[n]) Q[n] = num(P[n]);
  for (const n of ['more', 'zones', 'wings']) if (Array.isArray(P[n])) Q[n] = P[n].map(shape);
  if (P.gun) Q.gun = [P.gun[0] * k, P.gun[1] * k, P.gun[2], (P.gun[3] ?? P.gun[1]) * k];      // (where, and which face)
  if (P.glass) Q.glass = P.glass.map(v => v * k);
  if (Number.isFinite(P.radome)) Q.radome = P.radome * k;
  return Q;
}
