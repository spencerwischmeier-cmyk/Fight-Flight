# How the aircraft look (the LOOK bot's guide)

Everything here draws ANY aircraft that `buildAircraft(id)` gives (`src/aircraft/index.js`, contract in
`docs/AIRCRAFT.md`). Nothing knows an aircraft by name. Two checks in plain Node: `tools/lookjointest.node.mjs`
(mounting, the eased inputs, the painter and the normal map, on all nine aircraft and a made-up flying wing) and
`tools/lookjettest.node.mjs` (the whole `Jet` behind a stand-in renderer: every aircraft in every scheme, flown and
drawn; it finds a mistake in the JavaScript, not in a shader).

## The files

| File | Holds |
| --- | --- |
| `src/jet.js` | `Jet`: materials (`makeMaterials`), the canopy glass, nozzle petals, flames, lamps, vapour, trails, shadow, cloud on the jet; `setAirframe`, `setPaint`, `update`, `render`; `lookPreview` for the model viewer |
| `src/jet-mount.js` | `mountAircraft(model, materials, glow)`: parts by material, movers on their hinges. `Inputs`: the eased inputs. `poseMovers`. No page needed. |
| `src/jet-paint.js` | `paintJet`: the three sheets. `normalFromHeight`. `paintCanopy`, `paintNozzle`. Only asks the page for canvases. |
| `src/paint.js` | what a paint scheme is (ids and prices are read by the hangar: keep them) |

## What `game.jet` publishes

`airframe` (the id; `airframeId` is the older name the hangar reads), `eye` (a `Vector3`, the pilot's eye), `model`
(what `buildAircraft` gave), `mesh` (`{ partName: Mesh, discs: [Mesh] }`), `movers`, `flames`, `inputs.now` (the
eased inputs), `paint` (`{ map, orm, normal }`: the plain grey sheets the enemies borrow), `far`, `scene`. It sends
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
- An aircraft's outlines may be missing or wrong: `good()` and `safe()` make that a gap in the paint, never an error.
  `STAB: null`, `TAIL: null`, `well: null`, `more: [...]` are all handled.
- The cockpit opening (`well`) is painted dark with alpha 0.3. `render` sets the skin's `alphaTest` to 0.5 from the
  pilot's seat (the opening is cut out) and 0.15 from outside (it stays, as the dark floor under the glass).
- Fins: both outer faces share one strip of the sheet, and one of them is laid on it the other way round so its
  lettering reads right. That face sees the strip mirrored end to end, so (a) a fin at one end of the strip gets
  its markings a second time at the mirrored place, where the first face cannot see them, and (b) the shapes
  painted for the fin (edge band, inset panel, hinge line) are the wrong way round on that face: a known flaw
  that needs a strip of its own on the sheet.
The first jet uses the shared plain sheets (`jet.paint`); any other aircraft gets its own roughness and normal
sheets, painted when the aircraft changes, not for every scheme (`ownFor`).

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
