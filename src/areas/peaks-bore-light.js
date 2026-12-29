// The dark of the tunnels (LAND): eighty metres in no daylight falls on him any more, only the lamps' (RAIL's peaks-rail-bore.js draws those, the lining and the hall). His own shadow and smoke as in the hall behind the Long Veil (delta-cave-rock.js).
// Here too: `game.scenery.cave`, what the page asks of a hole in a mountain (is the rock before him one he can fly into: main.js; is he in it).
import { castBig } from '../moment.js';
import { game } from '../game.js';
import { bore, wayIn, clear } from './peaks-bore.js';
import { MID, wrap } from './heights.js';
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function build(kit) {
  let was = null, dark = false, env = 0, set = 0, lid = 0; const at = [0, 0]; const smoke = () => { const F = game.jet?.far; return F?.uSmokeSun ? F : null; };
  const out = () => { const F = smoke(); if (was && F) { F.uSmokeSun.value.copy(was[0]); F.uSmokeSky.value.copy(was[1]); } was = null; if (dark) castBig(null); dark = false; };
  // the sky that his skin mirrors is not there in a tunnel (he shone in the dark like a lamp; a quarter of it stays, for the lamps along the wall), nor under a lid of cloud, where a fifth of it is gone: the lid is grey, and nothing under him is bright (round 38). Whoever changes the sky
  // meanwhile sets a new one: that is dimmed then
  const mirror = k => { const S = game.jet?.scene; if (!S || game.jet.studio) return; if (k > 0.002) { if (S.environmentIntensity !== set) env = S.environmentIntensity; set = S.environmentIntensity = env * (1 - k) + 1e-6; } else if (set) { if (S.environmentIntensity === set) S.environmentIntensity = env; set = 0; } };
  const lidOver = P => { const F = game.world?.field, C = F?.uCloudSea?.value, w = game.world?.weather; if (!P || !C || C.w < 0.5 || P.y > C.y + 10 || !w?.texture?.image?.data) return 0; const D = F.uDrift?.value, M = w.N - 1, i = Math.floor((P.x - (D?.x ?? 0)) / 128) & M, j = Math.floor((P.z - (D?.y ?? 0)) / 128) & M; return (C.z < 0 ? 0.20 : 0.4 * C.z) * smooth(0.05, 0.75, w.texture.image.data[(j * w.N + i) * 4] / 255) * smooth(C.y + 10, C.y - 130, P.y); };
  kit.each(() => {
    const k = bore.inside ? bore.deep : 0; { const P = game.flight?.pos, to = lidOver(P); lid += (to - lid) * (P && Math.abs(P.x - at[0]) + Math.abs(P.z - at[1]) > 900 ? 1 : 0.05); if (P) { at[0] = P.x; at[1] = P.z; } } mirror(1 - (1 - 0.76 * (k > 0.01 ? k : 0)) * (1 - lid)); if (k <= 0.01) { if (dark) out(); return; }
    const F = smoke(), P = game.flight?.pos; if (!P) return; if (!dark && F) was = [F.uSmokeSun.value.clone(), F.uSmokeSky.value.clone()]; dark = true;
    if (F && was) { F.uSmokeSun.value.copy(was[0]).multiplyScalar(1 - 0.95 * k); const q = F.uSmokeSky.value.copy(was[1]).multiplyScalar(1 - 0.9 * k); q.x += k * 0.20; q.y += k * 0.135; q.z += k * 0.080; }
    castBig({ x: P.x, y: P.y - bore.up + bore.t.h + 200, z: P.z, dx: 1, dz: 0, long: 1500, wide: 1500, high: 95, k: 0.97 * k });
  });
  kit.later(() => { out(); mirror(0); bore.inside = false; bore.t = bore.id = null; bore.deep = 0; });
  kit.scenery.cave = { ahead: (p, f) => bore.inside || wayIn(wrap(p.x - MID), p.y, wrap(p.z - MID), f), clear: (x, y, z) => clear(wrap(x - MID), y, wrap(z - MID)), get inside() { return bore.inside; }, get s() { return bore.s; }, get deep() { return bore.deep; }, bore };
}
