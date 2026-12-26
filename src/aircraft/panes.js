// Windscreens of flat panes, for the aircraft of an older or a heavier make (round 13). The kit's hood() is one blown
// bubble from the nose to the spine; here everything ahead of the bow is cut away and glazed with
//   a front pane, dead flat, raked, from its foot on the nose up to the bow (`split`: two of them, meeting at a post
//   on the middle line), and
//   a quarter pane each side, curved one way only: part of a cone whose point is the front pane's lower corner and
//   whose far edge is the bow's own arch. A cone has a straight line through every point, so a reflection on it is a
//   straight band; so nothing in the windscreen can look warped.
// Behind the bow the kit's hood goes on untouched.
//   const SCREEN = flatScreen(CAN, { bowZ, zF, low, high })      a hood again: at, over, point, normal, well
//   const can = pane({ hood: SCREEN, hoops, bow, ... })          the pieces, as the kit's canopy() gives them
import { DEG, DARK_UV, GRADE, clamp, lerp, litAs, merge, surface } from '../airframe-kit.js';

// `bowZ` where the bow stands; `zF` where the front pane's lower corners stand on the nose; `low`, `high` its half-width
// there and at the bow. `split`: a ridge down the middle.
export function flatScreen(H, { bowZ, zF, low, high, split = false }) {
  const SINK = 0.02, Lz = bowZ - zF, B = H.at(bowZ), arch = x => H.over(x, bowZ);
  const yT = arch(high), crest = split ? arch(0) : yT, kx = (yT - crest) / high, yF = H.topY(zF, low) - 0.008, y0 = yF - kx * low, kz = (crest - y0) / Lz;
  const strut = z => lerp(low, high, (z - zF) / Lz), mid = (x, z) => y0 + kz * (z - zF) + kx * Math.abs(x);
  // the cone: a point `s` of the way from its tip to the arch lies on the line to the arch's point at half-width xa
  const xa = (x, z) => low + (Math.abs(x) - low) * Lz / Math.max(1e-6, z - zF);
  const side = (x, z) => yF + (arch(xa(x, z)) - yF) * (z - zF) / Lz;
  const over = (x, z) => (z >= bowZ ? H.over(x, z) : z <= zF || Math.abs(x) <= strut(z) ? mid(x, z) : side(x, z));
  // where the front pane comes out of the nose, x off the middle line. (Two panes on a ridge: well ahead of their corners.)
  const footZ = x => { let a = zF - 0.5, b = zF + 0.3; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (mid(x, m) < H.topY(m, x) - 0.01) a = m; else b = m; } return Math.min(b, zF + 0.14); };
  const z0 = split ? Math.min(zF, footZ(0)) : zF;
  const kept = new Map();                           // (the foot has to be searched for: every answer is kept)
  const width = z => {                              // where the glass goes into the body's skin
    let w = kept.get(z); if (w !== undefined) return w;
    const s = (z - zF) / Lz; let a = strut(z), b = low + s * (B.w * 1.02 - low);
    if (z <= zF) { a = 0; b = low; for (let i = 0; i < 26; i++) { const m = (a + b) / 2; if (mid(m, z) > H.topY(z, m) - SINK) a = m; else b = m; } w = Math.max(1e-4, a); }
    else if (b <= a || side(a, z) < H.topY(z, a) - SINK) w = Math.max(a, Math.min(b, a));
    else { for (let i = 0; i < 26; i++) { const m = (a + b) / 2; if (side(m, z) > H.topY(z, m) - SINK) a = m; else b = m; } w = a; }
    if (kept.size > 4000) kept.clear();
    kept.set(z, w); return w;
  };
  const at = z => {
    if (z >= bowZ) return H.at(z);
    if (z <= z0) { const y = H.topY(z0, 0); return { w: 1e-4, foot: y - SINK, base: y - SINK, top: y, mid: 0, k: 0 }; }
    const w = width(z), foot = H.topY(z, w) - SINK;
    return { w, foot, base: foot, top: mid(0, z), mid: 0, k: 0 };
  };
  // the way a pane faces, from its own formula
  const facing = (x, z, onSide = Math.abs(x) > strut(z)) => {
    const g = Math.sign(x) || 1; let n;
    if (!onSide) n = [-kx * g, 1, -kz];
    else { const X = xa(x, z), d = 1e-4, m = (arch(X + d) - arch(X - d)) / (2 * d); n = [-m * g, 1, ((X - low) * m - (arch(X) - yF)) / Lz]; }
    const l = Math.hypot(...n); return n.map(v => v / l);
  };
  const point = (z, a) => { if (z >= bowZ) return H.point(z, a); const x = -at(z).w * Math.cos(a); return [x, over(x, z), z]; };
  const normal = (z, a, p = null) => (z >= bowZ ? H.normal(z, a, p) : facing(point(z, a)[0], z));
  const well = (zA, zB, inset = 0.055, n = 6) => {
    const R = [], L = []; for (let i = 0; i <= n; i++) { const z = lerp(Math.max(zA, z0 + 0.04), zB, i / n), x = Math.max(0.05, at(z).w - inset); R.push([x, z]); L.unshift([-x, z]); }
    return [...R, ...L];
  };
  return { ...H, at, over, point, normal, well, z0, rake: kz, smooth: H, screen: { bowZ, zF, low, high, split, strut, facing, arch, tip: yF, mid, footZ, xa } };
}

// Its pieces, like the kit's canopy(): `glass`, `fairing` (body paint), `frame`, `struts` (kept out of the frame: they are
// not drawn from the seat). `post`: half the width of a strut; `seal`: how far up the glass the dark line round its foot reaches (narrower on gw34: the cockpit took a wide one for a hoop); `bridge` [z0, z1]: a band of body paint over the hood
// between two seats; `solid`: how thick the bars stand off the glass; `thrift`: a quarter fewer triangles.
export function pane({ hood: S, hoops = [], bow = 0.05, hoop = 0.035, slant = 0, post = 0.022, solid = 0.014, bridge = null, rail = 0.055, seal = 0.082, paintOut = 0.11, thrift = false, uvSkin, far = false }) {
  const H = S.smooth, { z1, zE } = H, { bowZ, zF, low, high, split, strut, facing, arch, mid, footZ } = S.screen, fine = !GRADE.plain;
  if (far) return { glass: surface(Array.from({ length: 6 }, (_, r) => Array.from({ length: 5 }, (_, c) => H.point(lerp(H.z0, z1, r ? r / 5 : 0), Math.PI * c / 4))), (x, y, z, v, u) => [u, v], [0, 1, 0]), fairing: null, frame: null, struts: [] };
  const cols = fine ? thrift ? 25 : 31 : 21, along = z => clamp((z - S.z0) / (z1 - S.z0), 0, 1);
  const dressed = (rows, uv, nrm) => { const g = surface(rows, uv, [0, 1, 0]), N = g.attributes.normal; let i = 0; for (const r of rows) for (const p of r) { const n = nrm(p); N.setXYZ(i++, n[0], n[1], n[2]); } return g; };
  const ring = Array.from({ length: cols }, (_, c) => Math.PI * c / (cols - 1));
  const onHood = (grid, uvFn, lift = 0) => { const nrm = [], rows = grid.map(row => row.map(([z, a, l = lift]) => { if (a < 1e-6 || a > Math.PI - 1e-6) l = Math.min(l, 0); const p = H.point(z, a), n = H.normal(z, a, p), m = Math.hypot(n[0], n[1]) || 1; nrm.push(n); return l ? [p[0] + n[0] / m * l, p[1] + n[1] / m * l, z] : p; })); let i = 0; return dressed(rows, uvFn, () => nrm[i++]); };
  // the slanted edge at the back, as in the kit
  const zs = lerp(zE, Math.max(bowZ, H.zPeak - 0.2), 0.95), edge = (z, a) => { if (!slant || z <= zs) return z; const u = (z - zs) / (zE - zs), c = H.at(z); return z - slant * u * u * clamp((H.point(z, a)[1] - c.foot) / (c.top - c.foot), 0, 1); };

  // ---- glass: the panes, each a sheet of its own so that its edge stays sharp, and the hood behind the bow
  const R = fine ? 6 : 4, zr = i => lerp(S.z0, bowZ, i / R), glassUV = (x, y, z) => [0.5 + x, along(z)], sheets = [];
  for (const [a, b] of split ? [[-1, 0], [0, 1]] : [[-1, 1]]) sheets.push(dressed(Array.from({ length: R + 1 }, (_, i) => { const z = i ? zr(i) : S.z0 - 0.02, w = strut(z); return [a, (a + b) / 2, b].map(k => [k * w, mid(k * w, z), z]); }), glassUV, () => facing((a + b) / 2 * low || 1e-6, bowZ, false)));
  const M = fine ? 8 : 5, wide = H.at(bowZ).w * 1.03, zSide = i => lerp(zF, bowZ, i ? (i / (R + 2)) ** 1.25 : 0.02);
  for (const s of [1, -1]) sheets.push(dressed(Array.from({ length: R + 3 }, (_, i) => {
    const z = zSide(i), X = S.screen.xa(S.at(z).w, z), t0 = Math.asin(high / wide), t1 = Math.asin(Math.min(1, X / wide)), k = (z - zF) / (bowZ - zF);
    return Array.from({ length: M + 1 }, (_, j) => { const x = wide * Math.sin(lerp(t0, t1, j / M)); return [s * lerp(low, x, k), lerp(S.screen.tip, arch(x), k), z]; });
  }), glassUV, ([x, , z]) => facing(x, z, true)));
  const back = fine ? thrift ? 16 : 20 : 14;
  sheets.push(onHood(Array.from({ length: back + 1 }, (_, r) => ring.map(a => [lerp(bowZ, zE, r / back), a])), (x, y, z, v, u) => [u, along(z)]));
  const glass = merge(sheets);

  // ---- body paint: the fairing behind the glass, the bridge between two seats, the rail round the foot
  const rowsBack = fine ? thrift ? 8 : 11 : 8, skin = [onHood(Array.from({ length: rowsBack + 1 }, (_, r) => ring.map(a => [lerp(edge(zE, a), z1, (r / rowsBack) ** 1.15), a, slant ? 0.008 * (1 - r / rowsBack) : 0])), (x, y, z, v) => uvSkin(x, lerp(zE + (slant ? 0.04 : 0), z1, v ** 1.15)))];
  const turns = fine ? thrift ? 18 : 22 : 16, arc = Array.from({ length: turns + 1 }, (_, c) => Math.PI * c / turns);
  const band = (z, half, lift, lean, uv = DARK_UV) => onHood([[-half - 0.008, -0.004], [-half, lift], [half, lift], [half + 0.008, -0.004]].map(([d, l]) => arc.map(a => [(lean ? edge(z, a) : z) + d, a, l])), uv);
  if (bridge) skin.push(band((bridge[0] + bridge[1]) / 2, (bridge[1] - bridge[0]) / 2, 0.012, false, (x, y, z) => uvSkin((x < 0 ? -1 : 1) * (H.at(z).w + paintOut + 0.12 * (1 - Math.min(1, Math.abs(x) / H.at(z).w))), z)));
  // ---- the frame. The bow: a stout casting, whose front lip goes down to the flat pane that ends lower than its arch.
  const frame = [], lipOf = (a, z) => { const p = H.point(bowZ, a), x = Math.abs(p[0]), k = (z - zF) / (bowZ - zF), X = x <= high ? x / high * strut(z) : lerp(low, x, k); return [Math.sign(p[0]) * X, S.over(X, z), z]; };
  { const sit = (a, l) => (a < 1e-6 || a > Math.PI - 1e-6 ? -0.004 : l), up = (a, z, l) => { l = sit(a, l); const p = H.point(bowZ, a), n = H.normal(bowZ, a, p), m = Math.hypot(n[0], n[1]) || 1; return [p[0] + n[0] / m * l, p[1] + n[1] / m * l, z]; }, off = (z, a, l) => { l = sit(a, l); const p = H.point(z, a), n = H.normal(z, a, p), m = Math.hypot(n[0], n[1]) || 1; return [p[0] + n[0] / m * l, p[1] + n[1] / m * l, z]; };
    const zl = bowZ - bow - 0.012, rows = [arc.map(a => { const p = lipOf(a, zl); p[1] -= 0.004; return p; }), arc.map(a => { const p = lipOf(a, zl + 0.008), q = up(a, zl, 0); return [lerp(p[0], q[0], 0.35), lerp(p[1], q[1], 0.35) + 0.006, zl + 0.008]; }), arc.map(a => off(bowZ, a, solid)), arc.map(a => off(bowZ + bow, a, solid)), arc.map(a => off(bowZ + bow + 0.008, a, -0.004))];
    frame.push(surface(rows, DARK_UV, [0, 1, 0])); }
  frame.push(...hoops.map(z => band(z, hoop, solid * 0.75)), band(zE, hoop, solid * 0.75 + (slant ? 0.005 : 0), true));
  if (bridge) frame.push(...bridge.map(z => band(z, 0.022, 0.015)));
  // the struts between the panes, from the front pane's lower corner to the bow, and a post on the ridge of a split one
  const struts = [], bar = (line, half, tall, from = zF + 0.035) => {      // `line(z)`: the bar's middle, seen from above; it lies on whatever glass is beside it
    const zz = [0, 0.35, 0.7, 1].map(t => lerp(from, bowZ - bow, t));
    const ring = zz.map(z => [-1, -0.7, 0.7, 1, -1].map(k => { const x = line(z) + k * half, n = facing(x || 1e-6, z, z > zF && Math.abs(x) > strut(z)), l = Math.abs(k) < 1 ? tall : -0.002; return [x + n[0] * l, S.over(x, z) + n[1] * l, z]; }));
    const plug = r => { const m = [0, 1, 2].map(i => (r[0][i] + r[1][i] + r[2][i] + r[3][i]) / 4); return r.map(() => m); };      // (closed at both ends)
    struts.push(surface([plug(ring[0]), ...ring, plug(ring[3])], DARK_UV, [0, 1, 0], ring[1].reduce((a, p) => a.map((v, i) => v + p[i] / 5), [0, 0, 0])));
  };
  for (const s of [1, -1]) bar(z => s * strut(z), post, solid);
  if (split) bar(() => 0, post * 0.9, solid * 1.1, S.z0 + 0.03);
  // the rail and the seal: one line round the foot of everything, from the left end of the hood's sill round the front
  const half = [], N1 = fine ? 3 : 2, N2 = fine ? 7 : 5, N3 = fine && !thrift ? 11 : 9;
  for (let i = 0; i <= N1; i++) { const x = low * 0.985 * i / N1; half.push([x, footZ(x)]); }
  for (let i = 1; i <= N2; i++) { const z = lerp(half[N1][1], bowZ, (i / N2) ** 1.2); half.push([S.at(z).w, z]); }
  for (let i = 1; i <= N3; i++) { const z = lerp(bowZ, zE, i / N3); half.push([H.at(z).w, z]); }
  const n = half.length - 1, strips = [[], [], [], [], []], paint = [], total = half.map((p, i) => (i ? Math.hypot(p[0] - half[i - 1][0], p[1] - half[i - 1][1]) : 0)).reduce((l, d) => [...l, (l[l.length - 1] ?? 0) + d], []);
  for (let i = -n; i <= n; i++) {
    const s = i < 0 ? -1 : 1, j = Math.abs(i), [w, z] = half[j], p0 = half[Math.max(0, j - 1)], p1 = half[Math.min(n, j + 1)], q0 = [w - p0[0], z - p0[1]], q1 = [p1[0] - w, p1[1] - z], u = v => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l]; }, a = u(q0), b = u(q1), T = u(j ? [a[0] + b[0], a[1] + b[1]] : [1, 0]);
    const mitre = j ? 1 / Math.max(0.75, T[0] * b[0] + T[1] * b[1] || 1) : 1, nx = s * T[1] * mitre, nz = -T[0] * mitre, X = s * w, glassAt = (x, zz) => S.over(x, zz), y0 = Math.max(glassAt(X * 0.9999, z), H.topY(z, X) - 0.02);
    const search = (g, f) => { let lo = 0, hi = g; for (let k = 0; k < 9; k++) { const m = (lo + hi) / 2; if (f(m) < g) lo = m; else hi = m; } return lo; };
    const inTo = g => { const m = search(g, m => Math.hypot(m, glassAt(X - nx * m, z - nz * m) - y0)), x = X - nx * m, zz = z - nz * m; return [x, Math.max(glassAt(x, zz), H.topY(zz, x) - 0.004), zz]; };
    const body = g => { const m = search(g, m => Math.hypot(m, H.topY(z + nz * m, X + nx * m) - H.topY(z, X))), x = X + nx * m, zz = z + nz * m; return [x, H.topY(zz, x), zz]; };
    const thin = clamp((total[n] - total[j]) / (0.12 * total[n]), 0, 1), k = thin * (2 - thin), off = (p, l) => [p[0] + nx * l * 0.7, p[1] + l * 0.7, p[2] + nz * l * 0.7];
    const g1 = inTo(lerp(0.02, 0.05, k)), g2 = inTo(lerp(0.036, seal, k)), o1 = body(lerp(0.004, rail, k)), o0 = body(lerp(0.006, rail + 0.008, k));
    strips[0].push([o0[0], o0[1] - 0.03, o0[2]]); strips[1].push([o1[0], o1[1] + 0.012 * k, o1[2]]); strips[2].push(off(g1, 0.012)); strips[3].push(off(g1, 0.007)); strips[4].push(off(g2, 0.004));
    paint.push([X + nx * paintOut, z + nz * paintOut]);
  }
  const railUV = (x, y, z, v, u) => uvSkin(...paint[Math.round(u * 2 * n)]);
  const top = surface([strips[1], strips[2]], railUV, [0, 1, 0]); skin.push(litAs(surface([strips[0], strips[1]], railUV, [0, 1, 0]), top), top);
  frame.push(surface([strips[3], strips[4]], DARK_UV, [0, 1, 0]));
  glass.userData.hood = S;                         // (for tools/canopytest.node.mjs)
  return { glass, fairing: merge(skin), frame: merge(frame), struts };
}
