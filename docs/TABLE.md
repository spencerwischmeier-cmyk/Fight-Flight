# The hologram table

Every briefing (campaign, extras, rivals, the daily sortie) is held over a table that shows the mission's own piece of the world in light. `src/main.js` draws it with the game's
renderer INSTEAD of the world while `game.table.ready()` says yes (`body.holo`), into the world's picture, so the glow is the game's own (`post.js`, the grade set in `installTable`).

| File | What is in it |
| --- | --- |
| `src/briefing-plan.js` | What comes up, where and when: a page of cues for each line read out, places in metres from the mission's goal. `planOf(mission, goal)`; `linesOf(mission)`. Rivals (`duel`) and the daily sortie (`day`) are drawn up from their own data; every other mission has a page in `PLANS`. Pure data |
| `src/briefing-frame.js` | The sums: `freeOf(W, H)` the part of the screen the words leave free, and the lens; `fit()` moves the eye so that what is spoken of lies in it; `lay()` finds each name a place on a leader line. No page, no three.js |
| `src/briefing-ground.js` | The ground: `heightAt` asked 256 x 256 times, made twice as fine, into one 512 x 512 half-float picture (height or distance from the shore, lean, the smooth field whose middle is the shore line). Land and sea are drawn from it: hill shading, thin contours, lines of depth, the sheet of light that crosses the table. Runway, streets, roads and a lamp a house from `base.js`, `town-plan.js`, `town-villages.js` |
| `src/briefing-marks.js` | What comes up: aircraft folded from their outlines, ships with their houses, ways, rings, domes with a beam, sites, a strike. `warmers()` holds each shader once so that all are compiled with the menu |
| `src/briefing-review.js`, `src/briefing-tale.js` | The flight just flown: written down, made into cues; and drawn |
| `src/briefing-table.js` | The room, the rim with its bearings, the watch round it, the eye, the lines followed, the names, the hand |

- **How it goes.** The recorded voice leads (`sound.radio.cur.key`); with none the lines run by themselves at reading speed. A cue with `look` begins a passage: everything that comes up until the
  next `look` (its flights' whole ways too) is what `fit()` keeps in the free part, never nearer than the cue's `d`. The eye follows as a heavy camera (critically damped, 1.75), drifts round and slowly in, and is held off the ground.
- **At the end** (`rest()`) all of it is up and the eye goes round it; left alone for some seconds it goes back to each passage in turn and to the whole again (`wander()`), slower. A hand on it stops that for seven seconds.
- **The rim** takes the colour of a foe's or a goal's mark as it comes up (`uCall`). A `storm` in a cue is five turning sheets of cloud, lit by the same flash as the rest.
- **Flights** come, are gone near the end of their way, and come again (14 s; ships 34 s); several with one `wave` keep one clock. `round: 1` circles its path. A dome with `on: 'a'` goes with that flight, one that `dies` goes out as
  the blow (`strike`) falls. `lead` and `with` (escorts) belong in `units`.
- **Names**: put again four or five times a second; each keeps its place while it will do (75 points of cost), slides to one near by, goes out and comes up again for one further off. Names of lines gone by are dimmer and give way.
- **The ground is laid out ahead**: while the list shows a mission (`#mission-rows .on`) its ground is worked out 2.5 ms a frame (`ahead()`), so the table wakes with it. If not, 7 ms a frame behind the ring of light on the glass.
- **Cost**: 14 to 50 drawings, 8,000 to 61,000 triangles, no pass over the whole screen of its own; about 0.4 ms of script a frame; 2 MB for the ground, 1 MB for the bearings.
- **Sounds**: `chime()` plays `tableWake`, `tableOff`, `markFoe`, `markFriend`, `markGoal`, `tableScan` (a radar comes up), `tableHit` (a blow falls) through `sound.ui`; the hum is audio.js's own while the table is up.
- **Who speaks**: `WHO` by the line's `who` in mission-lines.js, before the words (`#br-cap[data-who]`).
- **An objective looked at** (`choose(i)`, `release()`): each item of `#br-plan` is a button. What it is about is named in `AIMS` (briefing-plan.js: names of cues, with a bar between; a cue may say it itself with `o`). The eye goes there, the rest
  is dimmed (`m.dim`), other names go, a ring closes on what is small. A tap again, 14 s (8 while the words still run), or leaving the list lets go. With a controller or the keys it follows the ring: the list is a `data-strip`, so left and right go along it as up and down do.
- **The flight told again** behind the debrief (`src/briefing-review.js` writes and plans it, `src/briefing-tale.js` draws it): `FlightLog` writes down where he is twice a second, where each enemy fell and where he was hit (always on, 14 KB). `reviewOf(log, goal, seconds, floor)`
  makes a page of cues: one `tale` (all of it: his way, whiter where he was fast, a curtain down to the sea with a line every ten seconds, crosses, stems, the shot that did it: three drawings), one `told` for each that fell (a burst, and its name with how many that makes), two `best`
  (his fastest; his lowest if it was low). 9 to 15 s; the eye keeps `tale.window(now)` in sight, then all of it, and he flies it again and again. It stands where the debrief's flat chart does (`measure()` reads `#db-path`'s parent, `#db-tabs`, `#db-flown`); with the Score side up it is dim behind the rows.
  Which flights: `tells()` (campaign, both acts, extras; not at the picture's lowest steps, `game.perf.step` 6 and up; then the flat chart shows). `reviews = false` or `?review=0`: never. `retell()`: from the start. main.js draws the table under the debrief while `telling`.
- **The shore** is asked of the world again at every point of the picture where it runs (a small island is a few steps wide); the land is cut off at it in its shader. About 0.4 s of work for a new ground, 2.5 ms a frame ahead of time.
- **His best flight** at each of those missions is kept (`pack`, `unpack`: a kilobyte each, the store's `ways`; a better score that was won and not begun at a checkpoint takes its place). It flies beside him, thin and amber, when the next one is told, and lies on the table (`before()`) at the end of that mission's briefing.
- **The voice** is to be seen on the rim (`uVoice`, from the letter he is at). A table told to its end and left lying draws half as often, after three minutes a quarter.
- **The second act's own marks**: `lamps` (searchlights in one drawing, four of them out when the blow falls), `beacon`, a flight that `turns` for home and changes sides, `until`/`tag` (one thing takes another's place), `loop`, `delay`, `reach`, `stay`, `lag`, `bang`, `look.on` (the eye rides with a flight). All in the head of briefing-plan.js.
- **Names of lines gone by** are at most four with those of now, places first.
- **Looking at it without a browser**: `node tools/tablelab.mjs shots/x.png '[{"id":"cold-morning","t":14},{"id":"rival-wren","end":1,"t":6}]' 844 390 2` (the real shaders on Mesa, three seconds; `SCALE=2` before it is as sharp as a phone;
  `yaw`, `pitch`, `zoom` the hand; `pick` an objective, `after` seconds more; `eye` puts the eye anywhere; `"review":1` a flight told again). `tools/tableworld.mjs` is the world and the page it stands in.
- **Tests**: `briefingtest.node` (every place on the table, every cue in its time, sixty days of the daily sortie), `briefinglooktest.node` (every briefing followed to its end at three sizes: what is spoken of is in the free part, names never lie
  on one another nor jump, the eye never swings, no frame is long), `debriefwhole.mjs` (the real main.js, no browser: a mission won, the debrief, the flight told, and away), `tablepics.chrome` (pictures of all of it on the real page in six minutes, with a finger and a controller), `briefingtest.chrome` (the page: comes and goes, skip, replay, facts fit; `PICS=<folder>` takes pictures first).
  `briefinglatetest.node` (every shader ordered with the menu, none later) and `tools/briefingwhole.mjs` (the real main.js with its menus, two minutes, run by hand).
- **Traps met**: an infinity or a NaN in one pixel blacks out a block of the screen through the glow: no `pow` of a number that can be below nothing, no `normalize` of nothing. `line()` and `thin()` are white all over where their value stands still on a whole number (sea level).
  A facet's normal is turned toward the eye, not upward: upright walls speckle otherwise.
