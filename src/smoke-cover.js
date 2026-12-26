// What stands behind a column of smoke is hidden by it (FIRE, round 19). Smoke is drawn without depth, kind by kind: the columns first, then trails, then puffs and
// fire; so a missile's white trail a mile behind a black column was drawn across it. Here every corner of a trail or a puff asks the three great bodies of smoke nearest the
// eye whether one of them stands between: a few sums a corner, none a point. src/smoke-body.js says each frame which three (`cover`), src/effects.js asks.
import { Vector4 } from 'three';
export const COVERS = 3;
const four = () => Array.from({ length: COVERS }, () => new Vector4());
// uCovAt: its foot, how high it climbs. uCovGo: how far the wind has taken what leaves it (x, z) by the end, half its width at the foot, what it gains. uCovHow: how much of it there is (0: none, nor any after it), from where to where along it
export const COVER = { uCovAt: { value: four() }, uCovGo: { value: four() }, uCovHow: { value: four() } };
export const COVER_PARS = /* glsl */`
uniform vec4 uCovAt[${COVERS}], uCovGo[${COVERS}], uCovHow[${COVERS}];
float uncovered(vec3 p) {
  float left = 1.0; if (uCovHow[0].x <= 0.0) return left;
  vec3 d = p - cameraPosition; float L = max(dot(d.xz, d.xz), 1.0), l = sqrt(L);
  for (int i = 0; i < ${COVERS}; i++) {
    vec4 A = uCovAt[i], G = uCovGo[i], H = uCovHow[i]; if (H.x <= 0.0) break;
    // where the look passes it: it leans, so that hangs on the height and the height on that; twice over is near enough
    float u = 0.3, s = 0.0, y = 0.0; vec2 c = vec2(0.0);
    for (int k = 0; k < 3; k++) { c = A.xz + G.xy * u * (0.55 + 1.05 * u) - cameraPosition.xz; s = dot(c, d.xz) / L; y = (cameraPosition.y + d.y * s - A.y) / A.w; if (k < 2) u = 1.0 - pow(1.0 - clamp(y, 0.0, 0.99), 0.645); }
    float w = (G.z * 0.8 + G.w * pow(u, 0.72)), off = abs(c.x * d.z - c.y * d.x) / l, gap = l * (1.0 - s) / w;
    left *= 1.0 - H.x * (1.0 - smoothstep(0.55, 0.95, off / w)) * smoothstep(0.9, 1.9, gap) * clamp((s * l / w - 0.8) * 0.8, 0.0, 1.0) * (1.0 - 0.8 * u * u) * smoothstep(0.0, 0.04, y) * (1.0 - smoothstep(0.86, 0.98, y)) * smoothstep(H.y - 0.04, H.y + 0.04, u) * (1.0 - smoothstep(H.z - 0.10, H.z, u));
  }
  return left;
}`;
