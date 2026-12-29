# Traits: the one thing an aircraft can do that no other can (round 42)

The frame is `src/traits.js` (its head says every word a trait's file may use), what one does is `src/traits/<id>.js`, shared tools are `src/traits/kit.js`. The aircraft's own row has the line for the hangar: `trait: { word, how, say }`. The file is fetched when the aircraft is chosen, never before.

**Button**: a click of the right stick alone, X, or the round button over Flare. `how` is `press`, `hold` or `self` (no button). It stands aside in the flight school, on the proving courses, during the take-off film, a landing, a boss's entrance, and while he is down.

**Words**: casual American. The hangar's line is `say`. The notice of the first two flights in an aircraft is `tip`, in the numbers of the trait's own file: 34 letters at most, or it runs into the readouts.

| | word | what it does |
|---|---|---|
| ts19 | TURN BACK | a missile close by turns around and goes home |
| cl29 | FOCUS | the world goes slow, he does not |
| td28 | LET GO | the wingtips fly off and fight |
| hl12 | UNSEEN | whoever has not seen him takes three times the first hit |
| or66 | KEEL | one huge bomb that breaks a ship |
| lv94 | CLAP | thunder: missiles lose him, small ones tumble |
| wr35 | SOW | a row of fire along a road |
| ft83 | GHOST | a ghost breaks away and is chased |
| br83 | BOLT | charge, let go: one bolt through all in line |
| eb70 | SEE | sees and locks through cloud and leaves |
| sk62 | SKI | rides the sea, nobody can lock on |
| th92 | THORNS | its thorns meet the missiles |
| mw46 | STOOP | folds its wings and drops on them |
| ag83 | DRILL | a bomb that goes in and then goes off |
| pr87 | LEAP | up to the top of the sky, locks on all |
| lf66 | STAND | stops in midair and turns on the spot |
| jk17 | SHUT | wings down and it runs; open, it turns tightest |
| el64 | DISCHARGE | lightning from foe to foe |
| bk61 | SIDESTEP | jumps aside, two in hand |
| cg66 | TURN | the enemy in his sight changes sides |
| sq64 | SALVO | marks while held, one missile for each |
| hr61 | FADE | nobody sees him until he shoots |
| ms87 | SCOPE | the gun's own eye, one shell six kilometres |
| qt90 | BEAM | burns through everything in line for a second |

## Things worth knowing before one is changed

- **SOW** throws each bomb so that it strikes 7.3 degrees under the nose, whatever his height (`UNDER`): nearer, and the row lies hidden behind his own aircraft. While it falls and burns the chase view climbs 3.6 m and looks down a little (`camera`).
- **SCOPE** picks the chosen target (or whoever is nearest to the nose), turns the nose after him and zooms by his distance, so he always fills about the same part of the glass. `closer` and `big` tell `Combat._layJets` to draw the close shape, half as large again. `post.eye` stops the picture down, most of all toward the sun; `hud.scoped` puts away the ladder, the boxes and the radar. All of it is put back in `shut()`.
- **Whom a foe chases**: with no friend in the sky only what a trait leads him after counts (`e.prey` that is a `ghost`, or an enemy that has changed sides). A mission writes trucks and boats into `e.prey` as well: those are not chased, as before the traits.
- **A boss gives two aircraft** (an old one and a new one) for one medal.

## Checks and pictures

`tools/traitstest.node.mjs` (the frame, and every trait through a whole flight's troubles), `tools/traitsdo.node.mjs [ids]` (each does what its line says, on three levels), `TRAIT=<id> node tools/missionranks.node.mjs` (a stand-in pilot with a hand on the button; `<id>:0` without). In the real page: `node tools/traitsreal.chrome.mjs <ids> <folder> [844x390]`; `LAND=1` lays the row over an island, `MISSION=caravan` over a column of trucks.
