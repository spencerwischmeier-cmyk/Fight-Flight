# How enemies and friends fly (PILOTS)

The fight is `src/combat.js`; the thinking is in small files beside it that know nothing of the page, so plain Node can fly them.

| File | What |
| --- | --- |
| `src/pilots.js` | the moves (`choose`, `begin`, `fly`), whose turn it is (`turnsStep`, `comeIn`, `goOut`), keeping apart (`apart`), the pair (`bracket`) |
| `src/duels.js` | one named ace, in three parts (`spawnAce`) |
| `src/wounded.js` | how a hurt jet flies, and what its pilot makes of it: home, or a ram |
| `src/pairs.js` | two aces who work together (`spawnPair`) |
| `src/cover.js` | a cloud to hide in, the sun to come out of, rock ahead (`rockCheck`) |
| `src/gunfire.js` | the enemy's guns and flak at the player, kept fair |
| `src/routes.js` | flying the gorge (`route`), ledges for guns |
| `src/wingman.js` | whom a wingman goes for, the line of fire, hurt, calling for help, watching over a landing, what he says |
| `src/big-foes.js` | the jammer, the gunship, bombers in their box |
| `src/combat.js` | `_enemy`, `_friend`, `_move`, `_fly`, `_flow`, `_spawnWave`; `class Craft`, the fields of every jet |

## Whose turn it is (`TURNS`)
Of the fighters and aces after the player only one (Hard: two) presses him at a time, `e.way === 'press'`: behind him for 8 to 12 s or until it has
fired, and then it breaks away. **That is the moment to turn on it.** The others go `'out'` to a gate round the player (`GATES`, the emptiest one it can
reach, ahead of him by choice), come `'in'` from there, pass, and go out again. `''` is one still arriving, each pair out to its own side.
Free flight sends four fighters or more as two flights from two sides. A jet after a friend (`e.prey`) or on a route has no turn.
One who goes out may go up to where the sun stands instead (`SUN`, the seventh gate; skies dawn, noon, dusk, rainbow; one at a time) and comes down out of it: news `enemy:sun` (e).
From behind the player a jet goes to its gate flat out; one that has only fallen in behind him is sent out again after four seconds.
`apart()` nudges any two jets that would pass within about 170 m in the next second and a half, and keeps enemies 150 m off the player.

## Hurt (`src/wounded.js`)
`e.wound` is the stage hits.js shows (1 white trail, 2 black smoke, 3 fire and a dropping wing). `HURT` says what each leaves: at 2 three quarters of his turn, at 3 little more than half, less speed, a shake, a pull
to the low wing (a named ace loses half as much). At stage 2 a fighter or an ace makes up his mind once (`MIND`, by level):
- **home** (about half): low and smoking away from the player, `RUNNING` on his box, and the nearest whole friend comes at the player for him. Past 6,500 m he is driven off: half his points, news `driven` (e, points). The target
  picker and the wingman take him last. **Only where he may leave**: free flight's waves, or `spawn(n, { leaves: true })`. A mission's enemies never do unless it says so (then listen for `driven`: it is not a `kill`).
- **spite** (none on Easy, 14% Normal, 24% Hard): he flies straight at the player for up to 13 s, says so, cannot follow a hard turn and flies on straight for the last 430 m. A hit costs what a missile does.
- else he fights on. News `enemy:home` (e), `enemy:cover` (who, whom), `enemy:spite` (e).

## What may hurt the player, and how it is watched (rounds 13 and 14)
- Missiles: `FAIR` and `_ask` (ARSENAL). Guns: `gunsWide` in `src/gunfire.js`, asked by every `_foeRound` at the player, whoever fires. The first `walk` seconds after ten quiet ones go wide (his warning; news `guns:open`, words "Guns on you");
  once he has lost more than `most` armour lately, to anything, the gunners lose him. Before it a box of bombers took 90 in six seconds on Normal; now 48 at the very most. On his last fifth they go wider still (`last`; not on Hard). **A new gun that uses `_foeRound` is fair by itself; one that calls `_hurt` is not.** 
- Flak: `layFlak` in the same file sets every burst (`_flakAt`, and the great ships' own) and is under the same account: the first ones after ten quiet seconds go off ahead of him, seen and not felt (words "Flak: keep turning", once a minute; news `flak:open`), so do those that
  come when he has lost enough lately, and on his last fifth they keep their distance (Easy never inside `flakNear`, Normal mostly, Hard as ever). Eight guns at a jet that never turns took 60 / 123 / 191 in six seconds (Easy / Normal / Hard); now 32 / 45 / 62.
- After a hit (`_breather`): nobody locks on for `rest` less `lock` (Easy 4 s, Normal 3.5, Hard 2.5), and what is in the air already is put off, all of it alike, until `FAIR.after` (4 s). On Hard, where two hits are the jet, two had come 2.2 s apart.
- Helicopters do not come with a wave while an escort of the last convoy is within 9 km (`_escortNear`; not on Hard): that was the one place a poor pilot was swamped, over a minute with three things or more aimed at him.
- The audit: `FAIR=1 TAG=x node tools/missionranks.node.mjs easy,normal 1 all` (every mission, extra and rival by a middling and a poor pilot), `FAIR=free ...` (free flight to wave 20), then `node tools/fairtable.mjs shots/fair-x.jsonl [-v]`. For
  each hit: from what, how long before he was told, how many things were aimed at him, and whether an answer was left: the moment is kept and flown again with a flare, three hard pulls and four soft ones. Run it when something new can hurt him. The table ends with the worst six seconds of guns and flak, and every jet that went from whole to lost within ten.
  Round 14 (final code, 120 mission flights): nothing on Easy or Normal breaks a rule, worst six seconds 28 and 48, no jet whole to lost within ten seconds. On Hard ten were, all by missiles, the second at least 4 s after the first.
- `BRIEF=1 FAIR=mood WHO=slow node tools/missionranks.node.mjs normal 9 all`: ten minutes of free flight as a player meets it, wave by wave (without `BRIEF`, ten seconds a line): where he is dull (nothing within 3.5 km and nothing in the air) and where it is too full. Round 14, a poor pilot on Normal:
  dull 9 s at the start and 9 to 15 s between waves, never longer than 17; the first wave aims at him about a seventh of the time; the last jet of a wave is alone with him for 5 to 48 s; too full for 19 s of ten minutes at most (it was 79).

## Nerves, the last of them, the wingman's roll (round 20, all in `src/combat.js`)
- `_rattled`: tracer within 55 m of a fighter (or into him), so many rounds in one burst (`RATTLE`: 12 Easy, 8 Normal, 5 Hard: about half a second of it; a dozen that strike bring him down), makes him break across the player's nose (or for a cloud, if one is near and his level knows of it), whatever he was about; not again for 15 / 10 / 6 s. Not aces with a name, bombers,
  the badly hurt, those on a route or told to hold their course. News `enemy:rattled` (e).
- An ace's `cut` stands the jet on its tail (`e.rear`, up to 83 degrees off the way he is going, seen only: `_fly`), brakes harder while it does and drops back past whoever was behind him.
- The last of a free-flight wave, whole and over 1,300 m off, comes round and straight at the player six times in ten (`e.force = 'headon'`; not on Easy). News `enemy:last` (e).
- The sky clear and the wingman in his place beside a player who flies steadily: one roll right round (`ROLL`, `cheerUntil`, `f.rollT` in `_form`). News `friend:roll` (f).

## Two who work together (`src/pairs.js`)
`const [a, b] = combat.spawnPair({ first: {...}, second: {...}, bearing, distance, height, hold })`: each takes what `spawnAce` takes, armour 280 unless said, and `alone: 'fury' | 'cold'`. Or `spawnAce({ ..., pair: true | {...} })`,
which returns the first (`e.mate` is the other). `e.role`: the `'draw'` flies ahead of the player, the `'hunt'` goes out abeam and comes in from there; when it has fired, or the player turns on it, they change over.
One down: the other is `'fury'` (fires sooner, turns harder) or `'cold'` (more flares, keeps off). Two plain aces sent together do it too.
Free flight sends a pair with names and two fighters every eighth wave from the ninth (`duoDue`, `duoWave`), in an aircraft whose shape is made already.
News: `pair:hunt` (who, the draw, `'left'` or `'right'`), `pair:swap` (new draw, new hunt), `pair:alone` (left, down, how). With a `voice` on either, nothing is said here: the words are yours.

## Clouds, the box
- Chased with a cloud within 3 km, a fighter (Normal, Hard) makes for it (`cloud` in `MOVES`, `nearCloud`), turns inside it and comes back from a gate. Cloud between two breaks every lock, both ways, so nothing comes out of it without its warning.
- Bombers sent together fly in a box (`PLACES`), and all of them within 1,250 m shoot at whoever sits behind one (`covers`). One badly hurt falls behind; the leader down, the next leads.

## Duels
`const e = combat.spawnAce({ name, tag, aircraft, paint, trick, second, last, skill, armour, flares, gun, route, voice, score, bearing, distance, height, hold })`

- All optional. `aircraft`: a player's aircraft id. `paint`: one colour (`'#7a1420'`). `trick` / `second`: `'over' | 'cut' | 'roll'`. `last`: `'curtain' | 'deck' | 'headon'`. `skill`: 1 to 5.
- Part 1: his trick. Part 2 (62% armour): the second as well, a little harder. Part 3 (27%): his last, once. **No hit carries him past the start of the next part**, and between
  parts he gets clear: for about 2.5 s (curtain 4) burning flares stop any lock and every missile after him is lost.
- His flares are counted (`e.ace.flares`, 4 + skill uses). When they are gone nothing pulls a missile off him. From skill 3 he has a gun inside 850 m.
- **His answer** (`aceAnswer`, `ANSWERS`, news `ace:answer` (e, style)): after 3.5 to 9 s of being followed without a lock of his own (by skill) he throws flares, gets clear and comes back at the player from far enough off that his missile is
  a fair one (how far hangs on how fast the player comes to meet him: `far` in `aceAnswer`; he turns back too near and the lock runs out unfired): `over` (up and over the top), `low` (down to the water, back from below), `sun`, `cloud`, `stop` (brakes and comes round inside with the gun, every other time `low`), `toll` (a gun in his tail as well). By his aircraft, or say `style`.
- `route: 'gorge'`: he is at home there: now and then (`ace:den`) he breaks off, makes for the nearest mouth and flies it end to end; then he fights in the open for 24 s or more.
- News: `ace:phase` (e, 1 to 3, the new move; 1 comes from inside `spawnAce`, before it returns), `ace:flares` (e, left), `ace:down` (e, seconds), then the usual `kill`. `e.ace.voice` is yours.
- The stand-in pilot, who never misses, needs about 43 / 45 / 59 s (Easy / Normal / Hard) at skill 3. A middling one (`tools/rivalwatch.node.mjs`) needs about 65 to 150 s for the six rivals on Easy, 90 to 145 on Normal, 85 to 170 on Hard, and has 0.4 to 1.3, 1.2 to 1.8 and 1.7 to 2.8 missiles a minute fired at him (Tollgate adds the gun in his tail).
- He is drawn from the friends' shapes in his own colour (`e.craft`, `e.tint`): 600 to 800 triangles far off, 2,500 close. One draw call.

## The gorge
- `combat.spawn(3, { kind: 'drone', route: 'gorge' })`: hunters, 1,200 m behind the player, down whichever line he is in. When he climbs out they come up after him as ordinary fighters.
- `route: { arm, from, to, run: true, high, speed }`: a run from one end to the other (0 to 1), whatever he does; `route:end` (e) when it is over, and it joins the fight. For fighters, aces and drones.
- `combat.ledges({ arm, least, most })`: flat shelves in sight of the water, best first, `{ x, z, y, t, side }`: hand `x`, `z` to `spawnSites`.
- Missiles still fly through an arch. Three hunters on Easy still obey `FAIR`, but there is little room to break sideways: two is kinder.

## Rock ahead (round 13)
`rockCheck` (`cover.js`), ten times a second for whoever is near land or lower than 260 m: eight places along the next six seconds, four at a time. `e.climb`: how steeply it must go up to clear them; `e.aside`: turn as well, to the lower side. `_fly` obeys both before
anything else it wants, and nobody dives into the sea (`seaCheck`). A friend on the wing is lifted over what is between him and his place. Before it jets were thrown up over the north's walls by up to 270 m in one step, and one flew 260 m under the sea. `node tools/northwatch.node.mjs` is the long look, `pilotrocktest` the check.
`route: 'sound'` (or `{ in: 'sound', from, to, run ... }`): the Long Sound in the north, as `'gorge'` is the Cleft.

## The wingman
**Hurt** (half his armour gone; news `friend:hurt`): he flies as a hurt enemy does, takes on only what is within 3,500 m of the player, fires less often, hangs low on the wing; under a third he goes home. **Help** (`HELP`; news `friend:help` (f, e), `friend:thanks`): somebody has been on his
tail for a second or more, near enough for the player to do something: the box round that jet says `ON EMBER TWO`, the picker takes it a little sooner, he brings it across the player's nose; shot at by the player it lets go of him and turns on the player. `combat.help` = `{ f, e }`. About one call in three to five minutes of fighting.
**A landing** (`coverBegins`, `coverStep`, called by `landing.js` each step, since the fight stands still then): he circles ahead and above, and when the wheels are down comes over low from behind and climbs away. After a mission he is sent again for it if he was there a minute ago.
He goes first for whoever is pressing the player from behind (says `wTail`), then for one the player can see; keeps out from between the player and his target; breaks from
missiles and flak. About a fifth of the kills are his. News `friend:engage` (friend, jet, `'tail'` or `''`).

## Garbage
Every jet, ship, site and friend is a `Craft`: **a new field goes in its constructor**, never on one jet later, or everything that reads jets makes garbage again. `KINDS` are made alike for the
same reason. In `_fly` do not call small functions with numbers: write the sum out. Measure with `tools/pilotgarbage.node.mjs` (after a long warm-up: 10.2 KB a step before, 8.2 now, the measuring included).

## Tools and checks
- `node tools/pilotwatch.node.mjs [easy|normal|hard|all]`: ten fights a level from above (`shots/watch-<level>.png`) and what looks foolish, counted. Start here.
- `node tools/rivalwatch.node.mjs [level|all] [middling|behind|poor|all] [fights]`: the six rivals against pilots who are not perfect: locks, missiles, hits, how long.
- `node tools/pilotfriendtest.node.mjs`: hurt friends, help, the landing, the guns, the named pairs. `northwatch`, the fairness audit: above.
- `node tools/pilotmindtest.node.mjs`: hurt jets, pairs, clouds, the sun, the box.
- `node tools/dueltest.node.mjs`, `routetest`, `weaponmovetest`, `weaponwingtest`, `weaponfriendtest`: the checks. `tools/pilotshots.mjs`: staged pictures.
