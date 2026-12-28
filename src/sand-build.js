// A small builder for what the third act brings that nobody else has: plates, boxes, tubes and bodies of rings, each corner with its colour, a little darker below and at the
// foot. Everything as plain triangles (no index), in the attributes the fight's own instanced shapes have. (src/sites.js has a larger one of its own.)
import * as THREE from 'three';

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ');
export class SandBuild {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.tag = []; this.now = 0; this.M = null; this.dirt = 0; }
  // everything made from here on stands at (x, y, z), turned (h about y, p about x, r about z); at() with nothing: as it is
  at(x, y, z, h = 0, p = 0, r = 0) { this.M = x == null ? null : new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), _q.setFromEuler(_e.set(p, h, r)).clone(), new THREE.Vector3(1, 1, 1)); return this; }
  _v(p, n, c, l) { _a.fromArray(p); _b.fromArray(n); if (this.M) { _a.applyMatrix4(this.M); _b.transformDirection(this.M); } this.pos.push(_a.x, _a.y, _a.z); this.nor.push(_b.x, _b.y, _b.z); const k = l * (this.dirt ? 1 - this.dirt * Math.max(0, 1 - _a.y / 9) * 0.5 : 1); this.col.push(c[0] * k, c[1] * k, c[2] * k); this.tag.push(this.now); }
  // corners anticlockwise from outside; lit: how light (a number, or one a corner)
  face(P, col, lit = 1, N = null) {
    if (!N) { _a.fromArray(P[1]).sub(_c.fromArray(P[0])); _b.fromArray(P[2]).sub(_c); N = _a.cross(_b).normalize().toArray(); }
    const l = i => (typeof lit === 'number' ? lit : lit[i]), n = i => (Array.isArray(N[0]) ? N[i] : N);
    for (let i = 1; i < P.length - 1; i++) { this._v(P[0], n(0), col, l(0)); this._v(P[i], n(i), col, l(i)); this._v(P[i + 1], n(i + 1), col, l(i + 1)); } return this;
  }
  // a box standing on y: w (x), h, l (z); tight: how much its top is drawn in: a number, or [x, front, back]; lid: another colour on top; under: its underside too
  box(x, y, z, w, h, l, col, tight = 0, lid = null, under = false) {
    const [t, f, b] = typeof tight === 'number' ? [tight, tight, tight] : tight, a = w / 2, c = l / 2;
    const L = [[x - a, y, z - c], [x + a, y, z - c], [x + a, y, z + c], [x - a, y, z + c]], H = [[x - a + t, y + h, z - c + f], [x + a - t, y + h, z - c + f], [x + a - t, y + h, z + c - b], [x - a + t, y + h, z + c - b]];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.face([L[j], L[i], H[i], H[j]], col, [0.72, 0.72, 1, 1]); }
    this.face([H[3], H[2], H[1], H[0]], lid ?? col, 1.1); if (under) this.face([L[0], L[1], L[2], L[3]], col, 0.45); return this;
  }
  // a round bar from a to b
  tube(a, b, r0, r1, col, n = 8, ends = 0, cap = null) {
    const d = _a.fromArray(b).sub(_b.fromArray(a)).normalize().clone(), u = new THREE.Vector3(Math.abs(d.y) > 0.9 ? 1 : 0, Math.abs(d.y) > 0.9 ? 0 : 1, 0).cross(d).normalize(), v = d.clone().cross(u);
    const ring = (p, r, k) => { const t = k / n * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), m = [u.x * c + v.x * s, u.y * c + v.y * s, u.z * c + v.z * s]; return [[p[0] + m[0] * r, p[1] + m[1] * r, p[2] + m[2] * r], m]; };
    for (let k = 0; k < n; k++) { const [p, pn] = ring(a, r0, k), [q, qn] = ring(a, r0, k + 1), [s, sn] = ring(b, r1, k), [t, tn] = ring(b, r1, k + 1); this.face([p, q, t, s], col, [pn, qn, tn, sn].map(m => 0.84 + 0.18 * m[1]), [pn, qn, tn, sn]); }
    if (ends) this.face(Array.from({ length: n }, (_, k) => ring(b, r1, k)[0]), cap ?? col); if (ends > 1) this.face(Array.from({ length: n }, (_, k) => ring(a, r0, n - k)[0]), cap ?? col, 0.6); return this;
  }
  bar(a, b, r, col) { return this.tube(a, b, r, r, col, r < 0.2 ? 3 : 4); }
  // a body along z from rings: [z, half width, half height, y of its middle]; n round; tint(k (0..1 round, 0 the right side, 0.25 the top), i) => colour
  body(R, n, tint, close = 3) {
    const P = R.map(([z, w, h, y]) => Array.from({ length: n }, (_, k) => { const t = k / n * Math.PI * 2; return [Math.cos(t) * w, y + Math.sin(t) * h, z]; }));
    const N = R.map((r, i) => Array.from({ length: n }, (_, k) => { const t = k / n * Math.PI * 2, p = R[Math.max(0, i - 1)], q = R[Math.min(R.length - 1, i + 1)], dz = q[0] - p[0] || 1, sl = -((q[1] + q[2]) - (p[1] + p[2])) / 2 / dz; return _a.set(Math.cos(t) / Math.max(r[1], 0.05), Math.sin(t) / Math.max(r[2], 0.05), 0).normalize().setZ(sl).normalize().toArray(); }));
    for (let i = 0; i < R.length - 1; i++) for (let k = 0; k < n; k++) { const j = (k + 1) % n; this.face([P[i][k], P[i][j], P[i + 1][j], P[i + 1][k]], tint((k + 0.5) / n, i), 1, [N[i][k], N[i][j], N[i + 1][j], N[i + 1][k]]); }
    if (close & 1) this.face(P[0].slice().reverse(), tint(0, 0), 0.9); if (close & 2) this.face(P.at(-1), tint(0, R.length - 2), 0.9); return this;
  }
  // a wing or a fin: from root to tip, each { at: [x, y, z] of the leading edge, chord (toward +z), thick }; the two skins and the tip. up: which way it is thick
  wing(a, b, col, low = col, up = [0, 1, 0]) {
    const prof = [[0, 0], [0.12, 0.5], [0.45, 0.62], [1, 0.06]], pts = (s, q) => prof.map(([u, h]) => [s.at[0] + up[0] * h * s.thick * q, s.at[1] + up[1] * h * s.thick * q, s.at[2] + u * s.chord]);
    const A = [pts(a, 1), pts(a, -1)], B = [pts(b, 1), pts(b, -1)], side = (b.at[0] - a.at[0]) * up[1] - (b.at[1] - a.at[1]) * up[0] > 0;
    for (let i = 0; i < prof.length - 1; i++) { const t = [A[0][i], A[0][i + 1], B[0][i + 1], B[0][i]], u = [A[1][i + 1], A[1][i], B[1][i], B[1][i + 1]]; this.face(side ? t : t.reverse(), col, 1); this.face(side ? u : u.reverse(), low, 0.8); }
    const tip = [...B[0], ...B[1].slice(1, -1).reverse()]; this.face(side ? tip.reverse() : tip, col); return this;
  }
  get triangles() { return this.pos.length / 9; }
  // tags: true gives each corner [its part, how much it glows] as src/fortress-look.js wants them
  geometry(tags = false) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.nor), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.col), 3));
    if (tags) { const T = new Float32Array(this.tag.length * 2); this.tag.forEach((t, i) => { T[i * 2] = Array.isArray(t) ? t[0] : t; T[i * 2 + 1] = Array.isArray(t) ? t[1] : 0; }); g.setAttribute('aTag', new THREE.BufferAttribute(T, 2)); }
    g.computeBoundingSphere(); return g;
  }
}
