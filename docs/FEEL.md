# How flying feels

The controls are Ace Combat style and stay that way: Standard and Expert, the stick places the nose, holding it back
flies a full loop, nothing is taken away from the player. Inside that, each aircraft is a heavy, powerful machine
with its own weight, and the pilot's eyes, ears and hands are told what the airframe is doing. This is feel, not a
simulator: every number below was chosen by flying it, not from a textbook.

Files: `src/flight.js` (the flight model `Flight` and the camera `CameraRig`), `src/hud.js` (the flight display),
`src/audio.js` (engine, wind, creak, boom), `src/haptics.js` (rumble), a few lines of `src/main.js` that join them.
Checks: `node tools/flighttest.mjs` (84 checks, under a second), `tools/hudtest.node.mjs`, `tools/feeltest.node.mjs`, `tools/smoothtest.node.mjs`,
`tools/fluidtest.node.mjs` (the old model flown beside today's), `tools/phototest.node.mjs` (photo mode's camera).

## Fluid first (round 5): weight is right, sluggish is not

`tools/fluidtest.node.mjs` flies the flight model of before round 4 (`git show 44218cf:src/flight.js`) beside
today's and fails if the first jet answers the stick more than 5% slower, on Standard or Expert. Time to 50% and to
90% of the steady rate, before round 4, in round 4, and now:

| | before round 4 | round 4 | now |
| --- | --- | --- | --- |
| pitch, the nose | 95, 320 ms | 94, 310 | 32, 82 |
| pitch, the way it is going | 95, 320 ms | 251, 579 | 94, 310 |
| turn (Standard), the nose | 118, 400 ms | 118, 385 | 41, 121 |
| turn (Standard), the way it is going | 118, 400 ms | 280, 641 | 118, 385 |
| reversal, full left to full right, the nose | 201, 470 ms | 194, 415 | 50, 77 |
| reversal, the way it is going | 201, 470 ms | 411, 692 | 194, 415 |
| roll (Expert); roll reversal | 69, 230; 120, 280 ms | the same | the same |

(Round 10 is quicker again: see the last section.)

Round 4 left the nose as quick as ever but made the jet itself go where the stick asked a sixth of a second later.
Two things mend it, both at the top of `src/flight.js`:

- **The nose leads (`LEAD`, `LEAD_RATE`, `SLIDE`).** As the pull builds the nose is swung on, ahead of the turn, by
  the angle the flight path trails it by (the rate of turn over `SLIDE`: 5.7 degrees in a full pull at the best
  turning speed), and it gives the angle back as the stick is eased. The flight path is carried round by exactly
  what the stick asks, as the nose itself was before round 4. So the nose moves at once, the jet goes where it is
  told as promptly as it ever did, the slide is still there to see (`flight.aoa`, the flight-path marker), and
  letting go after a full pull the nose stops within about a degree of where it was (it used to run on four).
  What the stick did not ask for (the stall's nose-drop, the helpers, the ground) the path still chases at `SLIDE`.
- **The afterburner lights with a kick (`KICK`).** The further the engine is behind the throttle the faster it
  winds up: 81% a quarter of a second after the press (round 4: 45%), 10 m/s gained by then (round 4: 6; a switch
  gave 15), and the camera is 4.8 m further back by then (4.6 before round 4). It still builds: 18% after one frame,
  and the last fifth takes the best part of a second.
- A 6 second full turn at cruise power ends at 220 m/s and the speed is back in 3.5 s (Standard; 4.3 s Expert).
  The air brake was never spooled: 13 m/s lost in its first quarter second.

## The snap turn (round 20: `SNAP` in `src/flight.js`, `tools/snaptest.node.mjs`)

Under 400 knots, throttle and brake squeezed together with the stick hard over (touch: Brake held, then the stick hard over; keys: Space and Shift)
throw the nose round while the jet slides on the way it was going; the path comes after it a second later. It always has to be asked for: the two
controls must come together below that speed (or within 0.5 s of falling below it), with the stick past 0.7. A high-G turn that has merely slowed down does not become one.

| First jet, from 180 m/s | nose round 170 degrees | the way it is going round 170 | speed left |
| --- | --- | --- | --- |
| a full turn | 3.3 s | 3.4 s | 184 m/s |
| the snap turn | 1.7 s | 2.0 s | 102 m/s |

- `flight.snap` (0 to 1, eased), `snapping`, `snaps` (how many so far), `snapReady` (slow enough and rested). An aircraft whose pipes steer (`vector`) goes further round.
- Nobody stalls out of one: for 2.6 s after it there is no stall and the engines are already wound up. Both controls held on as it ends are throttle, not a high-G turn. The next after 3.5 s.
- The camera hangs back so the jet is seen broadside (62 degrees behind at most), the view widens by 4 degrees, both scaled by the comfort setting. Vapour comes by itself (it goes by `flight.g`).
- `src/hurt-show.js` sends the news `snap`, `snap:past` (e: somebody sat behind within 1,500 m and is thrown past: `combat.overshot(e)`, his lock is gone and he runs on out), `snap:seen` (a friend near), and tells a pilot who has never done one, three times at most (store key `snap-told`). While the brake is on and the jet is slow enough the speed is written in amber (`body.snap-ready`).
- Flight school has a step for it after the brake (`snap` in `src/school.js`).
- In a high-G turn (and a snap turn) the chase and close cameras come 12% nearer.
- Turning to look at the target and back is a turn of the head: a quarter of a second to gather way, 460 degrees a second at most (`LOOK_MOST`). On a touch screen it is the Target button held, as Triangle is.
- A jet going by within 260 m with 260 m/s between the two swings the view after it as a missile does (`goingBy` in `hurt-show.js`, news `goneby` (e)).
- Checks: `node tools/snaptest.node.mjs` (all of round 20's fight, five seconds), `node tools/combatplay.node.mjs` (the real page and main loop flown by keys, no browser, two minutes when the machine is busy).
  Pictures: `node tools/shot.mjs 'q=low' "$(node tools/combatshots.mjs)"`; run `node tools/combatshotstry.node.mjs` first: the same list behind a stand-in page, which finds what would throw before a browser is spent on it.
- `rig.punch(k)`: a kill of the player's own draws the view in by up to 1.3 degrees and lets it go in a third of a second; two beats in the controller.

- **From the seat (round 21, `SEAT` in `src/flight.js`)**: seen from the cockpit or the nose a snap turn is the world going by at 250 degrees a second. The head gives softly, about seven degrees, the seat shakes
  a third as much, and the edges of the picture darken while it lasts (`rig.calm`, 0 to 1; main.js hands it to the last pass, which does that for a hard pull already): a smaller window on it is what helps.
  For everybody, whatever the comfort setting. (A head that stayed 40 degrees behind was tried and photographed: it turned slower, and there was nothing to see but the panel.)

## Everything that is felt and heard (round 21)

Nothing that matters is silent, and nothing is said twice. Hands: `haptics.pulse(strong motor, weak motor, ms)`; a steady rumble is `haptics.update`. Sounds are effects in `src/sounds.js`; `(...)` a voice.

| What | Hands | Heard | Where |
| --- | --- | --- | --- |
| afterburner on, held | 0.55 0.4 200, then a low rumble that fades to a third in two seconds (round 22: under a steady hum the small taps are not felt) | burnerLight, burnerLoop | main `feel`, audio |
| through Mach 1 | 1 0.7 260 | sonicBoom | main `feel` |
| buffet, near the stall, in a hard turn | a shake as strong as it is | buffetLoop, tearLoop, creak, (breath) | haptics, audio |
| the ground coming up (PULL UP, TERRAIN) | 0.6 0.15 120, every 0.42 s | (altitude, pull up) | hurt-show, audio |
| **into a cloud**; out of it | 0.3 0.45 170, slower less; 0 0.25 70 | cloudIn, cloudLoop | hurt-show, arsenal, audio |
| skimming the sea; the belly touches it | a rattle; 0.8 0.6 200 | sprayLoop; skim | haptics; main `knock` |
| against the gorge's wall | 0.6 to 1, 0.8 220, then 0.45 0.7 100 | scrape | main `scraping` |
| **snap turn** | 1 0.8 340 | snapTurn | hurt-show, arsenal |
| ...he runs past; a friend saw it | | (eStopped); (wSnap) | arsenal |
| **own lock** | 0 0.32 45, once | the lock tone | hurt-show, audio |
| own missile off the rail; its motor | 0.35 0.5 120 | launch; motorLight | main `knock`, arsenal |
| **riding behind it** | 0.35 0.5 120, then the motor, more as it nears | burnerLight | hurt-show, killcam, arsenal |
| **...it strikes** | 1 0.8 420 (260: a hit that did not kill) | the blast from a hundred metres: boomA, boomB, debris | hurt-show, audio |
| a missile's hit that did not kill | 0.25 0.45 70 | (eHit) | hurt-show |
| gun firing; a round strikes home | 0.3 0.7 steady; 0.75 0.9 70 | gun; hits | haptics; hurt-show |
| **kill**; the next one after it | 0.55 0.9 90 and 0.3 0.6 60, more for each in a row | killTick, higher for each in a row | hurt-show, arsenal |
| a lock on him; a missile sent | 0.1 0.35 90; nothing (the warning is the sound's) | (bLocked), the tone; (bMissile), the alarm | warning, audio |
| flares | 0.15 0.4 80 | flare | main `knock` |
| **a missile misses him at the last moment** | up to 1 1 110 by how near | a crack (sonicBoom, quicker), missilePass, everything else back, (breath) | shave |
| a missile goes by; a jet goes by | up to 0.3 0.6 160; 0.5 0.6 150 | missilePass; flyby | main `passing`; hurt-show |
| hit; a graze; something blows up near | by how near and how big, 0.9 0.6 220 | hit, masterAlarm; graze; boom | main `knock`, audio |
| **a friend is lost** | 0.5 0.15 260 | (wDown) | hurt-show |
| **two calls; one taken** | 0.1 0.3 80 | markGoal, (cTwo); (its own line) | hurt-show, arsenal, calls |
| **an ace takes up the duel** | 0.45 0.5 140 | markFoe | the same |
| **a call answered; lost** | 0.15 0.35 80 and 0.3 0.55 110; 0.4 0.1 280 | three notes up; two down | the same |
| wheels, wire, bolter, catapult | in `src/landing.js` | touchDown, trap, catapult | landing |

## The numbers an aircraft gives: `fly` in `src/airframes.js`

`flight.setAirframe(fly)` takes them. Every one is a multiplier against the first jet, whose numbers are all 1.
A number that is missing or makes no sense counts as 1. The hangar's engine and agility upgrades multiply on top.

| Number | Range | Exactly what it does |
| --- | --- | --- |
| `top` | 0.5 to 2 | Top speed with the throttle held (500 m/s times this), and the speed limit in a dive. |
| `thrust` | 0.5 to 2 | The push of the engine at full power (60 m/s each second times this, divided by `mass`). |
| `turn` | 0.5 to 2 | How fast the nose comes round, up and down and in a turn, at every speed. |
| `roll` | 0.5 to 2 | Roll rate (Expert) and how briskly it banks into a turn (Standard). |
| `mass` | 0.6 to 1.6 (use 0.8 to 1.3) | Weight. Three things, all from this one number. (1) The stick is answered later: the time the aircraft takes to take up what the stick asks is multiplied by `mass` to the power 1.8, so 1.3 takes 1.6 times as long and 0.8 two thirds as long (a quarter of a second after the stick comes back the first jet's nose is up 10 degrees, a 1.3 is up 7.9, a 0.8 is up 11.2). (2) More momentum: the flight path catches the nose up `mass` times more slowly, so it slides further in a hard pull (the nose leads by 5.7 degrees in the first jet, 7.3 at 1.3, 4.6 at 0.8). (3) Every change of speed from the engine, the air brake, coasting and turn drag is divided by `mass`, and the engine spools `mass` times more slowly: 260 to 480 m/s takes 4.0 s in the first jet, 5.3 s at 1.3, 3.2 s at 0.8; coasting from 480 for three seconds leaves 402, 420 and 382 m/s. Top speed, steady turn rate and what a climb costs do not change with it. |
| `stall` | 0.6 to 1.4 (use 0.8 to 1.15) | The speed below which it will not hold its nose up: 90 m/s times this (72 m/s at 0.8, 103 at 1.15). The whole slow end moves with it: where the turn goes mushy (below 150 m/s times this), where the buffet starts (38 m/s above the stall), where the air brake alone stops in level flight (100 m/s times this, always just short of the stall), and the speed at which a stall ends (the stall speed plus 45). |
| `grip` | 0.5 to 1.5 (use 0.8 to 1.2) | How well it keeps its speed in a hard turn. The speed a turn costs, plain or high-G, is multiplied by (2 minus `grip`): 1.2 loses a fifth less than the first jet, 0.8 a fifth more. A full turn held for six seconds at cruise leaves the first jet at 220 m/s, a 1.2 at 234, a 0.8 at 207. |

`tools/flighttest.mjs` checks each of these sentences, and that every aircraft in the table, and the heaviest and
lightest the numbers allow, still flies a full loop from cruise without stalling in both control schemes.

## What the flight model does now (first jet's numbers)

- **Thrust builds.** `flight.spool` (0 cruise power to 1 full afterburner) winds up with a kick (2.4 a second times
  1 + 4 times how far it has to go) and down at 3.2, and the push is 12 m/s each second at cruise power rising to
  60 with it. The first third of a second of throttle gives 13 m/s (a switch gave 18).
- **It coasts.** Throttle let go, the jet slows at 26 m/s each second at most; the air brake makes that 52.
- **A hard turn bleeds speed.** Turn drag is 22 m/s each second at full stick at cruise, growing with the square of
  speed and of stick. Held at cruise power a full turn settles near 190 m/s, which is where the jet turns best;
  with the afterburner it holds about 430. Letting go, the speed comes back at 12 m/s each second at most.
- **Best turn at a middle speed** (as before): 47 degrees a second at 185 m/s, 24 at 480, 29 at 105.
- **The nose leads the flight path.** `flight.path` (a unit vector) is the way the jet is really going. The stick
  turns it directly; the nose is swung ahead of it by the lead (see "Fluid first"); anything else that moves the
  nose it chases at 8 a second at speed (3.6 a second at the stall: the jet mushes), divided by `mass`. The jet
  moves along `path`, climbing costs speed along `path`, and `flight.aoa` is the angle between the two (about 5 degrees in a full pull, 8 in a high-G turn).
  Flying straight they are the same. Anything that places the jet afresh (`_sync()`, `levelOut()`) sets the path
  to the nose.

## What the flight model publishes, every frame (read only)

For the moving parts (LOOK), the eye, the ear and the hands. All eased; all safe to read at any time.

| On `flight` | Range | What it is |
| --- | --- | --- |
| `stickX`, `stickY` | -1 to 1 | the stick (there before) |
| `yawIn` | -1 to 1 | the rudder: L1/R1, Q/E |
| `brake` | 0 to 1 | the air brake |
| `boost` | 0 to 1 | the throttle held (there before); `spool` is the engine catching it up |
| `spool` | 0 to 1 | engine power: what is heard and what pushes |
| `g` | about -4 to 10.5 | G through the seat: 1 level, -1 on its back, about 6 or 7 in a full pull, 9 to 10 in a high-G turn |
| `gSide` | about -2 to 2 | G toward the right wing (a flat Standard turn presses the pilot aside) |
| `mach` | 0.2 to 1.9 | speed over the speed of sound at this height (340 m/s at the sea, 302 at the ceiling) |
| `sonic` | -1, 0, 1 | 1 on the one frame it goes up through Mach 1, -1 coming down through 0.96 |
| `supersonic` | true/false | above Mach 1 (for a shock cone or vapour) |
| `path` | unit vector | the way the jet is really going |
| `aoa` | radians, 0 to about 0.2 | how far the nose is off the path |
| `buffet` | 0 to 1 | the airframe shaking: 1 stalled, 0.6 in a high-G turn, rising from 38 m/s above the stall and past 7 G |
| `strain` | 0 to 1 | what a long hard pull has done to the pilot: builds above 6.6 G (four seconds of a full pull at top speed, two and a half of a high-G turn) and clears in about a second. How far it goes depends on the G: a turn held at 7 to 8 G settles part of the way (about 0.4 at 7.6 G), 8.5 G and more goes all the way to 1 |
| `accel` | m/s each second | along the path: positive under thrust |
| `low` | 0 to 1 | skimming the surface at speed (under 170 m and over 170 m/s; 1 below 55 m at 400 m/s) |
| `agl` | metres | height above the sea or the ground underneath |
| `stallSpeed` | m/s | this aircraft's stall speed |

G is scaled (`G_FEEL` in `src/flight.js`): the jet turns about three times as hard as a real one, so the true figure
would read 20. The scale makes a full pull read what it reads in a real cockpit, and past 9 G (and below -2) the
figure climbs at well under half the rate (`knee`), so the hardest high-G turn at top speed reads about 10, not 12.

## What the pilot sees

- **Chase and close views** (`CameraRig`): the camera is pushed back and the view widened under thrust, most in the
  first kick of it (`rig.surge`, from `flight.accel`), and pulled in and narrowed under braking. It trails the jet's
  attitude further the harder the pull (up to 30% slower past 9 G), so the jet swings across the picture, and a
  heavy aircraft is followed more lazily than a light one (by the square root of `mass`). It shakes with
  `flight.buffet` and rattles, faster and finer, with `flight.low`.
- **Cockpit view**: the eye sits at `rig.eye` (main.js sets it from `game.jet.eye` on the news `'airframe'`, on
  `'progress:change'` and when flying begins; the first jet's `EYE` when there is none). `Cockpit.setEye(eye)` in
  `src/cockpit.js` carries the first jet's frame and panel to sit round it. G presses the head down (up to 8.5 cm,
  `rig.headY`) and the chin with it, a flat turn leans it aside (`rig.headX`), thrust presses it back.
  `rig.feel = 0` turns all the head and camera movement off.
- **Knocks** (`knock()` in main.js, from the fight's news): the gun hammers the picture a little while it fires, a
  missile leaving the rail and a skim off the sea jolt it, and anything blowing up within 700 m shakes it, harder
  the nearer and the bigger. The controller gets the same knocks.
- **By the aircraft's size**: `rig.size` moves the chase, close and circling cameras back or in.
  `sizeScale(size, first)` in `src/flight.js` works it out from `game.jet.model.size` (`{ span, length }` in metres)
  against the first jet's, which main.js measures when the first jet is the one on screen (`FIRST_SIZE`, 13.4 by
  18.7 m, until then). The first jet gives exactly 1; three quarters of any difference goes to the camera, so a
  9.8 by 12.4 m aircraft is followed from 22.8 m (0.77) and still looks nine tenths the size, and a 14 by 21 m one
  from 31.3 m (1.06). Limits 0.6 and 1.5. The cockpit view takes no notice.
- **Under a long pull** the edges of the picture darken and the colour drains with `flight.strain`. The last pass of
  the picture does it with one number (`uStrain` in `FINAL_FRAG`, `src/shaders.js`): no extra pass, no extra layer.
  The readouts and buttons stay bright.

## The stick (round 22)

**The first tenth of a second** (round 23, `tools/firsttenth.node.mjs`: a hand's own movement through the real controls and the real flight). Touch was the worst: the wings seen to go (3 degrees) 133 ms after the thumb began to move, now 117; a tenth of
a second on 2.9 degrees (1.0), by the controller 8.0 (5.2), by a key 17.9. `ahead()` in `src/controls.js`: a quick movement counts for a little more than it has come yet (its speed times `AHEAD`, 0.055 s on the glass, 0.03 on the controller), a slow or trembling
one for nothing, and it never takes the stick past its middle. Aiming gains from it (`sticktest`: 73% on a jet 2 km off, was 67). The touch dead zone is 3 points (4.6). The wings go over at up to 260 degrees a second (200): from hard over to hard over 717 ms (830).

The controller's left stick: dead zone 0.08, curve 1.4 (0.1 and 1.3 before), cross-axis tidying 0.14 (`src/controls.js`). `node tools/sticktest.node.mjs [table]`: a stand-in whose thumb shakes by 5% keeps the nose within a degree of a jet two kilometres off
67% of the time (60%), and of one crossing at 120 m/s 51% (49%). Steeper curves point no better; damping the stick near a target made it worse.

## The comfort setting: "Shake and darkening"

One row in the settings sheet (`#row-comfort`, buttons `data-comfort="full" | "shake" | "less" | "off"`, kept on the
device as `comfort`). It sets `rig.feel` to 1, 1, 0.5 or 0, and main.js multiplies the darkening (`uStrain`) by the
same number. "Shake" (round 5; it reads "Shake only" to a screen reader) is all of the camera's movement with no greying or darkening under G at all.
`rig.feel` scales the buffet, the rattle, the knocks (`rig.knock()`), the head's movement, the kick of the
afterburner on the camera and how much further the camera trails under G. At 0 the camera is the one from before
round 4 exactly: 29 m back and 8 more with the throttle, 50 degrees and 10 more, following at the same rate whatever
the G, the eye still at the eye point, and no shake but a hit's own (`rig.hit()`, as it always was).
`tools/feeltest.node.mjs` flies it low and fast, through a high-G turn and into a stall and compares every frame.
The rumble has its own switch. The flight model does not change with it.

## The flight display (`src/hud.js`)

- **From the pilot's seat it is on the head-up glass.** `Cockpit.pane` (`PANE` in `src/cockpit.js`) is the glass
  plate's four corners; main.js hands them to the display as `hud.pane`, with `hud.paneAt` (how far the cockpit has
  been carried for another aircraft's eye). `Hud._glass()` cuts the drawing off at the plate's edges and draws, in
  green: the pitch ladder (a rung every 5 degrees, the number in the gap of every other one), the flight-path
  marker (held, fainter, at the plate's edge when the jet is going somewhere off it), a speed tape on the left
  (knots) and a height tape on the right (feet), each a boxed number with a short scale that runs past. Everything
  is placed by direction, as far off as the sky: when G presses the pilot's head down the plate slides up in the
  view and the display stays on the world (so under a hard pull the bottom of it is cut off, as in a real one).
  Round 5: the plate is 50 cm by 34 (`HUD` in `src/cockpit.js`), 218 by 140 px at 844x390, and its figures are
  14 px high (sizes follow the plate's width on screen). On it too: the heading in a box near the top with a scale
  that runs past under it (`_heading`), G under the speed box and Mach under the height box, and the nose marker in
  the glass's green (the cream ring is not drawn from the seat). The plate's side bars stop two fifths of the way up. With the plate behind the pilot there is no
  flight display. `hud.onGlass = false` puts the old ladder back across the picture; `hud.glass` says whether the
  last frame drew on the plate.

- **Pitch ladder.** A line for the horizon and a rung every few degrees, placed as far off as the sky along the
  jet's heading and projected through the camera, so it rolls and slides exactly as the world does in any view.
  From the pilot's seat: a numbered rung every 10 degrees with a short plain one between, broken lines below the
  horizon, and none drawn across the instrument panel (the bottom two fifths of the picture). In the chase, close
  and nose views: the horizon and one rung either side, short and faint, no numbers. None in the circling view. `hud.view` is the camera's view (main.js sets it), `hud.ladder = false` turns it off, `hud.rungs`
  and `hud.fpm` say what the last frame drew.
  The horizon line is true level (0 degrees of pitch). High up it sits above where the sea meets the sky, because
  the sea is only drawn out to a few kilometres: fly the flight-path marker along the line to fly level.
- **Flight-path marker.** A solid dot with wings and a fin on `flight.path` (the nose marker is the open ring).
  Flying straight it sits under the nose marker and is not drawn; in a hard pull it slides out (it fades in between
  5 and 13 pixels apart) and shows the slip. The warning word (STALL, PULL UP, HIGH-G) steps down a line rather
  than be written across it.
- **G and Mach** are words on the page, under the height and the speed (`#gee`, `#mach`), written ten times a
  second and only when they change. G turns amber past 6.5.

## What the pilot hears (`src/audio.js`)

- `sound.setEngine(airframe)` gives the engine its voice from `game.progress.airframe` (`engines`, `fly.mass`,
  `fly.thrust`): one small engine sings high and thin (a clean octave between its two tones); two big ones sit
  lower with more roar under them, a harder afterburner rasp, and two tones that beat against each other. How fast
  it winds up is `flight.spool`, the same number that pushes the jet.
- Wind rises with speed, and tears with `buffet` and `low`.
- `burnerLight` thumps under the old `burner` as the afterburner lights; `sonicBoom` at `flight.sonic > 0` (main.js
  jolts the camera and the controller on the same frame); `creak` as G goes past 5.2 and again every three or four
  seconds while it is held past 7; `breath` every 2.3 s while `strain` is above 0.22.
- Two effects are asked for and not recorded yet; each plays by itself once it is in `src/sounds.js`: `brakeOut`
  (the air brake opening above 150 m/s) and `rattle` (every 1.4 s while `flight.low` is above 0.6).

## What the hands feel (`src/haptics.js`, `game.haptics`)

Controller rumble through the Gamepad API's `vibrationActuator`, silently absent where the browser or the
controller has none (most iPhones). Steady: afterburner (low), the gun (a buzz), buffet, skimming the sea, the air
brake at speed. Knocks: `haptics.pulse(strong, weak, ms)` for a hit, a graze, the afterburner lighting, Mach 1, a
missile leaving, flares, a skim and an explosion close by. The switch is
"Controller rumble" in the settings sheet (`#row-rumble`, shown only while a controller that can rumble is
connected; kept on the device as `rumble`). It stops when the game is paused or ended.

## For the next bot

- To retune the first jet, the constants are at the top of `src/flight.js` (`TURN_DRAG`, `COAST`, `SPOOL_UP`,
  `SLIDE`, `G_FEEL`). Run `node tools/flighttest.mjs` after every change: the loop, stall and high-G checks have
  little room.
- The fight (`src/combat.js`) still takes the player's velocity to be along the nose. It is within a few degrees;
  `flight.path` is there when the arsenal wants it exact.
- Not done: wing-rock or a departure at the stall, speed-dependent roll, trim. All would start to take the
  controls away from the player; ask the owner before adding any.

## Photo mode (`src/photo.js`, round 5)

"Photo" in the pause menu (`#photo-open`; not in the title screen's Settings). The game stays paused and frozen;
`body.photo` hides every readout and control; `#photo` (a layer over the picture, not a panel: the sticks are the
camera's) takes the fingers. One finger or the mouse drags the camera round the aircraft, two fingers pinch to zoom
and slide the view, the wheel zooms. Controller: left stick round, right stick slide, L2 and R2 zoom, Circle back,
Cross afterburner, Square controls, Triangle sky, L1 hides the row. Keys: arrows, + and -, Escape. The row
(`#photo-row`): Back, the sky (steps through `game.scenery.skies`; the flight's own sky is put back on leaving),
Afterburner, Move controls (the stick, rudder and air brake swept through their travel), Hide (a tap brings it
back). The jet's parts are shown a copy of the flight with those numbers overridden (`Object.create(flight)`): the
flight model itself is never touched. `PhotoCam` is the arithmetic (limits: 7 m times the size scale to 150 m, never
under the sea); `game.photo` is `{ on, cam, burner, sweep, enter(), leave(), frame(dt) }`. main.js draws every
frame while it is on and calls `photo.frame(dt)` in place of the flying camera.

## Nothing hitches in flight (round 5)

`warmUp()` in `src/main.js` draws one frame, never seen (the true frame is drawn over it in the same turn), with
every object in the game's one scene (`jet.scene`) made visible and none left out for being off the picture, so
every shader (the shadows' too) and texture is built before take-off: once behind the title screen, and again as a
flight begins if the scene holds a different number of things by then. Lights are left alone (how many are lit is part of what a shader is built for). `game.warm` says
what the last one did (`ms`, `built`, `programs`); `?nowarm=1` turns it off. `?perf=1` now also shows the longest
frame of the last five seconds, and `game.perf.top` holds the five longest frames since take-off with their times.

## Round 6: each aircraft's own cockpit, recorded engines, friends, skies ahead

(Round 18: `docs/SEAT.md` is the guide to the cockpits now.) **The view from the seat** (`src/cockpit.js`). On the news `'airframe'` main.js calls `jet.cockpit.fit(id, eye)`, which asks
`cockpitFor(id)` (`src/aircraft/index.js`; the contract is "The view from the seat" in `docs/AIRCRAFT.md`) and hands the
answer to `setSeat(seat, eye)`:
- `null`: the first jet's inside, carried to this eye, as before (`cockpit.first` holds those meshes; they are hidden otherwise).
- a cockpit: its pieces hang in `cockpit.own`, in the aircraft's own coordinates (the group is not carried). The `tub` is
  drawn matt in its vertex colours with the same sunlit, shadowed material as the first jet's liner. The three live screens
  (scope, horizon, numbers) go on `screens.radar / attitude / status`; one with no place is not redrawn at all
  (`cockpit.live`). `dials` are round gauges: a face painted once for each kind and shared (`dialFace`), and needles that
  are slivers of geometry turned every frame (`needleAngle(kind, flight)`, nothing redrawn, nothing sent to the chip).
  Kinds: `speed` (0 to 800 kt), `height` (long needle once round each 1,000 ft, short each 10,000), `g` (-2 to 10),
  `power` (`powerOf(flight)`: about 70 cruising, 115 in full afterburner, less with the air brake), `compass` (the card
  turns), `attitude` (the horizon screen's own picture cut round). `glass.corners` becomes `cockpit.pane` and the flight
  display is drawn on it; with `glass: null`, `cockpit.sight` is true and `src/hud.js` draws an amber gunsight ring on
  the nose and no ladder or tapes (`hud.sight`, `hud.ring`). `stick` and `throttle` are levers on their own pivots:
  the stick follows `flight.stickX / stickY`, the throttle `powerOf`.
- `madeUpSeat(eye)` builds a stand-in (a tub of boxes, one screen, four dials, no glass) for `tools/seattest.node.mjs`
  and `tools/feellook.mjs`. In the page's console: `__game.setSeat(seat)` puts any cockpit up, `__game.setSeat(null)`
  the first jet's, `__game.setSeat()` the aircraft's own again.

**Recorded engines** (`src/audio.js`, `_loops`, `_loop`). Four loops lie under the made engine voice, through the engine's
own bus (so: under Sound effects, ducked by the radio, stopped by the pause menu): the engine from the seat
(`insideLoopFor(airframe, { old })`: `engineOldLoop` for an early jet, which main.js tells by a cockpit with no glass,
`engineSmallLoop` for one engine, else `engineLoop`), `engineOutLoop` in the chase views (less from the nose camera),
`burnerLoop` by `flight.spool` squared, `windLoop` by speed squared. Nothing is played with `loop = true`: each is two
sources cross-fading over 0.3 s with equal-power curves, the next booked up to 0.6 s ahead on the sound chip's own clock,
so a slow frame cannot leave a gap. Pitch stays within 8% of the recording. Silent behind the title and with the jet shot
down; a loop at nothing for a second lets its sources go. `game.sound.loopState()` says what each is doing.
The levels were set by arithmetic (about 6 to 8 dB under the made roar), not by ear: `gain` in `src/sounds.js` and the
four lines at the end of `_engineUpdate` are the places to tune.

**Friends** (`src/hud.js`). `combat.friends` are drawn by the display itself: a blue ring and the name (with "(HIT)" when
leaving) beyond 130 m, a hollow blue ring on the radar and a hollow square on the cockpit's scope. They are never in
`enemies`, so never boxed, chosen or locked. `hud.drawsFriends` is true (the arsenal's stand-in marks step aside);
`hud.friendMarks` and `hud.friendBlips` count them for the checks. A friend's kill (`'kill'` with `'friend'`) leaves the
player's kill line and the enemy's last word unsaid.

**Skies ahead** (`skiesAhead` in `src/main.js`). Every sky is asked for ahead (`game.scenery.prepareSky`), one sky each 14
frames, behind the title and behind the pause menu, never while flying; `game.skiesAsked` is true once all are.
`?nowarm=1` turns it off with the warm-up.

**The play test** is two runs now: `tools/playtest.chrome.mjs` (part 1: touch and panels) and
`tools/play2test.chrome.mjs` (part 2: the fight, controller, keys, lost picture); `PLAY_PART=both` is the old single run.

**Photo mode's lens and tilt** (`src/photo.js`). `LENSES` are four angles of view (Normal 38, Wide 62, Long 20, Far 11
degrees): changing lens keeps the aircraft the size it was in the picture, so a wide lens goes close and a far one stands
off (`PhotoCam.setLens`, and `reach` lets a long lens back off further). `TILTS` lean the picture about the line of sight
(`setTilt`, `lean`, 45 degrees at most). Touch: the Lens and Tilt buttons in the row. Controller: R1 steps the lens, D-pad
left and right lean. Keys: L, and Q and E. Every visit starts with the normal lens, level. Proved in plain Node
(`tools/phototest.node.mjs`); the row with seven buttons has not been seen in a browser.


## Round 7: the take-off, a real low pass, the outside engines

**The take-off film** (`src/takeoff.js`, `game.takeoff`). Before every flight (free flight, missions, proving
flights) the aircraft stands on its wheels at the land end of Harrow's runway, winds up, rolls, lifts its nose
at 0.9 of its own stall speed, leaves the ground, sends its legs up and climbs away; then the flight begins
exactly as it would have. About ten seconds (9 s for the Wishbone, 12 s for the Bulwark: `FILM.push` times
the aircraft's thrust over its mass is the push).
- `plan({ base, thrust, mass, stall, wheels, heightAt })` is only numbers: the whole path summed ahead in 1/120 s
  steps, so any frame rate shows the same film. `plan.at(t, out)` gives place, pitch, speed, `gear`, `spool`,
  `boost`, `stick`, `phase` (`stand`, `roll`, `rotate`, `climb`). It rolls toward whichever end of the runway
  the ground says is the sea's. `null` (no film) with no airfield, no wheels (`model.anchors.gear`), a runway
  under 700 m, or a roll that would run off the end.
- `Takeoff` is the film: `start(o)`, `step(dt)` (main.js calls it IN PLACE of `flight.update()`), `look(camera,
  aspect)` (its own camera after the rig's: three films in turn, `docs/REPLAY.md` has them; `onCut`
  at each change), `skip()`, `finish(why)`, `onEnd`. The flight as it stood is kept on the film's first frame
  (`keep`: every number, switch and vector of the flight) and given back at the end (`giveBack`), then
  `flight.gear = 0`. While it runs main.js sends no `'tick'`, runs no fight, no knocks, no terrain warning and
  draws no flight display; `body.film` hides the readouts, sticks and tool buttons; the view is `chase` until
  the end, then the player's own.
- `flight.gear` (0 up, 1 down, and every value between as the legs travel) is in `src/flight.js`; only the film sets it.
- On or off: the Settings row "Take-off" (store key `takeoff`, on by default); never under `?still`; off when
  `navigator.webdriver` is true unless the address says `?takeoff=1`; `?takeoff=0` is always off.
- Any tap, key or controller button ends it, from its first frame (round 8; a key held since before it, or a
  controller button held as it began, must be let go first). Any error ends it the same way: straight to the flight.
- Round 8: `gear` runs evenly from 1 to 0 over `FILM.gearTime` (2.5 s) from `plan.gearUp` (0.6 s after the wheels
  leave the ground) and the film ends as the legs are home; `onGear` is called once as they start (main.js plays
  the effect `gearUp`). No film when a flight begins within 0.3 s of the last one's end (the pause menu's Restart
  ends and begins in one breath; `endedAt` in main.js). 
- Sundial's line over it (`toClear`, free flight only) is words on the radio line until it is recorded.
- Checks: `node tools/takeofftest.node.mjs` (all nine aircraft); a look in the real page:
  `flock -w 300 /tmp/chrome.lock node tools/takeofflook.mjs [ids] [name]` (five stills an aircraft, the
  Settings sheet, a skip, a low pass; the page's frames stepped by hand, about 20 s).

**A real low pass** (`src/flight.js`). `flight.floor` is how low the jet may go just now: `SEA_FLOOR` 15 m over
open water, 40 m over land, with land one or two seconds ahead or 350 m off either wing, and within 700 m of a
ship (`flight.crowded(x, z)`, set by main.js from the fight's ships). It walks between the two (up 40 m/s, down
14 m/s) and is only asked below 130 m. The fight's surface check, the display's PULL UP and the cockpit voice
all go by `flight.floor`. The camera outside the jet is eased up below 11 m and never under 3 m above the water
or the ground under it. `node tools/lowpasstest.node.mjs`.

**The outside loops by kind** (`src/audio.js`): `outsideLoopFor(a, more)` gives `engineOldOutLoop`,
`engineSmallOutLoop` or `engineOutLoop` as `insideLoopFor` chooses the inside ones. An aircraft's `era` (`early`,
`classic`, `modern`), when the hangar gives one, decides what is an early jet; without it the old rule (a cockpit
with no glass, a year, the words of its kind).

**Small things**: the cockpit's status screen is drawn on the first look (it waited its turn and a single staged
frame never got there). The sky stall was measured and cured in round 9 (`docs/SPEED.md`; `?skywarm=1` is
gone). The play test's halves were not put on a stepped clock.

## Round 8 (mending only)

- **The flight display fits every plate.** `Hud.fit(pane, paneAt, eye)` (once for each plate; main.js gives the eye
  as `hud.paneEye = jet.eye`) measures the plate from the pilot's eye against the one the display was laid out
  for (14.7 degrees to either side at its foot, its top 13.2 degrees up). `_kx` brings the two tapes in toward the
  nose on a narrower plate, `_ky` brings the heading down on a lower one. `node tools/seatlook.mjs` prints, for
  each of the nine, how many px inside the plate's edges the boxes sit, now and as they were.
- **All three screens are drawn on the first look after `setSeat`** (`Cockpit.fresh`), whatever their turn.
- **Instrument lighting.** `Cockpit.light()` turns the one floodlight under the hood up as the sky dims: `FLOOD_DAY`
  0.55 while the horizon's light is over 0.5 (noon, overcast), `FLOOD_DARK` 1.5 under 0.3 (dusk, dawn, night).
  It still reaches 1.15 m and no further. No new light, no new pass.
- **A lever's grip** takes its size from the data: `gripSize(kind, length, grip)`; an aircraft may give `grip`
  (half its width, metres) with `stick` or `throttle`, else the lever's own length decides.
- **The cockpit voice's "altitude"** goes by the floor in force: `lowCall(y, floor, sink)` in `src/flight.js`.
  Over land under 110 m as before; over open water only under 41 m and still sinking, never on a level low pass.

## Round 9: a steady frame rate

`docs/SPEED.md` is the guide: where a frame goes, the governor (`src/governor.js`), Picture Auto / Best / Smooth, the
"Show frame rate" row, how the sky is now drawn with the scene, and the shadows that ride with the aircraft. `dt` in
the frame loop comes from `Beat`: the browser's whole-millisecond times evened out to the screen's beat.

**Music kinds** (`src/audio.js`, `tools/musictest.node.mjs`): `game.sound.setScene('boss' | 'storm' | 'low')` in flight and
`'brief'` before it play their own music when `MUSIC` in `src/sounds.js` has that kind, else the fight's and the hangar's;
the pause menu gives back the one that was on. `sound.sting('takeoff')` plays under the take-off film when there is
one, and `sound.endSting()` fades it as the film ends or is skipped.

## Round 10: the wings lead, the picture gives, the storm rocks

`tools/smoothtest.node.mjs` flies all of this at 120, 60, 45 and 30 frames a second: the same stick gives the same
flight within a degree or two at any of them.

| Full stick, first jet, 60 a second | round 9 | now |
| --- | --- | --- |
| Standard: wings nine tenths of the way over | 767 ms | 467 ms |
| Standard: wings level again after letting go | 700 ms | 450 ms |
| turning at nine tenths of the full rate (the way it is going) | 417 ms | 350 ms |
| pulling at nine tenths of the full rate (the way it is going) | 333 ms | 317 ms |
| the nose runs on after a full pull | 0.2 degrees | 0.1 |

- **The bank has its own, quicker answer** (`ANSWER.bank`, `flight.cb`, `LEAN` in `src/flight.js`). In Standard the
  wings used to trail the turn they belong to; now they go over first. That is most of what "it heard me" means.
- **The stick's curve is a little straighter** (`src/controls.js`: touch 1.3 to 1.2, controller 1.45 to 1.3), so a half
  push gives about a sixth more. Dead zones and full stick are as they were.
- **The jet is not nailed to the picture** (`DRIFT`, `rig.driftX`, `driftY`). In the chase and close views it slides toward
  the turn by about a twentieth of the picture and up it in a pull, and floats back. None while looking round, in
  the hangar, or with "Shake and darkening" at none.
- **...and it makes way for the target** (round 23: `WAY`, `rig.quarry`, `rig.way`): see docs/HUD.md, "What lies over the enemy".
- **A missile going by swings the view after it** (`rig.pass(side, near)`, called by `passing()` in `src/main.js` on the frame
  an enemy missile within 260 m stops coming nearer): up to 3.6 degrees in a fifth of a second, gone in one, never more
  than half a degree a frame. It is a turn of the head, not a shake. The sound is `missilePass`.
- **A storm's gusts** (`flight.gust`, the scenery's `{ k, x, z }`; `GUST` and `_blow` in `src/flight.js`): carried along at up
  to 16 m/s with the heading left alone, rocked up to 3 degrees of bank and under half a degree of nose, a little buffet.
  The rocking is the difference between two places on a curve, so it adds up to nothing; Standard levels toward it
  instead of fighting it.
- **Loops**: `rainLoop`, `stormLoop` and `fortressLoop` go through the same loop maker as the engines (`_engineUpdate` in
  `src/audio.js`): silent on the title, in pause and with effects off. The rain goes on when the jet is shot down.

## Round 11: rock is hard, and a touch of help with the gun

**Rock** (`src/scrape.js`, `tools/scrapetest.node.mjs`; only between the walls of the gorge, `flight.rocky`).

- `flight.rub` says what held the jet off this step: `{ on, x, y, z (the way out of the rock), into, at, way }`. `Scrape.step()` makes of it a
  `touch`, a `grind` or a `crash`. A first touch costs 2 points and 0.15 for each m/s toward the wall (30 at most), a grind 7 a second at 260 m/s,
  times the level's and the armour's share. Head on (37 degrees or more off the wall, 90 m/s toward it, rock 30, 50 and 70 m on along
  the way it was going) the jet is lost; for half a second after a slanting touch it cannot be, and sliding already it takes 49 degrees.
- What it looks and feels like is `scraping()` in `src/main.js`: streaks of sparks (`bit`) off the wing tip on the rock's side, dust, `rig.hit`, the rumble, and the
  effect `scrape` (until there is one, `graze`).
- The jet keeps 12 m from a sheer face at its own height (`flight._elbow`; on "Smoothest" too, since the rock beside the jet is drawn in full there), and rock may
  lift it 60 m/s at most: it used to ride up the wall and over the rim. `combat._surface` leaves the walls alone while `flight.rocky`: it took
  a slide for a dive into a hillside, and ended 23 of 30 of them.
- The ground warning between the walls looks one second along the bend the jet is flying (`rockSoon`), not three straight ahead.

**The gun** (`src/aim.js`, `tools/aimtest.node.mjs`). With an enemy in gun range (full help inside 900 m, none at 1,250) and within 6 to 13 degrees of the
nose, part of the way the aiming point drifts across the sky is flown for the player: 50% on Easy, 34 on Normal, 15 on Hard, half that with Expert
controls, 14 degrees a second at most. It never pulls toward an enemy, and does nothing with the stick let go or pushed the other way.

| A stand-in pilot, 0.2 s late (Node) | no help | Hard | Normal | Easy |
| --- | --- | --- | --- | --- |
| time under the gun, six chases | 43% | 53% | 62% | 69% |
| a hard turn at 450 m | 0% | 1% | 11% | 29% |
| one that weaves and bobs, 350 m | 45% | 62% | 81% | 86% |
| a quick turn of 25 degrees, settled | 1.02 s | 1.02 | 1.02 | 1.03 |
| 60 degrees; right round | 2.60; 4.73 s | 2.67; 4.73 | 2.67; 4.73 | 2.67; 4.73 |
| the nose goes past by, after 25 degrees | 2.6 | 2.5 | 2.4 | 2.4 |

