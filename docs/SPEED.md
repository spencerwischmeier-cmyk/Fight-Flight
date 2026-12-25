# Speed: where a frame goes, and what keeps it at 60

Made in round 9 (the SMOOTH bot). `node tools/speedtest.chrome.mjs <name>` (about a minute, behind the Chrome lock)
prints everything measured here; `... stalls` prints the one-off stalls. No number here was measured on a phone:
the counts (calls, reads, bytes, points) are the same on any machine, the milliseconds are this machine's. The owner
can read the phone's own numbers off the game: Settings, "Show frame rate".

## The graphics chip's work, at 844x390 on an iPhone (a picture of 1688x780, 1.32 million points)

Counted as points drawn x looks at a picture (texture reads) for each. "Before" is round 8, step 0 is now at full looks.

| Pass | Points | Reads a point | Before, M reads | Step 0 | Step 2 | Step 4 | Step 7 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Clouds, among them (3D noise; 35 steps a ray) | 1/9 of the picture (from step 2, 1/16) | 66 (step 2: 44, step 4: 40, step 7: 33) | 9.6 | 9.6 | 3.6 | 2.2 | 0.9 |
| Clouds, below them (13 to 16 steps) | the same | 36 (24, 21, 18) | 5.3 | 5.3 | 2.0 | 1.2 | 0.5 |
| Clouds, blending with the last frame's | the same | 11 | 1.6 | 1.6 | 0.9 | 0.6 | 0.3 |
| Sky (5) and sea (10) | all | about 7.5 | 9.9 | under 9.9 | under 9.9 | under 6.6 | under 3.3 |
| The glow, down six sizes and up five | 1/3 of the picture, twice | 5 down; up 10, now 5 | 6.6 | 4.4 | 4.4 | 3.0 | 1.5 |
| The last pass (edges, tone, grain) | all | 7, 11 at an edge | 9.2 | 9.2 | 9.2 | 6.2 | 3.1 |
| Aircraft, land, smoke | where they are | about 15 | not counted | | | | |
| Shadows | 1024x1024, depth only | 0 | every frame | every frame | every 2nd | every 2nd | every 3rd |
| **All, among the clouds** | | | **about 37** | **about 35** | **28** | **19** | **9** |

("Under": the sky and sea are no longer worked out behind solid cloud, the aircraft, the cockpit or the hangar's walls.
How much that saves depends on the view; it was not counted.)

What a phone's chip carries to and from main memory matters as much. Of the main picture (8 bytes a point, and 4 of
depth): it used to be put away and fetched back in the middle of each frame, and its depth written out at the end for
nobody; now it is begun once and put away once, and the depth is dropped: about 26 MB a frame less at 1688x780 (reckoned from how such chips work, not measured). The
glow is kept in 4 bytes a point where the chip can (it was 8). Every target is wiped before it is drawn over, so the old one is
not fetched.

**Above the picture**: the round flight buttons had `backdrop-filter: blur`. Safari must put the picture under each
together again, blur it and lay the button over it, every frame. None has it now while the picture moves; the pause
menu, the photo row and the sortie card (still pictures) keep it. Not measured (Chrome here draws without a chip),
but on phones it is known to be dear. **Do not put a blur over the flying picture.**

## Script, garbage and calls (a scripted 20 s fight: enemies, two friends, gun, missiles, afterburner)

| A frame | Before, behind | Now, behind | Before, cockpit | Now, cockpit |
| --- | --- | --- | --- | --- |
| This processor's own time, ms | 3.8 | 3.9 | 4.7 | 5.1 |
| Garbage, KB (as Chrome counts it) | 88 | 85 | 101 | 99 |
| Draw calls; triangles | 68; 77,500 | 68; 76,700 | 58; 77,900 | 57; 76,900 |
| Graphics calls in all; changes of target | 739; 19 | 742; 18 | 709; 19 | 704; 18 |
| Shapes sent to the chip, KB | 68 | 25 | 77 | 30 |
| Cockpit screens sent | | | 1.3 pictures, 83 KB | the same (round 10, flown in Node: 0.26 of a picture in easy flight, 0.48 with hard turns and rolls: 16 and 31 KB) |
| Shaders looked up afresh | 2 | 0 | 4 | 2 |
| Layouts, style passes | 0.16, 0.32 | 0.15, 0.48 | 0.17, 0.63 | 0.18, 0.73 |

- Script is not what holds a phone back, and round 9 did not make it quicker (the differences above are within what two
  runs of the same code differ by): four to five ms on this busy machine, 2.7 to 3.3 on a quiet one, most of it
  three.js handing over draws.
- Garbage: most of it is numbers Chrome boxes when it calls the chip (`setValueM4`, `setValueV3f`), which Safari's
  engine does not do. The rest: `combat.prepare`, `hud.draw`'s words, `cloudAt`.
- Memory: 39 textures, 74 MB (two of 2048x2048 with their smaller copies are 43 of it; the clouds' noise 9), and about
  24 MB more for the picture's own targets at 1688x780. 48 shaders. 77,000 triangles with the shadows' share.

## One-off stalls (`tools/speedtest.chrome.mjs stalls`)

| What | Shaders built, before | Now | Sent to the chip, before | Now |
| --- | --- | --- | --- | --- |
| First missile, flares, explosion, friends, ships, cockpit | 0 (the warm-up works) | 0 | 0.2 to 0.4 MB a frame | 0.03 to 0.14 |
| First time under each other sky | 3 | 0 | 4.4 MB | 2.4 MB |
| Another aircraft (hangar) | 0 | 0 | 38 MB of sheets | the same |

- `?skywarm=1` is gone: what it was meant to cure was the reflections' shaders being built afresh for each sky.
  They are kept now (`pmremFor`, `skyBall` in `src/jet.js`).
- Another aircraft (round 10, `src/ahead.js`): the shape, the wheels, the mounting and the cockpit used to be one frame of
  120 to 150 ms of script here. They are now five or six steps, one a frame, the longest (the module's own `build()`)
  28 ms in Chrome here; an aircraft the ring has already passed on its way is ready at once. The painting is
  spread over frames, and each 2048x2048 sheet is one send of 16 MB in a frame of its own. To get the longest step
  shorter an aircraft's `build()` would have to be cut in two (make it a generator and `yield*` it in `stages()`).
- The first friend of a kind built its full shape in one frame of 30 to 160 ms, in the fight. `friendAhead` does it behind
  the title or the briefing (the player's own kind, and the transport on a briefing), then thins it 3 ms a frame.
- Cockpit screens: the horizon was drawn and sent every frame. Now only when it has moved by a third of a pixel, a third
  of the frames in easy flight, never in the same frame as another screen; at once when it is turning fast.

## The first visit (`tools/loadtest.chrome.mjs`, `tools/preload.mjs`, `tools/slimthree.mjs`)

What has to come before the title can be tapped, as sent (compressed):

| | round 9 | now |
| --- | --- | --- |
| three.js | 422 KB, from another site | 234 KB, from our own (`lib/three-0.187.0/`) |
| The game's scripts | 607 KB in five waves, each found out about when the one before had come | 603 KB, all asked for at once |
| The page | 18 KB, and kept blank until the type's style sheet came from a third site | 20 KB, shown at once |
| Of all that, before the game begins to set itself up | everything | round 11: 343 KB of 926 (the counts here are gzip's, whole scripts with comments) |
| Sounds, voices, music | none | none |
| In the first seconds of the first flight | the flight's own sounds together with ALL of the music and voices for offline play: 34.5 MB asked for within 12 s of the tap | the engine, burner and gun sounds first, then the other effects, then the voices; one music track as it plays |

Measured by `loadtest` (10 megabits a second, 70 ms there and back, HTTP/2, nothing kept): first words on the screen
1,512 ms, now 448; the scripts all there and setting up begun 4,550 ms, now 1,971; asked for in the 12 s after the tap on
Free flight 34.5 MB, now 6.8 (effects 1.6, voices 1.8, one track of music 3.4). The title itself came at 24.3 s and 11.6 s, but that
is this machine drawing without a graphics chip, busier in the first run than in the second: do not read it as a gain. The script's
own share up to the title is mostly shaders being built and waited for; of the game's code the sheets' painter
(`rows` and `read` in `jet-paint.js`, about 0.6 s here), then the noise, weather and sky tables (`textures.js`, `atmosphere.js`, 0.9 s) are the largest.

- **`lib/`** is three.js as published with its comments and indentation taken out (`tools/slimthree.mjs`; three no longer
  ships a small build). The two were compared as syntax trees and are the same; `tools/loadlisttest.node.mjs` keeps
  them so. To change version: `npm`'s copy in node_modules, run the tool, change the import map, run `preload.mjs`.
- **The list in the head** (`tools/preload.mjs` writes it): run it after adding or renaming a script. A script missing from
  it still loads, a moment later; the check fails only when many are missing or one on it is gone. The import map
  must stay above the list: Safari ignores one that comes after.
- **Two waves** (round 11). `src/main.js` imports outright only what the sky, the clouds and the sound need, and three.js; the
  aircraft, the fight, the display, the scenery, the missions and the hangar are asked for at the same moment (`rest`, at the top of the file) but
  waited for in `boot()`, just before the aircraft is made. So the first second of setting up is done while they come. In the
  list they stand after the others, marked `fetchpriority="low"`; `preload.mjs` finds them by their `import('./name.js')`.
  A part that `main.js` uses outright pulls all it imports into the first wave: look at what `preload.mjs` prints
  ("the game begins after the first 17, 343 KB") after adding an import to `world`, `flight`, `audio`, `takeoff` or `padnav`.
- **The bar** is two thirds the list's kilobytes as they come and one third the steps of setting up (`step()` in `src/main.js`), the two together.
- **Offline**: the scripts, icons and type are kept a few seconds after the first title; a sound is kept as it is first
  used; the rest of the sounds and all the music (30 MB) are asked for when a first flight ends, two files at a time, or
  at the title on any later visit. So: one flight, then about half a minute on the title or in the hangar on
  Wi-Fi, and the installed game needs no connection. Left sooner, it still starts and flies, with some music missing.
- `tools/publish.mjs <folder>` makes a copy of the game with the comments out of its own scripts too: 619 KB become 408.
  Nothing uses it yet: it is for whoever publishes.

## The governor (`src/governor.js`, `tools/governortest.node.mjs`)

It hears how long every flying frame took and holds a step on a ladder of nine (`LADDER`): 0 is everything; 1 and 2 make the
clouds cheaper and draw the shadows every second frame; from 3 the picture gets smaller too, 9% at a time, to half size
at step 8. Nothing but a change of size makes new pictures, and no step builds a shader: the march's numbers are a
uniform (`World.setCost`).

- **Down**: a window of 24 frames (or 0.4 s) that is 22% late: one to three steps at once; or one frame in ten late over
  a second or so: one step. One long frame in a window is a stall and does not count.
- **Up**: one step after 5 s without a late frame, on trial for 4 s. A failed trial shuts that step for 30 s, then 90 s,
  270 s, up to ten minutes. It has to try: a page is only ever shown on the screen's beat, so room to spare cannot be seen.
- **The screen's own pace** is measured on seven frames at start-up (the quickest five) and behind the pause menu. 30 a second there
  means Low Power Mode, and then 30 is the aim. Switched on in flight it is found out: half the work and every frame
  still 33 ms. A 120 a second screen is held to 60 or better.
- **Kept** as `sft-gov-auto` (`-best`, `-smooth`) once a step has lasted 8 s; the next flight starts there.
- Picture: **Auto** (steps 0 to 8, starts at 2) is the default. Best moves between 0 and 5, Smooth between 4 and 8.
  A choice is kept as `sft-picture`. (The old `sft-quality` was written for everybody at every start-up, so only an old "smooth" counts.)
- `?gov=0` holds step 0, `?gov=5` step 5, `?rate=1` shows the readout. `game.pace` has the same numbers.
- `Beat` (same file) evens out the clock the flying runs on: browsers give a frame's time in whole milliseconds.

## How the picture is put together (for whoever adds to it)

`world.render` draws the clouds; `jet.render` draws the one scene, into which `world.backdrop` (sky and sea) is put by
main.js. Solid things are drawn first, then the backdrop, only where nothing has been drawn, then solid things with a
blending of their own (the islands' shallows), then the see-through ones (`solidFirst` in `src/main.js`). So: a solid material with
`blending` above normal is laid over the sea, as before; an ordinary one hides it.

The shadows ride with the aircraft between the frames they are drawn in (`shadows()` in `src/main.js`): only the
aircraft may cast or catch them. A new thing that casts a shadow and moves by itself needs `shade.every` at 1.
