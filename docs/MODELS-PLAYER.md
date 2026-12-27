# The player's jets: how the models are built (JETS bot)

- `src/airframe-kit.js`: the kit. Functions that take measurements and return geometry with paint coordinates.
- `src/jet-detail.js`: the first jet (SF-26) rebuilt from the kit: same design, same size, same paint layout as
  `src/jet-shape.js` (the numbers are copied, and `tools/jetdetailtest.node.mjs` fails if they drift apart).
- `src/aircraft/vg31.js`, `bw52.js`, `tb12.js` (round 4), `dl9.js`, `st44.js` (round 5): whole aircraft built with the kit, each
  `export function build({ far })` in the format of `docs/AIRCRAFT.md`. See "The three round 4 aircraft" below.

Look at any model in seconds: `flock -w 300 /tmp/chrome.lock node /home/claude/run/tools/modelshot.mjs <worktree>
src/aircraft/index.js:assembleAircraft shots/x.png '{"args":["vg31"]}'`; `tools/modelviews.mjs` has ready-made
exports (`vg31`, `vg31Full`, ...: at rest, and with every control full) for the viewer's `compare`, which cannot
take arguments. Tests (both in `bash tools/check.sh quick`): `node tools/jetdetailtest.node.mjs` (the first jet)
and `node tools/modeljetstest.node.mjs` (the five: every mover a closed solid facing outward, every control
moving its surface the right way, the wing's sweep, the far-off versions), `node tools/geartest.node.mjs` (all
nine standing on their wheels).

## Round 14: the wheels meet the ground

**The legs give** (`src/aircraft/touch.js`, `jet.touch`): in the air every leg hangs 0.11 m longer than it stands (`HANG`); near the ground it takes
that up, so the tyres never go into the runway; as they meet it (news `landing:wheels`, or `touch.hit(k, front)`, which the replay calls) the leg goes in up to
0.18 m on a spring and comes back in about a second, and the whole body sinks and rises with it. Braking puts weight on the nose leg, and he rocks back
as he stops. It goes by `game.landing.run` (its `h`) or the take-off film; in flight, wheels up, it returns at once.
- Inputs, written by `touch` after the easing: `press` and `dip` (metres the main legs and the nose leg have gone in, below 0 longer), `spin` and `spinN`
  (radians). Movers: every leg is `...Leg` (barrel), `...Foot` (piston, link, axle, hubs), `...Tyre`; the foot slides as the nose foot did in round 13.
- **The wheels turn**: five dark openings a hub face are part of the black tyre's shape (20 triangles a wheel); a fifth of a turn looks the same again. They spin up
  over about a tenth of a second and are never shown faster than 24 rad/s, or they would seem to run backward.
- **Brakes**: `touch.heat` gathers what the brakes take out of him; from about a third they glow dull red inside the main hubs, in the dark only (one draw call,
  only then). **Sparks**: a hook that missed the wires throws them until he is off the deck (`bit` pieces of `combat`).
- The launch bar has an input of its own, `bar` (`flight.bar`, set by the take-off film): `squat` alone pulls the nose down, as in the wire.
- Test: `tools/touchtest.node.mjs` lands all ten and measures every tyre against the ground. Places in `src/jet-join.js`: 23 of 24 are taken with the wheels down.

## Round 13: the ship's deck, and which side was hit

**The hook** (`src/aircraft/hook.js`, table `HOOKS`: where its pivot is and how long it is): a banded shank in a dark slot under the tail, driven by
the input `hook` (`flight.hook`, 0 to 1, about a second down). Up, it lies inside the skin and is not drawn; down, with the wheels on the deck its claw
is 2 cm over it, so with the nose up on the way in it hangs lowest of all. `model.anchors.hook` is the claw's throat, down: where the wire is.
**The catapult** (`flight.squat`, 0 to 1): the nose leg is in two pieces now. `noseFoot` (piston, link, axle) and `noseTyre` slide 0.15 m (`SQUAT`) up the
leg. A mover can only turn, so they turn by a hair about a hinge 40 m away. `launchBar` swings down from the foot by two thirds of the way; not drawn at 0.
`leanOnNose` (called in `Jet.update`) tips the whole aircraft about its main wheels, so that all of them stay on the deck: whoever moves the aircraft
keeps `flight` level and does nothing about it. A new aircraft needs a line in `HOOKS`; without one it has no hook and its nose leg does not give.
- Cost: 188 to 224 triangles an aircraft (the SF-26 paid with 26-sided wheels, was 30). In flight nothing; hook down one draw call; on the ground one more.
- `m.only` in `src/jet-mount.js`: a mover drawn only while its own input is above 0. Test: `tools/hooktest.node.mjs`. See it: `'{"hook":1,"gear":1}'`,
  `'{"squat":1,"bar":1,"gear":1}'` in softview.

**Damage by side**: `jet.hurtSide` is 1 (the table as it stands: first hole in the right wing) or -1 (all of it mirrored: `mirrored(spot)`), chosen in
`showHurt` when the first hole opens: from the missile's way (`combat.hitFrom`), else from where the nearest enemy is. It stays until the aircraft is
whole again, and a replay keeps it. Both sides are cut ahead in one go (a piece has seven lists: whole, 1 to 3, 1 to 3 mirrored), so it costs
nothing in the fight: up to 390 KB for all corners. LOOK's soot takes the same sign. In softview: `'{"hurt":3,"side":-1}'`.
**Plates fly off** (`shed`) as a stage is reached: one or two a hole, in `combat.bits` (the fight's own loose pieces: no draw call of ours).

## Round 12: hit, and the small parts

**Damage** (`src/aircraft/hurt.js`): three stages (`hurtStage(damage)`: from 20, 48 and 74 of 100). `Jet.update` calls
`showHurt(jet, damage, studio, dt)` every frame, so flight, replay and photo mode show it, and a new flight starts whole.
- The places are a table, `HURT_SPOTS` in `src/aircraft/hurt-spots.js`, made by `node tools/hurtspots.mjs [copy.json]` from the plan
  at the top of that tool ("left wing, 42 % out"). Change the plan and run it: never the numbers. LOOK's soot uses the same table.
- Kinds: `through` (a hole in a wing, one sees the sky past the ribs), `hole` (in the body, a dark floor behind frames), `panel` and
  `door` (the plate cut out hangs on one long edge), `bite` (out of a moving surface's trailing edge), `petal` (of a pipe, bent out), `tip`
  (all of a fin above a ragged line; the light strips and wicks up there go too). Every hole gets torn tongues in the aircraft's paint.
- How: the skin is cut in memory about 1.5 s into the first flight of an aircraft, about a millisecond at a time. That gives one triangle
  list a stage; new corners go to the end of the piece's own. A stage is another list in the same mesh, filled up with triangles of no
  size, so `userData.open` and the draw range go on working. No draw call, no material, no texture. +1,500 to 3,100 triangles at stage 3.
- Torn edges, ribs and the backs of plates lie on the sheet's burnt-metal patch (`withRibs` makes it bare metal, over any soot), the dark insides on the black one. A new aircraft needs a line in the plan; without one it stays whole.
- See it: `node tools/softview.mjs shots/x.png rear sf26 '{"hurt":3}'`, or one place close up: `'{"hurt":3,"spot":6}'`. Test: `tools/hurttest.node.mjs`.

- The shaders of the jet (skin, soot, holes, glass, pipes, pilot) are put together and compiled without a browser by `node tools/jetglsltest.node.mjs`,
  in seconds: run it after any change to a material on the aircraft. Its texts stay in `shots/jetglsl/`.

**The pilot**: the visor is a smoked mirror (it glints as the head turns), the neck reaches 57 degrees to the side and 34 up, and the seat has
ears, rails and two yellow handles (`KINDS.handle`), all under the glass.

**Weapon bay doors** carry a frame, ribs, a pipe and hinge arms (`K.doorFrame`), in the door's own mesh and the belly's colour. The faces that lie on the
door are left out (six ribs at most, about 100 triangles a door), so that the flying wing with its four doors stays inside the allowance.

**Drop tanks** (`src/aircraft/tanks.js`, table `TANKS`): six aircraft carry a pair from the first picture of the take-off film. They go when an enemy is
within 6.5 km, a missile is about or the player shoots (never in the first 2.5 s), fall and tumble for up to 9 s, and then nothing is drawn.
One draw call, 870 triangles, only for that time. `'{"tanks":1}'` in softview; test `tools/tanktest.node.mjs`.

## Round 11: finer, real wells, weapon bays

**The allowance** is 32,000 triangles for the player's own aircraft, all in (up to 27,000 flying; wheels, wells and bays are not
drawn in flight). The ST-44 is nearest, 250 short. `finer(n, from, k)` in the kit raises the counts the aircraft files give for
round things (`pod`, `intake`, `nozzle`, `canopy`): the numbers in those files mean what they always did. `pod`, `podBody` and
`podJoin` lay one smooth curve through a pod's stations (`profile`).
- **Friends do not grow**: `buildAircraft(id, { plain: true })` builds with `GRADE.plain` on (the round 10 counts, no small
  hardware, no wheels), and `src/friend-shape.js` thins that. Anything new and small: leave it out while `GRADE.plain`.
- **Built in many short steps**: each shape is a generator (`steps`, with a `yield` between its parts), `K.whole(steps)` is
  `build`; `gearSteps` the same. `stages` in `src/aircraft/index.js` runs them, `src/ahead.js` does as many a frame as fit in 3 ms.
- **Pipes**: outer petals are plates with turned-down edges, each with a hinge bracket, every other one with a link; inner petals ribbed.
- **Control surfaces** (`foil`'s `roll` and `lip`): a rounded front edge, and 4 mm of raised lip ahead of the gap.
- **Launch rails**: `K.launcher` (squared beam, raked nose, collar, dark slot); `K.pylon` and `F.rail` use it, and the wingtips.
- **`K.tipJoin`**: the hollow join where a fin stands on a wing's tip (DL-9) or a tailplane's (ST-44).

**Wells and bays** (`K.openings`, `K.well`, `src/aircraft/gear.js`). The skin over a well is cut along the bay's edges and its triangles
go to the END of the skin's list; `skin.userData.open` says how much of the list to draw with the wheels down (`gear`) or only
the weapon bay open (`bay`), and `poseMovers` sets the draw range. So a shut aircraft is one whole skin and costs no draw call.
**Whoever changes the order of the skin's triangles after `gearSteps` breaks this.** In the well: dark walls and roof (`darkWells`)
and pale frames and pipes (`wellFrames`, the `gear` material): one draw call more on the ground than before.
- A weapon bay is one line in a shape: `out.bays = [{ x0, x1, z0, z1, deep }]` (seen from above, metres), and rails
  `{ at: [x, y, z], bay: true, leave: [x, y, z] }`: `leave` is where the missile is let go (`_rail` in `src/combat.js`). SF-26: one
  bay, two long missiles, its short ones still on the tips. BW-52: two bays, all four inside.
- The input `bay` (0 shut, 1 open): `Inputs.openBay()` on the news `'rail'` for a rail inside; open in 0.2 s, shut 0.9 s later. It stands
  open in the showroom (`REST` in `src/jet.js`). `flight.bay` opens it too (for a replay or a film; nobody sets it yet).
- `tools/baytest.node.mjs` proves all this. `softview` takes `{"gear":1}`, `{"bay":1}` and `{"stores":1}` (missiles on the rails).

**Stores** (`src/aircraft/stores.js`): the two missiles are built there now (396 triangles each: seeker glass or pale nose, joints,
bands), to the flying missile's measurements.

## Round 10: bodies that flow, and a pilot who looks about

**The soft joins** (`K.fillet({ body, at, normal, from, r, out, to, K, M, fine, uvUp, uvDown })`): a blend where a wing or a fin grows
out of the body, on both faces. It walks each of the wing's own chord lines (`K`: the same number the wing was built
with, or the two edges cut in and out of each other) from `from`, a span inside the body, out to where it leaves the
skin; goes `r` metres up the body's section and `out` metres along the wing, and lays a curve between that leaves each
skin along that skin. It starts from nothing at the leading edge and runs out at the trailing edge. `to` keeps it off a
control surface; `fine` puts extra lines in along a long root (DL-9, BW-52). A fin on a boom: `body: K.podBody({...})` with the
pod's own numbers (TB-12). It is painted with the body's sheet.
- `K.fuselage` takes its normals from the body's curve (`K.bodyNormal`), not from its triangles. So the joins take over
  its light without a line, and fewer rings do: that paid for the joins.
- `K.rooted` and `K.rootBlade`: a leading edge that curves forward into the body (AJ-8, CJ-3, ST-44; the slugs that stood on two of
  them are gone). `rooted` gives the wing's stations with the root drawn forward (hand it to `fillet`), `rootBlade` the skin.
- `K.cowlJoin` (or `join: { body, inner, r }` in `K.intake`) and `K.podJoin`: the same join round an intake's cowl and round a boom.
- `K.nozzle`'s collar is narrower ahead of the body's end: its front edge came up through the skin in steps on three twins.
- `K.splitter`: the thin plate a hand's width off the skin at an intake's inner side, with a dark slot behind it. Give it
  intake()'s own numbers and `lip`, the mouth's z. `ahead: 0` where the nose wheel's doors come close (VG-31).
- The SF-26's intakes are bigger and their trunks sink into the belly ahead of the main wheels (they ended in a step).
- Any change to a shape can move what `gear.js` finds: run `tools/geartest.node.mjs`, which prints the new numbers.

**Surfaces.** The gap round each is 24 mm (was 14: at that width it broke up into dashes). Its walls take the sheet's dark corner
(`'dark'` in `foil`'s `walls`), so it is dark from wherever you look into it. `tools/surfacestest.node.mjs --list` prints how far
each one moves for each control on all nine, and proves the way. The SF-26 has no air brake: its rudders splay instead
(`brake` in `firstJet`, `src/aircraft/index.js`).

**Petals.** No aircraft has movers for them now (TB-12 and DL-9 did: twelve draw calls each, and their inner petals stood still).
`withPetals` in `src/jet.js` draws the last metre of every pipe, inside and out, in toward its middle at low thrust.
`K.petals` is still in the kit, unused.

**The pilot** (`K.crew`, `src/pilot-suit.js`): one piece, one draw call: helmet, visor, mask, hose, shoulders, arms, straps. The paint
coordinates are not paint: u is what a corner is made of (`KINDS`), v how much it turns with the head; `neck` is the
point it turns about. `makeSuit` is the material and does the turning on the graphics card; `turnHead` sets two
numbers a frame, toward `combat.target` within reach of a neck, else into the turn. `tools/pilottest.node.mjs` guards it.
`crew()` no longer gives a `visor`.

**To look at them without a browser** (no queue, about half a second a picture): `node tools/softview.mjs shots/x.png front|rear|join|canopy [ids] ['{"pitch":1}']`.
An id with `:old` after it is drawn from a copy of `src/` kept in `shots/old/src`, for a before and after. In Chrome: `tools/flowviews.mjs front | rear | join | under [ids] [look]` prints the viewer's options for `src/aircraft/flow-show.js:whole`.

## Round 9: canopies, jet pipes and small parts

**The canopy** (`hood` and `canopy` in `src/airframe-kit.js`; the old `bubble`, `wellOf` and `hoop` are gone). One line of
measurements an aircraft gives one smooth surface:

```js
const CAN = K.hood({ topY, z0: -6.95, z1: -1.4, crown: [-4.6, 1.16], wide: [-5.0, 0.5], end: [-3.6, 1.06, 0.42], lean: 22, bend: 0.8, blunt: 0.7, tail: 0.36 });
const can = K.canopy({ hood: CAN, bowZ: -5.6, bow: 0.036, slant: 0.22, uvSkin: uvTop });     // { glass, fairing, frame, struts }
```

- `z0` is where the windscreen leaves the nose, `crown` the highest point (z, height), `wide` the widest (z, half-width),
  `end` where the glass stops (z, height, half-width), `z1` where the painted fairing behind it has become the body.
  `lean` 17 is an upright bubble, 34 a low flush glass; `bend` near 1 bends evenly, near 0 is a straight raked
  windscreen; `blunt` is the foot's roundness from above. If the fairing would dip into the body, `z1` comes forward.
- How it stays smooth: the slope of the crown and of the sill only ever falls, and the bend changes slowly (`ease` finds
  the slowest change that ends at the right height); every section is part of one ellipse; the foot is a smooth curve
  laid through the body's own line (`fitted`), because the body is made of short curves whose joints would show in the
  reflections. Normals come from the curve. The body's own spine hump now starts BEHIND the glass (it lifted the sill).
- `CAN.at(z)` gives `w`, `foot` (also `base`) and `top`; `CAN.point(z, a)`, `CAN.normal(z, a)`, `CAN.over(x, z)` (the
  glass's height), `CAN.well(zA, zB, inset, n)` (for `paint.well`).
- The pieces: a sill rail in the body's paint all round the foot (in `fairing`, so in `skin`), a dark seal line, the bow,
  `hoops` and the last hoop (`frame`); `slant` slopes the back edge (the fairing's lip lies over the glass, whose own
  stations stay level because `cockpits.js` measures the sill by them); `struts` run down an old windscreen and go in
  `seat`, which is not drawn from the seat. `paintFrom` and `paintOut` move where the fairing and the rail take their
  paint: the sheet is dark under the glass, and round the first jet's canopy.
- **Moving a number**: run `node tools/canopytest.node.mjs` (it prints rake, crown and bow for each), then
  `cockpitstest`: the bow must stay some 15 degrees above the eye or it crosses the head-up glass. The first jet's numbers
  are in both `src/jet-shape.js` and `src/jet-detail.js`.

**The jet pipes** (`nozzle`): flat inner petals from the lip in to a throat (0.84 of the exit's radius, two fifths of the
way in), two burnt rings, a flame holder of two rings on eight spokes, the turbine's cone, the lit wall. `tail` (where
the body's skin ends) keeps the ring inside the body up to there; without it the two cut through each other in a row
of teeth. `inner: false` for a pipe with eyelids. They still open by the shader in `src/jet.js` (`withPetals`).

**Small parts**: `wicks` on any `flyingSurface` (thin rods on the outer half of its control surface), `probes`,
`louvres`, `muzzle`, `tracks` (flap-track fairings) with `under(at)`, `bodyStrip` (a light strip that hugs a curved body).
`crew({ head, hood })` adds the coaming over the instruments (the pilot: see round 10).

**Open wheel bays**: `darkWells` in `gear.js` is one dark sheet over each bay, 15 mm off the skin and inside the shut doors
(20 mm): the legs stand in a dark well. It is a mover on `gear` that hardly turns, so it is not drawn with the gear up.

**Triangles**: stations of a wing that a straight line between their neighbours already gives (to 2 mm) are left out
(`needed`); that paid for everything above. **Build time**: `bellyOf` looks in a 0.4 m slice of the skin and `skinGrid` only
where the legs reach.

**Looking**: `src/aircraft/canopy-show.js` with `tools/canopyviews.mjs` (`nose`, `whole`, `under`, `tails`: all nine on one sheet):
`modelshot.mjs <worktree> src/aircraft/canopy-show.js:nose shots/x.png "$(node tools/canopyviews.mjs nose)"`.

## Round 8: the folds kept as numbers, and every leg watched going up

- **Building an aircraft does not search.** What `solve` found for each leg is kept in `SETS` in
  `src/aircraft/gear.js` as `fold: { nose: [h, phi, psi, deg], main: [h, phi, psi, deg] }` (the hinge `h` metres
  inside the skin, pointing `phi` degrees round from the right wing toward the tail and `psi` up, the leg turning
  `deg` about it). `solve` weighs that one fold alone, so the bay, the doors and the link come out exactly as the
  search made them. The search still runs for an aircraft with no `fold`, or whose kept fold no longer fits.
  **After moving a leg or changing a skin, run `node tools/geartest.node.mjs`**: it builds every aircraft again
  with the search on (`GEAR_SEARCH.always`) and fails "the kept fold is the one the search finds", printing the
  line to write into `SETS`. `GEAR_FOLDS[id].nose.searched` says whether a build searched.
- **Where the build time really goes** (`node tools/jetstime.node.mjs`; `SEARCH=1` in front searches every build,
  as before round 8). With the engine warm an aircraft builds in 20 to 25 ms: its shape 7 to 12, its gear 10 to
  12. Of the gear's share the search was only 0.5 to 2.7 ms; `bellyOf` (it looks at every triangle of the skin for
  every point asked) is about 6 and `skinGrid` about 3. The next saving is there: sort the skin's triangles into
  squares once, so that both look at the few triangles near a point.
- **Watching the gear go up**: `src/aircraft/gear-show.js:goingUp` draws one aircraft at gear 0.8, 0.6, 0.4 and
  0.2, its side along the top and its belly (turned to the camera and the light) underneath, no floor:
  `modelshot.mjs <worktree> src/aircraft/gear-show.js:goingUp shots/up.png '{"args":["dl9"],"views":[[90,0]],"w":3800,"h":1100,"cols":1,"sky":"noon"}'`,
  then cut the big picture into pieces to look closely. `row(...ids)` stands several aircraft wing tip to wing tip.
- **A dark floor under the glass: tried, and taken out again** (the painter does it since: `glassPlan` in `src/jet-mount.js`). A dark sheet 2 cm above the skin under the whole
  of the glass (made by `K.canopy` from the body's `topY`) was built and measured, then put back as it was: the
  outside model is still drawn from the pilot's seat, with the cockpit opening cut out of the skin
  (`skin.alphaTest` in `src/jet.js`) and `dark` not hidden, so a sheet over the whole footprint would lie across
  that opening and hide the cockpit below the sills. To do it right the sheet must leave the opening's span out
  (`CAN.well(zA, zB)`: only ahead of zA and behind zB), or go in a piece that the cockpit view hides.

## Round 7: an undercarriage that can be watched going up

`gearFor(id, shape)` now FINDS how each leg folds instead of swinging it 88 degrees to lie under the belly.
- **The fold** (`solve` in `src/aircraft/gear.js`): the hinge sits `h` inside the skin (0.12 to 0.54 m) and the
  leg turns once about it. Tried in this order: straight forward or back, sideways toward the middle line, then
  a hinge skewed in plan or tilted (the wheel then moves inward and twists as it goes). The first way that puts
  every outer point of the leg 3 cm or more inside the outline wins. "Inside" is measured on `skinGrid(skin)`:
  the skin's lowest and highest surface every 5 cm. Rejected: a fold that passes through a missile's room on the
  way, a right leg that crosses the middle line, a bay whose open door would reach a missile.
  `GEAR_FOLDS[id]` holds what was found (`h`, `axis`, `turn`, `margin`, `bay`, `doors`); the left main is the
  right one mirrored. `legPoints` lists the leg's outer points and must be kept in step with the kit's `gearLeg`.
- **The timing, from clamped straight-line drives only.** A leg and its tyre ride `...Bush`, which rides
  `...Pin` (two plain tubes along the hinge, so their own turning is not seen). Pin and bush each turn 0.75 of
  the fold; the leg turns back on them, stopped at a third of that. Together: the leg stands still from gear 0
  to 1/3 and swings the whole fold from 1/3 to 1, and no piece has a `max` over 90 degrees (the lead's rule).
  A door rides a short `...Hinge` knuckle the same way: shut until 0.035, wide open (79 degrees) at 1/3.
  So going up: legs in by 1/3, then the doors close over them.
- **Doors**: the bay is the stowed leg's outline seen from below plus where the leg crosses the skin on the way.
  Two doors on its long edges, or ONE as wide as the bay hinged away from a store (VG-31, BW-52). A door edge is
  pulled in off a steep body side.
- **Changed to make it fit**: the BW-52's mains stand at x 2.15 (were 3.5: the wing there is 0.33 m thick and no
  wheel goes in), wheels 0.34 m; the TB-12's main wheels are 0.26 m (the boom is slim); the ST-44's wheels have
  12 sides (were 14) to pay for the pins. The stays end ON the hinge line (they turn with it and go nowhere).
- **Proved** by `node tools/geartest.node.mjs` at gear 0.75, 0.5, 0.25 and 0.02: nothing in a missile's room;
  a leg or tyre crosses the skin only inside its bay; at 0.25 no leg, wheel or pin, and at 0.02 nothing at
  all, is more than 5 cm outside the outline. It prints each aircraft's fold.
- **Still not there** (round 9 added dark sheets over the open bays): no wells are cut in the skin (a stowed leg is simply inside it); the doors stay open with
  the gear down; the oleo does not shorten. The search runs every time an aircraft is built: on the busy test machine `gearFor`
  took 77 to 345 ms an aircraft against 49 to 140 ms before. To take that back, keep what `GEAR_FOLDS` holds as
  numbers in `SETS` and search only when an aircraft has none (the test would then prove the kept numbers).
- **Not yet seen moving in a browser**: the travel is proved by measurement in `geartest`, not by eye.

## Round 6: every aircraft on its wheels

`src/aircraft/gear.js` gives all nine aircraft an undercarriage (`gearFor(id, shape)`, as "Undercarriage" in
`docs/AIRCRAFT.md` says). It never touches a shape module: `src/aircraft/index.js` hands it what `build()` returned
and adds what comes back.

- **One line of measurements an aircraft** (`SETS` at the top of the file): `sit` (how far the aircraft's own zero
  line stands above the ground), a `nose` leg (`z`, tyre `r` and `w`, `wheels: 2` or `fork: true`) and the right
  `main` leg (`x` where its wheels stand, `from` where it is hinged if it splays, `fold: 'fwd' | 'aft' | 'in'`).
  The left main leg is the right one mirrored.
- **The belly is measured, not typed in**: `bellyOf(shape.skin)` drops a line straight down through the skin's
  triangles, so a leg's hinge is 5 cm inside the skin wherever you put it, and the doors are cut to the skin.
- **The ground is one height** for all three legs (the aircraft stands level by construction) and is never nearer
  than 0.3 m to anything hanging under the aircraft: `lowestOf(shape)` looks at every piece (movers at their
  hinge) and a missile under every rail (0.35 m down, fins 0.2 m lower). If `sit` is too low it is raised: the
  VG-31 and BW-52 sit where their belly missiles put them.
- **Pieces**: `noseLeg`, `mainLegR/L` (material `'gear'`), `noseTyre`, `mainTyreR/L` (`'tyre'`), and two doors a bay
  (`noseDoorR/L`, `mainDoorInR/L`, `mainDoorOutR/L`; skin, painted as the belly under them). Legs and tyres are built
  standing DOWN and stowed 88 degrees about their hinge (`K.stow`), so their rest is up and `gear: 1` brings them
  down; doors rest shut and open 80 degrees. `anchors.gear` has one point under every wheel.
- **Up means not drawn.** There are no wheel wells: a stowed leg lies along the belly. `poseMovers` in
  `src/jet-mount.js` hides every mover driven by `gear` alone until the input `gear` is above zero (two lines of
  mine there this round).
- **Where each one carries its gear**: SF-26 twin nose wheels, mains on the body's shoulders; DL-9 a fork at the
  nose, mains in the wing roots inside the inner pylons; ST-44 two wheels a leg all round; CJ-3 mains splayed from
  the body, close together (its wing is too high); TB-12 a fork under each boom folding back into it; AJ-8 short
  thick legs from the body's lower corners, fat tyres; VG-31 mains from the body under the fixed gloves; FS-17 nose
  leg under the cockpit; BW-52 mains 7 m apart out in the wing.
- **Kit, added this round** (nothing existing changed): `wheel` (tyre and dished hub), `gearLeg` (outer tube,
  gland ring, bright oleo, scissor link, stay, retraction jack, landing light, one wheel beside the leg or in a
  fork, or two),
  `gearDoor`, `stow`, `rod`, `bar`; and the FOES bot's `slat` and `eyelid`, copied in unchanged
  (`tools/modeljetstest.node.mjs` proves they give the same pieces as `src/aircraft/foes-kit.js`).
- **Looking and checking**: `src/aircraft/gear-show.js:standing` is the aircraft gear down on a floor with a plain
  missile under each rail (`'{"args":["vg31"]}'`, or `["vg31",{"floor":false}]` to see it from below; a view may be
  `{"from":[x,y,z],"at":[x,y,z],"fov":32}` for a close-up of a leg). `node tools/geartest.node.mjs` proves each one
  level, 0.3 m clear everywhere, nothing through the floor, tyres touching it, legs clear of the stores, and a
  wheelbase and track it could taxi on; it prints the numbers.
- **Budget**: the undercarriage is 3,100 to 3,800 triangles an aircraft (my own limit: 4,000) on top of the shape's
  16,000; the lead's hard top is 20,000 and the ST-44 is at 19,604 (its wheels have 14 sides for that, the others
  22: `seg` in its line). It costs nothing in flight: it is not drawn.
- **Also this round**: the ST-44 has the kit's slat on its outer wing (`slatR/L`, out with the flaps). In the real
  game a still needs the gear asked for each time (the test hook starts every still with fresh inputs):
  `"eval":"(()=>{const I=__flight.game.jet.inputs;I.now.gear=1;I.want.gear=1;I.vel.gear=0;I.fresh=true;})()"`.
- **To leave an aircraft out**, delete its line from `SETS`: `gearFor` then returns null for it and every test
  reports it instead of failing.

## Round 5: the two older jets rebuilt, and truer movement

- `src/aircraft/dl9.js` **DL-9 Quickthorn** (16.9 m long, 10.3 m span, 12,900 triangles): no foreplanes and no
  tailplane now. A cranked delta (leading edge 66 degrees to the crank at x 2.1, 53 outboard), a fin with a stub
  below it on each wingtip (`rudderR/L`), and the one engine fed by a scoop on its BACK behind the canopy
  (`K.intake` with its lower half buried in the spine, raked with a negative `rake[1]`). `inboardR/L` pitch,
  `elevonR/L` pitch and roll, `brake` under the belly. It brings its own nozzle petals: twelve movers `petal0` to
  `petal11` on `thrust`, drawn with the `nozzles` material (`drives[name].material`), each hinged at its front end
  on a tangent to the pipe so a positive angle swings its back end outward (`K.petals()`, new in the kit; the
  TB-12 uses it too). The kit's fixed petals are left out of its `nozzles` (the ring, the seal and the lip stay). `src/jet.js` already stands its drawn-in pinch aside for
  any model with a mover on `thrust`.
- `src/aircraft/st44.js` **ST-44 Bulwark** (19.8 m, 13.6 m span, 15,400 triangles): a wide flat body with two
  engines side by side, a LOW wing with a tooth in its leading edge (two panels: `flapR/L` inboard, `aileronR/L`
  outboard), a scoop on each SHOULDER above the wing root, two crew under one long canopy (`pilot` and `seat`
  hold both; `anchors.head` and `eye` are the front seat's), and no fin on the body: the twin fins stand on the
  tips of a wide fixed tailplane (`elevatorR/L`, `rudderR/L`). A pod on each wingtip, a weapons pack under the
  belly, `brake` on the back.
- The `spec` blocks in `src/airframe-dl9.js` and `src/airframe-st44.js` are no longer what the game draws; only
  `buildAircraft(id, { old: true })` and `src/airframe-shape.js` still read them.
- **VG-31**: `flapR/L` are cut out of the swinging wings and ride them (`drives.flapR.parent = 'wingR'`, hinge
  origin measured from the wing's pivot); the hinge gap's dark strips are merged into the wing so they swing with
  it. `anchors.wingtipR/L` and `lights.right/left` are `{ on: 'wingR', at: [...] }` (given with the wing spread).
  The rails stay plain points: they are on the gloves and under the body, which do not move. `slatR/L` ride the
  wings too: the kit can only cut a surface out of a TRAILING edge, so a slat is a thin closed shell lying 3 mm
  off the wing's nose (`slat()` in the module), hinged below and behind the leading edge so that a negative angle
  slides it forward and down; the wing's own nose stays behind it, as the fixed leading edge does on a real one.
- **BW-52**: the split tips rest shut. `yaw` is a one-way pair on each half (`[0, x]` on the right tip, `[x, 0]`
  on the left), so only the tip on the inside of the turn opens (22 degrees each half); `brake` opens all four
  (32 degrees).
- **TB-12, BW-52**: `paint.well` now starts 0.88 m ahead of the eye, as the first jet's does. The shared cockpit's
  instrument panel stands 0.85 m ahead of the eye; any skin left nearer than that shows from the seat as a pale
  band across the panel. Rule for a new aircraft: `well: CAN.well(EYE_Z - 0.88, EYE_Z + 0.73)`.
- **First jet**: `ANCHORS` in `src/jet-detail.js` gained `lights`, `gun` and `rails` (in the contract's form), and
  the shape gained what they sit on: a pylon with a rail under each wing (`PYLON`) and a gun blister on the right
  shoulder (`GUN`). `firstJet()` in `src/aircraft/index.js` still uses its own numbers until the lead switches it.
- `tools/modeljetstest.node.mjs` now covers all five modules: which way every surface goes, the petals, the
  riding anchors, the one-way split tips.

## The three round 4 aircraft

All invented, and each checked against one question: does it read as any one real aircraft? The answers are in
the file headers. Triangles (`node tools/aircrafttest.node.mjs vg31 bw52 tb12` prints them): about 14,900 for the
VG-31, 14,300 for the BW-52, 11,800 for the TB-12; far off about 700, 600 and 750.

| id | what makes it its own | movers (what drives them; positive angle) |
|---|---|---|
| `vg31` Longreach | two slanted intakes under the gloves (round 22; it was one under the body); a glove each side and an outer wing on a pivot at (2.5, 0.42, 0.8); (round 23) tailplanes on top of the one tall fin, a bullet at the crossing, two small leaning fins under the engines; its flaps roll it | `wingR/L` (sweep 45 deg about an upright pivot: 20 to 65 degrees of sweep; positive carries the tip back), `stabR/L` (pitch -18, roll -7 a side; positive = trailing edge down), `rudder` (yaw 22; positive = trailing edge right), `brake` (plate on the back, 50; positive = open) |
| `bw52` Broadleaf | no tail at all: a lens-shaped middle blended into one swept wing with a W trailing edge; scoops on top; two FLAT exhausts (a round pipe squashed to 0.42 of its height) | `inboardR/L` (pitch -14), `elevonR/L` (pitch -18, roll -15 a side), `splitUpR/L` and `splitDownR/L` (the split tips: yaw 8, brake 28; they REST 8 degrees open each, so the side away from the yaw can shut exactly while the other opens: the two halves never cross) |
| `tb12` Wishbone | a pod with shoulder scoops and one engine; two booms; the tail is two surfaces leaning in from the boom ends to meet over the jet (no tailplane, `STAB: null`, drawn on the fin sheet) | `ruddervatorR/L` (pitch 20 with opposite signs, yaw 15 the same sign; positive = trailing edge to the right on both), `aileronR/L` (roll 22), `flapR/L` (flap 32; positive = down), `brake` (plate under the belly, 55) |

Every aircraft also has: `frame`, `pilot`, `seat`, `lights` (formation strips), a pitot
and two aerials in `dark`, pylons and rails, a gun fairing, and full `anchors` and `paint`. With `{ far: true }`
the small things, the brake and every hinged trailing edge (the split tips too) are left out; the VG-31 keeps its
swinging wings and tailplanes.

Why the split tips rest open: a drive is `angle = input x number`, so a surface that should open for yaw one way
and do nothing the other way cannot be said. Real flying wings solve the same problem the same way: both drag
rudders fly a little open, and one opens further while the other closes.

Known limits of the three (round 4):
- Anchors cannot ride on a mover. On the VG-31 the vapour trails therefore start where the tips are when the wing
  is SWEPT (4.74, 0.42, 4.79), and the navigation lights sit on the gloves' outer corners, which never move.
- A mover cannot carry a mover, so the VG-31's swinging wing has no slats, flaps or spoilers of its own: their
  outlines are in `paint.more` for the painter instead (drawn where the wing sits when spread).
- The BW-52's exhausts are flat (1.14 m wide, 0.48 m tall) but `flameWide` is one number: a round flame is too
  tall for them. Squash the flame to 0.42 of its height for this aircraft if the drawing code can.
- The far-off versions keep the outline and the pipes but shade roughly (two chord steps a surface).
- Looked at in the model viewer's grey metal and in the face-direction look, and once in the real game with a
  plain grey material: never yet with the game's own paint sheet.

## What round 4 added to the kit (all additions: nothing that existed changed what it takes or returns)

| function | gives |
|---|---|
| `uvTop`, `uvBottom`, `uvTail` | the paint sheet's layout, so a module need not copy it |
| `slab(grid, thick, uv, normal)` | a closed plate that follows a grid of points |
| `airbrake({ x0, x1, z0, z1, skinY, up, uv })` | `{ moving, hinge, well }`: a plate lying on a skin, hinged at its front edge; positive angle opens it; `up: -1` for one under the belly; add `well` to the dark pieces |
| `halfFoil(stations, normal, uv, c0, side)` | the upper (1) or lower (-1) half of a split trailing edge, closed along the chord plane |
| `swing(pieces, pivot, axis)` | `{ moving, hinge }`: any pieces rebuilt round a pivot (a swing wing, an all-moving tailplane) |
| `preTurn(geo, axis, angle)` | turns a piece already built round its hinge (a surface that rests a little open) |
| `pylon({ x, y, z0, z1, drop, rail, uv })` | a blade under a wing with a launch rail (rail 0: just the blade, as the splitter in the VG-31's intake) |
| `squash(pieces, x, y, ky)` | flattens round pieces in place: `nozzle()` pieces become a flat exhaust; with it `fuselage({ pipes: { xs, y, r, ry } })` opens an ellipse in the back end |
| `strip(edgeA, edgeB, normal)` | a thin panel just proud of a surface (formation lights) |
| `fairing({ x, z0, z1, rx, ry, skinY, up, uv })` | a streamlined bump lying on a skin (pivot covers, gun fairings, a bay bulge) |

A round or D-shaped intake needs no new function: `intake({ square: 0.6 })` (1 is an ellipse). An intake on top
of a body or under it is the same call with the ring's centre sunk part way into the skin and its last `outer`
rows shrunk (`grow` 0.5 to 0.7) so the cowl sinks back into the body. A blended wing root is a wide lens-shaped
body (`a` about 1.9, `b` about 1.25) with the chine in the wing's plane and a thick wing root inside it.

## What `buildJetDetail()` returns

| part | triangles | what it is | material in `src/jet.js` |
|---|---|---|---|
| `skin` | 10,536 | body, fixed wing and fin structure, booms, wingtip rails, intake cowls and lips, canopy fairing | `skin` |
| `dark` | 948 | intake ducts, hinge-gap seals, flame holders, pitot, two aerials | `dark` |
| `canopy` | 792 | the glass only (ends at `GLASS_END` = -3.75; the old bubble ran back to -2.35) | `glass` |
| `stabR` `stabL` | 224 each | tailplanes, built round `STAB_PIVOT`, closed at both ends | `skin` |
| `nozzles` | 1,008 | outer rings, 14 petals each, seal ring under them, lip | `pipe` |
| `bores` | 448 | the inside of the pipes, now 2.4 m deep (was 1.2) | `bore` |
| `discs` (2) | 24 each | the back walls that glow, now at z = 7.36 (was 8.64) | `this.glow` |
| `flaperonR/L` | 70 each | NEW: closed pieces built round their hinge | `skin` |
| `rudderR/L` | 70 each | NEW: the same, on the fins | `skin` |
| `frame` | 304 | NEW: bow, rear hoop and two sill rails, 12 mm proud of the glass (paint coordinates = dark patch) | `skin` or a dark matt one |
| `pilot` | 352 | NEW: helmet and shoulders at `HEAD` (0, 0.86, -4.8) | new: matt, light grey |
| `seat` | 24 | NEW: head rest and seat back (jet 1 does not need it: `src/cockpit.js` has a seat) | `dark` |
| `lights` | 32 | NEW: formation-light strips, nose and fins, 8 mm proud | new: pale yellow-green, a little glow |
| `hinges`, `anchors` | | plain data, see below | |

Total 15,220 (the old jet: 12,552). `buildJetDetail({ far: true })` or `buildJetFar()`: the same jet in 632
triangles with only the old part names (`skin dark canopy stabR stabL nozzles bores discs`).
`assembleJetDetail({ pose: { flaperon: 0.3, rudder: -0.2, stab: 0.1 } })` gives a `THREE.Group` with every piece in
place and turned: it is the pattern to copy.

## Hinge lines and anchor points

`hinges[name] = { origin: Vector3, axis: Vector3 }`. Put the mesh at `origin`, turn it with
`mesh.quaternion.setFromAxisAngle(axis, angle)`.

| name | origin | axis | positive angle |
|---|---|---|---|
| `flaperonR` | (4.150, -0.018, 5.576) | (0.824, -0.029, -0.566) | trailing edge down |
| `flaperonL` | (-4.150, -0.018, 5.576) | (0.824, 0.029, 0.566) | trailing edge down |
| `rudderR` | (1.899, 0.932, 7.137) | (0.423, 0.829, 0.366) | trailing edge to the right (+X) |
| `rudderL` | (-1.899, 0.932, 7.137) | (-0.423, 0.829, 0.366) | trailing edge to the right (+X) |
| `stabR` `stabL` | (+-1.95, 0.02, 8.6) | (1, 0, 0) | as today (`rotation.x`) |

Flaperons run from 4.15 m to 6.15 m out (`FLAPERON`), rudders from 0.35 m to 2.3 m up the fin (`RUDDER`).
`ANCHORS`: `eye`, `head`, `wingtipR/L` (6.6, -0.1, 3.7), `nozzleR/L` (the exit, z 9.72), `pipeEndR/L` (z 7.35),
`pitotTip` (z -11.03). The paint functions `uvTop`, `uvBottom`, `uvTail` and the outlines `WING`, `STAB`, `TAIL`
are unchanged, so today's painter fits without change.

## To switch the game over (notes from round 3, for the first jet)

Written before `src/aircraft/index.js` existed. From round 4 the drawing code takes every aircraft through
`buildAircraft(id)` (the LOOK bot's work in `src/jet.js`; `docs/AIRCRAFT.md` is the contract), so read the steps
below as notes on the first jet's pieces, not as a to-do list.

`src/jet.js`
1. Line 5: import `buildJetDetail` (and `HEAD`) from `./jet-detail.js`; line 510: `const geo = buildJetDetail();`.
   Every old part name is still there, so the lines that add `skin canopy nozzles bores dark discs stabR stabL`
   work as they are.
2. After the tailplanes, add the moving pieces with the `skin` material and keep them:
   `for (const k of ['flaperonR','flaperonL','rudderR','rudderL']) { const m = add(geo[k], skin); m.position.copy(geo.hinges[k].origin); this[k] = m; }`
   and in the per-frame pose (near line 600): `this[k].quaternion.setFromAxisAngle(geo.hinges[k].axis, angle)`,
   flaperons from roll (opposite signs) plus a little pitch, rudders from yaw. About 0.35 rad is plenty.
3. `add(geo.frame, skin)` (its paint coordinates point at the dark patch), `add(geo.lights, <new MeshBasicMaterial 0xc9d977 wrapped by withVeil>, false)`,
   `this.pilot = add(geo.pilot, <new matt MeshStandardMaterial 0xd9d9d2>)`. Do not add `geo.seat` for this jet.
4. Hide `this.pilot` whenever the cockpit view is on (the camera sits 0.35 m in front of the helmet).
5. The glow walls moved 1.3 m forward, into the pipes: if the lit pipe looks dim from behind, the flames (line 558,
   z 9.6) can stay; nothing else depends on the old position.
6. Far off: `buildJetFar()` has the same part names, so the same code can build a second, cheap group to swap to.

`src/cockpit.js`: it is handed `geo.canopy`, which is now shorter. Its own inside frame (lines 110-137) still
follows `canopyAt`, which has not changed. Check line 133: the hoop it draws should sit at `GLASS_END` (-3.75) so
inside and outside agree.

The paint (`paintJet`, `paintCanopy` in `src/jet.js`): the fairing behind the glass (z -3.75 to -2.35, inside the
old canopy outline) is now painted skin through `uvTop`: paint it body colour, with a panel line at its edge.
`paintCanopy` has a band painted on the glass: move it to the bow (`BOW_Z` = -5.72; the glass's v is still
(z + 6.75) / 4.4) or drop it, since the frame is now real. Hinge lines need no paint: they are real gaps.

## Building a new aircraft with the kit

`src/aircraft/tb12.js` is the shortest whole aircraft to copy (150 lines: body, two wing panels with a flap and an
aileron, booms, a leaning tail, scoops, brake, canopy, crew, anchors, paint). The pieces, one by one:

```js
import * as K from './airframe-kit.js';
const body = K.makeBody(KEYS);                       // rows of [z, half-width, top, bottom, chine height, a, b]
const skin = K.fuselage(body, { uvTop, uvBottom, pipes: { xs: [0], y: 0, r: 0.6 } }), dark = [], out = { hinges: {} };
for (const s of [1, -1]) {
  const at = K.taper({ rootLE: [s * 1.0, 0, -1.5], rootTE: [s * 1.0, 0, 3.5], tipLE: [s * 5.0, 0, 2.0], tipTE: [s * 5.0, 0, 3.6], span: 4 });
  const w = K.flyingSurface({ at, spans: [-0.4, 0, 1.3, 2.7, 4], normal: [0, 1, 0], uvUp: (x, y, z) => uvTop(x, z), uvDown: (x, y, z) => uvBottom(x, z),
    cut: { a: 1.5, b: 3.7, frac: () => 0.76 } });   // a control surface from 1.5 to 3.7 m, hinged at 76% chord
  skin.push(...w.fixed); dark.push(...w.dark);
  out['aileron' + (s > 0 ? 'R' : 'L')] = w.moving; out.hinges['aileron' + (s > 0 ? 'R' : 'L')] = w.hinge;
}
const nz = K.nozzle({ x: 0, y: 0, start: 7.6, exit: 9.0, r0: 0.66, r1: 0.5, pipeEnd: 6.4 });
const CAN = K.hood({ topY: body.topY, z0: -6, z1: -2, crown: [-4.2, 1.2], wide: [-4.6, 0.46], end: [-3.4, 1.1, 0.4] });
const can = K.canopy({ hood: CAN, bowZ: -5.1, uvSkin: uvTop });
const c = K.crew({ head: [0, 0.9, -4.4], hood: CAN });
skin.push(can.fairing); dark.push(...nz.dark, K.pitot([0, 0, body.noseZ]));
Object.assign(out, { skin: K.merge(skin), dark: K.merge(dark), canopy: can.glass, frame: can.frame, pilot: c.pilot,
  seat: c.seat, nozzles: K.merge(nz.shell), bores: nz.bore, discs: [nz.disc] });
const model = K.assemble(out);                       // a Group, every moving piece on its hinge
```

Things to know:
- Start `spans` inside the body (a negative first value) so the root is buried; put `cut.a` and `cut.b` between
  two spans, not on one. The `normal` of a canted fin is its outward face.
- `pipes.r` must be wider than the bore (`r1 + 0.06`) and narrower than the nozzle's outer ring (`r0`).
- `K.intake` wants its rings as `[z, grow, slant]` lists: copy the first jet's call and change the numbers.
- `K.pod` makes booms, rails, tanks and fairings; `K.blade` an aerial; `K.surface` any strip (light panels).
- Every surface is checked for which way it faces as it is made; the test file shows how to check a closed
  piece (no open edges, positive volume).
- A mover cannot carry another mover: the VG-31's swinging wing has no flaps or spoilers of its own for that reason.
- Not in the kit yet: landing gear, a true fillet between wing and body, weapons on the rails, a canopy that opens.
