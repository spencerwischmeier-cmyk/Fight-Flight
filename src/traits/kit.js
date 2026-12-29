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
