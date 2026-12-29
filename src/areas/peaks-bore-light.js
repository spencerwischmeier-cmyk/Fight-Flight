// The dark of the tunnels (LAND): eighty metres in no daylight falls on him any more, only the lamps' (RAIL's peaks-rail-bore.js draws those, the lining and the hall). His own shadow and smoke as in the hall behind the Long Veil (delta-cave-rock.js).
// Here too: `game.scenery.cave`, what the page asks of a hole in a mountain (is the rock before him one he can fly into: main.js; is he in it).
import { castBig } from '../moment.js';
import { game } from '../game.js';
import { bore, wayIn, clear } from './peaks-bore.js';
import { MID, wrap } from './heights.js';
export function build(kit) {
  let was = null, dark = false, env = 0, set = 0; const smoke = () => { const F = game.jet?.far; return F?.uSmokeSun ? F : null; };
  const out = () => { const F = smoke(); if (was && F) { F.uSmokeSun.value.copy(was[0]); F.uSmokeSky.value.copy(was[1]); } was = null; if (dark) castBig(null); dark = false; const S = game.jet?.scene; if (set && S && S.environmentIntensity === set) S.environmentIntensity = env; set = 0; };
  kit.each(() => {
    const k = bore.inside ? bore.deep : 0; if (k <= 0.01) { if (dark) out(); return; }
    const F = smoke(), P = game.flight?.pos; if (!P) return; if (!dark && F) was = [F.uSmokeSun.value.clone(), F.uSmokeSky.value.clone()]; dark = true;
    if (F && was) { F.uSmokeSun.value.copy(was[0]).multiplyScalar(1 - 0.95 * k); const q = F.uSmokeSky.value.copy(was[1]).multiplyScalar(1 - 0.9 * k); q.x += k * 0.20; q.y += k * 0.135; q.z += k * 0.080; }
    // (and the sky that his skin mirrors is not there either: he shone in the dark like a lamp. A quarter of it stays, for the lamps along the wall. Whoever changes the sky meanwhile sets a new one: that is dimmed then)
    const S = game.jet?.scene; if (S && !game.jet.studio) { if (S.environmentIntensity !== set) env = S.environmentIntensity; set = S.environmentIntensity = env * (1 - 0.76 * k) + 1e-6; }
    castBig({ x: P.x, y: P.y - bore.up + bore.t.h + 200, z: P.z, dx: 1, dz: 0, long: 1500, wide: 1500, high: 95, k: 0.97 * k });
  });
  kit.later(() => { out(); bore.inside = false; bore.t = bore.id = null; bore.deep = 0; });
  kit.scenery.cave = { ahead: (p, f) => bore.inside || wayIn(wrap(p.x - MID), p.y, wrap(p.z - MID), f), clear: (x, y, z) => clear(wrap(x - MID), y, wrap(z - MID)), get inside() { return bore.inside; }, get s() { return bore.s; }, get deep() { return bore.deep; }, bore };
}
