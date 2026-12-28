# Enemy aircraft and missile models

**New in round 33: the great ones have grown** (Nightwharf 3.4 times: 730 m; the Ironwake 1.6: 480 m long; the Hollowtide 1.6: 300 m; the gunship 1.6: 54 m; the icebreaker 1.5: 290 m), **the Long Night** (an airship, drawn 620 m long and flown 1.85 times that: 1,150 m) and **the stage they stand on**: `docs/STAGE.md`. Sizes below are the shapes' own metres.

New in round 23, at the very end: **the heavy, the jammer and the gunship with edged bodies**, and **the glint**. New in round 22, before it: **the fighter, the drone and the winged missile built again**. Before it, round 21: **the skimmer**, which lives on the sea.

New in round 12: **the Hollowtide** (a submarine) and its **winged missiles**, **helicopters**, and **searchlights that matter**.

New in round 11, before them: **the Underquay** (a hideout), **the Ironwake** (a cruiser), and **what turns by itself**.

New in round 10: **the cockpits rebuilt** ("Round 10: a cockpit worth sitting in"), **jammer, gunship and transport**, and **enemies' moving
surfaces**, all at the end. New in round 9, before them: **the Nightwharf** (the flying fortress, with how to build a mission round it), **friends close
up**, and **the seat and the mirrors**.

Code: `src/enemy-shapes.js` (the arsenal draws every enemy and missile from it: `src/combat.js`). Check: `node tools/enemyshapetest.node.mjs`
(plain Node, a second; part of `bash tools/check.sh quick`). Pictures: `flock -w 300 /tmp/chrome.lock node
/home/claude/run/tools/modelshot.mjs <worktree> src/enemy-shapes.js:buildEnemyShape shots/x.png '{"args":["heavy",false]}'`.

Every aircraft here is invented. None copies a real type, and none carries a real name, maker or marking. Keep it so.

## The seven aircraft (layout in a sentence each)

- **Fighter**: one engine, a cranked delta wing with a notched trailing edge and no tailplane, small foreplanes high
  behind the cockpit, ONE tall fin, a square scoop intake under the belly. (The player's jet has two engines, two
  canted fins and a tailplane: from behind the fighter is one pipe and one upright fin.)
- **Ace**: the same family, 5% bigger, dark with red trim: a longer wing with pods on the tips, bigger red
  foreplanes, a taller fin with a red cap, two red fins splayed out underneath (an upside-down Y from behind), a nose probe.
- **Heavy** (bomber): a long tube of a fuselage, a 46 m swept wing set high that droops to the tips, four engines in
  two side-by-side pairs under the inner wing, a tailplane with a fin on each end, two gun barrels in the tail.
- **Drone**: no cockpit: a slim body with a swollen blind nose and a camera ball under it, long narrow straight wings
  (wider than it is long), the engine in a pod on its back, two tail fins splayed downward.
- **Jammer** (round 10): a big twin, 27 m long: engines riding on top of a long, nearly straight wing, two fins that carry a wide flat disc
  between their tops, two long whiskers of aerial out of the forward body, blades down its back and belly, a pod on each wingtip. Dull green.
- **Gunship** (round 10): a short square-shouldered hull in a dark tub of armour under a thick straight wing, an engine on top of the wing each side, a
  boom behind each engine, a fin on each boom, the tailplane between them. Four turrets: one each side, chin, belly. Ochre.
- **Transport** (round 10, the friends'): a deep round body with an upswept tail, a high drooping wing, four engines apart from each other under
  it, a tail of two wide fins splayed up and out with no tailplane, blisters for the wheels. Pale grey with an orange band. Unarmed.

## What the builders return

`buildEnemyShape(kind, far = false)` gives ONE `THREE.BufferGeometry` (indexed, made for an `InstancedMesh`), `kind`
one of `ENEMY_KINDS` = `'fighter' | 'ace' | 'heavy' | 'drone' | 'jammer' | 'gunship' | 'transport'` (the same names as `KINDS` in weapon-data.js);
`far = true` gives the far-off shape. No-argument forms exist for tools: `buildFighterClose`, `buildFighterFar`,
`buildAceClose`, `buildAceFar`, `buildHeavyClose`, `buildHeavyFar`, `buildDroneClose`, `buildDroneFar`.
Attributes: `position`, `normal`, `color` (the paint), `uv`. Nose along -Z, right wing +X, up +Y, like the old shape.

**Size: true metres. Draw at scale 1, NOT at `e.size`.** Each is already the size today's scaled shape is:

| Kind | Today (`size` x the 20 m jet) | New: long x span x high | Triangles close / far (limit) |
| --- | --- | --- | --- |
| fighter | 1 | 18.7 x 11.2 x 5.2 m | 2,056 / 208 (4,000 / 300) |
| ace | 1.05 | 21.0 x 12.8 x 6.7 m (19.6 long without the probe) | 2,456 / 276 (4,000 / 300) |
| heavy | 2.1 | 43.5 x 46.0 x 8.1 m | 3,376 / 374 (6,000 / 400) |
| drone | 0.55 | 9.7 x 12.4 x 2.1 m | 756 / 118 (1,500 / 150) |

The far shape is the same aircraft with fewer sections, flat dark ends instead of hollow intakes and pipes, and
the smallest parts left off (probe, camera ball, gun barrels). Its span matches the close one, so swapping does not pop.

**Paint: vertex colours** (`color`, linear RGB, 0 to 1), so no texture is needed: top and belly tones with a soft
edge along the sides, a dark radome, dark glass, bare-metal jet pipe, near-black insides, and each kind's own
scheme baked in (fighter sand, ace dark with red trim, heavy blue-grey, drone pale grey). Use a material with
`vertexColors: true` and leave the instance tint white (`KINDS[kind].tint` is no longer needed; tint is free for
hit flashes). `uv` is also filled, for a shared panel-line sheet later: the place seen from above,
`u = 0.5 + x / 64`, `v = 0.5 + z / 64` (metres; `UV_SPAN` = 64), the same scale for every kind.

## Anchor points

`enemyAnchors(kind)` (cached; `THREE.Vector3` in the shape's own metres, so turn them by `e.quat` and add `e.pos`):

| Kind | `nozzles` (exhaust, afterburner) | `nozzleRadius` | `wingtips` [right, left] | Others |
| --- | --- | --- | --- | --- |
| fighter | (0, 0.10, 9.0) | 0.46 | (±5.59, -0.33, 5.15) | `finTop` (0, 4.04, 8.0) |
| ace | (0, 0.11, 9.45) | 0.48 | (±6.24, -0.36, 5.67) | `finTop` (0, 5.24, 8.4) |
| heavy | (±7.3, 0.16, 4.4) (±8.9, 0.16, 4.4) | 0.45 | (±22.97, 0.33, 7.0) | `tailGun` (0, 1.12, 22.5), `finTops` (±7.46, 6.15, 20.6) |
| drone | (0, 0.56, 4.3) | 0.16 | (±6.2, 0.11, 0.33) | |

The heavy's four pipes are under the wing, not at the tail; its tracer should start at `tailGun`.

## Missiles

`buildMissileShape(kind)` gives one geometry (same attributes), nose along -Z, centred on its middle, true size;
`missileAnchors(kind)` gives `{ nozzle, nozzleRadius, length }`. `MISSILE_KINDS` = `'short' | 'long' | 'rocket'`.

| Kind | For | Size | Triangles (limit 300) |
| --- | --- | --- | --- |
| short | the standard missile, Quartet, enemy missiles | 2.9 m long, body 0.13 m, 0.45 m over the fins | 208 |
| long | Sunlance | 4.2 m long, body 0.2 m, long strakes, 0.60 m over the fins | 208 |
| rocket | Cinder | 1.5 m long, body 0.09 m, 0.19 m over the fins | 128 |

White body, dark nose, an amber band, grey fins, a dark flat end where the motor burns (put the glow at `nozzle`).

## What must change in `src/combat.js` to draw them (not done: this round added new files only)

1. Import `ENEMY_KINDS, buildEnemyShape, enemyAnchors, buildMissileShape` from `./enemy-shapes.js`.
2. Where `this.enemyMesh` is made (the constructor, near line 106): make one material
   `withFar(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.25 }), far)` and, for
   each kind, two instanced meshes: `new THREE.InstancedMesh(buildEnemyShape(kind, false), mat, MAX_ENEMIES)` and the
   same with `true`. Keep them as `this.foeMesh[kind] = { close, far }`. Each needs `count = 0`,
   `frustumCulled = false`, `instanceMatrix.setUsage(THREE.DynamicDrawUsage)`, and adding to the scene: eight
   meshes, so at most eight draw calls, and only the ones with a count above zero cost anything.
3. Where the instance matrices are written (near line 1070): for each living jet choose `close` when it is nearer
   than about 900 m (1,800 m for the heavy), else `far`; `setMatrixAt(n[kind][which]++, _m.compose(e.pos, e.quat, _one))`:
   scale ONE, not `e.size`. Then set every mesh's `count` and `instanceMatrix.needsUpdate`. Drop the per-kind tint.
4. Engine glows and trails: take the places from `enemyAnchors(e.kind).nozzles` (the heavy has four) instead of
   the player's nozzle places times `e.size`; wingtip trails from `.wingtips`.
5. Missiles: one instanced mesh per missile kind (`short`, `long`, `rocket`) with the same vertex-colour material,
   chosen by the weapon that fired it. The old shape was 3.4 m long, so nothing else needs to move.
6. `e.size` stays as it is for hits, boxes on the display and scores: only the drawing stops using it.
7. Then `buildEnemyGeometry` and `buildMissileGeometry` in `src/jet-shape.js` have no users left.

## The kit (reusable: any airframe can be built from measurements with these)

All exported from `src/enemy-shapes.js`. Every part comes out closed and facing outward (`Part.seal()` turns an
inside-out part round), which is why the check finds no holes.

- `hull(rows, n, colour, far, o)`: a fuselage, engine pod, scoop, canopy, tip pod or missile body from sections.
  `rows` are `[z, half-width, up, down, centre y, squareness]` (squareness 2 is an ellipse, 4 nearly a box); `n`
  points round. `o.nose` / `o.tail`: close to that point; `o.mouth: depth`: an open intake with a lip and a dark
  inside; `o.nozzle: depth`: a jet pipe with a lip and a dark inside; `o.bands: [[from z, colour], ...]`: paint that
  changes along the length with a crisp edge; `o.x`: off to one side.
- `rowsOf(keys, far, sub)`: a few measured sections into many smooth ones (or fewer, for the far shape).
- `panel(root [x, y], dir, stations, top, bottom, far, mx)`: a wing, tailplane, foreplane or fin from its planform.
  `dir` is the way the span runs in degrees up from +X (0 a flat wing, 90 a fin, negative for droop or a fin
  underneath); `stations` are `[distance out, leading edge z, trailing edge z, thickness]`, as many as the planform
  has kinks; `mx = -1` builds the left one; `both(...)` builds the pair; `tipOf(...)` gives the tip for anchors.
  Rounded leading edge, crisp trailing edge and tips.
- `skin(rings, capA, capB)`, `oval(...)`, `tone(top, belly)`, `finish(parts, scale)` (parts into one mesh with
  normals, colours and uv), and the palettes `PAINT`, `DARK`, `METAL`, `GLASS`.

## Not there yet

No moving parts (control surfaces, nozzle petals), no panel lines or markings (the `uv` is ready for a sheet), no
undercarriage, no weapons under the wings. The glass, the metal and the paint share one roughness: a second small
attribute or the sheet's own roughness channel would fix that.

## Round 4: three flyable aircraft (the player's, built with the JETS bot's kit, not with `hull` and `panel`)

`src/aircraft/fs17.js`, `aj8.js`, `cj3.js` each export `build({ far })` in the format `docs/AIRCRAFT.md` asks for.
All three are invented layouts; each was laid out a second time in round 4 because the first try read as a real
aircraft. **Before changing a layout, ask: does it now read as any one real type? If so, change it again.**

| id | layout in a sentence | movers (what turns them) |
|---|---|---|
| `fs17` Switchback | wings swept FORWARD from a root far back on a broad flat body whose edge is the strake; no foreplanes; tailplanes low at the back; ONE tall fin, two small fins underneath; two engines, a raked intake under each edge of the body (round 22); launch rails on the wingtips | `flaperonR/L` (roll, flap), `stabR/L` (pitch, a little roll), `rudder` (yaw), `brake` (a door on the back, brake) |
| `aj8` Ironbark | thick unswept wing HIGH on the shoulders, eight rails; two engines buried in the upper rear body behind one wide intake on the back; two pipes at the very tail; butterfly tail; gun low on the RIGHT of the nose | `flapR/L` (flap), `aileronTopR/L` and `aileronBottomR/L` (roll together; brake splits them apart), `ruddervatorR/L` (pitch opposite ways, yaw the same way) |
| `cj3` Pennant | round body, intake ring in the nose, one pipe at the very tail; swept wing on the shoulders with a tank on each tip; tailplane LOW on the body; one fin, two small fins underneath; long spine | `aileronR/L` (roll), `flapR/L` (flap), `stabR/L` (pitch, a little roll), `rudder` (yaw), `brakeR/L` (doors on the flanks, brake) |

Signs: on every wing surface a positive angle is trailing edge DOWN (the left hinge axis is turned round), on
every fin trailing edge to the RIGHT; a whole tailplane turns about +X (negative is trailing edge up). The
butterfly tail's hinge runs up and outward, so a positive angle is trailing edge right on both and down on the
right one, up on the left one: hence `pitch: -s * 18°` and `yaw: +14°`. `tools/foesjetstest.node.mjs` proves all of
it in plain Node (where each surface's trailing edge goes for full stick), with the layout facts above, and that
what each module tells the painter (`paint`) agrees with its shape (markings on the wing and fin, the cockpit
opening under the glass, soot behind each pipe).

`src/aircraft/foes-kit.js` holds what the kit lacked (the JETS bot folds it in next round): `sections` and
`finSections` (stations from a short list of cross-sections; a `cant` past 90 degrees gives a fin that hangs
down), `wingPanel`, `fin` (`single: true` for a fin on the middle line), `allMoving`, `halfFoil` (half of a split
aileron), `plate` and `door` (an air-brake panel lifted off the skin, with its dark well), `bubble`, `wellOf`,
`hoop` (canopy), `box`, `barrel`, `rail`, `fence`, `bodyStrip`, `finStrip`, `mover`, and from round 5 `slat`. Three tricks worth keeping:
a round nose or pod intake is `K.intake` with `square: 1` (the body's first section is then an open ring the lip
covers); an intake on the back or under the nose is ONE `K.intake` with `sign: 1` and its centre on the middle
line; two control surfaces on one wing are two `wingPanel`s that meet between them.

Looking at them: `src/aircraft/foes-show.js` exports `row` (side by side) and `stack` (one above another, for
close-ups of noses or tails) so one viewer run shows all three:
`... modelshot.mjs <worktree> src/aircraft/foes-show.js:stack shots/x.png '{"args":[{}],"views":[[55,12]],"zoom":1.7,"target":[0,0,-4.5],"w":1100,"h":1500}'`.
Triangles: fs17 15,312, aj8 14,144, cj3 13,960 (limit 16,000); far shapes about 800 each, no pilot.
Not done after round 4: nozzle petals that open with `thrust`, landing gear (round 5 added slats and stores: below).

## Round 5: what hangs on the rails, slats, the view from the seat, the enemy's finish

**Stores** (`src/aircraft/stores.js`, check `node tools/storestest.node.mjs`, picture `foes-show.js:stores`).
`STORE_KINDS = ['short', 'long', 'pod']`; `buildStore(kind)` gives `{ geo, length, radius, drop, triangles, kind }`,
built once and kept (clone before changing). True size, nose along -Z, and **the origin is the point that sits on
the rail**: the middle of the top of the shoe. The store's long axis is `drop` below the origin and its middle is
straight below it. `color` is its paint (white body, dark nose, brown ring, grey fins, dark shoe), every `uv` is
`[0.985, 0.985]`. 220, 220 and 222 triangles.

| kind | length | radius | drop | what it is |
|---|---|---|---|---|
| `short` | 2.9 m | 0.064 m | 0.139 m | the short-range missile that flies (`buildMissileShape('short')`), its steering fins turned 45 degrees so every fin passes either side of the rail (`buildRailMissileShape`, new, in `enemy-shapes.js`) |
| `long` | 4.2 m | 0.10 m | 0.20 m | the long-range missile that flies, unchanged (its fins already stand at 45 degrees) |
| `pod` | 1.9 m | 0.19 m | 0.275 m | a drum of seven launch tubes (their dark mouths in its flat face), a cone at the back |

Nothing within 6 cm of the middle line rises above the origin. Fin tips do, out to the sides: up to 8.6 cm
(`short`, 22 cm out) and 10 cm (`long`, 30 cm out), so a rail must be slimmer than 30 cm and the wing at least
12 cm above the anchor. On fs17, aj8 and cj3 every `anchors.rails` point is now the MIDDLE of its rail's underside
(30 to 33 cm under the wing; in round 4 it was the rail's front end), so a store hangs centred under its rail and
the missile that leaves starts where the hung one was.

**Slats** (`F.slat` in `foes-kit.js`): a shell over the wing's nose, a hair clear of the wing's own skin, which stays
whole under it. The hinge line is UNDER the wing below the slat's rear edge (the middle of the curved track a real
one runs on) and its axis always points toward the right wingtip, so a NEGATIVE angle sends both slats forward and
down and opens a slot behind their upper edge: `{ flap: -19 * DEG }`. All three aircraft have `slatR/L`; the
FS-17's also droop in a pull through a one-way drive (`pitch: [0, -5 * DEG]`). 156 triangles each.

**The view from the seat** (the rule that cured the CJ-3's band across the panel). What the pilot sees inside is the
FIRST jet's cockpit carried to this aircraft's `anchors.eye` (`src/cockpit.js`): its panel stands 0.85 m ahead of
the eye and its tub is up to 0.46 m wide to each side, with its rim 0.45 m below the eye. This aircraft's own
skin is still drawn, cut away only inside `paint.well`. So: `paint.well` must reach past the panel (at least 0.9 m
ahead of the eye) and be as wide as that tub, which means a windscreen that long and a hood that wide (0.47 m or
more), and the body's skin beside the opening must not stand higher than 0.4 m below the eye (seat the pilot
higher, or lower the shoulders). `foesjetstest` now sends 243 lines of sight from the eye to the panel, the
consoles and the tub's walls on each aircraft and fails if any meets skin that is not cut away (`blocked()`).
`F.wellOf(bubble, z0, z1, n, sill)`: `sill` is how much skin is left between the opening and the glass's edge.

**The enemy's finish** (close shapes only; the far shapes and the missiles are untouched, and nothing exported
changed). `hull` steps the paint's tone a little from one stretch of skin to the next (4.5% up or down, about
every 2.4 m), darkens it by up to 36% over the last fifth before a jet pipe and by 20% round an intake's lip;
`panel` gives every wing, tailplane and fin a leading edge worn pale, a trailing fifth a shade darker and grime at
the root. All of it is vertex colour, so the arsenal draws it as it stands. What vertex colour cannot give, and
what `src/combat.js` would have to change to have it: (1) panel LINES, a roundel and numbers: one small sheet
painted from above (the `uv` is already `0.5 + (x, z) / UV_SPAN` on every shape) set as `map` on the shared
material; (2) glass and jet pipes that shine differently from paint: the same sheet's second channel as
`roughnessMap`/`metalnessMap`, or a second geometry a kind for glass and metal; (3) moving surfaces and nozzle
petals: a second `InstancedMesh` a kind for the movers.

**The CJ-3's nozzle** (`F.eyelid`): its pipe ends in two eyelids, the two-piece nozzle of an early afterburning
engine: `eyelidTop` and `eyelidBottom`, movers on `thrust` drawn in the nozzle's own metal (`material: 'nozzles'`
in the drive). Each is BUILT SHUT (`K.preTurn`), so the drive opens it: at rest the pipe's end is a flat oval, with
the burner lit it is round. Both turn about the level line across the end of the pipe. Because the aircraft now
has thrust movers, the drawing code leaves its pipe alone (no drawing-in of the fixed ring).

Triangles now: fs17 15,624, aj8 14,696, cj3 14,976 (limit 16,000).
Not done: a ring of petals as real movers on the two twin-engined aircraft (the LOOK bot's pipes already draw in
with thrust in the shader, at no cost, on any aircraft without thrust movers; real petals would be 14 more meshes
an engine and would switch that off), landing gear, a wing-root fairing on the FS-17 (its body's edge is the
fairing).

## Round 7: a cockpit of its own for each of the nine (`src/aircraft/cockpits.js`)

`buildCockpit(id, model)` returns what "The view from the seat" in `docs/AIRCRAFT.md` asks for, for all nine ids
(`COCKPIT_IDS`), and `null` for anything else. One builder, nine entries in `SPECS`; nothing is copied from a real panel.

| id | kind | on the panel | glass | stick |
|---|---|---|---|---|
| sf26 | modern glass | three screens, a small compass under them | wide plate | side stick, right console |
| fs17 | one wide screen | three areas edge to edge in one surround, a row of keys, a small compass | wide plate, slim coaming | centre |
| bw52 | wide and deep | two big screens, a small horizon screen between, compass | plate on a long overhanging coaming | centre |
| st44 | a generation older | hooded radar scope left, one screen right, six dials | thick-framed, bars to the top | centre |
| vg31 | a generation older | hooded scope in the middle, dials left, one screen and two dials right | thick-framed | centre |
| aj8 | rugged | one screen, six dials, armour slabs with bolts inside the sills | big plate | tall, heavy boot |
| dl9 | small | two screens, horizon and compass dials between | slim | centre |
| tb12 | small | one screen, five dials | slim | centre |
| cj3 | early | six dials only (one of each kind), a reflector sight on the coaming | **none** (`glass: null`, the only one) | centre |

How a cockpit is measured from its aircraft (`measure(model)`; everything is relative to `anchors.eye`):
- **The canopy's foot** at each 10 cm station (half-width, lowest point, crown) comes from the `canopy` part.
- **The rim.** The skin runs on under the canopy and the opening is painted out of it, so the strip of skin between
  the canopy's foot and the opening (`paint.well`) is higher at its inner edge than at the glass. `rim(z)` looks the
  skin's height up on that strip and puts the rim on or above the pilot's line of sight over every bit of it: the
  tub's wall rises to that line (`m * x`), a shelf runs along the line from the wall's top out past the glass, and
  the skin's cut edge is never seen. The coaming ahead and the deck behind are sheets from rim to rim that are
  never under the skin they cover (`over()`), and two cross walls (the panel's face, the bulkhead behind the
  seat) close the tub from the floor up.
- **The head-up glass** stands 14 cm beyond the panel unless the windscreen is nearer (st44, bw52): then it comes
  back until its top is no more than 9 cm proud of the glass, but never behind the coaming's edge.
- **The view ahead**: the coaming's edge is `lip` degrees below level as seen from the eye (never less than 13);
  panels are laid out downward from it (`d` in a spec is metres below the edge).
- **The frame seen from within (round 8).** From the seat the game hides the outside `frame` part, the pilot and
  the seat (`jet.under`), so the only frame the pilot sees is the one in the tub. The frame part's sill rails are
  drawn again 4% inside the glass as they are. Its hoops (the windscreen bow, the hoop behind the head, any more a
  hood has) are bands 8 to 13 cm wide fore and aft: copied whole they were a bar five degrees thick across the
  view. Each is now drawn once, as a band on its middle ring whose width is worked out (`thin()`) so that it looks
  no thicker than 1.45 degrees from the eye anywhere round it. The early and older hoods get more hoops (`hoop()`,
  from the canopy's own rings, as thin; not where the frame has one already), and the cj3 a finger-wide spine.
- **Under the glass (round 8).** The box the picture is thrown from is low (2 cm over the coaming) and narrow
  (well inside the posts); the two posts are 5 to 12 mm thick. The plate's top is kept a degree under the bow at
  its corners as the pilot sees it, but never under 5 degrees up: on the st44 that makes a plate from 7.8 below to
  5 above (its windscreen is that shallow), on the bw52 to 7.7 above, on the dl9 to 9; the rest are as they were.
Details in the tub (all vertex colours, one mesh): surrounds and bolts round screens and dials, a rubbed-bare rail
along each wall's top, a rolled coaming edge (leather on the cj3), a switch row with pale placards and one guarded
red switch, console plates with switches and bolts, pull handles, three seats (tall head box with posts; wide rest
with a striped loop; leather bucket with an armour plate), the box the head-up picture is thrown from.

(What this section says of posts, surrounds, the coaming's edge and the bow's width is how it was; the shapes are round 10's, below. How
the tub is measured, the glass placed and the sills closed has not changed.)
`tools/cockpitstest.node.mjs` (266 checks; the bow is there once and under three degrees thick up the view ahead, and nothing of the frame crosses the glass's upper corners): the contract and the lead's window for each; the kind each must be; only
cj3 without a glass; nothing on a panel lying over anything else; then lines of sight from each eye, every 7.5 degrees
round: below the canopy's foot every one must end on the tub, and just over the rim none may end on the strip of
skin inside the glass; last, each is put up in the real `Cockpit` class behind a stand-in page.
Seeing them: `node tools/seatviews.mjs [down] [degrees right] [ids]` prints viewer options for
`src/aircraft/foes-show.js:seats` (all nine in a row, a view from each eye, the tub brightened), and in the game
`tools/shot.mjs` with `"cam":"cockpit"` and `"eval":"window.__flight.game.jet.setAirframe('<id>')"`.
Looking round from the seat in a still: `"lookYaw"` (degrees, left is positive) and `"lookPitch"` (down is positive);
noon is `window.__flight.game.scenery.setSky('noon')` in the same `eval`.

## Round 9: the Nightwharf, a warship of the air

Invented: a slab-sided hull 165 m long with a chisel bow, a control tower off to the right of its deck, one wing 216 m
across with plates across its tips, six separate engines hung well below it, two tall fins joined by a plane across their tops, a second
hull slung under the first and a lit hangar mouth in the stern. A jet can fly between any two engines, between the hull
and the inner engines, and between the fins. Three files: `src/fortress-shape.js` (the shape, where every part is, and
`solid(x, y, z, pad)`: is a point inside it), `src/fortress-look.js` (material and moving pieces), `src/fortress.js` (the
fight). `src/combat.js` has only short hooks, each marked `fortress:`. Check: `node tools/fortresstest.node.mjs [easy|normal|hard]
[flights]` (shape, parts, arcs, collisions, the fall, then whole fights flown by a stand-in and timed). Picture:
`modelshot.mjs <worktree> src/fortress-look.js:buildFortressPreview shots/x.png '{"args":[{}]}'` (the viewer has its own
paint and draws the turrets at the origin; for the real thing stage it in `tools/shot.mjs`).

### Sending it in (for a mission)

`combat.spawnFortress(o)` returns `combat.fortress`; everything in `o` may be left out:

| Field | What | Unless said |
|---|---|---|
| `x`, `z`, `y` | where, world metres; height above the sea | 8 km ahead of the jet, near its height (1,800 to 3,000) |
| `heading` | degrees: 0 flies toward -z, 90 toward -x, as a ship's | slantwise across the jet's bows |
| `route` | `[{ x, z, y }, ...]`, flown in turn, over and over; `y` may be left out | a circle of about 4 km |
| `loop: false` | the route once, then the news `'fortress:arrive'`, then straight on: a thing to stop before it gets there | goes round |
| `speed` | metres a second with all its engines | 90 |
| `calm: true` | holds its fire until it is hit or the jet is inside 4 km | shoots at once |
| `radio: false` | the ship's own radio lines (`FORTRESS_LINES`) stay unsaid, for a mission with words of its own | they are said |
| `drones: true` | sends pairs of drones out of its hangar now and then (they are jets: they count in `combat.alive`, and take the lock from its parts until they are down) | none |

One at a time: sending another replaces it. `combat.reset()` and `setEnabled()` clear it. It climbs over hills by itself, but give it a
route over the sea. On `combat.fortress`: `up` (still flying), `busy` (flying or falling), `phase` (`'none'`, `'armoured'`,
`'open'`, `'falling'`), `parts` (what can be shot at now), `count(kind)`, `health` (1 to 0), `pos`, `vel`, `heading`, `dist` (metres
from the player, `Infinity` when there is none), `clear()` (gone, with no news).

| News | With | When |
|---|---|---|
| `'fortress'` | the fortress | it is there |
| `'fortress:part'` | `{ kind, left, health, by, part }`: kind is `turret`, `launcher`, `radar` or `engine`; left, how many of that kind; by, the friend whose kill it was, or null | a part is shot away |
| `'fortress:phase'` | `{ phase, fortress }` | `'armoured'` (as it arrives), `'open'` (the core can be hit), `'falling'` |
| `'fortress:arrive'` | the fortress | the end of a route with `loop: false` |
| `'fortress:down'` | `{ x, z, how, by, time }` | it has hit the sea, 20 seconds after `'falling'` |

**Count the win at `'fortress:phase'` with `phase: 'falling'`** (nothing can go wrong after that) and hold the debrief until
`'fortress:down'`: the fall is the reward. Its parts do NOT send `'kill'`, and are in none of `combat.alive`, `shipsAlive`,
`sitesAlive` or `sites`. Each adds its score to `player.score`; the core counts as the player's one kill, and the hangar pays
900 credits when it is down. For a mission's marker use `at: [{ x: F.pos.x, y: F.pos.y, z: F.pos.z, name: 'Nightwharf' }]`.

### What it is to fight

Seventeen parts: six turrets (150 armour: four on top, two underneath), three launchers (180), a radar (120), six engines (245) and
the core (760). Each is an entry at the end of `combat.enemies` with `e.site`, `e.ship` and `e.fort` (its part in `PARTS`), so locks, boxes, the gun and
missiles treat it as a ground site; nothing else may use those places. The display boxes only the chosen part and marks the others small;
the bar along the top is `health`.
- How it goes (round 20): for four seconds blasts run in along the wings to where its back breaks, side by side and quicker and quicker, then the great one; the cruiser's run from bow and stern to her magazine, and the sea goes up on both sides of her
  (`_falling` in `src/fortress.js` and `src/cruiser.js`). In the replay the turrets of all three follow the jet by the same sums (`turretsFollow`, `src/great-tape.js`): nothing of it is on the tape.
- Turrets turn at 86 degrees a second, cannot see through the ship, and only two, three or four (Easy, Normal, Hard) fire tracer at once.
  From above only the top ones reach the jet, from below only those underneath. Flak has one fuse for the whole ship.
- Launchers ask the fight's own `_ask` (one lock, one budget, announced) and fire through `_launch`. With the radar gone they are half as slow
  again and the guns half as wild again.
- An engine lost: slower, slower to turn, and it leans to that side; with two or none it sinks to 1,100 m.
- **The core opens** when parts worth 11 of 22 are gone (an engine is worth 2, anything else 1): the leaves over the pit abaft the tower
  swing up. The hull stops rounds, so a gun must come from above; missiles find it from anywhere.
- Rounds stop on the hull; one that strikes an engine's casing anywhere hits the engine. Flying into it ends the jet; a brush inside two
  metres costs 18.
- Fights flown by the stand-in in the first jet (it presses straight in and is shot down once or twice): about 3 minutes on Easy, 5 to 6 on Normal, 6 on Hard.
- Free flight: every tenth wave (`EVERY`), and first with `?fortress=1`.

### What it costs

Near (inside 2,600 m of the camera): about 15,000 triangles in six draw calls: two halves of hull, turret houses, barrels, dish, the core's leaves.
Far: 772 triangles in two. No textures: plating is worked out in the shader. `aTag` on every corner says which part it belongs to and how
much light it gives; `uLife[part]` is 1 whole, over 1 a flash, 0 burnt black and crumpled. Its shader is built on the title screen with the others.

## Round 9: friends close up (`src/friend-shape.js`)

Inside 400 m of the camera a friend is drawn from a middle version: its aircraft's own full shape thinned to 2,500 triangles, in two tones, with glass,
bare pipes, seams, a badge on each wing (an amber ring round a pale ember) and amber fin tips. One instanced mesh a kind still, one more draw call only
while a friend is that near. Control surfaces turn in the vertex shader (`aHinge`, `aAxis`, `aDrive` on each corner, `aStick` for each friend), driven by how the
friend is turning. It is made on the device from whatever the shape is today, so a changed aircraft needs nothing done here: 1.5 ms of work a frame for about a
second after the first friend of a kind comes inside 1,200 m; the far shape is drawn until it is ready, and if anything goes wrong. `thin()` is a
general mesh thinner (quadric error, holds open edges and edges between materials). Check: `node tools/friendshapetest.node.mjs`. Picture:
`modelshot.mjs <worktree> src/aircraft/foes-show.js:friends shots/x.png '{"args":[["sf26","vg31"]]}'`.

## Round 9: the enemy's finish close up (`src/foe-look.js`)

The four close enemy shapes keep their paint in their corners; `foeMaterial` adds plating seams, glass that shines, bare pipes, and a badge on each wing (a dark
disc with a pale broken bar). `dressFoes(meshes, far)` puts it on them, one call in `src/combat.js`. No picture, no more draw calls. It knows glass and metal by
their exact paint (`GLASS`, `METAL` in `enemy-shapes.js`): change those there and in the shader together. The far shapes keep the plain material.

**Seeing it with the game's own materials**, without the game: `modelshot.mjs <worktree> src/aircraft/foes-show.js:real shots/x.png
'{"args":[{"sky":"noon"}],"w":700,"h":420,"cols":3,"views":[[0,0],[1,0],[2,0],[3,0],[4,0],[5,0]]}'` draws enemies, friends and the Nightwharf (near with parts
burnt and the core open, and far) in ten seconds, and fails loudly if any of their shaders does not build.

## Round 9: the seat and the mirrors (`src/aircraft/cockpits.js`)

What is behind the head is a hand away, so it hides more than anything else in a cockpit. The seats' head rests are now slim pads set 7 cm further back, narrower at
the top, on backs that slope in at the shoulders: of the sky behind (100 to 180 degrees round, level to 35 up) they hide 5 to 8 in a hundred; it was 25 to 42. Two
mirrors hang back from the bow, 26 degrees out and more, 4 up, so the 25 degrees either side that must stay clear are. What is in them is painted (sky, horizon,
sea, a fin), 40 triangles the pair in the tub's own mesh.

## Round 10: a cockpit worth sitting in (`src/aircraft/cockpits.js`)

What a phone on its side shows from the seat looking ahead: 24 degrees up, 32 down, 49 to each side (upright: 46 down, 22 to each side). So a thing on
the panel is seen whole only between the coaming's edge and 32 degrees down: `d` in `SPECS` is now measured from **the first line of the panel the pilot
can see under the coaming** (`seeY`), a screen's frame needs 2 cm of that above it, and at d 0.25 a phone on its side ends.
- **The bow** (`bow()`): the frame's middle ring made a smooth line (`spline`), a casting with rounded edges round it, rubber down both sides, screws, a grab
  handle up each leg. 2.4 to 2.9 degrees thick from the eye at its top, thicker toward its feet, which are outside the clear 25 degrees. How thick is one
  line (`h.wide` and the depth beside it): frame, cheeks and head-up edge now stand in front of 7 to 12 lines of sight in a hundred of the clear window (11 down to 24 up); it was 3 to 6.
- **The coaming**: rounded shoulders, a fat rolled edge that sweeps back at the sides, stitching along it (leather and a thicker roll on the cj3).
- **The panel**: frames with cut corners and keys round each screen, rounded rings and setting knobs on dials, a shadow round whatever stands proud
  (`halo`), warning lamps, a row of switches; under it, for an upright phone, knobs, a pedestal with a keypad, and rudder pedals.
- **Quarter panels** from the panel's ends back to the elbows: they fill the lower corners of the view and carry the undercarriage handle, lamps, switches
  and the throttle (and the sf26's side stick). The tub's wall stands further out behind them (`xw`; the old line is `xi`).
- **The head-up unit**: a housing with its own keys and lens under the glass (never above 12 degrees down), deep cheeks that are thin from the seat, a lit cut
  edge round the plate. The cj3 has a reflector sight; the older ones a small ball compass on the coaming.
- **The hands** (`hand`, `leverWithHand`): each lever comes with a grip and a gloved hand and sleeve as `stick.geometry` / `throttle.geometry`, in the
  aircraft's coordinates; `src/cockpit.js` turns it about `base`. The sleeve ends beside the seat wherever the grip is.
- **Three families**: modern (keys, flat switches), older and rugged (toggles, screws, hooded scope, heavier cheeks), early (leather, dials only, a winding wheel).

**What things are made of**: every corner has a `kind` (one number, the same for a whole triangle; `KIND` is exported): `paint 0, coaming 1, metal 2, rubber 3,
glass 4, cloth 5, screen 6, lamp 7`. One material can read it and give each its own shine. Colours are linear, as before; normals are smooth where a thing is round.

Cost: 4,063 to 4,855 triangles for the tub and 1,096 to 1,124 for the two levers with their hands, never over 6,000 in all (checked); three draw calls, as
before (tub, stick, throttle). Budget by part, for whoever adds something: panel 1,200, bow and frames 900, coaming 650, quarter panels 530 to 680, consoles
and seat 450, walls 250, pedestal 250, mirrors 230, head-up unit 210 to 280. A picture of all nine: the `shot.mjs` line above, one entry an aircraft.

## Round 10: jammer, gunship, transport (`src/enemy-shapes.js`)

`buildEnemyShape('jammer' | 'gunship' | 'transport', far)`; triangles near and far: 3,352 / 352, 3,644 / 426, 3,492 / 356. In `ENEMY_KINDS`, so
combat.js makes a mesh of each by itself and a kind in `KINDS` with the same name is drawn with it. `enemyAnchors('gunship').turrets`: four places
where rounds leave: right side, left side, chin, belly (Vector3, the shape's own metres). `enemyAnchors('jammer').disc`: the middle of its disc. `turned` and
`turret` make a part that looks another way. The friends' convoy: `combat.spawnFriends(n, { aircraft: 'transport' })` flies this shape in friendly markings,
far and close (`FriendMids.transport` in `src/friend-shape.js`); it has no gun and four engines, and is no player's aircraft (`airframeById` does not know it).
Picture: `modelshot.mjs <worktree> src/aircraft/foes-show.js:bigFoes shots/x.png '{"args":[{}],"cols":2}'`.

## Round 10: surfaces that answer, and the ship's fire

Close enemies' ailerons, elevators and foreplanes move. `moving(pair, roll, pitch, whole)` in enemy-shapes.js marks what rises with the stick (`aMove` on each
corner: metres for full roll to the right, for full pull); `answer(mesh, i, e, now)` in foe-look.js reads how the jet is turning and writes `aStick`, two
numbers a jet; the vertex shader adds them. One marked line in combat.js. The far shapes have none of it.
The Nightwharf's engines burn with the shared plume (`combat.plume`) inside 2,600 m, one draw call with everyone else's instead of nine sprites an engine;
further off, or when the plume has no room, the beads of light as before. `PIPE` in fortress-shape.js is the flame's width.

## Round 11: the Underquay, a yard hidden in Cleftmoor's gorge

Files: `src/hideout-shape.js` (shapes, `layout(gorge, ground)`: where everything stands, worked out from the rock, `dockSolid`, `bridgeSolid`),
`src/hideout-look.js` (one material and the searchlights), `src/hideout.js` (the fight). Check: `node tools/hideouttest.node.mjs`
(the real island, no browser). Look: `node tools/shapeview.mjs shots/x.png "-90,60,-230;0,34,0;45" "[[S.buildDock()]]"` (no browser either).

**Sending it in**: `combat.spawnHideout(o)` gives `{ sites, ship, posts }`, or null where there is no gorge. All of `o` may be left out:

| in `o` | what it does | if left out |
|---|---|---|
| `calm: true` | the launchers hold fire until a site is hit or the jet is inside 3 km | awake |
| `guns`, `launchers` | at most this many of each (there are 6 and 3) | all |
| `gates` | `'auto'`, `'shut'` or `'open'` | `'auto'` |
| `after` | how many guns, launchers and radars must be gone before the gates open by themselves | 3 |
| `radio: false` | Sundial and the yard say nothing of their own | they speak (`HIDEOUT_LINES`) |

- Guns, launchers and the radar are the arsenal's own ground sites (`gun`, `missile`, `radar`), stood on shelves on the ledges and the rim:
  each lost is the usual `'kill'` with `e.site`. They use 11 of the 12 site places (`MAX_SITES`), so ask for fewer `guns` to add sites of your own.
- The ship is a site too, `e.kind === 'dock'`, 260 armour, 1,200 points. **Nothing hurts it while the gates are shut** (`e.shut`). Left to
  themselves the gates open when the jet comes up the arm: inside 2,300 m, below 420 m, in front of them; they stand open 10 seconds and
  stay shut at least 6. `combat.hideout.open()`, `.shut()` and `.auto()` for a mission that would rather say when.
- `combat.hideout`: `on`, `gate` (0 shut to 1 open), `left` (`{ gun, missile, radar, dock }`), `gone`, `torn` (the ship has gone up), `L.dock`, `L.bridge`
  and `L.line` (`{ x, z, heading }`; the arm to fly, its last point nearest the gates) for markers.
- News: `'hideout'` (the hideout), `'hideout:gates'` (true: opening; false: shutting), `'hideout:down'` (the ship is gone: count the win here).
- The bridge hangs 97 m up between towers 380 m apart; under 90 m there is room to fly below it. It and the dock are solid to the jet, the dock to rounds
  and missiles too. After dark its guns aim by its four searchlights, which can be shot out: see round 12.
- Cost: six draw calls near by, besides those the sites always had (dock, gates, nests near and far, bridge, beams), three from far off; 4,654 triangles for the dock, 2,732 the bridge,
  1,000 a nest inside 1,500 m, 700 a gate; no textures; 0.005 ms of script a frame. About 50 ms to build and place the first time: a briefing can
  do it ahead with `game.ahead?.want('hideout', () => combat.hideout.ahead())`.

## Round 11: the Ironwake, a heavy cruiser

`src/cruiser-shape.js`, `src/cruiser-look.js`, `src/cruiser.js`; check `node tools/cruisertest.node.mjs` (its shape, its parts, whole fights flown), and on the real page, with the hideout,
`flock -w 300 /tmp/chrome.lock node tools/cruisertest.chrome.mjs shots`. The fight is the Nightwharf's: `Fortress` in
`src/fortress.js` now takes a list of what makes a ship itself (`NIGHTWHARF` there, `IRONWAKE` here: parts, numbers, words, news), and `Cruiser` changes
only what the sea changes (sailing, listing, going under, wake). A third great ship is a third list.

- 300 m long, two funnels side by side. Eight parts: three turrets, two launchers, a radar, an engine room (counts double) and the magazine, which
  opens when five points' worth are gone. From dead astern only one turret can see a jet. Without its engine room it all but stops; without its radar it shoots wide and launches slowly.
- `combat.spawnCruiser(o)` returns `combat.cruiser`. `o`: `x`, `z`, `heading` (degrees), `route: [{ x, z }]`, `loop: false`, `speed` (15 m/s), `calm`, `opens`, `radio: false`. With no
  place given it is put on open water about 7 km ahead. It steers clear of land by itself, but give it a route over deep water.
- News `'cruiser'`, `'cruiser:part'`, `'cruiser:phase'`, `'cruiser:arrive'`, `'cruiser:down'`, with what the fortress' news of the same name brings. Count the win at
  `'cruiser:phase'` with `phase: 'falling'`; `'cruiser:down'` comes 24 seconds later, when the sea has closed over it. 700 credits.
- Free flight: wave 13 and every thirteenth after; `?cruiser=1` sends it first.
- Cost: seven draw calls at most inside 2.6 km, four beyond (its turrets are always drawn); 8,082 triangles near and 524 far, and 1,464 for its turrets. No shader of its own.

## Round 11: what turns by itself (`src/foe-moving.js`)

The gunship's four turrets follow what it shoots at, each in its own arc (`GUNSHIP_TURRETS` in enemy-shapes.js), and its rounds leave the barrels that are drawn; the
jammer's disc turns; so do the fans of a friendly transport. One instanced mesh each, drawn only beside a close shape: one more draw call while there is one.
`buildEnemyShape(kind, false, true)` is the close shape without them, `buildMoving('turret' | 'disc' | 'fan')` the parts. Check `node tools/foemovingtest.node.mjs`.
With a jammer up the cockpit's radar shows a wedge of noise on its bearing, and those it hides come and go (`drawScope` in `src/cockpit.js`).

## Round 12: the Hollowtide, a missile submarine

`src/submarine-shape.js`, `submarine-look.js`, `submarine.js`; check `node tools/submarinetest.node.mjs [easy|normal|hard]` (shape, every state, whole fights flown).
The fight is the great ships' again: `Submarine` is a `Cruiser` with a list of its own (`HOLLOWTIDE`) and four states, `sub.st`: `'deep'`, `'rise'` (7 s), `'top'`, `'dive'` (8 s).

- 190 m long. Seven parts: two deck guns (1 point each), the tower (2: without it the guns shoot wide), the stern (2: it can hardly steer), three missile
  wells (3 each, to be hit **only while their doors stand open**). Eight points gone and its back breaks: down for good in 20 s. Under the water nothing of it can be locked or hit.
- Up, it opens its wells after 2.5 s, sends one missile every 4.6 s, leaves the doors open 15 s more, and dives. Two parts lost in one visit and it dives at once.
  It comes up again 1.5 to 2.4 km off, 16 to 34 s later. **After its last salvo it cannot dive**: it stays up with its wells open until it is sunk, so a mission never waits for it.
- `combat.spawnSubmarine(o)` returns `combat.submarine`; everything in `o` may be left out:

| in `o` | what it does | if left out |
|---|---|---|
| `target` | what it fires at: `{ x, z, y }`, or anything with a `pos` that moves (a ship: they follow it), or a list of ships (one each in turn) | the nearest harbour town |
| `salvos`, `each` | how many salvos, how many missiles in one | 3; and 2, 3 or 4 by level |
| `after` | seconds before it first comes up | 6 |
| `x`, `z`, `heading` | where it first comes up | open water about 6 km ahead |
| `radio: false` | Sundial and its captain say nothing of their own | they speak (`SUB_LINES`) |

- `combat.submarine`: `up`, `under`, `busy`, `health` (1 to 0), `salvos` left, `spent`, `parts` (what can be hit now), `left[i]`, `pos`, `dist`, `fired`.
- News: `'sub'` (sent), `'sub:up'` (the submarine; every time), `'sub:fire'` (the missile, how many of the salvo are left, the submarine), `'sub:dive'` (`{ sub, hurt, salvos, health }`),
  `'sub:part'` (`{ kind: 'gun' | 'tower' | 'stern' | 'door', left, health, by }`), `'sub:phase'` (`{ phase: 'falling' }`: **count the win here**), `'sub:down'` 20 s later. 600 credits.
- Free flight: wave 7 and every fourteenth after; `?submarine=1` sends it first. Build it in a briefing: `game.ahead?.want('submarine', () => combat.submarine.ahead())`.
- Cost: 5 to 7 draw calls near by, 4 far off, 1 while it is under; 5,358 triangles with guns and doors near, 316 far. The boat uses the Nightwharf's shader; the dark shape under
  the water and the helicopters' rotors share one small new one (`veilMesh`), built on the title screen. No textures. 0.009 ms of script a frame.
- **Built in steps**: `hullSteps()` (six) and the cruiser's `cruiserSteps()` (eight) are generators that `ahead()` walks through, one step a frame; `buildSubHull()` and
  `buildCruiserHull()` run them to the end. Put a `yield` between the parts of anything new. `merge` (`src/fortress-shape.js`) works out the normals itself.

**Winged missiles** (`src/winged.js`, `kind: 'winged'`): 698 km/h, 50 m over sea or land, straight at the target, dark on top; 45 armour, 150 points; they never dodge or shoot.
They are jets to everything that counts jets (`combat.alive`, `'kill'`, boxes, locks). News `'winged:near'` (it, metres left: at 6.5 km), `'winged:hit'` (it, how many still fly: one got through; `it.wing.to` is the ship it was sent at, if it was one),
`'winged:down'` (it, how many still fly, the friend who did it). One without the boat: `combat.spawnWinged({ x, z, y }, target)`. The pool of jets holds 16 in all.

## Round 12: helicopters (`src/heli.js`)

Two shapes, two kinds: `'heli'`, slim, one rotor, rockets and a chin gun, 60 armour; `'lifter'`, a fat unarmed carrier with two rotors side by side, 110. Check `node tools/helitest.node.mjs`.
`combat.spawn(n, { kind: 'heli', bearing, distance })` works as for any kind; better is `combat.spawnHelis(o)`, which returns them:

- `n` (2 slim ones), `lifters` (0), `x`, `z` (else over the nearest low land ahead), `goal: { x, z }` (a carrier that gets there is `'through'`), `path: [{ x, z }, ...]` (flown round and
  round) or `path: 'gorge'` (up and down the arm of Cleftmoor's gorge, between its walls), `around: ship` (they circle it as it sails), `high` (62 m over what is under them), `hold`, `armed: false`, `stay` (seconds until they may leave).
- They hover, turn on the spot to face a jet inside 4.6 km, slide out of its nose, pop up to 95 m to fire six rockets (4 easy, 8 hard), which fly straight and are never a lock on the player.
  A missile sent at one makes it drop to 20 m and throw two flares.
- **Hard to lock near the ground**: under 130 m a lock takes 2.5 times as long and only starts inside 3.3 km (`shy` in the kind's record). The gun brings one down in 0.4 s.
- News `'heli:rockets'`, `'heli:down'` besides the usual `'kill'`. Free flight: two or three with waves 4, 9, 12, 14, 17, 19 ... (`heliDue`: never a great ship's wave) when low land lies ahead.
- Cost: one draw call a kind near and one far, one for all rotors; 2,596 and 2,072 triangles near, 308 and 200 far; 0.011 ms of script a frame for six.
- **A kind that flies itself** has `own(C, e, dt)` in its record (`addKind` in `src/foe-kinds.js`); `shy` and `lost` beside it. What it remembers goes in `e.wing`.

## Round 12: searchlights that matter (`src/searchlight.js`)

The hideout's four and the cruiser's two burn after dark (dusk, night, storm). A jet caught in a beam is shot at 38% closer by the guns that stand with it; with lamps burning but not on it, 15% wider than
by day; with every lamp shot out, 60% wider. A lamp goes out to one round of the gun within 7 m. By day nothing changes. News `'light'` (true, false) and `'light:out'` (how many are left).
Check `node tools/searchlighttest.node.mjs`. The cruiser's beams are one more draw call, at night only.

## Round 13: the Morrow, our own carrier (`src/carrier.js`, `src/carrier-shape.js`)

A friendly aircraft carrier, 300 m, its deck 76 m across at 19 m, on `game.carrier` (the fight makes it; nothing is built until it is wanted). Check `node tools/carriertest.node.mjs`.

- `game.carrier.place({ x, z, heading, speed })` (**heading in radians**, forward is (-sin h, -cos h); speed in m/s, 12 looks right), `.remove()`, `.on`, `.pos` (at the waterline), `.vel`, `.heading`,
  `.deckAt(x, z)` (height of the deck there, or null), `.toWorld([x, y, z], out)`, `.toShip(pos, out)`, `.deck` (the measures, the same as `/home/claude/run/carrier-deck.json`). Bow is -z, starboard +x.
- It goes when a sortie begins or ends (`combat.reset()`), except one put down in the same moment, just before the sortie begins. So: place it on 'begin', or right before `game.begin()`.
- Build it in a briefing: `const job = game.carrier.ahead(); job.next()` once a frame (eight steps, 46 ms the longest on this machine, together 0.2 s). `place()` builds what is not built.
- The landing run (`deck.run`, 9 degrees to port: its heading is `carrier.heading + deck.angle`), the catapult (`deck.cat`) and 9 m to either side of them are kept clear: the test looks.
- **Wires**: `carrier.wire(k, out)` is where wire k (0 to 3, the first met first) crosses the run; `carrier.hold(k, pos)` every frame draws it out to the hook, `hold(-1)` lets it go.
- **Catapult**: the blast shield comes up by itself behind a jet that stands on it and goes down after; steam lies along the slot where the jet ran (`carrier.shield = 0..1` to say otherwise). Works during films too.
- **The ball** shows how a landing goes, for anyone flying in from astern: high of `carrier.glide` (3.5 degrees) it stands high, low it stands low and red, between green lamps.
- Solid: into it is the end of the jet, brushing it a scrape. Not while `game.landing.on` or `game.takeoff.on`, nor for 3 s after. Missiles and rounds burst on it. Nothing hurts it. Two escorts keep station 2 km off (solid too).
- What is painted on the deck (lines, rubber, the slots, tie-down eyes, lamps let into the run) is worked out in the ships' one shader (`FLIGHT_DECK` in `src/fortress-look.js`, switched on by `uSea` 2),
  so it is sharp at any distance and costs no triangles and no texture. The hull is the cruiser's kit and the same shader program.
- **Her sides and island** are worked out the same way (`SHIP_SIDE`, beside `FLIGHT_DECK`): doors, louvres, hose boxes, pipes, openings, gratings, ladders, frames, draught marks, rust; only on what is painted as plate, and gone
  before it is finer than a pixel. What faces down is lit a little from the sea (every ship at sea has this).
- **`src/carrier-island.js`**: rails, stairs, bridge wings, radar faces, mast legs, flags, funnel bands and pipes, her name and mooring deck at the stern. Two lots: `put` is always there; `also` (last in the shape, from
  `geometry.userData.plain` on) is left out while DECK's finer island is drawn (`carrier.close.on`, within 1300 m). Something new that DECK has too goes in `also`.
- **The wake** (`src/carrier-wake.js`): one mesh of 90 triangles a ship; the shader draws the wave that breaks at the stem, lace along the side, boiling water astern, the pale road and the two arms of swell 19.5 degrees out.
  Foam lies still in the sea. `uWay[k]` (one for each ship in the mesh, `aOf` says whose a point is) is how far she has come, her speed (how long the swell is) and how much of a wake there is. Foam is as white as the sea's own
  whitecaps (`foamLight`, once a frame), so it is dim into a low sun. `shipWake(far, half breadth, length, stem z, how far astern)` gives any ship one: call `.sail(x, z, heading, speed)` every frame (the Ironwake, the Hollowtide).
  `fleetWake(far)` holds up to six in one draw call: the convoys' small ships (`src/ships.js`, sizes in `WAKES`; a new kind of ship needs a line there). **It bends**: `Course` keeps a ship's heading at every 24 m of her way and
  `bendWake` lays the mesh along it (0.02 ms for six ships); the arms of the swell are drawn together inside a tight turn. One shader program for all, built on the title screen. Check: `node tools/waketest.node.mjs`.
- **The small ships** (`src/ships-shape.js`; drawn and sunk by `src/ships.js`): escort 1,010 triangles, cargo ship 1,776 (with their rails, round 16), flat plates with the paint in the corners, in the instanced meshes they always had. The length, beam, deck and the two rings
  the escort's guns stand on must stay: the fight aims from them. The carrier's two escorts are the same shape, tinted blue. Pictures without a browser: `with: "./shipsin.mjs", fight: 1` and a `does` that spawns and sails them.
- **Near and far**: DECK's close-up thins out from 1,090 m and is put away at 1,460; from 1,210 m the plain squadron and tractors stand under it again, in the same places (`PARKED` follows his). At 2,400 m the full hull gives way to the
  far one, which has the mast's arms, gun platforms and stern openings, so that it is not seen. Pictures on the real page from anywhere: `node tools/shipeye.chrome.mjs [names]`.
- Cost: 7 draw calls near by (hull, squadron, radar, shield, wires, escorts, wake), 4 past 2.4 km; 21,500 triangles near by with eleven parked aircraft (hull 13,500, of which 2,000 go when DECK's island is drawn), 1,700 far.
  No textures. Pieces are laid out once, in the ship's own space. Up to 28 sprites near by (lamps, spray at the stem, the ball).

## Round 13: the station in the snow (`src/hideout-station.js`, `hideout-station-shape.js`)

Farwatch, on its shelf over the Long Sound: two radar domes to bring down, four guns under white nets, two launchers, a power house, a mast. Check `node tools/stationtest.node.mjs`.

- `combat.spawnStation({ calm, guns, launchers, after, radio })` gives `{ sites, domes, posts, power, mast }`, or null where there is no such place. It stands on `game.scenery.north.station.pads`; `x`, `z`, `heading`
  (degrees) put it anywhere level. `after`: how many guns and launchers must be gone before the domes can be hurt (0). `combat.station.left` counts what stands.
- All of it are ground sites: kinds `'dome'`, `'power'`, `'mast'` beside the usual `'gun'` and `'missile'`; boxes, locks, `'kill'` and a mission's `targets` work as for any site.
- News `'station'`, `'station:dome'` (it, how many still stand), `'station:dark'`, `'station:down'` (both domes: **count the win here**). Lines `STATION_LINES` (keys `st...`).
- A dome loses panels at 70% and 34% of its armour, and falls in from the top when it is lost. Without the power house the lamps go out and the guns, on hand cranks, shoot half as wide again and burst flak less often.
  The mast falls like a tree.
- What a straight pass at 120 m costs a jet that never dodges and has no flares, on average (and at worst): easy 20% (26), normal 53% (74), hard 103%. Nearly all of it from the two launchers.
- The snow is lived in: roads worn from the carriers' yard to every post (`road`, laid on `ground(x, z)`; the shader draws ruts, kind -4 in `src/hideout-look.js`), drifts in the lee of things (`drift`), lamps on poles, fuel
  drums. Its guns wear whitewash: `site.tint = [r, g, b]` is a coat over any site's paint (`src/sites.js`).
- Cost: 4 draw calls near, 3 past 2 km, none past 15 km, besides the sites' own; 6,900 triangles near. No new shader, no textures. While a dome comes in 0.014 ms a frame.

## Round 13: an icebreaker (`src/hideout-breaker.js`)

`combat.spawnShips([{ kind: 'breaker', x, z, heading, goal }])`, or `'breaker'` in a mission's list of ships: 195 m, 7 m/s, 420 armour, 500 points, a light gun at each end, no missiles.
It leaves a lane of broken ice (120 floes in one draw call, 90 seconds each). Check `node tools/breakertest.node.mjs`. One draw call for the ship; neither is there without it.

## Round 13: where the submarine will come up

`combat.submarine.hint`: `{ x, z, k }` while it is under or rising, else null; `k` runs from 0 to 1 over its last twenty seconds, and the place, 900 m out at first, closes in with it. For the radar.

## Pictures of ships and stations without a browser

`node tools/sceneryview.mjs shots/x.png '[{"with":"./shipsin.mjs", ...}]'`: the real sea, land and sky with the fight's own meshes and shaders in it, four pictures in five seconds, no queue. In each view: `ship` places the
Morrow; `does` (JavaScript with `C` the fight, `G` the game) runs before, `then` (also `cam`, `t`) after she is laid out; `"fight":1` with `"then":"C.laid=99;C.prepare(cam)"` draws everything in the fight, not only her;
`lights` 0 or 1. Missing against the browser: shadows, the sky mirrored in shiny paint, glow; the light in the shade is bluer than in the game.

## Round 16: skins that look photographed (`src/foe-paint.js`, `src/foe-worn.js`)

Everything here is worked out in the shader from the game's own noise (`world.noise`, uniform `uGrit`, also on `jet.far.uGrit`) and from what each corner knows. No picture is loaded, no draw call is added.

- **What a corner of a close aircraft knows** (`finish` in `src/enemy-shapes.js`): `aSkin` = on a hull the cosine and sine of the way round and the radius there, on a wing the share of the chord, the metres out and
  the chord; then the sort (0 hull, 1 wing, 2 inside a jet pipe) + 8 x the number of the missile it belongs to. `aNook` = how open to the sky it is (1 to 0.3), and what it is painted with: 1 the main paint, 0 other
  paint, -1 glass, -2 bare metal. That last number travels as the fourth number of a colour (`METAL`, `GLASS`, `PAINT[k].top`): **a new colour array for glass or metal needs it**.
- **`LOOKS`** (`foe-paint.js`) holds each kind's two camouflage colours, the size of a patch, where the pilot's head is (`seat`: half the distance between two, y, z, sill) and where the canopy's bow crosses. `PAINT[k].top` is the middle of the two
  colours, so the far shape, the pieces of a broken one and the close one are the same tone. A new kind needs a line there.
- **The cockpit is not modelled**: `cabin()` follows the eye's ray through the glass and finds a helmet, shoulders, a seat, the coaming, or the way out through the other side.
- **Missiles on rails**: `hung()` in `enemy-shapes.js`; four on a fighter and an ace, `anchors.rails` says where. `nextRail(e, out)` (`foe-look.js`) gives where the next one leaves and counts `e.shots`; a missile that is gone is folded away in the vertex shader
  (`aStick.w`: whole part how many are left, after the point the heat of the pipes).
- **Borrowed aircraft** (`BORROWED`, `borrow` in `foe-look.js`): in free flight the leading pair of a wave of four or more flies CD-33s or GW-34s in dark paint, two waves in three, from the second. Only if the title screen had the time to build them (main.js, `ahead`), never built in
  a fight. The replay knows them, and named aces too, by `craft` and `tint` (`tape.js`, `replay.js`).
- **Friends and named aces close up** (`src/friend-shape.js`) wear the same skin (sort 3: seams laid from above and from the side, since a thinned shape no longer knows its parts).
- **Crevices** (`crevices` in `foe-paint.js`): the shape is laid out in cells and each corner looks out in fourteen directions: 2 to 8 ms a shape, one shape a frame after the start (`nooks`, `Fleet.open`, `Outposts.open`), at once for one about to be drawn.
- **Small ships and ground sites** (`foe-worn.js`): one shader for both. The second number of `aNook` says what a corner is made of: 0 painted steel, 1 net, 2 earth (+0.45 where it frays into the grass), 3 concrete (+0.45 at its edge), 4 windows, 5 boxes, 6 a ship's side, 7 a deck, 8 ice, 9 a rail (thin sheets along the deck's edge, `rails` in `ships-shape.js`; the wires and posts are drawn, the rest let through).
  Ships are sorted by where a face is (`steel`, `boxes` in `src/ships.js`); sites say it as they are built (`this.kind` in `Build`, `src/sites.js`; also new there: `net`, `berm`, `man`). `aHurt`: how much of a ship is burnt, from its armour. A site's tint over 1.15 in blue is snow.
- **The Nightwharf, the Ironwake, the Hollowtide** (`fortressMaterial`): faded plates, rust (oil in the air), stained decks, dished plating. Not the carrier.
- **`PAINT_NORMAL`** leans the light by a height (`swells`, metres). It must never see a step of nothing: two points of the picture on one place gave black specks close up, which is why it is guarded.
- **Pictures**: `node tools/foeeye.mjs shots/x.png 'fighter,ace:front,heavy@dusk,foe-gw34,friend-sv21,escort,escort:sun,gun,missile:above,cruiser,fortress:below' 1 640 360` (no browser, five seconds); on the real page `tools/foereal.chrome.mjs [names]`. Checks: `node tools/foestest.node.mjs`.
- **Small ships are as bright as the great ones**: `wornMaterial(far, noise, 1)` gives back less of a high sun (`uDay`). The carrier's two escorts wear the same paint (`wornEscort`).
- **Farwatch**: its domes are in the works' paint now, and the snowfield lights it from below and the side (`worksMaterial(..., 1)`, uniform `uSnowfield`).
- **Tests that throw dice**: three.js takes four of `Math.random` for the name of every mesh, paint and shape, so one more of them is another fight. Seed again after the fight is built.

## Round 17: how they die, and what a hit leaves behind

- **Broken aircraft** (`src/ends.js`): cut from the fight's own close shape and drawn with its own paint (`foeMaterial`), so nothing changes in the moment it breaks. Six parts now: nose, two wings, tail, the fin (`FIN`: the tallest thin thing behind the
  break) and an engine (`ENGINE`, made by `engine()`; nobody sees it until it flies out). A fin that has not come off rides on the tail. `S.has[part]` says which a kind has. A `dive` or a `roll` near the player loses its fin or an engine at once (`start`).
  `aTear` is how far a corner is from where its part tears off (metres; -1 the hollow inside, -2 bent strips at the rim); `TEAR` eats the edge away, blackens it, makes it glow and draws frames on the inside. The bottom row of a part's matrix (`elements[3]`) switches all that on.
  Where a wing has gone its stump stays on the body: the wing's root drawn once more as part of the tail (`aTear` below -9), seen only when that wing is off (`elements[7]` and `[11]` of the tail's matrix).
  Friends and named aces: `cutCraft`, see round 19. The small pieces (`bits`) are bent, torn plates (`scrapGeometry`), not slabs.
- **Small ships** (`src/ships.js`): `aHurt` is four numbers an instance: how burnt + 2 x (200 + the mast's lean in hundredths), how far she has broken, and her last two hits (`struckAt`). `breaks(e)`: half of them break in two at `BACK` (`ships-shape.js`: a station of the hull stands
  there, and two torn ends that nobody sees before), the others go down by the bow, seldom by the stern. It is worked out from `sink` and the signs of `list` and `trim` only, so the replay shows it too (not the hit marks). All the moving is done by `ruin()` in the shader (`foe-worn.js`).
  Which half a face belongs to, and whether it is of the mast, is in the sign and size of `aNook.x`: keep to `openUp` when you change that number.
- **Ground sites** (`src/sites.js`): wrecks are not squashed any more. `past` (seconds since) drives it: huts crumple, the net burns off, soot is thrown outward from the middle; the radar's tower falls with its dish (`o.tower = 100` marks what goes over), the launcher's tubes roll off, the gun's barrels drop.
- **The sun's way** (`cast`, `ring` in `wornMaterial`; `SHADE` in `sites.js`): there are no shadow maps out there, so each point looks toward the sun past at most five upright drums and a wall of earth. Something tall added to a site or a ship needs a drum there.
- **Great ships** (`fortress-look.js`): turrets, dishes and hatches wear the small ships' steel (`wear`); a missile leaves its mark where it struck (`Fortress.wound`, `uWound`, six at most, nothing asked before the first).
- **Burners by day**: `combat.js`, `prepare`: short, pale, with knots; the orange sheath is for dusk and night (over blue it came out pink).
- **Pictures**: `node tools/foedies.mjs shots/x.png 'cargo:13:two,escort:15:one,radar:2.5,hulk-ace:0.8@dusk,cruiser:5,fly-fighter:1'` (no browser, seconds); the same on the real page: `timeout 280 node tools/foereal.chrome.mjs [list]`.

## Round 18: a hundred metres away

- **Shade of one part on another** (`src/foe-shade.js`): each point of a close enemy, friend or ace looks toward the sun past at most eight thin sheets (wings, tails, fins) and five tubes (bodies, engines). `panel` and `hull` leave
  what they were built from on the part (`P.sheet`, `P.tube`), `castersOf` sorts them by size; for one of the player's kinds `castersOfCraft` reads `paint.wingFull`, `STAB`, `tailFull` and the heights off the shape. A part that is
  turned after it was built (`turned`) throws none; nor does anything made with `small()`. Not asked beyond half a metre a pixel, nor on what faces away from the sun, nor on a broken one (src/ends.js).
- **Fighter, ace, bomber, drone, gunship and the convoy's transport** have a body that swells into the wing (`lens`), housings under the flaps and pods (`pod`), aerials (`blade`), a parachute housing under the fin, wing tips and keels; two weapons under the drone. Limits: ace 4,500, drone 2,200.
  Two rows of a `lens` far closer together than the next pair make its curve overshoot (corners facing the wrong way): space them evenly.
- **Strip lamps** (`strips` in `LOOKS`, `STRIP`, `stripLamps`): dim green bars on flanks and fins of enemies and friends at dusk and night.
- **Unit band** round the top of a fin: `flash` in `LOOKS`. **Vapour** over the wings of whoever pulls more than 0.4 within 1,100 m (`_drawJets` in combat.js, six puffs).
- **Named aces' coats** (`src/foe-coats.js`, `LIVERY`): a second colour in a pattern nobody else has, drawn from where a point is on the aircraft, so it fits all twenty kinds. It rides on `e.tint` (`tint.coat`, `tint.nose`), so the replay has it.
  A new ace needs a line there; one without gets a pale back and fins. Seen: `node tools/foeeye.mjs shots/x.png 'foe-vg31-Tinder,foe-sf26-Pike'` with `SHAPES=` for kinds not on the title.
- **Ground round a site** (`src/site-ground.js`): track, worn grass, the shade on the field; one mesh for all twelve places, one draw, one site laid a frame. `drawnHeight` gives the land as its triangles have it (needs `n` of an island in `game.scenery.islands`).
  Sites and small ships are under the clouds' shade now (`CLOUD_OVER` in `foe-worn.js`), sites behind their hills too (`SiteGround.hill`, the fourth number of `aHurt`).
  Nothing in its shader may be called `uFill`: src/ground-shade.js finds the land by that name, and once found this.
  In `sceneryview` pictures look at ONE site a run: the tool sends a shape's corners once, and the second picture has the first one's ground.
- **Boxes** (`src/spill.js`): 26 a ship, two ships remembered, 100 seconds; worked out from the clock and `sink`, `list`, `trim`.
- **Holes in the replay** (`src/foe-marks.js`): written on the tape (`tape.holes`) by `struckAt`'s caller and `Fortress.wound`, shown by `shipThen`, `greatThen`. The cruiser and the submarine are not in the replay at all.
- Check: `node tools/foeshadetest.node.mjs`, `foemarkstest.node.mjs`. Staged: `node tools/foedies.mjs shots/x.png 'fly-Tinder:0.6:far,fly-fighter:1:turn,fly-heavy:0.3:side'`; the same words for `foereal.chrome.mjs`.

## Round 19: aces' wrecks, the great ones in the replay, jammer and helicopters

- **Wrecks of friends and named aces** (`cutCraft`, `src/ends.js`) wear the paint, the glass and the coat of the whole one: `friendMaterial` itself with the tear laid over it (`_paint`; one shader more in place of the old one, `far-hulk-friend`), the coat sent an
  instance at a time (`coatOn`, `src/friend-shape.js`). Cut twice: the far-off shape as soon as an aircraft is expected (`expect`), the close one (2,500 triangles, 3,600 to 4,900 cut) once `FriendMids` has made it, a little a frame (`_finer`), and never while one of that kind is broken.
  A wing is everything that touches from its tip inward (these wings are many pieces); a fin is the lowest cut at which something thin stands by itself behind the break (`finOf`; flying wings and those whose fins stand on the wing have none: `FINLESS` in
  `tools/acewrecktest.node.mjs`); stumps and an engine as the enemy's have. An ace on fire but still whole is drawn close up too. The strip lamps are out on every wreck, the sun is turned into each part's own frame, and what is torn does not mirror the sky (`rawAt`).
- **The replay** (`src/great-tape.js`): the fortress, the cruiser or the submarine, whichever is there, on one track of the tape (`F`, 14 numbers a look; `FW` says which). `stands` is what has not been shot away. Check: `tools/greattapetest.node.mjs`.
- **Jammer, heli, lifter**: 4,872, 3,514 and 3,400 triangles close up; saddles, flap housings, bays, masts and hubs, aerials, pods (`lens`, `pod`, `blade`).
- **Cruiser and submarine**: the foot of the side (`vShip.y < 7`) is faded red, weed, wet and salt, with no ruled line; windows on all three great ones are dark glass by day.
- **Pictures**: `node tools/foedies.mjs shots/x.png 'hulk-Mortar:0.5:wing,hulk-Pike:0.8@dusk,submarine:0:bow'` (`SHAPES=sf26` before it for aces).
- **Pipes, ladders, louvres and doors** on the walls of every warship: `FITTINGS` (`src/foe-worn.js`), drawn within 300 m or so only; the wash where the sea meets a hull goes by the height over the sea, so it follows one that heels or goes under.

## Round 21: the skimmer (`src/skimmer.js`, kind `skimmer`)

44 m long, 45 across: two boats side by side, a broad wing between them, four engines between the bows blowing in under it, launch boxes with orange lids on its back, a leaning fin on each stern with half a tailplane on top, rust-red below. Its shape: `skimmer(far)` in
`src/enemy-shapes.js` (7,400 triangles near, 670 far); turrets `SKIMMER_TURRETS`, launch places `SKIMMER_TUBES`. It flies itself (`own`, `shy`, `lost`: `src/foe-kinds.js`) at `SKIM.high` metres, 570 km/h, turning 9.5 degrees a second, round land (`ashore`).
**How it is fought**: no lock from more than 420 m above it unless within 1.5 km (it says so once: come down low); a jet low behind it gets charges in its path (`drops`, `charges`): each column goes up 1.35 s ahead of him (Normal) and stands two seconds, 9 armour
to fly through; two stern guns that reach everywhere but dead ahead; missiles thrown up out of the boxes from 1.5 to 6.5 km, by everybody's rules (`_ask`). 360 armour (six missiles); under half an engine goes (`engineOut`) and it slows. Shot down it always meets the water (`endOdds`): mostly skipping over it, then sinking under a column.
**Sending one**: `combat.spawnSkimmer({ x, z, heading, goal: { x, z }, stay, hold, armed })`, all optional; with `goal` it runs there and is `'through'` 420 m short. Null when there is no open sea ahead. News `'skimmer'`, `'skimmer:launch'`, `'skimmer:charge'` (pos), `'skimmer:down'`.
Free flight: waves 5, 11, 17 ... over open sea, in place of that wave's convoy; it leaves after two and a half minutes. Its wake is the ships' own (`Fleet.skims`), the spray 14 sprites (`skimmerSpray`), drawn within 5 km and in the replay too (the charges' columns are not on the tape).
See it: `node tools/foeeye.mjs shots/x.png 'skimmer:rear,skimmer:front' 1.35`; `node tools/firelab.mjs shots/x.jpg skimmer`; on the real page `tools/killreal.chrome.mjs 'skim*'`. Check: `node tools/skimmertest.node.mjs [seed]`.

## Round 22: the enemies he meets most, close up

- **Winged missile** (2,224 triangles near, 116 far) and **drone** (2,228, 118): built again. No tubes: `hull(..., { edge: true })` gives a body a sharp edge down each side (`keel`: two corners in one place there, `n` must be even),
  and `halves(top, belly)` changes the paint on that edge. The missile: the engine's mouth on its back, swept wings on knuckles, two fins leaning out with orange tips, a slanting window, the ring its booster fell from. The drone: a flat body the wing
  grows out of, the engine sunk in its back over a scorched tray, a ball of windows under the nose. The nozzles moved: `enemyAnchors`.
- **Fighter** (5,114) and **ace** (4,982; the limit is 5,200): a flat sharp nose that runs into the wing's root, a tooth in the front edge (closer than 0.2 m between its two stations the normals turn over), a step and outer flaps at the pipe, stubs with the flares' boxes beside it, a ridge
  to the fin, a wider scoop, a missile on each of the fighter's wingtips that stays (`hung` with number 0). Darker paint, a crisper edge between its two colours (`soft` in `foe-paint.js`), plates less apart.
- **Vapour over the wings** in a hard turn is eight long thin puffs, not six round ones (`_drawJets`).
- **Ships**: a dozen men on deck (`crew` in `ships-shape.js`, told by the last number of their colour, `MAN`; gone once she burns) and smoke out of the funnel (`funnelSmoke` in `ships.js`: eleven puffs that follow from the clock, dark once she is hurt, within 3.6 km).
- **A whole fight in one picture, without a browser**: `node tools/posterlab.mjs shots/x.png dusk,noon,night 1100 520` (2532 1170 is his phone): ten jets on paths laid by hand, a kill, a missile, flak, flares, a burning escort. A minute. On the real page, with his own jet in it:
  `timeout 440 node tools/killreal.chrome.mjs poster close ships` (`posternoon`, `closedusk`; `DRY=1` first).

## Round 23: three big ones with an edge, and what finds an enemy by eye

- **Heavy, jammer, gunship** (`edge: true` in `hull`; the number of points round must be even, in the far shape too): each has a long low nose, flat along its sides, that runs back into the wing's root; the heavy's four round engines are two flat housings with one wide mouth each, a plate down its middle and two pipes
  behind; the others' engines have square mouths with dark lips. The jammer's whiskers are swept back and dark, its stripe narrow and behind the disc's middle. Anchors, spans and what moves are where they were. Triangles near / far: heavy 4,908 / 278 (was 4,920 / 374), jammer 4,988 / 322 (4,872 / 352), gunship 5,228 / 410 (5,184 / 426).
- **The sky's light on them**: they took half of what the player's own paint takes (`withFar` in `src/effects.js`): now sun to shade is four to one on both. Ships were right and are as they were.
- **The glint** (`glint` in `src/combat.js`): from 220 m to 7 km the sun throws a dim spark off the glass and a flash off the flat of a wing or its side when that stands half way between the sun and the eye; orange at dusk, none at night, none behind a cloud (asked four times a second an aircraft). One glow each, no draw call.
- Checks: `node tools/foeglinttest.node.mjs` (glint, sparks, flak). Pictures: `node tools/foeeye.mjs shots/x.png 'heavy:rear@dusk,...' 1.3`; `GUN=1` walks a burst of the gun over it, `BURN=0.7` lights the burner, `DOES` and `THEN` are lines of JavaScript before and after it is laid out (`FOE` is the aircraft).

**Round 26**: with its burner lit an enemy's pipe glows by day too (`day` in `PAINT_COLOR`, `src/foe-paint.js`: orange-yellow at the bottom, red on the petals round it), and the bare metal outside is warmer: straw and blue. `BURN=0.8 node tools/foeeye.mjs shots/x.png 'fighter,ace,winged' 0.9` shows it.

**Round 27**: the bomber's paint is a stop darker (its belly a stop and a half), the lifter's half a stop (`LOOKS`, `PAINT`): in the noon sun their flanks were white paper. And whole sections of a skin, three to four metres long, are
a shade apart (`part` in `foe-paint.js`): what is still seen of plates at three hundred metres.
