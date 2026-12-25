// For the tests that work the real page in a browser (touch.mjs, pad2.mjs): waiting by the game's own clock. A test that waits
// "1.8 seconds" and then looks for a turn fails whenever the machine is busy, because the game moves on by a twentieth
// of a second a frame at most, however long the frame took. Here a wait is so many seconds of flying.
// And while a test waits nobody looks at the picture: drawing it is most of a frame on a machine with no graphics chip,
// so it is left out until a picture is taken (every other part of the frame runs as ever).
export async function gameClock(page) {
  await page.evaluate(() => {
    const R = window.__game.renderer, real = R.render, frame = () => new Promise(r => requestAnimationFrame(r));
    // (what the display and the sounds need of a drawn frame: where the camera and everything else stands)
    const dark = (scene, cam) => { scene?.updateMatrixWorld?.(); if (!cam?.parent) cam?.updateMatrixWorld?.(); };
    R.render = dark;
    window.__clock = {
      async pass(secs, most = 60000) {             // seconds of the game; with the game paused, frames at sixty to the second
        const G = window.__game, t0 = G.time, end = performance.now() + most; let n = 0;
        while (performance.now() < end) { await frame(); n++; if (n >= 3 && (G.paused ? n >= Math.min(20, secs * 60) : G.time - t0 >= secs)) return +(G.time - t0).toFixed(2); }
        throw new Error(`the game's clock moved ${(G.time - t0).toFixed(2)} s in ${most / 1000} s, waiting for ${secs}`);
      },
      async until(test, secs, most = 60000) {      // until test() holds, for `secs` of the game at most; gives back whether it did
        const G = window.__game, t0 = G.time, end = performance.now() + most;
        while (performance.now() < end && G.time - t0 < secs) { if (test()) return true; await frame(); }
        return !!test();
      },
      async light(on, frames = 3) { R.render = on ? real : dark; for (let i = 0; i < frames; i++) await frame(); },
    };
  });
  return {
    pass: ms => page.evaluate(s => window.__clock.pass(s), ms / 1000),
    until: (js, secs) => page.evaluate((js, s) => window.__clock.until(new Function(`return (${js})`), s), js, secs),
    // a picture: a few frames are drawn for it, and the lights go out again
    async shot(path, type = 'jpeg') { await page.evaluate(() => window.__clock.light(true)); await page.screenshot(type === 'png' ? { path } : { path, type, quality: 86 }); await page.evaluate(() => window.__clock.light(false, 1)); },
  };
}
// The jet put in the gorge at 250 m/s, `short` metres short of its wall and going at `angle` to it (radians; 0 is along it).
export const intoRock = (page, angle, short) => page.evaluate((angle, short) => {
  const G = window.__game, f = G.flight, L = G.scenery.gorge, H = G.scenery.heightAt, p = L[30], nx = -Math.sin(p.heading), nz = Math.cos(p.heading);
  let d = 60; while (d < 400 && H(p.x + nx * d, p.z + nz * d) < 70) d += 4;
  const a = p.heading + angle, x = Math.cos(a), z = Math.sin(a);
  f.levelOut(); f.pos.set(p.x + nx * d - x * short, 100, p.z + nz * d - z * short); f.heading = Math.atan2(-x, -z); f.pitch = f.bank = 0; f._sync(); f.path.copy(f.forward); f.speed = 250; G.combat.player.damage = 0; G.combat.player.invuln = 0; G.combat.player.dead = false; window.__rumble = 0;
}, angle, short);
