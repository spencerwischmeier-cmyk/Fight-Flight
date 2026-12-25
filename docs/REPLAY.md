# Coming home and watching it again: the landing, the replay, the kill camera, photo mode, the take-off film

Files: `src/landing.js` (the game's side of coming home), `src/approach.js` (the way in as numbers), `src/deck.js` (the ship: the trap and the catapult), `src/tape.js` (the recorder), `src/replay.js` (playing back, the cameras, the page), `src/killcam.js`, `src/photo.js`,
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
- **The pictures of it**: beside the wheels from the side away from the hangars (`lookFrom()`: they, the tower and the parked aircraft are behind him; the hangars' own side when the sun is well round there), then from ahead of it, giving ground;
  from 6.2 s on still, in the grass on the far side from the hangars, a little beyond where it comes to a walk (`toWalk()`): it rolls up to us with the hangars and the tower behind it.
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

## The ship (`src/deck.js`, round 13)
The Morrow herself is `src/carrier.js` (`game.carrier`: `place`, `on`, `pos`, `heading`, `deck`, `hold(k, pos)` for the wire, `glide` for her ball). Here is only what an aircraft does on her.
Both ways follow her if she moves; while a film or a landing is on she lies still, because the fight is not stepped.
- **For the missions**: put her there (`game.carrier.place(...)`) and say `game.takeoff.from = 'carrier'` in your `begin` handler, before the flight's first
  frame. It is good for one flight; Restart needs it said again. The flight then **goes on from off her bow** (about 350 m ahead of where she stands, 40 m up,
  heading as she does, at least 1.6 stall speeds), film or no film: plan the first leg from there. (Only if you put the player within 4 km of her: a mission taken up again half way, far from her, begins where you put him, with no film.) Home: `game.landing.offer({ why: 'mission', at: 'carrier', onDone })`,
  the same promise as on land; false when she is not there. `result.at` is 'carrier' or 'land', `result.marks.wire` 1 to 4 (the third is the best), `marks.soft` the points for it.
  She outlives the `combat.reset()` a landing does; at the end of the flight the fight clears her away.
- **Free flight on her**: Settings, "Take-off: Airfield, Ship, Off" (store key `takeoff`: '1', '2', '0'), or `?carrier=1`. `berth()` finds deep water about 6 km on, with
  3.6 km clear behind her and 4.2 km ahead; she makes 9 m/s and stops with land ahead. After a wave the nearer of the two bases is offered.
- **The way in**: `DeckApproach` is `Approach` with the numbers in `SHIP` and `SHIP_EASE`: 2.8 km out, 3.9 degrees, three smaller rings, about 45 s. All of it is flown in the
  deck's own frame, so the mark for where he is going is true though she moves. No easing off over the deck. The height sign is the ball, on the left of her
  deck; the speed sign is on the right. Easy flies it hands off; Normal finds line and slope a little by itself; Hard begins off both and has a side wind.
- **The end of it**: the hook (`way.hook` metres behind the aircraft's middle: `anchors.hook.z`, else 0.4 of its length) takes the first wire at or beyond where it comes
  down; `SHIP.stop` metres to standing (2.7 s, 2.6 g), a small roll back, hook up. Three pictures (`trapLook`): the port edge, close ahead, and from the foot of her island as the crew run in; the replay
  begins with a fourth, past the landing officers up the slope (`OFFICERS`). The deck trembles under cameras that stand on it (`ship.close.shake`, 0 to 1). Past the last wire (`grace` metres are forgiven), or more than 12 m off the middle: a bolter,
  4 s of burner off the angle and round again from 1.9 km. Over the stern too low: `ramp` metres are forgiven, below that it is a wreck. As on land a wreck costs nothing.
- **The catapult**: `launch()` is a plan like the airfield's, from the clock alone; `CAT` has the times: nose down on the shuttle, burner, a dip of the nose, 2.15 s down
  102 m of deck, a sink of 2.7 m, away; 8.5 s. Four pictures (`plan.cuts` has when each ends): his nose and the crew from low ahead; from beside, where the man who sends him off
  kneels, as he goes; his seat (`film.view` says which view the aircraft is drawn for); then from low over the sea ahead of her or, every other time (`plan.take`), from the deck by the bow.
- **Driven**: `flight.hook`, `flight.squat` (0 to 1). News: `landing:wire` (which). Sounds: `deckClunk`, `catapult`, `trap`. In the replay she is where she was (`Tape.H`, once a second), with the wire.

## The take-off film's cameras (`Takeoff.look`, round 13)
The film itself is in `docs/FEEL.md`. Its cameras are calm, 0.6 to 0.8 m above the ground, with long lenses (`lensFor`: what fills how much of the picture's width).
Four pictures, `plan.cuts` has when each ends: him on the brakes, from the grass between the marshaller and his mate or, every other time, from close ahead; behind him as he goes, with the hangars and the tower beyond; still, in the grass at `plan.post`
(half way between two edge lamps) looking back up the runway as he comes and lifts, or every other time from the tower's gallery; behind and below as he climbs. The first and the
third stand on the side away from the hangars, unless the sun is well round on the hangars' side. The tests hold every corner of every aircraft inside every picture, sideways and upright.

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
`tools/decktest.node.mjs` (the ship: every aircraft at every level, sixty people a level with a wandering thumb, bolters, the stern, the catapult, the game's side),
`tools/decklook.chrome.mjs [film,cat,trap,wire,replay,land,prove] [sky] [smooth or best]` (pictures in `shots/deck-*.jpg`), `tools/landingtest.node.mjs` (the real island, every aircraft at every level, bounces, wrecks, pay, putting back), `tools/landingtest.chrome.mjs [sky]`
(the real page, pictures in `shots/landing-*.jpg`), `tools/replaymoretest.node.mjs` (tracer, beam, bomb, crews, doors, gates, the landing), `tools/replaytest.node.mjs` (records a real fight across the world's seam and holds the playback against it; the fortress, a ship,
a site, a friend, being shot down), `tools/killcamtest.node.mjs`, `tools/phototest.node.mjs`, `tools/takeofftest.node.mjs`;
`tools/replaytest.chrome.mjs` (the real page: about two minutes; pictures in `shots/replay-*.jpg`).
