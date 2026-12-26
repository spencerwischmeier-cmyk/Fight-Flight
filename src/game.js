// The game's notice board.
//
// The big parts of the game (missions, weapons, the hangar, the scenery) are separate files that never import each
// other. They meet here instead: `game` holds the shared objects, and on/emit pass news around ("a jet was shot
// down", "a mission ended"). main.js fills `game` in, then calls each part's install(game) once, in this order:
// scenery, arsenal, missions, hangar.
//
// game, once main.js has built everything:
//   renderer camera canvas atmo world post flight rig controls jet combat hud sound shell
//   store      get(key, fallback) / set(key, value): small strings kept on the device
//   params     the page address's ?options
//   ui         the readouts and panels main.js looks after
//   started    true while flying (false on the title screen)          [read only]
//   paused     true while the pause menu is up                        [read only]
//   mode       'free' for free flight, or whatever begin() was given  [read only]
//   time       seconds of flying so far, pauses left out              [read only]
//   begin({ mode })   leave the title screen and fly
//   end()             back to the title screen; the fight is cleared away
//   setPaused(v)      open or close the pause menu
//   toast(text, kind) the short notice under the readouts; kind is 'info', 'good' or 'bad'
//
// News sent by main.js:
//   'begin' (opts)            flying has started; opts is what begin() was given
//   'end'                     back on the title screen
//   'pause' (on)
//   'tick' (dt, input, time)  every frame while flying and not paused, after the fight has been moved on
//   'frame' (dt)              every frame, whatever else is going on
//   'hud' (hud, camera, time) the flat display has just been drawn; draw more on hud.g if needed
//   'ahead'                   behind the title or a briefing, now and then: everything is about to be made ready for the chip. Whoever makes a thing
//                             only when it is first wanted makes it now, out of sight, or the first frame of a flight gets everything ready again
//   'camera' (camera, dt, rig) every frame that is drawn, once the camera is placed and before the picture is drawn
// News passed on from the fight (combat.js): 'wave' 'kill' 'clear' 'hit' 'respawn' 'launch' 'explode' 'flare'
//   'miss' 'evaded' 'gunhit' 'enemyHit' 'enemyEvade' 'enemyFlare', with the same details the sound gets.
// News the parts send each other is listed in docs/PARTS.md.

export const game = {};

const listeners = new Map();

// Listen for a kind of news. Returns a function that stops listening.
export function on(name, fn) {
  let list = listeners.get(name);
  if (!list) listeners.set(name, list = []);
  list.push(fn);
  return () => off(name, fn);
}

export function off(name, fn) {
  const list = listeners.get(name);
  if (!list) return;
  const i = list.indexOf(fn);
  if (i >= 0) list.splice(i, 1);
}

// Tell everyone listening. A listener that throws does not stop the others, or the frame.
export function emit(name, a, b, c) {
  const list = listeners.get(name);
  if (!list) return;
  for (let i = 0; i < list.length; i++) {
    try { list[i](a, b, c); } catch (e) { console.error(`A listener for "${name}" failed:`, e); }
  }
}
