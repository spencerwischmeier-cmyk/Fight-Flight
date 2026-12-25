# Flyable aircraft: the contract (the lead's file)

The owner asked for nine aircraft to fly and for them to be "hyper realistic in look and feel". Four bots work on
them at once, so this page says exactly where one bot's work ends and the next begins. `tools/aircrafttest.node.mjs`
checks every aircraft against it in plain Node: `node tools/aircrafttest.node.mjs <id>`.

## One aircraft is two small files, already listed where they need to be

| File | Holds | Owner |
| --- | --- | --- |
| `src/airframe-<id>.js` | plain data: name, price, flying numbers, armour, weapons (no 3D library: tests read it in Node) | HANGAR |
| `src/aircraft/<id>.js` | `export function build({ far })`: the shape, made with the kit `src/airframe-kit.js` | JETS or FOES |
| `src/airframes.js` | the table `AIRFRAMES` (all ten are in it) | HANGAR |
| `src/aircraft/index.js` | `buildAircraft(id)`, `poseOf(model, input)`, `assembleAircraft(id, opts)`: every aircraft in one format | lead |
| `src/jet.js`, `src/jet-paint.js`, `src/jet-mount.js`, `src/paint.js`, `src/textures.js` | mounting, materials, the painter, lights, flames, vapour (`docs/LOOK.md`) | LOOK |
| `src/flight.js`, `src/cockpit.js`, `src/audio.js`, `src/hud.js` | how it flies, sounds and reads | FEEL |

The nine: `sf26` SF-26 Ashwing (the first jet; built in detail by `src/jet-detail.js`), `dl9` DL-9 Quickthorn and
`st44` ST-44 Bulwark (still built from measurements by `src/airframe-shape.js`), and six new ones whose shape
modules start as `export const build = null` (the game shows a stand-in until `build` is a function):
`vg31` VG-31 Longreach (swing-wing interceptor), `bw52` BW-52 Broadleaf (flying-wing striker), `tb12` TB-12 Wishbone
(twin-boom light fighter): JETS. `fs17` FS-17 Switchback (forward-swept fighter), `aj8` AJ-8 Ironbark (straight-wing
attack jet), `cj3` CJ-3 Pennant (early swept-wing jet, intake in the nose): FOES.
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
15,200 triangles without its gear (19,240 with), ten movers beside the gear, no texture and no material of its own.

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

## To add another aircraft

Its numbers `src/airframe-<id>.js` and one line in `src/airframes.js`; its shape `src/aircraft/<id>.js` and its id twice in
`src/aircraft/index.js` (`OWN`, `BORROWED`); a row in `src/aircraft/gear.js` (`tools/geartest.node.mjs` prints the `fold` to
write there) and one in `src/aircraft/cockpits.js`. Then `tools/aircrafttest.node.mjs --strict`, and its id in the lists at
the top of `canopytest`, `surfacestest`, `pilottest`, `friendshapetest` (where it has not been added yet), `lookcockpittest`, `cockpitstest` and `seattest`.
Everything else (hangar, record, friends' far shapes, sounds, weapons' rails) reads the table and the model.

## Axes and sizes

Nose along -Z, right wing along +X, up +Y, metres, the aircraft's middle near the origin. Everything painted from
the paint sheet must lie inside x -7.2 to 7.2 and z -10.5 to 10.5 (so: span at most 14.4 m, length at most 21 m),
and a fin inside z 3.4 to 9.2 and at most 3.1 m tall (`uvTop`, `uvBottom`, `uvTail` in `src/jet-detail.js` are the
sheet's layout: copy them). A pitot or aerial drawn dark may poke out. At most 16,000 triangles an aircraft, and up to 4,000 more for its undercarriage (the
first jet in detail is 15,220); `build({ far: true })` may give a cheap one of about 600 with the same names.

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
| `brake` | 0 to 1 | air brake out |
| `flap` | 0 to 1 | slow flight: flaps and slats out |
| `thrust` | 0 to 1 | afterburner (nozzle petals, if they are movers) |
| `gear` | 0 to 1 | undercarriage: 0 up with its doors shut, 1 down (round 6) |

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

### Anchors (all in the aircraft's own coordinates; `[x, y, z]` or `Vector3`)

`eye` the pilot's eye (the cockpit view sits here: on the middle line, under the glass); `head` the middle of the
helmet; `flames` where each afterburner flame starts, one an engine (at the nozzle's exit); `flameWide` the
nozzle's width against the first jet's 0.66 m; `wingtipR`, `wingtipL` where vapour trails start; `lights: { right,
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

## Undercarriage (round 6: `src/aircraft/gear.js`, the JETS bot's, for all nine)

`gearFor(id, shape)` returns the same kind of pieces a shape does, for the legs, wheels and doors: named
geometries built round their own hinges, `hinges`, `drives` (every one on the input `gear`: 0 up with the doors
shut, 1 down; a door may open on a one-way drive), `materials` (`'gear'` for legs and wheel hubs: satin pale grey
metal; `'tyre'` for tyres: matt black; until the drawing code knows those names they fall back to the skin, so
point their `uv` at the sheet's dark patch) and `anchors: { gear: [[x, y, z], ...] }`: where each wheel meets the
ground with the gear down, at least three, the same `y` for all within 2 cm so the aircraft stands level, the
main wheels behind the aircraft's middle and the nose wheel ahead of it. `shape` is what the aircraft's own
`build()` returned (measure the belly from its `skin`). The drawing code may hide every mover driven only by
`gear` while the gear is up, so nothing needs a real wheel well. A shape that brings `anchors.gear` itself is
left alone.

## The view from the seat (round 6: `src/aircraft/cockpits.js`, the FOES bot's, for all nine)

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
arguments, so to see two aircraft side by side make two sheets. In the game: `__game.jet.setAirframe('<id>')` in
the page's console, or choose it in the hangar's Jets tab.
