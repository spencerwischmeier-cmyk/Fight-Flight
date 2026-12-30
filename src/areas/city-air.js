// The air of Halcyon (LAMPS, round 44): what the city's lamps do to its sky, quarter by quarter (the haze low down, the clouds' bellies), and the clock of the lights. The country calls build(kit) as it builds its things.
import { CityLight } from '../city-light.js';
import { game, on } from '../game.js';
import { SKY } from './city-sky.js';

export function* build(kit) {
  // (LAND hangs the lights up with the country; whoever comes first makes them)
  const city = kit.scenery.city ??= {}, L = city.lights ??= new CityLight(); let glow = 1;
  const off = [on('end', () => L.reset()), on('mission:start', () => L.reset())]; kit.later(() => { for (const f of off) f?.(); L.reset(); });
  const share = [['stacks', 0.42], ['glasshouse', 0.22], ['oldwater', 0.12], ['ironside', 0.08], ['terraces', 0.06], ['suburbs', 0.10]];          // (who lights the cloud over the middle of it)
  let ticked = 0; kit.later(on('tick', dt => { ticked = 0; L.update(dt); }) ?? (() => {}));
  kit.each((camera, time, dt) => {
    if (++ticked > 3 && !game.paused) L.update(dt); L.night = kit.lamps.value;          // (by the fight's own clock, so that a pause holds the dark where it is; in a film or on the title by the picture's)
    let k = 0; for (const [q, w] of share) k += w * L.of(q); k *= L.all; glow += (k - glow) * Math.min(1, 3 * dt);
    const sky = SKY[kit.lend.sky?.()], v = game.world?.cloudPass?.u?.uTownA?.value, g = sky?.cloud?.thin ? sky.cloud.glow : 0; if (v && g && !game.world.meet) v.w = 0.32 * g * glow;
    city.glow = glow;
  });
  yield;
}
