// What the airfield's vehicles look like close to: smooth bodies drawn over a row of cross-sections, and their windows, doors, lamps, grilles,
// wheels and dirt painted on by the shader in the vehicle's own metres, sharp at any distance and at no cost in triangles. One table (KINDS)
// says where everything is, for the shapes (base-yard-rides.js) and for the shader (WEAR_RIDE goes into base-wear.js) alike.
//
// The fourth number of a corner's colour: -0.10 plain paint (tanks, carts), -0.11 to -0.16 the six kinds, -0.17 a wheel (its colour then says
// where on the wheel one is: 0.5 the hub, and in blue what its rim is painted with); 0.005 more with somebody at the wheel.
export const RIDE = (k = 0, manned = false) => -(0.10 + 0.01 * k + (manned ? 0.005 : 0));
export const KIND = { plain: 0, van: 1, pickup: 2, bus: 3, fire: 4, lorry: 5, tug: 6, wheel: 7 };

// metres ahead of the middle (x), up (y), across (z). `rows`: [x, foot, belt, top, half width at the belt, at the roof, how round the roof's edge is]
// win: the side windows, front one first ([x0, x1]; its front edge leans by `lean`); front: the screen [sill, head, half width]; back: has a rear window
// seams: door lines; lamp, rear: [z0, z1, y0, y1]; grille: [half width, y0, y1]; cabin: [x0, x1, floor, metres between rows of seats]
export const KINDS = {
  van: { rows: [[-2.46, 0.60, 1.15, 1.93, 0.86, 0.74, 0.12], [-2.40, 0.40, 1.2, 2.04, 0.94, 0.80, 0.16], [-2.1, 0.36, 1.25, 2.12, 0.965, 0.82, 0.16], [0.35, 0.36, 1.25, 2.14, 0.965, 0.82, 0.16], [0.85, 0.36, 1.25, 2.08, 0.965, 0.80, 0.16], [1.12, 0.36, 1.22, 1.93, 0.96, 0.79, 0.12], [1.72, 0.36, 1.15, 1.32, 0.95, 0.80, 0.06], [1.86, 0.36, 1.08, 1.25, 0.945, 0.80, 0.08], [2.3, 0.38, 0.95, 1.08, 0.91, 0.76, 0.10], [2.46, 0.46, 0.85, 0.95, 0.85, 0.70, 0.10], [2.52, 0.55, 0.75, 0.82, 0.76, 0.64, 0.06]],
    win: [[0.46, 1.42], [-0.98, 0.30], [-2.16, -1.14]], sill: 1.27, head: 1.90, lean: 0.78, front: [1.36, 1.96, 0.75], back: 1, seams: [1.30, 0.38, -1.06, -9], wheels: [1.6, -1.5, -9], r: 0.36, bumper: 0.62, lamp: [0.50, 0.80, 0.80, 0.95], rear: [0.76, 0.90, 0.92, 1.36], grille: [0.46, 0.70, 0.86], cabin: [-2.3, 1.5, 0.55, 0.95] },
  pickup: { rows: [[-2.62, 0.62, 0.98, 1.10, 0.84, 0.80, 0.04], [-2.56, 0.50, 1.02, 1.16, 0.90, 0.87, 0.03], [-0.79, 0.42, 1.04, 1.17, 0.92, 0.89, 0.03], [-0.74, 0.42, 1.06, 1.72, 0.92, 0.75, 0.10], [-0.55, 0.42, 1.08, 1.80, 0.92, 0.73, 0.12], [0.35, 0.42, 1.08, 1.82, 0.92, 0.73, 0.12], [0.62, 0.42, 1.07, 1.74, 0.92, 0.73, 0.10], [1.22, 0.42, 1.04, 1.18, 0.91, 0.78, 0.05], [1.34, 0.42, 1.0, 1.13, 0.91, 0.79, 0.07], [2.2, 0.44, 0.92, 1.02, 0.88, 0.76, 0.09], [2.46, 0.50, 0.82, 0.92, 0.84, 0.72, 0.09], [2.55, 0.60, 0.74, 0.80, 0.77, 0.66, 0.05]],
    win: [[0.02, 1.06], [-0.60, -0.08], [9, 9]], sill: 1.16, head: 1.66, lean: 1.05, front: [1.21, 1.77, 0.70], back: 1, seams: [1.08, -0.03, -0.70, -9], wheels: [1.62, -1.65, -9], r: 0.39, bumper: 0.66, lamp: [0.50, 0.79, 0.76, 0.92], rear: [0.70, 0.86, 0.78, 1.05], grille: [0.47, 0.68, 0.90], cabin: [-0.68, 1.0, 0.55, 0.85] },
  bus: { rows: [[-4.72, 0.55, 1.4, 2.70, 1.10, 0.98, 0.20], [-4.62, 0.42, 1.45, 2.86, 1.20, 1.06, 0.22], [-4.3, 0.38, 1.5, 2.93, 1.23, 1.08, 0.22], [4.0, 0.38, 1.5, 2.93, 1.23, 1.08, 0.22], [4.3, 0.38, 1.5, 2.86, 1.22, 1.07, 0.22], [4.52, 0.38, 1.4, 2.60, 1.20, 1.05, 0.20], [4.67, 0.40, 1.2, 1.45, 1.16, 1.05, 0.10], [4.73, 0.48, 1.0, 1.15, 1.09, 1.0, 0.08]],
    win: [[-4.35, 4.28], [9, 9], [9, 9]], sill: 1.42, head: 2.52, lean: 0.12, front: [1.36, 2.72, 1.04], back: 1, seams: [4.12, 3.86, -1.1, -2.0], wheels: [2.95, -2.9, -9], r: 0.5, bumper: 0.62, lamp: [0.66, 0.98, 0.76, 0.94], rear: [0.92, 1.08, 0.85, 1.35], grille: [0.40, 0.74, 0.84], cabin: [-4.5, 4.4, 0.8, 1.42] },
  fire: { rows: [[-5.10, 0.9, 1.6, 2.90, 1.24, 1.20, 0.08], [-5.04, 0.72, 1.6, 3.0, 1.30, 1.27, 0.08], [3.0, 0.72, 1.6, 3.02, 1.30, 1.27, 0.08], [3.06, 0.72, 1.6, 3.16, 1.30, 1.16, 0.16], [4.3, 0.72, 1.6, 3.16, 1.30, 1.16, 0.16], [4.6, 0.72, 1.5, 2.98, 1.29, 1.14, 0.16], [5.12, 0.72, 1.25, 1.55, 1.27, 1.14, 0.10], [5.28, 0.78, 1.15, 1.35, 1.22, 1.10, 0.10], [5.34, 0.92, 1.05, 1.15, 1.14, 1.06, 0.06]],
    win: [[3.28, 5.02], [9, 9], [9, 9]], sill: 1.66, head: 2.86, lean: 0.32, front: [1.62, 2.98, 1.08], back: 0, seams: [4.42, 3.18, 3.03, -9], wheels: [3.9, -1.7, -3.25], r: 0.64, bumper: 0.98, lamp: [0.74, 1.05, 1.14, 1.34], rear: [1.02, 1.18, 1.05, 1.50], grille: [0.5, 1.12, 1.30], cabin: [3.15, 4.9, 1.1, 0.95] },
  lorry: { rows: [[2.86, 0.75, 1.7, 2.66, 1.16, 1.04, 0.12], [2.92, 0.72, 1.7, 2.76, 1.20, 1.06, 0.16], [4.2, 0.72, 1.7, 2.78, 1.20, 1.06, 0.16], [4.42, 0.72, 1.65, 2.62, 1.20, 1.05, 0.14], [4.72, 0.72, 1.4, 1.66, 1.18, 1.06, 0.08], [4.80, 0.76, 1.2, 1.4, 1.15, 1.04, 0.06], [4.84, 0.86, 1.05, 1.2, 1.10, 1.0, 0.05]],
    win: [[3.36, 4.52], [9, 9], [9, 9]], sill: 1.74, head: 2.52, lean: 0.34, front: [1.72, 2.60, 1.02], back: 0, seams: [4.56, 3.22, -9, -9], wheels: [3.5, -9, -9], r: 0.52, bumper: 1.02, lamp: [0.74, 1.04, 1.10, 1.27], rear: [9, 9, 9, 9], grille: [0.64, 1.10, 1.46], cabin: [2.95, 4.5, 1.1, 0.95] },
  tug: { rows: [[-2.22, 0.50, 0.85, 1.12, 0.98, 0.92, 0.06], [-2.16, 0.42, 0.9, 1.2, 1.04, 0.97, 0.06], [-2.0, 0.42, 0.95, 1.22, 1.05, 0.97, 0.06], [-1.96, 0.42, 1.0, 2.12, 1.05, 0.84, 0.10], [-1.85, 0.42, 1.0, 2.2, 1.05, 0.83, 0.12], [-0.92, 0.42, 1.0, 2.2, 1.05, 0.83, 0.12], [-0.74, 0.42, 1.0, 2.1, 1.05, 0.83, 0.10], [-0.42, 0.42, 0.98, 1.24, 1.05, 0.90, 0.05], [-0.3, 0.42, 0.95, 1.18, 1.05, 0.93, 0.06], [1.9, 0.42, 0.85, 1.06, 1.04, 0.92, 0.08], [2.18, 0.48, 0.78, 0.96, 1.0, 0.88, 0.08], [2.26, 0.6, 0.72, 0.8, 0.92, 0.8, 0.05]],
    win: [[-1.02, -0.52], [-1.82, -1.10], [9, 9]], sill: 1.26, head: 2.04, lean: 0.30, front: [1.27, 2.08, 0.80], back: 1, seams: [-0.46, -1.06, -9, -9], wheels: [1.4, -1.4, -9], r: 0.48, bumper: 0.60, lamp: [0.62, 0.84, 0.70, 0.86], rear: [0.70, 0.90, 0.74, 0.90], grille: [0.40, 0.68, 0.84], cabin: [-1.9, -0.45, 0.6, 0.9] },
};
const names = ['van', 'pickup', 'bus', 'fire', 'lorry', 'tug'];

// a body over a row of cross-sections: smooth where it bends gently, an edge where it breaks
export function loft(K, rows, col, code) {
  const P = rows.map(([x, y0, yb, yt, wb, wt, r]) => { const at = y => wb + (wt - wb) * (y - yb) / (yt - yb || 1); const h = [[wb - 0.07, y0], [wb, y0 + 0.09], [wb, yb], [at(yt - r), yt - r], [wt - r * 0.29, yt - r * 0.29], [wt - r, yt], [0, yt + 0.02]]; return [...h.slice(0, 6).map(([z, y]) => [x, y, -z]), ...h.slice().reverse().map(([z, y]) => [x, y, z])]; });
  const n = P[0].length, N = [], faces = [];
  const flat = (a, b, c, d) => { const e = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], f = [d[0] - b[0], d[1] - b[1], d[2] - b[2]], m = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...m) || 1; return m.map(q => q / l); };
  for (let i = 0; i < P.length - 1; i++) { N.push([]); for (let j = 0; j < n - 1; j++) { const q = [P[i][j], P[i + 1][j], P[i + 1][j + 1], P[i][j + 1]], m = flat(...q); if (m[1] * (q[0][1] + q[2][1] - 2 * (rows[i][2] - 0.1)) + m[2] * (q[0][2] + q[2][2]) + m[0] * 0.4 * Math.sign(q[0][0] + q[2][0] - rows[0][0] - rows[rows.length - 1][0]) < 0) m.forEach((v, k) => { m[k] = -v; }); N[i].push(m); } }
  const seen = new Map(), corner = (i, j, m) => {            // its normal: the mean of the faces round it that lie nearly the way this one does
    const s = [0, 0, 0]; for (const a of [i - 1, i]) for (const b of [j - 1, j]) { const o = N[a]?.[b]; if (o && o[0] * m[0] + o[1] * m[1] + o[2] * m[2] > 0.80) for (let k = 0; k < 3; k++) s[k] += o[k]; }
    const l = Math.hypot(...s) || 1, key = `${i},${j},${s.map(q => Math.round(q / l * 20))}`; let at = seen.get(key); if (at === undefined) seen.set(key, at = K.raw(P[i][j], s.map(q => q / l), col, code)); return at;
  };
  for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < n - 1; j++) { const m = N[i][j], a = corner(i, j, m), b = corner(i + 1, j, m), c = corner(i + 1, j + 1, m), d = corner(i, j + 1, m); K.idx.push(a, b, c, a, c, d); }
  for (const [i, s] of [[0, -1], [P.length - 1, 1]]) { const mid = K.raw([rows[i][0] + s * 0.02, (rows[i][1] + rows[i][3]) / 2, 0], [s, 0, 0], col, code), ends = P[i].map(p => K.raw(p, [s, 0, 0], col, code)); for (let j = 0; j < n; j++) K.idx.push(mid, ends[j], ends[(j + 1) % n]); }
  K.mark(); K.face([0, 9, 0], [[rows[1][0], rows[1][1], -rows[1][4]], [rows.at(-2)[0], rows.at(-2)[1], -rows.at(-2)[4]], [rows.at(-2)[0], rows.at(-2)[1], rows.at(-2)[4]], [rows[1][0], rows[1][1], rows[1][4]]], [0.02, 0.02, 0.02]);
}
export const body = (K, kind, col, manned) => loft(K, KINDS[kind].rows, col, RIDE(KIND[kind], manned));

// a wheel: a dished disc, a rounded shoulder, the tread. What is on it (tyre wall, rim, holes, nuts, dirt) is painted by the shader. `rim`: 0 steel, 0.3 olive, 0.6 white, 0.9 red
export function rideWheel(K, u, y, v, r, w, rim = 0, n = 16) {
  const s = v < 0 ? -1 : 1, W = RIDE(KIND.wheel), ring = (rad, z, nz) => Array.from({ length: n }, (_, i) => { const t = i / n * 6.2832, c = Math.cos(t), q = Math.sin(t), l = Math.hypot(1 - Math.abs(nz), nz); return K.raw([u + c * rad, y + q * rad, v + s * z], [c * (1 - Math.abs(nz)) / l, q * (1 - Math.abs(nz)) / l, s * nz / l], [0.5 + c * rad / r / 2.2, 0.5 + q * rad / r / 2.2, rim], W); });
  const h = w / 2, hub = K.raw([u, y, v + s * h * 0.55], [0, 0, s], [0.5, 0.5, rim], W), R = [ring(r * 0.56, h * 0.62, 1), ring(r * 0.90, h, 0.85), ring(r, h * 0.62, 0.12), ring(r, -h * 0.8, 0)], back = K.raw([u, y, v - s * h * 0.8], [0, 0, -s], [0.5, 0.95, 0], W);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; K.idx.push(hub, R[0][i], R[0][j]); for (let k = 0; k < 3; k++) K.idx.push(R[k][i], R[k + 1][i], R[k + 1][j], R[k][i], R[k + 1][j], R[k][j]); if (i % 2 === 0) K.idx.push(back, R[3][i], R[3][(i + 2) % n]); }
  K.mark();
}

// ---- the shader's half
const f = x => (Number.isInteger(x) ? x + '.0' : String(x)), list = (name, pick) => `const vec4 ${name}[6] = vec4[6](${names.map(k => `vec4(${pick(KINDS[k]).map(f).join(',')})`).join(',')});\n`;
export const RIDE_PARS = `
${list('RD_A', k => [k.sill, k.head, k.lean, k.back])}${list('RD_B', k => [...k.win[0], ...k.win[1]])}${list('RD_C', k => [...k.win[2], ...k.front.slice(0, 2)])}${list('RD_D', k => k.seams)}${list('RD_E', k => [...k.wheels, k.r])}${list('RD_F', k => k.lamp)}${list('RD_G', k => k.rear)}${list('RD_H', k => k.cabin)}${list('RD_I', k => [...k.grille, k.bumper])}` + /* glsl */`
float rBox(vec2 p, vec2 lo, vec2 hi, float r) { vec2 q = abs(p - 0.5 * (lo + hi)) - 0.5 * (hi - lo) + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
// what one sees through a vehicle's glass: seats, wheel, somebody driving, dark trim, and out again through the panes on the far side. p, d: its own metres
vec3 cabinSeen(int k, vec3 p, vec3 d, float manned, vec3 dim, vec3 outside) {
  vec4 h = RD_H[k], a = RD_A[k]; float w = RD_C[k].w > 2.5 ? 1.18 : 0.90, roof = a.y + 0.10;
  float tx = (d.x > 0.0 ? h.y - p.x : h.x - p.x) / (abs(d.x) < 1e-3 ? 1e-3 : d.x), ty = (d.y > 0.0 ? roof - p.y : h.z - p.y) / (abs(d.y) < 1e-3 ? 1e-3 : d.y), tz = (d.z > 0.0 ? w - p.z : -w - p.z) / (abs(d.z) < 1e-3 ? 1e-3 : d.z);
  tx = max(tx, 0.0); ty = max(ty, 0.0); tz = max(tz, 0.0); float t = min(tx, min(ty, tz)); vec3 q = p + d * t, col = vec3(0.045, 0.043, 0.040) * dim * (d.y > 0.0 && t == ty ? 1.8 : 0.8);
  if (t < ty && q.y > a.x + 0.03 && q.y < a.y) { float post = t == tz ? smoothstep(0.07, 0.10, abs(fract((q.x - RD_D[k].y) / h.w + 0.5) - 0.5) * h.w) : smoothstep(w - 0.10, w - 0.14, abs(q.z)); col = mix(col, outside, post * (t == tx && d.x < 0.0 && a.w < 0.5 ? 0.0 : 0.62)); }
  float near = t;
  for (int i = 0; i < 4; i++) {                              // rows of seats, from the front
    float x = h.y - 0.95 - float(i) * h.w; if (x < h.x + 0.2) break; float s = (x - p.x) / (abs(d.x) < 1e-3 ? 1e-3 : d.x); if (s < 0.0 || s > near) continue;
    vec3 c = p + d * s; float z = abs(abs(c.z) - (k == 2 ? 0.66 : 0.44)), up = c.y - a.x, wide = k == 2 ? 0.40 - 0.10 * smoothstep(0.10, 0.24, up) : up < 0.15 ? 0.225 - 0.05 * smoothstep(0.05, 0.15, up) : up < 0.185 ? 0.05 : 0.13 - 0.04 * smoothstep(0.27, 0.34, up); if (z < wide && up < (k == 2 ? 0.24 : 0.34)) { near = s; col = vec3(0.062, 0.064, 0.070) * dim * (0.6 + 0.9 * smoothstep(-0.5, 0.3, up)); }
  }
  float s = (h.y - 0.72 - p.x) / (abs(d.x) < 1e-3 ? 1e-3 : d.x); vec3 c = p + d * s;
  if (manned > 0.5 && s > 0.0 && s < near + 0.25) { vec2 m = vec2(c.z + 0.44, c.y - a.x); float head = length((m - vec2(0.0, 0.26)) * vec2(1.0, 0.82)) - 0.105, chest = rBox(m, vec2(-0.21, -0.6), vec2(0.21, 0.10), 0.10); if (head < 0.0) col = (m.y > 0.29 ? vec3(0.05, 0.045, 0.04) : vec3(0.30, 0.19, 0.135)) * dim * 1.6; else if (chest < 0.0) col = vec3(0.42, 0.20, 0.03) * dim * (0.8 + 0.8 * m.y); }
  s = (h.y - 0.36 - p.x) / (abs(d.x) < 1e-3 ? 1e-3 : d.x); c = p + d * s; if (s > 0.0 && s < near) { float ring = abs(length(vec2(c.z + 0.44, (c.y - a.x + 0.06) * 1.15)) - 0.19); if (ring < 0.018) col = vec3(0.014) * dim; }
  return col;
}
`;
// (runs after the other paints: it takes its colour afresh. ride, rideAt, rideWay, rideGlow are declared in WEAR_PEEK and used once the light is known)
export const WEAR_RIDE = /* glsl */`
    if (code < -0.095 && code > -0.205) {
      float kf = -code * 100.0 - 9.75, ow = max(length(fwidth(vOwn)) * 0.7, 0.0015); int kind = int(kf); rideMan = step(0.5, fract(kf));
      // its own directions, from how its metres lie among the field's
      vec2 da = dFdx(vOwn.xz), db = dFdx(vField.xz); if (dot(da, da) < 1e-8) { da = dFdy(vOwn.xz); db = dFdy(vField.xz); }
      vec2 tw = normalize(vec2(dot(da, db), da.x * db.y - da.y * db.x) + vec2(1e-12, 0.0)), nf5 = vec2(dot(Ng.xz, uFieldAt.zw), dot(Ng.xz, vec2(-uFieldAt.w, uFieldAt.z))), rf5 = vec2(dot(rd.xz, uFieldAt.zw), dot(rd.xz, vec2(-uFieldAt.w, uFieldAt.z)));
      vec3 no = vec3(dot(tw, nf5), Ng.y, tw.x * nf5.y - tw.y * nf5.x); vec3 p = vOwn; float x = p.x, y = p.y, z = p.z, az = abs(z);
      float n1 = textureLod(uNoise, vec2(x + 0.37 * z, y * 0.8 + 0.31 * z) / 2.9 + 0.17, log2(ow * 90.0)).r, n2 = textureLod(uNoise, vec2(x * 0.8 + 0.6 * z, y + 0.45 * z) / 0.83, log2(ow * 310.0)).g, run5 = textureLod(uNoise, vec2((x + z) / 1.7, y / 19.0), log2(ow * 150.0)).g;
      vec3 earth = vec3(0.150, 0.130, 0.100); alb = vTint.rgb; gloss = 0.42;
      if (kind == 7) {                                       // a wheel: tyre wall with its rings, a rim with holes and nuts, dust in all of it
        vec2 q = (vTint.rg - 0.5) * 2.2; float r5 = length(q), rw = max(fwidth(r5), 0.004), an = atan(q.y, q.x), rimK = vTint.b, flat5 = smoothstep(0.995, 0.975, r5);      // (a wheel that turns has turned its own directions too: only its colour says where one is)
        vec3 paint = rimK < 0.15 ? vec3(0.30, 0.30, 0.295) : rimK < 0.45 ? vec3(0.090, 0.098, 0.062) : rimK < 0.75 ? vec3(0.46, 0.45, 0.42) : vec3(0.150, 0.026, 0.020);
        float rim = clamp((0.60 - r5) / rw + 0.5, 0.0, 1.0) * flat5, hole = abs(fract(an * 8.0 / 6.2832) - 0.5) * 6.2832 / 8.0 * 0.43, nut = abs(fract(an * 6.0 / 6.2832) - 0.5) * 6.2832 / 6.0 * 0.20;
        alb = vec3(0.024, 0.0235, 0.023) * (1.0 + 0.5 * smoothstep(0.012, 0.0, abs(r5 - 0.72)) + 0.6 * smoothstep(0.012, 0.0, abs(r5 - 0.93)));
        if (flat5 < 0.5) alb *= 0.55 + 0.45 * smoothstep(0.008, 0.016, abs(fract(z * 18.0) - 0.5) / 18.0);
        alb = mix(alb, paint * (0.80 + 0.35 * smoothstep(0.50, 0.58, r5)) * mix(1.0, 0.55, smoothstep(0.53, 0.50, r5) * smoothstep(0.22, 0.34, r5)), rim);
        alb = mix(alb, vec3(0.008), rim * clamp((0.075 - length(vec2(hole, r5 - 0.43))) / rw + 0.5, 0.0, 1.0));
        alb = mix(alb, paint * 0.45, rim * smoothstep(0.024 + rw, 0.024, length(vec2(nut, r5 - 0.20)))); alb = mix(alb, paint * 0.6, rim * smoothstep(0.012 + rw, 0.012, abs(r5 - 0.12)));
        alb = mix(alb, earth * (0.7 + 0.5 * n1), (0.08 + 0.34 * smoothstep(0.40, 0.75, n2)) * mix(0.8, 0.7, rim)); gloss = 0.10 + 0.16 * rim;
      } else {
        // faded and dusty on top, dull patches, thin scratches; then what is painted on
        alb *= 0.93 + 0.14 * n1; alb = mix(alb, vec3(dot(alb, vec3(0.33))) * 1.12 + 0.004, 0.10 + 0.12 * smoothstep(0.5, 0.95, no.y));
        float glass5 = 0.0, dusty = 0.0, lip5 = 0.0, side5 = smoothstep(0.45, 0.6, abs(no.z)) * step(abs(no.x), 0.6); vec2 s5 = vec2(x, y);
        if (kind > 0) {
          int k = kind - 1; vec4 A = RD_A[k], B5 = RD_B[k], C5 = RD_C[k], D5 = RD_D[k], E5 = RD_E[k], F5 = RD_F[k], G5 = RD_G[k], I5 = RD_I[k]; float wide = k == 2 || k == 3 || k == 4 ? 1.0 : 0.76, d = 9.0, ahead = step(0.30, no.x), aft = step(0.5, -no.x);
          vec3 trim = vec3(0.022, 0.022, 0.023);
          if (side5 > 0.5) {
            d = rBox(vec2(x + (y - A.x) * A.z * step(B5.x - 0.1, x) * step(0.0, x - 0.5 * (B5.x + B5.y)), y), vec2(B5.x, A.x), vec2(B5.y, A.y), 0.06); d = min(d, min(rBox(s5, vec2(B5.z, A.x), vec2(B5.w, A.y), 0.06), rBox(s5, vec2(C5.x, A.x), vec2(C5.y, A.y), 0.06)));
            if (k == 2) d = max(d, 0.028 - abs(fract((x - 0.06) / 1.42) - 0.5) * 1.42);                       // (the bus: posts)
            // doors, their handles; a fold along the flank; arches; the sill
            vec4 sx = abs(vec4(x) - D5); float seam = min(min(sx.x, sx.y), min(sx.z, sx.w)), low = I5.w * 0.62, top5 = A.y + 0.10, hd = min(rBox(vec2(x - D5.y, y), vec2(0.06, A.x - 0.17), vec2(0.24, A.x - 0.12), 0.02), rBox(vec2(x - D5.z, y), vec2(0.06, A.x - 0.17), vec2(0.24, A.x - 0.12), 0.02));
            alb *= 1.0 - 0.80 * clamp((0.008 + 0.5 * ow - seam) / ow, 0.0, 1.0) * min(1.0, 0.016 / ow) * step(low, y) * step(y, top5);
            alb = mix(alb, trim, clamp(0.5 - hd / ow, 0.0, 1.0)); alb *= 1.0 + 0.10 * smoothstep(0.03, 0.0, abs(y - A.x + 0.30)) - 0.14 * smoothstep(0.03, 0.0, abs(y - A.x + 0.345));
            vec3 wx = abs(vec3(x) - E5.xyz); float ww = min(wx.x, min(wx.y, wx.z)), arch = length(vec2(ww, y - E5.w)) - E5.w * 1.13; if (y < E5.w) arch = max(arch, ww - E5.w * 1.13);
            if (arch < 0.0) discard;                         // (an arch is a hole: one sees the wheel in it, and the dark behind)
            lip5 = clamp(0.5 - (arch - 0.040) / ow, 0.0, 1.0); alb = mix(alb, k < 2 ? trim * 1.5 : alb * 0.7, lip5); alb = mix(alb, trim * 1.4, step(y, low));
            if (k == 3 && x < 2.95) {                        // the fire engine: roller shutters, a bright band with a dark edge
              vec2 sh = vec2(fract((x + 4.92) / 1.94) * 1.94, y); float bay5 = rBox(sh, vec2(0.09, 1.42), vec2(1.85, 2.72), 0.03), slat = abs(fract(y * 11.0) - 0.5);
              alb = mix(alb, trim, clamp(0.5 - (bay5 - 0.02) / ow, 0.0, 1.0)); alb = mix(alb, vec3(0.250, 0.254, 0.258) * (0.80 + 0.30 * n2) * mix(0.90, 0.62 + 0.6 * slat, smoothstep(0.05, 0.015, ow)), clamp(0.5 - bay5 / ow, 0.0, 1.0)); alb = mix(alb, trim, clamp(0.5 - rBox(sh, vec2(0.75, 1.46), vec2(1.2, 1.50), 0.01) / ow, 0.0, 1.0));
            }
            if (k == 3) { float band = clamp(0.5 - (abs(y - 1.20) - 0.13) / ow, 0.0, 1.0) * step(0.0, arch - 0.05); alb = mix(alb, mix(vec3(0.44, 0.45, 0.06), vec3(0.42, 0.42, 0.40), step(0.10, abs(y - 1.20))), band * 0.9); }
            if (k == 2) alb = mix(alb, vec3(0.055, 0.080, 0.130), 0.92 * clamp(0.5 - (abs(y - 1.08) - 0.14) / ow, 0.0, 1.0) * step(0.0, arch - 0.05));
            dusty = 0.65 * smoothstep(0.30, 0.0, arch) + 0.5 * smoothstep(1.2, 0.0, abs(E5.x - x - E5.w * 1.9)) * smoothstep(1.0, 0.3, y);
          } else if (ahead > 0.5) {
            vec2 q = vec2(z, y); d = rBox(q, vec2(-wide, C5.z), vec2(wide, C5.w), 0.09);
            float g = rBox(q, vec2(-I5.x, I5.y), vec2(I5.x, I5.z), 0.03), l5 = rBox(vec2(az, y), F5.xz, F5.yw, 0.05);
            alb = mix(alb, trim, max(step(y, I5.w), clamp(0.5 - (g - 0.02) / ow, 0.0, 1.0))); alb = mix(alb, vec3(0.05), clamp(0.5 - g / ow, 0.0, 1.0) * step(0.5, fract(y * 26.0)) * smoothstep(0.03, 0.01, ow));
            alb = mix(alb, trim, clamp(0.5 - (l5 - 0.018) / ow, 0.0, 1.0)); vec2 lc = vec2(az, y) - 0.5 * (F5.xz + F5.yw); float bowl = length(lc), in5 = clamp(0.5 - l5 / ow, 0.0, 1.0);
            alb = mix(alb, mix(vec3(0.62, 0.62, 0.60), vec3(0.16, 0.165, 0.17), smoothstep(0.02, 0.075, bowl) * smoothstep(0.10, 0.075, bowl)) * (0.7 + 0.5 * n2), in5); if (az > F5.y - 0.07) alb = mix(alb, vec3(0.50, 0.20, 0.02), in5); gloss = mix(gloss, 0.9, in5);
            rideGlow = vec3(1.0, 0.90, 0.72) * in5 * (0.12 + 1.6 * smoothstep(0.09, 0.02, bowl)) * step(az, F5.y - 0.07);
            float pl = rBox(q, vec2(-0.26, I5.w - 0.16), vec2(0.26, I5.w - 0.05), 0.01); alb = mix(alb, vec3(0.42, 0.42, 0.39) * (1.0 - 0.75 * step(abs(y - I5.w + 0.105), 0.032) * step(0.45, cast1(floor(vec2(z * 27.0, 3.0)))) * smoothstep(0.02, 0.008, ow)), clamp(0.5 - pl / ow, 0.0, 1.0));
          } else if (aft > 0.5) {
            vec2 q = vec2(z, y); if (A.w > 0.5 && k != 1 || k == 1 && x > -1.0) d = rBox(q, vec2(-wide * 0.86, A.x + 0.06), vec2(wide * 0.86, A.y - 0.04), 0.07);
            float l5 = rBox(vec2(az, y), G5.xz, G5.yw, 0.03), in5 = clamp(0.5 - l5 / ow, 0.0, 1.0), up5 = (y - G5.z) / (G5.w - G5.z); vec3 lens = up5 > 0.66 ? vec3(0.42, 0.018, 0.012) : up5 > 0.36 ? vec3(0.46, 0.17, 0.015) : vec3(0.40, 0.022, 0.016);
            alb = mix(alb, lens * (0.7 + 0.5 * step(0.5, fract(y * 60.0)) * smoothstep(0.012, 0.006, ow)), in5); gloss = mix(gloss, 0.8, in5); rideGlow = vec3(0.9, 0.05, 0.02) * in5 * step(0.66, up5) * 0.8;
            alb = mix(alb, trim, step(y, I5.w) * (1.0 - in5)); if (k == 0 || k == 3) alb *= 1.0 - 0.75 * clamp((0.008 + 0.5 * ow - az) / ow, 0.0, 1.0) * step(I5.w, y);
            float pl = rBox(q, vec2(-0.26, I5.w + 0.03), vec2(0.26, I5.w + 0.14), 0.01); alb = mix(alb, vec3(0.42, 0.42, 0.39) * (1.0 - 0.75 * step(abs(y - I5.w - 0.085), 0.032) * step(0.45, cast1(floor(vec2(z * 27.0, 5.0)))) * smoothstep(0.02, 0.008, ow)), clamp(0.5 - pl / ow, 0.0, 1.0)); dusty = 0.45;
          } else if (k == 1 && no.y > 0.8 && x < -0.84) {    // the pickup's bed: a box one looks down into
            float open5 = rBox(vec2(x, z), vec2(-2.50, -0.78), vec2(-0.86, 0.78), 0.05), in5 = clamp(0.5 - open5 / ow, 0.0, 1.0);
            vec3 dn = vec3(dot(tw, rf5), min(rd.y, -0.02), tw.x * rf5.y - tw.y * rf5.x); float tb = min(0.46 / -dn.y, min((dn.x > 0.0 ? -0.86 - x : -2.50 - x) / (abs(dn.x) < 1e-3 ? 1e-3 : dn.x), (dn.z > 0.0 ? 0.78 - z : -0.78 - z) / (abs(dn.z) < 1e-3 ? 1e-3 : dn.z))); vec3 h5 = p + dn * tb; float deep5 = (p.y - h5.y) / 0.46;
            alb = mix(alb, mix(vec3(0.050, 0.050, 0.048), earth * 0.55, smoothstep(0.4, 0.7, n1)) * (1.0 - 0.6 * deep5 * smoothstep(0.35, 0.0, min(min(h5.x + 2.5, -0.86 - h5.x), 0.78 - abs(h5.z)))) * (deep5 > 0.99 ? 0.75 + 0.25 * step(0.35, fract(h5.z * 7.0)) : 0.9), in5); gloss *= 1.0 - in5;
          }
          glass5 = clamp(0.5 - d / ow, 0.0, 1.0); alb = mix(alb, trim, clamp(0.5 - (d - 0.03) / ow, 0.0, 1.0));
          if (glass5 > 0.0) {                                // dust on the panes, but where the wipers go
            float swept = ahead * smoothstep(0.02, -0.02, length(vec2(mod(z + wide, wide) - 0.35 * wide, y - C5.z + 0.08)) - 0.85 * wide * 0.72), film = (0.05 + 0.12 * smoothstep(0.35, 0.8, n2 + 0.25 * run5) + 0.25 * smoothstep(0.10, 0.0, -d)) * (1.0 - 0.75 * swept) * (1.0 - 0.8 * uWetGround);      // (rain washes them)
            alb = mix(alb, earth * 1.1, glass5 * film); ride = glass5 * (1.0 - film); rideK = k; rideAt = p; rideWay = normalize(vec3(dot(tw, rf5), rd.y, tw.x * rf5.y - tw.y * rf5.x)); gloss = mix(gloss, 1.0 - 0.6 * film, glass5);
          }
          dusty *= (1.0 - glass5) * (1.0 - 0.6 * lip5);
          if (dot(Ng, rd) > 0.02) { alb = vec3(0.006); gloss = 0.0; glass5 = 1.0; ride = 0.0; rideGlow = vec3(0.0); }      // (the inside of the far flank, through an arch)
        } else {                                             // plain paint: sheets riveted side by side, rain run down them, grease where hands and hoses go
          float flank = 1.0 - smoothstep(0.55, 0.8, abs(no.y)), lie5 = abs(no.z) > abs(no.x) ? x : z; vec2 g5 = vec2(lie5 / 0.92 + 0.5, y / 0.71 + 0.12), id5 = floor(g5), e5 = (0.5 - abs(fract(g5) - 0.5)) * vec2(0.92, 0.71);
          float near5 = 1.0 - smoothstep(0.008, 0.03, ow), rivet = smoothstep(0.012, 0.006, length(vec2(min(e5.x, e5.y) - 0.035, (0.5 - abs(fract((e5.x < e5.y ? y : lie5) / 0.115) - 0.5)) * 0.115)));
          alb *= 1.0 + flank * (0.12 * (cast1(id5 + 3.0) - 0.5) - 0.55 * clamp((0.006 + 0.5 * ow - min(e5.x, e5.y)) / ow, 0.0, 1.0) * min(1.0, 0.012 / ow) - 0.35 * near5 * rivet);
          alb *= 1.0 - 0.22 * smoothstep(0.50, 0.74, run5) * smoothstep(0.35, 0.65, n1) * smoothstep(0.9, 0.3, abs(no.y)); alb = mix(alb, vec3(0.060, 0.050, 0.038), 0.34 * smoothstep(0.50, 0.74, run5 * 0.65 + n2 * 0.35));
        }
        // earth thrown up by the wheels, soot and dust that lie; chips to the metal
        float foot5 = smoothstep(1.05, 0.25, y + 0.35 * (n1 - 0.5)); alb = mix(alb, earth * (0.75 + 0.5 * n1), (1.0 - glass5) * clamp(foot5 * (0.30 + 0.45 * n2) + dusty * (0.25 + 0.55 * n2) * smoothstep(1.7, 0.5, y) + 0.26 * smoothstep(0.7, 1.0, no.y) * n1, 0.0, 0.80));
        float chip5 = smoothstep(0.725, 0.75, n2) * smoothstep(0.03, 0.008, ow) * (1.0 - glass5); alb = mix(alb, vec3(0.11, 0.085, 0.070), 0.8 * chip5); gloss *= 1.0 - 0.55 * clamp(foot5 + dusty, 0.0, 1.0) * (1.0 - glass5);
      }
    }
`;
export const RIDE_PEEK = 'float ride = 0.0, rideMan = 0.0; int rideK = 0; vec3 rideAt = vec3(0.0), rideWay = vec3(0.0, 0.0, 1.0), rideGlow = vec3(0.0);';
export const RIDE_LOOK_IN = /* glsl */`
#ifdef MOVES
  if (ride > 0.0) { vec3 far5 = rd.y > 0.0 ? skyLut(normalize(vec3(rd.x, rd.y + 0.03, rd.z))) * 0.8 * hillIn(rd) : amb * 0.16 + sunE * max(uSunDir.y, 0.0) * 0.06; col = mix(col, cabinSeen(rideK, rideAt, rideWay, rideMan, amb * 0.55 + sunE * sun * 0.02 + (rideK == 2 ? vec3(1.0, 0.86, 0.60) * uLamps * 0.13 * rideMan : vec3(0.0)), far5), ride); }
  col += rideGlow * uLamps * 0.24 * (0.18 + 0.82 * rideMan);      // (one that stands has its small lamps on at most)
#endif
`;
