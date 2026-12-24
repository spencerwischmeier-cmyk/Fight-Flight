# The player's jets: how the models are built (JETS bot)

Two new files, neither used by the game yet:

- `src/airframe-kit.js`: the kit. Functions that take measurements and return geometry with paint coordinates.
- `src/jet-detail.js`: the first jet rebuilt from the kit: same design, same size, same paint layout as
  `src/jet-shape.js` (the numbers are copied, and `tools/jetdetailtest.node.mjs` fails if they drift apart).

Look at any model in seconds: `flock -w 300 /tmp/chrome.lock node /home/claude/run/tools/modelshot.mjs <worktree>
src/jet-detail.js:assembleJetDetail shots/x.png '{"compare":"src/jet-shape.js:buildJetGeometry"}'`.
Test: `node tools/jetdetailtest.node.mjs` (also part of `bash tools/check.sh quick`).

## What `buildJetDetail()` returns

| part | triangles | what it is | material in `src/jet.js` |
|---|---|---|---|
| `skin` | 10,536 | body, fixed wing and fin structure, booms, wingtip rails, intake cowls and lips, canopy fairing | `skin` |
| `dark` | 948 | intake ducts, hinge-gap seals, flame holders, pitot, two aerials, the pilot's visor | `dark` |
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

## To switch the game over (next round)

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
const can = K.canopy({ point, at: canopyAt, z0: -6, z1: -2, glassEnd: -3.4, bowZ: -5.1, uvSkin: uvTop });
const c = K.crew({ head: [0, 0.9, -4.4] });
skin.push(can.fairing); dark.push(...nz.dark, c.visor, K.pitot([0, 0, body.noseZ]));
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
- Not in the kit yet: a blended wing root (fillet), round or chin intakes, landing gear, pylons, airbrakes.
