# The hangar's corner of the game

Files: `src/hangar-visit.js` (what stands behind the title: "Round 17" below), `src/hangar-room.js` (the hall round the aircraft: "Round 16" below), `src/hangar.js` (joins everything to the game, runs the `#hangar` screen, the sortie card, the nameplate on
the title screen and the card at take-off), `src/progress.js` (the saved pilot record, pure logic), `src/airframes.js`
(the table of aircraft, what the hangar says about each, the prices' assumptions), `src/airframe-<id>.js` (one
module an aircraft: its numbers are the hangar's, its `spec` the shape builders'), `src/upgrades.js` (the upgrade
lines, the prices and the words, pure data), `src/medals.js` (the medals, pure data). No longer the hangar's (round
4): `src/jet.js`, `src/paint.js` (how aircraft are drawn and painted; the paint schemes' `id` and `price` are still
read here), `src/flight.js` (how flying feels; it takes the `fly` numbers through `flight.setAirframe(fly)`), the
shapes (`src/aircraft/`, `src/airframe-shape.js`): see `docs/AIRCRAFT.md`.

Round 11: `src/progress-career.js` (the pilot's grades and the gorge run, pure logic), `src/hangar-career.js` (the
grade on the page, the card when a pilot rises), `src/hangar-settings.js` (Settings in three groups: `docs/MENUS.md`).

Round 12: `src/progress-keep.js` (the record joined to the game: `keepRecord()`), `src/hangar-record.js` (the medals in their groups, the
logbook).

Tests, all plain Node unless they say Chrome:
- `tools/hangarbuytest.node.mjs` (round 12): the real hangar and the game's real menu navigation on the hangar's own markup, read out of
  index.html by `tools/hangarpage.mjs` (a stand-in page that knows roughly where every button stands). Every thing for sale on every tab
  is walked to with the D-pad at three screen sizes, asked about and bought; an aimless walk of 2,000 presses a size; "Take off"; the
  groups, the medals and the logbook. **A new button in the panel is in this test by itself**, so long as its layout is a kind `lay()` knows.
- `tools/progresskeeptest.node.mjs` (round 12): the record with no hangar, missions or drawing code; what it may import; the logbook's facts.
- `tools/careertest.node.mjs` (round 11): the grades, their pace and pay, an older save, the newer medals, an aircraft that is
  a prize, a paint scheme that was won, the gorge flown.
- `tools/progresstest.node.mjs`: the record, pay, prices and pace (with what is paid once taken off), medals, trying
  an aircraft, each aircraft's own record, the first-flight bonus, the campaign's medal and pay, one aircraft against
  another in words, a friend's kill, the proving flights' medals.
- `tools/hangarnumberstest.node.mjs`: flies all nine through the real `src/flight.js` (level at cruise, climb, turn,
  loop on both control schemes, air brake, stall recovery, two minutes of random stick) and holds the table to the
  nine characters below. It names any aircraft that fails. `node tools/hangarnumberstest.node.mjs vg31` flies one.
  Round 5: it also puts every aircraft through the real fight's own sums (`combat.setUpgrades(null, fighting(a))`)
  and holds what a player can count: missile hits to be shot down, missiles and special rounds on board in whole
  salvos, gun rounds to bring a fighter down.
- `tools/hangartrytest.node.mjs`: the real `hangar.js` behind a stand-in page whose buttons can be pressed: the
  list, a test flight, buying, choosing by touch and by controller, the nameplate and the cards; and the showroom
  (lights, pinch, wheel, tilt, "Look closer" with the camera's place checked by projecting the aircraft), the
  second bars, the trade line, the record line and the proving flight. Round 6: the ring that must rest before a
  shape is built (a controller's D-pad at the menus' own pace, with the builds counted), the four fixed looks and
  the floor the camera stays above, a page for each aircraft, a friend's kill, the proving medals.
  Round 7: the five looks on two made-up aircraft with anchors of their own (what each aims at, how far off, the
  camera above the floor), "Parts" against a stand-in `jet.show`, each aircraft's age on its card.
- `tools/hangarjointest.node.mjs`: hangar.js against the real flying and the real fight (armour, missiles; round 6:
  a friend's kill sent by the real fight's own `_kill`).
- `tools/hangarlisttest.node.mjs`: the game's own D-pad rule walked over the Jets tab at three screen sizes, with
  "Look closer" and "Proving flight" in place; round 6: over the way back and the four fixed looks while looking
  closer, and over Back and "By aircraft" on the Record tab.
- `tools/hangarlooktest.chrome.mjs` (round 7, about 40 s): the five looks pictured on three aircraft (a small one, the swing-wing, the flying wing) at three
  phone sizes, the camera above the floor and every wheel in the picture, the row of looks, the age on the card. Pictures: `shots/look-<size>-<id>-<look>.png`.
- Chrome, each one load of the page and well under two minutes: `tools/hangartest.chrome.mjs` (the fit of every tab
  at three phone sizes, the nameplate and the take-off card: about 25 s; `paint` adds pictures of the paint schemes), `tools/hangarflowtest.chrome.mjs` (the real page by touch),
  `tools/hangarpadtest.chrome.mjs` (controller, keys, a flight, a restart, a tall screen),
  `tools/hangarflytest.chrome.mjs` (a save that flies another aircraft).

## Round 17: behind the title, factory coats

- **What stands behind the title** is `src/hangar-visit.js`: the aircraft he flies, put somewhere worth looking at. `VISITS` is the list: one sky a visit (dusk, rainbow, dawn, noon, mist, night, in turn:
  the store's `visits` counts them, and the second time round each begins with its second picture) and two to four pictures that take turns every 34 s with a dip to dark (`#visit-dark`). Kinds: `sea` (over
  open water), `coast` (past an island, `isle`, Harrow when it does not say, `out` metres off its shore; `offshore()` finds the side with the sun where it is wanted; the camera goes round him so that the island
  stays behind him), `apron` (on the concrete at u -80, v -106, turned to the camera, which has its back to the sheds and looks out to sea), `deck` (on the Morrow's catapult, the ship lying still).
  `look` is always degrees round from the sun: 0 looks into it, 180 has it behind the camera.
- **To try a picture without the game**: let the test's rig say where the camera is and hand that to `tools/sceneryview.mjs` (land and sea) or `tools/deckview.mjs`: ten pictures in half a minute.
- It draws nothing itself. main.js calls `game.visit.step(dt)` in place of the title's drift (false: drift as before) and `game.visit.leave(opts)` first thing in `begin()`; the flight is kept and given
  back as the take-off film does it, and free flight begins under his own home sky. The camera is set down on the `'camera'` news. The hangar takes the aircraft back while it is open.
- Where he is stands under his nameplate (`#fl-place`: "Off Stonewake, dusk").
- The first 2 to 14 seconds are the old drift: the visit's sky is made ready a step a frame first. A sky chosen in Settings picks the visit that has it; storm and overcast have none (the drift).
- `?visit=3` in the address: the third visit; `?visit=0`: none. Off when a test drives the page unless it asks. `game.visit.show(v, picture, seconds)` for pictures.
  Test: `tools/hangarvisittest.node.mjs` (every picture with four aircraft in the real scenery). Pictures: `tools/hangarseen.chrome.mjs`, one load of the page: the title's pictures, then aircraft in the dark, won, and lit.
- **Factory coat and plain grey** share the first swatch (13 swatches would be a third row, too tall for 667 x 375): `#hg-coat` under the words changes one for the other. `grey` in a save is
  the factory's coat, each aircraft's own (`paintFor('grey', jet)`: swatch, name, words); `plain` is the same grey on all of them.
- **In the dark**: the twin in the floor is plain dark (`ink()` in hangar-works.js: rivets on the belly caught the one lamp as specks), nobody sits in it. `lampStrike` is the lamps' sound, `switch` until it is there.
  One just won has the screen to itself (`bare()`, `data-reveal` on `#hangar`): the camera near, the lamps strike, it steps back, and the panel comes 2.8 s after them, or at a touch.
- **The hall**: more light over the aircraft, less along the walls; "07" stencilled on the back wall and the one without windows (in the wall's own shader).

## Round 22: what the hall costs, night and noon outside, rain on the roof

- **Cost**: 750 sums and 10.6 looks a point of the picture as the choosing page sees it (890 before): what is the same for the whole picture (the eye's place, the haze's colour) is worked out at the corners (`vEye`, `vAir`), two angles became one, and paint that lies only by the walls, land that is only by the horizon and lamps that burn only by night
  are asked only there. Same picture to within 4 of 255. `COUNT=1 node tools/hallview.mjs shots/x.jpg '[...]'` counts it as it is really taken (`COUNT=hall-walls` for one mesh): the floor with what it mirrors is three quarters, what lies outside the gate a thirtieth.
- **Outside the gate**: by night a dark sky under the floodlights (it was a pale lilac), at noon a blaze (`blaze` in `day()`): a camera set for the lamps sees no blue there.
- **Rain on the tin roof** (`hallRain`, loop `roof` in `src/audio.js`) under a storm: where the aircraft is chosen, in the hangar, and softer behind the lists. `tools/menusoundtest.node.mjs` measures it: -27 on a phone, the quiet hall alone -32.
- **The hangar's own page** opens from ahead of the nose with the gate behind (orbit 2.8, a little from above) and swings a third of a radian to and fro about wherever he leaves it; before, it opened from where the title's camera had stood and went round and round. Looking closer it still goes round.
  It is as large as the free room beside the panel allows (`view.fill`, 86 of 100 of it; each end by its own distance, so nothing runs off from any side), through the choosing page's longer lens (`view.lens`, eased; not in the fixed looks). Another aircraft: the camera stands at once where that one needs it (`stoodFor`).
- **The aircraft's shadow** is drawn again only when something on it stirs, else every eighth frame (`stirs()` in `src/main.js`; it was a sixth of that page's triangles each frame). Whoever moves a part of it in the hangar by other means than `jet.inputs.now` sees its shadow follow an eighth of a second late. Check: `tools/hallshadetest.node.mjs`.
- **On the real page** `tools/hallpages.chrome.mjs` takes `"own": 1` (the hangar's own page, first of all) and `"sun": 10` for a flight (so many degrees right of the sun); `READY=200` waits longer for the page.

## Round 21: the low sun through the gate (`src/hangar-room-sun.js`)

- **What it is**: under a clear sky the sun stands in the gate behind the tail and lays a long light down the hall; the aircraft's shadow lies in it and reaches past the nose. Nothing baked: `sunOf()` gives its colour, strength and way for
  each sky (`aside`, `up`: how far a ray goes for a metre toward the gate). Dusk, dawn, rainbow: ten degrees up, right past the aircraft. Mist: a third as strong. Noon: a cool white beside the lamps, as far as the tail. `SUN` is how strong it lies on the floor: more, and the floor outshines a dark aircraft. Night: a floodlight of the apron, weaker. Storm, overcast: none.
- **In the shaders** (`SUN_GLSL`, `SUN_ON`, part of `COMMON`): `sunAt(p)` how much of it reaches a point (floor and things take it), `shaft()` what the air shows of it, seen best against the light, the dust too (`vSun`).
- **The aircraft's shadow** is one picture of it as the sun sees it, 256 x 128 dots (`silhouetteSteps`: real shapes, movers at rest, legs at the wheels), made in slices of 3 ms a frame when another aircraft or another hour comes (`_sil`, `_silWork`). Every point of the floor
  finds its dot by `slant()`: where its ray of the sun would cross the middle of the hall. Right for the floor; for things in the air only behind the aircraft.
- **The aircraft's own paint** gets it as `room.rim` (colour, strength, place), used by `dim()` in hangar-works.js for the light behind the tail. `KEY` (the lamps over it) went from 3.3 to 4.6: it is the brightest thing in the hall.
- **The lamps in the floor** (`lampsIn`) are streaks toward whoever looks, broken by the grain: a floor's unevenness throws a light far along the look and hardly aside. As round discs they looked like things lying there.
- **Choosing** (hangar.js, `picking`): `measure()` asks the page for its two columns and puts the aircraft between them (`view.cx`), and `view.fill` says how much of the picture's width it takes, tip to tip: 88 of 100 of what is free, at least 42 of the whole. The camera stands some five degrees higher than in round 20, so
  the wing's upper side, which the lamps light, is seen. It stands further off with a longer lens (`LENS`, 1.22): from near by the nose was too big for the rest.
- **Outside the gate** (`OUT_F`): torn sheets of cloud, a far ridge in the haze, the trees round the field, sheds with lit windows, the tower, a big aircraft at rest, a taxiway, wet concrete with the sky in its pools and the low sun's glitter; masts under the floodlights. All sums on two angles (`az`, `h`: aside and up
  for a metre ahead), so nothing moves against anything as one walks: it is all far off. The gate's colour: gold with a low sun, cool white at noon (the camera is set for the lamps), grey under a closed sky (`shut` in `day()`). In a storm it rains past the gate (`uRainy`).
- **See it**: `hallview.mjs` prints the sun and the time its picture took (`SIL=1` writes `shots/sil.pgm`); `halljet.mjs` with real paint; `hallpages.chrome.mjs` takes `vw`, `vh` for one shot (an upright phone) and `"fly": 1` (the same aircraft in the air from behind: `bank`, `pitch`, `put`; last). Check: `tools/hallsuntest.node.mjs`.

## Round 20: the hall of an evening

- **What changed**: the page where an aircraft is chosen stood it grey on a pale, evenly lit floor. Now a wide gate (`HALL.gate`, 15 m) stands open BEHIND its tail toward the sun's side of the sky, the door ahead of its nose is
  narrower and cool, only the six lamps over it burn (`LAMPS`; the others hang dark, `BELLS`), the floor is dark and polished (wet by the gate), and six of the airfield's crew stand at the edges (`src/hangar-room-folk.js`).
- **The three lights** are now: red the lamps, green the evening through the gate (`uWarm`, `room.gate` its colour), blue the day at the door and the high windows. `day()` gives each its colour: the gate is always the warm
  side of the sky, by night the floodlights of the apron. `lampsAt(inner, open)`: the lamps, and how much of the evening is let in (`SHUT` for an aircraft still to be won: it stands black against the gate).
- **Small lights at the edges** (`TUBES`: over the benches, the office window) are in the kept light only, on the lamps' channel; a strength of their own (`own`).
- **The aircraft's own two lamps** follow it (`dim()` in hangar-works.js): `KEY` the lamps over it, `RIM` the evening from where the gate stands.
- **The floor**: the lamps in it are worked out (`lampsIn`), so the round picture is taken a second time with their glass dim; the gate in it comes from that picture. The aircraft hides some of the gate's light from the floor
  ahead of it (green in `shadeOf`). **Beams**: six faint cones under the lamps (`hall-beams`), gone round whoever stands in one.
- **The people** lie in the shape that holds the chocks (`onFloor`), so no draw call; `lightAt` works their light out, so a change to the airfield's figures needs no new bake. Where they stand (`FOLK`) does: the bake throws their shadows.
- The kept light is `art/hangar-light-2.webp`: after another bake give it a new number (hangarbake.mjs, hangar-room.js, hallview.mjs, `ART` in shell.js), for phones keep the old file for good.
- **See it**: `hallview.mjs` as below (`lamps: [lamps, evening]`); with the real aircraft, its paint and its twin in the floor `node tools/halljet.mjs shots/x.jpg '[{"id":"nf12","from":[-11,2.2,-13],"at":[-1,1.4,0]}]' 480 225` (two minutes); on the real page `tools/hallpages.chrome.mjs` (one load, one sheet, with or without the page's words).
- **Its belly** is lit by the pools on the floor (`jet.floorGlow`, set each frame by `room.frame`, read in jet.js where the ground's light goes). The dust hangs in the lamps' light. The people shift their weight (the second
  number of `aGlow` says which man a corner belongs to, `THINGS_V`), and are worked out behind the title one at a time (`crewAhead`).
- **Its grade** is `hall` in `src/grade.js` (the painted wall it stands in for keeps `studio`): real blacks at the edges, and the gate's gold is not bleached. `hallview.mjs` draws with the game's own last pass now
  (tools/gradelab.py), and four pictures of the real page agreed with it to some 10 grey levels before that was so. A white coat's lit top comes out at some 180 of 255, the Ashwing's grey at 130, the floor at 60 to 75 (`KEY`).
- **What lies outside** is kept out of the floor by the depth its mirror is drawn at (`vDeep`): islands three kilometres down shone through the polish as pale discs.
- **The best place to stand** is low and ahead of the nose: fins against the sky, the gate's streak on the floor. The choosing page opens there and swings a third of a radian to and fro (`picking` in hangar.js).

## Round 16: the hall

The showroom is a real hall now: a steel shed 62 by 70 metres round the parked aircraft, its nose to a sliding door left ajar.
- **What of it is drawn** (round 30): the furniture's list is drawn in runs, only those in the picture (`src/hall-runs.js`; they are worked out anew from whatever `furnish()` gives), and from inside nothing of the world outside (`src/hall-only.js`). Whoever opens a wall, so that the real world is to be seen through it, must take that second one out. After a change: `tools/hallrunstest.node.mjs`, `tools/hallsame.chrome.mjs`.
- **Shape**: `src/hangar-room-shape.js`, plain numbers (no drawing library): `shell()` the flat pieces (floor, walls, roof, door leaves), `furnish()` everything that stands or
  hangs as one mesh, `chocks()` for the wheels of the aircraft on show. The camera goes round at up to 27 m: **nothing taller than the power cart stands inside 29 m of the middle**.
- **Light**: followed through the hall beforehand by `node tools/hangarbake.mjs` (gcc; three minutes on a quiet machine, `quick` a sixth of it, `pack` only the last step again). Three lights kept apart: the lamps over the aircraft, the
  lamps along the walls, the day (door and high windows). Kept in `art/hangar-light.webp` (flat pieces) and `src/hangar-room-light.js` (every corner of the mesh, **in its order: after any change to the shape
  run the bake again**; `check` says whether it fits).
- **Drawing**: `src/hangar-room.js`. The hall is a child of the stage of jet.js, whose wall, floor and pool of shadow it hides (they stand until it has been fetched, or if it never is). It looks at the hall
  once all round from where the aircraft stands (a cube of 256, and PMREM from it): that is what paint, glass and floor mirror (`jet.studioEnv`), so all of it stands in one light. The floor is two draws:
  the mirrored hall, then, over the aircraft's upside-down twin, the concrete, thin where it is polished. `shadeOf()`: the aircraft's shadow from its outline and the twenty lamps. `day()`: the
  colours of the hour outside, taken from `jet.atmo` toward the sun. `light(dark, slow)`: the lamps go out for one still to be won, and strike row by row when one has been won (`works.lampsUp()`).
- **Run by** `src/hangar-works.js` (`fetchHall()` seven seconds after the start, `room.frame()` each frame of the showroom, `room.leave()` after it: every texture, cube and vertex buffer is given back). While it
  is up `game.world.cloudsOn` is off: no cloud can be seen, and that pass is the dearest of a frame.
- **Pictures without a browser**: `node tools/hallview.mjs shots/x.jpg '[{"jet":"sf26","from":[13,2,-24],"at":[0,1.5,0],"fov":42,"sky":"dusk","lamps":[1,1]}]' 720 334` (real shapes, shaders and light, a stand-in
  skin on the aircraft; twelve seconds). With the real aircraft: `tools/jetlookroom.mjs` with `"studio":1,"works":["x"]`, and `"dark":1` for one still to be won.
- **The works row**: `fold` (the Sundew's wings), `own` words for one aircraft (`wordsOf`: the Slipjib's "Wing", the Stormglass's "Tips"), no burner on an aircraft that is `flameless`.

## Round 15: twenty aircraft, eleven of them won

- **The Jets tab** is three groups (`#hg-jet-groups`: Yours, For sale, To win, each with how many) over one strip of pictures (`#hg-jet-tiles`, `.hg-strip`)
  that slides sideways: his own first, then by price, then what is to be won, the easiest first (`sortStrip`, again only when something is bought or won). The one on
  show has the whole width under it; its buttons (`Try it`, `Buy`, `Proving flight`, `Fly this one`) stand in the panel's foot beside Back, on that tab only (`onJets`).
  With the ring: left and right along the strip, up to the groups, along them shows the first of each, Cross goes to its aircraft. `data-strip` (padnav.js) is the
  rule that makes it easy: a strip is entered at the one on show. A finger flicks it; a tap brings a picture to the middle.
- **The pictures are photographs** (round 25): forty-four of them on one sheet, `art/jets-3.webp`, each taken in the real hall from the same place; `jetPic(element, id)` in `src/jet-pics.js` makes any element of
  about 8 by 5 show one (the list, the page of choosing, the pilot's page, an aircraft won, the main menu's Hangar). **When the aircraft or the hall look different take them again** (two and a half minutes of browser):
  `rm shots/jetpics/*.png`, `/home/claude/run/shot.sh 290 node tools/jetpics.chrome.mjs`, then `node tools/jetpics.chrome.mjs join jets-3` (a new name each time), the new name into `ART` in src/shell.js.
  Yours stand in full light, for sale a little back with the price in amber, still to be won in the dark with an amber line along the foot (`--v`, how far he has come). The marked group follows the strip when a finger slides it (`kindShown()`).
- **Upright** the panel has one height for every tab, the name and the record stand at the top left, "Look closer" beside them, and `measure()` puts the aircraft between them: nothing is written over it.
- **The outlines** (the hall's shadow, the table's marks, the notices on the title) are drawn from above, traced from the real shapes: `src/hangar-outlines.js`, made by **`node tools/hangaroutlines.mjs write`. Run it again when a
  shape has changed or a new one has come** (without `write` it says which would change). Nearly one scale for all, so a small aircraft looks small.
- **How one is won and how far he has come**: `src/hangar-prizes.js`, pure (`wonHow(a)`, `howFar(a, record, game)` → `{ have, need, part, words, short, go }`). `go` is the way
  straight to it ("Go and win it": its mission or the one that opens it, a rival, flight school, a proving flight, or free flight). The words are the medal's `how`.
- **Winning one**: `record.fresh[id]` is 1 (won, not told) or 2 (told, not looked at; "New" on its picture). `progress.told(id)`, `.seen(id)`, `.fresh`. The title's card
  (`#rise`) takes all of them at once: one has its outline, how, and "Fly it" beside it; several are a grid of pictures. Square opens the hangar on it. A visit that ended
  before he was told: he is told in the next. The Hangar button opens on one not yet looked at; `darken` / `lightsUp` in hangar.js: a black sheet (`#hg-dark`) until it stands there
  painted, then the lamps come on (CSS, 1.7 s, no light of the scene's). Sundial's line for each is `WON` there, key `won` and the id (`wonKey`).
- **In the dark**: one still to be won wears `DARK` (hangar-prizes.js), and `dim()` in hangar-works.js turns the studio's own two lights to a low warm lamp from the side. No light more.
- **Two new numbers**, 1 when left out: `quiet` (an enemy holds its lock that much longer before it may launch: only `lock` of `FAIR` changes, `get fair()` in combat.js) and `eyes` (his own
  lock reaches that much further, and his missiles fly that much longer: `get reach()`). `engines` may be 4. `voice: 'propfan'`: `_fan()` in audio.js, a hum that beats five
  times a second, its pitch the throttle; `propfanLoop`, `propfanOutLoop`, `quadOutLoop` are used once they are in sounds.js. `gifts(a)` says these in words on the page.
- **Balance** (`hangarnumberstest`): the nine that cost credits keep their characters among themselves; each that is won is the best of all twenty at one thing (below), and none
  matches a paid one on every count. The Sundew's armour is 0.7, not 0.6: two missiles must not down a new pilot.
- `medals.js` has medals for the four missions after the campaign (`AFTER`): the Foxglove comes with Hard Frost's.
- **To see the page without the game**: `flock -w 300 /tmp/chrome.lock node tools/hangarlayout.chrome.mjs shots/layout '{"kills":31,"credits":5200,"own":["cj3"]}'`: the real page and hangar.js over
  stand-ins, three phone sizes, every aircraft measured for anything cut off. `tools/hangarsuitstest.node.mjs`: advice for a mission, and how each is won.

| id | Name, kind | Won with | It is the best at | top | turn | roll | armour | missiles | also |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `vt70` | Wolfsbane, prototype | the Nightwharf | the smallest circle | 0.97 | 1.08 | 1.05 | 0.78 | 38 | nozzles that steer |
| `lb09` | Sundew, microfighter | flight school | away and rolling | 0.88 | 1.15 | 1.45 | 0.7 | 28 | |
| `nf12` | Lantern, night fighter | Midnight Hold | seeing far | 0.84 | 1 | 0.84 | 1 | 44 | eyes 1.4, gun 1.4 |
| `cd33` | Larkspur, canard | 50 shot down | turn and roll together | 0.96 | 1.22 | 1.2 | 0.84 | 52 | |
| `gw34` | Riptide, carrier | a landing on the carrier | giving the least away | 0.95 | 1.02 | 1 | 1.14 | 60 | |
| `bx27` | Halyard, S-curved delta | 10 landings | keeping speed in a turn | 0.94 | 1.12 | 0.88 | 0.95 | 64 | grip 1.34 |
| `pa60` | Nettle, propfan | the submarine | flying slowly | 0.74 | 1.1 | 0.94 | 1.22 | 64 | gun 1.3, specials 1.4 |
| `sj50` | Slipjib, record-breaking fighter | gold on a proving flight | fast and slow | 1.12 | 0.98 | 0.92 | 0.82 | 48 | |
| `sv21` | Foxglove, quiet | Hard Frost | being hard to see | 0.94 | 1.05 | 1 | 0.86 | 44 | quiet 1.4 |
| `qm88` | Palisade, heavy | the campaign | armour with a load | 0.98 | 0.78 | 0.7 | 1.42 | 92 | four engines |
| `hd90` | Stormglass, dart | all six rivals | speed | 1.34 | 0.76 | 0.8 | 0.8 | 40 | |

## Round 14

- **The burner lights the hall**: `lightWall()` in `src/hangar-works.js` puts the fire's light into the painted wall's own shader (jet.js `makeStage`: a few sums a
  point, no light, no draw call), as if the wall were a hall 26 m about the aircraft; `uFire` is colour times strength, and how far aft it burns. If the
  wall is ever painted without the words `pillar`, `beams`, `c`, the light stays out and `tools/hangarwalltest.node.mjs` says so (it also compiles it).
  The flames stand in the polished floor too: the same meshes once more in `jet.mirror.group`, drawn only while they burn (one draw an engine, two seconds).
- **The canopy's motor**: `canopyMotor`, fetched as the parts row comes out (`works.ready()`); the gear's sound stands in until it is here (`until` in `WORKS`).
- **D-pad over the parts**: `#hg-looks` is `data-rows` (docs/MENUS.md): down from any part is a look, up from any look is a part.
- To see the burner without the game: `tools/jetlookroom.mjs` with `"studio":1,"works":["burner"]`.

## Round 13: the hangar as a place

- **Work it** (`src/hangar-works.js`, run by hangar.js on the `'camera'` news: after `jet.update()`, before the picture; nothing of it runs outside the
  showroom). Gear, bay, flaps, brake, wings and stick go through `jet.show()`; `{ jacks: 1 }` is the one way the showroom's wheels go up, and three yellow
  jacks (`jacksFor`: one mesh, from the floor to the skin over it) hold the aircraft. "Weapons" empties the rails; "Burner" is two seconds of the flight's
  own flames (`plume.js`), with the showroom's one lamp behind the tail turned into the fire's light on the floor and back. "Stick" and "Burner" end by themselves (`runs`).
- **The canopy** (`src/hangar-hood.js`): no aircraft has one that opens, so glass and frame are cut across at the bow when first asked for (about 10 ms) and what is behind
  it lifts about its back end. While open, `jet.hoodUp` cuts the skin's opening and shows the pilot's own cockpit in it (two lines in jet.js `render`); its
  lamp is kept out (one light more would rebuild every material). The bow is found from the frame's own points (`bowOf`).
- **The long lens**: a pinch, the wheel or the right trigger past the nearest the camera walks to narrows the view up to five times (`view.tele`, 0 to 1). The free
  drag now goes round what was last looked at (`held`: cockpit, pipes, wheels) and keeps outside the body; backed right out, it is the whole aircraft again.
- **Which aircraft for this mission?** `open({ mission })` (the briefing's "Change aircraft"): `#hg-suit` names two and why, against the one flown
  (`src/hangar-suits.js`: the best the player has, then a better one he can pay for now, else the best to be had; the mission's `suits.by`). While the card is up
  `#hangar[data-suit="1"]` and `measure()` stand the aircraft between the credits and the card. "Back" reads "To the briefing", "Take off" is not offered.
- **The record** counts `traps` (landings on the carrier: `landing:touch` with `at: 'carrier'`), `driven`, `submarines`, `school`; `heli`, `lifter` and `winged` have a pay of
  their own. Six medals; "Caught the wire" shows only when `game.carrier` is there.
- **The title's first button**: docs/MENUS.md.
- Tests: `tools/hangarlisttest.node.mjs` (the D-pad over the parts row), `tools/hangarworkstest.node.mjs`, `tools/titletest.node.mjs`, `tools/hangarworkstest.chrome.mjs` (the row, the canopy, burner, jacks, long lens, the title and the mission card at three sizes; `land` for one).

## Round 12: from the hangar into the air

- **"Take off"** (`#hg-off`, at the foot of every tab but the Record's; on the Jets tab only while the aircraft on show is the one flown)
  opens `#hg-go`, "where to": free flight (`game.begin()`), "Next: <mission>" (the first one open and not cleared; with all cleared, the
  daily sortie until today's is won), all missions, the proving flight. The missions are opened with `game.missions.open()` and the row of
  the one wanted is pressed (or `game.missions.brief(id)`, should there ever be one): the hangar goes with `shut(true)`, so the title is never up in
  between. Opened from a briefing ("Change"), the missions part puts that briefing back whatever was chosen: its own rule. With a controller Cross on
  the aircraft flown goes to "Take off", and so does "Fly this one".
- **Buying by controller**: Cross on anything still to buy goes to its own Buy button (`toBuy`), on every tab; walking there would pass over
  another tile, and that one would be bought. With too few credits it says how many are missing and stays.
- **Pages that have the panel to themselves**: `sheet` is 'go' or 'book' (`showSheet`, `closeSheet`, `game.hangar.sheet`), beside `page` (an
  aircraft's) and `asking` (a purchase). `layout()` is the one place that says which shows.
- **The Record tab** (`src/hangar-record.js`): a button a group (`GROUPS` in medals.js: each medal has its `group`), then a line for each
  medal. "Newest" is the last six won and the three nearest to being won; a group lists those held, the newest first, then the nearest (`inOrder`). A medal that is counted
  has `so: r => [have, need]`, which must agree with its `test` (`progresskeeptest` holds them together).
- **The logbook** (`#hg-book`, "Logbook" at the foot of the Record tab): twelve facts, what was shot down by kind, and the last ten flights. A wide page.
- **What the record keeps for it** (the save's version is unchanged, all empty in an older save): `kinds` and `used` (kills by what went down and by what did it), `when` (by medal:
  the second it was earned), `log` (ten flights: `{ at, jet, mode, id, won, rank, kills, time, pay, lost, landed }`), and in `stats` `landings`, `longest`,
  `highest`, `lowest` (metres; 0 for none yet). `kill(left, how, kind, { with, far })`, `passed(high, low)`, `landed()`.
- **`keepRecord()`** (`src/progress-keep.js`) reads the record, sets `game.progress` and writes the news of the fight into it. It needs nothing of the hangar, so
  it can be called before the hangar is loaded; `hangar.js` calls it too and gets the one there is. High and low are looked at four times a second: a low
  pass is under 150 m at 110 m/s or more, away from the airfield, and counts once the jet has come out of it. A weapon is told by the missile's numbers (`madeWith`). The landing's
  own news `landing:touch` counts a landing.

## A pilot's career (round 11)

- **Ten grades**, cadet to air chief (`GRADES` in progress-career.js: `at`, the merit it takes; `pay`, credits, once).
  **Merit** (`merit(record)`) is counted afresh from the record each time: 10 a kill, 3 a minute flown, 60 a medal, 150 the
  first win of a mission, duel or daily sortie and 30 each win after, up to 100 for its best rank, 20 to 70 for a proving
  medal. All of it only grows, so a grade is never lost and nothing runs out. At the pace the prices assume: three grades in
  the first hour, the top after about 13 (`careertest` flies it).
- `record.grade` is the grade held (null in a save from before; the save's version is unchanged). `progress.promote()` gives out
  what has been earned: `end()` calls it, never in the middle of a flight, and hangar.js once at start-up, which is how an older save
  gets its grade and the pay of every grade on the way. News `'grade'` `{ grade, name, pay }`. `progress.standing` is `{ grade, name, merit,
  next, togo, part }`. The pay is not part of `lastSortie.credits`: its own card says it.
- **What the title screen has still to tell** is `progress.news`: `{ grade, name, pay }` or `{ prize: aircraft id }`. The card (`#rise`, an
  `<aside>` in `#cards` beside `#sortie`, over it on a tall screen) takes them one at a time when the title is up, with
  `sting('win')`; a tap puts it away, a tap on a prize opens the hangar on that aircraft, taking off puts it away for good. It
  never takes the controller, and nothing waits for it.
- The nameplate's first line is "Ember One · Flight lead"; the Record tab has the pilot's own card (`#hg-career`, bottom left).
  Badges are drawn (`insignia(grade)`).
- **An aircraft that is a prize** has `prize` (the id of the medal it comes with) and no price. `buy` says `'prize'`, `price` null; it is given the moment the medal is
  held, to an older save too (news `'prize'` `{ id, name }`). Until then the list says "Prize", the Buy button "Sink the Nightwharf to earn it" (`PRIZE_WORDS` in
  hangar.js), it stands in the showroom in near black (`DARK`, a scheme only the hangar uses; `putUp`), and "Try it" flies it in the pilot's own paint. The Paint tab
  goes back to the aircraft flown. "Full hangar" asks for every aircraft that is for sale; "Every seat" for all of them (a test flight counts).
- `progress.give('paint', id)`: a scheme that was won. Owned, not worn, not counted as bought.
- **Medals added**: `jammer-down`, `gunship-down`, `clean-mission` (won with no damage and no loss), `gorge-run` (`GorgeRun`: Cleftmoor's gorge, sea to
  sea, never more than 2.5 s above 260 m over its floor, looked at four times a second within 9 km), `rival-one` and `rival-all` (six missions whose id begins with
  `rival-`), `daily-three` and `daily-seven` (the longest run in the missions part's own store key `daily`). The medal for clearing each
  mission is made from `MISSIONS`, so a mission added there brings its own.
- A jammer pays 250, a gunship 400. All the grades together pay 6,000, counted in `oncePay`: buying only aircraft is now one
  about every 26 minutes, the whole shop one every 54.

## Why this one (round 11)

- Six bars, not five: "Load" (missiles and special rounds together) is the hangar's own (`allBars`); each ends in how much more or less there
  is than in the aircraft flown (`gap`, from the numbers the flying and the fight use, green or red). `bestAt(a)` is the line in large
  type bottom left: what it has the most of among all of them, or what it is second in.
- L1 and R1 step through the tabs. Cross on a special weapon still to buy goes to its Buy button: walking there from the top
  row passes over the row below, and the weapon there would be the one bought.

## The aircraft (`src/airframes.js`)

One table, `AIRFRAMES`, nine entries. The first jet's numbers are all exactly 1 (and 60 missiles): it flies and
fights as it always has. `SHOP` is the same list in the order the hangar shows it: the free one, then cheapest first.

**Each aircraft says its age (round 7)**: `era: 'early' | 'classic' | 'modern'` in every `src/airframe-<id>.js`
(the first jet's is in the table itself): the Pennant early; Bulwark, Longreach and Ironbark classic; Ashwing,
Quickthorn, Wishbone, Switchback and Broadleaf modern. `ERAS` gives the player's words ("Early jet", "Classic",
"Modern"), `eraOf(a)` the era of an entry (modern when it says none). It is carried to the fight, the sound and
the cockpit on `game.progress.airframe.era`, and shown beside the aircraft's name on its card (`#hg-jet-era`).

| id | Name, kind | Price | top | thrust | turn | roll | mass | stall | grip | armour | missiles | special | gun | Its character |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `sf26` | SF-26 Ashwing, all-rounder | free | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 60 | 1 | 1 | no weak point |
| `cj3` | CJ-3 Pennant, early swept-wing jet | 2,500 | 0.85 | 0.82 | 1.02 | 1 | 0.9 | 0.9 | 0.95 | 0.9 | 36 | 0.7 | 1.25 | the cheapest; simple, a good gun |
| `tb12` | TB-12 Wishbone, twin-boom light fighter | 4,500 | 0.92 | 0.96 | 1.08 | 1.4 | 0.8 | 0.85 | 0.9 | 0.75 | 40 | 0.75 | 1 | the lightest, rolls quickest |
| `dl9` | DL-9 Quickthorn, light delta | 6,000 | 0.96 | 1.1 | 1.16 | 1.25 | 0.85 | 0.95 | 0.95 | 0.8 | 44 | 0.8 | 1 | quickest off the mark, sharp |
| `aj8` | AJ-8 Ironbark, straight-wing attack jet | 7,500 | 0.78 | 0.85 | 0.95 | 0.85 | 1.25 | 0.78 | 1.1 | 1.5 | 72 | 1.4 | 1.6 | slowest, toughest, best on ships and ground |
| `st44` | ST-44 Bulwark, heavy striker | 8,500 | 1.1 | 0.95 | 0.86 | 0.8 | 1.25 | 1.1 | 1.1 | 1.3 | 84 | 1.25 | 1 | the fast heavy: second for speed and armour |
| `vg31` | VG-31 Longreach, swing-wing interceptor | 10,000 | 1.22 | 1.08 | 0.88 | 0.9 | 1.15 | 0.9 | 1 | 0.95 | 56 | 0.9 | 1 | the fastest |
| `fs17` | FS-17 Switchback, forward-swept fighter | 11,000 | 0.98 | 1.05 | 1.28 | 1.15 | 0.92 | 0.85 | 0.85 | 0.85 | 48 | 0.9 | 1 | turns tightest |
| `bw52` | BW-52 Broadleaf, flying-wing striker | 12,000 | 0.92 | 0.9 | 0.8 | 0.78 | 1.28 | 0.95 | 1.2 | 1.15 | 96 | 1.65 | 0.9 | carries the most, turns widest |

**In the fight, as the real sums come out (round 5, `hangarnumberstest`):** missile hits to be shot down on Normal,
missiles, rounds of Quartet / Sunlance / Cinder, gun rounds to down a fighter.

| | sf26 | cj3 | tb12 | dl9 | aj8 | st44 | vg31 | fs17 | bw52 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| hits (Easy / Normal / Hard) | 5/3/2 | 5/3/2 | 4/3/2 | 4/3/2 | 7/5/3 | 6/4/3 | 5/3/2 | 4/3/2 | 6/4/3 |
| missiles | 60 | 36 | 40 | 44 | 72 | 84 | 56 | 48 | 96 |
| specials | 16/6/36 | 12/4/24 | 12/5/30 | 12/5/30 | 24/8/48 | 20/8/48 | 16/5/30 | 16/5/30 | 28/10/60 |
| gun rounds | 12 | 10 | 12 | 12 | 8 | 12 | 12 | 12 | 14 |

(The gun rounds row is as of round 8: the gun now fires 18 rounds a second, each taking less, so a fighter takes
twelve of the first jet's rounds where it took ten at 15 a second: the same armour off in a second. `hangarnumberstest`
prints the row as the fight has it.)

The fight rounds specials to whole salvos (`rounds(a, weapon)` in airframes.js does the same sum, and the test holds
the two together), so a multiplier only counts when it crosses a salvo: at 1.5 the flying wing carried 24 Quartet,
no more than the attack jet, which is why it is 1.65; at 1.2 the early jet's gun took 9 rounds to the first jet's
10 (as the gun then was), which nobody would feel, so it is 1.25 (now 10 rounds to the first jet's 12). Armour under 1 does not change the count of missile hits on Normal
(three for all six): a thin skin is felt in gun, flak and crash damage, and on Easy. Left so on purpose: two
missiles to down the cheap aircraft would make them unflyable for a new pilot.

- **What "worth owning" means here** (checked by `hangarnumberstest`): each of the nine is the best at something a
  player can feel or count, and none is matched or beaten on every count (speed, getting up to speed, turn, roll,
  armour, missiles, specials, gun) by another that costs no more. The six the owner was told about are held to his
  words exactly (fastest, tightest, most and widest, slowest and toughest, cheapest, lightest and quickest roll).
- `mass`, `stall`, `grip` as the flying part makes them felt (its `docs/FEEL.md`): a heavier aircraft answers the
  stick later and takes longer to top speed (in proportion to its mass); `stall` multiplies the stalling speed of
  90 m/s; `grip` 1.2 loses a fifth less speed in a hard turn, 0.8 a fifth more. `dl9` and `st44` were given theirs
  in round 4 (the striker's are the flying part's own suggestion; the delta is kept even when slow and in the turn
  so that its words in the hangar are its own).
- `special` multiplies the rounds of every special weapon carried, `gun` the gun's damage, `engines` is 1 or 2:
  `fighting(a)` hands all of it to the fight as `game.progress.airframe` (the arsenal applies them).
- `bars(a)` gives the five bars (Speed, Power, Turn, Roll, Armour; half way is the first jet). Power is thrust
  against weight (`power(a)` = `fly.thrust / fly.mass`): how soon it gathers speed, which is what a pilot feels.
  `hangarnumberstest` asks the flying whether it feels weight and, if it does, holds the bar to it. `handling(a)` gives
  `mass`, `stall` and `grip` as plain words, each only when it is clearly off 1 ("Heavy", "Light", "Steady when
  slow", "Needs its speed", "Holds speed in a turn", "Loses speed in a turn", or "Even-handed"). `carries(a)` gives
  the load ("96 missiles", "specials +50%", "gun −10%", "one engine"). The `about` of an entry is 58 characters at
  most: two lines in the hangar.
- **Flying numbers** (`fly`: top, thrust, turn, roll) are multipliers. hangar.js hands them to
  `flight.setAirframe(fly)`; `flight.tune` is then the airframe's number times the upgrade's (`flight.frame` holds the
  airframe's share). Anything missing or silly counts as 1.
- **Fighting numbers, for the arsenal part.** `game.progress.airframe` is always
  `{ id, name, armour, missiles }` for the jet chosen (read it on `'begin'`):
  - `armour`: how much the jet can take against the first jet's 1. Divide every hit's damage by it (0.8: hits do
    25% more; 1.3: 23% less). It multiplies with the armour upgrade.
  - `missiles`: standard missiles carried before any upgrade, in place of 60. The missiles upgrade adds its 10 a
    level on top (so a level 2 delta carries 64).
  - Until the fight reads it, hangar.js fits both itself (`arm()` there) on `'begin'`, after the arsenal has called
    `combat.setUpgrades`: `combat.up.hit /= armour`, `combat.up.ammo += missiles - 60`, the player's `ammo` set to
    match, and `combat.up.airframe = id` as a mark. **When the fight applies them itself it must set
    `combat.up.airframe`** (any value): the hangar then stands aside, and nothing is applied twice.
- **Shapes** are no longer the hangar's: `docs/AIRCRAFT.md` is the contract. The hangar asks the drawing code for
  an aircraft with `game.jet.setAirframe(id, scheme)` and reads which one is on screen from `game.jet.airframe`
  (or the older `jet.airframeId`): `onShow()` in hangar.js. It asks only when the aircraft or the paint would
  change, because building and painting one takes a moment.
- **To add a jet: one module and one entry in a list.** Copy `src/airframe-dl9.js` to `src/airframe-<id>.js`, then
  import it in `src/airframes.js` and add it to `AIRFRAMES`. Nothing else needs to know: the record, the Jets tab,
  the bars, the medal for owning every jet, the flying, the fight's numbers and the shape builder read that list.
  The module's default export must be plain data (no 3D library, so the record's tests still run in Node):
  - `id` (lower case letters and digits), `name`, `short` (the row in the list), `kind`, `price`, `serial` (painted
    on the fin), `about` (58 characters at most), `fly: { top, thrust, turn, roll, mass, stall, grip }` (each 0.5 to
    2; the last three may be left out), `armour`, `missiles`, `special`, `gun`, `engines`;
  - its shape: `src/aircraft/<id>.js` and the `spec` stand-in, as `docs/AIRCRAFT.md` says (not the hangar's).
  - Try it: `node tools/progresstest.node.mjs` (the entry is sound, the prices still keep the pace),
    `node tools/hangarnumberstest.node.mjs <id>` (it flies; the table still makes nine characters, each worth
    owning) and `node tools/hangartrytest.node.mjs` (it can be shown, tried, bought and chosen).
- **Jets tab:** see "Round 15" above. The line about the aircraft (`about`, 70 characters at most) is in the details on a tall screen and under
  the hangar's title on a short one (a phone on its side): CSS decides (`max-height:480px`), JS fills both. Moving the focus (D-pad) or a tap puts one on show. Choosing the one
  already on show (Cross, Enter, or a second tap) flies it if it is owned and moves to "Try it" if it is not.
  An aircraft looked at but not chosen goes back when the hangar closes or flying starts.
- **An aircraft is built a step a frame (round 10, `src/ahead.js`).** Its shape, its wheels, its first mounting and its
  cockpit are five or six steps, one a frame, begun while the ring is still resting; it goes on show when it is whole
  (`bring`, `coming`; `game.hangar.waiting` names it until then). Once its paint is dry the rows above and below
  are built too, a step every seventh frame. What is built is kept for the visit, as before.
- **The shape waits for the ring to rest (round 6).** The words about a row change at once; its shape is built and
  painted only when the ring has rested on the row for a third of a second (`REST` in hangar.js) with no direction
  held: the D-pad, the left stick and the arrow keys stop the count while they are down, so the pause before a held
  direction starts to repeat (0.42 s in padnav.js) builds nothing either (a direction held for 1.2 s on one row,
  `STUCK`, counts as resting there: the end of the list, or a controller that reports a button it should not).
  A tap, Cross or Enter on a row is a choice and shows it at once. `showJet(id, now)` sets `rest`, the `'frame'` handler counts it down and calls
  `wearJet`; `game.hangar.waiting` is the aircraft named but not yet on show. Why: every aircraft put on show is
  built and its sheets painted, and about 32 in one page lost the picture in round 5. A walk down the nine and
  back up with the D-pad held now builds 2 (it built 16); quick separate presses build only where the ring stops.
  A slow walk that rests on every row still builds every row: that is what resting on it asks for.

## The showroom (round 5)

Opening the hangar calls `game.jet.setStudio?.(true)` and closing it (or starting any flight from it) calls it
with `false`: the drawing code parks the aircraft under lights (LOOK's; nothing happens until it has that name).
The aircraft can be handled wherever the panel is not:
- **turn it**: one finger dragged sideways, the right stick, Q and E (as before);
- **look over or under it**: the same finger dragged up or down, the right stick up and down (`view.tilt`, held
  between 0.2 radians under and 0.9 over; with the studio's floor, no lower than 0.05 under). The camera swings about the aircraft on its own level axis after the
  rig has placed it, so the aircraft keeps its place on screen and nothing assumes which way is up;
- **bring it closer**: a pinch, the mouse wheel, the triggers (right closer, left back), + and − (`view.zoom`, 0
  to 1: a full pinch takes the camera half of the rest of the way in);
- **"Look closer"** (`#hg-look`, bottom left; top right on a tall screen): the panel, the title and the words
  slide away (CSS on `#hangar[data-closer="1"]`) and the aircraft eases to the middle of the screen (`view.look`).
  The same button ("Back to the hangar"), Circle or Escape brings everything back: while the panel is away the
  button carries `data-back` and stands before the panel in the page, and the panel itself is `hidden` once it
  has slid (300 ms), so a controller's ring has only that one button to be on; when the panel returns the ring
  goes back to the button it last had in the panel. The button is hidden while a purchase is being asked about.
  `game.hangar.lookCloser(on)`, `.closer` and `.view` are there for tests.
- **the fixed looks (rounds 6 and 7)**: while looking closer, a row of buttons stands bottom right where the panel
  was (along the bottom on a tall screen; `#hg-looks`): Nose, Cockpit, Tail, Above, Wheels; keys 1 to 5 do the same
  whenever the hangar is open. **The row beside the panel on a wide screen (round 7: 1000 px or more, lying on its
  side) is switched off (round 8, `WIDE_ROW = false` in hangar.js)**: it was never seen in a browser, and by the
  page's own numbers the name of what is moved lands on the record line over "Look closer" there (`#hg-jet-log`).
  The media query is still in the page and does nothing while the row is hidden. To bring it back: `WIDE_ROW =
  true`, move `#hg-moved` clear of `#hg-jet-log`, and picture it with `hangarlooktest wide` (1024x600). `LOOKS` says where the camera stands for each (`orbit`: 0 behind the tail, pi ahead of the
  nose, negative on the left) and how high (`elev`, radians above level, whatever height the rig itself has it
  at). **What each aims at, and how far off it stands, is measured on the aircraft on show** (`aimFor`, from
  `game.jet.model`: its `anchors` and `size`, docs/AIRCRAFT.md), not a share of its length: Nose from ahead, aimed
  at the height of `anchors.gun`, far enough off to take in the span; Cockpit at `jet.eye`; Tail at the middle of
  `anchors.flames`; Above over the middle of its length, far enough to take in span and length; Wheels from ahead of the
  nose wheel and `OFF_NOSE` (0.4 rad) to its lit side, a hand's height over the floor, aimed half way along the
  wheelbase (round 8; the main legs are every point of `anchors.gear` but the foremost): the nose wheel is then on
  one side of the picture and the main legs on the other, and it stands where all of them are in it, on a phone
  upright too, and no nearer the nose wheel than 2.5 m (`need.w` with `need.d`, `need.w2` with `need.d2`: a
  half-width that must fit, and how much nearer or further than the aim it stands). Before, it aimed at the main
  legs from beside the nose wheel, which stood at the picture's edge, or out of an upright one. A Tail
  look at pipes that sit well ahead of the aircraft's end (twin booms) stands straight behind and low instead of
  on the quarter (`need.orbit`, `need.elev`). Each says what it must keep in the picture (`need.w`, `need.h`, half-width and half-height in metres,
  `need.near`, the nearest it may stand, and `need.cap`, the furthest the width may push it); the distance is worked out from the free part of the picture (beside
  the panel, or all of it while looking closer), so the same look fits a phone on its side and upright. With no
  model to measure (a test's stand-in) the pilot's eye and the table's `zoom` stand in. The camera is carried
  along with its aim (`view.aim`: metres from the aircraft's middle), eases there in about half a second and is
  held against the rig's slow circling; any hand on the aircraft (drag, pinch, wheel, right stick, triggers, Q and
  E, + and -) takes it back from where the look left it. `game.hangar.lookFrom(name, snap)` (`null` lets go),
  `.looks`, `.fixed`.
- **the aircraft worked by hand (round 13, in place of "Move")**: "Parts" (`#hg-move`, the last button of the row; the key M) brings out a second row
  (`#hg-works`): what THIS aircraft has to work, a button each, from `WORKS` in `src/hangar-works.js` (`worksOf(model)` asks its movers). See
  "Round 13" above. `game.hangar.move(id)` works one, `move(null)` puts all at rest; `.moves` the ids, `.moved` the words, `.works` the rest. **With no
  `game.jet.show` there is no "Parts" button.** Leaving "Look closer" or the hangar, or another aircraft on show, puts everything back.
  A fixed look is NOT let go by leaving "Look closer": it holds beside the panel until a hand is on the aircraft (on purpose: the keys 1 to 5).
- **the near distance (round 8)**: the rig draws nothing nearer than 1 m (`cam.near`, set every frame in
  flight.js). From 0.45 m over the floor the floor under the bottom of a tall picture is nearer than that (an
  upright phone looks 42 degrees down), so it was cut away along a level line and the reflection under it showed
  through on black: the "dark band" along the bottom of Wheels upright (worked out, then seen gone: 0.45 / 1 m is
  half of tan 42, and the band began half way down the lower half). While the camera is under 2 m over the
  showroom's floor, hangar.js (the end of its `'camera'` handler) sets `cam.near` to half that height (no less than
  0.15 m) and makes the projection again; the rig puts 1 m back by itself on the next frame, so nothing outside
  the hangar is touched. `hangarlooktest` holds it (`near` no more than 0.6 of the height, at Wheels).
- **the floor (round 6)**: when the drawing code is showing its showroom (`game.jet.studio`) and says where the
  floor is (`game.jet.floorY`: its height in world metres as the drawing code gives it; a height against the
  aircraft's own middle is understood too), the camera never comes nearer than 0.45 m above
  it (`ABOVE`), however close and however low: `view.low` is the lowest tilt that allows, worked out each frame
  from the camera's distance, and both the drag and the fixed looks are held to it, so the low looks along the
  floor are there to be had. The number is read with care: a height in the world is taken as one, and a floor
  that is not 0.2 to 15 m under the aircraft is not believed. With a showroom and no `floorY` the old limit stands (0.05 radians under the rig's
  view). The steepest look down is 1.45 radians above level (`HIGH`).
With a controller the D-pad reaches the button along from Back (a phone on its side) or up from the tabs (held
upright): `hangarlisttest` walks the game's own rule over all three sizes with it in place, and `hangarpadtest`
does it on the real page.
Every one of these is in the `'camera'` handler in hangar.js; `still()` in main.js now sends that news too, so
staged pictures show the aircraft where the player sees it.

## This one against the one you fly (round 5)

On an aircraft that is not the one flown, each of the five bars carries a faint second bar with a tick at its end
(a `<u>` over the track, width `--m`): the aircraft you fly. `trade(a, mine)` in airframes.js says the trade in
words: the three largest differences among speed, getting up to speed, turn, roll, armour and missiles (the load
counts for half, or it would always lead; anything within 4% is left out), said in that order, as
"Faster, turns wider, takes more hits"; hangar.js adds "than your Ashwing." The line (`#hg-jet-trade`) and the
record line under it sit in `#hg-jet-log`: bottom left on a wide screen, just above the panel on a tall one, clear
of the aircraft (under the title they lay across its wing on a small phone).

## A record for each aircraft (round 5)

`record.jets[id] = { sorties, kills, time }` (save version 4): what has been flown in each aircraft, test flights
included; `progress.flownIn(id)` reads one (zeros for one never flown) and `progress.seats` counts those flown.
The totals in `stats` are still the sum of them, except in a save from before round 5: flights made then are in
no aircraft's record (nobody noted which was flown), unless the pilot has only ever had the first jet, when all of
it is that jet's. The first sortie in each aircraft (ten seconds, like any sortie) pays `PAY.firstFlight`, 200
credits, once: news `'first-flight' { id, name, pay }`, a notice in flight, a line on the sortie card, and
`lastSortie.first`. The Jets tab says it all in one line: "3 sorties · 12 kills · 14:05 · 2 of 7 missions ·
proving 31.2 s" (the last two from `game.missions.campaign.aircraft` and `game.missions.proving.best`, when the
missions part has them), or "Nothing on record yet. Its first sortie pays 200 credits."

**A page for each aircraft (round 6).** On the Record tab "By aircraft" stands beside Back (`#hg-each`, in the
row `#hg-foot`; no height is added to the tab, which the layout check holds to its fit). It opens `#hg-page` in
place of the tabs: one button an aircraft along the top (`#hg-page-seats`, a row that scrolls sideways, each with
its sorties), then the aircraft's name and whether it is flown, owned or not, its sorties, kills and time, its
rank and quickest win on every mission, and its time and medal on every proving course that can be flown; "Back
to the record" (`data-back`: Circle and Escape) puts the tabs back. The aircraft whose page is up also stands in
the showroom, once the ring has rested on its button. The missions come from `game.missions.listFor?.(id)` if the
missions part ever offers it (rows with `mine`), and until then from what it keeps: `game.missions.campaign.rows`
for the names and the overall bests, and its store key `missions` for `by[aircraft id]` (`rank`, `fast`), with its
own rule that a mission cleared before aircraft were noted counts for all. The proving lines are the missions
part's own for that aircraft (round 8: `listFor(id).proving`, one entry for each course that can be flown, `{ name,
time, medal }`, time and medal null if it has not flown it; a time with no medal is shown without one), and with
no such answer they come from `game.missions.proving` (`courses` with their `medals` times, `best[aircraft
id][course]`). `game.hangar.showPage(id)`
and `.page` are there for tests.

**Proving medals (round 6).** `'proving:end'` with `won` puts the course's medal in the record:
`progress.proved(course, medal)` keeps the best of each course in `record.proving` (`'bronze' | 'silver' |
'gold'`, any aircraft; the save's version is unchanged, a save without it starts empty), and at start-up the
quickest times the missions part holds are read once, so golds flown before this round count. Two medals come of
it: "Gold run" (gold on any course) and "Proving ground" (gold on every course that can be flown: `PROVING` in
medals.js, from the missions part's `ORDER` and `isBuilt`, so a course switched on later joins by itself).
Round 8: there are four, and the range is one of them, which only an aircraft that carries the most flies in gold
time (the first jet is dry half way down and makes bronze). The medal says so in its own words, made from the
tables so they stay true (`provingWords` in medals.js: the count of `PROVING`, and the heavy sentence only while
some aircraft's own course is the range, `heavyNames`: Bulwark, Ironbark, Broadleaf): "Gold on all four proving
flights. The range needs a heavy aircraft." It does not name them, to stay short. `progresstest` holds the words to the tables.

**Proving flight**: an aircraft that is owned has a "Proving flight" button on the Jets tab. It makes the aircraft
on show the one flown and calls `game.missions.prove()` (the course is the missions part's choice, from the
aircraft's own numbers). No missions part, no button; if `prove()` says no, the hangar says "No proving flight
just now".

## Trying an aircraft before buying

"Try it" starts a free flight in an aircraft that is not owned. `progress.tryOut(id)` makes it the one flown
(`progress.trial`, `progress.flying`, and so `progress.airframe`, the flying numbers and the shape on screen) without
saving anything about owning or choosing it (the flight itself counts in that aircraft's record, and pays its
first-flight bonus); `tryOut(null)` hands it back. hangar.js hands it back when `end` is heard (the title
screen is back), and at once if a mission begins. Credits and medals earned on the way are kept like any others.
`progress.lastSortie` carries `jet` and `trial`; the sortie card then reads "Test flight over" and says what the
aircraft costs, and the next time the hangar is opened it opens on that aircraft's row.

## Which aircraft is being flown

`#flown` (an `<aside>`): a nameplate on the title screen, top right (under the game's name on a tall screen), hidden
while the sortie card is up. Its heading gains a star ("Your aircraft ★") once the campaign's medal is held. `#takeoff`: one slim line for four seconds as a sortie starts ("You fly" or "Test
flight", the name, the kind), just under the game's notice line and clear of the gunsight.

## `game.progress` (the saved pilot record)

Saved as JSON under `game.store` key `pilot`, with a version number `v` (4 since each aircraft keeps a record, 3 since more jets, 2 since upgrades; an
older save loads, is given the new parts at their starting values and flies the first jet). A missing or damaged save gives a fresh record;
a half-good one keeps what can be kept.

- `credits`, `stats`, `medals`, `missions`, `upgrades`, `owned`, `selected`, `kills`, `bestRank`: read only.
  - `upgrades`: `{ engine, agility, armour, missiles, flares }`, each a whole number from 0 (as the jet came) to 3.
  - `stats`: `missileKills gunKills sorties time shotDown hits waves cleanWaves bestStreak missionsFlown
    missionsCleared bought earned spent` (`time` is seconds of flying; a sortie counts once it has lasted ten
    seconds; `bought` counts paint schemes, `spent` is credits spent on anything).
  - `missions[id]`: `{ cleared, rank, score }`, the best rank and score so far for that mission.
  - `owned`: `{ jets: [...], paints: [...], weapons: [...] }`; `selected`: `{ jet, paint, weapon }` (weapons are the
    arsenal's ids).
- `earn(n, why)` adds credits; `spend(n)` takes them if they are there and says whether it did.
- `owns(kind, id)` for `'paint'`, `'weapon'`, `'jet'`; `select('paint' | 'weapon' | 'jet', id)`; `price(kind, id)`.
- `airframe`: `{ id, name, kind, armour, missiles, special, gun, engines, fly, era }` of the aircraft being flown (see
  "The aircraft"); `flying` is its whole entry in the table. On a test flight both are the aircraft being tried.
- `trial` (the id of an aircraft being tried, or null; never saved) and `tryOut(id)` / `tryOut(null)`: see "Trying
  an aircraft before buying".
- `buy('paint', id)`, `buy('upgrade', line)` (the next level), `buy('jet', id)`, `buy('weapon', id, price)`: gives
  `'ok' | 'owned' | 'max' | 'short' | 'unknown'`. `give('weapon', id)` hands over a free one.
- `lastSortie`: `{ mode, kills, time, credits, shotDown, medals: [names], jet, trial, first }` for the flight that
  last ended (`jet`: the id flown; `trial`: it was a test flight; `first`: it was the first sortie in that aircraft).
- `jets`, `flownIn(id)`, `seats`: see "A record for each aircraft".
- It sends `progress:change` (the record) after any change, `medal` (`{ id, name, pay }`) when one is earned and
  `first-flight` (`{ id, name, pay }`) when the first sortie in an aircraft is paid.
- `standing`, `promote()`, `news`, `gorge()`, `daily(longest)`: see "A pilot's career".

What pays (`PAY` in progress.js): a kill pays by what went down (fighter 100, drone 40, heavy 250, ace 300, cargo
ship 200, escort ship 400; anything else 100) plus 50 if the gun did it; every enemy down ("wave cleared") 150; a
mission cleared 400 plus 800 / 500 / 250 / 100 for rank S / A / B / C, and 600 more the first time that mission is
won (`firstWin`; one sum, so `lastPay` is the whole of it). A lost mission pays nothing. The first sortie in each
aircraft pays 200 (`firstFlight`; it does not touch `lastPay`, which stays the mission's or the kill's). A medal
may pay (`pay` in medals.js): only the campaign's does, 6,000, and when it comes with a mission's win it is added
to that `lastPay`, so the debrief's credits are the whole of what the flight earned.

## What it all costs (round 4)

Assumed: flying pays about **200 credits a minute**, 12,000 an hour (`PACE` in airframes.js): a wave of four
fighters and its bonus every three minutes of free flight, or a mission of six to eight minutes worth 1,500 to
2,500. Against that:
- the cheapest aircraft (CJ-3 Pennant, 2,500) is 12.5 minutes of flying, 17 at three quarters of that pay; a new
  pilot's first mission won with the lowest rank (2,080 with its first-win bonus) and one wave (550) buy it;
- no aircraft costs more than an hour of flying (the dearest is 12,000), and each costs more than the one before;
- the eight to buy cost 62,000; the whole shop (aircraft, 29,000 of upgrades, 9,500 of paint, 5,000 of weapons) is
  105,500;
- what is paid once in a pilot's life comes off that (round 6: `oncePay(missions)` in progress.js): 4,200 of first
  wins on the seven missions, 1,800 for a first flight in all nine aircraft and 6,000 for the campaign's medal,
  12,000 in all, an hour's flying. So the whole shop is 93,500 of flying, about 7.8 hours: a pilot who buys
  everything as they go gets a new aircraft about every 58 minutes; one who buys only aircraft (50,000 of flying),
  every 31.
`progresstest` holds the prices to these sums, so a change of price or pay that breaks the pace fails there, and
so does a new once-only payment that is not counted (it adds up `PAY.firstWin`, `PAY.firstFlight` and every
medal's `pay` itself and holds `oncePay` to the same).

A friendly aircraft's kill (round 6) arrives as `'kill'` with `'friend'` as how: it pays nothing and counts
nothing (no credits, no kill in the totals or the aircraft's record, no streak, no medal). hangar.js leaves it
out, and `progress.kill` itself returns at once for it.
`'mission:end'` (round 7) carries `kills`, the pilot's own, and `friendKills`: every one of the pilot's kills was
paid and counted as it fell, so `missionEnd` pays the mission's own sum (400, the rank, 600 for a first win) and
reads neither number; a mission pays the same however many the friends shot down (`tools/progresstest.node.mjs`
flies it both ways). The gun fires 18 rounds a second on every aircraft (the arsenal's number; `gun` multiplies
the damage of each round, so the Pennant's fighter falls to 10 rounds, about 0.55 s on target, not 12).

It hears `begin`, `end`, `kill` (enemies left, how, and the enemy if the fight sends it), `hit` (damage; 100 is shot down),
`respawn`, `wave`, `clear` and `mission:end` (`{ id, won, score, rank, ... }`; one with `quit: true` and not won is
left out altogether: not flown, not a defeat).

## Upgrades (`src/upgrades.js`)

Five lines, three levels each, the same price ladder for all: 800, 1,800, 3,200 credits (29,000 for everything):
a first level after one or two sorties. "What it all costs" above has the whole shop.

| Line | Applied by | Level 1 / 2 / 3 |
| --- | --- | --- |
| engine | `flight.js` (`ENGINE`) | top speed x1.04 / 1.08 / 1.12, thrust x1.15 / 1.3 / 1.45 |
| agility | `flight.js` (`AGILITY`) | pitch and turn rate x1.05 / 1.1 / 1.15, roll and banking x1.08 / 1.16 / 1.24 |
| armour | the arsenal (it reads `game.progress.upgrades` on `begin`) | the hangar SAYS: hits do 10 / 20 / 30% less damage |
| missiles | the arsenal | the hangar SAYS: 70 / 80 / 90 carried (from the chosen jet's own number), 1 / 2 / 3 more presses of each special, loaded 8 / 15 / 22% quicker |
| flares | the arsenal | the hangar SAYS: 4 / 5 / 6 carried |

`flight.setUpgrades({ engine, agility })` sets `flight.tune` (`top thrust turn roll`); every number is exactly 1 at
level 0, so an unupgraded jet flies to the last digit as before. hangar.js calls it at start-up and on every
`progress:change`. The words for the three fighting lines come from `FIGHT` in upgrades.js: keep it the same as
the fight's own numbers, or let the arsenal say it: if `game.arsenal.upgradeInfo(line, level)` exists and returns
words, the hangar shows those instead.

## Loadout (the special weapon)

The Loadout tab lists `game.arsenal.weapons` (name, `about`, `carried`, `range`); with no arsenal the tab is hidden.
The first weapon in that list is free, the rest are priced by their place in it (`WEAPON_PRICES`: 0, 2,000, 3,000,
then 4,000). The choice is `game.progress.selected.weapon`, and hangar.js calls `game.arsenal.select(id)` at
start-up, when the choice changes and at every `begin` (unless the page address has `?special=`, which is for
testing). Swapping in flight is the arsenal's business and still reaches weapons that are not owned:
`game.progress.owns('weapon', id)` is there for it to ask.

## Spending

Every Buy button first puts a question in place of the tabs (`ask()` in hangar.js): what it is, what it does, the
price and what will be left, with Cancel (`data-back`, so Circle and Escape cancel) and Buy. Nothing is spent
until Buy is pressed there.

## The sortie card

`#sortie` (an `<aside>`, so the menu navigation leaves the controller with the title screen). When a free flight
ends (`end`), it shows kills, time, credits and medals from `progress.lastSortie` under the game's name (and, after
a test flight, that it was one and what the aircraft costs). A tap,
Circle or Escape puts it away, and so does starting anything else. No card after a mission, or after a false start
(under ten seconds and nothing shot down).

## `game.hangar`

`open({ tab: 'jets' | 'paint' | 'upgrades' | 'loadout' | 'record' })` (or just `open('jets')`), `close()`, `isOpen`,
`lookCloser(on)`, `closer`, `view`, `lookFrom(name, snap)`, `looks`, `fixed`, `move(to)`, `moves`, `moved` (see "The showroom"), `waiting`
(see "Jets tab"), `showPage(id)`, `page` (see "A page for each aircraft"), `showSheet('go' | 'book')`, `sheet`, `record` (round 12). Opening hides `#start`
and sets the music to `'hangar'`; closing shows `#start` again and sets `'title'`.
While it is open the camera is turned a little after the rig has placed it (on main.js's `'camera'` news), so
the jet shows beside the panel and not behind it. The turn eases away when it closes and stops when flying begins.

Notices: while the hangar is up, its notices ("Medal earned", "... is yours") show in `#hg-note` under the hangar's
title, clear of the panel, instead of on the game's notice line (`tell()` in hangar.js). Sounds used only once they
are in `src/sounds.js`: Sundial `upgrade` (an upgrade bought) and `newWeapon` (a weapon bought), effect `card`.

## Medals (`src/medals.js`)

Thirty-nine (round 11's are under "A pilot's career"; round 12's `home-again` and `ten-landings` have `needs: 'landing'`: listed only when `game.landing` is there): `proving-gold` and `proving-all` (round 6: see "Proving medals"), and the ten from the start, `first-upgrade`, three for aircraft (`three-jets`, `six-jets`, `all-jets`: own
three, six, every one), `every-seat` (a sortie in every aircraft; a test flight counts), one for clearing each of
the seven missions, `every-kind` ("All trades": win a mission of every kind), and `campaign` ("Campaign star":
every mission cleared). The campaign's is the one medal that pays (`pay: CAMPAIGN_PAY`, 6,000 credits: any one of
the first four aircraft outright): progress.js pays a medal's `pay` the moment it is first held, and to an older
save that already deserves it as it loads, so it can never be paid twice or missed. The missions' news
`'campaign:done'` arrives just after; the hangar uses it only for Sundial's word (`campaignMedal`, once recorded). A mission's kind is its own `kind` if it has one, else what its first part asks for (`missionKind`
in medals.js: destroy is a dogfight, protect a defence, sink a strike, survive a hold-out); `MISSION_KINDS` is the
kinds there are missions for, so a new kind of mission joins the medal by itself. Medals pay nothing.

## Paint

`game.jet.setPaint(scheme)` puts a scheme from `PAINTS` (paint.js) on the player's jet. It repaints a 2048 x 2048
colour sheet of the player's own, so call it when the choice changes, never every frame. `jet.paint` (the plain grey
sheet the enemy jets borrow in combat.js) is never touched; `jet.paintId` is the scheme being worn.

A scheme is plain data: a base coat, optional `under` and `fin` coats, overlay tints for the lighter and darker
panels, marking colours, and a list of flat `shapes` in metres (see the top of paint.js). To add a scheme, add an
entry to `PAINTS`; to add a medal, add an entry to `MEDALS` with a `test(record)`.
