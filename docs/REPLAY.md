# Watch it again: the replay, the kill camera, photo mode, the take-off film

Files: `src/tape.js` (the recorder), `src/replay.js` (playing back, the cameras, the page), `src/killcam.js`, `src/photo.js`,
`src/takeoff.js` (its own notes are in `docs/FEEL.md`). In `src/main.js` their lines are
marked `// replay:`; four small changes inside other lines are not (search for `replay?.on`, `killcam?.on` and `photo?.on ? 1`).

## The replay
- After a mission the debrief has "Watch the replay"; after a free flight the button stands beside the card (Triangle on a
  controller). It needs 6 seconds of flight (`LEAST`). Not after a proving flight.
- **Recording** (`Tape`): 12 looks a second for 75 seconds into typed arrays made once at the start (831 KB): the player, 16
  enemies, 4 friends, up to 14 missiles, the fortress; ships and sites once a second; explosions, kills, launches and flares
  in a ring of 420. About 0.02 ms a frame here in Node. Places are written as if the world did not wrap (`wrap`).
- **Playing** (`Reel`): the real pools of `combat` are moved about like puppets and drawn by the usual code. Nothing thinks,
  `combat.update` is not called, and `combat.onEvent` is replaced meanwhile, so nobody is told: no score, medals or radio. `combat`
  is `reset()` before and after, and the flight put back with `keep` / `giveBack` from `src/takeoff.js`.
- main.js: `step(dt)` stands in for the flight model and returns false when there is no replay; `run()` moves the rest once the
  world has shifted; the camera is placed on the `'camera'` news. `reel.dt` is the frame's time with slow motion in it.
- **Cameras** (`_pick`): fly-by, low behind, alongside, from ahead, in turn. For a kill: the missile's eye for its last 1.7
  seconds, then the target in slow motion. `_murk` (how much cloud is between) chooses where the camera stands, and skips the
  missile's eye when the target is in cloud. A tap or Camera changes the view for 8 seconds; Next kill goes on to the next mark.
- **Not in it**: the beam (Noonfire), the glide bomb's own flight, enemy and ships' tracer, clouds exactly where they were (they
  drift), the radio.
- If you add to what the fight draws, add it to `Tape._look` and to one of `Reel._jets`, `_missiles`, `_surface`, `_fort`.

## The kill camera
Settings, "Kill camera", one button that says Off or On, off to begin with (store key `killcam`). `KC` has the numbers. It cuts when a missile of the
player's is 0.7 to 1.2 seconds from an ace, a big jet, a ship or the last jet in the sky, that one hit will finish; never twice in
60 seconds; never with a missile coming in, an enemy locking on, one near or behind, or the ground close. Meanwhile the jet gets
`hands` (wings level) in place of the player's, and the display is off (`body.killcam`). A hit or any danger ends it at once.

## Photo mode
The round button (D-pad up, P) draws a frame and reads the canvas in the same breath, then `handOver()`: the share sheet with a
file, else a download. A controller's button is not a tap to the browser, so the picture is kept and the button says "Tap to
save". Grid (D-pad down, G). While it is on the picture is drawn at full size (`resize` in main.js), whatever the governor's step.
No depth blur: it would need a pass of its own.

## Checks
`tools/replaytest.node.mjs` (records a real fight across the world's seam and holds the playback against it; the fortress, a ship,
a site, a friend, being shot down), `tools/killcamtest.node.mjs`, `tools/phototest.node.mjs`, `tools/takeofftest.node.mjs`;
`tools/replaytest.chrome.mjs` (the real page: about two minutes; pictures in `shots/replay-*.jpg`).
