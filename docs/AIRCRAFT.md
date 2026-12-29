# Flyable aircraft: the contract (the lead's file)

Ten aircraft to fly, asked to be "hyper realistic in look and feel". Several bots work on them at once, so this page says
where one bot's work ends and the next begins. `tools/aircrafttest.node.mjs` checks every aircraft against it in plain
Node: `node tools/aircrafttest.node.mjs <id>`. What still gives each one away as a model is in "The critic's list" below.

## One aircraft is two small files, already listed where they need to be

| File | Holds | Owner |
| --- | --- | --- |
| `src/airframe-<id>.js` | plain data: name, price, flying numbers, armour, weapons (no 3D library: tests read it in Node) | HANGAR (`vt70`: JETS) |
| `src/aircraft/<id>.js` | `export function build({ far })`: the shape, made with the kit `src/airframe-kit.js`; the big forms JETS (round 12), the small parts DETAIL | JETS, DETAIL |
| `src/airframes.js` | the table `AIRFRAMES` (all ten are in it), `forSale(a)`, `prizeOf(medal)` | JETS |
| `src/aircraft/boattail.js` | `boatTail(...)`: the body closing to a flat edge between two jet pipes | JETS |
| `src/aircraft/panes.js` | `flatScreen(hood, ...)`, `pane(...)`: windscreens of flat panes (round 13) | JETS |
| `src/aircraft/tips.js` | `tipped(at, end, ...)`, `tipSpans(...)`: the ends of wings, tailplanes and fins; `fence(...)` | JETS |
| `src/aircraft/slot.js`, `pipes.js` | `boxed(...)`, `lips(...)`: a slot exhaust; `plainPipe(...)`: a smooth cone in place of petals; `petalled(nz, { ...PIPE, kind })`: four other ends (round 15): `feathers` `double` `fluted` `broad` | JETS |
| `src/aircraft/trim.js` | small parts of the skin (round 16): `boss` (a jack's blister on a wing or fin), `bullet`, `housing` (a parachute's box), `conduit`, and in ink alone `dispenser`, `hatches` | JETS |
| `src/aircraft/well-look.js`, `duct-look.js`, `store-look.js` | what is painted, by shader alone, inside wheel wells, weapon bays and doors; down an intake; on a hanging missile (round 18: "Near enough to touch" below) | JETS |
| `src/aircraft/pipe-look.js` | the bare metal of the jet pipes, by shader alone (round 26: "From behind" below) | JETS |
| `src/aircraft/vents.js` | `vents(...)` (louvres: ink since round 16; one patch on a friend), `scoop(...)`, `plate(...)` (armour, bolted-on panels), `aerial(...)` | JETS |
| `src/aircraft/ashwing.js` | the first jet's tips and belly (round 14): `finTip`, `stabTip`, `underside(...)`; `door(...)`, an engine's door of 32 triangles, for any belly | JETS |
| `src/aircraft/eyelids.js` | the CJ-3's two eyelids, the ring they close on and their hinges | JETS |
| `src/aircraft/gear.js`, `stores.js`, `hurt.js` | undercarriage, wells and bay doors; missiles; damage | DETAIL |
| `src/aircraft/index.js` | `buildAircraft(id)`, `poseOf(model, input)`, `assembleAircraft(id, opts)`: every aircraft in one format | JETS |
| `src/jet.js`, `src/jet-paint.js`, `src/jet-mount.js`, `src/paint.js`, `src/textures.js` | mounting, materials, the painter, lights, flames, vapour (`docs/LOOK.md`) | LOOK |
| `src/flight.js`, `src/cockpit.js`, `src/audio.js`, `src/hud.js` | how it flies, sounds and reads | SMOOTH, FOES, SOUND, HUD |

The ten: `sf26` SF-26 Ashwing (the first jet; `src/jet-detail.js`), `dl9` DL-9 Quickthorn (tailless delta), `st44` ST-44
Bulwark (heavy two-seater), `cj3` CJ-3 Pennant (early swept-wing jet, intake in the nose), `tb12` TB-12 Wishbone (twin-boom
light fighter), `aj8` AJ-8 Ironbark (straight-wing attack jet), `vg31` VG-31 Longreach (swing-wing interceptor), `fs17` FS-17
Switchback (forward-swept fighter), `bw52` BW-52 Broadleaf (flying-wing striker), `vt70` VT-70 Wolfsbane (the prize).
(`src/airframe-shape.js` still builds the two oldest from measurements for `{ old: true }`.)
Every one is an invented design with an invented name: realistic, never a copy of a real aircraft, no real names,
makers, air forces or insignia.

## The tenth: VT-70 Wolfsbane, a prize (round 11)

`vt70` is won by sinking the Nightwharf, never bought. In the table it has `prize: 'clear-nightwharf'` (the medal that
gives it) and `price: Infinity`, so nothing that has not heard of prizes can sell it. `forSale(a)` and `prizeOf(medal)` in
`src/airframes.js` are the questions to ask; `src/progress.js` hands it over with the medal; "Try it" works before.

**The shape** (`src/aircraft/vt70.js`): a long nose with a sharp edge all round that widens without a corner into a flat
body, cropped-diamond foreplanes on that edge, a wing set far back, and no fin: the outer end of each wing hangs down 42
degrees and turns whole, for yaw and as the air brake. Two flat pipes, each with an upper and a lower paddle between
fixed cheeks: both up to raise the nose, one side against the other to roll, a little apart in full burner.
Ten movers beside the gear and doors, no texture and no material of its own. Since round 12 its four missiles are inside,
in two bays one behind the other in the flat tunnel between the ducts (`BAYS`): the short pair ahead, the long pair behind.

**Pipes that steer.** `anchors.steer` names, for each flame, the movers it follows (`[['paddleUpR', 'paddleDownR'],
[...]]`); `steerFlame(model, pose, i, thing)` in `src/aircraft/index.js` puts the flame where they point it, and leaves any
other aircraft's blowing straight. A paddle's hinge line lies inside the pipe: by that the pipes' shader tells its
hot inner face from its outer one, so keep it there.

**How it flies.** `fly.vector` (0 to 1, left out: 0) is how much of the steering its pipes do: `src/flight.js` gives back
up to four fifths of what the wings lose near the stall (three fifths of that with the throttle shut, all of it open),
and most of the control a stalled aircraft has lost. Slow, the nose also swings up to 25 degrees ahead of the way it is
going (13 is the most of any other) and settles back as the stick is eased: point, shoot, let go. At speed it changes nothing. Who would choose it: a pilot who likes
to pull the air brake, let the enemy slide past, and swing the nose round on the spot. Who would not: anyone who fights
fast (every hard turn costs it more speed than any other), or who means to be hit or to stay long.
`tools/vt70test.node.mjs` flies all ten and prints this; it fails if the Wolfsbane becomes best at anything else:

| | half turn from cruise | speed left | back to 350 m/s | smallest circle, brake out | climb | roll in 0.5 s | flat out |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Ashwing | 4.2 s | 227 m/s | 2.2 s | 425 m | 181 m/s | 84 deg | 500 m/s |
| Quickthorn | 3.6 | 225 | 1.7 | 348 | 178 | 110 | 480 |
| Bulwark | 5.0 | 234 | 2.7 | 543 | 188 | 60 | 550 |
| Pennant | 4.1 | 223 | 2.4 | 374 | 158 | 87 | 425 |
| Wishbone | 3.8 | 219 | 1.9 | 333 | 171 | 125 | 460 |
| Ironbark | 4.6 | 235 | 3.0 | 345 | 143 | 64 | 390 |
| Longreach | 4.8 | 228 | 2.3 | 433 | 209 | 71 | 610 |
| Switchback | 3.3 | 224 | 2.0 | 282 | 181 | 99 | 490 |
| Broadleaf | 5.4 | 239 | 2.8 | 500 | 164 | 58 | 460 |
| **Wolfsbane** | 3.8 | **206** (last) | 2.4 | **167** (first) | 177 | 90 | 485 |

It also has the ninth armour of ten (0.78), the ninth load (38 missiles, specials a quarter down) and a slightly better gun.

## The critic's list (round 12): what gives each one away as a model, beside photographs

Looked at beside `/home/claude/run/shots/refs-sheet.jpg` from the nose, the tail, the side, 20 m behind and below. What lies in
the big forms was mended in round 12; the rest is for the part named. Worst first.

Mended:
1. **From behind, a black wall between the two pipes with a thin dart in front of it** (`st44 vg31 fs17 aj8 bw52 vt70`): the body now
   closes there to a flat edge, hollowed round the pipes (`src/aircraft/boattail.js`). This is the side the player looks at.
2. **Intakes like scoops screwed to a finished body.** In a photograph the trunk IS the body behind the mouth. FS-17: one chin
   mouth, now a seventh bigger, and the belly goes on from its lower lip.
3. VT-70: the same for its two cheeks, whose trunks now run back to the pipes.
4. VG-31: a shovel under a belly that sagged like a boat's; the mouth is deeper and the belly runs level from it.
5. ST-44: two ears that stopped after 3 m; they now run 6 m along a squarer shoulder.
6. TB-12 and 7. DL-9: the same on the pod's shoulders, and on the back.
8. AJ-8: a slab on the back that ended in a paper dart; it now sinks into a ridge that runs back between the tails.
9. **Noses like needles**: straight cones on the middle line. Rounder, and drooped 8 to 14 cm at the tip, on `dl9 st44 vg31 fs17 tb12 vt70`.
10. BW-52: two small stubs on a lumpy back that ended in a shoulder. Bigger mouths, long trunks, one even slope to the pipes.
11. VG-31: blisters over the wing pivots like two eggs: two fifths lower and an eighth narrower.
12. TB-12: boom noses like bombs, drawn out to a point; CJ-3: a sausage, given a waist behind the wing.

Mended in round 13:
13. **One hood for all.** Five windscreens are now flat panes (below); the VT-70's is one piece with a bow as thin as a line.
14. **Sharp tip corners, all alike.** Seven aircraft have their own: rounded (`cj3 aj8`), a curved rake (`vg31 dl9`, the fins above all),
   cut straight (`st44 fs17`), a small curve on the `bw52`. The `vt70` keeps straight aligned edges: it hides from radar (`sf26`: 28 below).
   The `tb12` has rails on its wingtips and its tails meet: nothing to shape.
15. **BW-52: round pipes pressed oval.** Two square slots, a short lip of skin above and a pointed deck below.
16. **The same petals on every pipe.** The `cj3` and `aj8` have a plain cone of rolled steel in laps (600 triangles fewer an engine with inner petals).
17. **The same five louvres on every back**, the first thing that said "one kit made all these". Now: long slats, a grille, a chevron, or none.
18. A dark crack between the body and the boat tail on five aircraft. 19. The CJ-3 had no wing fences: two a side. 20. A bullet on the VG-31's
   fin; no nose boom on the BW-52, which hides.

21. **Jet pipes too fat for their bodies.** On `fs17 st44 vg31` the pipe's head stood out through the skin in a ragged line; the bodies are now higher and
   deeper at the very end, so the skin closes over the pipe with a dark ring round it. 22. **White pieces inside the pipes** (`fs17 aj8 cj3 tb12`): the roots of
   fins, wings and tail pods went on into them. `boattailtest` now looks for both faults.
23. The DL-9's and the FS-17's noses have a sharp edge that runs into the wing; the ST-44 has slab sides, a flat belly and square mouths raked like a wedge.
24. Pipes: the ST-44's long and narrow, the FS-17's short. 25. The needle booms of `fs17 dl9` are gone (left: `sf26 vg31 vt70`).
26. AJ-8: two thick armour plates a side round the pilot; two cooling scoops on its back, one on each boom of the TB-12.
27. Friends (thinned): louvres and air-brake wells melted into dark wedges on their backs; now one neat dark patch, and no well.

Mended in round 14:
28. SF-26: the front corner of each fin and the rear corner of each tailplane are cut off, in line with the wing's edges; the pipes' heads lie under the skin
    (`boattailtest` excuses nobody now). Its bare belly has four engine doors, a strake each side of them and an eye of dark panes under the nose; the
    two tail booms have fewer sides, so it is 96 triangles lighter than before. 29. The FS-17 has engine doors too.
30. TB-12: the bubble is 4.5 cm lower and 34 cm shorter (the pilot sits 2.5 cm lower; the bow stands 6 cm nearer, or it would cross the
    head-up glass). 31. CJ-3: the eyelids stood off the pipe with daylight between; their front edge now runs forward over it, and a ring and two hinges close the rest.
32. The one blade aerial on every back: now a low shark's fin (`dl9 vg31`), a flat puck (`fs17 st44`), a tall mast (`tb12`); `aerial(...)` in `vents.js`.

Still there, worst first (looked at again beside the reference sheet, from ahead, behind, above, below and at 60 m):
1. (Done in round 15: the VG-31 has two rows of plates, the FS-17 twenty narrow ones, the DL-9 nine broad ribbed ones; only the SF-26 keeps the kit's.) White ceramic
   inside one of them, a matter of paint, would help still. Petals with saw-tooth ends were tried on the FS-17: ragged from behind, taken out.
2. The FS-17's and the SF-26's fin tops are painted as if they were straight; the outlines the painter gets (`TAIL`, `STAB`) still have the old corners.
3. (Done in round 15 for the AJ-8 and the ST-44, and whoever's struts come up past the coaming more than 12 degrees off the nose; the CJ-3's and
   the VG-31's stand nearer, and the BW-52's post on the middle line: they stay left out of the pilot's view.)

For DETAIL (small parts): the splitter plates want a row of bleed holes.
For LOOK (skin): the inside of the pipe petals and the boat tails want heat staining that fades forward; radomes one shade off the
body with a hard joint; the leading edges bare or a shade darker, as in the reference photographs; the slot's lower deck burnt brown.
For LIGHT: pipes are near black even at noon and lose all their shape; seen from below at noon the belly is nearly black, where the
sea would throw light up at it.

## The second ten (round 15)

`lb09` Sundew (tiny), `nf12` Lantern (two nacelles on the wing), `cd33` Larkspur (canard delta), `gw34` Riptide (inverted gull), `bx27`
Halyard (an S-curved delta with foreplanes), `pa60` Nettle (two rings of blades), `sj50` Slipjib (a cranked arrow, new in round 16: its body and the mouths that are the body are `sj50-body.js`), `sv21` Foxglove
(breathes through its back), `qm88` Palisade (four engines), `hd90` Stormglass (hypersonic dart). Each is won by a medal (`prize`).

**Three files an aircraft, and no shared line touched**: `src/airframe-<id>.js` (numbers, medal), `src/aircraft/<id>.js` (the shape) and
`src/aircraft/fit-<id>.js`: one row each of the shared tables, or null: `gear` (SETS in gear.js; `node tools/geartest.node.mjs <id>` prints
the `fold` to keep), `cockpit` (SPECS in cockpits.js), `hook` (HOOKS), `tank` (TANKS), `plan` (PLAN in tools/hurtspots.mjs), `hurt`
(HURT_SPOTS; `node tools/hurtspots.mjs <id>` prints it). `src/aircraft/fits.js` lists the ten, and each table's file takes its rows with
`addFits(TABLE, 'gear')`. The checks go through `IDS` in `tools/ids.mjs`: `node tools/geartest.node.mjs cd33` or `ID=cd33,bx27 node tools/...`
for some, nothing for all that are built.

What the shared code learnt for them (a shape gives these; everything has a default, so older shapes say nothing):

| Where | What | For |
| --- | --- | --- |
| a drive `turn: 1` / `turn: -1` | a ring of blades: radians, round and round, idling on the ground and fast in flight (`RING` in jet-mount.js); no `max` | pa60 |
| materials `blade`, `blur` | `src/aircraft/rings.js`: the blades fade as they go faster (from the side a soft shadow of them stays) and a see-through ring comes instead, uv v 0 to 0.5 for eight blades, 0.5 to 1 for six; `bladeRing(...)` makes both | pa60 |
| `anchors.flameless`, `anchors.slots` | no fire behind it; the hot air shakes beside `slots` ([x, y, z, which way]) | pa60 |
| `anchors.flameWide`, `flameFlat` | a number, or one a flame: how wide (1 is 0.66 m in radius), how tall against that | qm88, hd90, sv21 |
| `sweepAt: [from, to]` beside `anchors` | metres a second at which `sweep` is 0 and 1; without it the swing wing's rule (45 to 80 per cent of its top speed) | hd90 |
| `anchors.mist: [{ wing, y, rise, on }]` | the wings a hard pull's mist lies on, one a pair: outline from above, height at the root, climb a metre outward, the mover it rides | bx27, gw34, sj50 |
| `anchors.stores: ['short', ...]` | what hangs on each rail | lb09 |
| `paint.k` | painted k times its size on the sheet, all else in metres (`src/aircraft/sheet.js`) | lb09 |
| `paint.reach` | how far out it goes where that is more than the sheet's 7.2 m (the shape squeezes its own uv) | qm88 |
| a gear row's `wheels: 4, base: 0.95` | two pairs on a beam; each pair turns on its own axle (`mainTyreR`, `mainTyreAftR`) | qm88 |
| a drive on `gear` with `stays: true` | a belly fin that folds for landing: drawn with the wheels up too, and the legs are measured with it folded | qm88 |
| `fold: 1.5` (a drive) | outer wings that fold on the ground, with their ailerons and lamps on them | lb09, gw34 |
| `anchors.podded` | the z where the pods end that its pipes come out of (engines on a wing) | nf12 |
| `gap`, `wick` in `flyingSurface` and its kin | a finer hinge line and shorter wicks (0.12 exactly) for a small aircraft | lb09 |
| `every`, `pipes`, `nz` in a bay, `every` in a gear row | fewer frames and pipes in the wells, for one short of triangles | qm88 |
| `paint.strokes(g, isTop, R)` | an aircraft's own marks on its colour sheet, drawn in metres seen from above, over its zones (round 16: the burnt flecks) | hd90 |
| `paint.tally: { from, to, at(z) }` | a place of its own for the kill marks, where the glass is too short for them: from and to in z, and the skin's point [x, y] they start at | hd90 |

| `paint.bends: [[x, y], ...]` | where a gull's or crescent's wing bends, root to tip, four at most: a wing man's own shade follows it (`src/foe-shade.js`) | sk62, th92, lf66 |
| a row in `DRESS` (`src/paint-marks.js`, by the serial's first two letters) | how its numbers are cut, how large, which wing wears what, the number on the nose's flank (`nose`, `flank`); `at`, `onFin` move a mark off a lamp or a seam that glows; `ink`: wings of another color than the body | the 44 |
| `skirt` in `fanShaft` (`src/aircraft/fan-wing.js`) | a broad bright band that slopes up to a fan's ring | lf66 |

A coat's layer without its color stops the painter in the middle: no seams, no numbers, and nothing says so on the page (the Windlass flew like that for an hour). `SOON=1 node tools/marksit.node.mjs` looks for it, and measures
that every number and badge stands whole on its wing or fin, clear of lamps and of each other.

Before the merge of such a round: `bash tools/mixtrees.sh` copies every aircraft's own files from their trees over the shared code in a scratch
folder, `shots/mix`; run the checks there with `ID=...`. `node tools/jetflytest.node.mjs [id]` flies an aircraft on the player's real jet (parked, cruise, burner, a
hard pull) without a browser; `node tools/ringstest.node.mjs` proves the table above on made-up shapes.

Also for every aircraft since round 15: the end wall of the body round its pipes is scorched metal (it was black, and read as a hole from the chase
camera), the throat of a pipe has one clean edge, the pipes in a wheel well follow a roof that dips, a shut bay door lies flush.

**A body whose own skin is the intake** (round 16, `src/aircraft/sj50-body.js`): sections as smooth unions of a deck, a spine, a barrel over each engine and the wing's
own upper skin (`smax`, so the body flows up into the wing and needs no fillet), and two undersides: `FORE` (a keel) runs on inside, `TRUNK` begins on a raked line. That
line is the lip: row by row the rake dies away and the trunk is the body. Two sheets that meet lie a finger's width one inside the other. Look at such a mouth from below
and ahead with `softview`: a corner of a sheet that peeps out shows at once.

Two pairs of wings: the front one is `paint.WING`, the rear one `paint.STAB` with its `stabHinge` (the painter treats it as a second wing). A wing
that is one mover is outlined as it lies at `sweep: 0`, and carries its tips, lamps and mist with it (`{ on: 'wing', at }`).

## Nothing dark is thinner than a dot (round 16)

The game draws ONE sample a dot (no multisampling; FXAA afterwards). A slit, a slat or a step narrower than a dot of the picture (3 to 5 cm from the
chase camera) is there in one dot and gone in the next: a row of black and white dashes that crawls. Until round 16 every hinge line was one.
**So thin dark lines are paint, never triangles**: paint is filtered as it shrinks.

- A piece says where its lines lie on the sheet in `userData.gaps = [{ uv: [[u, v], ...], w: metres, kind }]`; `K.merge` keeps them, `index.js` gathers them all into
  `paint.gaps` (with `paint.k` applied) and the painter strokes each as one soft dark line with a hollow. `kind`: `hinge` `end` (round a control surface), `slat`
  (louvres), `edge` (round a shut panel), `joint`.
- `K.inked(lines)` is a piece with lines and no triangles: `dark.push(K.inked([...]))`. `K.rimLine(rows, uv)` the line round a panel, `K.sawn(...)` one with saw teeth
  before and behind (every weapon bay has it). Two lines nearer than 8 cm run into one black square.
- `flyingSurface`: the moving piece has a round nose about its own hinge line, flush with the skin, in the paint of the line itself, so no slit opens however
  it turns; its ends reach 2 mm into the wing; the pieces of a wing are cut across at the same places (`cols`). `dark` comes back empty. `halfFoil` the same.
- Whatever lies ON the skin (an air brake, `F.door`, a slat, a wheel door) goes 2 to 6 mm INTO it at its edges and stands a centimetre proud in the middle.
  `lift` given to `F.door` or `F.plate`: an aircraft short of triangles; the panel stands 7 mm proud instead and saves some 60 of them.
- **A step is lit as the sheet beside it** (round 17). The other half of the dashes was not dark paint but light: the turned-down edge of a petal, the centimetre round a
  canopy's sill, the rear edge of a thin flap each had a light of its own, a line thinner than a dot. Give such an edge the normals of the sheet it belongs to: `K.rounded(petal, rows, x, y)`,
  `K.litAs(step, sheet)`, `soft` in hd90.js. Close up the step still shows by its outline and its paint.
- **A pipe begins at the skin's own edge**: `K.nozzle({ ..., tail, skin: K.edgeOf(BODY, TAIL_Z, x, y) })` raises its collar to wherever the skin ends, up to 27 centimetres (round 20: at 17 a black crescent of the end wall stood over the pipes of st44, vg31, sf26, fs17), angle by angle. Without
  `skin` the collar stands four centimetres proud. Never a slot there: it was the black dashed ring round every pipe. The ring's rear edge is folded down under the petals' feet: no sky between them.
- **A fin's foot goes deep** (round 17): a back that falls away behind left the rear half of the SF-26's fins a hand above the skin, with the fillet ending half way. Begin the fin's `spans` and the
  fillet's `from` at a depth that is inside the body along the whole chord (-0.62 there), and keep the paint's height from going below -0.3 (under the fin's strip lies the body's).
- **Teeth of light on a smooth body** are a crease that wanders from one line of points to the next: let a line of points run in it (`crease` in `sheet`, sj50-body.js).
- **`saw` on a weapon bay** (sv21): metres deep; the doors' own ends and the opening become one tooth to a door (`toothed` in gear.js; the corners it leaves are the piece `bayTeeth`, drawn with the bay).
- `node tools/dashes.mjs [ids|all] [view] [w] [h] [input] [out.png]` counts the dashes in clay and names the parts, two seconds an aircraft; `node tools/crawl.mjs
  x.png ids` does it with the real paint and counts what flips in a twentieth of a second (minutes: it paints). `SRC=<another tree>/src` before the first.

**Wings that fold on the deck**: `flight.fold` is 1 at the start of the catapult's film and comes down before the shuttle takes up (`SPREAD` in `src/deck.js`; `size.folds`
says who folds), and goes up when he has stopped on the wire. What rides a folding wing turns with it: missiles too (`turnNow`).
**Work for a step of its own**: `LATER` in the kit; a body's light is worked out that way.

## Near enough to touch (round 18): paint without a picture

Three places seen from three metres (the take-off film, `Look closer`) were bare: wells, intakes, missiles. A shape for every pipe and rivet cannot be paid for, so a
corner's `uv`, which their materials do not need, says WHERE it is, and the shader paints from that. No triangle, no picture, no draw call.

- **Wells, bays, doors** (`well-look.js`, inside `gear-look.js`): `tagWall(geo, skinY, lie, primer)` marks a wall or a roof in metres; ribs, holes with a lip, boxes, looms, a pipe, rivets.
  A wheel door has no inner face any more: `K.gearDoor({ lined: true })` gives it apart as `lining`, which rides the door's hinge rod (it wears the undercarriage's paint), turned back by the
  door's wait, so that the two are one from the moment it opens. `GREEN` in gear.js: who has green primer instead of white. A bay's walls and frames are ONE piece, `bayWell`.
- **Intakes** (`duct-look.js`, inside `withSlits` in jet.js): a dark piece whose `uv.x` is 2 to 3 is a duct: `ductUV(zs)` for rows that end in a tiny ring (the last two are round, `K.intake`
  does it: the engine's face), `wallUV(from, to)` for a wall alone. The coat ends inside the lip, white enamel dies away into the dark. `over: [z, y]`: the floor rises over a nose wheel's well
  (cj3; `darkWells` stood in its duct, and nobody saw it while both were black).
- **Missiles** (`store-look.js`): sections, screws, small print, fins, a scorched tail, from the metres in `uv`.
  A drop tank is its third kind (`uv.x` 30 and up): clean grey, joints, a filler's cap, fine streaks. Whatever else borrows that material must say what it is in its `uv`:
  as kind 0 (a shoe) it gets noise a hand wide, which on the tank was camouflage of smoke.
- **Rails and pylons** (round 19, `K.launcher`, `K.pylon`): a rail is ten strips, one a face (flat back, bevels, groove, foot), so its edges stay edges, with two saddles and a dark slot: 170
  triangles, half of the old rounded bar. A pylon swells into the wing over a hand's breadth; `sunk` says how deep under its `y` the skin lies, `n` its points across. qm88 has its own in `hanger`.
- **Canopies** (round 19): the last hoop must stand well over the fairing's lip (8 mm up): 2 mm above it the pale lip came through in steps. The seal is 3 cm wide: at 1.6 cm it was a row of
  dashes. A bar laid over the bow keeps to the bow's own arch (`hood.smooth`, not `hood.point`, ahead of `bowZ`): nf12's was cut by the dark casting under it.
- **Plates before a mouth** (round 19, `K.splitter`, qm88's `ramp`, cd33's and gw34's own): round front corners, an edge lit as the plate itself (`K.litAs`): with the sky's light on it it was a
  white hair across the belly. Nothing dark may reach past the plate's corners. A gun's trough (`K.muzzle`) stands 12 mm off the skin along its normal, or it comes and goes in rags.
- **A look without a browser**: `node tools/skinview.mjs x.png '[["sf26",{"gear":1,"tank":1,"stores":1},"5.6,-0.9,-2.6;3.5,-0.55,0.3;46"]]'` hangs tank and missiles too, four seconds a picture.

**Black dots round the pipes** came from three things, all gone: the boat tail fell away from the skin before the skin had ended, so the body's end wall looked out over it
(its second row now stands just behind that end, level); the collar stopped ten centimetres out where the skin lay further; every other petal ended three centimetres short, with
slits between. `node tools/dashes.mjs sf26 '-3.2,1.95,11.99;0,0.3,6.5;40' 1280 600 '{}' x.png` is the view that shows such things: 13 m, not the chase camera's 24.
`MOVE=0.4 node tools/dashes.mjs all` counts only what flips from one frame to the next (2,696 for all twenty before the round, 2,600 after; about half of all dashes; most are outlines).
Round 19: all dashes 5,532 to 5,341, qm88 581 to 465 (its back wall flush with the trunk's end, its spill doors two fingers open).
A shut bay door reaches 8 mm in under the skin. A wing man's wing pieces reach 2 cm into one another (`over` in `flyingSurface`): the thinning opened white slits of sky.

## See it as the game draws it, without a browser (round 20: `tools/jetlab.mjs`)

`node tools/jetlab.mjs shots/x.jpg '[{"id":"gw34","from":[0,3.6,12],"at":[0,0.6,5.5],"fov":24,"who":1}]' 500 325 2`: the game's own Jet, its real paint, light, shadows and nooks,
one sample a dot, then the last pass. It shows what clay cannot: the pipes drawn in at cruise, the glass, the seal. `who`: a ray through every lonely dark dot says which
mesh it hits (`DEEP=25` prints single dots with everything behind them); `set`: any JavaScript before the picture (hide a mesh, colour one). Twenty seconds of processor for two pictures, and
twenty more the first time an aircraft is painted (`PAINT=1` after a change to an outline). `WHERE=12 node tools/dashes.mjs <id>` names the places in clay, half a second an aircraft.

What it found, all of it older than ten rounds:
- **The black dashed ring round the pipes was not in the shape at all.** At cruise the shader draws the petals in (`withPetals`), from 1.1 m ahead of the pipe's end for every aircraft: right for the
  first jet, but on eight aircraft with shorter pipes the collar shrank too, one to seven centimetres, and the body's sooty end wall stood open round it. It begins behind the collar now (`pinchFrom` in jet.js finds the end wall by its
  patch of paint, so keep `() => [0.665, 0.975]` for that wall).
- **Lids and paddles** (cj3, vt70, sv21) are built round their hinges, and the pipes' shader took them for something deep inside: pure black. They have `aHome` now, as the skin has.
- **The canopy's frame** wears the coat outside, a shade darker, and is black inside; both sides are drawn, for one looks through the glass at the inside of its far half. Its seal (under 4.5 cm wide,
  `markSeal`) goes over into the paint as a dot grows wider than it. At its very rim the glass mirrors haze, not dark water.
- **What lies on the skin a centimetre proud** (straps, laps, beads: `lie` in hd90.js) takes the skin's light. **A gap beside a moving piece** (hd90's elevons, the foot of gw34's tails) is closed, two
  millimetres in, and drawn in ink. A fillet's outer rim lies 4 mm in the wing, not 2 mm over it. gw34's fold is two centimetres wide when spread, not seven, and wears the coat.
- `K.fuselage({ coated: true })`: the end wall in the skin's own paint, where a flat pipe leaves much of it to be seen (vt70, bw52; flat slots are not drawn in either). Not for round pipes: `pinchFrom` needs the patch.
- **The wells are cut on a grid that begins at the fixed skin's widest point** (`skinGrid`): move a fixed wing end by centimetres and a wheel's folding, or a triangle at the edge of a well, can change.
  `geartest <id>` prints the folding to write down.

## Mouths one can see into (round 22: `src/aircraft/boxmouth.js`)

Drawn in clay from the front quarter at the hangar's distance, eight of the twenty had no way in for the air: the mouth lay half inside the body, the body's own skin filled it, and the kit's `splitter`, which follows the
body's round section, came through roof and cheek in black rags. It was the first thing that said "toy", on the first jet of all (sf26) too.
- **On the side** (sf26, st44, fs17, vg31, vt70, tb12): `K.intake` with a box that stands OFF the body (its middle about a hand outside the body's widest line, `inner: 180` for the join), and `boxRamp({ body, sign, box, lip, uv })` for
  its inner wall: a flat upright plate `gap` off the body's widest line, a little ahead of the lip, running on into the dark as the duct's white wall. `box` holds what `intake` was given (`centre half square lean rakeFrom rake`).
  Rakes differ, on purpose: st44 a wedge, roof first; fs17 roof first and slanted out; sf26 leaning cheeks; vg31 a slanted caret (upright boxes on a swing wing with one fin recall real aircraft); vt70 behind its foreplanes, clear of them
  however they turn; tb12 on the wing's root, with a floor of its own over it. The trunk's last ring shrinks to 0.03 of its size INSIDE the body, or its square end stands out of the skin.
- **On the back or a shoulder** (bw52, dl9, aj8, pa60, lb09): no plate; `backFloor({ body, sign, box, lip, roof, ... })` is the back itself going down into the dark. bw52 also has a hollow in its back that leads into each mouth (in its `makeBody`).
- After moving a trunk: `geartest <id>` (it prints the new `fold`), `node tools/hangaroutlines.mjs write`, `node tools/parkedjets.mjs`. **`tools/hurtspots.mjs` writes the whole table only when asked for all**, and its places did not move.
- A look from close by, seconds an aircraft: `node tools/softview.mjs x.png "-4,0.4,-7.5;-1.6,-0.3,-3;22" sf26`.

Round 21, on the pipes: `K.nozzle`'s collar comes down from the skin's edge to the petals as a cone over all the room before the hinges (`down`; it was a cliff in seven centimetres, and in its own shade a dark hood with corners over
every pipe that sits low), and in `withPetals` the part of the pipes' picture ahead of the petals is baked dull, not a mirror of the dark sky overhead. lb09 has a collar of its own in place of a groove thirty centimetres deep
(a black tyre round the pipe); its pipe stands out so little that `pinchFrom` gives it numbers of its own.

## Looking into the cockpit from outside (round 21: `src/aircraft/tub-look.js`)

Under the glass the body's skin runs on, painted black (`openWell`, alpha 0.3 on the colour sheet): a pilot's head and shoulders stood on a black table. The skin's shader now takes every dot with that alpha for a window and
follows the line of sight down into a tub that has no triangles: consoles with switches, walls, panel and screens, seat, and the pilot's chest, arms and thighs (boxes: `tubBox`; round things: `tubEgg`) under the real
shoulders of `crew()`. All places are metres from the middle of the helmet, so they fit every aircraft; `fitTub` finds the opening's width, a second seat behind (st44, nf12) or beside (qm88). The light is what really falls on the
opening, shadows of frame and helmet too: the dot is lit as half white and that light is dealt out by the slope of what was found, how deep it lies and whether the sun gets in over the sill. From the seat nothing changed: there the
opening is cut out. Since round 22 his right arm goes with the stick (a grip in the glove) and his left with the throttle (`uTubHand`, eased in jet.js; a second seat's hands lie still); the head was looking about already (`turnHead`). It adds no triangle, picture, call or program; only the opening's own dots do the sums. `tools/tubtest.node.mjs` checks the places, `jetlab` shows it: `{"id":"st44","from":[3.4,2.5,-6.6],"at":[0,0.6,-6.0],"fov":30}`.

## The empty seat, and edges thinner than a dot (round 25)

- **The seat** (`src/aircraft/seat-show.js`, called by `K.crew({ head, hood, age })`; `age`: `early` cj3 nf12, `old` st44 vg31 aj8 gw34 pa60, else modern): nobody sits in it in the hangar, so it is looked at. Head box, pad, ears,
  parachute tubes, stitched back, straps, rails, 164 to 356 triangles. Its `uv.x` is 2 and up (`SEAT`): what a corner is made of, read by the pilot's own program (`src/pilot-suit.js`), of which the seat has a second
  material. Nothing at 0.985 (the windscreens' struts) changed: that is "simply dark". A wingman (`GRADE.plain`) has three boxes.
- **`underSkin`** leaves out of the pilot and the seat what lies under the skin's opening: 100 to 180 triangles an aircraft, which paid for the seat. So neither is closed any more; `tools/facing.mjs` asks instead that what is
  seen shows its front.
- **A rounded edge thinner than a dot** (a fin's or a wing's front edge, the bend of a lip): round 25 lit it as what faces the camera. That was wrong, and is gone: see "The dotted black edges" below.
- **A wheel door's own edge** (22 mm) wears the coat, not red: red it was a row of dots. The red band is in the lining's shader and fades as it gets thin.
- **Wheels**: the rim is a true circle worked out in `gear-look.js` (the shape has twelve sides). Two sizes of grain in the dirt: with one, legs and hubs had the spots of a cow.
- **The dark pieces take 0.65 of the shade in corners** (`some(dark, 0.65)`): a duct darkens inward by its own paint, and with both it was black from the lip on.
- From the seat the wheels, their wells and the catapult's bar are not drawn (`this.belly` in jet.js, by layer): on ten aircraft they stood in the footwell.

## The dotted black edges, and what lies under an open brake (round 27)

- **The dotted black edges** of every aircraft in the air were made by our own shader, not by the smoothing: a rim whose normal turns within one dot was turned toward the eye (round 25). From behind, neither sun nor sheen falls on that,
  so each step of an edge had one black dot. A rim keeps its own normal now, which is nearly that of the sheet beside it. `skinThin` (1 where the skin turns away within a dot) takes the glint and a part of the sun off it, most
  against a low sun (`uAgainst`): there it was a string of bright beads.
- **The black corner of the sheet** (`DARK_UV`) on the skin takes the coat's tone (`uBase`) in a rim thinner than a dot, and six tenths of it where a dot is wider than 35 mm: hinge lines were black dashes. The canopy frame's inside likewise.
- **One point darker than all eight round it** takes its four sides' mean (`smoothEdges`, FINAL_FRAG): wires, gaps, pins. A line has a neighbour as dark as itself and stays.
- `tools/edgereal.mjs` with `tools/edgereal-dots.txt` counts such points in the real picture and names the piece each belongs to: 117 dark ones on the BX-27 before, about 53 after, most of them the pipes' painted joints.
- **An open air brake or spoiler** left one flat black patch. Its well (`wellUV(rows)` in duct-look.js, `uv.x` 6 to 6.98) is a flat sheet still, on which a box 14 cm deep is worked out along the eye's line: walls, frames, the jack, the sun
  over its edge. `K.airbrake` and `F.door` give it by themselves. A plate's inner face wears the coat; so do the AJ-8's split ailerons (the paint of the wing's underside; round 28).
- **The canopy's hoops** (round 28) were black dashes on the side away from the sun: not the seal, not the nook, not back faces (each tried on the real page), but `frame`'s `envMapIntensity` 0.6: in the shade that was all its light.
  From where a dot is some 3 cm wide (`frameFar` in `withSeal`) it takes as much of the sky as the coat, and nearly all of the coat's tone. Close by nothing changed.
- **The gap between two petals** (`ew` in pipe-look.js) is a softer, wider line where it is narrower than a dot. Some dots are left on vg31, bx27 and cd33; whose they are is not known yet. So are faint ones on the hoops of cj3, lb09 and bw52, and a dotted line on the st44's left wing seen from behind in the hall.

## From behind: bare metal, and what may not be seen there (round 26: `src/aircraft/pipe-look.js`)

The picture he has nine tenths of the time (chase camera: 29 m back, 5.4 up, times `sizeScale`; a phone's dot there is some 3 cm). Asked "what of this is a model", worst first, and mended:
- **Every pipe was the same pinkish clay.** Collar, petals and their inner faces are now told apart in the pipes' shader (`PIPE_METAL`, on the picture they had): titanium plates, no two of one shade, straw, violet and
  blue toward the heat; darker steel petals with a black gap between; pale baked inner faces. `METAL` has a row an aircraft: how much heat has coloured it, how sooty it is.
- **A petal is half the pipes' picture wide**, however many there are (`uv.x` = petal * 0.5), and its painted edges lie on the part one sees: `K.nozzle` and `petalled` had them on the turned-down rims, or anywhere.
- **Codes of a dark piece** (`uv.x`, read in duct-look.js): 2 to 3 a duct, **4 the aircraft's own coat** (`K.COAT_UV(k)`: aerials, masts, probes; black they were commas of ink on a pale back), **5 soot** (`K.SOOT_UV`: whatever
  stands inside a pipe: flame holders shone white in there like spokes). The burnt rings' normals lean inward, by which the shader knows them for an inside.
- **Nothing reaches into a round pipe**: `clearPipe` in index.js moves the roots of fins and strakes, and a folded hook, out behind its wall (they were white pins in the dark, on eight aircraft).
- **The boat tail's flanks** are seen edge on, a dot wide: lit as the deck's rounded edge. As a wall in the shade they were a black dashed line beside every pipe. The petals' brackets take the ring's light.
- vt70: its boxes begin at the skin's edge (`fromSkin`): the body's end wall was a black corner over each.
- One wide screen in the cockpit has ONE height (`oneScreen`): vt70's and sv21's middle one hung out through the frame.

## Windscreens of flat panes (round 13: `src/aircraft/panes.js`)

The owner once said a canopy "looks warped". So nothing here is bent two ways: the front pane is dead flat, and each quarter pane is part of
a cone whose point is the front pane's lower corner and whose far edge is the bow's arch: it has a straight line through every
point, and a reflection on it is a straight band. Behind the bow the kit's `hood()` goes on untouched.

`const CAN = flatScreen(K.hood({ ... }), { bowZ, zF, low, high })` is a hood again (`at over point normal well`): `bowZ` where the bow stands, `zF`
where the front pane's lower corners stand, `low` and `high` its half-width there and at the bow. `split: true` makes two panes that meet
on a post. `pane({ hood: CAN, ... })` gives the pieces as `K.canopy()` does; merge its `struts` into `seat` (dark, not drawn from the seat).
Who has what: AJ-8 a broad pane and one clear bubble; CJ-3 a narrow one and a hood in three parts; ST-44 stout bars, and a painted band
between its two seats (`bridge`); BW-52 split; VG-31 a narrow one with one hoop. Keep `hoop` at 0.044 or less: the cockpit takes rings more than 9 cm
apart for two hoops. `node tools/softview.mjs x.png glass <ids> '{"stripes":1}'` shows the glass as a mirror under long lamps:
a warp shows at once. `canopytest` checks flatness, straightness and all the rest.

## To add another aircraft

Its numbers `src/airframe-<id>.js` and one line in `src/airframes.js`; its shape `src/aircraft/<id>.js` and its id twice in
`src/aircraft/index.js` (`OWN`, `BORROWED`); a row in `src/aircraft/gear.js` (`tools/geartest.node.mjs` prints the `fold` to
write there) and one in `src/aircraft/cockpits.js`. Then `tools/aircrafttest.node.mjs --strict`, and its id in the lists at
the top of `canopytest`, `surfacestest`, `pilottest`, `friendshapetest` (where it has not been added yet), `lookcockpittest`, `cockpitstest` and `seattest`.
Everything else (hangar, record, friends' far shapes, sounds, weapons' rails) reads the table and the model.

## Axes and sizes

Nose along -Z, right wing along +X, up +Y, metres, the aircraft's middle near the origin. Everything painted from
the paint sheet must lie inside x -7.2 to 7.2 and z -10.5 to 10.5 (so: span at most 14.4 m, length at most 21 m),
and a fin inside z 3.4 to 9.2 and at most 3.1 m tall (`uvTop`, `uvBottom`, `uvTail` in the kit are the sheet's layout). A
pitot or aerial drawn dark may poke out. At most **32,000 triangles** for the player's own aircraft with its undercarriage
and bays (now 26,300 to 31,994; the BX-27 and the SF-26, with 6 and 10 left, are full). `build({ far: true })` gives a cheap one of about 600
with the same names, and a friend is thinned to **2,500** from the plain shape (`K.GRADE.plain`: `src/friend-shape.js`).
Leave out small parts nobody sees from there while `far` or `K.GRADE.plain` is set, and `bays` always then.

A shape may be built a part at a time while the game runs: write `export function* steps(opts)` with a `yield` after each
few milliseconds of work and `export const build = K.whole(steps)`; `buildAhead(id)` in `src/aircraft/index.js` runs one step a call.

## What `build()` returns

The kit's own format (see "Building a new aircraft with the kit" in `docs/MODELS-PLAYER.md`), plus `drives`, the
full `anchors` and `paint`:

```js
export function build({ far = false } = {}) {
  return {
    skin, dark, canopy, nozzles, bores,        // BufferGeometry each: painted skin; unlit dark bits; the glass;
                                               // the jet pipes' outsides; their insides
    discs: [geo, ...],                         // the glowing back wall of each pipe, one an engine
    frame, pilot, seat, lights,                // canopy frame, the pilot (helmet and shoulders), seat, light strips
    aileronR, aileronL, ...,                   // every moving piece: a geometry built round its own hinge
    hinges: { aileronR: { origin: Vector3, axis: Vector3 }, ... },     // where each moving piece sits and turns
    drives: { aileronR: { roll: -0.3, max: 0.45 }, ... },              // what turns it, and how far (radians)
    anchors: { eye, head, flames, flameWide, wingtipR, wingtipL, lights, gun, rails },
    paint: { fus, NOSE_Z, TAIL_Z, WING, wingFull, STAB, stabHinge, TAIL, tailFull, soot, mark, finMark, well, more },
  };
}
```

Any other named geometry is drawn like `skin` (or as `materials: { name: 'dark' }` says). Every geometry needs
positions, normals and `uv`; surfaces closed and facing outward (the kit checks as it builds).

### Moving parts

A piece listed in `hinges` is a mover: it is mounted at `origin` and turned about `axis` (right-hand rule) by
`angle = clamp(sum of drives[name][input] x input, -max, max)`. The inputs:

| input | range | means |
| --- | --- | --- |
| `pitch` | -1 to 1 | stick pulled back is +1 (nose up) |
| `roll` | -1 to 1 | stick to the right is +1 |
| `yaw` | -1 to 1 | nose to the right is +1 |
| `sweep` | 0 to 1 | 0 slow (wings spread), 1 fast (wings swept back) |
| `brake` | 0 to 1 | air brake out (a drive's `down: 22 * DEG`: the most it opens with the wheels down, for a plate under the belly; `tools/geartest.node.mjs` asks 20 cm of air under it) |
| `flap` | 0 to 1 | slow flight: flaps and slats out |
| `thrust` | 0 to 1 | afterburner (nozzle petals, if they are movers) |
| `gear` | 0 to 1 | undercarriage: 0 up with its doors shut, 1 down (round 6) |
| `bay` | 0 to 1 | weapon bay doors: 0 shut, 1 open (round 11; `Inputs.openBay()` opens them for a shot and they shut by themselves) |
| `turn` | radians, growing | a pusher's rings of blades, `1` or `-1` alone and no `max` (round 15) |
| `fold` | 0 to 1 | the outer wings of a parked aircraft folded up; never without the wheels down (round 15; `flight.fold`, and the showroom) |

You choose each drive's sign so the surface goes the right way, and you prove it by eye (below). To pitch up a
tailplane's trailing edge goes UP, a foreplane's leading edge goes UP; to roll right the right aileron's trailing
edge goes UP and the left one's DOWN; to yaw right a rudder's trailing edge goes to the RIGHT. Real surfaces move
15 to 30 degrees, a swing wing 40 or more. Name the two sides `...R` and `...L`. Expected on every aircraft:
something for pitch, something for roll, a rudder (or split tips on a flying wing) for yaw, an air brake; on the
swing-wing its two wings on `sweep`. As it stands: the first jet has `stabR/L`, `flaperonR/L`, `rudderR/L`.

Three things a drive or an anchor may also say (added after round 4, at the shape bots' asking):
- **One way only.** A drive may be a pair in place of a number: `{ yaw: [0, 0.7] }` turns 0.7 rad at full yaw to
  the right and not at all to the left (a split rudder, a spoiler that only rises): `[for the input below 0, for
  the input above 0]`.
- **A mover on a mover.** `drives.flapR = { flap: 0.5, parent: 'wingR' }` mounts the flap ON the swinging wing: its
  hinge `origin` is then measured from the parent's hinge (both with nothing turned), and it turns with the parent
  as well as on its own hinge. One level is enough for anything real; up to four are followed.
- **An anchor that rides a mover.** In `anchors`, `wingtipR`, `wingtipL`, any of `lights` and any of `rails` may be
  `{ on: 'wingR', at: [x, y, z] }` (where it is with nothing turned) in place of a plain point: trails, lights and
  missiles then leave from where the wing really is. `anchorNow(model, pose, anchor, out)` in
  `src/aircraft/index.js` gives the place for a pose; a plain anchor comes back unchanged.
`anchors.gear` (round 6) is where each wheel meets the ground with the gear down.

### Whose silhouette is it (round 23)

Ask of a sheet of all twenty (`softview.mjs x.png front all-ids`, and from above: `"0.01,30,0.6;0,0,0.5;38"`): which real aircraft would somebody name? What decides it is the TAIL, then the way the wing is swept, then the mouths; paint does nothing.
Who has what, so that no two agree: sf26 two leaning fins over tailplanes that hang down 15 degrees (an X from behind); st44 fins on the tailplanes' ends; vg31 a tee; fs17 one fin, wings swept forward; qm88 no tailplane at all: two tall fins on the trunks (the plane across their tops, round 23, came off on Dec 27);
sj50 two fins that lean IN; tb12 two booms and a roof; nf12 a cross with end plates; dl9 fins at the wingtips; aj8, gw34, sv21 a vee; bw52, vt70 none. **A tailplane that stands over the back** would share the back's paint (the sheet is seen from above): hand it `uvTop(x + sign * SHEET_X, z)`
and give `paint.STAB` the same shift, to a place beside the engines where nothing else lies (vg31, qm88). Its damage at stage 3 is a bite out of the plane (`tip: ['stabL', 0.42]` in the plan), never the fin's torn tip: the plane would hang in the air.
After any change of outline: `hangaroutlines.mjs write`, `parkedjets.mjs`, the row of `hurtspots.mjs <id>`.

The nose comes up 8 degrees on the runway (`takeoff.js`): what lies low and far back (belly fins, drooping tailplanes) must stay over it, turned about the main axle. Round 23 found four that went through it by up to 30 centimetres; now the lowest is 4 over it (cj3).

Light strips: `K.bodyStrip` draws a strip in to 8.5 centimetres whatever shares it is given (they were up to 22 wide: pale plates by day). The flat ramps of `boxRamp` carry two rows of bleed slots and a joint (`holes: false` leaves them out).

### Who turns them, and what bends (round 21)

**The flight computer** (`computer` and `_feel` in `Inputs`, `src/jet-mount.js`). Until round 21 the surfaces copied the stick: in a turn on Standard the ailerons stood hard over for as long as the turn lasted. Now
`_feel` reads from the attitude, picture by picture, how fast the aircraft really turns about its own axes, and keeps the stick of a moment ago. A surface is thrown over to begin a movement (stick ahead of itself), comes
back to what keeps it going (the rate, less at speed), goes the other way for a moment to stop it. `flap` also comes with G and with the angle to the air (slats droop, flaps a little; not over 0.88 of top speed, not on a swept
wing) in a third of a second instead of one; a snap turn opens everything, air brake too, and the tail catches the nose at its end; the shaking near a stall and gusts make them tremble. A flight without `quat` and `g`
(the checks, a film with the wheels down) still copies the stick. A staged picture has no rates: hand `input` to `tools/jetlab.mjs`.

**The wings bend** (`src/jet-flex.js`): each wing is a weight on a spring; what loads it is G, the ailerons, the shaking, a missile let go. The corners of the skin, the moving pieces, `dark`, `lights`, the lamps, the mist and the skin's
shadow all go through the same three sums in their shaders (`uFlex`), in the aircraft's own coordinates: nothing inboard of `from` (a third of the half span), then with the square of the way out. Missiles, tanks and the
trails' beginnings ask `jet.flex.lift(x)`. `flexOf` works the amount out from span and length (a short thick fighter's wing a third less since round 22), 10 to 46 cm at 9 G; a wingman's and an ace's close shape bends with its pull too (`aStick.x` in friend-shape.js); `OWN` in that file for one that needs its own (nf12: `from` lies outside its engines). It costs no draw, no
program, no triangle. On its wheels and in the showroom a wing stands as it was built. **A new material with something out on a wing must learn it** (`withFlex`), or it hangs in the air behind: `tools/flextest.node.mjs` finds such pieces.

### Weapon bays (round 11)

A shape that carries missiles inside gives `out.bays = [{ x0, x1, z0, z1, deep }]`, each a box seen from above in the
belly (`deep`: how far up it goes), and says of each rail in it `{ at: [x, y, z], bay: true, leave: [x, y, z] }`: `at` is where
the missile hangs, `leave` where it is let go, at least 0.4 m below the skin. `src/aircraft/gear.js` cuts the skin, builds
the well and two long doors a bay (`bayDoorL`, `bayDoorR`, `bayDoor1L`, ...) on the input `bay`, and keeps the wheels out of
it. Shut, the skin is whole and nothing extra is drawn. The outermost pair of rails gets the short missile (2.9 m), the
rest the long one (4.2 m, fins 0.6 m across): `tools/baytest.node.mjs` fails when one pokes out. With bays: SF-26 (one), BW-52 (two
side by side), VT-70 (two in line). `flight.bay` holds them open for a replay.

### Anchors (all in the aircraft's own coordinates; `[x, y, z]` or `Vector3`)

`eye` the pilot's eye (the cockpit view sits here: on the middle line, under the glass); `head` the middle of the
helmet; `flames` where each afterburner flame starts, one an engine (at the nozzle's exit); `flameWide` the
nozzle's width against the first jet's 0.66 m; `steer` (optional) which movers each flame follows (see the tenth); `wingtipR`, `wingtipL` where vapour trails start; `lights: { right,
left, tail, beacon }` navigation lights; `gun` the muzzle; `rails` where missiles leave from, in pairs.

### What the painter needs (`paint`)

The painter (`src/jet-paint.js`; `docs/LOOK.md` says what it does with each outline) draws panel lines, hinge lines, wear and markings on a 2048 sheet from
outlines seen from above, in metres: `fus` (a function: `fus(z).w` is the body's half-width at z; the kit's
`makeBody(...).fus`), `NOSE_Z`, `TAIL_Z`; `WING` (the right wing outside the body, five points `[x, z]`: root
leading edge, tip leading edge, tip trailing edge, a kink, root trailing edge) and `wingFull` (the same carried into
the body at both ends); `STAB` (the right tailplane or foreplane, four points) and `stabHinge` (two points), or
`STAB: null` when there is none; `TAIL` (one fin as `[z, distance up]`, four points) with `tailFull` and `finMark`
(`{ x, y, sx, sy, rx, ry }`: where the roundel, the serial and the number go on the fin), or `TAIL: null`; `soot`
(`[x, z]` behind each pipe); `mark` (`{ x, z, tx, tz }`: roundel and "07" on the wing); `well` (the outline of the
cockpit opening the painter cuts out of the skin under the glass, `[x, z]` points, or `null` for none; left out, it
is the first jet's); `more` (optional extra lines: `[{ pts: [[x, z], ...], closed: true, mirror: true }]`, for
booms, a second tail, gloves, hinge lines of your movers). `src/airframe-dl9.js` shows a full `paint` block.

Two things of `paint` are not for the painter but for a wing man's own shade (round 42, `src/foe-shade.js`, which lays thin sheets over the outlines): `bends` `[[x, y], ...]`, where a wing with a knee in it bends, from the
root out, four points at most, y the middle of its thickness (one straight sheet lay over a gull's wing and put half of it in the dark); `finStands` `[foot x, foot y, cant]`, how its fins stand, for fins that lean far.
`strokes` may use `chips(g, R, line, {...})` of `src/aircraft/leaf.js`: flecks of wear in nests along an edge.

## Undercarriage (round 6: `src/aircraft/gear.js`, for all ten)

`gearFor(id, shape)` returns the same kind of pieces a shape does, for the legs, wheels and doors: named
geometries built round their own hinges, `hinges`, `drives` (every one on the input `gear`: 0 up with the doors
shut, 1 down; a door may open on a one-way drive), `materials` (`'gear'` for legs and wheel hubs: satin pale grey
metal; `'tyre'` for tyres: matt black; until the drawing code knows those names they fall back to the skin, so
point their `uv` at the sheet's dark patch) and `anchors: { gear: [[x, y, z], ...] }`: where each wheel meets the
ground with the gear down, at least three, the same `y` for all within 2 cm so the aircraft stands level, the
main wheels behind the aircraft's middle and the nose wheel ahead of it. `shape` is what the aircraft's own
`build()` returned (measure the belly from its `skin`). The drawing code hides every mover driven only by
`gear` while the gear is up; wheel wells are cut into the skin (round 11). After any change to a body run `tools/geartest.node.mjs`: it
prints the `fold` to write into `SETS`. A shape that brings `anchors.gear` itself is
left alone.

## The view from the seat (round 6: `src/aircraft/cockpits.js`, the FOES bot's, for all ten)

`buildCockpit(id, model)` returns what the pilot sees inside, in the aircraft's own coordinates, built round
`model.anchors.eye` (the pilot looks along -Z; everything within about 1.6 m of the eye), or `null`:

```js
{
  tub,        // BufferGeometry: everything fixed inside: coaming, panel face, side consoles, sills, floor, seat
              // sides, the canopy frame seen from within. `position`, `normal`, and `color` (vertex colours: dark
              // greys, a few coloured switches). It is drawn matt, lit by the sun through the glass.
  screens,    // { radar, attitude, status }: where the three live screens go: four corners each, [x, y, z],
              // bottom-left, bottom-right, top-right, top-left as the pilot sees them. Any may be left out.
  dials,      // [{ kind: 'speed' | 'height' | 'attitude' | 'compass' | 'g' | 'power', centre: [x, y, z],
              //    radius, normal: [x, y, z] }]: round gauges with needles, for an aircraft of an earlier age
  glass,      // { corners: [four [x, y, z]] } the head-up glass plate the flight display is drawn on, or null
              // for an aircraft with none (a gunsight ring is then drawn across the view)
  stick,      // { base: [x, y, z], top: [x, y, z] } or null; `throttle` the same
}
```

**Since Dec 27 no cockpit has a stick, a throttle or hands** (`stick` and `throttle` are null), nor legs, nor anybody beside the pilot: Spencer wanted the view from the seat without people.
In the hangar nobody sits in the aircraft: jet.js hides the pilot's mesh, and `uTubCrew` 0 empties the seat seen through the glass (`tub-look.js`: cushions and harness instead).

A cockpit also returns its `id`; `screens` may be `{}` (the early jet has dials only); `stick` and `throttle` may
give `grip` (half the grip's width, metres). The outside canopy frame is hidden from the seat, so a cockpit draws
its own bow, once and thin (no thicker than about a degree and a half from the eye).

The cockpit code (`src/cockpit.js`, the FEEL bot's) reads it through `cockpitFor(id)` in `src/aircraft/index.js`
and falls back to the first jet's inside when it is `null`. Nothing in a cockpit may cover the view ahead: from
the eye, everything above 12 degrees below the horizon and within 25 degrees either side of straight ahead stays
clear, except the head-up glass and the frame's own bars.

## What `buildAircraft(id)` gives the drawing code

`{ id, name, source, parts: { skin, dark, canopy, ... }, discs: [...], movers: [{ name, geo, material, origin,
axis, by: { roll: -0.3 }, max }], anchors: { eye, head, flames: [Vector3], flameWide, wingtips: [right, left],
lights: { right, left, tail, beacon }, gun, rails: [Vector3] }, paint: { ..., serial }, size: { span, height,
length, box }, triangles }`. `source` is `'module'`, `'detail'` (the first jet), `'measurements'` or `'stand-in'`.
`buildAircraft(id, { old: true })` gives the shape from before round 4. `poseOf(model, input, out)` gives `{ name:
angle }`; a mover may have `parent` (mount it on that mover's mesh, at `origin`) and `rest` (its hinge in the
aircraft's coordinates with nothing turned); `anchorNow(model, pose, anchor, out)` follows an anchor that rides one. The drawing code publishes `game.jet.airframe` (the id), `game.jet.eye` (a `Vector3`: `anchors.eye`),
`game.jet.model`, and sends the news `'airframe'` (id) when the aircraft changes. It must never need to know an
aircraft by name.

## Looking at an aircraft without the game

```
W=/home/claude/wt/<you>; V=/home/claude/run/tools/modelshot.mjs
flock -w 300 /tmp/chrome.lock node $V $W src/aircraft/index.js:assembleAircraft shots/vg31.png '{"args":["vg31"]}'
flock -w 300 /tmp/chrome.lock node $V $W src/aircraft/index.js:assembleAircraft shots/vg31-pull.png '{"args":["vg31",{"input":{"pitch":1,"roll":1,"yaw":1,"brake":1,"sweep":1}}]}'
flock -w 300 /tmp/chrome.lock node $V $W src/aircraft/index.js:assembleAircraft shots/vg31-n.png '{"args":["vg31"],"look":"normals"}'
```

Eight views on one sheet in about five seconds; `"compare":"src/aircraft/index.js:assembleAircraft"` does not take
arguments, so to see two aircraft side by side make two sheets. `node tools/softview.mjs x.png <view> <ids>` draws without a browser; `<id>:friend` is the wingman's thinned shape. In the game: `__game.jet.setAirframe('<id>')` in
the page's console, or choose it in the hangar's Jets tab.
