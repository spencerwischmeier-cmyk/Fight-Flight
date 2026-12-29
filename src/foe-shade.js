// The shade one part of an aircraft throws on another: the fin's on the wing, the wing's on the body and on what hangs under it. There are no
// shadow maps out where the other side flies, and without this a wing in full sun ran up to a fin and a body as if they were not there, which
// more than anything said "model". So each point of the skin looks toward the sun and asks whether one of a few thin sheets (wings, tails, fins)
// or tubes (the body, engines) is in the way. The sheets and tubes are read off the parts a shape is built from (`castersOf`), or off the outlines of
// one of the player's own kinds (`castersOfCraft`): nothing to keep in step by hand. Only for what is near; the far shapes go without.
import * as THREE from 'three';

export const SHEETS = 8, TUBES = 5;
const DEG = Math.PI / 180;
// A sheet: the root [x, y] and the way the span runs [dx, dy]; three stations out along it (0, u1, u2) with where its front and back edges are there.
const sheet = (x, y, dx, dy, st) => {
  const a = st[0], c = st[st.length - 1], b = st.length > 2 ? st.slice(1, -1).reduce((w, s) => { const off = s => { const t = (s[0] - a[0]) / (c[0] - a[0]); return Math.abs(s[1] - a[1] - (c[1] - a[1]) * t) + Math.abs(s[2] - a[2] - (c[2] - a[2]) * t); }; return !w || off(s) > off(w) ? s : w; }, null) : [0, 1, 2].map(i => (a[i] + c[i]) / 2);
  const area = 0.5 * ((a[2] - a[1] + b[2] - b[1]) * (b[0] - a[0]) + (b[2] - b[1] + c[2] - c[1]) * (c[0] - b[0]));
  return { area, v: [x + dx * a[0], y + dy * a[0], dx, dy, a[1], b[1], c[1], b[0] - a[0], a[2], b[2], c[2], c[0] - a[0]] };
};
// A tube: its middle [x, y], half as wide and high, from where to where, and how long its nose and tail are drawn in
const tube = (x, y, a, b, z0, z1, n0, n1) => ({ area: (a + b) * (z1 - z0), v: [x, y, a, b, z0, z1, Math.max(n0, 0.01), Math.max(n1, 0.01)] });

export function castersOf(parts, scale = 1) {
  const S = [], T = [];
  for (const P of parts) {
    if (P.store) continue;
    if (P.sheet) { const { o, dir, st, mx } = P.sheet; if ((st[st.length - 1][0] - st[0][0]) > 0.6) S.push(sheet(mx * o[0], o[1], mx * Math.cos(dir * DEG), Math.sin(dir * DEG), st)); }
    if (P.tube && !P.glass) {
      const { rows, x } = P.tube, big = Math.max(...rows.map(r => r[1])), full = rows.filter(r => r[1] > big * 0.86), mid = full[full.length >> 1], z0 = rows[0][0], z1 = rows[rows.length - 1][0];
      if ((z1 - z0) > 1.5 && big > 0.2) T.push(tube(x, mid[4] + (mid[2] - mid[3]) / 2, big * 0.97, (mid[2] + mid[3]) / 2 * 0.97, z0, z1, full[0][0] - z0, z1 - full[full.length - 1][0]));
    }
  }
  return pack(S, T, scale);
}
const pack = (S, T, scale) => {
  S.sort((a, b) => b.area - a.area); T.sort((a, b) => b.area - a.area);
  const out = { sheets: S.slice(0, SHEETS).map(s => s.v.map((v, i) => (i === 2 || i === 3 ? v : v * scale))), tubes: T.slice(0, TUBES).map(t => t.v.map(v => v * scale)) };
  return out;
};

// One of the player's own kinds, by the outlines its paint is laid out from, and the heights found on the shape itself.
export function castersOfCraft(paint, geo) {
  const p = geo.attributes.position.array, n3 = geo.attributes.normal.array, many = geo.attributes.position.count, S = [], T = [];      // (the lists themselves: asked corner by corner through three.js it was 17 ms in one frame)
  const cut = (pts, at, i = 0) => { let lo = Infinity, hi = -Infinity; for (let k = 0; k < pts.length; k++) { const a = pts[k], b = pts[(k + 1) % pts.length]; if ((a[i] - at) * (b[i] - at) > 0 || a[i] === b[i]) continue; const v = a[1 - i] + (b[1 - i] - a[1 - i]) * (at - a[i]) / (b[i] - a[i]); lo = Math.min(lo, v); hi = Math.max(hi, v); } return lo < hi ? [lo, hi] : null; };
  const mean = (test, what) => { let n = 0, sum = 0; for (let i = 0, o = 0; i < many; i++, o += 3) { const x = Math.abs(p[o]), y = p[o + 1], z = p[o + 2]; if (test(x, y, z, i)) { n++; sum += what(x, y); } } return n ? sum / n : null; };
  for (const [pts, is] of [[paint.wingFull ?? paint.WING], paint.stabIs ? [paint.stabIs.pts, paint.stabIs] : [paint.STAB]]) {          // (stabIs: a tailplane over the back is painted beside where it stands: vg31)
    if (!pts) continue; const x0 = Math.min(...pts.map(p => p[0])) + 0.02, x1 = Math.max(...pts.map(p => p[0])) - 0.03, st = [];
    for (const f of [0, 0.2, 0.4, 0.6, 0.8, 1]) { const x = x0 + (x1 - x0) * f, c = cut(pts, x); if (c) st.push([x, ...c]); } if (st.length < 2) continue;
    const high = x => { const c = cut(pts, x); return c && mean((q, y, z, i) => Math.abs(q - x) < (x1 - x0) * 0.22 && z > c[0] - 0.3 && z < c[1] + 0.3 && Math.abs(n3[i * 3 + 1]) > 0.7, (_, y) => y); }, a = x0 + (x1 - x0) * 0.35, b = x0 + (x1 - x0) * 0.9, ya = is ? is.y + is.rise * a : high(a), yb = is ? is.y + is.rise * b : high(b); if (ya == null || yb == null) continue;
    // (round 42: a wing with a knee in it, a gull's, a crescent's: one straight sheet lay over half of it and put it in the dark. As many as three then, from bend to bend; whatever lies within a hand of the one stays the one)
    if (!is) {
      const at = [], line = x => ya + (yb - ya) * (x - a) / (b - a), near = x => { const c = cut(pts, x); return c && mean((q, y, z, i) => Math.abs(q - x) < 0.16 && z > c[0] + (c[1] - c[0]) * 0.25 && z < c[1] - 0.1 && Math.abs(n3[i * 3 + 1]) > 0.5, (_, y) => y); };
      for (let i = 0; i <= 12; i++) { const x = x0 + (x1 - x0) * i / 12, y = near(x); if (y != null) at.push([x, y]); }
      const off = (l, m, i) => Math.abs(at[i][1] - at[l][1] - (at[m][1] - at[l][1]) * (at[i][0] - at[l][0]) / (at[m][0] - at[l][0]));
      if (at.length > 4 && at.some(([x, y]) => Math.abs(y - line(x)) > 0.14)) {
        const bends = [0, at.length - 1], most = paint.STAB || paint.stabIs ? 3 : 4;
        while (bends.length < most) { let w = 0.09, j = -1; for (let k = 0; k + 1 < bends.length; k++) for (let i = bends[k] + 1; i < bends[k + 1]; i++) { const d = off(bends[k], bends[k + 1], i); if (d > w) { w = d; j = i; } } if (j < 0) break; bends.push(j); bends.sort((p, q) => p - q); }
        for (let k = 0; k + 1 < bends.length; k++) {
          const [xa, y0] = at[bends[k]], [xb, y1] = at[bends[k + 1]], l = Math.hypot(xb - xa, y1 - y0), dx = (xb - xa) / l, dy = (y1 - y0) / l, run = [0, 0.33, 0.67, 1].map(f => [l * f, cut(pts, xa + (xb - xa) * f)]).filter(s => s[1]).map(s => [s[0], ...s[1]]);
          if (run.length > 1) for (const m of [1, -1]) S.push(sheet(m * xa, y0, m * dx, dy, run));
        }
        continue;
      }
    }
    const k = Math.hypot(b - a, yb - ya), dx = (b - a) / k, dy = (yb - ya) / k, out = st.map(s => [(s[0] - x0) / dx, s[1], s[2]]), y0 = ya - (a - x0) * dy / dx;
    for (const m of [1, -1]) S.push(sheet(m * x0, y0, m * dx, dy, out));
  }
  const fin = paint.tailFull ?? paint.TAIL;
  if (fin) {
    const y0 = Math.min(...fin.map(p => p[1])) + 0.05, y1 = Math.max(...fin.map(p => p[1])) - 0.05, st = []; for (const f of [0, 0.25, 0.5, 0.75, 1]) { const c = cut(fin, y0 + (y1 - y0) * f, 1); if (c) st.push([(y1 - y0) * f, ...c]); }
    const z = fin.map(p => p[0]), z0 = Math.min(...z), z1 = Math.max(...z), out = (a, b) => mean((x, y, q, i) => y > a && y < b && q > z0 && q < z1 && Math.abs(n3[i * 3]) > 0.6, x => x), a = out(y1 * 0.3, y1 * 0.62), b = out(y1 * 0.72, y1 + 0.6);
    if (paint.finStands && st.length > 1) { const [fx, fy, lean] = paint.finStands, dx = Math.sin(lean), dy = Math.cos(lean); for (const m of fx ? [1, -1] : [1]) S.push(sheet(m * (fx + dx * y0), fy + dy * y0, m * dx, dy, st)); }
    else if (a != null && b != null && st.length > 1) { const one = Math.max(a, b) < 0.2, dx = one ? 0 : (b - a) / (y1 * 0.42), k = Math.hypot(dx, 1), run = st.map(s => [s[0] * k, s[1], s[2]]); for (const m of one ? [1] : [1, -1]) S.push(sheet(one ? 0 : m * (a - dx * y1 * 0.46), y0, m * dx / k, 1 / k, run)); }
  }
  const from = paint.NOSE_Z ?? -9, to = paint.TAIL_Z ?? 8, wide = (paint.wingFull ?? paint.WING)?.[0]?.[0] ?? 1.2, zm = from + (to - from) * 0.5; let top = -9, low = 9;
  for (let i = 0, o = 0; i < many; i++, o += 3) if (Math.abs(p[o]) < 0.5 && Math.abs(p[o + 2] - zm) < 1.6 && Math.abs(n3[o + 1]) > 0.6) { top = Math.max(top, p[o + 1]); low = Math.min(low, p[o + 1]); }
  if (top > low) T.push(tube(0, (top + low) / 2, Math.min(wide, 1.7) * 0.92, (top - low) / 2 * 0.95, from, to, (to - from) * 0.36, 1.2));
  return pack(S, T, 1);
}

export function shadeUniforms(cast) {
  const v = (list, n, k) => Array.from({ length: n }, (_, i) => new THREE.Vector4(...(list?.[Math.floor(i / k)]?.slice((i % k) * 4, (i % k) * 4 + 4) ?? [0, 0, 0, 0])));
  return { uSheet: { value: v(cast?.sheets, SHEETS * 3, 3) }, uTube: { value: v(cast?.tubes, TUBES * 2, 2) } };
}
// (the sun's way in the aircraft's own metres, for one of many and for one by itself)
export const SHADE_VERT = /* glsl */`
#ifdef USE_INSTANCING
vSunTo = transpose(mat3(instanceMatrix)) * uSunTo;
#else
vSunTo = transpose(mat3(modelMatrix)) * uSunTo;
#endif`;
// The edge of a shade is as soft as the sun is wide, and never sharper than a pixel
export const SHADE_PARS = /* glsl */`
uniform vec4 uSheet[${SHEETS * 3}], uTube[${TUBES * 2}]; varying vec3 vSunTo; float sunlit = 1.0;
float shaded(vec3 p, vec3 L, float px) {
  float dark = 0.0;
  for (int i = 0; i < ${SHEETS}; i++) {
    vec4 A = uSheet[i * 3]; if (dot(A.zw, A.zw) < 0.5) break;
    vec4 B = uSheet[i * 3 + 1], C = uSheet[i * 3 + 2]; vec2 n = vec2(-A.w, A.z); float k = dot(L.xy, n), t = dot(A.xy - p.xy, n) / (abs(k) < 1e-4 ? 1e-4 : k);
    if (t < 0.07) continue;
    vec3 h = p + L * t; float u = dot(h.xy - A.xy, A.zw), w = 0.012 + t * 0.0055 + px * 0.6; if (u < -w || u > C.w + w) continue;
    vec2 e = u < B.w ? mix(vec2(B.x, C.x), vec2(B.y, C.y), u / B.w) : mix(vec2(B.y, C.y), vec2(B.z, C.z), (u - B.w) / (C.w - B.w));
    dark = max(dark, smoothstep(-w, w, min(min(u, C.w - u), min(h.z - e.x, e.y - h.z))));
  }
  for (int i = 0; i < ${TUBES}; i++) {
    vec4 A = uTube[i * 2], B = uTube[i * 2 + 1]; if (A.z < 0.01) break;
    vec2 q = (p.xy - A.xy) / A.zw, w = L.xy / A.zw; float ww = max(dot(w, w), 1e-5), s = -dot(q, w) / ww; if (s < 0.0) continue;
    float z = p.z + s * L.z, r = min(1.0, min(0.2 + 0.8 * (z - B.x) / B.z, 0.45 + 0.55 * (B.y - z) / B.w)), d = abs(q.x * w.y - q.y * w.x) / sqrt(ww), e = (0.012 + s * 0.0055 + px * 0.6) / min(A.z, A.w);
    if (r > 0.0 && z > B.x && z < B.y && dot(q, q) > 1.07) dark = max(dark, 1.0 - smoothstep(r - e, r + e, d));
  }
  return dark;
}`;
export const SHADE_LIT = '\n reflectedLight.directDiffuse *= sunlit; reflectedLight.directSpecular *= sunlit;';
