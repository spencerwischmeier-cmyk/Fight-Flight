# How the aircraft look (the LOOK bot's guide)

Everything here draws ANY aircraft that `buildAircraft(id)` gives (`src/aircraft/index.js`, contract in
`docs/AIRCRAFT.md`). Nothing knows an aircraft by name. Checks in plain Node: `tools/lookcockpittest.node.mjs` (the cockpit's materials, the gaps), `tools/lookplumetest.node.mjs` (the fire and the glass's normals), `tools/lookjointest.node.mjs`
(mounting, the eased inputs, the painter and the normal map, on all nine aircraft and a made-up flying wing) and
`tools/lookjettest.node.mjs` (the whole `Jet` behind a stand-in renderer: every aircraft in every scheme, flown and
drawn; it finds a mistake in the JavaScript, not in a shader).

## The files

| File | Holds |
| --- | --- |
| `src/jet.js` | `Jet`: materials (`makeMaterials`), the canopy glass, nozzle petals and what glows in the pipe, lamps, vapour, trails, shadow, cloud on the jet, damage on the skin (`withScorch`), the showroom (`setStudio`, `makeStage`), stores on the rails; `setAirframe`, `setPaint`, `paintNow`, `update`, `render`; `lookPreview` for the model viewer |
| `src/plume.js` | the afterburner: `makePlume`, `Burner`, `ENGINES`, `buildPlume` for other aircraft |
| `src/jet-mount.js` | `mountAircraft(model, materials, glow)`: parts by material, movers on their hinges. `Inputs`: the eased inputs. `poseMovers`. No page needed. |
| `src/jet-paint.js` | `paintJet`: the three sheets. `normalFromHeight`. `paintCanopy`, `paintNozzle`. Only asks the page for canvases. |
| `src/moment.js` | light from what happens: the burner, blasts, motors, flares, the gun, lightning (round 12); snow's own light (round 13) |
| `src/nooks.js` | the shade where its parts meet, and under it on the ground (round 16) |
| `src/ground-shade.js` | the jet standing and rolling: its shadow, the dark under it, its lamps and burner on runway and deck (round 13) |
| `src/glory.js` | the aircraft's shadow on the cloud below it with its faint rings (`Glory`), and running over open land and sea (`Trace`) (round 17) |
| `src/cockpit-look.js` | the light and materials inside the cockpit: `seatSurface`, `behindGlass`, `makeHood`; `lightSeat` once a frame, `placeScreens` when a seat goes up |
| `src/paint-coats.js` | the coat each aircraft leaves the factory in, and its friends' colours (round 17) |
| `src/paint-marks.js` | number, badge, squadron touches, lettering on round flanks (round 16) |
| `src/skin-glow.js` | what the lamps throw on the skin beside them (round 16) |
| `src/paint.js` | what a paint scheme is (ids and prices are read by the hangar: keep them) |
| `src/paint-patterns.js` | patterns, coloured edges and badges: drawn on any aircraft from its own outlines; `asPaint`, `mix`, `luma` |
| `src/paint-own.js` | the player's own designs: the tins, a design as a short string, what is saved (`paintshop`), `paintFor(id, jet)` |
| `src/paint-shop.js` | the hangar's "Your own" page, and `LivePaint`, which repaints the jet with every tap |

## What `game.jet` publishes

`airframe` (the id; `airframeId` is the older name the hangar reads), `eye` (a `Vector3`, the pilot's eye), `model`
(what `buildAircraft` gave), `mesh` (`{ partName: Mesh, discs: [Mesh] }`), `movers`, `flames`, `inputs.now` (the
eased inputs), `paint` (`{ map, orm, normal }`: the plain grey sheets the enemies borrow), `far`, `scene`,
`setStudio(on)` and `studio`, `floorY` (the showroom floor's height in the world, metres, while the showroom is on;
`null` when it is off: the hangar's camera stays above it), `wet` (0 to 1: how much spray the jet is dragging off
the sea), `show(inputs | null)` (the showroom's moving parts on show, round 7), `tryGear(on)` (tests only),
`paintNow()`, `job` (a set of sheets still being painted, or null), `worn` (the aircraft whose shapes are on the
graphics card, oldest first). It sends
the news `'airframe'` (id) when `setAirframe` changes the aircraft. The cockpit's inside is moved to `eye` by the
cockpit itself if it has `setEye`; if it has not, `_mount` shifts its group.

## Mounting and moving

A part's material is picked by its name (`skin dark canopy nozzles bores frame pilot seat lights gear tyre`), or by
`model.materials[name]`, or by a mover's `material`; anything else is skin. The canopy uses the clear glass when
the model brings a `frame` part and the glass with a painted frame when it does not. From the pilot's seat every
piece drawn with the frame, pilot or seat material is hidden (`under`): the cockpit has its own inside.
`Inputs.update(dt, flight)` reads `stickY` (pitch), `stickX` (roll), `yawIn`, `brake`, `spool ?? boost` (thrust), and
works out `sweep` (0 below 45% of top speed, 1 at 80%) and `flap` (1 below 30%, 0 at 42%); top speed is
`flight.topSpeed ?? 525 * flight.tune.top`. Each input is eased by a spring that cannot overshoot; `TIME` in
`jet-mount.js` holds how long each takes (stick 0.07 s, nozzle 0.35, brake 0.55, flap 0.9, sweep 1.7). The first
frame after a change of aircraft, and any gap over a quarter of a second, jumps straight there.

## Undercarriage (round 6)

- Materials: `'gear'` (legs, wheels, wells) and `'tyre'`, both painted by `src/gear-look.js` (round 14). No sheet: the kit's makers write into the
  shape's own `uv` what each piece is (`PIECE`: frame, tube, chrome, arm, hub, lamp, wall, tyre) and where on it a corner lies, and the shader
  (`GEAR`) paints worn tread with grooves, letters and the red slip mark on tyre and rim, bolted wheels with brake dust, chrome with an oily ring,
  hoses in clips, red turning marks, a plate, grease at the joints, stained wells that go dark toward the roof. A new piece of
  a leg: `tag`, `tagTube` or `tagWheel` it, or it is a plain frame. Doors are pale inside with a red rim (two flat patches of the sheet's corner). `P.gear`
  (`gearPlan`) lets the painter throw dust and oil on the belly behind the wheels. Check: `tools/lookgeartest.node.mjs`.
  See it: `node tools/skinview.mjs shots/x.png '[["sf26",{"gear":1},"-1.1,-1.5,-6.6;0,-1.35,-5.5;40"]]'`; in the game: `tools/lookreal.mjs`.
- The input `gear`: `REST` (the showroom's pose) has `gear: 1`; in flight `Inputs` gives `flight.gear ?? 0`, followed
  a moment behind (see "Gear in flight" below; the take-off film is what puts the legs down).
- `mountAircraft` marks a mover `gearOnly` when every one of its drives is `gear` (or it is a `gear`/`tyre` piece with
  no drive and no parent); `poseMovers` does not draw those (no shadow either) while `gear` is 0, so no shape needs
  a wheel well. A wheel that hangs from a leg (`parent`) goes with its leg.
- `madeUpGear(model, nose)` in `jet-mount.js` gives a copy of a model with three made-up legs, wheels and
  `anchors.gear` (the nose leg `nose` metres longer): what both look tests and `jet.tryGear(true)` use. Throw it
  away once every aircraft has its own.

### Gear in flight, and the landing lamp (round 7)

- `flight.gear` (1 on the runway, 0 after lift-off) is FOLLOWED, not stretched (round 8): `Inputs.jack` goes toward
  it at the jacks' speed (the whole way in `GEAR_TRAVEL`, 2.2 s) and a quick spring (`TIME.gear`, 0.14 s) rounds the
  start and the stop. The film's even 2.5 s is followed 0.05 behind and the legs are exactly up 0.3 s after it ends
  (it was six seconds); a number that jumps takes 2.5 s. `Jet.update` reads `game.takeoff.on`: in the film's first
  0.3 s and at the cut that ends it (the end or a skip) `inputs.gearNow(flight.gear)` puts the legs where they are
  asked at once, so none unfold on the runway and none hang in the flight after the cut. `tools/jetlooktakeoff.mjs`
  pictures it (the lamp from the first shot, the legs at five moments, the flight after the cut). Every leg, wheel
  and door is drawn (and throws shadow) until the eased value is exactly 0. Both look tests step the REAL undercarriage of sf26, vg31 and
  bw52 through the whole travel. Outside the showroom there is no floor and no wheel patch (`stage.group` is hidden).
- The landing lamp is the fifth point of `makeLamps` (`aKind` 2): white, lit by day as well, bright from ahead and
  not seen from behind (`ahead` in its vertex shader). Its size is `uLand`: 2.0 outside the showroom (a glare six
  times a wingtip lamp across: at 0.5 it was a dot nobody saw from the film's first camera), 0.5 in the showroom. `_mount` finds the nose leg (the foremost `'gear'` mover on
  a hinge of its own) and puts the lamp 26% of the way from its hinge to where the nose wheels meet the ground,
  16 cm ahead of the leg (`jet.landing`, an anchor that rides the leg). `update` lights it from 55% down to fully
  down (`landingOn`, 0 to 1) and moves it with the leg. The shapes bring no anchor for it: if one comes
  (`anchors.landing`), use that in `_mount` and drop the sum. It sits between the two nose doors: `lookjettest` sends a ray at
  it from ahead and a little low (`node tools/lookjettest.node.mjs --lamp` prints the angles): in clear view from
  dead ahead and 10 degrees either side on sf26, vg31 and bw52; from 25 degrees off the doors hide it on sf26 and
  bw52. In round 7 its glow was never seen in a picture (the doors or the body were in front of it in every view
  taken): look at it first, from dead ahead and low.

## Moving parts on show (round 7)

`jet.show({ flap: 1 })`, `{ brake: 1 }`, `{ sweep: 1 }`, `{ pitch: 0.6, roll: -0.6 }`, `{ thrust: 1 }`: in the
showroom the parked aircraft is posed with what is given on top of rest (`REST`), eased by the same spring as in
flight (`Inputs.ease(dt, want)` in `jet-mount.js`; `jet.showIn` is the showroom's own `Inputs`). `show(null)` puts
everything back. The gear stays down whatever is asked; `thrust` opens the pipes (drawn-in petals or real ones)
and lights nothing. The reflection moves with it. Closing the showroom forgets it; outside the showroom it does
nothing. A change of aircraft keeps what is on show and jumps straight to it.

## Anchors that ride a mover (round 6)

`anchors.wingtips`, `anchors.lights` and `anchors.rails` may carry `.on` (the mover they ride). Every reader goes
through `anchorNow(model, jet.pose, anchor, out)` each frame: the stores (`_stores`), the wingtip trails (`update`,
where the trails are pushed) and the lamps (`lampAt`, `lampRide`: the four points are moved only when one has
moved). The mist over the wings (`vapourGeometry`) is still fixed to the wing as built.

## The paint (one 2048 sheet: top view, underside, both faces of a fin)

Three layers are drawn by the same code: colour (2048), roughness in green and metal in blue (1024), and a height
sheet (2048) that `normalFromHeight` turns into the normal map. Rules that make it read as a real machine:
- (Round 10) The height sheet carries a second thing, the FINISH: green over red is bare metal, green under red is grime,
  a plain grey is neither. `normalFromHeight` writes it into the normal map's BLUE, and `SKIN` in `jet.js` works the
  third number of the normal out again. So this sheet is not for a plain three.js material. No sheet was added.
- (Round 15) The painter's own check is `tools/lookpainttest.node.mjs` (every finish, every kind of piece, every aircraft). Painting time: compare with the last
  version in the same run, never by itself (this machine is shared): what counts is the area of the soft pictures (20 million dots a set).
- (Round 15) What gave the skins away was drawing: rivets as white dots, seams as raised ribs, stains with the round ends of a
  marker, one grey everywhere. So: nothing soft is drawn as an ellipse or a stroke any more, only as `sprite('stain' | 'run0'..'run3', 'r,g,b')`
  (little pictures made once, tinted); `streak` and `mottle` use them. Do not go back to round line caps.
- `line` picks one of three joints a seam, the same on all three sheets: taped (a pale flat band), filled (sealant: another grey, smoother,
  hardly a line) or an open gap. A gap is 3 mm: the height sheet cuts 21 of 128 deep, not 44. Fasteners are pinpricks, and only along some seams.
- `tone` (each band, strip and hatch) moves the roughness more than the colour, and leans the whole panel by up to a degree: the
  BLUE of the height sheet says which way (128 is level; `LX`, `LY` in `normalFromHeight`), so neighbours take the light differently. No shader cost.
- `weep` lays the dirt that starts at a joint across the airflow and runs back (in the colour; `film` is the flight's oil, in the red of the roughness sheet).
  Leading edges have chips (`edgeWear`): primer round the larger ones, metal in the middle.
- **The finish** (`paint.finish`, `FINISHED`): `smooth` (flush, saw-toothed joints), `plain` (sheet metal, straight frames), `riveted` (domes in rows,
  laps), `tiles` (sealed joints, no fasteners), `hot` (dark alloy, saw cuts, staggered fasteners, heat bands on the edges), `armoured` (bolts, more chips).
  The first ten do not say: `BY_SERIAL` goes by the letters of their serial.
- **Pieces of another material** (`paint.zones`: `{ kind, on, pts, from, mirror }`, painted by `zone`): titanium, steel, carbon, radome, tiles, walk, armour, fill, soot.
  The pipes' surrounds and the nose cone go through it too. `paint.radome` (z of the joint, or false), `radomeTone: 'pale'`, `paint.vents` `[x, z, face, width]`,
  `paint.wings` (further wings: seams, tones, wear). Flat patches at v 0.975: carbon u 0.665, bare steel 0.605, yellow 0.545.
- Seams are ONE pixel wide and faint in the colour (`line`); panels are told apart by `tone`, with `mottle` inside them. The small print is real words
  (`LOUD`, `QUIET`), part numbers and arrows, most of it too small to read on purpose.
- The same `line` call, with `rivets` set, lays the fasteners either side of a seam in the height sheet.
- Keep soft things OUT of the height sheet: a canvas has 256 greys and soft slopes come out as steps. The slight
  dishing of the skin is added in `normalFromHeight` as numbers (`T1`, `T2`); `K` is how hard seams lean (keep it gentle).
- Every random thing takes its own seeded generator (`mulberry32(n)`), so the three layers stay in step.
- Wear: `edgeWear` (leading edges, chips to metal), scuffs at the wing roots, oil stains (glossy in the roughness
  sheet), soot behind the pipes and the gun (`P.gun`, passed on from `anchors.gun`), `shade` where parts meet.
- Marks near the body's outline are stretched down the flanks (the top view is laid straight down on a round body):
  keep small marks inside half the body's width there (`halfAt(z) * 0.5`), as the service rings and data blocks are.
- An aircraft's outlines may be missing or wrong: `good()` and `safe()` make that a gap in the paint, never an error.
  `STAB: null`, `TAIL: null`, `well: null`, `more: [...]` are all handled.
- The cockpit opening (`well`) is painted dark with alpha 0.3. `render` sets the skin's `alphaTest` to 0.42 from the
  pilot's seat (the opening is cut out) and 0.15 from outside (it stays, as the dark floor under the glass).
- Fins: both outer faces share one strip of the sheet (`tailOut`), and one of them is laid on it the other way round
  so its lettering reads right; that face saw the strip mirrored end to end. From round 5 the player's aircraft gives
  that face a strip of its own: `ownFinStrip` in `jet-mount.js` finds the triangles of skin-material pieces that lie
  on `tailOut` the other way round (the sheet's u falls as z rises) and moves their corners onto `tailFlip`
  (`FAR_FIN`: three quarters of a sheet to the right, a little squashed so it stops under the corner patches; the
  strip next to `tailIn` is NOT free, the heavy enemy's shape uses it), where the painter draws the fin once more in its true place with only the lettering
  turned (`fin(true, true)`). It works on a copy: the model's own geometry is untouched. `tailOut` is still painted
  as before (markings a second time at the mirrored place for a fin at one end of the strip), because the enemy
  jets borrow the plain sheet with their own shapes. The inner faces (`tailIn`) are not treated.
The first jet uses the shared plain sheets (`jet.paint`); any other aircraft gets its own roughness and normal
sheets, painted once for all its schemes (`looks`, see below).

## A coat of its own for every aircraft (round 17: `src/paint-coats.js`)

- The default paint (`grey`, now called "Factory", `factory: true`) is a different scheme on each aircraft: `COATS[id]`. `paintFor('grey', id)` gives it whole;
  `jet.setPaint` swaps whatever `grey` it is handed for the one that belongs to the aircraft it is wearing. The first jet has none: the painter's own grey. The old
  grey on any of them is the free paint `plain`. The scheme carries `code: 'coat-<id>'` (the sheets are kept by it) and `coat: id`.
- **A coat** is a scheme with `layers` (all kinds are listed at the top of the file), laid by `coatLayers` between the base colour and the wear, one a turn. Soft ones are little
  masks worked out only where there is skin; hard ones are paths. They fit themselves to the outlines, so a changed shape needs nothing. `on:` left out means top and fin.
- **Paint is not metal.** The shared roughness sheet is half metal (that is what made all twenty look like brushed tin): coats say `metal` 0.16 to 0.3 and `rough` 1.2 to 1.8;
  only the Pennant, the Slipjib and the Stormglass go up. Whites stay under #c4c1b6 (at noon that is 224 of 255 toward the sun, concrete 203) and a
  dark coat's base above #3f4048: at #33312f the shaded side came out at 1 of 255 (worked out with LIGHT's `tools/paintmeter.mjs`, its sums fed with the coat's colour, rough, metal and shine).
- **Matt paint and the sky** (`PAINT_SKY` in `withScorch`, only the skin has it): `shine` below 1 used to take the sky's light as well as its picture, so matt coats went black in the
  shade; now the light stays, and most of what a sky's grade holds back of it (`day[1]`) is let through to paint. Wet paint darkens by 24% (was 34). Indoors near-black paint is lifted
  up to 1.65 times and pale paint held back (`PALE_INDOORS`); true black stays.
- The shop's paints may have `layers` too: laid over their pattern, as weather (fade, dust, changed panels). "Storm front" is a `twotone` pattern now: its flat pieces were cut for the first jet only.
- `touch`: the colour of the squadron's touch on fin and tips over this coat (the ones in `DRESS` are for grey), another touch altogether (`["band", "r,g,b"]`), or false for none.
- **Friends** of a kind wear it too: `friendCoat(id).at(x, y, z, up, out)` colours the corners of their shapes (combat.js `friendShape`, friend-shape.js `middle`); `gain` keeps the colour of an
  enemy ace who flies one of these what it was.
- See them all flat, in 20 seconds, no browser: `node tools/coatsheet.mjs shots/coats.png [ids] [columns]`. On the shape: `tools/skinview.mjs` with `"sheet":1` (it takes the coat's own finish
  now). Check: `tools/lookcoatstest.node.mjs` (it also says when two coats have come too close).

### Two finishes, and the skin from arm's length (round 18)

- **`other: [roughness, metal]`** is a coat's second finish, `m` on a layer how much of it that layer has: red paint and a matt panel on bare metal (Pennant, Slipjib), rain-polished
  leading edges and fresh satin panels on chalk, gloss red on school white, chalk on satin blue. It travels in the colour sheet's own **alpha** (1: the coat's own, 0.6: all the
  other), cut by laying the layer once more as `destination-out` (`coatLayers`), so no sheet and no texture read is added; `skinOther` in `SKIN` (jet.js) reads it. Whatever is laid over a hole closes it again
  by as much as it covers. **Never under 0.5**: from the pilot's seat the skin is cut out under 0.42 (`alphaTest`; the opening itself is 0.3), so `m` is 0.45 at most on `edges`, whose strokes lie over each other. The check holds this.
- **From nearer than about twelve metres** (`skinNear`, by the metres a pixel covers) `SKIN` works out what the sheet (14 mm a dot) cannot hold: a hard core in each seam (from the grime in the normal sheet),
  rows of 8 mm fasteners along the frames of the bays, 35 mm apart, some rows dark, a few bright, half of them missing (`HEADS` in jet-paint.js: how much by the aircraft's finish, none on tiles), and the
  grain of brush or rolling mill along the airflow (`brush`; it moves the roughness too). From the chase view it is one comparison a pixel.
- **`dirt: { salt, oil }`** on a coat is what no wash takes off (`Worn.keep`); the shader takes the greater of it and what the flight has left.
- `uCoat` (vec4: the other roughness, the other metal, fasteners, brush) is set by `finishSkin(skin, scheme, model.paint)`.
- **Wet**: near-black paint is not darkened further, and a matt coat under water gives back the whole sky (`uSoak` in `withScorch`).
- **Hinge lines** come and go (dashes of their own over a faint even line), and the strips in the gaps are no longer half metal: they stayed black beads.
- **Flank numbers on all twenty**: `sidePlan` tries beside the glass last, at its front, then at its back; the kill marks (`makeStrip`, jet-tally.js) begin behind it or end before it.
- **Stencils** are a hand high at most (7 to 9 cm) and "NO STEP" stands on each wing before its own trailing edge and behind its own leading one (it stood at the first jet's places on all twenty).
- `tools/paintsvg.mjs` (so `skinview` too) draws the holes on a sheet of their own; there a later layer does not close them, in a browser it does.

### Seams that come and go, and paint that has been handled (round 19)

- From 8 m every seam was one even black pen line. Now each has its own `seen` (`line`, jet-paint.js): most are hardly there, one in five is dark, in broken lengths. A shut door or hatch
  (`gaps` of kind `edge`) is a hair; only a hinge or the end of a flap is a gap one can see into, and that is dark in lengths too. The strip down in a real gap takes a third of the paint's colour (`withSlits`).
- `SKIN` lets the dirt in every seam come and go by the metre (`skinFoul`), and close by, by the hand. No read was added: it uses two channels of looks that were there already.
- `soil` puts smudges along the seams (dark, brown, rubbed pale), instead of a band with ruled edges. `skinHand` and `skinRun` in `SKIN`: broad warm and cool drifts and thin tracks of rain on every large sheet; less on gloss.
- Heat and flecks round the gun's muzzle; brown threads aft of every louvre (from the shapes' own `slat` lines, so a new aircraft has them); brake dust on the belly beside the main wheels and inside the wheels' doors (`well-look.js`, one line).
- The shop's paints carry `other`, `m`, `brush` and `dirt` as the factory coats do; the player's own finishes have an `other` each, and Satin is paint now (metal 0.6, was 1: brushed tin).

## Marks, heat, lines, lamps (round 16)

- **Marks** (`src/paint-marks.js`): `DRESS` gives each aircraft, by the two letters of its serial, its own hand: size and cut of the number (`solid slant
  stencil shade thin`), the badge's size, what each wing wears, one touch on the fin (`tip band checks sash bars chevrons`) or wingtips, and the number on the nose's
  flank. A new aircraft: add a line (the check fails until it has one). Touches are left off own designs and striped schemes (`touchy`). `fits` makes a number smaller until it stands inside its fin or wing.
- **Lettering on a round flank**: `sidePlan(model)` measures the skin at two stations of the nose once (how far along the skin each step across the sheet goes), `drawFlank`
  (ahead of the glass or, on a short nose, behind it: the left side under the glass belongs to the kill marks)
  paints the letters in seven slices, each squeezed by as much as the skin will stretch it. Use it for anything that is to be read from the side.
- **Pipes** (`paintNozzle`): the metal's true colours now (no multiplier): grey steel, straw, bronze, violet, blue, dark only at the lip and in streaks. The sheet is two petals
  wide, no gaps painted (the shapes have them); smooth cones read u 0.02 to 0.08 only. `withPetals` gives each plate its own shade and makes soot matt, steel shine. The bare tail
  ahead of the pipe keeps its colour: soot starts at the mouth, not two metres ahead of it.
- **Hinge lines** (`paint.gaps`, JETS): `{ uv, w, kind }`, already in the sheet's own numbers: the last thing painted before the glass's floor. Where a shape gives them the painter's guesses are left out.
- **Enemies and friends**: their skin is FOES' now (`src/foe-paint.js`, round 16). A second one was made here the same evening and taken out again: ask on the board first.
- **Lamps on the skin** (`src/skin-glow.js`): strips, wingtips, tail and beacon throw a pool on the skin beside them, by up to eight places handed to the skin's shader each frame (camera coordinates). By day one question a pixel.
- **Rain at arm's length**: beads between the threads (`WORN_LEAN`), only under 3.5 mm a pixel.
- `LANE=b` before `tools/skinview.mjs` gives a scratch folder of its own (two can run at once). skinview shows the pipes' own paint now. Check: `tools/lookmarkstest.node.mjs`.

## Your own paint (round 11)

- **A design** is eight small numbers (`PARTS` in `paint-own.js`): main, second and trim colour (places in `TINS`: add at the
  end, NEVER reorder), pattern, finish, number, badge, edge. Three slots are the paints `own1` to `own3`; what is in a slot
  is kept for each aircraft under the store key `paintshop`; one never touched wears the last design made in that slot.
- **`paintFor(id, jet)`** gives the scheme to put on: use it, not `paintById`, wherever a paint goes onto the player's jet. An
  own scheme carries `code` (the design as a string): `setPaint` compares it, and the painted sheets are kept by it.
- **Patterns** (`scheme.pattern = { kind, a, b, c, d?, seed }`) and **edges** (`scheme.edge = { col, tips, tail }`) fit
  themselves to the outlines (`P`), so ordinary schemes use them too (the six from round 11). Soft edges are a small mask
  stretched smoothly (`spray`), no blur. `stripes` keeps clear of the badge and the number on every aircraft.
- **A finish** is three numbers on the skin's material (`finishSkin`): `rough` and `metal` multiply the shared sheet, `shine`
  is the sky in it. No sheet, no repaint, no new shader.
- **`LivePaint`**: the wear, seams and small print are painted ONCE on a clear canvas (`layer: 'wear'`, 6 ms a frame), and a
  tap lays colours, that canvas and the marks over each other (`layer: 'coat'`): 17 to 50 ms here on a processor without a
  graphics card, where a whole sheet takes 1 s. The result is the whole painter's to within a rounding (0.8 of 255 on
  average). Until the wear is dry (a second) the colours are flat. Its sheet takes the place of the one the jet wore, and
  stays as the jet's own when the shop shuts. Whatever you add to the painter that a choice of colours changes goes in
  `livery`, `wingMarks` or `finLetters`; anything else is wear.
- **`won`** on a scheme (Nightwharf): not for sale (`price: null`); `progress.give('paint', id)` hands it over.
- **Badges**: the last six (round 13) are written as pen strokes in `DRAWN` (`paint-patterns.js`): solid pieces and holes, half a
  shape if it is the same on both sides. `node tools/badgesheet.mjs shots/badges.png` shows all of them, no browser. Add at the end.
- See it: `tools/paintsheet.mjs` (every sheet flat, no WebGL, with times), `tools/paintrow.mjs` (aircraft side by side in the
  model viewer), `tools/lookshop.mjs` (the page itself at three sizes). Checks: `tools/lookshoptest.node.mjs`.

## The skin close up (round 10: `SKIN`, `SKIN_NORMAL` in `src/jet.js`)

Worked out where the skin is drawn, from two reads of the game's own noise (`world.noise`, already loaded) and in metres on
the sheet (`skinAt`, y along the airflow; `skinPx` metres a pixel, by which each thing fades): bare metal and grime from
the finish; a streaked sheen that moves the roughness (0.42) more than the colour (0.16); a swelling of each bay of
thin skin (0.36 by 0.5 m), some more than others, seen when the sun is low. `uSoak` (`jet.soak`) is rain on the paint: darker
and smoother; it wets in a second and dries in six.

Gaps round control surfaces: they broke into black dots at a distance. `evenWalls` (`jet-mount.js`) lights the narrow walls
in the gaps as the skin beside them, `markSlits` marks the dark strips (`aSlit`) and `withSlits` (`jet.js`) lets a strip
take the paint's colour (`tone`) once the gap is under a pixel. Both work on the model's own geometry, once.

Doors on a flank (round 11): `matchFlank` gives each triangle of an air brake with an upright hinge the view (top or underside)
the skin beside it has. The static wicks: `wicksLast` puts their triangles last in a shape's list and `showWicks`, every
frame, leaves them off where a wick is under 1.25 pixels wide (that is, from the chase view; they are there in the showroom).

Everyone's light: `jet.far.uDay` is `jet.day`, and `withFar` (`src/effects.js`) applies it to anything more metallic than 0.1:
enemies, friends, the fortress. Ships and sites (0.05) are left as they were.

## Inside the cockpit (round 10: `src/cockpit-look.js`)

(Since round 18 this is the SEAT bot's, and `docs/SEAT.md` is its guide: where the two differ, that one is right.)

Positions are from the eye in the aircraft's axes; `lightSeat` turns the sun, the sky's up and the camera into them, only
from the seat. Surfaces are told apart by their vertex colour: under about 0.04 and facing up is the coaming's cloth, 0.04 to
0.23 is paint (worn, scuffed), above is metal or plastic: keep to that when painting new shapes. The real shadow map
throws the bow's shadow across the panel (the tub casts and catches). Screens lie 5 mm behind their glass, dials under a
dome (`mats.ball` is the horizon dial). `makeHood` is the aircraft's own canopy from inside (`cockpit.canopy`, set by
`jet._mount`): one draw over the view; scratches (off at "smooth"), the screens' image overhead after dark, runs of rain. The
head-up plate dims with the sky. `node tools/lookcockpittest.node.mjs` finds a piece of shader that no longer lands.
Round 12: the sun that falls in on one side lights the other from there (`seatSurface`, warm); a panel of round dials and no
screen glows warm (`uGlowTint`, set by `placeScreens`) under a warm floodlight; the radar screen reaches as far as `game.hud.radar.range`.
In `tools/jetlookroom.mjs` a shot with `seat: [yaw, pitch]` is drawn from the seat, `rain` 0 to 1.

## Sheets kept, and painted over frames (round 5)

`setPaint` no longer repaints on every change. `coats` keeps the colour sheets of the last two aircraft-and-scheme
pairs and `looks` the roughness and normal sheets of the last two aircraft (`KEEP = 2`, the lead's number), on the graphics card only:
`_send` uploads a sheet (`renderer.initTexture`) and hands its canvas back at once. A full set is 48 MB there
(2048 colour 21 MB, 2048 normal 21 MB, 1024 roughness 5 MB, with their smaller copies), so at most 96 MB kept.
A set that is not kept is painted over frames while the game is being drawn: `paintJet(..., later)` fills a list of
small steps (each region of each layer, cut at the `yield`s in `plan`; the normal map in twelve strips; one upload a
frame) and `render` gives them 7 ms a frame through `runSteps`; the plain sheets are worn until then. It is painted
at once when nothing is being drawn (start-up), with `?still` in the address (the test rig), when `jet.spread` is
false, while flying (`game.started`), and as flying begins (`paintNow` on the news `'begin'`, and for a second after). A new choice drops a half-painted set.

## The showroom (round 5)

`jet.setStudio(true)` (the hangar calls it): the aircraft stands level, movers at rest, pipes closed and cold, no
flames, trails or mist, lamps and light strips lit, every rail loaded. `makeStage` adds, inside the jet's own
picture, a dark wall all round (it writes depth, so whatever is drawn after the jet stays behind it), a floor that
fades into it, a soft pool of shadow, and the aircraft's pieces once more upside down under the floor (the
reflection: the floor is 90% opaque). The lights are the jet's own two put to new work, because adding a light
rebuilds every material: `sun` is the key light (it still throws the shadow), `burn` the rim light high behind the
tail (its `distance` and `decay` are changed and put back). `makeStudioEnvironment` is what the paint and glass
reflect: a soft light overhead and a band of light all round; it and the stage are built once, two and a half
seconds after start-up (`_stage`, on a timer), so the hangar does not wait for them. The scenery sets `scene.environment` and
`environmentIntensity` itself when the sky changes: `render` notices (`STUDIO_ENV`), keeps the sky's for later and
puts the studio's back. The cloud on the jet is off indoors (`uVeilOn`, and `uProbe` points at `clearSky`).

Round 11: lit as a car is photographed. The light overhead is one long ribbed soft box down the aircraft's length, a strong low strip
to the left, a weak one to the right, a rim strip behind; `render` turns the surroundings with the aircraft
(`scene.environmentRotation`, put back to 0 when the showroom closes). The key light is less than half what it was. The wall is painted as a
dark hangar (pillars, a wash of light, roof beams), and the floor lets more of the reflection through the lower one looks. No draw call added.

Round 7 (what is still true of it): the light overhead (`makeStudioEnvironment`) was an eight-sided soft box with a crisp edge, eight thin
ribs and a dark hub, so its picture in the glass and the polished paint is a shape with lines in it that slides
as the camera turns; the lower half of that environment is a lit floor (up to 0.33), which is what lights the
belly and the legs from below. The floor itself glows softly round the aircraft (`emissiveMap` on the floor's own
material: no light, nothing more drawn). The reflection carries its missiles: `_park` gives the mirrored group one
`InstancedMesh` a kind of store that shares the real one's shape, material and list of places (`instanceMatrix`),
and `_stores` copies the count.

### The floor at the wheels, and a true reflection (round 6)

- `_park` finds the floor in the aircraft's own coordinates: with `anchors.gear` (three or more) it is the plane the
  tyres rest on (the best line of height against distance along the aircraft, so a long nose leg means a nose-high
  stance); without, level and 0.75 m under the lowest point as before. `floorAt` is its height under the aircraft's
  origin and `tilt` its slope. The stage group is tilted to that plane and `update` tilts the whole aircraft back
  by the same angle, so the floor is level in the world and every tyre is on it. `stage.wheels` is one instanced
  mesh: a soft dark patch under each wheel.
- The reflection is the aircraft's pieces mounted once more with the matrix "turn over through the floor"
  (`_s * flip * _si`). It wears the SAME materials. `withVeil` lights a piece whose model matrix mirrors
  (`vMirror`, from the matrix's determinant) from where the real point is, with the real normal and line of sight
  (`mirrorUp`, `vRealView`, `uFloorY`): so the belly seen in the floor is dark, lit only by what bounces. It works
  by changing two lines of three.js's `lights_fragment_begin`; if those lines ever change (`MIRROR_OK` false) the
  reflection is lit as in round 5. Nothing else in the jet's picture may have a mirroring matrix.

## A change of aircraft gives memory back (round 7)

`KEEP = 2` now covers shapes as well as sheets. `_keepShapes` (called by `_mount`) keeps `jet.worn`, the last two
aircraft mounted; when a third comes, every geometry of the oldest that neither of the two kept, the cockpit's
glass nor the stores use is given back (`dropShape` in `jet-mount.js`: `geometry.dispose()`, and the copy made for
a fin's own strip with it). `buildAircraft` keeps the numbers, so wearing that aircraft again just sends them
again. Materials are shared by every aircraft (nothing to give back); the mirror holds meshes only, on the same
geometries and materials; the showroom's environment and the three skies' are each made once. Measured in Chrome
(`renderer.info`, showroom open, a frame drawn after each change): after one lap of all nine, then twenty more
changes round the ring: textures 45 and 45, programs 38 and 38, geometries between 106 and 122 depending only on
which two aircraft are kept (the same pair gives the same number each lap: 122, 122, 122).

## Spray over the sea (round 6)

Under 78 m over water (`game.scenery.heightAt(x, z) < 0.5`: asked only below that) and faster than 90 m/s the jet
drags two ribbons (`Trail`s, numbers in `SPRAY` and `FURROW`): `spray`, white, a metre or more off the water and 47 m wide at its end, and
`furrow`, dark, on the water. Both are thin and soft on purpose (a strong one read as a white bar lying on the sea
from 40 m up): narrow at the head, faded in over ten points (`Trail.lead`), never more than a third opaque.
`jet.sprayOn = false` switches them off. `sprayPreview` (an export of `jet.js`, like `lookPreview`) lays the wake on a
flat blue sea under an aircraft at 40 m for the model viewer: `src/jet.js:sprayPreview` with `{"ownMaterials":true}`. `wet` is the strength: full from 44 m down at 260 m/s (`SPRAY_FULL`, `SPRAY_TOP`: the
flight model's lowest height is 40 m, `FLOOR` in `flight.js`, so that is the low pass). They start under
the jet pipes, linger 1.6 s after the sea is left, and are not drawn at all otherwise. They are in the jet's own
picture, which is drawn over the scenery with the depth cleared: an island between the camera and the wake does
not hide it.

## Stores and damage (round 5)

- Stores: one `InstancedMesh` a kind (`short`, `long`), a missile at every `anchors.rails` through `anchorNow`, placed
  every frame (`_stores`). The outermost pair of rails carries `short`, the rest `long`. The shape comes from
  `buildStore(kind)` in `src/aircraft/stores.js` when that file loads, else from `buildMissileShape`
  (`standInStore`). Which rails are loaded: `game.combat.player.loaded[i]` is the truth every frame wherever it has
  one answer a rail (`false` is empty). Without it the news is followed: `'rail' (i, kind)` empties rail i until
  `'rail:load' (i)` (rockets, `'cinder'`, take nothing: they come from pods); the older forms `(i)`, `(i, seconds)`
  and `(i, true)` still work; until the fight has sent `'rail'` once, every `'launch'` of the player's hides the
  next rail for two seconds. `'respawn'` and `'begin'` load every rail. In the showroom every rail is loaded.
- Damage: `hurt.value` follows `game.combat.player.damage / 100`; what it does to the paint is under "Battle damage in the
  paint" below. Past 50 one engine trails thin grey smoke (`smoke`, a `Trail`), black past 80.

### Battle damage in the paint, and kill marks (round 12: `src/jet-hurt.js`, `src/jet-tally.js`)

- Where: `hurtSpots(model)` gives DETAIL's table (`HURT_SPOTS` in `src/aircraft/hurt-spots.js`: the holes are cut at the same
  places), or finds six places on a shape that has no table. `Hurt.fit(spots)` when an aircraft goes on, `Hurt.show(damage,
  dt)` every frame. `STAGE_AT` says at how much damage each stage comes. The shader gets eight balls (`uWound`: place and
  size in the body's metres; a size below 0 is a hole that leaks oil) and `uHurt`.
- (Round 13) No soot without a hole: a place burns when `hurtStage` (hurt.js) has come to its stage, over a third of a second,
  and `show(damage, dt, side)` turns the places over with DETAIL's holes: `jet.hurtSide` 1 is the table's own side, -1 the other.
  The ribs and torn edges in a hole are scorched here (first line of `HURT_ROUGH`), after `withRibs` has made them pale.
- What: burnt black next to the hole, then brown, blistered paint with primer and flakes of bare metal, scratches along the
  airflow, soot dragged back some six metres in streaks, oil from a lost panel and a hanging door, a haze over it all.
- Cost: whole, one comparison with a number (and one more in the roughness and in the metal). Hurt: four reads of the noise
  sheet and eight short sums; it replaced fourteen lots of worked-out noise, so a hurt aircraft is cheaper than before.
- `aHome` is where a piece of skin sits on the aircraft with nothing turned (`mountAircraft`): one triple a piece, as an
  attribute that steps once an instance. Without it an aileron would look for the holes round its own hinge.
- Look at it without a browser: `node tools/lookhurtlab.mjs shots/hurt.png '#7d8478' 7` (flat skin, four amounts, two seconds;
  `tools/glslpaint.c` draws any fragment shader that way). On aircraft: `tools/hurtrow.mjs` in the model viewer.
- Kill marks: `Tally` is a strip of its own on the left under the canopy's edge (`stripFor` walks out from the glass over the skin,
  so a new shape needs nothing). `tallyOf(record)`: a badge for each rival beaten, the sign beside each mission in `BIG` (a ship, a submarine), a broad
  aircraft for each gunship (six at most), an ember a hundred, a dart ten. `refresh` runs on the title and in the hangar only
  and does nothing until the record, aircraft or paint changes; `near` leaves it off under 75 pixels a metre (the chase view
  has about 40), so it is no draw call in flight. One sheet of 1024 by 128 (0.7 MB).
- The Paint tab says where the marks are, under the paint in use, once there is one to see; the hangar's Cockpit look shows them.
- The gun's stain: `gunPlan(model)` (jet-mount.js) gives [x, z, face]: which of the sheet's two views the skin at the muzzle is
  painted from (below 0: the underside, as on seven of the ten) and how squarely it is seen, by which the stain is narrowed.
- `node tools/lookhurttest.node.mjs`: the sums, the places on all ten shapes, and three.js's whole skin shader compiled.

### What a flight leaves on the paint (round 13: `src/jet-worn.js`)

- `jet.flown` (a `Worn`): `salt` (0 to 1; four minutes at wave height; a third of it, as dust, over land; rain washes it off),
  `oil` (twelve minutes of flying), `frost` (over Hoarfell: `coldAt`; sooner in cloud, off again when supersonic). `wash()` in the
  showroom, so the hangar shows a clean aircraft. `flown.set({ salt, oil, frost })` for a staged picture.
- The shader: `WORN_LEAN` (threads of rain that run back, laid on the normal) and `WORN` go in at the end of `SKIN_NORMAL`, when the
  normal is known and before the light is worked out. Where the oil runs is painted once in the RED of the roughness sheet
  (`film` in `jet-paint.js`: a streak behind each seam that lies across the airflow), so it costs no read and no sheet. Only
  rain reads the noise once more. Dry and clean: four comparisons a pixel. In a cloud the skin goes damp too (`soak`).
- See it: `node tools/lookwornlab.mjs` (flat skin), `tools/skinview.mjs` (on the shapes), both without a browser; `"worn":{"salt":1}`
  in `tools/jetlookroom.mjs` (the real thing). Checks: `tools/lookworntest.node.mjs`.

## Glass, engines, lamps, vapour

- Glass (`makeGlass`, round 9): one blended layer, premultiplied: `picture = what the glass reflects + what is behind
  it * how much comes through`. What it reflects is worked out in the shader, not by the material: the sky's own table
  looked up a little above and a little below the horizon and joined along the line where the glass really mirrors
  it (`gW`, about a pixel wide), so the horizon in it is crisp and stands still; `coat` of it looking straight in,
  everything along the glass (`gEdge`); the sun as a hard point with a streak (`gGlint`). `COATS` gives each age of
  aircraft (`era` in the aircraft table) its own: gold (modern), smoke (classic), clear (early): `coat` is the colour
  it reflects looking straight in, `through` how much of what is behind is seen. In the showroom it mirrors the studio at 0.42
  (stronger, it was an amber bubble again). In mist the whole layer fades (`GLASS_VEIL`). It writes depth and is
  drawn before other see-through things. `smoothGlass` (`jet-mount.js`, called by `mountAircraft` for anything with
  the canopy material) works the glass's normals out again, once a shape: corners in one place share a normal unless there is
  a real edge of 30 degrees, then three passes of evening out. The frame is dark and matt on purpose.
  The skin under the WHOLE glass is painted as a dark floor (`glassPlan(model)` in `jet-mount.js`, `P.glass`), so no
  pale skin shines up through it. The mirrored glass has `renderOrder` -4, before the floor (-3), which writes depth.
  An aircraft whose glass is a mover, not `parts.canopy`, gets no painted floor (none of the nine today).
- The pilot and the seat carry a faint glow after dark (`emissiveIntensity` follows `dark` in `render`): the
  instruments' light on them, so there is something to see through the glass at dusk and at night.
- Petals (`withPetals`): the last 1.1 m of every pipe (outside and inside) is drawn in toward its middle line by
  `pinch` at cruise and let out in afterburner. Left alone on an aircraft that has movers driven by `thrust`. The same
  code finds the inside of the pipe (the wall whose lit side faces the middle line): it sees no sky, gets darker with
  depth, and glows by `petals.uHot` (how hot the metal is, how bright the fire). `makeGlow` draws the back wall: the turbine's
  cone, rings and spokes that glow first; `hotIron` is its colour by heat.
- The afterburner (`src/plume.js`, round 9; see below). `burn` is a point light behind the pipes.
- The pilot (`makePilot`) is one piece of geometry: what lies within a helmet's reach of `anchors.head` is the
  pale helmet, the rest an olive suit with a harness.
- `burn` sits in the scene, not on the jet, and the cockpit's floodlight is always there too: never add a light
  that comes and goes, or every material is built again the first time it does.
- Lamps (`makeLamps`): four points at `anchors.lights` (green right, red left, white tail, flashing red beacon), and
  the `lights` part (formation strips) glows; both by `SKIES[sky].lamps`, so none at noon.
- Rain on the canopy from outside (round 11): drops running back, in `GLASS` by `uWet`; close up only, and dry glass pays for one comparison.
- Vapour (redrawn in round 11): threads off the wingtips (uneven as they are laid, so they stream), an arched sheet of mist over each wing that
  runs on behind it in torn threads (`makeVapour`, from `paint.WING`, the game's noise), a bell as the jet
  goes through the speed of sound (`makeCollar`, on `flight.supersonic` changing), an engine trail above 6,500 m.
  How hard the jet is pulled comes from `flight.g` and `flight.aoa` where they exist, else `flight.turn`.

## The afterburner (`src/plume.js`, round 9)

One mesh a pipe (210 triangles, one draw call; the old flame had 960), one shader, no pass. The mesh is only a closed tube to
hold the gas: each pixel walks through it (10 steps, 7 at the "smooth" quality: `uSteps`; two reads a step of a
64 x 64 noise made at start-up, 22 KB) in the pipe's own units (1 is the pipe's radius, z 0 the mouth, plus is aft).
- The diamonds are not found by the steps (too long seen from the chase camera) but once, exactly, where the line of
  sight passes closest to the middle line; only straight down the axis (`lengthwise`) are they averaged.
- The gas also hides a little of what is behind it (premultiplied blending): that gives it body at noon, and the
  early engine its smoke. The noise runs aft (`run`): that is the flicker. The brightness itself is steady.
- `ENGINES` holds the four kinds (`big small classic early`), `engineOf(era, pipes)` picks one from the aircraft
  table. Numbers: length, distance between diamonds, how bright they are, how soon it turns orange, smoke, thickness.
- `Burner`: `update(dt, thrust, height, mach)` gives `reach flash puff power heat length thin dry`. It lights over 0.5
  and goes out under 0.38 (`LIGHT`, `OUT`) of `flight.spool`; reaches out in 0.34 s, dies in 0.3 s; the metal cools
  over about four seconds. The first call, and a gap of over a quarter second, jumps to the finished fire (staged pictures).
- `Jet._bend`: in a turn the plume trails to the outside, from how fast `flight.quat` turns.
- The soft card in the same mesh (`aGlow`) is the fire's light on cloud: folded away unless the probe says the camera is in cloud.
- Heat shimmer: no pass. `Jet.render` tells the last pass of the picture (`uHeat` in `FINAL_FRAG`) where the hot air
  is on the screen; that one spot is read a little to the side. `uHeat.w = 0` is off. Standing or slow with the burner lit (round 14) the spot is
  twice as wide, further back and shakes a little more.
- Others (friends, enemies): `buildPlume({ kind, count })`, any number in ONE draw call; how to use it is written above it.

## Light on paint: `shine` and `day` (round 9)

three.js ignores a material's own `envMapIntensity` when the surroundings come from `scene.environment`, so none of
ours had done anything (a matt paint, a tyre and the inside of a pipe shone alike; `shine` in `src/paint.js` too).
A material made through `own` (in `makeMaterials`, or `jet.own`) has `userData.shine`: `withVeil` then multiplies the
surroundings' light by it. The cockpit's materials do not, on purpose (they were tuned without).
`jet.day` (two numbers, `render`; since round 11 from `src/grade.js`) is how much of the sun and of the sky's diffuse light those surfaces give back;
the sky's reflection follows the second half way. That is what made the noon white go: the camera cannot close its iris.

## Light from what happens (round 12: `src/moment.js`)

- **On aircraft it is free**: every material already takes one point light (`jet.burn`) and one sun, so those are lent out. Each frame
  `Moment.update` (called first in `Jet.render`) finds the strongest thing burning near the jet, straight from the fight's own lists (blasts by their
  'glare' puff, lit missiles, flares, the gun), so a replay is lit too. If it outshines the burner it has `jet.burn` for that moment. A stroke
  of lightning takes the sun's place (`moment.sun`, `moment.light`), shadows and the cockpit's glints with it; use those two in `render`, not `atmo.sunDir`.
- `probe` dims the sun only, where three.js reads that light (`SUN_AT`); before, the burner went dark under every cloud as well.
- **The sea, the land, the trees and the clouds** read two shared lights, `MOMENT` (`uMoA` the burner, `uMoB` the strongest other thing or the
  stroke; `uMoK` how much the clouds show). A light too far off to be seen is set to 0 and skipped with one test a pixel. `MOMENT_SEA` lays a glitter
  road and a warm stain, `MOMENT_CLOUD` a glow in the mist. Strengths are in the sun's own units at a metre (the burner's on the sea is 45 times the truth: from 40 m up, the lowest a jet may fly, the true one is not to be seen).
- The "Shake and darkening" setting calms it (`feel`). Nothing goes dark between rounds of the gun: it is a flutter, not a strobe.
  From the seat it stands between the pilot and the panel, high on the gun's side, as if thrown back by the canopy (round 13: from over the panel
  it fell on the far side of all the pilot sees), and beats the burner, whose pool the pilot cannot see.
- `METAL_LIGHT`: bare metal gives back a share of all the light round it, or a pipe against a low sun is a black hole.
  Friends' and enemies' reflections follow `far.uDay` too (`withFar`).
- Look: `tools/skysoft.mjs` views take `moment` and `near` (sea and cloud, no browser), `tools/jetlookroom.mjs` shots take `light` and `friend`.
  Check: `node tools/lightmomenttest.node.mjs`.

## The finished picture: the grade (round 11, `src/grade.js`)

- `GRADES[sky]` (and `studio`) holds every number of the last pass and the glow, plus `day` and `others`. `Jet.render` calls
  `post.look(sky, inside)` each frame; it does nothing unless the sky or the view changed. From the seat `gradeFor(sky, true)` leaves
  the shade open, or the cockpit is a black hole. `?exp= ?bloom= ?grain=` in the page address still win.
- What the photographs had and we had not: real blacks (`black`), contrast (`s`), cool shade and warm light, a glow that begins above
  sunlit cloud (`from`: when every white cloud glowed, it laid a veil over the whole picture), hardly any grain, a little sharpness.
- `jet.day` now comes from the grade: noon as before (a little less), and less skylight under grey skies. `jet.farDay` (`far.uDay`)
  is the same times `others`: enemies' and friends' paint is mixed about half as light again as the player's.
- The glow is built up again only to a quarter of the screen (`FINEST` in `post.js`): ten passes, not eleven. ACES is gone (`uTone` is read by nothing).
- The jet's surroundings (`makeEnvironment`) have their deep blue drawn back toward grey, or every shaded side is navy at noon.
- Light from below (`BELOW_LIGHT`): `uGround` where the scenery says there is land under the jet, `uDeck` by how much cloud the probe finds
  under it (its blue number). Only on the player's paint.
- **Try numbers without the game**: `tools/gradelab.mjs` saves frames from before the last pass (one browser run), `tools/gradelab.py` does the last pass
  again in numpy (within about 1 step in 255 of the game's own picture), `tools/gradelab-from-game.mjs` copies the game's numbers over as the set `new`.
  `python3 -I tools/gradelab.py shots/lab1 shots/x.jpg old,new noon-chase,dusk-seat 640`. It does not know the darkening under G.
- `tools/lookgradetest.node.mjs`: every sky has a grade in bounds, brighter stays brighter, the shaders get every number they ask for.

## Soot on the others (round 13)

`FAR_SOOT` in `src/jet-hurt.js` goes into the close shapes' own paint (`foe-look.js`, `friend-shape.js`): a hole burnt in one wing and streaks behind it from
12 parts in a hundred of its life gone, the tail black from the pipe forward from 24 (as its smoke comes, `STAGES` in hits.js), a wreck all of it. It rides
in `aStick` (an enemy's third number; a friend's fourth, with 4 added for an ace), its sign the side it was first hit on (`sootOf`). `scarOf` finds the place from the
wing badge's. No texture; a whole aircraft asks one question a pixel. The far-off shapes only darken, as before (`_layJets`).
See it without a browser: `node tools/farsootview.mjs shots/x.png '[["fighter",0.6],["friend sf26",-0.8]]'`; in the real light: `foe`, `friend`, `soot` in `tools/jetlookroom.mjs`.

## Snow, the sun in the lens, mist (round 13)

- **Snow** (`SNOW_LIGHT` in `src/moment.js`, called by the land shader where `NORTH` is set): no hard line between lit and dark, blue where only
  the sky reaches (only while there is a sun to be shaded from), a low sun's red held on the tips from 450 m up, the wind's ridges kept in full sun.
- **The grade over snow** (`overSnow` in `src/grade.js`, `snow` in each grade): `Jet._snow` asks four times a second how near the cold north is
  (0 from 15 km out, 1 from 7, less from high up) and the grade goes over in fiftieths, at most a hundredth a frame; put down there, it is there at once.
  Contrast in the light may never pass 1, or white turns back on itself.
- **The belly over snow**: `uGround` gets six times what green land sends up, white; a third of that over drift ice. Player's paint only.
- **The sun in the lens** (`Post.sunAt`, said each frame by `Jet.render`; `FINAL_VERT`, `glare` in `FINAL_FRAG`): the last pass's corners look twelve times at the
  sun's disc in the finished picture, so cloud, a peak, the wing or the canopy's frame takes it away by itself. Half covered (`vGlare.a` near 1) the star flares up (round 18: another star). No sun in
  the picture: one comparison a pixel. `GLARE` in `post.js` is the strength of all of it (7.5 since round 15: at 13, with the camera open at dusk, it washed the aircraft out). Skies whose `disc` is under 100 (moon, cloud) have none.
- **The iris** (`facing` in each grade): the exposure closes as the camera turns to the sun, 8% as a rule, 24% over mist.
- **Mist toward the sun** (`sunward` in `CLOUDS_FRAG`, only where the cloud lies on the sea: `uCloudLook.x` under -1000): each lump is dimmer on our side, with a burning rim.
- **In a hill's shadow** (`Jet._hill`, four times a second; `uHill` in the probe): a peak between the jet and the sun takes the sun off its paint, glass and cockpit, as it
  does off the land below. Softly, over a third of a second.
- **Reads saved**: on the aircraft the probe (`jetProbe`) and the weather map are read once a pixel, not twice and three times; the last pass asks for the cloud
  at the camera once a picture (in its corners); the glass takes its frame from the sheet already read.
- `tools/sceneryview.mjs` shows all of this without a browser (`"snow":1` is the grade over the north, `"glare":0` leaves the sun's out); `tools/jetlookroom.mjs` takes `"over":"snow"`.

## On the ground: runway and deck (round 13)

- **One sheet over the ground** (`src/ground-shade.js`): it lies 6 cm over the airfield's or the ship's flat ground and multiplies what is there (`DstColor, Zero`) by "light now / light
  before", from the land's own numbers (`uSunLow`, `uAmbSky`, ...). So the concrete's grain, paint and puddles stay, and neither RUNWAY's nor DECK's shader has to know. Drawn after all that is
  solid: a see-through thing laid on the ground later (order over -6) gets no shadow.
- **The shadow** is the jet's own shadow map asked from the ground (12 looks, 6 on "Smoothest"): the aircraft's true outline, sharp at the tyres, wide from high up, gone by 400 m. Not from the
  seat (the map holds the cockpit alone then). `uShade` is worked out here: never touch `sun.shadow.matrix`, main.js rides on it.
- **Under it** the sky is taken away by body, wings and tyres (`strip`: closed sums). No shadow falls on the burner's light (`uBurn`).
- **Lamps** (second sheet, only after dark or in the wet, under 60 m): landing beam, wingtips, flashing beacon; in the wet (`scenery.wet`) wingtips and burner as streaks toward the eye.
- **One jet, one shadow** (`_hush`): RUNWAY's and DECK's shaders have a rough jet of their own. While this sheet is drawn theirs gets no size (`uJetWay.zw`) or is far off (`uJet.y`). From the seat theirs stays.
- **The burner on concrete** (`src/moment.js`): the 45 times of the open sea shrink to 2 (day) to 11 (night) on the wheels, or the runway burns out white. `jet.floorUnder` is the height of flat ground, or null.
- **The jet itself**: its belly and its polish take the light of concrete or deck (`uGround`); the edge lamps, 50 m apart, light it one after another as it rolls by after dark.
- **The grade** (`low`, `overGround` in `src/grade.js`): over runway or deck the camera opens (round 15: by 1.32 at dusk and dawn, whose own grade is open already; over the deck six tenths of that way), takes about half the black off and leaves the shade bluer: level concrete gets next to nothing of a low sun, and the shadow side of everything is lit by the sky alone.
- Round 14: walls facing the glow take more than twice as much of it with the sun low (`facing` in `src/scenery.js`); the runway's edge lamps light who stands beside them (`yardLight`, same file: people, vehicles, signs); the landing lamp falls off with the cube of `dark`, so it is a pool at night and a trace at dusk.
- The dark oblong beside the jet in `look13/landing-noon.jpg` is no shadow: it is a slab mended in tar (`mend` in `src/base-ground.js`, RUNWAY's).
- **To see it without a browser**: a view with `"jet"` in `tools/sceneryview.mjs` (`tools/groundjet.mjs` says what it takes): the real sheets, a plain grey aircraft.
- Checks: `tools/lightgroundtest.node.mjs` (where the sheet lies, field and deck), `glsltest`, `jetglsltest`.

## What flashes in low flight, and the eye that comes out of the dark (round 20)

- **Flicker**: `node tools/lowflicker.mjs land '{"sky":"noon","at":[36500,110,31600],"heading":335,"pitch":-3}' 6` films a low run without a browser and counts points that flash for one frame, movement taken out. The last pass is
  NOT the cause: land 0.4 to 0.8 of a thousand points as it is, 0.4 to 0.7 with no sharpening at all. The half-way pull on lone points in `smoothEdges` is at its best: none at all or the whole way back both DOUBLE the flashes
  (0.9 to 1.6), because a point then snaps as it slides from one pixel to two. What is left stands on skylines (thin trunks, wind wheels) and in the sun's glitter.
- **Out of the hangar**: `Jet._meter` puts the iris at 1.55 in the first frame of a flight that begins from the showroom; it closes with the meter's own 0.7 s.

## The eye, and rain from behind (round 21)

- **The iris closes in 0.4 s and opens in 1.1 s** (it was 0.7 both ways). A blend cannot know which way it goes, so the probe has two dots now, turn about (`probeRT`, `probeWas`): each frame's reads the one before (`uWas`, `uEase`), `_meter` swaps them and tells `shared.uProbe` and the last pass.
  Whoever keeps `jet.probeRT.texture` for longer than a frame is wrong every other frame: ask `jet.shared.uProbe.value`, or `probeRT` each time. Check: `tools/eyetest.node.mjs`.
- **Rain from the chase camera** (`WORN_LEAN` in `jet-worn.js`, where a pixel covers more than 14 mm of skin): the threads are too thin to be seen there, so the water goes back in sheets a hand to an arm wide that tilt the skin a little: the sky slides about in it. One look, and only in rain. (Much gentler since round 23, below.)

## The lamp behind the title and the main menu (round 28)
There he is seen large, mostly from the side the sun is not on, and was a black cut-out. `Jet._wayLamp` lends the one point light (as `src/moment.js` does) to a lamp 60 m off on the camera's
side, only while `body.wayin` is set, no flight has begun and no replay runs; the burner has it back on the next frame. `WAY_LAMP`: how strong, by the sky (mist needs 9, the picture is exposed for
the haze there; noon needs none). It fades out as the sun comes round to the side we see. Costs nothing: no light, shader or picture more. To see it: `STILLS='[{"page":"start","visit":[5,1]}]' VISIT=1
node tools/pagefilm.chrome.mjs shots/x.jpg` (`visit`: which place of `VISITS` in src/hangar-visit.js, and which shot).

## Black that is black, the one still to be won, gold in the pipe (round 27)

- **`ink`** (a coat's own number, 0 to 1, or by its ground colour: `inkOf`, jet-paint.js; and one for each sky in `grade.js`): how black a dark coat is let be. Round 26's film, the lift of near-black paint and the surroundings in the polish had made black a pale grey-blue. On points
  darker than `pale` 0.07 (none from 0.20 on) a black coat now takes half of the film, a third of the lift, four tenths of the picture in the polish (more where it is seen slantwise: the sheen) and six tenths of the sun's shine. Noon 1, storm 0.7, dawn 0.5, dusk 0.2, and by night -0.5: there it is lifted MORE.
  A dark METAL (`metal` over 0.8: HD-90, SJ-50's blackened parts) never goes under 0.4: it was white by moonlight. Slate and camouflage have 0 and are as they were. Real page, noon, from behind, back and wing: QM-88 in Night watch 69 and 43 of 255 (100 and 71), HD-90 92 and 54 (138 and 95), SV-21 115 and 59 (139 and 98).
  `ink` is said in the coats of SV-21, HD-90, SJ-50; SV-21's tiles are a shade darker too, HD-90's violet quieter (no haze lies over it any more).
- **`uInk`** holds four numbers worked out once a frame in `Jet.render`: x how black, y what the film, z what the polish, w what the colour gives back (they were sums at every point). So the skin costs what it did: 7,379 sums (7,378).
- **An aircraft still to be won** (`dim`, hangar-works.js): the one lamp stands on the side of whoever looks, some fifty degrees round, and models the flank he sees; the big light, faint, draws the other edge; the floor behind it is lit. In the PICTURE of the dark hall that its paint mirrors the long lamps glow a little
  (`_look`, 0.16): thin lines of light along back and edges. Its paint (`DARK`, hangar-prizes.js) is a satin near-black. Both lamps stood on the far side before: a black shape.
- **The burning pipe**: gold deep in, plate by plate, violet at the lip (`withPetals`), the rings that hold the flame stand out in it (`makeGlow`), and the gas inside the pipe is thin (`within`, plume.js), or it hides them. It was one lilac-white lamp.
- **Seams**: the hair lies in every seam now, not only where dirt does (`skinSeam`).
- **In motion**, looked at on the real page: eight frames of a roll at noon (HD-90) and at dusk (sf26), four of a hard turn at noon and dusk (QM-88), 16 and 13 degrees apart: the light goes over the skin evenly, nothing jumps.
- `tools/lookreal.mjs` learned `hold` (held at its `put`, bank and all), `level` (the eye stays while the aircraft rolls), `burn` 0 (dry power), `set` (JavaScript before the picture).

## A film over the paint, joints of its own, fire by day (round 26)

- **`FILM`** (`jet.js`, only on the skin, straight after `BELOW_LIGHT`): what paint gives back whatever its colour, and three.js leaves out. A matt coat is chalk: a tenth of the surroundings' light in its polish on a dark colour (a fifth
  of that on a pale one), more where it is seen slantwise. A satin one has a clear skin with the horizon in it as a line (`lineK`: pale sky over dark sea), so something runs over it in a roll. And a small sharp line of sun (`exp2(-720 ...)`), little on
  matt. (Round 27: black coats take half of it, see above.) `shadeK` keeps the first two to the SHADE: laid over sunlit paint as well they washed every pattern pale (real page, first try); indoors only four tenths of it, for the pale floor made black and gold a dusty grey. Noon, slate #3b4043 away from the sun: 50, 66, 80 (26, 36, 47); night blue-black 33, 44, 56 (12, 17, 23); in full sun nearly as before.
  Try numbers without a browser: `PAINT=59,64,67,1.65,0.22 node tools/paintmeter.mjs noon air` (colour, rough, metal; `FLAT`, `GRAZE`, `LIFT`, `SHEEN=0`).
- **It is paid for**: `viaJ` and `viaUp` (where the eye's line goes on to after the skin) are worked out once for `BELOW_LIGHT`, `FILM` and `NOOK`. Every branch taken, the skin is 7,378 sums (7,421), a pipe 2,307 (2,391), looks the same
  (`node tools/pixelcost.mjs file=shots/jetglsl/skin.frag` after `tools/jetglsltest.node.mjs`).
- **Joints** are the painter's own again: the grid of butt joints of round 25 is gone (it ran across painted panels). A seam has its dark hair where the sheet of bumps is level between its two slopes, which is known far finer than a dot of the sheet. The rows of fasteners are as in round 18.
- **The burner by day** (`plume.js`, `uNoon`): the sheath is whole by day too, blue-violet and see-through; the knots are half lozenge, half lens (`diamonds`), so they are a chain and not a string of round lamps. By night as before but for the knots' shape.
- **Paints**: the flattest had no weather at all: Ember display, Fair day, Nightwharf (paint.js), Magpie, Lamplighter, Daybreak (rival-paints.js) have `layers`, a second finish and `dirt` now, and whites that are paint, not paper; Tollgate and Old Seven a second finish.
- **Nose cones** end in a plain ring, only on tiled aircraft in teeth (`cutLine`, jet-paint.js).
- **Outside the gate** (`OUT_F`, hangar-room.js): concrete in slabs with joints one can see, a yellow line, next to no puddles but in rain: under every sky but noon it had been taken for the sea. The floodlights no longer lay a pillar of light down to the sill in the dry.
- **An aircraft still to be won**: its one lamp stands sixty degrees round from whoever looks (it was ninety, and only raked past) and higher.
- Tools: `tools/jetlab.mjs` takes `"burn": 1` and wears each paint's own finish (it had the factory coat's on all); `tools/hallpages.chrome.mjs` heeds `paint` in the hall. **While anybody's browser runs, the software viewers get no processor at all**: give them a long time limit, in the background.

## A photograph of a hangar (round 25)

- **The aircraft in the hall's floor** (`Jet._twin`, `TWIN`; `twin` in `FLOOR_F`, hangar-room.js): while the hall is up, the upside-down aircraft is no longer drawn in the picture but, before it, into a small one of its own (half as wide as
  the picture, 640 at most, with its smaller copies; the same materials, lamps and count of lamps, so no shader more; nothing of the shadow map is drawn again). The concrete reads it five times, softer where it is worn, drawn out toward whoever
  looks, and only inside the box on the screen where it can be (`uTwinBox`). Sharp and full size it was bright scraps of missiles, legs and rivets. A quarter of the points in the aircraft's dear shader, so it is no dearer. The layer it is
  drawn by is number 9; who hides a part of the twin by its `layers.mask` (hangar-hood.js) still can. Over the plain walls that stand in for the hall the old way is left as it was.
- **Light in the shade indoors**: a pale floor (`alb` in `FLOOR_F`, 0.128 where it was 0.078), what floor and walls throw to and fro on top of the baked light (`kept()`, in `COMMON`: lifts the dark most), and the floor's light on the aircraft
  (`floorGlow`, twice as strong; `BELOW_LIGHT`: a flank takes half of it indoors, a quarter outside). A flank is at some 60 to 90 of 255 now beside a floor of 110; it was 30 to 40.
- **The strips** burn by the hour in the hall (`out` in `Jet.render`): a tenth at noon.
- **An aircraft still to be won** stands less in the dark: `SHUT` 0.22 to 0.44 (how much of the evening is let in), its one lamp from ahead twice as strong, no black hole in the floor under it (`uShadeAt.w`). `tools/hallhourtest.node.mjs`: the hall follows the hour outside.
- **At noon outside the gate** concrete is brighter than the sky (`uGround` times six) and dry; it was darker, full of puddles, and looked like the sea.
- **Water on the skin** (`WORN_LEAN`): long thin faint threads. The rows of dark dashes on a back that had come out of a cloud were these, short and as dark as cuts: not the painter's, and never on a dry aircraft.
- (Gone since round 26.) **From nearer than some three metres** (`SKIN`, `butt`): thin butt joints every metre by metre and a half on the frames that were there, a row of fasteners down either side, no two sheets quite of one tone, faint stains aft of the joints. None where a coat
  shows no fasteners (`HEADS`). Costs nothing from further off.
- **Chips at the leading edges** (`edgeWear`, jet-paint.js): a third as large, at the very edge, along the air; what shows through is dull on a dark coat.
- **Rings round the pipes**: the flat end walls wear the burnt-metal patch of the sheet (0.83), which was smooth and threw the gate's light back white. It is rough now (enemies' pipes, which share it, are duller for it). And the collar that
  closes the gap round the petals is sooty where it looks straight aft (`withPetals`, by `vPipe.x`): LB-09's was the widest white ring.
- **Noon's shade in the air**: `day[1]` 0.50 to 0.78, `under` 0.10 to 0.24: a side away from the sun 89, 111, 130 (66, 85, 102), a belly 85, 103, 119 (52, 68, 82). And near-black paint is lifted out of doors as it was indoors (`PALE_INDOORS`,
  by up to 0.8 at 0.02 to 0.04 of light given back, nothing from 0.14 on): slate and soot (ST-44) lay in the foot of the grade, one black cut-out.
- `tools/lookreal.mjs` takes `"burn": 1` (the afterburner), `tools/hallpages.chrome.mjs` `DPR=2` before the command (a phone's own sharpness).

## Mended in round 24

- **The pipes' back walls stand in the mist too** (`makeGlow(veil)`): a plain material without it, so inside a cloud two black leaves stood in the tail of a white aircraft (real page, noon). Whatever is hung on the aircraft goes through
  `withVeil`. To see mist without a cloud: `"set":"(jet.shared.uMurk ??= {value:new THREE.Vector4()}).value.set(0.3,0.33,0.36,0.06)"` in `tools/jetlab.mjs`; a bare `new THREE.Vector4()` has w = 1 there, and the aircraft comes out black.
- **Wet from the chase camera** the skin's own gloss, patch by patch, is let go almost whole (`far` in the roughness line of `withScorch`), and the sheets of water tip and shine half as much (`WORN_LEAN`). On the real page the storm's
  patches were about twice as strong as this viewer ever draws them, and why is not known (perhaps it was photographed half soaked): ask a photograph, not the viewer. Look with `jet.soak.value=0.5` as well as 1.
- `shots/pm.mjs` of that round was `tools/paintmeter.mjs` with seven paints instead of one: no paint burns out under any sky (the lightest, toward a low sun, 255, 234, 216); the near blacks are 7 to 23 of 255 in a storm and 2 to 13 by the moon,
  and a lighter base colour hardly helps: that is the grade's foot, and a black aircraft at night.

## Against the light, one wet skin, a cheaper last pass (round 23)

- **Black aircraft or ships in a photograph from the real page**: ask first whether the photo tool drew the new sky's reflections. A tool that sets `renderer.render` to nothing for the frames nobody looks at, and changes the
  sky in one of them, leaves the reflections black (no light in any shade) and the tone table that of the sky before (`ToneTable.fresh` notes the numbers, then draws nothing): noon had dusk's pink over it. Change the sky with drawing on.
- **Against a low sun or the moon** (`uAgainst`, `jet.against`, set in `Jet.render` from where the camera looks past the aircraft; `PAINT_SKY`): up to half of the sky's light on the paint goes, a good third of what it mirrors, and what the sun does where it grazes
  the skin is up to six times as strong: a dark aircraft with lines of light, where it was a mauve ghost. Nothing beyond seventy degrees from the sun, nothing with a sun higher than 30 degrees, half when a hill has the sun. Only on the skin.
- **Wet from the chase camera** (`WORN_LEAN`): the sheets of water of round 21 were mirrors with hard edges, and the surroundings are laid on two to three times too bright (`environmentIntensity`, fill light): in a storm the aircraft was white blotches with holes
  between. Now one wet skin, glossier here than there, mirroring 0.62 of the surroundings. Look: `tools/jetlab.mjs` with `"set":"jet.soak.value=1"`.
- **The last pass** (every point of every picture pays it) went from 325 sums a point to 265 (`tools/pixelcost.mjs`): how much grain a tone carries stands in the tone table's fourth number (`grainOf`), the corners go by the square of the way out, the four neighbours are
  read by the texture's own steps (`textureOffset`; so `uRes` must be the size of `uHdr`, as it is). The picture is the same to 0.3 of 255.
- **`light` is 1, 1, 1 at noon, under overcast, in a storm and by the moon**: only a low sun may tint the bright tones. A white cloud at noon comes out 216, 214, 212 (it was 220, 214, 208), an overcast one 210, 209, 210 (218, 208, 200: cream).
- **The mist over the wings** is no whiter than a cloud (its light stops at 1.2, `Jet.render`), a little thinner, and glows with a low sun behind it. `"mist":0.9` in a view of `tools/jetlab.mjs` draws it.
- `restBlur` frees the working picture of the sky's reflections (some 6 MB) again: three.js 0.187 calls it `_sourceTarget`.

## Beside photographs (round 22)

What real pictures from the air have and ours had not, by numbers: a hundredth of the points at 230 and more by day (ours 175 to 205), a darkest point that is dark grey, never black (ours 1 of 255 in a wood at noon), and little colour in the dark (deep water at noon was 7, 56, 93: no red at all; a night sky the same).

- **`dull`, `foot`** in every grade (`uDull` in `FINAL_FRAG`): how much of its colour the dark loses, and how dark the darkest may be. Both stand in the tone table (`src/tone-table.js`), so they cost a frame nothing. Anything else between `agxContrast` and `hash12` is as free.
- **Whites and blacks**: more exposure and more `black` taken off together: the middle stays (paint, sea, HUD to within a few of 255: `tools/paintmeter.mjs`), the whites rise by 5 to 20, the blacks deepen. `seat`: the exposure from the pilot's seat, where hardly any black comes off. `corner` 0.72 to 0.80: a real lens in daylight loses less.
- **`facing`**: the camera closes its iris by up to three tenths as it turns toward a low sun (it was a twelfth). The evening ahead was pale, and the aircraft before it a pink ghost; now the gold is gold and the aircraft dark, as in anybody's photograph of a sunset.
- **To try a grade on whole scenes without a browser**: `tools/skyscene.mjs` with `"dump":"shots/lab/noon-land"` in each view (eleven take three minutes on the busy machine), `node tools/gradelab-from-game.mjs was`, change `grade.js`, `node tools/gradelab-from-game.mjs new`, `python3 tools/gradelab.py shots/lab out.jpg was,new noon-land,... 480` (seconds).
- **Hot air** (`uHeat`, `uHeatWay`): a round patch from right behind, a slim trail along the aircraft from the side, and what shakes in it runs away aft. Sums at three corners only. Check: `tools/heattrailtest.node.mjs`.
- `tools/jetlab.mjs` and `halljet.mjs` know dusk now (it is in no list of skies: `duskFrom`); until round 21 their dusk was the grey of a sky never set.

## One light, one air, the iris (round 15)

- **The air** (`src/air.js`, `AIR_GLSL`): ONE formula for sea, land, trees, standing woods, boats, falls, drift ice, clouds, ships, wakes and every aircraft but the player's own.
  What a thing keeps of its light is `airLeft(uHazeB * dist * airShare(cameraPosition.y, y), dist)`, red, green and blue apart: the grey haze (thick at the sea, gone by a few
  thousand metres; `LOW`: spray close over the water) times the air's own blue (`BLUE`, the same at every height). What is put in its place is `(1 - that) * airColor(horizon, uAmbSky, dist, uSunDir.y)`: the sky's
  colour at the horizon in that direction (`skyLut` at 0.004 up); with the sun low the near air is cooler than the horizon (it is lit by the whole sky), or hills at sunset are mustard.
  Anything new that is far off: use these three and `uHazeB` (`world.haze`; for `jet.far` materials it is there already, with `uHaze` the horizon's colour the way the camera looks).
- **How thick**: `air` in each grade (`src/grade.js`), handed on by `World.setAir`; snow adds to it (`setMurk`). 3.6e-5 at noon (round 18), 6.5e-5 at dusk, 9e-5 in a storm.
- **The sun and the sky on the jet** (`day`): the land takes the whole sun and 2.6 times `ambSky`; the jet takes `day[0]` of the sun and `env * day[1]` of the sky. Until now that was
  half and a third at noon; it is 0.68 and a half now. Friends and enemies stand in 0.8 of that (they had a third, and were black beside the player). Do not darken paint here: mix it darker.
- **From below**: the sea in the jet's surroundings (`makeEnvironment`) is worked out as `ocean()` draws it, in that sky's own water colour (it was a third as bright: the black belly at noon).
- **Noon's shade**: `ambSky` had six parts of blue to one of red under the high sun; `atmosphere.js` lets white from cloud and haze into it (to 2.7), so cloud shadow on land is no longer teal.
- **The iris** (`meter` in each grade; `PROBE_FRAG`, `Jet._meter`): the jet's one-dot probe looks at twenty places of the LAST picture, and opens or closes the camera a third of the way toward this
  sky's usual brightness (0.76 to 1.36). The dot's alpha holds it (halved) and is eased from the dot of the frame before (round 21, above), with nothing read back. `FINAL_VERT` reads it as `vIris`.
  No pass added. 0 in the showroom. A still draws it settled with `"frames":7,"dt":0.4`. A new sky: put the middle of its logarithms in `meter` (`gradelab` frames, `exp(mean(log(l)))`).
- **The curve**: the black comes off with a soft foot, so nothing dark falls into one flat black; dusk, dawn and the rainbow evening are open by a third to a half more, noon has less contrast in the light, so
  sunlit cloud keeps its form. **A fault mended**: the sharpening cut each colour off at 1 in its own scale, which took a gold or red light down to a sixtieth of its strength: the sun's disc, its
  road on the sea and a burner's heart were duller than their rims.
- The jet's shadow on itself has a soft edge (`sun.shadow.radius` 1.8; 1 from the seat).
- `tools/lightsheet.py` puts pictures on one sheet and prints how dark, middling and bright each is. A photograph taken in daylight has its middle at 90 to 150 of 255, its darkest hundredth at 15 to 40, its brightest at 200 to 245;
  at sunset 70 to 110, 10 to 30, 170 to 250.

## Corners, clouds in the paint, the ridge (round 16)

- **Corners** (`src/nooks.js`, `NOOK` in `jet.js`): how much of the sky can be seen from each place round the aircraft and from which side, worked out from its own shapes in a block of
  dots 17 cm apart (`uNook`, a small 3D texture: a megabyte, one look for a pixel of the aircraft). It dims the light from all round and the picture in the polish (not the sun: that is the shadow map's), so fins
  stand in a body, not on it, and the gaps round flaps are dark. `Jet._mount` calls `nooks.fit`, `render` gives it 4 ms a frame (2 in flight) until it is done; the last two aircraft are kept. A material's own
  share: `userData.nook` (pipes 0.45, pilot 0.6, blades 0). Wheels, glass, stores and blades throw none, but take it. Look: `node tools/nookview.mjs shots/x.png 'sf26 qm88'` (no browser); check `tools/nookstest.node.mjs`.
- **Under it as it stands**: the same work gives a picture of the shade on the ground in the aircraft's true outline (`nooks.at.ground`), which `ground-shade.js` lays there while it is on its wheels; above two metres the closed sums of round 13 take over. The showroom's pool of shadow is the same picture (`Jet._pool`).
- **Clouds in the paint** (`makeEnvironment`, `cloudy` in each grade): the aircraft's surroundings were a bare blue sky, so all shade was navy. Now that share of it is heaps of cloud lit from the sun's side: white
  light in the shade at noon, pink from across the sky at dusk, shapes in the canopy and the polish. Made once with each sky, nothing a frame. The sky's share of the light at noon (`day[1]`) went from 0.72 to 0.50 for it.
- **The sun behind a hill, late** (`Jet._ridge`): the airfield at dusk lies under a hill all evening (the ridge stands 16 degrees up, the sun 1.4). The sun's light there is exchanged for the glow over the ridge: 23 degrees up, an eighth as strong, warm, with a wide
  soft shadow (`uSoft`). So the aircraft on the runway has a warm side and a cool one. Under a high sun a hill's shade is as before.
- **The wet ground's mirror** (`stood` in `SHADE_FRAG`): the aircraft's body, wings and tail stand dark in wet concrete and deck, by how wet the ground itself is (`uWetGround`, which outlasts the rain). Only when wet.
- **Grain** sits in the dark of the picture now, hardly any in the light. Motion blur of the near ground is not free (four to eight more looks a pixel of a whole picture): there is none.
- `tools/gradelab.py` knows the iris (`meter`) and the grade over a runway (names like `dusk-run`); `node tools/gradelab-from-game.mjs <name>` keeps the numbers of now under that name, to compare with later ones.
  `tools/jetlookroom.mjs`: `nook` 0 leaves the shade in corners out, `ridge` 1 puts the sun behind a hill.

## Whites, bellies, shade that moves (round 17)

- **Why the back was white at noon**: not the paint and not the sky's light, but the sun's shine: our paint is half metal, which gives four times the shine of a real flat grey. `SUN_SHINE` in `jet.js` halves it on
  paint and draws together what is strong; bare metal keeps its glints. And the aircraft stood in full sun on a runway in a cloud's shade: next line but one.
- `tools/paintmeter.mjs [skies] [air|run]` works out what the screen shows (0 to 255) for grey paint facing up, to the sun, away, down, beside concrete and grass: no browser, two seconds. Change `jet.js` or `grade.js`, then ask it.
- **Bellies**: `under` in each grade is the share of the light on the sea that comes up again besides the water's own colour (glitter, foam, lit air between); land sends up a quarter (it was a seventh). Into `uGround`; more with height.
- **Clouds' shadows** pass over the aircraft as they pass over what is below it: under the clouds the probe asks the weather map the very sum the land asks (`LAND_VERT` in scenery.js), above them it marches as before. Not with the sun low.
  Enemies and friends the same, once a corner (`withFar` in effects.js: `uFarMap`, `uFarLow`), and they take light from below too (`uFarBelow`).
- **The shadow on cloud** (`Glory`): `cloudBehind` asks `World.cloudAt` along the light eight times a second (0.08 ms each here). Rings round the point straight away from the sun as the EYE sees it, 2.3 to 3 degrees out and a weak second one at 5;
  the shadow at the aircraft's place, gone by 2.4 km. Nothing where the sky has no sun's disc. Look: `tools/gloryview.mjs`, in the game `"find": 400` in `tools/lookreal.mjs`. Check: `tools/glorytest.node.mjs`.
- **The shadow on open land and sea** (`Trace`): under 1.4 km along the light, sun more than 7 degrees up, tilted with the ground, drawn a little toward the eye so that no hump comes through. Over runway and deck `ground-shade.js` has its own.
- **The airfield at night**: `yardLight` in scenery.js is of hooded lamps now: nothing above them is lit, walls are brightest at their foot, roofs and the tower's top stand in moonlight.
- **Grades**: `meter` measured anew on the lead's pictures of round 16 (noon 0.40, for land is darker than sea; overcast 0.44: it was held a fifth too dark, hence flat); overcast has more contrast in the light, mist and night less colour.

## The lens and the sensor (round 18)

- **The sun in the lens** (`glare` in `FINAL_FRAG`): the six ruled rays of round 13 are gone. It is mostly a veil now: hot close round the sun (a soft white-gold ball, as every overexposed sun is), thin over the whole
  picture. A star only of a bare small sun in clear air or on an edge: fine uneven streaks (the noise picture read round a small circle) with six soft ones among them that widen outward, a tenth of the picture long.
  `uSun.w` (`Post.sunAt`) says how clear the air is: a red sun is a sun behind haze. `vGlare.a` is the star: a cloud's or a ridge's EDGE over the disc makes it (the spread of the twelve looks), an evenly dimmed disc does not
  (at dusk the haze alone had it at full strength all evening).
- **Sharpening stays within bounds** (`smoothEdges`): it could push a dim point beside bright ones to pure black: specks in lamps, seams like rows of stitches, black outlines, salt and pepper in the sun's road.
  It may not go beyond the point and its four neighbours now, and a point lighter or darker than all of them comes half of the way back. Toward the corners the sharpening turns into a little softness (`uCorner`: less corner light, more of it).
- **Grain** only in the dark; in the light just enough to hide the steps of a smooth sky. **From the seat** the corners stay at 0.86: an eye, not a lens.
- **Noon** was milky for two reasons: haze (`air` 4.6e-5 to 3.6e-5) and the grade (cream on the bright tones, colour at 0.90, hardly any contrast in the light). Contrast (`s`) may not pass 1 at either end, or dark turns back on itself: `lookgradetest`.
  Mist is a cream white, no longer salmon; storm greyer with more black in it; night on the runway is not opened up any more, so its lamps are the light.
- **`meter` without a browser**: `node tools/skymeter.mjs [skies]` draws each sky from five places and prints the middle of the logarithms beside the number in the grade.
- `tools/sceneryview.mjs` and `tools/skyscene.mjs` draw the game's own glow now, the lens with it (`"glow":0` leaves it out, `"sharp":1` takes the sharpening too), and `"dump":"shots/lab/dusk-x"` saves the raw picture for `tools/gradelab.py`:
  a whole grade can be tried on any place under any sky, clouds and all, with no browser.

## Inside a cloud, and the morning's colour (round 19)

- **In a cloud the light comes from everywhere** (`IN_CLOUD` in `src/jet.js`; `CLOUD_SKIN` for paint and metal, `CLOUD_SEAT` for the cockpit's inside). The surroundings are the open sky's and know of no cloud, so
  aircraft and cockpit were black cut-outs before white. By how thick the cloud is at the camera (the probe's green), the surroundings now give way, by as much as the cloud hides of them, to the clouds' own
  picture, read at two places toward the side a surface faces: the colour is right under every sky without a number of its own. The cockpit gets less the deeper in the tub, a breath of white over all of it
  (glass and eye), and white mirrors. Out of cloud it costs one comparison; in cloud two looks. The sun itself is the probe's red, as before. `tools/seatlab.mjs` draws it: `"cloud": [r, g, b]`.
- **`belt`** (round 38, `src/sky.js`, used in `src/atmosphere.js`): the blue-grey band on the horizon away from a low sun and the rose over it. 0 where it is not said; dusk has 0.6, dawn 0.9.
- **`dustTo`** in every sky (`src/sky.js`, used in `src/atmosphere.js`): the colour the low sky away from the sun is pulled toward. It was mauve for all; at dawn it is peach, with the sky's own tint and the sunlight less lilac:
  a pale yellow band toward the sun, pink away from it, clean blue above. Mist is cream, not salmon.
- **Dusk's land** gets a quarter more sky light (`landAmb`): behind the hills it was as dark as at night.

## Pale paint in the showroom (round 14)

`PALE_INDOORS` in `src/jet-paint.js`, run after the skin's colour is final: where `uVeilOn` is 0 (the showroom alone) paint paler than 0.24 gives back
less, the paler the more, so chalk, snow and bare metal keep their seams and pattern under the big lamp. Greys and dark coats are not touched, nor anything out of doors.

## Looking at it

`node tools/paintsvg.mjs shots/sheet.png sf26 grey` (round 15) paints the real sheets WITHOUT a browser (the painter draws on a stand-in canvas that
writes SVG; librsvg draws it; ten seconds, more when the machine is busy); `[x y w h] c|o|n` cuts a piece or shows another sheet. `"sheet":1` in
`tools/skinview.mjs` puts them on the shape with the skin's own shader under a sun and a sky. In `tools/jetlookroom.mjs` a shot takes `"as": { finish, zones, ... }`.

`tools/lookreal.mjs` (round 14) is the real game at full quality: the runway at any moment of the film, or the air with a burning enemy or
friend beside you, from any place about the aircraft, many pictures on one sheet in one run.

`node tools/skinview.mjs shots/x.png '[["sf26",{"hurt":100},"spot 0"],["cj3",{"frost":1},"front"]]'` (round 13) draws the real shapes with
their holes, soot, salt, oil, rain and frost on plain paint by the machine's own graphics library: no browser, no queue, a few
seconds each. The light is a plain one: judge places and patterns there, brightness in the room below.

`tools/jetlookroom.mjs` (round 9) is the quickest true picture: the real `Jet` under the real sky's light with the game's bloom
and tone curve, no clouds or sea, a dozen pictures on one sheet in ten seconds. It can play a burner catching
(`"play":[[0.3,0],[0.15,1]]`), a pull (`"turn":[1,0]`) and the showroom. `lookPreview` no longer shows flames.

```
V=/home/claude/run/tools/modelshot.mjs; W=<your worktree>
node $V $W src/jet.js:lookPreview shots/x.png '{"args":["sf26",{"paint":"grey","boost":1,"dark":1,"input":{"pitch":1}}],"ownMaterials":true,"sky":"night","zoom":2,"target":[0,0.2,8.5]}'
```
`ownMaterials` makes the viewer keep the game's own materials and sheets. `"gear":"made-up","input":{"gear":1}` in
the second argument stands the aircraft on the made-up undercarriage (`"input":{"gear":1}` alone lets real gear down).
`tools/jetlookshot.mjs` is `tools/shot.mjs` at a phone's touch screen: `"page": true` saves the whole page (the
hangar's panels over the picture: open it in `"eval"` with `__flight.game.hangar.open({snap:true})`), and a fifth
argument is JavaScript run in the REAL game after Fly is pressed (saved as `shots/r6-real.jpg`). In the game: `tools/shot.mjs` with
`"cam":"orbit","orbit":0.7,"dist":15,"height":3` and `"eval":"__flight.game.scenery.setSky(\"noon\")"`.
