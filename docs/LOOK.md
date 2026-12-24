# How the aircraft look (the LOOK bot's guide)

Everything here draws ANY aircraft that `buildAircraft(id)` gives (`src/aircraft/index.js`, contract in
`docs/AIRCRAFT.md`). Nothing knows an aircraft by name. Two checks in plain Node: `tools/lookjointest.node.mjs`
(mounting, the eased inputs, the painter and the normal map, on all nine aircraft and a made-up flying wing) and
`tools/lookjettest.node.mjs` (the whole `Jet` behind a stand-in renderer: every aircraft in every scheme, flown and
drawn; it finds a mistake in the JavaScript, not in a shader).

## The files

| File | Holds |
| --- | --- |
| `src/jet.js` | `Jet`: materials (`makeMaterials`), the canopy glass, nozzle petals, flames, lamps, vapour, trails, shadow, cloud on the jet, damage on the skin (`withScorch`), the showroom (`setStudio`, `makeStage`), stores on the rails; `setAirframe`, `setPaint`, `paintNow`, `update`, `render`; `lookPreview` for the model viewer |
| `src/jet-mount.js` | `mountAircraft(model, materials, glow)`: parts by material, movers on their hinges. `Inputs`: the eased inputs. `poseMovers`. No page needed. |
| `src/jet-paint.js` | `paintJet`: the three sheets. `normalFromHeight`. `paintCanopy`, `paintNozzle`. Only asks the page for canvases. |
| `src/paint.js` | what a paint scheme is (ids and prices are read by the hangar: keep them) |

## What `game.jet` publishes

`airframe` (the id; `airframeId` is the older name the hangar reads), `eye` (a `Vector3`, the pilot's eye), `model`
(what `buildAircraft` gave), `mesh` (`{ partName: Mesh, discs: [Mesh] }`), `movers`, `flames`, `inputs.now` (the
eased inputs), `paint` (`{ map, orm, normal }`: the plain grey sheets the enemies borrow), `far`, `scene`,
`setStudio(on)` and `studio`, `paintNow()`, `job` (a set of sheets still being painted, or null). It sends
the news `'airframe'` (id) when `setAirframe` changes the aircraft. The cockpit's inside is moved to `eye` by the
cockpit itself if it has `setEye`; if it has not, `_mount` shifts its group.

## Mounting and moving

A part's material is picked by its name (`skin dark canopy nozzles bores frame pilot seat lights`), or by
`model.materials[name]`, or by a mover's `material`; anything else is skin. The canopy uses the clear glass when
the model brings a `frame` part and the glass with a painted frame when it does not. From the pilot's seat every
piece drawn with the frame, pilot or seat material is hidden (`under`): the cockpit has its own inside.
`Inputs.update(dt, flight)` reads `stickY` (pitch), `stickX` (roll), `yawIn`, `brake`, `spool ?? boost` (thrust), and
works out `sweep` (0 below 45% of top speed, 1 at 80%) and `flap` (1 below 30%, 0 at 42%); top speed is
`flight.topSpeed ?? 525 * flight.tune.top`. Each input is eased by a spring that cannot overshoot; `TIME` in
`jet-mount.js` holds how long each takes (stick 0.07 s, nozzle 0.35, brake 0.55, flap 0.9, sweep 1.7). The first
frame after a change of aircraft, and any gap over a quarter of a second, jumps straight there.

## The paint (one 2048 sheet: top view, underside, both faces of a fin)

Three layers are drawn by the same code: colour (2048), roughness in green and metal in blue (1024), and a height
sheet (2048) that `normalFromHeight` turns into the normal map. Rules that make it read as a real machine:
- Seams are ONE pixel wide and faint in the colour (`line`); panels are told apart by `tone` (each band of the body,
  each strip of a wing and each hatch a little lighter or darker, smoother or rougher), with `mottle` inside them.
- The same `line` call, with `rivets` set, lays a row of fasteners either side of every main seam in the height sheet.
- Keep soft things OUT of the height sheet: a canvas has 256 greys and soft slopes come out as steps. The slight
  dishing of the skin is added in `normalFromHeight` as numbers (`T1`, `T2`); `K` is how hard seams lean (keep it gentle).
- Every random thing takes its own seeded generator (`mulberry32(n)`), so the three layers stay in step.
- Wear: `edgeWear` (leading edges, chips to metal), scuffs at the wing roots, oil stains (glossy in the roughness
  sheet), soot behind the pipes and the gun (`P.gun`, passed on from `anchors.gun`), `shade` where parts meet.
- Marks near the body's outline are stretched down the flanks (the top view is laid straight down on a round body):
  keep small marks inside half the body's width there (`halfAt(z) * 0.5`), as the service rings and data blocks are.
- An aircraft's outlines may be missing or wrong: `good()` and `safe()` make that a gap in the paint, never an error.
  `STAB: null`, `TAIL: null`, `well: null`, `more: [...]` are all handled.
- The cockpit opening (`well`) is painted dark with alpha 0.3. `render` sets the skin's `alphaTest` to 0.5 from the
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

## Sheets kept, and painted over frames (round 5)

`setPaint` no longer repaints on every change. `coats` keeps the colour sheets of the last three aircraft-and-scheme
pairs and `looks` the roughness and normal sheets of the last three aircraft (`KEEP`), on the graphics card only:
`_send` uploads a sheet (`renderer.initTexture`) and hands its canvas back at once. A full set is 48 MB there
(2048 colour 21 MB, 2048 normal 21 MB, 1024 roughness 5 MB, with their smaller copies), so at most 144 MB kept.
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

## Stores and damage (round 5)

- Stores: one `InstancedMesh` a kind (`short`, `long`), a missile at every `anchors.rails` through `anchorNow`, placed
  every frame (`_stores`). The outermost pair of rails carries `short`, the rest `long`. The shape comes from
  `buildStore(kind)` in `src/aircraft/stores.js` when that file loads, else from `buildMissileShape`
  (`standInStore`). News: `'rail' (i)` or `(i, false)` takes rail i's missile away for 3.2 s, `(i, seconds)` for that
  long, `(i, true)` puts it back; until the fight has sent `'rail'` once, every `'launch'` of the player's hides the
  next rail for two seconds. `'respawn'` and `'begin'` load every rail.
- Damage: `hurt.value` follows `game.combat.player.damage / 100`. `withScorch` darkens the skin where a noise of
  the position on the aircraft passes a level that falls as damage rises (soot, a thin rim of bare metal, a smear
  round it): nothing is repainted. Past 50 one engine trails thin grey smoke (`smoke`, a `Trail`), black past 80.

## Glass, engines, lamps, vapour

- Glass (`makeGlass`): one blended layer, no copy of the picture. Reflections are added at full strength, what is
  behind is dimmed by `gThrough`; it writes depth and is drawn before other see-through things.
- Petals (`withPetals`): the last 1.1 m of every pipe (outside and inside) is drawn in toward its middle line by
  `pinch` at cruise and let out in afterburner. Left alone on an aircraft that has movers driven by `thrust`.
- Flames (`makeFlame`): two shells in one mesh, a thin bright core with rings and a faint halo; one a `flames` anchor,
  squashed to its own pipe's mouth by `pipeShapes` (the nearest lit disc's height over its width: a flat exhaust).
  `burn` is a point light behind the pipes. The pipes' back walls (`glow`) go from dull red to white.
- The pilot (`makePilot`) is one piece of geometry: what lies within a helmet's reach of `anchors.head` is the
  pale helmet, the rest an olive suit with a harness.
- `burn` sits in the scene, not on the jet, and the cockpit's floodlight is always there too: never add a light
  that comes and goes, or every material is built again the first time it does.
- Lamps (`makeLamps`): four points at `anchors.lights` (green right, red left, white tail, flashing red beacon), and
  the `lights` part (formation strips) glows; both by `SKIES[sky].lamps`, so none at noon.
- Vapour: wingtip trails, a sheet of mist over each wing (`makeVapour`, from `paint.WING`), a collar as the jet
  goes through the speed of sound (`makeCollar`, on `flight.supersonic` changing), an engine trail above 6,500 m.
  How hard the jet is pulled comes from `flight.g` and `flight.aoa` where they exist, else `flight.turn`.

## Looking at it

```
V=/home/claude/run/tools/modelshot.mjs; W=<your worktree>
node $V $W src/jet.js:lookPreview shots/x.png '{"args":["sf26",{"paint":"grey","boost":1,"dark":1,"input":{"pitch":1}}],"ownMaterials":true,"sky":"night","zoom":2,"target":[0,0.2,8.5]}'
```
`ownMaterials` makes the viewer keep the game's own materials and sheets. In the game: `tools/shot.mjs` with
`"cam":"orbit","orbit":0.7,"dist":15,"height":3` and `"eval":"__flight.game.scenery.setSky(\"noon\")"`.
