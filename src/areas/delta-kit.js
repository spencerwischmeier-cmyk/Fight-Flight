// The desert's shapes (desert-kit.js) for the Thousand Mouths: the same, but everything is darker by a third and a little greener below: what stands here is wet, old and overgrown, and the light between green walls is weak.
import { shapes as dry, dice, RUST, STEEL, DARK, CONCRETE } from './desert-kit.js';
export { dice, RUST, STEEL, DARK, CONCRETE };
export function shapes(kit, k = 0.62) {
  const T = dry(kit), done = T.done; T.done = (...a) => { const t = T.B.tint, e = [k * 0.98, k, k * 0.93]; for (let i = 0; i < t.length; i += 4) { t[i] *= e[0]; t[i + 1] *= e[1]; t[i + 2] *= e[2]; } return done(...a); };
  return T;
}
