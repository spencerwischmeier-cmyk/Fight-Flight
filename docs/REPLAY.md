# Coming home and watching it again: the landing, the replay, the kill camera, photo mode, the take-off film

Files: `src/landing.js`, `src/tape.js` (the recorder), `src/replay.js` (playing back, the cameras, the page), `src/killcam.js`, `src/photo.js`,
`src/takeoff.js` (its own notes are in `docs/FEEL.md`). In `src/main.js` their lines are
marked `// replay:`; four small changes inside other lines are not (search for `replay?.on`, `killcam?.on` and `photo?.on ? 1`).

## The landing (`src/landing.js`, round 12)
Always the player's own choice. In free flight a "Land" button comes up when a wave is done and goes with the next one (and, with
enemies switched off, whenever he is within 8 km of the airfield below 2,600 m). Triangle held, L, or a tap takes it.
- **For the missions**: `game.landing.offer({ why: 'mission', onDone(result), seconds: 10 })`. True: the button is up, with "Not now" beside it, and
  `onDone` is called exactly once, whatever he does; the mission ends the flight then (`game.end()`). False: no landing to be had (no
  airfield, shot down, no wheels), nothing is shown and `onDone` is never called. `result`: `{ landed, why: 'landed' | 'crash' | 'left' | 'no' | 'gone' | 'error', pay, marks: { speed, line, soft, less, total, name } or null, rounds }`.
  Ended from the pause menu, it is not called: the flight's own `end` news says so. News: `landing:begin`, `landing:touch`, `landing:end` (result). `why: 'free'` ends the flight itself.
- **What happens**: a cut to 4 km out over the sea (`way()` asks the ground which end is clear: the sea end, 27 m of room at the least; the other
  end has 180 m of hill), wheels down, three rings, two signs (height right, speed left), 45 s of flying, the touch, 10 s of roll-out. About a minute.
- **How it flies** (`Approach`): places along (`u`), across (`v`) and above (`h`) the runway; not the flight model, which will not go under 40 m
  over land or stay slow. The stick banks and bends the way down; let go, it stays where it was put. `LAND` has the geometry, `EASE` how forgiving
  each level is: Easy finds the line and the way down by itself while the stick is let go (it lands hands off); Normal softens the
  last metres; Hard has a side wind, flies 11 m/s fast unless braked, and helps with nothing.
- **Badly**: too hard bounces, much too hard or a wing down is a wreck, past 60 % of the runway goes round again by itself (a cut back to 4 km). A wreck
  costs nothing: free flight goes on where it was, a mission is over and won already.
- **Heard**: `landClear` as it begins, `landHome` or `landDown` once the nose is down, `tyres` at the wheels: words alone and beeps until they are recorded.
- **Marks**: up to 150 credits (`progress.earn(n, 'landing')`), a third each for speed, line and softness, less 15 for each time round or bounce, never under 20.
- main.js steps it in place of `flight.update()`; the fight is not stepped and `tick` is not sent (a mission's leftovers are cleared with `combat.reset()`).
  `flight` is put back with `keep` / `giveBack`. Its display is drawn on the `frame` news in place of the fight's. One more draw call (the rings), and the whole fight's work less.

## The replay
- After a mission the debrief has "Watch the replay"; after a free flight the button stands beside the card (Triangle on a
  controller), and after a proving flight on its card, with its gates (worked out again from where the jet flew). It needs 6 seconds of flight (`LEAST`).
- **Recording** (`Tape`): 12 looks a second for 75 seconds into typed arrays made once at the start (882 KB): the player, 16
  enemies, 4 friends, up to 14 missiles, the fortress; ships and sites once a second; explosions, kills, launches and flares
  in a ring of 420; every visible round that is not the player's in a ring of 1,200; the beam; whoever got out. About 0.02 ms a frame here in Node. Places are written as if the world did not wrap (`wrap`).
- **Playing** (`Reel`): the real pools of `combat` are moved about like puppets and drawn by the usual code. Nothing thinks,
  `combat.update` is not called, and `combat.onEvent` is replaced meanwhile, so nobody is told: no score, medals or radio. `combat`
  is `reset()` before and after, and the flight put back with `keep` / `giveBack` from `src/takeoff.js`.
- main.js: `step(dt)` stands in for the flight model and returns false when there is no replay; `run()` moves the rest once the
  world has shifted; the camera is placed on the `'camera'` news. `reel.dt` is the frame's time with slow motion in it.
- **Cameras** (`_pick`): fly-by, low behind, alongside, from ahead, in turn. For a kill: the missile's eye for its last 1.7
  seconds, then the target in slow motion. `_murk` (how much cloud is between) chooses where the camera stands, and skips the
  missile's eye when the target is in cloud. A tap or Camera changes the view for 8 seconds; Next kill goes on to the next mark.
- **The landing in it**: only its last kilometre and the roll-out are recorded (`landing:rec`; all of it would leave no room for the fight), after a
  cut (`EV.cut`). From five seconds before the wheels touch the camera stands at the runway's edge, on the sunny side (view 'edge'); Next goes there after the last kill.
- A weapon bay opens half a second before the missile leaves (`_bays`: the recording knows what is coming); a glide bomb is watched from just behind for its last 3.4 s.
- **Not in it**: clouds exactly where they were (they drift), the radio.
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
`tools/landingtest.node.mjs` (the real island, every aircraft at every level, bounces, wrecks, pay, putting back), `tools/landingtest.chrome.mjs [sky]`
(the real page, pictures in `shots/landing-*.jpg`), `tools/replaymoretest.node.mjs` (tracer, beam, bomb, crews, doors, gates, the landing), `tools/replaytest.node.mjs` (records a real fight across the world's seam and holds the playback against it; the fortress, a ship,
a site, a friend, being shot down), `tools/killcamtest.node.mjs`, `tools/phototest.node.mjs`, `tools/takeofftest.node.mjs`;
`tools/replaytest.chrome.mjs` (the real page: about two minutes; pictures in `shots/replay-*.jpg`).
