# Enemy aircraft and missile models

Code: `src/enemy-shapes.js` (new in round 3; nothing in the game uses it yet). Check: `node tools/enemyshapetest.node.mjs`
(plain Node, a second; part of `bash tools/check.sh quick`). Pictures: `flock -w 300 /tmp/chrome.lock node
/home/claude/run/tools/modelshot.mjs <worktree> src/enemy-shapes.js:buildEnemyShape shots/x.png '{"args":["heavy",false]}'`.

Every aircraft here is invented. None copies a real type, and none carries a real name, maker or marking. Keep it so.

## The four aircraft (layout in a sentence each)

- **Fighter**: one engine, a cranked delta wing with a notched trailing edge and no tailplane, small foreplanes high
  behind the cockpit, ONE tall fin, a square scoop intake under the belly. (The player's jet has two engines, two
  canted fins and a tailplane: from behind the fighter is one pipe and one upright fin.)
- **Ace**: the same family, 5% bigger, dark with red trim: a longer wing with pods on the tips, bigger red
  foreplanes, a taller fin with a red cap, two red fins splayed out underneath (an upside-down Y from behind), a nose probe.
- **Heavy** (bomber): a long tube of a fuselage, a 46 m swept wing set high that droops to the tips, four engines in
  two side-by-side pairs under the inner wing, a tailplane with a fin on each end, two gun barrels in the tail.
- **Drone**: no cockpit: a slim body with a swollen blind nose and a camera ball under it, long narrow straight wings
  (wider than it is long), the engine in a pod on its back, two tail fins splayed downward.

## What the builders return

`buildEnemyShape(kind, far = false)` gives ONE `THREE.BufferGeometry` (indexed, made for an `InstancedMesh`), `kind`
one of `ENEMY_KINDS` = `'fighter' | 'ace' | 'heavy' | 'drone'` (the same names as `KINDS` in weapon-data.js);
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
| `fs17` Switchback | wings swept FORWARD from a root far back on a broad flat body whose edge is the strake; no foreplanes; tailplanes low at the back; ONE tall fin, two small fins underneath; two engines, one wide raked intake under the nose; launch rails on the wingtips | `flaperonR/L` (roll, flap), `stabR/L` (pitch, a little roll), `rudder` (yaw), `brake` (a door on the back, brake) |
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
`hoop` (canopy), `box`, `barrel`, `rail`, `fence`, `bodyStrip`, `finStrip`, `mover`. Three tricks worth keeping:
a round nose or pod intake is `K.intake` with `square: 1` (the body's first section is then an open ring the lip
covers); an intake on the back or under the nose is ONE `K.intake` with `sign: 1` and its centre on the middle
line; two control surfaces on one wing are two `wingPanel`s that meet between them.

Looking at them: `src/aircraft/foes-show.js` exports `row` (side by side) and `stack` (one above another, for
close-ups of noses or tails) so one viewer run shows all three:
`... modelshot.mjs <worktree> src/aircraft/foes-show.js:stack shots/x.png '{"args":[{}],"views":[[55,12]],"zoom":1.7,"target":[0,0,-4.5],"w":1100,"h":1500}'`.
Triangles: fs17 15,072, aj8 14,144, cj3 13,800 (limit 16,000); far shapes about 800 each, no pilot.
Not done: nozzle petals that open with `thrust`, leading-edge slats on `flap`, landing gear, stores on the rails.
