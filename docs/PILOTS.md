# How enemies and friends fly (PILOTS)

The fight is `src/combat.js`; the thinking is in small files beside it that know nothing of the page, so plain Node can fly them.

| File | What |
| --- | --- |
| `src/pilots.js` | the moves (`choose`, `begin`, `fly`), whose turn it is (`turnsStep`, `comeIn`, `goOut`), keeping apart (`apart`), the pair (`bracket`) |
| `src/duels.js` | one named ace, in three parts (`spawnAce`) |
| `src/routes.js` | flying the gorge (`route`), ledges for guns |
| `src/wingman.js` | whom a wingman goes for, the line of fire, what he says |
| `src/big-foes.js` | the jammer and the gunship |
| `src/combat.js` | `_enemy`, `_friend`, `_move`, `_fly`, `_flow`, `_spawnWave`; `class Craft`, the fields of every jet |

## Whose turn it is (`TURNS`)
Of the fighters and aces after the player only one (Hard: two) presses him at a time, `e.way === 'press'`: behind him for 8 to 12 s or until it has
fired, and then it breaks away. **That is the moment to turn on it.** The others go `'out'` to a gate round the player (`GATES`, the emptiest one it can
reach, ahead of him by choice), come `'in'` from there, pass, and go out again. `''` is one still arriving, each pair out to its own side.
Free flight sends four fighters or more as two flights from two sides. A jet after a friend (`e.prey`) or on a route has no turn.
`apart()` nudges any two jets that would pass within about 170 m in the next second and a half, and keeps enemies 150 m off the player.

## Duels
`const e = combat.spawnAce({ name, tag, aircraft, paint, trick, second, last, skill, armour, flares, gun, route, voice, score, bearing, distance, height, hold })`

- All optional. `aircraft`: a player's aircraft id. `paint`: one colour (`'#7a1420'`). `trick` / `second`: `'over' | 'cut' | 'roll'`. `last`: `'curtain' | 'deck' | 'headon'`. `skill`: 1 to 5.
- Part 1: his trick. Part 2 (62% armour): the second as well, a little harder. Part 3 (27%): his last, once. **No hit carries him past the start of the next part**, and between
  parts he gets clear: for about 2.5 s (curtain 4) burning flares stop any lock and every missile after him is lost.
- His flares are counted (`e.ace.flares`, 4 + skill uses). When they are gone nothing pulls a missile off him. From skill 3 he has a gun inside 850 m.
- `route: 'gorge'`: he is at home there: now and then (`ace:den`) he breaks off, makes for the nearest mouth and flies it end to end; then he fights in the open for 24 s or more.
- News: `ace:phase` (e, 1 to 3, the new move; 1 comes from inside `spawnAce`, before it returns), `ace:flares` (e, left), `ace:down` (e, seconds), then the usual `kill`. `e.ace.voice` is yours.
- The stand-in pilot, who never misses, needs about 32 / 38 / 41 s (Easy / Normal / Hard) at skill 3.
- He is drawn from the friends' shapes in his own colour (`e.craft`, `e.tint`): 600 to 800 triangles far off, 2,500 close. One draw call.

## The gorge
- `combat.spawn(3, { kind: 'drone', route: 'gorge' })`: hunters, 1,200 m behind the player, down whichever line he is in. When he climbs out they come up after him as ordinary fighters.
- `route: { arm, from, to, run: true, high, speed }`: a run from one end to the other (0 to 1), whatever he does; `route:end` (e) when it is over, and it joins the fight. For fighters, aces and drones.
- `combat.ledges({ arm, least, most })`: flat shelves in sight of the water, best first, `{ x, z, y, t, side }`: hand `x`, `z` to `spawnSites`.
- Missiles still fly through an arch. Three hunters on Easy still obey `FAIR`, but there is little room to break sideways: two is kinder.

## The wingman
He goes first for whoever is pressing the player from behind (says `wTail`), then for one the player can see; keeps out from between the player and his target; breaks from
missiles and flak. About a fifth of the kills are his. News `friend:engage` (friend, jet, `'tail'` or `''`).

## Garbage
Every jet, ship, site and friend is a `Craft`: **a new field goes in its constructor**, never on one jet later, or everything that reads jets makes garbage again. `KINDS` are made alike for the
same reason. In `_fly` do not call small functions with numbers: write the sum out. Measure with `tools/pilotgarbage.node.mjs` (after a long warm-up: 10.2 KB a step before, 8.2 now, the measuring included).

## Tools and checks
- `node tools/pilotwatch.node.mjs [easy|normal|hard|all]`: ten fights a level from above (`shots/watch-<level>.png`) and what looks foolish, counted. Start here.
- `node tools/dueltest.node.mjs`, `routetest`, `weaponmovetest`, `weaponwingtest`, `weaponfriendtest`: the checks. `tools/pilotshots.mjs`: staged pictures.
