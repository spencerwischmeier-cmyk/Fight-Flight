// Free flight's ground targets as the player passes them, 80 to 100 m off; a depot burning; and the player's own missile as its motor lights.
//   flock -w 300 /tmp/chrome.lock timeout 240 node tools/shot.mjs '?still=1&nosw=1' "$(node tools/sitesseen.mjs [names])"     (pictures land in shots/site-*.png)
import { FREE_SITES } from '../src/sites.js';
const pic = { w: 700, h: 330 }, S = {}, boot = (sky, hit) => `{ const g = window.__flight.game, c = g.combat; window.__se ??= c.setEnabled; g.scenery.setSky('${sky}'); c.setEnabled = v => { window.__se.call(c, v); const L = g.arsenal.freeSites(); window.__n = L.length; ${hit ? "c._hitEnemy(L[0], 99999, 'missile');" : ''} }; }`;
const at = (i, x, y, z) => { const [, X, Z, H] = FREE_SITES[i]; return [X + x, H + y, Z + z]; };
S.launcher = { ...pic, out: 'shots/site-launcher.png', eval: boot('noon'), pos: at(3, 34, 22, 78), hdg: 0 };
S.gun = { ...pic, out: 'shots/site-gun.png', eval: boot('noon'), pos: at(2, 30, 20, 70), hdg: 0 };
S.radar = { ...pic, out: 'shots/site-radar.png', eval: boot('noon'), pos: at(1, 36, 24, 84), hdg: 0 };
S.fuel = { ...pic, out: 'shots/site-fuel.png', eval: boot('noon'), pos: at(0, 40, 26, 100), hdg: 0 };
S.dusk = { ...pic, out: 'shots/site-dusk.png', eval: boot('dusk'), pos: at(3, 34, 22, 78), hdg: 0 };
S.burning = { ...pic, out: 'shots/site-burning.png', eval: boot('noon', true), pos: at(0, 90, 120, 1180), hdg: 0, advance: true, skip: 205 };
S.lit = { ...pic, out: 'shots/site-lit.png', eval: boot('noon'), pos: [25600, 1500, 20400], hdg: 0, advance: true, fire: true, skip: 15 };
S.lit2 = { ...S.lit, out: 'shots/site-lit2.png', skip: 18 };
const want = process.argv.slice(2);
console.log(JSON.stringify(Object.entries(S).filter(([k]) => !want.length || want.includes(k)).map(([, v]) => v)));
