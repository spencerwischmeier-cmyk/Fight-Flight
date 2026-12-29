// What several traits need: hurting whatever lies in a ball or along a line, and light laid into the fight's own sprites.
import * as THREE from 'three';
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const UP = new THREE.Vector3(0, 1, 0);
const _a = new THREE.Vector3(), _b = new THREE.Vector3();
// How far (metres) something that can be hit is from a place: a ship is a line along its hull, anything else its middle less its size.
export const farFrom = (C, e, p) => (e.ship && !e.site && !e.fort ? Math.max(0, Math.sqrt(C._hullDist2(e, p)) - 14) : Math.max(0, e.pos.distanceTo(p) - (e.site ? e.k.radius ?? 20 : 8 * (e.size || 1))));
// Damage, to one. A part of a great ship or a boss, and an ace of a duel, never lose more than `most` of their whole armour at a blow (left out, half): no trait skips a fight.
export function blow(C, e, damage, how = 'missile', most = 0.5) {
  if (!e.alive || e.truce) return false;
  if (e.fort || e.ace) damage = Math.min(damage, e.maxHp * most);
  C._hitEnemy(e, damage, how); return true;
}
// Everything within `r` metres of p: `damage` in the middle, a third of it at the edge. o: { how, most, only(e), full } (full: metres in which all of it is felt). How many were hit.
export function strike(C, p, r, damage, o = {}) {
  let n = 0; const full = o.full ?? r * 0.3;
  for (let i = 0, E = C.enemies; i < E.length; i++) { const e = E[i]; if (!e.alive || (o.only && !o.only(e))) continue; const d = farFrom(C, e, p); if (d > r) continue; if (blow(C, e, damage * (d <= full ? 1 : 1 - 0.67 * (d - full) / Math.max(r - full, 1)), o.how, o.most)) n++; }
  return n;
}
// Everything that a line from p along dir (one metre long) for `reach` metres passes within `wide` metres of, the nearest first, into `out`
export function along(C, p, dir, reach, wide, out = []) {
  out.length = 0;
  for (let i = 0, E = C.enemies; i < E.length; i++) { const e = E[i]; if (!e.alive || e.truce) continue; const u = clamp(_a.subVectors(e.pos, p).dot(dir), 0, reach); _b.copy(p).addScaledVector(dir, u); if (u > 0 && farFrom(C, e, _b) <= wide) { e.spScore = u; out.push(e); } }
  return out.sort((x, y) => x.spScore - y.spScore);
}
// Is there land on the way from p along dir? The metres to it, or `reach`.
export function landOn(C, p, dir, reach) { const G = C.ground; if (G) for (let u = 40; u < reach; u += 40) if (p.y + dir.y * u < Math.max(0, G(p.x + dir.x * u, p.z + dir.z * u, p.y + dir.y * u))) return u; return reach; }
// A line of light from a to b, in n soft lengths (sprites of the fight's own; w: half its width in metres; never thinner than a dot of the picture)
export function ray(S, a, b, w, r, g, bl, n = 6) {
  _a.subVectors(b, a).multiplyScalar(0.5 / n); const cam = S;
  for (let i = 0; i < n; i++) { _b.copy(a).addScaledVector(_a, 2 * i + 1); const d = Math.hypot(_b.x - cam.ex, _b.y - cam.ey, _b.z - cam.ez) || 1; S.add(_b, Math.max(w, d * 0.0011), r, g, bl, 0, 0, 0); S.streak(_a.x * 1.25, _a.y * 1.25, _a.z * 1.25); }
}
// The chosen target if it is within reach, else the nearest enemy that flies (or anything, with `all`)
export function nearest(C, p, reach, all = false) {
  let best = null, least = reach * reach; const t = C.target; if (t?.alive && !t.truce && (all || !t.ship) && t.pos.distanceToSquared(p) < least) return t;
  for (let i = 0, E = C.enemies; i < E.length; i++) { const e = E[i]; if (!e.alive || e.truce || (e.ship && !all)) continue; const d = e.pos.distanceToSquared(p); if (d < least) { least = d; best = e; } }
  return best;
}
// The small ones thrown about: for `secs` seconds one tumbles, and neither aims nor fires. (T.tumbling: who does; kept by `Tumble`, which a trait makes one of.)
export class Tumble {
  constructor(C) { this.C = C; this.list = []; this.q = new THREE.Quaternion(); this.z = new THREE.Vector3(0.3, 0.1, 1).normalize(); }
  clear() { this.list.length = 0; }
  add(e, secs) { if (!e.alive || e.ship || e.fort || e.ace || (e.size || 1) > 1.6) return false; const t = this.list.find(x => x.e === e); if (t) t.t = Math.max(t.t, secs); else this.list.push({ e, t: secs, a: 0, s: Math.random() < 0.5 ? -1 : 1 }); this.C.overshot?.(e); e.force = ''; e.cooldown = Math.max(e.cooldown, secs + 2); return true; }
  tick(dt) { for (let i = this.list.length - 1; i >= 0; i--) { const x = this.list[i]; x.t -= dt; x.a += dt * 9 * x.s * clamp(x.t, 0.15, 1); if (x.t <= 0 || !x.e.alive) { this.list.splice(i, 1); continue; } x.e.quat.multiply(this.q.setFromAxisAngle(this.z, x.a)); x.e.pos.y -= 26 * dt; } }
}
// A small thing made of flat plates, in its own colours: tri(a, b, c, colour) and quad(...), then geometry(). For what flies beside or falls from an aircraft (the fight's own material for enemy aircraft: C._many).
export class Plates {
  constructor() { this.p = []; this.n = []; this.c = []; }
  tri(a, b, c, col) { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; for (const q of [a, b, c]) { this.p.push(...q); this.n.push(n[0] / l, n[1] / l, n[2] / l); this.c.push(...col); } return this; }
  quad(a, b, c, d, col) { return this.tri(a, b, c, col).tri(a, c, d, col); }
  both(a, b, c, d, col) { return this.quad(a, b, c, d, col).quad(d, c, b, a, col); }
  // a round body along z: rows of [z, radius, colour], `n` sides, smooth
  body(rows, n = 8, ky = 1, y0 = 0) {
    for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k < n; k++) {
      const [z0, r0, c0] = rows[i], [z1, r1, c1] = rows[i + 1], P = (z, r, j) => { const a = j / n * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r * ky + y0, z]; }, N = j => { const a = j / n * Math.PI * 2, s = (r0 - r1) / Math.max(1e-3, z1 - z0), l = Math.hypot(1, s); return [Math.cos(a) / l, Math.sin(a) / l, s / l]; };
      for (const [z, r, j, c] of [[z0, r0, k, c0], [z1, r1, k + 1, c0], [z1, r1, k, c0], [z0, r0, k, c0], [z0, r0, k + 1, c0], [z1, r1, k + 1, c0]]) { this.p.push(...P(z, r, j)); this.n.push(...N(j)); this.c.push(...(c ?? c1)); }
    }
    return this;
  }
  geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); return g; }
}
// One instanced mesh of it in the fight's own material (one draw, and only while something of it is in the sky), hidden, in the scene
export function flock(T, geo, n) { const m = T.C._many(geo, n); m.userData.trait = true; m.castShadow = false; m.name = 'trait'; T.scene?.add(m); return m; }
// His own aircraft made of light: the far shape of it (the one a wingman in it wears), bright at its edges and nearly nothing in its middle. (color; core, edge: how much light in the middle, at the edges)
export class Shell {
  constructor(T, color, core = 0.012, edge = 0.62) {
    this.T = T; this.shape = null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -8, -5, 0, 5, 5, 0, 5, 0, 0, -8, 0, 0.6, 6, -5, 0, 5, 0, 0, -8, 5, 0, 5, 0, 0.6, 6], 3)); g.computeVertexNormals();
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uK: { value: 0 }, uTint: { value: new THREE.Vector3(...color) }, uCore: { value: core }, uEdge: { value: edge } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec3 vN, vV; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -p.xyz; gl_Position = projectionMatrix * p; }',
      fragmentShader: 'uniform float uK, uCore, uEdge; uniform vec3 uTint; varying vec3 vN, vV; void main() { float e = 1.0 - abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(uTint * (uCore + uEdge * e * e * e) * uK, 1.0); }' }));
    Object.assign(this.mesh, { name: 'trait', visible: false, frustumCulled: false, renderOrder: 7 }); this.mesh.userData.trait = true; this.first = g; T.scene?.add(this.mesh);
  }
  dress() { const T = this.T, id = T.game.jet?.airframeId ?? T.game.progress?.flying?.id; if (!id || this.shape === id) return; let F = null; try { F = T.C._friendKind?.(id); } catch (e) { /* the dart does */ } if (F?.mesh?.geometry?.attributes?.position) { this.mesh.geometry = F.mesh.geometry; this.shape = id; } }
  put(pos, quat, k) { const m = this.mesh; m.visible = k > 0.01; if (!m.visible) return; m.position.copy(pos); m.quaternion.copy(quat); m.material.uniforms.uK.value = k; }
  off() { this.mesh.visible = false; }
  gone() { this.mesh.removeFromParent(); this.mesh.material.dispose(); this.first.dispose(); }
}
